///////////////////////////////////////////////
/////////////////// PARRY /////////////////////
///////////////////////////////////////////////
// Dimuat SETELAH potion.js dan SEBELUM boss.js (lihat index.html). Memakai variabel global script.js:
// dino, area, board, obstacles, gameStarted, isMoving, paused, playerDead, stunTimer, dll.
//
// Ability TANPA cooldown. Tombolnya diatur di Pengaturan > Tombol (bawaan: E).
//   - TAHAN tombol parry  -> parry terus menerus (perisai emas muncul di karakter)
//   - LEPAS tombol        -> parry berhenti
//   - Saat parry aktif, Zoltrak TIDAK bisa dipakai (potion.js memeriksa Parry.active)
//   - Saat parry aktif, karakter bergerak lebih lambat saat battle (battle.js memakai Parry.MOVE_MUL)
//
// Yang ditangkis perisai (tanpa damage):
//   - tong & burung    : hancur menabrak perisai
//   - bola api naga    : ditangkis. PERFECT PARRY (tepat dalam PERFECT_WINDOW detik setelah tombol baru ditekan)
//                        memantulkan bola api kembali ke naga = 1 damage ke naga
//   - Roar Shockwave   : tidak ada stun & tidak ada damage

const Parry = (function () {
    const PERFECT_WINDOW = 0.3;        // detik sejak parry mulai: tangkisan di rentang ini = PERFECT PARRY
    const MOVE_MUL = 0.6;              // pengali kecepatan gerak saat battle selama parry aktif
    const ZONE_FRONT = 34, ZONE_TOP = 14;     // perisai lebih besar dari hitbox karakter (px)

    let inited = false, held = false, active = false, activeT = 0;
    let shield = null, slot = null, keyEl = null;
    let msgT = 0;

    // Parry HANYA ada saat melawan Nameless Beast (minibos) atau Naga (boss). Saat lari biasa tidak ada parry.
    function inBattle() {
        return typeof Battle !== 'undefined' && (Battle.mode === 'BOSS_BATTLE' || Battle.mode === 'MINIBOSS_BATTLE');
    }
    function canAct() {
        return inited && gameStarted && isMoving && !paused && !playerDead && stunTimer <= 0 && inBattle();
    }

    ///////////////// STATUS & AREA PERISAI /////////////////
    function zone() {
        const r = dino.getBoundingClientRect();
        return { left: r.left + 4, right: r.right + ZONE_FRONT, top: r.top - ZONE_TOP, bottom: r.bottom };
    }
    function hitsRect(rc) {
        const z = zone();
        return z.left < rc.right && z.right > rc.left && z.top < rc.bottom && z.bottom > rc.top;
    }
    function hitsCircle(cx, cy, r) {
        const z = zone();
        const nx = Math.max(z.left, Math.min(cx, z.right)), ny = Math.max(z.top, Math.min(cy, z.bottom));
        const dx = cx - nx, dy = cy - ny;
        return dx * dx + dy * dy <= r * r;
    }
    function isPerfect() { return active && activeT <= PERFECT_WINDOW; }

    ///////////////// EFEK /////////////////
    function spark(x, y, perfect) {
        const e = document.createElement('div');
        e.className = 'pr-spark' + (perfect ? ' perfect' : '');
        e.style.left = x + 'px'; e.style.top = y + 'px';
        e.innerHTML = '<i></i><b></b>';
        area.appendChild(e);
        e.addEventListener('animationend', function () { e.remove(); });
        setTimeout(function () { if (e.parentNode) e.remove(); }, 900);
    }
    function say(x, y, text, color) {
        const br = board.getBoundingClientRect();
        const el = document.createElement('div');
        el.className = 'pt-float';
        el.textContent = text;
        el.style.cssText = 'left:' + x + 'px;top:' + y + 'px;color:' + color + ';';
        area.appendChild(el);
        el.addEventListener('animationend', function () { el.remove(); });
        void br;
    }

    // Dipanggil setiap ada yang berhasil ditangkis. (x, y) = titik benturan di koordinat layar.
    function feedback(x, y, perfect, text) {
        spark(x, y, perfect);
        if (typeof Sfx !== 'undefined') Sfx.play('parry_block');
        if (msgT <= 0 || perfect) {
            msgT = 0.35;
            const r = dino.getBoundingClientRect();
            say(r.left + r.width * 0.5, r.top - 4, text || (perfect ? I18n.t('parry.perfect') : I18n.t('parry.block')), perfect ? '#fff3a6' : '#ffe27a');
        }
        if (shield) { shield.classList.remove('hit'); void shield.offsetWidth; shield.classList.add('hit'); }
    }

    // Tong / burung menabrak perisai: hancur tanpa damage
    function blockObstacle(o) {
        const r = o.el.getBoundingClientRect(), z = zone();
        feedback(Math.min(z.right - 10, r.left + r.width * 0.2), r.top + r.height * 0.5, isPerfect());
        if (typeof Potions !== 'undefined' && Potions.destroyObstacle) Potions.destroyObstacle(o);
        else { const i = obstacles.indexOf(o); if (i >= 0) obstacles.splice(i, 1); o.el.remove(); }
    }

    ///////////////// AKTIF / TIDAK /////////////////
    function buildShield() {
        shield = document.createElement('div');
        shield.id = 'parry-shield';
        shield.innerHTML = '<i class="pr-glow"></i><i class="pr-ring"></i><i class="pr-ring pr-r2"></i><i class="pr-arc"></i>';
        dino.appendChild(shield);
    }
    function setActive(on) {
        if (on === active) return;
        active = on;
        if (!shield) buildShield();
        shield.classList.toggle('on', on);
        if (slot) slot.el.classList.toggle('active', on);
        if (on) { activeT = 0; if (typeof Sfx !== 'undefined') Sfx.play('parry_start'); }
    }

    function press() { held = true; }
    function release() { held = false; }
    function clear() { held = false; setActive(false); }

    function update(dt) {
        if (!inited) return;
        if (msgT > 0) msgT -= dt;
        if (slot) slot.el.style.display = inBattle() ? '' : 'none';     // ikon parry hanya tampil saat battle
        const want = held && canAct();
        setActive(want);
        if (active) activeT += dt;
        if (shield) shield.classList.toggle('perfect', active && activeT <= PERFECT_WINDOW);
    }

    ///////////////// HUD: slot parry di bar potion /////////////////
    function labelText() { return Keys.label(Keys.get('parry')); }
    function renderSlot() {
        if (!slot) return;
        keyEl.textContent = labelText();
        slot.el.title = I18n.t('parry.name') + ' [' + labelText() + '] - ' + I18n.t('parry.tip');
        slot.el.setAttribute('aria-label', slot.el.title);
    }
    function buildSlot() {
        const bar = document.getElementById('potion-bar');
        if (!bar) return;
        const s = document.createElement('div');
        s.className = 'pt-slot pt-parry';
        s.setAttribute('role', 'button');
        s.innerHTML =
            '<svg class="pt-ico pr-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2 20 5v6.2c0 5-3.3 8.6-8 10.6-4.7-2-8-5.6-8-10.6V5z" fill="#ffe27a" stroke="#1b2a6b" stroke-width="1.8" stroke-linejoin="round"/>' +
            '<path d="M12 5.2 17.2 7v4.3c0 3.5-2.2 6-5.2 7.6-3-1.6-5.2-4.1-5.2-7.6V7z" fill="#fff8e2" stroke="#e0b04a" stroke-width="1"/></svg>' +
            '<span class="pt-key"></span><span class="pt-hold" data-i18n="parry.hold"></span>';
        keyEl = s.querySelector('.pt-key');
        // Tahan klik / sentuh pada ikon = parry (untuk layar sentuh). Tidak boleh dihitung sebagai lompatan.
        const stop = function (e) { e.stopPropagation(); };
        ['mousedown', 'touchstart'].forEach(function (ev) {
            s.addEventListener(ev, function (e) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); if (canAct()) press(); }, { passive: false });
        });
        ['mouseup', 'touchend', 'touchcancel', 'mouseleave'].forEach(function (ev) {
            s.addEventListener(ev, function (e) { stop(e); release(); }, { passive: true });
        });
        s.addEventListener('click', stop);
        bar.appendChild(s);
        slot = { el: s };
        I18n.apply(s);
        renderSlot();
    }

    ///////////////// KEYBOARD /////////////////
    function typing(e) {
        const t = e.target;
        return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    }
    function onKeyDown(e) {
        if (!inited || e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
        if (e.code !== Keys.get('parry')) return;
        e.preventDefault();
        if (canAct()) press();
    }
    function onKeyUp(e) { if (inited && e.code === Keys.get('parry')) release(); }

    function init() {
        if (inited) return;
        inited = true;
        buildShield();
        buildSlot();
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        window.addEventListener('blur', clear);
        document.addEventListener('visibilitychange', function () { if (document.hidden) clear(); });
        Keys.onChange(renderSlot);
        I18n.onChange(renderSlot);
    }

    return {
        init: init, update: update, clear: clear,
        zone: zone, hitsRect: hitsRect, hitsCircle: hitsCircle, isPerfect: isPerfect,
        feedback: feedback, blockObstacle: blockObstacle,
        MOVE_MUL: MOVE_MUL, PERFECT_WINDOW: PERFECT_WINDOW,
        get active() { return active; },
        get held() { return held; }
    };
})();
