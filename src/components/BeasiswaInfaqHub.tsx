import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Calculator,
  CheckCircle2,
  Download,
  GraduationCap,
  HandHeart,
  Loader2,
  MessageSquareText,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { EducationLevel } from '../data/scienceCurriculum';
import {
  ACHIEVEMENT_BADGES,
  loadStudentName,
  loadUnlockedBadges,
  saveStudentName,
} from '../data/achievements';

interface BeasiswaInfaqHubProps {
  isDark: boolean;
  onScrollToQuiz: () => void;
}

type HubTab = 'beasiswa' | 'infaq' | 'kalkulator';
type ScholarshipTrack = 'prestasi' | 'ketekunan' | 'keringanan';
type AllocationMode = 'cerdas' | 'kustom' | 'fokus';
type InfaqFrequency = 'sekali' | 'jumat' | 'bulanan';

interface ScholarshipEvaluation {
  statusRekomendasi: string;
  prioritasDukungan: string;
  analisisKekuatan: string;
  rencanaTindakLanjut: string[];
  pesanPembina: string;
}

interface ScholarshipApplicationRecord {
  id: string;
  createdAt: number;
  dateLabel: string;
  studentName: string;
  schoolName: string;
  level: EducationLevel;
  track: ScholarshipTrack;
  focusSubject: string;
  essay: string;
  snapshotStats: {
    sessions: number;
    avgPercentage: number;
    perfectSessions: number;
    unlockedBadges: number;
    masteredFlashcards: number;
  };
  evaluation: ScholarshipEvaluation;
}

interface InfaqPledgeRecord {
  id: string;
  refCode: string;
  createdAt: number;
  dateLabel: string;
  donorName: string;
  amount: number;
  frequency: InfaqFrequency;
  mode: AllocationMode;
  prayerNote: string;
  breakdown: Array<{
    id: string;
    label: string;
    percent: number;
    amount: number;
  }>;
}

const SCHOLARSHIP_APPS_KEY = 'santri313_scholarship_apps_v1';
const INFAQ_PLEDGES_KEY = 'santri313_infaq_pledges_v1';
const QUIZ_HISTORY_KEY = 'santri313_quiz_history_v1';
const SRS_STORAGE_KEY = 'santri313_flashcards_srs_v1';

const IMPACT_PILLARS = [
  {
    id: 'beasiswa-spp',
    label: 'Beasiswa SPP & Kitab',
    shortLabel: 'SPP & Kitab',
    defaultWeight: 40,
    color: '#059669',
    unitCost: 150000,
    unitLabel: 'subsidi bulanan',
  },
  {
    id: 'alat-lab',
    label: 'Alat Praktikum IPA',
    shortLabel: 'Alat Lab',
    defaultWeight: 30,
    color: '#0284C7',
    unitCost: 50000,
    unitLabel: 'kit praktikum',
  },
  {
    id: 'pembinaan-ksm',
    label: 'Pembinaan KSM & OSN',
    shortLabel: 'KSM / OSN',
    defaultWeight: 20,
    color: '#D97706',
    unitCost: 100000,
    unitLabel: 'sesi intensif',
  },
  {
    id: 'wakaf-modul',
    label: 'Wakaf Buku & Modul Sains',
    shortLabel: 'Modul IPA',
    defaultWeight: 10,
    color: '#4F46E5',
    unitCost: 75000,
    unitLabel: 'paket buku',
  },
] as const;

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.round(amount)));
}

function trackTitle(track: ScholarshipTrack): string {
  if (track === 'ketekunan') return 'Beasiswa Ketekunan & Hafalan';
  if (track === 'keringanan') return 'Beasiswa Keringanan Pendidikan';
  return 'Beasiswa Sains KSM / OSN';
}

function freqLabel(freq: InfaqFrequency): string {
  if (freq === 'jumat') return 'Infaq Pekan Jumat';
  if (freq === 'bulanan') return 'Infaq Rutin Bulanan';
  return 'Sekali Tunai';
}

function downloadScholarshipPdf(record: ScholarshipApplicationRecord): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 48;
  const maxW = pageW - margin * 2;
  let y = 56;

  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, pageW, 108, 'F');
  doc.setDrawColor(5, 150, 105);
  doc.setLineWidth(2);
  doc.line(margin, 108, pageW - margin, 108);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(4, 120, 87);
  doc.text('SANTRI313 · PROGRAM BEASISWA PENDIDIKAN SAINS', margin, 42);

  doc.setFont('times', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text('Dokumen Pengajuan & Evaluasi Beasiswa Cerdas', margin, 68);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`ID Berkas: ${record.id}   ·   Tanggal: ${record.dateLabel}`, margin, 88);

  y = 136;

  const drawRow = (label: string, val: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(label, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(val, margin + 150, y);
    y += 18;
  };

  drawRow('Nama Santri', record.studentName);
  drawRow('Asal Madrasah / Pondok', record.schoolName || '-');
  drawRow(
    'Jenjang / Bidang IPA',
    `${record.level.toUpperCase()} · ${record.focusSubject}`
  );
  drawRow('Jalur Beasiswa', trackTitle(record.track));
  drawRow('Status Rekomendasi', record.evaluation.statusRekomendasi);
  drawRow('Prioritas Dukungan', record.evaluation.prioritasDukungan);

  y += 10;
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, y, maxW, 54, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(4, 120, 87);
  doc.text('REKAM BELAJAR NYATA SANTRI313', margin + 14, y + 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text(
    `Sesi Kuis: ${record.snapshotStats.sessions}   ·   Rata-rata Skor: ${record.snapshotStats.avgPercentage}%   ·   Skor 100%: ${record.snapshotStats.perfectSessions}x   ·   Lencana: ${record.snapshotStats.unlockedBadges}   ·   Flashcard Dikuasai: ${record.snapshotStats.masteredFlashcards}`,
    margin + 14,
    y + 38
  );
  y += 74;

  const drawBlock = (heading: string, body: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(heading, margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(body, maxW) as string[];
    doc.text(lines, margin, y);
    y += lines.length * 14 + 14;
  };

  drawBlock('Analisis Kekuatan & Motivasi', record.evaluation.analisisKekuatan);

  if (record.evaluation.rencanaTindakLanjut.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Rencana Tindak Lanjut Pembinaan', margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    record.evaluation.rencanaTindakLanjut.forEach((step, idx) => {
      const lines = doc.splitTextToSize(`${idx + 1}. ${step}`, maxW) as string[];
      doc.text(lines, margin, y);
      y += lines.length * 14 + 6;
    });
    y += 8;
  }

  drawBlock('Catatan Dewan Pembina Santri313', record.evaluation.pesanPembina);

  doc.save(`pengajuan-beasiswa-${record.studentName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}

function downloadInfaqReceiptPdf(pledge: InfaqPledgeRecord): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 48;
  const maxW = pageW - margin * 2;
  let y = 56;

  doc.setFillColor(240, 253, 244);
  doc.rect(0, 0, pageW, 110, 'F');
  doc.setDrawColor(4, 120, 87);
  doc.setLineWidth(2);
  doc.line(margin, 110, pageW - margin, 110);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(4, 120, 87);
  doc.text('SANTRI313 AMANAH  ·  SHODAQOH & INFAQ CERDAS PENDIDIKAN', margin, 42);

  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42);
  doc.text('Tanda Bukti Ikrar & Rencana Alokasi Infaq', margin, 70);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`No. Referensi: ${pledge.refCode}   ·   Dicatat: ${pledge.dateLabel}`, margin, 90);

  y = 140;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Nama Munfiq / Donatur:', margin, y);
  doc.setTextColor(15, 23, 42);
  doc.text(pledge.donorName, margin + 165, y);
  y += 20;

  doc.setTextColor(71, 85, 105);
  doc.text('Nominal Ikrar:', margin, y);
  doc.setFontSize(13);
  doc.setTextColor(4, 120, 87);
  doc.text(`${formatRupiah(pledge.amount)} (${freqLabel(pledge.frequency)})`, margin + 165, y);
  y += 24;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Rincian Alokasi Cerdas Lintas Pos Amanah', margin, y);
  y += 16;

  pledge.breakdown.forEach((row) => {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, y, maxW, 34, 4, 4, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text(`${row.label} (${row.percent}%)`, margin + 12, y + 21);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(4, 120, 87);
    doc.text(formatRupiah(row.amount), pageW - margin - 12, y + 21, { align: 'right' });
    y += 42;
  });

  if (pledge.prayerNote.trim()) {
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text('Niat & Doa Kebaikan:', margin, y);
    y += 16;
    doc.setFont('times', 'italic');
    doc.setFontSize(11);
    doc.setTextColor(51, 65, 85);
    const noteLines = doc.splitTextToSize(`"${pledge.prayerNote.trim()}"`, maxW) as string[];
    doc.text(noteLines, margin, y);
  }

  doc.save(`ikrar-infaq-${pledge.refCode.toLowerCase()}.pdf`);
}

interface AllocationTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: { label?: string; percent?: number; amount?: number } }>;
}

const AllocationTooltip: React.FC<AllocationTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <p className="font-semibold text-slate-900 dark:text-slate-100">{row.label}</p>
      <p className="mt-1 font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
        {formatRupiah(row.amount ?? 0)} ({row.percent ?? 0}%)
      </p>
    </div>
  );
};

export const BeasiswaInfaqHub: React.FC<BeasiswaInfaqHubProps> = ({
  isDark,
  onScrollToQuiz,
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>('beasiswa');
  const [syncTick, setSyncTick] = useState(0);

  useEffect(() => {
    const onSync = () => setSyncTick((t) => t + 1);
    window.addEventListener('santri313:progress-updated', onSync);
    return () => window.removeEventListener('santri313:progress-updated', onSync);
  }, []);

  // Real student learning telemetry from localStorage
  const learningStats = useMemo(() => {
    let sessions = 0;
    let perfectSessions = 0;
    let totalCorrect = 0;
    let totalQuestions = 0;
    let masteredFlashcards = 0;

    try {
      const rawHistory = localStorage.getItem(QUIZ_HISTORY_KEY);
      if (rawHistory) {
        const arr = JSON.parse(rawHistory);
        if (Array.isArray(arr)) {
          sessions = arr.length;
          arr.forEach((s) => {
            totalCorrect += Number(s?.score ?? 0);
            totalQuestions += Number(s?.total ?? 0);
            if (Number(s?.percentage ?? 0) === 100) perfectSessions += 1;
          });
        }
      }
    } catch {
      // ignore
    }

    try {
      const rawSrs = localStorage.getItem(SRS_STORAGE_KEY);
      if (rawSrs) {
        const srsMap = JSON.parse(rawSrs) as Record<
          string,
          { repetitions?: number; intervalDays?: number }
        >;
        if (srsMap && typeof srsMap === 'object') {
          Object.values(srsMap).forEach((p) => {
            if ((p?.repetitions ?? 0) >= 2 && (p?.intervalDays ?? 0) >= 6) {
              masteredFlashcards += 1;
            }
          });
        }
      }
    } catch {
      // ignore
    }

    const unlockedMap = loadUnlockedBadges();
    const unlockedBadges = ACHIEVEMENT_BADGES.filter((b) =>
      Boolean(unlockedMap[b.id])
    ).length;
    const avgPercentage =
      totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

    return {
      sessions,
      perfectSessions,
      avgPercentage,
      unlockedBadges,
      masteredFlashcards,
    };
  }, [syncTick]);

  // --- TAB 1: SCHOLARSHIP APPLICATION STATE ---
  const [studentName, setStudentName] = useState<string>(() => loadStudentName());
  const [schoolName, setSchoolName] = useState<string>('');
  const [level, setLevel] = useState<EducationLevel>('sma');
  const [selectedTrack, setSelectedTrack] = useState<ScholarshipTrack>('prestasi');
  const [focusSubject, setFocusSubject] = useState<string>('IPA Terpadu');
  const [essay, setEssay] = useState<string>('');
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [applications, setApplications] = useState<ScholarshipApplicationRecord[]>(() => {
    try {
      const raw = localStorage.getItem(SCHOLARSHIP_APPS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    setStudentName(loadStudentName());
  }, [syncTick]);

  useEffect(() => {
    try {
      localStorage.setItem(SCHOLARSHIP_APPS_KEY, JSON.stringify(applications));
    } catch {
      // ignore
    }
  }, [applications]);

  const handleEvaluateScholarship = async (e: React.FormEvent) => {
    e.preventDefault();
    if (essay.trim().length < 10) {
      setEvalError('Tuliskan motivasi belajar atau kondisi pengajuan minimal 10 karakter.');
      return;
    }

    setIsEvaluating(true);
    setEvalError(null);
    const cleanedName = saveStudentName(studentName);

    try {
      const res = await fetch('/api/beasiswa/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: cleanedName,
          schoolName: schoolName.trim(),
          level,
          track: selectedTrack,
          focusSubject,
          essay: essay.trim(),
          stats: learningStats,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengevaluasi pengajuan beasiswa.');
      }

      const now = Date.now();
      const newRecord: ScholarshipApplicationRecord = {
        id: `BSW-${String(now).slice(-6)}`,
        createdAt: now,
        dateLabel: new Date(now).toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
        studentName: cleanedName,
        schoolName: schoolName.trim(),
        level,
        track: selectedTrack,
        focusSubject,
        essay: essay.trim(),
        snapshotStats: { ...learningStats },
        evaluation: data.evaluation as ScholarshipEvaluation,
      };

      setApplications((prev) => [newRecord, ...prev].slice(0, 15));
      setEssay('');
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Terjadi kendala evaluasi beasiswa.');
    } finally {
      setIsEvaluating(false);
    }
  };

  // --- TAB 2: SHODAQOH & INFAQ CERDAS STATE ---
  const [infaqAmount, setInfaqAmount] = useState<number>(100000);
  const [infaqFreq, setInfaqFreq] = useState<InfaqFrequency>('bulanan');
  const [allocMode, setAllocMode] = useState<AllocationMode>('cerdas');
  const [customWeights, setCustomWeights] = useState<Record<string, number>>({
    'beasiswa-spp': 40,
    'alat-lab': 30,
    'pembinaan-ksm': 20,
    'wakaf-modul': 10,
  });
  const [focusPillarId, setFocusPillarId] = useState<string>('beasiswa-spp');
  const [donorName, setDonorName] = useState<string>('Hamba Allah');
  const [prayerNote, setPrayerNote] = useState<string>('');
  const [pledgeSavedBanner, setPledgeSavedBanner] = useState<string | null>(null);

  const [pledges, setPledges] = useState<InfaqPledgeRecord[]>(() => {
    try {
      const raw = localStorage.getItem(INFAQ_PLEDGES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(INFAQ_PLEDGES_KEY, JSON.stringify(pledges));
    } catch {
      // ignore
    }
  }, [pledges]);

  const activeBreakdown = useMemo(() => {
    const safeAmount = Math.max(0, Math.round(infaqAmount));
    let rawPercents: Record<string, number> = {};

    if (allocMode === 'cerdas') {
      IMPACT_PILLARS.forEach((p) => {
        rawPercents[p.id] = p.defaultWeight;
      });
    } else if (allocMode === 'fokus') {
      IMPACT_PILLARS.forEach((p) => {
        rawPercents[p.id] = p.id === focusPillarId ? 100 : 0;
      });
    } else {
      const sum = IMPACT_PILLARS.reduce((acc, p) => acc + (customWeights[p.id] ?? 0), 0);
      if (sum <= 0) {
        IMPACT_PILLARS.forEach((p) => {
          rawPercents[p.id] = 25;
        });
      } else {
        IMPACT_PILLARS.forEach((p) => {
          rawPercents[p.id] = Math.round(((customWeights[p.id] ?? 0) / sum) * 100);
        });
      }
    }

    // Ensure exact 100% sum
    const ids = IMPACT_PILLARS.map((p) => p.id);
    const totalPct = ids.reduce((acc, id) => acc + rawPercents[id], 0);
    if (totalPct !== 100) {
      const adjustId =
        allocMode === 'fokus' ? focusPillarId : ids.find((id) => rawPercents[id] > 0) ?? ids[0];
      rawPercents[adjustId] = Math.max(0, rawPercents[adjustId] + (100 - totalPct));
    }

    return IMPACT_PILLARS.map((p) => {
      const pct = rawPercents[p.id];
      const allocatedAmount = Math.round((safeAmount * pct) / 100);
      return {
        id: p.id,
        label: p.label,
        shortLabel: p.shortLabel,
        color: p.color,
        percent: pct,
        amount: allocatedAmount,
        unitCost: p.unitCost,
        unitLabel: p.unitLabel,
        impactUnits: allocatedAmount / p.unitCost,
      };
    });
  }, [infaqAmount, allocMode, customWeights, focusPillarId]);

  const totalRecordedPledgeSum = useMemo(
    () => pledges.reduce((acc, p) => acc + p.amount, 0),
    [pledges]
  );

  const handleRecordInfaqPledge = (e: React.FormEvent) => {
    e.preventDefault();
    if (infaqAmount < 5000) return;

    const now = Date.now();
    const record: InfaqPledgeRecord = {
      id: `infaq-${now}`,
      refCode: `INQ-${String(now).slice(-6)}`,
      createdAt: now,
      dateLabel: new Date(now).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      donorName: donorName.trim() || 'Hamba Allah',
      amount: Math.round(infaqAmount),
      frequency: infaqFreq,
      mode: allocMode,
      prayerNote: prayerNote.trim(),
      breakdown: activeBreakdown.map((b) => ({
        id: b.id,
        label: b.label,
        percent: b.percent,
        amount: b.amount,
      })),
    };

    setPledges((prev) => [record, ...prev].slice(0, 20));
    setPrayerNote('');
    setPledgeSavedBanner(`Ikrar ${record.refCode} berhasil dicatat.`);
    setTimeout(() => setPledgeSavedBanner(null), 3500);
  };

  // --- TAB 3: ZISWAF CALCULATOR & AI ADVISOR STATE ---
  const [calcMode, setCalcMode] = useState<'penghasilan' | 'maal'>('penghasilan');
  const [monthlyIncome, setMonthlyIncome] = useState<number>(2000000);
  const [sharePercent, setSharePercent] = useState<number>(5);
  const [netAssets, setNetAssets] = useState<number>(150000000);
  const [goldPricePerGram, setGoldPricePerGram] = useState<number>(1500000);

  const nisabMaal = goldPricePerGram * 85;
  const zakatMaalDue = netAssets >= nisabMaal ? Math.round(netAssets * 0.025) : 0;
  const monthlyInfaqCalc = Math.round((monthlyIncome * sharePercent) / 100);

  const [advisorPrompt, setAdvisorPrompt] = useState<string>('');
  const [advisorAnswer, setAdvisorAnswer] = useState<string>('');
  const [isAskingAdvisor, setIsAskingAdvisor] = useState<boolean>(false);
  const [advisorError, setAdvisorError] = useState<string | null>(null);

  const handleAskAdvisor = async (customQ?: string) => {
    const q = (customQ ?? advisorPrompt).trim();
    if (!q) return;

    setIsAskingAdvisor(true);
    setAdvisorError(null);
    if (customQ) setAdvisorPrompt(customQ);

    const contextSummary =
      calcMode === 'penghasilan'
        ? `Perencanaan Infaq penghasilan/uang saku ${formatRupiah(monthlyIncome)} dengan niat ${sharePercent}% (${formatRupiah(monthlyInfaqCalc)}/bulan).`
        : `Simulasi Zakat Maal harta bersih ${formatRupiah(netAssets)} dengan acuan nisab 85g emas (${formatRupiah(nisabMaal)}).`;

    try {
      const res = await fetch('/api/beasiswa/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, contextSummary }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menghubungi konsultan amanah.');
      }
      setAdvisorAnswer(data.answer || '');
    } catch (err) {
      setAdvisorError(err instanceof Error ? err.message : 'Gagal menghubungi konsultan.');
    } finally {
      setIsAskingAdvisor(false);
    }
  };

  const axisColor = isDark ? '#94a3b8' : '#475569';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';

  return (
    <section
      id="beasiswa-infaq"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8"
      aria-labelledby="beasiswa-infaq-heading"
    >
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        {/* SECTION HEADER */}
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
              Filantropi Pendidikan · Rekam Prestasi Nyata & Alokasi Transparan
            </p>
            <h2
              id="beasiswa-infaq-heading"
              className="mt-1 font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50"
            >
              Beasiswa, Shodaqoh & Infaq Cerdas Santri313
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Hubungkan capaian kuis dan lencana sains santri dengan jalur pengajuan beasiswa, atau
              rancang penyaluran shodaqoh & infaq pendidikan yang terukur langsung per pos kebutuhan.
            </p>
          </div>

          {/* 3-TAB SEGMENTED CONTROL */}
          <div
            role="tablist"
            aria-label="Pilih Layanan Beasiswa dan Infaq"
            className="inline-flex flex-wrap items-center gap-1 self-start rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/80"
          >
            <button
              role="tab"
              type="button"
              aria-selected={activeTab === 'beasiswa'}
              onClick={() => setActiveTab('beasiswa')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'beasiswa'
                  ? 'bg-white text-emerald-800 shadow-sm dark:bg-slate-900 dark:text-emerald-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" />
              Beasiswa Santri
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={activeTab === 'infaq'}
              onClick={() => setActiveTab('infaq')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'infaq'
                  ? 'bg-white text-amber-800 shadow-sm dark:bg-slate-900 dark:text-amber-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <HandHeart className="h-3.5 w-3.5" />
              Shodaqoh & Infaq
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={activeTab === 'kalkulator'}
              onClick={() => setActiveTab('kalkulator')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'kalkulator'
                  ? 'bg-white text-sky-800 shadow-sm dark:bg-slate-900 dark:text-sky-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Calculator className="h-3.5 w-3.5" />
              Kalkulator & Konsultan
            </button>
          </div>
        </div>

        {/* ================================================================ */}
        {/* TAB 1: BEASISWA PRESTASI & KERINGANAN SANTRI                     */}
        {/* ================================================================ */}
        {activeTab === 'beasiswa' && (
          <div className="mt-8 space-y-8">
            {/* 3 SCHOLARSHIP TRACKS LINKED TO REAL PROGRESS */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {[
                {
                  id: 'prestasi' as const,
                  title: 'Beasiswa Sains KSM / OSN',
                  kicker: 'Jalur Prestasi IPA',
                  benefit: 'Pembinaan olimpiade intensif + paket kitab & praktikum.',
                  requirementText: 'Acuan: ≥ 1 Lencana Skor 100% & rata-rata kuis ≥ 80%',
                  progressPct: Math.min(
                    100,
                    Math.round(
                      (Math.min(1, learningStats.unlockedBadges) * 50) +
                        (Math.min(80, learningStats.avgPercentage) / 80) * 50
                    )
                  ),
                  met:
                    learningStats.unlockedBadges >= 1 && learningStats.avgPercentage >= 80,
                },
                {
                  id: 'ketekunan' as const,
                  title: 'Beasiswa Ketekunan & Hafalan',
                  kicker: 'Jalur Istiqomah Belajar',
                  benefit: 'Subsidi modul IPA terpadu & akses penuh evaluasi.',
                  requirementText: 'Acuan: ≥ 3 sesi kuis selesai & ≥ 5 kartu flashcard dikuasai',
                  progressPct: Math.min(
                    100,
                    Math.round(
                      (Math.min(3, learningStats.sessions) / 3) * 50 +
                        (Math.min(5, learningStats.masteredFlashcards) / 5) * 50
                    )
                  ),
                  met:
                    learningStats.sessions >= 3 && learningStats.masteredFlashcards >= 5,
                },
                {
                  id: 'keringanan' as const,
                  title: 'Beasiswa Keringanan Pendidikan',
                  kicker: 'Jalur Yatim & Dhuafa Berprestasi',
                  benefit: 'Keringanan SPP bulanan, seragam, serta peralatan lab IPA.',
                  requirementText: 'Acuan: Aktif belajar & melengkapi esai kondisi + motivasi',
                  progressPct:
                    learningStats.sessions > 0
                      ? Math.min(100, 60 + learningStats.sessions * 10)
                      : 30,
                  met: learningStats.sessions >= 1,
                },
              ].map((track) => {
                const isSelected = selectedTrack === track.id;
                return (
                  <div
                    key={track.id}
                    className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/40 dark:border-emerald-500 dark:bg-emerald-950/20'
                        : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {track.kicker}
                        </span>
                        <span className="font-mono font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                          {track.progressPct}% Siap
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-50">
                        {track.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {track.benefit}
                      </p>
                      <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {track.requirementText}
                      </p>

                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className="h-full bg-emerald-600 transition-all duration-300 dark:bg-emerald-500"
                          style={{ width: `${track.progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-800">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                          track.met
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {track.met ? 'Kriteria Terpenuhi' : 'Terus Tingkatkan'}
                      </span>

                      <button
                        type="button"
                        onClick={() => setSelectedTrack(track.id)}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                          isSelected
                            ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {isSelected ? 'Jalur Dipilih' : 'Pilih Jalur'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* SCHOLARSHIP APPLICATION FORM & LIVE PORTFOLIOS */}
            <div className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-8 lg:grid-cols-12 dark:border-slate-800">
              {/* Left: Application Form (7 cols) */}
              <form
                onSubmit={handleEvaluateScholarship}
                className="space-y-4 lg:col-span-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                      Formulir Pengajuan & Evaluasi Kelayakan Cerdas
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Portofolio kuis dan lencana Anda di Santri313 disertakan otomatis saat
                      evaluasi.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onScrollToQuiz}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline whitespace-nowrap dark:text-emerald-400"
                  >
                    Tingkatkan Skor Kuis
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Live Snapshot Strip */}
                <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-950/60">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Rata-rata Kuis</span>
                    <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {learningStats.avgPercentage}%
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Skor 100%</span>
                    <p className="mt-0.5 font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                      {learningStats.perfectSessions}×
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Lencana</span>
                    <p className="mt-0.5 font-mono font-semibold text-amber-700 tabular-nums dark:text-amber-400">
                      {learningStats.unlockedBadges} / {ACHIEVEMENT_BADGES.length}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Hafalan SRS</span>
                    <p className="mt-0.5 font-mono font-semibold text-sky-700 tabular-nums dark:text-sky-400">
                      {learningStats.masteredFlashcards} kartu
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="bsw-student-name"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Nama Lengkap Santri
                    </label>
                    <input
                      id="bsw-student-name"
                      type="text"
                      required
                      maxLength={60}
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="bsw-school-name"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Asal Pesantren / Madrasah
                    </label>
                    <input
                      id="bsw-school-name"
                      type="text"
                      maxLength={80}
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      placeholder="Contoh: Pondok Pesantren / MA Santri313"
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="bsw-level"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Jenjang Pendidikan
                    </label>
                    <select
                      id="bsw-level"
                      value={level}
                      onChange={(e) => setLevel(e.target.value as EducationLevel)}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value="smp">MTs / SMP</option>
                      <option value="sma">MA / SMA</option>
                      <option value="olimpiade">Persiapan KSM / OSN</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="bsw-track"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Jalur Beasiswa
                    </label>
                    <select
                      id="bsw-track"
                      value={selectedTrack}
                      onChange={(e) => setSelectedTrack(e.target.value as ScholarshipTrack)}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value="prestasi">Prestasi Sains (KSM / OSN)</option>
                      <option value="ketekunan">Ketekunan & Hafalan</option>
                      <option value="keringanan">Keringanan Pendidikan</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="bsw-focus"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Fokus Bidang IPA
                    </label>
                    <select
                      id="bsw-focus"
                      value={focusSubject}
                      onChange={(e) => setFocusSubject(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value="IPA Terpadu">IPA Terpadu</option>
                      <option value="Biologi">Biologi</option>
                      <option value="Kimia">Kimia</option>
                      <option value="Fisika">Fisika</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="bsw-essay"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Motivasi Belajar, Kondisi, dan Rencana Kontribusi Ilmu
                  </label>
                  <textarea
                    id="bsw-essay"
                    rows={3}
                    value={essay}
                    onChange={(e) => setEssay(e.target.value)}
                    placeholder="Ceritakan target belajar IPA Anda, kebutuhan dukungan (kitab, alat lab, atau biaya SPP), serta rencana manfaat bagi pesantren..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                </div>

                {evalError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300"
                  >
                    {evalError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isEvaluating}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  {isEvaluating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Mengevaluasi Kelayakan...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Evaluasi Kelayakan & Buat Berkas Beasiswa
                    </>
                  )}
                </button>
              </form>

              {/* Right: Saved Applications & AI Evaluation Results (5 cols) */}
              <div className="lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                    Riwayat Pengajuan & Hasil Pembina
                  </h3>
                  <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {applications.length} berkas
                  </span>
                </div>

                {applications.length === 0 ? (
                  <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center dark:border-slate-800 dark:bg-slate-950/40">
                    <BookOpenCheck className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500" />
                    <p className="mt-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                      Belum ada berkas pengajuan tersimpan
                    </p>
                    <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Isi formulir di samping untuk memperoleh evaluasi kelayakan beasiswa beserta
                      rencana pembinaan dan berkas PDF resmi.
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 max-h-[460px] space-y-4 overflow-y-auto pr-1">
                    {applications.map((app) => (
                      <article
                        key={app.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50"
                      >
                        <div className="flex items-start justify-between gap-2 text-xs">
                          <div className="text-slate-500 dark:text-slate-400">
                            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                              {app.id}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span className="tabular-nums">{app.dateLabel}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setApplications((prev) => prev.filter((item) => item.id !== app.id))
                            }
                            aria-label={`Hapus berkas ${app.id}`}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-50">
                          {app.evaluation.statusRekomendasi} · {trackTitle(app.track)}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          Prioritas: {app.evaluation.prioritasDukungan}
                        </p>

                        <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {app.evaluation.analisisKekuatan}
                        </p>

                        {app.evaluation.rencanaTindakLanjut.length > 0 && (
                          <ul className="mt-2.5 space-y-1 border-t border-slate-200/70 pt-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                            {app.evaluation.rencanaTindakLanjut.map((step, idx) => (
                              <li key={idx}>
                                {idx + 1}. {step}
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-800">
                          <span className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                            Skor acuan: {app.snapshotStats.avgPercentage}% ·{' '}
                            {app.snapshotStats.unlockedBadges} lencana
                          </span>
                          <button
                            type="button"
                            onClick={() => downloadScholarshipPdf(app)}
                            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap dark:bg-emerald-700 dark:hover:bg-emerald-600"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Unduh Berkas PDF
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: SHODAQOH & INFAQ CERDAS                                   */}
        {/* ================================================================ */}
        {activeTab === 'infaq' && (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left Column: Amount, Smart Split & Chart (7 cols) */}
            <div className="space-y-6 lg:col-span-7">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Rancang Alokasi Shodaqoh & Infaq Pendidikan
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Pilih nominal serta pola penyaluran untuk melihat rincian dampak langsung bagi
                  kebutuhan belajar santri.
                </p>
              </div>

              {/* Nominal Presets & Custom Input */}
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {[25000, 50000, 100000, 250000, 500000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setInfaqAmount(preset)}
                      className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold tabular-nums whitespace-nowrap transition-colors ${
                        infaqAmount === preset
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {formatRupiah(preset)}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="infaq-custom-amount"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Nominal Kustom (Rp)
                    </label>
                    <input
                      id="infaq-custom-amount"
                      type="number"
                      min={5000}
                      step={5000}
                      value={infaqAmount}
                      onChange={(e) => setInfaqAmount(Math.max(0, Number(e.target.value)))}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="infaq-freq"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Frekuensi Niat Berbagi
                    </label>
                    <select
                      id="infaq-freq"
                      value={infaqFreq}
                      onChange={(e) => setInfaqFreq(e.target.value as InfaqFrequency)}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value="sekali">Sekali Tunai</option>
                      <option value="jumat">Infaq Pekan Jumat</option>
                      <option value="bulanan">Infaq Rutin Bulanan</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Smart Allocation Mode Selector */}
              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Strategi Alokasi Dana
                </span>
                <div className="mt-2 inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/80">
                  {(
                    [
                      { id: 'cerdas', label: 'Alokasi Otomatis Cerdas (40/30/20/10)' },
                      { id: 'kustom', label: 'Atur Bobot Sendiri' },
                      { id: 'fokus', label: 'Fokus 1 Pos Amanah' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setAllocMode(mode.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        allocMode === mode.id
                          ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                {allocMode === 'kustom' && (
                  <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-950/40">
                    {IMPACT_PILLARS.map((p) => (
                      <div key={p.id}>
                        <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                          <label htmlFor={`weight-${p.id}`}>{p.shortLabel}</label>
                          <span className="font-mono font-semibold tabular-nums">
                            {activeBreakdown.find((b) => b.id === p.id)?.percent ?? 0}%
                          </span>
                        </div>
                        <input
                          id={`weight-${p.id}`}
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={customWeights[p.id] ?? 0}
                          onChange={(e) =>
                            setCustomWeights((prev) => ({
                              ...prev,
                              [p.id]: Number(e.target.value),
                            }))
                          }
                          className="mt-1.5 w-full accent-emerald-600"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {allocMode === 'fokus' && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {IMPACT_PILLARS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setFocusPillarId(p.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          focusPillarId === p.id
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Recharts Breakdown BarChart */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Distribusi Nominal Lintas Pos Pendidikan
                  </h4>
                  <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                    Total: {formatRupiah(infaqAmount)}
                  </span>
                </div>
                <div className="mt-3 h-[210px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={activeBreakdown}
                      margin={{ top: 8, right: 12, left: 6, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                      <XAxis
                        dataKey="shortLabel"
                        tick={{ fill: axisColor, fontSize: 11 }}
                        axisLine={{ stroke: gridColor }}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(v) => `${Math.round(Number(v) / 1000)}rb`}
                        tick={{ fill: axisColor, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip content={<AllocationTooltip />} />
                      <Bar dataKey="amount" radius={[5, 5, 0, 0]} maxBarSize={44}>
                        {activeBreakdown.map((entry) => (
                          <Cell key={entry.id} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Exact Unit Impact Summary */}
                <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-slate-200 pt-3 sm:grid-cols-2 dark:border-slate-800">
                  {activeBreakdown.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-slate-600 dark:text-slate-300">
                        {item.shortLabel} ({item.percent}%)
                      </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                        {formatRupiah(item.amount)} · ~{item.impactUnits.toFixed(1)}{' '}
                        {item.unitLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Record Pledge & Ledger (5 cols) */}
            <div className="space-y-6 lg:col-span-5">
              <form
                onSubmit={handleRecordInfaqPledge}
                className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/50"
              >
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                    Catat Ikrar Shodaqoh & Infaq
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Simpan komitmen niat baik Anda dan cetak tanda bukti alokasi PDF.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="infaq-donor-name"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Nama Munfiq / Donatur
                  </label>
                  <input
                    id="infaq-donor-name"
                    type="text"
                    maxLength={60}
                    value={donorName}
                    onChange={(e) => setDonorName(e.target.value)}
                    placeholder="Contoh: Hamba Allah / Ahmad Fauzi"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="infaq-prayer-note"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Doa & Harapan Kebaikan (Opsional)
                  </label>
                  <textarea
                    id="infaq-prayer-note"
                    rows={2}
                    maxLength={240}
                    value={prayerNote}
                    onChange={(e) => setPrayerNote(e.target.value)}
                    placeholder="Semoga menjadi amal jariyah ilmu bagi para santri..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                </div>

                {pledgeSavedBanner && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    {pledgeSavedBanner}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={infaqAmount < 5000}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-amber-800 disabled:opacity-50 whitespace-nowrap dark:bg-amber-600 dark:hover:bg-amber-500"
                >
                  <HandHeart className="h-4 w-4" />
                  Catat Ikrar ({formatRupiah(infaqAmount)})
                </button>
              </form>

              {/* Recorded Pledges Ledger */}
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Catatan Ikrar Tersimpan
                  </span>
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                    Total: {formatRupiah(totalRecordedPledgeSum)}
                  </span>
                </div>

                {pledges.length === 0 ? (
                  <p className="mt-3 rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    Belum ada ikrar tercatat di perangkat ini.
                  </p>
                ) : (
                  <ul className="mt-3 max-h-[260px] space-y-2.5 overflow-y-auto pr-1">
                    {pledges.map((pl) => (
                      <li
                        key={pl.id}
                        className="rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {pl.donorName}
                          </span>
                          <span className="font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                            {formatRupiah(pl.amount)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                          {pl.refCode} · {pl.dateLabel} · {freqLabel(pl.frequency)}
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => downloadInfaqReceiptPdf(pl)}
                            className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline dark:text-sky-400"
                          >
                            <Download className="h-3 w-3" />
                            Unduh Bukti PDF
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPledges((prev) => prev.filter((item) => item.id !== pl.id))
                            }
                            aria-label={`Hapus catatan ${pl.refCode}`}
                            className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: KALKULATOR ZISWAF & KONSULTAN AMANAH (AI)                 */}
        {/* ================================================================ */}
        {activeTab === 'kalkulator' && (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left: Ziswaf & Infaq Calculator (6 cols) */}
            <div className="space-y-5 lg:col-span-6">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Kalkulator Infaq Penghasilan & Zakat Maal
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Hitung porsi berbagi dari penghasilan atau cek batas nisab emas 85 gram dengan
                  cepat.
                </p>
              </div>

              <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setCalcMode('penghasilan')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    calcMode === 'penghasilan'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  Infaq Penghasilan / Saku
                </button>
                <button
                  type="button"
                  onClick={() => setCalcMode('maal')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    calcMode === 'maal'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  Simulasi Zakat Maal (2,5%)
                </button>
              </div>

              {calcMode === 'penghasilan' ? (
                <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/50">
                  <div>
                    <label
                      htmlFor="calc-monthly-income"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Pemasukan atau Uang Saku Bulanan (Rp)
                    </label>
                    <input
                      id="calc-monthly-income"
                      type="number"
                      min={0}
                      step={50000}
                      value={monthlyIncome}
                      onChange={(e) => setMonthlyIncome(Math.max(0, Number(e.target.value)))}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                      <label htmlFor="calc-share-pct">Persentase Niat Infaq</label>
                      <span className="font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                        {sharePercent}%
                      </span>
                    </div>
                    <input
                      id="calc-share-pct"
                      type="range"
                      min={1}
                      max={20}
                      step={0.5}
                      value={sharePercent}
                      onChange={(e) => setSharePercent(Number(e.target.value))}
                      className="mt-2 w-full accent-emerald-600"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[2.5, 5, 10].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setSharePercent(pct)}
                          className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums ${
                            sharePercent === pct
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Estimasi per Bulan</span>
                      <p className="mt-0.5 font-mono text-lg font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                        {formatRupiah(monthlyInfaqCalc)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Akumulasi 1 Tahun</span>
                      <p className="mt-0.5 font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                        {formatRupiah(monthlyInfaqCalc * 12)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (monthlyInfaqCalc >= 5000) {
                        setInfaqAmount(monthlyInfaqCalc);
                        setInfaqFreq('bulanan');
                        setActiveTab('infaq');
                      }
                    }}
                    disabled={monthlyInfaqCalc < 5000}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap dark:bg-emerald-700 dark:hover:bg-emerald-600"
                  >
                    Terapkan {formatRupiah(monthlyInfaqCalc)} ke Form Infaq
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/50">
                  <div>
                    <label
                      htmlFor="calc-net-assets"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Total Tabungan / Harta Bersih Tersimpan ≥ 1 Tahun (Rp)
                    </label>
                    <input
                      id="calc-net-assets"
                      type="number"
                      min={0}
                      step={1000000}
                      value={netAssets}
                      onChange={(e) => setNetAssets(Math.max(0, Number(e.target.value)))}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="calc-gold-price"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Harga Acuan Emas per Gram (Rp) · Nisab 85 gram ={' '}
                      <span className="font-mono font-semibold tabular-nums">
                        {formatRupiah(nisabMaal)}
                      </span>
                    </label>
                    <input
                      id="calc-gold-price"
                      type="number"
                      min={500000}
                      step={25000}
                      value={goldPricePerGram}
                      onChange={(e) => setGoldPricePerGram(Math.max(100000, Number(e.target.value)))}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div className="border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
                    {netAssets >= nisabMaal ? (
                      <>
                        <p className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" />
                          Mencapai Nisab — Kewajiban Zakat Maal 2,5%
                        </p>
                        <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums dark:text-slate-50">
                          {formatRupiah(zakatMaalDue)}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="inline-flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400">
                          <Award className="h-4 w-4" />
                          Belum Mencapai Nisab 85g Emas
                        </p>
                        <p className="mt-1 text-slate-600 dark:text-slate-300">
                          Belum terkena kewajiban zakat maal, namun sangat dianjurkan menyalurkan
                          shodaqoh atau infaq sukarela sesuai kemampuan.
                        </p>
                      </>
                    )}
                  </div>

                  {zakatMaalDue >= 5000 && (
                    <button
                      type="button"
                      onClick={() => {
                        setInfaqAmount(zakatMaalDue);
                        setInfaqFreq('sekali');
                        setActiveTab('infaq');
                      }}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap dark:bg-emerald-700 dark:hover:bg-emerald-600"
                    >
                      Rencanakan Penyaluran {formatRupiah(zakatMaalDue)}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Right: Konsultan Amanah AI (6 cols) */}
            <div className="flex flex-col justify-between space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5 lg:col-span-6 dark:border-slate-800 dark:bg-slate-950/50">
              <div>
                <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-50">
                  <MessageSquareText className="h-4 w-4 text-sky-700 dark:text-sky-400" />
                  Konsultan Amanah Beasiswa & Shodaqoh (AI)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Tanyakan adab sedekah, strategi menyisihkan uang saku santri, perbedaan pos zakat
                  dan infaq pendidikan, atau cara menyusun esai beasiswa.
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {[
                    'Tips membiasakan infaq rutin dari uang saku santri',
                    'Perbedaan zakat maal, infaq, dan wakaf alat lab IPA',
                    'Cara menulis esai beasiswa sains yang kuat',
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => void handleAskAdvisor(sample)}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-left text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {sample}
                    </button>
                  ))}
                </div>

                {advisorError && (
                  <div
                    role="alert"
                    className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300"
                  >
                    {advisorError}
                  </div>
                )}

                {advisorAnswer && (
                  <div className="mt-4 max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white p-4 text-xs leading-relaxed whitespace-pre-wrap text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                    {advisorAnswer}
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={advisorPrompt}
                  onChange={(e) => setAdvisorPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleAskAdvisor();
                    }
                  }}
                  placeholder="Tulis pertanyaan seputar infaq, shodaqoh, atau beasiswa..."
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
                <button
                  type="button"
                  disabled={isAskingAdvisor || !advisorPrompt.trim()}
                  onClick={() => void handleAskAdvisor()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-sky-600 dark:hover:bg-sky-500"
                >
                  {isAskingAdvisor ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Tanya
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
