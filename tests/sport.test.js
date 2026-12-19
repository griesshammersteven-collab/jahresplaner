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

console.log(n + ' Tests ok');
