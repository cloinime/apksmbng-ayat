/**
 * app.js — Controller Utama Aplikasi Web Native SambungAyat
 * Tanpa login, langsung start, responsif HP/tablet, data JSON Juz 30 terverifikasi.
 */

import {
  loadState,
  saveState,
  getSurahLevelProgress,
  getSurahTotalStars,
  isLevelUnlocked,
  recordGameResult,
  getSummaryStats,
  resetProgressOnly,
  clearLeaderboard
} from './storageManager.js';
import { audioManager } from './audioManager.js';
import {
  LEVEL_CONFIG,
  LEVEL_ORDER,
  buildQuestionsForSurah,
  shufflePiecesNotSolved,
  validateArrangement,
  calculateQuestionScore,
  calculateSessionStars
} from './puzzleEngine.js';
import {
  createLocalMatch,
  sortMultiplayerRankings,
  onlineRoom
} from './multiplayerManager.js';

/* =========================================================
   STATE GLOBAL APLIKASI
   ========================================================= */
let appState = loadState();
let quranData = null; // Loaded from ./data/juz30.json
let surahSortMode = 'short'; // 'short' (An-Nas -> An-Naba') | 'mushaf' (An-Naba' -> An-Nas)
let selectedSurah = null;
let currentScreen = 'loading';
let previousScreen = 'home';
let lbFilter = 'all';

// State sesi permainan aktif
let session = null;
let timerInterval = null;

// State Multiplayer aktif (null jika Solo)
let mpMatch = null;
const MP_AVATARS = ['🧒', '👧', '👦', '🧕', '🌟', '🦁', '🐼', '🕌'];
let mpLocalCount = 2;
let mpLocalDraftPlayers = [
  { name: 'Pemain 1', avatar: '🧒' },
  { name: 'Pemain 2', avatar: '👧' },
  { name: 'Pemain 3', avatar: '👦' },
  { name: 'Pemain 4', avatar: '🧕' }
];

// State Pointer Drag-and-Drop
let dragState = null;

/* =========================================================
   HELPER DOM & FORMAT
   ========================================================= */
const $ = (id) => document.getElementById(id);

function showToast(msg, duration = 2400) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    el.hidden = true;
  }, duration);
}

function formatSeconds(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderStarsHtml(count, max = 3) {
  let html = '';
  for (let i = 1; i <= max; i++) {
    html += `<span class="${i <= count ? 'star-on' : 'star-off'}">⭐</span>`;
  }
  return html;
}

/* =========================================================
   NAVIGASI LAYAR
   ========================================================= */
function navigateTo(screenName) {
  if (currentScreen !== screenName && currentScreen !== 'loading') {
    previousScreen = currentScreen;
  }

  // Hentikan audio & timer jika meninggalkan layar puzzle
  if (currentScreen === 'puzzle' && screenName !== 'puzzle') {
    stopTimer();
    audioManager.stopMurottal();
    $('modal-correct').hidden = true;
  }

  document.querySelectorAll('.screen').forEach((sec) => {
    sec.classList.remove('active');
  });

  const target = $(`screen-${screenName}`);
  if (target) {
    target.classList.add('active');
    currentScreen = screenName;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Render ulang konten layar tujuan
  if (screenName === 'home') renderHome();
  if (screenName === 'surahs') renderSurahGrid();
  if (screenName === 'levels' && selectedSurah) renderLevelCards(selectedSurah);
  if (screenName === 'progress') renderProgressScreen();
  if (screenName === 'leaderboard') renderLeaderboard();
  if (screenName === 'settings') syncSettingsUI();
  if (screenName === 'mp-hub') renderMpHub();
}

/* =========================================================
   SYNC PREFERENSI & TOPBAR
   ========================================================= */
function applyPreferences() {
  document.body.setAttribute('data-font-size', appState.settings.fontSize || 'large');
  audioManager.setPreferences({
    sfxEnabled: appState.settings.sfxEnabled,
    murottalEnabled: appState.settings.murottalEnabled
  });
}

function updateTopbar() {
  const stats = getSummaryStats(appState, quranData?.surahs?.length || 37);
  $('topbar-player-name').textContent = appState.player.name || "Sahabat Qur'an";
  $('topbar-avatar').textContent = appState.player.avatar || '🧒';
  $('topbar-total-stars').textContent = String(stats.totalStars);
}

/* =========================================================
   RENDER MENU UTAMA
   ========================================================= */
function renderHome() {
  updateTopbar();
  const stats = getSummaryStats(appState, quranData?.surahs?.length || 37);
  $('home-stars').textContent = `${stats.totalStars} / ${stats.maxStars}`;
  $('home-surahs-done').textContent = `${stats.completedSurahs} / ${stats.totalSurahs}`;
  $('home-best-score').textContent = String(stats.bestScore);

  const greetingName = appState.player.name && appState.player.name !== "Sahabat Qur'an"
    ? appState.player.name
    : 'Sahabat';
  $('home-mascot-bubble').textContent = `Assalamu'alaikum, ${greetingName}! Yuk sambung ayat Juz 30! 🌟`;
}

/* =========================================================
   RENDER DAFTAR 37 SURAH JUZ 30
   ========================================================= */
function renderSurahGrid() {
  if (!quranData) return;
  const query = ($('surah-search-input').value || '').trim().toLowerCase();
  let list = [...quranData.surahs];

  if (surahSortMode === 'mushaf') {
    list.sort((a, b) => a.nomor_surah - b.nomor_surah);
  } else {
    list.sort((a, b) => a.urutan_belajar - b.urutan_belajar);
  }

  if (query) {
    list = list.filter((s) =>
      s.nama_latin.toLowerCase().includes(query) ||
      s.arti_nama.toLowerCase().includes(query) ||
      String(s.nomor_surah).includes(query)
    );
  }

  const grid = $('surah-grid');
  if (list.length === 0) {
    grid.innerHTML = `<div class="cartoon-card lb-empty" style="grid-column: 1 / -1;">🔍 Surah "${escapeHtml(query)}" tidak ditemukan di Juz 30.</div>`;
    return;
  }

  grid.innerHTML = list
    .map((s, idx) => {
      const stars = getSurahTotalStars(appState, s.nomor_surah);
      const colorIdx = idx % 6;
      return `
        <button class="surah-card color-${colorIdx}" type="button" data-surah-num="${s.nomor_surah}">
          <div class="surah-card-top">
            <span class="surah-num-badge">${s.nomor_surah}</span>
            <span class="surah-arab-name" dir="rtl" lang="ar">${escapeHtml(s.nama_arab)}</span>
          </div>
          <div class="surah-latin-name">${escapeHtml(s.nama_latin)}</div>
          <div class="surah-meaning">${escapeHtml(s.arti_nama)}</div>
          <div class="surah-card-foot">
            <span>📖 ${s.jumlah_ayat} Ayat</span>
            <span class="surah-stars-mini">⭐ ${stars} / 9</span>
          </div>
        </button>
      `;
    })
    .join('');

  grid.querySelectorAll('.surah-card').forEach((card) => {
    card.addEventListener('click', () => {
      audioManager.playPop();
      const num = Number(card.dataset.surahNum);
      selectedSurah = quranData.surahs.find((s) => s.nomor_surah === num);
      if (selectedSurah) navigateTo('levels');
    });
  });
}

/* =========================================================
   RENDER PILIH LEVEL (MUDAH, LUMAYAN, SULIT BANGET)
   ========================================================= */
function renderLevelCards(surah) {
  $('level-surah-title').textContent = `QS. ${surah.nama_latin}`;
  $('level-surah-meta').textContent = `${surah.arti_nama} • ${surah.jumlah_ayat} Ayat`;
  $('level-surah-arab').textContent = surah.nama_arab;
  $('level-surah-number').textContent = `Surah ke-${surah.nomor_surah}`;
  $('level-surah-stars').textContent = `⭐ ${getSurahTotalStars(appState, surah.nomor_surah)} / 9 Bintang`;
  $('level-surah-type').textContent = surah.kategori_turun;

  const grid = $('level-grid');
  grid.innerHTML = LEVEL_ORDER.map((lvlKey) => {
    const cfg = LEVEL_CONFIG[lvlKey];
    const unlocked = isLevelUnlocked(appState, surah.nomor_surah, lvlKey);
    const prog = getSurahLevelProgress(appState, surah.nomor_surah, lvlKey);
    const lockReason = lvlKey === 'lumayan'
      ? '🔒 Lulus Level Mudah (min. 1⭐) untuk membuka'
      : '🔒 Lulus Level Lumayan (min. 2⭐) untuk membuka';

    return `
      <div class="level-card ${cfg.cssClass} ${unlocked ? '' : 'locked'}">
        <div class="level-emoji">${unlocked ? cfg.emoji : '🔒'}</div>
        <h3 class="level-name">${cfg.name}</h3>
        <div class="level-tag">${cfg.tagline}</div>
        <div class="level-stars-row" aria-label="${prog.stars} dari 3 bintang">${renderStarsHtml(prog.stars, 3)}</div>
        <ul class="level-rules">
          ${cfg.rulesSummary.map((r) => `<li>${r}</li>`).join('')}
        </ul>
        ${prog.bestScore > 0 ? `<div class="level-best-score">🏆 Skor Terbaik: ${prog.bestScore}</div>` : ''}
        ${
          unlocked
            ? `<button class="btn-cartoon ${lvlKey === 'mudah' ? 'btn-green' : lvlKey === 'lumayan' ? 'btn-orange' : 'btn-purple'} btn-lg full-width" data-start-level="${lvlKey}" type="button">▶️ Main ${cfg.name}</button>`
            : `<div class="level-lock-msg">${lockReason}</div>`
        }
      </div>
    `;
  }).join('');

  grid.querySelectorAll('[data-start-level]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audioManager.playPop();
      startPuzzleSession(surah, btn.dataset.startLevel);
    });
  });
}

/* =========================================================
   MESIN SESI PERMAINAN PUZZLE
   ========================================================= */
function startPuzzleSession(surah, levelKey, { customQuestions = null, keepMultiplayer = false } = {}) {
  if (!keepMultiplayer) {
    mpMatch = null;
  }

  const cfg = LEVEL_CONFIG[levelKey];
  const questions = customQuestions
    ? customQuestions.map((q) => ({
        ...q,
        shuffledPieces: shufflePiecesNotSolved(q.correctPieces)
      }))
    : buildQuestionsForSurah(surah, levelKey);

  session = {
    surah,
    levelKey,
    cfg,
    questions,
    currentIndex: 0,
    score: 0,
    hintsRemaining: cfg.hintsPerSession,
    totalHintsUsed: 0,
    totalChecks: 0,
    firstTryCorrectCount: 0,
    answeredCorrectCount: 0,
    startedAt: Date.now(),
    timedOut: false,
    reviewMistakes: [], // daftar soal yang pernah salah/lewat
    // state soal aktif:
    slots: [],
    bank: [],
    hintLockedSlots: new Set(),
    wrongAttemptsOnQ: 0,
    hintsUsedOnQ: 0,
    audioPlaysOnQ: 0,
    secondsLeft: appState.settings.timerEnabled ? cfg.timerSeconds : null,
    translationRevealed: false,
    wrongHighlightSlots: new Set()
  };

  navigateTo('puzzle');
  renderMpLiveBar();
  loadCurrentQuestion();
}

function loadCurrentQuestion() {
  stopTimer();
  audioManager.stopMurottal();

  const q = session.questions[session.currentIndex];
  const cfg = session.cfg;

  session.slots = new Array(q.correctPieces.length).fill(null);
  session.bank = [...q.shuffledPieces];
  session.hintLockedSlots = new Set();
  session.wrongAttemptsOnQ = 0;
  session.hintsUsedOnQ = 0;
  session.audioPlaysOnQ = 0;
  session.secondsLeft = appState.settings.timerEnabled ? cfg.timerSeconds : null;
  session.translationRevealed = false;
  session.wrongHighlightSlots = new Set();

  // HUD Header
  $('hud-surah-name').textContent = `QS. ${session.surah.nama_latin}`;
  $('hud-level-badge').textContent = `${cfg.emoji} ${cfg.name}`;
  $('hud-question-num').textContent = `Soal ${session.currentIndex + 1}/${session.questions.length}`;
  $('hud-ayah-label').textContent = q.ayahLabel;
  $('hud-score').textContent = String(session.score);

  const pct = Math.round((session.currentIndex / session.questions.length) * 100);
  $('puzzle-progress-fill').style.width = `${pct}%`;

  // Feedback banner disembunyikan
  const fb = $('puzzle-feedback');
  fb.hidden = true;
  fb.textContent = '';

  // Atur tombol audio, petunjuk, dan terjemahan sesuai level
  updateToolsUI();
  renderPuzzleBoard();

  // Jalankan timer jika timer diaktifkan & level memiliki durasi
  if (session.secondsLeft !== null && session.secondsLeft > 0) {
    updateTimerDisplay();
    startTimer();
  } else {
    $('hud-timer').textContent = '∞';
    $('hud-timer-box').classList.remove('danger');
  }
}

function updateToolsUI() {
  const cfg = session.cfg;
  const q = session.questions[session.currentIndex];

  // Petunjuk
  $('hint-remaining').textContent = String(session.hintsRemaining);
  $('btn-use-hint').disabled = session.hintsRemaining <= 0;

  // Audio Murottal
  const audioBtn = $('btn-play-audio');
  if (cfg.audioLimitPerQuestion === 0) {
    audioBtn.disabled = true;
    $('audio-btn-label').textContent = 'Audio setelah benar';
  } else if (cfg.audioLimitPerQuestion !== Infinity) {
    const left = Math.max(0, cfg.audioLimitPerQuestion - session.audioPlaysOnQ);
    audioBtn.disabled = left <= 0;
    $('audio-btn-label').textContent = `Dengar Murottal (${left}x)`;
  } else {
    audioBtn.disabled = false;
    $('audio-btn-label').textContent = 'Dengar Murottal';
  }

  // Batas percobaan
  if (cfg.maxWrongPerQuestion !== Infinity) {
    const rem = Math.max(0, cfg.maxWrongPerQuestion - session.wrongAttemptsOnQ);
    $('hud-attempts-info').textContent = `❤️ Kesempatan salah: ${rem}/${cfg.maxWrongPerQuestion}`;
  } else {
    $('hud-attempts-info').textContent = '💚 Bebas mencoba sampai benar';
  }

  // Terjemahan
  const transBox = $('puzzle-translation-box');
  const toggleBtn = $('btn-toggle-trans');
  $('puzzle-translation-text').textContent = q.fullTranslation;

  if (cfg.translationMode === 'always') {
    toggleBtn.style.display = 'none';
    transBox.style.display = appState.settings.showTranslationEasy ? 'block' : 'none';
  } else if (cfg.translationMode === 'toggle') {
    toggleBtn.style.display = 'inline-flex';
    transBox.style.display = session.translationRevealed ? 'block' : 'none';
  } else {
    toggleBtn.style.display = 'none';
    transBox.style.display = 'none';
  }
}

function renderPuzzleBoard() {
  const slotsEl = $('answer-slots');
  const bankEl = $('pieces-bank');

  // Render Slot Jawaban (RTL: index 0 berada di paling kanan)
  slotsEl.innerHTML = session.slots
    .map((piece, idx) => {
      const slotNum = idx + 1;
      const isLocked = session.hintLockedSlots.has(idx);
      const isWrong = session.wrongHighlightSlots.has(idx);

      if (!piece) {
        return `
          <div class="answer-slot" data-slot-index="${idx}">
            <span class="slot-number-badge">${slotNum}</span>
            <span class="slot-placeholder">Slot ${slotNum}</span>
          </div>
        `;
      }

      const classes = ['piece-card', 'in-slot'];
      if (isLocked) classes.push('is-hint-locked');
      if (isWrong) classes.push('is-wrong');

      return `
        <div class="answer-slot filled" data-slot-index="${idx}">
          <span class="slot-number-badge">${slotNum}</span>
          <div class="${classes.join(' ')}"
               data-piece-id="${piece.id}"
               data-origin="slot"
               data-slot-index="${idx}"
               data-locked="${isLocked ? '1' : '0'}"
               role="button"
               tabindex="0"
               aria-label="Potongan di slot ${slotNum}: ${escapeHtml(piece.text)}">
            ${escapeHtml(piece.text)}
          </div>
        </div>
      `;
    })
    .join('');

  // Render Bank Potongan
  if (session.bank.length === 0) {
    bankEl.innerHTML = `<div class="slot-placeholder" style="width:100%;text-align:center;padding:18px;">✨ Semua potongan sudah ditaruh di Area Jawaban! Tekan <strong>Periksa Jawaban</strong>.</div>`;
  } else {
    bankEl.innerHTML = session.bank
      .map((piece) => `
        <div class="piece-card piece-tone-${piece.tone}"
             data-piece-id="${piece.id}"
             data-origin="bank"
             role="button"
             tabindex="0"
             aria-label="Potongan ayat: ${escapeHtml(piece.text)}">
          ${escapeHtml(piece.text)}
        </div>
      `)
      .join('');
  }

  // Pasang Pointer Drag-and-Drop + Tap-to-Place ke setiap kartu potongan
  document.querySelectorAll('#screen-puzzle .piece-card').forEach((cardEl) => {
    cardEl.addEventListener('pointerdown', onPiecePointerDown);
    cardEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handlePieceTap(cardEl);
      }
    });
  });

  // Aktifkan/nonaktifkan tombol Periksa Jawaban
  const allFilled = session.slots.every((s) => s !== null);
  $('btn-check-answer').disabled = !allFilled;
}

/* =========================================================
   INTERAKSI DRAG-AND-DROP (POINTER) + TAP-TO-PLACE RTL
   ========================================================= */
function findPieceById(pieceId) {
  const fromBank = session.bank.find((p) => p.id === pieceId);
  if (fromBank) return fromBank;
  return session.slots.find((p) => p && p.id === pieceId) || null;
}

function handlePieceTap(cardEl) {
  if (!session) return;
  if (cardEl.dataset.locked === '1') {
    showToast('Potongan petunjuk ini sudah terkunci di posisi yang benar! 💡');
    return;
  }

  const pieceId = cardEl.dataset.pieceId;
  const origin = cardEl.dataset.origin;
  session.wrongHighlightSlots.clear();
  $('puzzle-feedback').hidden = true;

  if (origin === 'bank') {
    const emptyIdx = session.slots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;
    const bankIdx = session.bank.findIndex((p) => p.id === pieceId);
    if (bankIdx === -1) return;
    const [piece] = session.bank.splice(bankIdx, 1);
    session.slots[emptyIdx] = piece;
    audioManager.playPop();
    renderPuzzleBoard();
  } else if (origin === 'slot') {
    const slotIdx = Number(cardEl.dataset.slotIndex);
    const piece = session.slots[slotIdx];
    if (!piece) return;
    session.slots[slotIdx] = null;
    session.bank.push(piece);
    audioManager.playRemove();
    renderPuzzleBoard();
  }
}

function onPiecePointerDown(e) {
  if (e.button !== undefined && e.button !== 0) return;
  const cardEl = e.currentTarget;
  if (cardEl.dataset.locked === '1') {
    showToast('Potongan petunjuk sudah pas di posisinya! 💡');
    return;
  }

  e.preventDefault();
  const pieceId = cardEl.dataset.pieceId;
  const origin = cardEl.dataset.origin;
  const slotIndex = origin === 'slot' ? Number(cardEl.dataset.slotIndex) : -1;
  const piece = findPieceById(pieceId);
  if (!piece) return;

  dragState = {
    cardEl,
    piece,
    origin,
    slotIndex,
    startX: e.clientX,
    startY: e.clientY,
    isDragging: false,
    hoveredSlotIdx: -1
  };

  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
}

function onPointerMove(e) {
  if (!dragState) return;
  const dx = e.clientX - dragState.startX;
  const dy = e.clientY - dragState.startY;
  const dist = Math.hypot(dx, dy);

  if (!dragState.isDragging && dist >= 8) {
    dragState.isDragging = true;
    dragState.cardEl.classList.add('dragging-source');
    const ghost = $('drag-ghost');
    ghost.textContent = dragState.piece.text;
    ghost.hidden = false;
  }

  if (dragState.isDragging) {
    e.preventDefault();
    const ghost = $('drag-ghost');
    ghost.style.left = `${e.clientX}px`;
    ghost.style.top = `${e.clientY}px`;

    // Cek slot target di bawah pointer
    const elem = document.elementFromPoint(e.clientX, e.clientY);
    const slotEl = elem ? elem.closest('.answer-slot') : null;
    document.querySelectorAll('.answer-slot.drag-over').forEach((s) => s.classList.remove('drag-over'));

    if (slotEl) {
      const idx = Number(slotEl.dataset.slotIndex);
      if (!session.hintLockedSlots.has(idx)) {
        slotEl.classList.add('drag-over');
        dragState.hoveredSlotIdx = idx;
      } else {
        dragState.hoveredSlotIdx = -1;
      }
    } else {
      dragState.hoveredSlotIdx = -1;
    }
  }
}

function cleanupDrag() {
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerCancel);
  document.querySelectorAll('.answer-slot.drag-over').forEach((s) => s.classList.remove('drag-over'));
  if (dragState?.cardEl) {
    dragState.cardEl.classList.remove('dragging-source');
  }
  $('drag-ghost').hidden = true;
  dragState = null;
}

function onPointerCancel() {
  cleanupDrag();
}

function onPointerUp(e) {
  if (!dragState) return;
  const state = dragState;

  // Jika tidak diseret jauh -> anggap sebagai TAP!
  if (!state.isDragging) {
    cleanupDrag();
    handlePieceTap(state.cardEl);
    return;
  }

  const targetSlotIdx = state.hoveredSlotIdx;
  const elem = document.elementFromPoint(e.clientX, e.clientY);
  const droppedOnBank = Boolean(elem && elem.closest('#pieces-bank'));

  cleanupDrag();
  session.wrongHighlightSlots.clear();
  $('puzzle-feedback').hidden = true;

  if (targetSlotIdx >= 0 && !session.hintLockedSlots.has(targetSlotIdx)) {
    placePieceIntoSlot(state.piece, state.origin, state.slotIndex, targetSlotIdx);
  } else if (state.origin === 'slot' && droppedOnBank) {
    // Kembalikan dari slot ke bank
    const moved = session.slots[state.slotIndex];
    if (moved) {
      session.slots[state.slotIndex] = null;
      session.bank.push(moved);
      audioManager.playRemove();
      renderPuzzleBoard();
    }
  }
}

function placePieceIntoSlot(piece, origin, fromSlotIdx, toSlotIdx) {
  if (origin === 'slot' && fromSlotIdx === toSlotIdx) return;

  const existingInTarget = session.slots[toSlotIdx];

  if (origin === 'bank') {
    const bankIdx = session.bank.findIndex((p) => p.id === piece.id);
    if (bankIdx === -1) return;
    session.bank.splice(bankIdx, 1);
    if (existingInTarget) {
      session.bank.push(existingInTarget);
    }
    session.slots[toSlotIdx] = piece;
  } else if (origin === 'slot') {
    session.slots[toSlotIdx] = piece;
    session.slots[fromSlotIdx] = existingInTarget || null;
  }

  audioManager.playPop();
  renderPuzzleBoard();
}

/* =========================================================
   PETUNJUK (HINT), RESET, DAN PERIKSA JAWABAN
   ========================================================= */
function useHint() {
  if (!session || session.hintsRemaining <= 0) return;
  const q = session.questions[session.currentIndex];

  // Cari slot paling kanan (index terkecil) yang belum tepat
  let targetSlot = -1;
  for (let i = 0; i < q.correctPieces.length; i++) {
    const placed = session.slots[i];
    if (!placed || placed.text !== q.correctPieces[i].text) {
      targetSlot = i;
      break;
    }
  }
  if (targetSlot === -1) return;

  const neededText = q.correctPieces[targetSlot].text;

  // Cari potongan yang cocok di bank terlebih dahulu, lalu di slot lain yang belum terkunci
  let foundPiece = null;
  const bankIdx = session.bank.findIndex((p) => p.text === neededText);
  if (bankIdx !== -1) {
    [foundPiece] = session.bank.splice(bankIdx, 1);
  } else {
    for (let j = 0; j < session.slots.length; j++) {
      if (j === targetSlot || session.hintLockedSlots.has(j)) continue;
      if (session.slots[j] && session.slots[j].text === neededText) {
        foundPiece = session.slots[j];
        session.slots[j] = null;
        break;
      }
    }
  }

  if (!foundPiece) return;

  // Jika slot target sebelumnya terisi potongan salah, kembalikan ke bank
  const displaced = session.slots[targetSlot];
  if (displaced) {
    session.bank.push(displaced);
  }

  session.slots[targetSlot] = foundPiece;
  session.hintLockedSlots.add(targetSlot);
  session.wrongHighlightSlots.delete(targetSlot);
  session.hintsRemaining--;
  session.hintsUsedOnQ++;
  session.totalHintsUsed++;

  audioManager.playHint();
  showToast(`💡 Potongan ke-${targetSlot + 1} sudah ditempatkan! (-${session.cfg.hintPenalty} poin)`);
  updateToolsUI();
  renderPuzzleBoard();
}

function resetSlots() {
  if (!session) return;
  let movedAny = false;
  for (let i = 0; i < session.slots.length; i++) {
    if (session.slots[i] && !session.hintLockedSlots.has(i)) {
      session.bank.push(session.slots[i]);
      session.slots[i] = null;
      movedAny = true;
    }
  }
  if (movedAny) {
    session.wrongHighlightSlots.clear();
    $('puzzle-feedback').hidden = true;
    audioManager.playRemove();
    renderPuzzleBoard();
  }
}

function checkAnswer() {
  if (!session) return;
  if (session.slots.some((s) => s === null)) {
    showToast('Lengkapi semua slot potongan dulu ya! 🧩');
    return;
  }

  const q = session.questions[session.currentIndex];
  const cfg = session.cfg;
  session.totalChecks++;

  const { allCorrect, wrongIndices } = validateArrangement(session.slots, q.correctPieces);

  if (allCorrect) {
    stopTimer();
    const gained = calculateQuestionScore(session.levelKey, {
      wrongAttempts: session.wrongAttemptsOnQ,
      hintsUsed: session.hintsUsedOnQ,
      secondsLeft: session.secondsLeft || 0
    });

    session.score += gained;
    session.answeredCorrectCount++;
    if (session.wrongAttemptsOnQ === 0 && session.hintsUsedOnQ === 0) {
      session.firstTryCorrectCount++;
    }

    $('hud-score').textContent = String(session.score);
    syncMpProgressDuringPlay();
    audioManager.playCorrect();
    showCorrectModal(q, gained, false);
    return;
  }

  // Jawaban masih ada yang keliru
  session.wrongAttemptsOnQ++;
  session.wrongHighlightSlots = new Set(wrongIndices);
  audioManager.playWrong();

  if (!session.reviewMistakes.includes(q)) {
    session.reviewMistakes.push(q);
  }

  // Cek apakah kesempatan salah habis (untuk Lumayan / Sulit Banget)
  if (session.wrongAttemptsOnQ >= cfg.maxWrongPerQuestion) {
    stopTimer();
    showCorrectModal(q, 0, true);
    return;
  }

  const fb = $('puzzle-feedback');
  fb.className = 'feedback-banner warn';
  fb.textContent = `Belum tepat di ${wrongIndices.length} potongan (warna oranye). Yuk geser atau tukar lagi, pasti bisa! 💪`;
  fb.hidden = false;

  updateToolsUI();
  renderPuzzleBoard();
}

function showCorrectModal(q, gainedScore, outOfTries) {
  const modal = $('modal-correct');
  const isLast = session.currentIndex >= session.questions.length - 1;

  if (outOfTries) {
    $('correct-modal-title').textContent = 'Kesempatan Habis — Yuk Pelajari Ayatnya!';
    $('correct-score-gain').textContent = '+0 Poin • Tetap Semangat!';
  } else {
    const praises = ['Benar! MasyaAllah! 🌟', 'Hebat Sekali! Barakallah! 🎉', 'Keren! Hafalanmu Mantap! ✨'];
    $('correct-modal-title').textContent = praises[session.currentIndex % praises.length];
    $('correct-score-gain').textContent = `+${gainedScore} Poin`;
  }

  $('correct-ayah-meta').textContent = `QS. ${q.surahName} (${q.surahNumber}) : ${q.ayahLabel}`;
  $('correct-ayah-arabic').textContent = q.fullArabic;
  $('correct-ayah-trans').textContent = q.fullTranslation;
  $('btn-correct-next').textContent = isLast ? 'Lihat Hasil & Bintang 🏆' : 'Soal Berikutnya ➡️';

  modal.hidden = false;

  // Putar audio murottal Mishary Rashid Alafasy otomatis jika diaktifkan
  if (appState.settings.murottalEnabled) {
    setTimeout(() => {
      if (!modal.hidden) {
        audioManager.playVerses(q.verses);
      }
    }, 350);
  }
}

function advanceQuestion() {
  $('modal-correct').hidden = true;
  audioManager.stopMurottal();

  if (session.currentIndex < session.questions.length - 1) {
    session.currentIndex++;
    loadCurrentQuestion();
  } else {
    finishSession();
  }
}

/* =========================================================
   TIMER PER SOAL
   ========================================================= */
function startTimer() {
  stopTimer();
  timerInterval = setInterval(() => {
    if (!session || session.secondsLeft === null) return;
    session.secondsLeft--;
    updateTimerDisplay();

    if (session.secondsLeft > 0 && session.secondsLeft <= 5) {
      audioManager.playTick();
    }

    if (session.secondsLeft <= 0) {
      stopTimer();
      session.timedOut = true;
      const q = session.questions[session.currentIndex];
      if (!session.reviewMistakes.includes(q)) {
        session.reviewMistakes.push(q);
      }
      audioManager.playWrong();
      showToast('⏱️ Waktu habis! Yuk lihat hasil sesimu.');
      finishSession();
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function updateTimerDisplay() {
  const el = $('hud-timer');
  const box = $('hud-timer-box');
  el.textContent = formatSeconds(session.secondsLeft);
  if (session.secondsLeft <= 10) {
    box.classList.add('danger');
  } else {
    box.classList.remove('danger');
  }
}

/* =========================================================
   SELESAI SESI & HALAMAN HASIL
   ========================================================= */
function finishSession() {
  stopTimer();
  audioManager.stopMurottal();
  $('modal-correct').hidden = true;

  const durationSec = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));
  const totalQ = session.questions.length;
  const accuracy = session.totalChecks > 0
    ? Math.min(100, Math.round((session.answeredCorrectCount / session.totalChecks) * 100))
    : 0;

  const stars = calculateSessionStars(session.levelKey, {
    totalScore: session.score,
    answeredCorrectCount: session.answeredCorrectCount,
    totalQuestions: totalQ,
    timedOut: session.timedOut
  });

  // Cabang khusus Mode Multiplayer (Lokal 2-4 Pemain & Online Room)
  if (mpMatch) {
    handleMultiplayerSessionEnd({ durationSec, accuracy, stars, totalQ });
    return;
  }

  const { newlyUnlocked } = recordGameResult(appState, {
    surahNum: session.surah.nomor_surah,
    surahName: session.surah.nama_latin,
    levelKey: session.levelKey,
    score: session.score,
    stars,
    accuracy
  });

  updateTopbar();
  if (stars >= 1) {
    audioManager.playFanfare();
  }

  // Render tampilan hasil
  const starSpans = $('result-stars').querySelectorAll('.big-star');
  starSpans.forEach((sp, i) => {
    sp.classList.toggle('star-dim', i >= stars);
  });

  if (stars === 3) {
    $('result-title').textContent = 'MasyaAllah, Sempurna 3 Bintang! 🌟';
  } else if (stars === 2) {
    $('result-title').textContent = 'Hebat! Sedikit Lagi 3 Bintang! 🎉';
  } else if (stars === 1) {
    $('result-title').textContent = 'Alhamdulillah, Kamu Lulus Level Ini! 👏';
  } else {
    $('result-title').textContent = 'Yuk Coba Lagi, Sedikit Lagi Hafal! 💪';
  }

  $('result-sub').textContent = `QS. ${session.surah.nama_latin} • Level ${session.cfg.name} (${session.answeredCorrectCount}/${totalQ} soal benar)`;
  $('result-score').textContent = String(session.score);
  $('res-accuracy').textContent = `${accuracy}%`;
  $('res-duration').textContent = formatSeconds(durationSec);
  $('res-hints').textContent = String(session.totalHintsUsed);

  const unlockEl = $('result-unlock-notice');
  if (newlyUnlocked.length > 0) {
    unlockEl.textContent = `🔓 Selamat! Level ${newlyUnlocked.join(' & ')} untuk QS. ${session.surah.nama_latin} kini terbuka!`;
    unlockEl.hidden = false;
  } else {
    unlockEl.hidden = true;
  }

  // Daftar muraja'ah jika ada ayat yang sempat keliru
  const revBox = $('result-review-box');
  const revList = $('result-review-list');
  if (session.reviewMistakes.length > 0) {
    revList.innerHTML = session.reviewMistakes
      .map((q) => `
        <div class="review-item">
          <div class="full-ayah-meta">QS. ${escapeHtml(q.surahName)} : ${escapeHtml(q.ayahLabel)}</div>
          <div class="review-item-ar arabic-text" dir="rtl" lang="ar">${escapeHtml(q.fullArabic)}</div>
          <div class="review-item-tr">${escapeHtml(q.fullTranslation)}</div>
        </div>
      `)
      .join('');
    revBox.hidden = false;
  } else {
    revBox.hidden = true;
  }

  // Tombol Level Berikutnya
  const nextLvlIdx = LEVEL_ORDER.indexOf(session.levelKey) + 1;
  const nextLvlKey = LEVEL_ORDER[nextLvlIdx];
  const nextBtn = $('btn-result-next');
  if (nextLvlKey && isLevelUnlocked(appState, session.surah.nomor_surah, nextLvlKey)) {
    nextBtn.hidden = false;
    $('btn-result-next-text').textContent = `Lanjut ${LEVEL_CONFIG[nextLvlKey].name}`;
    nextBtn.dataset.nextLevel = nextLvlKey;
  } else {
    nextBtn.hidden = true;
  }

  navigateTo('result');
}

/* =========================================================
   CONTROLLER MODE MULTIPLAYER (LOKAL & ONLINE ROOM P2P)
   ========================================================= */
function populateMpSurahSelects() {
  if (!quranData) return;
  const optionsHtml = [
    `<option value="random">🎲 Acak Surah Juz 30 (Seru!)</option>`,
    ...quranData.surahs.map(
      (s) => `<option value="${s.nomor_surah}">${s.nomor_surah}. ${escapeHtml(s.nama_latin)} (${s.jumlah_ayat} ayat)</option>`
    )
  ].join('');

  $('mp-local-surah').innerHTML = optionsHtml;
  $('mp-online-surah').innerHTML = optionsHtml;
  // Default Al-Ikhlas (112) atau pilihan acak yang gampang langsung dimainkan
  $('mp-local-surah').value = '112';
  $('mp-online-surah').value = '112';
}

function pickSurahFromSelectValue(val) {
  if (!quranData) return null;
  if (val === 'random') {
    const pool = quranData.surahs.slice(0, 18);
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const num = Number(val);
  return quranData.surahs.find((s) => s.nomor_surah === num) || quranData.surahs[0];
}

function renderMpHub() {
  if (!$('mp-local-surah').options.length) {
    populateMpSurahSelects();
  }
  renderMpLocalPlayersForm();
}

function setMpTab(mode) {
  const isLocal = mode === 'local';
  $('tab-mp-local').classList.toggle('active', isLocal);
  $('tab-mp-online').classList.toggle('active', !isLocal);
  $('panel-mp-local').hidden = !isLocal;
  $('panel-mp-online').hidden = isLocal;
}

function renderMpLocalPlayersForm() {
  const wrap = $('mp-local-players-form');
  // Sinkronkan nama pemain 1 dengan nama profil jika masih default
  if (mpLocalDraftPlayers[0].name === 'Pemain 1' && appState.player.name && appState.player.name !== "Sahabat Qur'an") {
    mpLocalDraftPlayers[0].name = appState.player.name;
    mpLocalDraftPlayers[0].avatar = appState.player.avatar || '🧒';
  }

  wrap.innerHTML = mpLocalDraftPlayers
    .slice(0, mpLocalCount)
    .map(
      (p, idx) => `
      <div class="mp-player-input-card p-color-${idx}">
        <button type="button" class="mp-avatar-cycle" data-mp-avatar-idx="${idx}" title="Ketuk untuk ganti avatar">${p.avatar}</button>
        <input type="text" class="mp-player-name-input" data-mp-name-idx="${idx}" maxlength="20" value="${escapeHtml(p.name)}" placeholder="Nama Pemain ${idx + 1}" />
      </div>
    `
    )
    .join('');

  wrap.querySelectorAll('[data-mp-avatar-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.mpAvatarIdx);
      const curIdx = MP_AVATARS.indexOf(mpLocalDraftPlayers[idx].avatar);
      mpLocalDraftPlayers[idx].avatar = MP_AVATARS[(curIdx + 1) % MP_AVATARS.length];
      btn.textContent = mpLocalDraftPlayers[idx].avatar;
      audioManager.playPop();
    });
  });

  wrap.querySelectorAll('[data-mp-name-idx]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const idx = Number(inp.dataset.mpNameIdx);
      mpLocalDraftPlayers[idx].name = inp.value;
    });
  });
}

function startLocalMpMatch() {
  if (!quranData) return;
  const surah = pickSurahFromSelectValue($('mp-local-surah').value);
  const levelKey = $('mp-local-level').value || 'mudah';
  const players = mpLocalDraftPlayers.slice(0, mpLocalCount).map((p, idx) => ({
    name: (p.name || '').trim() || `Pemain ${idx + 1}`,
    avatar: p.avatar || MP_AVATARS[idx]
  }));

  const questions = buildQuestionsForSurah(surah, levelKey);
  mpMatch = createLocalMatch({ players, surah, levelKey, questions });
  audioManager.playPop();
  showMpTurnScreen();
}

function showMpTurnScreen() {
  if (!mpMatch || mpMatch.type !== 'local') return;
  const curPlayer = mpMatch.players[mpMatch.currentTurnIndex];
  const cfg = LEVEL_CONFIG[mpMatch.levelKey];

  $('turn-badge').textContent = `Giliran ${mpMatch.currentTurnIndex + 1} dari ${mpMatch.players.length}`;
  $('turn-avatar').textContent = curPlayer.avatar;
  $('turn-player-name').textContent = curPlayer.name;
  $('turn-match-info').textContent = `QS. ${mpMatch.surah.nama_latin} • Level ${cfg.name} (${mpMatch.questions.length} Soal)`;

  $('turn-scoreboard').innerHTML = mpMatch.players
    .map((p, idx) => {
      const cls = idx === mpMatch.currentTurnIndex ? 'active-turn' : p.finished ? 'done' : '';
      const status = idx === mpMatch.currentTurnIndex ? '▶️ Giliran' : p.finished ? `✅ ${p.score}` : '⏳ Menunggu';
      return `<span class="mp-live-chip ${cls}">${escapeHtml(p.avatar)} ${escapeHtml(p.name)} • ${status}</span>`;
    })
    .join('');

  navigateTo('mp-turn');
}

function renderMpLiveBar() {
  const bar = $('mp-live-bar');
  if (!mpMatch) {
    bar.hidden = true;
    bar.innerHTML = '';
    return;
  }

  bar.hidden = false;
  const players = mpMatch.type === 'online' ? onlineRoom.players : mpMatch.players;

  bar.innerHTML = players
    .map((p, idx) => {
      const isActive = mpMatch.type === 'local'
        ? idx === mpMatch.currentTurnIndex
        : p.id === onlineRoom.myId;
      const cls = p.finished ? 'done' : isActive ? 'active-turn' : '';
      const qProgress = mpMatch.type === 'online'
        ? (p.finished ? '✅ Selesai' : `Soal ${p.currentQuestion}/${p.totalQuestions || session?.questions?.length || 0}`)
        : (idx === mpMatch.currentTurnIndex ? '🎯 Giliran' : p.finished ? '✅' : '⏳');
      return `
        <div class="mp-live-chip ${cls}">
          <span>${escapeHtml(p.avatar || '🧒')}</span>
          <span>${escapeHtml(p.name)}</span>
          <strong>${p.score}</strong>
          <small>(${qProgress})</small>
        </div>
      `;
    })
    .join('');
}

function syncMpProgressDuringPlay() {
  if (!mpMatch || !session) return;
  if (mpMatch.type === 'local') {
    const p = mpMatch.players[mpMatch.currentTurnIndex];
    if (p) {
      p.score = session.score;
      p.currentQuestion = session.currentIndex + 1;
      renderMpLiveBar();
    }
  } else if (mpMatch.type === 'online') {
    onlineRoom.sendMyProgress({
      score: session.score,
      currentQuestion: session.currentIndex + 1,
      totalQuestions: session.questions.length,
      finished: false
    });
  }
}

function handleMultiplayerSessionEnd({ durationSec, accuracy, stars, totalQ }) {
  if (mpMatch.type === 'local') {
    const curPlayer = mpMatch.players[mpMatch.currentTurnIndex];
    curPlayer.score = session.score;
    curPlayer.stars = stars;
    curPlayer.accuracy = accuracy;
    curPlayer.durationSec = durationSec;
    curPlayer.currentQuestion = totalQ;
    curPlayer.finished = true;

    recordGameResult(appState, {
      surahNum: session.surah.nomor_surah,
      surahName: session.surah.nama_latin,
      levelKey: session.levelKey,
      score: session.score,
      stars,
      accuracy,
      playerName: curPlayer.name,
      playerAvatar: curPlayer.avatar,
      updateSoloProgress: false
    });
    updateTopbar();

    if (mpMatch.currentTurnIndex + 1 < mpMatch.players.length) {
      mpMatch.currentTurnIndex++;
      audioManager.playCorrect();
      showMpTurnScreen();
    } else {
      audioManager.playFanfare();
      showMpPodiumScreen();
    }
  } else if (mpMatch.type === 'online') {
    recordGameResult(appState, {
      surahNum: session.surah.nomor_surah,
      surahName: session.surah.nama_latin,
      levelKey: session.levelKey,
      score: session.score,
      stars,
      accuracy,
      updateSoloProgress: true
    });
    updateTopbar();

    onlineRoom.sendMyProgress({
      score: session.score,
      currentQuestion: totalQ,
      totalQuestions: totalQ,
      finished: true,
      stars,
      accuracy,
      durationSec
    });

    audioManager.playFanfare();
    showMpPodiumScreen();
  }
}

function showMpPodiumScreen() {
  if (!mpMatch) return;
  const players = mpMatch.type === 'online' ? onlineRoom.players : mpMatch.players;
  const ranked = sortMultiplayerRankings(players);
  const cfg = LEVEL_CONFIG[mpMatch.levelKey];
  const anyUnfinished = ranked.some((p) => !p.finished);

  $('podium-title').textContent = anyUnfinished
    ? '🏁 Kamu Selesai! Peringkat Sementara'
    : `🏆 Juara: ${ranked[0]?.name || 'Pemenang'}!`;
  $('podium-sub').textContent = `QS. ${mpMatch.surah.nama_latin} • Level ${cfg.name} • ${mpMatch.type === 'online' ? 'Duel Online' : 'Duel 1 Perangkat'}`;
  $('podium-live-wait').hidden = !anyUnfinished;

  const medals = ['🥇', '🥈', '🥉', '🎖️'];
  $('podium-list').innerHTML = ranked
    .map((p, idx) => {
      const winnerClass = idx < 3 ? `winner-${idx + 1}` : '';
      const statusText = p.finished
        ? `${'⭐'.repeat(p.stars || 0)} • Ketepatan ${p.accuracy || 0}% • ${formatSeconds(p.durationSec || 0)}`
        : `⏳ Masih bermain (Soal ${p.currentQuestion}/${p.totalQuestions || mpMatch.questions?.length || 0})`;
      return `
        <div class="podium-row ${winnerClass}">
          <div class="podium-medal">${medals[idx] || `#${idx + 1}`}</div>
          <div>
            <div class="podium-name">${escapeHtml(p.avatar || '🧒')} ${escapeHtml(p.name)}</div>
            <div class="podium-meta">${statusText}</div>
          </div>
          <div class="podium-score">${p.score}</div>
        </div>
      `;
    })
    .join('');

  $('btn-podium-rematch').textContent = mpMatch.type === 'online'
    ? (onlineRoom.isHost ? '🔄 Kembali ke Lobi Room' : '🏠 Kembali ke Lobi Room')
    : '🔄 Main Ronde Baru';

  navigateTo('mp-podium');
}

function renderOnlineLobby(snap) {
  $('mp-online-entry').hidden = true;
  $('mp-online-lobby').hidden = false;
  $('lobby-room-code').textContent = snap.roomCode;
  $('lobby-player-count').textContent = String(snap.players.length);

  $('lobby-players-list').innerHTML = snap.players
    .map(
      (p) => `
      <div class="lobby-player-chip ${p.isHost ? 'is-host' : ''}">
        <span style="font-size:1.4rem;">${escapeHtml(p.avatar || '🧒')}</span>
        <span>${escapeHtml(p.name)}</span>
        ${p.isHost ? '<span class="mini-badge">HOST</span>' : ''}
      </div>
    `
    )
    .join('');

  $('lobby-host-controls').hidden = !snap.isHost;
  $('btn-lobby-start').hidden = !snap.isHost;
  $('lobby-guest-wait').hidden = snap.isHost;

  if (!snap.isHost && quranData) {
    const surahLabel = snap.surahNum === 'random'
      ? '🎲 Acak Surah Juz 30'
      : `QS. ${(quranData.surahs.find((s) => s.nomor_surah === Number(snap.surahNum))?.nama_latin) || snap.surahNum}`;
    const lvlLabel = LEVEL_CONFIG[snap.levelKey]?.name || snap.levelKey;
    $('lobby-match-preview').textContent = `Pilihan Host: ${surahLabel} • Level ${lvlLabel}`;
  }
}

function setupOnlineRoomCallbacks() {
  onlineRoom.setCallbacks({
    status: (text) => {
      $('lobby-status-text').textContent = text;
    },
    roomReady: ({ roomCode }) => {
      $('mp-online-entry').hidden = true;
      $('mp-online-lobby').hidden = false;
      $('lobby-room-code').textContent = roomCode;
    },
    lobbyUpdate: (snap) => {
      renderOnlineLobby(snap);
    },
    matchStart: ({ surahNum, levelKey, questions, players }) => {
      if (!quranData) return;
      const surah = quranData.surahs.find((s) => s.nomor_surah === Number(surahNum)) || quranData.surahs[0];
      mpMatch = {
        type: 'online',
        surah,
        levelKey,
        questions,
        players
      };
      audioManager.playPop();
      showToast('🚀 Pertandingan Online Dimulai! Ayo susun ayatnya!');
      startPuzzleSession(surah, levelKey, { customQuestions: questions, keepMultiplayer: true });
    },
    scoreboardUpdate: (players) => {
      if (mpMatch && mpMatch.type === 'online') {
        mpMatch.players = players;
        if (currentScreen === 'puzzle') renderMpLiveBar();
        if (currentScreen === 'mp-podium') showMpPodiumScreen();
      }
    },
    error: (msg) => {
      showToast(msg, 4000);
      $('lobby-status-text').textContent = `⚠️ ${msg}`;
    },
    disconnected: () => {
      mpMatch = null;
      $('mp-online-entry').hidden = false;
      $('mp-online-lobby').hidden = true;
      if (currentScreen === 'puzzle' || currentScreen === 'mp-podium') {
        navigateTo('mp-hub');
      }
    }
  });
}

/* =========================================================
   PROGRES & LEADERBOARD & PENGATURAN
   ========================================================= */
function renderProgressScreen() {
  if (!quranData) return;
  const stats = getSummaryStats(appState, quranData.surahs.length);
  $('prog-percent').textContent = `${stats.percentSurahs}%`;
  $('prog-detail-text').textContent = `${stats.completedSurahs} dari ${stats.totalSurahs} surah Juz 30 telah lulus minimal level Mudah`;
  $('prog-stars-total').textContent = `${stats.totalStars} / ${stats.maxStars}`;
  $('prog-bar-fill').style.width = `${stats.percentSurahs}%`;

  const listEl = $('progress-list');
  listEl.innerHTML = quranData.surahs
    .map((s) => {
      const m = getSurahLevelProgress(appState, s.nomor_surah, 'mudah').stars;
      const l = getSurahLevelProgress(appState, s.nomor_surah, 'lumayan').stars;
      const sb = getSurahLevelProgress(appState, s.nomor_surah, 'sulit_banget').stars;
      return `
        <div class="prog-surah-row" data-jump-surah="${s.nomor_surah}" role="button" tabindex="0">
          <div>
            <div class="prog-surah-title">${s.nomor_surah}. ${escapeHtml(s.nama_latin)}</div>
            <div class="prog-surah-levels">
              <span class="lvl-chip ${m > 0 ? 'done' : ''}">Mudah: ${m}⭐</span>
              <span class="lvl-chip ${l > 0 ? 'done' : ''}">Lumayan: ${l}⭐</span>
              <span class="lvl-chip ${sb > 0 ? 'done' : ''}">Sulit: ${sb}⭐</span>
            </div>
          </div>
          <div class="surah-arab-name" dir="rtl" lang="ar">${escapeHtml(s.nama_arab)}</div>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('[data-jump-surah]').forEach((row) => {
    row.addEventListener('click', () => {
      const num = Number(row.dataset.jumpSurah);
      selectedSurah = quranData.surahs.find((s) => s.nomor_surah === num);
      if (selectedSurah) navigateTo('levels');
    });
  });
}

function renderLeaderboard() {
  const wrap = $('leaderboard-list');
  const entries = appState.leaderboard.filter((e) => lbFilter === 'all' || e.level === lbFilter);

  if (entries.length === 0) {
    wrap.innerHTML = `
      <div class="lb-empty">
        <div style="font-size:2.4rem;margin-bottom:6px;">🏆</div>
        Belum ada rekor di kategori ini.<br>Yuk mainkan satu surah dulu untuk masuk Papan Juara!
      </div>
    `;
    return;
  }

  const medals = ['🥇', '🥈', '🥉'];
  wrap.innerHTML = entries
    .slice(0, 20)
    .map((entry, idx) => {
      const rankClass = idx < 3 ? `rank-${idx + 1}` : '';
      const rankBadge = medals[idx] || `#${idx + 1}`;
      const lvlName = LEVEL_CONFIG[entry.level]?.name || entry.level;
      return `
        <div class="lb-row ${rankClass}">
          <div class="lb-rank">${rankBadge}</div>
          <div>
            <div class="lb-player">${escapeHtml(entry.avatar || '🧒')} ${escapeHtml(entry.name)}</div>
            <div class="lb-meta">QS. ${escapeHtml(entry.surahName)} • ${lvlName} • ${'⭐'.repeat(entry.stars || 0)} (${entry.accuracy}%)</div>
          </div>
          <div class="lb-score">${entry.score}</div>
        </div>
      `;
    })
    .join('');
}

function syncSettingsUI() {
  $('set-murottal').checked = appState.settings.murottalEnabled;
  $('set-sfx').checked = appState.settings.sfxEnabled;
  $('set-timer').checked = appState.settings.timerEnabled;
  $('set-translation').checked = appState.settings.showTranslationEasy;
  $('set-unlock-all').checked = appState.settings.unlockAllLevels;

  document.querySelectorAll('#font-size-selector .pill-toggle').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.size === appState.settings.fontSize);
  });
}

/* =========================================================
   EVENT BINDINGS
   ========================================================= */
function bindEvents() {
  // Topbar
  $('btn-brand-home').addEventListener('click', () => {
    audioManager.playPop();
    navigateTo('home');
  });
  $('btn-open-leaderboard').addEventListener('click', () => {
    audioManager.playPop();
    navigateTo('leaderboard');
  });
  $('btn-open-settings').addEventListener('click', () => {
    audioManager.playPop();
    navigateTo('settings');
  });

  // Ubah Nama & Avatar (tanpa login)
  $('btn-edit-name').addEventListener('click', () => {
    $('input-player-name').value = appState.player.name || '';
    document.querySelectorAll('#avatar-picker .avatar-opt').forEach((b) => {
      b.classList.toggle('active', b.dataset.avatar === appState.player.avatar);
    });
    $('modal-player').hidden = false;
    $('input-player-name').focus();
  });

  document.querySelectorAll('#avatar-picker .avatar-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#avatar-picker .avatar-opt').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  $('btn-player-cancel').addEventListener('click', () => {
    $('modal-player').hidden = true;
  });

  $('btn-player-save').addEventListener('click', () => {
    const newName = ($('input-player-name').value || '').trim() || "Sahabat Qur'an";
    const activeAv = document.querySelector('#avatar-picker .avatar-opt.active');
    appState.player.name = newName;
    appState.player.avatar = activeAv ? activeAv.dataset.avatar : '🧒';
    saveState(appState);
    updateTopbar();
    if (currentScreen === 'home') renderHome();
    $('modal-player').hidden = true;
    audioManager.playPop();
    showToast(`Halo, ${newName}! 👋`);
  });

  // Home CTA & Tiles
  $('btn-start-play').addEventListener('click', () => {
    audioManager.playPop();
    navigateTo('surahs');
  });

  $('btn-open-multiplayer').addEventListener('click', () => {
    audioManager.playPop();
    navigateTo('mp-hub');
  });

  $('btn-quick-play').addEventListener('click', () => {
    if (!quranData) return;
    audioManager.playPop();
    // Pilih acak dari 15 surah pendek-menengah agar langsung seru
    const pool = quranData.surahs.slice(0, 15);
    const randomSurah = pool[Math.floor(Math.random() * pool.length)];
    selectedSurah = randomSurah;
    startPuzzleSession(randomSurah, 'mudah');
  });

  $('btn-home-progress').addEventListener('click', () => { audioManager.playPop(); navigateTo('progress'); });
  $('btn-home-leaderboard').addEventListener('click', () => { audioManager.playPop(); navigateTo('leaderboard'); });
  $('btn-home-settings').addEventListener('click', () => { audioManager.playPop(); navigateTo('settings'); });
  $('btn-home-howto').addEventListener('click', () => {
    audioManager.playPop();
    $('modal-howto').hidden = false;
  });

  $('btn-howto-close').addEventListener('click', () => {
    appState.settings.hasSeenHowto = true;
    saveState(appState);
    $('modal-howto').hidden = true;
    audioManager.playPop();
  });

  // Layar Pilih Surah
  $('btn-surah-back').addEventListener('click', () => { audioManager.playPop(); navigateTo('home'); });
  $('surah-search-input').addEventListener('input', () => renderSurahGrid());
  $('btn-sort-short').addEventListener('click', () => {
    surahSortMode = 'short';
    $('btn-sort-short').classList.add('active');
    $('btn-sort-mushaf').classList.remove('active');
    renderSurahGrid();
  });
  $('btn-sort-mushaf').addEventListener('click', () => {
    surahSortMode = 'mushaf';
    $('btn-sort-mushaf').classList.add('active');
    $('btn-sort-short').classList.remove('active');
    renderSurahGrid();
  });

  // Layar Pilih Level
  $('btn-level-back').addEventListener('click', () => { audioManager.playPop(); navigateTo('surahs'); });

  // Layar Puzzle
  $('btn-puzzle-exit').addEventListener('click', () => {
    if (confirm('Keluar dari sesi permainan ini? Skor sesi saat ini belum tersimpan.')) {
      if (mpMatch) {
        if (mpMatch.type === 'online') {
          onlineRoom.resetToLobby();
        }
        mpMatch = null;
        navigateTo('mp-hub');
      } else {
        navigateTo('levels');
      }
    }
  });

  $('btn-play-audio').addEventListener('click', () => {
    if (!session) return;
    const q = session.questions[session.currentIndex];
    const cfg = session.cfg;
    if (cfg.audioLimitPerQuestion !== Infinity && session.audioPlaysOnQ >= cfg.audioLimitPerQuestion) {
      showToast('Batas pemutaran audio pada soal ini sudah habis.');
      return;
    }

    if (audioManager.isPlaying) {
      audioManager.stopMurottal();
      return;
    }

    session.audioPlaysOnQ++;
    updateToolsUI();
    audioManager.playVerses(q.verses, (playing, hasError) => {
      $('audio-btn-icon').textContent = playing ? '⏸️' : '🔊';
      if (hasError) {
        showToast('Audio murottal membutuhkan koneksi internet yang stabil 🌐');
      }
    });
  });

  $('btn-use-hint').addEventListener('click', useHint);

  $('btn-toggle-trans').addEventListener('click', () => {
    if (!session) return;
    session.translationRevealed = !session.translationRevealed;
    audioManager.playPop();
    updateToolsUI();
  });

  $('btn-reset-slots').addEventListener('click', resetSlots);
  $('btn-check-answer').addEventListener('click', checkAnswer);

  // Modal Benar
  $('btn-correct-replay-audio').addEventListener('click', () => {
    if (!session) return;
    const q = session.questions[session.currentIndex];
    audioManager.playVerses(q.verses, (_playing, hasError) => {
      if (hasError) showToast('Gagal memuat audio murottal — periksa koneksi internet.');
    });
  });
  $('btn-correct-next').addEventListener('click', advanceQuestion);

  // Layar Hasil
  $('btn-result-next').addEventListener('click', (e) => {
    const nextLvl = e.currentTarget.dataset.nextLevel;
    if (session && nextLvl) {
      audioManager.playPop();
      startPuzzleSession(session.surah, nextLvl);
    }
  });
  $('btn-result-replay').addEventListener('click', () => {
    if (session) {
      audioManager.playPop();
      startPuzzleSession(session.surah, session.levelKey);
    }
  });
  $('btn-result-leaderboard').addEventListener('click', () => { audioManager.playPop(); navigateTo('leaderboard'); });
  $('btn-result-surahs').addEventListener('click', () => { audioManager.playPop(); navigateTo('surahs'); });

  // Layar Progres
  $('btn-progress-back').addEventListener('click', () => { audioManager.playPop(); navigateTo('home'); });

  // Layar Leaderboard
  $('btn-lb-back').addEventListener('click', () => {
    audioManager.playPop();
    navigateTo(previousScreen === 'puzzle' ? 'home' : previousScreen || 'home');
  });

  document.querySelectorAll('[data-lb-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lbFilter = btn.dataset.lbFilter;
      document.querySelectorAll('[data-lb-filter]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderLeaderboard();
    });
  });

  $('btn-copy-score').addEventListener('click', () => {
    const top = appState.leaderboard[0];
    if (!top) {
      showToast('Belum ada skor untuk disalin!');
      return;
    }
    const text = `🏆 Rekor SambungAyat Juz 30\nPemain: ${top.name}\nSurah: QS. ${top.surahName} (${LEVEL_CONFIG[top.level]?.name || top.level})\nSkor: ${top.score} | Bintang: ${'⭐'.repeat(top.stars)} (${top.accuracy}%)`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('Rekor berhasil disalin! 📋'));
    } else {
      showToast('Rekor tertinggi: ' + top.score + ' poin!');
    }
  });

  $('btn-clear-lb').addEventListener('click', () => {
    if (confirm('Hapus seluruh catatan di Papan Juara perangkat ini?')) {
      clearLeaderboard(appState);
      renderLeaderboard();
      showToast('Papan Juara dibersihkan.');
    }
  });

  // Layar Pengaturan
  $('btn-settings-back').addEventListener('click', () => {
    audioManager.playPop();
    navigateTo(previousScreen === 'puzzle' ? 'home' : previousScreen || 'home');
  });

  // =========================================================
  // EVENT MODE MULTIPLAYER
  // =========================================================
  $('btn-mp-back').addEventListener('click', () => {
    audioManager.playPop();
    navigateTo('home');
  });

  $('tab-mp-local').addEventListener('click', () => {
    audioManager.playPop();
    setMpTab('local');
  });

  $('tab-mp-online').addEventListener('click', () => {
    audioManager.playPop();
    setMpTab('online');
  });

  document.querySelectorAll('#mp-local-count-row [data-pcount]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mpLocalCount = Number(btn.dataset.pcount);
      document.querySelectorAll('#mp-local-count-row [data-pcount]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      audioManager.playPop();
      renderMpLocalPlayersForm();
    });
  });

  $('btn-mp-local-start').addEventListener('click', startLocalMpMatch);

  $('btn-turn-ready').addEventListener('click', () => {
    if (!mpMatch || mpMatch.type !== 'local') return;
    audioManager.playPop();
    startPuzzleSession(mpMatch.surah, mpMatch.levelKey, {
      customQuestions: mpMatch.questions,
      keepMultiplayer: true
    });
  });

  // Online Room Buttons
  $('btn-mp-create-room').addEventListener('click', () => {
    try {
      audioManager.playPop();
      onlineRoom.createRoom({
        playerName: appState.player.name || 'Host',
        playerAvatar: appState.player.avatar || '🧒',
        surahNum: $('mp-online-surah').value || '112',
        levelKey: $('mp-online-level').value || 'mudah'
      });
    } catch (err) {
      showToast(err.message, 4000);
    }
  });

  $('btn-mp-join-room').addEventListener('click', () => {
    try {
      audioManager.playPop();
      onlineRoom.joinRoom({
        roomCode: $('input-mp-room-code').value,
        playerName: appState.player.name || 'Pemain',
        playerAvatar: appState.player.avatar || '👦'
      });
    } catch (err) {
      showToast(err.message, 3500);
    }
  });

  $('mp-online-surah').addEventListener('change', () => {
    onlineRoom.updateMatchConfig($('mp-online-surah').value, $('mp-online-level').value);
  });

  $('mp-online-level').addEventListener('change', () => {
    onlineRoom.updateMatchConfig($('mp-online-surah').value, $('mp-online-level').value);
  });

  $('btn-lobby-copy-code').addEventListener('click', () => {
    if (!onlineRoom.roomCode) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(onlineRoom.roomCode).then(() => showToast(`Kode Room ${onlineRoom.roomCode} disalin! 📋`));
    } else {
      showToast(`Kode Room: ${onlineRoom.roomCode}`);
    }
  });

  $('btn-lobby-copy-link').addEventListener('click', () => {
    if (!onlineRoom.roomCode) return;
    const url = new URL(window.location.href);
    url.searchParams.set('room', onlineRoom.roomCode);
    const link = url.toString();
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(link).then(() => showToast('Link undangan Room disalin! 🔗'));
    } else {
      showToast('Bagikan kode: ' + onlineRoom.roomCode);
    }
  });

  $('btn-lobby-start').addEventListener('click', () => {
    if (!onlineRoom.isHost || !quranData) return;
    const surah = pickSurahFromSelectValue($('mp-online-surah').value);
    const levelKey = $('mp-online-level').value || 'mudah';
    const questions = buildQuestionsForSurah(surah, levelKey);
    onlineRoom.startOnlineMatch({
      surahNum: surah.nomor_surah,
      levelKey,
      questions
    });
  });

  $('btn-lobby-leave').addEventListener('click', () => {
    onlineRoom.destroy();
    mpMatch = null;
    $('mp-online-entry').hidden = false;
    $('mp-online-lobby').hidden = true;
    audioManager.playPop();
    showToast('Keluar dari Room Online.');
  });

  // Podium Juara Buttons
  $('btn-podium-rematch').addEventListener('click', () => {
    audioManager.playPop();
    if (mpMatch && mpMatch.type === 'online') {
      onlineRoom.resetToLobby();
      mpMatch = null;
      setMpTab('online');
      navigateTo('mp-hub');
    } else {
      mpMatch = null;
      setMpTab('local');
      navigateTo('mp-hub');
    }
  });

  $('btn-podium-lb').addEventListener('click', () => {
    audioManager.playPop();
    mpMatch = null;
    navigateTo('leaderboard');
  });

  $('btn-podium-home').addEventListener('click', () => {
    audioManager.playPop();
    if (mpMatch?.type === 'online') onlineRoom.destroy();
    mpMatch = null;
    navigateTo('home');
  });

  $('set-murottal').addEventListener('change', (e) => {
    appState.settings.murottalEnabled = e.target.checked;
    applyPreferences();
    saveState(appState);
  });

  $('set-sfx').addEventListener('change', (e) => {
    appState.settings.sfxEnabled = e.target.checked;
    applyPreferences();
    saveState(appState);
    if (e.target.checked) audioManager.playPop();
  });

  $('set-timer').addEventListener('change', (e) => {
    appState.settings.timerEnabled = e.target.checked;
    saveState(appState);
    showToast(e.target.checked ? '⏱️ Timer hitung mundur diaktifkan!' : '🌿 Mode santai: Timer dimatikan.');
  });

  $('set-translation').addEventListener('change', (e) => {
    appState.settings.showTranslationEasy = e.target.checked;
    saveState(appState);
  });

  $('set-unlock-all').addEventListener('change', (e) => {
    appState.settings.unlockAllLevels = e.target.checked;
    saveState(appState);
    showToast(e.target.checked ? '🔓 Mode Guru aktif: Semua level terbuka!' : 'Mode bertahap diaktifkan kembali.');
  });

  document.querySelectorAll('#font-size-selector .pill-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.settings.fontSize = btn.dataset.size;
      applyPreferences();
      saveState(appState);
      syncSettingsUI();
      audioManager.playPop();
    });
  });

  $('btn-reset-progress').addEventListener('click', () => {
    if (confirm('Yakin ingin menghapus SEMUA bintang & progres 37 surah di perangkat ini?')) {
      if (confirm('Konfirmasi terakhir: Progres tidak dapat dikembalikan. Lanjutkan reset?')) {
        resetProgressOnly(appState);
        updateTopbar();
        showToast('Semua progres lokal telah direset.');
      }
    }
  });

  // Pintasan keyboard global
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('modal-player').hidden) $('modal-player').hidden = true;
      if (!$('modal-howto').hidden) $('modal-howto').hidden = true;
    } else if (e.key === 'Enter' && !$('modal-correct').hidden) {
      e.preventDefault();
      advanceQuestion();
    }
  });
}

/* =========================================================
   INISIALISASI APLIKASI
   ========================================================= */
async function init() {
  applyPreferences();
  bindEvents();

  try {
    const res = await fetch('./data/juz30.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    quranData = await res.json();

    populateMpSurahSelects();
    setupOnlineRoomCallbacks();
    updateTopbar();

    // Cek apakah dibuka lewat link undangan Room (?room=XXXXX)
    const params = new URLSearchParams(window.location.search);
    const inviteRoom = params.get('room');
    if (inviteRoom) {
      $('input-mp-room-code').value = inviteRoom.toUpperCase().slice(0, 6);
      setMpTab('online');
      navigateTo('mp-hub');
      showToast(`🔗 Kode Room ${inviteRoom.toUpperCase()} terdeteksi! Klik Gabung Room.`);
    } else {
      navigateTo('home');
    }
  } catch (err) {
    console.error('Gagal memuat data/juz30.json:', err);
    $('loading-status').innerHTML = `
      Gagal memuat <code>data/juz30.json</code>.<br/>
      Jika membuka langsung via <code>file://</code>, jalankan lewat <strong>GitHub Pages</strong> atau server lokal (misal <code>npx serve .</code>).
    `;
  }
}

init();
