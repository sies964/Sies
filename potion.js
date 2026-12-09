///////////////////////////////////////////////
/////////// POTION & ZOLTRAK SYSTEM ///////////
///////////////////////////////////////////////
// Dimuat SETELAH script.js dan SEBELUM boss.js (lihat index.html). Memakai variabel global
// script.js: area, board, dino, speed, flyMode, hearts, MAX_HEARTS, invulnTimer, obstacles,
// coinList, coinRect, getRect, overlap, spawnFx, show_explode, gainHeart, dinoY, dll.
// Jumlah potion disimpan oleh inventory.js (localStorage).
//
//   RED    (R)  +2 HP, hanya dari drop.             Tidak terpakai jika HP sudah penuh.
//   BLUE   (T)  1 potion = 1 tembakan Zoltrak.      Dibeli di Shop (50 koin) atau drop di game. Cooldown 1,5 detik.
//   PURPLE (Y)  kebal semua damage 3 detik + aura.  Hanya dari drop.
//
// Zoltrak: charge -> laser melesat -> ledakan sihir. Laser MENEMBUS: menghancurkan SEMUA obstacle di jalurnya (berhenti di boss / beast).
// Untuk melukai boss, pemain WAJIB sedang melompat (di udara) saat menembak; laser lalu membidik naga.
//
// TEST CEPAT (konsol browser):  Inventory.add('blue', 20)  /  Inventory.add('red', 5)  /  Inventory.add('purple', 5)
// Boss cepat muncul:  index.html?boss=5

const Potions = (function () {
    const nm = function (t) { return I18n.t('potion.' + t + '.name'); };
    const tp = function (t) { return I18n.t('potion.' + t + '.tip'); };
    ///////////////// KONFIGURASI /////////////////
    const IMG = 'images/potion/', ZIMG = 'images/zoltrak/';
    const HEAL = 2;                    // HP yang dipulihkan Red Potion
    const IMMUNE_TIME = 3;             // detik kebal Purple Potion
    const ZOLTRAK_CD = 1.5;            // detik cooldown Zoltrak
    const CHARGE_TIME = 0.3;           // detik "magical charge" sebelum laser ditembakkan
    const DROP_RED = 0.045;            // peluang tiap rintangan baru memunculkan Red Potion (jarang)
    const DROP_PURPLE = 0.012;         // peluang Purple Potion (sangat jarang)
    const DROP_BLUE = 0.6;             // peluang Blue Potion (lebih sering dari Red supaya gampang ketemu, tapi tidak banjir)
    const DROP_HEART = 0.05;           // peluang Hati muncul tiap rintangan baru (ambil = +1 HP, tanpa potion)
    const PICK_W = 46, PICK_H = 56;    // ukuran potion di dunia (px)

    const BEAM_SPEED = 3600;           // px/detik kepala laser
    const BEAM_SCALE = 0.8;            // pembesaran sprite laser
    const BEAM_HALF = 20;              // setengah tebal laser untuk deteksi kena (px)
    const BEAM_FPS = 18;
    const MAX_AIM = 0.9;               // sudut bidik maksimum ke naga (radian)

    const DEFS = {
        red:    { code: 'KeyR', letter: 'R', name: 'Red Potion',    tip: 'Pulihkan 2 HP',          color: '#ff5a7a', fx: 'spark_red' },
        blue:   { code: 'KeyT', letter: 'T', name: 'Blue Potion',   tip: 'Tembakkan Zoltrak',      color: '#5ab4ff', fx: 'spark_blue' },
        purple: { code: 'KeyY', letter: 'Y', name: 'Purple Potion', tip: 'Kebal 3 detik',          color: '#b57cff', fx: 'spark_purple' }
    };
    const TYPES = ['red', 'blue', 'purple'];

    // data frame sprite (hasil potong dari gambar Zoltrak)
    const BEAM = { w: 420, h: 250, n: 8, cy: 125, cap: 150, tipW: 90, end: [396, 371, 409, 297, 388, 392, 353, 331] };
    const CHARGE = { w: 240, h: 260, n: 4 };
    const BURST = { w: 320, h: 300, n: 5 };

    ///////////////// AUDIO /////////////////
    const a_charge = new Audio('audio/zoltrak_charge.wav');
    const a_fire = new Audio('audio/zoltrak_fire.wav');
    const a_hit = new Audio('audio/zoltrak_hit.wav');
    const a_use = new Audio('audio/potion_use.wav');
    const a_pick = new Audio('audio/potion_pickup.wav');
    const a_deny = new Audio('audio/potion_deny.wav');
    const audios = [a_charge, a_fire, a_hit, a_use, a_pick, a_deny];
    function play(a) { try { a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    function setMuted(m) { audios.forEach(function (a) { a.muted = !!m; }); }
    function setVolume(v) { audios.forEach(function (a) { a.volume = v; }); }
    try { if (typeof Lobby !== 'undefined') setVolume(Lobby.getSfxVol() / 100); } catch (e) {}

    ///////////////// STATE /////////////////
    let counts = { red: 0, blue: 0, purple: 0 };
    let cooldown = 0;                  // sisa cooldown Zoltrak (detik)
    let immuneT = 0;                   // sisa kebal (detik)
    let bolt = null;                   // tembakan Zoltrak yang sedang berjalan
    let pending = null;                // potion yang sudah "menang undian" tapi belum ketemu tempat kosong
    let inited = false;
    const pickups = [];                // { el, x, bottom, type, age }
    const particles = [];
    const bursts = [];                 // ledakan sihir: { x, y, t, dur, sc }
    let bar = null, msgEl = null, slots = {}, auraEl = null, lastCdDeg = {}, msgTimer = null, auraTick = 0;
    let canvas = null, ctx = null, cw = 0, chh = 0, dpr = 1;
    let imgBeam = null, imgBurst = null, imgCharge = null;

    const rand = function (a, b) { return Math.random() * (b - a) + a; };
    const randInt = function (a, b) { return Math.floor(rand(a, b + 1)); };

    function refreshCounts() { counts = Inventory.all(); }

    // Boleh beraksi? (game berjalan, tidak pause, tidak game over)
    function canAct() {
        return gameStarted && isMoving && !paused && !playerDead && stunTimer <= 0;   // stun: tidak bisa pakai skill
    }

    ///////////////// HUD /////////////////
    function buildHUD() {
        bar = document.createElement('div');
        bar.id = 'potion-bar';
        TYPES.forEach(function (t) {
            const d = DEFS[t];
            const s = document.createElement('div');
            s.className = 'pt-slot pt-' + t;
            s.setAttribute('role', 'button');
            const kl = function () { return Keys.label(Keys.get(t)); };
            s.setAttribute('aria-label', nm(t) + ' (' + kl() + ')');
            s.title = nm(t) + ' [' + kl() + '] - ' + tp(t);
            s.innerHTML =
                '<img class="pt-ico" src="' + IMG + t + '.webp" alt="" draggable="false">' +
                '<span class="pt-key">' + kl() + '</span>' +
                '<span class="pt-count">0</span>' +
                '<span class="pt-cd"></span><span class="pt-cdnum"></span>' +
                '<span class="pt-timer"><i></i></span>';
            // Klik di ikon TIDAK boleh dihitung sebagai lompatan (game memakai mousedown/touchstart di window)
            ['mousedown', 'touchstart', 'mouseup', 'touchend'].forEach(function (ev) {
                s.addEventListener(ev, function (e) { e.stopPropagation(); if (ev === 'mousedown') e.preventDefault(); }, { passive: false });
            });
            s.addEventListener('click', function (e) { e.stopPropagation(); useType(t); });
            bar.appendChild(s);
            const relabel = function () {        // judul ikon & huruf tombol ikut berganti (bahasa / keybind)
                s.setAttribute('aria-label', nm(t) + ' (' + kl() + ')');
                s.title = nm(t) + ' [' + kl() + '] - ' + tp(t);
                const k = s.querySelector('.pt-key'); if (k) k.textContent = kl();
            };
            I18n.onChange(relabel);
            Keys.onChange(relabel);
            slots[t] = {
                el: s, count: s.querySelector('.pt-count'), cd: s.querySelector('.pt-cd'),
                cdnum: s.querySelector('.pt-cdnum'), timer: s.querySelector('.pt-timer i')
            };
        });
        board.appendChild(bar);

        msgEl = document.createElement('div');
        msgEl.id = 'pt-msg';
        board.appendChild(msgEl);
        renderHUD();
    }

    function renderHUD() {
        TYPES.forEach(function (t) {
            const s = slots[t];
            if (!s) return;
            s.count.textContent = counts[t];
            s.el.classList.toggle('empty', counts[t] <= 0);
        });
    }

    function bump(t) {
        const s = slots[t]; if (!s) return;
        s.el.classList.remove('bump'); void s.el.offsetWidth; s.el.classList.add('bump');
    }
    function shake(t) {
        const s = slots[t]; if (!s) return;
        s.el.classList.remove('shake'); void s.el.offsetWidth; s.el.classList.add('shake');
    }
    function say(text, color) {
        if (!msgEl) return;
        msgEl.textContent = text;
        msgEl.style.setProperty('--c', color || '#fff8e2');
        msgEl.classList.remove('on'); void msgEl.offsetWidth; msgEl.classList.add('on');
        clearTimeout(msgTimer);
        msgTimer = setTimeout(function () { msgEl.classList.remove('on'); }, 1500);
    }
    function deny(t, text) {
        shake(t); play(a_deny);
        if (text) say(text, '#ffb4c0');
    }

    // Per frame: cooldown Zoltrak & timer kebal pada ikon
    function updateHUD() {
        const b = slots.blue, p = slots.purple;
        if (b) {
            const f = cooldown > 0 ? cooldown / ZOLTRAK_CD : 0;
            const deg = Math.round(f * 360);
            if (lastCdDeg.blue !== deg) { lastCdDeg.blue = deg; b.cd.style.setProperty('--cd', deg + 'deg'); }
            b.el.classList.toggle('cooling', cooldown > 0);
            b.cdnum.textContent = cooldown > 0 ? cooldown.toFixed(1) : '';
        }
        if (p) {
            p.el.classList.toggle('active', immuneT > 0);
            p.timer.style.width = (immuneT > 0 ? immuneT / IMMUNE_TIME * 100 : 0) + '%';
        }
    }

    ///////////////// PARTIKEL & EFEK DOM /////////////////
    // Sparkle DOM (ikut pause: memakai animasi CSS) di titik layar (clientX/Y)
    function puff(cx, cy, fxName, size, dur) {
        const br = board.getBoundingClientRect();
        const el = document.createElement('div');
        el.className = 'pt-puff';
        el.style.cssText = 'left:' + (cx - br.left - size / 2) + 'px;top:' + (cy - br.top - size / 2) + 'px;' +
            'width:' + size + 'px;height:' + size + 'px;background-image:url("' + IMG + 'fx_' + fxName + '.webp");' +
            'animation-duration:' + (dur || 0.9) + 's;';
        area.appendChild(el);
        el.addEventListener('animationend', function () { el.remove(); });
    }
    function floatText(cx, cy, text, color) {
        const br = board.getBoundingClientRect();
        const el = document.createElement('div');
        el.className = 'pt-float';
        el.textContent = text;
        el.style.cssText = 'left:' + (cx - br.left) + 'px;top:' + (cy - br.top) + 'px;color:' + color + ';';
        area.appendChild(el);
        el.addEventListener('animationend', function () { el.remove(); });
    }
    function playerCenter() {
        const r = dino.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height * 0.5, r: r };
    }

    ///////////////// PEMAKAIAN POTION /////////////////
    function useType(t) {
        if (!inited) return false;
        if (!canAct()) return false;
        if (t === 'red') return useRed();
        if (t === 'blue') return useBlue();
        if (t === 'purple') return usePurple();
        return false;
    }

    function useRed() {
        refreshCounts();
        if (counts.red <= 0) { deny('red', I18n.t('pt.out', { name: nm('red') })); return false; }
        if (hearts >= MAX_HEARTS) { deny('red', I18n.t('pt.hpFull')); return false; }   // potion tidak terbuang
        if (!Inventory.use('red')) { deny('red'); return false; }
        const heal = Math.min(HEAL, MAX_HEARTS - hearts);
        for (let i = 0; i < heal; i++) gainHeart();                  // memakai sistem hati yang sudah ada (+ animasi pop)
        refreshCounts(); renderHUD(); bump('red');
        const c = playerCenter();
        puff(c.x, c.y - 10, 'spark_red', 170, 0.9);
        floatText(c.x, c.r.top, '+' + heal + ' HP', '#ff7a94');
        play(a_use);
        return true;
    }

    function usePurple() {
        refreshCounts();
        if (counts.purple <= 0) { deny('purple', I18n.t('pt.out', { name: nm('purple') })); return false; }
        if (immuneT > 0) { deny('purple', I18n.t('pt.stillImmune')); return false; }       // jangan buang potion saat masih aktif
        if (!Inventory.use('purple')) { deny('purple'); return false; }
        immuneT = IMMUNE_TIME;
        invulnTimer = Math.max(invulnTimer, IMMUNE_TIME);             // semua pemeriksaan damage di game memakai invulnTimer
        refreshCounts(); renderHUD(); bump('purple');
        setAura(true);
        const c = playerCenter();
        puff(c.x, c.y, 'spark_purple', 190, 1.0);
        floatText(c.x, c.r.top, I18n.t('pt.immune'), '#c9a0ff');
        play(a_use);
        return true;
    }

    function setAura(on) {
        if (on) {
            if (!auraEl) {
                auraEl = document.createElement('div');
                auraEl.id = 'potion-aura';
                auraEl.innerHTML = '<i class="pa-glow"></i><i class="pa-ring"></i><i class="pa-ring2"></i>';
                dino.appendChild(auraEl);
            }
            auraEl.classList.remove('ending');
            auraEl.style.display = 'block';
        } else if (auraEl) {
            auraEl.style.display = 'none';
        }
    }

    function updateImmunity(dt) {
        if (immuneT <= 0) return;
        immuneT -= dt;
        dino.style.opacity = '1';                                     // jangan berkedip seperti kebal-setelah-terluka
        if (immuneT <= 0.7 && auraEl) auraEl.classList.add('ending');
        auraTick -= dt;
        if (auraTick <= 0) {                                          // percikan cahaya ungu naik dari karakter
            auraTick = 0.16;
            const r = dino.getBoundingClientRect();
            puff(r.left + r.width * rand(0.2, 0.8), r.top + r.height * rand(0.45, 0.95), 'spark_white', rand(26, 40), 0.7);
        }
        if (immuneT <= 0) { immuneT = 0; setAura(false); }
    }

    ///////////////// DROP & PICKUP /////////////////
    function rollDrop() {
        const r = Math.random();
        if (r < DROP_PURPLE) return 'purple';
        if (r < DROP_PURPLE + DROP_RED) return 'red';
        if (r < DROP_PURPLE + DROP_RED + DROP_BLUE) return 'blue';
        if (r < DROP_PURPLE + DROP_RED + DROP_BLUE + DROP_HEART) return 'heart';
        return null;
    }

    // true jika kotak (bottom-up) bebas dari koin, rintangan, dan potion lain
    function spotFree(l, r, b, t) {
        const m = 10;
        for (const c of coinList) {
            if (c.x < -60) continue;
            const q = coinRect(c.x, c.bottom);
            if (r + m > q.l && l - m < q.r && t + m > q.b && b - m < q.t) return false;
        }
        for (const o of obstacles) {
            if (r + m > o.x && l - m < o.x + o.gw && t + m > o.gb && b - m < o.gb + o.gh) return false;
        }
        for (const p of pickups) {
            if (r + m > p.x && l - m < p.x + PICK_W && t + m > p.bottom && b - m < p.bottom + PICK_H) return false;
        }
        return true;
    }

    // Dipanggil script.js setiap kali rintangan baru dibuat
    function onSpawn(o) {
        if (!inited || !o) return;
        if (!pending) pending = rollDrop();
        if (!pending) return;
        const H = area.clientHeight || window.innerHeight;
        let spots = [];
        if (flyMode) {
            for (let i = 0; i < 6; i++) spots.push([o.x + o.gw + rand(160, 340), rand(GROUND + 50, Math.max(GROUND + 80, H - 290))]);
        } else if (o.kind === 'barrel') {
            const top = o.gb + o.gh;                                  // melayang di atas tong: harus melompat untuk mengambilnya
            const cx = o.x + o.gw / 2 - PICK_W / 2;
            [[0, 28], [70, 28], [-70, 28], [0, 90], [140, 28]].forEach(function (d) { spots.push([cx + d[0], top + d[1]]); });
        } else {
            spots.push([o.x + o.gw + 150, 100], [o.x + o.gw + 230, 100]);   // setelah burung: setinggi badan, tanpa perlu lompat
        }
        for (const s of spots) {
            if (spotFree(s[0], s[0] + PICK_W, s[1], s[1] + PICK_H)) {
                createPickup(pending, s[0], s[1]);
                pending = null;
                return;
            }
        }
        // tidak ada tempat kosong: simpan, coba lagi pada rintangan berikutnya
    }

    function createPickup(type, x, bottom) {
        const el = document.createElement('div');
        el.className = 'pt-pickup pt-' + type;
        el.style.cssText = 'width:' + PICK_W + 'px;height:' + PICK_H + 'px;bottom:' + bottom.toFixed(1) + 'px;' +
            'transform:translate3d(' + x.toFixed(1) + 'px,0,0);';
        if (type === 'heart') {
            el.innerHTML = '<i class="pk-aura"></i>';
            const hs = makeHeartSVG();                                // hati pixel yang sama dengan HUD
            hs.setAttribute('class', 'heart pk-heart');
            el.appendChild(hs);
        } else {
            el.innerHTML = '<i class="pk-aura"></i><img src="' + IMG + type + '.webp" alt="" draggable="false">';
        }
        area.appendChild(el);
        pickups.push({ el: el, x: x, bottom: bottom, type: type, age: 0 });
    }

    function updatePickups(dt) {
        if (!pickups.length) return;
        const pr = getRect(dino, DINO_PAD / 2);
        for (let i = pickups.length - 1; i >= 0; i--) {
            const p = pickups[i];
            p.x -= speed * dt; p.age += dt;
            p.el.style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,0,0)';
            if (p.x < -250) { p.el.remove(); pickups.splice(i, 1); continue; }
            if (overlap(pr, p.el.getBoundingClientRect())) {           // collision dengan player
                if (p.type === 'heart' && hearts >= MAX_HEARTS) continue;   // HP penuh: hati dibiarkan lewat
                collect(p);
                p.el.remove(); pickups.splice(i, 1);
            }
        }
    }

    function collect(p) {
        if (p.type === 'heart') {                                    // +1 HP langsung
            gainHeart();
            const hr = p.el.getBoundingClientRect();
            puff(hr.left + hr.width / 2, hr.top + hr.height / 2, 'spark_red', 130, 0.7);
            floatText(hr.left + hr.width / 2, hr.top, '+1 HP', '#ff5a7a');
            play(a_pick);
            return;
        }
        const d = DEFS[p.type];
        const added = Inventory.add(p.type, 1);
        refreshCounts(); renderHUD(); bump(p.type);
        const r = p.el.getBoundingClientRect();
        puff(r.left + r.width / 2, r.top + r.height / 2, d.fx, 130, 0.7);
        floatText(r.left + r.width / 2, r.top, added ? '+1 ' + nm(p.type) : I18n.t('pt.full', { name: nm(p.type) }), d.color);
        play(a_pick);
    }

    ///////////////// ZOLTRAK /////////////////
    function muzzle() {
        const r = dino.getBoundingClientRect();
        return { x: r.left + r.width * 0.8, y: r.top + r.height * 0.45 };
    }

    function useBlue() {
        if (typeof Parry !== 'undefined' && Parry.active) { deny('blue', I18n.t('pt.parryLock')); return false; }   // sedang parry: Zoltrak dikunci
        refreshCounts();
        if (cooldown > 0) { deny('blue'); return false; }            // cooldown: tidak mengurangi potion
        if (counts.blue <= 0) { deny('blue', I18n.t('pt.out', { name: nm('blue') })); return false; }
        if (bolt) { deny('blue'); return false; }
        if (!Inventory.use('blue')) { deny('blue'); return false; }  // potion berkurang hanya jika tembakan benar-benar dimulai
        cooldown = ZOLTRAK_CD;
        refreshCounts(); renderHUD(); bump('blue');
        const fromAir = dinoY > 6;                                   // sudah melompat saat menekan Zoltrak?
        bolt = { phase: 'charge', t: 0, age: 0, fromAir: fromAir, ox: 0, oy: 0, dx: 1, dy: 0, ang: 0, head: 0, tail: 0, hit: false, tx: 0, ty: 0, done: new Set() };
        const bossUp = (typeof Boss !== 'undefined') && Boss.getHitbox();
        if (bossUp && !fromAir) say(I18n.t('pt.jumpFirst'), '#bfe0ff');
        if (typeof Battle !== 'undefined') Battle.faceRight(0.65);   // BATTLE MODE: menembak selalu menghadap kanan
        play(a_charge);
        return true;
    }

    // Titik tembak & arah dikunci saat charge selesai
    function releaseBolt() {
        const m = muzzle();
        bolt.ox = m.x; bolt.oy = m.y;
        let ang = 0;
        const hb = (typeof Boss !== 'undefined') ? Boss.getHitbox() : null;
        if (hb && bolt.fromAir) {                                     // di udara + naga ada: bidik tubuh naga
            const tx = hb.left + (hb.right - hb.left) * 0.4, ty = hb.top + (hb.bottom - hb.top) * 0.5;
            ang = Math.atan2(ty - m.y, Math.max(40, tx - m.x));
            ang = Math.max(-MAX_AIM, Math.min(MAX_AIM, ang));
        }
        const bhb = (typeof Beast !== 'undefined') ? Beast.getHitbox() : null;      // Nameless Beast: bidik jika sinar lurus meleset
        if (bhb && !(hb && bolt.fromAir) && (m.y < bhb.top + 8 || m.y > bhb.bottom - 8)) {
            const tx = bhb.left + (bhb.right - bhb.left) * 0.4, ty = bhb.top + (bhb.bottom - bhb.top) * 0.5;
            ang = Math.max(-MAX_AIM, Math.min(MAX_AIM, Math.atan2(ty - m.y, Math.max(40, tx - m.x))));
        }
        bolt.ang = ang; bolt.dx = Math.cos(ang); bolt.dy = Math.sin(ang);
        bolt.phase = 'beam'; bolt.t = 0; bolt.age = 0; bolt.head = 0; bolt.tail = 0;
        play(a_fire);
        sparkBurst(m.x, m.y, 10, 90, 260, '#bfe9ff', false);
    }

    // Jarak sepanjang sinar sampai masuk ke kotak (diperbesar setengah tebal laser). null jika tidak kena.
    function rayHit(bolt_, L, T, R, B) {
        const m = BEAM_HALF;
        L -= m; T -= m; R += m; B += m;
        let tmin = -Infinity, tmax = Infinity;
        if (Math.abs(bolt_.dx) < 1e-6) { if (bolt_.ox < L || bolt_.ox > R) return null; }
        else { const t1 = (L - bolt_.ox) / bolt_.dx, t2 = (R - bolt_.ox) / bolt_.dx; tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2)); }
        if (Math.abs(bolt_.dy) < 1e-6) { if (bolt_.oy < T || bolt_.oy > B) return null; }
        else { const t1 = (T - bolt_.oy) / bolt_.dy, t2 = (B - bolt_.oy) / bolt_.dy; tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2)); }
        if (tmax < Math.max(tmin, 0)) return null;
        return Math.max(tmin, 0);
    }

    // Semua obstacle di jalur laser sejauh 'reach' yang belum kena (laser MENEMBUS obstacle).
    // Hanya obstacle yang sudah masuk layar. Diurutkan dari yang terdekat.
    function findObstacleHits(reach) {
        const list = [];
        for (const o of obstacles) {
            if (bolt.done.has(o)) continue;
            const r = o.el.getBoundingClientRect();
            if (r.left > VW) continue;                 // masih di luar layar
            const pad = (o.kind === 'bird') ? 12 : 4;
            const s = rayHit(bolt, r.left + pad, r.top + pad, r.right - pad, r.bottom - pad);
            if (s !== null && s <= reach) list.push({ s: s, kind: 'obstacle', o: o });
        }
        list.sort(function (x, y) { return x.s - y.s; });
        return list;
    }

    // Boss / Nameless Beast: laser BERHENTI di sini. Mengembalikan { s, kind } terdekat atau null.
    function findBlocker(reach) {
        let best = null;
        const hb = (typeof Boss !== 'undefined') ? Boss.getHitbox() : null;
        if (hb) {
            const s = rayHit(bolt, hb.left, hb.top, hb.right, hb.bottom);
            if (s !== null && s <= reach) best = { s: s, kind: 'boss' };
        }
        const bb = (typeof Beast !== 'undefined') ? Beast.getHitbox() : null;
        if (bb) {
            const s = rayHit(bolt, bb.left, bb.top, bb.right, bb.bottom);
            if (s !== null && s <= reach && (!best || s < best.s)) best = { s: s, kind: 'beast' };
        }
        return best;
    }

    function updateBolt(dt) {
        if (!bolt) return;
        bolt.age += dt; bolt.t += dt;
        if (bolt.phase === 'charge') {
            const m = muzzle();
            if (Math.random() < dt * 60) {                            // partikel tertarik ke ujung tongkat
                const a = rand(0, Math.PI * 2), d = rand(50, 95);
                particles.push({ x: m.x + Math.cos(a) * d, y: m.y + Math.sin(a) * d, tx: m.x, ty: m.y, conv: true, life: 0.22, max: 0.22, size: randInt(3, 5), c: '#cfeaff' });
            }
            if (bolt.t >= CHARGE_TIME) releaseBolt();
            return;
        }
        if (bolt.phase === 'beam') {
            const reach = Math.hypot(VW, VH) + 200;
            bolt.head = Math.min(reach, bolt.head + BEAM_SPEED * dt);
            if (Math.random() < dt * 70) {                            // percikan di sepanjang laser
                const s = rand(0, bolt.head);
                particles.push({ x: bolt.ox + bolt.dx * s, y: bolt.oy + bolt.dy * s + rand(-14, 14), vx: rand(-30, 30), vy: rand(-40, 20), life: 0.35, max: 0.35, size: randInt(2, 4), c: '#e8f6ff' });
            }
            const blk = findBlocker(bolt.head);
            const limit = blk ? blk.s : bolt.head;                    // obstacle di belakang boss/beast tidak kena
            findObstacleHits(limit).forEach(function (tg) {           // tembus: SEMUA obstacle di jalur ikut hancur
                bolt.done.add(tg.o);
                hitTarget(tg);
            });
            if (blk) { bolt.head = blk.s; hitTarget(blk); bolt.phase = 'fade'; bolt.t = 0; }
            else if (bolt.head >= reach) { bolt.phase = 'fade'; bolt.t = 0; }
            return;
        }
        if (bolt.phase === 'fade') {
            bolt.tail = Math.min(bolt.head, bolt.tail + BEAM_SPEED * 0.9 * dt);
            if (bolt.t >= 0.32) bolt = null;
        }
    }

    function hitTarget(tg) {
        const px = bolt.ox + bolt.dx * tg.s, py = bolt.oy + bolt.dy * tg.s;
        bolt.hit = true;
        if (tg.kind === 'obstacle') {
            addBurst(px, py, 0.62);
            sparkBurst(px, py, 18, 120, 420, '#dff4ff', true);
            destroyObstacle(tg.o);
            play(a_hit);
        } else if (tg.kind === 'beast') {                             // Nameless Beast: 1 tembakan langsung kalah
            addBurst(px, py, 1.05);
            sparkBurst(px, py, 26, 140, 500, '#e6d8ff', true);
            play(a_hit);
            Beast.takeHit();
        } else {
            const valid = bolt.fromAir && Boss.getHitbox();           // hanya hit valid jika sudah melompat
            addBurst(px, py, valid ? 1.05 : 0.5);
            sparkBurst(px, py, valid ? 26 : 8, 140, 500, '#dff4ff', true);
            play(a_hit);
            if (valid) Boss.takeHit();
            else say(I18n.t('pt.jumpFirst'), '#bfe0ff');
        }
    }

    function destroyObstacle(o) {
        const i = obstacles.indexOf(o);
        if (i < 0) return;
        obstacles.splice(i, 1);                                       // langsung tidak bisa menabrak lagi
        if (o.kind === 'bird' && killBird(o)) {                       // burung: animasi 'death' sendiri, hitbox sudah dicabut di atas
            try { const sfxb = audio_bird; sfxb.currentTime = 0; sfxb.play(); } catch (e) {}
            return;
        }
        const r = o.el.getBoundingClientRect();
        try { show_explode(o); } catch (e) {}                         // animasi pecah bawaan: tong pecah + debu / burung hancur
        shards(r, o.kind);
        o.el.style.transition = 'filter .09s';
        o.el.style.filter = 'brightness(3.2) saturate(.2)';          // kilatan sihir sesaat
        setTimeout(function () { o.el.remove(); }, 95);               // dihapus setelah animasi pecah mulai menutupi
        const sfx = (o.kind === 'bird') ? audio_bird : audio_wood;
        try { sfx.currentTime = 0; sfx.play(); } catch (e) {}
    }

    // Serpihan kayu / bulu
    function shards(r, kind) {
        const n = kind === 'bird' ? 10 : 16;
        const cols = kind === 'bird' ? ['#4a4e69', '#9a8c98', '#6b6f8e', '#f4a261'] : ['#8a5a2b', '#b9803f', '#5e3a1a', '#d9a05a'];
        for (let i = 0; i < n; i++) {
            particles.push({
                x: r.left + rand(0.2, 0.8) * r.width, y: r.top + rand(0.2, 0.8) * r.height,
                vx: rand(-120, 380), vy: rand(-380, -60), g: 1500, life: rand(0.5, 0.9), max: 0.9,
                size: randInt(4, 8), c: cols[randInt(0, cols.length - 1)], solid: true
            });
        }
    }

    function sparkBurst(x, y, n, vmin, vmax, color, gravity) {
        for (let i = 0; i < n; i++) {
            const a = rand(0, Math.PI * 2), v = rand(vmin, vmax);
            const life = rand(0.35, 0.85);
            particles.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: gravity ? 380 : 0, drag: 2.2, life: life, max: life, size: randInt(2, 5), c: Math.random() < 0.5 ? color : '#7fc4ff' });
        }
    }
    function addBurst(x, y, sc) { bursts.push({ x: x, y: y, t: 0, dur: 0.55, sc: sc }); }

    ///////////////// GAMBAR (CANVAS) /////////////////
    function buildCanvas() {
        canvas = document.createElement('canvas');
        canvas.id = 'zoltrak-fx';
        board.appendChild(canvas);
        ctx = canvas.getContext('2d');
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        imgBeam = new Image(); imgBeam.src = ZIMG + 'beam.webp';
        imgBurst = new Image(); imgBurst.src = ZIMG + 'burst.webp';
        imgCharge = new Image(); imgCharge.src = ZIMG + 'charge.webp';
    }
    function resizeCanvas() {
        if (!canvas) return;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        cw = board.clientWidth || window.innerWidth;
        chh = board.clientHeight || window.innerHeight;
        canvas.width = Math.round(cw * dpr); canvas.height = Math.round(chh * dpr);
        canvas.style.width = cw + 'px'; canvas.style.height = chh + 'px';
    }

    function drawBeam(ox, oy, ang, tail, head, fi, thick, alpha) {
        const L = head - tail;
        if (L <= 2) return;
        const sc = BEAM_SCALE;
        const endX = BEAM.end[fi], fx = fi * BEAM.w;
        const cap = BEAM.cap, tip = BEAM.tipW, bodyW = Math.max(10, endX - cap - tip);
        const hh = BEAM.h * sc * thick, y0 = -BEAM.cy * sc * thick;
        ctx.save();
        ctx.translate(ox, oy); ctx.rotate(ang); ctx.translate(tail, 0);
        ctx.globalAlpha = alpha;
        const natural = (cap + bodyW + tip) * sc;
        if (L >= (cap + tip) * sc) {
            const capW = cap * sc, tipWd = tip * sc;
            ctx.drawImage(imgBeam, fx, 0, cap, BEAM.h, 0, y0, capW, hh);
            ctx.drawImage(imgBeam, fx + cap, 0, bodyW, BEAM.h, capW - 1, y0, L - capW - tipWd + 2, hh);
            ctx.drawImage(imgBeam, fx + endX - tip, 0, tip, BEAM.h, L - tipWd, y0, tipWd, hh);
        } else {
            ctx.drawImage(imgBeam, fx, 0, endX, BEAM.h, 0, y0, L, hh);      // laser baru muncul: seluruh sprite dipadatkan
        }
        // lapisan cahaya tambahan
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * 0.45;
        ctx.drawImage(imgBeam, fx + cap, 0, bodyW, BEAM.h, cap * sc * 0.5, y0 * 0.7, Math.max(2, L - cap * sc * 0.5 - tip * sc * 0.5), hh * 0.7);
        ctx.restore();
    }

    function drawFx(dt) {
        if (!ctx) return;
        const active = bolt || particles.length || bursts.length;
        if (!active && !drawFx.dirty) return;
        drawFx.dirty = !!active;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, chh);
        if (!active) return;
        const cr = canvas.getBoundingClientRect();
        const ox0 = cr.left, oy0 = cr.top;                            // client -> canvas
        ctx.imageSmoothingEnabled = true;

        // ---- charge ----
        if (bolt && bolt.phase === 'charge' && imgCharge.complete) {
            const m = muzzle();
            const p = Math.min(1, bolt.t / CHARGE_TIME);
            const fi = Math.min(CHARGE.n - 1, Math.floor(p * CHARGE.n));
            const sc = 0.45 + p * 0.55;
            const w = CHARGE.w * sc * 0.8, h = CHARGE.h * sc * 0.8;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.5 + 0.5 * p;
            ctx.drawImage(imgCharge, fi * CHARGE.w, 0, CHARGE.w, CHARGE.h, m.x - ox0 - w / 2, m.y - oy0 - h / 2, w, h);
            // halo
            const g = ctx.createRadialGradient(m.x - ox0, m.y - oy0, 2, m.x - ox0, m.y - oy0, 46 * sc);
            g.addColorStop(0, 'rgba(220,240,255,.85)'); g.addColorStop(1, 'rgba(90,170,255,0)');
            ctx.fillStyle = g; ctx.fillRect(m.x - ox0 - 60, m.y - oy0 - 60, 120, 120);
            ctx.restore();
        }

        // ---- laser ----
        if (bolt && (bolt.phase === 'beam' || bolt.phase === 'fade') && imgBeam.complete) {
            const total = bolt.phase === 'beam' ? bolt.t : 0.2 + bolt.t;      // animasi frame berjalan terus
            let fi = Math.min(BEAM.n - 1, Math.floor((bolt.age) * BEAM_FPS));
            let thick = 1, alpha = 1;
            if (bolt.phase === 'fade') { const q = Math.min(1, bolt.t / 0.32); thick = 1 - q * 0.55; alpha = 1 - q * q; }
            drawBeam(bolt.ox - ox0, bolt.oy - oy0, bolt.ang, bolt.tail, bolt.head, fi, thick, alpha);
            void total;
        }

        // ---- ledakan sihir ----
        if (imgBurst.complete) {
            for (let i = bursts.length - 1; i >= 0; i--) {
                const b = bursts[i];
                b.t += dt;
                const p = b.t / b.dur;
                if (p >= 1) { bursts.splice(i, 1); continue; }
                const fi = Math.min(BURST.n - 1, Math.floor(p * BURST.n));
                const sc = b.sc * (1 + p * 0.15);
                ctx.save();
                ctx.globalAlpha = 1 - Math.max(0, p - 0.7) / 0.3;
                ctx.drawImage(imgBurst, fi * BURST.w, 0, BURST.w, BURST.h, b.x - ox0 - BURST.w * sc / 2, b.y - oy0 - BURST.h * sc / 2, BURST.w * sc, BURST.h * sc);
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha *= 0.5 * (1 - p);
                ctx.drawImage(imgBurst, fi * BURST.w, 0, BURST.w, BURST.h, b.x - ox0 - BURST.w * sc / 2, b.y - oy0 - BURST.h * sc / 2, BURST.w * sc, BURST.h * sc);
                ctx.restore();
            }
        }

        // ---- partikel (hilang bertahap) ----
        for (let i = particles.length - 1; i >= 0; i--) {
            const q = particles[i];
            q.life -= dt;
            if (q.life <= 0) { particles.splice(i, 1); continue; }
            if (q.conv) {                                              // tertarik ke titik tembak
                const k = 1 - q.life / q.max;
                q.x += (q.tx - q.x) * Math.min(1, k * 0.35 + dt * 8);
                q.y += (q.ty - q.y) * Math.min(1, k * 0.35 + dt * 8);
            } else {
                if (q.drag) { const f = Math.max(0, 1 - q.drag * dt); q.vx *= f; q.vy *= f; }
                q.vy += (q.g || 0) * dt;
                q.x += q.vx * dt; q.y += q.vy * dt;
            }
            const a = Math.min(1, q.life / (q.max * 0.6));
            ctx.globalAlpha = a;
            ctx.fillStyle = q.c;
            if (!q.solid) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillRect(Math.round(q.x - ox0), Math.round(q.y - oy0), q.size, q.size); ctx.restore(); }
            else ctx.fillRect(Math.round(q.x - ox0), Math.round(q.y - oy0), q.size, q.size);
        }
        ctx.globalAlpha = 1;
    }

    ///////////////// UPDATE (dipanggil dari loop() di script.js) /////////////////
    function update(dt) {
        if (!inited) return;
        if (cooldown > 0) { cooldown -= dt; if (cooldown < 0) cooldown = 0; }
        updateImmunity(dt);
        updatePickups(dt);
        updateBolt(dt);
        drawFx(dt);
        updateHUD();
    }

    ///////////////// KEYBOARD /////////////////
    function onKey(e) {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        const t = e.target;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;   // jangan ganggu pengetikan
        for (const k of TYPES) {
            if (e.code === Keys.get(k)) {
                if (!canAct()) return;
                e.preventDefault();
                useType(k);
                return;
            }
        }
    }

    ///////////////// INIT (dipanggil startGame) /////////////////
    function init() {
        if (inited) return;
        inited = true;
        refreshCounts();
        buildHUD();
        buildCanvas();
        window.addEventListener('keydown', onKey);
        // keadaan game saat tab disembunyikan sudah ditangani pause di script.js
    }

    return {
        init: init, update: update, onSpawn: onSpawn,
        audios: audios, setMuted: setMuted, setVolume: setVolume, destroyObstacle: destroyObstacle,
        isImmune: function () { return immuneT > 0; },
        isBusyCharging: function () { return !!bolt; },
        debug: { pickups: pickups, counts: function () { return counts; } },
        get cooldown() { return cooldown; }
    };
})();