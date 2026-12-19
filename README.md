# 🌙 SambungAyat — Game Puzzle & Ujian Tahfidz 30 Juz Lengkap

Aplikasi edukasi **Web Native (HTML5, CSS3, Vanilla JavaScript)** tanpa login dan tanpa database server untuk melatih, menguji, dan menjaga hafalan **Al-Qur'an 30 Juz Lengkap (114 Surah / 6.236 Ayat)** bagi **Anak (SD/MI)**, **Remaja (SMP/SMA/Santri)**, dan **Orang Dewasa (Umum/Tahfidz)**. Siap langsung di-deploy ke **GitHub Pages**.

## ✨ Fitur Utama
- **3 Mode Profil Usia & Tema Visual Adaptif**:
  - 🧸 **Anak (SD/MI)**: Tema Kartun Ceria ramah jari anak, fokus awal Surah Pendek & Juz 30.
  - 🎒 **Remaja (SMP/SMA/Santri)**: Tema Modern Vibrant Islami, target 5–20 Juz, Ujian MHQ & Duel Online.
  - 🕌 **Dewasa (Umum/Tahfidz)**: Tema Mushaf Elegan (Terang & **Mode Gelap/Malam**), suara halus, akses langsung 30 Juz & Muraja'ah Pintar.
- **Al-Qur'an 30 Juz Lengkap (114 Surah / 6.236 Ayat)** dengan *lazy-loading* per Juz (`data/quran-index.json` + `data/juz/juz-01.json` s.d. `juz-30.json`) sehingga tetap ringan dan cepat di HP.
- **Tingkatan Target Hafalan (Kurikulum & Lomba)**:
  - 🌱 **Dasar / Persiapan**: Surah-surah pendek (An-Nas s.d. At-Tin).
  - 🌟 **Menengah**: Juz 'Amma (Juz 30), Juz Tabarak (Juz 29), Juz 28, serta kategori bertahap **5, 10, 15, dan 20 Juz**.
  - 👑 **Tuntas / Hafizh**: **30 Juz Penuh** + Jelajah Bebas per Juz (1–30) & per Surah (1–114).
- **Penilaian Ujian Tahfidz (Tasmi' / Munaqasyah) Skala 0–100**:
  - **Mumtaz** (`90–100`), **Jayyid Jiddan** (`80–89`), **Jayyid** (`70–79`), **Maqbul / Hasbuk** (`60–69`), **Naqish** (`50–59`), dan **Perlu Pengulangan** (`< 50`).
  - Dilengkapi rincian 3 aspek (*Ketelitian*, *Kemandirian*, *Kelancaran*), catatan *Tahsin Lisan* opsional, dan tombol **Salin Rapor**.
- **Mode Permainan Lengkap**:
  - 🧩 **Latihan Puzzle RTL** (*Drag-and-Drop* & *Tap-to-Place*, pemecahan aman untuk ayat panjang seperti QS. Al-Baqarah: 282).
  - 🎓 **Ujian Tasmi' / Munaqasyah** dengan variasi **Susun Potongan Ayat** + **Sambung Ayat Berikutnya (Gaya MHQ)**.
  - 🔁 **Muraja'ah Pintar**: Otomatis mencatat ayat yang keliru/lemah untuk diulang hingga mutqin.
  - 👥 **Multiplayer 30 Juz**: **Duel 1 Perangkat (2–4 Pemain/Tim)** & **Duel Online P2P WebRTC**.
- **Audio Murottal Syaikh Mishary Rashid Alafasy** untuk seluruh 6.236 ayat.
- **Penghitung Jumlah Pengunjung (*Visitor Counter*)** global (dengan deduplikasi per sesi dan *fallback* lokal saat offline).

## 📚 Sumber Rujukan Al-Qur'an & Integritas Data
Seluruh 6.236 ayat diimpor secara programatik melalui `scripts/fetch_full_quran.mjs` dan diverifikasi 100% *round-trip* oleh `scripts/verify_full_quran.mjs` — **tidak pernah ditulis atau diubah oleh AI generatif**:
- **Teks Arab**: Tanzil Uthmani via AlQuran.cloud API (`quran-uthmani`).
- **Terjemahan Indonesia**: Kementerian Agama RI via AlQuran.cloud API (`id.indonesian`).
- **Audio Murottal**: Syaikh Mishary Rashid Alafasy (Islamic Network CDN & EveryAyah 128kbps).

## 🚀 Cara Menjalankan & Deploy ke GitHub Pages
### 1. Menjalankan Secara Lokal
Jalankan web server statis di folder `sambung-ayat`:
```bash
npx serve .
```
Lalu buka alamat lokal yang ditampilkan di browser.

### 2. Deploy ke Public GitHub Pages
1. Unggah isi folder `sambung-ayat/` ke repositori GitHub publik Anda.
2. Buka **Settings -> Pages**, pilih branch `main` dan folder `/ (root)` (atau `/sambung-ayat`).
3. Simpan dan buka URL GitHub Pages Anda. Semua path menggunakan URL relatif (`./...`).

## 📜 Lisensi Pemakaian (Gratis untuk Pendidikan)
Aplikasi ini **100% gratis digunakan dan dibagikan untuk keperluan pendidikan non-komersial** (SD/MI, SMP/MTs, SMA/MA, TPQ/TPA, madrasah, pesantren, dan keluarga) dengan mencantumkan kredit **Created By Santridev.com**. Detail lengkap tersedia di [LICENSE.md](./LICENSE.md).
