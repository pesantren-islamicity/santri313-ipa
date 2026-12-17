import { jsPDF } from 'jspdf';
import { EducationLevel } from './scienceCurriculum';

export type ScienceDiscipline = 'biologi' | 'kimia' | 'fisika';

export type AchievementBadgeId =
  | 'perfect-first'
  | 'perfect-biologi'
  | 'perfect-kimia'
  | 'perfect-fisika'
  | 'perfect-exam'
  | 'perfect-olimpiade'
  | 'perfect-hattrick'
  | 'perfect-master';

export type BadgeAccent = 'emerald' | 'amber' | 'sky' | 'indigo';

export interface AchievementBadgeDefinition {
  id: AchievementBadgeId;
  title: string;
  subtitle: string;
  categoryLabel: string;
  criteria: string;
  accent: BadgeAccent;
  motif: 'star' | 'leaf' | 'flask' | 'atom' | 'timer' | 'medal' | 'crown' | 'trophy';
}

export interface UnlockedBadgeRecord {
  badgeId: AchievementBadgeId;
  unlockedAt: number;
  dateLabel: string;
  subject: 'campuran' | ScienceDiscipline;
  level: EducationLevel;
  score: number;
  total: number;
  mode: 'practice' | 'exam';
}

export interface VirtualHonorTier {
  id: string;
  title: string;
  minPerfectCount: number;
  nextThreshold: number | null;
  description: string;
}

export const BADGES_STORAGE_KEY = 'santri313_badges_v1';
export const STUDENT_NAME_STORAGE_KEY = 'santri313_student_name_v1';
export const DEFAULT_STUDENT_NAME = 'Santri Teladan 313';

export const ACHIEVEMENT_BADGES: AchievementBadgeDefinition[] = [
  {
    id: 'perfect-first',
    title: 'Bintang Pertama',
    subtitle: 'Skor Sempurna Perdana',
    categoryLabel: 'Pencapaian Awal',
    criteria: 'Raih skor 100% (semua jawaban benar) untuk pertama kalinya di Kuis Harian.',
    accent: 'emerald',
    motif: 'star',
  },
  {
    id: 'perfect-biologi',
    title: 'Cendekia Hayati',
    subtitle: 'Sempurna Biologi',
    categoryLabel: 'Biologi',
    criteria: 'Selesaikan Kuis Biologi 100% atau paket sempurna berisi minimal 2 soal Biologi.',
    accent: 'emerald',
    motif: 'leaf',
  },
  {
    id: 'perfect-kimia',
    title: 'Alkimia Presisi',
    subtitle: 'Sempurna Kimia',
    categoryLabel: 'Kimia',
    criteria: 'Selesaikan Kuis Kimia 100% atau paket sempurna berisi minimal 2 soal Kimia.',
    accent: 'amber',
    motif: 'flask',
  },
  {
    id: 'perfect-fisika',
    title: 'Penalar Mekanika',
    subtitle: 'Sempurna Fisika',
    categoryLabel: 'Fisika',
    criteria: 'Selesaikan Kuis Fisika 100% atau paket sempurna berisi minimal 2 soal Fisika.',
    accent: 'sky',
    motif: 'atom',
  },
  {
    id: 'perfect-exam',
    title: 'Juara Ujian Berwaktu',
    subtitle: 'Sempurna Simulasi Ujian',
    categoryLabel: 'Simulasi Ujian',
    criteria: 'Raih skor 100% dalam mode Simulasi Ujian sebelum waktu hitung mundur berakhir.',
    accent: 'amber',
    motif: 'timer',
  },
  {
    id: 'perfect-olimpiade',
    title: 'Medali KSM & OSN',
    subtitle: 'Sempurna Tingkat Olimpiade',
    categoryLabel: 'KSM / OSN',
    criteria: 'Raih skor 100% pada paket Kuis Harian berjenjang KSM / OSN.',
    accent: 'indigo',
    motif: 'medal',
  },
  {
    id: 'perfect-hattrick',
    title: 'Istiqomah Sempurna',
    subtitle: '3× Skor 100%',
    categoryLabel: 'Konsistensi',
    criteria: 'Kumpulkan total 3 sesi Kuis Harian dengan skor sempurna 100%.',
    accent: 'sky',
    motif: 'crown',
  },
  {
    id: 'perfect-master',
    title: 'Maestro Sains Santri313',
    subtitle: '5× Skor 100%',
    categoryLabel: 'Penghargaan Tertinggi',
    criteria: 'Kumpulkan total 5 sesi Kuis Harian dengan skor sempurna 100%.',
    accent: 'amber',
    motif: 'trophy',
  },
];

export const VIRTUAL_HONOR_TIERS: VirtualHonorTier[] = [
  {
    id: 'seeker',
    title: 'Penuntut Ilmu Sains',
    minPerfectCount: 0,
    nextThreshold: 1,
    description: 'Selesaikan 1 kuis dengan skor 100% untuk membuka penghargaan pertama.',
  },
  {
    id: 'diligent',
    title: 'Santri Teliti',
    minPerfectCount: 1,
    nextThreshold: 3,
    description: 'Berhasil menjaga ketelitian tinggi hingga meraih skor sempurna 100%.',
  },
  {
    id: 'distinguished',
    title: 'Santri Unggul IPA',
    minPerfectCount: 3,
    nextThreshold: 5,
    description: 'Konsisten menaklukkan evaluasi Biologi, Kimia, dan Fisika tanpa salah.',
  },
  {
    id: 'ambassador',
    title: 'Duta Sains Santri313',
    minPerfectCount: 5,
    nextThreshold: null,
    description: 'Gelar kehormatan tertinggi atas dedikasi dan ketuntasan belajar IPA.',
  },
];

export function getHonorTier(perfectCount: number): VirtualHonorTier {
  let matched = VIRTUAL_HONOR_TIERS[0];
  for (const tier of VIRTUAL_HONOR_TIERS) {
    if (perfectCount >= tier.minPerfectCount) {
      matched = tier;
    }
  }
  return matched;
}

export function loadUnlockedBadges(): Partial<Record<AchievementBadgeId, UnlockedBadgeRecord>> {
  try {
    const raw = localStorage.getItem(BADGES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as Partial<Record<AchievementBadgeId, UnlockedBadgeRecord>>;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export function loadStudentName(): string {
  try {
    const saved = localStorage.getItem(STUDENT_NAME_STORAGE_KEY);
    if (saved && saved.trim()) return saved.trim();
  } catch {
    // ignore
  }
  return DEFAULT_STUDENT_NAME;
}

export function saveStudentName(name: string): string {
  const cleaned = name.trim() || DEFAULT_STUDENT_NAME;
  try {
    localStorage.setItem(STUDENT_NAME_STORAGE_KEY, cleaned);
    window.dispatchEvent(new Event('santri313:progress-updated'));
  } catch {
    // ignore
  }
  return cleaned;
}

export interface EvaluateBadgesInput {
  score: number;
  total: number;
  subject: 'campuran' | ScienceDiscipline;
  level: EducationLevel;
  mode: 'practice' | 'exam';
  bySubject: Record<ScienceDiscipline, { correct: number; total: number }>;
  totalPerfectSessionsIncludingCurrent: number;
  timestamp?: number;
}

export function evaluatePerfectQuizBadges(input: EvaluateBadgesInput): {
  newlyUnlocked: AchievementBadgeDefinition[];
  allUnlocked: Partial<Record<AchievementBadgeId, UnlockedBadgeRecord>>;
} {
  const currentUnlocked = loadUnlockedBadges();
  const isPerfect = input.total > 0 && input.score === input.total;

  if (!isPerfect) {
    return { newlyUnlocked: [], allUnlocked: currentUnlocked };
  }

  const now = input.timestamp ?? Date.now();
  const dateLabel = new Date(now).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const earnedIds: AchievementBadgeId[] = ['perfect-first'];

  if (
    input.subject === 'biologi' ||
    (input.bySubject.biologi.total >= 2 &&
      input.bySubject.biologi.correct === input.bySubject.biologi.total)
  ) {
    earnedIds.push('perfect-biologi');
  }

  if (
    input.subject === 'kimia' ||
    (input.bySubject.kimia.total >= 2 &&
      input.bySubject.kimia.correct === input.bySubject.kimia.total)
  ) {
    earnedIds.push('perfect-kimia');
  }

  if (
    input.subject === 'fisika' ||
    (input.bySubject.fisika.total >= 2 &&
      input.bySubject.fisika.correct === input.bySubject.fisika.total)
  ) {
    earnedIds.push('perfect-fisika');
  }

  if (input.mode === 'exam') {
    earnedIds.push('perfect-exam');
  }

  if (input.level === 'olimpiade') {
    earnedIds.push('perfect-olimpiade');
  }

  if (input.totalPerfectSessionsIncludingCurrent >= 3) {
    earnedIds.push('perfect-hattrick');
  }

  if (input.totalPerfectSessionsIncludingCurrent >= 5) {
    earnedIds.push('perfect-master');
  }

  const nextUnlocked: Partial<Record<AchievementBadgeId, UnlockedBadgeRecord>> = {
    ...currentUnlocked,
  };
  const newlyUnlocked: AchievementBadgeDefinition[] = [];

  for (const id of earnedIds) {
    if (!nextUnlocked[id]) {
      nextUnlocked[id] = {
        badgeId: id,
        unlockedAt: now,
        dateLabel,
        subject: input.subject,
        level: input.level,
        score: input.score,
        total: input.total,
        mode: input.mode,
      };
      const def = ACHIEVEMENT_BADGES.find((b) => b.id === id);
      if (def) newlyUnlocked.push(def);
    }
  }

  try {
    localStorage.setItem(BADGES_STORAGE_KEY, JSON.stringify(nextUnlocked));
  } catch {
    // ignore storage errors
  }

  return { newlyUnlocked, allUnlocked: nextUnlocked };
}

export function formatSubjectLabel(s: 'campuran' | ScienceDiscipline): string {
  if (s === 'biologi') return 'Biologi';
  if (s === 'kimia') return 'Kimia';
  if (s === 'fisika') return 'Fisika';
  return 'Campuran IPA';
}

export function formatLevelLabel(l: EducationLevel): string {
  if (l === 'smp') return 'MTs / SMP';
  if (l === 'olimpiade') return 'KSM / OSN';
  return 'MA / SMA';
}

export interface CertificateDownloadParams {
  studentName: string;
  awardTitle: string;
  awardSubtitle: string;
  tierTitle: string;
  subjectLabel: string;
  levelLabel: string;
  scoreText: string;
  dateLabel: string;
  modeLabel?: string;
}

export function downloadVirtualAwardPdf(params: CertificateDownloadParams): void {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  // Warm parchment-ivory certificate canvas
  doc.setFillColor(250, 250, 249);
  doc.rect(0, 0, pageW, pageH, 'F');

  // Outer emerald frame
  doc.setDrawColor(4, 120, 87);
  doc.setLineWidth(3);
  doc.rect(28, 28, pageW - 56, pageH - 56);

  // Inner subtle amber/gold rule
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(1);
  doc.rect(38, 38, pageW - 76, pageH - 76);

  // Header institution line
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(4, 120, 87);
  doc.text('SANTRI313 GURU IPA VIRTUAL  ·  BIOLOGI · KIMIA · FISIKA', pageW / 2, 84, {
    align: 'center',
  });

  // Certificate main title
  doc.setFont('times', 'bold');
  doc.setFontSize(34);
  doc.setTextColor(15, 23, 42);
  doc.text('PIAGAM PENGHARGAAN VIRTUAL', pageW / 2, 134, { align: 'center' });

  // Horizontal decorative rule
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(1);
  doc.line(pageW / 2 - 150, 152, pageW / 2 + 150, 152);

  // Recipient intro
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(71, 85, 105);
  doc.text('Diberikan dengan penuh apresiasi kepada:', pageW / 2, 186, { align: 'center' });

  // Student Name
  doc.setFont('times', 'bold');
  doc.setFontSize(30);
  doc.setTextColor(6, 95, 70);
  doc.text(params.studentName || DEFAULT_STUDENT_NAME, pageW / 2, 232, { align: 'center' });

  // Honor Tier line
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(180, 83, 9);
  doc.text(`Gelar Kehormatan: ${params.tierTitle}`, pageW / 2, 258, { align: 'center' });

  // Award achievement description
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `Atas ketelitian dan penguasaan konsep dalam meraih lencana "${params.awardTitle}"`,
    pageW / 2,
    300,
    { align: 'center' }
  );
  doc.setFontSize(12);
  doc.setTextColor(71, 85, 105);
  doc.text(params.awardSubtitle, pageW / 2, 322, { align: 'center' });

  // Structured details strip
  const boxY = 352;
  const boxW = pageW - 180;
  const boxX = 90;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.8);
  doc.roundedRect(boxX, boxY, boxW, 64, 6, 6, 'FD');

  const col1 = boxX + boxW * 0.16;
  const col2 = boxX + boxW * 0.42;
  const col3 = boxX + boxW * 0.67;
  const col4 = boxX + boxW * 0.88;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Bidang Evaluasi', col1, boxY + 22, { align: 'center' });
  doc.text('Jenjang', col2, boxY + 22, { align: 'center' });
  doc.text('Skor Akhir', col3, boxY + 22, { align: 'center' });
  doc.text('Tanggal Diraih', col4, boxY + 22, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(
    params.modeLabel ? `${params.subjectLabel} (${params.modeLabel})` : params.subjectLabel,
    col1,
    boxY + 44,
    { align: 'center' }
  );
  doc.text(params.levelLabel, col2, boxY + 44, { align: 'center' });
  doc.setTextColor(4, 120, 87);
  doc.text(params.scoreText, col3, boxY + 44, { align: 'center' });
  doc.setTextColor(15, 23, 42);
  doc.text(params.dateLabel, col4, boxY + 44, { align: 'center' });

  // Signature & seal area
  const sigY = 485;
  doc.setDrawColor(148, 163, 184);
  doc.line(120, sigY, 290, sigY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(30, 41, 59);
  doc.text('Guru IPA Virtual Santri313', 205, sigY + 18, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Pendamping Sains Interaktif', 205, sigY + 33, { align: 'center' });

  // Vector seal emblem on the right
  const sealX = pageW - 185;
  const sealY = sigY - 12;
  doc.setDrawColor(217, 119, 6);
  doc.setFillColor(254, 243, 199);
  doc.setLineWidth(2);
  doc.circle(sealX, sealY, 34, 'FD');
  doc.setDrawColor(4, 120, 87);
  doc.setLineWidth(1);
  doc.circle(sealX, sealY, 27, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(4, 120, 87);
  doc.text('100%', sealX, sealY + 2, { align: 'center' });
  doc.setFontSize(7.5);
  doc.setTextColor(180, 83, 9);
  doc.text('SEMPURNA', sealX, sealY + 13, { align: 'center' });

  const safeSlug = params.awardTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`piagam-${safeSlug || 'penghargaan'}-santri313.pdf`);
}
