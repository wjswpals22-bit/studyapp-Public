'use strict';
/* =========================================================
   집중 오브 컬렉션 (v0.1.37, 10종 v0.2.1)
   그림 없이 빛·색·타이포만. 오늘 공부한 만큼 오브가 자람 (g = 0~1)
   - 스터디룸: 화면 크기에 맞춰 SVG를 그때그때 그림
   - 상점 썸네일 / 홈 배너: 같은 그림을 미리 jpg로 뽑아 둠 (img/{k}_tall.jpg, {k}_wide.jpg)
   ========================================================= */
const ORBS = [
  { k: 'orb', n: '집중 오브', d: '공부할수록 커지는 따뜻한 빛', kick: 'DEEP FOCUS', bg: '#EEE8DE', bg2: '#F6F1EA', ink: '#1B1A19', sub: '#8C8378', acc: '#E98A6E', btn: '#1B1A19', btx: '#fff', cap: g => `오늘 목표의 ${Math.round(g * 100)}%만큼 빛났어요` },
  { k: 'aurora', n: '오로라 오브', d: '밤하늘에 번지는 초록빛 오로라', kick: 'NORTHERN LIGHTS', dark: 1, bg: '#0B1120', bg2: '#141E38', ink: '#EAF4F2', sub: 'rgba(234,244,242,.58)', acc: '#7FF0C8', btn: '#7FF0C8', btx: '#0B1120', cap: g => `오로라가 ${Math.round(g * 100)}% 번졌어요` },
  { k: 'moon', n: '달빛 오브', d: '공부한 만큼 차오르는 보름달', kick: 'MOONLIGHT', dark: 1, bg: '#151824', bg2: '#1F2333', ink: '#F1ECE0', sub: 'rgba(241,236,224,.55)', acc: '#F3E3BC', btn: '#F3E3BC', btx: '#151824', cap: g => g >= .995 ? '오늘은 보름달이 떴어요' : `달이 ${Math.round(g * 100)}% 찼어요` },
  { k: 'ink', n: '잉크 오브', d: '하얀 종이 위로 번지는 파란 잉크', kick: 'INK BLOOM', bg: '#FBF9F5', bg2: '#F3EFE7', ink: '#1C2240', sub: '#8A8FA6', acc: '#2E4AB5', btn: '#1C2240', btx: '#fff', cap: g => `잉크가 ${Math.round(g * 100)}% 번졌어요` },
  { k: 'sunrise', n: '해돋이 오브', d: '목표에 가까워질수록 떠오르는 해', kick: 'SUNRISE', bg: '#F9EEE6', bg2: '#F4CDBA', ink: '#3A2826', sub: '#A07D74', acc: '#EF8058', btn: '#3A2826', btx: '#fff', cap: g => g >= .995 ? '해가 다 떠올랐어요' : `해가 ${Math.round(g * 100)}% 떠올랐어요` },
  { k: 'bubble', n: '비눗방울 오브', d: '무지갯빛으로 부풀어 오르는 비눗방울', kick: 'SOAP BUBBLE', bg: '#EDF2F8', bg2: '#F8F2F7', ink: '#2A3142', sub: '#8A93A6', acc: '#B9A6F5', btn: '#2A3142', btx: '#fff', cap: g => `비눗방울이 ${Math.round(g * 100)}% 부풀었어요` },
  { k: 'glass', n: '유리구슬 오브', d: '공부한 만큼 물이 차오르는 유리구슬', kick: 'GLASS', bg: '#E8F1EE', bg2: '#F6F9F7', ink: '#1F3430', sub: '#7E948E', acc: '#3FB8A8', btn: '#1F3430', btx: '#fff', cap: g => g >= .995 ? '구슬이 가득 찼어요' : `구슬이 ${Math.round(g * 100)}% 찼어요` },
  { k: 'ember', n: '불씨 오브', d: '어둠 속에서 점점 커지는 따뜻한 불씨', kick: 'EMBER', dark: 1, bg: '#150F0D', bg2: '#241612', ink: '#F7E7DA', sub: 'rgba(247,231,218,.55)', acc: '#FF9A5A', btn: '#FF9A5A', btx: '#150F0D', cap: g => `불씨가 ${Math.round(g * 100)}% 타올랐어요` },
  { k: 'galaxy', n: '은하 오브', d: '공부할수록 별이 모여 커지는 나선 은하', kick: 'GALAXY', dark: 1, bg: '#0C0A1D', bg2: '#1A1336', ink: '#EEE9FA', sub: 'rgba(238,233,250,.55)', acc: '#C9B6FF', btn: '#C9B6FF', btx: '#0C0A1D', cap: g => `은하가 ${Math.round(g * 100)}% 빛나요` },
  { k: 'orbit', n: '궤도 오브', d: '끝낸 할 일이 위성이 되어 도는 행성', kick: 'ORBIT', dark: 1, bg: '#070A13', bg2: '#0F1526', ink: '#E8ECF5', sub: 'rgba(232,236,245,.55)', acc: '#8FB4FF', btn: '#E8ECF5', btx: '#070A13', cap: (g, o) => `위성 ${o.done || 0}개 · 오늘 끝낸 할 일` }
];
const ORBK = ORBS.map(o => o.k);
const isOrb = k => ORBK.includes(k);
const orbOf = k => ORBS.find(o => o.k === k) || ORBS[0];

// ---------- 그림 도우미 ----------
let _oid = 0;
function _rng(s) { let x = s; return () => (x = (x * 9301 + 49297) % 233280) / 233280; }
const _grain = (id, w, h, op, dark) => `<filter id="gn${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="${w}" height="${h}" filter="url(#gn${id})" opacity="${op}" style="mix-blend-mode:${dark ? 'screen' : 'multiply'}"/>`;
function _stars(w, h, n, seed, c, op) { const r = _rng(seed); let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${(r() * w).toFixed(1)}" cy="${(r() * h).toFixed(1)}" r="${(.4 + r() * .9).toFixed(2)}" fill="${c}" opacity="${(op * (.3 + r() * .7)).toFixed(2)}"/>`; return s; }
const _ring = (cx, cy, r, c) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c}" stroke-width="1" stroke-dasharray="2 5" stroke-linecap="round"/>`;

/* orbSvg(k, w, h, g, opt)
   opt.mode: 'room' (세로, 가운데 큰 오브) | 'wide' (배너: 오른쪽) | 'hero' (홈 카드: 오른쪽 위 작은 오브)
   opt.done: 오늘 끝낸 할 일 수 (궤도 오브 위성)
   opt.cy: 오브 중심 높이(세로 화면), opt.rmax: 최대 반지름 */
function orbSvg(k, w, h, g, opt = {}) {
  const o = orbOf(k), id = 'o' + (++_oid), mode = opt.mode || 'room';
  g = Math.max(0, Math.min(1, g || 0));
  let cx, cy, RM;
  if (mode === 'room') { cx = w / 2; RM = opt.rmax || Math.min(w * .40, h * .21); cy = opt.cy || Math.max(RM + 96, h * .36); }
  else if (mode === 'wide') { RM = h * .40; cx = w - RM * 1.9; cy = h * .52; }
  else { RM = opt.r || h * .3; cx = opt.cx != null ? opt.cx : w - RM * 1.2; cy = opt.cy != null ? opt.cy : h * .4; }
  const deco = mode !== 'hero';
  let s = `<defs><linearGradient id="bg${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.bg}"/><stop offset="1" stop-color="${o.bg2}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#bg${id})"/>`;
  const R = RM * (.5 + .5 * g); // 자라는 크기
  if (k === 'orb') {
    const bl = R * .15;
    s += `<defs><radialGradient id="a${id}" cx=".42" cy=".4" r=".55"><stop offset="0" stop-color="#FFEBC4"/><stop offset=".42" stop-color="#F7B37A"/><stop offset=".78" stop-color="#EE8B78" stop-opacity=".7"/><stop offset="1" stop-color="#EE8B78" stop-opacity="0"/></radialGradient>
      <radialGradient id="b${id}"><stop offset="0" stop-color="#B9A6E8" stop-opacity=".75"/><stop offset="1" stop-color="#B9A6E8" stop-opacity="0"/></radialGradient>
      <radialGradient id="h${id}"><stop offset="0" stop-color="#F7B37A" stop-opacity=".35"/><stop offset="1" stop-color="#F7B37A" stop-opacity="0"/></radialGradient>
      <filter id="f${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${bl.toFixed(1)}"/></filter></defs>
      <circle class="ob-pu" cx="${cx}" cy="${cy}" r="${(R * 1.9).toFixed(1)}" fill="url(#h${id})"/>
      ${deco ? _ring(cx, cy, RM * 1.06, 'rgba(27,26,25,.16)') : ''}
      <g class="ob-br" style="transform-origin:${cx}px ${cy}px"><g filter="url(#f${id})"><circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#a${id})"/><circle cx="${cx - R * .3}" cy="${cy - R * .32}" r="${R * .35}" fill="#FFF4DE" opacity=".55"/></g><g class="ob-sp" style="transform-origin:${cx}px ${cy}px"><g filter="url(#f${id})"><circle cx="${cx + R * .35}" cy="${cy + R * .38}" r="${R * .55}" fill="url(#b${id})"/></g></g></g>`;
  } else if (k === 'aurora') {
    let cur = '';
    const r = _rng(7), N = mode === 'wide' ? 9 : 7;
    for (let i = 0; i < N; i++) {
      const x = (i + .3 + r() * .4) / N * w, ww = w / N * (.6 + r() * .6), top = h * (.02 + r() * .1), hh = (mode === 'room' ? h * .42 : h * .9) * (.5 + r() * .5);
      cur += `<rect x="${x.toFixed(1)}" y="${top.toFixed(1)}" width="${ww.toFixed(1)}" height="${hh.toFixed(1)}" fill="url(#c${id})" opacity="${(.18 + r() * .25 + g * .2).toFixed(2)}" transform="skewX(${(-14 + r() * 10).toFixed(1)})"/>`;
    }
    s += `<defs><linearGradient id="c${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9A7BF0" stop-opacity="0"/><stop offset=".35" stop-color="#7FF0C8" stop-opacity=".8"/><stop offset="1" stop-color="#3FB8C9" stop-opacity="0"/></linearGradient>
      <radialGradient id="a${id}" cx=".45" cy=".42" r=".55"><stop offset="0" stop-color="#E4FFF4"/><stop offset=".3" stop-color="#8BF5CF"/><stop offset=".62" stop-color="#3FB8C9" stop-opacity=".85"/><stop offset=".85" stop-color="#7A5BD6" stop-opacity=".55"/><stop offset="1" stop-color="#7A5BD6" stop-opacity="0"/></radialGradient>
      <filter id="f${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${(R * .16).toFixed(1)}"/></filter>
      <filter id="q${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${(w * .02).toFixed(1)} ${(h * .02).toFixed(1)}"/></filter></defs>
      <g class="ob-tw">${_stars(w, h * .8, mode === 'room' ? 70 : 40, 3, '#DFF7FF', .8)}</g>
      <g class="ob-sw"><g filter="url(#q${id})">${cur}</g></g>
      ${deco ? _ring(cx, cy, RM * 1.06, 'rgba(127,240,200,.25)') : ''}
      <g class="ob-br" style="transform-origin:${cx}px ${cy}px"><g filter="url(#f${id})"><circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#a${id})"/></g><g class="ob-sp" style="transform-origin:${cx}px ${cy}px"><g filter="url(#f${id})"><circle cx="${cx + R * .42}" cy="${cy + R * .4}" r="${R * .45}" fill="#F08BD0" opacity=".38"/></g></g></g>`;
  } else if (k === 'moon') {
    const M = RM * .92, ph = Math.max(.03, g); // 달 크기는 고정, 차오르는 정도 = g
    const rx = Math.abs(1 - 2 * ph) * M, sw = ph < .5 ? 0 : 1;
    const lit = ph >= .995 ? `<circle cx="${cx}" cy="${cy}" r="${M}" fill="url(#m${id})"/>` :
      `<path d="M${cx} ${cy - M}A${M} ${M} 0 0 1 ${cx} ${cy + M}A${rx.toFixed(2)} ${M} 0 0 ${sw} ${cx} ${cy - M}z" fill="url(#m${id})"/>`;
    s += `<defs><radialGradient id="m${id}" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#FFF9EA"/><stop offset=".65" stop-color="#EFE3C6"/><stop offset="1" stop-color="#D8C9A6"/></radialGradient>
      <radialGradient id="h${id}"><stop offset="0" stop-color="#F3E3BC" stop-opacity="${(.12 + g * .22).toFixed(2)}"/><stop offset="1" stop-color="#F3E3BC" stop-opacity="0"/></radialGradient>
      <filter id="t${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${(2.4 / M).toFixed(4)}" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .45 0 0 0 0 .4 0 0 0 0 .32 0 0 0 1.6 -.75"/></filter>
      <clipPath id="k${id}">${lit.replace(/fill="[^"]*"/, '')}</clipPath></defs>
      <g class="ob-tw">${_stars(w, h, mode === 'room' ? 80 : 46, 11, '#FFF6DC', .8)}</g><g class="ob-tw2">${_stars(w, h, mode === 'room' ? 30 : 0, 29, '#FFF6DC', .9)}</g>
      <circle class="ob-pu" cx="${cx}" cy="${cy}" r="${M * 2.4}" fill="url(#h${id})"/><g class="ob-fl">
      <circle cx="${cx}" cy="${cy}" r="${M}" fill="#232838"/><circle cx="${cx}" cy="${cy}" r="${M}" fill="none" stroke="rgba(241,236,224,.1)"/>
      ${lit}<rect x="${cx - M}" y="${cy - M}" width="${M * 2}" height="${M * 2}" filter="url(#t${id})" clip-path="url(#k${id})" opacity=".55"/></g>`;
  } else if (k === 'ink') {
    const r = _rng(5); let sp = '';
    for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = R * (1.15 + r() * .5); sp += `<circle cx="${(cx + Math.cos(a) * d).toFixed(1)}" cy="${(cy + Math.sin(a) * d).toFixed(1)}" r="${(1 + r() * R * .035).toFixed(1)}" fill="#2E4AB5" opacity="${(.25 + r() * .4).toFixed(2)}"/>`; }
    s += `<defs><radialGradient id="a${id}"><stop offset="0" stop-color="#1A2A80"/><stop offset=".45" stop-color="#2E4AB5"/><stop offset=".8" stop-color="#5D7BDB" stop-opacity=".85"/><stop offset="1" stop-color="#9CB2EE" stop-opacity=".6"/></radialGradient>
      <filter id="d${id}" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="${(1.6 / RM).toFixed(4)}" numOctaves="3" seed="9"/><feDisplacementMap in="SourceGraphic" scale="${(R * .32).toFixed(1)}" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="${(R * .02).toFixed(2)}"/></filter>
      <filter id="p${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".02 .5" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 .55 0 0 0 0 .5 0 0 0 0 .42 0 0 0 .35 -.05"/></filter></defs>
      <rect width="${w}" height="${h}" filter="url(#p${id})" opacity=".35"/>
      ${deco ? _ring(cx, cy, RM * 1.12, 'rgba(28,34,64,.18)') : ''}
      <g class="ob-br2" style="transform-origin:${cx}px ${cy}px"><g class="ob-rt" style="transform-origin:${cx}px ${cy}px"><g filter="url(#d${id})" opacity="${mode === 'hero' ? .5 : 1}"><circle cx="${cx}" cy="${cy}" r="${R * 1.12}" fill="#9CB2EE" opacity=".28"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#a${id})"/><circle cx="${cx}" cy="${cy}" r="${R * .99}" fill="none" stroke="#1A2A80" stroke-width="${(R * .025).toFixed(1)}" opacity=".35"/><circle cx="${cx + R * .22}" cy="${cy + R * .25}" r="${R * .38}" fill="#7F98E6" opacity=".35"/></g></g></g>
      ${deco ? `<g class="ob-tw">${sp}</g>` : ''}`;
  } else if (k === 'sunrise') {
    // 새벽 하늘 → 수평선 위로 해가 떠오름 (g = 해 높이). 구름 아래쪽이 해에 물들고, 바다에 빛길이 생김
    const hz = mode === 'room' ? cy + RM * .62 : mode === 'wide' ? h * .74 : cy + RM * .55;
    const S = mode === 'hero' ? RM * .72 : RM * .6, top = mode === 'room' ? cy - RM * .45 : hz - S * 1.7;
    const sy = hz + S * 1.05 - g * (hz + S * 1.05 - top), vis = Math.max(0, Math.min(1, (hz - (sy - S)) / (2 * S))); // 수면 위로 보이는 비율
    const r = _rng(13); let cl = '', wv = '', path = '', path2 = '';
    const nc = mode === 'room' ? 6 : 4;
    for (let i = 0; i < nc; i++) {
      const y = hz - (hz - (mode === 'room' ? 70 : 6)) * (.12 + .8 * i / nc) * (.8 + r() * .3), x = r() * w, rx = w * (.18 + r() * .22), ry = 2.5 + r() * 4;
      cl += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="url(#cl${id})" opacity="${(.55 + r() * .35).toFixed(2)}"/>`;
    }
    const sh = h - hz, nw = mode === 'room' ? 26 : 12;
    for (let i = 0; i < nw; i++) { const t = (i + r()) / nw, y = hz + 3 + t * t * sh, l = (6 + 40 * t) * (.5 + r()), x = r() * w; wv += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}h${l.toFixed(1)}" stroke="#FFF0DC" stroke-width="${(.6 + t * 1.2).toFixed(2)}" stroke-linecap="round" opacity="${(.18 + t * .2).toFixed(2)}"/>`; }
    const np = mode === 'room' ? 16 : 8;
    for (let i = 0; i < np; i++) { const t = i / np, y = hz + 4 + t * t * sh * .95 + 2, ww = S * (.5 + 1.6 * t) * (.55 + r() * .6) * (.25 + .75 * vis), x = cx - ww / 2 + (r() - .5) * S * .3 * t;
      const d = `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${ww.toFixed(1)}" height="${(1.2 + t * 2.4).toFixed(1)}" rx="1.5" fill="#FFF0D2" opacity="${Math.min(1, (1 - t * .4) * (.35 + .75 * vis)).toFixed(2)}"/>`; if (i % 2) path += d; else path2 += d; }
    s += `<defs><linearGradient id="k${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7DDEE"/><stop offset=".45" stop-color="#F3D6DC"/><stop offset=".8" stop-color="#F9D3C0"/><stop offset="1" stop-color="#FCDDB4"/></linearGradient>
      <linearGradient id="w${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3C7B4"/><stop offset=".35" stop-color="#EBB2A8"/><stop offset="1" stop-color="#E6B9B4"/></linearGradient>
      <linearGradient id="cl${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBD9EC"/><stop offset=".6" stop-color="#F6CDD0"/><stop offset="1" stop-color="#FFDDB0"/></linearGradient>
      <radialGradient id="a${id}" cx=".5" cy=".42" r=".58"><stop offset="0" stop-color="#FFF8E6"/><stop offset=".45" stop-color="#FFD596"/><stop offset=".85" stop-color="#F7955F"/><stop offset="1" stop-color="#F07E55"/></radialGradient>
      <radialGradient id="h${id}"><stop offset="0" stop-color="#FFD9A0" stop-opacity="${(.45 + vis * .4).toFixed(2)}"/><stop offset=".4" stop-color="#FFC0A0" stop-opacity="${(.18 + vis * .2).toFixed(2)}"/><stop offset="1" stop-color="#FFC0A0" stop-opacity="0"/></radialGradient>
      <linearGradient id="hl${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF3DD" stop-opacity="0"/><stop offset=".5" stop-color="#FFF3DD" stop-opacity=".95"/><stop offset="1" stop-color="#FFF3DD" stop-opacity="0"/></linearGradient>
      <filter id="b${id}" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="1.6"/></filter>
      <clipPath id="c${id}"><rect width="${w}" height="${hz}"/></clipPath></defs>
      <rect width="${w}" height="${hz}" fill="url(#k${id})"/>
      <g clip-path="url(#c${id})"><circle class="ob-pu" cx="${cx}" cy="${Math.min(sy, hz)}" r="${S * 3.4}" fill="url(#h${id})"/></g>
      <g class="ob-dr"><g filter="url(#b${id})">${cl}</g></g>
      ${deco && mode === 'room' ? `<path d="M${cx - S * 1.4} ${top}H${cx + S * 1.4}" stroke="rgba(58,40,38,.14)" stroke-dasharray="2 5" stroke-linecap="round"/>` : ''}
      <g clip-path="url(#c${id})"><circle cx="${cx}" cy="${sy}" r="${S}" fill="url(#a${id})"/></g>
      <path d="M0 ${hz} q${w * .08} -${(S * .14).toFixed(1)} ${w * .18} -${(S * .05).toFixed(1)} t${w * .1} ${(S * .05).toFixed(1)}z" fill="#D9A3A6" opacity=".55"/>
      <path d="M${w} ${hz} q-${w * .06} -${(S * .1).toFixed(1)} -${w * .14} -${(S * .02).toFixed(1)} t-${w * .12} ${(S * .02).toFixed(1)}z" fill="#D9A3A6" opacity=".45"/>
      <rect y="${hz}" width="${w}" height="${h - hz}" fill="url(#w${id})"/>
      <rect x="${cx - S * 2.6}" y="${hz - .6}" width="${S * 5.2}" height="1.6" fill="url(#hl${id})" opacity="${(.4 + .6 * vis).toFixed(2)}"/>
      <ellipse class="ob-pu" cx="${cx}" cy="${hz + (h - hz) * .22}" rx="${S * 1.9}" ry="${(h - hz) * .3}" fill="url(#h${id})" opacity="${(.5 + .5 * vis).toFixed(2)}"/>${wv}<g class="ob-sh" style="transform-origin:${cx}px ${hz}px"><g class="ob-tw">${path}</g><g class="ob-tw2">${path2}</g></g>`;
  } else if (k === 'bubble') {
    // 비눗방울: 무지갯빛 테두리가 공부한 만큼 부풀어 오름
    const cols = ['#F7A8D8', '#B9A6F5', '#8FD3F5', '#9FF0D0', '#FFE9A0', '#FFC3A8'];
    let arcs = '';
    cols.forEach((c, i) => { const a0 = i / 6 * 6.283, a1 = a0 + 1.4; arcs += `<path d="M${(cx + R * Math.cos(a0)).toFixed(1)} ${(cy + R * Math.sin(a0)).toFixed(1)}A${R} ${R} 0 0 1 ${(cx + R * Math.cos(a1)).toFixed(1)} ${(cy + R * Math.sin(a1)).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${(R * .09).toFixed(1)}" stroke-linecap="round" opacity=".8"/>`; });
    const r = _rng(17); let mini = '';
    if (deco) for (let i = 0; i < 4; i++) { const a = r() * 6.28, d = RM * (1.25 + r() * .35), rr = 4 + r() * RM * .08; const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * .9;
      mini += `<g class="${i % 2 ? 'ob-fl' : 'ob-fl2'}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="url(#i${id})" stroke="rgba(185,166,245,.55)" stroke-width="1"/><circle cx="${(x - rr * .35).toFixed(1)}" cy="${(y - rr * .35).toFixed(1)}" r="${(rr * .18).toFixed(1)}" fill="#fff"/></g>`; }
    s += `<defs><radialGradient id="i${id}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".06"/><stop offset=".78" stop-color="#D6E8FF" stop-opacity=".16"/><stop offset=".95" stop-color="#E9D8FF" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></radialGradient>
      <radialGradient id="h${id}"><stop offset=".6" stop-color="#C9DFFF" stop-opacity=".0"/><stop offset=".85" stop-color="#E2D3FF" stop-opacity=".35"/><stop offset="1" stop-color="#E2D3FF" stop-opacity="0"/></radialGradient>
      <filter id="f${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${(R * .05).toFixed(1)}"/></filter>
      <filter id="g${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${(R * .02).toFixed(1)}"/></filter></defs>
      ${deco ? _ring(cx, cy, RM * 1.06, 'rgba(42,49,66,.16)') : ''}
      <circle cx="${cx}" cy="${cy}" r="${R * 1.25}" fill="url(#h${id})"/>
      <g class="ob-wb" style="transform-origin:${cx}px ${cy}px">
        <circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#i${id})"/>
        <g class="ob-sp" style="transform-origin:${cx}px ${cy}px"><g filter="url(#f${id})">${arcs}</g></g>
        <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="1"/>
        <g filter="url(#g${id})"><path d="M${cx - R * .72} ${cy - R * .2}A${R * .75} ${R * .75} 0 0 1 ${cx - R * .2} ${cy - R * .72}" fill="none" stroke="#fff" stroke-width="${(R * .07).toFixed(1)}" stroke-linecap="round" opacity=".9"/>
        <circle cx="${cx - R * .5}" cy="${cy - R * .62}" r="${(R * .05).toFixed(1)}" fill="#fff"/><path d="M${cx + R * .45} ${cy + R * .62}A${R * .78} ${R * .78} 0 0 0 ${cx + R * .7} ${cy + R * .3}" fill="none" stroke="#fff" stroke-width="${(R * .03).toFixed(1)}" stroke-linecap="round" opacity=".6"/></g>
      </g>${mini}`;
  } else if (k === 'glass') {
    // 유리구슬: 공부한 만큼 물이 차오름 (g = 수위)
    const M = RM * .92, lv = cy + M - 2 * M * Math.max(.04, g), L = M * .9, amp = M * .045;
    let wave = `M${cx - M - 2 * L} ${lv}`; for (let x = cx - M - 2 * L; x < cx + M + 2 * L; x += L) wave += ` q${L / 4} -${amp} ${L / 2} 0 t${L / 2} 0`;
    const wave2 = wave.replace(/-([\d.]+) /g, (m, v) => `-${(v * .6).toFixed(2)} `);
    const r = _rng(23); let bub = '';
    for (let i = 0; i < 7; i++) { const x = cx + (r() - .5) * M * 1.2, y = Math.max(lv + 10, cy + M * (.2 + r() * .7)); bub += `<circle class="${i % 2 ? 'ob-up' : 'ob-up2'}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.2 + r() * 2.4).toFixed(1)}" fill="#fff" opacity=".6"/>`; }
    s += `<defs><clipPath id="c${id}"><circle cx="${cx}" cy="${cy}" r="${M - 1.5}"/></clipPath>
      <linearGradient id="w${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FE0D0"/><stop offset="1" stop-color="#2E9C8F"/></linearGradient>
      <radialGradient id="s${id}"><stop offset="0" stop-color="#1F3430" stop-opacity=".18"/><stop offset="1" stop-color="#1F3430" stop-opacity="0"/></radialGradient>
      <radialGradient id="gl${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#CFE9E2" stop-opacity=".35"/></radialGradient>
      <filter id="g${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${(M * .025).toFixed(1)}"/></filter></defs>
      ${deco ? `<ellipse cx="${cx}" cy="${cy + M * 1.12}" rx="${M * .8}" ry="${M * .12}" fill="url(#s${id})"/>` : ''}
      <circle cx="${cx}" cy="${cy}" r="${M}" fill="url(#gl${id})"/>
      <g clip-path="url(#c${id})">
        <g class="ob-wv2" style="--wl:${L}px"><path d="${wave2}V${cy + M + 4}H${cx - M - 2 * L}z" fill="#7FD8C8" opacity=".45" transform="translate(${L / 2} -${(amp * .8).toFixed(1)})"/></g>
        <g class="ob-wv" style="--wl:${L}px"><path d="${wave}V${cy + M + 4}H${cx - M - 2 * L}z" fill="url(#w${id})" opacity=".9"/></g>
        ${deco ? bub : ''}
      </g>
      <circle cx="${cx}" cy="${cy}" r="${M}" fill="none" stroke="rgba(31,52,48,.22)" stroke-width="1.5"/>
      <g filter="url(#g${id})"><path d="M${cx - M * .7} ${cy - M * .25}A${M * .75} ${M * .75} 0 0 1 ${cx - M * .25} ${cy - M * .7}" fill="none" stroke="#fff" stroke-width="${(M * .06).toFixed(1)}" stroke-linecap="round"/><circle cx="${cx + M * .55}" cy="${cy - M * .5}" r="${(M * .04).toFixed(1)}" fill="#fff"/></g>`;
  } else if (k === 'ember') {
    // 불씨: 공부할수록 커지는 불덩이 + 위로 오르는 불티
    const r = _rng(31); let sp = '';
    const ns = deco ? 6 + Math.round(g * 14) : 0;
    for (let i = 0; i < ns; i++) { const x = cx + (r() - .5) * R * 1.4, y = cy - R * (.4 + r() * 1.1), rr = .8 + r() * 1.8; sp += `<circle class="ob-up${i % 3 ? '' : '2'}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${r() > .5 ? '#FFD38A' : '#FF9A5A'}" opacity="${(.5 + r() * .5).toFixed(2)}"/>`; }
    s += `<defs><radialGradient id="a${id}" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#FFF4D2"/><stop offset=".3" stop-color="#FFC266"/><stop offset=".62" stop-color="#F2633A"/><stop offset=".85" stop-color="#9C2B1F" stop-opacity=".7"/><stop offset="1" stop-color="#9C2B1F" stop-opacity="0"/></radialGradient>
      <radialGradient id="h${id}"><stop offset="0" stop-color="#FF8A4A" stop-opacity=".35"/><stop offset="1" stop-color="#FF8A4A" stop-opacity="0"/></radialGradient>
      <filter id="d${id}" x="-40%" y="-40%" width="180%" height="180%"><feTurbulence type="fractalNoise" baseFrequency="${(2.2 / RM).toFixed(4)}" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="${(R * .35).toFixed(1)}" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="${(R * .07).toFixed(1)}"/></filter></defs>
      <circle class="ob-pu" cx="${cx}" cy="${cy}" r="${(R * 2.2).toFixed(1)}" fill="url(#h${id})"/>
      ${deco ? _ring(cx, cy, RM * 1.06, 'rgba(255,154,90,.22)') : ''}
      <g class="ob-fk" style="transform-origin:${cx}px ${cy}px"><g filter="url(#d${id})"><circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#a${id})"/><ellipse cx="${cx}" cy="${cy - R * .35}" rx="${R * .45}" ry="${R * .6}" fill="#FFB259" opacity=".55"/></g></g>
      ${sp}`;
  } else if (k === 'galaxy') {
    const R0 = R; { const R = R0 * 1.3;
    // 은하: 공부할수록 커지고 별이 많아지는 나선 은하
    const r = _rng(41); let st = '', dust = '';
    const n = Math.round(70 + 230 * g), cs = ['#FFFFFF', '#E3D6FF', '#FFD9EE', '#CFE3FF'];
    for (let i = 0; i < n; i++) { const arm = i % 2, t = r(), th = arm * Math.PI + t * 3.6, rr = R * (.08 + t * .95), j = R * .1 * (r() - .5) * (1 + t);
      const x = rr * Math.cos(th) + j, y = rr * Math.sin(th) + j * (r() - .5) * 2; st += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.4 + r() * 1.3 * (1 - t * .5)).toFixed(2)}" fill="${cs[(r() * 4) | 0]}" opacity="${(.4 + r() * .6).toFixed(2)}"/>`; }
    for (let a = 0; a < 2; a++) { let d = ''; for (let t = 0; t <= 1.0001; t += .05) { const th = a * Math.PI + t * 3.6, rr = R * (.08 + t * .95); d += `${t ? 'L' : 'M'}${(rr * Math.cos(th)).toFixed(1)} ${(rr * Math.sin(th)).toFixed(1)}`; } dust += `<path d="${d}" fill="none" stroke="#9B7BEA" stroke-width="${(R * .22).toFixed(1)}" stroke-linecap="round" opacity=".28"/>`; }
    s += `<defs><radialGradient id="a${id}"><stop offset="0" stop-color="#FFF6E8"/><stop offset=".25" stop-color="#F6D8FF" stop-opacity=".8"/><stop offset="1" stop-color="#B08CFF" stop-opacity="0"/></radialGradient>
      <filter id="f${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${(R * .12).toFixed(1)}"/></filter></defs>
      <g class="ob-tw">${_stars(w, h, mode === 'room' ? 90 : 50, 51, '#EDE6FF', .8)}</g>
      ${deco ? _ring(cx, cy, RM * 1.06, 'rgba(201,182,255,.2)') : ''}
      <g transform="translate(${cx} ${cy}) rotate(-24) scale(1 .62)"><g class="ob-gx" style="transform-origin:0px 0px"><g filter="url(#f${id})">${dust}</g>${st}</g>
      <circle r="${R * .55}" fill="url(#a${id})"/></g>`; }
  } else if (k === 'orbit') {
    const P = R * .62, ex = RM * 1.25, ey = RM * .36, rot = -16, n = Math.min(12, opt.done || 0);
    let back = '', front = '';
    for (let i = 0; i < n; i++) {
      const t = (i / Math.max(n, 1)) * 6.283 + .5, x = ex * Math.cos(t), y = ey * Math.sin(t), sz = 3 + (i % 3);
      const dot = (c) => `<g class="sat ${c}" data-t="${t.toFixed(3)}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${sz * 2.6}" fill="#FFE3A3" opacity=".18"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${sz}" fill="#FFE9B8"/></g>`;
      back += dot('bk' + (Math.sin(t) < 0 ? '' : ' off')); front += dot('fr' + (Math.sin(t) < 0 ? ' off' : ''));
    }
    s += `<defs><radialGradient id="a${id}" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#DDE8FF"/><stop offset=".35" stop-color="#7C9BEE"/><stop offset=".7" stop-color="#2E3F96"/><stop offset="1" stop-color="#121838"/></radialGradient>
      <radialGradient id="h${id}"><stop offset=".55" stop-color="#8FB4FF" stop-opacity=".35"/><stop offset="1" stop-color="#8FB4FF" stop-opacity="0"/></radialGradient></defs>
      <g class="ob-tw">${_stars(w, h, mode === 'room' ? 110 : 60, 21, '#E8ECF5', .9)}</g>
      <g class="orbsys" data-ex="${ex}" data-ey="${ey}" transform="translate(${cx} ${cy}) rotate(${rot})">
        <ellipse rx="${ex * 1.22}" ry="${ey * 1.22}" fill="none" stroke="rgba(232,236,245,.08)"/>
        <path d="M${-ex} 0A${ex} ${ey} 0 0 1 ${ex} 0" fill="none" stroke="rgba(232,236,245,.22)"/>${back}
        <circle class="ob-pu" r="${P * 1.45}" fill="url(#h${id})"/><circle r="${P}" fill="url(#a${id})"/>
        <path d="M${ex} 0A${ex} ${ey} 0 0 1 ${-ex} 0" fill="none" stroke="rgba(232,236,245,.32)"/>${front}
      </g>`;
  }
  if (deco && mode === 'room') {
    s += `<text x="${cx}" y="${opt.kickY || 92}" text-anchor="middle" font-family="Pretendard,sans-serif" font-size="10" font-weight="600" letter-spacing="2.6" fill="${o.sub}">${o.kick}</text>`;
    if (opt.cap !== false) s += `<text x="${cx}" y="${(opt.capY || cy + RM * 1.06 + 26).toFixed(1)}" text-anchor="middle" font-family="Pretendard,sans-serif" font-size="12.5" font-weight="600" fill="${o.sub}">${o.cap(g, opt)}</text>`;
  }
  s += _grain(id, w, h, o.dark ? .06 : .09, o.dark);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice">${s}</svg>`;
}

// 오브 테마마다 다른 색 (스터디룸 타이머·홈 시간 카드). app.css의 .of 공통 규칙과 같이 씀
function orbCss() {
  return ORBS.map(o => {
    const a = `.rt-${o.k}`, d = o.dark;
    return `${a} .room,${a} .room.tgr{background:${o.bg};color:${o.ink}}
${a} .banner{background-image:url(img/${o.k}_wide.jpg)}
${a} .room .head .tt{color:${o.ink}!important}
${a} .timer,${a} .timer .t,${a} .dual b{color:${o.ink}}
${a} .dual>div+div{border-left-color:${d ? "rgba(255,255,255,.16)" : "rgba(0,0,0,.1)"}}
${a} .timer .sub,${a} .dual small{color:${o.sub}}
${a} .pp{background:${o.btn};color:${o.btx}}
${a} .chipsd span{background:${d ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.05)'};color:${o.sub}}
${a} .chipsd span.on{background:${o.btn};color:${o.btx};box-shadow:none}
${a} .tms{background:${d ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.05)'}}${a} .tms span{color:${o.sub}}${a} .tms span.on{background:${o.btn};color:${o.btx}}${a} .pmc{color:${o.sub}}
${a} .lkln{border-top-color:${d ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.1)'}}
${a} .lkapps span{background:${d ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.05)'}}
${a} .room .av{background:${d ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.12)'}}
${a}{--hg:${o.bg};--hs:${d ? 'rgba(0,0,0,.45)' : 'rgba(27,26,25,.22)'};--glow:transparent;--ring:${o.acc};--track:${d ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.08)'};--live:${o.acc};--live2:${o.acc}33;--ctab:${d ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.78)'};--ctat:${o.ink};--acc:${o.btn};--acct:${o.btx};--sub:${o.sub};--sep:${d ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.1)'};--ddb:${d ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.06)'}}
#app${a} .hero{background:${o.bg};color:${o.ink}}
${a} .hero .g b,${a} .foot b,${a} .dd,${a} .ring .rc{color:${o.ink}}`;
  }).join('\n');
}

// 궤도 오브: 공부 중에 위성이 궤도를 따라 돎 (뒤/앞 겹침 처리). 30fps, 앱이 안 보이면 멈춤
let _orbRaf = 0, _orbLast = 0;
function orbitTick(ts) {
  _orbRaf = 0;
  const sys = document.querySelector('.room.run .art .orbsys');
  if (!sys || document.hidden) return;
  if (ts - _orbLast > 33) {
    _orbLast = ts;
    const ex = +sys.dataset.ex, ey = +sys.dataset.ey, a = (Date.now() % 90000) / 90000 * 6.2832;
    sys.querySelectorAll('.sat').forEach(el => {
      const t = +el.dataset.t + a, x = ex * Math.cos(t), y = ey * Math.sin(t), behind = Math.sin(t) < 0;
      el.setAttribute('transform', `translate(${(x - ex * Math.cos(+el.dataset.t)).toFixed(2)} ${(y - ey * Math.sin(+el.dataset.t)).toFixed(2)})`);
      el.classList.toggle('off', el.classList.contains('bk') ? !behind : behind);
    });
  }
  _orbRaf = requestAnimationFrame(orbitTick);
}
function orbAnim() { // 그린 뒤 호출: 끊김 없이 이어지도록 위상 맞춤 + 궤도 시작
  const art = document.querySelector('.room .art'); if (art) art.style.setProperty('--ph', String(Date.now() % 120000));
  if (!_orbRaf) _orbRaf = requestAnimationFrame(orbitTick);
}
document.addEventListener('visibilitychange', () => { document.documentElement.classList.toggle('hid', document.hidden); if (!document.hidden) orbAnim(); });
