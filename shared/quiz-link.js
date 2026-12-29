/* 李捷物理實驗室 — shared/quiz-link.js
   在「公式與教學提示」卡片最下面加上兩個入口：題庫對應單元、YouTube 頻道。
   新增單元時在 MAP 加一行：資料夾名稱 → [題庫代碼, 主題名稱]。
   代碼規則見題庫 src/engine/deeplink.js（英文代號＝變化題主題，gs＝學測專區主題）。 */
(function () {
    'use strict';
    const QUIZ = 'https://overgipy.github.io/physics-quiz/', CHANNEL = 'https://www.youtube.com/@overgipy';
    const MAP = {
        'newton-second-law': ['A', '受力與三大定律'], 'force-table': ['KJ', '移動平衡：共點力'], friction: ['B', '摩擦力與斜面'], 'conical-pendulum': ['E', '圓周運動'],
        'elastic-collision': ['M', '彈性碰撞'], 'pendulum-collision': ['M', '彈性碰撞'], 'vector-decomposition': ['KJ', '移動平衡：共點力'], projectile: ['KF,KG', '水平拋射與斜向拋射'],
        oscillation: ['D', '彈力與簡諧運動'], 'rigid-rotation': ['S', '角動量'], atwood: ['C', '連接體與滑輪'], elevator: ['A', '受力與三大定律'], kepler: ['H', '克卜勒行星運動'],
        'static-equilibrium': ['KK', '力矩與轉動平衡'], 'ball-race': ['X', '保守力與力學能守恆'], brachistochrone: ['X', '保守力與力學能守恆'],
        'gas-molecules': ['F,V', '理想氣體與氣體動力論'], calorimetry: ['gs6.2', '學測：熱與能量'], 'heat-engine': ['gs6.2', '學測：熱與能量'],
        'wave-graphs': ['WA', '波動與聲波'], diffraction: ['WD', '水波的反射、折射、干涉與繞射'], 'n-slit': ['OE', '光的本質與雙狹縫干涉'], 'fft-diffraction': ['OF', '單狹縫繞射'], 'thin-film': ['OE', '光的本質與雙狹縫干涉'],
        'speaker-interference': ['WD', '水波的反射、折射、干涉與繞射'], 'standing-wave': ['WC', '駐波與共鳴'], doppler: ['gs5.4', '學測：都卜勒效應'], refraction: ['OA,OB', '光的折射與全反射'], 'lens-mirror': ['OD', '薄透鏡與光學儀器'],
        'electric-field': ['SC', '電場、等位線與電力線'], 'dc-circuit': ['IB,IC', '電阻的串並聯與電池'], 'wire-magnetic-field': ['MA', '電流產生的磁場'], 'current-balance': ['MB', '載流導線所受的磁力'],
        'charged-particle': ['MC,MD', '帶電粒子在磁場中的運動'], cyclotron: ['MC', '帶電粒子在磁場中的圓周運動'], 'homopolar-motor': ['MB', '載流導線所受的磁力'], 'battery-train': ['MB', '載流導線所受的磁力'],
        'electromagnetic-induction': ['ME', '磁通量與冷次定律'], 'two-coils': ['ME', '磁通量與冷次定律'], 'motor-generator': ['MG', '電磁感應的應用與電磁波'], transformer: ['MG', '電磁感應的應用與電磁波'],
        'lc-circuit': ['gs4.4', '學測：電磁波'], microwave: ['gs4.4', '學測：電磁波'],
        photoelectric: ['QC', '光電效應'], bohr: ['QF', '波耳氫原子與能階'], 'radioactive-decay': ['QG', '原子核與放射性']
    };
    const CSS = '.quiz-link{box-sizing:border-box;margin:14px 0 0;padding:16px;border:2px solid #ffcc00;border-radius:12px;background:#111622;color:#f0f3f8;font-size:16px;line-height:1.6}' +
        '.quiz-link.solo{width:calc(100% - 30px);max-width:980px;margin:14px auto 24px}.quiz-link p{margin:0 0 10px}.quiz-link div{display:flex;flex-wrap:wrap;gap:10px}.quiz-link a{flex:1 1 220px;box-sizing:border-box;min-height:48px;display:flex;align-items:center;justify-content:center;padding:8px 14px;border-radius:10px;font-weight:700;text-decoration:none;text-align:center}' +
        '.quiz-link .q{background:#ffcc00;color:#1a1400}.quiz-link .y{border:2px solid #2c3749;color:#00d4ff}.quiz-link a:focus-visible{outline:3px solid #f0f3f8;outline-offset:2px}';
    function add() {
        const dir = decodeURIComponent(location.pathname).replace(/\/index\.html$/, '').split('/').filter(Boolean).pop(), m = MAP[dir];
        const title = [...document.querySelectorAll('.card-title, .xcard > h3')].filter(e => e.textContent.includes('公式與教學提示')).pop(), card = title && title.closest('.card, .xcard');
        if (!m || !card || document.querySelector('.quiz-link')) return;
        const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
        const box = document.createElement('section'), p = document.createElement('p'), row = document.createElement('div'); box.className = 'quiz-link';
        const link = (cls, href, text) => { const a = document.createElement('a'); a.className = cls; a.href = href; a.textContent = text; if (cls === 'y') { a.target = '_blank'; a.rel = 'noopener'; } row.append(a); };
        p.textContent = '看懂現象了，換你算算看。題庫主題：' + m[1];
        link('q', QUIZ + '?go=' + m[0] + '&n=5', '馬上練 5 題這個單元'); link('y', CHANNEL, '▶ 李捷物理 YouTube 頻道');
        box.append(p, row);
        // 有些單元的教學卡片只在實驗模式出現，按鈕改放頁面最下面，兩種模式都看得到
        if (card.getClientRects().length) card.append(box); else { box.classList.add('solo'); document.body.append(box); }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
