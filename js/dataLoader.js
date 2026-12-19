/**
 * dataLoader.js
 * Memuat indeks ringan Al-Qur'an 30 Juz (data/quran-index.json) saat aplikasi start,
 * lalu melakukan lazy-load & cache per Juz (data/juz/juz-01.json s.d. juz-30.json).
 *
 * Audio Murottal Syaikh Mishary Rashid Alafasy dibangun secara deterministik
 * dari globalAyahId dan nomor surah/ayat (Islamic Network CDN + EveryAyah fallback).
 */

let indexCache = null;
const juzCache = new Map();
const inFlightJuz = new Map();

function pad2(n) {
  return String(n).padStart(2, '0');
}

function pad3(n) {
  return String(n).padStart(3, '0');
}

export function buildAudioUrls(globalAyahId, surahNum, ayahNum) {
  return {
    audio_url: `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${globalAyahId}.mp3`,
    audio_fallback_url: `https://everyayah.com/data/Alafasy_128kbps/${pad3(surahNum)}${pad3(ayahNum)}.mp3`
  };
}

function hydrateVerse(rawVerse, surahMeta, juzNum) {
  const { audio_url, audio_fallback_url } = buildAudioUrls(rawVerse.id, surahMeta.nomor_surah, rawVerse.n);
  return {
    id: rawVerse.id,
    nomor_ayat: rawVerse.n,
    teks_arab: rawVerse.ar,
    words: rawVerse.w,
    terjemahan_id: rawVerse.tr,
    page: rawVerse.p,
    juz: juzNum,
    surah_number: surahMeta.nomor_surah,
    surah_name: surahMeta.nama_latin,
    audio_url,
    audio_fallback_url
  };
}

export async function loadQuranIndex() {
  if (indexCache) return indexCache;
  const res = await fetch('./data/quran-index.json');
  if (!res.ok) throw new Error(`HTTP ${res.status} memuat data/quran-index.json`);
  indexCache = await res.json();
  return indexCache;
}

export function getIndexSync() {
  return indexCache;
}

export function getSurahMeta(surahNum) {
  if (!indexCache) return null;
  return indexCache.surahs.find((s) => s.nomor_surah === Number(surahNum)) || null;
}

export function getJuzMeta(juzNum) {
  if (!indexCache) return null;
  return indexCache.juzs.find((j) => j.juz === Number(juzNum)) || null;
}

export function getTrackMeta(trackId) {
  if (!indexCache) return null;
  return indexCache.tracks.find((t) => t.id === trackId) || null;
}

/**
 * Lazy-load satu file Juz (1..30) dan simpan di cache memori.
 */
export async function loadJuz(juzNum) {
  const num = Number(juzNum);
  if (num < 1 || num > 30) throw new Error(`Nomor Juz tidak valid: ${juzNum}`);
  if (juzCache.has(num)) return juzCache.get(num);
  if (inFlightJuz.has(num)) return inFlightJuz.get(num);

  const promise = (async () => {
    const res = await fetch(`./data/juz/juz-${pad2(num)}.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status} memuat Juz ${num}`);
    const raw = await res.json();

    const hydratedSurahs = raw.surahs.map((s) => ({
      ...s,
      juz: num,
      verses: s.verses.map((v) => hydrateVerse(v, s, num))
    }));

    const hydrated = {
      juz: raw.juz,
      name: raw.name,
      total_ayat: raw.total_ayat,
      surahs: hydratedSurahs
    };

    juzCache.set(num, hydrated);
    inFlightJuz.delete(num);
    return hydrated;
  })().catch((err) => {
    inFlightJuz.delete(num);
    throw err;
  });

  inFlightJuz.set(num, promise);
  return promise;
}

/**
 * Memuat surah lengkap (atau potongan surah pada juz tertentu jika filterJuz diisi).
 */
export async function loadSurahData(surahNum, filterJuz = null) {
  const idx = await loadQuranIndex();
  const meta = idx.surahs.find((s) => s.nomor_surah === Number(surahNum));
  if (!meta) throw new Error(`Surah ${surahNum} tidak ditemukan`);

  const targetJuzs = filterJuz && meta.juz_list.includes(Number(filterJuz))
    ? [Number(filterJuz)]
    : meta.juz_list;

  const loadedJuzs = await Promise.all(targetJuzs.map((j) => loadJuz(j)));
  const verses = [];

  for (const juzObj of loadedJuzs) {
    const match = juzObj.surahs.find((s) => s.nomor_surah === meta.nomor_surah);
    if (match) {
      verses.push(...match.verses);
    }
  }

  verses.sort((a, b) => a.nomor_ayat - b.nomor_ayat);

  return {
    ...meta,
    juz: filterJuz ? Number(filterJuz) : meta.primary_juz,
    isJuzSlice: Boolean(filterJuz && meta.juz_list.length > 1),
    verses
  };
}

/**
 * Memuat kumpulan ayat terdistribusi untuk Ujian Tasmi' / Munaqasyah atau Acak Cepat
 * lintas banyak Juz secara hemat bandwidth (hanya mengunduh juz sampel yang diperlukan).
 */
export async function loadScopeForExam({ juzs = [30], surahRange = null, maxJuzSample = 8 } = {}) {
  const uniqueJuzs = [...new Set(juzs.map(Number))].filter((n) => n >= 1 && n <= 30);
  if (uniqueJuzs.length === 0) uniqueJuzs.push(30);

  // Jika cakupan sangat luas (misal 15-30 Juz), ambil sampel merata hingga maxJuzSample juz
  let chosenJuzs = uniqueJuzs;
  if (uniqueJuzs.length > maxJuzSample) {
    const shuffled = [...uniqueJuzs].sort(() => Math.random() - 0.5);
    chosenJuzs = shuffled.slice(0, maxJuzSample).sort((a, b) => a - b);
  }

  const juzDataList = await Promise.all(chosenJuzs.map((j) => loadJuz(j)));
  const surahBuckets = [];

  for (const jData of juzDataList) {
    for (const s of jData.surahs) {
      if (surahRange && (s.nomor_surah < surahRange[0] || s.nomor_surah > surahRange[1])) {
        continue;
      }
      surahBuckets.push({
        ...s,
        juz: jData.juz
      });
    }
  }

  return {
    loadedJuzs: chosenJuzs,
    surahBuckets
  };
}

/**
 * Memuat ayat-ayat tertentu berdasarkan daftar referensi { surahNum, ayahNum, juz } untuk Muraja'ah Pintar.
 */
export async function loadVersesByRefs(refs) {
  const idx = await loadQuranIndex();
  const juzNeeded = new Set();

  for (const r of refs) {
    if (r.juz) {
      juzNeeded.add(Number(r.juz));
    } else {
      const meta = idx.surahs.find((s) => s.nomor_surah === Number(r.surahNum));
      if (meta) meta.juz_list.forEach((j) => juzNeeded.add(j));
    }
  }

  const loaded = await Promise.all([...juzNeeded].map((j) => loadJuz(j)));
  const results = [];

  for (const ref of refs) {
    let foundVerse = null;
    let foundSurah = null;

    for (const jData of loaded) {
      const s = jData.surahs.find((x) => x.nomor_surah === Number(ref.surahNum));
      if (!s) continue;
      const v = s.verses.find((x) => x.nomor_ayat === Number(ref.ayahNum));
      if (v) {
        foundVerse = v;
        foundSurah = s;
        break;
      }
    }

    if (foundVerse && foundSurah) {
      results.push({ surah: foundSurah, verse: foundVerse, ref });
    }
  }

  return results;
}
