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
  cv._o = o; if (cv._k !== k) cv._ph = null; cv._k = k;
  cv._p = { live: true, g: orbG(), cx: w / 2 * dpr, cy: cy * dpr, rm: rmax * dpr, fix: O.grow === 0, dpr, n: Math.min(12, doneToday()) };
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
/* v0.2.20 실시간 오브 (10종 모두): 스프링 물리(uSl 기울기·uM 출렁임)를 오브마다 다르게 씀 — 물/바다/호수는 수면이, 빛·잉크·용암은 안쪽 흐름이, 비눗방울은 막이 흔들림. 오브는 살짝 떠서 오르내림.
    방에 있는 동안은 공부 중이 아니어도 늘 60fps로 살아 움직임 (느린 기기는 30fps로 자동 전환)
   - 채움 값(g)은 0.25초마다 다시 계산해서 부드럽게 따라감 → 계단 없이 자연스럽게 차오름
   - 유리구슬(live): 물이 스프링 물리로 계속 찰랑임. 폰을 기울이면 수면이 수평을 유지하며 출렁이고,
     흔들면 물이 쏠림. (물방울 연출은 사용자 요청으로 뺌) */
const oglMoving = () => !document.hidden;
const oglNow = () => window.__T != null ? window.__T : (Date.now() % 3600000) / 1000;
let _oglCapMs = 15, _oglEma = 16, _oglSlowN = 0;
const _mot = { s: 0, ax: 0, on: 0 };
if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission !== 'function') {
  window.addEventListener('devicemotion', e => {
    const a = e.accelerationIncludingGravity; if (!a || a.x == null || a.y == null) return;
    const st = Math.max(-.42, Math.min(.42, a.x / Math.max(5, Math.abs(a.y) + Math.abs(a.z || 0) * .3)));
    _mot.s += (st - _mot.s) * .25; _mot.on = 1;
    const l = e.acceleration; if (l && l.x != null) _mot.ax = l.x;
  });
}
function oglPh() { return { s: 0, sv: 0, m: 0, mv: 0, D: new Float32Array(16), drops: [], nk: 1.5, nd: 2.5, gT: null, g: null, gAt: 0 }; }
// 물리 한 걸음 (dt초). tilt: 폰 기울기, drip: 공부 중이면 물방울
function oglStep(ph, dt, t, live, drip, lv) {
  const W1 = 4.2, Z1 = .07, W2 = 7, Z2 = .09, h = 1 / 120;
  const tgt = live ? _mot.s : 0;
  if (live) {
    ph.nk -= dt; if (ph.nk <= 0) { ph.nk = 1.2 + Math.random() * 2.2; ph.sv += (Math.random() - .5) * .16; ph.mv += (Math.random() - .5) * .10; }
    const ax = _mot.ax; if (Math.abs(ax) > .3) ph.sv += Math.max(-3, Math.min(3, ax)) * .05 * dt * 6;
  }
  for (let x = dt; x > 1e-6; x -= h) {
    const e = Math.min(h, x);
    ph.sv += (-W1 * W1 * (ph.s - tgt) - 2 * Z1 * W1 * ph.sv) * e; ph.s += ph.sv * e;
    ph.mv += (-W2 * W2 * ph.m - 2 * Z2 * W2 * ph.mv) * e; ph.m += ph.mv * e;
  }
  ph.s = Math.max(-.6, Math.min(.6, ph.s)); ph.m = Math.max(-.12, Math.min(.12, ph.m));
  ph.drops = ph.drops.filter(d => t - d.t0 < d.f + 3.2 && t >= d.t0 - .01);
  ph.D.fill(0);
  ph.drops.slice(-4).forEach((d, i) => {
    const a = t - d.t0;
    if (!d.hit && a >= d.f) { d.hit = 1; ph.mv += .22 * d.w; ph.sv += d.x * .35 * d.w; }
    ph.D.set([d.x, a, d.f, d.w], i * 4);
  });
}
// 물방울: 유리 안쪽 꼭대기(top)에서 수면(lv)까지 떨어짐. y0를 주면 그 높이에서 출발한 것처럼 시간을 당김
function oglDrop(ph, t, x, y0, w) {
  const lv = 1 - 2 * Math.max(ph.g || 0, .06), top = -Math.sqrt(Math.max(0, 1 - x * x)) * .86;
  const L = Math.max(.05, lv - top), f = Math.sqrt(2 * L / 5.5);
  const k0 = y0 != null ? Math.sqrt(Math.max(0, Math.min(1, (y0 - top) / L))) : 0;
  ph.drops.push({ x, t0: t - k0 * f, f, w: w || 1 });
}
// 채움 값 부드럽게: 목표는 0.25초마다, 표시값은 지수적으로 따라감 (크게 바뀌면 물이 출렁)
function oglEase(ph, dt, P) {
  const now = Date.now();
  if (ph.gT == null || now - ph.gAt > 250) { ph.gAt = now; ph.gT = orbG(); }
  if (ph.g == null) ph.g = ph.gT;
  const d = ph.gT - ph.g; if (Math.abs(d) < 1e-6) return;
  const k = 1 - Math.exp(-dt / .9); ph.g += d * k;
  if (Math.abs(d) > .01) { ph.mv += d * k * 2.2; ph.sv += d * k * (Math.random() - .5) * 1.5; }
}
function oglFrame(ts, force) {
  _oglRaf = 0;
  const cv = _oglCv; if (!cv || !cv._o || !cv.isConnected) return;
  const el = ts - _oglLast;
  if (force || el >= _oglCapMs) {
    if (!force && el < 200) { _oglEma = _oglEma * .94 + el * .06; if (_oglCapMs < 20 && _oglEma > 24 && ++_oglSlowN > 90) _oglCapMs = 32; }
    const dt = force || el > 200 ? 1 / 60 : el / 1000;
    _oglLast = ts;
    const P = cv._p, ph = cv._ph || (cv._ph = oglPh()), t = oglNow();
    oglEase(ph, dt, P); P.g = ph.g;
    const pc = Math.round(P.g * 100); if (pc !== P.pc) { P.pc = pc; oglCap(cv); }
    oglStep(ph, dt, t, P.live, !!D.running && P.live, 1 - 2 * Math.max(P.g, .06));
    const bob = (Math.sin(t * 2 * Math.PI / 7.3) * 2.2 + Math.sin(t * 2 * Math.PI / 3.1 + 1) * .6) * P.dpr; // 살짝 떠 있는 듯 천천히 오르내림
    cv._o.draw(t, P.g, P.cx, P.cy + bob, P.fix ? P.rm * .92 / (.68 + .32 * P.g) : P.rm, P.dpr, P.n, ph);
    oglArc(cv, P.g);
  }
  if (oglMoving() && !window.__CAP) _oglRaf = requestAnimationFrame(oglFrame);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && _oglCv && _oglCv.isConnected && !_oglRaf) oglFrame(performance.now(), true); if (!document.hidden) hoglKick(); });
// 오브를 톡 치면: 유리구슬은 그 자리에서 물방울이 떨어지고, 다른 오브는 살짝 빛이 출렁
function oglTap(e) {
  const cv = _oglCv; if (!cv || !cv._p || !cv._p.live) return;
  const r = cv.getBoundingClientRect(), P = cv._p, dpr = P.dpr;
  const R = (P.fix ? P.rm * .92 / (.68 + .32 * P.g) : P.rm) * (.68 + .32 * P.g);
  const x = ((e.clientX - r.left) * dpr - P.cx) / R, y = ((e.clientY - r.top) * dpr - P.cy) / R;
  if (x * x + y * y > 1.1) return;
  const ph = cv._ph || (cv._ph = oglPh()), lv = 1 - 2 * Math.max(P.g, .06), t = oglNow();
  const xx = Math.max(-.8, Math.min(.8, x));
  if (y < lv - .08) oglDrop(ph, t, xx, y, 1);
  else { ph.drops.push({ x: xx, t0: t - .001, f: 0, w: .8, hit: 0 }); ph.sv += xx * .25; }
}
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
// 홈 카드의 작은 오브 (v0.2.20): 사진 한 장이 아니라 살아 있는 캔버스 하나를 계속 붙였다 뗐다 하며 30fps로 그림
let _hoCv = null, _hoRaf = 0, _hoLast = 0, _hoOpt = null;
const _orbSvgOld = orbSvg;
orbSvg = function (k, w, h, g, opt) {
  opt = opt || {};
  if (opt.mode !== 'hero' || _oglOff || !OGL[k]) return _orbSvgOld(k, w, h, g, opt);
  _hoOpt = { k, w, h, opt, fb: _orbSvgOld(k, w, h, g, opt) };
  queueMicrotask(hoglMount);
  return `<div class="hoglph" style="width:100%;height:100%"></div>`;
};
function hoglMount() {
  const ph0 = document.querySelector('.hoglph'), O = _hoOpt; if (!ph0 || !O) return;
  try {
    if (!_hoCv || _hoCv._dead) { _hoCv = document.createElement('canvas'); _hoCv.className = 'hogl'; }
    const cv = _hoCv, dpr = oglDpr(), W = Math.round(O.w * dpr), H = Math.round(O.h * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    cv.style.cssText = 'width:100%;height:100%;display:block';
    const o = orbGL(cv, O.k); if (!o) throw 0;
    if (cv._k !== O.k) { cv._ph = null; cv._k = O.k; }
    const OO = OGL[O.k], R = O.opt.r * .8 * dpr;
    cv._o = o; cv._p = { live: true, cx: O.opt.cx * dpr, cy: O.opt.cy * dpr, rm: R, fix: OO.grow === 0, dpr, n: Math.min(12, doneToday()) };
    ph0.replaceWith(cv);
  } catch (e) { ph0.outerHTML = O.fb; return; }
  hoglKick();
}
function hoglKick() { if (!_hoRaf && _hoCv && _hoCv.isConnected) _hoRaf = requestAnimationFrame(hoglFrame); }
function hoglFrame(ts) {
  _hoRaf = 0;
  const cv = _hoCv; if (!cv || !cv._o || !cv.isConnected || document.hidden) return;
  const el = ts - _hoLast;
  if (el >= 31) {
    const dt = el > 200 ? 1 / 30 : el / 1000; _hoLast = ts;
    const P = cv._p, ph = cv._ph || (cv._ph = oglPh()), t = oglNow();
    oglEase(ph, dt, P); P.g = ph.g;
    oglStep(ph, dt, t, P.live, false, 1 - 2 * Math.max(P.g, .06));
    cv._o.draw(t, P.g, P.cx, P.cy, P.fix ? P.rm / (.68 + .32 * P.g) : P.rm, P.dpr, P.n, ph);
  }
  if (!window.__CAP) _hoRaf = requestAnimationFrame(hoglFrame);
}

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
