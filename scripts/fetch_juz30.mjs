/**
 * Skrip Pengimpor Data Resmi Juz 30 (Surah 78 An-Naba' s.d. 114 An-Nas)
 * Sumber Teks Arab   : Tanzil Uthmani via AlQuran.cloud API (quran-uthmani)
 * Sumber Terjemahan  : Kementerian Agama RI via AlQuran.cloud API (id.indonesian)
 * Sumber Audio       : Mishary Rashid Alafasy (ar.alafasy - Islamic Network CDN & EveryAyah)
 *
 * ATURAN PENTING:
 * Skrip ini mengambil teks Al-Qur'an secara programatik & verbatim dari sumber resmi,
 * tidak pernah mengetik atau menebak teks ayat menggunakan AI generatif.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, '../data/juz30.json');

// Arti nama surah Juz 30 dalam Bahasa Indonesia (Standar Mushaf Kemenag RI)
const SURAH_META_ID = {
  78: { nama_latin: "An-Naba'", arti_nama: "Berita Besar" },
  79: { nama_latin: "An-Nazi'at", arti_nama: "Malaikat yang Mencabut" },
  80: { nama_latin: "'Abasa", arti_nama: "Bermuka Masam" },
  81: { nama_latin: "At-Takwir", arti_nama: "Penggulungan" },
  82: { nama_latin: "Al-Infitar", arti_nama: "Terbelah" },
  83: { nama_latin: "Al-Mutaffifin", arti_nama: "Orang-Orang yang Curang" },
  84: { nama_latin: "Al-Insyiqaq", arti_nama: "Terbelah" },
  85: { nama_latin: "Al-Buruj", arti_nama: "Gugusan Bintang" },
  86: { nama_latin: "At-Tariq", arti_nama: "Yang Datang di Malam Hari" },
  87: { nama_latin: "Al-A'la", arti_nama: "Yang Maha Tinggi" },
  88: { nama_latin: "Al-Gasyiyah", arti_nama: "Hari Kiamat" },
  89: { nama_latin: "Al-Fajr", arti_nama: "Fajar" },
  90: { nama_latin: "Al-Balad", arti_nama: "Negeri" },
  91: { nama_latin: "Asy-Syams", arti_nama: "Matahari" },
  92: { nama_latin: "Al-Lail", arti_nama: "Malam" },
  93: { nama_latin: "Ad-Duha", arti_nama: "Duha" },
  94: { nama_latin: "Asy-Syarh", arti_nama: "Kelapangan" },
  95: { nama_latin: "At-Tin", arti_nama: "Buah Tin" },
  96: { nama_latin: "Al-'Alaq", arti_nama: "Segumpal Darah" },
  97: { nama_latin: "Al-Qadr", arti_nama: "Kemuliaan" },
  98: { nama_latin: "Al-Bayyinah", arti_nama: "Bukti Nyata" },
  99: { nama_latin: "Az-Zalzalah", arti_nama: "Guncangan" },
  100: { nama_latin: "Al-'Adiyat", arti_nama: "Kuda yang Berlari Kencang" },
  101: { nama_latin: "Al-Qari'ah", arti_nama: "Hari Kiamat" },
  102: { nama_latin: "At-Takasur", arti_nama: "Bermegah-Megahan" },
  103: { nama_latin: "Al-'Asr", arti_nama: "Masa" },
  104: { nama_latin: "Al-Humazah", arti_nama: "Pengumpat" },
  105: { nama_latin: "Al-Fil", arti_nama: "Gajah" },
  106: { nama_latin: "Quraisy", arti_nama: "Suku Quraisy" },
  107: { nama_latin: "Al-Ma'un", arti_nama: "Barang yang Berguna" },
  108: { nama_latin: "Al-Kausar", arti_nama: "Nikmat yang Banyak" },
  109: { nama_latin: "Al-Kafirun", arti_nama: "Orang-Orang Kafir" },
  110: { nama_latin: "An-Nasr", arti_nama: "Pertolongan" },
  111: { nama_latin: "Al-Lahab", arti_nama: "Api yang Bergejolak" },
  112: { nama_latin: "Al-Ikhlas", arti_nama: "Ikhlas" },
  113: { nama_latin: "Al-Falaq", arti_nama: "Subuh" },
  114: { nama_latin: "An-Nas", arti_nama: "Manusia" }
};

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat mengambil ${url}`);
  }
  const json = await res.json();
  if (json.code !== 200 || !json.data) {
    throw new Error(`Respon tidak valid dari ${url}`);
  }
  return json.data;
}

function pad3(num) {
  return String(num).padStart(3, '0');
}

/**
 * Pisahkan Basmalah yang disertakan oleh Tanzil/AlQuran.cloud di awal ayat 1
 * (kecuali Al-Fatihah; seluruh surah Juz 30 bukan Al-Fatihah dan bukan At-Taubah).
 * Deteksi dilakukan secara eksak berdasarkan 4 token kata pertama dari teks ayat 1
 * yang identik di semua 37 surah Juz 30.
 */
function detectCommonBismillahPrefix(surahFirstAyahs) {
  if (surahFirstAyahs.length < 2) return null;
  const firstFour = surahFirstAyahs.map((t) => t.trim().split(/\s+/).slice(0, 4).join(' '));
  const candidate = firstFour[0];
  const allMatch = firstFour.every((p) => p === candidate);
  return allMatch ? candidate : null;
}

async function main() {
  console.log('Mengambil data resmi Juz 30 dari AlQuran.cloud (Tanzil Uthmani + Kemenag ID + Mishary Alafasy)...');

  const [uthmani, indonesian, alafasy] = await Promise.all([
    fetchJson('https://api.alquran.cloud/v1/juz/30/quran-uthmani'),
    fetchJson('https://api.alquran.cloud/v1/juz/30/id.indonesian'),
    fetchJson('https://api.alquran.cloud/v1/juz/30/ar.alafasy')
  ]);

  if (
    uthmani.ayahs.length !== indonesian.ayahs.length ||
    uthmani.ayahs.length !== alafasy.ayahs.length
  ) {
    throw new Error('Jumlah ayat tidak sinkron antar edisi!');
  }

  console.log(`Total ayat diterima: ${uthmani.ayahs.length} (harus 564 ayat untuk Juz 30).`);
  if (uthmani.ayahs.length !== 564) {
    throw new Error(`Jumlah ayat Juz 30 tidak sesuai: ${uthmani.ayahs.length} !== 564`);
  }

  // Kumpulkan ayat ke-1 dari setiap surah untuk mendeteksi prefix Basmalah secara eksak
  const firstAyahTexts = uthmani.ayahs
    .filter((a) => a.numberInSurah === 1)
    .map((a) => a.text);
  const bismillahPrefix = detectCommonBismillahPrefix(firstAyahTexts);
  console.log('Deteksi prefix Basmalah pada ayat 1:', bismillahPrefix ? 'TERDETEKSI & DIPISAHKAN' : 'TIDAK ADA');

  const surahMap = new Map();

  for (let i = 0; i < uthmani.ayahs.length; i++) {
    const aAr = uthmani.ayahs[i];
    const aId = indonesian.ayahs[i];
    const aAu = alafasy.ayahs[i];

    if (
      aAr.surah.number !== aId.surah.number ||
      aAr.surah.number !== aAu.surah.number ||
      aAr.numberInSurah !== aId.numberInSurah ||
      aAr.numberInSurah !== aAu.numberInSurah
    ) {
      throw new Error(`Ketidakcocokan surah/ayat pada indeks ${i}`);
    }

    const surahNum = aAr.surah.number;
    if (!surahMap.has(surahNum)) {
      const metaId = SURAH_META_ID[surahNum] || {
        nama_latin: aAr.surah.englishName,
        arti_nama: aAr.surah.englishNameTranslation
      };
      surahMap.set(surahNum, {
        id: surahNum,
        nomor_surah: surahNum,
        nama_latin: metaId.nama_latin,
        nama_arab: aAr.surah.name,
        arti_nama: metaId.arti_nama,
        jumlah_ayat: aAr.surah.numberOfAyahs,
        kategori_turun: aAr.surah.revelationType === 'Meccan' ? 'Makkiyah' : 'Madaniyah',
        juz: 30,
        urutan_belajar: 115 - surahNum, // 1 = An-Nas (114), 37 = An-Naba' (78)
        verses: []
      });
    }

    let teksArab = aAr.text.trim();
    if (aAr.numberInSurah === 1 && bismillahPrefix && teksArab.startsWith(bismillahPrefix)) {
      teksArab = teksArab.slice(bismillahPrefix.length).trim();
    }

    // Validasi kata (split spasi murni tanpa memutus kata/harakat)
    const words = teksArab.split(/\s+/).filter(Boolean);
    const normalizedText = words.join(' ');

    // Cek tanda waqaf berdiri sendiri (kadang muncul sebagai token terpisah di teks Uthmani)
    // Gabungkan tanda waqaf tunggal ke kata sebelumnya agar tidak menjadi kartu puzzle kosong/aneh
    const WAQF_ONLY_RE = /^[\u06D6-\u06ED]+$/;
    const cleanWords = [];
    for (const w of words) {
      if (WAQF_ONLY_RE.test(w) && cleanWords.length > 0) {
        cleanWords[cleanWords.length - 1] = `${cleanWords[cleanWords.length - 1]} ${w}`;
      } else {
        cleanWords.push(w);
      }
    }

    // Round-trip integrity check
    if (cleanWords.join(' ') !== normalizedText) {
      throw new Error(`Round-trip gagal pada QS ${surahNum}:${aAr.numberInSurah}`);
    }

    const everyAyahUrl = `https://everyayah.com/data/Alafasy_128kbps/${pad3(surahNum)}${pad3(aAr.numberInSurah)}.mp3`;
    const primaryAudioUrl = aAu.audio || everyAyahUrl;

    surahMap.get(surahNum).verses.push({
      id: aAr.number,
      nomor_ayat: aAr.numberInSurah,
      teks_arab: normalizedText,
      words: cleanWords,
      terjemahan_id: aId.text.trim(),
      audio_url: primaryAudioUrl,
      audio_fallback_url: everyAyahUrl
    });
  }

  // Urutkan dari An-Nas (114) ke An-Naba' (78) sebagai default urutan belajar anak
  const surahs = Array.from(surahMap.values()).sort((a, b) => a.urutan_belajar - b.urutan_belajar);

  // Validasi jumlah surah & jumlah ayat per surah
  if (surahs.length !== 37) {
    throw new Error(`Jumlah surah Juz 30 harus 37, ditemukan ${surahs.length}`);
  }
  for (const s of surahs) {
    if (s.verses.length !== s.jumlah_ayat) {
      throw new Error(`Jumlah ayat Surah ${s.nama_latin} tidak cocok: ${s.verses.length} !== ${s.jumlah_ayat}`);
    }
  }

  const output = {
    metadata: {
      aplikasi: 'SambungAyat',
      juz: 30,
      total_surah: surahs.length,
      total_ayat: uthmani.ayahs.length,
      bismillah: bismillahPrefix || null,
      sumber_teks_arab: 'Tanzil Uthmani (via AlQuran.cloud API - quran-uthmani)',
      sumber_terjemahan: 'Terjemahan Bahasa Indonesia Kemenag RI (via AlQuran.cloud API - id.indonesian)',
      sumber_audio: 'Syaikh Mishary Rashid Alafasy (Islamic Network CDN & EveryAyah 128kbps)',
      status_verifikasi: 'auto_imported_roundtrip_verified_pending_human_audit',
      diimpor_pada: new Date().toISOString()
    },
    surahs
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');

  console.log(`SUKSES! File tersimpan di: ${OUTPUT_PATH}`);
  console.log(`Contoh verifikasi (Al-Ikhlas ayat 1):`, surahs.find((s) => s.nomor_surah === 112).verses[0]);
}

main().catch((err) => {
  console.error('GAGAL:', err);
  process.exit(1);
});
