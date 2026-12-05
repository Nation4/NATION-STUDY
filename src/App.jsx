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
  Copy,
} from 'lucide-react';

const STORAGE_KEYS = {
  PROFILE: 'nation_study_profile_v1',
  FOLDERS: 'nation_study_folders_v1',
  STREAK: 'nation_study_streak_v1',
  THEME: 'nation_study_theme_v1',
  STATS: 'nation_study_stats_v1',
  QUOTA: 'nation_study_quota_v1',
};

const QUOTA_PLANS = {
  standard: {
    id: 'standard',
    label: 'Standar Harian',
    desc: 'Hemat kuota server untuk pemakaian publik',
    maxImageScans: 3,
    maxAiGenerations: 15,
  },
  intensive: {
    id: 'intensive',
    label: 'Mode Ujian (Intensif)',
    desc: 'Batas lebih longgar saat persiapan ujian',
    maxImageScans: 8,
    maxAiGenerations: 40,
  },
};

const getTodayKey = () => new Date().toISOString().split('T')[0];

const getYesterdayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
};

const FOCUS_PRESETS = {
  focus25: { id: 'focus25', label: 'Fokus 25m', minutes: 25, isBreak: false },
  sprint15: { id: 'sprint15', label: 'Sprint 15m', minutes: 15, isBreak: false },
  break5: { id: 'break5', label: 'Istirahat 5m', minutes: 5, isBreak: true },
};

/* ============================================================================
   HELPER BAGIKAN LINK & TEKS (WEB SHARE API + FALLBACK CLIPBOARD)
============================================================================ */
async function shareContent({ title, text, url, onSuccess }) {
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
    alert(`Salin tautan berikut:\n${combined}`);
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

  mCtx.font = '800 40px sans-serif';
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
    mCtx.font = '800 30px sans-serif';
    const titleLines = wrapCanvasText(mCtx, b.title, branchCardW - 210);
    const headerH = Math.max(44, titleLines.length * 38);

    const items = Array.isArray(b.items) ? b.items : [];
    const itemLayouts = items.map((item) => {
      mCtx.font = '500 25px sans-serif';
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

  ctx.fillStyle = darkMode ? '#020617' : '#f8fafc';
  ctx.fillRect(0, 0, width, totalHeight);

  const heroGrad = ctx.createLinearGradient(pad, pad, width - pad, pad + heroHeight);
  heroGrad.addColorStop(0, '#0ea5e9');
  heroGrad.addColorStop(0.5, '#14b8a6');
  heroGrad.addColorStop(1, '#10b981');
  drawRoundedRect(ctx, pad, pad, width - pad * 2, heroHeight, 34);
  ctx.fillStyle = heroGrad;
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  drawRoundedRect(ctx, width / 2 - 190, pad + 28, 380, 38, 19);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NATION STUDY • MIND-MAP', width / 2, pad + 53);

  ctx.font = '800 40px sans-serif';
  let curY = pad + 115;
  for (const line of topicLines) {
    ctx.fillText(line, width / 2, curY);
    curY += 52;
  }

  const lineX = pad + 22;
  const startLineY = pad + heroHeight + 24;
  const endLineY = startLineY + branchesTotalH - 28;
  if (branches.length > 0) {
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lineX, startLineY);
    ctx.lineTo(lineX, endLineY);
    ctx.stroke();
  }

  const palette = ['#0ea5e9', '#10b981', '#14b8a6', '#06b6d4', '#6366f1'];
  let yCursor = startLineY;
  ctx.textAlign = 'left';

  branchLayouts.forEach((bl, idx) => {
    const accent = palette[idx % palette.length];

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(lineX, yCursor + 46, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = darkMode ? '#020617' : '#f8fafc';
    ctx.lineWidth = 4;
    ctx.stroke();

    drawRoundedRect(ctx, branchInnerX, yCursor, branchCardW, bl.cardH, 28);
    ctx.fillStyle = darkMode ? '#0f172a' : '#ffffff';
    ctx.fill();
    ctx.strokeStyle = darkMode ? '#1e293b' : '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.stroke();

    drawRoundedRect(ctx, branchInnerX + 28, yCursor + 26, 146, 40, 12);
    ctx.fillStyle = `${accent}24`;
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.font = '800 20px sans-serif';
    ctx.fillText(`Cabang ${idx + 1}`, branchInnerX + 46, yCursor + 53);

    ctx.fillStyle = darkMode ? '#f1f5f9' : '#0f172a';
    ctx.font = '800 30px sans-serif';
    let titleY = yCursor + 55;
    for (const tLine of bl.titleLines) {
      ctx.fillText(tLine, branchInnerX + 190, titleY);
      titleY += 38;
    }

    let itemY = yCursor + 34 + bl.headerH + 22;
    for (const it of bl.itemLayouts) {
      drawRoundedRect(ctx, branchInnerX + 28, itemY, branchCardW - 56, it.boxH, 18);
      ctx.fillStyle = darkMode ? '#1e293b' : '#f1f5f9';
      ctx.fill();

      ctx.fillStyle = '#10b981';
      ctx.font = '800 26px sans-serif';
      ctx.fillText('•', branchInnerX + 48, itemY + 38);

      ctx.fillStyle = darkMode ? '#e2e8f0' : '#1e293b';
      ctx.font = '500 25px sans-serif';
      let textLineY = itemY + 38;
      for (const l of it.lines) {
        ctx.fillText(l, branchInnerX + 76, textLineY);
        textLineY += 35;
      }
      itemY += it.boxH + 14;
    }

    yCursor += bl.cardH + 28;
  });

  ctx.fillStyle = darkMode ? '#64748b' : '#94a3b8';
  ctx.font = '700 22px sans-serif';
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

  mCtx.font = '800 42px sans-serif';
  const headlineLines = wrapCanvasText(
    mCtx,
    infographic.headline || folderTitle,
    innerW - 20
  );
  mCtx.font = '500 25px sans-serif';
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
    mCtx.font = '800 20px sans-serif';
    const labelLines = wrapCanvasText(
      mCtx,
      String(hl.label || '').toUpperCase(),
      colW - 44
    );
    mCtx.font = '500 24px sans-serif';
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
    mCtx.font = '800 27px sans-serif';
    const titleLines = wrapCanvasText(mCtx, st.title || '', stepTextW);
    mCtx.font = '500 24px sans-serif';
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
    mCtx.font = '700 26px sans-serif';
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

  ctx.fillStyle = darkMode ? '#020617' : '#f1f5f9';
  ctx.fillRect(0, 0, width, totalHeight);

  drawRoundedRect(ctx, pad, pad, cardW, posterH, 38);
  ctx.fillStyle = darkMode ? '#0f172a' : '#ffffff';
  ctx.fill();
  ctx.strokeStyle = darkMode ? '#1e293b' : '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.save();
  drawRoundedRect(ctx, pad, pad, cardW, posterH, 38);
  ctx.clip();

  const headGrad = ctx.createLinearGradient(pad, pad, pad + cardW, pad + headerH);
  headGrad.addColorStop(0, '#0284c7');
  headGrad.addColorStop(0.5, '#14b8a6');
  headGrad.addColorStop(1, '#10b981');
  ctx.fillStyle = headGrad;
  ctx.fillRect(pad, pad, cardW, headerH);

  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  drawRoundedRect(ctx, width / 2 - 205, pad + 32, 410, 40, 20);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NATION STUDY INFOGRAPHIC', width / 2, pad + 58);

  ctx.font = '800 42px sans-serif';
  let yPos = pad + 122;
  for (const l of headlineLines) {
    ctx.fillText(l, width / 2, yPos);
    yPos += 54;
  }

  if (subtitleLines.length > 0) {
    yPos += 8;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '500 25px sans-serif';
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
      drawRoundedRect(ctx, c.x, cursorY, colW, row.rowH, 24);
      ctx.fillStyle = darkMode ? '#1e293b' : '#f0f9ff';
      ctx.fill();
      ctx.strokeStyle = darkMode ? '#334155' : '#bae6fd';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#0ea5e9';
      ctx.font = '800 20px sans-serif';
      let ly = cursorY + 34;
      for (const ll of c.data.labelLines) {
        ctx.fillText(ll, c.x + 22, ly);
        ly += 28;
      }

      ly += 8;
      ctx.fillStyle = darkMode ? '#e2e8f0' : '#1e293b';
      ctx.font = '500 24px sans-serif';
      for (const vl of c.data.valLines) {
        ctx.fillText(vl, c.x + 22, ly);
        ly += 33;
      }
    }
    cursorY += row.rowH + colGap;
  }

  if (hlRows.length > 0) cursorY += 14;

  if (stepMeasured.length > 0) {
    ctx.fillStyle = '#10b981';
    ctx.font = '800 21px sans-serif';
    ctx.fillText('POIN UTAMA & ALUR MATERI', leftX, cursorY + 22);
    cursorY += 48;

    stepMeasured.forEach((st, idx) => {
      const numGrad = ctx.createLinearGradient(
        leftX,
        cursorY,
        leftX + 54,
        cursorY + 54
      );
      numGrad.addColorStop(0, '#0ea5e9');
      numGrad.addColorStop(1, '#10b981');
      drawRoundedRect(ctx, leftX, cursorY + 4, 54, 54, 16);
      ctx.fillStyle = numGrad;
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(idx + 1), leftX + 27, cursorY + 40);
      ctx.textAlign = 'left';

      const boxX = leftX + 74;
      const boxW = innerW - 74;
      drawRoundedRect(ctx, boxX, cursorY, boxW, st.boxH, 22);
      ctx.fillStyle = darkMode ? '#1e293b' : '#f8fafc';
      ctx.fill();

      let sy = cursorY + 36;
      ctx.fillStyle = darkMode ? '#f8fafc' : '#0f172a';
      ctx.font = '800 27px sans-serif';
      for (const tl of st.titleLines) {
        ctx.fillText(tl, boxX + 24, sy);
        sy += 36;
      }

      sy += 6;
      ctx.fillStyle = darkMode ? '#cbd5e1' : '#334155';
      ctx.font = '500 24px sans-serif';
      for (const dl of st.detailLines) {
        ctx.fillText(dl, boxX + 24, sy);
        sy += 33;
      }

      cursorY += st.boxH + 18;
    });

    cursorY += 12;
  }

  if (takeawayLines.length > 0) {
    drawRoundedRect(ctx, leftX, cursorY, innerW, takeawayH, 26);
    ctx.fillStyle = darkMode ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5';
    ctx.fill();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#10b981';
    ctx.font = '800 20px sans-serif';
    ctx.fillText('INTISARI WAJIB HAFAL', leftX + 28, cursorY + 38);

    ctx.fillStyle = darkMode ? '#f1f5f9' : '#064e3b';
    ctx.font = '700 26px sans-serif';
    let ty = cursorY + 76;
    for (const tl of takeawayLines) {
      ctx.fillText(tl, leftX + 28, ty);
      ty += 36;
    }
  }

  ctx.fillStyle = darkMode ? '#64748b' : '#94a3b8';
  ctx.font = '700 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'Dibuat dengan Nation Study • @2026 studylancar',
    width / 2,
    totalHeight - 34
  );

  await downloadCanvasAsPng(canvas, `infographic-${folderTitle}`);
}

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

  // State Pengaturan & Penggunaan Kuota Harian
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

  // State Timer Fokus (Berjalan global lintas tab)
  const [timerPresetId, setTimerPresetId] = useState('focus25');
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Toast Notifikasi Umum (Lencana / Timer / Share)
  const [appToast, setAppToast] = useState(null);
  const prevUnlockedIdsRef = useRef(null);

  const [activeFolderId, setActiveFolderId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addMode, setAddMode] = useState(null);
  const [pasteTitle, setPasteTitle] = useState('New Study');
  const [pasteContent, setPasteContent] = useState('');
  const [isReadingImage, setIsReadingImage] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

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
    localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.QUOTA, JSON.stringify(quotaData));
  }, [quotaData]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FOLDERS, JSON.stringify(folders));
    } catch {
      alert('Memori penyimpanan browser penuh. Hapus folder lama yang tidak terpakai.');
    }
  }, [folders]);

  const showToast = (title, subtitle = '') => {
    setAppToast({ title, subtitle });
  };

  useEffect(() => {
    if (!appToast) return;
    const t = setTimeout(() => setAppToast(null), 4000);
    return () => clearTimeout(t);
  }, [appToast]);

  // Pastikan kuota otomatis reset jika berganti hari saat aplikasi terbuka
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

  const consumeQuota = (type) => {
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
        return { ...base, imageScansUsed: (base.imageScansUsed || 0) + 1 };
      }
      return {
        ...base,
        aiGenerationsUsed: (base.aiGenerationsUsed || 0) + 1,
      };
    });
  };

  const handleShareAppLink = () => {
    const appUrl =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://nation-study.pages.dev';

    shareContent({
      title: 'Nation Study — Ruang Belajar Pelajar Indonesia',
      text: 'Coba Nation Study! Ubah foto catatan dan materi sekolah jadi rangkuman bersuara, flashcard, kuis, mind-map, dan infografis gratis tanpa login:',
      url: appUrl,
      onSuccess: (msg) => showToast('Bagikan Nation Study', msg),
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
        showToast(`Lencana Terbuka: ${badgeObj.title}`, badgeObj.desc);
      }
    }
  }, [folders.length, streakData.count, stats]);

  // Mesin Hitung Mundur Timer Fokus
  useEffect(() => {
    if (!timerRunning) return;

    const interval = setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimerRunning(false);
          playFocusChime();

          const preset = FOCUS_PRESETS[timerPresetId] || FOCUS_PRESETS.focus25;
          if (!preset.isBreak) {
            const today = getTodayKey();
            setStats((s) => {
              const prevToday = s.todayDate === today ? s.todayFocusMinutes || 0 : 0;
              return {
                ...s,
                focusSessions: (s.focusSessions || 0) + 1,
                focusMinutes: (s.focusMinutes || 0) + preset.minutes,
                todayFocusMinutes: prevToday + preset.minutes,
                todayDate: today,
              };
            });
            recordStudyActivity();
            showToast(
              `Sesi ${preset.label} Selesai`,
              `+${preset.minutes} menit fokus berhasil dicatat.`
            );
          } else {
            showToast(
              'Waktu Istirahat Selesai',
              'Siap melanjutkan sesi belajar berikutnya.'
            );
          }

          return preset.minutes * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timerRunning, timerPresetId]);

  const selectTimerPreset = (presetId) => {
    const preset = FOCUS_PRESETS[presetId];
    if (!preset) return;
    setTimerRunning(false);
    setTimerPresetId(presetId);
    setTimerSecondsLeft(preset.minutes * 60);
  };

  const resetTimer = () => {
    const preset = FOCUS_PRESETS[timerPresetId] || FOCUS_PRESETS.focus25;
    setTimerRunning(false);
    setTimerSecondsLeft(preset.minutes * 60);
  };

  const recordQuizCompleted = () => {
    setStats((prev) => ({
      ...prev,
      quizzesCompleted: (prev.quizzesCompleted || 0) + 1,
    }));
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
      quizScored: false,
      mindmap: null,
      slides: [],
      infographic: null,
      messages: [
        {
          role: 'ai',
          text: `Materi "${
            title.trim() || 'New Study'
          }" siap dipelajari. Pilih alat belajar di atas atau ajukan pertanyaan di kolom bawah.`,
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

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!canUseQuota('image')) {
      alert(
        `Kuota Scan Foto Catatan hari ini (${activeQuotaPlan.maxImageScans}x) sudah habis. Kuota akan otomatis pulih besok, atau atur mode kuota di menu Pengaturan.`
      );
      e.target.value = '';
      return;
    }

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

          consumeQuota('image');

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
      [JSON.stringify({ profile, streakData, stats, folders }, null, 2)],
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
        if (parsed.stats) setStats(parsed.stats);
        if (Array.isArray(parsed.folders)) setFolders(parsed.folders);
        alert('Data dan lencana berhasil dipulihkan.');
        setShowSettings(false);
      } catch {
        alert('File backup tidak valid.');
      }
    };
    reader.readAsText(file);
  };

  const activeFolder = folders.find((f) => f.id === activeFolderId);
  const currentPreset = FOCUS_PRESETS[timerPresetId] || FOCUS_PRESETS.focus25;
  const totalPresetSeconds = currentPreset.minutes * 60;
  const isTimerModified = timerRunning || timerSecondsLeft !== totalPresetSeconds;

  const formatClock = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const paperPatternStyle = {
    backgroundImage: darkMode
      ? 'radial-gradient(rgba(148, 163, 184, 0.08) 1px, transparent 1px)'
      : 'radial-gradient(rgba(15, 23, 42, 0.065) 1px, transparent 1px)',
    backgroundSize: '20px 20px',
  };

  const currentQuota = getSyncedQuota();

  return (
    <div
      style={paperPatternStyle}
      className={`min-h-screen flex flex-col transition-colors duration-300 ${
        darkMode ? 'bg-slate-950 text-slate-100' : 'bg-[#f8fafc] text-slate-800'
      }`}
    >
      {/* ================= HEADER TETAP (ATAS) ================= */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          darkMode
            ? 'bg-slate-900/92 border-slate-800'
            : 'bg-white/92 border-slate-200/90'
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
                className="w-7 h-7 rounded-full object-cover ring-2 ring-emerald-500/60 shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-sky-600 to-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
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

          <div className="flex items-center justify-end gap-1 min-w-[28%]">
            <button
              onClick={() => setShowHelpModal(true)}
              aria-label="Pusat Bantuan"
              title="Pusat Bantuan"
              className={`p-2 rounded-xl border transition ${
                darkMode
                  ? 'bg-slate-800/90 border-slate-700 text-sky-400 hover:bg-slate-700'
                  : 'bg-slate-100/90 border-slate-200 text-sky-600 hover:bg-slate-200'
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
                  ? 'bg-slate-800/90 border-slate-700 text-amber-400 hover:bg-slate-700'
                  : 'bg-slate-100/90 border-slate-200 text-slate-600 hover:bg-slate-200'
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
                  ? 'bg-slate-800/90 border-slate-700 text-slate-300 hover:bg-slate-700'
                  : 'bg-slate-100/90 border-slate-200 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Marquee Tanpa Batas */}
        <div className="bg-gradient-to-r from-sky-600 via-teal-600 to-emerald-600 text-white text-[11px] font-medium tracking-wide py-1.5 overflow-hidden">
          <div className="animate-marquee">
            <span className="mx-6">
              NATION STUDY — Ruang belajar terpadu untuk merangkum catatan, latihan soal, peta konsep, dan sesi fokus harian.
            </span>
            <span className="mx-6">
              BAGIKAN KE TEMAN — Ajak teman satu kelas belajar bersama dan kelola kuota harianmu di menu Pengaturan.
            </span>
            <span className="mx-6">
              SIMPAN &amp; DENGARKAN — Putar audio rangkuman otomatis dan simpan Mind-Map maupun Infographic ke galeri HP.
            </span>
            <span className="mx-6">
              NATION STUDY — Ruang belajar terpadu untuk merangkum catatan, latihan soal, peta konsep, dan sesi fokus harian.
            </span>
            <span className="mx-6">
              BAGIKAN KE TEMAN — Ajak teman satu kelas belajar bersama dan kelola kuota harianmu di menu Pengaturan.
            </span>
            <span className="mx-6">
              SIMPAN &amp; DENGARKAN — Putar audio rangkuman otomatis dan simpan Mind-Map maupun Infographic ke galeri HP.
            </span>
          </div>
        </div>
      </header>

      {/* ================= NOTIFIKASI TOAST GLOBAL ================= */}
      {appToast && (
        <div className="fixed top-24 inset-x-0 z-40 px-4 pointer-events-none">
          <div
            className={`max-w-md mx-auto pointer-events-auto rounded-2xl p-3.5 shadow-xl border flex items-center gap-3 transition-all ${
              darkMode
                ? 'bg-slate-900/95 border-emerald-500/50 text-slate-100'
                : 'bg-white/95 border-emerald-500/40 text-slate-800'
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-extrabold text-emerald-500 truncate">
                {appToast.title}
              </p>
              {appToast.subtitle && (
                <p className="text-[11px] opacity-80 truncate">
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
            timerSecondsLeft={timerSecondsLeft}
            timerRunning={timerRunning}
            onSelectPreset={selectTimerPreset}
            onToggleTimer={() => setTimerRunning((r) => !r)}
            onResetTimer={resetTimer}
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
                  ? 'bg-slate-900/95 border-emerald-500/40 text-slate-100'
                  : 'bg-white/95 border-emerald-500/40 text-slate-800'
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
                    timerRunning ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'
                  }`}
                />
                <span className="text-[11px] font-bold truncate">
                  {currentPreset.label}
                </span>
                <span className="text-xs font-extrabold font-mono tabular-nums text-emerald-500">
                  {formatClock(timerSecondsLeft)}
                </span>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setTimerRunning((r) => !r)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-gradient-to-r from-sky-500 to-emerald-500 inline-flex items-center gap-1"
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
            className={`pointer-events-auto inline-block px-3 py-0.5 rounded-full text-[11px] font-medium border backdrop-blur-sm ${
              darkMode
                ? 'bg-slate-900/85 border-slate-800 text-slate-400'
                : 'bg-white/85 border-slate-200/80 text-slate-500'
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
                    ? 'bg-emerald-500/15 text-emerald-500'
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
                  activeTab === 'beranda' ? 'bg-sky-500/15 text-sky-500' : ''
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
                    ? 'bg-emerald-500/15 text-emerald-500'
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
            className={`w-full max-w-md rounded-2xl p-5 shadow-2xl border ${
              darkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-extrabold text-base">Tambah Materi Belajar</h3>
                <p className="text-[11px] opacity-65 tabular-nums">
                  Sisa kuota scan foto hari ini:{' '}
                  {Math.max(
                    0,
                    activeQuotaPlan.maxImageScans -
                      (currentQuota.imageScansUsed || 0)
                  )}
                  /{activeQuotaPlan.maxImageScans}
                </p>
              </div>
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
                  Menyalin tulisan dari foto catatan...
                </p>
                <p className="text-xs opacity-70">
                  Materi akan otomatis tersimpan ke dalam folder New Study.
                </p>
              </div>
            ) : !addMode ? (
              <div className="grid grid-cols-3 gap-3">
                <label className="cursor-pointer flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-dashed border-sky-500/50 hover:border-sky-500 hover:bg-sky-500/5 transition text-center">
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

                <button
                  onClick={() => setAddMode('paste')}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-dashed border-emerald-500/50 hover:border-emerald-500 hover:bg-emerald-500/5 transition text-center"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                    <ClipboardPaste className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold">Copy-Paste</span>
                  <span className="text-[10px] opacity-60">Tempel Teks</span>
                </button>

                <label className="cursor-pointer flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-dashed border-teal-500/50 hover:border-teal-500 hover:bg-teal-500/5 transition text-center">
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
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-600 to-emerald-600 shadow-sm"
                  >
                    Buat Folder Study
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= MODAL PENGATURAN & KUOTA HARIAN ================= */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md max-h-[85vh] overflow-y-auto rounded-2xl p-5 shadow-2xl border space-y-4 ${
              darkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-500" />
                <h3 className="font-extrabold text-base">
                  Pengaturan &amp; Kuota Harian
                </h3>
              </div>
              <button
                onClick={() => setShowSettings(false)}
                className="p-1.5 rounded-full hover:bg-slate-500/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Pemakaian Kuota Hari Ini */}
            <div
              className={`p-4 rounded-xl border space-y-3 ${
                darkMode
                  ? 'bg-slate-800/60 border-slate-700'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold">
                  Pemakaian Kuota AI Hari Ini
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-500/15 text-sky-500">
                  Reset 00:00
                </span>
              </div>

              {/* Bar Scan Foto */}
              <div>
                <div className="flex justify-between text-[11px] font-semibold mb-1 tabular-nums">
                  <span>Scan Foto Catatan</span>
                  <span>
                    {currentQuota.imageScansUsed || 0} /{' '}
                    {activeQuotaPlan.maxImageScans}x
                  </span>
                </div>
                <div
                  className={`h-2 rounded-full overflow-hidden ${
                    darkMode ? 'bg-slate-700' : 'bg-slate-200'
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
                    className="h-full bg-sky-500 transition-all"
                  />
                </div>
              </div>

              {/* Bar Generasi AI */}
              <div>
                <div className="flex justify-between text-[11px] font-semibold mb-1 tabular-nums">
                  <span>Generasi Materi &amp; Chat AI</span>
                  <span>
                    {currentQuota.aiGenerationsUsed || 0} /{' '}
                    {activeQuotaPlan.maxAiGenerations}x
                  </span>
                </div>
                <div
                  className={`h-2 rounded-full overflow-hidden ${
                    darkMode ? 'bg-slate-700' : 'bg-slate-200'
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
                    className="h-full bg-emerald-500 transition-all"
                  />
                </div>
              </div>

              {/* Pilih Mode Kuota */}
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
                            ? 'border-emerald-500 bg-emerald-500/12'
                            : darkMode
                            ? 'border-slate-700 bg-slate-900/60'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <p className="text-[11px] font-extrabold">
                          {plan.label}
                        </p>
                        <p className="text-[10px] opacity-70 mt-0.5 tabular-nums">
                          {plan.maxImageScans} Foto • {plan.maxAiGenerations} AI
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Cadangan & Bagikan */}
            <div className="space-y-2.5 text-xs">
              <button
                onClick={handleShareAppLink}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold border border-sky-500/40 text-sky-500 hover:bg-sky-500/10 transition"
              >
                <Share2 className="w-4 h-4" />
                Bagikan Link Nation Study
              </button>

              <button
                onClick={exportBackup}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-white bg-gradient-to-r from-sky-600 to-emerald-600"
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

      {/* ================= MODAL HALAMAN BANTUAN & FAQ ================= */}
      {showHelpModal && (
        <HelpCenterModal
          darkMode={darkMode}
          onClose={() => setShowHelpModal(false)}
          onShareApp={handleShareAppLink}
        />
      )}
    </div>
  );
}

/* ============================================================================
   MODAL HALAMAN BANTUAN & PANDUAN PENGGUNA
============================================================================ */
function HelpCenterModal({ darkMode, onClose, onShareApp }) {
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const faqs = [
    {
      q: 'Mengapa tidak perlu membuat akun atau log-in?',
      a: 'Seluruh folder materi, catatan fokus, dan lencana pencapaianmu langsung disimpan di memori browser HP. Gunakan tombol "Simpan Cadangan Data (.json)" di menu Pengaturan jika ingin memindahkan data ke perangkat lain.',
    },
    {
      q: 'Apa fungsi Kuota Harian di Pengaturan?',
      a: 'Kuota harian menjaga layanan AI tetap stabil dan gratis saat link aplikasi dibagikan ke banyak teman. Setiap perangkat mendapat jatah scan foto dan generasi materi harian yang otomatis terisi ulang setiap pukul 00:00.',
    },
    {
      q: 'Bagaimana cara agar foto catatan terbaca akurat?',
      a: 'Pastikan tulisan di buku atau layar terlihat terang, tidak buram, dan difoto tegak lurus dari atas. Satu foto per halaman memberikan hasil rangkuman dan kuis paling rapi.',
    },
    {
      q: 'Di mana hasil gambar Mind-Map & Infographic tersimpan?',
      a: 'Saat kamu menekan tombol "Simpan PNG", gambar beresolusi 1080px langsung diunduh ke folder Download dan otomatis muncul di aplikasi Galeri HP-mu.',
    },
    {
      q: 'Bagaimana jika tombol Dengarkan Rangkuman tidak bersuara?',
      a: 'Naikkan volume media di HP-mu dan pastikan mode senyap tidak memblokir suara browser. Fitur ini menggunakan mesin suara bawaan Chrome/Safari sehingga tidak memakai kuota AI.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
      <div
        className={`w-full max-w-md max-h-[86vh] overflow-y-auto rounded-2xl p-5 shadow-2xl border space-y-4 ${
          darkMode
            ? 'bg-slate-900 border-slate-800'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-base">Pusat Bantuan</h3>
            <p className="text-[11px] opacity-65">
              Panduan cepat menggunakan Nation Study
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-500/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Langkah Cepat */}
        <div
          className={`p-4 rounded-xl border space-y-2.5 ${
            darkMode
              ? 'bg-slate-800/60 border-slate-700'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <p className="text-xs font-extrabold text-emerald-500">
            Alur Belajar 4 Langkah
          </p>
          <ol className="space-y-2 text-xs leading-relaxed">
            <li className="flex gap-2">
              <span className="font-extrabold text-sky-500">1.</span>
              <span>
                Buka tab <strong>Belajar</strong> → ketuk{' '}
                <strong>+ Materi Baru</strong> untuk mengunggah foto catatan
                atau menempel teks pelajaran.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="font-extrabold text-sky-500">2.</span>
              <span>
                Pilih alat belajar: <strong>Rangkuman</strong> (bisa
                didengarkan), <strong>Flashcard</strong>,{' '}
                <strong>Latihan Soal</strong>, <strong>Mind-Map</strong>,{' '}
                <strong>Slide</strong>, atau <strong>Infographic</strong>.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="font-extrabold text-sky-500">3.</span>
              <span>
                Tekan <strong>Simpan PNG</strong> pada Mind-Map atau Infographic
                untuk menyimpannya ke galeri HP.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="font-extrabold text-sky-500">4.</span>
              <span>
                Nyalakan <strong>Timer Fokus</strong> di Beranda untuk
                mengumpulkan menit fokus dan membuka seluruh{' '}
                <strong>Lencana</strong>.
              </span>
            </li>
          </ol>
        </div>

        {/* Accordion FAQ */}
        <div className="space-y-2">
          <p className="text-xs font-extrabold">Pertanyaan Umum (FAQ)</p>
          {faqs.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={idx}
                className={`rounded-xl border overflow-hidden ${
                  darkMode
                    ? 'bg-slate-900 border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <button
                  onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                  className="w-full p-3 text-left flex items-center justify-between gap-2 text-xs font-bold"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180 text-emerald-500' : 'opacity-60'
                    }`}
                  />
                </button>
                {isOpen && (
                  <div
                    className={`px-3 pb-3 pt-1 text-[11px] leading-relaxed border-t ${
                      darkMode
                        ? 'border-slate-800 text-slate-300'
                        : 'border-slate-100 text-slate-600'
                    }`}
                  >
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Ajakan Bagikan */}
        <div className="pt-1 flex gap-2">
          <button
            onClick={onShareApp}
            className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-600 to-emerald-600 inline-flex items-center justify-center gap-1.5"
          >
            <Share2 className="w-4 h-4" />
            Bagikan ke Teman
          </button>
          <button
            onClick={onClose}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold border ${
              darkMode ? 'border-slate-700' : 'border-slate-300'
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
   HALAMAN 1: BERANDA (BENTO DASHBOARD + TIMER FOKUS + RAK LENCANA + SHARE)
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
  timerSecondsLeft,
  timerRunning,
  onSelectPreset,
  onToggleTimer,
  onResetTimer,
  onStartStudy,
  onOpenBadges,
  onOpenQuotaSettings,
  onShareApp,
}) {
  const preset = FOCUS_PRESETS[timerPresetId] || FOCUS_PRESETS.focus25;
  const totalSec = preset.minutes * 60;
  const progressRatio = Math.max(0, Math.min(1, timerSecondsLeft / totalSec));
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progressRatio);

  const mins = Math.floor(timerSecondsLeft / 60);
  const secs = timerSecondsLeft % 60;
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
      {/* Kartu Utama Ringkas */}
      <div
        className={`rounded-2xl p-5 border shadow-xs relative overflow-hidden ${
          darkMode
            ? 'bg-slate-900 border-slate-800'
            : 'bg-white border-slate-200/90'
        }`}
      >
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-sky-500 via-teal-500 to-emerald-500" />
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-500">
              Meja Belajar Digital
            </p>
            <h1 className="text-xl font-extrabold tracking-tight mt-0.5">
              Halo, {profile.name}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={onShareApp}
              title="Bagikan Link Nation Study"
              className={`p-2 rounded-xl border transition ${
                darkMode
                  ? 'bg-slate-800/80 border-slate-700 text-sky-400 hover:bg-slate-700'
                  : 'bg-sky-50 border-sky-200/80 text-sky-600 hover:bg-sky-100'
              }`}
            >
              <Share2 className="w-4 h-4" />
            </button>
            <div
              className={`px-3 py-1.5 rounded-xl border flex items-center gap-1.5 ${
                darkMode
                  ? 'bg-slate-800/80 border-slate-700 text-amber-400'
                  : 'bg-amber-50 border-amber-200/80 text-amber-600'
              }`}
            >
              <Flame className="w-4 h-4" />
              <span className="text-xs font-extrabold tabular-nums">
                {streakData.count} Hari
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs opacity-75 leading-relaxed mb-4">
          Ubah foto catatan buku dan teks materi menjadi rangkuman bersuara,
          flashcard, kuis, peta konsep, hingga poster infografis siap simpan.
        </p>

        {/* Target Fokus Harian + Status Kuota */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
          <div
            className={`p-3 rounded-xl border ${
              darkMode
                ? 'bg-slate-800/50 border-slate-800'
                : 'bg-slate-50 border-slate-200/70'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
              <span className="opacity-80">Fokus Hari Ini</span>
              <span className="tabular-nums text-emerald-500">
                {todayMinutes}/{dailyGoalMinutes}m
              </span>
            </div>
            <div
              className={`h-1.5 rounded-full overflow-hidden ${
                darkMode ? 'bg-slate-700' : 'bg-slate-200'
              }`}
            >
              <div
                style={{ width: `${dailyPercent}%` }}
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-500"
              />
            </div>
          </div>

          <button
            onClick={onOpenQuotaSettings}
            className={`p-3 rounded-xl border text-left transition ${
              darkMode
                ? 'bg-slate-800/50 border-slate-800 hover:border-sky-500/40'
                : 'bg-slate-50 border-slate-200/70 hover:border-sky-500/40'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-bold mb-1">
              <span className="opacity-80">Sisa Kuota AI</span>
              <span className="tabular-nums text-sky-500">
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
          className="w-full py-3 rounded-xl bg-gradient-to-r from-sky-600 to-emerald-600 text-white font-bold text-xs sm:text-sm shadow-sm active:scale-[0.99] transition flex items-center justify-center gap-2"
        >
          <span>Buka Ruang Belajar ({folders.length} Folder)</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Widget Timer Fokus Belajar */}
      <div
        className={`rounded-2xl p-5 border shadow-xs ${
          darkMode
            ? 'bg-slate-900 border-slate-800'
            : 'bg-white border-slate-200/90'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-500/12 text-sky-500 flex items-center justify-center">
              {preset.isBreak ? (
                <Coffee className="w-4 h-4" />
              ) : (
                <Timer className="w-4 h-4" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-extrabold">Timer Fokus</h2>
              <p className="text-[11px] opacity-65">
                Tetap berjalan saat kamu membuka materi
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums ${
              darkMode
                ? 'bg-slate-800 text-slate-300'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {stats.focusSessions || 0} Sesi Selesai
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-5">
          {Object.values(FOCUS_PRESETS).map((item) => {
            const active = item.id === timerPresetId;
            return (
              <button
                key={item.id}
                onClick={() => onSelectPreset(item.id)}
                className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-500/12 text-emerald-500'
                    : darkMode
                    ? 'border-slate-800 bg-slate-800/60 text-slate-400 hover:text-slate-200'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
            <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={darkMode ? '#1e293b' : '#e2e8f0'}
                strokeWidth="8"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={preset.isBreak ? '#0ea5e9' : '#10b981'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold font-mono tabular-nums tracking-tight">
                {formattedTime}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider opacity-60 mt-0.5">
                {timerRunning ? 'Berjalan' : preset.isBreak ? 'Jeda' : 'Siap'}
              </span>
            </div>
          </div>

          <div className="flex-1 space-y-2.5">
            <p className="text-xs opacity-75 leading-relaxed">
              {preset.isBreak
                ? 'Istirahatkan mata sejenak sebelum masuk ke bab pelajaran berikutnya.'
                : 'Nyalakan timer lalu buka folder belajarmu untuk mulai sesi fokus.'}
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={onToggleTimer}
                className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-600 to-emerald-600 shadow-xs active:scale-[0.98] transition inline-flex items-center justify-center gap-1.5"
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

              <button
                onClick={onResetTimer}
                title="Atur Ulang Timer"
                className={`p-2.5 rounded-xl border transition ${
                  darkMode
                    ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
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
            ? 'bg-slate-900 border-slate-800'
            : 'bg-white border-slate-200/90'
        }`}
      >
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/12 text-emerald-500 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold">Lencana Belajar</h2>
              <p className="text-[11px] opacity-65 tabular-nums">
                {unlockedCount} dari {badges.length} lencana terbuka
              </p>
            </div>
          </div>

          <button
            onClick={onOpenBadges}
            className="text-xs font-bold text-sky-500 hover:underline inline-flex items-center gap-0.5"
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
                      ? 'bg-slate-800/80 border-emerald-500/40'
                      : 'bg-emerald-50/50 border-emerald-200'
                    : darkMode
                    ? 'bg-slate-900/50 border-slate-800 opacity-50'
                    : 'bg-slate-50 border-slate-200/70 opacity-55'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center mb-1.5 ${
                    b.unlocked
                      ? 'bg-gradient-to-br from-sky-500 to-emerald-500 text-white'
                      : darkMode
                      ? 'bg-slate-800 text-slate-500'
                      : 'bg-slate-200 text-slate-400'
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
          <h1 className="text-lg font-extrabold tracking-tight">Ruang Belajar</h1>
          <p className="text-xs opacity-70">
            Kelola folder catatan dan materi sekolahmu
          </p>
        </div>

        <button
          onClick={onOpenAddModal}
          aria-label="Tambah Materi"
          className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl bg-gradient-to-r from-sky-600 to-emerald-600 text-white text-xs font-bold shadow-sm active:scale-95 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Materi Baru</span>
        </button>
      </div>

      {folders.length === 0 ? (
        <div
          className={`rounded-2xl p-8 text-center border border-dashed ${
            darkMode
              ? 'bg-slate-900/60 border-slate-800'
              : 'bg-white border-slate-300'
          }`}
        >
          <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-sky-500/12 text-sky-500 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-sm mb-1">Belum Ada Folder Belajar</h3>
          <p className="text-xs opacity-70 mb-4 max-w-xs mx-auto leading-relaxed">
            Unggah foto catatan buku atau tempel teks pelajaranmu untuk membuat
            folder <strong>New Study</strong> otomatis.
          </p>
          <button
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-600 to-emerald-600"
          >
            <Plus className="w-4 h-4" />
            Buat New Study
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {folders.map((folder) => (
            <div
              key={folder.id}
              className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition ${
                darkMode
                  ? 'bg-slate-900 border-slate-800 hover:border-emerald-500/50'
                  : 'bg-white border-slate-200/90 hover:border-emerald-500/50'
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
                    className="w-11 h-11 rounded-xl object-cover shrink-0 ring-1 ring-emerald-500/40"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-600 to-emerald-600 text-white flex items-center justify-center shrink-0">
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
   HALAMAN 2B: WORKSPACE DI DALAM FOLDER (TTS + SIMPAN PNG + SHARE + QUOTA)
============================================================================ */
function FolderWorkspaceView({
  darkMode,
  folder,
  onBack,
  onUpdateFolder,
  onRecordActivity,
  onQuizCompleted,
  canUseAiQuota,
  onConsumeAiQuota,
  maxAiQuota,
  onShowToast,
}) {
  const [toolTab, setToolTab] = useState('chat');
  const [loading, setLoading] = useState(false);
  const [savingPng, setSavingPng] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [folderNameInput, setFolderNameInput] = useState(folder.title);

  // State Audio Text-to-Speech (TTS)
  const [ttsState, setTtsState] = useState('idle');
  const [speechRate, setSpeechRate] = useState(1);
  const speechChunksRef = useRef([]);
  const speechIndexRef = useRef(0);
  const speechStoppedRef = useRef(true);

  // State Flashcard
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // State Kuis
  const [selectedAnswers, setSelectedAnswers] = useState({});

  // State Slide
  const [slideIndex, setSlideIndex] = useState(0);

  const chatEndRef = useRef(null);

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
      alert('Browser HP ini belum mendukung fitur pembaca suara otomatis.');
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
      alert('Browser HP ini belum mendukung fitur pembaca suara otomatis.');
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
  }, [folder.messages, toolTab]);

  const showSavedFeedback = (label) => {
    setSaveNotice(`${label} berhasil disimpan sebagai gambar PNG.`);
    setTimeout(() => setSaveNotice(''), 3500);
  };

  const handleSaveMindMapPng = async () => {
    if (!folder.mindmap || savingPng) return;
    setSavingPng(true);
    try {
      await exportMindMapToPng(folder.mindmap, folder.title, darkMode);
      showSavedFeedback('Mind-Map');
    } catch {
      alert('Gagal menyimpan gambar Mind-Map.');
    } finally {
      setSavingPng(false);
    }
  };

  const handleSaveInfographicPng = async () => {
    if (!folder.infographic || savingPng) return;
    setSavingPng(true);
    try {
      await exportInfographicToPng(folder.infographic, folder.title, darkMode);
      showSavedFeedback('Infographic');
    } catch {
      alert('Gagal menyimpan gambar Infographic.');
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
      onSuccess: (msg) => onShowToast('Bagikan Rangkuman', msg),
    });
  };

  const callAI = async (mode, customPrompt = '') => {
    if (!canUseAiQuota()) {
      alert(
        `Kuota generasi AI hari ini (${maxAiQuota}x) sudah habis. Kuota akan otomatis pulih besok pukul 00:00, atau ubah mode kuota di menu Pengaturan.`
      );
      return;
    }

    if (mode === 'rangkuman') stopSpeech();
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

      onConsumeAiQuota();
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
        onUpdateFolder(() => ({ quiz: parsed, quizScored: false }));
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

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || loading) return;
    if (!canUseAiQuota()) {
      alert(
        `Kuota generasi AI hari ini (${maxAiQuota}x) sudah habis. Kuota otomatis pulih besok pukul 00:00, atau atur di menu Pengaturan.`
      );
      return;
    }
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
          onClick={() => {
            stopSpeech();
            onBack();
          }}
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
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              toolTab === t.id
                ? 'bg-gradient-to-r from-sky-600 to-emerald-600 text-white shadow-xs'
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

      {/* Notifikasi Berhasil Simpan PNG */}
      {saveNotice && (
        <div className="p-3 rounded-xl bg-emerald-500/12 border border-emerald-500/40 text-emerald-500 text-xs font-bold flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{saveNotice}</span>
        </div>
      )}

      {/* Status Loading AI */}
      {loading && (
        <div
          className={`p-3.5 rounded-xl border text-center text-xs font-semibold flex items-center justify-center gap-2 ${
            darkMode
              ? 'bg-slate-900 border-emerald-500/40 text-emerald-400'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Sedang menyusun materi belajarmu...</span>
        </div>
      )}

      {/* TAB 1: CHAT AI */}
      {toolTab === 'chat' && (
        <div
          className={`rounded-2xl border p-4 flex flex-col h-[54vh] ${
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
                      ? 'bg-gradient-to-r from-sky-600 to-emerald-600 text-white rounded-br-sm'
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
              className="px-4 rounded-xl bg-gradient-to-r from-sky-600 to-emerald-600 text-white flex items-center justify-center disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: RANGKUMAN + AUDIO TEXT-TO-SPEECH + BAGIKAN */}
      {toolTab === 'rangkuman' && (
        <div
          className={`rounded-2xl border p-5 space-y-4 ${
            darkMode
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-extrabold text-sm text-emerald-500">
              Rangkuman Materi
            </h3>
            <div className="flex items-center gap-2">
              {folder.summary && (
                <button
                  onClick={handleShareSummary}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-emerald-500 bg-emerald-500/10"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Bagikan
                </button>
              )}
              <button
                onClick={() => callAI('rangkuman')}
                disabled={loading}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-500"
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
                  ? 'border-emerald-500/60 bg-emerald-500/8'
                  : darkMode
                  ? 'bg-slate-800/70 border-slate-700'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {ttsState === 'playing' ? (
                  <button
                    onClick={handlePauseSummaryAudio}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-amber-500 active:scale-95 transition"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    Jeda
                  </button>
                ) : (
                  <button
                    onClick={handlePlaySummaryAudio}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-sky-600 to-emerald-600 active:scale-95 transition"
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
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 transition"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    Stop
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {ttsState === 'playing' && (
                  <span className="text-[11px] font-bold text-emerald-500">
                    Sedang membacakan...
                  </span>
                )}
                <button
                  onClick={handleToggleSpeechRate}
                  title="Ubah Kecepatan Suara"
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold font-mono border transition ${
                    darkMode
                      ? 'bg-slate-900 border-slate-700 text-sky-400'
                      : 'bg-white border-slate-300 text-sky-600'
                  }`}
                >
                  {speechRate}x
                </button>
              </div>
            </div>
          )}

          <div className="text-xs leading-relaxed whitespace-pre-wrap">
            {folder.summary || 'Belum ada rangkuman. Tekan Ulang.'}
          </div>
        </div>
      )}

      {/* TAB 3: FLASHCARD */}
      {toolTab === 'flashcard' && folder.flashcards?.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="tabular-nums">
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
            className={`cursor-pointer min-h-[210px] rounded-2xl p-6 border-2 flex flex-col items-center justify-center text-center shadow-xs transition ${
              isFlipped
                ? 'border-emerald-500 bg-emerald-500/8'
                : darkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-sky-500/15 text-sky-500 mb-3">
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
              className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-600 to-emerald-600"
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
                        onClick={() => handleSelectQuizOption(qIdx, optIdx)}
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

      {/* TAB 5: MIND-MAP + TOMBOL SIMPAN PNG */}
      {toolTab === 'mindmap' && folder.mindmap && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold">Peta Konsep (Mind-Map)</h3>
            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveMindMapPng}
                disabled={savingPng}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-600 to-emerald-600 shadow-xs active:scale-95 transition disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {savingPng ? 'Menyimpan...' : 'Simpan PNG'}
              </button>
              <button
                onClick={() => callAI('mindmap')}
                disabled={loading}
                className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-sky-500 bg-sky-500/10 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Ulang
              </button>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-600 to-emerald-600 text-white text-center shadow-sm">
            <span className="text-[10px] uppercase tracking-wider font-bold opacity-85">
              Topik Utama
            </span>
            <h4 className="text-base font-extrabold mt-0.5">
              {folder.mindmap.centralTopic}
            </h4>
          </div>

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

      {/* TAB 6: SLIDE PRESENTASI */}
      {toolTab === 'slide' && folder.slides?.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="tabular-nums">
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

          <div
            className={`rounded-2xl border overflow-hidden shadow-xs ${
              darkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="h-1.5 bg-gradient-to-r from-sky-500 to-emerald-500" />
            <div className="p-5 sm:p-6 min-h-[250px] flex flex-col justify-between space-y-4">
              <div>
                <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-500 mb-2">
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
                  className={`p-3 rounded-xl text-[11px] leading-relaxed flex items-start gap-2 ${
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
              className="inline-flex items-center justify-center gap-1 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-600 to-emerald-600"
            >
              Lanjut
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 7: INFOGRAPHIC + TOMBOL SIMPAN PNG */}
      {toolTab === 'infographic' && folder.infographic && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold">Poster Infographic</h3>
            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveInfographicPng}
                disabled={savingPng}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-600 to-emerald-600 shadow-xs active:scale-95 transition disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {savingPng ? 'Menyimpan...' : 'Simpan PNG'}
              </button>
              <button
                onClick={() => callAI('infographic')}
                disabled={loading}
                className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-sky-500 bg-sky-500/10 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Ulang
              </button>
            </div>
          </div>

          <div
            className={`rounded-2xl border overflow-hidden shadow-xs ${
              darkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="p-5 bg-gradient-to-br from-sky-600 via-teal-600 to-emerald-600 text-white text-center">
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-md bg-white/20 mb-2">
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
              {Array.isArray(folder.infographic.highlights) &&
                folder.infographic.highlights.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {folder.infographic.highlights.map((hl, idx) => (
                      <div
                        key={idx}
                        className={`p-3.5 rounded-xl border ${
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

              {Array.isArray(folder.infographic.steps) &&
                folder.infographic.steps.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-500">
                      Poin Utama &amp; Alur Materi
                    </p>
                    {folder.infographic.steps.map((st, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-600 to-emerald-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </div>
                        <div
                          className={`flex-1 p-3 rounded-xl ${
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

              {folder.infographic.takeaway && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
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
   HALAMAN 3: PROFIL, STATISTIK, KOLEKSI LENCANA, BANTUAN & BAGIKAN (KANAN)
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
}) {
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

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div className="space-y-4">
      {/* Kartu Identitas Pelajar */}
      <div
        className={`rounded-2xl p-6 border text-center relative overflow-hidden ${
          darkMode
            ? 'bg-slate-900 border-slate-800'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-sky-500 to-emerald-500" />
        <div className="relative w-22 h-22 mx-auto mb-3">
          {profile.avatar ? (
            <img
              src={profile.avatar}
              alt="Foto Profil"
              className="w-22 h-22 rounded-full object-cover ring-3 ring-emerald-500/40 mx-auto"
            />
          ) : (
            <div className="w-22 h-22 mx-auto rounded-full bg-gradient-to-br from-sky-600 to-emerald-600 text-white text-3xl font-extrabold flex items-center justify-center ring-3 ring-emerald-500/30">
              {profile.name.charAt(0).toUpperCase()}
            </div>
          )}

          <label className="cursor-pointer absolute bottom-0 right-1/2 translate-x-10 w-8 h-8 rounded-full bg-sky-600 text-white flex items-center justify-center shadow-md hover:bg-sky-500 transition">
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
              className="w-full py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-600 to-emerald-600"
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
            <div className="mt-3 flex items-center justify-center gap-2">
              <button
                onClick={() => {
                  setNameInput(profile.name);
                  setBioInput(profile.bio);
                  setEditing(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-sky-500 bg-sky-500/10"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Profil
              </button>
              <button
                onClick={onShareApp}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-emerald-500 bg-emerald-500/10"
              >
                <Share2 className="w-3.5 h-3.5" />
                Bagikan Link
              </button>
            </div>
          </>
        )}
      </div>

      {/* Ringkasan Statistik Belajar */}
      <div
        className={`rounded-2xl p-5 border space-y-3.5 ${
          darkMode
            ? 'bg-slate-900 border-slate-800'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-sm">Catatan Konsistensi</h3>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/15 text-amber-500 font-extrabold text-xs tabular-nums">
            <Flame className="w-3.5 h-3.5" />
            {streakData.count} Hari Streak
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div
            className={`p-3 rounded-xl border ${
              darkMode
                ? 'bg-slate-800/60 border-slate-800'
                : 'bg-slate-50 border-slate-200/70'
            }`}
          >
            <p className="text-lg font-extrabold text-sky-500 tabular-nums">
              {folderCount}
            </p>
            <p className="text-[10px] font-semibold opacity-70">Folder Materi</p>
          </div>
          <div
            className={`p-3 rounded-xl border ${
              darkMode
                ? 'bg-slate-800/60 border-slate-800'
                : 'bg-slate-50 border-slate-200/70'
            }`}
          >
            <p className="text-lg font-extrabold text-emerald-500 tabular-nums">
              {stats.focusMinutes || 0}m
            </p>
            <p className="text-[10px] font-semibold opacity-70">Waktu Fokus</p>
          </div>
          <div
            className={`p-3 rounded-xl border ${
              darkMode
                ? 'bg-slate-800/60 border-slate-800'
                : 'bg-slate-50 border-slate-200/70'
            }`}
          >
            <p className="text-lg font-extrabold text-teal-500 tabular-nums">
              {stats.quizzesCompleted || 0}
            </p>
            <p className="text-[10px] font-semibold opacity-70">Kuis Selesai</p>
          </div>
        </div>
      </div>

      {/* Koleksi Lengkap Lencana (Badges) */}
      <div
        className={`rounded-2xl p-5 border space-y-3.5 ${
          darkMode
            ? 'bg-slate-900 border-slate-800'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-sm">Lencana Pencapaian</h3>
            <p className="text-[11px] opacity-65">
              Terbuka otomatis saat target tercapai
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-emerald-500/12 text-emerald-500 tabular-nums">
            {unlockedCount} / {badges.length}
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
                      ? 'bg-slate-800/75 border-emerald-500/40'
                      : 'bg-emerald-50/40 border-emerald-200'
                    : darkMode
                    ? 'bg-slate-900/50 border-slate-800 opacity-75'
                    : 'bg-slate-50 border-slate-200/80 opacity-80'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      b.unlocked
                        ? 'bg-gradient-to-br from-sky-500 to-emerald-500 text-white shadow-xs'
                        : darkMode
                        ? 'bg-slate-800 text-slate-500'
                        : 'bg-slate-200 text-slate-400'
                    }`}
                  >
                    {b.unlocked ? (
                      <IconComp className="w-5 h-5" />
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="text-xs font-extrabold truncate">
                        {b.title}
                      </h4>
                      {b.unlocked && (
                        <span className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 shrink-0">
                          Terbuka
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] opacity-70 leading-snug mt-0.5">
                      {b.desc}
                    </p>

                    <div className="mt-2">
                      <div className="flex items-center justify-between text-[10px] font-bold opacity-75 mb-1 tabular-nums">
                        <span>Progres</span>
                        <span>
                          {b.current}/{b.target} {b.unit}
                        </span>
                      </div>
                      <div
                        className={`h-1.5 rounded-full overflow-hidden ${
                          darkMode ? 'bg-slate-700' : 'bg-slate-200'
                        }`}
                      >
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full rounded-full transition-all duration-500 ${
                            b.unlocked ? 'bg-emerald-500' : 'bg-sky-500/70'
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

      {/* Kartu Bantuan & Dukungan */}
      <div
        className={`rounded-2xl p-4 border flex items-center justify-between gap-3 ${
          darkMode
            ? 'bg-slate-900 border-slate-800'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-sky-500/12 text-sky-500 flex items-center justify-center shrink-0">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-extrabold">Butuh Panduan?</h4>
            <p className="text-[11px] opacity-70 truncate">
              Baca cara penggunaan, FAQ &amp; info kuota
            </p>
          </div>
        </div>
        <button
          onClick={onOpenHelp}
          className="px-3.5 py-2 rounded-xl text-xs font-bold text-sky-500 bg-sky-500/10 shrink-0"
        >
          Buka Bantuan
        </button>
      </div>
    </div>
  );
}
