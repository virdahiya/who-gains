/* The film. On the page it is a silent preview: the film's own first 24 seconds, which are told in words.
   Pressed, the same picture opens out over the page and the film starts from the beginning, with sound. */
{ const box = $('#film'), frame = box.querySelector('.frame'), glimpse = frame.querySelector('video'), hold = box.querySelector('.hold'), title = box.querySelector('.bill b'), FULL = frame.href;
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'), still = calm.matches || navigator.connection?.saveData;

  // the preview: fetched when it is nearly on screen, played only while it is seen
  let seen = false, held = false, left = 0;                                      // left: where a visitor stopped the film
  const roll = () => { if (still) return; if (seen && !held && !room.open) glimpse.play().catch(() => {}); else glimpse.pause(); };
  if (still) hold.hidden = true; else {
    new IntersectionObserver(([e], me) => { if (!e.isIntersecting) return; me.disconnect(); glimpse.src = innerWidth < 800 ? 'film/preview-phone.mp4' : 'film/preview.mp4'; }, { rootMargin: '900px 0px' }).observe(frame);
    new IntersectionObserver(([e]) => { seen = e.intersectionRatio > .3; roll(); }, { threshold: [0, .3, .6] }).observe(frame);
    glimpse.addEventListener('playing', () => frame.classList.add('moving'), { once: true });
    hold.addEventListener('click', () => { held = !held; hold.textContent = held ? 'Play the preview' : 'Pause the preview'; roll(); });
  }

  // the room it is watched in
  const room = document.createElement('dialog'); room.className = 'cinema'; room.setAttribute('aria-label', 'The film: Who gains?');
  room.innerHTML = `<div class="screen"><video playsinline preload="none"></video><canvas></canvas></div>
    <div class="last"><button type="button" data-do="again">Watch it again</button><button type="button" data-do="on">See how it works</button></div>
    <div class="desk"><button type="button" data-do="play">Pause</button><input type="range" min="0" max="1000" value="0" aria-label="Place in the film"><time>0:00</time><button type="button" data-do="sound">Sound off</button><button type="button" data-do="full">Full screen</button><button type="button" data-do="close">Close</button></div>`;
  document.body.append(room);
  const screen_ = room.firstElementChild, film = screen_.firstElementChild, cover = screen_.lastElementChild, desk = room.querySelector('.desk'), line = desk.querySelector('input'), clock = desk.querySelector('time'), key = Object.fromEntries([...room.querySelectorAll('[data-do]')].map(b => [b.dataset.do, b]));
  const fetchIt = () => { if (!film.src) { film.preload = 'metadata'; film.src = FULL; } };      // only its first bytes, when a hand comes near, so it starts at once
  for (const e of ['pointerenter', 'focusin', 'touchstart']) box.addEventListener(e, fetchIt, { passive: true, once: true });

  let quiet = 0; const awake = () => { room.classList.remove('idle'); clearTimeout(quiet); quiet = setTimeout(() => { if (!film.paused && !desk.matches(':focus-within:has(:focus-visible)')) room.classList.add('idle'); }, 2300); };
  const from = () => { const a = frame.getBoundingClientRect(), b = screen_.getBoundingClientRect(); return `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})`; };
  const move = (back, then) => { if (calm.matches) return then?.(); const o = { duration: back ? 420 : 680, easing: 'cubic-bezier(.3, .8, .2, 1)', fill: 'both' }, k = [{ transform: from() }, { transform: 'none' }], g = [{ backgroundColor: 'rgb(6 9 9 / 0)' }, { backgroundColor: 'rgb(6 9 9)' }]; if (back) { k.reverse(); g.reverse(); }
    room.animate(g, o); const a = screen_.animate(k, o); a.finished.then(() => { a.cancel(); room.getAnimations().forEach(x => x.cancel()); then?.(); }).catch(() => {}); };
  function open() {
    if (room.open) return; fetchIt(); film.preload = 'auto'; history.scrollRestoration = 'manual'; history.pushState({ film: true }, ''); const now = glimpse.readyState > 1 ? glimpse : frame.querySelector('img'); cover.width = 1280; cover.height = 720; try { cover.getContext('2d').drawImage(now, 0, 0, 1280, 720); } catch {}      // the last thing seen stays until the film is ready
    cover.hidden = false; room.classList.remove('over'); room.showModal(); document.documentElement.style.overflow = 'hidden'; roll(); key.play.focus({ preventScroll: true, focusVisible: false });
    film.currentTime = left; film.muted = false; film.play().catch(() => { film.muted = true; film.play().catch(() => {}); }); move(false); awake();
  }
  function shut(then) {
    if (!room.open || room.classList.contains('leaving')) return; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); left = film.ended || film.currentTime < 3 ? 0 : film.currentTime; film.pause(); room.classList.add('leaving'); title.textContent = left ? 'Keep watching' : film.ended ? 'Watch it again' : 'Watch the film';
    move(true, () => { room.close(); room.classList.remove('leaving'); document.documentElement.style.overflow = ''; frame.focus({ preventScroll: true, focusVisible: false }); roll(); if (history.state?.film) { addEventListener('popstate', () => { history.scrollRestoration = 'auto'; setTimeout(() => then?.(), 60); }, { once: true }); history.back(); } else { history.scrollRestoration = 'auto'; then?.(); } });
  }
  addEventListener('popstate', () => { if (room.open) shut(); });                // the back button closes the film, not the page
  const DO = { play: () => { if (film.ended) film.currentTime = 0; film.paused ? film.play() : film.pause(); }, again: () => { film.currentTime = 0; film.play(); }, sound: () => { film.muted = !film.muted; }, close: () => shut(), on: () => shut(() => $('#building').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' })),
    full: () => { if (document.fullscreenElement) document.exitFullscreen(); else if (room.requestFullscreen) room.requestFullscreen().catch(() => {}); else film.webkitEnterFullscreen?.(); } };
  box.querySelectorAll('.frame, .bill a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); open(); }));
  room.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do](); else if (e.target.closest('.screen')) DO.play(); awake(); });
  room.addEventListener('cancel', e => { e.preventDefault(); shut(); }); room.addEventListener('pointermove', awake);
  room.addEventListener('keydown', e => { awake(); const k = e.key.toLowerCase(), at = e.target.closest('button, input'); if (k === ' ' && at?.tagName === 'BUTTON') return; const f = { ' ': DO.play, k: DO.play, m: DO.sound, f: DO.full, arrowright: () => { film.currentTime += 5; }, arrowleft: () => { film.currentTime -= 5; } }[k]; if (f) { e.preventDefault(); f(); } });
  const told = () => { key.play.textContent = film.ended ? 'Again' : film.paused ? 'Play' : 'Pause'; key.sound.textContent = film.muted ? 'Sound on' : 'Sound off'; room.classList.toggle('over', film.ended); const lost = room.open && document.activeElement?.closest?.('.cinema') && getComputedStyle(document.activeElement).visibility === 'hidden'; if (lost) (film.ended ? key.again : key.play).focus({ preventScroll: true }); awake(); };
  for (const e of ['play', 'pause', 'ended', 'volumechange']) film.addEventListener(e, told); film.addEventListener('playing', () => { cover.hidden = true; });
  let pulling = false; const tell = () => { const d = film.duration || 83; if (!pulling) line.value = film.currentTime / d * 1000; line.style.setProperty('--at', line.value / 10 + '%'); clock.textContent = `${mmss(film.currentTime)} / ${mmss(d)}`; line.setAttribute('aria-valuetext', clock.textContent); };
  film.addEventListener('timeupdate', tell); film.addEventListener('loadedmetadata', tell); line.addEventListener('input', () => { pulling = true; film.currentTime = line.value / 1000 * (film.duration || 83); tell(); }); line.addEventListener('change', () => { pulling = false; });
  document.addEventListener('fullscreenchange', () => { key.full.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; }); document.addEventListener('visibilitychange', () => { if (document.hidden && room.open) film.pause(); });

}
