const DESKTOP = '(min-width: 768px)';

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function tabFromPath(pathname: string): string {
  if (pathname === '/' || pathname === '') return 'selected';
  const match = pathname.match(/^\/work\/([a-z0-9-]+)\/?$/);
  return match?.[1] ?? 'selected';
}

function clearPacked(tile: HTMLElement) {
  tile.style.width = '';
  tile.style.height = '';
  tile.style.flex = '';
  tile.style.aspectRatio = '';
}

function packJustified(panel: HTMLElement) {
  const tiles = [...panel.querySelectorAll<HTMLElement>('[data-tile]')];
  const phone = !window.matchMedia(DESKTOP).matches;
  const width = panel.clientWidth;
  if (!width || tiles.length === 0) return;

  if (panel.dataset.pack !== 'justified') {
    tiles.forEach(clearPacked);
    return;
  }

  const styles = getComputedStyle(panel);
  const gap = Number.parseFloat(styles.columnGap || styles.gap) || (phone ? 8 : 12);
  const targetHeight = phone ? 210 : 280;
  const phoneMode = panel.dataset.phone;

  const rows: HTMLElement[][] = [];

  if (phone && phoneMode === 'pairs') {
    for (let index = 0; index < tiles.length; index += 2) {
      rows.push(tiles.slice(index, index + 2));
    }
  } else if (phone && phoneMode === 'solo-pairs') {
    let index = 0;
    while (index < tiles.length) {
      const current = tiles[index];
      if (!current) break;
      const ratio = Number(current.dataset.ratio) || 1;
      const next = tiles[index + 1];
      const nextRatio = next ? Number(next.dataset.ratio) || 1 : 99;
      if (ratio >= 1.35 || !next || nextRatio >= 1.35) {
        rows.push([current]);
        index += 1;
      } else {
        rows.push([current, next]);
        index += 2;
      }
    }
  } else {
    let row: HTMLElement[] = [];
    let ratioSum = 0;
    for (const tile of tiles) {
      const ratio = Number(tile.dataset.ratio) || 1;
      const projected = (ratioSum + ratio) * targetHeight + gap * row.length;
      if (row.length > 0 && projected > width) {
        rows.push(row);
        row = [];
        ratioSum = 0;
      }
      row.push(tile);
      ratioSum += ratio;
    }
    if (row.length) rows.push(row);
  }

  rows.forEach((row, rowIndex) => {
    const ratios = row.map((tile) => Number(tile.dataset.ratio) || 1);
    const sum = ratios.reduce((total, ratio) => total + ratio, 0);
    const available = width - gap * (row.length - 1);
    const isLast = rowIndex === rows.length - 1;
    let height = available / sum;

    if (isLast) {
      const naturalWidth = sum * targetHeight;
      if (naturalWidth < available * 0.92) height = targetHeight;
    }

    const maxHeight = phone ? 460 : 420;
    height = Math.max(120, Math.min(height, maxHeight));

    row.forEach((tile, tileIndex) => {
      const tileWidth = ratios[tileIndex]! * height;
      tile.style.flex = '0 0 auto';
      tile.style.width = `${tileWidth}px`;
      tile.style.height = `${height}px`;
      tile.style.aspectRatio = 'auto';
    });
  });
}

let packedKey = '';

function layoutActive(root: HTMLElement) {
  const panel = root.querySelector<HTMLElement>('.panel.is-active');
  if (!panel) return;
  const key = `${panel.dataset.panel}:${panel.clientWidth}:${window.innerWidth}`;
  if (key === packedKey) return;
  packedKey = key;
  packJustified(panel);
}

function moveIndicator(root: HTMLElement) {
  const indicator = root.querySelector<HTMLElement>('[data-indicator]');
  const current = root.querySelector<HTMLElement>('.tab-link.is-active');
  if (!indicator || !current) return;
  indicator.style.width = `${current.offsetWidth}px`;
  indicator.style.transform = `translateX(${current.offsetLeft}px)`;
}

function centerTab(root: HTMLElement, behavior: ScrollBehavior) {
  const scroller = root.querySelector<HTMLElement>('[data-tabbar]');
  const current = root.querySelector<HTMLElement>('.tab-link.is-active');
  if (!scroller || !current) return;
  if (scroller.scrollWidth <= scroller.clientWidth + 1) return;
  const left = current.offsetLeft - (scroller.clientWidth - current.offsetWidth) / 2;
  scroller.scrollTo({ left: Math.max(0, left), behavior });
}

function holdScroll(keep: boolean, run: () => void) {
  const y = window.scrollY;
  const scrolling = document.documentElement;
  const previous = scrolling.style.scrollBehavior;
  if (keep) scrolling.style.scrollBehavior = 'auto';
  run();
  if (!keep) {
    scrolling.style.scrollBehavior = previous;
    return;
  }
  window.scrollTo(0, y);
  requestAnimationFrame(() => {
    window.scrollTo(0, y);
    scrolling.style.scrollBehavior = previous;
  });
}

function activate(root: HTMLElement, tabId: string, href: string | null, push: boolean, keepScroll = true) {
  holdScroll(keepScroll, () => {
    const links = [...root.querySelectorAll<HTMLAnchorElement>('[data-tab]')];
    const known = links.some((link) => link.dataset.tab === tabId);
    const nextId = known ? tabId : 'selected';

    root.querySelectorAll<HTMLElement>('.panel').forEach((panel) => {
      const on = panel.dataset.panel === nextId;
      panel.classList.toggle('is-active', on);
      panel.classList.toggle('is-entering', on);
      panel.toggleAttribute('inert', !on);
      panel.setAttribute('aria-hidden', on ? 'false' : 'true');
    });

    links.forEach((link) => {
      const on = link.dataset.tab === nextId;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    if (push && href) {
      const next = new URL(href, window.location.origin);
      const current = `${window.location.pathname}${window.location.search}`;
      const target = `${next.pathname}${next.search}`;
      if (current !== target) history.pushState({ tab: nextId }, '', target);
    }

    layoutActive(root);
    moveIndicator(root);
    centerTab(root, prefersReducedMotion() ? 'auto' : 'smooth');
  });
}

export function initWorkBoard() {
  const root = document.querySelector<HTMLElement>('[data-work-board]');
  if (!root || root.dataset.ready === 'true') return;
  root.dataset.ready = 'true';

  const refresh = () => {
    layoutActive(root);
    moveIndicator(root);
  };

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[data-tab], a[data-home]');
    if (!link) return;
    const inBoard = root.contains(link);
    if (!inBoard && !link.hasAttribute('data-home')) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;

    const url = new URL(link.href, window.location.origin);
    if (url.origin !== window.location.origin) return;
    if (url.hash) return;

    const tabId = link.dataset.tab ?? tabFromPath(url.pathname);
    const home = link.hasAttribute('data-home');
    event.preventDefault();
    packedKey = '';
    activate(root, tabId, `${url.pathname}${url.search}`, true, !home);

    if (home) {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  });

  window.addEventListener('popstate', () => {
    packedKey = '';
    activate(root, tabFromPath(window.location.pathname), null, false, false);
  });

  const observer = new ResizeObserver(() => refresh());
  observer.observe(root);

  document.fonts?.ready.then(refresh).catch(() => {});
  refresh();
  centerTab(root, 'auto');
}
