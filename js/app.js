/**
 * app.js — Controller Utama SambungAyat v2 (30 Juz Lengkap, Tahfidz Grading, Multi-Usia & Visitor Counter)
 * 100% Web Native (HTML5, CSS3, Vanilla JS), tanpa login, siap GitHub Pages.
 */

import {
  loadQuranIndex,
  loadSurahData,
  loadScopeForExam,
  loadVersesByRefs,
  getSurahMeta,
  getJuzMeta,
  getTrackMeta
} from './dataLoader.js';
import {
  evaluateSessionGrade,
  getGradeByScore,
  computeTahfidzRank
} from './gradingEngine.js';
import { trackAndFetchVisitors } from './visitorCounter.js';
import {
  loadState,
  saveState,
  applyAgeProfilePreset,
  getSurahLevelProgress,
  getSurahTotalStars,
  getSurahBestNilai,
  isSurahPassed,
  isLevelUnlocked,
  recordGameResult,
  recordExamReport,
  updateExamTahsinStatus,
  addItemsToMurajaahQueue,
  removeMasteredFromMurajaah,
  clearMurajaahQueue,
  getSummaryStats,
  resetProgressOnly,
  clearLeaderboard
} from './storageManager.js';
import { audioManager } from './audioManager.js';
import {
  LEVEL_CONFIG,
  LEVEL_ORDER,
  buildQuestionsForSurah,
  buildQuestionsForExam,
  buildQuestionsForMurajaah,
  shufflePiecesNotSolved,
  validateArrangement,
  calculateQuestionScore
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
let quranIndex = null; // Loaded from ./data/quran-index.json
let currentScreen = 'loading';
let previousScreen = 'home';

// Browse state (Jalur Target / 30 Juz / 114 Surah)
let browseTab = 'tracks';
let juzSortAsc = false; // default Juz 30 -> Juz 1
let surahSortMode = 'short'; // 'short' (An-Nas -> Al-Fatihah) | 'mushaf' (Al-Fatihah -> An-Nas)
let surahFilterJuz = 'all';
let surahFilterTrack = null; // Track object jika dibuka dari Jalur Target

// Selected Surah & Juz Slice state
let selectedSurahMeta = null;
let selectedSurahSliceJuz = null; // null = semua ayat, atau nomor Juz spesifik

// Exam setup state
let examSelectedLevel = 'lumayan';

// Progress & Leaderboard filter state
let progressTab = 'juzs';
let lbFilter = 'all';

// Active session state
let session = null;
let timerInterval = null;
let lastResultContext = null; // untuk salin rapor & catatan tahsin

// Multiplayer state
let mpMatch = null;
const MP_AVATARS = ['🧒', '👧', '👦', '🧕', '🎓', '🕌', '📖', '🌟'];
let mpLocalCount = 2;
let mpLocalDraftPlayers = [
  { name: 'Pemain 1', avatar: '🧒' },
  { name: 'Pemain 2', avatar: '👧' },
  { name: 'Pemain 3', avatar: '👦' },
  { name: 'Pemain 4', avatar: '🧕' }
];

// Pointer Drag-and-Drop state
let dragState = null;

/* =========================================================
   HELPER DOM & FORMAT
   ========================================================= */
const $ = (id) => document.getElementById(id);

function showToast(msg, duration = 2600) {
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
  return String(str ?? '')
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
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  if (screenName === 'home') renderHome();
  if (screenName === 'surahs') renderBrowseScreen();
  if (screenName === 'levels' && selectedSurahMeta) renderLevelCards(selectedSurahMeta);
  if (screenName === 'exam') syncExamSetupUI();
  if (screenName === 'murajaah') renderMurajaahScreen();
  if (screenName === 'progress') renderProgressScreen();
  if (screenName === 'leaderboard') renderLeaderboard();
  if (screenName === 'settings') syncSettingsUI();
  if (screenName === 'mp-hub') renderMpHub();
}

/* =========================================================
   PREFERENSI, TEMA MULTI-USIA & VISITOR COUNTER
   ========================================================= */
function applyPreferences() {
  const theme = appState.settings.theme || 'kids';
  document.documentElement.setAttribute('data-theme', theme);
  document.body.setAttribute('data-theme', theme);
  document.body.setAttribute('data-font-size', appState.settings.fontSize || 'large');

  audioManager.setPreferences({
    sfxEnabled: appState.settings.sfxEnabled,
    sfxStyle: appState.settings.sfxStyle || (theme === 'kids' ? 'cartoon' : 'subtle'),
    murottalEnabled: appState.settings.murottalEnabled
  });

  // Sinkronisasi tombol mode usia di Home
  const age = appState.player.ageProfile || 'kids';
  document.querySelectorAll('#home-age-pills [data-age]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.age === age);
  });
  const darkBtn = $('btn-toggle-dark');
  if (darkBtn) {
    const isDark = theme === 'adult-dark';
    darkBtn.classList.toggle('active', isDark);
    darkBtn.textContent = isDark ? '☀️ Terang' : '🌙 Gelap';
  }
}

function updateTopbar() {
  const stats = getSummaryStats(appState, quranIndex);
  $('topbar-player-name').textContent = appState.player.name || "Sahabat Qur'an";
  $('topbar-avatar').textContent = appState.player.avatar || '🧒';
  $('topbar-total-stars').textContent = String(stats.totalStars);
}

async function initVisitorCounter() {
  try {
    const res = await trackAndFetchVisitors();
    const homeVal = $('home-visitor-count');
    const homeLbl = $('home-visitor-label');
    const homeSub = $('home-visitor-sub');
    const homeCard = $('home-visitor-card');
    const footerVal = $('footer-visitor-count');
    const footerSub = $('footer-visitor-sub');
    const footerBadge = $('footer-visitor-badge');

    const statusTag = res.visitorStatus === 'new' ? 'Pengunjung Baru' : 'Pengunjung Lama';
    const ipInfo = res.ipChecked ? 'IP terverifikasi' : (res.source === 'local' ? 'mode lokal/offline' : 'sesi aktif');

    if (homeVal) homeVal.textContent = res.formattedUnique;
    if (homeSub) homeSub.textContent = `Baru: ${res.formattedUnique} • Lama: ${res.formattedReturning}`;
    if (footerVal) footerVal.textContent = res.formattedUnique;
    if (footerSub) footerSub.textContent = `• ${res.formattedReturning} Kunjungan Lama (${statusTag})`;

    const tooltip = `Total ${res.formattedTotal} kunjungan (${res.formattedUnique} Pengunjung Unik/Baru, ${res.formattedReturning} Kunjungan Lama) • Status Anda: ${statusTag} (${ipInfo})`;

    if (res.source === 'local') {
      if (homeLbl) homeLbl.textContent = '👤 Unik (Lokal)';
    } else {
      if (homeLbl) homeLbl.textContent = '👤 Pengunjung Unik';
    }

    if (homeCard) homeCard.title = tooltip;
    if (footerBadge) footerBadge.title = tooltip;
  } catch {
    if ($('home-visitor-count')) $('home-visitor-count').textContent = '1';
    if ($('home-visitor-sub')) $('home-visitor-sub').textContent = 'Baru: 1 • Lama: 0';
    if ($('footer-visitor-count')) $('footer-visitor-count').textContent = '1';
  }
}

/* =========================================================
   SCREEN 1: RENDER MENU UTAMA (ADAPTIF ANAK / REMAJA / DEWASA)
   ========================================================= */
function renderHome() {
  updateTopbar();
  const stats = getSummaryStats(appState, quranIndex);
  const rank = computeTahfidzRank(stats);
  const age = appState.player.ageProfile || 'kids';
  const greetingName = appState.player.name && appState.player.name !== "Sahabat Qur'an"
    ? appState.player.name
    : 'Sahabat';

  $('home-surahs-done').textContent = `${stats.completedSurahs} / ${stats.totalSurahs}`;
  $('home-juz-done').textContent = `${stats.completedJuzCount} / 30`;
  $('home-emblem-rank').textContent = rank.badge;

  if (stats.avgNilai > 0) {
    const avgGrade = getGradeByScore(stats.avgNilai);
    $('home-avg-grade').textContent = `${stats.avgNilai} • ${avgGrade.label.split(' ')[0]}`;
  } else {
    $('home-avg-grade').textContent = 'Mulai!';
  }

  $('home-murajaah-sub').textContent = stats.murajaahCount > 0
    ? `${stats.murajaahCount} ayat siap diulang`
    : 'Semua hafalan terjaga';

  // Sesuaikan nada sapaan & deskripsi untuk Anak vs Remaja vs Dewasa
  if (age === 'kids') {
    $('home-mascot-bubble').textContent = `Assalamu'alaikum, ${greetingName}! Yuk susun ayat & raih Mumtaz! 🌟`;
    $('home-hero-title').innerHTML = `Game Puzzle<br><span class="title-accent">Sambung Ayat 30 Juz</span>`;
    $('home-hero-desc').innerHTML = `Belajar hafalan Al-Qur'an mulai dari <strong>Surah Pendek (An-Nas–At-Tin)</strong>, <strong>Juz 30</strong>, hingga <strong>30 Juz lengkap</strong> sambil dengar murottal merdu!`;
    $('age-switcher-hint').textContent = 'Mode Ceria SD/MI • Mulai dari Surah Pendek & Juz 30';
  } else if (age === 'teen') {
    $('home-mascot-bubble').textContent = `Assalamu'alaikum, ${greetingName}! Siap kejar target Juz & predikat Mumtaz? 🚀`;
    $('home-hero-title').innerHTML = `Tantangan Tahfidz &amp;<br><span class="title-accent">Sambung Ayat 30 Juz</span>`;
    $('home-hero-desc').innerHTML = `Uji ketelitian &amp; kelancaran hafalan dari <strong>Juz 30, Juz 29, 5–20 Juz, hingga 30 Juz</strong> lewat Puzzle RTL, <strong>Ujian Tasmi' MHQ</strong>, dan <strong>Duel Online</strong>.`;
    $('age-switcher-hint').textContent = 'Mode Modern Remaja • Semua level terbuka + Ujian MHQ';
  } else {
    $('home-mascot-bubble').textContent = `Assalamu'alaikum, ${greetingName}. Selamat muraja'ah & tasmi' Al-Qur'an.`;
    $('home-hero-title').innerHTML = `Latihan Muraja'ah &amp;<br><span class="title-accent">Ujian Tahfidz 30 Juz</span>`;
    $('home-hero-desc').innerHTML = `Penjagaan hafalan <strong>1–30 Juz (6.236 ayat)</strong> dengan evaluasi <strong>Mumtaz – Naqish</strong>, soal <strong>Sambung Ayat Munaqasyah</strong>, dan <strong>Antrean Muraja'ah Pintar</strong>.`;
    $('age-switcher-hint').textContent = 'Mode Mushaf Dewasa • Tenang, fokus & akses penuh 30 Juz';
  }
}

/* =========================================================
   SCREEN 2: BROWSE (JALUR TARGET / 30 JUZ / 114 SURAH)
   ========================================================= */
function setBrowseTab(tabName) {
  browseTab = tabName;
  document.querySelectorAll('[data-browse-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.browseTab === tabName);
  });
  $('browse-panel-tracks').hidden = tabName !== 'tracks';
  $('browse-panel-juzs').hidden = tabName !== 'juzs';
  $('browse-panel-surahs').hidden = tabName !== 'surahs';

  renderBrowseScreen();
}

function renderBrowseScreen() {
  if (!quranIndex) return;
  if (browseTab === 'tracks') renderTracksPanel();
  if (browseTab === 'juzs') renderJuzGrid();
  if (browseTab === 'surahs') renderSurahGrid();
}

function getSurahsForTrack(track) {
  if (!quranIndex || !track) return [];
  if (track.surah_range) {
    const [minS, maxS] = track.surah_range;
    return quranIndex.surahs.filter((s) => s.nomor_surah >= minS && s.nomor_surah <= maxS);
  }
  const juzSet = new Set(track.juzs);
  return quranIndex.surahs.filter((s) => s.juz_list.some((j) => juzSet.has(j)));
}

function renderTracksPanel() {
  const groups = {
    dasar: $('tracks-grid-dasar'),
    menengah: $('tracks-grid-menengah'),
    tuntas: $('tracks-grid-tuntas')
  };

  const buckets = { dasar: [], menengah: [], tuntas: [] };
  for (const t of quranIndex.tracks) {
    (buckets[t.tier] || buckets.menengah).push(t);
  }

  for (const tierKey of Object.keys(groups)) {
    const el = groups[tierKey];
    el.innerHTML = buckets[tierKey]
      .map((t) => {
        const surahs = getSurahsForTrack(t);
        const doneCount = surahs.filter((s) => isSurahPassed(appState, s.nomor_surah)).length;
        const pct = surahs.length > 0 ? Math.round((doneCount / surahs.length) * 100) : 0;

        return `
          <div class="track-card tier-${t.tier}">
            <div class="track-card-head">
              <div class="track-emoji">${t.emoji}</div>
              <div>
                <h4 class="track-title">${escapeHtml(t.title)}</h4>
                <div class="track-sub">${escapeHtml(t.subtitle)}</div>
              </div>
            </div>
            <p class="track-desc">${escapeHtml(t.description)}</p>
            <div class="track-progress-row">
              <span>Progres: ${doneCount}/${surahs.length} Surah</span>
              <span>${pct}%</span>
            </div>
            <div class="track-mini-bar"><div style="width:${pct}%"></div></div>
            <div class="track-actions">
              <button type="button" class="btn-cartoon btn-green btn-sm" data-track-browse="${t.id}">📖 Lihat Surah</button>
              <button type="button" class="btn-cartoon btn-sky btn-sm" data-track-exam="${t.id}">🎓 Ujian Tasmi'</button>
            </div>
          </div>
        `;
      })
      .join('');

    el.querySelectorAll('[data-track-browse]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playPop();
        const track = getTrackMeta(btn.dataset.trackBrowse);
        if (!track) return;
        $('surah-search-input').value = '';
        surahFilterTrack = track;
        surahFilterJuz = track.juzs.length === 1 && !track.surah_range ? String(track.juzs[0]) : 'all';
        $('surah-juz-filter').value = surahFilterJuz;
        setBrowseTab('surahs');
      });
    });

    el.querySelectorAll('[data-track-exam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playPop();
        openExamWithScope(`track:${btn.dataset.trackExam}`);
      });
    });
  }
}

function renderJuzGrid() {
  const list = [...quranIndex.juzs];
  if (!juzSortAsc) {
    list.sort((a, b) => b.juz - a.juz);
  } else {
    list.sort((a, b) => a.juz - b.juz);
  }

  const grid = $('juz-grid');
  grid.innerHTML = list
    .map((j) => {
      const doneSurahs = j.surah_numbers.filter((sn) => isSurahPassed(appState, sn)).length;
      const pct = j.surah_numbers.length > 0 ? Math.round((doneSurahs / j.surah_numbers.length) * 100) : 0;
      const completed = pct === 100 && j.surah_numbers.length > 0;

      return `
        <div class="juz-card ${completed ? 'completed' : ''}">
          <div class="juz-card-top">
            <span class="juz-num-pill">Juz ${j.juz}</span>
            <span class="juz-pct-tag">${completed ? '✅ Tuntas' : `${pct}%`}</span>
          </div>
          <div class="juz-name">${escapeHtml(j.name)}</div>
          <div class="juz-range">
            ${escapeHtml(j.start.surah_name)}:${j.start.ayah} ➔ ${escapeHtml(j.end.surah_name)}:${j.end.ayah}<br>
            <strong>${j.total_surah} Surah</strong> • ${j.total_ayat} Ayat
          </div>
          <div class="track-mini-bar"><div style="width:${pct}%"></div></div>
          <div class="juz-card-actions">
            <button type="button" class="btn-cartoon btn-green btn-xs" data-open-juz-surahs="${j.juz}">📖 Surah</button>
            <button type="button" class="btn-cartoon btn-sky btn-xs" data-open-juz-exam="${j.juz}">🎓 Tasmi'</button>
          </div>
        </div>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-open-juz-surahs]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audioManager.playPop();
      const jNum = btn.dataset.openJuzSurahs;
      $('surah-search-input').value = '';
      surahFilterTrack = null;
      surahFilterJuz = String(jNum);
      $('surah-juz-filter').value = surahFilterJuz;
      setBrowseTab('surahs');
    });
  });

  grid.querySelectorAll('[data-open-juz-exam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audioManager.playPop();
      openExamWithScope(`juz:${btn.dataset.openJuzExam}`);
    });
  });
}

function populateSurahJuzFilter() {
  const sel = $('surah-juz-filter');
  const opts = ['<option value="all">Semua Juz (1–30)</option>'];
  for (let j = 30; j >= 1; j--) {
    const jm = getJuzMeta(j);
    opts.push(`<option value="${j}">Juz ${j} — ${escapeHtml(jm?.name || '')}</option>`);
  }
  sel.innerHTML = opts.join('');
}

function renderSurahGrid() {
  if (!quranIndex) return;
  const query = ($('surah-search-input').value || '').trim().toLowerCase();
  let list = surahFilterTrack ? getSurahsForTrack(surahFilterTrack) : [...quranIndex.surahs];

  if (!surahFilterTrack && surahFilterJuz !== 'all') {
    const jNum = Number(surahFilterJuz);
    list = list.filter((s) => s.juz_list.includes(jNum));
  }

  // Banner filter aktif
  const banner = $('active-surah-filter-banner');
  if (surahFilterTrack) {
    banner.hidden = false;
    $('active-surah-filter-text').textContent = `🎯 Jalur: ${surahFilterTrack.title} (${list.length} Surah)`;
  } else if (surahFilterJuz !== 'all') {
    const jm = getJuzMeta(Number(surahFilterJuz));
    banner.hidden = false;
    $('active-surah-filter-text').textContent = `📚 Juz ${surahFilterJuz} (${jm?.name || ''}) — ${list.length} Surah`;
  } else {
    banner.hidden = true;
  }

  if (surahSortMode === 'mushaf') {
    list.sort((a, b) => a.nomor_surah - b.nomor_surah);
  } else {
    list.sort((a, b) => a.urutan_belajar - b.urutan_belajar);
  }

  if (query) {
    list = list.filter(
      (s) =>
        s.nama_latin.toLowerCase().includes(query) ||
        s.arti_nama.toLowerCase().includes(query) ||
        String(s.nomor_surah).includes(query)
    );
  }

  const grid = $('surah-grid');
  if (list.length === 0) {
    grid.innerHTML = `<div class="cartoon-card lb-empty" style="grid-column: 1 / -1;">🔍 Surah "${escapeHtml(query)}" tidak ditemukan pada filter saat ini.</div>`;
    return;
  }

  grid.innerHTML = list
    .map((s, idx) => {
      const stars = getSurahTotalStars(appState, s.nomor_surah);
      const bestN = getSurahBestNilai(appState, s.nomor_surah);
      const gradeBadge = bestN > 0 ? getGradeByScore(bestN).label.split(' ')[0] : null;
      const juzText = s.juz_list.length === 1 ? `Juz ${s.juz_list[0]}` : `Juz ${s.juz_list[0]}–${s.juz_list[s.juz_list.length - 1]}`;
      const colorIdx = idx % 6;

      return `
        <button class="surah-card color-${colorIdx}" type="button" data-surah-num="${s.nomor_surah}">
          <div class="surah-card-top">
            <span class="surah-num-badge">${s.nomor_surah}</span>
            <span class="surah-arab-name" dir="rtl" lang="ar">${escapeHtml(s.nama_arab)}</span>
          </div>
          <div class="surah-latin-name">${escapeHtml(s.nama_latin)}</div>
          <div class="surah-meaning">${escapeHtml(s.arti_nama)} • ${juzText}</div>
          <div class="surah-card-foot">
            <span>📖 ${s.jumlah_ayat} Ayat</span>
            <span class="surah-stars-mini">${gradeBadge ? `${gradeBadge} • ` : ''}⭐ ${stars}/9</span>
          </div>
        </button>
      `;
    })
    .join('');

  grid.querySelectorAll('.surah-card').forEach((card) => {
    card.addEventListener('click', () => {
      audioManager.playPop();
      const num = Number(card.dataset.surahNum);
      selectedSurahMeta = getSurahMeta(num);
      // Jika sedang memfilter 1 Juz spesifik, otomatis pilih slice Juz tersebut untuk surah panjang
      if (surahFilterJuz !== 'all' && selectedSurahMeta?.juz_list.includes(Number(surahFilterJuz)) && selectedSurahMeta.juz_list.length > 1) {
        selectedSurahSliceJuz = Number(surahFilterJuz);
      } else {
        selectedSurahSliceJuz = null;
      }
      if (selectedSurahMeta) navigateTo('levels');
    });
  });
}

/* =========================================================
   SCREEN 3: PILIH LEVEL SURAH (DENGAN SLICE JUZ SURAH PANJANG)
   ========================================================= */
function renderLevelCards(surahMeta) {
  $('level-surah-title').textContent = `QS. ${surahMeta.nama_latin}`;
  $('level-surah-meta').textContent = `${surahMeta.arti_nama} • ${surahMeta.jumlah_ayat} Ayat • ${surahMeta.kategori_turun}`;
  $('level-surah-arab').textContent = surahMeta.nama_arab;
  $('level-surah-number').textContent = `Surah ke-${surahMeta.nomor_surah}`;
  $('level-surah-stars').textContent = `⭐ ${getSurahTotalStars(appState, surahMeta.nomor_surah)} / 9 Bintang`;

  const juzSpan = surahMeta.juz_list.length === 1
    ? `Juz ${surahMeta.juz_list[0]}`
    : `Juz ${surahMeta.juz_list[0]}–${surahMeta.juz_list[surahMeta.juz_list.length - 1]}`;
  $('level-surah-juz').textContent = juzSpan;

  const bestN = getSurahBestNilai(appState, surahMeta.nomor_surah);
  const gradeEl = $('level-surah-grade');
  if (bestN > 0) {
    const g = getGradeByScore(bestN);
    gradeEl.hidden = false;
    gradeEl.textContent = `${g.emoji} ${g.label} (${bestN})`;
  } else {
    gradeEl.hidden = true;
  }

  // Pemilih Slice Juz untuk surah panjang lintas Juz (mis. Al-Baqarah Juz 1, 2, 3)
  const sliceBar = $('level-juz-slice-bar');
  const slicePills = $('level-juz-slice-pills');
  if (surahMeta.juz_list.length > 1) {
    sliceBar.hidden = false;
    const pillsHtml = [
      `<button type="button" class="pill-toggle ${selectedSurahSliceJuz === null ? 'active' : ''}" data-slice-juz="all">Semua Juz (${juzSpan})</button>`,
      ...surahMeta.juz_list.map(
        (j) => `<button type="button" class="pill-toggle ${selectedSurahSliceJuz === j ? 'active' : ''}" data-slice-juz="${j}">Khusus Juz ${j}</button>`
      )
    ];
    slicePills.innerHTML = pillsHtml.join('');
    slicePills.querySelectorAll('[data-slice-juz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playPop();
        selectedSurahSliceJuz = btn.dataset.sliceJuz === 'all' ? null : Number(btn.dataset.sliceJuz);
        renderLevelCards(surahMeta);
      });
    });
  } else {
    sliceBar.hidden = true;
  }

  const grid = $('level-grid');
  grid.innerHTML = LEVEL_ORDER.map((lvlKey) => {
    const cfg = LEVEL_CONFIG[lvlKey];
    const unlocked = isLevelUnlocked(appState, surahMeta.nomor_surah, lvlKey);
    const prog = getSurahLevelProgress(appState, surahMeta.nomor_surah, lvlKey);
    const gradeText = prog.bestNilai > 0 ? ` • ${getGradeByScore(prog.bestNilai).label} (${prog.bestNilai})` : '';
    const lockReason = lvlKey === 'lumayan'
      ? '🔒 Lulus Level Mudah (min. Maqbul / 1⭐) untuk membuka'
      : '🔒 Lulus Level Lumayan (min. Jayyid / 2⭐) untuk membuka';

    return `
      <div class="level-card ${cfg.cssClass} ${unlocked ? '' : 'locked'}">
        <div class="level-emoji">${unlocked ? cfg.emoji : '🔒'}</div>
        <h3 class="level-name">${cfg.name}</h3>
        <div class="level-tag">${cfg.tagline}</div>
        <div class="level-stars-row" aria-label="${prog.stars} dari 3 bintang">${renderStarsHtml(prog.stars, 3)}</div>
        <ul class="level-rules">
          ${cfg.rulesSummary.map((r) => `<li>${r}</li>`).join('')}
        </ul>
        ${prog.bestScore > 0 ? `<div class="level-best-score">🏆 Skor: ${prog.bestScore}${gradeText}</div>` : ''}
        ${
          unlocked
            ? `<button class="btn-cartoon ${lvlKey === 'mudah' ? 'btn-green' : lvlKey === 'lumayan' ? 'btn-orange' : 'btn-purple'} btn-lg full-width" data-start-level="${lvlKey}" type="button">▶️ Main ${cfg.name}</button>`
            : `<div class="level-lock-msg">${lockReason}</div>`
        }
      </div>
    `;
  }).join('');

  grid.querySelectorAll('[data-start-level]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      audioManager.playPop();
      const lvlKey = btn.dataset.startLevel;
      btn.disabled = true;
      btn.textContent = '⏳ Memuat ayat...';
      try {
        const surahData = await loadSurahData(surahMeta.nomor_surah, selectedSurahSliceJuz);
        startPuzzleSession({
          mode: 'practice',
          surah: surahData,
          scopeTitle: surahData.isJuzSlice
            ? `QS. ${surahData.nama_latin} (Juz ${surahData.juz})`
            : `QS. ${surahData.nama_latin}`,
          levelKey: lvlKey
        });
      } catch (err) {
        console.error(err);
        showToast('Gagal memuat data ayat. Pastikan server aktif.');
        renderLevelCards(surahMeta);
      }
    });
  });
}

/* =========================================================
   SCREEN 3B: UJIAN TASMI' / MUNAQASYAH
   ========================================================= */
function populateExamSelects() {
  if (!quranIndex) return;
  const scopeSel = $('exam-scope-select');
  const opts = [
    '<optgroup label="🎯 Target Kurikulum & Lomba Tahfidz">',
    ...quranIndex.tracks.map(
      (t) => `<option value="track:${t.id}">${t.emoji} ${escapeHtml(t.title)} — ${escapeHtml(t.tier_label)}</option>`
    ),
    '</optgroup>',
    '<optgroup label="📚 Ujian Per 1 Juz Spesifik">',
    '<option value="single_juz">📖 Pilih 1 Juz Tertentu (Juz 1 – 30)...</option>',
    '</optgroup>'
  ];
  scopeSel.innerHTML = opts.join('');

  const singleSel = $('exam-single-juz-select');
  const jOpts = [];
  for (let j = 30; j >= 1; j--) {
    const jm = getJuzMeta(j);
    jOpts.push(`<option value="${j}">Juz ${j} — ${escapeHtml(jm?.name || '')} (${jm?.total_ayat || 0} ayat)</option>`);
  }
  singleSel.innerHTML = jOpts.join('');
}

function syncExamSetupUI() {
  const scopeVal = $('exam-scope-select').value;
  $('exam-single-juz-wrap').hidden = scopeVal !== 'single_juz';
  document.querySelectorAll('#exam-level-row [data-exam-lvl]').forEach((b) => {
    b.classList.toggle('active', b.dataset.examLvl === examSelectedLevel);
  });
}

function openExamWithScope(scopeSpec) {
  navigateTo('exam');
  if (scopeSpec.startsWith('juz:')) {
    const jNum = scopeSpec.split(':')[1];
    $('exam-scope-select').value = 'single_juz';
    $('exam-single-juz-select').value = jNum;
  } else {
    $('exam-scope-select').value = scopeSpec;
  }
  syncExamSetupUI();
}

async function startExamFromSetup() {
  const btn = $('btn-start-exam');
  const scopeVal = $('exam-scope-select').value;
  const questionMode = $('exam-mode-select').value || 'mixed';
  const questionCount = Number($('exam-count-select').value || 10);

  let juzs = [30];
  let surahRange = null;
  let scopeTitle = "Juz 'Amma (Juz 30)";
  let scopeId = scopeVal;

  if (scopeVal === 'single_juz') {
    const jNum = Number($('exam-single-juz-select').value || 30);
    const jm = getJuzMeta(jNum);
    juzs = [jNum];
    scopeTitle = `Ujian Juz ${jNum} (${jm?.name || ''})`;
    scopeId = `juz:${jNum}`;
  } else if (scopeVal.startsWith('track:')) {
    const track = getTrackMeta(scopeVal.slice(6));
    if (track) {
      juzs = track.juzs;
      surahRange = track.surah_range || null;
      scopeTitle = `Ujian ${track.title}`;
    }
  }

  btn.disabled = true;
  btn.innerHTML = '<span>⏳</span><span>Menyiapkan Paket Soal Ujian...</span>';

  try {
    const { surahBuckets } = await loadScopeForExam({
      juzs,
      surahRange,
      maxJuzSample: Math.min(juzs.length, Math.max(6, Math.ceil(questionCount * 0.8)))
    });

    const questions = buildQuestionsForExam({
      surahBuckets,
      questionCount,
      questionMode,
      levelKey: examSelectedLevel
    });

    if (questions.length === 0) {
      showToast('Tidak dapat menyusun soal pada cakupan ini.');
      return;
    }

    const modeLabels = {
      mixed: 'Campuran (Susun + Sambung MHQ)',
      continue: 'Sambung Ayat MHQ',
      arrange: 'Susun Potongan Ayat'
    };

    startPuzzleSession({
      mode: 'exam',
      surah: null,
      scopeId,
      scopeTitle,
      examModeLabel: modeLabels[questionMode] || 'Tasmi\'',
      levelKey: examSelectedLevel,
      customQuestions: questions
    });
  } catch (err) {
    console.error(err);
    showToast('Gagal menyiapkan soal ujian. Periksa server lokal.');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>🎓</span><span>Mulai Ujian Tasmi\' Sekarang!</span>';
  }
}

/* =========================================================
   SCREEN 3C: MURAJA'AH PINTAR
   ========================================================= */
function renderMurajaahScreen() {
  const queue = appState.murajaahQueue || [];
  $('murajaah-count-title').textContent = `${queue.length} Ayat dalam Antrean Muraja'ah`;
  $('btn-start-murajaah').disabled = queue.length === 0;
  $('btn-clear-murajaah').disabled = queue.length === 0;

  const listEl = $('murajaah-list');
  if (queue.length === 0) {
    listEl.innerHTML = `
      <div class="lb-empty" style="grid-column:1/-1;">
        <div style="font-size:2.4rem;margin-bottom:6px;">✨</div>
        <strong>MasyaAllah! Belum ada ayat lemah di Antrean Muraja'ah.</strong><br>
        Saat kamu berlatih atau mengikuti Ujian Tasmi', ayat yang sempat keliru otomatis masuk ke sini agar mudah diulang.
      </div>
    `;
    return;
  }

  listEl.innerHTML = queue
    .map(
      (item) => `
      <div class="murajaah-item">
        <div>
          <strong>QS. ${escapeHtml(item.surahName)} : Ayat ${item.ayahNum}</strong>
          <small>Juz ${item.juz} • ${item.mistakes}x catatan • Terakhir: ${escapeHtml(item.lastGrade || 'Perlu Ulang')}</small>
        </div>
        <span class="grade-chip grade-naqish">🔁 Ulang</span>
      </div>
    `
    )
    .join('');
}

async function startMurajaahSession() {
  const queue = appState.murajaahQueue || [];
  if (queue.length === 0) return;

  const btn = $('btn-start-murajaah');
  btn.disabled = true;
  btn.textContent = '⏳ Memuat ayat muraja\'ah...';

  try {
    const batch = queue.slice(0, 8);
    const loaded = await loadVersesByRefs(batch);
    const questions = buildQuestionsForMurajaah(loaded, 'lumayan');
    if (questions.length === 0) {
      showToast('Gagal memuat ayat muraja\'ah.');
      return;
    }

    startPuzzleSession({
      mode: 'murajaah',
      surah: null,
      scopeTitle: `Muraja'ah Pintar (${questions.length} Ayat)`,
      levelKey: 'lumayan',
      customQuestions: questions
    });
  } catch (err) {
    console.error(err);
    showToast('Gagal memuat sesi muraja\'ah.');
  } finally {
    btn.disabled = false;
    btn.textContent = '🔁 Mulai Muraja\'ah';
  }
}

/* =========================================================
   MESIN SESI PERMAINAN PUZZLE & UJIAN (ARRANGE + MHQ CONTINUE)
   ========================================================= */
function startPuzzleSession({
  mode = 'practice',
  surah = null,
  scopeId = '',
  scopeTitle = '',
  examModeLabel = '',
  levelKey = 'mudah',
  customQuestions = null,
  keepMultiplayer = false
}) {
  if (!keepMultiplayer) {
    mpMatch = null;
  }

  const cfg = LEVEL_CONFIG[levelKey] || LEVEL_CONFIG.mudah;
  const questions = customQuestions
    ? customQuestions.map((q) =>
        q.type === 'continue'
          ? { ...q, options: [...q.options].sort(() => Math.random() - 0.5) }
          : { ...q, type: 'arrange', shuffledPieces: shufflePiecesNotSolved(q.correctPieces) }
      )
    : buildQuestionsForSurah(surah, levelKey);

  // Untuk ujian Tasmi', berikan kuota hint konservatif
  const hintsCount = mode === 'exam' ? Math.min(cfg.hintsPerSession, 2) : cfg.hintsPerSession;

  session = {
    mode, // 'practice' | 'exam' | 'murajaah'
    surah,
    scopeId,
    scopeTitle: scopeTitle || (surah ? `QS. ${surah.nama_latin}` : 'SambungAyat'),
    examModeLabel,
    levelKey,
    cfg,
    questions,
    currentIndex: 0,
    score: 0,
    hintsRemaining: hintsCount,
    totalHintsUsed: 0,
    totalWrongAttempts: 0,
    totalTranslationPeeks: 0,
    totalChecks: 0,
    firstTryCorrectCount: 0,
    answeredCorrectCount: 0,
    speedRatios: [],
    startedAt: Date.now(),
    timedOut: false,
    reviewMistakes: [],
    masteredMurajaahRefs: [],
    // state soal aktif:
    slots: [],
    bank: [],
    hintLockedSlots: new Set(),
    wrongAttemptsOnQ: 0,
    hintsUsedOnQ: 0,
    audioPlaysOnQ: 0,
    secondsLeft: appState.settings.timerEnabled ? cfg.timerSeconds : null,
    translationRevealed: false,
    wrongHighlightSlots: new Set(),
    eliminatedMhqOptions: new Set(),
    mhqAnswered: false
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

  session.wrongAttemptsOnQ = 0;
  session.hintsUsedOnQ = 0;
  session.audioPlaysOnQ = 0;
  session.secondsLeft = appState.settings.timerEnabled ? cfg.timerSeconds : null;
  session.translationRevealed = false;
  session.wrongHighlightSlots = new Set();
  session.eliminatedMhqOptions = new Set();
  session.mhqAnswered = false;

  if (q.type === 'continue') {
    session.slots = [];
    session.bank = [];
  } else {
    session.slots = new Array(q.correctPieces.length).fill(null);
    session.bank = [...q.shuffledPieces];
    session.hintLockedSlots = new Set();
  }

  // HUD Header
  $('hud-surah-name').textContent = `QS. ${q.surahName}`;
  $('hud-level-badge').textContent = session.mode === 'exam'
    ? `🎓 Tasmi' • ${cfg.name}`
    : session.mode === 'murajaah'
      ? `🔁 Muraja'ah`
      : `${cfg.emoji} ${cfg.name}`;
  $('hud-juz-badge').textContent = `Juz ${q.juz || 30}`;
  $('hud-question-num').textContent = `Soal ${session.currentIndex + 1}/${session.questions.length}`;
  $('hud-ayah-label').textContent = q.ayahLabel;
  $('hud-score').textContent = String(session.score);

  const pct = Math.round((session.currentIndex / session.questions.length) * 100);
  $('puzzle-progress-fill').style.width = `${pct}%`;

  const fb = $('puzzle-feedback');
  fb.hidden = true;
  fb.textContent = '';

  // Tampilkan papan Arrange atau papan MHQ Continue
  const isContinue = q.type === 'continue';
  $('arrange-board-wrap').hidden = isContinue;
  $('continue-board-wrap').hidden = !isContinue;

  updateToolsUI();
  if (isContinue) {
    renderMhqContinueBoard(q);
  } else {
    renderPuzzleBoard();
  }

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
  const isExam = session.mode === 'exam';

  $('hint-remaining').textContent = String(session.hintsRemaining);
  $('btn-use-hint').disabled = session.hintsRemaining <= 0;

  // Audio Murottal: pada soal Sambung Ayat MHQ, audio selalu boleh memutar ayat pancingan
  const audioBtn = $('btn-play-audio');
  if (q.type === 'continue') {
    audioBtn.disabled = false;
    $('audio-btn-label').textContent = 'Dengar Ayat Pancingan';
  } else if (cfg.audioLimitPerQuestion === 0) {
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

  if (cfg.maxWrongPerQuestion !== Infinity) {
    const rem = Math.max(0, cfg.maxWrongPerQuestion - session.wrongAttemptsOnQ);
    $('hud-attempts-info').textContent = `❤️ Kesempatan salah: ${rem}/${cfg.maxWrongPerQuestion}`;
  } else {
    $('hud-attempts-info').textContent = '💚 Bebas mencoba sampai benar';
  }

  // Terjemahan (disembunyikan pada Ujian Tasmi' & soal MHQ agar menguji hafalan murni)
  const transBox = $('puzzle-translation-box');
  const toggleBtn = $('btn-toggle-trans');
  $('puzzle-translation-text').textContent = q.fullTranslation;

  if (isExam || q.type === 'continue' || cfg.translationMode === 'hidden') {
    toggleBtn.style.display = 'none';
    transBox.style.display = 'none';
  } else if (cfg.translationMode === 'always') {
    toggleBtn.style.display = 'none';
    transBox.style.display = appState.settings.showTranslationEasy ? 'block' : 'none';
  } else {
    toggleBtn.style.display = 'inline-flex';
    transBox.style.display = session.translationRevealed ? 'block' : 'none';
  }
}

/* --- MODE B: RENDER & VALIDASI MHQ SAMBUNG AYAT BERIKUTNYA --- */
function renderMhqContinueBoard(q) {
  $('mhq-prompt-meta').textContent = `QS. ${q.surahName} : Ayat ${q.promptVerse.nomor_ayat} ➔ ?`;
  $('mhq-prompt-arabic').textContent = q.promptVerse.teks_arab;

  const letters = ['A', 'B', 'C', 'D'];
  const grid = $('mhq-options-grid');
  grid.innerHTML = q.options
    .map((opt, idx) => {
      const elim = session.eliminatedMhqOptions.has(opt.id) ? 'hint-eliminated' : '';
      return `
        <button type="button" class="mhq-option-btn ${elim}" data-mhq-opt-id="${escapeHtml(opt.id)}" ${elim ? 'disabled' : ''}>
          <span class="mhq-opt-letter">${letters[idx] || idx + 1}</span>
          <span class="mhq-opt-arabic arabic-text" dir="rtl" lang="ar">${escapeHtml(opt.text)}</span>
        </button>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-mhq-opt-id]').forEach((btn) => {
    btn.addEventListener('click', () => handleMhqOptionPick(btn, q));
  });
}

function handleMhqOptionPick(btnEl, q) {
  if (!session || session.mhqAnswered) return;
  const optId = btnEl.dataset.mhqOptId;
  const opt = q.options.find((o) => o.id === optId);
  if (!opt) return;

  session.totalChecks++;

  if (opt.isCorrect) {
    session.mhqAnswered = true;
    btnEl.classList.add('correct-pick');
    stopTimer();

    if (session.cfg.timerSeconds && session.secondsLeft !== null) {
      session.speedRatios.push(session.secondsLeft / session.cfg.timerSeconds);
    }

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

  // Pilihan salah
  session.wrongAttemptsOnQ++;
  session.totalWrongAttempts++;
  btnEl.classList.add('wrong-pick');
  btnEl.disabled = true;
  audioManager.playWrong();

  if (!session.reviewMistakes.includes(q)) {
    session.reviewMistakes.push(q);
  }

  if (session.wrongAttemptsOnQ >= session.cfg.maxWrongPerQuestion) {
    session.mhqAnswered = true;
    stopTimer();
    showCorrectModal(q, 0, true);
    return;
  }

  const fb = $('puzzle-feedback');
  fb.className = 'feedback-banner warn';
  fb.textContent = 'Belum tepat — perhatikan ujung ayat pancingan & maknanya, lalu pilih kelanjutan yang benar! 💪';
  fb.hidden = false;
  updateToolsUI();
}

/* --- MODE A: RENDER PUZZLE SUSUN POTONGAN AYAT RTL --- */
function renderPuzzleBoard() {
  const slotsEl = $('answer-slots');
  const bankEl = $('pieces-bank');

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

  if (session.bank.length === 0) {
    bankEl.innerHTML = `<div class="slot-placeholder" style="width:100%;text-align:center;padding:18px;">✨ Semua potongan sudah ditaruh di Area Jawaban! Tekan <strong>Periksa Jawaban</strong>.</div>`;
  } else {
    bankEl.innerHTML = session.bank
      .map(
        (piece) => `
        <div class="piece-card piece-tone-${piece.tone}"
             data-piece-id="${piece.id}"
             data-origin="bank"
             role="button"
             tabindex="0"
             aria-label="Potongan ayat: ${escapeHtml(piece.text)}">
          ${escapeHtml(piece.text)}
        </div>
      `
      )
      .join('');
  }

  document.querySelectorAll('#screen-puzzle .piece-card').forEach((cardEl) => {
    cardEl.addEventListener('pointerdown', onPiecePointerDown);
    cardEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handlePieceTap(cardEl);
      }
    });
  });

  const allFilled = session.slots.every((s) => s !== null);
  $('btn-check-answer').disabled = !allFilled;
}

/* =========================================================
   POINTER DRAG-AND-DROP + TAP-TO-PLACE RTL
   ========================================================= */
function findPieceById(pieceId) {
  const fromBank = session.bank.find((p) => p.id === pieceId);
  if (fromBank) return fromBank;
  return session.slots.find((p) => p && p.id === pieceId) || null;
}

function handlePieceTap(cardEl) {
  if (!session) return;
  if (cardEl.dataset.locked === '1') {
    showToast('Potongan petunjuk ini sudah terkunci di posisi benar! 💡');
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
  const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);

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
    if (existingInTarget) session.bank.push(existingInTarget);
    session.slots[toSlotIdx] = piece;
  } else if (origin === 'slot') {
    session.slots[toSlotIdx] = piece;
    session.slots[fromSlotIdx] = existingInTarget || null;
  }

  audioManager.playPop();
  renderPuzzleBoard();
}

/* =========================================================
   PETUNJUK (HINT), RESET & PERIKSA JAWABAN
   ========================================================= */
function useHint() {
  if (!session || session.hintsRemaining <= 0) return;
  const q = session.questions[session.currentIndex];

  // Hint untuk soal MHQ Sambung Ayat: eliminasi 2 opsi pengecoh (50:50)
  if (q.type === 'continue') {
    const wrongOpts = q.options.filter((o) => !o.isCorrect && !session.eliminatedMhqOptions.has(o.id));
    if (wrongOpts.length === 0) return;
    wrongOpts.slice(0, 2).forEach((o) => session.eliminatedMhqOptions.add(o.id));
    session.hintsRemaining--;
    session.hintsUsedOnQ++;
    session.totalHintsUsed++;
    audioManager.playHint();
    showToast('💡 2 opsi pengecoh dihilangkan!');
    updateToolsUI();
    renderMhqContinueBoard(q);
    return;
  }

  // Hint untuk soal Susun Potongan Ayat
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

  const displaced = session.slots[targetSlot];
  if (displaced) session.bank.push(displaced);

  session.slots[targetSlot] = foundPiece;
  session.hintLockedSlots.add(targetSlot);
  session.wrongHighlightSlots.delete(targetSlot);
  session.hintsRemaining--;
  session.hintsUsedOnQ++;
  session.totalHintsUsed++;

  audioManager.playHint();
  showToast(`💡 Potongan ke-${targetSlot + 1} sudah ditempatkan!`);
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
    if (cfg.timerSeconds && session.secondsLeft !== null) {
      session.speedRatios.push(session.secondsLeft / cfg.timerSeconds);
    }

    const gained = calculateQuestionScore(session.levelKey, {
      wrongAttempts: session.wrongAttemptsOnQ,
      hintsUsed: session.hintsUsedOnQ,
      secondsLeft: session.secondsLeft || 0
    });

    session.score += gained;
    session.answeredCorrectCount++;
    if (session.wrongAttemptsOnQ === 0 && session.hintsUsedOnQ === 0) {
      session.firstTryCorrectCount++;
      if (session.mode === 'murajaah') {
        session.masteredMurajaahRefs.push({ surahNum: q.surahNumber, ayahNum: q.ayahNumber });
      }
    }

    $('hud-score').textContent = String(session.score);
    syncMpProgressDuringPlay();
    audioManager.playCorrect();
    showCorrectModal(q, gained, false);
    return;
  }

  // Jawaban keliru
  session.wrongAttemptsOnQ++;
  session.totalWrongAttempts++;
  session.wrongHighlightSlots = new Set(wrongIndices);
  audioManager.playWrong();

  if (!session.reviewMistakes.includes(q)) {
    session.reviewMistakes.push(q);
  }

  if (session.wrongAttemptsOnQ >= cfg.maxWrongPerQuestion) {
    stopTimer();
    showCorrectModal(q, 0, true);
    return;
  }

  const fb = $('puzzle-feedback');
  fb.className = 'feedback-banner warn';
  fb.textContent = `Belum tepat di ${wrongIndices.length} potongan (warna oranye). Yuk geser atau tukar lagi! 💪`;
  fb.hidden = false;

  updateToolsUI();
  renderPuzzleBoard();
}

function showCorrectModal(q, gainedScore, outOfTries) {
  const modal = $('modal-correct');
  const isLast = session.currentIndex >= session.questions.length - 1;
  const isAdult = appState.player.ageProfile === 'adult';

  if (outOfTries) {
    $('correct-modal-emoji').textContent = '📖';
    $('correct-modal-title').textContent = 'Kesempatan Habis — Mari Pelajari Ayatnya';
    $('correct-score-gain').textContent = '+0 Poin • Masuk Catatan Muraja\'ah';
  } else {
    $('correct-modal-emoji').textContent = isAdult ? '✅' : '😄';
    const praises = isAdult
      ? ['Tepat — Barakallahu fiikum', 'Benar — MasyaAllah', 'Susunan Sempurna']
      : ['Benar! MasyaAllah! 🌟', 'Hebat Sekali! Barakallah! 🎉', 'Keren! Hafalanmu Mantap! ✨'];
    $('correct-modal-title').textContent = praises[session.currentIndex % praises.length];
    $('correct-score-gain').textContent = `+${gainedScore} Poin`;
  }

  $('correct-ayah-meta').textContent = `QS. ${q.surahName} (${q.surahNumber}) • Juz ${q.juz || 30} : ${q.ayahLabel}`;
  $('correct-ayah-arabic').textContent = q.fullArabic;
  $('correct-ayah-trans').textContent = q.fullTranslation;
  $('btn-correct-next').textContent = isLast ? 'Lihat Nilai & Predikat 🏆' : 'Soal Berikutnya ➡️';

  modal.hidden = false;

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
      showToast('⏱️ Waktu habis! Mari lihat nilai & predikat sesimu.');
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
  $('hud-timer').textContent = formatSeconds(session.secondsLeft);
  $('hud-timer-box').classList.toggle('danger', session.secondsLeft <= 10);
}

/* =========================================================
   SELESAI SESI & RAPOR PENILAIAN TAHFIDZ (MUMTAZ – NAQISH)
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

  const avgSpeedRatio = session.speedRatios.length > 0
    ? session.speedRatios.reduce((a, b) => a + b, 0) / session.speedRatios.length
    : 0;

  const evalRes = evaluateSessionGrade({
    totalQuestions: totalQ,
    answeredCorrectCount: session.answeredCorrectCount,
    totalWrongAttempts: session.totalWrongAttempts,
    totalHintsUsed: session.totalHintsUsed,
    totalTranslationPeeks: session.totalTranslationPeeks,
    avgTimeRemainingRatio: avgSpeedRatio,
    timerEnabled: appState.settings.timerEnabled,
    timedOut: session.timedOut
  });

  const { nilai, grade, stars, breakdown } = evalRes;

  // Cabang Multiplayer
  if (mpMatch) {
    handleMultiplayerSessionEnd({
      durationSec,
      accuracy,
      stars,
      nilai,
      gradeLabel: grade.label,
      totalQ
    });
    return;
  }

  // Simpan ayat yang keliru ke Antrean Muraja'ah Pintar
  if (session.reviewMistakes.length > 0) {
    addItemsToMurajaahQueue(
      appState,
      session.reviewMistakes.map((q) => ({
        surahNum: q.surahNumber,
        surahName: q.surahName,
        ayahNum: q.ayahNumber || q.verses?.[0]?.nomor_ayat || 1,
        juz: q.juz || 30,
        lastGrade: grade.label
      }))
    );
  }

  // Hapus dari antrean muraja'ah jika berhasil dijawab lancar saat sesi muraja'ah
  if (session.mode === 'murajaah' && session.masteredMurajaahRefs.length > 0) {
    removeMasteredFromMurajaah(appState, session.masteredMurajaahRefs);
  }

  let newlyUnlocked = [];
  let savedExamId = null;

  if (session.mode === 'exam') {
    const report = recordExamReport(appState, {
      scopeId: session.scopeId,
      scopeTitle: session.scopeTitle,
      modeLabel: session.examModeLabel,
      questionCount: totalQ,
      nilai,
      gradeKey: grade.key,
      gradeLabel: grade.label,
      stars,
      breakdown,
      score: session.score,
      durationSec
    });
    savedExamId = report.id;

    recordGameResult(appState, {
      surahNum: 0,
      surahName: session.scopeTitle,
      levelKey: 'exam',
      score: session.score,
      nilai,
      gradeKey: grade.key,
      gradeLabel: grade.label,
      stars,
      accuracy,
      updateSoloProgress: false
    });
  } else if (session.mode === 'practice' && session.surah) {
    const rec = recordGameResult(appState, {
      surahNum: session.surah.nomor_surah,
      surahName: session.surah.nama_latin,
      levelKey: session.levelKey,
      score: session.score,
      nilai,
      gradeKey: grade.key,
      gradeLabel: grade.label,
      stars,
      accuracy,
      updateSoloProgress: true
    });
    newlyUnlocked = rec.newlyUnlocked;
  }

  lastResultContext = {
    examId: savedExamId,
    scopeTitle: session.scopeTitle,
    mode: session.mode,
    levelName: session.cfg.name,
    nilai,
    grade,
    score: session.score,
    accuracy,
    durationSec,
    breakdown,
    tahsinStatus: null
  };

  updateTopbar();
  if (stars >= 1) audioManager.playFanfare();

  // Render Bintang & Predikat Tahfidz
  $('result-stars').querySelectorAll('.big-star').forEach((sp, i) => {
    sp.classList.toggle('star-dim', i >= stars);
  });

  const banner = $('result-grade-banner');
  banner.className = `result-grade-banner ${grade.cssClass}`;
  $('result-grade-arab').textContent = grade.arabLabel;
  $('result-grade-label').textContent = `${grade.emoji} ${grade.label}`;
  $('result-nilai-pill').textContent = `Nilai Ujian: ${nilai} / 100`;
  $('result-grade-desc').textContent = grade.shortDesc;

  const isKids = appState.player.ageProfile === 'kids';
  $('result-title').textContent = isKids ? grade.kidsTitle : grade.adultTitle;
  $('result-sub').textContent = session.mode === 'exam'
    ? `${session.scopeTitle} • ${session.examModeLabel} (${totalQ} Soal)`
    : `${session.scopeTitle} • Level ${session.cfg.name}`;

  // Rincian 3 Aspek
  $('bd-ketelitian-val').textContent = `${breakdown.ketelitian}%`;
  $('bd-ketelitian-bar').style.width = `${breakdown.ketelitian}%`;
  $('bd-kemandirian-val').textContent = `${breakdown.kemandirian}%`;
  $('bd-kemandirian-bar').style.width = `${breakdown.kemandirian}%`;
  $('bd-kelancaran-val').textContent = `${breakdown.kelancaran}%`;
  $('bd-kelancaran-bar').style.width = `${breakdown.kelancaran}%`;

  $('result-score').textContent = String(session.score);
  $('res-accuracy').textContent = `${accuracy}%`;
  $('res-duration').textContent = formatSeconds(durationSec);
  $('res-hints').textContent = String(session.totalHintsUsed);

  // Reset Tahsin pills
  document.querySelectorAll('#result-tahsin-pills .pill-toggle').forEach((b) => b.classList.remove('active'));

  // Notice level terbuka
  const unlockBox = $('result-unlock-notice');
  if (newlyUnlocked.length > 0) {
    unlockBox.hidden = false;
    unlockBox.textContent = `🔓 Selamat! Level ${newlyUnlocked.join(' & ')} pada QS. ${session.surah.nama_latin} kini terbuka!`;
  } else {
    unlockBox.hidden = true;
  }

  // Review ayat yang keliru
  const reviewBox = $('result-review-box');
  const reviewList = $('result-review-list');
  if (session.reviewMistakes.length > 0) {
    reviewBox.hidden = false;
    reviewList.innerHTML = session.reviewMistakes
      .map(
        (q) => `
        <div class="review-item">
          <div class="review-item-meta">QS. ${escapeHtml(q.surahName)} (Juz ${q.juz || 30}) • ${escapeHtml(q.ayahLabel)}</div>
          <div class="review-item-ar arabic-text" dir="rtl" lang="ar">${escapeHtml(q.fullArabic)}</div>
          <div class="review-item-tr">${escapeHtml(q.fullTranslation)}</div>
        </div>
      `
      )
      .join('');
  } else {
    reviewBox.hidden = true;
  }

  // Tombol Aksi Berikutnya
  const nextBtn = $('btn-result-next');
  const nextTxt = $('btn-result-next-text');
  if (session.mode === 'exam') {
    nextBtn.style.display = 'inline-flex';
    nextTxt.textContent = 'Ujian Target Lain';
    nextBtn.dataset.action = 'goto-exam';
  } else if (session.mode === 'murajaah') {
    nextBtn.style.display = 'inline-flex';
    nextTxt.textContent = 'Lihat Antrean Muraja\'ah';
    nextBtn.dataset.action = 'goto-murajaah';
  } else {
    const idx = LEVEL_ORDER.indexOf(session.levelKey);
    const nextLvl = idx >= 0 && idx < LEVEL_ORDER.length - 1 ? LEVEL_ORDER[idx + 1] : null;
    if (nextLvl && session.surah && isLevelUnlocked(appState, session.surah.nomor_surah, nextLvl)) {
      nextBtn.style.display = 'inline-flex';
      nextTxt.textContent = `Lanjut ${LEVEL_CONFIG[nextLvl].name}`;
      nextBtn.dataset.action = `next-level:${nextLvl}`;
    } else {
      nextBtn.style.display = 'none';
    }
  }

  navigateTo('result');
}

/* =========================================================
   MULTIPLAYER 30 JUZ (LOKAL 2-4 PEMAIN & ONLINE P2P)
   ========================================================= */
function populateMpSurahSelects() {
  if (!quranIndex) return;
  const optionsHtml = [
    '<optgroup label="🎯 Paket Lomba & Juz Populer">',
    '<option value="track:dasar_pendek">🌱 Surah Pendek (An-Nas – At-Tin)</option>',
    '<option value="juz:30">🌟 Acak Juz 30 (Juz \'Amma)</option>',
    '<option value="juz:29">📘 Acak Juz 29 (Juz Tabarak)</option>',
    '<option value="track:paket_5_akhir">🏅 Paket 5 Juz (Juz 26–30)</option>',
    '<option value="track:paket_5_awal">🏅 Paket 5 Juz (Juz 1–5)</option>',
    '<option value="track:paket_10_awal">🎖️ Paket 10 Juz (Juz 1–10)</option>',
    '<option value="track:hafizh_30">👑 Acak 30 Juz Penuh (Hafizh)</option>',
    '</optgroup>',
    '<optgroup label="📖 Pilih 1 Surah Spesifik (1–114)">',
    ...[...quranIndex.surahs]
      .sort((a, b) => a.urutan_belajar - b.urutan_belajar)
      .map((s) => `<option value="surah:${s.nomor_surah}">${s.nomor_surah}. ${escapeHtml(s.nama_latin)} (Juz ${s.primary_juz} • ${s.jumlah_ayat} ayat)</option>`),
    '</optgroup>'
  ].join('');

  $('mp-local-surah').innerHTML = optionsHtml;
  $('mp-online-surah').innerHTML = optionsHtml;
}

async function buildMultiplayerPacket(scopeKey, levelKey) {
  if (scopeKey.startsWith('surah:')) {
    const num = Number(scopeKey.slice(6));
    const surahData = await loadSurahData(num);
    return {
      surah: surahData,
      scopeTitle: `QS. ${surahData.nama_latin}`,
      questions: buildQuestionsForSurah(surahData, levelKey)
    };
  }

  if (scopeKey.startsWith('juz:')) {
    const jNum = Number(scopeKey.slice(4));
    const jm = getJuzMeta(jNum);
    const { surahBuckets } = await loadScopeForExam({ juzs: [jNum], maxJuzSample: 1 });
    return {
      surah: null,
      scopeTitle: `Duel Juz ${jNum} (${jm?.name || ''})`,
      questions: buildQuestionsForExam({ surahBuckets, questionCount: 6, questionMode: 'arrange', levelKey })
    };
  }

  if (scopeKey.startsWith('track:')) {
    const track = getTrackMeta(scopeKey.slice(6));
    const { surahBuckets } = await loadScopeForExam({
      juzs: track?.juzs || [30],
      surahRange: track?.surah_range || null,
      maxJuzSample: 6
    });
    return {
      surah: null,
      scopeTitle: `Duel ${track?.title || '30 Juz'}`,
      questions: buildQuestionsForExam({ surahBuckets, questionCount: 6, questionMode: 'arrange', levelKey })
    };
  }

  const fallback = await loadSurahData(112);
  return {
    surah: fallback,
    scopeTitle: `QS. ${fallback.nama_latin}`,
    questions: buildQuestionsForSurah(fallback, levelKey)
  };
}

function setMpTab(tab) {
  const isLocal = tab === 'local';
  $('tab-mp-local').classList.toggle('active', isLocal);
  $('tab-mp-online').classList.toggle('active', !isLocal);
  $('panel-mp-local').hidden = !isLocal;
  $('panel-mp-online').hidden = isLocal;
}

function renderMpHub() {
  renderMpLocalPlayersForm();
  document.querySelectorAll('#mp-local-count-row .pill-toggle').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.pcount) === mpLocalCount);
  });
}

function renderMpLocalPlayersForm() {
  const wrap = $('mp-local-players-form');
  if (appState.player.name && mpLocalDraftPlayers[0].name === 'Pemain 1') {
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
      mpLocalDraftPlayers[Number(inp.dataset.mpNameIdx)].name = inp.value;
    });
  });
}

async function startLocalMpMatch() {
  const btn = $('btn-mp-local-start');
  const scopeKey = $('mp-local-surah').value;
  const levelKey = $('mp-local-level').value || 'mudah';
  const players = mpLocalDraftPlayers.slice(0, mpLocalCount).map((p, idx) => ({
    name: (p.name || '').trim() || `Pemain ${idx + 1}`,
    avatar: p.avatar || MP_AVATARS[idx]
  }));

  btn.disabled = true;
  btn.innerHTML = '<span>⏳</span><span>Menyiapkan Paket Soal...</span>';
  try {
    const { surah, scopeTitle, questions } = await buildMultiplayerPacket(scopeKey, levelKey);
    mpMatch = createLocalMatch({ players, scopeTitle, surah, levelKey, questions });
    audioManager.playPop();
    showMpTurnScreen();
  } catch (err) {
    console.error(err);
    showToast('Gagal menyiapkan soal duel.');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>🚀</span><span>Mulai Duel Sekarang!</span>';
  }
}

function showMpTurnScreen() {
  if (!mpMatch || mpMatch.type !== 'local') return;
  const curPlayer = mpMatch.players[mpMatch.currentTurnIndex];
  const cfg = LEVEL_CONFIG[mpMatch.levelKey];

  $('turn-badge').textContent = `Giliran ${mpMatch.currentTurnIndex + 1} dari ${mpMatch.players.length}`;
  $('turn-avatar').textContent = curPlayer.avatar;
  $('turn-player-name').textContent = curPlayer.name;
  $('turn-match-info').textContent = `${mpMatch.scopeTitle} • Level ${cfg.name} (${mpMatch.questions.length} Soal)`;

  $('turn-scoreboard').innerHTML = mpMatch.players
    .map((p, idx) => {
      const cls = idx === mpMatch.currentTurnIndex ? 'active-turn' : p.finished ? 'done' : '';
      const status = idx === mpMatch.currentTurnIndex ? '▶️ Giliran' : p.finished ? `✅ ${p.score} (${p.gradeLabel || ''})` : '⏳ Menunggu';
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

function handleMultiplayerSessionEnd({ durationSec, accuracy, stars, nilai, gradeLabel, totalQ }) {
  if (mpMatch.type === 'local') {
    const curPlayer = mpMatch.players[mpMatch.currentTurnIndex];
    curPlayer.score = session.score;
    curPlayer.nilai = nilai;
    curPlayer.gradeLabel = gradeLabel;
    curPlayer.stars = stars;
    curPlayer.accuracy = accuracy;
    curPlayer.durationSec = durationSec;
    curPlayer.currentQuestion = totalQ;
    curPlayer.finished = true;

    recordGameResult(appState, {
      surahNum: mpMatch.surah?.nomor_surah || 0,
      surahName: mpMatch.scopeTitle,
      levelKey: session.levelKey,
      score: session.score,
      nilai,
      gradeLabel,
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
      surahNum: mpMatch.surah?.nomor_surah || 0,
      surahName: mpMatch.scopeTitle,
      levelKey: session.levelKey,
      score: session.score,
      nilai,
      gradeLabel,
      stars,
      accuracy,
      updateSoloProgress: Boolean(mpMatch.surah)
    });
    updateTopbar();

    onlineRoom.sendMyProgress({
      score: session.score,
      nilai,
      gradeLabel,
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
  const cfg = LEVEL_CONFIG[mpMatch.levelKey] || LEVEL_CONFIG.mudah;
  const anyUnfinished = ranked.some((p) => !p.finished);

  $('podium-title').textContent = anyUnfinished
    ? '🏁 Kamu Selesai! Peringkat Sementara'
    : `🏆 Juara: ${ranked[0]?.name || 'Pemenang'}!`;
  $('podium-sub').textContent = `${mpMatch.scopeTitle} • Level ${cfg.name} • ${mpMatch.type === 'online' ? 'Duel Online' : 'Duel 1 Perangkat'}`;
  $('podium-live-wait').hidden = !anyUnfinished;

  const medals = ['🥇', '🥈', '🥉', '🎖️'];
  $('podium-list').innerHTML = ranked
    .map((p, idx) => {
      const winnerClass = idx < 3 ? `winner-${idx + 1}` : '';
      const statusText = p.finished
        ? `${p.gradeLabel ? `${p.gradeLabel} (${p.nilai}) • ` : ''}${'⭐'.repeat(p.stars || 0)} • ${formatSeconds(p.durationSec || 0)}`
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
    ? '🔄 Kembali ke Lobi Room'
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

  if (!snap.isHost) {
    const lvlLabel = LEVEL_CONFIG[snap.levelKey]?.name || snap.levelKey;
    $('lobby-match-preview').textContent = `Pilihan Host: ${snap.scopeTitle || snap.scopeKey} • Level ${lvlLabel}`;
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
    lobbyUpdate: (snap) => renderOnlineLobby(snap),
    matchStart: ({ scopeTitle, levelKey, questions, players }) => {
      mpMatch = {
        type: 'online',
        scopeTitle: scopeTitle || 'Duel Online 30 Juz',
        surah: null,
        levelKey,
        questions,
        players
      };
      audioManager.playPop();
      showToast('🚀 Pertandingan Online Dimulai!');
      startPuzzleSession({
        mode: 'practice',
        surah: null,
        scopeTitle: mpMatch.scopeTitle,
        levelKey,
        customQuestions: questions,
        keepMultiplayer: true
      });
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
   PROGRES 30 JUZ, RIWAYAT UJIAN, LEADERBOARD & PENGATURAN
   ========================================================= */
function setProgressTab(tab) {
  progressTab = tab;
  document.querySelectorAll('[data-prog-tab]').forEach((b) => {
    b.classList.toggle('active', b.dataset.progTab === tab);
  });
  $('progress-juz-grid').hidden = tab !== 'juzs';
  $('progress-exam-list').hidden = tab !== 'exams';
  $('progress-list').hidden = tab !== 'surahs';
  renderProgressScreen();
}

function renderProgressScreen() {
  if (!quranIndex) return;
  const stats = getSummaryStats(appState, quranIndex);
  const rank = computeTahfidzRank(stats);

  $('prog-rank-badge').textContent = rank.badge;
  $('prog-rank-tier').textContent = rank.tier;
  $('prog-percent').textContent = `${stats.percentSurahs}%`;
  $('prog-detail-text').textContent = `${stats.completedSurahs} dari 114 surah lulus • ${stats.completedJuzCount} dari 30 Juz tuntas${stats.avgNilai > 0 ? ` • Rata-rata ${stats.avgNilai} (${getGradeByScore(stats.avgNilai).label})` : ''}`;
  $('prog-stars-total').textContent = `${stats.totalStars} / ${stats.maxStars}`;
  $('prog-bar-fill').style.width = `${stats.percentSurahs}%`;

  if (progressTab === 'juzs') {
    const grid = $('progress-juz-grid');
    grid.innerHTML = stats.juzStats
      .slice()
      .reverse()
      .map((js) => {
        const jm = getJuzMeta(js.juz);
        const done = js.percent === 100;
        return `
          <button type="button" class="prog-juz-tile ${done ? 'done' : ''}" data-prog-juz="${js.juz}">
            <div style="display:flex;justify-content:space-between;font-weight:800;margin-bottom:4px;">
              <span>Juz ${js.juz}</span>
              <span>${done ? '✅' : `${js.percent}%`}</span>
            </div>
            <div style="font-size:0.8rem;color:var(--ink-muted);margin-bottom:6px;">${escapeHtml(jm?.name || '')} • ${js.doneSurahs}/${js.totalSurahs} Surah</div>
            <div class="track-mini-bar"><div style="width:${js.percent}%"></div></div>
          </button>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-prog-juz]').forEach((tile) => {
      tile.addEventListener('click', () => {
        audioManager.playPop();
        $('surah-search-input').value = '';
        surahFilterTrack = null;
        surahFilterJuz = tile.dataset.progJuz;
        $('surah-juz-filter').value = surahFilterJuz;
        browseTab = 'surahs';
        navigateTo('surahs');
        setBrowseTab('surahs');
      });
    });
  } else if (progressTab === 'exams') {
    const listEl = $('progress-exam-list');
    const history = appState.examHistory || [];
    if (history.length === 0) {
      listEl.innerHTML = `<div class="cartoon-card lb-empty">🎓 Belum ada riwayat Ujian Tasmi'. Yuk coba <strong>Ujian Tasmi'</strong> dari Menu Utama!</div>`;
    } else {
      const tahsinLabels = {
        lancar_tajwid: '✅ Lancar & Tajwid Baik',
        perlu_tahsin: '📝 Perlu Tahsin',
        perlu_ulang: '🔁 Perlu Muraja\'ah Lisan',
        belum_dinilai: ''
      };
      listEl.innerHTML = history
        .map((ex) => {
          const g = getGradeByScore(ex.nilai);
          const dateStr = new Date(ex.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
          const tLbl = tahsinLabels[ex.tahsinStatus] || '';
          return `
            <div class="exam-hist-card">
              <div>
                <strong>${escapeHtml(ex.scopeTitle)}</strong>
                <div style="font-size:0.82rem;color:var(--ink-muted);font-weight:700;">
                  ${escapeHtml(ex.modeLabel || 'Tasmi\'')} • ${ex.questionCount} Soal • ${dateStr}${tLbl ? ` • ${tLbl}` : ''}
                </div>
              </div>
              <span class="grade-chip ${g.cssClass}">${g.emoji} <strong>${g.label}</strong> (${ex.nilai}/100)</span>
            </div>
          `;
        })
        .join('');
    }
  } else {
    const listEl = $('progress-list');
    listEl.innerHTML = [...quranIndex.surahs]
      .sort((a, b) => a.urutan_belajar - b.urutan_belajar)
      .map((s) => {
        const m = getSurahLevelProgress(appState, s.nomor_surah, 'mudah').stars;
        const l = getSurahLevelProgress(appState, s.nomor_surah, 'lumayan').stars;
        const sb = getSurahLevelProgress(appState, s.nomor_surah, 'sulit_banget').stars;
        const bestN = getSurahBestNilai(appState, s.nomor_surah);
        const gChip = bestN > 0 ? `<span class="lvl-chip done">${getGradeByScore(bestN).label} (${bestN})</span>` : '';
        return `
          <div class="prog-surah-row" data-jump-surah="${s.nomor_surah}" role="button" tabindex="0">
            <div>
              <div class="prog-surah-title">${s.nomor_surah}. ${escapeHtml(s.nama_latin)} <small style="color:var(--ink-muted);">(Juz ${s.primary_juz})</small></div>
              <div class="prog-surah-levels">
                <span class="lvl-chip ${m > 0 ? 'done' : ''}">Mudah: ${m}⭐</span>
                <span class="lvl-chip ${l > 0 ? 'done' : ''}">Lumayan: ${l}⭐</span>
                <span class="lvl-chip ${sb > 0 ? 'done' : ''}">Sulit: ${sb}⭐</span>
                ${gChip}
              </div>
            </div>
            <div class="surah-arab-name" dir="rtl" lang="ar">${escapeHtml(s.nama_arab)}</div>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-jump-surah]').forEach((row) => {
      row.addEventListener('click', () => {
        selectedSurahMeta = getSurahMeta(Number(row.dataset.jumpSurah));
        selectedSurahSliceJuz = null;
        if (selectedSurahMeta) navigateTo('levels');
      });
    });
  }
}

function renderLeaderboard() {
  const wrap = $('leaderboard-list');
  const entries = appState.leaderboard.filter((e) => lbFilter === 'all' || e.level === lbFilter);

  if (entries.length === 0) {
    wrap.innerHTML = `
      <div class="lb-empty">
        <div style="font-size:2.4rem;margin-bottom:6px;">🏆</div>
        Belum ada rekor di kategori ini.<br>Yuk mainkan satu surah atau Ujian Tasmi' untuk masuk Papan Juara!
      </div>
    `;
    return;
  }

  const medals = ['🥇', '🥈', '🥉'];
  wrap.innerHTML = entries
    .slice(0, 25)
    .map((entry, idx) => {
      const rankClass = idx < 3 ? `rank-${idx + 1}` : '';
      const rankBadge = medals[idx] || `#${idx + 1}`;
      const lvlName = entry.level === 'exam' ? 'Ujian Tasmi\'' : (LEVEL_CONFIG[entry.level]?.name || entry.level);
      const gradeMeta = entry.gradeLabel ? ` • ${entry.gradeLabel} (${entry.nilai || 0})` : '';
      return `
        <div class="lb-row ${rankClass}">
          <div class="lb-rank">${rankBadge}</div>
          <div>
            <div class="lb-player">${escapeHtml(entry.avatar || '🧒')} ${escapeHtml(entry.name)}</div>
            <div class="lb-meta">${escapeHtml(entry.surahName)} • ${lvlName}${gradeMeta} • ${'⭐'.repeat(entry.stars || 0)}</div>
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
  document.querySelectorAll('#sfx-style-selector .pill-toggle').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.sfxStyle === appState.settings.sfxStyle);
  });
  document.querySelectorAll('#settings-theme-selector [data-theme-choice]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.themeChoice === appState.settings.theme);
  });
}

/* =========================================================
   EVENT BINDINGS
   ========================================================= */
function bindEvents() {
  // Topbar
  $('btn-brand-home').addEventListener('click', () => { audioManager.playPop(); navigateTo('home'); });
  $('btn-open-leaderboard').addEventListener('click', () => { audioManager.playPop(); navigateTo('leaderboard'); });
  $('btn-open-settings').addEventListener('click', () => { audioManager.playPop(); navigateTo('settings'); });

  // Pemilih Profil Usia di Menu Utama
  document.querySelectorAll('#home-age-pills [data-age]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const age = btn.dataset.age;
      const isDark = appState.settings.theme === 'adult-dark';
      applyAgeProfilePreset(appState, age, { darkMode: age === 'adult' && isDark });
      applyPreferences();
      renderHome();
      audioManager.playPop();
      const labels = { kids: 'Mode Anak (SD/MI)', teen: 'Mode Remaja (SMP/SMA)', adult: 'Mode Dewasa (Mushaf)' };
      showToast(`🎨 ${labels[age]} aktif!`);
    });
  });

  $('btn-toggle-dark').addEventListener('click', () => {
    const isDark = appState.settings.theme === 'adult-dark';
    if (isDark) {
      appState.settings.theme = appState.player.ageProfile === 'kids' ? 'kids' : appState.player.ageProfile === 'teen' ? 'teen' : 'adult';
    } else {
      appState.settings.theme = 'adult-dark';
    }
    saveState(appState);
    applyPreferences();
    audioManager.playPop();
    showToast(appState.settings.theme === 'adult-dark' ? '🌙 Mode Gelap aktif!' : '☀️ Mode Terang aktif!');
  });

  // Ubah Nama & Avatar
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

  $('btn-player-cancel').addEventListener('click', () => { $('modal-player').hidden = true; });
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
  $('btn-start-play').addEventListener('click', () => { audioManager.playPop(); navigateTo('surahs'); });
  $('btn-open-exam').addEventListener('click', () => { audioManager.playPop(); navigateTo('exam'); });
  $('btn-open-multiplayer').addEventListener('click', () => { audioManager.playPop(); navigateTo('mp-hub'); });
  $('btn-home-murajaah').addEventListener('click', () => { audioManager.playPop(); navigateTo('murajaah'); });
  $('btn-home-progress').addEventListener('click', () => { audioManager.playPop(); navigateTo('progress'); });
  $('btn-home-leaderboard').addEventListener('click', () => { audioManager.playPop(); navigateTo('leaderboard'); });
  $('btn-home-settings').addEventListener('click', () => { audioManager.playPop(); navigateTo('settings'); });
  $('btn-home-howto').addEventListener('click', () => { audioManager.playPop(); $('modal-howto').hidden = false; });
  $('btn-howto-close').addEventListener('click', () => {
    appState.settings.hasSeenHowto = true;
    saveState(appState);
    $('modal-howto').hidden = true;
    audioManager.playPop();
  });

  // Acak Cepat (adaptif sesuai profil usia)
  $('btn-quick-play').addEventListener('click', async () => {
    if (!quranIndex) return;
    audioManager.playPop();
    const age = appState.player.ageProfile || 'kids';
    let pool = quranIndex.surahs.filter((s) => s.nomor_surah >= 95); // anak: surah pendek
    let lvl = 'mudah';
    if (age === 'teen') {
      pool = quranIndex.surahs.filter((s) => s.primary_juz >= 28);
      lvl = 'lumayan';
    } else if (age === 'adult') {
      pool = quranIndex.surahs;
      lvl = 'lumayan';
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    selectedSurahMeta = chosen;
    selectedSurahSliceJuz = chosen.juz_list[Math.floor(Math.random() * chosen.juz_list.length)];
    showToast(`⚡ Memuat QS. ${chosen.nama_latin}...`, 1600);
    try {
      const surahData = await loadSurahData(chosen.nomor_surah, chosen.juz_list.length > 1 ? selectedSurahSliceJuz : null);
      startPuzzleSession({
        mode: 'practice',
        surah: surahData,
        scopeTitle: surahData.isJuzSlice ? `QS. ${surahData.nama_latin} (Juz ${surahData.juz})` : `QS. ${surahData.nama_latin}`,
        levelKey: lvl
      });
    } catch {
      showToast('Gagal memuat surah acak.');
    }
  });

  // Browse Tabs & Filters
  $('btn-surah-back').addEventListener('click', () => { audioManager.playPop(); navigateTo('home'); });
  document.querySelectorAll('[data-browse-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audioManager.playPop();
      setBrowseTab(btn.dataset.browseTab);
    });
  });

  $('btn-juz-desc').addEventListener('click', () => {
    juzSortAsc = false;
    $('btn-juz-desc').classList.add('active');
    $('btn-juz-asc').classList.remove('active');
    renderJuzGrid();
  });
  $('btn-juz-asc').addEventListener('click', () => {
    juzSortAsc = true;
    $('btn-juz-asc').classList.add('active');
    $('btn-juz-desc').classList.remove('active');
    renderJuzGrid();
  });

  $('surah-search-input').addEventListener('input', () => renderSurahGrid());
  $('surah-juz-filter').addEventListener('change', (e) => {
    surahFilterTrack = null;
    surahFilterJuz = e.target.value;
    renderSurahGrid();
  });
  $('btn-filter-reset').addEventListener('click', () => {
    surahFilterTrack = null;
    surahFilterJuz = 'all';
    $('surah-juz-filter').value = 'all';
    renderSurahGrid();
  });
  $('btn-filter-start-exam').addEventListener('click', () => {
    audioManager.playPop();
    if (surahFilterTrack) {
      openExamWithScope(`track:${surahFilterTrack.id}`);
    } else if (surahFilterJuz !== 'all') {
      openExamWithScope(`juz:${surahFilterJuz}`);
    }
  });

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

  // Level Screen
  $('btn-level-back').addEventListener('click', () => { audioManager.playPop(); navigateTo('surahs'); });

  // Exam Setup Screen
  $('btn-exam-back').addEventListener('click', () => { audioManager.playPop(); navigateTo('home'); });
  $('exam-scope-select').addEventListener('change', syncExamSetupUI);
  document.querySelectorAll('#exam-level-row [data-exam-lvl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      examSelectedLevel = btn.dataset.examLvl;
      syncExamSetupUI();
      audioManager.playPop();
    });
  });
  $('btn-start-exam').addEventListener('click', () => {
    audioManager.playPop();
    startExamFromSetup();
  });

  // Muraja'ah Screen
  $('btn-murajaah-back').addEventListener('click', () => { audioManager.playPop(); navigateTo('home'); });
  $('btn-start-murajaah').addEventListener('click', () => { audioManager.playPop(); startMurajaahSession(); });
  $('btn-clear-murajaah').addEventListener('click', () => {
    if (confirm('Kosongkan seluruh Antrean Muraja\'ah?')) {
      clearMurajaahQueue(appState);
      renderMurajaahScreen();
      showToast('Antrean Muraja\'ah dikosongkan.');
    }
  });

  // Puzzle Screen
  $('btn-puzzle-exit').addEventListener('click', () => {
    if (confirm('Keluar dari sesi permainan ini? Skor sesi saat ini belum tersimpan.')) {
      if (mpMatch) {
        if (mpMatch.type === 'online') onlineRoom.resetToLobby();
        mpMatch = null;
        navigateTo('mp-hub');
      } else if (session?.mode === 'exam') {
        navigateTo('exam');
      } else if (session?.mode === 'murajaah') {
        navigateTo('murajaah');
      } else {
        navigateTo(selectedSurahMeta ? 'levels' : 'home');
      }
    }
  });

  $('btn-play-audio').addEventListener('click', () => {
    if (!session) return;
    const q = session.questions[session.currentIndex];
    const cfg = session.cfg;
    if (q.type !== 'continue' && cfg.audioLimitPerQuestion !== Infinity && session.audioPlaysOnQ >= cfg.audioLimitPerQuestion) {
      showToast('Batas pemutaran audio pada soal ini sudah habis.');
      return;
    }
    if (audioManager.isPlaying) {
      audioManager.stopMurottal();
      return;
    }
    session.audioPlaysOnQ++;
    updateToolsUI();
    const targetVerses = q.type === 'continue' ? [q.promptVerse] : q.verses;
    audioManager.playVerses(targetVerses, (playing, hasError) => {
      $('audio-btn-icon').textContent = playing ? '⏸️' : '🔊';
      if (hasError) showToast('Audio murottal membutuhkan koneksi internet stabil 🌐');
    });
  });

  $('btn-use-hint').addEventListener('click', useHint);
  $('btn-toggle-trans').addEventListener('click', () => {
    if (!session) return;
    if (!session.translationRevealed) session.totalTranslationPeeks++;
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
    audioManager.playVerses(q.verses, (_p, hasError) => {
      if (hasError) showToast('Gagal memuat audio murottal.');
    });
  });
  $('btn-correct-next').addEventListener('click', () => { audioManager.playPop(); advanceQuestion(); });

  // Result Screen
  document.querySelectorAll('#result-tahsin-pills [data-tahsin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#result-tahsin-pills .pill-toggle').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const status = btn.dataset.tahsin;
      if (lastResultContext) {
        lastResultContext.tahsinStatus = status;
        if (lastResultContext.examId) {
          updateExamTahsinStatus(appState, lastResultContext.examId, status);
        }
      }
      audioManager.playPop();
      showToast('Catatan tahsin tersimpan di rapor! 📝');
    });
  });

  $('btn-result-copy-report').addEventListener('click', () => {
    if (!lastResultContext) return;
    const r = lastResultContext;
    const tahsinMap = {
      lancar_tajwid: 'Lancar & Tajwid Baik',
      perlu_tahsin: 'Lancar, Perlu Perbaikan Tahsin',
      perlu_ulang: 'Perlu Muraja\'ah Lisan'
    };
    const text = [
      `🌙 RAPOR TAHFIDZ — SambungAyat 30 Juz`,
      `Nama: ${appState.player.name}`,
      `Materi: ${r.scopeTitle}`,
      `Nilai: ${r.nilai}/100 — Predikat: ${r.grade.label} (${r.grade.arabLabel})`,
      `Rincian: Ketelitian ${r.breakdown.ketelitian}% | Kemandirian ${r.breakdown.kemandirian}% | Kelancaran ${r.breakdown.kelancaran}%`,
      `Skor Poin: ${r.score} | Waktu: ${formatSeconds(r.durationSec)}`,
      r.tahsinStatus ? `Catatan Tahsin: ${tahsinMap[r.tahsinStatus]}` : null
    ]
      .filter(Boolean)
      .join('\n');

    navigator.clipboard?.writeText(text)
      .then(() => showToast('📋 Rapor Tahfidz disalin! Siap dikirim ke guru/grup WA.'))
      .catch(() => showToast(`Nilai ${r.nilai}/100 (${r.grade.label})`));
  });

  $('btn-result-next').addEventListener('click', () => {
    audioManager.playPop();
    const act = $('btn-result-next').dataset.action || '';
    if (act === 'goto-exam') {
      navigateTo('exam');
    } else if (act === 'goto-murajaah') {
      navigateTo('murajaah');
    } else if (act.startsWith('next-level:') && session?.surah) {
      startPuzzleSession({
        mode: 'practice',
        surah: session.surah,
        scopeTitle: session.scopeTitle,
        levelKey: act.split(':')[1]
      });
    }
  });

  $('btn-result-replay').addEventListener('click', () => {
    audioManager.playPop();
    if (!session) return;
    if (session.mode === 'exam') {
      startExamFromSetup();
    } else if (session.mode === 'murajaah') {
      if ((appState.murajaahQueue || []).length > 0) {
        startMurajaahSession();
      } else {
        navigateTo('murajaah');
      }
    } else if (session.surah) {
      startPuzzleSession({
        mode: 'practice',
        surah: session.surah,
        scopeTitle: session.scopeTitle,
        levelKey: session.levelKey
      });
    }
  });

  $('btn-result-leaderboard').addEventListener('click', () => { audioManager.playPop(); navigateTo('leaderboard'); });
  $('btn-result-surahs').addEventListener('click', () => { audioManager.playPop(); navigateTo('surahs'); });

  // Progress Screen
  $('btn-progress-back').addEventListener('click', () => { audioManager.playPop(); navigateTo('home'); });
  document.querySelectorAll('[data-prog-tab]').forEach((btn) => {
    btn.addEventListener('click', () => { audioManager.playPop(); setProgressTab(btn.dataset.progTab); });
  });

  // Leaderboard Screen
  $('btn-lb-back').addEventListener('click', () => {
    audioManager.playPop();
    navigateTo(previousScreen === 'result' ? 'home' : previousScreen || 'home');
  });
  document.querySelectorAll('[data-lb-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-lb-filter]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      lbFilter = btn.dataset.lbFilter;
      renderLeaderboard();
    });
  });
  $('btn-copy-score').addEventListener('click', () => {
    const top = appState.leaderboard[0];
    if (!top) return showToast('Belum ada rekor untuk disalin.');
    const text = `🌙 Rekor SambungAyat 30 Juz — ${top.name}: ${top.score} Poin (${top.gradeLabel || ''} ${top.nilai || ''}) di ${top.surahName}!`;
    navigator.clipboard?.writeText(text)
      .then(() => showToast('📋 Rekor disalin ke clipboard!'))
      .catch(() => showToast(text));
  });
  $('btn-clear-lb').addEventListener('click', () => {
    if (confirm('Hapus semua skor di Papan Juara perangkat ini?')) {
      clearLeaderboard(appState);
      renderLeaderboard();
      showToast('Papan Juara telah dibersihkan.');
    }
  });

  // Multiplayer Hub
  $('btn-mp-back').addEventListener('click', () => { audioManager.playPop(); navigateTo('home'); });
  $('tab-mp-local').addEventListener('click', () => { audioManager.playPop(); setMpTab('local'); });
  $('tab-mp-online').addEventListener('click', () => { audioManager.playPop(); setMpTab('online'); });
  document.querySelectorAll('#mp-local-count-row .pill-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      mpLocalCount = Number(btn.dataset.pcount);
      audioManager.playPop();
      renderMpHub();
    });
  });
  $('btn-mp-local-start').addEventListener('click', startLocalMpMatch);

  $('btn-turn-ready').addEventListener('click', () => {
    if (!mpMatch || mpMatch.type !== 'local') return;
    audioManager.playPop();
    startPuzzleSession({
      mode: 'practice',
      surah: mpMatch.surah,
      scopeTitle: mpMatch.scopeTitle,
      levelKey: mpMatch.levelKey,
      customQuestions: mpMatch.questions,
      keepMultiplayer: true
    });
  });

  // Online Room
  $('btn-mp-create-room').addEventListener('click', () => {
    const sel = $('mp-online-surah');
    const scopeKey = sel.value;
    const scopeTitle = sel.options[sel.selectedIndex]?.text || scopeKey;
    const levelKey = $('mp-online-level').value || 'mudah';
    try {
      onlineRoom.createRoom({
        playerName: appState.player.name,
        playerAvatar: appState.player.avatar,
        scopeKey,
        scopeTitle,
        levelKey
      });
      audioManager.playPop();
    } catch (err) {
      showToast(err.message, 4000);
    }
  });

  $('btn-mp-join-room').addEventListener('click', () => {
    const code = $('input-mp-room-code').value;
    try {
      onlineRoom.joinRoom({
        roomCode: code,
        playerName: appState.player.name,
        playerAvatar: appState.player.avatar
      });
      audioManager.playPop();
    } catch (err) {
      showToast(err.message, 4000);
    }
  });

  const syncHostConfig = () => {
    const sel = $('mp-online-surah');
    onlineRoom.updateMatchConfig(sel.value, sel.options[sel.selectedIndex]?.text || sel.value, $('mp-online-level').value);
  };
  $('mp-online-surah').addEventListener('change', syncHostConfig);
  $('mp-online-level').addEventListener('change', syncHostConfig);

  $('btn-lobby-copy-code').addEventListener('click', () => {
    navigator.clipboard?.writeText(onlineRoom.roomCode)
      .then(() => showToast(`📋 Kode ${onlineRoom.roomCode} disalin!`))
      .catch(() => showToast(`Kode Room: ${onlineRoom.roomCode}`));
  });
  $('btn-lobby-copy-link').addEventListener('click', () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${onlineRoom.roomCode}`;
    navigator.clipboard?.writeText(url)
      .then(() => showToast('🔗 Link undangan disalin!'))
      .catch(() => showToast(url));
  });

  $('btn-lobby-start').addEventListener('click', async () => {
    if (!onlineRoom.isHost) return;
    const sel = $('mp-online-surah');
    const scopeKey = sel.value;
    const levelKey = $('mp-online-level').value || 'mudah';
    const btn = $('btn-lobby-start');
    btn.disabled = true;
    btn.textContent = '⏳ Menyiapkan soal...';
    try {
      const { scopeTitle, questions } = await buildMultiplayerPacket(scopeKey, levelKey);
      onlineRoom.startOnlineMatch({ scopeKey, scopeTitle, levelKey, questions });
    } catch {
      showToast('Gagal menyiapkan soal online.');
    } finally {
      btn.disabled = false;
      btn.textContent = '🚀 Mulai Pertandingan!';
    }
  });

  $('btn-lobby-leave').addEventListener('click', () => {
    onlineRoom.destroy();
    mpMatch = null;
    $('mp-online-entry').hidden = false;
    $('mp-online-lobby').hidden = true;
    audioManager.playPop();
    showToast('Keluar dari Room Online.');
  });

  $('btn-podium-rematch').addEventListener('click', () => {
    audioManager.playPop();
    if (mpMatch?.type === 'online') {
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
  $('btn-podium-lb').addEventListener('click', () => { audioManager.playPop(); mpMatch = null; navigateTo('leaderboard'); });
  $('btn-podium-home').addEventListener('click', () => {
    audioManager.playPop();
    if (mpMatch?.type === 'online') onlineRoom.destroy();
    mpMatch = null;
    navigateTo('home');
  });

  // Settings Screen
  $('btn-settings-back').addEventListener('click', () => {
    audioManager.playPop();
    navigateTo(previousScreen && previousScreen !== 'settings' ? previousScreen : 'home');
  });

  document.querySelectorAll('#settings-theme-selector [data-theme-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const choice = btn.dataset.themeChoice;
      if (choice === 'kids') applyAgeProfilePreset(appState, 'kids');
      else if (choice === 'teen') applyAgeProfilePreset(appState, 'teen');
      else if (choice === 'adult') applyAgeProfilePreset(appState, 'adult', { darkMode: false });
      else if (choice === 'adult-dark') applyAgeProfilePreset(appState, 'adult', { darkMode: true });
      applyPreferences();
      syncSettingsUI();
      audioManager.playPop();
    });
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
  document.querySelectorAll('#sfx-style-selector .pill-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.settings.sfxStyle = btn.dataset.sfxStyle;
      applyPreferences();
      saveState(appState);
      syncSettingsUI();
      audioManager.playPop();
    });
  });
  $('set-timer').addEventListener('change', (e) => {
    appState.settings.timerEnabled = e.target.checked;
    saveState(appState);
    showToast(e.target.checked ? '⏱️ Timer diaktifkan!' : '🌿 Mode santai: Timer dimatikan.');
  });
  $('set-translation').addEventListener('change', (e) => {
    appState.settings.showTranslationEasy = e.target.checked;
    saveState(appState);
  });
  $('set-unlock-all').addEventListener('change', (e) => {
    appState.settings.unlockAllLevels = e.target.checked;
    saveState(appState);
    showToast(e.target.checked ? '🔓 Semua level terbuka!' : 'Mode bertahap aktif kembali.');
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
    if (confirm('Yakin ingin menghapus SEMUA bintang, rapor ujian, muraja\'ah & progres 30 Juz di perangkat ini?')) {
      if (confirm('Konfirmasi terakhir: Progres tidak dapat dikembalikan. Lanjutkan reset?')) {
        resetProgressOnly(appState);
        updateTopbar();
        showToast('Semua progres lokal telah direset.');
      }
    }
  });

  // Pintasan keyboard global & Enter di input modal
  $('input-player-name').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      $('btn-player-save').click();
    }
  });
  $('input-mp-room-code').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      $('btn-mp-join-room').click();
    }
  });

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
  initVisitorCounter(); // Jalankan non-blocking

  try {
    quranIndex = await loadQuranIndex();

    populateSurahJuzFilter();
    populateExamSelects();
    populateMpSurahSelects();
    setupOnlineRoomCallbacks();
    updateTopbar();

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
    console.error('Gagal memuat indeks Al-Qur\'an 30 Juz:', err);
    $('loading-status').innerHTML = `
      Gagal memuat <code>data/quran-index.json</code>.<br/>
      Jika membuka langsung via <code>file://</code>, jalankan lewat <strong>GitHub Pages</strong> atau server lokal.
    `;
  }
}

init();
