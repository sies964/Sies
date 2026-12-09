///////////////////////////////////////////////
////////// NAMELESS BEAST: ROAR SHOCKWAVE //////
///////////////////////////////////////////////
// Dimuat SETELAH script.js, potion.js, boss.js (lihat index.html).
// Memakai variabel global script.js: area, board, dino, obstacles, speed, applyStun(), dll.
//
// Isi:
//   1. Spawn: 10% dari tiap rintangan baru menjadi Nameless Beast (Beast.trySpawn dipanggil dari spawnObstacle)
//      Tinggi beast = 3x tinggi rintangan biasa (tong = 90px). Hanya 1 beast di layar, tidak muncul saat bos naga aktif.
//   2. Alur: masuk dari kanan -> BERHENTI -> ngaungan (buka mulut, tubuh & surai bergetar)
//      -> Roar Shockwave (cincin energi ungu/putih/biru membesar ke segala arah) -> ulang terus
//      sampai beast DIKALAHKAN dengan Zoltrak (beast tidak pernah pergi / mati sendiri).
//   3. Shockwave: tong & burung yang tersentuh cincin langsung hancur (1x per objek, animasi bawaan masing-masing).
//      Player yang tersentuh cincin stun 0,5 detik (kebal jika Purple Potion aktif). Roar yang kena juga mengurangi 1 hati.
//   4. Beast (miniboss) kalah dengan BEAST_HP (3) tembakan Zoltrak (potion.js memanggil Beast.getHitbox() & Beast.takeHit()).
//      Bar HP-nya tampil di tengah atas layar. Jika dikalahkan saat ngaungan, serangan dibatalkan.
//
// TEST CEPAT: buka game dengan  index.html?beast=3  (beast muncul 3 detik setelah game mulai)
//   tombol N = munculkan beast sekarang, M = kalahkan beast

const Beast = (function () {
    ///////////////// KONFIGURASI /////////////////
    const IMG = 'images/beast/';
    let SPAWN_CHANCE = 0.05;         // peluang tiap rintangan baru menjadi beast
    const SIZE_MULT = 3;             // tinggi beast = 3x tinggi rintangan biasa
    const REF_OBSTACLE_H = 90;       // tinggi tong di layar, px
    const MAX_H_FRACTION = 0.5;      // beast tidak boleh lebih tinggi dari sekian bagian layar
    const GROUND_LINE = 58;          // tinggi telapak kaki dari dasar layar

    const ENTER_TIME = 1.3;          // detik: berlari masuk dari kanan
    const WALK_FPS = 12;
    const FIRST_WAIT = 0.9;          // diam sebelum serangan pertama
    const NEXT_WAIT = 2.6;           // diam antar serangan (jeda total antar gelombang = ini + sekitar 1,8 dtk animasi)

    const WINDUP = [0.18, 0.22, 0.3];      // lama tiap pose bersiap (3 pose)
    const ROAR_TOTAL = 1.1;          // lama fase ngaungan
    const ROAR_FLICKER = 0.14;       // busur suara berkedip tiap sekian detik
    const RELEASE_AT = 0.85;         // detik ke berapa (dalam fase ngaungan) gelombang dilepas
    const DIE_LYING = 0.13, DIE_DISSOLVE = 0.1;   // detik per frame: roboh, lalu jadi serpihan sihir

    const WAVE_DUR = 0.95;           // lama gelombang membesar
    const WAVE_BAND = 38;            // setengah tebal pita tumbukan gelombang (px)
    const WAVE_MIN_R = 380;          // jangkauan minimum
    const WAVE_REACH = 150;          // jangkauan lebih dari posisi player (supaya pasti mengenai di tanah)
    const STUN_TIME = 0.5;           // detik stun pada player
    const BEAST_HP = 5;              // jumlah tembakan Zoltrak untuk mengalahkan beast (miniboss)
    const BEAST_REWARD = 100;        // koin hadiah saat beast kalah

    ///////////////// DATA SPRITE (dari nameless_Monster.webp) /////////////////
    // ax/by = titik jangkar (kepala, telapak kaki) di dalam tiap sel, supaya posisi tetap sama antar animasi
    const SHEETS = {
        move: { src: 'beast_move', w: 373, h: 258, n: 9,  ax: 40,  by: 255 },   // 0-8 siklus lari
        roar: { src: 'beast_roar', w: 536, h: 251, n: 6,  ax: 178, by: 248 },   // 0-1 langkah, 2 berdiri, 3 mulut terbuka, 4-5 ngaungan
        die:  { src: 'beast_die',  w: 366, h: 170, n: 11, ax: 42,  by: 160 }    // 0-3 roboh, 4-10 jadi serpihan sihir
    };
    const BODY_H = 248;              // tinggi beast pada sprite (px), dasar perhitungan skala
    const HIT = { left: 38, right: 206, top: 240 };   // kotak badan untuk Zoltrak (relatif jangkar, px sprite)
    const CHEST = { dx: 111, dy: 124 };               // titik asal gelombang (dada), relatif jangkar kepala
    const RING = { src: 'shock_ring.webp', size: 768, crest: 150 };           // cincin energi (crest = jari-jari pita terang)

    ///////////////// STATE /////////////////
    let state = 'idle';              // idle | enter | stand | windup | roar | dying
    let W = 0, H = 0, S = 1.6;
    let anchorX = 0, standX = 0, feetY = 0;
    let el = null, stateT = 0, clockT = 0, attacks = 0, waitT = 0, released = false;
    let flashT = 0;
    let hp = BEAST_HP, barEl = null;
    let playTime = 0, debug = false, debugAt = -1, debugDone = false;
    let canvas = null, ctx = null, cw = 0, ch = 0;
    let imgRing = null, ringReady = false;
    let shakeT = 0, shakeAmp = 0;
    const waves = [];
    const parts = [];

    const rand = function (a, b) { return Math.random() * (b - a) + a; };
    const easeOutCubic = function (p) { return 1 - Math.pow(1 - p, 3); };
    const lerp = function (a, b, p) { return a + (b - a) * p; };

    ///////////////// AUDIO /////////////////
    const a_roar = new Audio('audio/beast_roar.wav');
    const a_wave = new Audio('audio/beast_wave.wav');
    const audios = [a_roar, a_wave];
    function play(a) { try { a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    function setMuted(m) { audios.forEach(function (a) { a.muted = !!m; }); }
    function setVolume(v) { audios.forEach(function (a) { a.volume = v; }); }
    try { if (typeof Lobby !== 'undefined') setVolume(Lobby.getSfxVol() / 100); } catch (e) {}

    ///////////////// LAYOUT /////////////////
    function areaPoint(r) { const a = area.getBoundingClientRect(); return { x: r.left - a.left, y: r.top - a.top }; }

    function layout() {
        W = area.clientWidth || window.innerWidth;
        H = area.clientHeight || window.innerHeight;
        const targetH = Math.min(SIZE_MULT * REF_OBSTACLE_H, MAX_H_FRACTION * H);
        S = Math.round(targetH / BODY_H * 100) / 100;
        feetY = H - GROUND_LINE;
        const dr = dino.getBoundingClientRect(), ar = area.getBoundingClientRect();
        const pcx = dr.left - ar.left + dr.width / 2;
        const m = SHEETS.move;
        // berhenti di tengah layar, tapi seluruh tubuh (termasuk ekor) tetap terlihat
        standX = Math.min(pcx + 0.40 * W, W - (m.w - m.ax - 30) * S);
        standX = Math.max(standX, pcx + 260);
        if (cw !== W || ch !== H) resizeCanvas();
    }

    function resizeCanvas() {
        if (!canvas) return;
        cw = W; ch = H;
        canvas.width = cw; canvas.height = ch;
        canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    }

    // titik asal gelombang: dada beast
    function origin() { return { x: anchorX + CHEST.dx * S, y: feetY - CHEST.dy * S }; }

    ///////////////// SPRITE /////////////////
    function setFrame(sheetName, i) {
        const sh = SHEETS[sheetName];
        if (el._sheet !== sheetName) {
            el.style.width = (sh.w * S) + 'px';
            el.style.height = (sh.h * S) + 'px';
            el.style.backgroundImage = 'url("' + IMG + sh.src + '.webp")';
            el.style.backgroundSize = (sh.w * sh.n * S) + 'px ' + (sh.h * S) + 'px';
            el.style.transformOrigin = (sh.ax * S) + 'px ' + (sh.by * S) + 'px';
            el._sheet = sheetName;
        }
        el.style.backgroundPosition = (-i * sh.w * S) + 'px 0px';
        el._cur = sh;
    }

    // jx/jy = getaran (px), rot = derajat, sy = skala vertikal (nafas / getar surai)
    function place(jx, jy, rot, sy) {
        const sh = el._cur;
        const x = anchorX - sh.ax * S + (jx || 0), y = feetY - sh.by * S + (jy || 0);
        el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + (rot || 0).toFixed(2) + 'deg) scale(1,' + (sy || 1).toFixed(3) + ')';
    }

    function createEl() {
        el = document.createElement('div');
        el.id = 'nameless-beast';
        el.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;will-change:transform;background-repeat:no-repeat;';
        el._sheet = '';
        area.insertBefore(el, dino.nextSibling);    // di belakang rintangan, di depan background
    }

    ///////////////// HITBOX (untuk Zoltrak, koordinat client) /////////////////
    function getHitbox() {
        if (!el || state === 'idle' || state === 'dying') return null;
        const ar = area.getBoundingClientRect();
        return {
            left: ar.left + anchorX - HIT.left * S, right: ar.left + anchorX + HIT.right * S,
            top: ar.top + feetY - HIT.top * S, bottom: ar.top + feetY
        };
    }

    ///////////////// BAR HP (tengah atas layar) /////////////////
    function buildBar() {
        if (barEl) return;
        barEl = document.createElement('div');
        barEl.id = 'beast-bar';
        barEl.className = 'hp-bar beast';
        barEl.innerHTML = '<span class="hb-name" data-i18n="beast.name">' + I18n.t('beast.name') + '</span>' +
            '<div class="hb-track"><i class="hb-lag"></i><i class="hb-fill"></i></div><span class="hb-num"></span>';
        const bossBar = document.getElementById('boss-bar');
        if (bossBar && !bossBar.classList.contains('gone')) barEl.classList.add('stack');   // bos naga juga tampil: turun satu baris
        board.appendChild(barEl);
        renderBar(true);
    }
    function renderBar(silent) {
        if (!barEl) return;
        const pct = (Math.max(0, hp) / BEAST_HP * 100) + '%';
        barEl.querySelector('.hb-fill').style.width = pct;
        barEl.querySelector('.hb-lag').style.width = pct;
        barEl.querySelector('.hb-num').textContent = hp + '/' + BEAST_HP;
        if (silent) return;
        barEl.classList.remove('hit'); void barEl.offsetWidth; barEl.classList.add('hit');
    }
    function removeBar() { if (barEl) { barEl.remove(); barEl = null; } }

    // Satu tembakan Zoltrak kena. HP berkurang; baru roboh saat HP habis.
    function takeHit() {
        if (state === 'idle' || state === 'dying') return false;
        hp = Math.max(0, hp - 1);
        renderBar();
        const o = origin();
        if (hp > 0) {                                       // masih hidup: kilat putih + percikan, serangan tetap berjalan
            flashT = 0.14;
            burst(o.x, o.y, 20, ['#ffffff', '#d9c8ff', '#9b7bff', '#7fc4ff']);
            shakeT = 0.2; shakeAmp = 3;
            return true;
        }
        try { a_roar.pause(); } catch (e) {}
        released = true;                                    // serangan yang belum dilepas dibatalkan
        if (typeof awardCoins === 'function') awardCoins(BEAST_REWARD, 'reward.beast');   // hadiah mengalahkan beast
        burst(o.x, o.y, 46, ['#ffffff', '#d9c8ff', '#9b7bff', '#7fc4ff']);
        state = 'dying'; stateT = 0; flashT = 0.14;
        if (barEl) barEl.classList.add('gone');
        return true;
    }

    ///////////////// SPAWN /////////////////
    function trySpawn() {
        if (state !== 'idle') return false;
        if (typeof Boss !== 'undefined' && Boss.isActive()) return false;
        if (typeof Battle !== 'undefined' && !Battle.canStart()) return false;
        if (Math.random() >= SPAWN_CHANCE) return false;
        spawn();
        return true;
    }

    function spawn() {
        if (state !== 'idle') return;
        layout();
        if (!el) createEl();
        el.style.opacity = '1'; el.style.filter = '';
        attacks = 0; released = true; stateT = 0; clockT = 0;
        hp = BEAST_HP; removeBar(); buildBar();
        anchorX = W + SHEETS.move.ax * S + 30;              // kepala tepat di luar layar kanan
        state = 'enter';
        setFrame('move', 0); place();
        if (typeof Battle !== 'undefined') Battle.begin('beast');   // BATTLE MODE: dunia berhenti, kontrol manual
    }

    function remove() {
        removeBar();
        if (el) { el.remove(); el = null; }
        state = 'idle';
        if (typeof Battle !== 'undefined') Battle.foeDown('beast');   // animasi mati selesai: Battle Mode boleh berakhir
    }

    ///////////////// SERANGAN: ROAR SHOCKWAVE /////////////////
    function startAttack() {
        attacks++;
        state = 'windup'; stateT = 0; released = false;
    }

    function releaseWave() {
        released = true;
        const o = origin();
        const dr = dino.getBoundingClientRect(), ar = area.getBoundingClientRect();
        const px = dr.left - ar.left + dr.width / 2;
        const py = feetY - (dr.height * 0.5);                       // titik tengah player saat di tanah
        const rMax = Math.max(WAVE_MIN_R, Math.hypot(o.x - px, o.y - py) + WAVE_REACH);
        waves.push({ x: o.x, y: o.y, t: 0, r: 0, prevR: 0, rMax: rMax, hitPlayer: false, rot: rand(0, 6.283), seed: rand(0, 100) });
        play(a_wave);
        shakeT = 0.4; shakeAmp = 6;
        burst(o.x, o.y, 34, ['#ffffff', '#d9c8ff', '#9b7bff', '#7fc4ff'], 1.4);
    }

    // jarak terdekat & terjauh dari titik (ox,oy) ke sebuah persegi
    function rectDist(ox, oy, L, T, R, B) {
        const nx = Math.max(L, Math.min(ox, R)), ny = Math.max(T, Math.min(oy, B));
        const dmin = Math.hypot(ox - nx, oy - ny);
        const dmax = Math.max(Math.hypot(ox - L, oy - T), Math.hypot(ox - R, oy - T), Math.hypot(ox - L, oy - B), Math.hypot(ox - R, oy - B));
        return [dmin, dmax];
    }

    // Roar kena player = 1 hati (kebal saat Purple Potion / masa kebal setelah terkena).
    function roarDamage(dr) {
        if (invulnTimer > 0) return;
        loseHearts(1);
        flashDamage();
        if (hearts <= 0) {
            // objek tiruan agar gameOver() bisa menampilkan ledakan di posisi player
            gameOver({ kind: 'fireball', el: { style: {} }, rect: function () { return dr; } });
            return;
        }
        invulnTimer = INVULN_TIME;
        hurtTimer = 0.35;
    }

    function updateWaves(dt) {
        for (let i = waves.length - 1; i >= 0; i--) {
            const w = waves[i];
            w.t += dt;
            const p = Math.min(1, w.t / WAVE_DUR);
            w.prevR = w.r;
            w.r = w.rMax * (1 - Math.pow(1 - p, 2.2));              // membesar cepat lalu melambat (smooth)
            const r0 = w.prevR - WAVE_BAND, r1 = w.r + WAVE_BAND;   // hanya aktif saat PITA gelombang menyentuh

            // --- objek: tong & burung langsung hancur (sekali saja) ---
            const ar = area.getBoundingClientRect();
            obstacles.slice().forEach(function (o) {
                if (o._swHit) return;
                const r = o.el.getBoundingClientRect();
                const d = rectDist(w.x, w.y, r.left - ar.left, r.top - ar.top, r.right - ar.left, r.bottom - ar.top);
                if (d[0] <= r1 && d[1] >= r0) {
                    o._swHit = true;
                    burst(r.left - ar.left + r.width / 2, r.top - ar.top + r.height / 2, 16, ['#ffffff', '#c9b4ff', '#8f72ff']);
                    if (typeof Potions !== 'undefined' && Potions.destroyObstacle) Potions.destroyObstacle(o);
                    else { const k = obstacles.indexOf(o); if (k >= 0) obstacles.splice(k, 1); o.el.remove(); }
                }
            });

            // --- player: stun 0,5 detik (tanpa damage HP) ---
            if (!w.hitPlayer && typeof playerDead !== 'undefined' && !playerDead) {
                const dr = dino.getBoundingClientRect();
                const sx = dr.width * 0.22, sy = dr.height * 0.15;
                const d = rectDist(w.x, w.y, dr.left - ar.left + sx, dr.top - ar.top + sy, dr.right - ar.left - sx, dr.bottom - ar.top - sy);
                if (d[0] <= r1 && d[1] >= r0) {
                    w.hitPlayer = true;
                    const hx = dr.left - ar.left + dr.width / 2, hy = dr.top - ar.top - 6;
                    if (typeof Parry !== 'undefined' && Parry.active) {          // PARRY: gelombang ditangkis, tanpa stun & tanpa damage
                        Parry.feedback(hx, hy + 30, Parry.isPerfect());
                        burst(hx, hy + 30, 14, ['#ffe27a', '#ffffff', '#fff3a6']);
                    } else if (applyStun(STUN_TIME)) {
                        floatText(hx, hy, I18n.t('beast.stun'), '#ffe27a');
                        burst(hx, hy + 30, 14, ['#ffe27a', '#ffffff', '#c9b4ff']);
                        roarDamage(dr);                                          // tiap roar yang kena = 1 hati
                    } else {
                        floatText(hx, hy, I18n.t('pt.immune'), '#d9a8ff');      // Purple Potion: kebal stun
                    }
                }
            }

            // --- partikel di pita gelombang ---
            const n = Math.min(10, Math.floor(dt * 420 * (1 - p * 0.7) + Math.random()));
            for (let k = 0; k < n && parts.length < 420; k++) {
                const a = rand(0, 6.283), rr = w.r + rand(-WAVE_BAND, WAVE_BAND * 0.6);
                const x = w.x + Math.cos(a) * rr, y = w.y + Math.sin(a) * rr;
                if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
                const sp = rand(30, 140);
                parts.push({ x: x, y: y, vx: Math.cos(a) * sp + rand(-30, 30), vy: Math.sin(a) * sp + rand(-50, 10),
                    life: rand(0.35, 0.75), max: 0.75, size: rand(1.5, 3.6),
                    c: ['#ffffff', '#d9c8ff', '#a98bff', '#7fc4ff'][Math.floor(rand(0, 4))] });
            }
            if (p >= 1) waves.splice(i, 1);
        }
    }

    function burst(x, y, n, cols, power) {
        const pw = power || 1;
        for (let i = 0; i < n && parts.length < 480; i++) {
            const a = rand(0, 6.283), sp = rand(60, 320) * pw;
            parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: rand(0.35, 0.8), max: 0.8,
                size: rand(2, 4.5), c: cols[Math.floor(rand(0, cols.length))] });
        }
    }

    function floatText(x, y, txt, color) {
        const d = document.createElement('div');
        d.className = 'pt-float';
        d.textContent = txt;
        d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.color = color;
        area.appendChild(d);
        setTimeout(function () { d.remove(); }, 1200);
    }

    ///////////////// GAMBAR (canvas) /////////////////
    function wobblePath(cx, cy, r, amp, ph, t) {
        const N = 96;
        ctx.beginPath();
        for (let i = 0; i <= N; i++) {
            const th = i / N * 6.2832;
            const rr = r + amp * (Math.sin(th * 3 + ph + t * 9) + 0.6 * Math.sin(th * 7 - ph * 1.7 + t * 14) + 0.4 * Math.sin(th * 13 + ph * 0.6 - t * 20));
            const x = cx + Math.cos(th) * rr, y = cy + Math.sin(th) * rr;
            if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.closePath();
    }

    function annulusClip(x, y, rOut, rIn) {
        ctx.beginPath();
        ctx.arc(x, y, rOut, 0, 6.2832);
        ctx.arc(x, y, Math.max(1, rIn), 0, 6.2832, true);
        ctx.clip('evenodd');
    }

    function drawWave(w) {
        const p = Math.min(1, w.t / WAVE_DUR), r = w.r;
        const a = Math.min(1, w.t / 0.07) * (p < 0.7 ? 1 : Math.max(0, 1 - (p - 0.7) / 0.3));
        if (r < 6 || a <= 0.01) return;

        // kilatan awal di titik asal
        const f = Math.max(0, 1 - w.t / 0.32);
        if (f > 0) {
            const g = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, 230);
            g.addColorStop(0, 'rgba(255,255,255,' + (0.85 * f) + ')');
            g.addColorStop(0.35, 'rgba(190,150,255,' + (0.5 * f) + ')');
            g.addColorStop(1, 'rgba(120,160,255,0)');
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = g;
            ctx.fillRect(w.x - 230, w.y - 230, 460, 460);
        }

        // cincin sprite (pita setebal T mengikuti gelombang, tidak memenuhi layar)
        if (ringReady) {
            const s = r / RING.crest, T = Math.max(70, Math.min(170, r * 0.38)), half = RING.size / 2 * s;
            const layers = [[1.0, 0.3], [0.64, 0.38], [0.34, 0.46]];
            ctx.globalCompositeOperation = 'source-over';
            layers.forEach(function (L) {
                ctx.save();
                annulusClip(w.x, w.y, r + T * L[0] / 2, r - T * L[0] / 2);
                ctx.globalAlpha = a * L[1];
                ctx.translate(w.x, w.y); ctx.rotate(w.rot + w.t * 0.35);
                ctx.drawImage(imgRing, -half, -half, half * 2, half * 2);
                ctx.restore();
            });
            ctx.globalCompositeOperation = 'lighter';           // lapisan cahaya: inti ring jadi putih-ungu
            [layers[1], layers[2]].forEach(function (L) {
                ctx.save();
                annulusClip(w.x, w.y, r + T * L[0] / 2, r - T * L[0] / 2);
                ctx.globalAlpha = a * 0.45;
                ctx.translate(w.x, w.y); ctx.rotate(w.rot * 0.6 - w.t * 0.5);
                ctx.drawImage(imgRing, -half, -half, half * 2, half * 2);
                ctx.restore();
            });
        }

        // garis distorsi energi: cincin bergelombang putih / ungu / biru
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineJoin = 'round';
        const rings = [
            [r + 16, 7, 5, '#5aa8ff', 5, 0.35], [r - 8, 6, 9, '#a07cff', 7, 0.5],
            [r, 4, 3, '#f1e9ff', 2.5, 0.95], [r * 0.8, 3, 6, '#c9b4ff', 2, 0.4]
        ];
        rings.forEach(function (R, idx) {
            wobblePath(w.x, w.y, R[0], R[1], w.seed + idx * 1.3, w.t);
            ctx.globalAlpha = a * R[5];
            ctx.strokeStyle = R[3]; ctx.lineWidth = R[4] * (1 + (1 - p) * 0.8);
            ctx.stroke();
        });
        ctx.globalAlpha = 1;
    }

    function drawParts(dt) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = parts.length - 1; i >= 0; i--) {
            const q = parts[i];
            q.life -= dt;
            if (q.life <= 0) { parts.splice(i, 1); continue; }
            q.vx *= (1 - 1.6 * dt); q.vy *= (1 - 1.6 * dt);
            q.x += q.vx * dt; q.y += q.vy * dt;
            const k = q.life / q.max;
            ctx.globalAlpha = Math.min(1, k * 1.4);
            ctx.fillStyle = q.c;
            const s = q.size * (0.5 + k * 0.7);
            ctx.fillRect(q.x - s / 2, q.y - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
    }

    let dirty = false;
    function draw(dt) {
        if (!ctx) return;
        if (!waves.length && !parts.length) {
            if (dirty) { ctx.clearRect(0, 0, cw, ch); dirty = false; }
            return;
        }
        ctx.clearRect(0, 0, cw, ch);
        dirty = true;
        waves.forEach(drawWave);
        drawParts(dt);
        ctx.globalCompositeOperation = 'source-over';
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
        if (debug && !debugDone && state === 'idle') {
            playTime += dt;
            if (playTime >= debugAt && (typeof Battle === 'undefined' || Battle.canStart())) { debugDone = true; spawn(); }
        }
        updateWaves(dt);
        updateShake(dt);
        draw(dt);
        if (flashT > 0) {
            flashT -= dt;
            if (el) el.style.filter = flashT > 0 ? 'brightness(3.2) saturate(.3)' : '';
        }
        if (state === 'idle' || !el) return;

        stateT += dt; clockT += dt;

        if (state === 'enter') {
            const p = Math.min(1, stateT / ENTER_TIME);
            anchorX = lerp(W + SHEETS.move.ax * S + 30, standX, easeOutCubic(p));
            setFrame('move', Math.floor(clockT * WALK_FPS) % SHEETS.move.n);
            place(0, 0);
            if (p >= 1) { state = 'stand'; stateT = 0; waitT = attacks === 0 ? FIRST_WAIT : NEXT_WAIT; }
        } else if (state === 'stand') {
            // BERHENTI: berdiri diam, bernapas pelan
            anchorX = standX;
            setFrame('roar', 2);                       // pose berdiri tegak
            place(0, 0, 0, 1 + Math.sin(clockT * 3) * 0.008);
            if (stateT >= waitT) startAttack();
        } else if (state === 'windup') {
            // bersiap: jongkok (1) -> bangkit (2) -> mulut terbuka (3), tubuh mulai bergetar
            anchorX = standX;
            const total = WINDUP[0] + WINDUP[1] + WINDUP[2];
            const f = stateT < WINDUP[0] ? 1 : (stateT < WINDUP[0] + WINDUP[1] ? 2 : 3);
            const k = Math.min(1, stateT / total);
            setFrame('roar', f);
            place((Math.random() - 0.5) * 2 * (1 + 2 * k), 0, (Math.random() - 0.5) * 0.6 * k, 1 + (Math.random() - 0.5) * 0.02 * k);
            if (stateT >= total) { state = 'roar'; stateT = 0; play(a_roar); }
        } else if (state === 'roar') {
            anchorX = standX;
            // busur suara berkedip (pose 4 = dengan busur, pose 5 = tanpa busur)
            setFrame('roar', 4 + (Math.floor(stateT / ROAR_FLICKER) % 2));
            // tubuh & surai bergetar mengikuti suara ngaungan
            const amp = 4 + 2.5 * Math.sin(stateT * 40);
            place((Math.random() - 0.5) * 2 * amp, (Math.random() - 0.5) * amp, Math.sin(stateT * 52) * 0.9, 1 + Math.sin(stateT * 46) * 0.03);
            if (!released && stateT >= RELEASE_AT) releaseWave();
            if (stateT >= ROAR_TOTAL) { state = 'stand'; stateT = 0; clockT = 0; waitT = NEXT_WAIT; }
        } else if (state === 'dying') {
            // dikalahkan Zoltrak: roboh (4 frame), lalu jadi serpihan sihir (7 frame)
            const lyingT = 4 * DIE_LYING, total = lyingT + 7 * DIE_DISSOLVE;
            const f = stateT < lyingT ? Math.floor(stateT / DIE_LYING) : 4 + Math.min(6, Math.floor((stateT - lyingT) / DIE_DISSOLVE));
            setFrame('die', f);
            place();
            el.style.opacity = stateT > total - 0.15 ? String(Math.max(0, (total - stateT) / 0.15)) : '1';
            if (stateT >= total) remove();
        }
    }

    ///////////////// INIT /////////////////
    function init() {
        const m = /[?&]beast=([0-9.]*)/.exec(location.search);
        if (m) { debug = true; debugAt = m[1] === '' ? 3 : parseFloat(m[1]); }
        imgRing = new Image();
        imgRing.onload = function () { ringReady = true; };
        imgRing.src = IMG + RING.src;
        ['beast_move', 'beast_roar', 'beast_die'].forEach(function (n) {
            const im = new Image(); im.src = IMG + n + '.webp';
            if (im.decode) im.decode().catch(function () {});
        });
        canvas = document.createElement('canvas');
        canvas.id = 'beast-fx';
        area.appendChild(canvas);
        ctx = canvas.getContext('2d');
        layout();
        resizeCanvas();
        window.addEventListener('resize', function () { layout(); if (el) { el._sheet = ''; } });
        if (debug) {
            window.addEventListener('keydown', function (e) {
                if (e.repeat) return;
                if (e.code === 'KeyN' && state === 'idle') spawn();
                else if (e.code === 'KeyM') takeHit();
            });
        }
    }

    return {
        init: init, update: update, trySpawn: trySpawn, spawn: spawn,
        getHitbox: getHitbox, takeHit: takeHit,
        audios: audios, setMuted: setMuted, setVolume: setVolume,
        get state() { return state; }, isActive: function () { return state !== 'idle'; }
    };
})();
