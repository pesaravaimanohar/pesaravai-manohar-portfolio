import { useEffect, useRef } from 'react';

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const watchers = new Set();
let frame = 0;
function run() { frame = 0; watchers.forEach(fn => fn()); }
function request() { if (!frame) frame = requestAnimationFrame(run); }

function watch(fn) {
  if (!watchers.size) {
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
  }
  watchers.add(fn);
  request();
  return () => {
    watchers.delete(fn);
    if (!watchers.size) {
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
    }
  };
}

/* Reports how far an element has scrolled, from 0 to 1.
   'pin'  : from its top reaching the top of the screen to its bottom reaching the bottom.
   'enter': from its top entering the screen to its centre reaching the centre. */
export function useScrollProgress(onProgress, mode = 'pin') {
  const ref = useRef(null);
  const callback = useRef(onProgress);
  callback.current = onProgress;
  useEffect(() => {
    let last = -1;
    return watch(() => {
      const el = ref.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const height = window.innerHeight;
      const raw = mode === 'pin'
        ? -box.top / Math.max(1, box.height - height)
        : (height - box.top) / Math.max(1, height / 2 + box.height / 2);
      const progress = clamp(raw);
      if (progress === last) return;
      last = progress;
      callback.current(progress, el);
    });
  }, [mode]);
  return ref;
}

/* Adds .in to every [data-reveal] element the first time it is seen. */
export function useReveals() {
  useEffect(() => {
    const items = document.querySelectorAll('[data-reveal]');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      observer.unobserve(entry.target);
    }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    items.forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }, []);
}
