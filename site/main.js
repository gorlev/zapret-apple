const $ = (s, el = document) => el.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

const menu = $('.lang');
menu.addEventListener('click', e => {
  const lang = e.target.closest('a')?.dataset.lang;
  if (lang) try { localStorage.setItem('lang', lang); } catch {}
});
document.addEventListener('click', e => { if (!menu.contains(e.target)) menu.open = false; });
menu.addEventListener('focusout', e => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false; });
menu.addEventListener('keydown', e => { if (e.key === 'Escape') { menu.open = false; $('summary', menu).focus(); } });

/* The middle of the name before the ending: tpws calls this position "midsld". */
function middle(name) {
  const parts = name.split('.');
  const start = parts.slice(0, -2).join('.').length;
  const from = start ? start + 1 : 0;
  return from + Math.max(1, Math.floor(parts.at(-2).length / 2));
}

/* ---------- Hero: a wall of letters that reads the names that reach it ---------- */

const hero = $('.hero'), canvas = $('.hero canvas'), ctx = canvas.getContext('2d');
const power = $('.power button'), lane = $('.lane');
const names = hero.dataset.names.split(' ');
const GLYPHS = 'abcdefghijklmnoprstuvwyz0123456789.-';
const CELL_W = 16, CELL_H = 20;
const glyph = () => GLYPHS[Math.random() * GLYPHS.length | 0];

let W, H, vertical, wall, laneY, cells, cols, rows, name, nameIndex = 0, letters, fs, nameW, mid;
let on = false, mix = 0, t = 0, last = 0, flash = 0, visible = true, paused = false, debris = null, inks;

function readInks() {
  const c = getComputedStyle(hero);
  const rgb = v => v.trim().match(/\w\w/g).map(h => parseInt(h, 16));
  inks = { off: rgb(c.getPropertyValue('--off-ink')), on: [242, 250, 252], stop: [229, 83, 75], seen: [232, 137, 12] };
}
const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const css = (c, a = 1) => `rgb(${c.map(Math.round).join(' ')} / ${a})`;

function layout() {
  const box = hero.getBoundingClientRect(), l = lane.getBoundingClientRect(), p = power.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = box.width; H = box.height;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  vertical = W <= 760;
  hero.style.setProperty('--x', p.left + p.width / 2 - box.left + 'px');
  hero.style.setProperty('--y', p.top + p.height / 2 - box.top + 'px');
  const top = l.top - box.top;
  laneY = top + l.height / 2;
  if (vertical) {
    rows = 4; cols = Math.ceil(W / CELL_W);
    wall = { x: (W - cols * CELL_W) / 2, y: laneY - rows * CELL_H / 2, w: cols * CELL_W, h: rows * CELL_H };
  } else {
    cols = Math.round(clamp(W * .1, 100, 160) / CELL_W); rows = Math.ceil(H / CELL_H);
    wall = { x: W * .575, y: 0, w: cols * CELL_W, h: H };
  }
  cells = Array.from({ length: cols * rows }, (_, i) => ({ c: i % cols, r: i / cols | 0, ch: glyph(), a: .16 + Math.random() * .3 }));
  setName(name || names[0], true);
}

function setName(next, keepTime) {
  name = next; mid = middle(name);
  const room = vertical ? W - 48 : W - wall.x - wall.w - 56;
  const tall = lane.getBoundingClientRect().height;
  // On a phone the name waits above the wall; this size keeps it clear of the text over it.
  const font = s => `850 ${s}px "Sofia Sans Semi Condensed", "Arial Narrow", sans-serif`;
  ctx.font = font(100);
  fs = Math.min(room / ctx.measureText(name).width * 100, vertical ? Math.min(78, (tall - wall.h) / 3.2) : Math.min(170, tall * .62));
  ctx.font = font(fs);
  letters = [...name].map((ch, i) => ({ ch, x: ctx.measureText(name.slice(0, i)).width }));
  nameW = ctx.measureText(name).width;
  letters.font = ctx.font;
  letters.cut = letters[mid].x;
  if (!keepTime) t = 0;
  debris = null;
  const text = hero.dataset[on ? 'onText' : 'offText'].replace('{site}', name);
  $('.power-text').textContent = text;
  return text;
}

/* Where each half of the name is at time t. `reach` is when the whole name touches the wall. */
function pieces() {
  const halves = [{ from: 0, to: mid, x: 0, w: letters.cut }, { from: mid, to: letters.length, x: letters.cut, w: nameW - letters.cut }];
  const h = fs * .74;
  if (vertical) {
    const x = (W - nameW) / 2, start = wall.y - fs * 1.05, stop = wall.y - fs * .5;
    if (!on) { const y = start + (stop - start) * ease(clamp(t / .9)); halves.forEach(p => { p.px = x + p.x; p.py = y; }); }
    else {
      const end = wall.y + wall.h + fs * .62;
      halves.forEach((p, i) => {
        const k = ease(clamp((t - i * .38) / 2.1));
        p.px = x + p.x + (i ? 1 : -1) * 9 * Math.sin(Math.PI * clamp(t / 2.5));
        p.py = start + (end - start) * k;
      });
    }
  } else {
    const start = -nameW * .9, stop = wall.x - nameW - 4;
    if (!on) { const x = start + (stop - start) * (1 - (1 - clamp(t / 1.15)) ** 2.4); halves.forEach(p => { p.px = x + p.x; p.py = laneY; }); }
    else {
      const end = wall.x + wall.w + (W - wall.x - wall.w - nameW) / 2;
      const x = start + (end - start) * ease(clamp(t / 3));
      const apart = smooth(wall.x - fs * 1.6, wall.x - fs * .2, x + nameW) * (1 - smooth(end - fs * .7, end, x));
      halves.forEach((p, i) => { p.px = x + p.x + (i ? 1 : -1) * apart * fs * .16; p.py = laneY + (i ? -1 : 1) * apart * fs * .42; });
    }
  }
  halves.forEach(p => { p.h = h; });
  return halves;
}

const CONTACT = 1.05, PER_LETTER = .06;
const readTime = () => CONTACT + letters.length * PER_LETTER;

function draw() {
  ctx.clearRect(0, 0, W, H);
  const base = blend(inks.off, inks.on, mix);
  const parts = pieces();
  const blocked = !on && t > readTime() + .12;
  const seen = !on ? clamp(Math.floor((t - CONTACT) / PER_LETTER), 0, letters.length) : 0;

  // Where the wall spells the name it reads: down one column, or along one row on a phone.
  const spellAt = vertical
    ? { c: Math.floor((cols - letters.length) / 2), r: 1 }
    : { c: 1, r: Math.floor(laneY / CELL_H - letters.length / 2) };

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '600 15px "Sofia Sans Semi Condensed", sans-serif';
  const wallInk = blend(base, inks.stop, flash);
  const scan = (performance.now() / 2600 % 1) * 1.3 - .15;
  for (const cell of cells) {
    let x = wall.x + (cell.c + .5) * CELL_W, y = wall.y + (cell.r + .5) * CELL_H;
    const k = vertical ? cell.c - spellAt.c : cell.r - spellAt.r;
    const lit = (vertical ? cell.r === spellAt.r : cell.c === spellAt.c) && k >= 0 && k < seen;
    if (lit) continue;
    let a = cell.a + .35 * (1 - clamp(Math.abs((vertical ? x / W : y / H) - scan) / .07)) + flash * .45;
    if (on) for (const p of parts) {
      // The letters step aside for a piece, like reeds.
      const cx = p.px + p.w / 2, cy = p.py;
      const dx = Math.max(Math.abs(x - cx) - p.w / 2, 0), dy = y - cy, out = Math.max(Math.abs(dy) - p.h / 2, 0);
      const near = clamp(1 - Math.hypot(dx, out) / (fs * .55));
      if (near > 0) {
        y += (dy < 0 ? -1 : 1) * near * near * (p.h / 2 - Math.min(Math.abs(dy), p.h / 2) + 14);
        a *= 1 - near * .75;
      }
    }
    ctx.fillStyle = css(wallInk, clamp(a));
    ctx.fillText(cell.ch, x, y);
  }

  if (seen) {
    ctx.font = '850 27px "Sofia Sans Semi Condensed", sans-serif';
    const fade = 1 - smooth(readTime() + 1.5, readTime() + 2, t);
    for (let k = 0; k < seen; k++) {
      const c = spellAt.c + (vertical ? k : 0), r = spellAt.r + (vertical ? 0 : k);
      const x = wall.x + (c + .5) * CELL_W, y = wall.y + (r + .5) * CELL_H;
      ctx.fillStyle = css(blocked ? inks.stop : inks.seen, fade);
      ctx.fillText(letters[k].ch, x, y);
    }
  }

  ctx.textAlign = 'left'; ctx.font = letters.font;
  if (debris) {
    for (const d of debris) {
      ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.turn);
      ctx.fillStyle = css(inks.stop, d.life); ctx.fillText(d.ch, -d.w / 2, 0); ctx.restore();
    }
    return;
  }
  const end = on ? (vertical ? 2.6 : 3) : 0;
  const alpha = smooth(0, .25, t) * (on ? 1 - smooth(end + 1.5, end + 1.9, t) : 1);
  ctx.fillStyle = css(blocked ? inks.stop : base, still.matches ? 1 : alpha);
  for (const p of parts) for (let i = p.from; i < p.to; i++) ctx.fillText(letters[i].ch, p.px + letters[i].x - p.x, p.py + fs * .04);
  if (on && t > end) {
    const x = Math.min(...parts.map(p => p.px));
    ctx.fillRect(x, parts[0].py + fs * .52, nameW * ease(clamp((t - end) / .5)), Math.max(3, fs * .05));
  }
}

function step(dt) {
  t += dt;
  mix += ((on ? 1 : 0) - mix) * Math.min(1, dt * 7);
  for (let i = cells.length * dt * 1.5; i > 0; i--) if (i > 1 || Math.random() < i) cells[Math.random() * cells.length | 0].ch = glyph();
  const crash = readTime() + .35;
  flash = on ? Math.max(0, flash - dt * 4) : smooth(readTime() + .1, readTime() + .22, t) * (1 - smooth(crash + .5, crash + 1.3, t));
  if (!on && !debris && t > crash) {
    debris = pieces().flatMap(p => letters.slice(p.from, p.to).map((l, i) => {
      const next = letters[p.from + i + 1]?.x ?? nameW, w = next - l.x;
      const near = (p.from + i) / letters.length;
      return { ch: l.ch, w, x: p.px + l.x - p.x + w / 2, y: p.py + fs * .04, turn: 0, life: 1,
        vx: vertical ? (Math.random() - .5) * 260 : -90 - near * 420 * Math.random(), vy: -120 - near * 330 * Math.random(), spin: (Math.random() - .5) * 7 };
    }));
  }
  if (debris) for (const d of debris) {
    d.vy += 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.turn += d.spin * dt;
    // On a phone the name lies on top of the wall, so the letters bounce off it.
    if (vertical && d.vy > 0 && d.y > wall.y - fs * .35) { d.y = wall.y - fs * .35; d.vy *= -.45; }
    d.life = clamp(d.life - dt * .85);
  }
  if (t > (on ? (vertical ? 4.7 : 5.1) : crash + 2.1)) {
    if (names.includes(name)) nameIndex = (nameIndex + 1) % names.length;
    setName(names.includes(name) ? names[nameIndex] : name);
  }
}

function frame(now) {
  const dt = Math.min((now - last) / 1000, .05);
  last = now;
  if (visible && !still.matches) {
    if (!paused) step(dt);
    else mix = on ? 1 : 0;
    draw();
  }
  requestAnimationFrame(frame);
}

/* Without motion, show the moment that explains it: read and stopped, or through in one piece. */
function drawStill() {
  if (!still.matches) return;
  mix = on ? 1 : 0; t = on ? 4 : readTime() + .2; flash = on ? 0 : .6; debris = null;
  draw();
}

function flip(to) {
  on = to;
  hero.dataset.on = on;
  power.setAttribute('aria-checked', on);
  $('.power-title').textContent = hero.dataset[on ? 'onTitle' : 'offTitle'];
  $('.power [role=status]').textContent = setName(name);
  if (paused) { t = on ? 4 : readTime() + .2; flash = on ? 0 : .6; }
  drawStill();
}
power.addEventListener('click', () => flip(!on));

const pause = $('.pause');
pause.addEventListener('click', () => {
  paused = !paused;
  pause.classList.toggle('paused', paused);
  pause.setAttribute('aria-label', hero.dataset[paused ? 'play' : 'pause']);
});

const note = $('.try-note'), noteText = note.textContent;
$('.try').addEventListener('submit', async e => {
  e.preventDefault();
  const field = $('#site');
  const value = (field.value.trim() || field.placeholder).toLowerCase().replace(/^\w+:\/\//, '').replace(/[/:?#].*$/, '').replace(/^www\./, '');
  const good = /^([\p{L}\d]([\p{L}\d-]*[\p{L}\d])?\.)+\p{L}{2,}$/u.test(value);
  note.textContent = good ? noteText : hero.dataset.bad;
  field.toggleAttribute('aria-invalid', !good);
  if (!good) return field.focus();
  // Letters outside the Latin alphabet come from another font file.
  await document.fonts.load('850 40px "Sofia Sans Semi Condensed"', value).catch(() => {});
  setName(value);
  if (paused) pause.click();
  drawStill();
  showWay();
  if (vertical) { field.blur(); lane.scrollIntoView({ block: 'center' }); }
});

/* ---------- Strategies: how the start of a connection is cut ---------- */

const row = $('.wire-row');
// A tile is a letter; `cut` starts a new packet at it, `rec` a new TLS record.
function tiles(way) {
  const cell = (ch, dim) => ({ ch, dim });
  const site = [...name].map(ch => cell(ch));
  if (way === 'http-tricks' || way === 'hostpad') {
    const pad = way === 'hostpad';
    const head = [...(pad ? 'GET / ' : '↵GET / ')].map(ch => cell(ch, true));
    const filler = pad ? [...'x: 0000000000 '].map(ch => cell(ch, true)) : [];
    const host = [...(pad ? 'Host: ' : 'host: ')].map(ch => cell(ch, true));
    if (!pad) { head[3].cut = true; site.push(cell('.')); }
    return [...head, ...filler, ...host, ...site];
  }
  const head = [...'•••••'].map(ch => cell(ch, true)), tail = [...'•••'].map(ch => cell(ch, true));
  const all = [...head, ...site, ...tail], at = { ext: 3, host: 6, mid: 5 + middle(name), end: 5 + site.length - 1 };
  const cut = (...where) => where.forEach(i => { all[i].cut = true; });
  if (/^(tlsrec-split|split-sni|split-disorder|aggressive)$/.test(way)) cut(1, at.mid);
  if (way === 'split-sniext') cut(at.ext);
  if (way === 'multisplit') cut(1, at.ext, at.host, at.mid, at.end);
  if (way === 'oob') cut(1);
  if (way === 'tlsrec-split' || way === 'aggressive') all[at.ext].rec = true;
  if (way === 'tlsrec-midsld') all[at.mid].rec = true;
  return all;
}

function showWay() {
  const pick = $('.picks input:checked'), way = pick.value;
  const before = new Map([...row.querySelectorAll('i[data-k]')].map(el => [el.dataset.k, el.getBoundingClientRect()]));
  const packets = [[]];
  let seen = {};
  for (const tile of tiles(way)) {
    if (tile.cut) packets.push([]);
    const n = seen[tile.ch] = (seen[tile.ch] || 0) + 1;
    packets.at(-1).push({ ...tile, k: tile.ch + n });
  }
  const disorder = way === 'split-disorder' || way === 'aggressive';
  if (disorder) packets.reverse();
  if (way === 'oob') packets.splice(1, 0, 'urgent');
  row.replaceChildren(...packets.map((p, n) => {
    const box = document.createElement('div');
    box.className = 'pkt';
    if (p === 'urgent') { box.classList.add('urgent'); p = [{ ch: '!', k: 'urgent' }]; }
    if (disorder && n < packets.length - 1) box.classList.add('late');
    box.append(...p.map(tile => {
      const el = document.createElement('i');
      el.textContent = tile.ch === ' ' ? '\u00a0' : tile.ch;
      el.dataset.k = tile.k;
      el.classList.toggle('dim', !!tile.dim);
      el.classList.toggle('rec', !!tile.rec);
      return el;
    }));
    return box;
  }));
  // Never wider than the page: a longer header gets smaller letters.
  row.style.fontSize = '';
  if (innerWidth > 760) {
    const wide = row.scrollWidth, room = row.clientWidth;
    if (wide > room) row.style.fontSize = parseFloat(getComputedStyle(row).fontSize) * room / wide * .97 + 'px';
  }
  if (!still.matches) for (const el of row.querySelectorAll('i[data-k]')) {
    const from = before.get(el.dataset.k), to = el.getBoundingClientRect();
    if (from) el.animate([{ translate: `${from.left - to.left}px ${from.top - to.top}px` }, { translate: '0 0' }], { duration: 550, easing: 'cubic-bezier(.3,1.25,.5,1)' });
    else el.animate([{ opacity: 0, scale: .3 }, { opacity: 1, scale: 1 }], { duration: 400 });
  }
  $('.told-text').textContent = pick.dataset.text;
  $('.told code').textContent = pick.dataset.flags;
}
$('.picks input').checked = true;
$('.picks').addEventListener('change', showWay);

/* ---------- Install: the visitor's own device first ---------- */

const tabs = [...document.querySelectorAll('[role=tab]')];
function openTab(tab) {
  for (const other of tabs) {
    const chosen = other === tab;
    other.setAttribute('aria-selected', chosen);
    other.tabIndex = chosen ? 0 : -1;
    $('#' + other.getAttribute('aria-controls')).hidden = !chosen;
  }
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => openTab(tab));
  tab.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    openTab(tabs[1 - i]); tabs[1 - i].focus();
  });
});
// An iPad introduces itself as a Mac, but no Mac has a touch screen.
const mobile = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
openTab(tabs[mobile ? 1 : 0]);

/* ---------- Start ---------- */

function start() {
  readInks(); layout(); drawStill(); showWay();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  let size = '';
  new ResizeObserver(() => {
    const now = hero.clientWidth + 'x' + hero.clientHeight;
    if (now === size) return;
    size = now; layout(); drawStill();
  }).observe(hero);
  addEventListener('resize', showWay);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readInks(); drawStill(); });
  still.addEventListener('change', drawStill);
  requestAnimationFrame(now => { last = now; frame(now); });
}
Promise.race([document.fonts.load('850 40px "Sofia Sans Semi Condensed"'), new Promise(r => setTimeout(r, 1500))]).then(start, start);
