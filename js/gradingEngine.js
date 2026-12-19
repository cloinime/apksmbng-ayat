/**
 * gradingEngine.js
 * Sistem Penilaian Ujian Tahfidz (Tasmi' / Munaqasyah) standar pesantren & lomba:
 * - Mumtaz (90–100)
 * - Jayyid Jiddan (80–89)
 * - Jayyid (70–79)
 * - Maqbul / Hasbuk (60–69)
 * - Naqish (50–59)
 * - Perlu Pengulangan (< 50)
 *
 * Sekaligus memetakan bintang (0–3), rincian aspek (Ketelitian, Kemandirian, Kelancaran),
 * dan pangkat / tingkatan hafalan berdasarkan target juz & surah.
 */

export const TAHFIDZ_GRADES = [
  {
    key: 'mumtaz',
    min: 90,
    max: 100,
    label: 'Mumtaz',
    arabLabel: 'مُمْتَاز',
    stars: 3,
    emoji: '👑',
    cssClass: 'grade-mumtaz',
    shortDesc: 'Sangat kuat, kesalahan sangat minim & lancar.',
    kidsTitle: 'MasyaAllah, Mumtaz! Sempurna! 🌟',
    adultTitle: 'Predikat Mumtaz — Hafalan Sangat Mutqin'
  },
  {
    key: 'jayyid_jiddan',
    min: 80,
    max: 89,
    label: 'Jayyid Jiddan',
    arabLabel: 'جَيِّد جِدًّا',
    stars: 3,
    emoji: '🌟',
    cssClass: 'grade-jayyid-jiddan',
    shortDesc: 'Sangat baik, hanya sedikit catatan kecil.',
    kidsTitle: 'Hebat Sekali! Jayyid Jiddan! 🎉',
    adultTitle: 'Predikat Jayyid Jiddan — Sangat Baik'
  },
  {
    key: 'jayyid',
    min: 70,
    max: 79,
    label: 'Jayyid',
    arabLabel: 'جَيِّد',
    stars: 2,
    emoji: '✨',
    cssClass: 'grade-jayyid',
    shortDesc: 'Baik, masih ada beberapa catatan ketelitian.',
    kidsTitle: 'Bagus! Jayyid — Sedikit Lagi Sempurna! 👏',
    adultTitle: 'Predikat Jayyid — Baik dengan Beberapa Catatan'
  },
  {
    key: 'maqbul',
    min: 60,
    max: 69,
    label: 'Maqbul / Hasbuk',
    arabLabel: 'مَقْبُول',
    stars: 1,
    emoji: '✅',
    cssClass: 'grade-maqbul',
    shortDesc: 'Cukup / memadai, lulus batas minimal — disarankan muraja\'ah.',
    kidsTitle: 'Alhamdulillah Lulus! Maqbul — Yuk Muraja\'ah Lagi! 💪',
    adultTitle: 'Predikat Maqbul / Hasbuk — Cukup, Perlu Penguatan'
  },
  {
    key: 'naqish',
    min: 50,
    max: 59,
    label: 'Naqish',
    arabLabel: 'نَاقِص',
    stars: 0,
    emoji: '📖',
    cssClass: 'grade-naqish',
    shortDesc: 'Kurang, perlu banyak pengulangan (masuk daftar Muraja\'ah).',
    kidsTitle: 'Semangat! Sedikit Lagi Lulus — Yuk Ulangi! 🌱',
    adultTitle: 'Predikat Naqish — Perlu Muraja\'ah Intensif'
  },
  {
    key: 'perlu_ulangan',
    min: 0,
    max: 49,
    label: 'Perlu Pengulangan',
    arabLabel: 'يَحْتَاجُ تَكْرَارًا',
    stars: 0,
    emoji: '🔁',
    cssClass: 'grade-ulangan',
    shortDesc: 'Belum memadai — dengarkan murottal & latih bertahap.',
    kidsTitle: 'Yuk Coba Lagi Pelan-Pelan, Pasti Bisa! 💪',
    adultTitle: 'Belum Lulus — Dianjurkan Ulangi dengan Murottal'
  }
];

export function getGradeByScore(nilai) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(nilai) || 0)));
  for (const g of TAHFIDZ_GRADES) {
    if (clamped >= g.min) return g;
  }
  return TAHFIDZ_GRADES[TAHFIDZ_GRADES.length - 1];
}

/**
 * Menghitung Nilai Ujian Tahfidz (0–100) dari performa sesi:
 * - Ketelitian (60%): ketepatan susunan & minim kesalahan cek
 * - Kemandirian (20%): minim penggunaan petunjuk (hint) & intip arti
 * - Kelancaran (20%): ketepatan waktu respons (jika timer aktif; jika nonaktif dialihkan ke ketelitian & kemandirian)
 */
export function evaluateSessionGrade({
  totalQuestions,
  answeredCorrectCount,
  totalWrongAttempts,
  totalHintsUsed,
  totalTranslationPeeks = 0,
  avgTimeRemainingRatio = 0.7,
  timerEnabled = true,
  timedOut = false
}) {
  const n = Math.max(1, totalQuestions);
  const completionRatio = Math.min(1, answeredCorrectCount / n);

  // 1. Ketelitian (0..100)
  // Dasar dari rasio soal benar, dikurangi 8 poin per kesalahan cek (rata-rata terhadap jumlah soal)
  const wrongPenalty = (totalWrongAttempts / n) * 18;
  const ketelitian = Math.max(0, Math.min(100, Math.round(completionRatio * 100 - wrongPenalty)));

  // 2. Kemandirian (0..100)
  // Setiap penggunaan hint mengurangi 20 poin relatif terhadap sesi, intip arti mengurangi 8 poin
  const hintPenalty = (totalHintsUsed / Math.max(1, Math.min(n, 5))) * 35;
  const transPenalty = (totalTranslationPeeks / n) * 15;
  const kemandirian = Math.max(0, Math.min(100, Math.round(completionRatio * 100 - hintPenalty - transPenalty)));

  // 3. Kelancaran (0..100)
  let kelancaran;
  if (!timerEnabled) {
    // Mode santai tanpa timer: kelancaran mengikuti ketelitian tanpa menghukum kecepatan
    kelancaran = Math.max(0, Math.min(100, Math.round(completionRatio * 100 - (totalWrongAttempts / n) * 10)));
  } else {
    // Jika waktu masih tersisa >= 45% rata-rata, kelancaran penuh (100)
    const normalizedSpeed = Math.min(1, Math.max(0, avgTimeRemainingRatio / 0.55));
    kelancaran = Math.max(0, Math.min(100, Math.round(completionRatio * (55 + normalizedSpeed * 45))));
    if (timedOut) {
      kelancaran = Math.max(0, kelancaran - 25);
    }
  }

  // Bobot gabungan
  let nilai;
  if (timerEnabled) {
    nilai = Math.round(ketelitian * 0.6 + kemandirian * 0.2 + kelancaran * 0.2);
  } else {
    nilai = Math.round(ketelitian * 0.75 + kemandirian * 0.25);
  }

  // Jika waktu habis dan belum semua soal terjawab, batasi maksimal di bawah Jayyid
  if (timedOut && answeredCorrectCount < totalQuestions) {
    nilai = Math.min(nilai, Math.round(completionRatio * 85));
  }

  // Jika benar semua tanpa salah, tanpa hint, tanpa timeout -> minimal Mumtaz (95..100)
  if (
    answeredCorrectCount === totalQuestions &&
    totalWrongAttempts === 0 &&
    totalHintsUsed === 0 &&
    !timedOut
  ) {
    nilai = Math.max(nilai, timerEnabled ? 94 : 100);
  }

  nilai = Math.max(0, Math.min(100, nilai));
  const grade = getGradeByScore(nilai);

  return {
    nilai,
    grade,
    stars: grade.stars,
    needsMurajaah: nilai < 70,
    breakdown: {
      ketelitian,
      kemandirian,
      kelancaran
    }
  };
}

/**
 * Menentukan Jenjang / Tingkatan Hafalan berdasarkan jumlah Juz & Surah yang telah lulus (>= Maqbul / 1 bintang).
 */
export function computeTahfidzRank({ completedJuzCount, completedSurahCount, shortSurahsCompleted }) {
  if (completedJuzCount >= 30) {
    return {
      tier: 'Tuntas / Hafizh',
      badge: '👑 Hafizh 30 Juz',
      desc: 'Seluruh 30 Juz telah dituntaskan! Terus jaga dengan muraja\'ah rutin.'
    };
  }
  if (completedJuzCount >= 20) {
    return {
      tier: 'Menengah Lanjutan (20+ Juz)',
      badge: '💎 Tahfidz 20 Juz',
      desc: `${completedJuzCount} dari 30 Juz dikuasai. Menuju Tuntas 30 Juz!`
    };
  }
  if (completedJuzCount >= 15) {
    return {
      tier: 'Menengah Lanjutan (15+ Juz)',
      badge: '💠 Tahfidz 15 Juz',
      desc: `Separuh Al-Qur'an (${completedJuzCount} Juz) telah dikuasai!`
    };
  }
  if (completedJuzCount >= 10) {
    return {
      tier: 'Menengah (10+ Juz)',
      badge: '🎖️ Tahfidz 10 Juz',
      desc: `${completedJuzCount} Juz tuntas. Mantap menuju 15 Juz!`
    };
  }
  if (completedJuzCount >= 5) {
    return {
      tier: 'Menengah (5+ Juz)',
      badge: '🏅 Tahfidz 5 Juz',
      desc: `${completedJuzCount} Juz tuntas. Siap lanjut ke target 10 Juz!`
    };
  }
  if (completedJuzCount >= 2) {
    return {
      tier: 'Menengah (Multi-Juz)',
      badge: '📘 Hafizh Muda',
      desc: `${completedJuzCount} Juz tuntas (${completedSurahCount} surah). Menuju target 5 Juz!`
    };
  }
  if (completedJuzCount >= 1 || completedSurahCount >= 25) {
    return {
      tier: 'Menengah (Juz \'Amma)',
      badge: '🌟 Tuntas Juz \'Amma',
      desc: 'Juz dasar sudah kuat, siap melangkah ke Juz 29 & kategori 5 Juz!'
    };
  }
  if (shortSurahsCompleted >= 10) {
    return {
      tier: 'Dasar / Persiapan (Aktif)',
      badge: '🌿 Pemula Mantap',
      desc: `${shortSurahsCompleted} surah pendek dikuasai. Lanjutkan hingga tuntas Juz 30!`
    };
  }
  return {
    tier: 'Dasar / Persiapan',
    badge: '🌱 Sahabat Qur\'an',
    desc: 'Mulai dari surah pendek (An-Nas – At-Tin) atau pilih Juz targetmu!'
  };
}
