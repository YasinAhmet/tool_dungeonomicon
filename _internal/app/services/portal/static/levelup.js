'use strict';
/* The player's level-up window: the DM's (app/ui/panels/characters/levelup.py + choices.py) on the page. The class on
 * top; three columns - Choices, Details (what is under the pointer) and Preview (what the level gives); below, what is
 * still to choose and Level up. The choices as the DM's ChoicesPanel: hit points, subclass, subclass grants, skills,
 * tools, the Ability Score Improvement or a feat with the feat's own decisions (its +1, Skilled's picks, Magic
 * Initiate's spells...), expertise, class options, spells. One pick can't sit in two lists of a kind (skills, tools,
 * spells). The server works out everything with the editor's own code (api._level_up):
 *   io = { plan(cls, sub), feat(feat, miClass), preview(cls, choices), apply(cls, choices) } */

const LVU = { st: null };
const lvAsk = (action, args) => act(action, args, true).then(r => { if (!r) throw new Error('login'); return r.data; });
/** The campaign character's level-up (portal/api.py _level_up). */
const LEVEL_IO = {
  plan: (cls, sub) => lvAsk('level_plan', { class: cls, subclass: sub }),
  feat: (feat, mi) => lvAsk('level_feat', { feat, mi_class: mi }),
  preview: (cls, choices) => lvAsk('level_preview', { class: cls, choices }),
  apply: (cls, choices) => act('level_up', { class: cls, choices }) };

function lvLevelUp(io, cls, sub, keep) {
  return io.plan(cls || '', sub || '').then(plan => lvOpen(io, plan, keep)).catch(e => { if (e.message !== 'login') say(e.message, true); });
}

function lvOpen(io, plan, keep) {
  const sg = plan.suggested || {}, L = n => (plan.labels || {})[n] || n, sp = plan.spells || {};
  const K = keep && keep.cls === plan.class ? keep : null;           // (a new subclass: the choices made stay)
  const set = (k, d) => new Set(K ? K[k] || [] : d || []);
  const st = LVU.st = { io, plan, L, lists: {}, pending: [], timer: 0, ok: false, seq: 0,
    hp: K ? K.hp : 'average', subclass: (plan.subclass && (sub(plan) || sg.subclass)) || '',
    skills: set('skills', sg.skills), tools: set('tools', sg.tools), expertise: set('expertise', sg.expertise),
    cantrips: set('cantrips', sg.cantrips), spells: set('spells', sg.spells), spellbook: set('spellbook', sg.spellbook),
    prepared: set('prepared', K ? null : (sg.prepared || (plan.spell_state || {}).prepared)),
    options: Object.fromEntries((plan.options || []).map(g => [g.key, new Set(K ? (K.options || {})[g.key] || [] : (sg.options || {})[g.key] || [])])),
    grants: Object.fromEntries(Object.keys(plan.subclass_grants || {}).map(k => [k, new Set(K ? (K.grants || {})[k] || [] : (sg.subclass_choices || {})[k] || [])])),
    asi: K ? K.asi : { mode: 'asi', a: 'str', b: '', feat: '', vals: {}, form: null } };
  function sub(p) { return K && K.subclass && (p.subclass.options || []).includes(K.subclass) ? K.subclass : ''; }
  if (!K && sg.asi) {
    const ab = Object.entries(sg.asi.abilities || {});
    if (sg.asi.feat) st.asi.mode = 'feat', st.asi.feat = sg.asi.feat;
    else if (ab.length) { st.asi.a = ab[0][0]; st.asi.b = ab.length > 1 ? ab[1][0] : ''; }
  }
  // ---- the three columns
  st.det = h('div', { class: 'lvs ptxt' });
  st.prev = h('div', { class: 'lvs' });
  st.sum = h('span', { class: 'lvsum dim' });
  st.go = h('button', { class: 'primary', disabled: true, onclick: go(() => lvApply()) }, '⬆ ' + S('Level up'));
  const classes = (plan.classes || []).length ? plan.classes : [{ class: plan.class, ok: true }];
  const top = h('div', { class: 'ddrow lvtop' },
    ddPick({ key: 'lvclass', label: S('Class'), value: plan.class,
      rows: classes.map(c => ({ v: c.class, label: L(c.class), icon: CLASS_ICON[c.class], facts: c.note || '', about: ['class', c.class], off: c.ok === false, offWhy: c.note })),
      onpick: v => { if (v !== plan.class) lvLevelUp(io, v, ''); } }),
    btn(S('About this class'), () => { lvAbout('class', plan.class, L(plan.class)); return null; }, 'sm flat'));
  st.choices = h('div', { class: 'lvs' }, ...lvChoices(st));
  const root = h('div', { class: 'lvl' }, top,
    h('div', { class: 'lvgrid' },
      h('div', { class: 'lvcol' }, h('div', { class: 'lvh' }, S('Choices')), st.choices),
      h('div', { class: 'lvcol' }, h('div', { class: 'lvh' }, S('Details')), st.det),
      h('div', { class: 'lvcol' }, h('div', { class: 'lvh' }, S('Preview')), st.prev)),
    h('div', { class: 'lvfoot' }, st.sum, h('span', { class: 'grow' }), btn(S('Cancel'), () => { closeDetail(); return null; }, 'flat'), st.go));
  detail(() => root, null);
  $('detail').querySelector('.box').classList.add('lvbox');
  // the pane opens on what this level brings - its features' own words; without any, on the class
  const news = (plan.features || []).filter(f => f.text);
  if (st.subclass) lvAbout('subclass', `${plan.class}::${st.subclass}`, L(st.subclass));
  else if (news.length) lvDetail(news[0].label, news.map((f, i) => (i ? f.label + '\n' : '') + f.text).join('\n\n'));
  else lvAbout('class', plan.class, L(plan.class));
  if (st.asi.mode === 'feat' && st.asi.feat && !st.asi.form) lvFeat(st, st.asi.feat); else lvChanged();
}

// ---------------------------------------------------------------- the Details pane: what is under the pointer
function lvDetail(title, text) {
  const st = LVU.st;
  if (!st) return;
  st.det.replaceChildren(h('b', null, title || ''), text ? '\n' + text : '');
}
function lvAbout(kind, ident, title) {
  lvDetail(title, S('Loading…'));
  bgAbout(kind, ident).then(d => { if (LVU.st) lvDetail(title, d.text || ''); }).catch(() => lvDetail(title, ''));
}

// ---------------------------------------------------------------- a section and a pick list (the DM's PickList)
function lvSection(title, hint, ...kids) {
  return h('div', { class: 'lvsec' }, h('div', { class: 'title', tip: hint || null }, title, hint ? h('span', { class: 'dim small' }, ' ⓘ') : null), ...kids.filter(Boolean));
}
/** rows [{v, label, text, icon, level}] - pick `count`; sel a Set. key names the list for the one-pick-per-kind rule.
 *  spells: folded by spell level. A long list gets a search line. */
function lvPicks(key, title, hint, rows, count, sel, spells, onchange) {
  const st = LVU.st;
  if (!count || !rows.length) return null;
  const pct = h('span', { class: 'pct' });
  const items = rows.map(r => {
    const box = h('input', { type: 'checkbox', checked: sel.has(r.v), onchange: e => {
      const b = e.currentTarget;
      if (b.checked && sel.size >= count) {
        if (count === 1) { sel.clear(); } else { b.checked = false; say(S('You can pick {0} - take one off first.', count), true); return; }
      }
      sel[b.checked ? 'add' : 'delete'](r.v);
      if (onchange) onchange();
      lvChanged();
    } });
    const el = h('label', { class: 'lvrow' }, box, r.icon ? gi(r.icon, 'sm spi') : null, h('span', { class: 'n' }, r.label),
      r.ritual ? h('span', { class: 'dim small' }, ' ®') : null, r.conc ? h('span', { class: 'dim small' }, ' Ⓒ') : null);
    const show = () => lvDetail(r.label, r.text || '');
    el.addEventListener('mouseenter', show); el.addEventListener('focusin', show);
    el.dataset.q = (r.label + ' ' + r.v).toLowerCase();
    return { r, el, box };
  });
  let body;
  if (spells) {
    const lv = [...new Set(rows.map(r => r.level))].sort((a, b) => a - b);
    body = lv.map(n => h('details', { class: 'lvfold', open: lv.length === 1 || items.some(x => x.r.level === n && sel.has(x.r.v)) || null },
      h('summary', null, n == null ? S('Other') : n ? S('Level {0}', n) : S('Cantrips'), h('span', { class: 'grow' }), h('span', { class: 'dim small' }, String(rows.filter(r => r.level === n).length))),
      ...items.filter(x => x.r.level === n).map(x => x.el)));
  } else body = items.map(x => x.el);
  const find = rows.length > 12 ? h('input', { type: 'search', placeholder: S('Search'), 'aria-label': S('Search {0}', title), oninput: e => {
    const q = e.currentTarget.value.trim().toLowerCase();
    items.forEach(x => x.el.classList.toggle('hide', !!q && !x.el.dataset.q.includes(q)));
    if (q) wrap.querySelectorAll('details').forEach(d => { d.open = true; });
  } }) : null;
  const wrap = h('div', { class: 'lvlist' + (rows.length > 10 ? ' tall' : '') }, ...body);
  const list = { sel, count, items, taken: new Set(), done: () => sel.size === Math.min(count, rows.length) };
  list.refresh = () => {
    pct.textContent = S('{0} of {1}', sel.size, count);
    pct.className = 'pct ' + (list.done() ? 'good' : sel.size > count ? 'bad' : '');
    items.forEach(x => { x.box.checked = sel.has(x.r.v); const off = list.taken.has(x.r.v) && !sel.has(x.r.v); x.box.disabled = off; x.el.classList.toggle('off', off); });
  };
  st.lists[key] = list;
  st.pending.push([title, list.done]);
  list.refresh();
  return h('div', { class: 'lvsec' }, h('div', { class: 'title', tip: hint || null }, title, h('span', { class: 'grow' }), pct), find, wrap);
}
/** One pick of a few, as the page's pick lists (search, the rules text beside). */
function lvPick(key, label, value, rows, onpick) {
  return ddPick({ key: 'lv' + key, label, value, rows, onpick });
}

// ---------------------------------------------------------------- the choices (the DM's ChoicesPanel)
function lvChoices(st) {
  const { plan, L } = st, sp = plan.spells || {}, out = [];
  st.lists = {}; st.pending = [];
  const named = names => (names || []).map(n => (plan.spell_rows || {})[n] ? lvSpell((plan.spell_rows || {})[n]) : { v: n, label: L(n), text: (plan.texts || {})[n] || '' });
  out.push(h('div', { class: 'lvhead' }, S('{0} level {1} · d{2} hit die', L(plan.class), plan.level, plan.hit_die)));
  // hit points
  if (plan.first_ever) out.push(lvSection(S('Hit points'), '', h('div', { class: 'dim small' }, S('At 1st level you get the maximum of your hit die: {0} + Constitution modifier.', plan.hit_die))));
  else {
    const seg = h('span', { class: 'seg' }, ...[['average', S('Average ({0})', (plan.hp || {}).average || '?')], ['roll', S('Roll d{0}', plan.hit_die)]].map(([k, w]) =>
      h('button', { class: st.hp === k ? 'on' : '', tip: k === 'roll' ? S('The hit die is rolled when you level up.') : null,
        onclick: e => { st.hp = k; [...seg.children].forEach(x => x.classList.toggle('on', x === e.currentTarget)); lvChanged(); } }, w)));
    out.push(lvSection(S('Hit points'), S('Take the fixed average or roll your hit die.'), seg));
  }
  // subclass
  if (plan.subclass) {
    const sc = plan.subclass, blurb = s => ((plan.blurbs || {})[s] || []).map(f => S('{0} (level {1}): {2}…', f.label, f.level, f.text)).join('\n\n');
    out.push(lvSection(sc.title || S('Subclass'), S('Your choice grants features now and at higher levels. Hover an entry to read what it gives.'),
      h('div', { class: 'ddrow' }, lvPick('sub', sc.title || S('Subclass'), st.subclass, sc.options.map(s => ({ v: s, label: L(s), facts: (((plan.blurbs || {})[s] || [])[0] || {}).label || '', text: blurb(s) })),
        v => { if (v !== st.subclass) lvLevelUp(st.io, plan.class, v, lvKeep(st, v)); }))));
    st.pending.push([sc.title || S('Subclass'), () => !!st.subclass]);
  }
  // subclass grants
  const GT = { skills: S('Bonus skill proficiencies'), expertise_skills: S('Skills with double proficiency'), languages: S('Bonus languages'), cantrip: S('Bonus cantrip'),
    tools: S('Bonus tool proficiency'), kensei_melee: S('Kensei melee weapon'), kensei_ranged: S('Kensei ranged weapon'), bladesinging_weapon: S('One-handed melee weapon proficiency') };
  for (const [k, g] of Object.entries(plan.subclass_grants || {}))
    if (g && g.from) out.push(lvPicks('g:' + k, GT[k] || L(k), S('Choose {0}.', g.count), named(g.from), g.count, st.grants[k], k === 'cantrip'));
  // skills, tools
  if (plan.skills) out.push(lvPicks('skills', S('Skill proficiencies'), S('Choose {0}.', plan.skills.count), named(plan.skills.from), plan.skills.count, st.skills, false, () => lvExpertise(st)));
  if (plan.tools && plan.tools.count) out.push(lvPicks('tools', S('Tool proficiencies'), S('Choose {0}.', plan.tools.count), named(plan.tools.from), plan.tools.count, st.tools));
  // the Ability Score Improvement, or a feat
  if (plan.asi) {
    st.asiBox = h('div', { class: 'lvasi' });
    const seg = h('span', { class: 'seg' }, ...[['asi', S('Increase ability scores')], ['feat', S('Take a feat')]].map(([k, w]) =>
      h('button', { class: st.asi.mode === k ? 'on' : '', onclick: e => { st.asi.mode = k; [...seg.children].forEach(x => x.classList.toggle('on', x === e.currentTarget)); lvAsi(st); lvChanged(); } }, w)));
    out.push(lvSection(S('Ability Score Improvement'), S('Increase one ability by 2, or two abilities by 1 (max 20) — or take a feat instead.'), seg, st.asiBox));
    st.pending.push([S('Ability Score Improvement'), () => st.asi.mode === 'asi' || lvFeatDone(st)]);
    lvAsi(st, true);
  }
  // expertise, class options
  st.exSlot = h('div');
  if (plan.expertise) { out.push(st.exSlot); lvExpertise(st, true); }
  for (const g of plan.options || []) out.push(lvPicks('o:' + g.key, L(g.name), S('Choose {0}.', g.count), named(g.pool), g.count, st.options[g.key], !!g.spells));
  // spells
  if (sp.ability) {
    const names = Object.fromEntries(plan.ability_names || []);
    const info = S('Spellcasting ability: {0}. Highest spell level: {1}.', names[sp.ability] || sp.ability, sp.max_spell_level) +
      ((sp.restricted_schools || []).length ? ' ' + S('Most spells must be {0}.', sp.restricted_schools.map(L).join(S(' or '))) : '');
    out.push(lvSection(S('Spells'), '', h('div', { class: 'dim small' }, info),
      (sp.always_prepared || []).length ? h('div', { class: 'dim small' }, S('Always prepared: {0}', sp.always_prepared.map(L).join(', '))) : null));
  }
  if (sp.cantrips) out.push(lvPicks('cantrips', S('Cantrips (choose {0})', sp.cantrips), '', named(sp.cantrip_pool), sp.cantrips, st.cantrips, true));
  st.prepSlot = h('div');
  if (sp.spellbook) out.push(lvPicks('spellbook', S('Spellbook (choose {0})', sp.spellbook), S('Your spellbook holds the spells you can prepare.'), named(sp.spell_pool), sp.spellbook, st.spellbook, true, () => lvPrepared(st)));
  if (sp.known) {
    const own = named(sp.spell_pool), extra = sp.magic_secrets ? named((sp.any_class_pool || []).filter(n => !(sp.spell_pool || []).includes(n))) : [];
    out.push(lvPicks('spells', S('Spells known (choose {0})', sp.known), extra.length ? S('Up to {0} may come from any class (Magical Secrets).', sp.magic_secrets) : '',
      [...own, ...extra], sp.known, st.spells, true));
  }
  if (sp.prepared != null) { out.push(st.prepSlot); lvPrepared(st, true); }
  if ((plan.features || []).length) out.push(h('div', { class: 'dim small lvfeat' }, S('Features at this level: {0}', plan.features.map(f => f.label || f.name).join(', '))));
  return out.filter(Boolean);
}
function lvSpell(r) {
  return { v: r.name, label: r.label, icon: r.icon, level: r.level, ritual: r.ritual, conc: r.conc,
    text: `${r.school} · ${r.time} · ${r.range}${r.conc ? ' · ' + S('Concentration') : ''}\n\n${r.text}` };
}
/** What to keep when the plan is asked again for another subclass. */
function lvKeep(st, subclass) {
  return { cls: st.plan.class, subclass, hp: st.hp, asi: st.asi, skills: [...st.skills], tools: [...st.tools], expertise: [...st.expertise],
    cantrips: [...st.cantrips], spells: [...st.spells], spellbook: [...st.spellbook], prepared: [...st.prepared],
    options: Object.fromEntries(Object.entries(st.options).map(([k, v]) => [k, [...v]])) };
}
function lvSwap(st, slot, key, el) {             // a list made again (its pool changed): the old one forgotten
  delete st.lists[key];
  st.pending = st.pending.filter(([, f]) => !f.lvKey || f.lvKey !== key);
  slot.replaceChildren(...(el ? [el] : []));
  if (st.lists[key]) st.lists[key].done.lvKey = key;
}
function lvExpertise(st, first) {
  const ex = st.plan.expertise;
  if (!ex) return;
  const known = ex.from || [], pool = [...known, ...[...st.skills].filter(s => !known.includes(s))];
  if (ex.tools) pool.push("Thieves' Tools");
  [...st.expertise].forEach(n => { if (!pool.includes(n)) st.expertise.delete(n); });
  const rows = pool.map(n => ({ v: n, label: st.L(n), text: (st.plan.texts || {})[n] || '' }));
  lvSwap(st, st.exSlot, 'expertise', lvPicks('expertise', S('Expertise'), S('Your proficiency bonus is doubled for the choices.'), rows, ex.count, st.expertise));
  if (!first) lvChanged();
}
function lvPrepared(st, first) {
  const plan = st.plan, sp = plan.spells || {}, always = new Set(sp.always_prepared || []);
  const book = sp.spellbook != null;
  const pool = book ? [...new Set([...((plan.spell_state || {}).spellbook || []), ...st.spellbook])] : (sp.spell_pool || []).filter(n => !always.has(n));
  if (book) [...st.prepared].forEach(n => { if (!pool.includes(n)) st.prepared.delete(n); });
  const rows = pool.map(n => (plan.spell_rows || {})[n] ? lvSpell(plan.spell_rows[n]) : { v: n, label: st.L(n), text: '' });
  const el = lvPicks('prepared', S('Prepared spells (up to {0})', sp.prepared), S('You can change this list after every long rest. Domain/oath spells are free.'), rows, sp.prepared, st.prepared, true);
  lvSwap(st, st.prepSlot, 'prepared', el);
  st.pending = st.pending.filter(([t]) => t !== S('Prepared spells (up to {0})', sp.prepared));      // (as the DM's: never "still to choose")
  if (!first) lvChanged();
}

// ---------------------------------------------------------------- the ASI: two scores, or a feat and its decisions
function lvAsi(st, first) {
  const a = st.asi, plan = st.plan, L = st.L;
  for (const k of Object.keys(st.lists)) if (k.startsWith('f:')) delete st.lists[k];
  if (a.mode === 'asi') {
    const names = Object.fromEntries(plan.ability_names || []);
    const row = (key, label, rows) => lvPick('asi' + key, label, a[key], rows, v => { a[key] = v; if (key === 'a' && a.b === v) a.b = ''; lvAsi(st); lvChanged(); });
    st.asiBox.replaceChildren(h('div', { class: 'ddrow' },
      row('a', S('+1 to'), ABILS.map(k => ({ v: k, label: names[k] || k }))),
      row('b', S('and +1 to'), [{ v: '', label: S('(+2 to the first)') }, ...ABILS.filter(k => k !== a.a).map(k => ({ v: k, label: names[k] || k }))])));
    return;
  }
  const FT = plan.feat_texts || {};
  const pick = lvPick('feat', S('Feat'), a.feat, (plan.feat_pool || []).map(f => ({ v: f, label: L(f), facts: (FT[f] || '').split('\n')[0].slice(0, 110), text: FT[f] || '' })),
    v => { if (v !== a.feat) { a.vals = {}; lvFeat(st, v); } });
  if (!a.feat) pick.querySelector('.ddv').textContent = S('— choose a feat —');
  const f = a.form, kids = [h('div', { class: 'ddrow' }, pick)];
  if (f && a.feat) {
    kids.push(h('div', { class: 'dim small ptxt lvfeattext' }, f.text));
    if (f.warning) kids.push(h('div', { class: 'warn small' }, '⚠ ' + f.warning));
    for (const fl of f.fields) {
      if (fl.kind === 'select') {
        if (a.vals[fl.key] == null && fl.options.length) a.vals[fl.key] = fl.options[0].v;
        kids.push(h('div', { class: 'ddrow' }, lvPick('f' + fl.key, fl.label, a.vals[fl.key], fl.options,
          v => { a.vals[fl.key] = v; if (fl.reload) lvFeat(st, a.feat, v); else { lvAsi(st); lvChanged(); } })));
      } else {
        const sel = a.vals[fl.key] instanceof Set ? a.vals[fl.key] : (a.vals[fl.key] = new Set());
        const rows = fl.spells ? fl.options.map(lvSpell) : fl.options;
        const el = lvPicks('f:' + fl.key, fl.label, '', rows, fl.count, sel, fl.spells);
        if (el) { kids.push(el); st.pending.pop(); }         // (the feat's lists count under the ASI's line)
      }
    }
  }
  st.asiBox.replaceChildren(...kids);
  if (!first) lvSync(st);
}
function lvFeat(st, feat, miClass) {
  const a = st.asi;
  a.feat = feat;
  const seq = ++st.seq;
  return st.io.feat(feat, miClass || '').then(f => {
    if (LVU.st !== st || seq !== st.seq) return;
    if (miClass) for (const fl of f.fields) if (fl.kind === 'pick') delete a.vals[fl.key];     // (another spell list: new spells)
    a.form = f;
    lvAsi(st); lvChanged();
    if (f.text) lvDetail(st.L(feat), f.text);
  }).catch(e => { if (e.message !== 'login') say(e.message, true); });
}
function lvFeatDone(st) {
  const a = st.asi;
  if (!a.feat || !a.form) return false;
  return a.form.fields.every(f => f.kind === 'select' ? a.vals[f.key] != null : (a.vals[f.key] || new Set()).size === Math.min(f.count, f.options.length));
}

// ---------------------------------------------------------------- keeping it together
/** The same skill, tool or spell can't be picked in two lists of this level (class and subclass, a feat...). */
function lvSync(st) {
  const groups = [['skills', 'g:skills', 'g:expertise_skills', 'f:proficiencies'], ['tools', 'g:tools', 'f:proficiencies'],
    ['cantrips', 'g:cantrip', 'f:cantrips', 'spells', 'spellbook', 'f:spell']];
  for (const l of Object.values(st.lists)) l.taken = new Set();
  for (const g of groups) {
    const ls = g.map(k => st.lists[k]).filter(Boolean);
    for (const l of ls) for (const o of ls) if (o !== l) o.sel.forEach(v => l.taken.add(v));
  }
  for (const l of Object.values(st.lists)) l.refresh();
}
function lvChanged() {
  const st = LVU.st;
  if (!st) return;
  lvSync(st);
  const left = st.pending.filter(([, ok]) => !ok()).map(([t]) => t);
  st.ok = false; st.go.disabled = true;
  clearTimeout(st.timer);
  if (left.length) {
    lvSay(st, S('Still to choose: {0}', left.join(', ')), 'warn');
    st.prev.replaceChildren(h('div', { class: 'dim small' }, S('Make the choices to see what this level gives.')));
    return;
  }
  lvSay(st, S('Checking…'), 'dim');
  st.timer = setTimeout(() => lvPreview(st), 250);
}
function lvSay(st, text, role) { st.sum.textContent = text; st.sum.className = 'lvsum ' + (role || ''); }
function lvCollect(st) {
  const plan = st.plan, sp = plan.spells || {}, arr = s => [...s];
  const out = { hp: st.hp };
  if (plan.subclass) out.subclass = st.subclass;
  if (Object.keys(st.grants).length) out.subclass_choices = Object.fromEntries(Object.entries(st.grants).map(([k, v]) => [k, arr(v)]));
  for (const k of ['skills', 'tools', 'expertise', 'cantrips', 'spells', 'spellbook']) if (st.lists[k]) out[k] = arr(st[k]);
  if (sp.prepared != null) out.prepared = arr(st.prepared);
  if (Object.keys(st.options).length) out.options = Object.fromEntries(Object.entries(st.options).map(([k, v]) => [k, arr(v)]));
  if (plan.asi) {
    const a = st.asi;
    if (a.mode === 'feat') {
      const fc = {};
      for (const f of (a.form || { fields: [] }).fields) {
        const v = a.vals[f.key];
        fc[f.key] = f.kind === 'select' ? v : f.single ? (arr(v || [])[0] || '') : arr(v || []);
      }
      out.asi = { feat: a.feat, feat_choices: fc };
    } else out.asi = { abilities: !a.b || a.b === a.a ? { [a.a]: 2 } : { [a.a]: 1, [a.b]: 1 } };
  }
  return out;
}
function lvPreview(st) {
  const seq = ++st.seq;
  return st.io.preview(st.plan.class, lvCollect(st)).then(p => {
    if (LVU.st !== st || seq !== st.seq) return;
    if (!p.ok) { lvSay(st, p.problem, 'warn'); st.prev.replaceChildren(h('div', { class: 'warn small' }, '⚠ ' + p.problem)); return; }
    const kids = [h('b', null, S('What you gain')), ...p.stats.map(s => h('div', null, `${s[0]}: ${s[1]} → ${s[2]}`))];
    if (p.proficiencies.length) kids.push(h('b', { class: 'lvgap' }, S('Proficiencies')), h('div', null, p.proficiencies.join(', ')));
    if (p.spells.length) kids.push(h('b', { class: 'lvgap' }, S('Spells')), h('div', null, p.spells.join(', ')));
    for (const f of p.features) kids.push(h('details', { class: 'lvfold' }, h('summary', null, f.label), h('div', { class: 'ptxt small' }, f.text)));
    st.prev.replaceChildren(...kids);
    const bits = p.stats.filter(s => /hit points|proficiency/i.test(s[0])).map(s => `${s[0]} ${s[1]}→${s[2]}`);
    lvSay(st, S('Ready.') + (bits.length ? ' ' + bits.join(' · ') : ''), 'good');
    st.ok = true; st.go.disabled = false;
  }).catch(e => { if (e.message !== 'login') lvSay(st, e.message, 'bad'); });
}
async function lvApply() {
  const st = LVU.st;
  if (!st || !st.ok) return null;
  const r = await st.io.apply(st.plan.class, lvCollect(st));
  if (r && LVU.st === st) { LVU.st = null; closeDetail(); }
  return null;
}
