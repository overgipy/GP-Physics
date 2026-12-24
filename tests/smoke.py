"""逐頁冒煙測試（手機視窗 375px）：橫向溢出、console 錯誤、按鈕可點、canvas 有繪製、連結有效。

用法： python3 tests/smoke.py            # 全部頁面
       python3 tests/smoke.py oscillation projectile
"""
import sys, pathlib, re
from common import *

CANVAS_JS = """() => [...document.querySelectorAll('canvas')].map(c => {
  const r = c.getBoundingClientRect(); const vis = r.width > 4 && r.height > 4 && getComputedStyle(c).display !== 'none' && c.offsetParent !== null;
  let painted = null;
  try { const t = document.createElement('canvas'); t.width = 64; t.height = 64; const x = t.getContext('2d');
        x.drawImage(c, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; const seen = new Set();
        for (let i = 0; i < d.length; i += 4) seen.add(d[i] + ',' + d[i+1] + ',' + d[i+2] + ',' + d[i+3]);
        painted = seen.size > 1; } catch (e) { painted = 'err:' + e.message; }
  return { id: c.id || c.className || '(無 id)', vis, painted, w: Math.round(r.width) }; })"""

OVERFLOW_JS = """() => { const de = document.documentElement; const w = window.innerWidth;
  const bad = []; if (de.scrollWidth > w + 1) { for (const e of document.querySelectorAll('body *')) {
    const r = e.getBoundingClientRect(); if (r.width && r.right > w + 1) { let p = e, clipped = false;
      while ((p = p.parentElement) && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o !== 'visible') { clipped = true; break; } }
      if (!clipped) bad.push(e.tagName + (e.id ? '#' + e.id : '') + '.' + e.className + ' right=' + Math.round(r.right)); } } }
  return { scrollWidth: de.scrollWidth, innerWidth: w, bad: bad.slice(0, 5) }; }"""

BUTTONS_JS = """() => [...document.querySelectorAll('button, .mode-btn, .preset-btn, .chip')].map((b, i) => {
  b.setAttribute('data-test-i', i); const r = b.getBoundingClientRect();
  return { i, vis: r.width > 0 && r.height > 0 && getComputedStyle(b).visibility !== 'hidden', dis: !!b.disabled,
           w: Math.round(r.width), h: Math.round(r.height), label: (b.textContent || '').trim().slice(0, 14) }; })"""

HIT_JS = """i => { const b = document.querySelector('[data-test-i="' + i + '"]'); if (!b) return 'gone';
  b.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = b.getBoundingClientRect(); if (!r.width || !r.height || b.disabled) return 'gone';
  const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return e && (e === b || b.contains(e) || e.contains(b)) ? 'ok' : 'covered by ' + (e ? e.tagName + '.' + e.className : 'null'); }"""


def check_page(ctx, page):
    fails, warns, errors = [], [], []
    pg = open_page(ctx, page, errors=errors)
    ov = pg.evaluate(OVERFLOW_JS)
    if ov["scrollWidth"] > ov["innerWidth"] + 1:
        fails.append(f"橫向溢出 scrollWidth={ov['scrollWidth']} > {ov['innerWidth']} {ov['bad']}")
    cvs = pg.evaluate(CANVAS_JS)
    for c in cvs:
        if c["vis"] and c["painted"] is not True:
            fails.append(f"canvas「{c['id']}」沒有繪製內容（{c['painted']}）")
    if page and not any(c["vis"] for c in cvs):
        warns.append("頁面上沒有可見的 canvas")
    if page == "diffraction":                      # 曾發生：畫布高度為小數時，波的下半部全黑
        for w in (360, 375, 390, 393, 402, 412, 414, 430):
            pg.set_viewport_size({"width": w, "height": 800}); pg.reload(); pg.wait_for_timeout(250)
            up, dn = pg.evaluate("""() => { const c = document.querySelector('canvas'), x = c.getContext('2d'), h = c.height - 80;
              const f = (a, b) => { const X = Math.floor(c.width * .6), d = x.getImageData(X, a, c.width - X, b - a).data; let s = 0; for (let i = 2; i < d.length; i += 4) s += d[i]; return s * 4 / d.length; };
              const m = Math.floor(h / 2); return [f(4, m - 4), f(m + 4, h - 4)]; }""")
            if abs(up - dn) > 5: fails.append(f"寬度 {w}：水波上下半部亮度不同（{up:.0f}／{dn:.0f}）")
        pg.set_viewport_size({"width": 375, "height": 740}); pg.reload(); pg.wait_for_timeout(400)
    if page == "":                                 # 首頁：搜尋與年級篩選
        n = lambda: pg.locator(".unit:visible").count()
        total = n(); pg.click('[data-g="1"]'); g1 = n(); pg.click('[data-g=""]'); pg.fill("#q", "張力"); q1 = n(); pg.fill("#q", "")
        if not (total == n() and 0 < g1 < total and 0 < q1 < total): fails.append(f"首頁篩選異常：全部 {total}、高一 {g1}、搜尋 {q1}")
        links = pg.evaluate("() => [...document.querySelectorAll('.unit')].map(a => a.getAttribute('href'))")
        for h in links:
            if not (ROOT / h).exists(): fails.append(f"首頁連結不存在：{h}")
        miss = [p for p in pages() if p and p != "quiz" and f"{p}/index.html" not in links]
        if miss: fails.append(f"首頁漏列單元：{miss}")
    btns = pg.evaluate(BUTTONS_JS)
    n_click = 0
    for b in btns:
        if not b["vis"] or b["dis"]:
            continue
        if b["h"] < 30:
            warns.append(f"按鈕「{b['label']}」高度只有 {b['h']}px（觸控偏小）")
        hit = pg.evaluate(HIT_JS, b["i"])
        if hit == "gone":
            continue
        if hit != "ok":
            fails.append(f"按鈕「{b['label']}」點不到：{hit}"); continue
        try:
            pg.locator(f'[data-test-i="{b["i"]}"]').click(timeout=1500); n_click += 1
        except Exception as e:
            # 點了前一顆之後這顆被隱藏或停用屬正常互動，不算失敗
            st = pg.evaluate("""i => { const b = document.querySelector('[data-test-i="' + i + '"]'); if (!b) return 'gone';
                 const r = b.getBoundingClientRect(); return (b.disabled || !r.width) ? 'hidden' : 'visible'; }""", b["i"])
            if st == "visible":
                fails.append(f"按鈕「{b['label']}」點擊失敗：{str(e).splitlines()[0][:80]}")
    pg.wait_for_timeout(300)
    ov2 = pg.evaluate(OVERFLOW_JS)
    if ov2["scrollWidth"] > ov2["innerWidth"] + 1:
        fails.append(f"操作後橫向溢出 scrollWidth={ov2['scrollWidth']} {ov2['bad']}")
    # 本地連結與資源
    for attr, sel in (("href", "a[href], link[href]"), ("src", "script[src]")):
        for v in pg.evaluate(f"() => [...document.querySelectorAll('{sel}')].map(e => e.getAttribute('{attr}'))"):
            if re.match(r"^(https?:|#|mailto:|javascript:)", v or "#"):
                continue
            target = (ROOT / page / v.split("#")[0].split("?")[0])
            if target.is_dir():
                target = target / "index.html"
            if not target.exists():
                fails.append(f"連結失效：{v}")
    for e in errors:
        if "net::ERR" in e or "Failed to load resource" in e:
            warns.append("外部資源載入失敗（CDN？）：" + e[:90])
        else:
            fails.append(e[:200])
    pg.close()
    return fails, warns, n_click, len([c for c in cvs if c["vis"]])


def main():
    sel = arg_pages(sys.argv[1:])
    bad = 0
    with browser_context(mobile=True) as ctx:
        for p in sel:
            fails, warns, n, nc = check_page(ctx, p)
            name = p or "(首頁)"
            print(f"{'✗' if fails else '✓'} {name:28s} 按鈕 {n:3d} 顆、canvas {nc}")
            for f in fails: print("     ✗", f)
            for w in dict.fromkeys(warns): print("     ⚠", w)
            bad += bool(fails)
    print(f"\n冒煙測試：{len(sel) - bad}/{len(sel)} 頁通過")
    sys.exit(1 if bad else 0)

if __name__ == "__main__":
    main()
