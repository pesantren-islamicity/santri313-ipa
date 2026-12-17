import React, { useEffect, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  Atom,
  BookOpen,
  Compass,
  Download,
  FileText,
  FlaskConical,
  ImagePlus,
  Leaf,
  Loader2,
  RotateCcw,
  Send,
  X,
  Zap,
} from 'lucide-react';
import {
  EducationLevel,
  QUICK_PROMPTS,
  SubjectId,
  TutorMode,
} from '../data/scienceCurriculum';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  subject: SubjectId;
  imagePreviewUrl?: string;
  timestamp: string;
}

interface ScienceTutorPanelProps {
  externalPromptRequest: { prompt: string; subject: SubjectId; nonce: number } | null;
}

const STORAGE_KEY = 'santri313_ipa_chat_v1';

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={idx} className="h-2.5" />;
    }

    // Heading lines like ### or ##
    if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
      const headingText = trimmed.replace(/^#{2,3}\s+/, '').replace(/\*\*/g, '');
      return (
        <h4 key={idx} className="mt-3 mb-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
          {headingText}
        </h4>
      );
    }

    // Bullet / numbered list handling with inline bold support
    const formatInline = (segment: string) => {
      const parts = segment.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
      return parts.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={pIdx} className="font-semibold text-slate-900 dark:text-white">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code
              key={pIdx}
              className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] text-slate-800 dark:bg-slate-800 dark:text-slate-200"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={pIdx}>{part}</React.Fragment>;
      });
    };

    if (/^[-*•]\s+/.test(trimmed)) {
      return (
        <div key={idx} className="flex items-start gap-2 pl-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500" />
          <span>{formatInline(trimmed.replace(/^[-*•]\s+/, ''))}</span>
        </div>
      );
    }

    return (
      <p key={idx} className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {formatInline(line)}
      </p>
    );
  });
}

export const ScienceTutorPanel: React.FC<ScienceTutorPanelProps> = ({
  externalPromptRequest,
}) => {
  const [subject, setSubject] = useState<SubjectId>('semua');
  const [level, setLevel] = useState<EducationLevel>('sma');
  const [mode, setMode] = useState<TutorMode>('konsep');
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attachedImage, setAttachedImage] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
    name: string;
  } | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [
      {
        id: 'welcome-santri313',
        role: 'assistant',
        subject: 'semua',
        timestamp: 'Siap Membimbing',
        text:
          'Assalamu’alaikum, Sahabat Santri313! Saya Guru IPA virtual Anda untuk bidang **Biologi, Kimia, dan Fisika**.\n\nSilakan ketik pertanyaan konsep, rumus hitungan, atau unggah foto soal dari buku catatan Anda. Anda juga dapat memilih gaya bimbingan di atas—apakah ingin membedah soal langkah demi langkah, mencari analogi keseharian, atau merenungi keteraturan ayat kauniyah di balik hukum sains.',
      },
    ];
  });

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const toStore = messages.slice(-20).map((m) => ({
        ...m,
        imagePreviewUrl: undefined, // keep localStorage compact
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // ignore quota errors
    }
  }, [messages]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages, isStreaming]);

  useEffect(() => {
    if (externalPromptRequest) {
      setSubject(externalPromptRequest.subject);
      void submitQuestion(externalPromptRequest.prompt, externalPromptRequest.subject);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPromptRequest?.nonce]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Mohon unggah file gambar berformat JPG, PNG, atau WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Ukuran gambar maksimal 5 MB agar cepat diproses.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.split(',')[1] ?? '';
      if (base64) {
        setAttachedImage({
          base64,
          mimeType: file.type,
          previewUrl: result,
          name: file.name,
        });
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  async function submitQuestion(customPrompt?: string, overrideSubject?: SubjectId) {
    const textToSend = (customPrompt ?? input).trim();
    const activeSubj = overrideSubject ?? subject;
    if ((!textToSend && !attachedImage) || isStreaming) return;

    setErrorMsg(null);
    const nowTime = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: textToSend || 'Mohon analisis dan jelaskan gambar soal IPA ini.',
      subject: activeSubj,
      imagePreviewUrl: attachedImage?.previewUrl,
      timestamp: nowTime,
    };

    const assistantMsgId = `assistant-${Date.now() + 1}`;
    const currentImage = attachedImage;
    const historySnapshot = messages
      .filter((m) => m.id !== 'welcome-santri313')
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [
      ...prev,
      userMessage,
      {
        id: assistantMsgId,
        role: 'assistant',
        text: '',
        subject: activeSubj,
        timestamp: nowTime,
      },
    ]);

    if (!customPrompt) setInput('');
    setAttachedImage(null);
    setIsStreaming(true);

    try {
      const response = await fetch('/api/tutor/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: userMessage.text,
          subject: activeSubj,
          level,
          mode,
          history: historySnapshot,
          imageBase64: currentImage?.base64,
          imageMimeType: currentImage?.mimeType,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Gagal menghubungi Guru IPA (HTTP ${response.status}).`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Aliran respons server tidak tersedia.');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n\n');
        buffer = lines.pop() ?? '';

        for (const chunk of lines) {
          const dataLine = chunk
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!dataLine) continue;
          const payloadStr = dataLine.slice(6).trim();
          if (!payloadStr) continue;

          try {
            const payload = JSON.parse(payloadStr);
            if (payload.type === 'delta' && payload.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, text: m.text + payload.text } : m
                )
              );
            } else if (payload.type === 'error') {
              throw new Error(payload.error || 'Terjadi gangguan pada jawaban Guru IPA.');
            }
          } catch (innerErr) {
            if (innerErr instanceof SyntaxError) continue;
            throw innerErr;
          }
        }
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Terjadi kendala jaringan saat menghubungi Guru IPA.';
      setErrorMsg(msg);
      setMessages((prev) =>
        prev.filter((m) => !(m.id === assistantMsgId && m.text.trim() === ''))
      );
    } finally {
      setIsStreaming(false);
    }
  }

  const handleResetChat = () => {
    if (isStreaming) return;
    setMessages([
      {
        id: 'welcome-santri313',
        role: 'assistant',
        subject: 'semua',
        timestamp: 'Sesi Baru',
        text:
          'Sesi belajar baru telah dimulai. Bidang apa yang ingin kita bedah hari ini—**Biologi, Kimia, atau Fisika**?',
      },
    ]);
    setErrorMsg(null);
  };

  const filteredPrompts = QUICK_PROMPTS.filter(
    (item) => subject === 'semua' || item.subject === subject
  );

  const subjectMetaLabel = (s: SubjectId) =>
    s === 'biologi'
      ? 'Biologi'
      : s === 'kimia'
      ? 'Kimia'
      : s === 'fisika'
      ? 'Fisika'
      : 'IPA Terpadu';

  const levelMetaLabel = (lvl: EducationLevel) =>
    lvl === 'smp' ? 'MTs / SMP' : lvl === 'olimpiade' ? 'KSM / OSN' : 'MA / SMA';

  const exportableMessages = messages.filter(
    (m) => m.id !== 'welcome-santri313' && m.text.trim().length > 0
  );
  const canExport = !isStreaming && exportableMessages.length > 0;

  const stripMarkdownForSummary = (raw: string) =>
    raw
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

  const normalizeForPdf = (raw: string) => {
    const subMap: Record<string, string> = {
      '₀': '0',
      '₁': '1',
      '₂': '2',
      '₃': '3',
      '₄': '4',
      '₅': '5',
      '₆': '6',
      '₇': '7',
      '₈': '8',
      '₉': '9',
      '₊': '+',
      '₋': '-',
      '⁰': '^0',
      '¹': '^1',
      '²': '^2',
      '³': '^3',
      '⁴': '^4',
      '⁵': '^5',
      '⁶': '^6',
      '⁷': '^7',
      '⁸': '^8',
      '⁹': '^9',
      '⁺': '+',
      '⁻': '-',
      '→': '->',
      '←': '<-',
      '⇌': '<=>',
      '×': 'x',
      '÷': '/',
      '·': '.',
      '−': '-',
      '–': '-',
      '—': '-',
      '’': "'",
      '‘': "'",
      '“': '"',
      '”': '"',
      '•': '-',
      '°': ' deg',
      'Δ': 'Delta ',
      'θ': 'theta',
      'λ': 'lambda',
      'μ': 'u',
      'µ': 'u',
      'Ω': 'ohm',
      'π': 'pi',
      'α': 'alpha',
      'β': 'beta',
      'γ': 'gamma',
      '≈': '~=',
      '≤': '<=',
      '≥': '>=',
      '≠': '!=',
    };
    return stripMarkdownForSummary(raw)
      .split('')
      .map((ch) => subMap[ch] ?? ch)
      .join('')
      .replace(/[^\x20-\x7E\n\r\t\xA0-\xFF]/g, '');
  };

  const getExportFilename = (ext: 'txt' | 'pdf') => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    return `ringkasan-ipa-santri313-${dateStamp}.${ext}`;
  };

  const handleDownloadTxt = () => {
    if (!canExport) return;
    const exportedAt = new Date().toLocaleString('id-ID', {
      dateStyle: 'long',
      timeStyle: 'short',
    });

    const headerLines = [
      'SANTRI313 — RINGKASAN KONSULTASI GURU IPA VIRTUAL',
      `Tanggal Ekspor : ${exportedAt}`,
      `Jenjang Aktif  : ${levelMetaLabel(level)}`,
      `Bidang Fokus   : ${subjectMetaLabel(subject)}`,
      `Jumlah Pesan   : ${exportableMessages.length} entri`,
      '============================================================',
      '',
    ];

    const bodyLines = exportableMessages.map((msg, idx) => {
      const speaker = msg.role === 'user' ? 'PERTANYAAN SANTRI' : 'JAWABAN GURU IPA';
      const cleanBody = stripMarkdownForSummary(msg.text);
      return [
        `[${String(idx + 1).padStart(2, '0')}] ${speaker} · ${subjectMetaLabel(msg.subject)} · ${msg.timestamp}`,
        cleanBody,
        '',
        '------------------------------------------------------------',
        '',
      ].join('\n');
    });

    const content = [...headerLines, ...bodyLines].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = getExportFilename('txt');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = () => {
    if (!canExport) return;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const marginX = 44;
    const maxLineW = pageW - marginX * 2;
    let y = 50;

    const ensureSpace = (neededHeight: number) => {
      if (y + neededHeight > pageH - 52) {
        doc.addPage();
        y = 48;
      }
    };

    const exportedAt = new Date().toLocaleString('id-ID', {
      dateStyle: 'long',
      timeStyle: 'short',
    });

    // Document Title Block
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    doc.text('Santri313 - Ringkasan Konsultasi Guru IPA Virtual', marginX, y);
    y += 18;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      normalizeForPdf(
        `Tanggal: ${exportedAt}  |  Jenjang: ${levelMetaLabel(level)}  |  Fokus: ${subjectMetaLabel(subject)}`
      ),
      marginX,
      y
    );
    y += 14;

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.75);
    doc.line(marginX, y, pageW - marginX, y);
    y += 20;

    exportableMessages.forEach((msg, idx) => {
      const isUser = msg.role === 'user';
      const label = `${String(idx + 1).padStart(2, '0')}. ${
        isUser ? 'Pertanyaan Santri' : 'Jawaban Guru IPA'
      } (${subjectMetaLabel(msg.subject)} - ${msg.timestamp})`;

      ensureSpace(36);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      if (isUser) {
        doc.setTextColor(15, 23, 42);
      } else {
        doc.setTextColor(4, 120, 87);
      }
      doc.text(normalizeForPdf(label), marginX, y);
      y += 15;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);

      const cleanText = normalizeForPdf(msg.text);
      const paragraphs = cleanText.split('\n');

      for (const para of paragraphs) {
        if (!para.trim()) {
          y += 6;
          continue;
        }
        const wrapped = doc.splitTextToSize(para, maxLineW) as string[];
        for (const line of wrapped) {
          ensureSpace(15);
          doc.text(line, marginX, y);
          y += 14;
        }
      }

      y += 6;
      ensureSpace(16);
      doc.setDrawColor(226, 232, 240);
      doc.line(marginX, y, pageW - marginX, y);
      y += 16;
    });

    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p += 1) {
      doc.setPage(p);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Santri313 Guru IPA Virtual  |  Halaman ${p} dari ${totalPages}`,
        marginX,
        pageH - 26
      );
    }

    doc.save(getExportFilename('pdf'));
  };

  return (
    <section
      id="tanya-guru"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8"
      aria-labelledby="tutor-heading"
    >
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
        <div>
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
            Bimbingan Personal · Kurikulum Merdeka & KSM
          </p>
          <h2
            id="tutor-heading"
            className="mt-1 font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Ruang Konsultasi Guru IPA Cerdas
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Subject segmented filter */}
          <div
            role="group"
            aria-label="Pilih Bidang Sains"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
          >
            {(
              [
                { id: 'semua', label: 'Semua IPA', icon: Atom },
                { id: 'biologi', label: 'Biologi', icon: Leaf },
                { id: 'kimia', label: 'Kimia', icon: FlaskConical },
                { id: 'fisika', label: 'Fisika', icon: Zap },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setSubject(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    subject === item.id
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              disabled={!canExport}
              title={
                canExport
                  ? 'Unduh ringkasan tanya jawab sebagai PDF'
                  : 'Kirim minimal 1 pertanyaan untuk mengunduh ringkasan'
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh PDF
            </button>

            <button
              onClick={handleDownloadTxt}
              disabled={!canExport}
              title={
                canExport
                  ? 'Unduh ringkasan tanya jawab sebagai file teks (.txt)'
                  : 'Kirim minimal 1 pertanyaan untuk mengunduh ringkasan'
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <FileText className="h-3.5 w-3.5" />
              Unduh Teks
            </button>

            <button
              onClick={handleResetChat}
              disabled={isStreaming}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Sesi Baru
            </button>
          </div>
        </div>
      </div>

      {/* Main Tutor Workspace Grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Sidebar: Tutor Settings & Starter Prompts */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Pengaturan Bimbingan
            </h3>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Jenjang Belajar
              </label>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {[
                  { id: 'smp' as const, label: 'MTs / SMP' },
                  { id: 'sma' as const, label: 'MA / SMA' },
                  { id: 'olimpiade' as const, label: 'KSM / OSN' },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    onClick={() => setLevel(lvl.id)}
                    className={`rounded-md border px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      level === lvl.id
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Pendekatan Mengajar
              </label>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {[
                  { id: 'konsep' as const, label: 'Pahami Konsep', icon: BookOpen },
                  { id: 'bedah_soal' as const, label: 'Bedah Soal', icon: Compass },
                  { id: 'analogi' as const, label: 'Analogi Santri', icon: Atom },
                  { id: 'tadabbur' as const, label: 'Tadabbur Alam', icon: Leaf },
                ].map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setMode(m.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        mode === m.id
                          ? 'border-slate-900 bg-slate-900 text-white dark:border-emerald-500 dark:bg-emerald-600 dark:text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Contoh Pertanyaan Cepat
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Klik topik berikut untuk melihat cara Guru IPA membedah materi.
            </p>
            <div className="mt-3 space-y-2">
              {filteredPrompts.map((item) => (
                <button
                  key={item.label}
                  disabled={isStreaming}
                  onClick={() => {
                    setSubject(item.subject);
                    void submitQuestion(item.prompt, item.subject);
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-left transition-colors hover:border-emerald-300 hover:bg-emerald-50/40 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-800/70 dark:hover:border-emerald-600 dark:hover:bg-slate-800"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      {subjectMetaLabel(item.subject)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Studi Kasus</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {item.label}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Conversation Canvas */}
        <div className="flex h-[620px] flex-col rounded-xl border border-slate-200 bg-white lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          {/* Messages feed */}
          <div
            ref={scrollContainerRef}
            className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div className="mb-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {msg.role === 'user' ? 'Santri313' : 'Guru IPA Virtual'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{subjectMetaLabel(msg.subject)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{msg.timestamp}</span>
                </div>

                <div
                  className={`max-w-[90%] rounded-xl px-4 py-3.5 ${
                    msg.role === 'user'
                      ? 'bg-slate-900 text-white dark:bg-emerald-700'
                      : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-200'
                  }`}
                >
                  {msg.imagePreviewUrl && (
                    <img
                      src={msg.imagePreviewUrl}
                      alt="Lampiran soal santri"
                      referrerPolicy="no-referrer"
                      className="mb-3 max-h-56 rounded-lg border border-white/20 object-contain"
                    />
                  )}
                  {msg.role === 'user' ? (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-white">
                      {msg.text}
                    </p>
                  ) : msg.text ? (
                    <div className="space-y-1.5">{renderFormattedText(msg.text)}</div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
                      <span>Menyusun penjelasan ilmiah...</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Error banner if API fails */}
          {errorMsg && (
            <div
              role="alert"
              className="mx-5 mb-3 flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200"
            >
              <span>{errorMsg}</span>
              <button
                onClick={() => setErrorMsg(null)}
                aria-label="Tutup pesan kesalahan"
                className="text-rose-700 hover:text-rose-900 dark:text-rose-300 dark:hover:text-rose-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Input composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitQuestion();
            }}
            className="border-t border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/90"
          >
            {attachedImage && (
              <div className="mb-3 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                <div className="flex items-center gap-3">
                  <img
                    src={attachedImage.previewUrl}
                    alt="Pratinjau foto soal"
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded object-cover"
                  />
                  <span className="max-w-xs truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                    {attachedImage.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachedImage(null)}
                  className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                  aria-label="Hapus lampiran gambar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isStreaming}
                title="Unggah foto soal atau diagram"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ImagePlus className="h-4 w-4" />
              </button>

              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void submitQuestion();
                  }
                }}
                placeholder="Tulis pertanyaan Biologi, Kimia, atau Fisika (Enter untuk kirim, Shift+Enter baris baru)..."
                className="min-h-[44px] flex-1 resize-none rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />

              <button
                type="submit"
                disabled={isStreaming || (!input.trim() && !attachedImage)}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-medium text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                {isStreaming ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Kirim
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};
