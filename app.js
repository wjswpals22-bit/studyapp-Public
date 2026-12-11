'use strict';
document.head.insertAdjacentHTML('beforeend', `<style>${orbCss()}</style>`);
/* =========================================================
   채움 — 홈 / 플래너 / 스터디룸 / 상점 / 커뮤니티
   모든 데이터는 기기 안(localStorage)에 저장됨
   ========================================================= */

// ---------- 저장소 ----------
const KEY = 'studyapp.v1';
const PALETTE = [
  ['#F4A99A', '#FDEDEA'], ['#9DB9EE', '#EBF1FC'], ['#93CFA8', '#E8F5EC'], ['#F2C878', '#FCF3E1'],
  ['#B9A6E8', '#F1EDFB'], ['#8ECFD0', '#E6F5F5'], ['#F0A8C8', '#FCEBF3'], ['#B5BEC9', '#EEF1F4']
];
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function defaults() {
  const subs = [['국어', 0, 120], ['수학', 1, 180], ['영어', 2, 90], ['한국사', 3, 60]]
    .map(([name, p, goal]) => ({ id: uid() + p, name, c: PALETTE[p][0], l: PALETTE[p][1], goal }));
  return { subjects: subs, sessions: [], running: null, lastSid: null, plans: {}, vows: {}, vowHome: true, ddays: [], ddSel: null };
}
let D;
try { D = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { D = null; }
// 앱(APK)에서는 기록을 앱 파일에도 백업 → 둘 중 더 나중에 저장된 쪽을 씀 (업데이트 직후 마지막 변경이 사라지던 문제)
try {
  const nb = window.Android && Android.restore ? Android.restore() : '';
  const B = nb ? JSON.parse(nb) : null;
  if (B && (!D || (B._ts || 0) > (D._ts || 0))) { D = B; window._src = '앱 백업'; } else if (D) window._src = '기본 저장소';
} catch (e) { }
if (!D) { D = defaults(); window._src = '처음 시작'; }
if (D.roomTheme === 'train') D.roomTheme = 'lofi'; // 기차 테마 삭제 (v0.1.24) → 기록은 그대로, 테마만 로파이로
// 다이아·구매·적용 테마가 바뀔 때마다 기록 (원인 추적용, 내 정보의 앱 버전 줄을 누르면 보임)
const APPV = '0.2.22';
let _snap = null;
const snapOf = () => ({ dia: D.dia, th: D.roomTheme || 'lofi', own: (D.owned || []).join(',') });
function logChange(why) {
  const n = snapOf(), o = _snap; _snap = n;
  if (!o || (o.dia === n.dia && o.th === n.th && o.own === n.own)) return;
  D._log = (D._log || []).slice(-39);
  D._log.push({ t: Date.now(), v: APPV, why, dia: [o.dia, n.dia], th: [o.th, n.th], own: o.own === n.own ? undefined : n.own });
}
function save(why) {
  if (typeof D.dia === 'number') logChange(why || '');
  D._ts = Date.now(); const js = JSON.stringify(D);
  try { localStorage.setItem(KEY, js); } catch (e) { }
  try { if (window.Android && Android.backup) Android.backup(js); } catch (e) { }
}
save();

// ---------- 날짜/시간 도우미 ----------
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const kdate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const todayKey = () => dkey(new Date());
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function hms(sec) { sec = Math.max(0, Math.floor(sec)); return `${Math.floor(sec / 3600)}:${pad(Math.floor(sec % 3600 / 60))}:${pad(sec % 60)}`; }
function hm(sec) { sec = Math.max(0, Math.floor(sec)); return `${Math.floor(sec / 3600)}:${pad(Math.floor(sec % 3600 / 60))}`; }
function kdur(min) { // 1시간 30분
  min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60;
  if (!h) return `${m}분`; if (!m) return `${h}시간`; return `${h}시간 ${m}분`;
}
const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const fromMin = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
function ddayText(dateKey, baseKey) {
  const diff = Math.round((kdate(dateKey) - kdate(baseKey)) / 864e5);
  return diff > 0 ? `D-${diff}` : diff === 0 ? 'D-DAY' : `D+${-diff}`;
}
function selDday() { return D.ddays.find(x => x.id === D.ddSel) || null; }

// ---------- 데이터 정리 (이전 버전 기록 옮기기) ----------
// plans[날짜] = [{ sid, todos: [{ id, t, done, kind: 'time'|'check', st, en }] }]
(function migrate() {
  for (const k in D.plans) {
    for (const p of D.plans[k]) {
      for (const t of p.todos) { if (!t.id) t.id = uid(); if (!t.kind) t.kind = 'check'; }
      delete p.st; delete p.en;
    }
    D.plans[k] = D.plans[k].filter(p => p.todos.length);
  }
  save();
})();

// ---------- 공부 기록 계산 ----------
const sub = id => D.subjects.find(s => s.id === id);
const subs = () => D.subjects.filter(s => !s.hidden); // 삭제한 테마는 숨김(지난 기록은 남김)
function removeSub(id) { // 테마 삭제: 오늘부터의 할 일만 지우고, 지난 날짜 기록은 그대로 둠
  const s = sub(id); if (!s) return;
  if (D.running && D.running.sid === id) stopTimer(true);
  s.hidden = true; const tk = todayKey();
  for (const k in D.plans) if (k >= tk) D.plans[k] = D.plans[k].filter(p => p.sid !== id);
  save();
}
function allSessions() { const a = D.sessions.slice(); if (D.running) a.push({ sid: D.running.sid, tid: D.running.tid, s: D.running.start, e: Date.now() }); return a; }
function studiedSec(dayKey, sid, upto) { // 해당 날짜(0~24시)에 겹치는 공부시간(초). upto: 그날 0시부터 몇 ms까지만 셀지
  const a = kdate(dayKey).getTime(), b = a + (upto != null ? Math.min(upto, 864e5) : 864e5); let t = 0;
  for (const r of allSessions()) { if (sid && r.sid !== sid) continue; const x = Math.max(r.s, a), y = Math.min(r.e, b); if (y > x) t += y - x; }
  return t / 1000;
}
function todoSec(tid) { let t = 0; for (const r of allSessions()) if (r.tid === tid) t += r.e - r.s; return t / 1000; }
const durMin = t => { if (t.kind !== 'time' || !t.st || !t.en) return 0; let d = toMin(t.en) - toMin(t.st); if (d <= 0) d += 1440; return d; }; // 23:00~01:00 처럼 자정을 넘어도 계산
function dayTodos(k) { // [{p, s, t}] 시간 순(시간 할 일 먼저), 체크 할 일은 뒤
  const out = [];
  for (const p of D.plans[k] || []) { const s = sub(p.sid); if (!s) continue; for (const t of p.todos) out.push({ p, s, t }); }
  return out.sort((a, b) => (a.t.kind === 'time' ? toMin(a.t.st) : 2000) - (b.t.kind === 'time' ? toMin(b.t.st) : 2000));
}
function findTodo(tid) { for (const k in D.plans) for (const p of D.plans[k]) for (const t of p.todos) if (t.id === tid) return { k, p, t, s: sub(p.sid) }; return null; }
function goalMin(k) { return dayTodos(k).reduce((a, x) => a + durMin(x.t), 0); }
function planRange(p) { const T = p.todos.filter(t => t.kind === 'time'); if (!T.length) return ''; return `${fromMin(Math.min(...T.map(t => toMin(t.st))))}~${fromMin(Math.max(...T.map(t => toMin(t.en))))}`; }
const frzDay = k => (D.frzDays || []).includes(k); // 연속 공부 보호권을 쓴 날 (공부 안 했어도 연속이 안 끊김)
function streak() {
  let d = new Date(); if (studiedSec(dkey(d)) < 60) d = addDays(d, -1);
  let n = 0, g = 0; while (g++ < 3650) { const k = dkey(d), ok = studiedSec(k) >= 60; if (!ok && !frzDay(k)) break; if (ok) n++; d = addDays(d, -1); }
  return n;
}
function weekSec() { const t = new Date(); const mon = addDays(t, -((t.getDay() + 6) % 7)); let s = 0; for (let i = 0; i < 7; i++) s += studiedSec(dkey(addDays(mon, i))); return s; }

// ---------- 타이머 ----------
function startTimer(sid, tid) {
  tid = tid || null;
  if (D.running && D.running.sid === sid && D.running.tid === tid) return;
  if (D.running) stopTimer(true);
  D.running = { sid, tid, start: Date.now() }; D.lastSid = sid; D.lastTid = tid;
  if (isPomo()) { // 뽀모도로: 집중 시간이 끝나면 자동으로 멈추고 휴식
    if (D.pomoD !== todayKey()) { D.pomoN = 0; D.pomoD = todayKey(); }
    D.pbrk = null; D.running.pomo = { end: D.running.start + pcfg().f * 60000, i: (D.pomoN || 0) + 1 };
  }
  save(); native('keepScreenOn', true);
  native('studyStart', runLabelOf(D.running));
  if (D.running.pomo) { // 앱이 안 보여도 집중 끝·휴식 끝을 휴대폰이 진동으로 알려 주게
    const c = pcfg(), p = D.running.pomo, lng = p.i >= c.n;
    native('pomoPlan', String(p.end), String(p.end + (lng ? c.l : c.b) * 60000), lng ? '1' : '0');
    native('askNotify');
  }
}
// ---------- 뽀모도로 (집중 → 휴식 반복, 휴식 시간은 공부시간에 안 들어감) ----------
const isPomo = () => D.tmode === 'pomo';
const pcfg = () => Object.assign({ f: 25, b: 5, l: 15, n: 4, auto: true }, D.pomoCfg || {});
const mmss = sec => { sec = Math.max(0, Math.ceil(sec)); return `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`; };
function pomoTick() { // 집중/휴식이 끝났는지 시각 기준으로 확인 (앱이 잠시 멈춰 있었어도 정확히 맞춤)
  const c = pcfg(), now = Date.now(), app = !!(window.Android && window.Android.breakStart);
  if (D.running && D.running.pomo && now >= D.running.pomo.end) {
    const r = D.running, i = r.pomo.i, long = i >= c.n;
    stopTimer(true, r.pomo.end);
    D.pomoN = long ? 0 : i;
    D.pbrk = { end: r.pomo.end + (long ? c.l : c.b) * 60000, long, i, sid: r.sid, tid: r.tid };
    save(); native('breakStart', String(D.pbrk.end), long ? '1' : '0'); // 휴식 타이머는 휴대폰에서도 따로 돌아감
    if (!app || now - r.pomo.end < 5000) pomoAlert(); // 앱 밖에 있었으면 휴대폰이 이미 진동으로 알림
    toast(long ? `집중 ${i}번 완료! 긴 휴식 ${c.l}분` : `집중 끝! 휴식 ${c.b}분`);
    return true;
  }
  if (D.pbrk && now >= D.pbrk.end) { // 휴식 끝: 다음 집중은 ▶를 눌러야 시작
    const b = D.pbrk; D.pbrk = null; save(); native('breakStop');
    toast('휴식 끝! ▶를 눌러 다음 집중을 시작하세요');
    if (!app || now - b.end < 5000) pomoAlert('break');
    return true;
  }
  return false;
}
let _actx = null;
function pomoAlert(kind) { // 세게 여러 번 진동 + 알림음 (앱은 휴대폰 진동을 직접 씀)
  if (window.Android && window.Android.buzz) native('buzz', kind || 'focus');
  else try { navigator.vibrate && navigator.vibrate(kind === 'break' ? [700, 250, 700, 250, 700, 250, 700, 250, 700, 250, 1000] : [500, 250, 500, 250, 500]); } catch (e) { }
  try {
    _actx = _actx || new (window.AudioContext || window.webkitAudioContext)();
    [0, .22].forEach((d, k) => { const o = _actx.createOscillator(), g = _actx.createGain(), t = _actx.currentTime + d; o.frequency.value = k ? 1046 : 784; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .35); o.connect(g).connect(_actx.destination); o.start(t); o.stop(t + .4); });
  } catch (e) { }
}
function sheetPomo() { // 뽀모도로 시간 설정
  const c = pcfg();
  const RW = [['f', '집중 시간', 5, 90, 5, '분'], ['b', '짧은 휴식', 1, 30, 1, '분'], ['l', '긴 휴식', 5, 60, 5, '분'], ['n', '긴 휴식 간격', 2, 8, 1, '세트마다']];
  const w = openSheet(`${title('뽀모도로 설정')}<div class="ss">집중 시간만 공부시간으로 기록돼요</div>
    ${RW.map(([k, n, , , , u]) => `<div class="pmr"><b>${n}</b><span class="tap" data-pm="${k}|-1">−</span><em class="num" id="pm_${k}"></em><span class="tap" data-pm="${k}|1">+</span></div>`).join('')}
    <div class="pmh" id="pmh"></div>
    <div class="pmh" style="margin-top:-4px">휴식 시간은 앱을 나가 있어도 흘러가고, 끝나면 휴대폰이 진동으로 알려 줘요. 다음 집중은 ▶를 눌러 시작해요.</div>
    <div class="btn tap" id="pmok">저장</div>`);
  const hint = () => w.querySelector('#pmh').textContent = `집중 ${c.f}분 → 휴식 ${c.b}분을 ${c.n}번 하면 긴 휴식 ${c.l}분`;
  const show = k => { const r = RW.find(x => x[0] === k); w.querySelector('#pm_' + k).textContent = c[k] + (r[5] === '분' ? '분' : '번'); hint(); };
  RW.forEach(r => show(r[0]));
  w.querySelectorAll('[data-pm]').forEach(b => b.onclick = () => { const [k, d] = b.dataset.pm.split('|'), r = RW.find(x => x[0] === k); c[k] = Math.max(r[2], Math.min(r[3], c[k] + d * r[4])); show(k); });
  w.querySelector('#pmok').onclick = () => { c.auto = false; D.pomoCfg = c; save(); closeSheet(); render(); toast('뽀모도로 설정을 저장했어요'); };
}
function runLabelOf(r) { const f = r.tid && findTodo(r.tid); return f ? f.t.t : (sub(r.sid) || {}).name || '자유 공부'; }
function stopTimer(silent, endAt, why) { // endAt: 앱 밖에서 멈춘 시각 (없으면 지금)
  if (!D.running) return;
  const r = D.running, e = Math.max(r.start, Math.min(Date.now(), endAt || Date.now(), r.pomo ? r.pomo.end : Infinity)); // 뽀모도로는 집중 끝 시각까지만
  if (e - r.start >= 1000) D.sessions.push(Object.assign({ sid: r.sid, tid: r.tid, s: r.start, e }, r.pomo && e >= r.pomo.end ? { p: 1 } : {})); // 1초 이상이면 기록 (p: 뽀모도로 집중 1번 완료)
  D.running = null; save(); native('keepScreenOn', false); native('studyStop');
  const sec = Math.floor((e - r.start) / 1000);
  if (silent) return;
  if (sec >= 60) sheetSummary(r, sec, why); // 1분 이상 공부하면 마무리 요약
  else toast(sec < 1 ? '1초보다 짧아서 기록하지 않았어요' : `${why || ''}${runLabelOf(r)} ${sec}초 기록했어요`);
}
function sheetSummary(r, sec, why) { // 공부를 끝냈을 때 보여주는 요약
  const f = r.tid && findTodo(r.tid), s = sub(r.sid) || { c: '#B5BEC9', name: '자유 공부' };
  const tk = todayKey(), tot = studiedSec(tk), gm = goalMin(tk);
  const need = f && f.t.kind === 'time' ? durMin(f.t) * 60 : 0, got = f ? todoSec(f.t.id) : 0;
  const canDone = f && !f.t.done;
  const w = openSheet(`${title(why ? why.replace(/ · $/, '') : '수고했어요!')}
    <div class="sumx"><div class="sl"><i style="background:${s.c}"></i>${esc(s.name)}${f ? ` · ${esc(f.t.t)}` : ''}</div>
      <div class="sb num">${kdur(sec / 60)}</div><div class="sc">이번에 공부한 시간</div>
      <div class="sg"><div><small>오늘 총 공부</small><b class="num">${kdur(tot / 60)}</b>${gm ? `<em>목표 ${kdur(gm)}</em>` : ''}</div><div><small>${need ? '이 할 일 누적' : '오늘 목표 달성'}</small><b class="num">${need ? kdur(got / 60) : gm ? `${Math.min(100, Math.round(tot / 60 / gm * 100))}%` : '-'}</b>${need ? `<em>목표 ${kdur(need / 60)}</em>` : ''}</div></div></div>
    <div class="btns">${canDone ? '<div class="btn sub tap" id="smd">할 일 완료</div>' : ''}<div class="btn tap" data-close>확인</div></div>`);
  const d = w.querySelector('#smd'); if (d) d.onclick = () => { f.t.done = true; save(); closeSheet(); render(); toast('할 일을 완료했어요'); };
}
// 앱을 나가거나 꺼서 네이티브 쪽에서 공부가 멈췄는지 확인
function syncNative() {
  if (!window.Android || !window.Android.takeStop) return false;
  if (D.running && D.running.pomo && Date.now() >= D.running.pomo.end) return false; // 집중 시간이 끝남 → pomoTick이 휴식으로 넘김
  const [atS, why] = String(window.Android.takeStop()).split('|'), at = +atS;
  if (at && D.running) { stopTimer(false, at, why === 'end' ? '공부를 끝냈어요 · ' : '앱을 나가서 공부를 멈췄어요 · '); return true; }
  if (D.running && !window.Android.serviceAlive()) {
    const b = +window.Android.lastBeat();
    if (b) { stopTimer(false, b, '앱이 꺼져서 공부를 멈췄어요 · '); return true; }
    native('studyStart', runLabelOf(D.running)); // 이전 버전에서 켜 둔 타이머 → 이어서 잠금
  }
  return false;
}
function checkAutoDone() { // 시간 할 일은 목표 시간을 채우면 자동으로 완료
  if (!D.running || !D.running.tid) return false;
  const f = findTodo(D.running.tid); if (!f || f.t.done) return false;
  const need = durMin(f.t) * 60; if (need && todoSec(f.t.id) >= need) { f.t.done = true; save(); toast(`"${f.t.t}" 목표 시간 달성!`); return true; }
  return false;
}

// ---------- 안드로이드 연결 ----------
function native(fn, ...a) { try { if (window.Android && window.Android[fn]) window.Android[fn](...a); } catch (e) { } }

// ---------- 아이콘 ----------
const PLAY = '<svg class="play" viewBox="0 0 9 10"><path d="M0 0.8v8.4a.6.6 0 0 0 .9.5l7.4-4.2a.6.6 0 0 0 0-1L.9.3A.6.6 0 0 0 0 .8z" fill="currentColor"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24"><rect x="6.5" y="6.5" width="11" height="11" rx="2.2" fill="currentColor"/></svg>'; // 공부 끝내기(정지) 버튼
const PLUS = '<svg viewBox="0 0 24 24" style="width:14px;height:14px"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
const AV0 = '<svg viewBox="0 0 32 32"><circle cx="16" cy="13" r="5.5" fill="#fff"/><path d="M5.5 30c1.5-6 5.5-9 10.5-9s9 3 10.5 9z" fill="#fff"/></svg>';
let AV = AV0; // 프로필 사진이 있으면 사진으로
const myPhoto = () => (D.me && D.me.photo) || '';
function setAV() { const p = myPhoto(); AV = p ? `<img src="${p}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">` : AV0; }
const XI = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const PEN = '<svg class="ed" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';
const CK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const TABS = [
  ['home', '홈', '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>'],
  ['planner', '플래너', '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'],
  ['room', '스터디룸', '<path d="M6 20h12M9 20l2-8M11 12l-3-4M8 8l4-4 4 4z"/><path d="M12 8v2.5"/>'],
  ['shop', '상점', '<path d="M5.5 8.5h13l-1 11.5h-11z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>'],
  ['community', '커뮤니티', '<circle cx="9.5" cy="9" r="3.2"/><path d="M3.5 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><path d="M15.5 6a3 3 0 0 1 0 6M17.5 14.8c1.7.6 2.8 2.1 3.1 4.2"/>']
];
function ringSvg(size, r, sw, pct, color, track) {
  const C = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct));
  return `<svg viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${sw}"/>` +
    (p > 0 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${C * p} ${C}"/>` : '') + '</svg>';
}

// ---------- 스터디룸 테마 (상점에서 적용) ----------
// 책상 테마 (v0.1.26): 의자에 앉아 책상을 바라보는 시점, 같은 구도·그림체
// dark: 어두운 그림(흰 글씨), bg: 방 배경색, acc: 포인트색, p0/p1: 플래너 카드·히어로 바탕, tx: 글씨, c: 테마별 색점 4개, h: 홈 히어로 그라데이션
const DESK = [
  { k: 'dok', n: '밤의 독서실', d: '스탠드 하나 켜진 조용한 칸막이 좌석', cat: 'desk', dark: 1, bg: '#1C2440', acc: '#F2B860', p0: '#232B45', p1: '#2C3553', tx: '#ECEAF2', c: ['#E8998A', '#8FAEE6', '#86C29C', '#E8BE6A'], h: ['#34406A', '#242E50', '#18203A'] },
  { k: 'myroom', n: '노을 지는 내 방', d: '창밖 노을과 꼬마전구가 켜진 내 책상', cat: 'desk', bg: '#B8606A', rdark: 1, acc: '#D9737A', p0: '#FFF9F8', p1: '#FBE6E6', tx: '#4B3540', c: ['#E8838C', '#8C9BE0', '#7FBF9C', '#EDB25E'], h: ['#9A86CF', '#CC85A0', '#EBA088'] },
  { k: 'white', n: '햇살 화이트 데스크', d: '하얀 커튼 사이로 들어오는 아침 햇살', cat: 'desk', bg: '#EFEEEC', acc: '#B8955A', p0: '#FFFFFF', p1: '#F4F3F0', tx: '#34322E', c: ['#E0958A', '#8FA9D6', '#8DBA9A', '#DDB76A'], h: ['#C5BEB2', '#A9A296', '#8E877C'] },
  { k: 'black', n: '미드나잇 블랙 데스크', d: '도시 야경 앞, 모니터 라이트 하나', cat: 'desk', dark: 1, bg: '#18181C', acc: '#F0A55A', p0: '#1F1F24', p1: '#2A2A30', tx: '#EDEBE8', c: ['#E8907E', '#8AA6E0', '#7FC29A', '#E8B864'], h: ['#34343C', '#232328', '#141417'] },
  { k: 'green', n: '빗소리 식물 책상', d: '비 오는 창가, 초록 식물과 따뜻한 차', cat: 'desk', bg: '#E3E6D6', acc: '#5E8A55', p0: '#FCFBF4', p1: '#EEF1E2', tx: '#33402F', c: ['#D9876E', '#7E9CC4', '#6FA866', '#D9AE52'], h: ['#7FA276', '#5B8452', '#40653A'] },
  { k: 'magic', n: '별빛 마법학교', d: '초승달 뜬 탑, 빛나는 마법서와 깃펜', cat: 'dream', dark: 1, bg: '#241E38', acc: '#E6C36E', p0: '#2A2440', p1: '#352D50', tx: '#EEE8F6', c: ['#E8908C', '#9AA8F0', '#7FC9A8', '#E6C36E'], h: ['#55468A', '#372C62', '#221A40'] },
  { k: 'space', n: '궤도 위 공부방', d: '창밖으로 지구가 보이는 우주정거장 책상', cat: 'dream', bg: '#0B0F1E', rdark: 1, acc: '#3E7BC4', p0: '#FDFDFC', p1: '#ECF2FA', tx: '#24324A', c: ['#E88E7C', '#4F8DD6', '#59B49A', '#E6B451'], h: ['#4A7CC0', '#2C5698', '#1B3A72'] },
  { k: 'deep', n: '심해 유리돔', d: '해파리가 떠다니는 바닷속 유리돔', cat: 'dream', dark: 1, bg: '#0E2F3A', acc: '#E0B45A', p0: '#123844', p1: '#184452', tx: '#E6F2F2', c: ['#F0947E', '#7FB2E6', '#6FD0B4', '#E8C26A'], h: ['#23798A', '#155563', '#0B3541'] },
  { k: 'sky', n: '구름섬 책상', d: '노을 구름 위에 떠 있는 작은 섬의 책상', cat: 'dream', bg: '#DFE6F1', acc: '#E08C66', p0: '#FFFCF8', p1: '#FDEDE4', tx: '#44364A', c: ['#E8907A', '#879FDE', '#7FC2A0', '#EDB65E'], h: ['#F0AE92', '#C997C0', '#8EA4D8'] }
];
const THEMES = [
  { k: 'lofi', n: '로파이 밤 공부방', d: '비 오는 밤, 헤드폰 낀 고양이', bg: '#16152A', light: false },
  { k: 'cherry', n: '벚꽃 봄 공부방', d: '벚꽃 날리는 봄날의 토끼', bg: '#F3E4E2', light: true },
  { k: 'forest', n: '숲속 오두막', d: '반딧불이 숲과 안경 쓴 곰', bg: '#3E2C22', light: false },
  { k: 'sea', n: '바닷가 공부방', d: '햇살 좋은 바다와 수달', bg: '#E4EFF1', light: true },
  { k: 'snow', n: '눈 오는 밤', d: '눈 덮인 마을과 펭귄', bg: '#1B2438', light: false },
  ...ORBS.map(o => ({ k: o.k, n: o.n, d: o.d, bg: o.bg, light: !o.dark, isNew: o.k === 'orb' ? 0 : 1 })),
  ...DESK.map(t => ({ k: t.k, n: t.n, d: t.d, bg: t.bg, light: !t.dark && !t.rdark, isNew: 1 }))
];
const CATS = [
  { k: 'focus', n: '집중 오브', d: '그림 없이 빛 하나, 공부한 만큼 자라요', tone: '#EEE8DE', ink: '#6B5E4E', ks: ORBK },
  { k: 'desk', n: '데스크 컬렉션', d: '내 방 책상부터 마법학교·우주까지', tone: '#F1E6D6', ink: '#7A5A3A', ks: DESK.map(t => t.k) },
  { k: 'animal', n: '동물', d: '귀여운 친구들과 함께 공부해요', tone: '#F6E7D8', ink: '#8A5A3C', ks: ['lofi', 'cherry', 'forest', 'sea', 'snow'] },
];
// ---------- 다이아 (상점 재화) ----------
// 가격표는 여기 한 곳에서만 바꾸면 됨 (0 = 무료)
const SHOP = {
  start: 3000,      // 처음 받는 다이아 (테스트용)
  testCharge: 1000, // (예전) 테스트 충전량 — 지금은 다이아 상점(packs) 사용
  // 다이아 상점: n개 + 보너스 b개, 가격(원). 아직 결제 없음 → 누르면 바로 지급
  packs: [ // 3,000원 = 테마 1개(최대 1,000개), 5,000원 = 테마 2개
    { n: 300, b: 0, won: 1200 },
    { n: 1000, b: 0, won: 3000, tag: '인기' },
    { n: 1700, b: 300, won: 5000 },
    { n: 3400, b: 1100, won: 10000 },
    { n: 7000, b: 3000, won: 20000, tag: '최고 혜택' }
  ],
  price: {
    lofi: 0, orb: 0,
    aurora: 700, ink: 700, moon: 800, sunrise: 900, orbit: 1000, bubble: 800, glass: 800, ember: 900, galaxy: 1000,
    cherry: 300, forest: 400, sea: 400, snow: 500,
    dok: 600, white: 800, green: 800, myroom: 900, black: 900,
    magic: 1000, sky: 1000, deep: 1000, space: 1000
  }
};
const DIA = '<svg class="dia" viewBox="0 0 24 24"><path d="M7 4h10l4 5-9 11L3 9z" fill="#7FC8F2"/><path d="M3 9h18M9 4l3 5 3-5M12 9v11M7.5 9 12 20l4.5-11" fill="none" stroke="#3E8FC9" stroke-width="1.2" stroke-linejoin="round"/></svg>';
if (typeof D.dia !== 'number') D.dia = SHOP.start;
if (!Array.isArray(D.owned)) D.owned = [];
_snap = snapOf(); // 시작할 때 값 (불러온 곳: window._src)
D._boot = (D._boot || []).slice(-9).concat([{ t: Date.now(), v: APPV, src: window._src, dia: D.dia, th: D.roomTheme || 'lofi' }]); save();
const priceOf = k => SHOP.price[k] || 0;
const owns = k => !priceOf(k) || D.owned.includes(k) || k === (D.roomTheme || 'lofi');
const diaFmt = n => n.toLocaleString('ko-KR');
const thImg = k => `img/${k}_wide.jpg`;
const roomImg = k => `img/${k}_tall.jpg`;
// 공부할수록 자라는 방: 누적 공부시간(테마와 무관한 기록)으로 단계가 정해짐
// 방 단계 (v0.1.31): 모든 테마(오브 제외) = 쉬는 중 + 공부 중 Lv.1/2/3. 단계는 누적 공부시간(테마와 무관한 기록)
const ANIMAL = ['lofi', 'cherry', 'forest', 'sea', 'snow'], LVH = [0, 10, 40];
const grows = k => !isOrb(k);
function totalStudySec() { return allSessions().reduce((a, r) => a + Math.max(0, r.e - r.s), 0) / 1000; }
// v0.2.4: 방 단계 = 오늘 하루 기준 (매일 Lv.1부터). 오늘 목표 공부시간의 40% → Lv.2, 80% → Lv.3. 목표 없으면 3시간 기준
const LVP = [0, .4, .8];
function lvGoalSec() { return (goalMin(todayKey()) || 180) * 60; }
function realLv() { const p = studiedSec(todayKey()) / lvGoalSec(); return p >= LVP[2] ? 3 : p >= LVP[1] ? 2 : 1; }
// 그림 이름: st = 'rest' | 1 | 2 | 3. 동물 쉬는 중 = 누워 쉬는 그림(_idle), 책상 Lv.2 = 원래 그림(_tall)
function artName(k, st) {
  if (ANIMAL.includes(k)) return st === 'rest' ? `${k}_idle` : `${k}_lv${st}`;
  return st === 'rest' ? `${k}_rest` : st === 2 ? `${k}_tall` : `${k}_lv${st}`;
}
// 테스트용 미리보기 (D.lvPrev): 0 = 실제, -1 = 쉬는 중, 1~3 = 공부 중 그 단계
function roomLv() { return D.lvPrev > 0 ? D.lvPrev : realLv(); }
function myRoomName(k) {
  if (!grows(k)) return `${k}_tall`;
  const p = D.lvPrev || 0;
  if (p === -1) return artName(k, 'rest');
  if (p > 0) return artName(k, p);
  return D.running ? artName(k, realLv()) : artName(k, 'rest');
}
function myRoomImg(k) { return `img/${myRoomName(k)}.jpg`; }
// v0.2.7: 움직이는 방 (Kling 영상, 60fps 반복). 영상이 있는 그림만 영상으로, 나머지는 그림 그대로
const RVID = ['lofi_idle', 'lofi_lv1', 'lofi_lv2', 'lofi_lv3'];
const _rv = {}; // 영상 요소를 기억해 두고 화면을 다시 그려도 끊기지 않게 그대로 옮겨 붙임
function roomVid(art, name) {
  if (!art) return;
  const old = art.querySelector('video.rvid');
  if (!RVID.includes(name)) { if (old) old.remove(); return; }
  if (old && old.dataset.n === name) return;
  let v = _rv[name];
  if (!v) {
    v = document.createElement('video'); v.className = 'rvid'; v.dataset.n = name;
    v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    v.poster = `img/${name}.jpg`; v.src = `vid/${name}.mp4`;
    v.addEventListener('playing', () => v.classList.add('on'));
    _rv[name] = v;
  }
  if (old) old.remove();
  art.appendChild(v);
  if (!document.hidden) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
}
function roomVidSync() {
  const art = screen.querySelector('.room .art'); const rk = curTheme().k;
  if (art && !isOrb(rk)) roomVid(art, myRoomName(rk));
}
document.addEventListener('visibilitychange', () => { Object.values(_rv).forEach(v => { if (document.hidden) v.pause(); else if (v.isConnected) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } }); });
function lvPick() { // 테스트용 미리보기: 쉬는 중 / 공부 중 Lv.1~3
  return `<div class="rlvp"><small>미리보기</small>${[[0, '실제'], [-1, '쉬는 중'], [1, 'Lv.1'], [2, 'Lv.2'], [3, 'Lv.3']].map(([v, n]) => `<span class="tap${(D.lvPrev || 0) === v ? ' on' : ''}" data-lvp="${v}">${n}</span>`).join('')}</div>`;
}
function lvChip() {
  if (!grows(curTheme().k)) return '';
  const lv = realLv(), st = studiedSec(todayKey()), gs = lvGoalSec();
  const nx = lv < 3 ? `Lv.${lv + 1}까지 ${kdur(Math.max(1, Math.ceil((gs * LVP[lv] - st) / 60)))}` : '오늘 다 자란 방';
  return `<div class="rlv tap" data-act="lvinfo"><b>오늘 방 Lv.${lv}</b><span>${nx}</span><i style="width:${lv < 3 ? Math.min(100, (st / gs - LVP[lv - 1]) / (LVP[lv] - LVP[lv - 1]) * 100) : 100}%"></i></div>${lvPick()}`;
}
const curTheme = () => THEMES.find(t => t.k === D.roomTheme) || THEMES[0];
// 플래너·다이어리 디자인: 오브 테마 = 항상 기본형, 다른 테마도 '기본'으로 바꿔 볼 수 있음 (D.plBasic)
const plForced = () => isOrb(curTheme().k);
const plKey = () => plForced() || D.plBasic ? 'basic' : curTheme().k;
function plSwitch() {
  if (plForced()) return '';
  return `<div class="plsw tap" data-act="plbasic"><span class="${D.plBasic ? '' : 'on'}">테마</span><span class="${D.plBasic ? 'on' : ''}">기본</span></div>`;
}

// ---------- 라우팅 ----------
const R = { tab: 'home', day: null, shopCat: null, dmode: 'plan', calY: new Date().getFullYear(), calM: new Date().getMonth() };
const $ = s => document.querySelector(s);
const screen = $('#screen');
function go(tab) { if (tab === 'community' && typeof C !== 'undefined') { C.post = null; C.write = null; } if (tab === 'room' && R.tab !== 'room') D.roomView = 'me'; R.page = null; R.tab = tab; R.day = null; R.shopCat = null; R.dmode = 'plan'; render(); }
function openDay(k) { R.tab = 'planner'; R.day = k; R.dmode = 'plan'; const d = kdate(k); R.calY = d.getFullYear(); R.calM = d.getMonth(); render(); }
let lockFrom = null; // 공부 중에는 스터디룸에서 못 나감 (멈춰야 나갈 수 있음)
function render() {
  if (D.running && (R.tab !== 'room' || R.page)) {
    if (lockFrom === 'room') toast('공부 중에는 스터디룸을 나갈 수 없어요 · 먼저 공부를 멈춰주세요');
    if (R.tab !== 'room') D.roomView = 'me'; R.tab = 'room'; R.page = null; R.day = null; R.shopCat = null;
  }
  lockFrom = R.tab;
  setAV();
  $('#tab').innerHTML = TABS.map(([k, n, p]) => `<div class="tb tap${R.tab === k ? ' on' : ''}${D.running && k !== 'room' ? ' lk' : ''}" data-tab="${k}"><svg viewBox="0 0 24 24">${p}</svg>${n}</div>`).join('');
  const dark = R.tab === 'room' && !R.page, th = curTheme();
  native('setStatusBar', dark ? th.bg : '#F2F4F6', dark ? th.light : true);
  document.querySelector('meta[name=theme-color]').content = dark ? th.bg : '#F2F4F6';
  $('#app').classList.toggle('dk', dark);
  $('#app').className = $('#app').className.replace(/\brt-\w+/g, '').trim() + ' rt-' + th.k;
  $('#app').classList.toggle('of', isOrb(th.k));
  if (R.page && window.renderPage) renderPage();
  else if (R.tab === 'home') renderHome();
  else if (R.tab === 'planner') R.day ? renderDay() : renderCal();
  else if (R.tab === 'room') renderRoom();
  else if (R.tab === 'community') renderCommunity();
  else renderSoon();
}
$('#tab').addEventListener('click', e => { const t = e.target.closest('[data-tab]'); if (t) go(t.dataset.tab); });

// =========================================================
//  홈 — 오늘 플래너의 할 일이 그대로 뜸
// =========================================================
function ctaTarget(tk) { // 이어서 할 시간 할 일
  if (D.running && D.running.tid) { const f = findTodo(D.running.tid); if (f) return f; }
  const T = dayTodos(tk).filter(x => x.t.kind === 'time');
  const last = T.find(x => x.t.id === D.lastTid && !x.t.done);
  return last || T.find(x => !x.t.done) || null;
}
function renderHome() {
  const now = new Date(), tk = dkey(now);
  const total = studiedSec(tk), gm = goalMin(tk), pct = gm ? total / (gm * 60) : 0;
  const dd = selDday();
  const yd = studiedSec(dkey(addDays(now, -1)), null, now - kdate(tk)), diffMin = Math.round((total - yd) / 60);
  const vow = D.vows[tk];
  const L = dayTodos(tk), doneN = L.filter(x => x.t.done).length;
  const tg = ctaTarget(tk);
  const freeRun = D.running && !D.running.tid && sub(D.running.sid);
  const vt = vow && vow.text ? (vow.emo && vow.text.endsWith(' ' + vow.emo) ? vow.text.slice(0, -(vow.emo.length + 1)) : vow.text) : ''; // 이모지는 앞에 한 번만
  const ctaHtml = D.vowHome === false ? '' : `<div class="cta vowc tap" data-act="vow"><div class="ct"><span>오늘의 다짐</span>${vt ? `${vow.emo ? esc(vow.emo) + ' ' : ''}${esc(vt)}` : '<em>오늘의 다짐을 적어보세요</em>'}</div><div class="pb2">${PEN}</div></div>`;
  const leftMin = gm - total / 60;
  screen.innerHTML = `<div class="scroll home"><div class="wrap">
    <div class="head"><div class="d">홈<span>${now.getMonth() + 1}월 ${now.getDate()}일 ${WD[now.getDay()]}요일</span></div><div class="av tap" data-act="profile">${AV}</div></div>
    <div class="hc hero">
      <div class="top"><span class="l"><i class="${D.running ? 'run' : ''}"></i>오늘 공부시간</span><span class="dd tap" data-act="dday">${dd ? esc(dd.name) + ' ' + ddayText(dd.date, tk) : 'D-day 설정'}</span></div>
      <div class="main">
        <div><div class="t num" id="heroT">${hms(total)}</div><div class="g">${!gm ? '오늘 계획한 공부시간이 아직 없어요' : leftMin > 0 ? `목표 ${kdur(gm)}까지 <b>${kdur(leftMin)}</b> 남았어요` : `오늘 목표 <b>${kdur(gm)}</b> 달성!`}</div></div>
        <div class="ring">${ringSvg(76, 31, 7, pct, '#A9C1F5', 'rgba(255,255,255,.1)')}<div class="rc num">${Math.min(100, Math.round(pct * 100))}<small>%</small></div></div>
      </div>
      ${ctaHtml}
      <div class="foot"><div>연속 공부<b>${streak()}일째</b></div><div>이번 주<b class="num">${kdur(weekSec() / 60)}</b></div><div>어제 이 시간보다<b>${!total && !yd ? '-' : (diffMin >= 0 ? '+' : '-') + kdur(Math.abs(diffMin))}${diffMin > 0 ? '<em>▲</em>' : diffMin < 0 ? '<em class="dn">▼</em>' : ''}</b></div></div>
    </div>
    <div class="hc banner tap" data-act="room"><span class="live">${curTheme().n}</span><span class="go">스터디룸 이동하기<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></div>
    ${window.homeMission ? homeMission() : ''}
    <div class="sec"><b>오늘의 할 일<small class="num">${L.length ? `${doneN}/${L.length}` : ''}</small></b><span class="tap" data-act="today">플래너</span></div>
    <div class="hc slist${L.length ? '' : ' blank tap'}"${L.length ? '' : ' data-act="today"'}>${L.length ? '' : '<div class="bmsg">할 일을 추가해보세요<span>누르면 플래너로 이동해요</span></div>'}${L.map(({ s, t }) => {
      if (t.kind === 'time') {
        const need = durMin(t) * 60, got = todoSec(t.id), on = D.running && D.running.tid === t.id;
        return `<div class="srw${on ? ' on' : ''}${t.done ? ' done' : ''}"><div class="mid"><div class="tp"><span class="nm"><i class="dot" style="background:${s.c}"></i>${esc(s.name)}</span><span class="tm num"><b data-tt="${t.id}">${kdur(got / 60)}</b> / ${kdur(need / 60)}</span></div><div class="td">${esc(t.t)}</div>
          <div class="bar"><i data-tb="${t.id}" style="width:${need ? Math.min(100, got / need * 100) : 0}%;background:${s.c}"></i></div></div><div class="pl tap" data-play="${t.id}">${on ? PAUSE : PLAY}</div></div>`;
      }
      return `<div class="srw chk${t.done ? ' done' : ''}"><div class="mid"><div class="tp"><span class="nm"><i class="dot" style="background:${s.c}"></i>${esc(s.name)}</span></div><div class="td">${esc(t.t)}</div></div><div class="cb tap" data-hck="${t.id}">${t.done ? CK : ''}</div></div>`;
    }).join('')}</div>
  </div></div>`;
  const hr = screen.querySelector('.hero');
  if (hr && isOrb(curTheme().k)) { const rg = hr.querySelector('.ring').getBoundingClientRect(), hb = hr.getBoundingClientRect();
    hr.insertAdjacentHTML('afterbegin', `<div class="horb">${orbSvg(curTheme().k, hb.width, hb.height, orbG(), { mode: 'hero', cx: rg.left - hb.left + rg.width / 2, cy: rg.top - hb.top + rg.height / 2, r: rg.width * .62 })}</div>`); }
}
function tickHome() {
  const tk = todayKey(); const t = $('#heroT'); if (!t) return;
  t.textContent = hms(studiedSec(tk));
  if (!D.running) return;
  const cs = $('#ctaSub'); if (cs) cs.textContent = '이번 세션 ' + hms((Date.now() - D.running.start) / 1000);
  if (D.running.tid) {
    const f = findTodo(D.running.tid);
    const el = document.querySelector(`[data-tt="${D.running.tid}"]`); if (el) el.textContent = kdur(todoSec(D.running.tid) / 60);
    const b = document.querySelector(`[data-tb="${D.running.tid}"]`); if (b && f) b.style.width = Math.min(100, todoSec(f.t.id) / (durMin(f.t) * 60 || 1) * 100) + '%';
  }
  if (Math.floor(Date.now() / 1000) % 30 === 0) renderHome();
}

// =========================================================
//  플래너 — 달력
// =========================================================
function dayItems(k) { return dayTodos(k).map(({ s, t }) => ({ text: t.t, l: s.l, c: s.c, done: t.done })); }
function renderCal() {
  const y = R.calY, m = R.calM, first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(), tk = todayKey();
  const lead = first.getDay(), rows = Math.ceil((lead + days) / 7);
  let h = ''; for (let i = 0; i < lead; i++) h += '<div class="cd"></div>';
  for (let d = 1; d <= days; d++) {
    const k = dkey(new Date(y, m, d)), w = (lead + d - 1) % 7, L = dayItems(k);
    const st = k <= tk ? studiedSec(k) / 3600 : 0, lv = st < 1 / 60 ? 0 : st < 1 ? 1 : st < 3 ? 2 : st < 5 ? 3 : 4; // 그날 공부시간 → 칸 색 농도
    const cls = ['cd', 'tap', w === 0 ? 'sun' : '', w === 6 ? 'sat' : '', k > tk ? 'fut' : '', k === tk ? 'today' : '', lv ? 'lv' + lv : ''].join(' ');
    h += `<div class="${cls}" data-day="${k}"><b class="num">${d}</b>${L.slice(0, 4).map(t => `<span class="ctg${t.done ? ' ok' : ''}${k < tk ? ' past' : ''}"><i style="background:${t.c}"></i>${esc(t.text)}</span>`).join('')}${L.length > 4 ? `<div class="more">+${L.length - 4}</div>` : ''}</div>`;
  }
  screen.innerHTML = `<div class="scroll cal" style="overflow:hidden"><div class="wrap">
    <div class="head"><span class="tt">플래너</span>${plSwitch()}<div class="av tap" data-act="profile">${AV}</div></div>
    <div class="card plc">
      <div class="band"><div class="mon">${TM[plKey()] && TM[plKey()].sign ? `<div class="sign"><b>${y}년 ${m + 1}월</b></div>` : `<div>${TM[plKey()] && TM[plKey()].kick ? `<small>${TM[plKey()].kick.replace('OCT', ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][m])}</small>` : ''}<b>${y}년 ${m + 1}월</b></div>`}<div class="ar"><i class="tap" data-mon="-1"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></i><i class="tap" data-mon="1"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></i></div></div></div>
      <div class="pbody"><div class="wk">${WD.map(w => `<span>${w}</span>`).join('')}</div>
      <div class="cgrid" style="grid-template-rows:repeat(${rows},1fr)">${h}</div></div>
    </div></div></div>`;
  const th = plVars(screen.querySelector('.cal'));
  plDeco(screen.querySelector('.band'), th.band); plDeco(screen.querySelector('.pbody'), th.body);
}


// =========================================================
//  플래너 테마 그림 (스터디룸 테마를 따라감) — 디자인: 플래너/테마5종/planner.html
// =========================================================
let W = 336;
function rnd(s){let x=s;return()=>(x=(x*9301+49297)%233280)/233280}
const svg=(w,h,inner,cls='')=>`<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${inner}</svg>`;
const enc=s=>`url("data:image/svg+xml,${encodeURIComponent(s)}")`;

// ---------- 그림 조각 ----------
const rain=(w,h,n,seed,op)=>{const r=rnd(seed);let s='';for(let i=0;i<n;i++){const x=r()*w,y=r()*h,l=6+r()*10;s+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)}l-${(l*.18).toFixed(1)} ${l.toFixed(1)}"/>`}return `<g stroke="#AFC0E6" stroke-width=".7" stroke-linecap="round" opacity="${op}">${s}</g>`};
const petal=(x,y,r,a,c,o)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.62}" fill="${c}" opacity="${o}" transform="rotate(${a} ${x} ${y})"/>`;
const petals=(w,h,n,seed,o)=>{const r=rnd(seed);let s='';for(let i=0;i<n;i++)s+=petal((r()*w).toFixed(1),(r()*h).toFixed(1),2.4+r()*2.2,(r()*180)|0,i%3?'#F6A9BC':'#FBC7D4',o);return s};
const flower=(x,y,r,c='#F7B3C4',cc='#E86F8E')=>{let s='';for(let k=0;k<5;k++){const a=k*72*Math.PI/180;s+=`<circle cx="${(x+Math.sin(a)*r*.62).toFixed(1)}" cy="${(y-Math.cos(a)*r*.62).toFixed(1)}" r="${r*.52}" fill="${c}"/>`}return s+`<circle cx="${x}" cy="${y}" r="${r*.28}" fill="${cc}"/>`};
function bunting(w,y0,sag,cols){let s=`<path d="M-4 ${y0} Q${w/2} ${y0+sag*2} ${w+4} ${y0}" fill="none" stroke="#D99AAA" stroke-width="1"/>`;const n=11;for(let i=1;i<n;i++){const t=i/n,x=-4+(w+8)*t,y=(1-t)*(1-t)*y0+2*(1-t)*t*(y0+sag*2)+t*t*y0;s+=`<path d="M${x-6} ${y-1}L${x+6} ${y-1}L${x} ${y+10}z" fill="${cols[i%cols.length]}"/>`}return s}
function lights(w,y0,sag,cols,n){let s=`<path d="M-4 ${y0} Q${w/2} ${y0+sag*2} ${w+4} ${y0}" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="1"/>`;for(let i=1;i<n;i++){const t=i/n,x=-4+(w+8)*t,y=(1-t)*(1-t)*y0+2*(1-t)*t*(y0+sag*2)+t*t*y0,c=cols[i%cols.length];s+=`<circle cx="${x}" cy="${y+4}" r="8" fill="${c}" opacity=".22"/><rect x="${x-1.2}" y="${y-.5}" width="2.4" height="2.5" fill="#2a2018"/><circle cx="${x}" cy="${y+4}" r="2.5" fill="${c}"/>`}return s}
const planks=(w,h)=>{let s='';for(let y=0;y<h;y+=22)s+=`<rect x="0" y="${y}" width="${w}" height="22" fill="${(y/22)%2?'#6A4C34':'#634630'}"/><path d="M0 ${y+.5}H${w}" stroke="#4A3322" stroke-width="1"/>`;const r=rnd(5);for(let i=0;i<5;i++){const x=r()*w,y=r()*h;s+=`<ellipse cx="${x}" cy="${y}" rx="5" ry="2" fill="none" stroke="#523925" stroke-width=".8"/>`}for(let y=0;y<h;y+=22){const x=40+r()*(w-80);s+=`<path d="M${x} ${y}V${y+22}" stroke="#4A3322" stroke-width="1"/>`}return s};
const pine=(x,y,s,c)=>`<path d="M${x} ${y-s*2.4}L${x+s*.75} ${y-s*1.3}H${x+s*.35}L${x+s} ${y-s*.3}H${x-s}L${x-s*.35} ${y-s*1.3}H${x-s*.75}z" fill="${c}"/><rect x="${x-s*.12}" y="${y-s*.3}" width="${s*.24}" height="${s*.4}" fill="${c}"/>`;
const pines=(w,y,seed,c,o)=>{const r=rnd(seed);let s=`<g opacity="${o}">`;for(let x=6;x<w;x+=14+r()*16)s+=pine(x,y,7+r()*7,c);return s+'</g>'};
const flakes=(w,h,n,seed,o,c='#fff')=>{const r=rnd(seed);let s='';for(let i=0;i<n;i++)s+=`<circle cx="${(r()*w).toFixed(1)}" cy="${(r()*h).toFixed(1)}" r="${(.7+r()*1.5).toFixed(1)}" fill="${c}" opacity="${(o*(.4+r()*.6)).toFixed(2)}"/>`;return s};
const snowcap=(w,base)=>{let d=`M0 0H${w}V${base}`;const r=rnd(11);for(let x=w;x>0;x-=22){const dip=base+3+r()*9;d+=` Q${x-6} ${dip+6} ${x-11} ${dip} T${x-22} ${base}`}return `<path d="${d}V0z" fill="#F7FAFF"/><path d="${d.replace(/^M0 0H\d+V/,'M'+w+' ')}" fill="none" stroke="#D5E2F4" stroke-width="1" opacity=".8"/>`};
const waves=(w,y,c,amp,len,o=1)=>{let d=`M0 ${y}`;for(let x=0;x<w;x+=len)d+=` q${len/4} -${amp} ${len/2} 0 t${len/2} 0`;return `<path d="${d}V${y+400}H0z" fill="${c}" opacity="${o}"/>`};
const cloud=(x,y,s,o)=>`<g fill="#fff" opacity="${o}"><ellipse cx="${x}" cy="${y}" rx="${14*s}" ry="${6*s}"/><circle cx="${x-5*s}" cy="${y-4*s}" r="${6*s}"/><circle cx="${x+4*s}" cy="${y-6*s}" r="${7.5*s}"/></g>`;
const gull=(x,y,s)=>`<path d="M${x-5*s} ${y}q${2.5*s} -${3*s} ${5*s} 0q${2.5*s} -${3*s} ${5*s} 0" fill="none" stroke="#5B7D96" stroke-width="1.1" stroke-linecap="round"/>`;
const stars=(w,h,n,seed)=>{const r=rnd(seed);let s='';for(let i=0;i<n;i++)s+=`<circle cx="${(r()*w).toFixed(1)}" cy="${(r()*h).toFixed(1)}" r="${(.5+r()*.8).toFixed(1)}" fill="#FFF6D8" opacity="${(.3+r()*.6).toFixed(2)}"/>`;return s};
const vinyl=(cx,cy,R)=>{let g='';for(let k=R*.42;k<R*.95;k+=3)g+=`<circle cx="${cx}" cy="${cy}" r="${k}" fill="none" stroke="rgba(255,255,255,.06)" stroke-width=".6"/>`;return `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#141320"/>${g}<circle cx="${cx}" cy="${cy}" r="${R*.34}" fill="#E9A766"/><circle cx="${cx}" cy="${cy}" r="2" fill="#141320"/>`};

// ---------- 테마 정의 ----------
let FLOWER=enc(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${flower(12,12,23,'#F08FA8','#F08FA8')}</svg>`);
const TM={
lofi:{grain:1,c:['#E59A8C','#8FA8E0','#86C29C','#E2B86A'],kick:'LO-FI NIGHT · OCT',
 v:{'--bbg':'linear-gradient(180deg,#2E2B42,#1F1E2D)','--hbg':'linear-gradient(172deg,#3A3653,#2A283E)','--tx':'#ECE5F4','--mu':'rgba(236,229,244,.48)','--ln':'rgba(255,255,255,.07)','--tg':'rgba(255,255,255,.07)','--tt':'rgba(236,229,244,.86)','--sun':'#E9A394','--sat':'#9EB3E6','--kick':'#F0B470','--mtx':'#F7E2C0','--abg':'rgba(255,255,255,.08)','--aic':'#E8DDF2','--tdbg':'#F0B470','--tdtx':'#1D1C2A','--tdsh':'0 0 0 3px rgba(240,180,112,.18),0 0 14px rgba(240,180,112,.55)','--acc':'#F0B470','--hmu':'rgba(236,229,244,.5)','--gbg':'rgba(255,255,255,.07)','--gtx':'#ECE5F4','--gmu':'rgba(236,229,244,.5)','--gnum':'#F7E2C0','--gsh':'inset 0 0 0 1px rgba(255,255,255,.06)','--ddbg':'#2A283E','--ddtx':'#F0C48E','--ckb':'rgba(236,229,244,.28)','--ckm':'#1F1E2D','--btx':'#1D1C2A','--bbtn':'#F0B470','--bsh':'0 6px 16px -6px rgba(240,180,112,.6)','--tln':'rgba(255,255,255,.09)','--tln2':'rgba(255,255,255,.04)','--sh':'0 14px 28px -16px rgba(20,18,34,.8)','--grain':'.16'},
 band:()=>`<rect width="${W}" height="88" fill="url(#lg)"/><defs><radialGradient id="lg" cx=".82" cy=".1" r=".6"><stop offset="0" stop-color="#F0B470" stop-opacity=".28"/><stop offset="1" stop-color="#F0B470" stop-opacity="0"/></radialGradient></defs>${rain(W,88,30,7,.25)}<circle cx="246" cy="26" r="9" fill="#F7E2C0" opacity=".9"/><circle cx="250" cy="23" r="8" fill="#38344F"/>`,
 body:(h)=>rain(W,h,80,9,.12)+`<rect x="0" y="${h-120}" width="${W}" height="120" fill="url(#lb)"/><defs><linearGradient id="lb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0B470" stop-opacity="0"/><stop offset="1" stop-color="#F0B470" stop-opacity=".07"/></linearGradient></defs>`,
 hero:(h)=>`<defs><radialGradient id="hg" cx=".9" cy=".05" r=".7"><stop offset="0" stop-color="#F0B470" stop-opacity=".3"/><stop offset="1" stop-color="#F0B470" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${h}" fill="url(#hg)"/>${rain(W,h,40,3,.22)}`,
 hpt:'14px'},
cherry:{c:['#EF8DA6','#8FB0E8','#86C7A0','#EDBB64'],kick:'SPRING · 벚꽃 봄',
 v:{'--bbg':'linear-gradient(180deg,#FFF7F8,#FFF0F3)','--hbg':'linear-gradient(180deg,#FFE3EA,#FDEFF2)','--tx':'#4E3640','--mu':'#B98D9A','--ln':'#F7DCE3','--tg':'#fff','--tt':'#5E4450','--tgsh':'0 0 0 1px #F6DDE4','--sun':'#E8728F','--sat':'#7C9BD8','--kick':'#E8728F','--mtx':'#4E3640','--abg':'#fff','--ash':'0 2px 6px -2px rgba(232,114,143,.35)','--aic':'#C26F86','--tdbg':FLOWER+' center/100% 100% no-repeat','--tdtx':'#fff','--acc':'#E8728F','--hmu':'#B98D9A','--gbg':'#fff','--gtx':'#4E3640','--gmu':'#B98D9A','--gnum':'#E05F80','--gsh':'0 4px 12px -6px rgba(232,114,143,.35)','--ddbg':'#FFE3EA','--ddtx':'#D35A7A','--ckb':'#EBC6D0','--ckbg':'#fff','--btx':'#fff','--bbtn':'#EC7A97','--bsh':'0 6px 14px -6px rgba(236,122,151,.7)','--tln':'#F5DAE1','--tln2':'#FBEDF1','--tgbg':'#fff','--sh':'0 12px 26px -18px rgba(214,110,140,.55)'},
 band:()=>{let br=`<path d="M${W+6} 4 C300 14 286 30 262 34 M300 15 C306 26 304 36 298 44 M282 27 C276 36 270 42 258 46" stroke="#8A5A4A" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;[[300,10,9],[276,26,8],[260,36,7],[298,42,7],[312,26,7],[284,40,5]].forEach(([x,y,r])=>br+=flower(x,y,r));return bunting(W,2,9,['#F7B3C4','#FBE3A8','#BFE0C8','#C7D8F4','#F6C9D5'])+br+petals(W,88,10,21,.7)},
 body:(h)=>petals(W,h,26,13,.35)+`<path d="M0 ${h-14} Q${W/2} ${h-26} ${W} ${h-12} V${h}H0z" fill="#FBD9E2" opacity=".55"/>`,
 hero:(h)=>{let br='';[[318,22,10],[300,10,8],[330,40,8],[288,24,6]].forEach(([x,y,r])=>br+=flower(x,y,r));return bunting(W,2,8,['#F7B3C4','#FBE3A8','#BFE0C8','#C7D8F4','#F6C9D5'])+`<path d="M${W+4} 30 C320 26 306 18 296 12" stroke="#8A5A4A" stroke-width="2" fill="none"/>`+br+petals(W,h,14,4,.6)},
 hpt:'32px'},
forest:{c:['#D07D5F','#6F93BE','#7FA86B','#D9A64E'],kick:'',sign:1,
 v:{'--bbg':'linear-gradient(180deg,#FBF4E6,#F5EBD6)','--hbg':'#634630','--tx':'#4A3624','--mu':'#A48B6E','--ln':'#EADBBE','--tg':'#F1E3C6','--tt':'#56402B','--sun':'#C46A4E','--sat':'#5F82AE','--kick':'#F2D08A','--mtx':'#4A3624','--abg':'#7B5A3E','--ash':'inset 0 -2px 0 #4A3322','--aic':'#F6E6C8','--tdbg':'radial-gradient(circle,#FFD983 0,#EFAF45 70%)','--tdtx':'#4A3020','--tdsh':'0 0 0 3px rgba(239,175,69,.22),0 0 12px rgba(239,175,69,.6)','--acc':'#F2C15E','--hmu':'rgba(246,230,200,.6)','--wtx':'#F6E6C8','--gbg':'#F7EBD3','--gtx':'#4A3624','--gmu':'#A48B6E','--gnum':'#7A4E26','--gsh':'0 3px 0 #3E2A1B, inset 0 0 0 1px #E3CFA8','--ddbg':'#634630','--ddtx':'#F6DFA8','--ckb':'#D8C39C','--ckbg':'#FFFBF2','--btx':'#F8EBD0','--bbtn':'#6A4B32','--bsh':'inset 0 -3px 0 #4A3322','--tln':'#E6D5B4','--tln2':'#F1E6CF','--tgbg':'#FFFBF2','--sh':'0 12px 26px -16px rgba(74,51,34,.6)'},
 band:()=>planks(W,88)+lights(W,6,9,['#FFD27A','#FFB46A','#FFE7A6'],13),
 body:(h)=>pines(W,h+4,8,'#6E8A5A',.1),
 hero:(h)=>planks(W,h)+lights(W,4,8,['#FFD27A','#FFB46A','#FFE7A6'],13)+`<g transform="translate(300 ${h-64})"><path d="M8 -12V0" stroke="#2a2018" stroke-width="1.2"/><rect x="0" y="0" width="16" height="4" rx="1" fill="#3A2A1E"/><rect x="1.5" y="4" width="13" height="18" rx="2" fill="#FFCB6B" opacity=".9"/><circle cx="8" cy="13" r="16" fill="#FFCB6B" opacity=".18"/><path d="M1.5 4h13v18h-13zM8 4v18" fill="none" stroke="#3A2A1E" stroke-width="1.4"/><rect x="0" y="22" width="16" height="3" rx="1" fill="#3A2A1E"/></g>`,
 hpt:'34px'},
sea:{c:['#F0957E','#4F98D6','#4FB9A2','#EDB94F'],kick:'SEASIDE · 바닷가',
 v:{'--bbg':'linear-gradient(180deg,#FBFEFF,#EEF8FC)','--hbg':'linear-gradient(180deg,#A9DBF3,#DDF2FA)','--tx':'#1F3D55','--mu':'#86A4B8','--ln':'#E0EFF6','--tg':'#E6F4FA','--tt':'#2B4D66','--sun':'#E87D66','--sat':'#2F86C4','--kick':'#2F86C4','--mtx':'#163A57','--abg':'rgba(255,255,255,.75)','--aic':'#2F6E9C','--tdbg':'linear-gradient(180deg,#fff 0 48%,#8FD0EF 48%)','--tdtx':'#163A57','--tdsh':'0 0 0 2px #2F86C4','--acc':'#2F86C4','--hmu':'#4C7A98','--gbg':'#fff','--gtx':'#1F3D55','--gmu':'#86A4B8','--gnum':'#1F6FAE','--gsh':'0 6px 14px -8px rgba(31,111,174,.45)','--ddbg':'#DDF2FA','--ddtx':'#1F6FAE','--ckb':'#C6DDE9','--ckbg':'#fff','--btx':'#fff','--bbtn':'#2F86C4','--bsh':'0 6px 14px -6px rgba(47,134,196,.6)','--tln':'#DDECF3','--tln2':'#EEF6FA','--tgbg':'#fff','--sh':'0 12px 26px -18px rgba(31,111,174,.5)'},
 band:()=>`<circle cx="292" cy="20" r="26" fill="#FFF3C4" opacity=".55"/><circle cx="292" cy="20" r="13" fill="#FFE59A"/>`+cloud(70,22,1.1,.9)+cloud(190,14,.8,.8)+gull(140,30,1)+gull(156,24,.8)+gull(236,38,.7)+waves(W,74,'#7CC4EA',4,48,.9)+waves(W,80,'#4FA6DA',4,40,.9),
 body:(h)=>waves(W,h-22,'#D5EEF8',5,64,.9)+waves(W,h-12,'#BFE4F4',5,52,.9),
 hero:(h)=>`<circle cx="312" cy="12" r="16" fill="#FFF3C4" opacity=".55"/><circle cx="312" cy="12" r="8" fill="#FFE59A"/>`+cloud(40,12,.7,.85)+cloud(200,10,.55,.75)+gull(130,12,.8)+gull(142,8,.6)+waves(W,h-30,'#7CC4EA',4,48,.85)+waves(W,h-22,'#4FA6DA',4,40,.85),
 hpt:'28px'},
snow:{grain:1,c:['#F08A8A','#8DB4F0','#8FD0B4','#EFCB76'],kick:'SNOWY NIGHT · 눈 오는 밤',
 v:{'--bbg':'linear-gradient(180deg,#27304D,#1B2238)','--hbg':'linear-gradient(180deg,#323C5E,#27304D)','--tx':'#E8EEF8','--mu':'rgba(232,238,248,.48)','--ln':'rgba(255,255,255,.07)','--tg':'rgba(255,255,255,.08)','--tt':'rgba(232,238,248,.88)','--sun':'#F29A9A','--sat':'#A9C6F2','--kick':'#A9C8F0','--mtx':'#FFFFFF','--abg':'rgba(255,255,255,.1)','--aic':'#E8EEF8','--tdbg':'#fff','--tdtx':'#1B2238','--tdsh':'0 0 0 3px rgba(169,200,240,.25),0 0 14px rgba(255,255,255,.45)','--acc':'#E85D5D','--hmu':'rgba(232,238,248,.55)','--gbg':'#F7FAFF','--gtx':'#1F2A44','--gmu':'#8A97AE','--gnum':'#1F2A44','--gsh':'0 6px 14px -8px rgba(0,0,0,.5)','--ddbg':'#27304D','--ddtx':'#fff','--ckb':'rgba(232,238,248,.3)','--ckm':'#1B2238','--btx':'#1F2A44','--bbtn':'#F7FAFF','--bsh':'0 0 0 1px #D5E2F4,0 6px 14px -6px rgba(255,255,255,.3)','--tln':'rgba(255,255,255,.09)','--tln2':'rgba(255,255,255,.04)','--sh':'0 14px 28px -16px rgba(16,20,36,.8)','--grain':'.1'},
 band:()=>stars(W,88,18,2)+flakes(W,88,26,6,.8)+snowcap(W,12),
 body:(h)=>flakes(W,h,34,17,.3)+`<path d="M0 ${h-26} Q90 ${h-46} 190 ${h-30} T${W} ${h-34}V${h}H0z" fill="#EAF1FB" opacity=".12"/>`+pines(W,h-14,3,'#EAF1FB',.08),
 hero:(h)=>stars(W,h,10,8)+flakes(W,h,12,12,.45)+snowcap(W,12),
 hpt:'32px'}
};


TM.orb = {grain: 1, kick: 'DEEP FOCUS', c: [],
 v: {'--bbg':'#F4EFE7','--hbg':'#EEE8DE','--tx':'#1B1A19','--mu':'#8C8378','--ln':'rgba(27,26,25,.07)','--tg':'rgba(27,26,25,.05)','--tt':'#3E3A35','--sun':'#E07A5F','--sat':'#7C6FB8','--kick':'#8C8378','--mtx':'#1B1A19','--abg':'rgba(27,26,25,.06)','--aic':'#1B1A19','--tdbg':'radial-gradient(circle at 40% 38%,#FFE6B8,#F7B37A 45%,#EE8B78)','--tdtx':'#1B1A19','--tdsh':'0 0 12px rgba(238,139,120,.65)','--acc':'#E98A6E','--hmu':'#8C8378','--gbg':'rgba(255,255,255,.72)','--gtx':'#1B1A19','--gmu':'#8C8378','--gnum':'#1B1A19','--gsh':'inset 0 0 0 1px rgba(27,26,25,.06)','--ddbg':'#1B1A19','--ddtx':'#fff','--ckb':'rgba(27,26,25,.25)','--btx':'#fff','--bbtn':'#1B1A19','--bsh':'0 6px 14px -6px rgba(27,26,25,.45)','--tln':'rgba(27,26,25,.09)','--tln2':'rgba(27,26,25,.04)','--sh':'0 12px 26px -18px rgba(27,26,25,.35)','--grain':'.12'},
 band: (h) => { h = h || 88; return `<defs><radialGradient id="obA" cx=".42" cy=".4" r=".5"><stop offset="0" stop-color="#FFE6B8"/><stop offset=".45" stop-color="#F7B37A"/><stop offset=".8" stop-color="#EE8B78" stop-opacity=".6"/><stop offset="1" stop-color="#EE8B78" stop-opacity="0"/></radialGradient><filter id="obF" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter></defs><circle cx="${W - 70}" cy="${h * .45}" r="58" fill="none" stroke="rgba(27,26,25,.1)" stroke-dasharray="3 4"/><circle cx="${W - 70}" cy="${h * .45}" r="44" fill="url(#obA)" filter="url(#obF)"/><circle cx="${W - 58}" cy="${h * .55}" r="18" fill="#B9A6E8" opacity=".45" filter="url(#obF)"/>`; },
 body: (h) => `<defs><radialGradient id="obB"><stop offset="0" stop-color="#F7B37A" stop-opacity=".22"/><stop offset="1" stop-color="#F7B37A" stop-opacity="0"/></radialGradient></defs><circle cx="40" cy="${h - 30}" r="120" fill="url(#obB)"/>`,
 hero: (h) => `<defs><radialGradient id="obH" cx=".42" cy=".4" r=".5"><stop offset="0" stop-color="#FFE6B8"/><stop offset=".45" stop-color="#F7B37A"/><stop offset=".8" stop-color="#EE8B78" stop-opacity=".55"/><stop offset="1" stop-color="#EE8B78" stop-opacity="0"/></radialGradient><filter id="obG" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter></defs><circle cx="${W - 40}" cy="18" r="66" fill="url(#obH)" filter="url(#obG)" opacity=".85"/><circle cx="${W - 40}" cy="18" r="84" fill="none" stroke="rgba(27,26,25,.09)" stroke-dasharray="3 4"/>`,
 hpt: '14px'};

const DV = {"lofi": {"--sgbg": "#2A283E", "--sgon": "#F0B470", "--sgtx": "#1D1C2A", "--sgoff": "rgba(236,229,244,.85)", "--pp": "#2C2A40", "--pl": "rgba(255,255,255,.075)", "--pm": "rgba(240,180,112,.35)", "--hole": "#F2F4F6", "--ink": "#ECE5F4", "--ink2": "rgba(236,229,244,.5)", "--hl": "#F0B470", "--chip": "rgba(255,255,255,.07)", "--chipon": "rgba(255,255,255,.16)", "--tape": "repeating-linear-gradient(45deg,rgba(240,180,112,.75) 0 5px,rgba(240,180,112,.45) 5px 10px)", "--tbbg": "#1F1E2D", "--tbtx": "rgba(236,229,244,.55)", "--tbon": "#F0B470"}, "cherry": {"--sgbg": "#FFE3EA", "--sgon": "#EC7A97", "--sgtx": "#fff", "--sgoff": "#A0606F", "--pp": "#FFFCFD", "--pl": "#F6DAE2", "--pm": "rgba(236,122,151,.45)", "--hole": "#F2F4F6", "--ink": "#4E3640", "--ink2": "#B98D9A", "--hl": "#E05F80", "--chip": "#FFF0F3", "--chipon": "#fff", "--tape": "repeating-linear-gradient(90deg,#F7B3C4 0 6px,#FBD3DD 6px 12px)", "--tbbg": "#fff", "--tbtx": "#C2899A", "--tbon": "#E05F80"}, "forest": {"--sgbg": "#634630", "--sgsh": "inset 0 -2px 0 #4A3322", "--sgon": "#F4E2BC", "--sgtx": "#4A3020", "--sgoff": "#E8D3AE", "--pp": "#FCF6EA", "--pl": "#E9DAB9", "--pm": "rgba(196,106,78,.45)", "--hole": "#F2F4F6", "--ink": "#4A3624", "--ink2": "#A48B6E", "--hl": "#B8662F", "--chip": "#F3E7CF", "--chipon": "#FFFBF2", "--tape": "repeating-linear-gradient(90deg,#8DB37A 0 6px,#A9C796 6px 12px)", "--tbbg": "#634630", "--tbtx": "rgba(246,230,200,.65)", "--tbon": "#FFD27A"}, "sea": {"--sgbg": "#DDF2FA", "--sgon": "#2F86C4", "--sgtx": "#fff", "--sgoff": "#3B6884", "--pp": "#FDFEFF", "--pl": "#D8ECF5", "--pm": "rgba(240,149,126,.5)", "--hole": "#F2F4F6", "--ink": "#1F3D55", "--ink2": "#86A4B8", "--hl": "#1F6FAE", "--chip": "#EAF6FB", "--chipon": "#fff", "--tape": "repeating-linear-gradient(90deg,#7CC4EA 0 4px,#fff 4px 8px)", "--tbbg": "#fff", "--tbtx": "#86A4B8", "--tbon": "#1F6FAE"}, "snow": {"--sgbg": "#27304D", "--sgon": "#F7FAFF", "--sgtx": "#1F2A44", "--sgoff": "rgba(232,238,248,.85)", "--pp": "#262F4A", "--pl": "rgba(255,255,255,.075)", "--pm": "rgba(232,93,93,.45)", "--hole": "#F2F4F6", "--ink": "#E8EEF8", "--ink2": "rgba(232,238,248,.5)", "--hl": "#A9C8F0", "--chip": "rgba(255,255,255,.07)", "--chipon": "rgba(255,255,255,.18)", "--tape": "repeating-linear-gradient(45deg,#E85D5D 0 5px,#F7FAFF 5px 10px)", "--tbbg": "#1B2238", "--tbtx": "rgba(232,238,248,.55)", "--tbon": "#fff"}, "orb": {"--sgbg": "rgba(27,26,25,.06)", "--sgon": "#1B1A19", "--sgtx": "#F4EFE7", "--sgoff": "#5E574F", "--pp": "#FBF8F3", "--pl": "rgba(27,26,25,.08)", "--pm": "rgba(233,138,110,.45)", "--hole": "#F2F4F6", "--ink": "#1B1A19", "--ink2": "#8C8378", "--hl": "#E98A6E", "--chip": "rgba(27,26,25,.05)", "--chipon": "#fff", "--tape": "repeating-linear-gradient(90deg,#F7B37A 0 6px,#FFE6B8 6px 12px)", "--tbbg": "#1B1A19", "--tbtx": "rgba(244,239,231,.55)", "--tbon": "#F7B37A"}};
// 책상 테마 플래너 색: DESK 표에서 만듦 (달력 띠 = 책상 그림)
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const deskBand = (k, bg) => (h) => `<defs><linearGradient id="dkf${k}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${bg}" stop-opacity=".92"/><stop offset=".45" stop-color="${bg}" stop-opacity=".55"/><stop offset="1" stop-color="${bg}" stop-opacity="0"/></linearGradient></defs><image href="img/${k}_wide.jpg" x="0" y="0" width="${W}" height="${h}" preserveAspectRatio="xMidYMid slice"/><rect width="${W}" height="${h}" fill="url(#dkf${k})"/>`;
DESK.forEach(t => {
  const d = !!t.dark, tx = t.tx, a = t.acc;
  TM[t.k] = { grain: d ? 1 : 0, c: t.c, kick: '',
    v: { '--bbg': t.p0, '--hbg': t.p1, '--tx': tx, '--mu': hexA(tx, .5), '--ln': hexA(tx, .08), '--tg': d ? 'rgba(255,255,255,.07)' : '#fff', '--tt': hexA(tx, .88), '--tgsh': d ? 'none' : `0 0 0 1px ${hexA(tx, .08)}`,
      '--sun': '#E07A6A', '--sat': d ? '#9EB3E6' : '#5F82C4', '--kick': a, '--mtx': tx, '--abg': d ? 'rgba(255,255,255,.08)' : '#fff', '--ash': d ? 'none' : `0 2px 6px -2px ${hexA(tx, .2)}`, '--aic': tx,
      '--tdbg': a, '--tdtx': d ? t.p0 : '#fff', '--tdsh': `0 0 0 3px ${hexA(a, .2)}`, '--acc': a, '--hmu': hexA(tx, .5), '--gbg': d ? 'rgba(255,255,255,.07)' : '#fff', '--gtx': tx, '--gmu': hexA(tx, .5), '--gnum': a,
      '--gsh': d ? 'inset 0 0 0 1px rgba(255,255,255,.06)' : `0 4px 12px -6px ${hexA(tx, .2)}`, '--ddbg': hexA(a, .16), '--ddtx': a, '--ckb': hexA(tx, .28), '--ckbg': d ? 'transparent' : '#fff', '--ckm': t.p0,
      '--btx': d ? t.p0 : '#fff', '--bbtn': a, '--bsh': `0 6px 14px -6px ${hexA(a, .6)}`, '--tln': hexA(tx, .09), '--tln2': hexA(tx, .04), '--tgbg': d ? 'rgba(255,255,255,.07)' : '#fff', '--sh': `0 12px 26px -18px ${d ? 'rgba(0,0,0,.8)' : hexA(tx, .35)}`, '--grain': d ? '.12' : '0' },
    band: deskBand(t.k, t.p1), body: () => '', hero: () => '', hpt: '14px' };
  DV[t.k] = { '--sgbg': d ? t.p0 : hexA(tx, .06), '--sgon': a, '--sgtx': d ? t.p0 : '#fff', '--sgoff': hexA(tx, .78), '--pp': d ? t.p1 : '#FFFFFF', '--pl': hexA(tx, .08), '--pm': hexA(a, .4), '--hole': '#F2F4F6',
    '--ink': tx, '--ink2': hexA(tx, .5), '--hl': a, '--chip': hexA(tx, .06), '--chipon': d ? 'rgba(255,255,255,.16)' : '#fff', '--tape': `repeating-linear-gradient(45deg,${hexA(a, .75)} 0 5px,${hexA(a, .45)} 5px 10px)`, '--tbbg': d ? t.p0 : '#fff', '--tbtx': hexA(tx, .55), '--tbon': a };
});
// 기본형 플래너·다이어리: 하얀 카드, 군더더기 없이 (오브 테마 + '기본' 보기)
TM.basic = { grain: 0, c: [], kick: 'MONTHLY · OCT',
  v: { '--bbg': '#FFFFFF', '--hbg': '#FFFFFF', '--tx': '#191F28', '--mu': '#8B95A1', '--ln': '#F2F4F6', '--tg': '#F4F5F7', '--tt': '#4E5968', '--tgsh': 'none',
    '--sun': '#F04452', '--sat': '#3182F6', '--kick': '#B0B8C1', '--mtx': '#191F28', '--abg': '#F2F4F6', '--ash': 'none', '--aic': '#4E5968',
    '--tdbg': '#1F2A44', '--lvbg': '#3182F6', '--tdtx': '#fff', '--tdsh': 'none', '--acc': '#1F2A44', '--hmu': '#8B95A1', '--wtx': '#191F28', '--gbg': '#F7F8FA', '--gtx': '#191F28', '--gmu': '#8B95A1', '--gnum': '#1F2A44', '--gsh': 'none',
    '--ddbg': '#fff', '--ddtx': '#1F2A44', '--ddsh': '0 0 0 1px #E5E8EB', '--ckb': '#D1D6DB', '--ckbg': '#fff', '--ckm': '#fff',
    '--btx': '#fff', '--bbtn': '#1F2A44', '--bsh': 'none', '--tln': '#EEF0F3', '--tln2': '#F6F7F9', '--tgbg': '#fff',
    '--sh': '0 1px 2px rgba(20,28,48,.03),0 6px 18px rgba(20,28,48,.04)', '--grain': '0' },
  band: () => '', body: () => '', hero: () => '', hpt: '14px' };
DV.basic = { '--sgbg': '#E5E8EB', '--sgon': '#FFFFFF', '--sgtx': '#191F28', '--sgoff': '#6B7684', '--pp': '#FFFFFF', '--pl': '#EEF0F3', '--pm': 'rgba(240,68,82,.22)', '--hole': '#F2F4F6',
  '--ink': '#191F28', '--ink2': '#8B95A1', '--hl': '#3182F6', '--chip': '#F2F4F6', '--chipon': '#fff', '--tape': 'repeating-linear-gradient(45deg,#C9D3E0 0 5px,#E3E8EF 5px 10px)', '--tbbg': '#1F2A44', '--tbtx': 'rgba(255,255,255,.55)', '--tbon': '#fff' };
const SV = (w, h, b) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${b}</svg>`;
const DSTK={
lofi:{img:'v2',cap:'비 오는 밤 공부방',s:[
 [SV(48,48,vinyl(24,24,22)),'right:22px;top:262px;transform:rotate(-8deg)'],
 [SV(40,44,`<path d="M10 4q-3 4 0 7t0 7M18 4q-3 4 0 7t0 7" stroke="#C9C4DD" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/><rect x="4" y="18" width="24" height="22" rx="5" fill="#E9A766"/><path d="M28 23h3a5 5 0 0 1 0 10h-3" fill="none" stroke="#E9A766" stroke-width="3.5"/><rect x="4" y="18" width="24" height="5" rx="2" fill="#F4C48E"/>`),'right:92px;top:300px;transform:rotate(6deg)'],
 [SV(30,30,`<path d="M20 3a12 12 0 1 0 7 20A10 10 0 0 1 20 3z" fill="#F7E2C0"/><circle cx="8" cy="7" r="1.4" fill="#F7E2C0"/><circle cx="25" cy="6" r="1" fill="#F7E2C0"/>`),'left:44px;top:328px;transform:rotate(-10deg)']]},
cherry:{img:'cherry',cap:'벚꽃 봄 공부방',s:[
 [SV(52,46,flower(16,18,14)+flower(36,26,11)+flower(22,36,8)),'right:18px;top:256px;transform:rotate(-6deg)'],
 [SV(34,30,`<path d="M17 28C4 19 1 12 4 7s10-5 13 1c3-6 10-6 13-1s0 12-13 21z" fill="#F08FA8"/><circle cx="10" cy="10" r="2.5" fill="#fff" opacity=".6"/>`),'right:100px;top:304px;transform:rotate(10deg)'],
 [SV(26,26,flower(13,13,12,'#FBC7D4','#F08FA8')),'left:44px;top:330px;transform:rotate(-10deg)']]},
forest:{img:'forest',cap:'숲속 오두막',s:[
 [SV(40,56,`<path d="M20 2V10" stroke="#3A2A1E" stroke-width="1.6"/><rect x="10" y="10" width="20" height="5" rx="1.5" fill="#3A2A1E"/><rect x="12" y="15" width="16" height="26" rx="2.5" fill="#FFCB6B"/><circle cx="20" cy="28" r="6" fill="#FFF0B8"/><path d="M12 15h16v26H12zM20 15v26" fill="none" stroke="#3A2A1E" stroke-width="1.8"/><rect x="9" y="41" width="22" height="5" rx="1.5" fill="#3A2A1E"/>`),'right:26px;top:254px;transform:rotate(-6deg)'],
 [SV(40,40,`<rect x="16" y="20" width="9" height="16" rx="3" fill="#F3E6CC"/><path d="M3 22a17 15 0 0 1 34 0z" fill="#D9584A"/><circle cx="12" cy="13" r="2.6" fill="#fff"/><circle cx="23" cy="9" r="2.2" fill="#fff"/><circle cx="29" cy="17" r="2" fill="#fff"/>`),'right:100px;top:302px;transform:rotate(8deg)'],
 [SV(30,36,pine(15,34,11,'#5F8A4E')),'left:44px;top:322px;transform:rotate(-8deg)']]},
sea:{img:'sea',cap:'바닷가 공부방',s:[
 [SV(48,48,(()=>{let d='';for(let k=0;k<5;k++){const a=(k*72-90)*Math.PI/180,b=((k*72-54))*Math.PI/180;d+=`${k?'L':'M'}${(24+Math.cos(a)*22).toFixed(1)} ${(26+Math.sin(a)*22).toFixed(1)}L${(24+Math.cos(b)*9).toFixed(1)} ${(26+Math.sin(b)*9).toFixed(1)}`}return `<path d="${d}z" fill="#F4A261" stroke="#F4A261" stroke-width="5" stroke-linejoin="round"/><circle cx="24" cy="18" r="1.6" fill="#fff" opacity=".7"/><circle cx="18" cy="27" r="1.4" fill="#fff" opacity=".7"/><circle cx="30" cy="27" r="1.4" fill="#fff" opacity=".7"/>`})()),'right:22px;top:256px;transform:rotate(-10deg)'],
 [SV(42,38,`<path d="M21 34L4 14a17 17 0 0 1 34 0z" fill="#FBD5C6"/><path d="M21 34L11 8M21 34L21 4M21 34L31 8M21 34L5 15M21 34L37 15" stroke="#E8A48C" stroke-width="1.3"/><rect x="16" y="32" width="10" height="5" rx="2" fill="#E8A48C"/>`),'right:100px;top:304px;transform:rotate(8deg)'],
 [SV(38,20,`<path d="M2 14q5-9 10 0t10 0t10 0" stroke="#4FA6DA" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M6 6q4-5 8 0" stroke="#7CC4EA" stroke-width="2.4" fill="none" stroke-linecap="round"/>`),'left:44px;top:330px;transform:rotate(-6deg)']]},
snow:{img:'snow',cap:'눈 오는 밤',s:[
 [SV(40,52,`<circle cx="20" cy="38" r="13" fill="#F7FAFF"/><circle cx="20" cy="17" r="9" fill="#F7FAFF"/><path d="M11 23h18v5H11z" fill="#E85D5D"/><path d="M24 26v9" stroke="#E85D5D" stroke-width="4"/><circle cx="17" cy="15" r="1.3" fill="#1F2A44"/><circle cx="23" cy="15" r="1.3" fill="#1F2A44"/><path d="M20 18l5 1.5-5 1z" fill="#F4A261"/><rect x="12" y="3" width="16" height="6" rx="2" fill="#1F2A44"/><rect x="9" y="8" width="22" height="3" rx="1.5" fill="#1F2A44"/>`),'right:26px;top:252px;transform:rotate(-6deg)'],
 [SV(36,36,`<g stroke="#A9C8F0" stroke-width="2.4" stroke-linecap="round">${[0,60,120].map(a=>`<path d="M18 3V33M18 9l-4-4M18 9l4-4M18 27l-4 4M18 27l4 4" transform="rotate(${a} 18 18)"/>`).join('')}</g>`),'right:100px;top:304px;transform:rotate(10deg)'],
 [SV(28,28,`<path d="M14 2l3.5 7.6 8.3.9-6.2 5.6 1.8 8.2L14 20l-7.4 4.3 1.8-8.2L2.2 10.5l8.3-.9z" fill="#F0CE7A"/>`),'left:44px;top:330px;transform:rotate(-10deg)']]}
};
const STICKERS = Object.values(DSTK).flatMap(o => o.s.map(x => x[0]));
const TAPES = [...new Set(Object.values(DV).map(v => v['--tape']))];
function plVars(el) { const th = TM[plKey()] || TM.lofi; for (const k in th.v) el.style.setProperty(k, th.v[k]); const dv = DV[plKey()] || DV.lofi; for (const k in dv) el.style.setProperty(k, dv[k]); el.classList.toggle('plgrain', !!th.grain); return th; }
const plSvg = (w, h, inner, cls = '') => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${inner}</svg>`;
function plDeco(el, fn, cls) { if (!el) return; const r = el.getBoundingClientRect(); W = Math.round(r.width) || 336; const h = Math.round(r.height) || 88; el.insertAdjacentHTML('afterbegin', plSvg(W, h, fn(h), cls || 'pbg')); }

// =========================================================
//  플래너 — 기입 화면
// =========================================================
function plansOf(k) { return (D.plans[k] = D.plans[k] || []); }
function cleanPlans(k) { if (D.plans[k]) { D.plans[k] = D.plans[k].filter(p => p.todos.length); if (!D.plans[k].length) delete D.plans[k]; } }
function renderDay() {
  if (R.dmode === 'diary') return renderDiary();
  const k = R.day, dt = kdate(k), dd = selDday();
  const sun = addDays(dt, -dt.getDay());
  const P = (D.plans[k] || []).filter(p => sub(p.sid)).sort((a, b) => { const ra = planRange(a), rb = planRange(b); return (ra ? toMin(ra.slice(0, 5)) : 2000) - (rb ? toMin(rb.slice(0, 5)) : 2000); });
  const all = P.reduce((a, p) => a + p.todos.length, 0), done = P.reduce((a, p) => a + p.todos.filter(t => t.done).length, 0);
  const vow = D.vows[k], gm = goalMin(k);
  screen.innerHTML = `<div class="scroll day" style="overflow:hidden"><div class="wrap">
    <div class="dh"><svg class="tap" data-act="back" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg><b>${dt.getMonth() + 1}월 ${dt.getDate()}일 ${WD[dt.getDay()]}요일</b><span class="tap" data-act="dday">${dd ? esc(dd.name) + ' ' + ddayText(dd.date, k) : 'D-day 설정'}</span></div>
    <div class="card phero" style="--hpt:${(TM[plKey()] || {}).hpt || '14px'}"><div class="week">${[0, 1, 2, 3, 4, 5, 6].map(i => { const x = addDays(sun, i), xk = dkey(x); return `<div class="tap${xk === k ? ' on' : ''}" data-day="${xk}">${WD[i]}<b class="num">${x.getDate()}</b><i style="${(D.plans[xk] || []).length || xk === k ? '' : 'visibility:hidden'}"></i></div>`; }).join('')}</div>
    <div class="goal">
      <div class="q tap" data-act="vow"><small>오늘의 다짐</small><p class="${vow && vow.text ? '' : 'ph'}">${vow && vow.text ? esc(vow.text) : '한 줄 다짐을 적어보세요'}</p></div>
      <div class="tm"><small>공부시간</small><b class="num" id="dayT">${hm(studiedSec(k))}<span>${gm ? ' / ' + Math.round(gm / 6) / 10 + 'h' : ''}</span></b></div>
    </div></div>
    ${segHtml()}
    <div class="card dmain">
      <div class="todo"><div class="h">할 일<span class="num">${done} / ${all}</span></div>
        ${P.map(p => { const s = sub(p.sid), pi = D.plans[k].indexOf(p), rg = planRange(p); return `<div class="sub" style="--l:${s.l};--sc:${s.c}">
          <div class="sn"><b>${esc(s.name)}</b><u class="num">${rg}</u></div>
          ${p.todos.map(t => `<div class="it${t.done ? ' done' : ''}"><div class="ck tap${t.done ? ' on' : ''}" style="--c:${s.c}" data-ck="${t.id}">${t.done ? CK : ''}</div><span class="tap" data-edit="${t.id}">${esc(t.t)}${t.kind === 'time' ? `<em class="tt num">${t.st}~${t.en}</em>` : ''}</span></div>`).join('')}
          <div class="add tap" data-addtodo="${pi}"><i>+</i>할 일 추가</div></div>`; }).join('')}
        <div class="addsub tap" data-act="addplan">+ 할 일 추가</div>
      </div>
      <div class="ttb"><div class="h">타임테이블<span>10분</span></div><div class="tgrid" id="tg"></div>
        <div class="legend"><span><i class="p"></i>계획</span><span><i></i>공부</span></div></div>
    </div></div></div>`;
  drawTimetable(k);
  const th = plVars(screen.querySelector('.day'));
  plDeco(screen.querySelector('.phero'), th.hero); plDeco(screen.querySelector('.dmain'), th.body);
}
// =========================================================
//  플래너 — 다이어리 (날짜별 저장)
// =========================================================
const segHtml = () => `<div class="psegrow"><div class="pseg"><div class="tap${R.dmode === 'diary' ? '' : ' on'}" data-dmode="plan"><svg viewBox="0 0 24 24"><path d="M5 7h14M5 12h14M5 17h9"/></svg>플래너</div><div class="tap${R.dmode === 'diary' ? ' on' : ''}" data-dmode="diary"><svg viewBox="0 0 24 24"><path d="M6 3.5h10.5a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6zM6 3.5v17M9.5 8h5.5M9.5 11.5h5.5"/></svg>다이어리</div></div>${plSwitch()}</div>`;
const DW = ['☀️', '☁️', '🌧️'], DM = ['🙂', '😐', '😢'];
const PENS = [['기본', ''], ['검정', '#2B2B2B'], ['파랑', '#2F6FB8'], ['빨강', '#D9534F'], ['초록', '#3E8E5E'], ['보라', '#7A5BC7']];
const PAPERS = [['line', '줄노트'], ['grid', '모눈'], ['dot', '도트'], ['plain', '무지']];
const DTOOLS = [['sticker', '스티커', '<path d="M5 4h10l4 4v12H5z"/><path d="M15 4v4h4"/><circle cx="10" cy="12" r="1"/><circle cx="14" cy="12" r="1"/><path d="M9.5 15.5q2.5 2 5 0"/>'],
  ['tape', '테이프', '<rect x="3" y="8" width="18" height="8" rx="1" transform="rotate(-12 12 12)"/><path d="M8 7.5l1.7 8M14 6.3l1.7 8"/>'],
  ['photo', '사진', '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 15l-5-4.5-8 8"/>'],
  ['pen', '펜', '<path d="M15.5 4.5l4 4L9 19l-5 1 1-5z"/><path d="M13.5 6.5l4 4"/>'],
  ['paper', '속지', '<path d="M4 20V6l8-3 8 3v14"/><path d="M4 10h16M4 15h16"/>']];
let dTool = 'sticker';
function diaryOf(k, make) { D.diary = D.diary || {}; if (!D.diary[k] && make) D.diary[k] = { text: '', w: null, m: null, pen: '', paper: 'line', items: [] }; return D.diary[k]; }
function cleanDiary(k) { const d = D.diary && D.diary[k]; if (d && !d.text && d.w == null && d.m == null && !d.pen && d.paper === 'line' && !d.items.length) delete D.diary[k]; }
function saveDiary(k) { cleanDiary(k); D._ts = Date.now(); const js = JSON.stringify(D); try { if (window.Android && Android.backup) Android.backup(js); } catch (e) { } try { localStorage.setItem(KEY, js); return true; } catch (e) { return false; } }
function dItemHtml(it, i) {
  const st = `left:${(it.x * 100).toFixed(2)}%;top:${(it.y * 100).toFixed(2)}%;transform:translate(-50%,-50%) rotate(${it.r}deg)`;
  if (it.t === 's') return `<div class="dit dstk" data-i="${i}" style="${st}">${STICKERS[it.i] || ''}</div>`;
  if (it.t === 't') return `<div class="dit dtape" data-i="${i}" style="${st};background:${TAPES[it.i] || TAPES[0]}"></div>`;
  return `<div class="dit dpol" data-i="${i}" style="${st}"><img src="${it.src}" alt=""><small>${esc(it.cap || '')}</small></div>`;
}
function renderDiary() {
  const k = R.day, dt = kdate(k), d = diaryOf(k) || { text: '', w: null, m: null, pen: '', paper: 'line', items: [] };
  const ttl = k === todayKey() ? '오늘의 일기' : `${dt.getMonth() + 1}월 ${dt.getDate()}일의 일기`;
  screen.innerHTML = `<div class="scroll day dmode" style="overflow:hidden"><div class="wrap">
    ${segHtml()}
    <div class="card diary pp-${d.paper || 'line'}" id="dc">
      <div class="lines"></div><div class="mg"></div><div class="holes">${'<i></i>'.repeat(6)}</div>
      <div class="dyh"><b>${ttl}</b><div class="ic" data-g="w">${DW.map((x, i) => `<span class="tap${d.w === i ? ' on' : ''}" data-v="${i}">${x}</span>`).join('')}</div><div class="ic" data-g="m">${DM.map((x, i) => `<span class="tap${d.m === i ? ' on' : ''}" data-v="${i}">${x}</span>`).join('')}</div></div>
      <textarea class="dtxt" id="dta" spellcheck="false" style="${d.pen ? 'color:' + d.pen : ''}">${esc(d.text || '')}</textarea>
      <div class="ditems" id="dit">${(d.items || []).map(dItemHtml).join('')}</div>
      <div class="tb2">${DTOOLS.map(([id, n, p]) => `<div class="tap${dTool === id ? ' on' : ''}" data-tool="${id}"><svg viewBox="0 0 24 24">${p}</svg>${n}</div>`).join('')}</div>
    </div></div></div>`;
  plVars(screen.querySelector('.day'));
  const dc = $('#dc'), ta = $('#dta');
  ta.oninput = () => { diaryOf(k, 1).text = ta.value; saveDiary(k); };
  dc.querySelectorAll('.ic').forEach(g => g.onclick = e => { const sp = e.target.closest('span'); if (!sp) return; const dd = diaryOf(k, 1), key = g.dataset.g, v = +sp.dataset.v; dd[key] = dd[key] === v ? null : v; saveDiary(k); g.querySelectorAll('span').forEach(x => x.classList.toggle('on', +x.dataset.v === dd[key])); });
  dc.querySelector('.tb2').onclick = e => { const t = e.target.closest('[data-tool]'); if (!t) return; dTool = t.dataset.tool; dc.querySelectorAll('.tb2 > div').forEach(x => x.classList.toggle('on', x === t)); diaryTool(k, dTool); };
  bindDiaryItems(k);
}
function addDiaryItem(k, it) {
  const d = diaryOf(k, 1); it.x = it.x || (.3 + Math.random() * .4); it.y = it.y || (.3 + Math.random() * .35); it.r = it.r != null ? it.r : Math.round(Math.random() * 16 - 8);
  d.items.push(it);
  if (!saveDiary(k)) { d.items.pop(); saveDiary(k); toast('저장 공간이 부족해요'); return; }
  renderDiary();
}
function bindDiaryItems(k) {
  const dc = $('#dc');
  dc.querySelectorAll('.dit').forEach(el => {
    el.onpointerdown = e => {
      e.preventDefault(); el.setPointerCapture(e.pointerId);
      const r = dc.getBoundingClientRect(), it = diaryOf(k, 1).items[+el.dataset.i];
      const sx = e.clientX, sy = e.clientY, ox = it.x, oy = it.y; let moved = false;
      el.onpointermove = ev => { const dx = ev.clientX - sx, dy = ev.clientY - sy; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true; if (!moved) return;
        it.x = Math.min(.97, Math.max(.03, ox + dx / r.width)); it.y = Math.min(.97, Math.max(.03, oy + dy / r.height)); el.style.left = (it.x * 100) + '%'; el.style.top = (it.y * 100) + '%'; };
      el.onpointerup = el.onpointercancel = () => { el.onpointermove = el.onpointerup = el.onpointercancel = null;
        if (moved) { saveDiary(k); return; }
        const nm = it.t === 's' ? '스티커' : it.t === 't' ? '테이프' : '사진';
        askConfirm(nm + '를 삭제하시겠습니까?', '', () => { const d = diaryOf(k, 1); d.items.splice(d.items.indexOf(it), 1); saveDiary(k); renderDiary(); }); };
    };
  });
}
function diaryTool(k, tool) {
  if (tool === 'sticker') {
    const w = openSheet(`${title('스티커')}<div class="ss">눌러서 붙이고, 끌어서 옮길 수 있어요</div><div class="dgrid">${STICKERS.map((x, i) => `<span class="tap" data-i="${i}">${x}</span>`).join('')}</div>`);
    w.querySelector('.dgrid').onclick = e => { const sp = e.target.closest('[data-i]'); if (!sp) return; closeSheet(); addDiaryItem(k, { t: 's', i: +sp.dataset.i }); };
  } else if (tool === 'tape') {
    const w = openSheet(`${title('마스킹 테이프')}<div class="ss">눌러서 붙이고, 끌어서 옮길 수 있어요</div><div class="dtapes">${TAPES.map((x, i) => `<span class="tap" data-i="${i}" style="background:${x}"></span>`).join('')}</div>`);
    w.querySelector('.dtapes').onclick = e => { const sp = e.target.closest('[data-i]'); if (!sp) return; closeSheet(); addDiaryItem(k, { t: 't', i: +sp.dataset.i }); };
  } else if (tool === 'photo') {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; const fr = new FileReader();
      fr.onload = () => { const img = new Image(); img.onload = () => { const M = 420, sc = Math.min(1, M / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        const dt = kdate(k); addDiaryItem(k, { t: 'p', src: cv.toDataURL('image/jpeg', .72), cap: `${dt.getMonth() + 1}.${dt.getDate()}` }); }; img.src = fr.result; };
      fr.readAsDataURL(f); };
    inp.click();
  } else if (tool === 'pen') {
    const d = diaryOf(k) || {};
    const w = openSheet(`${title('펜 색')}<div class="ss">일기 글씨 색을 골라요</div><div class="dpens">${PENS.map(([n, c]) => `<span class="tap${(d.pen || '') === c ? ' on' : ''}" data-c="${c}"><i style="background:${c || 'var(--ink)'}"></i>${n}</span>`).join('')}</div>`);
    plVars(w.querySelector('.sh'));
    w.querySelector('.dpens').onclick = e => { const sp = e.target.closest('[data-c]'); if (!sp) return; diaryOf(k, 1).pen = sp.dataset.c; saveDiary(k); closeSheet(); renderDiary(); };
  } else if (tool === 'paper') {
    const d = diaryOf(k) || {};
    const w = openSheet(`${title('속지')}<div class="ss">일기장 속지를 바꿔요</div><div class="dpaps">${PAPERS.map(([id, n]) => `<span class="tap${(d.paper || 'line') === id ? ' on' : ''}" data-p="${id}"><i class="pp-${id}"></i>${n}</span>`).join('')}</div>`);
    w.querySelector('.dpaps').onclick = e => { const sp = e.target.closest('[data-p]'); if (!sp) return; diaryOf(k, 1).paper = sp.dataset.p; saveDiary(k); closeSheet(); renderDiary(); };
  }
}
function drawTimetable(k) {
  const base = kdate(k).getTime(); // 0시부터 24시간
  const cells = new Array(24 * 6).fill(null);
  for (const { s, t } of dayTodos(k)) {
    if (t.kind !== 'time') continue;
    const a = toMin(t.st), b = a + durMin(t); // 자정을 넘는 부분은 다음 날 칸
    for (let m = a; m < b && m < 1440; m += 10) cells[Math.floor(m / 10)] = { c: s.c, o: .35 };
  }
  for (const { s, t } of dayTodos(dkey(addDays(kdate(k), -1)))) {
    if (t.kind !== 'time') continue;
    const b = toMin(t.st) + durMin(t) - 1440;
    for (let m = 0; m < b; m += 10) cells[Math.floor(m / 10)] = { c: s.c, o: .35 };
  }
  const done = new Array(cells.length).fill(0), dc = []; // 칸마다 공부한 비율 (짧은 공부도 칸 일부를 채움)
  for (const r of allSessions()) {
    const s = sub(r.sid) || (r.sid ? null : { c: '#B5BEC9' }); if (!s) continue; // 할 일 없이 한 자유 공부 = 회색
    for (let i = 0; i < cells.length; i++) { const cs = base + i * 600e3, ce = cs + 600e3; const ov = Math.min(ce, r.e) - Math.max(cs, r.s); if (ov > 0) { done[i] += ov / 600e3; dc[i] = s.c; } }
  }
  const rgba = (hx, a) => { const n = parseInt(hx.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
  const cell = i => {
    const x = cells[i], f = Math.min(1, done[i]);
    if (f >= .5) return `background:${rgba(dc[i], .9)}`;
    if (f > 0) { const p = Math.max(15, Math.round(f * 100)); return `background:linear-gradient(90deg,${rgba(dc[i], .9)} ${p}%,${x ? rgba(x.c, .35) : 'transparent'} ${p}%)`; }
    return x ? `background:${rgba(x.c, .35)}` : '';
  };
  let h = ''; for (let r = 0; r < 24; r++) { let c = ''; for (let j = 0; j < 6; j++) c += `<i style="${cell(r * 6 + j)}"></i>`; h += `<div class="r"><em class="num">${r}</em>${c}</div>`; }
  const tg = $('#tg'); if (tg) tg.innerHTML = h;
}

// =========================================================
//  스터디룸 — 오늘의 시간 할 일을 골라 공부
// =========================================================
let roomPick = null; // 'sid|tid'
function roomOptions() {
  // 오늘 플래너의 끝나지 않은 할 일만 (없으면 아무것도 안 뜸 → 타이머는 자유 공부로)
  return dayTodos(todayKey()).filter(x => !x.t.done).map(x => ({ key: x.s.id + '|' + x.t.id, label: x.t.t, s: x.s }));
}
function renderRoom() {
  const opts = roomOptions();
  const runF = D.running && D.running.tid && findTodo(D.running.tid);
  const runLabel = D.running ? runLabelOf(D.running) : '';
  if (roomPick !== 'free' && (!roomPick || !opts.find(o => o.key === roomPick))) { const lt = opts.find(o => o.key.endsWith('|' + D.lastTid)); roomPick = (lt || opts[0] || {}).key || null; }
  const po = opts.find(o => o.key === roomPick);
  const oc = screen.querySelector('.room .chipsd'), keepX = oc ? oc.scrollLeft : 0; // 할 일 칩 가로 스크롤 위치 유지
  const rk = curTheme().k;
  const pr = D.running && D.running.pomo, pb = !D.running && D.pbrk, pc = pcfg();
  const big = pr ? mmss((pr.end - Date.now()) / 1000) : pb ? mmss((pb.end - Date.now()) / 1000) : D.running ? hms((Date.now() - D.running.start) / 1000) : isPomo() ? mmss(pc.f * 60) : '0:00:00';
  const ready = !D.running && !pb && isPomo() && D.pomoD === todayKey() && (D.pomoN || 0) > 0;
  const subT = pb ? `${pb.long ? '긴 휴식' : '휴식'} 중 · 끝나면 진동으로 알려 드려요` : ready ? `휴식 끝 · ▶를 눌러 집중 ${D.pomoN + 1}/${pc.n} 시작` : (pr ? `집중 ${pr.i}/${pc.n} · ` : '') + (D.running ? esc(runLabel) : (po ? esc(po.label) : '자유 공부')) + ' · 오늘 ' + hms(studiedSec(todayKey()));
  const nowL = pb ? `${pb.long ? '긴 휴식' : '휴식'} 남은 시간` : pr ? `집중 ${pr.i}/${pc.n} 남은 시간 · ${esc(runLabel)}` : D.running ? '지금 · ' + esc(runLabel) : isPomo() ? '뽀모도로 집중' : '지금';
  screen.innerHTML = `<div class="scroll room${D.running ? ' run' : ''}" style="overflow:hidden"><div class="art"${isOrb(rk) ? '' : ` data-img="${myRoomImg(rk)}" style="background-image:url(${myRoomImg(rk)})"`}></div>${lvChip()}
    <div class="head"><span class="tt" style="color:#fff">스터디룸</span><div class="rvt">${[['me', '내 방'], ['group', '같이']].map(([k, n]) => `<span class="tap${(D.roomView || 'me') === k ? ' on' : ''}" data-rv="${k}">${n}</span>`).join('')}</div><div class="av tap" data-act="profile">${AV}</div></div>
    <div class="timer">
      ${D.running ? '' : `<div class="tmd"><div class="tms">${[['sw', '스톱워치'], ['pomo', '뽀모도로']].map(([k, n]) => `<span class="tap${(D.tmode || 'sw') === k ? ' on' : ''}" data-tm="${k}">${n}</span>`).join('')}</div>${isPomo() ? `<span class="tap pmc" data-act="pomocfg">집중 ${pc.f}분 · 휴식 ${pc.b}분 ›</span>` : ''}</div>`}
      ${D.running || !opts.length ? '' : `<div class="chipsd">${opts.map(o => `<span class="tap${o.key === roomPick ? ' on' : ''}" data-pick="${o.key}" style="--c:${o.s.c}"><i></i><em>${esc(o.label)}</em></span>`).join('')}</div>`}
      <div class="rowx"><div class="tx"><div class="sub" id="rmSub">${subT}</div>
        <div class="t num" id="rmT">${big}</div>
        <div class="dual"><div><small>오늘 총 공부</small><b class="num" id="rmTot">${hms(studiedSec(todayKey()))}</b></div><div><small id="rmNowL">${nowL}</small><b class="num" id="rmNow">${big}</b></div></div></div>
        <div class="pp tap" data-act="roomtoggle">${D.running ? PAUSE : '<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>'}</div></div>
      ${lockLine()}
    </div></div>`;
  const nc = screen.querySelector('.room .chipsd');
  if (nc) { nc.scrollLeft = keepX; const on = nc.querySelector('.on'); if (on) { const l = on.offsetLeft - nc.offsetLeft, r = l + on.offsetWidth; if (l < nc.scrollLeft) nc.scrollLeft = l - 8; else if (r > nc.scrollLeft + nc.clientWidth) nc.scrollLeft = r - nc.clientWidth + 8; } }
  drawOrbRoom();
  roomVidSync();
  if (window.roomTogether) roomTogether();
}
// 오브: 오늘 목표(없으면 3시간) 대비 공부한 만큼 자람
// v0.2.9: 뽀모도로일 때는 지금 집중 시간 진행만큼 커지고(휴식 중엔 다 큰 상태), 아니면 오늘 목표 대비 공부량만큼
function orbG() {
  const r = D.running;
  if (r && r.pomo) { const tot = r.pomo.end - r.start; return tot > 0 ? Math.max(0, Math.min(1, (Date.now() - r.start) / tot)) : 0; }
  if (!r && D.pbrk) return 1;
  if (!r && isPomo()) return 0;
  const tk = todayKey(), gm = goalMin(tk) || 180; return Math.min(1, studiedSec(tk) / (gm * 60));
}
function doneToday() { return dayTodos(todayKey()).filter(x => x.t.done).length; }
let _orbAt = 0;
function drawOrbRoom() {
  const k = curTheme().k, art = screen.querySelector('.room .art'); if (!art || !isOrb(k)) return;
  const w = art.clientWidth, h = art.clientHeight; if (!w || !h) return;
  const tm = screen.querySelector('.room .timer'), top = 64, bot = tm ? tm.offsetTop - 12 : h * .62;
  const rmax = Math.max(60, Math.min(w * .38, (bot - top) / 2 - 44)), cy = (top + bot) / 2 - 4;
  art.innerHTML = orbSvg(k, w, h, orbG(), { done: doneToday(), cy, rmax, kickY: Math.max(84, cy - rmax * 1.06 - 18), capY: cy + rmax * 1.06 + 26 });
  _orbAt = Date.now();
  orbAnim();
}
// 공부하는 동안 방이 바로 자라게: 그림과 'Lv.N까지 X분' 칩을 매초 맞춰 줌 (전에는 화면을 다시 그릴 때만 바뀌었음)
let _rmLv = 0;
const _pre = {};
function roomLive() {
  const rk = curTheme().k; if (!grows(rk) || !D.running) { _rmLv = 0; return; }
  const lv = realLv();
  if (_rmLv && lv > _rmLv && !(D.lvPrev > 0)) toast(`방이 Lv.${lv}로 자랐어요!`);
  _rmLv = lv;
  if (lv < 3) { const n = artName(rk, lv + 1); if (!_pre[n]) { _pre[n] = new Image(); _pre[n].src = `img/${n}.jpg`; } } // 다음 단계 그림 미리 받아 두기
  const art = screen.querySelector('.room .art'), img = myRoomImg(rk);
  if (art && art.dataset.img !== img) { art.dataset.img = img; art.style.backgroundImage = `url(${img})`; }
  roomVidSync();
  const c = screen.querySelector('.room .rlv');
  if (c) { const t = document.createElement('div'); t.innerHTML = lvChip(); const n = t.querySelector('.rlv'); if (n && n.innerHTML !== c.innerHTML) c.innerHTML = n.innerHTML; }
}
function tickRoom() {
  if (!D.running && D.pbrk) { const v = mmss((D.pbrk.end - Date.now()) / 1000); ['#rmT', '#rmNow'].forEach(x => { const e = $(x); if (e) e.textContent = v; }); return; }
  if (!D.running) return;
  if (D.running.pomo) { // 뽀모도로: 남은 집중 시간
    const v = mmss((D.running.pomo.end - Date.now()) / 1000); ['#rmT', '#rmNow'].forEach(x => { const e = $(x); if (e) e.textContent = v; });
    const tot = $('#rmTot'); if (tot) tot.textContent = hms(studiedSec(todayKey()));
    const u = $('#rmSub'); if (u) u.textContent = `집중 ${D.running.pomo.i}/${pcfg().n} · ${runLabelOf(D.running)} · 오늘 ${hms(studiedSec(todayKey()))}`;
    if (Date.now() - _orbAt > 5000) drawOrbRoom(); // 뽀모도로: 오브가 타이머 따라 자라게 자주 다시 그림
    roomLive(); return;
  }
  if (Date.now() - _orbAt > 30000) drawOrbRoom();
  const t = $('#rmT'); if (t) t.textContent = hms((Date.now() - D.running.start) / 1000);
  const tot = $('#rmTot'); if (tot) tot.textContent = hms(studiedSec(todayKey()));
  const nw = $('#rmNow'); if (nw) nw.textContent = hms((Date.now() - D.running.start) / 1000);
  const u = $('#rmSub'); if (u) { const f = D.running.tid && findTodo(D.running.tid); u.textContent = `${f ? f.t.t : runLabelOf(D.running)} · 오늘 ${hms(studiedSec(todayKey()))}`; }
  roomLive();
}

// =========================================================
//  상점 / 커뮤니티 (디자인 확정 전 — 준비 중)
// =========================================================
function renderShop() {
  const cur = curTheme().k;
  const BK = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
  const cat = CATS.find(c => c.k === R.shopCat);
  if (cat) {
    const list = cat.ks.map(k => THEMES.find(t => t.k === k));
    screen.innerHTML = `<div class="scroll soon shop"><div class="wrap">
      <div class="head shh" style="padding:0 4px"><button class="bk tap" data-act="shopback">${BK}</button><span class="tt">${cat.n} 테마</span>${diaChip()}<div class="av tap" data-act="profile">${AV}</div></div>
      <div class="cathero" style="--tone:${cat.tone};--ink:${cat.ink}"><b>${cat.n}</b><span>${cat.d}</span><em>${list.length}개 테마</em></div>
      <div class="thgrid">${list.map(t => `<div class="thc${t.k === cur ? ' on' : ''}"><div class="thimg" style="background-image:url(${roomImg(t.k)})${isOrb(t.k) ? ';background-position:center top' : ''}">${t.isNew ? '<u class="new">NEW</u>' : ''}</div>
        <div class="thb"><div><b>${t.n}</b>${owns(t.k) ? `<i class="price">${priceOf(t.k) ? '보유 중' : '무료'}</i>` : `<i class="price dp">${DIA}${diaFmt(priceOf(t.k))}</i>`}</div>${t.k === cur ? '<em>적용 중</em>' : owns(t.k) ? `<button class="tap" data-theme="${t.k}">적용하기</button>` : `<button class="tap buy" data-buy="${t.k}">구매하기</button>`}</div></div>`).join('')}</div>
    </div></div>`;
    return;
  }
  const ct = curTheme();
  screen.innerHTML = `<div class="scroll soon shop"><div class="wrap">
    <div class="head shh" style="padding:0 4px"><span class="tt">상점</span>${diaChip()}<div class="av tap" data-act="profile">${AV}</div></div>
    <div class="nowth"><div class="nimg" style="background-image:url(${isOrb(ct.k) ? roomImg(ct.k) : thImg(ct.k)})${isOrb(ct.k) ? ';background-position:center 40%' : ''}"></div><div><span>지금 적용 중</span><b>${ct.n}</b></div></div>
    <div class="sec"><b>테마 카테고리</b><span>원하는 분위기를 골라보세요</span></div>
    ${CATS.map(c => {
      const ts = c.ks.map(k => THEMES.find(t => t.k === k));
      const has = c.ks.includes(ct.k), nw = ts.some(t => t.isNew);
      return `<div class="catc tap" data-cat="${c.k}" style="--tone:${c.tone};--ink:${c.ink}">
        <div class="ccov n1">${[ts[0]].map(t => `<i style="background-image:url(${isOrb(t.k) ? roomImg(t.k) : thImg(t.k)})${isOrb(t.k) ? ';background-position:center 40%' : ''}"></i>`).join('')}</div>
        <div class="cb"><div><b>${c.n}${nw ? '<u class="new">NEW</u>' : ''}</b><span>${c.d}</span></div><div class="cr"><em>${ts.length}개${has ? ' · 적용 중' : ''}</em><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></div></div></div>`;
    }).join('')}
    ${window.shopItems ? shopItems() : ''}
  </div></div>`;
}
function diaChip() { return `<span class="diac tap" data-act="diacharge">${DIA}<b class="num">${diaFmt(D.dia)}</b><u>+</u></span>`; }
function buyTheme(k) { // 지금은 결제 없이 누르면 바로 구매 (다이아만 차감)
  const p = priceOf(k), t = THEMES.find(x => x.k === k); if (!t || owns(k)) return;
  if (D.dia < p) { toast(`다이아가 ${diaFmt(p - D.dia)}개 부족해요 · 위의 다이아를 눌러 충전(테스트)`); return; }
  askConfirm(`${esc(t.n)} 구매하시겠습니까?`, `다이아 ${diaFmt(p)}개를 사용해요`, () => {
    if (owns(k) || D.dia < p) return;
    D.dia -= p; D.owned.push(k); save('구매 버튼'); renderKeep(); toast(`${t.n} 구매 완료 · 다이아 ${diaFmt(p)}개 사용`);
  });
}
// 다시 그려도 보던 위치(스크롤) 그대로
function renderKeep() { const sc = (screen.querySelector('.scroll') || {}).scrollTop || 0; render(); const n = screen.querySelector('.scroll'); if (n) n.scrollTop = sc; }
// 다이아 상점 (결제 시스템 전: 누르면 바로 지급)
function sheetDiaShop() {
  const body = () => `<div class="dsbal">${DIA}<span>보유 다이아</span><b class="num">${diaFmt(D.dia)}</b></div>
    <div class="dslist">${SHOP.packs.map((pk, i) => `<div class="dsp tap" data-pack="${i}">
      <div class="dsi">${DIA}</div>
      <div class="dsn"><b class="num">${diaFmt(pk.n + pk.b)}개${pk.tag ? `<u>${pk.tag}</u>` : ''}</b>${pk.b ? `<span>${diaFmt(pk.n)} + 보너스 ${diaFmt(pk.b)}</span>` : '<span>기본</span>'}</div>
      <div class="dsw num">${pk.won.toLocaleString('ko-KR')}원</div></div>`).join('')}</div>
    <p class="dsnote">지금은 테스트 기간이라 실제 결제 없이 바로 지급돼요</p>`;
  openSheet(`${title('다이아 충전')}<div id="dsb">${body()}</div>`, w => {
    w.querySelector('#dsb').onclick = e => {
      const el = e.target.closest('[data-pack]'); if (!el) return;
      const pk = SHOP.packs[+el.dataset.pack], add = pk.n + pk.b;
      D.dia += add; save(`다이아 상점 ${diaFmt(add)}개 구매`);
      w.querySelector('#dsb').innerHTML = body(); renderKeep();
      toast(`다이아 ${diaFmt(add)}개를 받았어요`);
    };
  });
}
function renderSoon() {
  const shop = R.tab === 'shop';
  if (shop) return renderShop();
  const icon = shop ? TABS[3][2] : TABS[4][2];
  screen.innerHTML = `<div class="scroll soon"><div class="wrap">
    <div class="head" style="padding:0 4px"><span class="tt">${shop ? '상점' : '커뮤니티'}</span><div class="av tap" data-act="profile">${AV}</div></div>
    <div class="box"><svg viewBox="0 0 24 24">${icon}</svg><b>준비 중이에요</b><p>${shop ? '스터디룸을 꾸밀 아이템과 테마를<br>여기서 만나볼 수 있게 될 거예요.' : '함께 공부하는 친구들과<br>기록을 나누는 공간이 생길 거예요.'}</p></div>
  </div></div>`;
}

// =========================================================
//  화면 클릭 처리
// =========================================================
function toggleTodo(tid) { const f = findTodo(tid); if (!f) return; f.t.done = !f.t.done; save(); }
// 앱으로 돌아온 직후(사진 고르기 등)나 시트가 닫힌 직후의 엉뚱한 탭으로 테마가 바뀌지 않게 잠깐 막음
let tapGuard = 0;
const guardTaps = ms => { tapGuard = Math.max(tapGuard, Date.now() + ms); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) guardTaps(800); });
window.addEventListener('focus', () => guardTaps(800));
screen.addEventListener('click', e => {
  if (Date.now() < tapGuard && e.target.closest('[data-theme],[data-cat],[data-buy],[data-act="diacharge"]')) return;
  const by = e.target.closest('[data-buy]');
  if (by) { buyTheme(by.dataset.buy); return; }
  const lp = e.target.closest('[data-lvp]');
  if (lp) { D.lvPrev = +lp.dataset.lvp || 0; save(); render(); if (D.lvPrev) toast(`${D.lvPrev < 0 ? '쉬는 중' : '공부 중 Lv.' + D.lvPrev} 미리보기 · 실제를 누르면 돌아가요`); return; }
  const dm = e.target.closest('[data-dmode]');
  if (dm) { if (R.dmode !== dm.dataset.dmode) { R.dmode = dm.dataset.dmode; render(); } return; }
  const cb = e.target.closest('[data-cat]');
  if (cb) { R.shopCat = cb.dataset.cat; render(); screen.querySelector('.scroll') && (screen.querySelector('.scroll').scrollTop = 0); return; }
  const tb = e.target.closest('[data-theme]');
  if (tb) { if (!owns(tb.dataset.theme)) return; D.roomTheme = tb.dataset.theme; save('테마 적용 버튼'); renderKeep(); toast(curTheme().n + ' 테마를 적용했어요'); return; }
  const el = e.target.closest('[data-act],[data-day],[data-mon],[data-play],[data-ck],[data-hck],[data-edit],[data-addtodo],[data-pick],[data-tm],[data-cta],[data-launch]');
  if (!el) return;
  const ds = el.dataset;
  if (ds.act) {
    const a = ds.act;
    if (a === 'room') go('room');
    else if (a === 'plbasic') { D.plBasic = !D.plBasic; save(); render(); toast(D.plBasic ? '플래너·다이어리를 기본 디자인으로 봐요' : '플래너·다이어리에 테마를 적용했어요'); }
    else if (a === 'profile') { if (window.openPage) openPage('me'); else sheetProfile(); }
    else if (a === 'dday') sheetDday();
    else if (a === 'subjects') sheetSubjects();
    else if (a === 'newsub') sheetSubjectEdit(null);
    else if (a === 'today') openDay(todayKey());
    else if (a === 'back') { R.day = null; R.dmode = 'plan'; render(); }
    else if (a === 'shopback') { R.shopCat = null; render(); }
    else if (a === 'diacharge') sheetDiaShop();
    else if (a === 'vow') sheetVow();
    else if (a === 'lock') sheetLock();
    else if (a === 'addplan') sheetTodo(null);
    else if (a === 'lvinfo') toast(`오늘 목표 ${kdur(lvGoalSec() / 60)}${goalMin(todayKey()) ? '' : '(목표 없음 → 기본)'}의 40%면 Lv.2, 80%면 Lv.3 · 매일 Lv.1부터 다시 자라요`);
    else if (a === 'pomocfg') sheetPomo();
    else if (a === 'roomtoggle') {
      if (D.running) stopTimer();
      else if (roomPick && roomPick !== 'free') { const [sid, tid] = roomPick.split('|'); startTimer(sid, tid || null); }
      else startTimer(null, null); // 할 일 없이 자유 공부
      renderRoom();
    }
  } else if (ds.cta) {
    if (ds.cta === 'add') { openDay(todayKey()); sheetTodo(null); }
    else if (D.running && (ds.cta === 'free' || D.running.tid === ds.cta)) { stopTimer(); render(); }
    else { const f = findTodo(ds.cta); if (f) { startTimer(f.s.id, f.t.id); go('room'); } }
  } else if (ds.day) openDay(ds.day);
  else if (ds.mon) { R.calM += +ds.mon; if (R.calM < 0) { R.calM = 11; R.calY--; } if (R.calM > 11) { R.calM = 0; R.calY++; } renderCal(); }
  else if (ds.play) { if (D.running && D.running.tid === ds.play) { stopTimer(); render(); } else { const f = findTodo(ds.play); if (f) { startTimer(f.s.id, f.t.id); go('room'); } } }
  else if (ds.ck) { toggleTodo(ds.ck); renderDay(); }
  else if (ds.hck) { toggleTodo(ds.hck); renderHome(); }
  else if (ds.edit) sheetTodo(ds.edit);
  else if (ds.addtodo !== undefined) inlineAdd(el, +ds.addtodo);
  else if (ds.tm) { if ((D.tmode || 'sw') !== ds.tm) { D.tmode = ds.tm; if (D.pbrk) native('breakStop'); D.pbrk = null; save(); renderRoom(); if (ds.tm === 'pomo') native('askNotify'); } }
  else if (ds.pick) { roomPick = roomPick === ds.pick ? 'free' : ds.pick; renderRoom(); } // 고른 할 일을 다시 누르면 선택 해제 → 자유 공부
  else if (ds.launch) native('launchApp', ds.launch);
});
function inlineAdd(el, pi) { // 과목 아래에서 바로 적는 체크 할 일
  if (el.querySelector('input')) return;
  el.innerHTML = '<i>+</i><input maxlength="40" placeholder="할 일을 적고 완료">';
  const inp = el.querySelector('input'); inp.focus();
  let done = false;
  const commit = again => { if (done) return; done = true; const v = inp.value.trim(); if (v) { D.plans[R.day][pi].todos.push({ id: uid(), t: v, done: false, kind: 'check' }); save(); } renderDay(); if (v && again) { const n = document.querySelector(`[data-addtodo="${pi}"]`); if (n) inlineAdd(n, pi); } };
  inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); commit(true); } });
  inp.addEventListener('blur', () => setTimeout(() => commit(false), 50));
}

// =========================================================
//  바텀시트
// =========================================================
let sheetStack = [];
function openSheet(html, onMount) {
  closeSheet(true);
  const w = document.createElement('div'); w.className = 'shw';
  w.innerHTML = `<div class="dim"></div><div class="sh"><div class="hd"></div>${html}</div>`;
  $('#sheets').appendChild(w); sheetStack.push(w);
  w.querySelector('.dim').onclick = () => closeSheet();
  w.querySelectorAll('[data-close]').forEach(x => x.onclick = () => closeSheet());
  requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('open')));
  if (onMount) onMount(w);
  return w;
}
function closeSheet(instant) {
  const w = sheetStack.pop(); if (!w) return false; guardTaps(400);
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  if (instant) w.remove(); else { w.classList.remove('open'); setTimeout(() => w.remove(), 260); }
  return true;
}
const title = t => `<div class="tl"><b>${t}</b><span class="tap" data-close>${XI}</span></div>`;

// ----- 할 일 추가 / 수정 (플래너) -----
// 종류: 시간 할 일(시작~종료, 홈에서 ▶로 공부) / 체크 할 일(체크만으로 완료)
function sheetTodo(tid, preSid, draft) {
  const k = R.day || todayKey(), P = plansOf(k);
  const f = tid ? findTodo(tid) : null, edit = f ? f.t : null;
  let sel = edit ? f.s.id : (preSid || (draft && draft.sel) || (subs()[0] || {}).id || null);
  let kind = edit ? edit.kind : (draft && draft.kind) || 'time';
  let text = edit ? edit.t : (draft && draft.text) || '';
  const T = dayTodos(k).filter(x => x.t.kind === 'time' && (!edit || x.t.id !== edit.id));
  const lastEnd = T.length ? Math.max(...T.map(x => toMin(x.t.en))) : 540;
  let st = edit && edit.kind === 'time' ? toMin(edit.st) : Math.min(lastEnd, 1380), en = edit && edit.kind === 'time' ? toMin(edit.en) : Math.min(st + 60, 1430);
  let field = 'en';
  const w = openSheet(`${title(edit ? '할 일 수정' : '할 일 추가')}<div style="height:12px"></div>
    <div class="lb lbx">테마<span class="tap" id="pedit">편집</span></div><div class="chips" id="pch"></div>
    <div class="lb">할 일</div><div class="form" style="padding:0;background:none;margin-bottom:18px"><div class="f"><input id="ptd" maxlength="40" placeholder="예) 미적분 p.112~128" value="${esc(text)}"></div></div>
    <div class="lb">종류</div><div class="seg" id="pkind"><span class="tap" data-k="time">시간 정해서 공부</span><span class="tap" data-k="check">체크만 하기</span></div>
    <div id="ptime">
      <div class="lb">공부할 시간</div>
      <div class="tmr"><div class="tf tap" data-f="st"><small>시작</small><b class="num" id="pst"></b></div><em>~</em><div class="tf tap" data-f="en"><small>종료</small><b class="num" id="pen"></b></div></div>
      <div class="wh"><div class="band"></div><div class="col" id="wH"></div><div class="colon">:</div><div class="col" id="wM"></div></div>
      <div class="dur" id="pdur"></div>
    </div>
    <div class="dur" id="pchk" style="margin:-4px 0 18px">홈 화면에 체크칸으로 떠요</div>
    <div class="btns">${edit ? '<div class="btn red tap" id="pdel">삭제</div>' : ''}<div class="btn tap" id="pok">${edit ? '저장' : '추가하기'}</div></div>`);
  const ptd = w.querySelector('#ptd');
  let editing = false;
  const chips = () => {
    w.querySelector('#pedit').textContent = editing ? '완료' : '편집';
    w.querySelector('#pch').innerHTML = editing
      ? (subs().map(s => `<div class="c tap cdel" data-s="${s.id}" style="--c:${s.c};--l:${s.l}"><i></i>${esc(s.name)}<b>×</b></div>`).join('') || '<div class="dur" style="margin:0">테마가 없어요</div>')
      : subs().map(s => `<div class="c tap${s.id === sel ? ' on' : ''}" data-s="${s.id}" style="--c:${s.c};--l:${s.l}"><i></i>${esc(s.name)}</div>`).join('') + '<div class="c new tap" data-s="__new">+ 새 테마</div>';
  };
  chips();
  w.querySelector('#pedit').onclick = () => { editing = !editing; chips(); };
  w.querySelector('#pch').onclick = e => {
    const c = e.target.closest('[data-s]'); if (!c) return;
    if (editing) {
      const id = c.dataset.s, sb = sub(id); if (!sb) return;
      askConfirm(`'${esc(sb.name)}' 테마를 삭제하시겠습니까?`, '오늘부터의 할 일만 지워지고, 지난 기록은 그대로 남아요', () => {
        removeSub(id);
        if (sel === id) sel = (subs()[0] || {}).id || null;
        chips(); upd(); render(); toast('테마를 삭제했어요');
      });
      return;
    }
    if (c.dataset.s === '__new') { const dr = { text: ptd.value.trim(), kind }; sheetSubjectEdit(null, ns => { const back = R.day; sheetTodo(null, ns, dr); }); return; }
    sel = c.dataset.s; chips(); upd();
  };
  const H = w.querySelector('#wH'), M = w.querySelector('#wM');
  H.innerHTML = Array.from({ length: 24 }, (_, i) => `<div>${pad(i)}</div>`).join('');
  M.innerHTML = [0, 10, 20, 30, 40, 50].map(m => `<div>${pad(m)}</div>`).join('');
  const hl = (col, idx) => [...col.children].forEach((c, i) => c.className = i === idx ? 'on' : Math.abs(i - idx) === 1 ? 's1' : '');
  const valid = () => !!(sel && ptd.value.trim() && (kind === 'check' || en > st));
  function upd() {
    w.querySelectorAll('#pkind span').forEach(x => x.classList.toggle('on', x.dataset.k === kind));
    w.querySelector('#ptime').style.display = kind === 'time' ? '' : 'none';
    w.querySelector('#pchk').style.display = kind === 'check' ? '' : 'none';
    w.querySelector('#pst').textContent = fromMin(st); w.querySelector('#pen').textContent = fromMin(en);
    w.querySelectorAll('.tf').forEach(t => t.classList.toggle('on', t.dataset.f === field));
    const d = en - st, el = w.querySelector('#pdur');
    el.className = 'dur' + (d <= 0 ? ' err' : '');
    el.innerHTML = d > 0 ? `총 <b>${kdur(d)}</b> · 홈 화면에서 ▶로 바로 공부해요` : `<b>종료 시간이 시작보다 늦어야 해요</b>`;
    w.querySelector('#pok').classList.toggle('dis', !valid());
  }
  let lock = false;
  function setWheel() { lock = true; const v = field === 'st' ? st : en; const hi = Math.floor(v / 60), mi = Math.floor(v % 60 / 10); H.scrollTop = hi * 40; M.scrollTop = mi * 40; hl(H, hi); hl(M, mi); setTimeout(() => lock = false, 120); }
  const onScroll = () => {
    const hi = Math.max(0, Math.min(23, Math.round(H.scrollTop / 40))), mi = Math.max(0, Math.min(5, Math.round(M.scrollTop / 40)));
    hl(H, hi); hl(M, mi); if (lock) return;
    const v = hi * 60 + mi * 10; if (field === 'st') st = v; else en = v; upd();
  };
  H.addEventListener('scroll', onScroll); M.addEventListener('scroll', onScroll);
  [H, M].forEach(col => col.addEventListener('click', e => { const i = [...col.children].indexOf(e.target); if (i >= 0) col.scrollTo({ top: i * 40, behavior: 'smooth' }); }));
  w.querySelectorAll('.tf').forEach(t => t.onclick = () => { field = t.dataset.f; upd(); setWheel(); });
  w.querySelector('#pkind').onclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; kind = x.dataset.k; upd(); if (kind === 'time') requestAnimationFrame(setWheel); };
  ptd.oninput = upd; ptd.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); ptd.blur(); } };
  requestAnimationFrame(() => { upd(); if (kind === 'time') setWheel(); });
  w.querySelector('#pok').onclick = () => {
    if (!valid()) { toast(!ptd.value.trim() ? '할 일을 적어주세요' : !sel ? '테마를 골라주세요' : '시간을 확인해 주세요'); return; }
    const data = { t: ptd.value.trim(), kind, st: kind === 'time' ? fromMin(st) : null, en: kind === 'time' ? fromMin(en) : null };
    let target = P.find(p => p.sid === sel); if (!target) { target = { sid: sel, todos: [] }; P.push(target); }
    if (edit) {
      Object.assign(edit, data);
      if (f.p !== target) { f.p.todos.splice(f.p.todos.indexOf(edit), 1); target.todos.push(edit); if (D.running && D.running.tid === edit.id) D.running.sid = sel; }
    } else target.todos.push(Object.assign({ id: uid(), done: false }, data));
    cleanPlans(k); save(); closeSheet(); render();
  };
  const del = w.querySelector('#pdel');
  if (del) del.onclick = () => {
    askConfirm('할 일을 삭제하시겠습니까?', esc(edit.t), () => {
      if (D.running && D.running.tid === edit.id) stopTimer(true);
      f.p.todos.splice(f.p.todos.indexOf(edit), 1); cleanPlans(f.k); save(); closeSheet(); render(); toast('할 일을 삭제했어요');
    });
  };
}

// ----- D-day 설정 -----
function sheetDday(editId) {
  const tk = todayKey();
  const ed = editId ? D.ddays.find(x => x.id === editId) : null;
  const list = D.ddays.slice().sort((a, b) => a.date.localeCompare(b.date));
  const w = openSheet(`${title('D-day 설정')}<div class="ss">플래너 위에 보여줄 D-day를 하나 골라주세요</div>
    ${list.map(x => { const dt = kdate(x.date); return `<div class="dit tap${x.id === D.ddSel ? ' on' : ''}${x.date < tk ? ' past' : ''}" data-id="${x.id}"><div class="rd"></div><div class="dtx"><b>${esc(x.name)}</b><span class="num">${x.date.replace(/-/g, '.')} (${WD[dt.getDay()]})</span></div><span class="ddc num">${ddayText(x.date, tk)}</span><span class="tap" data-edit="${x.id}">${PEN}</span></div>`; }).join('')}
    <div class="lb" style="margin-top:16px">${ed ? 'D-day 수정' : '새 D-day'}</div>
    <div class="form"><div class="frow"><div class="f" style="flex:1.3"><small>이름</small><input id="dn" maxlength="12" placeholder="예) 토익 시험" value="${ed ? esc(ed.name) : ''}"></div><div class="f"><small>날짜</small><input id="dt" type="date" class="num" value="${ed ? ed.date : dkey(addDays(new Date(), 30))}"></div></div></div>
    <div class="btns">${ed ? '<div class="btn red tap" id="ddel">삭제</div>' : ''}<div class="btn tap" id="dok">저장</div></div>`);
  w.querySelectorAll('.dit').forEach(r => r.onclick = e => {
    const ee = e.target.closest('[data-edit]'); if (ee) { sheetDday(ee.dataset.edit); return; }
    D.ddSel = r.dataset.id; save(); closeSheet(); render();
  });
  w.querySelector('#dok').onclick = () => {
    const n = w.querySelector('#dn').value.trim(), d = w.querySelector('#dt').value;
    if (!n || !d) { if (list.length && !n && !ed) { closeSheet(); return; } toast('이름과 날짜를 입력해 주세요'); return; }
    if (ed) { ed.name = n; ed.date = d; } else { const x = { id: uid(), name: n, date: d }; D.ddays.push(x); D.ddSel = x.id; }
    save(); closeSheet(); render();
  };
  const del = w.querySelector('#ddel');
  if (del) del.onclick = () => askConfirm('D-day를 삭제하시겠습니까?', esc(ed.name), () => { D.ddays = D.ddays.filter(x => x.id !== ed.id); if (D.ddSel === ed.id) D.ddSel = (D.ddays[0] || {}).id || null; save(); sheetDday(); render(); });
}

// ----- 오늘의 다짐 -----
function sheetVow() {
  const k = R.day || todayKey(), dt = kdate(k), cur = D.vows[k] || { text: '', emo: '' };
  const EMO = ['✏️', '🔥', '💪', '📚', '☕', '🌙', '🍀'];
  const past = Object.keys(D.vows).filter(x => x !== k && D.vows[x].text).sort().reverse().slice(0, 3);
  let emo = cur.emo || '';
  const base = cur.emo && cur.text.endsWith(' ' + cur.emo) ? cur.text.slice(0, -(cur.emo.length + 1)) : cur.text;
  const w = openSheet(`${title('오늘의 다짐')}<div class="ss">${dt.getMonth() + 1}월 ${dt.getDate()}일 ${WD[dt.getDay()]}요일 · 짧게 한 줄로 적어보세요</div>
    <div class="inp"><textarea id="vt" rows="2" maxlength="30" placeholder="예) 오답노트 미루지 말기">${esc(base)}</textarea><small class="num" id="vc"></small></div>
    <div class="emo" id="ve">${EMO.map(x => `<span class="tap${x === emo ? ' on' : ''}">${x}</span>`).join('')}</div>
    ${past.length ? `<div class="lb">지난 다짐</div><div class="rec">${past.map(x => `<div class="tap" data-v="${x}">${esc(D.vows[x].text)}<span>${+x.slice(5, 7)}.${x.slice(8)}</span></div>`).join('')}</div>` : ''}
    <div class="tg">홈 화면에도 보여주기<div class="sw tap${D.vowHome ? ' on' : ''}" id="vsw"></div></div>
    <div class="btn tap" id="vok">저장</div>`);
  const ta = w.querySelector('#vt'), vc = w.querySelector('#vc');
  const cnt = () => vc.textContent = `${ta.value.length} / 30`; cnt(); ta.oninput = cnt;
  w.querySelector('#ve').onclick = e => { const s = e.target.closest('span'); if (!s) return; emo = emo === s.textContent ? '' : s.textContent; w.querySelectorAll('#ve span').forEach(x => x.classList.toggle('on', x.textContent === emo)); };
  w.querySelectorAll('[data-v]').forEach(r => r.onclick = () => { const v = D.vows[r.dataset.v]; ta.value = v.emo && v.text.endsWith(' ' + v.emo) ? v.text.slice(0, -(v.emo.length + 1)) : v.text; emo = v.emo || ''; cnt(); w.querySelectorAll('#ve span').forEach(x => x.classList.toggle('on', x.textContent === emo)); });
  const sw = w.querySelector('#vsw'); sw.onclick = () => sw.classList.toggle('on');
  w.querySelector('#vok').onclick = () => {
    const t = ta.value.trim();
    if (t) D.vows[k] = { text: emo ? `${t} ${emo}` : t, emo }; else delete D.vows[k];
    D.vowHome = sw.classList.contains('on'); save(); closeSheet(); render();
  };
}

// ----- 과목 관리 (홈 > 편집) -----
function sheetSubjects() {
  const w = openSheet(`${title('테마 관리')}<div class="ss">플래너에서 쓸 테마와 색을 정해주세요</div>
    ${subs().map(s => `<div class="srow tap" data-s="${s.id}" style="--c:${s.c}"><i></i><b>${esc(s.name)}</b>${PEN}</div>`).join('')}
    <div class="dadd tap" id="snew">+ 새 테마</div>
    <div class="btn tap" data-close>완료</div>`);
  w.querySelectorAll('[data-s]').forEach(r => r.onclick = () => sheetSubjectEdit(r.dataset.s, null, true));
  w.querySelector('#snew').onclick = () => sheetSubjectEdit(null, null, true);
}
function sheetSubjectEdit(id, after, back) {
  const s = id ? sub(id) : null;
  const usedC = new Set(subs().map(x => x.c));
  let ci = s ? Math.max(0, PALETTE.findIndex(p => p[0] === s.c)) : Math.max(0, PALETTE.findIndex(p => !usedC.has(p[0])));
  let goal = s ? s.goal : 60;
  const w = openSheet(`${title(s ? '테마 수정' : '새 테마')}<div style="height:12px"></div>
    <div class="lb">이름</div><div class="form" style="padding:0;background:none;margin-bottom:18px"><div class="f"><input id="sn" maxlength="10" placeholder="예) 사회탐구" value="${s ? esc(s.name) : ''}"></div></div>
    <div class="lb">색</div><div class="pal" id="sp">${PALETTE.map((p, i) => `<span class="tap${i === ci ? ' on' : ''}" style="--c:${p[0]}"></span>`).join('')}</div>
    <div class="btns">${s ? '<div class="btn red tap" id="sdel">삭제</div>' : ''}<div class="btn tap" id="sok">저장</div></div>`);
  w.querySelector('#sp').onclick = e => { const x = e.target.closest('span'); if (!x) return; ci = [...x.parentNode.children].indexOf(x); w.querySelectorAll('#sp span').forEach((y, i) => y.classList.toggle('on', i === ci)); };
  w.querySelector('#sok').onclick = () => {
    const n = w.querySelector('#sn').value.trim(); if (!n) { toast('테마 이름을 입력해 주세요'); return; }
    let nid;
    if (s) { s.name = n; s.c = PALETTE[ci][0]; s.l = PALETTE[ci][1]; s.goal = goal; nid = s.id; }
    else { nid = uid(); D.subjects.push({ id: nid, name: n, c: PALETTE[ci][0], l: PALETTE[ci][1], goal }); }
    save(); closeSheet(true);
    if (after) after(nid); else if (back) sheetSubjects();
    render();
  };
  const del = w.querySelector('#sdel');
  if (del) del.onclick = () => {
    askConfirm(`'${esc(s.name)}' 테마를 삭제하시겠습니까?`, '오늘부터의 할 일만 지워지고, 지난 기록은 그대로 남아요', () => {
      removeSub(s.id); closeSheet(true); if (back) sheetSubjects(); render(); toast('테마를 삭제했어요');
    });
  };
}

// ----- 프로필 -----
function sheetProfile() {
  const total = D.sessions.reduce((a, r) => a + (r.e - r.s), 0) / 1000;
  const w = openSheet(`${title('내 정보')}<div class="ss">기록은 이 기기 안에만 저장돼요</div>
    <div class="srow"><b>지금까지 공부한 시간</b><span class="num">${kdur(total / 60)}</span></div>
    <div class="srow"><b>연속 공부</b><span>${streak()}일</span></div>
    <div class="srow tap" id="pphoto"><b>프로필 사진</b><span class="pph">${myPhoto() ? `<img src="${myPhoto()}" alt="">` : '없음'}</span>${PEN}</div>
    <div class="srow tap" id="pnick"><b>닉네임</b><span>${esc((D.me && D.me.name) || '정하지 않음')}</span>${PEN}</div>
    <div class="srow tap" id="psub"><b>테마 관리</b><span>${subs().length}개</span>${PEN}</div>
    ${window.Android && window.Android.lockInfo ? `<div class="srow tap" id="plock"><b>앱 잠금 · 허용 앱</b><span>${lockState().text}</span>${PEN}</div>` : ''}
    <div class="srow tap" id="verRow"><b>앱 버전</b><span>${APPV}</span></div>
    <div style="height:10px"></div>
    <div class="btns"><div class="btn red tap" id="reset" style="flex:1">기록 초기화</div><div class="btn tap" data-close>닫기</div></div>`);
  w.querySelector('#psub').onclick = () => sheetSubjects();
  w.querySelector('#pnick').onclick = () => sheetNick();
  w.querySelector('#pphoto').onclick = () => sheetPhoto();
  const pl = w.querySelector('#plock'); if (pl) pl.onclick = () => sheetLock();
  w.querySelector('#verRow').onclick = () => sheetLog();
  const r = w.querySelector('#reset');
  r.onclick = () => askConfirm('모든 기록을 삭제하시겠습니까?', '삭제한 기록은 되돌릴 수 없어요', () => { localStorage.removeItem(KEY); D = defaults(); save(); closeSheet(); go('home'); toast('모든 기록을 지웠어요'); });
}

function pickPhoto() { // 갤러리에서 고르고 가운데를 정사각형으로 잘라 256px로 줄여 이 기기에 저장
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; const fr = new FileReader();
    fr.onload = () => { const img = new Image(); img.onload = () => { const m = Math.min(img.width, img.height), S = Math.min(256, m), cv = document.createElement('canvas'); cv.width = cv.height = S;
      cv.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, S, S);
      if (!D.me) D.me = { id: 'u_' + uid(), name: '' }; D.me.photo = cv.toDataURL('image/jpeg', .82); save(); closeSheet(); render(); toast('프로필 사진을 바꿨어요'); }; img.src = fr.result; };
    fr.readAsDataURL(f); };
  inp.click();
}
function sheetPhoto() {
  if (!myPhoto()) return pickPhoto();
  const w = openSheet(`${title('프로필 사진')}<div class="pbig"><img src="${myPhoto()}" alt=""></div><div class="btns"><div class="btn red tap" id="phdel" style="flex:1">사진 삭제</div><div class="btn tap" id="phnew" style="flex:1">새 사진 고르기</div></div>`);
  w.querySelector('#phnew').onclick = () => pickPhoto();
  w.querySelector('#phdel').onclick = () => askConfirm('프로필 사진을 삭제하시겠습니까?', '기본 아이콘으로 돌아가요', () => { delete D.me.photo; save(); closeSheet(); render(); toast('프로필 사진을 지웠어요'); });
}

// ----- 앱 잠금 (안드로이드 앱에서만) -----
// 공부 중에는 허용한 앱만 쓸 수 있고, 그 밖의 앱(홈 화면 포함)을 열면 "공부 중" 화면이 덮어요.
// 권한이 없거나 잠금을 끄면: 앱을 나가는 순간 공부가 멈춰요.
let APPS = null, lockSheetRefresh = null;
const LOCKI = '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>';
function lockInfo() { try { return JSON.parse(window.Android.lockInfo()); } catch (e) { return null; } }
function lockState() {
  const L = lockInfo(); if (!L) return { L: null, text: '' };
  const ready = L.usage && L.overlay;
  return { L, ready, text: !L.on ? '꺼짐' : ready ? `켜짐 · 허용 앱 ${L.allowed.length}개` : '권한 필요' };
}
function loadApps(cb) {
  if (APPS) return cb(APPS);
  window.onApps = a => { APPS = a; cb(a); };
  native('listApps');
}
function lockLine() {
  if (!window.Android || !window.Android.lockInfo) return '';
  const st = lockState(); if (!st.L) return '';
  let apps = '';
  if (D.running && st.L.on && st.ready && st.L.allowed.length) {
    if (!APPS) loadApps(() => { if (R.tab === 'room') renderRoom(); });
    else apps = `<div class="lkapps">${APPS.filter(a => st.L.allowed.includes(a.p)).map(a => `<span class="tap" data-launch="${esc(a.p)}"><img src="${a.i}" alt="">${esc(a.n)}</span>`).join('')}</div>`;
  }
  const msg = !st.L.on ? '앱 잠금 꺼짐 · 앱을 나가면 공부가 멈춰요' : st.ready ? `앱 잠금 · 허용 앱 ${st.L.allowed.length}개` : '앱 잠금 권한을 허용해 주세요';
  return `${apps}<div class="lkln tap" data-act="lock">${LOCKI}<span>${msg}</span><b>›</b></div>`;
}
function sheetLock() {
  let L = lockInfo(); if (!L) return;
  const sel = new Set(L.allowed);
  const body = () => {
    L = lockInfo();
    const perm = (ok, name, desc, id) => `<div class="lkp"><div><b>${name}</b><small>${desc}</small></div>${ok ? '<span class="ok">허용됨</span>' : `<span class="go tap" id="${id}">허용하기</span>`}</div>`;
    return `${title('앱 잠금')}<div class="ss">공부하는 동안 허용한 앱만 쓸 수 있어요. 다른 앱이나 홈 화면으로 가면 '공부 중' 화면이 덮어요.</div>
    <div class="srow tap" id="lkon"><b>앱 잠금 사용</b><div class="sw${L.on ? ' on' : ''}"></div></div>
    ${L.on ? `${perm(L.usage, '사용 정보 접근', '지금 어떤 앱이 열렸는지 알기 위해 필요해요', 'lku')}${perm(L.overlay, '다른 앱 위에 표시', "'공부 중' 화면을 띄우기 위해 필요해요", 'lko')}` : '<div class="lknote">잠금을 끄면, 공부 중에 앱을 나가는 순간 공부가 멈춰요.</div>'}
    ${L.on ? `<div class="lb" style="margin-top:14px">허용 앱 <span style="font-weight:500;color:#8B95A1">${sel.size}개</span></div><div class="lklist" id="lkl">${APPS ? APPS.map(a => `<div class="lka tap${sel.has(a.p) ? ' on' : ''}" data-p="${esc(a.p)}"><img src="${a.i}" alt=""><b>${esc(a.n)}</b><div class="ck${sel.has(a.p) ? ' on' : ''}">${sel.has(a.p) ? CK : ''}</div></div>`).join('') : '<div class="lknote">앱 목록을 불러오는 중…</div>'}</div>
    <div class="lknote">전화, 키보드는 항상 쓸 수 있어요.</div>` : ''}
    <div style="height:12px"></div><div class="btn tap" data-close>완료</div>`;
  };
  const w = openSheet(`<div id="lkb">${body()}</div>`);
  const draw = () => { const b = w.querySelector('#lkb'); if (!b) return; const sc = (b.querySelector('#lkl') || {}).scrollTop || 0; b.innerHTML = body(); const l = b.querySelector('#lkl'); if (l) l.scrollTop = sc; b.querySelectorAll('[data-close]').forEach(x => x.onclick = () => closeSheet()); };
  lockSheetRefresh = () => { if (document.body.contains(w)) draw(); else lockSheetRefresh = null; };
  w.querySelector('#lkb').addEventListener('click', e => {
    const t = e.target.closest('#lkon,#lku,#lko,[data-p]'); if (!t) return;
    if (t.id === 'lkon') { native('setLock', !L.on); draw(); }
    else if (t.id === 'lku') native('openUsageSettings');
    else if (t.id === 'lko') native('openOverlaySettings');
    else { const p = t.dataset.p; sel.has(p) ? sel.delete(p) : sel.add(p); native('setAllowed', JSON.stringify([...sel])); draw(); }
    if (R.tab === 'room') renderRoom();
  });
  loadApps(() => draw());
}

// ---------- 토스트 ----------
function sheetLog() { // 다이아·테마가 언제, 무엇 때문에 바뀌었는지 (테스트용)
  const f = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`; };
  const nm = k => (THEMES.find(t => t.k === k) || { n: k }).n;
  const bl = (D._boot || []).slice().reverse().map(b => `<li><small>${f(b.t)} · v${b.v} 시작</small>불러온 곳 ${b.src || '-'} · 다이아 ${diaFmt(b.dia)} · ${nm(b.th)}</li>`).join('');
  const cl = (D._log || []).slice().reverse().map(c => `<li><small>${f(c.t)} · v${c.v} · ${esc(c.why || '알 수 없음')}</small>${c.dia[0] !== c.dia[1] ? `다이아 ${diaFmt(c.dia[0])} → ${diaFmt(c.dia[1])} ` : ''}${c.th[0] !== c.th[1] ? `테마 ${nm(c.th[0])} → ${nm(c.th[1])} ` : ''}${c.own ? '구매 목록 바뀜' : ''}</li>`).join('');
  openSheet(`${title('변경 기록 (테스트용)')}${window.adminRow ? adminRow() : ''}<div class="lglist"><p>다이아·테마 변경</p><ul>${cl || '<li>아직 없어요</li>'}</ul><p>앱 시작</p><ul>${bl}</ul></div><div class="btns"><div class="btn tap" data-close style="flex:1">닫기</div></div>`);
}
let tt;
function askConfirm(msg, sub, onYes) {
  const o = document.createElement('div'); o.className = 'cfm';
  o.innerHTML = `<div class="cfb"><b>${msg}</b>${sub ? `<p>${sub}</p>` : ''}<div class="cfr"><div class="tap" data-n>아니오</div><div class="tap yes" data-y>예</div></div></div>`;
  document.body.appendChild(o); requestAnimationFrame(() => o.classList.add('on'));
  const close = () => { o.classList.remove('on'); setTimeout(() => o.remove(), 180); };
  o.onclick = e => { if (e.target.closest('[data-y]')) { close(); onYes(); } else if (e.target.closest('[data-n]') || e.target === o) close(); };
}
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2000); }

// ---------- 뒤로가기 (안드로이드 버튼) ----------
window.appBack = function () {
  if (window.pageBack && window.pageBack()) return true;
  if (closeSheet()) return true;
  if (window.closeFriendRoom && window.closeFriendRoom()) return true;
  if (R.tab === 'planner' && R.day && R.dmode === 'diary') { R.dmode = 'plan'; render(); return true; }
  if (R.tab === 'planner' && R.day) { R.day = null; render(); return true; }
  if (R.tab === 'shop' && R.shopCat) { R.shopCat = null; render(); return true; }
  if (R.tab === 'community' && window.commBack && window.commBack()) return true;
  if (R.tab !== 'home') { go('home'); return true; }
  return false;
};
// 브라우저(PWA)용 뒤로가기
history.pushState(null, '', location.href);
window.addEventListener('popstate', () => { if (window.appBack()) history.pushState(null, '', location.href); });

// ---------- 1초마다 갱신 ----------
let lastDay = todayKey();
setInterval(() => {
  if (todayKey() !== lastDay) { lastDay = todayKey(); if (window.useFreeze) useFreeze(); render(); return; }
  if (pomoTick()) { render(); return; }
  if (!D.running) { if (D.pbrk && R.tab === 'room' && !R.page) tickRoom(); return; }
  if (checkAutoDone()) { render(); return; }
  if (R.page) { if (window.tickPage) tickPage(); }
  else if (R.tab === 'home') tickHome();
  else if (R.tab === 'room') tickRoom();
  else if (R.tab === 'planner' && R.day && Math.floor(Date.now() / 1000) % 15 === 0) { const t = $('#dayT'); if (t) t.firstChild.textContent = hm(studiedSec(R.day)); drawTimetable(R.day); }
}, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { syncNative(); pomoTick(); render(); } });
window.onNativeStop = () => { syncNative(); render(); };
window.onNativeResume = () => { syncNative(); pomoTick(); render(); if (lockSheetRefresh) lockSheetRefresh(); if (window.Android && window.Android.takeBounced && window.Android.takeBounced() && D.running) toast('공부 중에는 허용한 앱만 쓸 수 있어요'); };

syncNative(); pomoTick();
if (D.running) native('keepScreenOn', true);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
render();
