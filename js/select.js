/* ==========================================================================
   select.js —— 角色选择界面：三圆圈 + 8 张卡牌拖拽/点击
   ========================================================================== */
const SLOT_COUNT = 3;
const DECK_SIZE = 8;

const SelectScreen = {
  slots: new Array(SLOT_COUNT).fill(null),
  deck: [],
  onStart: null,
  dragState: null,

  init({ onStart }) {
    this.onStart = onStart;
    this.deckEl = $('#pick-deck');

    // 槽位 hover 检测
    this.deckEl.addEventListener('pointerdown', (e) => this.onCardDown(e));
    $('#sel-start').addEventListener('click', () => this.startGame());
    $('#sel-refresh').addEventListener('click', () => {
      SFX.deal();
      this.rollDeck(true);
    });
    addEventListener('pointermove', (e) => this.onPointerMove(e));
    addEventListener('pointerup', (e) => this.onPointerUp(e));
  },

  open() {
    this.slots = new Array(SLOT_COUNT).fill(null);
    this.renderSlots();
    this.rollDeck(false);
    this.updateStart();
    $('#sel-hint').textContent = '拖动角色卡到上方圆圈 · 单击卡牌查看详情';
    switchScreen('scr-menu', 'scr-select');
    SFX.round();
  },

  /* ---------- 卡池 ---------- */
  rollDeck(keepSelected) {
    const all = window.App.characters;
    const used = keepSelected ? new Set(this.slots.filter(Boolean).map(String)) : new Set();
    const pool = all.filter((c) => !used.has(String(c.id)));
    const picked = [];
    const bag = pool.slice();
    while (picked.length < DECK_SIZE && bag.length) {
      picked.push(bag.splice(Math.floor(Math.random() * bag.length), 1)[0]);
    }
    this.deck = picked.map((c) => c.id);
    this.renderDeck();
  },

  renderDeck() {
    const box = this.deckEl;
    box.innerHTML = '';
    const byId = new Map(window.App.characters.map((c) => [c.id, c]));
    this.deck.forEach((id, i) => {
      const c = byId.get(id);
      const card = buildCharcard(c, {
        onActivate: () => this.dragState = null
      });
      card.dataset.cid = id;
      card.style.animation = `cardDeal .42s cubic-bezier(.2,.8,.25,1) ${i * 0.045}s both`;
      box.appendChild(card);
    });
    this.refreshUsed();
  },

  refreshUsed() {
    $$('.charcard', this.deckEl).forEach((card) => {
      const used = this.slots.some((s) => String(s) === String(card.dataset.cid));
      card.classList.toggle('used', used);
      if (!card.querySelector('.cc-taken')) {
        card.appendChild(el('div', 'cc-taken', '已上场'));
      }
    });
  },

  /* ---------- 槽位 ---------- */
  renderSlots() {
    $$('.slot').forEach((slot, i) => {
      const cid = this.slots[i];
      const face = $('.slot-face', slot);
      slot.classList.toggle('filled', !!cid);
      let nameEl = $('.slot-name', slot);
      if (!nameEl) { nameEl = el('div', 'slot-name'); slot.appendChild(nameEl); }
      if (cid) {
        const c = window.App.characters.find((x) => String(x.id) === String(cid));
        if (!c) { slot.classList.remove('filled'); return; }
        face.innerHTML = c.face
          ? `<img src="${c.face}" alt="">`
          : `<span class="slot-initial">${artGlyph(c)}</span>`;
        nameEl.textContent = c.name;
      } else {
        face.innerHTML = '<span class="ph">拖 入 角 色</span>';
        nameEl.textContent = '';
      }
    });
  },

  place(cid, slotIdx) {
    cid = String(cid);
    // 同一角色不能占两个圈
    const other = this.slots.findIndex((s) => String(s) === cid);
    if (other >= 0 && other !== slotIdx) this.slots[other] = null;
    const replaced = this.slots[slotIdx];
    this.slots[slotIdx] = cid;
    this.renderSlots();
    this.refreshUsed();
    this.updateStart();
    if (replaced && replaced !== cid) {
      SFX.drop();
      toast('角色已替换');
    }
  },

  updateStart() {
    const n = this.slots.filter(Boolean).length;
    $('#sel-start').disabled = n < 2;
    if (n >= 2) $('#sel-hint').textContent = '已选择 ' + n + ' 名角色 · 点击右下角开始对决';
  },

  /* ---------- 拖拽 ---------- */
  onCardDown(e) {
    const card = e.target.closest('.charcard');
    if (!card || card.classList.contains('used')) return;
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    const rect = card.getBoundingClientRect();
    this.dragState = {
      card,
      cid: card.dataset.cid,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      ghost: null,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top
    };
  },

  onPointerMove(e) {
    const st = this.dragState;
    if (!st) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (!st.moved && Math.hypot(dx, dy) < 9) return;

    if (!st.moved) {
      st.moved = true;
      SFX.pickup();
      const c = window.App.characters.find((x) => x.id === st.cid);
      const g = el('div', 'charcard drag-ghost');
      g.style.width = st.card.offsetWidth + 'px';
      g.style.height = st.card.offsetHeight + 'px';
      g.innerHTML = st.card.innerHTML;
      g.style.setProperty('--k', '1');
      document.body.appendChild(g);
      st.ghost = g;
      st.card.classList.add('dragging');
      document.body.style.cursor = 'grabbing';
    }

    st.ghost.style.left = e.clientX + 'px';
    st.ghost.style.top = e.clientY + 'px';
    st.ghost.style.transform =
      `translate(-50%,-50%) rotate(-3deg) scale(${Stage.scale * 1.06})`;

    // 命中检测
    const slot = this.slotAt(e.clientX, e.clientY);
    $$('.slot').forEach((s) => s.classList.toggle('hover', s === slot));
    st.over = slot;
  },

  slotAt(cx, cy) {
    for (const s of $$('.slot')) {
      const r = s.getBoundingClientRect();
      const ox = r.left + r.width / 2;
      const oy = r.top + r.height / 2;
      const rad = (r.width / 2) * 1.18;
      if (Math.hypot(cx - ox, cy - oy) <= rad) return s;
    }
    return null;
  },

  onPointerUp(e) {
    const st = this.dragState;
    if (!st) return;
    this.dragState = null;
    document.body.style.cursor = '';

    if (!st.moved) {
      // 单击 → 查看详情
      const c = window.App.characters.find((x) => x.id === st.cid);
      SFX.click();
      this.showDetail(c);
      return;
    }

    st.ghost?.remove();
    st.card.classList.remove('dragging');
    $$('.slot').forEach((s) => s.classList.remove('hover'));

    if (st.over) {
      const idx = Number(st.over.dataset.slot);
      this.place(st.cid, idx);
      SFX.slot();
    } else {
      SFX.back();
    }
  },

  /* ---------- 详情 ---------- */
  showDetail(c) {
    const layer = $('#modal-layer');
    const panel = $('#modal-panel');
    panel.innerHTML = `
      <div class="detail-big">
        <div class="db-art" style="background-image:${artCss(c, true)}"></div>
        <div class="db-side">
          <div class="db-name">${c.name}</div>
          <div class="db-sub">${c.sub || '本体技 · 定稿'}</div>
          <div class="db-stats">
            <div class="hp"><span>生命</span><b>${c.hp}</b></div>
            <div class="atk"><span>攻击</span><b>${BASE_ATK}</b></div>
            <div class="act"><span>行动</span><b>${c.actions || 1}</b></div>
          </div>
          <div class="db-skill">${c.text}</div>
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn-primary" data-close>关 闭</button>
      </div>`;
    layer.hidden = false;
    layer.onpointerdown = (ev) => {
      if (ev.target === layer) layer.hidden = true;
    };
    panel.querySelector('[data-close]').onclick = () => {
      SFX.back();
      layer.hidden = true;
    };
  },

  /* ---------- 开始 ---------- */
  async startGame() {
    const picked = this.slots.filter(Boolean);
    if (picked.length < 2) return;
    SFX.round();
    $('#sel-start').disabled = true;
    await switchScreen('scr-select', 'scr-battle');
    this.onStart?.(picked.slice(0, 3));
    this.slots = new Array(SLOT_COUNT).fill(null);
  }
};

/* ---------- 构建角色卡 DOM ---------- */
function buildCharcard(c, opts = {}) {
  const card = el('div', 'charcard');
  if (!c.img) card.classList.add('no-art');
  const art = el('div', 'cc-art');
  art.style.backgroundImage = artCss(c);
  card.appendChild(art);
  if (!c.img) card.appendChild(el('div', 'noart-glyph', artGlyph(c)));
  card.appendChild(el('div', 'cc-shade'));
  card.appendChild(el('div', 'cc-name', c.name));
  card.appendChild(el('div', 'cc-stats', `<span class="hp"><i></i>${c.hp}</span>`));
  card.appendChild(el('div', 'cc-atk', `${swordIcon()}<b>${typeof BASE_ATK !== 'undefined' ? BASE_ATK : 1}</b>`));
  if (c.id) card.dataset.cid = c.id;
  return card;
}
