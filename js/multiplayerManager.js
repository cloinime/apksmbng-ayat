/**
 * multiplayerManager.js
 * Mengelola dua mode Multiplayer untuk SambungAyat 30 Juz (100% Web Native, siap GitHub Pages):
 * 1. Duel 1 Perangkat (Pass & Play / Lomba Kelas / MHQ): 2–4 pemain bergiliran dengan soal adil.
 * 2. Duel Online (Room Kode): Peer-to-Peer WebRTC via PeerJS, main serentak beda HP/laptop.
 * Mendukung pemilihan Surah (1–114) maupun Paket Juz/Lomba (Juz 1–30, 5/10/30 Juz) + Predikat Tahfidz.
 */

const ROOM_PREFIX = 'sambungayat-v2-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(len = 5) {
  let code = '';
  for (let i = 0; i < len; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function sortMultiplayerRankings(players) {
  return [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if ((b.nilai || 0) !== (a.nilai || 0)) return (b.nilai || 0) - (a.nilai || 0);
    if ((b.stars || 0) !== (a.stars || 0)) return (b.stars || 0) - (a.stars || 0);
    return (a.durationSec || 9999) - (b.durationSec || 9999);
  });
}

export function createLocalMatch({ players, scopeTitle, surah = null, levelKey, questions }) {
  return {
    type: 'local',
    scopeTitle: scopeTitle || (surah ? `QS. ${surah.nama_latin}` : 'Duel 30 Juz'),
    surah,
    levelKey,
    questions,
    currentTurnIndex: 0,
    players: players.map((p, idx) => ({
      id: `local_${idx}`,
      name: p.name || `Pemain ${idx + 1}`,
      avatar: p.avatar || '🧒',
      score: 0,
      nilai: 0,
      gradeLabel: '',
      stars: 0,
      accuracy: 0,
      durationSec: 0,
      currentQuestion: 0,
      totalQuestions: questions.length,
      finished: false
    }))
  };
}

export class OnlineRoomManager {
  constructor() {
    this.peer = null;
    this.isHost = false;
    this.roomCode = '';
    this.myId = '';
    this.hostConn = null;
    this.guestConns = new Map();
    this.players = [];
    this.scopeKey = 'surah:112';
    this.scopeTitle = 'QS. Al-Ikhlas';
    this.levelKey = 'mudah';
    this.inMatch = false;
    this.callbacks = {};
  }

  setCallbacks(cbs) {
    this.callbacks = cbs || {};
  }

  _emit(name, payload) {
    if (typeof this.callbacks[name] === 'function') {
      this.callbacks[name](payload);
    }
  }

  _ensurePeerLib() {
    if (typeof window.Peer !== 'function') {
      throw new Error('Pustaka PeerJS belum termuat. Pastikan perangkat terhubung ke internet, atau gunakan Mode Duel 1 Perangkat.');
    }
  }

  createRoom({ playerName, playerAvatar, scopeKey, scopeTitle, levelKey }) {
    this.destroy();
    this._ensurePeerLib();

    this.isHost = true;
    this.roomCode = generateRoomCode(5);
    this.scopeKey = scopeKey || 'surah:112';
    this.scopeTitle = scopeTitle || 'QS. Al-Ikhlas';
    this.levelKey = levelKey || 'mudah';
    this.inMatch = false;

    const peerId = `${ROOM_PREFIX}${this.roomCode}`;
    this.myId = peerId;

    this._emit('status', '⏳ Membuat Room Online...');
    this.peer = new window.Peer(peerId, { debug: 0 });

    this.peer.on('open', (id) => {
      this.myId = id;
      this.players = [
        {
          id,
          name: playerName || 'Host',
          avatar: playerAvatar || '🧒',
          isHost: true,
          score: 0,
          nilai: 0,
          gradeLabel: '',
          stars: 0,
          accuracy: 0,
          durationSec: 0,
          currentQuestion: 0,
          totalQuestions: 0,
          finished: false
        }
      ];
      this._emit('roomReady', { roomCode: this.roomCode, isHost: true });
      this._emit('status', '🟢 Room Aktif! Bagikan kode kepada teman (maks. 4 pemain).');
      this._emit('lobbyUpdate', this._getLobbySnapshot());
    });

    this.peer.on('connection', (conn) => {
      if (this.inMatch) {
        conn.on('open', () => {
          conn.send({ type: 'error', message: 'Pertandingan sudah dimulai!' });
          setTimeout(() => conn.close(), 300);
        });
        return;
      }

      if (this.players.length >= 4) {
        conn.on('open', () => {
          conn.send({ type: 'error', message: 'Room sudah penuh (maksimal 4 pemain).' });
          setTimeout(() => conn.close(), 300);
        });
        return;
      }

      conn.on('data', (msg) => this._handleHostMessage(conn, msg));
      conn.on('close', () => {
        this.guestConns.delete(conn.peer);
        this.players = this.players.filter((p) => p.id !== conn.peer);
        this._broadcastLobby();
        if (this.inMatch) {
          this._broadcastScoreboard();
        }
      });
    });

    this.peer.on('error', (err) => {
      const msg = err?.type === 'unavailable-id'
        ? 'Kode room sedang dipakai, silakan klik Buat Room lagi.'
        : `Koneksi P2P bermasalah (${err?.type || 'network'}). Coba lagi atau pakai Duel 1 Perangkat.`;
      this._emit('error', msg);
    });
  }

  joinRoom({ roomCode, playerName, playerAvatar }) {
    this.destroy();
    this._ensurePeerLib();

    const cleanCode = String(roomCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleanCode.length < 4) {
      throw new Error('Masukkan kode room 5 karakter dari Host terlebih dahulu.');
    }

    this.isHost = false;
    this.roomCode = cleanCode;
    this.inMatch = false;

    this._emit('status', `⏳ Menghubungkan ke Room ${cleanCode}...`);
    this.peer = new window.Peer(undefined, { debug: 0 });

    this.peer.on('open', (id) => {
      this.myId = id;
      const targetPeerId = `${ROOM_PREFIX}${cleanCode}`;
      const conn = this.peer.connect(targetPeerId, { reliable: true });
      this.hostConn = conn;

      const connectTimeout = setTimeout(() => {
        if (!conn.open) {
          this._emit('error', `Room "${cleanCode}" tidak ditemukan atau Host sedang offline.`);
          this.destroy();
        }
      }, 9000);

      conn.on('open', () => {
        clearTimeout(connectTimeout);
        conn.send({
          type: 'join',
          name: playerName || 'Tamu',
          avatar: playerAvatar || '👦'
        });
        this._emit('roomReady', { roomCode: cleanCode, isHost: false });
        this._emit('status', `🟢 Terhubung ke Room ${cleanCode}! Menunggu Host memulai.`);
      });

      conn.on('data', (msg) => this._handleGuestMessage(msg));

      conn.on('close', () => {
        clearTimeout(connectTimeout);
        this._emit('error', 'Koneksi ke Host terputus.');
        this._emit('disconnected');
      });

      conn.on('error', () => {
        clearTimeout(connectTimeout);
        this._emit('error', `Gagal terhubung ke Room "${cleanCode}".`);
      });
    });

    this.peer.on('error', (err) => {
      const msg = err?.type === 'peer-unavailable'
        ? `Room "${cleanCode}" tidak ditemukan. Pastikan kode benar dan Host masih di lobi.`
        : `Gagal menyambung ke jaringan P2P (${err?.type || 'network'}).`;
      this._emit('error', msg);
    });
  }

  _handleHostMessage(conn, msg) {
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'join') {
      this.guestConns.set(conn.peer, conn);
      const exists = this.players.find((p) => p.id === conn.peer);
      if (!exists) {
        this.players.push({
          id: conn.peer,
          name: String(msg.name || 'Pemain').slice(0, 24),
          avatar: msg.avatar || '👦',
          isHost: false,
          score: 0,
          nilai: 0,
          gradeLabel: '',
          stars: 0,
          accuracy: 0,
          durationSec: 0,
          currentQuestion: 0,
          totalQuestions: 0,
          finished: false
        });
      }
      this._broadcastLobby();
    } else if (msg.type === 'progress_update') {
      const target = this.players.find((p) => p.id === conn.peer);
      if (target) {
        target.score = Number(msg.score) || 0;
        target.nilai = Number(msg.nilai) || 0;
        target.gradeLabel = msg.gradeLabel || '';
        target.currentQuestion = Number(msg.currentQuestion) || 0;
        target.totalQuestions = Number(msg.totalQuestions) || target.totalQuestions;
        target.finished = Boolean(msg.finished);
        target.stars = Number(msg.stars) || 0;
        target.accuracy = Number(msg.accuracy) || 0;
        target.durationSec = Number(msg.durationSec) || 0;
        this._broadcastScoreboard();
      }
    }
  }

  _handleGuestMessage(msg) {
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'error') {
      this._emit('error', msg.message || 'Tidak dapat bergabung ke room.');
      this.destroy();
    } else if (msg.type === 'lobby_state') {
      this.players = msg.players || [];
      this.scopeKey = msg.scopeKey;
      this.scopeTitle = msg.scopeTitle;
      this.levelKey = msg.levelKey;
      this._emit('lobbyUpdate', this._getLobbySnapshot());
    } else if (msg.type === 'match_start') {
      this.inMatch = true;
      this.players = msg.players || [];
      this.scopeKey = msg.scopeKey;
      this.scopeTitle = msg.scopeTitle;
      this.levelKey = msg.levelKey;
      this._emit('matchStart', msg);
    } else if (msg.type === 'scoreboard_update') {
      this.players = msg.players || [];
      this._emit('scoreboardUpdate', this.players);
    }
  }

  _getLobbySnapshot() {
    return {
      roomCode: this.roomCode,
      isHost: this.isHost,
      players: [...this.players],
      scopeKey: this.scopeKey,
      scopeTitle: this.scopeTitle,
      levelKey: this.levelKey
    };
  }

  _broadcast(payload) {
    for (const conn of this.guestConns.values()) {
      if (conn.open) {
        try {
          conn.send(payload);
        } catch {
          // Abaikan koneksi yang baru tertutup
        }
      }
    }
  }

  _broadcastLobby() {
    const snap = this._getLobbySnapshot();
    this._broadcast({
      type: 'lobby_state',
      players: snap.players,
      scopeKey: snap.scopeKey,
      scopeTitle: snap.scopeTitle,
      levelKey: snap.levelKey
    });
    this._emit('lobbyUpdate', snap);
  }

  _broadcastScoreboard() {
    this._broadcast({
      type: 'scoreboard_update',
      players: this.players
    });
    this._emit('scoreboardUpdate', [...this.players]);
  }

  updateMatchConfig(scopeKey, scopeTitle, levelKey) {
    if (!this.isHost) return;
    this.scopeKey = scopeKey;
    this.scopeTitle = scopeTitle;
    this.levelKey = levelKey;
    this._broadcastLobby();
  }

  startOnlineMatch({ scopeKey, scopeTitle, levelKey, questions }) {
    if (!this.isHost) return;
    this.inMatch = true;
    this.scopeKey = scopeKey;
    this.scopeTitle = scopeTitle;
    this.levelKey = levelKey;

    this.players = this.players.map((p) => ({
      ...p,
      score: 0,
      nilai: 0,
      gradeLabel: '',
      stars: 0,
      accuracy: 0,
      durationSec: 0,
      currentQuestion: 0,
      totalQuestions: questions.length,
      finished: false
    }));

    const payload = {
      type: 'match_start',
      scopeKey,
      scopeTitle,
      levelKey,
      questions,
      players: this.players
    };
    this._broadcast(payload);
    this._emit('matchStart', payload);
  }

  sendMyProgress({ score, nilai, gradeLabel, currentQuestion, totalQuestions, finished, stars, accuracy, durationSec }) {
    if (this.isHost) {
      const me = this.players.find((p) => p.id === this.myId);
      if (me) {
        me.score = score;
        me.nilai = nilai || 0;
        me.gradeLabel = gradeLabel || '';
        me.currentQuestion = currentQuestion;
        me.totalQuestions = totalQuestions;
        me.finished = finished;
        me.stars = stars || 0;
        me.accuracy = accuracy || 0;
        me.durationSec = durationSec || 0;
        this._broadcastScoreboard();
      }
    } else if (this.hostConn && this.hostConn.open) {
      this.hostConn.send({
        type: 'progress_update',
        score,
        nilai: nilai || 0,
        gradeLabel: gradeLabel || '',
        currentQuestion,
        totalQuestions,
        finished,
        stars: stars || 0,
        accuracy: accuracy || 0,
        durationSec: durationSec || 0
      });
    }
  }

  resetToLobby() {
    this.inMatch = false;
    if (this.isHost) {
      this._broadcastLobby();
    }
  }

  destroy() {
    try {
      if (this.hostConn) this.hostConn.close();
      for (const conn of this.guestConns.values()) conn.close();
      if (this.peer) this.peer.destroy();
    } catch {
      // Abaikan error cleanup
    }
    this.peer = null;
    this.hostConn = null;
    this.guestConns.clear();
    this.players = [];
    this.inMatch = false;
    this.roomCode = '';
  }
}

export const onlineRoom = new OnlineRoomManager();
