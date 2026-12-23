import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

const KEY = 'theme';
const query = window.matchMedia('(prefers-color-scheme: dark)');

function savedChoice() {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : 'auto';
  } catch { return 'auto'; }
}

const resolve = choice => (choice === 'auto' ? (query.matches ? 'dark' : 'light') : choice);

function paint(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#000000' : '#ffffff');
}

/* 'auto' follows the visitor's device. A tap on the switch is remembered on that device. */
export function useTheme() {
  const [choice, setChoice] = useState(savedChoice);
  const [theme, setTheme] = useState(() => resolve(savedChoice()));

  useEffect(() => {
    const sync = () => { const next = resolve(choice); setTheme(next); paint(next); };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, [choice]);

  const choose = useCallback((next, origin) => {
    try {
      if (next === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, next);
    } catch { /* private browsing: the choice lasts for this visit */ }
    const target = resolve(next);
    const apply = () => { setChoice(next); setTheme(target); paint(target); };
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || !document.startViewTransition || document.documentElement.dataset.theme === target) { apply(); return; }

    const box = origin?.getBoundingClientRect();
    const x = box ? box.left + box.width / 2 : window.innerWidth / 2;
    const y = box ? box.top + box.height / 2 : 0;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const transition = document.startViewTransition(() => flushSync(apply));
    transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(.65, 0, .35, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    }).catch(() => {});
  }, []);

  return { theme, choice, choose };
}
