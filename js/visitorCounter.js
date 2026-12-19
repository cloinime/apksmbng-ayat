/**
 * visitorCounter.js
 * Penghitung Pengunjung (Visitor Counter) dengan Deduplikasi IP Address (SHA-256)
 * untuk membedakan:
 * - Pengunjung Baru / Unik (1 IP = dihitung 1x lintas browser/tab)
 * - Kunjungan Lama / Berulang (IP/perangkat yang sama kembali berkunjung pada sesi baru)
 * - Total Kunjungan (Baru + Lama)
 *
 * 100% Web Native untuk GitHub Pages tanpa backend sendiri, privasi aman (IP tidak pernah
 * dikirim/disimpan mentah — hanya hash SHA-256 16 karakter), dengan fallback lokal saat offline.
 */

const SESSION_FLAG_KEY = 'sambungayat_visit_session_v3';
const SESSION_STATUS_KEY = 'sambungayat_visit_status_v3';
const KNOWN_DEVICE_KEY = 'sambungayat_known_device_v3';
const LOCAL_STATS_KEY = 'sambungayat_local_visitor_stats_v3';
const CACHED_GLOBAL_KEY = 'sambungayat_cached_global_stats_v3';

const NAMESPACE = 'sambungayat-santridev-v3';
const KEY_UNIQUE = 'unique_visitors';
const KEY_RETURNING = 'returning_visits';

function formatNumberId(num) {
  return new Intl.NumberFormat('id-ID').format(Math.max(0, Math.floor(Number(num) || 0)));
}

async function fetchJsonWithTimeout(url, timeoutMs = 3200) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    if (!res.ok) {
      const err = new Error(`HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Mengambil IP publik pengunjung secara aman (hanya dipakai untuk hash lokal di browser).
 */
async function fetchPublicIp() {
  const ipEndpoints = [
    { url: 'https://api.ipify.org?format=json', pick: (d) => d?.ip },
    { url: 'https://api64.ipify.org?format=json', pick: (d) => d?.ip },
    { url: 'https://ipwho.is/', pick: (d) => (d?.success !== false ? d?.ip : null) }
  ];

  for (const ep of ipEndpoints) {
    try {
      const data = await fetchJsonWithTimeout(ep.url, 2800);
      const ip = String(ep.pick(data) || '').trim();
      if (ip && ip.length >= 7) return ip;
    } catch {
      // Coba endpoint berikutnya
    }
  }
  return null;
}

/**
 * Hash satu arah SHA-256 (16 karakter hex) agar alamat IP mentah tidak pernah dikirim ke counter API.
 * Menggunakan fallback FNV-1a bila Web Crypto tidak tersedia (misal HTTP non-localhost).
 */
async function hashIpPrivacySafe(ip) {
  const input = `sambungayat-ip-v3:${ip}`;
  try {
    if (window.crypto?.subtle) {
      const buf = new TextEncoder().encode(input);
      const hashBuf = await window.crypto.subtle.digest('SHA-256', buf);
      const hex = Array.from(new Uint8Array(hashBuf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return hex.slice(0, 16);
    }
  } catch {
    // Gunakan fallback hash deterministik
  }

  // Fallback FNV-1a 2x32-bit -> 16 hex
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

/**
 * Provider Counter API publik ramah CORS (CounterAPI.dev sebagai utama, Abacus sebagai cadangan).
 */
const PROVIDERS = [
  {
    name: 'counterapi',
    async up(key) {
      const data = await fetchJsonWithTimeout(`https://api.counterapi.dev/v1/${NAMESPACE}/${key}/up`);
      const val = Number(data?.count);
      if (!Number.isFinite(val)) throw new Error('Invalid counterapi up response');
      return val;
    },
    async get(key) {
      try {
        const data = await fetchJsonWithTimeout(`https://api.counterapi.dev/v1/${NAMESPACE}/${key}`);
        const val = Number(data?.count);
        return Number.isFinite(val) ? val : 0;
      } catch (err) {
        if (err.status === 400 || err.status === 404) return 0;
        throw err;
      }
    }
  },
  {
    name: 'abacus',
    async up(key) {
      const data = await fetchJsonWithTimeout(`https://abacus.jasoncameron.dev/hit/${NAMESPACE}/${key}`);
      const val = Number(data?.value);
      if (!Number.isFinite(val)) throw new Error('Invalid abacus hit response');
      return val;
    },
    async get(key) {
      try {
        const data = await fetchJsonWithTimeout(`https://abacus.jasoncameron.dev/get/${NAMESPACE}/${key}`);
        const val = Number(data?.value);
        return Number.isFinite(val) ? val : 0;
      } catch (err) {
        if (err.status === 404) return 0;
        throw err;
      }
    }
  }
];

function readJsonStorage(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(storage, key, val) {
  try {
    storage.setItem(key, JSON.stringify(val));
  } catch {
    // Abaikan jika storage penuh/diblokir
  }
}

function updateLocalStats(isNewSession, wasKnownDevice) {
  const stats = readJsonStorage(localStorage, LOCAL_STATS_KEY, { unique: 0, returning: 0 });
  let status = 'returning';

  if (isNewSession) {
    if (!wasKnownDevice || stats.unique === 0) {
      stats.unique = Math.max(1, (stats.unique || 0) + 1);
      status = 'new';
    } else {
      stats.returning = (stats.returning || 0) + 1;
      status = 'returning';
    }
    writeJsonStorage(localStorage, LOCAL_STATS_KEY, stats);
  } else {
    status = sessionStorage.getItem(SESSION_STATUS_KEY) || (wasKnownDevice ? 'returning' : 'new');
    if (stats.unique === 0) {
      stats.unique = 1;
      writeJsonStorage(localStorage, LOCAL_STATS_KEY, stats);
    }
  }

  return {
    unique: stats.unique,
    returning: stats.returning,
    status
  };
}

function buildResult({ uniqueVisitors, returningVisits, visitorStatus, ipChecked, source }) {
  const unique = Math.max(1, Math.floor(Number(uniqueVisitors) || 0));
  const returning = Math.max(0, Math.floor(Number(returningVisits) || 0));
  const total = unique + returning;

  return {
    uniqueVisitors: unique,
    returningVisits: returning,
    totalVisits: total,
    formattedUnique: formatNumberId(unique),
    formattedReturning: formatNumberId(returning),
    formattedTotal: formatNumberId(total),
    visitorStatus, // 'new' | 'returning'
    ipChecked,
    source // 'global' | 'cached' | 'local'
  };
}

/**
 * Mencatat & membaca jumlah Pengunjung Baru (Unik per IP) vs Kunjungan Lama (Berulang).
 */
export async function trackAndFetchVisitors() {
  let alreadyCountedInSession = false;
  let knownDevice = false;

  try {
    alreadyCountedInSession = sessionStorage.getItem(SESSION_FLAG_KEY) === '1';
    knownDevice = localStorage.getItem(KNOWN_DEVICE_KEY) === '1';
  } catch {
    // Abaikan jika private browsing memblokir storage
  }

  // Jalankan penghitungan lokal terlebih dahulu sebagai cadangan aman
  const localSnap = updateLocalStats(!alreadyCountedInSession, knownDevice);

  // Ambil IP publik dan buat hash privasi SHA-256
  let ipHash = null;
  if (!alreadyCountedInSession) {
    const publicIp = await fetchPublicIp();
    if (publicIp) {
      ipHash = await hashIpPrivacySafe(publicIp);
    }
  }

  // Sinkronisasi ke Counter API global (primary + fallback provider)
  for (const provider of PROVIDERS) {
    try {
      let uniqueVisitors = 0;
      let returningVisits = 0;
      let visitorStatus = localSnap.status;
      let ipChecked = false;

      if (alreadyCountedInSession) {
        // Refresh dalam tab sesi yang sama -> cukup baca angka terbaru tanpa menambah hit
        [uniqueVisitors, returningVisits] = await Promise.all([
          provider.get(KEY_UNIQUE),
          provider.get(KEY_RETURNING)
        ]);
        visitorStatus = sessionStorage.getItem(SESSION_STATUS_KEY) || (knownDevice ? 'returning' : 'new');
      } else {
        let isNewVisitor = !knownDevice;

        if (ipHash) {
          // Pengecekan atomik berbasis IP Hash:
          // count === 1 berarti IP ini BARU pertama kali berkunjung!
          // count > 1 berarti IP ini SUDAH PERNAH berkunjung (Lama), meskipun di browser/incognito berbeda!
          const ipHitCount = await provider.up(`ip_${ipHash}`);
          ipChecked = true;
          isNewVisitor = ipHitCount === 1 && !knownDevice;
        }

        if (isNewVisitor) {
          visitorStatus = 'new';
          [uniqueVisitors, returningVisits] = await Promise.all([
            provider.up(KEY_UNIQUE),
            provider.get(KEY_RETURNING)
          ]);
        } else {
          visitorStatus = 'returning';
          [uniqueVisitors, returningVisits] = await Promise.all([
            provider.get(KEY_UNIQUE),
            provider.up(KEY_RETURNING)
          ]);
          // Pastikan counter unique minimal 1 bila ini kunjungan pertama ke namespace baru
          if (uniqueVisitors === 0) {
            uniqueVisitors = await provider.up(KEY_UNIQUE);
          }
        }
      }

      try {
        sessionStorage.setItem(SESSION_FLAG_KEY, '1');
        sessionStorage.setItem(SESSION_STATUS_KEY, visitorStatus);
        localStorage.setItem(KNOWN_DEVICE_KEY, '1');
      } catch {
        // ignore
      }

      const result = buildResult({
        uniqueVisitors,
        returningVisits,
        visitorStatus,
        ipChecked,
        source: 'global'
      });

      writeJsonStorage(localStorage, CACHED_GLOBAL_KEY, {
        uniqueVisitors: result.uniqueVisitors,
        returningVisits: result.returningVisits
      });

      return result;
    } catch {
      // Coba provider cadangan berikutnya
    }
  }

  // Fallback jika offline atau API publik diblokir jaringan
  try {
    sessionStorage.setItem(SESSION_FLAG_KEY, '1');
    sessionStorage.setItem(SESSION_STATUS_KEY, localSnap.status);
    localStorage.setItem(KNOWN_DEVICE_KEY, '1');
  } catch {
    // ignore
  }

  const cachedGlobal = readJsonStorage(localStorage, CACHED_GLOBAL_KEY, null);
  if (cachedGlobal && cachedGlobal.uniqueVisitors > 0) {
    return buildResult({
      uniqueVisitors: cachedGlobal.uniqueVisitors,
      returningVisits: cachedGlobal.returningVisits,
      visitorStatus: localSnap.status,
      ipChecked: false,
      source: 'cached'
    });
  }

  return buildResult({
    uniqueVisitors: localSnap.unique,
    returningVisits: localSnap.returning,
    visitorStatus: localSnap.status,
    ipChecked: false,
    source: 'local'
  });
}
