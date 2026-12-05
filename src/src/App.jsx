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
  CheckCircle2,
  XCircle,
  Camera,
  FolderOpen,
  Lightbulb,
  Loader2,
} from 'lucide-react';

const STORAGE_KEYS = {
  PROFILE: 'nation_study_profile_v1',
  FOLDERS: 'nation_study_folders_v1',
  STREAK: 'nation_study_streak_v1',
  THEME: 'nation_study_theme_v1',
};

const getTodayKey = () => new Date().toISOString().split('T')[0];

const getYesterdayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
};

export default function App() {
  const [activeTab, setActiveTab] = useState('beranda');
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.THEME) === 'dark';
  });

  const [profile, setProfile] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROFILE));
      return (
        saved || {
          name: 'Pelajar Hebat',
          bio: 'Semangat belajar setiap hari bersama Nation Study!',
          avatar: '',
        }
      );
    } catch {
      return {
        name: 'Pelajar Hebat',
        bio: 'Semangat belajar setiap hari bersama Nation Study!',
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

  const [folders, setFolders] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.FOLDERS));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [activeFolderId, setActiveFolderId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addMode, setAddMode] = useState(null); // 'paste'
  const [pasteTitle, setPasteTitle] = useState('New Study');
  const [pasteContent, setPasteContent] = useState('');
  const [isReadingImage, setIsReadingImage] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.THEME, darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(streakData));
  }, [streakData]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FOLDERS, JSON.stringify(folders));
    } catch {
      alert('Memori penyimpanan browser penuh. Hapus folder lama yang tidak terpakai.');
    }
  }, [folders]);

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

  const createFolder = ({
    title,
    sourceType,
    sourceText = '',
    fileData = null,
    imagePreview = '',
  }) => {
    const newFolder = {
      id: Date.now().toString(),
      title: title.trim() || 'New Study',
      createdAt: new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      sourceType,
      sourceText,
      fileData,
      imagePreview,
      summary: '',
      flashcards: [],
      quiz: [],
      mindmap: null,
      slides: [],
      infographic: null,
      messages: [
        {
          role: 'ai',
          text: `Materi "${
            title.trim() || 'New Study'
          }" siap dipelajari! Pilih alat belajar di atas (Rangkuman, Flashcard, Latihan Soal, Mind-Map, Slide, Infographic) atau tanyakan apa saja di sini.`,
        },
      ],
    };

    setFolders((prev) => [newFolder, ...prev]);
    setActiveFolderId(newFolder.id);
    setActiveTab('belajar');
    setShowAddModal(false);
    setAddMode(null);
    setPasteTitle('New Study');
    setPasteContent('');
    recordStudyActivity();
  };

  const updateFolder = (folderId, updater) => {
    setFolders((prev) =>
      prev.map((f) => (f.id === folderId ? { ...f, ...updater(f) } : f))
    );
  };

  const deleteFolder = (folderId) => {
    setFolders((prev) => prev.filter((f) => f.id !== folderId));
    if (activeFolderId === folderId) setActiveFolderId(null);
  };

  // Upload File (.txt / .md)
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('Ukuran file teks maksimal 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const textContent = reader.result || '';
      createFolder({
        title: 'New Study',
        sourceType: 'file',
        sourceText: String(textContent),
        fileData: { name: file.name, mimeType: file.type || 'text/plain' },
      });
    };
    reader.readAsText(file);
  };

  // Upload Gambar / Foto Catatan -> Kompres + Ekstrak Teks lewat Vision AI
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsReadingImage(true);
    const img = new Image();
    const reader = new FileReader();

    reader.onload = () => {
      img.src = reader.result;
      img.onload = async () => {
        try {
          const maxDim = 1024;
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

          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.78);
          const base64 = compressedDataUrl.split(',')[1];

          // Buat thumbnail kecil untuk disimpan di localStorage
          const thumbCanvas = document.createElement('canvas');
          thumbCanvas.width = 240;
          thumbCanvas.height = Math.round((240 * height) / width);
          thumbCanvas
            .getContext('2d')
            .drawImage(img, 0, 0, thumbCanvas.width, thumbCanvas.height);
          const thumbUrl = thumbCanvas.toDataURL('image/jpeg', 0.65);

          const res = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: 'extract_image',
              fileData: {
                name: file.name,
                mimeType: 'image/jpeg',
                base64,
              },
            }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Gagal membaca teks dari gambar.');
          }

          createFolder({
            title: 'New Study',
            sourceType: 'image',
            sourceText: data.result,
            fileData: { name: file.name, mimeType: 'image/jpeg' },
            imagePreview: thumbUrl,
          });
        } catch (err) {
          alert(err.message);
        } finally {
          setIsReadingImage(false);
        }
      };
    };

    reader.readAsDataURL(file);
  };

  const exportBackup = () => {
    const blob = new Blob(
      [JSON.stringify({ profile, streakData, folders }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nation-study-backup-${getTodayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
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
        if (Array.isArray(parsed.folders)) setFolders(parsed.folders);
        alert('Data berhasil dipulihkan!');
        setShowSettings(false);
      } catch {
        alert('File backup tidak valid.');
      }
    };
    reader.readAsText(file);
  };

  const activeFolder = folders.find((f) => f.id === activeFolderId);

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 ${
        darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'
      }`}
    >
      {/* ================= HEADER TETAP (ATAS) ================= */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          darkMode
            ? 'bg-slate-900/90 border-slate-800'
            : 'bg-white/90 border-slate-200/80'
        }`}
      >
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <button
            onClick={() => {
              setActiveFolderId(null);
              setActiveTab('profil');
            }}
            className="flex items-center gap-2 min-w-0 max-w-[30%] text-left group"
            title="Buka Profil"
          >
            {profile.avatar ? (
              <img
                src={profile.avatar}
                alt="Avatar"
                className="w-7 h-7 rounded-full object-cover ring-2 ring-emerald-500/60 shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-sky-500 to-emerald-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {profile.name.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="text-xs font-semibold truncate group-hover:text-emerald-500 transition">
              {profile.name}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveFolderId(null);
              setActiveTab('beranda');
            }}
            className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-sky-500 to-emerald-500 bg-clip-text text-transparent"
          >
            Nation Study
          </button>

          <div className="flex items-center justify-end gap-1.5 min-w-[30%]">
            <button
              onClick={() => setDarkMode(!darkMode)}
              aria-label="Ganti Tema"
              className={`p-2 rounded-xl transition ${
                darkMode
                  ? 'bg-slate-800 text-amber-400 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setShowSettings(true)}
              aria-label="Pengaturan"
              className={`p-2 rounded-xl transition ${
                darkMode
                  ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Marquee Tanpa Batas */}
        <div className="bg-gradient-to-r from-sky-600 via-teal-500 to-emerald-600 text-white text-xs font-medium py-1.5 overflow-hidden">
          <div className="animate-marquee">
            <span className="mx-6">
              🚀 Selamat datang di Nation Study — Ubah foto catatan &amp; teks jadi Rangkuman, Flashcard, Mind-Map, Slide &amp; Infographic!
            </span>
            <span className="mx-6">
              🔥 Jaga Streak belajarmu setiap hari tanpa perlu ribet login!
            </span>
            <span className="mx-6">
              📚 Unggah materi pelajaranmu sekarang dan belajar lebih cepat bersama AI!
            </span>
            <span className="mx-6">
              🚀 Selamat datang di Nation Study — Ubah foto catatan &amp; teks jadi Rangkuman, Flashcard, Mind-Map, Slide &amp; Infographic!
            </span>
            <span className="mx-6">
              🔥 Jaga Streak belajarmu setiap hari tanpa perlu ribet login!
            </span>
            <span className="mx-6">
              📚 Unggah materi pelajaranmu sekarang dan belajar lebih cepat bersama AI!
            </span>
          </div>
        </div>
      </header>

      {/* ================= ISI HALAMAN UTAMA ================= */}
      <main className="flex-1 max-w-xl w-full mx-auto px-4 pt-5 pb-28">
        {activeTab === 'beranda' && (
          <BerandaView
            darkMode={darkMode}
            profile={profile}
            streakData={streakData}
            folderCount={folders.length}
            onStartStudy={() => setActiveTab('belajar')}
          />
        )}

        {activeTab === 'belajar' && !activeFolder && (
          <BelajarListView
            darkMode={darkMode}
            folders={folders}
            onOpenFolder={(id) => setActiveFolderId(id)}
            onRenameFolder={(id, newName) =>
              updateFolder(id, () => ({ title: newName.trim() || 'New Study' }))
            }
            onDeleteFolder={deleteFolder}
            onOpenAddModal={() => {
              setAddMode(null);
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
            onRecordActivity={recordStudyActivity}
          />
        )}

        {activeTab === 'profil' && (
          <ProfilView
            darkMode={darkMode}
            profile={profile}
            setProfile={setProfile}
            streakData={streakData}
            folderCount={folders.length}
          />
        )}
      </main>

      {/* ================= FOOTER & NAVIGASI BAWAH ================= */}
      <div className="fixed bottom-0 inset-x-0 z-30 pointer-events-none">
        <div className="text-center pb-1.5">
          <span
            className={`pointer-events-auto inline-block px-3 py-0.5 rounded-full text-[11px] font-medium backdrop-blur-sm ${
              darkMode
                ? 'bg-slate-900/80 text-slate-400'
                : 'bg-white/80 text-slate-500'
            }`}
          >
            @2026 studylancar
          </span>
        </div>

        <nav
          className={`pointer-events-auto border-t backdrop-blur-md ${
            darkMode
              ? 'bg-slate-900/95 border-slate-800'
              : 'bg-white/95 border-slate-200'
          }`}
        >
          <div className="max-w-xl mx-auto px-6 h-16 flex items-center justify-around">
            <button
              onClick={() => setActiveTab('belajar')}
              className={`flex flex-col items-center justify-center gap-1 px-4 py-1.5 rounded-2xl transition ${
                activeTab === 'belajar'
                  ? 'text-emerald-500 font-bold'
                  : darkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <div
                className={`p-1.5 rounded-xl transition ${
                  activeTab === 'belajar'
                    ? 'bg-gradient-to-r from-sky-500/15 to-emerald-500/20 text-emerald-500'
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
                  ? 'text-sky-500 font-bold'
                  : darkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <div
                className={`p-1.5 rounded-xl transition ${
                  activeTab === 'beranda'
                    ? 'bg-gradient-to-r from-sky-500/20 to-emerald-500/15 text-sky-500'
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
                  ? 'text-emerald-500 font-bold'
                  : darkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <div
                className={`p-1.5 rounded-xl transition ${
                  activeTab === 'profil'
                    ? 'bg-gradient-to-r from-sky-500/15 to-emerald-500/20 text-emerald-500'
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

      {/* ================= MODAL TAMBAH MATERI (+) ================= */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-3xl p-5 shadow-2xl border ${
              darkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base">Tambah Materi Belajar</h3>
              <button
                disabled={isReadingImage}
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-500/10 disabled:opacity-40"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isReadingImage ? (
              <div className="py-8 text-center space-y-3">
                <Loader2 className="w-9 h-9 mx-auto text-emerald-500 animate-spin" />
                <p className="text-sm font-bold">
                  Membaca tulisan dari foto catatan...
                </p>
                <p className="text-xs opacity-70">
                  Tunggu sebentar, AI sedang menyalin teks pelajaranmu ke folder
                  New Study.
                </p>
              </div>
            ) : !addMode ? (
              <div className="grid grid-cols-3 gap-3">
                {/* Pilihan 1: File */}
                <label className="cursor-pointer flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border-2 border-dashed border-sky-500/40 hover:border-sky-500 hover:bg-sky-500/5 transition text-center">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold">File</span>
                  <span className="text-[10px] opacity-60">TXT / MD</span>
                  <input
                    type="file"
                    accept=".txt,.md,text/plain"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                {/* Pilihan 2: Copy-Paste */}
                <button
                  onClick={() => setAddMode('paste')}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border-2 border-dashed border-emerald-500/40 hover:border-emerald-500 hover:bg-emerald-500/5 transition text-center"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                    <ClipboardPaste className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold">Copy-Paste</span>
                  <span className="text-[10px] opacity-60">Tempel Teks</span>
                </button>

                {/* Pilihan 3: Gambar (Aktif di Tahap 2!) */}
                <label className="cursor-pointer flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border-2 border-dashed border-teal-500/40 hover:border-teal-500 hover:bg-teal-500/5 transition text-center">
                  <div className="w-10 h-10 rounded-xl bg-teal-500/15 text-teal-500 flex items-center justify-center">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold">Gambar</span>
                  <span className="text-[10px] opacity-60">Foto Catatan</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nama Folder
                  </label>
                  <input
                    type="text"
                    value={pasteTitle}
                    onChange={(e) => setPasteTitle(e.target.value)}
                    placeholder="New Study"
                    className={`w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none focus:border-emerald-500 ${
                      darkMode
                        ? 'bg-slate-800 border-slate-700'
                        : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Tempel Teks Materi Pelajaran
                  </label>
                  <textarea
                    rows={5}
                    value={pasteContent}
                    onChange={(e) => setPasteContent(e.target.value)}
                    placeholder="Tempel ringkasan bab, catatan sekolah, atau artikel pelajaran di sini..."
                    className={`w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none focus:border-emerald-500 ${
                      darkMode
                        ? 'bg-slate-800 border-slate-700'
                        : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => setAddMode(null)}
                    className="flex-1 py-2.5 rounded-xl text-xs font-semibold border border-slate-400/30"
                  >
                    Kembali
                  </button>
                  <button
                    onClick={() => {
                      if (!pasteContent.trim()) {
                        alert('Silakan tempel teks materi terlebih dahulu.');
                        return;
                      }
                      createFolder({
                        title: pasteTitle,
                        sourceType: 'paste',
                        sourceText: pasteContent,
                      });
                    }}
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-500 to-emerald-500 shadow-md"
                  >
                    Buat Folder Study
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= MODAL PENGATURAN ================= */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-sm rounded-3xl p-5 shadow-2xl border ${
              darkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base">Pengaturan</h3>
              <button
                onClick={() => setShowSettings(false)}
                className="p-1.5 rounded-full hover:bg-slate-500/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div
                className={`p-3.5 rounded-2xl ${
                  darkMode ? 'bg-slate-800/80' : 'bg-slate-100'
                }`}
              >
                <p className="font-bold mb-1">Penyimpanan Tanpa Log-In</p>
                <p className="opacity-75 leading-relaxed">
                  Semua folder belajar, profil, dan streak tersimpan langsung di
                  memori HP-mu. Gunakan tombol di bawah untuk mencadangkan data.
                </p>
              </div>

              <button
                onClick={exportBackup}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-white bg-gradient-to-r from-sky-500 to-emerald-500"
              >
                <Download className="w-4 h-4" />
                Simpan Cadangan Data (.json)
              </button>

              <label className="cursor-pointer w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold border border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10 transition">
                <Upload className="w-4 h-4" />
                Pulihkan Data (.json)
                <input
                  type="file"
                  accept=".json"
                  onChange={importBackup}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   HALAMAN 1: BERANDA (TENGAH)
============================================================================ */
function BerandaView({ darkMode, profile, streakData, folderCount, onStartStudy }) {
  const features = [
    {
      icon: <FileText className="w-5 h-5 text-sky-500" />,
      title: 'Rangkuman & Mind-Map',
      desc: 'Ubah teks atau foto catatan menjadi poin inti dan peta konsep.',
    },
    {
      icon: <Layers className="w-5 h-5 text-emerald-500" />,
      title: 'Flashcard Interaktif',
      desc: 'Kartu bolak-balik untuk menguji ingatanmu sebelum ujian.',
    },
    {
      icon: <HelpCircle className="w-5 h-5 text-teal-500" />,
      title: 'Latihan Soal & Pembahasan',
      desc: 'Kuis pilihan ganda lengkap dengan kunci dan penjelasan.',
    },
    {
      icon: <Presentation className="w-5 h-5 text-sky-400" />,
      title: 'Slide & Infographic',
      desc: 'Tampilan visual ringkas untuk presentasi dan hafalan cepat.',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-3xl p-6 text-white bg-gradient-to-br from-sky-500 via-teal-500 to-emerald-500 shadow-lg shadow-emerald-500/20">
        <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-[11px] font-bold mb-3">
          Platform Belajar Pelajar Indonesia
        </span>
        <h1 className="text-2xl font-extrabold leading-snug mb-2">
          Halo, {profile.name}! Siap taklukkan materi hari ini?
        </h1>
        <p className="text-xs sm:text-sm text-white/90 leading-relaxed mb-5">
          <strong>Nation Study</strong> membantu kamu mengubah foto catatan dan
          materi sekolah menjadi rangkuman, flashcard, kuis, mind-map, slide,
          hingga infografis otomatis—langsung tanpa perlu buat akun.
        </p>

        <button
          onClick={onStartStudy}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white text-teal-700 font-extrabold text-xs sm:text-sm shadow-md active:scale-95 transition"
        >
          Mulai Belajar Sekarang
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 ${
            darkMode
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-slate-200/80'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-500 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <p className="text-lg font-extrabold">{streakData.count} Hari</p>
            <p className="text-[11px] opacity-65">Streak Belajar</p>
          </div>
        </div>

        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 ${
            darkMode
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-slate-200/80'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0">
            <FolderOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-lg font-extrabold">{folderCount} Folder</p>
            <p className="text-[11px] opacity-65">Materi Tersimpan</p>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-sm font-extrabold mb-3">
          Alat Belajar Lengkap di Nation Study
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {features.map((item, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-2xl border ${
                darkMode
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200/80'
              }`}
            >
              <div className="mb-2">{item.icon}</div>
              <h3 className="text-xs font-bold mb-1">{item.title}</h3>
              <p className="text-[11px] opacity-70 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   HALAMAN 2A: DAFTAR FOLDER BELAJAR & TOMBOL (+)
============================================================================ */
function BelajarListView({
  darkMode,
  folders,
  onOpenFolder,
  onRenameFolder,
  onDeleteFolder,
  onOpenAddModal,
}) {
  const [editingId, setEditingId] = useState(null);
  const [tempName, setTempName] = useState('');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-extrabold">Ruang Belajar</h1>
          <p className="text-xs opacity-70">
            Tekan tombol + untuk unggah foto catatan atau teks
          </p>
        </div>

        <button
          onClick={onOpenAddModal}
          aria-label="Tambah Materi"
          className="w-11 h-11 rounded-2xl bg-gradient-to-r from-sky-500 to-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/25 active:scale-95 transition"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>

      {folders.length === 0 ? (
        <div
          className={`rounded-3xl p-8 text-center border-2 border-dashed ${
            darkMode
              ? 'bg-slate-900/50 border-slate-800'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-sky-500/15 to-emerald-500/15 text-emerald-500 flex items-center justify-center">
            <BookOpen className="w-7 h-7" />
          </div>
          <h3 className="font-bold text-sm mb-1">Belum Ada Folder Belajar</h3>
          <p className="text-xs opacity-70 mb-4 max-w-xs mx-auto">
            Unggah foto catatan buku atau tempel teks pelajaranmu untuk membuat
            folder <strong>New Study</strong> otomatis.
          </p>
          <button
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-500 to-emerald-500"
          >
            <Plus className="w-4 h-4" />
            Buat New Study
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {folders.map((folder) => (
            <div
              key={folder.id}
              className={`p-4 rounded-2xl border flex items-center justify-between gap-3 transition ${
                darkMode
                  ? 'bg-slate-900 border-slate-800 hover:border-emerald-500/50'
                  : 'bg-white border-slate-200 hover:border-emerald-500/50'
              }`}
            >
              <div
                onClick={() => editingId !== folder.id && onOpenFolder(folder.id)}
                className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
              >
                {folder.imagePreview ? (
                  <img
                    src={folder.imagePreview}
                    alt="Preview"
                    className="w-11 h-11 rounded-2xl object-cover shrink-0 ring-2 ring-emerald-500/40"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white flex items-center justify-center shrink-0">
                    <FolderOpen className="w-5 h-5" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  {editingId === folder.id ? (
                    <div
                      className="flex items-center gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={tempName}
                        onChange={(e) => setTempName(e.target.value)}
                        autoFocus
                        className={`w-full px-2.5 py-1 rounded-lg text-xs font-bold border outline-none ${
                          darkMode
                            ? 'bg-slate-800 border-slate-600'
                            : 'bg-slate-50 border-slate-300'
                        }`}
                      />
                      <button
                        onClick={() => {
                          onRenameFolder(folder.id, tempName);
                          setEditingId(null);
                        }}
                        className="p-1.5 rounded-lg bg-emerald-500 text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <h3 className="font-bold text-sm truncate">
                        {folder.title}
                      </h3>
                      <p className="text-[11px] opacity-60 truncate">
                        {folder.sourceType === 'image'
                          ? 'Foto Catatan'
                          : folder.fileData?.name || 'Catatan Teks'}{' '}
                        • {folder.createdAt}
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
                  }}
                  title="Ubah Nama Folder"
                  className="p-2 rounded-xl hover:bg-sky-500/10 text-sky-500"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Hapus folder "${folder.title}"?`)) {
                      onDeleteFolder(folder.id);
                    }
                  }}
                  title="Hapus Folder"
                  className="p-2 rounded-xl hover:bg-rose-500/10 text-rose-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   HALAMAN 2B: WORKSPACE DI DALAM FOLDER (SEMUA 7 FITUR AKTIF)
============================================================================ */
function FolderWorkspaceView({
  darkMode,
  folder,
  onBack,
  onUpdateFolder,
  onRecordActivity,
}) {
  const [toolTab, setToolTab] = useState('chat');
  const [loading, setLoading] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [folderNameInput, setFolderNameInput] = useState(folder.title);

  // State Flashcard
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // State Kuis
  const [selectedAnswers, setSelectedAnswers] = useState({});

  // State Slide
  const [slideIndex, setSlideIndex] = useState(0);

  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [folder.messages, toolTab]);

  const callAI = async (mode, customPrompt = '') => {
    setLoading(true);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          sourceText: folder.sourceText,
          fileData: folder.fileData,
          userPrompt: customPrompt,
          chatHistory: folder.messages,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memproses AI.');
      }

      onRecordActivity();

      if (mode === 'rangkuman') {
        onUpdateFolder(() => ({ summary: data.result }));
      } else if (mode === 'flashcard') {
        const parsed = JSON.parse(data.result);
        onUpdateFolder(() => ({ flashcards: parsed }));
        setCardIndex(0);
        setIsFlipped(false);
      } else if (mode === 'kuis') {
        const parsed = JSON.parse(data.result);
        onUpdateFolder(() => ({ quiz: parsed }));
        setSelectedAnswers({});
      } else if (mode === 'mindmap') {
        const parsed = JSON.parse(data.result);
        onUpdateFolder(() => ({ mindmap: parsed }));
      } else if (mode === 'slide') {
        const parsed = JSON.parse(data.result);
        onUpdateFolder(() => ({ slides: parsed }));
        setSlideIndex(0);
      } else if (mode === 'infographic') {
        const parsed = JSON.parse(data.result);
        onUpdateFolder(() => ({ infographic: parsed }));
      } else {
        onUpdateFolder((prev) => ({
          messages: [...prev.messages, { role: 'ai', text: data.result }],
        }));
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || loading) return;
    const question = chatInput.trim();
    setChatInput('');
    onUpdateFolder((prev) => ({
      messages: [...prev.messages, { role: 'user', text: question }],
    }));
    callAI('chat', question);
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
  ];

  const branchColors = [
    'border-sky-500 bg-sky-500/10 text-sky-500',
    'border-emerald-500 bg-emerald-500/10 text-emerald-500',
    'border-teal-500 bg-teal-500/10 text-teal-500',
    'border-cyan-500 bg-cyan-500/10 text-cyan-500',
    'border-indigo-500 bg-indigo-500/10 text-indigo-500',
  ];

  return (
    <div className="space-y-4">
      {/* Bar Judul Folder */}
      <div className="flex items-center gap-2">
        <button
          onClick={onBack}
          className={`p-2 rounded-xl border ${
            darkMode
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-slate-200'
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
                  ? 'bg-slate-800 border-slate-700'
                  : 'bg-white border-slate-300'
              }`}
            />
            <button
              onClick={() => {
                onUpdateFolder(() => ({
                  title: folderNameInput.trim() || 'New Study',
                }));
                setIsRenaming(false);
              }}
              className="p-2 rounded-xl bg-emerald-500 text-white"
            >
              <Check className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <h2 className="font-extrabold text-base truncate">{folder.title}</h2>
            <button
              onClick={() => {
                setFolderNameInput(folder.title);
                setIsRenaming(true);
              }}
              className="p-1 text-sky-500"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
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
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold transition ${
              toolTab === t.id
                ? 'bg-gradient-to-r from-sky-500 to-emerald-500 text-white shadow-sm'
                : darkMode
                ? 'bg-slate-900 border border-slate-800 text-slate-300'
                : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* Status Loading AI */}
      {loading && (
        <div
          className={`p-4 rounded-2xl border text-center text-xs font-semibold animate-pulse ${
            darkMode
              ? 'bg-slate-900 border-emerald-500/40 text-emerald-400'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          ✨ AI Nation Study sedang menyusun materi belajarmu...
        </div>
      )}

      {/* TAB 1: CHAT AI */}
      {toolTab === 'chat' && (
        <div
          className={`rounded-3xl border p-4 flex flex-col h-[54vh] ${
            darkMode
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-slate-200'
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
                      ? 'bg-gradient-to-r from-sky-500 to-emerald-500 text-white rounded-br-sm'
                      : darkMode
                      ? 'bg-slate-800 text-slate-100 rounded-bl-sm'
                      : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleSendChat} className="mt-3 flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Tanya materi ini ke AI..."
              className={`flex-1 px-3.5 py-2.5 rounded-xl text-xs border outline-none focus:border-emerald-500 ${
                darkMode
                  ? 'bg-slate-800 border-slate-700'
                  : 'bg-slate-50 border-slate-300'
              }`}
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-white flex items-center justify-center disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: RANGKUMAN */}
      {toolTab === 'rangkuman' && (
        <div
          className={`rounded-3xl border p-5 space-y-3 ${
            darkMode
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-emerald-500">
              Rangkuman Materi
            </h3>
            <button
              onClick={() => callAI('rangkuman')}
              disabled={loading}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-500"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Buat Ulang
            </button>
          </div>
          <div className="text-xs leading-relaxed whitespace-pre-wrap">
            {folder.summary || 'Belum ada rangkuman. Tekan Buat Ulang.'}
          </div>
        </div>
      )}

      {/* TAB 3: FLASHCARD */}
      {toolTab === 'flashcard' && folder.flashcards?.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>
              Kartu {cardIndex + 1} dari {folder.flashcards.length}
            </span>
            <button
              onClick={() => callAI('flashcard')}
              disabled={loading}
              className="text-sky-500 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Kartu Baru
            </button>
          </div>

          <div
            onClick={() => setIsFlipped(!isFlipped)}
            className={`cursor-pointer min-h-[210px] rounded-3xl p-6 border-2 flex flex-col items-center justify-center text-center shadow-md transition ${
              isFlipped
                ? 'border-emerald-500 bg-gradient-to-br from-emerald-500/10 to-sky-500/10'
                : darkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-500 mb-3">
              {isFlipped ? 'Jawaban' : 'Pertanyaan (Ketuk untuk balik)'}
            </span>
            <p className="text-sm sm:text-base font-bold leading-relaxed">
              {isFlipped
                ? folder.flashcards[cardIndex]?.back
                : folder.flashcards[cardIndex]?.front}
            </p>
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
                darkMode ? 'border-slate-700' : 'border-slate-300'
              }`}
            >
              Sebelumnya
            </button>
            <button
              onClick={() => {
                setIsFlipped(false);
                setCardIndex((prev) => (prev + 1) % folder.flashcards.length);
              }}
              className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-500 to-emerald-500"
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
              className="text-xs font-bold text-sky-500 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Soal Baru
            </button>
          </div>

          {folder.quiz.map((q, qIdx) => {
            const chosen = selectedAnswers[qIdx];
            const isAnswered = chosen !== undefined;

            return (
              <div
                key={qIdx}
                className={`p-4 rounded-2xl border space-y-3 ${
                  darkMode
                    ? 'bg-slate-900 border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <p className="text-xs font-bold leading-relaxed">
                  {qIdx + 1}. {q.question}
                </p>

                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    let style = darkMode
                      ? 'bg-slate-800/80 border-slate-700'
                      : 'bg-slate-50 border-slate-200';

                    if (isAnswered) {
                      if (optIdx === q.answerIndex) {
                        style =
                          'bg-emerald-500/20 border-emerald-500 text-emerald-500 font-bold';
                      } else if (optIdx === chosen) {
                        style =
                          'bg-rose-500/20 border-rose-500 text-rose-500 font-bold';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        disabled={isAnswered}
                        onClick={() =>
                          setSelectedAnswers((prev) => ({
                            ...prev,
                            [qIdx]: optIdx,
                          }))
                        }
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition ${style}`}
                      >
                        <span>{opt}</span>
                        {isAnswered && optIdx === q.answerIndex && (
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                        )}
                        {isAnswered &&
                          optIdx === chosen &&
                          optIdx !== q.answerIndex && (
                            <XCircle className="w-4 h-4 shrink-0 text-rose-500" />
                          )}
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <div className="p-3 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 text-[11px] leading-relaxed">
                    <strong>Pembahasan:</strong> {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 5: MIND-MAP (BARU TAHAP 2) */}
      {toolTab === 'mindmap' && folder.mindmap && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold">Peta Konsep (Mind-Map)</h3>
            <button
              onClick={() => callAI('mindmap')}
              disabled={loading}
              className="text-xs font-bold text-sky-500 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Buat Ulang
            </button>
          </div>

          {/* Simpul Pusat */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-500 to-emerald-500 text-white text-center shadow-md">
            <span className="text-[10px] uppercase tracking-wider font-bold opacity-85">
              Topik Utama
            </span>
            <h4 className="text-base font-extrabold mt-0.5">
              {folder.mindmap.centralTopic}
            </h4>
          </div>

          {/* Cabang-Cabang Subtopik */}
          <div className="relative pl-4 border-l-2 border-emerald-500/40 space-y-3">
            {Array.isArray(folder.mindmap.branches) &&
              folder.mindmap.branches.map((branch, idx) => {
                const badgeStyle = branchColors[idx % branchColors.length];
                return (
                  <div
                    key={idx}
                    className={`relative p-4 rounded-2xl border ${
                      darkMode
                        ? 'bg-slate-900 border-slate-800'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <span className="absolute -left-[21px] top-5 w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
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
                              darkMode ? 'bg-slate-800/70' : 'bg-slate-50'
                            }`}
                          >
                            <span className="text-emerald-500 font-bold">•</span>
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

      {/* TAB 6: SLIDE PRESENTASI (BARU TAHAP 2) */}
      {toolTab === 'slide' && folder.slides?.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>
              Slide {slideIndex + 1} dari {folder.slides.length}
            </span>
            <button
              onClick={() => callAI('slide')}
              disabled={loading}
              className="text-sky-500 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Slide Baru
            </button>
          </div>

          {/* Kartu Slide */}
          <div
            className={`rounded-3xl border overflow-hidden shadow-md ${
              darkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="h-2 bg-gradient-to-r from-sky-500 to-emerald-500" />
            <div className="p-5 sm:p-6 min-h-[250px] flex flex-col justify-between space-y-4">
              <div>
                <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 mb-2">
                  Slide {slideIndex + 1}
                </span>
                <h4 className="text-base sm:text-lg font-extrabold leading-snug mb-3">
                  {folder.slides[slideIndex]?.title}
                </h4>
                <ul className="space-y-2">
                  {folder.slides[slideIndex]?.points?.map((pt, pIdx) => (
                    <li
                      key={pIdx}
                      className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed"
                    >
                      <span className="w-5 h-5 rounded-full bg-sky-500/15 text-sky-500 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {pIdx + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {folder.slides[slideIndex]?.note && (
                <div
                  className={`p-3 rounded-2xl text-[11px] leading-relaxed flex items-start gap-2 ${
                    darkMode
                      ? 'bg-slate-800/90 text-slate-300'
                      : 'bg-sky-50 text-slate-700'
                  }`}
                >
                  <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>{folder.slides[slideIndex].note}</span>
                </div>
              )}
            </div>
          </div>

          {/* Kontrol Slide */}
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() =>
                setSlideIndex((prev) =>
                  prev > 0 ? prev - 1 : folder.slides.length - 1
                )
              }
              className={`inline-flex items-center justify-center gap-1 px-4 py-2.5 rounded-xl text-xs font-bold border ${
                darkMode ? 'border-slate-700' : 'border-slate-300'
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
                    idx === slideIndex
                      ? 'w-5 bg-emerald-500'
                      : 'w-2 bg-slate-400/40'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={() =>
                setSlideIndex((prev) => (prev + 1) % folder.slides.length)
              }
              className="inline-flex items-center justify-center gap-1 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-500 to-emerald-500"
            >
              Lanjut
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 7: INFOGRAPHIC (BARU TAHAP 2) */}
      {toolTab === 'infographic' && folder.infographic && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold">Poster Infographic</h3>
            <button
              onClick={() => callAI('infographic')}
              disabled={loading}
              className="text-xs font-bold text-sky-500 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Buat Ulang
            </button>
          </div>

          <div
            className={`rounded-3xl border overflow-hidden shadow-md ${
              darkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            {/* Header Poster */}
            <div className="p-5 bg-gradient-to-br from-sky-600 via-teal-500 to-emerald-500 text-white text-center">
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-white/20 mb-2">
                NATION STUDY INFOGRAPHIC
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
              {/* Kotak Konsep Kunci */}
              {Array.isArray(folder.infographic.highlights) &&
                folder.infographic.highlights.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {folder.infographic.highlights.map((hl, idx) => (
                      <div
                        key={idx}
                        className={`p-3.5 rounded-2xl border ${
                          darkMode
                            ? 'bg-slate-800/70 border-slate-700'
                            : 'bg-sky-50/70 border-sky-100'
                        }`}
                      >
                        <p className="text-[11px] font-extrabold text-sky-500 uppercase mb-1">
                          {hl.label}
                        </p>
                        <p className="text-xs leading-relaxed">{hl.value}</p>
                      </div>
                    ))}
                  </div>
                )}

              {/* Alur Bertahap */}
              {Array.isArray(folder.infographic.steps) &&
                folder.infographic.steps.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-500">
                      Poin Utama &amp; Alur Materi
                    </p>
                    {folder.infographic.steps.map((st, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </div>
                        <div
                          className={`flex-1 p-3 rounded-2xl ${
                            darkMode ? 'bg-slate-800/60' : 'bg-slate-50'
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

              {/* Kotak Kesimpulan / Intisari */}
              {folder.infographic.takeaway && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-500/15 to-emerald-500/15 border border-emerald-500/30">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-500 mb-1">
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
    </div>
  );
}

/* ============================================================================
   HALAMAN 3: PROFIL & STREAK HARIAN (KANAN)
============================================================================ */
function ProfilView({ darkMode, profile, setProfile, streakData, folderCount }) {
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name);
  const [bioInput, setBioInput] = useState(profile.bio);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    const reader = new FileReader();
    reader.onload = () => {
      img.src = reader.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 160;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, size, size);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        setProfile((prev) => ({ ...prev, avatar: compressed }));
      };
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      <div
        className={`rounded-3xl p-6 border text-center ${
          darkMode
            ? 'bg-slate-900 border-slate-800'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="relative w-24 h-24 mx-auto mb-3">
          {profile.avatar ? (
            <img
              src={profile.avatar}
              alt="Foto Profil"
              className="w-24 h-24 rounded-full object-cover ring-4 ring-emerald-500/40"
            />
          ) : (
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-sky-500 to-emerald-500 text-white text-3xl font-extrabold flex items-center justify-center ring-4 ring-emerald-500/30">
              {profile.name.charAt(0).toUpperCase()}
            </div>
          )}

          <label className="cursor-pointer absolute bottom-0 right-0 w-8 h-8 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-md hover:bg-sky-600 transition">
            <Camera className="w-4 h-4" />
            <input
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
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
                className={`w-full mt-1 px-3 py-2 rounded-xl text-xs border outline-none ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700'
                    : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="text-[11px] font-bold">Bio Singkat</label>
              <textarea
                rows={2}
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                className={`w-full mt-1 px-3 py-2 rounded-xl text-xs border outline-none ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700'
                    : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <button
              onClick={() => {
                setProfile((prev) => ({
                  ...prev,
                  name: nameInput.trim() || 'Pelajar Hebat',
                  bio: bioInput.trim() || 'Semangat belajar!',
                }));
                setEditing(false);
              }}
              className="w-full py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-500 to-emerald-500"
            >
              Simpan Profil
            </button>
          </div>
        ) : (
          <>
            <h2 className="text-lg font-extrabold">{profile.name}</h2>
            <p className="text-xs opacity-75 mt-1 max-w-xs mx-auto leading-relaxed">
              {profile.bio}
            </p>
            <button
              onClick={() => {
                setNameInput(profile.name);
                setBioInput(profile.bio);
                setEditing(true);
              }}
              className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-sky-500 bg-sky-500/10"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit Nama &amp; Bio
            </button>
          </>
        )}
      </div>

      <div
        className={`rounded-3xl p-5 border space-y-4 ${
          darkMode
            ? 'bg-slate-900 border-slate-800'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-sm">Progres &amp; Streak Harian</h3>
            <p className="text-[11px] opacity-65">
              Belajar tiap hari agar api streak tetap menyala
            </p>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-extrabold text-sm">
            <Flame className="w-4 h-4" />
            {streakData.count} Hari
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div
            className={`p-3.5 rounded-2xl ${
              darkMode ? 'bg-slate-800/80' : 'bg-slate-100'
            }`}
          >
            <p className="text-xl font-extrabold text-sky-500">{folderCount}</p>
            <p className="text-[11px] opacity-75">Total Folder Materi</p>
          </div>
          <div
            className={`p-3.5 rounded-2xl ${
              darkMode ? 'bg-slate-800/80' : 'bg-slate-100'
            }`}
          >
            <p className="text-xl font-extrabold text-emerald-500">
              {streakData.totalActivities || 0}
            </p>
            <p className="text-[11px] opacity-75">Sesi Belajar Selesai</p>
          </div>
        </div>
      </div>
    </div>
  );
}
