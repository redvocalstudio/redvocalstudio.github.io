/* 測試版專用：假的學生資料，只存在這台裝置，不會連到正式系統 */
{
  const KEY = 'pv-teacher-db', get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const A = '0911000111', B = '0922000222';
  const base = [
    { id: 'demoquiz01', date: '2026-12-05', name: '小安', contact: A, account: A, answers: 'BACABDBACB'.split('') },
    { id: 'demoquiz02', date: '2026-12-20', name: '小安', contact: A, account: A, answers: 'CABBACBCBB'.split('') },
    { id: 'demoquiz03', date: '2026-12-21', name: '小波', contact: B, account: '', answers: 'DCBCACDADA'.split('') },
    { id: 'demoquiz04', date: '2026-12-22', name: 'Mia', contact: 'mia_sings', account: '', answers: 'ABADBDABBC'.split('') }
  ];
  const accounts = [
    { id: A, name: '小安', contact: '', plan: 8, left: 5, exp: '2027/06/05', unpaid: 0 },
    { id: B, name: '小波', contact: '', plan: 1, left: 1, exp: '2027/06/18', unpaid: 0 }
  ];
  const tips = { info: {}, stages: [['第一階段', '測試版不顯示備課內容，正式版登入後才看得到']], ask: [] };
  'ABCD'.split('').forEach(k => { tips.info[k] = { tip: '（正式版登入後顯示）', enter: '—', stop: '—', cross: '—' }; });
  const F = {
    teacherLogin: d => d.key === 'redteacher' ? { ok: true, token: 'demo' } : { ok: false, msg: '老師密碼不正確。（測試版請輸入 redteacher）' },
    teacherLogout: () => ({ ok: true }),
    getAnalysis: () => {
      const db = get(KEY, {}), used = [];
      Object.values(db).forEach(x => { if (x.del) { x.data.records.forEach(r => r.quizId && used.push(r.quizId)); used.push(...(x.data.skip || [])); } });
      const mine = get('pv-quizzes', []);
      const extra = [...new Set(mine.map(q => q.account).filter(Boolean))].filter(a => a !== A && a !== B).map(a => ({ id: a, name: mine.find(q => q.account === a).name, contact: '', plan: 4, left: 3, exp: '2027/06/23', unpaid: 0 }));
      return { ok: true, students: Object.values(db).filter(x => !x.del).map(x => ({ rev: x.rev, data: x.data })), used, broken: [], quizzes: base.concat(mine).reverse(), accounts: accounts.concat(extra), tips };
    },
    saveAnalysis: d => {
      const db = get(KEY, {});
      const results = d.items.map(it => {
        const cur = db[it.id], rev = cur ? cur.rev : 0;
        if (rev !== it.rev) return { id: it.id, conflict: true, rev, deleted: !!(cur && cur.del), student: cur && cur.data };
        db[it.id] = { rev: rev + 1, del: !!it.del, data: it.del ? cur.data : it.student };
        return { id: it.id, rev: rev + 1 };
      });
      localStorage.setItem(KEY, JSON.stringify(db));
      return { ok: true, results };
    }
  };
  window.RVS_DEMO = (fn, d) => new Promise(done => setTimeout(() => done(JSON.parse(JSON.stringify(F[fn](d)))), 400));
}
