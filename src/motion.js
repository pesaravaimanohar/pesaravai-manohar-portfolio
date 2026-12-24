import { useEffect, useRef } from 'react';

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* How long scroll-linked motion takes to settle, in milliseconds. A flick on a phone
   moves the page in big jumps; easing towards the new position keeps the motion calm. */
const SETTLE = 110;

const watchers = new Set();
let frame = 0;
let before = 0;

function run(now) {
  const elapsed = before ? Math.min(64, now - before) : 16;
  let moving = false;
  watchers.forEach(step => { if (step(elapsed)) moving = true; });
  before = moving ? now : 0;
  frame = moving ? requestAnimationFrame(run) : 0;
}
function request() { if (!frame) frame = requestAnimationFrame(run); }

function watch(step) {
  if (!watchers.size) {
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
  }
  watchers.add(step);
  request();
  return () => {
    watchers.delete(step);
    if (!watchers.size) {
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
    }
  };
}

/* Reports how far an element has scrolled, from 0 to 1.
   'pin'  : while its first child, which is sticky, stays pinned to the top of the screen.
   'enter': from its top entering the screen to its centre reaching the centre. */
export function useScrollProgress(onProgress, mode = 'pin') {
  const ref = useRef(null);
  const callback = useRef(onProgress);
  callback.current = onProgress;
  useEffect(() => {
    let shown = -1;
    return watch(elapsed => {
      const el = ref.current;
      if (!el) return false;
      const box = el.getBoundingClientRect();
      /* The pinned child keeps its height when a phone's address bar hides. window.innerHeight does not. */
      const height = mode === 'pin' ? el.firstElementChild.offsetHeight : document.documentElement.clientHeight;
      const target = clamp(mode === 'pin'
        ? -box.top / Math.max(1, box.height - height)
        : (height - box.top) / Math.max(1, height / 2 + box.height / 2));
      if (target === shown) return false;
      const gap = target - shown;
      const settled = shown < 0 || Math.abs(gap) < 0.0008 || prefersStill();
      shown = settled ? target : shown + gap * (1 - Math.exp(-elapsed / SETTLE));
      callback.current(shown, el);
      return !settled;
    });
  }, [mode]);
  return ref;
}

/* Adds .in to every [data-reveal] element the first time it is seen,
   and .playing to every [data-loop] element only while it is on screen. */
export function useReveals() {
  useEffect(() => {
    const items = document.querySelectorAll('[data-reveal]');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      observer.unobserve(entry.target);
    }), { threshold: 0.08 });
    items.forEach(item => observer.observe(item));
    const loops = new IntersectionObserver(entries => entries.forEach(entry => entry.target.classList.toggle('playing', entry.isIntersecting)));
    document.querySelectorAll('[data-loop]').forEach(item => loops.observe(item));
    return () => { observer.disconnect(); loops.disconnect(); };
  }, []);
}
