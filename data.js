// ==========================
// Cultivation Tower - Game Data
// Semua angka & konten yang bisa diubah/ditambah ada di sini.
// ==========================

const CONFIG = {
  SAVE_KEY: "cultivateGameSave", // sama dengan versi lama -> save lama tetap terbaca
  SAVE_VERSION: 2,
  MAX_FLOOR: 100,
  QI_STEP: 4, // persen Qi per tick
  QI_TICK_MS: 40, // ms per tick
};

// Rentang stat yang didapat tiap Breakthrough [min, max]
const STAT_GAIN = {
  str: [1, 3],
  agi: [1, 3],
  def: [1, 3],
  luck: [1, 2],
  charm: [1, 2],
};

const STAT_LABEL = {
  str: "STR",
  agi: "AGI",
  def: "DEF",
  luck: "LUCK",
  charm: "CHARM",
};

// Urutan stat yang menjadi syarat lantai (berulang tiap 5 lantai)
const STAT_CYCLE = ["str", "agi", "def", "luck", "charm"];

// Lantai buatan tangan (1-5). Lantai 6+ dibuat otomatis di buildFloors().
// req = syarat untuk NAIK dari lantai ini ke lantai berikutnya.
const HANDMADE_FLOORS = [
  {
    desc: "Anda berdiri di pintu masuk Lantai 1. Sebuah ruangan yang remang-remang membisikkan janji-janji kekuasaan.",
    req: { stat: "str", value: 6 },
    passMsg: "Kamu berhasil naik ke Floor 2!",
  },
  {
    desc: "Lantai 2 dipenuhi angin yang berbisik. Ujian kecepatan dimulai di sini.",
    req: { stat: "agi", value: 9 },
    passMsg: "Kecepatanmu membawamu ke Floor 3!",
  },
  {
    desc: "Dinding kokoh dan aura tebal menyelimuti Lantai 3. Kekuatan pertahanan diuji.",
    req: { stat: "def", value: 11 },
    passMsg: "Pertahananmu membuatmu layak ke Floor 4!",
  },
  {
    desc: "Di Lantai 4, keberuntungan menentukan nasib. Pilihan acak membawa hasil tak terduga.",
    req: { stat: "luck", value: 13 },
    passMsg: "Keberuntunganmu membuka jalan ke Floor 5!",
  },
  {
    desc: "Kamu tiba di Lantai 5. Aura kekuasaan terasa menekan, namun jalan ke atas masih terbentang.",
    chest: true, // peti reward muncul di lantai ini
  },
];

// Nama "zona" tiap 10 lantai (dipakai untuk narasi otomatis)
const ZONES = [
  "Aula Kabut",
  "Taman Batu Kuno",
  "Lorong Cermin",
  "Ruang Api Hampa",
  "Danau Bintang",
  "Hutan Tulang",
  "Menara Petir",
  "Gurun Waktu",
  "Istana Awan Hitam",
  "Gerbang Puncak",
];

const STAT_FLAVOR = {
  str: "Ujian kekuatan menantimu di sini.",
  agi: "Hanya yang cukup gesit yang bisa melewati lantai ini.",
  def: "Tekanan di sini menguji seberapa kokoh tubuhmu.",
  luck: "Jalan di lantai ini berubah-ubah; hanya yang beruntung menemukan tangga.",
  charm: "Penjaga lantai ini hanya mau mengalah pada pesona sejati.",
};

// Rata-rata gain per breakthrough, dipakai untuk menghitung syarat lantai otomatis
function avgGain(stat) {
  return (STAT_GAIN[stat][0] + STAT_GAIN[stat][1]) / 2;
}

// Bangun array lantai 1..MAX_FLOOR
function buildFloors() {
  const floors = [];
  for (let n = 1; n <= CONFIG.MAX_FLOOR; n++) {
    const hand = HANDMADE_FLOORS[n - 1];
    const stat = STAT_CYCLE[(n - 1) % STAT_CYCLE.length];
    const floor = { id: n, chest: false, req: null, passMsg: "" };

    if (hand) {
      Object.assign(floor, hand);
      floor.id = n;
    } else {
      const zone = ZONES[Math.floor((n - 1) / 10)];
      floor.desc = `Lantai ${n} - ${zone}. ${STAT_FLAVOR[stat]}`;
    }

    // Syarat naik (kecuali lantai terakhir & lantai yang sudah punya req buatan tangan)
    if (n < CONFIG.MAX_FLOOR && !floor.req) {
      floor.req = { stat, value: Math.round(avgGain(stat) * (n + 3)) };
    }
    if (!floor.passMsg && n < CONFIG.MAX_FLOOR) {
      floor.passMsg = `Kamu berhasil naik ke Floor ${n + 1}!`;
    }
    if (n === CONFIG.MAX_FLOOR) {
      floor.desc = "Lantai 100. Puncak menara. Di sini semua rahasia menunggu...";
    }
    floors.push(floor);
  }
  return floors;
}

const FLOORS = buildFloors();

// ==========================
// Event lantai acak & hadiah bonus
// ==========================
CONFIG.EVENT_COUNT = 12; // jumlah lantai event acak (di luar lantai 5)
CONFIG.EVENT_MIN_FLOOR = 6;
CONFIG.EVENT_MAX_FLOOR = 99;
CONFIG.BONUS_CHANCE_BASE = 0.3; // peluang bonus saat Get Stat
CONFIG.BONUS_CHANCE_PER_LUCK = 0.005; // tiap 1 LUCK menambah 0.5%
CONFIG.BONUS_CHANCE_MAX = 0.75;

// Katalog item (masuk Inventory, dipakai manual)
// type: stat | randomStat | chooseStat | doubleNext | realm | allStats
const ITEMS = {
  pil_str: { name: "Pil STR", icon: "💪", rarity: "Umum", desc: "STR +3", type: "stat", stat: "str", amount: 3 },
  pil_agi: { name: "Pil AGI", icon: "⚡", rarity: "Umum", desc: "AGI +3", type: "stat", stat: "agi", amount: 3 },
  pil_def: { name: "Pil DEF", icon: "🛡️", rarity: "Umum", desc: "DEF +3", type: "stat", stat: "def", amount: 3 },
  jimat_luck: { name: "Jimat Keberuntungan", icon: "🍀", rarity: "Umum", desc: "LUCK +2", type: "stat", stat: "luck", amount: 2 },
  pil_penguat: { name: "Pil Penguat", icon: "💊", rarity: "Langka", desc: "+2 untuk satu stat acak", type: "randomStat", amount: 2 },
  pil_pilihan: { name: "Pil Penguat Pilihan", icon: "🎯", rarity: "Langka", desc: "+3 untuk stat pilihanmu", type: "chooseStat", amount: 3 },
  berkah_ganda: { name: "Berkah Ganda", icon: "✨", rarity: "Langka", desc: "Get Stat berikutnya x2", type: "doubleNext" },
  embun_qi: { name: "Embun Qi", icon: "🌿", rarity: "Langka", desc: "Langsung naik 2 realm", type: "realm", amount: 2 },
  warisan_kuno: { name: "Warisan Kuno", icon: "🏺", rarity: "Legendaris", desc: "Semua stat +1", type: "allStats", amount: 1 },
  warisan_agung: { name: "Warisan Agung", icon: "🏺", rarity: "Legendaris", desc: "Semua stat +2", type: "allStats", amount: 2 },
};

// Tabel hadiah: { item: id } masuk Inventory; { type: "stones" } langsung menambah saldo
const BONUS_REWARDS = [
  { type: "stones", min: 2, max: 5, weight: 40 },
  { item: "pil_penguat", weight: 25 },
  { item: "pil_pilihan", weight: 8 },
  { item: "embun_qi", weight: 8 },
  { item: "berkah_ganda", weight: 8 },
  { item: "warisan_kuno", weight: 2 },
];

// Isi peti event: lebih royal
const CHEST_REWARDS = [
  { type: "stones", min: 6, max: 14, weight: 25 },
  { item: "pil_pilihan", weight: 30 },
  { item: "embun_qi", weight: 15 },
  { item: "berkah_ganda", weight: 15 },
  { item: "warisan_agung", weight: 15 },
];

const EVENT_FLAVORS = [
  "Sebuah peti tua bersinar samar di sudut ruangan.",
  "Di balik reruntuhan, kamu melihat peti berukir naga.",
  "Aroma dupa tercium. Sebuah peti terkunci rapuh tergeletak di sini.",
  "Peti misterius melayang rendah, seolah menunggumu.",
  "Di tengah ruangan, peti batu dengan simbol Qi berdenyut pelan.",
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pilih lantai event acak (konsisten untuk seed yang sama). Lantai 5 tidak pernah dipilih.
function pickEventFloors(seed) {
  const rng = mulberry32(seed);
  const pool = [];
  for (let n = CONFIG.EVENT_MIN_FLOOR; n <= CONFIG.EVENT_MAX_FLOOR; n++) pool.push(n);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return new Set(pool.slice(0, CONFIG.EVENT_COUNT));
}

// ==========================
// Toko (terbuka otomatis tiap SHOP_EVERY lantai)
// ISI TOKO SEMENTARA - ganti sesuai keinginan (item = id dari ITEMS, cost = Batu Roh)
// ==========================
CONFIG.SHOP_EVERY = 10;

const SHOP_ITEMS = [
  { item: "pil_str", cost: 8 },
  { item: "pil_agi", cost: 8 },
  { item: "pil_def", cost: 8 },
  { item: "jimat_luck", cost: 10 },
  { item: "pil_penguat", cost: 10 },
  { item: "pil_pilihan", cost: 14 },
  { item: "berkah_ganda", cost: 15 },
  { item: "embun_qi", cost: 30 },
];
