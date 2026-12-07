'use strict';
/* =========================================================
   같이 공부 — 실시간 서버 자리 (지금은 가짜 서버)
   "서버가 있고 친구들이 모두 접속해 있다"고 가정하고 동작해요.
   나중에 Firebase 같은 실제 서버를 붙일 때는 Live 안쪽만 바꾸면 돼요.
     Live.friends()            → 친구 목록 + 지금 상태 (Promise)
     Live.setMe(state)         → 내 상태 올리기 {st:'on'|'rest'|'off', sub, start, today}
     Live.cheer(fid, emoji)    → 응원 보내기
     Live.on('presence', cb)   → 친구 상태가 바뀌면 cb(friends)
     Live.on('cheer', cb)      → 응원을 받으면 cb({from, emoji})
   ========================================================= */
const Live = (() => {
  const H = {};
  const emit = (ev, x) => (H[ev] || []).forEach(f => { try { f(x); } catch (e) { } });
  // 시드 고정 난수 (날짜마다 같은 하루)
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const day = new Date(); day.setHours(0, 0, 0, 0);
  const r = rnd(day.getTime() / 864e5 | 0 || 7);
  const now = () => Date.now();
  const FR = [
    { id: 'u_bear', n: '공부하는곰', c: '#E9A58A', subs: ['수학', '물리'], th: 'forest' },
    { id: 'u_cat', n: '새벽고양이', c: '#9DB9EE', subs: ['영어', '국어'], th: 'lofi' },
    { id: 'u_fox', n: '여우의서재', c: '#93CFA8', subs: ['국어', '한국사'], th: 'orb' },
    { id: 'u_owl', n: '밤샘부엉이', c: '#B9A6E8', subs: ['화학', '수학'], th: 'snow' },
    { id: 'u_rab', n: '달토끼', c: '#F2C878', subs: ['영어'], th: 'cherry' },
  ];
  // 친구마다: 상태, 시작 시각, 오늘 누적(초)
  // 오늘 상태는 저장해 두고 앱을 다시 켜도 이어서 보여줌 (서버가 있는 것처럼)
  const KEY = 'studyapp.live.v1', dk = day.getTime();
  let S = null;
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && v.day === dk && v.S && v.S.length === FR.length) S = v.S.map((x, i) => ({ ...x, th: FR[i].th })); } catch (e) { }
  if (!S) S = FR.map((f, i) => {
    const st = i === 4 ? 'off' : i === 3 ? 'rest' : 'on';
    return { ...f, st, sub: f.subs[0], start: now() - (5 + r() * 70) * 60e3, today: Math.round((60 + r() * 240) * 60), since: now() - (2 + r() * 15) * 60e3, last: now() - (1 + r() * 3) * 3600e3 };
  });
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ day: dk, S })); } catch (e) { } };
  keep();
  let meSt = { st: 'off' };
  const snap = () => S.map(f => ({ id: f.id, name: f.n, color: f.c, th: f.th, st: f.st, sub: f.st === 'on' ? f.sub : '',
    session: f.st === 'on' ? Math.round((now() - f.start) / 1000) : 0,
    today: f.today + (f.st === 'on' ? Math.round((now() - f.start) / 1000) : 0),
    since: f.st === 'rest' ? f.since : f.st === 'off' ? f.last : f.start }));
  // 가끔 친구 상태가 바뀜 (공부 ↔ 휴식), 오프라인 친구가 들어오기도 함
  setInterval(() => {
    const f = S[Math.floor(Math.random() * S.length)], t = now();
    if (f.st === 'on' && t - f.start > 25 * 60e3 && Math.random() < .5) { f.today += Math.round((t - f.start) / 1000); f.st = 'rest'; f.since = t; }
    else if (f.st === 'rest' && t - f.since > 3 * 60e3) { f.st = 'on'; f.start = t; f.sub = f.subs[Math.floor(Math.random() * f.subs.length)]; }
    else if (f.st === 'off' && Math.random() < .15) { f.st = 'on'; f.start = t; }
    else return;
    keep(); emit('presence', snap());
  }, 40e3);
  // 내가 공부 중이면 친구가 가끔 응원을 보냄
  setInterval(() => {
    if (meSt.st !== 'on' || Math.random() < .55) return;
    const on = S.filter(f => f.st !== 'off'); if (!on.length) return;
    const f = on[Math.floor(Math.random() * on.length)];
    emit('cheer', { from: { id: f.id, name: f.n, color: f.c }, emoji: ['🔥', '👏', '💪', '☕'][Math.floor(Math.random() * 4)] });
  }, 90e3);
  return {
    async friends() { return snap(); },
    async setMe(st) { meSt = st; },
    async cheer(fid, emoji) {
      const f = S.find(x => x.id === fid); if (!f) return false;
      if (f.st !== 'off' && Math.random() < .6) setTimeout(() => emit('cheer', { from: { id: f.id, name: f.n, color: f.c }, emoji: '🙌', back: 1 }), 2500 + Math.random() * 4000);
      return true;
    },
    on(ev, cb) { (H[ev] = H[ev] || []).push(cb); },
  };
})();

// =========================================================
//  스터디룸 — 창가 여러 칸 (친구마다 한 칸)
// =========================================================
let LF = [];          // 친구 상태 (서버에서 받은 것)
let LGB = 0;          // 칸 아래 여백 (타이머 카드 높이가 바뀌어도 그리드가 출렁이지 않게)
const LB = {};        // 칸 위에 잠깐 뜨는 응원 이모지 {id: {e, until}}
Live.friends().then(f => { LF = f; if (R.tab === 'room') roomTogether(); });
Live.on('presence', f => { LF = f; if (R.tab === 'room') roomTogether(); });
Live.on('cheer', ({ from, emoji, back }) => {
  LB[from.id] = { e: emoji, until: Date.now() + 5000 };
  toast(back ? `${from.name}님이 응원에 답했어요 ${emoji}` : `${from.name}님이 응원을 보냈어요 ${emoji}`);
  if (R.tab === 'room') roomTogether();
});
function liveMe() { Live.setMe(D.running ? { st: 'on', sub: (sub(D.running.sid) || {}).name || '', start: D.running.start, today: Math.round(studiedSec(todayKey())) } : { st: 'rest' }); }

const lAv = (name, color, me) => me && myPhoto() ? `<i class="fav" style="background:${color} url(${myPhoto()}) center/cover"></i>` : `<i class="fav" style="background:${color}">${me ? '나' : esc(name.slice(0, 1))}</i>`;
const sinceTxt = t => { const m = Math.max(1, Math.round((Date.now() - t) / 60e3)); return m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간`; };
function tileHtml(x) {
  const b = LB[x.id] && LB[x.id].until > Date.now() ? `<span class="bub">${LB[x.id].e}</span>` : '';
  const lab = x.st === 'on' ? esc(x.sub || '') : `오늘 ${hm(x.today)}`;
  const bp = x.th === 'orb' ? 'center top' : 'center 30%';
  return `<div class="ltile ${x.st}${x.me ? ' me tap' : ' tap'}" style="--img:url(${x.me ? myRoomImg(x.th) : roomImg(x.th)});background-position:${bp}" ${x.me ? '' : `data-lf="${x.id}"`}>${b}
    ${x.st === 'rest' ? `<div class="ov">${x.me ? '시작 전' : '쉬는 중'}</div>` : x.st === 'off' ? '<div class="ov">오프라인</div>' : ''}
    <div class="lb">${lAv(x.name, x.color, x.me)}<div class="x"><b>${x.me ? '나' : esc(x.name)}</b><small>${lab}</small></div>${x.st === 'on' ? `<em class="num" data-lt="${x.id}">${hms(x.session)}</em>` : ''}</div></div>`;
}
function meTile() {
  return D.running ? { id: 'me', me: 1, name: '나', color: '#3E7FA8', th: curTheme().k, st: 'on', sub: (sub(D.running.sid) || {}).name || '', session: Math.round((Date.now() - D.running.start) / 1000) }
    : { id: 'me', me: 1, name: '나', color: '#3E7FA8', th: curTheme().k, st: 'rest', today: Math.round(studiedSec(todayKey())) };
}
function roomTogether() {
  const room = screen.querySelector('.room'); if (!room) return;
  liveMe();
  if ((D.roomView || 'group') === 'me') return; // 내 방 보기: 원래 개인 스터디룸 그대로
  room.classList.add('tgr');
  const list = [meTile(), ...LF]; // 칸 순서는 고정 (상태가 바뀌어도 자리가 안 움직임)
  let g = room.querySelector('.lgrid');
  if (!g) { g = document.createElement('div'); g.className = 'lgrid'; room.appendChild(g); }
  const on = LF.filter(f => f.st === 'on').length + (D.running ? 1 : 0);
  g.innerHTML = list.map(tileHtml).join('');
  let h = room.querySelector('.lhd'); if (!h) { h = document.createElement('div'); h.className = 'lhd'; room.querySelector('.head').after(h); }
  h.innerHTML = `<i></i>같이 공부 중 ${on}명 · ${LF.filter(f => f.st !== 'off').length + 1}명 접속`;
  const t = room.querySelector('.timer'); if (t) { LGB = t.offsetHeight + 28; g.style.bottom = LGB + 'px'; } // 카드 높이에 맞춰 부드럽게 따라감 (빈 공간 없음)
}
function tickTogether() {
  if (R.tab !== 'room') return;
  const now = Date.now();
  for (const f of LF) if (f.st === 'on') { f.session++; f.today++; }
  document.querySelectorAll('[data-lt]').forEach(el => {
    const id = el.dataset.lt;
    if (id === 'me') { if (D.running) el.textContent = hms((now - D.running.start) / 1000); }
    else { const f = LF.find(x => x.id === id); if (f) el.textContent = hms(f.session); }
  });
  if (Object.values(LB).some(b => b.until < now && !b.gone)) { for (const k in LB) if (LB[k].until < now) delete LB[k]; roomTogether(); }
}
setInterval(tickTogether, 1000);

// 친구 칸 → 친구가 꾸민 스터디룸을 크게 보기 (+ 응원 보내기)
const CHEERS = [['🔥', '불태워'], ['👏', '잘하고 있어'], ['💪', '힘내'], ['☕', '쉬엄쉬엄']];
let FRV = null; // 지금 크게 보고 있는 친구 id
function friendRoomHtml(f) {
  const th = THEMES.find(t => t.k === f.th) || THEMES[0];
  const line = f.st === 'on' ? `${esc(f.sub)} 공부 중` : f.st === 'rest' ? `쉬는 중 · ${sinceTxt(f.since)}째` : `오프라인 · ${sinceTxt(f.since)} 전 접속`;
  const b = LB[f.id] && LB[f.id].until > Date.now() ? `<span class="bub">${LB[f.id].e}</span>` : '';
  return `<div class="fart ${f.st}" style="background-image:url(${roomImg(th.k)});background-position:${th.k === 'orb' ? 'center top' : 'center bottom'}"></div>
    <div class="fhd"><button class="bk tap" data-frx><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
      <div class="who">${lAv(f.name, f.color)}<div><b>${esc(f.name)}의 스터디룸</b><small>${esc(th.n)}</small></div></div>${b}</div>
    ${f.st === 'on' ? '' : `<div class="fov">${f.st === 'rest' ? '쉬는 중' : '오프라인'}</div>`}
    <div class="timer ftm"><div class="fln"><i class="${f.st}"></i>${line}</div>
      <div class="dual" style="display:flex"><div><small>오늘 총 공부</small><b class="num" data-frt>${hms(f.today)}</b></div><div><small>지금</small><b class="num" data-frn>${f.st === 'on' ? hms(f.session) : '–'}</b></div></div>
      ${f.st === 'off' ? '<div class="fno">지금은 응원을 보낼 수 없어요</div>' : `<div class="lch2">${CHEERS.map(([e, t]) => `<span class="tap" data-e="${e}"><em>${e}</em>${t}</span>`).join('')}</div>`}
    </div>`;
}
function openFriendRoom(id) {
  const f = LF.find(x => x.id === id); if (!f) return;
  FRV = id;
  let w = document.querySelector('.froom');
  if (!w) {
    w = document.createElement('div'); w.className = 'froom'; document.getElementById('app').appendChild(w);
    w.addEventListener('click', async e => {
      if (e.target.closest('[data-frx]')) return closeFriendRoom();
      const c = e.target.closest('[data-e]'); if (!c || !FRV) return;
      const g = LF.find(x => x.id === FRV); if (!g) return;
      await Live.cheer(g.id, c.dataset.e); toast(`${g.name}님에게 ${c.dataset.e} 응원을 보냈어요`);
    });
  }
  w.innerHTML = friendRoomHtml(f);
  requestAnimationFrame(() => w.classList.add('open'));
}
function closeFriendRoom() {
  const w = document.querySelector('.froom'); if (!w || !FRV) return false;
  FRV = null; w.classList.remove('open'); setTimeout(() => { if (!FRV) w.remove(); }, 220); return true;
}
window.closeFriendRoom = closeFriendRoom;
function refreshFriendRoom() { if (!FRV) return; const f = LF.find(x => x.id === FRV), w = document.querySelector('.froom'); if (f && w) w.innerHTML = friendRoomHtml(f); }
Live.on('presence', refreshFriendRoom);
Live.on('cheer', refreshFriendRoom);
setInterval(() => {
  if (!FRV) return; const f = LF.find(x => x.id === FRV); if (!f) return;
  const t = document.querySelector('[data-frt]'), n = document.querySelector('[data-frn]');
  if (t) t.textContent = hms(f.today);
  if (n && f.st === 'on') n.textContent = hms(f.session);
}, 1000);
screen.addEventListener('click', e => {
  if (R.tab !== 'room') return;
  const v = e.target.closest('[data-rv]'); if (v) { D.roomView = v.dataset.rv; save(); renderRoom(); return; }
  const m = e.target.closest('.ltile.me'); if (m) { D.roomView = 'me'; save(); renderRoom(); return; }
  const t = e.target.closest('[data-lf]'); if (t) openFriendRoom(t.dataset.lf);
});
document.getElementById('tab').addEventListener('click', () => closeFriendRoom());
