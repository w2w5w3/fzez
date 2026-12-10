/* ==========================================================================
   fx.js —— 战斗表现层：突进撞击、震屏、伤害圈、回血、效果弹窗、横幅
   ========================================================================== */
let speed = 1;
function setSpeed(v) { speed = v; }
function getSpeed() { return speed; }
const T = (ms) => ms / speed;

/* 元素中心（舞台坐标） */
function centerOf(node) {
  const r = node.getBoundingClientRect();
  const s = Stage.toStage(r.left + r.width / 2, r.top + r.height / 2);
  return s;
}

/* ---------- 伤害 / 回血数字圈 ---------- */
function floatNumber(x, y, text, kind = 'dmg') {
  const n = el('div', `float-num ${kind}`);
  n.textContent = text;
  n.style.left = x + 'px';
  n.style.top = y + 'px';
  $('#stage').appendChild(n);
  SFX[kind === 'heal' ? 'heal' : kind === 'shield' ? 'shield' : 'hit']?.();
  setTimeout(() => n.remove(), T(1200));
  return n;
}

function floatOn(node, text, kind = 'dmg') {
  const c = centerOf(node);
  return floatNumber(c.x, c.y, text, kind);
}

/* ---------- 效果来源弹窗（左上） ---------- */
function popup(source, detail) {
  const anchor = $('#fx-popup-anchor');
  const p = el('div', 'fx-popup',
    `<b>${source}效果</b><span class="fx-sub">${detail}</span>`);
  anchor.appendChild(p);
  while (anchor.children.length > 3) anchor.firstChild.remove();
  setTimeout(() => {
    p.classList.add('out');
    setTimeout(() => p.remove(), T(320));
  }, T(1500));
}

/* ---------- 卡牌高亮闪烁 ---------- */
function flash(node) {
  if (!node) return;
  node.classList.remove('flash');
  void node.offsetWidth;
  node.classList.add('flash');
}

/* ---------- 攻击动画（伪 3D：蓄力后退 → 跃出平面 → 牌头对准 → 撞击 → 归位） ---------- */
async function attackAnim(aEl, tEl) {
  const a = centerOf(aEl);
  const t = centerOf(tEl);
  const dx = t.x - a.x;
  const dy = t.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  // 卡牌「牌头」（上边）默认朝上 = -90°，转到指向受击卡
  const headDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;

  aEl.classList.add('lunge');

  // ① 蓄力：向后收一点、向后仰、沉进平面里
  aEl.style.transform =
    `translate(${-ux * 16}px, ${-uy * 16 + 10}px) translateZ(-90px) rotateX(18deg) scale(.93)`;
  await wait(T(230));

  // ② 从平面里跃起，牌头旋转对准目标，扑向受击卡
  aEl.style.transform =
    `translate(${dx * 0.62}px, ${dy * 0.62}px) translateZ(160px) ` +
    `rotate(${headDeg}deg) scale(1.12)`;
  await wait(T(210));

  // ③ 撞击
  shake('md');
  SFX.hit();
  tEl.classList?.add('knock');
  tEl.style.transform = `translate(${-ux * 20}px,${-uy * 20}px) translateZ(-24px)`;
  await wait(T(110));

  // ④ 落回平面、归位
  aEl.style.transform = '';
  tEl.style.transform = '';
  await wait(T(250));
  aEl.classList.remove('lunge');
}

/* ---------- 受击 ---------- */
function hitAnim(tEl, res) {
  if (!tEl) return;
  flash(tEl);
  if (res.absorbed > 0 && res.dmg === 0) {
    floatOn(tEl, '格挡', 'shield');
  } else {
    floatNumber(centerOf(tEl).x, centerOf(tEl).y, '-' + res.dmg, 'dmg');
  }
}

function healAnim(tEl, n) {
  if (tEl) floatOn(tEl, '+' + n, 'heal');
}

function shieldAnim(tEl, n) {
  if (tEl) floatOn(tEl, '+' + n, 'shield');
}

/* ---------- 横幅 ---------- */
async function banner(text, ms = 1400) {
  const b = $('#bt-banner');
  b.querySelector('span').textContent = text;
  b.classList.remove('show');
  void b.offsetWidth;
  b.classList.add('show');
  SFX.round();
  await wait(T(ms));
}

async function roundToast(text) {
  const d = el('div', 'round-toast', text);
  $('#stage').appendChild(d);
  await wait(T(820));
  return d;
}

/* ---------- 手牌打出 ---------- */
async function playCardAnim(node) {
  node.classList.add('played');
  await wait(T(420));
}

/* 统一出口：battle.js 里用 FX.xxx 调，之前忘了定义这个对象会导致
   「场地/羁绊效果一触发就抛 ReferenceError，整场战斗静默中断」 */
const FX = {
  setSpeed, getSpeed, centerOf, floatNumber, floatOn, popup, flash,
  attackAnim, hitAnim, healAnim, shieldAnim, banner, roundToast, playCardAnim
};
