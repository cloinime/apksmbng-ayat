/**
 * verify_full_quran.mjs
 * Uji integritas otomatis 100% terhadap data/quran-index.json dan data/juz/juz-01..30.json.
 * Memastikan: 30 Juz, 114 Surah, 6.236 Ayat, round-trip teks Arab 100% identik,
 * Al-Fatihah ayat 1 memuat Basmalah, At-Taubah tidak terpotong, tidak ada kartu tanda baca tunggal.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const JUZ_DIR = path.resolve(DATA_DIR, 'juz');
const WAQF_OR_MARK_ONLY_RE = /^[\u06D6-\u06ED\u06DE\u06E9]+$/;

async function main() {
  const indexRaw = await fs.readFile(path.join(DATA_DIR, 'quran-index.json'), 'utf8');
  const index = JSON.parse(indexRaw);

  if (index.juzs.length !== 30) throw new Error(`Expected 30 juzs, got ${index.juzs.length}`);
  if (index.surahs.length !== 114) throw new Error(`Expected 114 surahs, got ${index.surahs.length}`);

  const seenAyahIds = new Set();
  const surahVerseCounts = new Map();
  let totalVerses = 0;
  let longestAyah = { words: 0, ref: '' };
  let totalBytes = Buffer.byteLength(indexRaw, 'utf8');

  for (let j = 1; j <= 30; j++) {
    const filePath = path.join(JUZ_DIR, `juz-${String(j).padStart(2, '0')}.json`);
    const raw = await fs.readFile(filePath, 'utf8');
    totalBytes += Buffer.byteLength(raw, 'utf8');
    const juzData = JSON.parse(raw);

    if (juzData.juz !== j) throw new Error(`Mismatch juz number in ${filePath}`);
    let countInJuz = 0;

    for (const s of juzData.surahs) {
      for (const v of s.verses) {
        totalVerses++;
        countInJuz++;
        if (seenAyahIds.has(v.id)) {
          throw new Error(`Duplicate global ayah id ${v.id}`);
        }
        seenAyahIds.add(v.id);

        if (!v.ar || !Array.isArray(v.w) || v.w.length === 0) {
          throw new Error(`Empty verse at QS ${s.nomor_surah}:${v.n}`);
        }
        if (v.w.join(' ') !== v.ar) {
          throw new Error(`Round-trip mismatch at QS ${s.nomor_surah}:${v.n}`);
        }
        for (const w of v.w) {
          if (WAQF_OR_MARK_ONLY_RE.test(w)) {
            throw new Error(`Standalone symbol token "${w}" at QS ${s.nomor_surah}:${v.n}`);
          }
        }
        if (!v.tr || v.tr.length < 2) {
          throw new Error(`Missing translation at QS ${s.nomor_surah}:${v.n}`);
        }

        if (v.w.length > longestAyah.words) {
          longestAyah = { words: v.w.length, ref: `QS ${s.nomor_surah} (${s.nama_latin}) : ${v.n}` };
        }

        // Cek khusus Al-Fatihah 1:1 harus tetap Basmalah
        if (s.nomor_surah === 1 && v.n === 1 && !v.ar.includes('بِسْمِ')) {
          throw new Error('Al-Fatihah ayat 1 kehilangan Basmalah!');
        }
        // Cek khusus At-Taubah 9:1 harus mulai Bara'atun
        if (s.nomor_surah === 9 && v.n === 1 && !v.ar.includes('بَرَآءَةٌ')) {
          throw new Error(`At-Taubah ayat 1 tidak sesuai: ${v.ar}`);
        }

        surahVerseCounts.set(s.nomor_surah, (surahVerseCounts.get(s.nomor_surah) || 0) + 1);
      }
    }

    if (countInJuz !== juzData.total_ayat || countInJuz !== index.juzs[j - 1].total_ayat) {
      throw new Error(`Juz ${j} verse count mismatch: ${countInJuz}`);
    }
  }

  if (totalVerses !== 6236 || seenAyahIds.size !== 6236) {
    throw new Error(`Total verses must be 6236, got ${totalVerses}`);
  }

  for (const s of index.surahs) {
    const actual = surahVerseCounts.get(s.nomor_surah) || 0;
    if (actual !== s.jumlah_ayat) {
      throw new Error(`Surah ${s.nomor_surah} (${s.nama_latin}) expected ${s.jumlah_ayat} ayahs, got ${actual}`);
    }
  }

  console.log('VERIFIKASI 30 JUZ LULUS 100%!');
  console.log(`- Total Juz        : 30`);
  console.log(`- Total Surah      : 114`);
  console.log(`- Total Ayat       : ${totalVerses} (round-trip 100% identik)`);
  console.log(`- Ayat terpanjang  : ${longestAyah.ref} (${longestAyah.words} kata)`);
  console.log(`- Total ukuran JSON: ${(totalBytes / 1024 / 1024).toFixed(2)} MB (index ${(Buffer.byteLength(indexRaw) / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error('VERIFIKASI GAGAL:', err);
  process.exit(1);
});
