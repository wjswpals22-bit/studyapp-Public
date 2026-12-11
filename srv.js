'use strict';
/* =========================================================
   채움 서버 연결 (Supabase)
   config.js 의 window.SB_CFG = { url, key } 가 비어 있으면 서버 없이 동작 (랭킹·그룹방은 '준비 중')
   Srv.login('google'|'kakao'|'naver')  로그인 (구글 = Supabase 기본, 카카오·네이버 = social-login 함수)
   Srv.user / Srv.prof                  로그인한 사람 / 내 서버 프로필
   Srv.syncSessions()                   이 기기의 공부 기록을 서버로 (공부 중이면 1분마다 진행분도)
   Srv.ranking(period, day, groupId)    랭킹 (일/주/월, 전체 또는 그룹)
   Srv.groups() / create / join / leave 그룹 공부방
   Srv.room(groupId)                    그룹방 실시간 채널 (누가 공부 중인지, 카메라 사진, 응원)
   ========================================================= */
const Srv = (() => {
  const cfg = window.SB_CFG || {};
  const ready = !!(cfg.url && cfg.key && window.supabase);
  const isApp = !!(window.Android && window.Android.openUrl);
  const REDIRECT = isApp ? 'kr.studyapp.app://auth' : (location.origin + location.pathname);
  const H = {};
  const emit = (ev, x) => (H[ev] || []).forEach(f => { try { f(x); } catch (e) { console.error(e); } });
  const sb = ready ? supabase.createClient(cfg.url, cfg.key, {
    auth: { flowType: 'pkce', detectSessionInUrl: !isApp, persistSession: true, autoRefreshToken: true, storageKey: 'chaeum.auth' },
  }) : null;
  const S = { ready, sb, user: null, prof: null, isApp };
  S.on = (ev, cb) => { (H[ev] = H[ev] || []).push(cb); };

  // ---------- 로그인 ----------
  const openOut = u => { if (isApp) window.Android.openUrl(u); else location.assign(u); };
  S.login = async p => {
    if (!ready) return toast('서버 준비 중이에요');
    try { localStorage.setItem('chaeum.loginP', p); } catch (e) { }
    if (p === 'kakao' || p === 'naver') return openOut(`${cfg.url}/functions/v1/social-login?p=${p}&to=${encodeURIComponent(REDIRECT)}`);
    const { data, error } = await sb.auth.signInWithOAuth({ provider: p, options: { redirectTo: REDIRECT, skipBrowserRedirect: true } });
    if (error) return toast('로그인을 시작하지 못했어요');
    openOut(data.url);
  };
  S.logout = async () => { if (ready) await sb.auth.signOut(); S.user = null; S.prof = null; emit('auth', null); };
  S.deleteMe = async () => { const { error } = await sb.rpc('delete_me'); if (error) throw error; await sb.auth.signOut().catch(() => { }); S.user = null; S.prof = null; delete D.srv; save(); emit('auth', null); };
  // 로그인하고 돌아온 주소 처리 (앱: kr.studyapp.app://auth?..., 웹: ?code= 는 라이브러리가, ?nv= 는 여기서)
  async function handleUrl(u) {
    let q; try { q = new URL(u.replace(/^kr\.studyapp\.app:\/\//, 'https://app/')).searchParams; } catch (e) { return; }
    if (q.get('nv')) { const { error } = await sb.auth.verifyOtp({ token_hash: q.get('nv'), type: 'magiclink' }); if (error) toast('로그인하지 못했어요 · 다시 시도해 주세요'); }
    else if (q.get('code') && isApp) { const { error } = await sb.auth.exchangeCodeForSession(q.get('code')); if (error) toast('로그인하지 못했어요 · 다시 시도해 주세요'); }
    else if (q.get('nv_err') || q.get('error')) toast(q.get('nv_err') === 'cancel' || q.get('error') === 'access_denied' ? '로그인을 취소했어요' : '로그인하지 못했어요 · 다시 시도해 주세요');
  }
  window.onDeepLink = u => { if (ready) handleUrl(u); };

  // ---------- 내 프로필 (닉네임·사진·테마·칭호를 서버에 맞춰 둠) ----------
  function myAvatar() {
    if (D.me && D.me.pfp && D.gc && D.gc.own && D.gc.own[D.me.pfp]) return 'pfp:' + D.me.pfp;
    const p = D.me && D.me.photo; if (!p) return null;
    if (S._avSrc === p) return S._av;
    // 사진은 64px로 줄여서 (랭킹·그룹방 동그라미용)
    const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 64; c.getContext('2d').drawImage(img, 0, 0, 64, 64); S._avSrc = p; S._av = c.toDataURL('image/jpeg', .7); S.pushProfile(); }; img.src = p;
    return S._av || null;
  }
  const myTitle = () => { try { const t = typeof acTitle === 'function' ? acTitle() : null; return t && t.text ? String(t.text).slice(0, 30) : null; } catch (e) { return null; } };
  S.pushProfile = async () => {
    if (!S.user) return;
    const v = { nick: ((D.me && D.me.name) || '').slice(0, 16), avatar: myAvatar(), theme: (window.curTheme ? curTheme().k : 'lofi'), title: myTitle() };
    const key = JSON.stringify(v); if (key === S._pk) return; S._pk = key;
    const { data } = await sb.from('profiles').update(v).eq('id', S.user.id).select().single();
    if (data) S.prof = data;
  };
  async function loadProfile() {
    const { data } = await sb.from('profiles').select('*').eq('id', S.user.id).single();
    S.prof = data;
    // 이 기기에 닉네임이 없으면 서버(소셜 계정 이름)에서 가져옴
    if (data && data.nick && !(D.me && D.me.name)) { D.me = D.me || { id: 'u_' + uid() }; D.me.name = data.nick; save(); }
  }

  // ---------- 공부 기록 올리기 ----------
  // 처음 로그인한 계정이면 최근 35일 기록을 올리고, 다른 계정으로 바꿨으면 로그인 이후 기록만 올림
  const iso = t => new Date(t).toISOString();
  S.syncSessions = async () => {
    if (!S.user || S._syncing) return; S._syncing = true;
    try {
      D.srv = D.srv || {};
      if (D.srv.uid !== S.user.id) { D.srv = { uid: S.user.id, from: D.srv.uid ? Date.now() : Date.now() - 35 * 864e5, upto: 0 }; save(); }
      const lim = Math.max(D.srv.from, Date.now() - 39 * 864e5);
      let rows = D.sessions.filter(r => r.e > Math.max(D.srv.upto - 60e3, lim) && r.e - r.s >= 1000 && r.e - r.s <= 12 * 3600e3)
        .map(r => ({ cid: String(r.s), started_at: iso(Math.max(r.s, lim)), ended_at: iso(Math.min(r.e, Date.now())) }));
      if (D.running && Date.now() - D.running.start >= 60e3 && D.running.start >= lim) // 공부 중이면 지금까지 한 만큼
        rows.push({ cid: String(D.running.start), started_at: iso(D.running.start), ended_at: iso(Math.min(Date.now(), D.running.start + 12 * 3600e3, D.running.pomo ? D.running.pomo.end : Infinity)) });
      const uq = {}; rows.forEach(r => { uq[r.cid] = r; }); rows = Object.values(uq); // 같은 시작 시각이 두 번 들어가면 서버가 거절함 → 하나만
      for (let i = 0; i < rows.length; i += 200) {
        const { error } = await sb.from('study_sessions').upsert(rows.slice(i, i + 200), { onConflict: 'user_id,cid' });
        if (error) throw error;
      }
      const last = D.sessions.reduce((m, r) => Math.max(m, r.e), 0);
      if (last > (D.srv.upto || 0)) { D.srv.upto = last; save(); }
      emit('synced');
    } catch (e) { console.warn('sync', e); }
    finally { S._syncing = false; }
  };

  // ---------- 랭킹 ----------
  const kday = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  S.ranking = async (period, day, gid) => {
    const { data, error } = await sb.rpc('ranking', { p_period: period, p_day: day ? kday(day) : null, p_group: gid || null, p_limit: 100 });
    if (error) throw error; return data || [];
  };

  // ---------- 그룹 ----------
  const errKo = e => /full/.test(e.message) ? '방이 꽉 찼어요 (최대 10명)' : /no such/.test(e.message) ? '없는 초대 코드예요' : /too many/.test(e.message) ? '그룹은 5개까지 들어갈 수 있어요' : '잠시 후 다시 시도해 주세요';
  S.groups = async () => { const { data, error } = await sb.rpc('my_groups'); if (error) throw error; S._groups = data || []; return S._groups; };
  S.createGroup = async name => { const { data, error } = await sb.rpc('create_group', { p_name: name }); if (error) throw new Error(errKo(error)); return data; };
  S.joinGroup = async code => { const { data, error } = await sb.rpc('join_group', { p_code: code }); if (error) throw new Error(errKo(error)); return data; };
  S.leaveGroup = async gid => { const { error } = await sb.rpc('leave_group', { p_group: gid }); if (error) throw new Error(errKo(error)); };
  S.members = async gid => {
    const { data, error } = await sb.from('group_members').select('user_id, joined_at').eq('group_id', gid).order('joined_at');
    if (error) throw error;
    const ids = (data || []).map(m => m.user_id);
    const pr = ids.length ? (await sb.from('profiles').select('id, nick, avatar, theme, title').in('id', ids)).data || [] : [];
    return (data || []).map(m => ({ ...m, profiles: pr.find(x => x.id === m.user_id) || {} }));
  };

  // ---------- 그룹방 실시간 ----------
  // presence: 내 상태 {st:'on'|'rest', sub, start, today, th, cam}
  // broadcast 'cam': 카메라 사진 (서버에 저장하지 않고 지금 들어와 있는 멤버에게만 전달)
  // broadcast 'cheer': 응원
  let RM = null;
  S.room = async gid => {
    if (RM && RM.gid === gid) return RM;
    S.leaveRoom();
    await sb.realtime.setAuth();
    const ch = sb.channel('room:' + gid, { config: { private: true, presence: { key: S.user.id }, broadcast: { self: false } } });
    RM = { gid, ch, ps: {}, cams: {}, joined: false };
    const me = RM;
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState(), o = {};
      for (const k in st) { const a = st[k]; if (a && a.length) o[k] = a[a.length - 1]; }
      me.ps = o; emit('presence', o);
    });
    ch.on('broadcast', { event: 'cam' }, ({ payload }) => { if (payload && payload.u) { me.cams[payload.u] = { j: payload.j, t: Date.now() }; emit('cam', payload.u); } });
    ch.on('broadcast', { event: 'cheer' }, ({ payload }) => { if (payload && payload.to === S.user.id) emit('cheer', payload); });
    ch.subscribe(s => { if (s === 'SUBSCRIBED') { me.joined = true; if (me.last) ch.track(me.last); emit('roomjoin', gid); } });
    return RM;
  };
  S.leaveRoom = () => { if (RM) { try { sb.removeChannel(RM.ch); } catch (e) { } RM = null; } };
  S.track = st => { if (!RM) return; const k = JSON.stringify(st); if (k === RM.lk) return; RM.lk = k; RM.last = st; if (RM.joined) RM.ch.track(st); };
  S.sendCam = j => { if (RM && RM.joined) RM.ch.send({ type: 'broadcast', event: 'cam', payload: { u: S.user.id, j } }); };
  S.cheer = (to, e) => { if (RM && RM.joined) RM.ch.send({ type: 'broadcast', event: 'cheer', payload: { to, from: S.user.id, nick: (S.prof && S.prof.nick) || '', e } }); };
  S.roomState = () => RM;

  // ---------- 시작 ----------
  if (ready) {
    sb.auth.onAuthStateChange((ev, ses) => {
      const u = ses ? ses.user : null, was = S.user && S.user.id;
      S.user = u;
      if (u && was !== u.id) setTimeout(async () => {
        await loadProfile().catch(() => { });
        if (ev === 'SIGNED_IN') { const p = localStorage.getItem('chaeum.loginP'); if (p) { localStorage.removeItem('chaeum.loginP'); toast('로그인했어요'); } }
        S.pushProfile(); S.syncSessions(); emit('auth', u);
      }, 0);
      if (!u && was) emit('auth', null);
    });
    // 웹: 네이버/카카오에서 돌아온 ?nv= 처리 후 주소 정리
    if (!isApp && /[?&](nv|nv_err|code|error)=/.test(location.search)) {
      const u = location.href; setTimeout(() => history.replaceState(null, '', location.pathname), 1500);
      if (/[?&](nv|nv_err)=/.test(location.search)) handleUrl(u);
    }
    // 앱: 꺼져 있다가 로그인 링크로 켜졌으면
    try { const d = isApp && window.Android.takeDeepLink && window.Android.takeDeepLink(); if (d) handleUrl(d); } catch (e) { }
    setInterval(() => { if (S.user && D.running) S.syncSessions(); }, 60e3); // 공부 중엔 1분마다
    setInterval(() => { if (S.user) S.pushProfile(); }, 30e3);
  }
  return S;
})();
window.Srv = Srv;
