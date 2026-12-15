# 🌙 SambungAyat — Game Puzzle Sambung Ayat Interaktif (Juz 30)

Aplikasi edukasi **Web Native (HTML5, CSS3, Vanilla JavaScript)** tanpa login dan tanpa database server untuk melatih hafalan **Juz 30 (37 Surah / 564 Ayat)** bagi anak **SD/MI kelas 1–6** dan **SMP/MTs kelas 7–9**. Siap langsung di-deploy ke **GitHub Pages**.

## ✨ Fitur Utama
- **Gaya Kartun Anak-Anak Colorful** — Responsif di HP, tablet, dan desktop.
- **Tanpa Login, Langsung Start** — Cukup ganti nama panggilan opsional di pojok kanan atas untuk Papan Juara.
- **👥 Mode Multiplayer (2 Pilihan — Siap GitHub Pages Tanpa Database!)**:
  - **🎮 Duel 1 Perangkat (2–4 Pemain / Tim Kelas)**: Bergantian giliran dengan layar persiapan, paket soal adil yang sama, skor langsung, dan Podium Juara (🥇🥈🥉).
  - **🌐 Duel Online (Room Kode P2P WebRTC)**: Buat Room (kode 5 karakter + link undangan `?room=XXXXX`), gabung dari HP/laptop berbeda hingga 4 pemain, main serentak dengan Live Scoreboard & Podium real-time!
- **37 Surah Juz 30 Lengkap** — Urutan belajar default dari QS. An-Nas (114) ke QS. An-Naba' (78), lengkap dengan pencarian cepat.
- **3 Tingkat Kesulitan**:
  - 🌱 **Mudah**: 3–4 potongan, timer 90 detik/soal, 3 petunjuk, terjemahan tampil, audio bebas.
  - 🌟 **Lumayan**: 5–6 potongan, timer 60 detik/soal, 2 petunjuk, audio maks 2x/soal, tombol lihat arti.
  - 🔥 **Sulit Banget**: 7–10 potongan / gabungan ayat pendek, timer 40 detik/soal, 1 petunjuk, tanpa terjemahan saat menyusun.
- **Interaksi Ganda RTL (Kanan-ke-Kiri)**: Mendukung **Drag-and-Drop** (mouse & layar sentuh) sekaligus **Tap-to-Place** ramah anak SD.
- **Audio Murottal Syaikh Mishary Rashid Alafasy** + Efek suara kartun Web Audio API.
- **Papan Juara (Leaderboard) & Progres Lokal** tersimpan otomatis di `localStorage` perangkat.

## 📚 Sumber Rujukan Al-Qur'an & Integritas Data
Seluruh teks Al-Qur'an diimpor secara programatik ke `data/juz30.json` dan telah melewati uji integritas *round-trip* 100% (564 ayat) — **tidak pernah ditulis atau diubah oleh AI generatif**:
- **Teks Arab**: Tanzil Uthmani via AlQuran.cloud API (`quran-uthmani`).
- **Terjemahan Indonesia**: Kementerian Agama RI via AlQuran.cloud API (`id.indonesian`).
- **Audio Murottal**: Syaikh Mishary Rashid Alafasy (Islamic Network CDN & EveryAyah 128kbps).

## 🚀 Cara Menjalankan & Deploy ke GitHub Pages
### 1. Menjalankan Secara Lokal
Karena aplikasi memuat file `data/juz30.json` dengan `fetch()`, jalankan lewat web server statis apa pun di folder `sambung-ayat`:
```bash
npx serve .
```
Lalu buka alamat lokal yang ditampilkan di browser.

### 2. Deploy ke Public GitHub Pages
1. Unggah isi folder `sambung-ayat/` ke repositori GitHub publik Anda.
2. Buka **Settings -> Pages** di repositori GitHub.
3. Pada **Source**, pilih branch `main` dan folder `/ (root)` (atau `/sambung-ayat` jika diletakkan di subfolder).
4. Simpan, lalu buka URL GitHub Pages Anda. Semua path menggunakan URL relatif (`./...`) sehingga langsung berjalan mulus.

## 📜 Lisensi Pemakaian (Gratis untuk Pendidikan)
Aplikasi ini **100% gratis digunakan dan dibagikan untuk keperluan pendidikan non-komersial** (SD/MI, SMP/MTs, TPQ/TPA, madrasah, pesantren, dan keluarga) dengan mencantumkan kredit **Created By Santridev.com**. Detail lengkap tersedia di [LICENSE.md](./LICENSE.md).

