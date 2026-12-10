'use strict';
/* =========================================================
   v0.2.13 — 상점 4탭 (테마 · 꾸미기 · 뽑기 · 아이템)
   - 꾸미기: 다이어리 스티커 팩, 마스킹 테이프 세트, 프로필 테두리
   - 뽑기: 공부 친구 프로필 16종 (일반/레어/에픽/전설/신화), 확률 공개, 90회 천장, 별가루 교환
   - 아이템: 연속 공부 보호권(기존) · 미션 바꾸기권 · 도전 하루 연장권 · 닉네임 변경권
   이 파일의 이름은 다른 파일과 겹치지 않게 s2 / gc 로 시작해요.
   ========================================================= */

// ---------- 가격표 (여기서만 바꾸면 돼요) ----------
const S2 = {
  pack: { exam: 200, cat: 250, desk: 200, winter: 250 },
  tape: 150,
  frame: { gold: 400, cherry: 300, star: 300, neon: 300 },
  item: { swap: 30, ext: 100, nick: 100 },
  gc: { one: 100, ten: 1000, pity: 90, dust: { N: 5, R: 20, E: 80, L: 300, M: 300 }, exch: 1000 },
};
['stk', 'frames'].forEach(k => { if (!Array.isArray(D[k])) D[k] = []; });
if (!D.gc) D.gc = { own: {}, pity: 0, dust: 0, free: '', n: 0 };

// ---------- 스티커 팩 (다이어리) ----------
const s2SV = (w, h, b) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${b}</svg>`;
const s2T = (x, y, sz, c, t) => `<text x="${x}" y="${y}" font-size="${sz}" font-weight="800" fill="${c}" text-anchor="middle" font-family="P,sans-serif">${t}</text>`;
const S2PACKS = [
  { k: 'exam', n: '시험기간 팩', d: 'D-day · 형광펜 · 합격 도장', bg: '#FDF1E2', s: [
    s2SV(58, 34, `<rect x="3" y="3" width="52" height="28" rx="7" fill="#E25B4B"/><circle cx="11" cy="17" r="3" fill="#fff"/>${s2T(34, 23.5, 16, '#fff', 'D-7')}`),
    s2SV(70, 30, `<g transform="rotate(-18 35 15)"><rect x="6" y="9" width="44" height="13" rx="3" fill="#FFE45C"/><rect x="50" y="10" width="13" height="11" rx="2" fill="#F2C200"/><path d="M6 11l-5 4.5 5 4.5z" fill="#F2C200"/></g>`),
    s2SV(40, 50, `<path d="M7 12h26l-3 34H10z" fill="#F3EDE4"/><rect x="8" y="22" width="24" height="12" fill="#8B5E3C"/><rect x="5" y="7" width="30" height="7" rx="3" fill="#C99A6B"/><path d="M14 4h12" stroke="#C99A6B" stroke-width="3" stroke-linecap="round"/>`),
    s2SV(50, 50, `<circle cx="25" cy="25" r="21" fill="#fff"/><circle cx="25" cy="25" r="20" fill="none" stroke="#E25B4B" stroke-width="3"/><circle cx="25" cy="25" r="15" fill="none" stroke="#E25B4B" stroke-width="1.3"/>${s2T(25, 30.5, 14, '#E25B4B', '합격')}`),
    s2SV(44, 46, `<circle cx="22" cy="25" r="17" fill="#fff" stroke="#5A6478" stroke-width="3"/><path d="M22 15v10l7 4" stroke="#E25B4B" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M6 10l7-6M38 10l-7-6" stroke="#5A6478" stroke-width="4" stroke-linecap="round"/>`),
    s2SV(64, 20, `<g transform="rotate(-10 32 10)"><rect x="8" y="5" width="44" height="10" fill="#F6C445"/><rect x="2" y="5" width="8" height="10" rx="2" fill="#F4A7B5"/><path d="M52 5l10 5-10 5z" fill="#F3D9B0"/><path d="M58 8l4 2-4 2z" fill="#3A3A3A"/></g>`),
  ] },
  { k: 'cat', n: '고양이 친구 팩', d: '고양이 · 발바닥 · 생선', bg: '#F1ECF8', s: [
    s2SV(52, 46, `<path d="M8 18L9 3l12 9h10l12-9 1 15c3 6 2 24-18 24S5 24 8 18z" fill="#F3C98B"/><path d="M12 8l1 7 5-4zM40 8l-1 7-5-4z" fill="#F2A7A0"/><circle cx="18" cy="24" r="2.6" fill="#3A2E28"/><circle cx="34" cy="24" r="2.6" fill="#3A2E28"/><path d="M24 29l2 2 2-2" fill="#E88A86"/><path d="M26 31q-2 4-5 3M26 31q2 4 5 3" stroke="#3A2E28" stroke-width="1.3" fill="none" stroke-linecap="round"/>`),
    s2SV(60, 34, `<ellipse cx="30" cy="22" rx="25" ry="10" fill="#B9BCC8"/><circle cx="12" cy="18" r="9" fill="#B9BCC8"/><path d="M5 12l1-7 5 4zM15 10l4-5 1 7z" fill="#B9BCC8"/><path d="M8 18q2 2 4 0M14 18q2 2 4 0" stroke="#4A4C58" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M53 24q6 2 4 8" stroke="#B9BCC8" stroke-width="4" fill="none" stroke-linecap="round"/>${s2T(42, 10, 10, '#8C86C9', 'z')}`),
    s2SV(36, 36, `<ellipse cx="18" cy="24" rx="9" ry="7.5" fill="#F4A7B5"/><circle cx="8" cy="14" r="4" fill="#F4A7B5"/><circle cx="14" cy="8" r="4" fill="#F4A7B5"/><circle cx="22" cy="8" r="4" fill="#F4A7B5"/><circle cx="28" cy="14" r="4" fill="#F4A7B5"/>`),
    s2SV(50, 28, `<path d="M4 14q14-14 32 0q-18 14-32 0z" fill="#7FB2E0"/><path d="M36 14l11-9v18z" fill="#7FB2E0"/><circle cx="13" cy="12" r="2" fill="#1F2A44"/><path d="M22 8q3 6 0 12M27 9q3 5 0 10" stroke="#5A93C8" stroke-width="1.5" fill="none"/>`),
    s2SV(42, 40, `<circle cx="20" cy="20" r="15" fill="#E98A9A"/><path d="M8 13q12 4 24-4M6 22q14 2 28-8M10 31q12-4 22-16" stroke="#C8657A" stroke-width="2" fill="none"/><path d="M33 28q6 4 6 10" stroke="#E98A9A" stroke-width="2.5" fill="none" stroke-linecap="round"/>`),
    s2SV(36, 46, `<path d="M8 12h20v30H8z" fill="#fff"/><path d="M8 12l4-8h12l4 8z" fill="#E3EDF8"/><rect x="8" y="22" width="20" height="10" fill="#7FB2E0"/>${s2T(18, 30, 7, '#fff', 'MILK')}`),
  ] },
  { k: 'desk', n: '문구점 팩', d: '포스트잇 · 클립 · 별 · 체크', bg: '#EAF4EE', s: [
    s2SV(48, 48, `<path d="M4 4h40v30L34 44H4z" fill="#FFE58A"/><path d="M44 34H34v10z" fill="#E8C653"/><path d="M10 15h24M10 22h20M10 29h14" stroke="#C9A93E" stroke-width="2" stroke-linecap="round"/>`),
    s2SV(26, 50, `<path d="M9 14v24a4 4 0 0 0 8 0V10a7 7 0 0 0-14 0v28a10 10 0 0 0 20 0V16" fill="none" stroke="#8FA3B8" stroke-width="3" stroke-linecap="round"/>`),
    s2SV(40, 40, `<path d="M20 3l5 10.6 11.6 1.4-8.6 8 2.3 11.5L20 28.8 9.7 34.5 12 23l-8.6-8 11.6-1.4z" fill="#F6C445"/>`),
    s2SV(38, 38, `<circle cx="19" cy="19" r="16" fill="#7CC49A"/><path d="M11 19.5l5.5 5.5L28 13.5" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
    s2SV(30, 42, `<circle cx="15" cy="13" r="11" fill="#E25B4B"/><circle cx="11" cy="10" r="3" fill="#fff" opacity=".5"/><path d="M15 24v15" stroke="#8FA3B8" stroke-width="2.5" stroke-linecap="round"/>`),
    s2SV(66, 22, `<g transform="rotate(-6 33 11)"><rect x="2" y="5" width="62" height="13" rx="2" fill="#BFE0F5"/><path d="M8 5v5M14 5v3M20 5v5M26 5v3M32 5v5M38 5v3M44 5v5M50 5v3M56 5v5" stroke="#5A93C8" stroke-width="1.4"/></g>`),
  ] },
  { k: 'winter', n: '겨울 간식 팩', d: '귤 · 붕어빵 · 핫초코', bg: '#EAF1FA', lim: 1, s: [
    s2SV(42, 42, `<circle cx="21" cy="24" r="15" fill="#F59A3A"/><circle cx="16" cy="19" r="3" fill="#FFC47E" opacity=".8"/><path d="M21 9q6-7 12-3-5 6-12 3z" fill="#5FA05A"/>`),
    s2SV(62, 34, `<path d="M4 17q10-15 32-12 12 2 16 12l7-7v20l-7-7q-4 10-16 12Q14 34 4 17z" fill="#D69A55"/><circle cx="14" cy="14" r="2.4" fill="#5A3A20"/><path d="M24 10q3 7 0 14M31 9q3 8 0 16M38 10q3 7 0 14" stroke="#B87A3C" stroke-width="2" fill="none"/>`),
    s2SV(44, 46, `<rect x="5" y="14" width="28" height="28" rx="6" fill="#E9837A"/><path d="M33 20h3a6 6 0 0 1 0 12h-3" fill="none" stroke="#E9837A" stroke-width="4"/><ellipse cx="19" cy="15" rx="13" ry="4" fill="#7A4A32"/><rect x="11" y="8" width="8" height="7" rx="2" fill="#fff"/><rect x="19" y="10" width="7" height="6" rx="2" fill="#FBE3EA"/>`),
    s2SV(40, 48, `<path d="M10 40V16a10 10 0 0 1 20 0v24z" fill="#E25B4B"/><path d="M10 26q-8-2-6-10 3-6 8 0" fill="#E25B4B"/><rect x="8" y="36" width="24" height="9" rx="3" fill="#F4EEE6"/>`),
    s2SV(44, 36, `<path d="M4 28q0-22 18-22t18 22z" fill="#F7EFE4"/><path d="M14 10q8 6 16 0" stroke="#E6D6C2" stroke-width="2" fill="none"/><rect x="2" y="27" width="40" height="6" rx="3" fill="#E3D4C0"/>`),
    s2SV(56, 40, `<path d="M6 10q22 10 44 0v10q-22 10-44 0z" fill="#5AA9E6"/><path d="M36 18l6 20h-10z" fill="#5AA9E6"/><path d="M12 13v10M20 15v10M28 15v10" stroke="#fff" stroke-width="2" opacity=".6"/>`),
  ] },
];
const S2STK0 = STICKERS.length; // 팩 스티커는 기존 스티커 뒤에 고정 순서로 붙여요 (다이어리에 저장된 번호가 안 바뀌게)
S2PACKS.forEach(p => { p.i0 = STICKERS.length; STICKERS.push(...p.s); });
const S2TAPES = [
  'repeating-linear-gradient(90deg,#F6C7C2 0 8px,#FBE3DF 8px 16px)',
  'radial-gradient(circle,#7FB2E0 2px,transparent 2.5px) 0 0/10px 10px,#E3EFFA',
  'repeating-linear-gradient(0deg,rgba(255,255,255,.55) 0 4px,transparent 4px 8px),repeating-linear-gradient(90deg,#BFE0C9 0 4px,#E7F4EA 4px 8px)',
  'repeating-linear-gradient(135deg,#D9CCF4 0 6px,#EFE8FB 6px 12px)',
  'radial-gradient(circle,#F6C445 1.6px,transparent 2px) 0 0/8px 8px,#FFF6D8',
];
const S2TAPE0 = TAPES.length; TAPES.push(...S2TAPES);
// 다이어리 스티커·테이프 고르는 창: 기본 + 산 팩만
const s2DiaryTool0 = diaryTool;
diaryTool = function (k, tool) {
  if (tool === 'sticker') {
    const own = S2PACKS.filter(p => D.stk.includes(p.k)), lock = S2PACKS.length - own.length;
    const cell = i => `<span class="tap" data-i="${i}">${STICKERS[i]}</span>`;
    const w = openSheet(`${title('스티커')}<div class="ss">눌러서 붙이고, 끌어서 옮길 수 있어요</div>
      <div class="s2sh">기본</div><div class="dgrid">${Array.from({ length: S2STK0 }, (_, i) => cell(i)).join('')}</div>
      ${own.map(p => `<div class="s2sh">${p.n}</div><div class="dgrid">${p.s.map((_, j) => cell(p.i0 + j)).join('')}</div>`).join('')}
      ${lock ? `<div class="s2more tap" data-s2go="deco">스티커 팩 ${lock}개 더 보기 · 상점 꾸미기 ›</div>` : ''}`);
    w.querySelector('.sh').onclick = e => {
      if (e.target.closest('[data-s2go]')) { closeSheet(); s2Open('deco'); return; }
      const sp = e.target.closest('[data-i]'); if (!sp) return; closeSheet(); addDiaryItem(k, { t: 's', i: +sp.dataset.i });
    };
  } else if (tool === 'tape') {
    const n = D.tapeSet ? TAPES.length : S2TAPE0;
    const w = openSheet(`${title('마스킹 테이프')}<div class="ss">눌러서 붙이고, 끌어서 옮길 수 있어요</div><div class="dtapes">${TAPES.slice(0, n).map((x, i) => `<span class="tap" data-i="${i}" style="background:${x}"></span>`).join('')}</div>
      ${D.tapeSet ? '' : '<div class="s2more tap" data-s2go="deco">테이프 5종 더 보기 · 상점 꾸미기 ›</div>'}`);
    w.querySelector('.sh').onclick = e => {
      if (e.target.closest('[data-s2go]')) { closeSheet(); s2Open('deco'); return; }
      const sp = e.target.closest('[data-i]'); if (!sp) return; closeSheet(); addDiaryItem(k, { t: 't', i: +sp.dataset.i });
    };
  } else s2DiaryTool0(k, tool);
};

// ---------- 프로필 테두리 ----------
const S2FR = {
  gold: { n: '골드', svg: id => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE7A3"/><stop offset=".5" stop-color="#E2A93B"/><stop offset="1" stop-color="#FFD98A"/></linearGradient></defs><circle cx="31" cy="31" r="27.5" fill="none" stroke="url(#${id})" stroke-width="3.5"/><path d="M31 1.5l2 4.2 4.6.6-3.4 3.1.9 4.5L31 11.7l-4.1 2.2.9-4.5-3.4-3.1 4.6-.6z" fill="#E9B04A" stroke="#fff" stroke-width="1"/>` },
  cherry: { n: '벚꽃', svg: () => `<circle cx="31" cy="31" r="27.5" fill="none" stroke="#F6B8C8" stroke-width="3.5"/>${[[8, 14], [54, 20], [50, 50], [12, 50]].map(([x, y], i) => `<g transform="translate(${x} ${y}) scale(${i % 2 ? .8 : 1})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-3.6" rx="2.6" ry="3.6" fill="#F08FA8" transform="rotate(${a})"/>`).join('')}<circle r="1.4" fill="#FFE08A"/></g>`).join('')}` },
  star: { n: '별빛', svg: () => `<circle cx="31" cy="31" r="27.5" fill="none" stroke="#2C3A63" stroke-width="3.5"/>${[[31, 3.5, 3], [56, 24, 2.2], [47, 53, 2.6], [10, 48, 2], [7, 20, 2.6]].map(([x, y, r]) => `<path d="M${x} ${y - r * 1.6}Q${x} ${y} ${x + r * 1.6} ${y}Q${x} ${y} ${x} ${y + r * 1.6}Q${x} ${y} ${x - r * 1.6} ${y}Q${x} ${y} ${x} ${y - r * 1.6}z" fill="#FFE7A3"/>`).join('')}` },
  neon: { n: '네온', svg: id => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5EE7F2"/><stop offset="1" stop-color="#F06BD0"/></linearGradient></defs><circle cx="31" cy="31" r="27.5" fill="none" stroke="url(#${id})" stroke-width="6" opacity=".35"/><circle cx="31" cy="31" r="27.5" fill="none" stroke="url(#${id})" stroke-width="2.6"/>` },
};
let s2u = 0;
const s2Ring = k => S2FR[k] ? `<svg class="s2rg" viewBox="0 0 62 62">${S2FR[k].svg('s2r' + (s2u++))}</svg>` : '';

// ---------- 뽑기: 공부 친구 프로필 ----------
const GCT = { N: { n: '일반', c: '#A9B3C4', p: 70 }, R: { n: '레어', c: '#5AA9E6', p: 23 }, E: { n: '에픽', c: '#A77BE8', p: 5.5 }, L: { n: '전설', c: '#E9A84A', p: 1.3 }, M: { n: '신화', c: '#FF6FB5', p: 0.2 } };
const GCI = [ // [id, 동물, 등급, 소품, 이름]
  ['n_cat', 'cat', 'N', '', '치즈냥'], ['n_bear', 'bear', 'N', '', '갈색곰'], ['n_rab', 'rabbit', 'N', '', '흰토끼'], ['n_fox', 'fox', 'N', '', '여우'], ['n_owl', 'owl', 'N', '', '부엉이'], ['n_peng', 'peng', 'N', '', '펭귄'],
  ['r_cat', 'cat', 'R', 'glasses', '안경냥'], ['r_bear', 'bear', 'R', 'phones', '헤드폰곰'], ['r_rab', 'rabbit', 'R', 'glasses', '책벌레토끼'], ['r_peng', 'peng', 'R', 'phones', '로파이펭귄'],
  ['e_fox', 'fox', 'E', 'cap', '졸업여우'], ['e_owl', 'owl', 'E', 'wiz', '마법부엉이'], ['e_cat', 'cat', 'E', 'cap', '합격냥'],
  ['l_bear', 'bear', 'L', 'crown', '공부왕곰'], ['l_rab', 'rabbit', 'L', 'halo', '천사토끼'],
  ['m_cat', 'cat', 'M', 'star', '은하냥'],
].map(([id, an, t, acc, n]) => ({ id, an, t, acc, n }));
const gcById = id => GCI.find(x => x.id === id);
const gcOfTier = t => GCI.filter(x => x.t === t);
const gcRate = it => GCT[it.t].p / gcOfTier(it.t).length;
const GCAN = {
  cat: (f) => `<path d="M22 44L24 18l14 13h24l14-13 2 26c5 10 2 38-28 38S17 54 22 44z" fill="${f}"/><path d="M28 26l1 10 7-5zM72 26l-1 10-7-5z" fill="#F2A7A0"/>`,
  bear: (f, d) => `<circle cx="27" cy="30" r="11" fill="${f}"/><circle cx="73" cy="30" r="11" fill="${f}"/><circle cx="27" cy="30" r="5.5" fill="${d}"/><circle cx="73" cy="30" r="5.5" fill="${d}"/><ellipse cx="50" cy="56" rx="31" ry="28" fill="${f}"/><ellipse cx="50" cy="66" rx="11" ry="8" fill="${d}" opacity=".55"/>`,
  rabbit: (f) => `<ellipse cx="37" cy="20" rx="8" ry="20" fill="${f}"/><ellipse cx="63" cy="20" rx="8" ry="20" fill="${f}"/><ellipse cx="37" cy="21" rx="3.6" ry="13" fill="#F6B8C8"/><ellipse cx="63" cy="21" rx="3.6" ry="13" fill="#F6B8C8"/><ellipse cx="50" cy="60" rx="29" ry="26" fill="${f}"/>`,
  fox: (f, d) => `<path d="M20 22l18 14h24l18-14-4 30c-2 20-16 32-26 32S26 72 24 52z" fill="${f}"/><path d="M50 84c-10 0-17-8-19-16 6 4 13 2 19-4 6 6 13 8 19 4-2 8-9 16-19 16z" fill="#FFF6EC"/><path d="M24 26l9 8-8 4zM76 26l-9 8 8 4z" fill="${d}"/>`,
  owl: (f) => `<path d="M24 30l8 8h36l8-8 2 26c0 18-12 30-28 30S22 74 22 56z" fill="${f}"/><circle cx="38" cy="54" r="11" fill="#FFF6EC"/><circle cx="62" cy="54" r="11" fill="#FFF6EC"/><path d="M46 62l4 6 4-6z" fill="#E9A84A"/>`,
  peng: () => `<ellipse cx="50" cy="56" rx="31" ry="30" fill="#3A4058"/><path d="M50 40c-12 0-19 9-19 20s8 22 19 22 19-11 19-22-7-20-19-20z" fill="#FFF6EC"/><path d="M45 62l5 4 5-4z" fill="#F2A23A"/>`,
};
const GCCOL = { cat: ['#F3C98B', '#E0AE6B'], bear: ['#B98A63', '#8C6244'], rabbit: ['#F7F2EC', '#E9DCCF'], fox: ['#EE9A57', '#7A4A2A'], owl: ['#B08A6A', '#8A6648'], peng: ['#3A4058', '#262A3A'] };
const GCACC = {
  glasses: '<g fill="none" stroke="#2A2230" stroke-width="2.4"><circle cx="38" cy="52" r="8"/><circle cx="62" cy="52" r="8"/><path d="M46 52h8"/></g>',
  phones: '<path d="M20 52a30 30 0 0 1 60 0" fill="none" stroke="#3E4C8A" stroke-width="5"/><rect x="13" y="46" width="11" height="18" rx="5" fill="#5AA9E6"/><rect x="76" y="46" width="11" height="18" rx="5" fill="#5AA9E6"/>',
  cap: '<path d="M50 6L14 20l36 14 36-14z" fill="#2A2C3A"/><path d="M30 26v10c0 4 9 8 20 8s20-4 20-8V26l-20 8z" fill="#3A3D50"/><path d="M84 20v16" stroke="#F6C445" stroke-width="2"/><circle cx="84" cy="38" r="3" fill="#F6C445"/>',
  crown: '<path d="M30 28l4-20 9 11 7-14 7 14 9-11 4 20z" fill="#F6C445" stroke="#C98A2E" stroke-width="1.5" stroke-linejoin="round"/><circle cx="50" cy="20" r="3" fill="#E25B4B"/><circle cx="38" cy="22" r="2" fill="#5AA9E6"/><circle cx="62" cy="22" r="2" fill="#5AA9E6"/>',
  halo: '<ellipse cx="50" cy="8" rx="20" ry="5" fill="none" stroke="#FFF1B8" stroke-width="3.5"/>',
  star: '<path d="M78 20l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" fill="#F6C445"/>',
  wiz: '<path d="M50 -8L28 30h44z" fill="#3E2F7A"/><path d="M22 30h56" stroke="#3E2F7A" stroke-width="6" stroke-linecap="round"/><path d="M48 6l1.5 3 3 .5-2.2 2 .6 3-2.9-1.5-2.9 1.5.6-3-2.2-2 3-.5z" fill="#F6D27A"/>',
};
const GCBG = {
  N: () => '<rect width="100" height="100" fill="#EEF1F6"/>',
  R: id => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE8FA"/><stop offset="1" stop-color="#8CC4EE"/></linearGradient></defs><rect width="100" height="100" fill="url(#${id})"/>`,
  E: id => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C9B2F4"/><stop offset="1" stop-color="#7C5AC8"/></linearGradient></defs><rect width="100" height="100" fill="url(#${id})"/>${[[16, 20], [82, 74], [86, 24], [14, 80]].map(([x, y]) => `<path d="M${x} ${y - 5}Q${x} ${y} ${x + 5} ${y}Q${x} ${y} ${x} ${y + 5}Q${x} ${y} ${x - 5} ${y}Q${x} ${y} ${x} ${y - 5}z" fill="#fff" opacity=".8"/>`).join('')}`,
  L: id => `<defs><radialGradient id="${id}" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#FFF4C9"/><stop offset=".55" stop-color="#F6C86A"/><stop offset="1" stop-color="#C98A2E"/></radialGradient></defs><rect width="100" height="100" fill="url(#${id})"/><g opacity=".35" fill="#fff">${Array.from({ length: 12 }, (_, i) => `<path d="M50 48L${(50 + Math.cos(i * Math.PI / 6) * 90).toFixed(1)} ${(48 + Math.sin(i * Math.PI / 6) * 90).toFixed(1)}L${(50 + Math.cos(i * Math.PI / 6 + .18) * 90).toFixed(1)} ${(48 + Math.sin(i * Math.PI / 6 + .18) * 90).toFixed(1)}z"/>`).join('')}</g>`,
  M: id => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1B1446"/><stop offset=".5" stop-color="#3A1E6E"/><stop offset="1" stop-color="#0E2350"/></linearGradient><linearGradient id="${id}h" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#5EE7F2"/><stop offset=".5" stop-color="#F06BD0"/><stop offset="1" stop-color="#FFE08A"/></linearGradient></defs><rect width="100" height="100" fill="url(#${id})"/><circle cx="50" cy="52" r="40" fill="none" stroke="url(#${id}h)" stroke-width="2.5" opacity=".9"/><circle cx="50" cy="52" r="46" fill="none" stroke="url(#${id}h)" stroke-width="1" opacity=".5"/>${[[12, 14, 1.2], [84, 12, 1.6], [90, 60, 1], [10, 70, 1.4], [30, 90, 1], [74, 90, 1.3], [60, 8, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('')}`,
};
function gcEyes(an, glow) {
  const y = an === 'owl' || an === 'peng' ? 54 : 52;
  return (glow ? `<circle cx="38" cy="${y}" r="6" fill="${glow}" opacity=".5"/><circle cx="62" cy="${y}" r="6" fill="${glow}" opacity=".5"/>` : '') +
    `<circle cx="38" cy="${y}" r="3.6" fill="#2A2230"/><circle cx="62" cy="${y}" r="3.6" fill="#2A2230"/><circle cx="39.2" cy="${y - 1.3}" r="1.2" fill="#fff"/><circle cx="63.2" cy="${y - 1.3}" r="1.2" fill="#fff"/>` +
    (an === 'cat' || an === 'bear' || an === 'rabbit' ? '<path d="M47 61l3 2.5 3-2.5" fill="#E88A86"/><circle cx="31" cy="63" r="4" fill="#F4A7B5" opacity=".45"/><circle cx="69" cy="63" r="4" fill="#F4A7B5" opacity=".45"/>' : '');
}
let gcU = 0;
// 프로필 그림 (svg). 크기는 감싸는 칸을 따라가요
function gcSvg(it) {
  const id = 'gc' + (gcU++), [f, d] = it.t === 'M' ? ['#E8E4FF', '#B7AEF0'] : GCCOL[it.an];
  return `<svg class="gcs" viewBox="0 0 100 100">${GCBG[it.t](id)}<g transform="translate(0 8)">${GCAN[it.an](f, d)}${gcEyes(it.an, it.t === 'M' ? '#5EE7F2' : 0)}${GCACC[it.acc] || ''}</g></svg>`;
}
const gcAv = (it, sz, ring) => `<i class="gca${ring ? ' rg' : ''} t${it.t}" style="width:${sz}px;height:${sz}px;--c:${GCT[it.t].c}">${gcSvg(it)}</i>`;

// 내 프로필 그림: 뽑은 프로필 > 사진 > 기본
const s2SetAV0 = setAV;
setAV = function () {
  const it = D.me && D.me.pfp && D.gc.own[D.me.pfp] ? gcById(D.me.pfp) : null;
  if (it) AV = gcSvg(it); else s2SetAV0();
};

// 1번 뽑기
function gcRoll(minTier) {
  const tiers = ['M', 'L', 'E', 'R', 'N'], ok = minTier ? tiers.slice(0, tiers.indexOf(minTier) + 1) : tiers;
  const tot = ok.reduce((x, t) => x + GCT[t].p, 0); let r = Math.random() * tot, t = ok[ok.length - 1];
  for (const k of ok) { if (r < GCT[k].p) { t = k; break; } r -= GCT[k].p; }
  const list = gcOfTier(t); return list[Math.floor(Math.random() * list.length)];
}
function gcPull(n, how) {
  const out = [], g = D.gc;
  for (let i = 0; i < n; i++) {
    g.pity = (g.pity || 0) + 1;
    let it;
    if (g.pity >= S2.gc.pity) it = gcRoll('L'); // 천장: 전설 이상 (신화 확률은 그대로 비율 유지)
    else if (n === 10 && i === 9 && out.every(x => x.t === 'N')) it = gcRoll('R'); // 10회: 레어 이상 1개 확정
    else it = gcRoll();
    if (it.t === 'L' || it.t === 'M') g.pity = 0;
    const isNew = !g.own[it.id]; g.own[it.id] = (g.own[it.id] || 0) + 1;
    const dust = isNew ? 0 : S2.gc.dust[it.t]; g.dust = (g.dust || 0) + dust;
    out.push(Object.assign({ isNew, dust }, it));
  }
  g.n = (g.n || 0) + n;
  g.log = (g.log || []).concat([{ t: Date.now(), how, got: out.map(x => x.id) }]).slice(-30);
  save('프로필 뽑기 ' + how);
  gcShow(out, n);
}
const gcRank = t => 'NREL M'.replace(' ', '').indexOf(t);
function gcShow(out, n) {
  const best = out.slice().sort((a, b) => gcRank(b.t) - gcRank(a.t))[0], dup = out.filter(x => !x.isNew), dust = dup.reduce((x, y) => x + y.dust, 0);
  const el = document.createElement('div'); el.className = 'gcres t' + best.t;
  el.innerHTML = `<div class="gcin"><p>${n === 1 ? '뽑기 결과' : `${n}회 뽑기 결과`}</p>
    <div class="gcbig">${best.t === 'L' || best.t === 'M' ? `<svg class="ray" viewBox="0 0 280 280">${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8; return `<path d="M140 140L${(140 + Math.cos(a) * 150).toFixed(1)} ${(140 + Math.sin(a) * 150).toFixed(1)}L${(140 + Math.cos(a + .13) * 150).toFixed(1)} ${(140 + Math.sin(a + .13) * 150).toFixed(1)}z" fill="${GCT[best.t].c}" opacity=".1"/>`; }).join('')}</svg>` : ''}${gcAv(best, 168, 1)}</div>
    <div class="gctag" style="color:${GCT[best.t].c}">${GCT[best.t].n} · ${best.n}${best.isNew ? ' <u>NEW</u>' : ''}</div>
    ${n > 1 ? `<div class="gcgrid">${out.map(x => `<div style="--c:${GCT[x.t].c}">${gcAv(x, 46)}<b>${GCT[x.t].n}</b><i class="${x.isNew ? 'nw' : ''}">${x.isNew ? 'NEW' : '+별가루 ' + x.dust}</i></div>`).join('')}</div>` : best.isNew ? '' : `<p>이미 있는 프로필이라 별가루 ${best.dust}개로 바꿨어요</p>`}
    ${n > 1 && dup.length ? `<p>겹친 ${dup.length}개 → 별가루 +${dust}</p>` : ''}
    <div class="gcact"><span class="tap" data-gx="close">닫기</span><span class="tap on" data-gx="use" data-id="${best.id}">프로필로 쓰기</span></div></div>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  el.onclick = e => {
    const b = e.target.closest('[data-gx]'); if (!b) return;
    if (b.dataset.gx === 'use') gcUse(b.dataset.id, true);
    el.classList.remove('on'); setTimeout(() => el.remove(), 250); renderKeep();
  };
}
function gcUse(id, quiet) {
  if (!D.gc.own[id]) return; D.me = D.me || {}; D.me.pfp = id; save('프로필 바꾸기'); render();
  toast(`${gcById(id).n}(으)로 프로필을 바꿨어요`);
}
const gcFreeOk = () => { const ms = window.msToday ? msToday() : []; return ms.length && ms.every(m => msDailyState(m).done) && D.gc.free !== todayKey(); };
function gcOdds() {
  const rows = GCI.map(it => `<tr><td><span class="gcr">${gcAv(it, 22)}${it.n}</span></td><td style="color:${GCT[it.t].c};font-weight:800">${GCT[it.t].n}</td><td class="n">${+gcRate(it).toFixed(3)}%</td></tr>`).join('');
  const hi = ['R', 'E', 'L', 'M'], hs = hi.reduce((x, t) => x + GCT[t].p, 0), ls = GCT.L.p + GCT.M.p;
  openSheet(`${title('확률 정보')}<div class="ss">1회 뽑기 기준 · 모든 확률의 합 100%</div>
    <div class="gcodd"><table><tr><th>프로필</th><th>등급</th><th class="n">확률</th></tr>${rows}</table>
    <div class="gcnote">· 등급별: ${['N', 'R', 'E', 'L', 'M'].map(t => `${GCT[t].n} ${GCT[t].p}%`).join(' · ')}<br>
    · 10회 뽑기에서 앞의 9개가 모두 일반이면, 10번째는 레어 이상 확정 (${hi.map(t => `${GCT[t].n} ${+(GCT[t].p / hs * 100).toFixed(1)}%`).join(' · ')})<br>
    · ${S2.gc.pity}번 안에 전설 이상이 안 나오면 ${S2.gc.pity}번째는 전설 이상 확정 (전설 ${+(GCT.L.p / ls * 100).toFixed(1)}% · 신화 ${+(GCT.M.p / ls * 100).toFixed(1)}%). 전설·신화가 나오면 다시 0부터 세요<br>
    · 같은 프로필이 또 나오면 별가루로 바뀌어요: ${['N', 'R', 'E', 'L'].map(t => `${GCT[t].n} ${S2.gc.dust[t]}`).join(' · ')}<br>
    · 별가루 ${diaFmt(S2.gc.exch)}개로 원하는 전설 1개와 바꿀 수 있어요 (신화는 교환 불가)<br>
    · 확률을 바꿀 때는 미리 알려드리고 이 화면도 같이 바꿔요</div></div>`);
}
function gcExchange() {
  const L = gcOfTier('L');
  openSheet(`${title('별가루 교환')}<div class="ss">별가루 ${diaFmt(S2.gc.exch)}개로 전설 1개를 골라요 · 지금 ${diaFmt(D.gc.dust || 0)}개</div>
    <div class="gcex">${L.map(it => `<div class="tap" data-gex="${it.id}">${gcAv(it, 74, 1)}<b>${it.n}</b><span>${D.gc.own[it.id] ? '이미 있음' : '교환하기'}</span></div>`).join('')}</div>`, w => {
    w.querySelector('.gcex').onclick = e => {
      const b = e.target.closest('[data-gex]'); if (!b) return; const it = gcById(b.dataset.gex);
      if ((D.gc.dust || 0) < S2.gc.exch) return toast(`별가루가 ${diaFmt(S2.gc.exch - (D.gc.dust || 0))}개 부족해요`);
      if (D.gc.own[it.id]) return toast('이미 가지고 있는 프로필이에요');
      askConfirm(`${it.n}(으)로 교환하시겠습니까?`, `별가루 ${diaFmt(S2.gc.exch)}개를 사용해요`, () => {
        D.gc.dust -= S2.gc.exch; D.gc.own[it.id] = 1; save('별가루 교환'); closeSheet(); renderKeep(); toast(`${it.n}을(를) 받았어요`);
      });
    };
  });
}

// ---------- 상점 탭 화면 ----------
const S2TABS = [['theme', '테마'], ['deco', '꾸미기'], ['gacha', '뽑기'], ['item', '아이템']];
const s2Seg = () => `<div class="s2seg">${S2TABS.map(([k, n]) => `<span class="tap${(R.shopTab || 'theme') === k ? ' on' : ''}" data-stab="${k}">${n}</span>`).join('')}</div>`;
const s2Price = (n, attr) => `<button class="tap s2buy" ${attr}>${DIA}${diaFmt(n)}</button>`;
function s2Open(tab) { R.page = null; R.tab = 'shop'; R.shopCat = null; R.shopTab = tab; render(); const sc = screen.querySelector('.scroll'); if (sc) sc.scrollTop = 0; }
const s2RenderShop0 = renderShop;
renderShop = function () {
  const tab = R.shopTab || 'theme';
  if (R.shopCat || tab === 'theme') {
    s2RenderShop0();
    if (!R.shopCat) { const h = screen.querySelector('.head'); if (h) h.insertAdjacentHTML('afterend', s2Seg()); const it = screen.querySelector('.pcard.sitem'); if (it) { it.previousElementSibling && it.previousElementSibling.classList.contains('sec') && it.previousElementSibling.remove(); it.remove(); } }
    return;
  }
  const body = tab === 'deco' ? s2Deco() : tab === 'gacha' ? s2Gacha() : s2Item();
  screen.innerHTML = `<div class="scroll soon shop s2"><div class="wrap">
    <div class="head shh" style="padding:0 4px"><span class="tt">상점</span>${diaChip()}<div class="av tap" data-act="profile">${AV}</div></div>${s2Seg()}${body}<div style="height:24px"></div></div></div>`;
};
function s2Deco() {
  const own = k => D.stk.includes(k);
  return `<div class="s2sec"><b>다이어리 스티커 팩</b><span>다이어리 스티커에 추가돼요 · 팩당 6개</span></div>
  <div class="s2grid">${S2PACKS.map(p => `<div class="s2pack"><div class="pv" style="background:${p.bg}">${p.lim ? '<u class="lim">겨울 한정</u>' : ''}${p.s.slice(0, 4).map((x, i) => `<i style="${['left:8%;top:10%;transform:rotate(-8deg)', 'right:8%;top:8%;transform:rotate(6deg)', 'left:14%;bottom:8%;transform:rotate(5deg)', 'right:12%;bottom:10%;transform:rotate(-6deg)'][i]}">${x}</i>`).join('')}</div>
    <div class="pb"><b>${p.n}</b><small>${p.d}</small>${own(p.k) ? '<span class="s2own">보유 중</span>' : s2Price(S2.pack[p.k], `data-sbuy="pack:${p.k}"`)}</div></div>`).join('')}</div>
  <div class="s2sec"><b>마스킹 테이프</b><span>5종 세트</span></div>
  <div class="s2card s2tape"><div class="tl">${S2TAPES.map(x => `<i style="background:${x}"></i>`).join('')}</div>${D.tapeSet ? '<span class="s2own">보유 중</span>' : s2Price(S2.tape, 'data-sbuy="tape:1"')}</div>
  <div class="s2sec"><b>프로필 테두리</b><span>내 프로필 사진에 둘러져요</span></div>
  <div class="s2card s2fr">${Object.keys(S2FR).map(k => { const o = D.frames.includes(k), on = D.frame === k;
    return `<div class="f${on ? ' on' : ''}"><div class="fa">${s2Ring(k)}<div class="in">${AV}</div></div><b>${S2FR[k].n}</b>${o ? `<span class="tap s2fbtn${on ? ' on' : ''}" data-frame="${k}">${on ? '사용 중' : '쓰기'}</span>` : `<span class="tap s2fbtn buy" data-sbuy="frame:${k}">${DIA}${S2.frame[k]}</span>`}</div>`; }).join('')}</div>`;
}
function s2Gacha() {
  const g = D.gc, owned = GCI.filter(it => g.own[it.id]).length, show = ['e_cat', 'l_bear', 'm_cat', 'l_rab', 'e_owl'].map(gcById), sz = [50, 64, 82, 64, 50];
  const free = gcFreeOk(), ms = window.msToday ? msToday() : [], msDone = ms.filter(m => msDailyState(m).done).length;
  return `<div class="gcbn"><div class="t1">시즌 1</div><div class="t2">공부 친구 프로필 뽑기</div><div class="t3">${GCI.length}종 · 신화 '은하냥'은 이번 시즌에만 나와요</div>
    <div class="gcshow">${show.map((it, i) => `<div>${gcAv(it, sz[i], 1)}<b style="background:${GCT[it.t].c}">${GCT[it.t].n}</b></div>`).join('')}</div>
    <div class="gcbtn"><span class="tap a" data-gpull="1">1회 뽑기<small>${DIA}${diaFmt(S2.gc.one)}</small></span><span class="tap b" data-gpull="10">10회 뽑기<small>${DIA}${diaFmt(S2.gc.ten)} · 레어 이상 1개 확정</small></span></div></div>
  <div class="gcfree${free ? ' on tap' : ''}"${free ? ' data-gfree="1"' : ''}><div><b>오늘의 미션 다 하면 무료 1회</b><span>${D.gc.free === todayKey() ? '오늘 무료 뽑기를 했어요' : `미션 ${msDone}/${ms.length} 완료`}</span></div><em>${free ? '무료로 뽑기' : D.gc.free === todayKey() ? '내일 또' : `${ms.length - msDone}개 남음`}</em></div>
  <div class="s2card gcpity"><div class="r"><b>전설 이상 확정까지</b><span class="num">${g.pity || 0} / ${S2.gc.pity}회</span></div><div class="bar"><i style="width:${Math.min(100, (g.pity || 0) / S2.gc.pity * 100)}%"></i></div>
    <div class="r2"><span>별가루 <b class="num">${diaFmt(g.dust || 0)}</b> / ${diaFmt(S2.gc.exch)}</span>${(g.dust || 0) >= S2.gc.exch ? '<span class="tap gcxb" data-gexo="1">전설로 교환 ›</span>' : '<span>모으면 원하는 전설로 교환</span>'}</div></div>
  <div class="gcrate">${Object.keys(GCT).map(t => `<div><b style="color:${GCT[t].c}">${GCT[t].n}</b><span class="num">${GCT[t].p}%</span></div>`).join('')}</div>
  <div class="gclink tap" data-godds="1">아이템별 확률 · 뽑기 규칙 자세히 보기 ›</div>
  <div class="s2sec"><b>내 프로필</b><span>${owned}/${GCI.length}종 · 눌러서 프로필로 써요</span></div>
  <div class="s2card gccol">${GCI.map(it => g.own[it.id] ? `<div class="tap${D.me && D.me.pfp === it.id ? ' on' : ''}" data-guse="${it.id}">${gcAv(it, 48, D.me && D.me.pfp === it.id)}<b>${it.n}</b></div>` : `<div class="lk"><i class="gca q" style="width:48px;height:48px">?</i><b style="color:${GCT[it.t].c}">${GCT[it.t].n}</b></div>`).join('')}</div>
  ${D.me && D.me.pfp ? '<div class="gclink tap" data-guse="">프로필 그림 빼기 (사진·기본으로)</div>' : ''}`;
}
function s2Item() {
  const rows = [
    ['swap', '#EEF6EE', '#4F8A5B', '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', '미션 바꾸기권', '오늘의 미션 1개를 다른 미션으로 · 하루 1번', D.swTk],
    ['ext', '#FBEFE6', '#D4643F', '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>', '도전 하루 연장권', '기간이 끝나 실패한 도전을 하루 더 (다음 날까지)', D.extTk],
    ['nick', '#F1EEF8', '#7A63B0', '<rect x="3.5" y="6" width="17" height="12" rx="2.5"/><path d="M7 10.5h6M7 13.5h10"/>', '닉네임 변경권', '닉네임은 첫 1번 무료로 바꿀 수 있어요', D.nickTk],
  ];
  return `<div class="s2card s2earn"><b>다이아 모으는 법</b><div><span><small>오늘의 미션</small><em>${DIA}하루 55</em></span><span><small>도전 미션</small><em>${DIA}50~150</em></span></div></div>
  <div class="s2sec"><b>공부 아이템</b><span>다이아로 살 수 있어요</span></div>
  ${window.shopItems ? shopItems().replace(/<div class="sec">.*?<\/div>/, '') : ''}
  <div class="s2card s2rows">${rows.map(r => `<div class="s2row"><i class="ico" style="background:${r[1]};color:${r[2]}"><svg viewBox="0 0 24 24">${r[3]}</svg></i><div class="tx"><b>${r[4]}</b><span>${r[5]}</span>${r[6] ? `<small>보유 ${r[6]}개</small>` : ''}</div>${s2Price(S2.item[r[0]], `data-sbuy="item:${r[0]}"`)}</div>`).join('')}</div>
  <div class="s2note">미션 바꾸기권은 미션 화면, 연장권은 실패한 도전 카드에서 써요</div>`;
}
function s2Buy(kind, key) {
  const P = { pack: () => S2.pack[key], tape: () => S2.tape, frame: () => S2.frame[key], item: () => S2.item[key] }[kind];
  if (!P) return; const p = P();
  const name = kind === 'pack' ? S2PACKS.find(x => x.k === key).n : kind === 'tape' ? '마스킹 테이프 5종' : kind === 'frame' ? S2FR[key].n + ' 테두리' : { swap: '미션 바꾸기권', ext: '도전 하루 연장권', nick: '닉네임 변경권' }[key];
  if ((kind === 'pack' && D.stk.includes(key)) || (kind === 'tape' && D.tapeSet) || (kind === 'frame' && D.frames.includes(key))) return;
  if (D.dia < p) return toast(`다이아가 ${diaFmt(p - D.dia)}개 부족해요 · 위의 다이아를 눌러 충전(테스트)`);
  askConfirm(`${name} 구매하시겠습니까?`, `다이아 ${diaFmt(p)}개를 사용해요`, () => {
    if (D.dia < p) return;
    D.dia -= p;
    if (kind === 'pack') D.stk.push(key); else if (kind === 'tape') D.tapeSet = 1;
    else if (kind === 'frame') { D.frames.push(key); D.frame = key; }
    else { const f = { swap: 'swTk', ext: 'extTk', nick: 'nickTk' }[key]; D[f] = (D[f] || 0) + 1; }
    save(`구매 · ${name}`); renderKeep();
    toast(kind === 'pack' || kind === 'tape' ? `${name} 구매 완료 · 다이어리에서 쓸 수 있어요` : kind === 'frame' ? `${name}를 씌웠어요` : `${name} 구매 완료`);
  });
}
function s2Gpull(n, free) {
  const cost = free ? 0 : n === 1 ? S2.gc.one : S2.gc.ten;
  if (D.dia < cost) return toast(`다이아가 ${diaFmt(cost - D.dia)}개 부족해요 · 위의 다이아를 눌러 충전(테스트)`);
  if (free) { D.gc.free = todayKey(); gcPull(1, '무료'); return; }
  askConfirm(`프로필 ${n}회 뽑기를 하시겠습니까?`, `다이아 ${diaFmt(cost)}개를 사용해요 · 확률은 아래 '확률 정보'에서 볼 수 있어요`, () => {
    if (D.dia < cost) return; D.dia -= cost; gcPull(n, `${n}회 (${diaFmt(cost)})`);
  });
}
screen.addEventListener('click', e => {
  const t = e.target.closest('[data-stab],[data-sbuy],[data-frame],[data-gpull],[data-gfree],[data-godds],[data-guse],[data-gexo]'); if (!t) return;
  if (Date.now() < tapGuard && !t.dataset.stab && t.dataset.godds === undefined) return;
  const ds = t.dataset;
  if (ds.stab) { if ((R.shopTab || 'theme') !== ds.stab) { R.shopTab = ds.stab; render(); const sc = screen.querySelector('.scroll'); if (sc) sc.scrollTop = 0; } }
  else if (ds.sbuy) { const [k, v] = ds.sbuy.split(':'); s2Buy(k, v); }
  else if (ds.frame) { D.frame = D.frame === ds.frame ? '' : ds.frame; save('테두리 바꾸기'); renderKeep(); toast(D.frame ? `${S2FR[ds.frame].n} 테두리를 씌웠어요` : '테두리를 뺐어요'); }
  else if (ds.gpull) s2Gpull(+ds.gpull);
  else if (ds.gfree) { if (gcFreeOk()) s2Gpull(1, true); }
  else if (ds.godds) gcOdds();
  else if (ds.gexo) gcExchange();
  else if (ds.guse !== undefined) { if (!ds.guse) { D.me.pfp = ''; save('프로필 그림 빼기'); renderKeep(); toast('프로필 그림을 뺐어요'); } else if (!(D.me && D.me.pfp === ds.guse)) { gcUse(ds.guse); } }
});

// ---------- 닉네임 변경권 ----------
const s2Nick0 = sheetNick;
sheetNick = function (after) {
  const old = me().name;
  if (!old) return s2Nick0(after); // 처음 정하는 건 무료
  const done = () => { if (me().name !== old) { if (D.nickFree) D.nickTk = Math.max(0, (D.nickTk || 0) - 1); D.nickFree = 1; save('닉네임 변경'); } if (after) after(); else render(); };
  if (!D.nickFree || (D.nickTk || 0) > 0) return s2Nick0(done);
  askConfirm('닉네임 변경권이 필요해요', `첫 변경은 무료였어요 · 상점 아이템에서 다이아 ${S2.item.nick}개로 살 수 있어요`, () => s2Open('item'));
};
window.sheetNick = sheetNick;

// ---------- 테두리·뽑은 프로필을 화면에 입히기 ----------
function s2Deco2() {
  const it = D.me && D.me.pfp && D.gc.own[D.me.pfp] ? gcById(D.me.pfp) : null;
  screen.querySelectorAll('.ltile.me .fav').forEach(f => { if (it && !f.dataset.s2) { f.dataset.s2 = 1; f.innerHTML = gcSvg(it); f.classList.add('s2pf'); f.style.background = 'none'; } });
  const k = D.frame;
  document.querySelectorAll('#screen .av, #screen .ltile.me .fav').forEach(a => {
    const has = a.querySelector(':scope > .s2rg');
    if (!k) { if (has) has.remove(); a.classList.remove('s2f'); return; }
    if (has && has.dataset.k === k) return; if (has) has.remove();
    a.classList.add('s2f'); a.insertAdjacentHTML('beforeend', s2Ring(k)); a.lastElementChild.dataset.k = k;
  });
}
new MutationObserver(() => s2Deco2()).observe(screen, { childList: true, subtree: true });

// ---------- 스타일 ----------
(function () {
  const st = document.createElement('style');
  st.textContent = `
.s2seg{display:flex;gap:4px;margin:2px 0 14px;padding:4px;background:#E7EAF0;border-radius:14px}
.s2seg span{flex:1;text-align:center;font-size:14px;font-weight:600;color:#7A8394;padding:8px 0;border-radius:10px}
.s2seg span.on{background:#fff;color:#1F2A44;box-shadow:0 1px 3px rgba(31,42,68,.1)}
.s2sec{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:20px 4px 10px}
.s2sec b{font-size:16px;font-weight:700;color:#1F2A44;white-space:nowrap}.s2sec span{font-size:12px;color:#8A93A3;text-align:right}
.s2card{background:#fff;border-radius:18px;padding:14px}
.s2grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.s2pack{background:#fff;border-radius:18px;overflow:hidden}
.s2pack .pv{height:104px;position:relative}
.s2pack .pv i{position:absolute;filter:drop-shadow(1.4px 0 0 #fff) drop-shadow(-1.4px 0 0 #fff) drop-shadow(0 1.4px 0 #fff) drop-shadow(0 -1.4px 0 #fff) drop-shadow(0 2px 3px rgba(0,0,0,.18))}
.s2pack .pv i svg{display:block;max-width:58px;max-height:44px}
.s2pack .lim{position:absolute;left:8px;top:8px;z-index:2;text-decoration:none;background:#E25B4B;color:#fff;font-size:10.5px;font-weight:700;padding:3px 7px;border-radius:7px}
.s2pack .pb{padding:10px 12px 12px}.s2pack .pb b{display:block;font-size:13.5px;color:#1F2A44}
.s2pack .pb small{display:block;font-size:11.5px;color:#8A93A3;margin:2px 0 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.s2buy{display:inline-flex;align-items:center;gap:4px;height:32px;padding:0 12px;border-radius:10px;background:#1F2A44;color:#fff;font-size:13px;font-weight:700;border:0;font-family:inherit;flex:none}
.s2buy .dia{width:14px;height:14px}
.s2own{display:inline-flex;align-items:center;height:32px;padding:0 12px;border-radius:10px;background:#EEF1F5;color:#7A8394;font-size:13px;font-weight:600;flex:none}
.s2tape{display:flex;align-items:center;gap:14px}.s2tape .tl{flex:1;display:flex;flex-direction:column;gap:9px}
.s2tape .tl i{height:16px;border-radius:2px;opacity:.92}
.s2fr{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center}
.s2fr .f{display:flex;flex-direction:column;align-items:center;gap:6px;padding:6px 0;border-radius:14px}
.s2fr .f.on{background:#F3F6FA}
.s2fr .fa{width:52px;height:52px;position:relative;display:flex;align-items:center;justify-content:center}
.s2fr .fa .in{width:42px;height:42px;border-radius:50%;background:#D9DEE6;overflow:hidden;display:flex;align-items:center;justify-content:center}
.s2fr .fa .in svg{width:100%;height:100%}
.s2fr .f b{font-size:12px;color:#4A5468}
.s2fbtn{font-size:11.5px;font-weight:700;padding:4px 10px;border-radius:8px;background:#EEF1F5;color:#4A5468;display:inline-flex;align-items:center;gap:2px}
.s2fbtn.on{background:#1F2A44;color:#fff}.s2fbtn.buy{background:#EAF5FD;color:#2F7DB8}.s2fbtn .dia{width:12px;height:12px}
.s2rg{position:absolute;left:-14%;top:-14%;width:128%;height:128%;pointer-events:none;overflow:visible}
.av>svg.s2rg,.av.big>svg.s2rg,.fav>svg.s2rg,#screen .av>svg.s2rg{position:absolute!important;left:-14%!important;top:-14%!important;width:128%!important;height:128%!important;max-width:none!important;display:block}
.av.s2f,.fav.s2f{position:relative;overflow:visible!important}
.av.s2f>img,.av.s2f>svg:not(.s2rg){border-radius:50%}
.av>svg.gcs,.fav>svg.gcs,.av.big>svg.gcs{width:100%;height:100%;border-radius:50%;display:block}
.fav.s2pf{padding:0;overflow:hidden}.fav.s2pf.s2f{overflow:visible!important}
.s2earn b{font-size:13px;color:#1F2A44}.s2earn>div{display:flex;gap:8px;margin-top:8px}
.s2earn span{flex:1;background:#F5F7FA;border-radius:12px;padding:9px 12px}.s2earn small{display:block;font-size:11px;color:#8A93A3}
.s2earn em{font-style:normal;font-size:14px;font-weight:800;color:#1F2A44;display:flex;align-items:center;gap:3px;margin-top:2px}.s2earn em .dia{width:14px;height:14px}
.s2rows{padding:2px 14px;margin-top:10px}
.s2row{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #F0F2F6}.s2row:last-child{border-bottom:0}
.s2row .ico{width:42px;height:42px;border-radius:13px;display:flex;align-items:center;justify-content:center;flex:none}
.s2row .ico svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.s2row .tx{flex:1;min-width:0}.s2row .tx b{font-size:14px;color:#1F2A44;display:block}
.s2row .tx span{font-size:12px;color:#8A93A3;display:block;margin-top:2px;line-height:1.4}.s2row .tx small{font-size:11.5px;color:#3E8FC9;font-weight:700}
.s2note{font-size:11.5px;color:#9AA2B1;text-align:center;margin:12px 0 0}
.s2sh{font-size:12.5px;font-weight:700;color:#8A93A3;margin:2px 2px 6px}
.s2more{text-align:center;font-size:13px;font-weight:700;color:#3E8FC9;padding:8px 0 18px}
.gca{display:inline-block;border-radius:50%;overflow:hidden;flex:none;vertical-align:middle;position:relative}
.gca svg{width:100%;height:100%;display:block}
.gca.rg{box-shadow:0 0 0 3px var(--c)}.gca.rg.tL,.gca.rg.tM{box-shadow:0 0 0 3px var(--c),0 0 18px var(--c)}
.gca.q{background:#EEF1F5;color:#B5BDCA;font-style:normal;font-weight:800;font-size:18px;display:inline-flex;align-items:center;justify-content:center}
.gcbn{position:relative;border-radius:22px;overflow:hidden;background:radial-gradient(120% 90% at 50% 0%,#3B4A7A 0%,#1F2A44 60%,#171F33 100%);padding:16px 14px 16px;color:#fff}
.gcbn .t1{font-size:11.5px;color:#C9D2E6}.gcbn .t2{font-size:19px;font-weight:800;margin-top:2px}.gcbn .t3{font-size:12px;color:#AEB8CC;margin-top:2px}
.gcshow{display:flex;justify-content:center;align-items:flex-end;gap:8px;margin:16px 0 14px}
.gcshow>div{display:flex;flex-direction:column;align-items:center;gap:7px}
.gcshow b{font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:7px;color:#fff}
.gcbtn{display:flex;gap:8px}.gcbtn span{flex:1;height:54px;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;font-size:15px}
.gcbtn small{font-size:11px;font-weight:700;display:flex;align-items:center;gap:3px;opacity:.9}.gcbtn small .dia{width:12px;height:12px}
.gcbtn .a{background:#fff;color:#1F2A44}.gcbtn .b{background:linear-gradient(120deg,#F6D27A,#E9A84A);color:#3A2A10}
.gcfree{display:flex;align-items:center;gap:10px;background:#fff;border-radius:16px;padding:12px 14px;margin-top:10px}
.gcfree.on{background:#FFF4E0}
.gcfree b{font-size:13.5px;color:#1F2A44;display:block}.gcfree span{font-size:11.5px;color:#8A93A3}
.gcfree em{margin-left:auto;font-style:normal;font-size:12px;font-weight:800;color:#8A93A3;background:#F3F5F8;padding:6px 10px;border-radius:10px;white-space:nowrap}
.gcfree.on em{background:#E9A84A;color:#fff}
.gcpity{margin-top:10px}.gcpity .r,.gcpity .r2{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#1F2A44}
.gcpity .r span{color:#8A93A3;font-size:12px}
.gcpity .bar{height:7px;border-radius:5px;background:#EEF1F5;margin:8px 0 8px;overflow:hidden}.gcpity .bar i{display:block;height:100%;background:linear-gradient(90deg,#F6D27A,#E9A84A);border-radius:5px}
.gcpity .r2 span{font-size:12px;color:#8A93A3}.gcpity .r2 b{color:#1F2A44}.gcpity .gcxb{color:#C98A2E!important;font-weight:800}
.gcrate{display:flex;gap:6px;margin-top:10px}.gcrate div{flex:1;border-radius:12px;padding:8px 0;text-align:center;background:#fff}
.gcrate b{display:block;font-size:11px;font-weight:800}.gcrate span{font-size:12.5px;font-weight:800;color:#1F2A44}
.gclink{text-align:center;font-size:12.5px;color:#3E8FC9;font-weight:700;padding:12px 0 2px}
.gccol{display:grid;grid-template-columns:repeat(4,1fr);gap:10px 4px;text-align:center}
.gccol>div{display:flex;flex-direction:column;align-items:center;gap:5px;padding:4px 0;border-radius:12px}
.gccol>div.on{background:#F3F6FA}.gccol b{font-size:11px;color:#4A5468;font-weight:600;white-space:nowrap}
.gcodd table{width:100%;border-collapse:collapse;font-size:13px;color:#1F2A44}
.gcodd th{text-align:left;font-size:12px;color:#8A93A3;font-weight:600;padding:6px 4px;border-bottom:1px solid #EEF0F4}
.gcodd td{padding:4px;border-bottom:1px solid #F3F4F7}.gcodd .n{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}
.gcr{display:inline-flex;align-items:center;gap:8px}
.gcnote{font-size:11.5px;color:#7A8394;line-height:1.6;margin:12px 0 18px;background:#F5F7FA;border-radius:12px;padding:10px 12px}
.gcex{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:6px 0 20px;text-align:center}
.gcex>div{background:#F7F8FA;border-radius:16px;padding:14px 0;display:flex;flex-direction:column;align-items:center;gap:8px}
.gcex b{font-size:14px;color:#1F2A44}.gcex span{font-size:12px;color:#3E8FC9;font-weight:700}
.gcres{position:fixed;inset:0;z-index:200;background:radial-gradient(100% 70% at 50% 35%,#34416B 0%,#161D30 70%);color:#fff;opacity:0;transition:opacity .25s;display:flex;align-items:center;justify-content:center;padding:20px 18px calc(20px + env(safe-area-inset-bottom))}
.gcres.on{opacity:1}.gcin{width:100%;max-width:400px;display:flex;flex-direction:column;align-items:center}
.gcres p{margin:6px 0;text-align:center;font-size:13px;color:#AEB8CC}
.gcbig{position:relative;width:200px;height:200px;display:flex;align-items:center;justify-content:center;margin:8px 0 4px}
.gcbig .ray{position:absolute;inset:-50px;width:300px;height:300px;animation:gcsp 18s linear infinite}
@keyframes gcsp{to{transform:rotate(360deg)}}
.gcres .gca{transform:scale(.6);opacity:0;animation:gcpop .5s .15s cubic-bezier(.2,1.4,.4,1) forwards}
@keyframes gcpop{to{transform:none;opacity:1}}
.gctag{font-weight:800;font-size:15px;margin:6px 0 14px}.gctag u{text-decoration:none;color:#FF8A7A}
.gcgrid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;width:100%}
.gcgrid>div{border-radius:14px;padding:6px 0 6px;display:flex;flex-direction:column;align-items:center;gap:3px;background:rgba(255,255,255,.06);border:1.5px solid var(--c)}
.gcgrid b{font-size:10px;font-weight:800;color:var(--c)}.gcgrid i{font-style:normal;font-size:9.5px;color:#AEB8CC;white-space:nowrap}.gcgrid i.nw{color:#FF8A7A;font-weight:800}
.gcact{display:flex;gap:8px;width:100%;margin-top:18px}
.gcact span{flex:1;height:50px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;background:rgba(255,255,255,.12)}
.gcact span.on{background:#fff;color:#1F2A44}
.mswp{margin-right:6px}
@media (prefers-reduced-motion:reduce){.gcbig .ray,.gcres .gca{animation:none;opacity:1;transform:none}}
`;
  document.head.appendChild(st);
})();
render();
