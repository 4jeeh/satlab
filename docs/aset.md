# Aset dan atribusi

Satlab menyimpan peta di `public/maps/`. Semua peta dipakai sebagai tekstur globe atau lapisan dasar peta lintasan. Kamera, satelit, lintasan, pencahayaan dan posisi dihitung saat aplikasi berjalan.

| Berkas | Sumber dan pengolahan |
| --- | --- |
| earth.webp, earth-2k.webp | NASA Earth Observatory, [Blue Marble Next Generation, Juli 2004](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/). [JPEG asli](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x5400x2700.jpg) dikonversi menjadi WebP 4096 dan 2048 piksel. |
| land.webp | Turunan Blue Marble yang sama. Warna permukaan disederhanakan dengan ambang kanal biru untuk membedakan daratan dan lautan. Garis pantai bersifat ilustratif. |
| night.webp, night-2k.webp | NASA Earth Observatory, [Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/), data VIIRS Suomi NPP. [Citra global](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144898/BlackMarble_2016_3km.jpg) diambil kanal merahnya, disesuaikan kontrasnya, lalu diberi warna hangat oleh shader. |
| clouds.webp | NASA Goddard Space Flight Center, [The Blue Marble 2002](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/). [Komposit awan MODIS](https://assets.science.nasa.gov/content/dam/science/esd/eo/content-feature/bluemarble/images/cloud_combined_2048.jpg) diubah menjadi WebP skala abu-abu. |

[Pedoman penggunaan media NASA](https://www.nasa.gov/nasa-brand-center/images-and-media/) mencakup penggunaan edukatif dan simulasi grafis. NASA tidak mensponsori Satlab. Aset sumber mengikuti ketentuan penyedia masing-masing.

Ikon, tanda Satlab, geometri wahana dan bintang dibuat di proyek ini. Font lokal disediakan melalui Fontsource. Salinan lisensi [Inter](../public/licenses/Inter.txt) dan [JetBrains Mono](../public/licenses/JetBrainsMono.txt) memakai SIL OFL 1.1. [Three.js](../public/licenses/Three.txt) memakai MIT.

Referensi interaksi meliputi [NASA Eyes on the Earth](https://science.nasa.gov/resource/interactive-eyes-on-the-earth/) untuk pengamatan satelit dan [Cesium EntityView](https://cesium.com/learn/cesiumjs/ref-doc/EntityView.html) untuk konsep kamera pelacak. Semua visual dihasilkan oleh implementasi Satlab sendiri.
