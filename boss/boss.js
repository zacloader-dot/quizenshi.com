/* Beat today's boss. The battle rules (8 seconds, quick answers hit half as hard again, every third in a row is the
   special at two and a half times) are the app's own. Nothing is sent anywhere: no cookies, no counting, no accounts. */
(() => {
'use strict';
const $ = id => document.getElementById(id), root = document.documentElement;
const DAY0 = Date.UTC(2026, 11, 22), URL_ = 'https://quizenshi.com/boss/';
const HIT = 40, FAST = 1.5, BIG = 2.5, SECS = 8, QUICK = SECS * .4, HALF = 300, FULL = 600, LIVES = 4;
const HEROES = {
  kael: { name: 'Kael', move: 'Eclipse Verse', c: '#a779ff' },
  rin: { name: 'Rin', move: 'Overload Arc', c: '#3fe0ff' },
  akane: { name: 'Akane', move: 'Crimson Requiem', c: '#ff4a45' } };
const BOSSES = [
  { id: 'crimson-regent', name: 'The Crimson Regent', w: 'spirit-kingdom' },
  { id: 'headmaster-of-dusk', name: 'The Headmaster of Dusk', w: 'shadow-academy' },
  { id: 'chrome-hound', name: 'Chrome Hound', w: 'neon-rebellion' },
  { id: 'ember-fox', name: 'Ember Fox Spirit', w: 'spirit-kingdom' },
  { id: 'bell-gargoyle', name: 'Bell Tower Gargoyle', w: 'shadow-academy' },
  { id: 'warden-zero', name: 'Warden Zero', w: 'neon-rebellion' }];
const LIGHT = { 'shadow-academy': '#a779ff', 'neon-rebellion': '#3fe0ff', 'spirit-kingdom': '#ff4a45' };
const SPARK = { 'shadow-academy': '#e9ddff', 'neon-rebellion': '#ff4fd8', 'spirit-kingdom': '#ff8a3d' };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const img = n => (window.QZ_IMG && window.QZ_IMG[n]) || 'img/' + n + '.webp';
const wait = ms => new Promise(r => setTimeout(r, ms));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };

/* which day, and is this a friend's challenge? ?c=day-score-hero */
const now = new Date(), today = Math.max(0, Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - DAY0) / 864e5));
let day = today, rival = null;
const m = /^(\d{1,4})-(\d{1,3})-(kael|rin|akane)$/.exec(new URLSearchParams(location.search).get('c') || '');
if (m && +m[1] <= today + 1 && +m[2] <= FULL) { day = +m[1]; rival = { score: +m[2], hero: m[3] }; }
const boss = BOSSES[day % BOSSES.length], Q = QZ_DAYS[day % QZ_DAYS.length], KEY = 'quizenshi-boss-' + day;
root.dataset.world = boss.w;
$('bg').src = img(boss.w); $('startBoss').src = $('boss').src = img(boss.id); $('bossName').textContent = boss.name;
$('startBoss').alt = boss.name;
document.querySelectorAll('img[src^="img/"]').forEach(i => { const n = i.getAttribute('src').slice(4, -5); i.src = img(n); });

/* ---------- sound ---------- */
let ac, gain, buf = {}, muted = !!store.get('quizenshi-mute'), song;
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
async function soundOn() {
  if (ac) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); gain = ac.createGain(); gain.gain.value = muted ? 0 : 1; gain.connect(ac.destination); ac.resume();
  for (const k in QZ_SND) ac.decodeAudioData(bytes(QZ_SND[k])).then(b => { buf[k] = b; }, () => {});
  const s = document.createElement('script'); s.src = 'snd/' + boss.w + '.js';
  const go = d => ac.decodeAudioData(bytes(d)).then(b => { song = ac.createBufferSource(); song.buffer = b; song.loop = true; const g = ac.createGain(); g.gain.value = .3; song.connect(g).connect(gain); song.start(); }, () => {});
  if (window.QZ_MUSICS) go(QZ_MUSICS[boss.w]); else { s.onload = () => go(QZ_MUSIC); document.head.append(s); }
}
function play(k, v = .8) { (window.QZ_LOG ||= []).push([Math.round(performance.now()), k]); if (!ac || !buf[k]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[k]; g.gain.value = v; s.connect(g).connect(gain); s.start(); }
const showMute = () => { $('mute').setAttribute('aria-pressed', muted); };
$('mute').onclick = () => { muted = !muted; store.set('quizenshi-mute', muted); if (gain) gain.gain.value = muted ? 0 : 1; showMute(); }; showMute();

/* ---------- light effects, one canvas ---------- */
const cv = $('fx'), cx = cv.getContext('2d'), dv = $('dust'), dx = dv.getContext('2d'); let W, H, fx = [], motes = [];
const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); dv.width = W; dv.height = H; };
addEventListener('resize', () => { size(); ring(); }); size();
if (!calm) for (let i = 0; i < 34; i++) motes.push({ x: Math.random(), y: Math.random(), s: 1 + Math.random() * 2.6, v: .015 + Math.random() * .05, p: Math.random() * 6.3 });
const add = (ms, draw) => { if (!calm) fx.push({ t0: performance.now(), ms, draw }); };
const out = p => 1 - (1 - p) ** 3;
function frame(t) {
  requestAnimationFrame(frame); cx.clearRect(0, 0, W, H);
  dx.clearRect(0, 0, W, H); const rain = boss.w === 'neon-rebellion', T = t / 1000; dx.globalCompositeOperation = 'lighter';
  for (const o of motes) {
    const y = rain ? (o.y + T * o.v * 9) % 1 : 1 - ((o.y + T * o.v) % 1), x = o.x + (rain ? -y * .06 : Math.sin(T * .7 + o.p) * .02);
    dx.globalAlpha = (.25 + .3 * Math.sin(T * 2 + o.p) ** 2); dx.fillStyle = o.p > 5 ? SPARK[boss.w] : LIGHT[boss.w];
    if (rain) dx.fillRect(x * W, y * H, 1.2, 16 + o.s * 6); else { dx.beginPath(); dx.arc(x * W, y * H, o.s, 0, 7); dx.fill(); }
  }
  cx.globalCompositeOperation = 'lighter';
  fx = fx.filter(e => t - e.t0 < e.ms);
  for (const e of fx) { const p = Math.max(0, (t - e.t0) / e.ms); cx.save(); cx.globalAlpha = 1; e.draw(p); cx.restore(); }
  cx.globalAlpha = 1;
}
requestAnimationFrame(frame);
const mid = (el, fy = .45) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * fy, r.width]; };
function blade(x, y, len, ang, col, ms = 260, fat = 30) {
  add(ms, p => {
    const a = out(Math.min(1, p * 1.8)), z = p > .45 ? (p - .45) / .55 : 0; cx.translate(x, y); cx.rotate(ang);
    const x0 = -len + 2 * len * z, x1 = -len + 2 * len * a, w = fat * (1 - z);
    for (const [c, k, bl] of [[col, 1, 26], ['#fff', .42, 0]]) { cx.fillStyle = c; cx.shadowColor = col; cx.shadowBlur = bl; cx.beginPath(); cx.moveTo(x0, 0); cx.quadraticCurveTo((x0 + x1) / 2, -w * k * 1.5, x1, 0); cx.quadraticCurveTo((x0 + x1) / 2, w * k * .3, x0, 0); cx.fill(); }
  });
}
function sparks(x, y, n, col, ms = 520, far = 150) {
  const a = Array.from({ length: n }, () => [Math.random() * 6.283, .3 + Math.random() * .7, 1.5 + Math.random() * 3, Math.random() < .3]);
  add(ms, p => { for (const [r, d, s, w] of a) { const q = out(p) * far * d, q0 = out(Math.max(0, p - .12)) * far * d; cx.strokeStyle = w ? '#fff' : col; cx.lineWidth = s * (1 - p); cx.beginPath(); cx.moveTo(x + Math.cos(r) * q0, y + Math.sin(r) * q0 + 60 * p * p); cx.lineTo(x + Math.cos(r) * q, y + Math.sin(r) * q + 60 * p * p); cx.stroke(); } });
}
const shock = (x, y, r, col, ms = 420) => add(ms, p => { cx.strokeStyle = col; cx.lineWidth = 12 * (1 - p); cx.beginPath(); cx.arc(x, y, r * out(p), 0, 7); cx.stroke(); });
function rays(x, y, col, ms = 900) { const a = Array.from({ length: 46 }, (_, i) => [(i + Math.random()) / 46 * 6.283, .28 + Math.random() * .25, 1 + Math.random() * 3]); add(ms, p => { cx.globalAlpha = Math.min(1, (1 - p) * 2); cx.strokeStyle = col; const R = Math.hypot(W, H); for (const [r, d, w] of a) { const s = Math.min(W, 480) * d * (1 + p * .5); cx.lineWidth = w; cx.beginPath(); cx.moveTo(x + Math.cos(r) * s, y + Math.sin(r) * s); cx.lineTo(x + Math.cos(r) * R, y + Math.sin(r) * R); cx.stroke(); } }); }
function bolt(x0, y0, x1, y1, col, ms, w = 5) {
  const pts = [[x0, y0]]; for (let i = 1; i < 11; i++) { const k = i / 11; pts.push([x0 + (x1 - x0) * k + (Math.random() - .5) * 46, y0 + (y1 - y0) * k + (Math.random() - .5) * 46]); } pts.push([x1, y1]);
  add(ms, p => { const n = Math.ceil(pts.length * Math.min(1, p * 4)); cx.globalAlpha = 1 - p; cx.lineJoin = 'bevel'; for (const [c, k] of [[col, 1], ['#fff', .4]]) { cx.strokeStyle = c; cx.shadowColor = col; cx.shadowBlur = 20; cx.lineWidth = w * k; cx.beginPath(); pts.slice(0, n).forEach((q, i) => i ? cx.lineTo(...q) : cx.moveTo(...q)); cx.stroke(); } });
}
const SPECIAL = {
  kael(x, y, c) {
    add(1000, p => { const r = 88 * out(Math.min(1, p * 2.4)), f = p > .75 ? (1 - p) * 4 : 1; cx.globalAlpha = f; const g = cx.createRadialGradient(x, y, r * .8, x, y, r * 2.3); g.addColorStop(0, c); g.addColorStop(1, 'transparent'); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r * 2.3, 0, 7); cx.fill(); cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#07040f'; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.stroke(); });
    [[-.6, 380], [.7, 500], [-1.4, 620]].forEach(([a, d]) => setTimeout(() => blade(x, y, 230, a, c, 320, 44), d)); },
  rin(x, y, c) { for (let i = 0; i < 14; i++) setTimeout(() => { const s = i % 4; bolt(s === 0 ? 0 : s === 1 ? W : Math.random() * W, s < 2 ? Math.random() * H * .6 : 0, x + (Math.random() - .5) * 50, y + (Math.random() - .5) * 70, i % 3 ? c : '#ff4fd8', 260, 7); }, i * 60); },
  akane(x, y, c) {
    const a = Array.from({ length: 60 }, () => [Math.random() * 6.283, .4 + Math.random() * .8, 4 + Math.random() * 8]);
    add(900, p => { cx.fillStyle = c; for (const [r, d, s] of a) { const q = 240 * d * (1 - out(p)) + 14, u = r + p * 7; cx.save(); cx.globalAlpha = Math.min(1, (1 - p) * 3); cx.translate(x + Math.cos(u) * q, y + Math.sin(u) * q); cx.rotate(u * 2); cx.beginPath(); cx.ellipse(0, 0, s, s * .42, 0, 0, 7); cx.fill(); cx.restore(); } });
    setTimeout(() => blade(x, y, Math.max(330, H * .4), Math.PI / 2 + .12, c, 420, 74), 480); } };

const an = (el, k, o) => el.animate(calm ? [{ opacity: 1 }, { opacity: 1 }] : k, o);
const shake = big => an($('stage'), (big ? [0, -10, 9, -7, 5, -2, 0] : [0, -4, 4, -3, 0]).map((x, i) => ({ transform: `translate(${x}px,${i % 2 ? x / 2 : -x / 2}px)` })), { duration: big ? 380 : 200 });
function number(txt, cls, note) { const d = document.createElement('div'); d.className = 'dmg ' + cls; d.textContent = txt; if (note) { const s = document.createElement('small'); s.textContent = note; d.append(s); } d.setAttribute('aria-hidden', 'true'); $('stage').append(d); d.animate([{ transform: 'translate(-50%,10px) scale(1.9)', opacity: 0 }, { transform: 'translate(-50%,0) scale(1)', opacity: 1, offset: .16 }, { transform: 'translate(-50%,-6px) scale(1)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-34px) scale(1)', opacity: 0 }], { duration: 1000, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'both' }); setTimeout(() => d.remove(), 1050); }
async function slam(txt, ms = 1100, words = false) { const s = $('slam'); s.textContent = txt; s.classList.toggle('words', words); s.animate([{ opacity: 0, transform: 'scale(2.6) rotate(-6deg)' }, { opacity: 1, transform: 'scale(.96) rotate(-6deg)', offset: .16 }, { opacity: 1, transform: 'scale(1) rotate(-6deg)', offset: .22 }, { opacity: 1, transform: 'scale(1.03) rotate(-6deg)', offset: .86 }, { opacity: 0, transform: 'scale(1.08) rotate(-6deg)' }], { duration: ms }); await wait(ms); }

/* ---------- the timer drawn round the question ---------- */
let per = 0;
function ring() {
  const b = $('qbox'), w = b.clientWidth, h = b.clientHeight, c = 16; if (!w) return;
  const d = `M${w / 2} 0H${w}V${h - c}L${w - c} ${h}H0V${c}L${c} 0Z`; $('ringBack').setAttribute('d', d); $('ringLine').setAttribute('d', d);
  per = $('ringLine').getTotalLength(); $('ringLine').style.strokeDasharray = per;
}
const drain = k => { $('ringLine').style.strokeDashoffset = per * k; $('ringLine').classList.toggle('late', k > .75); };

/* ---------- the battle ---------- */
let hero = 'kael', S, live = null;
const pose = p => { $('hero').src = img(hero + '-' + p); };
const bars = () => { const second = S.dmg >= HALF, k = second ? (FULL - S.dmg) / HALF : (HALF - S.dmg) / HALF; for (const i of ['bossHp', 'bossLag']) $(i).style.transform = `scaleX(${k})`; $('heroHp').style.transform = `scaleX(${1 - S.wrong / LIVES})`; [...$('combo').querySelectorAll('i')].forEach((e, i) => e.classList.toggle('on', i < S.run % 3)); };
document.querySelectorAll('[name=hero]').forEach(r => { r.onchange = () => { hero = r.value; root.dataset.hero = hero; ['idle', 'attack', 'special', 'hurt', 'victory'].forEach(p => { new Image().src = img(hero + '-' + p); }); }; if (r.checked) r.onchange(); });
const show = s => { for (const x of ['start', 'battle', 'result']) $(x).hidden = x !== s; $('game').dataset.screen = s; scrollTo(0, 0); };

$('fight').onclick = async () => {
  hero = document.querySelector('[name=hero]:checked').value; root.dataset.hero = hero; soundOn(); play('tap');
  S = { dmg: 0, wrong: 0, right: 0, fast: 0, run: 0, tiles: [] };
  $('heroName').textContent = HEROES[hero].name; pose('idle'); show('battle'); bars(); $('panel').style.opacity = 0;
  an($('boss'), [{ transform: 'translateX(-120%)' }, { transform: 'translateX(4%)', offset: .7 }, { transform: 'none' }], { duration: 460 });
  an($('hero'), [{ transform: 'translateX(120%)' }, { transform: 'translateX(-4%)', offset: .7 }, { transform: 'none' }], { duration: 460 });
  await wait(380); shake(true); play('strike', .6); await slam(boss.name, 1000, true); $('panel').style.opacity = 1;
  for (let i = 0; i < Q.length && S.wrong < LIVES; i++) await ask(Q[i], i);
  finish();
};

function ask([text, opts, right, fact], n) {
  return new Promise(done => {
    $('qtext').textContent = text; $('fact').textContent = ''; const box = $('answers'); box.textContent = '';
    opts.forEach((o, i) => { const b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; s.textContent = o; b.append(s); b.onclick = () => settle(i); box.append(b); an(b, [{ opacity: 0, transform: 'translateX(40px)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: i * 40, fill: 'backwards', easing: 'cubic-bezier(.16,1,.3,1)' }); });
    $('qbox').setAttribute('aria-label', `Question ${n + 1} of 7`); ring(); drain(0); if (!matchMedia('(pointer:coarse)').matches) $('qtext').focus({ preventScroll: true });
    let used = 0, last = performance.now(), over = false;
    live = { tick() { const t = performance.now(); if (!document.hidden) used += Math.min(400, t - last); last = t; if (over) return; drain(Math.min(1, used / 1000 / SECS)); if (used >= SECS * 1000) settle(-1); else requestAnimationFrame(live.tick); }, settle };
    requestAnimationFrame(live.tick);
    async function settle(i) {
      if (over || !box.children[Math.max(0, i)]) return; over = true; const good = i === right, bs = [...box.children]; bs.forEach(b => { b.disabled = true; });
      const mark = (b, c, d) => { b.classList.add(c); b.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`); };
      const TICK = 'M4 13l5 5L20 6', CROSS = 'M6 6l12 12M18 6L6 18';
      if (good) mark(bs[i], 'right', TICK); else { mark(bs[right], 'was', TICK); if (i >= 0) { mark(bs[i], 'wrong', CROSS); an(bs[i], [0, -8, 8, -5, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 280 }); } }
      play(good ? 'correct' : 'wrong', .7);
      const say = good ? 'Right. ' : i < 0 ? 'Too slow. ' : 'Not this time. ';
      $('fact').textContent = fact; $('fact').setAttribute('aria-label', say + fact);
      await wait(180); if (good) await strike(used / 1000 <= QUICK); else await struck(i < 0);
      await wait(good ? 900 : 1500); done();
    }
  });
}
async function strike(fast) {
  S.right++; S.run++; if (fast) S.fast++; const big = S.run % 3 === 0, before = S.dmg;
  const d = Math.round(HIT * (fast ? FAST : 1) * (big ? BIG : 1)); S.tiles.push(big ? 'S' : fast ? 'F' : 'H');
  const h = HEROES[hero], [x, y] = mid($('boss'));
  if (big) {
    [...$('combo').querySelectorAll('i')].forEach(e => e.classList.add('on'));
    $('cutHero').src = img(hero + '-card'); $('cutName').textContent = h.move; const c = $('cutin'); c.classList.add('on'); play('special');
    an(c.firstChild, [{ transform: 'translateX(-110%)' }, { transform: 'none', offset: .16 }, { transform: 'none', offset: .86 }, { transform: 'translateX(110%)' }], { duration: 1050, fill: 'both' });
    an($('cutHero'), [{ transform: 'translateX(-60px) scale(1.05)' }, { transform: 'translateX(20px) scale(1.12)' }], { duration: 1050 });
    an($('cutName'), [{ transform: 'translateX(90%) skewX(-10deg)', opacity: 0 }, { transform: 'skewX(-10deg)', opacity: 1, offset: .24 }, { transform: 'translateX(-10px) skewX(-10deg)', opacity: 1, offset: .86 }, { transform: 'translateX(-60%) skewX(-10deg)', opacity: 0 }], { duration: 1050, fill: 'both' });
    await wait(960); pose('special'); setTimeout(() => c.classList.remove('on'), 90); SPECIAL[hero](x, y, h.c); await wait(calm ? 100 : 620);
  } else { pose('attack'); an($('hero'), [{ transform: 'none' }, { transform: 'translate(-26%,-3%) scale(1.04)', offset: .3 }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' }); await wait(110); blade(x, y, 190, -.75, h.c, 280, fast ? 42 : 28); if (fast) setTimeout(() => blade(x, y, 170, .6, '#ffc94d', 260, 30), 90); await wait(90); }
  S.dmg += d; bars(); play('strike', 1); number(d, big ? 'big' : fast ? 'fast' : '', big ? (fast ? 'Quick special' : 'Special') : fast ? 'Quick hit' : ''); sparks(x, y, big ? 60 : fast ? 40 : 22, h.c, 560, big ? 260 : 170); shock(x, y, big ? 240 : 130, big ? '#fff' : h.c); shake(big);
  an($('boss'), [{ filter: 'brightness(4) saturate(0)', transform: 'translateX(-7%) rotate(-2deg)' }, { filter: 'brightness(4) saturate(0)', transform: 'translateX(-7%) rotate(-2deg)', offset: .2 }, { filter: 'none', transform: 'none' }], { duration: big ? 520 : 340 });
  await wait(420);
  if (before < HALF && S.dmg >= HALF) {
    play('ko', 1); rays(x, H * .27, h.c, 1100); sparks(x, y, 80, '#ffc94d', 1000, 320); await slam('K.O.!', 1150);
    if (S.tiles.length < 7) { $('boss').classList.add('rage'); $('bossHp').parentElement.classList.add('rage-bar'); bars(); shock(x, y, 300, '#ff5c7a', 600); shake(true); play('hurt', .7); await slam('It gets back up', 1000, true); }
  } else if (S.dmg >= FULL) { play('ko', 1); rays(x, H * .27, '#ffc94d', 1300); sparks(x, y, 120, '#ffc94d', 1200, 380); await slam('Down for good', 1300, true); }
  pose('idle');
}
async function struck(slow) {
  S.wrong++; S.run = 0; S.tiles.push('X'); const [x, y] = mid($('hero'), .4);
  an($('boss'), [{ transform: 'none' }, { transform: 'translate(26%,4%) scale(1.09)', offset: .35 }, { transform: 'none' }], { duration: 520 }); await wait(170);
  pose('hurt'); play('hurt', 1); bars(); blade(x, y, 170, .8, LIGHT[boss.w], 280, 36); sparks(x, y, 24, '#ff5c7a'); shake(true); number(S.wrong < LIVES ? `${LIVES - S.wrong} left` : 'Down', 'ouch', slow ? 'Out of time' : ''); await wait(700); if (S.wrong < LIVES) pose('idle');
}
addEventListener('keydown', e => { if ($('battle').hidden || !live) return; const i = '1234'.indexOf(e.key); if (i >= 0 && e.key) live.settle(i); });

/* ---------- the result ---------- */
const verdict = s => { const win = s.dmg >= HALF, r = s.tiles.filter(t => t !== 'X').length, f = s.fast;
  return s.dmg >= FULL ? 'Down for good' : r === 7 ? 'Clean sweep' : win && f >= 5 ? 'Lightning hands' : win ? 'Boss breaker' : s.dmg >= 240 ? 'One hit short' : s.tiles.length < 7 && f >= 2 ? 'All speed, no brakes' : s.tiles.length < 7 ? 'Flattened' : 'Still standing'; };
function finish() { const r = { dmg: S.dmg, fast: S.fast, tiles: S.tiles.join(''), hero, d: day }; store.set(KEY, r); play(S.dmg >= HALF ? 'victory' : 'defeat'); if (song) song.stop(ac.currentTime + 1.2); result(r, true); }
let card = null, R = null;
function result(r, fresh) {
  R = r; hero = r.hero; root.dataset.hero = hero; const s = { ...r, tiles: [...r.tiles] }, win = r.dmg >= HALF; show('result');
  $('rHero').src = img(hero + (win ? '-victory' : '-hurt')); $('verdict').textContent = verdict(s);
  $('rBoss').textContent = r.dmg >= FULL ? `${boss.name} fell twice. That is a perfect fight.` : win ? `You beat ${boss.name}.` : `${boss.name} is still standing.`;
  $('tiles').textContent = ''; $('tiles').setAttribute('aria-label', `${s.tiles.filter(t => t !== 'X').length} of 7 right`);
  for (let i = 0; i < 7; i++) { const t = s.tiles[i], e = document.createElement('i'); e.className = { S: 'big', F: 'fast', H: 'hit', X: 'miss' }[t] || ''; if (t) e.innerHTML = `<svg viewBox="0 0 24 24"><path d="${t === 'X' ? 'M6 6l12 12M18 6L6 18' : 'M4 13l5 5L20 6'}"/></svg>`; $('tiles').append(e); if (fresh) an(e, [{ transform: 'scale(1.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, delay: 380 + i * 90, fill: 'backwards', easing: 'cubic-bezier(.16,1,.3,1)' }); }
  if (rival) { const d = r.dmg - rival.score, who = `their ${rival.score}`; $('versus').textContent = d > 0 ? `You beat ${who} by ${d}. Send it back.` : d < 0 ? `You needed ${1 - d} more to beat ${who}.` : `Level with ${who}.`; }
  const end = r.dmg; if (fresh && !calm) { const t0 = performance.now(); (function up() { const p = Math.min(1, (performance.now() - t0) / 900); $('rScore').textContent = Math.round(end * out(p)); if (p < 1) requestAnimationFrame(up); })(); an($('verdict'), [{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' }); an($('rHero'), [{ transform: 'translateX(30%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' }); if (win) { rays(W / 2, H * .3, HEROES[hero].c, 1100); sparks(W / 2, H * .3, 70, '#ffc94d', 1000, 300); } } else $('rScore').textContent = end;
  if (fresh) $('verdict').focus({ preventScroll: true });
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua), droid = /Android/.test(ua); if (ios || droid) { $(ios ? 'play' : 'ios').remove(); document.querySelector('.stores').classList.add('one'); (ios ? $('ios') : $('play')).textContent = ios ? 'Get it on the App Store' : 'Get it on Google Play'; }
  picture(r, s).then(b => { card = b; }, () => { $('save').hidden = true; });
  if (day !== today && !store.get('quizenshi-boss-' + today)) { const a = document.createElement('a'); a.href = location.pathname; a.textContent = "Fight today's boss"; document.querySelector('.next').replaceChildren(a); } else { setInterval(clock, 1000); clock(); }
}
function clock() { const n = new Date(), t = Math.max(0, new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n) / 1000 | 0; $('clock').textContent = [t / 3600 | 0, (t / 60 | 0) % 60, t % 60].map(v => String(v).padStart(2, '0')).join(':'); }

/* the score card: no question and no answer on it, so it spoils nothing */
const load = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = img(n); });
async function picture(r, s) {
  await document.fonts.load('40px "Dela Gothic One"'); await document.fonts.load('700 40px "Zen Kaku Gothic New"');
  const win = r.dmg >= HALF, [bg, he, bo] = await Promise.all([load(boss.w), load(r.hero + (win ? '-victory' : '-hurt')), load(boss.id)]);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'), col = HEROES[r.hero].c, disp = '"Dela Gothic One"', txt = '"Zen Kaku Gothic New"';
  g.fillStyle = '#0e0b1a'; g.fillRect(0, 0, 1080, 1350); g.drawImage(bg, 0, -330, 1080, 1080 * bg.height / bg.width);
  g.shadowColor = LIGHT[boss.w]; g.shadowBlur = 50; g.drawImage(bo, -70, 60, 760, 760); g.shadowColor = col; g.shadowBlur = 44; g.drawImage(he, 450, 70, 700, 700 * he.height / he.width); g.shadowBlur = 0;
  const f = g.createLinearGradient(0, 560, 0, 860); f.addColorStop(0, '#0e0b1a00'); f.addColorStop(1, '#0e0b1a'); g.fillStyle = f; g.fillRect(0, 560, 1080, 790);
  const T = (t, x, y, font, fill, st = 0) => { g.font = font; g.lineJoin = 'round'; if (st) { g.strokeStyle = '#0e0b1a'; g.lineWidth = st; g.strokeText(t, x, y); } g.fillStyle = fill; g.fillText(t, x, y); };
  let fs = 128; g.font = `${fs}px ${disp}`; const v = verdict(s); while (g.measureText(v).width > 970) g.font = `${fs -= 4}px ${disp}`;
  T(v, 54, 842, g.font, '#fff', 26); T(`${win ? 'Beat' : 'Fought'} ${boss.name}`, 58, 912, `700 44px ${txt}`, '#ede6ff', 14);
  T(String(r.dmg), 50, 1090, `176px ${disp}`, '#ffc94d', 20); const w = g.measureText(String(r.dmg)).width; T('of 600 damage', 74 + w, 1088, `700 46px ${txt}`, '#ede6ff');
  for (let i = 0; i < 7; i++) { const t = s.tiles[i], x = 58 + i * 86, y = 1138, z = 74, k = 14; g.fillStyle = { S: '#ffc94d', F: '#ede6ff', H: col }[t] || '#2a2142'; g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + z, y); g.lineTo(x + z, y + z - k); g.lineTo(x + z - k, y + z); g.lineTo(x, y + z); g.lineTo(x, y + k); g.fill(); if (t) { g.strokeStyle = t === 'X' ? '#b3aacd' : '#0e0b1a'; g.lineWidth = 9; g.beginPath(); if (t === 'X') { g.moveTo(x + 22, y + 22); g.lineTo(x + 52, y + 52); g.moveTo(x + 52, y + 22); g.lineTo(x + 22, y + 52); } else { g.moveTo(x + 18, y + 40); g.lineTo(x + 32, y + 54); g.lineTo(x + 57, y + 22); } g.stroke(); } }
  T('Beat me at quizenshi.com/boss', 58, 1298, `42px ${disp}`, col);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(new File([b], 'quizenshi-boss.jpg', { type: 'image/jpeg' })) : no(), 'image/jpeg', .9));
}
const message = () => { const sq = { kael: '\u{1F7EA}', rin: '\u{1F7E6}', akane: '\u{1F7E5}' }[R.hero]; return `I did ${R.dmg} of 600 damage to ${boss.name}.\n${[...R.tiles].map(t => ({ S: '\u{1F7E8}', F: '\u2B1C', H: sq, X: '\u2B1B' }[t])).join('')}\nSame seven questions, one go. Beat me:\n${URL_}?c=${day}-${R.dmg}-${R.hero}`; };
$('share').onclick = async () => {
  const text = message();
  if (navigator.share) { try { const d = { text }; if (card && navigator.canShare && navigator.canShare({ files: [card] })) d.files = [card]; await navigator.share(d); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); $('said').textContent = 'Copied. Paste it to a friend.'; } catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); $('said').textContent = ok ? 'Copied. Paste it to a friend.' : 'Your browser would not copy it. Send the address of this page instead.'; }
};
$('save').onclick = () => { if (!card) return; const a = document.createElement('a'); a.href = URL.createObjectURL(card); a.download = card.name; a.click(); $('said').textContent = 'Saved. It gives away no answers.'; };

/* ---------- open ---------- */
const old = store.get(KEY);
if (rival) { $('hook').textContent = `Someone did ${rival.score} to this boss. Beat it.`; $('sub').textContent = 'Same seven questions, eight seconds each, one go. The most anyone can do is 600.'; }
if (old) result(old, false);
})();
