/* Bench Tech: content loader. Each chapter file calls BT.ch({...}); this checks it is well formed
   so a typo in the content shows up as a console error instead of a broken page. */
'use strict';
const BT = {
  chapters: [],
  ch(c) {
    const problems = [];
    if (!c.n || !c.title || !Array.isArray(c.items)) problems.push('missing n, title or items');
    (c.items || []).forEach((it, i) => { if (!Array.isArray(it) || it.length < 4 || !Array.isArray(it[3])) problems.push(`item ${i} malformed`); });
    (c.q || []).forEach((q, i) => { if (!Array.isArray(q[1]) || q[2] < 0 || q[2] >= q[1].length) problems.push(`question ${i}: answer index out of range`); });
    if (problems.length) { console.error('Bench Tech content problem in chapter', c.n, problems); return; }
    c.id = 'ch' + c.n;
    c.items = c.items.map(([id, t, d, a, s]) => ({ id, t, d, a, s: s || 'slides' }));
    c.q = c.q || []; c.order = c.order || [];
    this.chapters.push(c);
    this.chapters.sort((a, b) => a.n - b.n);
  },
  byId(id) { return this.chapters.find(c => c.id === id); },
  item(id) { for (const c of this.chapters) { const it = c.items.find(x => x.id === id); if (it) return { c, it }; } return null; }
};
if (typeof module !== 'undefined') module.exports = BT;
