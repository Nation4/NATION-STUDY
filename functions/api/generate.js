export async function onRequestPost(context) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };

  try {
    const apiKey = context.env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: 'GEMINI_API_KEY belum dipasang di pengaturan Cloudflare Pages.',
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

    const model = 'gemini-2.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const parts = [];
    let useJsonSchema = false;

    // 1. MODE EKSTRAKSI MEDIA (PDF, AUDIO MP3/WAV/M4A/OGG, & GAMBAR)
    if (mode === 'extract_media' || mode === 'extract_image') {
      if (!fileData || !fileData.base64 || !fileData.mimeType) {
        return new Response(
          JSON.stringify({ error: 'Data file media tidak lengkap.' }),
          { status: 400, headers: corsHeaders }
        );
      }

      const mime = String(fileData.mimeType).toLowerCase();
      let extractInstruction =
        'Baca dan salin seluruh tulisan, rumus, atau materi yang ada di dalam foto catatan ini secara akurat dan rapi dalam bahasa Indonesia. Jika berupa diagram atau tabel, jelaskan isinya secara terstruktur. Langsung tulis isi materinya tanpa kalimat pembuka atau penutup.';

      if (mime === 'application/pdf') {
        extractInstruction =
          'Ekstrak dan salin seluruh isi materi dari dokumen PDF ini secara lengkap, rapi, dan terstruktur dalam bahasa Indonesia (pertahankan subjudul, poin penting, tabel, dan rumus). Langsung tulis isi materinya tanpa kalimat pembuka atau penutup.';
      } else if (mime.startsWith('audio/')) {
        extractInstruction =
          'Transkrip dan sarikan seluruh isi rekaman suara / materi audio ini ke dalam bahasa Indonesia yang rapi, jelas, dan terstruktur per topik sehingga siap dipelajari siswa. Langsung tulis hasil transkrip/materinya tanpa kalimat pembuka atau penutup.';
      }

      parts.push({ text: extractInstruction });
      parts.push({
        inlineData: {
          mimeType: fileData.mimeType,
          data: fileData.base64,
        },
      });
    } else {
      // 2. MODE ALAT BELAJAR DARI TEKS MATERI YANG SUDAH DIEKSTRAK
      const cleanSource = String(sourceText || '').slice(0, 65000);
      if (!cleanSource.trim()) {
        return new Response(
          JSON.stringify({ error: 'Materi pelajaran masih kosong.' }),
          { status: 400, headers: corsHeaders }
        );
      }

      const baseContext = `Berikut adalah materi pelajaran siswa:\n"""\n${cleanSource}\n"""\n\n`;

      if (mode === 'rangkuman') {
        parts.push({
          text:
            baseContext +
            'Buatkan rangkuman materi yang terstruktur, jelas, mudah dipahami pelajar Indonesia, menggunakan poin-poin penting dan subjudul yang rapi. Langsung mulai dengan isi rangkuman tanpa kata pengantar.',
        });
      } else if (mode === 'flashcard') {
        useJsonSchema = true;
        parts.push({
          text:
            baseContext +
            'Buatkan 8 sampai 10 kartu hafalan (flashcard) dalam bahasa Indonesia berdasarkan materi di atas. Kembalikan HANYA array JSON valid dengan format: [{"front": "pertanyaan atau istilah singkat", "back": "jawaban atau penjelasan ringkas"}]',
        });
      } else if (mode === 'kuis') {
        useJsonSchema = true;
        parts.push({
          text:
            baseContext +
            'Buatkan 5 soal latihan pilihan ganda dalam bahasa Indonesia berdasarkan materi di atas. Kembalikan HANYA array JSON valid dengan format: [{"question": "teks soal", "options": ["pilihan A", "pilihan B", "pilihan C", "pilihan D"], "answerIndex": 0, "explanation": "pembahasan singkat mengapa jawaban tersebut benar"}]',
        });
      } else if (mode === 'mindmap') {
        useJsonSchema = true;
        parts.push({
          text:
            baseContext +
            'Buatkan peta konsep (mind-map) terstruktur dalam bahasa Indonesia dari materi di atas. Kembalikan HANYA objek JSON valid dengan format: {"centralTopic": "Judul Topik Utama", "branches": [{"title": "Judul Cabang", "items": ["subpoin 1", "subpoin 2", "subpoin 3"]}]}',
        });
      } else if (mode === 'slide') {
        useJsonSchema = true;
        parts.push({
          text:
            baseContext +
            'Buatkan 5 sampai 7 slide presentasi belajar dalam bahasa Indonesia dari materi di atas. Kembalikan HANYA array JSON valid dengan format: [{"title": "Judul Slide", "points": ["poin 1", "poin 2", "poin 3"], "note": "catatan singkat pembicara / tips hafalan"}]',
        });
      } else if (mode === 'infographic') {
        useJsonSchema = true;
        parts.push({
          text:
            baseContext +
            'Buatkan struktur poster infografis ringkas dalam bahasa Indonesia dari materi di atas. Kembalikan HANYA objek JSON valid dengan format: {"headline": "Judul Utama Menarik", "subtitle": "Subjudul singkat", "highlights": [{"label": "Konsep/Angka Kunci", "value": "Penjelasan singkat"}], "steps": [{"title": "Judul Poin/Tahap", "detail": "Penjelasan ringkas"}], "takeaway": "Satu kalimat intisari wajib hafal"}',
        });
      } else {
        // MODE CHAT AI
        const recentHistory = Array.isArray(chatHistory)
          ? chatHistory
              .slice(-8)
              .map(
                (m) =>
                  `${m.role === 'user' ? 'Siswa' : 'Tutor AI'}: ${m.text}`
              )
              .join('\n')
          : '';

        parts.push({
          text:
            baseContext +
            (recentHistory ? `Riwayat percakapan:\n${recentHistory}\n\n` : '') +
            `Pertanyaan siswa: ${userPrompt}\n\nJawablah sebagai tutor belajar yang ramah, jelas, dan akurat dalam bahasa Indonesia berdasarkan materi di atas.`,
        });
      }
    }

    const payload = {
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.4,
        ...(useJsonSchema ? { responseMimeType: 'application/json' } : {}),
      },
    };

    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const geminiData = await geminiRes.json();

    if (!geminiRes.ok) {
      const errMsg =
        geminiData?.error?.message ||
        'Server AI sedang sibuk. Coba beberapa saat lagi.';
      return new Response(JSON.stringify({ error: errMsg }), {
        status: geminiRes.status,
        headers: corsHeaders,
      });
    }

    let outputText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';

    if (useJsonSchema) {
      outputText = outputText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();
    }

    return new Response(JSON.stringify({ result: outputText }), {
      status: 200,
      headers: corsHeaders,
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err?.message || 'Terjadi kesalahan pada server fungsi.',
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
