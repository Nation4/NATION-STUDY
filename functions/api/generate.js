const TEXT_MODELS = [
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  '@cf/meta/llama-4-scout-17b-16e-instruct',
  '@cf/google/gemma-3-12b-it',
  '@cf/meta/llama-3.2-3b-instruct',
];

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

function base64ToUint8Array(base64) {
  const clean = String(base64 || '').replace(/^data:[^;]+;base64,/, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function cleanAndParseJson(rawOutput, expectedType = 'object') {
  if (typeof rawOutput === 'object' && rawOutput !== null) {
    if (expectedType === 'array' && !Array.isArray(rawOutput)) {
      if (Array.isArray(rawOutput.items)) return rawOutput.items;
      if (Array.isArray(rawOutput.cards)) return rawOutput.cards;
      if (Array.isArray(rawOutput.flashcards)) return rawOutput.flashcards;
      if (Array.isArray(rawOutput.questions)) return rawOutput.questions;
      if (Array.isArray(rawOutput.quiz)) return rawOutput.quiz;
      if (Array.isArray(rawOutput.slides)) return rawOutput.slides;
    }
    return rawOutput;
  }

  let cleaned = String(rawOutput || '')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  const openChar = expectedType === 'array' ? '[' : '{';
  const closeChar = expectedType === 'array' ? ']' : '}';
  const startIdx = cleaned.indexOf(openChar);
  const endIdx = cleaned.lastIndexOf(closeChar);

  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    cleaned = cleaned.slice(startIdx, endIdx + 1);
  }

  return JSON.parse(cleaned);
}

async function runTextAI(env, messages, maxTokens = 2200) {
  let lastError = null;

  for (const model of TEXT_MODELS) {
    try {
      const response = await env.AI.run(model, {
        messages,
        max_tokens: maxTokens,
        temperature: 0.4,
      });

      const rawField =
        response?.response ??
        response?.result?.response ??
        response?.choices?.[0]?.message?.content ??
        (typeof response === 'string' ? response : null);

      if (rawField !== null && rawField !== undefined) {
        if (typeof rawField === 'object') {
          return rawField;
        }
        const trimmed = String(rawField).trim();
        if (trimmed) {
          return trimmed;
        }
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw new Error(
    lastError?.message || 'Semua model AI sedang sibuk. Silakan coba lagi.'
  );
}

async function handleMediaExtraction(env, fileData) {
  const mimeType = String(fileData?.mimeType || '').toLowerCase();
  const base64 = fileData?.base64 || '';

  if (!base64) {
    throw new Error('Data file media kosong atau gagal terbaca.');
  }

  if (mimeType.startsWith('audio/')) {
    const audioBytes = Array.from(base64ToUint8Array(base64));
    const audioModels = [
      '@cf/openai/whisper-large-v3-turbo',
      '@cf/openai/whisper',
    ];

    let lastAudioErr = null;
    for (const model of audioModels) {
      try {
        const res = await env.AI.run(model, { audio: audioBytes });
        const transcript = (res?.text || '').trim();
        if (transcript) return transcript;
      } catch (err) {
        lastAudioErr = err;
      }
    }

    throw new Error(
      lastAudioErr?.message ||
        'Suara pada rekaman tidak terdengar jelas atau gagal ditranskrip.'
    );
  }

  if (mimeType.startsWith('image/')) {
    const promptText =
      'Baca dan salin seluruh tulisan, rumus, dan catatan yang ada pada gambar ini secara rapi dalam Bahasa Indonesia. Jika ada diagram atau tabel, jelaskan isinya secara ringkas.';

    try {
      const dataUrl = `data:${mimeType};base64,${base64}`;
      const res = await env.AI.run('@cf/meta/llama-3.2-11b-vision-instruct', {
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: promptText },
              { type: 'image_url', image_url: { url: dataUrl } },
            ],
          },
        ],
        max_tokens: 1800,
      });

      const extracted =
        res?.response || res?.choices?.[0]?.message?.content || '';
      if (String(extracted).trim()) {
        return String(extracted).trim();
      }
    } catch {
      const imageBytes = Array.from(base64ToUint8Array(base64));
      const fallbackRes = await env.AI.run('@cf/llava-hf/llava-1.5-7b-hf', {
        image: imageBytes,
        prompt: promptText,
        max_tokens: 1500,
      });
      const fallbackText = (
        fallbackRes?.description ||
        fallbackRes?.response ||
        ''
      ).trim();
      if (fallbackText) return fallbackText;
    }

    throw new Error('Tidak ada tulisan yang dapat terbaca dari foto ini.');
  }

  throw new Error('Format media tidak didukung.');
}

export async function onRequestOptions() {
  return jsonResponse({ ok: true }, 200);
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    if (!env.AI) {
      return jsonResponse(
        {
          error:
            'Binding AI belum terhubung di Cloudflare Pages. Periksa Settings > Bindings > AI lalu Retry deployment.',
        },
        500
      );
    }

    const body = await request.json();
    const {
      mode = 'chat',
      sourceText = '',
      fileData = null,
      userPrompt = '',
      chatHistory = [],
    } = body || {};

    if (mode === 'extract_media') {
      const extractedText = await handleMediaExtraction(env, fileData);
      return jsonResponse({ result: extractedText });
    }

    const clippedMaterial = String(sourceText || '').slice(0, 14000).trim();
    if (!clippedMaterial) {
      return jsonResponse(
        { error: 'Isi materi di dalam folder ini kosong.' },
        400
      );
    }

    if (mode === 'rangkuman') {
      const rawSummary = await runTextAI(env, [
        {
          role: 'system',
          content:
            'Kamu adalah asisten belajar pelajar Indonesia. Buat rangkuman materi yang terstruktur, jelas, mudah dipahami, dan menggunakan Bahasa Indonesia yang baik tanpa basa-basi pembuka.',
        },
        {
          role: 'user',
          content: `Buat rangkuman lengkap dengan poin-poin penting dari materi berikut:\n\n${clippedMaterial}`,
        },
      ]);
      const summary =
        typeof rawSummary === 'object'
          ? JSON.stringify(rawSummary, null, 2)
          : String(rawSummary);
      return jsonResponse({ result: summary });
    }

    if (mode === 'flashcard') {
      const raw = await runTextAI(env, [
        {
          role: 'system',
          content:
            'Kamu adalah pembuat flashcard belajar. Balas HANYA dengan JSON array valid tanpa teks tambahan atau markdown. Format wajib: [{"front":"pertanyaan atau istilah","back":"jawaban atau definisi singkat"}] berisi 6 sampai 8 kartu dalam Bahasa Indonesia.',
        },
        {
          role: 'user',
          content: `Buat 6-8 flashcard tanya-jawab dari materi ini:\n\n${clippedMaterial}`,
        },
      ]);
      const parsed = cleanAndParseJson(raw, 'array');
      const normalized = Array.isArray(parsed)
        ? parsed.map((c) => ({
            front: String(c?.front || 'Pertanyaan'),
            back: String(c?.back || 'Jawaban'),
          }))
        : [];
      if (normalized.length === 0) {
        throw new Error('Gagal menyusun format flashcard.');
      }
      return jsonResponse({ result: JSON.stringify(normalized) });
    }

    if (mode === 'kuis') {
      const raw = await runTextAI(env, [
        {
          role: 'system',
          content:
            'Kamu adalah pembuat soal latihan pilihan ganda. Balas HANYA dengan JSON array valid tanpa markdown. Format wajib: [{"question":"teks soal","options":["A. ...","B. ...","C. ...","D. ..."],"answerIndex":0,"explanation":"penjelasan singkat jawaban benar"}] berisi 5 soal dalam Bahasa Indonesia. answerIndex adalah angka 0, 1, 2, atau 3.',
        },
        {
          role: 'user',
          content: `Buat 5 soal pilihan ganda beserta pembahasannya dari materi berikut:\n\n${clippedMaterial}`,
        },
      ]);
      const parsed = cleanAndParseJson(raw, 'array');
      const normalized = Array.isArray(parsed)
        ? parsed.map((q) => ({
            question: String(q?.question || 'Soal latihan'),
            options: Array.isArray(q?.options)
              ? q.options.map(String)
              : ['Opsi A', 'Opsi B', 'Opsi C', 'Opsi D'],
            answerIndex:
              typeof q?.answerIndex === 'number' &&
              q.answerIndex >= 0 &&
              q.answerIndex <= 3
                ? q.answerIndex
                : 0,
            explanation: String(
              q?.explanation || 'Sesuai konsep utama pada materi.'
            ),
          }))
        : [];
      if (normalized.length === 0) {
        throw new Error('Gagal menyusun soal kuis.');
      }
      return jsonResponse({ result: JSON.stringify(normalized) });
    }

    if (mode === 'mindmap') {
      const raw = await runTextAI(env, [
        {
          role: 'system',
          content:
            'Kamu adalah pembuat peta konsep (mind-map). Balas HANYA dengan JSON object valid tanpa markdown. Format wajib: {"centralTopic":"Judul Topik Utama","branches":[{"title":"Nama Cabang","items":["sub-poin 1","sub-poin 2"]}]} dengan 3 sampai 5 cabang utama dalam Bahasa Indonesia.',
        },
        {
          role: 'user',
          content: `Susun struktur mind-map dari materi berikut:\n\n${clippedMaterial}`,
        },
      ]);
      const parsed = cleanAndParseJson(raw, 'object');
      const normalized = {
        centralTopic: String(parsed?.centralTopic || 'Topik Utama Materi'),
        branches: Array.isArray(parsed?.branches)
          ? parsed.branches.map((b) => ({
              title: String(b?.title || 'Cabang Materi'),
              items: Array.isArray(b?.items) ? b.items.map(String) : [],
            }))
          : [],
      };
      if (normalized.branches.length === 0) {
        throw new Error('Gagal menyusun cabang mind-map.');
      }
      return jsonResponse({ result: JSON.stringify(normalized) });
    }

    if (mode === 'slide') {
      const raw = await runTextAI(env, [
        {
          role: 'system',
          content:
            'Kamu adalah pembuat slide presentasi belajar. Balas HANYA dengan JSON array valid tanpa markdown. Format wajib: [{"title":"Judul Slide","points":["poin 1","poin 2","poin 3"],"note":"catatan singkat pembicara"}] berisi 5 sampai 6 slide dalam Bahasa Indonesia.',
        },
        {
          role: 'user',
          content: `Buat 5-6 slide presentasi ringkas dari materi berikut:\n\n${clippedMaterial}`,
        },
      ]);
      const parsed = cleanAndParseJson(raw, 'array');
      const normalized = Array.isArray(parsed)
        ? parsed.map((s) => ({
            title: String(s?.title || 'Judul Slide'),
            points: Array.isArray(s?.points) ? s.points.map(String) : [],
            note: String(s?.note || ''),
          }))
        : [];
      if (normalized.length === 0) {
        throw new Error('Gagal menyusun slide presentasi.');
      }
      return jsonResponse({ result: JSON.stringify(normalized) });
    }

    if (mode === 'infographic') {
      const raw = await runTextAI(env, [
        {
          role: 'system',
          content:
            'Kamu adalah desainer konten infografis pendidikan. Balas HANYA dengan JSON object valid tanpa markdown. Format wajib: {"headline":"Judul Utama Menarik","subtitle":"Subjudul singkat","highlights":[{"label":"Fakta/Konsep 1","value":"Penjelasan singkat"},{"label":"Fakta/Konsep 2","value":"Penjelasan singkat"}],"steps":[{"title":"Poin Utama 1","detail":"Penjelasan ringkas"},{"title":"Poin Utama 2","detail":"Penjelasan ringkas"},{"title":"Poin Utama 3","detail":"Penjelasan ringkas"}],"takeaway":"Satu kalimat kesimpulan inti wajib hafal"} dalam Bahasa Indonesia.',
        },
        {
          role: 'user',
          content: `Ubah materi berikut menjadi struktur poster infografis padat dan informatif:\n\n${clippedMaterial}`,
        },
      ]);
      const parsed = cleanAndParseJson(raw, 'object');
      const normalized = {
        headline: String(parsed?.headline || 'Infografis Materi'),
        subtitle: String(parsed?.subtitle || 'Ringkasan Visual Nation Study'),
        highlights: Array.isArray(parsed?.highlights)
          ? parsed.highlights.map((h) => ({
              label: String(h?.label || 'Poin Penting'),
              value: String(h?.value || ''),
            }))
          : [],
        steps: Array.isArray(parsed?.steps)
          ? parsed.steps.map((st) => ({
              title: String(st?.title || 'Langkah / Konsep'),
              detail: String(st?.detail || ''),
            }))
          : [],
        takeaway: String(
          parsed?.takeaway || 'Pahami konsep utama untuk menguasai keseluruhan bab.'
        ),
      };
      return jsonResponse({ result: JSON.stringify(normalized) });
    }

    const recentHistory = Array.isArray(chatHistory)
      ? chatHistory.slice(-6).map((m) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: String(m.text || ''),
        }))
      : [];

    const rawReply = await runTextAI(env, [
      {
        role: 'system',
        content: `Kamu adalah tutor belajar pribadi di Nation Study. Jawab pertanyaan siswa secara ramah, jelas, dan akurat dalam Bahasa Indonesia berdasarkan materi berikut:\n\n${clippedMaterial}`,
      },
      ...recentHistory,
      {
        role: 'user',
        content: String(userPrompt || 'Jelaskan inti dari materi ini.'),
      },
    ]);

    const reply =
      typeof rawReply === 'object'
        ? JSON.stringify(rawReply, null, 2)
        : String(rawReply);

    return jsonResponse({ result: reply });
  } catch (err) {
    return jsonResponse(
      { error: err?.message || 'Terjadi kesalahan saat memproses permintaan AI.' },
      500
    );
  }
}
