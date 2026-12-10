'use strict';
/* =========================================================
   도전과제 · 칭호
   - 실제 공부 기록(공부시간·연속·뽀모도로·새벽/밤·할 일·목표·다이어리·미션)으로 자동 달성
   - 도전과제마다 단계(브론즈 → 실버 → 골드 → 플래티넘 → 다이아), 단계마다 칭호 1개 + 다이아 보상
   - '받기'를 누르면 칭호가 생기고 다이아를 받아요. 칭호는 '내 기록' 프로필의 닉네임 아래에 달려요
   - 오늘의 미션 · 도전 미션과 따로 놀지 않게: 미션 완료 수 / 도전 성공 수도 도전과제로 셈
   이 파일의 이름은 다른 파일과 겹치지 않게 ac / AC 로 시작해요. (app.js · mission.js 다음에 불러요)
   ========================================================= */

// ---------- 단계 ----------
const AC_TIER = [
  { n: '브론즈', c: '#C2865A', d: '#9A6440' },
  { n: '실버', c: '#A3AEBD', d: '#76839A' },
  { n: '골드', c: '#E3B13B', d: '#B8861A' },
  { n: '플래티넘', c: '#4FBFB0', d: '#2D9284' },
  { n: '다이아', c: '#7D8BF2', d: '#5361CF' },
];
const AC_RW = [5, 15, 30, 60, 100]; // 단계별 다이아 보상

// ---------- 그림 (24칸 선 아이콘) ----------
const ACG = {
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  bolt: '<path d="M13 3L5.5 13.5H11L10 21l7.5-10.5H12z"/>',
  sit: '<path d="M7 3.5h10M7 20.5h10M8 3.5c0 5 8 5.5 8 8.5s-8 3.5-8 8.5M16 3.5c0 5-8 5.5-8 8.5s8 3.5 8 8.5"/>',
  week: '<path d="M5 20v-7M10 20V5M15 20v-9M20 20v-5"/>',
  flame: '<path d="M12 3c.5 3.5 5.5 5.5 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2.6 1.6-4 2.6-5.6.9 1.6 1.9 2 2.9 2 0-2.6-.9-4.4 0-6.9z"/>',
  cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10.5h16M9 3.5v4M15 3.5v4M9 15l2 2 4-4"/>',
  tomato: '<circle cx="12" cy="14" r="6.8"/><path d="M12 7.2V4.2M8.6 6.2L12 7.6l3.4-1.4"/>',
  sun: '<circle cx="12" cy="13" r="4"/><path d="M12 4.5v2M4.5 13h2M17.5 13h2M6.7 7.7l1.4 1.4M17.3 7.7l-1.4 1.4M3.5 19.5h17"/>',
  moon: '<path d="M18.5 14.6A7.2 7.2 0 1 1 9.4 5.5a5.8 5.8 0 0 0 9.1 9.1z"/><path d="M16 4.5v3M14.5 6h3"/>',
  wknd: '<path d="M12 4l2.3 4.9 5.3.6-3.9 3.6 1 5.2L12 15.8l-4.7 2.5 1-5.2-3.9-3.6 5.3-.6z"/>',
  check: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M8.2 12.2l2.6 2.6 5-5.4"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r=".9"/>',
  book: '<path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15H7.5A2.5 2.5 0 0 0 5 20.5z"/><path d="M5 20.5A2.5 2.5 0 0 1 7.5 18H19v3H7.5M9 7.5h6"/>',
  flag: '<path d="M6 21V4M6 4.5h11l-2.2 4 2.2 4H6"/>',
  school: '<path d="M3 9.5L12 5l9 4.5-9 4.5z"/><path d="M7 11.6v4.2c0 1.2 2.2 2.7 5 2.7s5-1.5 5-2.7v-4.2M21 9.5v5"/>',
  crown: '<path d="M4 17.5L3 8l5 4 4-6.5 4 6.5 5-4-1 9.5z"/><path d="M5 20.5h14"/>',
  gem: '<path d="M7 4.5h10l4 5-9 10.5L3 9.5z"/><path d="M3 9.5h18M9.5 4.5 12 9.5l2.5-5M12 9.5V20"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5.2a3 3 0 0 0 3.1 4M16 6h2.8a3 3 0 0 1-3.1 4M12 13v3.5M8.5 20.5h7M10 16.5h4v4h-4z"/>',
};

// ---------- 도전과제 목록 (여기서만 고치면 돼요: [기준값, 칭호]) ----------
const h_ = v => `${v}시간`, d_ = v => `${v}일`, n_ = v => `${v}번`, k_ = v => `${v}개`, m_ = v => v >= 60 ? kdur(v) : `${v}분`;
const ACH = [
  { id: 'tot', cat: '공부 시간', g: 'clock', n: '누적 공부시간', d: '지금까지 공부한 시간', f: h_, t: [[1, '공부 새싹'], [10, '책상 지킴이'], [50, '성실한 공부러'], [200, '공부 장인'], [500, '공부의 신']] },
  { id: 'day', cat: '공부 시간', g: 'bolt', n: '하루 최고 기록', d: '하루에 가장 많이 공부한 시간', f: h_, t: [[2, '몰입 입문'], [4, '열공 모드'], [6, '공부 몰입러'], [8, '열공 괴물'], [12, '인간 독서실']] },
  { id: 'sit', cat: '공부 시간', g: 'sit', n: '한 번에 오래', d: '쉬지 않고 이어서 공부한 시간', f: m_, t: [[60, '엉덩이 예열'], [90, '무거운 엉덩이'], [120, '철 엉덩이'], [180, '강철 엉덩이']] },
  { id: 'week', cat: '공부 시간', g: 'week', n: '한 주 공부시간', d: '월~일 한 주 동안 공부한 시간', f: h_, t: [[5, '한 주의 시작'], [15, '주간 열공러'], [30, '주 30시간 클럽'], [50, '주 50시간 전사']] },
  { id: 'str', cat: '꾸준함', g: 'flame', n: '최장 연속 공부', d: '하루도 빠지지 않고 공부한 날 (보호권 쓴 날은 이어 줌)', f: d_, t: [[3, '작심삼일 탈출'], [7, '일주일 개근'], [14, '2주 개근'], [30, '한 달 개근'], [100, '백일의 기적']] },
  { id: 'days', cat: '꾸준함', g: 'cal', n: '공부한 날', d: '10분 이상 공부한 날 수', f: d_, t: [[7, '공부 입문'], [30, '공부가 일상'], [100, '공부 백일장'], [365, '365일 공부러']] },
  { id: 'wknd', cat: '꾸준함', g: 'wknd', n: '주말 공부', d: '토요일·일요일에 2시간 이상 공부한 날', f: d_, t: [[2, '주말 반납'], [10, '주말도 공부 중'], [30, '쉼표 없는 공부러']] },
  { id: 'pomo', cat: '집중', g: 'tomato', n: '뽀모도로', d: '뽀모도로 집중을 끝까지 마친 횟수', f: n_, t: [[1, '첫 토마토'], [10, '토마토 수확'], [50, '토마토 농부'], [150, '뽀모도로 장인'], [500, '토마토 농장주']] },
  { id: 'dawn', cat: '시간대', g: 'sun', n: '새벽 공부', d: '새벽 4시~7시에 20분 이상 공부한 날', f: d_, t: [[1, '일찍 일어난 새'], [5, '아침형 인간'], [20, '새벽 공부러'], [50, '새벽의 지배자']] },
  { id: 'night', cat: '시간대', g: 'moon', n: '심야 공부', d: '밤 12시~새벽 4시에 20분 이상 공부한 날', f: d_, t: [[1, '올빼미'], [5, '밤의 공부러'], [20, '달빛 수험생'], [50, '밤을 지배하는 자']] },
  { id: 'todo', cat: '계획', g: 'check', n: '할 일 완료', d: '플래너에서 완료한 할 일 수', f: k_, t: [[10, '계획 실천러'], [50, '할 일 사냥꾼'], [200, '할 일 해결사'], [500, '할 일 마스터']] },
  { id: 'goal', cat: '계획', g: 'target', n: '목표 달성', d: '그날 계획한 공부시간을 다 채운 날', f: d_, t: [[1, '첫 목표 달성'], [7, '약속 지키는 사람'], [30, '계획대로 되는 사람'], [100, '계획의 달인']] },
  { id: 'diary', cat: '계획', g: 'book', n: '공부 일기', d: '다이어리를 쓴 날', f: d_, t: [[1, '기록의 시작'], [10, '공부 일기장'], [50, '기록왕']] },
  { id: 'msd', cat: '미션', g: 'flag', n: '오늘의 미션', d: '오늘의 미션 보상을 받은 횟수', f: n_, t: [[5, '미션 입문'], [30, '미션 해결사'], [100, '미션 마스터'], [300, '미션 수집가']] },
  { id: 'spend', cat: '상점', g: 'gem', n: '다이아 쓰기', d: '상점에서 다이아를 1개라도 쓰면 받아요', f: k_, t: [[1, '첫 지름']] },
  { id: 'msc', cat: '미션', g: 'trophy', n: '도전 미션 성공', d: '도전 미션을 성공한 횟수', f: n_, t: [[1, '도전자'], [5, '도전 정복자'], [15, '불굴의 도전자']] },
];
const AC_CATS = ['상점', '공부 시간', '꾸준함', '집중', '시간대', '계획', '미션'];
const acById = id => ACH.find(a => a.id === id);

// ---------- 저장 ----------
const acD = () => { if (!D.ach) D.ach = { got: {}, seen: null, title: '', cid: [] }; if (!D.ach.cid) D.ach.cid = []; return D.ach; };

// ---------- 실제 기록으로 값 계산 ----------
function acStats() {
  const day = {}, dawn = {}, night = {};
  // 이어서 공부한 시간: 할 일을 바꾸거나 잠깐(1분 미만) 끊긴 건 이어진 걸로 봄
  const ss = allSessions().filter(r => r.e > r.s).sort((a, b) => a.s - b.s);
  let sit = 0, cs = null, ce = 0;
  for (const r of ss) {
    if (cs === null || r.s - ce > 60e3) { cs = r.s; ce = r.e; } else ce = Math.max(ce, r.e);
    sit = Math.max(sit, (ce - cs) / 60e3);
    let t = r.s;
    while (t < r.e) {
      const d = new Date(t); d.setHours(0, 0, 0, 0);
      const k = dkey(d), d0 = d.getTime(), d1 = addDays(d, 1).getTime(), y = Math.min(r.e, d1);
      const ov = (a, b) => Math.max(0, Math.min(y, d0 + b * 3600e3) - Math.max(t, d0 + a * 3600e3)) / 1000;
      day[k] = (day[k] || 0) + (y - t) / 1000; dawn[k] = (dawn[k] || 0) + ov(4, 7); night[k] = (night[k] || 0) + ov(0, 4);
      t = y;
    }
  }
  const keys = Object.keys(day).sort(), tk = todayKey();
  let tot = 0, dmax = 0, days = 0, wknd = 0; const wk = {};
  for (const k of keys) {
    const v = day[k], dt = kdate(k); tot += v; dmax = Math.max(dmax, v); if (v >= 600) days++;
    if ((dt.getDay() === 0 || dt.getDay() === 6) && v >= 7200) wknd++;
    const mon = dkey(addDays(dt, -((dt.getDay() + 6) % 7))); wk[mon] = (wk[mon] || 0) + v;
  }
  // 최장 연속 (streak() 과 같은 규칙: 1분 이상 = 공부한 날, 보호권 쓴 날은 건너뛰어 이어 줌)
  let best = 0;
  if (keys.length) { let n = 0, d = kdate(keys[0]); while (dkey(d) <= tk) { const k = dkey(d); if ((day[k] || 0) >= 60) { n++; best = Math.max(best, n); } else if (!frzDay(k)) n = 0; d = addDays(d, 1); } }
  let todo = 0, goal = 0;
  for (const k in D.plans) {
    for (const p of D.plans[k] || []) for (const t of p.todos || []) if (t.done) todo++;
    if (k <= tk) { const g = goalMin(k); if (g && (day[k] || 0) / 60 >= g) goal++; }
  }
  const diary = Object.values(D.diary || {}).filter(x => x && ((x.text || '').trim() || (x.items || []).length)).length;
  const ms = D.ms || { got: {}, ch: [] };
  // 도전 미션 성공: mission.js 가 오래된 도전을 지우므로 받은 것들의 id 를 따로 모아 둠
  const cid = acD().cid; for (const c of ms.ch || []) if (c.st === 'claimed' && !cid.includes(c.id)) cid.push(c.id);
  return {
    spend: acD().spent || 0, tot: tot / 3600, day: dmax / 3600, sit, week: Math.max(0, ...Object.values(wk)) / 3600, str: best, days, wknd,
    pomo: D.sessions.filter(r => r.p).length,
    dawn: Object.values(dawn).filter(v => v >= 1200).length, night: Object.values(night).filter(v => v >= 1200).length,
    todo, goal, diary, msd: Object.keys(ms.got || {}).length, msc: cid.length,
  };
}
// 도전과제 하나의 상태
function acState(a, S) {
  const v = S[a.id] || 0, reached = a.t.filter(x => v >= x[0]).length, got = Math.min(reached, acD().got[a.id] || 0);
  const nx = a.t[reached], pv = reached ? a.t[reached - 1][0] : 0;
  return { v, reached, got, pend: reached - got, nx, p: nx ? Math.max(0, Math.min(1, (v - pv) / (nx[0] - pv))) : 1 };
}
function acAll() { const S = acStats(); return ACH.map(a => ({ a, s: acState(a, S) })); }
function acPending() { let n = 0, dia = 0; for (const { a, s } of acAll()) for (let i = s.got; i < s.reached; i++) { n++; dia += AC_RW[i]; } return { n, dia }; }
window.acPending = acPending;

// ---------- 칭호 ----------
function acTitle() { // 지금 단 칭호 {text, i, a, first, join} 또는 null
  const t = acD().title; if (!t) return null;
  if (t === 'J') { const n = acD().join; return n ? { text: AC_JOIN.t(n), i: 2, a: { g: 'school' }, join: n } : null; }
  const f = t.startsWith('F:'), k = f ? t.slice(2) : t, [id, i] = k.split('|'), a = acById(id);
  if (!a || !a.t[+i] || (acD().got[id] || 0) <= +i) return null;
  if (f && !(acD().first || {})[k]) return null;
  return { text: a.t[+i][1] + (f ? ' 최초의 1인' : ''), i: +i, a, first: f };
}
window.acTitle = acTitle;
const acMedal = (g, i, sz, lock) => { // 육각 메달 (i: 단계 0~4)
  const T = AC_TIER[i] || AC_TIER[0];
  const fill = lock ? '#EEF0F3' : T.c, edge = lock ? '#DDE1E6' : T.d, ic = lock ? '#B0B8C1' : '#fff';
  return `<svg class="acm" width="${sz}" height="${sz * 1.1}" viewBox="0 0 40 44"><path d="M20 1.5l17.3 10v21L20 42.5 2.7 32.5v-21z" fill="${edge}"/><path d="M20 4.5l14.7 8.5v18L20 39.5 5.3 31V13z" fill="${fill}"/>${lock ? '' : '<path d="M20 4.5l14.7 8.5L20 22 5.3 13z" fill="#fff" opacity=".2"/>'}<g transform="translate(10.5 12.5) scale(.79)" fill="none" stroke="${ic}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${ACG[g]}</g></svg>`;
};
const acCrown = sz => `<svg class="accr" width="${sz}" height="${sz}" viewBox="0 0 24 24"><path d="M4 17.5L3 8l5 4 4-6.5 4 6.5 5-4-1 9.5z" fill="#F3C969"/><path d="M5 20.5h14" stroke="#F3C969" stroke-width="2.2" stroke-linecap="round"/></svg>`;
const acChip = (t, cls) => {
  if (!t) return '';
  if (t.first) return `<span class="acchip first ${cls || ''}">${acCrown(14)}<b>${esc(t.text)}</b></span>`;
  if (t.join) return `<span class="acchip join${t.join > AC_JOIN.lim ? ' plain' : ''} ${cls || ''}">${acMedal('school', t.join > AC_JOIN.lim ? 1 : 2, 14)}<b>${esc(t.text)}</b></span>`;
  return `<span class="acchip ${cls || ''}" style="--tc:${AC_TIER[t.i].c};--td:${AC_TIER[t.i].d}">${acMedal(t.a.g, t.i, 14)}<b>${esc(t.text)}</b></span>`;
};

// ---------- 서버가 있어야 하는 칭호: 최초의 1인 · 입학식 ----------
// 서버가 붙으면 window.AcSrv 만 만들어 주면 돼요 (화면 코드는 그대로):
//   loggedIn()   → 로그인했는지
//   joinNo()     → Promise<n>  몇 번째로 가입했는지 (서버 카운터, 한 번 정해지면 안 바뀜)
//   first(key)   → Promise<{first}>  key('tot|0' = 누적 1시간)를 내가 처음 달성했는지 서버가 한 번에 판정
//   holders()    → Promise<{key: 닉네임}>  단계별 최초 달성자
// AcSrv 가 없으면(지금처럼 서버 없음) 이 칭호들은 '로그인 후 열려요'로 보여요.
const AC_ORD = ['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const acOrd = n => n <= 10 ? AC_ORD[n - 1] + ' 번째' : n + '번째';
const AC_JOIN = { n: '입학식', lim: 100, t: n => n <= 100 ? `${acOrd(n)} 입학생` : '새내기 공부러' };
const acSrv = () => window.AcSrv || null;
const acOn = () => !!(acSrv() && acSrv().loggedIn());
function acHolders() { const v = acSrv(); if (!v || !v.holders) return; v.holders().then(h => { acD().fh = h || {}; if (R.page === 'ach') renderKeep(); }).catch(() => { }); }
function acJoin() { // 로그인하면 바로: 몇 번째 입학생인지 받기
  const v = acSrv(); if (!acOn() || acD().join) return;
  v.joinNo().then(n => { if (!n || acD().join) return; acD().join = n; if (!acD().title || !acTitle() || !acTitle().first) acD().title = 'J'; save('입학식 칭호'); renderKeep(); acPopJoin(n); }).catch(() => { });
}
window.acChip = acChip;

// =========================================================
//  화면: 도전과제
// =========================================================
const ACV = { from: 'me' };
function acRender() {
  const L = acAll(), done = L.reduce((x, o) => x + o.s.got, 0), all = ACH.reduce((x, a) => x + a.t.length, 0), pd = acPending();
  const tierN = AC_TIER.map((_, i) => L.filter(o => o.s.got > i).length);
  const nm = (D.me && D.me.name) || '', t = acTitle();
  screen.innerHTML = `<div class="scroll pg acpg"><div class="wrap">
    <div class="head pgh"><button class="bk tap" data-ac="back">${pgBK}</button><span class="tt">도전과제</span>${pgDia(D.dia)}</div>
    <div class="pcard achero">
      <div class="who"><div class="av big">${AV}</div><div class="tx"><b>${nm ? esc(nm) : '닉네임 없음'}</b>${t ? `<span class="tap" data-ac="title">${acChip(t)}<svg class="nx" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></span>` : `<span class="tap acnone" data-ac="title">칭호를 골라 닉네임 아래에 달아보세요 ›</span>`}</div></div>
      <div class="acsum"><div class="l"><small>받은 칭호</small><b class="num">${done}<em>/${all}</em></b></div><div class="bar"><i style="width:${done / all * 100}%"></i></div></div>
      <div class="actiers">${AC_TIER.map((T, i) => `<div>${acMedal('wknd', i, 22, !tierN[i])}<small>${T.n}</small><b class="num">${tierN[i]}</b></div>`).join('')}</div>
    </div>
    ${acJoinCard()}
    ${pd.n ? `<div class="acget tap" data-ac="all"><div><b>받을 칭호 ${pd.n}개</b><span>칭호와 다이아를 한 번에 받아요</span></div><em>${DIA}+${diaFmt(pd.dia)} 모두 받기</em></div>` : ''}
    ${AC_CATS.map(c => `<div class="sec"><b>${c}</b></div><div class="pcard aclist">${L.filter(o => o.a.cat === c).map(({ a, s }) => {
      const cur = s.reached ? s.reached - 1 : -1, shown = s.got ? s.got - 1 : -1;
      return `<div class="acr tap" data-acd="${a.id}">
        <div class="md">${acMedal(a.g, Math.max(0, cur), 40, cur < 0)}</div>
        <div class="tx"><div class="h"><b>${a.n}</b>${Object.keys(acD().first || {}).some(k => k.startsWith(a.id + '|')) ? acCrown(14) : ''}${shown >= 0 ? `<span style="color:${AC_TIER[shown].d}">${esc(a.t[shown][1])}</span>` : ''}</div>
          <div class="bar"><i style="width:${s.p * 100}%;${cur >= 0 ? `background:${AC_TIER[cur].c}` : ''}"></i></div>
          <div class="ft"><span class="num">${s.nx ? `${a.f(Math.floor(s.v))} / ${a.f(s.nx[0])}` : `${a.f(Math.floor(s.v))} · 모두 달성`}</span><i>${a.t.map((_, i) => `<u class="${i < s.got ? 'on' : i < s.reached ? 'rd' : ''}" style="--tc:${AC_TIER[i].c}"></u>`).join('')}</i></div></div>
        ${s.pend ? `<button class="tap acbtn" data-acg="${a.id}">받기</button>` : ''}</div>`; }).join('')}</div>`).join('')}
    <div class="mnote">기록은 실제 공부시간·할 일·미션으로 자동으로 세요. 단계를 올리면 새 칭호와 다이아를 받아요.</div>
    <div style="height:24px"></div>
  </div></div>`;
}
function acJoinCard() {
  const n = acD().join, eq = acD().title === 'J';
  return `<div class="pcard acjoin">${acMedal('school', n && n > AC_JOIN.lim ? 1 : 2, 40, !n)}<div class="tx"><b>입학식</b><span>${n ? (n <= AC_JOIN.lim ? `선착순 ${AC_JOIN.lim}명 중 ${n}번째로 들어왔어요` : '공부어플에 온 걸 환영해요') : acOn() ? '확인하는 중이에요' : `로그인 후 열려요 · 선착순 ${AC_JOIN.lim}명은 'N번째 입학생'`}</span>
    ${n ? acChip({ text: AC_JOIN.t(n), i: 2, a: { g: 'school' }, join: n }) : ''}</div>${n ? `<span class="tap acwear${eq ? ' on' : ''}" data-acj="1">${eq ? '다는 중' : '달기'}</span>` : ''}</div>`;
}
function acOpen(from) { acHolders(); ACV.from = from || R.page || null; R.page = 'ach'; render(); const sc = screen.querySelector('.scroll'); if (sc) sc.scrollTop = 0; }
window.acOpen = acOpen;

// 받기 (한 도전과제 / 모두)
function acClaim(ids, quiet) {
  const S = acStats(); let n = 0, dia = 0, last = null; const keys = [];
  for (const a of ACH) { if (ids && !ids.includes(a.id)) continue; const s = acState(a, S); for (let i = s.got; i < s.reached; i++) { n++; dia += AC_RW[i]; keys.push(a.id + '|' + i); if (!last || i > last.i) last = { a, i }; } if (s.pend) acD().got[a.id] = s.reached; }
  if (!n) return null;
  D.dia += dia; if (last && !acTitle()) acD().title = last.a.id + '|' + last.i; // 단 칭호가 없으면 받은 것 중 가장 높은 단계를 바로 달아 줌
  save('도전과제 보상');
  renderKeep();
  acPop(last, n, dia, quiet);
  if (acOn()) Promise.all(keys.map(k => acSrv().first(k).then(r => r && r.first ? k : null).catch(() => null))).then(L => {
    const F = L.filter(Boolean); if (!F.length) return;
    acD().first = acD().first || {}; F.forEach(k => { acD().first[k] = 1; (acD().fh = acD().fh || {})[k] = (D.me && D.me.name) || '나'; });
    acD().title = 'F:' + F[F.length - 1]; save('최초의 1인 칭호'); closeSheet(true); renderKeep(); acPopFirst(F);
  });
}
// 받았을 때 축하 시트
function acPop(last, n, dia, auto) {
  const T = AC_TIER[last.i], on = acD().title === last.a.id + '|' + last.i;
  const w = openSheet(`<div class="acpop" style="--tc:${T.c};--td:${T.d}">
    <div class="rays"></div>${acMedal(last.a.g, last.i, 84)}
    <small>${last.a.n} · ${T.n}</small><b>${esc(last.a.t[last.i][1])}</b>
    <span>${n > 1 ? `칭호 ${n}개를 받았어요 · ` : ''}${DIA}<em class="num">+${diaFmt(dia)}</em></span></div>
    <div class="btns"><div class="btn ghost tap" data-close>${auto ? '확인' : '닫기'}</div><div class="btn tap" id="acwear" style="flex:1.4">${on ? '닉네임 아래에 달았어요' : '이 칭호 달기'}</div></div>`);
  w.querySelector('#acwear').onclick = () => { acD().title = last.a.id + '|' + last.i; save('칭호 달기'); closeSheet(); renderKeep(); toast('칭호를 달았어요'); };
}
// 최초의 1인 축하
function acPopFirst(F) {
  const k = F[F.length - 1], [id, i] = k.split('|'), a = acById(id);
  const w = openSheet(`<div class="acpop first"><div class="rays"></div><div class="fm">${acMedal(a.g, +i, 84)}<span class="cw">${acCrown(30)}</span></div>
    <small>${a.n} · ${AC_TIER[+i].n} · ${a.f(a.t[+i][0])}</small><b>${esc(a.t[+i][1])} <em>최초의 1인</em></b>
    <span>이 도전과제를 세상에서 가장 먼저 달성했어요${F.length > 1 ? ` · 최초의 1인 ${F.length}개` : ''}<br>이 칭호는 단 한 명만 가질 수 있어요</span></div>
    <div class="btns"><div class="btn ghost tap" data-close>닫기</div><div class="btn tap" data-close style="flex:1.4">닉네임 아래에 달았어요</div></div>`);
}
// 입학식 축하
function acPopJoin(n) {
  const top = n <= AC_JOIN.lim;
  openSheet(`<div class="acpop join" style="--tc:${AC_TIER[top ? 2 : 1].c};--td:${AC_TIER[top ? 2 : 1].d}"><div class="rays"></div>${acMedal('school', top ? 2 : 1, 84)}
    <small>입학식 · ${top ? `선착순 ${AC_JOIN.lim}명 한정` : '로그인 완료'}</small><b>${AC_JOIN.t(n)}</b>
    <span>${top ? `공부어플에 ${n}번째로 들어왔어요<br>이 칭호는 ${n}번째 사람만 가질 수 있어요` : '공부어플에 온 걸 환영해요'}</span></div>
    <div class="btns"><div class="btn tap" data-close style="flex:1">닉네임 아래에 달았어요</div></div>`);
}
// 도전과제 자세히 (단계별)
function acDetail(id) {
  const a = acById(id), s = acState(a, acStats());
  const fhOn = acOn(); acHolders();
  const w = openSheet(`${title(a.n)}<div class="ss">${a.d}</div>${fhOn ? '' : '<div class="acoff">'+acCrown(13)+'단계마다 가장 먼저 달성한 1명은 <b>최초의 1인</b> 칭호를 받아요 · 로그인 후 열려요</div>'}
    <div class="acnow">지금 <b class="num">${a.f(Math.floor(s.v))}</b></div>
    <div class="acsteps">${a.t.map(([v, tt], i) => { const got = i < s.got, rd = !got && i < s.reached, eq = acD().title === id + '|' + i;
      return `<div class="st${got ? ' got' : ''}">${acMedal(a.g, i, 34, !got && !rd)}<div class="tx"><small style="color:${AC_TIER[i].d}">${AC_TIER[i].n} · ${a.f(v)}</small><b>${esc(tt)}</b>${acFh(id + '|' + i)}</div>
        ${got ? `<span class="tap acwear${eq ? ' on' : ''}" data-acw="${id}|${i}">${eq ? '다는 중' : '달기'}</span>` : rd ? `<span class="tap acwear get" data-acg="${id}">받기</span>` : `<em>${DIA}${AC_RW[i]}</em>`}</div>`; }).join('')}</div>
    <div class="btns"><div class="btn ghost tap" data-close style="flex:1">닫기</div></div>`);
  w.addEventListener('click', e => { const g = e.target.closest('[data-acg]'), q = e.target.closest('[data-acw]');
    if (g) { closeSheet(true); acClaim([g.dataset.acg]); }
    else if (q) { acD().title = acD().title === q.dataset.acw ? '' : q.dataset.acw; save('칭호 달기'); closeSheet(); renderKeep(); toast(acD().title ? '칭호를 달았어요' : '칭호를 뺐어요'); } });
}
function acFh(k) { // 단계별 최초 달성자 줄
  if (!acOn()) return '';
  const mine = (acD().first || {})[k], who = (acD().fh || {})[k];
  return `<i class="fh${mine ? ' me' : ''}">${acCrown(11)}${mine ? '내가 최초의 1인' : who ? `최초의 1인 · ${esc(who)}` : '아직 최초의 1인이 없어요'}</i>`;
}
// 칭호 고르기
function acPick() {
  const L = acAll().filter(o => o.s.got), cur = acD().title;
  const rows = []; for (const { a, s } of L) for (let i = s.got - 1; i >= 0; i--) rows.push({ a, i });
  rows.sort((x, y) => y.i - x.i);
  for (const k of Object.keys(acD().first || {}).reverse()) { const [id, i] = k.split('|'), a = acById(id); if (a && (acD().got[id] || 0) > +i) rows.unshift({ a, i: +i, f: 1 }); }
  if (acD().join) rows.unshift({ j: acD().join });
  const w = openSheet(`${title('칭호')}<div class="ss">닉네임 아래에 보여요 · 도전과제를 깰수록 늘어나요</div>
    ${rows.length ? `<div class="acpick">${rows.map(({ a, i, f, j }) => { const k = j ? 'J' : (f ? 'F:' : '') + a.id + '|' + i; return `<div class="tap pr${cur === k ? ' on' : ''}" data-acw="${k}">${j ? acChip({ text: AC_JOIN.t(j), i: 2, a: { g: 'school' }, join: j }) : acChip({ text: a.t[i][1] + (f ? ' 최초의 1인' : ''), i, a, first: f })}<small>${j ? '입학식' : `${a.n} ${AC_TIER[i].n}`}</small><i class="rd"></i></div>`; }).join('')}
      <div class="tap pr none${cur ? '' : ' on'}" data-acw=""><span class="acnil">칭호 안 달기</span><i class="rd"></i></div></div>`
      : `<div class="acempty">${acMedal('trophy', 0, 48, true)}<b>아직 받은 칭호가 없어요</b><span>공부를 1시간 하면 첫 칭호 '공부 새싹'을 받아요</span></div>`}
    <div class="btns"><div class="btn ghost tap" data-close style="flex:1">닫기</div><div class="btn tap" id="acgo" style="flex:1">도전과제 보기</div></div>`);
  w.querySelectorAll('[data-acw]').forEach(el => el.onclick = () => { acD().title = el.dataset.acw; save('칭호 달기'); closeSheet(); renderKeep(); toast(el.dataset.acw ? '칭호를 달았어요' : '칭호를 뺐어요'); });
  w.querySelector('#acgo').onclick = () => { closeSheet(true); if (R.page !== 'ach') acOpen(R.page); };
}
window.acPick = acPick;

// =========================================================
//  다른 화면에 붙이기
// =========================================================
// 페이지 라우팅: R.page === 'ach'
const acPage0 = window.renderPage;
window.renderPage = function () { if (R.page === 'ach') acRender(); else acPage0(); };
const acBack0 = window.pageBack;
window.pageBack = function () { if (R.page === 'ach') { R.page = ACV.from || null; render(); return true; } return acBack0(); };

// 내 기록: 닉네임 아래 칭호 + 도전과제 줄
const acMe0 = renderMe;
renderMe = function () {
  acMe0();
  const b = screen.querySelector('.pme .tx > b');
  if (b) { const t = acTitle(); b.insertAdjacentHTML('afterend', t ? `<span class="pmeT tap" data-ac="title">${acChip(t)}</span>` : `<span class="pmeT tap acnone" data-ac="title">칭호 달기 ›</span>`); }
  const ms = screen.querySelector('.prow[data-pg="ms"]');
  if (ms) { const pd = acPending(), got = acAll().reduce((x, o) => x + o.s.got, 0), all = ACH.reduce((x, a) => x + a.t.length, 0);
    ms.insertAdjacentHTML('beforebegin', `<div class="pcard prow tap" data-ac="open"><i class="ic">${ACG_IC}</i><div class="tx"><b>도전과제${pd.n ? '<u class="acdot"></u>' : ''}</b><span>${pd.n ? `받을 칭호 ${pd.n}개가 있어요` : `칭호 ${got}/${all}개 · 공부할수록 칭호가 생겨요`}</span></div>${pgNX}</div>`); }
};
const ACG_IC = `<svg viewBox="0 0 24 24">${ACG.trophy}</svg>`;

// 미션 화면 맨 아래: 도전과제로 가는 줄
const acMs0 = renderMs;
renderMs = function () {
  acMs0();
  const sp = screen.querySelector('.pg .wrap > div:last-child');
  if (sp) { const pd = acPending(); sp.insertAdjacentHTML('beforebegin', `<div class="pcard prow tap" data-ac="open"><i class="ic">${ACG_IC}</i><div class="tx"><b>도전과제${pd.n ? '<u class="acdot"></u>' : ''}</b><span>미션을 깬 횟수도 도전과제로 쌓여요</span></div>${pgNX}</div>`); }
};

// 홈 미션 줄: 받을 칭호가 있으면 빨간 점 + 문구
const acHome0 = window.homeMission;
window.homeMission = function () {
  let h = acHome0(); const pd = acPending();
  if (pd.n) { if (!h.includes('<u></u>')) h = h.replace('<b>미션', '<b>미션<u></u>'); h = h.replace(/(<span>오늘의 미션[^<]*)/, `$1 · 칭호 ${pd.n}개 받기`); }
  return h;
};

// 내 정보 시트: 닉네임 아래에 칭호 줄
const acProf0 = sheetProfile;
sheetProfile = function () {
  acProf0();
  const w = sheetStack[sheetStack.length - 1], nk = w && w.querySelector('#pnick'); if (!nk) return;
  const t = acTitle();
  nk.insertAdjacentHTML('afterend', `<div class="srow tap" id="ptitle"><b>칭호</b><span>${t ? esc(t.text) : '없음'}</span>${PEN}</div>`);
  w.querySelector('#ptitle').onclick = () => acPick();
};

// 터치
screen.addEventListener('click', e => {
  const t = e.target.closest('[data-ac],[data-acd],[data-acg],[data-acj]'); if (!t) return;
  if (t.dataset.acj) { acD().title = acD().title === 'J' ? '' : 'J'; save('칭호 달기'); renderKeep(); toast(acD().title ? '칭호를 달았어요' : '칭호를 뺐어요'); return; }
  const ds = t.dataset;
  if (ds.acg) { e.stopPropagation(); acClaim([ds.acg]); }
  else if (ds.acd) acDetail(ds.acd);
  else if (ds.ac === 'back') pageBack();
  else if (ds.ac === 'open') acOpen(R.page);
  else if (ds.ac === 'title') acPick();
  else if (ds.ac === 'all') acClaim(null);
});

// ---------- 다이아 쓴 개수 세기 ----------
// 처음 한 번: 지금까지의 변경 기록(D._log)에서 다이아가 줄어든 만큼을 더해 둠
if (acD().spent == null) acD().spent = (D._log || []).reduce((x, l) => x + (l.dia && l.dia[1] < l.dia[0] ? l.dia[0] - l.dia[1] : 0), 0);
let acDia = D.dia;
const acSave0 = save;
save = function (why) {
  if (typeof D.dia === 'number' && typeof acDia === 'number' && D.dia < acDia) acD().spent = (acD().spent || 0) + (acDia - D.dia);
  acDia = D.dia; acSave0(why);
  if (why && acDia !== undefined) setTimeout(acCheck, 30);
};

// ---------- 새로 달성하면 알려 주기 ----------
function acCheck() { // 달성하면 바로 자동으로 받고, 받기 눌렀을 때와 같은 축하 시트를 띄움
  if (sheetStack.length || document.hidden) return; // 다른 창이 열려 있으면 닫힌 뒤에
  const A = acD(), S = acStats();
  if (!A.seen) A.seen = {};
  const hits = [];
  for (const a of ACH) { const r = acState(a, S).reached; if (r > (A.seen[a.id] || 0)) { hits.push(a.id); A.seen[a.id] = r; } }
  const pend = ACH.filter(a => { const s = acState(a, S); return s.pend > 0; }).map(a => a.id);
  if (!pend.length) { if (hits.length) save(); return; }
  acClaim(pend, true);
}
// 화면 아래 알림 카드
function acNotice(last, n, dia) {
  const T = AC_TIER[last.i], on = acD().title === last.a.id + '|' + last.i;
  let el = document.getElementById('acnote');
  if (!el) { el = document.createElement('div'); el.id = 'acnote'; document.body.appendChild(el); }
  el.style.setProperty('--tc', T.c); el.style.setProperty('--td', T.d);
  el.innerHTML = `<div class="in">${acMedal(last.a.g, last.i, 44)}<div class="tx"><small>칭호 획득${n > 1 ? ` · ${n}개` : ''}</small><b>${esc(last.a.t[last.i][1])}</b><span>${DIA}+${diaFmt(dia)}${on ? ' · 닉네임 아래에 달았어요' : ''}</span></div><button class="tap" id="acok">확인</button></div>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  el.querySelector('#acok').onclick = () => { el.classList.remove('on'); };
}
const acClose0 = closeSheet; // 창이 닫히면 밀린 칭호를 다시 확인
closeSheet = function (instant) { const r = acClose0(instant); if (r && !instant) setTimeout(() => { if (!sheetStack.length) acCheck(); }, 450); return r; };
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(acCheck, 600); });
let acLast = 0;
const acRender0 = render;
render = function () { acRender0(); if (Date.now() - acLast > 3000) { acLast = Date.now(); setTimeout(acCheck, 50); } };
setInterval(() => { if (D.running && !document.hidden) acCheck(); }, 30000);
setTimeout(acJoin, 1200); // 로그인돼 있으면 입학식 칭호 (서버 붙은 뒤)

// ---------- 모양 ----------
(function () {
  const css = `
.pme .pmeT{display:block;margin-top:5px}
.pme .tx>b+.pmeT+span{margin-top:4px}
.acchip{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 9px 0 5px;border-radius:11px;background:color-mix(in srgb,var(--tc) 14%,#fff);border:1px solid color-mix(in srgb,var(--tc) 38%,#fff);vertical-align:middle;max-width:100%}
.acchip .acm{flex:none;display:block}
.acchip b{font-size:11.5px!important;font-weight:700!important;color:var(--td);letter-spacing:-.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block!important}
.acnone{font-size:12px;color:#3E5BA8;font-weight:600}
.pme .acnone{display:block;margin-top:4px}
.acdot{width:6px;height:6px;border-radius:50%;background:#F0645A;display:inline-block}
.achero{padding:18px}
.achero .who{display:flex;align-items:center;gap:12px}
.achero .av.big,.achero .av.big svg,.achero .av.big img{width:52px;height:52px}
.achero .who .tx{flex:1;min-width:0}
.achero .who .tx>b{display:block;font-size:17px;font-weight:800;letter-spacing:-.4px;margin-bottom:5px}
.achero .who .tx>span{display:inline-flex;align-items:center;gap:2px}
.achero .nx{width:14px;height:14px;fill:none;stroke:#B0B8C1;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.acsum{margin-top:16px;display:flex;align-items:center;gap:12px}
.acsum .l small{display:block;font-size:11px;color:#8B95A1}
.acsum .l b{font-size:20px;font-weight:800;letter-spacing:-.5px}
.acsum .l b em{font-style:normal;font-size:13px;color:#B0B8C1;font-weight:600;margin-left:2px}
.acsum .bar{flex:1;height:8px;border-radius:4px;background:#F2F4F6;overflow:hidden;margin-top:14px}
.acsum .bar i{display:block;height:100%;border-radius:4px;background:#1F2A44}
.actiers{display:flex;margin-top:14px;padding-top:12px;border-top:1px solid #F2F4F6}
.actiers div{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px}
.actiers small{font-size:10.5px;color:#8B95A1}
.actiers b{font-size:13px;font-weight:700}
.acget{display:flex;align-items:center;gap:10px;background:#1F2A44;color:#fff;border-radius:18px;padding:14px 16px;margin-bottom:10px}
.acget>div{flex:1;min-width:0}
.acget b{display:block;font-size:14.5px;font-weight:700}
.acget span{display:block;font-size:11.5px;opacity:.7;margin-top:2px}
.acget em{font-style:normal;display:flex;align-items:center;gap:3px;background:#fff;color:#1F2A44;font-size:12.5px;font-weight:800;padding:8px 12px;border-radius:999px;flex:none}
.acget em .dia{width:14px;height:14px}
.aclist{padding:4px 16px}
.acr{display:flex;align-items:center;gap:12px;padding:13px 0}
.acr+.acr{border-top:1px solid #F2F4F6}
.acr .md{flex:none;width:40px;display:flex}
.acr .tx{flex:1;min-width:0}
.acr .h{display:flex;align-items:baseline;gap:7px}
.acr .h b{font-size:14.5px;font-weight:700;letter-spacing:-.3px;flex:none}
.acr .h span{font-size:11.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.acr .bar{height:6px;border-radius:3px;background:#F2F4F6;margin-top:8px;overflow:hidden}
.acr .bar i{display:block;height:100%;border-radius:3px;background:#C2865A}
.acr .ft{display:flex;align-items:center;justify-content:space-between;margin-top:6px}
.acr .ft span{font-size:11.5px;color:#8B95A1}
.acr .ft i{display:flex;gap:3px}
.acr .ft u{width:7px;height:7px;border-radius:50%;background:#E5E8EB;display:block}
.acr .ft u.on{background:var(--tc)}
.acr .ft u.rd{background:#fff;box-shadow:inset 0 0 0 1.6px var(--tc)}
.acbtn{height:32px;padding:0 13px;border-radius:10px;background:#1F2A44;color:#fff;font-size:12.5px;font-weight:700;flex:none}
.acnow{font-size:13px;color:#6B7684;margin:-2px 2px 10px}
.acnow b{color:#191F28;font-size:15px;font-weight:800;margin-left:4px}
.acsteps{margin-bottom:12px}
.acsteps .st{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:16px;background:#F7F8FA;margin-bottom:7px}
.acsteps .st .tx{flex:1;min-width:0}
.acsteps .st small{display:block;font-size:11px;font-weight:700}
.acsteps .st b{display:block;font-size:14.5px;font-weight:700;margin-top:1px}
.acsteps .st:not(.got) b{color:#8B95A1}
.acsteps .st em{font-style:normal;display:flex;align-items:center;gap:2px;font-size:12px;font-weight:700;color:#B0B8C1}
.acsteps .st em .dia{width:13px;height:13px;opacity:.6}
.acwear{font-size:12px;font-weight:700;color:#4E5968;background:#fff;border:1px solid #E5E8EB;padding:6px 11px;border-radius:999px;flex:none}
.acwear.on{background:#1F2A44;border-color:#1F2A44;color:#fff}
.acwear.get{background:#1F2A44;border-color:#1F2A44;color:#fff}
.acpick{margin-bottom:12px;max-height:52vh;overflow:auto}
.acpick .pr{display:flex;align-items:center;gap:8px;padding:11px 12px;border-radius:14px;background:#F7F8FA;margin-bottom:7px}
.acpick .pr small{flex:1;font-size:11.5px;color:#8B95A1;text-align:right}
.acpick .pr .rd{width:18px;height:18px;border-radius:50%;box-shadow:inset 0 0 0 2px #D1D6DB;flex:none}
.acpick .pr.on .rd{box-shadow:inset 0 0 0 5.5px #1F2A44}
.acpick .pr.none{justify-content:space-between}
.acnil{font-size:13.5px;font-weight:600;color:#4E5968;flex:1}
.acempty{display:flex;flex-direction:column;align-items:center;text-align:center;padding:18px 0 22px;gap:6px}
.acempty b{font-size:15px;font-weight:700;margin-top:6px}
.acempty span{font-size:12.5px;color:#8B95A1}
.acpop{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;padding:18px 0 22px;overflow:hidden}
.acpop .rays{position:absolute;top:-30px;left:50%;width:260px;height:200px;margin-left:-130px;background:radial-gradient(closest-side,color-mix(in srgb,var(--tc) 35%,transparent),transparent);pointer-events:none}
.acpop .acm{position:relative;filter:drop-shadow(0 8px 16px color-mix(in srgb,var(--td) 40%,transparent));animation:acpop .5s cubic-bezier(.2,1.6,.4,1) both}
@keyframes acpop{from{transform:scale(.4) rotate(-12deg);opacity:0}to{transform:none;opacity:1}}
.acpop small{position:relative;font-size:12px;font-weight:700;color:var(--td);margin-top:12px}
.acpop b{position:relative;font-size:22px;font-weight:800;letter-spacing:-.6px;margin-top:3px}
.acpop span{position:relative;display:flex;align-items:center;gap:3px;font-size:13px;color:#6B7684;margin-top:8px}
.acpop span .dia{width:15px;height:15px}
.acpop span em{font-style:normal;font-weight:800;color:#3E8FC9}
#acnote{position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:60;transform:translateY(140%);opacity:0;transition:transform .35s cubic-bezier(.2,1.2,.4,1),opacity .25s;pointer-events:none}
#acnote.on{transform:none;opacity:1;pointer-events:auto}
#acnote .in{display:flex;align-items:center;gap:12px;background:#fff;border-radius:20px;padding:12px 12px 12px 14px;box-shadow:0 10px 30px rgba(20,28,48,.22),0 0 0 1.5px color-mix(in srgb,var(--tc) 45%,transparent)}
#acnote .acm{flex:none;animation:acpop .5s cubic-bezier(.2,1.6,.4,1) both}
#acnote .tx{flex:1;min-width:0}
#acnote small{display:block;font-size:11.5px;font-weight:700;color:var(--td)}
#acnote b{display:block;font-size:16px;font-weight:800;letter-spacing:-.4px;color:#191F28;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#acnote span{display:flex;align-items:center;gap:2px;font-size:11.5px;color:#6B7684;margin-top:1px}
#acnote span .dia{width:12px;height:12px}
#acnote button{height:38px;padding:0 16px;border-radius:12px;background:#1F2A44;color:#fff;font-size:14px;font-weight:700;border:0;font-family:inherit;flex:none}
.acchip.first{background:#1F2A44;border-color:#1F2A44;padding-left:7px}
.acchip.first b{color:#F3C969}
.acchip.join{--tc:#E3B13B;--td:#9A7012}
.acchip.join.plain{--tc:#A3AEBD;--td:#5A6478}
.acr .h .accr{flex:none;align-self:center}
.fh{display:flex;align-items:center;gap:3px;font-style:normal;font-size:11px;color:#8B95A1;margin-top:3px}
.fh.me{color:#B8861A;font-weight:700}
.acoff{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:11.5px;color:#6B7684;background:#F7F8FA;border-radius:12px;padding:9px 11px;margin:-4px 0 10px;line-height:1.4}
.acoff b{color:#1F2A44}
.acoff .accr path{fill:#C9A23A;stroke:#C9A23A}
.acjoin{display:flex;align-items:center;gap:12px}
.acjoin .tx{flex:1;min-width:0}
.acjoin .tx b{display:block;font-size:15px;font-weight:700}
.acjoin .tx>span:not(.acchip){display:block;font-size:12px;color:#8B95A1;margin:2px 0 6px}
.acpop.first{background:radial-gradient(120% 90% at 50% 0%,#2C3A5E,#1F2A44 60%);border-radius:22px;margin:4px 0 14px;color:#fff}
.acpop.first .rays{background:radial-gradient(closest-side,rgba(243,201,105,.45),transparent)}
.acpop.first .fm{position:relative}
.acpop.first .cw{position:absolute;left:50%;top:-20px;margin-left:-15px;animation:acpop .6s .15s cubic-bezier(.2,1.6,.4,1) both}
.acpop.first small{color:#F3C969}
.acpop.first b{color:#fff}
.acpop.first b em{font-style:normal;color:#F3C969}
.acpop.first span{color:rgba(255,255,255,.7);display:block;line-height:1.5}
.acpop.join span{display:block;line-height:1.5}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();

render();
