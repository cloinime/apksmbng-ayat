# Perencanaan Aplikasi: SambungAyat (Game Puzzle Sambung Ayat Interaktif)

Dokumen ini merupakan rancangan lengkap sistem, gameplay, UI/UX, struktur data, database, arsitektur teknis, tata kelola teks Al-Qur'an, pengujian, serta roadmap pengembangan untuk aplikasi edukasi **SambungAyat**.

> [!NOTE]
> **Keputusan Proyek Telah Ditetapkan & Disetujui.** Aplikasi dibangun sebagai **Web Native (HTML5, CSS3, Vanilla JavaScript)** tanpa database server, menggunakan file JSON terverifikasi (`data/juz30.json`), bergaya **Kartun Anak Colorful**, **Tanpa Login (Langsung Start)**, dilengkapi **Audio Murottal Mishary Rashid Alafasy**, Timer, Petunjuk (*Hint*), Terjemahan, dan Leaderboard lokal, siap di-deploy ke **GitHub Pages**.

---

## 0. Ringkasan Konteks Proyek (Final)

| Parameter | Keputusan Final |
| :--- | :--- |
| **Nama Aplikasi** | **SambungAyat** |
| **Target Pengguna** | Anak SD/MI kelas 1–6 (±6–12 tahun) dan SMP/MTs kelas 7–9 (±12–15 tahun) |
| **Platform** | Web Responsive (optimal di mobile & tablet, kompatibel desktop) |
| **Cakupan Surah Awal** | Juz 30 (37 surah: QS. An-Naba' [78] s.d. QS. An-Nas [114]) |
| **Tingkat Kesulitan / Level** | 3 tingkat: **Mudah**, **Lumayan**, **Sulit Banget** |
| **Gaya Visual** | **Kartun Anak-Anak Colorful** |
| **Sistem Akun** | **Tanpa Login, Langsung Start** (nama panggilan opsional untuk papan skor) |
| **Koneksi & Hosting** | **Online Web Static (GitHub Pages)**, tanpa database server, data berbasis **file JSON** |
| **Teknologi** | **Web Native** (HTML5 + CSS3 + Vanilla JavaScript) |
| **Fitur Tambahan Prioritas** | **Audio Murottal (Mishary Rashid Alafasy)**, **Timer**, **Petunjuk (*Hint*)**, **Leaderboard (Lokal)**, Terjemahan Indonesia |

---

## 1. Ringkasan Produk

### 1.1 Tujuan Aplikasi
Menyediakan media belajar berbasis permainan web yang interaktif, menyenangkan, dan akurat untuk melatih hafalan (tahfidz), ketelitian urutan lafaz, serta pemahaman dasar Al-Qur'an (khususnya Juz 30) bagi siswa SD/MI dan SMP/MTs.

### 1.2 Masalah yang Diselesaikan
1. **Kejenuhan metode muraja'ah konvensional**: Siswa usia SD–SMP sering merasa bosan saat mengulang hafalan hanya melalui pembacaan berulang atau lembar kerja statis.
2. **Kesulitan mengingat urutan antar frasa dan antar ayat**: Banyak penghafal pemula hafal potongan bunyi ayat, tetapi sering tertukar urutan frasa atau bingung menyambung ayat berikutnya (terutama ayat-ayat yang mirip ujungnya / *mutasyabihat*).
3. **Kurangnya umpan balik instan saat belajar mandiri**: Saat belajar di rumah tanpa didampingi guru/orang tua, siswa kesulitan mengetahui secara langsung bagian mana dari susunan ayat yang salah.
4. **Hambatan akses perangkat**: Aplikasi berbasis instalasi native sering terkendala memori HP orang tua/siswa atau variasi sistem operasi di sekolah. Format **Web Responsive** memungkinkan akses langsung via browser di HP maupun tablet.

### 1.3 Target Pengguna dan Karakteristiknya
Karena rentang usia pengguna cukup lebar (6–15 tahun), rancangan harus mengakomodasi dua segmen utama:
- **Segmen A — SD/MI Kelas 1–6 (6–12 tahun)**: Membutuhkan tombol besar yang ramah jari anak, instruksi visual singkat (minim teks panjang), dukungan audio murottal agar anak yang belum lancar membaca tetap terbantu, serta umpan balik positif yang memotivasi (bintang, pujian lembut).
- **Segmen B — SMP/MTs Kelas 7–9 (12–15 tahun)**: Membutuhkan tampilan yang tidak terasa "terlalu kekanak-kanakan", tantangan yang lebih serius (level *Sulit Banget*, timer opsional, akurasi, dan progres capaian/badge).

### 1.4 Manfaat Utama
- **Bagi Siswa**: Muraja'ah Juz 30 terasa seperti bermain puzzle; melatih fokus, ketelitian harakat, dan daya ingat urutan ayat.
- **Bagi Guru PAI / Tahfidz / MPI**: Media pendamping latihan kelas yang bisa dibuka bersama di tablet/HP atau diberikan sebagai tugas latihan mandiri.
- **Bagi Orang Tua**: Alternatif *screen time* yang aman, edukatif, dan terarah.

### 1.5 Keunikan Aplikasi (*Unique Value Proposition*)
- **Fokus penuh pada tata bahasa visual Arab (RTL)**: Interaksi drag-and-drop disusun khusus untuk arah baca kanan-ke-kiri (*Right-to-Left*) sehingga tidak membingungkan kebiasaan membaca mushaf.
- **Akurasi teks berbasis sumber terverifikasi**: Teks Arab, harakat, dan batas potongan mengikuti kaidah mushaf resmi, bukan hasil pemotongan sembarangan.
- **Interaksi ganda (*Drag-and-Drop* + *Tap-to-Place*)**: Memudahkan pengguna layar kecil maupun anak kelas 1–3 SD yang kesulitan menyeret objek sambil menggulir layar.

---

## 2. Konsep Gameplay

### 2.1 Aturan Main Inti (Mode MVP: Susun Potongan Ayat)
1. Setiap sesi permainan terdiri dari **satu rangkaian soal** dari surah dan level yang dipilih (misalnya 3–7 soal ayat per sesi, bergantung pada jumlah ayat surah dan level).
2. Pada setiap soal, satu ayat (atau pasangan ayat pada level tinggi) dipecah menjadi beberapa **potongan kartu ayat** yang diacak posisinya di area **Bank Potongan**.
3. Pemain menyusun potongan tersebut ke **Area Jawaban** secara berurutan dari **kanan ke kiri (RTL)** sesuai urutan asli mushaf.
4. Pemain dapat menukar posisi kartu di Area Jawaban atau mengembalikan kartu ke Bank Potongan sebelum menekan tombol **Periksa Jawaban**.

### 2.2 Alur Satu Sesi Permainan
1. Pemain memilih **Mode** -> **Surah (Juz 30)** -> **Level (Mudah / Lumayan / Sulit Banget)**.
2. Layar Puzzle memuat soal ke-1 dari N, menampilkan identitas surah, nomor ayat (opsional sesuai level), terjemahan (sebagai konteks belajar atau disembunyikan di level sulit), tombol audio murottal (bila diaktifkan), dan potongan ayat acak.
3. Pemain memindahkan potongan dari Bank Potongan ke slot Area Jawaban (via drag-and-drop atau ketuk).
4. Setelah seluruh slot terisi, tombol **Periksa Jawaban** aktif.
5. Sistem memvalidasi urutan ID potongan terhadap urutan kunci jawaban.
6. Umpan balik ditampilkan:
   - **Jika benar**: Animasi sukses + efek suara positif + tampilkan ayat utuh yang benar beserta terjemahan dan tombol putar audio ayat lengkap, lalu tombol **Lanjut**.
   - **Jika salah**: Kartu yang posisinya keliru ditandai (warna lembut/getar halus tanpa menghukum berlebihan). Pemain dapat memperbaiki susunan (mengurangi bonus akurasi) hingga benar atau hingga batas percobaan habis (pada level tinggi).
7. Setelah semua soal selesai (atau waktu habis pada mode/level bertimer), tampil **Halaman Hasil Permainan** berisi total skor, bintang (0–3), ringkasan akurasi, dan penyimpanan progres.

### 2.3 Kondisi Menang dan Kalah
- **Menang / Lulus Level**:
  - Menyelesaikan seluruh soal dalam sesi sebelum timer habis (jika timer aktif) dan mencapai skor minimal kelulusan (minimal **1 bintang**, misal >= 60% akurasi/skor).
- **Belum Lulus / Kalah (Perlu Mengulang)**:
  - Waktu sesi habis sebelum seluruh soal terjawab (khusus level/mode yang menggunakan timer), **atau**
  - Nyawa/kesempatan salah habis (opsional untuk level *Sulit Banget*), **atau**
  - Skor akhir di bawah ambang kelulusan 1 bintang.
  - *Catatan UX anak*: Hindari label keras seperti "KAMU GAGAL/KALAH"; gunakan bahasa yang menyemangati seperti **"Yuk Coba Lagi!"** atau **"Sedikit Lagi Hafal!"**.

### 2.4 Mekanisme Drag-and-Drop (Mobile & Tablet Friendly)
1. **Drag-and-Drop Langsung**: Pengguna menekan dan menahan kartu potongan (pointer/touch event), menyeret ke slot target di Area Jawaban. Slot target menampilkan *highlight* saat kartu melayang di atasnya.
2. **Tap-to-Place (Fallback Wajib di Mobile)**: Mengetuk kartu di Bank Potongan otomatis memindahkannya ke slot kosong paling kanan (urutan RTL berikutnya). Mengetuk kartu yang sudah berada di Area Jawaban akan mengembalikannya ke Bank Potongan.
3. **Swap / Reorder**: Menyeret kartu ke slot yang sudah terisi akan menukar posisi kedua kartu atau menggeser kartu lama kembali ke Bank Potongan secara mulus.
4. **Anti-Scroll Conflict**: Area kartu menggunakan pengaturan sentuh (`touch-action: none` pada elemen drag handle) agar layar tidak ikut tergulir secara tidak sengaja saat menyeret di HP.

### 2.5 Validasi Jawaban
- Validasi **tidak** menggunakan perbandingan string mentah yang rentan perbedaan karakter Unicode/harakat, melainkan membandingkan **array urutan `piece_id` / `urutan_benar`**.
- **Pengecualian potongan identik (lafaz berulang dalam satu ayat)**: Jika satu ayat memiliki dua potongan teks Arab yang persis sama (misal kata berulang), validator memeriksa kesesuaian *teks terverifikasi* pada posisi slot tersebut agar pemain tidak disalahkan hanya karena menukar dua kartu yang tulisannya identik.
- **Aturan urutan array**: Indeks `0` selalu mewakili potongan **pertama (paling kanan pada tampilan RTL)** hingga indeks `n-1` (paling kiri).

### 2.6 Umpan Balik (*Feedback*)
- **Visual**: Hijau zamrud lembut untuk posisi benar, kuning/oranye hangat untuk posisi yang perlu diperbaiki (hindari merah tajam yang menakutkan anak SD), serta indikator nomor urutan kecil (`1`, `2`, `3` dari kanan ke kiri) untuk membantu orientasi RTL.
- **Audio**: Efek suara klik lembut saat kartu ditempatkan, nada ceria saat benar, bunyi lembut saat keliru, serta pemutaran audio murottal ayat lengkap setelah jawaban benar.
- **Edukatif**: Setelah benar, tampilkan ayat lengkap dalam bentuk mushaf utuh + terjemahan Indonesia agar pemain melihat bentuk asli ayat secara utuh (bukan hanya potongan terpisah).

---

## 3. Mode Permainan dan Prioritas MVP

| Mode Permainan | Deskripsi & Cara Bermain | Contoh Konkret (Juz 30) | Prioritas |
| :--- | :--- | :--- | :--- |
| **1. Susun Potongan Ayat** | Satu ayat dipecah menjadi 3–8 potongan acak. Pemain menyusun kembali menjadi urutan ayat yang benar dari kanan ke kiri (RTL). | Surah Al-Ikhlas ayat 1 dipecah menjadi 4 kartu (`قُلْ`, `هُوَ`, `اللَّهُ`, `أَحَدٌ`) lalu disusun ulang ke slot 1–4. | **Wajib (MVP — Versi 1)** |
| **2. Sambung Ayat Berikutnya** | Aplikasi menampilkan satu ayat (beserta audio opsional), lalu pemain memilih kelanjutan ayat berikutnya dari 3–4 pilihan kartu ayat. | Ditampilkan QS. An-Nas ayat 1, pemain memilih ayat 2 di antara 4 pilihan ayat dari surah yang sama atau surah lain yang mirip. | **Tahap Lanjutan (Versi 2)** |
| **3. Lengkapi Ayat** | Satu ayat ditampilkan utuh tetapi 1–2 frasa di tengah/akhir dikosongkan. Pemain menarik potongan yang tepat dari pilihan (termasuk pengecoh) untuk mengisi bagian kosong. | QS. Al-Falaq ayat 2 dengan 1 bagian kosong di tengah; pemain memilih potongan benar dari 3 opsi (1 benar, 2 pengecoh). | **Tahap Lanjutan (Versi 2)** |
| **4. Tantangan Waktu (*Time Attack*)** | Pemain menyelesaikan rangkaian soal campuran dari beberapa surah Juz 30 dalam batas waktu global (misal 90 atau 120 detik) untuk mengejar skor tertinggi dan streak. | 10 soal acak dari surah-surah pendek Juz 30 dalam 120 detik; setiap jawaban benar menambah +5 detik bonus. | **Tahap Lanjutan (Versi 2/3)** |

### Alasan Penetapan Prioritas MVP
Fokus versi pertama pada **Mode Susun Potongan Ayat** memungkinkan tim menyelesaikan fondasi tersulit terlebih dahulu: rendering teks Arab RTL yang akurat, interaksi drag-and-drop/tap yang mulus di mobile & tablet, verifikasi konten Juz 30, dan sistem penilaian. Setelah mekanik inti teruji pada siswa SD/SMP, tiga mode lainnya dapat dibangun di atas struktur data ayat yang sama tanpa merombak ulang database.

---

## 4. Daftar Fitur

| Kelompok | Nama Fitur | Deskripsi Singkat | Prioritas |
| :--- | :--- | :--- | :--- |
| **Pemain** | Pilih Surah Juz 30 & Level | Memilih surah dari daftar Juz 30 (terurut dari An-Nas ke An-Naba' atau sebaliknya) dan memilih level Mudah / Lumayan / Sulit Banget. | **Wajib (MVP)** |
| **Pemain** | Puzzle Drag-and-Drop & Tap-to-Place | Menyusun potongan ayat secara RTL dengan sentuhan seret atau ketuk. | **Wajib (MVP)** |
| **Pemain** | Acak Potongan & Reset Jawaban | Mengacak urutan awal potongan (dijamin tidak langsung sama dengan jawaban benar) dan tombol reset untuk mengosongkan slot. | **Wajib (MVP)** |
| **Pemain** | Periksa Jawaban & Umpan Balik | Memvalidasi susunan, memberi penanda benar/perlu diperbaiki, skor, dan bintang. | **Wajib (MVP)** |
| **Pemain** | Profil & Autentikasi (Login) | Pendaftaran/login akun siswa untuk menyimpan progres lintas perangkat. | **Tahap Berikutnya** *(atau Wajib jika user memilih Login)* |
| **Pemain** | Leaderboard (Papan Peringkat) | Peringkat skor mingguan/per kelas/global (harus memperhatikan privasi nama anak). | **Opsional / Tahap Berikutnya** |
| **Pemain** | Pencapaian (*Badges / Achievements*) | Lencana motivasi seperti "Hafal 5 Surah", "Tanpa Petunjuk", "Bintang Penuh Al-Ikhlas". | **Tahap Berikutnya** |
| **Pembelajaran** | Tampilan Ayat Utuh & Terjemahan | Menampilkan bentuk utuh ayat dengan harakat lengkap + terjemahan Indonesia setelah jawaban benar. | **Wajib (MVP)** |
| **Pembelajaran** | Sistem Petunjuk (*Hint*) | Menempatkan 1 potongan yang tepat ke slot yang benar atau menyorot posisi potongan berikutnya (dibatasi kuota & ada pengurangan poin). | **Wajib (MVP)** |
| **Pembelajaran** | Audio Murottal Per Ayat | Memutar bacaan murottal ayat yang terverifikasi (sebagai bantuan dengar atau konfirmasi setelah benar). | **Wajib (MVP)** *(bisa bertahap untuk surah awal dulu)* |
| **Pembelajaran** | Mode Latihan Tanpa Timer | Opsi belajar santai tanpa tekanan waktu (default pada level *Mudah*, terutama bagi SD kelas 1–3). | **Wajib (MVP)** |
| **Pembelajaran** | Riwayat & Statistik Progres | Melihat surah mana saja yang sudah dikuasai, jumlah bintang per level, dan ayat yang sering salah. | **Wajib (MVP — versi ringkas)** / **Tahap Berikutnya (analitik detail)** |
| **Pengaturan** | Kontrol Suara (Murottal & SFX) | Sakelar menyalakan/mematikan efek suara game dan volume murottal secara terpisah. | **Wajib (MVP)** |
| **Pengaturan** | Ukuran Huruf Arab | Pilihan ukuran font Arab (Normal / Besar / Sangat Besar) agar nyaman di layar HP kecil maupun untuk anak SD. | **Wajib (MVP)** |
| **Pengaturan** | Tampilkan/Sembunyikan Terjemahan | Mengatur apakah terjemahan tampil saat bermain sebagai bantuan konteks (khususnya level Mudah/Lumayan). | **Wajib (MVP)** |
| **Pengaturan** | Reset Progres Lokal | Menghapus data permainan di perangkat (dengan konfirmasi ganda agar anak tidak salah tekan). | **Wajib (MVP)** |
| **Pengaturan** | Ganti Tema / Mode Gelap | Pilihan tema terang/gelap atau tampilan ramah anak vs minimalis SMP. | **Opsional** |
| **Admin / Konten** | Impor & Verifikasi Bank Konten | Tool/dashboard untuk mengimpor dataset terverifikasi, mengatur potongan puzzle, pratinjau RTL, dan menandai status "Terverifikasi". | **Tahap Berikutnya** *(di MVP cukup file JSON terverifikasi + skrip validasi)* |
| **Admin / Konten** | Manajemen Pengguna & Laporan Kelas | Melihat perkembangan siswa dalam satu kelas/sekolah (relevan jika dipakai di lingkungan sekolah/madrasah). | **Opsional** |

---

## 5. Struktur Halaman dan UI/UX

### 5.1 Daftar Halaman dan Aksi Utama

| No | Halaman | Isi Utama | Aksi Pengguna | Catatan UI/UX (Mobile, Tablet, RTL) |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Splash Screen** | Logo *SambungAyat*, tagline singkat Islami, indikator muat aset (font Arab & data lokal). | Otomatis masuk ke Onboarding (kunjungan pertama) atau Menu Utama (kunjungan berikutnya). | Durasi maksimal 1,5–2 detik; pastikan font Arab selesai dimuat (*preload*) sebelum masuk puzzle. |
| 2 | **Onboarding / Petunjuk** | 3 slide ilustrasi singkat: (1) Pilih surah & level, (2) Susun potongan dari **kanan ke kiri**, (3) Dapatkan bintang & dengarkan murottal. | Geser (*swipe*) slide, tombol **Lewati**, tombol **Mulai Bermain**. | Gunakan animasi visual panah kanan-ke-kiri agar anak SD kelas 1 langsung paham tanpa banyak membaca. |
| 3 | **Menu Utama** | Logo & sapaan pengguna, kartu ringkasan progres (total bintang & surah selesai), tombol besar **Mulai Bermain**, tombol **Progres**, tombol **Pengaturan**, tombol **Panduan**. | Navigasi ke Pilih Mode (atau langsung Pilih Surah di MVP), Progres, Pengaturan, Bantuan. | Tombol utama berukuran minimal `48x48 px` (target sentuh ramah jari anak); hierarki visual bersih. |
| 4 | **Pilih Mode** | Daftar 4 kartu mode permainan. Pada MVP, *Susun Potongan Ayat* aktif; 3 mode lain dapat ditandai *"Segera Hadir"* (atau disembunyikan agar tidak mengecewakan anak). | Memilih mode permainan atau kembali ke Menu Utama. | Jika MVP hanya 1 mode, halaman ini bisa dilompati langsung ke Pilih Surah, lalu diaktifkan saat mode ke-2 hadir. |
| 5 | **Pilih Surah (Juz 30)** | Daftar 37 surah Juz 30 (tampilan kartu grid 1–2 kolom di HP, 3–4 kolom di tablet). Tiap kartu memuat: nomor surah, nama Latin & Arab, jumlah ayat, perolehan bintang (0–9 bintang untuk 3 level), dan bilah pencarian/filter urutan (Dari An-Nas / Dari An-Naba'). | Cari surah, ubah urutan, ketuk kartu surah untuk masuk ke Pilih Level. | Urutan default disarankan **dari QS. An-Nas (114) mundur ke QS. An-Naba' (78)** karena siswa SD/SMP umumnya menghafal dari surah terpendek lebih dulu. |
| 6 | **Pilih Level** | Info surah terpilih + 3 kartu level: **Mudah**, **Lumayan**, **Sulit Banget**. Menampilkan aturan singkat (jumlah potongan, timer, bintang terbaik, status terkunci/terbuka). | Memilih level yang terbuka untuk memulai sesi, atau kembali ke Pilih Surah. | Tampilkan alasan jelas jika level masih terkunci (misal: *"Selesaikan level Mudah minimal 1 bintang untuk membuka"*). |
| 7 | **Layar Puzzle (Inti)** | **Header**: tombol keluar/jeda, nama surah & nomor ayat, progres soal (`2/5`), skor sementara, timer (jika aktif).<br>**Area Konteks**: tombol Putar Audio Murottal, tombol Petunjuk (*Hint* + sisa kuota), terjemahan (jika aktif).<br>**Area Jawaban (RTL)**: slot bernomor kanan-ke-kiri.<br>**Bank Potongan**: kartu potongan ayat acak.<br>**Footer**: tombol Reset & tombol **Periksa Jawaban**. | Drag-and-drop atau tap potongan, tukar posisi, putar audio, gunakan petunjuk, reset, periksa jawaban, jeda/keluar. | **Krusial**: Seluruh area teks Arab wajib menggunakan atribut `dir="rtl"` dan `lang="ar"`. Hindari *overflow* horizontal yang menyembunyikan kartu; gunakan layout fleksibel (*flex-wrap* RTL) dengan ukuran huruf Arab cukup besar dan jarak baris (`line-height: 2.0–2.4`) agar harakat tidak terpotong. |
| 8 | **Hasil Permainan** | Animasi perolehan 0–3 bintang, skor akhir + rincian (skor dasar, bonus, penalti petunjuk), akurasi, waktu tempuh, pesan motivasi Islami. | Tombol **Main Lagi**, tombol **Level Berikutnya** (jika terbuka), tombol **Pilih Surah Lain**, tombol **Menu Utama**. | Bila pemain belum lulus, tampilkan daftar ayat yang sempat salah agar bisa dilihat kembali ayat benarnya. |
| 9 | **Halaman Progres** | Total bintang terkumpul, persentase penyelesaian Juz 30, jumlah surah tuntas, daftar progres per surah, dan daftar lencana/pencapaian (tahap lanjutan). | Melihat detail per surah, melompat langsung untuk mengulang surah yang belum penuh bintangnya. | Gunakan grafik progres visual sederhana (progress bar & ikon bintang) yang mudah dipahami siswa SD. |
| 10 | **Pengaturan** | Pengaturan suara (SFX & Murottal), ukuran teks Arab (dengan pratinjau langsung), tampilkan terjemahan, mode bantuan nomor slot RTL, panduan singkat, tentang aplikasi & sumber rujukan Al-Qur'an, reset progres lokal. | Mengubah toggle/slider (langsung tersimpan), membuka modal sumber rujukan, reset progres. | Cantumkan secara transparan sumber teks Al-Qur'an dan qari audio murottal pada bagian *Tentang & Sumber Rujukan*. |
| 11 | **Halaman Admin (Opsional / Tahap Lanjutan)** | Dashboard pengelolaan konten surah/ayat, editor pemotongan puzzle dengan pratinjau RTL real-time, status verifikasi (`draft` / `verified`), unggah/tautan audio. | Tambah/edit konfigurasi potongan, uji coba pratinjau, setujui verifikasi. | Hanya diperlukan jika konten dikelola secara dinamis via backend; tidak dibuka untuk publik/siswa. |

---

## 6. Level dan Penilaian

### 6.1 Tabel Konfigurasi Level

| Parameter | Level 1: **Mudah** | Level 2: **Lumayan** | Level 3: **Sulit Banget** |
| :--- | :--- | :--- | :--- |
| **Target Utama** | Anak SD kelas 1–3 / hafalan awal | Anak SD kelas 4–6 / muraja'ah rutin | Anak SMP kelas 7–9 / uji ketelitian hafalan |
| **Jumlah Potongan per Soal** | 3–4 potongan (berbasis frasa pendek / kata) | 5–6 potongan | 7–10 potongan (atau gabungan 2 ayat pendek sekaligus) |
| **Jumlah Soal per Sesi** | 3–5 ayat (menyesuaikan panjang surah) | 4–6 ayat | 5–8 ayat (atau seluruh ayat pada surah pendek <= 8 ayat) |
| **Timer** | **Nonaktif** (tanpa batas waktu agar anak tidak panik) | **Aktif** (longgar: misal 45–60 detik per soal) | **Aktif** (ketat: misal 30–40 detik per soal) |
| **Tampilkan Terjemahan** | Ya (default aktif, bisa dimatikan di pengaturan) | Opsional (tersembunyi di balik tombol bantuan) | Tidak ditampilkan saat menyusun (tampil setelah benar) |
| **Audio Murottal Saat Menyusun** | Boleh diputar bebas | Maksimal 2 kali per soal | Nonaktif saat menyusun (hanya diputar setelah benar) |
| **Kuota Petunjuk (*Hint*)** | 3 kali per sesi | 2 kali per sesi | 1 kali per sesi |
| **Batas Kesalahan Periksa** | Tidak terbatas (bebas memperbaiki) | Maksimal 3 kali salah per soal | Maksimal 2 kali salah per soal |
| **Skor Dasar per Soal Benar** | 100 poin | 150 poin | 200 poin |
| **Bonus Benar Percobaan Pertama** | +20 poin / soal | +30 poin / soal | +50 poin / soal |
| **Bonus Kecepatan** | Tidak ada (tanpa timer) | +1 poin per sisa detik (maks +30/soal) | +2 poin per sisa detik (maks +50/soal) |
| **Penalti Petunjuk (*Hint*)** | -15 poin per penggunaan | -25 poin per penggunaan | -40 poin per penggunaan |
| **Penalti Salah Cek** | -10 poin per salah (skor soal min. 40) | -20 poin per salah (skor soal min. 50) | -35 poin per salah (skor soal min. 60) |
| **Aturan Pembukaan Level** | **Terbuka sejak awal** untuk surah yang tersedia | Terbuka setelah lulus Level **Mudah** pada surah yang sama (min. 1 bintang) | Terbuka setelah lulus Level **Lumayan** pada surah yang sama (min. 2 bintang) |

> [!NOTE]
> Untuk ayat yang sangat pendek (contoh: QS. An-Nasr atau ayat 2–3 kata seperti `وَالْفَجْرِ` atau `ثُمَّ كَلَّا سَيَعْلَمُونَ`), jumlah potongan tidak boleh dipaksakan melebihi jumlah kata! Pada kasus ayat 1–2 kata, pada level *Lumayan* dan *Sulit Banget*, sistem dapat **menggabungkan 2–3 ayat berurutan** dalam satu soal puzzle agar tantangan tetap bermakna tanpa memotong kata di tengah.

### 6.2 Aturan Penentuan Bintang (Per Sesi)
Perhitungan bintang menggunakan rasio skor akhir terhadap skor maksimal standar (skor dasar + bonus percobaan pertama):
- **3 Bintang** : Skor >= 90% dan tanpa kehabisan nyawa/waktu.
- **2 Bintang** : Skor 75% – 89%.
- **1 Bintang (Lulus)** : Skor 60% – 74%.
- **0 Bintang (Belum Lulus)** : Skor < 60% atau waktu/kesempatan habis sebelum sesi tuntas.

### 6.3 Aturan Progres Surah
- **Opsi A (Terbuka Bebas — Direkomendasikan untuk Pendidikan)**: Semua 37 surah Juz 30 terbuka di level **Mudah**, sehingga siswa bisa langsung berlatih surah yang sedang diajarkan guru di sekolah hari itu; penguncian hanya berlaku secara bertingkat pada level (`Mudah` -> `Lumayan` -> `Sulit Banget`) di tiap surah.
- **Opsi B (Berurutan / Linear)**: Hanya surah awal (misal An-Nas, Al-Falaq, Al-Ikhlas) yang terbuka, lalu surah berikutnya terbuka setelah surah sebelumnya lulus minimal 1 bintang.
*(Keputusan Opsi A vs B dicantumkan di Bagian 16 untuk Anda pilih.)*

---

## 7. Data dan Konten

### 7.1 Cakupan Konten Juz 30
- **37 Surah**: Nomor surah 78 (An-Naba') hingga 114 (An-Nas), total **564 ayat**.
- **Metadata Surah**: `nomor_surah`, `nama_latin`, `nama_arab`, `arti_nama`, `jumlah_ayat`, `kategori_turun` (Makkiyah/Madaniyah), `urutan_belajar` (1 untuk An-Nas s.d. 37 untuk An-Naba').
- **Data Ayat**: `nomor_ayat`, `teks_arab` (rasm standar yang konsisten di seluruh aplikasi, misal Rasm Utsmani Kemenag RI / Tanzil Uthmani), `terjemahan_id`, `sumber_teks`, `versi_sumber`, `status_verifikasi`.
- **Data Potongan Puzzle (`puzzle_pieces`)**: Setiap konfigurasi puzzle menyimpan daftar potongan ayat yang sudah dipotong berdasarkan batas kata/frasa yang aman, beserta `urutan_benar` (1, 2, 3, ...).
- **Data Audio Murottal**: Berkas audio per ayat (format `.mp3` atau `.opus` ringan untuk web) dengan metadata qari, sumber, dan lisensi.

### 7.2 Aturan Pemotongan Ayat (*Chunking Rules*)
1. **Dilarang keras memotong di tengah kata**: Potongan hanya boleh memisah di batas spasi antar kata (atau antar frasa pendek pada ayat panjang).
2. **Menjaga kesatuan tanda baca & harakat**: Setiap harakat, tasydid, mad, dan tanda waqaf harus tetap melekat pada kata asalnya sesuai sumber teks resmi.
3. **Menjaga huruf *wawu athaf* (`وَ`) atau partikel pendek**: Jika kata sangat pendek (misal `فِي`, `مِنْ`, `عَلَى`, `لَا`), sebaiknya digabungkan dengan kata sesudahnya pada level Mudah agar kartu tidak terlalu kecil/sepele, namun tetap diperbolehkan sebagai potongan terpisah pada level *Sulit Banget* sepanjang merupakan kata utuh menurut kaidah bahasa Arab.
4. **Verifikasi gabung balik (*Round-Trip Check*)**: Gabungan seluruh `teks_potongan` berdasarkan `urutan_benar` (dipisah spasi) **wajib 100% sama persis (karakter demi karakter)** dengan `teks_arab` asli pada tabel `verses`. Pemeriksaan ini harus dijalankan secara otomatis lewat skrip validasi sebelum rilis.

### 7.3 Alur Verifikasi Konten (SOP 4 Tahap)
1. **Tahap 1 — Impor dari Sumber Tepercaya**: Ambil teks Arab dan terjemahan secara programatik dari sumber resmi (misal API/dataset resmi LPMQ Kementerian Agama RI atau Tanzil.net / Quran.com API). Jangan mengetik ulang manual atau meminta AI menuliskan ayat.
2. **Tahap 2 — Penyusunan Konfigurasi Potongan**: Buat konfigurasi pemotongan ayat untuk tiap level (*Mudah*, *Lumayan*, *Sulit Banget*) dan jalankan validasi otomatis (*round-trip check*) bahwa gabungan potongan = teks asli 100%.
3. **Tahap 3 — Audit Manusia (Penelaah Al-Qur'an / Guru Tahfidz)**: Tinjau hasil tampilan di browser (Chrome/Safari mobile & desktop) untuk memastikan tidak ada harakat bertumpuk, huruf terputus, atau urutan RTL terbalik.
4. **Tahap 4 — Penguncian Data (*Content Freeze*)**: Tandai `status_verifikasi = 'verified'`, catat `verified_by` dan `verified_at`, lalu simpan checksum file konten agar tidak berubah tanpa sengaja saat pengembangan fitur.

---

## 8. Rancangan Database

Database dipisahkan secara tegas menjadi **5 domain data** agar rapi, aman, dan mudah dikembangkan. Skema berikut dirancang berbasis relasional (PostgreSQL/SQLite), dan struktur JSON/IndexedDB untuk mode offline menggunakan nama entitas dan kolom yang sama agar sinkronisasi mudah dilakukan.

### 8.1 Domain 1: Konten Al-Qur'an (Read-Only bagi Pemain)

#### Tabel `surahs`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY` | ID internal surah |
| `nomor_surah` | `SMALLINT` | `UNIQUE, NOT NULL` | Nomor resmi mushaf (78–114 untuk Juz 30) |
| `nama_latin` | `VARCHAR(100)` | `NOT NULL` | Contoh: `Al-Ikhlas` |
| `nama_arab` | `VARCHAR(100)` | `NOT NULL` | Contoh: `الإخلاص` |
| `arti_nama` | `VARCHAR(120)` | `NOT NULL` | Contoh: `Memurnikan Keesaan Allah` |
| `jumlah_ayat` | `SMALLINT` | `NOT NULL` | Total ayat dalam surah |
| `juz` | `SMALLINT` | `NOT NULL` | Nilai `30` untuk cakupan awal |
| `urutan_belajar` | `SMALLINT` | `NOT NULL` | Urutan tampil (1 = An-Nas s.d. 37 = An-Naba') |

#### Tabel `verses`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY` | ID ayat |
| `surah_id` | `INTEGER` | `FOREIGN KEY -> surahs(id), NOT NULL` | Relasi ke surah |
| `nomor_ayat` | `SMALLINT` | `NOT NULL` | Nomor ayat dalam surah (`UNIQUE(surah_id, nomor_ayat)`) |
| `teks_arab` | `TEXT` | `NOT NULL` | Teks Arab berharakat penuh dari sumber resmi |
| `terjemahan_id` | `TEXT` | `NOT NULL` | Terjemahan Bahasa Indonesia resmi |
| `sumber_teks` | `VARCHAR(150)` | `NOT NULL` | Contoh: `LPMQ Kemenag RI / Tanzil Uthmani v1.1` |
| `sumber_terjemahan` | `VARCHAR(150)` | `NOT NULL` | Contoh: `Terjemahan Kemenag RI Edisi Penyempurnaan 2019` |
| `audio_url` | `VARCHAR(255)` | `NULL` | Path/URL berkas audio murottal ayat |
| `audio_qari` | `VARCHAR(100)` | `NULL` | Nama qari & sumber lisensi |
| `status_verifikasi` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'draft'` | `draft`, `reviewed`, `verified` |
| `verified_by` | `VARCHAR(100)` | `NULL` | Nama penelaah/guru verifikator |
| `verified_at` | `TIMESTAMP` | `NULL` | Waktu verifikasi |

#### Tabel `puzzles`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY` | ID soal puzzle |
| `surah_id` | `INTEGER` | `FOREIGN KEY -> surahs(id), NOT NULL` | Memudahkan query per surah |
| `verse_id` | `INTEGER` | `FOREIGN KEY -> verses(id), NOT NULL` | Ayat utama soal |
| `verse_end_id` | `INTEGER` | `FOREIGN KEY -> verses(id), NULL` | Diisi jika soal menggabungkan >1 ayat pendek |
| `mode_permainan` | `VARCHAR(30)` | `NOT NULL` | `susun_potongan`, `sambung_ayat`, `lengkapi_ayat`, `tantangan_waktu` |
| `level_kesulitan` | `VARCHAR(20)` | `NOT NULL` | `mudah`, `lumayan`, `sulit_banget` |
| `urutan_soal` | `SMALLINT` | `NOT NULL` | Urutan tampil soal dalam level tersebut |
| `batas_waktu_detik` | `SMALLINT` | `NULL` | `NULL` jika tanpa timer |
| `is_active` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Hanya soal terverifikasi yang diaktifkan |

#### Tabel `puzzle_pieces`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY` | ID potongan |
| `puzzle_id` | `INTEGER` | `FOREIGN KEY -> puzzles(id) ON DELETE CASCADE` | Relasi ke puzzle |
| `teks_potongan` | `TEXT` | `NOT NULL` | Teks potongan ayat (harus lolos *round-trip check*) |
| `urutan_benar` | `SMALLINT` | `NOT NULL` | Urutan benar mulai dari `1` (paling kanan RTL) |
| `is_distractor` | `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | `FALSE` di mode MVP; `TRUE` jika dipakai pengecoh di mode lanjutan |

### 8.2 Domain 2: Akun dan Preferensi

#### Tabel `users` *(digunakan jika memilih sistem Login; pada mode Tanpa Login cukup profil lokal di perangkat)*
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | ID unik pengguna |
| `nama_panggilan` | `VARCHAR(60)` | `NOT NULL` | Nama tampilan (hindari nama lengkap anak di publik) |
| `email` | `VARCHAR(120)` | `UNIQUE, NULL` | Email akun (atau email orang tua/sekolah) |
| `password_hash` | `VARCHAR(255)` | `NULL` | Hash password (Argon2/bcrypt), tidak pernah plaintext |
| `jenjang` | `VARCHAR(20)` | `NULL` | `SD_1_3`, `SD_4_6`, `SMP_7_9`, `UMUM` |
| `role` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'player'` | `player`, `verifier`, `admin` |
| `created_at` | `TIMESTAMP` | `NOT NULL` | Tanggal pembuatan akun |

#### Tabel `user_preferences`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `user_id` | `UUID` | `PRIMARY KEY, FOREIGN KEY -> users(id)` | 1-ke-1 dengan user |
| `sfx_enabled` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Efek suara game |
| `murottal_enabled` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Audio murottal |
| `arabic_font_size` | `VARCHAR(15)` | `NOT NULL, DEFAULT 'medium'` | `normal`, `large`, `xlarge` |
| `show_translation` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Tampilkan terjemahan di level Mudah |
| `updated_at` | `TIMESTAMP` | `NOT NULL` | Waktu pembaruan terakhir |

### 8.3 Domain 3: Sesi Permainan

#### Tabel `game_sessions`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | ID sesi permainan |
| `user_id` | `UUID` | `FOREIGN KEY -> users(id), NULL` | `NULL` jika guest/tanpa login |
| `surah_id` | `INTEGER` | `FOREIGN KEY -> surahs(id), NOT NULL` | Surah yang dimainkan |
| `mode_permainan` | `VARCHAR(30)` | `NOT NULL` | Mode sesi |
| `level_kesulitan` | `VARCHAR(20)` | `NOT NULL` | `mudah`, `lumayan`, `sulit_banget` |
| `total_skor` | `INTEGER` | `NOT NULL, DEFAULT 0` | Skor akhir sesi |
| `bintang_diperoleh` | `SMALLINT` | `NOT NULL, DEFAULT 0` | Nilai `0`–`3` |
| `jumlah_hint_dipakai` | `SMALLINT` | `NOT NULL, DEFAULT 0` | Total petunjuk dipakai |
| `durasi_detik` | `INTEGER` | `NOT NULL` | Lama sesi dalam detik |
| `status_sesi` | `VARCHAR(20)` | `NOT NULL` | `completed`, `failed_timeout`, `abandoned` |
| `played_at` | `TIMESTAMP` | `NOT NULL` | Waktu bermain |

### 8.4 Domain 4: Jawaban Pemain

#### Tabel `game_answers`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | ID catatan jawaban |
| `session_id` | `UUID` | `FOREIGN KEY -> game_sessions(id) ON DELETE CASCADE` | Relasi ke sesi |
| `puzzle_id` | `INTEGER` | `FOREIGN KEY -> puzzles(id), NOT NULL` | Soal yang dijawab |
| `jawaban_urutan_json` | `JSONB / TEXT` | `NOT NULL` | Array ID potongan sesuai susunan akhir pemain, misal `[101, 102, 103, 104]` |
| `jumlah_percobaan` | `SMALLINT` | `NOT NULL, DEFAULT 1` | Berapa kali menekan *Periksa Jawaban* |
| `hint_digunakan` | `SMALLINT` | `NOT NULL, DEFAULT 0` | Jumlah hint pada soal ini |
| `skor_soal` | `INTEGER` | `NOT NULL, DEFAULT 0` | Skor yang didapat pada soal ini |
| `is_correct` | `BOOLEAN` | `NOT NULL` | Status benar/salah akhir |
| `waktu_jawab_detik` | `SMALLINT` | `NOT NULL` | Durasi menjawab soal ini |

### 8.5 Domain 5: Progres dan Pencapaian

#### Tabel `user_progress`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | ID progres |
| `user_id` | `UUID` | `FOREIGN KEY -> users(id), NOT NULL` | Pemilik progres |
| `surah_id` | `INTEGER` | `FOREIGN KEY -> surahs(id), NOT NULL` | Surah |
| `level_kesulitan` | `VARCHAR(20)` | `NOT NULL` | Level (`UNIQUE(user_id, surah_id, level_kesulitan)`) |
| `is_unlocked` | `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | Status terbuka/terkunci |
| `best_score` | `INTEGER` | `NOT NULL, DEFAULT 0` | Skor tertinggi |
| `best_stars` | `SMALLINT` | `NOT NULL, DEFAULT 0` | Bintang tertinggi (`0`–`3`) |
| `play_count` | `INTEGER` | `NOT NULL, DEFAULT 0` | Frekuensi dimainkan |
| `updated_at` | `TIMESTAMP` | `NOT NULL` | Pembaruan terakhir |

#### Tabel `achievements` & `user_achievements`
| Tabel | Kolom Utama | Keterangan |
| :--- | :--- | :--- |
| `achievements` | `id` (PK), `kode` (UNIQUE), `nama_pencapaian`, `deskripsi`, `ikon_url`, `syarat_json` | Katalog lencana (misal `FIRST_WIN`, `NO_HINT_MASTER`, `JUZ30_5_SURAH`) |
| `user_achievements` | `id` (PK), `user_id` (FK), `achievement_id` (FK), `unlocked_at` | Riwayat pencapaian yang telah dibuka pengguna (`UNIQUE(user_id, achievement_id)`) |

### 8.6 Contoh Data Konkret

> [!WARNING]
> Contoh teks Arab di bawah hanya ilustrasi struktur skema. Pada implementasi nyata, seluruh teks `verses` dan `puzzle_pieces` **wajib diimpor langsung dari dataset resmi terverifikasi** (LPMQ Kemenag RI / Tanzil) dan lolos audit manusia.

**Contoh `surahs`**
| id | nomor_surah | nama_latin | nama_arab | arti_nama | jumlah_ayat | juz | urutan_belajar |
| :-: | :-: | :--- | :--- | :--- | :-: | :-: | :-: |
| 1 | 112 | Al-Ikhlas | الإخلاص | Memurnikan Keesaan Allah | 4 | 30 | 3 |

**Contoh `verses`**
| id | surah_id | nomor_ayat | teks_arab *(ilustrasi struktur)* | terjemahan_id | sumber_teks | status_verifikasi |
| :-: | :-: | :-: | :--- | :--- | :--- | :--- |
| 10 | 1 | 1 | `قُلْ هُوَ اللَّهُ أَحَدٌ` | Katakanlah (Nabi Muhammad), "Dialah Allah Yang Maha Esa." | LPMQ Kemenag RI (diimpor resmi) | `verified` |

**Contoh `puzzles` & `puzzle_pieces`**
| puzzle_id | verse_id | mode_permainan | level_kesulitan | piece_id | teks_potongan | urutan_benar |
| :-: | :-: | :--- | :--- | :-: | :--- | :-: |
| 50 | 10 | `susun_potongan` | `mudah` | 101 | `قُلْ` | 1 |
| 50 | 10 | `susun_potongan` | `mudah` | 102 | `هُوَ` | 2 |
| 50 | 10 | `susun_potongan` | `mudah` | 103 | `اللَّهُ` | 3 |
| 50 | 10 | `susun_potongan` | `mudah` | 104 | `أَحَدٌ` | 4 |

---

## 9. Arsitektur dan Teknologi

Karena platform sudah ditetapkan sebagai **Web Responsive untuk Mobile dan Tablet**, berikut rekomendasi arsitektur yang paling stabil untuk teks Arab RTL, ringan di HP siswa, dan fleksibel untuk mode offline maupun online.

### 9.1 Perbandingan Opsi Teknologi Frontend

| Aspek | **Opsi 1: React + TypeScript + Vite + Tailwind CSS (PWA)** *(Direkomendasikan)* | **Opsi 2: Next.js (Fullstack Web)** | **Opsi 3: Flutter Web** |
| :--- | :--- | :--- | :--- |
| **Rendering Teks Arab & Harakat** | Sangat baik (native browser DOM, dukungan penuh CSS `dir="rtl"`, OpenType shaping, font LPMQ/Amiri) | Sangat baik (native browser DOM) | Sering terkendala *ligature*/harakat di renderer CanvasKit, bundle awal besar |
| **Kecepatan Muat di HP Siswa** | Sangat cepat (bundle ringan, bisa jalan offline total via Service Worker/PWA) | Cepat (cocok jika butuh SSR/backend sekaligus) | Relatif lambat pada muat pertama (~2–4 MB+) |
| **Drag-and-Drop Touch Mobile** | Sangat matang dengan `@dnd-kit/core` (mendukung pointer, touch, keyboard, dan RTL) | Sama (`@dnd-kit/core`) | Baik, tetapi kustomisasi scroll/touch web lebih rumit |
| **Biaya Hosting** | Sangat murah / gratis (Vercel, Netlify, Cloudflare Pages) | Gratis / terjangkau (Vercel) | Gratis untuk static hosting, namun berat di bandwidth |
| **Kesiapan Offline** | Sangat mudah dijadikan PWA (bisa "Install ke Home Screen" layaknya aplikasi) | Mendukung PWA dengan konfigurasi tambahan | Kurang optimal untuk offline ringan di browser mobile |

### 9.2 Rekomendasi Stack Lengkap

| Lapisan | Rekomendasi Utama | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Frontend UI** | **React 19 + TypeScript + Vite + Tailwind CSS** | Komponen modular, *type safety* untuk struktur data ayat/puzzle agar minim bug, responsif sangat cepat diatur untuk breakpoint HP & tablet. |
| **Drag-and-Drop** | **`@dnd-kit/core` + `@dnd-kit/sortable`** + fitur **Tap-to-Place** kustom | Ringan, aksesibel, mendukung layar sentuh tanpa bentrok scroll, serta mendukung navigasi keyboard. |
| **PWA & Offline Engine** | **Vite PWA Plugin (Workbox)** | Meng-cache aplikasi, font Arab, data JSON Juz 30, dan audio yang pernah diputar agar bisa dimainkan tanpa internet. |
| **Manajemen State** | **Zustand** | Sederhana, ringan, mudah dihubungkan ke penyimpanan lokal (*persist middleware*), tanpa boilerplate berat. |
| **Penyimpanan Lokal (Offline)** | **IndexedDB (via Dexie.js)** | Kapasitas jauh lebih besar dan terstruktur dibanding `localStorage` untuk menyimpan riwayat sesi, progres 37 surah, dan cache audio. |
| **Backend & Database Online** *(Jika pilih Online/Hybrid & Login)* | **Supabase (PostgreSQL + Auth + Storage)** *(Alternatif: Firebase atau Express.js + PostgreSQL)* | PostgreSQL cocok persis dengan skema relasional Bagian 8, sudah menyediakan autentikasi, Row-Level Security (RLS), dan penyimpanan audio/CDN dalam satu layanan. |
| **Penyimpanan Audio Murottal** | **CDN / Object Storage** (Cloudflare R2 / Supabase Storage) + cache lokal browser | Audio dimuat *on-demand* (hanya surah yang dibuka) agar aplikasi awal tetap sangat ringan, lalu di-cache di perangkat untuk pemakaian offline berikutnya. |
| **Font Arab** | **LPMQ Isep Misbah** atau **Amiri Quran / Scheherazade New** (disajikan lokal dalam format `.woff2`) | Harakat, sukun, tasydid, dan mad terbaca jelas bagi siswa SD–SMP di berbagai browser Android & iOS. |

---

## 10. Diagram Sistem (Mermaid)

### 10.1 Use Case Diagram
```mermaid
flowchart LR
    Pemain(("Pemain (Siswa SD/SMP)"))
    Admin(("Verifikator / Admin Konten"))

    subgraph Sistem["Sistem SambungAyat (Web Responsive)"]
        UC1["Melihat Panduan dan Onboarding"]
        UC2["Memilih Mode, Surah Juz 30, dan Level"]
        UC3["Menyusun Potongan Ayat (Drag-and-Drop / Tap)"]
        UC4["Memutar Audio Murottal"]
        UC5["Menggunakan Petunjuk (Hint)"]
        UC6["Memeriksa Jawaban dan Melihat Umpan Balik"]
        UC7["Melihat Hasil, Skor, Bintang, dan Progres"]
        UC8["Mengatur Suara dan Ukuran Font Arab"]
        UC9["Login dan Sinkronisasi Progres (Opsional)"]
        UC10["Mengimpor dan Memverifikasi Data Ayat dan Potongan"]
    end

    Pemain --> UC1
    Pemain --> UC2
    Pemain --> UC3
    Pemain --> UC4
    Pemain --> UC5
    Pemain --> UC6
    Pemain --> UC7
    Pemain --> UC8
    Pemain --> UC9
    Admin --> UC10
```

### 10.2 Activity Diagram Alur Permainan
```mermaid
flowchart TD
    Start(["Mulai Aplikasi"]) --> Load["Muat Font Arab, Data Konten, dan Progres"]
    Load --> FirstVisit{"Kunjungan Pertama?"}
    FirstVisit -- Ya --> Onboard["Tampilkan Onboarding (Panduan RTL)"]
    FirstVisit -- Tidak --> Menu["Tampilkan Menu Utama"]
    Onboard --> Menu

    Menu --> PilihSurah["Pilih Mode, Surah Juz 30, dan Level"]
    PilihSurah --> CekLock{"Level Terbuka?"}
    CekLock -- Tidak --> InfoLock["Tampilkan Syarat Pembukaan Level"]
    InfoLock --> PilihSurah
    CekLock -- Ya --> InitSession["Inisialisasi Sesi dan Acak Potongan Ayat"]

    InitSession --> Play["Layar Puzzle: Pemain Menyusun Potongan (RTL)"]
    Play --> Aksi{"Aksi Pemain"}
    Aksi -- Putar Audio --> PlayAudio["Putar Audio Murottal Ayat"]
    PlayAudio --> Play
    Aksi -- Minta Petunjuk --> CekHint{"Kuota Hint Tersedia?"}
    CekHint -- Ya --> ApplyHint["Tempatkan 1 Potongan Benar dan Kurangi Poin"]
    CekHint -- Tidak --> Play
    ApplyHint --> Play

    Aksi -- Tekan Periksa Jawaban --> Validasi{"Urutan Susunan Benar?"}
    Validasi -- Salah --> CekTry{"Kesempatan / Waktu Masih Ada?"}
    CekTry -- Ya --> FeedbackSalah["Tandai Potongan Keliru dan Kurangi Bonus"]
    FeedbackSalah --> Play
    CekTry -- Tidak --> Hasil["Halaman Hasil Permainan"]

    Validasi -- Benar --> FeedbackBenar["Tampilkan Ayat Utuh, Terjemahan, Audio, dan Tambah Skor"]
    FeedbackBenar --> CekSoal{"Masih Ada Soal Berikutnya?"}
    CekSoal -- Ya --> NextSoal["Muat Soal Berikutnya"]
    NextSoal --> Play
    CekSoal -- Tidak --> HitungBintang["Hitung Total Skor, Bintang, dan Buka Level Berikutnya"]
    HitungBintang --> Simpan["Simpan Sesi dan Progres (Lokal / Sync Online)"]
    Simpan --> Hasil
    Hasil --> End(["Selesai / Main Lagi"])
```

### 10.3 Flowchart Validasi Jawaban dan Perhitungan Skor
```mermaid
flowchart TD
    A(["Pemain Tekan Periksa Jawaban"]) --> B{"Semua Slot Terisi?"}
    B -- Tidak --> B1["Tampilkan Pesan: Lengkapi Semua Potongan"]
    B1 --> Z(["Kembali ke Layar Puzzle"])
    B -- Ya --> C["Ambil Array Jawaban Pemain (Indeks 0 = Paling Kanan RTL)"]
    C --> D["Bandingkan Setiap Posisi Terhadap Kunci Urutan / Teks Identik"]
    D --> E{"Semua Posisi Cocok?"}
    E -- Tidak --> F["Catat Indeks Posisi Keliru"]
    F --> G["Tambah Hitungan Percobaan Salah dan Hitung Penalti"]
    G --> H{"Batas Percobaan Tercapai?"}
    H -- Tidak --> I["Sorot Kartu Keliru untuk Diperbaiki"]
    I --> Z
    H -- Ya --> J["Tampilkan Kunci Ayat Utuh sebagai Pembelajaran"]
    J --> K["Lanjut ke Soal Berikutnya atau Selesaikan Sesi"]

    E -- Ya --> L["Hitung Skor Soal: Dasar + Bonus Percobaan Pertama + Bonus Waktu - Penalti"]
    L --> M["Pastikan Skor Soal Tidak Kurang dari Batas Minimum"]
    M --> N["Tambahkan ke Total Skor Sesi dan Simpan ke game_answers"]
    N --> O["Tampilkan Umpan Balik Positif dan Ayat Lengkap"]
    O --> K
```

### 10.4 Entity Relationship Diagram (ERD)
```mermaid
erDiagram
    SURAHS ||--o{ VERSES : memiliki
    SURAHS ||--o{ PUZZLES : dikelompokkan
    VERSES ||--o{ PUZZLES : menjadi_sumber
    PUZZLES ||--|{ PUZZLE_PIECES : terbagi_menjadi
    USERS ||--o| USER_PREFERENCES : mengatur
    USERS ||--o{ GAME_SESSIONS : memainkan
    SURAHS ||--o{ GAME_SESSIONS : dimainkan_pada
    GAME_SESSIONS ||--o{ GAME_ANSWERS : mencatat
    PUZZLES ||--o{ GAME_ANSWERS : dijawab_pada
    USERS ||--o{ USER_PROGRESS : memiliki_progres
    SURAHS ||--o{ USER_PROGRESS : progres_surah
    USERS ||--o{ USER_ACHIEVEMENTS : meraih
    ACHIEVEMENTS ||--o{ USER_ACHIEVEMENTS : diberikan_sebagai

    SURAHS {
        int id PK
        smallint nomor_surah UK
        string nama_latin
        string nama_arab
        smallint jumlah_ayat
        smallint juz
        smallint urutan_belajar
    }

    VERSES {
        int id PK
        int surah_id FK
        smallint nomor_ayat
        text teks_arab
        text terjemahan_id
        string sumber_teks
        string audio_url
        string status_verifikasi
    }

    PUZZLES {
        int id PK
        int surah_id FK
        int verse_id FK
        int verse_end_id FK
        string mode_permainan
        string level_kesulitan
        smallint urutan_soal
        smallint batas_waktu_detik
    }

    PUZZLE_PIECES {
        int id PK
        int puzzle_id FK
        text teks_potongan
        smallint urutan_benar
        boolean is_distractor
    }

    USERS {
        uuid id PK
        string nama_panggilan
        string email UK
        string password_hash
        string jenjang
        string role
        timestamp created_at
    }

    USER_PREFERENCES {
        uuid user_id PK
        boolean sfx_enabled
        boolean murottal_enabled
        string arabic_font_size
        boolean show_translation
    }

    GAME_SESSIONS {
        uuid id PK
        uuid user_id FK
        int surah_id FK
        string mode_permainan
        string level_kesulitan
        int total_skor
        smallint bintang_diperoleh
        int durasi_detik
        string status_sesi
        timestamp played_at
    }

    GAME_ANSWERS {
        uuid id PK
        uuid session_id FK
        int puzzle_id FK
        text jawaban_urutan_json
        smallint jumlah_percobaan
        smallint hint_digunakan
        int skor_soal
        boolean is_correct
    }

    USER_PROGRESS {
        uuid id PK
        uuid user_id FK
        int surah_id FK
        string level_kesulitan
        boolean is_unlocked
        int best_score
        smallint best_stars
        int play_count
    }

    ACHIEVEMENTS {
        int id PK
        string kode UK
        string nama_pencapaian
        string deskripsi
    }

    USER_ACHIEVEMENTS {
        uuid id PK
        uuid user_id FK
        int achievement_id FK
        timestamp unlocked_at
    }
```

---

## 11. Aturan Khusus Teks Al-Qur'an dan Lisensi Aset

Bagian ini bersifat **wajib dan tidak boleh ditawar** selama seluruh siklus pengembangan:

### 11.1 Sumber Teks dan Larangan AI Generatif
1. **Sumber Resmi Tepercaya**: Seluruh teks Arab, nomor surah, nomor ayat, dan terjemahan Bahasa Indonesia wajib diambil dari rujukan tepercaya dan dapat diverifikasi, antara lain:
   - **LPMQ Kementerian Agama RI** (Standar Mushaf Indonesia & Terjemahan Kemenag RI Edisi Penyempurnaan 2019), atau
   - **Tanzil.net** / **Quran.com API** (teks Uthmani terverifikasi) yang dipasangkan dengan terjemahan resmi Kemenag RI.
2. **Larangan Mutlak AI Generatif pada Teks Ayat**: **Dilarang keras** menggunakan AI generatif (LLM) untuk menuliskan, menebak, melengkapi, membetulkan harakat, atau memparafrase teks Al-Qur'an maupun terjemahannya. AI hanya boleh digunakan untuk menulis kode aplikasi atau skrip teknis yang membaca data terverifikasi secara apa adanya (*verbatim*).
3. **Verifikasi Wajib Sebelum Rilis**: Teks Arab, tanda baca/harakat, nomor ayat, terjemahan, dan urutan potongan pada 37 surah Juz 30 wajib diperiksa melalui:
   - Uji otomatis (*round-trip integrity check* antara gabungan potongan dengan ayat asli), dan
   - Audit visual oleh guru tahfidz / guru PAI / penelaah yang kompeten langsung di perangkat mobile & tablet.

### 11.2 Aturan Pemotongan dan Rendering Teks Arab
1. Pemotongan puzzle harus mengikuti batas kata/frasa yang telah ditetapkan dan **tidak boleh mengubah urutan, memutus kata di tengah, atau menghilangkan tanda baca/harakat**.
2. Elemen HTML teks Arab wajib menggunakan `dir="rtl"` dan `lang="ar"`, dengan `unicode-bidi: isolate` pada setiap kartu potongan agar tanda baca tidak melompat ke sisi kiri.
3. Wajib menggunakan font Arab yang teruji mendukung tanda baca Al-Qur'an secara lengkap (seperti **LPMQ Isep Misbah** atau **Amiri Quran** / **Scheherazade New**) yang disertakan (*self-hosted*) di dalam proyek agar tampil konsisten di Android, iOS, dan Windows.

### 11.3 Lisensi dan Izin Penggunaan Audio & Aset
| Jenis Aset | Persyaratan Lisensi / Izin | Contoh Sumber Aman / Catatan |
| :--- | :--- | :--- |
| **Teks Al-Qur'an & Terjemahan** | Patuh pada ketentuan atribusi sumber resmi; tidak dimodifikasi isinya. | Dataset LPMQ Kemenag RI / Tanzil.net (cantumkan atribusi resmi di halaman Pengaturan/Tentang). |
| **Audio Murottal** | Wajib jelas nama qari, sumber distribusi, dan izin penggunaan (non-komersial / edukasi / komersial sesuai rencana publikasi). | Periksa syarat lisensi EveryAyah / MP3Quran / rekaman lokal guru tahfidz dengan surat izin tertulis. |
| **Font Arab & UI** | Gunakan font berlisensi terbuka (SIL OFL / Apache 2.0 / izin resmi LPMQ). | Google Fonts (Amiri, Scheherazade New, Plus Jakarta Sans/Nunito) atau font LPMQ Kemenag sesuai syarat pemakaiannya. |
| **Ilustrasi, Ikon & Efek Suara** | Wajib bebas royalti/berlisensi jelas atau dibuat orisinal. Hindari mengambil gambar/audio sembarangan dari pencarian internet. | Lucide/Heroicons (MIT), ilustrasi orisinal/SVG berlisensi, SFX CC0 (Kenney.nl / Freesound CC0). |

---

## 12. Skenario Pengujian (Black Box Testing)

Tabel berikut dirancang siap pakai saat tahap QA (Quality Assurance). Kolom **Hasil Aktual** dan **Kesimpulan** dibiarkan kosong untuk diisi penguji.

| ID | Kategori | Skenario Uji | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Kesimpulan |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Navigasi | Akses alur utama Splash -> Menu -> Pilih Surah -> Pilih Level -> Puzzle | Buka aplikasi, selesaikan onboarding, pilih Surah Al-Ikhlas, pilih Level Mudah. | Setiap halaman berpindah mulus tanpa error; tampilan responsif di layar HP (360px) dan tablet (768px+). | | |
| **TC-02** | Navigasi & Kunci Level | Mencoba membuka Level Lumayan sebelum lulus Level Mudah | Di halaman Pilih Level surah baru, ketuk Level Lumayan. | Level tidak terbuka; muncul pesan syarat pembukaan (harus lulus Mudah min. 1 bintang). | | |
| **TC-03** | Teks Arab & RTL | Verifikasi arah baca kanan-ke-kiri dan keutuhan harakat | Buka Layar Puzzle di HP Android dan iOS/desktop; periksa slot 1–N dan harakat setiap kartu. | Slot nomor 1 berada di paling kanan; seluruh harakat terbaca utuh, tidak terpotong atau bertumpuk. | | |
| **TC-04** | Drag-and-Drop (Touch) | Menyeret potongan ayat di layar sentuh HP/tablet | Tekan-tahan kartu potongan, seret ke slot 1, lalu lepaskan. | Kartu berpindah mulus ke slot 1 tanpa menggeser/menggulir layar halaman secara liar. | | |
| **TC-05** | Tap-to-Place & Swap | Memindahkan kartu via ketuk dan menukar posisi kartu | Ketuk 2 kartu di Bank Potongan, lalu ketuk salah satu kartu di Area Jawaban. | Kartu masuk berurutan ke slot kosong paling kanan; kartu yang diketuk di Area Jawaban kembali ke Bank Potongan. | | |
| **TC-06** | Pengacakan | Memastikan potongan awal tidak langsung dalam urutan benar | Mulai ulang soal yang sama sebanyak 5 kali. | Urutan potongan di Bank Potongan selalu acak dan tidak pernah identik 100% dengan urutan kunci jawaban. | | |
| **TC-07** | Validasi Benar | Menyusun ayat dengan urutan benar lalu tekan Periksa Jawaban | Susun seluruh potongan sesuai urutan benar, tekan *Periksa Jawaban*. | Muncul umpan balik positif, skor bertambah, ayat utuh + terjemahan tampil, tombol *Lanjut* aktif. | | |
| **TC-08** | Validasi Salah | Menyusun ayat dengan urutan keliru lalu tekan Periksa Jawaban | Tukar 2 potongan secara salah, tekan *Periksa Jawaban*. | Potongan yang keliru ditandai jelas; pemain dapat memperbaiki susunan; penalti/pengurangan bonus tercatat. | | |
| **TC-09** | Skor & Bintang | Verifikasi rumus skor, penalti, dan ambang bintang (0–3) | Selesaikan 1 sesi tanpa salah & tanpa hint; ulangi sesi lain dengan 2 hint & 2 salah. | Sesi pertama mendapat 3 bintang + bonus percobaan pertama; sesi kedua skor terpotong sesuai rumus level. | | |
| **TC-10** | Timer | Perilaku timer di Level Mudah vs Level Lumayan/Sulit Banget | Buka Level Mudah (cek timer); buka Level Lumayan dan biarkan waktu habis. | Level Mudah tanpa timer; pada Level Lumayan timer menghitung mundur akurat dan sesi berakhir saat mencapai `00:00`. | | |
| **TC-11** | Petunjuk (*Hint*) | Menggunakan tombol Hint hingga kuota habis | Tekan tombol Hint berkali-kali dalam satu sesi. | Setiap klik menempatkan 1 potongan benar pada posisinya, mengurangi poin, dan tombol nonaktif saat kuota = 0. | | |
| **TC-12** | Audio Murottal | Memutar, menjeda, dan mematikan audio via Pengaturan | Tekan tombol putar audio di Layar Puzzle; matikan sakelar Murottal di Pengaturan lalu uji kembali. | Audio murottal sesuai surah & ayat yang aktif; saat dimatikan di Pengaturan, audio tidak berbunyi otomatis. | | |
| **TC-13** | Progres & Pembukaan Level | Membuka Level Lumayan setelah lulus Level Mudah | Selesaikan Level Mudah Al-Ikhlas dengan >= 1 bintang, kembali ke Pilih Level. | Bintang tersimpan pada kartu surah dan Level Lumayan kini berstatus terbuka. | | |
| **TC-14** | Penyimpanan & Reload | Ketahanan data saat browser ditutup/di-refresh | Setelah menyelesaikan 1 surah, muat ulang halaman (*refresh*) atau tutup-buka tab browser. | Progres bintang, skor terbaik, dan preferensi ukuran font/suara tetap tersimpan. | | |
| **TC-15** | Mode Offline / Online | Bermain saat koneksi internet diputus *(jika Offline/Hybrid dipilih)* | Buka aplikasi saat online agar ter-cache, matikan internet (Airplane Mode), lalu mainkan 1 sesi. | Aplikasi tetap berjalan, puzzle dapat diselesaikan, progres tersimpan lokal, dan tersinkron saat online kembali (jika hybrid). | | |

---

## 13. Tahapan Pengembangan (Roadmap)

Roadmap disusun berdasarkan **prioritas dan ketergantungan (dependensi)** agar pengerjaan realistis tanpa janji waktu yang tidak berdasar.

| Fase | Nama Tahapan | Aktivitas Utama | Output / Artefak | Prioritas | Dependensi |
| :-: | :--- | :--- | :--- | :---: | :--- |
| **0** | **Finalisasi Keputusan & Spesifikasi** | Menetapkan seluruh keputusan terbuka (Bagian 16), aturan skor final, dan ruang lingkup MVP. | Dokumen keputusan final (disetujui). | P0 (Kritis) | Tidak ada |
| **1** | **Persiapan & Verifikasi Konten Juz 30** | Impor dataset resmi 37 surah Juz 30, buat konfigurasi potongan 3 level, jalankan skrip *round-trip check*, audit teks oleh guru/penelaah, kumpulkan audio & lisensi. | Dataset JSON/SQL terverifikasi + daftar lisensi audio/aset. | P0 (Kritis) | Fase 0 |
| **2** | **Desain UI/UX & Prototipe Interaktif** | Wireframe & desain visual (sesuai gaya visual terpilih) untuk seluruh halaman MVP di ukuran mobile & tablet; uji keterbacaan font Arab. | Desain UI layar utama & panduan gaya (*design system*). | P0 (Kritis) | Fase 0 |
| **3** | **Implementasi Fondasi & MVP** | Setup proyek web responsive, komponen RTL & drag-and-drop/tap-to-place, halaman navigasi, mesin validasi & skor, penyimpanan lokal, audio player, dan pengaturan. | Aplikasi MVP *SambungAyat* (Mode Susun Potongan Ayat). | P0 (Kritis) | Fase 1 & 2 |
| **4** | **Pengujian QA & Audit Konten di Perangkat** | Eksekusi seluruh skenario Black Box Testing (TC-01 s.d. TC-15) di berbagai ukuran HP & tablet, serta verifikasi ulang tampilan harakat di Android/iOS. | Laporan hasil pengujian & daftar perbaikan bug (*bugfix*). | P0 (Kritis) | Fase 3 |
| **5** | **Uji Coba Terbatas (UAT Siswa SD & SMP)** | Uji coba pada sampel siswa SD kelas 1–6 dan SMP kelas 7–9 + guru; evaluasi tingkat kesulitan, ukuran tombol, dan kejelasan panduan RTL. | Daftar perbaikan UX & penyesuaian konfigurasi level. | P1 (Tinggi) | Fase 4 |
| **6** | **Deployment Versi 1 (MVP) & Iterasi Lanjutan** | Publikasi web responsive (HTTPS + PWA), pemantauan performa, lalu pengembangan Versi 2 (Mode Sambung Ayat, Lengkapi Ayat, Tantangan Waktu, Akun/Leaderboard, Admin CMS). | Aplikasi live siap digunakan & backlog Versi 2. | P1 (Tinggi) | Fase 5 |

> [!TIP]
> **Strategi Percepatan Validasi**: Pada Fase 1 & Fase 3, Anda bisa memulai uji prototipe dengan **5–10 surah pendek terlebih dahulu** (misal QS. An-Nas s.d. Al-Fil) untuk memvalidasi gameplay & tampilan bersama siswa, sementara proses verifikasi 27 surah Juz 30 sisanya berjalan paralel sebelum rilis penuh Juz 30.

---

## 14. Risiko dan Mitigasi

| Kategori Risiko | Deskripsi Risiko | Dampak | Strategi Mitigasi |
| :--- | :--- | :---: | :--- |
| **Kesalahan Teks / Harakat Ayat** | Salah ketik huruf, harakat hilang/bergeser, atau urutan ayat keliru dapat merusak keabsahan materi Al-Qur'an. | **Sangat Tinggi** | Impor data hanya dari sumber resmi terverifikasi; larangan mutlak AI menuliskan ayat; wajib *automated round-trip check* + audit visual oleh guru tahfidz/MPI sebelum publikasi. |
| **Masalah Rendering RTL & Font di Browser** | Beberapa perangkat HP lama atau browser tertentu memotong harakat atau membalik urutan tanda baca. | **Tinggi** | Gunakan font Arab *self-hosted* (LPMQ/Amiri/Scheherazade `.woff2`), atribut eksplisit `dir="rtl"` + `lang="ar"`, `line-height` lega, dan uji langsung di Android Chrome & iOS Safari. |
| **Pengalaman Pengguna Lintas Usia (SD vs SMP)** | Desain yang terlalu ramai terasa kekanak-kanakan bagi siswa SMP; desain terlalu kaku membosankan atau membingungkan bagi anak SD kelas 1–3. | **Sedang–Tinggi** | Gunakan gaya visual modern yang bersih namun hangat/ramah, sediakan fitur *Tap-to-Place* selain drag-and-drop, ukuran font Arab yang bisa diatur, serta level Mudah tanpa timer. |
| **Performa Mobile & Ukuran Audio** | Audio 564 ayat Juz 30 jika dimuat sekaligus akan menghabiskan kuota dan membuat aplikasi lambat. | **Sedang** | Gunakan format audio terkompresi (`.mp3` 64–96 kbps atau `.opus`), muat *lazy/on-demand* per surah yang dibuka, dan simpan di cache PWA. |
| **Keamanan & Privasi Data Anak** | Pengumpulan data pribadi siswa di bawah umur (nama lengkap, email, foto) berisiko melanggar prinsip perlindungan data anak (UU PDP). | **Tinggi** | Minimalkan data (di MVP cukup tanpa login atau hanya nama panggilan + kelas); jika memakai login/leaderboard, tampilkan nama inisial/panggilan saja, gunakan HTTPS, dan hashing password standar industri. |
| **Hak Cipta Audio, Font & Ilustrasi** | Penggunaan murottal atau ilustrasi tanpa izin yang jelas berisiko tuntutan hak cipta atau penurunan aplikasi. | **Tinggi** | Dokumentasikan sumber & lisensi setiap berkas dalam satu lembar registrasi aset (*Asset License Log*) sebelum masuk repositori; gunakan hanya aset berlisensi terbuka atau berizin resmi. |
| **Ketergantungan Internet** | Siswa di sekolah/madrasah atau di rumah bisa mengalami sinyal lemah/putus saat bermain. | **Sedang** | Rancang arsitektur *Offline-First* (PWA): data teks Juz 30 sangat kecil (< 500 KB) sehingga bisa di-bundle/cache lokal sepenuhnya; hanya sinkronisasi akun/leaderboard dan unduhan audio baru yang membutuhkan internet. |

---

## 15. Rekomendasi Ruang Lingkup MVP vs Versi Lanjutan

Agar aplikasi **SambungAyat** cepat bisa diuji langsung ke siswa SD dan SMP dengan kualitas yang rapi dan aman:

### Versi 1 — MVP (Rilis Uji Coba Pertama)
1. **Mode Permainan**: Hanya **Mode 1 — Susun Potongan Ayat**.
2. **Konten**: Juz 30 lengkap (37 surah terverifikasi; dapat dimulai dengan *batch* uji 10 surah terpendek terlebih dahulu lalu dilengkapi ke 37 surah), 3 level (**Mudah**, **Lumayan**, **Sulit Banget**).
3. **Interaksi**: Drag-and-drop + Tap-to-Place RTL responsif untuk HP & tablet.
4. **Fitur Pembelajaran & Game**: Validasi urutan, skor, bintang (0–3), timer (level Lumayan & Sulit Banget), petunjuk (*Hint*), ayat utuh + terjemahan setelah benar, audio murottal per ayat.
5. **Penyimpanan & Akun**: **Tanpa login dulu** (profil lokal + penyimpanan progres via IndexedDB/LocalStorage) dan dukungan **Offline-capable (PWA)** agar siswa langsung bisa bermain tanpa hambatan pendaftaran.
6. **Pengaturan**: Kontrol suara SFX & murottal, ukuran huruf Arab, toggle terjemahan, info sumber rujukan Al-Qur'an, dan reset progres lokal.

### Versi 2 — Tahap Lanjutan (Setelah Validasi Siswa)
1. Tambahan 3 mode permainan: **Sambung Ayat Berikutnya**, **Lengkapi Ayat**, dan **Tantangan Waktu**.
2. Sistem **Akun / Login** (sinkronisasi progres lintas perangkat) + **Pencapaian (*Badges*)**.
3. **Leaderboard** (opsi per kelas/sekolah dengan perlindungan privasi nama anak).
4. **Dashboard Admin / Verifikator Konten** bila surah akan diperluas ke Juz 29 atau surah pilihan lainnya.

---

## 16. Keputusan Proyek yang Perlu Anda Pilih (Belum Ditentukan)

Sesuai instruksi, keputusan yang masih berupa opsi/placeholder **tidak dikarang** dan perlu Anda pilih terlebih dahulu sebelum masuk ke desain UI dan coding:

| No | Keputusan | Opsi Pilihan | Rekomendasi Kami (Boleh Diubah) |
| :-: | :--- | :--- | :--- |
| **1** | **Gaya Visual** | A. Islami modern *(bersih, geometris Islami lembut, cocok SD & SMP)*<br>B. Kartun anak *(ceria, karakter maskot, lebih condong ke SD)*<br>C. Minimalis elegan *(tenang, modern, lebih condong ke SMP)*<br>D. Colorful *(penuh warna cerah & playful)* | **A (Islami modern yang ramah & sedikit colorful)** agar tetap disukai anak SD tanpa terasa kekanak-kanakan bagi siswa SMP. |
| **2** | **Sistem Akun** | A. Tanpa login (progres tersimpan di perangkat)<br>B. Login (simpan progres lintas perangkat)<br>C. Login + Leaderboard | **A (Tanpa login)** untuk MVP agar cepat diuji & aman untuk privasi anak, lalu naik ke **B/C** di Versi 2. |
| **3** | **Mode Koneksi** | A. Offline penuh (PWA lokal)<br>B. Online penuh<br>C. Offline dan Online (Hybrid PWA + Sync) | **A (Offline penuh / PWA)** untuk MVP tanpa login, atau **C (Hybrid)** jika memilih ada Login/Leaderboard. |
| **4** | **Teknologi Pilihan** | A. React + TypeScript + Vite + Tailwind CSS (PWA)<br>B. Next.js (Fullstack Web)<br>C. HTML/CSS/JS Vanilla (tanpa framework berat)<br>D. Flutter Web | **A (React + TypeScript + Vite + Tailwind + PWA)** karena paling optimal untuk rendering Arab RTL, drag-and-drop mobile, dan kecepatan muat. |
| **5** | **Fitur Tambahan Prioritas di MVP** | Pilih mana yang wajib masuk MVP: `[ ] Audio Murottal`, `[ ] Timer`, `[ ] Petunjuk (Hint)`, `[ ] Leaderboard`, `[ ] Pencapaian/Badge`, `[ ] Terjemahan` | Wajib di MVP: **Audio Murottal, Timer (level Lumayan & Sulit), Petunjuk (Hint), Terjemahan**. Tunda Leaderboard & Badge ke Versi 2. |
| **6** | **Aturan Pembukaan Surah** | A. Semua 37 surah terbuka di level Mudah (penguncian hanya antar level)<br>B. Berurutan (surah berikutnya terbuka setelah surah sebelumnya lulus) | **A (Semua surah terbuka di level Mudah)** agar selaras dengan urutan hafalan masing-masing sekolah/siswa. |
| **7** | **Target Rilis Awal Konten Juz 30** | A. Langsung seluruh 37 surah Juz 30 sebelum rilis pertama<br>B. Bertahap: Batch 1 (10 surah pendek, An-Nas s.d. Al-Fil) untuk uji cepat, lalu lengkapi 37 surah | **B (Batch 1 dulu untuk uji mekanik & QA, lalu ekspansi ke 37 surah)** agar lebih cepat diuji dan kualitas verifikasinya terjaga. |

---

## 17. Daftar Kebutuhan yang Harus Disiapkan Sebelum Coding Dimulai

Silakan lengkapi dan centang daftar berikut sebelum kita beralih ke tahap pembuatan prototipe/coding:

### A. Keputusan & Kebijakan Proyek
- [ ] Memilih 7 keputusan pada tabel **Bagian 16** (gaya visual, akun, koneksi, teknologi, fitur prioritas MVP, aturan buka surah, dan strategi batch konten).
- [ ] Menyetujui konfigurasi 3 level (`Mudah`, `Lumayan`, `Sulit Banget`), rumus skor, penalti petunjuk, dan ambang bintang (Bagian 6).
- [ ] Menyetujui struktur database / penyimpanan lokal (Bagian 8).

### B. Konten Al-Qur'an & Verifikasi (Kritis)
- [ ] Menetapkan **sumber resmi teks Arab dan terjemahan Indonesia** yang akan digunakan (misal: LPMQ Kemenag RI atau Tanzil.net + Terjemahan Kemenag).
- [ ] Menunjuk **penelaah/verifikator** (guru tahfidz / guru PAI / Anda sendiri) yang bertanggung jawab memeriksa keakuratan teks Arab, harakat, nomor ayat, dan batas pemotongan puzzle.
- [ ] Menetapkan **sumber audio murottal** (nama qari, sumber berkas/API, dan kepastian izin penggunaannya).

### C. Aset Visual & Audio Non-Murottal
- [ ] Palet warna & arahan logo **SambungAyat** (atau diserahkan untuk dibuatkan draf awal pada tahap desain).
- [ ] Pemilihan font Arab resmi (*self-hosted*, misal **LPMQ Isep Misbah** atau **Amiri Quran / Scheherazade New**).
- [ ] Efek suara (SFX) berlisensi aman (klik kartu, benar, salah lembut, selesai level).

### D. Teknis & Lingkungan Kerja
- [ ] Menentukan apakah aplikasi akan di-hosting online (misal Vercel / Netlify / Cloudflare Pages / server sekolah) atau cukup dijalankan lokal/offline terlebih dahulu.
- [ ] Perangkat uji minimal 1 HP Android/iOS dan 1 tablet (atau emulator responsif) untuk tahap QA drag-and-drop & verifikasi font Arab.
