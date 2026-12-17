import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  EducationLevel,
  SCIENCE_TOPICS,
  ScienceTopic,
  SubjectId,
} from '../data/scienceCurriculum';
import { GlossaryEntry, SCIENCE_GLOSSARY } from '../data/scienceGlossary';
import {
  ACHIEVEMENT_BADGES,
  AchievementBadgeDefinition,
  AchievementBadgeId,
  BADGES_STORAGE_KEY,
  downloadVirtualAwardPdf,
  formatLevelLabel,
  formatSubjectLabel,
  getHonorTier,
  loadStudentName,
  loadUnlockedBadges,
  saveStudentName,
  UnlockedBadgeRecord,
} from '../data/achievements';
import { BadgeEmblem } from './BadgeEmblem';

interface ProgressAnalyticsDashboardProps {
  isDark: boolean;
  customTopics: ScienceTopic[];
  onScrollToQuiz: () => void;
  onScrollToFlashcards: () => void;
}

type ScienceDiscipline = 'biologi' | 'kimia' | 'fisika';

interface QuizSessionRecord {
  id: string;
  timestamp: number;
  dateLabel: string;
  subject: 'campuran' | ScienceDiscipline;
  level: EducationLevel;
  score: number;
  total: number;
  percentage: number;
  bySubject: Record<ScienceDiscipline, { correct: number; total: number }>;
}

interface TopicMasteryRecord {
  subject: ScienceDiscipline;
  topic: string;
  correct: number;
  total: number;
}

interface CardSrsProgress {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: number;
  lastReviewedAt: number;
  totalReviews: number;
}

const QUIZ_HISTORY_KEY = 'santri313_quiz_history_v1';
const QUIZ_STATS_KEY = 'santri313_ipa_quiz_stats_v1';
const TOPIC_MASTERY_KEY = 'santri313_topic_mastery_v1';
const SRS_STORAGE_KEY = 'santri313_flashcards_srs_v1';
const BOOKMARKS_STORAGE_KEY = 'santri313_bookmarked_topics_v1';
const CUSTOM_GLOSSARY_KEY = 'santri313_custom_glossary_v1';

interface TooltipPayloadEntry {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
}

const QuizTrendTooltip: React.FC<{
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
}> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload as
    | {
        dateLabel?: string;
        subjectLabel?: string;
        scoreText?: string;
        percentage?: number;
        cumulativeAvg?: number;
      }
    | undefined;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <p className="font-semibold text-slate-900 dark:text-slate-100">
        {label} · {row?.dateLabel ?? ''}
      </p>
      <p className="mt-0.5 text-slate-500 dark:text-slate-400">
        {row?.subjectLabel} ({row?.scoreText})
      </p>
      <div className="mt-2 space-y-1 border-t border-slate-100 pt-1.5 dark:border-slate-800">
        <div className="flex items-center justify-between gap-4">
          <span className="text-emerald-700 dark:text-emerald-400">Skor Sesi</span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {row?.percentage ?? 0}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-sky-700 dark:text-sky-400">Rata-Rata Kumulatif</span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {row?.cumulativeAvg ?? 0}%
          </span>
        </div>
      </div>
    </div>
  );
};

const SubjectMasteryTooltip: React.FC<{
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
}> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <p className="font-semibold text-slate-900 dark:text-slate-100">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="text-slate-600 dark:text-slate-300">{entry.name}</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {entry.value}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ProgressAnalyticsDashboard: React.FC<ProgressAnalyticsDashboardProps> = ({
  isDark,
  customTopics,
  onScrollToQuiz,
  onScrollToFlashcards,
}) => {
  const [refreshTick, setRefreshTick] = useState(0);
  const [topicFilter, setTopicFilter] = useState<SubjectId>('semua');
  const [badgeFilter, setBadgeFilter] = useState<'semua' | 'diraih' | 'terkunci'>('semua');
  const [confirmClearQuiz, setConfirmClearQuiz] = useState(false);
  const [studentName, setStudentName] = useState<string>(() => loadStudentName());
  const [previewBadge, setPreviewBadge] = useState<{
    badge: AchievementBadgeDefinition;
    record: UnlockedBadgeRecord;
  } | null>(null);

  useEffect(() => {
    const handleSync = () => setRefreshTick((t) => t + 1);
    window.addEventListener('santri313:progress-updated', handleSync);
    window.addEventListener('santri313:glossary-updated', handleSync);
    return () => {
      window.removeEventListener('santri313:progress-updated', handleSync);
      window.removeEventListener('santri313:glossary-updated', handleSync);
    };
  }, []);

  const snapshot = useMemo(() => {
    let quizHistory: QuizSessionRecord[] = [];
    let topicMap: Record<string, TopicMasteryRecord> = {};
    let srsMap: Record<string, CardSrsProgress> = {};
    let bookmarkCount = 0;
    let customGlossary: GlossaryEntry[] = [];
    const unlockedBadges = loadUnlockedBadges();

    try {
      const rawHistory = localStorage.getItem(QUIZ_HISTORY_KEY);
      if (rawHistory) {
        const parsed = JSON.parse(rawHistory);
        if (Array.isArray(parsed)) quizHistory = parsed;
      }
    } catch {
      // ignore
    }

    try {
      const rawTopics = localStorage.getItem(TOPIC_MASTERY_KEY);
      if (rawTopics) {
        const parsed = JSON.parse(rawTopics);
        if (parsed && typeof parsed === 'object') topicMap = parsed;
      }
    } catch {
      // ignore
    }

    try {
      const rawSrs = localStorage.getItem(SRS_STORAGE_KEY);
      if (rawSrs) {
        const parsed = JSON.parse(rawSrs);
        if (parsed && typeof parsed === 'object') srsMap = parsed;
      }
    } catch {
      // ignore
    }

    try {
      const rawBookmarks = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
      if (rawBookmarks) {
        const parsed = JSON.parse(rawBookmarks);
        if (Array.isArray(parsed)) bookmarkCount = parsed.length;
      }
    } catch {
      // ignore
    }

    try {
      const rawGloss = localStorage.getItem(CUSTOM_GLOSSARY_KEY);
      if (rawGloss) {
        const parsed = JSON.parse(rawGloss);
        if (Array.isArray(parsed)) customGlossary = parsed;
      }
    } catch {
      // ignore
    }

    return {
      quizHistory,
      topicMap,
      srsMap,
      bookmarkCount,
      customGlossary,
      unlockedBadges,
    };
  }, [refreshTick, customTopics]);

  useEffect(() => {
    setStudentName(loadStudentName());
  }, [refreshTick]);

  const subjectDisplay = (s: 'campuran' | ScienceDiscipline) =>
    s === 'biologi'
      ? 'Biologi'
      : s === 'kimia'
      ? 'Kimia'
      : s === 'fisika'
      ? 'Fisika'
      : 'Campuran IPA';

  // Compute Quiz Trend Chart Series
  const quizTrendData = useMemo(() => {
    let runningCorrect = 0;
    let runningTotal = 0;
    return snapshot.quizHistory.map((session, idx) => {
      runningCorrect += session.score;
      runningTotal += session.total;
      const cumulativeAvg =
        runningTotal > 0 ? Math.round((runningCorrect / runningTotal) * 100) : 0;

      return {
        label: `Sesi ${idx + 1}`,
        dateLabel: session.dateLabel,
        subjectLabel: subjectDisplay(session.subject),
        scoreText: `${session.score}/${session.total}`,
        percentage: session.percentage,
        cumulativeAvg,
      };
    });
  }, [snapshot.quizHistory]);

  // Compute Quiz Totals
  const quizSummary = useMemo(() => {
    if (snapshot.quizHistory.length === 0) {
      return {
        sessions: 0,
        perfectSessions: 0,
        avgPercentage: null as number | null,
        totalCorrect: 0,
        totalQuestions: 0,
      };
    }
    const totalCorrect = snapshot.quizHistory.reduce((acc, s) => acc + s.score, 0);
    const totalQuestions = snapshot.quizHistory.reduce((acc, s) => acc + s.total, 0);
    const perfectSessions = snapshot.quizHistory.filter((s) => s.percentage === 100).length;
    const avgPercentage =
      totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

    return {
      sessions: snapshot.quizHistory.length,
      perfectSessions,
      avgPercentage,
      totalCorrect,
      totalQuestions,
    };
  }, [snapshot.quizHistory]);

  const honorTier = useMemo(
    () => getHonorTier(quizSummary.perfectSessions),
    [quizSummary.perfectSessions]
  );

  const unlockedCount = useMemo(
    () =>
      ACHIEVEMENT_BADGES.filter((b) => Boolean(snapshot.unlockedBadges[b.id])).length,
    [snapshot.unlockedBadges]
  );

  const filteredBadges = useMemo(() => {
    return ACHIEVEMENT_BADGES.filter((b) => {
      const unlocked = Boolean(snapshot.unlockedBadges[b.id]);
      if (badgeFilter === 'diraih') return unlocked;
      if (badgeFilter === 'terkunci') return !unlocked;
      return true;
    });
  }, [snapshot.unlockedBadges, badgeFilter]);

  const latestPerfectSession = useMemo(() => {
    const perfects = snapshot.quizHistory.filter((s) => s.percentage === 100);
    return perfects.length > 0 ? perfects[perfects.length - 1] : null;
  }, [snapshot.quizHistory]);

  // Compute Per-Discipline Mastery (Quiz Accuracy + Flashcard Mastery)
  const disciplineData = useMemo(() => {
    const disciplines: ScienceDiscipline[] = ['biologi', 'kimia', 'fisika'];
    const allGlossary = [...snapshot.customGlossary, ...SCIENCE_GLOSSARY];
    const allCurriculum = [...customTopics, ...SCIENCE_TOPICS];

    return disciplines.map((disc) => {
      // Quiz stats for this discipline
      let quizCorrect = 0;
      let quizTotal = 0;
      snapshot.quizHistory.forEach((session) => {
        const sub = session.bySubject?.[disc];
        if (sub) {
          quizCorrect += sub.correct;
          quizTotal += sub.total;
        }
      });
      const quizAccuracy = quizTotal > 0 ? Math.round((quizCorrect / quizTotal) * 100) : 0;

      // Flashcard mastery for this discipline
      const discCardIds = [
        ...allGlossary.filter((g) => g.subject === disc).map((g) => `fc-gloss-${g.id}`),
        ...allCurriculum.filter((t) => t.subject === disc).map((t) => `fc-topic-${t.id}`),
      ];
      let masteredCards = 0;
      let reviewedCards = 0;
      discCardIds.forEach((id) => {
        const p = snapshot.srsMap[id];
        if (p && p.totalReviews > 0) reviewedCards += 1;
        if (p && p.repetitions >= 2 && p.intervalDays >= 6) masteredCards += 1;
      });
      const flashcardProgress =
        discCardIds.length > 0
          ? Math.round((masteredCards / discCardIds.length) * 100)
          : 0;

      return {
        discipline: disc,
        name: subjectDisplay(disc),
        quizAccuracy,
        quizCorrect,
        quizTotal,
        flashcardProgress,
        masteredCards,
        reviewedCards,
        totalCards: discCardIds.length,
      };
    });
  }, [snapshot, customTopics]);

  const totalFlashcards = disciplineData.reduce((acc, d) => acc + d.totalCards, 0);
  const totalMasteredFlashcards = disciplineData.reduce(
    (acc, d) => acc + d.masteredCards,
    0
  );

  const strongestDiscipline = useMemo(() => {
    const withQuiz = disciplineData.filter((d) => d.quizTotal > 0);
    if (withQuiz.length > 0) {
      const best = [...withQuiz].sort((a, b) => b.quizAccuracy - a.quizAccuracy)[0];
      return { name: best.name, detail: `${best.quizAccuracy}% akurasi kuis` };
    }
    const withCards = disciplineData.filter((d) => d.reviewedCards > 0);
    if (withCards.length > 0) {
      const best = [...withCards].sort((a, b) => b.reviewedCards - a.reviewedCards)[0];
      return { name: best.name, detail: `${best.reviewedCards} kartu diulas` };
    }
    return { name: 'Belum Diuji', detail: 'Selesaikan 1 kuis atau flashcard' };
  }, [disciplineData]);

  // Topic Mastery Rows
  const topicRows = useMemo(() => {
    const rows = Object.values(snapshot.topicMap).map((rec) => {
      const accuracy = rec.total > 0 ? Math.round((rec.correct / rec.total) * 100) : 0;
      return {
        ...rec,
        accuracy,
      };
    });

    return rows
      .filter((r) => topicFilter === 'semua' || r.subject === topicFilter)
      .sort((a, b) => b.accuracy - a.accuracy || b.total - a.total);
  }, [snapshot.topicMap, topicFilter]);

  const handleClearQuizTelemetry = () => {
    try {
      localStorage.removeItem(QUIZ_HISTORY_KEY);
      localStorage.removeItem(TOPIC_MASTERY_KEY);
      localStorage.removeItem(QUIZ_STATS_KEY);
      localStorage.removeItem(BADGES_STORAGE_KEY);
      window.dispatchEvent(new Event('santri313:progress-updated'));
    } catch {
      // ignore
    }
    setPreviewBadge(null);
    setConfirmClearQuiz(false);
  };

  const axisColor = isDark ? '#94a3b8' : '#475569';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';

  return (
    <section
      id="kemajuan-belajar"
      className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 lg:px-8"
      aria-labelledby="kemajuan-heading"
    >
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        {/* Section Header */}
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
              Analitik Pembelajaran Pribadi · Kuis Harian & Hafalan Sains
            </p>
            <h2
              id="kemajuan-heading"
              className="mt-1 font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50"
            >
              Statistik & Grafik Kemajuan Belajar
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!confirmClearQuiz ? (
              snapshot.quizHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClearQuiz(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Riwayat Kuis
                </button>
              )
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-rose-700 dark:text-rose-400">
                  Hapus riwayat skor & lencana?
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmClearQuiz(false)}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleClearQuizTelemetry}
                  className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Ya, Hapus
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 4-COLUMN KPI SUMMARY STRIP */}
        <div className="mt-6 grid grid-cols-1 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/70 sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Rata-Rata Skor Kuis
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-50">
              {quizSummary.avgPercentage !== null ? `${quizSummary.avgPercentage}%` : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-600 tabular-nums dark:text-slate-400">
              {quizSummary.sessions} paket · {quizSummary.perfectSessions} skor 100%
            </p>
          </div>

          <div className="p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Akurasi Jawaban Kuis
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
              {quizSummary.totalCorrect} / {quizSummary.totalQuestions}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Total soal terjawab benar
            </p>
          </div>

          <div className="p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Bidang Paling Menonjol
            </p>
            <p className="mt-1 font-serif text-2xl font-semibold text-slate-900 dark:text-slate-50">
              {strongestDiscipline.name}
            </p>
            <p className="mt-1 text-xs text-slate-600 tabular-nums dark:text-slate-400">
              {strongestDiscipline.detail}
            </p>
          </div>

          <div className="p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Hafalan & Materi Favorit
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-sky-700 tabular-nums dark:text-sky-400">
              {totalMasteredFlashcards} / {totalFlashcards}
            </p>
            <p className="mt-1 text-xs text-slate-600 tabular-nums dark:text-slate-400">
              Kartu dikuasai · {snapshot.bookmarkCount} materi favorit
            </p>
          </div>
        </div>

        {/* CHARTS ROW */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Chart 1: Quiz Average Score Trend */}
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-50">
                  <TrendingUp className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  Tren Skor & Rata-Rata Kuis Harian
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Perbandingan nilai setiap sesi dengan rata-rata kumulatif (%)
                </p>
              </div>
            </div>

            {quizTrendData.length === 0 ? (
              <div className="mt-4 flex h-[270px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center dark:border-slate-700 dark:bg-slate-800/40">
                <BarChart3 className="h-8 w-8 text-slate-400 dark:text-slate-500" />
                <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Belum ada riwayat kuis yang selesai
                </p>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Selesaikan minimal 1 paket soal di Kuis Cerdas Santri313 untuk melihat grafik
                  perkembangan skor rata-rata Anda di sini.
                </p>
                <button
                  type="button"
                  onClick={onScrollToQuiz}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                >
                  Kerjakan Kuis Sekarang
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="mt-4 h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={quizTrendData}
                    margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="quizScoreGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: axisColor, fontSize: 11 }}
                      axisLine={{ stroke: gridColor }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fill: axisColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<QuizTrendTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    <Area
                      type="monotone"
                      dataKey="percentage"
                      name="Skor Sesi (%)"
                      stroke="#059669"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#quizScoreGradient)"
                      activeDot={{ r: 5 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulativeAvg"
                      name="Rata-Rata Kumulatif (%)"
                      stroke="#0284c7"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      fillOpacity={0}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Chart 2: Biologi / Kimia / Fisika Mastery BarChart */}
          <div className="lg:col-span-5">
            <div>
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-50">
                <Award className="h-4 w-4 text-sky-700 dark:text-sky-400" />
                Penguasaan Bidang IPA (%)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Akurasi kuis & penguasaan flashcard per disiplin ilmu
              </p>
            </div>

            <div className="mt-4 h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={disciplineData}
                  margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                  barGap={6}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: axisColor, fontSize: 12 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    unit="%"
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<SubjectMasteryTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Bar
                    dataKey="quizAccuracy"
                    name="Akurasi Kuis (%)"
                    fill="#059669"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="flashcardProgress"
                    name="Hafalan Flashcard (%)"
                    fill="#0284c7"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* PER-TOPIC MASTERY BREAKDOWN TABLE */}
        <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Rincian Tingkat Penguasaan per Topik
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Akumulasi akurasi jawaban berdasarkan topik soal kuis Biologi, Kimia, dan Fisika
              </p>
            </div>

            <div
              role="group"
              aria-label="Filter rincian topik"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 self-start dark:border-slate-800 dark:bg-slate-800/80"
            >
              {(
                [
                  { id: 'semua', label: 'Semua' },
                  { id: 'biologi', label: 'Biologi' },
                  { id: 'kimia', label: 'Kimia' },
                  { id: 'fisika', label: 'Fisika' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTopicFilter(tab.id)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                    topicFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {topicRows.length === 0 ? (
            <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/40">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Belum ada rincian topik untuk kategori ini. Selesaikan kuis atau latih hafalan
                flashcard untuk mengisi peta penguasaan topik Anda.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onScrollToQuiz}
                  className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                >
                  Buka Kuis
                </button>
                <button
                  type="button"
                  onClick={onScrollToFlashcards}
                  className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Buka Flashcard
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-semibold">Bidang</th>
                    <th className="py-2.5 pr-4 font-semibold">Topik Sains</th>
                    <th className="py-2.5 pr-4 text-right font-semibold">Benar / Soal</th>
                    <th className="py-2.5 pr-4 text-right font-semibold">Penguasaan</th>
                    <th className="py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {topicRows.map((row) => {
                    const isStrong = row.accuracy >= 80;
                    const isGrowing = row.accuracy >= 50 && row.accuracy < 80;
                    return (
                      <tr key={`${row.subject}-${row.topic}`}>
                        <td className="py-3 pr-4 font-semibold whitespace-nowrap">
                          <span
                            className={
                              row.subject === 'biologi'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : row.subject === 'kimia'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-sky-700 dark:text-sky-400'
                            }
                          >
                            {subjectDisplay(row.subject)}
                          </span>
                        </td>
                        <td className="py-3 pr-4 font-medium text-slate-900 dark:text-slate-100">
                          {row.topic}
                        </td>
                        <td className="py-3 pr-4 text-right font-mono text-slate-700 tabular-nums dark:text-slate-300">
                          {row.correct} / {row.total}
                        </td>
                        <td className="py-3 pr-4 text-right font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                          {row.accuracy}%
                        </td>
                        <td className="py-3 whitespace-nowrap">
                          {isStrong ? (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Kuat
                            </span>
                          ) : isGrowing ? (
                            <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                              <Clock className="h-3.5 w-3.5" />
                              Berkembang
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-rose-400">
                              <AlertCircle className="h-3.5 w-3.5" />
                              Perlu Latihan
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ACHIEVEMENT BADGES & VIRTUAL AWARDS GALLERY */}
        <div
          id="lencana-prestasi"
          className="mt-8 border-t border-slate-200 pt-8 dark:border-slate-800"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                Penghargaan Skor Sempurna (100%) · {unlockedCount} / {ACHIEVEMENT_BADGES.length}{' '}
                Lencana Terbuka
              </p>
              <h3 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                Lencana Pencapaian & Penghargaan Virtual
              </h3>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Raih skor sempurna 100% di Kuis Harian (Mode Latihan maupun Simulasi Ujian) untuk
                membuka lencana kehormatan dan mengunduh Piagam Penghargaan PDF resmi Santri313.
              </p>
            </div>

            <div
              role="group"
              aria-label="Filter lencana pencapaian"
              className="inline-flex items-center gap-1 self-start rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/80"
            >
              {(
                [
                  { id: 'semua', label: `Semua (${ACHIEVEMENT_BADGES.length})` },
                  { id: 'diraih', label: `Diraih (${unlockedCount})` },
                  {
                    id: 'terkunci',
                    label: `Terkunci (${ACHIEVEMENT_BADGES.length - unlockedCount})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBadgeFilter(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                    badgeFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* VIRTUAL HONOR TIER & CERTIFICATE IDENTITY BAR */}
          <div className="mt-5 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-950/50">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-300">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>Gelar Kehormatan Virtual</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {quizSummary.perfectSessions}× Skor Sempurna
                  </span>
                </div>
                <p className="mt-0.5 font-serif text-lg font-semibold text-slate-900 dark:text-slate-50">
                  {honorTier.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {honorTier.nextThreshold !== null
                    ? `${honorTier.description} (${Math.max(
                        0,
                        honorTier.nextThreshold - quizSummary.perfectSessions
                      )} skor 100% lagi menuju tingkat berikutnya)`
                    : honorTier.description}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('beasiswa-infaq');
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Ajukan Beasiswa dengan Portofolio Prestasi Ini
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
              <div className="flex flex-col">
                <label
                  htmlFor="dashboard-student-name"
                  className="text-[11px] font-medium text-slate-500 dark:text-slate-400"
                >
                  Nama pada Piagam Virtual
                </label>
                <input
                  id="dashboard-student-name"
                  type="text"
                  maxLength={48}
                  value={studentName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setStudentName(val);
                    saveStudentName(val);
                  }}
                  placeholder="Nama Santri..."
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none sm:w-48 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <button
                type="button"
                disabled={quizSummary.perfectSessions === 0 && unlockedCount === 0}
                onClick={() => {
                  const firstUnlockedBadge = ACHIEVEMENT_BADGES.find(
                    (b) => snapshot.unlockedBadges[b.id]
                  );
                  const record = firstUnlockedBadge
                    ? snapshot.unlockedBadges[firstUnlockedBadge.id]
                    : undefined;
                  downloadVirtualAwardPdf({
                    studentName,
                    awardTitle: firstUnlockedBadge?.title ?? honorTier.title,
                    awardSubtitle:
                      firstUnlockedBadge?.criteria ??
                      'Menyelesaikan evaluasi sains Santri313 dengan skor sempurna 100%.',
                    tierTitle: honorTier.title,
                    subjectLabel: formatSubjectLabel(
                      record?.subject ?? latestPerfectSession?.subject ?? 'campuran'
                    ),
                    levelLabel: formatLevelLabel(
                      record?.level ?? latestPerfectSession?.level ?? 'sma'
                    ),
                    scoreText: record
                      ? `${record.score}/${record.total} (100%)`
                      : latestPerfectSession
                      ? `${latestPerfectSession.score}/${latestPerfectSession.total} (100%)`
                      : '100%',
                    dateLabel:
                      record?.dateLabel ??
                      new Date().toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      }),
                    modeLabel:
                      record?.mode === 'exam' ? 'Simulasi Ujian' : 'Mode Latihan',
                  });
                }}
                className="inline-flex items-center justify-center gap-1.5 self-end rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                <Download className="h-3.5 w-3.5" />
                Unduh Piagam Kehormatan
              </button>
            </div>
          </div>

          {/* 8-BADGE GRID */}
          {filteredBadges.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center dark:border-slate-700 dark:bg-slate-800/40">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {badgeFilter === 'diraih'
                  ? 'Belum ada lencana yang terbuka.'
                  : 'Seluruh lencana prestasi sudah Anda raih!'}
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-600 dark:text-slate-400">
                {badgeFilter === 'diraih'
                  ? 'Kerjakan Kuis Harian hingga meraih skor 100% untuk membuka lencana pertama Anda.'
                  : 'Pertahankan ketelitian belajar Anda atau tantang paket soal KSM / OSN dengan Guru AI.'}
              </p>
              <button
                type="button"
                onClick={onScrollToQuiz}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                Mulai Kuis Harian
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {filteredBadges.map((badge) => {
                const record = snapshot.unlockedBadges[badge.id as AchievementBadgeId];
                const isUnlocked = Boolean(record);
                return (
                  <article
                    key={badge.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                      isUnlocked
                        ? 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                        : 'border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <BadgeEmblem badge={badge} unlocked={isUnlocked} size="md" />
                        <span
                          className={`text-[11px] font-semibold tabular-nums ${
                            isUnlocked
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {isUnlocked && record ? `Diraih · ${record.dateLabel}` : 'Terkunci'}
                        </span>
                      </div>

                      <p className="mt-3 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {badge.categoryLabel} · {badge.subtitle}
                      </p>
                      <h4
                        className={`mt-0.5 text-sm font-semibold ${
                          isUnlocked
                            ? 'text-slate-900 dark:text-slate-50'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {badge.title}
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {badge.criteria}
                      </p>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                      {isUnlocked && record ? (
                        <button
                          type="button"
                          onClick={() => setPreviewBadge({ badge, record })}
                          className="inline-flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-900 hover:text-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-emerald-600 dark:hover:bg-emerald-700"
                        >
                          <span>Lihat Piagam Virtual</span>
                          <Award className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onScrollToQuiz}
                          className="inline-flex w-full items-center justify-between rounded-lg border border-dashed border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200"
                        >
                          <span>Kejar Skor 100%</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* VIRTUAL AWARD CERTIFICATE MODAL */}
      {previewBadge && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="piagam-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewBadge(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  Penghargaan Resmi Santri313 IPA
                </p>
                <h3
                  id="piagam-modal-title"
                  className="mt-0.5 font-serif text-xl font-semibold text-slate-900 dark:text-slate-50"
                >
                  Piagam Lencana: {previewBadge.badge.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBadge(null)}
                aria-label="Tutup piagam penghargaan"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Framed Certificate Preview */}
            <div className="mt-5 rounded-xl border-2 border-emerald-700/80 bg-stone-50 p-6 text-center dark:border-emerald-500/60 dark:bg-slate-950">
              <div className="rounded-lg border border-amber-500/60 px-5 py-6">
                <div className="flex justify-center">
                  <BadgeEmblem badge={previewBadge.badge} unlocked size="lg" />
                </div>
                <p className="mt-3 text-[11px] font-semibold tracking-wider text-emerald-700 dark:text-emerald-400">
                  SANTRI313 GURU IPA VIRTUAL
                </p>
                <h4 className="mt-1 font-serif text-2xl font-semibold text-slate-900 dark:text-slate-50">
                  Piagam Penghargaan Virtual
                </h4>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Diberikan kepada santri berprestasi:
                </p>
                <p className="mt-1 font-serif text-2xl font-semibold text-emerald-800 dark:text-emerald-300">
                  {studentName}
                </p>
                <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                  Gelar Kehormatan: {honorTier.title}
                </p>
                <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {previewBadge.badge.criteria}
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 text-xs sm:grid-cols-4 dark:border-slate-800">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Bidang</p>
                    <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                      {formatSubjectLabel(previewBadge.record.subject)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Jenjang</p>
                    <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                      {formatLevelLabel(previewBadge.record.level)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Skor Akhir</p>
                    <p className="mt-0.5 font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                      {previewBadge.record.score}/{previewBadge.record.total} (100%)
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Diraih</p>
                    <p className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {previewBadge.record.dateLabel}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="modal-student-name"
                  className="text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Ubah Nama:
                </label>
                <input
                  id="modal-student-name"
                  type="text"
                  maxLength={48}
                  value={studentName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setStudentName(val);
                    saveStudentName(val);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewBadge(null)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadVirtualAwardPdf({
                      studentName,
                      awardTitle: previewBadge.badge.title,
                      awardSubtitle: previewBadge.badge.criteria,
                      tierTitle: honorTier.title,
                      subjectLabel: formatSubjectLabel(previewBadge.record.subject),
                      levelLabel: formatLevelLabel(previewBadge.record.level),
                      scoreText: `${previewBadge.record.score}/${previewBadge.record.total} (100%)`,
                      dateLabel: previewBadge.record.dateLabel,
                      modeLabel:
                        previewBadge.record.mode === 'exam'
                          ? 'Simulasi Ujian'
                          : 'Mode Latihan',
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh Piagam PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
