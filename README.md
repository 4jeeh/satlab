<div align="center">

<img src="public/satlab.svg" width="64" alt="Logo Satlab" />

<h1>Satlab</h1>

<p>
  Simulator orbit satelit 3D interaktif berbasis Three.js dan WebGL 2 dengan eksplorasi kamera sinematik dan panel instrumen ilmiah.
</p>

<p>
  <a href="package.json"><img src="https://img.shields.io/badge/Versi-2.0.0-050508?style=flat-square" alt="Versi 2.0.0" /></a>
  <a href="https://4jeeh.github.io/satlab/"><img src="https://img.shields.io/badge/Live_Demo-GitHub_Pages-10B981?style=flat-square&logo=github&logoColor=white" alt="Live Demo di GitHub Pages" /></a>
  <a href="https://threejs.org/"><img src="https://img.shields.io/badge/Three.js-0.170-049EF4?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js 0.170" /></a>
  <a href="#pemeriksaan"><img src="https://img.shields.io/badge/Tes-9_unit_%2B_smoke-16A34A?style=flat-square" alt="9 unit test dan smoke lulus" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/Lisensi-MIT-15803D?style=flat-square" alt="Lisensi MIT" /></a>
</p>

<p>
  <a href="#menjalankan-aplikasi">Instalasi</a> &middot;
  <a href="#eksperimen-pertama">Eksperimen</a> &middot;
  <a href="#kontrol">Kontrol</a> &middot;
  <a href="#pemeriksaan">Pemeriksaan</a> &middot;
  <a href="#struktur">Struktur</a> &middot;
  <a href="#github-pages-dan-lisensi">Lisensi</a>
</p>

</div>

![Pratinjau desktop Satlab dengan Bumi 3D, lintasan orbit, dan panel instrumen](docs/preview-desktop.jpg)

[Layar HP](docs/preview-mobile.jpg)

Jelajahi orbit satelit lewat simulasi 3D interaktif. Ubah ketinggian dan inklinasi, ikuti Satlab-01 dengan kamera, lalu lihat perubahan kecepatan, periode dan jejaknya di Bumi.

Semua angka berasal dari model orbit lingkaran dua benda. Satlab-01 merupakan wahana simulasi yang diperbesar agar terlihat. Aplikasi ini ditujukan untuk pembelajaran. Baca [model fisika dan batas ketelitian](docs/fisika.md) sebelum menafsirkan hasilnya.

## Menjalankan aplikasi

Gunakan Node.js 22.13+ pada seri 22 atau Node.js 24+ dan peramban berkemampuan WebGL 2. Jalankan perintah dari direktori repositori. Contoh berikut memakai PowerShell. Di Linux atau macOS gunakan `npm` untuk menggantikan `npm.cmd`.

```powershell
npm.cmd ci
npm.cmd run dev
```

Buka alamat lokal yang dicetak Vite. Untuk memeriksa versi produksi, jalankan `npm.cmd run build` lalu `npm.cmd run preview`. Gunakan server HTTP karena aplikasi memuat modul JavaScript dan tekstur lokal.

## Eksperimen pertama

1. Jeda waktu. Buka panel **Satlab-01** dan masukkan ketinggian 400 km. Kecepatan sekitar 7,67 km/s dan periode sekitar 92,4 menit.
2. Ubah inklinasi dari 0° ke 60°. Perhatikan peta. Rentang lintang berubah, sedangkan kecepatan dan periode tetap.
3. Naikkan ketinggian menjadi 4.000 km. Periode bertambah dan laju orbit berkurang. Pilih 300× lalu lanjutkan waktu untuk mengikuti geraknya.
4. Untuk mengamati rotasi Bumi, coba 35.793 km, inklinasi 0° dan pengali 1000×. Titik proyeksi di peta hampir diam.

## Kontrol

| Tindakan | Cara |
| --- | --- |
| Putar kamera | Seret atau gunakan tombol panah |
| Perbesar atau perkecil | Roda tetikus, cubit, tombol + dan − |
| Beralih antara Bumi dan satelit | Pilih pusat kamera, tekan C atau klik label Satlab-01 |
| Kembali ke kamera Bumi | Tombol bidik atau R |
| Buka atau lipat instrumen | Judul panel Satlab-01 atau P |
| Ubah orbit | Geser pengatur atau ketik ketinggian 200-36.000 km dan inklinasi 0-180° |
| Jeda atau lanjutkan | Tombol putar atau Spasi saat fokus pada kanvas |
| Ulang waktu | Tombol panah melingkar. Pengaturan orbit dipertahankan |
| Pilih pengali waktu | 1×, 10×, 60×, 300× atau 1000×. Pada ponsel gunakan pilihan di samping jam |
| Lihat posisi dan kecepatan ECI serta FPS | Buka **Data orbit** di bawah peta |
| Atur lintasan, label, awan, vektor dan rangka | Buka **Lapisan** |
| Atur resolusi | **Lapisan → Kualitas**. Otomatis menyesuaikan resolusi gambar berdasarkan laju frame |
| Layar penuh dan bantuan | F bila tersedia, tanda tanya untuk panduan, Esc untuk menutup dialog |

Pada ponsel, ketuk panel bawah lalu gulir isinya. Titik di peta menunjukkan proyeksi wahana dan garis menunjukkan satu putaran ke depan. Pada 1×, satu detik waktu aktif memajukan simulasi satu detik. Saat tab tersembunyi atau konteks grafis terputus, simulasi berhenti sampai tampilan kembali aktif.

## Pemeriksaan

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run smoke
npm.cmd run measure
```

Tes unit memakai `node:test`. Smoke test dan pengukuran memerlukan build di `dist/` dan Chrome lokal. Playwright Core memakai kanal `chrome` atau nilai variabel lingkungan `CHROME_CHANNEL`. Keduanya menyalakan server lokal sementara. Smoke test memasang build pada jalur `/satlab/` dan menguji kontrol, tata letak, sentuhan, serta pemulihan WebGL. Untuk mengukur versi terdahulu, tambahkan argumen direktori build lama, misalnya `npm.cmd run measure -- ../baseline/dist`.

## Struktur

| Jalur | Tanggung jawab |
| --- | --- |
| src/main.js | Siklus halaman, animasi, koordinasi waktu, kehilangan konteks |
| src/physics/ | Persamaan orbit, vektor ECI, koordinat dan jejak |
| src/simulation/ | State simulasi, waktu aktif dan penghitung FPS |
| src/scene/ | Globe dan atmosfer GLSL, model satelit, bintang, lintasan dan vektor |
| src/render/ | Three.js, kamera, resolusi adaptif, pelepasan resource GPU |
| src/ui/ dan src/styles/ | Kontrol, akses keyboard, telemetri, peta dan layout |
| tests/ dan tools/ | Tes numerik, regresi peramban dan pengukuran |
| legacy/opengl-cpp/ | [Arsip C++ OpenGL/GLUT asli](legacy/opengl-cpp/README.md) |

Implementasi web mempertahankan JavaScript, Three.js r170 dan Vite 6. Peta, font, dan ikon tersedia secara lokal. Untuk layar dengan sisi terpendek di bawah 600 piksel CSS, tekstur siang dan malam memakai lebar 2048 piksel. Layar lebih besar memakai 4096 piksel jika GPU mendukungnya.

## GitHub Pages dan lisensi

[Vite](vite.config.js) memakai basis relatif. [Workflow Pages](.github/workflows/deploy.yml) memeriksa lint, tes, dan build sebelum menerbitkan `dist/` lewat push ke main atau pemicu manual. [Situs publik](https://4jeeh.github.io/satlab/) mencerminkan versi yang terakhir diterbitkan.

Kode mengikuti [MIT](LICENSE). Lihat [sumber aset dan lisensi](docs/aset.md), [catatan desain](DESIGN.md), dan [hasil verifikasi lokal](docs/verifikasi.md).
