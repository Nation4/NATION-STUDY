function base64ToUint8Array(base64) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return Array.from(bytes);
}

function extractCleanJson(rawText, expectArray = true) {
  let cleaned = String(rawText || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const openChar = expectArray ? '[' : '{';
  const closeChar = expectArray ? ']' : '}';
  const startIdx = cleaned.indexOf(openChar);
  const endIdx = cleaned.lastIndexOf(closeChar);

  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    cleaned = cleaned.slice(startIdx, endIdx + 1);
  }

  // Validasi agar selalu JSON sah sebelum dikirim ke aplikasi
  const parsed = JSON.parse(cleaned);
  return JSON.stringify(parsed);
}

async function runCloudflareTextAI(ai, messages, maxTokens = 1800) {
  const models = [
    '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    '@cf/meta/llama-3.1-8b-instruct',
  ];

  let lastErr = null;
  for (const model of models) {
    try {
      const res = await ai.run(model, {
        messages,
        max_tokens: maxTokens,
        temperature: 0.35,
      });
      const text =
        res?.response || res?.choices?.[0]?.message?.content || '';
      if (text && text.trim()) {
        return text.trim();
      }
    } catch (err) {
      lastErr = err;
    }
  }

  throw new Error(
    lastErr?.message || 'Model AI Cloudflare sedang sibuk. Coba lagi.'
  );
}

export async function onRequestPost(context) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };

  try {
    const ai = context.env.AI;
    if (!ai) {
      return new Response(
        JSON.stringify({
          error:
            'Binding Workers AI (variabel AI) belum dipasang. Buka Cloudflare Pages -> Settings -> Bindings -> Add -> Workers AI -> isi nama variabel: AI.',
        }),
        { status: 500, headers: corsHeaders }
      );
    }

    const body = await context.request.json();
    const {
      mode = 'chat',
      sourceText = '',
      fileData = null,
      userPrompt = '',
      chatHistory = [],
    } = body;

    // 1. MODE EKSTRAKSI AUDIO (MP3/WAV/M4A/OGG) & FOTO CATATAN
    if (mode === 'extract_media' || mode === 'extract_image') {
      if (!fileData || !fileData.base64) {
        return new Response(
          JSON.stringify({ error: 'Data file media tidak lengkap.' }),
          { status: 400, headers: corsHeaders }
        );
      }

      const mime = String(fileData.mimeType || '').toLowerCase();

      // A. Transkrip Audio via Cloudflare Whisper
      if (mime.startsWith('audio/')) {
        const audioBytes = base64ToUint8Array(fileData.base64);
        const whisperRes = await ai.run('@cf/openai/whisper', {
          audio: audioBytes,
        });

        const transcript = (whisperRes?.text || '').trim();
        if (!transcript) {
          throw new Error(
            'Suara tidak terdeteksi di file audio ini. Pastikan rekaman terdengar jelas.'
          );
        }

        return new Response(JSON.stringify({ result: transcript }), {
          status: 200,
          headers: corsHeaders,
        });
      }

      // B. Baca Foto Catatan via Cloudflare Vision AI
      let extractedImageText = '';
      try {
        const visionRes = await ai.run(
          '@cf/meta/llama-3.2-11b-vision-instruct',
          {
            messages: [
              {
                role: 'user',
                content: [
                  {
                    type: 'text',
                    text: 'Baca dan salin seluruh tulisan, rumus, atau catatan pelajaran yang ada di foto ini secara akurat dan rapi dalam bahasa Indonesia. Langsung tulis isi materinya tanpa kalimat pembuka atau penutup.',
                  },
                  {
                    type: 'image_url',
                    image_url: {
                      url: `data:${fileData.mimeType || 'image/jpeg'};base64,${fileData.base64}`,
                    },
                  },
                ],
              },
            ],
            max_tokens: 1500,
          }
        );
        extractedImageText =
          visionRes?.response ||
          visionRes?.choices?.[0]?.message?.content ||
          '';
      } catch {
        // Fallback otomatis ke LLaVA jika model Llama Vision belum diaktifkan
        const imageBytes = base64ToUint8Array(fileData.base64);
        const llavaRes = await ai.run('@cf/llava-hf/llava-1.5-7b-hf', {
          image: imageBytes,
          prompt:
            'Salin seluruh teks dan jelaskan materi pelajaran yang tertulis di dalam gambar ini secara lengkap dalam bahasa Indonesia.',
          max_tokens: 1024,
        });
        extractedImageText = llavaRes?.description || llavaRes?.response || '';
      }

      if (!extractedImageText.trim()) {
        throw new Error(
          'Tulisan pada foto tidak terbaca jelas. Coba foto ulang dengan pencahayaan lebih terang.'
        );
      }

      return new Response(
        JSON.stringify({ result: extractedImageText.trim() }),
        { status: 200, headers: corsHeaders }
      );
    }

    // 2. MODE ALAT BELAJAR DARI TEKS MATERI
    const cleanSource = String(sourceText || '').slice(0, 28000);
    if (!cleanSource.trim()) {
      return new Response(
        JSON.stringify({ error: 'Materi pelajaran masih kosong.' }),
        { status: 400, headers: corsHeaders }
      );
    }

    const systemTutor =
      'Kamu adalah tutor belajar untuk pelajar Indonesia di aplikasi Nation Study. Gunakan bahasa Indonesia yang jelas, rapi, akurat, dan mudah dipahami.';

    if (mode === 'rangkuman') {
      const result = await runCloudflareTextAI(ai, [
        { role: 'system', content: systemTutor },
        {
          role: 'user',
          content: `Buatkan rangkuman materi berikut secara terstruktur menggunakan subjudul dan poin-poin penting. Langsung mulai dengan isi rangkuman tanpa kata pengantar:\n\n"""\n${cleanSource}\n"""`,
        },
      ]);
      return new Response(JSON.stringify({ result }), {
        status: 200,
        headers: corsHeaders,
      });
    }

    if (mode === 'flashcard') {
      const raw = await runCloudflareTextAI(ai, [
        {
          role: 'system',
          content:
            'Kamu hanya membalas dengan JSON array valid tanpa teks tambahan di luar JSON.',
        },
        {
          role: 'user',
          content: `Buatkan 8 kartu hafalan (flashcard) dalam bahasa Indonesia dari materi berikut. Format wajib JSON array: [{"front": "pertanyaan atau istilah singkat", "back": "jawaban ringkas"}]\n\nMateri:\n"""\n${cleanSource}\n"""`,
        },
      ]);
      const result = extractCleanJson(raw, true);
      return new Response(JSON.stringify({ result }), {
        status: 200,
        headers: corsHeaders,
      });
    }

    if (mode === 'kuis') {
      const raw = await runCloudflareTextAI(ai, [
        {
          role: 'system',
          content:
            'Kamu hanya membalas dengan JSON array valid tanpa teks tambahan di luar JSON.',
        },
        {
          role: 'user',
          content: `Buatkan 5 soal latihan pilihan ganda dalam bahasa Indonesia dari materi berikut. Format wajib JSON array: [{"question": "teks soal", "options": ["pilihan A", "pilihan B", "pilihan C", "pilihan D"], "answerIndex": 0, "explanation": "pembahasan singkat mengapa jawaban tersebut benar"}]\n\nMateri:\n"""\n${cleanSource}\n"""`,
        },
      ]);
      const result = extractCleanJson(raw, true);
      return new Response(JSON.stringify({ result }), {
        status: 200,
        headers: corsHeaders,
      });
    }

    if (mode === 'mindmap') {
      const raw = await runCloudflareTextAI(ai, [
        {
          role: 'system',
          content:
            'Kamu hanya membalas dengan JSON objek valid tanpa teks tambahan di luar JSON.',
        },
        {
          role: 'user',
          content: `Buatkan peta konsep (mind-map) dalam bahasa Indonesia dari materi berikut. Format wajib JSON objek: {"centralTopic": "Judul Topik Utama", "branches": [{"title": "Judul Cabang", "items": ["subpoin 1", "subpoin 2", "subpoin 3"]}]}\n\nMateri:\n"""\n${cleanSource}\n"""`,
        },
      ]);
      const result = extractCleanJson(raw, false);
      return new Response(JSON.stringify({ result }), {
        status: 200,
        headers: corsHeaders,
      });
    }

    if (mode === 'slide') {
      const raw = await runCloudflareTextAI(ai, [
        {
          role: 'system',
          content:
            'Kamu hanya membalas dengan JSON array valid tanpa teks tambahan di luar JSON.',
        },
        {
          role: 'user',
          content: `Buatkan 5 sampai 7 slide presentasi belajar dalam bahasa Indonesia dari materi berikut. Format wajib JSON array: [{"title": "Judul Slide", "points": ["poin 1", "poin 2", "poin 3"], "note": "tips hafalan singkat"}]\n\nMateri:\n"""\n${cleanSource}\n"""`,
        },
      ]);
      const result = extractCleanJson(raw, true);
      return new Response(JSON.stringify({ result }), {
        status: 200,
        headers: corsHeaders,
      });
    }

    if (mode === 'infographic') {
      const raw = await runCloudflareTextAI(ai, [
        {
          role: 'system',
          content:
            'Kamu hanya membalas dengan JSON objek valid tanpa teks tambahan di luar JSON.',
        },
        {
          role: 'user',
          content: `Buatkan struktur poster infografis ringkas dalam bahasa Indonesia dari materi berikut. Format wajib JSON objek: {"headline": "Judul Utama Menarik", "subtitle": "Subjudul singkat", "highlights": [{"label": "Konsep Kunci", "value": "Penjelasan singkat"}], "steps": [{"title": "Judul Tahap/Poin", "detail": "Penjelasan ringkas"}], "takeaway": "Satu kalimat intisari wajib hafal"}\n\nMateri:\n"""\n${cleanSource}\n"""`,
        },
      ]);
      const result = extractCleanJson(raw, false);
      return new Response(JSON.stringify({ result }), {
        status: 200,
        headers: corsHeaders,
      });
    }

    // MODE CHAT AI
    const historyMessages = Array.isArray(chatHistory)
      ? chatHistory.slice(-6).map((m) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: String(m.text || ''),
        }))
      : [];

    const result = await runCloudflareTextAI(ai, [
      {
        role: 'system',
        content: `${systemTutor}\n\nGunakan materi pelajaran berikut sebagai acuan utama menjawab pertanyaan siswa:\n"""\n${cleanSource}\n"""`,
      },
      ...historyMessages,
      { role: 'user', content: String(userPrompt || '') },
    ]);

    return new Response(JSON.stringify({ result }), {
      status: 200,
      headers: corsHeaders,
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err?.message || 'Terjadi kesalahan pada server Workers AI.',
      }),
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
