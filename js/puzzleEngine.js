/**
 * puzzleEngine.js
 * Mesin pembentuk potongan puzzle Al-Qur'an (RTL) 1–30 Juz,
 * pemecahan aman ayat panjang (mis. Al-Baqarah: 282),
 * mode Sambung Ayat Berikutnya (gaya MHQ / Tasmi'),
 * validasi jawaban, dan perhitungan skor.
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
    tagline: 'Mulai menantang • Cocok untuk SD atas, SMP & muraja\'ah',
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
      '🔓 Terbuka setelah lulus Mudah (min. Maqbul / 1⭐)'
    ]
  },
  sulit_banget: {
    key: 'sulit_banget',
    name: 'Sulit Banget',
    emoji: '🔥',
    cssClass: 'lvl-sulit',
    tagline: 'Uji ketelitian hafalan • Cocok untuk Remaja, Santri & Dewasa',
    minPieces: 7,
    maxPieces: 10,
    maxQuestions: 7,
    timerSeconds: 45,
    hintsPerSession: 1,
    maxWrongPerQuestion: 2,
    audioLimitPerQuestion: 0,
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
      '⏱️ Timer ketat 45 detik/soal',
      '💡 1 petunjuk • tanpa arti saat menyusun',
      '🔓 Terbuka setelah lulus Lumayan (min. Jayyid / 2⭐)'
    ]
  }
};

export const LEVEL_ORDER = ['mudah', 'lumayan', 'sulit_banget'];

const HAS_WAQF_MARK_RE = /[\u06D6-\u06DC\u06E9]/;
const LONG_VERSE_WORD_THRESHOLD = 28;
const SEGMENT_TARGET_WORDS = 18;

/**
 * Memecah ayat yang sangat panjang (> 28 kata, seperti QS. Al-Baqarah: 282)
 * menjadi beberapa segmen bacaan (maqra') yang nyaman di layar HP tanpa memutus kata/harakat.
 * Memprioritaskan jeda pada tanda waqaf mushaf bila tersedia di rentang kata 12..24.
 */
export function splitLongVerseIntoSegments(verse) {
  const words = verse.words;
  if (words.length <= LONG_VERSE_WORD_THRESHOLD) {
    return [
      {
        words,
        text: verse.teks_arab,
        partIndex: 0,
        totalParts: 1
      }
    ];
  }

  const segments = [];
  let cursor = 0;

  while (cursor < words.length) {
    const remaining = words.length - cursor;
    if (remaining <= LONG_VERSE_WORD_THRESHOLD) {
      segments.push(words.slice(cursor));
      break;
    }

    // Cari tanda waqaf alami antara indeks +11 s.d. +24
    let cutLen = SEGMENT_TARGET_WORDS;
    let foundWaqf = -1;
    const minCut = 11;
    const maxCut = Math.min(24, remaining - 6);

    for (let len = minCut; len <= maxCut; len++) {
      if (HAS_WAQF_MARK_RE.test(words[cursor + len - 1])) {
        foundWaqf = len;
        if (len >= 15) break;
      }
    }

    if (foundWaqf !== -1) {
      cutLen = foundWaqf;
    } else {
      // Bagi rata agar segmen terakhir tidak terlalu pendek
      const partsLeft = Math.ceil(remaining / SEGMENT_TARGET_WORDS);
      cutLen = Math.ceil(remaining / partsLeft);
    }

    segments.push(words.slice(cursor, cursor + cutLen));
    cursor += cutLen;
  }

  // Verifikasi integritas round-trip segmen
  const rebuilt = segments.map((seg) => seg.join(' ')).join(' ');
  if (rebuilt !== verse.teks_arab) {
    throw new Error(`Integritas segmentasi ayat panjang gagal pada QS ${verse.surah_number}:${verse.nomor_ayat}`);
  }

  return segments.map((segWords, idx) => ({
    words: segWords,
    text: segWords.join(' '),
    partIndex: idx,
    totalParts: segments.length
  }));
}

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

  const first = copy.shift();
  copy.push(first);
  return copy;
}

function buildSingleArrangeQuestion({ surah, bundled, combinedWords, partInfo = null, levelKey, qIndex }) {
  const cfg = LEVEL_CONFIG[levelKey] || LEVEL_CONFIG.mudah;
  const pieces = groupWordsIntoPieces(combinedWords, cfg.minPieces, cfg.maxPieces);
  const firstAyah = bundled[0].nomor_ayat;
  const lastAyah = bundled[bundled.length - 1].nomor_ayat;

  let ayahLabel = firstAyah === lastAyah ? `Ayat ${firstAyah}` : `Ayat ${firstAyah}–${lastAyah}`;
  if (partInfo && partInfo.totalParts > 1) {
    ayahLabel += ` (Bag. ${partInfo.partIndex + 1}/${partInfo.totalParts})`;
  }

  const fullArabic = partInfo && partInfo.totalParts > 1
    ? partInfo.text
    : bundled.map((v) => v.teks_arab).join(' ۝ ');

  const fullTranslation = bundled
    .map((v) => (bundled.length > 1 ? `(${v.nomor_ayat}) ${v.terjemahan_id}` : v.terjemahan_id))
    .join(' ');

  return {
    type: 'arrange',
    questionIndex: qIndex,
    surahNumber: surah.nomor_surah,
    surahName: surah.nama_latin,
    juz: bundled[0].juz || surah.juz || surah.primary_juz || 30,
    ayahNumber: firstAyah,
    ayahLabel,
    verses: bundled,
    fullArabic,
    fullTranslation,
    correctPieces: pieces,
    shuffledPieces: shufflePiecesNotSolved(pieces)
  };
}

/**
 * Membangun daftar soal puzzle untuk satu surah (atau slice juz dari surah panjang) & level tertentu.
 */
export function buildQuestionsForSurah(surah, levelKey, { maxQuestionsOverride = null } = {}) {
  const cfg = LEVEL_CONFIG[levelKey] || LEVEL_CONFIG.mudah;
  const maxQ = maxQuestionsOverride || cfg.maxQuestions;
  const verses = surah.verses;
  const candidates = [];

  let i = 0;
  while (i < verses.length) {
    const v = verses[i];

    // Jika ayat sangat panjang (> 28 kata), pecah menjadi segmen bacaan aman
    if (v.words.length > LONG_VERSE_WORD_THRESHOLD) {
      const segs = splitLongVerseIntoSegments(v);
      for (const seg of segs) {
        candidates.push({
          bundled: [v],
          combinedWords: seg.words,
          partInfo: seg
        });
      }
      i++;
      continue;
    }

    const bundled = [v];
    let combinedWords = [...v.words];
    i++;

    // Gabungkan ayat pendek berikutnya jika total kata masih kurang dari minPieces
    while (
      combinedWords.length < cfg.minPieces &&
      i < verses.length &&
      bundled.length < 3 &&
      verses[i].words.length <= LONG_VERSE_WORD_THRESHOLD &&
      combinedWords.length + verses[i].words.length <= LONG_VERSE_WORD_THRESHOLD
    ) {
      bundled.push(verses[i]);
      combinedWords = combinedWords.concat(verses[i].words);
      i++;
    }

    candidates.push({ bundled, combinedWords, partInfo: null });
  }

  // Pastikan kandidat terakhir tidak pernah hanya 1 kata (jika ayat terakhir sangat pendek, gabung dengan sebelumnya)
  if (candidates.length > 1) {
    const last = candidates[candidates.length - 1];
    const prev = candidates[candidates.length - 2];
    if (last.combinedWords.length < 2 && !prev.partInfo && !last.partInfo) {
      prev.bundled = prev.bundled.concat(last.bundled);
      prev.combinedWords = prev.combinedWords.concat(last.combinedWords);
      candidates.pop();
    }
  }

  let selected = candidates;
  if (candidates.length > maxQ) {
    selected = [];
    const step = candidates.length / maxQ;
    for (let k = 0; k < maxQ; k++) {
      const baseIdx = Math.floor(k * step);
      const jitterRange = Math.max(1, Math.floor(step));
      const idx = Math.min(candidates.length - 1, baseIdx + Math.floor(Math.random() * jitterRange));
      if (!selected.includes(candidates[idx])) {
        selected.push(candidates[idx]);
      }
    }
    selected.sort((a, b) => a.bundled[0].nomor_ayat - b.bundled[0].nomor_ayat);
  }

  return selected.map((item, qIndex) =>
    buildSingleArrangeQuestion({
      surah,
      bundled: item.bundled,
      combinedWords: item.combinedWords,
      partInfo: item.partInfo,
      levelKey,
      qIndex
    })
  );
}

/**
 * Membangun soal gaya MHQ "Sambung Ayat Berikutnya":
 * Menampilkan 1 ayat pancingan (+ audio opsional), lalu pemain memilih ayat kelanjutannya dari 4 opsi.
 */
function buildContinueQuestion(surah, promptIndex, allPoolVerses, qIndex) {
  const promptVerse = surah.verses[promptIndex];
  const nextVerse = surah.verses[promptIndex + 1];

  // Ambil 3 pengecoh (prioritaskan ayat lain di surah yang sama, sisanya dari pool cakupan)
  const sameSurahDistractors = surah.verses.filter(
    (v) =>
      v.nomor_ayat !== promptVerse.nomor_ayat &&
      v.nomor_ayat !== nextVerse.nomor_ayat &&
      v.teks_arab !== nextVerse.teks_arab
  );

  const otherDistractors = allPoolVerses.filter(
    (item) =>
      !(item.surah.nomor_surah === surah.nomor_surah && item.verse.nomor_ayat === nextVerse.nomor_ayat) &&
      !(item.surah.nomor_surah === surah.nomor_surah && item.verse.nomor_ayat === promptVerse.nomor_ayat) &&
      item.verse.teks_arab !== nextVerse.teks_arab
  );

  const distractors = [];
  const usedTexts = new Set([nextVerse.teks_arab, promptVerse.teks_arab]);

  const shuffledSame = [...sameSurahDistractors].sort(() => Math.random() - 0.5);
  for (const v of shuffledSame) {
    if (distractors.length >= 2) break;
    if (!usedTexts.has(v.teks_arab)) {
      usedTexts.add(v.teks_arab);
      distractors.push({
        id: `opt_${surah.nomor_surah}_${v.nomor_ayat}`,
        text: v.teks_arab,
        surahName: surah.nama_latin,
        ayahNum: v.nomor_ayat,
        isCorrect: false
      });
    }
  }

  const shuffledOther = [...otherDistractors].sort(() => Math.random() - 0.5);
  for (const item of shuffledOther) {
    if (distractors.length >= 3) break;
    if (!usedTexts.has(item.verse.teks_arab)) {
      usedTexts.add(item.verse.teks_arab);
      distractors.push({
        id: `opt_${item.surah.nomor_surah}_${item.verse.nomor_ayat}`,
        text: item.verse.teks_arab,
        surahName: item.surah.nama_latin,
        ayahNum: item.verse.nomor_ayat,
        isCorrect: false
      });
    }
  }

  // Jika masih kurang 3 pengecoh, tambah dari surah sama
  for (const v of shuffledSame) {
    if (distractors.length >= 3) break;
    if (!usedTexts.has(v.teks_arab)) {
      usedTexts.add(v.teks_arab);
      distractors.push({
        id: `opt_${surah.nomor_surah}_${v.nomor_ayat}`,
        text: v.teks_arab,
        surahName: surah.nama_latin,
        ayahNum: v.nomor_ayat,
        isCorrect: false
      });
    }
  }

  const options = [
    {
      id: `opt_${surah.nomor_surah}_${nextVerse.nomor_ayat}_true`,
      text: nextVerse.teks_arab,
      surahName: surah.nama_latin,
      ayahNum: nextVerse.nomor_ayat,
      isCorrect: true
    },
    ...distractors
  ].sort(() => Math.random() - 0.5);

  return {
    type: 'continue',
    questionIndex: qIndex,
    surahNumber: surah.nomor_surah,
    surahName: surah.nama_latin,
    juz: nextVerse.juz || surah.juz || 30,
    ayahNumber: nextVerse.nomor_ayat,
    ayahLabel: `Sambung Ayat ${promptVerse.nomor_ayat} ➔ ${nextVerse.nomor_ayat}`,
    promptVerse,
    correctNextVerse: nextVerse,
    options,
    verses: [promptVerse, nextVerse],
    fullArabic: `${promptVerse.teks_arab} ۝ ${nextVerse.teks_arab}`,
    fullTranslation: `(${promptVerse.nomor_ayat}) ${promptVerse.terjemahan_id} (${nextVerse.nomor_ayat}) ${nextVerse.terjemahan_id}`,
    correctPieces: [],
    shuffledPieces: []
  };
}

/**
 * Membangun paket soal Ujian Tasmi' / Munaqasyah lintas surah & juz.
 * questionMode: 'mixed' | 'arrange' | 'continue'
 */
export function buildQuestionsForExam({
  surahBuckets,
  questionCount = 10,
  questionMode = 'mixed',
  levelKey = 'lumayan'
}) {
  if (!surahBuckets || surahBuckets.length === 0) return [];

  const allPoolVerses = [];
  for (const s of surahBuckets) {
    for (const v of s.verses) {
      allPoolVerses.push({ surah: s, verse: v });
    }
  }

  // Acak urutan bucket surah agar soal tersebar merata lintas juz & surah
  const shuffledSurahs = [...surahBuckets].sort(() => Math.random() - 0.5);
  const questions = [];
  const usedKeys = new Set();

  let safety = 0;
  while (questions.length < questionCount && safety < questionCount * 15) {
    safety++;
    const surah = shuffledSurahs[(questions.length + safety) % shuffledSurahs.length];
    if (!surah.verses || surah.verses.length === 0) continue;

    let wantContinue = false;
    if (questionMode === 'continue') {
      wantContinue = true;
    } else if (questionMode === 'mixed') {
      wantContinue = questions.length % 2 === 1;
    }

    if (wantContinue && surah.verses.length >= 2) {
      const promptIdx = Math.floor(Math.random() * (surah.verses.length - 1));
      const key = `c_${surah.nomor_surah}_${surah.verses[promptIdx].nomor_ayat}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);

      questions.push(buildContinueQuestion(surah, promptIdx, allPoolVerses, questions.length));
    } else {
      const vIdx = Math.floor(Math.random() * surah.verses.length);
      const v = surah.verses[vIdx];
      const key = `a_${surah.nomor_surah}_${v.nomor_ayat}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);

      const cfg = LEVEL_CONFIG[levelKey] || LEVEL_CONFIG.lumayan;

      if (v.words.length > LONG_VERSE_WORD_THRESHOLD) {
        const segs = splitLongVerseIntoSegments(v);
        const seg = segs[Math.floor(Math.random() * segs.length)];
        questions.push(
          buildSingleArrangeQuestion({
            surah,
            bundled: [v],
            combinedWords: seg.words,
            partInfo: seg,
            levelKey,
            qIndex: questions.length
          })
        );
      } else {
        const bundled = [v];
        let combinedWords = [...v.words];
        let nextIdx = vIdx + 1;
        while (
          combinedWords.length < cfg.minPieces &&
          nextIdx < surah.verses.length &&
          bundled.length < 3 &&
          surah.verses[nextIdx].words.length <= LONG_VERSE_WORD_THRESHOLD &&
          combinedWords.length + surah.verses[nextIdx].words.length <= LONG_VERSE_WORD_THRESHOLD
        ) {
          bundled.push(surah.verses[nextIdx]);
          combinedWords = combinedWords.concat(surah.verses[nextIdx].words);
          nextIdx++;
        }

        // Jika berada di ujung surah & total kata masih < 3, gabung dengan ayat sebelumnya
        let prevIdx = vIdx - 1;
        while (
          combinedWords.length < Math.min(cfg.minPieces, 3) &&
          prevIdx >= 0 &&
          bundled.length < 3 &&
          surah.verses[prevIdx].words.length <= LONG_VERSE_WORD_THRESHOLD &&
          combinedWords.length + surah.verses[prevIdx].words.length <= LONG_VERSE_WORD_THRESHOLD
        ) {
          bundled.unshift(surah.verses[prevIdx]);
          combinedWords = [...surah.verses[prevIdx].words, ...combinedWords];
          prevIdx--;
        }

        if (combinedWords.length < 2) continue;

        questions.push(
          buildSingleArrangeQuestion({
            surah,
            bundled,
            combinedWords,
            partInfo: null,
            levelKey,
            qIndex: questions.length
          })
        );
      }
    }
  }

  return questions;
}

/**
 * Membangun soal khusus Mode Muraja'ah Pintar dari daftar ayat lemah.
 */
export function buildQuestionsForMurajaah(loadedItems, levelKey = 'lumayan') {
  const cfg = LEVEL_CONFIG[levelKey] || LEVEL_CONFIG.lumayan;
  return loadedItems.map((item, qIndex) => {
    const { surah, verse } = item;
    if (verse.words.length > LONG_VERSE_WORD_THRESHOLD) {
      const segs = splitLongVerseIntoSegments(verse);
      const seg = segs[0];
      return buildSingleArrangeQuestion({
        surah,
        bundled: [verse],
        combinedWords: seg.words,
        partInfo: seg,
        levelKey,
        qIndex
      });
    }

    // Jika ayat sangat pendek (1–2 kata, mis. Al-Baqarah:1 "الم" atau Al-Fajr:1 "والفجر"),
    // gabungkan dengan ayat tetangga agar selalu menghasilkan >= 3 potongan yang bisa diacak!
    const bundled = [verse];
    let combinedWords = [...verse.words];
    const vIdx = surah.verses ? surah.verses.findIndex((v) => v.nomor_ayat === verse.nomor_ayat) : -1;

    if (vIdx !== -1) {
      let nextIdx = vIdx + 1;
      while (
        combinedWords.length < Math.min(cfg.minPieces, 4) &&
        nextIdx < surah.verses.length &&
        bundled.length < 3 &&
        surah.verses[nextIdx].words.length <= LONG_VERSE_WORD_THRESHOLD
      ) {
        bundled.push(surah.verses[nextIdx]);
        combinedWords = combinedWords.concat(surah.verses[nextIdx].words);
        nextIdx++;
      }

      let prevIdx = vIdx - 1;
      while (
        combinedWords.length < 3 &&
        prevIdx >= 0 &&
        bundled.length < 3 &&
        surah.verses[prevIdx].words.length <= LONG_VERSE_WORD_THRESHOLD
      ) {
        bundled.unshift(surah.verses[prevIdx]);
        combinedWords = [...surah.verses[prevIdx].words, ...combinedWords];
        prevIdx--;
      }
    }

    return buildSingleArrangeQuestion({
      surah,
      bundled,
      combinedWords,
      partInfo: null,
      levelKey,
      qIndex
    });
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
 * Menghitung skor poin game untuk satu soal yang berhasil dijawab benar.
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
