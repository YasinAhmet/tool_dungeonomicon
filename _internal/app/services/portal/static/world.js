// The world map on the player page: the parchment the DM painted and sent (its towns and names), the party on it -
// where it is, the trail behind it, the route ahead - and the group's food: the meals it carries, what a day costs,
// and the food in each character's pack ("Add meal to group" moves one of yours into the group's food). A tap on the
// map pings it for everyone (the DM's editor too), a tap on a named place tells how far it is; drag, wheel, pinch, double
// tap and keys move the view. The stamps come as one picture with each drawn as it looks on its own land (map.sheet,
// services/world/adapt.py): this page only copies them. Drawn like the editor's World map (app/ui/panels/world/art.py).
// Loaded after portal.js and uses its helpers (S, h, btn, act, $, store, ST, UI, tip).
'use strict';
const WM = { cam: null, img: null, imgV: 0, pings: [], raf: 0, mode: store('mapmode') || '', lastStatus: null, ptrs: new Map(),
  drag: null, built: false, hover: null, glide: null, zoom: null, fling: null, over: null, pick: null, places: null };       // glide: the party's banner travelling to where the DM moved it
let W_INK = '#3a281a', W_SEA_INK = '#2e4250', W_PAPER = 'rgba(236,222,184,', W_RED = '#a02a1e', W_ROUTE = '#462e1e';   // (wLook sets them)
const W_PARTY = '#b02e22';
const W_INKS = {   // a look's own inks and paper (art.py PALETTES): the ink look's black and white; '': every other look's
  ink: { ink: '#121212', sea: '#383838', paper: 'rgba(252,252,252,', red: '#121212', route: '#121212', region: 'rgba(18,18,18,.78)',
    stamp: ['rgb(252,252,252)', 'rgb(16,16,16)'], ribbon: ['rgb(252,252,252)', 'rgb(204,204,204)', 'rgb(18,18,18)'],
    tag: ['rgb(252,252,252)', 'rgb(232,232,232)', 'rgb(120,120,120)'] },
  '': { ink: '#3a281a', sea: '#2e4250', paper: 'rgba(236,222,184,', red: '#a02a1e', route: '#462e1e', region: 'rgba(58,40,26,.78)',
    stamp: ['rgb(226,208,164)', 'rgb(28,22,16)'], ribbon: ['rgb(236,218,176)', 'rgb(186,160,112)', 'rgb(58,40,26)'],
    tag: ['rgb(240,226,190)', 'rgb(206,184,140)', 'rgb(150,120,80)'] },
};
let W_PAL = W_INKS[''];
function wInked() { return ((ST && ST.world && ST.world.map) || {}).look === 'ink'; }   // black and white (art.py INKED)
function wLook() {                                      // the shown map's inks and paper, before it is drawn (art.py set_look)
  W_PAL = W_INKS[wInked() ? 'ink' : ''];
  W_INK = W_PAL.ink; W_SEA_INK = W_PAL.sea; W_PAPER = W_PAL.paper; W_RED = W_PAL.red; W_ROUTE = W_PAL.route;
}
const W_SERIF = '"Palatino Linotype","Book Antiqua",Palatino,Georgia,serif';
const W_TITLING = '"Felix Titling",' + W_SERIF;                // region names: a titling face where the player has one
const W_NAME = { capital: 15, city: 13, town: 11, village: 9, fort: 10, ruin: 9, poi: 9 };
const W_R = { capital: 8, city: 5.5, town: 3.6, village: 2.6, fort: 4.5, ruin: 4, poi: 3.5, compass: 24 };
const W_LABEL = { 1: 11, 2: 16, 3: 24, 4: 36 };
const W_TERRAIN = new Set(['mountain', 'hills', 'forest']);
const W_PING_LIFE = 1.6;
// a line's look by style: [colour, width, dashes (in widths, like Qt)] drawn in order (art.py LINE_LOOK)
const W_LINES = {
  road: [['rgba(236,222,184,.59)', 3.6], ['#3a281a', 1.6]],
  path: [['rgba(58,40,26,.92)', 1.4, [2.6, 1.8]]],
  river: [['rgba(236,222,184,.43)', 3.4], ['rgb(66,88,96)', 2.3], ['rgb(133,165,168)', 1.25]],
  border: [['rgba(150,40,28,.18)', 6.0], ['rgba(150,40,28,.86)', 1.5, [4.0, 1.6, 1.0, 1.6]]],
  guide: [['rgba(58,40,26,.47)', 0.7, [6.0, 4.0]]],
  wall: [['#3a281a', 3.0], ['#3a281a', 5.6, [0.3, 1.0]]],
};
const W_LINES_PAINTED = Object.assign({}, W_LINES, {
  guide: [['rgba(240,232,210,.43)', 0.7, [6.0, 4.0]]],   // the painted look's earth roads and water-coloured rivers (art.py)
  road: [['rgba(236,226,196,.59)', 2.8], ['rgba(40,28,18,.98)', 1.45, [2.4, 1.5]]],
  path: [['rgba(236,226,196,.35)', 2.0], ['rgba(44,32,22,.78)', 0.9, [0.8, 2.0]]],
  river: [['rgb(48,62,60)', 3.8], ['rgb(96,138,150)', 2.6], ['rgba(170,200,204,.6)', 0.7]],
});
const W_LINES_INK = Object.assign({}, W_LINES, {       // the ink look: black on white; a path a row of dots, a river grey
  road: [['rgba(252,252,252,.84)', 3.6], ['rgb(18,18,18)', 1.5]],                       // between black banks (art.py LINE_LOOK_INK)
  path: [['rgba(252,252,252,.75)', 2.6], ['rgb(18,18,18)', 1.45, [0.05, 2.1]]],
  river: [['rgb(18,18,18)', 3.0], ['rgb(214,214,214)', 1.7]],
  border: [['rgba(18,18,18,.14)', 5.0], ['rgba(18,18,18,.92)', 1.4, [4.0, 1.6, 1.0, 1.6]]],
  guide: [['rgba(18,18,18,.47)', 0.7, [6.0, 4.0]]],
  wall: [['rgb(18,18,18)', 3.0], ['rgb(18,18,18)', 5.6, [0.3, 1.0]]],
});
const W_DOT = 0.1;                                      // a dash shorter than this (in widths): a round dot (art.py DOT)
const W_TAPER = [0.35, 1.9];                            // (painted) a river: narrow at its source, wide at its mouth (art.py)
function wSmoothPts(pts) {                             // the points of wLinePath's curve, close together
  if (pts.length === 2) return pts.slice();
  const out = [pts[0]];
  let from = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const c = pts[i], to = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
    const n = Math.max(2, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 1.5));
    for (let k = 1; k <= n; k++) {
      const t = k / n, u = 1 - t;
      out.push([u * u * from[0] + 2 * u * t * c[0] + t * t * to[0], u * u * from[1] + 2 * u * t * c[1] + t * t * to[1]]);
    }
    from = to;
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// ---------------------------------------------------------------- which map the pane shows
/** Battle or World: what the player picked, or (not picked) the battle while one is running, else the world. */
function mapMode() {
  if (ST && ST.edition === 'adventurers') return ST.battle && ST.battle.bg && ST.battle.phase !== 'over' ? 'battle' : 'adv';   // (the
  // group's fight while it lasts, else the Adventure: its spoils, the map, the towns)
  const bg = typeof bgMode === 'function' ? bgMode() : 'gone';   // Battlegrounds (battlegrounds.js): a member's map stays there;
  if (bg === 'member') return 'bg';                                 // the lobby I watch starts fighting: show it; the mode closes: away
  if (WM.mode === 'duel') WM.mode = 'bg';                           // (the old name, kept by a browser)
  const b = ST && (ST._camp || ST.battle), st = b ? b.status : 'none';    // (the campaign's: on the Battlegrounds face ST.battle is the lobby's)
  if (WM.lastStatus !== null && st !== WM.lastStatus && st === 'active') WM.mode = '';    // a fight starts: show it
  if (WM.lastStatus === 'active' && st === 'ended' && b.over) UI.over = true;             // it ends: the map stays until its card is closed (portal.js)
  WM.lastStatus = st;
  if (bg === 'start') WM.mode = 'bg';
  else if (bg === 'gone' && WM.mode === 'bg') WM.mode = '';
  return WM.mode || (st === 'active' || (UI.over && st === 'ended') ? 'battle' : 'world');
}
function setMapMode(m) {
  WM.mode = m; store('mapmode', m);
  if (typeof bgSwap === 'function' && bgSwap()) { render(); return; }        // to or from a lobby's map: everything anew
  applyScene();                                                       // (the layout follows the map shown: portal.js)
  renderWorld(); if (m === 'battle') renderMap();
  if (ST) keepFocus($('sheet'), renderSheet);                         // (the side column: a creature's card only beside the battle map)
}

function buildWorld() {
  if (WM.built) return;
  WM.built = true;
  const bar = document.querySelector('#map .bar');
  bar.prepend(h('span', { class: 'seg', id: 'mapmode' }));
  const pane = $('map');
  const body = h('div', { id: 'worldbody', class: 'hide' },
    h('div', { id: 'worldwrap' }, h('canvas', { id: 'wboard' }),
      h('div', { class: 'wzoom' }, h('button', { class: 'sm', id: 'wzin' }, '+'), h('button', { class: 'sm', id: 'wzout' }, '−'),
        h('button', { class: 'sm', id: 'wzfit' }, '⤢'), h('button', { class: 'sm', id: 'wzparty' }, '⚑')),
      h('div', { id: 'whint' }), h('div', { id: 'wcard', class: 'hide' }), h('div', { id: 'wempty', class: 'hide' })),
    h('aside', { id: 'worldside' }));
  pane.querySelector('.mapbody').after(body);
  $('wzin').onclick = () => wZoom(1.6);
  $('wzout').onclick = () => wZoom(1 / 1.6);
  $('wzfit').onclick = () => { const from = { ...wCam() }; WM.whole = !(WM.whole && !WM.cam); WM.cam = from; wFlyTo(null); };
  $('wzparty').onclick = () => wFind();
  const cv = $('wboard');
  cv.tabIndex = 0;
  cv.addEventListener('pointerdown', wDown);
  cv.addEventListener('pointermove', wMove);
  cv.addEventListener('pointerup', wUp);
  cv.addEventListener('pointercancel', e => { WM.ptrs.delete(e.pointerId); WM.drag = null; clearTimeout(WM.held); });
  cv.addEventListener('pointerleave', () => { WM.hover = null; wHover(); });
  cv.addEventListener('contextmenu', e => { e.preventDefault(); wCard(wSpot(wPoint(e))); });
  cv.addEventListener('keydown', wKey);
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    const px = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
    wZoom(Math.pow(e.ctrlKey ? 1.01 : 1.0018, -Math.max(-400, Math.min(400, px))), wPoint(e));
  }, { passive: false });
  window.addEventListener('resize', () => { if (mapMode() === 'world') drawWorld(); });
}

function renderWorld() {
  if (!ST) return;
  buildWorld();
  const mode = mapMode(), world = mode === 'world';
  const seg = $('mapmode');
  const live = typeof bgLive === 'function' && bgLive(bgLobby());        // (a fight on in the lobby I look at: battlegrounds.js)
  const bgOn = typeof bgState === 'function' && !!bgState();              // (the Battlegrounds app, or the mode open: never in the campaign app)
  const key = mode + (wordsLang || '') + (bgOn ? (live ? ':bg!' : ':bg') : '');
  if (seg.dataset.k !== key) {
    seg.dataset.k = key;
    seg.replaceChildren(
      h('button', { class: 'camp' + (mode === 'battle' ? ' on' : ''), onclick: () => setMapMode('battle'), tip: S('The battle map') }, '⚔ ' + S('Battle')),
      h('button', { class: 'camp' + (world ? ' on' : ''), onclick: () => setMapMode('world'), tip: S('The world map: where the party is, its route and food') }, '🗺 ' + S('World')),
      ...(bgOn ? [h('button', { class: (mode === 'bg' ? 'on' : '') + (live ? ' live' : ''), onclick: () => setMapMode('bg'),
        tip: S('Battlegrounds: fights for fun, apart from the game - a duel, a skirmish or an arena run. Join a lobby, or watch. Nothing of it stays.') }, '⚔ ' + S('Battlegrounds'))] : []));
  }
  document.body.classList.toggle('worldmode', world);
  $('worldbody').classList.toggle('hide', !world);
  if (typeof renderBG === 'function') renderBG(mode);         // a Battlegrounds lobby, or its fight on the map (battlegrounds.js)
  if (!world) return;
  const W = ST.world, m = W.map;
  $('bname').textContent = m ? m.name : S('World map');
  $('round').textContent = S('Day {0}', W.food.day);
  const mapKey = m ? m.img + vq() : '';      // (another picture quality: fetched again at that size)
  if (m && WM.mapId !== m.id) { WM.mapId = m.id; WM.cam = null; WM.shown = null; WM.glide = WM.zoom = WM.fling = null; wCard(null); }   // the DM opened another map
  if (m && WM.imgV !== mapKey) {                          // a new version of the map: its picture once (kept by the browser)
    WM.imgV = mapKey;
    const img = new Image();
    img.onload = () => { WM.img = img; drawWorld(); };
    img.src = m.img + '?q=' + vq() + '&k=' + encodeURIComponent(KEY);
  }
  const sheetKey = m && m.sheet ? m.sheet.img + vq() : '';
  if (sheetKey && WM.sheetV !== sheetKey) {               // the stamps' picture (while a new one comes, the old one stays)
    WM.sheetV = sheetKey;
    const img = new Image(), sheet = m.sheet;
    img.onload = () => { if (WM.sheetV === sheetKey) { WM.sheet = { img, w: sheet.w, h: sheet.h, r: sheet.r, key: sheetKey }; drawWorld(); } };
    img.src = m.sheet.img + '?q=' + vq() + '&k=' + encodeURIComponent(KEY);
  }
  if (!m) { WM.img = WM.sheet = null; WM.imgV = WM.sheetV = 0; }
  const empty = $('wempty');
  empty.classList.toggle('hide', !!m);
  empty.textContent = W.hidden ? S('The DM keeps the world map hidden.') : S("The DM hasn't shared a map yet.");
  for (const [id, words] of [['wzin', S('Zoom in (wheel)') + ' · +'], ['wzout', S('Zoom out (wheel)') + ' · −'], ['wzfit', S('Fit the whole map') + ' · 0'],
    ['wzparty', S('Find the party') + ' · P']]) { $(id).title = words; $(id).setAttribute('aria-label', words); }
  $('wzparty').classList.toggle('hide', !W.party.pos || !m);
  const to = W.party.pos, leg = W.party.leg;
  if (to && WM.shown && (to[0] !== WM.shown[0] || to[1] !== WM.shown[1]) && !CALM.matches) {
    // along the way the party went (the roads; back the same way when the DM took the move back), else straight
    const fresh = leg && leg.n !== WM.legN && wSame(leg.pts[leg.pts.length - 1], to);
    const pts = fresh ? leg.pts.map(p => p.slice()) : [WM.glide ? wPartyAt() || WM.shown : WM.shown, to];
    if (WM.glide && fresh) pts[0] = wPartyAt() || pts[0];
    WM.glide = { pts, back: !!(fresh && leg.back), t0: performance.now() / 1000, dur: wGlideTime(pts) };
  }
  if (leg) WM.legN = leg.n;
  WM.shown = to;
  if (WM.pick) wCard(WM.pick);                             // (its distances from where the party is now)
  keepFocus($('worldside'), renderWorldSide);
  drawWorld();
}
const W_SPEED = 260;                                  // map pixels a second the banner travels (0.45 to 2.4 s a move)
const wSame = (a, b) => !!a && !!b && Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01;
const wLen = pts => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const wGlideTime = pts => Math.max(0.45, Math.min(2.4, wLen(pts) / W_SPEED));
/** A way cut a fraction `f` of its length along: [the points up to there, ending there; from there on]. */
function wSplit(pts, f) {
  let left = Math.max(0, Math.min(1, f)) * wLen(pts);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= d && d > 0) {
      const at = [a[0] + (b[0] - a[0]) * left / d, a[1] + (b[1] - a[1]) * left / d];
      return [pts.slice(0, i + 1).concat([at]), [at].concat(pts.slice(i + 1))];
    }
    left -= d;
  }
  return [pts.slice(), [pts[pts.length - 1]]];
}
/** The banner's glide now: [where it is, the way behind it, the way ahead] (null when it is still). */
function wGlideNow() {
  const gl = WM.glide;
  if (!gl || !ST.world.party.pos) return null;
  const t = (performance.now() / 1000 - gl.t0) / gl.dur;
  if (t >= 1) { WM.glide = null; return null; }
  const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const [done, ahead] = wSplit(gl.pts, e);
  return [done[done.length - 1], done, ahead];
}
/** Where the party's banner is drawn now (on its way, or where the party is). */
function wPartyAt() {
  const now = wGlideNow();
  return now ? now[0] : ST.world.party.pos;
}

// ---------------------------------------------------------------- the side: the party and its food
function wDays(n) { return n === 1 ? S('{0} day', n) : S('{0} days', n); }
function renderWorldSide() {
  const W = ST.world, f = W.food, side = $('worldside');
  const where = !W.party.pos ? S('The party is not on the map.') : W.near ? (W.near.here ? S('📍 At {0}', W.near.name)
    : S('📍 {0} mi from {1}', Math.round(W.near.miles), W.near.name)) : S('📍 Out in the wilds');
  // one line for where the party is (the way ahead on hover), one for its food (the sums on hover); each one's own
  // food and the food's story folded away
  const route = W.route.miles ? S('🧭 {0} mi to go, about {1} at a {2} pace', Math.round(W.route.miles), wDays(W.route.days), W.pace) : '';
  const ping = (touch() ? S('Tap the map to ping a place for everyone.') : S('Click the map to ping a place for everyone.'))
    + '\n' + S('A tap on a named place: how far it is.');
  const parts = [h('div', { class: 'wline', tip: [where, route, ping].filter(Boolean).join('\n') }, h('span', { class: 'wwhere grow' }, where),
    route ? h('span', { class: 'dim small' }, `🧭 ${Math.round(W.route.miles)} mi`) : null)];
  const low = f.days_left !== null && f.days_left < 2;
  const bits = [S('Group food'), S('Day {0}', f.day), S('{0} eat each day', f.mouths)];
  if (f.average) bits.push(S('{0} spent a day on average', f.average));
  if (f.days_left !== null) bits.push(S('lasts about {0}', wDays(f.days_left)));
  parts.push(h('div', { class: 'wline wmeals' + (low ? ' bad' : ''), tip: bits.join('\n') }, '🍖 ', h('b', null, String(f.meals)), ' ', S('meals'),
    h('span', { class: 'grow' }), f.days_left !== null ? h('span', { class: 'small ' + (low ? 'bad' : 'dim') }, S('lasts about {0}', wDays(f.days_left))) : null));
  // each character's own food: the owner moves a meal into the group's
  const rows = W.packs.map(p => {
    const tipText = p.items.map(e => `${e.qty}× ${e.label}`).join('\n') || S('No food');
    return h('div', { class: 'wpack' + (p.mine ? ' mine' : '') },
      h('span', { class: 'grow', tip: tipText }, p.character),
      h('span', { class: p.meals ? '' : 'dim', tip: tipText }, '🍖 ' + p.meals),
      p.mine && p.meals && may('trade_items') ? btn('+', () => act('give_meal', { who: p.character }), 'sm primary',
        S('Add meal to group') + '\n' + S('Move one meal from {0}\'s pack into the group\'s food', p.character)) : null);
  });
  if (rows.length) parts.push(h('div', { class: 'title wgap' }, foldHead('world:packs', S('In their packs'), rows.length, renderWorldSide)),
    folded('world:packs') ? null : h('div', { class: 'wpacks' }, ...rows));
  if (f.log.length) {
    parts.push(h('div', { class: 'title wgap' }, foldHead('world:log', S('Lately'), f.log.length, renderWorldSide)));
    if (!folded('world:log')) parts.push(h('div', { class: 'wlog small' }, ...f.log.slice().reverse().map(e =>
      h('div', null, h('span', { class: 'dim' }, S('Day {0}', e.day) + ' '), h('b', { class: e.n > 0 ? 'good' : 'bad' }, (e.n > 0 ? '+' : '') + e.n),
        ' ' + e.why + (e.by ? ` · ${e.by}` : '')))));
  }
  morphKids(side, parts);
}

// ---------------------------------------------------------------- the view
function wSize() { const m = ST.world.map; return m ? [m.w, m.h] : [1024, 640]; }
function wFit(vw, vh) {
  const [w, h_] = wSize(), z = Math.min((vw - 12) / w, (vh - 12) / h_);
  return { z, x: (vw - w * z) / 2, y: (vh - h_ * z) / 2 };
}
/** A view with no empty edge where the map is bigger than the view (centred where it is smaller). */
function wInside(c, vw, vh) {
  const [w, h_] = wSize(), one = (at, size, room) => (size <= room ? (room - size) / 2 : Math.max(room - size, Math.min(0, at)));
  return { z: c.z, x: one(c.x, w * c.z, vw), y: one(c.y, h_ * c.z, vh) };
}
/** What the map opens on: all of it - on a phone, held upright, the land around the party filling the view (a wide map
 *  is a small strip there; ⤢ shows it whole, and comes back). */
function wHome(vw, vh) {
  const fit = wFit(vw, vh), [w, h_] = wSize(), z = Math.min(vh / h_, fit.z * 2.6);
  if (!NARROW.matches || WM.whole || z < fit.z * 1.25) return fit;
  const p = ST.world.party.pos || [w / 2, h_ / 2];
  return wInside({ z, x: vw / 2 - p[0] * z, y: vh / 2 - p[1] * z }, vw, vh);
}
function wCam() { const wrap = $('worldwrap'); return WM.cam || wHome(wrap.clientWidth, Math.max(200, wrap.clientHeight)); }
const W_ZMAX = 10;
function wView() { const wrap = $('worldwrap'); return [wrap.clientWidth, Math.max(200, wrap.clientHeight)]; }
function wLeast() { const [vw, vh] = wView(); return wFit(vw, vh).z * 0.7; }
/** The map can't be lost: some of it stays in the middle of the view. */
function wKeep(c) {
  const [vw, vh] = wView(), [w, h_] = wSize();
  c.x = Math.max(vw * 0.35 - w * c.z, Math.min(vw * 0.65, c.x)); c.y = Math.max(vh * 0.35 - h_ * c.z, Math.min(vh * 0.65, c.y));
  return c;
}
/** Closer or further (gliding there), the map point under `at` staying where it is. */
function wZoom(f, at) {
  const [vw, vh] = wView(), c = wCam(), [ax, ay] = at || [vw / 2, vh / 2];
  const to = Math.max(wLeast(), Math.min(W_ZMAX, (WM.zoom ? WM.zoom.z : c.z) * f));
  WM.fling = WM.fly = null;
  WM.zoom = { z: to, ax, ay, mx: (ax - c.x) / c.z, my: (ay - c.y) / c.z };
  if (CALM.matches) { WM.cam = wKeep({ z: to, x: ax - WM.zoom.mx * to, y: ay - WM.zoom.my * to }); WM.zoom = null; }
  drawWorld();
}
/** Fly to a view ({z, x, y}; null: the whole map). */
function wFlyTo(to) {
  WM.zoom = WM.fling = null;
  if (CALM.matches) { WM.cam = to; drawWorld(); return; }
  const [vw, vh] = wView(), end = to || wHome(vw, vh);
  WM.fly = { from: { ...wCam() }, to: end, fit: !to, t0: performance.now() };
  drawWorld();
}
/** Fly the view to the party. */
function wFind() {
  const p = ST.world.party.pos, [vw, vh] = wView();
  if (!p) return;
  const z = Math.max(wFit(vw, vh).z * 2.2, wCam().z);
  wFlyTo(wInside({ z, x: vw / 2 - p[0] * z, y: vh / 2 - p[1] * z }, vw, vh));
}
/** The view a moment further along what moves it (a zoom, a flick, a flight). True: it moves still. */
function wStep(now) {
  const dt = Math.min(50, now - (WM.last || now)); WM.last = now;
  if (WM.fly) {
    const f = WM.fly, t = Math.min(1, (now - f.t0) / 420), e = 1 - Math.pow(1 - t, 3), [vw, vh] = wView();
    const mid = c => [(vw / 2 - c.x) / c.z, (vh / 2 - c.y) / c.z], a = mid(f.from), b = mid(f.to);
    const z = f.from.z * Math.pow(f.to.z / f.from.z, e), k = Math.abs(f.to.z - f.from.z) < 1e-6 ? e : (1 / f.from.z - 1 / z) / (1 / f.from.z - 1 / f.to.z);
    WM.cam = { z, x: vw / 2 - (a[0] + (b[0] - a[0]) * k) * z, y: vh / 2 - (a[1] + (b[1] - a[1]) * k) * z };
    if (t >= 1) { WM.cam = f.fit ? null : f.to; WM.fly = null; }
  } else if (WM.zoom) {
    const q = WM.zoom, c = wCam(), left = Math.log(q.z / c.z), z = Math.abs(left) < 0.004 ? q.z : c.z * Math.exp(left * (1 - Math.exp(-dt / 55)));
    WM.cam = wKeep({ z, x: q.ax - q.mx * z, y: q.ay - q.my * z });
    if (z === q.z) WM.zoom = null;
  } else if (WM.fling) {
    const f = WM.fling, c = wCam(), k = Math.exp(-dt / 260);
    WM.cam = wKeep({ z: c.z, x: c.x + f.vx * dt, y: c.y + f.vy * dt });
    f.vx *= k; f.vy *= k;
    if (Math.hypot(f.vx, f.vy) < 0.02) WM.fling = null;
  }
  return !!(WM.fly || WM.zoom || WM.fling);
}
const wPoint = e => { const b = $('wboard').getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
const wAt = p => { const c = wCam(); return [(p[0] - c.x) / c.z, (p[1] - c.y) / c.z]; };
function wDown(e) {
  if (e.button > 0) return;
  const cv = $('wboard'), p = wPoint(e);
  cv.setPointerCapture(e.pointerId);
  cv.focus({ preventScroll: true });
  const still = !WM.fling && !WM.zoom && !WM.fly;           // (a press that stops the moving map is no tap)
  if (WM.fly) WM.cam = { ...wCam() };
  WM.zoom = WM.fling = WM.fly = null;
  WM.ptrs.set(e.pointerId, p);
  clearTimeout(WM.held);
  if (WM.ptrs.size === 2) wPinch();                        // two fingers: pinch to zoom, and move
  else {
    WM.drag = { at: p, cam: { ...wCam() }, t: performance.now(), moved: !still, last: [], touch: e.pointerType === 'touch' };
    if (WM.drag.touch) WM.held = setTimeout(() => {          // held: what is here
      if (WM.drag && !WM.drag.moved) { WM.drag.moved = true; buzz(); wCard(wSpot(p)); }
    }, 480);
  }
}
function wPinch() {
  const [a, b] = [...WM.ptrs.values()];
  WM.drag = { pinch: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])), cam: { ...wCam() }, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
}
function wMove(e) {
  const p = wPoint(e);
  WM.hover = p;
  if (!WM.ptrs.has(e.pointerId)) { wHover(); return; }
  WM.ptrs.set(e.pointerId, p);
  const d = WM.drag;
  if (!d) return;
  if (d.pinch && WM.ptrs.size === 2) {
    const [a, b] = [...WM.ptrs.values()], z = Math.max(wLeast(), Math.min(W_ZMAX, d.cam.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / d.pinch));
    const mx = (d.mid[0] - d.cam.x) / d.cam.z, my = (d.mid[1] - d.cam.y) / d.cam.z, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    WM.cam = wKeep({ z, x: mid[0] - mx * z, y: mid[1] - my * z });
  } else if (d.at) {
    if (!d.moved && Math.hypot(p[0] - d.at[0], p[1] - d.at[1]) > (d.touch ? 9 : 4)) { d.moved = true; clearTimeout(WM.held); $('wboard').classList.add('grab'); }
    if (!d.moved) return;
    WM.cam = wKeep({ ...d.cam, x: d.cam.x + p[0] - d.at[0], y: d.cam.y + p[1] - d.at[1] });
    d.last.push([performance.now(), p]);
    while (d.last.length > 2 && d.last[d.last.length - 1][0] - d.last[0][0] > 90) d.last.shift();
  }
  wHover();
  drawWorld();
}
function wUp(e) {
  const d = WM.drag, p = wPoint(e), now = performance.now();
  WM.ptrs.delete(e.pointerId);
  clearTimeout(WM.held);
  $('wboard').classList.remove('grab');
  if (WM.ptrs.size === 1) {                               // a finger lifted off a pinch: the other goes on moving the map
    WM.drag = { at: [...WM.ptrs.values()][0], cam: { ...wCam() }, t: 0, moved: true, last: [], touch: true };
    return;
  }
  if (WM.ptrs.size) return;
  WM.drag = null;
  if (!d || !d.at || !ST.world.map) return;
  if (d.moved) {                                           // let go on the move: it glides on
    const a = d.last[0], b = d.last[d.last.length - 1];
    if (a && b && b[0] > a[0] && now - b[0] < 60 && !CALM.matches) {
      const vx = (b[1][0] - a[1][0]) / (b[0] - a[0]), vy = (b[1][1] - a[1][1]) / (b[0] - a[0]);
      if (Math.hypot(vx, vy) > 0.25) { WM.fling = { vx, vy }; WM.last = now; }
    }
    drawWorld();
    return;
  }
  if (now - d.t > 600) return;
  const tap = WM.tap;
  if (tap && now - tap.t < 320 && Math.hypot(tap.p[0] - p[0], tap.p[1] - p[1]) < 28) {      // the second of two: closer
    clearTimeout(tap.wait); WM.tap = null;
    wCard(null);
    wZoom(2.2, p);
    return;
  }
  const spot = wSpot(p);
  if (spot && spot.name) { WM.tap = { t: now, p }; wCard(spot); return; }        // a named place: how far it is
  if (WM.pick) { WM.tap = { t: now, p }; wCard(null); return; }                  // (a tap beside an open card closes it)
  WM.tap = { t: now, p, wait: spot ? setTimeout(() => wPingAt(spot.x, spot.y), 330) : 0 };      // else a ping, unless a second tap comes
}
const wPingAt = (x, y) => act('world_ping', { x, y }, true);
/** The keys, once the map was clicked: arrows, + and −, 0 the whole map, P the party, Esc closes the card. */
function wKey(e) {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const go = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (go) { const c = wCam(), n = e.shiftKey ? 260 : 90; WM.cam = { ...c }; wFlyTo(wKeep({ z: c.z, x: c.x + go[0] * n, y: c.y + go[1] * n })); }
  else if (e.key === '+' || e.key === '=') wZoom(1.4);
  else if (e.key === '-' || e.key === '_') wZoom(1 / 1.4);
  else if (e.key === '0') wFlyTo(null);
  else if (e.key === 'p' || e.key === 'P') wFind();
  else if (e.key === 'Escape' && WM.pick) wCard(null);
  else return;
  e.preventDefault(); e.stopPropagation();
}

// ---------------------------------------------------------------- places: what is under the pointer, and how far it is
/** The named places of the map, with where their picture and their name lie (map pixels). */
function wPlaces() {
  const m = ST.world.map, key = m.id + ':' + m.v;
  if (WM.places && WM.places.key === key) return WM.places.list;
  const g = $('wboard').getContext('2d'), list = [];
  for (const k of m.marks) {
    if (!k.name || k.kind === 'compass') continue;
    const s = +k.s || 1, look = !k.q && k.kind === 'art' ? (m.stamps || {})[k.art] : null;
    const [size, bold] = k.kind === 'art' ? wStampName(k) : [(W_NAME[k.kind] || 10) * s, k.kind === 'capital'];
    const half = k.q ? k.n[0] : look ? (look[2] || look[0]) * s / 2 : (W_R[k.kind] || 4) * s;
    const cy = k.y + (k.q ? k.n[1] : look && look[1] === 'b' ? -look[0] * s / 2 : 0);
    g.font = wFont(size, false, bold);
    list.push({ id: k.id, name: k.name, x: k.x, y: k.y, r: Math.max(half, 4), cy, x1: k.x + half + 2.5 + g.measureText(k.name).width, up: size * 0.6 });
  }
  WM.places = { key, list };
  return list;
}
/** What a point of the page is on the map: {x, y, name?} (null: off the map). */
function wSpot(p) {
  if (!ST || !ST.world.map) return null;
  const [x, y] = wAt(p), [w, h_] = wSize(), pad = 6 / wCam().z;
  if (x < 0 || y < 0 || x > w || y > h_) return null;
  let best = null;
  for (const k of wPlaces()) {
    const on = Math.hypot(x - k.x, y - k.cy) <= k.r + pad, by = x > k.x && x < k.x1 + pad && Math.abs(y - k.cy) < k.up + pad;
    const d = Math.hypot(x - k.x, y - k.cy) - (on ? 1000 : 0);
    if ((on || by) && (!best || d < best.d)) best = { d, k };
  }
  return best ? { x: best.k.x, y: best.k.y, cy: best.k.cy, r: best.k.r, name: best.k.name } : { x, y };
}
/** How far a point is from the party, in words ('' : the party is nowhere). */
function wFar(x, y) {
  const W = ST.world, p = W.party.pos;
  if (!p || !W.mpp) return '';
  const miles = Math.hypot(x - p[0], y - p[1]) * W.mpp;
  return miles < 0.05 ? S('The party is here') : S('{0} mi from the party', miles < 10 ? miles.toFixed(1) : Math.round(miles));
}
function wHover() {                                        // the mouse over the map: how far, in the corner; a place under it lit
  const spot = WM.hover && !WM.drag && !touch() ? wSpot(WM.hover) : null, over = spot && spot.name ? spot : null;
  $('whint').textContent = spot ? (over ? over.name + ' · ' : '') + wFar(spot.x, spot.y) : '';
  $('wboard').classList.toggle('over', !!over);
  if ((over && over.name) !== (WM.over && WM.over.name)) { WM.over = over; drawWorld(); }
}
/** The card of a place (or of any spot): its name, how far, how long the way takes, and a ping. null: closed. */
function wCard(spot) {
  WM.pick = spot;
  const el = $('wcard');
  el.classList.toggle('hide', !spot);
  if (spot) {
    const W = ST.world, p = W.party.pos, miles = p ? Math.hypot(spot.x - p[0], spot.y - p[1]) * W.mpp : 0;
    const days = p && W.pace_miles ? miles / W.pace_miles : 0;
    morphKids(el, [h('div', { class: 'row' }, h('b', { class: 'grow' }, spot.name || S('This spot')), btn('✕', () => wCard(null), 'sm ghost', S('Close'))),
      p ? h('div', { class: 'small', tip: S('In a straight line; the road may be longer.') }, wFar(spot.x, spot.y),
        days >= 0.05 ? h('span', { class: 'dim' }, ' · ' + (days < 0.95 ? S('about {0} of a day', Math.round(days * 100) + '%') : S('about {0}', wDays(Math.round(days * 10) / 10)))) : null) : null,
      h('div', { class: 'row' }, btn('📍 ' + S('Ping'), () => { wPingAt(spot.x, spot.y); wCard(null); }, 'sm primary', S('Show this place to everyone')))]);
  }
  drawWorld();
}

/** A ping down the live stream ("wping {x, y, who}"): rings rippling out on the map, for a moment. */
function wping(msg) {
  let p;
  try { p = JSON.parse(msg.slice(6)); } catch { return; }
  p.at = performance.now() / 1000;
  WM.pings.push(p);
  if (WM.pings.length > 12) WM.pings.shift();
  if (p.uid !== ST?.me?.id) buzz();
  drawWorld();
}
/** Draw the map in the next frame (once, however often it is asked for). */
function drawWorld() { if (!WM.raf) WM.raf = requestAnimationFrame(wFrame); }
function wFrame() {
  WM.raf = 0;
  if (!ST || !WM.built || mapMode() !== 'world') { WM.last = 0; return; }
  const now = performance.now();
  WM.pings = WM.pings.filter(p => now / 1000 - p.at < W_PING_LIFE);
  WM.moving = ST.world.map ? wStep(now) : false;
  wPaint();
  if (WM.pings.length || WM.glide || WM.moving) drawWorld(); else WM.last = 0;
}

// ---------------------------------------------------------------- drawing
function wFont(size, italic, bold, face) { return `${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}${size.toFixed(2)}px ${face || W_SERIF}`; }
/** A mark's name is written big enough to read at the zoom its layer is made for (up to about twice its size on the
 *  map): W_DRAW, set by wDrawPart - the layer's pixels to a map pixel, and that zoom; a small mark's own scale counts. */
let W_DRAW = { scale: 1, z: 1 };
function wRead(g, size) {
  const t = g.getTransform(), own = Math.hypot(t.a, t.b) / W_DRAW.scale || 1;
  return Math.max(size, Math.min(size * 2.2, 11 / (W_DRAW.z * own)));
}
function wName(g, text, x, y, size, opts = {}) {      // a mark's name: on a plaque when the map wants (art.py name_text)
  size = wRead(g, size);
  if (!(ST.world.map || {}).plaques) return wText(g, text, x, y, size, opts);
  g.font = wFont(size, false, opts.bold);
  if ('letterSpacing' in g) g.letterSpacing = ((opts.spacing || 0) * size * 0.55).toFixed(2) + 'px';
  const x0 = x + size * 0.6, tw = g.measureText(text).width;
  wPlaque(g, x0, y - size * 0.72, tw, size * 0.72);
  wText(g, text, x0, y, size, Object.assign({}, opts, { noHalo: true, haloRGB: W_PAPER, color: opts.color || W_PAL.ribbon[2] }));
}
function wText(g, text, x, y, size, opts = {}) {
  g.font = wFont(size, opts.italic, opts.bold, opts.face);
  g.textAlign = opts.align || 'left';
  g.textBaseline = 'alphabetic';
  if ('letterSpacing' in g) g.letterSpacing = ((opts.spacing || 0) * size * 0.55).toFixed(2) + 'px';
  g.lineJoin = 'round';
  let color = opts.color || W_INK, haloRGB = opts.haloRGB || W_PAPER, haloA = opts.haloA ?? 0.78;
  if (wPainted() && !opts.haloRGB && (color === W_INK || color === 'rgba(58,40,26,.6)')) {   // pale names, dark halo (art.py)
    color = color === W_INK ? 'rgb(244,236,216)' : 'rgba(244,236,216,.6)'; haloRGB = 'rgba(26,20,14,'; haloA = Math.min(haloA, 0.69);
  }
  g.lineWidth = opts.halo || 2.4;
  g.strokeStyle = haloRGB + haloA + ')';
  if (!opts.noHalo) g.strokeText(text, x, y);
  g.fillStyle = color;
  g.fillText(text, x, y);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
}
function wRand(v, i) { const x = Math.sin(v * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); }
function wCircle(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
let W_NAMES = 'with';                                  // marks drawn with their names, 'without' them, or 'only' the names
function wMarks(g, marks) {                            // marks back to front, then all their names over them (art.py paint_marks)
  try {
    W_NAMES = 'without'; for (const m of marks) wMark(g, m);
    W_NAMES = 'only'; for (const m of marks) wMark(g, m);
  } finally { W_NAMES = 'with'; }
}
function wMark(g, m) {                                 // a mark and its name, s times their size (drawn: sharp at any zoom)
  const { kind, x, y } = m, s = +m.s || 1;
  if (W_NAMES === 'only' && (W_TERRAIN.has(kind) || kind === 'compass')) return;
  if (m.q) return wSprite(g, m);
  if (W_TERRAIN.has(kind)) return wTerrain(g, m);
  if (kind === 'compass') return wCompass(g, x, y, 24 * s);
  if (kind === 'art') return wStamp(g, m);
  if (wPainted() && m.pa) {                              // a painted town, castle or ruin (art.py paint_mark)
    if (W_NAMES !== 'only') wStamp(g, { kind: 'art', art: m.pa, x, y, s: m.ps, r: 0 });
    const img = W_STAMPS[m.pa], look = (ST.world.map.stamps || {})[m.pa];
    if (m.name && W_NAMES !== 'without' && look) {
      const h = look[0] * m.ps, w = img && img.naturalHeight ? h * img.naturalWidth / img.naturalHeight : h, size = (W_NAME[kind] || 10) * s;
      wName(g, m.name, x + w / 2 + 2.5, y - h / 2 + size * 0.34, size, { bold: kind === 'capital', spacing: kind === 'capital' || kind === 'city' ? 0.04 : 0 });
    }
    return;
  }
  if (s !== 1) { g.save(); g.translate(x, y); g.scale(s, s); g.translate(-x, -y); }
  wSettlement(g, m);
  if (s !== 1) g.restore();
}
/** A stamp off the map's sheet (its "q": which picture, how wide and high, turned, how far below its point its middle is). */
function wSprite(g, m) {
  const [i, wide, high, turn, down] = m.q, sh = WM.sheet;
  if (W_NAMES !== 'only' && sh && sh.r[i]) {
    const [sx, sy, sw, sh_] = sh.r[i], k = sh.img.naturalWidth / sh.w;       // (a slow line gets a smaller sheet)
    if (turn) { g.save(); g.translate(m.x, m.y); g.rotate(turn * Math.PI / 180); g.drawImage(sh.img, sx * k, sy * k, sw * k, sh_ * k, -wide / 2, down - high / 2, wide, high); g.restore(); }
    else g.drawImage(sh.img, sx * k, sy * k, sw * k, sh_ * k, m.x - wide / 2, m.y + down - high / 2, wide, high);
  }
  if (m.name && W_NAMES !== 'without') {
    const art = m.kind === 'art', big = m.kind === 'capital' || m.kind === 'city';
    const [size, bold] = art ? wStampName(m) : [(W_NAME[m.kind] || 10) * (+m.s || 1), m.kind === 'capital'];
    wName(g, m.name, m.x + m.n[0] + 2.5, m.y + m.n[1] + size * 0.34, size, { bold, spacing: art ? (bold ? 0.03 : 0) : big ? 0.04 : 0 });
  }
}
function wPainted() { const look = (ST.world.map || {}).look; return look === 'painted' || look === 'teal' || look === 'antique'; }   // in colour (render.COLOUR_LOOKS)
const W_SHADOW = 0.5;
const W_INK_TINTS = {   // the painted look: an ink stamp's paper by its family (art.py INK_TINTS)
  tree: '112,146,76', wood: '98,134,70', bush: '112,146,76', pine: '78,116,74', palm: '118,152,82',
  deadtree: '150,132,102', cactus: '112,150,92', swamp: '112,126,82', grass: '138,146,78',
  mountain: '186,170,138', range: '186,170,138', cliffs: '176,160,128', volcano: '150,118,100',
  hills: '160,156,98', dunes: '224,202,150', fields: '204,182,108',
  village: '222,200,160', town: '222,200,160', city: '222,200,160', farmstead: '222,200,160',
  castle: '206,198,182', tower: '206,198,182', watchtower: '206,198,182', lighthouse: '230,222,206',
  temple: '218,206,184', ruins: '190,182,166', stones: '180,176,166', obelisk: '190,184,170',
  serpent: '104,140,132', whale: '126,146,156', kraken: '156,108,112', searocks: '150,146,136',
  massif: '186,170,138', mesa: '176,160,128', crag: '176,160,128', boulders: '170,164,150', downs: '160,156,98',
  forest: '98,134,70', copse: '104,140,72', greattree: '112,146,76', burg: '222,200,160', port: '222,200,160',
  huts: '214,190,140', keep: '206,198,182', spire: '206,198,182', pillars: '190,182,166', shrine: '218,206,184',
  barrow: '150,150,100', cairn: '180,176,166', dungeon: '180,176,166', pebbles: '180,176,166', islet: '214,196,150',
  reef: '150,146,136', wreck: '170,150,120',
};
const W_INK_PALE = new Set(['waves', 'whirlpool']);
const W_SIZED = {};                                    // a picture scaled down to about px tall, smoothly, once (key -> size -> canvas)
const W_MIPS = {};                                     // a picture halved step by step, once (key -> [canvas, ...])
function wSized(src, key, px) {
  const sh = src.naturalHeight || src.height;
  px = Math.max(4, Math.ceil(px / 4) * 4);              // (a size every 4 px: zooming doesn't make new ones all the time)
  if (px >= sh * 0.8) return src;
  const sizes = W_SIZED[key] || (W_SIZED[key] = {});
  if (sizes[px]) return sizes[px];
  let mips = W_MIPS[key];
  if (!mips) {                                           // halved step by step: fine lines stay whole
    mips = W_MIPS[key] = [src];
    for (let cur = src; (cur.naturalHeight || cur.height) >= 16;) {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round((cur.naturalWidth || cur.width) / 2)); c.height = Math.max(1, Math.round((cur.naturalHeight || cur.height) / 2));
      const cg = c.getContext('2d'); cg.imageSmoothingQuality = 'high'; cg.drawImage(cur, 0, 0, c.width, c.height);
      mips.push(c); cur = c;
    }
  }
  const from = mips.filter(c => (c.naturalHeight || c.height) >= px).pop() || src;   // the smallest still at least px tall
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round((from.naturalWidth || from.width) * px / (from.naturalHeight || from.height))); out.height = px;
  const og = out.getContext('2d'); og.imageSmoothingQuality = 'high'; og.drawImage(from, 0, 0, out.width, out.height);
  return (sizes[px] = out);
}
const W_SHADOWS = {};                                  // a stamp's soft shadow, blurred once: {cv, mx, my} (margins as shares)
function wShadow(img, key) {
  if (W_SHADOWS[key]) return W_SHADOWS[key];
  const nw = img.naturalWidth, nh = img.naturalHeight, blur = Math.max(1.5, nh * 0.035), mg = Math.ceil(blur * 3);
  const cv = document.createElement('canvas');
  cv.width = nw + 2 * mg; cv.height = nh + 2 * mg;
  const g = cv.getContext('2d');                       // (the picture drawn off the canvas: only its shadow lands on it)
  g.shadowColor = `rgba(0,0,0,${W_SHADOW})`; g.shadowBlur = blur * 2; g.shadowOffsetX = cv.width * 2;
  g.drawImage(img, mg - cv.width * 2, mg);
  return (W_SHADOWS[key] = { cv, mx: mg / nw, my: mg / nh });
}
const W_STAMPS = {};                                   // a stamp's picture by its key, loaded once (kept by the browser)
function wStamp(g, m) {                                // a picture from a pack: h × s tall, standing on its point or around it
  const look = (ST.world.map.stamps || {})[m.art];
  if (!look) return;
  if (look.length > 3) return wInkStamp(g, m, look);
  let img = W_STAMPS[m.art];
  if (!img) {
    img = W_STAMPS[m.art] = new Image();
    img.onload = () => {                                   // the layer drawn again with it (once for a batch of pictures)
      clearTimeout(WM.stampWait);
      WM.stampWait = setTimeout(() => { WM.layerVer = (WM.layerVer || 0) + 1; drawWorld(); }, 60);
    };
    img.src = `/worldart/${m.art}?k=${encodeURIComponent(KEY)}`;
  }
  if (!img.complete || !img.naturalHeight) return;
  const h = look[0] * (+m.s || 1), w = h * img.naturalWidth / img.naturalHeight, turn = +m.r || 0;
  const top = look[1] === 'b' ? m.y - h : m.y - h / 2;
  if (W_NAMES !== 'only') {
  g.imageSmoothingQuality = 'high';
  if (turn) { g.save(); g.translate(m.x, m.y); g.rotate(turn * Math.PI / 180); g.translate(-m.x, -m.y); }
  const t = g.getTransform(), px = h * Math.hypot(t.a, t.b);   // (its height on the canvas: a picture made that size, once)
  if (wPainted()) {                                      // a soft shadow down and to the right (art.py paint_stamp)
    const sh = wShadow(img, m.art), off = 0.4 + h * (h > 15 ? 0.09 : 0.05);
    g.drawImage(wSized(sh.cv, 's' + m.art, px * (1 + 2 * sh.my)), m.x - w / 2 - w * sh.mx + off * 0.7, top - h * sh.my + off,
      w * (1 + 2 * sh.mx), h * (1 + 2 * sh.my));
  }
  if ((ST.world.map || {}).look === 'antique' && 'filter' in g) g.filter = 'sepia(0.55) saturate(0.85)';   // (art.py grade)
  g.drawImage(wSized(img, m.art, px), m.x - w / 2, top, w, h);
  if ('filter' in g) g.filter = 'none';
  if (turn) g.restore();
  }
  if (m.name && W_NAMES !== 'without') {
    const [size, bold] = wStampName(m), half = turn ? Math.max(w, h) / 2 : w / 2;
    wName(g, m.name, m.x + half + 2.5, top + h / 2 + size * 0.34, size, { bold, spacing: bold ? 0.03 : 0 });
  }
}
const W_STAMP_NAME = [['city', 13.5, true], ['castle', 12, true], ['palace', 12, true], ['harbour', 11.5, false], ['town', 11.5, false],
  ['village', 9.5, false], ['hamlet', 9.5, false]];      // a stamp's name by what it shows (art.py STAMP_NAME)
function wStampName(m) {
  const hit = W_STAMP_NAME.find(([k]) => (m.art || '').includes(k)) || [null, W_NAME.town, false];
  return [hit[1] * Math.sqrt(+m.s || 1), hit[2]];
}
const W_SHAPES = {};                                   // an ink stamp's paper and ink as Path2D, made once
function wInkStamp(g, m, look) {                       // [h, anchor, w, paper, ink]: two fills, turned and sized
  let sh = W_SHAPES[m.art];
  if (!sh) sh = W_SHAPES[m.art] = [new Path2D(look[3] || ''), new Path2D(look[4] || ''), (look[5] || []).map(([rgb, d]) => [rgb.split(',').map(Number), new Path2D(d)])];
  const s = +m.s || 1, turn = +m.r || 0;
  if (W_NAMES !== 'only') {
  g.save(); g.translate(m.x, m.y);
  if (turn) g.rotate(turn * Math.PI / 180);
  g.scale(s, s);
  const painted = wPainted(), fam = m.art.replace(/[\d_]+$/, '').slice(4);
  if (painted) {                                         // its shadow, and its paper coloured as what it is (art.py)
    const off = 0.3 + look[0] * 0.05;
    g.translate(off * 0.7, off); g.fillStyle = 'rgba(0,0,0,.27)'; g.fill(sh[0], 'evenodd'); g.translate(-off * 0.7, -off);
  }
  const tint = painted && W_INK_TINTS[fam];
  if ((ST.world.map || {}).look === 'antique' && 'filter' in g) g.filter = 'sepia(0.55) saturate(0.85)';   // (art.py grade)
  g.fillStyle = tint ? `rgb(${tint})` : W_PAL.stamp[0]; g.fill(sh[0], 'evenodd');
  for (const [c, path] of sh[2]) {                       // its colours (the city set's roofs): greys on the ink look (art.py stamp_fills)
    const v = Math.round(c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11);
    g.fillStyle = wInked() ? `rgb(${v},${v},${v})` : `rgb(${c[0]},${c[1]},${c[2]})`; g.fill(path, 'evenodd');
  }
  if ('filter' in g) g.filter = 'none';
  g.fillStyle = painted && W_INK_PALE.has(fam) ? 'rgba(214,228,224,.86)' : W_PAL.stamp[1]; g.fill(sh[1], 'evenodd');
  g.restore();
  }
  if (m.name && W_NAMES !== 'without') {
    const [size, bold] = wStampName(m), h = look[0] * s, w = look[2] * s, half = turn ? Math.max(w, h) / 2 : w / 2;
    const cy = look[1] === 'b' ? m.y - h / 2 : m.y;
    wName(g, m.name, m.x + half + 2.5, cy + size * 0.34, size, { bold, spacing: bold ? 0.03 : 0 });
  }
}
function wSettlement(g, m) {
  const { kind, x, y } = m;
  g.lineWidth = 1.3; g.strokeStyle = W_INK; g.setLineDash([]);
  if (W_NAMES === 'only') { /* the name alone */ } else if (kind === 'capital') {
    wCircle(g, x, y, 7.5); g.fillStyle = W_PAPER + '1)'; g.fill(); g.stroke();
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 2.6 : 6.2; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fillStyle = W_INK; g.fill();
  } else if (kind === 'city') {
    g.lineWidth = 1.4; wCircle(g, x, y, 5.5); g.fillStyle = W_PAPER + '1)'; g.fill(); g.stroke();
    wCircle(g, x, y, 2.9); g.fillStyle = W_INK; g.fill();
  } else if (kind === 'town') {
    wCircle(g, x, y, 3.6); g.fillStyle = W_INK; g.fill(); g.lineWidth = 1; g.strokeStyle = W_PAPER + '1)'; g.stroke();
  } else if (kind === 'village') {
    g.lineWidth = 1.2; wCircle(g, x, y, 2.6); g.fillStyle = W_PAPER + '1)'; g.fill(); g.stroke();
  } else if (kind === 'fort') {
    g.beginPath(); g.moveTo(x - 4.5, y + 4); g.lineTo(x - 4.5, y - 4.5);
    const tops = [-4.5, -2.8, -4.5, -2.8, -4.5];
    tops.forEach((t, i) => { g.lineTo(x - 4.5 + i * 2.25, y + t); g.lineTo(i < 4 ? x - 4.5 + (i + 1) * 2.25 : x + 4.5, y + t); });
    g.lineTo(x + 4.5, y + 4); g.closePath();
    g.fillStyle = W_INK; g.fill(); g.lineWidth = 0.8; g.strokeStyle = W_PAPER + '1)'; g.stroke();
    g.fillStyle = W_PAPER + '1)'; g.fillRect(x - 1.1, y + 0.6, 2.2, 3.4);
  } else if (kind === 'ruin') {
    g.setLineDash([2.2 * 1.3, 1.6 * 1.3]); wCircle(g, x, y, 4); g.stroke(); g.setLineDash([]);
    g.lineWidth = 1.1; g.beginPath(); g.moveTo(x - 1.6, y - 1.6); g.lineTo(x + 1.6, y + 1.6); g.moveTo(x - 1.6, y + 1.6); g.lineTo(x + 1.6, y - 1.6); g.stroke();
  } else if (kind === 'poi') {
    g.strokeStyle = W_RED; g.lineWidth = 1.8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 3.4, y - 3.4); g.lineTo(x + 3.4, y + 3.4); g.moveTo(x - 3.4, y + 3.4); g.lineTo(x + 3.4, y - 3.4); g.stroke();
    g.lineCap = 'butt';
  }
  if (m.name && W_NAMES !== 'without') {
    const r = W_R[kind] || 4, size = W_NAME[kind] || 10;
    wName(g, m.name, x + r + 2.5, y + size * 0.34, size, { bold: kind === 'capital', spacing: kind === 'capital' || kind === 'city' ? 0.04 : 0,
      color: kind === 'poi' ? W_RED : W_INK });
  }
}
function wCompass(g, x, y, r) {
  g.setLineDash([]);
  if (wPainted()) {                                      // rhumb lines right across the sea (art.py paint_compass)
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      g.strokeStyle = `rgba(232,222,196,${i % 4 ? 0.15 : 0.27})`; g.lineWidth = i % 4 ? 0.5 : 0.7;
      wLine(g, [[x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8], [x + Math.cos(a) * 4000, y + Math.sin(a) * 4000]]);
    }
  }
  g.strokeStyle = W_INK;
  g.lineWidth = 0.9; wCircle(g, x, y, r * 0.72); g.stroke();
  g.lineWidth = 0.5; wCircle(g, x, y, r * 0.64); g.stroke();
  g.beginPath();
  for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16; g.moveTo(x + Math.cos(a) * r * 0.64, y + Math.sin(a) * r * 0.64); g.lineTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72); }
  g.stroke();
  g.lineWidth = 0.7; g.lineJoin = 'miter';
  for (let i = 0; i < 8; i++) {
    const len = i < 4 ? r : r * 0.62, wd = i < 4 ? r * 0.16 : r * 0.12;
    const a = -Math.PI / 2 + (i % 4) * Math.PI / 2 + (i >= 4 ? Math.PI / 4 : 0);
    const tip = [x + Math.cos(a) * len, y + Math.sin(a) * len];
    const left = [x + Math.cos(a - Math.PI / 2) * wd, y + Math.sin(a - Math.PI / 2) * wd], right = [x + Math.cos(a + Math.PI / 2) * wd, y + Math.sin(a + Math.PI / 2) * wd];
    g.beginPath(); g.moveTo(x, y); g.lineTo(...left); g.lineTo(...tip); g.closePath(); g.fillStyle = W_PAPER + '1)'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x, y); g.lineTo(...tip); g.lineTo(...right); g.closePath(); g.fillStyle = W_INK; g.fill(); g.stroke();
  }
  wText(g, 'N', x, y - r * 1.06, r * 0.42, { align: 'center', bold: true, halo: r * 0.08 });
}
function wTerrain(g, m) {
  if (wPainted() && m.pa) return wStamp(g, { kind: 'art', art: m.pa, x: m.x, y: m.y, s: m.ps, r: 0 });   // its painted picture (art.py)
  if (wInked() && m.ia) return wStamp(g, { kind: 'art', art: m.ia, x: m.x, y: m.y, s: m.is, r: 0 });    // the ink look: its ink stamp
  const { x, y, kind } = m, s = +m.s || 1, v = +m.v || 0;
  g.strokeStyle = W_INK; g.lineWidth = 1; g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash([]);
  const shade = 'rgba(58,40,26,.27)';
  if (kind === 'mountain') {
    const w = (13 + wRand(v, 1) * 6) * s, hh = (11 + wRand(v, 2) * 6) * s, px = x + (wRand(v, 3) - 0.5) * w * 0.3;
    g.beginPath(); g.moveTo(x - w / 2, y);
    if (wRand(v, 4) > 0.45) { g.lineTo(x - w * 0.28, y - hh * 0.45); g.lineTo(x - w * 0.2, y - hh * 0.38); }
    g.lineTo(px, y - hh); g.lineTo(px + w * 0.12, y - hh * 0.82); g.lineTo(px + w * 0.18, y - hh * 0.86); g.lineTo(x + w / 2, y);
    g.fillStyle = W_PAPER + '1)'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(px, y - hh); g.lineTo(px + w * 0.12, y - hh * 0.82); g.lineTo(px + w * 0.18, y - hh * 0.86); g.lineTo(x + w / 2, y);
    g.lineTo(px + w * 0.05, y); g.closePath(); g.fillStyle = shade; g.fill();
    g.lineWidth = 0.8; g.beginPath(); g.moveTo(px, y - hh); g.quadraticCurveTo(px + w * 0.02, y - hh * 0.45, px + w * 0.05, y); g.stroke();
    for (let i = 1; i < 4; i++) {
      const t = i / 4.5, ax = px + w * 0.05 + (x + w / 2 - px - w * 0.05) * t * 0.85, ay = y - hh * (1 - t) * 0.72;
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + w * 0.02, Math.min(y, ay + hh * 0.28)); g.stroke();
    }
  } else if (kind === 'hills') {
    const w = (12 + wRand(v, 1) * 6) * s, hh = (5 + wRand(v, 2) * 3) * s;
    g.beginPath(); g.moveTo(x - w / 2, y); g.bezierCurveTo(x - w * 0.3, y - hh * 1.3, x + w * 0.3, y - hh * 1.3, x + w / 2, y);
    g.fillStyle = W_PAPER + '1)'; g.fill(); g.stroke();
    g.lineWidth = 0.7; g.beginPath();
    g.moveTo(x + w * 0.12, y - hh * 0.55); g.lineTo(x + w * 0.24, y - hh * 0.2); g.moveTo(x + w * 0.24, y - hh * 0.62); g.lineTo(x + w * 0.34, y - hh * 0.3);
    g.stroke();
  } else if (kind === 'forest') {
    const r = (3.2 + wRand(v, 1) * 1.6) * s;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - r * 0.9); g.stroke();
    g.beginPath();
    for (let i = 0; i <= 7; i++) { const a = Math.PI * 2 * i / 7, rr = r * (0.88 + 0.14 * wRand(v, 10 + i % 7)); g.lineTo(x + Math.cos(a) * rr, y - r * 1.6 + Math.sin(a) * rr); }
    g.fillStyle = 'rgb(206,200,158)'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x, y - r * 1.6); g.arc(x, y - r * 1.6, r, Math.PI / 6, Math.PI / 6 + Math.PI * 150 / 180); g.closePath(); g.fillStyle = shade; g.fill();
  }
}
function wLinePath(g, pts) {                         // straight to each midpoint, curving round the corners
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  if (pts.length === 2) { g.lineTo(pts[1][0], pts[1][1]); return; }
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  }
  g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
}
function wDrawnLine(g, line) {
  wLinePath(g, line.pts);
  g.lineJoin = 'round';
  const looks = wPainted() ? W_LINES_PAINTED : wInked() ? W_LINES_INK : W_LINES;
  if (wPainted() && line.style === 'river') {            // widening from its source to its mouth
    const pts = wSmoothPts(line.pts), n = pts.length - 1, layers = looks.river;
    g.lineCap = 'round';
    for (const [color, width] of layers.slice(0, -1)) {
      g.strokeStyle = color;
      for (let i = 0; i < n; i++) {
        g.lineWidth = width * (W_TAPER[0] + (W_TAPER[1] - W_TAPER[0]) * i / n);
        g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i + 1][0], pts[i + 1][1]); g.stroke();
      }
    }
    const [color, width] = layers[layers.length - 1];
    wLinePath(g, line.pts); g.strokeStyle = color; g.lineWidth = width; g.stroke();
    return;
  }
  for (const [color, width, dashes] of looks[line.style] || looks.road) {
    g.strokeStyle = color; g.lineWidth = width; g.lineCap = dashes && dashes[0] >= W_DOT ? 'butt' : 'round';
    g.setLineDash(dashes ? dashes.map(d => d * width) : []);
    g.stroke();
  }
  g.setLineDash([]);
}
function wCaps(t) { return /[ıİşŞğĞçÇöÖüÜ]/.test(t) ? t.toLocaleUpperCase('tr') : t.toUpperCase(); }   // (art.py caps)
function wLabel(g, lab) {
  const size = W_LABEL[lab.size] || 16, style = lab.style;
  g.save(); g.translate(lab.x, lab.y); g.rotate((+lab.angle || 0) * Math.PI / 180); g.scale(+lab.s || 1, +lab.s || 1);
  const pale = style === 'sea' && wPainted();           // the painted look's sea names: pale on the dark water
  if (style === 'banner' || style === 'plaque') {       // dark letters on a ribbon or a tag (art.py paint_ribbon, paint_plaque)
    const fs = size * 0.8, text = wCaps(lab.text);
    g.font = wFont(fs, false, true);
    if ('letterSpacing' in g) g.letterSpacing = (0.12 * fs * 0.55).toFixed(2) + 'px';
    const tw = g.measureText(text).width;
    (style === 'banner' ? wRibbon : wPlaque)(g, -tw / 2, size * 0.35 - fs * 0.72, tw, fs * 0.72);
    wText(g, text, 0, size * 0.35, fs, { align: 'center', bold: true, spacing: 0.12, color: W_PAL.ribbon[2], noHalo: true, haloRGB: W_PAPER });
    g.restore();
    return;
  }
  if (style === 'title') {                               // the map's name with flourishes either side (art.py paint_flourish)
    const fs = size * 1.5, text = wCaps(lab.text);
    g.font = wFont(fs, false, true, W_TITLING);
    if ('letterSpacing' in g) g.letterSpacing = (0.18 * fs * 0.55).toFixed(2) + 'px';
    const tw = g.measureText(text).width, h = fs * 0.72, cy = size * 0.35 - h / 2;
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? -tw / 2 - h * 0.35 : tw / 2 + h * 0.35, x1 = x0 + side * h * 2.6;
      const pair = wPainted() ? ['rgb(26,20,14)', 'rgb(244,236,216)'] : [W_PAPER + '1)', W_INK];   // (as the letters)
      for (const [color, width] of [[pair[0], h * 0.12], [pair[1], 0]]) {
        g.fillStyle = color; g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(x0, cy - h * 0.035); g.lineTo(x1, cy); g.lineTo(x0, cy + h * 0.035); g.closePath();
        g.moveTo(x0 + side * h * 0.9, cy - h * 0.16); g.lineTo(x0 + side * h * 1.12, cy); g.lineTo(x0 + side * h * 0.9, cy + h * 0.16);
        g.lineTo(x0 + side * h * 0.68, cy); g.closePath();
        g.moveTo(x1 + side * h * 0.18 + h * 0.06, cy); g.arc(x1 + side * h * 0.18, cy, h * 0.06, 0, Math.PI * 2);
        if (width) g.stroke(); g.fill();
      }
    }
    wText(g, text, 0, size * 0.35, fs, { align: 'center', bold: true, spacing: 0.18, face: W_TITLING, color: W_INK, halo: Math.max(2, size * 0.22),
      haloA: 0.82 });
    g.restore();
    return;
  }
  const text = style === 'sea' ? lab.text : wCaps(lab.text), opts = {
    align: 'center', italic: style === 'sea', bold: style === 'region', spacing: style === 'sea' ? 0.14 : style === 'region' ? 0.32 : 0.1,
    face: style === 'region' ? W_TITLING : null,
    color: pale ? 'rgb(230,238,234)' : style === 'sea' ? W_SEA_INK : style === 'region' ? (wPainted() ? 'rgba(58,40,26,.6)' : W_PAL.region) : W_INK,
    halo: Math.max(2, size * (pale ? 0.18 : 0.16)), haloA: style === 'sea' ? 0.6 : 0.75, haloRGB: pale ? 'rgba(14,28,38,' : null };
  if (+lab.bend) wBent(g, text, size * 0.35, size, opts, +lab.bend);
  else wText(g, text, 0, size * 0.35, size, opts);
  g.restore();
}
function wBarMiles(mpp, w) {                           // a round number of miles, about a sixth of the map (art.py bar_miles)
  const want = mpp * w / 6, k = Math.pow(10, Math.floor(Math.log10(want)));
  return Math.max(...[1, 2, 5, 10].map(n => n * k).filter(v => v <= want));
}
function wScaleBar(g, mpp, w, h) {                     // a bar of miles in the bottom left corner (art.py paint_scale_bar)
  if (!mpp) return;
  const miles = wBarMiles(mpp, w), len = miles / mpp, x = 34, y = h - 30, bh = 3.4;
  const dark = wPainted() ? 'rgb(30,24,18)' : W_INK, light = wPainted() ? 'rgb(240,232,212)' : W_PAPER + '1)';
  g.setLineDash([]); g.lineWidth = 0.7; g.strokeStyle = dark;
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? light : dark; g.fillRect(x + len * i / 4, y, len / 4, bh); g.strokeRect(x + len * i / 4, y, len / 4, bh); }
  wText(g, '0', x, y + bh + 8.5, 7.5, { align: 'center', bold: true, halo: 2 });
  wText(g, S('{0} mi', miles), x + len, y + bh + 8.5, 7.5, { align: 'center', bold: true, halo: 2 });
}
function wGrid(g, grid, w, h) {                       // a faint grid over the map: hexes or squares (art.py paint_grid)
  if (!grid) return;
  const px = +grid.px;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  g.strokeStyle = wPainted() ? 'rgba(250,244,226,.24)' : 'rgba(58,40,26,.22)'; g.lineWidth = 0.6; g.setLineDash([]);
  if (wInked()) { g.strokeStyle = 'rgba(96,96,96,.47)'; g.lineWidth = 0.7; g.lineCap = 'butt'; g.setLineDash([3.5, 2.8]); }   // grey dashes (art.py)
  g.beginPath();
  if (grid.kind === 'square') {
    for (let x = px; x <= w; x += px) { g.moveTo(x, 0); g.lineTo(x, h); }
    for (let y = px; y <= h; y += px) { g.moveTo(0, y); g.lineTo(w, y); }
  } else {
    const r = px / Math.sqrt(3);
    for (let row = 0; row < h / (1.5 * r) + 2; row++) {
      const cy = row * 1.5 * r, off = (row % 2) * px / 2;
      for (let c = -1; c < w / px + 2; c++) {
        const cx = c * px + off;
        [90, 150, 210, 270].forEach((a, i) => {
          const x = cx + Math.cos(a * Math.PI / 180) * r, y = cy + Math.sin(a * Math.PI / 180) * r;
          if (i) g.lineTo(x, y); else g.moveTo(x, y);
        });
      }
    }
  }
  g.stroke(); g.restore();
}
function wPlaque(g, rx, ry, rw, rh) {                // a parchment tag behind letters in the box (art.py paint_plaque)
  const px = rh * 0.9, py = rh * 0.55, x0 = rx - px, y0 = ry - py, w = rw + 2 * px, h = rh + 2 * py, c = h * 0.22;
  const cut = (x, y, ww, hh, k) => { g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + ww - k, y); g.lineTo(x + ww, y + k); g.lineTo(x + ww, y + hh - k);
    g.lineTo(x + ww - k, y + hh); g.lineTo(x + k, y + hh); g.lineTo(x, y + hh - k); g.lineTo(x, y + k); g.closePath(); };
  cut(x0 + h * 0.06, y0 + h * 0.09, w, h, c); g.fillStyle = 'rgba(0,0,0,.27)'; g.fill();
  cut(x0, y0, w, h, c);
  const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, W_PAL.tag[0]); gr.addColorStop(1, W_PAL.tag[1]);
  g.fillStyle = gr; g.fill(); g.lineJoin = 'round'; g.lineWidth = h * 0.07; g.strokeStyle = W_PAL.ribbon[2]; g.stroke();
  const k = h * 0.12; cut(x0 + k, y0 + k, w - 2 * k, h - 2 * k, c * 0.7); g.lineWidth = h * 0.03; g.strokeStyle = W_PAL.tag[2]; g.stroke();
}
function wRibbon(g, rx, ry, rw, rh) {                // a ribbon banner behind letters in the box (rx, ry, rw, rh)
  const h = rh * 1.7, pad = h * 0.7, x0 = rx - pad, x1 = rx + rw + pad, cy = ry + rh / 2, bow = h * 0.12;
  g.lineJoin = 'round'; g.strokeStyle = W_PAL.ribbon[2]; g.lineWidth = h * 0.05;
  for (const side of [-1, 1]) {                         // the folded ends, behind and below the band
    const xe = side < 0 ? x0 : x1;
    g.beginPath(); g.moveTo(xe - side * h * 0.1, cy - h * 0.2); g.lineTo(xe + side * h * 0.95, cy + h * 0.05);
    g.lineTo(xe + side * h * 0.65, cy + h * 0.55); g.lineTo(xe + side * h * 0.95, cy + h * 1.05); g.lineTo(xe - side * h * 0.1, cy + h * 0.8);
    g.closePath(); g.fillStyle = W_PAL.ribbon[1]; g.fill(); g.stroke();
  }
  g.beginPath(); g.moveTo(x0, cy - h / 2); g.quadraticCurveTo((x0 + x1) / 2, cy - h / 2 - bow * 2, x1, cy - h / 2);
  g.lineTo(x1, cy + h / 2); g.quadraticCurveTo((x0 + x1) / 2, cy + h / 2 - bow * 2, x0, cy + h / 2); g.closePath();
  const gr = g.createLinearGradient(0, cy - h / 2, 0, cy + h / 2); gr.addColorStop(0, W_PAL.ribbon[0]); gr.addColorStop(1, W_PAL.ribbon[1]);
  g.fillStyle = gr; g.fill(); g.stroke();
  g.strokeStyle = W_PAL.ribbon[1]; g.lineWidth = h * 0.03;
  for (const k of [-1, 1]) {
    g.beginPath(); g.moveTo(x0 + h * 0.15, cy + k * h * 0.36); g.quadraticCurveTo((x0 + x1) / 2, cy + k * h * 0.36 - bow * 2, x1 - h * 0.15, cy + k * h * 0.36); g.stroke();
  }
}
function wBent(g, text, y0, size, opts, bend) {     // a name bowed along an arc of `bend` degrees, letter by letter (art.py bend_path)
  g.font = wFont(size, opts.italic, opts.bold, opts.face);
  if ('letterSpacing' in g) g.letterSpacing = ((opts.spacing || 0) * size * 0.55).toFixed(2) + 'px';
  const ws = [...text].map(c => g.measureText(c).width), total = ws.reduce((a, b) => a + b, 0);
  const sign = bend > 0 ? 1 : -1, radius = total / (Math.abs(bend) * Math.PI / 180), d = radius - sign * (y0 - size * 0.35);
  let x = -total / 2;
  [...text].forEach((c, i) => {
    const a = (x + ws[i] / 2) / radius;
    g.save(); g.translate(Math.sin(a) * d, sign * (radius - Math.cos(a) * d)); g.rotate(sign * a);
    wText(g, c, 0, size * 0.35, size, Object.assign({}, opts, { align: 'center' }));
    g.restore();
    x += ws[i];
  });
}
function wLine(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
function wParty(g, pos, k) {
  const [x, y] = pos, s = Math.max(0.6, Math.min(2.6, k * 0.95));
  g.setLineDash([]); g.lineWidth = 1.1 * s; g.strokeStyle = '#1e120a';
  wCircle(g, x, y, 4.2 * s); g.fillStyle = 'rgba(236,222,184,.86)'; g.fill(); g.stroke();
  wCircle(g, x, y, 2 * s); g.fillStyle = W_PARTY; g.fill(); g.stroke();
  g.lineWidth = 1.3 * s; g.lineCap = 'round'; wLine(g, [[x, y - 2 * s], [x, y - 20 * s]]);
  g.beginPath(); g.moveTo(x, y - 20 * s);
  g.bezierCurveTo(x + 5 * s, y - 22 * s, x + 8 * s, y - 17 * s, x + 13 * s, y - 18 * s);
  g.lineTo(x + 9 * s, y - 15 * s); g.lineTo(x + 13 * s, y - 12 * s);
  g.bezierCurveTo(x + 8 * s, y - 11 * s, x + 5 * s, y - 15 * s, x, y - 13 * s); g.closePath();
  g.fillStyle = W_PARTY; g.fill(); g.lineWidth = 0.8 * s; g.stroke();
}
function wRoute(g, pos, route, k, text) {
  const pts = (pos ? [pos] : []).concat(route);
  if (pts.length < 2) return;
  g.strokeStyle = W_ROUTE; g.lineWidth = 1.8; g.setLineDash([4 * 1.8, 2.6 * 1.8]); g.lineCap = 'round';
  wLine(g, pts); g.setLineDash([]);
  g.lineWidth = 1;
  for (const p of route.slice(0, -1)) { wCircle(g, p[0], p[1], 2.4); g.fillStyle = W_PAPER + '1)'; g.fill(); g.stroke(); }
  const [[ax, ay], [bx, by]] = pts.slice(-2), a = Math.atan2(by - ay, bx - ax);
  g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - Math.cos(a - 0.45) * 8, by - Math.sin(a - 0.45) * 8); g.lineTo(bx - Math.cos(a + 0.45) * 8, by - Math.sin(a + 0.45) * 8);
  g.closePath(); g.fillStyle = W_ROUTE; g.fill();
  if (text) wText(g, text, bx + 9 * k, by - 7 * k, 13 * k, { bold: true, color: W_ROUTE, halo: 3.5 * k });
}
function wPing(g, p, age, k) {
  const t = Math.max(0, Math.min(1, age / W_PING_LIFE));
  for (let i = 0; i < 3; i++) {
    const tt = t - i * 0.18;
    if (tt <= 0 || tt >= 1) continue;
    g.strokeStyle = `rgba(250,204,21,${(1 - tt) * 0.95})`; g.lineWidth = 2.4 * k;
    wCircle(g, p.x, p.y, (4 + tt * 34) * k); g.stroke();
  }
  wCircle(g, p.x, p.y, 3.2 * k); g.fillStyle = `rgba(250,204,21,${1 - t})`; g.fill(); g.lineWidth = k; g.strokeStyle = '#1e120a'; g.stroke();
  if (p.who && t < 0.85) wText(g, p.who, p.x, p.y - 9 * k, 12 * k, { align: 'center', bold: true, color: `rgba(30,18,10,${1 - t})`, halo: 3 * k, haloA: 0.8 * (1 - t) });
}
// The lines, marks and names change only when the DM sends the map again: they are drawn once onto layers of their own -
// the whole map, just sharp enough to see all of it (`all`), and, closer, the part in view and a margin round it, as sharp
// as the screen (`near`, drawn again when the view leaves it or a zoom comes to rest) - and each frame just copies them.
function wReach(m) {                                      // how far round its point a mark and its name may draw
  const s = +m.s || 1;
  if (m.kind === 'compass') return 1e9;                      // (its lines cross the whole map)
  const own = m.q ? Math.hypot(m.q[1], m.q[2]) : m.kind === 'art' ? ((((ST.world.map.stamps || {})[m.art] || [])[0]) || 20) * 2.2 * s : 34 * s;
  return own + (m.name ? m.name.length * 18 * Math.max(1, s) : 0);        // (a name may be written larger: wRead)
}
function wSorted(map) {
  const key = map.id + ':' + map.v;
  if (WM.sorted && WM.sorted.key === key) return WM.sorted;
  const marks = map.marks.slice().sort((a, b) => a.y - b.y), lines = (map.lines || []).filter(l => l.pts && l.pts.length > 1);
  return (WM.sorted = { key, marks, reach: marks.map(wReach), lines, boxes: lines.map(l => [Math.min(...l.pts.map(p => p[0])) - 6, Math.min(...l.pts.map(p => p[1])) - 6,
    Math.max(...l.pts.map(p => p[0])) + 6, Math.max(...l.pts.map(p => p[1])) + 6]) });
}
function wDrawPart(cv, map, scale, x0, y0, x1, y1, z) {      // z: the zoom it is looked at with
  W_DRAW = { scale, z };
  cv.width = Math.ceil((x1 - x0) * scale); cv.height = Math.ceil((y1 - y0) * scale);
  const g = cv.getContext('2d'), all = wSorted(map);
  g.scale(scale, scale); g.translate(-x0, -y0);
  g.imageSmoothingQuality = 'high';
  wGrid(g, map.grid, map.w, map.h);
  all.lines.forEach((ln, i) => { const b = all.boxes[i]; if (b[0] < x1 && b[1] < y1 && b[2] > x0 && b[3] > y0) wDrawnLine(g, ln); });   // (sent bottom to top)
  wMarks(g, all.marks.filter((m, i) => { const q = all.reach[i]; return m.x + q > x0 && m.x - q < x1 && m.y + q > y0 && m.y - q < y1; }));
  for (const lab of map.labels) wLabel(g, lab);
  wScaleBar(g, map.scale_bar, map.w, map.h);
  return { cv, scale, x0, y0, x1, y1 };
}
function wLayers(map, c, vw, vh, dpr) {
  const key = [map.id, map.v, map.look, WM.layerVer || 0, WM.sheet ? WM.sheet.key : '', dpr].join(':'), L = WM.lay && WM.lay.key === key ? WM.lay : (WM.lay = { key, all: null, near: null });
  const want = c.z * dpr, whole = Math.min(2.5, Math.max(1, wFit(vw, vh).z * dpr * 1.05));
  // (the zoom its names are sized for: the view's own while this layer alone is shown - again once a zoom has come to rest)
  const z = want <= whole * 1.04 ? c.z : wFit(vw, vh).z, still = !(WM.zoom || WM.fly || (WM.drag && WM.drag.pinch));
  if (!L.all || L.all.want !== whole || (still && Math.abs(L.all.z / z - 1) > 0.12)) {
    L.all = Object.assign(wDrawPart(L.all ? L.all.cv : document.createElement('canvas'), map, whole, 0, 0, map.w, map.h, z), { want: whole, z });
  }
  if (want <= whole * 1.04) return [L.all];
  const x0 = Math.max(0, -c.x / c.z), y0 = Math.max(0, -c.y / c.z), x1 = Math.min(map.w, (vw - c.x) / c.z), y1 = Math.min(map.h, (vh - c.y) / c.z);
  if (x1 <= x0 || y1 <= y0) return [L.all];
  const n = L.near, held = n && n.x0 <= x0 && n.y0 <= y0 && n.x1 >= x1 && n.y1 >= y1, sharp = n && Math.abs(n.scale / want - 1) < 0.01;
  if (held && sharp) return [n];
  const zooming = WM.zoom || WM.fly || (WM.drag && WM.drag.pinch) || (n && !sharp && WM.nearZ !== want);
  WM.nearZ = want;
  if (zooming) {                                            // sharp again once it rests
    clearTimeout(WM.layerWait); WM.layerWait = setTimeout(drawWorld, 90);
    return n ? [L.all, n] : [L.all];
  }
  const mx = (x1 - x0) * 0.35, my = (y1 - y0) * 0.35, snap = v => Math.round(v * want) / want;
  L.near = wDrawPart(n ? n.cv : document.createElement('canvas'), map, want, snap(Math.max(0, x0 - mx)), snap(Math.max(0, y0 - my)), snap(Math.min(map.w, x1 + mx)), snap(Math.min(map.h, y1 + my)), c.z);
  return [L.near];
}
function wPaint() {
  const cv = $('wboard'), W = ST.world, [vw, vh] = wView(), dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(vw * dpr) || cv.height !== Math.round(vh * dpr)) {
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  }
  const g = cv.getContext('2d');
  wLook();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = LOOK.bg; g.fillRect(0, 0, vw, vh);       // the table under the map: the page's parchment (portal.js setLook)
  if (!W.map) return;
  const c = wCam(), [w, h_] = wSize(), k = 1 / c.z;
  g.translate(c.x, c.y); g.scale(c.z, c.z);
  g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(6, 8, w, h_);
  if (WM.img) { g.imageSmoothingQuality = 'high'; g.drawImage(WM.img, 0, 0, w, h_); }
  else { g.fillStyle = '#e1cca0'; g.fillRect(0, 0, w, h_); }
  // (a new version's stamps not here yet: the version before stays until they are)
  const ready = !W.map.sheet || (WM.sheet && WM.sheet.key === WM.sheetV);
  if (ready || !WM.shownMap || WM.shownMap.id !== W.map.id) WM.shownMap = W.map;
  const lays = wLayers(WM.shownMap, c, vw, vh, dpr);
  lays.forEach((l, i) => {
    if (i < lays.length - 1) {                               // the whole map's, round the sharper part (never both over each other)
      const n = lays[i + 1];
      g.save(); g.beginPath(); g.rect(0, 0, w, h_); g.rect(n.x0, n.y0, n.x1 - n.x0, n.y1 - n.y0); g.clip('evenodd');
      g.drawImage(l.cv, l.x0, l.y0, l.cv.width / l.scale, l.cv.height / l.scale); g.restore();
    } else g.drawImage(l.cv, l.x0, l.y0, l.cv.width / l.scale, l.cv.height / l.scale);
  });
  for (const [spot, a] of [[WM.over, 0.55], [WM.pick, 1]]) {   // the place under the mouse, the one whose card is open
    if (!spot) continue;
    g.setLineDash([]); g.lineWidth = 1.8 * k; g.strokeStyle = `rgba(250,204,21,${a})`;
    wCircle(g, spot.x, spot.cy ?? spot.y, Math.max(spot.r || 0, 7 * k) + 4 * k); g.stroke();
  }
  const p = W.party, gl = WM.glide, go = wGlideNow(), at = go ? go[0] : p.pos;
  if (WM.pick && at && !go) {                             // the straight way to it
    g.setLineDash([3 * k, 5 * k]); g.lineWidth = 1.6 * k; g.strokeStyle = 'rgba(250,204,21,.9)'; g.lineCap = 'round';
    wLine(g, [at, [WM.pick.x, WM.pick.y]]); g.setLineDash([]);
  }
  const trail = !go ? p.trail.concat(p.pos ? [p.pos] : [])
    : gl.back ? p.trail.concat(go[2].slice().reverse())                                   // taken back: it shrinks behind the banner
      : p.trail.slice(0, Math.max(1, p.trail.length - (gl.pts.length - 1))).concat(go[1]);
  if (trail.length > 1) { g.strokeStyle = 'rgba(150,40,28,.75)'; g.lineWidth = 1.6; g.setLineDash([1.2 * 1.6, 2.2 * 1.6]); g.lineCap = 'round'; wLine(g, trail); g.setLineDash([]); }
  wRoute(g, at, p.route, k, W.route.miles ? S('{0} mi · {1} d', Math.round(W.route.miles), W.route.days) : '');
  if (at) wParty(g, at, k);
  const now = performance.now() / 1000;
  for (const pg of WM.pings) wPing(g, pg, now - pg.at, k);
}
