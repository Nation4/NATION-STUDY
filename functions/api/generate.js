function extractJsonByBrackets(rawText, openChar, closeChar) {
  const cleaned = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf(openChar);
  const end = cleaned.lastIndexOf(closeChar);

  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Format tampilan visual belum sesuai. Silakan tekan tombol buat ulang.');
  }

  const sliced = cleaned.slice(start, end + 1);
  const parsed = JSON.parse(sliced);
  return JSON.stringify(parsed);
}

function buildGemmaMessages(systemInstruction, rawMessages) {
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

async function runGemmaWithFallback(env, messages, maxTokens) {
  const candidateModels = [
    '@cf/google/gemma-3-12b-it',
    '@cf/google/gemma-7b-it-lora',
    '@cf/meta/llama-3.1-8b-instruct',
  ];

  let lastError = null;
  for (const model of candidateModels) {
    try {
      const output = await env.AI.run(model, {
        messages,
        max_tokens: maxTokens,
        temperature: 0.4,
      });
      if (output && output.response) {
        return output.response;
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Semua model AI sedang sibuk, coba beberapa saat lagi.');
}

async function extractTextFromImage(env, base64Data, mimeType) {
  const visionModel = '@cf/meta/llama-3.2-11b-vision-instruct';
  const promptText =
    'Salin dan tuliskan kembali seluruh teks materi pelajaran yang terlihat pada gambar catatan atau buku ini secara rapi dalam bahasa Indonesia. Jika ada diagram atau rumus, jelaskan singkat isinya.';

  try {
    const res = await env.AI.run(visionModel, {
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: promptText },
            {
              type: 'image_url',
              image_url: { url: `data:${mimeType || 'image/jpeg'};base64,${base64Data}` },
            },
          ],
        },
      ],
      max_tokens: 1200,
    });
    if (res && res.response) return res.response;
  } catch {
    // Fallback format array byte jika dibutuhkan runtime
    const bytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
    const resFallback = await env.AI.run(visionModel, {
      prompt: promptText,
      image: Array.from(bytes),
      max_tokens: 1200,
    });
    if (resFallback && resFallback.response) return resFallback.response;
  }

  throw new Error('Gagal membaca teks dari gambar. Pastikan foto terlihat jelas dan terang.');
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

    // Mode khusus membaca gambar saat pengguna mengunggah foto catatan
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

    const gemmaMessages = buildGemmaMessages(systemInstruction, rawTurns);
    let finalResult = await runGemmaWithFallback(env, gemmaMessages, 1600);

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
