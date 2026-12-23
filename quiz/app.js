// 畫面與作答流程。狀態都放在 S（純 JSON），題目由 Engine 產生。
{
  const SIM = 'https://overgipy.github.io/GP-Physics/', $ = s => document.querySelector(s), app = $('#app'), ch = BANK[0], LV = { 1: '基礎', 2: '進階' };
  const SIMN = { 'newton-second-law': '牛頓第二定律實驗', elevator: '電梯中的視重', friction: '摩擦係數的測定', atwood: '阿特午機與連體運動', oscillation: '彈簧振子與單擺', 'conical-pendulum': '錐動擺', 'force-table': '三力平衡：力桌實驗' };
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
  const TY = ['觀念', '計算', '圖表', '實驗', '題組'];
  let S = { view: 'home', set: Object.assign({ lv: [1, 2], ty: [...TY], sec: [...ch.secs], n: 10 }, load('lj-set2', {})), qs: [], i: 0, sel: -1, done: false, log: [], rv: 0, rq: null };
  let notes = load('lj-review', {});
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const pool = () => ch.items.filter(x => S.set.lv.includes(x.lv) && S.set.ty.includes(x.type) && S.set.sec.includes(x.sec));
  const btn = (a, v, t, on) => `<button data-a="${a}" data-v="${v}" ${on === undefined ? '' : `aria-pressed="${on}"`}>${t}</button>`;
  const sim = q => q.sim ? `<p style="margin-top:14px"><a href="${SIM}${q.sim}/" target="_blank" rel="noopener">到模擬實驗動手看看：${SIMN[q.sim]}</a></p>` : '';
  const HOW = { multi: '選出所有正確的敘述', fill: '輸入數值，可取到小數第二位', force: '點選所有作用力，箭頭會畫在圖上', order: '依序點選，點第一名、第二名……；再點一次可取消', step: '點選最早出錯的步驟', pic: '點選正確的圖形' };
  const isSet = q => q.kind === 'multi' || q.kind === 'force';
  const fig = (q, sel, done) => {                       // 受力圖：把選到的力畫上去
    if (q.kind !== 'force') return q.fig;
    const a = q.opts.map((o, i) => { const on = sel.includes(i); return on || done && o.ok ? Fig.arrow(o.ar, done ? (o.ok ? '#00e676' : '#ff6b84') : '#ffcc00', 'ABCDE'[i]) : ''; }).join('');
    return q.fig.replace('<g class="arrs"></g>', `<g>${a}</g>`);
  };
  const card = (q, sel, done) => `<section class="q"><div class="m dim"><span>${q.id}　${q.sec}${q.part ? `・第 ${q.part}/${q.of} 小題` : ''}</span><span>${KIND[q.kind]}・${LV[q.lv]}</span></div>${q.stem ? `<div class="stem"><p>${q.stem}</p>${q.fig}</div>` : ''}<p class="t">${q.q}</p>${q.stem ? '' : fig(q, sel, done)}${HOW[q.kind] && !done ? `<p class="how">${HOW[q.kind]}</p>` : ''}</section>`;
  const opts = (q, sel, done, all) => {
    if (q.kind === 'fill') return `<div class="in"><input id="fillin" inputmode="decimal" autocomplete="off" aria-label="答案" placeholder="答案" value="${esc(sel)}" ${done ? 'disabled' : ''}><span>${q.u}</span></div>`;
    const rk = q.kind === 'order' && done ? Engine.rank(q) : null;
    return `<div class="os ${q.kind === 'pic' ? 'pics' : ''}">${q.opts.map((o, i) => {
      const on = Array.isArray(sel) ? sel.includes(i) : sel === i, pos = q.kind === 'order' ? sel.indexOf(i) + 1 : 0; let c = '', sub = '';
      if (done) { if (rk) { const p = rk.indexOf(i) + 1; c = p === pos ? 'ok' : 'no'; sub = `正確名次：第 ${p}`; } else { c = o.ok ? (isSet(q) && !on ? 'miss' : 'ok') : on ? 'no' : ''; if (isSet(q)) sub = (o.ok ? '○ ' : '✕ ') + o.why; } }
      return `<button data-a="sel" data-v="${i}" aria-pressed="${on}" ${done ? 'disabled' : ''} class="${c}">${q.kind === 'order' ? `<i class="bx" style="font-style:normal">${pos || ''}</i>` : q.kind === 'multi' ? `<i class="bx" style="font-style:normal">${on ? '✓' : ''}</i>` : `<b>${q.kind === 'step' ? '步驟 ' + (i + 1) : 'ABCDE'[i]}</b>`}<span>${o.t}${sub ? `<small>${sub}</small>` : ''}</span></button>`; }).join('')}</div>`;
  };
  // 正解的文字說法，用於回饋與錯題清單
  const right = q => q.kind === 'fill' ? `${+q.ans.toFixed(2)} ${q.u}` : q.kind === 'order' ? Engine.rank(q).map((i, k) => `（${k + 1}）${q.opts[i].t}`).join('<br>') : isSet(q) ? q.opts.filter(o => o.ok).map(o => o.t).join('；') : q.kind === 'pic' ? '圖 ' + 'ABCD'[q.opts.findIndex(o => o.ok)] : q.kind === 'step' ? '步驟 ' + (q.opts.findIndex(o => o.ok) + 1) : q.opts.find(o => o.ok).t;
  const mine = (q, s) => q.kind === 'fill' ? `${esc(s)} ${q.u}` : q.kind === 'order' ? '<br>' + s.map((i, k) => `（${k + 1}）${q.opts[i].t}`).join('<br>') : isSet(q) ? s.map(i => q.opts[i].t).join('；') : q.kind === 'pic' ? '圖 ' + 'ABCD'[s] : q.kind === 'step' ? '步驟 ' + (s + 1) : q.opts[s].t;

  const V = {
    home() {
      const p = pool(), s = S.set, best = load('lj-hist', []);
      return `<div class="hd"><h1>${ch.title}</h1><p class="dim">${ch.book}　${ch.items.length} 種題型。有單選、多選、填充、畫受力圖、排序、選圖、找錯誤和題組。</p></div>
      <section class="f"><h2>範圍</h2><div class="secs">${ch.secs.map((x, i) => btn('sec', i, `<span>${x}</span><span class="dim">${ch.items.filter(t => t.sec === x).length} 種題型</span>`, s.sec.includes(x))).join('')}</div></section>
      <section class="f"><h2>題目類型</h2><div class="row">${TY.map(x => btn('ty', x, x, s.ty.includes(x))).join('')}</div></section>
      <section class="f"><h2>難度</h2><div class="row">${[1, 2].map(x => btn('lv', x, LV[x], s.lv.includes(x))).join('')}</div></section>
      <section class="f"><h2>題數</h2><div class="row">${[5, 10, 20, 40].map(x => btn('n', x, x + ' 題', s.n === x)).join('')}</div></section>
      <button class="go" data-a="start" ${p.length ? '' : 'disabled'}>${p.length ? `開始作答（${p.length} 種題型中抽 ${s.n} 題）` : '這個組合沒有題目，請多選一項'}</button>
      ${best.length ? `<p class="dim" style="margin-top:14px">最近成績：${best.slice(-5).map(b => `${b[0]}/${b[1]}`).join('、')}</p>` : ''}
      <p class="dim" style="margin:14px 0">重力加速度一律取 10 m/s²。</p>
      ${location.hash !== '#review' ? '' : `<details open><summary>給老師：審題模式</summary><p class="dim">逐一檢視每種題型的題目、選項、迷思說明與解析，標記通過或待修改。紀錄只存在這台裝置。</p><p style="margin:12px 0">${btn('review', '', '進入審題模式')}</p></details>`}`;
    },
    quiz() {
      const q = S.qs[S.i], j = S.done ? Engine.judge(q, S.sel) : null;
      return card(q, S.sel, S.done) + opts(q, S.sel, S.done) +
        (S.done ? `<section class="fb" role="status"><h2 style="color:var(${j.ok ? '--g' : '--r'})">${j.ok ? '答對了' : '還沒答對'}</h2>${j.ok ? (q.kind === 'step' ? `<h3>錯在哪裡</h3><p>${j.why}</p>` : '') : `${j.why ? `<h3>你的答案錯在哪裡</h3><p>${j.why}</p>` : ''}<h3>正解</h3><p>${right(q)}${q.kind === 'step' ? '。' + q.opts.find(o => o.ok).why : ''}</p>`}<h3>原理</h3><p>${q.why[0]}</p><h3>推理</h3><p>${q.why[1]}</p>${sim(q)}</section><button class="go" data-a="next">${S.i + 1 < S.qs.length ? '下一題' : '看結果'}</button>`
          : `<button class="go" id="chk" data-a="check" ${Engine.ready(q, S.sel) ? '' : 'disabled'}>確認答案</button>`);
    },
    end() {
      const n = S.log.length, k = S.log.filter(x => x.ok).length, w = S.log.map((x, i) => [x, S.qs[i]]).filter(x => !x[0].ok), ids = new Set(w.map(x => x[1].id));
      const by = ch.secs.map(s => [s, S.qs.map((q, i) => q.sec === s ? S.log[i].ok : null).filter(x => x !== null)]).filter(x => x[1].length);
      return `<div class="hd"><p class="sc">${k}<span style="font-size:28px;color:var(--dim)"> / ${n}</span></p><p style="margin-top:12px">${w.length ? `答錯 ${w.length} 題。先看下面的說明，再換新題目重練。` : '全部答對。'}</p></div>
      <section class="f"><h2>各範圍答對題數</h2>${by.map(([s, l]) => { const a = l.filter(Boolean).length; return `<div class="pb"><span>${s}</span><div><i style="width:${a / l.length * 100}%"></i></div><span>${a}/${l.length}</span></div>`; }).join('')}</section>
      ${w.length ? `<section class="f"><h2>錯題</h2>${w.map(([x, q]) => { const y = Engine.judge(q, x.sel).why; return `<details><summary>${q.name}${q.part ? `（第 ${q.part} 小題）` : ''}</summary>${q.stem ? `<p>${q.stem}</p>` : ''}<p>${q.q}</p>${fig(q, x.sel, true)}${q.kind === 'pic' ? opts(q, x.sel, true) : ''}<ul><li>你的答案：${mine(q, x.sel)}${y ? '。' + y : ''}</li><li>正解：${right(q)}</li><li>${q.why[1]}</li></ul></details>`; }).join('')}</section><button class="go" data-a="redo">換新題目重練 ${ids.size} 種錯誤題型</button>` : ''}
      <div class="row" style="margin-top:12px">${btn('start', '', '同範圍再來一回')}${btn('home', '', '重新選範圍')}</div>`;
    },
    review() {
      const it = ch.items[S.rv], m = notes[it.id] || {}, d = Object.values(notes);
      const one = q => { const ro = q.kind === 'fill' ? q.ans.toFixed(2) * 1 : q.kind === 'order' ? Engine.rank(q) : isSet(q) ? q.opts.map((o, i) => o.ok ? i : -1).filter(i => i >= 0) : q.opts.findIndex(o => o.ok);
        const wr = q.kind === 'fill' ? q.miss.map(x => [`${+x[0].toFixed(2)} ${q.u}`, x[1]]) : ['one', 'pic', 'step'].includes(q.kind) ? q.opts.map((o, i) => [q.kind === 'one' ? o.t : q.kind === 'pic' ? '圖 ' + 'ABCD'[i] : '步驟 ' + (i + 1), o.ok ? (o.why || '') : o.why, o.ok]).filter(x => x[1]) : [];
        return card(q, ro, true) + opts(q, ro, true) + `<section class="fb">${wr.length ? `<h3 style="margin-top:0">${q.kind === 'fill' ? '會辨識的常見錯誤答案' : '各選項說明'}</h3><ul>${wr.map(x => `<li><b>${x[0]}</b>　${x[1]}</li>`).join('')}</ul>` : ''}<h3>原理</h3><p>${q.why[0]}</p><h3>推理</h3><p>${q.why[1]}</p>${sim(q)}</section>`; };
      return `<div class="hd"><h1 style="font-size:28px">${it.id}　${it.name}</h1><p class="dim">通過 ${d.filter(x => x.s === 'ok').length}　待修改 ${d.filter(x => x.s === 'fix').length}　共 ${ch.items.length} 種題型</p></div>` + S.rq.map(one).join('') +
        `<div class="st">${btn('re', '', '換一組題目')}<div class="row">${btn('mark', 'ok', '通過', m.s === 'ok')}${btn('mark', 'fix', '待修改', m.s === 'fix')}</div>
        <label class="dim" for="note">修改意見<textarea id="note" placeholder="例如：題幹改成……">${esc(m.t || '')}</textarea></label>
        <div class="row">${btn('rv', -1, '上一型')}${btn('rv', 1, '下一型')}</div>${btn('copy', '', '複製所有審題意見')}<p id="msg" class="dim" role="status"></p></div>`;
    }
  };
  const draw = top => {
    app.innerHTML = V[S.view]();
    $('#back').hidden = S.view === 'home';
    const n = S.view === 'quiz' ? [S.i + 1, S.qs.length] : S.view === 'review' ? [S.rv + 1, ch.items.length] : null;
    $('#prog').textContent = n ? `${n[0]} / ${n[1]}` : ''; $('#fill').style.width = n ? n[0] / n[1] * 100 + '%' : 0;
    if (top) scrollTo(0, 0);
  };
  const begin = qs => { Object.assign(S, { view: 'quiz', qs, i: 0, sel: Engine.blank(qs[0]), done: false, log: [] }); draw(1); };
  const tog = (k, v) => { const a = S.set[k]; S.set[k] = a.includes(v) ? a.filter(x => x !== v) : [...a, v]; };
  const reroll = () => { S.rq = Engine.make(ch.items[S.rv]); };
  const act = {
    sec: v => { tog('sec', ch.secs[v]); }, ty: v => tog('ty', v), lv: v => tog('lv', +v), n: v => { S.set.n = +v; },
    start: () => { begin(Engine.draw(pool(), S.set.n)); return 1; },
    redo: () => { const ids = [...new Set(S.log.map((x, i) => x.ok ? 0 : S.qs[i].id).filter(Boolean))]; begin(ids.flatMap(id => Engine.make(ch.items.find(x => x.id === id)))); return 1; },
    sel: v => { v = +v; S.sel = Array.isArray(S.sel) ? (S.sel.includes(v) ? S.sel.filter(x => x !== v) : [...S.sel, v]) : v; }, home: () => { S.view = 'home'; draw(1); return 1; },
    check: () => { S.done = true; S.log.push({ sel: S.sel, ok: Engine.judge(S.qs[S.i], S.sel).ok }); draw(); $('.fb').scrollIntoView({ block: Array.isArray(S.sel) ? 'end' : 'nearest' }); return 1; },
    next: () => { if (S.i + 1 < S.qs.length) { S.i++; S.sel = Engine.blank(S.qs[S.i]); S.done = false; } else { S.view = 'end'; save('lj-hist', [...load('lj-hist', []), [S.log.filter(x => x.ok).length, S.log.length]].slice(-30)); } draw(1); return 1; },
    review: () => { S.view = 'review'; reroll(); draw(1); return 1; }, re: reroll,
    rv: v => { S.rv = (S.rv + +v + ch.items.length) % ch.items.length; reroll(); draw(1); return 1; },
    mark: v => { const id = ch.items[S.rv].id, m = notes[id] || {}; notes[id] = { ...m, s: m.s === v ? '' : v }; save('lj-review', notes); },
    copy: () => { const t = ch.items.filter(x => notes[x.id]?.s || notes[x.id]?.t).map(x => `${x.id} ${x.name}：${{ ok: '通過', fix: '待修改' }[notes[x.id].s] || '未標記'}${notes[x.id].t ? '。' + notes[x.id].t : ''}`).join('\n'), say = s => { $('#msg').textContent = s; };
      if (!t) say('目前還沒有任何標記或意見。'); else (navigator.clipboard?.writeText(t) ?? Promise.reject()).then(() => say('已複製，可以直接貼給 Claude 修改。'), () => { $('#msg').innerHTML = '這裡無法自動複製，請長按選取：<br>' + esc(t).replace(/\n/g, '<br>'); }); return 1; }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const { a, v } = b.dataset; if (act[a](v)) return;
    save('lj-set2', S.set); draw(); document.querySelector(`[data-a="${a}"][data-v="${v}"]`)?.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'fillin' && !$('#chk').disabled) act.check(); });
  addEventListener('hashchange', () => { if (S.view === 'home') draw(); });
  $('#back').onclick = () => act.home();
  document.addEventListener('input', e => { if (e.target.id === 'fillin') { S.sel = e.target.value; $('#chk').disabled = !Engine.ready(S.qs[S.i], S.sel); } if (e.target.id === 'note') { const id = ch.items[S.rv].id; notes[id] = { ...notes[id], t: e.target.value }; save('lj-review', notes); } });
  const hot = window.claude?.hot; hot?.snapshot?.(() => S);
  const boot = d => { if (d?.view) S = d; draw(); };
  hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
