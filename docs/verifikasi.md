# Verifikasi lokal Satlab

Baseline diambil dari commit `e2b5a6e`. Branch kerja `revamp/orbital-explorer`. Semua pengujian berjalan di Windows dengan Node.js 26.12.0, npm 11.20.0, Chrome 159.0.8154.110 headless dan WebGL 2 melalui ANGLE Direct3D 11 pada AMD Radeon Graphics.

## Temuan dan keputusan

Pada 390 × 844, dua panel atas sebelumnya beririsan 194 piksel. Teks diagnosis, klaim J2000, daya panel surya tetap, garis dekoratif dan label status mengambil tempat pandangan utama. Rumus periode dan laju lingkaran konsisten, tetapi animasi memakai laju 24°/s pada radius dua kali radius Bumi, rotasi Bumi 0,06 rad/s dan pemotongan waktu frame pada 20 ms untuk penghitung FPS. Peta lintasan lama tidak memakai peta permukaan yang sesuai dengan globe.

Tiga alternatif ditimbang. Mission Control cocok untuk mengamati banyak instrumen. Cinematic Orbital Explorer memberi ruang gerak pada kamera. Scientific Aerospace Workstation membantu membandingkan parameter. Pilihan 70% eksplorasi dan 30% analisis diwujudkan dengan satu panel yang dapat dilipat, kontrol waktu terpisah, serta data ECI, FPS dan vektor yang dapat ditampilkan sesuai kebutuhan.

Kontrol memakai ikon SVG, label bahasa Indonesia dan satuan eksplisit. Hijau menandai pilihan dan orbit, kuning menandai vektor. Peta dan globe memakai sumber permukaan yang sama. Peralihan kamera mengikuti preferensi pengurangan gerak. Pemeriksa desain statis memberi dua saran. Inter dipertahankan untuk keterbacaan dan dibedakan dari JetBrains Mono untuk angka. Pemeriksa mengasumsikan semua judul berukuran 16 px pada HTML tanpa menerapkan CSS yang diimpor JavaScript. CSS desktop menetapkan teks dasar 14 px, nama satelit 19 px dan judul aplikasi 26 px.

## Pemeriksaan yang dijalankan

| Pemeriksaan | Hasil |
| --- | --- |
| npm ci | Lulus. npm memperingatkan bahwa skrip pemasangan esbuild belum tercakup allowScripts. Build tetap berhasil. |
| npm run lint | Lulus, 0 kesalahan dan 0 peringatan ESLint |
| npm test | 9 lulus, 0 gagal |
| npm run build | Lulus, tanpa peringatan chunk |
| npm run smoke | Lulus pada jalur lokal /satlab/ dengan semua permintaan aset berhasil dan tanpa galat konsol |
| Tata letak | 1440 × 900, 1024 × 768, 768 × 1024, 390 × 844, 844 × 390, 320 × 568, 568 × 320. Panel dibuka dan ditutup, diuji tanpa irisan dengan kontrol lain. |
| Inspeksi visual | Tangkapan layar diperiksa pada lima lebar yang diminta serta lanskap 844 piksel. |
| Interaksi | Jeda, lanjut, ulang, pengali, pengatur geser, input angka, validasi, detail ECI, kontrol kamera, seret, ketuk, cubit, layar penuh, panduan, lapisan, rangka, kualitas dan pintasan |
| Ketahanan | WEBGL_lose_context dan pemulihan, simulasi WebGL 2 tidak tersedia, serta pelepasan resource saat pagehide |

Setelah pemanasan, 10 siklus pergantian kamera, ketinggian ekstrem, mode rangka dan vektor mempertahankan hitungan yang sama untuk 7 tekstur, 23 buffer, 7 program shader dan 10 vertex array. Pada pengujian pelepasan terpisah, buffer, program dan vertex array kembali ke nol. Empat tekstur pengganti internal Three.js r170 masih tercatat sebelum konteks ditutup. Pemeriksaan ini mendeteksi pertumbuhan pada siklus yang diuji. Kebocoran jangka panjang dan penggunaan VRAM tidak diukur.

## Performa

Kedua versi memakai build produksi lokal pada DPR 1 dan kamera awal masing-masing. Skrip `tools/measure.mjs` menunggu font dan 10 frame pemanasan. Tiap sampel memakai sekitar lima detik requestAnimationFrame. Waktu diambil langsung dari callback peramban agar pemotongan pada HUD lama tidak memengaruhi perbandingan. Heap JavaScript dibaca setelah permintaan pengumpulan sampah di awal dan akhir sampel. Semua angka berikut berasal dari Chrome desktop, termasuk saat lebar tampilan 390 piksel.

| Build dan lebar | FPS, tiga sampel | Median FPS | P95 frame (ms) | Frame di atas 20 ms | Heap akhir median (KiB) |
| --- | --- | ---: | --- | --- | ---: |
| Awal 1440 | 60 / 59,8 / 60 | 60 | 16,8 / 16,8 / 16,9 | 0 / 1 / 0 | 4.766 |
| Baru 1440 | 52,2 / 58,8 / 60 | 58,8 | 33,4 / 16,8 / 16,8 | 30 / 2 / 0 | 6.945 |
| Awal 390 | 59,4 / 59,8 / 57,99 | 59,4 | 16,8 / 16,9 / 16,9 | 3 / 1 / 8 | 4.691 |
| Baru 390 | 60 / 60 / 60 | 60 | 16,8 / 16,8 / 16,8 | 0 / 0 / 0 | 6.781 |

Pada desktop, median turun 1,2 FPS. Salah satu sampel mengalami 30 frame di atas 20 ms. Target stabil 60 FPS belum terbukti. Heap akhir median bertambah sekitar 2 MiB. Pada lebar 390 piksel, ketiga pengukuran versi baru mencapai 60 FPS. Hasil ini terbatas pada perangkat uji. Ponsel fisik, Safari dan Firefox belum diuji.

JavaScript produksi awal 517,94 kB (gzip 132,14 kB). Versi baru 524,53 kB dalam empat berkas (jumlah gzip sekitar 137,27 kB). Bagian terbesar 478,65 kB berisi Three.js. Total bertambah sekitar 1,3%. Tekstur lokal yang dimuat sekitar 1,81 MB pada layar besar atau 0,96 MB pada layar kecil, di luar JavaScript dan font. Tekstur 2K dan 4K dipilih saat mulai. Kontrol kualitas mengatur rasio piksel render secara terpisah.

## Reproduksi

Jalankan petunjuk di [README](../README.md). Untuk perbandingan, bangun commit awal di direktori terpisah dan arahkan `npm.cmd run measure -- <direktori-dist-lama>` ke hasilnya, lalu jalankan `npm.cmd run measure` di branch ini. Ulangi tiga kali tanpa menjalankan dua benchmark bersamaan. Pengukuran memakai timestamp browser yang sama di kedua versi. Status Pages diperiksa secara lokal. Tidak ada push atau publikasi pada saat verifikasi.
