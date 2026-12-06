import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Home,
  User,
  Moon,
  Sun,
  Settings,
  Plus,
  FileText,
  ClipboardPaste,
  Image as ImageIcon,
  Send,
  Sparkles,
  Layers,
  HelpCircle,
  Network,
  Presentation,
  BarChart3,
  Flame,
  Pencil,
  Trash2,
  ArrowLeft,
  Check,
  X,
  RotateCcw,
  Download,
  Upload,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  CheckCircle2,
  XCircle,
  Camera,
  FolderOpen,
  Lightbulb,
  Loader2,
  Volume2,
  Pause,
  Play,
  Square,
  Award,
  Timer,
  Coffee,
  Zap,
  Target,
  Lock,
  Share2,
  ShieldCheck,
  Search,
  AlertTriangle,
  Headphones,
  BookMarked,
  Mic,
  Link2,
  ZoomIn,
  ZoomOut,
  Move,
  MessageSquarePlus,
  Bug,
  Layers3,
} from 'lucide-react';

const STORAGE_KEYS = {
  PROFILE: 'nation_study_profile_v1',
  FOLDERS: 'nation_study_folders_v1',
  STREAK: 'nation_study_streak_v1',
  THEME: 'nation_study_theme_v1',
  STATS: 'nation_study_stats_v1',
  QUOTA: 'nation_study_quota_v1',
  BUG_REPORTS: 'nation_study_bug_reports_v2',
};

const MAX_SOURCE_TEXT_CHARS = 65000;

const QUOTA_PLANS = {
  standard: {
    id: 'standard',
    label: 'Standar Harian',
    desc: 'Hemat kuota server untuk pemakaian publik',
    maxImageScans: 6,
    maxAiGenerations: 20,
  },
  intensive: {
    id: 'intensive',
    label: 'Mode Ujian (Intensif)',
    desc: 'Batas lebih longgar saat persiapan ujian',
    maxImageScans: 15,
    maxAiGenerations: 50,
  },
};

/* ============================================================================
   KATEGORI MATA PELAJARAN & WARNA SAMPUL MAP (STATIONERY PALETTE)
============================================================================ */
const SUBJECTS = [
  {
    id: 'umum',
    label: 'Umum',
    spine: '#0F766E',
    pillLight: 'bg-teal-100 text-teal-800 border-teal-200',
    pillDark: 'bg-teal-950/80 text-teal-300 border-teal-800',
  },
  {
    id: 'matematika',
    label: 'Matematika',
    spine: '#1D4ED8',
    pillLight: 'bg-blue-100 text-blue-800 border-blue-200',
    pillDark: 'bg-blue-950/80 text-blue-300 border-blue-800',
  },
  {
    id: 'ipa',
    label: 'IPA / Sains',
    spine: '#15803D',
    pillLight: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    pillDark: 'bg-emerald-950/80 text-emerald-300 border-emerald-800',
  },
  {
    id: 'ips',
    label: 'IPS / Sejarah',
    spine: '#B45309',
    pillLight: 'bg-amber-100 text-amber-900 border-amber-200',
    pillDark: 'bg-amber-950/80 text-amber-300 border-amber-800',
  },
  {
    id: 'bahasa',
    label: 'Bahasa',
    spine: '#BE123C',
    pillLight: 'bg-rose-100 text-rose-800 border-rose-200',
    pillDark: 'bg-rose-950/80 text-rose-300 border-rose-800',
  },
  {
    id: 'produktif',
    label: 'Kejuruan / IT',
    spine: '#6D28D9',
    pillLight: 'bg-violet-100 text-violet-800 border-violet-200',
    pillDark: 'bg-violet-950/80 text-violet-300 border-violet-800',
  },
];

const getSubjectMeta = (subjectId) =>
  SUBJECTS.find((s) => s.id === subjectId) || SUBJECTS[0];

const getTodayKey = () => new Date().toISOString().split('T')[0];

const getYesterdayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
};

const FOCUS_PRESETS = {
  focus25: {
    id: 'focus25',
    label: 'Pomodoro 25m',
    minutes: 25,
    isBreak: false,
    isStopwatch: false,
  },
  deep50: {
    id: 'deep50',
    label: 'Deep Work 50m',
    minutes: 50,
    isBreak: false,
    isStopwatch: false,
  },
  sprint15: {
    id: 'sprint15',
    label: 'Sprint 15m',
    minutes: 15,
    isBreak: false,
    isStopwatch: false,
  },
  custom: {
    id: 'custom',
    label: 'Custom',
    minutes: 30,
    isBreak: false,
    isStopwatch: false,
  },
  stopwatch: {
    id: 'stopwatch',
    label: 'Flowtime',
    minutes: 0,
    isBreak: false,
    isStopwatch: true,
  },
  break5: {
    id: 'break5',
    label: 'Istirahat 5m',
    minutes: 5,
    isBreak: true,
    isStopwatch: false,
  },
};

/* ============================================================================
   HELPER PARSING JSON AI & SANITASI TEKS MULTI-SUMBER
============================================================================ */
function safeParseAiJson(raw) {
  if (typeof raw !== 'string') return raw;
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const firstBracket = cleaned.indexOf('[');
    const start =
      firstBrace === -1
        ? firstBracket
        : firstBracket === -1
        ? firstBrace
        : Math.min(firstBrace, firstBracket);
    const lastBrace = cleaned.lastIndexOf('}');
    const lastBracket = cleaned.lastIndexOf(']');
    const end = Math.max(lastBrace, lastBracket);

    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Format respons AI tidak terbaca. Silakan tekan Ulang.');
  }
}

function sanitizeSourceText(rawText) {
  const text = String(rawText || '').trim();
  if (text.length <= MAX_SOURCE_TEXT_CHARS) {
    return { text, truncated: false };
  }
  return {
    text: `${text.slice(0, MAX_SOURCE_TEXT_CHARS)}\n\n[Catatan: Teks gabungan dipotong otomatis hingga ${MAX_SOURCE_TEXT_CHARS.toLocaleString('id-ID')} karakter pertama agar penyimpanan perangkat tetap ringan.]`,
    truncated: true,
  };
}

function getFolderSourcesList(folder) {
  if (Array.isArray(folder.sources) && folder.sources.length > 0) {
    return folder.sources;
  }
  if (folder.sourceText) {
    return [
      {
        id: `${folder.id}_init`,
        name: folder.fileData?.name || folder.title || 'Sumber Utama',
        type: folder.sourceType || 'paste',
        format: getFormatBadgeLabel(folder),
        text: folder.sourceText,
        addedAt: folder.createdAt || '',
      },
    ];
  }
  return [];
}

function rebuildCombinedSourceText(sourcesList) {
  if (!Array.isArray(sourcesList) || sourcesList.length === 0) return '';
  if (sourcesList.length === 1) {
    return sanitizeSourceText(sourcesList[0].text).text;
  }
  const combined = sourcesList
    .map(
      (s, idx) =>
        `=== SUMBER ${idx + 1}: ${s.name} (${s.format || 'TEKS'}) ===\n${(
          s.text || ''
        ).trim()}`
    )
    .join('\n\n');
  return sanitizeSourceText(combined).text;
}

/* ============================================================================
   PEMBACA MULTI-FORMAT DOKUMEN DI BROWSER (PDF, DOCX, XLSX/XLS, PPTX, TXT, MD)
============================================================================ */
const loadedScriptPromises = {};

function loadBrowserLibrary(src, globalNames) {
  const names = Array.isArray(globalNames) ? globalNames : [globalNames];

  if (typeof window !== 'undefined') {
    for (const name of names) {
      if (window[name]) return Promise.resolve(window[name]);
    }
  }

  if (loadedScriptPromises[src]) {
    return loadedScriptPromises[src];
  }

  loadedScriptPromises[src] = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => {
      for (const name of names) {
        if (window[name]) {
          resolve(window[name]);
          return;
        }
      }
      delete loadedScriptPromises[src];
      reject(new Error('Gagal menginisialisasi pembaca dokumen.'));
    };
    script.onerror = () => {
      delete loadedScriptPromises[src];
      reject(
        new Error(
          'Gagal memuat modul pembaca file. Pastikan koneksi internet aktif.'
        )
      );
    };
    document.head.appendChild(script);
  });

  return loadedScriptPromises[src];
}

function formatCleanFolderTitle(filename) {
  if (!filename) return 'New Study';
  const withoutExt = filename.replace(/\.[^/.]+$/, '');
  const cleaned = withoutExt.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned || 'New Study';
}

function getFormatBadgeLabel(folder) {
  if (Array.isArray(folder.sources) && folder.sources.length > 1) {
    return `${folder.sources.length} SUMBER`;
  }
  if (folder.fileFormat) return folder.fileFormat.toUpperCase();
  if (folder.sourceType === 'image') return 'FOTO';
  if (folder.sourceType === 'web') return 'WEB';
  if (folder.sourceType === 'paste') return 'TEKS';
  const ext = folder.fileData?.name?.split('.').pop();
  return ext ? ext.toUpperCase() : 'FILE';
}

function normalizeAudioMimeType(file) {
  const raw = (file.type || '').toLowerCase();
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (raw === 'audio/x-m4a' || ext === 'm4a') return 'audio/mp4';
  if (raw === 'audio/x-wav' || ext === 'wav') return 'audio/wav';
  if (raw.includes('webm')) return 'audio/webm';
  if (ext === 'mp3') return 'audio/mpeg';
  if (ext === 'ogg') return 'audio/ogg';
  if (ext === 'aac') return 'audio/aac';
  if (ext === 'flac') return 'audio/flac';
  return raw || 'audio/mpeg';
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.split(',')[1];
      if (!base64) {
        reject(new Error('Gagal mengonversi file dari perangkat.'));
      } else {
        resolve(base64);
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file dari perangkat.'));
    reader.readAsDataURL(file);
  });
}

function compressImageFileToJpeg(file, maxDim = 1024, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();

    reader.onerror = () =>
      reject(new Error(`Gagal membuka foto "${file.name}".`));
    img.onerror = () =>
      reject(
        new Error(
          `Format foto "${file.name}" tidak didukung. Gunakan JPG atau PNG.`
        )
      );

    reader.onload = () => {
      img.src = reader.result;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = compressedDataUrl.split(',')[1];

        const thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = 240;
        thumbCanvas.height = Math.max(1, Math.round((240 * height) / width));
        thumbCanvas
          .getContext('2d')
          .drawImage(img, 0, 0, thumbCanvas.width, thumbCanvas.height);
        const thumbUrl = thumbCanvas.toDataURL('image/jpeg', 0.65);

        resolve({ base64, thumbUrl });
      };
    };

    reader.readAsDataURL(file);
  });
}

async function extractTextFromWebUrl(rawUrl) {
  let cleanUrl = String(rawUrl || '').trim();
  if (!cleanUrl) throw new Error('Masukkan tautan artikel atau halaman web.');
  if (!/^https?:\/\//i.test(cleanUrl)) {
    cleanUrl = `https://${cleanUrl}`;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(cleanUrl);
  } catch {
    throw new Error('Format tautan URL tidak valid. Contoh: https://id.wikipedia.org/wiki/Fotosintesis');
  }

  // Ambil konten bersih melalui Jina Reader (mendukung CORS langsung di browser)
  const readerEndpoint = `https://r.jina.ai/${parsedUrl.href}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 18000);

  try {
    const res = await fetch(readerEndpoint, {
      signal: controller.signal,
      headers: {
        Accept: 'text/plain',
      },
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(
        'Halaman web tidak dapat diakses otomatis (mungkin terkunci login atau diblokir). Silakan copy-paste teks artikelnya.'
      );
    }

    const mdText = await res.text();
    const cleaned = mdText
      .replace(/!\[.*?\]\(.*?\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (!cleaned || cleaned.length < 60) {
      throw new Error(
        'Konten teks di halaman tersebut terlalu sedikit atau dilindungi. Coba salin teksnya secara manual.'
      );
    }

    const titleMatch = cleaned.match(/^Title:\s*(.+)$/m);
    const pageTitle = titleMatch
      ? titleMatch[1].trim()
      : parsedUrl.hostname.replace(/^www\./, '');

    return {
      title: pageTitle,
      text: cleaned,
      url: parsedUrl.href,
    };
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw new Error('Waktu pengambilan halaman web habis. Periksa koneksi internetmu.');
    }
    throw err;
  }
}

async function extractTextFromDocumentBrowser(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();

  // 0. Dokumen PDF (.pdf)
  if (ext === 'pdf' || file.type === 'application/pdf') {
    const pdfjsLib = await loadBrowserLibrary(
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
      ['pdfjsLib', 'pdfjs-dist/build/pdf']
    );
    if (pdfjsLib.GlobalWorkerOptions) {
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pagesText = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageStr = textContent.items
        .map((item) => item.str || '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (pageStr) {
        pagesText.push(`--- Halaman ${pageNum} ---\n${pageStr}`);
      }
    }

    return {
      text: pagesText.join('\n\n'),
      formatLabel: 'PDF',
    };
  }

  // 1. Word Document (.docx)
  if (ext === 'docx') {
    const mammoth = await loadBrowserLibrary(
      'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js',
      'mammoth'
    );
    const arrayBuffer = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer });
    return {
      text: (res.value || '').trim(),
      formatLabel: 'DOCX',
    };
  }

  // 2. Excel Spreadsheet (.xlsx, .xls, .ods)
  if (ext === 'xlsx' || ext === 'xls' || ext === 'ods') {
    const XLSX = await loadBrowserLibrary(
      'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
      'XLSX'
    );
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    const sections = [];

    workbook.SheetNames.forEach((sheetName) => {
      const sheet = workbook.Sheets[sheetName];
      const csvText = XLSX.utils.sheet_to_csv(sheet, { blankrows: false });
      if (csvText && csvText.trim()) {
        sections.push(`=== Lembar: ${sheetName} ===\n${csvText.trim()}`);
      }
    });

    return {
      text: sections.join('\n\n'),
      formatLabel: ext.toUpperCase(),
    };
  }

  // 3. PowerPoint (.pptx)
  if (ext === 'pptx') {
    const JSZip = await loadBrowserLibrary(
      'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
      'JSZip'
    );
    const arrayBuffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(arrayBuffer);
    const slideFiles = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
      .sort((a, b) => {
        const numA = parseInt(a.match(/\d+/)?.[0] || '0', 10);
        const numB = parseInt(b.match(/\d+/)?.[0] || '0', 10);
        return numA - numB;
      });

    const slidesText = [];
    const parser = new DOMParser();

    for (let i = 0; i < slideFiles.length; i++) {
      const xmlStr = await zip.files[slideFiles[i]].async('string');
      const xmlDoc = parser.parseFromString(xmlStr, 'application/xml');
      const textNodes = Array.from(xmlDoc.getElementsByTagName('a:t'));
      const line = textNodes
        .map((n) => n.textContent || '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (line) {
        slidesText.push(`Slide ${i + 1}:\n${line}`);
      }
    }

    return {
      text: slidesText.join('\n\n'),
      formatLabel: 'PPTX',
    };
  }

  // 4. HTML / XML
  if (ext === 'html' || ext === 'htm' || ext === 'xml') {
    const rawHtml = await file.text();
    const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
    const cleanText = (doc.body?.innerText || doc.body?.textContent || rawHtml)
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    return {
      text: cleanText,
      formatLabel: ext.toUpperCase(),
    };
  }

  // 5. Teks Biasa (TXT, MD, CSV, JSON, RTF, LOG, dll.)
  const plainText = await file.text();
  return {
    text: plainText.trim(),
    formatLabel: ext ? ext.toUpperCase() : 'TXT',
  };
}

/* ============================================================================
   HELPER BAGIKAN LINK & TEKS (WEB SHARE API + FALLBACK CLIPBOARD)
============================================================================ */
async function shareContent({ title, text, url, onSuccess, onError }) {
  try {
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({
        title: title || 'Nation Study',
        text: text || '',
        url: url || window.location.origin,
      });
      if (onSuccess) onSuccess('Berhasil dibagikan.');
      return;
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }

  const combined = [text, url].filter(Boolean).join('\n');
  try {
    await navigator.clipboard.writeText(combined);
    if (onSuccess) onSuccess('Tautan & pesan disalin ke clipboard.');
  } catch {
    if (onError) onError('Tidak dapat menyalin tautan otomatis.');
  }
}

/* ============================================================================
   DEFINISI 8 LENCANA PENCAPAIAN (BADGES)
============================================================================ */
function computeBadges({ folderCount, streakCount, stats }) {
  const focusSessions = stats.focusSessions || 0;
  const focusMinutes = stats.focusMinutes || 0;
  const quizzesCompleted = stats.quizzesCompleted || 0;

  return [
    {
      id: 'first_folder',
      title: 'Langkah Pertama',
      desc: 'Membuat 1 folder materi belajar',
      current: Math.min(folderCount, 1),
      target: 1,
      unit: 'folder',
      unlocked: folderCount >= 1,
      icon: FolderOpen,
    },
    {
      id: 'first_focus',
      title: 'Fokus Pemula',
      desc: 'Menyelesaikan 1 sesi Timer Fokus',
      current: Math.min(focusSessions, 1),
      target: 1,
      unit: 'sesi',
      unlocked: focusSessions >= 1,
      icon: Timer,
    },
    {
      id: 'streak_3',
      title: 'Api Konsisten',
      desc: 'Mencapai streak 3 hari berturut-turut',
      current: Math.min(streakCount, 3),
      target: 3,
      unit: 'hari',
      unlocked: streakCount >= 3,
      icon: Flame,
    },
    {
      id: 'quiz_3',
      title: 'Penakluk Kuis',
      desc: 'Menyelesaikan 3 paket latihan soal',
      current: Math.min(quizzesCompleted, 3),
      target: 3,
      unit: 'kuis',
      unlocked: quizzesCompleted >= 3,
      icon: HelpCircle,
    },
    {
      id: 'folder_5',
      title: 'Kolektor Ilmu',
      desc: 'Menyimpan 5 folder materi sekolah',
      current: Math.min(folderCount, 5),
      target: 5,
      unit: 'folder',
      unlocked: folderCount >= 5,
      icon: BookOpen,
    },
    {
      id: 'focus_60',
      title: 'Ahli Konsentrasi',
      desc: 'Mengumpulkan 60 menit total waktu fokus',
      current: Math.min(focusMinutes, 60),
      target: 60,
      unit: 'menit',
      unlocked: focusMinutes >= 60,
      icon: Zap,
    },
    {
      id: 'streak_7',
      title: 'Disiplin Sepekan',
      desc: 'Menjaga streak belajar selama 7 hari',
      current: Math.min(streakCount, 7),
      target: 7,
      unit: 'hari',
      unlocked: streakCount >= 7,
      icon: Target,
    },
    {
      id: 'folder_10',
      title: 'Pustakawan Muda',
      desc: 'Mengoleksi 10 folder materi belajar',
      current: Math.min(folderCount, 10),
      target: 10,
      unit: 'folder',
      unlocked: folderCount >= 10,
      icon: Award,
    },
  ];
}

/* ============================================================================
   BEL LEMBUT TIMER FOKUS (WEB AUDIO API)
============================================================================ */
function playFocusChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const startTime = ctx.currentTime + idx * 0.18;
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.16, startTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.6);
    });
  } catch {
    // Abaikan jika browser memblokir audio otomatis
  }
}

/* ============================================================================
   HELPER PEMBERSIH TEKS UNTUK AUDIO (TEXT-TO-SPEECH)
============================================================================ */
function cleanTextForSpeech(rawText) {
  return String(rawText || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_`~>-]/g, ' ')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitIntoSpeechChunks(cleanText) {
  if (!cleanText) return [];
  const rawSentences = cleanText.match(/[^.!?]+[.!?]*/g) || [cleanText];
  const chunks = [];

  for (const sentence of rawSentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;

    if (trimmed.length <= 180) {
      chunks.push(trimmed);
    } else {
      const words = trimmed.split(/\s+/);
      let current = '';
      for (const w of words) {
        if ((current + ' ' + w).trim().length > 180) {
          if (current) chunks.push(current.trim());
          current = w;
        } else {
          current = `${current} ${w}`.trim();
        }
      }
      if (current) chunks.push(current.trim());
    }
  }
  return chunks;
}

/* ============================================================================
   HELPER GENERATOR GAMBAR PNG (MIND-MAP & INFOGRAPHIC HD 1080PX)
============================================================================ */
function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapCanvasText(ctx, text, maxWidth) {
  const rawParagraphs = String(text || '').split('\n');
  const lines = [];

  for (const para of rawParagraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let currentLine = words[0];
    for (let i = 1; i < words.length; i++) {
      const testLine = `${currentLine} ${words[i]}`;
      if (ctx.measureText(testLine).width <= maxWidth) {
        currentLine = testLine;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    lines.push(currentLine);
  }
  return lines;
}

function downloadCanvasAsPng(canvas, filename) {
  return new Promise((resolve) => {
    const safeName = filename
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    const finalFilename = `${safeName || 'nation-study'}.png`;

    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (!blob) {
          const url = canvas.toDataURL('image/png');
          const a = document.createElement('a');
          a.href = url;
          a.download = finalFilename;
          a.click();
          resolve();
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = finalFilename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        resolve();
      }, 'image/png');
    } else {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = finalFilename;
      a.click();
      resolve();
    }
  });
}

async function exportMindMapToPng(mindmap, folderTitle, darkMode) {
  const width = 1080;
  const pad = 56;
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');

  mCtx.font = '800 40px "Plus Jakarta Sans", sans-serif';
  const topicLines = wrapCanvasText(
    mCtx,
    mindmap.centralTopic || folderTitle,
    width - pad * 2 - 80
  );
  const heroHeight = 140 + topicLines.length * 52;

  const branchInnerX = pad + 56;
  const branchCardW = width - pad - branchInnerX;
  const branches = Array.isArray(mindmap.branches) ? mindmap.branches : [];

  const branchLayouts = branches.map((b) => {
    mCtx.font = '800 30px "Plus Jakarta Sans", sans-serif';
    const titleLines = wrapCanvasText(mCtx, b.title, branchCardW - 210);
    const headerH = Math.max(44, titleLines.length * 38);

    const items = Array.isArray(b.items) ? b.items : [];
    const itemLayouts = items.map((item) => {
      mCtx.font = '500 25px "Plus Jakarta Sans", sans-serif';
      const lines = wrapCanvasText(mCtx, item, branchCardW - 112);
      const boxH = 28 + lines.length * 35;
      return { lines, boxH };
    });

    const itemsTotalH = itemLayouts.reduce((acc, it) => acc + it.boxH + 14, 0);
    const cardH = 34 + headerH + 22 + itemsTotalH + 18;
    return { titleLines, headerH, itemLayouts, cardH };
  });

  const branchesTotalH = branchLayouts.reduce((acc, bl) => acc + bl.cardH + 28, 0);
  const footerH = 96;
  const totalHeight = pad + heroHeight + 44 + branchesTotalH + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = darkMode ? '#121214' : '#FAF8F5';
  ctx.fillRect(0, 0, width, totalHeight);

  drawRoundedRect(ctx, pad, pad, width - pad * 2, heroHeight, 30);
  ctx.fillStyle = '#0F766E';
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  drawRoundedRect(ctx, width / 2 - 190, pad + 28, 380, 38, 19);
  ctx.fill();

  ctx.fillStyle = '#FEF08A';
  ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NATION STUDY • PETA KONSEP', width / 2, pad + 53);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px "Plus Jakarta Sans", sans-serif';
  let curY = pad + 115;
  for (const line of topicLines) {
    ctx.fillText(line, width / 2, curY);
    curY += 52;
  }

  const lineX = pad + 22;
  const startLineY = pad + heroHeight + 24;
  const endLineY = startLineY + branchesTotalH - 28;
  if (branches.length > 0) {
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lineX, startLineY);
    ctx.lineTo(lineX, endLineY);
    ctx.stroke();
  }

  const palette = ['#0F766E', '#1D4ED8', '#B45309', '#15803D', '#BE123C'];
  let yCursor = startLineY;
  ctx.textAlign = 'left';

  branchLayouts.forEach((bl, idx) => {
    const accent = palette[idx % palette.length];

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(lineX, yCursor + 46, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = darkMode ? '#121214' : '#FAF8F5';
    ctx.lineWidth = 4;
    ctx.stroke();

    drawRoundedRect(ctx, branchInnerX, yCursor, branchCardW, bl.cardH, 26);
    ctx.fillStyle = darkMode ? '#1C1C1F' : '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = darkMode ? '#2E2E32' : '#E7E5E4';
    ctx.lineWidth = 2;
    ctx.stroke();

    drawRoundedRect(ctx, branchInnerX + 28, yCursor + 26, 146, 40, 12);
    ctx.fillStyle = `${accent}22`;
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Cabang ${idx + 1}`, branchInnerX + 46, yCursor + 53);

    ctx.fillStyle = darkMode ? '#F4F4F5' : '#1C1917';
    ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
    let titleY = yCursor + 55;
    for (const tLine of bl.titleLines) {
      ctx.fillText(tLine, branchInnerX + 190, titleY);
      titleY += 38;
    }

    let itemY = yCursor + 34 + bl.headerH + 22;
    for (const it of bl.itemLayouts) {
      drawRoundedRect(ctx, branchInnerX + 28, itemY, branchCardW - 56, it.boxH, 16);
      ctx.fillStyle = darkMode ? '#27272A' : '#F5F5F4';
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.font = '800 26px sans-serif';
      ctx.fillText('•', branchInnerX + 48, itemY + 38);

      ctx.fillStyle = darkMode ? '#E4E4E7' : '#292524';
      ctx.font = '500 25px "Plus Jakarta Sans", sans-serif';
      let textLineY = itemY + 38;
      for (const l of it.lines) {
        ctx.fillText(l, branchInnerX + 76, textLineY);
        textLineY += 35;
      }
      itemY += it.boxH + 14;
    }

    yCursor += bl.cardH + 28;
  });

  ctx.fillStyle = darkMode ? '#71717A' : '#78716C';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Nation Study • @2026 studylancar', width / 2, totalHeight - 36);

  await downloadCanvasAsPng(canvas, `mindmap-${folderTitle}`);
}

async function exportInfographicToPng(infographic, folderTitle, darkMode) {
  const width = 1080;
  const pad = 56;
  const cardW = width - pad * 2;
  const innerPad = 40;
  const innerW = cardW - innerPad * 2;

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');

  mCtx.font = '800 42px "Plus Jakarta Sans", sans-serif';
  const headlineLines = wrapCanvasText(
    mCtx,
    infographic.headline || folderTitle,
    innerW - 20
  );
  mCtx.font = '500 25px "Plus Jakarta Sans", sans-serif';
  const subtitleLines = infographic.subtitle
    ? wrapCanvasText(mCtx, infographic.subtitle, innerW - 20)
    : [];
  const headerH =
    125 +
    headlineLines.length * 54 +
    (subtitleLines.length > 0 ? 14 + subtitleLines.length * 34 : 0) +
    36;

  const highlights = Array.isArray(infographic.highlights)
    ? infographic.highlights
    : [];
  const colGap = 22;
  const colW = (innerW - colGap) / 2;
  const hlMeasured = highlights.map((hl) => {
    mCtx.font = '800 20px "Plus Jakarta Sans", sans-serif';
    const labelLines = wrapCanvasText(
      mCtx,
      String(hl.label || '').toUpperCase(),
      colW - 44
    );
    mCtx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    const valLines = wrapCanvasText(mCtx, hl.value || '', colW - 44);
    const h = 28 + labelLines.length * 28 + 10 + valLines.length * 33 + 24;
    return { labelLines, valLines, h };
  });

  const hlRows = [];
  for (let i = 0; i < hlMeasured.length; i += 2) {
    const left = hlMeasured[i];
    const right = hlMeasured[i + 1] || null;
    const rowH = Math.max(left.h, right ? right.h : 0);
    hlRows.push({ left, right, rowH });
  }
  const hlTotalH =
    hlRows.length > 0
      ? hlRows.reduce((acc, r) => acc + r.rowH + colGap, 0) + 14
      : 0;

  const steps = Array.isArray(infographic.steps) ? infographic.steps : [];
  const stepTextW = innerW - 76 - 44;
  const stepMeasured = steps.map((st) => {
    mCtx.font = '800 27px "Plus Jakarta Sans", sans-serif';
    const titleLines = wrapCanvasText(mCtx, st.title || '', stepTextW);
    mCtx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    const detailLines = wrapCanvasText(mCtx, st.detail || '', stepTextW);
    const boxH = 24 + titleLines.length * 36 + 8 + detailLines.length * 33 + 22;
    return { titleLines, detailLines, boxH };
  });
  const stepsTotalH =
    stepMeasured.length > 0
      ? 48 + stepMeasured.reduce((acc, s) => acc + s.boxH + 18, 0) + 12
      : 0;

  let takeawayLines = [];
  let takeawayH = 0;
  if (infographic.takeaway) {
    mCtx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    takeawayLines = wrapCanvasText(mCtx, infographic.takeaway, innerW - 56);
    takeawayH = 68 + takeawayLines.length * 36 + 24;
  }

  const bodyH = innerPad + hlTotalH + stepsTotalH + takeawayH + innerPad;
  const posterH = headerH + bodyH;
  const footerH = 92;
  const totalHeight = pad + posterH + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = darkMode ? '#121214' : '#FAF8F5';
  ctx.fillRect(0, 0, width, totalHeight);

  drawRoundedRect(ctx, pad, pad, cardW, posterH, 34);
  ctx.fillStyle = darkMode ? '#1C1C1F' : '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = darkMode ? '#2E2E32' : '#E7E5E4';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.save();
  drawRoundedRect(ctx, pad, pad, cardW, posterH, 34);
  ctx.clip();

  ctx.fillStyle = '#0F766E';
  ctx.fillRect(pad, pad, cardW, headerH);

  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  drawRoundedRect(ctx, width / 2 - 205, pad + 32, 410, 40, 20);
  ctx.fill();

  ctx.fillStyle = '#FEF08A';
  ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NATION STUDY • INFOGRAPHIC', width / 2, pad + 58);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 42px "Plus Jakarta Sans", sans-serif';
  let yPos = pad + 122;
  for (const l of headlineLines) {
    ctx.fillText(l, width / 2, yPos);
    yPos += 54;
  }

  if (subtitleLines.length > 0) {
    yPos += 8;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '500 25px "Plus Jakarta Sans", sans-serif';
    for (const s of subtitleLines) {
      ctx.fillText(s, width / 2, yPos);
      yPos += 34;
    }
  }
  ctx.restore();

  let cursorY = pad + headerH + innerPad;
  const leftX = pad + innerPad;
  ctx.textAlign = 'left';

  for (const row of hlRows) {
    const cards = [
      { data: row.left, x: leftX },
      row.right ? { data: row.right, x: leftX + colW + colGap } : null,
    ].filter(Boolean);

    for (const c of cards) {
      drawRoundedRect(ctx, c.x, cursorY, colW, row.rowH, 22);
      ctx.fillStyle = darkMode ? '#27272A' : '#F5F5F4';
      ctx.fill();
      ctx.strokeStyle = darkMode ? '#3F3F46' : '#E7E5E4';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#0F766E';
      ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
      let ly = cursorY + 34;
      for (const ll of c.data.labelLines) {
        ctx.fillText(ll, c.x + 22, ly);
        ly += 28;
      }

      ly += 8;
      ctx.fillStyle = darkMode ? '#F4F4F5' : '#1C1917';
      ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
      for (const vl of c.data.valLines) {
        ctx.fillText(vl, c.x + 22, ly);
        ly += 33;
      }
    }
    cursorY += row.rowH + colGap;
  }

  if (hlRows.length > 0) cursorY += 14;

  if (stepMeasured.length > 0) {
    ctx.fillStyle = '#0F766E';
    ctx.font = '800 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('POIN UTAMA & ALUR MATERI', leftX, cursorY + 22);
    cursorY += 48;

    stepMeasured.forEach((st, idx) => {
      drawRoundedRect(ctx, leftX, cursorY + 4, 54, 54, 16);
      ctx.fillStyle = '#1C1917';
      ctx.fill();

      ctx.fillStyle = '#FEF08A';
      ctx.font = '800 26px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(idx + 1), leftX + 27, cursorY + 40);
      ctx.textAlign = 'left';

      const boxX = leftX + 74;
      const boxW = innerW - 74;
      drawRoundedRect(ctx, boxX, cursorY, boxW, st.boxH, 20);
      ctx.fillStyle = darkMode ? '#27272A' : '#FAF8F5';
      ctx.fill();

      let sy = cursorY + 36;
      ctx.fillStyle = darkMode ? '#F4F4F5' : '#1C1917';
      ctx.font = '800 27px "Plus Jakarta Sans", sans-serif';
      for (const tl of st.titleLines) {
        ctx.fillText(tl, boxX + 24, sy);
        sy += 36;
      }

      sy += 6;
      ctx.fillStyle = darkMode ? '#D4D4D8' : '#44403C';
      ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
      for (const dl of st.detailLines) {
        ctx.fillText(dl, boxX + 24, sy);
        sy += 33;
      }

      cursorY += st.boxH + 18;
    });

    cursorY += 12;
  }

  if (takeawayLines.length > 0) {
    drawRoundedRect(ctx, leftX, cursorY, innerW, takeawayH, 24);
    ctx.fillStyle = darkMode ? 'rgba(254, 240, 138, 0.12)' : '#FEF9C3';
    ctx.fill();
    ctx.strokeStyle = darkMode ? 'rgba(254, 240, 138, 0.35)' : '#FDE047';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = darkMode ? '#FEF08A' : '#854D0E';
    ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('INTISARI WAJIB HAFAL', leftX + 28, cursorY + 38);

    ctx.fillStyle = darkMode ? '#F4F4F5' : '#1C1917';
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    let ty = cursorY + 76;
    for (const tl of takeawayLines) {
      ctx.fillText(tl, leftX + 28, ty);
      ty += 36;
    }
  }

  ctx.fillStyle = darkMode ? '#71717A' : '#78716C';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'Dibuat dengan Nation Study • @2026 studylancar',
    width / 2,
    totalHeight - 34
  );

  await downloadCanvasAsPng(canvas, `infographic-${folderTitle}`);
}

/* ============================================================================
   ILUSTRASI SVG STATIONERY UNTUK EMPTY STATE
============================================================================ */
function EmptyNotebookIllustration() {
  return (
    <svg
      viewBox="0 0 180 120"
      className="w-36 h-24 mx-auto mb-3"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <ellipse cx="90" cy="108" rx="64" ry="7" fill="rgba(15, 118, 110, 0.12)" />
      <rect x="42" y="22" width="76" height="80" rx="10" fill="#0F766E" />
      <rect x="48" y="26" width="66" height="72" rx="7" fill="#FAF8F5" />
      <line x1="60" y1="44" x2="102" y2="44" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
      <line x1="60" y1="56" x2="96" y2="56" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
      <line x1="60" y1="68" x2="100" y2="68" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
      <rect x="59" y="77" width="34" height="8" rx="3" fill="#FEF08A" />
      <circle cx="44" cy="36" r="3" fill="#1C1917" />
      <circle cx="44" cy="52" r="3" fill="#1C1917" />
      <circle cx="44" cy="68" r="3" fill="#1C1917" />
      <circle cx="44" cy="84" r="3" fill="#1C1917" />
      <g transform="translate(124, 34) rotate(18)">
        <rect x="0" y="0" width="12" height="58" rx="4" fill="#F59E0B" />
        <rect x="0" y="0" width="12" height="11" rx="3" fill="#1C1917" />
        <polygon points="0,58 12,58 6,69" fill="#FDE68A" />
        <polygon points="4,65 8,65 6,69" fill="#1C1917" />
      </g>
    </svg>
  );
}

/* ============================================================================
   KOMPONEN UTAMA APLIKASI (NATION STUDY V.2.1)
============================================================================ */
export default function App() {
  const [activeTab, setActiveTab] = useState('beranda');
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.THEME) === 'dark';
  });

  useEffect(() => {
    const fontHref =
      'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@600;700;800&family=Patrick+Hand&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
    let fontLink = document.getElementById('nation-study-fonts');
    if (!fontLink) {
      fontLink = document.createElement('link');
      fontLink.id = 'nation-study-fonts';
      fontLink.rel = 'stylesheet';
      fontLink.href = fontHref;
      document.head.appendChild(fontLink);
    }

    let styleEl = document.getElementById('nation-study-stationery-css');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'nation-study-stationery-css';
      styleEl.textContent = `
        body {
          font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
        }
        .font-mono-num {
          font-family: 'JetBrains Mono', monospace;
          font-variant-numeric: tabular-nums;
        }
        .font-note {
          font-family: 'Patrick Hand', cursive;
        }
        .perspective-1000 {
          perspective: 1000px;
        }
        .preserve-3d {
          transform-style: preserve-3d;
          transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .backface-hidden {
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        .rotate-y-180 {
          transform: rotateY(180deg);
        }
        .notebook-ruled-light {
          background-color: #FFFDF9;
          background-image: repeating-linear-gradient(
            to bottom,
            transparent 0px,
            transparent 27px,
            rgba(15, 118, 110, 0.13) 28px
          );
          line-height: 28px;
        }
        .notebook-ruled-dark {
          background-color: #18181B;
          background-image: repeating-linear-gradient(
            to bottom,
            transparent 0px,
            transparent 27px,
            rgba(255, 255, 255, 0.08) 28px
          );
          line-height: 28px;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        @keyframes marquee-scroll {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          display: inline-flex;
          white-space: nowrap;
          animation: marquee-scroll 28s linear infinite;
        }
        @keyframes typing-bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.45; }
          40% { transform: translateY(-4px); opacity: 1; }
        }
        .typing-dot {
          animation: typing-bounce 1.2s infinite ease-in-out both;
        }
        .typing-dot:nth-child(1) { animation-delay: -0.32s; }
        .typing-dot:nth-child(2) { animation-delay: -0.16s; }
      `;
      document.head.appendChild(styleEl);
    }

    const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0F766E"/><rect x="14" y="14" width="36" height="36" rx="8" fill="#FAF8F5"/><rect x="20" y="23" width="24" height="4" rx="2" fill="#0F766E"/><rect x="20" y="31" width="18" height="4" rx="2" fill="#1C1917"/><rect x="20" y="39" width="22" height="5" rx="2" fill="#FACC15"/></svg>`;
    const faviconDataUrl = `data:image/svg+xml,${encodeURIComponent(svgIcon)}`;

    let faviconEl = document.querySelector("link[rel*='icon']");
    if (!faviconEl) {
      faviconEl = document.createElement('link');
      faviconEl.rel = 'icon';
      document.head.appendChild(faviconEl);
    }
    faviconEl.href = faviconDataUrl;

    document.title = 'Nation Study V.2.1 — Ruang Belajar Pelajar Indonesia';

    const manifestObj = {
      name: 'Nation Study',
      short_name: 'Nation Study',
      description:
        'Ruang belajar terpadu untuk merangkum PDF, Word, Excel, rekaman suara, link web, multi-foto catatan, flashcard 3D, kuis, dan mind-map.',
      start_url: '/',
      display: 'standalone',
      background_color: '#FAF8F5',
      theme_color: '#0F766E',
      icons: [
        {
          src: faviconDataUrl,
          sizes: '192x192',
          type: 'image/svg+xml',
        },
      ],
    };
    const manifestBlob = new Blob([JSON.stringify(manifestObj)], {
      type: 'application/manifest+json',
    });
    const manifestUrl = URL.createObjectURL(manifestBlob);
    let manifestEl = document.getElementById('nation-study-manifest');
    if (!manifestEl) {
      manifestEl = document.createElement('link');
      manifestEl.id = 'nation-study-manifest';
      manifestEl.rel = 'manifest';
      document.head.appendChild(manifestEl);
    }
    manifestEl.href = manifestUrl;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }

    return () => {
      URL.revokeObjectURL(manifestUrl);
    };
  }, []);

  const [profile, setProfile] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROFILE));
      return (
        saved || {
          name: 'Pelajar Hebat',
          bio: 'Membangun kebiasaan belajar terarah bersama Nation Study.',
          avatar: '',
        }
      );
    } catch {
      return {
        name: 'Pelajar Hebat',
        bio: 'Membangun kebiasaan belajar terarah bersama Nation Study.',
        avatar: '',
      };
    }
  });

  const [streakData, setStreakData] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.STREAK));
      return (
        saved || {
          count: 1,
          lastActiveDate: getTodayKey(),
          totalActivities: 0,
        }
      );
    } catch {
      return { count: 1, lastActiveDate: getTodayKey(), totalActivities: 0 };
    }
  });

  const [stats, setStats] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.STATS));
      return (
        saved || {
          focusSessions: 0,
          focusMinutes: 0,
          quizzesCompleted: 0,
          todayFocusMinutes: 0,
          todayDate: getTodayKey(),
        }
      );
    } catch {
      return {
        focusSessions: 0,
        focusMinutes: 0,
        quizzesCompleted: 0,
        todayFocusMinutes: 0,
        todayDate: getTodayKey(),
      };
    }
  });

  const [quotaData, setQuotaData] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.QUOTA));
      const today = getTodayKey();
      if (saved) {
        if (saved.date !== today) {
          return {
            planId: saved.planId || 'standard',
            date: today,
            imageScansUsed: 0,
            aiGenerationsUsed: 0,
          };
        }
        return saved;
      }
    } catch {
      // ignore
    }
    return {
      planId: 'standard',
      date: getTodayKey(),
      imageScansUsed: 0,
      aiGenerationsUsed: 0,
    };
  });

  const [folders, setFolders] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.FOLDERS));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  /* ================= STATE TIMER FOKUS LANJUTAN (FASE 2.1) ================= */
  const [timerPresetId, setTimerPresetId] = useState('focus25');
  const [customFocusMinutes, setCustomFocusMinutes] = useState(30);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(25 * 60);
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [sessionGoal, setSessionGoal] = useState('');

  const [appToast, setAppToast] = useState(null);
  const prevUnlockedIdsRef = useRef(null);
  const [folderToDelete, setFolderToDelete] = useState(null);

  const [activeFolderId, setActiveFolderId] = useState(null);
  // targetAppendFolderId = null -> buat folder baru; jika terisi -> tambahkan sumber ke folder tersebut
  const [showAddModal, setShowAddModal] = useState(false);
  const [targetAppendFolderId, setTargetAppendFolderId] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.THEME, darkMode ? 'dark' : 'light');
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', darkMode);
    }
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(streakData));
  }, [streakData]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.QUOTA, JSON.stringify(quotaData));
  }, [quotaData]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FOLDERS, JSON.stringify(folders));
    } catch {
      showToast(
        'Memori Browser Penuh',
        'Hapus folder lama yang sudah tidak terpakai.',
        'error'
      );
    }
  }, [folders]);

  const showToast = (title, subtitle = '', variant = 'success') => {
    setAppToast({ title, subtitle, variant });
  };

  useEffect(() => {
    if (!appToast) return;
    const t = setTimeout(() => setAppToast(null), 5000);
    return () => clearTimeout(t);
  }, [appToast]);

  const getSyncedQuota = () => {
    const today = getTodayKey();
    if (quotaData.date !== today) {
      const resetObj = {
        planId: quotaData.planId || 'standard',
        date: today,
        imageScansUsed: 0,
        aiGenerationsUsed: 0,
      };
      setQuotaData(resetObj);
      return resetObj;
    }
    return quotaData;
  };

  const activeQuotaPlan =
    QUOTA_PLANS[quotaData.planId] || QUOTA_PLANS.standard;

  const canUseQuota = (type) => {
    const q = getSyncedQuota();
    const plan = QUOTA_PLANS[q.planId] || QUOTA_PLANS.standard;
    if (type === 'image') {
      return (q.imageScansUsed || 0) < plan.maxImageScans;
    }
    return (q.aiGenerationsUsed || 0) < plan.maxAiGenerations;
  };

  const consumeQuota = (type, amount = 1) => {
    const today = getTodayKey();
    setQuotaData((prev) => {
      const base =
        prev.date === today
          ? prev
          : {
              planId: prev.planId || 'standard',
              date: today,
              imageScansUsed: 0,
              aiGenerationsUsed: 0,
            };
      if (type === 'image') {
        return {
          ...base,
          imageScansUsed: (base.imageScansUsed || 0) + amount,
        };
      }
      return {
        ...base,
        aiGenerationsUsed: (base.aiGenerationsUsed || 0) + amount,
      };
    });
  };

  const handleShareAppLink = () => {
    const appUrl =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://nation-study.pages.dev';

    shareContent({
      title: 'Nation Study V.2.1 — Ruang Belajar Pelajar Indonesia',
      text: 'Coba Nation Study V.2.1! Gabungkan PDF, Word, Excel, multi-foto catatan, rekaman suara langsung, & link artikel jadi rangkuman bersuara, flashcard 3D, kuis, dan mind-map:',
      url: appUrl,
      onSuccess: (msg) => showToast('Bagikan Nation Study', msg, 'success'),
      onError: (msg) => showToast('Gagal Membagikan', msg, 'error'),
    });
  };

  const recordStudyActivity = () => {
    const today = getTodayKey();
    const yesterday = getYesterdayKey();

    setStreakData((prev) => {
      let nextCount = prev.count;
      if (prev.lastActiveDate === today) {
        nextCount = prev.count;
      } else if (prev.lastActiveDate === yesterday) {
        nextCount = prev.count + 1;
      } else {
        nextCount = 1;
      }
      return {
        count: nextCount,
        lastActiveDate: today,
        totalActivities: (prev.totalActivities || 0) + 1,
      };
    });
  };

  const badges = computeBadges({
    folderCount: folders.length,
    streakCount: streakData.count,
    stats,
  });

  useEffect(() => {
    const unlockedNow = badges.filter((b) => b.unlocked).map((b) => b.id);
    if (prevUnlockedIdsRef.current === null) {
      prevUnlockedIdsRef.current = unlockedNow;
      return;
    }

    const newlyUnlockedId = unlockedNow.find(
      (id) => !prevUnlockedIdsRef.current.includes(id)
    );
    prevUnlockedIdsRef.current = unlockedNow;

    if (newlyUnlockedId) {
      const badgeObj = badges.find((b) => b.id === newlyUnlockedId);
      if (badgeObj) {
        showToast(
          `Lencana Terbuka: ${badgeObj.title}`,
          badgeObj.desc,
          'success'
        );
      }
    }
  }, [folders.length, streakData.count, stats]);

  /* ================= EFFECT TIMER (COUNTDOWN & STOPWATCH FLOWTIME) ================= */
  useEffect(() => {
    if (!timerRunning) return;

    const preset = FOCUS_PRESETS[timerPresetId] || FOCUS_PRESETS.focus25;

    if (preset.isStopwatch) {
      const swInterval = setInterval(() => {
        setStopwatchSeconds((prev) => prev + 1);
      }, 1000);
      return () => clearInterval(swInterval);
    }

    const targetMins =
      timerPresetId === 'custom' ? customFocusMinutes : preset.minutes;

    const interval = setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimerRunning(false);
          playFocusChime();

          if (!preset.isBreak) {
            const today = getTodayKey();
            setStats((s) => {
              const prevToday =
                s.todayDate === today ? s.todayFocusMinutes || 0 : 0;
              return {
                ...s,
                focusSessions: (s.focusSessions || 0) + 1,
                focusMinutes: (s.focusMinutes || 0) + targetMins,
                todayFocusMinutes: prevToday + targetMins,
                todayDate: today,
              };
            });
            recordStudyActivity();
            showToast(
              `Sesi ${
                timerPresetId === 'custom'
                  ? `Custom ${targetMins}m`
                  : preset.label
              } Selesai`,
              sessionGoal
                ? `Target tercapai: "${sessionGoal}" (+${targetMins}m)`
                : `+${targetMins} menit fokus berhasil dicatat.`,
              'success'
            );
          } else {
            showToast(
              'Waktu Istirahat Selesai',
              'Siap melanjutkan sesi belajar berikutnya.',
              'info'
            );
          }

          return targetMins * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timerRunning, timerPresetId, customFocusMinutes, sessionGoal]);

  const selectTimerPreset = (presetId) => {
    const preset = FOCUS_PRESETS[presetId];
    if (!preset) return;
    setTimerRunning(false);
    setTimerPresetId(presetId);
    if (preset.isStopwatch) {
      setStopwatchSeconds(0);
    } else if (presetId === 'custom') {
      setTimerSecondsLeft(customFocusMinutes * 60);
    } else {
      setTimerSecondsLeft(preset.minutes * 60);
    }
  };

  const handleChangeCustomMinutes = (newMins) => {
    const clamped = Math.max(5, Math.min(180, Number(newMins) || 30));
    setCustomFocusMinutes(clamped);
    if (timerPresetId === 'custom' && !timerRunning) {
      setTimerSecondsLeft(clamped * 60);
    }
  };

  const resetTimer = () => {
    const preset = FOCUS_PRESETS[timerPresetId] || FOCUS_PRESETS.focus25;
    setTimerRunning(false);
    if (preset.isStopwatch) {
      setStopwatchSeconds(0);
    } else if (timerPresetId === 'custom') {
      setTimerSecondsLeft(customFocusMinutes * 60);
    } else {
      setTimerSecondsLeft(preset.minutes * 60);
    }
  };

  const finishStopwatchSession = () => {
    setTimerRunning(false);
    const earnedMinutes = Math.floor(stopwatchSeconds / 60);
    if (earnedMinutes < 1) {
      setStopwatchSeconds(0);
      showToast(
        'Sesi Terlalu Singkat',
        'Minimal 1 menit fokus untuk dicatat ke statistik.',
        'info'
      );
      return;
    }

    playFocusChime();
    const today = getTodayKey();
    setStats((s) => {
      const prevToday = s.todayDate === today ? s.todayFocusMinutes || 0 : 0;
      return {
        ...s,
        focusSessions: (s.focusSessions || 0) + 1,
        focusMinutes: (s.focusMinutes || 0) + earnedMinutes,
        todayFocusMinutes: prevToday + earnedMinutes,
        todayDate: today,
      };
    });
    recordStudyActivity();
    setStopwatchSeconds(0);
    showToast(
      'Sesi Flowtime Selesai',
      `+${earnedMinutes} menit fokus berhasil dicatat.`,
      'success'
    );
  };

  const recordQuizCompleted = () => {
    setStats((prev) => ({
      ...prev,
      quizzesCompleted: (prev.quizzesCompleted || 0) + 1,
    }));
  };

  /* ================= BUAT FOLDER BARU ATAU TAMBAH SUMBER KE FOLDER ================= */
  const handleSaveMaterialEntry = ({
    title,
    subject = 'umum',
    sourceType,
    fileFormat = '',
    sourceText = '',
    fileData = null,
    imagePreview = '',
  }) => {
    const cleanChunk = String(sourceText || '').trim();
    const dateNow = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    const newSourceItem = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: fileData?.name || title.trim() || 'Catatan Materi',
      type: sourceType,
      format: fileFormat || sourceType.toUpperCase(),
      text: cleanChunk,
      addedAt: dateNow,
    };

    // Jika sedang menambahkan sumber ke folder yang sudah ada (Multi-Sumber V.2.1)
    if (targetAppendFolderId) {
      setFolders((prev) =>
        prev.map((f) => {
          if (f.id !== targetAppendFolderId) return f;
          const existingSources = getFolderSourcesList(f);
          const updatedSources = [...existingSources, newSourceItem];
          const mergedText = rebuildCombinedSourceText(updatedSources);

          return {
            ...f,
            sources: updatedSources,
            sourceText: mergedText,
            imagePreview: f.imagePreview || imagePreview,
            messages: [
              ...(f.messages || []),
              {
                role: 'ai',
                text: `Sumber baru "${newSourceItem.name}" (${newSourceItem.format}) berhasil digabungkan ke folder ini! Total sekarang ada ${updatedSources.length} sumber materi.`,
              },
            ],
          };
        })
      );

      setShowAddModal(false);
      setTargetAppendFolderId(null);
      recordStudyActivity();
      showToast(
        'Sumber Digabungkan',
        `"${newSourceItem.name}" ditambahkan ke dalam folder.`,
        'success'
      );
      return;
    }

    // Buat Folder Baru
    const finalTitle = title.trim() || 'New Study';
    const { text: safeText } = sanitizeSourceText(cleanChunk);

    const newFolder = {
      id: Date.now().toString(),
      title: finalTitle,
      subject,
      createdAt: dateNow,
      sourceType,
      fileFormat,
      sources: [newSourceItem],
      sourceText: safeText,
      fileData,
      imagePreview,
      summary: '',
      flashcards: [],
      quiz: [],
      quizScored: false,
      mindmap: null,
      slides: [],
      infographic: null,
      messages: [
        {
          role: 'ai',
          text: `Materi "${finalTitle}" siap dipelajari. Kamu juga bisa menambah sumber lain (PDF, foto catatan, rekaman suara, atau link artikel) ke dalam folder ini kapan saja.`,
        },
      ],
    };

    setFolders((prev) => [newFolder, ...prev]);
    setActiveFolderId(newFolder.id);
    setActiveTab('belajar');
    setShowAddModal(false);
    recordStudyActivity();
    showToast('Folder Berhasil Dibuat', `"${finalTitle}" siap dipelajari.`, 'success');
  };

  const updateFolder = (folderId, updater) => {
    setFolders((prev) =>
      prev.map((f) => (f.id === folderId ? { ...f, ...updater(f) } : f))
    );
  };

  const confirmDeleteFolder = () => {
    if (!folderToDelete) return;
    const target = folderToDelete;
    setFolders((prev) => prev.filter((f) => f.id !== target.id));
    if (activeFolderId === target.id) setActiveFolderId(null);
    setFolderToDelete(null);
    showToast('Folder Dihapus', `"${target.title}" telah dihapus.`, 'info');
  };

  const exportBackup = () => {
    const blob = new Blob(
      [JSON.stringify({ profile, streakData, stats, folders }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nation-study-v2-backup-${getTodayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      'Cadangan Tersimpan',
      'File backup .json berhasil diunduh ke perangkat.',
      'success'
    );
  };

  const importBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (parsed.profile) setProfile(parsed.profile);
        if (parsed.streakData) setStreakData(parsed.streakData);
        if (parsed.stats) setStats(parsed.stats);
        if (Array.isArray(parsed.folders)) setFolders(parsed.folders);
        setShowSettings(false);
        showToast(
          'Data Dipulihkan',
          'Folder materi, statistik, dan lencana berhasil dimuat.',
          'success'
        );
      } catch {
        showToast(
          'File Tidak Valid',
          'Pastikan memilih file cadangan Nation Study (.json).',
          'error'
        );
      }
    };
    reader.readAsText(file);
  };

  const activeFolder = folders.find((f) => f.id === activeFolderId);
  const currentPreset = FOCUS_PRESETS[timerPresetId] || FOCUS_PRESETS.focus25;
  const activeTargetMinutes =
    timerPresetId === 'custom' ? customFocusMinutes : currentPreset.minutes;
  const totalPresetSeconds = activeTargetMinutes * 60;

  const isTimerModified = currentPreset.isStopwatch
    ? timerRunning || stopwatchSeconds > 0
    : timerRunning || timerSecondsLeft !== totalPresetSeconds;

  const formatClock = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const paperPatternStyle = {
    backgroundImage: darkMode
      ? 'radial-gradient(rgba(244, 244, 245, 0.06) 1px, transparent 1px)'
      : 'radial-gradient(rgba(28, 25, 23, 0.08) 1px, transparent 1px)',
    backgroundSize: '20px 20px',
  };

  const currentQuota = getSyncedQuota();

  return (
    <div
      style={paperPatternStyle}
      className={`min-h-screen flex flex-col transition-colors duration-300 ${
        darkMode
          ? 'bg-[#121214] text-zinc-100'
          : 'bg-[#FAF8F5] text-stone-900'
      }`}
    >
      {/* ================= HEADER TETAP (ATAS) ================= */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          darkMode
            ? 'bg-[#18181B]/95 border-zinc-800'
            : 'bg-[#FAF8F5]/95 border-stone-200'
        }`}
      >
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <button
            onClick={() => {
              setActiveFolderId(null);
              setActiveTab('profil');
            }}
            className="flex items-center gap-2 min-w-0 max-w-[28%] text-left group"
            title="Buka Profil"
          >
            {profile.avatar ? (
              <img
                src={profile.avatar}
                alt="Avatar"
                className="w-7 h-7 rounded-full object-cover ring-2 ring-[#0F766E]/60 shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-[#0F766E] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                {profile.name.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="text-xs font-bold truncate group-hover:text-[#0F766E] transition">
              {profile.name}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveFolderId(null);
              setActiveTab('beranda');
            }}
            className="flex items-center gap-1.5 font-extrabold text-lg tracking-tight"
          >
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0F766E] inline-block rotate-12" />
            <span>Nation Study</span>
            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-[#FEF08A] text-stone-900 font-mono-num">
              V.2.1
            </span>
          </button>

          <div className="flex items-center justify-end gap-1 min-w-[28%]">
            <button
              onClick={() => setShowHelpModal(true)}
              aria-label="Pusat Bantuan & Laporan Bug"
              title="Pusat Bantuan & Laporan Bug"
              className={`p-2 rounded-xl border transition ${
                darkMode
                  ? 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:bg-zinc-800'
                  : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <button
              onClick={() => setDarkMode(!darkMode)}
              aria-label="Ganti Tema"
              title="Ganti Tema"
              className={`p-2 rounded-xl border transition ${
                darkMode
                  ? 'bg-zinc-900 border-zinc-800 text-amber-400 hover:bg-zinc-800'
                  : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setShowSettings(true)}
              aria-label="Pengaturan & Kuota"
              title="Pengaturan & Kuota"
              className={`p-2 rounded-xl border transition ${
                darkMode
                  ? 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:bg-zinc-800'
                  : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Pita Informasi Editorial V.2.1 */}
        <div
          className={`text-[11px] font-semibold tracking-wide py-1.5 overflow-hidden border-t ${
            darkMode
              ? 'bg-[#09090B] text-zinc-300 border-zinc-800/80'
              : 'bg-stone-900 text-stone-100 border-stone-800'
          }`}
        >
          <div className="animate-marquee">
            <span className="mx-6 inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15]" />
              NATION STUDY V.2.1 — Gabungkan PDF, Multi-Foto Catatan, Rekam Suara Mic, &amp; Link Artikel ke dalam 1 Folder Materi!
            </span>
            <span className="mx-6 inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
              CONTEXT-AWARE AI — Chat AI kini mengenali rangkuman, flashcard, serta soal kuis yang masih keliru.
            </span>
            <span className="mx-6 inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15]" />
              NATION STUDY V.2.1 — Gabungkan PDF, Multi-Foto Catatan, Rekam Suara Mic, &amp; Link Artikel ke dalam 1 Folder Materi!
            </span>
            <span className="mx-6 inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
              CONTEXT-AWARE AI — Chat AI kini mengenali rangkuman, flashcard, serta soal kuis yang masih keliru.
            </span>
          </div>
        </div>
      </header>

      {/* ================= NOTIFIKASI TOAST GLOBAL ================= */}
      {appToast && (
        <div className="fixed top-24 inset-x-0 z-[70] px-4 pointer-events-none">
          <div
            className={`max-w-md mx-auto pointer-events-auto rounded-2xl p-3.5 shadow-xl border flex items-center gap-3 transition-all ${
              darkMode
                ? 'bg-[#1C1C1F] border-zinc-700 text-zinc-100'
                : 'bg-white border-stone-300 text-stone-900'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                appToast.variant === 'error'
                  ? 'bg-rose-600 text-white'
                  : appToast.variant === 'info'
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-[#0F766E] text-white'
              }`}
            >
              {appToast.variant === 'error' ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-extrabold truncate">
                {appToast.title}
              </p>
              {appToast.subtitle && (
                <p className="text-[11px] opacity-80 leading-snug line-clamp-3">
                  {appToast.subtitle}
                </p>
              )}
            </div>
            <button
              onClick={() => setAppToast(null)}
              className="p-1 rounded-lg opacity-60 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================= ISI HALAMAN UTAMA ================= */}
      <main
        className={`flex-1 max-w-xl w-full mx-auto px-4 pt-5 ${
          isTimerModified && activeTab !== 'beranda' ? 'pb-40' : 'pb-28'
        }`}
      >
        {activeTab === 'beranda' && (
          <BerandaView
            darkMode={darkMode}
            profile={profile}
            streakData={streakData}
            stats={stats}
            folders={folders}
            badges={badges}
            quotaData={currentQuota}
            quotaPlan={activeQuotaPlan}
            timerPresetId={timerPresetId}
            customFocusMinutes={customFocusMinutes}
            onChangeCustomMinutes={handleChangeCustomMinutes}
            timerSecondsLeft={timerSecondsLeft}
            stopwatchSeconds={stopwatchSeconds}
            timerRunning={timerRunning}
            sessionGoal={sessionGoal}
            onChangeSessionGoal={setSessionGoal}
            onSelectPreset={selectTimerPreset}
            onToggleTimer={() => setTimerRunning((r) => !r)}
            onResetTimer={resetTimer}
            onFinishStopwatch={finishStopwatchSession}
            onStartStudy={() => setActiveTab('belajar')}
            onOpenBadges={() => setActiveTab('profil')}
            onOpenQuotaSettings={() => setShowSettings(true)}
            onShareApp={handleShareAppLink}
          />
        )}

        {activeTab === 'belajar' && !activeFolder && (
          <BelajarListView
            darkMode={darkMode}
            folders={folders}
            onOpenFolder={(id) => setActiveFolderId(id)}
            onUpdateFolderMeta={(id, newName, newSubject) =>
              updateFolder(id, () => ({
                title: newName.trim() || 'New Study',
                subject: newSubject || 'umum',
              }))
            }
            onRequestDeleteFolder={(folderObj) => setFolderToDelete(folderObj)}
            onOpenAddModal={() => {
              setTargetAppendFolderId(null);
              setShowAddModal(true);
            }}
          />
        )}

        {activeTab === 'belajar' && activeFolder && (
          <FolderWorkspaceView
            darkMode={darkMode}
            folder={activeFolder}
            onBack={() => setActiveFolderId(null)}
            onUpdateFolder={(updater) => updateFolder(activeFolder.id, updater)}
            onOpenAddSourceToFolder={() => {
              setTargetAppendFolderId(activeFolder.id);
              setShowAddModal(true);
            }}
            onRecordActivity={recordStudyActivity}
            onQuizCompleted={recordQuizCompleted}
            canUseAiQuota={() => canUseQuota('ai')}
            onConsumeAiQuota={() => consumeQuota('ai')}
            maxAiQuota={activeQuotaPlan.maxAiGenerations}
            onShowToast={showToast}
          />
        )}

        {activeTab === 'profil' && (
          <ProfilView
            darkMode={darkMode}
            profile={profile}
            setProfile={setProfile}
            streakData={streakData}
            stats={stats}
            folderCount={folders.length}
            badges={badges}
            onOpenHelp={() => setShowHelpModal(true)}
            onShareApp={handleShareAppLink}
            onShowToast={showToast}
          />
        )}
      </main>

      {/* ================= FLOATING MINI-TIMER + FOOTER + NAVIGASI ================= */}
      <div className="fixed bottom-0 inset-x-0 z-30 pointer-events-none">
        {isTimerModified && activeTab !== 'beranda' && (
          <div className="max-w-xl mx-auto px-4 pb-2">
            <div
              className={`pointer-events-auto rounded-2xl px-3.5 py-2 border shadow-lg backdrop-blur-md flex items-center justify-between gap-2 ${
                darkMode
                  ? 'bg-[#1C1C1F]/95 border-zinc-700 text-zinc-100'
                  : 'bg-white/95 border-stone-300 text-stone-900'
              }`}
            >
              <button
                onClick={() => {
                  setActiveFolderId(null);
                  setActiveTab('beranda');
                }}
                className="flex items-center gap-2 text-left min-w-0"
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    timerRunning ? 'bg-[#0F766E] animate-ping' : 'bg-amber-500'
                  }`}
                />
                <span className="text-[11px] font-bold truncate">
                  {timerPresetId === 'custom'
                    ? `Custom ${customFocusMinutes}m`
                    : currentPreset.label}
                </span>
                <span className="text-xs font-extrabold font-mono-num text-[#0F766E] dark:text-teal-400">
                  {formatClock(
                    currentPreset.isStopwatch
                      ? stopwatchSeconds
                      : timerSecondsLeft
                  )}
                </span>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setTimerRunning((r) => !r)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-[#0F766E] hover:bg-[#115E59] inline-flex items-center gap-1"
                >
                  {timerRunning ? (
                    <>
                      <Pause className="w-3 h-3" />
                      Jeda
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3" />
                      Lanjut
                    </>
                  )}
                </button>
                {currentPreset.isStopwatch && stopwatchSeconds >= 60 && (
                  <button
                    onClick={finishStopwatchSession}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-stone-900 bg-[#FEF08A]"
                  >
                    Catat
                  </button>
                )}
                <button
                  onClick={resetTimer}
                  title="Reset Timer"
                  className="p-1.5 rounded-lg opacity-70 hover:opacity-100"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="text-center pb-1.5">
          <span
            className={`pointer-events-auto inline-block px-3 py-0.5 rounded-full text-[11px] font-semibold border backdrop-blur-sm ${
              darkMode
                ? 'bg-[#18181B]/90 border-zinc-800 text-zinc-400'
                : 'bg-white/90 border-stone-200 text-stone-500'
            }`}
          >
            @2026 studylancar • V.2.1
          </span>
        </div>

        <nav
          className={`pointer-events-auto border-t backdrop-blur-md ${
            darkMode
              ? 'bg-[#18181B]/95 border-zinc-800'
              : 'bg-[#FAF8F5]/95 border-stone-200'
          }`}
        >
          <div className="max-w-xl mx-auto px-6 h-16 flex items-center justify-around">
            <button
              onClick={() => setActiveTab('belajar')}
              className={`flex flex-col items-center justify-center gap-1 px-4 py-1.5 rounded-2xl transition ${
                activeTab === 'belajar'
                  ? 'text-[#0F766E] dark:text-teal-400 font-extrabold'
                  : darkMode
                  ? 'text-zinc-400 hover:text-zinc-200'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <div
                className={`p-1.5 rounded-xl transition ${
                  activeTab === 'belajar'
                    ? 'bg-[#0F766E]/15 text-[#0F766E] dark:text-teal-400'
                    : ''
                }`}
              >
                <BookOpen className="w-5 h-5" />
              </div>
              <span className="text-[11px]">Belajar</span>
            </button>

            <button
              onClick={() => {
                setActiveFolderId(null);
                setActiveTab('beranda');
              }}
              className={`flex flex-col items-center justify-center gap-1 px-4 py-1.5 rounded-2xl transition ${
                activeTab === 'beranda'
                  ? 'text-[#0F766E] dark:text-teal-400 font-extrabold'
                  : darkMode
                  ? 'text-zinc-400 hover:text-zinc-200'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <div
                className={`p-1.5 rounded-xl transition ${
                  activeTab === 'beranda'
                    ? 'bg-[#0F766E]/15 text-[#0F766E] dark:text-teal-400'
                    : ''
                }`}
              >
                <Home className="w-5 h-5" />
              </div>
              <span className="text-[11px]">Beranda</span>
            </button>

            <button
              onClick={() => {
                setActiveFolderId(null);
                setActiveTab('profil');
              }}
              className={`flex flex-col items-center justify-center gap-1 px-4 py-1.5 rounded-2xl transition ${
                activeTab === 'profil'
                  ? 'text-[#0F766E] dark:text-teal-400 font-extrabold'
                  : darkMode
                  ? 'text-zinc-400 hover:text-zinc-200'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <div
                className={`p-1.5 rounded-xl transition ${
                  activeTab === 'profil'
                    ? 'bg-[#0F766E]/15 text-[#0F766E] dark:text-teal-400'
                    : ''
                }`}
              >
                <User className="w-5 h-5" />
              </div>
              <span className="text-[11px]">Profil</span>
            </button>
          </div>
        </nav>
      </div>

      {/* ================= MODAL KONFIRMASI HAPUS FOLDER ================= */}
      {folderToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-sm rounded-2xl p-5 shadow-2xl border space-y-4 ${
              darkMode
                ? 'bg-[#1C1C1F] border-zinc-800'
                : 'bg-white border-stone-200'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-600/15 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm">Hapus Folder Belajar?</h3>
                <p className="text-xs opacity-75 mt-1 leading-relaxed">
                  Folder <strong>"{folderToDelete.title}"</strong> beserta seluruh
                  sumber materi, rangkuman, flashcard, dan kuis di dalamnya akan
                  dihapus permanen.
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setFolderToDelete(null)}
                className={`flex-1 py-2.5 rounded-xl text-xs font-bold border ${
                  darkMode
                    ? 'border-zinc-700 hover:bg-zinc-800'
                    : 'border-stone-300 hover:bg-stone-100'
                }`}
              >
                Batal
              </button>
              <button
                onClick={confirmDeleteFolder}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL TAMBAH MATERI / TAMBAH SUMBER (FASE 2.1) ================= */}
      {showAddModal && (
        <AddMaterialModal
          darkMode={darkMode}
          targetFolder={
            targetAppendFolderId
              ? folders.find((f) => f.id === targetAppendFolderId)
              : null
          }
          currentQuota={currentQuota}
          activeQuotaPlan={activeQuotaPlan}
          canUseImageQuota={() => canUseQuota('image')}
          onConsumeImageQuota={(count = 1) => consumeQuota('image', count)}
          onClose={() => {
            setShowAddModal(false);
            setTargetAppendFolderId(null);
          }}
          onSaveMaterial={handleSaveMaterialEntry}
        />
      )}

      {/* ================= MODAL PENGATURAN & KUOTA HARIAN ================= */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md max-h-[85vh] overflow-y-auto rounded-2xl p-5 shadow-2xl border space-y-4 ${
              darkMode
                ? 'bg-[#1C1C1F] border-zinc-800'
                : 'bg-white border-stone-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#0F766E]" />
                <h3 className="font-extrabold text-base">
                  Pengaturan &amp; Kuota Harian
                </h3>
              </div>
              <button
                onClick={() => setShowSettings(false)}
                className="p-1.5 rounded-full hover:bg-stone-500/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              className={`p-4 rounded-xl border space-y-3 ${
                darkMode
                  ? 'bg-zinc-900 border-zinc-800'
                  : 'bg-[#FAF8F5] border-stone-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold">
                  Pemakaian Kuota AI Hari Ini
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200 text-amber-900">
                  Reset 00:00
                </span>
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-semibold mb-1 font-mono-num">
                  <span>Scan Media (Audio / Mic / Foto)</span>
                  <span>
                    {currentQuota.imageScansUsed || 0}/
                    {activeQuotaPlan.maxImageScans}x
                  </span>
                </div>
                <div
                  className={`h-2 rounded-full overflow-hidden ${
                    darkMode ? 'bg-zinc-800' : 'bg-stone-200'
                  }`}
                >
                  <div
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          ((currentQuota.imageScansUsed || 0) /
                            activeQuotaPlan.maxImageScans) *
                            100
                        )
                      )}%`,
                    }}
                    className="h-full bg-amber-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-semibold mb-1 font-mono-num">
                  <span>Generasi Materi &amp; Chat AI</span>
                  <span>
                    {currentQuota.aiGenerationsUsed || 0}/
                    {activeQuotaPlan.maxAiGenerations}x
                  </span>
                </div>
                <div
                  className={`h-2 rounded-full overflow-hidden ${
                    darkMode ? 'bg-zinc-800' : 'bg-stone-200'
                  }`}
                >
                  <div
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          ((currentQuota.aiGenerationsUsed || 0) /
                            activeQuotaPlan.maxAiGenerations) *
                            100
                        )
                      )}%`,
                    }}
                    className="h-full bg-[#0F766E] transition-all"
                  />
                </div>
              </div>

              <div className="pt-1 space-y-2">
                <p className="text-[11px] font-bold opacity-80">
                  Pilih Mode Kuota Harian:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {Object.values(QUOTA_PLANS).map((plan) => {
                    const selected = currentQuota.planId === plan.id;
                    return (
                      <button
                        key={plan.id}
                        onClick={() =>
                          setQuotaData((prev) => ({
                            ...prev,
                            planId: plan.id,
                          }))
                        }
                        className={`p-2.5 rounded-xl border text-left transition ${
                          selected
                            ? 'border-[#0F766E] bg-[#0F766E]/12'
                            : darkMode
                            ? 'border-zinc-800 bg-zinc-950'
                            : 'border-stone-200 bg-white'
                        }`}
                      >
                        <p className="text-[11px] font-extrabold">
                          {plan.label}
                        </p>
                        <p className="text-[10px] opacity-70 mt-0.5 font-mono-num">
                          {plan.maxImageScans} Media • {plan.maxAiGenerations} AI
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <button
                onClick={handleShareAppLink}
                className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold border transition ${
                  darkMode
                    ? 'border-zinc-700 hover:bg-zinc-800'
                    : 'border-stone-300 hover:bg-stone-100'
                }`}
              >
                <Share2 className="w-4 h-4 text-[#0F766E]" />
                Bagikan Link Nation Study
              </button>

              <button
                onClick={exportBackup}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-white bg-[#0F766E] hover:bg-[#115E59]"
              >
                <Download className="w-4 h-4" />
                Simpan Cadangan Data (.json)
              </button>

              <label className="relative overflow-hidden cursor-pointer w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold border border-[#0F766E]/50 text-[#0F766E] dark:text-teal-400 hover:bg-[#0F766E]/10 transition">
                <Upload className="w-4 h-4" />
                Pulihkan Data (.json)
                <input
                  type="file"
                  accept=".json"
                  onChange={importBackup}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL HALAMAN BANTUAN, FAQ & KOTAK LAPORAN BUG ================= */}
      {showHelpModal && (
        <HelpCenterModal
          darkMode={darkMode}
          onClose={() => setShowHelpModal(false)}
          onShareApp={handleShareAppLink}
          onShowToast={showToast}
        />
      )}
    </div>
  );
}

/* ============================================================================
   MODAL TAMBAH MATERI / MULTI-SUMBER (DOKUMEN, MULTI-FOTO, REKAM MIC, LINK WEB, PASTE)
============================================================================ */
function AddMaterialModal({
  darkMode,
  targetFolder,
  currentQuota,
  activeQuotaPlan,
  canUseImageQuota,
  onConsumeImageQuota,
  onClose,
  onSaveMaterial,
}) {
  const [addMode, setAddMode] = useState(null); // null | 'paste' | 'mic' | 'web'
  const [selectedSubject, setSelectedSubject] = useState(
    targetFolder?.subject || 'umum'
  );
  const [pasteTitle, setPasteTitle] = useState('New Study');
  const [pasteContent, setPasteContent] = useState('');
  const [webUrlInput, setWebUrlInput] = useState('');
  const [processingLabel, setProcessingLabel] = useState('');
  const [modalError, setModalError] = useState('');

  // State Rekam Suara Langsung (Mic)
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordedUrl, setRecordedUrl] = useState('');
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);

  useEffect(() => {
    if (!isRecording) return;
    const t = setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
      }
      if (recordedUrl) {
        URL.revokeObjectURL(recordedUrl);
      }
    };
  }, [recordedUrl]);

  const startMicRecording = async () => {
    setModalError('');
    setRecordedBlob(null);
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl('');
    }

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(
          'Browser ini tidak mendukung akses mikrofon langsung. Gunakan unggah file MP3/M4A.'
        );
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: finalMime });
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((tr) => tr.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordSeconds(0);
      setIsRecording(true);
    } catch (err) {
      setModalError(
        err.message ||
          'Izin mikrofon ditolak. Aktifkan izin mikrofon di pengaturan browser.'
      );
    }
  };

  const stopMicRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleTranscribeRecordedMic = async () => {
    if (!recordedBlob) return;
    setModalError('');

    if (!canUseImageQuota()) {
      setModalError(
        `Kuota scan media hari ini habis (${activeQuotaPlan.maxImageScans}x/hari).`
      );
      return;
    }

    setProcessingLabel('Mentranskrip rekaman suara menjadi teks materi...');
    try {
      const base64 = await fileToBase64(recordedBlob);
      const safeMime = recordedBlob.type.includes('mp4')
        ? 'audio/mp4'
        : 'audio/webm';
      const recName = `Rekaman Suara (${Math.max(
        1,
        Math.round(recordSeconds / 60)
      )}m)`;

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'extract_media',
          fileData: {
            name: recName,
            mimeType: safeMime,
            base64,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mentranskrip rekaman suara.');
      }

      onConsumeImageQuota(1);
      onSaveMaterial({
        title: recName,
        subject: selectedSubject,
        sourceType: 'audio',
        fileFormat: 'MIC',
        sourceText: data.result,
        fileData: { name: recName, mimeType: safeMime },
      });
    } catch (err) {
      setModalError(err.message || 'Gagal memproses rekaman suara.');
    } finally {
      setProcessingLabel('');
    }
  };

  // 1. Upload Dokumen (PDF, DOCX, XLSX, PPTX, TXT, MD)
  const handleDocumentUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setModalError('');
    const ext = (file.name.split('.').pop() || '').toLowerCase();

    if (ext === 'mp4' || file.type === 'video/mp4') {
      setModalError(
        'Format video MP4 belum didukung. Gunakan PDF, Word, Excel, Link Artikel, atau Rekam Suara.'
      );
      e.target.value = '';
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setModalError('Ukuran file terlalu besar. Maksimal 15MB.');
      e.target.value = '';
      return;
    }

    setProcessingLabel(`Membaca isi file ${ext.toUpperCase() || 'dokumen'}...`);
    try {
      const { text, formatLabel } = await extractTextFromDocumentBrowser(file);

      if (!text || !text.trim()) {
        throw new Error(
          'Dokumen ini tidak berisi teks yang terbaca (kemungkinan PDF scan gambar). Gunakan tombol Multi-Foto Catatan.'
        );
      }

      onSaveMaterial({
        title: formatCleanFolderTitle(file.name),
        subject: selectedSubject,
        sourceType: 'file',
        fileFormat: formatLabel,
        sourceText: text,
        fileData: { name: file.name, mimeType: file.type || 'text/plain' },
      });
    } catch (err) {
      setModalError(err.message || 'Gagal membaca dokumen.');
    } finally {
      setProcessingLabel('');
      e.target.value = '';
    }
  };

  // 2. Upload Multi-Foto Catatan Sekaligus (Hingga 5 foto)
  const handleMultiImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setModalError('');
    const selectedFiles = files.slice(0, 5);
    const remainingScans = Math.max(
      0,
      activeQuotaPlan.maxImageScans - (currentQuota.imageScansUsed || 0)
    );

    if (remainingScans <= 0) {
      setModalError(
        `Kuota scan foto hari ini habis (${activeQuotaPlan.maxImageScans}x/hari). Ubah mode kuota di Pengaturan.`
      );
      e.target.value = '';
      return;
    }

    const allowedFiles = selectedFiles.slice(0, remainingScans);
    const extractedSections = [];
    let firstThumb = '';

    try {
      for (let i = 0; i < allowedFiles.length; i++) {
        const f = allowedFiles[i];
        setProcessingLabel(
          `Menyalin tulisan foto ${i + 1} dari ${allowedFiles.length}...`
        );

        const { base64, thumbUrl } = await compressImageFileToJpeg(f);
        if (i === 0) firstThumb = thumbUrl;

        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'extract_media',
            fileData: {
              name: f.name,
              mimeType: 'image/jpeg',
              base64,
            },
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(
            data.error || `Gagal membaca teks pada foto ke-${i + 1}.`
          );
        }

        onConsumeImageQuota(1);
        extractedSections.push(
          allowedFiles.length > 1
            ? `--- Halaman Foto ${i + 1} (${f.name}) ---\n${data.result}`
            : data.result
        );
      }

      const combinedTitle =
        allowedFiles.length > 1
          ? `${formatCleanFolderTitle(allowedFiles[0].name)} (+${
              allowedFiles.length - 1
            } Foto)`
          : formatCleanFolderTitle(allowedFiles[0].name);

      onSaveMaterial({
        title: combinedTitle,
        subject: selectedSubject,
        sourceType: 'image',
        fileFormat:
          allowedFiles.length > 1 ? `${allowedFiles.length} FOTO` : 'FOTO',
        sourceText: extractedSections.join('\n\n'),
        fileData: {
          name:
            allowedFiles.length > 1
              ? `${allowedFiles.length} Foto Catatan`
              : allowedFiles[0].name,
          mimeType: 'image/jpeg',
        },
        imagePreview: firstThumb,
      });
    } catch (err) {
      setModalError(err.message || 'Gagal membaca teks dari foto.');
    } finally {
      setProcessingLabel('');
      e.target.value = '';
    }
  };

  // 3. Upload File Audio MP3 / WAV / M4A
  const handleAudioFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setModalError('');
    if (file.size > 15 * 1024 * 1024) {
      setModalError('Ukuran file audio terlalu besar. Maksimal 15MB.');
      e.target.value = '';
      return;
    }

    if (!canUseImageQuota()) {
      setModalError(
        `Kuota scan media hari ini habis (${activeQuotaPlan.maxImageScans}x/hari).`
      );
      e.target.value = '';
      return;
    }

    const ext = (file.name.split('.').pop() || '').toUpperCase();
    setProcessingLabel('Mentranskrip file audio menjadi teks materi...');
    try {
      const base64 = await fileToBase64(file);
      const safeMime = normalizeAudioMimeType(file);

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'extract_media',
          fileData: {
            name: file.name,
            mimeType: safeMime,
            base64,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mentranskrip rekaman audio.');
      }

      onConsumeImageQuota(1);
      onSaveMaterial({
        title: formatCleanFolderTitle(file.name),
        subject: selectedSubject,
        sourceType: 'audio',
        fileFormat: ext || 'MP3',
        sourceText: data.result,
        fileData: { name: file.name, mimeType: safeMime },
      });
    } catch (err) {
      setModalError(err.message || 'Gagal memproses audio.');
    } finally {
      setProcessingLabel('');
      e.target.value = '';
    }
  };

  // 4. Ekstrak Link Artikel / Web
  const handleExtractWeb = async (e) => {
    e.preventDefault();
    setModalError('');
    setProcessingLabel('Mengambil isi artikel dari tautan web...');
    try {
      const { title, text, url } = await extractTextFromWebUrl(webUrlInput);
      onSaveMaterial({
        title,
        subject: selectedSubject,
        sourceType: 'web',
        fileFormat: 'WEB',
        sourceText: text,
        fileData: { name: url, mimeType: 'text/uri-list' },
      });
    } catch (err) {
      setModalError(err.message || 'Gagal mengambil artikel dari link tersebut.');
    } finally {
      setProcessingLabel('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
      <div
        className={`w-full max-w-md max-h-[88vh] overflow-y-auto rounded-2xl p-5 shadow-2xl border ${
          darkMode
            ? 'bg-[#1C1C1F] border-zinc-800'
            : 'bg-white border-stone-200'
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-extrabold text-base">
              {targetFolder
                ? `Tambah Sumber ke "${targetFolder.title}"`
                : 'Tambah Materi Belajar'}
            </h3>
            <p className="text-[11px] opacity-65 font-mono-num">
              Scan Foto/Audio:{' '}
              {Math.max(
                0,
                activeQuotaPlan.maxImageScans -
                  (currentQuota.imageScansUsed || 0)
              )}
              /{activeQuotaPlan.maxImageScans} • Dokumen &amp; Web: Tanpa Batas
            </p>
          </div>
          <button
            disabled={Boolean(processingLabel) || isRecording}
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-stone-500/10 disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {modalError && (
          <div className="mb-3 p-3 rounded-xl bg-rose-600/12 border border-rose-600/40 text-rose-700 dark:text-rose-300 flex items-start gap-2 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span className="leading-relaxed font-medium">{modalError}</span>
          </div>
        )}

        {/* Pemilih Label Mata Pelajaran (hanya saat buat folder baru) */}
        {!processingLabel && !targetFolder && (
          <div className="mb-4">
            <label className="block text-[11px] font-bold opacity-75 mb-1.5">
              Pilih Label Mata Pelajaran:
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SUBJECTS.map((subj) => {
                const active = selectedSubject === subj.id;
                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => setSelectedSubject(subj.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1.5 ${
                      active
                        ? darkMode
                          ? `${subj.pillDark} ring-1 ring-white/40`
                          : `${subj.pillLight} ring-1 ring-stone-900/20`
                        : darkMode
                        ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                        : 'bg-stone-50 border-stone-200 text-stone-600'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: subj.spine }}
                      className="w-2 h-2 rounded-full"
                    />
                    {subj.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {processingLabel ? (
          <div className="py-8 text-center space-y-3">
            <Loader2 className="w-9 h-9 mx-auto text-[#0F766E] animate-spin" />
            <p className="text-sm font-bold">{processingLabel}</p>
            <p className="text-xs opacity-70">
              {targetFolder
                ? 'Sedang menggabungkan ke folder belajarmu...'
                : 'Materi akan otomatis tersimpan ke dalam folder belajar.'}
            </p>
          </div>
        ) : !addMode ? (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              {/* 1. Dokumen & Teks */}
              <label
                className={`relative overflow-hidden cursor-pointer flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl border border-dashed transition text-center ${
                  darkMode
                    ? 'border-zinc-700 hover:border-[#0F766E] hover:bg-zinc-800/60'
                    : 'border-stone-300 hover:border-[#0F766E] hover:bg-stone-50'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-blue-600/12 text-blue-600 dark:text-blue-400 flex items-center justify-center pointer-events-none">
                  <FileText className="w-4 h-4" />
                </div>
                <span className="text-xs font-extrabold pointer-events-none">
                  Dokumen &amp; Teks
                </span>
                <span className="text-[10px] opacity-65 leading-tight pointer-events-none">
                  PDF, DOCX, XLSX, PPTX, TXT
                </span>
                <input
                  type="file"
                  accept=".pdf,.docx,.xlsx,.xls,.ods,.pptx,.txt,.md,.csv,.json,.html,.htm,.xml,.rtf,.log,application/pdf,text/plain"
                  onChange={handleDocumentUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </label>

              {/* 2. Multi-Foto Catatan (Hingga 5 foto sekaligus) */}
              <label
                className={`relative overflow-hidden cursor-pointer flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl border border-dashed transition text-center ${
                  darkMode
                    ? 'border-zinc-700 hover:border-[#0F766E] hover:bg-zinc-800/60'
                    : 'border-stone-300 hover:border-[#0F766E] hover:bg-stone-50'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center pointer-events-none">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <span className="text-xs font-extrabold pointer-events-none">
                  Multi-Foto Catatan
                </span>
                <span className="text-[10px] opacity-65 leading-tight pointer-events-none">
                  Pilih 1–5 Foto Halaman Buku
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleMultiImageUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </label>

              {/* 3. Rekam Suara Langsung (Mic) */}
              <button
                type="button"
                onClick={() => {
                  setModalError('');
                  setAddMode('mic');
                }}
                className={`flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl border border-dashed transition text-center ${
                  darkMode
                    ? 'border-zinc-700 hover:border-[#0F766E] hover:bg-zinc-800/60'
                    : 'border-stone-300 hover:border-[#0F766E] hover:bg-stone-50'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-rose-600/12 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <Mic className="w-4 h-4" />
                </div>
                <span className="text-xs font-extrabold">Rekam Suara</span>
                <span className="text-[10px] opacity-65 leading-tight">
                  Rekam Penjelasan Guru (Mic)
                </span>
              </button>

              {/* 4. Link Artikel / Web */}
              <button
                type="button"
                onClick={() => {
                  setModalError('');
                  setAddMode('web');
                }}
                className={`flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl border border-dashed transition text-center ${
                  darkMode
                    ? 'border-zinc-700 hover:border-[#0F766E] hover:bg-zinc-800/60'
                    : 'border-stone-300 hover:border-[#0F766E] hover:bg-stone-50'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-600/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Link2 className="w-4 h-4" />
                </div>
                <span className="text-xs font-extrabold">Link Artikel Web</span>
                <span className="text-[10px] opacity-65 leading-tight">
                  Ambil Materi dari URL Web
                </span>
              </button>

              {/* 5. Unggah File Audio MP3/M4A */}
              <label
                className={`relative overflow-hidden cursor-pointer flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl border border-dashed transition text-center ${
                  darkMode
                    ? 'border-zinc-700 hover:border-[#0F766E] hover:bg-zinc-800/60'
                    : 'border-stone-300 hover:border-[#0F766E] hover:bg-stone-50'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-violet-600/12 text-violet-600 dark:text-violet-400 flex items-center justify-center pointer-events-none">
                  <Headphones className="w-4 h-4" />
                </div>
                <span className="text-xs font-extrabold pointer-events-none">
                  File Audio
                </span>
                <span className="text-[10px] opacity-65 leading-tight pointer-events-none">
                  MP3, WAV, M4A, OGG
                </span>
                <input
                  type="file"
                  accept=".mp3,.wav,.m4a,.ogg,.aac,.flac,audio/*"
                  onChange={handleAudioFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </label>

              {/* 6. Copy-Paste Teks */}
              <button
                type="button"
                onClick={() => {
                  setModalError('');
                  setAddMode('paste');
                }}
                className={`flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl border border-dashed transition text-center ${
                  darkMode
                    ? 'border-zinc-700 hover:border-[#0F766E] hover:bg-zinc-800/60'
                    : 'border-stone-300 hover:border-[#0F766E] hover:bg-stone-50'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-[#0F766E]/15 text-[#0F766E] dark:text-teal-400 flex items-center justify-center">
                  <ClipboardPaste className="w-4 h-4" />
                </div>
                <span className="text-xs font-extrabold">Copy-Paste</span>
                <span className="text-[10px] opacity-65 leading-tight">
                  Tempel Teks Pelajaran
                </span>
              </button>
            </div>
          </div>
        ) : addMode === 'mic' ? (
          /* ================= MODE REKAM SUARA LANGSUNG ================= */
          <div className="space-y-4">
            <div
              className={`p-5 rounded-2xl border text-center space-y-3 ${
                darkMode
                  ? 'bg-zinc-900 border-zinc-800'
                  : 'bg-[#FAF8F5] border-stone-200'
              }`}
            >
              <div
                className={`w-14 h-14 mx-auto rounded-full flex items-center justify-center ${
                  isRecording
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-[#0F766E]/15 text-[#0F766E] dark:text-teal-400'
                }`}
              >
                <Mic className="w-6 h-6" />
              </div>

              <div>
                <p className="text-2xl font-extrabold font-mono-num">
                  {String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:
                  {String(recordSeconds % 60).padStart(2, '0')}
                </p>
                <p className="text-[11px] opacity-70 mt-0.5">
                  {isRecording
                    ? 'Sedang merekam suara dari mikrofon...'
                    : recordedBlob
                    ? 'Rekaman siap ditranskrip menjadi catatan'
                    : 'Tekan Mulai Rekam untuk merekam penjelasan'}
                </p>
              </div>

              {!isRecording ? (
                <button
                  type="button"
                  onClick={startMicRecording}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 inline-flex items-center gap-1.5"
                >
                  <Mic className="w-3.5 h-3.5" />
                  {recordedBlob ? 'Rekam Ulang' : 'Mulai Rekam'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopMicRecording}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-stone-900 bg-[#FEF08A] inline-flex items-center gap-1.5"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  Selesai Rekam
                </button>
              )}

              {recordedUrl && !isRecording && (
                <audio
                  controls
                  src={recordedUrl}
                  className="w-full h-9 mt-2 rounded-lg"
                />
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={isRecording}
                onClick={() => {
                  setModalError('');
                  setAddMode(null);
                }}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold border border-stone-400/30 disabled:opacity-40"
              >
                Kembali
              </button>
              <button
                type="button"
                disabled={!recordedBlob || isRecording}
                onClick={handleTranscribeRecordedMic}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-40"
              >
                Ubah Jadi Materi
              </button>
            </div>
          </div>
        ) : addMode === 'web' ? (
          /* ================= MODE LINK ARTIKEL / WEB ================= */
          <form onSubmit={handleExtractWeb} className="space-y-3">
            <div>
              <label className="block text-xs font-bold mb-1">
                Tempel Tautan Artikel / Halaman Pelajaran
              </label>
              <input
                type="url"
                value={webUrlInput}
                onChange={(e) => setWebUrlInput(e.target.value)}
                placeholder="https://id.wikipedia.org/wiki/Fotosintesis"
                required
                className={`w-full px-3.5 py-2.5 rounded-xl text-xs border outline-none focus:border-[#0F766E] ${
                  darkMode
                    ? 'bg-zinc-900 border-zinc-700'
                    : 'bg-[#FAF8F5] border-stone-300'
                }`}
              />
              <p className="text-[10px] opacity-65 mt-1.5 leading-relaxed">
                Sistem akan mengambil isi teks utama dari halaman artikel secara
                otomatis.
              </p>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setModalError('');
                  setAddMode(null);
                }}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold border border-stone-400/30"
              >
                Kembali
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59]"
              >
                Ambil Artikel
              </button>
            </div>
          </form>
        ) : (
          /* ================= MODE COPY-PASTE TEKS ================= */
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold mb-1">
                {targetFolder ? 'Judul Sumber Tambahan' : 'Nama Folder'}
              </label>
              <input
                type="text"
                value={pasteTitle}
                onChange={(e) => setPasteTitle(e.target.value)}
                placeholder={
                  targetFolder ? 'Catatan Tambahan Bab Ini' : 'New Study'
                }
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none focus:border-[#0F766E] ${
                  darkMode
                    ? 'bg-zinc-900 border-zinc-700'
                    : 'bg-[#FAF8F5] border-stone-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                Tempel Teks Materi Pelajaran
              </label>
              <textarea
                rows={5}
                value={pasteContent}
                onChange={(e) => setPasteContent(e.target.value)}
                placeholder="Tempel ringkasan bab, catatan sekolah, atau artikel pelajaran di sini..."
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none focus:border-[#0F766E] ${
                  darkMode
                    ? 'bg-zinc-900 border-zinc-700'
                    : 'bg-[#FAF8F5] border-stone-300'
                }`}
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setModalError('');
                  setAddMode(null);
                }}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold border border-stone-400/30"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!pasteContent.trim()) {
                    setModalError(
                      'Teks materi masih kosong. Tempel catatan terlebih dahulu.'
                    );
                    return;
                  }
                  onSaveMaterial({
                    title: pasteTitle,
                    subject: selectedSubject,
                    sourceType: 'paste',
                    fileFormat: 'TEKS',
                    sourceText: pasteContent,
                  });
                }}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] shadow-xs"
              >
                {targetFolder ? 'Gabungkan Sumber' : 'Buat Folder Study'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   MODAL HALAMAN BANTUAN, FAQ & KOTAK LAPORAN BUG (FASE 2.1)
============================================================================ */
function HelpCenterModal({ darkMode, onClose, onShareApp, onShowToast }) {
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [bugCategory, setBugCategory] = useState('Bug / Error Aplikasi');
  const [bugMessage, setBugMessage] = useState('');
  const [bugSent, setBugSent] = useState(false);

  const faqs = [
    {
      q: 'Bagaimana cara menggabungkan beberapa materi ke dalam 1 folder?',
      a: 'Buka folder belajarmu, lalu ketuk tombol "+ Sumber" di pojok kanan atas (atau di tab Sumber). Kamu bisa menambahkan PDF, multi-foto catatan, rekaman suara langsung, dan link artikel web menjadi satu otak materi.',
    },
    {
      q: 'Apa keunggulan Chat AI di Nation Study V.2.1?',
      a: 'Chat AI sekarang sadar konteks penuh: ia membaca seluruh sumber materi, rangkuman, flashcard, serta soal latihan yang masih kamu jawab salah. Coba ketik: "Jelaskan ulang soal kuis yang saya jawab salah tadi".',
    },
    {
      q: 'Bagaimana cara memasang Nation Study di layar utama HP?',
      a: 'Buka menu titik tiga di pojok kanan atas Chrome (atau tombol Bagikan di Safari iPhone), lalu pilih "Tambahkan ke Layar Utama" (Add to Home Screen).',
    },
    {
      q: 'Di mana hasil gambar Mind-Map & Infographic tersimpan?',
      a: 'Saat menekan tombol "Simpan PNG", gambar beresolusi 1080px langsung diunduh ke folder Download dan otomatis muncul di aplikasi Galeri HP-mu.',
    },
  ];

  const handleSendBugReport = (e) => {
    e.preventDefault();
    if (!bugMessage.trim()) return;

    const deviceInfo =
      typeof navigator !== 'undefined'
        ? `${navigator.platform || 'Perangkat'} • ${
            navigator.userAgent.slice(0, 90) || 'Browser'
          }`
        : 'Unknown Device';

    const newReport = {
      id: Date.now().toString(),
      category: bugCategory,
      message: bugMessage.trim(),
      deviceInfo,
      createdAt: new Date().toISOString(),
    };

    try {
      const existing = JSON.parse(
        localStorage.getItem(STORAGE_KEYS.BUG_REPORTS) || '[]'
      );
      localStorage.setItem(
        STORAGE_KEYS.BUG_REPORTS,
        JSON.stringify([newReport, ...existing])
      );
    } catch {
      // ignore storage error
    }

    setBugMessage('');
    setBugSent(true);
    if (onShowToast) {
      onShowToast(
        'Laporan Terkirim',
        'Terima kasih! Masukan & info perangkatmu telah dicatat.',
        'success'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
      <div
        className={`w-full max-w-md max-h-[86vh] overflow-y-auto rounded-2xl p-5 shadow-2xl border space-y-4 ${
          darkMode
            ? 'bg-[#1C1C1F] border-zinc-800'
            : 'bg-white border-stone-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-base">
              Pusat Bantuan &amp; Masukan
            </h3>
            <p className="text-[11px] opacity-65">
              Panduan V.2.1 &amp; kotak laporan kendala
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-stone-500/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-extrabold">Pertanyaan Umum (FAQ)</p>
          {faqs.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={idx}
                className={`rounded-xl border overflow-hidden ${
                  darkMode
                    ? 'bg-zinc-900 border-zinc-800'
                    : 'bg-white border-stone-200'
                }`}
              >
                <button
                  onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                  className="w-full p-3 text-left flex items-center justify-between gap-2 text-xs font-bold"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180 text-[#0F766E]' : 'opacity-60'
                    }`}
                  />
                </button>
                {isOpen && (
                  <div
                    className={`px-3 pb-3 pt-1 text-[11px] leading-relaxed border-t ${
                      darkMode
                        ? 'border-zinc-800 text-zinc-300'
                        : 'border-stone-100 text-stone-600'
                    }`}
                  >
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Kotak Laporan Bug & Masukan Pengguna (Poin 15 Rencana V.2.1) */}
        <div
          className={`p-4 rounded-2xl border space-y-3 ${
            darkMode
              ? 'bg-zinc-900 border-zinc-800'
              : 'bg-[#FAF8F5] border-stone-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Bug className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold">
                Punya Masalah atau Saran?
              </h4>
              <p className="text-[10px] opacity-65">
                Laporkan error atau usulkan fitur baru untuk Nation Study
              </p>
            </div>
          </div>

          <form onSubmit={handleSendBugReport} className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {[
                'Bug / Error Aplikasi',
                'Kendala AI',
                'Saran Fitur',
              ].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setBugCategory(cat);
                    setBugSent(false);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                    bugCategory === cat
                      ? 'bg-[#0F766E] text-white border-[#0F766E]'
                      : darkMode
                      ? 'bg-zinc-950 border-zinc-800 text-zinc-400'
                      : 'bg-white border-stone-200 text-stone-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={bugMessage}
              onChange={(e) => {
                setBugMessage(e.target.value);
                if (bugSent) setBugSent(false);
              }}
              placeholder="Ceritakan kendala yang kamu alami atau fitur yang kamu inginkan..."
              className={`w-full p-3 rounded-xl text-xs border outline-none focus:border-[#0F766E] ${
                darkMode
                  ? 'bg-zinc-950 border-zinc-800 text-zinc-100'
                  : 'bg-white border-stone-300 text-stone-900'
              }`}
            />

            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] opacity-60">
                Info perangkat dilampirkan otomatis
              </span>
              <button
                type="submit"
                disabled={!bugMessage.trim()}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-40 inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Kirim Laporan
              </button>
            </div>
          </form>
        </div>

        <div className="pt-1 flex gap-2">
          <button
            onClick={onShareApp}
            className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] inline-flex items-center justify-center gap-1.5"
          >
            <Share2 className="w-4 h-4" />
            Bagikan ke Teman
          </button>
          <button
            onClick={onClose}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold border ${
              darkMode ? 'border-zinc-700' : 'border-stone-300'
            }`}
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   HALAMAN 1: BERANDA (STATIONERY DASHBOARD + TIMER FOKUS LANJUTAN V.2.1)
============================================================================ */
function BerandaView({
  darkMode,
  profile,
  streakData,
  stats,
  folders,
  badges,
  quotaData,
  quotaPlan,
  timerPresetId,
  customFocusMinutes,
  onChangeCustomMinutes,
  timerSecondsLeft,
  stopwatchSeconds,
  timerRunning,
  sessionGoal,
  onChangeSessionGoal,
  onSelectPreset,
  onToggleTimer,
  onResetTimer,
  onFinishStopwatch,
  onStartStudy,
  onOpenBadges,
  onOpenQuotaSettings,
  onShareApp,
}) {
  const preset = FOCUS_PRESETS[timerPresetId] || FOCUS_PRESETS.focus25;
  const targetMinutes =
    timerPresetId === 'custom' ? customFocusMinutes : preset.minutes;
  const totalSec = Math.max(1, targetMinutes * 60);

  const progressRatio = preset.isStopwatch
    ? Math.min(1, (stopwatchSeconds % 3600) / 3600)
    : Math.max(0, Math.min(1, timerSecondsLeft / totalSec));

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progressRatio);

  const displaySeconds = preset.isStopwatch
    ? stopwatchSeconds
    : timerSecondsLeft;
  const mins = Math.floor(displaySeconds / 60);
  const secs = displaySeconds % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(
    2,
    '0'
  )}`;

  const today = getTodayKey();
  const todayMinutes =
    stats.todayDate === today ? stats.todayFocusMinutes || 0 : 0;
  const dailyGoalMinutes = 50;
  const dailyPercent = Math.min(
    100,
    Math.round((todayMinutes / dailyGoalMinutes) * 100)
  );

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const previewBadges = badges.slice(0, 4);

  const remainingAi = Math.max(
    0,
    quotaPlan.maxAiGenerations - (quotaData.aiGenerationsUsed || 0)
  );

  return (
    <div className="space-y-4">
      <div
        className={`rounded-2xl p-5 border shadow-xs relative overflow-hidden ${
          darkMode
            ? 'bg-[#1C1C1F] border-zinc-800'
            : 'bg-white border-stone-200'
        }`}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-[#FEF08A] text-stone-900 mb-1.5">
              MEJA BELAJAR DIGITAL • V.2.1
            </span>
            <h1 className="text-xl font-extrabold tracking-tight">
              Halo, {profile.name}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={onShareApp}
              title="Bagikan Link Nation Study"
              className={`p-2 rounded-xl border transition ${
                darkMode
                  ? 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                  : 'bg-[#FAF8F5] border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <Share2 className="w-4 h-4" />
            </button>
            <div
              className={`px-3 py-1.5 rounded-xl border flex items-center gap-1.5 ${
                darkMode
                  ? 'bg-zinc-900 border-zinc-700 text-amber-400'
                  : 'bg-amber-50 border-amber-200 text-amber-700'
              }`}
            >
              <Flame className="w-4 h-4" />
              <span className="text-xs font-extrabold font-mono-num">
                {streakData.count} Hari
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs opacity-75 leading-relaxed mb-4">
          Gabungkan PDF, multi-foto catatan, rekaman suara langsung, &amp; link
          artikel ke dalam satu folder menjadi rangkuman bersuara, flashcard 3D,
          kuis, peta konsep, hingga infografis.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
          <div
            className={`p-3 rounded-xl border ${
              darkMode
                ? 'bg-zinc-900 border-zinc-800'
                : 'bg-[#FAF8F5] border-stone-200'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
              <span className="opacity-80">Fokus Hari Ini</span>
              <span className="font-mono-num text-[#0F766E] dark:text-teal-400">
                {todayMinutes}/{dailyGoalMinutes}m
              </span>
            </div>
            <div
              className={`h-1.5 rounded-full overflow-hidden ${
                darkMode ? 'bg-zinc-800' : 'bg-stone-200'
              }`}
            >
              <div
                style={{ width: `${dailyPercent}%` }}
                className="h-full rounded-full bg-[#0F766E] transition-all duration-500"
              />
            </div>
          </div>

          <button
            onClick={onOpenQuotaSettings}
            className={`p-3 rounded-xl border text-left transition ${
              darkMode
                ? 'bg-zinc-900 border-zinc-800 hover:border-[#0F766E]'
                : 'bg-[#FAF8F5] border-stone-200 hover:border-[#0F766E]'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-bold mb-1">
              <span className="opacity-80">Sisa Kuota AI</span>
              <span className="font-mono-num text-amber-600 dark:text-amber-400">
                {remainingAi}/{quotaPlan.maxAiGenerations}
              </span>
            </div>
            <p className="text-[10px] opacity-65 truncate">
              {quotaPlan.label} • Ketuk untuk atur
            </p>
          </button>
        </div>

        <button
          onClick={onStartStudy}
          className="w-full py-3 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-xs sm:text-sm shadow-xs active:scale-[0.99] transition flex items-center justify-center gap-2"
        >
          <span>Buka Ruang Belajar ({folders.length} Folder)</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Widget Timer Fokus Lanjutan (Pomodoro 25m, Deep Work 50m, Sprint 15m, Custom, Flowtime, Istirahat) */}
      <div
        className={`rounded-2xl p-5 border shadow-xs ${
          darkMode
            ? 'bg-[#1C1C1F] border-zinc-800'
            : 'bg-white border-stone-200'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0F766E]/12 text-[#0F766E] dark:text-teal-400 flex items-center justify-center">
              {preset.isBreak ? (
                <Coffee className="w-4 h-4" />
              ) : (
                <Timer className="w-4 h-4" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-extrabold">Timer Fokus Lanjutan</h2>
              <p className="text-[11px] opacity-65">
                Deep Work, Custom, atau Flowtime tanpa batas
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-mono-num ${
              darkMode
                ? 'bg-zinc-900 text-zinc-300'
                : 'bg-[#FAF8F5] text-stone-700 border border-stone-200'
            }`}
          >
            {stats.focusSessions || 0} Sesi
          </span>
        </div>

        {/* Pilihan Mode Timer */}
        <div className="grid grid-cols-3 gap-1.5 mb-3">
          {Object.values(FOCUS_PRESETS).map((item) => {
            const active = item.id === timerPresetId;
            return (
              <button
                key={item.id}
                onClick={() => onSelectPreset(item.id)}
                className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition truncate ${
                  active
                    ? 'border-[#0F766E] bg-[#0F766E] text-white'
                    : darkMode
                    ? 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                    : 'border-stone-200 bg-[#FAF8F5] text-stone-600 hover:text-stone-900'
                }`}
              >
                {item.id === 'custom'
                  ? `Custom (${customFocusMinutes}m)`
                  : item.label}
              </button>
            );
          })}
        </div>

        {/* Input Durasi Custom jika mode Custom aktif */}
        {timerPresetId === 'custom' && (
          <div
            className={`mb-3 p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
              darkMode
                ? 'bg-zinc-900 border-zinc-800'
                : 'bg-[#FAF8F5] border-stone-200'
            }`}
          >
            <span className="text-[11px] font-bold opacity-80">
              Atur Durasi Fokus (menit):
            </span>
            <div className="flex items-center gap-1.5">
              {[20, 40, 60, 90].map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={timerRunning}
                  onClick={() => onChangeCustomMinutes(m)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-extrabold font-mono-num border ${
                    customFocusMinutes === m
                      ? 'bg-[#0F766E] text-white border-[#0F766E]'
                      : 'border-stone-300 dark:border-zinc-700 opacity-75'
                  }`}
                >
                  {m}m
                </button>
              ))}
              <input
                type="number"
                min={5}
                max={180}
                disabled={timerRunning}
                value={customFocusMinutes}
                onChange={(e) => onChangeCustomMinutes(e.target.value)}
                className={`w-14 px-2 py-1 rounded-lg text-xs font-extrabold font-mono-num text-center border outline-none ${
                  darkMode
                    ? 'bg-zinc-950 border-zinc-700'
                    : 'bg-white border-stone-300'
                }`}
              />
            </div>
          </div>
        )}

        {/* Input Target Sesi (Opsional) */}
        <div className="mb-4">
          <input
            type="text"
            value={sessionGoal}
            onChange={(e) => onChangeSessionGoal(e.target.value)}
            placeholder="Target sesi ini (opsional), misal: Selesaikan 1 kuis Biologi..."
            className={`w-full px-3 py-2 rounded-xl text-[11px] border outline-none focus:border-[#0F766E] ${
              darkMode
                ? 'bg-zinc-900 border-zinc-800 text-zinc-200'
                : 'bg-[#FAF8F5] border-stone-200 text-stone-800'
            }`}
          />
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
            <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={darkMode ? '#27272A' : '#E7E5E4'}
                strokeWidth="8"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={
                  preset.isBreak
                    ? '#D97706'
                    : preset.isStopwatch
                    ? '#2563EB'
                    : '#0F766E'
                }
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold font-mono-num tracking-tight">
                {formattedTime}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-60 mt-0.5">
                {timerRunning
                  ? preset.isStopwatch
                    ? 'Maju'
                    : 'Berjalan'
                  : preset.isBreak
                  ? 'Jeda'
                  : preset.isStopwatch
                  ? 'Flowtime'
                  : 'Siap'}
              </span>
            </div>
          </div>

          <div className="flex-1 space-y-2.5">
            <p className="text-xs opacity-75 leading-relaxed">
              {preset.isBreak
                ? 'Istirahatkan mata sejenak sebelum masuk ke bab pelajaran berikutnya.'
                : preset.isStopwatch
                ? 'Menghitung maju tanpa batas waktu. Tekan "Selesai & Catat" kapan pun kamu selesai belajar.'
                : 'Nyalakan timer lalu buka folder belajarmu untuk mulai sesi fokus.'}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={onToggleTimer}
                className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] shadow-xs active:scale-[0.98] transition inline-flex items-center justify-center gap-1.5"
              >
                {timerRunning ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    Jeda
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    Mulai Fokus
                  </>
                )}
              </button>

              {preset.isStopwatch && stopwatchSeconds >= 60 && (
                <button
                  onClick={onFinishStopwatch}
                  className="py-2.5 px-3 rounded-xl text-xs font-extrabold text-stone-900 bg-[#FEF08A] hover:bg-amber-300 transition"
                >
                  Selesai &amp; Catat
                </button>
              )}

              <button
                onClick={onResetTimer}
                title="Atur Ulang Timer"
                className={`p-2.5 rounded-xl border transition ${
                  darkMode
                    ? 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                    : 'border-stone-200 bg-[#FAF8F5] text-stone-700 hover:bg-stone-100'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Rak Lencana Pencapaian */}
      <div
        className={`rounded-2xl p-5 border shadow-xs ${
          darkMode
            ? 'bg-[#1C1C1F] border-zinc-800'
            : 'bg-white border-stone-200'
        }`}
      >
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold">Lencana Belajar</h2>
              <p className="text-[11px] opacity-65 font-mono-num">
                {unlockedCount}/{badges.length} terbuka
              </p>
            </div>
          </div>

          <button
            onClick={onOpenBadges}
            className="text-xs font-extrabold text-[#0F766E] dark:text-teal-400 hover:underline inline-flex items-center gap-0.5"
          >
            Semua
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {previewBadges.map((b) => {
            const IconComp = b.icon;
            return (
              <button
                key={b.id}
                onClick={onOpenBadges}
                className={`p-2.5 rounded-xl border flex flex-col items-center text-center transition ${
                  b.unlocked
                    ? darkMode
                      ? 'bg-zinc-900 border-[#0F766E]'
                      : 'bg-[#FAF8F5] border-[#0F766E]/50'
                    : darkMode
                    ? 'bg-zinc-900/50 border-zinc-800 opacity-50'
                    : 'bg-stone-50 border-stone-200 opacity-55'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center mb-1.5 ${
                    b.unlocked
                      ? 'bg-[#0F766E] text-white'
                      : darkMode
                      ? 'bg-zinc-800 text-zinc-500'
                      : 'bg-stone-200 text-stone-400'
                  }`}
                >
                  {b.unlocked ? (
                    <IconComp className="w-4 h-4" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" />
                  )}
                </div>
                <span className="text-[10px] font-bold leading-tight line-clamp-2">
                  {b.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   HALAMAN 2A: DAFTAR FOLDER BELAJAR
============================================================================ */
function BelajarListView({
  darkMode,
  folders,
  onOpenFolder,
  onUpdateFolderMeta,
  onRequestDeleteFolder,
  onOpenAddModal,
}) {
  const [editingId, setEditingId] = useState(null);
  const [tempName, setTempName] = useState('');
  const [tempSubject, setTempSubject] = useState('umum');
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('semua');

  const filteredFolders = folders.filter((f) => {
    const matchesSearch = f.title
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());
    const folderSubj = f.subject || 'umum';
    const matchesSubj =
      subjectFilter === 'semua' || folderSubj === subjectFilter;
    return matchesSearch && matchesSubj;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight">Ruang Belajar</h1>
          <p className="text-xs opacity-70">
            Kelola map catatan, multi-sumber, dokumen, dan rekaman materi
          </p>
        </div>

        <button
          onClick={onOpenAddModal}
          aria-label="Tambah Materi"
          className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold shadow-xs active:scale-95 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Materi Baru</span>
        </button>
      </div>

      {folders.length > 0 && (
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul folder catatan..."
              className={`w-full pl-9 pr-8 py-2.5 rounded-xl text-xs border outline-none focus:border-[#0F766E] ${
                darkMode
                  ? 'bg-[#1C1C1F] border-zinc-800'
                  : 'bg-white border-stone-200'
              }`}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 opacity-60 hover:opacity-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              onClick={() => setSubjectFilter('semua')}
              className={`shrink-0 px-3 py-1 rounded-lg text-[11px] font-bold border transition ${
                subjectFilter === 'semua'
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : darkMode
                  ? 'bg-[#1C1C1F] border-zinc-800 text-zinc-400'
                  : 'bg-white border-stone-200 text-stone-600'
              }`}
            >
              Semua ({folders.length})
            </button>
            {SUBJECTS.map((subj) => {
              const active = subjectFilter === subj.id;
              return (
                <button
                  key={subj.id}
                  onClick={() => setSubjectFilter(subj.id)}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1.5 ${
                    active
                      ? darkMode
                        ? subj.pillDark
                        : subj.pillLight
                      : darkMode
                      ? 'bg-[#1C1C1F] border-zinc-800 text-zinc-400'
                      : 'bg-white border-stone-200 text-stone-600'
                  }`}
                >
                  <span
                    style={{ backgroundColor: subj.spine }}
                    className="w-2 h-2 rounded-full"
                  />
                  {subj.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {folders.length === 0 ? (
        <div
          className={`rounded-2xl p-8 text-center border border-dashed ${
            darkMode
              ? 'bg-[#1C1C1F]/70 border-zinc-800'
              : 'bg-white border-stone-300'
          }`}
        >
          <EmptyNotebookIllustration />
          <h3 className="font-extrabold text-sm mb-1">
            Belum Ada Map Belajar
          </h3>
          <p className="text-xs opacity-70 mb-4 max-w-xs mx-auto leading-relaxed">
            Unggah file PDF, Word, Excel, multi-foto catatan, rekam suara guru,
            atau tempel link artikel pelajaranmu untuk mulai belajar.
          </p>
          <button
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59]"
          >
            <Plus className="w-4 h-4" />
            Tambah Materi Pertama
          </button>
        </div>
      ) : filteredFolders.length === 0 ? (
        <div
          className={`rounded-2xl p-6 text-center border ${
            darkMode
              ? 'bg-[#1C1C1F] border-zinc-800'
              : 'bg-white border-stone-200'
          }`}
        >
          <p className="text-xs font-bold">
            Tidak ada folder yang cocok dengan pencarianmu.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSubjectFilter('semua');
            }}
            className="mt-2 text-xs font-bold text-[#0F766E] underline"
          >
            Tampilkan Semua Folder
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredFolders.map((folder) => {
            const subjMeta = getSubjectMeta(folder.subject);
            const formatTag = getFormatBadgeLabel(folder);
            const sourcesCount = getFolderSourcesList(folder).length;

            return (
              <div
                key={folder.id}
                style={{ borderLeftColor: subjMeta.spine, borderLeftWidth: '5px' }}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition ${
                  darkMode
                    ? 'bg-[#1C1C1F] border-zinc-800 hover:border-zinc-700'
                    : 'bg-white border-stone-200 hover:border-stone-300'
                }`}
              >
                <div
                  onClick={() =>
                    editingId !== folder.id && onOpenFolder(folder.id)
                  }
                  className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
                >
                  {folder.imagePreview ? (
                    <img
                      src={folder.imagePreview}
                      alt="Preview"
                      className="w-11 h-11 rounded-xl object-cover shrink-0 ring-1 ring-stone-300 dark:ring-zinc-700"
                    />
                  ) : (
                    <div
                      style={{ backgroundColor: subjMeta.spine }}
                      className="w-11 h-11 rounded-xl text-white flex items-center justify-center shrink-0"
                    >
                      {sourcesCount > 1 ? (
                        <Layers3 className="w-5 h-5" />
                      ) : folder.sourceType === 'audio' ? (
                        <Headphones className="w-5 h-5" />
                      ) : (
                        <FolderOpen className="w-5 h-5" />
                      )}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    {editingId === folder.id ? (
                      <div
                        className="space-y-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={tempName}
                            onChange={(e) => setTempName(e.target.value)}
                            autoFocus
                            className={`w-full px-2.5 py-1 rounded-lg text-xs font-bold border outline-none ${
                              darkMode
                                ? 'bg-zinc-900 border-zinc-700'
                                : 'bg-[#FAF8F5] border-stone-300'
                            }`}
                          />
                          <button
                            onClick={() => {
                              onUpdateFolderMeta(
                                folder.id,
                                tempName,
                                tempSubject
                              );
                              setEditingId(null);
                            }}
                            className="p-1.5 rounded-lg bg-[#0F766E] text-white"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {SUBJECTS.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setTempSubject(s.id)}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                tempSubject === s.id
                                  ? darkMode
                                    ? s.pillDark
                                    : s.pillLight
                                  : 'opacity-60 border-transparent'
                              }`}
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold border ${
                              darkMode ? subjMeta.pillDark : subjMeta.pillLight
                            }`}
                          >
                            {subjMeta.label}
                          </span>
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold font-mono-num ${
                              sourcesCount > 1
                                ? 'bg-[#FEF08A] text-stone-900'
                                : darkMode
                                ? 'bg-zinc-800 text-zinc-300'
                                : 'bg-stone-100 text-stone-700'
                            }`}
                          >
                            {formatTag}
                          </span>
                          <span className="text-[10px] opacity-55">
                            {folder.createdAt}
                          </span>
                        </div>
                        <h3 className="font-extrabold text-sm truncate">
                          {folder.title}
                        </h3>
                        <p className="text-[11px] opacity-60 truncate">
                          {sourcesCount > 1
                            ? `${sourcesCount} sumber materi tergabung`
                            : folder.fileData?.name || 'Catatan Teks'}
                        </p>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => {
                      setEditingId(folder.id);
                      setTempName(folder.title);
                      setTempSubject(folder.subject || 'umum');
                    }}
                    title="Ubah Nama & Mapel"
                    className="p-2 rounded-xl hover:bg-stone-500/10 opacity-75 hover:opacity-100"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onRequestDeleteFolder(folder)}
                    title="Hapus Folder"
                    className="p-2 rounded-xl hover:bg-rose-500/10 text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   HALAMAN 2B: WORKSPACE DI DALAM FOLDER (MULTI-SUMBER + CONTEXT-AWARE AI + TYPING INDICATOR)
============================================================================ */
function FolderWorkspaceView({
  darkMode,
  folder,
  onBack,
  onUpdateFolder,
  onOpenAddSourceToFolder,
  onRecordActivity,
  onQuizCompleted,
  canUseAiQuota,
  onConsumeAiQuota,
  maxAiQuota,
  onShowToast,
}) {
  const [toolTab, setToolTab] = useState('chat');
  const [loading, setLoading] = useState(false);
  const [loadingMode, setLoadingMode] = useState('');
  const [savingPng, setSavingPng] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [folderNameInput, setFolderNameInput] = useState(folder.title);

  const [editingSource, setEditingSource] = useState(false);
  const [sourceDraft, setSourceDraft] = useState(folder.sourceText || '');

  const [ttsState, setTtsState] = useState('idle');
  const [speechRate, setSpeechRate] = useState(1);
  const speechChunksRef = useRef([]);
  const speechIndexRef = useRef(0);
  const speechStoppedRef = useRef(true);

  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [slideIndex, setSlideIndex] = useState(0);

  const chatEndRef = useRef(null);
  const subjMeta = getSubjectMeta(folder.subject);
  const sourcesList = getFolderSourcesList(folder);

  useEffect(() => {
    setSourceDraft(folder.sourceText || '');
    setEditingSource(false);
  }, [folder.id, folder.sourceText]);

  const stopSpeech = () => {
    speechStoppedRef.current = true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setTtsState('idle');
    speechIndexRef.current = 0;
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (toolTab !== 'rangkuman' && ttsState !== 'idle') {
      stopSpeech();
    }
  }, [toolTab]);

  const speakChunkAt = (index, rateOverride) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onShowToast(
        'Audio Tidak Didukung',
        'Browser HP ini belum mendukung pembaca suara otomatis.',
        'error'
      );
      setTtsState('idle');
      return;
    }

    const chunks = speechChunksRef.current;
    if (speechStoppedRef.current || index >= chunks.length) {
      setTtsState('idle');
      speechIndexRef.current = 0;
      return;
    }

    speechIndexRef.current = index;
    const utterance = new SpeechSynthesisUtterance(chunks[index]);
    utterance.lang = 'id-ID';
    utterance.rate = rateOverride || speechRate;

    const voices = window.speechSynthesis.getVoices();
    const idVoice = voices.find((v) => v.lang.toLowerCase().includes('id'));
    if (idVoice) {
      utterance.voice = idVoice;
    }

    utterance.onend = () => {
      if (!speechStoppedRef.current) {
        speakChunkAt(index + 1, rateOverride);
      }
    };

    utterance.onerror = () => {
      if (!speechStoppedRef.current) {
        setTtsState('idle');
      }
    };

    window.speechSynthesis.speak(utterance);
  };

  const handlePlaySummaryAudio = () => {
    if (!folder.summary) return;

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onShowToast(
        'Audio Tidak Didukung',
        'Browser HP ini belum mendukung pembaca suara otomatis.',
        'error'
      );
      return;
    }

    if (ttsState === 'paused') {
      window.speechSynthesis.resume();
      setTtsState('playing');
      return;
    }

    window.speechSynthesis.cancel();
    const cleaned = cleanTextForSpeech(folder.summary);
    const chunks = splitIntoSpeechChunks(cleaned);

    if (chunks.length === 0) return;

    speechChunksRef.current = chunks;
    speechStoppedRef.current = false;
    setTtsState('playing');
    speakChunkAt(0, speechRate);
  };

  const handlePauseSummaryAudio = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
      setTtsState('paused');
    }
  };

  const handleToggleSpeechRate = () => {
    const nextRate = speechRate === 1 ? 1.25 : 1;
    setSpeechRate(nextRate);

    if (ttsState === 'playing') {
      const resumeIndex = speechIndexRef.current;
      window.speechSynthesis.cancel();
      speechStoppedRef.current = false;
      setTimeout(() => {
        speakChunkAt(resumeIndex, nextRate);
      }, 60);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [folder.messages, loading, toolTab]);

  const handleSaveMindMapPng = async () => {
    if (!folder.mindmap || savingPng) return;
    setSavingPng(true);
    try {
      await exportMindMapToPng(folder.mindmap, folder.title, darkMode);
      onShowToast(
        'Mind-Map Tersimpan',
        'Gambar PNG 1080px berhasil diunduh ke galeri.',
        'success'
      );
    } catch {
      onShowToast(
        'Gagal Menyimpan',
        'Tidak dapat mengekspor gambar Mind-Map.',
        'error'
      );
    } finally {
      setSavingPng(false);
    }
  };

  const handleSaveInfographicPng = async () => {
    if (!folder.infographic || savingPng) return;
    setSavingPng(true);
    try {
      await exportInfographicToPng(folder.infographic, folder.title, darkMode);
      onShowToast(
        'Infographic Tersimpan',
        'Poster PNG 1080px berhasil diunduh ke galeri.',
        'success'
      );
    } catch {
      onShowToast(
        'Gagal Menyimpan',
        'Tidak dapat mengekspor gambar Infographic.',
        'error'
      );
    } finally {
      setSavingPng(false);
    }
  };

  const handleShareSummary = () => {
    if (!folder.summary) return;
    const appUrl =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://nation-study.pages.dev';

    shareContent({
      title: `Rangkuman: ${folder.title} — Nation Study`,
      text: `Rangkuman "${folder.title}" (dibuat di Nation Study):\n\n${folder.summary}\n\nBelajar bareng di:`,
      url: appUrl,
      onSuccess: (msg) => onShowToast('Bagikan Rangkuman', msg, 'success'),
      onError: (msg) => onShowToast('Gagal Membagikan', msg, 'error'),
    });
  };

  /* ================= CONTEXT-AWARE AI BUILDER (POIN 3 RENCANA V.2.1) ================= */
  const buildContextAwareSourceText = () => {
    const blocks = [folder.sourceText || ''];

    if (folder.summary) {
      blocks.push(`[KONTEKS RANGKUMAN SAAT INI]:\n${folder.summary}`);
    }

    if (Array.isArray(folder.flashcards) && folder.flashcards.length > 0) {
      const fcPreview = folder.flashcards
        .slice(0, 10)
        .map((c, idx) => `${idx + 1}. Q: ${c.front} | A: ${c.back}`)
        .join('\n');
      blocks.push(`[KONTEKS FLASHCARD SAAT INI]:\n${fcPreview}`);
    }

    if (Array.isArray(folder.quiz) && folder.quiz.length > 0) {
      const quizLines = folder.quiz.map((q, idx) => {
        const chosenIdx = selectedAnswers[idx];
        const statusStr =
          chosenIdx === undefined
            ? 'Belum dijawab'
            : chosenIdx === q.answerIndex
            ? `Dijawab BENAR (${q.options[chosenIdx]})`
            : `Dijawab SALAH oleh siswa (${q.options[chosenIdx]}), jawaban benar: ${
                q.options[q.answerIndex]
              }`;
        return `Soal ${idx + 1}: ${q.question} -> Status: ${statusStr}`;
      });
      blocks.push(
        `[KONTEKS LATIHAN SOAL & HASIL JAWABAN SISWA]:\n${quizLines.join(
          '\n'
        )}`
      );
    }

    return sanitizeSourceText(blocks.filter(Boolean).join('\n\n')).text;
  };

  const callAI = async (mode, customPrompt = '') => {
    if (!canUseAiQuota()) {
      onShowToast(
        'Kuota AI Harian Habis',
        `Batas ${maxAiQuota}x/hari tercapai. Atur mode kuota di Pengaturan atau tunggu reset 00:00.`,
        'error'
      );
      return;
    }

    if (mode === 'rangkuman') stopSpeech();
    setLoading(true);
    setLoadingMode(mode);

    const payloadSourceText =
      mode === 'chat' ? buildContextAwareSourceText() : folder.sourceText;

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          sourceText: payloadSourceText,
          fileData: folder.fileData,
          userPrompt: customPrompt,
          chatHistory: folder.messages,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memproses AI.');
      }

      if (mode === 'rangkuman') {
        onUpdateFolder(() => ({ summary: data.result }));
      } else if (mode === 'flashcard') {
        const parsed = safeParseAiJson(data.result);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          throw new Error('Hasil flashcard kosong. Silakan coba ulang.');
        }
        onUpdateFolder(() => ({ flashcards: parsed }));
        setCardIndex(0);
        setIsFlipped(false);
      } else if (mode === 'kuis') {
        const parsed = safeParseAiJson(data.result);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          throw new Error('Hasil latihan soal kosong. Silakan coba ulang.');
        }
        onUpdateFolder(() => ({ quiz: parsed, quizScored: false }));
        setSelectedAnswers({});
      } else if (mode === 'mindmap') {
        const parsed = safeParseAiJson(data.result);
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Format mind-map tidak valid. Silakan coba ulang.');
        }
        onUpdateFolder(() => ({ mindmap: parsed }));
      } else if (mode === 'slide') {
        const parsed = safeParseAiJson(data.result);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          throw new Error('Hasil slide kosong. Silakan coba ulang.');
        }
        onUpdateFolder(() => ({ slides: parsed }));
        setSlideIndex(0);
      } else if (mode === 'infographic') {
        const parsed = safeParseAiJson(data.result);
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Format infographic tidak valid. Silakan coba ulang.');
        }
        onUpdateFolder(() => ({ infographic: parsed }));
      } else {
        onUpdateFolder((prev) => ({
          messages: [...prev.messages, { role: 'ai', text: data.result }],
        }));
      }

      onConsumeAiQuota();
      onRecordActivity();
    } catch (err) {
      onShowToast('Proses AI Terkendala', err.message, 'error');
    } finally {
      setLoading(false);
      setLoadingMode('');
    }
  };

  const handleSelectQuizOption = (qIdx, optIdx) => {
    const nextAnswers = { ...selectedAnswers, [qIdx]: optIdx };
    setSelectedAnswers(nextAnswers);

    const totalQuestions = folder.quiz?.length || 0;
    if (
      totalQuestions > 0 &&
      !folder.quizScored &&
      Object.keys(nextAnswers).length === totalQuestions
    ) {
      onUpdateFolder(() => ({ quizScored: true }));
      onQuizCompleted();
    }
  };

  const handleSendChat = (e, quickText = '') => {
    if (e) e.preventDefault();
    const rawQ = quickText || chatInput;
    if (!rawQ.trim() || loading) return;
    if (!canUseAiQuota()) {
      onShowToast(
        'Kuota AI Harian Habis',
        `Batas ${maxAiQuota}x/hari tercapai. Pulih otomatis besok pukul 00:00.`,
        'error'
      );
      return;
    }
    const question = rawQ.trim();
    if (!quickText) setChatInput('');
    onUpdateFolder((prev) => ({
      messages: [...prev.messages, { role: 'user', text: question }],
    }));
    callAI('chat', question);
  };

  const handleRemoveSingleSource = (sourceId) => {
    if (sourcesList.length <= 1) {
      onShowToast(
        'Tidak Bisa Dihapus',
        'Minimal harus ada 1 sumber materi di dalam folder.',
        'info'
      );
      return;
    }
    const nextSources = sourcesList.filter((s) => s.id !== sourceId);
    const mergedText = rebuildCombinedSourceText(nextSources);
    onUpdateFolder(() => ({
      sources: nextSources,
      sourceText: mergedText,
    }));
    onShowToast(
      'Sumber Dihapus',
      'Teks gabungan folder telah diperbarui.',
      'info'
    );
  };

  const tools = [
    { id: 'chat', label: 'Chat AI', icon: <Sparkles className="w-3.5 h-3.5" /> },
    {
      id: 'rangkuman',
      label: 'Rangkuman',
      icon: <FileText className="w-3.5 h-3.5" />,
    },
    {
      id: 'flashcard',
      label: 'Flashcard',
      icon: <Layers className="w-3.5 h-3.5" />,
    },
    {
      id: 'kuis',
      label: 'Latihan Soal',
      icon: <HelpCircle className="w-3.5 h-3.5" />,
    },
    {
      id: 'mindmap',
      label: 'Mind-Map',
      icon: <Network className="w-3.5 h-3.5" />,
    },
    {
      id: 'slide',
      label: 'Slide',
      icon: <Presentation className="w-3.5 h-3.5" />,
    },
    {
      id: 'infographic',
      label: 'Infographic',
      icon: <BarChart3 className="w-3.5 h-3.5" />,
    },
    {
      id: 'sumber',
      label: `Sumber (${sourcesList.length})`,
      icon: <BookMarked className="w-3.5 h-3.5" />,
    },
  ];

  const branchColors = [
    'border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E] dark:text-teal-400',
    'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-400',
    'border-amber-600 bg-amber-600/10 text-amber-700 dark:text-amber-400',
    'border-emerald-700 bg-emerald-700/10 text-emerald-700 dark:text-emerald-400',
    'border-rose-600 bg-rose-600/10 text-rose-700 dark:text-rose-400',
  ];

  const safeCardIndex =
    folder.flashcards?.length > 0
      ? Math.min(cardIndex, folder.flashcards.length - 1)
      : 0;
  const safeSlideIndex =
    folder.slides?.length > 0
      ? Math.min(slideIndex, folder.slides.length - 1)
      : 0;

  const quizTotal = folder.quiz?.length || 0;
  const quizAnsweredCount = Object.keys(selectedAnswers).length;
  const quizCorrectCount =
    quizTotal > 0
      ? folder.quiz.reduce(
          (acc, q, idx) =>
            selectedAnswers[idx] === q.answerIndex ? acc + 1 : acc,
          0
        )
      : 0;
  const quizScorePercent =
    quizTotal > 0 ? Math.round((quizCorrectCount / quizTotal) * 100) : 0;

  const hasWrongQuizAnswers =
    quizTotal > 0 &&
    folder.quiz.some(
      (q, idx) =>
        selectedAnswers[idx] !== undefined &&
        selectedAnswers[idx] !== q.answerIndex
    );

  return (
    <div className="space-y-4">
      {/* Header Folder + Tombol + Sumber */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            onClick={() => {
              stopSpeech();
              onBack();
            }}
            className={`p-2 rounded-xl border shrink-0 ${
              darkMode
                ? 'bg-[#1C1C1F] border-zinc-800'
                : 'bg-white border-stone-200'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {isRenaming ? (
            <div className="flex items-center gap-1.5 flex-1">
              <input
                type="text"
                value={folderNameInput}
                onChange={(e) => setFolderNameInput(e.target.value)}
                className={`flex-1 px-3 py-1.5 rounded-xl text-sm font-bold border outline-none ${
                  darkMode
                    ? 'bg-zinc-900 border-zinc-700'
                    : 'bg-white border-stone-300'
                }`}
              />
              <button
                onClick={() => {
                  onUpdateFolder(() => ({
                    title: folderNameInput.trim() || 'New Study',
                  }));
                  setIsRenaming(false);
                }}
                className="p-2 rounded-xl bg-[#0F766E] text-white"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border shrink-0 ${
                  darkMode ? subjMeta.pillDark : subjMeta.pillLight
                }`}
              >
                {subjMeta.label}
              </span>
              <h2 className="font-extrabold text-sm sm:text-base truncate">
                {folder.title}
              </h2>
              <button
                onClick={() => {
                  setFolderNameInput(folder.title);
                  setIsRenaming(true);
                }}
                className="p-1 opacity-70 hover:opacity-100 shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Tombol + Tambah Sumber ke Folder (Multi-Sumber V.2.1) */}
        <button
          onClick={onOpenAddSourceToFolder}
          title="Tambahkan PDF, foto catatan, rekaman suara, atau link ke folder ini"
          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-[11px] font-extrabold bg-[#FEF08A] text-stone-900 hover:bg-amber-300 transition shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Sumber ({sourcesList.length})</span>
        </button>
      </div>

      {/* Bilah Alat AI Geser Samping */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {tools.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setToolTab(t.id);
              if (t.id === 'rangkuman' && !folder.summary && !loading) {
                callAI('rangkuman');
              }
              if (
                t.id === 'flashcard' &&
                (!folder.flashcards || folder.flashcards.length === 0) &&
                !loading
              ) {
                callAI('flashcard');
              }
              if (
                t.id === 'kuis' &&
                (!folder.quiz || folder.quiz.length === 0) &&
                !loading
              ) {
                callAI('kuis');
              }
              if (t.id === 'mindmap' && !folder.mindmap && !loading) {
                callAI('mindmap');
              }
              if (
                t.id === 'slide' &&
                (!folder.slides || folder.slides.length === 0) &&
                !loading
              ) {
                callAI('slide');
              }
              if (t.id === 'infographic' && !folder.infographic && !loading) {
                callAI('infographic');
              }
            }}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              toolTab === t.id
                ? 'bg-[#0F766E] text-white shadow-xs'
                : darkMode
                ? 'bg-[#1C1C1F] border border-zinc-800 text-zinc-300'
                : 'bg-white border border-stone-200 text-stone-700'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* Banner loading hanya untuk generator non-chat (karena Chat AI punya Typing Indicator di dalam gelembung chat) */}
      {loading && loadingMode !== 'chat' && (
        <div
          className={`p-3.5 rounded-xl border text-center text-xs font-bold flex items-center justify-center gap-2 ${
            darkMode
              ? 'bg-[#1C1C1F] border-zinc-700 text-teal-400'
              : 'bg-white border-stone-300 text-[#0F766E]'
          }`}
        >
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Sedang menyusun materi belajarmu...</span>
        </div>
      )}

      {/* TAB 1: CONTEXT-AWARE CHAT AI + ANIMASI TYPING INDICATOR */}
      {toolTab === 'chat' && (
        <div
          className={`rounded-2xl border p-4 flex flex-col h-[55vh] ${
            darkMode
              ? 'bg-[#1C1C1F] border-zinc-800'
              : 'bg-white border-stone-200'
          }`}
        >
          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {folder.messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#0F766E] text-white rounded-br-sm'
                      : darkMode
                      ? 'bg-zinc-900 text-zinc-100 rounded-bl-sm border border-zinc-800'
                      : 'bg-[#FAF8F5] text-stone-800 rounded-bl-sm border border-stone-200'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {/* Animasi 3 Titik Mengetik (Typing Indicator) di Bawah Ruang Chat */}
            {loading && loadingMode === 'chat' && (
              <div className="flex justify-start">
                <div
                  className={`px-4 py-3 rounded-2xl rounded-bl-sm border inline-flex items-center gap-1.5 ${
                    darkMode
                      ? 'bg-zinc-900 border-zinc-800'
                      : 'bg-[#FAF8F5] border-stone-200'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-[#0F766E] typing-dot" />
                  <span className="w-2 h-2 rounded-full bg-[#0F766E] typing-dot" />
                  <span className="w-2 h-2 rounded-full bg-[#0F766E] typing-dot" />
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Saran Prompt Cepat Context-Aware */}
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {hasWrongQuizAnswers && (
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  handleSendChat(
                    null,
                    'Jelaskan ulang soal latihan kuis tadi yang masih saya jawab salah beserta alasannya.'
                  )
                }
                className="shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-extrabold bg-rose-600/12 text-rose-700 dark:text-rose-300 border border-rose-600/30 hover:bg-rose-600/20"
              >
                Bahas Soal Kuis yang Salah
              </button>
            )}
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                handleSendChat(
                  null,
                  'Buatkan 5 poin hafalan paling penting yang sering keluar saat ujian dari materi ini.'
                )
              }
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                darkMode
                  ? 'bg-zinc-900 border-zinc-800 text-zinc-300'
                  : 'bg-[#FAF8F5] border-stone-200 text-stone-700'
              }`}
            >
              5 Poin Wajib Hafal
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                handleSendChat(
                  null,
                  'Uji pemahaman saya dengan 1 pertanyaan lisan singkat dari materi ini.'
                )
              }
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                darkMode
                  ? 'bg-zinc-900 border-zinc-800 text-zinc-300'
                  : 'bg-[#FAF8F5] border-stone-200 text-stone-700'
              }`}
            >
              Uji Pemahaman Saya
            </button>
          </div>

          <form onSubmit={(e) => handleSendChat(e)} className="mt-2 flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Tanya materi, rangkuman, atau bahas soal kuis..."
              className={`flex-1 px-3.5 py-2.5 rounded-xl text-xs border outline-none focus:border-[#0F766E] ${
                darkMode
                  ? 'bg-zinc-900 border-zinc-700'
                  : 'bg-[#FAF8F5] border-stone-300'
              }`}
            />
            <button
              type="submit"
              disabled={loading || !chatInput.trim()}
              className="px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white flex items-center justify-center disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: RANGKUMAN */}
      {toolTab === 'rangkuman' && (
        <div
          className={`rounded-2xl border p-5 space-y-4 ${
            darkMode
              ? 'bg-[#1C1C1F] border-zinc-800'
              : 'bg-white border-stone-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-extrabold text-sm text-[#0F766E] dark:text-teal-400">
              Rangkuman Materi ({sourcesList.length} Sumber)
            </h3>
            <div className="flex items-center gap-2">
              {folder.summary && (
                <button
                  onClick={handleShareSummary}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#0F766E] dark:text-teal-400 bg-[#0F766E]/12"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Bagikan
                </button>
              )}
              <button
                onClick={() => callAI('rangkuman')}
                disabled={loading}
                className="inline-flex items-center gap-1 text-[11px] font-bold opacity-75 hover:opacity-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Ulang
              </button>
            </div>
          </div>

          {folder.summary && (
            <div
              className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                ttsState !== 'idle'
                  ? 'border-[#0F766E] bg-[#0F766E]/10'
                  : darkMode
                  ? 'bg-zinc-900 border-zinc-800'
                  : 'bg-[#FAF8F5] border-stone-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {ttsState === 'playing' ? (
                  <button
                    onClick={handlePauseSummaryAudio}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-stone-950 bg-amber-400 active:scale-95 transition"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    Jeda
                  </button>
                ) : (
                  <button
                    onClick={handlePlaySummaryAudio}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] active:scale-95 transition"
                  >
                    {ttsState === 'paused' ? (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        Lanjut
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        Dengarkan
                      </>
                    )}
                  </button>
                )}

                {ttsState !== 'idle' && (
                  <button
                    onClick={stopSpeech}
                    title="Hentikan Suara"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 bg-rose-500/12 hover:bg-rose-500/20 transition"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    Stop
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {ttsState === 'playing' && (
                  <span className="text-[11px] font-bold text-[#0F766E] dark:text-teal-400">
                    Membacakan...
                  </span>
                )}
                <button
                  onClick={handleToggleSpeechRate}
                  title="Ubah Kecepatan Suara"
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold font-mono-num border transition ${
                    darkMode
                      ? 'bg-zinc-950 border-zinc-700 text-zinc-200'
                      : 'bg-white border-stone-300 text-stone-800'
                  }`}
                >
                  {speechRate}x
                </button>
              </div>
            </div>
          )}

          <div
            className={`p-4 rounded-xl border text-xs whitespace-pre-wrap ${
              darkMode
                ? 'notebook-ruled-dark border-zinc-800 text-zinc-200'
                : 'notebook-ruled-light border-stone-200 text-stone-800'
            }`}
          >
            {folder.summary || 'Belum ada rangkuman. Tekan Ulang.'}
          </div>
        </div>
      )}

      {/* TAB 3: FLASHCARD 3D */}
      {toolTab === 'flashcard' && folder.flashcards?.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="font-mono-num">
              Kartu {safeCardIndex + 1} / {folder.flashcards.length}
            </span>
            <button
              onClick={() => callAI('flashcard')}
              disabled={loading}
              className="text-[#0F766E] dark:text-teal-400 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Kartu Baru
            </button>
          </div>

          <div
            onClick={() => setIsFlipped(!isFlipped)}
            className="perspective-1000 cursor-pointer select-none"
          >
            <div
              className={`preserve-3d grid grid-cols-1 grid-rows-1 min-h-[230px] ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
            >
              <div
                className={`backface-hidden col-start-1 row-start-1 rounded-2xl p-6 border-2 flex flex-col items-center justify-center text-center shadow-xs ${
                  darkMode
                    ? 'bg-[#1C1C1F] border-zinc-800'
                    : 'bg-white border-stone-200'
                }`}
              >
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-[#FEF08A] text-stone-900 mb-3">
                  Pertanyaan • Ketuk untuk Balik
                </span>
                <p className="text-sm sm:text-base font-extrabold leading-relaxed">
                  {folder.flashcards[safeCardIndex]?.front}
                </p>
              </div>

              <div
                className={`backface-hidden rotate-y-180 col-start-1 row-start-1 rounded-2xl p-6 border-2 border-[#0F766E] flex flex-col items-center justify-center text-center shadow-xs ${
                  darkMode ? 'bg-[#132A28]' : 'bg-[#F0FDFA]'
                }`}
              >
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-[#0F766E] text-white mb-3">
                  Jawaban
                </span>
                <p className="text-sm sm:text-base font-bold leading-relaxed">
                  {folder.flashcards[safeCardIndex]?.back}
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => {
                setIsFlipped(false);
                setCardIndex((prev) =>
                  prev > 0 ? prev - 1 : folder.flashcards.length - 1
                );
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold border ${
                darkMode ? 'border-zinc-700' : 'border-stone-300'
              }`}
            >
              Sebelumnya
            </button>
            <button
              onClick={() => {
                setIsFlipped(false);
                setCardIndex((prev) => (prev + 1) % folder.flashcards.length);
              }}
              className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59]"
            >
              Kartu Berikutnya
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: LATIHAN SOAL / KUIS */}
      {toolTab === 'kuis' && folder.quiz?.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold">Latihan Soal Pilihan Ganda</h3>
            <button
              onClick={() => callAI('kuis')}
              disabled={loading}
              className="text-xs font-bold text-[#0F766E] dark:text-teal-400 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Soal Baru
            </button>
          </div>

          {quizTotal > 0 && quizAnsweredCount === quizTotal && (
            <div
              className={`p-4 rounded-2xl border space-y-2.5 ${
                darkMode
                  ? 'bg-[#132A28] border-[#0F766E]'
                  : 'bg-[#F0FDFA] border-[#0F766E]/50'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E] dark:text-teal-400">
                    Hasil Latihan Soal
                  </p>
                  <p className="text-sm font-extrabold font-mono-num mt-0.5">
                    Skor: {quizCorrectCount}/{quizTotal} ({quizScorePercent}%)
                  </p>
                </div>
                <button
                  onClick={() => setSelectedAnswers({})}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] shrink-0"
                >
                  Ulangi Kuis
                </button>
              </div>

              {hasWrongQuizAnswers && (
                <button
                  onClick={() => {
                    setToolTab('chat');
                    handleSendChat(
                      null,
                      'Tolong jelaskan ulang nomor soal kuis tadi yang saya jawab salah dengan bahasa yang mudah dipahami.'
                    );
                  }}
                  className="w-full py-2 rounded-xl text-xs font-extrabold bg-[#FEF08A] text-stone-900 hover:bg-amber-300 transition inline-flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Minta AI Jelaskan Soal yang Salah di Chat
                </button>
              )}
            </div>
          )}

          {folder.quiz.map((q, qIdx) => {
            const chosen = selectedAnswers[qIdx];
            const isAnswered = chosen !== undefined;

            return (
              <div
                key={qIdx}
                className={`p-4 rounded-2xl border space-y-3 ${
                  darkMode
                    ? 'bg-[#1C1C1F] border-zinc-800'
                    : 'bg-white border-stone-200'
                }`}
              >
                <p className="text-xs font-extrabold leading-relaxed">
                  {qIdx + 1}. {q.question}
                </p>

                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    let style = darkMode
                      ? 'bg-zinc-900 border-zinc-800'
                      : 'bg-[#FAF8F5] border-stone-200';

                    if (isAnswered) {
                      if (optIdx === q.answerIndex) {
                        style =
                          'bg-emerald-600/15 border-emerald-600 text-emerald-700 dark:text-emerald-400 font-bold';
                      } else if (optIdx === chosen) {
                        style =
                          'bg-rose-600/15 border-rose-600 text-rose-700 dark:text-rose-400 font-bold';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        disabled={isAnswered}
                        onClick={() => handleSelectQuizOption(qIdx, optIdx)}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition ${style}`}
                      >
                        <span>{opt}</span>
                        {isAnswered && optIdx === q.answerIndex && (
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                        )}
                        {isAnswered &&
                          optIdx === chosen &&
                          optIdx !== q.answerIndex && (
                            <XCircle className="w-4 h-4 shrink-0 text-rose-600" />
                          )}
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <div
                    className={`p-3 rounded-xl text-[11px] leading-relaxed border ${
                      darkMode
                        ? 'bg-zinc-900 border-zinc-700 text-zinc-300'
                        : 'bg-amber-50 border-amber-200 text-stone-800'
                    }`}
                  >
                    <strong>Pembahasan:</strong> {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 5: MIND-MAP */}
      {toolTab === 'mindmap' && folder.mindmap && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold">Peta Konsep (Mind-Map)</h3>
            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveMindMapPng}
                disabled={savingPng}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] shadow-xs active:scale-95 transition disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {savingPng ? 'Menyimpan...' : 'Simpan PNG'}
              </button>
              <button
                onClick={() => callAI('mindmap')}
                disabled={loading}
                className="px-2.5 py-1.5 rounded-xl text-xs font-bold border border-stone-300 dark:border-zinc-700 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Ulang
              </button>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#0F766E] text-white text-center shadow-xs">
            <span className="inline-block px-2 py-0.5 rounded bg-[#FEF08A] text-stone-900 text-[10px] uppercase tracking-wider font-extrabold">
              Topik Utama
            </span>
            <h4 className="text-base font-extrabold mt-1.5">
              {folder.mindmap.centralTopic}
            </h4>
          </div>

          <div className="relative pl-4 border-l-2 border-[#0F766E]/40 space-y-3">
            {Array.isArray(folder.mindmap.branches) &&
              folder.mindmap.branches.map((branch, idx) => {
                const badgeStyle = branchColors[idx % branchColors.length];
                return (
                  <div
                    key={idx}
                    className={`relative p-4 rounded-2xl border ${
                      darkMode
                        ? 'bg-[#1C1C1F] border-zinc-800'
                        : 'bg-white border-stone-200'
                    }`}
                  >
                    <span className="absolute -left-[21px] top-5 w-3 h-3 rounded-full bg-[#0F766E] ring-4 ring-[#0F766E]/20" />
                    <div className="flex items-center gap-2 mb-2.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-extrabold ${badgeStyle}`}
                      >
                        Cabang {idx + 1}
                      </span>
                      <h5 className="text-xs sm:text-sm font-extrabold">
                        {branch.title}
                      </h5>
                    </div>

                    <div className="space-y-1.5 pl-1">
                      {Array.isArray(branch.items) &&
                        branch.items.map((item, iIdx) => (
                          <div
                            key={iIdx}
                            className={`flex items-start gap-2 text-xs px-3 py-2 rounded-xl ${
                              darkMode ? 'bg-zinc-900' : 'bg-[#FAF8F5]'
                            }`}
                          >
                            <span className="text-[#0F766E] font-bold">•</span>
                            <span className="leading-relaxed">{item}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 6: SLIDE PRESENTASI */}
      {toolTab === 'slide' && folder.slides?.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="font-mono-num">
              Slide {safeSlideIndex + 1} / {folder.slides.length}
            </span>
            <button
              onClick={() => callAI('slide')}
              disabled={loading}
              className="text-[#0F766E] dark:text-teal-400 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Slide Baru
            </button>
          </div>

          <div
            className={`rounded-2xl border overflow-hidden shadow-xs ${
              darkMode
                ? 'bg-[#1C1C1F] border-zinc-800'
                : 'bg-white border-stone-200'
            }`}
          >
            <div className="h-1.5 bg-[#0F766E]" />
            <div className="p-5 sm:p-6 min-h-[250px] flex flex-col justify-between space-y-4">
              <div>
                <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-[#FEF08A] text-stone-900 mb-2">
                  Slide {safeSlideIndex + 1}
                </span>
                <h4 className="text-base sm:text-lg font-extrabold leading-snug mb-3">
                  {folder.slides[safeSlideIndex]?.title}
                </h4>
                <ul className="space-y-2">
                  {folder.slides[safeSlideIndex]?.points?.map((pt, pIdx) => (
                    <li
                      key={pIdx}
                      className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#0F766E]/15 text-[#0F766E] dark:text-teal-400 text-[11px] font-bold font-mono-num flex items-center justify-center shrink-0 mt-0.5">
                        {pIdx + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {folder.slides[safeSlideIndex]?.note && (
                <div
                  className={`p-3 rounded-xl text-[11px] leading-relaxed flex items-start gap-2 border ${
                    darkMode
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-300'
                      : 'bg-[#FAF8F5] border-stone-200 text-stone-700'
                  }`}
                >
                  <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>{folder.slides[safeSlideIndex].note}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() =>
                setSlideIndex((prev) =>
                  prev > 0 ? prev - 1 : folder.slides.length - 1
                )
              }
              className={`inline-flex items-center justify-center gap-1 px-4 py-2.5 rounded-xl text-xs font-bold border ${
                darkMode ? 'border-zinc-700' : 'border-stone-300'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              Mundur
            </button>

            <div className="flex items-center gap-1.5">
              {folder.slides.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setSlideIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === safeSlideIndex
                      ? 'w-5 bg-[#0F766E]'
                      : 'w-2 bg-stone-400/40'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={() =>
                setSlideIndex((prev) => (prev + 1) % folder.slides.length)
              }
              className="inline-flex items-center justify-center gap-1 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59]"
            >
              Lanjut
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 7: INFOGRAPHIC */}
      {toolTab === 'infographic' && folder.infographic && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold">Poster Infographic</h3>
            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveInfographicPng}
                disabled={savingPng}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59] shadow-xs active:scale-95 transition disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {savingPng ? 'Menyimpan...' : 'Simpan PNG'}
              </button>
              <button
                onClick={() => callAI('infographic')}
                disabled={loading}
                className="px-2.5 py-1.5 rounded-xl text-xs font-bold border border-stone-300 dark:border-zinc-700 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Ulang
              </button>
            </div>
          </div>

          <div
            className={`rounded-2xl border overflow-hidden shadow-xs ${
              darkMode
                ? 'bg-[#1C1C1F] border-zinc-800'
                : 'bg-white border-stone-200'
            }`}
          >
            <div className="p-5 bg-[#0F766E] text-white text-center">
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-md bg-[#FEF08A] text-stone-900 mb-2">
                NATION STUDY • INFOGRAPHIC
              </span>
              <h4 className="text-lg font-extrabold leading-snug">
                {folder.infographic.headline}
              </h4>
              {folder.infographic.subtitle && (
                <p className="text-xs text-white/90 mt-1">
                  {folder.infographic.subtitle}
                </p>
              )}
            </div>

            <div className="p-5 space-y-5">
              {Array.isArray(folder.infographic.highlights) &&
                folder.infographic.highlights.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {folder.infographic.highlights.map((hl, idx) => (
                      <div
                        key={idx}
                        className={`p-3.5 rounded-xl border ${
                          darkMode
                            ? 'bg-zinc-900 border-zinc-800'
                            : 'bg-[#FAF8F5] border-stone-200'
                        }`}
                      >
                        <p className="text-[11px] font-extrabold text-[#0F766E] dark:text-teal-400 uppercase mb-1">
                          {hl.label}
                        </p>
                        <p className="text-xs leading-relaxed">{hl.value}</p>
                      </div>
                    ))}
                  </div>
                )}

              {Array.isArray(folder.infographic.steps) &&
                folder.infographic.steps.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E] dark:text-teal-400">
                      Poin Utama &amp; Alur Materi
                    </p>
                    {folder.infographic.steps.map((st, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <div className="w-7 h-7 rounded-lg bg-stone-900 text-[#FEF08A] text-xs font-extrabold font-mono-num flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </div>
                        <div
                          className={`flex-1 p-3 rounded-xl ${
                            darkMode ? 'bg-zinc-900' : 'bg-[#FAF8F5]'
                          }`}
                        >
                          <p className="text-xs font-extrabold">{st.title}</p>
                          <p className="text-[11px] opacity-80 mt-0.5 leading-relaxed">
                            {st.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

              {folder.infographic.takeaway && (
                <div
                  className={`p-4 rounded-xl border ${
                    darkMode
                      ? 'bg-amber-500/10 border-amber-500/30'
                      : 'bg-amber-50 border-amber-200'
                  }`}
                >
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-1">
                    Intisari Wajib Hafal
                  </p>
                  <p className="text-xs font-bold leading-relaxed">
                    {folder.infographic.takeaway}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 8: MULTI-SUMBER MATERI DI DALAM FOLDER (FASE 2.1) */}
      {toolTab === 'sumber' && (
        <div
          className={`rounded-2xl border p-5 space-y-4 ${
            darkMode
              ? 'bg-[#1C1C1F] border-zinc-800'
              : 'bg-white border-stone-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-extrabold text-sm text-[#0F766E] dark:text-teal-400">
                Daftar Sumber Materi ({sourcesList.length})
              </h3>
              <p className="text-[11px] opacity-65 font-mono-num">
                Total gabungan:{' '}
                {(folder.sourceText || '').length.toLocaleString('id-ID')}{' '}
                karakter
              </p>
            </div>
            <button
              onClick={onOpenAddSourceToFolder}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59]"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Sumber
            </button>
          </div>

          {/* Daftar Kartu Setiap Sumber yang Digabungkan */}
          <div className="space-y-2">
            {sourcesList.map((src, idx) => (
              <div
                key={src.id || idx}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 ${
                  darkMode
                    ? 'bg-zinc-900 border-zinc-800'
                    : 'bg-[#FAF8F5] border-stone-200'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-[#0F766E]/15 text-[#0F766E] dark:text-teal-400 font-mono-num">
                      {src.format || 'TEKS'}
                    </span>
                    <span className="text-[10px] opacity-55 font-mono-num">
                      {(src.text || '').length.toLocaleString('id-ID')} karakter
                    </span>
                  </div>
                  <p className="text-xs font-bold truncate">{src.name}</p>
                </div>

                {sourcesList.length > 1 && (
                  <button
                    onClick={() => handleRemoveSingleSource(src.id)}
                    title="Hapus sumber ini"
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-500/10 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Editor Teks Gabungan */}
          <div className="pt-2 border-t border-stone-200 dark:border-zinc-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold">
                Teks Gabungan Otak AI
              </span>
              {!editingSource ? (
                <button
                  onClick={() => {
                    setSourceDraft(folder.sourceText || '');
                    setEditingSource(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#0F766E]/12 text-[#0F766E] dark:text-teal-400"
                >
                  <Pencil className="w-3 h-3" />
                  Edit Teks
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setEditingSource(false)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-stone-300 dark:border-zinc-700"
                  >
                    Batal
                  </button>
                  <button
                    onClick={() => {
                      const { text: safeText } = sanitizeSourceText(sourceDraft);
                      onUpdateFolder(() => ({ sourceText: safeText }));
                      setEditingSource(false);
                      onShowToast(
                        'Sumber Diperbarui',
                        'Perubahan teks materi telah disimpan.',
                        'success'
                      );
                    }}
                    className="px-3 py-1 rounded-lg text-[11px] font-bold text-white bg-[#0F766E]"
                  >
                    Simpan
                  </button>
                </div>
              )}
            </div>

            {editingSource ? (
              <textarea
                rows={9}
                value={sourceDraft}
                onChange={(e) => setSourceDraft(e.target.value)}
                className={`w-full p-3.5 rounded-xl text-xs leading-relaxed border outline-none focus:border-[#0F766E] ${
                  darkMode
                    ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
                    : 'bg-[#FAF8F5] border-stone-300 text-stone-900'
                }`}
              />
            ) : (
              <div
                className={`p-4 rounded-xl border text-xs leading-relaxed max-h-[42vh] overflow-y-auto whitespace-pre-wrap ${
                  darkMode
                    ? 'bg-zinc-900 border-zinc-800 text-zinc-300'
                    : 'bg-[#FAF8F5] border-stone-200 text-stone-700'
                }`}
              >
                {folder.sourceText || 'Tidak ada teks sumber tersimpan.'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   MODAL CROPPER FOTO PROFIL 1:1 (PAN & ZOOM LINGKARAN - POIN 7 RENCANA V.2.1)
============================================================================ */
function AvatarCropperModal({ darkMode, rawDataUrl, onCancel, onConfirmCrop }) {
  const [zoom, setZoom] = useState(1.1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [imgDimensions, setImgDimensions] = useState({ w: 200, h: 200 });
  const dragStartRef = useRef(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      setImgDimensions({ w: img.width || 200, h: img.height || 200 });
    };
    img.src = rawDataUrl;
  }, [rawDataUrl]);

  const previewSize = 200;
  const minSide = Math.min(imgDimensions.w, imgDimensions.h);
  const baseScale = previewSize / minSide;
  const renderedW = imgDimensions.w * baseScale;
  const renderedH = imgDimensions.h * baseScale;

  const handlePointerDown = (e) => {
    dragStartRef.current = {
      startX: e.clientX - offsetX,
      startY: e.clientY - offsetY,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragStartRef.current) return;
    const maxPan = 90 * zoom;
    const nextX = Math.max(
      -maxPan,
      Math.min(maxPan, e.clientX - dragStartRef.current.startX)
    );
    const nextY = Math.max(
      -maxPan,
      Math.min(maxPan, e.clientY - dragStartRef.current.startY)
    );
    setOffsetX(nextX);
    setOffsetY(nextY);
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const handleApplyCrop = () => {
    const img = new Image();
    img.onload = () => {
      const outSize = 240;
      const ratio = outSize / previewSize;
      const canvas = document.createElement('canvas');
      canvas.width = outSize;
      canvas.height = outSize;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#0F766E';
      ctx.fillRect(0, 0, outSize, outSize);

      ctx.save();
      ctx.translate(
        outSize / 2 + offsetX * ratio,
        outSize / 2 + offsetY * ratio
      );
      ctx.scale(zoom, zoom);
      const drawW = renderedW * ratio;
      const drawH = renderedH * ratio;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
      onConfirmCrop(croppedDataUrl);
    };
    img.src = rawDataUrl;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className={`w-full max-w-sm rounded-2xl p-5 shadow-2xl border space-y-4 ${
          darkMode
            ? 'bg-[#1C1C1F] border-zinc-800'
            : 'bg-white border-stone-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-sm">Sesuaikan Foto Profil 1:1</h3>
            <p className="text-[11px] opacity-65">
              Geser posisi wajah &amp; atur perbesaran
            </p>
          </div>
          <button
            onClick={onCancel}
            className="p-1.5 rounded-full hover:bg-stone-500/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Bingkai Lingkaran Interaktif */}
        <div className="flex flex-col items-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            style={{ width: previewSize, height: previewSize }}
            className="relative rounded-full overflow-hidden ring-4 ring-[#0F766E] bg-stone-900 cursor-grab active:cursor-grabbing touch-none select-none flex items-center justify-center"
          >
            <img
              src={rawDataUrl}
              alt="Crop Preview"
              draggable={false}
              style={{
                width: renderedW,
                height: renderedH,
                maxWidth: 'none',
                transform: `translate(${offsetX}px, ${offsetY}px) scale(${zoom})`,
              }}
              className="pointer-events-none"
            />
          </div>

          <p className="text-[10px] opacity-65 mt-2 inline-flex items-center gap-1">
            <Move className="w-3 h-3" />
            Seret foto di dalam lingkaran untuk menggeser
          </p>
        </div>

        {/* Kontrol Zoom */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="inline-flex items-center gap-1">
              <ZoomOut className="w-3.5 h-3.5" />
              Perbesar (Zoom)
            </span>
            <span className="font-mono-num">{Math.round(zoom * 100)}%</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="1"
              max="2.6"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="w-full accent-[#0F766E]"
            />
            <ZoomIn className="w-4 h-4 opacity-70 shrink-0" />
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold border ${
              darkMode ? 'border-zinc-700' : 'border-stone-300'
            }`}
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleApplyCrop}
            className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59]"
          >
            Simpan Foto
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   HALAMAN 3: PROFIL, CROPPER 1:1, STATISTIK, KOLEKSI LENCANA, BANTUAN & BAGIKAN
============================================================================ */
function ProfilView({
  darkMode,
  profile,
  setProfile,
  streakData,
  stats,
  folderCount,
  badges,
  onOpenHelp,
  onShareApp,
  onShowToast,
}) {
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name);
  const [bioInput, setBioInput] = useState(profile.bio);
  const [cropperSourceUrl, setCropperSourceUrl] = useState('');

  const handleAvatarSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCropperSourceUrl(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div className="space-y-4">
      {cropperSourceUrl && (
        <AvatarCropperModal
          darkMode={darkMode}
          rawDataUrl={cropperSourceUrl}
          onCancel={() => setCropperSourceUrl('')}
          onConfirmCrop={(croppedDataUrl) => {
            setProfile((prev) => ({ ...prev, avatar: croppedDataUrl }));
            setCropperSourceUrl('');
            if (onShowToast) {
              onShowToast(
                'Foto Profil Diperbarui',
                'Foto lingkaran 1:1 berhasil disimpan.',
                'success'
              );
            }
          }}
        />
      )}

      <div
        className={`rounded-2xl p-6 border text-center relative overflow-hidden ${
          darkMode
            ? 'bg-[#1C1C1F] border-zinc-800'
            : 'bg-white border-stone-200'
        }`}
      >
        <div className="relative w-22 h-22 mx-auto mb-3">
          {profile.avatar ? (
            <img
              src={profile.avatar}
              alt="Foto Profil"
              className="w-22 h-22 rounded-full object-cover ring-3 ring-[#0F766E]/40 mx-auto"
            />
          ) : (
            <div className="w-22 h-22 mx-auto rounded-full bg-[#0F766E] text-white text-3xl font-extrabold flex items-center justify-center ring-3 ring-[#0F766E]/25">
              {profile.name.charAt(0).toUpperCase()}
            </div>
          )}

          <label
            title="Unggah & Pangkas Foto Profil 1:1"
            className="cursor-pointer absolute bottom-0 right-1/2 translate-x-10 w-8 h-8 rounded-full bg-stone-900 text-white flex items-center justify-center shadow-md hover:bg-stone-800 transition overflow-hidden"
          >
            <Camera className="w-4 h-4 pointer-events-none" />
            <input
              type="file"
              accept="image/*"
              onChange={handleAvatarSelect}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </label>
        </div>

        {editing ? (
          <div className="space-y-3 text-left max-w-xs mx-auto">
            <div>
              <label className="text-[11px] font-bold">Nama Pengguna</label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className={`w-full mt-1 px-3 py-2 rounded-xl text-sm border outline-none ${
                  darkMode
                    ? 'bg-zinc-900 border-zinc-700'
                    : 'bg-[#FAF8F5] border-stone-300'
                }`}
              />
            </div>
            <div>
              <label className="text-[11px] font-bold">Bio</label>
              <textarea
                rows={2}
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                className={`w-full mt-1 px-3 py-2 rounded-xl text-xs border outline-none ${
                  darkMode
                    ? 'bg-zinc-900 border-zinc-700'
                    : 'bg-[#FAF8F5] border-stone-300'
                }`}
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setEditing(false)}
                className="flex-1 py-2 rounded-xl text-xs font-bold border border-stone-400/30"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  setProfile((prev) => ({
                    ...prev,
                    name: nameInput.trim() || 'Pelajar Hebat',
                    bio: bioInput.trim(),
                  }));
                  setEditing(false);
                }}
                className="flex-1 py-2 rounded-xl text-xs font-bold text-white bg-[#0F766E] hover:bg-[#115E59]"
              >
                Simpan Profil
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="text-lg font-extrabold">{profile.name}</h2>
            <p className="text-xs opacity-70 mt-1 max-w-xs mx-auto leading-relaxed">
              {profile.bio}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
              <button
                onClick={() => {
                  setNameInput(profile.name);
                  setBioInput(profile.bio);
                  setEditing(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0F766E]/12 text-[#0F766E] dark:text-teal-400"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Profil
              </button>
              <button
                onClick={onShareApp}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border ${
                  darkMode
                    ? 'border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                    : 'border-stone-200 text-stone-700 hover:bg-stone-100'
                }`}
              >
                <Share2 className="w-3.5 h-3.5 text-[#0F766E]" />
                Bagikan App
              </button>
              <button
                onClick={onOpenHelp}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border ${
                  darkMode
                    ? 'border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                    : 'border-stone-200 text-stone-700 hover:bg-stone-100'
                }`}
              >
                <MessageSquarePlus className="w-3.5 h-3.5 text-amber-500" />
                Bantuan &amp; Bug
              </button>
            </div>
          </>
        )}
      </div>

      {/* Ringkasan Statistik Belajar */}
      <div className="grid grid-cols-2 gap-3">
        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 ${
            darkMode
              ? 'bg-[#1C1C1F] border-zinc-800'
              : 'bg-white border-stone-200'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <p className="text-base font-extrabold font-mono-num">
              {streakData.count} Hari
            </p>
            <p className="text-[11px] opacity-65">Streak Belajar</p>
          </div>
        </div>

        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 ${
            darkMode
              ? 'bg-[#1C1C1F] border-zinc-800'
              : 'bg-white border-stone-200'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-[#0F766E]/15 text-[#0F766E] dark:text-teal-400 flex items-center justify-center shrink-0">
            <Timer className="w-5 h-5" />
          </div>
          <div>
            <p className="text-base font-extrabold font-mono-num">
              {stats.focusMinutes || 0}m
            </p>
            <p className="text-[11px] opacity-65">Total Fokus</p>
          </div>
        </div>

        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 ${
            darkMode
              ? 'bg-[#1C1C1F] border-zinc-800'
              : 'bg-white border-stone-200'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-blue-600/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <FolderOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-base font-extrabold font-mono-num">
              {folderCount}
            </p>
            <p className="text-[11px] opacity-65">Folder Materi</p>
          </div>
        </div>

        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 ${
            darkMode
              ? 'bg-[#1C1C1F] border-zinc-800'
              : 'bg-white border-stone-200'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-600/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-base font-extrabold font-mono-num">
              {stats.quizzesCompleted || 0}
            </p>
            <p className="text-[11px] opacity-65">Kuis Selesai</p>
          </div>
        </div>
      </div>

      {/* Koleksi Lengkap 8 Lencana Pencapaian */}
      <div
        className={`rounded-2xl p-5 border space-y-3.5 ${
          darkMode
            ? 'bg-[#1C1C1F] border-zinc-800'
            : 'bg-white border-stone-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold">Koleksi Lencana Belajar</h3>
            <p className="text-[11px] opacity-65">
              Raih lencana dengan rutin belajar dan menggunakan timer fokus
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold font-mono-num bg-[#FEF08A] text-stone-900">
            {unlockedCount}/{badges.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {badges.map((b) => {
            const IconComp = b.icon;
            const pct = Math.min(100, Math.round((b.current / b.target) * 100));

            return (
              <div
                key={b.id}
                className={`p-3.5 rounded-xl border transition ${
                  b.unlocked
                    ? darkMode
                      ? 'bg-zinc-900 border-[#0F766E]'
                      : 'bg-[#FAF8F5] border-[#0F766E]/60'
                    : darkMode
                    ? 'bg-zinc-900/50 border-zinc-800 opacity-70'
                    : 'bg-stone-50 border-stone-200 opacity-75'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      b.unlocked
                        ? 'bg-[#0F766E] text-white'
                        : darkMode
                        ? 'bg-zinc-800 text-zinc-500'
                        : 'bg-stone-200 text-stone-500'
                    }`}
                  >
                    {b.unlocked ? (
                      <IconComp className="w-5 h-5" />
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="text-xs font-extrabold truncate">
                        {b.title}
                      </h4>
                      {b.unlocked && (
                        <span className="text-[10px] font-extrabold text-[#0F766E] dark:text-teal-400 shrink-0">
                          Tercapai
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] opacity-70 leading-snug mt-0.5">
                      {b.desc}
                    </p>

                    <div className="mt-2">
                      <div className="flex justify-between text-[10px] font-bold opacity-70 mb-1 font-mono-num">
                        <span>Progres</span>
                        <span>
                          {b.current}/{b.target} {b.unit}
                        </span>
                      </div>
                      <div
                        className={`h-1.5 rounded-full overflow-hidden ${
                          darkMode ? 'bg-zinc-800' : 'bg-stone-200'
                        }`}
                      >
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full rounded-full transition-all duration-500 ${
                            b.unlocked ? 'bg-[#0F766E]' : 'bg-stone-400'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
