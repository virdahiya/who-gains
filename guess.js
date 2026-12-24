/* The question on the homepage: same growth, so who gained most? Three countries, then the point. */
(async () => {
  const $ = s => document.querySelector(s), open = $('.open'), ask = $('#ask'), note = $('#note'), next = $('#next'), same = $('#same'), bets = [...document.querySelectorAll('.bets button')];
  const choices = [...document.querySelectorAll('.group'), same], gains = [...document.querySelectorAll('.gain')], ROUNDS = 3;
  let keys = false;                                                            // outline the focused button for keyboard users only
  addEventListener('keydown', () => keys = true, true); addEventListener('pointerdown', () => keys = false, true);
  const FOCUS = () => ({ preventScroll: true, focusVisible: keys }), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const WHO = ['the poorest 40%', 'the middle 40%', 'the top 20%'];
  const signed = n => (n < 0 ? '\u2212' : '+') + Math.abs(n) + '%', upper = s => s[0].toUpperCase() + s.slice(1);
  let list, all = 58, wins = [26, 3, 6, 12, 11], at = -1, asked = 0, right = 0, waiting = false, since = 0, picture = null, touched = false, money = 0, run = 0, mine = -1;

  // The three opening countries are written here too, so the game still works if the file does not arrive.
  try { ({ all, counts: wins, list } = await (await fetch('countries.json', { signal: AbortSignal.timeout?.(6000) })).json()); } catch { list = [['Peru', 2008, 2019, 'income', 29, [61, 35, 18], 0], ['the United Kingdom', 1985, 1990, 'income', 30, [13, 26, 43], 2], ['Uganda', 2005, 2016, 'spending', 28, [29, 28, 28], 3]].map(([name, y0, y1, what, avg, gain, most]) => ({ name, y0, y1, what, avg, gain, most })); }
  for (let i = list.length - 1; i > 3; i--) { const j = 3 + Math.floor(Math.random() * (i - 2)); [list[i], list[j]] = [list[j], list[i]]; }   // three fixed openers, then any order

  function question() {
    at = (at + 1) % list.length; const c = list[at]; run++; waiting = true; since = performance.now();
    open.classList.remove('told', 'done', 'wager'); choices.forEach(b => { b.disabled = false; b.classList.remove('most', 'mine', 'over'); }); gains.forEach(e => e.textContent = '');
    ask.textContent = `From ${c.y0} to ${c.y1}, average ${c.what === 'income' ? 'incomes' : 'family spending'} in ${c.name} rose by ${c.avg}%.`; $('#why').textContent = 'See 148 countries';
    note.textContent = asked ? 'After inflation.' : 'The higher people stand, the more they have to live on.'; $('#prompt').textContent = `Whose ${c.what} grew fastest?`; $('#round').textContent = asked < ROUNDS ? `${asked + 1} of ${ROUNDS}` : '';
    picture?.before(c);
  }
  function answer(g) {
    if (!waiting || performance.now() - since < 450) return;                     // a double click on "next" must not answer the new question
    waiting = false; touched = true; run++; const c = list[at]; asked++; mine = g; if (g === c.most) right++;
    open.classList.add('told'); choices.forEach((b, i) => { b.disabled = true; b.classList.remove('over'); b.classList.toggle('mine', i === g); b.classList.toggle('most', i === c.most || c.most === 3 && i < 3); });
    const done = asked === ROUNDS; open.classList.toggle('done', asked >= ROUNDS);
    say(g, c, done);
    gains.forEach((e, i) => count(e, c.gain[i], i));
    note.textContent = done ? `We picked three that differ. Of all ${all} countries that grew this much, the poorest grew fastest in ${wins[0]}, the top in ${wins[2]}, the middle in ${wins[1]}. The rest were even, or too close to call.`
      : asked > ROUNDS ? score() : asked === 1 && picture ? 'After inflation. The thicker the blue, the faster that part grew.' : 'Next, a country that grew by about as much.';
    next.textContent = asked < ROUNDS ? `Next country, ${asked + 1} of ${ROUNDS}` : done ? 'And the money?' : 'Keep guessing'; open.classList.toggle('turn', done);
    next.hidden = asked > ROUNDS && list.length <= ROUNDS; picture?.after(); (next.hidden ? $('#why') : next).focus(FOCUS());
  }
  const say = (g, c, done) => { ask.textContent = done ? `${g === c.most ? 'Yes' : 'No'}, it was about even. Three countries, about the same growth, three different answers.` : `${g === c.most ? 'Yes' : g === 3 ? 'Not evenly' : 'Not ' + WHO[g]}. In ${c.name}, ${c.most === 3 ? 'all three grew about the same' : c.what + ' grew fastest for ' + WHO[c.most]}.`; };
  $('#again').addEventListener('click', () => {                                // the same country once more, and the last guess does not count
    if (waiting || performance.now() - since < 450) return; if (money === 2 && asked === ROUNDS) { picture?.after(); return turn(); } asked--; if (mine === list[at].most) right--; at--; question(); if (keys) choices[0].focus(FOCUS()); });
  const score = () => `You have been right ${right} ${right === 1 ? 'time' : 'times'} out of ${asked}.`;
  function count(e, to, i) {
    if (calm.matches) return e.textContent = signed(to);
    const t0 = performance.now() + 150 + i * 330, turn = run;
    (function step(t) { if (turn !== run || waiting) return; const k = Math.min(1, Math.max(0, (t - t0) / 700)); e.textContent = signed(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(step); })(performance.now());
  }

  // The turn: even growth, uneven money. $16.2, $34.1 and $49.8 of every extra $100 in Uganda, shared among 40, 40 and 20 people in 100 (tools/countries.py, unrounded).
  const EACH = [1, 2, 6];
  function turn() {
    money = 1; next.hidden = false; run++; since = performance.now(); open.classList.remove('turn', 'done'); open.classList.add('wager');
    ask.textContent = 'In Uganda, average spending grew by 28 or 29% in every group. Now count it in money.'; note.textContent = ''; $('#prompt').textContent = 'For every extra $1 a person in the poorest 40% got, how much did a person in the top 20% get?'; $('#round').textContent = '';
    if (keys) bets[0].focus(FOCUS());
  }
  function settle(i) {
    if (money !== 1 || performance.now() - since < 450) return; money = 2; open.classList.remove('wager'); open.classList.add('done');
    ask.textContent = `${i === 2 ? 'Yes, $6' : 'It was $6'}. Almost the same growth. Six times the money.`; $('#why').textContent = 'Was Uganda unusual?'; note.textContent = (picture ? 'The blue now shows money. ' : '') + 'The top 20% started with far more. These are averages for each group.';
    gains.forEach((e, k) => e.textContent = '+$' + EACH[k]); choices.forEach((b, k) => { b.classList.remove('mine'); b.classList.toggle('most', k === 2); }); next.textContent = 'Keep guessing'; next.hidden = list.length <= ROUNDS; $('#why').focus(FOCUS()); picture?.money();
  }
  bets.forEach((b, i) => b.addEventListener('click', () => settle(i)));

  const lean = g => { picture?.hint(g); choices.forEach((b, i) => { b.classList.toggle('over', i === g); if (touched) b.classList.remove('hush'); }); };
  choices.forEach((b, i) => {
    b.addEventListener('click', () => answer(i));
    b.addEventListener('pointerenter', () => { touched = true; if (waiting) lean(i); }); b.addEventListener('focus', () => waiting && lean(i));
    b.addEventListener('pointerleave', () => lean(-1)); b.addEventListener('blur', () => lean(-1));
  });
  const field = $('#crowd'), onCrowd = e => picture.covers(e.clientX, e.clientY);
  field.addEventListener('pointermove', e => { if (!picture || e.pointerType !== 'mouse' || !waiting) return; touched = true; const g = onCrowd(e) ? picture.groupAt(e.clientX) : -1; lean(g); field.style.cursor = g < 0 ? '' : 'pointer'; });
  field.addEventListener('pointerleave', () => lean(-1));
  field.addEventListener('click', e => { if (picture && waiting && onCrowd(e)) { field.style.cursor = ''; answer(picture.groupAt(e.clientX)); } });
  next.addEventListener('click', () => { if (performance.now() - since < 450) return; if (asked === ROUNDS && !money) return turn(); question(); if (keys) choices[0].focus(FOCUS()); });

  question(); open.classList.add('live');                                      // the words come first; the picture joins when it has loaded
  if (!list[0].a) return document.body.classList.add('no-crowd'), dispatchEvent(new Event('crowd'));              // no file, so no figures for the picture to draw
  try { const p = await crowd(field); p.before(list[at]); if (!waiting) p.after(); if (money === 2) p.money(); picture = p; } catch (e) { console.warn(e); document.body.classList.add('no-crowd'); }
  setTimeout(() => dispatchEvent(new Event('crowd')), 60);                      // now the drawings further down may get ready
  // Until someone joins in, each answer lights up in turn, with its people.
  if (picture && !calm.matches) { let g = 0; const wonder = setInterval(() => { if (touched) { choices.forEach(b => b.classList.remove('hush')); return clearInterval(wonder); } picture.hint(g % 4); choices.forEach((b, i) => b.classList.toggle('hush', i === g % 4)); g++; }, 1600); }
})();
