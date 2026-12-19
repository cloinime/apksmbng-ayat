/**
 * fetch_full_quran.mjs
 * Pengimpor Data Resmi Al-Qur'an Lengkap 30 Juz (114 Surah / 6.236 Ayat)
 *
 * Sumber Teks Arab  : Tanzil Uthmani via AlQuran.cloud API (quran-uthmani)
 * Sumber Terjemahan : Kementerian Agama RI via AlQuran.cloud API (id.indonesian)
 * Sumber Audio      : Syaikh Mishary Rashid Alafasy (Islamic Network CDN & EveryAyah 128kbps)
 *
 * ATURAN INTEGRITAS:
 * Seluruh teks Arab dan terjemahan diimpor secara programatik & verbatim dari sumber resmi.
 * AI generatif tidak pernah mengetik atau mengubah huruf/harakat ayat.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const JUZ_DIR = path.resolve(DATA_DIR, 'juz');

// Metadata resmi 114 Surah Bahasa Indonesia (Standar Mushaf Kemenag RI)
const SURAH_META_ID = {
  1: { nama_latin: 'Al-Fatihah', arti_nama: 'Pembukaan' },
  2: { nama_latin: 'Al-Baqarah', arti_nama: 'Sapi Betina' },
  3: { nama_latin: "Ali 'Imran", arti_nama: 'Keluarga Imran' },
  4: { nama_latin: "An-Nisa'", arti_nama: 'Wanita' },
  5: { nama_latin: "Al-Ma'idah", arti_nama: 'Hidangan' },
  6: { nama_latin: "Al-An'am", arti_nama: 'Binatang Ternak' },
  7: { nama_latin: "Al-A'raf", arti_nama: 'Tempat Tertinggi' },
  8: { nama_latin: 'Al-Anfal', arti_nama: 'Rampasan Perang' },
  9: { nama_latin: 'At-Taubah', arti_nama: 'Pengampunan' },
  10: { nama_latin: 'Yunus', arti_nama: 'Nabi Yunus' },
  11: { nama_latin: 'Hud', arti_nama: 'Nabi Hud' },
  12: { nama_latin: 'Yusuf', arti_nama: 'Nabi Yusuf' },
  13: { nama_latin: "Ar-Ra'd", arti_nama: 'Guruh' },
  14: { nama_latin: 'Ibrahim', arti_nama: 'Nabi Ibrahim' },
  15: { nama_latin: 'Al-Hijr', arti_nama: 'Al-Hijr' },
  16: { nama_latin: 'An-Nahl', arti_nama: 'Lebah' },
  17: { nama_latin: "Al-Isra'", arti_nama: 'Perjalanan Malam' },
  18: { nama_latin: 'Al-Kahf', arti_nama: 'Gua' },
  19: { nama_latin: 'Maryam', arti_nama: 'Maryam' },
  20: { nama_latin: 'Taha', arti_nama: 'Taha' },
  21: { nama_latin: "Al-Anbiya'", arti_nama: 'Para Nabi' },
  22: { nama_latin: 'Al-Hajj', arti_nama: 'Haji' },
  23: { nama_latin: "Al-Mu'minun", arti_nama: 'Orang-Orang Mukmin' },
  24: { nama_latin: 'An-Nur', arti_nama: 'Cahaya' },
  25: { nama_latin: 'Al-Furqan', arti_nama: 'Pembeda' },
  26: { nama_latin: "Asy-Syu'ara'", arti_nama: 'Para Penyair' },
  27: { nama_latin: 'An-Naml', arti_nama: 'Semut' },
  28: { nama_latin: 'Al-Qasas', arti_nama: 'Kisah-Kisah' },
  29: { nama_latin: "Al-'Ankabut", arti_nama: 'Laba-Laba' },
  30: { nama_latin: 'Ar-Rum', arti_nama: 'Bangsa Romawi' },
  31: { nama_latin: 'Luqman', arti_nama: 'Luqman' },
  32: { nama_latin: 'As-Sajdah', arti_nama: 'Sujud' },
  33: { nama_latin: 'Al-Ahzab', arti_nama: 'Golongan yang Bersekutu' },
  34: { nama_latin: "Saba'", arti_nama: "Kaum Saba'" },
  35: { nama_latin: 'Fatir', arti_nama: 'Pencipta' },
  36: { nama_latin: 'Yasin', arti_nama: 'Yasin' },
  37: { nama_latin: 'As-Saffat', arti_nama: 'Yang Bersaf-Saf' },
  38: { nama_latin: 'Sad', arti_nama: 'Sad' },
  39: { nama_latin: 'Az-Zumar', arti_nama: 'Rombongan' },
  40: { nama_latin: 'Gafir', arti_nama: 'Yang Mengampuni' },
  41: { nama_latin: 'Fussilat', arti_nama: 'Yang Dijelaskan' },
  42: { nama_latin: 'Asy-Syura', arti_nama: 'Musyawarah' },
  43: { nama_latin: 'Az-Zukhruf', arti_nama: 'Perhiasan' },
  44: { nama_latin: 'Ad-Dukhan', arti_nama: 'Kabut' },
  45: { nama_latin: 'Al-Jasiyah', arti_nama: 'Yang Berlutut' },
  46: { nama_latin: 'Al-Ahqaf', arti_nama: 'Bukit-Bukit Pasir' },
  47: { nama_latin: 'Muhammad', arti_nama: 'Nabi Muhammad' },
  48: { nama_latin: 'Al-Fath', arti_nama: 'Kemenangan' },
  49: { nama_latin: 'Al-Hujurat', arti_nama: 'Kamar-Kamar' },
  50: { nama_latin: 'Qaf', arti_nama: 'Qaf' },
  51: { nama_latin: 'Az-Zariyat', arti_nama: 'Angin yang Menerbangkan' },
  52: { nama_latin: 'At-Tur', arti_nama: 'Bukit Tur' },
  53: { nama_latin: 'An-Najm', arti_nama: 'Bintang' },
  54: { nama_latin: 'Al-Qamar', arti_nama: 'Bulan' },
  55: { nama_latin: 'Ar-Rahman', arti_nama: 'Yang Maha Pengasih' },
  56: { nama_latin: "Al-Waqi'ah", arti_nama: 'Hari Kiamat' },
  57: { nama_latin: 'Al-Hadid', arti_nama: 'Besi' },
  58: { nama_latin: 'Al-Mujadalah', arti_nama: 'Gugatan' },
  59: { nama_latin: 'Al-Hasyr', arti_nama: 'Pengusiran' },
  60: { nama_latin: 'Al-Mumtahanah', arti_nama: 'Wanita yang Diuji' },
  61: { nama_latin: 'As-Saff', arti_nama: 'Barisan' },
  62: { nama_latin: "Al-Jumu'ah", arti_nama: 'Hari Jumat' },
  63: { nama_latin: 'Al-Munafiqun', arti_nama: 'Orang-Orang Munafik' },
  64: { nama_latin: 'At-Tagabun', arti_nama: 'Pengungkapan Kesalahan' },
  65: { nama_latin: 'At-Talaq', arti_nama: 'Talak' },
  66: { nama_latin: 'At-Tahrim', arti_nama: 'Pengharaman' },
  67: { nama_latin: 'Al-Mulk', arti_nama: 'Kerajaan' },
  68: { nama_latin: 'Al-Qalam', arti_nama: 'Pena' },
  69: { nama_latin: 'Al-Haqqah', arti_nama: 'Hari Kiamat' },
  70: { nama_latin: "Al-Ma'arij", arti_nama: 'Tempat-Tempat Naik' },
  71: { nama_latin: 'Nuh', arti_nama: 'Nabi Nuh' },
  72: { nama_latin: 'Al-Jinn', arti_nama: 'Jin' },
  73: { nama_latin: 'Al-Muzzammil', arti_nama: 'Orang yang Berselimut' },
  74: { nama_latin: 'Al-Muddassir', arti_nama: 'Orang yang Berkemul' },
  75: { nama_latin: 'Al-Qiyamah', arti_nama: 'Hari Kiamat' },
  76: { nama_latin: 'Al-Insan', arti_nama: 'Manusia' },
  77: { nama_latin: 'Al-Mursalat', arti_nama: 'Malaikat yang Diutus' },
  78: { nama_latin: "An-Naba'", arti_nama: 'Berita Besar' },
  79: { nama_latin: "An-Nazi'at", arti_nama: 'Malaikat yang Mencabut' },
  80: { nama_latin: "'Abasa", arti_nama: 'Bermuka Masam' },
  81: { nama_latin: 'At-Takwir', arti_nama: 'Penggulungan' },
  82: { nama_latin: 'Al-Infitar', arti_nama: 'Terbelah' },
  83: { nama_latin: 'Al-Mutaffifin', arti_nama: 'Orang-Orang yang Curang' },
  84: { nama_latin: 'Al-Insyiqaq', arti_nama: 'Terbelah' },
  85: { nama_latin: 'Al-Buruj', arti_nama: 'Gugusan Bintang' },
  86: { nama_latin: 'At-Tariq', arti_nama: 'Yang Datang di Malam Hari' },
  87: { nama_latin: "Al-A'la", arti_nama: 'Yang Maha Tinggi' },
  88: { nama_latin: 'Al-Gasyiyah', arti_nama: 'Hari Kiamat' },
  89: { nama_latin: 'Al-Fajr', arti_nama: 'Fajar' },
  90: { nama_latin: 'Al-Balad', arti_nama: 'Negeri' },
  91: { nama_latin: 'Asy-Syams', arti_nama: 'Matahari' },
  92: { nama_latin: 'Al-Lail', arti_nama: 'Malam' },
  93: { nama_latin: 'Ad-Duha', arti_nama: 'Duha' },
  94: { nama_latin: 'Asy-Syarh', arti_nama: 'Kelapangan' },
  95: { nama_latin: 'At-Tin', arti_nama: 'Buah Tin' },
  96: { nama_latin: "Al-'Alaq", arti_nama: 'Segumpal Darah' },
  97: { nama_latin: 'Al-Qadr', arti_nama: 'Kemuliaan' },
  98: { nama_latin: 'Al-Bayyinah', arti_nama: 'Bukti Nyata' },
  99: { nama_latin: 'Az-Zalzalah', arti_nama: 'Guncangan' },
  100: { nama_latin: "Al-'Adiyat", arti_nama: 'Kuda yang Berlari Kencang' },
  101: { nama_latin: "Al-Qari'ah", arti_nama: 'Hari Kiamat' },
  102: { nama_latin: 'At-Takasur', arti_nama: 'Bermegah-Megahan' },
  103: { nama_latin: "Al-'Asr", arti_nama: 'Masa' },
  104: { nama_latin: 'Al-Humazah', arti_nama: 'Pengumpat' },
  105: { nama_latin: 'Al-Fil', arti_nama: 'Gajah' },
  106: { nama_latin: 'Quraisy', arti_nama: 'Suku Quraisy' },
  107: { nama_latin: "Al-Ma'un", arti_nama: 'Barang yang Berguna' },
  108: { nama_latin: 'Al-Kausar', arti_nama: 'Nikmat yang Banyak' },
  109: { nama_latin: 'Al-Kafirun', arti_nama: 'Orang-Orang Kafir' },
  110: { nama_latin: 'An-Nasr', arti_nama: 'Pertolongan' },
  111: { nama_latin: 'Al-Lahab', arti_nama: 'Api yang Bergejolak' },
  112: { nama_latin: 'Al-Ikhlas', arti_nama: 'Ikhlas' },
  113: { nama_latin: 'Al-Falaq', arti_nama: 'Subuh' },
  114: { nama_latin: 'An-Nas', arti_nama: 'Manusia' }
};

// Nama populer 30 Juz
const JUZ_NAMES = {
  1: 'Alif Lam Mim',
  2: 'Sayaqul',
  3: 'Tilkar-Rusul',
  4: 'Lan Tanalu',
  5: 'Wal-Muhsanat',
  6: 'La Yuhibbullah',
  7: "Wa Iza Sami'u",
  8: 'Wa Lau Annana',
  9: 'Qalal-Mala',
  10: "Wa'lamu",
  11: "Ya'tazirun",
  12: 'Wa Ma Min Dabbah',
  13: 'Wa Ma Ubarri-u',
  14: 'Rubama',
  15: 'Subhanallazi',
  16: 'Qala Alam',
  17: 'Iqtaraba',
  18: 'Qad Aflaha',
  19: 'Wa Qalallazina',
  20: 'Amman Khalaqa',
  21: 'Utlu Ma Uhiya',
  22: 'Wa Man Yaqnut',
  23: 'Wa Ma Liya',
  24: 'Fa Man Azlamu',
  25: 'Ilaihi Yuraddu',
  26: 'Ha Mim',
  27: 'Qala Fa Ma Khatbukum',
  28: "Qad Sami'a",
  29: 'Tabarak',
  30: "'Amma"
};

const BISMILLAH_VARIANTS = [
  'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
  'بِّسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
  'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'
];

// Tanda waqaf / simbol mushaf yang tidak boleh berdiri sendiri jadi kartu puzzle
const WAQF_OR_MARK_ONLY_RE = /^[\u06D6-\u06ED\u06DE\u06E9]+$/;
const RUB_EL_HIZB_RE = /^[\u06DE]+$/;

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

function tokenizeArabicClean(teksArab) {
  const rawWords = teksArab.split(/\s+/).filter(Boolean);
  const cleanWords = [];

  for (let i = 0; i < rawWords.length; i++) {
    const w = rawWords[i];
    if (RUB_EL_HIZB_RE.test(w)) {
      // Tanda rub el-hizb (۞) di awal atau tengah: gabung ke kata berikutnya jika ada
      if (i + 1 < rawWords.length) {
        rawWords[i + 1] = `${w} ${rawWords[i + 1]}`;
      } else if (cleanWords.length > 0) {
        cleanWords[cleanWords.length - 1] = `${cleanWords[cleanWords.length - 1]} ${w}`;
      } else {
        cleanWords.push(w);
      }
    } else if (WAQF_OR_MARK_ONLY_RE.test(w)) {
      // Tanda waqaf/sajdah tunggal: gabung ke kata sebelumnya
      if (cleanWords.length > 0) {
        cleanWords[cleanWords.length - 1] = `${cleanWords[cleanWords.length - 1]} ${w}`;
      } else if (i + 1 < rawWords.length) {
        rawWords[i + 1] = `${w} ${rawWords[i + 1]}`;
      } else {
        cleanWords.push(w);
      }
    } else {
      cleanWords.push(w);
    }
  }

  return { normalizedText: rawWords.join(' ').replace(/\s+/g, ' ').trim(), cleanWords };
}

async function main() {
  console.log('Mengambil Al-Qur\'an lengkap 30 Juz (114 Surah / 6.236 Ayat) dari AlQuran.cloud...');

  const [uthmani, indonesian] = await Promise.all([
    fetchJson('https://api.alquran.cloud/v1/quran/quran-uthmani'),
    fetchJson('https://api.alquran.cloud/v1/quran/id.indonesian')
  ]);

  if (!Array.isArray(uthmani.surahs) || uthmani.surahs.length !== 114) {
    throw new Error(`Jumlah surah Arab tidak sesuai: ${uthmani.surahs?.length}`);
  }
  if (!Array.isArray(indonesian.surahs) || indonesian.surahs.length !== 114) {
    throw new Error(`Jumlah surah Terjemahan tidak sesuai: ${indonesian.surahs?.length}`);
  }

  // Struktur per Juz (1..30)
  const juzBuckets = new Map();
  for (let j = 1; j <= 30; j++) {
    juzBuckets.set(j, {
      juz: j,
      name: JUZ_NAMES[j],
      total_ayat: 0,
      start: null,
      end: null,
      surahMap: new Map()
    });
  }

  const surahIndexList = [];
  let totalAyat = 0;
  let strippedBismillahCount = 0;

  for (let sIdx = 0; sIdx < 114; sIdx++) {
    const sAr = uthmani.surahs[sIdx];
    const sId = indonesian.surahs[sIdx];
    const surahNum = sAr.number;

    if (surahNum !== sId.number || sAr.ayahs.length !== sId.ayahs.length) {
      throw new Error(`Ketidakcocokan surah ${surahNum} antara Arab dan Terjemahan`);
    }

    const meta = SURAH_META_ID[surahNum] || {
      nama_latin: sAr.englishName,
      arti_nama: sAr.englishNameTranslation
    };

    const kategoriTurun = sAr.revelationType === 'Meccan' ? 'Makkiyah' : 'Madaniyah';
    const juzSet = new Set();

    for (let aIdx = 0; aIdx < sAr.ayahs.length; aIdx++) {
      const aAr = sAr.ayahs[aIdx];
      const aId = sId.ayahs[aIdx];

      if (aAr.numberInSurah !== aId.numberInSurah || aAr.number !== aId.number) {
        throw new Error(`Ketidakcocokan ayat pada QS ${surahNum}:${aAr.numberInSurah}`);
      }

      totalAyat++;
      const juzNum = aAr.juz;
      juzSet.add(juzNum);

      // Bersihkan BOM jika ada (biasanya di QS 1:1)
      let teksArab = aAr.text.replace(/^\uFEFF/, '').trim();

      // Pisahkan prefix Basmalah untuk 112 surah (KECUALI Al-Fatihah [1] dan At-Taubah [9])
      if (aAr.numberInSurah === 1 && surahNum !== 1 && surahNum !== 9) {
        let stripped = false;
        for (const variant of BISMILLAH_VARIANTS) {
          if (teksArab.startsWith(variant)) {
            teksArab = teksArab.slice(variant.length).trim();
            stripped = true;
            strippedBismillahCount++;
            break;
          }
        }
        if (!stripped) {
          throw new Error(`Prefix Basmalah tidak terdeteksi pada QS ${surahNum}:1 -> "${teksArab.slice(0, 60)}"`);
        }
      }

      const rawNormalized = teksArab.split(/\s+/).filter(Boolean).join(' ');
      const { cleanWords } = tokenizeArabicClean(rawNormalized);

      // Round-trip integrity check 100% identik
      if (cleanWords.join(' ') !== rawNormalized) {
        throw new Error(`Round-trip gagal pada QS ${surahNum}:${aAr.numberInSurah}`);
      }
      if (!rawNormalized || cleanWords.length === 0) {
        throw new Error(`Ayat kosong pada QS ${surahNum}:${aAr.numberInSurah}`);
      }

      const bucket = juzBuckets.get(juzNum);
      bucket.total_ayat++;
      if (!bucket.start) {
        bucket.start = { surah: surahNum, surah_name: meta.nama_latin, ayah: aAr.numberInSurah };
      }
      bucket.end = { surah: surahNum, surah_name: meta.nama_latin, ayah: aAr.numberInSurah };

      if (!bucket.surahMap.has(surahNum)) {
        bucket.surahMap.set(surahNum, {
          nomor_surah: surahNum,
          nama_latin: meta.nama_latin,
          nama_arab: sAr.name,
          arti_nama: meta.arti_nama,
          jumlah_ayat: sAr.ayahs.length,
          kategori_turun: kategoriTurun,
          verses: []
        });
      }

      bucket.surahMap.get(surahNum).verses.push({
        id: aAr.number,
        n: aAr.numberInSurah,
        ar: rawNormalized,
        w: cleanWords,
        tr: aId.text.trim(),
        p: aAr.page
      });
    }

    const juzList = Array.from(juzSet).sort((a, b) => a - b);
    surahIndexList.push({
      nomor_surah: surahNum,
      nama_latin: meta.nama_latin,
      nama_arab: sAr.name,
      arti_nama: meta.arti_nama,
      jumlah_ayat: sAr.ayahs.length,
      kategori_turun: kategoriTurun,
      juz_list: juzList,
      primary_juz: juzList[0],
      urutan_belajar: 115 - surahNum // 1 = An-Nas (114) .. 114 = Al-Fatihah (1)
    });
  }

  if (totalAyat !== 6236) {
    throw new Error(`Total ayat harus 6236, ditemukan ${totalAyat}`);
  }
  if (strippedBismillahCount !== 112) {
    throw new Error(`Jumlah Basmalah dipisahkan harus 112, ditemukan ${strippedBismillahCount}`);
  }

  await fs.mkdir(JUZ_DIR, { recursive: true });

  const juzIndexList = [];
  for (let j = 1; j <= 30; j++) {
    const b = juzBuckets.get(j);
    const surahsInJuz = Array.from(b.surahMap.values());
    const surahNums = surahsInJuz.map((s) => s.nomor_surah);

    juzIndexList.push({
      juz: j,
      name: b.name,
      total_ayat: b.total_ayat,
      total_surah: surahsInJuz.length,
      surah_numbers: surahNums,
      start: b.start,
      end: b.end
    });

    const juzFileName = `juz-${String(j).padStart(2, '0')}.json`;
    const juzPayload = {
      juz: j,
      name: b.name,
      total_ayat: b.total_ayat,
      surahs: surahsInJuz
    };

    await fs.writeFile(path.join(JUZ_DIR, juzFileName), JSON.stringify(juzPayload), 'utf8');
  }

  // Definisi Jalur / Target Kurikulum Tahfidz & Lomba
  const tracks = [
    {
      id: 'dasar_pendek',
      tier: 'dasar',
      tier_label: 'Dasar / Persiapan',
      title: 'Surah-Surah Pendek',
      subtitle: "QS. An-Nas (114) s.d. At-Tin (95) • 20 Surah",
      description: 'Cocok untuk anak SD/MI & pemula: memantapkan makhraj, harakat, dan susunan ayat pendek.',
      emoji: '🌱',
      juzs: [30],
      surah_range: [95, 114],
      recommended_ages: ['kids']
    },
    {
      id: 'juz_30',
      tier: 'menengah',
      tier_label: 'Menengah',
      title: "Juz 'Amma (Juz 30)",
      subtitle: "37 Surah • An-Naba' s.d. An-Nas",
      description: 'Target standar tahfidz dasar SD/MI, SMP/MTs, dan TPQ.',
      emoji: '🌟',
      juzs: [30],
      recommended_ages: ['kids', 'teen']
    },
    {
      id: 'juz_29',
      tier: 'menengah',
      tier_label: 'Menengah',
      title: 'Juz Tabarak (Juz 29)',
      subtitle: '11 Surah • Al-Mulk s.d. Al-Mursalat',
      description: 'Tahap lanjutan setelah Juz 30 untuk menguatkan hafalan ayat menengah.',
      emoji: '📘',
      juzs: [29],
      recommended_ages: ['kids', 'teen', 'adult']
    },
    {
      id: 'juz_28',
      tier: 'menengah',
      tier_label: 'Menengah',
      title: "Juz Qad Sami'a (Juz 28)",
      subtitle: '9 Surah • Al-Mujadalah s.d. At-Tahrim',
      description: 'Melatih ketelitian ayat Madaniyah yang lebih panjang sebelum masuk target 5 Juz.',
      emoji: '📗',
      juzs: [28],
      recommended_ages: ['teen', 'adult']
    },
    {
      id: 'paket_5_akhir',
      tier: 'menengah',
      tier_label: 'Menengah (Program 5 Juz)',
      title: 'Target 5 Juz (Juz 26–30)',
      subtitle: '5 Juz Terakhir • Populer untuk Madrasah & Lomba',
      description: 'Cakupan Juz 26 sampai Juz 30 untuk muraja\'ah & simulasi ujian 5 Juz.',
      emoji: '🏅',
      juzs: [26, 27, 28, 29, 30],
      recommended_ages: ['teen', 'adult']
    },
    {
      id: 'paket_5_awal',
      tier: 'menengah',
      tier_label: 'Menengah (Program 5 Juz)',
      title: 'Target 5 Juz (Juz 1–5)',
      subtitle: "5 Juz Awal • Al-Fatihah s.d. An-Nisa'",
      description: 'Cakupan Juz 1 sampai Juz 5 sesuai standar kategori lomba MHQ 5 Juz.',
      emoji: '🏅',
      juzs: [1, 2, 3, 4, 5],
      recommended_ages: ['teen', 'adult']
    },
    {
      id: 'paket_10_akhir',
      tier: 'menengah',
      tier_label: 'Menengah (Program 10 Juz)',
      title: 'Target 10 Juz (Juz 21–30)',
      subtitle: '10 Juz Terakhir • Program Tahfidz Intensif',
      description: 'Latihan dan tasmi\' lintas Juz 21 hingga Juz 30.',
      emoji: '🎖️',
      juzs: [21, 22, 23, 24, 25, 26, 27, 28, 29, 30],
      recommended_ages: ['teen', 'adult']
    },
    {
      id: 'paket_10_awal',
      tier: 'menengah',
      tier_label: 'Menengah (Program 10 Juz)',
      title: 'Target 10 Juz (Juz 1–10)',
      subtitle: '10 Juz Awal • Kategori Lomba MHQ 10 Juz',
      description: 'Uji ketelitian dan sambung ayat dari Juz 1 hingga Juz 10.',
      emoji: '🎖️',
      juzs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      recommended_ages: ['teen', 'adult']
    },
    {
      id: 'paket_15_awal',
      tier: 'menengah',
      tier_label: 'Menengah (Program 15 Juz)',
      title: 'Target 15 Juz (Juz 1–15)',
      subtitle: 'Separuh Mushaf Awal • Juz 1 s.d. Juz 15',
      description: 'Muraja\'ah & munaqasyah separuh Al-Qur\'an bagian awal.',
      emoji: '💠',
      juzs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      recommended_ages: ['teen', 'adult']
    },
    {
      id: 'paket_15_akhir',
      tier: 'menengah',
      tier_label: 'Menengah (Program 15 Juz)',
      title: 'Target 15 Juz (Juz 16–30)',
      subtitle: 'Separuh Mushaf Akhir • Juz 16 s.d. Juz 30',
      description: 'Muraja\'ah & munaqasyah separuh Al-Qur\'an bagian akhir.',
      emoji: '💠',
      juzs: [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30],
      recommended_ages: ['teen', 'adult']
    },
    {
      id: 'paket_20_awal',
      tier: 'menengah',
      tier_label: 'Menengah (Program 20 Juz)',
      title: 'Target 20 Juz (Juz 1–20)',
      subtitle: 'Kategori Lomba MHQ 20 Juz • Juz 1 s.d. 20',
      description: 'Ujian komprehensif tingkat lanjut menuju khatam 30 Juz.',
      emoji: '💎',
      juzs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      recommended_ages: ['adult', 'teen']
    },
    {
      id: 'hafizh_30',
      tier: 'tuntas',
      tier_label: 'Tuntas / Hafizh',
      title: '30 Juz Penuh (Hafizh)',
      subtitle: 'Seluruh Al-Qur\'an • 114 Surah • 6.236 Ayat',
      description: 'Ujian tasmi\' & muraja\'ah acak lintas 30 Juz penuh untuk penjagaan hafalan mutqin.',
      emoji: '👑',
      juzs: Array.from({ length: 30 }, (_, i) => i + 1),
      recommended_ages: ['adult', 'teen']
    }
  ];

  const indexPayload = {
    metadata: {
      aplikasi: 'SambungAyat',
      versi_data: '2.0',
      total_juz: 30,
      total_surah: 114,
      total_ayat: totalAyat,
      bismillah: BISMILLAH_VARIANTS[0],
      sumber_teks_arab: 'Tanzil Uthmani (via AlQuran.cloud API - quran-uthmani)',
      sumber_terjemahan: 'Terjemahan Bahasa Indonesia Kemenag RI (via AlQuran.cloud API - id.indonesian)',
      sumber_audio: 'Syaikh Mishary Rashid Alafasy (Islamic Network CDN & EveryAyah 128kbps)',
      status_verifikasi: 'auto_imported_roundtrip_verified_6236_ayahs',
      diimpor_pada: new Date().toISOString()
    },
    tracks,
    juzs: juzIndexList,
    surahs: surahIndexList
  };

  await fs.writeFile(path.join(DATA_DIR, 'quran-index.json'), JSON.stringify(indexPayload), 'utf8');

  console.log('SUKSES! Data Al-Qur\'an 30 Juz berhasil diimpor & diverifikasi:');
  console.log(`- Total Juz   : 30 (data/juz/juz-01.json s.d. juz-30.json)`);
  console.log(`- Total Surah : ${surahIndexList.length}`);
  console.log(`- Total Ayat  : ${totalAyat}`);
  console.log(`- Basmalah dipisahkan (selain Al-Fatihah & At-Taubah): ${strippedBismillahCount}`);
}

main().catch((err) => {
  console.error('GAGAL IMPOR 30 JUZ:', err);
  process.exit(1);
});
