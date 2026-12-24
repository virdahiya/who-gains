/* Everything below the guessing game: the coins, the jobs and the choices. */
/* the idea: each line lights up as it reaches the middle of the screen */
{ const box = $('.lines'); if (!calm.matches) { box.classList.add('live'); const eye = new IntersectionObserver(all => all.forEach(e => { if (e.isIntersecting) { e.target.classList.add('lit'); eye.unobserve(e.target); } }), { rootMargin: '0px 0px -34% 0px' }); [...box.children].forEach(p => eye.observe(p)); } }

/* the hundred dollars */
{ const canvas = $('#coins'), box = $('.money'), labels = $$('.shares > div'), pick = $$('.money [data-to]'), EVEN = [40, 40, 20], REAL = [19, 37, 44];
  let c, time = 0, goal = 0, raf = 0, last = 0, begun = false;
  const say = () => { const t = c ? time / c.LAST : goal; const v = EVEN.map((e, i) => e + (REAL[i] - e) * t), n = v.map(Math.floor); [0, 1, 2].sort((a, b) => v[b] - n[b] - v[a] + n[a]).slice(0, 100 - n[0] - n[1] - n[2]).forEach(i => n[i]++);      // always adds up to $100
    labels.forEach((l, i) => { l.querySelector('b').textContent = '$' + n[i]; }); };
  const step = now => { raf = 0; const dt = Math.min(.034, (now - last) / 1000); last = now; time = goal ? Math.min(c.LAST, time + dt) : Math.max(0, time - dt * 1.5); c.draw(time); say(); if (time !== (goal ? c.LAST : 0)) raf = requestAnimationFrame(step); };
  const go = to => { begun = true; goal = to; pick.forEach(b => b.setAttribute('aria-pressed', +b.dataset.to === to)); if (!c || calm.matches) { if (c) { time = to ? c.LAST : 0; c.draw(time); } say(); } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  try { c = coins(canvas, [5, 5, 5, 4, 9, 9, 9, 10, 22, 22], [[0, 4], [4, 8], [8, 10]]); } catch (e) { console.warn(e.message); box.classList.add('plain'); }
  if (!c) go(1); if (c) sized(canvas, () => { const at = c.fit(parseFloat(getComputedStyle(box).paddingLeft)); if (!at) return; labels[0].parentNode.classList.add('set'); at.forEach(([a, b], i) => { labels[i].style.left = a * 100 + '%'; labels[i].style.width = (b - a) * 100 + '%'; }); c.draw(time); });
  pick.forEach(b => b.addEventListener('click', () => go(+b.dataset.to)));
  new IntersectionObserver(([e], me) => { if (!e.isIntersecting) return; me.disconnect(); setTimeout(() => { if (!begun) go(1); }, calm.matches ? 0 : 1500); }, { threshold: .75 }).observe(canvas); }

/* where to draw the line on AI: tools/pay_by_job.py, added up into a few kinds of work, highest scores first. The visitor chooses how many of the first three count. */
{ const KINDS = [['Offices, IT and finance', 1.9, 7.4, 31.7], ['Small shops', 7.2, 11.4, 17.4], ['Teaching and health', 1.9, 6.2, 16.7], ['Factories, driving, services', 14.6, 22.4, 19.7], ['Building and loading', 18.4, 14.2, 4.9], ['Farming', 55.9, 38.4, 9.7]];
  const SAY = ['Office work is where AI scores highest. It is a big part of what the best-off earn, and very little of what the poorest do.', 'Shops score high too, but the scores may not fit a small Indian shop. Count them, and the poorest go from 2% to 9%.', 'Teachers, nurses and doctors score a little lower. Count them too, and it is most of what the top 20% earn.'];
  const pay = $('.pay'), big = $$('.pay p b'), lists = $$('.pay ol'), says = $('#line'), sum = (g, n) => KINDS.slice(0, n).reduce((s, k) => s + k[g + 1], 0); let level = 1, seen = false, draw = null;
  lists.forEach((ol, g) => ol.innerHTML = KINDS.map(([name, ...v]) => `<li class="${v[g] < 3 ? 'sliver' : v[g] < 8 ? 'thin' : ''}" style="flex-grow:${v[g]}"><span>${v[g] < 8 ? name.replace(', IT and finance', ', IT<em>, finance</em>').replace(' and ', ', ') : name}</span></li>`).join(''));
  const plain = () => { lists.forEach((ol, g) => { big[g].textContent = Math.round(sum(g, level)) + '%'; [...ol.children].forEach((li, i) => li.classList.toggle('lit', i < level)); }); };
  const tell = () => says.innerHTML = `<b>${SAY[level - 1]}</b> Being reached is not the same as being lost. Some of this work may pay more and some may pay less, and we can\u2019t tell you yet which.`;
  try {
    const s = slabs($('#slabs')); pay.classList.add('solid'); let at = [0, 0, 0], ends = [], first = true;      // ends: how far down the red must come to cover 0, 1, 2 or 3 kinds
    const goal = g => seen ? ends[g][level] : 0, show = move => { s.draw(at, move); lists.forEach((ol, g) => { const e = ends[g]; let n = 0; while (n < 3 && at[g] > e[n + 1]) n++; const part = n < 3 ? (at[g] - e[n]) / (e[n + 1] - e[n]) : 0; big[g].textContent = Math.round(sum(g, level)) + '%'; [...ol.children].forEach((li, i) => li.classList.toggle('lit', i < 3 && at[g] > (e[i] + e[i + 1]) / 2)); }); };
    const wake = mover(pay, dt => { let far = 0; at = at.map((v, g) => { const d = goal(g) - v; far = Math.max(far, Math.abs(d)); return v + d * (1 - Math.exp(-dt * (first ? 2.6 : 5))); }); if (far < .6) { at = at.map((_, g) => goal(g)); if (seen) first = false; show(0); return false; } show(Math.min(1, far / 40)); return true; }, .2);
    sized(pay, () => { const r = lists.map(ol => [...ol.children].map(li => li.getBoundingClientRect())); if (!r[0][0].width) return; s.fit(r, Array(24).fill(0)); ends = r.map(t => [0, 1, 2, 3].map(n => n ? t[n - 1].bottom - t[0].top + 1.5 : 0)); if (calm.matches) seen = true; if (!first || calm.matches) at = ends.map((e, g) => goal(g)); show(0); });
    draw = () => { if (calm.matches) { at = ends.map((e, g) => goal(g)); show(0); } else wake(); };
    if (!calm.matches) arrive($('.pay p'), .2, () => setTimeout(() => { seen = true; draw(); }, 250));
  } catch (e) { console.warn(e.message); plain(); draw = plain; }
  press($$('.line button'), i => { level = i + 1; seen = true; tell(); draw(); }); tell(); }

/* the early piece. One quantity at a time: the first tab is what families went on to spend, the other two are money as it arrives. They are never added.
   Growth: night4/out/four_levers.txt, row 1. Payment: night4/code/same_money.py, 48 rupees a person, a = share arriving, p = who pays. Wages: memo2_model_high_24dec/four_questions/out/after_audit_model.txt, a lost day worth nothing. */
{ const LIVE = [831, 1716, 4480], mean = .4 * LIVE[0] + .4 * LIVE[1] + .2 * LIVE[2], INLINE = LIVE.map(v => v / mean), TOP = INLINE.map((v, g) => .5 * v + (g === 2 ? 2.5 : 0));
  const GROW = [[5, 8, 60], [28, 58, 157], [51, 109, 253]], DAYS = [[0, 31, 15, -92], [1, 27, 11, -94], [2, 22, 6, -96], [3, 18, 1, -97], [6, 5, -12, -102], [12, -21, -40, -111]];
  const box = $('.outcome'), cols = $$('.result > div'), tabs = $$('.tabs input'), knobs = $$('.knobs > div'), [cash, days] = $$('.slide input'), [cashSay, daysSay] = $$('.slide output'), verdict = $('#verdict'), unit = $('.unit'), parts = $('.parts');
  const rs = v => '\u20b9' + Math.abs(Math.round(v)).toLocaleString('en-US'), sign = v => (Math.round(v) > 0 ? '+' : Math.round(v) < 0 ? '\u2212' : '') + rs(v); const [spend, when, payers] = ['#spend', '#when', '#payer'].map(q => $$(q + ' button')), later = $('.later'), range = $('#range'); let plan = -1, year = 0, bill = 0;
  const deal = $$('.deal:not(#spend) button'), after = $('.after'); let tab = 3, grow = 1, payer = 0, chose = false, seen = new Set(), glass = null, size = { foot: 0, full: 1 }, now = null, want, speed = 0, wake = () => {};
  function sums() {
    if (tab === 0) { const v = GROW[grow]; return [v, ['This is the bottom of our likely range. The poorest gain almost nothing.', 'Spending rises by about the same percentage in every group. In rupees, the top 20% get more than five times what the poorest do.', 'This is the top of our likely range. Even here, the top 20% get about five times as many rupees as the poorest.'][grow]]; }
    if (tab === 3) return plan < 0 ? [[0, 0, 0], 'Pick one, and see who gains.'] : ahead();
    if (tab === 1 && !chose) return [[0, 0, 0], 'Pick one, and see who gains.'];
    if (tab === 1 && seen.size > 1 && +cash.value === (payer ? 58 : 80)) return [(payer ? TOP : INLINE).map(x => 48 * (cash.value / 100 - x)), 'The poorest do almost as well either way. But now look at the middle 40%: they lose under one plan and gain under the other. And the top 20% pays twice as much. Who pays can matter as much as how much goes missing.'];
    if (tab === 1) { const a = cash.value / 100, p = payer ? TOP : INLINE, v = p.map(x => 48 * (a - x)); const gone = ` Of every \u20b948 paid in, ${rs(48 * (1 - a))} never arrives.`;
      return [v, v[0] < -.5 ? 'The poorest now pay in more than they get back. A payment meant to help them has made them poorer.' + gone : v[0] < .5 ? 'Here the poorest get back only what they paid in.' + gone : `The poorest end up ${rs(v[0])} a month ahead. ${Math.round(v[1]) > 0 ? `The middle is ahead too, and the top 20% pays for it.` : Math.round(v[1]) < 0 ? `The middle and the top pay for it.` : 'The middle comes out level, and the top 20% pays for it.'}` + (a < 1 ? gone : '')]; }
    const d = +days.value, k = DAYS.findIndex(r => r[0] >= d), hi = DAYS[k], lo = DAYS[Math.max(0, k - 1)], f = hi[0] === lo[0] ? 0 : (d - lo[0]) / (hi[0] - lo[0]), v = [1, 2, 3].map(g => lo[g] + (hi[g] - lo[g]) * f + (hi === lo ? 0 : 0));
    return [v, d === 0 ? 'If nobody loses work, the poorest gain most. Employers and customers pay for it. Now take some days away.' : v[0] < 0 ? 'The poorest now lose more in work than they gain in pay. The tipping point is about 7 days in 100.' : Math.round(v[1]) < 0 ? 'The poorest are still ahead, but the middle 40% is now behind.' : 'The poorest are still ahead, by less.'];
  }
  // the next 500 rupees: what the poorest have by then, what else would have given them more, and what the tax does on the way
  const NAMES = ['cash for everyone', 'cash by ration card', 'roads, farms and trade', 'help to start earning'], YEARS = ['five', 'ten', 'twenty'];
  function ahead() {
    const now = SPEND[plan][bill][year], [lo, mid, hi] = now[0], all = [0, 1, 2, 3].map(k => SPEND[k][bill][year][0][1]), best = all.indexOf(Math.max(...all));
    const first = mid < 0 ? `After ${YEARS[year]} years the poorest are still ${rs(mid)} behind. They paid the tax, and most of the gain has yet to come.` : `After ${YEARS[year]} years the poorest are ${rs(mid)} ahead.`;
    const rank = plan === best ? ' Nothing else here gives them more by then.' : ` But ${NAMES[best]} would have given them ${rs(all[best])}.`;
    const tax = bill && plan === 3 ? ' And in years four and five, more families see their living drop by a quarter or more than if nothing had been done: the cash has stopped, and the tax goes on.' : bill && plan === 2 ? ' And in the first five years, more families see their living drop by a quarter or more than if nothing had been done: the tax comes before the gains.' : '';
    range.textContent = `It could be anywhere from ${sign(lo)} to ${sign(hi)} for the poorest.` + (plan === 3 ? ` If it works only as well as the average of the six countries that tried it, ${sign(SPEND[4][bill][year][0][1])}.` : '') + (plan === best && plan === 3 && lo < SPEND[1][bill][year][0][0] ? ' At the low end, cash by ration card does better.' : '');
    return [now.map(g => g[1]), first + rank + tax];
  }
  const scale = () => tab === 3 ? { zero: 2600, all: 3600 } : tab ? { zero: 170, all: 216 } : { zero: 0, all: 262 };
  const place = () => {};
  function show(jump) { range.textContent = ''; const [v, words] = sums(), { zero, all } = scale(); verdict.textContent = words; cashSay.textContent = `${cash.value} of every 100 rupees`; daysSay.textContent = `${days.value} in every 100`; cash.setAttribute('aria-valuetext', cashSay.textContent); days.setAttribute('aria-valuetext', daysSay.textContent);
    for (const r of [cash, days]) r.style.setProperty('--at', (r.value - r.min) / (r.max - r.min) * 100 + '%');
    want = v.map(x => tab ? [zero + Math.min(0, x), zero + x] : [0, x]).map(a => a.map(x => Math.max(0, x) / all)); cols.forEach((c, g) => { c.querySelector('b').textContent = tab === 1 && !chose || tab === 3 && plan < 0 ? '\u2013' : sign(v[g]); c.classList.toggle('down', Math.round(v[g]) < 0); c.style.setProperty('--base', want[g][0]); c.style.setProperty('--more', want[g][1] - want[g][0]); c.style.setProperty('--less', tab ? Math.max(0, -v[g]) / all : 0); });
    unit.textContent = tab === 3 ? 'Gained or given up in all by then, each person' : tab ? 'Gained or given up a month, each person' : 'Extra spending a month, each person'; parts.innerHTML = tab ? '<span><i class="added"></i>gained</span><span><i class="lost"></i>where each group started</span>' : '<span><i class="grown"></i>extra spending that went with growth</span>'; box.classList.toggle('plan', !!tab);
    if (!glass) return; if (!now || jump || calm.matches) { now = want.map(w => [...w]); speed = 0; paint(0); } else { speed = Math.max(speed, .8); wake(); } }
  const paint = time => { const { zero, all } = scale(); glass.draw(now.map(([a, b]) => [a * size.full, b * size.full, tab ? zero / all * size.full : -4000, speed]), time); };
  try {
    glass = glasses($('#glasses')); box.classList.add('real');
    wake = mover(box, (dt, time) => { const k = 1 - Math.exp(-dt * 6); let far = 0; now.forEach((n, g) => n.forEach((v, j) => { const d = want[g][j] - v; n[j] += d * k; far = Math.max(far, Math.abs(d)); })); speed *= Math.exp(-dt * 2); if (far < .001 && speed < .02) { now = want.map(w => [...w]); speed = 0; } paint(time); return speed > 0; });
    sized(box, () => { const r = $$('.result i').map(i => i.getBoundingClientRect()); if (!r[0].width) return; size = glass.fit(r); if (now) paint(0); });
  } catch (e) { console.warn(e.message); }
  const pick = i => { tab = i; knobs.forEach((k, j) => { k.hidden = j !== i; }); show(); };
  press(spend, i => { plan = i; later.hidden = false; show(); }); press(when, i => { year = i; show(); }); press(payers, i => { bill = i; show(); });
  tabs.forEach(r => r.addEventListener('change', () => pick(+r.value))); [cash, days].forEach(r => r.addEventListener('input', () => show())); press([...knobs[0].querySelectorAll('button')], i => { grow = i; show(); }); press(deal, i => { payer = i; chose = true; seen.add(i); cash.value = i ? 58 : 80; after.hidden = false; show(); });
  tab = +(tabs.find(r => r.checked) ?? tabs[0]).value; knobs.forEach((k, j) => k.hidden = j !== tab); show(true); }


/* what is left when the pay stops: dollars a month for each person, America 2019, from unified_model_xhigh_24dec/out/families.csv */
{ const box = $('#own'), canvas = $('#towers'), pick = $$('#lights button'), big = $$('.lots b'), WITH = [800, 2540, 7290], OWN = [24, 130, 880]; let on = 1, goal = 1, r = null, wake = () => {}, touched = false;
  const show = () => { big.forEach((b, g) => { const v = OWN[g] + (WITH[g] - OWN[g]) * ease(on); b.textContent = money(on > 0 && on < 1 ? Math.round(v / 10) * 10 : v); }); r?.draw({ uPay: on }); };
  const go = to => { goal = to; pick.forEach((b, i) => b.setAttribute('aria-pressed', i === 1 - to)); if (!r || calm.matches) { on = goal; show(); } else wake(); };
  try { r = towers(canvas); r.draw({ uPay: 1 }); wake = mover(canvas, dt => { on = goal > on ? Math.min(goal, on + dt) : Math.max(goal, on - dt / 1.1); show(); return on !== goal; }, .4);
    sized(box, () => { const at = r.size(document.documentElement.clientWidth, parseFloat(getComputedStyle(box.parentNode).paddingLeft)); $$('.lots > div').forEach((d, i) => d.style.setProperty('--x', at[i][0] + 'px')); $('.lots').classList.add('set'); }); } catch (e) { console.warn(e.message); r = null; canvas.hidden = true; $('.legend').hidden = true; }
  pick.forEach((b, i) => b.addEventListener('click', () => { touched = true; go(1 - i); })); arrive(canvas, .7, () => setTimeout(() => { if (!touched) go(0); }, calm.matches ? 0 : 1200)); }

/* which paid for more: guess, see, guess again */
{ const box = $('#scheme'), canvas = $('#scales'), pick = $$('.picks button'), tag = $$('.picks span'), reveal = box.querySelector('.reveal'), ask = box.querySelector('h4'), UP = 8; let r = null, wake = () => {}, open = false, t = 9, lean = 0, tilt = 0, spin = 0, lift = 0, drop = [UP, UP, UP, UP];
  const FALL = [.15, .15, .55, .95], LAND = 15, FULL = .235, END = 4.2;
  const step = dt => { t += dt; const landed = FALL.map(d => { const f = Math.max(0, t - d); return Math.max(0, 3.2 - LAND * f * f); }); drop = open ? landed.map((v, i) => t < FALL[i] ? UP : v) : drop.map(v => v >= UP ? UP : v + dt * 9 > 3.4 ? UP : v + dt * 9);
    const load = open ? landed.reduce((s, v, i) => s + (v <= 0 ? (i ? 1 : -1) : 0), 0) / 2 : 0, want = open ? FULL * load : lean * .05; spin += ((want - tilt) * 34 - spin * 4.4) * dt; tilt += spin * dt; r?.draw({ uTilt: tilt, uDrop: drop }); return t < END || Math.abs(spin) > .002 || Math.abs(want - tilt) > .002; };
  const settle = () => { drop = open ? [0, 0, 0, 0] : [UP, UP, UP, UP]; tilt = open ? FULL : 0; spin = 0; r?.draw({ uTilt: tilt, uDrop: drop }); };
  const go = () => { t = 0; if (calm.matches) settle(); else wake(); };
  try { r = scales(canvas); r.draw({ uTilt: 0, uDrop: drop, uLean: 0 }); wake = mover(canvas, step); sized(canvas, r.fit); } catch (e) { console.warn(e.message); r = null; canvas.hidden = true; }
  pick.forEach((b, i) => { b.addEventListener('click', () => { if (open) return; open = true; pick.forEach((o, k) => { o.classList.toggle('mine', k === i); o.disabled = true; }); box.classList.add('shown'); ask.textContent = i ? 'Yes, probably other employers.' : 'Probably other employers, not the scheme.'; tag[0].textContent = 'About a quarter, with everything else'; tag[1].textContent = 'Roughly three-quarters'; box.querySelector('.told').textContent = 'Families ended up earning more from other employers.'; reveal.hidden = false; go(); reveal.focus({ preventScroll: true, focusVisible: false }); });
    const over = v => { if (!open) { lean = v; wake(); } }; b.addEventListener('pointerenter', () => over(i ? 1 : -1)); b.addEventListener('pointerleave', () => over(0)); });
  box.querySelector('.again').addEventListener('click', () => { open = false; lean = 0; pick.forEach(o => { o.classList.remove('mine'); o.disabled = false; }); tag.forEach(s => s.textContent = ''); box.classList.remove('shown'); ask.textContent = 'Which do you think paid for more of the rise?'; reveal.hidden = true; go(); pick[0].focus({ preventScroll: true, focusVisible: false }); }); }

/* homes rise by what they now spend: dollars a year, night2_20261222/out/cash1.txt */
{ const box = $('#village'), canvas = $('#homes'), pick = box.querySelectorAll('.switch button'), big = [...box.querySelectorAll('.three b')], RISE = [339, 412, 21], HIGH = 1.62 / 412; let r = null, wake = () => {}, t = 0, goal = 0, touched = false; const END = 2.9;
  const show = () => { const up = RISE.map((v, i) => { const k = Math.min(1, Math.max(0, (t - .75 - (i ? .45 : 0)) / 1.5)); return v * (1 - (1 - k) ** 3); }); big.forEach((b, i) => { b.textContent = '+$' + Math.round(up[i]); }); box.classList.toggle('before', t < 2.4); const f = t - .05; r?.draw({ uLift: up.map(v => v * HIGH), uGift: t <= .05 ? 8 : Math.max(0, 4.2 - 13 * f * f) }); };
  const go = to => { goal = to; pick.forEach((b, i) => b.setAttribute('aria-pressed', i === to)); if (!r || calm.matches) { t = goal * END; show(); } else wake(); };
  try { r = homes(canvas); wake = mover(canvas, dt => { t = goal ? Math.min(END, t + dt) : Math.max(0, t - dt * 2.6); show(); return t !== goal * END; }, .2); sized(canvas, r.fit); } catch (e) { console.warn(e.message); r = null; canvas.hidden = true; t = END; box.querySelector('h4').textContent = 'Extra spending in a year'; }
  show(); if (!r) go(1); pick.forEach((b, i) => b.addEventListener('click', () => { touched = true; go(i); })); arrive(canvas, .6, () => setTimeout(() => { if (!touched) go(1); }, calm.matches ? 0 : 1100)); }

/* a month, and the days of it that go on one person's basics */
{ const box = $('#work'), [where, years] = [...box.querySelectorAll('.switch')].map(s => [...s.querySelectorAll('button')]), big = box.querySelector('.howmany b'), DAYS = [[10.5, 10.1, 8.8, 6.7], [6.4, 6.3, 5.5, 4.8]]; let w = 0, y = 3, touched = false;
  box.querySelector('.month').innerHTML = Array.from({ length: 30 }, (_, i) => `<div style="--i:${i}"><i><s>${i + 1}</s></i><i><s>${i + 1}</s></i></div>`).join(''); const tiles = [...box.querySelectorAll('.month > div')];
  const show = () => { const v = DAYS[w][y]; big.textContent = v.toFixed(1); tiles.forEach((d, i) => { const part = Math.min(1, Math.max(0, v - i)); d.classList.toggle('on', part > .02); d.style.setProperty('--part', part > .02 ? part : 1); }); where.forEach((b, i) => b.setAttribute('aria-pressed', i === w)); years.forEach((b, i) => b.setAttribute('aria-pressed', i === y)); };
  where.forEach((b, i) => b.addEventListener('click', () => { touched = true; w = i; show(); })); years.forEach((b, i) => b.addEventListener('click', () => { touched = true; y = i; show(); })); show();
  if (!calm.matches) arrive(box.querySelector('.month'), .6, () => { if (touched) return; y = 0; show(); const next = () => { if (touched || y > 2) return; y++; show(); setTimeout(next, 1150); }; setTimeout(next, 1500); }); }

/* right answers out of 100, one bead each */
{ const box = $('.preds'), canvas = $('#rack'); let r = null, t = 0, wake = () => {}, going = false;
  try { r = rack(canvas); wake = mover(canvas, dt => { if (going) t += dt; r.draw(t); return going && t < r.END; }); if (calm.matches) t = 9; sized(box, () => { const [w, g] = r.fit(box.clientWidth), s = $('.bins').style; s.setProperty('--w', w + 'px'); s.setProperty('--g', g + 'px'); r.draw(t); }); arrive(canvas, .35, () => { going = true; if (!calm.matches) wake(); }); } catch (e) { console.warn(e.message); canvas.hidden = true; } }
