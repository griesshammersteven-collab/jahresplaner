// node tests/sport.test.js  (Übungsdaten und Plan-Generator aus sport.js)
const assert = require('assert');
const S = require('../sport.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

// ---------- Task 1: Daten ----------
t('daten: felder', () => {
  const ids = new Set();
  for (const e of S.EX) {
    assert.ok(e.id && !ids.has(e.id), 'id ' + e.id); ids.add(e.id);
    assert.ok(typeof e.name === 'string' && e.name.length > 2, e.id);
    assert.ok(['R', 'F', 'K', 'mob', 'stretch'].includes(e.goal), e.id + ' goal');
    assert.ok([1, 2, 3].includes(e.lvl), e.id + ' lvl');
    assert.ok(['zeit', 'wdh'].includes(e.mode), e.id + ' mode');
    assert.ok(e.std > 0, e.id + ' std');
    assert.strictEqual(typeof e.sides, 'boolean', e.id + ' sides');
    assert.ok(e.tips.length >= 2 && e.tips.length <= 3, e.id + ' tips');
    for (const x of [e.name, ...e.tips]) assert.ok(!x.includes('—'), e.id + ' Gedankenstrich');
    for (const g of e.tags) assert.ok(S.TAGS.includes(g), e.id + ' tag ' + g);
    assert.ok(e.poses.length >= 2 && e.poses.length <= 3, e.id + ' poses');
    for (const p of e.poses) { assert.strictEqual(p.length, 22, e.id + ' pose len'); for (const v of p) assert.ok(v >= 0 && v <= 100, e.id + ' pose val'); }
  }
});
t('daten: mengen', () => {
  const c = (g) => S.EX.filter((e) => e.goal === g).length;
  assert.ok(c('R') >= 6 && c('F') >= 6 && c('K') >= 6, 'R/F/K je 6');
  assert.ok(c('mob') >= 4 && c('stretch') >= 3, 'mob/stretch');
});
t('daten: riskante übungen getaggt', () => {
  const by = (id) => S.EX.find((e) => e.id === id);
  assert.ok(by('crunch').tags.includes('flexion-load'));
  assert.ok(by('situp').tags.includes('flexion-load'));
  assert.ok(by('superman').tags.includes('prone-extension'));
  assert.ok(by('burpee').tags.includes('spine-load') && by('burpee').tags.includes('jump'));
  assert.ok(by('pike').tags.includes('neck-load'));
});

t('daten: vorsichtige tags (review)', () => {
  const by = (id) => S.EX.find((e) => e.id === id);
  assert.ok(by('bergsteiger').tags.includes('spine-load'), 'bergsteiger');
  assert.ok(by('crunch').tags.includes('neck-load'), 'crunch neck');
  assert.ok(by('dips_stuhl').tags.includes('neck-load'), 'dips neck');
  assert.ok(by('beinrueckseite').tags.includes('nerve-stretch'), 'beinrueckseite');
  assert.ok(S.banned({ back: ['bandscheibe'], level: 'etwas' }, 1).has('nerve-stretch'), 'bandscheibe bannt nerve-stretch');
});
// ---------- Task 2: Plan-Generator ----------
const subsets = (a) => a.reduce((acc, x) => acc.concat(acc.map((s) => [...s, x])), [[]]);
const BACKS = subsets(['bandscheibe', 'lws', 'hws']).map((b) => (b.length ? b : ['keine']));
const LEVELS = ['einsteiger', 'etwas', 'regelmaessig'];
const GOALSETS = subsets(['ruecken', 'fett', 'kraft']).filter((g) => g.length);
const byId = Object.fromEntries(S.EX.map((e) => [e.id, e]));
const steps = (x) => [...x.warm, ...x.main, ...x.cool];
t('plan: nie ausgeschlossene übungen (erschöpfend)', () => {
  let c = 0;
  for (const back of BACKS) for (const level of LEVELS) for (const goals of GOALSETS) for (const days of [2, 3, 5]) for (let done = 0; done < 8 * days; done++) {
    const setup = { goals, level, days, minutes: 30, back }, x = S.session(setup, done, 1), bad = S.banned(setup, x.week);
    for (const st of steps(x)) {
      const e = byId[st.ex]; c++;
      assert.ok(!e.tags.some((t) => bad.has(t)), JSON.stringify(back) + ' ' + level + ' w' + x.week + ' ' + e.id);
      if (back.includes('bandscheibe')) assert.ok(!e.tags.includes('jump') && !e.tags.includes('flexion-load') && !e.tags.includes('prone-extension'), 'bandscheibe ' + e.id);
      if (level === 'einsteiger') assert.ok(e.lvl < 3, 'einsteiger lvl3 ' + e.id);
    }
  }
  assert.ok(c > 10000, 'geprüfte Schritte ' + c);
});
t('plan: dauer ±15 %', () => {
  for (const minutes of [20, 30, 45]) for (const level of LEVELS) for (const goals of GOALSETS) for (let done = 0; done < 24; done++) {
    const x = S.session({ goals, level, days: 3, minutes, back: ['keine'] }, done, 1);
    assert.ok(Math.abs(x.sec - minutes * 60) <= minutes * 60 * 0.15, minutes + ' min ' + level + ' ' + goals + ' #' + done + ': ' + x.sec + ' s');
  }
});
t('plan: woche 4 leichter als woche 3', () => {
  const setup = { goals: ['kraft'], level: 'etwas', days: 3, minutes: 30, back: ['keine'] };
  const reps = (x) => x.main.filter((s) => s.mode === 'wdh').reduce((a, s) => a + s.reps, 0) / Math.max(1, x.main.filter((s) => s.mode === 'wdh').length);
  assert.strictEqual(S.session(setup, 6, 1).week, 3); assert.strictEqual(S.session(setup, 9, 1).week, 4);
  assert.ok(reps(S.session(setup, 9, 1)) < reps(S.session(setup, 6, 1)));
});
t('plan: adj verändert volumen in grenzen', () => {
  const setup = { goals: ['kraft'], level: 'etwas', days: 3, minutes: 30, back: ['keine'] };
  const r = (a) => S.session(setup, 0, a).main.find((s) => s.mode === 'wdh').reps;
  assert.ok(r(1.3) > r(1) && r(0.8) < r(1)); assert.strictEqual(r(5), r(1.3)); assert.strictEqual(r(0), r(1));
});
t('plan: kleiner pool → small, trotzdem einheit', () => {
  const x = S.session({ goals: ['fett'], level: 'einsteiger', days: 3, minutes: 30, back: ['bandscheibe', 'lws', 'hws'] }, 0, 1);
  assert.ok(x.main.length > 0);
  const y = S.session({ goals: ['ruecken'], level: 'einsteiger', days: 3, minutes: 30, back: ['bandscheibe'] }, 0, 1);
  assert.ok(y.main.length > 0); assert.strictEqual(typeof y.small, 'boolean');
});
t('plan: deterministisch und typ rotiert', () => {
  const setup = { goals: ['ruecken', 'fett', 'kraft'], level: 'etwas', days: 3, minutes: 30, back: ['keine'] };
  assert.deepStrictEqual(S.session(setup, 4, 1), S.session(setup, 4, 1));
  assert.deepStrictEqual([0, 1, 2, 3].map((d) => S.session(setup, d, 1).type), ['R', 'F', 'K', 'R']);
});
t('plan: woche aus erledigten einheiten, zyklus 8', () => {
  const s = { days: 3 };
  assert.strictEqual(S.weekOf(s, 0), 1); assert.strictEqual(S.weekOf(s, 3), 2); assert.strictEqual(S.weekOf(s, 23), 8); assert.strictEqual(S.weekOf(s, 24), 1);
});

console.log(n + ' Tests ok');
