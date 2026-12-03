/* 天马 · App 外壳：大厅 → 剧集详情 → 播放器；设置 / 存档 / 图鉴 / 菜单。 */
(function () {
  'use strict';
  const S = window.Story, N = S.nodes, K = S.children, $ = id => document.getElementById(id);
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const KEY = 'mochebus-v5', NEND = S.endings.length;
  const DEF = { subs: 'std', fastRate: 2, countdown: 0, haptic: true };
  const mem = { prog: {}, ends: [], choices: {}, from: {}, last: null, saves: [null, null, null], set: Object.assign({}, DEF) };
  let noSave = false;
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (s && s.prog) { Object.assign(mem, s); if (!Array.isArray(mem.saves)) mem.saves = [null, null, null]; }
    mem.set = Object.assign({}, DEF, (s && s.set) || {});
  } catch (e) { }
  const q = new URLSearchParams(location.search);
  if (q.get('all')) { noSave = true; S.order.forEach(id => { mem.prog[id] = N[id].dur; }); S.endings.forEach(id => { if (!mem.ends.includes(id)) mem.ends.push(id); }); }
  const persist = () => { if (noSave) return; try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { } };
  const app = $('app'), disc = id => mem.prog[id] !== undefined;
  const lbl = id => S.chap(id) + ' · ' + N[id].title;
  const ago = ts => { const d = (Date.now() - ts) / 1000; return d < 60 ? '刚刚' : d < 3600 ? Math.floor(d / 60) + ' 分钟前' : d < 86400 ? Math.floor(d / 3600) + ' 小时前' : Math.floor(d / 86400) + ' 天前'; };
  const lastPlayable = () => (mem.last && N[mem.last.node] && !N[mem.last.node].end) ? mem.last : null;
  function trail() {
    const ids = []; let id = 'open';
    const seen = {}; while (id && disc(id) && !seen[id]) { seen[id] = 1; ids.push(id); const kids = (K[id] || []).filter(disc); id = kids.find(k => mem.choices[id] === k) || (kids.length === 1 ? kids[0] : null); }
    return ids;
  }

  const sv = (d, extra) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '>' + d + '</svg>';
  const I = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m8 5 12 7-12 7z"/></svg>',
    search: sv('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
    back: sv('<path d="m15 5-7 7 7 7"/>', ' stroke-width="2.2"'),
    gear: sv('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M18.5 5.5l-1.9 1.9M7.4 16.6l-1.9 1.9"/>'),
    home: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 3 10.5V21h6.2v-6h5.6v6H21V10.5z"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4.2"/><path d="M3.8 21c.6-4.4 4-6.6 8.2-6.6s7.6 2.2 8.2 6.6z"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>',
    save: sv('<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'),
    refresh: sv('<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/>', ' stroke-width="2.1"'),
    lock: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 10V8a5 5 0 0 1 10 0v2h1.5v11h-13V10zm2 0h6V8a3 3 0 0 0-6 0z"/></svg>',
    share: sv('<path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7"/>'),
    plus: sv('<path d="M12 5v14M5 12h14"/>', ' stroke-width="2.2"'),
    cc: sv('<rect x="3" y="5" width="18" height="14" rx="4.5"/><path d="M10.2 10.1a2.3 2.3 0 1 0 0 3.8M16.2 10.1a2.3 2.3 0 1 0 0 3.8"/>', ' stroke-width="1.9"'),
    ff: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.5 5.5v13l8-6.5zM12 5.5v13l8-6.5z"/></svg>',
    timer: sv('<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 2.8h5"/>', ' stroke-width="1.9"'),
    vib: sv('<rect x="8" y="3.5" width="8" height="17" rx="2.5"/><path d="M4.5 8v8M19.5 8v8M2 10.5v3M22 10.5v3"/>', ' stroke-width="1.9"'),
    book: sv('<path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M8.5 9h6M8.5 12.5h6"/>', ' stroke-width="1.9"')
  };

  /* ---------- 缩略图 ---------- */
  const thumbCache = {}, urlCache = {};
  function thumb(id) {
    if (!thumbCache[id]) { const cv = document.createElement('canvas'); cv.width = 90; cv.height = 160; Scenes.render(cv.getContext('2d'), 90, 160, N[id], N[id].dur * .45, N[id].dur * .45); thumbCache[id] = cv; }
    return thumbCache[id];
  }
  const thumbUrl = id => urlCache[id] || (urlCache[id] = thumb(id).toDataURL('image/jpeg', .8));

  /* ---------- 海报（程序绘制的关键画面） ---------- */
  const FONT = '"Helvetica Neue","PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  const rf = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const LG = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(a => g.addColorStop(a[0], a[1])); return g; };
  const RG = (c, x, y, r0, r1, st) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); st.forEach(a => g.addColorStop(a[0], a[1])); return g; };
  function glowAt(c, x, y, r, rgb, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = RG(c, x, y, 0, r, [[0, 'rgba(' + rgb + ',' + a + ')'], [1, 'rgba(' + rgb + ',0)']]); c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
  function sil(c, x, base, hh, col) {
    c.fillStyle = col; c.beginPath(); c.ellipse(x, base - hh * .9, hh * .06, hh * .075, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(x - hh * .12, base - hh * .78); c.quadraticCurveTo(x, base - hh * .84, x + hh * .12, base - hh * .78); c.lineTo(x + hh * .14, base - hh * .38); c.lineTo(x + hh * .06, base - hh * .38); c.lineTo(x + hh * .06, base); c.lineTo(x - hh * .06, base); c.lineTo(x - hh * .06, base - hh * .38); c.lineTo(x - hh * .14, base - hh * .38); c.closePath(); c.fill();
  }
  const rrp = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const ART = {
    sea(c, w, h) {
      c.fillStyle = LG(c, 0, 0, 0, h, [[0, '#4db0d0'], [.38, '#0d4a6b'], [1, '#020a14']]); c.fillRect(0, 0, w, h);
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) { const x = w * (.05 + i * .18), sp = w * (.05 + .05 * rf(i)); c.fillStyle = LG(c, 0, 0, 0, h * .8, [[0, 'rgba(190,240,255,.24)'], [1, 'rgba(190,240,255,0)']]); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + sp, 0); c.lineTo(x + sp * 3.5 - w * .15, h * .85); c.lineTo(x - sp * 2 - w * .15, h * .85); c.closePath(); c.fill(); }
      c.restore();
      for (let i = 0; i < 26; i++) { c.strokeStyle = 'rgba(220,250,255,' + (.12 + .3 * rf(i + 9)) + ')'; c.lineWidth = 1; c.beginPath(); c.arc(w * rf(i), h * (.12 + .8 * rf(i + 3)), 2 + rf(i + 5) * w * .018, 0, 7); c.stroke(); }
      glowAt(c, w * .5, h * .58, w * .55, '120,230,255', .6);
      for (let k = 1; k <= 4; k++) { c.strokeStyle = 'rgba(170,245,255,' + .42 / k + ')'; c.lineWidth = 1.4; c.beginPath(); c.arc(w * .5, h * .58, w * .075 * k, 0, 7); c.stroke(); }
      c.fillStyle = '#effdff'; c.beginPath(); c.arc(w * .5, h * .58, w * .024, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1; c.beginPath(); c.moveTo(w * .5, 0); c.lineTo(w * .5, h * .56); c.stroke();
      sil(c, w * .5, h * 1.02, h * .3, '#010509');
    },
    letter(c, w, h) {
      c.fillStyle = LG(c, 0, 0, 0, h, [[0, '#240609'], [1, '#070203']]); c.fillRect(0, 0, w, h); glowAt(c, w * .5, h * .4, w * .85, '190,30,45', .5);
      c.save(); c.translate(w * .5, h * .4); c.rotate(-.13); const ew = w * .58, eh = ew * .68;
      c.fillStyle = 'rgba(0,0,0,.45)'; rrp(c, -ew / 2 + 8, -eh / 2 + 14, ew, eh, 8); c.fill();
      c.fillStyle = LG(c, 0, -eh / 2, 0, eh / 2, [[0, '#f3e9d8'], [1, '#c9bba3']]); rrp(c, -ew / 2, -eh / 2, ew, eh, 8); c.fill();
      c.fillStyle = '#dccdb4'; c.beginPath(); c.moveTo(-ew / 2, -eh / 2); c.lineTo(0, eh * .08); c.lineTo(ew / 2, -eh / 2); c.closePath(); c.fill();
      glowAt(c, 0, eh * .08, ew * .4, '220,40,50', .7);
      c.fillStyle = RG(c, -3, eh * .05, 2, ew * .1, [[0, '#e0303d'], [1, '#8f0d18']]); c.beginPath(); c.arc(0, eh * .08, ew * .09, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,180,180,.5)'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, eh * .08, ew * .06, 0, 7); c.stroke();
      c.restore();
      for (let i = 0; i < 16; i++) { c.save(); c.translate(w * rf(i + 2), h * (.08 + .5 * rf(i + 8))); c.rotate(rf(i) * 6); c.fillStyle = 'rgba(240,225,200,' + (.15 + .3 * rf(i + 4)) + ')'; c.fillRect(-4, -6, 8 + rf(i) * 6, 11); c.restore(); }
    },
    store(c, w, h) {
      c.fillStyle = LG(c, 0, 0, 0, h, [[0, '#120c2b'], [.55, '#2b1746'], [1, '#8a4560']]); c.fillRect(0, 0, w, h);
      const x = w * .12, y = h * .26, ww = w * .76, hh = h * .36;
      glowAt(c, w * .5, y + hh * .5, w * .95, '255,175,100', .5);
      c.fillStyle = LG(c, 0, y, 0, y + hh, [[0, '#ffe5b4'], [1, '#ffab55']]); rrp(c, x, y, ww, hh, 14); c.fill();
      c.fillStyle = 'rgba(120,60,20,.35)'; for (let i = 1; i < 4; i++) c.fillRect(x + 10, y + hh * i / 4, ww - 20, 3);
      c.fillStyle = 'rgba(150,70,30,.5)'; for (let i = 0; i < 12; i++) c.fillRect(x + 16 + (i % 6) * ww * .13, y + 10 + Math.floor(i / 6) * hh * .24, ww * .08, hh * .14);
      sil(c, w * .56, y + hh, hh * .8, '#2c1409');
      c.strokeStyle = '#ff6fa8'; c.lineWidth = 3; c.shadowColor = '#ff4f94'; c.shadowBlur = 14; rrp(c, w * .3, y - h * .075, w * .4, h * .05, 10); c.stroke(); c.shadowBlur = 0;
      c.strokeStyle = 'rgba(200,215,255,.3)'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 70; i++) { const rx = w * rf(i) * 1.1, ry = h * rf(i + 40); c.moveTo(rx, ry); c.lineTo(rx - 5, ry + 18); } c.stroke();
      c.fillStyle = LG(c, 0, y + hh, 0, h, [[0, 'rgba(255,170,90,.35)'], [1, 'rgba(255,170,90,0)']]); c.fillRect(0, y + hh, w, h - y - hh);
    },
    contract(c, w, h) {
      c.fillStyle = LG(c, 0, 0, 0, h, [[0, '#1d0a26'], [.55, '#6a1f56'], [1, '#e56b95']]); c.fillRect(0, 0, w, h); glowAt(c, w * .5, h * .38, w * .75, '255,160,200', .45);
      c.strokeStyle = 'rgba(255,200,225,.35)'; c.lineWidth = 1.5; c.beginPath(); c.arc(w * .4, h * .42, w * .26, 0, 7); c.stroke(); c.beginPath(); c.arc(w * .6, h * .42, w * .26, 0, 7); c.stroke();
      sil(c, w * .36, h * .86, h * .5, '#16061a'); sil(c, w * .64, h * .86, h * .46, '#16061a');
      for (let i = 0; i < 26; i++) { c.save(); c.translate(w * rf(i + 1), h * rf(i + 20) * .85); c.rotate(rf(i) * 6); c.fillStyle = 'rgba(255,196,218,' + (.25 + .4 * rf(i + 5)) + ')'; c.beginPath(); c.ellipse(0, 0, 3 + rf(i + 3) * 5, 1.8 + rf(i + 7) * 2, 0, 0, 7); c.fill(); c.restore(); }
    },
    last(c, w, h) {
      const hz = h * .55; c.fillStyle = LG(c, 0, 0, 0, hz, [[0, '#0c1b16'], [.6, '#3b6347'], [1, '#e6cf84']]); c.fillRect(0, 0, w, hz + 2);
      glowAt(c, w * .5, hz, w * .8, '255,225,140', .6); c.fillStyle = 'rgba(255,245,210,.95)'; c.beginPath(); c.arc(w * .5, hz - h * .015, w * .06, 0, 7); c.fill();
      c.fillStyle = LG(c, 0, hz, 0, h, [[0, '#1b2218'], [1, '#050705']]); c.fillRect(0, hz, w, h - hz);
      c.fillStyle = LG(c, 0, hz, 0, h, [[0, '#3a3f33'], [1, '#0c0e0a']]); c.beginPath(); c.moveTo(w * .47, hz); c.lineTo(w * .53, hz); c.lineTo(w * .98, h); c.lineTo(w * .02, h); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(230,210,120,.6)'; c.lineWidth = 2; c.setLineDash([10, 12]); c.beginPath(); c.moveTo(w * .5, hz); c.lineTo(w * .5, h); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#04070400'; for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) { const k = 1 - i / 6, x = w * .5 + sd * w * (.12 + .34 * k * k), bh = h * (.05 + .2 * k * k); c.fillStyle = '#030604'; c.beginPath(); c.moveTo(x - bh * .22, hz + h * .02); c.lineTo(x, hz - bh); c.lineTo(x + bh * .22, hz + h * .02); c.closePath(); c.fill(); }
      sil(c, w * .5, h * .9, h * .24, '#020403');
    },
    blind(c, w, h) {
      c.fillStyle = LG(c, 0, 0, 0, h, [[0, '#0a0c15'], [1, '#222a40']]); c.fillRect(0, 0, w, h); const cx = w * .5, cy = h * .4;
      for (let k = 1; k <= 5; k++) { c.strokeStyle = 'rgba(130,160,240,' + (.28 - k * .035) + ')'; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, w * .13 * k, 0, 7); c.stroke(); }
      c.strokeStyle = 'rgba(130,160,240,.18)'; c.beginPath(); c.moveTo(cx - w * .7, cy); c.lineTo(cx + w * .7, cy); c.moveTo(cx, cy - w * .7); c.lineTo(cx, cy + w * .7); c.stroke();
      c.save(); c.translate(cx, cy); c.rotate(-.6); c.fillStyle = LG(c, 0, 0, w * .7, 0, [[0, 'rgba(140,175,255,.5)'], [1, 'rgba(140,175,255,0)']]); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, w * .66, -.55, 0); c.closePath(); c.fill(); c.restore();
      for (let i = 0; i < 6; i++) glowAt(c, cx + (rf(i + 3) - .5) * w * .8, cy + (rf(i + 9) - .5) * w * .8, w * .05, '170,200,255',.8);
      glowAt(c, w * .68, h * .52, w * .16, '255,70,80', .8); c.fillStyle = '#ff7078'; c.beginPath(); c.arc(w * .68, h * .52, 3.5, 0, 7); c.fill();
      sil(c, w * .3, h * .93, h * .34, '#03040a');
    }
  };
  function vignette(c, w, h) { c.fillStyle = RG(c, w / 2, h * .45, h * .3, h * .85, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.5)']]); c.fillRect(0, 0, w, h); }
  function titleArt(c, w, h, title, tint) {
    c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; let fs = w * .2; c.font = '900 ' + fs + 'px ' + FONT;
    while (c.measureText(title).width > w * .82 && fs > 10) { fs -= 1; c.font = '900 ' + fs + 'px ' + FONT; }
    const g = c.createLinearGradient(0, h * .66, 0, h * .8); g.addColorStop(0, '#fff'); g.addColorStop(1, tint);
    c.shadowColor = tint; c.shadowBlur = w * .04; c.fillStyle = g; c.fillText(title, w / 2, h * .78); c.shadowBlur = 0;
    c.fillStyle = 'rgba(255,255,255,.65)'; c.font = '700 ' + w * .036 + 'px ' + FONT; try { c.letterSpacing = (w * .02) + 'px'; } catch (e) { } c.fillText('INTERACTIVE', w / 2, h * .865); c.restore();
  }
  const A_IMG = 'generated/figma-editable/assets/images/';
  const A_ICO = 'generated/figma-editable/assets/icons/';
  const A_VID = 'generated/figma-editable/assets/videos/';
  const CARDS = [
    { id: 'real', t: '采石场惊魂', tl: '夜幕降临，林岚发现失踪者与多年前的一场事故有关...', kind: '互动剧', tags: ['互动剧', '恐怖', '分支'], sub: '夏令营的最后一夜', art: 'real', tint: '#ff5252', img: A_IMG + '1-639-%E7%94%BB%E9%9D%A2-quarry-2aa05be1.jpg', heroImg: A_IMG + '1-690-%E7%94%BB%E9%9D%A2-video-01-02e5e57e.jpg', video: A_VID + 'hero-1.mp4', score: '4.9', fav: '100w' },
    { id: 'f1', t: '底特律：化身为人', tl: '2038年的底特律，仿生人开始拥有自己的意志...', kind: '互动剧', tags: ['互动剧', '科幻', '分支'], sub: '每个选择都改变未来', art: 'sea', tint: '#8fe6ff', img: A_IMG + '1-625-%E7%94%BB%E9%9D%A2-detroit-b9eeac95.jpg', heroImg: A_IMG + '1-625-%E7%94%BB%E9%9D%A2-detroit-b9eeac95.jpg', video: A_VID + 'hero-2.mp4', score: '4.9', fav: '100w' },
    { id: 'f2', t: '与狼同行', tl: '童话人物流落纽约，每一桩案件都藏着谎言...', kind: '短剧', tags: ['短剧', '奇幻', '冒险'], sub: '童话人物流落纽约', art: 'letter', tint: '#ff9aa5', img: A_IMG + '1-396-%E7%94%BB%E9%9D%A2-wolfCover-adc298c5.jpg', heroImg: A_IMG + '1-396-%E7%94%BB%E9%9D%A2-wolfCover-adc298c5.jpg', video: A_VID + 'hero-3.mp4', score: '4.8', fav: '86w' },
    { id: 'f3', t: '行尸走肉：最终季', tl: '末日世界的最后生存，你该如何守护最重要的人...', kind: '短剧', tags: ['短剧', '生存', '剧情'], sub: '末日世界的最后生存', art: 'store', tint: '#ffc994', img: A_IMG + '1-409-%E7%94%BB%E9%9D%A2-walkingdeadCover-5bcaf1d0.jpg', heroImg: A_IMG + '1-409-%E7%94%BB%E9%9D%A2-walkingdeadCover-5bcaf1d0.jpg', video: A_VID + 'hero-4.mp4', score: '4.9', fav: '92w' },
    { id: 'f4', t: '不朽', tl: '三部未映胶片背后，藏着女演员消失的秘密...', kind: '短剧', tags: ['短剧', '悬疑', '叙事'], sub: '记忆与身份的悬疑追寻', art: 'contract', tint: '#ffb3d0', img: A_IMG + '1-423-%E7%94%BB%E9%9D%A2-immortalityCover-0b1e7a6d.jpg', heroImg: A_IMG + '1-423-%E7%94%BB%E9%9D%A2-immortalityCover-0b1e7a6d.jpg', score: '4.7', fav: '64w' },
    { id: 'f5', t: '奇异人生：本色', tl: '看见他人的情绪色彩，做出属于你的抉择...', kind: '短剧', tags: ['短剧', '青春', '超能力'], sub: '看见情绪，重新选择', art: 'last', tint: '#f1de9a', img: A_IMG + '1-436-%E7%94%BB%E9%9D%A2-truecolorsCover-8909d25e.jpg', heroImg: A_IMG + '1-436-%E7%94%BB%E9%9D%A2-truecolorsCover-8909d25e.jpg', score: '4.8', fav: '78w' },
    { id: 'f6', t: '艾丽卡', tl: '一场无法预知的追逐，真相就在你的指尖...', kind: '互动剧', tags: ['互动剧', '惊悚', '选择'], sub: '一场无法预知的追逐', art: 'blind', tint: '#aebcff', img: A_IMG + '1-450-%E7%94%BB%E9%9D%A2-ericaCover-04c42bc3.jpg', heroImg: A_IMG + '1-450-%E7%94%BB%E9%9D%A2-ericaCover-04c42bc3.jpg', score: '4.8', fav: '71w' },
    { id: 'f7', t: '十二分钟', tl: '困在同一个夜晚的时间循环，唯有真相能打破...', kind: '互动剧', tags: ['互动剧', '悬疑', '循环'], sub: '困在同一个夜晚', art: 'sea', tint: '#8fe6ff', img: A_IMG + '1-463-%E7%94%BB%E9%9D%A2-twelveminutesCover-08b25777.jpg', heroImg: A_IMG + '1-463-%E7%94%BB%E9%9D%A2-twelveminutesCover-08b25777.jpg', score: '4.9', fav: '95w' },
    { id: 'f8', t: '弗兰克·斯通的选角', tl: '恐怖片场里的生死选择，镜头永不停止...', kind: '互动剧', tags: ['互动剧', '恐怖', '分支'], sub: '恐怖片场里的生死选择', art: 'letter', tint: '#ff9aa5', img: A_IMG + '1-477-%E7%94%BB%E9%9D%A2-frankstone-ad3b4f3f.jpg', heroImg: A_IMG + '1-477-%E7%94%BB%E9%9D%A2-frankstone-ad3b4f3f.jpg', score: '4.7', fav: '53w' },
    { id: 'f9', t: '暮色降临', tl: '两个家族跨越三十年的命运交错与逃亡...', kind: '互动剧', tags: ['互动剧', '家庭', '分支'], sub: '一个家庭的命运分岔', art: 'store', tint: '#ffc994', img: A_IMG + '1-490-%E7%94%BB%E9%9D%A2-asduskfalls-b27d7055.jpg', heroImg: A_IMG + '1-490-%E7%94%BB%E9%9D%A2-asduskfalls-b27d7055.jpg', score: '4.8', fav: '82w' },
    { id: 'f10', t: '黑相集：心中魔', tl: '孤岛旅馆的致命邀约，谁能活到清晨...', kind: '互动剧', tags: ['互动剧', '恐怖', '分支'], sub: '逃离一场致命拍摄', art: 'contract', tint: '#ffb3d0', img: A_IMG + '1-504-%E7%94%BB%E9%9D%A2-devilinme-c7552f92.jpg', heroImg: A_IMG + '1-504-%E7%94%BB%E9%9D%A2-devilinme-c7552f92.jpg', score: '4.7', fav: '68w' },
    { id: 'f11', t: '奥克森弗里 II：迷失信号', tl: '海岛夜空亮起诡异频段，调谐器里传来未来的声音...', kind: '互动剧', tags: ['互动剧', '冒险', '超自然'], sub: '海岛上的超自然信号', art: 'last', tint: '#f1de9a', img: A_IMG + '1-517-%E7%94%BB%E9%9D%A2-oxenfree2-31ca625c.jpg', heroImg: A_IMG + '1-517-%E7%94%BB%E9%9D%A2-oxenfree2-31ca625c.jpg', score: '4.8', fav: '61w' },
    { id: 'f12', t: '直到黎明', tl: '雪山木屋的八位年轻人，蝴蝶效应决定生死...', kind: '互动剧', tags: ['互动剧', '恐怖', '生存'], sub: '在黑暗中活到黎明', art: 'blind', tint: '#aebcff', img: A_IMG + '1-531-%E7%94%BB%E9%9D%A2-untildawn-05d058b2.jpg', heroImg: A_IMG + '1-531-%E7%94%BB%E9%9D%A2-untildawn-05d058b2.jpg', video: A_VID + 'hero-5.mp4', score: '4.9', fav: '110w' },
    { id: 'f13', t: '索梅维尔', tl: '外星降临之夜，穿越废墟寻找失散的家人...', kind: '互动剧', tags: ['互动剧', '科幻', '冒险'], sub: '穿越灾难寻找家人', art: 'sea', tint: '#8fe6ff', img: A_IMG + '1-652-%E7%94%BB%E9%9D%A2-somerville-f56bec1a.jpg', heroImg: A_IMG + '1-652-%E7%94%BB%E9%9D%A2-somerville-f56bec1a.jpg', score: '4.6', fav: '49w' }
  ];
  const HERO = ['real', 'f1', 'f2', 'f3', 'f12'], byId = id => CARDS.find(c => c.id === id);
  const posterCache = {};
  function poster(card, w, h, withTitle) {
    if (card && card.img) return card.img;
    const k = card.id + w + h + withTitle; if (posterCache[k]) return posterCache[k];
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
    if (card.art === 'real') Scenes.render(c, w, h, N.down, 8.5, 8.5); else { ART[card.art](c, w, h); vignette(c, w, h); }
    const g = c.createLinearGradient(0, h * .5, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.72)'); c.fillStyle = g; c.fillRect(0, h * .5, w, h * .5);
    if (withTitle) titleArt(c, w, h, card.t, card.tint);
    return posterCache[k] = cv.toDataURL('image/jpeg', .86);
  }

  /* ---------- 画面切换（带方向感的转场） ---------- */
  let screen = '', lbTab = 'home', lbFilter = 'all', navBusy = 0;
  const RANK = { lobby: 0, detail: 1, player: 2 };
  const screenEl = s => s === 'lobby' ? $('scLobby') : s === 'detail' ? $('scDetail') : $('player');
  function show(sc) {
    const prev = screen;
    if (!prev) {
      screen = sc; app.dataset.screen = sc;
      if (sc === 'lobby') renderLobby(); else if (sc === 'detail') renderDetail();
      const e = screenEl(sc); e.classList.add('in'); setTimeout(() => e.classList.remove('in'), 420);
      return;
    }
    if (prev === sc) { const e = screenEl(sc); e.classList.remove('in', 'in-fwd', 'in-back'); void e.offsetWidth; e.classList.add('in'); setTimeout(() => e.classList.remove('in'), 420); return; }
    screen = sc; closeSheet(); $('rst').hidden = true;
    if (prev === 'player' && sc !== 'player' && window.Player) Player.suspend();
    if (sc === 'lobby') renderLobby(); else if (sc === 'detail') renderDetail();
    const from = screenEl(prev), to = screenEl(sc), fwd = RANK[sc] > RANK[prev];
    const live = sc !== 'player' && prev !== 'player';
    clearTimeout(navBusy);
    from.classList.remove('in', 'in-fwd', 'in-back', 'out-fwd', 'out-back');
    to.classList.remove('in', 'in-fwd', 'in-back', 'out-fwd', 'out-back');
    app.dataset.screen = sc;
    if (live) {
      from.classList.add('leaving', fwd ? 'out-fwd' : 'out-back');
      to.classList.add(fwd ? 'in-fwd' : 'in-back');
    } else to.classList.add(fwd ? 'in-fwd' : 'in-back');
    void to.offsetWidth;
    to.classList.add('in');
    navBusy = setTimeout(() => {
      from.classList.remove('leaving', 'out-fwd', 'out-back');
      to.classList.remove('in', 'in-fwd', 'in-back');
    }, 460);
    /* 播放器是常驻底层：进入时黑幕揭开，退出时黑幕合拢 */
    if (sc === 'player') { app.classList.remove('curtain'); void app.offsetWidth; app.classList.add('curtain'); setTimeout(() => app.classList.remove('curtain'), 620); }
    else if (prev === 'player') { app.classList.remove('curtain-back'); void app.offsetWidth; app.classList.add('curtain-back'); setTimeout(() => app.classList.remove('curtain-back'), 560); }
  }
  let toastTimer = 0;
  function toast(msg, sub, ms, pct) {
    const t = $('toast'); t.innerHTML = msg + (pct != null ? '<div class="bar"><i style="width:' + pct + '%"></i></div>' : '') + (sub ? '<small>' + sub + '</small>' : '');
    t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), ms || 2400);
  }
  const buzz = ms => { if (!mem.set.haptic) return; try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } };
  const playContinue = () => { const l = lastPlayable(); Player.enter(l ? { node: l.node, t: l.t } : { node: 'open', t: 0 }); };
  const playFresh = () => Player.enter({ node: 'open', t: 0 });
  const openCard = c => { if (!c) return; curCard = c; show('detail'); };
  let curCard = CARDS[1];

  /* ---------- 大厅（高保真进度条外显风格 12:407） ---------- */
  function laurel(flip) {
    let s = '';
    for (let i = 0; i < 7; i++) { const a = -70 + i * 22, y = 8 + i * 6.5; s += '<ellipse cx="' + (6 + Math.sin(i * .5) * 4) + '" cy="' + y + '" rx="2.6" ry="6" transform="rotate(' + a + ' ' + (6 + Math.sin(i * .5) * 4) + ' ' + y + ')"/>'; }
    return '<svg class="lau" viewBox="0 0 22 60" fill="currentColor" style="' + (flip ? 'transform:scaleX(-1)' : '') + '">' + s + '</svg>';
  }
  const cardHTML = c => '<button class="card" data-id="' + c.id + '"><div class="cv"><img alt="" src="' + poster(c, 300, 400, true) + '"><div class="cv-grad"></div><div class="tg">' + c.tags.map(t => '<i>' + t + '</i>').join('') + '</div></div><b>' + c.t + '</b><small>' + c.sub + '</small></button>';
  function fillGrid(box, list) {
    box.innerHTML = list.map(cardHTML).join(''); box.querySelectorAll('.card').forEach(b => { b.onclick = () => openCard(byId(b.dataset.id)); });
  }
  const statusBarHTML = () => '';
  /* hero 文案层：只有视频横滑，文字原地淡入淡出 */
  const stxInner = (c, i, l) =>
    '<div class="fpb-badge" data-fpb-node="' + (i === 0 ? '12:750' : '') + '"></div>' +
    '<div class="hero-trow"><h1 data-fpb-node="' + (i === 0 ? '12:746' : '') + '">' + c.t + '</h1><i class="hero-arr" data-fpb-node="' + (i === 0 ? '12:760' : '') + '"></i></div>' +
    '<p data-fpb-node="' + (i === 0 ? '12:747' : '') + '">' + c.tl + '</p>' +
    '<div class="hero-pills">' +
      '<span class="hpill score" data-fpb-node="' + (i === 0 ? '12:753' : '') + '"><b data-fpb-node="' + (i === 0 ? '12:754' : '') + '">' + (c.score || '4.9') + '</b><em data-fpb-node="' + (i === 0 ? '12:755' : '') + '">高分</em></span>' +
      '<span class="hpill fav" data-fpb-node="' + (i === 0 ? '12:756' : '') + '"><em data-fpb-node="' + (i === 0 ? '12:757' : '') + '">超过</em><b data-fpb-node="' + (i === 0 ? '12:758' : '') + '">' + (c.fav || '100w') + '</b><em data-fpb-node="' + (i === 0 ? '12:759' : '') + '">人收藏</em></span>' +
    '</div>' +
    '<button class="hero-star" data-id="' + c.id + '" aria-label="收藏" data-fpb-node="' + (i === 0 ? '12:745' : '') + '"><i data-fpb-node="' + (i === 0 ? '12:748' : '') + '"></i></button>' +
    '<button class="view" data-id="' + c.id + '" aria-label="' + (i === 0 && l ? '继续观看' : '立即播放') + '" data-fpb-node="' + (i === 0 ? '12:743' : '') + '"><i data-fpb-node="' + (i === 0 ? '12:744' : '') + '"></i></button>';
  let heroApi = null;
  function renderLobby() {
    const el = $('scLobby'), l = lastPlayable();
    el.setAttribute('data-fpb-frame', '12:407');
    el.querySelectorAll('.hero-vid').forEach(v => { try { v.pause(); } catch (e) {} });
    heroApi = null;
    const heroVidAttrs = 'muted playsinline webkit-playsinline preload="auto"';
    let media = ''; HERO.forEach((id, i) => {
      const c = byId(id);
      media += '<div class="hm-slide" data-id="' + id + '">' +
        '<video class="hero-vid" data-fpb-node="' + (i === 0 ? '12:707' : '') + '" src="' + c.video + '" poster="' + (c.heroImg || c.img) + '" ' + heroVidAttrs + (i === 0 ? ' autoplay' : '') + '></video>' +
        '</div>';
    });
    const dots = HERO.map(() => '<i></i>').join('') + '<b id="heroThumb" data-fpb-node="12:717"></b>';
    const tiles = [
      ['save', I.save, '存档', mem.saves.filter(Boolean).length + ' 个'], ['dex', I.star, '结局图鉴', mem.ends.length + ' / ' + NEND],
      ['set', I.gear, '播放设置', ''], ['rst', I.refresh, '清除记录', '']
    ].map(t => '<button class="tile' + (t[0] === 'rst' ? ' danger' : '') + '" data-k="' + t[0] + '"><span class="ti">' + t[1] + '</span><b>' + t[2] + '</b><small>' + t[3] + '</small></button>').join('');
    el.innerHTML =
      statusBarHTML(false) +
      '<div class="lb-top" id="lbTop"><nav class="ltabs"><button data-f="all" class="on">精选</button><button data-f="互动剧">互动剧</button><button data-f="短剧">短剧</button></nav></div>' +
      '<div class="lb-scroll" id="lbScroll">' +
      '<div class="pane" data-pane="home"><div class="hero" id="hero">' +
        '<div class="hero-media" id="heroMedia" data-fpb-node="12:707"><div class="hm-track" id="heroTrack">' + media + '</div></div>' +
        '<div class="hero-fade" data-fpb-node="12:709"></div>' +
        '<div class="hero-shelf" data-fpb-node="12:408"></div>' +
        '<div class="stx" id="heroStx" data-fpb-node="12:742"><div class="stx-in" id="heroStxIn">' + stxInner(byId(HERO[heroIdx] || HERO[0]), 0, l) + '</div></div>' +
        '<div class="dots" id="heroDots" data-fpb-node="12:711">' + dots + '</div>' +
      '</div><div class="grid2" id="grid" data-fpb-node="12:409"></div></div>' +
      '<div class="pane" data-pane="series" hidden><div class="series-hd"><h2>全部剧集</h2><div class="ltabs series-tabs"><button data-f="all" class="on">全部</button><button data-f="互动剧">互动剧</button><button data-f="短剧">短剧</button></div></div><div class="grid2" id="seriesGrid"></div></div>' +
      '<div class="pane" data-pane="search" hidden><div class="sbar"><label class="sinput">' + I.search + '<input id="sIn" placeholder="搜索剧名、类型" autocomplete="off"></label></div><div class="hot"><small>大家都在看</small><div id="hotChips"></div></div><div class="grid2" id="sGrid"></div></div>' +
      '<div class="pane" data-pane="me" hidden><div class="me-h"><span class="avatar">天</span><div><b>天马观众</b><small>天马 · 本机观看记录</small></div></div>' +
      (l ? '<button class="mecont" id="meCont"><span class="th" style="background-image:url(' + thumbUrl(l.node) + ')"></span><span class="tx"><small>继续观看</small><b>采石场惊魂 · 末班地铁</b><em>' + lbl(l.node) + '</em></span><span class="pl">' + I.play + '</span></button>' : '') +
      '<div class="tiles2">' + tiles + '</div></div></div>' +
      '<div class="fnav-wrap" data-fpb-node="12:718"><nav class="fnav" data-fpb-node="12:720"><i class="pill-bg" id="navBg" data-fpb-node="12:733"></i>' +
      '<button data-t="home" class="on" aria-label="精选" data-fpb-node="12:732"><i class="fn-ic ic-home" data-fpb-node="12:735"></i><span data-fpb-node="12:734">精选</span></button>' +
      '<button data-t="series" aria-label="剧集" data-fpb-node="12:737"><i class="fn-ic ic-series" data-fpb-node="12:740"></i><span data-fpb-node="12:739">剧集</span></button>' +
      '<button data-t="search" aria-label="搜索" data-fpb-node="12:722"><i class="fn-ic ic-search" data-fpb-node="12:725"></i><span data-fpb-node="12:724">搜索</span></button>' +
      '<button data-t="me" aria-label="我的" data-fpb-node="12:727"><i class="fn-ic ic-me" data-fpb-node="12:729"></i><span data-fpb-node="12:731">我的</span></button>' +
      '</nav><div class="home-ind"><i data-fpb-node="I12:719;106:60028"></i></div></div>';

    const homeGridOrder = ['f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11', 'f12', 'f1', 'real', 'f13'].map(byId).filter(Boolean);
    const applyFilter = () => {
      const list = homeGridOrder.filter(c => lbFilter === 'all' || c.kind === lbFilter);
      fillGrid($('grid'), list);
      if ($('seriesGrid')) fillGrid($('seriesGrid'), list);
    };
    applyFilter();
    $('lbScroll').onscroll = () => $('lbTop').classList.toggle('solid', $('lbScroll').scrollTop > 300);
    el.querySelectorAll('.ltabs button').forEach(b => { b.onclick = () => { lbFilter = b.dataset.f; el.querySelectorAll('.ltabs button').forEach(x => x.classList.toggle('on', x.dataset.f === lbFilter)); applyFilter(); }; });
    /* hero：只有视频轨道横滑，文案层原地淡切 */
    const hero = $('hero'), tr = $('heroTrack'), stx = $('heroStxIn'), thumb = $('heroThumb');
    const vEls = el.querySelectorAll('.hero-vid');
    const SEG = 72, TRACK = 66;
    const bindStx = () => {
      stx.querySelectorAll('.view').forEach(b => { b.onclick = e => { e.stopPropagation(); playContinue(); }; });
      stx.querySelectorAll('.hero-star').forEach(b => { b.onclick = e => { e.stopPropagation(); b.classList.toggle('on'); buzz(10); toast(b.classList.contains('on') ? '已加入收藏' : '已取消收藏', null, 1300); }; });
    };
    const syncHeroVideos = idx => {
      vEls.forEach((v, k) => {
        if (k === idx) { try { v.currentTime = 0; const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
        else { try { v.pause(); } catch (e) {} }
      });
    };
    let heroPos = heroIdx, stxTimer = 0;
    /* 红条 = 当前预览视频的播放进度：在本段 66px 轨道内从 0 涨满，播完自动切下一个 */
    const paintProgress = () => {
      const v = vEls[heroIdx];
      const p = v && v.duration > 0 ? clamp(v.currentTime / v.duration, 0, 1) : 0;
      const base = clamp(heroPos, 0, HERO.length - 1);
      thumb.style.transition = 'none';
      thumb.style.transform = 'translateX(' + (base * SEG) + 'px)';
      thumb.style.width = Math.max(4, TRACK * p) + 'px';
    };
    const paintHero = (pos, anim) => {
      heroPos = pos;
      tr.style.transition = anim ? 'transform .46s cubic-bezier(.22,.9,.24,1)' : 'none';
      tr.style.transform = 'translate3d(' + (-pos * 402) + 'px,0,0)';
      const p = clamp(pos, 0, HERO.length - 1);
      thumb.style.transition = anim ? 'transform .46s cubic-bezier(.22,.9,.24,1),width .3s ease' : 'none';
      thumb.style.transform = 'translateX(' + (p * SEG) + 'px)';
      thumb.style.width = '4px';
    };
    const setHeroText = (idx, dir) => {
      clearTimeout(stxTimer);
      stx.style.transition = 'opacity .17s ease,transform .17s ease';
      stx.style.opacity = '0';
      stx.style.transform = 'translate3d(' + (dir * -10) + 'px,0,0)';
      stxTimer = setTimeout(() => {
        stx.innerHTML = stxInner(byId(HERO[idx]), idx, lastPlayable());
        bindStx();
        stx.style.transition = 'none';
        stx.style.transform = 'translate3d(' + (dir * 12) + 'px,0,0)';
        void stx.offsetWidth;
        stx.style.transition = 'opacity .3s ease,transform .42s cubic-bezier(.22,.9,.24,1)';
        stx.style.opacity = '1';
        stx.style.transform = 'translate3d(0,0,0)';
      }, 170);
    };
    const goHero = (idx, anim) => {
      idx = ((idx % HERO.length) + HERO.length) % HERO.length;
      const dir = idx === heroIdx ? 0 : (idx > heroIdx ? 1 : -1);
      paintHero(idx, anim !== false);
      if (idx !== heroIdx) { heroIdx = idx; syncHeroVideos(idx); setHeroText(idx, dir); }
      heroNext = performance.now() + 60000;
    };
    heroApi = { go: goHero, sync: syncHeroVideos, pos: () => heroPos, tick: paintProgress, dragging: () => !!drag };
    paintHero(heroIdx, false); bindStx(); syncHeroVideos(heroIdx);
    /* 视频播完 → 直接切下一个剧 */
    vEls.forEach((v, k) => {
      v.removeAttribute('loop');
      v.addEventListener('ended', () => { if (k === heroIdx && screen === 'lobby' && lbTab === 'home') goHero(heroIdx + 1); });
    });

    let drag = null;
    const heroDown = e => {
      if (e.target.closest('button')) return;
      heroHold = performance.now() + 9000;
      drag = { x: e.clientX, y: e.clientY, p0: heroPos, t0: performance.now(), moved: false, axis: '' };
      tr.style.transition = 'none';
    };
    const heroMove = e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.axis) {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (drag.axis === 'y') { drag = null; return; }
      }
      drag.moved = true; drag.dx = dx;
      let p = drag.p0 - dx / 402;
      if (p < 0) p *= .32; else if (p > HERO.length - 1) p = HERO.length - 1 + (p - HERO.length + 1) * .32;
      paintHero(p, false);
      stx.style.transition = 'none';
      stx.style.opacity = String(clamp(1 - Math.abs(p - drag.p0) * 1.25, .18, 1));
      if (e.cancelable) e.preventDefault();
    };
    const heroUp = () => {
      if (!drag) return;
      const d = drag; drag = null;
      stx.style.transition = ''; stx.style.opacity = '1';
      const dx = d.dx || 0, dt = Math.max(1, performance.now() - d.t0);
      let target = d.p0;
      if (d.moved && (Math.abs(dx) > 62 || Math.abs(dx / dt) > .42)) target = d.p0 + (dx < 0 ? 1 : -1);
      target = Math.round(clamp(target, 0, HERO.length - 1));
      goHero(target);
      if (d.moved) {
        const stopClick = ce => { ce.stopPropagation(); ce.preventDefault(); window.removeEventListener('click', stopClick, true); };
        window.addEventListener('click', stopClick, true);
        setTimeout(() => window.removeEventListener('click', stopClick, true), 60);
      }
    };
    hero.addEventListener('pointerdown', heroDown);
    window.addEventListener('pointermove', heroMove, { passive: false });
    window.addEventListener('pointerup', heroUp);
    window.addEventListener('pointercancel', heroUp);
    hero.addEventListener('click', e => { if (!e.target.closest('button')) openCard(byId(HERO[heroIdx])); });
    /* 搜索 */
    const hot = $('hotChips'); hot.innerHTML = ['悬疑', '科幻', '恐怖', '分支', '生存'].map(t => '<button>' + t + '</button>').join('');
    const doSearch = v => { v = v.trim(); fillGrid($('sGrid'), v ? CARDS.filter(c => (c.t + c.tags.join('') + c.sub).includes(v)) : CARDS); };
    doSearch(''); $('sIn').oninput = e => doSearch(e.target.value);
    hot.querySelectorAll('button').forEach(b => { b.onclick = () => { $('sIn').value = b.textContent; doSearch(b.textContent); }; });
    /* 我的 */
    if ($('meCont')) $('meCont').onclick = playContinue;
    el.querySelectorAll('.tile').forEach(b => { b.onclick = () => { const k = b.dataset.k; if (k === 'save') openSheet('sheetSave'); else if (k === 'dex') openSheet('sheetDex'); else if (k === 'set') openSheet('sheetSet'); else askReset(); }; });
    /* 底部 4 Tab 浮动导航 */
    const tabs = ['home', 'series', 'search', 'me'];
    const tab = t => {
      if (!tabs.includes(t)) t = 'home';
      const changed = lbTab !== t;
      lbTab = t; el.querySelectorAll('.pane').forEach(p => {
        const on = p.dataset.pane === t; p.hidden = !on;
        if (on && changed) { p.classList.remove('pane-in'); void p.offsetWidth; p.classList.add('pane-in'); }
      });
      if (heroApi) heroApi.sync(t === 'home' ? heroIdx : -1);
      el.querySelectorAll('.fnav button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
      $('navBg').style.transform = 'translateX(' + (tabs.indexOf(t) * 92) + 'px)';
      $('lbTop').style.display = t === 'home' ? '' : 'none'; $('lbScroll').scrollTop = 0;
    };
    el.querySelectorAll('.fnav button').forEach(b => { b.onclick = () => tab(b.dataset.t); }); tab(lbTab);
  }
  let heroIdx = 0, heroHold = 0, heroNext = 0;

  /* ---------- 剧集详情（高保真进度条外显风格 1:1097） ---------- */
  const SYN = '2038年的底特律，仿生人开始拥有自己的意志。康纳、马库斯、卡拉三个独立故事相互牵连，你的每个选择都将决定人类与仿生人的最终命运。深夜末班车已经进站，倒计时正式开始。';
  function renderDetail() {
    const el = $('scDetail'), l = lastPlayable(), tr = trail(), hasSave = mem.saves.some(Boolean) || !!mem.last, played = tr.length > 1 || mem.ends.length > 0;
    el.setAttribute('data-fpb-frame', '1:1097');
    const c = curCard || CARDS[1];
    const stillActive = A_IMG + '1-1126-%E7%94%BB%E9%9D%A2-detroitStill1-59dedacc.jpg';
    const stillOther = A_IMG + '1-1128-%E7%94%BB%E9%9D%A2-detroitStill1-221d7fb4.png';
    const nodesForStrip = tr.length >= 4 ? tr.slice(0, 4) : ['open', 'ride', 'down', 'stay'];
    const stripHtml = nodesForStrip.map((nid, idx) => {
      if (idx === 0) {
        return '<button class="d-still cur" data-id="' + nid + '" data-fpb-node="1:1126" style="background-image:url(\'' + stillActive + '\')"><span class="d-still-fill" data-fpb-node="1:1127"></span><span class="d-still-bar" data-fpb-node="1:1133"></span></button>';
      }
      return '<button class="d-still" data-id="' + nid + '" data-fpb-node="1:' + (1127 + idx) + '" style="background-image:url(\'' + stillOther + '\')"><i class="d-still-play"></i></button>';
    }).join('');
    const trailHtml = tr.length > 1 ? '<section class="dsec"><h3>我的旅程</h3><div class="hs trail">' + tr.map(id => '<button class="tr" data-id="' + id + '"><span class="tc" style="background-image:url(' + thumbUrl(id) + ')"></span><small>' + S.chap(id) + '</small><b>' + N[id].title + '</b></button>').join('') + '</div></section>' : '';
    let saveHtml = '';
    if (hasSave) {
      const cards = []; if (mem.last) cards.push({ nm: '自动存档', sl: mem.last }); mem.saves.forEach((s, i) => { if (s) cards.push({ nm: '存档 ' + (i + 1), sl: s }); });
      saveHtml = '<section class="dsec"><h3>存档</h3><div class="hs saves">' + cards.map(c => '<button class="sc" data-n="' + c.sl.node + '" data-t="' + c.sl.t + '"><span class="tc" style="background-image:url(' + thumbUrl(c.sl.node) + ')"></span><b>' + c.nm + '</b><small>' + lbl(c.sl.node) + '</small></button>').join('') + '</div></section>';
    }
    const endHtml = mem.ends.length ? '<section class="dsec"><h3>结局收藏<em>' + mem.ends.length + ' / ' + NEND + '</em></h3><div class="hs ends">' + mem.ends.map(id => '<button class="ec" data-id="' + id + '"><span class="tc" style="background-image:url(' + thumbUrl(id) + ')"></span><i>' + N[id].tag + '</i><b>' + N[id].title + '</b></button>').join('') + '<span class="ec more"><span class="tc">?</span></span></div></section>' : '';
    el.innerHTML =
      statusBarHTML(true) +
      '<div class="det-scroll" id="detScroll">' +
      '<div class="d-bar"><button class="rbtn" id="dBack" aria-label="返回" data-fpb-node="1:1151"><i data-fpb-node="1:1153"></i></button><b class="mini" id="dMini">' + (c.id === 'real' ? '底特律：化身为人' : c.t) + '</b><button class="rbtn share" id="dShare" aria-label="分享" data-fpb-node="1:1167"><i data-fpb-node="1:1168"></i></button></div>' +
      '<div class="d-hero" id="dHero" data-fpb-node="1:1123">' +
        '<div class="d-cover" data-fpb-node="1:1124" style="background-image:url(\'' + (A_IMG + '1-625-%E7%94%BB%E9%9D%A2-detroit-b9eeac95.jpg') + '\')"></div>' +
        '<canvas id="detC" hidden></canvas>' +
        '<div class="hero-g" data-fpb-node="1:1125"></div>' +
        '<div class="d-strip">' + stripHtml + '</div>' +
      '</div>' +
      '<div class="d-main">' +
        '<h1 class="d-h1" data-fpb-node="1:1135">' + (c.id === 'real' ? '底特律：化身为人' : c.t) + '</h1>' +
        '<div class="d-badges" data-fpb-node="1:1136">' +
          '<span class="fpb-badge" data-fpb-node="1:1137"></span>' +
          '<span class="hpill score" data-fpb-node="1:1140"><b>4.9</b><em>高分</em></span>' +
          '<span class="hpill fav" data-fpb-node="1:1143"><em>超过</em><b>100w</b><em>人收藏</em></span>' +
          '<span class="hpill fav" data-fpb-node="1:1147"><b>100w</b><em>已看完</em></span>' +
        '</div>' +
        '<div class="d-syn-box" data-fpb-node="1:1154">' +
          '<p class="syn" id="syn" data-fpb-node="1:1155">' + SYN + '</p>' +
          '<i class="syn-arr" data-fpb-node="1:1166"></i>' +
          '<div class="d-tags" data-fpb-node="1:1156">' +
            '<span class="d-tag" data-fpb-node="1:1157"><span>科幻</span><i></i></span>' +
            '<span class="d-tag" data-fpb-node="1:1160"><span>长篇</span><i></i></span>' +
            '<span class="d-tag" data-fpb-node="1:1163"><span>群像</span><i></i></span>' +
          '</div>' +
        '</div>' +
        '<section class="d-reviews" data-fpb-node="1:1098">' +
          '<div class="rev-hd"><b data-fpb-node="1:1101">剧评</b><small data-fpb-node="1:1100">1992</small><button class="rev-write" id="btnWriteRev"><i data-fpb-node="1:1104"></i><span data-fpb-node="1:1102">写点评</span></button></div>' +
          '<div class="rev-item" data-fpb-node="1:1105">' +
            '<div class="rev-user"><i class="rev-av" data-fpb-node="1:1112"></i><span data-fpb-node="1:1113">手机勿响的穿越者</span><button class="rev-like" data-fpb-node="1:1106"><i></i><span>180</span></button></div>' +
            '<p data-fpb-node="1:1110">从核心剧情与世界观来看，本作的创意是最大亮点。制作团队巧妙抓住了现代人离不开手机这一细节。</p>' +
          '</div>' +
          '<div class="rev-item" data-fpb-node="1:1114">' +
            '<div class="rev-user"><i class="rev-av" data-fpb-node="1:1121"></i><span data-fpb-node="1:1122">手机勿响的穿越者</span><button class="rev-like" data-fpb-node="1:1115"><i></i><span>11</span></button></div>' +
            '<p data-fpb-node="1:1119">从核心剧情与世界观来看，本作的创意是最大亮点。制作团队巧妙抓住了现代人离不开手机这一细节。</p>' +
          '</div>' +
        '</section>' +
        (l ? '<button class="fresh" id="dFresh">从头开始</button>' : '') +
        trailHtml + saveHtml + endHtml +
        '<div class="d-foot"><button id="aSet">' + I.gear + '<span>播放设置</span></button><button id="dReset">' + I.refresh + '<span>清除观看记录</span></button></div>' +
      '</div></div>' +
      '<div class="d-bottom-bar" data-fpb-node="1:1169">' +
        '<div class="d-cta" data-fpb-node="1:1171">' +
          '<button class="d-pill-btn" id="aLike" aria-label="点赞" data-fpb-node="1:1174"><i class="ic-heart" data-fpb-node="1:1177"></i><b data-fpb-node="1:1176">991w</b></button>' +
          '<button class="d-pill-btn" id="aList" aria-label="加入列表" data-fpb-node="1:1179"><i class="ic-star" data-fpb-node="1:1182"></i><b data-fpb-node="1:1181">100w</b></button>' +
          '<button class="cta" id="dPlay" aria-label="' + (l ? '继续观看' : played ? '再玩一次' : '开始观看') + '" data-fpb-node="1:1172"><i class="ic-play-tri" data-fpb-node="1:1173"></i></button>' +
        '</div>' +
        '<div class="home-ind"><i data-fpb-node="I1:1170;106:60028"></i></div>' +
      '</div>';
    $('dBack').onclick = () => show('lobby');
    $('dShare').onclick = () => toast('已复制剧集链接', null, 1500);
    $('aSet').onclick = () => openSheet('sheetSet');
    $('btnWriteRev').onclick = () => toast('剧评功能演示中', '通关任意结局后可发表长评', 1600);
    el.querySelectorAll('.rev-like').forEach(b => { b.onclick = () => { b.classList.toggle('on'); const sp = b.querySelector('span'); sp.textContent = +sp.textContent + (b.classList.contains('on') ? 1 : -1); buzz(8); }; });
    $('aLike').onclick = e => { const b = e.currentTarget; b.classList.toggle('on'); buzz(8); toast(b.classList.contains('on') ? '已点赞' : '已取消点赞', null, 1300); };
    $('aList').onclick = e => { const b = e.currentTarget; b.classList.toggle('on'); buzz(8); toast(b.classList.contains('on') ? '已加入我的收藏' : '已移出收藏', null, 1300); };
    $('dPlay').onclick = playContinue; if ($('dFresh')) $('dFresh').onclick = playFresh;
    $('dReset').onclick = askReset; $('syn').onclick = () => $('syn').classList.toggle('open');
    el.querySelectorAll('.d-still').forEach(b => { b.onclick = () => Player.enter({ node: b.dataset.id || 'open', t: 0 }); });
    el.querySelectorAll('.tr,.ec:not(.more)').forEach(b => { b.onclick = () => Player.enter({ node: b.dataset.id, t: 0 }); });
    el.querySelectorAll('.sc').forEach(b => { b.onclick = () => Player.enter({ node: b.dataset.n, t: +b.dataset.t }); });
    const sc = $('detScroll'), hero = $('dHero'), mini = $('dMini');
    sc.onscroll = () => { const y = sc.scrollTop, k = clamp(1 - y / 360, 0, 1); hero.style.opacity = k; hero.style.transform = 'translateY(' + y * .35 + 'px) scale(' + (1 + (1 - k) * .06) + ')'; mini.style.opacity = y > 250 ? 1 : 0; mini.parentElement.classList.toggle('solid', y > 250); };
    sc.scrollTop = 0;
  }

  /* ---------- 存档 / 图鉴 ---------- */
  function fillSaves(box, canWrite) {
    box.innerHTML = '';
    const card = (name, sl, idx) => {
      const b = document.createElement('div'); b.className = 'svc' + (sl ? '' : ' empty'); const pl = screen === 'player';
      b.innerHTML = (sl ? '<span class="tc" style="background-image:url(' + thumbUrl(sl.node) + ')"></span>' : '<span class="tc">' + I.plus + '</span>') +
        '<div class="cap"><b>' + name + '</b><small>' + (sl ? S.chap(sl.node) + ' · ' + ago(sl.ts || Date.now()) : '空') + '</small></div>';
      if (canWrite && idx >= 0 && pl) { const w = document.createElement('button'); w.className = 'wr'; w.setAttribute('aria-label', '存入'); w.innerHTML = I.save; w.onclick = e => { e.stopPropagation(); const st = Player.state(); mem.saves[idx] = { node: st.node, t: st.t, ts: Date.now() }; persist(); fillSaves(box, canWrite); buzz(12); toast('已存入「' + name + '」', null, 1400); }; b.append(w); }
      b.onclick = () => { if (sl) { closeSheet(); Player.enter({ node: sl.node, t: sl.t }); } else if (canWrite && idx >= 0 && pl) b.querySelector('.wr').click(); };
      box.append(b);
    };
    card('自动存档', mem.last, -1); for (let i = 0; i < 3; i++) card('存档 ' + (i + 1), mem.saves[i], i);
  }
  function fillDex(box) {
    box.innerHTML = '';
    S.endings.forEach(id => {
      const n = N[id], ok = mem.ends.includes(id), b = document.createElement('button');
      b.innerHTML = ok ? '<img alt="" src="' + thumbUrl(id) + '"><div class="cap"><em>' + n.tag + '</em><b>' + n.title + '</b></div>' : '<div class="lock">?</div>';
      b.onclick = () => { if (!ok) { toast('还没走到这里', null, 1400); return; } closeSheet(); Player.enter({ node: id, t: 0 }); };
      box.append(b);
    });
  }

  /* ---------- 设置：克制单行 + 分段选择 ---------- */
  const TILES = [
    { k: 'subs', ic: I.cc, lb: '字幕', vals: [['std', '标准'], ['lg', '大'], ['off', '关']] },
    { k: 'fastRate', ic: I.ff, lb: '倍速', vals: [[1.5, '1.5×'], [2, '2×'], [3, '3×'], [10, '10×']] },
    { k: 'haptic', ic: I.vib, lb: '震动', vals: [[true, '开'], [false, '关']] }
  ];
  function fillTiles(box) {
    box.innerHTML = ''; box.className = 'sset';
    TILES.forEach((d, di) => {
      const row = document.createElement('div'); row.className = 'srow'; row.style.setProperty('--d', (di * 45) + 'ms');
      const seg = document.createElement('div'); seg.className = 'seg'; seg.style.setProperty('--n', d.vals.length);
      const ind = document.createElement('i'); ind.className = 'seg-ind'; seg.append(ind);
      const paint = () => {
        const i = Math.max(0, d.vals.findIndex(v => v[0] === mem.set[d.k]));
        ind.style.transform = 'translateX(' + (i * 100) + '%)';
        seg.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
      };
      d.vals.forEach((v, i) => {
        const b = document.createElement('button'); b.textContent = v[1];
        b.onclick = () => { if (mem.set[d.k] === v[0]) return; mem.set[d.k] = v[0]; paint(); applySet(); persist(); buzz(6); };
        seg.append(b);
      });
      row.innerHTML = '<span class="sr-ic">' + d.ic + '</span><span class="sr-lb">' + d.lb + '</span>';
      row.append(seg); paint(); box.append(row);
    });
  }
  function applySet() { app.classList.toggle('sub-off', mem.set.subs === 'off'); app.classList.toggle('sub-lg', mem.set.subs === 'lg'); }

  /* ---------- 浮层 ---------- */
  const SHEETS = { sheetLog: '对话记录', sheetDex: '结局图鉴', sheetMenu: '', sheetSet: '播放设置', sheetSave: '存档' };
  const mask = $('mask'); let sheetId = ''; const builders = {};
  Object.keys(SHEETS).forEach(id => {
    const s = document.createElement('section'); s.className = 'sheet'; s.id = id; s.hidden = true;
    s.innerHTML = '<div class="grab"></div>' + (SHEETS[id] ? '<div class="sh"><h3>' + SHEETS[id] + '</h3><em></em></div>' : '') + '<div class="bd"></div>';
    $('sheets').append(s);
  });
  const head = (el, t, sub) => { const h = el.querySelector('h3'); if (h) h.textContent = t; const e = el.querySelector('.sh em'); if (e) e.textContent = sub || ''; };
  builders.sheetDex = el => { head(el, '结局图鉴', mem.ends.length + ' / ' + NEND); const bd = el.querySelector('.bd'); bd.innerHTML = '<div class="dex"></div>'; fillDex(bd.firstChild); };
  builders.sheetSet = el => { const bd = el.querySelector('.bd'); bd.innerHTML = '<div></div>'; fillTiles(bd.firstChild); };
  builders.sheetSave = el => { const pl = screen === 'player'; head(el, '存档', pl ? '点右上角存入' : ''); const bd = el.querySelector('.bd'); bd.innerHTML = '<div class="svgrid"></div>'; fillSaves(bd.firstChild, pl); };
  builders.sheetMenu = el => {
    const bd = el.querySelector('.bd');
    bd.innerHTML = '<div class="qacts"></div><div class="sdiv"></div><div></div><button class="lred">清除观看记录</button>';
    const qa = bd.firstChild;
    const add = (ic, t, fn, i) => {
      const b = document.createElement('button'); b.className = 'qact'; b.style.setProperty('--d', (i * 40) + 'ms');
      b.innerHTML = '<span class="qa-ic">' + ic + '</span><span class="qa-lb">' + t + '</span>';
      b.onclick = fn; qa.append(b);
    };
    add(I.save, '存档', () => openSheet('sheetSave'), 0);
    add(I.refresh, '读档', () => {
      const l = lastPlayable();
      if (!l) { toast('还没有可读取的进度', null, 1500); return; }
      closeSheet(); Player.enter({ node: l.node, t: l.t });
    }, 1);
    add(I.star, '图鉴', () => openSheet('sheetDex'), 2);
    fillTiles(bd.children[2]); bd.lastChild.onclick = askReset;
  };
  function openSheet(id) { if (sheetId) closeSheet(); sheetId = id; mask.hidden = false; const el = $(id); el.hidden = false; el.scrollTop = 0; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); if (builders[id]) builders[id](el); }
  function closeSheet() { if (!sheetId) return; $(sheetId).hidden = true; mask.hidden = true; sheetId = ''; }
  mask.onclick = closeSheet;

  function askReset() { closeSheet(); $('rst').hidden = false; }
  $('rstNo').onclick = () => { $('rst').hidden = true; };
  $('rstYes').onclick = () => {
    noSave = true;
    try { localStorage.setItem(KEY, JSON.stringify({ prog: {}, ends: [], choices: {}, last: null, saves: [null, null, null], set: mem.set })); } catch (e) { }
    location.replace(location.pathname);
  };

  /* ---------- 大厅 / 详情的动态封面 ---------- */
  let amb = 0, lastTs = 0, fr = 0;
  function paint(id, node, t) {
    const cv = $(id); if (!cv) return; const r = cv.getBoundingClientRect(); if (!r.width) return;
    const w = Math.round(r.width * .8), h = Math.round(r.height * .8);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    Scenes.render(cv.getContext('2d'), w, h, N[node], t, amb);
  }
  function loop(ts) {
    requestAnimationFrame(loop); const dt = Math.min(.1, (ts - lastTs) / 1000); lastTs = ts; amb += dt; fr++;
    if (screen === 'lobby' && lbTab === 'home' && !sheetId) {
      if (heroApi && !heroApi.dragging()) heroApi.tick();
    } else if (screen === 'detail' && !sheetId && fr % 2 === 0) paint('detC', 'down', 9);
  }
  requestAnimationFrame(t => { lastTs = t; heroNext = t + 5200; loop(t); });

  window.Shell = {
    mem, persist, show, toast, thumb, thumbUrl, openSheet, closeSheet, applySet, askReset, buzz,
    screen: () => screen, sheet: () => sheetId, busy: () => !!sheetId || !$('rst').hidden,
    reg: (id, fn) => { builders[id] = fn; }, head, q
  };
})();
