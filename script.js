// ==========================
// Cultivation Tower - Game Logic
// Data & konfigurasi ada di data.js
// ==========================

// ====== STATE ======
const newSeed = () => (Math.random() * 4294967296) >>> 0;
const DEFAULT_STATS = () => ({ str: 0, agi: 0, def: 0, luck: 0, charm: 0 });

const state = {
  realm: 0,
  currentFloor: 1,
  progress: 0,
  stats: DEFAULT_STATS(),
  awaitingStat: false, // true setelah breakthrough sampai pemain menekan Get Stat
  rewardOpened: false, // peti Lantai 5
  floorMessage: "",
  spiritStones: 0,
  doubleNext: false, // Berkah Ganda: Get Stat berikutnya x2
  seed: newSeed(),
  inventory: {}, // { idItem: jumlah }
  eventsDone: [], // lantai event acak yang petinya sudah dibuka
};
let eventFloors = new Set();

let cultivateTimer = null; // id interval Cultivate (null = tidak sedang cultivate)

// ====== DOM ======
const $ = (id) => document.getElementById(id);
const progressBar = document.querySelector(".progress");
const realmEl = $("realm");
const statEls = {
  str: $("stat-str"),
  agi: $("stat-agi"),
  def: $("stat-def"),
  luck: $("stat-luck"),
  charm: $("stat-charm"),
};
const dialogText = $("dialog-text");
const floorListEl = $("floor-list");
const floorDialogText = $("floor-dialog-text");
const floorReqEl = $("floor-req");
const eventText = document.querySelector(".event-text");
const rewardChest = document.querySelector(".reward");
const chestImage = document.querySelector(".chest");
const inventoryList = $("inventory-list");
const stonesEl = $("stat-stones");
const rewardTitle = $("rewardJdl");
const shopPopup = $("shop-popup");
const shopList = $("shop-list");
const shopMsg = $("shop-msg");
const shopBtn = $("open-shop-btn");
const openRewardBtn = $("open-reward-btn");
const cultivateBtn = $("cultivate-btn");
const breakthroughBtn = $("breakthrough-btn");
const getStatBtn = $("get-stat-btn");
const resetBtn = $("reset-btn");
const nextFloorBtn = document.querySelector(".check-btn");

// ====== Helpers ======
const currentFloorData = () => FLOORS[state.currentFloor - 1];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const isShopFloor = (n) => n % CONFIG.SHOP_EVERY === 0;
const isEventFloor = (n) => eventFloors.has(n);
const refreshEvents = () => { eventFloors = pickEventFloors(state.seed); };
function weightedPick(table) {
  let r = Math.random() * table.reduce((t, x) => t + x.weight, 0);
  for (const item of table) { if ((r -= item.weight) < 0) return item; }
  return table[0];
}
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function say(text) {
  dialogText.textContent = text;
}

// ====== Save / Load ======
function saveGame() {
  const data = { version: CONFIG.SAVE_VERSION, ...state };
  try {
    localStorage.setItem(CONFIG.SAVE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn("Save error:", e);
  }
}

function toInt(v, fallback = 0) {
  return Number.isFinite(v) ? Math.floor(v) : fallback;
}

function loadGame() {
  try {
    const raw = localStorage.getItem(CONFIG.SAVE_KEY);
    if (!raw) return;
    const d = JSON.parse(raw);

    state.realm = Math.max(0, toInt(d.realm));
    state.currentFloor = clamp(toInt(d.currentFloor, 1), 1, CONFIG.MAX_FLOOR);
    state.progress = clamp(toInt(d.progress), 0, 100);
    state.awaitingStat = Boolean(d.awaitingStat);
    state.rewardOpened = Boolean(d.rewardOpened);
    state.spiritStones = Math.max(0, toInt(d.spiritStones));
    state.doubleNext = Boolean(d.doubleNext);
    state.seed = Number.isFinite(d.seed) ? d.seed >>> 0 : newSeed();
    state.inventory = {};
    for (const [id, n] of Object.entries(d.inventory || {})) {
      if (ITEMS[id] && Number.isInteger(n) && n > 0) state.inventory[id] = n;
    }
    state.eventsDone = Array.isArray(d.eventsDone) ? d.eventsDone.filter(Number.isInteger) : [];
    state.floorMessage = typeof d.floorMessage === "string" ? d.floorMessage : "";

    const stats = DEFAULT_STATS();
    for (const key of Object.keys(stats)) {
      stats[key] = Math.max(0, toInt(d.stats?.[key]));
    }
    state.stats = stats;
  } catch (e) {
    console.warn("Load error (save diabaikan):", e);
  }
}

// ====== Render ======
function renderStatsAndButtons() {
  realmEl.textContent = state.realm;
  stonesEl.textContent = state.spiritStones;
  progressBar.style.width = `${state.progress}%`;
  for (const key of Object.keys(statEls)) {
    statEls[key].textContent = state.stats[key];
  }

  const qiFull = state.progress >= 100;
  // Breakthrough hanya boleh jika Qi penuh DAN hadiah stat sebelumnya sudah diambil
  const canBreakthrough = qiFull && !state.awaitingStat;
  breakthroughBtn.disabled = !canBreakthrough;
  breakthroughBtn.classList.toggle("glow", canBreakthrough);

  getStatBtn.disabled = !state.awaitingStat;
  getStatBtn.classList.toggle("glow", state.awaitingStat);

  cultivateBtn.disabled = cultivateTimer !== null || qiFull;
}

function renderFloorList() {
  // Tampilkan lantai yang sudah terbuka + satu penanda "Ongoing..."
  floorListEl.innerHTML = "";
  for (let n = 1; n <= state.currentFloor; n++) {
    const li = document.createElement("li");
    li.className = "floor" + (n === state.currentFloor ? " active" : "");
    li.textContent = `Floor ${n}`;
    floorListEl.appendChild(li);
  }
  if (state.currentFloor < CONFIG.MAX_FLOOR) {
    const li = document.createElement("li");
    li.className = "floor locked";
    li.textContent = "Ongoing...";
    floorListEl.appendChild(li);
  }
  const active = floorListEl.querySelector(".active");
  if (active) active.scrollIntoView({ block: "nearest" });
}

function renderFloorPanel() {
  const floor = currentFloorData();
  const isEvent = isEventFloor(floor.id);
  eventText.textContent = isEvent
    ? `${floor.desc} ${EVENT_FLAVORS[(state.seed + floor.id) % EVENT_FLAVORS.length]}`
    : floor.desc;

  if (floor.req) {
    const have = state.stats[floor.req.stat];
    floorReqEl.textContent = `Syarat naik: ${STAT_LABEL[floor.req.stat]} ≥ ${floor.req.value} (kamu: ${have})`;
  } else {
    floorReqEl.textContent = "Kamu berada di puncak menara.";
  }
  floorDialogText.textContent =
    state.floorMessage || "Setiap lantai menyimpan tantangan dan rahasia baru...";

  nextFloorBtn.disabled = !floor.req;

  // Peti reward: Lantai 5 (asli) atau lantai event acak
  const hasChest = floor.chest || isEvent;
  const opened = floor.chest ? state.rewardOpened : state.eventsDone.includes(floor.id);
  shopBtn.style.display = isShopFloor(floor.id) ? "block" : "none";
  rewardTitle.style.display = hasChest ? "block" : "none";
  rewardChest.style.display = hasChest ? "block" : "none";
  if (hasChest) {
    chestImage.style.backgroundImage = opened ? 'url("kosong.png")' : 'url("belumDibuka.png")';
    openRewardBtn.disabled = opened;
  }
}

function renderAll() {
  renderStatsAndButtons();
  renderFloorList();
  renderFloorPanel();
  renderInventory();
}

// ====== Actions ======
function startCultivate() {
  if (cultivateTimer !== null || state.progress >= 100) return;
  say("Meditasi dimulai... Qi mengalir ke dalam tubuh.");

  cultivateTimer = setInterval(() => {
    state.progress = Math.min(100, state.progress + CONFIG.QI_STEP);
    progressBar.style.width = `${state.progress}%`; // tick ringan: hanya bar Qi
    if (state.progress >= 100) {
      stopCultivate();
      say(
        state.awaitingStat
          ? "Qi penuh! Ambil dulu hadiah statmu (Get Stat) sebelum Breakthrough."
          : "Qi penuh! Siap melakukan Breakthrough."
      );
      saveGame(); // simpan hanya saat selesai, bukan tiap tick
      renderStatsAndButtons(); // render penuh sekali saat Qi penuh
    }
  }, CONFIG.QI_TICK_MS);

  renderStatsAndButtons();
}

function stopCultivate() {
  if (cultivateTimer !== null) {
    clearInterval(cultivateTimer);
    cultivateTimer = null;
  }
}

function breakthrough() {
  if (state.progress < 100) {
    say("Qi belum penuh. Cultivate dulu!");
    return;
  }
  if (state.awaitingStat) {
    say("Ambil dulu hadiah stat dari breakthrough sebelumnya (Get Stat).");
    return;
  }

  state.realm += 1;
  state.progress = 0;
  state.awaitingStat = true;
  say(`Selamat! Kamu mencapai Realm ${state.realm}. Ambil hadiah statmu (Get Stat).`);

  renderStatsAndButtons();
  saveGame();
}

function rollStatGain(mult) {
  const gain = {};
  for (const key of Object.keys(STAT_GAIN)) {
    const [min, max] = STAT_GAIN[key];
    gain[key] = randInt(min, max) * mult;
  }
  return gain;
}

function addItem(id, n = 1) {
  state.inventory[id] = (state.inventory[id] || 0) + n;
}

// Terapkan efek item. chosen = stat pilihan (untuk chooseStat)
function applyEffect(it, chosen) {
  switch (it.type) {
    case "stat":
      state.stats[it.stat] += it.amount;
      return `${it.icon} ${it.name}: ${STAT_LABEL[it.stat]} +${it.amount}`;
    case "randomStat": {
      const key = STAT_CYCLE[randInt(0, STAT_CYCLE.length - 1)];
      state.stats[key] += it.amount;
      return `${it.icon} ${it.name}: ${STAT_LABEL[key]} +${it.amount}`;
    }
    case "chooseStat":
      state.stats[chosen] += it.amount;
      return `${it.icon} ${it.name}: ${STAT_LABEL[chosen]} +${it.amount}`;
    case "doubleNext":
      state.doubleNext = true;
      return `${it.icon} ${it.name}: Get Stat berikutnya x2!`;
    case "allStats":
      for (const k of Object.keys(state.stats)) state.stats[k] += it.amount;
      return `${it.icon} ${it.name}: semua stat +${it.amount}!`;
    case "realm": {
      const total = DEFAULT_STATS();
      for (let i = 0; i < it.amount; i++) {
        state.realm += 1;
        const g = rollStatGain(1);
        for (const k of Object.keys(g)) { state.stats[k] += g[k]; total[k] += g[k]; }
      }
      return `${it.icon} ${it.name}: naik ${it.amount} realm (Realm ${state.realm})! ` +
        Object.keys(total).map((k) => `${STAT_LABEL[k]} +${total[k]}`).join("; ");
    }
  }
  return "";
}

// Hadiah dari tabel: Batu Roh langsung ke saldo, lainnya ke Inventory
function grantReward(entry) {
  if (entry.type === "stones") {
    const n = randInt(entry.min, entry.max);
    state.spiritStones += n;
    return `💎 Batu Roh +${n}`;
  }
  const it = ITEMS[entry.item];
  addItem(entry.item);
  return `${it.icon} ${it.name} (${it.rarity}) masuk Inventory`;
}

// ====== Inventory ======
let pendingChoice = null; // id item yang sedang memilih stat

function renderInventory() {
  const ids = Object.keys(state.inventory).filter((id) => ITEMS[id] && state.inventory[id] > 0);
  inventoryList.innerHTML = "";
  if (!ids.length) {
    inventoryList.innerHTML = '<p class="inv-empty">Inventory kosong. Dapatkan item dari bonus, peti, dan toko.</p>';
    return;
  }
  for (const id of ids) {
    const it = ITEMS[id];
    const row = document.createElement("div");
    row.className = "inv-item";
    row.innerHTML = `<span class="shop-icon">${it.icon}</span>
      <span class="shop-info"><b>${it.name} <em>x${state.inventory[id]}</em></b><small>${it.desc}</small></span>`;
    const btn = document.createElement("button");
    btn.className = "btn";
    btn.textContent = "Gunakan";
    btn.addEventListener("click", () => useItem(id));
    row.appendChild(btn);
    inventoryList.appendChild(row);

    if (pendingChoice === id) {
      const pick = document.createElement("div");
      pick.className = "inv-choose";
      pick.innerHTML = "<small>Pilih stat yang ingin dikuatkan:</small>";
      for (const k of STAT_CYCLE) {
        const b = document.createElement("button");
        b.className = "btn";
        b.textContent = `${STAT_LABEL[k]} +${it.amount}`;
        b.addEventListener("click", () => useItem(id, k));
        pick.appendChild(b);
      }
      const cancel = document.createElement("button");
      cancel.className = "btn";
      cancel.textContent = "Batal";
      cancel.addEventListener("click", () => { pendingChoice = null; renderInventory(); });
      pick.appendChild(cancel);
      inventoryList.appendChild(pick);
    }
  }
}

function useItem(id, chosen) {
  const it = ITEMS[id];
  if (!it || !(state.inventory[id] > 0)) return;
  if (it.type === "chooseStat" && !chosen) {
    pendingChoice = id;
    renderInventory();
    return;
  }
  pendingChoice = null;
  state.inventory[id] -= 1;
  if (state.inventory[id] <= 0) delete state.inventory[id];
  say(`Kamu menggunakan ${it.name}.\n${applyEffect(it, chosen)}`);
  renderStatsAndButtons();
  renderFloorPanel();
  renderInventory();
  saveGame();
}

function getStat() {
  if (!state.awaitingStat) return;

  const mult = state.doubleNext ? 2 : 1;
  state.doubleNext = false;
  const gain = rollStatGain(mult);
  for (const key of Object.keys(gain)) state.stats[key] += gain[key];
  state.awaitingStat = false;

  let msg =
    (mult > 1 ? "Berkah Ganda aktif! " : "") +
    "Kamu menerima: " +
    Object.keys(gain).map((k) => `${STAT_LABEL[k]} +${gain[k]}`).join("; ") + ".";

  // Hadiah bonus (peluang naik seiring LUCK)
  const chance = Math.min(
    CONFIG.BONUS_CHANCE_MAX,
    CONFIG.BONUS_CHANCE_BASE + state.stats.luck * CONFIG.BONUS_CHANCE_PER_LUCK
  );
  if (Math.random() < chance) {
    msg += `\n🎁 Bonus: ${grantReward(weightedPick(BONUS_REWARDS))}`;
  }
  say(msg);

  renderStatsAndButtons();
  renderFloorPanel();
  renderInventory();
  saveGame();
}

function nextFloor() {
  const floor = currentFloorData();
  if (!floor.req) return;

  const { stat, value } = floor.req;
  const have = state.stats[stat];

  if (have >= value) {
    const unopened = isEventFloor(floor.id) && !state.eventsDone.includes(floor.id);
    if (unopened && !confirm("Peti di lantai ini belum dibuka. Tetap naik?")) return;
    closeShop(); // toko hanya berlaku di lantainya
    state.currentFloor += 1;
    state.floorMessage = floor.passMsg;
    if (isShopFloor(state.currentFloor)) {
      state.floorMessage += " 🏪 Sebuah toko misterius terbuka di lantai ini!";
      setTimeout(openShop, 150);
    }
  } else {
    state.floorMessage = `Statmu belum cukup. Kamu butuh ${STAT_LABEL[stat]} ${value - have} lagi untuk naik ke Floor ${state.currentFloor + 1}.`;
  }

  renderAll();
  saveGame();
}

function openReward() {
  const floor = currentFloorData();

  if (floor.chest) {
    // Lantai 5: perilaku asli (peti kosong)
    if (state.rewardOpened) return;
    state.rewardOpened = true;
    say("Kamu telah membuka peti misterius. Isinya… kosong? Atau mungkin hadiah sejati adalah perjalananmu ke sini.");
  } else if (isEventFloor(floor.id) && !state.eventsDone.includes(floor.id)) {
    state.eventsDone.push(floor.id);
    const r = weightedPick(CHEST_REWARDS);
    say(`Peti terbuka! 🎁 ${grantReward(r)}`);
  } else {
    return;
  }
  renderStatsAndButtons();
  renderFloorPanel();
  renderInventory();
  saveGame();
}

// ====== Toko ======
function renderShop() {
  const floor = state.currentFloor;
  $("shop-title").textContent = `🏪 Toko Lantai ${floor}`;
  $("shop-stones").textContent = state.spiritStones;
  shopList.innerHTML = "";
  SHOP_ITEMS.forEach((entry, i) => {
    const item = { ...ITEMS[entry.item], cost: entry.cost };
    const row = document.createElement("div");
    row.className = "shop-item";
    row.innerHTML = `<span class="shop-icon">${item.icon}</span>
      <span class="shop-info"><b>${item.name}</b><small>${item.desc}</small></span>`;
    const btn = document.createElement("button");
    btn.className = "btn";
    btn.textContent = `💎 ${item.cost}`;
    btn.disabled = state.spiritStones < item.cost;
    btn.addEventListener("click", () => buyItem(i));
    row.appendChild(btn);
    shopList.appendChild(row);
  });
}

function openShop() {
  if (!isShopFloor(state.currentFloor)) return;
  shopMsg.textContent = "";
  renderShop();
  shopPopup.classList.add("open");
}

function closeShop() {
  shopPopup.classList.remove("open");
}

function buyItem(i) {
  const entry = SHOP_ITEMS[i];
  if (!entry || state.spiritStones < entry.cost) return;
  const it = ITEMS[entry.item];
  state.spiritStones -= entry.cost;
  addItem(entry.item);
  shopMsg.textContent = `Dibeli: ${it.icon} ${it.name} (masuk Inventory)`;
  say(`Kamu membeli ${it.name}. Gunakan dari Inventory.`);
  renderStatsAndButtons();
  renderInventory();
  renderShop();
  saveGame();
}

function resetGame() {
  if (!confirm("Apakah kamu yakin ingin mereset semua progress?")) return;

  stopCultivate(); // bug fix: interval lama tidak boleh tetap berjalan setelah reset

  state.realm = 0;
  state.currentFloor = 1;
  state.progress = 0;
  state.stats = DEFAULT_STATS();
  state.awaitingStat = false;
  state.rewardOpened = false;
  state.floorMessage = "";
  state.spiritStones = 0;
  state.doubleNext = false;
  state.seed = newSeed();
  state.eventsDone = [];
  state.inventory = {};
  pendingChoice = null;
  refreshEvents();
  closeShop();

  try {
    localStorage.removeItem(CONFIG.SAVE_KEY);
  } catch (e) {
    /* ignore */
  }

  say("Progress telah direset. Perjalananmu dimulai dari awal.");
  renderAll();
}

// ====== Events ======
cultivateBtn.addEventListener("click", startCultivate);
breakthroughBtn.addEventListener("click", breakthrough);
getStatBtn.addEventListener("click", getStat);
nextFloorBtn.addEventListener("click", nextFloor);
openRewardBtn.addEventListener("click", openReward);
resetBtn.addEventListener("click", resetGame);
shopBtn.addEventListener("click", openShop);
$("shop-close").addEventListener("click", closeShop);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeShop();
});

// Simpan progress Qi yang sedang berjalan saat tab ditutup/disembunyikan
window.addEventListener("pagehide", saveGame);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") saveGame();
});

// ====== Init ======
loadGame();
refreshEvents();
renderAll();
saveGame(); // simpan seed untuk save lama
