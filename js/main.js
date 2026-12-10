/* ==========================================================================
   main.js —— 启动流程：加载 → 主菜单 → 角色选择 → 对局
   ========================================================================== */
const App = {
  characters: [],
  cards: window.CARDS_DATA,
  screen: 'scr-loading'
};

window.App = App;

/* ---------------- 加载界面 ---------------- */
function spawnParticles() {
  const box = $('#load-particles');
  for (let i = 0; i < 42; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + '%';
    p.style.top = 60 + Math.random() * 45 + '%';
    p.style.animationDuration = 7 + Math.random() * 9 + 's';
    p.style.animationDelay = -Math.random() * 12 + 's';
    p.style.opacity = 0.25 + Math.random() * 0.65;
    p.style.transform = `scale(${0.5 + Math.random() * 1.6})`;
    box.appendChild(p);
  }
}

/* ---------------- 美术素材（美术/ 里放了图就自动替换，否则用程序绘制） ---------------- */
const ART_SLOTS = {
  loading: ['美术/加载界面.jpg', '美术/加载界面.png', '美术/加载界面.jpeg', '美术/加载界面.webp',
    '美术/loading.jpg', '美术/loading.png', '美术/加载.jpg', '美术/背景.jpg'],
  menu: ['美术/主菜单.jpg', '美术/主菜单.png', '美术/主菜单.jpeg', '美术/主菜单.webp',
    '美术/menu.jpg', '美术/menu.png', '美术/菜单.jpg'],
  table: ['美术/牌桌.jpg', '美术/牌桌.png', '美术/牌桌.jpeg', '美术/牌桌.webp',
    '美术/table.jpg', '美术/table.png', '美术/对局.jpg', '美术/战斗背景.jpg']
};

function tryImage(list) {
  return new Promise((res) => {
    let i = 0;
    const next = () => {
      if (i >= list.length) return res(null);
      const src = list[i++];
      const im = new Image();
      im.onload = () => res(src);
      im.onerror = next;
      im.src = src;
    };
    next();
  });
}

async function applyArtOverrides() {
  const [load, menu, table] = await Promise.all([
    tryImage(ART_SLOTS.loading), tryImage(ART_SLOTS.menu), tryImage(ART_SLOTS.table)
  ]);
  if (load) {
    const n = $('#load-art');
    n.style.backgroundImage =
      `radial-gradient(circle at 50% 50%,rgba(0,0,0,.15),rgba(0,0,0,.72)),url('${load}')`;
    n.style.backgroundSize = 'cover,cover';
    n.style.backgroundPosition = 'center,center';
    n.classList.add('is-custom');
  }
  if (menu) {
    const n = $('#menu-bg');
    n.style.backgroundImage =
      `radial-gradient(circle at 50% 45%,rgba(0,0,0,.25),rgba(0,0,0,.78)),url('${menu}')`;
    n.style.backgroundSize = 'cover,cover';
    n.style.backgroundPosition = 'center,center';
    n.classList.add('is-custom');
  }
  if (table) {
    // 对局背景：上下各压暗一点，让两排卡和状态栏都能看清
    const n = $('#bt-bg');
    n.style.backgroundImage =
      `linear-gradient(180deg,rgba(5,7,14,.74) 0%,rgba(5,7,14,.52) 32%,` +
      `rgba(5,7,14,.46) 52%,rgba(5,7,14,.64) 100%),` +
      `radial-gradient(ellipse at 50% 50%,rgba(0,0,0,.04) 26%,rgba(0,0,0,.56) 100%),` +
      `url('${table}')`;
    n.style.backgroundSize = '100% 100%,100% 100%,130% auto';
    n.style.backgroundPosition = 'center,center,center bottom';
    n.classList.add('is-custom');
  }
  return !!load;
}

/* ---------------- 加载失败时的可见提示 ---------------- */
function showLoadError(msg) {
  let box = document.getElementById('load-error');
  if (!box) {
    box = document.createElement('div');
    box.id = 'load-error';
    box.className = 'load-error';
    $('#scr-loading').appendChild(box);
  }
  box.innerHTML = `<b>载入没有完成</b><span>${msg}</span>
    <span class="le-hint">请确认 index.html 与 js / data / assets 目录在一起，然后按 Ctrl+F5 刷新。</span>`;
  box.hidden = false;
}

async function loadGame() {
  const fill = $('#load-fill');
  const tip = $('#load-tip');
  const setP = (p, label) => {
    fill.style.width = Math.round(p * 100) + '%';
    tip.textContent = (label || '资源装载中') + ' · ' + Math.round(p * 100) + '%';
  };

  setP(0.02, '正在读取角色本体技');
  await applyArtOverrides();
  let chars = [];
  try {
    if (window.__CHARACTERS__ && window.__CHARACTERS__.length) {
      // 预编译进 data/characters.data.js —— 双击 index.html 也能跑
      chars = window.__CHARACTERS__;
      setP(0.08, '角色数据已就绪');
    } else {
      const res = await fetch('data/characters.json', { cache: 'no-cache' });
      chars = await res.json();
    }
  } catch (e) {
    console.error(e);
    tip.textContent = '数据载入失败';
    showLoadError('角色数据载入失败：' + e.message);
    throw e;
  }
  App.characters = chars.map((c) => ({ ...c, id: String(c.id) }));
  setP(0.1, '正在装载角色卡面');

  // 预载卡面：卡图很重要，头像可以按需加载；最多等 10 秒，超时也放行
  // （之前是「等全部 230 张」，手机弱网下会卡在 14% 出不来）
  const imgs = [];
  for (const c of chars) if (c.img) imgs.push(c.img);
  let done = 0;
  const loadAll = Promise.all(imgs.map((src) => new Promise((res) => {
    const im = new Image();
    im.onload = im.onerror = () => {
      done++;
      setP(0.1 + 0.88 * (done / imgs.length), '正在装载角色卡面');
      res();
    };
    im.src = src;
  })));
  await Promise.race([loadAll, wait(10000)]);
  // 没加载完的继续在后台跑，进游戏后浏览器会从缓存里取
  if (done < imgs.length) {
    loadAll.then(() => setP(1, '准备完毕'));
  }

  setP(1, '准备完毕');
  await wait(260);
  const press = $('#press-any');
  press.classList.add('show');
  return true;
}

function enterMenu() {
  const l = $('#scr-loading');
  l.classList.remove('is-active');
  $('#scr-menu').classList.add('is-active');
  App.screen = 'scr-menu';
}

/* ---------------- 主菜单 ---------------- */
function bindMenu() {
  $('#menu-nav').addEventListener('click', async (e) => {
    const btn = e.target.closest('.menu-item');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'start') {
      SFX.click();
      SelectScreen.open();
    } else {
      SFX.back();
      toast(act === 'tutorial' ? '教程 · 敬请期待' : '卡库 · 敬请期待');
    }
  });
  $('#menu-nav').addEventListener('pointerover', (e) => {
    if (e.target.closest('.menu-item')) SFX.hover();
  });
}

/* ---------------- 启动 ---------------- */
async function boot() {
  Stage.init();
  spawnParticles();

  // 看门狗：只有在「长时间完全没有动静」时才提示，弱网慢加载不算出错
  let lastDone = -1;
  let stalledSince = Date.now();
  setTimeout(() => {
    const press = $('#press-any');
    if (press && !press.classList.contains('show') && !document.getElementById('load-error')) {
      showLoadError('网络较慢，图片还在加载中。可以先点一下屏幕进入游戏，剩下的会在后台补齐。');
      // 允许用户直接跳过等待
      press.classList.add('show');
    }
  }, 20000);

  // 入场动画兜底：某些环境（无头渲染、被节流的标签页）会把动画冻在第 1 帧，
  // 导致标题停在 opacity:0。这里检测到「还不可见」就直接落到最终状态。
  setTimeout(() => {
    ['.game-logo', '.logo-sub'].forEach((sel) => {
      const n = document.querySelector(sel);
      if (!n) return;
      if (parseFloat(getComputedStyle(n).opacity) < 0.05) {
        n.style.animation = 'none';
        n.style.opacity = '1';
        n.style.transform = 'none';
        n.style.filter = 'none';
      }
    });
    const line = document.querySelector('.logo-line');
    if (line && line.getBoundingClientRect().width < 10) line.style.width = '100%';
  }, 2600);

  const startOverlay = $('#scr-loading');
  let ready = false;
  loadGame().then(async () => {
    ready = true;
    if (new URLSearchParams(location.search).get('sim') === 'enter') {
      await wait(600);
      startOverlay.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    }
    if (await devJump()) return;
  }).catch(() => { });

  const go = async (e) => {
    if (!ready) return;
    startOverlay.removeEventListener('pointerdown', go);
    unlockAudio();
    SFX.click();
    await switchScreen('scr-loading', 'scr-menu');
    App.screen = 'scr-menu';
  };
  // 加载完成后才允许点击（press-any 由 loadGame 控制显示，这里再兜一层）
  startOverlay.addEventListener('pointerdown', () => {
    if (ready) go();
    else toast('资源装载中，请稍候');
  });

  bindMenu();
  SelectScreen.init({ onStart: (picked) => BattleView.startNewGame(picked) });
  BattleView.init({ onExit: async () => { await switchScreen('scr-battle', 'scr-menu'); App.screen = 'scr-menu'; } });
}

/* ---------------- 开发用直达（仅供截图/联调，不影响正常流程） ---------------- */
async function devJump() {
  const q = new URLSearchParams(location.search);
  const scr = q.get('screen');
  if (!scr) return false;
  window.__DEV__ = true;
  if (q.get('auto')) window.__DEV_AUTO__ = true;
  if (q.get('fight')) window.__DEV_FIGHT__ = true;
  if (q.get('speed')) window.__DEV_SPEED__ = Number(q.get('speed'));
  if (q.get('round')) window.__DEV_ROUND__ = Number(q.get('round'));
  if (q.get('fx') === '0') {
    const st = document.createElement('style');
    st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
    document.head.appendChild(st);
  }

  $('#scr-loading').classList.remove('is-active');
  $('#scr-menu').classList.add('is-active');
  await wait(320);
  if (scr === 'menu') return true;

  SelectScreen.open();
  await wait(1000);
  if (q.get('sim') === 'drag') {
    const fire = (target, type, x, y, buttons = 1) =>
      target.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, clientX: x, clientY: y,
        pointerId: 1, pointerType: 'mouse', button: 0, buttons
      }));
    const dragTo = (card, slot, done) => {
      const a = card.getBoundingClientRect();
      const b = slot.getBoundingClientRect();
      const sx = a.left + a.width / 2, sy = a.top + a.height / 2;
      const tx = b.left + b.width / 2, ty = b.top + b.height / 2;
      fire(card, 'pointerdown', sx, sy);
      fire(window, 'pointermove', sx + 24, sy - 30);
      fire(window, 'pointermove', tx, ty);
      setTimeout(() => { fire(window, 'pointerup', tx, ty, 0); done && done(); }, 120);
    };
    const cards = document.querySelectorAll('#pick-deck .charcard');
    const slots = document.querySelectorAll('.slot');
    dragTo(cards[0], slots[0], () => setTimeout(() => dragTo(cards[1], slots[1]), 400));
    await wait(1500);
  }
  if (scr === 'select') return true;

  if (scr === 'battle') {
    const ids = App.characters.filter((c) => c.img).slice(0, 12).map((c) => c.id);
    SelectScreen.slots = [ids[2], ids[7], null];
    SelectScreen.renderSlots();
    SelectScreen.updateStart();
    await SelectScreen.startGame();
    if (q.get('fill')) setTimeout(() => BattleView.debugFill(), 1050);
    if (q.get('pause')) setTimeout(() => BattleView.togglePause(true), 3500);
    if (q.get('result')) setTimeout(() => BattleView.showResult(q.get('result') !== 'lose'), 3500);
    if (q.get('pose')) {
      setTimeout(() => {
        const m = document.querySelector('#field-mine .bcard');
        if (!m) return;
        m.classList.add('lunge');
        m.style.transform = q.get('pose') === 'charge'
          ? 'translate(0px, 10px) translateZ(-90px) rotateX(18deg) scale(.93)'
          : 'translate(60px, -270px) translateZ(160px) rotate(20deg) scale(1.12)';
      }, 3200);
    }
    return true;
  }
  return true;
}

boot();
