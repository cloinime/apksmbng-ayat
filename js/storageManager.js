/**
 * storageManager.js
 * Menyimpan profil panggilan, progres 37 surah, pengaturan, dan Leaderboard di localStorage.
 * 100% client-side, tanpa login dan tanpa database server (siap GitHub Pages).
 */

const STORAGE_KEY = 'sambungayat_v1_state';

const DEFAULT_STATE = {
  player: {
    name: "Sahabat Qur'an",
    avatar: '🧒'
  },
  settings: {
    murottalEnabled: true,
    sfxEnabled: true,
    timerEnabled: true,
    fontSize: 'large', // normal | large | xlarge
    showTranslationEasy: true,
    unlockAllLevels: false,
    hasSeenHowto: false
  },
  // progress[surahNumber][levelKey] = { stars: 0..3, bestScore: number, plays: number }
  progress: {},
  // leaderboard: array of { id, name, avatar, surahNum, surahName, level, score, stars, accuracy, date }
  leaderboard: []
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      player: { ...DEFAULT_STATE.player, ...(parsed.player || {}) },
      settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
      progress: parsed.progress || {},
      leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : []
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Gagal menyimpan ke localStorage:', err);
  }
}

export function getSurahLevelProgress(state, surahNum, levelKey) {
  const s = state.progress[String(surahNum)];
  if (!s || !s[levelKey]) {
    return { stars: 0, bestScore: 0, plays: 0 };
  }
  return s[levelKey];
}

export function getSurahTotalStars(state, surahNum) {
  const s = state.progress[String(surahNum)];
  if (!s) return 0;
  return (s.mudah?.stars || 0) + (s.lumayan?.stars || 0) + (s.sulit_banget?.stars || 0);
}

export function isLevelUnlocked(state, surahNum, levelKey) {
  if (state.settings.unlockAllLevels) return true;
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
  { surahNum, surahName, levelKey, score, stars, accuracy, playerName = null, playerAvatar = null, updateSoloProgress = true }
) {
  const key = String(surahNum);
  const newlyUnlocked = [];

  if (updateSoloProgress) {
    if (!state.progress[key]) state.progress[key] = {};

    const prev = state.progress[key][levelKey] || { stars: 0, bestScore: 0, plays: 0 };
    const wasLumayanUnlocked = isLevelUnlocked(state, surahNum, 'lumayan');
    const wasSulitUnlocked = isLevelUnlocked(state, surahNum, 'sulit_banget');

    state.progress[key][levelKey] = {
      stars: Math.max(prev.stars, stars),
      bestScore: Math.max(prev.bestScore, score),
      plays: prev.plays + 1
    };

    if (!wasLumayanUnlocked && isLevelUnlocked(state, surahNum, 'lumayan')) {
      newlyUnlocked.push('Lumayan');
    }
    if (!wasSulitUnlocked && isLevelUnlocked(state, surahNum, 'sulit_banget')) {
      newlyUnlocked.push('Sulit Banget');
    }
  }

  // Tambahkan ke Leaderboard jika skor > 0
  if (score > 0) {
    state.leaderboard.push({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: playerName || state.player.name || "Sahabat Qur'an",
      avatar: playerAvatar || state.player.avatar || '🧒',
      surahNum,
      surahName,
      level: levelKey,
      score,
      stars,
      accuracy,
      date: new Date().toISOString()
    });
    // Simpan 60 entri skor tertinggi
    state.leaderboard.sort((a, b) => b.score - a.score || b.stars - a.stars);
    state.leaderboard = state.leaderboard.slice(0, 60);
  }

  saveState(state);

  return { newlyUnlocked };
}

export function getSummaryStats(state, totalSurahs = 37) {
  let totalStars = 0;
  let completedSurahs = 0;
  let bestScore = 0;

  for (const surahKey of Object.keys(state.progress)) {
    const entry = state.progress[surahKey];
    const sStars = (entry.mudah?.stars || 0) + (entry.lumayan?.stars || 0) + (entry.sulit_banget?.stars || 0);
    totalStars += sStars;
    if ((entry.mudah?.stars || 0) >= 1) {
      completedSurahs++;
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

  return {
    totalStars,
    maxStars: totalSurahs * 9,
    completedSurahs,
    totalSurahs,
    percentSurahs: Math.round((completedSurahs / totalSurahs) * 100),
    bestScore
  };
}

export function resetProgressOnly(state) {
  state.progress = {};
  saveState(state);
}

export function clearLeaderboard(state) {
  state.leaderboard = [];
  saveState(state);
}
