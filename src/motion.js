import { useEffect, useRef, useState } from 'react';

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

/* The id of the section being read: the last one whose top has passed 40% of the screen. */
export function useCurrentSection(ids) {
  const [current, setCurrent] = useState(null);
  useEffect(() => watch(() => {
    const line = window.innerHeight * 0.4;
    setCurrent(ids.findLast(id => document.getElementById(id)?.getBoundingClientRect().top <= line) ?? null);
    return false;
  }), [ids]);
  return current;
}

/* A highlight that slides like jelly. Its two edges are separate springs: the front one is
   quicker, so the shape stretches towards the next item and the back catches up. */
export function useJelly(active) {
  const pill = useRef(null);
  const state = useRef({ left: 0, right: 0, vLeft: 0, vRight: 0, shown: false });
  useEffect(() => {
    const el = pill.current;
    const item = active ? el.parentElement.querySelector(`[href="#${active}"]`) : null;
    const s = state.current;
    el.style.opacity = item ? 1 : 0;
    if (!item) { s.shown = false; return undefined; }

    let id = 0;
    let last = 0;
    let to;
    const measure = () => { to = { left: item.offsetLeft, right: item.offsetLeft + item.offsetWidth }; };
    const draw = () => {
      const width = Math.max(8, s.right - s.left);
      const stretch = width / (to.right - to.left) - 1;
      el.style.width = `${width}px`;
      el.style.transform = `translateX(${s.left}px) scaleY(${clamp(1 - stretch * 0.22, 0.76, 1.1)})`;
    };
    const land = () => { measure(); Object.assign(s, to, { vLeft: 0, vRight: 0, shown: true }); draw(); };
    const step = now => {
      const forward = to.left + to.right > s.left + s.right;
      let time = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      for (; time > 0; time -= 0.004) {
        const dt = Math.min(0.004, time);
        const front = { k: 300, c: 18 };
        const back = { k: 130, c: 12 };
        const l = forward ? back : front;
        const r = forward ? front : back;
        s.vLeft += ((to.left - s.left) * l.k - s.vLeft * l.c) * dt;
        s.vRight += ((to.right - s.right) * r.k - s.vRight * r.c) * dt;
        s.left += s.vLeft * dt;
        s.right += s.vRight * dt;
      }
      const resting = Math.abs(to.left - s.left) + Math.abs(to.right - s.right) < 0.2 && Math.abs(s.vLeft) + Math.abs(s.vRight) < 2;
      if (resting) { land(); return; }
      draw();
      id = requestAnimationFrame(step);
    };

    measure();
    if (!s.shown || prefersStill()) land(); else id = requestAnimationFrame(step);
    /* Fonts loading or the window resizing moves the tabs without a change of section. */
    const width = item.offsetWidth;
    const resize = new ResizeObserver(() => { if (item.offsetWidth !== width || item.offsetLeft !== to.left) { cancelAnimationFrame(id); land(); } });
    resize.observe(el.parentElement);
    return () => { cancelAnimationFrame(id); resize.disconnect(); };
  }, [active]);
  return pill;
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
