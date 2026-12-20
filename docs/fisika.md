# Model orbit Satlab

Semua nilai menggambarkan Satlab-01, objek simulasi. Tidak ada pengambilan TLE, telemetri wahana, atau waktu UTC. Model dua benda memakai Bumi bulat dan satelit bermassa diabaikan. Orbit selalu lingkaran dan bidang orbit tetap sampai inklinasi diubah.

## Konstanta dan satuan

| Besaran | Nilai | Rujukan |
| --- | ---: | --- |
| R, radius rata-rata Bumi | 6.371 km | [JPL, Planetary Physical Parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html), dibulatkan ke km |
| μ, parameter gravitasi | 398.600,4418 km³/s² | [IERS Conventions 2003, bab 6](https://iers-conventions.obspm.fr/archive/2003/tn32.pdf), konvensi yang dipertahankan dari Satlab lama |
| D, hari sideris rata-rata | 86.164,09054 s | [JPL, Astrodynamic Parameters](https://ssd.jpl.nasa.gov/astro_par.html) |

Antarmuka menerima ketinggian h dalam km dan inklinasi i dalam derajat. Fungsi trigonometri memakai radian. Satu satuan panjang di scene setara R. Satelit diperbesar untuk keterbacaan. Posisi pusat, radius orbit dan permukaan Bumi berada pada skala yang konsisten.

## Gerak melingkar

Untuk jari-jari r = R + h, percepatan sentripetal v²/r sama dengan μ/r². Akibatnya

- v = √(μ/r), laju dalam km/s
- n = v/r, kecepatan sudut dalam rad/s
- T = 2π/n = 2π√(r³/μ), periode dalam detik

Ini merupakan kasus lingkaran dari hukum Kepler. Lihat [NASA, Gravity & Mechanics](https://science.nasa.gov/learn/basics-of-space-flight/chapter3-3/) dan [NASA, Kepler’s Laws](https://science.nasa.gov/solar-system/orbits-and-keplers-laws/).

Di ketinggian 400 km, r = 6.771 km, v ≈ 7,672599 km/s dan T ≈ 5.544,855096 s. Inklinasi mengubah orientasi bidang tanpa mengubah laju atau periode. Untuk mengamati posisi yang hampir tetap di permukaan, coba 35.793 km dan 0°. Radius sinkron model sekitar 42.164,17 km. Selisih ketinggian sekitar 7 km terhadap [angka ekuatorial ESA](https://www.esa.int/articles/about-us/directorates/space-transportation/types-of-orbits) berasal dari pemakaian radius rata-rata Bumi.

Pengali k mengubah selang waktu Δt = k × Δt nyata. Sudut argumen lintang u bertambah nΔt dan sudut meridian Greenwich θ bertambah 2πΔt/D. Keduanya dibungkus per 2π. Saat mulai atau ulang waktu, u = 58° dan θ = 300°. Orientasi ini dipilih untuk memperlihatkan Bumi dan wahana sekaligus. Pada jeda, tab tersembunyi, dan saat konteks WebGL terputus, waktu tidak berjalan. Tidak ada pembatasan durasi frame dalam perhitungan FPS atau propagasi.

Perubahan ketinggian mempertahankan u saat itu dan mengganti n untuk langkah berikutnya. Perubahan inklinasi langsung memutar bidang. Keduanya mendefinisikan ulang orbit tanpa menghitung manuver transfer, bahan bakar, atau lintasan transisi.

## Koordinat dan jejak permukaan

Kerangka inersial geosentris (ECI) ideal bersumbu Z ke utara. Garis simpul naik berada pada +X. Untuk orbit ekuatorial, +X hanya arah acuan. ECI ini tidak diikat pada epoch J2000.

```text
p = r ( cos u, sin u cos i, sin u sin i)
v = v (−sin u, cos u cos i, cos u sin i)
```

Tampilan memakai koordinat Three.js (X, Z, −Y). Untuk mengubah posisi ke kerangka yang ikut berputar dengan Bumi (ECEF), putar p sebesar −θ terhadap Z. Pada bola, lintang geosentris φ = asin(Z/r) dan bujur λ = atan2(Y,X) − θ dalam rentang [−180°,180°). Di kutub tepat, bujur tidak terdefinisi dan angka yang tampil mengikuti hasil numerik atan2. Lihat [Kelso, Orbital Coordinate Systems](https://celestrak.org/columns/v02n01/).

Peta menggunakan proyeksi silinder ekuirektangular. Setiap sampel berikutnya memakai u + nΔt dan θ + 2πΔt/D sampai satu putaran. Garis diputus ketika melintasi batas peta. Titik menunjukkan posisi proyeksi saat ini. LU dan LS berarti lintang utara dan selatan. BT dan BB berarti bujur timur dan barat.

## Batas ketelitian

Model mengabaikan pepat Bumi, J₂, presesi, nutasi, gerak kutub, hambatan atmosfer, tekanan radiasi, gravitasi benda lain, dan eksentrisitas. Arah Matahari tetap pada kerangka inersial. Atmosfer, kilau laut, bayangan awan, dan lampu malam adalah pendekatan visual. Awan tidak bergerak relatif terhadap permukaan. Bintang bersifat prosedural. Jangan gunakan hasil untuk navigasi, prediksi lintasan wahana aktual atau perencanaan misi.

Tes numerik memakai selisih absolut 10⁻⁸ pada besaran yang diuji, kecuali referensi periode yang dibulatkan hingga mikrodetik (10⁻⁶ s). Ambang ini membatasi selisih aritmetika model dan pembulatan nilai acuan. Akurasi posisi di dunia nyata tidak diukur.
