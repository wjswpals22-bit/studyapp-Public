'use strict';
/* =========================================================
   v0.2.6 — 내 기록(통계) · 미션 · 연속 공부 보호권
   - 프로필(오른쪽 위 동그라미)을 누르면 '내 기록' 화면: 일/주/월 통계
   - 미션: 운영자가 정해서 주는 목표. 오늘의 미션(매일 새로) + 도전 미션(혼자 / 친구와)
     지금은 서버가 없어서 미션 목록은 아래 MISSIONS 에 적어 둔 것을 씀.
     서버가 붙으면 MISSIONS 를 서버에서 받아오기만 하면 돼요 (화면 코드는 그대로).
   - 다이아 소비처: 연속 공부 보호권 (공부 못 한 날에도 연속 기록을 지켜 줌)
   이 파일의 이름들은 다른 파일과 겹치지 않게 pg / ms / st / frz 로 시작해요.
   ========================================================= */

// ---------- 운영자가 정하는 미션 ----------
const MISSIONS = {
  daily: [ // 오늘의 미션: 매일 0시에 새로 시작, 따로 시작 버튼 없이 바로 진행
    { id: 'd_30', n: '30분 이상 공부하기', k: 'study', v: 30, dia: 10 },
    { id: 'd_todo3', n: '할 일 3개 완료하기', k: 'done', v: 3, dia: 10 },
    { id: 'd_pomo2', n: '뽀모도로 집중 2번 끝내기', k: 'pomo', v: 2, dia: 15 },
    { id: 'd_goal', n: '오늘 계획한 공부시간 채우기', k: 'goal', v: 1, dia: 20 },
  ],
  alt: [ // 미션 바꾸기권으로 바꿀 때 나오는 미션 (오늘의 미션에 없는 것)
    { id: 'a_60', n: '1시간 이상 공부하기', k: 'study', v: 60, dia: 15 },
    { id: 'a_todo2', n: '할 일 2개 완료하기', k: 'done', v: 2, dia: 10 },
    { id: 'a_pomo1', n: '뽀모도로 집중 1번 끝내기', k: 'pomo', v: 1, dia: 10 },
    { id: 'a_20', n: '20분 이상 공부하기', k: 'study', v: 20, dia: 10 },
  ],
  challenge: [ // 도전 미션: '도전하기'를 누른 날부터 기간 안에 달성. 친구와 같이 하면 둘 다 성공 시 1.5배
    { id: 'c_3x1h', n: '3일 연속 하루 1시간', d: '3일 동안 매일 1시간 이상 공부해요', k: 'each', v: 60, days: 3, dia: 50 },
    { id: 'c_w10', n: '일주일 10시간', d: '7일 안에 공부시간 10시간을 채워요', k: 'total', v: 600, days: 7, dia: 80 },
    { id: 'c_7x30', n: '7일 연속 30분', d: '7일 동안 하루도 빠짐없이 30분 이상', k: 'each', v: 30, days: 7, dia: 100 },
    { id: 'c_am3', n: '아침 공부 3일', d: '5일 중 3일, 오전 9시 전에 30분 이상 공부해요', k: 'morning', v: 30, need: 3, days: 5, dia: 70 },
    { id: 'c_pomo10', n: '뽀모도로 10번', d: '5일 안에 뽀모도로 집중을 10번 끝내요', k: 'pomo', v: 10, days: 5, dia: 60 },
  ],
};
const FRZ = { price: 200, max: 2 }; // 연속 공부 보호권: 다이아 200개, 최대 2개까지 보관
const MS_MAX = 3; // 동시에 진행할 수 있는 도전 미션 수

// ---------- 공통 ----------
const pgBK = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
const pgGEAR = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
const pgNX = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
const pgTGT = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>';
const pgSHD = '<svg viewBox="0 0 24 24"><path d="M12 3.5l7 2.6v5.6c0 4.4-3 7.7-7 8.8-4-1.1-7-4.4-7-8.8V6.1z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/></svg>';
const msD = () => { if (!D.ms) D.ms = { got: {}, ch: [] }; return D.ms; };
const pgDia = n => `<span class="pdia">${DIA}<b class="num">${diaFmt(n)}</b></span>`;
// [a, b) 구간(ms)에 겹치는 공부시간(초). sid: undefined = 전체, 'free' = 할 일 없이 한 공부
function stSec(a, b, sid) {
  let t = 0;
  for (const r of allSessions()) { if (sid !== undefined && (sid === 'free' ? r.sid : r.sid !== sid)) continue; const x = Math.max(r.s, a), y = Math.min(r.e, b); if (y > x) t += y - x; }
  return t / 1000;
}
const stDay = k => kdate(k).getTime();
const pomoN = (a, b) => D.sessions.filter(r => r.p && r.e > a && r.e <= b).length;

// ---------- 페이지 열고 닫기 (R.page: 'me' 내 기록 / 'ms' 미션) ----------
window.openPage = function (p) { R.page = p; if (p === 'me') ST.ref = todayKey(); render(); const sc = screen.querySelector('.scroll'); if (sc) sc.scrollTop = 0; };
window.pageBack = function () { if (!R.page) return false; R.page = null; render(); return true; };
window.renderPage = function () { if (R.page === 'ms') renderMs(); else renderMe(); };
window.tickPage = function () { if (Math.floor(Date.now() / 1000) % 15 === 0) { const sc = screen.querySelector('.scroll'), y = sc ? sc.scrollTop : 0; renderPage(); const s2 = screen.querySelector('.scroll'); if (s2) s2.scrollTop = y; } };

// =========================================================
//  내 기록 (통계)
// =========================================================
const ST = { mode: 'day', ref: null };
function stRange() { // 지금 보는 기간 [시작 Date, 일 수, 제목]
  const r = kdate(ST.ref || todayKey());
  if (ST.mode === 'day') return [r, 1, `${r.getMonth() + 1}월 ${r.getDate()}일 ${WD[r.getDay()]}요일`];
  if (ST.mode === 'week') { const m = addDays(r, -((r.getDay() + 6) % 7)), e = addDays(m, 6); return [m, 7, `${m.getMonth() + 1}월 ${m.getDate()}일 ~ ${e.getMonth() !== m.getMonth() ? e.getMonth() + 1 + '월 ' : ''}${e.getDate()}일`]; }
  const f = new Date(r.getFullYear(), r.getMonth(), 1); return [f, new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate(), `${f.getFullYear()}년 ${f.getMonth() + 1}월`];
}
function stShift(n) {
  const r = kdate(ST.ref || todayKey());
  const x = ST.mode === 'day' ? addDays(r, n) : ST.mode === 'week' ? addDays(r, 7 * n) : new Date(r.getFullYear(), r.getMonth() + n, 1);
  if (dkey(x) > todayKey() && n > 0) return; ST.ref = dkey(x); renderMe();
}
function renderMe() {
  const [s0, nd, label] = stRange(), a = s0.getTime(), b = addDays(s0, nd).getTime(), tk = todayKey();
  const total = stSec(a, b);
  const pa = ST.mode === 'month' ? new Date(s0.getFullYear(), s0.getMonth() - 1, 1).getTime() : addDays(s0, -nd).getTime();
  const prev = stSec(pa, a), diff = Math.round((total - prev) / 60);
  const keys = Array.from({ length: nd }, (_, i) => dkey(addDays(s0, i)));
  const pastKeys = keys.filter(k => k <= tk), days = Math.max(1, pastKeys.length);
  // 막대: 일 = 시간대 24칸, 주/월 = 날짜
  let bars;
  if (ST.mode === 'day') bars = Array.from({ length: 24 }, (_, h) => ({ v: stSec(a + h * 3600e3, a + (h + 1) * 3600e3) / 60, l: h % 6 === 0 ? String(h) : '', cur: keys[0] === tk && new Date().getHours() === h }));
  else bars = keys.map((k, i) => { const d = kdate(k); return { v: k <= tk ? stSec(stDay(k), stDay(k) + 864e5) / 60 : 0, l: ST.mode === 'week' ? WD[d.getDay()] : (d.getDate() === 1 || d.getDate() % 5 === 0 ? String(d.getDate()) : ''), cur: k === tk, fut: k > tk }; });
  const mx = Math.max(60, ...bars.map(x => x.v)), unit = ST.mode === 'day' ? 60 : mx > 300 ? 120 : 60;
  const top = Math.ceil(mx / unit) * unit;
  // 테마별
  const sids = [...new Set(allSessions().filter(r => r.e > a && r.s < b).map(r => r.sid || 'free'))];
  const bySub = sids.map(id => ({ s: id === 'free' ? { name: '자유 공부', c: '#B5BEC9' } : (sub(id) || { name: '삭제한 테마', c: '#D1D6DB' }), sec: stSec(a, b, id === 'free' ? 'free' : id) })).filter(x => x.sec >= 1).sort((x, y) => y.sec - x.sec);
  // 할 일 · 목표
  let tAll = 0, tDone = 0, gDays = 0, gHit = 0, best = null;
  for (const k of keys) { const L = dayTodos(k); tAll += L.length; tDone += L.filter(x => x.t.done).length; const g = goalMin(k); if (g && k <= tk) { gDays++; if (studiedSec(k) / 60 >= g) gHit++; } if (k <= tk) { const v = studiedSec(k); if (!best || v > best.v) best = { k, v }; } }
  // 시간대 (주/월): 어느 시간에 가장 많이 했는지
  let hours = null, peak = -1;
  if (ST.mode !== 'day') { hours = Array(24).fill(0); for (const k of pastKeys) { const d0 = stDay(k); for (let h = 0; h < 24; h++) hours[h] += stSec(d0 + h * 3600e3, d0 + (h + 1) * 3600e3); } const hm = Math.max(...hours); peak = hm > 0 ? hours.indexOf(hm) : -1; hours = hours.map(v => hm ? v / hm : 0); }
  const hName = h => h === 0 ? '밤 12시' : h < 12 ? `오전 ${h}시` : h === 12 ? '낮 12시' : h < 18 ? `오후 ${h - 12}시` : `밤 ${h - 12}시`;
  const pn = { day: '어제', week: '지난주', month: '지난달' }[ST.mode];
  const isNow = ST.mode === 'day' ? keys[0] === tk : keys.includes(tk);
  const nm = (D.me && D.me.name) || '';
  const allSec = allSessions().reduce((x, r) => x + Math.max(0, r.e - r.s), 0) / 1000;
  screen.innerHTML = `<div class="scroll pg"><div class="wrap">
    <div class="head pgh"><button class="bk tap" data-pg="back">${pgBK}</button><span class="tt">내 기록</span><button class="bk tap" data-pg="set">${pgGEAR}</button></div>
    <div class="pcard pme"><div class="av big">${AV}</div><div class="tx"><b>${nm ? esc(nm) : '<span class="tap" data-pg="nick">닉네임을 정해보세요 ›</span>'}</b><span>누적 ${kdur(allSec / 60)} · 연속 ${streak()}일</span></div>${pgDia(D.dia)}</div>
    <div class="pseg3">${[['day', '일'], ['week', '주'], ['month', '월']].map(([k, n]) => `<span class="tap${ST.mode === k ? ' on' : ''}" data-st="${k}">${n}</span>`).join('')}</div>
    <div class="pnav"><span class="tap" data-sn="-1">${pgBK}</span><b>${label}</b><span class="tap${isNow ? ' off' : ''}" data-sn="1">${pgNX}</span></div>
    <div class="pcard psum">
      <small>${ST.mode === 'day' ? '이날' : ST.mode === 'week' ? '이번 주' : '이번 달'} 공부시간</small>
      <div class="big num">${kdur(total / 60)}</div>
      <div class="cmp">${!total && !prev ? `${pn}도 기록이 없어요` : `${pn}보다 <b class="${diff >= 0 ? 'up' : 'dn'}">${diff >= 0 ? '+' : '-'}${kdur(Math.abs(diff))}</b>`}</div>
      <div class="chart${ST.mode === 'month' ? ' m' : ''}"><div class="gl"><i></i><i></i></div><div class="gy"><span>${kdur(top)}</span><span>${kdur(top / 2)}</span></div>
        <div class="bars">${bars.map(x => `<div class="bc${x.cur ? ' cur' : ''}${x.fut ? ' fut' : ''}"><i style="height:${x.v ? Math.max(3, x.v / top * 100) : 0}%"></i><em>${x.l}</em></div>`).join('')}</div></div>
      <div class="pst">${ST.mode === 'day'
        ? `<div><small>목표 달성</small><b class="num">${goalMin(keys[0]) ? Math.min(100, Math.round(total / 60 / goalMin(keys[0]) * 100)) + '%' : '-'}</b></div><div><small>할 일 완료</small><b class="num">${tAll ? `${tDone}/${tAll}` : '-'}</b></div><div><small>뽀모도로</small><b class="num">${pomoN(a, b)}번</b></div>`
        : `<div><small>하루 평균</small><b class="num">${kdur(total / 60 / days)}</b></div><div><small>목표 달성한 날</small><b class="num">${gDays ? `${gHit}/${gDays}일` : '-'}</b></div><div><small>가장 많이 한 날</small><b class="num">${best && best.v >= 60 ? `${kdate(best.k).getMonth() + 1}/${kdate(best.k).getDate()}` : '-'}</b></div>`}</div>
    </div>
    <div class="sec"><b>테마별</b></div>
    <div class="pcard psub">${bySub.length ? bySub.map(x => `<div class="sr"><div class="t"><span><i class="dot" style="background:${x.s.c}"></i>${esc(x.s.name)}</span><b class="num">${kdur(x.sec / 60)}<em>${Math.round(x.sec / Math.max(1, total) * 100)}%</em></b></div><div class="bar"><i style="width:${x.sec / Math.max(1, bySub[0].sec) * 100}%;background:${x.s.c}"></i></div></div>`).join('') : '<div class="none">이 기간에는 공부 기록이 없어요</div>'}</div>
    ${hours ? `<div class="sec"><b>시간대별</b><span>${peak >= 0 ? `${hName(peak)}에 가장 많이 했어요` : ''}</span></div>
    <div class="pcard phr"><div class="hrow">${hours.map((v, h) => `<i style="opacity:${v ? .12 + v * .88 : 1}"${v ? '' : ' class="z"'}></i>`).join('')}</div><div class="hl"><span>0시</span><span>6시</span><span>12시</span><span>18시</span><span>24시</span></div></div>` : ''}
    <div class="pcard prow tap" data-pg="ms"><i class="ic">${pgTGT}</i><div class="tx"><b>미션</b><span>미션을 깨고 다이아를 받아요</span></div>${pgNX}</div>
    <div style="height:24px"></div>
  </div></div>`;
}

// =========================================================
//  미션
// =========================================================
function msDaily(m) { // 오늘의 미션 진행 [지금, 목표]
  const tk = todayKey(), a = stDay(tk);
  if (m.k === 'study') return [Math.floor(studiedSec(tk) / 60), m.v];
  if (m.k === 'done') return [dayTodos(tk).filter(x => x.t.done).length, m.v];
  if (m.k === 'pomo') return [pomoN(a, a + 864e5), m.v];
  if (m.k === 'goal') { const g = goalMin(tk); return g ? [Math.min(g, Math.floor(studiedSec(tk) / 60)), g] : [0, 0]; }
  return [0, 1];
}
// 오늘의 미션 목록 (미션 바꾸기권으로 바꾼 게 있으면 반영)
function msToday() {
  const sw = msD().sw; if (!sw || sw.d !== todayKey()) return MISSIONS.daily;
  const to = MISSIONS.alt.find(x => x.id === sw.to);
  return MISSIONS.daily.map(m => m.id === sw.from && to ? to : m);
}
window.msToday = msToday;
const msGotKey = m => m.id + '|' + todayKey();
function msDailyState(m) { const [v, g] = msDaily(m); return { v, g, done: g > 0 && v >= g, got: !!msD().got[msGotKey(m)] }; }
const msDef = id => MISSIONS.challenge.find(m => m.id === id);
// 도전 미션 판정 → {p 0~1, txt, done, fail, left(남은 일 수)}
function msEval(c) {
  const m = msDef(c.m); if (!m) return { p: 0, txt: '', fail: true };
  const tk = todayKey(), s = kdate(c.s), keys = Array.from({ length: m.days + (c.ext || 0) }, (_, i) => dkey(addDays(s, i)));
  const end = keys[keys.length - 1], over = tk > end, left = over ? 0 : keys.filter(k => k >= tk).length;
  const dmin = k => studiedSec(k) / 60;
  let p = 0, txt = '', done = false, fail = false;
  if (m.k === 'each') {
    let ok = 0; for (const k of keys) { if (k > tk) break; if (dmin(k) >= m.v) ok++; else if (k < tk) { fail = true; break; } }
    done = ok >= m.days; p = ok / m.days; txt = `${ok}/${m.days}일`;
  } else if (m.k === 'total') {
    const v = keys.reduce((x, k) => x + (k <= tk ? dmin(k) : 0), 0); done = v >= m.v; p = Math.min(1, v / m.v); txt = `${kdur(Math.min(v, m.v))} / ${kdur(m.v)}`;
  } else if (m.k === 'morning') {
    const ok = keys.filter(k => k <= tk && stSec(stDay(k), stDay(k) + 9 * 3600e3) / 60 >= m.v).length; done = ok >= m.need; p = Math.min(1, ok / m.need); txt = `${ok}/${m.need}일`;
  } else if (m.k === 'pomo') {
    const v = pomoN(stDay(keys[0]), stDay(end) + 864e5); done = v >= m.v; p = Math.min(1, v / m.v); txt = `${Math.min(v, m.v)}/${m.v}번`;
  }
  if (!done && over) fail = true;
  return { p, txt, done, fail: fail && !done, left };
}
// 친구 진행 (서버 연결 전이라 예시: 도전마다 정해진 속도로 진행)
function msFriend(c) {
  const m = msDef(c.m); if (!m || !c.f) return null;
  const sd = [...c.id].reduce((x, ch) => x * 31 + ch.charCodeAt(0) | 0, 7), r = .55 + (Math.abs(sd) % 80) / 100; // 0.55 ~ 1.34
  const el = Math.min(1, (Date.now() - stDay(c.s)) / (m.days * 864e5));
  const p = Math.min(1, el * r * 1.15);
  return { p, done: p >= 1 };
}
// 도전 하루 연장권: 기간이 끝나서 실패한 도전(매일 하는 도전 제외)을, 끝난 다음 날까지만 하루 늘릴 수 있어요
function msCanExt(c) {
  const m = msDef(c.m); if (!m || m.k === 'each' || c.ext || !(D.extTk > 0)) return false;
  const end = dkey(addDays(kdate(c.s), m.days - 1));
  return todayKey() === dkey(addDays(kdate(end), 1));
}
window.msCanExt = msCanExt;
const msReward = (c, m) => c.mode === 'friend' && (msFriend(c) || {}).done ? Math.round(m.dia * 1.5) : m.dia;
const msActive = () => msD().ch.filter(c => c.st === 'on');
function msClaimable() {
  let n = 0, dia = 0;
  for (const m of msToday()) { const s = msDailyState(m); if (s.done && !s.got) { n++; dia += m.dia; } }
  for (const c of msActive()) { const e = msEval(c); if (e.done) { n++; dia += msReward(c, msDef(c.m)); } }
  return { n, dia };
}
window.homeMission = function () {
  const ds = msToday().map(msDailyState), done = ds.filter(s => s.done).length, cl = msClaimable(), act = msActive().length;
  return `<div class="hc hms tap" data-pg="ms"><i class="ic">${pgTGT}</i><div class="tx"><b>미션${cl.n ? '<u></u>' : ''}</b><span>오늘의 미션 ${done}/${ds.length}${act ? ` · 도전 ${act}개 진행 중` : ''}</span></div>${cl.n ? `<em class="get">${DIA}+${cl.dia} 받기</em>` : `<svg class="nx" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>`}</div>`;
};
const MSV = { tab: 'solo' };
function renderMs() {
  const act = msD().ch.filter(c => c.st === 'on' && (MSV.tab === 'friend' ? c.mode === 'friend' : c.mode !== 'friend'));
  const fails = act.filter(c => msEval(c).fail);
  const busy = new Set(msActive().map(c => c.m));
  screen.innerHTML = `<div class="scroll pg"><div class="wrap">
    <div class="head pgh"><button class="bk tap" data-pg="back">${pgBK}</button><span class="tt">미션</span>${pgDia(D.dia)}</div>
    <div class="sec"><b>오늘의 미션</b><span>매일 0시에 새로 시작해요</span></div>
    <div class="pcard mlist">${msToday().map(m => { const s = msDailyState(m);
      return `<div class="mr${s.got ? ' got' : ''}"><div class="tx"><b>${m.n}</b><div class="bar"><i style="width:${s.g ? Math.min(100, s.v / s.g * 100) : 0}%"></i></div><span class="num">${m.k === 'goal' ? (s.g ? `${kdur(s.v)} / ${kdur(s.g)}` : '오늘 계획한 시간이 없어요') : m.k === 'study' ? `${kdur(Math.min(s.v, s.g))} / ${kdur(s.g)}` : `${Math.min(s.v, s.g)} / ${s.g}`}</span></div>
        ${s.got ? '<em class="ok">받음</em>' : s.done ? `<button class="tap mget" data-md="${m.id}">${DIA}+${m.dia}</button>` : (D.swTk > 0 && !(msD().sw && msD().sw.d === todayKey()) ? `<button class="tap ghost mswp" data-swap="${m.id}">바꾸기</button>` : '') + `<em class="rw">${DIA}${m.dia}</em>`}</div>`; }).join('')}</div>
    ${D.swTk > 0 ? `<div class="mnote">미션 바꾸기권 ${D.swTk}개 · 오늘 하루 1번, 아직 못 한 미션을 다른 미션으로 바꿀 수 있어요</div>` : ''}
    <div class="sec"><b>도전 미션</b><span>운영자가 준비한 도전이에요</span></div>
    <div class="pseg3 two">${[['solo', '혼자 도전'], ['friend', '친구와 도전']].map(([k, n]) => `<span class="tap${MSV.tab === k ? ' on' : ''}" data-mt="${k}">${n}</span>`).join('')}</div>
    ${MSV.tab === 'friend' ? '<div class="mnote">친구와 같이 도전하면 둘 다 성공했을 때 다이아를 1.5배 받아요. 친구 진행 상황은 서버 연결 전이라 예시예요.</div>' : ''}
    ${act.length ? `<div class="pcard mlist">${act.map(c => { const m = msDef(c.m), e = msEval(c), f = c.mode === 'friend' ? msFriend(c) : null;
      return `<div class="mc${e.fail ? ' fail' : ''}"><div class="mh"><b>${m.n}</b><span>${e.fail ? '실패했어요' : e.done ? '성공!' : `${e.left}일 남음`}</span></div>
        <div class="mp"><small>나</small><div class="bar"><i style="width:${e.p * 100}%"></i></div><em class="num">${e.txt}</em></div>
        ${f ? `<div class="mp fr"><small>${esc(c.f.name.slice(0, 5))}</small><div class="bar"><i style="width:${f.p * 100}%;background:${c.f.color}"></i></div><em class="num">${f.done ? '성공' : Math.round(f.p * 100) + '%'}</em></div>` : ''}
        <div class="ma">${e.fail ? `<button class="tap ghost" data-mx="${c.id}">지우기</button>${msCanExt(c) ? `<button class="tap" data-ext="${c.id}">연장권 쓰기 (+1일)</button>` : ''}<button class="tap" data-mr="${c.id}">다시 도전</button>` : e.done ? `<button class="tap" data-mcl="${c.id}">${DIA}+${msReward(c, m)} 받기</button>` : `<span class="rw">성공하면 ${DIA}${c.mode === 'friend' ? `${m.dia}~${Math.round(m.dia * 1.5)}` : m.dia}</span><button class="tap ghost" data-mx="${c.id}">그만두기</button>`}</div></div>`; }).join('')}</div>` : ''}
    <div class="pcard mlist">${MISSIONS.challenge.map(m => `<div class="mr"><div class="tx"><b>${m.n}</b><span>${m.d}</span></div><div class="mrt"><em class="rw">${DIA}${MSV.tab === 'friend' ? Math.round(m.dia * 1.5) : m.dia}</em>${busy.has(m.id) ? '<em class="ok">진행 중</em>' : `<button class="tap mgo" data-ms="${m.id}">도전하기</button>`}</div></div>`).join('')}</div>
    <div class="mnote">도전 미션은 동시에 ${MS_MAX}개까지 할 수 있어요. 도전한 날의 공부도 함께 세요.</div>
    <div style="height:24px"></div>
  </div></div>`;
}
function msStart(mid, f) {
  if (msActive().length >= MS_MAX) return toast(`도전 미션은 동시에 ${MS_MAX}개까지 할 수 있어요`);
  msD().ch = msD().ch.filter(c => c.st === 'on' || Date.now() - (c.at || 0) < 30 * 864e5).slice(-30);
  msD().ch.push({ id: uid(), m: mid, mode: f ? 'friend' : 'solo', f: f || null, s: todayKey(), st: 'on', at: Date.now() });
  save('도전 시작'); renderMs(); toast(f ? `${f.name}님과 도전을 시작했어요` : '도전을 시작했어요');
}
function msPickFriend(mid) {
  Live.friends().then(fs => {
    const w = openSheet(`${title('같이 도전할 친구')}<div class="ss">둘 다 성공하면 다이아를 1.5배 받아요</div>
      <div class="mfr">${fs.map(f => `<div class="srow tap" data-fid="${f.id}"><i class="cav" style="background:${f.color};width:30px;height:30px;font-size:13px">${esc(f.name.slice(0, 1))}</i><b>${esc(f.name)}</b><span>${f.st === 'on' ? '공부 중' : f.st === 'rest' ? '쉬는 중' : '오프라인'}</span></div>`).join('')}</div>`);
    w.querySelectorAll('[data-fid]').forEach(el => el.onclick = () => { const f = fs.find(x => x.id === el.dataset.fid); closeSheet(); msStart(mid, { id: f.id, name: f.name, color: f.color }); });
  });
}
function msGive(n, why) { D.dia += n; save(why); }

// =========================================================
//  연속 공부 보호권 (다이아 소비처)
// =========================================================
window.useFreeze = function () { // 공부를 못 한 지난날(어제부터 거꾸로)에 보호권을 자동으로 써서 연속 기록을 이어 줌
  if (!(D.frz > 0)) return;
  let d = addDays(new Date(), -1); const miss = [];
  while (miss.length <= D.frz && studiedSec(dkey(d)) < 60 && !frzDay(dkey(d))) { miss.push(dkey(d)); d = addDays(d, -1); }
  if (!miss.length || miss.length > D.frz) return; // 지킬 수 없을 만큼 비었거나 빈 날이 없음
  if (studiedSec(dkey(d)) < 60 && !frzDay(dkey(d))) return; // 그 앞에도 연속 기록이 없으면 지킬 게 없음
  D.frz -= miss.length; D.frzDays = (D.frzDays || []).concat(miss).slice(-60); save('보호권 사용');
  setTimeout(() => toast(`보호권 ${miss.length}개로 연속 공부 ${streak()}일을 지켰어요`), 600);
};
window.shopItems = function () {
  const n = D.frz || 0;
  return `<div class="sec"><b>아이템</b><span>다이아로 살 수 있어요</span></div>
    <div class="pcard sitem"><i class="ic">${pgSHD}</i><div class="tx"><b>연속 공부 보호권</b><span>공부를 못 한 날에도 연속 기록이 끊기지 않아요. 다음 날 앱을 열면 자동으로 써요</span><small>보유 ${n}/${FRZ.max}개</small></div>
      ${n >= FRZ.max ? '<em class="full">최대 보유</em>' : `<button class="tap buy" data-frz="1">${DIA}${FRZ.price}</button>`}</div>`;
};

// ---------- 터치 ----------
screen.addEventListener('click', e => {
  const t = e.target.closest('[data-swap],[data-ext],[data-pg],[data-st],[data-sn],[data-mt],[data-md],[data-ms],[data-mcl],[data-mx],[data-mr],[data-frz]'); if (!t) return;
  const ds = t.dataset;
  if (ds.swap) {
    if (!(D.swTk > 0) || (msD().sw && msD().sw.d === todayKey())) return;
    const used = new Set(msToday().map(m => m.id)), pool = MISSIONS.alt.filter(m => !used.has(m.id)), to = pool[Math.floor(Math.random() * pool.length)];
    if (!to) return;
    askConfirm('이 미션을 바꾸시겠습니까?', `미션 바꾸기권 1개를 써요 (남은 ${D.swTk}개)`, () => { D.swTk--; msD().sw = { d: todayKey(), from: ds.swap, to: to.id }; save('미션 바꾸기권 사용'); renderKeep(); toast(`'${to.n}'(으)로 바꿨어요`); });
    return;
  }
  if (ds.ext) {
    const c = msD().ch.find(x => x.id === ds.ext); if (!c || !msCanExt(c)) return;
    askConfirm('도전을 하루 연장하시겠습니까?', `도전 하루 연장권 1개를 써요 (남은 ${D.extTk}개)`, () => { D.extTk--; c.ext = 1; save('도전 연장권 사용'); renderKeep(); toast('하루 더 도전할 수 있어요'); });
    return;
  }
  if (ds.pg) {
    if (ds.pg === 'back') pageBack();
    else if (ds.pg === 'set') sheetProfile();
    else if (ds.pg === 'nick') sheetNick(() => renderPage());
    else if (ds.pg === 'ms') { R.page = 'ms'; render(); const sc = screen.querySelector('.scroll'); if (sc) sc.scrollTop = 0; }
  } else if (ds.st) { ST.mode = ds.st; renderMe(); }
  else if (ds.sn) stShift(+ds.sn);
  else if (ds.mt) { MSV.tab = ds.mt; renderMs(); }
  else if (ds.md) { const m = msToday().find(x => x.id === ds.md), s = m && msDailyState(m); if (!s || !s.done || s.got) return; msD().got[msGotKey(m)] = 1; msGive(m.dia, '미션 보상 · ' + m.n); renderKeep(); toast(`다이아 ${m.dia}개를 받았어요`); }
  else if (ds.ms) { if (MSV.tab === 'friend') msPickFriend(ds.ms); else msStart(ds.ms, null); }
  else if (ds.mcl) { const c = msD().ch.find(x => x.id === ds.mcl), m = c && msDef(c.m); if (!c || !msEval(c).done) return; const n = msReward(c, m); c.st = 'claimed'; msGive(n, '도전 보상 · ' + m.n); renderKeep(); toast(`도전 성공! 다이아 ${n}개를 받았어요`); }
  else if (ds.mx) { const c = msD().ch.find(x => x.id === ds.mx); if (!c) return; const go = () => { c.st = 'gone'; save(); renderKeep(); }; if (msEval(c).fail) go(); else askConfirm('이 도전을 그만두시겠습니까?', '지금까지 진행한 기록은 사라져요', go); }
  else if (ds.mr) { const c = msD().ch.find(x => x.id === ds.mr); if (!c) return; c.st = 'gone'; msStart(c.m, c.mode === 'friend' ? c.f : null); }
  else if (ds.frz) {
    if (Date.now() < tapGuard) return;
    if ((D.frz || 0) >= FRZ.max) return;
    if (D.dia < FRZ.price) return toast(`다이아가 ${diaFmt(FRZ.price - D.dia)}개 부족해요`);
    askConfirm('연속 공부 보호권을 구매하시겠습니까?', `다이아 ${FRZ.price}개를 사용해요`, () => { D.dia -= FRZ.price; D.frz = (D.frz || 0) + 1; save('보호권 구매'); renderKeep(); toast('보호권을 샀어요'); });
  }
});

useFreeze();

render(); // 미션 줄·상점 아이템이 처음 화면에도 보이게 (이 파일이 app.js 다음에 불려서)
