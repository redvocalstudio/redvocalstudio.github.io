/* app.js — 歌唱人格分析系統網頁版：登入、同步、學生管理、問卷、報告、前後比較、備份
 * 學生資料只在記憶體和試算表，不存在這台裝置；裝置只存登入通行碼 */
(function () {
  'use strict';
  var S = window.RVSScoring, R = window.RVSReport;
  var TEXT_FIELDS = R.TEXT_FIELDS;
  var app = document.getElementById('app');
  var view = { name: 'list' };
  var draft = null, dirty = false, pngCache = null;

  /* ---------- 資料 ---------- */
  function normalize(d) {
    d = d && typeof d === 'object' ? d : {};
    d.version = 3;
    d.students = Array.isArray(d.students) ? d.students : [];
    d.settings = d.settings || {};
    d.students.forEach(function (s) { s.records = (Array.isArray(s.records) ? s.records : []).map(S.migrateRecord); });
    return d;
  }
  var db = normalize({});
  function save() { push(); return true; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function pad(n) { return ('0' + n).slice(-2); }
  function getStu(id) { return db.students.filter(function (s) { return s.id === id; })[0]; }
  function getRec(st, id) { return st && st.records.filter(function (r) { return r.id === id; })[0]; }
  function sortedRecs(st) { return st.records.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }); }
  function latest(st) { var r = sortedRecs(st); return r[r.length - 1]; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function typeTag(ps) {
    if (!ps.complete) return '<span class="muted">問卷未填完</span>';
    var col = ps.kind === 'single' ? S.TYPES[ps.primary[0]].color : '#7A1E2C';
    return '<span class="tag" style="background:' + col + '">' + esc(ps.role) + '</span>';
  }

  /* ---------- 共用 UI ---------- */
  var toastTimer;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, 3200);
  }
  function banner() {
    document.getElementById('banner').innerHTML = broken.length ? '試算表「分析紀錄」有 ' + broken.length + ' 位學生的內容讀不出來（' + esc(broken.join('、')) + '），可能被手動改過。請用試算表的版本記錄還原。' : '';
  }
  function go(name, params) {
    if (view.name === 'edit' && dirty && name !== 'edit') {
      if (!confirm('這份問卷還沒儲存，確定要離開嗎？')) return;
    }
    dirty = false;
    view = Object.assign({ name: name }, params || {});
    render();
    window.scrollTo(0, 0);
  }
  function render() {
    banner();
    document.getElementById('nav').hidden = !token || !loaded;
    if (!token) return vLogin();
    if (!loaded) return vLoading();
    ({ list: vList, student: vStudent, edit: vEdit, report: vReport, compare: vCompare, settings: vSettings }[view.name] || vList)();
  }

  /* ---------- 學生列表 ---------- */
  function vList() {
    var q = (view.q || '').trim();
    var list = db.students.filter(function (s) { return !q || s.name.indexOf(q) >= 0 || [s.note, s.contact, s.account].join(' ').indexOf(q) >= 0; })
      .sort(function (a, b) { var la = latest(a), lb = latest(b); return ((lb && lb.date) || b.createdAt || '').localeCompare((la && la.date) || a.createdAt || ''); });
    var h = '<div class="head"><div><h1>學生</h1><div class="muted">共 ' + db.students.length + ' 位學生</div></div>' +
      '<div class="row"><input type="search" id="q" placeholder="搜尋姓名、手機或備註" value="' + esc(q) + '" style="width:200px">' +
      '<button class="btn" data-act="reload">重新整理</button><button class="btn primary" data-act="newStu">＋ 新增學生</button></div></div>';
    h += '<div id="newStu"></div>';
    if (!db.students.length) {
      h += '<div class="card empty"><p style="font-size:17px">還沒有學生資料</p><p>學生在網站做完測驗，就會自動出現在這裡。也可以按「＋ 新增學生」自己輸入。</p></div>';
    } else if (!list.length) h += '<div class="card empty">找不到符合的學生</div>';
    else {
      h += '<div class="students">';
      list.forEach(function (s) {
        var r = latest(s), ps = r ? S.personality(r.answers) : null;
        var av = ps && ps.complete ? R.characterSVG(ps.primary[0], 52) : '<span>' + esc(s.name.slice(0, 1)) + '</span>';
        h += '<div class="stu" data-act="openStu" data-id="' + s.id + '"><div class="av">' + av + '</div><div><b>' + esc(s.name) + '</b>' +
          '<span class="muted">' + (r ? r.date.replace(/-/g, '/') + '・共 ' + s.records.length + ' 次' : '還沒填問卷') + '</span>' + (r ? '<div style="margin-top:6px">' + typeTag(ps) + '</div>' : '') + acctLine(s) +
          (hints(s).length ? '<span class="warn">請確認是不是同一位</span>' : '') + '</div></div>';
      });
      h += '</div>';
    }
    app.innerHTML = h;
    var qi = document.getElementById('q');
    qi.addEventListener('input', function () { view.q = qi.value; var pos = qi.selectionStart; vList(); var n = document.getElementById('q'); n.focus(); n.setSelectionRange(pos, pos); });
  }
  function stuForm(st) {
    return '<div class="card"><h2>' + (st ? '修改學生資料' : '新增學生') + '</h2><div class="grid2">' +
      '<div><label class="f">姓名 *</label><input type="text" id="sName" value="' + esc(st ? st.name : '') + '" maxlength="30"></div>' +
      '<div><label class="f">備註（聯絡方式、程度、目標等）</label><input type="text" id="sNote" value="' + esc(st ? st.note : '') + '" maxlength="120"></div></div>' +
      '<div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn" data-act="cancelStu">取消</button>' +
      '<button class="btn primary" data-act="saveStu" data-id="' + (st ? st.id : '') + '">儲存</button></div></div>';
  }

  /* ---------- 登入與同步（資料存在預約試算表「分析紀錄」） ---------- */
  var API = 'https://script.google.com/macros/s/AKfycbwfEpRdt6C0oictzKlHtEokyRoKYeLqBjWtc856ag0yPd9HNQ1cg_1tjiOMsm7MOYtL/exec';
  var TOKEN = window.RVS_DEMO ? 'pv-teacher' : 'rvs-teacher';
  var token = '', loaded = false, loadErr = '', pulling = false, pushing = false, pushErr = '';
  var synced = {};                 // 編號 → { rev, json }：上次跟試算表一致的內容
  var quizzes = [], accounts = [], usedElse = {}, broken = [];

  function call(fn, data) {
    if (window.RVS_DEMO) return window.RVS_DEMO(fn, data);
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 45000);
    return fetch(API, { method: 'POST', body: JSON.stringify({ fn: fn, data: data }), credentials: 'omit', signal: ctl.signal })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (r) { clearTimeout(t); if (!r || r.error || r.busy) throw new Error('retry'); return r; }, function (e) { clearTimeout(t); throw e; });
  }
  function readToken() { try { return localStorage.getItem(TOKEN) || sessionStorage.getItem(TOKEN) || ''; } catch (e) { return ''; } }
  function setToken(v, keep) {
    token = v;
    try {
      localStorage.removeItem(TOKEN); sessionStorage.removeItem(TOKEN);
      if (v) (keep ? localStorage : sessionStorage).setItem(TOKEN, v);
    } catch (e) {}
  }
  function vLogin(msg) {
    document.getElementById('nav').hidden = true;
    app.innerHTML = '<form class="card login" id="loginForm"><h2>老師登入</h2><label class="f" for="pw">老師密碼</label>' +
      '<input type="password" id="pw" autocomplete="current-password">' +
      '<label class="keep"><input type="checkbox" id="keep"> 記住這台裝置 30 天（共用的電腦請不要勾）</label>' +
      '<p class="err" id="loginMsg" role="alert"' + (msg ? '' : ' hidden') + '>' + esc(msg || '') + '</p><button class="btn primary" id="loginGo">登入</button></form>';
    document.getElementById('loginForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var pw = document.getElementById('pw'), go = document.getElementById('loginGo'), keep = document.getElementById('keep').checked;
      var err = function (t) { var m = document.getElementById('loginMsg'); if (!m) return; m.hidden = false; m.textContent = t; go.disabled = false; go.textContent = '登入'; };
      if (!pw.value.trim()) return err('請輸入老師密碼。');
      go.disabled = true; go.textContent = '登入中…';
      call('teacherLogin', { key: pw.value.trim(), remember: keep }).then(function (r) {
        if (!r.ok) return err(r.msg || '登入失敗，請再試一次。');
        setToken(r.token, keep);
        if (loaded && hasWork()) { render(); push(); } else pull(); // 登入過期時還沒存完的先存
      }, function () { err('連不上網路，請檢查連線後再試一次。'); });
    });
    document.getElementById('pw').focus();
  }
  function vLoading() {
    app.innerHTML = loadErr ? '<div class="card empty"><p>' + esc(loadErr) + '</p><button class="btn primary" data-act="reload">再試一次</button></div>'
      : '<div class="card empty">載入學生資料中…</div>';
  }
  function expired(msg) { setToken(''); dirty = false; vLogin(msg || '登入已過期，請重新輸入老師密碼。'); }
  function wipeMemory() { db = normalize({}); synced = {}; quizzes = []; accounts = []; usedElse = {}; broken = []; loaded = false; draft = null; dirty = false; pngCache = null; pushErr = ''; view = { name: 'list' }; }
  function logout() {
    if (hasWork() && !confirm('還有資料沒存完，現在登出會遺失。確定要登出嗎？')) return;
    call('teacherLogout', { token: token }).catch(function () {});
    setToken(''); wipeMemory(); status(); render();
  }
  function start() { token = readToken(); if (token) pull(); else render(); }

  function status() {
    var el = document.getElementById('sync');
    el.className = pushErr ? 'bad' : '';
    el.innerHTML = !token || !loaded ? '' : pushErr ? esc(pushErr) + '<button data-act="retry">再存一次</button>' : pushing || hasWork() ? '儲存中…' : pulling ? '更新中…' : '已儲存';
  }
  function pull() {
    if (pulling) return;
    pulling = true; loadErr = ''; status();
    if (!loaded) render();
    call('getAnalysis', { token: token }).then(function (r) {
      pulling = false;
      if (r.code === 'auth') return expired(r.msg);
      if (!r.ok) throw new Error('bad');
      if (loaded && (hasWork() || view.name === 'edit')) { status(); return; } // 抓資料的同時老師改了東西：不要蓋掉
      synced = {};
      db = normalize({ students: r.students.map(function (x) { return x.data; }) });
      db.students.forEach(function (s, i) { synced[s.id] = { rev: r.students[i].rev, json: JSON.stringify(s) }; });
      quizzes = r.quizzes.filter(validQuiz); accounts = r.accounts || []; broken = r.broken || [];
      usedElse = {}; r.used.forEach(function (id) { usedElse[id] = 1; });
      R.setTips(r.tips);
      loaded = true; document.getElementById('nav').hidden = false;
      var n = importNew();
      if (n) { push(); toast('自動帶入 ' + n + ' 筆新的測驗'); }
      status(); render();
    }).catch(function () {
      pulling = false;
      if (loaded) { toast('更新失敗，請檢查網路後再試一次'); status(); }
      else { loadErr = '連不上網路，學生資料沒有載入。'; vLoading(); }
    });
  }

  /* 存檔：跟上次同步的內容比對，只送有改的學生 */
  function changes() {
    var out = [], have = {};
    db.students.forEach(function (s) {
      have[s.id] = 1;
      var o = synced[s.id], j = JSON.stringify(s);
      if (!o || o.json !== j) out.push({ id: s.id, rev: o ? o.rev : 0, json: j });
    });
    Object.keys(synced).forEach(function (id) { if (!have[id]) out.push({ id: id, rev: synced[id].rev, del: true }); });
    return out;
  }
  function hasWork() { return loaded && changes().length > 0; }
  function push() {
    if (pushing || !token) return;
    var todo = changes().slice(0, 20);
    pushErr = '';
    if (!todo.length) { status(); return; }
    pushing = true; status();
    call('saveAnalysis', { token: token, items: todo.map(function (x) { return x.del ? { id: x.id, rev: x.rev, del: true } : { id: x.id, rev: x.rev, student: JSON.parse(x.json) }; }) }).then(function (r) {
      pushing = false;
      if (r.code === 'auth') return expired('登入已過期，請重新登入，剛才的修改會接著存。');
      if (!r.ok) throw new Error('bad');
      var bad = '', redraw = false;
      r.results.forEach(function (x, i) {
        var t = todo[i];
        if (x.err) { bad = x.err; return; }
        if (x.conflict) { resolve(t, x); redraw = true; return; }
        if (t.del) delete synced[t.id]; else synced[t.id] = { rev: x.rev, json: t.json };
      });
      if (redraw && view.name !== 'edit') render();
      if (bad) { pushErr = '沒有存成功：' + bad; status(); return; }
      if (hasWork()) push(); else status();
    }).catch(function () { pushing = false; pushErr = '沒有存成功，請檢查網路。'; status(); toast('還沒存到，請不要關掉網頁'); });
  }
  /* 別台裝置也改過同一位學生：兩邊的修改合在一起 */
  function resolve(t, x) {
    var name = (getStu(t.id) || {}).name || '';
    if (x.deleted || !x.student) {
      db.students = db.students.filter(function (s) { return s.id !== t.id; });
      delete synced[t.id];
      if (!t.del) toast('「' + name + '」已經在另一台裝置刪除');
      return;
    }
    var theirs = normalize({ students: [x.student] }).students[0];
    if (t.del) { db.students.push(theirs); toast('「' + theirs.name + '」在另一台裝置剛改過，所以沒有刪除'); }
    else {
      var base = synced[t.id] ? JSON.parse(synced[t.id].json) : null, i = db.students.findIndex(function (s) { return s.id === t.id; });
      if (i >= 0) db.students[i] = merge3(base, db.students[i], theirs);
    }
    synced[t.id] = { rev: x.rev, json: JSON.stringify(theirs) };
  }
  function merge3(base, mine, theirs) {
    var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
    var out = clone(theirs), by = function (l) { var m = {}; (l || []).forEach(function (r) { m[r.id] = r; }); return m; };
    if (base) ['name', 'note', 'contact', 'account', 'noLink', 'skip'].forEach(function (k) { if (!same(mine[k], base[k])) { if (mine[k] === undefined) delete out[k]; else out[k] = clone(mine[k]); } });
    var B = by(base && base.records), M = by(mine.records), T = by(theirs.records);
    out.records = theirs.records.filter(function (r) { return M[r.id] || !B[r.id] || !same(r, B[r.id]); })
      .map(function (r) { return M[r.id] && B[r.id] && !same(M[r.id], B[r.id]) ? clone(M[r.id]) : r; })
      .concat(mine.records.filter(function (r) { return !T[r.id] && (!B[r.id] || !same(r, B[r.id])); }).map(clone));
    return out;
  }
  window.addEventListener('online', function () { if (loaded && token) push(); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && token && loaded && view.name === 'list' && !document.getElementById('sName') && !hasWork() && Date.now() - lastPull > 3e5) { lastPull = Date.now(); pull(); }
  });
  var lastPull = Date.now();

  /* ---------- 新測驗自動帶入 ---------- */
  function validQuiz(x) {
    return x && /^[a-z0-9]{8,40}$/.test(x.id) && typeof x.name === 'string' && /^\d{4}-\d\d-\d\d$/.test(x.date) &&
      Array.isArray(x.answers) && x.answers.length === S.TOTAL && x.answers.every(S.isOpt);
  }
  /** 有登入 → 歸到那個帳號；沒登入 → 姓名和聯絡方式都一樣才自動歸到同一位，而且只歸到還沒連結帳號的 */
  function importNew() {
    var used = Object.assign({}, usedElse), n = 0;
    db.students.forEach(function (s) { s.records.forEach(function (r) { if (r.quizId) used[r.quizId] = 1; }); (s.skip || []).forEach(function (id) { used[id] = 1; }); });
    quizzes.slice().reverse().forEach(function (x) { // 舊的先帶
      if (used[x.id]) return;
      var st = db.students.filter(function (s) {
        return x.account ? s.account === x.account : !s.account && s.name === x.name && !!x.contact && idOf(s.contact) === idOf(x.contact);
      })[0];
      if (!st) {
        st = { id: 'q' + x.id, name: x.name, note: '', contact: String(x.contact || ''), account: x.account || '', createdAt: x.date, records: [] };
        if (getStu(st.id)) return;
        db.students.push(st);
      }
      var rec = { v: 3, id: 'r' + x.id, date: x.date, song: '', goal: '', answers: x.answers.slice(), texts: {}, quizId: x.id }, auto = R.autoTexts(rec, st.name);
      TEXT_FIELDS.forEach(function (f) { rec.texts[f[0]] = { text: auto[f[0]], auto: true }; });
      st.records.push(rec); n++;
    });
    return n;
  }

  /* ---------- 購課帳號 ---------- */
  function idOf(s) { // 跟後端 phone_ 同一套規則
    var raw = String(s == null ? '' : s).trim();
    if (!/^[\d\s\-()+]+$/.test(raw)) return raw.toLowerCase();
    var p = raw.replace(/\D/g, '');
    if (/^8869\d{8}$/.test(p)) p = '0' + p.slice(3);
    return p.length === 9 && p.charAt(0) === '9' ? '0' + p : p;
  }
  function getAcct(id) { return id ? accounts.filter(function (a) { return a.id === id; })[0] : null; }
  function acctLine(s) {
    var a = getAcct(s.account);
    return a ? '<span class="acct">' + (a.left ? '剩 ' + a.left + ' 堂・' + a.exp + ' 到期' : a.unpaid ? '已購買，還沒付款' : '目前沒有堂數') + '</span>' : '';
  }
  /** 可能是同一個人的提示（只提示，要老師按確認才會歸在一起） */
  function hints(st) {
    if (st.account) return [];
    var no = st.noLink || [], out = [], got = {};
    accounts.forEach(function (a) {
      var phone = a.id === idOf(st.contact);
      if ((phone || a.name === st.name) && no.indexOf('a:' + a.id) < 0) { got[a.id] = 1; out.push({ acct: a, phone: phone }); }
    });
    db.students.forEach(function (s) {
      if (s.id !== st.id && s.name === st.name && !got[s.account] && no.indexOf('s:' + s.id) < 0 && no.indexOf('a:' + s.account) < 0 && (s.noLink || []).indexOf('s:' + st.id) < 0) out.push({ stu: s });
    });
    return out.sort(function (a, b) { return (b.phone ? 1 : 0) - (a.phone ? 1 : 0); });
  }
  function hintHtml(st) {
    return hints(st).map(function (x) {
      var a = x.acct, s = x.stu;
      return '<div class="card hint"><p>' + (a ? (x.phone ? '測驗填的聯絡方式，和購課學生「<b>' + esc(a.name) + '</b>」的帳號一樣（' + esc(a.id) + '）。' : '購課學生裡有同名的「<b>' + esc(a.name) + '</b>」（' + esc(a.id) + '）。') + '是同一位嗎？'
        : '已經有另一位同名的「<b>' + esc(s.name) + '</b>」' + (s.contact || s.note ? '（' + esc((s.contact || s.note).slice(0, 30)) + '）' : '') + '，是同一位嗎？') + '</p><div class="row">' +
        (a ? '<button class="btn primary" data-act="linkAcct" data-acct="' + esc(a.id) + '">是同一位</button><button class="btn" data-act="notSame" data-key="a:' + esc(a.id) + '">不是</button>'
          : '<button class="btn primary" data-act="mergeStu" data-other="' + esc(s.id) + '">是同一位，合在一起</button><button class="btn" data-act="notSame" data-key="s:' + esc(s.id) + '">不是</button>') + '</div></div>';
    }).join('');
  }
  function acctCard(st) {
    var a = getAcct(st.account), h = '<div class="card"><h2>上課資料</h2>';
    if (a) h += '<div class="facts"><div>剩餘堂數<b>' + a.left + ' 堂</b></div><div>最近付款的方案<b>' + (a.plan ? a.plan + ' 堂' : '—') + '</b></div><div>到期日<b>' + (a.exp || '—') + '</b></div></div>' +
      (a.unpaid ? '<p class="muted">有 ' + a.unpaid + ' 筆購買還沒付款。</p>' : '');
    if (st.account) return h + '<div class="muted">已連結帳號 ' + esc(st.account) + (a ? '' : '（目前沒有購買紀錄）') + '。 <button class="link" data-act="unlink">取消連結</button></div></div>';
    h += (st.contact ? '<p class="muted">測驗填的聯絡方式：' + esc(st.contact) + '</p>' : '');
    if (!accounts.length) return h + '<div class="muted">還沒有購課學生可以連結。</div></div>';
    return h + '<label class="f" for="acctSel">連結購課帳號（連結後看得到堂數）</label><div class="row"><select id="acctSel" style="width:auto;max-width:100%"><option value="">請選擇學生</option>' +
      accounts.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.name) + '（' + esc(x.id) + '）</option>'; }).join('') + '</select><button class="btn" data-act="linkAcct">連結</button></div></div>';
  }
  function moveInto(from, to) {
    to.records = to.records.concat(from.records);
    if (from.note && from.note !== to.note) to.note = [to.note, from.note].filter(Boolean).join('／').slice(0, 120);
    if (!to.contact) to.contact = from.contact || '';
    if (!to.account && from.account) to.account = from.account;
    if (from.skip) to.skip = (to.skip || []).concat(from.skip);
    db.students = db.students.filter(function (s) { return s !== from; });
  }
  function linkAcct(st, id) {
    var a = getAcct(id);
    if (!a) { toast('請先選擇學生'); return; }
    var other = db.students.filter(function (s) { return s !== st && s.account === id; })[0];
    if (!confirm('把「' + st.name + '」連結到 ' + a.name + '（' + a.id + '）嗎？' + (other ? '\n這個帳號已經有紀錄，兩邊的問卷會合在一起。' : ''))) return;
    if (other) moveInto(st, other); else st.account = id;
    save(); go('student', { id: (other || st).id }); toast('已連結');
  }
  function unlink(st) {
    if (!confirm('取消連結後，這裡就看不到這位學生的堂數。確定嗎？')) return;
    st.noLink = (st.noLink || []).concat('a:' + st.account); st.account = '';
    save(); vStudent(); toast('已取消連結');
  }
  function mergeStu(st, otherId) {
    var o = getStu(otherId); if (!o) return;
    if (!confirm('把兩位「' + st.name + '」合在一起嗎？合併後不能自動分開。')) return;
    moveInto(st, o); save(); go('student', { id: o.id }); toast('已合在一起');
  }

  /* ---------- 學生詳情 ---------- */
  function vStudent() {
    var st = getStu(view.id); if (!st) return go('list');
    var recs = sortedRecs(st).reverse();
    var h = '<div class="head"><div><button class="link" data-act="go" data-view="list">← 學生列表</button><h1 style="margin-top:6px">' + esc(st.name) + '</h1>' +
      (st.note ? '<div class="muted">' + esc(st.note) + '</div>' : '') + '</div><div class="row">' +
      '<button class="btn" data-act="editStu">修改資料</button><button class="btn danger" data-act="delStu">刪除學生</button>' +
      (st.records.length >= 2 ? '<button class="btn dark" data-act="go" data-view="compare" data-id="' + st.id + '">前後比較</button>' : '') +
      '<button class="btn primary" data-act="newRec">＋ 新增問卷</button></div></div><div id="stuForm"></div>' + hintHtml(st) + acctCard(st);
    h += '<div class="card"><h2>問卷紀錄</h2>';
    if (!recs.length) h += '<div class="empty">還沒有問卷紀錄，按「＋ 新增問卷」開始。</div>';
    recs.forEach(function (r) {
      var ps = S.personality(r.answers);
      h += '<div class="rec"><span class="d">' + r.date.replace(/-/g, '/') + '</span>' + typeTag(ps) +
        (r.legacy ? '<span class="muted">題目已更新，請重新填寫</span>' : '') +
        (r.song ? '<span class="muted">《' + esc(r.song) + '》</span>' : '') +
        '<span class="acts"><button class="btn small primary" data-act="report" data-rid="' + r.id + '">報告</button>' +
        '<button class="btn small" data-act="editRec" data-rid="' + r.id + '">編輯</button>' +
        '<button class="btn small danger" data-act="delRec" data-rid="' + r.id + '">刪除</button></span></div>';
    });
    h += '</div>';
    app.innerHTML = h;
  }

  /* ---------- 問卷輸入 ---------- */
  function blankRec() {
    return { v: 3, id: uid(), date: today(), song: '', goal: '', answers: S.QUESTIONS.map(function () { return null; }), texts: {} };
  }
  function vEdit() {
    var st = getStu(view.id); if (!st) return go('list');
    if (!draft || draft._for !== view.rid) {
      var src = view.rid ? getRec(st, view.rid) : null;
      draft = src ? clone(src) : blankRec();
      draft._for = view.rid;
      syncTexts(true);
    }
    var d = draft;
    var h = '<div class="head"><div><button class="link" data-act="backStu">← ' + esc(st.name) + '</button><h1 style="margin-top:6px">' + (view.rid ? '編輯問卷' : '新增問卷') + '</h1></div></div>';
    h += '<div class="edit-wrap"><div>';
    if (d.legacy) h += '<div class="card" style="background:#FFF6E5">這筆是用舊題目填的。10 題都換過了，舊答案不能沿用，請學生重新填寫。</div>';
    h += '<div class="card"><h2>基本資料</h2><div class="grid3">' +
      '<div><label class="f" for="f-date">填寫日期</label><input type="date" id="f-date" data-field="date" value="' + esc(d.date) + '"></div>' +
      '<div><label class="f" for="f-song">在練的歌（可不填）</label><input type="text" id="f-song" data-field="song" maxlength="20" value="' + esc(d.song) + '"></div>' +
      '<div><label class="f" for="f-goal">本次目標（可不填）</label><input type="text" id="f-goal" data-field="goal" maxlength="45" value="' + esc(d.goal) + '" placeholder="例：副歌高音不破音"></div></div></div>';
    h += '<div class="card"><h2>找出你的歌唱人格</h2><p class="muted" style="margin-top:-6px">照學生圈的 A、B、C、D 點就好，系統會自動換算成人格。</p>';
    S.QUESTIONS.forEach(function (Q, i) {
      h += '<div class="qq"><div class="qt"><b>' + pad(i + 1) + '</b>' + Q.q + '</div><div class="opts">' + S.TYPE_KEYS.map(function (k, j) {
        var on = d.answers[i] === k;
        return '<button type="button" class="opt' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-act="ans" data-q="' + i + '" data-v="' + k + '"><b>' + k + '</b>' + Q.o[j] + '</button>';
      }).join('') + '</div></div>';
    });
    h += '</div>';
    h += '<div class="card"><h2>報告文字</h2><p class="muted" style="margin-top:-6px">依歌唱人格自動產生，可以直接修改。改過的欄位不會再被自動覆蓋。</p>';
    TEXT_FIELDS.forEach(function (f) {
      h += '<div class="tx"><div class="row"><label class="f" style="margin:0" for="t-' + f[0] + '">' + f[1] + '</label><span id="ed-' + f[0] + '"></span></div>' +
        '<textarea id="t-' + f[0] + '" data-text="' + f[0] + '" maxlength="600" rows="' + (f[0] === 'training' ? 9 : 4) + '"></textarea></div>';
    });
    h += '</div>';
    h += '<div class="sticky-save"><button class="btn" data-act="backStu">取消</button><button class="btn primary" data-act="saveRec">儲存並看報告</button></div>';
    h += '</div><aside class="card summary" id="summary"></aside></div>';
    app.innerHTML = h;
    TEXT_FIELDS.forEach(function (f) { setTextarea(f[0]); });
    refresh();
  }
  function setTextarea(f) {
    var ta = app.querySelector('textarea[data-text="' + f + '"]');
    if (ta) ta.value = draft.texts[f].text;
    var ed = document.getElementById('ed-' + f);
    if (ed) ed.innerHTML = draft.texts[f].auto ? '<span class="muted">自動產生</span>' :
      '<span class="edited">已手動修改</span> <button class="link" data-act="resetText" data-f="' + f + '">恢復自動文字</button>';
  }
  /** 依目前答案更新「自動」欄位 */
  function syncTexts(init) {
    var st = getStu(view.id);
    var auto = R.autoTexts(draft, st ? st.name : '');
    draft.texts = draft.texts || {};
    TEXT_FIELDS.forEach(function (f) {
      var cur = draft.texts[f[0]];
      if (!cur || cur.auto) draft.texts[f[0]] = { text: auto[f[0]], auto: true };
      if (!init) setTextarea(f[0]);
    });
  }
  function tipHtml(answers) {
    return R.teacherTips(answers).map(function (t) { return '<b>帶課建議：' + t.name + '</b><div class="muted">' + t.tip + '</div>'; }).join('');
  }
  /** 報告頁的完整帶課建議（只在畫面上，不列印） */
  function tipFullHtml(answers) {
    return R.teacherTips(answers).map(function (t) {
      return '<p><b>' + t.name + '</b><br>帶進來：' + t.enter + '<br>容易停在：' + t.stop + '<br>要跨過去：' + t.cross + '<br><span class="muted">' + t.tip + '</span></p>' + (t.look || []).map(function (x) {
        return '<p><b>' + x[0] + '</b><br>怎麼練：' + x[1] + '<br><span class="muted">過關：' + x[2] + '</span></p>';
      }).join('');
    }).join('') +
      '<p><b>三個階段的過關標準（每個人都一樣）</b><br>' + (R.tips().stages || []).map(function (x, i) { return (i + 1) + '. ' + x[0] + '：<span class="muted">' + x[1] + '</span>'; }).join('<br>') + '</p>' +
      '<p style="margin-bottom:0"><b>每堂課問三個問題</b><br>' + (R.tips().ask || []).map(function (x, i) { return (i + 1) + '. ' + x; }).join('<br>') + '</p>';
  }
  function refresh() {
    var sm = document.getElementById('summary'); if (!sm) return;
    var ps = S.personality(draft.answers);
    sm.innerHTML = '<div class="muted">即時結果・已填 ' + ps.answered + ' / ' + S.TOTAL + ' 題</div>' +
      (ps.complete ? '<div class="row" style="flex-wrap:nowrap;margin-top:8px">' + R.characterSVG(ps.primary[0], 64) +
        '<div class="ty" style="color:' + (ps.kind === 'single' ? S.TYPES[ps.primary[0]].color : R.WINE) + '">' + esc(ps.role) + '<div class="muted" style="font-weight:400">' + esc(ps.sub) + '</div></div></div>' +
        '<div class="muted" style="margin:8px 0">' + S.TYPE_KEYS.map(function (k) { return S.TYPES[k].role + ' ' + ps.pct[k] + '%'; }).join('　') + '</div>' + tipHtml(draft.answers)
        : '<p class="muted">填完 10 題就會顯示歌唱人格。</p>');
  }
  function saveRec() {
    var st = getStu(view.id);
    if (!st) { toast('這位學生已經在另一台裝置刪除'); dirty = false; return go('list'); }
    if (!draft.date) { toast('請填日期'); return; }
    var rec = clone(draft); delete rec._for;
    var left = S.TOTAL - S.answered(rec.answers);
    if (!left) delete rec.legacy;
    var i = st.records.findIndex(function (r) { return r.id === rec.id; });
    if (i >= 0) st.records[i] = rec; else st.records.push(rec);
    if (save()) {
      dirty = false; draft = null; toast(left ? '已儲存，還有 ' + left + ' 題沒填' : '已儲存');
      go('report', { id: st.id, rid: rec.id });
    }
  }

  /* ---------- 報告預覽與匯出 ---------- */
  function fileBase(st, rec) { return (st.name + '_' + rec.date.replace(/-/g, '') + '_歌唱人格分析報告').replace(/[\\/:*?"<>|\s]+/g, '_'); }
  function vReport() {
    var st = getStu(view.id), rec = getRec(st, view.rid); if (!rec) return go('student', { id: view.id });
    var pages = R.buildPages(st, rec);
    app.innerHTML = '<div class="head"><div><button class="link" data-act="backStu">← ' + esc(st.name) + '</button><h1 style="margin-top:6px">報告預覽</h1>' +
      '<div class="muted">A4 直式 ' + pages.length + ' 頁，下方就是匯出後的樣子。手機長按報告，也可以直接存圖片。</div></div><div class="row">' +
      '<button class="btn" data-act="editRec" data-rid="' + rec.id + '">編輯</button>' +
      '<button class="btn dark" data-act="pdf">列印／存 PDF</button>' +
      '<button class="btn" data-act="png">存成圖片</button>' +
      '<button class="btn primary" data-act="share">分享到 LINE</button></div></div>' +
      '<div class="pages">' + pages.join('') + '</div>' +
      (R.teacherTips(rec.answers).length ? '<div class="card" style="margin-top:28px"><span class="muted">老師備課參考（不會出現在報告上）</span>' + tipFullHtml(rec.answers) + '</div>' : '');
    pngCache = null;
    makePng(pages).then(function (blob) { pngCache = { blob: blob, rid: rec.id, name: fileBase(st, rec) + '.png' }; showImg(rec.id, pages.length); }).catch(function () {});
  }
  function makePng(pages, scale) {
    scale = scale || 2;
    return Promise.all(pages.map(function (src) {
      return new Promise(function (res, rej) {
        var big = src.replace('width="' + R.W + '" height="' + R.H + '"', 'width="' + R.W * scale + '" height="' + R.H * scale + '"');
        var img = new Image();
        img.onload = function () { res(img); };
        img.onerror = rej;
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(big);
      });
    })).then(function (imgs) {
      var c = document.createElement('canvas');
      c.width = R.W * scale; c.height = R.H * scale * imgs.length;
      var g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      imgs.forEach(function (im, i) { g.drawImage(im, 0, i * R.H * scale, R.W * scale, R.H * scale); });
      return new Promise(function (res) { c.toBlob(res, 'image/png'); });
    });
  }
  /** 預覽換成真正的圖片，手機長按就能存 */
  var imgUrl = '';
  function showImg(rid, n) {
    var box = app.querySelector('.pages');
    if (!box || view.name !== 'report' || view.rid !== rid || !pngCache) return;
    var im = new Image(), url = URL.createObjectURL(pngCache.blob);
    im.alt = '歌唱人格分析報告'; im.width = R.W; im.height = R.H * n;
    im.onload = function () {
      if (!box.isConnected) { URL.revokeObjectURL(url); return; }
      if (imgUrl) URL.revokeObjectURL(imgUrl);
      imgUrl = url; box.innerHTML = ''; box.appendChild(im);
    };
    im.onerror = function () { URL.revokeObjectURL(url); };
    im.src = url;
  }
  /** iPhone 用下載會跑進「檔案」，改開分享選單才存得進相簿 */
  function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1); }
  function doSaveImg() {
    if (isIOS() && navigator.canShare) {
      if (!pngCache) { toast('圖片準備中，請再按一次'); getPng(); return; }
      var file = new File([pngCache.blob], pngCache.name, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        toast('選「儲存影像」就會存到相簿');
        navigator.share({ files: [file] }).catch(function () {});
        return;
      }
    }
    getPng().then(function (p) { download(p.blob, p.name); toast('圖片已下載'); }).catch(function () { toast('產生圖片失敗，請改用「列印／存 PDF」'); });
  }
  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function getPng() {
    var st = getStu(view.id), rec = getRec(st, view.rid);
    if (pngCache && pngCache.rid === rec.id) return Promise.resolve(pngCache);
    return makePng(R.buildPages(st, rec)).then(function (blob) { return (pngCache = { blob: blob, rid: rec.id, name: fileBase(st, rec) + '.png' }); });
  }
  function doPdf() {
    var st = getStu(view.id), rec = getRec(st, view.rid);
    var root = document.getElementById('print-root');
    root.innerHTML = R.buildPages(st, rec).join('');
    var old = document.title; document.title = fileBase(st, rec);
    var restore = function () { document.title = old; root.innerHTML = ''; window.removeEventListener('afterprint', restore); };
    window.addEventListener('afterprint', restore);
    setTimeout(function () { window.print(); }, 50);
  }
  function doShare() {
    if (!pngCache) { toast('圖片準備中，請再按一次'); getPng(); return; }
    var file = new File([pngCache.blob], pngCache.name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: '歌唱人格分析報告' }).catch(function () {});
    } else {
      download(pngCache.blob, pngCache.name);
      toast('這台裝置不能直接分享，已下載 PNG，請把檔案拖進 LINE 傳給學生');
    }
  }

  /* ---------- 前後比較 ---------- */
  function vCompare() {
    var st = getStu(view.id); if (!st) return go('list');
    var recs = sortedRecs(st);
    if (recs.length < 2) return go('student', { id: st.id });
    var a = getRec(st, view.a) || recs[0], b = getRec(st, view.b) || recs[recs.length - 1];
    var pa = S.personality(a.answers), pb = S.personality(b.answers);
    function sel(id, cur) {
      return '<select id="' + id + '">' + recs.map(function (r, i) {
        return '<option value="' + r.id + '"' + (r.id === cur.id ? ' selected' : '') + '>第 ' + (i + 1) + ' 次　' + r.date.replace(/-/g, '/') + '</option>';
      }).join('') + '</select>';
    }
    function row(name, x, y) {
      var ch = x == null || y == null ? '<span class="muted">—</span>' : x === y ? '<span class="muted">相同</span>' : '<span class="chg">有變化</span>';
      return '<tr><td>' + name + '</td><td>' + (x == null ? '—' : esc(x)) + '</td><td>' + (y == null ? '—' : esc(y)) + '</td><td>' + ch + '</td></tr>';
    }
    function num(name, x, y) {
      var d = y - x, ok = pa.complete && pb.complete;
      return '<tr><td>' + name + '</td><td>' + (pa.complete ? x + '%' : '—') + '</td><td>' + (pb.complete ? y + '%' : '—') + '</td><td>' +
        (!ok ? '<span class="muted">—</span>' : d === 0 ? '<span class="muted">相同</span>' : '<span class="chg">' + (d > 0 ? '＋' : '－') + Math.abs(d) + '%</span>') + '</td></tr>';
    }
    var th = '<thead><tr><th>項目</th><th>' + a.date.replace(/-/g, '/') + '</th><th>' + b.date.replace(/-/g, '/') + '</th><th>變化</th></tr></thead>';
    var h = '<div class="head"><div><button class="link" data-act="backStu">← ' + esc(st.name) + '</button><h1 style="margin-top:6px">前後比較</h1>' +
      '<div class="muted">看學生的歌唱人格有沒有改變，不代表唱得比較好或比較差。</div></div></div>';
    h += '<div class="card"><div class="grid2"><div><label class="f" for="cmpA">較早</label>' + sel('cmpA', a) + '</div><div><label class="f" for="cmpB">較新</label>' + sel('cmpB', b) + '</div></div></div>';
    h += '<div class="card"><h2>歌唱人格</h2><table class="delta">' + th + '<tbody>' + row('人格類型', pa.complete ? pa.role : null, pb.complete ? pb.role : null) +
      S.TYPE_KEYS.map(function (k) { return num(S.TYPES[k].role, pa.pct[k], pb.pct[k]); }).join('') +
      num('結構導向', pa.dims.structure, pb.dims.structure) + num('體驗導向', pa.dims.experience, pb.dims.experience) +
      num('引導學習', pa.dims.guided, pb.dims.guided) + num('自主探索', pa.dims.self, pb.dims.self) + '</tbody></table></div>';
    app.innerHTML = h;
    ['cmpA', 'cmpB'].forEach(function (id) {
      document.getElementById(id).addEventListener('change', function () {
        view.a = document.getElementById('cmpA').value; view.b = document.getElementById('cmpB').value; vCompare();
      });
    });
  }

  /* ---------- 設定／備份 ---------- */
  function vSettings() {
    var n = db.students.length, r = db.students.reduce(function (s, x) { return s + x.records.length; }, 0);
    app.innerHTML = '<div class="head"><h1>設定／備份</h1></div>' +
      '<div class="card"><h2>資料備份</h2><p class="muted">資料存在你的預約試算表「分析紀錄」分頁（目前 ' + n + ' 位學生、' + r + ' 筆問卷），每台裝置登入都看得到，不用自己備份。想另外留一份再匯出就好。</p>' +
      '<div class="row"><button class="btn" data-act="export">匯出備份</button><button class="btn" data-act="import">匯入備份</button>' +
      '<input type="file" id="importFile" accept=".json,application/json" hidden></div>' +
      '<p class="muted">匯入：保留目前資料，加入備份裡沒有的學生和紀錄。電腦版的備份檔也可以匯入，同一筆以備份為準。</p></div>' +
      '<div class="card"><h2>登出</h2><p class="muted">登出後，這台裝置要重新輸入老師密碼才看得到資料。手機不見時，到 Apps Script 換掉 QUIZ_KEY，所有裝置都會登出。</p><button class="btn" data-act="logout">登出這台裝置</button></div>' +
      '<p class="muted" style="text-align:center">' + esc(R.DISCLAIMER) + '</p>';
    document.getElementById('importFile').addEventListener('change', onImport);
  }
  function doExport() {
    var data = JSON.stringify({ app: 'RED VOCAL STUDIO 歌唱分析', exportedAt: new Date().toISOString(), version: 3, students: db.students, settings: db.settings }, null, 2);
    var d = new Date();
    download(new Blob([data], { type: 'application/json' }), 'RVS備份_' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '.json');
    toast('已匯出備份檔，建議存到雲端硬碟');
  }
  function onImport(e) {
    var f = e.target.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      var data;
      try { data = JSON.parse(rd.result); } catch (err) { toast('讀不到檔案內容，請確認是本系統匯出的 JSON'); return; }
      if (!data || !Array.isArray(data.students)) { toast('這不是本系統的備份檔'); return; }
      var ok = data.students.every(function (s) { return s && /^[\w-]{1,80}$/.test(s.id) && typeof s.name === 'string'; });
      if (!ok) { toast('備份檔格式不正確'); return; }
      var addS = 0, addR = 0;
      normalize(data).students.forEach(function (s) {
        var cur = getStu(s.id);
        if (!cur) { db.students.push(s); addS++; addR += s.records.length; return; }
        s.records.forEach(function (r) {
          var i = cur.records.findIndex(function (x) { return x.id === r.id; });
          if (i >= 0) cur.records[i] = r; else { cur.records.push(r); addR++; }
        });
      });
      toast('匯入完成：新增 ' + addS + ' 位學生、' + addR + ' 筆問卷');
      save();
      render();
    };
    rd.readAsText(f, 'utf-8');
    e.target.value = '';
  }

  /* ---------- 事件 ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]'); if (!el) return;
    var act = el.getAttribute('data-act'), ds = el.dataset;
    if (el.tagName === 'A') e.preventDefault();
    var st = view.id ? getStu(view.id) : null;
    switch (act) {
      case 'go': go(ds.view, ds.id ? { id: ds.id } : null); break;
      case 'newStu': document.getElementById('newStu').innerHTML = stuForm(null); document.getElementById('sName').focus(); break;
      case 'editStu': document.getElementById('stuForm').innerHTML = stuForm(st); break;
      case 'cancelStu': el.closest('.card').remove(); break;
      case 'saveStu': {
        var name = document.getElementById('sName').value.trim(), note = document.getElementById('sNote').value.trim();
        if (!name) { toast('請填姓名'); return; }
        if (ds.id) { var s0 = getStu(ds.id); s0.name = name; s0.note = note; save(); vStudent(); toast('已更新'); }
        else {
          var ns = { id: uid(), name: name, note: note, createdAt: today(), records: [] };
          db.students.push(ns); save(); go('student', { id: ns.id });
        }
        break;
      }
      case 'reload': if (hasWork()) push(); else pull(); break;
      case 'retry': push(); break;
      case 'logout': logout(); break;
      case 'linkAcct': linkAcct(st, ds.acct || document.getElementById('acctSel').value); break;
      case 'unlink': unlink(st); break;
      case 'mergeStu': mergeStu(st, ds.other); break;
      case 'notSame': st.noLink = (st.noLink || []).concat(ds.key); save(); vStudent(); break;
      case 'openStu': go('student', { id: ds.id }); break;
      case 'delStu':
        if (confirm('確定刪除「' + st.name + '」和他的 ' + st.records.length + ' 筆問卷嗎？刪除後，每台裝置都看不到。')) {
          db.students = db.students.filter(function (s) { return s.id !== st.id; }); save(); go('list'); toast('已刪除');
        }
        break;
      case 'newRec': draft = null; go('edit', { id: st.id }); break;
      case 'editRec': draft = null; go('edit', { id: st.id, rid: ds.rid }); break;
      case 'delRec': {
        var r0 = getRec(st, ds.rid);
        if (confirm('確定刪除 ' + r0.date.replace(/-/g, '/') + ' 的問卷嗎？')) {
          st.records = st.records.filter(function (r) { return r.id !== ds.rid; });
          if (r0.quizId) st.skip = (st.skip || []).concat(r0.quizId); // 記住刪過，不要又自動帶進來
          save(); vStudent(); toast('已刪除');
        }
        break;
      }
      case 'backStu': go('student', { id: view.id }); break;
      case 'report': go('report', { id: st.id, rid: ds.rid }); break;
      case 'ans': {
        var qi = Number(ds.q);
        draft.answers[qi] = draft.answers[qi] === ds.v ? null : ds.v;
        el.parentNode.querySelectorAll('button').forEach(function (b) {
          var on = b.dataset.v === draft.answers[qi];
          b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
        });
        dirty = true; syncTexts(); refresh();
        break;
      }
      case 'resetText': draft.texts[ds.f].auto = true; syncTexts(); dirty = true; break;
      case 'saveRec': saveRec(); break;
      case 'pdf': doPdf(); break;
      case 'png': doSaveImg(); break;
      case 'share': doShare(); break;
      case 'export': doExport(); break;
      case 'import': document.getElementById('importFile').click(); break;
    }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!draft || view.name !== 'edit') return;
    if (t.dataset.field) { draft[t.dataset.field] = t.value; dirty = true; }
    if (t.dataset.text) {
      draft.texts[t.dataset.text] = { text: t.value, auto: false }; dirty = true;
      var ed = document.getElementById('ed-' + t.dataset.text);
      if (ed && !ed.querySelector('.edited')) ed.innerHTML = '<span class="edited">已手動修改</span> <button class="link" data-act="resetText" data-f="' + t.dataset.text + '">恢復自動文字</button>';
    }
  });
  window.addEventListener('beforeunload', function (e) { if (dirty || (token && hasWork())) { e.preventDefault(); e.returnValue = ''; } });

  start();
})();
