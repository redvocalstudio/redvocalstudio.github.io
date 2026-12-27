/* 測試版專用：全部是假資料，只存在這台裝置，不會連到正式系統 */
{
  const P = 'pv-', raw = window.localStorage;
  window.PV = {
    getItem: k => { try { return raw.getItem(P + k); } catch (e) { return null; } },
    setItem: (k, v) => { try { raw.setItem(P + k, v); } catch (e) {} },
    removeItem: k => { try { raw.removeItem(P + k); } catch (e) {} }
  };
  PV.setItem('red-visited', '1');
  const RULES = { book: '最晚要在上課前 24 小時預約。', cancel: '上課前 20 小時以上可以取消或改期，堂數退回；20 小時內取消，該堂照扣，也不能改期。', valid: '堂數自購買日起 6 個月內有效。', refund: '購買後 7 天內且尚未上課，可全額退費；其餘未使用堂數，按（實付金額 ÷ 堂數）× 未使用堂數退費，並酌收退費金額 10% 手續費。' };
  const PLANS = [{ n: 1, price: 1400, desc: '彈性預約、單次指導' }, { n: 4, price: 5300, desc: '階段性技巧訓練' }, { n: 8, price: 10000, desc: '系統性歌唱培訓', hot: '主推方案' }];
  const LINE = { id: '@624laiaf', url: 'https://line.me/R/ti/p/@624laiaf', qr: 'https://qr-official.line.me/gs/M_624laiaf_GW.png' };
  const BANK = { code: '000', name: '測試', account: '測試版，請勿轉帳' };
  const info = { plans: PLANS, address: '臺北市中山區集英里天祥路6號B1', rules: RULES, payHours: 4, validMonths: 6, line: LINE, bank: BANK, onlineNote: '線上課使用 Google Meet，連結會由官方 LINE @624laiaf 傳給你。' };
  const two = n => ('0' + n).slice(-2);
  const ymd = d => d.getFullYear() + '/' + two(d.getMonth() + 1) + '/' + two(d.getDate());
  const sats = [];
  { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); for (let i = 0; i < 12; i++) { sats.push(new Date(d)); d.setDate(d.getDate() + 7); } }
  const label = d => ymd(d) + '（' + '日一二三四五六'[d.getDay()] + '）';
  // 上課時間要和後端 CONFIG.HOURS、ONLINE_DAYS 一樣
  const HOURS = { 3: [19, 22], 5: [19, 22], 6: [11, 18], 7: [12, 17] }, ONLINE = [3, 5, 7];
  const opens = [];
  for (let i = 2; i < 86; i++) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i); if (HOURS[d.getDay() || 7]) opens.push(d); }
  const later = m => { const d = new Date(); d.setMonth(d.getMonth() + m); return ymd(d); };
  let db = null;
  try { db = JSON.parse(PV.getItem('db') || 'null'); } catch (e) {}
  if (!db) db = { left: 3, name: '示範學生', bound: false,
    lessons: [{ date: label(sats[1]), time: '14:00-15:00', mode: '實體', status: '確認' }],
    buys: [{ id: '1', time: ymd(new Date()), n: 4, amount: 5300, status: 'paid', coupon: '', exp: later(6) }] };
  const save = () => PV.setItem('db', JSON.stringify(db));
  const ON = { '待確認': 1, '確認': 1, '改期待確認': 1 };
  const F = {
    getSlots: () => ({ info, days: opens.map((d, i) => {
      const dow = d.getDay() || 7, off = i === 9, slots = [];
      for (let h = HOURS[dow][0]; h < HOURS[dow][1]; h++) {
        const time = h + ':00-' + (h + 1) + ':00', me = db.lessons.find(l => l.date === label(d) && l.time === time && ON[l.status]);
        slots.push({ time, status: off ? 'off' : me ? (me.status === '確認' ? 'booked' : 'pending') : (h * 3 + i * 5) % 11 === 0 ? 'booked' : (h + i * 2) % 9 === 0 ? 'pending' : 'open' });
      }
      return { iso: ymd(d).replace(/\//g, '-'), date: label(d), dow, online: ONLINE.indexOf(dow) >= 0, off, slots };
    }) }),
    checkCoupon: f => {
      const p = PLANS.find(x => x.n === Number(f.plan));
      return String(f.code).toUpperCase() === 'TEST' ? { ok: true, code: 'TEST', off: 200, pay: p.price - 200 } : { ok: false, msg: '優惠碼不存在或已停用。（測試版可以輸入 TEST）' };
    },
    buy: f => {
      const p = PLANS.find(x => x.n === Number(f.plan)), c = f.coupon ? F.checkCoupon({ code: f.coupon, plan: f.plan }) : null;
      if (c && !c.ok) return c;
      const amount = c ? c.pay : p.price;
      db.name = f.name || db.name;
      db.buys.unshift({ id: String(Date.now()), time: ymd(new Date()), n: p.n, amount, status: 'unpaid', coupon: c ? c.code : '', pay: { bank: BANK, due: '4 小時內' } });
      save();
      return { ok: true, pay: { method: '轉帳', amount, original: p.price, coupon: c ? c.code : '', n: p.n, hours: 4, bank: BANK, exp: later(6) } };
    },
    myAccount: () => ({ ok: true, quiz: db.quiz || null, name: db.name, left: db.left, unpaid: db.buys.filter(b => b.status === 'unpaid').length, exp: later(6), trial: null, vip: null,
      profile: { level: '有一點基礎', goals: ['興趣'], source: 'Instagram', parent: '' },
      lessons: db.lessons.slice().sort((a, b) => a.date + a.time < b.date + b.time ? -1 : 1), buys: db.buys.slice(0, 10),
      line: Object.assign({ bound: db.bound, code: '123456' }, LINE) }),
    book: f => {
      if (db.left < 1) return { ok: false, code: 'nocredit', msg: '目前沒有可用的堂數。' };
      db.left--; db.lessons.push({ date: f.date, time: f.time, mode: f.mode, status: '待確認' }); save();
      return { ok: true, left: db.left, address: f.mode === '實體' ? info.address : '', online: f.mode === '線上' ? info.onlineNote : '' };
    },
    cancel: f => {
      const l = db.lessons.find(x => x.date === f.date && x.time === f.time && ON[x.status]);
      if (!l) return { ok: false, msg: '找不到這堂預約，可能已經取消了。請重新查詢。' };
      const wd = l.status === '改期待確認';
      if (wd) { db.lessons.forEach(x => { if (x.to === l.date + ' ' + l.time) delete x.to; }); } else db.left++;
      l.status = '取消-退堂'; save();
      return { ok: true, refunded: true, withdrawn: wd, left: db.left };
    },
    reschedule: f => {
      const l = db.lessons.find(x => x.date === f.date && x.time === f.time && ON[x.status]);
      if (!l) return { ok: false, msg: '找不到這堂預約，請重新查詢。' };
      l.to = f.newDate + ' ' + f.newTime;
      db.lessons.push({ date: f.newDate, time: f.newTime, mode: f.mode, status: '改期待確認', from: f.date + ' ' + f.time }); save();
      return { ok: true, date: f.newDate, time: f.newTime };
    }
  };
  window.google = { script: { get run() {
    let ok = () => {};
    const api = new Proxy({}, { get: (_, k) => k === 'withSuccessHandler' ? f => { ok = f; return api; } : k === 'withFailureHandler' ? () => api
      : d => { const r = JSON.parse(JSON.stringify(F[k](d || {}))); setTimeout(() => ok(r), 350); } });
    return api;
  } } };
  // 測驗頁：在這台裝置直接算結果；任何網路送出都擋下來
  window.fetch = (u, o) => {
    const S = window.RVSScoring, d = JSON.parse((o && o.body) || '{}'), f = d.data || {};
    const back = r => new Promise(done => setTimeout(() => done(new Response(JSON.stringify(r))), 700));
    if (S && d.fn === 'myAccount') return back(F.myAccount(f));
    if (!S || d.fn !== 'saveQuiz') return Promise.reject(new Error('demo'));
    const p = S.personality(f.answers), r = { role: p.role, sub: p.sub, types: p.primary };
    if (f.phone) { db.quiz = Object.assign({ date: ymd(new Date()) }, r); save(); }
    let list = []; try { list = JSON.parse(PV.getItem('quizzes') || '[]'); } catch (e) {} // 給測試版分析系統看
    list.push({ id: f.rid, date: ymd(new Date()).replace(/\//g, '-'), name: f.phone ? db.name : f.name, contact: f.phone || f.contact, account: f.phone || '', answers: f.answers });
    PV.setItem('quizzes', JSON.stringify(list.slice(-30)));
    return back(Object.assign({ ok: true }, r));
  };
  // 頁面大標題跟著分頁換
  const title = document.getElementById('pageTitle');
  if (title) {
    const T = { book: '預約上課', buy: '購買堂數', me: '我的堂數' }, tabs = [...document.querySelectorAll('.tab')];
    const sync = () => { const on = tabs.find(t => t.getAttribute('aria-selected') === 'true'); if (on) title.textContent = T[on.dataset.tab]; };
    const mo = new MutationObserver(sync);
    tabs.forEach(t => mo.observe(t, { attributes: true, attributeFilter: ['aria-selected'] }));
    addEventListener('hashchange', () => { const t = tabs.find(x => x.dataset.tab === location.hash.slice(1)); if (t) t.click(); });
  }
}
