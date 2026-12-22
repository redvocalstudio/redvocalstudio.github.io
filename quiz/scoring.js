/* RED VOCAL STUDIO 歌唱人格分析系統 V3.0
 * scoring.js — 10 題問卷與人格判斷（瀏覽器與 Node 測試共用）
 */
(function (root) {
  'use strict';

  // 人格代號：A 穩健累積、B 理性探索、C 感官模仿、D 情感創作
  // k：學生圈的選項 A、B、C、D 依序代表哪一型（選項順序是打散的）
  var QUESTIONS = [
    { q: '聽到很喜歡的歌，你最容易？', o: ['好奇歌手怎麼唱的', '想起自己的故事', '反覆聽到很熟', '不自覺跟著哼'], k: 'BDAC' },
    { q: '高音一直唱不好，你會？', o: ['聽別人怎麼唱，找感覺', '從簡單的音慢慢往上', '帶入不同情緒試唱', '找出哪裡出問題'], k: 'CADB' },
    { q: '什麼最讓你想練唱？', o: ['找到很想表達的歌', '發現有趣的新技巧', '聽到很想學的聲音', '感覺自己在進步'], k: 'DBCA' },
    { q: '學新技巧，你希望老師？', o: ['拆成步驟慢慢教', '直接示範給我聽', '先解釋原理', '放進歌裡讓我體會'], k: 'ACBD' },
    { q: '練了幾次都沒進步，你會？', o: ['找出卡住的原因', '唱喜歡的歌找回動力', '換個示範再試', '先從簡單的練起'], k: 'BDCA' },
    { q: '聽自己的錄音，你最在意？', o: ['音色是不是我喜歡的', '哪裡沒唱好、為什麼', '有沒有比上次穩', '有沒有唱出感覺'], k: 'CBAD' },
    { q: '你最想聽到老師說？', o: ['我聽見了這首歌的故事', '你比上次更穩了', '你理解唱法的關鍵了', '你的聲音很有質感'], k: 'DABC' },
    { q: '準備演出，你最想花時間在？', o: ['把整首歌練穩', '想怎麼唱出自己的故事', '調整音色和聲音細節', '研究每段的技巧'], k: 'ADCB' },
    { q: '哪種翻唱最吸引你？', o: ['音色特別迷人', '情緒最打動我', '唱法巧妙，想研究', '完整又穩定'], k: 'CDBA' },
    { q: '三個月後，你最想做到？', o: ['能自己解決唱歌問題', '唱得穩、有自信', '唱出自己的情感與風格', '唱出喜歡的音色'], k: 'BADC' }
  ];
  var TOTAL = QUESTIONS.length;

  var TYPES = {
    A: { key: 'A', role: '築聲者', name: '穩健累積型', en: 'THE BUILDER', motto: '每一次練習，都讓我更接近理想的聲音。', color: '#A66A12', light: '#E3B45C', dark: '#70460A' },
    B: { key: 'B', role: '探聲者', name: '理性探索型', en: 'THE EXPLORER', motto: '比起知道怎麼唱，我更想知道為什麼。', color: '#3A6FB5', light: '#7FAAE0', dark: '#23497B' },
    C: { key: 'C', role: '聆聲者', name: '感官模仿型', en: 'THE MIRROR', motto: '用耳朵探索，用身體記住聲音。', color: '#25806A', light: '#62B8A0', dark: '#175446' },
    D: { key: 'D', role: '繪聲者', name: '情感創作型', en: 'THE ARTIST', motto: '讓每一首歌，都有屬於我的故事。', color: '#C2455A', light: '#E88A99', dark: '#872A3B' }
  };
  var TYPE_KEYS = ['A', 'B', 'C', 'D'];

  function isOpt(v) { return TYPE_KEYS.indexOf(v) >= 0; }
  function optIndex(v) { return TYPE_KEYS.indexOf(v); }
  function answered(answers) { return (answers || []).filter(isOpt).length; }
  function tally(list) {
    var c = { A: 0, B: 0, C: 0, D: 0 };
    list.forEach(function (x) { if (isOpt(x)) c[x]++; });
    return c;
  }

  /** 把學生圈的選項換成人格代號 */
  function typeOf(i, v) { return isOpt(v) && QUESTIONS[i] ? QUESTIONS[i].k.charAt(optIndex(v)) : null; }

  /** 歌唱人格（10 題全算） */
  function personality(answers) {
    var types = (answers || []).slice(0, TOTAL).map(function (v, i) { return typeOf(i, v); });
    var counts = tally(types), n = answered(types), pct = {};
    function per(x) { return Math.round(x / TOTAL * 100); }
    TYPE_KEYS.forEach(function (k) { pct[k] = per(counts[k]); });
    var dims = {
      structure:  per(counts.A + counts.B),
      experience: per(counts.C + counts.D),
      guided:     per(counts.A + counts.C),
      self:       per(counts.B + counts.D)
    };
    var res = { complete: n === TOTAL, answered: n, counts: counts, pct: pct, dims: dims };
    if (!res.complete) return res;

    var max = Math.max(counts.A, counts.B, counts.C, counts.D);
    var top = TYPE_KEYS.filter(function (k) { return counts[k] === max; });
    res.kind = top.length === 1 ? 'single' : top.length === 2 ? 'mixed' : 'balanced';
    res.primary = top;
    res.secondary = [];
    if (res.kind !== 'balanced') {
      var rest = TYPE_KEYS.filter(function (k) { return counts[k] > 0 && counts[k] < max; });
      if (rest.length) {
        var m2 = Math.max.apply(null, rest.map(function (k) { return counts[k]; }));
        var sec = rest.filter(function (k) { return counts[k] === m2; });
        if (sec.length <= 2) res.secondary = sec;   // 三型並列第二 → 不列輔助
      }
    }
    if (res.kind === 'single') res.label = TYPES[top[0]].name;
    else if (res.kind === 'mixed') res.label = TYPES[top[0]].name.slice(0, 2) + '＋' + TYPES[top[1]].name.slice(0, 2) + '混合型';
    else res.label = '多元均衡型';
    // role 主標題、sub 副標題
    var roles = top.map(function (k) { return TYPES[k].role; }).join(' × ');
    res.role = res.kind === 'balanced' ? res.label : roles;
    res.sub = res.kind === 'balanced' ? roles : res.label;
    // 四象限座標：x 右＝體驗、左＝結構；y 上＝自主、下＝引導（範圍 -1～1）
    res.point = {
      x: (counts.C + counts.D - counts.A - counts.B) / TOTAL,
      y: (counts.B + counts.D - counts.A - counts.C) / TOTAL
    };
    return res;
  }

  /** 舊版問卷題目不同，不能沿用答案：舊內容原封不動收在 old 裡，請學生重新填 */
  function migrateRecord(r) {
    if (r.v === 3) return r;
    var texts = r.texts || {};
    r.old = { v: r.v || 1, answers: r.answers, texts: r.texts, scores: r.scores, self: r.self, v1: r.v1 };
    r.answers = QUESTIONS.map(function () { return null; });
    r.texts = texts.comment && !texts.comment.auto ? { comment: texts.comment } : {};
    delete r.scores; delete r.self; delete r.v1;
    r.legacy = true;
    r.v = 3;
    return r;
  }

  var api = {
    QUESTIONS: QUESTIONS, TOTAL: TOTAL, TYPES: TYPES, TYPE_KEYS: TYPE_KEYS,
    typeOf: typeOf, personality: personality, answered: answered, isOpt: isOpt, optIndex: optIndex,
    migrateRecord: migrateRecord
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RVSScoring = api;
})(this);
