'use strict';
/* =========================================================
   서버 연결 전 미리보기: 같이(그룹방) · 랭킹을 가상 멤버로 채움
   - 나는 이 기기의 실제 공부 기록, 나머지는 고정된 가상 멤버
   - config.js 에 Supabase 주소가 들어가면 이 파일은 아무것도 안 함
   이름은 다른 파일과 겹치지 않게 dm / DM 으로 시작해요.
   ========================================================= */
if (!Srv.ready) (() => {
  const H = {};
  const emit = (ev, x) => (H[ev] || []).forEach(f => { try { f(x); } catch (e) { } });
  const on0 = Srv.on;
  Srv.on = (ev, cb) => { on0(ev, cb); (H[ev] = H[ev] || []).push(cb); };
  Srv.demo = true;
  Srv.user = { id: 'me', demo: 1 };
  // 랭킹에 나오는 가상 사람들 (앞의 9명은 같은 그룹 '새벽 열공반')
  const DMP = [
    ['d1', '새벽고양이', 'pfp:n_cat', 'lofi', '새벽의 수호자', 1.05], ['d2', '공부하는곰', 'pfp:r_bear', 'forest', '집중의 달인', 1.25],
    ['d3', '여우의서재', null, 'orb', '꾸준한 새싹', .85], ['d4', '밤샘부엉이', 'pfp:e_owl', 'snow', '뽀모도로 장인', 1.15],
    ['d5', '달토끼', 'pfp:l_rab', 'cherry', null, .7], ['d6', '수능만점가자', null, 'dok', '열공 브론즈', .95],
    ['d7', '코딩하는펭귄', 'pfp:r_peng', 'sea', null, .8], ['d8', '오늘도출석', null, 'myroom', '꾸준한 새싹', .65], ['d9', '열품러', 'pfp:n_fox', 'magic', null, .9],
    ['d10', '한국사마스터', null, 'space', '집중의 달인', 1.1], ['d11', '영단어100', 'pfp:e_fox', 'white', null, .75], ['d12', '물리천재', null, 'green', '뽀모도로 장인', 1.2],
    ['d13', '노트정리왕', null, 'lofi', null, .6], ['d14', '도서관지박령', 'pfp:m_cat', 'dok', '새벽의 수호자', 1.35], ['d15', '아침형인간', null, 'sea', '꾸준한 새싹', .9],
    ['d16', '미적분러버', 'pfp:n_bear', 'forest', null, 1.0], ['d17', '국어1등급', null, 'cherry', null, .7], ['d18', '집중모드', 'pfp:r_cat', 'snow', '열공 브론즈', .95],
    ['d19', '카페공부', null, 'myroom', null, .5], ['d20', '토익900', null, 'white', null, .8], ['d21', '행시준비생', 'pfp:l_bear', 'dok', '집중의 달인', 1.4],
    ['d22', '임용합격', null, 'green', '꾸준한 새싹', 1.15], ['d23', '간호학과', null, 'cherry', null, .6], ['d24', '편입성공', 'pfp:n_owl', 'lofi', null, .85],
    ['d25', '공무원D200', null, 'space', '열공 브론즈', 1.3], ['d26', '의대가자', 'pfp:e_cat', 'magic', null, 1.2], ['d27', '기출회독', null, 'orb', null, .75],
    ['d28', '모의고사', null, 'sea', null, .55], ['d29', '꾸준히', 'pfp:n_rab', 'forest', '꾸준한 새싹', .9],
  ].map(([id, nick, avatar, theme, title, lv]) => ({ id, nick, avatar, theme, title, lv }));
  const G = { id: 'demo1', name: '새벽 열공반', code: 'K7Q2MX', owner: 'me', max_members: 10, members: 10 };
  // 날짜·사람마다 같은 값이 나오는 가상 공부시간(초)
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 100000) / 100000; };
  function daySec(p, k) {
    const r = hash(p.id + k); if (r < .12) return 0; // 가끔 쉬는 날
    let s = p.lv * (2 + r * 6.5) * 3600;
    if (k === todayKey()) { const n = new Date(), h = n.getHours() + n.getMinutes() / 60; s *= Math.max(0, Math.min(1, (h - 7) / 15)); } // 오늘은 지금 시각까지만
    return Math.round(Math.min(s, 15 * 3600));
  }
  const mySec = k => Math.round(studiedSec(k));
  const DMt = { rank: (period, d) => {
    const days = []; const r = new Date(d || new Date()); r.setHours(0, 0, 0, 0);
    if (period === 'day') days.push(r);
    else if (period === 'week') { const m = addDays(r, -((r.getDay() + 6) % 7)); for (let i = 0; i < 7; i++) days.push(addDays(m, i)); }
    else { const f = new Date(r.getFullYear(), r.getMonth(), 1), n = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate(); for (let i = 0; i < n; i++) days.push(addDays(f, i)); }
    const ks = days.map(dkey).filter(k => k <= todayKey());
    return { ks };
  } };
  function rows(list, ks) {
    const a = list.map(p => p.id === 'me'
      ? { user_id: 'me', nick: (D.me && D.me.name) || '나', avatar: null, theme: curTheme().k, title: (() => { try { const t = acTitle(); return t && t.text; } catch (e) { return null; } })(), sec: ks.reduce((x, k) => x + mySec(k), 0), me: true }
      : { user_id: p.id, nick: p.nick, avatar: p.avatar, theme: p.theme, title: p.title, sec: ks.reduce((x, k) => x + daySec(p, k), 0), me: false });
    a.sort((x, y) => y.sec - x.sec);
    let rk = 0; a.forEach((x, i) => { if (i === 0 || x.sec !== a[i - 1].sec) rk = i + 1; x.rk = rk; x.total = a.length; });
    return a;
  }
  Srv.ranking = async (period, day, gid) => {
    const { ks } = DMt.rank(period, day);
    const list = [{ id: 'me' }].concat(gid ? DMP.slice(0, 9) : DMP);
    return rows(list, ks).filter(x => gid || x.sec > 0 || x.me);
  };
  Srv.syncSessions = async () => { };
  Srv.pushProfile = async () => { };
  Srv.groups = async () => { Srv._groups = [G]; return Srv._groups; };
  Srv.members = async () => [{ user_id: 'me', profiles: { nick: (D.me && D.me.name) || '나' } }].concat(DMP.slice(0, 9).map(p => ({ user_id: p.id, profiles: { nick: p.nick, avatar: p.avatar, theme: p.theme, title: p.title } })));
  Srv.createGroup = async () => { throw new Error('서버 연결 후에 방을 만들 수 있어요'); };
  Srv.joinGroup = async () => { throw new Error('서버 연결 후에 참가할 수 있어요'); };
  Srv.leaveGroup = async () => { throw new Error('미리보기 방은 나갈 수 없어요'); };
  Srv.login = () => toast('서버 연결 후에 로그인할 수 있어요');
  // 그룹방 가상 상태: 공부 중 7명, 쉬는 중 1명, 오프라인 1명. 3명은 카메라
  const ST = [['on', '영어 단어 3회독', 52], ['on', '수학 기출 2회차', 31], ['on', '국어 비문학', 18], ['on', '물리 오답노트', 74], ['rest'], ['on', '자유 공부', 9], ['on', '코딩 테스트', 44], ['on', '한국사 요약', 22], null];
  const CAM = { d2: 'img/demo_cam1.jpg', d4: 'img/demo_cam2.jpg', d7: 'img/demo_cam3.jpg' };
  const t0 = Date.now();
  const RM = { gid: G.id, ps: {}, cams: {}, joined: true };
  DMP.slice(0, 9).forEach((p, i) => {
    const s = ST[i]; if (!s) return;
    const start = s[0] === 'on' ? t0 - s[2] * 60e3 : undefined;
    RM.ps[p.id] = { st: s[0], sub: s[1], start, today: Math.max(0, daySec(p, todayKey()) - (s[0] === 'on' ? s[2] * 60 : 0)), th: p.theme, cam: CAM[p.id] ? 1 : 0, nick: p.nick };
  });
  setInterval(() => { for (const id in CAM) RM.cams[id] = { j: CAM[id], t: Date.now() }; }, 5000);
  for (const id in CAM) RM.cams[id] = { j: CAM[id], t: Date.now() };
  Srv.room = async () => RM;
  Srv.leaveRoom = () => { };
  Srv.track = () => { };
  Srv.sendCam = () => { };
  Srv.roomState = () => RM;
  Srv.cheer = (to, e) => { // 가상 멤버가 가끔 응원에 답함
    const p = DMP.find(x => x.id === to); if (!p || !RM.ps[to] || Math.random() < .4) return;
    setTimeout(() => emit('cheer', { to: 'me', from: to, nick: p.nick, e: '🙌' }), 2500 + Math.random() * 3000);
  };
})();
