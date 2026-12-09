///////////////////////////////////////////////
/////////////////// KONFIGURASI ///////////////
///////////////////////////////////////////////
const GROUND = 55;                 // marginBottom dino saat di tanah (px)
const JUMP_HEIGHT = 200;           // tinggi lompatan pertama (px)
const GRAVITY_UP = 1500;           // gravitasi saat naik (px/s^2), makin kecil = makin lama melayang
const GRAVITY_DOWN = 2200;         // gravitasi saat turun, makin kecil = turun makin pelan
const FAST_FALL_GRAVITY = 7000;    // gravitasi saat tombol bawah ditekan di udara
const SHORT_HOP_CUT = 0.4;         // sisa kecepatan naik jika tombol dilepas lebih awal
const JUMP_BUFFER = 0.12;          // detik: tekan lompat sedikit sebelum mendarat tetap dihitung
const MAX_JUMPS = 2;               // 2 = double jump
const DOUBLE_JUMP_HEIGHT = 170;    // tinggi lompatan kedua (px)

let GAP_MUL = 1, JUMP_GAP_FACTOR = 1.35;   // diatur oleh tingkat kesulitan
let BASE_SPEED = 340;            // px / detik
let MAX_SPEED = 760;
let SPEED_GAIN = 0.035;          // tambahan kecepatan per poin skor
const SPEED_SMOOTHING = 3;
// ---- Background / biome (lihat bagian BACKGROUND di bawah) ----
const BIOME_SCORE_STEP = 3000;     // biome berganti setiap kelipatan skor ini (0-2999 Grassland, 3000-5999 Forest, dst.)
const BG_FADE_SECONDS = 4.5;       // lama crossfade antarbiome (detik, ikut pause karena dihitung dari delta time)
const BG_PREWARM_SCORE = 500;      // biome berikutnya disiapkan sekian skor sebelum batas, supaya crossfade tidak tersendat
const BG_BACK_FACTOR = 0.18;       // kecepatan lapisan belakang (langit, awan, gunung, pepohonan) relatif terhadap laju dunia
const BG_ZOOM = 1.2;               // perbesar latar (berpusat di jalan setapak) supaya langit kosong terpangkas & gunung/pohon lebih besar
const BG_GROUND_PX = 72;           // jarak jalan setapak (garis tanah gambar) dari dasar layar, px: tepat di bawah kaki karakter (GROUND 55 + tinggi kaki)
const BG_FRONT_FACTOR = 1.0;       // kecepatan pita tanah di depan (sama dengan rintangan supaya kaki/rintangan tidak "meluncur")

// Sistem nyawa
const MAX_HEARTS = 3;              // jumlah hati maksimal
let DAMAGE_BOX = 1;              // hati yang hilang jika kena barrel (selalu 1 hati)
let DAMAGE_BIRD = 1;             // hati yang hilang jika kena burung
let INVULN_TIME = 1.5;           // detik kebal setelah terkena rintangan (dino berkedip)

// Karakter: tiap animasi = 1 gambar strip horizontal (semua frame berukuran sama)
const PLAYER_CELL_W = 192;         // lebar 1 frame pada gambar asli
const PLAYER_CELL_H = 208;         // tinggi 1 frame pada gambar asli
// Folder karakter. Untuk GANTI karakter, cukup ubah folder ini
// (isi folder harus berisi idle.webp, run.webp, jump.webp, down.webp)
let PLAYER_FOLDER = Lobby.getCharFolder();   // dipilih pemain di Setting
const PLAYER_ANIM = {
    idle: { src: PLAYER_FOLDER + "idle.webp", frames: 6 },   // baris 1
    run:  { src: PLAYER_FOLDER + "run.webp",  frames: 8 },   // baris 2
    jump: { src: PLAYER_FOLDER + "jump.webp", frames: 5 },   // baris 5: 0=tolak 1=naik 2=puncak 3=turun 4=mendarat
    down: { src: PLAYER_FOLDER + "down.webp", frames: 8 }    // baris 6: sedih -> berlutut -> menangis -> terbaring
};
const DEATH_LAST_FRAME = 6;        // frame terakhir animasi jatuh (terbaring)
const DINO_SCALE = 0.9;            // ukuran karakter di layar (naikkan untuk lebih besar)
const DINO_PAD = 24;               // hitbox karakter dikecilkan sebesar ini (px) agar adil

// Burung (rintangan terbang)
let BIRD_START_SCORE = 300;      // burung mulai muncul setelah skor ini
let BIRD_CHANCE = 0.35;          // peluang rintangan berikutnya berupa burung
// Sprite burung baru (images/bird/*.webp): 3 animasi, tiap animasi = 1 strip horizontal, frame di-center pada badan burung.
//   flying = animasi terbang (default, loop) | hit = menabrak player | death = dihancurkan Zoltrak / shockwave
const BIRD_SC = 98 / 174;          // skala tampil sprite (sama dengan skala burung lama, jadi ukuran gameplay tetap)
const BIRD_ANIM = {
    flying: { src: "images/bird/bird_fly.webp",   w: 232, h: 256, n: 8,  dur: 0.64, loop: true },   // 12,5 fps
    hit:    { src: "images/bird/bird_hit.webp",   w: 348, h: 236, n: 3,  dur: 0.42 },               // ~7 fps (star -> pusing -> terpental), lalu memudar
    death:  { src: "images/bird/bird_death.webp", w: 348, h: 332, n: 11, dur: 1.0 }                 // 11 fps (tumbang -> memudar -> bulu & kilau)
};
const BIRD_W = 98;                 // ukuran 1 frame sprite
const BIRD_H = 97;
const BIRD_SPEED_MIN = 1.2;        // kecepatan burung relatif terhadap latar (1 = sama dengan latar)
const BIRD_SPEED_MAX = 1.35;
// Mode lari: posisi dasar burung dihitung dari PUNCAK KEPALA karakter yang berdiri.
// Nilai NEGATIF = burung ada di kepala karakter, jadi harus dilompati (tidak bisa lewat dari bawah).
const BIRD_OFFSET_LOW = -85;       // burung level 'tinggi' (setinggi kepala, agak ke bawah)
const BIRD_OFFSET_HIGH = -50;      // burung level 'atas' (setinggi kepala, agak ke atas)

// Rintangan darat (tong/box): ukuran SAMA semua. 1 = ukuran asli di style.css
const COIN_SCALE = 1.35;            // ukuran koin (CSS aslinya 15x20 px; naikkan agar lebih besar)
const BOX_SCALE = 1.6;             // ukuran tong (1 = ukuran asli di style.css, naikkan agar lebih besar)

// Mode terbang (tahan untuk naik, lepas untuk turun)
const FLY_THRUST = 2600;           // dorongan naik saat tombol ditahan (px/s^2)
const FLY_GRAVITY = 1500;          // gravitasi saat terbang (px/s^2); naik bersih = THRUST - GRAVITY
const FLY_MAX_RISE = 460;          // kecepatan naik maksimum (px/s)
const FLY_MAX_FALL = 560;          // kecepatan jatuh maksimum (px/s)
const FLY_TOP_MARGIN = 110;        // ruang kosong di atas karakter supaya tidak menutupi HUD (px)
let FLY_BIRD_START_SCORE = 60;   // burung mulai muncul setelah skor ini (mode terbang)
let FLY_BIRD_CHANCE = 0.7;       // peluang rintangan berikutnya berupa burung (mode terbang)
const FLY_BIRD_FLOCK_CHANCE = 0.3; // peluang burung muncul berpasangan (2 burung berurutan, ketinggian beda)
const FLY_BIRD_LOW_CHANCE = 0.7;   // peluang burung terbang setinggi badan karakter (harus terbang untuk menghindar)

// Burung terbang tinggi, di atas kepala dino saat berdiri, jadi:
//   - rintangan DARAT (box)  -> dilewati dengan melompat
//   - rintangan UDARA (burung) -> aman jika dino tetap di tanah, tapi menabrak
//                                 dino yang sedang melompat di waktu yang salah
// Format: [nama level, bobot peluang]
//   tinggi -> sedikit di atas kepala dino (mudah kena saat lompat)
//   atas   -> lebih tinggi lagi (hanya kena di puncak lompatan / double jump)
const BIRD_LEVELS = [
    ['tinggi', 6],
    ['atas', 3]
];

// Ubah ke true untuk melihat kotak hitbox (merah) milik dino dan rintangan.
// Berguna untuk mencari tahu kenapa dino mati. Set ke false jika sudah selesai.
const DEBUG_HITBOX = false;

const JUMP_VELOCITY = Math.sqrt(2 * GRAVITY_UP * JUMP_HEIGHT);
const DOUBLE_JUMP_VELOCITY = Math.sqrt(2 * GRAVITY_UP * DOUBLE_JUMP_HEIGHT);
const AIR_TIME = JUMP_VELOCITY / GRAVITY_UP + Math.sqrt((2 * JUMP_HEIGHT) / GRAVITY_DOWN);

const audio_coin = new Audio("audio/coin.wav");
const audio_jump = new Audio("audio/jump.wav");
const audio_lose = new Audio("audio/lose.wav");
const audio_explosion = new Audio("audio/wood_smash.mp3");   // file explosion.ogg tidak ada di paket; pakai SFX kayu
const audio_wood = new Audio("audio/wood_smash.mp3");   // SFX barrel tertabrak
const audio_bird = new Audio("audio/bird.mp3");         // SFX burung tertabrak
const audio_boom = new Audio("audio/wood_smash.mp3");   // SFX ledakan bola api bos (nada direndahkan agar terdengar berat)
audio_boom.playbackRate = 0.6;
audio_boom.preservesPitch = false; audio_boom.mozPreservesPitch = false; audio_boom.webkitPreservesPitch = false;

// Sprite sheet (semua gambar = strip horizontal; w,h = ukuran 1 frame di layar dalam px; n = jumlah frame)
const SPR = {
    // Tong (1 frame, diam). Ukuran tampil = ukuran sheet x 0.7222 (rasio asli dijaga, tidak di-stretch / di-flip)
    "roll": {"src": "images/obstacle/barrel_single.webp", "w": 88, "h": 101, "n": 1},
    "dbl": {"src": "images/obstacle/barrel_pair.webp", "w": 139, "h": 96, "n": 1},
    "tri": {"src": "images/obstacle/barrel_stack.webp", "w": 153, "h": 132, "n": 1},
    // Koin berputar 6 frame (sama persis dengan sprite sheet baru)
    "coin": {"src": "images/coin/coin_spin.webp", "w": 42, "h": 42, "n": 6},
    // Tong pecah: 1 frame kena hantam + 6 frame pecah & debu. pb = jarak kaki ke tepi bawah sel (fraksi tinggi)
    "fx_barrel": {"src": "images/effect/barrel_break.webp", "w": 153, "h": 133, "n": 7, "pb": 0.0314},
    // Ledakan kilau saat koin diambil (4 frame)
    "fx_coin": {"src": "images/effect/coin_burst.webp", "w": 96, "h": 96, "n": 4},
    // Ledakan bola api bos naga (5 frame), dipakai saat bola api mengenai player
    "fx_fireball": {"src": "images/boss/boss_explosion.webp", "w": 212, "h": 164, "n": 5}
};
(function injectSpriteStyle() {
    const style = document.createElement('style');
    style.textContent = Object.keys(SPR).map(function (k) {
        return `@keyframes spr-${k}{to{background-position:-${SPR[k].w * SPR[k].n}px 0}}`;
    }).join('');
    document.head.appendChild(style);
    Object.keys(SPR).forEach(function (k) { new Image().src = SPR[k].src; });   // preload
})();

// Efek sprite sekali putar (ledakan tabrakan, kilau koin) di tengah elemen "rect"
function spawnFx(key, rect, dur, scale, onGround) {
    const f = SPR[key], sc = scale || 1, w = f.w, h = f.h;     // ukuran elemen TETAP; pembesaran lewat transform supaya langkah animasi frame tetap pas
    const br = board.getBoundingClientRect();
    // onGround: kaki efek berdiri di dasar rintangan (debu & serpihan di tanah); jika tidak, efek di tengah elemen
    const fxBottom = onGround ? (br.bottom - rect.bottom - h * sc * (f.pb || 0)) : (br.bottom - (rect.top + rect.bottom) / 2 - h / 2);
    const el = document.createElement('div');
    el.style.cssText = 'position:absolute;pointer-events:none;z-index:20;' +
        `width:${w}px;height:${h}px;` +
        `left:${rect.left + rect.width / 2 - br.left - w / 2}px;` +
        `bottom:${fxBottom}px;` +
        `transform:scale(${sc});transform-origin:${onGround ? '50% 100%' : '50% 50%'};` +
        `background:url("${f.src}") 0 0/${w * f.n}px ${h}px no-repeat;` +
        `animation:spr-${key} ${dur}s steps(${f.n}) forwards;`;
    area.appendChild(el);
    el.addEventListener('animationend', function () { el.remove(); });
}
function hitAudio(o) {
    if (o && o.kind === 'fireball') return audio_boom;
    return (o && o.kind === 'bird') ? audio_bird : audio_wood;
}

const area = document.getElementById('area');
const board = document.getElementById('board');
const dino = document.getElementById('dino');
const scoreEl = document.getElementById('score');
const coinEl = document.getElementById('coin');

// 6 BIOME berurutan menurut skor. Tiap gambar sudah dibuat loop seamless (tepi kiri-kanan disambung dengan
// edge blending, TANPA mirror/flip) dan dipangkas di bawah supaya garis tanah ada di posisi yang sama
// di semua biome (g = posisi garis tanah sebagai pecahan tinggi gambar). w/h = ukuran gambar (px).
// Untuk menambah/mengganti biome: taruh gambar di images/background/ lalu ubah daftar ini (urutan = urutan muncul).
const BIOMES = [
    { name: 'Grassland',    src: 'images/background/biome-1-grassland.webp', w: 1752, h: 712, g: 0.8258 },
    { name: 'Forest',       src: 'images/background/biome-2-forest.webp',    w: 1752, h: 663, g: 0.8265 },
    { name: 'Flower Field', src: 'images/background/biome-3-flower.webp',    w: 1752, h: 724, g: 0.8260 },
    { name: 'Ruins',        src: 'images/background/biome-4-ruins.webp',     w: 1752, h: 703, g: 0.8265 },
    { name: 'Village',      src: 'images/background/biome-5-village.webp',   w: 1752, h: 684, g: 0.8260 },
    { name: 'Kingdom Gate', src: 'images/background/biome-6-gate.webp',      w: 1752, h: 719, g: 0.8261 }
];
const backgrounds = {};
BIOMES.forEach(function (b, i) { backgrounds[i] = "url('" + b.src + "')"; });
const BG_COUNT = BIOMES.length;

// Animasi burung (flying / hit / death): keyframes per animasi + preload sprite
const birdImgs = [];
(function injectBirdStyle() {
    const style = document.createElement('style');
    style.textContent = Object.keys(BIRD_ANIM).map(function (k) {
        const a = BIRD_ANIM[k];
        return `@keyframes bird-${k}{from{background-position:0 0}to{background-position:-${a.w * a.n * BIRD_SC}px 0}}`;
    }).join('') + '@keyframes bird-fadeout{0%,55%{opacity:1}100%{opacity:0}}';
    document.head.appendChild(style);
    Object.keys(BIRD_ANIM).forEach(function (k) {
        const im = new Image(); im.src = BIRD_ANIM[k].src;
        birdImgs.push(im);                        // simpan referensi agar tidak dibuang
        if (im.decode) im.decode().catch(function () {});
    });
})();

///////////////////////////////////////////////
/////////////////// STATE /////////////////////
///////////////////////////////////////////////
var isMoving = true;
let paused = false;               // true = game sedang di-pause (Esc)
let gameStarted = false;           // LOBBY: false selama lobby tampil, true setelah game dimulai
let flyMode = false;               // true = mode terbang, false = mode lari + lompat
let isJumping = false;
let jumpHeld = false;
let fastFall = false;
let jumpBufferTimer = 0;
let jumpCount = 0;
let currentJumpVelocity = JUMP_VELOCITY;
let dinoY = 0;
let dinoVY = 0;
let score = 0;
let coins = 0;
let bgX = 0;
let bgKey = -1;
let speed = BASE_SPEED;
let distanceToNext = 350;
let lastTime = 0;
let rafId = null;

const obstacles = [];              // { el, x, sx, sy, speedFactor, hitPad }
const coinList = [];               // { el, x }

let birdReady = true;              // burung selalu boleh muncul (ada sprite cadangan)
let groundFeet = 7;                // jarak kaki dino dari dasar area (px)
let dinoTopFromBottom = 160;       // jarak puncak kepala dino dari dasar area (px)

// Ukur dino saat berdiri di tanah, supaya tinggi burung pas dengan CSS Anda
function measureDino() {
    const a = board.getBoundingClientRect();   // 'bottom' elemen absolute dihitung dari #board
    const d = dino.getBoundingClientRect();
    groundFeet = Math.max(0, a.bottom - d.bottom);
    dinoTopFromBottom = Math.max(groundFeet + 40, a.bottom - d.top);
}

function birdBottom(levelName) {
    // Tinggi dihitung dari kepala dino yang sebenarnya, jadi burung selalu di udara
    if (levelName === 'atas') return dinoTopFromBottom + BIRD_OFFSET_HIGH;
    return dinoTopFromBottom + BIRD_OFFSET_LOW;   // 'tinggi'
}

// Gambar kotak hitbox (mode debug)
const debugEls = [];
function debugDraw(rects) {
    while (debugEls.length < rects.length) {
        const d = document.createElement('div');
        d.style.cssText = 'position:fixed;border:2px solid red;pointer-events:none;' +
                          'z-index:99999;box-sizing:border-box;';
        document.body.appendChild(d);
        debugEls.push(d);
    }
    debugEls.forEach(function (d, i) {
        const r = rects[i];
        if (!r) { d.style.display = 'none'; return; }
        d.style.display = 'block';
        d.style.left = r.left + 'px';
        d.style.top = r.top + 'px';
        d.style.width = (r.right - r.left) + 'px';
        d.style.height = (r.bottom - r.top) + 'px';
    });
}

// Helper
const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max + 1));
const spawnX = () => (area.clientWidth || window.innerWidth) + 80;

function pick(weights) {
    const total = weights.reduce((s, w) => s + w[1], 0);
    let r = Math.random() * total;
    for (const [value, weight] of weights) {
        if ((r -= weight) <= 0) return value;
    }
    return weights[0][0];
}

function getRect(el, pad) {
    const r = el.getBoundingClientRect();
    return {
        left: r.left + pad,
        right: r.right - pad,
        top: r.top + pad,
        bottom: r.bottom - pad
    };
}
function overlap(a, b) {
    return a.left < b.right && a.right > b.left &&
           a.top < b.bottom && a.bottom > b.top;
}

///////////////////////////////////////////////
/////////////// PRELOAD BACKGROUND ////////////
///////////////////////////////////////////////
// Penyebab framedrop saat ganti background: gambar besar baru di-decode
// pada saat pertama kali ditampilkan. Solusinya: decode semua gambar di awal.
const preloadedImages = [];
const bgSizes = {};                // ukuran asli tiap background (diisi saat preload)

// Progres loading asli (dibaca lobby.js untuk bar loading)
const loadState = { total: 0, done: 0 };
function getLoadProgress() {
    return loadState.total ? Math.min(1, loadState.done / loadState.total) : 0;
}

function preloadBackgrounds() {
    const tasks = Object.keys(backgrounds).map(function (key) {
        const value = backgrounds[key];
        const url = value.slice(5, -2);          // "url('xxx')" -> "xxx"
        const img = new Image();
        img.src = url;
        preloadedImages.push(img);               // simpan referensi agar tidak dibuang

        // Elemen 1px tersembunyi agar browser menyimpan gambar di cache render
        const keep = document.createElement('div');
        keep.style.cssText =
            'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.01;' +
            'pointer-events:none;z-index:-1;background-image:' + value + ';';
        document.body.appendChild(keep);

        loadState.total++;
        const decoded = img.decode
            ? img.decode().catch(function () {})
            : new Promise(function (resolve) { img.onload = img.onerror = resolve; });
        return decoded.then(function () {
            if (img.naturalWidth) bgSizes[key] = { w: img.naturalWidth, h: img.naturalHeight };
            loadState.done++;
        });
    });
    return Promise.all(tasks);
}

///////////////////////////////////////////////
/////////////////// KARAKTER (SPRITE) /////////
///////////////////////////////////////////////
let runClock = 0;
let airTime = 0;
let landingTimer = 0;
let hurtTimer = 0;
let playerDead = false;
let lastFrameKey = '';
let idleTimer = null;
let idleClock = 0;
let deathTimer = null;

function setStyle(prop, value) {
    dino.style.setProperty(prop, value, 'important');
}

// Tampilkan frame ke-col dari animasi anim (ganti gambar hanya jika animasinya berubah)
function showFrame(anim, col) {
    const key = anim.src + ':' + col;
    if (key === lastFrameKey) return;          // hindari menulis style yang sama

    const w = PLAYER_CELL_W * DINO_SCALE;
    const h = PLAYER_CELL_H * DINO_SCALE;

    if (lastFrameKey.indexOf(anim.src + ':') !== 0) {
        setStyle('background-image', 'url("' + anim.src + '")');
        setStyle('background-size', (w * anim.frames) + 'px ' + h + 'px');
    }
    lastFrameKey = key;
    setStyle('background-position', (-col * w) + 'px 0px');
}

// Ganti tampilan dino lama dengan karakter baru
function setupPlayer() {
    setStyle('width', (PLAYER_CELL_W * DINO_SCALE) + 'px');
    setStyle('height', (PLAYER_CELL_H * DINO_SCALE) + 'px');
    setStyle('background-repeat', 'no-repeat');
    setStyle('background-color', 'transparent');
    setStyle('animation', 'none');
    setStyle('border', 'none');

    // Animasi idle selama menunggu game dimulai
    showFrame(PLAYER_ANIM.idle, 0);
    idleTimer = setInterval(function () {
        idleClock++;
        showFrame(PLAYER_ANIM.idle, idleClock % PLAYER_ANIM.idle.frames);
    }, 160);
}

let playerReady = true;            // false jika gambar karakter gagal dimuat

const PLAYER_STYLE_PROPS = ['width', 'height', 'background-image', 'background-repeat',
                            'background-size', 'background-position', 'background-color',
                            'animation', 'border'];

// Jika gambar karakter tidak ketemu: kembalikan tampilan dino lama + tampilkan pesan
function revertPlayer(failed) {
    playerReady = false;
    if (idleTimer) { clearInterval(idleTimer); idleTimer = null; }
    PLAYER_STYLE_PROPS.forEach(function (p) { dino.style.removeProperty(p); });

    console.error('Gambar karakter tidak ditemukan:\n' + failed.join('\n'));
    const box = document.createElement('div');
    box.style.cssText =
        'position:fixed;left:10px;top:10px;z-index:99999;background:#b00020;color:#fff;' +
        'padding:8px 12px;border-radius:6px;font:13px/1.4 sans-serif;max-width:90vw;' +
        'word-break:break-all;pointer-events:none;';
    box.textContent = 'Gambar karakter tidak ditemukan:\n' + failed.join('\n');
    box.style.whiteSpace = 'pre-wrap';
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 12000);
}

function preloadPlayer() {
    const failed = [];
    const tasks = Object.keys(PLAYER_ANIM).map(function (name) {
        loadState.total++;
        return new Promise(function (resolve0) {
            const resolve = function () { loadState.done++; resolve0(); };
            const img = new Image();
            img.onload = function () {
                preloadedImages.push(img);
                (img.decode ? img.decode().catch(function () {}) : Promise.resolve()).then(resolve);
            };
            img.onerror = function () { failed.push(img.src); resolve(); };
            img.src = PLAYER_ANIM[name].src;
        });
    });
    return Promise.all(tasks).then(function () {
        if (failed.length) revertPlayer(failed);
    });
}

function updatePlayerAnim(dt) {
    if (!playerReady || playerDead) return;

    // STUN: pose pusing selama stun
    if (stunTimer > 0) {
        showFrame(PLAYER_ANIM.down, 0);
        return;
    }

    // Pose terluka sesaat setelah terkena rintangan
    if (hurtTimer > 0) {
        hurtTimer -= dt;
        showFrame(PLAYER_ANIM.down, 0);
        return;
    }

    // BATTLE MODE: animasi sendiri (idle / jalan di tempat / nunduk / terbang)
    if (typeof Battle !== 'undefined' && Battle.drivesPlayer()) { Battle.animate(dt); return; }

    // Lompat: frame mengikuti fisika (naik -> puncak -> turun)
    if (isJumping) {
        airTime += dt;
        let col;
        if (airTime < 0.06) col = 0;
        else if (dinoVY > 220) col = 1;
        else if (dinoVY > -220) col = 2;
        else col = 3;
        showFrame(PLAYER_ANIM.jump, col);
        return;
    }

    if (landingTimer > 0) {
        landingTimer -= dt;
        showFrame(PLAYER_ANIM.jump, 4);
        return;
    }

    // Lari: makin cepat game, makin cepat langkahnya
    const fps = 12 + ((speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)) * 6;
    runClock += dt * fps;
    showFrame(PLAYER_ANIM.run, Math.floor(runClock) % PLAYER_ANIM.run.frames);
}

// Animasi jatuh saat game over (berhenti di frame terbaring)
function playDeathAnim() {
    if (!playerReady) return;
    playerDead = true;
    let i = 0;
    showFrame(PLAYER_ANIM.down, 0);
    deathTimer = setInterval(function () {
        i++;
        if (i > DEATH_LAST_FRAME) {
            clearInterval(deathTimer);
            return;
        }
        showFrame(PLAYER_ANIM.down, i);
    }, 140);
}

///////////////////////////////////////////////
/////////////////// EFFECT ////////////////////
///////////////////////////////////////////////
function show_explode(o) {
    if (o && o.kind === 'fireball') { spawnFx('fx_fireball', o.rect(), 0.7, 1.5); return; }   // bola api bos
    const rect = o.el.getBoundingClientRect();
    if (o && o.kind === 'bird') { hitBird(o); return; }   // burung menabrak player: animasi 'hit'
    // tong ganda / tumpukan => ledakan lebih besar mengikuti lebar rintangan
    const sc = 1 + Math.max(0, o.gw / SPR.roll.w - 1) * 0.6;
    spawnFx('fx_barrel', rect, 0.8, sc, true);
}

///////////////////////////////////////////////
/////////////// HUD: NYAWA & KOIN /////////////
///////////////////////////////////////////////
// Hati pixel 9x9: o = garis tepi, r = isi, h = kilau (warna diatur di style.css: .heart .o/.r/.h)
const HEART_GRID = [
    '..oo.oo..',
    '.oRRoRRo.',
    'oRhRRRRRo',
    'oRhRRRRRo',
    'oRRRRRRRo',
    '.oRRRRRo.',
    '..oRRRo..',
    '...oRo...',
    '....o....'
];
function makeHeartSVG() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 9 9');
    svg.setAttribute('shape-rendering', 'crispEdges');
    HEART_GRID.forEach(function (row, y) {
        for (let x = 0; x < row.length; x++) {
            const c = row[x];
            if (c === '.') continue;
            const r = document.createElementNS(NS, 'rect');
            r.setAttribute('x', x); r.setAttribute('y', y);
            r.setAttribute('width', 1); r.setAttribute('height', 1);
            r.setAttribute('class', c === 'o' ? 'o' : (c === 'h' ? 'h' : 'r'));
            svg.appendChild(r);
        }
    });
    return svg;
}

let hearts = MAX_HEARTS;
let invulnTimer = 0;
let heartEls = [];
let hudCoinCount = null;

function createHUD() {
    // Wadah hati ada di index.html (#hearts). Jika tidak ada (HTML lama), buat wadah sendiri.
    let heartBox = document.getElementById('hearts');
    if (!heartBox) {
        heartBox = document.createElement('div');
        heartBox.style.cssText =
            'position:fixed;top:14px;right:16px;display:flex;gap:4px;z-index:20;pointer-events:none;';
        document.body.appendChild(heartBox);
    }

    for (let i = 0; i < MAX_HEARTS; i++) {
        const svg = makeHeartSVG();
        svg.setAttribute('width', '28');            // dioverride oleh .heart di style.css
        svg.setAttribute('height', '28');
        heartBox.appendChild(svg);
        heartEls.push(svg);
    }

    hudCoinCount = null;                             // #coin diperbarui langsung di collectCoin()
    renderHUD();
}

function renderHUD() {
    heartEls.forEach(function (svg, i) {
        const full = i < hearts;
        svg.setAttribute('class', 'heart ' + (full ? 'full' : 'empty'));
    });
    if (hudCoinCount) hudCoinCount.textContent = coins;
}

// Kilatan merah di tepi layar saat terkena rintangan
function flashDamage() {
    const el = document.getElementById('damage-flash');
    if (!el) return;
    el.classList.remove('on');
    void el.offsetWidth;                             // restart animasi
    el.classList.add('on');
}

function popHeart(i) {
    const svg = heartEls[i];
    if (!svg) return;
    svg.style.transform = 'scale(1.4)';
    setTimeout(function () { svg.style.transform = 'scale(1)'; }, 180);
}

function loseHearts(n) {
    const before = hearts;
    hearts = Math.max(0, hearts - n);
    renderHUD();
    for (let i = hearts; i < before; i++) popHeart(i);
}

function gainHeart() {
    if (hearts >= MAX_HEARTS) return;
    hearts++;
    renderHUD();
    popHeart(hearts - 1);
}

// Hadiah koin (mengalahkan Nameless Beast = 100, Naga = 1000). Koin ikut tersimpan seperti koin hasil lari.
function awardCoins(n, titleKey) {
    coins += n;
    coinEl.innerHTML = coins;
    renderHUD();
    if (typeof Sfx !== 'undefined') Sfx.play('reward');

    const old = document.getElementById('reward-pop');
    if (old) old.remove();
    const pop = document.createElement('div');
    pop.id = 'reward-pop';
    pop.innerHTML = '<div class="rw-title">' + I18n.t(titleKey) + '</div><div class="rw-coins"><i class="px-coin"></i> ' + I18n.t('reward.coins', { n: n }) + '</div>';
    board.appendChild(pop);
    setTimeout(function () { pop.remove(); }, 3600);

    // hujan kilau koin di sekitar karakter
    const dr = dino.getBoundingClientRect();
    const bursts = Math.min(14, 6 + Math.floor(n / 100));
    for (let i = 0; i < bursts; i++) {
        setTimeout(function () {
            if (!isMoving) return;
            const cx = dr.left + dr.width / 2 + (Math.random() - 0.5) * 320, cy = dr.top + (Math.random() - 0.7) * 220;
            spawnFx('fx_coin', { left: cx - 20, right: cx + 20, top: cy - 20, bottom: cy + 20, width: 40, height: 40 }, 0.45, 1.3);
        }, i * 80);
    }
}

function collectCoin() {
    coins++;
    coinEl.innerHTML = coins;
    // Koin hanya dipakai untuk belanja di Shop (tidak lagi memulihkan hati).
    renderHUD();
}

// Dipanggil saat dino menabrak rintangan
function hitObstacle(o, index) {
    loseHearts(o.damage);
    flashDamage();

    if (hearts <= 0) {
        gameOver(o);                     // nyawa habis
        return;
    }

    // Masih hidup: efek ledakan, rintangan hilang, dino kebal sementara
    show_explode(o);
    const sfx = hitAudio(o);
    sfx.currentTime = 0;
    sfx.play();
    if (o.kind !== 'bird') o.el.remove();   // burung dihapus sendiri setelah animasi 'hit' selesai
    obstacles.splice(index, 1);
    invulnTimer = INVULN_TIME;
    hurtTimer = 0.35;                    // pose terluka sesaat
}

function updateInvulnerability(dt) {
    if (invulnTimer <= 0) return;
    invulnTimer -= dt;
    // Dino berkedip selama kebal
    dino.style.opacity = (invulnTimer > 0 && Math.floor(invulnTimer * 10) % 2) ? '0.3' : '1';
}

///////////////////////////////////////////////
/////////////////// COIN //////////////////////
///////////////////////////////////////////////
function createCoin(x, bottom) {
    const el = document.createElement("div");
    el.className = "coin_sprite";
    el.style.cssText = `width:${SPR.coin.w}px;height:${SPR.coin.h}px;background:url("${SPR.coin.src}") 0 0/${SPR.coin.w * SPR.coin.n}px ${SPR.coin.h}px no-repeat;` +
        `animation:spr-coin 0.75s steps(${SPR.coin.n}) infinite;` +
        `animation-delay:${(-((x * 0.0017) % 0.75)).toFixed(2)}s;` +        // putaran tiap koin sedikit berbeda => deretan koin terlihat bergelombang
        'filter:drop-shadow(0 0 5px rgba(255,196,64,0.55));';              // kilau emas
    el.style.marginLeft = "0px";
    el.style.bottom = bottom + "px";
    el.style.transform = `translate3d(${x}px,0,0) scale(${COIN_SCALE})`;
    area.appendChild(el);
    coinList.push({ el, x, bottom });
}

// ----- Penempatan koin yang sadar rintangan -----
// Ukuran asli koin di CSS: 15x20 px + margin-bottom 80px, lalu diperbesar COIN_SCALE dari titik tengah.
const COIN_BASE_W = SPR.coin.w, COIN_BASE_H = SPR.coin.h, COIN_MARGIN_BOTTOM = 80;

function coinRect(x, bottom) {
    const w = COIN_BASE_W * COIN_SCALE, h = COIN_BASE_H * COIN_SCALE;
    const cx = x + COIN_BASE_W / 2, cy = bottom + COIN_MARGIN_BOTTOM + COIN_BASE_H / 2;
    return { l: cx - w / 2, r: cx + w / 2, b: cy - h / 2, t: cy + h / 2 };
}

// true jika koin di posisi ini tidak menyentuh rintangan mana pun (diberi jarak aman)
function coinFree(x, bottom, margin) {
    margin = (margin == null) ? 8 : margin;
    const c = coinRect(x, bottom);
    for (const o of obstacles) {
        if (c.r + margin > o.x && c.l - margin < o.x + o.gw &&
            c.t + margin > o.gb && c.b - margin < o.gb + o.gh) return false;
    }
    return true;
}

// Buat koin hanya jika tidak menabrak rintangan. Mengembalikan tepi kanan koin (0 jika tidak dibuat).
function placeCoin(x, bottom) {
    if (!coinFree(x, bottom)) return 0;
    createCoin(x, bottom);
    return coinRect(x, bottom).r;
}

// true jika ketinggian burung ini tidak memotong deretan koin yang sedang ada
// (burung lebih cepat dari koin, jadi akan menyalip dan menembus koin di ketinggian yang sama)
function birdBandClear(bottom) {
    const lo = bottom - 10, hi = bottom + BIRD_H * 1.25 + 10;
    for (const c of coinList) {
        if (c.x < -40) continue;                 // sudah lewat di kiri layar
        const r = coinRect(0, c.bottom);
        if (r.t > lo && r.b < hi) return false;
    }
    return true;
}

// Pola koin mode lari. Mengembalikan { shift, right }:
//   shift = berapa px box digeser ke kanan, right = tepi kanan koin paling kanan
function spawnCoinPattern(box, boxX) {
    const pattern = pick([['none', 45], ['arc', 30], ['row', 25]]);
    let shift = 0, right = 0;
    const put = function (x, b) { right = Math.max(right, placeCoin(x, b)); };

    if (pattern === 'arc') {
        // Lengkung koin MELEWATI ATAS box. Box digeser ke kanan supaya
        // koin di sisi kiri box tidak muncul tiba-tiba di tengah layar.
        shift = 190;
        box.x += shift;
        applyTransform(box);
        const cx = box.x + box.gw / 2;
        const boxTop = box.gb + box.gh;
        const peak = boxTop - 41;                  // titik tertinggi lengkung tepat di atas box
        for (let i = 0; i <= 10; i++) {
            const t = (i - 5) / 5;
            put(cx + (i - 5) * 44, 10 + peak * (1 - t * t));
        }
    } else if (pattern === 'row') {
        const h = pick([[10, 4], [70, 3], [120, 3]]);
        const count = randInt(3, 5);
        const startX = boxX + box.gw + 120;        // di belakang box, bukan di dalamnya
        for (let i = 0; i < count; i++) put(startX + i * 46, h);
    }
    return { shift: shift, right: right };
}

///////////////////////////////////////////////
/////////////////// OBSTACLE //////////////////
///////////////////////////////////////////////
function applyTransform(o) {
    o.el.style.transform =
        `translate3d(${o.x.toFixed(2)}px,0,0) scale(${o.sx},${o.sy})`;
}

// Rintangan darat: BARREL. 3 variasi: menggelinding (tunggal), dua berjejer, tumpukan segitiga.
const BARREL_TYPES = [
    ['roll', 40, 8, 0.5],      // [kunci sprite, bobot peluang, hitPad, durasi animasi (detik)]
    ['dbl', 35, 9, 0.9],
    ['tri', 25, 10, 0.9]
];
// Tumpukan 3 tong berbentuk segitiga: hitbox dibuat 2 bagian mengikuti siluet, jadi sudut kosong
// di kiri/kanan tong paling atas TIDAK membuat pemain mati. [kiri, kanan, atas, bawah] = fraksi ukuran sprite
const TRI_PARTS = [[0.27, 0.73, 0.00, 0.50], [0.08, 0.94, 0.45, 1.00]];

// Daftar kotak tabrakan sebuah rintangan (1 kotak, atau beberapa kotak jika punya 'parts')
function hitRects(o) {
    if (!o.parts) return [getRect(o.el, o.hitPad)];
    const r = o.el.getBoundingClientRect(), p = o.hitPad;
    return o.parts.map(function (q) {
        return { left: r.left + q[0] * r.width + p, right: r.left + q[1] * r.width - p,
                 top: r.top + q[2] * r.height + p, bottom: r.top + q[3] * r.height - p };
    });
}
function createBox(x, variant) {
    const t = BARREL_TYPES.find(function (b) { return b[0] === variant; }) ||
              pick(BARREL_TYPES.map(function (b) { return [b, b[1]]; }));
    const f = SPR[t[0]];
    const el = document.createElement("div");
    el.className = "box";
    el.style.cssText = `margin-left:0px;bottom:7px;transform-origin:bottom left;width:${f.w}px;height:${f.h}px;` +
        `background:url("${f.src}") 0 0/${f.w * f.n}px ${f.h}px no-repeat;`;   // diam: tampilkan frame pertama saja

    const o = {
        el, x,
        kind: 'barrel',
        sx: 1,
        sy: 1,
        speedFactor: 1,
        hitPad: t[2],
        parts: (t[0] === 'tri') ? TRI_PARTS : null,
        damage: DAMAGE_BOX
    };
    o.w = f.w;
    o.gw = f.w;                              // lebar visual (px)
    o.gb = 62;                               // tepi bawah dari dasar area (bottom 7px + margin CSS 55px)
    o.gh = f.h;                              // tinggi visual (px)
    applyTransform(o);
    area.appendChild(el);
    obstacles.push(o);
    return o;
}

///////////////////////////////////////////////
//////////// ANIMASI BURUNG (state) ///////////
///////////////////////////////////////////////
// State: 'flying' (default, loop) -> 'hit' (menabrak player) | 'death' (dihancurkan Zoltrak / shockwave).
// 'death' berprioritas tertinggi dan hanya dimainkan sekali. Burung yang sudah hit/death sudah dikeluarkan
// dari daftar `obstacles` (tidak ada hitbox lagi); elemennya hanya dimainkan sampai animasi selesai lalu dihapus.
const dyingBirds = [];             // { o, t, dur }

function setBirdAnim(o, state) {
    const a = BIRD_ANIM[state], w = a.w * BIRD_SC, h = a.h * BIRD_SC, st = o.spr.style;
    o.state = state;
    st.width = w + 'px'; st.height = h + 'px';
    st.marginLeft = (-w / 2) + 'px'; st.marginTop = (-h / 2) + 'px';      // titik tengah sprite = tengah kotak tabrakan
    st.backgroundImage = 'url("' + a.src + '")';
    st.backgroundSize = (w * a.n) + 'px ' + h + 'px';
    st.backgroundPosition = '0 0';
    if (a.loop) {
        st.animation = 'bird-' + state + ' ' + a.dur + 's steps(' + a.n + ') infinite';
        st.animationDelay = (-Math.random() * a.dur).toFixed(2) + 's';     // kepakan antarburung tidak seragam
    } else {
        st.animationDelay = '0s';
        st.animation = 'bird-' + state + ' ' + a.dur + 's steps(' + a.n + ') forwards' +
            (state === 'hit' ? ', bird-fadeout ' + a.dur + 's linear forwards' : '');
    }
}

function finishBird(o) {
    const i = dyingBirds.findIndex(function (d) { return d.o === o; });
    if (i >= 0) dyingBirds.splice(i, 1);
    o.el.remove();
}

function playBirdEnd(o, state) {
    if (o.state === 'death' || o.state === state) return false;   // death tidak boleh terganggu / diulang
    setBirdAnim(o, state);
    o.speedFactor = 1;                                            // tidak lagi terbang maju: ikut laju dunia
    o.spr.addEventListener('animationend', function (e) {
        if (e.animationName === 'bird-' + state) finishBird(o);
    });
    dyingBirds.push({ o: o, t: 0, dur: BIRD_ANIM[state].dur });
    return true;
}
function hitBird(o) { playBirdEnd(o, 'hit'); }      // menabrak player
function killBird(o) { return playBirdEnd(o, 'death'); }   // dihancurkan Zoltrak / shockwave

function updateDyingBirds(dt) {
    for (let i = dyingBirds.length - 1; i >= 0; i--) {
        const d = dyingBirds[i];
        d.t += dt;
        d.o.x -= speed * d.o.speedFactor * dt;
        applyTransform(d.o);
        if (d.t > d.dur + 0.5 || d.o.x < -400) finishBird(d.o);   // pengaman jika animationend tidak terpicu
    }
}

// Rintangan terbang: tinggi terbang & ukuran acak
function createBird(x, bottomOverride) {
    let levelName = pick(BIRD_LEVELS);
    if (bottomOverride == null && !birdBandClear(birdBottom(levelName))) {
        const other = levelName === 'atas' ? 'tinggi' : 'atas';   // ketinggian lain jika ini sedang berisi koin
        if (birdBandClear(birdBottom(other))) levelName = other;
    }
    const bottomPx = (bottomOverride != null) ? bottomOverride : birdBottom(levelName);
    const el = document.createElement("div");
    el.className = "bird";
    el.style.position = "absolute";
    el.style.marginLeft = "0px";
    el.style.bottom = bottomPx + "px";
    el.style.width = BIRD_W + "px";
    el.style.height = BIRD_H + "px";
    el.style.transformOrigin = "bottom left";
    const spr = document.createElement("div");           // visual burung (child); el = kotak tabrakan 98x97
    spr.className = "bird-spr";
    el.appendChild(spr);

    const s = rand(0.9, 1.2);
    const o = {
        el, x,
        sx: s,
        sy: s,
        speedFactor: rand(BIRD_SPEED_MIN, BIRD_SPEED_MAX),   // burung lebih cepat dari latar
        kind: 'bird',
        state: 'flying',
        spr: spr,
        hitPad: 27,                     // sprite punya ruang kosong, hitbox dikecilkan
        damage: DAMAGE_BIRD
    };
    o.w = BIRD_W * s;
    o.gw = BIRD_W * s;
    o.gb = bottomPx;
    o.gh = BIRD_H * s;
    setBirdAnim(o, 'flying');
    applyTransform(o);
    area.appendChild(el);
    obstacles.push(o);
    return o;
}

// ----- Mode terbang: tumpukan box di tanah + burung di ketinggian acak -----
function spawnFlyCoins(x0) {
    const H = area.clientHeight || window.innerHeight;
    const type = pick([['row', 35], ['wave', 40], ['ring', 25]]);
    // tinggi pola di atas 'base', agar koin teratas tidak melewati batas terbang karakter
    const topExtra = type === 'row' ? 115 : (type === 'wave' ? 195 : 267);
    const base = rand(0, Math.max(10, H - 130 - topExtra));
    let right = 0;
    const put = function (x, b) { right = Math.max(right, placeCoin(x, b)); };

    if (type === 'row') {
        const n = randInt(4, 6);
        for (let i = 0; i < n; i++) put(x0 + i * 46, base);
    } else if (type === 'wave') {
        for (let i = 0; i < 6; i++) put(x0 + i * 46, base + 40 + Math.sin(i * 0.9) * 40);
    } else {
        for (let i = 0; i < 10; i++) {
            const a = i / 10 * Math.PI * 2;
            put(x0 + 80 + Math.cos(a) * 72, base + 80 + Math.sin(a) * 72);
        }
    }
    return right;
}

function pickFlyBirdBottom() {
    const H = area.clientHeight || window.innerHeight;
    // Di bawah blockTop burung pasti menabrak karakter yang diam di tanah, jadi harus terbang.
    // Sisanya lebih tinggi (bisa lewat dari bawah atau dari atas).
    const blockTop = GROUND + PLAYER_CELL_H * DINO_SCALE - DINO_PAD - 14 - 10;
    const high = Math.max(blockTop + 60, H - FLY_TOP_MARGIN - BIRD_H * 1.2);
    const roll = function () {
        return Math.random() < FLY_BIRD_LOW_CHANCE
            ? rand(GROUND + 10, blockTop)
            : rand(blockTop + 30, high);
    };
    let b = roll();
    for (let i = 0; i < 8 && !birdBandClear(b); i++) b = roll();   // hindari ketinggian yang sedang berisi koin
    return b;
}

function spawnFlyObstacle(x) {
    let o;
    let isBird = false;
    let flockOffset = 0;
    let coinRight = 0;

    if (score > FLY_BIRD_START_SCORE && Math.random() < FLY_BIRD_CHANCE) {
        isBird = true;
        o = createBird(x, pickFlyBirdBottom());
        if (Math.random() < FLY_BIRD_FLOCK_CHANCE) {      // kadang 2 burung berurutan, ketinggian berbeda
            flockOffset = speed * 0.7 + 120;
            createBird(x + flockOffset, pickFlyBirdBottom());
        }
    } else {
        o = createBox(x);                                  // barrel acak (menggelinding / dua / tumpuk tiga)
        coinRight = spawnFlyCoins(x + 220);
    }

    // Burung dibuat lebih rapat dan acak supaya sering muncul
    const minGap = isBird ? speed * 0.55 + 120 : speed * 0.85 + 160;
    const extra = isBird
        ? pick([[rand(0, 60), 40], [rand(60, 220), 40], [rand(220, 420), 20]])
        : pick([[rand(0, 80), 30], [rand(80, 260), 50], [rand(260, 480), 20]]);
    distanceToNext = Math.max(o.w + flockOffset + minGap + extra * GAP_MUL, coinRight ? coinRight - x + 100 : 0);
    if (typeof Potions !== 'undefined') Potions.onSpawn(o);   // peluang drop potion
}

function spawnObstacle() {
    // NAMELESS BEAST: 10% peluang tiap rintangan baru (lihat beast.js)
    if (typeof Beast !== 'undefined' && Beast.trySpawn()) {
        distanceToNext = speed * 0.9 + 320;    // beast menggantikan rintangan ini; beri jeda sebelum rintangan berikutnya
        return;
    }
    const x = spawnX();
    if (flyMode) { spawnFlyObstacle(x); return; }
    let o;
    let coinInfo = { shift: 0, right: 0 };

    if (birdReady && score > BIRD_START_SCORE && Math.random() < BIRD_CHANCE &&
        (birdBandClear(birdBottom('tinggi')) || birdBandClear(birdBottom('atas')))) {
        o = createBird(x);
    } else {
        o = createBox(x);
        coinInfo = spawnCoinPattern(o, x);
    }

    // Jarak ke rintangan berikutnya: acak, tapi selalu cukup untuk mendarat
    // dan lompat lagi (burung lebih cepat, jadi diberi faktor pengaman)
    const minGap = speed * AIR_TIME * JUMP_GAP_FACTOR + 120;
    const extra = pick([
        [rand(0, 90), 25],
        [rand(90, 300), 50],
        [rand(300, 600), 25]
    ]);
    // jarak ke rintangan berikutnya juga harus melewati semua koin (dan pergeseran box jika ada)
    distanceToNext = Math.max(o.w + coinInfo.shift + minGap + extra * GAP_MUL,
                              coinInfo.right ? coinInfo.right - x + 100 : 0);
    if (typeof Potions !== 'undefined') Potions.onSpawn(o);   // peluang drop potion
}

///////////////////////////////////////////////
/////////////////// JUMP //////////////////////
///////////////////////////////////////////////
function startJump(velocity) {
    isJumping = true;
    jumpHeld = true;
    jumpCount++;
    currentJumpVelocity = velocity;
    airTime = 0;
    dinoVY = velocity;
    audio_jump.currentTime = 0;
    audio_jump.play();
    dino.setAttribute('class', 'freeze');
}

// ---- STUN (Roar Shockwave Nameless Beast, lihat beast.js) ----
// Selama stun: tidak bisa lompat / terbang / pakai skill. Fisika tetap jalan (jatuh ke tanah).
let stunTimer = 0;                 // sisa detik stun
let physHeld = false;              // tombol lompat masih ditekan secara fisik (untuk mode terbang)
let stunHaloEl = null;

function isStunned() { return stunTimer > 0; }

function setStunFx(on) {
    if (on && !stunHaloEl) {
        stunHaloEl = document.createElement('div');
        stunHaloEl.id = 'stun-halo';
        dino.appendChild(stunHaloEl);
    } else if (!on && stunHaloEl) {
        stunHaloEl.remove();
        stunHaloEl = null;
    }
}

// Mengembalikan true jika stun benar-benar terjadi (false = kebal karena Purple Potion)
function applyStun(sec) {
    if (playerDead || !isMoving) return false;
    if (typeof Potions !== 'undefined' && Potions.isImmune()) return false;
    stunTimer = Math.max(stunTimer, sec);
    jumpHeld = false;
    fastFall = false;
    jumpBufferTimer = 0;
    setStunFx(true);
    return true;
}

function updateStun(dt) {
    if (stunTimer <= 0) return;
    stunTimer -= dt;
    if (stunTimer <= 0) {
        stunTimer = 0;
        setStunFx(false);
        if (flyMode && physHeld) jumpHeld = true;   // masih menahan tombol: lanjut terbang
    }
}

function jump() {
    if (!isMoving || !gameStarted || paused) return;   // abaikan input sebelum game dimulai / saat pause
    if (typeof Battle !== 'undefined' && Battle.drivesPlayer()) { Battle.pointer(true); return; }   // BATTLE MODE: klik / sentuh = naik
    physHeld = true;
    if (stunTimer > 0) return;                         // STUN: input lompat diabaikan
    if (flyMode) { jumpHeld = true; return; } // mode terbang: tahan = naik
    jumpHeld = true;

    if (!isJumping) {
        jumpCount = 0;
        startJump(JUMP_VELOCITY);
    } else if (jumpCount < MAX_JUMPS) {
        startJump(DOUBLE_JUMP_VELOCITY);
    } else {
        jumpBufferTimer = JUMP_BUFFER;
    }
}

function releaseJump() {
    if (typeof Battle !== 'undefined' && Battle.drivesPlayer()) Battle.pointer(false);
    physHeld = false;
    jumpHeld = false;
}

// Klik/sentuh sudah ditangani di bawah, jadi onclick="jump()" bawaan HTML dilepas
// agar 1 klik tidak memicu lompatan dua kali
document.body.removeAttribute('onclick');

window.addEventListener('keydown', function (e) {
    if (e.code === 'Escape') {                 // Esc = pause / lanjutkan
        e.preventDefault();
        if (!e.repeat) togglePause();
        return;
    }
    if (paused) return;                        // saat pause, tombol dipakai menu (panah, Enter, Space)
    if (typeof Battle !== 'undefined' && Battle.key(e, true)) return;   // BATTLE MODE: WASD / panah / spasi
    if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (!e.repeat) jump();
    } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        if (stunTimer <= 0) fastFall = true;
    }
});
window.addEventListener('keyup', function (e) {
    if (typeof Battle !== 'undefined' && Battle.key(e, false)) return;
    if (e.code === 'Space' || e.code === 'ArrowUp') releaseJump();
    else if (e.code === 'ArrowDown') fastFall = false;
});
window.addEventListener('touchstart', function () { jump(); }, { passive: true });
window.addEventListener('touchend', releaseJump);
window.addEventListener('mousedown', function () { jump(); });
window.addEventListener('mouseup', releaseJump);

// Fisika mode terbang: tahan = dorong naik, lepas = jatuh pelan
function updateFly(dt) {
    const H = area.clientHeight || window.innerHeight;
    const maxY = Math.max(120, H - GROUND - PLAYER_CELL_H * DINO_SCALE - FLY_TOP_MARGIN);

    if (jumpHeld) dinoVY += FLY_THRUST * dt;
    dinoVY -= FLY_GRAVITY * dt;
    dinoVY = Math.max(-FLY_MAX_FALL, Math.min(FLY_MAX_RISE, dinoVY));
    dinoY += dinoVY * dt;

    if (dinoY <= 0) { dinoY = 0; if (dinoVY < 0) dinoVY = 0; }
    if (dinoY >= maxY) { dinoY = maxY; if (dinoVY > 0) dinoVY = 0; }

    isJumping = dinoY > 0;                 // di udara = pakai frame lompat/terbang, di tanah = lari
    const cls = isJumping ? 'freeze' : '';
    if (dino.className !== cls) dino.className = cls;
    dino.style.marginBottom = (GROUND + dinoY).toFixed(2) + "px";
}

function updateDino(dt) {
    if (flyMode) { updateFly(dt); return; }
    if (jumpBufferTimer > 0) jumpBufferTimer -= dt;
    if (!isJumping) return;

    if (!jumpHeld && dinoVY > currentJumpVelocity * SHORT_HOP_CUT) {
        dinoVY = currentJumpVelocity * SHORT_HOP_CUT;
    }

    let g = dinoVY > 0 ? GRAVITY_UP : GRAVITY_DOWN;
    if (fastFall && dinoVY <= 0) g = FAST_FALL_GRAVITY;

    const newVY = dinoVY - g * dt;
    dinoY += ((dinoVY + newVY) / 2) * dt;
    dinoVY = newVY;

    if (dinoY <= 0) {
        dinoY = 0;
        dinoVY = 0;
        isJumping = false;
        landingTimer = 0.08;           // pose mendarat sesaat
        jumpCount = 0;
        dino.setAttribute('class', '');

        if (jumpBufferTimer > 0) {
            jumpBufferTimer = 0;
            startJump(JUMP_VELOCITY);
        }
    }
    dino.style.marginBottom = (GROUND + dinoY).toFixed(2) + "px";
}

///////////////////////////////////////////////
/////////////////// GAME LOOP /////////////////
///////////////////////////////////////////////
// ===================================================================
// BACKGROUND: 6 BIOME, PARALLAX 2 LAPISAN, LOOP SEAMLESS, CROSSFADE
// ===================================================================
// - Biome berganti tiap BIOME_SCORE_STEP skor, urutan tetap (tidak diacak). Biome terakhir menetap.
// - Tiap biome = 1 gambar (sudah disambung seamless di sisi kiri-kanan, TANPA mirror/flip) yang
//   dipasang sebagai 2 lapisan parallax:
//     BELAKANG : seluruh gambar (langit, awan, gunung, pepohonan, bangunan) -> bergerak lambat
//     DEPAN    : hanya pita tanah (rumput tepi + tanah) -> bergerak mengikuti laju rintangan
// - Pergantian biome = crossfade (tanpa fade to black). Lapisan lama tetap penuh sampai yang baru siap.
// - Semua gambar sudah di-preload & di-decode saat loading. Gerakan memakai transform (GPU) + delta time.
// - Background murni visual: tidak membaca/mengubah state gameplay selain membaca `score` dan `speed`.
let groups = [];                   // grup biome yang sedang ada di DOM (maks. 2: lama + baru)
let curGroup = null;               // biome yang sedang tampil penuh
let nextGroup = null;              // biome berikutnya (disiapkan / sedang di-fade-in)
let fadeT = 0;                     // progres crossfade (detik), 0 = belum mulai
let groupSeq = 0;

function bgSize(i) { return { w: BIOMES[i].w, h: BIOMES[i].h }; }

function biomeForScore(s) {
    return Math.min(BG_COUNT - 1, Math.floor(Math.max(0, s) / BIOME_SCORE_STEP));
}

function makeStrip(parent, key) {
    const st = document.createElement('div');
    st.style.cssText =
        'position:absolute;left:0;bottom:0;background-repeat:repeat-x;background-position:0 0;' +
        'will-change:transform;backface-visibility:hidden;background-image:' + backgrounds[key] + ';';
    parent.appendChild(st);
    return st;
}

function createGroup(idx, phase) {
    const root = document.createElement('div');
    root.style.cssText =
        'position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;' +
        'opacity:0;will-change:opacity;z-index:' + (-1000 + (groupSeq++)) + ';';
    const back = document.createElement('div');
    back.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;';
    const front = document.createElement('div');
    front.style.cssText =
        'position:absolute;left:0;bottom:0;width:100%;overflow:hidden;' +
        '-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 6px);' +
        'mask-image:linear-gradient(to bottom,transparent 0,#000 6px);';
    root.appendChild(back);
    root.appendChild(front);
    const g = {
        idx: idx, root: root, front: front,
        backStrip: makeStrip(back, idx), frontStrip: makeStrip(front, idx),
        P: 1, phase: phase
    };
    board.insertBefore(root, board.firstChild);
    groups.push(g);
    layoutGroup(g);
    positionGroup(g);
    return g;
}

// Geometri sebuah biome: gambar diperbesar secukupnya & digeser ke bawah supaya jalan setapaknya
// berada BG_GROUND_PX dari dasar layar (tempat kaki karakter & rintangan berdiri). Rasio gambar tetap.
function bgGeom(i, bh) {
    const b = BIOMES[i];
    const shift0 = Math.max(0, (bh * (1 - b.g) - BG_GROUND_PX) / b.g);  // px gambar turun melewati dasar layar (pas menutupi layar)
    const Hs = Math.round((bh + shift0) * BG_ZOOM);                     // diperbesar: bagian atas (langit) terpotong
    const shift = Hs * (1 - b.g) - BG_GROUND_PX;                        // jalan setapak tetap BG_GROUND_PX dari dasar layar
    const P = Math.max(1, Math.round(b.w * Hs / b.h));                  // lebar satu putaran
    return { shift: Math.round(shift), Hs: Hs, P: P };
}

function layoutGroup(g) {
    const b = BIOMES[g.idx];
    const bh = board.clientHeight || window.innerHeight, bw = board.clientWidth || window.innerWidth;
    const m = bgGeom(g.idx, bh);
    g.P = m.P;
    [g.backStrip, g.frontStrip].forEach(function (st) {
        st.style.bottom = (-m.shift) + 'px';
        st.style.width = (bw + m.P + 2) + 'px';
        st.style.height = m.Hs + 'px';
        st.style.backgroundSize = m.P + 'px ' + m.Hs + 'px';
    });
    // pita depan: dari sedikit di atas jalan setapak sampai dasar layar
    g.front.style.height = Math.round(BG_GROUND_PX + bh * 0.004) + 'px';
}

// Latar statis sebelum game mulai: sama persis dengan lapisan biome pertama supaya tidak melompat
function layoutBoardBg() {
    const bh = board.clientHeight || window.innerHeight, m = bgGeom(0, bh);
    board.style.backgroundRepeat = 'repeat-x';
    board.style.backgroundSize = m.P + 'px ' + m.Hs + 'px';
    board.style.backgroundPosition = '0 ' + (bh + m.shift - m.Hs) + 'px';
}

function positionGroup(g) {
    const d = -bgX;                                  // jarak tempuh dunia (px)
    const ob = (((g.phase + d * BG_BACK_FACTOR) % g.P) + g.P) % g.P;
    const of = (((g.phase + d * BG_FRONT_FACTOR) % g.P) + g.P) % g.P;
    g.backStrip.style.transform = 'translate3d(' + (-ob).toFixed(2) + 'px,0,0)';
    g.frontStrip.style.transform = 'translate3d(' + (-of).toFixed(2) + 'px,0,0)';
}

function layoutAllStrips() {
    groups.forEach(function (g) { layoutGroup(g); positionGroup(g); });
}

function setupBgLayers() {
    const cs = getComputedStyle(board);
    if (cs.position === 'static') board.style.position = 'relative';
    board.style.isolation = 'isolate';               // agar z-index negatif tetap di atas background board
    const first = biomeForScore(score);
    curGroup = createGroup(first, first === 0 ? 0 : Math.random() * 1000);
    curGroup.root.style.opacity = '1';
    bgKey = first;
    window.addEventListener('resize', layoutAllStrips);
}

function removeGroup(g) {
    if (!g) return;
    g.root.remove();
    const i = groups.indexOf(g);
    if (i >= 0) groups.splice(i, 1);
}

// Siapkan biome berikutnya sedikit sebelum batas skor: opacity nyaris 0 (tak terlihat) tapi sudah digambar browser
function prepareNext(idx) {
    if (nextGroup || idx >= BG_COUNT) return;
    nextGroup = createGroup(idx, Math.random() * 1000);
    nextGroup.root.style.opacity = '0.004';
    fadeT = 0;
}

function updateBackground(dt) {
    bgX -= speed * dt;
    if (!curGroup) return;

    const want = biomeForScore(score);               // biome yang seharusnya tampil menurut skor

    if (!nextGroup && curGroup.idx < BG_COUNT - 1) {
        const limit = (curGroup.idx + 1) * BIOME_SCORE_STEP;
        if (score >= limit - BG_PREWARM_SCORE) prepareNext(curGroup.idx + 1);
    }

    // crossfade dimulai TEPAT saat skor mencapai batas biome (tidak pernah lebih awal)
    if (nextGroup && want >= nextGroup.idx) {
        fadeT += (typeof Battle !== 'undefined' && Battle.holdsWorld()) ? 0 : dt;   // BATTLE MODE: background diam, biome tidak berganti
        const p = Math.min(1, fadeT / BG_FADE_SECONDS);
        nextGroup.root.style.opacity = (p * p * (3 - 2 * p)).toFixed(4);   // smoothstep
        if (p >= 1) {                                // lapisan lama sudah tertutup penuh: aman dibuang
            removeGroup(curGroup);
            curGroup = nextGroup; nextGroup = null; fadeT = 0;
            curGroup.root.style.opacity = '1';
            bgKey = curGroup.idx;
        }
    }

    groups.forEach(positionGroup);
}

function updateObstacles(dt) {
    const dinoRect = getRect(dino, DINO_PAD);

    for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.x -= speed * o.speedFactor * dt;
        applyTransform(o);

        if (o.x < -250) {
            o.el.remove();
            obstacles.splice(i, 1);
            continue;
        }

        // PARRY: perisai menangkis tong / burung sebelum sempat mengenai karakter (tanpa damage)
        if (typeof Parry !== 'undefined' && Parry.active && hitRects(o).some(function (h) { return Parry.hitsRect(h); })) {
            Parry.blockObstacle(o);
            continue;
        }

        if (invulnTimer <= 0 && hitRects(o).some(function (h) { return overlap(dinoRect, h); })) {
            hitObstacle(o, i);
            if (!isMoving) return;
        }
    }
}

function updateCoins(dt) {
    const dinoRect = getRect(dino, DINO_PAD / 2);

    for (let i = coinList.length - 1; i >= 0; i--) {
        const c = coinList[i];
        c.x -= speed * dt;
        c.el.style.transform = `translate3d(${c.x.toFixed(2)}px,0,0) scale(${COIN_SCALE})`;

        if (c.x < -250) {
            c.el.remove();
            coinList.splice(i, 1);
            continue;
        }

        if (overlap(dinoRect, getRect(c.el, 0))) {
            collectCoin();
            audio_coin.currentTime = 0;
            audio_coin.play();
            const ce = c.el;                 // koin cepat hilang, digantikan ledakan kilau
            spawnFx('fx_coin', ce.getBoundingClientRect(), 0.4, 1);
            ce.style.transition = 'opacity .08s ease-out';
            ce.style.opacity = '0';
            setTimeout(function () { ce.remove(); }, 100);
            coinList.splice(i, 1);
        }
    }
}

function loop(time) {
    if (!isMoving) return;

    const dt = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;

    // BATTLE MODE (battle.js): saat Boss / Miniboss ada, dunia endless runner berhenti total
    const hold = (typeof Battle !== 'undefined') && Battle.holdsWorld();
    const targetSpeed = hold ? 0 : Math.min(BASE_SPEED + score * SPEED_GAIN, MAX_SPEED);
    speed += (targetSpeed - speed) * Math.min(1, (hold ? Battle.BRAKE : SPEED_SMOOTHING) * dt);
    if (hold && speed < 1.5) speed = 0;

    if (!hold) {                       // skor & spawn rintangan hanya jalan di endless runner
        score += speed * dt * 0.75;
        scoreEl.innerHTML = Math.floor(score);

        distanceToNext -= speed * dt;
        if (distanceToNext <= 0) spawnObstacle();
    }

    updateBackground(dt);
    if (typeof Battle !== 'undefined') Battle.update(dt);                       // BATTLE MODE: kontrol manual karakter
    if (!(typeof Battle !== 'undefined' && Battle.drivesPlayer())) updateDino(dt);   // fisika lompat lama hanya di endless runner
    updatePlayerAnim(dt);
    updateInvulnerability(dt);
    updateCoins(dt);
    updateObstacles(dt);
    updateDyingBirds(dt);
    if (typeof Potions !== 'undefined') Potions.update(dt);   // POTION & ZOLTRAK
    if (typeof Parry !== 'undefined') Parry.update(dt);        // PARRY
    if (typeof Boss !== 'undefined') Boss.update(dt);      // BOSS: naga
    updateStun(dt);
    if (typeof Beast !== 'undefined') Beast.update(dt);    // NAMELESS BEAST: Roar Shockwave

    if (DEBUG_HITBOX) {
        debugDraw([getRect(dino, DINO_PAD)].concat(
            obstacles.reduce(function (acc, o) { return acc.concat(hitRects(o)); }, [])
        ));
    }

    if (isMoving) rafId = requestAnimationFrame(loop);
}

function startGame(mode) {
    applyDifficulty();                      // pakai pilihan terbaru dari Setting
    applyCharacter();
    flyMode = (mode === 'fly');             // dari lobby: 'run' atau 'fly'
    gameStarted = true;                    // LOBBY: input lompat mulai aktif
    if (idleTimer) { clearInterval(idleTimer); idleTimer = null; }
    dino.style.transition = 'none';
    dino.style.marginBottom = GROUND + 'px';
    measureDino();
    setupBgLayers();
    createHUD();
    if (typeof Boss !== 'undefined') Boss.init();          // BOSS: naga
    if (typeof Potions !== 'undefined') Potions.init();    // POTION & ZOLTRAK: HUD & shortcut (sesuai keybind)
    if (typeof Parry !== 'undefined') Parry.init();        // PARRY: slot di bar potion
    if (typeof Beast !== 'undefined') Beast.init();        // NAMELESS BEAST
    scoreEl.innerHTML = 0;
    coinEl.innerHTML = 0;
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
}

///////////////////////////////////////////////
/////////////////// PAUSE /////////////////////
///////////////////////////////////////////////
function pauseGame() {
    if (paused || !gameStarted || !isMoving) return;
    paused = true;
    jumpHeld = false;
    fastFall = false;
    if (typeof Battle !== 'undefined') Battle.clearInput();   // tidak ada tombol yang "tersangkut" saat pause
    if (typeof Parry !== 'undefined') Parry.clear();
    Lobby.pauseMusic();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    board.classList.add('paused');          // animasi sprite ikut berhenti (lihat style.css)
    Lobby.showPause({ onContinue: resumeGame, onQuit: quitGame });
}

function resumeGame() {
    if (!paused) return;
    paused = false;
    Lobby.hidePause();
    board.classList.remove('paused');
    Lobby.resumeMusic();
    if (!isMoving) return;
    lastTime = performance.now();           // supaya waktu pause tidak dihitung sebagai dt
    rafId = requestAnimationFrame(loop);
}

function togglePause() {
    if (paused) {
        if (!Lobby.isSettingsOpen()) resumeGame();
    } else {
        pauseGame();
    }
}

function quitGame() {
    Lobby.saveRun(score, coins);            // skor terbaik & koin run ini tetap tersimpan
    Lobby.quit();                           // kembali ke lobby
}

// Pindah tab / minimize: otomatis pause supaya tidak mati saat ditinggal
document.addEventListener('visibilitychange', function () {
    if (document.hidden) pauseGame();
});

///////////////////////////////////////////////
/////////////////// GAME OVER /////////////////
///////////////////////////////////////////////
function gameOver(o) {
    isMoving = false;
    if (typeof Battle !== 'undefined') Battle.onGameOver();
    if (typeof Parry !== 'undefined') Parry.clear();
    Lobby.stopMusic();                     // musik memudar saat game over
    stunTimer = 0; setStunFx(false);
    Lobby.onGameOver(score, coins);        // LOBBY: simpan skor terbaik & total koin
    if (rafId) cancelAnimationFrame(rafId);

    document.getElementById('game-over').style.display = 'block';
    document.getElementById('final_score').innerHTML = Math.floor(score);
    const finalCoin = document.getElementById('final_coin');
    if (finalCoin) finalCoin.innerHTML = coins;

    show_explode(o);
    const sfx = hitAudio(o);
    sfx.currentTime = 0;
    sfx.play();

    dino.style.opacity = '1';
    dino.setAttribute('class', 'freeze');
    playDeathAnim();
    if (o.kind !== 'bird') o.el.style.display = 'none';          // diganti animasi ledakan (burung: animasi 'hit' sendiri)
    obstacles.forEach(function (ob) { ob.el.style.animationPlayState = 'paused'; if (ob.spr && ob !== o) ob.spr.style.animationPlayState = 'paused'; });

    sfx.onended = function () {
        audio_lose.play();
    };
}

// Dipanggil dari lobby (Pengaturan > Suara)
function setMuted(m) {
    [audio_coin, audio_jump, audio_lose, audio_explosion, audio_wood, audio_bird, audio_boom].forEach(function (a) { a.muted = !!m; });
    if (typeof Potions !== 'undefined') Potions.setMuted(m);   // SFX potion & Zoltrak
    if (typeof Beast !== 'undefined') Beast.setMuted(m);       // SFX Nameless Beast
}

function retryGame() {
    Lobby.skipNext();                      // LOBBY: Retry langsung main, tanpa lewat lobby
    document.getElementById('game-over').style.display = 'none';
    location.reload();
}

// ---- Pengaturan dari lobby: tingkat kesulitan, karakter, volume SFX ----
function applyDifficulty() {
    const d = Lobby.getDifficulty();
    BASE_SPEED = 340 * d.speed;
    MAX_SPEED = 760 * d.maxSpeed;
    SPEED_GAIN = 0.035 * d.gain;
    BIRD_START_SCORE = 300 * d.birdStart;
    BIRD_CHANCE = Math.min(0.7, 0.35 * d.birdChance);
    FLY_BIRD_START_SCORE = 60 * d.birdStart;
    FLY_BIRD_CHANCE = Math.min(0.9, 0.7 * d.birdChance);
    DAMAGE_BOX = 1;                  // barrel selalu 1 hati, apa pun tingkat kesulitannya
    DAMAGE_BIRD = d.damageBird;
    INVULN_TIME = d.invuln;
    GAP_MUL = d.gap;
    JUMP_GAP_FACTOR = d.jumpGap;
    if (!isMoving || !gameStarted) speed = BASE_SPEED;
}
function applyCharacter() {
    PLAYER_FOLDER = Lobby.getCharFolder();
    ['idle', 'run', 'jump', 'down'].forEach(function (k) { PLAYER_ANIM[k].src = PLAYER_FOLDER + k + ".webp"; });
}
function applySfxVolume() {
    const v = Lobby.getSfxVol() / 100;
    [audio_coin, audio_jump, audio_lose, audio_explosion, audio_wood, audio_bird, audio_boom].forEach(function (a) { a.volume = v; });
    if (typeof Potions !== 'undefined') Potions.setVolume(v);
    if (typeof Beast !== 'undefined') Beast.setVolume(v);
}
applyDifficulty();
applyCharacter();
applySfxVolume();

setupPlayer();

// Muat semua gambar di latar belakang (maks. 10 detik). Menu langsung tampil;
// layar loading baru muncul setelah pemain menekan Play (lihat lobby.js).
const assetsReady = Promise.race([
    Promise.all([preloadBackgrounds(), preloadPlayer()]),
    new Promise(function (resolve) { setTimeout(resolve, 10000); })
]);

board.style.backgroundImage = backgrounds[0];   // adegan awal sudah punya latar saat hitung mundur
// Posisi & ukuran sama persis dengan lapisan biome pertama (tinggi = layar, rata kiri-bawah) supaya tidak melompat saat game mulai
layoutBoardBg();
window.addEventListener('resize', layoutBoardBg);

Lobby.show(assetsReady, startGame);