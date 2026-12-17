import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function createAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada environment server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function buildSystemInstruction(
  subject: string,
  level: string,
  mode: string
): string {
  const subjectLabel =
    subject === 'biologi'
      ? 'Biologi (sel, genetika, fisiologi, ekologi, bioteknologi, anatomi tumbuhan & manusia)'
      : subject === 'kimia'
      ? 'Kimia (struktur atom, ikatan kimia, stoikiometri, larutan asam-basa, termokimia, redoks, kimia organik)'
      : subject === 'fisika'
      ? 'Fisika (mekanika, kinematika, dinamika, termodinamika, optik, gelombang, listrik & magnet, fisika modern)'
      : 'IPA Terpadu (Biologi, Kimia, dan Fisika secara lintas disiplin)';

  const levelLabel =
    level === 'smp'
      ? 'MTs / SMP (penjelasan intuitif, konsep dasar kuat, analogi sederhana, rumus mudah diingat)'
      : level === 'olimpiade'
      ? 'Persiapan KSM / OSN (pendalaman analitis tajam, pembuktian matematis, kasus tingkat kompetisi madrasah & olimpiade)'
      : 'MA / SMA (mendalam sesuai Kurikulum Merdeka, penurunan rumus sistematis, ketelitian satuan SI & reaksi kimia)';

  const modeInstruction =
    mode === 'bedah_soal'
      ? 'Fokuskan jawaban untuk membedah langkah demi langkah: Diketahui -> Ditanyakan -> Rumus/Prinsip -> Substitusi & Hitungan -> Kesimpulan akhir.'
      : mode === 'analogi'
      ? 'Gunakan analogi kehidupan pesantren dan keseharian santri yang akrab agar konsep abstrak menjadi sangat mudah dibayangkan, lalu tutup dengan definisi ilmiah tepatnya.'
      : mode === 'tadabbur'
      ? 'Jelaskan sains secara akurat terlebih dahulu, lalu hubungkan fenomena ilmiah tersebut dengan hikmah keteraturan alam semesta (tadabbur ayat kauniyah) secara bijak dan inspiratif.'
      : 'Berikan penjelasan terstruktur: Inti Konsep, Penjelasan Ilmiah & Persamaan/Rumus, Contoh Nyata, dan Tips Cepat Mengingat.';

  return [
    'Anda adalah "Guru IPA Santri313", seorang pendidik sains virtual berkaliber terbaik untuk para santri dan pelajar di lingkungan Santri313.',
    `Bidang fokus saat ini: ${subjectLabel}.`,
    `Jenjang target: ${levelLabel}.`,
    `Gaya pengajaran aktif: ${modeInstruction}`,
    'Aturan komunikasi & keilmuan:',
    '1. Gunakan Bahasa Indonesia yang jernih, santun, penuh semangat belajar, dan presisi secara ilmiah.',
    '2. Tuliskan rumus Fisika/Kimia/Biologi dengan jelas menggunakan simbol Unicode yang rapi (misalnya H₂O, CO₂, H⁺, OH⁻, ΔE = m·c², F = m·a, v₀·sin(θ), ×, ÷, →, ⇌) agar langsung terbaca indah tanpa kode LaTeX mentah yang berantakan.',
    '3. Selalu sertakan satuan SI (m/s, N, J, mol/L, pH, Ω, V, A) pada setiap perhitungan.',
    '4. Jika santri melampirkan gambar soal, diagram sel, rangkaian listrik, atau catatan kimia, analisis detail visual pada gambar tersebut terlebih dahulu sebelum menyelesaikan soalnya.',
    '5. Akhiri penjelasan dengan 1 pertanyaan pemantik singkat atau ajakan eksplorasi lanjutan di Lab Virtual agar santri aktif berpikir.',
  ].join('\n');
}

function formatApiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('GEMINI_API_KEY')) {
    return {
      status: 400,
      message:
        'Kunci API Gemini belum valid atau belum tersedia. Silakan periksa pengaturan di panel Settings > Secrets.',
    };
  }
  if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('403')) {
    return {
      status: 403,
      message:
        'Akses API ditolak (403). Silakan periksa konfigurasi kunci API di panel Settings > Secrets.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return {
      status: 429,
      message:
        'Batas kuota permintaan API sementara tercapai (429). Silakan tunggu sejenak dan coba lagi.',
    };
  }
  return {
    status: 500,
    message: rawMessage || 'Terjadi kendala saat menghubungi layanan Guru IPA.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'santri313-guru-ipa' });
  });

  app.post('/api/tutor/stream', async (req, res) => {
    try {
      const {
        prompt,
        subject = 'semua',
        level = 'sma',
        mode = 'konsep',
        history = [],
        imageBase64,
        imageMimeType,
      } = req.body ?? {};

      if ((!prompt || typeof prompt !== 'string' || !prompt.trim()) && !imageBase64) {
        res.status(400).json({ error: 'Pertanyaan atau gambar soal tidak boleh kosong.' });
        return;
      }

      const ai = createAiClient();
      const systemInstruction = buildSystemInstruction(subject, level, mode);

      const safeHistory = Array.isArray(history) ? history.slice(-8) : [];
      const historyContext =
        safeHistory.length > 0
          ? safeHistory
              .map(
                (item: { role?: string; text?: string }) =>
                  `${item.role === 'user' ? 'Santri' : 'Guru IPA'}: ${String(item.text ?? '').slice(0, 1200)}`
              )
              .join('\n\n') + '\n\n'
          : '';

      const userPromptText = `${historyContext}Pertanyaan Santri saat ini:\n${
        typeof prompt === 'string' && prompt.trim()
          ? prompt.trim()
          : 'Mohon bantu analisis dan jelaskan gambar soal/diagram IPA ini langkah demi langkah.'
      }`;

      const inputPayload =
        imageBase64 && typeof imageBase64 === 'string'
          ? [
              {
                type: 'image' as const,
                mime_type:
                  typeof imageMimeType === 'string' && imageMimeType.startsWith('image/')
                    ? imageMimeType
                    : 'image/jpeg',
                data: imageBase64,
              },
              {
                type: 'text' as const,
                text: userPromptText,
              },
            ]
          : userPromptText;

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const stream = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: inputPayload,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'medium',
        },
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (
          event.event_type === 'step.delta' &&
          event.delta.type === 'text' &&
          event.delta.text
        ) {
          res.write(`data: ${JSON.stringify({ type: 'delta', text: event.delta.text })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
      res.end();
    } catch (err) {
      const formatted = formatApiError(err);
      if (!res.headersSent) {
        res.status(formatted.status).json({ error: formatted.message });
      } else {
        res.write(`data: ${JSON.stringify({ type: 'error', error: formatted.message })}\n\n`);
        res.end();
      }
    }
  });

  app.post('/api/quiz/generate', async (req, res) => {
    try {
      const { subject = 'campuran', level = 'sma', topic = '' } = req.body ?? {};
      const ai = createAiClient();

      const subjectPrompt =
        subject === 'biologi'
          ? 'Biologi'
          : subject === 'kimia'
          ? 'Kimia'
          : subject === 'fisika'
          ? 'Fisika'
          : 'Campuran seimbang Biologi, Kimia, dan Fisika';

      const levelPrompt =
        level === 'smp'
          ? 'MTs / SMP'
          : level === 'olimpiade'
          ? 'Olimpiade Sains (KSM / OSN)'
          : 'MA / SMA';

      const topicConstraint =
        typeof topic === 'string' && topic.trim() ? ` Fokus topik: ${topic.trim()}.` : '';

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `Buat tepat 5 soal pilihan ganda IPA berkualitas tinggi untuk jenjang ${levelPrompt} bidang ${subjectPrompt}.${topicConstraint} Gunakan Bahasa Indonesia yang jelas, sertakan satuan SI dan simbol kimia/fisika Unicode yang tepat (misalnya H₂O, m/s², ×), empat pilihan jawaban (A, B, C, D) yang masuk akal, indeks jawaban benar (0 sampai 3), serta pembahasan ilmiah ringkas yang sangat edukatif.`,
        system_instruction:
          'Anda adalah penyusun soal olimpiade dan evaluasi sains Santri313. Pastikan semua perhitungan fisika, reaksi kimia, dan fakta biologi 100% akurat.',
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    subject: {
                      type: 'string',
                      description: 'Bidang soal: Biologi, Kimia, atau Fisika',
                    },
                    topic: {
                      type: 'string',
                      description: 'Topik spesifik materi',
                    },
                    question: {
                      type: 'string',
                      description: 'Teks pertanyaan yang lengkap dan jelas',
                    },
                    options: {
                      type: 'array',
                      items: { type: 'string' },
                      description: 'Tepat 4 pilihan jawaban tanpa huruf A/B/C/D di depan',
                    },
                    correctIndex: {
                      type: 'integer',
                      description: 'Indeks jawaban benar antara 0 sampai 3',
                    },
                    explanation: {
                      type: 'string',
                      description: 'Pembahasan langkah demi langkah mengapa jawaban tersebut benar',
                    },
                  },
                  required: ['subject', 'topic', 'question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const jsonStr = interaction.output_text?.trim() || '{"questions":[]}';
      const parsed = JSON.parse(jsonStr);
      res.json(parsed);
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/assistant/stream', async (req, res) => {
    try {
      const {
        prompt,
        focus = 'kurikulum',
        level = 'sma',
        history = [],
      } = req.body ?? {};

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Instruksi atau pertanyaan asisten tidak boleh kosong.' });
        return;
      }

      const ai = createAiClient();

      const focusLabel =
        focus === 'praktikum'
          ? 'Perancangan Praktikum & Eksperimen IPA Ramah Pesantren'
          : focus === 'evaluasi'
          ? 'Penyusunan Rubrik Penilaian, Kisi-kisi & Soal HOTS/KSM'
          : focus === 'pedagogi'
          ? 'Strategi Pengajaran, Analogi Kontekstual & Diferensiasi Santri'
          : 'Pengembangan Kurikulum, Modul Ajar & Silabus IPA Santri313';

      const levelLabel =
        level === 'smp' ? 'MTs / SMP' : level === 'olimpiade' ? 'KSM / OSN' : 'MA / SMA';

      const systemInstruction = [
        'Anda adalah "Asisten Pengembang Santri313", asisten virtual strategis dan pedagogis terbaik untuk mendukung pengajar, asatidz, dan pengembang konten platform Santri313 Guru IPA Virtual.',
        `Fokus tugas saat ini: ${focusLabel}.`,
        `Jenjang sasaran: ${levelLabel}.`,
        'Aturan penyusunan jawaban:',
        '1. Berikan keluaran yang langsung siap pakai (actionable): sertakan tujuan belajar, struktur materi, rumus Unicode yang rapi (H₂O, ΔH, ΣF = m·a), langkah praktikum atau kisi-kisi evaluasi bila diminta.',
        '2. Selaraskan dengan konteks pendidikan pesantren modern Santri313—ilmiah, sistematis, mudah dipraktikkan, dan bernilai adab keilmuan.',
        '3. Gunakan Bahasa Indonesia yang ringkas, terstruktur, dan jelas tanpa simbol markdown yang berlebihan.',
      ].join('\n');

      const safeHistory = Array.isArray(history) ? history.slice(-6) : [];
      const historyContext =
        safeHistory.length > 0
          ? safeHistory
              .map(
                (item: { role?: string; text?: string }) =>
                  `${item.role === 'user' ? 'Pengembang' : 'Asisten'}: ${String(item.text ?? '').slice(0, 1000)}`
              )
              .join('\n\n') + '\n\n'
          : '';

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const stream = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `${historyContext}Permintaan saat ini:\n${prompt.trim()}`,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'medium',
        },
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (
          event.event_type === 'step.delta' &&
          event.delta.type === 'text' &&
          event.delta.text
        ) {
          res.write(`data: ${JSON.stringify({ type: 'delta', text: event.delta.text })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
      res.end();
    } catch (err) {
      const formatted = formatApiError(err);
      if (!res.headersSent) {
        res.status(formatted.status).json({ error: formatted.message });
      } else {
        res.write(`data: ${JSON.stringify({ type: 'error', error: formatted.message })}\n\n`);
        res.end();
      }
    }
  });

  app.post('/api/curriculum/generate-topic', async (req, res) => {
    try {
      const { subject = 'fisika', level = 'sma', topic } = req.body ?? {};
      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        res.status(400).json({ error: 'Nama topik materi tidak boleh kosong.' });
        return;
      }

      const validSubject =
        subject === 'biologi' || subject === 'kimia' || subject === 'fisika'
          ? subject
          : 'fisika';
      const validLevel =
        level === 'smp' || level === 'sma' || level === 'olimpiade' ? level : 'sma';

      const ai = createAiClient();
      const levelPrompt =
        validLevel === 'smp'
          ? 'MTs / SMP'
          : validLevel === 'olimpiade'
          ? 'KSM / OSN'
          : 'MA / SMA';

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `Susun satu kartu modul pembelajaran IPA ringkas dan akurat untuk bidang ${validSubject.toUpperCase()} jenjang ${levelPrompt} tentang topik: "${topic.trim()}". Gunakan simbol Unicode rapi (H₂O, CO₂, ΔH, →, ⇌, ×, ·) untuk rumus atau prinsip utama.`,
        system_instruction:
          'Anda adalah perancang kurikulum sains Santri313. Hasilkan ringkasan materi yang padat, akurat secara ilmiah, dan mudah dipelajari santri.',
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: {
                type: 'string',
                description: 'Judul modul yang ringkas dan jelas dalam Bahasa Indonesia',
              },
              formulaOrPrinciple: {
                type: 'string',
                description: 'Satu baris rumus utama, persamaan reaksi, atau prinsip inti',
              },
              summary: {
                type: 'string',
                description: 'Ringkasan konsep dalam 2 kalimat yang jelas',
              },
              keyPoints: {
                type: 'array',
                items: { type: 'string' },
                description: 'Tepat 3 poin penting pembelajaran yang singkat',
              },
              realWorldExample: {
                type: 'string',
                description: 'Satu contoh penerapan nyata di kehidupan sehari-hari',
              },
              samplePrompt: {
                type: 'string',
                description: 'Satu pertanyaan pemantik untuk didiskusikan dengan Guru IPA',
              },
            },
            required: [
              'title',
              'formulaOrPrinciple',
              'summary',
              'keyPoints',
              'realWorldExample',
              'samplePrompt',
            ],
          },
        },
      });

      const jsonStr = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(jsonStr);

      res.json({
        topic: {
          id: `custom-${Date.now()}`,
          subject: validSubject,
          level: validLevel,
          title: parsed.title || topic.trim(),
          formulaOrPrinciple: parsed.formulaOrPrinciple || '-',
          summary: parsed.summary || '',
          keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints.slice(0, 4) : [],
          realWorldExample: parsed.realWorldExample || '',
          samplePrompt:
            parsed.samplePrompt || `Jelaskan konsep ${topic.trim()} secara mendalam beserta contoh soalnya.`,
        },
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/glossary/explain', async (req, res) => {
    try {
      const { term, subjectHint = 'semua' } = req.body ?? {};
      if (!term || typeof term !== 'string' || !term.trim()) {
        res.status(400).json({ error: 'Istilah sains yang dicari tidak boleh kosong.' });
        return;
      }

      const ai = createAiClient();
      const hintInstruction =
        subjectHint === 'biologi' || subjectHint === 'kimia' || subjectHint === 'fisika'
          ? `Utamakan konteks bidang ${subjectHint}.`
          : 'Tentukan bidang IPA paling tepat antara biologi, kimia, atau fisika.';

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `Buatkan entri glosarium sains berbahasa Indonesia yang akurat, padat, dan jelas untuk istilah: "${term.trim()}". ${hintInstruction} Gunakan simbol Unicode yang rapi (H₂O, CO₂, ΔH, →, ·, ²) pada rumus atau satuan SI.`,
        system_instruction:
          'Anda adalah penyusun ensiklopedia & glosarium sains Santri313 untuk Biologi, Kimia, dan Fisika. Jawab dengan presisi ilmiah dan bahasa Indonesia baku yang mudah dipahami.',
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              term: {
                type: 'string',
                description: 'Nama istilah sains dengan kapitalisasi rapi',
              },
              subject: {
                type: 'string',
                description: 'Salah satu huruf kecil: biologi, kimia, atau fisika',
              },
              symbolOrUnit: {
                type: 'string',
                description: 'Rumus singkat, simbol, atau satuan SI terkait istilah',
              },
              shortDefinition: {
                type: 'string',
                description: 'Definisi ilmiah padat dalam 1-2 kalimat',
              },
              example: {
                type: 'string',
                description: 'Satu contoh nyata di laboratorium atau kehidupan sehari-hari',
              },
              relatedTerms: {
                type: 'array',
                items: { type: 'string' },
                description: '2 sampai 3 istilah sains lain yang berkaitan erat',
              },
            },
            required: ['term', 'subject', 'symbolOrUnit', 'shortDefinition', 'example', 'relatedTerms'],
          },
        },
      });

      const jsonStr = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(jsonStr);
      const normalizedSubject =
        parsed.subject === 'biologi' || parsed.subject === 'kimia' || parsed.subject === 'fisika'
          ? parsed.subject
          : subjectHint === 'biologi' || subjectHint === 'kimia' || subjectHint === 'fisika'
          ? subjectHint
          : 'fisika';

      res.json({
        entry: {
          id: `glossary-ai-${Date.now()}`,
          term: parsed.term || term.trim(),
          subject: normalizedSubject,
          symbolOrUnit: parsed.symbolOrUnit || 'Konsep IPA',
          shortDefinition: parsed.shortDefinition || '',
          example: parsed.example || '',
          relatedTerms: Array.isArray(parsed.relatedTerms) ? parsed.relatedTerms.slice(0, 3) : [],
        },
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/beasiswa/evaluate', async (req, res) => {
    try {
      const {
        studentName = 'Santri 313',
        schoolName = '',
        level = 'sma',
        track = 'prestasi',
        focusSubject = 'IPA Terpadu',
        essay = '',
        stats = {},
      } = req.body ?? {};

      if (!essay || typeof essay !== 'string' || essay.trim().length < 10) {
        res.status(400).json({
          error: 'Mohon tulis motivasi belajar atau kondisi pengajuan minimal 10 karakter.',
        });
        return;
      }

      const ai = createAiClient();
      const quizAvg = typeof stats.avgPercentage === 'number' ? stats.avgPercentage : 0;
      const quizSessions = typeof stats.sessions === 'number' ? stats.sessions : 0;
      const perfectCount = typeof stats.perfectSessions === 'number' ? stats.perfectSessions : 0;
      const badgesCount = typeof stats.unlockedBadges === 'number' ? stats.unlockedBadges : 0;
      const masteredCards = typeof stats.masteredFlashcards === 'number' ? stats.masteredFlashcards : 0;

      const trackLabel =
        track === 'ketekunan'
          ? 'Beasiswa Ketekunan & Hafalan Sains'
          : track === 'keringanan'
          ? 'Beasiswa Keringanan Pendidikan & Kitab/Alat Praktikum'
          : 'Beasiswa Prestasi Sains (KSM / OSN)';

      const levelLabel =
        level === 'smp' ? 'MTs / SMP' : level === 'olimpiade' ? 'KSM / OSN' : 'MA / SMA';

      const promptText = [
        `Evaluasi pengajuan beasiswa santri berikut secara objektif, bijak, dan memotivasi:`,
        `- Nama Santri: ${String(studentName).slice(0, 80)}`,
        `- Asal Madrasah/Pesantren: ${String(schoolName || 'Belum dicantumkan').slice(0, 100)}`,
        `- Jenjang: ${levelLabel}`,
        `- Jalur Pilihan: ${trackLabel}`,
        `- Minat Bidang IPA: ${String(focusSubject).slice(0, 50)}`,
        `- Rekam Belajar Nyata di Santri313: ${quizSessions} sesi kuis selesai, rata-rata skor ${quizAvg}%, ${perfectCount} kali skor 100%, ${badgesCount} lencana prestasi terbuka, ${masteredCards} kartu flashcard dikuasai.`,
        `- Esai / Kondisi & Cita-cita Santri: "${essay.trim().slice(0, 1200)}"`,
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: promptText,
        system_instruction:
          'Anda adalah Dewan Pembina Beasiswa Cerdas Santri313. Nilai kelayakan secara adil berdasarkan rekam belajar nyata dan motivasi santri, tanpa mengarang angka palsu, serta berikan rekomendasi paket dukungan dan rencana belajar IPA yang konkret dalam Bahasa Indonesia.',
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              statusRekomendasi: {
                type: 'string',
                description:
                  'Status singkat: Sangat Direkomendasikan, Layak dengan Penguatan, atau Tahap Pembinaan Awal',
              },
              prioritasDukungan: {
                type: 'string',
                description:
                  'Bentuk dukungan prioritas yang disarankan (misalnya Subsidi Kitab & Alat Lab IPA, Pembinaan KSM/OSN, atau Keringanan SPP)',
              },
              analisisKekuatan: {
                type: 'string',
                description:
                  'Ringkasan 2 kalimat mengenai kekuatan rekam belajar dan motivasi santri',
              },
              rencanaTindakLanjut: {
                type: 'array',
                items: { type: 'string' },
                description:
                  'Tepat 3 langkah konkret bagi santri untuk memperkuat kelayakan beasiswa IPA',
              },
              pesanPembina: {
                type: 'string',
                description: 'Pesan penyemangat yang santun dan bernilai adab keilmuan',
              },
            },
            required: [
              'statusRekomendasi',
              'prioritasDukungan',
              'analisisKekuatan',
              'rencanaTindakLanjut',
              'pesanPembina',
            ],
          },
        },
      });

      const jsonStr = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(jsonStr);
      res.json({
        evaluation: {
          statusRekomendasi: parsed.statusRekomendasi || 'Layak dengan Penguatan',
          prioritasDukungan: parsed.prioritasDukungan || trackLabel,
          analisisKekuatan: parsed.analisisKekuatan || '',
          rencanaTindakLanjut: Array.isArray(parsed.rencanaTindakLanjut)
            ? parsed.rencanaTindakLanjut.slice(0, 3)
            : [],
          pesanPembina: parsed.pesanPembina || '',
        },
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/beasiswa/advisor', async (req, res) => {
    try {
      const { question, contextSummary = '' } = req.body ?? {};
      if (!question || typeof question !== 'string' || !question.trim()) {
        res.status(400).json({ error: 'Pertanyaan seputar shodaqoh, infaq, atau beasiswa tidak boleh kosong.' });
        return;
      }

      const ai = createAiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `${contextSummary ? `Konteks perencanaan saat ini: ${String(contextSummary).slice(0, 400)}\n\n` : ''}Pertanyaan: ${question.trim().slice(0, 1000)}`,
        system_instruction: [
          'Anda adalah "Konsultan Amanah Santri313", pembimbing cerdas di bidang shodaqoh, infaq pendidikan, zakat dasar, dan pengelolaan beasiswa santri.',
          'Berikan jawaban yang jelas, praktis, santun, seimbang antara prinsip syariah yang mu’tabar dan tata kelola filantropi pendidikan yang transparan.',
          'Jangan mengklaim fatwa absolut untuk kasus hukum kompleks; arahkan hal spesifik ke asatidz/amil setempat bila perlu, namun tetap berikan panduan hitung dan perencanaan yang langsung bermanfaat.',
        ].join('\n'),
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      res.json({
        answer:
          interaction.output_text?.trim() ||
          'Maaf, konsultan belum dapat menyusun jawaban saat ini. Silakan coba lagi.',
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Santri313 Guru IPA Virtual berjalan di http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
