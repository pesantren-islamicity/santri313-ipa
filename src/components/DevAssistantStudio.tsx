import React, { useEffect, useRef, useState } from 'react';
import {
  BookPlus,
  Check,
  ClipboardCheck,
  Copy,
  FileCheck2,
  FlaskConical,
  Layers,
  Loader2,
  MessageSquareCode,
  Moon,
  Send,
  Sun,
  X,
} from 'lucide-react';
import { EducationLevel, QuizQuestion, ScienceTopic } from '../data/scienceCurriculum';

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  focus: string;
  timestamp: string;
}

interface DevAssistantStudioProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onPublishTopic: (topic: ScienceTopic) => void;
  onPublishQuiz: (
    questions: QuizQuestion[],
    subject: 'campuran' | 'biologi' | 'kimia' | 'fisika',
    level: EducationLevel
  ) => void;
}

const ASSISTANT_STORAGE_KEY = 'santri313_dev_assistant_v1';

const ASSISTANT_TEMPLATES = [
  {
    focus: 'kurikulum' as const,
    label: 'RPP 1 Pertemuan: Hukum Newton',
    prompt:
      'Susun rencana pembelajaran (RPP ringkas) 1 pertemuan (2×45 menit) untuk materi Hukum I, II, dan III Newton bagi santri MA kelas X beserta apersepsi dan latihan intinya.',
  },
  {
    focus: 'praktikum' as const,
    label: 'Praktikum Kimia Ramah Pondok',
    prompt:
      'Rancang praktikum indikator asam-basa menggunakan bahan alami yang mudah ditemukan di lingkungan pesantren (misalnya kunyit, kol ungu, bunga sepatu) lengkap dengan tujuan, alat, langkah kerja, dan tabel pengamatan.',
  },
  {
    focus: 'evaluasi' as const,
    label: 'Rubrik Penilaian Lab Biologi',
    prompt:
      'Buatkan rubrik penilaian praktikum Biologi pengamatan sel tumbuhan dengan skala 1–4 yang menilai persiapan alat, ketelitian pengamatan, analisis data, dan kebersihan laboratorium.',
  },
  {
    focus: 'pedagogi' as const,
    label: 'Jembatan Analogi Termodinamika',
    prompt:
      'Berikan 3 analogi konkret yang akrab dengan keseharian santri untuk menjelaskan Hukum I dan II Termodinamika serta konsep entropi tanpa mengurangi ketepatan ilmiahnya.',
  },
];

export const DevAssistantStudio: React.FC<DevAssistantStudioProps> = ({
  isDark,
  onToggleTheme,
  onPublishTopic,
  onPublishQuiz,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'konsultan' | 'modul' | 'kuis'>('konsultan');

  // Tab 1: Streaming Consultant State
  const [focus, setFocus] = useState<'kurikulum' | 'praktikum' | 'evaluasi' | 'pedagogi'>(
    'kurikulum'
  );
  const [level, setLevel] = useState<EducationLevel>('sma');
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [assistantError, setAssistantError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [messages, setMessages] = useState<AssistantMessage[]>(() => {
    try {
      const saved = localStorage.getItem(ASSISTANT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return [
      {
        id: 'assistant-welcome',
        role: 'assistant',
        focus: 'kurikulum',
        timestamp: 'Siap Membantu',
        text:
          'Selamat datang di Asisten Santri313.\n\nSaya membantu asatidz, pengajar, dan pengembang konten merancang RPP/modul ajar IPA, menyusun skenario praktikum ramah pondok, membuat rubrik evaluasi, serta menerbitkan materi atau paket kuis baru langsung ke platform ini.',
      },
    ];
  });

  const feedRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(ASSISTANT_STORAGE_KEY, JSON.stringify(messages.slice(-16)));
    } catch {
      // ignore
    }
  }, [messages]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, isStreaming, isOpen]);

  // Tab 2: Module Publisher State
  const [modSubject, setModSubject] = useState<'biologi' | 'kimia' | 'fisika'>('fisika');
  const [modLevel, setModLevel] = useState<EducationLevel>('sma');
  const [modTopicName, setModTopicName] = useState('');
  const [isBuildingModule, setIsBuildingModule] = useState(false);
  const [modStatus, setModStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Tab 3: Custom Quiz Publisher State
  const [quizSubject, setQuizSubject] = useState<'campuran' | 'biologi' | 'kimia' | 'fisika'>(
    'kimia'
  );
  const [quizLevel, setQuizLevel] = useState<EducationLevel>('sma');
  const [quizTopicName, setQuizTopicName] = useState('');
  const [isBuildingQuiz, setIsBuildingQuiz] = useState(false);
  const [quizStatus, setQuizStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const sendAssistantPrompt = async (customPrompt?: string, overrideFocus?: typeof focus) => {
    const textToSend = (customPrompt ?? input).trim();
    const activeFocus = overrideFocus ?? focus;
    if (!textToSend || isStreaming) return;

    setAssistantError(null);
    const nowTime = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: AssistantMessage = {
      id: `dev-u-${Date.now()}`,
      role: 'user',
      text: textToSend,
      focus: activeFocus,
      timestamp: nowTime,
    };

    const replyId = `dev-a-${Date.now() + 1}`;
    const historySnapshot = messages
      .filter((m) => m.id !== 'assistant-welcome')
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [
      ...prev,
      userMsg,
      {
        id: replyId,
        role: 'assistant',
        text: '',
        focus: activeFocus,
        timestamp: nowTime,
      },
    ]);

    if (!customPrompt) setInput('');
    setIsStreaming(true);

    try {
      const res = await fetch('/api/assistant/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: textToSend,
          focus: activeFocus,
          level,
          history: historySnapshot,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Gagal menghubungi Asisten Pengembang (${res.status}).`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('Aliran respons tidak tersedia.');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';

        for (const chunk of parts) {
          const dataLine = chunk.split('\n').find((l) => l.startsWith('data: '));
          if (!dataLine) continue;
          const payloadStr = dataLine.slice(6).trim();
          if (!payloadStr) continue;

          try {
            const payload = JSON.parse(payloadStr);
            if (payload.type === 'delta' && payload.text) {
              setMessages((prev) =>
                prev.map((m) => (m.id === replyId ? { ...m, text: m.text + payload.text } : m))
              );
            } else if (payload.type === 'error') {
              throw new Error(payload.error || 'Terjadi gangguan pada asisten.');
            }
          } catch (innerErr) {
            if (innerErr instanceof SyntaxError) continue;
            throw innerErr;
          }
        }
      }
    } catch (err) {
      setAssistantError(
        err instanceof Error ? err.message : 'Kendala jaringan saat menghubungi asisten.'
      );
      setMessages((prev) => prev.filter((m) => !(m.id === replyId && m.text.trim() === '')));
    } finally {
      setIsStreaming(false);
    }
  };

  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modTopicName.trim() || isBuildingModule) return;
    setIsBuildingModule(true);
    setModStatus(null);
    try {
      const res = await fetch('/api/curriculum/generate-topic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: modSubject,
          level: modLevel,
          topic: modTopicName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyusun modul materi.');
      }
      if (data.topic) {
        onPublishTopic(data.topic as ScienceTopic);
        setModStatus({
          type: 'ok',
          text: `Modul "${data.topic.title}" berhasil diterbitkan ke bagian Materi & Rumus.`,
        });
        setModTopicName('');
      }
    } catch (err) {
      setModStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal membuat modul.',
      });
    } finally {
      setIsBuildingModule(false);
    }
  };

  const handleCreateCustomQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTopicName.trim() || isBuildingQuiz) return;
    setIsBuildingQuiz(true);
    setQuizStatus(null);
    try {
      const res = await fetch('/api/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: quizSubject,
          level: quizLevel,
          topic: quizTopicName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyusun paket soal.');
      }
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        onPublishQuiz(data.questions as QuizQuestion[], quizSubject, quizLevel);
        setQuizStatus({
          type: 'ok',
          text: `5 soal tentang "${quizTopicName.trim()}" berhasil dimuat ke Kuis Cerdas Santri313.`,
        });
        setQuizTopicName('');
      } else {
        throw new Error('Soal gagal disusun. Coba ubah topik.');
      }
    } catch (err) {
      setQuizStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal membuat kuis.',
      });
    } finally {
      setIsBuildingQuiz(false);
    }
  };

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <>
      {/* Compact Floating Launcher Dock (never auto-opens drawer on load) */}
      {!isOpen && (
        <div className="fixed right-5 bottom-5 z-40 flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={isDark}
            aria-label={isDark ? 'Aktifkan tema terang' : 'Aktifkan tema malam'}
            title={isDark ? 'Beralih ke Tema Terang' : 'Beralih ke Tema Malam'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 shadow-lg transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            {isDark ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-slate-700" />
            )}
            <span className="hidden sm:inline">{isDark ? 'Tema Terang' : 'Tema Malam'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] hover:bg-slate-800 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
          >
            <MessageSquareCode className="h-4 w-4 text-emerald-400" />
            Asisten Santri313
          </button>
        </div>
      )}

      {/* Slide-Over Studio Drawer */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[1px] dark:bg-slate-950/65"
          role="dialog"
          aria-modal="true"
          aria-label="Asisten Santri313"
        >
          <div className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            {/* Drawer Header */}
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <h2 className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-50">
                  Asisten Santri313
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pengembangan Kurikulum · Modul Ajar · Evaluasi Sains
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-pressed={isDark}
                  aria-label={isDark ? 'Aktifkan tema terang' : 'Aktifkan tema malam'}
                  title={isDark ? 'Tema Terang' : 'Tema Malam'}
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  {isDark ? (
                    <Sun className="h-4 w-4 text-amber-400" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Tutup panel asisten"
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Segmented Mode Switch */}
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50">
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setActiveTab('konsultan')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    activeTab === 'konsultan'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  Konsultan
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('modul')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    activeTab === 'modul'
                      ? 'bg-white text-emerald-800 shadow-sm dark:bg-slate-900 dark:text-emerald-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <BookPlus className="h-3.5 w-3.5" />
                  Buat Modul
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('kuis')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    activeTab === 'kuis'
                      ? 'bg-white text-sky-800 shadow-sm dark:bg-slate-900 dark:text-sky-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  Buat Kuis
                </button>
              </div>
            </div>

            {/* TAB 1: KONSULTAN PENGEMBANGAN */}
            {activeTab === 'konsultan' && (
              <div className="flex min-h-0 flex-1 flex-col">
                {/* Focus & Level controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3 dark:border-slate-800">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'kurikulum', label: 'Kurikulum & RPP' },
                        { id: 'praktikum', label: 'Praktikum' },
                        { id: 'evaluasi', label: 'Rubrik & Soal' },
                        { id: 'pedagogi', label: 'Pedagogi' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFocus(f.id)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                          focus === f.id
                            ? 'border-slate-900 bg-slate-900 text-white dark:border-emerald-600 dark:bg-emerald-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Jenjang sasaran asisten"
                    value={level}
                    onChange={(e) => setLevel(e.target.value as EducationLevel)}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <option value="smp">MTs / SMP</option>
                    <option value="sma">MA / SMA</option>
                    <option value="olimpiade">KSM / OSN</option>
                  </select>
                </div>

                {/* Message Feed */}
                <div ref={feedRef} className="flex-1 space-y-4 overflow-y-auto p-5">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.role === 'user' ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div className="mb-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {msg.role === 'user' ? 'Pengembang' : 'Asisten Santri313'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{msg.timestamp}</span>
                      </div>

                      <div
                        className={`max-w-[92%] rounded-xl px-4 py-3 text-xs leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-slate-900 text-white dark:bg-emerald-700'
                            : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100'
                        }`}
                      >
                        {msg.text ? (
                          <div className="whitespace-pre-wrap">{msg.text}</div>
                        ) : (
                          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-700 dark:text-emerald-400" />
                            <span>Menyusun rancangan materi...</span>
                          </div>
                        )}

                        {msg.role === 'assistant' &&
                          msg.id !== 'assistant-welcome' &&
                          msg.text.trim().length > 0 && (
                            <div className="mt-2.5 flex justify-end border-t border-slate-200/80 pt-2 dark:border-slate-700">
                              <button
                                type="button"
                                onClick={() => void handleCopyText(msg.id, msg.text)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-700 dark:text-emerald-400" />
                                    Tersalin
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    Salin Rancangan
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick Templates */}
                <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50">
                  <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Templat Pengembangan Cepat:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ASSISTANT_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        disabled={isStreaming}
                        onClick={() => {
                          setFocus(tpl.focus);
                          void sendAssistantPrompt(tpl.prompt, tpl.focus);
                        }}
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-emerald-400 hover:text-emerald-800 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>

                {assistantError && (
                  <div
                    role="alert"
                    className="mx-5 mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300"
                  >
                    {assistantError}
                  </div>
                )}

                {/* Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendAssistantPrompt();
                  }}
                  className="border-t border-slate-200 p-4 dark:border-slate-800"
                >
                  <div className="flex items-end gap-2">
                    <textarea
                      rows={2}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void sendAssistantPrompt();
                        }
                      }}
                      placeholder="Minta susun RPP, ide praktikum, rubrik nilai, atau alur pembelajaran..."
                      className="flex-1 resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={isStreaming || !input.trim()}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                    >
                      {isStreaming ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      Kirim
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 2: BUAT MODUL MATERI BARU */}
            {activeTab === 'modul' && (
              <div className="flex-1 overflow-y-auto p-5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                    <FlaskConical className="h-4 w-4" />
                    <span>Penerbitan Modul Langsung ke Santri313</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    Masukkan topik Biologi, Kimia, atau Fisika yang ingin ditambahkan. Asisten
                    akan menyusun ringkasan konsep, rumus inti, 3 poin penting, dan langsung
                    menerbitkannya ke bagian <strong>Materi & Rumus</strong>.
                  </p>
                </div>

                <form onSubmit={handleCreateModule} className="mt-5 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                        Bidang IPA
                      </label>
                      <select
                        value={modSubject}
                        onChange={(e) =>
                          setModSubject(e.target.value as 'biologi' | 'kimia' | 'fisika')
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <option value="biologi">Biologi</option>
                        <option value="kimia">Kimia</option>
                        <option value="fisika">Fisika</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                        Jenjang
                      </label>
                      <select
                        value={modLevel}
                        onChange={(e) => setModLevel(e.target.value as EducationLevel)}
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <option value="smp">MTs / SMP</option>
                        <option value="sma">MA / SMA</option>
                        <option value="olimpiade">KSM / OSN</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="mod-topic-input"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-200"
                    >
                      Topik Materi Baru
                    </label>
                    <input
                      id="mod-topic-input"
                      type="text"
                      value={modTopicName}
                      onChange={(e) => setModTopicName(e.target.value)}
                      placeholder="Contoh: Termokimia & Perubahan Entalpi, Sistem Imun, Induksi Faraday..."
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isBuildingModule || !modTopicName.trim()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                  >
                    {isBuildingModule ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FileCheck2 className="h-4 w-4" />
                    )}
                    Buat & Terbitkan ke Materi
                  </button>
                </form>

                {modStatus && (
                  <div
                    role="status"
                    className={`mt-4 rounded-lg border px-4 py-3 text-xs ${
                      modStatus.type === 'ok'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                        : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300'
                    }`}
                  >
                    {modStatus.text}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: BUAT PAKET KUIS TOPIK KUSTOM */}
            {activeTab === 'kuis' && (
              <div className="flex-1 overflow-y-auto p-5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                  <div className="flex items-center gap-2 text-xs font-semibold text-sky-800 dark:text-sky-400">
                    <ClipboardCheck className="h-4 w-4" />
                    <span>Penyusun Paket Evaluasi Kustom</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    Tentukan topik spesifik yang sedang dipelajari santri. Asisten akan menyusun 5
                    soal pilihan ganda lengkap dengan kunci dan pembahasannya langsung di bagian{' '}
                    <strong>Kuis Harian</strong>.
                  </p>
                </div>

                <form onSubmit={handleCreateCustomQuiz} className="mt-5 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                        Bidang Kuis
                      </label>
                      <select
                        value={quizSubject}
                        onChange={(e) =>
                          setQuizSubject(
                            e.target.value as 'campuran' | 'biologi' | 'kimia' | 'fisika'
                          )
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <option value="campuran">Campuran IPA</option>
                        <option value="biologi">Biologi</option>
                        <option value="kimia">Kimia</option>
                        <option value="fisika">Fisika</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                        Jenjang
                      </label>
                      <select
                        value={quizLevel}
                        onChange={(e) => setQuizLevel(e.target.value as EducationLevel)}
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <option value="smp">MTs / SMP</option>
                        <option value="sma">MA / SMA</option>
                        <option value="olimpiade">KSM / OSN</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="quiz-topic-input"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-200"
                    >
                      Fokus Topik Soal
                    </label>
                    <input
                      id="quiz-topic-input"
                      type="text"
                      value={quizTopicName}
                      onChange={(e) => setQuizTopicName(e.target.value)}
                      placeholder="Contoh: Reaksi Redoks, Pembelahan Mitosis & Meiosis, Fluida Statis..."
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isBuildingQuiz || !quizTopicName.trim()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    {isBuildingQuiz ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ClipboardCheck className="h-4 w-4" />
                    )}
                    Susun & Muat 5 Soal ke Kuis
                  </button>
                </form>

                {quizStatus && (
                  <div
                    role="status"
                    className={`mt-4 rounded-lg border px-4 py-3 text-xs ${
                      quizStatus.type === 'ok'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                        : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300'
                    }`}
                  >
                    {quizStatus.text}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
