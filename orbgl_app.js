'use strict';
/* 집중 오브 v2 (v0.2.10): 스터디룸 오브를 WebGL 셰이더로 그림. WebGL이 안 되는 기기는 예전 SVG 그대로
   - 공부(또는 휴식) 중에만 30fps로 움직이고, 멈춰 있거나 앱이 안 보이면 멈춤
   - 뽀모도로: 집중하는 동안 0 → 1로 차오르고, 쉬는 동안 1 → 0으로 천천히 비워짐 (스톱워치는 오늘 목표 대비) */
let _opv = null; // 미리보기 바 값(0~100). null = 실제 공부량
orbG = function () {
  if (_opv != null) return _opv / 100;
  const r = D.running, now = Date.now(), c = pcfg();
  if (r && r.pomo) { const tot = r.pomo.end - r.start; return tot > 0 ? Math.max(0, Math.min(1, (now - r.start) / tot)) : 0; }
  if (!r && D.pbrk) { const dur = (D.pbrk.long ? c.l : c.b) * 60000; return Math.max(0, Math.min(1, (D.pbrk.end - now) / dur)); }
  if (!r && isPomo()) return 0;
  const tk = todayKey(), gm = goalMin(tk) || 180; return Math.min(1, studiedSec(tk) / (gm * 60));
};
const pomoOn = () => !!((D.running && D.running.pomo) || (!D.running && D.pbrk) || isPomo());
const oglDpr = () => Math.min(window.devicePixelRatio || 1, 2);
let _oglCv = null, _oglRaf = 0, _oglLast = 0, _oglOff = 0;
const _drawOrbSvg = drawOrbRoom;
drawOrbRoom = function () {
  const k = curTheme().k, art = screen.querySelector('.room .art'); if (!art || !isOrb(k)) return;
  if (_oglOff || !OGL[k]) return _drawOrbSvg();
  const w = art.clientWidth, h = art.clientHeight; if (!w || !h) return;
  const tm = screen.querySelector('.room .timer'), tmd = tm && tm.querySelector('.tmd'), top = 64;
  const bot = tm ? tm.offsetTop - 12 + (tmd ? tmd.getBoundingClientRect().bottom - tm.getBoundingClientRect().top - 2 : 0) : h * .62; // 뽀모도로 토글 줄이 생겨도 오브 위치는 그대로
  const rmax = Math.max(60, Math.min(w * .38, (bot - top) / 2 - 44)), cy = (top + bot) / 2 - 10;
  const O = OGL[k], dpr = oglDpr();
  const c0 = _oglCv;
  if (c0 && c0.parentNode === art && c0._k === k && c0.width === Math.round(w * dpr) && c0.height === Math.round(h * dpr)) { // 같은 화면이면 값만 갱신
    c0._p.g = orbG(); c0._p.n = Math.min(12, doneToday()); oglCap(c0); oglPrevBar(art); _orbAt = Date.now();
    if (!_oglRaf) oglFrame(performance.now(), true); return;
  }
  if (!_oglCv || _oglCv._dead) { _oglCv = document.createElement('canvas'); _oglCv.className = 'ogl'; }
  const cv = _oglCv;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  cv.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px`;
  let o = null; try { o = orbGL(cv, k); } catch (e) { o = null; }
  if (!o) { _oglOff = 1; _oglCv = null; return _drawOrbSvg(); } // 셰이더가 안 되면 이후로는 SVG
  art.innerHTML = `<div class="okick"></div><div class="ocap"></div><svg class="oarc" style="position:absolute;left:0;top:0;width:${w}px;height:${h}px;overflow:visible;pointer-events:none"></svg>`;
  art.insertBefore(cv, art.firstChild);
  cv._o = o; cv._k = k;
  cv._p = { g: orbG(), cx: w / 2 * dpr, cy: cy * dpr, rm: rmax * dpr, fix: O.grow === 0, dpr, n: Math.min(12, doneToday()) };
  cv._arc = { cx: w / 2, cy, r: rmax * 1.1, dark: !!O.dark };
  const kk = art.querySelector('.okick'), cc = art.querySelector('.ocap');
  kk.textContent = O.kick; kk.style.cssText = `position:absolute;left:0;right:0;top:${Math.max(112, cy - rmax * 1.08 - 30)}px;text-align:center;font-size:10px;font-weight:600;letter-spacing:2.6px;color:${O.sub};pointer-events:none`;
  cc.style.cssText = `position:absolute;left:0;right:0;top:${cy + rmax + 30}px;text-align:center;font-size:12.5px;font-weight:600;color:${O.sub};pointer-events:none`;
  oglCap(cv);
  oglPrevBar(art);
  _orbAt = Date.now();
  if (_oglRaf) { cancelAnimationFrame(_oglRaf); _oglRaf = 0; }
  oglFrame(performance.now(), true);
};
function oglCap(cv) {
  const cc = cv.parentNode && cv.parentNode.querySelector('.ocap'); if (!cc) return;
  const O = OGL[cv._k], g = cv._p.g;
  cc.textContent = !D.running && D.pbrk ? '쉬는 동안 천천히 비워져요' : D.running && D.running.pomo ? `이번 집중 ${Math.round(g * 100)}% 채웠어요` : O.cap(g, { done: cv._p.n });
}
const oglMoving = () => !!(D.running || D.pbrk) && !document.hidden;
function oglFrame(ts, force) {
  _oglRaf = 0;
  const cv = _oglCv; if (!cv || !cv._o || !cv.isConnected) return;
  if (force || ts - _oglLast > 32) {
    _oglLast = ts;
    const P = cv._p, now = Date.now();
    if (!P.at || now - P.at > 1000) { P.at = now; const g = orbG(); if (Math.abs(g - P.g) > 1e-4) { P.g = g; oglCap(cv); } }
    const t = (now % 3600000) / 1000;
    cv._o.draw(t, P.g, P.cx, P.cy, P.fix ? P.rm * .92 / (.68 + .32 * P.g) : P.rm, P.dpr, P.n);
    oglArc(cv, P.g);
  }
  if (oglMoving()) _oglRaf = requestAnimationFrame(oglFrame);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && _oglCv && _oglCv.isConnected && !_oglRaf) oglFrame(performance.now(), true); });
// 뽀모도로일 때만: 오브 둘레의 아주 얇은 진행 링 (집중 = 시계방향으로 차오름, 휴식 = 줄어듦)
function oglArc(cv, g) {
  const sv = cv.parentNode && cv.parentNode.querySelector('.oarc'), A = cv._arc; if (!sv || !A) return;
  if (!pomoOn()) { if (sv.innerHTML) sv.innerHTML = ''; return; }
  const { cx, cy, r } = A, L = 2 * Math.PI * r, a = -Math.PI / 2 + g * 2 * Math.PI;
  const tr = A.dark ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.07)', fg = A.dark ? 'rgba(255,255,255,.75)' : 'rgba(27,26,25,.55)';
  const key = g.toFixed(4); if (sv._g === key) return; sv._g = key;
  sv.innerHTML = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${tr}" stroke-width="1.2"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${fg}" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="${(L * g).toFixed(2)} ${L.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>` +
    (g > .002 ? `<circle cx="${(cx + r * Math.cos(a)).toFixed(2)}" cy="${(cy + r * Math.sin(a)).toFixed(2)}" r="2.6" fill="${fg}"/><circle cx="${(cx + r * Math.cos(a)).toFixed(2)}" cy="${(cy + r * Math.sin(a)).toFixed(2)}" r="7" fill="${fg}" opacity=".18"/>` : '');
}
// 홈 카드의 작은 오브: 같은 셰이더로 한 장 찍어서 이미지로 (g가 2% 이상 바뀔 때만 다시 찍음)
let _oglSnap = null; const _snapC = {};
const _orbSvgOld = orbSvg;
orbSvg = function (k, w, h, g, opt) {
  opt = opt || {};
  if (opt.mode !== 'hero' || _oglOff || !OGL[k]) return _orbSvgOld(k, w, h, g, opt);
  const gq = Math.round(Math.max(0, Math.min(1, g || 0)) * 50) / 50, key = [k, Math.round(w), Math.round(h), gq, Math.round(opt.cx), Math.round(opt.cy), Math.round(opt.r)].join('|');
  if (!_snapC[key]) {
    try {
      if (!_oglSnap || _oglSnap._dead) { _oglSnap = document.createElement('canvas'); _oglSnap._keep = 1; }
      const dpr = oglDpr(), cv = _oglSnap; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      const o = orbGL(cv, k); if (!o) throw 0;
      const O = OGL[k], R = opt.r * .8 * dpr;
      o.draw(20, gq, opt.cx * dpr, opt.cy * dpr, O.grow === 0 ? R / (.68 + .32 * gq) : R, dpr, Math.min(12, doneToday()));
      for (const x in _snapC) if (x.split('|')[0] === k) delete _snapC[x];
      _snapC[key] = cv.toDataURL('image/jpeg', .9);
    } catch (e) { return _orbSvgOld(k, w, h, g, opt); }
  }
  return `<img src="${_snapC[key]}" alt="" style="width:100%;height:100%;display:block">`;
};

// 테스트용 미리보기 바: 0~100%를 1% 단위로 끌어서 오브가 단계마다 어떻게 보이는지 확인 (실제를 누르면 공부량으로 돌아감)
function oglPrevBar(art) {
  const room = art.parentNode; if (!room || room.classList.contains('tgr')) return;
  let b = room.querySelector('.opv');
  const dark = !!(OGL[curTheme().k] || {}).dark;
  if (!b) {
    room.insertAdjacentHTML('beforeend', `<div class="opv${dark ? ' dk' : ''}"><span>미리보기</span><input type="range" min="0" max="100" step="1"><b></b><em class="tap">실제</em></div>`);
    b = room.querySelector('.opv');
    const inp = b.querySelector('input');
    inp.addEventListener('input', () => { _opv = +inp.value; oglPrevSet(); });
    b.querySelector('em').addEventListener('click', e => { e.stopPropagation(); _opv = null; oglPrevSet(); });
    ['touchstart', 'touchmove', 'pointerdown', 'click'].forEach(ev => b.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
  }
  b.classList.toggle('dk', dark);
  const g = orbG(), v = Math.round(g * 100);
  b.querySelector('input').value = v; b.querySelector('b').textContent = v + '%';
  b.classList.toggle('on', _opv != null);
}
function oglPrevSet() {
  const cv = _oglCv; if (!cv || !cv._o || !cv.isConnected) return;
  cv._p.g = orbG(); cv._p.at = Date.now(); oglCap(cv);
  const b = cv.parentNode.parentNode.querySelector('.opv'); if (b) { const v = Math.round(cv._p.g * 100); b.querySelector('b').textContent = v + '%'; if (_opv == null) b.querySelector('input').value = v; b.classList.toggle('on', _opv != null); }
  oglFrame(performance.now(), true);
}
