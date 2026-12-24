/* 李捷物理實驗室 — shared/mobile-text.js
   手機上讓圖（canvas）裡的字看得清楚。

   問題：圖以 760～840 px 寬繪製，手機上縮成約 340 px，12 px 的字只剩不到 5 px。
   做法：畫布被明顯縮小時（手機、窄視窗），
     1. 字級低於 MIN_PX（螢幕上的實際大小）就自動放大到 MIN_PX；
     2. 字若超出畫布邊緣，往內移；整行太長就縮到放得下；
     3. 放大後若與同一張圖上先畫的字重疊，上下（必要時左右）挪開；
        太密的灰色刻度數字就省略不畫；
     4. 縮得很小的圖，直軸名稱改成橫寫放在圖的左上方，不和刻度擠在一起；
     5. 字的外圍加一圈深色，壓在線條上也看得清楚。
   電腦和投影時畫布幾乎沒有縮小，不會有任何改變。
   要在頁面自己的程式之前載入；單元的繪圖程式不需要修改。 */
(function () {
    'use strict';
    const MIN_PX = 11;          // 圖內文字在手機螢幕上的最小字級（CSS px）
    const FLOOR_PX = 9;         // 整行太長時，最多縮到這個大小
    const MIN_SHRINK = 1.2;     // 畫布縮小超過這個倍數才啟用
    const P = CanvasRenderingContext2D.prototype;
    const fontDesc = Object.getOwnPropertyDescriptor(P, 'font');
    const rawFill = P.fillText, rawStroke = P.strokeText, rawRect = P.fillRect, rawClear = P.clearRect;
    const info = new WeakMap(); // canvas → { ratio, at, labels, last }

    function getInfo(cv) {
        let o = info.get(cv);
        if (!o) { o = { ratio: 1, at: -1e9, labels: [], shift: new Map(), pending: false }; info.set(cv, o); }
        const now = Date.now();
        if (Math.abs(now - o.at) > 400) { const w = cv.clientWidth; o.ratio = w > 4 ? cv.width / w : 1; o.at = now; }
        return o;
    }
    const scaleOf = t => Math.hypot(t.a, t.b) || 1;

    // 設定字型時就放大，這樣 measureText 量到的寬度也會跟著變
    Object.defineProperty(P, 'font', {
        configurable: true, enumerable: true,
        get() { return fontDesc.get.call(this); },
        set(v) {
            const cv = this.canvas;
            if (cv && cv.isConnected) {
                const o = getInfo(cv);
                if (o.ratio > MIN_SHRINK) {
                    const need = MIN_PX * o.ratio / scaleOf(this.getTransform());
                    v = String(v).replace(/(\d+(?:\.\d+)?)px/, (m, n) => +n < need ? need.toFixed(1) + 'px' : m);
                }
            }
            fontDesc.set.call(this, v);
        }
    });

    const newFrame = cv => { const o = info.get(cv); if (o) o.labels.length = 0; };
    // 整張圖被重新塗底＝新的一格，清掉上一格的文字位置
    function covers(ctx, w, h) { const t = ctx.getTransform(); return Math.abs(w * t.a) >= ctx.canvas.width * .95 && Math.abs(h * t.d) >= ctx.canvas.height * .95; }
    P.fillRect = function (x, y, w, h) { if (info.has(this.canvas) && covers(this, w, h)) newFrame(this.canvas); return rawRect.apply(this, arguments); };
    P.clearRect = function (x, y, w, h) { if (info.has(this.canvas) && covers(this, w, h)) newFrame(this.canvas); return rawClear.apply(this, arguments); };

    window.LabNarrow = ctx => getInfo(ctx.canvas).ratio > MIN_SHRINK;   // 單元可用來判斷「現在是手機版的小圖」

    /* 圖內的多行說明：手機上改放到圖的下方，用一般網頁文字顯示。
       LabNotes(ctx, [[文字, 顏色], …]) 回傳 true 表示已放到圖外，圖內就不必再畫。 */
    window.LabNotes = (ctx, lines) => {
        const cv = ctx.canvas, host = cv.parentElement; let box = host.nextElementSibling && host.nextElementSibling.classList.contains('lab-notes') ? host.nextElementSibling : null;
        if (!window.LabNarrow(ctx)) { if (box) box.hidden = true; return false; }
        if (!box) { box = document.createElement('div'); box.className = 'lab-notes'; host.after(box); }
        box.hidden = false;
        const key = JSON.stringify(lines);
        if (box.dataset.key !== key) { box.dataset.key = key; box.replaceChildren(...lines.map(([s, col]) => { const d = document.createElement('div'); d.textContent = s; d.style.color = col; return d; })); }
        return true;
    };

    // 顏色 → 是否為灰色（刻度）、是否為亮色（需要深色外圍）
    const tone = c => { const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(c); if (!m) return { gray: false, light: false };
        const v = m.slice(1, 4).map(h => parseInt(h, 16)), hi = Math.max(...v), lo = Math.min(...v); return { gray: hi - lo < 60 && hi < 200, light: hi > 100 }; };
    const NUM = /^[−\-+]?[\d.,]+[°%]?$/;

    const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

    P.fillText = function (s, x, y, maxW) {
        const cv = this.canvas, o = cv && cv.isConnected ? getInfo(cv) : null, str = String(s);
        if (!o || o.ratio <= MIN_SHRINK || !str.trim()) return rawFill.apply(this, arguments);
        if (!o.pending) { o.pending = true; Promise.resolve().then(() => { o.pending = false; o.labels.length = 0; }); }
        let t = this.getTransform();
        // 逆時針轉 90° 的直軸名稱：小圖上改為橫寫，放在刻度右邊、圖的上緣
        if (t.b < 0 && Math.abs(t.a) < 1e-3 && o.ratio > 2 && t.e < cv.width * .08) {
            const near = o.labels.filter(l => l.x0 < cv.width * .12 && l.x1 < cv.width * .3 && NUM.test(l.s));
            const left = near.length ? Math.max(...near.map(l => l.x1)) + 8 * o.ratio : 40 * o.ratio, top = Math.min(cv.height * .3, 34 * o.ratio);
            this.save(); this.setTransform(1, 0, 0, 1, 0, 0); this.textAlign = 'left'; this.font = fontDesc.get.call(this).replace(/[\d.]+px/, (MIN_PX * o.ratio).toFixed(1) + 'px');
            this.fillText(str, left, top); this.restore(); return;
        }
        if (Math.abs(t.b) > .02 * scaleOf(t) || t.a <= 0) return rawFill.apply(this, arguments);  // 旋轉的字（軸名）不動

        const W = cv.width, H = cv.height, k = t.a, pad = 3 * o.ratio;
        const old = this.font; let m = this.measureText(str), w = m.width * k;
        const room = W - 2 * pad;
        if (w > room) {                                                     // 太長：縮到放得下，但不小於 FLOOR_PX
            const px = parseFloat(/([\d.]+)px/.exec(old)[1]), low = FLOOR_PX * o.ratio / k;
            fontDesc.set.call(this, old.replace(/[\d.]+px/, Math.max(px * room / w, Math.min(px, low)).toFixed(1) + 'px'));
            m = this.measureText(str); w = m.width * k;
        }
        const X = t.e + x * k, Y = t.f + y * t.d;
        const box = { x0: X - m.actualBoundingBoxLeft * k, x1: X + m.actualBoundingBoxRight * k, y0: Y - m.actualBoundingBoxAscent * t.d, y1: Y + m.actualBoundingBoxDescent * t.d };
        let dx = 0, dy = 0;
        const tn = tone(String(this.fillStyle));
        const outside = box.x1 < 0 || box.x0 > W || box.y1 < 0 || box.y0 > H;   // 本來就在畫面外的（例如已飛走的物體）不拉回來
        if (!outside) {
            if (box.x1 > W - pad) dx = W - pad - box.x1;
            if (box.x0 + dx < pad) dx = pad - box.x0;
            if (box.y1 > H - pad) dy = H - pad - box.y1;
            if (box.y0 + dy < pad) dy = pad - box.y0;
            const h = box.y1 - box.y0, gap = o.ratio * 1.5;
            const at = (ex, ey) => ({ x0: box.x0 + dx + ex, x1: box.x1 + dx + ex, y0: box.y0 + dy + ey - gap / 2, y1: box.y1 + dy + ey + gap / 2 });
            const free = b => b.x0 >= 0 && b.x1 <= W && b.y0 >= 0 && b.y1 <= H && !o.labels.some(l => hit(b, l));
            const twin = o.labels.some(l => l.s === str && Math.abs(l.x0 - box.x0) < 6 && Math.abs(l.y0 - box.y0) < 6);  // 描邊、陰影重畫同一個字
            if (!twin && !free(at(0, 0))) {
                if (tn.gray && NUM.test(str)) { if (this.font !== old) fontDesc.set.call(this, old); return; }   // 太密的刻度：省略
                const key = str.replace(/[\d.\-−]+/g, '#') + '|' + Math.round(x / 60), prev = o.shift.get(key);
                let best = prev && free(at(prev[0], prev[1])) ? prev : null;     // 盡量沿用上一格的位置，避免跳動
                if (!best) {
                    const up = [], step = h * .25;
                    // 擋到的字在上面就先往下找，在下面就先往上找，這樣多行文字的順序不會顛倒
                    const me = at(0, 0), who = o.labels.find(l => hit(me, l)), sgn = who && who.y0 + who.y1 > me.y0 + me.y1 + 1 ? -1 : 1;
                    for (let i = 1; i <= 10; i++) up.push([0, sgn * i * step]);
                    for (let i = 1; i <= 10; i++) up.push([0, -sgn * i * step]);
                    for (let i = 1; i <= 8; i++) for (const j of [0, 1, -1, 2, -2]) up.push([i * h * .6, j * h * .6], [-i * h * .6, j * h * .6]);
                    best = up.find(p => free(at(p[0], p[1]))) || null;
                }
                if (best) { dx += best[0]; dy += best[1]; o.shift.set(key, best); }
            }
            o.labels.push({ s: str, x0: box.x0 + dx, x1: box.x1 + dx, y0: box.y0 + dy, y1: box.y1 + dy });
        }
        if (tn.light) {                                                     // 深色外圍
            this.save(); this.setLineDash([]); this.lineJoin = 'round'; this.lineWidth = 3 * o.ratio / k; this.strokeStyle = 'rgba(8,10,15,.8)'; this.shadowBlur = 0;
            rawStroke.call(this, str, x + dx / k, y + dy / t.d); this.restore();
        }
        const r = rawFill.call(this, str, x + dx / k, y + dy / t.d);
        if (this.font !== old) fontDesc.set.call(this, old);
        return r;
    };
})();
