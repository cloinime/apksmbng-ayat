/**
 * puzzleEngine.js
 * Mesin pembentuk potongan puzzle Al-Qur'an (RTL), pengacakan aman, validasi jawaban,
 * serta perhitungan skor & bintang untuk 3 level (Mudah, Lumayan, Sulit Banget).
 *
 * PRINSIP KEUTUHAN AYAT:
 * Potongan hanya dikelompokkan dari array `words` resmi (dipisah spasi utuh),
 * tidak pernah memutus kata di tengah atau mengubah huruf/harakat.
 */

export const LEVEL_CONFIG = {
  mudah: {
    key: 'mudah',
    name: 'Mudah',
    emoji: '🌱',
    cssClass: 'lvl-mudah',
    tagline: 'Timer longgar • Cocok untuk pemula & SD kelas 1–3',
    minPieces: 3,
    maxPieces: 4,
    maxQuestions: 5,
    timerSeconds: 90,
    hintsPerSession: 3,
    maxWrongPerQuestion: Infinity,
    audioLimitPerQuestion: Infinity,
    translationMode: 'always', // always | toggle | hidden
    baseScore: 100,
    firstTryBonus: 20,
    speedBonusPerSec: 0.5,
    maxSpeedBonus: 20,
    hintPenalty: 15,
    wrongPenalty: 10,
    minQuestionScore: 40,
    rulesSummary: [
      '🧩 3–4 potongan per soal',
      '⏱️ Timer 90 detik/soal + bonus cepat',
      '💡 3 petunjuk & audio bebas diputar',
      '📖 Terjemahan tampil sebagai bantuan'
    ]
  },
  lumayan: {
    key: 'lumayan',
    name: 'Lumayan',
    emoji: '🌟',
    cssClass: 'lvl-lumayan',
    tagline: 'Mulai menantang • Cocok untuk SD kelas 4–6 & muraja\'ah',
    minPieces: 5,
    maxPieces: 6,
    maxQuestions: 6,
    timerSeconds: 60,
    hintsPerSession: 2,
    maxWrongPerQuestion: 3,
    audioLimitPerQuestion: 2,
    translationMode: 'toggle',
    baseScore: 150,
    firstTryBonus: 30,
    speedBonusPerSec: 1,
    maxSpeedBonus: 30,
    hintPenalty: 25,
    wrongPenalty: 20,
    minQuestionScore: 50,
    rulesSummary: [
      '🧩 5–6 potongan per soal',
      '⏱️ Timer 60 detik/soal + bonus cepat',
      '💡 2 petunjuk & audio maks. 2x/soal',
      '🔓 Terbuka setelah lulus Mudah (min. 1⭐)'
    ]
  },
  sulit_banget: {
    key: 'sulit_banget',
    name: 'Sulit Banget',
    emoji: '🔥',
    cssClass: 'lvl-sulit',
    tagline: 'Uji ketelitian hafalan • Cocok untuk SMP/MTs & jagoan tahfidz',
    minPieces: 7,
    maxPieces: 10,
    maxQuestions: 7,
    timerSeconds: 40,
    hintsPerSession: 1,
    maxWrongPerQuestion: 2,
    audioLimitPerQuestion: 0, // hanya setelah benar
    translationMode: 'hidden',
    baseScore: 200,
    firstTryBonus: 50,
    speedBonusPerSec: 2,
    maxSpeedBonus: 50,
    hintPenalty: 40,
    wrongPenalty: 35,
    minQuestionScore: 60,
    rulesSummary: [
      '🧩 7–10 potongan / gabungan ayat',
      '⏱️ Timer ketat 40 detik/soal',
      '💡 1 petunjuk • tanpa arti saat menyusun',
      '🔓 Terbuka setelah lulus Lumayan (min. 2⭐)'
    ]
  }
};

export const LEVEL_ORDER = ['mudah', 'lumayan', 'sulit_banget'];

/**
 * Mengelompokkan array kata Arab menjadi N potongan frasa secara merata
 * tanpa memotong kata atau mengubah karakter apa pun.
 */
function groupWordsIntoPieces(words, minPieces, maxPieces) {
  const totalWords = words.length;
  if (totalWords <= maxPieces) {
    return words.map((w, idx) => ({
      id: `p_${idx}`,
      text: w,
      order: idx,
      tone: idx % 5
    }));
  }

  // Tentukan jumlah potongan target antara minPieces..maxPieces
  const targetCount = Math.min(maxPieces, Math.max(minPieces, Math.ceil(totalWords / 2)));
  const pieces = [];
  let cursor = 0;

  for (let i = 0; i < targetCount; i++) {
    const remainingWords = totalWords - cursor;
    const remainingSlots = targetCount - i;
    const take = Math.ceil(remainingWords / remainingSlots);
    const chunkText = words.slice(cursor, cursor + take).join(' ');
    pieces.push({
      id: `p_${i}`,
      text: chunkText,
      order: i,
      tone: i % 5
    });
    cursor += take;
  }

  // Verifikasi integritas round-trip wajib 100% identik
  if (pieces.map((p) => p.text).join(' ') !== words.join(' ')) {
    throw new Error('Integritas pemotongan ayat gagal!');
  }

  return pieces;
}

/**
 * Mengacak array potongan sehingga urutan acak TIDAK pernah identik dengan jawaban benar.
 */
export function shufflePiecesNotSolved(pieces) {
  const copy = [...pieces];
  if (copy.length <= 1) return copy;

  const isSameAsCorrect = (arr) => arr.every((item, idx) => item.text === pieces[idx].text);

  for (let attempt = 0; attempt < 25; attempt++) {
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    if (!isSameAsCorrect(copy)) return copy;
  }

  // Fallback deterministik: geser rotasi 1 langkah
  const first = copy.shift();
  copy.push(first);
  return copy;
}

/**
 * Membangun daftar soal puzzle untuk satu sesi surah & level tertentu.
 * Ayat yang sangat pendek (1–2 kata) otomatis digabungkan dengan ayat berikutnya
 * agar jumlah potongan selalu memenuhi tantangan tanpa memutus kata di tengah.
 */
export function buildQuestionsForSurah(surah, levelKey) {
  const cfg = LEVEL_CONFIG[levelKey] || LEVEL_CONFIG.mudah;
  const verses = surah.verses;
  const groups = [];

  let i = 0;
  while (i < verses.length) {
    const bundled = [verses[i]];
    let combinedWords = [...verses[i].words];
    i++;

    // Gabungkan ayat berikutnya jika total kata masih kurang dari minPieces
    // (maksimal gabungkan 3 ayat agar tetap nyaman dibaca anak di layar HP)
    while (
      combinedWords.length < cfg.minPieces &&
      i < verses.length &&
      bundled.length < 3
    ) {
      bundled.push(verses[i]);
      combinedWords = combinedWords.concat(verses[i].words);
      i++;
    }

    groups.push({ bundled, combinedWords });
  }

  // Jika jumlah grup terlalu banyak (misal surah panjang seperti An-Naba' / An-Nazi'at),
  // pilih `cfg.maxQuestions` grup yang tersebar merata dari awal sampai akhir surah.
  let selectedGroups = groups;
  if (groups.length > cfg.maxQuestions) {
    selectedGroups = [];
    const step = groups.length / cfg.maxQuestions;
    for (let k = 0; k < cfg.maxQuestions; k++) {
      const baseIdx = Math.floor(k * step);
      const jitterRange = Math.max(1, Math.floor(step));
      const idx = Math.min(groups.length - 1, baseIdx + Math.floor(Math.random() * jitterRange));
      if (!selectedGroups.includes(groups[idx])) {
        selectedGroups.push(groups[idx]);
      }
    }
    // Pastikan tetap berurutan sesuai nomor ayat surah
    selectedGroups.sort((a, b) => a.bundled[0].nomor_ayat - b.bundled[0].nomor_ayat);
  }

  return selectedGroups.map((grp, qIndex) => {
    const pieces = groupWordsIntoPieces(grp.combinedWords, cfg.minPieces, cfg.maxPieces);
    const firstAyah = grp.bundled[0].nomor_ayat;
    const lastAyah = grp.bundled[grp.bundled.length - 1].nomor_ayat;
    const ayahLabel = firstAyah === lastAyah ? `Ayat ${firstAyah}` : `Ayat ${firstAyah}–${lastAyah}`;

    const fullArabic = grp.bundled.map((v) => v.teks_arab).join(' ۝ ');
    const fullTranslation = grp.bundled
      .map((v) => (grp.bundled.length > 1 ? `(${v.nomor_ayat}) ${v.terjemahan_id}` : v.terjemahan_id))
      .join(' ');

    return {
      questionIndex: qIndex,
      surahNumber: surah.nomor_surah,
      surahName: surah.nama_latin,
      ayahLabel,
      verses: grp.bundled,
      fullArabic,
      fullTranslation,
      correctPieces: pieces,
      shuffledPieces: shufflePiecesNotSolved(pieces)
    };
  });
}

/**
 * Validasi susunan jawaban pemain terhadap kunci.
 * Mendukung potongan teks identik (lafaz berulang) agar tidak salah dinilai.
 */
export function validateArrangement(placedPieces, correctPieces) {
  const results = placedPieces.map((piece, idx) => {
    if (!piece) return false;
    return piece.text === correctPieces[idx].text;
  });

  const allCorrect = results.length === correctPieces.length && results.every(Boolean);
  const wrongIndices = results
    .map((ok, idx) => (ok ? -1 : idx))
    .filter((idx) => idx !== -1);

  return { allCorrect, slotValidity: results, wrongIndices };
}

/**
 * Menghitung skor untuk satu soal yang berhasil dijawab benar.
 */
export function calculateQuestionScore(levelKey, { wrongAttempts, hintsUsed, secondsLeft }) {
  const cfg = LEVEL_CONFIG[levelKey] || LEVEL_CONFIG.mudah;
  let score = cfg.baseScore;

  if (wrongAttempts === 0 && hintsUsed === 0) {
    score += cfg.firstTryBonus;
  }

  if (cfg.timerSeconds && secondsLeft > 0 && cfg.speedBonusPerSec > 0) {
    const speedBonus = Math.min(cfg.maxSpeedBonus, secondsLeft * cfg.speedBonusPerSec);
    score += speedBonus;
  }

  score -= wrongAttempts * cfg.wrongPenalty;
  score -= hintsUsed * cfg.hintPenalty;

  return Math.max(cfg.minQuestionScore, Math.round(score));
}

/**
 * Menghitung perolehan bintang (0–3) pada akhir sesi.
 */
export function calculateSessionStars(levelKey, { totalScore, answeredCorrectCount, totalQuestions, timedOut }) {
  const cfg = LEVEL_CONFIG[levelKey] || LEVEL_CONFIG.mudah;
  if (timedOut && answeredCorrectCount === 0) return 0;

  const maxStandardScore = totalQuestions * (cfg.baseScore + cfg.firstTryBonus);
  const ratio = maxStandardScore > 0 ? totalScore / maxStandardScore : 0;

  if (answeredCorrectCount < totalQuestions && ratio < 0.6) return 0;
  if (ratio >= 0.9 && !timedOut && answeredCorrectCount === totalQuestions) return 3;
  if (ratio >= 0.75) return 2;
  if (ratio >= 0.6) return 1;
  return 0;
}
