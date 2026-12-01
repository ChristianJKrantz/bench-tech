// Content integrity: every chapter loads, review items are complete, definitions don't name the item they
// define (that would give away practice answers), scenario questions have a valid answer, a hint and a reason
// for every wrong option, and step-order drills have no duplicate steps.
// Run: node tests/test_content.js
const fs = require('fs'), path = require('path');
global.BT = require('../js/data.js');
const files = fs.readdirSync(path.join(__dirname, '../js/ch')).filter(f => f.endsWith('.js')).sort();
files.forEach(f => require('../js/ch/' + f));
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.error('FAIL', msg); } };
check(BT.chapters.length === files.length, `${files.length} chapter files but ${BT.chapters.length} chapters loaded`);
files.forEach(f => check(html.includes(`js/ch/${f}`), `index.html doesn't load ${f}`));
const ids = new Set();
BT.chapters.forEach(c => {
  check(c.short && c.icon && c.blurb, `ch${c.n} needs short, icon and blurb`);
  check(c.items.length >= 8, `ch${c.n} needs at least 8 review items`);
  c.items.forEach(it => {
    check(!ids.has(it.id), `${it.id} duplicate id`); ids.add(it.id);
    check(it.t && it.d && it.a.length && it.a.every(x => typeof x === 'string' && x.length), `${it.id} incomplete`);
    check(['slides', 'gen'].includes(it.s), `${it.id} bad source ${it.s}`);
    const name = norm(it.t);
    if (name.length >= 3 && name.split(' ').length <= 3) check(!(' ' + norm(it.d) + ' ').includes(' ' + name + ' '), `${it.id} definition names the item ("${it.t}")`);
  });
  check(new Set(c.items.map(i => norm(i.d))).size === c.items.length, `ch${c.n} has two items with the same definition`);
  c.q.forEach((q, i) => {
    const [text, opts, ans, hint, why, item] = q;
    check(text && opts.length >= 3 && opts.length <= 4, `ch${c.n} q${i} needs 3-4 options`);
    check(new Set(opts.map(norm)).size === opts.length, `ch${c.n} q${i} duplicate options`);
    check(hint && hint.length > 5, `ch${c.n} q${i} needs a hint`);
    check(Array.isArray(why) && why.length === opts.length && why.every((w, k) => k === ans || (w && w.length > 3)), `ch${c.n} q${i} needs a reason for each wrong option`);
    const right = norm(opts[ans]);
    if (right.length > 6) { check(!norm(hint).includes(right), `ch${c.n} q${i} hint gives away the answer`); why.forEach((w, k) => check(!norm(w).includes(right), `ch${c.n} q${i} reason ${k} gives away the answer`)); }
    check(!item || c.items.some(x => x.id === item), `ch${c.n} q${i} links to missing item ${item}`);
  });
  c.order.forEach(o => {
    check(o.id && o.t && o.steps.length >= 4, `ch${c.n} order ${o.id} needs a title and 4+ steps`);
    check(new Set(o.steps.map(norm)).size === o.steps.length, `ch${c.n} order ${o.id} has duplicate steps`);
    check(!ids.has(o.id), `${o.id} duplicate id`); ids.add(o.id);
  });
});
const t = BT.chapters.reduce((a, c) => ({ i: a.i + c.items.length, q: a.q + c.q.length, o: a.o + c.order.length }), { i: 0, q: 0, o: 0 });
console.log(`${BT.chapters.length} chapters · ${t.i} review items · ${t.q} scenario questions · ${t.o} step drills`);
if (fails) { console.error(`${fails} problem(s)`); process.exit(1); }
console.log('content OK');
