/* Bench Tech: app shell, router and study modes. Content comes from js/ch/*.js (BT) and js/drills.js (DRILLS). */
'use strict';
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const app = $('#app');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/(^|[\s(])\*(.+?)\*(?=[\s).,;:]|$)/g, '$1<i>$2</i>');
  const shuffle = DRILLS.shuffle;
  const CH = BT.chapters;
  const pad2 = n => String(n).padStart(2, '0');

  function paras(list) {
    let out = '', ul = [], ol = [];
    const flush = () => {
      if (ul.length) { out += `<ul>${ul.map(li => `<li>${md(li)}</li>`).join('')}</ul>`; ul = []; }
      if (ol.length) { out += `<ol>${ol.map(li => `<li>${md(li)}</li>`).join('')}</ol>`; ol = []; }
    };
    list.forEach(p => {
      if (p.startsWith('- ')) { if (ol.length) flush(); ul.push(p.slice(2)); }
      else if (/^\d+\. /.test(p)) { if (ul.length) flush(); ol.push(p.replace(/^\d+\. /, '')); }
      else { flush(); out += `<p>${md(p)}</p>`; }
    });
    flush();
    return out;
  }

  /* ---------- saved progress ---------- */
  const KEY = 'benchtech.v1';
  const blank = () => ({ v: 1, m: {}, cards: {}, prac: {}, best: {}, order: {}, drills: {}, xp: 0, theme: '' });
  let S = (() => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return Object.assign(blank(), s); } catch (e) { /* storage blocked */ } return blank(); })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* progress lasts this visit */ } };
  const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);

  /* ---------- progress math ---------- */
  const known = id => S.m[id] === 2;
  const solved = id => !!S.prac[id];
  function stats(c) {
    const n = c.items.length;
    const sheet = c.items.filter(i => known(i.id)).length / n;
    const prac = c.items.filter(i => solved(i.id)).length / n;
    const test = (S.best[c.id] || 0) >= 80 ? 1 : 0;
    const parts = [sheet, prac, test].concat(c.order.length ? [c.order.filter(o => S.order[o.id]).length / c.order.length] : []);
    return { sheet, prac, test, best: S.best[c.id], pct: Math.round(parts.reduce((a, b) => a + b, 0) / parts.length * 100) };
  }
  const meter = (pct, label) => `<span class="meter" role="img" aria-label="${esc(label || pct + '% complete')}">${Array.from({ length: 10 }, (_, i) => `<i class="${pct >= (i + 1) * 10 ? 'on' : pct > i * 10 ? 'half' : ''}"></i>`).join('')}</span>`;

  /* ---------- chrome ---------- */
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2000); }
  function addXP(n) { S.xp += n; save(); renderXP(); }
  function renderXP() { $('#xp').textContent = `${S.xp} XP`; }
  function applyTheme() {
    const sys = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    const t = S.theme || sys;
    document.documentElement.dataset.theme = t;
    $('#themebtn').innerHTML = icon(t === 'dark' ? 'sun' : 'moon');
    $('#themebtn').setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }
  $('#themebtn').onclick = () => { S.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; save(); applyTheme(); };
  function setTitle(t) { document.title = t ? `${t} · Bench Tech` : 'Bench Tech: PC hardware & system maintenance study'; }

  /* ---------- search ---------- */
  const sIn = $('#search'), sOut = $('#searchres');
  sIn.addEventListener('input', () => {
    const q = sIn.value.trim().toLowerCase();
    if (q.length < 2) { sOut.hidden = true; sOut.innerHTML = ''; return; }
    const hits = [];
    CH.forEach(c => c.items.forEach(it => { if ((it.t + ' ' + it.d).toLowerCase().includes(q)) hits.push({ c, it }); }));
    sOut.innerHTML = hits.length ? hits.slice(0, 10).map(h => `<li><a href="#/ch/${h.c.n}/sheet/${h.it.id}"><b>${esc(h.it.t)}</b><small>Ch ${pad2(h.c.n)} · ${esc(h.c.short)}</small></a></li>`).join('') : '<li class="none">No match. Try a part name like "SATA" or "DDR4".</li>';
    sOut.hidden = false;
  });
  sOut.addEventListener('click', e => { if (e.target.closest('a')) { sOut.hidden = true; sIn.value = ''; } });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== sIn && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); sIn.focus(); }
    if (e.key === 'Escape' && document.activeElement === sIn) { sIn.value = ''; sOut.hidden = true; sIn.blur(); }
    if (view && view.key) view.key(e);
  });

  /* ---------- router ---------- */
  let view = null;
  function route() {
    const p = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    view = null;
    $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === (p[0] || 'home')));
    const c = p[0] === 'ch' && BT.byId('ch' + p[1]);
    if (c) chapterView(c, p[2] || 'sheet', p[3]);
    else if (p[0] === 'drills') drillsView(p[1]);
    else if (p[0] === 'progress') progressView();
    else homeView();
    if (!(c && p[3])) window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', route);

  /* ---------- home ---------- */
  function nextUp() {
    for (const c of CH) {
      const s = stats(c);
      if (s.sheet < 1) return { c, mode: 'sheet', label: 'Review sheet' };
      if (s.prac < 1) return { c, mode: 'practice', label: 'Practice' };
      if (c.order.some(o => !S.order[o.id])) return { c, mode: 'order', label: 'Step order' };
      if (!s.test) return { c, mode: 'test', label: 'Chapter test' };
    }
    return null;
  }
  const chTile = c => { const s = stats(c); return `<a class="bin" href="#/ch/${c.n}">
      <span class="bin-label"><span class="bin-num">CH ${pad2(c.n)}</span>${s.test ? `<span class="tag pass">${icon('check')}Passed</span>` : ''}</span>
      <span class="bin-body"><span class="bin-ic">${icon(c.icon)}</span><span><b>${esc(c.short)}</b><small>${c.items.length} items${c.order.length ? ` · ${c.order.length} step drill${c.order.length > 1 ? 's' : ''}` : ''}</small></span></span>
      ${meter(s.pct, `${c.short}: ${s.pct}% complete`)}</a>`; };
  function homeView() {
    setTitle('');
    const nx = nextUp(), total = CH.reduce((a, c) => a + c.items.length, 0), passed = CH.filter(c => stats(c).test).length;
    app.innerHTML = `<div class="page">
      <section class="hero">
        <div><p class="eyebrow">NST 105 · System Maintenance</p><h1>Every review sheet, on the bench.</h1>
        <p class="lead">${CH.length} chapters and ${total} review items, answered from the class slides. Study the sheet, drill the cards, practice until it sticks, then pass each chapter test.</p></div>
        <div class="hero-card"><div class="hc-row"><span>Chapters passed</span><b>${passed}/${CH.length}</b></div>${meter(Math.round(passed / CH.length * 100), `${passed} of ${CH.length} chapters passed`)}
          ${nx ? `<a class="btn primary" href="#/ch/${nx.c.n}/${nx.mode}">${icon('arrow')}${esc(nx.label)}: Ch ${pad2(nx.c.n)} ${esc(nx.c.short)}</a>` : `<p class="muted">Every chapter passed. Keep the cards fresh.</p>`}</div>
      </section>
      <h2 class="shelf">Chapters</h2>
      <div class="bins">${CH.map(chTile).join('')}</div>
      <h2 class="shelf">Bench drills <span class="muted">· endless, never the same twice</span></h2>
      <div class="bins drills">${DRILLS.list.map(d => `<a class="bin" href="#/drills/${d.id}"><span class="bin-label"><span class="bin-num">DRILL</span>${S.drills[d.id] ? `<span class="tag">${S.drills[d.id].first || 0} clean</span>` : ''}</span><span class="bin-body"><span class="bin-ic">${icon(d.icon)}</span><span><b>${esc(d.title)}</b><small>${esc(d.sub)}</small></span></span></a>`).join('')}</div>
      <p class="fine">Items tagged <b>Slides</b> are answered from the class PowerPoints. <b>Check your notes</b> items aren't covered in the slides, so compare them with the textbook. Progress is saved in this browser only.</p>
    </div>`;
  }

  /* ---------- chapter ---------- */
  const MODES = [['sheet', 'Review sheet', 'sheet'], ['cards', 'Flashcards', 'cards'], ['practice', 'Practice', 'target'], ['order', 'Step order', 'steps'], ['test', 'Chapter test', 'badge']];
  function chapterView(c, mode, arg) {
    if (!MODES.some(m => m[0] === mode) || (mode === 'order' && !c.order.length)) mode = 'sheet';
    setTitle(`Ch ${c.n} ${c.short}`);
    const s = stats(c), due = dueCards(c).length, i = CH.indexOf(c), prev = CH[i - 1], next = CH[i + 1];
    const count = { sheet: `${c.items.filter(x => known(x.id)).length}/${c.items.length}`, cards: due ? `${due} due` : '', practice: `${Math.round(s.prac * 100)}%`, order: `${c.order.filter(o => S.order[o.id]).length}/${c.order.length}`, test: s.best !== undefined ? `best ${s.best}%` : '' };
    app.innerHTML = `<div class="chap">
      <nav class="side" aria-label="Chapter ${c.n} sections">
        <div class="side-head"><span class="bin-ic">${icon(c.icon)}</span><div><small>CH ${pad2(c.n)} · ${c.items.length} review items</small><b>${esc(c.title)}</b></div></div>
        <ul class="modes">${MODES.filter(m => m[0] !== 'order' || c.order.length).map(m => `<li><a href="#/ch/${c.n}/${m[0]}" class="${m[0] === mode ? 'on' : ''}" ${m[0] === mode ? 'aria-current="page"' : ''}>${icon(m[2])}<span>${m[1]}</span><em>${count[m[0]]}</em></a></li>`).join('')}</ul>
        ${mode === 'sheet' ? `<ol class="toc">${c.items.map(x => `<li><a href="#/ch/${c.n}/sheet/${x.id}" class="${known(x.id) ? 'done' : ''}">${esc(x.t)}</a></li>`).join('')}</ol>` : ''}
        <div class="side-foot">${prev ? `<a href="#/ch/${prev.n}">${icon('back')}Ch ${pad2(prev.n)}</a>` : '<a href="#/">' + icon('back') + 'Bench</a>'}${next ? `<a href="#/ch/${next.n}">Ch ${pad2(next.n)}${icon('arrow')}</a>` : ''}</div>
      </nav>
      <div class="main" id="main"></div></div>`;
    ({ sheet: sheetMode, cards: cardsMode, practice: practiceMode, order: orderMode, test: testMode })[mode](c, $('#main'), arg);
  }

  /* Review sheet */
  function sheetMode(c, body, arg) {
    body.innerHTML = `<div class="pad">
      <div class="mode-head"><h2>Ch ${c.n}: ${esc(c.title)}</h2><p class="muted">${esc(c.blurb)}</p></div>
      ${c.note ? `<div class="note">${icon('bulb')}<p><b>Heads up:</b> ${md(c.note)}</p></div>` : ''}
      <div class="bar"><label class="switch"><input type="checkbox" id="recall"><span></span>Recall mode</label><small class="muted" id="known">${c.items.filter(x => known(x.id)).length}/${c.items.length} marked "Got it"</small></div>
      ${c.items.map((it, i) => `<article class="item card" id="t-${it.id}" tabindex="-1">
        <h3><span class="num">${i + 1}</span>${esc(it.t)}</h3>
        <div class="ans prose">${paras(it.a)}</div>
        <button type="button" class="btn ghost showbtn" data-act="show">${icon('eye')}Show answer</button>
        <div class="item-foot"><span class="src ${it.s}">${it.s === 'gen' ? 'Check your notes' : 'Slides'}</span>
          <span class="row"><button class="btn mini ${S.m[it.id] === 1 ? 'bad' : ''}" type="button" data-act="mark" data-id="${it.id}" data-v="1">Again</button><button class="btn mini ${known(it.id) ? 'good' : ''}" type="button" data-act="mark" data-id="${it.id}" data-v="2">${icon('check')}Got it</button></span></div>
      </article>`).join('')}
      <div class="nextbar"><a class="btn primary" href="#/ch/${c.n}/practice">${icon('target')}Practice this chapter</a></div></div>`;
    const rc = $('#recall', body);
    rc.onchange = () => { body.classList.toggle('recall', rc.checked); $$('.item', body).forEach(x => x.classList.remove('shown')); };
    body.classList.remove('recall');
    body.onclick = e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'show') b.closest('.item').classList.add('shown');
      if (b.dataset.act === 'mark') {
        const id = b.dataset.id, v = +b.dataset.v, was = known(id); S.m[id] = v; save();
        $$('button', b.parentNode).forEach(x => x.classList.remove('good', 'bad')); b.classList.add(v === 2 ? 'good' : 'bad');
        if (v === 2 && !was) addXP(2);
        $$(`.toc a[href$="/${id}"]`).forEach(a => a.classList.toggle('done', v === 2));
        $('#known', body).textContent = `${c.items.filter(x => known(x.id)).length}/${c.items.length} marked "Got it"`;
      }
    };
    if (arg) { const t = $(`#t-${arg}`); if (t) { t.scrollIntoView({ block: 'start' }); t.focus({ preventScroll: true }); t.classList.add('flash'); } }
  }

  /* Flashcards (spaced: Again → today, Good → next box, Easy → skip a box) */
  const GAPS = [0, 1, 3, 7, 14, 30];
  const dueCards = c => c.items.filter(it => { const k = S.cards[it.id]; return !k || k.due <= today(); });
  function cardsMode(c, body) {
    let q = shuffle(dueCards(c)), flipped = false, done = 0;
    const head = `<div class="mode-head"><h2>Flashcards</h2><p class="muted">Say the answer out loud, flip, then be honest. Cards you know come back later; misses come back today. Space flips, 1-3 rate.</p></div>`;
    function draw() {
      if (!q.length) { body.innerHTML = `<div class="pad">${head}<div class="empty card">${icon('check')}<h3>${done ? `${done} cards reviewed` : 'Nothing due right now'}</h3><p class="muted">Come back tomorrow, or drill the whole deck anyway.</p><div class="row"><button class="btn" type="button" data-act="all">Drill all ${c.items.length}</button><a class="btn primary" href="#/ch/${c.n}/practice">${icon('target')}Practice</a></div></div></div>`; return; }
      const it = q[0]; flipped = false;
      body.innerHTML = `<div class="pad">${head}<p class="muted small">${q.length} left</p>
        <button type="button" class="flash card" data-act="flip" aria-live="polite"><span class="fside">${esc(it.t)}</span><span class="fback" hidden><b>${md(it.d)}</b></span><small class="muted">${icon('eye')}Tap to flip</small></button>
        <div class="row rate" hidden><button class="btn bad" type="button" data-act="r" data-v="0"><kbd>1</kbd>Again</button><button class="btn" type="button" data-act="r" data-v="1"><kbd>2</kbd>Good</button><button class="btn good" type="button" data-act="r" data-v="2"><kbd>3</kbd>Easy</button></div></div>`;
    }
    function flip() { if (flipped) return; flipped = true; $('.fback', body).hidden = false; $('.flash small', body).hidden = true; $('.rate', body).hidden = false; }
    function rate(v) {
      if (!flipped) return;
      const it = q.shift(), k = S.cards[it.id] || { box: 0, due: 0 };
      if (v === 0) { k.box = 0; k.due = today(); q.push(it); } else { k.box = Math.min(GAPS.length - 1, k.box + v); k.due = today() + GAPS[k.box]; done++; addXP(1); }
      S.cards[it.id] = k; save(); draw();
    }
    body.onclick = e => { const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'flip') flip(); if (b.dataset.act === 'r') rate(+b.dataset.v); if (b.dataset.act === 'all') { q = shuffle(c.items); draw(); } };
    view = { key: e => { if (e.key === ' ' && $('.flash', body)) { e.preventDefault(); flip(); } if (['1', '2', '3'].includes(e.key)) rate(+e.key - 1); } };
    draw();
  }

  /* Question bank: scenario questions written per chapter, plus generated term ⇄ definition questions */
  function genQ(c, it, form) {
    const others = shuffle(c.items.filter(x => x !== it && x.d !== it.d && x.t !== it.t)).slice(0, 3);
    if (form === 'def') return { key: it.id, item: it, text: `Which term matches this?\n“${it.d}”`, opts: [it, ...others].map(x => ({ label: x.t, why: `That's ${x.t}: ${x.d}` })), ans: 0, hint: '' };
    return { key: it.id, item: it, text: `What is **${it.t}**?`, opts: [it, ...others].map(x => ({ label: x.d, why: `That describes ${x.t}.` })), ans: 0, hint: '' };
  }
  const scenQ = (c, q, i) => ({ key: `${c.id}:q${i}`, text: q[0], opts: q[1].map((o, k) => ({ label: o, why: (q[4] || [])[k] || '' })), ans: q[2], hint: q[3], item: c.items.find(x => x.id === q[5]) });
  const formFor = it => it.t.length > 48 ? 'term' : Math.random() < .5 ? 'def' : 'term';
  function bank(c) { return c.q.map((q, i) => scenQ(c, q, i)).concat(c.items.map(it => genQ(c, it, formFor(it)))); }
  function mix(q) { const order = shuffle(q.opts.map((_, i) => i)); return Object.assign({}, q, { opts: order.map(i => q.opts[i]), ans: order.indexOf(q.ans) }); }
  const qHTML = (q, n, total, noHints) => `<div class="q card">
      <p class="q-tag">Question ${n} of ${total}</p>
      <h3 class="q-text">${q.text.split('\n').map(md).join('<br>')}</h3>
      <div class="opts" role="group" aria-label="Answer choices">${q.opts.map((o, k) => `<button type="button" class="opt" data-act="pick" data-o="${k}"><kbd>${k + 1}</kbd><span>${md(o.label)}</span></button>`).join('')}</div>
      <div class="fb" id="fb" aria-live="polite"></div>
      <div class="row q-row">${!noHints && q.hint ? `<button class="btn" type="button" data-act="hint">${icon('bulb')}Hint</button>` : ''}</div></div>`;

  /* Practice: a wrong pick says what it actually is; after two misses the answer is shown and you pick it yourself */
  function practiceMode(c, body) {
    let qs = bank(c);
    const fresh = qs.filter(q => !S.prac[q.key]);
    qs = shuffle(fresh.length >= 8 ? fresh : qs).slice(0, 15).map(mix);
    let pos = 0, wrong = 0, done = false, first = 0;
    const head = `<div class="mode-head"><h2>Practice</h2><p class="muted">15 questions at a time, unsolved ones first. A wrong pick tells you what that choice really is. After two misses the right answer is shown, and you still pick it yourself. Keys 1-4 pick.</p></div>`;
    function draw() {
      if (pos >= qs.length) {
        const all = c.items.filter(i => solved(i.id)).length;
        body.innerHTML = `<div class="pad">${head}<div class="empty card">${icon('target')}<h3>${first}/${qs.length} on the first try</h3><p class="muted">${all}/${c.items.length} review items solved so far in this chapter.</p><div class="row"><button class="btn" type="button" data-act="again">Another round</button><a class="btn primary" href="#/ch/${c.n}/${c.order.length ? 'order' : 'test'}">${c.order.length ? icon('steps') + 'Step order' : icon('badge') + 'Chapter test'}</a></div></div></div>`;
        return;
      }
      wrong = 0; done = false;
      body.innerHTML = `<div class="pad">${head}<div class="dots">${qs.map((_, k) => `<i class="${k < pos ? 'on' : k === pos ? 'cur' : ''}"></i>`).join('')}</div>${qHTML(qs[pos], pos + 1, qs.length)}</div>`;
    }
    function pick(k, btn) {
      if (done || btn.disabled) return;
      const q = qs[pos];
      if (k === q.ans) {
        done = true; btn.classList.add('right'); $$('.opt', body).forEach(o => { o.disabled = true; });
        const isFirst = !wrong, was = S.prac[q.key];
        S.prac[q.key] = isFirst ? 'first' : (was || 'retry'); save();
        if (isFirst) first++;
        $('#fb', body).innerHTML = `<div class="good-fb">${icon('check')}<p><b>${isFirst ? 'First try.' : 'Got there.'}</b>${q.item && !q.text.startsWith('What is') ? ` ${md(q.item.t)}: ${md(q.item.d)}` : ''}</p></div>`;
        $('.q-row', body).innerHTML = `<button class="btn primary" type="button" data-act="next">Next ${icon('arrow')}</button>`;
        $('[data-act="next"]', body).focus();
        addXP(was ? 1 : isFirst ? 5 : 2);
      } else {
        wrong++; btn.classList.add('wrong'); btn.disabled = true;
        const it = q.item;
        $('#fb', body).innerHTML = `<div class="bad-fb">${icon('x')}<p><b>Not this one.</b> ${md(q.opts[k].why || 'That doesn\'t fit.')}</p></div>${it ? `<p class="reread">${icon('sheet')}Reread: <a href="#/ch/${c.n}/sheet/${it.id}">${esc(it.t)}</a></p>` : ''}`;
        if (wrong >= 2) {
          $$('.opt', body)[q.ans].classList.add('reveal');
          $('#fb', body).insertAdjacentHTML('beforeend', `<div class="reveal-fb">${icon('bulb')}<p><b>Here's the answer:</b> ${md(q.opts[q.ans].label)}${q.hint ? `<br><span class="muted">${md(q.hint)}</span>` : ''}<br>Pick it to move on. It stays unsolved until you get it on the first try.</p></div>`);
        }
      }
    }
    body.onclick = e => { const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'pick') pick(+b.dataset.o, b);
      if (b.dataset.act === 'hint') { $('#fb', body).insertAdjacentHTML('beforeend', `<div class="hint">${icon('bulb')}<p><b>Hint:</b> ${md(qs[pos].hint)}</p></div>`); b.disabled = true; }
      if (b.dataset.act === 'next') { pos++; draw(); }
      if (b.dataset.act === 'again') practiceMode(c, body); };
    view = { key: e => { const n = +e.key; if (n >= 1 && n <= 4 && !done) { const b = $$('.opt', body)[n - 1]; if (b) pick(n - 1, b); } if (e.key === 'Enter' && done && $('[data-act="next"]', body) && document.activeElement.tagName !== 'BUTTON') { pos++; draw(); } } };
    draw();
  }

  /* Step order: tap the steps of a procedure in order; two misses on a step highlights it */
  function orderMode(c, body, arg) {
    const pickList = () => `<div class="pad"><div class="mode-head"><h2>Step order</h2><p class="muted">Procedures from the review sheets, shuffled. Tap them back into order.</p></div><div class="list">${c.order.map(o => `<a class="row-link card" href="#/ch/${c.n}/order/${o.id}">${icon('steps')}<span><b>${esc(o.t)}</b><small>${o.steps.length} steps${S.order[o.id] === 'first' ? ' · clean run' : S.order[o.id] ? ' · done' : ''}</small></span>${icon('arrow')}</a>`).join('')}</div></div>`;
    const L = c.order.find(o => o.id === arg) || (c.order.length === 1 ? c.order[0] : null);
    if (!L) { body.innerHTML = pickList(); return; }
    let pool, placed, miss, total;
    const head = `<div class="mode-head"><h2>${esc(L.t)}</h2><p class="muted">${esc(L.intro || 'Tap the steps in order.')} A wrong tap says whether that step comes earlier or later. After two misses on the same step it's highlighted, and you tap it yourself.</p></div>`;
    function reset() { pool = shuffle(L.steps.map((_, i) => i)); placed = 0; miss = 0; total = 0; draw(); }
    function draw() {
      if (placed >= L.steps.length) {
        const clean = total === 0, was = S.order[L.id];
        S.order[L.id] = clean ? 'first' : (was || 'done'); save(); addXP(!was ? (clean ? 10 : 5) : 1);
        body.innerHTML = `<div class="pad">${head}<ol class="placed card">${L.steps.map(x => `<li>${md(x)}</li>`).join('')}</ol><div class="empty card">${icon('check')}<h3>All ${L.steps.length} steps in order</h3><p class="muted">${clean ? 'No misses. That procedure is yours.' : `${total} miss${total === 1 ? '' : 'es'} on the way. Run it again until it's clean.`}</p><div class="row"><button class="btn" type="button" data-act="again">Shuffle and go again</button>${c.order.length > 1 ? `<a class="btn" href="#/ch/${c.n}/order">Other procedures</a>` : ''}<a class="btn primary" href="#/ch/${c.n}/test">${icon('badge')}Chapter test</a></div></div></div>`;
        return;
      }
      body.innerHTML = `<div class="pad">${head}
        ${placed ? `<ol class="placed card">${L.steps.slice(0, placed).map(x => `<li>${md(x)}</li>`).join('')}</ol>` : ''}
        <div class="q card pickcard"><h3 class="q-text">What comes ${placed ? 'next' : 'first'}? <span class="muted">Step ${placed + 1} of ${L.steps.length}</span></h3>
        <div class="fb" id="fb" aria-live="polite"></div>
        <div class="opts">${pool.map(i => `<button type="button" class="opt" data-act="step" data-i="${i}"><span>${md(L.steps[i])}</span></button>`).join('')}</div></div></div>`;
    }
    body.onclick = e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'again') { reset(); return; }
      if (b.dataset.act !== 'step' || b.disabled) return;
      const i = +b.dataset.i;
      if (i === placed) { pool = pool.filter(x => x !== i); placed++; miss = 0; draw(); const pc = $('.pickcard', body); if (pc) { pc.scrollIntoView({ block: 'start' }); const f = $('.opt', pc); if (f) f.focus({ preventScroll: true }); } return; }
      miss++; total++; b.classList.add('wrong'); b.disabled = true;
      $('#fb', body).innerHTML = `<div class="bad-fb">${icon('x')}<p><b>Not yet.</b> That step comes ${i < placed ? 'earlier' : 'later'}.</p></div>`;
      if (miss >= 2) {
        const rb = $(`.opt[data-i="${placed}"]`, body); if (rb) rb.classList.add('reveal');
        $('#fb', body).insertAdjacentHTML('beforeend', `<div class="reveal-fb">${icon('bulb')}<p><b>Next step:</b> ${md(L.steps[placed])}<br>Tap it to place it.</p></div>`);
      }
    };
    reset();
  }

  /* Chapter test: one pick per question, no hints, and the answers are never shown */
  function testMode(c, body) {
    const n = Math.min(20, c.items.length + c.q.length);
    const intro = () => { body.innerHTML = `<div class="pad"><div class="mode-head"><h2>Chapter test</h2></div><div class="card test-intro"><span class="stamp ${(S.best[c.id] || 0) >= 80 ? 'on' : ''}">${icon('badge')}<small>${(S.best[c.id] || 0) >= 80 ? 'Passed' : 'Not yet'}</small></span><div>
      <p><b>${n} questions</b> from the whole chapter. One pick each, no hints, and the right answers aren't shown, just like the real thing. <b>80%</b> passes.</p>
      <p class="muted">At the end you get your score and the topics to review.${S.best[c.id] !== undefined ? ` Best so far: ${S.best[c.id]}%.` : ''}</p>
      <button class="btn primary" type="button" data-act="go">${icon('badge')}Start the test</button></div></div></div>`; };
    let qs, pos, right, missed;
    function draw() {
      if (pos >= qs.length) return finish();
      body.innerHTML = `<div class="pad"><div class="mode-head"><h2>Chapter test</h2></div><div class="dots">${qs.map((_, k) => `<i class="${k < pos ? 'on' : k === pos ? 'cur' : ''}"></i>`).join('')}</div>${qHTML(qs[pos], pos + 1, qs.length, true)}</div>`;
    }
    function finish() {
      const pct = Math.round(right / qs.length * 100), pass = pct >= 80, was = S.best[c.id] || 0;
      S.best[c.id] = Math.max(was, pct); save(); addXP(pass && was < 80 ? 25 : 3);
      const topics = Array.from(new Set(missed.filter(Boolean)));
      body.innerHTML = `<div class="pad"><div class="mode-head"><h2>Chapter test</h2></div><div class="card test-intro"><span class="stamp ${pass ? 'on' : ''}">${icon('badge')}<small>${pass ? 'Passed' : 'Not yet'}</small></span><div>
        <h3>${right}/${qs.length} · ${pct}%</h3><p>${pass ? 'Passed. This chapter is stamped on your bench.' : 'Not quite 80%. Review the topics below, practice, and try again.'}</p>
        ${topics.length ? `<p class="muted">Topics to review (the test doesn't show which answer was right):</p><ul class="topics">${topics.map(it => `<li><a href="#/ch/${c.n}/sheet/${it.id}">${esc(it.t)}</a></li>`).join('')}</ul>` : ''}
        <div class="row"><button class="btn" type="button" data-act="go">Retake</button><a class="btn primary" href="#/">${icon('home')}Bench</a></div></div></div></div>`;
    }
    body.onclick = e => { const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'go') { qs = shuffle(bank(c)).slice(0, n).map(q => mix(q.item && q.key === q.item.id ? genQ(c, q.item, formFor(q.item)) : q)); pos = 0; right = 0; missed = []; draw(); }
      if (b.dataset.act === 'pick') { const q = qs[pos]; if (+b.dataset.o === q.ans) right++; else missed.push(q.item); pos++; draw(); } };
    view = { key: e => { const k = +e.key; if (qs && pos < qs.length && k >= 1 && k <= 4) { const b = $$('.opt', body)[k - 1]; if (b) b.click(); } } };
    intro();
  }

  /* ---------- bench drills ---------- */
  function drillsView(id) {
    const d = DRILLS.list.find(x => x.id === id);
    if (!d) { location.hash = '#/'; return; }
    setTitle(d.title);
    const st = S.drills[d.id] = S.drills[d.id] || { n: 0, first: 0 };
    let p, wrong, hints, done;
    app.innerHTML = `<div class="page narrow"><a class="back" href="#/">${icon('back')}Bench</a><div class="mode-head"><p class="eyebrow">Bench drill${d.ch ? ` · Ch ${pad2(d.ch)}` : ''}</p><h2>${esc(d.title)}</h2><p class="muted">${esc(d.intro)}</p></div><p class="muted small" id="tally"></p><div id="drill"></div></div>`;
    const host = $('#drill');
    const tally = () => { $('#tally').textContent = `${st.first} solved clean · ${st.n} attempted`; };
    function draw() {
      p = d.gen(); wrong = 0; hints = 0; done = false; tally();
      if (p.mc) { p.opts = shuffle(p.opts); host.innerHTML = `<div class="q card"><h3 class="q-text">${md(p.q)}</h3><div class="opts">${p.opts.map((o, k) => `<button type="button" class="opt" data-act="pick" data-o="${k}"><kbd>${k + 1}</kbd><span>${md(o)}</span></button>`).join('')}</div><div class="fb" id="fb" aria-live="polite"></div><div class="row q-row"><button class="btn" type="button" data-act="hint">${icon('bulb')}Hint</button></div></div>`; return; }
      host.innerHTML = `<div class="q card"><h3 class="q-text">${md(p.q)}</h3><form class="typed" data-act="sub" autocomplete="off"><input id="ans" class="mono" inputmode="${d.id === 'numbers' ? 'text' : 'decimal'}" spellcheck="false" autocapitalize="off" aria-label="Your answer"><span class="unit">${esc(p.unit)}</span><button class="btn primary" type="submit">Check</button></form><div class="fb" id="fb" aria-live="polite"></div><div class="row q-row"><button class="btn" type="button" data-act="hint">${icon('bulb')}Hint</button></div></div>`;
      $('#ans').focus();
    }
    function win() {
      done = true; st.n++; const clean = !wrong && !hints; if (clean) st.first++; save(); addXP(clean ? 3 : 1); tally();
      $('#fb').innerHTML = `<div class="good-fb">${icon('check')}<p><b>${clean ? 'Clean.' : 'Got it.'}</b> ${md(p.why)}</p></div>`;
      $('.q-row').innerHTML = `<button class="btn primary" type="button" data-act="next">Next ${icon('arrow')}</button>`; $('[data-act="next"]').focus();
    }
    function miss(what) {
      wrong++;
      $('#fb').innerHTML = `<div class="bad-fb">${icon('x')}<p><b>Not ${esc(what)}.</b> ${wrong >= 2 && hints < 2 && !p.mc ? 'Try a hint.' : 'Check your work.'}</p></div>`;
      if (p.mc ? wrong >= 2 : wrong >= 2 && hints >= 2) {
        if (p.mc) $$('.opt', host)[p.opts.indexOf(p.a[0])].classList.add('reveal');
        $('#fb').insertAdjacentHTML('beforeend', `<div class="reveal-fb">${icon('bulb')}<p><b>Here's the answer:</b> ${md(p.a[0])} ${esc(p.unit || '')}<br><span class="muted">${md(p.why)}</span><br>${p.mc ? 'Pick it' : 'Type it in'} to move on.</p></div>`);
      }
    }
    host.onclick = e => { const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'pick' && !done && !b.disabled) { if (p.opts[+b.dataset.o] === p.a[0]) { b.classList.add('right'); $$('.opt', host).forEach(o => { o.disabled = true; }); win(); } else { b.classList.add('wrong'); b.disabled = true; miss('that one'); } }
      if (b.dataset.act === 'hint') { hints = Math.min(2, hints + 1); $('#fb').insertAdjacentHTML('beforeend', `<div class="hint">${icon('bulb')}<p><b>Hint ${hints}:</b> ${md(p.hints[hints - 1])}</p></div>`); if (hints === 2) b.disabled = true; const a = $('#ans'); if (a) a.focus(); }
      if (b.dataset.act === 'next') draw(); };
    host.onsubmit = e => { e.preventDefault(); if (done) return; const a = $('#ans'); if (!a.value.trim()) return; if (DRILLS.check(p, a.value)) { a.readOnly = true; a.classList.add('ok'); win(); } else { a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake'); miss(`"${a.value.trim()}"`); a.select(); } };
    view = { key: e => { if (p && p.mc && !done) { const n = +e.key; if (n >= 1 && n <= 4) { const b = $$('.opt', host)[n - 1]; if (b) b.click(); } } } };
    draw();
  }

  /* ---------- progress ---------- */
  function progressView() {
    setTitle('Progress');
    app.innerHTML = `<div class="page"><div class="mode-head"><p class="eyebrow">Progress</p><h2>Your bench log</h2><p class="muted">${S.xp} XP earned. Saved in this browser only.</p></div>
      <div class="card tablewrap"><table class="prog"><thead><tr><th scope="col">Chapter</th><th scope="col">Sheet</th><th scope="col">Practice</th><th scope="col">Test best</th><th scope="col">Overall</th></tr></thead><tbody>
      ${CH.map(c => { const s = stats(c); return `<tr><th scope="row"><a href="#/ch/${c.n}">Ch ${pad2(c.n)} ${esc(c.short)}</a></th><td>${Math.round(s.sheet * 100)}%</td><td>${Math.round(s.prac * 100)}%</td><td>${s.best !== undefined ? s.best + '%' : '–'}${s.test ? ' ✓' : ''}</td><td>${meter(s.pct)}</td></tr>`; }).join('')}
      </tbody></table></div>
      <div class="row"><button class="btn ghost" type="button" id="reset">Reset all progress</button></div></div>`;
    $('#reset').onclick = e => { const b = e.target.closest('button'); if (b.dataset.sure) { const th = S.theme; S = blank(); S.theme = th; save(); renderXP(); progressView(); toast('Progress reset'); } else { b.dataset.sure = 1; b.textContent = 'Tap again to erase everything'; } };
  }

  /* ---------- start ---------- */
  $$('.nav a').forEach(a => a.insertAdjacentHTML('afterbegin', icon(a.dataset.icon)));
  $('#brand').insertAdjacentHTML('afterbegin', icon('logo'));
  applyTheme(); renderXP();
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme);
  route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
