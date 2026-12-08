'use strict';
/* =========================================================
   커뮤니티 — 게시판
   지금은 서버가 없어서 글/댓글/좋아요를 이 기기 안(localStorage)에 저장해요.
   나중에 서버를 붙일 때는 아래 Store 의 함수 안만 fetch() 로 바꾸면 돼요.
   (화면 코드는 모두 Store 를 통해서만 데이터를 읽고 써요. 모든 함수가 Promise 를 돌려줘요.)
   ========================================================= */
const BOARDS = [ // 커뮤니티 첫 화면에 이 순서로 보여요
  { k: 'free', n: '자유', d: '공부하다 쉬는 시간에 수다', c: '#9DB9EE' },
  { k: 'proof', n: '공부 인증', d: '오늘 공부한 기록을 인증해요', c: '#93CFA8' },
  { k: 'qna', n: '공부 질문', d: '모르는 문제, 공부법을 물어봐요', c: '#F2C878' },
  { k: 'tip', n: '수험 정보', d: '시험 일정, 공부 꿀팁을 나눠요', c: '#8ECFD0' },
  { k: 'group', n: '스터디 모집', d: '같이 공부할 친구를 찾아요', c: '#B9A6E8' },
  { k: 'worry', n: '고민 상담', d: '슬럼프, 진로 고민을 털어놔요', c: '#F4A99A' },
];
const HOT = { k: 'hot', n: '인기글', d: '최근 7일 동안 좋아요·댓글이 많은 글' };
const boardOf = k => k === 'hot' ? HOT : BOARDS.find(b => b.k === k) || BOARDS[0];
const boardName = k => (BOARDS.find(b => b.k === k) || {}).n || '';

// ---------- 저장소 (서버 자리) ----------
const CKEY = 'studyapp.community.v1';
const Store = (() => {
  let db;
  const now = Date.now(), H = 3600e3;
  const seed = () => ({ v: 1, posts: [ // 처음 열었을 때 비어 보이지 않게 넣어 둔 예시 글 (서버가 붙으면 사라져요)
    { id: 'ex1', ex: 1, board: 'proof', author: { id: 'u_bear', name: '공부하는곰' }, title: '오늘 6시간 채웠어요', body: '수학 미적분 단원 끝! 내일은 확통 시작합니다. 다들 화이팅', study: { sec: 21900, subs: [{ n: '수학', c: '#9DB9EE', s: 13200 }, { n: '영어', c: '#93CFA8', s: 8700 }] }, at: now - 2 * H, likes: ['u_cat', 'u_owl'], comments: [{ id: 'c1', author: { id: 'u_cat', name: '새벽고양이' }, body: '대박 저도 오늘 따라가볼게요', at: now - 1.5 * H }] },
    { id: 'ex2', ex: 1, board: 'qna', author: { id: 'u_owl', name: '밤샘부엉이' }, title: '영단어 하루에 몇 개씩 외우세요?', body: '하루 100개씩 하는데 다음 날 반도 기억이 안 나요ㅠ 복습 주기를 어떻게 잡으시나요?', at: now - 5 * H, likes: ['u_bear'], comments: [{ id: 'c2', author: { id: 'u_bear', name: '공부하는곰' }, body: '저는 50개씩 하고 1일, 3일, 7일 뒤에 다시 봐요!', at: now - 4 * H }, { id: 'c3', author: { id: 'u_fox', name: '여우의서재' }, body: '외운 날 자기 전에 한 번 더 보는 게 제일 효과 있었어요', at: now - 3 * H }] },
    { id: 'ex3', ex: 1, board: 'group', author: { id: 'u_fox', name: '여우의서재' }, title: '아침 7시 기상 스터디 같이 하실 분 (3/5)', body: '매일 7시에 스터디룸 들어와서 공부 시작 인증하는 방식이에요. 주말은 자율! 댓글 남겨주세요', at: now - 9 * H, likes: [], comments: [] },
    { id: 'ex4', ex: 1, board: 'free', author: { id: 'u_cat', name: '새벽고양이' }, title: '로파이 고양이 테마 너무 좋다', body: '비 오는 소리 틀어놓고 하니까 집중 잘 돼요', at: now - 26 * H, likes: ['u_bear', 'u_owl', 'u_fox'], comments: [] },
    { id: 'ex5', ex: 1, board: 'tip', author: { id: 'u_bear', name: '공부하는곰' }, title: '타임테이블 계획 세울 때 꿀팁', body: '할 일 시간을 딱 맞게 잡지 말고 10~20분씩 여유를 두면 밀려도 하루가 안 무너져요.', at: now - 50 * H, likes: ['u_fox'], comments: [] },
    { id: 'ex6', ex: 1, board: 'worry', author: { id: 'u_owl', name: '밤샘부엉이' }, title: '모의고사 망치고 멘탈이 나갔어요', body: '3주 동안 열심히 했는데 점수가 그대로예요. 계속 이렇게 하는 게 맞는지 모르겠어요', at: now - 3 * H, likes: ['u_bear', 'u_cat', 'u_fox', 'u_deer'], comments: [{ id: 'c4', author: { id: 'u_deer', name: '느긋한사슴' }, body: '점수는 계단식으로 올라요. 저도 두 달 그대로였다가 한 번에 올랐어요', at: now - 2.6 * H }, { id: 'c5', author: { id: 'u_bear', name: '공부하는곰' }, body: '틀린 문제 유형만 따로 모아보세요. 생각보다 몇 개 안 돼요', at: now - 2.2 * H }, { id: 'c6', author: { id: 'u_cat', name: '새벽고양이' }, body: '오늘은 푹 자고 내일 다시 해요 화이팅', at: now - 1.8 * H }] },
    { id: 'ex7', ex: 1, board: 'tip', author: { id: 'u_deer', name: '느긋한사슴' }, title: '시험 2주 전 복습 순서 정리', body: '1주차: 개념 노트 한 번 훑기 + 틀린 문제 다시 풀기\n2주차: 기출 시간 재고 풀기, 마지막 3일은 오답만', at: now - 7 * H, likes: ['u_bear', 'u_owl', 'u_cat', 'u_fox', 'u_mole'], comments: [{ id: 'c7', author: { id: 'u_mole', name: '두더지공부' }, body: '저장해갑니다', at: now - 6 * H }] },
    { id: 'ex8', ex: 1, board: 'free', author: { id: 'u_mole', name: '두더지공부' }, title: '도서관 자리 맡기 성공', body: '창가 자리 잡았어요 오늘은 8시간 목표!', at: now - 40 * 60e3, likes: ['u_deer'], comments: [] },
    { id: 'ex9', ex: 1, board: 'qna', author: { id: 'u_deer', name: '느긋한사슴' }, title: '국어 비문학 시간 줄이는 법 있나요?', body: '한 지문에 10분 넘게 걸려요. 문단 요약하면서 읽으면 더 느려지는 것 같은데 어떻게 하세요?', at: now - 1.2 * H, likes: [], comments: [] },
    { id: 'ex10', ex: 1, board: 'proof', author: { id: 'u_mole', name: '두더지공부' }, title: '30일 연속 공부 달성', body: '매일 2시간 이상 채우기 한 달 성공했어요. 다음 목표는 60일!', at: now - 20 * H, likes: ['u_bear', 'u_owl', 'u_cat', 'u_fox', 'u_deer', 'u_x1'], comments: [{ id: 'c8', author: { id: 'u_fox', name: '여우의서재' }, body: '와 진짜 대단해요', at: now - 19 * H }, { id: 'c9', author: { id: 'u_owl', name: '밤샘부엉이' }, body: '자극 받고 갑니다', at: now - 18 * H }] },
    { id: 'ex11', ex: 1, board: 'group', author: { id: 'u_cat', name: '새벽고양이' }, title: '밤 10시~1시 같이 공부해요 (2/4)', body: '스터디룸에서 같이 켜놓고 공부해요. 말 안 해도 돼요!', at: now - 30 * H, likes: ['u_mole'], comments: [] },
  ] });
  const load = () => { if (db) return db; try { db = JSON.parse(localStorage.getItem(CKEY)); } catch (e) { db = null; } if (!db || !db.posts) { db = seed(); persist(); }
    else if (!db.v2) { const have = new Set(db.posts.map(p => p.id)); for (const p of seed().posts) if (!have.has(p.id)) db.posts.push(p); db.posts.sort((x, y) => y.at - x.at); }
    db.v2 = 1; return db; };
  const persist = () => { try { localStorage.setItem(CKEY, JSON.stringify(db)); } catch (e) { toast('저장 공간이 부족해요. 사진을 줄여주세요'); throw e; } };
  const clone = x => JSON.parse(JSON.stringify(x));
  const find = id => load().posts.find(p => p.id === id);
  const score = p => p.likes.length * 2 + p.comments.length * 3; // 인기 = 좋아요·댓글 수 (같으면 최신 순)
  return {
    async list({ board = 'all', sort = 'new', q = '' } = {}) {
      let a = load().posts.filter(p => board === 'all' || p.board === board);
      if (q) a = a.filter(p => (p.title + ' ' + p.body).includes(q));
      a.sort(sort === 'hot' ? (x, y) => score(y) - score(x) || y.at - x.at : (x, y) => y.at - x.at);
      return clone(a);
    },
    async latest() { const m = {}; for (const p of load().posts) if (!m[p.board] || p.at > m[p.board].at) m[p.board] = p; return clone(m); },
    async hot(n = 50) { // 최근 7일 글 중 좋아요·댓글이 있는 글 (없으면 전체 기간)
      const all = load().posts.filter(p => score(p) > 0), wk = Date.now() - 7 * 864e5;
      let a = all.filter(p => p.at >= wk); if (a.length < 3) a = all;
      return clone(a.sort((x, y) => score(y) - score(x) || y.at - x.at).slice(0, n));
    },
    async get(id) { const p = find(id); return p ? clone(p) : null; },
    async create({ board, title, body, img, study }) {
      const p = { id: uid(), board, author: me(), title, body, img: img || null, study: study || null, at: Date.now(), likes: [], comments: [] };
      load().posts.unshift(p); persist(); return clone(p);
    },
    async update(id, patch) { const p = find(id); if (!p || p.author.id !== me().id) return null; Object.assign(p, patch, { edited: Date.now() }); persist(); return clone(p); },
    async remove(id) { const d = load(); const i = d.posts.findIndex(p => p.id === id); if (i < 0 || d.posts[i].author.id !== me().id) return false; d.posts.splice(i, 1); persist(); return true; },
    async like(id) { const p = find(id); if (!p) return null; const u = me().id, i = p.likes.indexOf(u); i < 0 ? p.likes.push(u) : p.likes.splice(i, 1); persist(); return clone(p); },
    async comment(id, body) { const p = find(id); if (!p) return null; p.comments.push({ id: uid(), author: me(), body, at: Date.now() }); persist(); return clone(p); },
    async uncomment(id, cid) { const p = find(id); if (!p) return null; const i = p.comments.findIndex(c => c.id === cid && c.author.id === me().id); if (i >= 0) p.comments.splice(i, 1); persist(); return clone(p); },
    // ----- 게시판 만들기 요청 → 운영자 허가 → 게시판 생김 -----
    // 서버가 붙으면: requestBoard = 요청 문서 저장, myRequests = 내 요청만, pending/decide = 운영자 계정만 가능 (서버 규칙으로 막음)
    async requestBoard({ n, d, why }) { const x = load(); x.reqs = x.reqs || []; const r = { id: uid(), n, d, why, by: { id: me().id, name: me().name }, at: Date.now(), st: 'wait' }; x.reqs.push(r); persist(); return clone(r); },
    async myRequests() { return clone((load().reqs || []).filter(r => r.by.id === me().id).sort((a, b) => b.at - a.at)); },
    async pending() { return clone((load().reqs || []).filter(r => r.st === 'wait').sort((a, b) => a.at - b.at)); },
    async decide(id, ok, memo) {
      const x = load(), r = (x.reqs || []).find(q => q.id === id); if (!r || r.st !== 'wait') return null;
      r.st = ok ? 'ok' : 'no'; r.memo = memo || ''; r.done = Date.now();
      if (ok) { x.boards = x.boards || []; const k = 'b_' + r.id; x.boards.push({ k, n: r.n, d: r.d, c: UC[x.boards.length % UC.length] }); r.k = k; }
      persist(); syncBoards(); return clone(r);
    },
    async customBoards() { return clone(load().boards || []); },
    async rename(name) { for (const p of load().posts) { if (p.author.id === me().id) p.author.name = name; for (const c of p.comments) if (c.author.id === me().id) c.author.name = name; } persist(); },
  };
})();

// 허가된 게시판을 기본 게시판 뒤에 붙임
function syncBoards() { Store.customBoards().then(bs => { for (const b of bs) if (!BOARDS.some(x => x.k === b.k)) BOARDS.push(b); }); }

// 내 계정 (서버가 붙으면 로그인 정보로 바뀜)
function me() { if (!D.me) { D.me = { id: 'u_' + uid(), name: '' }; save(); } return D.me; }

// ---------- 도우미 ----------
function ago(t) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return '방금'; if (s < 3600) return `${Math.floor(s / 60)}분 전`; if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  const d = new Date(t); return s < 7 * 86400 ? `${Math.floor(s / 86400)}일 전` : `${d.getMonth() + 1}.${d.getDate()}`;
}
const UC = ['#F4A99A', '#9DB9EE', '#93CFA8', '#F2C878', '#B9A6E8', '#8ECFD0', '#F0A8C8'];
const ucol = id => UC[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % UC.length];
const uav = (a, sz) => `<i class="cav" style="background:${ucol(a.id)};width:${sz}px;height:${sz}px;font-size:${Math.round(sz * .44)}px">${esc((a.name || '?').slice(0, 1))}</i>`;
const IC = {
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  cmt: '<svg viewBox="0 0 24 24"><path d="M4.5 5.5h15v10h-9l-4 3.5v-3.5h-2z"/></svg>',
  pen: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="18.5" r="1.4"/></svg>',
  img: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 15l-5-4.5-8 8"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="M4 12l16-7-6 15-2.5-6z"/></svg>',
};
function studyCard(st) {
  if (!st) return '';
  const tot = st.sec || 1;
  return `<div class="cstudy"><div class="h"><span>오늘 공부시간</span><b class="num">${hms(st.sec)}</b></div>
    <div class="bar">${st.subs.map(s => `<i style="background:${s.c};flex:${s.s / tot}"></i>`).join('')}</div>
    <div class="ls">${st.subs.map(s => `<span><i style="background:${s.c}"></i>${esc(s.n)} ${kdur(s.s / 60)}</span>`).join('')}</div></div>`;
}
function todayStudy() {
  const k = todayKey(), subs = [];
  for (const s of D.subjects) { const sec = studiedSec(k, s.id); if (sec >= 1) subs.push({ n: s.name, c: s.c, s: Math.round(sec) }); }
  subs.sort((a, b) => b.s - a.s);
  return { sec: Math.round(studiedSec(k)), subs };
}
function pickImage(cb) { // 사진 고르기 → 긴 변 900px JPEG
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; const fr = new FileReader();
    fr.onload = () => { const img = new Image(); img.onload = () => { const M = 900, sc = Math.min(1, M / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); cb(cv.toDataURL('image/jpeg', .75)); }; img.src = fr.result; };
    fr.readAsDataURL(f); };
  inp.click();
}

// ---------- 화면 상태 ----------
// board: 'home' = 게시판 모음(첫 화면), 'hot' = 인기글, 그 외 = 각 게시판
const C = { board: 'home', sort: 'new', post: null, write: null, scroll: 0, hscroll: 0 };
window.commBack = function () {
  if (C.write) { leaveWrite(); return true; }
  if (C.post) { C.post = null; renderCommunity(); return true; }
  if (C.board !== 'home') { C.board = 'home'; C.scroll = 0; renderCommunity(); return true; }
  return false;
};

function renderCommunity() {
  if (C.write) return renderWrite();
  if (C.post) return renderPost();
  if (C.board === 'home') return renderCommHome();
  renderList();
}

const postRow = (p, rank) => `<div class="cpost tap" data-cp="${p.id}">
      <div class="cm1">${rank ? `<span class="crk num">${rank}</span>` : ''}${C.board === 'hot' ? `<em>${boardName(p.board)}</em>` : ''}${p.ex ? '<u>예시</u>' : ''}</div>
      <div class="cbody"><div class="tx"><b>${esc(p.title)}</b><p>${esc(p.body)}</p></div>${p.img ? `<img src="${p.img}" alt="">` : ''}</div>
      ${p.study ? `<div class="cst"><i></i>오늘 공부 <b class="num">${hm(p.study.sec)}</b></div>` : ''}
      <div class="cmeta"><span class="au">${esc(p.author.name)}</span><span>${ago(p.at)}</span><span class="rr"><span class="${p.likes.includes(me().id) ? 'lk' : ''}">${IC.heart}${p.likes.length}</span><span>${IC.cmt}${p.comments.length}</span></span></div>
    </div>`;

// ----- 커뮤니티 첫 화면: 게시판별 최근 글 + 인기글 -----
async function renderCommHome() {
  const [last, hot] = await Promise.all([Store.latest(), Store.hot(4)]);
  const DAY = 864e5;
  screen.innerHTML = `<div class="scroll comm"><div class="wrap">
    <div class="head" style="padding:0 4px"><span class="tt">커뮤니티</span><div class="av tap" data-act="profile">${AV}</div></div>
    <div class="cnote">서버 연결 전이라 예시 글이 보여요. 내 글은 이 폰에만 저장돼요.</div>
    <div class="csec"><b>게시판</b></div>
    <div class="cboards">${BOARDS.map(b => { const p = last[b.k], nw = p && Date.now() - p.at < DAY;
      return `<div class="cbrow tap" data-cb="${b.k}"><i class="dot" style="background:${b.c}"></i>
        <div class="tx"><b>${b.n}${nw ? '<span class="nw"></span>' : ''}</b><p>${p ? esc(p.title) : '아직 글이 없어요'}</p></div>
        <span class="tm">${p ? ago(p.at) : ''}</span></div>`; }).join('')}
      <div class="cbreq tap" data-cq="1"><span>+</span>게시판 만들기 요청</div></div>
    <div class="csec"><b>인기글</b><span class="tap" data-cb="hot">전체 보기${IC.next}</span></div>
    <div class="chot">${hot.length ? hot.map((p, i) => `<div class="chrow tap" data-cp="${p.id}"><span class="crk num">${i + 1}</span>
        <div class="tx"><b>${esc(p.title)}</b><p><span>${boardName(p.board)}</span><span class="${p.likes.includes(me().id) ? 'lk' : ''}">${IC.heart}${p.likes.length}</span><span>${IC.cmt}${p.comments.length}</span></p></div></div>`).join('')
      : '<div class="cnone">좋아요·댓글을 받은 글이 여기에 모여요</div>'}</div>
    <div style="height:110px"></div>
  </div></div>
  <div class="cfab tap" data-cw="1">${IC.pen}글쓰기</div>`;
  const sc = screen.querySelector('.scroll'); if (sc) sc.scrollTop = C.hscroll;
}

// ----- 게시판 글 목록 (각 게시판 / 인기글) -----
async function renderList() {
  const hot = C.board === 'hot', b = boardOf(C.board);
  const posts = hot ? await Store.hot() : await Store.list({ board: C.board, sort: C.sort });
  screen.innerHTML = `<div class="scroll comm"><div class="wrap">
    <div class="head chd"><button class="bk tap" data-cx="home">${IC.back}</button><span class="tt">${b.n}</span><div class="av tap" data-act="profile">${AV}</div></div>
    <div class="csub"><span>${esc(b.d)}</span>${hot ? '' : `<div class="csort"><span class="tap${C.sort === 'new' ? ' on' : ''}" data-cs="new">최신</span><span class="tap${C.sort === 'hot' ? ' on' : ''}" data-cs="hot">인기</span></div>`}</div>
    <div class="clist">${posts.length ? posts.map((p, i) => postRow(p, hot ? i + 1 : 0)).join('') : `<div class="cempty"><b>아직 글이 없어요</b><p>${hot ? '좋아요·댓글을 받은 글이 여기에 모여요' : '첫 글을 남겨보세요'}</p></div>`}</div>
    <div style="height:110px"></div>
  </div></div>
  <div class="cfab tap" data-cw="1">${IC.pen}글쓰기</div>`;
  const sc = screen.querySelector('.scroll'); if (sc) sc.scrollTop = C.scroll;
}

// ----- 글 보기 -----
async function renderPost() {
  const p = await Store.get(C.post);
  if (!p) { C.post = null; return renderCommunity(); }
  const mine = p.author.id === me().id, liked = p.likes.includes(me().id);
  screen.innerHTML = `<div class="scroll comm cview"><div class="wrap">
    <div class="head chd"><button class="bk tap" data-cx="back">${IC.back}</button><span class="tt">${boardName(p.board)}</span>${mine ? `<button class="bk tap" data-cx="more">${IC.more}</button>` : '<span style="width:32px"></span>'}</div>
    <div class="card cdoc">
      <div class="cau">${uav(p.author, 34)}<div><b>${esc(p.author.name)}</b><small>${ago(p.at)}${p.edited ? ' · 수정됨' : ''}${p.ex ? ' · 예시 글' : ''}</small></div></div>
      <h2>${esc(p.title)}</h2>
      <div class="ctext">${esc(p.body).replace(/\n/g, '<br>')}</div>
      ${p.img ? `<img class="cimg" src="${p.img}" alt="">` : ''}
      ${studyCard(p.study)}
      <div class="cact"><span class="tap${liked ? ' lk' : ''}" data-cx="like">${IC.heart}좋아요 ${p.likes.length}</span><span>${IC.cmt}댓글 ${p.comments.length}</span></div>
    </div>
    <div class="ccms">${p.comments.map(c => `<div class="ccm">${uav(c.author, 28)}<div class="m"><div class="t"><b>${esc(c.author.name)}</b><small>${ago(c.at)}</small>${c.author.id === me().id ? `<span class="tap" data-cdel="${c.id}">삭제</span>` : ''}</div><p>${esc(c.body).replace(/\n/g, '<br>')}</p></div></div>`).join('') || '<div class="cnone">첫 댓글을 남겨보세요</div>'}</div>
    <div style="height:70px"></div>
  </div></div>
  <div class="cinput"><textarea id="cmIn" rows="1" maxlength="300" placeholder="댓글을 입력하세요"></textarea><span class="tap" data-cx="send">${IC.send}</span></div>`;
  const ta = $('#cmIn'); ta.oninput = () => { ta.style.height = 'auto'; ta.style.height = Math.min(96, ta.scrollHeight) + 'px'; };
}

// ----- 글쓰기 -----
function renderWrite() {
  const w = C.write;
  screen.innerHTML = `<div class="scroll comm cwrite"><div class="wrap">
    <div class="head chd"><button class="bk tap" data-cw="close">${XI}</button><span class="tt">${w.id ? '글 수정' : '글쓰기'}</span><span class="cok tap${w.title.trim() && w.body.trim() ? '' : ' dis'}" data-cw="post">${w.id ? '완료' : '등록'}</span></div>
    <div class="lb">게시판</div>
    <div class="cbd cbd2">${BOARDS.map(x => `<span class="tap${x.k === w.board ? ' on' : ''}" data-wb="${x.k}">${x.n}</span>`).join('')}</div>
    <div class="cf"><input id="cwT" maxlength="40" placeholder="제목" value="${esc(w.title)}"></div>
    <div class="cf"><textarea id="cwB" maxlength="2000" placeholder="${w.board === 'qna' ? '궁금한 내용을 적어주세요' : w.board === 'group' ? '언제, 어떻게, 몇 명이서 공부할지 적어주세요' : '내용을 입력하세요'}">${esc(w.body)}</textarea></div>
    ${w.img ? `<div class="cwimg"><img src="${w.img}" alt=""><span class="tap" data-cw="noimg">${XI}</span></div>` : ''}
    ${w.board === 'proof' ? `<div class="cwst tap" data-cw="study"><div class="sw${w.study ? ' on' : ''}"></div><span>오늘 공부 기록 붙이기</span></div>${w.study ? studyCard(w.study) : ''}` : ''}
    <div class="cwtool"><span class="tap" data-cw="img">${IC.img}사진</span></div>
    <div style="height:30px"></div>
  </div></div>`;
  const t = $('#cwT'), b = $('#cwB'), ok = screen.querySelector('.cok');
  const upd = () => { w.title = t.value; w.body = b.value; ok.classList.toggle('dis', !(w.title.trim() && w.body.trim())); };
  t.oninput = upd; b.oninput = upd;
}
function openWrite(edit) {
  const go = () => {
    C.write = edit ? { id: edit.id, board: edit.board, title: edit.title, body: edit.body, img: edit.img, study: edit.study }
      : { board: BOARDS.some(x => x.k === C.board) ? C.board : 'free', title: '', body: '', img: null, study: null };
    if (!edit && C.write.board === 'proof') C.write.study = todayStudy();
    renderWrite();
  };
  if (!me().name) return sheetNick(go); go();
}
function leaveWrite() {
  const w = C.write; const dirty = w && !w.id && (w.title.trim() || w.body.trim() || w.img);
  const close = () => { C.write = null; renderCommunity(); };
  if (dirty) askConfirm('작성 중인 글을 지울까요?', '나가면 적은 내용이 사라져요', close); else close();
}

// ----- 닉네임 -----
function sheetNick(after) {
  const w = openSheet(`${title('닉네임')}<div class="ss">커뮤니티에서 보일 이름이에요</div>
    <div class="form" style="padding:0;background:none;margin-bottom:18px"><div class="f"><input id="nkIn" maxlength="12" placeholder="2~12자" value="${esc(me().name)}"></div></div>
    <div class="btn tap" id="nkOk">저장</div>`);
  const inp = w.querySelector('#nkIn'); setTimeout(() => inp.focus(), 300);
  w.querySelector('#nkOk').onclick = async () => {
    const v = inp.value.trim(); if (v.length < 2) return toast('닉네임은 2자 이상이에요');
    me().name = v; save(); await Store.rename(v); closeSheet(); toast('닉네임을 저장했어요'); if (after) after(); else render();
  };
}
window.sheetNick = sheetNick;

// ----- 터치 처리 -----
screen.addEventListener('click', async e => {
  if (R.tab !== 'community') return;
  const t = e.target.closest('[data-cb],[data-cs],[data-cp],[data-cw],[data-wb],[data-cx],[data-cdel],[data-cq]'); if (!t) return;
  const ds = t.dataset;
  if (ds.cq) return sheetBoardReq();
  const keep = () => { const sc = screen.querySelector('.scroll'); if (sc) C[C.board === 'home' ? 'hscroll' : 'scroll'] = sc.scrollTop; };
  if (ds.cb) { keep(); C.board = ds.cb; C.scroll = 0; C.sort = 'new'; renderList(); }
  else if (ds.cs) { C.sort = ds.cs; C.scroll = 0; renderList(); }
  else if (ds.cp) { keep(); C.post = ds.cp; renderPost(); }
  else if (ds.wb) { const w = C.write; w.board = ds.wb; w.study = ds.wb === 'proof' ? (w.study || todayStudy()) : null; renderWrite(); }
  else if (ds.cw) {
    const w = C.write;
    if (ds.cw === '1') openWrite(null);
    else if (ds.cw === 'close') leaveWrite();
    else if (ds.cw === 'img') pickImage(src => { w.img = src; renderWrite(); });
    else if (ds.cw === 'noimg') { w.img = null; renderWrite(); }
    else if (ds.cw === 'study') { w.study = w.study ? null : todayStudy(); renderWrite(); }
    else if (ds.cw === 'post') {
      if (!(w.title.trim() && w.body.trim())) return toast('제목과 내용을 적어주세요');
      const data = { board: w.board, title: w.title.trim(), body: w.body.trim(), img: w.img, study: w.board === 'proof' ? w.study : null };
      try {
        if (w.id) { await Store.update(w.id, data); C.post = w.id; toast('글을 수정했어요'); }
        else { const p = await Store.create(data); C.post = p.id; toast('글을 올렸어요'); }
      } catch (er) { return; }
      C.write = null; renderPost();
    }
  } else if (ds.cx) {
    if (ds.cx === 'back') { C.post = null; renderCommunity(); }
    else if (ds.cx === 'home') { C.board = 'home'; C.scroll = 0; renderCommHome(); }
    else if (ds.cx === 'like') { await Store.like(C.post); renderPost(); }
    else if (ds.cx === 'send') {
      const ta = $('#cmIn'), v = ta.value.trim(); if (!v) return;
      if (!me().name) return sheetNick(() => {});
      await Store.comment(C.post, v); await renderPost();
      const sc = screen.querySelector('.scroll'); if (sc) sc.scrollTop = sc.scrollHeight;
    } else if (ds.cx === 'more') {
      const p = await Store.get(C.post);
      const w = openSheet(`${title('내 글')}<div style="height:8px"></div><div class="srow tap" id="pEd"><b>수정하기</b></div><div class="srow tap" id="pDl"><b style="color:#E5574A">삭제하기</b></div>`);
      w.querySelector('#pEd').onclick = () => { closeSheet(true); openWrite(p); };
      w.querySelector('#pDl').onclick = () => { closeSheet(true); askConfirm('글을 삭제하시겠습니까?', '삭제한 글은 되돌릴 수 없어요', async () => { closeSheet(true); await Store.remove(p.id); C.post = null; renderCommunity(); toast('글을 삭제했어요'); }); };
    }
  } else if (ds.cdel) askConfirm('댓글을 삭제하시겠습니까?', '', async () => { await Store.uncomment(C.post, ds.cdel); renderPost(); });
});

// =========================================================
//  게시판 만들기 요청 (사용자) / 허가 (운영자)
// =========================================================
const RQST = { wait: ['검토 중', '#3E8FC9'], ok: ['생성됨', '#2F8F5B'], no: ['거절됨', '#D9534F'] };
async function sheetBoardReq() {
  if (!me().name) return sheetNick(() => sheetBoardReq());
  const mine = await Store.myRequests();
  const w = openSheet(`${title('게시판 만들기 요청')}<div class="ss">운영자가 확인하고 허가하면 모두에게 게시판이 생겨요</div>
    <div class="lb">게시판 이름</div><div class="form brq"><div class="f"><input id="bqN" maxlength="10" placeholder="예) 공시생 모여라 (2~10자)"></div></div>
    <div class="lb">한 줄 설명</div><div class="form brq"><div class="f"><input id="bqD" maxlength="30" placeholder="어떤 이야기를 나누는 곳인가요?"></div></div>
    <div class="lb">필요한 이유</div><div class="form brq"><div class="f"><textarea id="bqW" maxlength="150" rows="3" placeholder="운영자에게 전할 말 (선택)"></textarea></div></div>
    <div class="btn tap" id="bqOk">요청 보내기</div>
    ${mine.length ? `<div class="lb" style="margin-top:20px">내 요청</div><div class="brql">${mine.map(r => `<div class="rq"><div><b>${esc(r.n)}</b><small>${ago(r.at)}${r.st === 'no' && r.memo ? ' · ' + esc(r.memo) : ''}</small></div><em style="color:${RQST[r.st][1]}">${RQST[r.st][0]}</em></div>`).join('')}</div>` : ''}`);
  w.querySelector('#bqOk').onclick = async () => {
    const n = w.querySelector('#bqN').value.trim(), d = w.querySelector('#bqD').value.trim(), why = w.querySelector('#bqW').value.trim();
    if (n.length < 2) return toast('게시판 이름은 2자 이상이에요');
    if (BOARDS.some(b => b.n === n) || mine.some(r => r.n === n && r.st === 'wait')) return toast('이미 있거나 요청한 이름이에요');
    if (mine.filter(r => r.st === 'wait').length >= 3) return toast('검토 중인 요청은 3개까지예요');
    await Store.requestBoard({ n, d: d || n + ' 이야기를 나눠요', why });
    closeSheet(); toast('요청을 보냈어요. 허가되면 게시판이 생겨요');
  };
}
// 운영자용 (지금은 테스트로 내 정보 → 앱 버전 → 변경 기록 맨 위에서 열림. 서버가 붙으면 운영자 계정에서만 보임)
window.adminRow = () => `<div class="srow tap" data-adm="boards" style="margin:4px 0 10px"><b>운영자 · 게시판 요청 허가</b></div>`;
async function sheetBoardAdmin() {
  const L = await Store.pending();
  const w = openSheet(`${title('게시판 요청 (운영자)')}<div class="ss">허가하면 바로 모든 사용자에게 게시판이 생겨요</div>
    <div class="brql adm">${L.length ? L.map(r => `<div class="rq" data-rid="${r.id}"><div><b>${esc(r.n)}</b><small>${esc(r.d)}</small>${r.why ? `<p>${esc(r.why)}</p>` : ''}<small>${esc(r.by.name || '?')} · ${ago(r.at)}</small></div>
      <div class="ab"><span class="tap no" data-dec="0">거절</span><span class="tap ok" data-dec="1">허가</span></div></div>`).join('') : '<div class="none">기다리는 요청이 없어요</div>'}</div>`);
  w.querySelectorAll('[data-dec]').forEach(b => b.onclick = () => {
    const id = b.closest('[data-rid]').dataset.rid, ok = b.dataset.dec === '1', r = L.find(x => x.id === id);
    askConfirm(ok ? `'${esc(r.n)}' 게시판을 만드시겠습니까?` : `'${esc(r.n)}' 요청을 거절하시겠습니까?`, ok ? '모든 사용자에게 바로 보여요' : '요청한 사람에게 거절됨으로 보여요', async () => {
      await Store.decide(id, ok, ok ? '' : '운영 기준에 맞지 않아요'); closeSheet(true); sheetBoardAdmin(); if (R.tab === 'community' && !R.page) renderCommunity(); toast(ok ? '게시판을 만들었어요' : '요청을 거절했어요');
    });
  });
}
document.getElementById('sheets').addEventListener('click', e => { if (e.target.closest('[data-adm="boards"]')) sheetBoardAdmin(); });
syncBoards();
