/* ==========================================================================
   util.js —— 舞台缩放、等待、随机、DOM 小工具
   ========================================================================== */

const W = 1920;
const H = 1080;

const Stage = {
  el: null,
  scale: 1,
  init() {
    this.el = document.getElementById('stage');
    this.fit();
    // 首屏视口可能在脚本执行后才定型（移动端地址栏 / 无头浏览器窗口），补几次重排
    requestAnimationFrame(() => this.fit());
    addEventListener('load', () => this.fit());
    [60, 200, 600, 1500].forEach((t) => setTimeout(() => this.fit(), t));
    addEventListener('resize', () => this.fit());
    // 手机旋转 / 地址栏收缩都会改变可视区，补两次延迟重排
    addEventListener('orientationchange', () => {
      this.fit();
      setTimeout(() => this.fit(), 260);
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => this.fit());
    }
    this.mobilePolish();
  },
  fit() {
    const vw = innerWidth;
    const vh = innerHeight;
    const s = Math.min(vw / W, vh / H);
    this.scale = s;
    this.el.style.transform = `translate(-50%,-50%) scale(${s})`;
    document.documentElement.style.setProperty('--sc', String(s));
    // 竖屏（手机）时显示「请横屏」提示
    const hint = document.getElementById('rotate-hint');
    if (hint) {
      const portrait = vh > vw * 1.05;
      const coarse = matchMedia('(pointer: coarse)').matches;
      hint.style.display = (portrait && (coarse || vw < 640)) ? 'flex' : 'none';
    }
  },
  /** 触屏上的杂项：禁双击缩放、禁双指缩放、禁长按菜单 */
  mobilePolish() {
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('touchstart', (e) => {
      if (e.touches.length > 1) e.preventDefault();
    }, { passive: false });
    let lastTap = 0;
    document.addEventListener('touchend', (e) => {
      const now = Date.now();
      if (now - lastTap <= 320) e.preventDefault();
      lastTap = now;
    }, { passive: false });
  },
  /** 屏幕坐标 -> 舞台坐标 */
  toStage(clientX, clientY) {
    const r = this.el.getBoundingClientRect();
    return { x: (clientX - r.left) / this.scale, y: (clientY - r.top) / this.scale };
  },
  /** 舞台坐标 -> 屏幕坐标 */
  toScreen(x, y) {
    const r = this.el.getBoundingClientRect();
    return { x: r.left + x * this.scale, y: r.top + y * this.scale };
  }
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function raf() {
  return new Promise((r) => requestAnimationFrame(() => r()));
}

/** 等待元素动画结束（带兜底超时） */
function animEnd(el, fallback = 900) {
  return new Promise((resolve) => {
    let done = false;
    const fin = () => { if (!done) { done = true; el.removeEventListener('animationend', fin); resolve(); } };
    el.addEventListener('animationend', fin);
    setTimeout(fin, fallback);
  });
}

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
}

const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = (() => { let i = 0; return (p = 'id') => `${p}${++i}`; })();

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 淡入淡出切换界面 */
async function switchScreen(fromId, toId) {
  const from = document.getElementById(fromId);
  const to = document.getElementById(toId);
  const layer = document.getElementById('transition');
  layer.classList.remove('fade-in', 'fade-out');
  layer.classList.add('fade-in');
  await wait(430);
  from?.classList.remove('is-active');
  to?.classList.add('is-active');
  layer.classList.remove('fade-in');
  layer.classList.add('fade-out');
  await wait(430);
  layer.classList.remove('fade-out');
}

function toast(text, ms = 1900) {
  const t = document.getElementById('toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(t._tid);
  t._tid = setTimeout(() => t.classList.remove('show'), ms);
}

/* ---- 屏幕震动 ---- */
function shake(size = 'sm') {
  const el = document.getElementById('stage');
  const cls = size === 'lg' ? 'shake-lg' : size === 'md' ? 'shake-md' : 'shake-sm';
  el.classList.remove('shake-sm', 'shake-md', 'shake-lg');
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 460);
}

/* ---- 数字滚动 ---- */
function countTo(node, from, to, ms = 420) {
  const t0 = performance.now();
  const step = (t) => {
    const k = clamp((t - t0) / ms, 0, 1);
    const e = 1 - Math.pow(1 - k, 3);
    node.textContent = String(Math.round(from + (to - from) * e));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---- 卡面：有图用图，无图用占位符 ---- */
const PH_GRADS = [
  'linear-gradient(150deg,#3a2f5e,#14121f 62%,#241a33)',
  'linear-gradient(150deg,#2f4a52,#0f1a1d 62%,#1b2e33)',
  'linear-gradient(150deg,#5e3a3a,#1f1212 62%,#331a1a)',
  'linear-gradient(150deg,#3a4a5e,#121821 62%,#1a2a33)',
  'linear-gradient(150deg,#4a3a5e,#181221 62%,#2a1a33)'
];
/* 剑图标：角色卡右下角的攻击力标识 */
const SWORD_SVG =
  '<svg class="sword" viewBox="0 0 24 24" aria-hidden="true">' +
  '<path d="M20.6 2.6 21.4 3.4 13 13.4 10.6 11z" fill="currentColor"/>' +
  '<path d="M9.2 9.6 14.4 14.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
  '<path d="M10.8 13.4 8.4 15.8" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>' +
  '<circle cx="7.4" cy="17" r="1.5" fill="currentColor"/>' +
  '</svg>';
function swordIcon() { return SWORD_SVG; }
function artCss(c, full = false) {
  const src = c ? (full ? c.img : (c.face || c.img)) : '';
  if (src) return `url('${src}')`;
  const key = String((c && c.name) || '?');
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 997;
  return PH_GRADS[h % PH_GRADS.length];
}
function artGlyph(c) {
  if (c && c.img) return '';
  const n = String((c && c.name) || '?').split('·')[0];
  return n.slice(0, 2);
}

