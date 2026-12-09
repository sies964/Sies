///////////////////////////////////////////////
///////// BATTLE MODE: BOSS & MINIBOSS ////////
///////////////////////////////////////////////
// Dimuat PALING AKHIR (setelah beast.js, lihat index.html). Memakai variabel global script.js:
// dino, speed, dinoY, dinoVY, isJumping, stunTimer, hurtTimer, playerDead, GROUND, VW, VH, PLAYER_ANIM, showFrame, dll.
//
// Saat Boss (naga) atau Miniboss (Nameless Beast) MUNCUL, endless running dihentikan dan permainan
// berubah jadi arena battle. Saat musuhnya KALAH (animasi kematian selesai), endless running lanjut.
//
//   Mode (Battle.mode):
//     RUNNING            endless runner normal
//     BOSS_BATTLE        melawan Boss (naga)
//     MINIBOSS_BATTLE    melawan Miniboss (Nameless Beast)
//     BATTLE_TRANSITION  musuh sudah kalah: karakter kembali ke posisi lari, jeda singkat, lalu RUNNING
//
//   Selama battle:
//     - dunia berhenti: kecepatan 0 (background, koin, potion, efek ikut berhenti), skor & spawn rintangan berhenti
//     - karakter dikendalikan manual:
//         W / Arrow Up (/ Spasi / klik)   naik (tahan)       A / Arrow Left   kiri
//         D / Arrow Right                  kanan              S / Arrow Down   nunduk (crouch)
//       lepas W = jatuh pelan ke tanah. Diagonal dinormalisasi.
//       Tekan A / kiri: karakter BERBALIK menghadap kiri (lari berbalik arah, bukan jalan mundur); D / kanan: menghadap kanan lagi.
//       Saat menembak Zoltrak karakter otomatis menghadap kanan (sinar & lubang tembak selalu ke kanan).
//     - Zoltrak (T), potion (R/Y), HP, damage, serangan boss/beast: sama persis seperti sebelumnya
//
//   Hook di file lain (semuanya ber-guard `typeof Battle !== 'undefined'`):
//     script.js : loop() (kecepatan dunia, skor, spawn, pemanggilan update), input keyboard/klik, animasi pemain,
//                 updateBackground() (crossfade biome ditahan), pauseGame()/gameOver() (bersihkan input)
//     boss.js   : spawn() -> Battle.begin('boss');  animasi mati selesai -> Battle.foeDown('boss')
//     beast.js  : spawn() -> Battle.begin('beast'); animasi mati selesai -> Battle.foeDown('beast')
//
// TEST CEPAT: index.html?beast=3 / index.html?boss=5 (lihat beast.js & boss.js)

const Battle = (function () {
    ///////////////// KONFIGURASI /////////////////
    const MOVE_SPEED = 440;            // px/detik gerak kiri-kanan (dunia virtual 800px tinggi)
    const UP_SPEED = 470;              // px/detik naik saat W ditahan
    const FALL_SPEED = 400;            // px/detik kecepatan jatuh saat W dilepas
    const ACCEL_X = 4200, DECEL_X = 5400;     // percepatan horizontal (besar = responsif, tetap halus)
    const RISE_ACCEL = 3600, FALL_ACCEL = 2400;
    const CROUCH_MOVE_MUL = 0.4;       // saat nunduk, gerak kiri-kanan melambat jadi 40% (0 = tidak bisa bergerak saat nunduk)
    const SQUASH_X = 1.06, SQUASH_Y = 0.74;   // bentuk karakter saat nunduk (menempel di kaki) => hitbox ikut mengecil
    const EDGE = 0;                    // batas arena = tepi layar (sprite karakter selalu utuh, tidak terpotong)
    const BEAST_GAP = 24;              // jarak aman dari Nameless Beast (px)
    const BRAKE = 9;                   // seberapa cepat dunia berhenti (1/detik)
    const TRANS_PAUSE = 1.2;           // detik jeda setelah musuh kalah, sebelum lari lagi
    const RETURN_SPEED = 520;          // px/detik karakter kembali ke posisi lari
    const HINT_SECONDS = 6;

    ///////////////// STATE /////////////////
    const RUNNING = 'RUNNING', BOSS = 'BOSS_BATTLE', MINI = 'MINIBOSS_BATTLE', TRANS = 'BATTLE_TRANSITION';
    let mode = RUNNING;
    const foes = [];                   // musuh yang masih hidup: 'boss' / 'beast'
    const DIRS = { KeyW: 'up', ArrowUp: 'up', Space: 'up', KeyA: 'left', ArrowLeft: 'left', KeyS: 'down', ArrowDown: 'down', KeyD: 'right', ArrowRight: 'right' };
    const pressed = new Set();         // kode tombol yang sedang ditahan selama battle
    let swallow = new Set();           // tombol yang masih ditahan saat battle selesai: diabaikan sampai dilepas
    let pointerUp = false;             // klik / sentuh = naik (untuk layar sentuh)
    let px = 50, pvx = 0, baseX = 50;  // posisi horizontal karakter (margin-left, px), kecepatan, posisi lari normal
    let crouching = false;
    let facing = 1;                    // 1 = menghadap kanan, -1 = menghadap kiri (sprite dibalik horizontal)
    let faceLock = 0;                  // detik: arah hadap dikunci (saat menembak Zoltrak)
    let lastTf = '';
    let transT = 0;
    let runClk = 0, idleClk = 0;
    let hintEl = null, hintTimer = null;

    const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    const approach = function (cur, target, maxStep) { return cur + clamp(target - cur, -maxStep, maxStep); };
    const has = function (dir) { let r = false; pressed.forEach(function (c) { if (DIRS[c] === dir) r = true; }); return r; };

    // Bentuk karakter = arah hadap (balik horizontal) x nunduk (memendek ke arah kaki)
    function syncTransform() {
        const sx = (facing < 0 ? -1 : 1) * (crouching ? SQUASH_X : 1);
        const sy = crouching ? SQUASH_Y : 1;
        const tf = (sx === 1 && sy === 1) ? '' : 'scale(' + sx + ',' + sy + ')';
        if (tf !== lastTf) { lastTf = tf; dino.style.transform = tf; }
    }
    // Zoltrak: karakter menghadap kanan dan arahnya dikunci sebentar (charge + sinar)
    function faceRight(sec) {
        if (mode === RUNNING) return;
        facing = 1; faceLock = sec || 0.6;
        syncTransform();
    }

    ///////////////// STATUS (dibaca game lain) /////////////////
    function holdsWorld() { return mode !== RUNNING; }          // dunia endless runner berhenti
    function drivesPlayer() { return mode !== RUNNING; }        // karakter dikendalikan Battle Mode
    function canStart() { return mode === RUNNING; }            // boleh memunculkan boss / miniboss baru
    function isBusy() { return mode !== RUNNING; }

    ///////////////// INPUT /////////////////
    // Dipanggil dari keydown/keyup di script.js. true = tombol sudah ditangani di sini.
    function key(e, down) {
        const dir = DIRS[e.code];
        if (!dir) return false;
        if (mode === RUNNING) {                                  // di luar battle: kontrol lama tidak diubah
            if (swallow.has(e.code)) {                           // tombol sisa battle yang masih ditahan: jangan terbawa
                e.preventDefault();
                if (!down) swallow.delete(e.code);
                return true;
            }
            return false;
        }
        e.preventDefault();                                      // panah / spasi tidak menggulir halaman
        if (down) { if (!e.repeat) pressed.add(e.code); }
        else { pressed.delete(e.code); swallow.delete(e.code); }
        return true;
    }
    function pointer(down) { pointerUp = !!down; }
    function clearInput() { pressed.clear(); swallow.clear(); pointerUp = false; }

    window.addEventListener('blur', clearInput);                 // pindah jendela: tidak ada tombol "tersangkut"

    ///////////////// PETUNJUK KONTROL /////////////////
    function showHint() {
        if (!hintEl) {
            hintEl = document.createElement('div');
            hintEl.id = 'battle-hint';
            board.appendChild(hintEl);
        }
        hintEl.innerHTML = I18n.t('battle.hint', { t: Keys.label(Keys.get('blue')), p: Keys.label(Keys.get('parry')) });
        hintEl.classList.remove('on'); void hintEl.offsetWidth; hintEl.classList.add('on');
        clearTimeout(hintTimer);
        hintTimer = setTimeout(function () { if (hintEl) hintEl.classList.remove('on'); }, HINT_SECONDS * 1000);
    }

    ///////////////// MULAI / SELESAI /////////////////
    // Rintangan yang masih ada di layar saat battle mulai: dihancurkan (tanpa damage) supaya arena bersih.
    function clearHazards() {
        obstacles.slice().forEach(function (o) {
            const onScreen = o.el.getBoundingClientRect().left < VW;
            if (onScreen && typeof Potions !== 'undefined' && Potions.destroyObstacle) { Potions.destroyObstacle(o); return; }
            const i = obstacles.indexOf(o);
            if (i >= 0) obstacles.splice(i, 1);
            o.el.remove();
        });
    }

    function refreshMode() { mode = foes.indexOf('boss') >= 0 ? BOSS : MINI; }

    // Dipanggil boss.js / beast.js saat musuh muncul
    function begin(kind) {
        if (foes.indexOf(kind) < 0) foes.push(kind);
        if (mode === BOSS || mode === MINI) { refreshMode(); return; }      // sudah di arena: cukup perbarui jenis battle
        const wasTransition = (mode === TRANS);
        refreshMode();
        clearInput();
        if (!wasTransition) { baseX = parseFloat(getComputedStyle(dino).marginLeft) || 50; px = baseX; pvx = 0; }
        // serahkan fisika karakter ke Battle Mode (lompatan lama dibatalkan, posisi vertikal dilanjutkan)
        jumpHeld = false; fastFall = false; jumpBufferTimer = 0; physHeld = false;
        isJumping = dinoY > 0;
        dino.style.transition = 'transform .09s ease-out';
        dino.style.transformOrigin = '50% 100%';
        if (!wasTransition) { facing = 1; faceLock = 0; lastTf = ''; }
        clearHazards();
        showHint();
    }

    // Dipanggil boss.js / beast.js saat musuh sudah kalah DAN animasi kematiannya selesai
    function foeDown(kind) {
        const i = foes.indexOf(kind);
        if (i >= 0) foes.splice(i, 1);
        if (foes.length) { refreshMode(); return; }
        if (mode !== BOSS && mode !== MINI) return;
        mode = TRANS; transT = 0;
        pressed.forEach(function (c) { swallow.add(c); });       // tombol yang masih ditahan tidak boleh terbawa ke endless runner
        pressed.clear(); pointerUp = false;
        if (hintEl) hintEl.classList.remove('on');
    }

    function finish() {
        mode = RUNNING;
        pressed.forEach(function (c) { swallow.add(c); });
        pressed.clear(); pointerUp = false;
        crouching = false; facing = 1; faceLock = 0; lastTf = '';
        // kembalikan karakter ke kondisi endless runner (posisi & kontrol lama)
        dino.style.marginLeft = '';
        dino.style.transform = '';
        dino.style.transformOrigin = '';
        dino.style.transition = 'none';
        px = baseX; pvx = 0;
        dinoY = 0; dinoVY = 0; isJumping = false; jumpCount = 0; landingTimer = 0;
        jumpHeld = false; fastFall = false; jumpBufferTimer = 0; physHeld = false;
        dino.setAttribute('class', '');
        dino.style.marginBottom = GROUND + 'px';
        distanceToNext = Math.max(distanceToNext, 420);          // rintangan pertama tidak langsung menyusul
    }

    // Game over di tengah battle: bentuk karakter dikembalikan supaya animasi jatuh normal
    function onGameOver() {
        clearInput();
        crouching = false; facing = 1; faceLock = 0; lastTf = '';
        dino.style.transition = 'none';
        dino.style.transform = '';
    }

    ///////////////// UPDATE (dipanggil dari loop() di script.js) /////////////////
    function stepPlayer(dt) {
        const inTrans = (mode === TRANS);
        const ctrl = !inTrans && stunTimer <= 0 && !playerDead;            // stun / transisi: kontrol mati
        const left = ctrl && has('left'), right = ctrl && has('right');
        const up = ctrl && (has('up') || pointerUp), down = ctrl && has('down');

        // --- target kecepatan ---
        faceLock = Math.max(0, faceLock - dt);
        let tvx = 0, upSpeed = UP_SPEED, wantUp = false;
        if (inTrans) {
            const dx = baseX - px;
            tvx = Math.abs(dx) < 3 ? 0 : Math.sign(dx) * RETURN_SPEED;        // kembali ke posisi lari
            facing = tvx === 0 ? 1 : Math.sign(tvx);                           // berbalik menuju posisi lari, lalu menghadap kanan lagi
        } else {
            const dir = (right ? 1 : 0) - (left ? 1 : 0);
            if (dir !== 0 && faceLock <= 0) facing = dir;                      // A / kiri: berbalik ke kiri. D / kanan: ke kanan
            wantUp = up;
            const diag = (dir !== 0 && wantUp) ? Math.SQRT1_2 : 1;            // diagonal dinormalisasi
            const pm = (typeof Parry !== 'undefined' && Parry.active) ? Parry.MOVE_MUL : 1;     // parry: gerak lebih lambat
            tvx = dir * MOVE_SPEED * diag * (down ? CROUCH_MOVE_MUL : 1) * pm;
            upSpeed = UP_SPEED * diag * pm;
        }

        // --- horizontal ---
        const w = PLAYER_CELL_W * DINO_SCALE;
        const ax = (tvx === 0 || (pvx !== 0 && Math.sign(tvx) !== Math.sign(pvx))) ? DECEL_X : ACCEL_X;
        pvx = approach(pvx, tvx, ax * dt);
        px += pvx * dt;
        let minX = -EDGE, maxX = VW - w + EDGE;
        if (typeof Beast !== 'undefined' && Beast.state !== 'idle' && Beast.state !== 'dying') {
            const hb = Beast.getHitbox();                                      // jangan tembus badan Nameless Beast
            if (hb) maxX = Math.min(maxX, hb.left - BEAST_GAP - w * 0.86);
        }
        maxX = Math.max(maxX, minX);
        if (!inTrans) {
            if (px < minX) { px = minX; if (pvx < 0) pvx = 0; }
            if (px > maxX) { px = maxX; if (pvx > 0) pvx = 0; }
        }

        // --- vertikal: tahan W = naik, lepas = jatuh pelan ---
        const maxY = Math.max(120, VH - GROUND - PLAYER_CELL_H * DINO_SCALE - FLY_TOP_MARGIN);
        const tvy = wantUp ? upSpeed : -FALL_SPEED;
        dinoVY = approach(dinoVY, tvy, (tvy > dinoVY ? RISE_ACCEL : FALL_ACCEL) * dt);
        dinoY += dinoVY * dt;
        if (dinoY <= 0) { dinoY = 0; if (dinoVY < 0) dinoVY = 0; }
        if (dinoY >= maxY) { dinoY = maxY; if (dinoVY > 0) dinoVY = 0; }
        isJumping = dinoY > 0;
        const cls = isJumping ? 'freeze' : '';
        if (dino.className !== cls) dino.className = cls;
        dino.style.marginBottom = (GROUND + dinoY).toFixed(2) + 'px';
        dino.style.marginLeft = px.toFixed(2) + 'px';

        // --- nunduk: karakter memendek ke arah kaki (tidak turun / tidak bergerak). Tidak saat stun atau pose terluka ---
        const wantCrouch = ctrl && down && hurtTimer <= 0;
        crouching = wantCrouch;
        syncTransform();
    }

    function update(dt) {
        if (mode === RUNNING) return;
        stepPlayer(dt);
        if (mode === TRANS) {
            transT += dt;
            const home = Math.abs(px - baseX) < 3 && Math.abs(pvx) < 40;
            if ((transT >= TRANS_PAUSE && dinoY <= 0.5 && home) || transT > 6) finish();   // 6 dtk = pengaman
        }
    }

    // Animasi karakter selama battle (dipanggil dari updatePlayerAnim; stun & terluka sudah ditangani di sana)
    function animate(dt) {
        if (crouching) { showFrame(PLAYER_ANIM.jump, 4); return; }          // lutut menekuk + bentuk memendek
        if (dinoY > 2) {
            const col = dinoVY > 140 ? 1 : (dinoVY > -140 ? 2 : 3);
            showFrame(PLAYER_ANIM.jump, col);
            return;
        }
        if (Math.abs(pvx) > 30) {                                           // bergerak kiri/kanan: animasi lari di tempat (tidak di-mirror)
            runClk += dt * 13;
            showFrame(PLAYER_ANIM.run, Math.floor(runClk) % PLAYER_ANIM.run.frames);
            return;
        }
        idleClk += dt / 0.16;
        showFrame(PLAYER_ANIM.idle, Math.floor(idleClk) % PLAYER_ANIM.idle.frames);
    }

    return {
        begin: begin, foeDown: foeDown, update: update, animate: animate,
        key: key, pointer: pointer, clearInput: clearInput, onGameOver: onGameOver,
        holdsWorld: holdsWorld, drivesPlayer: drivesPlayer, canStart: canStart, isBusy: isBusy,
        BRAKE: BRAKE, faceRight: faceRight,
        get mode() { return mode; },
        get facing() { return facing; },
        get crouching() { return crouching; },
        get x() { return px; },
        get vx() { return pvx; }
    };
})();
