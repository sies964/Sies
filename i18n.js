///////////////////////////////////////////////
////////////////// BAHASA (i18n) //////////////////
///////////////////////////////////////////////
// Dimuat PALING AWAL (sebelum inventory.js dan lobby.js). Menyediakan 3 bahasa: English, Indonesia, 日本語.
//
//   I18n.t('kunci', { n: 5 })   -> teks sesuai bahasa aktif ({n} diganti nilai)
//   I18n.set('ja')              -> ganti bahasa; semua elemen ber-atribut data-i18n langsung ikut berubah
//   I18n.apply(elemen)          -> terapkan terjemahan ke elemen dan isinya
//   I18n.onChange(fn)           -> jalankan fn setiap bahasa berganti (untuk teks yang dibuat lewat JS)
//
// Atribut HTML yang didukung:
//   data-i18n="kunci"        -> mengisi textContent
//   data-i18n-html="kunci"   -> mengisi innerHTML (untuk teks tebal <b>)
//   data-i18n-aria="kunci"   -> mengisi aria-label
//   data-i18n-title="kunci"  -> mengisi title
//
// Tambah bahasa baru: tambahkan objek baru di DICT dan satu baris di LANGS.

const I18n = (function () {
    const KEY = 'dinoRunnerLang';
    const DEFAULT = 'id';
    const LANGS = [
        { code: 'en', label: 'English' },
        { code: 'id', label: 'Indonesia' },
        { code: 'ja', label: '日本語' }
    ];

    const DICT = {
        en: {
            'menu.play': 'Play', 'menu.settings': 'Settings', 'menu.shop': 'Shop', 'menu.help': 'Help',
            'menu.hint': 'Click anywhere to start the music', 'menu.fullscreen': 'Fullscreen (F)',
            'stat.best': 'Best score', 'stat.coins': 'Coins',
            'load.loading': 'LOADING', 'load.ready': 'READY!', 'load.tip': 'Tip:',
            'mode.title': 'Select Mode', 'mode.sub': 'How do you want to play?',
            'mode.run': 'Run Mode', 'mode.runDesc': 'Jump and double jump (1)',
            'mode.fly': 'Fly Mode', 'mode.flyDesc': 'Hold to rise, release to descend (2)', 'mode.back': 'Back',
            'help.title': 'How to Play', 'help.sub': 'Run as far as you can and collect coins',
            'help.close': 'Close',
            'shop.title': 'Shop', 'shop.wallet': 'Your coins', 'shop.own': 'Owned: {n}',
            'shop.buy': 'Buy x{n} ({p})', 'shop.dropOnly': 'Only from drops in the game',
            'shop.full': 'Blue Potion is full', 'shop.noCoins': 'Not enough coins', 'shop.got': 'Got {n} Blue Potion',
            'potion.red.name': 'Red Potion', 'potion.blue.name': 'Blue Potion', 'potion.purple.name': 'Purple Potion',
            'potion.red.tip': 'Restore 2 HP', 'potion.blue.tip': 'Fire Zoltrak', 'potion.purple.tip': 'Invincible for 3 seconds',
            'set.title': 'Settings', 'set.sub': 'Customize your game',
            'set.lang': 'Language', 'set.diff': 'Difficulty',
            'diff.easy': 'Easy', 'diff.medium': 'Medium', 'diff.hard': 'Hard',
            'diff.easy.desc': 'Relaxed: slower pace, fewer obstacles, less damage.',
            'diff.medium.desc': 'Balanced: the standard game settings.',
            'diff.hard.desc': 'Challenging: fast pace, tight obstacles, frequent birds, shorter invincibility.',
            'set.char': 'Character', 'set.charNote': 'The character can’t be changed while playing.',
            'char.n': 'Character {n}', 'char.soon': 'Coming soon',
            'set.sound': 'Sound', 'set.soundOn': 'Sound: On', 'set.soundOff': 'Sound: Off', 'set.soundHint': 'Tap to toggle',
            'set.music': 'Music volume', 'set.sfx': 'SFX volume', 'set.close': 'Close',
            'pause.title': 'Paused', 'pause.continue': 'Continue', 'pause.setting': 'Settings', 'pause.quit': 'Quit',
            'hud.score': 'Score', 'go.title': 'Game Over', 'go.score': 'Score', 'go.coins': 'Coins', 'go.retry': 'Retry',
            'go.record': 'New record!', 'go.menu': 'Main menu',
            'pt.jumpFirst': 'Jump first to attack the boss!', 'pt.out': '{name} is out', 'pt.hpFull': 'HP is already full',
            'beast.stun': 'STUNNED!', 'pt.stillImmune': 'Still invincible', 'pt.immune': 'INVINCIBLE!', 'pt.full': '{name} is full',
            'boss.name': 'DRAGON', 'beast.name': 'NAMELESS BEAST',
            "help.tab.ctl": "Controls",
            "help.tab.item": "Items",
            "help.tab.obs": "Obstacles",
            "help.tab.boss": "Bosses",
            "help.sub": "Run as far as you can, collect coins and beat the bosses",
            "help.jump": "<b>Space</b> / <b>&uarr;</b> / click: jump. Press again in mid-air for a double jump.",
            "help.fly": "Fly Mode: hold <b>Space</b> / <b>&uarr;</b> / click to rise, release to descend.",
            "help.down": "<b>&darr;</b> fall faster (Run Mode).",
            "help.battle": "Boss fights: <b>W</b> <b>A</b> <b>S</b> <b>D</b> or the <b>Arrow keys</b> to move up, left, down (crouch) and right.",
            "help.potkeys": "<b>{r}</b> Red Potion &middot; <b>{t}</b> Zoltrak (Blue Potion) &middot; <b>{y}</b> Purple Potion.",
            "help.parrykey": "In Miniboss and Boss fights, hold <b>{p}</b> to Parry. Release to stop. No cooldown, but you can’t fire Zoltrak while parrying. Not available while running.",
            "help.pause": "<b>Esc</b> pause the game.",
            "help.fs": "<b>F</b> fullscreen.",
            "help.rebind": "Change the potion and Parry keys in <b>Settings &rarr; Keys</b>.",
            "hp.coin.n": "Coin",
            "hp.coin.d": "Collect them while you run. Spend them in the Shop on Blue Potions and new characters. Beating the Nameless Beast and the Dragon pays out big rewards.",
            "hp.heart.n": "Heart",
            "hp.heart.d": "Rare drop. Restores 1 HP the moment you touch it. Every hit you take costs hearts.",
            "hp.red.n": "Red Potion ({r})",
            "hp.red.d": "Restores 2 HP. Drops from obstacles. It is not used if your HP is already full.",
            "hp.blue.n": "Blue Potion ({t})",
            "hp.blue.d": "Fires <b>Zoltrak</b>: a piercing laser that destroys every obstacle in its path. 1 potion = 1 shot, 1.5 s cooldown. Buy it in the Shop or pick up drops. Can’t be used while parrying.",
            "hp.purple.n": "Purple Potion ({y})",
            "hp.purple.d": "Invincible to all damage for 3 seconds. Very rare drop. Also protects you from the Beast’s stun.",
            "hp.parry.n": "Parry ({p}, hold) – boss fights only",
            "hp.parry.d": "An ability with <b>no cooldown</b>, available <b>only in Miniboss and Boss fights</b>. Hold the key to raise a golden shield that blocks fireballs and roars without taking damage. Press it right before a fireball arrives for a <b>PERFECT PARRY</b> that reflects it back at the Dragon (1 damage). You move slower and can’t use Zoltrak while parrying.",
            "hp.barrel1.n": "Single barrel",
            "hp.barrel1.d": "Jump over it. Touching it costs 1 HP.",
            "hp.barrel2.n": "Double barrels",
            "hp.barrel2.d": "Wider than a single barrel, so jump earlier. A double jump makes it easy.",
            "hp.barrel3.n": "Barrel stack",
            "hp.barrel3.d": "A tall pyramid. Use a double jump, or blast it away with Zoltrak.",
            "hp.bird.n": "Bird",
            "hp.bird.d": "Flies faster than the world and at head height. Time your jump or stay low; Zoltrak destroys it.",
            "hp.beast.n": "Nameless Beast (Miniboss)",
            "hp.beast.d": "Appears at random and freezes the world into an arena. Its <b>Roar Shockwave</b> destroys obstacles and stuns you for 0.5 s (and costs 1 HP). Dodge the ring, Parry it or drink a Purple Potion. Defeat it with 3 Zoltrak hits.",
            "hp.boss.n": "Dragon (Boss)",
            "hp.boss.d": "Arrives after 2 minutes of play. Its fireballs are <b>fast, accurate and follow where you are heading</b>, and it fires faster once it is hurt. Zoltrak only counts when you are <b>in the air</b>. 8 hits to bring it down. Parry its fireballs, ideally with perfect timing, to hit it back.",
            "hp.reward": "+{n} coins",
            "hp.dmg": "-{n} HP",
            "parry.name": "Parry",
            "parry.tip": "Hold to block (no cooldown)",
            "parry.hold": "HOLD",
            "parry.holdShort": "hold",
            "parry.block": "PARRY!",
            "parry.perfect": "PERFECT!",
            "parry.reflect": "REFLECTED!",
            "pt.parryLock": "Can’t use Zoltrak while parrying",
            "reward.beast": "NAMELESS BEAST DEFEATED!",
            "reward.boss": "DRAGON DEFEATED!",
            "reward.coins": "+{n} coins",
            "battle.hint": "<b>WASD</b> / <b>Arrows</b> move &middot; <b>S</b> / <b>&darr;</b> crouch &middot; <b>{t}</b> Zoltrak &middot; <b>{p}</b> Parry (hold)",
            "set.charHint": "Buy more characters in the Shop.",
            "set.keys": "Keys",
            "set.keysHint": "Click a key, then press the new keyboard key.",
            "set.keysReset": "Reset keys to default",
            "set.keysDone": "Keys reset to default.",
            "set.keyPress": "Press...",
            "set.keyWait": "Press a new key for {n} (Esc to cancel)",
            "set.keyReserved": "{k} is already used by the game. Pick another key.",
            "set.keySwapped": "{k} was used by {n}, so the two keys were swapped.",
            "set.keySet": "{n} is now {k}.",
            "shop.potions": "Potions",
            "shop.chars": "Characters",
            "shop.owned": "Owned",
            "shop.equipped": "In use",
            "shop.equip": "Equip",
            "shop.unlock": "Unlock",
            "shop.charDesc": "Skills: Zoltrak, Parry and potions. Same gameplay as Frieren.",
            "shop.charGot": "{name} unlocked!",
            "shop.charEquip": "{name} equipped",
            "potion.red.desc": "Restores 2 HP. Press {r}.",
            "potion.blue.desc": "Zoltrak energy. 1 potion = 1 shot. Press {t}. Can also be found in the game.",
            "potion.purple.desc": "Invincible to all damage for 3 seconds. Press {y}."
        },
        id: {
            'menu.play': 'Main', 'menu.settings': 'Setelan', 'menu.shop': 'Toko', 'menu.help': 'Bantuan',
            'menu.hint': 'Klik di mana saja untuk memulai musik', 'menu.fullscreen': 'Layar penuh (F)',
            'stat.best': 'Skor terbaik', 'stat.coins': 'Koin',
            'load.loading': 'MEMUAT', 'load.ready': 'SIAP!', 'load.tip': 'Tips:',
            'mode.title': 'Pilih Mode', 'mode.sub': 'Bagaimana kamu ingin bermain?',
            'mode.run': 'Mode Lari', 'mode.runDesc': 'Lompat dan double jump (1)',
            'mode.fly': 'Mode Terbang', 'mode.flyDesc': 'Tahan untuk naik, lepas untuk turun (2)', 'mode.back': 'Kembali',
            'help.title': 'Cara Bermain', 'help.sub': 'Lari sejauh mungkin dan kumpulkan koin',
            'help.close': 'Tutup',
            'shop.title': 'Toko', 'shop.wallet': 'Koin kamu', 'shop.own': 'Dimiliki: {n}',
            'shop.buy': 'Beli x{n} ({p})', 'shop.dropOnly': 'Hanya dari drop di game',
            'shop.full': 'Blue Potion sudah penuh', 'shop.noCoins': 'Koin tidak cukup', 'shop.got': 'Dapat {n} Blue Potion',
            'potion.red.name': 'Red Potion', 'potion.blue.name': 'Blue Potion', 'potion.purple.name': 'Purple Potion',
            'potion.red.tip': 'Pulihkan 2 HP', 'potion.blue.tip': 'Tembakkan Zoltrak', 'potion.purple.tip': 'Kebal 3 detik',
            'set.title': 'Pengaturan', 'set.sub': 'Atur permainanmu',
            'set.lang': 'Bahasa', 'set.diff': 'Tingkat kesulitan',
            'diff.easy': 'Mudah', 'diff.medium': 'Sedang', 'diff.hard': 'Sulit',
            'diff.easy.desc': 'Santai: laju lebih lambat, rintangan jarang, kerusakan lebih kecil.',
            'diff.medium.desc': 'Seimbang: pengaturan standar game.',
            'diff.hard.desc': 'Menantang: laju cepat, rintangan rapat, burung sering, jeda kebal lebih singkat.',
            'set.char': 'Karakter', 'set.charNote': 'Karakter tidak bisa diganti saat bermain.',
            'char.n': 'Karakter {n}', 'char.soon': 'Segera hadir',
            'set.sound': 'Suara', 'set.soundOn': 'Suara: Nyala', 'set.soundOff': 'Suara: Mati', 'set.soundHint': 'Ketuk untuk mengubah',
            'set.music': 'Volume musik', 'set.sfx': 'Volume SFX', 'set.close': 'Tutup',
            'pause.title': 'Dijeda', 'pause.continue': 'Lanjut', 'pause.setting': 'Setelan', 'pause.quit': 'Keluar',
            'hud.score': 'Skor', 'go.title': 'Game Over', 'go.score': 'Skor', 'go.coins': 'Koin', 'go.retry': 'Ulangi',
            'go.record': 'Rekor baru!', 'go.menu': 'Menu utama',
            'pt.jumpFirst': 'Lompat dulu untuk menyerang boss!', 'pt.out': '{name} habis', 'pt.hpFull': 'HP sudah penuh',
            'beast.stun': 'PINGSAN!', 'pt.stillImmune': 'Masih kebal', 'pt.immune': 'KEBAL!', 'pt.full': '{name} penuh',
            'boss.name': 'NAGA', 'beast.name': 'NAMELESS BEAST',
            "help.tab.ctl": "Kontrol",
            "help.tab.item": "Item",
            "help.tab.obs": "Rintangan",
            "help.tab.boss": "Boss",
            "help.sub": "Lari sejauh mungkin, kumpulkan koin, dan kalahkan boss",
            "help.jump": "<b>Space</b> / <b>&uarr;</b> / klik: lompat. Tekan lagi di udara untuk double jump.",
            "help.fly": "Mode Terbang: tahan <b>Space</b> / <b>&uarr;</b> / klik untuk naik, lepas untuk turun.",
            "help.down": "<b>&darr;</b> jatuh lebih cepat (Mode Lari).",
            "help.battle": "Saat melawan boss: <b>W</b> <b>A</b> <b>S</b> <b>D</b> atau <b>Panah</b> untuk gerak naik, kiri, nunduk, dan kanan.",
            "help.potkeys": "<b>{r}</b> Red Potion &middot; <b>{t}</b> Zoltrak (Blue Potion) &middot; <b>{y}</b> Purple Potion.",
            "help.parrykey": "Saat melawan Miniboss dan Boss, tahan <b>{p}</b> untuk Parry. Lepas untuk berhenti. Tanpa cooldown, tapi Zoltrak tidak bisa dipakai saat parry. Tidak tersedia saat berlari.",
            "help.pause": "<b>Esc</b> jeda game.",
            "help.fs": "<b>F</b> layar penuh.",
            "help.rebind": "Ubah tombol potion dan Parry di <b>Pengaturan &rarr; Tombol</b>.",
            "hp.coin.n": "Koin",
            "hp.coin.d": "Kumpulkan saat berlari. Belanjakan di Toko untuk Blue Potion dan karakter baru. Mengalahkan Nameless Beast dan Naga memberi hadiah koin besar.",
            "hp.heart.n": "Hati",
            "hp.heart.d": "Drop langka. Memulihkan 1 HP saat disentuh. Setiap serangan yang kena mengurangi hati.",
            "hp.red.n": "Red Potion ({r})",
            "hp.red.d": "Pulihkan 2 HP. Didapat dari drop rintangan. Tidak terpakai jika HP sudah penuh.",
            "hp.blue.n": "Blue Potion ({t})",
            "hp.blue.d": "Menembakkan <b>Zoltrak</b>: laser tembus yang menghancurkan semua rintangan di jalurnya. 1 potion = 1 tembakan, cooldown 1,5 detik. Beli di Toko atau ambil dari drop. Tidak bisa dipakai saat parry.",
            "hp.purple.n": "Purple Potion ({y})",
            "hp.purple.d": "Kebal semua damage 3 detik. Drop sangat langka. Juga melindungi dari stun Beast.",
            "hp.parry.n": "Parry ({p}, tahan) – hanya saat boss",
            "hp.parry.d": "Kemampuan <b>tanpa cooldown</b> yang <b>hanya ada saat melawan Miniboss dan Boss</b>. Tahan tombolnya untuk memunculkan perisai emas yang menangkis bola api dan raungan tanpa damage. Tekan tepat sebelum bola api tiba untuk <b>PERFECT PARRY</b> yang memantulkannya ke Naga (1 damage). Kamu bergerak lebih lambat dan tidak bisa memakai Zoltrak saat parry.",
            "hp.barrel1.n": "Tong tunggal",
            "hp.barrel1.d": "Lompati. Menyentuhnya mengurangi 1 HP.",
            "hp.barrel2.n": "Tong ganda",
            "hp.barrel2.d": "Lebih lebar dari tong tunggal, jadi lompat lebih awal. Double jump membuatnya mudah.",
            "hp.barrel3.n": "Tumpukan tong",
            "hp.barrel3.d": "Piramida tinggi. Pakai double jump, atau hancurkan dengan Zoltrak.",
            "hp.bird.n": "Burung",
            "hp.bird.d": "Terbang lebih cepat dari dunia dan setinggi kepala. Atur waktu lompatmu atau tetap rendah; Zoltrak bisa menghancurkannya.",
            "hp.beast.n": "Nameless Beast (Miniboss)",
            "hp.beast.d": "Muncul acak dan mengubah dunia jadi arena. <b>Roar Shockwave</b>-nya menghancurkan rintangan dan membuatmu pingsan 0,5 detik (dan -1 HP). Hindari cincinnya, Parry, atau minum Purple Potion. Kalahkan dengan 3 tembakan Zoltrak.",
            "hp.boss.n": "Naga (Boss)",
            "hp.boss.d": "Datang setelah 2 menit bermain. Bola apinya <b>cepat, akurat, dan mengikuti arah gerakmu</b>, dan makin cepat menembak saat terluka. Zoltrak hanya dihitung saat kamu <b>di udara</b>. Butuh 8 hit untuk menjatuhkannya. Tangkis bola apinya, idealnya dengan timing perfect, untuk membalasnya.",
            "hp.reward": "+{n} koin",
            "hp.dmg": "-{n} HP",
            "parry.name": "Parry",
            "parry.tip": "Tahan untuk menangkis (tanpa cooldown)",
            "parry.hold": "TAHAN",
            "parry.holdShort": "tahan",
            "parry.block": "TANGKIS!",
            "parry.perfect": "PERFECT!",
            "parry.reflect": "DIPANTULKAN!",
            "pt.parryLock": "Zoltrak tidak bisa dipakai saat parry",
            "reward.beast": "NAMELESS BEAST KALAH!",
            "reward.boss": "NAGA KALAH!",
            "reward.coins": "+{n} koin",
            "battle.hint": "<b>WASD</b> / <b>Panah</b> bergerak &middot; <b>S</b> / <b>&darr;</b> nunduk &middot; <b>{t}</b> Zoltrak &middot; <b>{p}</b> Parry (tahan)",
            "set.charHint": "Beli karakter lain di Toko.",
            "set.keys": "Tombol",
            "set.keysHint": "Klik sebuah tombol, lalu tekan tombol keyboard yang baru.",
            "set.keysReset": "Kembalikan tombol ke bawaan",
            "set.keysDone": "Tombol dikembalikan ke bawaan.",
            "set.keyPress": "Tekan...",
            "set.keyWait": "Tekan tombol baru untuk {n} (Esc untuk batal)",
            "set.keyReserved": "{k} sudah dipakai game. Pilih tombol lain.",
            "set.keySwapped": "{k} dipakai oleh {n}, jadi kedua tombol ditukar.",
            "set.keySet": "{n} sekarang {k}.",
            "shop.potions": "Potion",
            "shop.chars": "Karakter",
            "shop.owned": "Dimiliki",
            "shop.equipped": "Dipakai",
            "shop.equip": "Pakai",
            "shop.unlock": "Buka",
            "shop.charDesc": "Skill: Zoltrak, Parry, dan potion. Gameplay sama seperti Frieren.",
            "shop.charGot": "{name} terbuka!",
            "shop.charEquip": "{name} dipakai",
            "potion.red.desc": "Pulihkan 2 HP. Tekan {r}.",
            "potion.blue.desc": "Energi Zoltrak. 1 potion = 1 tembakan. Tekan {t}. Bisa juga ditemukan di game.",
            "potion.purple.desc": "Kebal semua damage 3 detik. Tekan {y}."
        },
        ja: {
            'menu.play': 'プレイ', 'menu.settings': '設定', 'menu.shop': 'ショップ', 'menu.help': 'ヘルプ',
            'menu.hint': 'クリックして音楽をスタート', 'menu.fullscreen': 'フルスクリーン (F)',
            'stat.best': 'ベストスコア', 'stat.coins': 'コイン',
            'load.loading': 'ロード中', 'load.ready': '準備完了!', 'load.tip': 'ヒント:',
            'mode.title': 'モード選択', 'mode.sub': 'どうやって遊ぶ?',
            'mode.run': 'ランモード', 'mode.runDesc': 'ジャンプと二段ジャンプ (1)',
            'mode.fly': 'フライモード', 'mode.flyDesc': '押して上昇、離して下降 (2)', 'mode.back': '戻る',
            'help.title': '遊び方', 'help.sub': 'できるだけ遠くまで走って、コインを集めよう',
            'help.close': '閉じる',
            'shop.title': 'ショップ', 'shop.wallet': '所持コイン', 'shop.own': '所持数: {n}',
            'shop.buy': '{n}個購入 ({p})', 'shop.dropOnly': 'ゲーム内のドロップのみ',
            'shop.full': 'ブルーポーションはいっぱいです', 'shop.noCoins': 'コインが足りません', 'shop.got': 'ブルーポーションを{n}個入手',
            'potion.red.name': 'レッドポーション', 'potion.blue.name': 'ブルーポーション', 'potion.purple.name': 'パープルポーション',
            'potion.red.tip': 'HPを2回復', 'potion.blue.tip': 'ゾルトラークを発射', 'potion.purple.tip': '3秒間無敵',
            'set.title': '設定', 'set.sub': 'ゲームをカスタマイズ',
            'set.lang': '言語', 'set.diff': '難易度',
            'diff.easy': 'かんたん', 'diff.medium': 'ふつう', 'diff.hard': 'むずかしい',
            'diff.easy.desc': 'のんびり: 速度が遅く、障害物が少なく、ダメージも小さい。',
            'diff.medium.desc': 'バランス型: 標準の設定。',
            'diff.hard.desc': '挑戦的: 速くて障害物が密集し、鳥も多く、無敵時間も短い。',
            'set.char': 'キャラクター', 'set.charNote': 'プレイ中はキャラクターを変更できません。',
            'char.n': 'キャラクター{n}', 'char.soon': '近日公開',
            'set.sound': 'サウンド', 'set.soundOn': 'サウンド: オン', 'set.soundOff': 'サウンド: オフ', 'set.soundHint': 'タップで切り替え',
            'set.music': '音楽の音量', 'set.sfx': '効果音の音量', 'set.close': '閉じる',
            'pause.title': '一時停止', 'pause.continue': '再開', 'pause.setting': '設定', 'pause.quit': '終了',
            'hud.score': 'スコア', 'go.title': 'ゲームオーバー', 'go.score': 'スコア', 'go.coins': 'コイン', 'go.retry': 'リトライ',
            'go.record': '新記録!', 'go.menu': 'メインメニュー',
            'pt.jumpFirst': 'ボスを攻撃するには先にジャンプしよう!', 'pt.out': '{name}がありません', 'pt.hpFull': 'HPは満タンです',
            'beast.stun': 'スタン!', 'pt.stillImmune': 'まだ無敵中', 'pt.immune': '無敵!', 'pt.full': '{name}はいっぱい',
            'boss.name': 'ドラゴン', 'beast.name': 'ネームレス・ビースト',
            "help.tab.ctl": "操作",
            "help.tab.item": "アイテム",
            "help.tab.obs": "障害物",
            "help.tab.boss": "ボス",
            "help.sub": "できるだけ遠くまで走り、コインを集めてボスを倒そう",
            "help.jump": "<b>Space</b> / <b>&uarr;</b> / クリック: ジャンプ。空中でもう一度押すと二段ジャンプ。",
            "help.fly": "フライモード: <b>Space</b> / <b>&uarr;</b> / クリックを押し続けると上昇、離すと下降。",
            "help.down": "<b>&darr;</b> 速く落下 (ランモード)。",
            "help.battle": "ボス戦: <b>W</b> <b>A</b> <b>S</b> <b>D</b> または<b>矢印キー</b>で 上・左・しゃがみ・右 に移動。",
            "help.potkeys": "<b>{r}</b> レッドポーション &middot; <b>{t}</b> ゾルトラーク (ブルーポーション) &middot; <b>{y}</b> パープルポーション。",
            "help.parrykey": "ミニボス戦とボス戦では <b>{p}</b> を押し続けるとパリィ。離すと止まります。クールダウンなし、ただしパリィ中はゾルトラークを撃てません。通常の走行中は使えません。",
            "help.pause": "<b>Esc</b> ゲームを一時停止。",
            "help.fs": "<b>F</b> フルスクリーン。",
            "help.rebind": "ポーションとパリィのキーは <b>設定 &rarr; キー</b> で変更できます。",
            "hp.coin.n": "コイン",
            "hp.coin.d": "走りながら集めよう。ショップでブルーポーションや新キャラクターを買える。ネームレスビーストとドラゴンを倒すと大きな報酬がもらえる。",
            "hp.heart.n": "ハート",
            "hp.heart.d": "レアドロップ。触れるとHPを1回復。攻撃を受けるとハートが減る。",
            "hp.red.n": "レッドポーション ({r})",
            "hp.red.d": "HPを2回復。障害物からドロップ。HPが満タンなら使われない。",
            "hp.blue.n": "ブルーポーション ({t})",
            "hp.blue.d": "<b>ゾルトラーク</b>を発射: 進路上の障害物をすべて貫通して破壊するレーザー。1本で1発、クールダウン1.5秒。ショップで購入、またはドロップで入手。パリィ中は使えない。",
            "hp.purple.n": "パープルポーション ({y})",
            "hp.purple.d": "3秒間すべてのダメージを無効化。非常にレアなドロップ。ビーストのスタンも防ぐ。",
            "hp.parry.n": "パリィ ({p}・長押し) – ボス戦のみ",
            "hp.parry.d": "<b>クールダウンなし</b>の能力で、<b>ミニボス戦とボス戦でのみ</b>使えます。キーを押し続けると金色のシールドが出て、火の玉と咆哮をダメージなしで防ぎます。火の玉が届く直前に押すと<b>パーフェクトパリィ</b>になり、ドラゴンへ跳ね返します(1ダメージ)。パリィ中は移動が遅くなり、ゾルトラークも使えません。",
            "hp.barrel1.n": "樽 (1個)",
            "hp.barrel1.d": "ジャンプで飛び越えよう。触れるとHP-1。",
            "hp.barrel2.n": "樽 (2個)",
            "hp.barrel2.d": "1個より幅が広いので、早めにジャンプ。二段ジャンプなら楽に越えられる。",
            "hp.barrel3.n": "樽の山",
            "hp.barrel3.d": "高いピラミッド。二段ジャンプか、ゾルトラークで破壊しよう。",
            "hp.bird.n": "鳥",
            "hp.bird.d": "世界より速く、頭の高さを飛んでくる。タイミングよくジャンプするか低く構えよう。ゾルトラークで破壊できる。",
            "hp.beast.n": "ネームレス・ビースト (ミニボス)",
            "hp.beast.d": "ランダムに出現し、世界がアリーナに変わる。<b>咆哮の衝撃波</b>は障害物を壊し、あなたを0.5秒スタンさせる(HP-1)。リングをかわすか、パリィ、またはパープルポーションで防ごう。ゾルトラーク3発で撃破。",
            "hp.boss.n": "ドラゴン (ボス)",
            "hp.boss.d": "プレイ2分後に登場。火の玉は<b>速く、正確で、あなたの進む方向を追ってくる</b>。ダメージを受けるとさらに速く撃つ。ゾルトラークは<b>空中にいる時</b>だけ有効。8ヒットで撃破。火の玉をパリィ(できればパーフェクト)で跳ね返そう。",
            "hp.reward": "+{n}コイン",
            "hp.dmg": "HP -{n}",
            "parry.name": "パリィ",
            "parry.tip": "長押しで防御 (クールダウンなし)",
            "parry.hold": "長押し",
            "parry.holdShort": "長押し",
            "parry.block": "パリィ!",
            "parry.perfect": "パーフェクト!",
            "parry.reflect": "反射!",
            "pt.parryLock": "パリィ中はゾルトラークを使えません",
            "reward.beast": "ネームレス・ビースト撃破!",
            "reward.boss": "ドラゴン撃破!",
            "reward.coins": "+{n}コイン",
            "battle.hint": "<b>WASD</b> / <b>矢印</b> 移動 &middot; <b>S</b> / <b>&darr;</b> しゃがむ &middot; <b>{t}</b> ゾルトラーク &middot; <b>{p}</b> パリィ (長押し)",
            "set.charHint": "ほかのキャラクターはショップで購入できます。",
            "set.keys": "キー",
            "set.keysHint": "キーをクリックして、新しいキーボードのキーを押してください。",
            "set.keysReset": "キーを初期設定に戻す",
            "set.keysDone": "キーを初期設定に戻しました。",
            "set.keyPress": "押して...",
            "set.keyWait": "{n}の新しいキーを押してください (Escでキャンセル)",
            "set.keyReserved": "{k}はゲームで使用中です。別のキーを選んでください。",
            "set.keySwapped": "{k}は{n}が使っていたため、2つのキーを入れ替えました。",
            "set.keySet": "{n}を{k}に設定しました。",
            "shop.potions": "ポーション",
            "shop.chars": "キャラクター",
            "shop.owned": "所持済み",
            "shop.equipped": "使用中",
            "shop.equip": "使う",
            "shop.unlock": "解放",
            "shop.charDesc": "スキル: ゾルトラーク・パリィ・ポーション。フリーレンと同じゲームプレイ。",
            "shop.charGot": "{name}を解放しました!",
            "shop.charEquip": "{name}を使用中",
            "potion.red.desc": "HPを2回復。{r}キーで使用。",
            "potion.blue.desc": "ゾルトラークのエネルギー。1本で1発。{t}キーで使用。ゲーム内でも見つかるよ。",
            "potion.purple.desc": "3秒間すべてのダメージを無効化。{y}キーで使用。"
        }
    };

    const TIPS = {
        en: {
            all: ['Explore the world, meet new friends, and uncover the truth of this journey.',
                  'Coins buy Blue Potions in the Shop. The Nameless Beast roars: kill it with Zoltrak or drink a Purple Potion.',
                  'Birds fly faster than the world around you. Watch their height.',
                  'Press Esc at any time to pause the game.',
                  'Hold your Parry key to block almost anything, but you can’t fire Zoltrak while doing it. A perfectly timed tap reflects fireballs.'],
            run: ['Press jump again in mid-air for a double jump.', 'Release the jump button early for a short hop.'],
            fly: ['Hold to rise, release to glide down.', 'Stay low to slip under high birds, or soar over the low ones.']
        },
        id: {
            all: ['Jelajahi dunia, temui teman baru, dan ungkap kebenaran perjalanan ini.',
                  'Koin dipakai beli Blue Potion di Shop. Nameless Beast mengaum: kalahkan dengan Zoltrak atau minum Purple Potion.',
                  'Burung terbang lebih cepat dari dunia di sekitarmu. Perhatikan ketinggiannya.',
                  'Tekan Esc kapan saja untuk menjeda game.',
                  'Tahan tombol Parry untuk menangkis hampir semuanya, tapi Zoltrak tidak bisa dipakai saat itu. Tap tepat waktu memantulkan bola api.'],
            run: ['Tekan lompat lagi di udara untuk double jump.', 'Lepas tombol lompat lebih awal untuk lompatan pendek.'],
            fly: ['Tahan untuk naik, lepas untuk meluncur turun.', 'Terbang rendah untuk lolos dari burung yang tinggi, atau melesat di atas burung yang rendah.']
        },
        ja: {
            all: ['世界を旅して、新しい仲間と出会い、この旅の真実を見つけ出そう。',
                  'コインはショップでブルーポーションを買うのに使うよ。ネームレスビーストの咆哮はゾルトラークかパープルポーションで防ごう。',
                  '鳥は周りの世界よりも速く飛ぶ。高さに気をつけて。',
                  'Escキーでいつでもゲームを一時停止できるよ。',
                  'パリィキーを押し続けるとほとんどの攻撃を防げるけど、その間ゾルトラークは撃てない。ぴったりのタイミングなら火の玉を跳ね返せるよ。'],
            run: ['空中でもう一度ジャンプすると二段ジャンプができるよ。', 'ジャンプボタンを早めに離すと、小さくジャンプできる。'],
            fly: ['押し続けると上昇、離すと滑るように下降するよ。', '低く飛べば高い鳥の下をくぐれて、高く飛べば低い鳥を越えられる。']
        }
    };

    function valid(c) { return LANGS.some(function (l) { return l.code === c; }); }
    function load() {
        try { const c = localStorage.getItem(KEY); if (valid(c)) return c; } catch (e) {}
        return DEFAULT;
    }
    let cur = load();
    const listeners = [];
    document.documentElement.lang = cur;

    function lang() { return cur; }
    function t(key, vars) {
        let s = (DICT[cur] && DICT[cur][key]) || DICT.en[key] || key;
        if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
        return s;
    }
    function tips() { return TIPS[cur] || TIPS.en; }

    function apply(root) {
        root = root || document;
        const each = function (sel, fn) { Array.prototype.forEach.call(root.querySelectorAll(sel), fn); };
        if (root.nodeType === 1) {      // elemen akar ikut diproses
            ['i18n', 'i18nHtml', 'i18nAria', 'i18nTitle'].forEach(function (d) {
                if (root.dataset && root.dataset[d]) fill(root, d);
            });
        }
        each('[data-i18n]', function (e) { fill(e, 'i18n'); });
        each('[data-i18n-html]', function (e) { fill(e, 'i18nHtml'); });
        each('[data-i18n-aria]', function (e) { fill(e, 'i18nAria'); });
        each('[data-i18n-title]', function (e) { fill(e, 'i18nTitle'); });
    }
    function fill(e, kind) {
        const text = t(e.dataset[kind]);
        if (kind === 'i18n') e.textContent = text;
        else if (kind === 'i18nHtml') e.innerHTML = text;
        else if (kind === 'i18nAria') e.setAttribute('aria-label', text);
        else if (kind === 'i18nTitle') e.title = text;
    }

    function set(code) {
        if (!valid(code) || code === cur) return;
        cur = code;
        try { localStorage.setItem(KEY, cur); } catch (e) {}
        document.documentElement.lang = cur;
        apply(document);
        listeners.forEach(function (fn) { try { fn(cur); } catch (e) { console.error(e); } });
    }
    function onChange(fn) { listeners.push(fn); }

    apply(document);        // isi teks awal untuk elemen yang sudah ada di index.html

    return { t: t, tips: tips, lang: lang, set: set, apply: apply, onChange: onChange, LANGS: LANGS };
})();
