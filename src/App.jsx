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
  CheckCircle2,
  XCircle,
  Camera,
  FolderOpen,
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
  // Tab navigasi bawah: 'belajar' | 'beranda' | 'profil'
  const [activeTab, setActiveTab] = useState('beranda');
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.THEME) === 'dark';
  });

  // Profil pengguna lokal (tanpa login)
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

  // Streak & progres belajar harian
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

  // Daftar Folder Belajar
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
  const [addMode, setAddMode] = useState(null); // 'paste' | 'file'
  const [pasteTitle, setPasteTitle] = useState('New Study');
  const [pasteContent, setPasteContent] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  // Simpan otomatis ke localStorage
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

  // Catat aktivitas belajar untuk streak harian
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

  // Buat folder baru "New Study"
  const createFolder = ({ title, sourceType, sourceText = '', fileData = null }) => {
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
      summary: '',
      flashcards: [],
      quiz: [],
      messages: [
        {
          role: 'ai',
          text: `Materi "${title.trim() || 'New Study'}" siap dipelajari! Pilih alat belajar di atas (Rangkuman, Flashcard, Latihan Soal) atau tanyakan apa saja di sini.`,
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

  // Upload File (PDF / TXT)
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 4 * 1024 * 1024) {
      alert('Ukuran file maksimal 4MB agar ringan diproses.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      const base64 = dataUrl.split(',')[1];
      createFolder({
        title: 'New Study',
        sourceType: 'file',
        sourceText: `File terlampir: ${file.name}`,
        fileData: {
          name: file.name,
          mimeType: file.type || 'application/pdf',
          base64,
        },
      });
    };
    reader.readAsDataURL(file);
  };

  // Backup & Restore JSON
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
          {/* Kiri: Nama Pengguna */}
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

          {/* Tengah: Judul Web "Nation Study" */}
          <button
            onClick={() => {
              setActiveFolderId(null);
              setActiveTab('beranda');
            }}
            className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-sky-500 to-emerald-500 bg-clip-text text-transparent"
          >
            Nation Study
          </button>

          {/* Kanan: Dark Mode & Pengaturan */}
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

        {/* Pita Teks Berjalan Tanpa Batas (Marquee) */}
        <div className="bg-gradient-to-r from-sky-600 via-teal-500 to-emerald-600 text-white text-xs font-medium py-1.5 overflow-hidden">
          <div className="animate-marquee">
            <span className="mx-6">
              🚀 Selamat datang di Nation Study — Ubah catatan sekolah jadi Rangkuman, Flashcard &amp; Kuis instan!
            </span>
            <span className="mx-6">
              🔥 Jaga Streak belajarmu setiap hari tanpa perlu ribet login!
            </span>
            <span className="mx-6">
              📚 Unggah materi pelajaranmu sekarang dan belajar lebih cepat bersama AI!
            </span>
            <span className="mx-6">
              🚀 Selamat datang di Nation Study — Ubah catatan sekolah jadi Rangkuman, Flashcard &amp; Kuis instan!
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
        {/* Teks Footer @2026 studylancar */}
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

        {/* Bilah Navigasi 3 Ikon (Belajar - Beranda - Profil) */}
        <nav
          className={`pointer-events-auto border-t backdrop-blur-md ${
            darkMode
              ? 'bg-slate-900/95 border-slate-800'
              : 'bg-white/95 border-slate-200'
          }`}
        >
          <div className="max-w-xl mx-auto px-6 h-16 flex items-center justify-around">
            <button
              onClick={() => {
                setActiveTab('belajar');
              }}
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
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-500/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!addMode ? (
              <div className="grid grid-cols-3 gap-3">
                {/* Pilihan 1: File */}
                <label className="cursor-pointer flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border-2 border-dashed border-sky-500/40 hover:border-sky-500 hover:bg-sky-500/5 transition text-center">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold">File</span>
                  <span className="text-[10px] opacity-60">PDF / TXT</span>
                  <input
                    type="file"
                    accept=".pdf,.txt,.md"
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

                {/* Pilihan 3: Gambar (Tahap 2) */}
                <button
                  onClick={() =>
                    alert(
                      'Fitur upload foto catatan/gambar akan diaktifkan pada pembaruan Tahap 2!'
                    )
                  }
                  className="relative flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border-2 border-dashed border-slate-400/30 opacity-75 text-center"
                >
                  <span className="absolute -top-2 right-1 bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                    Tahap 2
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-teal-500/15 text-teal-500 flex items-center justify-center">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold">Gambar</span>
                  <span className="text-[10px] opacity-60">Foto Catatan</span>
                </button>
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
      title: 'Rangkuman Otomatis',
      desc: 'Ubah catatan panjang jadi poin inti siap hafal.',
    },
    {
      icon: <Layers className="w-5 h-5 text-emerald-500" />,
      title: 'Flashcard Interaktif',
      desc: 'Kartu bolak-balik untuk menguji ingatanmu.',
    },
    {
      icon: <HelpCircle className="w-5 h-5 text-teal-500" />,
      title: 'Latihan Soal & Pembahasan',
      desc: 'Kuis pilihan ganda lengkap dengan penjelasan.',
    },
    {
      icon: <Sparkles className="w-5 h-5 text-sky-400" />,
      title: 'Ruang Chat AI Materi',
      desc: 'Tanya jawab langsung seputar isi pelajaranmu.',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Kartu Sambutan Utama */}
      <div className="rounded-3xl p-6 text-white bg-gradient-to-br from-sky-500 via-teal-500 to-emerald-500 shadow-lg shadow-emerald-500/20">
        <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-[11px] font-bold mb-3">
          Platform Belajar Pelajar Indonesia
        </span>
        <h1 className="text-2xl font-extrabold leading-snug mb-2">
          Halo, {profile.name}! Siap taklukkan materi hari ini?
        </h1>
        <p className="text-xs sm:text-sm text-white/90 leading-relaxed mb-5">
          <strong>Nation Study</strong> membantu kamu mengubah file pelajaran
          sekolah menjadi rangkuman, flashcard, dan latihan soal otomatis dalam
          hitungan detik—langsung tanpa perlu buat akun.
        </p>

        <button
          onClick={onStartStudy}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white text-teal-700 font-extrabold text-xs sm:text-sm shadow-md active:scale-95 transition"
        >
          Mulai Belajar Sekarang
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Ringkasan Statistik Cepat */}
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

      {/* Pengenalan Fitur Utama */}
      <div>
        <h2 className="text-sm font-extrabold mb-3">
          Apa yang Bisa Kamu Lakukan di Nation Study?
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
            Tekan tombol + untuk unggah materi pelajaran baru
          </p>
        </div>

        {/* Tombol + Utama */}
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
            Unggah file PDF atau tempel catatan pelajaranmu untuk membuat folder{' '}
            <strong>New Study</strong> otomatis.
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
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white flex items-center justify-center shrink-0">
                  <FolderOpen className="w-5 h-5" />
                </div>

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
                        {folder.fileData?.name || 'Catatan Teks'} •{' '}
                        {folder.createdAt}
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
   HALAMAN 2B: WORKSPACE DI DALAM FOLDER (ALA GEMINI NOTEBOOK + PELAJARIN.AI)
============================================================================ */
function FolderWorkspaceView({
  darkMode,
  folder,
  onBack,
  onUpdateFolder,
  onRecordActivity,
}) {
  const [toolTab, setToolTab] = useState('chat'); // 'chat' | 'rangkuman' | 'flashcard' | 'kuis'
  const [loading, setLoading] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [folderNameInput, setFolderNameInput] = useState(folder.title);

  // State Flashcard
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // State Kuis
  const [selectedAnswers, setSelectedAnswers] = useState({});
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
        onUpdateFolder(() => ({ flashcard: undefined, flashcards: parsed }));
        setCardIndex(0);
        setIsFlipped(false);
      } else if (mode === 'kuis') {
        const parsed = JSON.parse(data.result);
        onUpdateFolder(() => ({ quiz: parsed }));
        setSelectedAnswers({});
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
      soon: true,
    },
    {
      id: 'slide',
      label: 'Slide',
      icon: <Presentation className="w-3.5 h-3.5" />,
      soon: true,
    },
    {
      id: 'infographic',
      label: 'Infographic',
      icon: <BarChart3 className="w-3.5 h-3.5" />,
      soon: true,
    },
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
              if (t.soon) {
                alert(`Fitur ${t.label} akan hadir pada Tahap 2!`);
                return;
              }
              setToolTab(t.id);
              if (t.id === 'rangkuman' && !folder.summary && !loading) {
                callAI('rangkuman');
              }
              if (
                t.id === 'flashcard' &&
                folder.flashcards.length === 0 &&
                !loading
              ) {
                callAI('flashcard');
              }
              if (t.id === 'kuis' && folder.quiz.length === 0 && !loading) {
                callAI('kuis');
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
            {t.soon && (
              <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-500">
                Soon
              </span>
            )}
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
          ✨ AI Nation Study sedang menganalisis materi pelajaranmu...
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
      {toolTab === 'flashcard' && folder.flashcards.length > 0 && (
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
      {toolTab === 'kuis' && folder.quiz.length > 0 && (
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

  // Kompres foto profil agar ringan disimpan di localStorage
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
      {/* Kartu Foto Profil, Nama & Bio */}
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

      {/* Progres & Streak Belajar Harian */}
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
