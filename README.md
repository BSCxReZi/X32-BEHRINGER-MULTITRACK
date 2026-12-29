# X32-BEHRINGER-MULTITRACK
Simulator mixer digital bergaya X32 di browser: 32 channel, EQ, gate, compressor, reverb, delay, DCA, scene, perekam, dan tampilan 3D. Dibuat dengan React, Web Audio API, dan Three.js.


# X32 Mixer Simulator

Simulator mixer digital bergaya Behringer X32 yang berjalan di browser dan mengolah audio secara real-time.

## Fitur
- 32 channel input, 16 bus, 8 DCA, 6 mute group
- EQ 4 band dengan grafik interaktif dan spektrum
- Gate, compressor, limiter, reverb, delay (tap tempo)
- Input mic, audio tab/sistem, dan pemutar lagu
- Sends on Fader, scene, preset, auto-save
- Perekam hasil mix dan output headphone terpisah
- Tampilan 2D dan 3D

## Menjalankan
Butuh Node.js 18 atau lebih baru.

    npm install
    npm run dev

Gunakan Chrome atau Edge. Pakai headphone saat memakai mic.

## Teknologi
React, Vite, Tailwind CSS, Zustand, Web Audio API (AudioWorklet), React Three Fiber

## Batasan
- Browser umumnya hanya membaca input mono atau stereo.
- Audio sistem dan pemilihan output bergantung pada browser.
- Suara tidak identik dengan perangkat X32 asli.

## Catatan
Proyek belajar tidak resmi, tidak berafiliasi dengan Behringer atau Music Tribe. Nama Behringer dan X32 adalah milik pemiliknya.
