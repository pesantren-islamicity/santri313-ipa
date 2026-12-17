import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Timer,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  EducationLevel,
  QuizQuestion,
  SCIENCE_TOPICS,
  ScienceTopic,
  STARTER_QUIZ_BANK,
  SubjectId,
} from '../data/scienceCurriculum';
import {
  AchievementBadgeDefinition,
  downloadVirtualAwardPdf,
  evaluatePerfectQuizBadges,
  formatLevelLabel,
  formatSubjectLabel,
  getHonorTier,
  loadStudentName,
  saveStudentName,
} from '../data/achievements';
import { BadgeEmblem } from './BadgeEmblem';

interface CurriculumAndQuizProps {
  customTopics: ScienceTopic[];
  onDeleteCustomTopic: (id: string) => void;
  externalQuizPayload: {
    questions: QuizQuestion[];
    subject: 'campuran' | 'biologi' | 'kimia' | 'fisika';
    level: EducationLevel;
    nonce: number;
  } | null;
  onAskTopicWithTutor: (prompt: string, subject: Exclude<SubjectId, 'semua'>) => void;
}

const QUIZ_STATS_KEY = 'santri313_ipa_quiz_stats_v1';
const BOOKMARKS_STORAGE_KEY = 'santri313_bookmarked_topics_v1';
const QUIZ_HISTORY_KEY = 'santri313_quiz_history_v1';
const TOPIC_MASTERY_KEY = 'santri313_topic_mastery_v1';

type TopicFilterId = SubjectId | 'favorit';
type ScienceDiscipline = 'biologi' | 'kimia' | 'fisika';
type QuizMode = 'practice' | 'exam';

function normalizeQuizSubject(raw: string): ScienceDiscipline {
  const lower = raw.toLowerCase();
  if (lower.includes('bio')) return 'biologi';
  if (lower.includes('kim')) return 'kimia';
  return 'fisika';
}

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const CurriculumAndQuiz: React.FC<CurriculumAndQuizProps> = ({
  customTopics,
  onDeleteCustomTopic,
  externalQuizPayload,
  onAskTopicWithTutor,
}) => {
  // Curriculum library state
  const [topicFilter, setTopicFilter] = useState<TopicFilterId>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedFormulaId, setCopiedFormulaId] = useState<string | null>(null);
  const [isFavoritesShelfOpen, setIsFavoritesShelfOpen] = useState(true);

  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((id): id is string => typeof id === 'string');
        }
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(bookmarkedIds));
      window.dispatchEvent(new Event('santri313:progress-updated'));
    } catch {
      // ignore storage errors
    }
  }, [bookmarkedIds]);

  const allTopics = useMemo(
    () => [...customTopics, ...SCIENCE_TOPICS],
    [customTopics]
  );

  const bookmarkedTopics = useMemo(() => {
    const byId = new Map(allTopics.map((topic) => [topic.id, topic]));
    return bookmarkedIds
      .map((id) => byId.get(id))
      .filter((topic): topic is ScienceTopic => Boolean(topic));
  }, [allTopics, bookmarkedIds]);

  const bookmarkedSet = useMemo(
    () => new Set(bookmarkedTopics.map((topic) => topic.id)),
    [bookmarkedTopics]
  );

  const toggleBookmark = (topicId: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(topicId)
        ? prev.filter((id) => id !== topicId)
        : [topicId, ...prev]
    );
  };

  const handleCopyFormula = async (topicId: string, formula: string) => {
    try {
      await navigator.clipboard.writeText(formula);
      setCopiedFormulaId(topicId);
      setTimeout(() => setCopiedFormulaId((cur) => (cur === topicId ? null : cur)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadFavoritesTxt = () => {
    if (bookmarkedTopics.length === 0) return;
    const lines: string[] = [
      'SANTRI313 GURU IPA VIRTUAL — MATERI & RUMUS FAVORIT',
      `Diekspor: ${new Date().toLocaleString('id-ID')}`,
      `Total Tersimpan: ${bookmarkedTopics.length} topik`,
      '================================================================',
      '',
    ];
    bookmarkedTopics.forEach((topic, idx) => {
      lines.push(
        `${idx + 1}. [${subjectDisplay(topic.subject).toUpperCase()} · ${levelDisplay(
          topic.level
        )}] ${topic.title}`
      );
      lines.push(`   Rumus / Prinsip : ${topic.formulaOrPrinciple}`);
      lines.push(`   Ringkasan       : ${topic.summary}`);
      topic.keyPoints.forEach((pt) => {
        lines.push(`   - ${pt}`);
      });
      lines.push('');
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ringkasan-rumus-favorit-santri313.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allTopics.filter((topic) => {
      const matchSubject =
        topicFilter === 'semua'
          ? true
          : topicFilter === 'favorit'
          ? bookmarkedSet.has(topic.id)
          : topic.subject === topicFilter;
      const matchQuery =
        !q ||
        topic.title.toLowerCase().includes(q) ||
        topic.summary.toLowerCase().includes(q) ||
        topic.formulaOrPrinciple.toLowerCase().includes(q);
      return matchSubject && matchQuery;
    });
  }, [allTopics, topicFilter, searchQuery, bookmarkedSet]);

  // Quiz state
  const [quizSubject, setQuizSubject] = useState<'campuran' | 'biologi' | 'kimia' | 'fisika'>('campuran');
  const [quizLevel, setQuizLevel] = useState<EducationLevel>('sma');
  const [questions, setQuestions] = useState<QuizQuestion[]>(STARTER_QUIZ_BANK);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [sessionAnswers, setSessionAnswers] = useState<
    Record<number, { subject: ScienceDiscipline; topic: string; correct: boolean }>
  >({});

  // Timed Exam Simulation state
  const [quizMode, setQuizMode] = useState<QuizMode>('practice');
  const [examDurationSec, setExamDurationSec] = useState<number>(300); // default 5 minutes
  const [examActive, setExamActive] = useState<boolean>(false);
  const [remainingSec, setRemainingSec] = useState<number>(300);
  const [examSelections, setExamSelections] = useState<Record<number, number>>({});
  const [examTimedOut, setExamTimedOut] = useState<boolean>(false);
  const [examElapsedSec, setExamElapsedSec] = useState<number>(0);
  const examSubmittedRef = useRef<boolean>(false);
  const finalizeExamRef = useRef<(timedOut: boolean) => void>(() => {});

  // Perfect-score Achievement & Virtual Award state
  const [newlyUnlockedBadges, setNewlyUnlockedBadges] = useState<AchievementBadgeDefinition[]>([]);
  const [studentName, setStudentName] = useState<string>(() => loadStudentName());
  const [lastPerfectAward, setLastPerfectAward] = useState<{
    score: number;
    total: number;
    subject: 'campuran' | ScienceDiscipline;
    level: EducationLevel;
    mode: QuizMode;
    dateLabel: string;
    tierTitle: string;
  } | null>(null);

  const [bestStats, setBestStats] = useState<{ completed: number; totalCorrect: number }>(() => {
    try {
      const saved = localStorage.getItem(QUIZ_STATS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return { completed: 0, totalCorrect: 0 };
  });

  useEffect(() => {
    const syncStats = () => {
      try {
        const saved = localStorage.getItem(QUIZ_STATS_KEY);
        if (saved) {
          setBestStats(JSON.parse(saved));
        } else {
          setBestStats({ completed: 0, totalCorrect: 0 });
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener('santri313:progress-updated', syncStats);
    return () => window.removeEventListener('santri313:progress-updated', syncStats);
  }, []);

  useEffect(() => {
    const syncStudentName = () => setStudentName(loadStudentName());
    window.addEventListener('santri313:progress-updated', syncStudentName);
    return () => window.removeEventListener('santri313:progress-updated', syncStudentName);
  }, []);

  useEffect(() => {
    if (externalQuizPayload && externalQuizPayload.questions.length > 0) {
      setQuizSubject(externalQuizPayload.subject);
      setQuizLevel(externalQuizPayload.level);
      setQuestions(externalQuizPayload.questions);
      setCurrentIdx(0);
      setSelectedOption(null);
      setScore(0);
      setSessionAnswers({});
      setQuizFinished(false);
      setQuizError(null);
      setExamActive(false);
      setExamSelections({});
      setExamTimedOut(false);
      setRemainingSec(examDurationSec);
      setNewlyUnlockedBadges([]);
      setLastPerfectAward(null);
      examSubmittedRef.current = false;
    }
  }, [externalQuizPayload, examDurationSec]);

  const currentQuestion = questions[currentIdx];

  const persistCompletedQuiz = (
    finalScore: number,
    answersMap: Record<number, { subject: ScienceDiscipline; topic: string; correct: boolean }>,
    modeUsed: QuizMode = quizMode,
    elapsedSecUsed: number = 0
  ) => {
    const updated = {
      completed: bestStats.completed + 1,
      totalCorrect: bestStats.totalCorrect + finalScore,
    };
    setBestStats(updated);
    try {
      localStorage.setItem(QUIZ_STATS_KEY, JSON.stringify(updated));

      const bySubject: Record<ScienceDiscipline, { correct: number; total: number }> = {
        biologi: { correct: 0, total: 0 },
        kimia: { correct: 0, total: 0 },
        fisika: { correct: 0, total: 0 },
      };

      const rawTopicMap = JSON.parse(
        localStorage.getItem(TOPIC_MASTERY_KEY) || '{}'
      ) as Record<
        string,
        { subject: ScienceDiscipline; topic: string; correct: number; total: number }
      >;

      questions.forEach((q, idx) => {
        const recorded = answersMap[idx];
        const subj = recorded?.subject ?? normalizeQuizSubject(q.subject);
        const topicName = (recorded?.topic ?? q.topic).trim() || 'Umum';
        const isCorrect = recorded?.correct ?? false;

        bySubject[subj].total += 1;
        if (isCorrect) bySubject[subj].correct += 1;

        const topicKey = `${subj}::${topicName.toLowerCase()}`;
        const prevTopic = rawTopicMap[topicKey] ?? {
          subject: subj,
          topic: topicName,
          correct: 0,
          total: 0,
        };
        rawTopicMap[topicKey] = {
          subject: subj,
          topic: prevTopic.topic,
          correct: prevTopic.correct + (isCorrect ? 1 : 0),
          total: prevTopic.total + 1,
        };
      });

      localStorage.setItem(TOPIC_MASTERY_KEY, JSON.stringify(rawTopicMap));

      const prevHistory = JSON.parse(
        localStorage.getItem(QUIZ_HISTORY_KEY) || '[]'
      ) as Array<Record<string, unknown>>;
      const now = Date.now();
      const totalQuestions = Math.max(1, questions.length);
      const percentage = Math.round((finalScore / totalQuestions) * 100);
      const nextEntry = {
        id: `quiz-${now}`,
        timestamp: now,
        dateLabel: new Date(now).toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
        }),
        subject: quizSubject,
        level: quizLevel,
        mode: modeUsed,
        elapsedSec: elapsedSecUsed,
        score: finalScore,
        total: totalQuestions,
        percentage,
        bySubject,
      };
      const nextHistory = [
        ...(Array.isArray(prevHistory) ? prevHistory : []),
        nextEntry,
      ].slice(-30);
      localStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(nextHistory));

      const totalPerfectSessions = nextHistory.filter(
        (item) => typeof item.percentage === 'number' && item.percentage === 100
      ).length;

      const { newlyUnlocked } = evaluatePerfectQuizBadges({
        score: finalScore,
        total: totalQuestions,
        subject: quizSubject,
        level: quizLevel,
        mode: modeUsed,
        bySubject,
        totalPerfectSessionsIncludingCurrent: totalPerfectSessions,
        timestamp: now,
      });

      setNewlyUnlockedBadges(newlyUnlocked);
      if (finalScore === totalQuestions && totalQuestions > 0) {
        setLastPerfectAward({
          score: finalScore,
          total: totalQuestions,
          subject: quizSubject,
          level: quizLevel,
          mode: modeUsed,
          dateLabel: new Date(now).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }),
          tierTitle: getHonorTier(totalPerfectSessions).title,
        });
      } else {
        setLastPerfectAward(null);
      }

      window.dispatchEvent(new Event('santri313:progress-updated'));
    } catch {
      // ignore storage errors
    }
  };

  const finalizeExam = (timedOut: boolean) => {
    if (examSubmittedRef.current) return;
    examSubmittedRef.current = true;

    let computedScore = 0;
    const answersMap: Record<
      number,
      { subject: ScienceDiscipline; topic: string; correct: boolean }
    > = {};

    questions.forEach((q, idx) => {
      const picked = examSelections[idx];
      const isCorrect = picked !== undefined && picked === q.correctIndex;
      if (isCorrect) computedScore += 1;
      answersMap[idx] = {
        subject: normalizeQuizSubject(q.subject),
        topic: q.topic,
        correct: isCorrect,
      };
    });

    const elapsed = timedOut ? examDurationSec : Math.max(1, examDurationSec - remainingSec);
    setExamElapsedSec(elapsed);
    setScore(computedScore);
    setSessionAnswers(answersMap);
    setExamTimedOut(timedOut);
    setExamActive(false);
    setQuizFinished(true);
    persistCompletedQuiz(computedScore, answersMap, 'exam', elapsed);
  };

  finalizeExamRef.current = finalizeExam;

  useEffect(() => {
    if (quizMode !== 'exam' || !examActive || quizFinished) return;
    const timerId = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          queueMicrotask(() => finalizeExamRef.current(true));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [quizMode, examActive, quizFinished]);

  const handleStartExam = () => {
    examSubmittedRef.current = false;
    setCurrentIdx(0);
    setSelectedOption(null);
    setScore(0);
    setSessionAnswers({});
    setExamSelections({});
    setExamTimedOut(false);
    setExamElapsedSec(0);
    setRemainingSec(examDurationSec);
    setNewlyUnlockedBadges([]);
    setLastPerfectAward(null);
    setQuizFinished(false);
    setExamActive(true);
  };

  const handleSwitchQuizMode = (nextMode: QuizMode) => {
    if (nextMode === quizMode) return;
    setQuizMode(nextMode);
    setCurrentIdx(0);
    setSelectedOption(null);
    setScore(0);
    setSessionAnswers({});
    setExamSelections({});
    setExamActive(false);
    setExamTimedOut(false);
    setRemainingSec(examDurationSec);
    setNewlyUnlockedBadges([]);
    setLastPerfectAward(null);
    setQuizFinished(false);
    examSubmittedRef.current = false;
  };

  const handleSelectOption = (optIdx: number) => {
    if (!currentQuestion) return;

    if (quizMode === 'exam') {
      if (!examActive || quizFinished) return;
      setExamSelections((prev) => ({
        ...prev,
        [currentIdx]: optIdx,
      }));
      return;
    }

    if (selectedOption !== null) return;
    setSelectedOption(optIdx);
    const isCorrect = optIdx === currentQuestion.correctIndex;
    if (isCorrect) {
      setScore((s) => s + 1);
    }
    setSessionAnswers((prev) => ({
      ...prev,
      [currentIdx]: {
        subject: normalizeQuizSubject(currentQuestion.subject),
        topic: currentQuestion.topic,
        correct: isCorrect,
      },
    }));
  };

  const handleNextQuestion = () => {
    if (currentIdx + 1 >= questions.length) {
      setQuizFinished(true);
      persistCompletedQuiz(score, sessionAnswers, 'practice', 0);
    } else {
      setCurrentIdx((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const handleGenerateNewQuiz = async () => {
    setIsGeneratingQuiz(true);
    setQuizError(null);
    try {
      const res = await fetch('/api/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: quizSubject,
          level: quizLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyusun soal kuis baru.');
      }
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        setQuestions(data.questions);
        setCurrentIdx(0);
        setSelectedOption(null);
        setScore(0);
        setSessionAnswers({});
        setExamSelections({});
        setExamActive(false);
        setExamTimedOut(false);
        setRemainingSec(examDurationSec);
        setNewlyUnlockedBadges([]);
        setLastPerfectAward(null);
        setQuizFinished(false);
        examSubmittedRef.current = false;
      } else {
        throw new Error('Format soal tidak lengkap. Silakan coba lagi.');
      }
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Gagal membuat kuis baru.');
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const subjectDisplay = (s: 'biologi' | 'kimia' | 'fisika') =>
    s === 'biologi' ? 'Biologi' : s === 'kimia' ? 'Kimia' : 'Fisika';

  const levelDisplay = (l: EducationLevel) =>
    l === 'smp' ? 'MTs / SMP' : l === 'olimpiade' ? 'KSM / OSN' : 'MA / SMA';

  return (
    <>
      {/* SECTION: MATERI & RUMUS */}
      <section
        id="materi-rumus"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8"
        aria-labelledby="materi-heading"
      >
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
              Bank Konsep Inti · Biologi, Kimia & Fisika
              {bookmarkedTopics.length > 0 && (
                <span className="tabular-nums">
                  {' '}
                  · {bookmarkedTopics.length} Favorit Tersimpan
                </span>
              )}
            </p>
            <h2
              id="materi-heading"
              className="mt-1 font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50"
            >
              Ringkasan Materi & Rumus Penting
            </h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari hukum, rumus, topik..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none sm:w-56 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
              />
            </div>

            <div
              role="group"
              aria-label="Filter Materi"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/80"
            >
              {(
                [
                  { id: 'semua', label: 'Semua' },
                  { id: 'favorit', label: `Favorit (${bookmarkedTopics.length})` },
                  { id: 'biologi', label: 'Biologi' },
                  { id: 'kimia', label: 'Kimia' },
                  { id: 'fisika', label: 'Fisika' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTopicFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                    topicFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {tab.id === 'favorit' && (
                    <Bookmark
                      className={`h-3.5 w-3.5 ${
                        bookmarkedTopics.length > 0
                          ? 'fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400'
                          : ''
                      }`}
                    />
                  )}
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* QUICK-ACCESS SAVED FAVORITES SHELF */}
        {bookmarkedTopics.length > 0 && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs">
                <Bookmark className="h-4 w-4 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400" />
                <span className="font-semibold text-slate-900 dark:text-slate-50">
                  Akses Cepat Materi & Rumus Favorit
                </span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-slate-500 tabular-nums dark:text-slate-400">
                  {bookmarkedTopics.length} topik tersimpan
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadFavoritesTxt}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh Ringkasan (.txt)
                </button>
                <button
                  type="button"
                  onClick={() => setIsFavoritesShelfOpen((prev) => !prev)}
                  aria-expanded={isFavoritesShelfOpen}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  {isFavoritesShelfOpen ? (
                    <>
                      Tutup
                      <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      Buka
                      <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {isFavoritesShelfOpen && (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {bookmarkedTopics.map((topic) => (
                  <li
                    key={topic.id}
                    className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span
                          className={`font-semibold ${
                            topic.subject === 'biologi'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : topic.subject === 'kimia'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-sky-700 dark:text-sky-400'
                          }`}
                        >
                          {subjectDisplay(topic.subject)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{levelDisplay(topic.level)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {topic.title}
                        </span>
                      </div>
                      <p className="mt-1 truncate font-mono text-xs text-slate-700 dark:text-slate-300">
                        {topic.formulaOrPrinciple}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyFormula(topic.id, topic.formulaOrPrinciple)
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        {copiedFormulaId === topic.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Salin Rumus
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onAskTopicWithTutor(topic.samplePrompt, topic.subject)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap dark:bg-emerald-700 dark:hover:bg-emerald-600"
                      >
                        Bedah
                        <ArrowRight className="h-3 w-3" />
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleBookmark(topic.id)}
                        title="Hapus dari favorit"
                        aria-label={`Hapus ${topic.title} dari favorit`}
                        className="rounded-md border border-slate-200 p-1.5 text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-500 dark:hover:border-rose-900/70 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {filteredTopics.length === 0 ? (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
            {topicFilter === 'favorit' && !searchQuery.trim() ? (
              <>
                <Bookmark className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500" />
                <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Belum ada materi atau rumus favorit yang disimpan.
                </p>
                <p className="mx-auto mt-1 max-w-md text-xs text-slate-600 dark:text-slate-400">
                  Klik tombol <strong>Simpan</strong> pada kartu materi Biologi, Kimia, atau Fisika
                  untuk mengakses rumus pentingnya kembali dengan cepat.
                </p>
                <button
                  type="button"
                  onClick={() => setTopicFilter('semua')}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                >
                  Lihat Semua Materi
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Topik "{searchQuery}" belum ada di daftar ini.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onAskTopicWithTutor(
                      `Tolong jelaskan materi lengkap dan rumus penting tentang: ${searchQuery}`,
                      topicFilter === 'semua' || topicFilter === 'favorit'
                        ? 'fisika'
                        : topicFilter
                    )
                  }
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                >
                  Tanyakan langsung ke Guru IPA
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredTopics.map((topic) => {
              const isBookmarked = bookmarkedSet.has(topic.id);
              const isCopied = copiedFormulaId === topic.id;
              return (
                <article
                  key={topic.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-semibold ${
                            topic.subject === 'biologi'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : topic.subject === 'kimia'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-sky-700 dark:text-sky-400'
                          }`}
                        >
                          {subjectDisplay(topic.subject)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{levelDisplay(topic.level)}</span>
                        {topic.id.startsWith('custom-') && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              Modul Buatan
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleBookmark(topic.id)}
                          aria-pressed={isBookmarked}
                          aria-label={
                            isBookmarked
                              ? `Hapus ${topic.title} dari favorit`
                              : `Simpan ${topic.title} ke favorit`
                          }
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                            isBookmarked
                              ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-950'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                          }`}
                        >
                          <Bookmark
                            className={`h-3 w-3 ${
                              isBookmarked
                                ? 'fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400'
                                : ''
                            }`}
                          />
                          {isBookmarked ? 'Tersimpan' : 'Simpan'}
                        </button>

                        {topic.id.startsWith('custom-') && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomTopic(topic.id)}
                            title="Hapus modul buatan ini"
                            aria-label={`Hapus modul ${topic.title}`}
                            className="rounded p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:text-slate-500 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <h3 className="mt-2.5 text-base font-semibold leading-snug text-slate-900 dark:text-slate-50">
                      {topic.title}
                    </h3>

                    <div className="mt-3 flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/80">
                      <span className="font-mono text-xs font-medium text-slate-800 dark:text-slate-100">
                        {topic.formulaOrPrinciple}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyFormula(topic.id, topic.formulaOrPrinciple)
                        }
                        title="Salin rumus atau prinsip"
                        aria-label={`Salin rumus ${topic.title}`}
                        className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-800 shrink-0 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {topic.summary}
                    </p>

                    <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                      {topic.keyPoints.map((pt, i) => (
                        <li
                          key={i}
                          className="text-xs leading-relaxed text-slate-600 dark:text-slate-300"
                        >
                          • {pt}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAskTopicWithTutor(topic.samplePrompt, topic.subject)}
                    className="mt-5 inline-flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-900 hover:text-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-emerald-600 dark:hover:bg-emerald-700 dark:hover:text-white"
                  >
                    <span>Bedah dengan Guru IPA</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION: KUIS CERDAS */}
      <section
        id="kuis-harian"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8"
        aria-labelledby="kuis-heading"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                Latihan Evaluasi · {bestStats.completed} Paket Selesai · {bestStats.totalCorrect} Jawaban Benar
              </p>
              <h2
                id="kuis-heading"
                className="mt-1 font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50"
              >
                Kuis Cerdas Santri313
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Practice vs Timed Exam Mode Switcher */}
              <div
                role="group"
                aria-label="Mode Kuis"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800"
              >
                <button
                  type="button"
                  onClick={() => handleSwitchQuizMode('practice')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    quizMode === 'practice'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  Mode Latihan
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchQuizMode('exam')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    quizMode === 'exam'
                      ? 'bg-white text-amber-800 shadow-sm dark:bg-slate-900 dark:text-amber-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Timer className="h-3.5 w-3.5" />
                  Simulasi Ujian
                </button>
              </div>

              <select
                aria-label="Pilih bidang kuis"
                value={quizSubject}
                disabled={quizMode === 'exam' && examActive}
                onChange={(e) =>
                  setQuizSubject(e.target.value as 'campuran' | 'biologi' | 'kimia' | 'fisika')
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-emerald-500"
              >
                <option value="campuran">Campuran IPA</option>
                <option value="biologi">Biologi</option>
                <option value="kimia">Kimia</option>
                <option value="fisika">Fisika</option>
              </select>

              <select
                aria-label="Pilih jenjang kuis"
                value={quizLevel}
                disabled={quizMode === 'exam' && examActive}
                onChange={(e) => setQuizLevel(e.target.value as EducationLevel)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-emerald-500"
              >
                <option value="smp">MTs / SMP</option>
                <option value="sma">MA / SMA</option>
                <option value="olimpiade">KSM / OSN</option>
              </select>

              <button
                type="button"
                onClick={handleGenerateNewQuiz}
                disabled={isGeneratingQuiz || (quizMode === 'exam' && examActive)}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                {isGeneratingQuiz ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Buat 5 Soal Baru dengan Guru AI
              </button>
            </div>
          </div>

          {quizError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300"
            >
              {quizError}
            </div>
          )}

          {/* EXAM START BRIEFING SCREEN */}
          {quizMode === 'exam' && !examActive && !quizFinished ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-xl">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                    <Timer className="h-4 w-4" />
                    <span>Simulasi Ujian Formal Berjangka Waktu</span>
                  </div>
                  <h3 className="mt-2 font-serif text-2xl font-semibold text-slate-900 dark:text-slate-50">
                    Persiapan Simulasi Ujian ({questions.length} Soal)
                  </h3>
                  <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <li>
                      • Anda dapat berpindah antar nomor soal dan mengubah pilihan jawaban selama
                      waktu masih tersisa.
                    </li>
                    <li>
                      • Kunci jawaban dan pembahasan baru ditampilkan setelah ujian diselesaikan atau
                      saat waktu habis otomatis.
                    </li>
                    <li>
                      • Hasil ujian otomatis tersimpan ke Dashboard Statistik & Grafik Kemajuan
                      Belajar.
                    </li>
                  </ul>
                </div>

                <div className="flex flex-col gap-3 sm:min-w-[260px]">
                  <div>
                    <label
                      htmlFor="exam-duration-select"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Pilih Durasi Timer Ujian
                    </label>
                    <select
                      id="exam-duration-select"
                      value={examDurationSec}
                      onChange={(e) => {
                        const sec = Number(e.target.value);
                        setExamDurationSec(sec);
                        setRemainingSec(sec);
                      }}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value={180}>3 Menit (Cepat · 36 dtk/soal)</option>
                      <option value={300}>5 Menit (Standar · 1 mnt/soal)</option>
                      <option value={600}>10 Menit (Mendalam · 2 mnt/soal)</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleStartExam}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap dark:bg-emerald-700 dark:hover:bg-emerald-600"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Mulai Simulasi Ujian ({formatClock(examDurationSec)})
                  </button>
                </div>
              </div>
            </div>
          ) : quizFinished ? (
            <div className="py-8">
              <div className="text-center">
                {quizMode === 'exam' && examTimedOut ? (
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="h-4 w-4" />
                    Waktu Ujian Habis — Jawaban Dikumpulkan Otomatis
                  </p>
                ) : (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {quizMode === 'exam' ? 'Simulasi Ujian Selesai' : 'Evaluasi Selesai'}
                  </p>
                )}
                <h3 className="mt-2 font-serif text-3xl font-semibold text-slate-900 tabular-nums dark:text-slate-50">
                  Skor Anda: {score} / {questions.length} (
                  {Math.round((score / Math.max(1, questions.length)) * 100)}%)
                </h3>
                {quizMode === 'exam' && (
                  <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    Waktu Pengerjaan: {formatClock(examElapsedSec)} · Soal Terjawab:{' '}
                    {Object.keys(examSelections).length} / {questions.length}
                  </p>
                )}
                <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">
                  {score === questions.length
                    ? 'MasyaAllah, pemahaman konsep Anda sangat kokoh dan teliti!'
                    : score >= 3
                    ? 'Bagus! Tinjau kembali pembahasan di soal yang masih keliru atau uji diri dengan paket soal baru.'
                    : 'Terus berlatih! Gunakan Ruang Konsultasi Guru IPA atau Lab Virtual untuk memperkuat konsep dasar.'}
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (quizMode === 'exam') {
                        handleStartExam();
                      } else {
                        setCurrentIdx(0);
                        setSelectedOption(null);
                        setScore(0);
                        setSessionAnswers({});
                        setNewlyUnlockedBadges([]);
                        setLastPerfectAward(null);
                        setQuizFinished(false);
                      }
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    {quizMode === 'exam' ? 'Ulangi Simulasi Ujian' : 'Ulangi Paket Ini'}
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateNewQuiz}
                    disabled={isGeneratingQuiz}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                  >
                    Tantang Paket Soal AI Baru
                  </button>
                </div>
              </div>

              {/* PERFECT SCORE VIRTUAL AWARD & BADGE CELEBRATION */}
              {score === questions.length && questions.length > 0 && lastPerfectAward && (
                <div className="mx-auto mt-8 max-w-3xl rounded-xl border border-amber-200 bg-amber-50/50 p-6 dark:border-amber-800/70 dark:bg-amber-950/20">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                        <Award className="h-4 w-4" />
                        Penghargaan Virtual Skor Sempurna 100%
                      </p>
                      <h4 className="mt-1.5 font-serif text-xl font-semibold text-slate-900 dark:text-slate-50">
                        Gelar Kehormatan: {lastPerfectAward.tierTitle}
                      </h4>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        {formatSubjectLabel(lastPerfectAward.subject)} ·{' '}
                        {formatLevelLabel(lastPerfectAward.level)} ·{' '}
                        {lastPerfectAward.mode === 'exam' ? 'Simulasi Ujian' : 'Mode Latihan'} ·{' '}
                        <span className="tabular-nums">
                          {lastPerfectAward.score}/{lastPerfectAward.total} (100%)
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          downloadVirtualAwardPdf({
                            studentName,
                            awardTitle:
                              newlyUnlockedBadges[0]?.title || 'Skor Sempurna Kuis IPA',
                            awardSubtitle:
                              newlyUnlockedBadges[0]?.criteria ||
                              'Menyelesaikan evaluasi sains Santri313 dengan ketelitian penuh 100%.',
                            tierTitle: lastPerfectAward.tierTitle,
                            subjectLabel: formatSubjectLabel(lastPerfectAward.subject),
                            levelLabel: formatLevelLabel(lastPerfectAward.level),
                            scoreText: `${lastPerfectAward.score}/${lastPerfectAward.total} (100%)`,
                            dateLabel: lastPerfectAward.dateLabel,
                            modeLabel:
                              lastPerfectAward.mode === 'exam'
                                ? 'Simulasi Ujian'
                                : 'Mode Latihan',
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-800 whitespace-nowrap dark:bg-amber-600 dark:hover:bg-amber-500"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Unduh Piagam PDF
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById('lencana-prestasi');
                          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                      >
                        Koleksi Lencana
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Personalize Name for Piagam */}
                  <div className="mt-4 flex flex-col gap-2 border-t border-amber-200/70 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-800/50">
                    <label
                      htmlFor="quiz-certificate-name"
                      className="text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Nama Santri di Piagam:
                    </label>
                    <input
                      id="quiz-certificate-name"
                      type="text"
                      maxLength={48}
                      value={studentName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setStudentName(val);
                        saveStudentName(val);
                      }}
                      placeholder="Masukkan nama lengkap santri..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none sm:w-64 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>

                  {/* Newly Unlocked Badges List */}
                  {newlyUnlockedBadges.length > 0 ? (
                    <div className="mt-4 border-t border-amber-200/70 pt-4 dark:border-amber-800/50">
                      <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        Lencana Pencapaian Baru Terbuka ({newlyUnlockedBadges.length})
                      </p>
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {newlyUnlockedBadges.map((badge) => (
                          <div
                            key={badge.id}
                            className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900"
                          >
                            <BadgeEmblem badge={badge} unlocked size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-50">
                                {badge.title}
                              </p>
                              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                {badge.categoryLabel} · {badge.subtitle}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 border-t border-amber-200/70 pt-3 text-xs text-slate-600 dark:border-amber-800/50 dark:text-slate-300">
                      Skor sempurna tercatat! Selesaikan kuis di bidang atau jenjang berbeda (seperti{' '}
                      <strong>Simulasi Ujian</strong> atau <strong>KSM / OSN</strong>) untuk membuka
                      lencana baru lainnya di koleksi prestasi.
                    </p>
                  )}
                </div>
              )}

              {/* Post-Exam Full Answer Key & Explanations Review */}
              {quizMode === 'exam' && (
                <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    Pembahasan Lengkap Simulasi Ujian
                  </h4>
                  <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/40">
                    {questions.map((q, idx) => {
                      const picked = examSelections[idx];
                      const isCorrect = picked !== undefined && picked === q.correctIndex;
                      const isUnanswered = picked === undefined;
                      const letters = ['A', 'B', 'C', 'D'];
                      return (
                        <li key={idx} className="p-4 sm:p-5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                              <span className="font-semibold text-slate-800 dark:text-slate-200">
                                Soal {idx + 1}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{q.subject}</span>
                              <span aria-hidden="true">·</span>
                              <span>{q.topic}</span>
                            </div>
                            {isCorrect ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Benar ({letters[q.correctIndex]})
                              </span>
                            ) : isUnanswered ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Tidak Dijawab · Kunci: {letters[q.correctIndex]}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-400">
                                <XCircle className="h-3.5 w-3.5" />
                                Pilihan Anda {letters[picked]} · Kunci: {letters[q.correctIndex]}
                              </span>
                            )}
                          </div>
                          <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                            {q.question}
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            <strong className="text-slate-800 dark:text-slate-200">
                              Pembahasan:
                            </strong>{' '}
                            {q.explanation}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          ) : currentQuestion ? (
            <div className="mt-6">
              {/* ACTIVE EXAM COUNTDOWN BAR & QUESTION NAVIGATOR */}
              {quizMode === 'exam' && examActive && (
                <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 font-mono text-base font-semibold tabular-nums ${
                          remainingSec <= 60
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-slate-900 dark:text-slate-50'
                        }`}
                      >
                        {remainingSec <= 60 ? (
                          <AlertTriangle className="h-4 w-4" />
                        ) : (
                          <Timer className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                        )}
                        {formatClock(remainingSec)}
                      </span>
                      {remainingSec <= 60 && (
                        <span className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                          · Waktu Hampir Habis
                        </span>
                      )}
                      <span aria-hidden="true" className="text-slate-400">
                        ·
                      </span>
                      <span className="text-xs text-slate-600 tabular-nums dark:text-slate-300">
                        Terjawab {Object.keys(examSelections).length}/{questions.length}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {questions.map((_, qIdx) => {
                        const isAnswered = examSelections[qIdx] !== undefined;
                        const isCurrent = qIdx === currentIdx;
                        return (
                          <button
                            key={qIdx}
                            type="button"
                            onClick={() => setCurrentIdx(qIdx)}
                            aria-label={`Pindah ke soal ${qIdx + 1}`}
                            className={`h-7 min-w-[28px] rounded-md border px-2 font-mono text-xs font-semibold tabular-nums transition-colors ${
                              isCurrent
                                ? 'border-slate-900 bg-slate-900 text-white dark:border-emerald-500 dark:bg-emerald-600'
                                : isAnswered
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                          >
                            {qIdx + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Countdown Progress Bar */}
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className={`h-full transition-all duration-500 ${
                        remainingSec <= 60 ? 'bg-rose-600' : 'bg-emerald-600'
                      }`}
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(100, (remainingSec / Math.max(1, examDurationSec)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Soal {currentIdx + 1} dari {questions.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{currentQuestion.subject}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentQuestion.topic}</span>
                </div>
                {quizMode === 'practice' ? (
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                    Skor Sementara: {score}
                  </span>
                ) : (
                  <span className="font-medium text-amber-700 dark:text-amber-400">
                    Kunci jawaban dikunci hingga ujian selesai
                  </span>
                )}
              </div>

              <h3 className="mt-4 text-lg font-semibold leading-relaxed text-slate-900 dark:text-slate-50">
                {currentQuestion.question}
              </h3>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {currentQuestion.options.map((opt, idx) => {
                  const isExam = quizMode === 'exam';
                  const activeSelection = isExam ? examSelections[currentIdx] : selectedOption;
                  const isPicked = activeSelection === idx;
                  const isCorrect = idx === currentQuestion.correctIndex;
                  const revealed = !isExam && selectedOption !== null;

                  let btnClass =
                    'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-slate-800';
                  if (isExam && isPicked) {
                    btnClass =
                      'border-slate-900 bg-slate-900 text-white dark:border-emerald-500 dark:bg-emerald-950/70 dark:text-emerald-100';
                  } else if (revealed) {
                    if (isCorrect) {
                      btnClass =
                        'border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100';
                    } else if (isPicked && !isCorrect) {
                      btnClass =
                        'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-100';
                    } else {
                      btnClass =
                        'border-slate-200 bg-white text-slate-400 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-500';
                    }
                  }

                  const letter = ['A', 'B', 'C', 'D'][idx] ?? String(idx + 1);

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      disabled={revealed}
                      className={`flex items-start gap-3 rounded-xl border p-4 text-left text-sm transition-colors ${btnClass}`}
                    >
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/20 font-mono text-xs font-semibold">
                        {letter}
                      </span>
                      <span className="flex-1 leading-relaxed">{opt}</span>
                      {revealed && isCorrect && (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                      )}
                      {revealed && isPicked && !isCorrect && (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Exam Navigation Controls */}
              {quizMode === 'exam' && examActive && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentIdx === 0}
                      onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Sebelumnya
                    </button>
                    {currentIdx + 1 < questions.length && (
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        Berikutnya
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => finalizeExam(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Selesaikan Ujian ({Object.keys(examSelections).length}/{questions.length})
                  </button>
                </div>
              )}

              {quizMode === 'practice' && selectedOption !== null && (
                <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-800/70">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        selectedOption === currentQuestion.correctIndex
                          ? 'text-emerald-800 dark:text-emerald-300'
                          : 'text-rose-800 dark:text-rose-300'
                      }`}
                    >
                      {selectedOption === currentQuestion.correctIndex ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Jawaban Tepat
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" />
                          Perlu Dikoreksi — Jawaban benar adalah pilihan{' '}
                          {['A', 'B', 'C', 'D'][currentQuestion.correctIndex]}
                        </>
                      )}
                    </span>

                    <button
                      onClick={handleNextQuestion}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap dark:bg-emerald-700 dark:hover:bg-emerald-600"
                    >
                      {currentIdx + 1 >= questions.length ? 'Lihat Skor Akhir' : 'Soal Berikutnya'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {currentQuestion.explanation}
                  </p>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
};
