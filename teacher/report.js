/* report.js — 規則文字、四象限、Q 版角色、A4 一頁報告（SVG） */
(function () {
  'use strict';
  var S = window.RVSScoring;
  var FONT = "'Microsoft JhengHei','PingFang TC','Noto Sans TC','Heiti TC',sans-serif";
  var WINE = '#7A1E2C', WINE_L = '#A8354A', INK = '#1A1A1A', GREY = '#6E6767', LINE = '#E6DFDF', SOFT = '#F7F2F2';
  var W = 794, H = 1123;

  /* ---------- 文字規則庫 ---------- */
  var TYPE_INFO = {
    A: { short: '喜歡穩穩累積', desc: '你喜歡一步一步來，反覆練到熟才安心。對你來說，看得到自己在進步，就是最大的動力。',
      learn: '有明確步驟、看得到進度的練習',
      strengths: ['願意重複練習，進步比較穩定', '會把歌準備到熟，上台更安心', '有耐心，能把基本功練扎實'],
      stuck: ['太想唱穩，比較不敢嘗試新唱法', '進步慢下來時，容易懷疑自己'],
      training: ['一次只練一句，連續唱穩 2 次再接下一句', '練完記四件事：原本、改法、結果、下次', '同一句用兩種語氣唱，例如挽留和提醒'],
      next: ['從「唱對」走到「唱給誰聽」', '練到了：別人聽得出兩種語氣不一樣'] },
    B: { short: '喜歡弄懂原理', desc: '你對「怎麼唱出來的」很好奇，喜歡找出原因，弄懂之後再唱，會更有把握。',
      learn: '先弄懂原理、再動手調整的練習',
      strengths: ['會主動找出問題的原因', '弄懂之後，能自己調整唱法', '對新技巧有好奇心，願意研究'],
      stuck: ['想得太多，反而不敢放開唱', '一直檢查技巧，情緒容易被打斷'],
      training: ['先錄一次，只選一個地方改，再錄一次比較', '同一句只換一件事，例如只換語氣或只換音量', '最後完整唱一次，不停下來改，只想著唱給誰聽'],
      next: ['從「怎麼唱」走到「為什麼想唱這首」', '練到了：說得出哪個改法有效，也能一次唱完'] },
    C: { short: '習慣用耳朵學習', desc: '你對聲音很敏銳，容易被好聽的音色吸引，常常聽著聽著就跟著唱，從模仿中找到感覺。',
      learn: '聽示範、跟著唱、再對照錄音的練習',
      strengths: ['會注意音色和聲音的細節', '容易從示範中抓到感覺', '在意聲音質感，願意慢慢調整'],
      stuck: ['唱得太像原唱，比較難找到自己的聲音', '沒有示範時，容易不知道從哪裡開始'],
      training: ['聽一小句就停掉，再憑記憶唱出來', '只借原唱的一個尾音或停頓，放進另一首熟歌', '同一句錄兩版：學原唱、照自己習慣，挑出更像自己的'],
      next: ['從「像原唱」走到「像自己」', '練到了：不聽原唱也能唱，說得出哪裡像自己'] },
    D: { short: '重視感受和表達', desc: '你唱歌時最在意感受，喜歡把自己的故事放進歌裡。有共鳴的歌，最能讓你唱出感染力。',
      learn: '從喜歡的歌和情緒出發的練習',
      strengths: ['容易投入歌曲的情緒', '對歌有自己的想法和詮釋', '願意用唱歌表達自己'],
      stuck: ['一投入情緒，容易忽略氣息和音準', '遇到沒感覺的練習，比較難持續'],
      training: ['唱之前先想：我在哪裡、對誰說、希望他做什麼', '整首只選一句最強，其他地方先收著', '錄音聽兩遍：先找有感覺的字，再找想調整的字'],
      next: ['從「我有感覺」走到「你也聽見了」', '練到了：別人聽到的感受，跟你想表達的接近'] }
  };
  // Red 的核心理念（原話），印在報告的老師評語下方
  var CORE = '能用自己的聲音，把歌唱進別人跟自己的心裡';
  // 備課參考不放在公開網頁，登入後由後端給（red-booking\tips.js）
  var TIPS = { info: {}, stages: [], ask: [] };
  var DISCLAIMER = '本報告的人格分析為 Red Vocal Studio 自訂的歌唱偏好分類，僅供教學參考，並非正式心理診斷。';
  var TEXT_FIELDS = [['strengths', '你的優勢'], ['stuck', '容易卡住的地方'], ['training', '適合你的練習方式'], ['next', '你的下一步'], ['comment', '老師評語']];

  /* 老師評語：只談人格（怎麼跟唱歌相處），不談唱歌問題 */
  var PORTRAIT = {
    A: { who: '你唱歌的安心感，來自一次又一次的累積。', more: '別人看到的是你準備得很好，背後是你願意花時間，把一件事做到安心為止。', blind: '你對自己有要求，常常先看到還不夠好的地方，忘了自己已經走了多遠。', gift: '踏實和真誠', go: '接下來，我想陪你把這份踏實，變成敢把心裡的話唱出來的勇氣。' },
    B: { who: '你是帶著好奇心在唱歌的人。', more: '別人覺得好聽就停在那裡，你會想知道為什麼好聽，所以不容易被一種唱法限制。', blind: '你習慣先想清楚才開口，有時候感受留在心裡，沒有唱出來。', gift: '想法和觀點', go: '接下來，我想陪你把理解變成感受，讓別人聽見你為什麼想唱這首歌。' },
    C: { who: '你的耳朵很敏銳，一個音色、一個尾音，就能讓你停下來聽。', more: '你不需要太多解釋，聽到了、感覺到了，就會想跟著唱。', blind: '你很會欣賞別人的聲音，有時候也因此忘了，自己的聲音也有特別的地方。', gift: '細膩和質感', go: '接下來，我想陪你從喜歡別人的聲音，走到喜歡自己的聲音。' },
    D: { who: '對你來說，唱歌就是在說自己的故事。', more: '一句歌詞，就可能讓你想起某個人、某段時間，你也願意把真實的感受放進歌裡。', blind: '你的感受很滿，有時候自己已經很感動了，別人還來不及跟上。', gift: '溫度和故事', go: '接下來，我想陪你把這份感動傳出去，讓聽的人也走進你的歌裡。' }
  };
  function portrait(ps, name) {
    var P = ps.primary.map(function (k) { return PORTRAIT[k]; }), role = function (k) { return S.TYPES[k].role; };
    if (ps.kind === 'single') {
      return name + '，你是「' + ps.role + '」。' + P[0].who + P[0].more + P[0].blind + '你帶給歌的，是' + P[0].gift + '。' +
        (ps.secondary.length ? '你身上也有' + ps.secondary.map(role).join('和') + '的一面，會讓你的歌多一種樣子。' : '') + P[0].go;
    }
    if (ps.kind === 'mixed') {
      return name + '，你同時是' + ps.primary.map(role).join('和') + '。' + P[0].who + '同時，' + P[1].who + '所以你帶給歌的，有' + P[0].gift + '，也有' + P[1].gift +
        '。這兩面有時候會拉扯，不知道該聽哪一邊的，但你不用只選一個，不同的歌可以由不同的你來唱。接下來，我想陪你讓這兩面互相幫忙，唱出只屬於你的樣子。';
    }
    return name + '，你的選擇很平均，' + ps.primary.map(role).join('、') + '的特質你都有。你不會只用一種方式靠近一首歌，換一首歌，就可能換一個你。' +
      '這樣的彈性很難得，不過選擇多了，有時候也會不確定哪一個才是自己。你帶給歌的，是豐富和變化。接下來，我想陪你找出最有感覺的那一面，讓別人一聽就知道是你。';
  }

  /** 依人格自動產生的文字 */
  function autoTexts(rec, studentName) {
    var ps = S.personality(rec.answers), out = {}, wait = '10 題填完後會自動產生。';
    // 單一型列完整內容；混合型每型 2 條；均衡型每型 1 條
    // 混合型的練習取第 1、3 條，和「練到了」對得起來
    var per = !ps.complete ? 0 : ps.kind === 'single' ? 3 : ps.kind === 'mixed' ? 2 : 1;
    ['strengths', 'stuck', 'training', 'next'].forEach(function (f) {
      if (!ps.complete) { out[f] = wait; return; }
      var n = f === 'stuck' && ps.kind !== 'single' ? 1 : per;
      out[f] = ps.primary.map(function (k) {
        var list = TYPE_INFO[k][f];
        if (f === 'training' && n === 2) list = [list[0], list[2]];
        return list.slice(0, n).map(function (x) { return '・' + x; }).join('\n');
      }).join('\n');
    });
    if (!ps.complete) out.comment = '';
    else out.comment = portrait(ps, studentName || '同學');
    return out;
  }

  /** 帶課建議：只給老師看，不印在報告上 */
  function teacherTips(answers) {
    var ps = S.personality(answers);
    return ps.complete ? ps.primary.filter(function (k) { return TIPS.info[k]; }).map(function (k) { return Object.assign({ name: S.TYPES[k].role + '（' + S.TYPES[k].name + '）' }, TIPS.info[k]); }) : [];
  }
  function setTips(t) { if (t && t.info) TIPS = t; }
  function tips() { return TIPS; }

  /* ---------- SVG 小工具 ---------- */
  var mctx = null;
  function measure(t, size, weight) {
    if (!mctx) mctx = document.createElement('canvas').getContext('2d');
    mctx.font = (weight || 400) + ' ' + size + 'px ' + FONT;
    return mctx.measureText(t).width;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  var NO_START = '，。、；：！？）」』…％%,.!?)';
  /** 換行：回傳 [{t, x}]，以「・」「1.」「【」開頭的段落，後續行縮排 */
  function wrap(text, size, maxW, weight) {
    var out = [];
    String(text || '').split('\n').forEach(function (para) {
      if (para === '') { out.push({ t: '', x: 0 }); return; }
      var m = para.match(/^(・|\d+\.\s?)/);
      var indent = m ? measure(m[0], size, weight) : 0;
      var line = '', first = true, chars = Array.from(para);
      for (var i = 0; i < chars.length; i++) {
        var ch = chars[i];
        var avail = maxW - (first ? 0 : indent);
        if (line && measure(line + ch, size, weight) > avail && NO_START.indexOf(ch) < 0) {
          out.push({ t: line, x: first ? 0 : indent }); line = ch; first = false;
        } else line += ch;
      }
      out.push({ t: line, x: first ? 0 : indent });
    });
    return out;
  }
  function txt(x, y, s, o) {
    o = o || {};
    return '<text x="' + r2(x) + '" y="' + r2(y) + '" font-size="' + (o.size || 14) + '"' +
      ' fill="' + (o.fill || INK) + '"' + (o.weight ? ' font-weight="' + o.weight + '"' : '') +
      (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') +
      (o.ls ? ' letter-spacing="' + o.ls + '"' : '') + '>' + esc(s) + '</text>';
  }
  function r2(n) { return Math.round(n * 100) / 100; }
  function poly(pts, fill, extra) {
    return '<polygon points="' + pts.map(function (p) { return r2(p[0]) + ',' + r2(p[1]); }).join(' ') + '" fill="' + fill + '"' + (extra || '') + '/>';
  }
  function fpoly(pts, fill) { return poly(pts, fill, ' stroke="' + fill + '" stroke-width="0.7" stroke-linejoin="round"'); }
  function hexToRgb(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function mix(a, b, t) {
    var x = hexToRgb(a), y = hexToRgb(b);
    return '#' + [0, 1, 2].map(function (i) { return ('0' + Math.round(x[i] + (y[i] - x[i]) * t).toString(16)).slice(-2); }).join('');
  }

  /* ---------- Q 版低多邊形角色 ---------- */
  var SKIN_L = '#FCE7D8', SKIN_D = '#E5B697', HAIR = '#3A2A2B', HAIR_L = '#574244';
  function lowpolyHead() {
    var s = '', cx = 0, cy = -22, rx = 36, ry = 33, n = 10, vs = [];
    for (var k = 0; k < n; k++) { var a = (k + 0.5) / n * Math.PI * 2; vs.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    for (k = 0; k < n; k++) {
      var p = vs[k], q = vs[(k + 1) % n];
      var mid = Math.atan2((p[1] + q[1]) / 2 - cy, (p[0] + q[0]) / 2 - cx);
      var lit = 0.5 + 0.5 * Math.cos(mid - (-2.3));      // 左上打光
      var inner = [cx + (p[0] + q[0] - 2 * cx) * 0.18, cy + (p[1] + q[1] - 2 * cy) * 0.18 - 2];
      s += fpoly([inner, p, q], mix(SKIN_D, SKIN_L, 0.25 + 0.75 * lit));
      s += fpoly([[cx - 1, cy - 2], inner, p], mix(SKIN_D, SKIN_L, 0.45 + 0.55 * lit));
      s += fpoly([[cx - 1, cy - 2], q, inner], mix(SKIN_D, SKIN_L, 0.35 + 0.65 * lit));
    }
    return s;
  }
  function hair() {
    var s = fpoly([[-39, -20], [-38, -40], [-27, -55], [-8, -61], [12, -59], [29, -50], [39, -35], [40, -18], [33, -26], [24, -36], [11, -33], [1, -41], [-9, -32], [-21, -37], [-31, -27]], HAIR);
    s += fpoly([[-27, -55], [-8, -61], [-14, -46]], HAIR_L);
    s += fpoly([[12, -59], [29, -50], [16, -46]], HAIR_L);
    s += fpoly([[-38, -40], [-27, -55], [-30, -38]], HAIR_L);
    return s;
  }
  function face() {
    var s = '';
    [-12, 12].forEach(function (x) {
      s += poly([[x, -24], [x + 4.5, -20.5], [x + 4.5, -13.5], [x, -10], [x - 4.5, -13.5], [x - 4.5, -20.5]], '#2B1B1E');
      s += poly([[x - 2.4, -20.5], [x + 0.8, -20.5], [x - 1, -16.8]], '#FFFFFF');
    });
    [-21, 21].forEach(function (x) {
      s += poly([[x - 5, -7], [x - 2.5, -10], [x + 2.5, -10], [x + 5, -7], [x + 2.5, -4], [x - 2.5, -4]], '#F09A9E', ' opacity="0.55"');
    });
    s += poly([[-3.5, -5], [3.5, -5], [0, -1]], '#B23A4C');
    return s;
  }
  function body(T) {
    var s = '';
    s += '<ellipse cx="0" cy="62" rx="27" ry="4.5" fill="#000" opacity="0.12"/>';
    // 腿與鞋
    s += fpoly([[-12, 38], [-3, 38], [-4, 55], [-12, 55]], '#2A2627');
    s += fpoly([[3, 38], [12, 38], [12, 55], [4, 55]], '#2A2627');
    s += fpoly([[-15, 54], [-2, 54], [-2, 59], [-16, 59]], T.dark);
    s += fpoly([[2, 54], [15, 54], [16, 59], [2, 59]], T.dark);
    // 手臂
    s += fpoly([[-15, 12], [-26, 29], [-20, 33], [-11, 19]], T.dark);
    s += fpoly([[15, 12], [26, 29], [20, 33], [11, 19]], T.color);
    s += fpoly([[-27, 30], [-23, 27], [-19, 30], [-20, 35], [-25, 35]], SKIN_D);
    s += fpoly([[27, 30], [23, 27], [19, 30], [20, 35], [25, 35]], SKIN_L);
    // 上身（多邊形切面）
    var c = [0, 24];
    s += fpoly([[-15, 9], [15, 9], c], T.light);
    s += fpoly([[-15, 9], c, [-20, 41]], T.color);
    s += fpoly([[15, 9], [20, 41], c], T.dark);
    s += fpoly([[-20, 41], c, [20, 41]], mix(T.color, T.dark, 0.5));
    s += fpoly([[-6, 9], [6, 9], [0, 17]], '#FFFFFF');
    return s;
  }
  function cube(x, y, z, T) {
    return poly([[x, y - z], [x + z, y - z / 2], [x, y], [x - z, y - z / 2]], T.light) +
      poly([[x - z, y - z / 2], [x, y], [x, y + z], [x - z, y + z / 2]], T.color) +
      poly([[x, y], [x + z, y - z / 2], [x + z, y + z / 2], [x, y + z]], T.dark);
  }
  function star(x, y, r, fill) {
    return poly([[x, y - r], [x + r * 0.28, y - r * 0.28], [x + r, y], [x + r * 0.28, y + r * 0.28], [x, y + r], [x - r * 0.28, y + r * 0.28], [x - r, y], [x - r * 0.28, y - r * 0.28]], fill);
  }
  function accessoryBack(type, T) {
    if (type === 'D') return fpoly([[-36, -36], [-50, -30], [-56, -12], [-48, -2], [-44, -18], [-36, -22]], HAIR) + fpoly([[-50, -30], [-56, -12], [-49, -16]], HAIR_L) +
      fpoly([[-38, -38], [-34, -30], [-40, -27]], T.color);
    if (type === 'C') return '<polyline points="-37,-22 -33,-48 -18,-64 0,-68 18,-64 33,-48 37,-22" fill="none" stroke="' + T.dark + '" stroke-width="5" stroke-linejoin="round"/>';
    return '';
  }
  function accessory(type, T) {
    var s = '';
    if (type === 'A') { // 一疊方塊：穩穩累積
      s += cube(36, 30, 7, T) + cube(36, 16, 7, T) + cube(36, 2, 7, T);
      s += star(-44, -46, 5, T.light);
    } else if (type === 'B') { // 眼鏡＋放大鏡：理性探索
      [-12, 12].forEach(function (x) {
        s += '<polygon points="' + [[x - 8, -21], [x - 3, -26], [x + 4, -26], [x + 8, -21], [x + 7, -12], [x - 7, -12]].map(function (p) { return p.join(','); }).join(' ') + '" fill="none" stroke="#2B1B1E" stroke-width="1.6"/>';
      });
      s += '<line x1="-4" y1="-21" x2="4" y2="-21" stroke="#2B1B1E" stroke-width="1.6"/>';
      s += '<line x1="24" y1="32" x2="31" y2="22" stroke="' + T.dark + '" stroke-width="4" stroke-linecap="round"/>';
      s += '<polygon points="31,9 38,12 41,19 38,26 31,29 24,26 21,19 24,12" fill="#E9F1F8" fill-opacity="0.75" stroke="' + T.color + '" stroke-width="3"/>';
      s += poly([[27, 14], [32, 13], [26, 20]], '#FFFFFF');
    } else if (type === 'C') { // 耳機＋音符：聽與模仿
      s += poly([[-44, -28], [-35, -29], [-33, -10], [-42, -9]], T.color) + poly([[-44, -28], [-39, -28.5], [-40, -9], [-42, -9]], T.light);
      s += poly([[44, -28], [35, -29], [33, -10], [42, -9]], T.color) + poly([[44, -28], [39, -28.5], [40, -9], [42, -9]], T.dark);
      s += '<line x1="50" y1="-58" x2="50" y2="-40" stroke="' + T.dark + '" stroke-width="2.5"/>';
      s += poly([[50, -58], [58, -54], [58, -50], [50, -53]], T.dark);
      s += poly([[44, -42], [49, -44], [52, -40], [48, -36], [43, -38]], T.color);
    } else if (type === 'D') { // 麥克風＋星星：情感創作
      s += poly([[22, 33], [26, 31], [31, 18], [28, 17]], '#3B3B3B');
      s += '<polygon points="30,4 36,6 38,12 36,18 30,20 24,18 22,12 24,6" fill="#6A6A6A"/>';
      s += poly([[24, 6], [30, 4], [27, 12]], '#9A9A9A') + poly([[30, 4], [36, 6], [33, 11]], '#828282');
      s += star(-44, -48, 6, T.light) + star(50, -40, 4.5, T.color) + star(-50, -22, 3.5, T.color);
    }
    return s;
  }
  /** 人格圖示：山、指南針、聲波、火焰（24×24 線條圖） */
  function icon(type, x, y, size) {
    var d = {
      A: '<path d="M3 20 9 5l3.5 5L16 7l5 13Z"/>',
      B: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5Z"/>',
      C: '<path d="M3 10v4M7.5 5v14M12 8.5v7M16.5 6.5v11M21 10v4"/>',
      D: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>'
    }[type];
    return '<g transform="translate(' + r2(x) + ',' + r2(y) + ') scale(' + r2(size / 24) + ')" fill="none" stroke="' + S.TYPES[type].color + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + d + '</g>';
  }
  /** 畫一個角色，(x, y) 為左上角，size 為高度 */
  function character(type, x, y, size) {
    var T = S.TYPES[type];
    var k = size / 140;
    return '<g transform="translate(' + r2(x + size * 0.5) + ',' + r2(y + size * 0.52) + ') scale(' + r2(k) + ')">' +
      accessoryBack(type, T) + body(T) + lowpolyHead() + hair() + face() + accessory(type, T) + '</g>';
  }
  function characterSVG(type, size) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '">' + character(type, 0, 0, size) + '</svg>';
  }

  /* ---------- 四象限 ---------- */
  function quadrant(x, y, size, point) {
    var s = '', h = size / 2, cx = x + h, cy = y + h;
    var cells = [['B', x, y], ['D', cx, y], ['A', x, cy], ['C', cx, cy]];
    cells.forEach(function (c) {
      var T = S.TYPES[c[0]];
      s += '<rect x="' + c[1] + '" y="' + c[2] + '" width="' + h + '" height="' + h + '" fill="' + T.color + '" fill-opacity="0.1"/>';
      var right = c[1] > x, bottom = c[2] > y;
      s += txt(right ? c[1] + h - 7 : c[1] + 7, bottom ? c[2] + h - 8 : c[2] + 17, T.role, { size: 12, fill: T.color, weight: 700, anchor: right ? 'end' : 'start' });
    });
    s += '<rect x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" fill="none" stroke="' + LINE + '"/>';
    s += '<line x1="' + x + '" y1="' + cy + '" x2="' + (x + size) + '" y2="' + cy + '" stroke="#BFB3B3"/>';
    s += '<line x1="' + cx + '" y1="' + y + '" x2="' + cx + '" y2="' + (y + size) + '" stroke="#BFB3B3"/>';
    s += txt(cx, y - 6, '自主探索', { size: 11, fill: GREY, anchor: 'middle' });
    s += txt(cx, y + size + 15, '引導學習', { size: 11, fill: GREY, anchor: 'middle' });
    s += txt(x - 5, cy + 4, '結構', { size: 11, fill: GREY, anchor: 'end' });
    s += txt(x + size + 5, cy + 4, '體驗', { size: 11, fill: GREY, anchor: 'start' });
    if (point) {
      var px = cx + point.x * h * 0.6, py = cy - point.y * h * 0.6;
      s += '<circle cx="' + r2(px) + '" cy="' + r2(py) + '" r="11" fill="' + WINE + '" fill-opacity="0.18"/>';
      s += '<circle cx="' + r2(px) + '" cy="' + r2(py) + '" r="6" fill="' + WINE + '" stroke="#fff" stroke-width="2"/>';
    }
    return s;
  }

  /* ---------- A4 報告 ---------- */
  function fmtDate(d) { return (d || '').replace(/-/g, '/'); }
  function svgOpen() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" font-family="' + FONT + '">' +
      '<rect width="' + W + '" height="' + H + '" fill="#FFFFFF"/>';
  }
  function sectionTitle(x, y, t, en) {
    return '<rect x="' + x + '" y="' + r2(y - 15) + '" width="5" height="19" fill="' + WINE + '"/>' +
      txt(x + 14, y, t, { size: 18, weight: 700 }) +
      (en ? txt(x + 14 + measure(t, 18, 700) + 10, y, en, { size: 10, fill: '#B5A9A9', ls: 2 }) : '');
  }
  function footer(page, total) {
    return '<line x1="48" y1="' + (H - 50) + '" x2="' + (W - 48) + '" y2="' + (H - 50) + '" stroke="' + LINE + '"/>' +
      txt(48, H - 30, DISCLAIMER, { size: 10, fill: '#8A7F7F' }) +
      txt(W - 48, H - 30, 'RED VOCAL STUDIO' + (total > 1 ? ' ・ ' + page + ' / ' + total : ''), { size: 10, fill: '#8A7F7F', anchor: 'end', ls: 1 });
  }
  function paraBlock(x, y, w, text, size, lh, fill) {
    var lines = wrap(text, size, w), s = '';
    lines.forEach(function (l, i) {
      var isHead = /^【.*】$/.test(l.t);
      s += txt(x + l.x, y + i * lh, l.t, { size: size, fill: isHead ? WINE : (fill || INK), weight: isHead ? 700 : 400 });
    });
    return { svg: s, h: lines.length * lh };
  }

  /** 上半頁：頁首、人格、比例 */
  function topHalf(st, rec) {
    var ps = S.personality(rec.answers);
    var s = '';
    s += '<rect width="' + W + '" height="106" fill="#111111"/>';
    s += poly([[W - 250, 0], [W, 0], [W, 106], [W - 170, 106]], '#1C1C1C');
    s += poly([[W - 170, 106], [W, 106], [W, 54]], '#241417');
    s += '<rect y="106" width="' + W + '" height="6" fill="' + WINE + '"/>';
    s += '<circle cx="58" cy="44" r="7" fill="' + WINE_L + '"/>';
    s += txt(74, 52, 'RED VOCAL STUDIO', { size: 25, weight: 700, fill: '#FFFFFF', ls: 3 });
    s += txt(50, 82, '歌唱人格分析報告', { size: 15, fill: '#D8B5BC', ls: 2 });
    s += txt(W - 48, 48, st.name, { size: 24, weight: 700, fill: '#FFFFFF', anchor: 'end' });
    s += txt(W - 48, 71, '填寫日期 ' + fmtDate(rec.date), { size: 12, fill: '#BDB3B3', anchor: 'end' });
    if (rec.song) s += txt(W - 48, 90, '在練曲目《' + rec.song + '》', { size: 12, fill: '#BDB3B3', anchor: 'end' });

    // 學習人格
    s += sectionTitle(48, 150, '你的歌唱人格', 'VOCAL PERSONALITY');
    if (ps.complete) {
      var keys = ps.primary, n = keys.length, cs = n === 1 ? 158 : n === 2 ? 112 : 80;
      keys.forEach(function (k, i) {
        var off = n === 1 ? 4 : n === 2 ? i * 74 - 6 : i * 46 - 6;
        s += character(k, 48 + off, 170 + (n === 1 ? 0 : 14 + (i % 2) * 34), cs);
      });
      var nx = 230, col = ps.kind === 'single' ? S.TYPES[keys[0]].color : WINE;
      if (ps.kind === 'single') {
        var T1 = S.TYPES[keys[0]];
        s += icon(keys[0], nx, 181, 32);
        s += txt(nx + 42, 209, T1.role, { size: 32, weight: 700, fill: col });
        s += txt(nx + 42 + measure(T1.role, 32, 700) + 12, 207, T1.en, { size: 11, fill: GREY, ls: 2 });
        s += txt(nx, 238, T1.name, { size: 15, weight: 700 });
        s += txt(nx, 262, '「' + T1.motto.replace(/。$/, '') + '」', { size: 13, weight: 700, fill: col });
      } else {
        keys.forEach(function (k, i) { s += icon(k, nx + i * 28, 170, 22); });
        s += txt(nx, 219, ps.role, { size: n === 2 ? 25 : 26, weight: 700, fill: col });
        s += txt(nx, 242, ps.sub, { size: 14, weight: 700 });
        s += txt(nx, 261, keys.map(function (k) { return S.TYPES[k].en; }).join(' × '), { size: 9, fill: GREY, ls: 0.5 });
      }
      var desc = ps.kind === 'single' ? TYPE_INFO[keys[0]].desc :
        ps.kind === 'mixed' ? '你同時有兩種特質：' + keys.map(function (k) { return TYPE_INFO[k].short; }).join('，也') + '。唱不同的歌時，可以讓不同的一面帶著你走。' :
          '你的選擇平均分布在三種類型，彈性很大。可以多方嘗試，找出最有感的練習方式。';
      if (ps.secondary.length) desc += '\n輔助人格：' + ps.secondary.map(function (k) { return S.TYPES[k].role; }).join('、');
      s += paraBlock(nx, 286, 298, desc, 13, 20).svg;
      s += quadrant(576, 178, 140, ps.point);
    } else {
      s += txt(48, 196, '問卷尚未填完（已填 ' + ps.answered + ' / ' + S.TOTAL + ' 題），暫不判斷歌唱人格。', { size: 14, fill: GREY });
    }
    // 四型比例
    var by = 380;
    s += txt(48, by, '四型人格比例', { size: 13, weight: 700, fill: GREY });
    S.TYPE_KEYS.forEach(function (k, i) {
      var T = S.TYPES[k], yy = by + 12 + i * 23, bw = 156;
      s += '<rect x="48" y="' + (yy + 2) + '" width="12" height="12" rx="2" fill="' + T.color + '"/>';
      s += txt(66, yy + 13, T.role, { size: 12, weight: 700 }) + txt(106, yy + 13, T.name, { size: 11, fill: GREY });
      s += '<rect x="172" y="' + (yy + 4) + '" width="' + bw + '" height="9" rx="4.5" fill="#EFE8E8"/>';
      if (ps.pct[k] > 0) s += '<rect x="172" y="' + (yy + 4) + '" width="' + r2(bw * ps.pct[k] / 100) + '" height="9" rx="4.5" fill="' + T.color + '"/>';
      s += txt(374, yy + 13, ps.pct[k] + '%', { size: 12, weight: 700, anchor: 'end' });
    });
    // 雙維度
    s += txt(414, by, '雙維度學習傾向', { size: 13, weight: 700, fill: GREY });
    [['結構導向', 'structure', '體驗導向', 'experience'], ['引導學習', 'guided', '自主探索', 'self']].forEach(function (d, i) {
      var yy = by + 18 + i * 44, x0 = 414, bw = W - 48 - x0, a = ps.dims[d[1]], b = ps.dims[d[3]];
      s += txt(x0, yy + 10, d[0] + ' ' + a + '%', { size: 12, weight: 700, fill: WINE });
      s += txt(W - 48, yy + 10, d[2] + ' ' + b + '%', { size: 12, weight: 700, fill: '#555', anchor: 'end' });
      s += '<rect x="' + x0 + '" y="' + (yy + 18) + '" width="' + bw + '" height="10" rx="5" fill="#D9D2D2"/>';
      if (a > 0) s += '<rect x="' + x0 + '" y="' + (yy + 18) + '" width="' + r2(bw * a / 100) + '" height="10" rx="5" fill="' + WINE + '"/>';
    });

    if (rec.goal) {
      var gl = wrap(rec.goal, 13, 620);
      s += txt(48, 506, '本次目標', { size: 13, weight: 700, fill: WINE }) + txt(112, 506, gl[0].t + (gl.length > 1 ? '…' : ''), { size: 13 });
    }
    return s;
  }

  /** 文字區：左欄優勢＋卡住、右欄練習、下方評語；回傳底部位置 */
  function textArea(y, rec, texts, k) {
    var s = '', fs = r2(13 * k), lh = 21 * k, colW = 326, rx = 414;
    function sec(x, yy, w, title, en, body) {
      var b = paraBlock(x, yy + 30 * k, w, body, fs, lh);
      s += sectionTitle(x, yy, title, en) + b.svg;
      return yy + 30 * k + b.h + 20 * k;
    }
    var l = sec(48, y, colW, '你的優勢', 'STRENGTHS', texts.strengths);
    l = sec(48, l, colW, '容易卡住的地方', 'WATCH OUT', texts.stuck);
    var r = sec(rx, y, W - 48 - rx, '適合你的練習方式', 'PRACTICE', texts.training);
    r = sec(rx, r, W - 48 - rx, '你的下一步', 'NEXT STEP', texts.next);
    y = Math.max(l, r) + 8 * k;
    s += sectionTitle(48, y, '老師評語', "TEACHER'S NOTE");
    y += 16;
    var cm = wrap(texts.comment || '', fs, W - 96 - 44);
    var boxH = r2(Math.max(cm.length, 2) * lh + 28 * k);
    s += '<rect x="48" y="' + r2(y) + '" width="' + (W - 96) + '" height="' + boxH + '" rx="10" fill="' + SOFT + '"/>';
    s += '<rect x="48" y="' + r2(y) + '" width="4" height="' + boxH + '" fill="' + WINE + '"/>';
    cm.forEach(function (ln, i) { s += txt(72 + ln.x, y + 24 * k + i * lh, ln.t, { size: fs }); });
    y += boxH + 20;
    s += txt(48, y, CORE, { size: 14, weight: 700, fill: WINE });
    s += txt(W - 48, y, '— Red', { size: 14, weight: 700, fill: WINE, anchor: 'end' });
    return { svg: s, bottom: y };
  }

  /** 產生報告 SVG：正常一頁；老師寫得很長時，文字區移到第 2 頁 */
  function buildPages(student, rec) {
    var auto = autoTexts(rec, student.name), texts = {}, limit = H - 58, k, a;
    TEXT_FIELDS.forEach(function (f) {
      var v = rec.texts && rec.texts[f[0]];
      texts[f[0]] = v && !v.auto ? v.text : auto[f[0]];
    });
    var top = topHalf(student, rec);
    for (k = 1.15; k >= 0.88; k -= 0.03) {
      a = textArea(rec.goal ? 550 : 530, rec, texts, k);
      if (a.bottom <= limit) return [svgOpen() + top + a.svg + footer(1, 1) + '</svg>'];
    }
    var head2 = '<rect width="' + W + '" height="56" fill="#111111"/><rect y="56" width="' + W + '" height="4" fill="' + WINE + '"/>' +
      txt(48, 34, 'RED VOCAL STUDIO', { size: 16, weight: 700, fill: '#FFFFFF', ls: 2 }) +
      txt(W - 48, 34, student.name + '　' + fmtDate(rec.date), { size: 13, fill: '#D8CFCF', anchor: 'end' });
    for (k = 1.08; k > 0.5; k -= 0.06) { a = textArea(100, rec, texts, k); if (a.bottom <= limit) break; }
    return [svgOpen() + top + footer(1, 2) + '</svg>', svgOpen() + head2 + a.svg + footer(2, 2) + '</svg>'];
  }

  window.RVSReport = {
    autoTexts: autoTexts, teacherTips: teacherTips, buildPages: buildPages, characterSVG: characterSVG,
    TEXT_FIELDS: TEXT_FIELDS, CORE: CORE, setTips: setTips, tips: tips, DISCLAIMER: DISCLAIMER, WINE: WINE, W: W, H: H
  };
})();
