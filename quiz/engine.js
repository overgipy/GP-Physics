// 出題引擎：可重現的亂數、選項洗牌、抽題、評分。
const BANK = [];
const KIND = { one: '單選', multi: '多選', fill: '填充', force: '受力圖', order: '排序', step: '找錯誤', pic: '選圖' };
const Engine = (() => {
  const rng = seed => { let a = seed >>> 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    return { f, int: (a, b) => a + Math.floor(f() * (b - a + 1)), pick: l => l[Math.floor(f() * l.length)], mix: l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; } }; };
  const seed = () => Math.floor(Math.random() * 2 ** 31);
  // 將題庫的寫法整理成統一格式；無法成題時回傳 null，由 make 換一組數字
  const build = (o, r, asFill) => {
    const q = { kind: o.kind || (o.pic ? 'pic' : 'one'), q: o.q, fig: o.fig || '', why: o.why, ans: o.ans, u: o.u || '', v: o.v };
    if (q.kind === 'fill') { if (!(o.ans > 0)) return null; q.miss = o.miss.filter(m => Math.abs(m[0] - o.ans) > .02 * o.ans); return q; }
    if (q.kind === 'multi') { const k = r.int(2, Math.min(3, o.yes.length)); q.opts = r.mix([...r.mix(o.yes).slice(0, k).map(x => ({ t: x[0], why: x[1], ok: true })), ...r.mix(o.no).slice(0, 5 - k).map(x => ({ t: x[0], why: x[1] }))]); return q; }
    if (q.kind === 'force') { q.opts = r.mix(o.list); return q; }
    if (q.kind === 'order') { if (o.items.length < 4 || new Set(o.items.map(x => x.key)).size < 4) return null; q.opts = r.mix(o.items); return q; }
    if (q.kind === 'step') { q.opts = o.steps.map((t, i) => ({ t, ok: i === o.wrong, why: i === o.wrong ? o.fix : i > o.wrong ? '這一步是沿用前面的錯誤，並不是最早出錯的地方。' : '這一步是正確的。' })); return q; }
    const seen = new Set([o.ok]), bad = o.bad.filter(b => !seen.has(b[0]) && seen.add(b[0]));
    if (bad.length < 3) return null;
    if (asFill && o.ans !== undefined && Math.abs(o.ans - +o.ans.toFixed(2)) < 1e-9) return { ...q, kind: 'fill', u: o.ok.split(' ').slice(1).join(' '), miss: bad.map(b => [parseFloat(b[0]), b[1]]).filter(m => Math.abs(m[0] - o.ans) > .02 * o.ans) };
    q.opts = r.mix([{ t: o.ok, ok: true, why: '' }, ...bad.slice(0, 3).map(b => ({ t: b[0], why: b[1] }))]);
    return q;
  };
  // 回傳陣列：一般題 1 題，題組為多題
  const make = (it, s = seed(), asFill = false) => {
    for (let k = 0; k < 60; k++) {
      const r = rng(s + k * 7919), o = it.make(r), ps = (o.parts || [o]).map(p => p.zero ? null : build(p, r, asFill));
      if (ps.some(p => !p)) continue;
      return ps.map((p, i) => ({ id: it.id, sec: it.sec, type: it.type, lv: it.lv, name: it.name, sim: it.sim, stem: o.stem || '', part: o.parts ? i + 1 : 0, of: ps.length, tries: k, ...p, fig: o.parts ? o.fig || '' : p.fig }));
    }
    throw Error('無法產生題目 ' + it.id);
  };
  const draw = (items, count) => {                       // 題型輪完一遍才會重複；數值題有一部分改成填充
    const r = rng(seed()); let out = [], guard = 0;
    while (out.length < count && guard++ < 60) for (const it of r.mix(items)) {
      const q = make(it, seed(), r.f() < .35);
      if (out.length + q.length <= count) out.push(...q);
      if (out.length >= count) break;
    }
    return out;
  };
  const rank = q => q.opts.map((o, i) => i).sort((a, b) => q.opts[b].key - q.opts[a].key);
  const judge = (q, sel) => {
    if (q.kind === 'fill') { const x = parseFloat(String(sel).replace(/[，,\s]/g, '')), near = (a, b) => Math.abs(a - b) <= Math.max(.0051, .01 * Math.abs(b)); return { ok: near(x, q.ans), why: q.miss.find(m => near(x, m[0]))?.[1] || '' }; }
    if (q.kind === 'multi' || q.kind === 'force') return { ok: q.opts.every((o, i) => !!o.ok === sel.includes(i)), why: '' };
    if (q.kind === 'order') return { ok: rank(q).every((x, i) => x === sel[i]), why: '' };
    return { ok: !!q.opts[sel].ok, why: q.opts[sel].why };
  };
  const ready = (q, sel) => q.kind === 'fill' ? /\d/.test(sel) && isFinite(parseFloat(sel)) : q.kind === 'order' ? sel.length === q.opts.length : q.kind === 'multi' || q.kind === 'force' ? sel.length > 0 : sel >= 0;
  const blank = q => q.kind === 'fill' ? '' : ['multi', 'force', 'order'].includes(q.kind) ? [] : -1;
  return { rng, make, draw, judge, rank, ready, blank };
})();
