///////////////////////////////////////////////
/////////////// KEYBIND (TOMBOL) //////////////
///////////////////////////////////////////////
// Dimuat setelah i18n.js, SEBELUM lobby.js. Menyimpan tombol untuk 4 aksi di localStorage:
//   red    : Red Potion (heal)          default R
//   blue   : Blue Potion (Zoltrak)      default T
//   purple : Purple Potion (kebal)      default Y
//   parry  : Parry (tahan = terus parry) default E
// Dipakai oleh: lobby.js (menu Pengaturan > Tombol), potion.js, parry.js, battle.js, help.
//
//   Keys.get('blue')            -> 'KeyT'  (kode tombol, event.code)
//   Keys.label('KeyT')          -> 'T'     (teks yang ditampilkan)
//   Keys.set('blue', 'KeyG')    -> { ok:true, swapped:'red' | null }  atau { ok:false, reason:'reserved' }
//   Keys.reset()                -> kembali ke bawaan
//   Keys.onChange(fn)           -> dipanggil tiap tombol berubah

const Keys = (function () {
    const KEY = 'dinoRunnerKeys';
    const ACTIONS = ['red', 'blue', 'purple', 'parry'];
    const DEFAULTS = { red: 'KeyR', blue: 'KeyT', purple: 'KeyY', parry: 'KeyE' };
    // Tombol ini sudah dipakai game (lompat, gerak, pause, layar penuh) sehingga tidak boleh dipakai ulang
    const RESERVED = ['Escape', 'Space', 'Enter', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
                      'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF'];
    const BLOCKED = ['ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'OSLeft', 'OSRight', 'ContextMenu', 'CapsLock'];

    const listeners = [];
    let map = load();

    function valid(code) { return typeof code === 'string' && code.length > 0 && code.length < 24; }

    function load() {
        const m = Object.assign({}, DEFAULTS);
        try {
            const o = JSON.parse(localStorage.getItem(KEY));
            if (o) ACTIONS.forEach(function (a) {
                if (valid(o[a]) && RESERVED.indexOf(o[a]) < 0 && BLOCKED.indexOf(o[a]) < 0) m[a] = o[a];
            });
        } catch (e) {}
        // pastikan tidak ada dua aksi yang memakai tombol sama
        const seen = {};
        ACTIONS.forEach(function (a) { if (seen[m[a]]) m[a] = DEFAULTS[a]; seen[m[a]] = 1; });
        return m;
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(map)); } catch (e) {} }
    function emit() { listeners.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } }); }

    function get(action) { return map[action] || DEFAULTS[action]; }

    function label(code) {
        if (!code) return '?';
        if (/^Key[A-Z]$/.test(code)) return code.slice(3);
        if (/^Digit[0-9]$/.test(code)) return code.slice(5);
        if (/^Numpad[0-9]$/.test(code)) return 'Num' + code.slice(6);
        const names = {
            ShiftLeft: 'Shift', ShiftRight: 'Shift', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']',
            Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backspace: 'Bksp',
            NumpadAdd: 'Num+', NumpadSubtract: 'Num-', NumpadMultiply: 'Num*', NumpadDivide: 'Num/', NumpadDecimal: 'Num.', NumpadEnter: 'NumEnter',
            Insert: 'Ins', Delete: 'Del', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn'
        };
        return names[code] || code;
    }

    function check(code) {
        if (!valid(code)) return 'invalid';
        if (RESERVED.indexOf(code) >= 0 || BLOCKED.indexOf(code) >= 0) return 'reserved';
        return null;
    }

    function set(action, code) {
        if (ACTIONS.indexOf(action) < 0) return { ok: false, reason: 'invalid' };
        const bad = check(code);
        if (bad) return { ok: false, reason: bad };
        let swapped = null;
        ACTIONS.forEach(function (a) {
            if (a !== action && map[a] === code) { swapped = a; map[a] = map[action]; }   // tombol sudah dipakai aksi lain: tukar
        });
        map[action] = code;
        save(); emit();
        return { ok: true, swapped: swapped };
    }

    function reset() { map = Object.assign({}, DEFAULTS); save(); emit(); }
    function onChange(fn) { listeners.push(fn); }
    function matches(e, action) { return e.code === get(action); }
    function all() { return Object.assign({}, map); }

    return { get: get, set: set, reset: reset, label: label, onChange: onChange, matches: matches, all: all, ACTIONS: ACTIONS, DEFAULTS: DEFAULTS };
})();
