///////////////////////////////////////////////
///////////// SFX UI (TOMBOL & MENU) //////////
///////////////////////////////////////////////
// Dimuat PALING AWAL setelah keys.js. Memberi suara pada SEMUA tombol (lobby, shop, pengaturan, pause,
// game over, dll.) lewat 1 listener di document, jadi tombol baru otomatis ikut bersuara.
//
//   Sfx.play('click' | 'back' | 'hover' | 'buy' | 'error' | 'reward' | 'parry_start' | 'parry_block')
//   Atribut data-sfx="buy" / "back" / "none" pada elemen mengganti suara klik bawaannya.
//
// Volume mengikuti slider "Volume SFX" dan tombol Suara (mute) di Pengaturan (dibaca langsung dari localStorage).

const Sfx = (function () {
    const FILES = {
        click: 'audio/ui_click.wav', back: 'audio/ui_back.wav', hover: 'audio/ui_hover.wav',
        buy: 'audio/ui_buy.wav', error: 'audio/ui_error.wav', reward: 'audio/reward.wav',
        parry_start: 'audio/parry_start.wav', parry_block: 'audio/parry_block.wav'
    };
    const GAIN = { hover: 0.35, click: 0.9, back: 0.9, buy: 1, error: 0.9, reward: 1, parry_start: 0.8, parry_block: 1 };
    const cache = {};

    function muted() { try { return localStorage.getItem('dinoRunnerMute') === '1'; } catch (e) { return false; } }
    function level() {
        try {
            const v = localStorage.getItem('dinoRunnerSfxVol');
            if (v !== null && !isNaN(+v)) return Math.min(100, Math.max(0, +v)) / 100;
        } catch (e) {}
        return 0.8;
    }

    function preload() {
        Object.keys(FILES).forEach(function (k) {
            const a = new Audio(FILES[k]);
            a.preload = 'auto';
            cache[k] = a;
        });
    }

    function play(name) {
        if (muted() || !FILES[name]) return;
        const v = level() * (GAIN[name] || 1);
        if (v <= 0) return;
        try {
            const base = cache[name] || (cache[name] = new Audio(FILES[name]));
            const a = base.cloneNode(true);             // klon: suara bisa tumpang tindih saat diklik cepat
            a.volume = Math.min(1, v);
            const p = a.play();
            if (p && p.catch) p.catch(function () {});
        } catch (e) {}
    }

    const SELECTOR = 'button, .px-btn, .lb-hit, .lb-char, a[href]';
    function target(e) {
        const el = e.target && e.target.closest ? e.target.closest(SELECTOR) : null;
        return el && !el.disabled ? el : null;
    }
    function kind(el) {
        const forced = el.closest('[data-sfx]');
        if (forced) return forced.getAttribute('data-sfx');
        if (el.classList.contains('ghost') || /close|back|quit|continue/.test(el.id || '')) return 'back';
        return 'click';
    }

    document.addEventListener('click', function (e) {
        const el = target(e);
        if (!el) return;
        const k = kind(el);
        if (k !== 'none') play(k);
    }, true);

    let lastHover = null, lastHoverT = 0;
    document.addEventListener('pointerover', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        const el = target(e);
        if (!el || el === lastHover) return;
        lastHover = el;
        const now = performance.now();
        if (now - lastHoverT < 60) return;
        lastHoverT = now;
        play('hover');
    }, true);
    document.addEventListener('pointerout', function (e) { if (!e.relatedTarget || !lastHover || !lastHover.contains(e.relatedTarget)) lastHover = null; }, true);

    preload();
    return { play: play };
})();
