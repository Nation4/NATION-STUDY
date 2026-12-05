function normalizeAIOutput(output) {
  if (!output) return '';
  const raw =
    output.response !== undefined
      ? output.response
      : output.choices?.[0]?.message?.content ?? output;

  if (typeof raw === 'string') {
    return raw;
  }
  if (typeof raw === 'object' && raw !== null) {
    return JSON.stringify(raw);
  }
  return String(raw);
}

function extractJsonByBrackets(rawInput, openChar, closeChar) {
  const text = normalizeAIOutput(rawInput);
  const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf(openChar);
  const end = cleaned.lastIndexOf(closeChar);

  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Format jawaban AI belum sesuai. Silakan tekan tombol buat ulang.');
  }

  const sliced = cleaned.slice(start, end + 1);
  const parsed = JSON.parse(sliced);

  if (openChar === '[' && !Array.isArray(parsed) && typeof parsed === 'object' && parsed !== null) {
    const innerArray = Object.values(parsed).find((val) => Array.isArray(val));
    if (innerArray) {
      return JSON.stringify(innerArray);
    }
  }

  return JSON.stringify(parsed);
}

function buildUserAssistantMessages(systemInstruction, rawMessages) {
  const merged = [];

  for (const msg of rawMessages) {
    const role = msg.role === 'assistant' ? 'assistant' : 'user';
    const text = (msg.text || '').trim();
    if (!text) continue;

    if (merged.length > 0 && merged[merged.length - 1].role === role) {
      merged[merged.length - 1].content += `\n\n${text}`;
    } else {
      merged.push({ role, content: text });
    }
  }

  if (merged.length > 0 && merged[0].role === 'user') {
    merged[0].content = `${systemInstruction}\n\n${merged[0].content}`;
  } else {
    merged.unshift({ role: 'user', content: systemInstruction });
  }

  return merged;
}

async function runAIWithAutoAgree(env, model, payload) {
  try {
    return await env.AI.run(model, payload);
  } catch (err) {
    const msg = String(err?.message || err || '').toLowerCase();
    if (msg.includes('agree') || msg.includes('license')) {
      await env.AI.run(model, { prompt: 'agree' });
      return await env.AI.run(model, payload);
    }
    throw err;
  }
}

async function runTextWithFallback(env, messages, maxTokens) {
  const activeModels = [
    '@cf/google/gemma-3-12b-it',
    '@cf/google/gemma-4-26b-a4b-it',
    '@cf/meta/llama-3.1-8b-instruct-fp8-fast',
    '@cf/meta/llama-3.2-3b-instruct',
    '@cf/meta/llama-4-scout-17b-16e-instruct',
    '@cf/mistralai/mistral-small-3.1-24b-instruct',
    '@cf/qwen/qwen2.5-72b-instruct',
  ];

  const errors = [];
  for (const model of activeModels) {
    try {
      const output = await runAIWithAutoAgree(env, model, {
        messages,
        max_tokens: maxTokens,
        temperature: 0.4,
      });
      const text = normalizeAIOutput(output);
      if (text) {
        return text;
      }
    } catch (err) {
      errors.push(`${model}: ${err?.message || 'gagal'}`);
    }
  }

  throw new Error(`Model AI gagal merespons. Detail: ${errors[0] || 'Server sibuk'}`);
}

async function extractTextFromImage(env, base64Data, mimeType) {
  const promptText =
    'Salin dan tuliskan kembali seluruh teks materi pelajaran yang terlihat pada gambar catatan atau buku ini secara rapi dalam bahasa Indonesia. Jika ada diagram atau rumus, jelaskan singkat isinya.';
  const dataUri = `data:${mimeType || 'image/jpeg'};base64,${base64Data}`;

  const multimodalModels = [
    '@cf/meta/llama-4-scout-17b-16e-instruct',
    '@cf/mistralai/mistral-small-3.1-24b-instruct',
  ];

  let lastError = null;
  for (const model of multimodalModels) {
    try {
      const res = await runAIWithAutoAgree(env, model, {
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: promptText },
              { type: 'image_url', image_url: { url: dataUri } },
            ],
          },
        ],
        max_tokens: 1200,
      });
      const text = normalizeAIOutput(res);
      if (text) return text;
    } catch (err) {
      lastError = err;
    }
  }

  const legacyVisionModels = [
    '@cf/meta/llama-3.2-11b-vision-instruct',
    '@cf/llava-hf/llava-1.5-7b-hf',
  ];

  const bytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
  const byteArray = Array.from(bytes);

  for (const model of legacyVisionModels) {
    try {
      const res = await runAIWithAutoAgree(env, model, {
        prompt: promptText,
        image: byteArray,
        max_tokens: 1024,
      });
      const text = normalizeAIOutput(res);
      if (text) return text;
    } catch (err) {
      lastError = err;
    }
  }

  throw new Error(
    `Gagal membaca teks dari foto (${lastError?.message || 'pastikan foto jelas dan terang'}).`
  );
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    if (!env.AI) {
      return new Response(
        JSON.stringify({
          error:
            'Binding Workers AI belum aktif. Buka Cloudflare Pages > Settings > Bindings > Add > Workers AI dengan nama variabel "AI".',
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = await request.json();
    const { mode, sourceText, fileData, userPrompt, chatHistory } = body;

    if (mode === 'extract_image') {
      if (!fileData || !fileData.base64) {
        return new Response(
          JSON.stringify({ error: 'Data gambar tidak ditemukan.' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
      const extracted = await extractTextFromImage(
        env,
        fileData.base64,
        fileData.mimeType || 'image/jpeg'
      );
      return new Response(JSON.stringify({ result: extracted }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    let materialText = (sourceText || '').trim();

    if (fileData && fileData.base64 && !materialText) {
      const isTextFile =
        (fileData.mimeType && fileData.mimeType.startsWith('text/')) ||
        (fileData.name && /\.(txt|md)$/i.test(fileData.name));

      if (isTextFile) {
        const bytes = Uint8Array.from(atob(fileData.base64), (c) => c.charCodeAt(0));
        materialText = new TextDecoder().decode(bytes);
      } else {
        return new Response(
          JSON.stringify({
            error:
              'Gunakan menu Copy-Paste untuk teks panjang, File (.txt/.md), atau Gambar untuk foto catatan.',
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    const clippedMaterial = materialText.slice(0, 10000);
    const systemInstruction =
      'Kamu adalah asisten belajar cerdas di platform Nation Study untuk pelajar SMP/SMA di Indonesia. Selalu jawab dalam bahasa Indonesia yang jelas, ramah, terstruktur, dan mudah dipahami.';

    const rawTurns = [];

    if (mode === 'rangkuman') {
      rawTurns.push({
        role: 'user',
        text: `MATERI PELAJARAN:\n"""\n${clippedMaterial}\n"""\n\nBuatkan rangkuman materi di atas secara rapi dengan poin-poin utama, istilah penting, dan kesimpulan singkat agar mudah dihafal.`,
      });
    } else if (mode === 'flashcard') {
      rawTurns.push({
        role: 'user',
        text: `MATERI PELAJARAN:\n"""\n${clippedMaterial}\n"""\n\nBuatkan 6 kartu flashcard dari materi di atas. Balas HANYA dengan JSON array valid tanpa teks pembuka atau penutup, ikuti persis struktur ini:
[
  { "front": "Pertanyaan atau istilah singkat", "back": "Jawaban jelas dan ringkas" }
]`,
      });
    } else if (mode === 'kuis') {
      rawTurns.push({
        role: 'user',
        text: `MATERI PELAJARAN:\n"""\n${clippedMaterial}\n"""\n\nBuatkan 5 soal pilihan ganda dari materi di atas. Balas HANYA dengan JSON array valid tanpa teks pembuka atau penutup, ikuti persis struktur ini:
[
  {
    "question": "Teks pertanyaan",
    "options": ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"],
    "answerIndex": 0,
    "explanation": "Penjelasan singkat mengapa jawaban tersebut benar"
  }
]`,
      });
    } else if (mode === 'mindmap') {
      rawTurns.push({
        role: 'user',
        text: `MATERI PELAJARAN:\n"""\n${clippedMaterial}\n"""\n\nUbah materi di atas menjadi peta konsep (Mind-Map) bercabang. Balas HANYA dengan JSON objek valid tanpa teks tambahan, ikuti persis struktur ini:
{
  "centralTopic": "Judul Topik Utama",
  "branches": [
    {
      "title": "Cabang Subtopik 1",
      "items": ["Poin detail 1", "Poin detail 2", "Poin detail 3"]
    }
  ]
}
Buat 3 sampai 5 cabang subtopik yang padat dan jelas.`,
      });
    } else if (mode === 'slide') {
      rawTurns.push({
        role: 'user',
        text: `MATERI PELAJARAN:\n"""\n${clippedMaterial}\n"""\n\nBuatkan 5 sampai 6 slide presentasi belajar dari materi di atas. Balas HANYA dengan JSON array valid tanpa teks tambahan, ikuti persis struktur ini:
[
  {
    "title": "Judul Slide",
    "points": ["Poin utama 1", "Poin utama 2", "Poin utama 3"],
    "note": "Penjelasan singkat untuk dipahami siswa"
  }
]`,
      });
    } else if (mode === 'infographic') {
      rawTurns.push({
        role: 'user',
        text: `MATERI PELAJARAN:\n"""\n${clippedMaterial}\n"""\n\nSusun materi di atas menjadi data poster Infografis belajar yang menarik. Balas HANYA dengan JSON objek valid tanpa teks tambahan, ikuti persis struktur ini:
{
  "headline": "Judul Besar Poster",
  "subtitle": "Satu kalimat pengantar topik",
  "highlights": [
    { "label": "Konsep Penting 1", "value": "Penjelasan singkat 1 kalimat" },
    { "label": "Konsep Penting 2", "value": "Penjelasan singkat 1 kalimat" }
  ],
  "steps": [
    { "title": "Poin / Tahap 1", "detail": "Penjelasan singkat" },
    { "title": "Poin / Tahap 2", "detail": "Penjelasan singkat" },
    { "title": "Poin / Tahap 3", "detail": "Penjelasan singkat" }
  ],
  "takeaway": "Intisari atau rumus/kesimpulan paling penting yang wajib diingat"
}`,
      });
    } else {
      rawTurns.push({
        role: 'user',
        text: `MATERI PELAJARAN:\n"""\n${clippedMaterial}\n"""\n\nGunakan materi di atas untuk menjawab pertanyaan siswa berikut.`,
      });

      if (Array.isArray(chatHistory)) {
        chatHistory.slice(-4).forEach((m) => {
          rawTurns.push({
            role: m.role === 'user' ? 'user' : 'assistant',
            text: m.text,
          });
        });
      }

      rawTurns.push({
        role: 'user',
        text: userPrompt || 'Jelaskan inti dari materi pelajaran ini.',
      });
    }

    const formattedMessages = buildUserAssistantMessages(systemInstruction, rawTurns);
    let finalResult = await runTextWithFallback(env, formattedMessages, 1600);

    if (mode === 'flashcard' || mode === 'kuis' || mode === 'slide') {
      finalResult = extractJsonByBrackets(finalResult, '[', ']');
    } else if (mode === 'mindmap' || mode === 'infographic') {
      finalResult = extractJsonByBrackets(finalResult, '{', '}');
    }

    return new Response(JSON.stringify({ result: finalResult }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || 'Terjadi kesalahan saat memproses AI.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
