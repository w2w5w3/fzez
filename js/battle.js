/* ==========================================================================
   battle.js —— 对局：选牌阶段 / 备战 / 自走棋战斗 / 暂停 / 结算
   ========================================================================== */
const STACK_LABEL = { vuln: '易伤', atkUp: '增伤' };
const stackLabel = (k) => STACK_LABEL[k] || k;

const MAX_ROSTER = 4;
const MAX_BENCH = 11;
const MAX_HAND = 6;
const TOTAL_ROUNDS = 7;
const REROLL_BASE = 3;
const LINEUP_MAX = 80;               // 记录池上限，满了先进先出
const LINEUP_ROUND_WINDOW = 1;       // 只抽「局数相差 ≤ N」的记录，避免第 1 局撞上第 7 局的构筑
const LINEUP_KEY = 'ez_lineups_v2';  // 记录存在本地
const SEED_FLAG = 'ez_seeded_v1';    // 是否已经用 AI 互打预置过

/* ---------------- 阵容记录（跨大对局持久化） ---------------- */
function loadLineups() {
  try {
    const a = JSON.parse(localStorage.getItem(LINEUP_KEY) || '[]');
    if (!Array.isArray(a)) return [];
    a.forEach((r, i) => {
      if (r && !r.key) r.key = 'old' + i + '_' + (r.at || 0);
    });
    return a;
  } catch (e) { return []; }
}
function saveLineups(arr) {
  try { localStorage.setItem(LINEUP_KEY, JSON.stringify(arr.slice(-LINEUP_MAX))); } catch (e) { }
}

/* ---------------- 羁绊：同名本体 或 同一系列（鸿门宴 / 鼓道难 / 91学舍…） ---------------- */
const SERIES_RE = /(鸿门宴|鴻門宴|鼓道难|91学舍|91带饭王|二中)/;
function bondKey(c) {
  if (!c) return '';
  if (c.bond) return c.bond;              // 数据里已经算好
  const sub = String(c.sub || '');
  const m = sub.match(SERIES_RE);
  if (m) return m[1];
  return String(c.name || '').split('·')[0];
}

const G = {
  round: 1,
  wins: 0,
  losses: 0,
  rerolls: REROLL_BASE,
  paused: false,
  phase: 'idle',
  speed: 1,
  mine: null,
  enemy: null,
  fieldMods: null,
  lastLineupKey: null,
  firstToEnd: null,
  enemyUsed: null,
  selectedBench: null
};

function otherSide(s) { return s === 'mine' ? 'enemy' : 'mine'; }

/* ==========================================================================
   BattleView
   ========================================================================== */
const BattleView = {
  onExit: null,
  init({ onExit }) {
    this.onExit = onExit;
    $('#btn-pause').onclick = () => this.togglePause();
    $('#btn-resume').onclick = () => this.togglePause(false);
    $('#btn-quit').onclick = () => this.quit();
    $('#btn-start-fight').onclick = () => this.onStartFight?.();
    $('#btn-result-back').onclick = () => this.quit();

    // 速度按钮（附加便利功能）
    const sp = el('button', 'hud-btn', '速度 ×1');
    sp.id = 'btn-speed';
    $('.hud-right').prepend(sp);
    sp.onclick = () => {
      const arr = [1, 1.5, 2, 3];
      G.speed = arr[(arr.indexOf(G.speed) + 1) % arr.length];
      setSpeed(G.speed);
      sp.textContent = `速度 ×${G.speed}`;
      SFX.click();
    };

    // 场上点选
    $('#field-mine').addEventListener('click', (e) => {
      const card = e.target.closest('.bcard');
      if (!card) return;
      this.selectUnit(card.dataset.uid);
    });
    $('#field-enemy').addEventListener('click', (e) => {
      const card = e.target.closest('.bcard');
      if (!card) return;
      const u = G.enemy.roster.find((x) => x.uid === card.dataset.uid);
      if (u) this.showDetail(u);
    });

    $('#btn-pos-left').onclick = () => this.moveUnit(-1);
    $('#btn-pos-right').onclick = () => this.moveUnit(1);
    $('#btn-bench-in').onclick = () => this.bringInFromBench();
  },

  /* ------------------------------------------------------------------ */
  async startNewGame(pickedIds) {
    const byId = new Map(window.App.characters.map((c) => [c.id, c]));
    G.round = window.__DEV_ROUND__ || 1; G.wins = 0; G.losses = 0;
    G.speed = window.__DEV_SPEED__ || 1; setSpeed(G.speed);
    const sp = $('#btn-speed'); if (sp) sp.textContent = '速度 ×1';
    G.paused = false;
    G.aborted = false;
    G.enemyUsed = new Set();
    G.enemyHistory = [];
    G.selectedBench = null;
    G.lastLineupKey = null;
    this.hideLayers();

    G.mine = {
      roster: pickedIds.map((id) => makeUnit(byId.get(id), 'mine')),
      bench: [],
      hand: [],
      fields: [],
      front: 0
    };
    this.clearLog();
    this.renderSide('mine');
    this.updateHud();
    await this.beginRound();
  },

  /* ---------------- 对手阵容 ----------------
     记录池 = 上限 80 条（满了先进先出），内容是「赢下某个小局时的整套构筑」：
       出战角色（生命 / 攻击 / 阶数）、后台角色、该局持有的增益牌与场地。
     小局开局时从池里随机抽一条直接使用，并且保证：
       · 同一条不会连续抽到；
       · 本大对局里每小局出场的角色都不重复（前面用过的角色会被跳过）。
     首次运行会用「AI 互相对战」预置：每个局数 10 条，共 70 条。
     ------------------------------------------ */
  buildEnemy() {
    this.ensureSeedLineups();
    const pool = loadLineups().filter((r) => r && r.roster && r.roster.length);
    const used = G.enemyUsed || (G.enemyUsed = new Set());
    const n = G.round <= 2 ? 2 : G.round <= 4 ? 3 : 4;   // 出场人数按局数
    const byId = new Map(window.App.characters.map((c) => [c.id, c]));

    // 一条记录「有效出场角色」的 id 列表（去重）
    const idsOf = (rec) => {
      const out = [];
      for (const r of (rec.roster || [])) {
        const id = String(r.defId);
        if (!out.includes(id)) out.push(id);
      }
      return out;
    };
    // 与本大对局里已出场过的角色不冲突
    const clean = (list) => list.filter((rec) => {
      const ids = idsOf(rec).slice(0, n);
      return ids.length > 0 && !ids.some((id) => used.has(id));
    });

    if (pool.length) {
      // ① 局数相差 ≤1 且角色没重复
      const near = pool.filter((r) => Math.abs((r.round || 1) - G.round) <= LINEUP_ROUND_WINDOW);
      let cands = clean(near);
      // ② 放宽局数，但仍不重复
      if (!cands.length) cands = clean(pool);
      // ③ 实在没得选：允许和之前重复（角色池不够用时才会发生）
      if (!cands.length) cands = near.length ? near : pool;

      const rec = this.drawLineup(cands);
      if (rec) {
        const roster = [];
        const seen = new Set();
        const canAvoidRepeat = clean(pool).length > 0;   // 还有不重复的备选吗
        for (const r of rec.roster) {
          const id = String(r.defId);
          if (seen.has(id)) continue;                     // 同一构筑里的重复角色只取一次
          if (used.has(id) && canAvoidRepeat) continue;   // 前面小局已出场过的角色跳过
          const def = byId.get(id);
          if (!def) continue;
          seen.add(id);
          const u = makeUnit(def, 'enemy');
          u.atk = Math.max(BASE_ATK, Math.round(r.atk || BASE_ATK));
          u.maxHp = u.hp = Math.max(4, r.maxHp || def.hp);
          u.rank = r.rank || 1;
          u.actionsMax = u.actionsLeft = r.actionsMax || 1;
          roster.push(u);
          if (roster.length >= n) break;
        }
        // 被跳过后人数不够 → 用没上过场的角色补位
        if (roster.length < n) {
          const fill = shuffle(window.App.characters).filter((c) => !used.has(String(c.id)));
          for (const d of fill) {
            if (roster.length >= n) break;
            if (seen.has(String(d.id))) continue;
            seen.add(String(d.id));
            roster.push(makeUnit(d, 'enemy'));
          }
        }
        if (roster.length) {
          G.lastLineupKey = rec.key;
          roster.forEach((u) => used.add(String(u.defId)));
          // 记录本大对局的对手出场表（用于自检 / 调试）
          G.enemyHistory = G.enemyHistory || [];
          G.enemyHistory.push(roster.map((u) => String(u.defId)));
          const flat = [].concat(...G.enemyHistory);
          document.documentElement.dataset.enemyRounds = String(G.enemyHistory.length);
          document.documentElement.dataset.enemyDup = (flat.length !== new Set(flat).size) ? '1' : '0';
          const src = rec.src === 'seed' ? 'AI 预置' : '你的战绩';
          const gap = Math.abs((rec.round || 1) - G.round);
          const benchTxt = (rec.bench || []).length ? ` · 后台 ${(rec.bench || []).length} 名` : '';
          const buffTxt = (rec.hand || []).length ? ` · 该局增益 ${(rec.hand || []).length} 张` : '';
          const gapTxt = gap ? `（相差 ${gap} 局）` : '';
          this.log(`⚠ 对手复用了「第 ${rec.round} 局」的构筑${gapTxt}（${src}）${benchTxt}${buffTxt}`, 'hl');
          return { roster, hand: [], fields: [], front: 0, copied: true, from: rec };
        }
      }
    }

    // 兜底：池子为空时随机（正常不会走到）
    let fallbackPool = shuffle(window.App.characters).filter((c) => !used.has(String(c.id)));
    if (fallbackPool.length < 4) { used.clear(); fallbackPool = shuffle(window.App.characters); }
    const n2 = G.round <= 2 ? 2 : G.round <= 4 ? 3 : 4;
    const grow = Math.floor((G.round - 1) / 2);
    const roster2 = [];
    for (let i = 0; i < n2 && i < fallbackPool.length; i++) {
      const d = fallbackPool[i];
      used.add(String(d.id));
      const u = makeUnit(d, 'enemy');
      u.maxHp = u.hp = d.hp + grow * 3;
      u.atk = BASE_ATK + Math.min(2, grow);
      roster2.push(u);
    }
    return { roster: roster2, hand: [], fields: [], front: 0 };
  },

  /** 从池里随机抽一条，避免连续两次抽到同一条 */
  drawLineup(pool) {
    for (let i = 0; i < 6; i++) {
      const rec = pool[Math.floor(Math.random() * pool.length)];
      if (!G.lastLineupKey || rec.key !== G.lastLineupKey) return rec;
    }
    return pool[Math.floor(Math.random() * pool.length)];
  },

  /** 首次运行：AI 互相对战预置 —— 每个局数 10 条，共 70 条 */
  ensureSeedLineups() {
    if (localStorage.getItem(SEED_FLAG)) return;
    const arr = loadLineups();
    if (arr.length >= 70) {                      // 已经有足够记录就不重复灌
      try { localStorage.setItem(SEED_FLAG, '1'); } catch (e) { }
      return;
    }
    const chars = window.App.characters;
    const handPool = window.App.cards.hand;
    for (let r = 1; r <= TOTAL_ROUNDS; r++) {
      for (let k = 0; k < 10; k++) {
        arr.push(this.simulateBuild(r, chars, handPool));
      }
    }
    saveLineups(arr);
    try { localStorage.setItem(SEED_FLAG, '1'); } catch (e) { }
  },

  /** 模拟一个「打到第 r 局时」的玩家构筑（AI 互相对战产出的代表样本） */
  simulateBuild(round, chars, handPool) {
    const usedIds = new Set();
    const pickChar = () => {
      for (let i = 0; i < 80; i++) {
        const c = chars[Math.floor(Math.random() * chars.length)];
        if (!usedIds.has(String(c.id))) { usedIds.add(String(c.id)); return c; }
      }
      return chars[Math.floor(Math.random() * chars.length)];
    };
    const mk = (def) => ({
      defId: def.id, atk: BASE_ATK, maxHp: def.hp, rank: 1, actionsMax: 1, picks: 0
    });
    const roster = [];
    const bench = [];
    const hand = [];
    const fields = [];
    while (roster.length < 2) roster.push(mk(pickChar()));

    for (let r = 1; r <= round; r++) {
      for (let p = 0; p < 2; p++) {
        const roll = Math.random();
        if (roll < 0.34 && hand.length < 5) {
          const h = handPool[Math.floor(Math.random() * handPool.length)];
          if (h) hand.push(h.id);
        } else if (roll < 0.62 && roster.length < MAX_ROSTER) {
          roster.push(mk(pickChar()));
        } else if (roster.length >= MAX_ROSTER && bench.length < 3) {
          bench.push(mk(pickChar()));
        } else if (roster.length) {
          const u = roster[Math.floor(Math.random() * roster.length)];
          u.picks++;
          u.maxHp += 2;
          u.atk = u.atk + 1;
          if ([1, 3, 5].includes(u.picks)) {
            u.rank = u.picks === 1 ? 1 : u.picks === 3 ? 2 : 3;
            const b = Math.floor(Math.random() * 3);
            if (b === 0) u.maxHp += 15;
            else if (b === 1) u.atk = u.atk + 3;
            else u.actionsMax = Math.min(3, u.actionsMax + 1);
          }
        }
      }
      if ([2, 4, 6].includes(r) && window.App.cards.field.length) {
        const f = window.App.cards.field[Math.floor(Math.random() * window.App.cards.field.length)];
        if (f) fields.push(f.id);
      }
    }
    return {
      key: 'sim' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      round, src: 'seed', at: Date.now(),
      roster: roster.map(({ picks, ...rest }) => rest),
      bench: bench.map(({ picks, ...rest }) => rest),
      hand, fields
    };
  },

  /* ------------------------------------------------------------------ */
  async beginRound() {
    this.updateHud();
    // 每小局重新抽一套对手（从记录池里，且与本大对局已出场的角色不重复）
    G.enemy = this.buildEnemy();
    // 重置本关状态
    for (const side of ['mine', 'enemy']) {
      for (const u of G[side].roster) {
        const fresh = copyUnitForBattle(u);
        Object.assign(u, fresh);
        u.shield = 0;
      }
      G[side].front = 0;
    }
    // 场地牌重置（每小局重新拿）
    G.mine.fields = [];
    G.enemy.fields = [];
    G.rerolls = REROLL_BASE;

    this.renderSide('mine');
    this.renderSide('enemy');
    this.renderHands();
    this.renderFieldCards();

    // 第 2 / 4 / 6 局：先选场地增益（对手同时随机拿一张）
    if ([2, 4, 6].includes(G.round)) {
      const all = shuffle(window.App.cards.field);
      G.enemy.fields = [all[0]];
      await this.fieldPickPhase();
      this.renderFieldCards();
    }
    // 本局两次选牌
    await this.cardPickPhase();
    await this.cardPickPhase();

    this.renderSide('mine');
    this.renderSide('enemy');
    await this.prepPhase();
    await this.fight();
  },

  /* ================= 选牌阶段 ================= */
  async fieldPickPhase() {
    G.phase = 'pick';
    const defs = shuffle(window.App.cards.field).slice(0, 3);
    const opt = await this.showPick({
      title: '选择场地增益',
      options: defs.map((d) => ({ type: 'field', def: d })),
      regen: () => shuffle(window.App.cards.field).slice(0, 3)
        .map((d) => ({ type: 'field', def: d })),
      note: '本局场地增益 · 与选牌共享更换机会'
    });
    if (!opt) return;
    this.applyField(opt.def);
    SFX.buff();
    toast(`场地增益：${opt.def.name}`);
  },

  applyField(def) {
    G.mine.fields.push(def);
    this.renderFieldCards();
  },

  /* ---------------- 场地牌：显示在左侧，战斗开始时才生效 ---------------- */
  renderFieldCards() {
    const put = (box, defs, side) => {
      if (!box) return;
      box.innerHTML = '';
      if (!defs || !defs.length) { box.classList.remove('has-card'); return; }
      box.classList.add('has-card');
      defs.forEach((d) => {
        const c = el('div', 'field-card ' + side);
        c.innerHTML = `
          <div class="fc-glyph">${d.glyph || '场'}</div>
          <div class="fc-body">
            <div class="fc-tag">场地</div>
            <div class="fc-name">${d.name}</div>
            <div class="fc-text">${d.text}</div>
          </div>`;
        box.appendChild(c);
      });
    };
    put($('#field-card-mine'), G.mine.fields, 'mine');
    put($('#field-card-enemy'), G.enemy ? G.enemy.fields : [], 'enemy');
  },

  /** 战斗开始时结算一张场地牌 */
  runFieldStart(def, side) {
    if (!def) return;
    const allies = G[side].roster.filter((u) => u.alive);
    if (!allies.length) return;
    const foes = G[otherSide(side)].roster.filter((u) => u.alive);
    for (const o of def.ops) {
      switch (o.t) {
        case 'fieldAtk':
          allies.forEach((u) => { u.buffAtk += o.n; });
          break;
        case 'fieldLess':
          allies.forEach((u) => { u.buffLess += o.n; });
          break;
        case 'fieldExtra':
          allies.forEach((u) => { u.actionsMax += o.n; u.actionsLeft += o.n; });
          break;
        case 'fieldHeal':
          allies.forEach((u) => healUnit(u, o.n));
          break;
        case 'fieldMaxHp':
          allies.forEach((u) => { u.maxHp += o.n; u.hp = Math.min(u.maxHp, u.hp + o.n); });
          break;
        case 'fieldShield':
          allies.forEach((u) => { u.shield += o.n; });
          break;
        case 'fieldStrike': {
          const t = this.frontOf(otherSide(side));
          if (t) {
            const r = dealDamage(t, o.n, { isTrue: true });
            FX.hitAnim(this.cardEl(t), r);
            this.log(`【${def.name}】对 ${t.name} 造成 ${o.n} 点真实伤害`, 'dmg');
          }
          break;
        }
        case 'fieldFrontAtk':
          allies[0].buffAtk += o.n;
          break;
        default: break;
      }
    }
  },

  async cardPickPhase() {
    G.phase = 'pick';
    const gen = () => this.rollOptions();
    const opt = await this.showPick({
      title: '选择卡牌',
      options: gen(),
      regen: gen,
      note: G.round === 1 ? '本局两次选牌 · 共享更换机会' : '共享更换机会'
    });
    if (!opt) return;
    await this.applyPick(opt);
  },

  rollOptions(count = 4) {
    const myIds = new Set(G.mine.roster.map((u) => u.defId));
    const benchIds = new Set((G.mine.bench || []).map((u) => u.defId));
    const ownedHand = new Set(G.mine.hand.map((h) => h.id));
    const handFull = G.mine.hand.length >= MAX_HAND;

    // 候选池：手牌 / 已有角色（可升格） / 未有角色，用 key 去重
    const bank = [];
    if (!handFull) {
      window.App.cards.hand
        .filter((h) => !ownedHand.has(h.id))
        .forEach((h) => bank.push({ type: 'hand', def: h, key: 'h' + h.id }));
    }
    G.mine.roster
      .filter((u) => u.picks < 5)
      .forEach((u) => bank.push({ type: 'upgrade', unit: u, key: 'u' + u.uid }));
    window.App.characters
      .filter((c) => !myIds.has(c.id) && !benchIds.has(c.id))
      .forEach((c) => bank.push({ type: 'newchar', def: c, key: 'c' + c.id }));

    // 三类各保底一张，再随机补满到 count 张（四选一）
    const byType = { hand: [], upgrade: [], newchar: [] };
    bank.forEach((b) => byType[b.type].push(b));
    const picked = [];
    ['upgrade', 'newchar', 'hand'].forEach((t) => {
      const a = shuffle(byType[t]);
      if (a.length) picked.push(a[0]);
    });
    const keys = new Set(picked.map((b) => b.key));
    const rest = shuffle(bank.filter((b) => !keys.has(b.key)));
    while (picked.length < count && rest.length) picked.push(rest.shift());
    return shuffle(picked).slice(0, count);
  },

  async showPick({ title, options, regen, note }) {
    const layer = $('#pick-phase');
    const cardsBox = $('#pick-cards');
    const confirm = $('#pick-confirm');
    const reroll = $('#pick-reroll');
    const bubble = $('#reroll-bubble');
    $('#pick-title').textContent = title;
    layer.hidden = false;
    layer.querySelector('.pick-title').style.animation = 'none';
    void layer.offsetWidth;
    layer.querySelector('.pick-title').style.animation = '';

    let opts = options;
    let chosen = null;
    const usedRerolls = [];

    const updateBubble = () => {
      const left = G.rerolls - usedRerolls.length;
      bubble.textContent = left > 0 ? `还剩 ${left} 次机会` : '已无更换机会';
      bubble.classList.toggle('empty', left <= 0);
      reroll.disabled = left <= 0;
      reroll.style.filter = left <= 0 ? 'grayscale(1) brightness(.55)' : '';
    };

    const render = () => {
      cardsBox.innerHTML = '';
      chosen = null;
      confirm.disabled = true;
      opts.forEach((o, i) => {
        const node = this.buildPickCard(o, i);
        node.onclick = () => {
          chosen = o;
          SFX.click();
          $$('.pcard', cardsBox).forEach((n) => n.classList.remove('chosen'));
          node.classList.add('chosen');
          confirm.disabled = false;
        };
        cardsBox.appendChild(node);
        SFX.deal();
      });
      updateBubble();
    };

    render();
    this._pickRender = render;
    if (note) $('#pick-title').dataset.note = note;
    if (window.__DEV_AUTO__) {
      setTimeout(() => {
        const first = cardsBox.firstElementChild;
        if (first) first.click();
        setTimeout(() => { if (!confirm.disabled) confirm.click(); }, 200);
      }, 500);
    }

    return new Promise((resolve) => {
      reroll.onclick = () => {
        const left = G.rerolls - usedRerolls.length;
        if (left <= 0) return;
        usedRerolls.push(1);
        SFX.deal();
        opts = regen();
        render();
      };
      confirm.onclick = () => {
        if (!chosen) return;
        SFX.click();
        layer.hidden = true;
        this.cleanPickHandlers();
        resolve(chosen);
      };
      this._pickCleanup = () => {
        layer.hidden = true;
        this.cleanPickHandlers();
        resolve(null);
      };
    });
  },

  cleanPickHandlers() {
    $('#pick-confirm').onclick = null;
    $('#pick-reroll').onclick = null;
  },

  /** 我方当前人数最多的羁绊（至少 2 人才算） */
  topBondName() {
    if (!G.mine) return '';
    const units = [...G.mine.roster, ...(G.mine.bench || [])];
    const cnt = {};
    units.forEach((u) => {
      const k = bondKey(u);
      if (k) cnt[k] = (cnt[k] || 0) + 1;
    });
    let best = '', n = 1;
    Object.keys(cnt).forEach((k) => { if (cnt[k] > n) { n = cnt[k]; best = k; } });
    return best;
  },

  buildPickCard(o, i) {
    const n = el('div', 'pcard');
    n.style.animationDelay = i * 0.08 + 's';
    let kindCls = 'hand', kindTxt = '手牌', name = '', text = '', art = '', badge = '';
    let ownTxt = '', ownCls = '', hit = false;
    if (o.type === 'hand') {
      kindCls = 'hand'; kindTxt = '可加入手牌'; name = o.def.name;
      text = o.def.text;
      const u = (window.HAND_ART || {})[o.def.id];
      art = u ? `url('${u}')` : `linear-gradient(160deg,#1d2a4a,#0b1120)`;
      badge = u ? '' : '<div class="pc-glyph">' + (o.def.glyph || '牌') + '</div>';
    } else if (o.type === 'upgrade') {
      kindCls = 'upchar'; kindTxt = '已有角色 · 强化'; name = o.unit.name;
      text = `生命 +2 · 攻击 +1。已选 ${o.unit.picks} 次，第 ${[1, 3, 5].find((k) => k > o.unit.picks)} 次选择时升格。`;
      art = artCss(o.unit); badge = `<div class="pc-badge">${o.unit.picks}/5</div>`;
      ownTxt = '已拥有'; ownCls = 'own';
    } else if (o.type === 'newchar') {
      kindCls = 'newchar'; kindTxt = '未有角色'; name = o.def.name;
      text = o.def.text; art = artCss(o.def);
      badge = `<div class="pc-badge">${o.def.hp}</div>`;
      const top = this.topBondName();
      hit = !!(top && o.def.bond === top);
      ownTxt = hit ? `未拥有 · ${top}羁绊最高` : '未拥有';
      ownCls = hit ? 'not hit' : 'not';
    } else if (o.type === 'field') {
      kindCls = 'field'; kindTxt = '场地增益'; name = o.def.name;
      text = o.def.text; art = `linear-gradient(160deg,#123a2b,#07160f)`;
      badge = '<div class="pc-glyph">' + (o.def.glyph || '场') + '</div>';
    }
    if (hit) n.classList.add('bond-hit');
    n.innerHTML = `
      <div class="pc-art" style="background-image:${art}"></div>
      <div class="pc-shade"></div>
      <div class="pc-kind ${kindCls}">${kindTxt}</div>
      ${ownTxt ? `<div class="pc-own ${ownCls}">${ownTxt}</div>` : ''}
      ${badge}
      <div class="pc-body">
        <div class="pc-name">${name}</div>
        <div class="pc-text">${text}</div>
      </div>`;
    return n;
  },

  async flyToHand(def) {
    const box = $('#hand-mine');
    if (!box) return;
    const cards = box.children;
    const last = cards[cards.length - 1];
    const target = last ? last.getBoundingClientRect() : box.getBoundingClientRect();
    const startX = 960;
    const startY = 560;
    const fly = el('div', 'handcard fly');
    fly.innerHTML = `<div class="hc-art">${def.glyph || '牌'}</div>
      <div class="hc-body"><div class="hc-name">${def.name}</div><div class="hc-text">${def.text}</div></div>`;
    fly.style.left = startX + 'px';
    fly.style.top = startY + 'px';
    $('#stage').appendChild(fly);
    const s = Stage.scale;
    const tx = (target.left + target.width / 2 - startX * s) / s;
    const ty = (target.top + target.height / 2 - startY * s) / s;
    void fly.offsetWidth;
    fly.style.transition = 'transform .62s cubic-bezier(.2,.8,.25,1), opacity .62s';
    fly.style.transform = `translate(${tx}px,${ty}px) scale(.62)`;
    fly.style.opacity = '0.25';
    await wait(640);
    fly.remove();
  },

  async applyPick(o) {
    if (o.type === 'hand') {
      if (G.mine.hand.length >= MAX_HAND) {
        toast(`手牌已满（${MAX_HAND} 张），这张牌被舍弃`);
        return;
      }
      G.mine.hand.push(o.def);
      this.renderHands();
      SFX.buff();
      await this.flyToHand(o.def);
      toast(`手牌「${o.def.name}」加入手牌`);
      await wait(220);
      return;
    }
    if (o.type === 'field') { this.applyField(o.def); return; }

    if (o.type === 'upgrade') {
      const u = o.unit;
      u.picks++;
      const before = u.rank;
      u.maxHp += 2; u.hp += 2;
      u.atk = u.atk + 1;
      // 1 / 3 / 5 次 → 升格
      if ([1, 3, 5].includes(u.picks)) {
        u.rank = u.picks === 1 ? 1 : u.picks === 3 ? 2 : 3;
        await this.offerAscension(u);
      }
      if (before !== u.rank) SFX.levelup(); else SFX.buff();
      this.renderSide('mine');
      this.showDetail(u);
      toast(`${u.name} 增强了（生命+2 攻击+1）`);
      await wait(260);
      return;
    }

    if (o.type === 'newchar') {
      if (G.mine.roster.length < MAX_ROSTER) {
        G.mine.roster.push(makeUnit(o.def, 'mine'));
        SFX.slot();
        this.renderSide('mine');
        toast(`「${o.def.name}」加入阵营`);
      } else if (G.mine.bench.length < MAX_BENCH) {
        // 阵营已满 4 名 → 不再要求替换，改放后台区
        G.mine.bench.push(makeUnit(o.def, 'mine'));
        SFX.slot();
        this.renderBench();
        toast(`阵营已满，「${o.def.name}」进入后台区（${G.mine.bench.length}/${MAX_BENCH}，仅提供羁绊）`);
      } else if (G.mine.bench.length) {
        // 后台也满 → 换掉后台第一个
        const old = G.mine.bench[0];
        G.mine.bench[0] = makeUnit(o.def, 'mine');
        SFX.drop();
        this.renderBench();
        toast(`后台已满（${MAX_BENCH} 名），「${old.name}」被「${o.def.name}」替换`);
      }
      await wait(260);
    }
  },

  chooseReplace(def) {
    return new Promise((resolve) => {
      const layer = $('#modal-layer');
      const panel = $('#modal-panel');
      panel.innerHTML = `
        <h3>选择被替换的角色</h3>
        <div class="m-sub">阵营已满（${MAX_ROSTER} 名）· 新角色：${def.name}</div>
        <div class="char-grid" id="replace-grid"></div>
        <div class="modal-actions"><button class="btn-ghost" data-cancel>放弃该角色</button></div>`;
      const grid = $('#replace-grid', panel);
      G.mine.roster.forEach((u, i) => {
        const c = el('div', 'charcard');
        c.innerHTML = `
          <div class="cc-art" style="background-image:${artCss(u)}"></div>
          <div class="cc-shade"></div>
          <div class="cc-name">${u.name}</div>
          <div class="cc-stats"><span class="hp"><i></i>${u.maxHp}</span><span class="atk"><i></i>${u.atk}</span></div>`;
        c.onclick = () => { layer.hidden = true; resolve(i); };
        grid.appendChild(c);
      });
      panel.querySelector('[data-cancel]').onclick = () => { layer.hidden = true; resolve(-1); };
      layer.hidden = false;
      if (window.__DEV_AUTO__) setTimeout(() => grid.firstElementChild?.click(), 500);
    });
  },

  async offerAscension(u) {
    u.rank = clamp(u.rank, 1, 3);
    const pool = [
      { name: '生命 +15', desc: '生命上限提高 15 点，并立即回复 15 点。', apply: () => { u.maxHp += 15; u.hp += 15; } },
      { name: '受创减免', desc: '本关受到的伤害 -3（封底 1 点）。', apply: () => { u.buffLess = clamp(u.buffLess + 3, 0, 3); } },
      { name: '额外行动', desc: '每回合额外获得 1 次行动机会。', apply: () => { u.actionsMax += 1; } },
      { name: '攻击 +3', desc: '角色攻击力 +3（无上限，可继续叠加）。', apply: () => { u.atk = u.atk + 3; } },
      { name: '开战护盾', desc: '开战时获得 2 点护盾，每回合开始再获得 1 点。', apply: () => { u.asc.push('shield'); } },
      { name: '反击之躯', desc: '受到攻击时反击 1 点伤害。', apply: () => { u.thorns += 1; u.asc.push('thorns'); } }
    ];
    const opts = shuffle(pool).slice(0, 3);

    await new Promise((resolve) => {
      const layer = $('#modal-layer');
      const panel = $('#modal-panel');
      panel.innerHTML = `
        <h3>角色升格 · ${u.rank} 阶</h3>
        <div class="m-sub">${u.name} 升格！选择一项永久增益（不可更换）</div>
        <div class="opt-list" id="asc-list"></div>`;
      const list = $('#asc-list', panel);
      opts.forEach((o) => {
        const b = el('button', 'opt-item',
          `<span class="oi-name">${o.name}</span><span class="oi-desc">${o.desc}</span>`);
        b.onclick = () => { o.apply(); SFX.levelup(); layer.hidden = true; resolve(); };
        list.appendChild(b);
      });
      layer.hidden = false;
      if (window.__DEV_AUTO__) setTimeout(() => list.firstElementChild?.click(), 500);
    });
    toast(`${u.name} 升格至 ${u.rank} 阶`);
  },

  /* ================= 备战 ================= */
  async prepPhase() {
    G.phase = 'prep';
    this.renderSide('mine');
    this.renderSide('enemy');
    this.renderBench();
    this.renderHands();
    $('#prep-bar').hidden = false;
    $('#btn-start-fight').disabled = false;
    this.selectedUnit = null;
    this.updatePosButtons();
    this.updateBenchButton();
    this.log('备战阶段 · 可打出手牌为角色提供增益', 'hl');
    if ((G.mine.bench || []).length) {
      this.log('后台区：点后台角色 → 点「上场」→ 在弹出的界面里选择要换下的角色（后台角色不参战，仅提供羁绊）', 'hl');
    }

    if (window.__DEV_AUTO__ && window.__DEV_FIGHT__) {
      setTimeout(() => this.onStartFight?.(), 1100);
    }

    return new Promise((resolve) => {
      this.onStartFight = () => {
        this.onStartFight = null;
        $('#prep-bar').hidden = true;
        $('#detail-card').hidden = true;
        SFX.click();
        resolve();
      };
    });
  },

  selectUnit(uid) {
    const u = G.mine.roster.find((x) => x.uid === uid);
    if (!u) return;
    // 暂停时允许看任意角色详情（包含战斗中）
    if (!G.paused && G.phase !== 'prep') return;
    this.selectedUnit = u;
    SFX.click();
    this.showDetail(u);
    if (G.paused) return;          // 暂停时只看，不改出战位
    this.updatePosButtons();
    $$('.bcard', $('#field-mine')).forEach((c) => {
      c.classList.toggle('selected-for-swap', c.dataset.uid === uid);
    });
  },

  updatePosButtons() {
    const show = G.phase === 'prep' && !!this.selectedUnit;
    $('#btn-pos-left').hidden = !show;
    $('#btn-pos-right').hidden = !show;
  },

  moveUnit(dir) {
    if (!this.selectedUnit) return;
    const r = G.mine.roster;
    const i = r.indexOf(this.selectedUnit);
    const j = i + dir;
    if (j < 0 || j >= r.length) { toast('已经到边界了'); return; }
    [r[i], r[j]] = [r[j], r[i]];
    SFX.turn();
    this.renderSide('mine');
    const uid = this.selectedUnit.uid;
    $$('.bcard', $('#field-mine')).forEach((c) => {
      c.classList.toggle('selected-for-swap', c.dataset.uid === uid);
    });
  },

  showDetail(u) {
    const box = $('#detail-card');
    if (!box || !u) return;
    const isMine = u.side === 'mine';
    box.hidden = false;
    $('.dc-name', box).textContent = u.name;
    $('.dc-tag', box).textContent = isMine
      ? `${u.rank > 1 ? u.rank + ' 阶' : '本体'} · 已选 ${u.picks} 次`
      : '对手';
    $('.dc-portrait', box).style.backgroundImage = artCss(u);
    const pool = isMine
      ? [...G.mine.roster, ...(G.mine.bench || [])]
      : G.enemy.roster;
    const bk = bondKey(u) || '无';
    const bondN = pool.filter((x) => bondKey(x) === bondKey(u)).length;
    $('.dc-stats', box).innerHTML = `
      <li><span>生命</span><b>${u.hp} / ${u.maxHp}</b></li>
      <li><span>攻击</span><b>${attackPower(u)}</b></li>
      <li><span>护盾</span><b>${u.shield}</b></li>
      <li><span>行动</span><b>${u.actionsLeft} / ${u.actionsMax}</b></li>
      <li><span>减伤</span><b>${u.buffLess}</b></li>
      <li><span>愉悦值</span><b>${u.joy || 0}</b></li>
      <li><span>羁绊</span><b>${bk} ×${bondN}</b></li>`;
    $('.dc-skill', box).innerHTML = highlight(u.text || '');

    // 当前拥有的增益
    const buffs = [];
    if (u.rank > 1) buffs.push(`${u.rank} 阶`);
    if (u.buffAtk) buffs.push(`增伤 +${u.buffAtk}`);
    if (u.buffLess) buffs.push(`减伤 +${u.buffLess}`);
    if (u.shield) buffs.push(`护盾 ${u.shield}`);
    if (u.actionsMax > 1) buffs.push(`行动上限 ${u.actionsMax}`);
    if (u.thorns) buffs.push(`反击 ${u.thorns}`);
    Object.entries(u.stacks).forEach(([k, v]) => buffs.push(`${stackLabel(k)} ×${v.n}`));
    if (u.summons.length) u.summons.forEach((s) => buffs.push(`${s.name} ${s.hp}血`));
    $('.dc-marks', box).innerHTML = buffs.length
      ? buffs.map((m) => `<span>${m}</span>`).join('')
      : '<span style="opacity:.35">暂无增益</span>';
  },

  /* ================= 手牌 ================= */
  renderHands() {
    const box = $('#hand-mine');
    if (!box) return;
    box.innerHTML = '';
    G.mine.hand.forEach((h) => {
      const c = el('div', 'handcard');
      const art = (window.HAND_ART || {})[h.id];
      c.innerHTML = art
        ? `<div class="hc-art has-img" style="background-image:url('${art}')"></div>
           <div class="hc-body"><div class="hc-name">${h.name}</div><div class="hc-text">${h.text}</div></div>`
        : `<div class="hc-art">${h.glyph || '牌'}</div>
           <div class="hc-body"><div class="hc-name">${h.name}</div><div class="hc-text">${h.text}</div></div>`;
      c.onclick = () => (G.paused ? this.showHandDetail(h) : this.playHand(h, c));
      box.appendChild(c);
    });
  },

  /** 这张手牌是否需要玩家手选对象：'enemy' / 'mine' / null
   *  只认两点：① 对象写「指定」；② 对象写「自己场上一名角色」 */
  needTarget(h) {
    const obj = h.obj || '';
    if (!obj) return null;
    if (/指定/.test(obj)) {
      if (/我方|己方|队友/.test(obj)) return 'mine';
      return 'enemy';
    }
    if (/自己场上(一个|1个|一名)角色/.test(obj)) return 'mine';
    return null;
  },

  /** 弹出窗口让玩家选一个角色，返回 unit 或 null（取消） */
  pickUnitModal(side, title) {
    return new Promise((resolve) => {
      const units = (side === 'mine' ? G.mine.roster : G.enemy.roster).filter((u) => u.alive);
      const layer = el('div', 'pick-layer');
      layer.innerHTML = `
        <h3>${title}</h3>
        <div class="pick-tip">${side === 'mine' ? '点击我方一名角色' : '点击敌方一名角色'} · 也可以点下方取消</div>
        <div class="pick-row"></div>
        <button class="btn-ghost" id="pick-cancel">取 消</button>`;
      const row = $('.pick-row', layer);
      if (!units.length) {
        layer.querySelector('.pick-tip').textContent = '没有可选目标';
      }
      units.forEach((u, i) => {
        const c = el('div', 'pick-unit' + (side === 'enemy' ? ' enemy-side' : ''));
        c.style.animationDelay = i * 0.05 + 's';
        c.innerHTML = `
          <div class="pu-art" style="background-image:${artCss(u)}"></div>
          <div class="pu-name">${u.name}</div>
          <div class="pu-stat">生命 ${u.hp}/${u.maxHp} · 攻击 ${attackPower(u)}</div>`;
        c.onclick = () => { layer.remove(); SFX.click(); resolve(u); };
        row.appendChild(c);
      });
      $('#pick-cancel', layer).onclick = () => { layer.remove(); SFX.back(); resolve(null); };
      $('#stage').appendChild(layer);
      SFX.pickup();
    });
  },

  /** 暂停时点手牌：看详情，不出牌 */
  showHandDetail(h) {
    const art = (window.HAND_ART || {})[h.id];
    const layer = el('div', 'pick-layer');
    layer.innerHTML = `
      <div class="hd-card">
        <div class="hd-art"${art ? ` style="background-image:url('${art}')"` : ''}></div>
        <div class="hd-body">
          <h3>${h.name}</h3>
          <div class="hd-row"><b>对象</b>${h.obj || '—'}</div>
          <div class="hd-row"><b>条件</b>${h.cond || '—'}</div>
          <div class="hd-row"><b>效果</b>${h.text || '—'}</div>
        </div>
      </div>
      <button class="btn-ghost" id="hd-close">关 闭</button>`;
    layer.onclick = (e) => { if (e.target === layer) layer.remove(); };
    $('#hd-close', layer).onclick = () => { layer.remove(); SFX.back(); };
    $('#stage').appendChild(layer);
    SFX.click();
  },

  async playHand(h, node) {
    if (G.paused) { this.showHandDetail(h); return; }
    if (G.phase !== 'prep') { toast('当前阶段无法出牌'); return; }
    let target = null;
    const pickSide = this.needTarget(h);
    if (pickSide) {
      target = await this.pickUnitModal(pickSide, `【${h.name}】选择对象`);
      if (!target) return;
    }
    const op = h.ops[0];
    if (!target && (op.target === 'pick' || op.target === 'pickEnemy')) {
      target = await this.pickTarget(op.target === 'pick' ? 'mine' : 'enemy');
      if (!target) return;
    }
    SFX.buff();
    await playCardAnim(node);
    const allies = G.mine.roster.filter((u) => u.alive);
    const enemies = G.enemy.roster.filter((u) => u.alive);
    const ctx = this.makeCtx(target || allies[0], allies, enemies, target || allies[0]);
    for (const o of h.ops) {
      if (o.t === 'extra') {
        const t2 = target || allies[0];
        t2.actionsMax += o.n || 1;
        this.log(`${h.name}：${t2.name} 每回合行动机会 +${o.n || 1}`, 'heal');
        SFX.buff();
        continue;
      }
      const desc = runOp(o, { ...ctx, target: target || enemies[0] });
      this.log(`${h.name}：${desc}`, 'heal');
    }
    G.mine.hand = G.mine.hand.filter((x) => x !== h);
    this.renderHands();
    this.renderSide('mine');
    if (target) this.showDetail(target);
  },

  pickTarget(side) {
    return new Promise((resolve) => {
      toast(side === 'mine' ? '请点击我方一名角色' : '请点击敌方一名角色');
      const field = side === 'mine' ? $('#field-mine') : $('#field-enemy');
      $$('.bcard', field).forEach((c) => c.classList.add('targeted'));
      const handler = (e) => {
        const card = e.target.closest('.bcard');
        if (!card) return;
        cleanup();
        const list = side === 'mine' ? G.mine.roster : G.enemy.roster;
        resolve(list.find((u) => u.uid === card.dataset.uid) || null);
      };
      const cleanup = () => {
        $$('.bcard').forEach((c) => c.classList.remove('targeted'));
        field.removeEventListener('click', handler, true);
      };
      field.addEventListener('click', handler, true);
      setTimeout(() => { cleanup(); resolve(null); }, 6000);
    });
  },

  /* ================= 渲染 ================= */
  cardEl(u) {
    return document.querySelector(`.bcard[data-uid="${u.uid}"]`);
  },

  renderSide(side) {
    const box = side === 'mine' ? $('#field-mine') : $('#field-enemy');
    if (!box) return;
    const roster = G[side].roster;
    box.innerHTML = '';
    roster.forEach((u, i) => {
      const c = el('div', 'bcard');
      c.dataset.uid = u.uid;
      c.innerHTML = `
        <div class="bc-art" style="background-image:${artCss(u)}"></div>
        <div class="bc-hp">${u.hp}</div>
        <div class="bc-tags"></div>
        <div class="bc-plate">${u.name}<small>${u.rank > 1 ? u.rank + ' 阶' : '本体'}</small></div>
        <div class="bc-atk">${swordIcon()}<b>${attackPower(u)}</b></div>
        <div class="bc-order">${i + 1}</div>
        <div class="bc-actions">${u.actionsLeft}</div>`;
      if (!u.alive) c.classList.add('dead');
      box.appendChild(c);
      this.refreshCard(u);
    });
    if (side === 'mine' && this.selectedUnit) {
      const s = this.selectedUnit;
      $$('.bcard', box).forEach((c) => c.classList.toggle('selected-for-swap', c.dataset.uid === s.uid));
    }
  },

  /* 仅调试用：快速把阵营填满并塞两个后台角色 */
  debugFill() {
    const q = new URLSearchParams(location.search);
    let pool = shuffle(window.App.characters.filter((c) => c.img));
    const bq = q.get('bond');
    if (bq) {                                 // 调试：凑一组同羁绊角色（bond=1 取人数最多的羁绊）
      let want = bq;
      if (bq === '1' || bq === 'auto') {
        const cnt = {};
        window.App.characters.forEach((c) => {
          if (c.img) cnt[c.bond] = (cnt[c.bond] || 0) + 1;
        });
        want = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
      }
      pool = shuffle(window.App.characters.filter((c) => c.img && c.bond === want));
      if (!pool.length) pool = shuffle(window.App.characters.filter((c) => c.img));
      G.mine.roster = [];        // 调试模式下整队替换，保证同羁绊
      G.mine.bench = [];
    }
    const cat = q.get('cat');
    if (cat) {                                // 调试：按羁绊 id 凑一队成员
      const all = window.BONDS || [];
      const b = all.find((x) => String(x.id) === cat) || all.find((x) => x.name === cat);
      if (b && b.members && b.members.length) {
        pool = shuffle(window.App.characters.filter((c) => b.members.some(
          (m) => c.name === m || c.name.startsWith(m + '·'))));
        G.mine.roster = [];
        G.mine.bench = [];
      }
    }
    const nBench = Number(q.get('bench') || 2);
    while (G.mine.roster.length < MAX_ROSTER && pool.length) {
      G.mine.roster.push(makeUnit(pool.pop(), 'mine'));
    }
    while ((G.mine.bench || []).length < nBench && pool.length) {
      G.mine.bench.push(makeUnit(pool.pop(), 'mine'));
    }
    const joy = Number(q.get('joy') || 0);
    if (joy && G.mine.roster[0]) G.mine.roster[0].joy = joy;
    const sh = Number(q.get('shield') || 0);
    if (sh) G.mine.roster.forEach((u) => { u.shield = sh; });
    this.renderSide('mine');
    this.renderBench();
    this.renderHands();
    if (this._pickRender) this._pickRender();   // 调试：填充后刷新正在展示的选牌
    if (q.get('demo') === 'pick') this.pickUnitModal('enemy', '【演示】选择对象');
    if (q.get('demo') === 'hand') {
      const iv = setInterval(() => {
        const h0 = (G.mine.hand || [])[0];
        if (h0) { clearInterval(iv); this.showHandDetail(h0); }
      }, 400);
    }
    if (q.get('sim') === 'bench') {
      setTimeout(() => {
        const s = document.querySelector('.bench-slot');
        if (s) s.click();
        setTimeout(() => {
          const b = $('#btn-bench-in');
          if (b && !b.hidden) b.click();
        }, 420);
      }, 300);
    }
  },

  /* ---------------- 后台区（阵营满 4 后的备选角色） ---------------- */
  renderBench() {
    const box = $('#bench-mine');
    if (!box || !G.mine) return;
    const list = G.mine.bench || [];
    box.innerHTML = '';
    box.classList.toggle('has-bench', list.length > 0);
    if (!list.length) return;
    const tag = el('div', 'bench-tag', '后台');
    box.appendChild(tag);
    list.forEach((u) => {
      const sq = el('div', 'bench-slot');
      sq.dataset.uid = u.uid;
      sq.title = `${u.name} · 羁绊 ${this.bondCount(u)}\n（后台角色不参战、效果不生效，仅提供羁绊数）`;
      sq.innerHTML = `
        <div class="bs-face" style="background-image:${artCss(u)}"></div>
        <span class="bs-bond">${this.bondCount(u)}</span>`;
      if (G.selectedBench && G.selectedBench.uid === u.uid) sq.classList.add('sel');
      sq.onclick = () => this.selectBench(u);
      box.appendChild(sq);
    });
    this.updateBenchButton();
  },

  bondCount(unit) {
    if (!unit || !G.mine) return 0;
    const key = bondKey(unit);
    return [...G.mine.roster, ...(G.mine.bench || [])].filter((u) => bondKey(u) === key).length;
  },

  /* ---------------- 羁绊激发 ---------------- */
  bondsOf(side) {
    const units = side === 'mine'
      ? [...G.mine.roster, ...(G.mine.bench || [])]
      : G.enemy.roster;
    const out = [];
    const usedUnits = new Set();

    // ① 挂件羁绊：有成员表、且人数达到最低档
    (window.BONDS || []).forEach((b) => {
      if (!b.thresholds || !b.thresholds.length) return;
      // 有成员表就按名字匹配；没有就退化成「角色的羁绊字段等于羁绊名」
      const hit = units.filter((u) => {
        if (usedUnits.has(u.uid)) return false;
        if (b.members && b.members.length) {
          return b.members.some((m) => u.name === m || u.name.startsWith(m + '·'));
        }
        return bondKey(u) === b.name;
      });
      const minTh = b.span ? Math.min(...b.thresholds) : Math.min(...b.thresholds);
      if (hit.length < Math.max(1, minTh)) return;
      let tier = null;
      if (b.span) tier = Math.min(b.max, Math.max(minTh, hit.length));
      else tier = [...b.thresholds].reverse().find((t) => hit.length >= t) || null;
      if (!tier) return;
      const t = b.tiers[String(tier)] || { text: b.base, ops: [] };
      hit.forEach((u) => usedUnits.add(u.uid));
      out.push({
        name: b.name, count: hit.length, tier,
        tierLabel: b.span ? `${tier} 层` : `${tier} 人档`,
        effect: t.text || '', ops: t.ops || [], units: hit, catalog: true
      });
    });

    // ② 系列 / 本体羁绊（只计数，没有额外效果）
    const map = new Map();
    units.forEach((u) => {
      if (usedUnits.has(u.uid)) return;
      const k = bondKey(u);
      if (!k) return;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(u);
    });
    [...map.entries()].filter(([, arr]) => arr.length >= 2).forEach(([name, arr]) => {
      const tier = arr.length >= 4 ? 3 : arr.length - 1;
      out.push({
        name, count: arr.length, tier,
        tierLabel: `${tier} 阶`, effect: '', ops: [], units: arr, catalog: false
      });
    });
    return out.sort((a, b) => b.count - a.count);
  },

  /** 把羁绊的档位效果套到成员身上（战斗开始时调用一次） */
  applyBondEffects(side) {
    const bonds = this.bondsOf(side);
    bonds.filter((b) => b.ops && b.ops.length).forEach((b) => {
      b.units.forEach((u) => {
        b.ops.forEach((o) => {
          switch (o.t) {
            case 'atk': u.buffAtk += o.n; break;
            case 'less': u.buffLess += o.n; break;
            case 'shield': u.shield += o.n; break;
            case 'hp': u.maxHp += o.n; u.hp = Math.min(u.maxHp, u.hp + o.n); break;
            case 'actions': u.actionsMax += o.n; u.actionsLeft += o.n; break;
            case 'thorns': u.thorns += o.n; break;
            case 'lethal': u.bondLethal += o.n; break;
            case 'aoe': u.bondAoe = 1; break;
            case 'healOnHit': u.healOnHit += o.n; break;
            case 'shieldup': u.shieldUp += o.n; break;
            case 'heal': healUnit(u, o.n); break;
            default: break;
          }
        });
      });
      this.log(`【羁绊】${b.name}（${b.tierLabel}）生效：${(b.effect || '').slice(0, 42)}`, 'hl');
    });
  },

  async showBonds() {
    const mine = this.bondsOf('mine');
    const foe = this.bondsOf('enemy');
    document.documentElement.dataset.bonds = `${mine.length}/${foe.length}`;
    if (!mine.length && !foe.length) return;

    const layer = el('div', 'bond-layer');
    const colHtml = (title, list, cls) => `
      <div class="bond-col">
        <h4>${title}</h4>
        ${list.length ? list.map((b, i) => `
          <div class="bond-item ${cls}" style="animation-delay:${0.12 * i}s">
            <div class="bi-row">
              <span class="bi-name">${b.name}</span>
              <span class="bi-tier">${b.tierLabel || b.tier}</span>
              <span class="bi-mem">${b.units.slice(0, 4).map((u) => u.name).join('、')}${b.units.length > 4 ? '…' : ''}</span>
            </div>
            ${b.effect ? `<div class="bi-eff">${b.effect.slice(0, 46)}</div>` : ''}
          </div>`).join('')
          : '<div class="bond-empty">无羁绊</div>'}
      </div>`;
    layer.innerHTML = `
      <div class="bond-title">羁 绊 激 发</div>
      <div class="bond-cols">
        ${colHtml('我 方', mine, '')}
        ${colHtml('对 方', foe, 'foe')}
      </div>
      <div class="bond-hint">点击任意处继续</div>`;
    $('#stage').appendChild(layer);
    SFX.levelup();

    await new Promise((resolve) => {
      let done = false;
      const fin = () => { if (done) return; done = true; resolve(); };
      layer.addEventListener('pointerdown', fin);
      setTimeout(fin, 2600);
    });
    layer.style.transition = 'opacity .28s';
    layer.style.opacity = '0';
    await wait(300);
    layer.remove();
  },

  selectBench(u) {
    if (G.phase !== 'prep') { toast('只有备战阶段才能换人'); return; }
    G.selectedBench = (G.selectedBench && G.selectedBench.uid === u.uid) ? null : u;
    SFX.click();
    this.renderBench();
    this.updateBenchButton();
  },

  updateBenchButton() {
    const b = $('#btn-bench-in');
    if (b) b.hidden = !(G.phase === 'prep' && !!G.selectedBench);
  },

  async bringInFromBench() {
    const u = G.selectedBench;
    if (!u || G.phase !== 'prep') return;
    const bi = (G.mine.bench || []).indexOf(u);
    if (bi < 0) return;
    if (!G.mine.roster.length) return;

    // 弹出选择界面：由玩家决定替换哪一个出战角色
    const ri = await this.chooseRosterSlot(u);
    if (ri < 0) return;
    const out = G.mine.roster[ri];
    if (!out) return;

    G.mine.roster[ri] = u;
    G.mine.bench[bi] = out;
    G.selectedBench = null;
    SFX.slot();
    this.renderSide('mine');
    this.renderBench();
    this.updateBenchButton();
    this.log(`后台「${u.name}」替换了 ${ri + 1} 号位的「${out.name}」`, 'hl');
    toast(`「${u.name}」替换了 ${ri + 1} 号位的「${out.name}」`);
  },

  /** 上场前选择要换下谁 */
  chooseRosterSlot(benchUnit) {
    return new Promise((resolve) => {
      const layer = $('#modal-layer');
      const panel = $('#modal-panel');
      panel.innerHTML = `
        <h3>选择被替换的角色</h3>
        <div class="m-sub">「${benchUnit.name}」上场 · 选择要换下的出战角色</div>
        <div class="char-grid" id="swap-grid"></div>
        <div class="modal-actions"><button class="btn-ghost" data-cancel>取消</button></div>`;
      const grid = $('#swap-grid', panel);
      G.mine.roster.forEach((u, i) => {
        const c = el('div', 'charcard');
        c.innerHTML = `
          <div class="cc-art" style="background-image:${artCss(u)}"></div>
          <div class="cc-shade"></div>
          <div class="cc-pos">${i + 1} 号位</div>
          <div class="cc-name">${u.name}</div>
          <div class="cc-stats"><span class="hp"><i></i>${u.maxHp}</span></div>`;
        c.onclick = () => { layer.hidden = true; SFX.click(); resolve(i); };
        grid.appendChild(c);
      });
      panel.querySelector('[data-cancel]').onclick = () => {
        SFX.back();
        layer.hidden = true;
        resolve(-1);
      };
      layer.hidden = false;
      layer.onpointerdown = (ev) => {
        if (ev.target === layer) { layer.hidden = true; resolve(-1); }
      };
      if (window.__DEV_AUTO__) {
        setTimeout(() => grid.firstElementChild?.click(), 3000);
      }
    });
  },

  refreshCard(u) {
    const c = this.cardEl(u);
    if (!c) return;
    $('.bc-hp', c).textContent = u.hp;
    const atkEl = $('.bc-atk b', c);
    if (atkEl) atkEl.textContent = attackPower(u);
    $('.bc-actions', c).textContent = u.actionsLeft;
    $('.bc-actions', c).classList.toggle('none', u.actionsLeft <= 0);
    c.classList.toggle('dead', !u.alive);
    c.classList.toggle('has-shield', (u.shield || 0) > 0);
    const tags = [];
    if (u.shield > 0) tags.push(`<div class="bc-tag buff">盾 ${u.shield}</div>`);
    for (const [k, v] of Object.entries(u.stacks)) {
      tags.push(`<div class="bc-tag ${v.tick ? 'debuff' : 'buff'}">${stackLabel(k)} ${v.n}</div>`);
    }
    if (u.thorns) tags.push(`<div class="bc-tag buff">反 ${u.thorns}</div>`);
    if (u.summons.length) {
      u.summons.filter((s) => s.hp > 0).forEach((s) => tags.push(`<div class="bc-tag buff">${s.name} ${s.hp}</div>`));
    }
    $('.bc-tags', c).innerHTML = tags.slice(0, 4).join('');
  },

  setActive(side, unit) {
    $$('.bcard', side === 'mine' ? $('#field-mine') : $('#field-enemy'))
      .forEach((c) => c.classList.toggle('active', !!unit && c.dataset.uid === unit.uid));
  },

  updateHud() {
    $('#hud-round').textContent = G.round;
    $('#sc-win').textContent = G.wins;
    $('#sc-lose').textContent = G.losses;
  },

  /* ================= 战报 ================= */
  clearLog() { $('#bt-log').innerHTML = ''; },
  log(text, cls = '') {
    const box = $('#bt-log');
    if (!box) return;
    const d = el('div', cls, text);
    box.prepend(d);
    while (box.children.length > 14) box.lastChild.remove();
  },

  /* ================= 战斗上下文 ================= */
  makeCtx(target, allies, enemies, actor) {
    return {
      actor: actor || target,
      target,
      allies,
      enemies,
      dmgFx: (u, res) => {
        this.refreshCard(u);
        hitAnim(this.cardEl(u), res);
        this.log(`${u.name} 受到 ${res.dmg} 点伤害`, 'dmg');
      },
      healFx: (list) => {
        list.filter(Boolean).forEach((u) => {
          this.refreshCard(u);
          healAnim(this.cardEl(u), 1);
        });
      },
      shieldFx: (u) => { this.refreshCard(u); shieldAnim(this.cardEl(u), 1); },
      summonFx: (u) => { this.refreshCard(u); SFX.shield(); },
      stackFx: (u) => { this.refreshCard(u); SFX.debuff(); }
    };
  },

  /* ================= 战斗主循环 ================= */
  async onFightStart() { },

  async fight() {
    G.phase = 'fight';
    this.log('⚔ 战斗开始', 'hl');
    for (const side of ['mine', 'enemy']) {
      for (const u of G[side].roster) {
        if (u.asc.includes('shield')) u.shield += 2;
      }
    }
    // 羁绊激发动画（我方 / 对方，有羁绊才播），随即结算羁绊效果
    // 包一层 try：任何一条羁绊出错都不许把整场战斗卡死
    try {
      await this.showBonds();
      this.applyBondEffects('mine');
      this.applyBondEffects('enemy');
    } catch (err) {
      console.error('[羁绊]', err);
      document.documentElement.dataset.bondErr = String((err && err.message) || err);
    }

    // 场地牌：战斗开始时立即生效
    const mf = (G.mine.fields || [])[0];
    const ef = (G.enemy.fields || [])[0];
    try {
      if (mf) { this.log(`【场地】${mf.text}`, 'hl'); this.runFieldStart(mf, 'mine'); }
      if (ef) { this.log(`【对方场地】${ef.text}`, 'hl'); this.runFieldStart(ef, 'enemy'); }
    } catch (err) {
      console.error('[场地]', err);
      document.documentElement.dataset.fieldErr = String((err && err.message) || err);
    }
    this.renderSide('mine');
    this.renderSide('enemy');
    // 调试：把己方做成 1 血纸人，用来复现「角色阵亡后卡死」
    if (new URLSearchParams(location.search).get('die')) {
      G.mine.roster.forEach((u) => { u.maxHp = 1; u.hp = 1; u.atk = 1; u.buffAtk = 0; });
      document.documentElement.dataset.die = '1';
      this.renderSide('mine');
    }
    await wait(700 / G.speed);

    let roundNo = 1;
    let turn = 'mine';

    while (this.aliveCount('mine') > 0 && this.aliveCount('enemy') > 0) {
      if (G.aborted) return;
      // ---- 回合开始 ----
      for (const side of ['mine', 'enemy']) {
        G[side].front = 0;
        for (const u of G[side].roster) {
          if (!u.alive) continue;
          u.actionsLeft = u.actionsMax;
          if (u.asc.includes('shield')) u.shield += 1;
        }
      }
      // 出战角色回到 1 号位
      for (const side of ['mine', 'enemy']) {
        const r = G[side].roster;
        const first = r.find((u) => u.alive);
        if (first) {
          const i = r.indexOf(first);
          if (i !== 0) { r.splice(i, 1); r.unshift(first); }
        }
        this.renderSide(side);
      }
      this.log(`—— 第 ${roundNo} 回合 ——`, 'hl');
      setSpeed(G.speed);
      const t = await roundToast(`第 ${roundNo} 回合`);
      t?.remove();

      // ---- 回合内交替行动 ----
      const ended = { mine: false, enemy: false };
      let firstToEnd = null;
      let guard = 0;
      while (guard++ < 600) {
        if (G.aborted) return;
        if (this.aliveCount('mine') <= 0 || this.aliveCount('enemy') <= 0) break;
        if (ended.mine && ended.enemy) break;
        await this.waitIfPaused();
        if (ended[turn]) { turn = otherSide(turn); continue; }

        const found = this.nextActor(turn);
        if (!found) {
          ended[turn] = true;
          if (!firstToEnd) { firstToEnd = turn; this.log(`${turn === 'mine' ? '我方' : '对手'} 宣布本回合结束`); }
          turn = otherSide(turn);
          await wait(180 / G.speed);
          continue;
        }
        if (found.switched) {
          G[turn].front = G[turn].roster.indexOf(found.unit);
          this.setActive(turn, found.unit);
          this.log(`${found.unit.name} 接替出战`);
          SFX.turn();
          turn = otherSide(turn);
          await wait(320 / G.speed);
          continue;
        }
        try {
          await this.doAction(found.unit, turn);
        } catch (err) {
          console.error('[行动]', err);
          document.documentElement.dataset.actionErr = String((err && err.message) || err);
          this.log(`⚠ ${found.unit.name} 的行动结算出错，已跳过`, 'dmg');
        }
        found.unit.actionsLeft = Math.max(0, found.unit.actionsLeft - 1);
        this.refreshCard(found.unit);
        if (found.unit.actionsLeft <= 0) {
          this.log(`${found.unit.name} 本回合行动次数已用完`);
        }
        turn = otherSide(turn);
        await wait(140 / G.speed);
        // 每次行动后立刻结算死亡，避免「血量归零但还在行动」的角色继续占回合
        this.checkDeaths();
      }

      // ---- 回合结束结算 ----
      const evs = tickRoundEnd([...G.mine.roster, ...G.enemy.roster]);
      for (const ev of evs) {
        if (ev.unit.hp <= 0) continue;
        const r = dealDamage(ev.unit, ev.dmg || ev.periodic || 1, { isTrue: true });
        this.refreshCard(ev.unit);
        hitAnim(this.cardEl(ev.unit), r);
        this.log(`${ev.unit.name} 的「${ev.key || ev.summon}」结算 ${r.dmg} 点`, 'dmg');
        await wait(420 / G.speed);
      }

      this.checkDeaths();
      turn = firstToEnd || (roundNo % 2 === 0 ? 'enemy' : 'mine');
      roundNo++;
      if (roundNo > 40) break;
    }

    await this.endRound();
  },

  nextActor(side) {
    const roster = G[side].roster;
    const cur = roster[G[side].front] || roster.find((u) => u.alive);
    if (!cur) return null;
    if (cur.alive && cur.actionsLeft > 0) return { unit: cur, switched: false };
    const ci = roster.indexOf(cur);
    for (let i = 1; i <= roster.length; i++) {
      const u = roster[(ci + i) % roster.length];
      if (u.alive && u.actionsLeft > 0) return { unit: u, switched: true };
    }
    return null;
  },

  frontOf(side) {
    const r = G[side].roster;
    return r.find((u) => u.alive) || null;
  },

  async doAction(actor, side) {
    await this.waitIfPaused();
    const foe = otherSide(side);
    let target = G[foe].roster[G[foe].front];
    if (!target || !target.alive) target = this.frontOf(foe);
    // 嘲讽：敌方只能攻击嘲讽角色
    const taunt = G[foe].roster.find((u) => u.alive && u.taunt);
    if (taunt) target = taunt;
    if (!target) return;

    this.setActive(side, actor);
    this.log(`${actor.name} 发起攻击 → ${target.name}`, 'hl');

    const aEl = this.cardEl(actor);
    const tEl = this.cardEl(target);
    if (!aEl || !tEl) return;

    // 攻击动作
    await attackAnim(aEl, tEl);

    // 基础伤害
    const raw = attackPower(actor);
    const res = dealDamage(target, raw);
    hitAnim(tEl, res);
    this.refreshCard(target);
    this.log(`${target.name} 受到 ${res.dmg} 点伤害`, 'dmg');
    if (res.deadSummon) this.log(`召唤物「${res.deadSummon}」被击碎`);
    if (res.saved) {
      FX.floatOn(tEl, '不死', 'heal');
      this.log(`${target.name} 触发【不死留血】，留 1 点生命`, 'heal');
    }

    // 羁绊：造成伤害后回血
    if (actor.healOnHit > 0 && actor.alive) {
      const h = healUnit(actor, actor.healOnHit);
      if (h > 0) {
        this.refreshCard(actor);
        FX.healAnim(aEl, h);
      }
    }
    // 羁绊：攻击变群攻
    if (actor.bondAoe) {
      const spread = Math.max(1, Math.round(raw * 0.5));
      for (const e of G[foe].roster.filter((x) => x.alive && x !== target)) {
        const r2 = dealDamage(e, spread);
        this.refreshCard(e);
        FX.hitAnim(this.cardEl(e), r2);
        this.log(`群攻波及 ${e.name}，受到 ${r2.dmg} 点伤害`, 'dmg');
      }
    }
    await wait(390 / G.speed);

    // 反击
    if (target.alive && target.thorns > 0) {
      const r = dealDamage(actor, target.thorns, { isTrue: true });
      hitAnim(aEl, r);
      this.refreshCard(actor);
      this.log(`${target.name} 反击 ${target.thorns} 点`, 'dmg');
      await wait(420 / G.speed);
    }

    // 技能效果
    for (const op of actor.ops) {
      await this.waitIfPaused();
      const cur = G[foe].roster.find((u) => u.alive && u.taunt) || (target.alive ? target : this.frontOf(foe));
      await this.resolveOp(op, actor, cur, side);
      if (this.aliveCount('mine') <= 0 || this.aliveCount('enemy') <= 0) break;
    }

    this.checkDeaths();
    this.setActive(side, null);
  },

  async resolveOp(op, actor, target, side) {
    const aEl = this.cardEl(actor);
    const allies = G[side].roster.filter((u) => u.alive);
    const enemies = G[otherSide(side)].roster.filter((u) => u.alive);
    if (!enemies.length) return;

    flash(aEl);
    const desc = describeOp(op, actor, target);
    popup(actor.name, desc);
    this.log(`【${actor.name}】${desc}`, 'hl');
    await wait(250 / G.speed);

    const ctx = this.makeCtx(target, allies, enemies, actor);
    ctx.target = target;
    runOp(op, ctx);
    for (const u of [...G.mine.roster, ...G.enemy.roster]) this.refreshCard(u);
    await wait(420 / G.speed);
  },

  checkDeaths() {
    for (const side of ['mine', 'enemy']) {
      for (const u of G[side].roster) {
        if (u.hp <= 0 && u.alive) {
          u.alive = false;
          u.hp = 0;
          const c = this.cardEl(u);
          if (c) c.classList.add('dead');
          this.log(`${u.name} 倒下了`, 'dmg');
          SFX.debuff();
        }
      }
    }
  },

  aliveCount(side) {
    return G[side].roster.filter((u) => u.alive).length;
  },

  async endRound() {
    const mineAlive = this.aliveCount('mine');
    const foeAlive = this.aliveCount('enemy');
    const win = mineAlive > 0 && foeAlive === 0;
    if (win) G.wins++; else if (mineAlive === 0) G.losses++;
    this.updateHud();
    await banner(win ? '本 局 胜 利' : '本 局 失 利', 1500);
    if (win) SFX.win(); else SFX.lose();

    // 胜利 → 记录「本局阵容」，后续大对局同局数的对手有概率直接复用
    if (win) this.recordLineup();

    // 关末：愉悦值结算（有愉悦值的角色可以从卡池里再挑几张）
    this.renderBench();
    await this.joyPhase();

    // 大对局终局判定
    if (G.losses >= 3) return this.showResult(false);
    if (G.wins >= 4) return this.showResult(true);
    if (G.round >= TOTAL_ROUNDS) return this.showResult(G.wins > G.losses);

    G.round++;
    await this.showRoundSummary(win);
    await this.beginRound();
  },

  /* ---------------- 阵容记录 ---------------- */
  recordLineup() {
    const arr = loadLineups();
    arr.push({
      key: 'you' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      round: G.round,
      src: 'player',
      at: Date.now(),
      // 出战角色：生命 / 攻击 / 阶数 / 每回合行动数
      roster: G.mine.roster.map((u) => ({
        defId: u.defId, atk: u.atk, maxHp: u.maxHp,
        rank: u.rank || 1, actionsMax: u.actionsMax || 1
      })),
      // 后台角色
      bench: G.mine.bench.map((u) => ({
        defId: u.defId, atk: u.atk, maxHp: u.maxHp, rank: u.rank || 1
      })),
      // 该局增益：手牌 + 场地
      hand: G.mine.hand.map((h) => h.id),
      fields: (G.mine.fields || []).map((f) => f.id)
    });
    const before = arr.length;
    saveLineups(arr);
    const dropped = Math.max(0, before - LINEUP_MAX);
    this.log(`已记录本局构筑（${G.mine.roster.length} 出战 / ${G.mine.bench.length} 后台 / `
      + `${G.mine.hand.length} 增益）${dropped ? '，池已满，挤掉最旧的 ' + dropped + ' 条' : ''}`, 'hl');
  },

  /* ---------------- 愉悦值结算 ---------------- */
  async joyPhase() {
    const list = G.mine.roster.filter((u) => (u.joy || 0) > 0);
    if (!list.length) return;
    let total = 0;
    for (const u of list) {
      if (G.aborted) return;
      const picks = Math.min(3, 1 + Math.floor((Math.max(1, u.joy) - 1) / 3));
      for (let i = 0; i < picks && total < 5; i++) {
        const opt = await this.showPick({
          title: `愉悦值 · ${u.name}`,
          options: this.rollHandOptions(3),
          regen: () => this.rollHandOptions(3),
          note: `愉悦值 ${u.joy} · 还可挑选 ${picks - i} 张`
        });
        if (!opt) return;
        await this.applyPick(opt);
        total++;
      }
    }
    if (total) {
      this.log(`愉悦值结算：额外获得 ${total} 张手牌`, 'heal');
      const el0 = document.documentElement;
      el0.dataset.joy = String((Number(el0.dataset.joy) || 0) + total);
    }
  },

  rollHandOptions(n = 3) {
    const owned = new Set(G.mine.hand.map((h) => h.id));
    let pool = window.App.cards.hand.filter((h) => !owned.has(h.id));
    if (!pool.length) pool = window.App.cards.hand.slice();
    return shuffle(pool).slice(0, n).map((d) => ({ type: 'hand', def: d }));
  },

  showRoundSummary(win) {
    return new Promise((resolve) => {
      const layer = $('#modal-layer');
      const panel = $('#modal-panel');
      panel.innerHTML = `
        <h3>${win ? '本局胜利' : '本局失利'}</h3>
        <div class="m-sub">比分 ${G.wins} : ${G.losses} · 即将进入第 ${G.round} 局</div>
        <div class="modal-actions"><button class="btn-primary" data-ok>进入下一局</button></div>`;
      panel.querySelector('[data-ok]').onclick = () => {
        SFX.click();
        layer.hidden = true;
        resolve();
      };
      layer.hidden = false;
      if (window.__DEV_AUTO__) setTimeout(() => panel.querySelector('[data-ok]')?.click(), 800);
    });
  },

  async showResult(win) {
    G.phase = 'end';
    $('#result-layer').hidden = false;
    const t = $('#result-title');
    t.textContent = win ? '胜 利' : '失 利';
    t.classList.toggle('lose', !win);
    $('#result-sub').textContent = `最终比分 ${G.wins} : ${G.losses}`;
    win ? SFX.win() : SFX.lose();
  },

  /* ================= 暂停 ================= */
  togglePause(force) {
    if (G.phase !== 'fight' && G.phase !== 'prep') return;
    G.paused = force !== undefined ? force : !G.paused;
    $('#pause-layer').hidden = !G.paused;
    SFX.click();
  },

  async waitIfPaused() {
    while (G.paused) {
      // 自愈：暂停层被别的流程关掉了，就别再等了（否则整场战斗永远停在这）
      const pl = $('#pause-layer');
      if (!pl || pl.hidden) { G.paused = false; break; }
      await wait(120);
    }
  },

  hideLayers() {
    $('#pause-layer').hidden = true;
    $('#result-layer').hidden = true;
    $('#modal-layer').hidden = true;
    $('#pick-phase').hidden = true;
    $('#prep-bar').hidden = true;
    $('#detail-card').hidden = true;
  },

  async quit() {
    G.paused = false;
    G.aborted = true;
    this.hideLayers();
    G.phase = 'idle';
    await this.onExit?.();
  }
};

/* ==========================================================================
   辅助
   ========================================================================== */
function describeOp(op, actor, target) {
  const t = target?.name || '目标';
  switch (op.t) {
    case 'push': return op.who === 'allEnemy' ? '敌方全体行动值 -1' : `${t} 行动值 -1`;
    case 'pushSelf': return '自身行动值 -1';
    case 'heal': return op.who === 'allAlly' ? `我方全体回复 ${op.n} 点生命` : `回复 ${op.n} 点生命`;
    case 'shield': return `获得 ${op.n} 点护盾`;
    case 'true': return `对 ${t} 造成 ${op.n} 点真实伤害`;
    case 'aoe': return `对敌方全体造成 ${op.n} 点伤害`;
    case 'summon': return `召唤「${op.name}」`;
    case 'stack': return op.who === 'self' ? `自身叠 1 层「${stackLabel(op.key)}」` : `${t} 叠 1 层「${stackLabel(op.key)}」`;
    case 'atk': return op.who === 'allAlly' ? '我方全体本关伤害 +1' : '本关伤害 +1';
    case 'less': return op.who === 'allAlly' ? '我方全体本关受伤 -1' : '本关受到伤害 -1';
    case 'maxhp': return '生命上限 +2';
    case 'immune': return '免疫下一次减益';
    case 'extra': return `额外获得 ${op.n} 次行动机会`;
    case 'thorns': return '获得反击';
    case 'cleanse': return '解除自身减益';
    case 'steal': return `剥夺 ${t} 的一个增益`;
    case 'selfdmg': return `自伤 ${op.n} 点`;
    case 'multi': return '追加一次攻击';
    case 'taunt': return '进入嘲讽';
    default: return '效果结算';
  }
}

function highlight(text) {
  return (text || '')
    .replace(/「([^」]+)」/g, '<span class="kw">「$1」</span>')
    .replace(/(\d+)\s*点/g, '<span class="kw">$1 点</span>');
}
