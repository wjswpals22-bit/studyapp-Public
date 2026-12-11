'use strict';
/* =========================================================
   같이 공부 (그룹 공부방, 최대 10명) · 랭킹 · 로그인
   - 스터디룸 위 '내 방 | 같이 | 랭킹'
   - 같이: 내 그룹 멤버가 한 칸씩 (내 칸은 카메라 또는 스터디룸 테마, 내가 고름)
   - 랭킹: 전체 / 그룹, 일간·주간·월간
   서버는 srv.js (Supabase). 이 파일의 이름은 다른 파일과 겹치지 않게 gr / GR 로 시작해요.
   ========================================================= */
const GR = {
  gid: null,          // 지금 보는 그룹
  mem: [],            // 그룹 멤버 [{user_id, profiles:{nick,avatar,theme,title}}]
  memAt: 0,
  bub: {},            // 칸 위에 잠깐 뜨는 응원 {uid: {e, until}}
  rk: { scope: 'all', period: 'day', ref: null, rows: null, err: null, busy: false, key: '' },
  cam: null,          // {stream, video}
  camAt: 0,
  fr: null,           // 크게 보고 있는 멤버 uid
};
const grCOL = ['#E9A58A', '#9DB9EE', '#93CFA8', '#B9A6E8', '#F2C878', '#8ECFD0', '#F0A8C8', '#B5BEC9'];
const grColor = id => grCOL[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % grCOL.length];
const grMe = () => Srv.user && Srv.user.id;
const grCamOn = () => D.camMode === 'cam';

// ---------- 프로필 동그라미 (서버의 avatar: 'pfp:<뽑기 id>' | 작은 사진 | 없음) ----------
function grAv(av, nick, id, sz) {
  const st = `width:${sz}px;height:${sz}px`;
  if (av && av.startsWith('pfp:') && typeof gcById === 'function') { const it = gcById(av.slice(4)); if (it) return `<i class="grav" style="${st}">${gcSvg(it)}</i>`; }
  if (av && av.startsWith('data:image/')) return `<i class="grav" style="${st};background:#ddd url(${av}) center/cover"></i>`;
  return `<i class="grav" style="${st};background:${grColor(id)};font-size:${Math.round(sz * .42)}px">${esc((nick || '?').slice(0, 1))}</i>`;
}
function grMyAv(sz) { // 내 동그라미는 이 기기의 그림/사진을 바로 씀
  const st = `width:${sz}px;height:${sz}px`;
  if (D.me && D.me.pfp && D.gc && D.gc.own && D.gc.own[D.me.pfp] && typeof gcById === 'function') return `<i class="grav" style="${st}">${gcSvg(gcById(D.me.pfp))}</i>`;
  if (myPhoto()) return `<i class="grav" style="${st};background:#ddd url(${myPhoto()}) center/cover"></i>`;
  return `<i class="grav" style="${st};background:#3E7FA8;font-size:${Math.round(sz * .42)}px">나</i>`;
}

// ---------- 로그인 ----------
const grLOGO = {
  kakao: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 3.5C6.8 3.5 2.6 6.8 2.6 10.9c0 2.6 1.7 4.9 4.3 6.2l-1.1 4c-.1.3.3.6.6.4l4.7-3.1c.3 0 .6.1.9.1 5.2 0 9.4-3.3 9.4-7.5S17.2 3.5 12 3.5z" fill="#191919"/></svg>',
  naver: '<svg viewBox="0 0 24 24" width="15" height="15"><path d="M15.6 12.8 8.1 2H2v20h6.4V11.2L15.9 22H22V2h-6.4z" fill="#fff"/></svg>',
  google: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M22.6 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" fill="#4285F4"/><path d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" fill="#34A853"/><path d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7H2.1a11 11 0 0 0 0 9.9z" fill="#FBBC05"/><path d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4z" fill="#EA4335"/></svg>',
};
function grLoginBtns() {
  return `<div class="grlog">
    <div class="tap gk" data-login="kakao">${grLOGO.kakao}<span>카카오로 시작하기</span></div>
    <div class="tap gn" data-login="naver">${grLOGO.naver}<span>네이버로 시작하기</span></div>
    <div class="tap gg" data-login="google">${grLOGO.google}<span>Google로 계속하기</span></div></div>`;
}
function sheetLogin(why) {
  const w = openSheet(`${title('로그인')}<div class="ss">${why || '로그인하면 공부 시간이 랭킹에 올라가고, 그룹 공부방에 들어갈 수 있어요'}</div>
    ${grLoginBtns()}<div class="grfine">기록은 이 기기에도 그대로 남아요 · 로그인하면 최근 35일 공부 시간이 랭킹에 반영돼요</div>`);
  w.addEventListener('click', e => { const b = e.target.closest('[data-login]'); if (b) { closeSheet(); Srv.login(b.dataset.login); } });
}
window.sheetLogin = sheetLogin;
const grPName = { google: 'Google', kakao: '카카오', naver: '네이버' };
const grProv = () => { const u = Srv.user; if (!u) return ''; const p = (u.app_metadata && u.app_metadata.provider) || ''; return grPName[p] || (/@kakao\.chaeum/.test(u.email || '') ? '카카오' : /@naver\.chaeum/.test(u.email || '') ? '네이버' : p); };
function sheetAccount() {
  if (!Srv.user) return sheetLogin();
  const w = openSheet(`${title('계정')}<div class="ss">${grProv()} 계정으로 로그인했어요</div>
    <div class="srow"><b>랭킹에 보이는 이름</b><span>${esc((D.me && D.me.name) || '정하지 않음')}</span></div>
    <div class="srow tap" id="gout"><b>로그아웃</b><span></span></div>
    <div class="srow tap" id="gdel"><b style="color:#E5484D">계정 삭제</b><span>서버 기록이 모두 지워져요</span></div>
    <div class="btns"><div class="btn tap" data-close style="flex:1">닫기</div></div>`);
  w.querySelector('#gout').onclick = () => askConfirm('로그아웃하시겠습니까?', '이 기기의 기록은 그대로 남아요', async () => { await Srv.logout(); closeSheet(); render(); toast('로그아웃했어요'); });
  w.querySelector('#gdel').onclick = () => askConfirm('계정을 삭제하시겠습니까?', '랭킹·그룹 기록이 서버에서 모두 지워지고 되돌릴 수 없어요 (이 기기의 기록은 남아요)', async () => {
    try { await Srv.deleteMe(); closeSheet(); render(); toast('계정을 삭제했어요'); } catch (e) { toast('삭제하지 못했어요 · 잠시 후 다시 시도해 주세요'); }
  });
}
// 내 정보 시트에 계정 줄 넣기
const grProfile0 = sheetProfile;
sheetProfile = function () {
  grProfile0();
  const w = sheetStack[sheetStack.length - 1]; if (!w) return;
  const v = w.querySelector('#verRow'); if (!v || !Srv.ready) return;
  v.insertAdjacentHTML('beforebegin', `<div class="srow tap" id="pacc"><b>계정</b><span>${Srv.user ? grProv() + ' 로그인' : '로그인하기'}</span>${PEN}</div>`);
  w.querySelector('#pacc').onclick = () => Srv.user ? sheetAccount() : sheetLogin();
  if (Srv.user) { const s = w.querySelector('.ss'); if (s) s.textContent = '기록은 이 기기에 저장되고, 공부 시간은 랭킹을 위해 서버에도 올라가요'; }
};
window.sheetProfile = sheetProfile;

// =========================================================
//  스터디룸: 내 방 | 같이 | 랭킹
// =========================================================
const grRoom0 = renderRoom;
renderRoom = function () {
  if (D.roomView === 'rank') return grRenderRank();
  grRoom0();
  const t = screen.querySelector('.room .rvt');
  if (t) t.innerHTML = grViews();
};
window.renderRoom = renderRoom;
const grViews = () => [['me', '내 방'], ['group', '같이'], ['rank', '랭킹']].map(([k, n]) => `<span class="tap${(D.roomView || 'group') === k ? ' on' : ''}" data-rv="${k}">${n}</span>`).join('');

// ---------- 같이 (그룹 공부방) ----------
async function grLoadGroups(force) {
  if (!Srv.user) return [];
  if (!force && Srv._groups && Date.now() - (GR._gAt || 0) < 60e3) return Srv._groups;
  try { await Srv.groups(); GR._gAt = Date.now(); } catch (e) { return Srv._groups || []; }
  const G = Srv._groups;
  if (!G.find(g => g.id === D.grSel)) { D.grSel = G.length ? G[0].id : null; save(); }
  return G;
}
async function grLoadMembers(force) {
  if (!GR.gid) return;
  if (!force && Date.now() - GR.memAt < 30e3 && GR.memGid === GR.gid) return;
  try { GR.mem = await Srv.members(GR.gid); GR.memAt = Date.now(); GR.memGid = GR.gid; } catch (e) { }
}
function grMyState() {
  const tk = todayKey();
  return D.running ? { st: 'on', sub: runLabelOf(D.running), start: D.running.start, today: Math.round(studiedSec(tk) - (Date.now() - D.running.start) / 1000), th: curTheme().k, cam: grCamOn() ? 1 : 0, nick: (D.me && D.me.name) || '' }
    : { st: 'rest', today: Math.round(studiedSec(tk)), th: curTheme().k, cam: grCamOn() ? 1 : 0, nick: (D.me && D.me.name) || '' };
}
function grTiles() {
  const me = grMe(), RM = Srv.roomState(), ps = (RM && RM.ps) || {};
  const ids = [me, ...GR.mem.map(m => m.user_id).filter(x => x !== me)];
  return ids.map(id => {
    const m = GR.mem.find(x => x.user_id === id) || { profiles: {} }, p = m.profiles || {}, pr = ps[id];
    if (id === me) { const s = grMyState(); return { id, me: 1, nick: '나', th: s.th, st: s.st, sub: s.sub, start: s.start, today: s.today, cam: s.cam }; }
    const st = pr ? (pr.st === 'on' ? 'on' : 'rest') : 'off';
    return { id, nick: (pr && pr.nick) || p.nick || '이름 없음', av: p.avatar, th: (pr && pr.th) || p.theme || 'lofi', st, sub: pr && pr.sub, start: pr && pr.start, today: pr ? pr.today || 0 : 0, cam: pr && pr.cam };
  });
}
const grSess = x => x.st === 'on' && x.start ? Math.max(0, (Date.now() - x.start) / 1000) : 0;
function grThImg(k, me) { const t = THEMES.find(x => x.k === k) ? k : 'lofi'; return me ? myRoomImg(t) : roomImg(t); }
function grCamImg(id) { const RM = Srv.roomState(), c = RM && RM.cams[id]; return c && Date.now() - c.t < 45e3 ? c.j : null; }
function grTileHtml(x, span) {
  const b = GR.bub[x.id] && GR.bub[x.id].until > Date.now() ? `<span class="bub">${GR.bub[x.id].e}</span>` : '';
  const ci = !x.me && x.cam && x.st !== 'off' ? grCamImg(x.id) : null;
  const useCam = x.me ? grCamOn() && GR.cam : !!ci;
  const bg = useCam ? (ci ? `background-image:url(${ci});background-position:center;background-size:cover` : '') : `background-image:url(${grThImg(x.th, x.me)});background-position:${isOrb(x.th) ? 'center 42%' : span && span <= 4 ? 'center 62%' : 'center 30%'};background-size:cover`;
  const lab = x.st === 'on' ? esc(x.sub || '공부 중') : `오늘 ${hm(x.today + grSess(x))}`;
  const sz = !span ? '' : span <= 3 ? ' xs' : span === 4 ? ' sm' : '';
  return `<div class="ltile ${x.st}${x.me ? ' me' : ''}${useCam ? ' cam' : ''}${sz} tap" style="${bg};${span ? `grid-column:span ${span}` : ''}" data-gt="${x.id}">${x.lead ? '<span class="grlead">방 1등</span>' : ''}${x.me && useCam ? '<div class="grcv"></div>' : ''}${b}
    ${x.st === 'rest' ? `<div class="ov">${x.me ? '시작 전' : '쉬는 중'}</div>` : x.st === 'off' ? '<div class="ov">오프라인</div>' : ''}
    ${useCam ? '<span class="grcb"><i></i>카메라</span>' : ''}
    <div class="lb">${x.me ? grMyAv(22) : grAv(x.av, x.nick, x.id, 22)}<div class="x"><b>${esc(x.nick)}</b><small>${lab}</small></div>${x.st === 'on' ? `<em class="num" data-gs="${x.id}">${hms(grSess(x))}</em>` : ''}</div></div>`;
}
// 인원수별 화면 분할 (12칸 기준 줄마다 칸 너비, 줄 높이 비율). 8·10명은 위 2칸 = 나 + 오늘 방 1등
const GR_L = { 1: [[12]], 2: [[12], [12]], 3: [[12], [6, 6]], 4: [[6, 6], [6, 6]], 5: [[12], [6, 6], [6, 6]], 6: [[6, 6], [6, 6], [6, 6]], 7: [[12], [4, 4, 4], [4, 4, 4]], 8: [[6, 6], [4, 4, 4], [4, 4, 4]], 9: [[4, 4, 4], [4, 4, 4], [4, 4, 4]], 10: [[6, 6], [3, 3, 3, 3], [3, 3, 3, 3]] };
const GR_R = { 1: [1], 2: [1, 1], 3: [1.15, 1], 4: [1, 1], 5: [1.1, 1, 1], 6: [1, 1, 1], 7: [1.05, 1, 1], 8: [1.25, 1, 1], 9: [1, 1, 1], 10: [1.35, 1, 1] };
function grOrder(L) {
  if (L.length !== 8 && L.length !== 10) return L;
  const rest = L.slice(1), tot = x => x.today + grSess(x);
  const top = rest.slice().sort((a, b) => tot(b) - tot(a))[0];
  if (!top || tot(top) <= 0) return L;
  top.lead = 1; return [L[0], top, ...rest.filter(x => x !== top)];
}
function grCard(html) { return `<div class="grcard">${html}</div>`; }
async function roomTogether() {
  const room = screen.querySelector('.room'); if (!room) return;
  grTrack();
  if ((D.roomView || 'group') !== 'group') { grCamStop(); return; }
  let g = room.querySelector('.lgrid');
  if (!g) { g = document.createElement('div'); g.className = 'lgrid'; room.appendChild(g); }
  let h = room.querySelector('.lhd'); if (!h) { h = document.createElement('div'); h.className = 'lhd'; room.querySelector('.head').after(h); }
  const tm = room.querySelector('.timer'); if (tm) g.style.bottom = (tm.offsetHeight + 28) + 'px';
  // 서버 없음 / 로그인 안 함 / 그룹 없음
  if (!Srv.ready && !Srv.demo) { h.innerHTML = ''; g.className = 'lgrid one'; g.innerHTML = grCard('<b>같이 공부는 곧 열려요</b><p>서버를 연결하는 중이에요</p>'); return grCamStop(); }
  if (!Srv.user) { h.innerHTML = ''; g.className = 'lgrid one'; g.innerHTML = grCard(`<b>친구와 같이 공부해요</b><p>그룹 공부방은 최대 10명까지 들어올 수 있어요.<br>로그인하고 방을 만들거나 초대 코드로 들어가요.</p>${grLoginBtns()}`); return grCamStop(); }
  const G = await grLoadGroups();
  if (!screen.contains(room)) return;
  if (!G.length) { h.innerHTML = ''; g.className = 'lgrid one'; g.innerHTML = grCard('<b>그룹 공부방</b><p>방을 만들고 초대 코드를 친구에게 보내거나,<br>받은 코드로 들어가요 (최대 10명)</p><div class="grbt"><div class="tap" data-ga="new">새 그룹 만들기</div><div class="tap sub" data-ga="join">초대 코드로 참가</div></div>'); return grCamStop(); }
  room.classList.add('tgr');
  const gr = G.find(x => x.id === D.grSel) || G[0];
  if (GR.gid !== gr.id) { GR.gid = gr.id; GR.mem = []; GR.memAt = 0; }
  Srv.room(gr.id); grTrack(true);
  await grLoadMembers();
  if (!screen.contains(room) || (D.roomView || 'group') !== 'group') return;
  const L = grOrder(grTiles()), on = L.filter(x => x.st === 'on').length, live = L.filter(x => x.st !== 'off').length;
  const n = Math.min(10, L.length), spans = GR_L[n].flat();
  g.className = 'lgrid gsplit'; g.style.gridTemplateRows = GR_R[n].map(x => x + 'fr').join(' ');
  h.innerHTML = `<span class="tap grsel" data-ga="groups"><b>${esc(gr.name)}</b><svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></span><span class="grst"><i></i>${Srv.demo ? '미리보기 · ' : ''}공부 중 ${on} · ${live}/${gr.members}명</span>
    <span class="tap grpill" data-ga="cam">${grCamOn() ? '카메라' : '테마'}</span><span class="tap grpill" data-ga="rank">랭킹</span>`;
  g.innerHTML = L.slice(0, 10).map((x, i) => grTileHtml(x, spans[i])).join('');
  if (grCamOn()) grCamStart(); else grCamStop();
  grCamMount();
}
window.roomTogether = roomTogether;

// ---------- 내 상태를 그룹에 알림 ----------
function grTrack(force) {
  if (!Srv.user || !GR.gid) return;
  const s = grMyState();
  if (force || !GR._tAt || Date.now() - GR._tAt > 15e3 || (GR._tSt !== s.st)) { GR._tAt = Date.now(); GR._tSt = s.st; Srv.track(s); }
}
Srv.on('presence', () => { if (R.tab === 'room' && (D.roomView || 'group') === 'group') { grLoadMembers(); grRefresh(); } if (GR.fr) grFrRefresh(); if (grCamOn() && GR.cam) setTimeout(grCamSend, 800); });
Srv.on('cam', id => { const el = screen.querySelector(`.ltile[data-gt="${id}"]`); if (el && R.tab === 'room') grRefresh(); if (GR.fr === id) grFrRefresh(); });
Srv.on('cheer', p => { GR.bub[p.from] = { e: p.e, until: Date.now() + 5000 }; toast(`${p.nick || '친구'}님이 응원을 보냈어요 ${p.e}`); grRefresh(); });
Srv.on('auth', () => { Srv._groups = null; GR.gid = null; GR.mem = []; GR.rk.rows = null; GR.rk.key = ''; if (R.tab === 'room') render(); });
let grRT = 0;
function grRefresh() { // 칸만 다시 그림 (너무 자주 안 하게)
  clearTimeout(grRT); grRT = setTimeout(() => { if (R.tab === 'room' && (D.roomView || 'group') === 'group' && !GR.fr) roomTogether(); }, 120);
}
setInterval(() => {
  if (R.tab !== 'room') return;
  grTrack();
  document.querySelectorAll('[data-gs]').forEach(el => {
    const id = el.dataset.gs, x = grTiles().find(t => t.id === id); if (x) el.textContent = hms(grSess(x));
  });
  const now = Date.now(); if (Object.values(GR.bub).some(b => b.until < now)) { for (const k in GR.bub) if (GR.bub[k].until < now) delete GR.bub[k]; grRefresh(); }
}, 1000);

// ---------- 카메라 (내 칸에 실시간, 그룹에는 10초마다 작은 사진) ----------
async function grCamStart() {
  if (GR.cam || GR._camBusy) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('이 기기에서는 카메라를 쓸 수 없어요'); D.camMode = 'theme'; save(); return; }
  GR._camBusy = true;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 640 } }, audio: false });
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.autoplay = true; v.srcObject = stream; v.className = 'grvid';
    GR.cam = { stream, video: v }; v.play().catch(() => { });
    v.addEventListener('playing', () => setTimeout(grCamSend, 600), { once: true });
    grRefresh();
  } catch (e) {
    toast('카메라를 켜지 못했어요 · 권한을 확인해 주세요'); D.camMode = 'theme'; save(); grRefresh();
  } finally { GR._camBusy = false; }
}
function grCamStop() { if (!GR.cam) return; try { GR.cam.stream.getTracks().forEach(t => t.stop()); } catch (e) { } GR.cam = null; }
function grCamMount() { const c = screen.querySelector('.ltile.me .grcv'); if (c && GR.cam && GR.cam.video.parentNode !== c) c.appendChild(GR.cam.video); }
function grCamSend() {
  if (!GR.cam || document.hidden) return; const v = GR.cam.video; if (!v.videoWidth) return;
  const W = 240, Hh = 320, c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const x = c.getContext('2d'), r = Math.max(W / v.videoWidth, Hh / v.videoHeight), w = v.videoWidth * r, hh = v.videoHeight * r;
  x.translate(W, 0); x.scale(-1, 1); // 거울처럼 (내가 보는 모습과 같게)
  x.drawImage(v, (W - w) / 2, (Hh - hh) / 2, w, hh);
  Srv.sendCam(c.toDataURL('image/jpeg', .6)); GR.camAt = Date.now();
}
setInterval(() => { if (GR.cam && Date.now() - GR.camAt >= 10e3) grCamSend(); }, 2000);
document.addEventListener('visibilitychange', () => { if (document.hidden) grCamStop(); else if (R.tab === 'room') grRefresh(); });
document.getElementById('tab').addEventListener('click', () => { setTimeout(() => { if (R.tab !== 'room') grCamStop(); }, 0); grFrClose(); });
function grCamToggle() {
  if (grCamOn()) { D.camMode = 'theme'; save(); grCamStop(); Srv.track(grMyState()); grRefresh(); toast('내 칸에 스터디룸 테마를 보여줘요'); return; }
  const go = () => { D.camMode = 'cam'; D.camOk = 1; save(); Srv.track(grMyState()); grCamStart(); };
  if (D.camOk) return go();
  askConfirm('내 칸에 카메라 화면을 보여줄까요?', '같은 그룹 사람에게만 10초마다 작은 사진으로 전달되고, 서버에는 저장되지 않아요. 언제든 테마로 바꿀 수 있어요', go);
}

// ---------- 그룹 시트 (고르기 · 만들기 · 참가 · 초대 · 나가기) ----------
async function sheetGroups() {
  const G = await grLoadGroups(true), cur = G.find(g => g.id === D.grSel);
  const w = openSheet(`${title('내 그룹')}<div class="ss">그룹은 5개까지, 한 방에 최대 10명</div>
    <div class="grls">${G.map(g => `<div class="srow tap${g.id === D.grSel ? ' on' : ''}" data-gsel="${g.id}"><b>${esc(g.name)}</b><span>${g.members}/${g.max_members}명</span>${g.id === D.grSel ? CK : ''}</div>`).join('')}</div>
    ${cur ? `<div class="grinv"><small>초대 코드</small><b class="num">${cur.code}</b><span class="tap" data-gcp="${cur.code}">복사</span></div>` : ''}
    <div class="btns"><div class="btn sub tap" id="gjoin">코드로 참가</div><div class="btn tap" id="gnew">새 그룹</div></div>
    ${cur ? `<div class="grleave tap" id="gleave">'${esc(cur.name)}' 나가기</div>` : ''}`);
  w.querySelectorAll('[data-gsel]').forEach(el => el.onclick = () => { D.grSel = el.dataset.gsel; save(); GR.gid = null; closeSheet(); render(); });
  const cp = w.querySelector('[data-gcp]'); if (cp) cp.onclick = () => grCopy(cp.dataset.gcp);
  w.querySelector('#gjoin').onclick = () => sheetJoin();
  w.querySelector('#gnew').onclick = () => sheetNewGroup();
  const lv = w.querySelector('#gleave');
  if (lv) lv.onclick = () => askConfirm(`'${esc(cur.name)}' 그룹을 나가시겠습니까?`, '초대 코드로 다시 들어올 수 있어요', async () => {
    try { await Srv.leaveGroup(cur.id); D.grSel = null; GR.gid = null; Srv.leaveRoom(); await grLoadGroups(true); closeSheet(); render(); toast('그룹을 나갔어요'); } catch (e) { toast(e.message); }
  });
}
function grCopy(code) {
  const t = `채움 그룹 공부방 초대 코드: ${code}\n스터디룸 > 같이 > 초대 코드로 참가에 입력해 주세요`;
  if (window.Android && Android.share) { Android.share(t); return; }
  if (navigator.share) { navigator.share({ text: t }).catch(() => { }); return; }
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('초대 코드를 복사했어요'), () => toast('초대 코드: ' + code));
}
function sheetNewGroup() {
  const w = openSheet(`${title('새 그룹 만들기')}<div class="ss">만들면 초대 코드가 생겨요 · 최대 10명</div>
    <div class="grin"><input id="gname" maxlength="20" placeholder="그룹 이름 (예: 새벽 열공반)"></div>
    <div class="btns"><div class="btn tap" id="gok" style="flex:1">만들기</div></div>`);
  const i = w.querySelector('#gname'); setTimeout(() => i.focus(), 300);
  w.querySelector('#gok').onclick = async () => {
    const n = i.value.trim(); if (!n) return toast('그룹 이름을 적어 주세요');
    try { const g = await Srv.createGroup(n); D.grSel = g.id; D.roomView = 'group'; save(); await grLoadGroups(true); closeSheet(); render(); toast(`'${n}' 방을 만들었어요 · 초대 코드 ${g.code}`); } catch (e) { toast(e.message); }
  };
}
function sheetJoin() {
  const w = openSheet(`${title('초대 코드로 참가')}<div class="ss">친구에게 받은 6자리 코드를 적어 주세요</div>
    <div class="grin"><input id="gcode" maxlength="6" placeholder="예: K7Q2MX" style="text-transform:uppercase;letter-spacing:4px;text-align:center;font-size:20px;font-weight:700"></div>
    <div class="btns"><div class="btn tap" id="gok" style="flex:1">참가하기</div></div>`);
  const i = w.querySelector('#gcode'); setTimeout(() => i.focus(), 300);
  w.querySelector('#gok').onclick = async () => {
    const c = i.value.trim().toUpperCase(); if (c.length !== 6) return toast('코드 6자리를 적어 주세요');
    try { const g = await Srv.joinGroup(c); D.grSel = g.id; D.roomView = 'group'; save(); await grLoadGroups(true); closeSheet(); render(); toast(`'${g.name}' 방에 들어왔어요`); } catch (e) { toast(e.message); }
  };
}

// ---------- 멤버 칸 → 크게 보기 + 응원 ----------
const grCHEERS = [['🔥', '불태워'], ['👏', '잘하고 있어'], ['💪', '힘내'], ['☕', '쉬엄쉬엄']];
function grFrHtml(f) {
  const th = THEMES.find(t => t.k === f.th) || THEMES[0], ci = f.cam ? grCamImg(f.id) : null;
  const line = f.st === 'on' ? `${esc(f.sub || '공부')} 공부 중` : f.st === 'rest' ? '쉬는 중' : '오프라인';
  const b = GR.bub[f.id] && GR.bub[f.id].until > Date.now() ? `<span class="bub">${GR.bub[f.id].e}</span>` : '';
  return `<div class="fart ${f.st}${ci ? ' cam' : ''}" style="background-image:url(${ci || roomImg(th.k)});background-position:${ci ? 'center' : th.k === 'orb' ? 'center top' : 'center bottom'}"></div>
    <div class="fhd"><button class="bk tap" data-frx><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
      <div class="who">${grAv(f.av, f.nick, f.id, 30)}<div><b>${esc(f.nick)}의 스터디룸</b><small>${ci ? '카메라' : esc(th.n)}</small></div></div>${b}</div>
    ${f.st === 'on' ? '' : `<div class="fov">${f.st === 'rest' ? '쉬는 중' : '오프라인'}</div>`}
    <div class="timer ftm"><div class="fln"><i class="${f.st}"></i>${line}</div>
      <div class="dual" style="display:flex"><div><small>오늘 총 공부</small><b class="num" data-grt>${hms(f.today + grSess(f))}</b></div><div><small>지금</small><b class="num" data-grn>${f.st === 'on' ? hms(grSess(f)) : '–'}</b></div></div>
      ${f.st === 'off' ? '<div class="fno">지금은 응원을 보낼 수 없어요</div>' : `<div class="lch2">${grCHEERS.map(([e, t]) => `<span class="tap" data-e="${e}"><em>${e}</em>${t}</span>`).join('')}</div>`}
    </div>`;
}
function grFrOpen(id) {
  const f = grTiles().find(x => x.id === id); if (!f) return;
  GR.fr = id;
  let w = document.querySelector('.froom');
  if (!w) {
    w = document.createElement('div'); w.className = 'froom'; document.getElementById('app').appendChild(w);
    w.addEventListener('click', e => {
      if (e.target.closest('[data-frx]')) return grFrClose();
      const c = e.target.closest('[data-e]'); if (!c || !GR.fr) return;
      const g = grTiles().find(x => x.id === GR.fr); if (!g) return;
      Srv.cheer(g.id, c.dataset.e); toast(`${g.nick}님에게 ${c.dataset.e} 응원을 보냈어요`);
    });
  }
  w.innerHTML = grFrHtml(f);
  requestAnimationFrame(() => w.classList.add('open'));
}
function grFrRefresh() { const f = GR.fr && grTiles().find(x => x.id === GR.fr), w = document.querySelector('.froom'); if (f && w) w.innerHTML = grFrHtml(f); }
function grFrClose() { const w = document.querySelector('.froom'); if (!w || !GR.fr) return false; GR.fr = null; w.classList.remove('open'); setTimeout(() => { if (!GR.fr) w.remove(); }, 220); grRefresh(); return true; }
window.closeFriendRoom = grFrClose;
setInterval(() => {
  if (!GR.fr) return; const f = grTiles().find(x => x.id === GR.fr); if (!f) return;
  const t = document.querySelector('[data-grt]'), n = document.querySelector('[data-grn]');
  if (t) t.textContent = hms(f.today + grSess(f)); if (n && f.st === 'on') n.textContent = hms(grSess(f));
}, 1000);

// =========================================================
//  랭킹 (전체 / 그룹 · 일간 / 주간 / 월간)
// =========================================================
function grRange() {
  const r = kdate(GR.rk.ref || todayKey()), p = GR.rk.period, tk = todayKey();
  if (p === 'day') return { d: r, label: dkey(r) === tk ? `오늘 · ${r.getMonth() + 1}월 ${r.getDate()}일` : `${r.getMonth() + 1}월 ${r.getDate()}일 ${WD[r.getDay()]}요일`, now: dkey(r) === tk };
  if (p === 'week') { const m = addDays(r, -((r.getDay() + 6) % 7)), e = addDays(m, 6); return { d: m, label: `${dkey(m) <= tk && tk <= dkey(e) ? '이번 주 · ' : ''}${m.getMonth() + 1}월 ${m.getDate()}일 ~ ${e.getMonth() !== m.getMonth() ? e.getMonth() + 1 + '월 ' : ''}${e.getDate()}일`, now: dkey(m) <= tk && tk <= dkey(e) }; }
  const f = new Date(r.getFullYear(), r.getMonth(), 1), n = new Date(); return { d: f, label: `${f.getFullYear() === n.getFullYear() && f.getMonth() === n.getMonth() ? '이번 달 · ' : ''}${f.getFullYear()}년 ${f.getMonth() + 1}월`, now: f.getFullYear() === n.getFullYear() && f.getMonth() === n.getMonth() };
}
function grShift(n) {
  const r = kdate(GR.rk.ref || todayKey()), p = GR.rk.period;
  const x = p === 'day' ? addDays(r, n) : p === 'week' ? addDays(r, 7 * n) : new Date(r.getFullYear(), r.getMonth() + n, 1);
  if (n > 0 && dkey(x) > todayKey()) return;
  GR.rk.ref = dkey(x); grRenderRank();
}
async function grFetchRank(force) {
  const k = [GR.rk.scope, GR.rk.period, GR.rk.ref || todayKey()].join('|');
  if (!force && GR.rk.key === k && GR.rk.rows && Date.now() - GR.rk.at < 30e3) return;
  if (GR.rk.busy) return; GR.rk.busy = true;
  try { await Srv.syncSessions(); GR.rk.rows = await Srv.ranking(GR.rk.period, grRange().d, GR.rk.scope === 'all' ? null : GR.rk.scope); GR.rk.err = null; }
  catch (e) { GR.rk.err = '랭킹을 불러오지 못했어요'; GR.rk.rows = GR.rk.rows || []; }
  GR.rk.key = k; GR.rk.at = Date.now(); GR.rk.busy = false;
  if (R.tab === 'room' && D.roomView === 'rank') grRenderRank(true);
}
const grH = s => { s = Math.round(s / 60); const h = Math.floor(s / 60), m = s % 60; return h ? `${h}시간 ${pad(m)}분` : `${m}분`; };
function grRow(x) {
  const me = x.me;
  return `<div class="grrow${me ? ' me' : ''}"><span class="rk num${x.rk <= 3 ? ' t' + x.rk : ''}">${x.rk}</span>${me ? grMyAv(36) : grAv(x.avatar, x.nick, x.user_id, 36)}
    <div class="x"><b>${esc(x.nick || '이름 없음')}${me ? ' <em>나</em>' : ''}</b>${x.title ? `<small>${esc(x.title)}</small>` : ''}</div><span class="tm num">${grH(x.sec)}</span></div>`;
}
function grPod(x, place) {
  if (!x) return `<div class="pod p${place} empty"><div class="ph"></div></div>`;
  return `<div class="pod p${place}${x.me ? ' me' : ''}">${place === 1 ? '<svg class="crown" viewBox="0 0 24 24"><path d="M4 17.5L3 8l5 4 4-6.5 4 6.5 5-4-1 9.5z"/></svg>' : ''}
    ${x.me ? grMyAv(place === 1 ? 56 : 46) : grAv(x.avatar, x.nick, x.user_id, place === 1 ? 56 : 46)}<b>${esc(x.nick || '이름 없음')}</b><span class="num">${grH(x.sec)}</span><div class="ph"><i class="num">${x.rk}</i></div></div>`;
}
function grRenderRank(fromFetch) {
  native('setStatusBar', '#F2F4F6', true); document.querySelector('meta[name=theme-color]').content = '#F2F4F6';
  const app = $('#app'); app.classList.remove('dk');
  const sc = screen.querySelector('.scroll.grk'), y = sc ? sc.scrollTop : 0;
  const head = `<div class="head grkh"><span class="tt">랭킹</span><div class="rvt">${grViews()}</div><div class="av tap" data-act="profile">${AV}</div></div>`;
  if ((!Srv.ready && !Srv.demo) || !Srv.user) {
    screen.innerHTML = `<div class="scroll grk">${head}<div class="wrap">${grCard(Srv.ready ? `<b>공부 랭킹</b><p>로그인하면 오늘·이번 주·이번 달 공부 시간으로<br>전체 순위와 그룹 순위를 볼 수 있어요</p>${grLoginBtns()}` : '<b>랭킹은 곧 열려요</b><p>서버를 연결하는 중이에요</p>')}</div></div>`;
    return;
  }
  const G = Srv._groups || [];
  if (!Srv._groups) grLoadGroups().then(() => { if (D.roomView === 'rank' && R.tab === 'room') grRenderRank(true); });
  if (GR.rk.scope !== 'all' && !G.find(g => g.id === GR.rk.scope)) GR.rk.scope = 'all';
  const rg = grRange(), rows = GR.rk.rows || [], k = [GR.rk.scope, GR.rk.period, GR.rk.ref || todayKey()].join('|'), stale = GR.rk.key !== k;
  const mine = rows.find(x => x.me), top = rows.filter(x => x.rk <= 100);
  const total = rows.length ? rows[0].total : 0;
  const scopes = [['all', '전체']].concat(G.map(g => [g.id, g.name]));
  const body = stale && !fromFetch ? '<div class="grload">불러오는 중…</div>'
    : GR.rk.err ? `<div class="grload">${GR.rk.err}<br><span class="tap" data-rr>다시 시도</span></div>`
    : !top.length ? `<div class="grload">${GR.rk.scope === 'all' ? '이 기간에 공부한 사람이 아직 없어요' : '아직 기록이 없어요'}</div>`
    : `<div class="grpod">${grPod(top[1], 2)}${grPod(top[0], 1)}${grPod(top[2], 3)}</div>
       <div class="pcard grlist">${top.slice(3).map(grRow).join('') || '<div class="grload" style="padding:14px 0">4등부터 여기에 보여요</div>'}</div>`;
  screen.innerHTML = `<div class="scroll grk">${head}<div class="wrap">
    <div class="grsc">${scopes.map(([id, n]) => `<span class="tap${GR.rk.scope === id ? ' on' : ''}" data-rs="${id}">${esc(n)}</span>`).join('')}</div>
    <div class="pseg3">${[['day', '일간'], ['week', '주간'], ['month', '월간']].map(([p, n]) => `<span class="tap${GR.rk.period === p ? ' on' : ''}" data-rp="${p}">${n}</span>`).join('')}</div>
    <div class="pnav"><span class="tap" data-rn="-1">${pgBK}</span><b>${rg.label}</b><span class="tap${rg.now ? ' off' : ''}" data-rn="1">${pgNX}</span></div>
    ${Srv.demo ? '<div class="grdemo">미리보기 · 나 말고는 가상 멤버예요 (서버 연결 전)</div>' : ''}
    ${body}
    <div style="height:${mine ? 84 : 20}px"></div></div></div>
    ${mine && !stale ? `<div class="grmine">${grRow(mine)}<div class="grmt">${GR.rk.scope === 'all' ? `전체 ${total}명 중` : `그룹 ${total}명 중`} ${mine.rk}등${mine.rk > 1 && rows.find(x => x.rk === mine.rk - 1) ? ` · 한 단계 위까지 ${grH(rows.filter(x => x.rk < mine.rk).slice(-1)[0].sec - mine.sec)}` : ''}</div></div>` : ''}`;
  const s2 = screen.querySelector('.scroll.grk'); if (s2) s2.scrollTop = y;
  if (stale && !fromFetch) grFetchRank();
}
setInterval(() => { if (R.tab === 'room' && D.roomView === 'rank' && !R.page && Srv.user && !document.hidden) grFetchRank(); }, 30e3);

// ---------- 화면 탭 처리 ----------
screen.addEventListener('click', e => {
  if (R.tab !== 'room') return;
  const lg = e.target.closest('[data-login]'); if (lg) return Srv.login(lg.dataset.login);
  const v = e.target.closest('[data-rv]'); if (v) { D.roomView = v.dataset.rv; save(); if (v.dataset.rv !== 'group') grCamStop(); render(); return; }
  const ga = e.target.closest('[data-ga]');
  if (ga) {
    const a = ga.dataset.ga;
    if (a === 'new') return sheetNewGroup(); if (a === 'join') return sheetJoin(); if (a === 'groups') return sheetGroups();
    if (a === 'cam') return grCamToggle();
    if (a === 'rank') { GR.rk.scope = GR.gid || 'all'; D.roomView = 'rank'; save(); grCamStop(); render(); return; }
  }
  const t = e.target.closest('[data-gt]');
  if (t) { if (t.dataset.gt === grMe()) { D.roomView = 'me'; save(); grCamStop(); render(); } else grFrOpen(t.dataset.gt); return; }
  const rs = e.target.closest('[data-rs]'); if (rs) { GR.rk.scope = rs.dataset.rs; grRenderRank(); return; }
  const rp = e.target.closest('[data-rp]'); if (rp) { GR.rk.period = rp.dataset.rp; GR.rk.ref = null; grRenderRank(); return; }
  const rn = e.target.closest('[data-rn]'); if (rn) { grShift(+rn.dataset.rn); return; }
  if (e.target.closest('[data-rr]')) { grFetchRank(true); return; }
});

// 공부를 시작/멈출 때 바로 서버·그룹에 알림
const grStop0 = stopTimer;
stopTimer = function (...a) { const r = grStop0.apply(this, a); setTimeout(() => { Srv.syncSessions(); grTrack(true); }, 0); return r; };
window.stopTimer = stopTimer;
const grStart0 = startTimer;
startTimer = function (...a) { const r = grStart0.apply(this, a); setTimeout(() => grTrack(true), 0); return r; };
window.startTimer = startTimer;
window.addEventListener('online', () => Srv.syncSessions());

// 미션 '친구와 도전'에서 쓰던 친구 목록 → 내 그룹 멤버
window.Live = {
  async friends() {
    if (!Srv.user) return [];
    const G = await grLoadGroups(), seen = {}, out = [];
    for (const g of G) { try { for (const m of await Srv.members(g.id)) if (m.user_id !== grMe() && !seen[m.user_id]) { seen[m.user_id] = 1; out.push({ id: m.user_id, name: (m.profiles && m.profiles.nick) || '이름 없음', color: grColor(m.user_id), st: 'off' }); } } catch (e) { } }
    return out;
  },
  async setMe() { }, async cheer() { }, on() { },
};

// ---------- 스타일 ----------
document.head.insertAdjacentHTML('beforeend', `<style>
.grav{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;overflow:hidden;flex:none;color:#fff;font-style:normal;font-weight:700;background-size:cover}
.grav svg{width:100%;height:100%;display:block}
.lgrid.gsplit{grid-template-columns:repeat(12,minmax(0,1fr));grid-auto-rows:auto;gap:6px;overflow:hidden;align-content:stretch}
.ltile.sm .lb,.ltile.xs .lb{left:7px;right:7px;bottom:6px;gap:5px}
.ltile.sm .lb .grav,.ltile.xs .lb .grav{display:none}
.ltile.sm .lb b{font-size:11.5px}.ltile.sm .lb small{font-size:10px}
.ltile.xs .lb b{font-size:10.5px}.ltile.xs .lb small{display:none}
.ltile.sm .lb em,.ltile.xs .lb em{position:absolute;left:0;top:auto;bottom:15px;font-size:11px}
.ltile.xs .lb em{bottom:14px;font-size:10.5px}
.ltile.sm .ov,.ltile.xs .ov{font-size:11px}
.ltile.xs .grcb{left:5px;top:5px;padding:2px 5px;font-size:0;gap:0}.ltile.xs .grcb i{width:6px;height:6px}
.ltile.sm .grcb{font-size:9.5px}
.ltile .grlead{position:absolute;right:8px;top:8px;z-index:2;font-size:10.5px;font-weight:800;color:#1F2A44;background:#F3C969;padding:3px 8px;border-radius:999px}
.lgrid.c3{grid-template-columns:1fr 1fr 1fr;grid-auto-rows:minmax(132px,1fr);gap:7px}
.lgrid.c3 .ltile .lb{left:7px;right:7px;bottom:7px;gap:5px}
.lgrid.c3 .ltile .lb b{font-size:11.5px}.lgrid.c3 .ltile .lb small{font-size:10px}
.lgrid.c3 .ltile .lb em{position:absolute;right:0;top:-18px;font-size:11.5px}
.lgrid.c3 .ltile .lb .grav{display:none}
.lgrid.one{display:flex;align-items:center;justify-content:center;bottom:auto!important;top:156px}
.ltile{background-color:#22434A;background-size:cover;background-repeat:no-repeat}
.ltile .grcv{position:absolute;inset:0}
.ltile .grcv video{width:100%;height:100%;object-fit:cover;transform:scaleX(-1);display:block}
.ltile .grcb{position:absolute;left:8px;top:8px;z-index:2;display:flex;align-items:center;gap:4px;font-size:10px;font-weight:700;color:#fff;background:rgba(0,0,0,.35);padding:3px 7px 3px 6px;border-radius:999px;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.ltile .grcb i{width:6px;height:6px;border-radius:50%;background:#FF5A5F}
.lhd{gap:6px;padding:0 14px 0 18px;opacity:1}
.lhd .grsel{display:flex;align-items:center;gap:2px;color:#fff;min-width:0}
.lhd .grsel b{font-size:13.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:120px}
.lhd .grsel svg{width:16px;height:16px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.lhd .grst{display:flex;align-items:center;gap:5px;color:rgba(255,255,255,.78);font-size:11.5px;font-weight:600;white-space:nowrap}
.lhd .grst i{width:6px;height:6px;border-radius:50%;background:#3FB37F}
.lhd .grpill{margin-left:auto;font-size:11.5px;font-weight:700;color:#fff;background:rgba(0,0,0,.3);padding:5px 10px;border-radius:999px;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);white-space:nowrap}
.lhd .grpill+.grpill{margin-left:0}
.grcard{background:rgba(255,255,255,.94);color:#191F28;border-radius:22px;padding:22px 18px 18px;text-align:center;width:100%;box-shadow:0 8px 28px rgba(0,0,0,.18)}
.grcard b{display:block;font-size:17px;font-weight:800;letter-spacing:-.4px}
.grcard p{margin:8px 0 16px;font-size:13px;line-height:1.55;color:#6B7684}
.grbt{display:flex;gap:8px}.grbt div{flex:1;background:#1F2A44;color:#fff;font-size:14px;font-weight:700;padding:13px 0;border-radius:14px}
.grbt div.sub{background:#EEF1F5;color:#1F2A44}
.grlog{display:flex;flex-direction:column;gap:8px;margin-top:4px}
.grlog>div{display:flex;align-items:center;justify-content:center;gap:8px;height:48px;border-radius:12px;font-size:15px;font-weight:600}
.grlog .gk{background:#FEE500;color:rgba(0,0,0,.85)}
.grlog .gn{background:#03C75A;color:#fff}
.grlog .gg{background:#fff;color:#1F1F1F;box-shadow:inset 0 0 0 1px #DADCE0}
.grfine{font-size:11.5px;color:#8B95A1;text-align:center;margin:14px 0 4px;line-height:1.5}
.grin{padding:4px 0 14px}.grin input{width:100%;box-sizing:border-box;border:0;background:#F2F4F6;border-radius:14px;padding:15px 16px;font-size:16px;font-family:inherit;color:#191F28;outline:none}
.grls .srow.on b{color:#1F2A44}.grls .srow svg{width:18px;height:18px;fill:none;stroke:#3E7FA8;stroke-width:2.4;margin-left:6px}
.grinv{display:flex;align-items:center;gap:10px;background:#F2F4F6;border-radius:14px;padding:12px 14px;margin:12px 0 4px}
.grinv small{font-size:12px;color:#6B7684}.grinv b{flex:1;font-size:20px;letter-spacing:3px;color:#1F2A44}
.grinv span{font-size:13px;font-weight:700;color:#fff;background:#1F2A44;padding:7px 12px;border-radius:10px}
.grleave{text-align:center;font-size:13px;color:#E5484D;padding:14px 0 4px}
.froom .fart.cam{filter:none;background-size:cover}
/* 랭킹 */
.grk{background:#F2F4F6}
.grk .wrap{padding:0 16px 20px}
.grkh{padding:0 20px}
.grkh .rvt{background:#E5E8EB;backdrop-filter:none;-webkit-backdrop-filter:none}
.grkh .rvt span{color:#6B7684}.grkh .rvt span.on{background:#1F2A44;color:#fff}
.grsc{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:2px -16px 10px;padding:0 16px}
.grsc::-webkit-scrollbar{display:none}
.grsc span{flex:none;font-size:13px;font-weight:600;color:#4E5968;background:#fff;padding:7px 13px;border-radius:999px;box-shadow:inset 0 0 0 1px #E5E8EB;white-space:nowrap}
.grsc span.on{background:#1F2A44;color:#fff;box-shadow:none}
.grpod{display:flex;align-items:flex-end;gap:8px;margin:6px 0 10px}
.pod{flex:1;display:flex;flex-direction:column;align-items:center;min-width:0;position:relative}
.pod b{font-size:13px;font-weight:700;margin-top:6px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pod>span{font-size:12px;color:#6B7684;margin:2px 0 8px}
.pod .ph{width:100%;border-radius:16px 16px 6px 6px;background:#fff;display:flex;align-items:flex-start;justify-content:center;padding-top:10px;box-shadow:0 6px 18px rgba(20,28,48,.05)}
.pod .ph i{font-style:normal;font-size:22px;font-weight:800;color:#B0B8C1}
.pod.p1 .ph{height:96px;background:#1F2A44}.pod.p1 .ph i{color:#F3C969;font-size:28px}
.pod.p2 .ph{height:70px}.pod.p3 .ph{height:56px}
.pod.p2 .ph i{color:#8B95A1}.pod.p3 .ph i{color:#C08A5B}
.pod.empty .ph{opacity:.45}
.pod.me b{color:#3E7FA8}
.pod .crown{width:26px;height:26px;fill:#F3C969;margin-bottom:2px}
.pod.p1 .grav{box-shadow:0 0 0 3px #F3C969}
.grlist{padding:6px 14px}
.grrow{display:flex;align-items:center;gap:11px;padding:10px 0;border-bottom:1px solid #F2F4F6}
.grrow:last-child{border-bottom:0}
.grrow .rk{width:26px;text-align:center;font-size:15px;font-weight:800;color:#4E5968}
.grrow .x{flex:1;min-width:0}
.grrow .x b{display:block;font-size:14.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.grrow .x b em{font-style:normal;font-size:11px;color:#fff;background:#3E7FA8;border-radius:6px;padding:1px 5px;margin-left:3px;vertical-align:1px}
.grrow .x small{display:block;font-size:11.5px;color:#8B95A1;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.grrow .tm{font-size:14px;font-weight:700;color:#191F28}
.grmine{position:absolute;left:12px;right:12px;bottom:10px;background:#1F2A44;border-radius:18px;padding:4px 14px 10px;box-shadow:0 10px 30px rgba(20,28,48,.25)}
.grmine .grrow{border:0}.grmine .grrow .rk,.grmine .grrow .x b,.grmine .grrow .tm{color:#fff}.grmine .grrow .x small{color:rgba(255,255,255,.6)}
.grmine .grrow .x b em{background:rgba(255,255,255,.18)}
.grmt{font-size:11.5px;color:rgba(255,255,255,.65);padding-left:37px;margin-top:-4px}
.grload{text-align:center;color:#8B95A1;font-size:13.5px;padding:48px 0;line-height:1.7}
.grload span{color:#3E7FA8;font-weight:700}
.grk .grcard{margin-top:24px;box-shadow:0 6px 18px rgba(20,28,48,.05)}
</style>`);
