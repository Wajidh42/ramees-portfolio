import {
  aspectRatio,
  categoryLabels,
  isReel,
  photoFallback,
  photoSrc,
  stillCount,
  videoSrc,
  works,
  type ShowreelMedia,
  type ViewerCatalog,
  type WorkItem,
} from '../data/work';
import { isPlaybackId, muxStreamUrl } from '../lib/playback';

type Mode = 'showreel' | 'video' | 'reel' | 'photo';

interface ReelState {
  mode: 'reel';
  items: WorkItem[];
  index: number;
}

interface PhotoState {
  mode: 'photo';
  items: WorkItem[];
  index: number;
  frame: number;
}

type ViewerState = { mode: 'showreel' } | { mode: 'video'; item: WorkItem } | ReelState | PhotoState;

interface Clip {
  key: string;
  file?: string;
  playbackId?: string;
  poster?: string;
  label: string;
  ratio: number;
}

interface StreamHandle {
  destroy: () => void;
}

interface WebkitVideo extends HTMLVideoElement {
  webkitEnterFullscreen?: () => void;
  webkitExitFullscreen?: () => void;
  webkitDisplayingFullscreen?: boolean;
}

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
}

function emptyShowreel(): ShowreelMedia {
  return { title: 'Showreel' };
}

function readCatalog(): { items: WorkItem[]; showreel: ShowreelMedia } {
  const node = document.getElementById('portfolio-catalog');
  if (!node?.textContent) return { items: works, showreel: emptyShowreel() };
  try {
    const parsed = JSON.parse(node.textContent) as ViewerCatalog;
    const items = Array.isArray(parsed.items) && parsed.items.length > 0 ? parsed.items : works;
    const playbackId = parsed.showreel?.playbackId?.trim();
    const showreel = isPlaybackId(playbackId)
      ? { title: parsed.showreel?.title || 'Showreel', playbackId, poster: parsed.showreel?.poster }
      : emptyShowreel();
    return { items, showreel };
  } catch {
    return { items: works, showreel: emptyShowreel() };
  }
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const remain = total % 60;
  return `${minutes}:${remain.toString().padStart(2, '0')}`;
}

function activePanel(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.panel.is-active');
}

function panelItems(byId: Map<string, WorkItem>): WorkItem[] {
  const panel = activePanel();
  if (!panel) return [];
  const items: WorkItem[] = [];
  const seen = new Set<string>();
  panel.querySelectorAll<HTMLElement>('[data-work-id]').forEach((node) => {
    const id = node.dataset.workId;
    if (!id || seen.has(id)) return;
    const item = byId.get(id);
    if (!item) return;
    seen.add(id);
    items.push(item);
  });
  return items;
}

function required<T extends Element>(node: T | null): T {
  if (!node) throw new Error('Viewer markup is incomplete');
  return node;
}

export function initViewer() {
  const catalog = readCatalog();
  const byId = new Map(catalog.items.map((item) => [item.id, item]));
  const dialog = document.querySelector<HTMLDialogElement>('[data-viewer]');
  if (!dialog || dialog.dataset.ready === 'true') return;
  const viewer = dialog;
  viewer.dataset.ready = 'true';
  void import('hls.js');

  const titleEl = required(viewer.querySelector<HTMLElement>('[data-viewer-title]'));
  const metaEl = required(viewer.querySelector<HTMLElement>('[data-viewer-meta]'));
  const counterEl = required(viewer.querySelector<HTMLElement>('[data-counter]'));
  const frame = required(viewer.querySelector<HTMLElement>('[data-frame]'));
  const photo = required(viewer.querySelector<HTMLImageElement>('[data-photo]'));
  const preload = required(viewer.querySelector<HTMLElement>('[data-preload]'));
  const statusEl = required(viewer.querySelector<HTMLElement>('[data-status]'));
  const playBtn = required(viewer.querySelector<HTMLButtonElement>('[data-play]'));
  const muteBtn = required(viewer.querySelector<HTMLButtonElement>('[data-mute]'));
  const fullscreenBtn = required(viewer.querySelector<HTMLButtonElement>('[data-fullscreen]'));
  const timeline = required(viewer.querySelector<HTMLInputElement>('[data-timeline]'));
  const elapsedEl = required(viewer.querySelector<HTMLElement>('[data-elapsed]'));
  const durationEl = required(viewer.querySelector<HTMLElement>('[data-duration]'));
  const controls = required(viewer.querySelector<HTMLElement>('[data-controls]'));
  const prevBtn = required(viewer.querySelector<HTMLButtonElement>('[data-prev]'));
  const nextBtn = required(viewer.querySelector<HTMLButtonElement>('[data-next]'));
  const zoomBtn = required(viewer.querySelector<HTMLButtonElement>('[data-zoom]'));
  const closeBtn = required(viewer.querySelector<HTMLButtonElement>('[data-viewer-close]'));
  const stage = required(viewer.querySelector<HTMLElement>('[data-stage]'));

  const pool = new Map<string, HTMLVideoElement>();
  const streams = new WeakMap<HTMLVideoElement, StreamHandle>();
  const warmImages = new Map<string, HTMLImageElement>();
  let viewToken = 0;
  let state: ViewerState | null = null;
  let opener: HTMLElement | null = null;
  let preferMuted = false;
  let playToken = 0;
  let scrubbing = false;
  let locked = false;
  let scrollY = 0;
  let touchStart: { x: number; y: number } | null = null;

  function currentVideo(): HTMLVideoElement | null {
    const node = [...frame.children].find((child) => child instanceof HTMLVideoElement);
    return node instanceof HTMLVideoElement ? node : null;
  }

  function gallery(): boolean {
    return state?.mode === 'reel' || state?.mode === 'photo';
  }

  function lockScroll() {
    if (locked) return;
    locked = true;
    scrollY = window.scrollY;
    const body = document.body;
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
  }

  function unlockScroll() {
    if (!locked) return;
    locked = false;
    const y = scrollY;
    const body = document.body;
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    body.style.position = '';
    body.style.top = '';
    body.style.left = '';
    body.style.right = '';
    body.style.width = '';
    window.scrollTo(0, y);
    requestAnimationFrame(() => {
      window.scrollTo(0, y);
      root.style.scrollBehavior = previous;
    });
  }

  function halt(video: HTMLVideoElement) {
    video.pause();
    if (video.readyState > 0) {
      try {
        video.currentTime = 0;
      } catch {
        /* metadata may still be settling */
      }
    }
  }

  function destroyStream(video: HTMLVideoElement) {
    streams.get(video)?.destroy();
    streams.delete(video);
    video.removeAttribute('src');
    video.removeAttribute('poster');
    delete video.dataset.muxAttached;
    video.load();
  }

  function releaseMedia() {
    for (const video of pool.values()) {
      halt(video);
      destroyStream(video);
      video.remove();
    }
    pool.clear();
    preload.replaceChildren();
    photo.removeAttribute('src');
    warmImages.clear();
    statusEl.hidden = true;
  }

  function setChrome(mode: Mode) {
    viewer.dataset.mode = mode;
    const videoMode = mode === 'video' || mode === 'showreel' || mode === 'reel';
    controls.hidden = !videoMode;
    counterEl.hidden = mode !== 'photo';
    zoomBtn.hidden = mode !== 'photo';
    if (mode !== 'photo') {
      viewer.classList.remove('is-zoomed');
      zoomBtn.textContent = 'Zoom';
      zoomBtn.setAttribute('aria-pressed', 'false');
    }
  }

  function syncPlay() {
    const video = currentVideo();
    const paused = !video || video.paused || video.ended;
    playBtn.setAttribute('aria-label', paused ? 'Play' : 'Pause');
    playBtn.setAttribute('aria-pressed', paused ? 'false' : 'true');
  }

  function syncMute() {
    const video = currentVideo();
    const muted = video ? video.muted : preferMuted;
    muteBtn.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
    muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
  }

  function syncTimeline() {
    const video = currentVideo();
    const duration = video && Number.isFinite(video.duration) ? video.duration : 0;
    const current = video ? video.currentTime : 0;
    durationEl.textContent = formatTime(duration);
    elapsedEl.textContent = formatTime(current);
    if (!scrubbing) {
      const value = duration > 0 ? Math.round((current / duration) * 1000) : 0;
      timeline.value = String(value);
    }
    const label = `${formatTime(current)} of ${formatTime(duration)}`;
    timeline.setAttribute('aria-valuetext', label);
  }

  function showStatus(message: string) {
    statusEl.hidden = false;
    statusEl.textContent = message;
  }

  function bindVideo(video: HTMLVideoElement) {
    if (video.dataset.bound === 'true') return;
    video.dataset.bound = 'true';
    const relevant = () => video === currentVideo();
    video.addEventListener('play', () => {
      if (relevant()) syncPlay();
    });
    video.addEventListener('pause', () => {
      if (relevant()) syncPlay();
    });
    video.addEventListener('ended', () => {
      if (relevant()) syncPlay();
    });
    video.addEventListener('timeupdate', () => {
      if (relevant()) syncTimeline();
    });
    video.addEventListener('durationchange', () => {
      if (relevant()) syncTimeline();
    });
    video.addEventListener('volumechange', () => {
      if (relevant()) syncMute();
    });
    video.addEventListener('error', () => {
      if (relevant()) showStatus('Playback unavailable.');
    });
    video.addEventListener('webkitbeginfullscreen', () => {
      if (relevant()) syncFullscreen();
    });
    video.addEventListener('webkitendfullscreen', () => {
      if (relevant()) syncFullscreen();
    });
    video.addEventListener('loadeddata', () => {
      if (video.dataset.intent === 'play' && relevant() && video.paused) {
        void video.play().catch(() => {
          if (relevant()) syncPlay();
        });
      }
    });
  }

  function clipFor(item: WorkItem, ratio: number): Clip {
    if (item.playbackId) {
      return {
        key: `mux:${item.playbackId}`,
        playbackId: item.playbackId,
        poster: item.poster,
        label: item.title,
        ratio,
      };
    }
    const file = videoSrc(item);
    return { key: file, file, label: item.title, ratio };
  }

  function showreelClip(): Clip | null {
    const playbackId = catalog.showreel.playbackId?.trim();
    if (!isPlaybackId(playbackId)) return null;
    return {
      key: `mux:${playbackId}`,
      playbackId,
      poster: catalog.showreel.poster,
      label: catalog.showreel.title || 'Showreel',
      ratio: 16 / 9,
    };
  }

  function videoFor(clip: Clip): HTMLVideoElement {
    const existing = pool.get(clip.key);
    if (existing) return existing;
    const video = document.createElement('video');
    video.className = 'viewer-media';
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.preload = clip.playbackId ? 'none' : 'auto';
    video.tabIndex = -1;
    if (clip.file) video.src = clip.file;
    bindVideo(video);
    pool.set(clip.key, video);
    return video;
  }

  function retainVideos(keys: string[]) {
    const keep = new Set(keys.filter(Boolean));
    for (const [key, video] of pool) {
      if (keep.has(key)) continue;
      halt(video);
      destroyStream(video);
      video.remove();
      pool.delete(key);
    }
  }

  async function attachMux(video: HTMLVideoElement, playbackId: string): Promise<boolean> {
    if (video.dataset.muxAttached === playbackId && (video.currentSrc || streams.has(video))) return true;
    const playlist = muxStreamUrl(playbackId);
    if (!playlist) {
      if (video === currentVideo()) showStatus('Playback unavailable.');
      return false;
    }
    streams.get(video)?.destroy();
    streams.delete(video);
    video.dataset.muxAttached = playbackId;
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = playlist;
      return true;
    }
    try {
      const module = await import('hls.js');
      const Hls = module.default;
      if (!Hls.isSupported() || !video.isConnected) {
        if (video === currentVideo()) showStatus('Playback unavailable.');
        return false;
      }
      const hls = new Hls({ maxBufferLength: 12, capLevelToPlayerSize: true });
      hls.loadSource(playlist);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        if (video === currentVideo()) showStatus('Playback unavailable.');
        hls.destroy();
        streams.delete(video);
      });
      streams.set(video, hls);
      return true;
    } catch {
      if (video === currentVideo()) showStatus('Playback unavailable.');
      return false;
    }
  }

  async function startPlayback(video: HTMLVideoElement) {
    const token = ++playToken;
    video.dataset.intent = 'play';
    video.muted = preferMuted;
    syncMute();
    const attempt = async () => {
      try {
        await video.play();
        return true;
      } catch {
        return false;
      }
    };
    const started = await attempt();
    if (token !== playToken || video !== currentVideo()) return;
    if (started) return;
    if (!video.muted) {
      video.muted = true;
      preferMuted = true;
      syncMute();
      if (await attempt()) return;
    }
    if (token === playToken) syncPlay();
  }

  function presentVideo(clip: Clip) {
    const token = ++viewToken;
    const neighbors = clipsAround().filter((neighbor) => neighbor.key !== clip.key);
    retainVideos([clip.key, ...neighbors.map((neighbor) => neighbor.key)]);
    const video = videoFor(clip);
    video.setAttribute('aria-label', clip.label);
    video.muted = preferMuted;
    if (clip.poster) video.poster = clip.poster;
    for (const node of [...frame.querySelectorAll('video')]) {
      if (node !== video) {
        halt(node);
        preload.append(node);
      }
    }
    if (video.parentElement !== frame) frame.append(video);
    const extras = neighbors.map((neighbor) => ({ clip: neighbor, video: videoFor(neighbor) }));
    preload.replaceChildren(...extras.map((extra) => extra.video));
    for (const extra of extras) {
      extra.video.muted = true;
      halt(extra.video);
    }
    statusEl.hidden = true;
    frame.style.setProperty('--frame', String(clip.ratio));
    photo.hidden = true;
    video.hidden = false;
    if (!clip.playbackId && video.readyState > 0) {
      try {
        video.currentTime = 0;
      } catch {
        /* ignore seek before data */
      }
    }
    syncTimeline();
    syncPlay();
    if (!clip.file && !clip.playbackId) {
      showStatus('Playback unavailable.');
      return;
    }
    if (extras.some((extra) => extra.clip.playbackId)) {
      video.addEventListener(
        'playing',
        () => {
          if (token !== viewToken) return;
          for (const extra of extras) {
            if (!extra.clip.playbackId) continue;
            void attachMux(extra.video, extra.clip.playbackId);
          }
        },
        { once: true },
      );
    }
    void (async () => {
      if (clip.playbackId) {
        const ready = await attachMux(video, clip.playbackId);
        if (!ready || token !== viewToken || video !== currentVideo()) return;
      }
      void startPlayback(video);
    })();
  }

  function clipsAround(): Clip[] {
    if (state?.mode !== 'reel') return [];
    return [state.items[state.index - 1], state.items[state.index + 1]]
      .filter((item): item is WorkItem => Boolean(item))
      .map((item) => clipFor(item, 9 / 16));
  }

  function retainImages(urls: string[]) {
    const keep = new Set(urls);
    for (const url of warmImages.keys()) {
      if (!keep.has(url)) warmImages.delete(url);
    }
    for (const url of urls) {
      if (warmImages.has(url)) continue;
      const image = new Image();
      image.decoding = 'async';
      image.src = url;
      warmImages.set(url, image);
    }
  }

  function adjacentPhotoUrls(): string[] {
    if (state?.mode !== 'photo') return [];
    const urls: string[] = [];
    const prev = shiftedPhoto(state, -1);
    const next = shiftedPhoto(state, 1);
    if (prev) urls.push(photoSrc(prev.item, prev.frame));
    if (next) urls.push(photoSrc(next.item, next.frame));
    return urls;
  }

  function presentPhoto() {
    if (state?.mode !== 'photo') return;
    releaseVideoOnly();
    const item = state.items[state.index];
    if (!item) return;
    const count = stillCount(item);
    const requestWidth = Math.min(
      3000,
      Math.max(800, Math.round((frame.clientWidth || window.innerWidth) * (window.devicePixelRatio || 1))),
    );
    const src = photoSrc(item, state.frame, requestWidth);
    photo.hidden = false;
    photo.alt = item.photos?.[state.frame]?.alt || `${item.title}, still ${state.frame + 1} of ${count}`;
    photo.src = src;
    statusEl.hidden = true;
    frame.scrollTop = 0;
    frame.scrollLeft = 0;
    counterEl.textContent = `${state.frame + 1} / ${count}`;
    titleEl.textContent = item.title;
    metaEl.textContent = itemMeta(item);
    frame.style.backgroundImage = toneFromTile(item.id);
    retainImages(adjacentPhotoUrls());
    updateNav();
  }

  function releaseVideoOnly() {
    retainVideos([]);
  }

  function itemMeta(item: WorkItem): string {
    return [categoryLabels[item.category], item.detail, item.role].filter(Boolean).join(' · ');
  }

  function toneFromTile(id: string): string {
    const panel = activePanel();
    const tile = panel?.querySelector<HTMLElement>(`[data-work-id="${CSS.escape(id)}"]`)?.closest<HTMLElement>('[data-tile]');
    return tile?.style.backgroundImage || 'linear-gradient(160deg, #141210, #2a241c)';
  }

  function updateNav() {
    const show = gallery() && span() > 1;
    prevBtn.hidden = !show;
    nextBtn.hidden = !show;
    if (!show || !state) return;
    if (state.mode === 'reel') {
      prevBtn.disabled = state.index === 0;
      nextBtn.disabled = state.index === state.items.length - 1;
      return;
    }
    if (state.mode !== 'photo') return;
    prevBtn.disabled = photoAtStart(state);
    nextBtn.disabled = photoAtEnd(state);
  }

  function span(): number {
    if (!state || state.mode === 'showreel' || state.mode === 'video') return 1;
    if (state.mode === 'reel') return state.items.length;
    return state.items.reduce((total, item) => total + stillCount(item), 0);
  }

  function render() {
    if (!state) return;
    viewer.classList.remove('is-zoomed');
    zoomBtn.textContent = 'Zoom';
    zoomBtn.setAttribute('aria-pressed', 'false');
    frame.scrollTop = 0;
    frame.scrollLeft = 0;

    if (state.mode === 'showreel') {
      const clip = showreelClip();
      if (!clip) return;
      setChrome('showreel');
      titleEl.textContent = catalog.showreel.title;
      metaEl.textContent = 'Selected work';
      frame.style.backgroundImage = 'linear-gradient(115deg, #141210 0%, #4a3826 48%, #10100f 100%)';
      presentVideo(clip);
      updateNav();
      return;
    }

    if (state.mode === 'video') {
      setChrome('video');
      titleEl.textContent = state.item.title;
      metaEl.textContent = itemMeta(state.item);
      frame.style.backgroundImage = toneFromTile(state.item.id);
      presentVideo(clipFor(state.item, aspectRatio[state.item.aspect]));
      updateNav();
      return;
    }

    if (state.mode === 'reel') {
      setChrome('reel');
      const item = state.items[state.index];
      if (!item) return;
      titleEl.textContent = item.title;
      metaEl.textContent = itemMeta(item);
      frame.style.backgroundImage = toneFromTile(item.id);
      presentVideo(clipFor(item, 9 / 16));
      updateNav();
      return;
    }

    setChrome('photo');
    presentPhoto();
  }

  function shiftedPhoto(source: PhotoState, delta: number): { item: WorkItem; frame: number } | null {
    let index = source.index;
    let frameIndex = source.frame + delta;
    while (index >= 0 && index < source.items.length) {
      const item = source.items[index];
      if (!item) return null;
      const count = stillCount(item);
      if (frameIndex >= 0 && frameIndex < count) return { item, frame: frameIndex };
      if (frameIndex >= count) {
        frameIndex -= count;
        index += 1;
        continue;
      }
      index -= 1;
      const previous = source.items[index];
      if (!previous) return null;
      frameIndex += stillCount(previous);
    }
    return null;
  }

  function photoAtStart(source: PhotoState): boolean {
    return source.index === 0 && source.frame === 0;
  }

  function photoAtEnd(source: PhotoState): boolean {
    const item = source.items[source.index];
    if (!item) return true;
    return source.index === source.items.length - 1 && source.frame === stillCount(item) - 1;
  }

  function step(delta: number) {
    if (!state) return;
    if (state.mode === 'reel') {
      const next = state.index + delta;
      if (next < 0 || next >= state.items.length) return;
      const playing = currentVideo();
      if (playing) halt(playing);
      state = { ...state, index: next };
      render();
      return;
    }
    if (state.mode === 'photo') {
      const moved = shiftedPhoto(state, delta);
      if (!moved) return;
      const index = state.items.indexOf(moved.item);
      state = { mode: 'photo', items: state.items, index, frame: moved.frame };
      render();
    }
  }

  function seekBy(amount: number) {
    const video = currentVideo();
    if (!video || !Number.isFinite(video.duration)) return;
    video.currentTime = Math.min(video.duration, Math.max(0, video.currentTime + amount));
    syncTimeline();
  }

  function togglePlay() {
    const video = currentVideo();
    if (!video) return;
    if (video.paused || video.ended) void startPlayback(video);
    else {
      video.dataset.intent = 'pause';
      video.pause();
    }
  }

  function toggleMute() {
    const video = currentVideo();
    if (!video) return;
    video.muted = !video.muted;
    preferMuted = video.muted;
    syncMute();
  }

  function toggleZoom() {
    if (state?.mode !== 'photo') return;
    const on = viewer.classList.toggle('is-zoomed');
    zoomBtn.textContent = on ? 'Fit' : 'Zoom';
    zoomBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (!on) {
      frame.scrollTop = 0;
      frame.scrollLeft = 0;
    }
  }

  function fullscreenVideo(): WebkitVideo | null {
    const video = currentVideo();
    return video ? (video as WebkitVideo) : null;
  }

  function fullscreenActive(): boolean {
    const doc = document as WebkitDocument;
    return Boolean(document.fullscreenElement || doc.webkitFullscreenElement || fullscreenVideo()?.webkitDisplayingFullscreen);
  }

  function syncFullscreen() {
    const on = viewer.open && fullscreenActive();
    fullscreenBtn.setAttribute('aria-label', on ? 'Exit fullscreen' : 'Fullscreen');
    fullscreenBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function endFullscreen() {
    const doc = document as WebkitDocument;
    const video = fullscreenVideo();
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
      return;
    }
    if (doc.webkitFullscreenElement) {
      doc.webkitExitFullscreen?.();
      return;
    }
    if (video?.webkitDisplayingFullscreen) video.webkitExitFullscreen?.();
  }

  async function enterFullscreen() {
    const shell = viewer.querySelector<HTMLElement>('.viewer-shell') ?? viewer;
    const vendor = shell as HTMLElement & { webkitRequestFullscreen?: () => void };
    try {
      if (shell.requestFullscreen) {
        await shell.requestFullscreen();
        return;
      }
      if (vendor.webkitRequestFullscreen) {
        vendor.webkitRequestFullscreen();
        return;
      }
    } catch {
      /* Fall through to the video element for mobile browsers. */
    }
    const video = fullscreenVideo();
    if (!video) return;
    try {
      if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
        return;
      }
      if (video.requestFullscreen) await video.requestFullscreen();
    } catch {
      /* Fullscreen is unavailable in this browser. */
    }
  }

  function toggleFullscreen() {
    if (fullscreenActive()) endFullscreen();
    else void enterFullscreen();
  }

  function open(next: ViewerState, source: HTMLElement | null) {
    if (next.mode === 'showreel' && !showreelClip()) return;
    state = next;
    opener = source;
    document.querySelector<HTMLDialogElement>('[data-showreel]')?.close();
    lockScroll();
    if (!viewer.open) viewer.showModal();
    render();
    const focusTarget = next.mode === 'photo' ? closeBtn : playBtn;
    focusTarget.focus({ preventScroll: true });
  }

  function openItem(item: WorkItem, source: HTMLElement) {
    const items = panelItems(byId);
    if (isReel(item)) {
      const reels = items.filter((entry) => isReel(entry));
      const playlist = reels.length > 0 ? reels : [item];
      const index = Math.max(0, playlist.findIndex((entry) => entry.id === item.id));
      open({ mode: 'reel', items: playlist, index }, source);
      return;
    }
    if (item.mediaType === 'photos') {
      const photos = items.filter((entry) => entry.mediaType === 'photos');
      const playlist = photos.length > 0 ? photos : [item];
      const index = Math.max(0, playlist.findIndex((entry) => entry.id === item.id));
      open({ mode: 'photo', items: playlist, index, frame: 0 }, source);
      return;
    }
    open({ mode: 'video', item }, source);
  }

  closeBtn.addEventListener('click', () => viewer.close());
  playBtn.addEventListener('click', togglePlay);
  muteBtn.addEventListener('click', toggleMute);
  fullscreenBtn.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', syncFullscreen);
  document.addEventListener('webkitfullscreenchange', syncFullscreen as EventListener);
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  zoomBtn.addEventListener('click', toggleZoom);

  timeline.addEventListener('pointerdown', () => {
    scrubbing = true;
  });
  window.addEventListener('pointerup', () => {
    scrubbing = false;
  });
  timeline.addEventListener('input', () => {
    const video = currentVideo();
    if (!video || !Number.isFinite(video.duration)) return;
    video.currentTime = (Number(timeline.value) / 1000) * video.duration;
    syncTimeline();
  });

  photo.addEventListener('error', () => {
    if (state?.mode !== 'photo') return;
    const item = state.items[state.index];
    if (!item) return;
    const fallback = photoFallback(item, state.frame);
    if (photo.src !== fallback) photo.src = fallback;
  });

  viewer.addEventListener('close', () => {
    endFullscreen();
    releaseMedia();
    state = null;
    fullscreenBtn.setAttribute('aria-label', 'Fullscreen');
    fullscreenBtn.setAttribute('aria-pressed', 'false');
    unlockScroll();
    viewer.classList.remove('is-zoomed');
    opener?.focus({ preventScroll: true });
    opener = null;
  });

  viewer.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') return;
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      if (gallery()) step(1);
      else seekBy(5);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (gallery()) step(-1);
      else seekBy(-5);
    } else if (event.key === ' ' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault();
      if (state?.mode !== 'photo') togglePlay();
    } else if ((event.key === 'm' || event.key === 'M') && state?.mode !== 'photo') {
      event.preventDefault();
      toggleMute();
    }
  });

  stage.addEventListener(
    'touchstart',
    (event) => {
      if (!gallery() || event.touches.length !== 1) return;
      const point = event.touches[0];
      if (!point) return;
      touchStart = { x: point.clientX, y: point.clientY };
    },
    { passive: true },
  );

  stage.addEventListener(
    'touchend',
    (event) => {
      if (!touchStart) return;
      const point = event.changedTouches[0];
      const start = touchStart;
      touchStart = null;
      if (!point || viewer.classList.contains('is-zoomed')) return;
      const dx = point.clientX - start.x;
      const dy = point.clientY - start.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 48) return;
      step(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : dy < 0 ? 1 : -1);
    },
    { passive: true },
  );

  const pauseForHide = () => {
    const video = currentVideo();
    if (video) video.dataset.intent = 'pause';
    video?.pause();
    for (const item of pool.values()) item.pause();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseForHide();
  });

  window.addEventListener('pagehide', pauseForHide);

  window.addEventListener('popstate', () => {
    if (viewer.open) viewer.close();
  });

  document.addEventListener(
    'click',
    (event) => {
      if (!(event.target instanceof Element)) return;
      const showreel = event.target.closest<HTMLElement>('[data-open-showreel]');
      if (showreel) {
        event.preventDefault();
        event.stopPropagation();
        if (showreelClip()) open({ mode: 'showreel' }, showreel);
        return;
      }
      const tile = event.target.closest<HTMLElement>('[data-work-id]');
      if (!tile) return;
      const item = byId.get(tile.dataset.workId ?? '');
      if (!item) return;
      event.preventDefault();
      openItem(item, tile);
    },
    true,
  );
}
