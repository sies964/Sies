///////////////////////////////////////////////
/////////////////// BOSS: NAGA ////////////////
///////////////////////////////////////////////
// Dimuat SETELAH script.js (lihat index.html). Memakai variabel global script.js:
// area, board, dino, speed, flyMode, hearts, invulnTimer, hurtTimer, DAMAGE_BIRD, dll.
//
// Isi saat ini:
//   1. Bos muncul sekali setelah SPAWN_AFTER detik bermain (waktu pause tidak dihitung)
//   2. Animasi terbang (loop seamless) + naik-turun + miring tipis mengikuti momentum
//   3. Serangan bola api: mulut terbuka -> api terkumpul -> bola api -> ditembak ke kiri -> ledakan
//   4. Animasi jatuh ke tanah saat bos kalah: panggil Boss.defeat()
//      (bos dikalahkan dengan BOSS_HP hit Zoltrak, lihat takeHit)
//
// TEST CEPAT: buka game dengan  index.html?boss=5  (bos muncul 5 detik setelah game mulai)
//   tombol B = munculkan bos sekarang, K = kalahkan bos (lihat animasi jatuh)

const Boss = (function () {
    ///////////////// KONFIGURASI /////////////////
    const IMG = 'images/boss/';
    let SPAWN_AFTER = 120;           // detik bermain sebelum bos muncul (2 menit)
    const SIZE_MULT = 5;             // tinggi bos = 5x tinggi rintangan
    const REF_OBSTACLE_H = 90;       // tinggi tong (barrel_single) di layar, px
    const REF_DRAGON_H = 170;        // tinggi naga pada sprite asli (px), dasar perhitungan skala
    const MAX_H_FRACTION = 0.55;     // bos tidak boleh lebih tinggi dari sekian bagian layar

    const FLY_FPS = 14;              // kecepatan kepakan sayap
    const ENTER_FPS = 20;            // kepakan lebih cepat saat baru datang
    const ENTER_TIME = 1.5;          // detik: terbang masuk dari kanan layar
    const BOB_AMP = 16;              // naik-turun badan (px pada skala 2.65)
    const SWAY_AMP = 10;             // goyang depan-belakang (px)
    const TILT_DEG = 2.2;            // kemiringan tubuh mengikuti momentum

    // Serangan dibuat CEPAT: gerakan membuka mulut singkat, jeda antar serangan pendek, bola api melesat kencang.
    const FIRST_ATTACK_DELAY = 0.7;  // detik setelah tiba sebelum serangan pertama
    const ATTACK_MIN = 1.3, ATTACK_MAX = 2.3;   // jeda antar serangan (detik)
    const RAGE_HP = 0.5;             // saat HP <= sebagian ini: naga mengamuk (menembak lebih sering + 2 bola api beruntun)
    const RAGE_CD_MUL = 0.7;         // pengali jeda serangan saat mengamuk
    const RAGE_SECOND_SHOT = 0.22;   // detik antara bola api pertama dan kedua saat mengamuk
    const ATK_DURS = [0.08, 0.08, 0.08, 0.08, 0.22];  // lama tiap frame serangan: buka mulut, api berkumpul, bola api terbentuk
    const ATK_LAUNCH_AT = 0.08 * 4 + 0.12;      // detik ke berapa bola api dilepas
    const ATK_END = 0.08 * 4 + 0.22 + 0.06;

    const FIRE_SCALE_REL = 0.6;      // ukuran bola api relatif terhadap skala bos
    const FIRE_HIT_R = 40;           // radius hitbox bola api (px sprite asli)
    // Kecepatan bola api (px/detik, dunia virtual). Saat battle dunia berhenti, jadi kecepatannya TIDAK bergantung pada laju lari.
    const FIRE_SPEED = 780;
    const FIRE_SPEED_RAGE = 960;
    const FIRE_MAX_ANGLE = 1.3;      // sudut tembak maksimum (radian) ke bawah/atas
    const FIRE_LEAD_MAX = 0.8;       // detik maksimum 'membidik ke depan' (memperkirakan posisi player saat bola api tiba)
    const FIRE_LEAD_MUL = 0.9;       // seberapa penuh perkiraan gerak player dipakai (1 = penuh)
    const FIRE_HOMING_TIME = 0.9;    // detik setelah ditembak, bola api masih membelok mengikuti player
    const FIRE_TURN_RATE = 2.3;      // radian/detik kemampuan membelok
    const REFLECT_SPEED = 1250;      // kecepatan bola api yang dipantulkan Perfect Parry
    const BOSS_REWARD = 1000;        // koin hadiah saat naga kalah
    const GROUND_LINE = 62;          // tinggi tanah dari dasar layar (sama dengan dasar tong)

    const FALL_GRAVITY = 1500;       // px/s^2 gravitasi saat naga jatuh
    const FALL_KICK = -170;          // dorongan awal ke atas saat terkena (px/s), supaya jatuh terasa halus
    const DEATH_DONE_AT = 2.3;       // BATTLE MODE: detik setelah mendarat (frame terakhir ~1,15 dtk + ditahan) sebelum bangkai memudar
    const DEATH_FADE = 0.6;          // lama bangkai memudar
    const DEATH_GROUND = 52;         // dasar tubuh naga saat tergeletak, dari dasar layar
    const FRICTION = 3.2;            // seberapa cepat bangkai ikut tergeser oleh laju dunia

    const BOSS_HP = 15;               // jumlah hit Zoltrak yang valid untuk mengalahkan bos (lihat potion.js)
    const HURT_TIME = 0.3;           // lama reaksi terluka (kilat putih + terdorong)

    ///////////////// DATA SPRITE (dari build.py) /////////////////
    const CELL = { w: 283, h: 211, ax: 31, ay: 119, flyN: 17, atkN: 5 };
    const FLY_BOTTOM = [185, 183, 180, 179, 182, 177, 180, 168, 180, 182, 174, 177, 177, 178, 205, 185, 185];
    const MOUTH = { x: 37.6, y: 138.9 };
    const FIRE = { w: 221, h: 135, ax: 50, ay: 68, n: 4, seq: [0, 1, 2, 1], fps: 12 };
    const EXPL = { w: 212, h: 164, n: 5 };
    const DEATH = { w: 308, h: 203, ax: 8, ay: 197, n: 9 };
    const DUST = { w: 278, h: 140, n: 2 };

    ///////////////// STATE /////////////////
    let state = 'idle';              // idle | enter | hover | attack | dying | dead
    let spawned = false, defeated = false;
    let playTime = 0, t = 0, flapT = 0, stateT = 0;
    let W = 0, H = 0, S = 2.65, hoverX = 0, hoverY = 0;
    let headX = 0, headY = 0;        // posisi titik anchor kepala di layar
    let el = null, curSheet = '', curFrame = -1;
    let nextAttack = 0, launched = false;
    let debug = false;
    const fireballs = [];
    const fxList = [];
    let death = null, dEl = null;
    let shakeT = 0, shakeAmp = 0;
    let hp = BOSS_HP, hurtT = 0, barEl = null;
    let secondShotT = -1;            // hitung mundur bola api kedua (mode mengamuk)
    function raging() { return hp <= BOSS_HP * RAGE_HP; }

    ///////////////// UTIL /////////////////
    const rand = function (a, b) { return Math.random() * (b - a) + a; };
    const easeOutCubic = function (p) { return 1 - Math.pow(1 - p, 3); };
    const lerp = function (a, b, p) { return a + (b - a) * p; };

    function playBoom() {
        if (typeof audio_boom === 'undefined') return;
        try { audio_boom.currentTime = 0; const p = audio_boom.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    }

    function layout() {
        W = area.clientWidth || window.innerWidth;
        H = board.clientHeight || window.innerHeight;
        const targetH = Math.min(SIZE_MULT * REF_OBSTACLE_H, MAX_H_FRACTION * H);
        S = Math.round(targetH / REF_DRAGON_H * 100) / 100;
        hoverX = W - (CELL.w - CELL.ax - 6) * S - 14;                 // seluruh tubuh tetap terlihat
        hoverY = Math.max(H * 0.5, 110 + CELL.ay * S + 20);           // sayap tidak menutupi HUD
        if (el) {
            el.style.width = (CELL.w * S) + 'px';
            el.style.height = (CELL.h * S) + 'px';
            el.style.transformOrigin = ((CELL.ax + 80) * S) + 'px ' + (CELL.ay * S) + 'px';
            curSheet = ''; curFrame = -1; el._sheet = '';
        }
    }

    function preload() {
        ['boss_fly', 'boss_attack', 'boss_fireball', 'boss_explosion', 'boss_death', 'boss_dust'].forEach(function (n) {
            const im = new Image(); im.src = IMG + n + '.webp';
            if (im.decode) im.decode().catch(function () {});
        });
    }

    // Tampilkan frame ke-i dari sheet (nama file tanpa .webp), n = jumlah frame, cw/ch = ukuran 1 frame (px sprite asli)
    function setFrame(node, sheet, n, cw, ch, i, scale) {
        node._sheet = node._sheet || '';
        if (node._sheet !== sheet) {
            node.style.backgroundImage = 'url("' + IMG + sheet + '.webp")';
            node.style.backgroundSize = (cw * n * scale) + 'px ' + (ch * scale) + 'px';
            node._sheet = sheet;
        }
        node.style.backgroundPosition = (-i * cw * scale) + 'px 0px';
    }

    ///////////////// EFEK SPRITE (JS, ikut tergeser oleh dunia) /////////////////
    // opt: sheet, cw, ch, n, cx, cy (titik anchor di layar), ax, ay (anchor di sprite), sc, dur,
    //      delay, scroll (ikut geser kiri), fade, rise, grow, frames
    function addFx(o) {
        const e = document.createElement('div');
        e.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:7;opacity:0;will-change:transform;' +
            'width:' + (o.cw * o.sc) + 'px;height:' + (o.ch * o.sc) + 'px;' +
            'background:url("' + IMG + o.sheet + '.webp") 0 0/' + (o.cw * o.n * o.sc) + 'px ' + (o.ch * o.sc) + 'px no-repeat;' +
            'transform-origin:' + (o.ax * o.sc) + 'px ' + (o.ay * o.sc) + 'px;';
        area.appendChild(e);
        o.el = e; o.t = -(o.delay || 0);
        o.frames = o.frames || Array.apply(null, { length: o.n }).map(function (_, i) { return i; });
        fxList.push(o);
    }
    function explosionAt(x, y, sc, scroll, delay) {
        addFx({ sheet: 'boss_explosion', cw: EXPL.w, ch: EXPL.h, n: EXPL.n, cx: x, cy: y, ax: EXPL.w / 2, ay: EXPL.h / 2,
                sc: sc, dur: 0.7, scroll: !!scroll, delay: delay || 0 });
    }
    function updateFx(dt) {
        for (let i = fxList.length - 1; i >= 0; i--) {
            const f = fxList[i];
            f.t += dt;
            if (f.t < 0) continue;
            const p = f.t / f.dur;
            if (p >= 1) { f.el.remove(); fxList.splice(i, 1); continue; }
            if (f.scroll) f.cx -= speed * dt;
            const fi = f.frames[Math.min(f.frames.length - 1, Math.floor(p * f.frames.length))];
            f.el.style.backgroundPosition = (-fi * f.cw * f.sc) + 'px 0px';
            f.el.style.opacity = f.fade ? String(Math.max(0, 1 - p * p)) : (p > 0.85 ? String((1 - p) / 0.15) : '1');
            const g = 1 + (f.grow || 0) * p;
            f.el.style.transform = 'translate3d(' + (f.cx - f.ax * f.sc).toFixed(1) + 'px,' +
                (f.cy - f.ay * f.sc - (f.rise || 0) * p).toFixed(1) + 'px,0) scale(' + g.toFixed(3) + ')';
        }
    }

    ///////////////// MUNCUL & TERBANG /////////////////
    function spawn() {
        if (spawned) return;
        spawned = true; state = 'enter'; stateT = 0; t = 0; flapT = 0;
        if (typeof Battle !== 'undefined') Battle.begin('boss');      // BATTLE MODE: dunia berhenti, kontrol manual
        el = document.createElement('div');
        el.id = 'boss';
        el.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:6;will-change:transform;' +
            'background-repeat:no-repeat;';
        area.appendChild(el);
        buildBar();
        layout();
        headX = W + 100; headY = hoverY - 40;
        nextAttack = FIRST_ATTACK_DELAY;
        render(0);
    }

    function tickSecondShot(dt) {
        if (secondShotT < 0) return;
        secondShotT -= dt;
        if (secondShotT <= 0) { secondShotT = -1; launchFireball(); }
    }

    function flapFrame() { return Math.floor(flapT * (state === 'enter' ? ENTER_FPS : FLY_FPS)) % CELL.flyN; }

    // Gambar naga di posisi sekarang. ph = kekuatan naik-turun (0..1)
    function render(ph) {
        const T = CELL.flyN / FLY_FPS;                       // lama 1 siklus kepakan
        const u = flapT * FLY_FPS / CELL.flyN;               // fase siklus (0..1, berulang)
        const k = S / 2.65;
        const bob = -Math.sin(u * Math.PI * 2) * BOB_AMP * k * ph;          // badan naik saat sayap turun
        const sway = Math.sin(u * Math.PI * 2 - 0.8) * SWAY_AMP * k * ph;   // momentum maju-mundur
        const hk = hurtT > 0 ? hurtT / HURT_TIME : 0;                       // reaksi terkena Zoltrak: 1 -> 0
        const tilt = Math.sin(u * Math.PI * 2 - 1.2) * TILT_DEG * ph + hk * 6;       // ekor & badan sedikit terlambat
        const x = headX + sway + hk * 22 * k, y = headY + bob - hk * 8 * k;

        if (state === 'attack') {
            let i = 0, acc = 0;
            for (let j = 0; j < ATK_DURS.length; j++) { acc += ATK_DURS[j]; if (stateT < acc) { i = j; break; } i = j; }
            if (curSheet !== 'boss_attack' || curFrame !== i) { setFrame(el, 'boss_attack', CELL.atkN, CELL.w, CELL.h, i, S); curSheet = 'boss_attack'; curFrame = i; }
        } else {
            const i = flapFrame();
            if (curSheet !== 'boss_fly' || curFrame !== i) { setFrame(el, 'boss_fly', CELL.flyN, CELL.w, CELL.h, i, S); curSheet = 'boss_fly'; curFrame = i; }
        }
        el.style.transform = 'translate3d(' + (x - CELL.ax * S).toFixed(1) + 'px,' + (y - CELL.ay * S).toFixed(1) + 'px,0) rotate(' + tilt.toFixed(2) + 'deg)';
        el._x = x - CELL.ax * S; el._y = y - CELL.ay * S;
        el.style.filter = hk > 0 ? 'brightness(' + (1 + 1.7 * hk).toFixed(2) + ') saturate(.55)' : '';
    }

    ///////////////// HP & HIT (Zoltrak, lihat potion.js) /////////////////
    // Kotak tabrak tubuh naga dalam koordinat layar (client). null jika bos belum/tidak bisa diserang.
    function getHitbox() {
        if (!el || (state !== 'hover' && state !== 'attack')) return null;
        const br = board.getBoundingClientRect();
        const x0 = br.left + el._x, y0 = br.top + el._y, w = CELL.w * S, h = CELL.h * S;
        return { left: x0 + w * 0.05, right: x0 + w * 0.94, top: y0 + h * 0.08, bottom: y0 + h * 0.88 };
    }

    // Bar HP di tengah atas layar: isi merah berkurang tiap hit, jejak putih menyusul pelan
    function buildBar() {
        if (barEl) return;
        barEl = document.createElement('div');
        barEl.id = 'boss-bar';
        barEl.className = 'hp-bar';
        barEl.innerHTML = '<span class="hb-name" data-i18n="boss.name">' + I18n.t('boss.name') + '</span>' +
            '<div class="hb-track"><i class="hb-lag"></i><i class="hb-fill"></i></div><span class="hb-num"></span>';
        board.appendChild(barEl);
        renderBar(true);
    }
    function renderBar(silent) {
        if (!barEl) return;
        const pct = (Math.max(0, hp) / BOSS_HP * 100) + '%';
        barEl.querySelector('.hb-fill').style.width = pct;
        barEl.querySelector('.hb-lag').style.width = pct;
        barEl.querySelector('.hb-num').textContent = hp + '/' + BOSS_HP;
        if (silent) return;
        barEl.classList.remove('hit'); void barEl.offsetWidth; barEl.classList.add('hit');
    }

    // Satu hit Zoltrak yang VALID (pemain sedang melompat). Hit ke-2 -> animasi kalah.
    function takeHit() {
        if (!el || defeated || (state !== 'hover' && state !== 'attack')) return false;
        hp = Math.max(0, hp - 1);
        hurtT = HURT_TIME;
        renderBar();
        if (hp <= 0) {
            if (typeof awardCoins === 'function') awardCoins(BOSS_REWARD, 'reward.boss');   // hadiah mengalahkan naga
            defeat();
            if (barEl) setTimeout(function () { barEl.classList.add('gone'); }, 900);
        }
        return true;
    }

    ///////////////// BOLA API /////////////////
    // Kecepatan player (px/detik, koordinat layar: y positif = turun). Di battle: gerak kiri-kanan dari Battle, naik-turun dari dinoVY.
    function playerVel() {
        const bx = (typeof Battle !== 'undefined' && Battle.drivesPlayer()) ? Battle.vx : 0;
        return { vx: bx || 0, vy: -(typeof dinoVY !== 'undefined' ? dinoVY : 0) };
    }
    function playerCenter() {
        const pr = dino.getBoundingClientRect();
        return { x: pr.left + pr.width * 0.5, y: pr.top + pr.height * 0.55 };
    }

    // Titik bidik: posisi player SAAT BOLA API TIBA (diperkirakan dari arah & kecepatan geraknya)
    function aimPoint(mx, my, v) {
        const c = playerCenter(), vel = playerVel();
        let t = 0;
        for (let i = 0; i < 4; i++) {
            const px = c.x + vel.vx * t * FIRE_LEAD_MUL, py = c.y + vel.vy * t * FIRE_LEAD_MUL;
            t = Math.min(FIRE_LEAD_MAX, Math.hypot(px - mx, py - my) / v);
        }
        const gy = H - GROUND_LINE - 30;
        return { x: c.x + vel.vx * t * FIRE_LEAD_MUL, y: Math.max(70, Math.min(gy, c.y + vel.vy * t * FIRE_LEAD_MUL)) };
    }

    function launchFireball() {
        if (!el) return;
        const S_f = S * FIRE_SCALE_REL;
        const mx = el._x + MOUTH.x * S, my = el._y + MOUTH.y * S;     // titik mulut di layar
        const v = raging() ? FIRE_SPEED_RAGE : FIRE_SPEED;

        const aim = aimPoint(mx, my, v);
        let ang = Math.atan2(aim.y - my, Math.max(60, mx - aim.x));   // sudut ke bawah (+) / ke atas (-), selalu menuju kiri
        ang = Math.max(-FIRE_MAX_ANGLE, Math.min(FIRE_MAX_ANGLE, ang));

        const e = document.createElement('div');
        e.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:8;will-change:transform;' +
            'width:' + (FIRE.w * S_f) + 'px;height:' + (FIRE.h * S_f) + 'px;' +
            'background:url("' + IMG + 'boss_fireball.webp") 0 0/' + (FIRE.w * FIRE.n * S_f) + 'px ' + (FIRE.h * S_f) + 'px no-repeat;' +
            'transform-origin:' + (FIRE.ax * S_f) + 'px ' + (FIRE.ay * S_f) + 'px;';
        area.appendChild(e);
        const fb = { el: e, x: mx, y: my, vx: -Math.cos(ang) * v, vy: Math.sin(ang) * v, v: v, rot: -ang, sc: S_f, age: 0, kind: 'fireball', gw: FIRE.w * S_f, reflected: false };
        fb.rect = function () { return { left: fb.x, right: fb.x, top: fb.y, bottom: fb.y, width: 0, height: 0 }; };
        fireballs.push(fb);
        drawFireball(fb);
    }

    function drawFireball(fb) {
        const gs = Math.min(1, 0.35 + fb.age / 0.15 * 0.65);          // membesar dari mulut
        const fi = FIRE.seq[Math.floor(fb.age * FIRE.fps) % FIRE.seq.length];
        fb.el.style.backgroundPosition = (-fi * FIRE.w * fb.sc) + 'px 0px';
        fb.el.style.transform = 'translate3d(' + (fb.x - FIRE.ax * fb.sc).toFixed(1) + 'px,' + (fb.y - FIRE.ay * fb.sc).toFixed(1) +
            'px,0) rotate(' + fb.rot.toFixed(3) + 'rad) scale(' + gs.toFixed(3) + ')';
        fb.gs = gs;
    }

    function removeFireball(i) { fireballs[i].el.remove(); fireballs.splice(i, 1); }

    function circleHitsRect(cx, cy, r, b) {
        const nx = Math.max(b.left, Math.min(cx, b.right)), ny = Math.max(b.top, Math.min(cy, b.bottom));
        const dx = cx - nx, dy = cy - ny;
        return dx * dx + dy * dy <= r * r;
    }

    // Player terkena bola api (aturan sama seperti hitObstacle di script.js)
    function hitPlayer(fb, index) {
        loseHearts(DAMAGE_BIRD);
        flashDamage();
        if (hearts <= 0) { gameOver(fb); return; }     // show_explode() & hitAudio() di script.js mengenali kind 'fireball'
        spawnFx('fx_fireball', fb.rect(), 0.7, 1.5);
        playBoom();
        removeFireball(index);
        invulnTimer = INVULN_TIME;
        hurtT_player();
    }
    function hurtT_player() { hurtTimer = 0.35; }

    // Bola api membelok pelan mengikuti player selama FIRE_HOMING_TIME (selama belum melewati player)
    function homeToPlayer(fb, dt) {
        const c = playerCenter();
        if (fb.x < c.x - 30) return;
        const vel = playerVel();
        const tx = c.x + vel.vx * 0.18, ty = c.y + vel.vy * 0.18;
        const cur = Math.atan2(fb.vy, fb.vx), want = Math.atan2(ty - fb.y, tx - fb.x);
        let d = want - cur;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        const step = Math.max(-FIRE_TURN_RATE * dt, Math.min(FIRE_TURN_RATE * dt, d));
        const h = cur + step;
        fb.vx = Math.cos(h) * fb.v; fb.vy = Math.sin(h) * fb.v;
        fb.rot = h - Math.PI;
    }

    // Perfect Parry: bola api berbalik arah menuju naga
    function reflectFireball(fb) {
        fb.reflected = true; fb.age = 0; fb.v = REFLECT_SPEED;
        const h = Math.atan2(0, 1);
        fb.vx = Math.cos(h) * fb.v; fb.vy = 0; fb.rot = h - Math.PI;
        Parry.feedback(fb.x, fb.y, true, I18n.t('parry.reflect'));
    }

    function updateReflected(fb, i, dt) {
        const hb = getHitbox();
        if (!hb) { explosionAt(fb.x, fb.y, fb.sc * 0.9, false); removeFireball(i); return; }
        const tx = (hb.left + hb.right) / 2, ty = (hb.top + hb.bottom) / 2;
        const h = Math.atan2(ty - fb.y, tx - fb.x);
        fb.vx = Math.cos(h) * fb.v; fb.vy = Math.sin(h) * fb.v; fb.rot = h - Math.PI;
        fb.x += fb.vx * dt; fb.y += fb.vy * dt;
        drawFireball(fb);
        const R = FIRE_HIT_R * fb.sc * fb.gs;
        if (circleHitsRect(fb.x, fb.y, R, hb)) {
            explosionAt(fb.x, fb.y, fb.sc * 1.2, false);
            playBoom();
            shakeT = 0.25; shakeAmp = 6;
            removeFireball(i);
            takeHit();                                                // pantulan Perfect Parry = 1 damage ke naga
        }
    }

    function updateFireballs(dt) {
        const groundY = H - GROUND_LINE;
        for (let i = fireballs.length - 1; i >= 0; i--) {
            const fb = fireballs[i];
            fb.age += dt;
            if (fb.reflected) { updateReflected(fb, i, dt); continue; }
            if (fb.age < FIRE_HOMING_TIME && isMoving) homeToPlayer(fb, dt);
            fb.x += fb.vx * dt; fb.y += fb.vy * dt;
            drawFireball(fb);
            const R = FIRE_HIT_R * fb.sc * fb.gs;

            if (fb.x < -FIRE.w * fb.sc) { removeFireball(i); continue; }

            // PARRY: perisai menangkis. Tepat waktu (Perfect) = bola api dipantulkan ke naga.
            if (state !== 'dying' && state !== 'dead' && isMoving && typeof Parry !== 'undefined' && Parry.active && Parry.hitsCircle(fb.x, fb.y, R)) {
                if (Parry.isPerfect() && el) reflectFireball(fb);
                else {
                    Parry.feedback(fb.x, fb.y, false);
                    explosionAt(fb.x, fb.y, fb.sc * 0.7, false);
                    removeFireball(i);
                }
                continue;
            }

            if (state !== 'dying' && state !== 'dead' && invulnTimer <= 0 && isMoving) {
                const pr = getRect(dino, DINO_PAD);
                if (circleHitsRect(fb.x, fb.y, R, pr)) { hitPlayer(fb, i); if (!isMoving) return; continue; }
            }
            if (fb.y + R * 0.5 >= groundY) {                          // kena tanah: meledak, ledakan ikut bergeser bersama tanah
                explosionAt(fb.x, groundY - 46 * (fb.sc / 1.6), fb.sc * 0.95, true);
                playBoom();
                removeFireball(i);
            }
        }
    }

    ///////////////// KALAH: JATUH KE TANAH /////////////////
    // Dipanggil saat bos dikalahkan: naga jatuh dengan gravitasi, mendarat, berdebu, lalu ikut tergeser bersama tanah
    function defeat() {
        if (!spawned || state === 'dying' || state === 'dead' || defeated) return;
        defeated = true; state = 'dying';
        const k = S / 2.65;

        // bola api yang masih melayang ikut meledak
        for (let i = fireballs.length - 1; i >= 0; i--) { explosionAt(fireballs[i].x, fireballs[i].y, fireballs[i].sc * 0.9, false); removeFireball(i); }

        // naga pengganti: sprite jatuh, melanjutkan posisi kepala & dasar tubuh yang sekarang
        const f = curSheet === 'boss_fly' ? Math.max(0, curFrame) : 0;
        const bottomNow = el._y + FLY_BOTTOM[f] * S;
        dEl = document.createElement('div');
        dEl.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:6;will-change:transform,filter;' +
            'background-repeat:no-repeat;width:' + (DEATH.w * S) + 'px;height:' + (DEATH.h * S) + 'px;' +
            'transform-origin:' + (DEATH.ax * S) + 'px ' + (DEATH.ay * S) + 'px;filter:brightness(2.4) saturate(.6);';
        area.appendChild(dEl);
        el.style.display = 'none';
        death = { sx: el._x + CELL.ax * S, by: bottomNow, vx: -70 * k, vy: FALL_KICK * k, t: 0, landed: false, landT: 0, frame: -1 };
        setFrame(dEl, 'boss_death', DEATH.n, DEATH.w, DEATH.h, 0, S);
        drawDeath();

        // ledakan kecil di badan saat terkena pukulan terakhir
        const bx = el._x + CELL.w * S * 0.42, by = el._y + CELL.h * S * 0.5;
        explosionAt(bx, by, S * 0.8, false, 0);
        explosionAt(bx - 90 * k, by + 25 * k, S * 0.55, false, 0.16);
        explosionAt(bx + 80 * k, by - 20 * k, S * 0.6, false, 0.3);
        playBoom();
    }

    function drawDeath() {
        const d = death, k = S / 2.65;
        let rot = d.landed ? Math.max(0, 8 * (1 - d.landT / 0.2)) : Math.min(1, d.t / 0.7) * 8;     // hidung sedikit turun lalu rata saat mendarat
        dEl.style.transform = 'translate3d(' + (d.sx - DEATH.ax * S).toFixed(1) + 'px,' + (d.by - DEATH.ay * S).toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg)';
    }

    function touchDown() {
        const k = S / 2.65, d = death;
        d.landed = true; d.landT = 0;
        const gy = H - DEATH_GROUND;
        // debu: gumpalan di depan + awan panjang di belakang, keduanya ikut tergeser oleh tanah
        addFx({ sheet: 'boss_dust', cw: DUST.w, ch: DUST.h, n: DUST.n, cx: d.sx + 120 * k, cy: gy + 6, ax: DUST.w / 2, ay: DUST.h,
                sc: S * 0.62, dur: 1.0, scroll: true, fade: true, frames: [1], grow: 0.35, rise: 14 });
        addFx({ sheet: 'boss_dust', cw: DUST.w, ch: DUST.h, n: DUST.n, cx: d.sx + 330 * k, cy: gy + 8, ax: DUST.w / 2, ay: DUST.h,
                sc: S * 0.72, dur: 1.3, scroll: true, fade: true, frames: [0], grow: 0.3, rise: 8, delay: 0.08 });
        playBoom();
        shakeT = 0.4; shakeAmp = 9 * k;
    }

    // Urutan frame jatuh: 0 menukik, 1 menahan jatuh, 2 menyentuh tanah, 3 mendarat, 4..8 menurunkan badan sampai tergeletak
    function deathFrame() {
        const d = death;
        if (!d.landed) return d.t < 0.34 ? 0 : 1;
        const L = d.landT;
        if (L < 0.14) return 2;
        if (L < 0.30) return 3;
        return Math.min(8, 4 + Math.floor((L - 0.30) / 0.17));
    }

    function updateDeath(dt) {
        const d = death, k = S / 2.65;
        d.t += dt;
        if (d.t > 0.14 && dEl.style.filter) dEl.style.filter = '';          // kilatan putih saat terkena

        if (!d.landed) {
            d.vy += FALL_GRAVITY * k * dt;
            d.by += d.vy * dt;
            d.sx += d.vx * dt;
            const gy = H - DEATH_GROUND;
            if (d.by >= gy) { d.by = gy; touchDown(); }
        } else {
            d.landT += dt;
            d.vx += (-speed - d.vx) * Math.min(1, FRICTION * dt);           // pelan-pelan ikut laju tanah
            d.sx += d.vx * dt;
        }
        const fi = deathFrame();
        if (fi !== d.frame) { setFrame(dEl, 'boss_death', DEATH.n, DEATH.w, DEATH.h, fi, S); d.frame = fi; }
        drawDeath();

        if (typeof Battle !== 'undefined' && Battle.holdsWorld()) {
            // BATTLE MODE: dunia berhenti, bangkai tidak keluar layar sendiri. Setelah animasi jatuh selesai
            // + jeda singkat, bangkai memudar lalu dihapus, baru endless running dilanjutkan.
            if (d.landed && d.landT >= DEATH_DONE_AT) {
                d.fade = (d.fade || 0) + dt;
                dEl.style.opacity = String(Math.max(0, 1 - d.fade / DEATH_FADE));
                if (d.fade >= DEATH_FADE) finishDeath();
            }
        } else if (d.sx + DEATH.w * S < -60) {                               // bangkai sudah keluar layar
            finishDeath();
        }
    }

    // Bangkai & bos benar-benar hilang: tidak ada sisa animasi / hitbox. Battle Mode boleh berakhir.
    function finishDeath() {
        if (dEl) { dEl.remove(); dEl = null; }
        death = null; state = 'dead';
        if (el) { el.remove(); el = null; }
        if (typeof Battle !== 'undefined') Battle.foeDown('boss');
    }

    function updateShake(dt) {
        if (shakeT <= 0) return;
        shakeT -= dt;
        if (shakeT <= 0) { area.style.transform = ''; return; }
        const a = shakeAmp * (shakeT / 0.4);
        area.style.transform = 'translate(' + ((Math.random() - 0.5) * 2 * a).toFixed(1) + 'px,' + ((Math.random() - 0.5) * 2 * a).toFixed(1) + 'px)';
    }

    ///////////////// UPDATE (dipanggil dari loop() di script.js) /////////////////
    function update(dt) {
        updateFx(dt);
        updateShake(dt);
        if (hurtT > 0) hurtT = Math.max(0, hurtT - dt);

        if (state === 'idle') {
            if (!spawned && !defeated) {
                const busy = (typeof Battle !== 'undefined') && Battle.isBusy();   // saat battle lain berlangsung: tunggu
                if (!busy) playTime += dt;
                if (playTime >= SPAWN_AFTER && !busy) spawn();
            }
            return;
        }
        if (state === 'dead') { updateFireballs(dt); return; }
        if (state === 'dying') { updateFireballs(dt); if (death) updateDeath(dt); return; }

        t += dt; flapT += dt; stateT += dt;

        if (state === 'enter') {
            const p = Math.min(1, stateT / ENTER_TIME), e = easeOutCubic(p);
            headX = lerp(W + 100, hoverX, e);
            headY = lerp(hoverY - 40, hoverY, e);
            render(e);
            if (p >= 1) { state = 'hover'; stateT = 0; }
        } else if (state === 'hover') {
            headX = hoverX; headY = hoverY;
            nextAttack -= dt;
            if (nextAttack <= 0) { state = 'attack'; stateT = 0; launched = false; }
            tickSecondShot(dt);
            render(1);
        } else if (state === 'attack') {
            headX = hoverX; headY = hoverY;
            render(1);
            if (!launched && stateT >= ATK_LAUNCH_AT) {
                launched = true; launchFireball();
                if (raging()) secondShotT = RAGE_SECOND_SHOT;               // mengamuk: 2 bola api beruntun, tiap bola membidik ulang
            }
            tickSecondShot(dt);
            if (stateT >= ATK_END) { state = 'hover'; stateT = 0; nextAttack = rand(ATTACK_MIN, ATTACK_MAX) * (raging() ? RAGE_CD_MUL : 1); curSheet = ''; }
        }
        updateFireballs(dt);
    }

    ///////////////// INIT & DEBUG /////////////////
    function init() {
        const m = /[?&]boss=([0-9.]*)/.exec(location.search);
        if (m) { debug = true; SPAWN_AFTER = m[1] === '' ? 5 : parseFloat(m[1]); }
        preload();
        window.addEventListener('resize', function () { if (spawned) layout(); });
        if (debug) {
            window.addEventListener('keydown', function (e) {
                if (e.repeat) return;
                if (e.code === 'KeyB' && state === 'idle' && !spawned) spawn();
                else if (e.code === 'KeyK') defeat();
            });
        }
    }

    return { init: init, update: update, defeat: defeat, spawn: spawn, getHitbox: getHitbox, takeHit: takeHit,
             get hp() { return hp; },
             get state() { return state; }, isActive: function () { return state !== 'idle' && state !== 'dead'; } };
})();
