///////////////////////////////////////////////
/////////////// INVENTORY: POTION /////////////
///////////////////////////////////////////////
// Dimuat PALING AWAL (sebelum lobby.js). Menyimpan jumlah potion di localStorage
// supaya tetap ada setelah Retry / Quit / tutup browser. Dipakai oleh:
//   - lobby.js  : Shop (beli Blue Potion)
//   - potion.js : HUD, pemakaian potion, pickup drop
//
// Jumlah selalu dibaca ulang dari localStorage, jadi tidak pernah "basi".

const Inventory = (function () {
    const KEY = 'dinoRunnerPotions';
    const MAX_STACK = 99;                       // batas tumpukan tiap jenis potion
    const TYPES = ['red', 'blue', 'purple'];
    const BLUE_PRICE = 30;                      // harga 1 Blue Potion di Shop (koin)

    function read() {
        const out = { red: 0, blue: 0, purple: 0 };
        try {
            const o = JSON.parse(localStorage.getItem(KEY));
            if (o) TYPES.forEach(function (t) {
                const n = Math.floor(Number(o[t]));
                out[t] = (n > 0) ? Math.min(MAX_STACK, n) : 0;
            });
        } catch (e) {}
        return out;
    }
    function write(o) {
        try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
    }

    function get(type) { return read()[type] || 0; }

    // Tambah n potion. Mengembalikan jumlah yang benar-benar bertambah (tertahan oleh MAX_STACK)
    function add(type, n) {
        if (TYPES.indexOf(type) < 0) return 0;
        const o = read();
        const before = o[type];
        o[type] = Math.max(0, Math.min(MAX_STACK, before + Math.floor(n)));
        write(o);
        return o[type] - before;
    }

    // Pakai 1 potion. false jika stok kosong (jumlah tidak berubah)
    function use(type) {
        if (TYPES.indexOf(type) < 0) return false;
        const o = read();
        if (o[type] <= 0) return false;
        o[type]--;
        write(o);
        return true;
    }

    return { get: get, add: add, use: use, all: read, MAX_STACK: MAX_STACK, BLUE_PRICE: BLUE_PRICE, TYPES: TYPES };
})();
