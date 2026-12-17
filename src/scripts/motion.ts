import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let lenis: Lenis | null = null;
let revealFrame = 0;
let removeListeners: (() => void) | null = null;

function samePageHash(link: HTMLAnchorElement): HTMLElement | null {
  if (link.hasAttribute('data-tab') || link.hasAttribute('data-home')) return null;
  if (link.target && link.target !== '_self') return null;
  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname !== window.location.pathname || !url.hash) return null;
  const id = decodeURIComponent(url.hash.slice(1));
  return document.getElementById(id);
}

function overlayOpen(): boolean {
  return document.body.style.position === 'fixed' || document.querySelector('dialog[open]') !== null;
}

function syncLenisToPage() {
  if (!lenis) return;
  if (overlayOpen()) {
    lenis.stop();
    return;
  }
  lenis.start();
}

function alreadyOnScreen(node: HTMLElement): boolean {
  const rect = node.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < window.innerHeight * 0.96;
}

function clearPendingReveal(node: HTMLElement) {
  gsap.killTweensOf(node);
  gsap.set(node, { clearProps: 'opacity,visibility,transform' });
  delete node.dataset.revealState;
}

function releaseHiddenPanelReveals() {
  for (const trigger of [...ScrollTrigger.getAll()]) {
    const node = trigger.trigger;
    if (!(node instanceof HTMLElement) || !node.hasAttribute('data-reveal')) continue;
    const panel = node.closest('.panel');
    if (!panel || panel.classList.contains('is-active')) continue;
    if (node.dataset.revealState === 'shown') continue;
    trigger.kill();
    clearPendingReveal(node);
  }
}

function armReveals() {
  releaseHiddenPanelReveals();

  const pending: HTMLElement[] = [];
  for (const node of document.querySelectorAll<HTMLElement>('[data-reveal]')) {
    if (node.dataset.revealState === 'shown' || node.dataset.revealState === 'armed') continue;
    const panel = node.closest('.panel');
    if (panel && !panel.classList.contains('is-active')) continue;
    if (alreadyOnScreen(node)) {
      node.dataset.revealState = 'shown';
      continue;
    }
    pending.push(node);
  }

  if (pending.length === 0) return;

  gsap.set(pending, { opacity: 0, y: 14, force3D: true });
  for (const node of pending) node.dataset.revealState = 'armed';

  ScrollTrigger.batch(pending, {
    start: 'top 97%',
    once: true,
    onEnter: (batch) => {
      const items = batch.filter((node): node is HTMLElement => node instanceof HTMLElement);
      gsap.to(items, {
        opacity: 1,
        y: 0,
        duration: 0.65,
        ease: 'power2.out',
        stagger: 0.04,
        overwrite: 'auto',
        onComplete: () => {
          gsap.set(items, { clearProps: 'transform' });
        },
      });
      for (const node of items) node.dataset.revealState = 'shown';
    },
  });
}

function scheduleReveals() {
  cancelAnimationFrame(revealFrame);
  revealFrame = requestAnimationFrame(() => {
    armReveals();
    ScrollTrigger.refresh();
  });
}

function showReveal(node: HTMLElement) {
  gsap.killTweensOf(node);
  gsap.set(node, { clearProps: 'opacity,visibility,transform' });
  node.dataset.revealState = 'shown';
}

function startMotion() {
  if (lenis) return;

  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.setAttribute('data-lenis-prevent', '');
  });

  lenis = new Lenis({
    lerp: 0.12,
    smoothWheel: true,
    syncTouch: false,
    autoRaf: false,
    allowNestedScroll: true,
    stopInertiaOnNavigate: true,
  });

  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(onTick);
  gsap.ticker.lagSmoothing(0);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const onAnchorClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest('a[href]');
    if (!(link instanceof HTMLAnchorElement)) return;
    const target = samePageHash(link);
    if (!target || !lenis) return;
    event.preventDefault();
    const url = new URL(link.href, window.location.href);
    if (window.location.hash !== url.hash) {
      history.pushState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
    lenis.scrollTo(target, { duration: 1.05, offset: 0 });
  };

  const onBoardClick = (event: MouseEvent) => {
    if (!(event.target instanceof Element) || !lenis) return;
    const link = event.target.closest('a[data-tab], a[data-home]');
    if (!link) return;
    lenis.reset();
  };

  const onFocusIn = (event: FocusEvent) => {
    const node = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-reveal]') : null;
    if (!node || node.dataset.revealState === 'shown') return;
    showReveal(node);
  };

  const onToggle = (event: Event) => {
    if (!(event.target instanceof HTMLDialogElement)) return;
    queueMicrotask(syncLenisToPage);
  };

  const onPopState = () => {
    requestAnimationFrame(() => lenis?.reset());
  };

  const board = document.querySelector<HTMLElement>('[data-work-board]');
  const classObserver = board ? new MutationObserver(() => scheduleReveals()) : null;
  classObserver?.observe(board!, { subtree: true, attributes: true, attributeFilter: ['class'] });

  let resizeFrame = 0;
  const resizeObserver = board
    ? new ResizeObserver(() => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => {
          lenis?.resize();
          ScrollTrigger.refresh();
        });
      })
    : null;
  if (board) resizeObserver?.observe(board);

  const styleObserver = new MutationObserver(() => {
    queueMicrotask(syncLenisToPage);
  });
  styleObserver.observe(document.body, { attributes: true, attributeFilter: ['style'] });

  document.addEventListener('click', onAnchorClick, true);
  window.addEventListener('click', onBoardClick);
  document.addEventListener('focusin', onFocusIn);
  document.addEventListener('toggle', onToggle, true);
  window.addEventListener('popstate', onPopState);
  document.fonts?.ready.then(() => ScrollTrigger.refresh()).catch(() => {});

  armReveals();

  removeListeners = () => {
    document.removeEventListener('click', onAnchorClick, true);
    window.removeEventListener('click', onBoardClick);
    document.removeEventListener('focusin', onFocusIn);
    document.removeEventListener('toggle', onToggle, true);
    window.removeEventListener('popstate', onPopState);
    classObserver?.disconnect();
    resizeObserver?.disconnect();
    styleObserver.disconnect();
  };
}

function onTick(time: number) {
  lenis?.raf(time * 1000);
}

function stopMotion() {
  cancelAnimationFrame(revealFrame);
  removeListeners?.();
  removeListeners = null;
  gsap.ticker.remove(onTick);
  lenis?.destroy();
  lenis = null;
  for (const trigger of [...ScrollTrigger.getAll()]) trigger.kill();
  for (const node of document.querySelectorAll<HTMLElement>('[data-reveal]')) {
    clearPendingReveal(node);
  }
}

function syncMotionPreference() {
  if (reducedMotion.matches) stopMotion();
  else startMotion();
}

export function initMotion() {
  if (document.documentElement.dataset.motion === 'ready') return;
  document.documentElement.dataset.motion = 'ready';
  reducedMotion.addEventListener('change', syncMotionPreference);
  syncMotionPreference();
}
