/**
 * storageManager.js
 * Menyimpan profil pemain, profil usia/tema (Anak / Remaja / Dewasa + Mode Gelap),
 * progres 114 surah (30 Juz), riwayat Ujian Tasmi' / Munaqasyah (Mumtaz – Naqish),
 * antrean Muraja'ah Pintar, dan Leaderboard di localStorage.
 *
 * Migrasi otomatis & aman dari v1 (sambungayat_v1_state) ke v2.
 */

const STORAGE_KEY_V2 = 'sambungayat_v2_state';
const STORAGE_KEY_V1 = 'sambungayat_v1_state';

const DEFAULT_STATE = {
  version: 2,
  player: {
    name: "Sahabat Qur'an",
    avatar: '🧒',
    ageProfile: 'kids' // 'kids' | 'teen' | 'adult'
  },
  settings: {
    theme: 'kids', // 'kids' | 'teen' | 'adult' | 'adult-dark'
    murottalEnabled: true,
    sfxEnabled: true,
    sfxStyle: 'cartoon', // 'cartoon' | 'subtle'
    timerEnabled: true,
    fontSize: 'large', // 'normal' | 'large' | 'xlarge'
    showTranslationEasy: true,
    unlockAllLevels: false,
    hasSeenHowto: false
  },
  // progress[surahNumber][levelKey] = { stars: 0..3, bestScore: number, bestNilai: 0..100, bestGradeKey: string, plays: number }
  progress: {},
  // examHistory: array of { id, scopeId, scopeTitle, modeLabel, questionCount, nilai, gradeKey, gradeLabel, stars, breakdown, score, durationSec, tahsinStatus, date }
  examHistory: [],
  // murajaahQueue: array of { key, surahNum, surahName, ayahNum, juz, mistakes, lastGrade, updatedAt }
  murajaahQueue: [],
  // leaderboard: array of { id, name, avatar, surahNum, surahName, level, score, nilai, gradeLabel, stars, accuracy, date }
  leaderboard: []
};

export function loadState() {
  try {
    let raw = localStorage.getItem(STORAGE_KEY_V2);
    let isMigration = false;
    if (!raw) {
      raw = localStorage.getItem(STORAGE_KEY_V1);
      isMigration = Boolean(raw);
    }
    if (!raw) return structuredClone(DEFAULT_STATE);

    const parsed = JSON.parse(raw);
    const merged = {
      version: 2,
      player: { ...DEFAULT_STATE.player, ...(parsed.player || {}) },
      settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
      progress: parsed.progress || {},
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
      murajaahQueue: Array.isArray(parsed.murajaahQueue) ? parsed.murajaahQueue : [],
      leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : []
    };

    if (isMigration) {
      saveState(merged);
    }
    return merged;
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(state));
  } catch (err) {
    console.warn('Gagal menyimpan ke localStorage:', err);
  }
}

/**
 * Menerapkan preset yang nyaman saat user mengganti Profil Usia (Anak / Remaja / Dewasa).
 */
export function applyAgeProfilePreset(state, ageProfile, { darkMode = false } = {}) {
  state.player.ageProfile = ageProfile;
  if (ageProfile === 'kids') {
    state.settings.theme = 'kids';
    state.settings.sfxStyle = 'cartoon';
    state.settings.sfxEnabled = true;
    state.settings.showTranslationEasy = true;
    if (!['🧒', '👧', '👦', '🌟', '🦁', '🐼'].includes(state.player.avatar)) {
      state.player.avatar = '🧒';
    }
  } else if (ageProfile === 'teen') {
    state.settings.theme = 'teen';
    state.settings.sfxStyle = 'subtle';
    state.settings.sfxEnabled = true;
    state.settings.unlockAllLevels = true;
    if (state.player.avatar === '🧒') {
      state.player.avatar = '🎓';
    }
  } else {
    state.settings.theme = darkMode ? 'adult-dark' : 'adult';
    state.settings.sfxStyle = 'subtle';
    state.settings.sfxEnabled = true;
    state.settings.unlockAllLevels = true;
    if (state.player.avatar === '🧒') {
      state.player.avatar = '🕌';
    }
  }
  saveState(state);
}

export function getSurahLevelProgress(state, surahNum, levelKey) {
  const s = state.progress[String(surahNum)];
  if (!s || !s[levelKey]) {
    return { stars: 0, bestScore: 0, bestNilai: 0, bestGradeKey: null, plays: 0 };
  }
  return {
    stars: s[levelKey].stars || 0,
    bestScore: s[levelKey].bestScore || 0,
    bestNilai: s[levelKey].bestNilai || 0,
    bestGradeKey: s[levelKey].bestGradeKey || null,
    plays: s[levelKey].plays || 0
  };
}

export function getSurahTotalStars(state, surahNum) {
  const s = state.progress[String(surahNum)];
  if (!s) return 0;
  return (s.mudah?.stars || 0) + (s.lumayan?.stars || 0) + (s.sulit_banget?.stars || 0);
}

export function getSurahBestNilai(state, surahNum) {
  const s = state.progress[String(surahNum)];
  if (!s) return 0;
  return Math.max(s.mudah?.bestNilai || 0, s.lumayan?.bestNilai || 0, s.sulit_banget?.bestNilai || 0);
}

export function isSurahPassed(state, surahNum) {
  const s = state.progress[String(surahNum)];
  if (!s) return false;
  return (
    (s.mudah?.stars || 0) >= 1 ||
    (s.lumayan?.stars || 0) >= 1 ||
    (s.sulit_banget?.stars || 0) >= 1
  );
}

export function isLevelUnlocked(state, surahNum, levelKey) {
  if (state.settings.unlockAllLevels || state.player.ageProfile !== 'kids') return true;
  if (levelKey === 'mudah') return true;
  if (levelKey === 'lumayan') {
    return getSurahLevelProgress(state, surahNum, 'mudah').stars >= 1;
  }
  if (levelKey === 'sulit_banget') {
    return getSurahLevelProgress(state, surahNum, 'lumayan').stars >= 2;
  }
  return false;
}

export function recordGameResult(
  state,
  {
    surahNum,
    surahName,
    levelKey,
    score,
    nilai = 0,
    gradeKey = null,
    gradeLabel = '',
    stars,
    accuracy,
    playerName = null,
    playerAvatar = null,
    updateSoloProgress = true
  }
) {
  const newlyUnlocked = [];

  if (updateSoloProgress && surahNum) {
    const key = String(surahNum);
    if (!state.progress[key]) state.progress[key] = {};

    const prev = state.progress[key][levelKey] || { stars: 0, bestScore: 0, bestNilai: 0, bestGradeKey: null, plays: 0 };
    const wasLumayanUnlocked = isLevelUnlocked(state, surahNum, 'lumayan');
    const wasSulitUnlocked = isLevelUnlocked(state, surahNum, 'sulit_banget');

    const bestNilai = Math.max(prev.bestNilai || 0, nilai || 0);
    state.progress[key][levelKey] = {
      stars: Math.max(prev.stars || 0, stars || 0),
      bestScore: Math.max(prev.bestScore || 0, score || 0),
      bestNilai,
      bestGradeKey: nilai >= (prev.bestNilai || 0) ? gradeKey : prev.bestGradeKey,
      plays: (prev.plays || 0) + 1
    };

    if (!wasLumayanUnlocked && isLevelUnlocked(state, surahNum, 'lumayan')) {
      newlyUnlocked.push('Lumayan');
    }
    if (!wasSulitUnlocked && isLevelUnlocked(state, surahNum, 'sulit_banget')) {
      newlyUnlocked.push('Sulit Banget');
    }
  }

  if (score > 0) {
    state.leaderboard.push({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: playerName || state.player.name || "Sahabat Qur'an",
      avatar: playerAvatar || state.player.avatar || '🧒',
      surahNum: surahNum || 0,
      surahName,
      level: levelKey,
      score,
      nilai,
      gradeLabel,
      stars,
      accuracy,
      date: new Date().toISOString()
    });
    state.leaderboard.sort((a, b) => b.score - a.score || (b.nilai || 0) - (a.nilai || 0));
    state.leaderboard = state.leaderboard.slice(0, 80);
  }

  saveState(state);
  return { newlyUnlocked };
}

/**
 * Menyimpan laporan Ujian Tasmi' / Munaqasyah (maks 30 riwayat terbaru).
 */
export function recordExamReport(state, report) {
  const entry = {
    id: `exam_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ...report,
    tahsinStatus: report.tahsinStatus || 'belum_dinilai',
    date: new Date().toISOString()
  };
  state.examHistory.unshift(entry);
  state.examHistory = state.examHistory.slice(0, 30);
  saveState(state);
  return entry;
}

export function updateExamTahsinStatus(state, examId, tahsinStatus) {
  const found = state.examHistory.find((e) => e.id === examId);
  if (found) {
    found.tahsinStatus = tahsinStatus;
    saveState(state);
  }
}

/**
 * Menambahkan ayat yang sempat keliru / butuh pengulangan ke Antrean Muraja'ah Pintar.
 */
export function addItemsToMurajaahQueue(state, items) {
  if (!Array.isArray(items) || items.length === 0) return;

  for (const item of items) {
    const key = `${item.surahNum}:${item.ayahNum}`;
    const existing = state.murajaahQueue.find((x) => x.key === key);
    if (existing) {
      existing.mistakes = (existing.mistakes || 1) + 1;
      existing.lastGrade = item.lastGrade || existing.lastGrade;
      existing.updatedAt = new Date().toISOString();
    } else {
      state.murajaahQueue.unshift({
        key,
        surahNum: Number(item.surahNum),
        surahName: item.surahName,
        ayahNum: Number(item.ayahNum),
        juz: Number(item.juz || 30),
        mistakes: 1,
        lastGrade: item.lastGrade || 'Naqish',
        updatedAt: new Date().toISOString()
      });
    }
  }

  // Batasi maksimal 60 ayat agar tetap fokus & ringan
  state.murajaahQueue = state.murajaahQueue.slice(0, 60);
  saveState(state);
}

/**
 * Menghapus ayat dari Antrean Muraja'ah setelah berhasil dijawab mantap di sesi Muraja'ah.
 */
export function removeMasteredFromMurajaah(state, masteredRefs) {
  if (!Array.isArray(masteredRefs) || masteredRefs.length === 0) return;
  const set = new Set(masteredRefs.map((r) => `${r.surahNum}:${r.ayahNum}`));
  state.murajaahQueue = state.murajaahQueue.filter((item) => !set.has(item.key));
  saveState(state);
}

export function clearMurajaahQueue(state) {
  state.murajaahQueue = [];
  saveState(state);
}

/**
 * Statistik menyeluruh 30 Juz & 114 Surah.
 */
export function getSummaryStats(state, indexData = null) {
  const totalSurahs = indexData?.surahs?.length || 114;
  let totalStars = 0;
  let completedSurahs = 0;
  let shortSurahsCompleted = 0;
  let bestScore = 0;
  let nilaiSum = 0;
  let nilaiCount = 0;

  for (const surahKey of Object.keys(state.progress)) {
    const num = Number(surahKey);
    const entry = state.progress[surahKey];
    const sStars = (entry.mudah?.stars || 0) + (entry.lumayan?.stars || 0) + (entry.sulit_banget?.stars || 0);
    totalStars += sStars;

    if (isSurahPassed(state, num)) {
      completedSurahs++;
      if (num >= 95 && num <= 114) shortSurahsCompleted++;
    }

    const bestN = getSurahBestNilai(state, num);
    if (bestN > 0) {
      nilaiSum += bestN;
      nilaiCount++;
    }

    for (const lvl of ['mudah', 'lumayan', 'sulit_banget']) {
      if ((entry[lvl]?.bestScore || 0) > bestScore) {
        bestScore = entry[lvl].bestScore;
      }
    }
  }

  for (const lb of state.leaderboard) {
    if (lb.score > bestScore) bestScore = lb.score;
  }

  // Hitung jumlah Juz tuntas (seluruh surah di juz tsb lulus >= 1 bintang)
  let completedJuzCount = 0;
  const juzStats = [];
  if (indexData?.juzs) {
    for (const j of indexData.juzs) {
      const doneInJuz = j.surah_numbers.filter((sn) => isSurahPassed(state, sn)).length;
      const pct = j.surah_numbers.length > 0 ? Math.round((doneInJuz / j.surah_numbers.length) * 100) : 0;
      if (doneInJuz === j.surah_numbers.length && j.surah_numbers.length > 0) {
        completedJuzCount++;
      }
      juzStats.push({
        juz: j.juz,
        doneSurahs: doneInJuz,
        totalSurahs: j.surah_numbers.length,
        percent: pct
      });
    }
  }

  // Rata-rata nilai dari progres surah + riwayat ujian
  for (const ex of state.examHistory) {
    if (typeof ex.nilai === 'number') {
      nilaiSum += ex.nilai;
      nilaiCount++;
    }
  }
  const avgNilai = nilaiCount > 0 ? Math.round(nilaiSum / nilaiCount) : 0;

  return {
    totalStars,
    maxStars: totalSurahs * 9,
    completedSurahs,
    shortSurahsCompleted,
    totalSurahs,
    percentSurahs: Math.round((completedSurahs / totalSurahs) * 100),
    completedJuzCount,
    juzStats,
    bestScore,
    avgNilai,
    murajaahCount: state.murajaahQueue.length,
    examCount: state.examHistory.length
  };
}

export function resetProgressOnly(state) {
  state.progress = {};
  state.examHistory = [];
  state.murajaahQueue = [];
  saveState(state);
}

export function clearLeaderboard(state) {
  state.leaderboard = [];
  saveState(state);
}
