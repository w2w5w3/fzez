/* ==========================================================================
   model.js —— 角色实例、技能效果（op）执行、伤害结算
   所有数值按定稿 107 条的降档封顶规则（层数≤3、加伤≤+3、回血≤2）
   ========================================================================== */
const STACK_CAP = 3;
/* 定稿基准：所有角色「造成一点伤害」，卡图上的攻击力数值不参与战斗计算。
   注意：攻击力不设上限，强化/增益可以一直累加。 */
const BASE_ATK = 1;

/* ---------------- 角色实例 ---------------- */
function makeUnit(def, side) {
  return {
    uid: uid('u'),
    defId: def.id,
    name: def.name,
    sub: def.sub || '',
    bond: def.bond || '',
    img: def.img,
    face: def.face,
    text: def.text,
    ops: def.ops || [],
    side,
    baseMaxHp: def.hp,
    baseAtk: BASE_ATK,
    maxHp: def.hp,
    hp: def.hp,
    atk: BASE_ATK,         // 本体攻击力：固定 1 点（升格/强化在此之上加算）
    buffAtk: 0,            // 本关伤害 +N（手牌/效果）
    buffLess: 0,           // 本关受伤 -N
    shield: 0,
    actionsMax: def.actions || 1,
    actionsLeft: def.actions || 1,
    extraQueued: 0,
    alive: true,
    stacks: {},            // {key:{n,max,tick}}
    marks: {},             // 仅展示用的状态文字
    summons: [],
    picks: 0,              // 被选为“已有角色卡”的次数
    joy: 0,                // 愉悦值（整场不清零，关末用于额外选卡）
    rank: 1,               // 升格阶数 1..3
    asc: [],               // 升格时选择的额外增益
    immune: 0,
    thorns: 0,
    taunt: false,
    hasActed: false,
    // —— 羁绊效果用的运行时字段 ——
    bondLethal: 0,     // 濒死不死次数
    shieldUp: 0,       // 护盾强效：带盾时额外抵挡
    bondAoe: 0,        // 攻击变群攻
    healOnHit: 0       // 造成伤害后回血
  };
}

function copyUnitForBattle(u) {
  return {
    ...u,
    hp: u.maxHp,
    shield: 0,
    buffAtk: 0,
    buffLess: 0,
    actionsLeft: u.actionsMax,
    alive: true,
    stacks: {},
    summons: [],
    immune: 0,
    thorns: 0,
    taunt: false,
    hasActed: false,
    bondLethal: 0,
    shieldUp: 0,
    bondAoe: 0,
    healOnHit: 0
  };
}

/* ---------------- 攻击力 ----------------
   以定稿「造成一点伤害」为主：基础 1 点，卡图上的攻击力不参与计算。
   加成来源：本体攻击力（升格/选牌 +atk）、本关加伤 buffAtk、增伤层数 atkUp。
   不设上限。
   ------------------------------------------ */
function attackPower(u) {
  const d = (u.atk || BASE_ATK) + (u.buffAtk || 0) + (u.stacks.atkUp?.n || 0);
  return Math.max(1, Math.round(d));
}

/** 受击减免：先算易伤/减伤，再吃护盾 */
function mitigate(defender, raw, isTrue) {
  if (isTrue) return { dmg: raw, absorbed: 0 };
  let d = raw + (defender.stacks.vuln?.n || 0);
  d -= defender.buffLess || 0;
  d = Math.max(1, Math.round(d));
  let absorbed = 0;
  if (defender.shield > 0) {
    // 护盾强效：带盾时每点额外抵挡 1 点
    d = Math.max(0, d - (defender.shieldUp || 0));
    absorbed = Math.min(defender.shield, d);
    defender.shield -= absorbed;
    d -= absorbed;
  }
  return { dmg: Math.max(0, d), absorbed };
}

/* ---------------- 伤害 / 治疗 ---------------- */
function dealDamage(target, raw, { isTrue = false } = {}) {
  if (!target) return { dmg: 0, absorbed: 0 };
  // 召唤物承伤
  if (!isTrue && target.summons?.length) {
    const s = target.summons.find((x) => x.hp > 0);
    if (s) {
      const dmg = Math.max(1, Math.round(raw));
      s.hp -= dmg;
      return { dmg, absorbed: 0, bySummon: s.name, deadSummon: s.hp <= 0 ? s.name : null };
    }
  }
  const { dmg, absorbed } = mitigate(target, raw, isTrue);
  target.hp = clamp(target.hp - dmg, 0, target.maxHp);
  // 羁绊「不死留血」：本关首次致命时留 1 血
  if (target.hp <= 0 && (target.bondLethal || 0) > 0) {
    target.bondLethal--;
    target.hp = 1;
    return { dmg, absorbed, saved: true };
  }
  const dead = target.hp <= 0;
  if (dead) target.alive = false;
  return { dmg, absorbed, dead };
}

function healUnit(target, n) {
  const before = target.hp;
  target.hp = clamp(target.hp + n, 0, target.maxHp);
  return target.hp - before;
}

function addShield(target, n) {
  target.shield += n;
  return n;
}

function addStack(target, key, n, max = STACK_CAP, tick = false) {
  if (!target.stacks[key]) target.stacks[key] = { n: 0, max, tick };
  const st = target.stacks[key];
  st.n = Math.min(max, st.n + n);
  return st.n;
}

/* ---------------- op 执行 ----------------
   ctx = { actor, target, allies, enemies, field, log(), popup(), fx() }
   op 形如 { t:'push', n:1, who:'target' }
   返回一句话描述，供左上弹窗 / 战报使用
   ---------------------------------------- */
function runOp(op, ctx) {
  const { actor, target, enemies, allies } = ctx;
  const nameOf = (u) => u?.name || '';
  switch (op.t) {
    case 'push': {
      const list = op.who === 'allEnemy' ? enemies : op.who === 'self' ? [actor] : [target || enemies[0]];
      list.filter((u) => u?.alive).forEach((u) => {
        u.actionsLeft = Math.max(0, u.actionsLeft - (op.n || 1));
      });
      return `${op.who === 'allEnemy' ? '敌方全体' : nameOf(list[0])} 行动值 -${op.n || 1}`;
    }
    case 'pushSelf': {
      actor.actionsLeft = Math.max(0, actor.actionsLeft - (op.n || 1));
      return `${actor.name} 行动值 -${op.n || 1}`;
    }
    case 'heal': {
      const list = op.who === 'allAlly' ? allies : [actor];
      let sum = 0;
      list.filter((u) => u?.alive).forEach((u) => { sum += healUnit(u, op.n || 1); });
      ctx.healFx?.(list);
      return `${op.who === 'allAlly' ? '我方全体' : actor.name} 回复 ${sum} 点生命`;
    }
    case 'shield': {
      addShield(actor, op.n || 1);
      ctx.shieldFx?.(actor);
      return `${actor.name} 获得 ${op.n || 1} 点护盾`;
    }
    case 'true': {
      const t = target || enemies[0];
      const r = dealDamage(t, op.n || 1, { isTrue: true });
      ctx.dmgFx?.(t, r, true);
      return `对 ${t.name} 造成 ${op.n || 1} 点真实伤害`;
    }
    case 'aoe': {
      let txt = [];
      enemies.filter((u) => u.alive).forEach((e) => {
        const r = dealDamage(e, op.n || 1);
        ctx.dmgFx?.(e, r);
        txt.push(`${e.name} -${r.dmg}`);
      });
      return `对敌方全体造成 ${op.n || 1} 点伤害（${txt.join('、')}）`;
    }
    case 'summon': {
      if (actor.summons.length >= 3) return `${actor.name} 的召唤位已满`;
      actor.summons.push({ name: op.name, hp: op.hp || 3, maxHp: op.hp || 3 });
      ctx.summonFx?.(actor, op.name);
      return `${actor.name} 召唤「${op.name}」`;
    }
    case 'stack': {
      // 「愉悦」不占 3 层封顶，单独记在 joy 上
      if (op.key === '愉悦') {
        const who = op.who === 'self' ? actor : (target || actor);
        who.joy = (who.joy || 0) + (op.n || 1);
        ctx.stackFx?.(who, '愉悦', who.joy);
        return `${who.name} 愉悦值 +${op.n || 1}（当前 ${who.joy}）`;
      }
      const who = op.who === 'self' ? actor : op.who === 'allEnemy' ? null : (target || actor);
      if (who === null) {
        enemies.filter((u) => u.alive).forEach((e) => addStack(e, op.key, op.n || 1, op.max || STACK_CAP, op.tick));
        return `敌方全体叠 ${op.n || 1} 层「${op.key}」`;
      }
      const st = addStack(who, op.key, op.n || 1, op.max || STACK_CAP, op.tick);
      ctx.stackFx?.(who, op.key, st);
      return `${who.name} 叠至 ${st} 层「${op.key}」`;
    }
    case 'joy': {
      actor.joy = (actor.joy || 0) + (op.n || 1);
      ctx.stackFx?.(actor, '愉悦', actor.joy);
      return `${actor.name} 愉悦值 +${op.n || 1}（当前 ${actor.joy}）`;
    }
    case 'atk': {
      const list = op.who === 'allAlly' ? allies : [actor];
      list.filter((u) => u?.alive).forEach((u) => { u.buffAtk = Math.min(3, u.buffAtk + (op.n || 1)); });
      return `${op.who === 'allAlly' ? '我方全体' : actor.name} 本关伤害 +${op.n || 1}`;
    }
    case 'less': {
      const list = op.who === 'allAlly' ? allies : [actor];
      list.filter((u) => u?.alive).forEach((u) => { u.buffLess = Math.min(3, u.buffLess + (op.n || 1)); });
      return `${op.who === 'allAlly' ? '我方全体' : actor.name} 本关受到伤害 -${op.n || 1}`;
    }
    case 'maxhp': {
      const list = op.who === 'allAlly' ? allies : [actor];
      list.filter((u) => u?.alive).forEach((u) => {
        u.maxHp += op.n || 1;
        healUnit(u, op.n || 1);
      });
      return `${op.who === 'allAlly' ? '我方全体' : actor.name} 生命上限 +${op.n || 1}`;
    }
    case 'immune': {
      actor.immune += op.n || 1;
      return `${actor.name} 获得 ${op.n || 1} 次效果免疫`;
    }
    case 'extra': {
      actor.actionsLeft += op.n || 1;
      actor.extraQueued += op.n || 1;
      return `${actor.name} 额外获得 ${op.n || 1} 次行动机会`;
    }
    case 'thorns': {
      actor.thorns += op.n || 1;
      return `${actor.name} 获得 ${op.n || 1} 点反击`;
    }
    case 'cleanse': {
      const before = Object.keys(actor.stacks).length;
      actor.stacks = {};
      return `${actor.name} 解除了 ${before} 个减益状态`;
    }
    case 'steal': {
      const t = target || enemies[0];
      actor.buffAtk = Math.min(3, actor.buffAtk + Math.max(1, t.buffAtk || 1));
      t.buffAtk = 0;
      return `${actor.name} 剥夺了 ${t.name} 的 1 个增益`;
    }
    case 'selfdmg': {
      const r = dealDamage(actor, op.n || 1, { isTrue: true });
      ctx.dmgFx?.(actor, r, true);
      return `${actor.name} 自伤 ${op.n || 1} 点`;
    }
    case 'multi': {
      const t = target || enemies[0];
      const raw = attackPower(actor) + (op.bonus || 0);
      const r = dealDamage(t, raw);
      ctx.dmgFx?.(t, r);
      return `追加一次攻击（+${op.bonus || 0}）`;
    }
    case 'taunt': {
      actor.taunt = true;
      return `${actor.name} 进入嘲讽，敌方只能攻击它`;
    }
    case 'mark': {
      actor.marks[op.key] = op.text || '';
      return `${actor.name} 获得「${op.key}」`;
    }
    default:
      return '';
  }
}

/* ---------------- 每回合结算 ---------------- */
function tickRoundEnd(units) {
  const events = [];
  for (const u of units) {
    if (!u.alive) continue;
    for (const [key, st] of Object.entries(u.stacks)) {
      if (st.tick && st.n > 0) {
        const r = dealDamage(u, st.n, { isTrue: true });
        events.push({ unit: u, key, dmg: r.dmg });
      }
    }
    // 召唤物倒计时：3 回合周期性真伤
    for (const s of u.summons) {
      if (s.hp <= 0) continue;
      s.age = (s.age || 0) + 1;
      if (s.age % 3 === 0) events.push({ unit: u, summon: s.name, periodic: 1 });
    }
  }
  return events;
}
