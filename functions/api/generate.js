function extractJsonArray(rawText) {
  // Bersihkan pembungkus markdown ```json ... ``` jika Gemma menambahkannya
  const cleaned = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');

  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Format jawaban AI belum sesuai. Silakan tekan tombol buat ulang.');
  }

  const sliced = cleaned.slice(start, end + 1);
  const parsed = JSON.parse(sliced);
  return JSON.stringify(parsed);
}

// Model Gemma sering menolak role "system" terpisah, jadi digabung ke pesan user pertama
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

    let materialText = (sourceText || '').trim();

    if (fileData && fileData.base64) {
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
              'Mode AI bawaan Cloudflare saat ini mendukung Copy-Paste teks atau file .txt. Silakan tempel teks materimu lewat menu Copy-Paste.',
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // Batasi panjang teks agar pemakaian Neurons tetap hemat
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
    let finalResult = await runGemmaWithFallback(env, gemmaMessages, 1400);

    if (mode === 'flashcard' || mode === 'kuis') {
      finalResult = extractJsonArray(finalResult);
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
