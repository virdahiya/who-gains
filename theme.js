/* Light and dark. Loaded in the head, so the page never flashes the wrong colour.
   OPENS_IN is what a first-time visitor sees; after that the page remembers their choice. */
(() => {
  const OPENS_IN = 'dark', root = document.documentElement, AIR = { light: '#d6d8db', dark: '#16171a' };
  let now = OPENS_IN; try { now = localStorage.getItem('theme') || OPENS_IN; } catch {}
  const set = t => { now = t; root.dataset.theme = t; document.querySelector('meta[name=theme-color]')?.setAttribute('content', AIR[t]); };
  set(now === 'light' ? 'light' : 'dark');
  addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('button'), say = () => { b.setAttribute('aria-label', now === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); b.title = b.getAttribute('aria-label'); };
    b.type = 'button'; b.className = 'lamp'; b.innerHTML = '<i></i>'; say(); document.querySelector('.top nav').append(b);
    const swap = () => { set(now === 'dark' ? 'light' : 'dark'); say(); try { localStorage.setItem('theme', now); } catch {} dispatchEvent(new Event('theme')); };                    // every drawing listens for this and lights itself again
    b.addEventListener('click', () => {
      const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) swap();
      else document.startViewTransition(swap).ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    });
  });
})();
