import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Home,
  User,
  Plus,
  Trash2,
  FileText,
  Image,
  Mic,
  Square,
  Globe,
  Send,
  Sparkles,
  Brain,
  Layers,
  HelpCircle,
  CheckCircle2,
  XCircle,
  Sun,
  Moon,
  Settings,
  Clock,
  Play,
  Pause,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  Upload,
  FolderPlus,
  Folder,
  MessageSquare,
  AlertTriangle,
  X,
  Camera,
  ZoomIn,
  ZoomOut,
  Check,
  Edit3,
  Target,
  Award,
  Bug,
  RefreshCw,
  FileSpreadsheet,
  Presentation,
  Music,
  Info,
} from 'lucide-react';

const STORAGE_KEYS = {
  FOLDERS: 'nation_study_folders_v2',
  LEGACY_FOLDERS: 'nation_study_folders',
  PROFILE: 'nation_study_profile_v2',
  THEME: 'nation_study_theme',
  FOCUS_STATS: 'nation_study_focus_v2',
  FEEDBACKS: 'nation_study_feedbacks_v2',
};

const SUBJECT_OPTIONS = [
  'Umum',
  'IPA / Sains',
  'Matematika',
  'IPS / Sejarah',
  'Bahasa',
  'Informatika',
];

const TIMER_PRESETS = [
  { id: 'pomodoro', label: 'Pomodoro', focusMin: 25, breakMin: 5, desc: '25m fokus • 5m istirahat' },
  { id: 'deep', label: 'Deep Work', focusMin: 50, breakMin: 10, desc: '50m fokus • 10m istirahat' },
  { id: 'sprint', label: 'Quick Sprint', focusMin: 15, breakMin: 3, desc: '15m fokus • 3m istirahat' },
  { id: 'custom', label: 'Custom', focusMin: 30, breakMin: 5, desc: 'Atur menit bebas' },
  { id: 'stopwatch', label: 'Flowtime', focusMin: 0, breakMin: 0, desc: 'Hitung maju tanpa batas' },
];

const FAQ_ITEMS = [
  {
    q: 'Bagaimana cara menggabungkan beberapa materi dalam satu folder?',
    a: 'Buka folder belajarmu, pilih tab "Sumber", lalu tekan tombol "+ Tambah Sumber". Kamu bisa menambahkan beberapa foto catatan sekaligus, dokumen PDF/Word/PPT, rekaman suara langsung, maupun tautan artikel web ke dalam satu folder yang sama.',
  },
  {
    q: 'Apakah Chat AI terhubung dengan hasil Kuis dan Rangkuman?',
    a: 'Ya. Setiap kali kamu membuat Rangkuman, Flashcard, atau mengerjakan Kuis di suatu folder, Chat AI otomatis membaca hasilnya. Kamu bisa meminta AI menjelaskan ulang soal kuis yang dijawab salah.',
  },
  {
    q: 'Bagaimana cara mengatur posisi foto profil agar pas di tengah?',
    a: 'Buka tab Profil, ketuk ikon kamera pada avatar, pilih foto dari perangkatmu, lalu geser posisi foto dan atur zoom di dalam bingkai lingkaran sebelum menekan Simpan Foto.',
  },
  {
    q: 'Apakah data folder dan waktu fokus tersimpan aman?',
    a: 'Seluruh folder materi, hasil alat belajar, dan catatan menit fokus tersimpan otomatis di penyimpanan browser perangkatmu. Fitur sinkronisasi akun cloud akan hadir di pembaruan berikutnya.',
  },
];

function formatSeconds(totalSeconds) {
  const mins = Math.floor(Math.abs(totalSeconds) / 60);
  const secs = Math.abs(totalSeconds) % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error(`Gagal membaca file ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Gagal membaca teks ${file.name}`));
    reader.readAsText(file);
  });
}

function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Gagal membaca buffer ${file.name}`));
    reader.readAsArrayBuffer(file);
  });
}

async function extractDocumentText(file) {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  if (ext === 'txt' || ext === 'md' || ext === 'csv' || ext === 'json') {
    return await readFileAsText(file);
  }

  if (ext === 'pdf') {
    const pdfjsLib = await import(
      'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/+esm'
    );
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs';
    const arrayBuffer = await readFileAsArrayBuffer(file);
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pages = [];
    const maxPages = Math.min(pdf.numPages, 35);
    for (let i = 1; i <= maxPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item) => item.str).join(' ');
      if (pageText.trim()) pages.push(`[Halaman ${i}]\n${pageText.trim()}`);
    }
    const joined = pages.join('\n\n');
    if (!joined.trim()) {
      throw new Error(
        `PDF "${file.name}" berupa hasil scan gambar. Unggah halaman tersebut sebagai Foto Catatan agar dibaca AI.`
      );
    }
    return joined;
  }

  if (ext === 'docx') {
    const mammothMod = await import(
      'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/+esm'
    );
    const mammoth = mammothMod.default || mammothMod;
    const arrayBuffer = await readFileAsArrayBuffer(file);
    const res = await mammoth.extractRawText({ arrayBuffer });
    if (!res?.value?.trim()) {
      throw new Error(`Dokumen Word "${file.name}" tidak memiliki teks terbaca.`);
    }
    return res.value.trim();
  }

  if (ext === 'xlsx' || ext === 'xls') {
    const XLSX = await import(
      'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/+esm'
    );
    const arrayBuffer = await readFileAsArrayBuffer(file);
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    const sheetsText = workbook.SheetNames.map((sheetName) => {
      const csv = XLSX.utils.sheet_to_csv(workbook.Sheets[sheetName]);
      return `[Sheet: ${sheetName}]\n${csv}`;
    }).join('\n\n');
    if (!sheetsText.trim()) {
      throw new Error(`Spreadsheet "${file.name}" kosong.`);
    }
    return sheetsText.trim();
  }

  if (ext === 'pptx') {
    const JSZipMod = await import(
      'https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm'
    );
    const JSZip = JSZipMod.default || JSZipMod;
    const arrayBuffer = await readFileAsArrayBuffer(file);
    const zip = await JSZip.loadAsync(arrayBuffer);
    const slideFiles = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
      .sort((a, b) => {
        const numA = parseInt(a.match(/\d+/)?.[0] || '0', 10);
        const numB = parseInt(b.match(/\d+/)?.[0] || '0', 10);
        return numA - numB;
      });

    const slidesText = [];
    for (let i = 0; i < slideFiles.length; i++) {
      const xml = await zip.files[slideFiles[i]].async('string');
      const matches = Array.from(xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g));
      const text = matches.map((m) => m[1]).join(' ').trim();
      if (text) slidesText.push(`[Slide ${i + 1}]\n${text}`);
    }
    if (slidesText.length === 0) {
      throw new Error(`Presentasi "${file.name}" tidak berisi teks terbaca.`);
    }
    return slidesText.join('\n\n');
  }

  throw new Error(`Format file ".${ext}" belum didukung.`);
}

function getCombinedFolderText(folder) {
  if (!folder || !Array.isArray(folder.sources) || folder.sources.length === 0) {
    return '';
  }
  return folder.sources
    .map(
      (src, idx) =>
        `=== SUMBER ${idx + 1}: ${src.name} (${src.mimeLabel || src.type}) ===\n${src.content}`
    )
    .join('\n\n');
}

function migrateLegacyFolders() {
  try {
    const current = localStorage.getItem(STORAGE_KEYS.FOLDERS);
    if (current) {
      const parsed = JSON.parse(current);
      if (Array.isArray(parsed)) return parsed;
    }

    const legacy = localStorage.getItem(STORAGE_KEYS.LEGACY_FOLDERS);
    if (legacy) {
      const parsedLegacy = JSON.parse(legacy);
      if (Array.isArray(parsedLegacy)) {
        const migrated = parsedLegacy.map((item) => ({
          id: item.id || `fld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: item.title || item.name || 'Folder Materi',
          subject: item.subject || 'Umum',
          createdAt: item.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          sources: Array.isArray(item.sources)
            ? item.sources
            : item.content
            ? [
                {
                  id: `src-${Date.now()}`,
                  name: item.fileName || 'Catatan Utama',
                  type: 'text',
                  mimeLabel: 'Materi V.1',
                  content: String(item.content),
                  createdAt: item.createdAt || new Date().toISOString(),
                },
              ]
            : [],
          studyTools: item.studyTools || {
            rangkuman: null,
            flashcard: null,
            kuis: null,
            quizProgress: null,
            mindmap: null,
            slide: null,
            infographic: null,
          },
          chatHistory: Array.isArray(item.chatHistory) ? item.chatHistory : [],
        }));
        localStorage.setItem(STORAGE_KEYS.FOLDERS, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch {
    // Abaikan error storage rusak
  }
  return [];
}

function ProfileCropperModal({ isOpen, imageSrc, onClose, onSave, darkMode }) {
  const [zoom, setZoom] = useState(1.2);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [imgMeta, setImgMeta] = useState({ width: 300, height: 300 });
  const imgRef = useRef(null);

  useEffect(() => {
    if (imageSrc) {
      setZoom(1.2);
      setOffset({ x: 0, y: 0 });
    }
  }, [imageSrc]);

  if (!isOpen || !imageSrc) return null;

  const handlePointerDown = (e) => {
    e.preventDefault();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    setDragging(true);
    setDragStart({ x: clientX - offset.x, y: clientY - offset.y });
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    setOffset({
      x: clientX - dragStart.x,
      y: clientY - dragStart.y,
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleConfirmCrop = () => {
    const img = imgRef.current;
    if (!img) return;

    const outputSize = 256;
    const previewSize = 240;
    const canvas = document.createElement('canvas');
    canvas.width = outputSize;
    canvas.height = outputSize;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, outputSize, outputSize);

    const naturalW = img.naturalWidth || imgMeta.width;
    const naturalH = img.naturalHeight || imgMeta.height;
    const baseScale = Math.max(previewSize / naturalW, previewSize / naturalH);
    const ratio = outputSize / previewSize;

    const drawW = naturalW * baseScale * zoom * ratio;
    const drawH = naturalH * baseScale * zoom * ratio;
    const drawX = (outputSize - drawW) / 2 + offset.x * ratio;
    const drawY = (outputSize - drawH) / 2 + offset.y * ratio;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
    onSave(croppedDataUrl);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl ${
          darkMode
            ? 'border-zinc-800 bg-[#121716] text-zinc-100'
            : 'border-zinc-200 bg-white text-zinc-900'
        }`}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">Selaraskan Foto Profil</h3>
            <p className="text-xs opacity-70">
              Geser posisi dan atur zoom agar pas di lingkaran
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 opacity-70 hover:bg-zinc-500/15 hover:opacity-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          onMouseDown={handlePointerDown}
          onMouseMove={handlePointerMove}
          onMouseUp={handlePointerUp}
          onMouseLeave={handlePointerUp}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerUp}
          className="relative mx-auto my-4 h-60 w-60 cursor-grab touch-none overflow-hidden rounded-2xl bg-zinc-950 select-none active:cursor-grabbing"
        >
          <img
            ref={imgRef}
            src={imageSrc}
            alt="Pratinjau Crop"
            onLoad={(e) =>
              setImgMeta({
                width: e.currentTarget.naturalWidth,
                height: e.currentTarget.naturalHeight,
              })
            }
            draggable={false}
            style={{
              transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
              left: '50%',
              top: '50%',
              minWidth: '100%',
              minHeight: '100%',
              objectFit: 'cover',
            }}
            className="pointer-events-none absolute max-w-none"
          />
          <div
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-teal-400"
            style={{ boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.55)' }}
          />
        </div>

        <div className="mb-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.8, +(z - 0.15).toFixed(2)))}
            className="rounded-lg border border-zinc-600/30 p-2 hover:bg-zinc-500/10"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <input
            type="range"
            min="0.8"
            max="3"
            step="0.05"
            value={zoom}
            onChange={(e) => setZoom(parseFloat(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer accent-teal-500"
          />
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, +(z + 0.15).toFixed(2)))}
            className="rounded-lg border border-zinc-600/30 p-2 hover:bg-zinc-500/10"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setZoom(1.2);
              setOffset({ x: 0, y: 0 });
            }}
            className="rounded-xl border border-zinc-600/30 px-3 py-2.5 text-xs font-medium hover:bg-zinc-500/10"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleConfirmCrop}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-500"
          >
            <Check className="h-4 w-4" />
            Simpan Foto
          </button>
        </div>
      </div>
    </div>
  );
}

function AddSourceModal({
  isOpen,
  onClose,
  onSourcesAdded,
  darkMode,
  existingFolderTitle,
  onError,
}) {
  const [sourceTab, setSourceTab] = useState('file');
  const [folderTitle, setFolderTitle] = useState('');
  const [folderSubject, setFolderSubject] = useState('Umum');
  const [manualTitle, setManualTitle] = useState('');
  const [manualText, setManualText] = useState('');
  const [articleUrl, setArticleUrl] = useState('');
  const [processingStatus, setProcessingStatus] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setProcessingStatus('');
      setManualTitle('');
      setManualText('');
      setArticleUrl('');
      setFolderTitle('');
      if (isRecording && mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
        setIsRecording(false);
      }
    }
  }, [isOpen]);

  useEffect(() => {
    if (isRecording) {
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } else {
      clearInterval(recordTimerRef.current);
    }
    return () => clearInterval(recordTimerRef.current);
  }, [isRecording]);

  if (!isOpen) return null;

  const isAddingToExisting = Boolean(existingFolderTitle);

  const validateNewFolderTitle = () => {
    if (!isAddingToExisting && !folderTitle.trim()) {
      onError('Tuliskan nama folder materi terlebih dahulu.');
      return false;
    }
    return true;
  };

  const handleFilesSelected = async (e) => {
    const fileList = Array.from(e.target.files || []);
    if (fileList.length === 0) return;
    if (!validateNewFolderTitle()) {
      e.target.value = '';
      return;
    }

    const addedSources = [];
    try {
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const mime = file.type.toLowerCase();
        const ext = file.name.split('.').pop()?.toLowerCase() || '';

        if (mime.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
          setProcessingStatus(
            `Membaca foto catatan (${i + 1}/${fileList.length}): ${file.name}...`
          );
          const base64 = await readFileAsBase64(file);
          const res = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: 'extract_media',
              fileData: {
                mimeType: mime || 'image/jpeg',
                base64,
              },
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || `Gagal membaca foto ${file.name}`);

          addedSources.push({
            id: `src-${Date.now()}-${i}`,
            name: file.name,
            type: 'image',
            mimeLabel: 'Foto Catatan',
            content: data.result,
            createdAt: new Date().toISOString(),
          });
        } else if (
          mime.startsWith('audio/') ||
          ['mp3', 'wav', 'm4a', 'ogg', 'webm'].includes(ext)
        ) {
          setProcessingStatus(
            `Mentranskrip audio (${i + 1}/${fileList.length}): ${file.name}...`
          );
          const base64 = await readFileAsBase64(file);
          const res = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: 'extract_media',
              fileData: {
                mimeType: mime || 'audio/mpeg',
                base64,
              },
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || `Gagal transkrip ${file.name}`);

          addedSources.push({
            id: `src-${Date.now()}-${i}`,
            name: file.name,
            type: 'audio',
            mimeLabel: 'Audio MP3',
            content: data.result,
            createdAt: new Date().toISOString(),
          });
        } else {
          setProcessingStatus(
            `Mengekstrak dokumen (${i + 1}/${fileList.length}): ${file.name}...`
          );
          const text = await extractDocumentText(file);
          addedSources.push({
            id: `src-${Date.now()}-${i}`,
            name: file.name,
            type: 'file',
            mimeLabel: ext.toUpperCase() || 'Dokumen',
            content: text,
            createdAt: new Date().toISOString(),
          });
        }
      }

      if (addedSources.length > 0) {
        onSourcesAdded({
          folderTitle: folderTitle.trim(),
          folderSubject,
          sources: addedSources,
        });
        onClose();
      }
    } catch (err) {
      onError(err?.message || 'Gagal memproses file yang dipilih.');
    } finally {
      setProcessingStatus('');
      e.target.value = '';
    }
  };

  const startVoiceRecording = async () => {
    if (!validateNewFolderTitle()) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      setRecordSeconds(0);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size < 500) {
          onError('Rekaman suara terlalu singkat.');
          return;
        }

        try {
          setProcessingStatus('Mentranskrip rekaman suara dengan AI Whisper...');
          const fileObj = new File([blob], 'rekaman-suara.webm', {
            type: blob.type || 'audio/webm',
          });
          const base64 = await readFileAsBase64(fileObj);
          const res = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: 'extract_media',
              fileData: {
                mimeType: blob.type || 'audio/webm',
                base64,
              },
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Gagal mentranskrip rekaman suara.');

          const nowLabel = new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          });
          onSourcesAdded({
            folderTitle: folderTitle.trim(),
            folderSubject,
            sources: [
              {
                id: `src-${Date.now()}`,
                name: `Rekaman Suara (${nowLabel})`,
                type: 'voice',
                mimeLabel: 'Rekam Mic',
                content: data.result,
                createdAt: new Date().toISOString(),
              },
            ],
          });
          onClose();
        } catch (err) {
          onError(err?.message || 'Gagal memproses rekaman suara.');
        } finally {
          setProcessingStatus('');
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      onError(
        'Izin mikrofon ditolak atau perangkat tidak memiliki mikrofon aktif.'
      );
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleAddUrlSource = async (e) => {
    e.preventDefault();
    if (!validateNewFolderTitle()) return;
    if (!articleUrl.trim()) {
      onError('Masukkan tautan artikel terlebih dahulu.');
      return;
    }

    try {
      setProcessingStatus('Mengambil isi artikel dari tautan web...');
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'extract_url',
          url: articleUrl.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengambil isi tautan.');

      onSourcesAdded({
        folderTitle: folderTitle.trim(),
        folderSubject,
        sources: [
          {
            id: `src-${Date.now()}`,
            name: data.title || articleUrl.trim(),
            type: 'url',
            mimeLabel: 'Artikel Web',
            content: data.result,
            createdAt: new Date().toISOString(),
          },
        ],
      });
      onClose();
    } catch (err) {
      onError(err?.message || 'Gagal mengambil teks dari tautan web.');
    } finally {
      setProcessingStatus('');
    }
  };

  const handleAddManualText = (e) => {
    e.preventDefault();
    if (!validateNewFolderTitle()) return;
    if (!manualText.trim()) {
      onError('Isi catatan tidak boleh kosong.');
      return;
    }

    onSourcesAdded({
      folderTitle: folderTitle.trim(),
      folderSubject,
      sources: [
        {
          id: `src-${Date.now()}`,
          name: manualTitle.trim() || 'Catatan Teks',
          type: 'text',
          mimeLabel: 'Catatan Teks',
          content: manualText.trim(),
          createdAt: new Date().toISOString(),
        },
      ],
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        className={`max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border p-5 shadow-2xl sm:rounded-2xl ${
          darkMode
            ? 'border-zinc-800 bg-[#121716] text-zinc-100'
            : 'border-zinc-200 bg-white text-zinc-900'
        }`}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">
              {isAddingToExisting
                ? `Tambah Sumber ke "${existingFolderTitle}"`
                : 'Buat Folder Materi Baru'}
            </h3>
            <p className="text-xs opacity-70">
              Gabungkan file dokumen, multi-foto catatan, rekaman suara, atau link web
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={Boolean(processingStatus)}
            className="rounded-xl p-2 opacity-70 hover:bg-zinc-500/15 hover:opacity-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isAddingToExisting && (
          <div className="mb-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-80">
                Nama Folder Materi
              </label>
              <input
                type="text"
                value={folderTitle}
                onChange={(e) => setFolderTitle(e.target.value)}
                placeholder="Contoh: Biologi Bab 3 - Sistem Gerak"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 ${
                  darkMode
                    ? 'border-zinc-800 bg-zinc-900/80 text-white'
                    : 'border-zinc-300 bg-zinc-50 text-zinc-900'
                }`}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold opacity-80">
                Kategori Mata Pelajaran
              </label>
              <div className="flex flex-wrap gap-1.5">
                {SUBJECT_OPTIONS.map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setFolderSubject(subj)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      folderSubject === subj
                        ? 'bg-teal-600 text-white'
                        : darkMode
                        ? 'bg-zinc-800/90 text-zinc-300 hover:bg-zinc-800'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    {subj}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="mb-4 grid grid-cols-4 gap-1.5 rounded-xl bg-zinc-500/10 p-1">
          {[
            { id: 'file', label: 'File/Foto', icon: Upload },
            { id: 'mic', label: 'Rekam Mic', icon: Mic },
            { id: 'url', label: 'Link Web', icon: Globe },
            { id: 'text', label: 'Teks', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                disabled={Boolean(processingStatus)}
                onClick={() => setSourceTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-semibold transition ${
                  sourceTab === tab.id
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {processingStatus ? (
          <div className="my-6 flex flex-col items-center justify-center rounded-2xl border border-teal-500/30 bg-teal-500/10 p-6 text-center">
            <RefreshCw className="mb-2.5 h-7 w-7 animate-spin text-teal-400" />
            <p className="text-sm font-semibold text-teal-300">
              {processingStatus}
            </p>
            <p className="mt-1 text-xs opacity-70">
              Mohon tunggu sebentar hingga AI selesai membaca materi...
            </p>
          </div>
        ) : (
          <>
            {sourceTab === 'file' && (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.docx,.xlsx,.xls,.pptx,.txt,.md,.jpg,.jpeg,.png,.webp,.mp3,.wav,.m4a,.ogg"
                  onChange={handleFilesSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                    darkMode
                      ? 'border-zinc-700 bg-zinc-900/50 hover:border-teal-500'
                      : 'border-zinc-300 bg-zinc-50 hover:border-teal-500'
                  }`}
                >
                  <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-400">
                    <Upload className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-bold">
                    Pilih File atau Banyak Foto Sekaligus
                  </p>
                  <p className="mt-1 text-xs opacity-70">
                    PDF, Word (DOCX), Excel (XLSX), PPTX, TXT, MD, Audio MP3, dan Multi-Foto Catatan (JPG/PNG)
                  </p>
                  <span className="mt-3 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white">
                    Jelajahi Perangkat
                  </span>
                </button>
              </div>
            )}

            {sourceTab === 'mic' && (
              <div className="flex flex-col items-center rounded-2xl border border-zinc-700/40 bg-zinc-500/5 p-6 text-center">
                <div
                  className={`mb-3 flex h-16 w-16 items-center justify-center rounded-full transition ${
                    isRecording
                      ? 'animate-pulse bg-rose-500/20 text-rose-400 ring-4 ring-rose-500/20'
                      : 'bg-teal-500/15 text-teal-400'
                  }`}
                >
                  <Mic className="h-8 w-8" />
                </div>
                <p className="font-mono text-2xl font-bold">
                  {formatSeconds(recordSeconds)}
                </p>
                <p className="mt-1 text-xs opacity-75">
                  {isRecording
                    ? 'Sedang merekam penjelasan guru atau catatan suaramu...'
                    : 'Rekam suara langsung untuk otomatis diubah menjadi teks materi'}
                </p>

                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startVoiceRecording}
                    className="mt-4 flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-500"
                  >
                    <Mic className="h-4 w-4" />
                    Mulai Rekam Suara
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopVoiceRecording}
                    className="mt-4 flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
                  >
                    <Square className="h-4 w-4" />
                    Hentikan & Transkrip
                  </button>
                )}
              </div>
            )}

            {sourceTab === 'url' && (
              <form onSubmit={handleAddUrlSource} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold opacity-80">
                    Tautan Artikel / Materi Web
                  </label>
                  <input
                    type="url"
                    value={articleUrl}
                    onChange={(e) => setArticleUrl(e.target.value)}
                    placeholder="https://id.wikipedia.org/wiki/Fotosintesis"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 ${
                      darkMode
                        ? 'border-zinc-800 bg-zinc-900/80 text-white'
                        : 'border-zinc-300 bg-zinc-50 text-zinc-900'
                    }`}
                  />
                </div>
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-500"
                >
                  <Globe className="h-4 w-4" />
                  Ambil Materi dari Link
                </button>
              </form>
            )}

            {sourceTab === 'text' && (
              <form onSubmit={handleAddManualText} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold opacity-80">
                    Judul Catatan
                  </label>
                  <input
                    type="text"
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    placeholder="Contoh: Rumus Cepat Fisika"
                    className={`w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-teal-500 ${
                      darkMode
                        ? 'border-zinc-800 bg-zinc-900/80 text-white'
                        : 'border-zinc-300 bg-zinc-50 text-zinc-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold opacity-80">
                    Isi Materi / Catatan
                  </label>
                  <textarea
                    rows={5}
                    value={manualText}
                    onChange={(e) => setManualText(e.target.value)}
                    placeholder="Tempel atau ketik materi pelajaran di sini..."
                    className={`w-full rounded-xl border p-3 text-sm outline-none focus:border-teal-500 ${
                      darkMode
                        ? 'border-zinc-800 bg-zinc-900/80 text-white'
                        : 'border-zinc-300 bg-zinc-50 text-zinc-900'
                    }`}
                  />
                </div>
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-500"
                >
                  <Plus className="h-4 w-4" />
                  Simpan Sumber Catatan
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    return saved ? saved === 'dark' : true;
  });

  const [activeNav, setActiveNav] = useState('belajar');
  const [folders, setFolders] = useState(() => migrateLegacyFolders());
  const [selectedFolderId, setSelectedFolderId] = useState(null);
  const [activeStudyTab, setActiveStudyTab] = useState('sumber');

  const [profile, setProfile] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROFILE) || 'null');
      return (
        saved || {
          name: 'FAUZI',
          bio: 'Pelajar • Fokus & Konsisten',
          avatar: null,
        }
      );
    } catch {
      return { name: 'FAUZI', bio: 'Pelajar • Fokus & Konsisten', avatar: null };
    }
  });

  const [focusStats, setFocusStats] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem(STORAGE_KEYS.FOCUS_STATS) || 'null') || {
          totalMinutes: 0,
          sessionsCompleted: 0,
        }
      );
    } catch {
      return { totalMinutes: 0, sessionsCompleted: 0 };
    }
  });

  const [feedbackList, setFeedbackList] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.FEEDBACKS) || '[]');
    } catch {
      return [];
    }
  });

  // Error Toast
  const [errorToast, setErrorToast] = useState(null);

  // Modals
  const [showAddSourceModal, setShowAddSourceModal] = useState(false);
  const [addSourceToCurrentFolder, setAddSourceToCurrentFolder] = useState(false);
  const [showFaqModal, setShowFaqModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Profile Editing & Cropper
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState(profile.name);
  const [editBio, setEditBio] = useState(profile.bio);
  const [cropperImageSrc, setCropperImageSrc] = useState(null);
  const avatarInputRef = useRef(null);

  // Timer Fokus States
  const [selectedPresetId, setSelectedPresetId] = useState('pomodoro');
  const [customFocusMin, setCustomFocusMin] = useState(30);
  const [customBreakMin, setCustomBreakMin] = useState(5);
  const [sessionGoal, setSessionGoal] = useState('');
  const [timerPhase, setTimerPhase] = useState('focus'); // 'focus' | 'break'
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Folder Study Tool States
  const [generatingTool, setGeneratingTool] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [isChatTyping, setIsChatTyping] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [previewSourceId, setPreviewSourceId] = useState(null);

  // FAQ Feedback States
  const [feedbackCategory, setFeedbackCategory] = useState('Bug / Error');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [isSendingFeedback, setIsSendingFeedback] = useState(false);

  const chatBottomRef = useRef(null);

  const activeFolder = folders.find((f) => f.id === selectedFolderId) || null;

  // Sync LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.FOLDERS, JSON.stringify(folders));
  }, [folders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.THEME, darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.FOCUS_STATS, JSON.stringify(focusStats));
  }, [focusStats]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.FEEDBACKS, JSON.stringify(feedbackList));
  }, [feedbackList]);

  useEffect(() => {
    if (activeStudyTab === 'chat') {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeFolder?.chatHistory, isChatTyping, activeStudyTab]);

  // Timer Effect
  useEffect(() => {
    if (!isTimerRunning) return;

    const interval = setInterval(() => {
      if (selectedPresetId === 'stopwatch') {
        setStopwatchSeconds((prev) => prev + 1);
      } else {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            if (timerPhase === 'focus') {
              const preset = TIMER_PRESETS.find((p) => p.id === selectedPresetId);
              const completedMins =
                selectedPresetId === 'custom'
                  ? customFocusMin
                  : preset?.focusMin || 25;
              setFocusStats((st) => ({
                totalMinutes: st.totalMinutes + completedMins,
                sessionsCompleted: st.sessionsCompleted + 1,
              }));
              const breakMins =
                selectedPresetId === 'custom'
                  ? customBreakMin
                  : preset?.breakMin || 5;
              setTimerPhase('break');
              return breakMins * 60;
            } else {
              const preset = TIMER_PRESETS.find((p) => p.id === selectedPresetId);
              const focusMins =
                selectedPresetId === 'custom'
                  ? customFocusMin
                  : preset?.focusMin || 25;
              setTimerPhase('focus');
              return focusMins * 60;
            }
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [
    isTimerRunning,
    selectedPresetId,
    timerPhase,
    customFocusMin,
    customBreakMin,
  ]);

  const handleSelectTimerPreset = (presetId) => {
    setIsTimerRunning(false);
    setSelectedPresetId(presetId);
    setTimerPhase('focus');
    if (presetId === 'stopwatch') {
      setStopwatchSeconds(0);
    } else if (presetId === 'custom') {
      setSecondsLeft(Math.max(1, customFocusMin) * 60);
    } else {
      const preset = TIMER_PRESETS.find((p) => p.id === presetId);
      setSecondsLeft((preset?.focusMin || 25) * 60);
    }
  };

  const handleFinishStopwatch = () => {
    const mins = Math.max(1, Math.round(stopwatchSeconds / 60));
    setIsTimerRunning(false);
    setStopwatchSeconds(0);
    setFocusStats((st) => ({
      totalMinutes: st.totalMinutes + mins,
      sessionsCompleted: st.sessionsCompleted + 1,
    }));
  };

  const updateFolder = (folderId, updaterFn) => {
    setFolders((prev) =>
      prev.map((f) => {
        if (f.id !== folderId) return f;
        const updated = updaterFn(f);
        return { ...updated, updatedAt: new Date().toISOString() };
      })
    );
  };

  const handleSourcesAdded = ({ folderTitle, folderSubject, sources }) => {
    if (addSourceToCurrentFolder && activeFolder) {
      updateFolder(activeFolder.id, (f) => ({
        ...f,
        sources: [...f.sources, ...sources],
      }));
    } else {
      const newFolder = {
        id: `fld-${Date.now()}`,
        title: folderTitle,
        subject: folderSubject,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        sources,
        studyTools: {
          rangkuman: null,
          flashcard: null,
          kuis: null,
          quizProgress: null,
          mindmap: null,
          slide: null,
          infographic: null,
        },
        chatHistory: [],
      };
      setFolders((prev) => [newFolder, ...prev]);
      setSelectedFolderId(newFolder.id);
      setActiveStudyTab('sumber');
    }
  };

  const handleDeleteSource = (sourceId) => {
    if (!activeFolder) return;
    if (activeFolder.sources.length <= 1) {
      setErrorToast('Minimal harus ada 1 sumber materi di dalam folder.');
      return;
    }
    updateFolder(activeFolder.id, (f) => ({
      ...f,
      sources: f.sources.filter((s) => s.id !== sourceId),
    }));
  };

  const handleDeleteFolder = (folderId, e) => {
    e?.stopPropagation();
    setFolders((prev) => prev.filter((f) => f.id !== folderId));
    if (selectedFolderId === folderId) {
      setSelectedFolderId(null);
    }
  };

  const buildFolderStudyContext = (folder) => {
    if (!folder) return null;
    const tools = folder.studyTools || {};
    let quizInfo = null;

    if (Array.isArray(tools.kuis) && tools.quizProgress?.answers) {
      const answers = tools.quizProgress.answers;
      const wrongItems = [];
      let correctCount = 0;

      tools.kuis.forEach((q, idx) => {
        const chosen = answers[idx];
        if (chosen !== undefined) {
          if (chosen === q.answerIndex) {
            correctCount++;
          } else {
            wrongItems.push({
              question: q.question,
              userAnswer: q.options[chosen] || 'Tidak dijawab',
              correctAnswer: q.options[q.answerIndex] || '',
              explanation: q.explanation,
            });
          }
        }
      });

      quizInfo = {
        score: correctCount,
        total: tools.kuis.length,
        wrongItems,
      };
    }

    return {
      sourceNames: folder.sources.map((s) => s.name),
      summary: tools.rangkuman || null,
      flashcards: tools.flashcard || [],
      quizInfo,
      mindmapTopic: tools.mindmap?.centralTopic || null,
      infographicHeadline: tools.infographic?.headline || null,
    };
  };

  const handleGenerateStudyTool = async (mode) => {
    if (!activeFolder) return;
    const combinedText = getCombinedFolderText(activeFolder);
    if (!combinedText.trim()) {
      setErrorToast('Tambahkan sumber materi terlebih dahulu sebelum memproses AI.');
      return;
    }

    try {
      setGeneratingTool(mode);
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          sourceText: combinedText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memproses permintaan AI.');
      }

      const parsedResult =
        mode === 'rangkuman' ? data.result : JSON.parse(data.result);

      updateFolder(activeFolder.id, (f) => ({
        ...f,
        studyTools: {
          ...f.studyTools,
          [mode]: parsedResult,
          ...(mode === 'kuis' ? { quizProgress: { answers: {} } } : {}),
        },
      }));

      if (mode === 'flashcard') {
        setCardIndex(0);
        setIsCardFlipped(false);
      }
      if (mode === 'slide') {
        setSlideIndex(0);
      }
    } catch (err) {
      setErrorToast(err?.message || 'Terjadi kendala saat membuat materi AI.');
    } finally {
      setGeneratingTool('');
    }
  };

  const handleSendChatMessage = async (customPromptText = null) => {
    if (!activeFolder || isChatTyping) return;
    const textToSend = (customPromptText ?? chatInput).trim();
    if (!textToSend) return;

    const combinedText = getCombinedFolderText(activeFolder);
    if (!combinedText.trim()) {
      setErrorToast('Folder ini belum memiliki sumber materi.');
      return;
    }

    const userMsg = {
      id: `msg-${Date.now()}`,
      role: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    const updatedHistory = [...(activeFolder.chatHistory || []), userMsg];
    updateFolder(activeFolder.id, (f) => ({
      ...f,
      chatHistory: updatedHistory,
    }));
    setChatInput('');
    setIsChatTyping(true);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'chat',
          sourceText: combinedText,
          userPrompt: textToSend,
          chatHistory: updatedHistory.slice(-8),
          studyContext: buildFolderStudyContext(activeFolder),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI tidak merespons pesan.');
      }

      const aiMsg = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        text: data.result,
        timestamp: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      updateFolder(activeFolder.id, (f) => ({
        ...f,
        chatHistory: [...(f.chatHistory || []), aiMsg],
      }));
    } catch (err) {
      setErrorToast(err?.message || 'Gagal mengirim pesan ke Tutor AI.');
    } finally {
      setIsChatTyping(false);
    }
  };

  const handleSelectQuizOption = (questionIdx, optionIdx) => {
    if (!activeFolder) return;
    updateFolder(activeFolder.id, (f) => {
      const prevAnswers = f.studyTools?.quizProgress?.answers || {};
      if (prevAnswers[questionIdx] !== undefined) return f;
      return {
        ...f,
        studyTools: {
          ...f.studyTools,
          quizProgress: {
            answers: {
              ...prevAnswers,
              [questionIdx]: optionIdx,
            },
          },
        },
      };
    });
  };

  const handleDiscussWrongQuizInChat = () => {
    if (!activeFolder) return;
    setActiveStudyTab('chat');
    handleSendChatMessage(
      'Tolong jelaskan ulang soal latihan kuis yang tadi saya jawab salah beserta alasan mengapa jawaban benarnya seperti itu.'
    );
  };

  const handleAvatarFilePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCropperImageSrc(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!feedbackMessage.trim()) {
      setErrorToast('Tuliskan bug, masalah, atau saranmu terlebih dahulu.');
      return;
    }

    setIsSendingFeedback(true);
    const entry = {
      id: `FB-${Date.now().toString().slice(-6)}`,
      category: feedbackCategory,
      message: feedbackMessage.trim(),
      userName: profile.name,
      deviceInfo: navigator.userAgent.slice(0, 100),
      createdAt: new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    try {
      await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'feedback',
          feedbackData: entry,
        }),
      });
    } catch {
      // Tetap simpan secara lokal meski offline
    } finally {
      setFeedbackList((prev) => [entry, ...prev]);
      setFeedbackMessage('');
      setIsSendingFeedback(false);
    }
  };

  const renderSourceBadgeIcon = (type) => {
    switch (type) {
      case 'image':
        return <Image className="h-4 w-4 text-amber-400" />;
      case 'audio':
      case 'voice':
        return <Music className="h-4 w-4 text-purple-400" />;
      case 'url':
        return <Globe className="h-4 w-4 text-sky-400" />;
      default:
        return <FileText className="h-4 w-4 text-teal-400" />;
    }
  };

  return (
    <div
      className={`min-h-screen pb-24 transition-colors duration-200 ${
        darkMode
          ? 'bg-[#0c100f] text-zinc-100'
          : 'bg-zinc-50 text-zinc-900'
      }`}
    >
      {/* Top Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          darkMode
            ? 'border-zinc-800/80 bg-[#0c100f]/90'
            : 'border-zinc-200 bg-white/90'
        }`}
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setActiveNav('profil')}
              className="flex items-center gap-2 rounded-full pr-2 transition hover:opacity-85"
            >
              {profile.avatar ? (
                <img
                  src={profile.avatar}
                  alt={profile.name}
                  className="h-8 w-8 rounded-full border border-teal-500/50 object-cover"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                  {profile.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <span className="max-w-[82px] truncate text-xs font-bold tracking-wide uppercase">
                {profile.name}
              </span>
            </button>

            <div className="h-4 w-[1px] bg-zinc-700/40" />

            <div className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-teal-500" />
              <span className="text-base font-extrabold tracking-tight">
                Nation Study
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowFaqModal(true)}
              title="Bantuan & Laporan Bug"
              className={`rounded-xl p-2 transition ${
                darkMode ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
              }`}
            >
              <HelpCircle className="h-5 w-5 opacity-80" />
            </button>
            <button
              onClick={() => setDarkMode((d) => !d)}
              title="Ubah Tema"
              className={`rounded-xl p-2 transition ${
                darkMode ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
              }`}
            >
              {darkMode ? (
                <Sun className="h-5 w-5 text-amber-400" />
              ) : (
                <Moon className="h-5 w-5 text-zinc-700" />
              )}
            </button>
            <button
              onClick={() => setShowSettingsModal(true)}
              title="Pengaturan"
              className={`rounded-xl p-2 transition ${
                darkMode ? 'hover:bg-zinc-800' : 'hover:bg-zinc-100'
              }`}
            >
              <Settings className="h-5 w-5 opacity-80" />
            </button>
          </div>
        </div>

        <div
          className={`border-t px-4 py-1.5 text-center text-[11px] font-medium ${
            darkMode
              ? 'border-zinc-800/80 bg-zinc-900/60 text-zinc-400'
              : 'border-zinc-200/80 bg-zinc-100/80 text-zinc-600'
          }`}
        >
          V.2.1 • Multi-Sumber Materi, Multi-Foto Catatan, Rekam Mic & Tutor AI Terintegrasi
        </div>
      </header>

      {/* Error Toast */}
      {errorToast && (
        <div className="mx-auto mt-3 max-w-2xl px-4">
          <div className="flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-950/80 p-3.5 text-rose-100 shadow-lg">
            <div className="mt-0.5 rounded-lg bg-rose-500/20 p-1.5 text-rose-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div className="flex-1 text-xs">
              <p className="font-bold text-rose-200">Proses AI Terkendala</p>
              <p className="mt-0.5 leading-relaxed opacity-90">{errorToast}</p>
            </div>
            <button
              onClick={() => setErrorToast(null)}
              className="rounded-lg p-1 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-2xl px-4 pt-4">
        {/* ================= TAB: BELAJAR ================= */}
        {activeNav === 'belajar' && !activeFolder && (
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h1 className="text-xl font-extrabold">Folder Belajarmu</h1>
                <p className="text-xs opacity-70">
                  Gabungkan dokumen, foto, dan suara dalam satu ruang belajar
                </p>
              </div>
              <button
                onClick={() => {
                  setAddSourceToCurrentFolder(false);
                  setShowAddSourceModal(true);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-md shadow-teal-950/30 hover:bg-teal-500"
              >
                <FolderPlus className="h-4 w-4" />
                Folder Baru
              </button>
            </div>

            {folders.length === 0 ? (
              <div
                className={`mt-8 flex flex-col items-center rounded-3xl border border-dashed p-8 text-center ${
                  darkMode
                    ? 'border-zinc-800 bg-zinc-900/40'
                    : 'border-zinc-300 bg-white'
                }`}
              >
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-400">
                  <FolderPlus className="h-7 w-7" />
                </div>
                <h2 className="text-base font-bold">Belum Ada Folder Materi</h2>
                <p className="mt-1 max-w-xs text-xs leading-relaxed opacity-70">
                  Buat folder pertamamu dari foto catatan, file PDF/Word/PPT, rekaman suara, atau link artikel web.
                </p>
                <button
                  onClick={() => {
                    setAddSourceToCurrentFolder(false);
                    setShowAddSourceModal(true);
                  }}
                  className="mt-4 flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-500"
                >
                  <Plus className="h-4 w-4" />
                  Mulai Buat Folder
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {folders.map((folder) => (
                  <div
                    key={folder.id}
                    onClick={() => {
                      setSelectedFolderId(folder.id);
                      setActiveStudyTab('sumber');
                    }}
                    className={`group cursor-pointer rounded-2xl border p-4 transition ${
                      darkMode
                        ? 'border-zinc-800/90 bg-[#131918] hover:border-teal-500/50'
                        : 'border-zinc-200 bg-white hover:border-teal-500/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-400">
                          <Folder className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-teal-500/15 px-2 py-0.5 text-[10px] font-bold text-teal-400">
                              {folder.subject}
                            </span>
                            <span className="text-[11px] opacity-60">
                              {folder.sources.length} Sumber Materi
                            </span>
                          </div>
                          <h3 className="mt-1 text-base font-bold group-hover:text-teal-400">
                            {folder.title}
                          </h3>
                          <p className="mt-0.5 line-clamp-1 text-xs opacity-65">
                            {folder.sources.map((s) => s.name).join(' • ')}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={(e) => handleDeleteFolder(folder.id, e)}
                        title="Hapus Folder"
                        className="rounded-lg p-1.5 opacity-50 hover:bg-rose-500/15 hover:text-rose-400 hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= DETAIL FOLDER & ALAT BELAJAR ================= */}
        {activeNav === 'belajar' && activeFolder && (
          <div>
            {/* Top Bar Folder */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                onClick={() => setSelectedFolderId(null)}
                className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold opacity-80 hover:bg-zinc-500/15 hover:opacity-100"
              >
                <ArrowLeft className="h-4 w-4" />
                Semua Folder
              </button>

              <button
                onClick={() => {
                  setAddSourceToCurrentFolder(true);
                  setShowAddSourceModal(true);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Sumber
              </button>
            </div>

            <div className="mb-4">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-teal-500/15 px-2 py-0.5 text-[10px] font-bold text-teal-400">
                  {activeFolder.subject}
                </span>
                <span className="text-xs opacity-65">
                  {activeFolder.sources.length} Sumber Tergabung
                </span>
              </div>
              <h1 className="mt-1 text-lg font-extrabold">{activeFolder.title}</h1>
            </div>

            {/* Study Tools Horizontal Tabs */}
            <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
              {[
                { id: 'sumber', label: `Sumber (${activeFolder.sources.length})` },
                { id: 'chat', label: 'Chat AI' },
                { id: 'rangkuman', label: 'Rangkuman' },
                { id: 'flashcard', label: 'Flashcard' },
                { id: 'kuis', label: 'Kuis' },
                { id: 'mindmap', label: 'Mind-Map' },
                { id: 'slide', label: 'Slide' },
                { id: 'infographic', label: 'Infografis' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveStudyTab(tab.id)}
                  className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    activeStudyTab === tab.id
                      ? 'bg-teal-600 text-white'
                      : darkMode
                      ? 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                      : 'bg-zinc-200/70 text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* --- TAB: SUMBER MATERI --- */}
            {activeStudyTab === 'sumber' && (
              <div className="space-y-3">
                {activeFolder.sources.map((src, idx) => {
                  const isPreviewOpen = previewSourceId === src.id;
                  return (
                    <div
                      key={src.id}
                      className={`rounded-2xl border p-4 ${
                        darkMode
                          ? 'border-zinc-800 bg-[#131918]'
                          : 'border-zinc-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 overflow-hidden">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-500/10">
                            {renderSourceBadgeIcon(src.type)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">
                              {idx + 1}. {src.name}
                            </p>
                            <p className="text-[11px] opacity-60">
                              {src.mimeLabel} • {src.content.length.toLocaleString('id-ID')} karakter
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() =>
                              setPreviewSourceId(isPreviewOpen ? null : src.id)
                            }
                            className="rounded-lg border border-zinc-600/30 px-2.5 py-1 text-[11px] font-semibold hover:bg-zinc-500/10"
                          >
                            {isPreviewOpen ? 'Tutup' : 'Lihat Teks'}
                          </button>
                          <button
                            onClick={() => handleDeleteSource(src.id)}
                            title="Hapus sumber ini"
                            className="rounded-lg p-1.5 opacity-60 hover:bg-rose-500/15 hover:text-rose-400 hover:opacity-100"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {isPreviewOpen && (
                        <div
                          className={`mt-3 max-h-56 overflow-y-auto rounded-xl p-3 text-xs leading-relaxed whitespace-pre-wrap ${
                            darkMode ? 'bg-zinc-950/80 text-zinc-300' : 'bg-zinc-100 text-zinc-800'
                          }`}
                        >
                          {src.content}
                        </div>
                      )}
                    </div>
                  );
                })}

                <button
                  onClick={() => {
                    setAddSourceToCurrentFolder(true);
                    setShowAddSourceModal(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-teal-500/50 bg-teal-500/10 py-3.5 text-xs font-bold text-teal-400 hover:bg-teal-500/15"
                >
                  <Plus className="h-4 w-4" />
                  Tambah Foto, Dokumen, Rekaman Suara, atau Link ke Folder Ini
                </button>
              </div>
            )}

            {/* --- TAB: CHAT AI (TERHUBUNG ALAT BELAJAR + ANIMASI TUNGGU DI DALAM CHAT) --- */}
            {activeStudyTab === 'chat' && (
              <div
                className={`flex h-[65vh] flex-col rounded-2xl border ${
                  darkMode
                    ? 'border-zinc-800 bg-[#131918]'
                    : 'border-zinc-200 bg-white'
                }`}
              >
                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {(!activeFolder.chatHistory ||
                    activeFolder.chatHistory.length === 0) && (
                    <div className="my-6 text-center">
                      <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-400">
                        <Sparkles className="h-5 w-5" />
                      </div>
                      <p className="text-sm font-bold">Tutor AI Siap Membantu</p>
                      <p className="mx-auto mt-1 max-w-xs text-xs opacity-70">
                        AI terhubung ke semua {activeFolder.sources.length} sumber materi, rangkuman, dan hasil latihan soalmu di folder ini.
                      </p>
                    </div>
                  )}

                  {(activeFolder.chatHistory || []).map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${
                        msg.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                          msg.role === 'user'
                            ? 'rounded-br-sm bg-teal-600 text-white'
                            : darkMode
                            ? 'rounded-bl-sm bg-zinc-800/95 text-zinc-100'
                            : 'rounded-bl-sm bg-zinc-100 text-zinc-900'
                        }`}
                      >
                        <p>{msg.text}</p>
                        {msg.timestamp && (
                          <span className="mt-1 block text-right text-[10px] opacity-60">
                            {msg.timestamp}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Animasi Tunggu di Dalam Ruang Chat */}
                  {isChatTyping && (
                    <div className="flex justify-start">
                      <div
                        className={`flex items-center gap-2 rounded-2xl rounded-bl-sm px-4 py-3 text-xs ${
                          darkMode
                            ? 'bg-zinc-800/95 text-zinc-300'
                            : 'bg-zinc-100 text-zinc-700'
                        }`}
                      >
                        <div className="flex items-center gap-1">
                          <span className="h-2 w-2 animate-bounce rounded-full bg-teal-400 [animation-delay:-0.3s]" />
                          <span className="h-2 w-2 animate-bounce rounded-full bg-teal-400 [animation-delay:-0.15s]" />
                          <span className="h-2 w-2 animate-bounce rounded-full bg-teal-400" />
                        </div>
                        <span className="text-[11px] opacity-75">
                          AI sedang mengetik...
                        </span>
                      </div>
                    </div>
                  )}

                  <div ref={chatBottomRef} />
                </div>

                {/* Quick Context Prompts */}
                <div className="flex gap-1.5 overflow-x-auto border-t border-zinc-800/40 px-3 pt-2 pb-1">
                  {[
                    'Jelaskan inti materi dari semua sumber',
                    ...(activeFolder.studyTools?.kuis
                      ? ['Bahas soal kuis yang saya salah']
                      : []),
                    'Buatkan 3 contoh soal hafalan cepat',
                  ].map((promptSuggestion) => (
                    <button
                      key={promptSuggestion}
                      type="button"
                      disabled={isChatTyping}
                      onClick={() => handleSendChatMessage(promptSuggestion)}
                      className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                        darkMode
                          ? 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-teal-500'
                          : 'border-zinc-300 bg-zinc-50 text-zinc-700 hover:border-teal-500'
                      }`}
                    >
                      {promptSuggestion}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendChatMessage();
                  }}
                  className="flex items-center gap-2 p-3"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    disabled={isChatTyping}
                    placeholder="Tanyakan materi, rangkuman, atau soal kuis..."
                    className={`flex-1 rounded-xl border px-3.5 py-2.5 text-xs outline-none focus:border-teal-500 ${
                      darkMode
                        ? 'border-zinc-800 bg-zinc-900 text-white'
                        : 'border-zinc-300 bg-zinc-50 text-zinc-900'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={isChatTyping || !chatInput.trim()}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white transition hover:bg-teal-500 disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            )}

            {/* --- TAB: RANGKUMAN --- */}
            {activeStudyTab === 'rangkuman' && (
              <div
                className={`rounded-2xl border p-4 ${
                  darkMode
                    ? 'border-zinc-800 bg-[#131918]'
                    : 'border-zinc-200 bg-white'
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold">Rangkuman Terpadu</h3>
                  <button
                    onClick={() => handleGenerateStudyTool('rangkuman')}
                    disabled={generatingTool === 'rangkuman'}
                    className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500 disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {generatingTool === 'rangkuman'
                      ? 'Menyusun...'
                      : activeFolder.studyTools?.rangkuman
                      ? 'Buat Ulang'
                      : 'Buat Rangkuman'}
                  </button>
                </div>

                {activeFolder.studyTools?.rangkuman ? (
                  <div>
                    <div className="text-xs leading-relaxed whitespace-pre-wrap opacity-90">
                      {activeFolder.studyTools.rangkuman}
                    </div>
                    <button
                      onClick={() => {
                        setActiveStudyTab('chat');
                        handleSendChatMessage(
                          'Jelaskan lebih dalam poin-poin penting dari rangkuman yang baru saja dibuat.'
                        );
                      }}
                      className="mt-4 flex items-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/10 px-3.5 py-2 text-xs font-bold text-teal-400 hover:bg-teal-500/20"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Diskusikan Rangkuman di Chat AI
                    </button>
                  </div>
                ) : (
                  <p className="py-8 text-center text-xs opacity-65">
                    Tekan "Buat Rangkuman" untuk merangkum seluruh sumber materi di folder ini.
                  </p>
                )}
              </div>
            )}

            {/* --- TAB: FLASHCARD --- */}
            {activeStudyTab === 'flashcard' && (
              <div
                className={`rounded-2xl border p-4 ${
                  darkMode
                    ? 'border-zinc-800 bg-[#131918]'
                    : 'border-zinc-200 bg-white'
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold">Kartu Hafalan (Flashcard)</h3>
                  <button
                    onClick={() => handleGenerateStudyTool('flashcard')}
                    disabled={generatingTool === 'flashcard'}
                    className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500 disabled:opacity-50"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    {generatingTool === 'flashcard'
                      ? 'Menyusun...'
                      : activeFolder.studyTools?.flashcard
                      ? 'Buat Ulang'
                      : 'Buat Flashcard'}
                  </button>
                </div>

                {Array.isArray(activeFolder.studyTools?.flashcard) &&
                activeFolder.studyTools.flashcard.length > 0 ? (
                  <div>
                    <div
                      onClick={() => setIsCardFlipped((f) => !f)}
                      className={`flex min-h-[190px] cursor-pointer flex-col items-center justify-center rounded-2xl border p-6 text-center transition ${
                        isCardFlipped
                          ? 'border-teal-500/50 bg-teal-500/10'
                          : darkMode
                          ? 'border-zinc-700 bg-zinc-900/80'
                          : 'border-zinc-300 bg-zinc-50'
                      }`}
                    >
                      <span className="mb-2 rounded-full bg-teal-500/20 px-2.5 py-0.5 text-[10px] font-bold text-teal-400">
                        {isCardFlipped ? 'JAWABAN' : 'PERTANYAAN'} • Kartu{' '}
                        {cardIndex + 1} / {activeFolder.studyTools.flashcard.length}
                      </span>
                      <p className="text-sm font-bold leading-relaxed">
                        {isCardFlipped
                          ? activeFolder.studyTools.flashcard[cardIndex]?.back
                          : activeFolder.studyTools.flashcard[cardIndex]?.front}
                      </p>
                      <span className="mt-4 text-[11px] opacity-60">
                        Ketuk kartu untuk membalik
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <button
                        onClick={() => {
                          setIsCardFlipped(false);
                          setCardIndex((i) =>
                            i > 0
                              ? i - 1
                              : activeFolder.studyTools.flashcard.length - 1
                          );
                        }}
                        className="flex items-center gap-1 rounded-xl border border-zinc-600/30 px-3 py-2 text-xs font-semibold"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Sebelumnya
                      </button>
                      <button
                        onClick={() => {
                          setIsCardFlipped(false);
                          setCardIndex((i) =>
                            i < activeFolder.studyTools.flashcard.length - 1
                              ? i + 1
                              : 0
                          );
                        }}
                        className="flex items-center gap-1 rounded-xl border border-zinc-600/30 px-3 py-2 text-xs font-semibold"
                      >
                        Berikutnya
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="py-8 text-center text-xs opacity-65">
                    Tekan "Buat Flashcard" untuk menghasilkan kartu tanya-jawab otomatis.
                  </p>
                )}
              </div>
            )}

            {/* --- TAB: KUIS --- */}
            {activeStudyTab === 'kuis' && (
              <div
                className={`rounded-2xl border p-4 ${
                  darkMode
                    ? 'border-zinc-800 bg-[#131918]'
                    : 'border-zinc-200 bg-white'
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold">Latihan Soal Pilihan Ganda</h3>
                  <button
                    onClick={() => handleGenerateStudyTool('kuis')}
                    disabled={generatingTool === 'kuis'}
                    className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500 disabled:opacity-50"
                  >
                    <Brain className="h-3.5 w-3.5" />
                    {generatingTool === 'kuis'
                      ? 'Menyusun...'
                      : activeFolder.studyTools?.kuis
                      ? 'Soal Baru'
                      : 'Buat Kuis'}
                  </button>
                </div>

                {Array.isArray(activeFolder.studyTools?.kuis) &&
                activeFolder.studyTools.kuis.length > 0 ? (
                  <div className="space-y-4">
                    {activeFolder.studyTools.kuis.map((q, qIdx) => {
                      const chosen =
                        activeFolder.studyTools?.quizProgress?.answers?.[qIdx];
                      const isAnswered = chosen !== undefined;

                      return (
                        <div
                          key={qIdx}
                          className={`rounded-xl border p-3.5 ${
                            darkMode
                              ? 'border-zinc-800 bg-zinc-900/70'
                              : 'border-zinc-200 bg-zinc-50'
                          }`}
                        >
                          <p className="mb-2.5 text-xs font-bold leading-relaxed">
                            {qIdx + 1}. {q.question}
                          </p>
                          <div className="space-y-1.5">
                            {q.options.map((opt, optIdx) => {
                              let btnStyle = darkMode
                                ? 'border-zinc-800 bg-zinc-950/60 hover:border-teal-500/50'
                                : 'border-zinc-200 bg-white hover:border-teal-500';
                              if (isAnswered) {
                                if (optIdx === q.answerIndex) {
                                  btnStyle =
                                    'border-emerald-500 bg-emerald-500/15 text-emerald-300 font-semibold';
                                } else if (optIdx === chosen) {
                                  btnStyle =
                                    'border-rose-500 bg-rose-500/15 text-rose-300';
                                }
                              }
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() =>
                                    handleSelectQuizOption(qIdx, optIdx)
                                  }
                                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${btnStyle}`}
                                >
                                  <span>{opt}</span>
                                  {isAnswered && optIdx === q.answerIndex && (
                                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                                  )}
                                  {isAnswered &&
                                    optIdx === chosen &&
                                    optIdx !== q.answerIndex && (
                                      <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                                    )}
                                </button>
                              );
                            })}
                          </div>
                          {isAnswered && q.explanation && (
                            <p className="mt-2 rounded-lg bg-teal-500/10 p-2 text-[11px] text-teal-300">
                              Pembahasan: {q.explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}

                    <button
                      onClick={handleDiscussWrongQuizInChat}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-500/40 bg-teal-500/10 py-2.5 text-xs font-bold text-teal-400 hover:bg-teal-500/20"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Bahas Jawaban Salah Bersama Tutor AI
                    </button>
                  </div>
                ) : (
                  <p className="py-8 text-center text-xs opacity-65">
                    Tekan "Buat Kuis" untuk menguji pemahamanmu dengan 5 soal latihan.
                  </p>
                )}
              </div>
            )}

            {/* --- TAB: MIND-MAP --- */}
            {activeStudyTab === 'mindmap' && (
              <div
                className={`rounded-2xl border p-4 ${
                  darkMode
                    ? 'border-zinc-800 bg-[#131918]'
                    : 'border-zinc-200 bg-white'
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold">Peta Konsep (Mind-Map)</h3>
                  <button
                    onClick={() => handleGenerateStudyTool('mindmap')}
                    disabled={generatingTool === 'mindmap'}
                    className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500 disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {generatingTool === 'mindmap'
                      ? 'Menyusun...'
                      : activeFolder.studyTools?.mindmap
                      ? 'Buat Ulang'
                      : 'Buat Mind-Map'}
                  </button>
                </div>

                {activeFolder.studyTools?.mindmap ? (
                  <div>
                    <div className="mb-4 rounded-2xl bg-teal-600 p-3.5 text-center text-sm font-extrabold text-white">
                      {activeFolder.studyTools.mindmap.centralTopic}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {(activeFolder.studyTools.mindmap.branches || []).map(
                        (branch, bIdx) => (
                          <div
                            key={bIdx}
                            className={`rounded-xl border p-3 ${
                              darkMode
                                ? 'border-zinc-800 bg-zinc-900/70'
                                : 'border-zinc-200 bg-zinc-50'
                            }`}
                          >
                            <p className="mb-1.5 text-xs font-bold text-teal-400">
                              {bIdx + 1}. {branch.title}
                            </p>
                            <ul className="list-disc space-y-1 pl-4 text-xs opacity-85">
                              {(branch.items || []).map((item, iIdx) => (
                                <li key={iIdx}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="py-8 text-center text-xs opacity-65">
                    Tekan "Buat Mind-Map" untuk memetakan cabang konsep utama materi.
                  </p>
                )}
              </div>
            )}

            {/* --- TAB: SLIDE --- */}
            {activeStudyTab === 'slide' && (
              <div
                className={`rounded-2xl border p-4 ${
                  darkMode
                    ? 'border-zinc-800 bg-[#131918]'
                    : 'border-zinc-200 bg-white'
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold">Slide Presentasi Ringkas</h3>
                  <button
                    onClick={() => handleGenerateStudyTool('slide')}
                    disabled={generatingTool === 'slide'}
                    className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500 disabled:opacity-50"
                  >
                    <Presentation className="h-3.5 w-3.5" />
                    {generatingTool === 'slide'
                      ? 'Menyusun...'
                      : activeFolder.studyTools?.slide
                      ? 'Buat Ulang'
                      : 'Buat Slide'}
                  </button>
                </div>

                {Array.isArray(activeFolder.studyTools?.slide) &&
                activeFolder.studyTools.slide.length > 0 ? (
                  <div>
                    <div
                      className={`rounded-2xl border p-5 ${
                        darkMode
                          ? 'border-zinc-700 bg-gradient-to-br from-zinc-900 to-zinc-950'
                          : 'border-zinc-300 bg-zinc-50'
                      }`}
                    >
                      <span className="text-[10px] font-bold tracking-wider text-teal-400 uppercase">
                        Slide {slideIndex + 1} dari{' '}
                        {activeFolder.studyTools.slide.length}
                      </span>
                      <h4 className="mt-1 text-base font-extrabold">
                        {activeFolder.studyTools.slide[slideIndex]?.title}
                      </h4>
                      <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed opacity-90">
                        {(
                          activeFolder.studyTools.slide[slideIndex]?.points || []
                        ).map((pt, pIdx) => (
                          <li key={pIdx}>{pt}</li>
                        ))}
                      </ul>
                      {activeFolder.studyTools.slide[slideIndex]?.note && (
                        <div className="mt-4 rounded-xl bg-teal-500/10 p-2.5 text-[11px] text-teal-300">
                          Catatan Pembicara:{' '}
                          {activeFolder.studyTools.slide[slideIndex].note}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <button
                        onClick={() =>
                          setSlideIndex((i) =>
                            i > 0
                              ? i - 1
                              : activeFolder.studyTools.slide.length - 1
                          )
                        }
                        className="flex items-center gap-1 rounded-xl border border-zinc-600/30 px-3 py-2 text-xs font-semibold"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Slide Sebelumnya
                      </button>
                      <button
                        onClick={() =>
                          setSlideIndex((i) =>
                            i < activeFolder.studyTools.slide.length - 1
                              ? i + 1
                              : 0
                          )
                        }
                        className="flex items-center gap-1 rounded-xl border border-zinc-600/30 px-3 py-2 text-xs font-semibold"
                      >
                        Slide Berikutnya
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="py-8 text-center text-xs opacity-65">
                    Tekan "Buat Slide" untuk menyusun poin presentasi siap tampil.
                  </p>
                )}
              </div>
            )}

            {/* --- TAB: INFOGRAFIS --- */}
            {activeStudyTab === 'infographic' && (
              <div
                className={`rounded-2xl border p-4 ${
                  darkMode
                    ? 'border-zinc-800 bg-[#131918]'
                    : 'border-zinc-200 bg-white'
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold">Poster Infografis Visual</h3>
                  <button
                    onClick={() => handleGenerateStudyTool('infographic')}
                    disabled={generatingTool === 'infographic'}
                    className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500 disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {generatingTool === 'infographic'
                      ? 'Menyusun...'
                      : activeFolder.studyTools?.infographic
                      ? 'Buat Ulang'
                      : 'Buat Infografis'}
                  </button>
                </div>

                {activeFolder.studyTools?.infographic ? (
                  <div className="overflow-hidden rounded-2xl border border-teal-500/30 bg-gradient-to-b from-teal-950/60 to-zinc-950 p-5 text-zinc-100">
                    <div className="border-b border-teal-500/20 pb-3 text-center">
                      <span className="rounded-full bg-teal-500/20 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-teal-300 uppercase">
                        Infografis Nation Study
                      </span>
                      <h4 className="mt-2 text-lg font-extrabold text-white">
                        {activeFolder.studyTools.infographic.headline}
                      </h4>
                      <p className="mt-0.5 text-xs text-teal-200/80">
                        {activeFolder.studyTools.infographic.subtitle}
                      </p>
                    </div>

                    {Array.isArray(
                      activeFolder.studyTools.infographic.highlights
                    ) &&
                      activeFolder.studyTools.infographic.highlights.length >
                        0 && (
                        <div className="my-4 grid grid-cols-2 gap-2.5">
                          {activeFolder.studyTools.infographic.highlights.map(
                            (h, idx) => (
                              <div
                                key={idx}
                                className="rounded-xl border border-teal-500/20 bg-teal-900/25 p-3"
                              >
                                <p className="text-[11px] font-bold text-teal-300">
                                  {h.label}
                                </p>
                                <p className="mt-1 text-xs text-zinc-200">
                                  {h.value}
                                </p>
                              </div>
                            )
                          )}
                        </div>
                      )}

                    <div className="space-y-2.5">
                      {(activeFolder.studyTools.infographic.steps || []).map(
                        (st, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-3 rounded-xl bg-white/5 p-3"
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-500 text-xs font-extrabold text-zinc-950">
                              {idx + 1}
                            </span>
                            <div>
                              <p className="text-xs font-bold text-white">
                                {st.title}
                              </p>
                              <p className="mt-0.5 text-xs text-zinc-300">
                                {st.detail}
                              </p>
                            </div>
                          </div>
                        )
                      )}
                    </div>

                    <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-center">
                      <p className="text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                        Inti Wajib Hafal
                      </p>
                      <p className="mt-1 text-xs font-semibold text-amber-100">
                        {activeFolder.studyTools.infographic.takeaway}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="py-8 text-center text-xs opacity-65">
                    Tekan "Buat Infografis" untuk mengubah materi menjadi poster visual terstruktur.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB: BERANDA (TIMER FOKUS LANJUTAN) ================= */}
        {activeNav === 'beranda' && (
          <div className="space-y-4">
            <div
              className={`rounded-3xl border p-5 ${
                darkMode
                  ? 'border-zinc-800 bg-[#131918]'
                  : 'border-zinc-200 bg-white'
              }`}
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-teal-400" />
                  <h2 className="text-base font-extrabold">Timer Fokus Belajar</h2>
                </div>
                <span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 text-[11px] font-bold text-teal-400">
                  {selectedPresetId === 'stopwatch'
                    ? 'Mode Flowtime'
                    : timerPhase === 'focus'
                    ? 'Sesi Fokus'
                    : 'Sesi Istirahat'}
                </span>
              </div>

              {/* Pilihan Mode Timer */}
              <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
                {TIMER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectTimerPreset(preset.id)}
                    className={`shrink-0 rounded-xl px-3 py-2 text-left transition ${
                      selectedPresetId === preset.id
                        ? 'bg-teal-600 text-white'
                        : darkMode
                        ? 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    <p className="text-xs font-bold">{preset.label}</p>
                    <p className="text-[10px] opacity-75">{preset.desc}</p>
                  </button>
                ))}
              </div>

              {/* Pengaturan Menit Custom */}
              {selectedPresetId === 'custom' && (
                <div className="mb-4 grid grid-cols-2 gap-3 rounded-2xl bg-zinc-500/10 p-3">
                  <div>
                    <label className="block text-[11px] font-semibold opacity-75">
                      Menit Fokus
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="180"
                      value={customFocusMin}
                      onChange={(e) => {
                        const val = Math.max(1, parseInt(e.target.value || '1', 10));
                        setCustomFocusMin(val);
                        if (!isTimerRunning && timerPhase === 'focus') {
                          setSecondsLeft(val * 60);
                        }
                      }}
                      className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                        darkMode
                          ? 'border-zinc-700 bg-zinc-900 text-white'
                          : 'border-zinc-300 bg-white text-zinc-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold opacity-75">
                      Menit Istirahat
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="60"
                      value={customBreakMin}
                      onChange={(e) => {
                        const val = Math.max(1, parseInt(e.target.value || '1', 10));
                        setCustomBreakMin(val);
                        if (!isTimerRunning && timerPhase === 'break') {
                          setSecondsLeft(val * 60);
                        }
                      }}
                      className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                        darkMode
                          ? 'border-zinc-700 bg-zinc-900 text-white'
                          : 'border-zinc-300 bg-white text-zinc-900'
                      }`}
                    />
                  </div>
                </div>
              )}

              {/* Target Sesi */}
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-zinc-700/40 bg-zinc-500/5 px-3 py-2">
                <Target className="h-4 w-4 shrink-0 text-teal-400" />
                <input
                  type="text"
                  value={sessionGoal}
                  onChange={(e) => setSessionGoal(e.target.value)}
                  placeholder="Target sesi ini (opsional, misal: Hafal 10 rumus)"
                  className="w-full bg-transparent text-xs outline-none"
                />
              </div>

              {/* Tampilan Jam Digital */}
              <div className="my-4 text-center">
                <div className="font-mono text-5xl font-extrabold tracking-tight text-teal-400">
                  {selectedPresetId === 'stopwatch'
                    ? formatSeconds(stopwatchSeconds)
                    : formatSeconds(secondsLeft)}
                </div>
                {sessionGoal && (
                  <p className="mt-1.5 text-xs opacity-75">
                    Target: <span className="font-semibold">{sessionGoal}</span>
                  </p>
                )}
              </div>

              {/* Tombol Kontrol Timer */}
              <div className="flex items-center justify-center gap-2.5">
                <button
                  onClick={() => setIsTimerRunning((r) => !r)}
                  className="flex items-center gap-2 rounded-2xl bg-teal-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-teal-950/40 hover:bg-teal-500"
                >
                  {isTimerRunning ? (
                    <>
                      <Pause className="h-4 w-4" />
                      Jeda
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Mulai Fokus
                    </>
                  )}
                </button>

                {selectedPresetId === 'stopwatch' && stopwatchSeconds > 0 ? (
                  <button
                    onClick={handleFinishStopwatch}
                    className="flex items-center gap-1.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-bold text-emerald-300"
                  >
                    <Check className="h-4 w-4" />
                    Catat Sesi
                  </button>
                ) : (
                  <button
                    onClick={() => handleSelectTimerPreset(selectedPresetId)}
                    title="Reset Timer"
                    className="rounded-2xl border border-zinc-600/30 p-3 hover:bg-zinc-500/10"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Ringkasan Progres Cepat */}
            <div className="grid grid-cols-3 gap-2.5">
              <div
                className={`rounded-2xl border p-3.5 text-center ${
                  darkMode
                    ? 'border-zinc-800 bg-[#131918]'
                    : 'border-zinc-200 bg-white'
                }`}
              >
                <p className="text-lg font-extrabold text-teal-400">
                  {focusStats.totalMinutes}m
                </p>
                <p className="text-[11px] opacity-65">Total Fokus</p>
              </div>
              <div
                className={`rounded-2xl border p-3.5 text-center ${
                  darkMode
                    ? 'border-zinc-800 bg-[#131918]'
                    : 'border-zinc-200 bg-white'
                }`}
              >
                <p className="text-lg font-extrabold text-amber-400">
                  {focusStats.sessionsCompleted}
                </p>
                <p className="text-[11px] opacity-65">Sesi Selesai</p>
              </div>
              <div
                className={`rounded-2xl border p-3.5 text-center ${
                  darkMode
                    ? 'border-zinc-800 bg-[#131918]'
                    : 'border-zinc-200 bg-white'
                }`}
              >
                <p className="text-lg font-extrabold text-sky-400">
                  {folders.length}
                </p>
                <p className="text-[11px] opacity-65">Folder Materi</p>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB: PROFIL (DENGAN CROPPER FOTO 1:1) ================= */}
        {activeNav === 'profil' && (
          <div className="space-y-4">
            <div
              className={`rounded-3xl border p-6 text-center ${
                darkMode
                  ? 'border-zinc-800 bg-[#131918]'
                  : 'border-zinc-200 bg-white'
              }`}
            >
              <div className="relative mx-auto mb-3 h-24 w-24">
                {profile.avatar ? (
                  <img
                    src={profile.avatar}
                    alt={profile.name}
                    className="h-24 w-24 rounded-full border-2 border-teal-500 object-cover shadow-md"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-teal-600 text-3xl font-extrabold text-white">
                    {profile.name.slice(0, 1).toUpperCase()}
                  </div>
                )}

                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFilePick}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  title="Ubah & Pangkas Foto Profil"
                  className="absolute right-0 bottom-0 flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-white shadow-md ring-2 ring-[#131918] hover:bg-teal-500"
                >
                  <Camera className="h-4 w-4" />
                </button>
              </div>

              {!isEditingProfile ? (
                <div>
                  <h2 className="text-lg font-extrabold">{profile.name}</h2>
                  <p className="mt-0.5 text-xs opacity-70">{profile.bio}</p>
                  <button
                    onClick={() => {
                      setEditName(profile.name);
                      setEditBio(profile.bio);
                      setIsEditingProfile(true);
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-zinc-600/30 px-3.5 py-1.5 text-xs font-semibold hover:bg-zinc-500/10"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Profil
                  </button>
                </div>
              ) : (
                <div className="mx-auto mt-3 max-w-xs space-y-2.5 text-left">
                  <div>
                    <label className="text-[11px] font-semibold opacity-75">
                      Nama Pengguna
                    </label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className={`mt-1 w-full rounded-xl border px-3 py-2 text-xs font-semibold ${
                        darkMode
                          ? 'border-zinc-700 bg-zinc-900 text-white'
                          : 'border-zinc-300 bg-zinc-50 text-zinc-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold opacity-75">
                      Bio Singkat
                    </label>
                    <input
                      type="text"
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      className={`mt-1 w-full rounded-xl border px-3 py-2 text-xs ${
                        darkMode
                          ? 'border-zinc-700 bg-zinc-900 text-white'
                          : 'border-zinc-300 bg-zinc-50 text-zinc-900'
                      }`}
                    />
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="flex-1 rounded-xl border border-zinc-600/30 py-2 text-xs font-semibold"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfile((p) => ({
                          ...p,
                          name: editName.trim() || p.name,
                          bio: editBio.trim() || p.bio,
                        }));
                        setIsEditingProfile(false);
                      }}
                      className="flex-1 rounded-xl bg-teal-600 py-2 text-xs font-bold text-white"
                    >
                      Simpan
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div
              className={`rounded-2xl border p-4 ${
                darkMode
                  ? 'border-zinc-800 bg-[#131918]'
                  : 'border-zinc-200 bg-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-teal-400" />
                <h3 className="text-sm font-bold">Statistik Belajar</h3>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-zinc-500/10 p-3">
                  <p className="text-xs opacity-70">Waktu Fokus</p>
                  <p className="mt-0.5 text-base font-extrabold text-teal-400">
                    {focusStats.totalMinutes} Menit
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-500/10 p-3">
                  <p className="text-xs opacity-70">Total Sumber Materi</p>
                  <p className="mt-0.5 text-base font-extrabold text-amber-400">
                    {folders.reduce((acc, f) => acc + f.sources.length, 0)} File
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        <p className="mt-8 text-center text-[11px] opacity-50">
          @2026 studylancar • Nation Study V.2.1
        </p>
      </main>

      {/* Bottom Navigation Bar */}
      <nav
        className={`fixed right-0 bottom-0 left-0 z-30 border-t backdrop-blur-md ${
          darkMode
            ? 'border-zinc-800 bg-[#0c100f]/95'
            : 'border-zinc-200 bg-white/95'
        }`}
      >
        <div className="mx-auto grid max-w-2xl grid-cols-3 py-2">
          {[
            { id: 'belajar', label: 'Belajar', icon: BookOpen },
            { id: 'beranda', label: 'Beranda', icon: Home },
            { id: 'profil', label: 'Profil', icon: User },
          ].map((nav) => {
            const Icon = nav.icon;
            const active = activeNav === nav.id;
            return (
              <button
                key={nav.id}
                onClick={() => setActiveNav(nav.id)}
                className={`flex flex-col items-center justify-center gap-1 py-1 text-xs font-bold transition ${
                  active
                    ? 'text-teal-400'
                    : 'opacity-60 hover:opacity-100'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{nav.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modal Tambah Sumber / Buat Folder */}
      <AddSourceModal
        isOpen={showAddSourceModal}
        onClose={() => setShowAddSourceModal(false)}
        onSourcesAdded={handleSourcesAdded}
        darkMode={darkMode}
        existingFolderTitle={
          addSourceToCurrentFolder && activeFolder ? activeFolder.title : null
        }
        onError={(msg) => setErrorToast(msg)}
      />

      {/* Modal Pemangkas Foto Profil 1:1 */}
      <ProfileCropperModal
        isOpen={Boolean(cropperImageSrc)}
        imageSrc={cropperImageSrc}
        onClose={() => setCropperImageSrc(null)}
        onSave={(croppedUrl) => {
          setProfile((p) => ({ ...p, avatar: croppedUrl }));
          setCropperImageSrc(null);
        }}
        darkMode={darkMode}
      />

      {/* Modal FAQ & Catatan Laporan Bug / Masukan Pengguna */}
      {showFaqModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div
            className={`max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border p-5 shadow-2xl sm:rounded-2xl ${
              darkMode
                ? 'border-zinc-800 bg-[#121716] text-zinc-100'
                : 'border-zinc-200 bg-white text-zinc-900'
            }`}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Info className="h-5 w-5 text-teal-400" />
                <h3 className="text-base font-extrabold">
                  Pusat Bantuan, FAQ & Laporan Bug
                </h3>
              </div>
              <button
                onClick={() => setShowFaqModal(false)}
                className="rounded-xl p-1.5 opacity-70 hover:bg-zinc-500/15 hover:opacity-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Daftar FAQ */}
            <div className="space-y-2.5">
              {FAQ_ITEMS.map((item, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl border p-3.5 ${
                    darkMode
                      ? 'border-zinc-800 bg-zinc-900/70'
                      : 'border-zinc-200 bg-zinc-50'
                  }`}
                >
                  <p className="text-xs font-bold text-teal-400">{item.q}</p>
                  <p className="mt-1 text-xs leading-relaxed opacity-85">
                    {item.a}
                  </p>
                </div>
              ))}
            </div>

            {/* Kotak Catatan Kosong untuk Bug / Masalah / Saran Pengguna */}
            <div
              className={`mt-5 rounded-2xl border p-4 ${
                darkMode
                  ? 'border-teal-500/30 bg-teal-950/20'
                  : 'border-teal-500/40 bg-teal-50/70'
              }`}
            >
              <div className="mb-2 flex items-center gap-2">
                <Bug className="h-4 w-4 text-teal-400" />
                <h4 className="text-xs font-extrabold">
                  Catatan Pengguna: Laporkan Bug, Masalah, atau Saran
                </h4>
              </div>
              <p className="mb-3 text-[11px] opacity-75">
                Menemukan error, kendala saat upload file, atau punya ide cara penggunaan? Tuliskan pada catatan di bawah ini.
              </p>

              <form onSubmit={handleSubmitFeedback} className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {['Bug / Error', 'Kendala AI', 'Saran Fitur'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFeedbackCategory(cat)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        feedbackCategory === cat
                          ? 'bg-teal-600 text-white'
                          : darkMode
                          ? 'bg-zinc-800 text-zinc-300'
                          : 'bg-white text-zinc-700'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={4}
                  value={feedbackMessage}
                  onChange={(e) => setFeedbackMessage(e.target.value)}
                  placeholder="Tuliskan detail bug, kendala yang kamu alami, atau masukan penggunaan di sini..."
                  className={`w-full rounded-xl border p-3 text-xs outline-none focus:border-teal-500 ${
                    darkMode
                      ? 'border-zinc-800 bg-zinc-900 text-white'
                      : 'border-zinc-300 bg-white text-zinc-900'
                  }`}
                />

                <button
                  type="submit"
                  disabled={isSendingFeedback}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 py-2.5 text-xs font-bold text-white hover:bg-teal-500 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {isSendingFeedback ? 'Mengirim Catatan...' : 'Kirim Catatan'}
                </button>
              </form>

              {feedbackList.length > 0 && (
                <div className="mt-4 border-t border-zinc-700/40 pt-3">
                  <p className="mb-2 text-[11px] font-bold opacity-75">
                    Riwayat Catatan Terkirim ({feedbackList.length})
                  </p>
                  <div className="max-h-36 space-y-2 overflow-y-auto">
                    {feedbackList.map((fb) => (
                      <div
                        key={fb.id}
                        className={`rounded-xl p-2.5 text-[11px] ${
                          darkMode ? 'bg-zinc-900/90' : 'bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold text-teal-400">
                          <span>
                            [{fb.id}] {fb.category}
                          </span>
                          <span className="text-[10px] opacity-65">
                            {fb.createdAt}
                          </span>
                        </div>
                        <p className="mt-1 opacity-85">{fb.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Pengaturan */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div
            className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl ${
              darkMode
                ? 'border-zinc-800 bg-[#121716] text-zinc-100'
                : 'border-zinc-200 bg-white text-zinc-900'
            }`}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold">Pengaturan Aplikasi</h3>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="rounded-lg p-1.5 opacity-70 hover:bg-zinc-500/15 hover:opacity-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-zinc-500/10 p-3">
                <div>
                  <p className="font-bold">Tampilan Gelap (Dark Mode)</p>
                  <p className="text-[11px] opacity-65">
                    Nyaman untuk belajar di malam hari
                  </p>
                </div>
                <button
                  onClick={() => setDarkMode((d) => !d)}
                  className={`rounded-xl px-3 py-1.5 font-bold ${
                    darkMode
                      ? 'bg-teal-600 text-white'
                      : 'bg-zinc-300 text-zinc-900'
                  }`}
                >
                  {darkMode ? 'Aktif' : 'Nonaktif'}
                </button>
              </div>

              <div className="rounded-xl bg-zinc-500/10 p-3">
                <p className="font-bold">Versi Aplikasi</p>
                <p className="mt-0.5 opacity-75">
                  Nation Study V.2.1 (Multi-Sumber, Cropper Profil, Timer Fokus Lanjutan & Tutor AI Terintegrasi)
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
