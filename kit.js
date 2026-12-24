/* small helpers every page shares */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)');
const sized = (el, then) => { let raf = 0; then(); new ResizeObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; then(); }); }).observe(el); addEventListener('theme', then); };      // draw at once, so nothing shows empty; later resizes wait a frame, so one never sets off another

const press = (buttons, then) => buttons.forEach((b, i) => b.addEventListener('click', () => { buttons.forEach(o => o.setAttribute('aria-pressed', o === b)); then(i); }));

/* runs a picture only while it is on screen and something is moving */
function mover(box, step, most = .034) { let raf = 0, last = 0, near = false, busy = false; const tick = now => { raf = 0; if (now - last < 15 && last) { raf = requestAnimationFrame(tick); return; } const dt = Math.min(most, (now - last) / 1000); last = now; busy = step(dt, now / 1000); if (busy && near) raf = requestAnimationFrame(tick); };
  const wake = () => { busy = true; if (near && !raf) { last = performance.now() - 16; raf = requestAnimationFrame(tick); } }; new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && busy) wake(); }).observe(box); return wake; }
const arrive = (box, share, then) => new IntersectionObserver(([e], me) => { if (e.isIntersecting || e.boundingClientRect.bottom < 0) { me.disconnect(); then(); } }, { threshold: share }).observe(box);
const glide = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* a value that glides to where it is sent, and a picture that follows it */
const ease = t => t * t * (3 - 2 * t), money = v => '$' + Math.round(v).toLocaleString('en');
/* the bar across the top turns solid once the opening is behind it */
const bar = () => $('.top').classList.toggle('solid', scrollY > 30); addEventListener('scroll', bar, { passive: true }); bar();
