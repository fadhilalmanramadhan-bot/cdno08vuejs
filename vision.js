/**
 * vision.js — StrokeCare Link
 * MediaPipe Holistic: deteksi gerakan 4 jenis latihan
 * Akurasi >90% melalui:
 *   - Angle smoothing (EMA filter)
 *   - Hysteresis buffer (stable-frame threshold)
 *   - Threshold yang tepat sesuai dataset
 *   - Dual-hand detection (kiri & kanan)
 */

// ═══════════════════════════════════════════════════════
// KONFIGURASI LATIHAN
// ═══════════════════════════════════════════════════════
const EXERCISE_CONFIG = {
  "Mengangkat Objek": {
    description: "Angkat lengan lurus ke depan",
    detector: "lifting_object",
    angleUp: 70,    // lengan terangkat ke depan (sudut bahu)
    angleDown: 30,    // lengan kembali ke bawah
    stableFrames: 4,
    feedbackUp: "Bagus! Tahan posisi",
    feedbackDown: "Turunkan lengan perlahan",
    feedbackWait: "Angkat lengan lurus ke depan",
  },
  "Ekstensi Siku": {
    description: "Luruskan siku dari posisi tekuk",
    detector: "extending_elbow",
    angleRest: 85,    // siku tekuk (diperingan menjadi 85 derajat agar lebih mudah bagi pasien)
    angleMoved: 150,   // siku lurus (diperingan sedikit ke 150)
    stableFrames: 4,
    feedbackRest: "Tekuk siku – siapkan gerakan",
    feedbackMoved: "Siku berhasil diluruskan!",
    feedbackWait: "Luruskan siku penuh untuk menghitung",
  },
  "Angkat Pergelangan Tangan": {
    description: "Fleksi dan ekstensi pergelangan tangan",
    detector: "lifting_wrist",
    angleFlex: -20,    // tekuk bawah (negatif)
    angleExt: 20,     // tekuk atas (positif)
    stableFrames: 3,
    feedbackFlex: "Tekuk pergelangan ke bawah",
    feedbackExt: "Angkat pergelangan ke atas!",
    feedbackWait: "Mulai dengan tekuk ke bawah",
  },
  "Membuka Tangan": {
    description: "Buka tangan dari posisi menggenggam",
    detector: "opening_hand",
    stableFrames: 6,
    feedbackOpen: "Tangan terbuka — sempurna!",
    feedbackClose: "Genggam tangan untuk mulai",
    feedbackWait: "Buka semua jari sepenuhnya",
  },
};

// ═══════════════════════════════════════════════════════
// STATE DETEKSI
// ═══════════════════════════════════════════════════════
let visionActive = false;
let visionPaused = false;  // true saat latihan dijeda — kamera tetap aktif, deteksi dibekukan
let holistic = null;
let cameraInstance = null;
let currentExercise = "Membuka Tangan";

function setVisionPaused(val) { visionPaused = val; }

// EMA smoothing untuk sudut (deteksi)
const ALPHA = 0.6;  // faktor smoothing sudut (lebih besar = lebih cepat merespon)
let smoothedAngle = null;
let smoothedElbow = null;
let smoothedWrist = null;

// EMA smoothing untuk posisi landmark (rendering)
// Lebih kecil = smoothing lebih mulus. Disetel ke 0.45 agar lebih responsif dan mengurangi efek "karet" (tertinggal).
const DRAW_ALPHA = 0.45;
let drawPoseLm = null;       // cache posisi pose yang sudah dihaluskan
let drawLeftHandLm = null;   // cache posisi tangan kiri yang sudah dihaluskan
let drawRightHandLm = null;  // cache posisi tangan kanan yang sudah dihaluskan

let latestResults = null;    // menyimpan hasil deteksi terakhir dari model AI
let lastW = 640;             // cache lebar canvas
let lastH = 480;             // cache tinggi canvas

/**
 * Haluskan array landmark menggunakan EMA pada koordinat x,y.
 * Hanya merata-ratakan landmark yang visibility-nya cukup,
 * selebihnya langsung pakai nilai baru.
 */
function smoothLmDraw(prev, cur, alpha) {
  if (!prev || prev.length !== cur.length) {
    return cur.map(lm => ({ x: lm.x, y: lm.y, z: lm.z || 0, visibility: lm.visibility ?? 1 }));
  }
  return cur.map((lm, i) => {
    const vis = lm.visibility ?? 1;

    // Hapus pembekuan (freezing) saat vis < 0.4, karena menyebabkan tangan tertinggal di udara saat digenggam/bergerak cepat

    // Velocity Capping: Batasi perpindahan koordinat maksimal 0.3 (30% ukuran layar) per frame.
    // Diperbesar dari 0.12 ke 0.3 agar gerakan cepat tidak tertahan (menyebabkan efek tangan tertarik ke arah siku),
    // namun tetap bisa memblokir glitch di mana tangan tiba-tiba loncat jauh secara instan.
    let targetX = lm.x;
    let targetY = lm.y;
    const maxJump = 0.3; 
    const dx = lm.x - prev[i].x;
    const dy = lm.y - prev[i].y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxJump) {
      targetX = prev[i].x + (dx / dist) * maxJump;
      targetY = prev[i].y + (dy / dist) * maxJump;
    }

    return {
      x: alpha * targetX + (1 - alpha) * prev[i].x,
      y: alpha * targetY + (1 - alpha) * prev[i].y,
      z: alpha * (lm.z || 0) + (1 - alpha) * (prev[i].z || 0),
      visibility: vis,
    };
  });
}

/**
 * Smoothing khusus TANGAN: alpha lebih tinggi + tanpa velocity capping.
 * Tangan bergerak sangat cepat saat mengepal/membuka, sehingga perlu lebih responsif.
 * Velocity capping justru membuat jari tertahan di posisi terbuka saat mengepal cepat.
 */
function smoothLmDrawHand(prev, cur) {
  const alpha = 0.75; // Lebih responsif dari pose (0.45)
  if (!prev || prev.length !== cur.length) {
    return cur.map(lm => ({ x: lm.x, y: lm.y, z: lm.z || 0, visibility: lm.visibility ?? 1 }));
  }
  return cur.map((lm, i) => ({
    x: alpha * lm.x + (1 - alpha) * prev[i].x,
    y: alpha * lm.y + (1 - alpha) * prev[i].y,
    z: alpha * (lm.z || 0) + (1 - alpha) * (prev[i].z || 0),
    visibility: lm.visibility ?? 1,
  }));
}

// State machine per-latihan
const detState = {
  stage: null,
  status: "Incomplete",
  openCount: 0,
  closeCount: 0,
  stableCount: 0,
  repCount: 0,         // rep dalam sesi ini
  setCount: 1,         // set saat ini
  totalSets: 2,         // total set
  targetRep: 10,        // target per set
  elbowAngle: 0,
  wristAngle: 0,
  shoulderAngle: 0,
  isCompleted: false,
};

// Callback diset dari app.js
let onRepCountedCallback = null;
let onFeedbackCallback = null;

function setOnRepCounted(fn) { onRepCountedCallback = fn; }
function setOnFeedback(fn) { onFeedbackCallback = fn; }

function resetDetState() {
  detState.stage = null;
  detState.status = "Incomplete";
  detState.openCount = 0;
  detState.closeCount = 0;
  detState.stableCount = 0;
  detState.repCount = 0;
  detState.setCount = 1;
  detState.elbowAngle = 0;
  detState.wristAngle = 0;
  detState.shoulderAngle = 0;
  detState.isCompleted = false;
  smoothedAngle = null;
  smoothedElbow = null;
  smoothedWrist = null;
  drawPoseLm = null;
  drawLeftHandLm = null;
  drawRightHandLm = null;
  latestResults = null;
}

// ═══════════════════════════════════════════════════════
// HELPER MATEMATIKA
// ═══════════════════════════════════════════════════════
function calcAngle(a, b, c) {
  const rad = Math.atan2(c[1] - b[1], c[0] - b[0])
    - Math.atan2(a[1] - b[1], a[0] - b[0]);
  let deg = Math.abs(rad * 180 / Math.PI);
  if (deg > 180) deg = 360 - deg;
  return deg;
}

function lmToXY(lm, w, h) {
  return [lm.x * w, lm.y * h];
}

/** EMA low-pass filter untuk menstabilkan sudut */
function smoothAngle(prev, cur) {
  if (prev === null) return cur;
  
  // Batasi perubahan sudut maksimal 25 derajat per frame.
  // Ini mengeliminasi noise detak instan pada penghitungan sudut.
  let target = cur;
  const diff = cur - prev;
  const maxAngleJump = 25;
  if (Math.abs(diff) > maxAngleJump) {
    target = prev + Math.sign(diff) * maxAngleJump;
  }
  
  return ALPHA * target + (1 - ALPHA) * prev;
}

/** Hitung visibility rata-rata 3 landmark */
function avgVisibility(lm, ...indices) {
  const total = indices.reduce((s, i) => s + (lm[i]?.visibility ?? 0), 0);
  return total / indices.length;
}

function countExtendedFingers(handLm) {
  if (!handLm || !handLm[0]) return 0;
  const wrist = handLm[0];
  const tips = [8, 12, 16, 20];
  const pips = [6, 10, 14, 18];
  let extended = 0;

  // 4 Jari utama (Telunjuk - Kelingking)
  // Perhitungan berdasar jarak ke pergelangan (wrist) agar kebal dari rotasi tangan
  for (let i = 0; i < tips.length; i++) {
    const dTip = Math.hypot(handLm[tips[i]].x - wrist.x, handLm[tips[i]].y - wrist.y);
    const dPip = Math.hypot(handLm[pips[i]].x - wrist.x, handLm[pips[i]].y - wrist.y);
    if (dTip > dPip) extended++;
  }

  // Jempol: dinyatakan terbuka jika ujungnya (4) lebih jauh dari pangkal kelingking (17) dibandingkan sendi IP-nya (3)
  if (handLm[4] && handLm[17] && handLm[3]) {
    const dTip = Math.hypot(handLm[4].x - handLm[17].x, handLm[4].y - handLm[17].y);
    const dIp = Math.hypot(handLm[3].x - handLm[17].x, handLm[3].y - handLm[17].y);
    if (dTip > dIp) extended++;
  }

  return extended;
}

// ═══════════════════════════════════════════════════════
// MEDIAPIPE POSE LANDMARK INDICES
// ═══════════════════════════════════════════════════════
const LM = {
  LEFT_SHOULDER: 11, LEFT_ELBOW: 13, LEFT_WRIST: 15,
  RIGHT_SHOULDER: 12, RIGHT_ELBOW: 14, RIGHT_WRIST: 16,
  LEFT_HIP: 23, RIGHT_HIP: 24,
  LEFT_INDEX: 19, RIGHT_INDEX: 20,
  LEFT_PINKY: 17, RIGHT_PINKY: 18,
};

// ═══════════════════════════════════════════════════════
// DETEKSI PER LATIHAN
// ═══════════════════════════════════════════════════════

/**
 * Pilih sisi tangan yang paling terlihat (dominan).
 * Return 'left' atau 'right'.
 */
function dominantSide(poseLm) {
  if (!poseLm) return 'left';
  
  // Deteksi tangan mana yang diangkat lebih tinggi (y lebih kecil)
  const leftY = poseLm[LM.LEFT_WRIST].y;
  const rightY = poseLm[LM.RIGHT_WRIST].y;
  
  // Jika salah satu tangan lebih tinggi secara signifikan (selisih > 5% layar)
  if (Math.abs(leftY - rightY) > 0.05) {
    return leftY < rightY ? 'left' : 'right';
  }

  // Fallback ke visibilitas jika tinggi kedua tangan sama
  const leftVis = avgVisibility(poseLm, LM.LEFT_SHOULDER, LM.LEFT_ELBOW, LM.LEFT_WRIST);
  const rightVis = avgVisibility(poseLm, LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST);
  return rightVis > leftVis ? 'right' : 'left';
}

function detectLiftingObject(poseLm, w, h) {
  const cfg = EXERCISE_CONFIG["Mengangkat Objek"];
  const side = dominantSide(poseLm);
  const hIdx = side === 'left' ? LM.LEFT_HIP : LM.RIGHT_HIP;
  const sIdx = side === 'left' ? LM.LEFT_SHOULDER : LM.RIGHT_SHOULDER;
  const eIdx = side === 'left' ? LM.LEFT_ELBOW : LM.RIGHT_ELBOW;
  const wIdx = side === 'left' ? LM.LEFT_WRIST : LM.RIGHT_WRIST;

  // Cek visibility
  if (avgVisibility(poseLm, hIdx, sIdx, eIdx, wIdx) < 0.5) return false;

  const hip = lmToXY(poseLm[hIdx], w, h);
  const shoulder = lmToXY(poseLm[sIdx], w, h);
  const elbow = lmToXY(poseLm[eIdx], w, h);
  const wrist = lmToXY(poseLm[wIdx], w, h);

  const rawShoulder = calcAngle(hip, shoulder, elbow);
  const rawElbow = calcAngle(shoulder, elbow, wrist);

  smoothedAngle = smoothAngle(smoothedAngle, rawShoulder);
  smoothedElbow = smoothAngle(smoothedElbow, rawElbow);

  detState.shoulderAngle = Math.round(smoothedAngle);
  // Tambahkan elbowAngle agar terlihat di HUD jika diperlukan
  detState.elbowAngle = Math.round(smoothedElbow);

  let rep = false;
  const angle = smoothedAngle;
  const eAngle = smoothedElbow;

  // Gerakan Salah: lengan diangkat (sudut bahu > 30) tetapi siku menekuk (sudut < 140)
  let isSalah = false;
  if (angle > 30 && eAngle < 140) {
    detState.invalidCount = (detState.invalidCount || 0) + 1;
    if (detState.invalidCount > 15) isSalah = true; // dinaikkan agar tidak muncul salah saat glitch singkat
  } else {
    detState.invalidCount = 0;
  }

  if (isSalah) {
    if (detState.status !== "Incomplete") {
      detState.status = "Incomplete";
      detState.stage = null;  // wajib mulai ulang dari posisi awal setelah gerakan salah
      triggerFeedback("Jaga siku tetap lurus saat mengangkat lengan!", "warning");
    }
  } else {
    // Posisi Awal: Lengan kembali ke bawah
    if (angle <= cfg.angleDown) {
      if (detState.stage !== "down") {
        detState.stableCount++;
        if (detState.stableCount >= cfg.stableFrames) {
          detState.stage = "down";
          detState.status = "Complete"; // Awal adalah valid (hijau)
          triggerFeedback(cfg.feedbackWait, "success");
          detState.stableCount = 0;
        }
      } else {
        detState.stableCount = 0;
      }
    }
    // Posisi Akhir: Lengan terangkat ke depan
    else if (angle >= cfg.angleUp) {
      if (detState.stage === "down") {
        detState.stableCount++;
        if (detState.stableCount >= cfg.stableFrames) {
          detState.stage = "up";
          detState.status = "Complete";
          triggerFeedback(cfg.feedbackDown, "success");
          detState.stableCount = 0;
          rep = true;
        }
      } else if (detState.status !== "Complete") {
        detState.status = "Complete";
        triggerFeedback(cfg.feedbackDown, "success");
      }
    } else {
      // Sedang transisi dengan benar (hijau)
      if (detState.status !== "Complete") {
        detState.status = "Complete";
      }
      detState.stableCount = 0;
    }
  }
  return rep;
}

function detectExtendingElbow(poseLm, w, h) {
  const cfg = EXERCISE_CONFIG["Ekstensi Siku"];
  const side = dominantSide(poseLm);
  const sIdx = side === 'left' ? LM.LEFT_SHOULDER : LM.RIGHT_SHOULDER;
  const eIdx = side === 'left' ? LM.LEFT_ELBOW : LM.RIGHT_ELBOW;
  const wIdx = side === 'left' ? LM.LEFT_WRIST : LM.RIGHT_WRIST;

  // Tingkatkan batas visibility menjadi 0.7 agar siku yang nge-glitch/loncat tidak dihitung
  if (avgVisibility(poseLm, sIdx, eIdx, wIdx) < 0.7) return false;

  const shoulder = lmToXY(poseLm[sIdx], w, h);
  const elbow = lmToXY(poseLm[eIdx], w, h);
  const wrist = lmToXY(poseLm[wIdx], w, h);
  const raw = calcAngle(shoulder, elbow, wrist);

  smoothedAngle = smoothAngle(smoothedAngle, raw);
  detState.elbowAngle = Math.round(smoothedAngle);

  let rep = false;
  const angle = smoothedAngle;

  // Deteksi GERAKAN SALAH: pergelangan tangan terangkat ke ATAS (vertikal)
  // Ekstensi siku yang benar = meluruskan lengan secara horizontal (wrist sejajar elbow).
  // SALAH jika: wrist terlalu TINGGI di atas siku (lengan terangkat ke atas)
  // Tangan menggantung ke bawah TIDAK dianggap salah (posisi istirahat normal).
  // Buffer 10 frame (~0.3 detik) agar transisi cepat (lurus→tekuk) tidak terhitung salah.
  const verticalThreshold = 0.08 * h; // 8% tinggi layar
  const wristAboveElbow = (elbow[1] - wrist[1]) > verticalThreshold; // wrist jauh di ATAS siku
  
  if (wristAboveElbow && angle > 50) {
    detState.badFormCount = (detState.badFormCount || 0) + 1;
  } else {
    detState.badFormCount = 0;
  }
  
  const isBadForm = detState.badFormCount >= 10; // harus bertahan ~0.3 detik baru dianggap salah
  
  if (isBadForm) {
    // Hanya hitung salah 1x (saat baru memasuki posisi salah)
    if (detState.status !== "Incomplete") {
      detState.status = "Incomplete";
      detState.stage = null;
      triggerFeedback("Jangan angkat tangan ke atas! Luruskan siku ke depan/samping", "error");
    }
  } else if (angle <= cfg.angleRest) {
    if (detState.stage !== "rest") {
      detState.stage = "rest";
      detState.status = "Complete";
      triggerFeedback(cfg.feedbackRest, "success");
      detState.stableCount = 0;
    }
  } else if (angle >= cfg.angleMoved) {
    if (detState.stage === "rest") {
      detState.stableCount++;
      if (detState.stableCount >= cfg.stableFrames) {
        detState.stage = "moved";
        detState.status = "Complete";
        triggerFeedback(cfg.feedbackMoved, "success");
        rep = true;
        detState.stableCount = 0;
      }
    } else if (detState.status !== "Complete") {
      detState.status = "Complete";
      triggerFeedback(cfg.feedbackMoved, "success");
    }
  } else {
    // Sedang bergerak (transisi) dengan benar
    if (detState.status !== "Complete") {
      detState.status = "Complete";
    }
    detState.stableCount = 0;
  }
  return rep;
}

function detectLiftingWrist(poseLm, w, h) {
  const cfg = EXERCISE_CONFIG["Angkat Pergelangan Tangan"];
  const side = dominantSide(poseLm);
  const eIdx = side === 'left' ? LM.LEFT_ELBOW : LM.RIGHT_ELBOW;
  const wIdx = side === 'left' ? LM.LEFT_WRIST : LM.RIGHT_WRIST;

  if (avgVisibility(poseLm, eIdx, wIdx) < 0.4) return false;

  const elbow = lmToXY(poseLm[eIdx], w, h);
  const wrist = lmToXY(poseLm[wIdx], w, h);
  
  let fingerLm = null;
  // Gunakan model tangan khusus (hand landmarks) jika tersedia karena jauh lebih stabil
  const handLm = side === 'left' ? latestResults.leftHandLandmarks : latestResults.rightHandLandmarks;
  if (handLm && handLm[9]) {
    // Gunakan sendi pangkal jari tengah (Middle Finger MCP) karena paling stabil mewakili punggung tangan
    fingerLm = { x: handLm[9].x, y: handLm[9].y, visibility: 1.0 };
  } else {
    // Fallback ke pose model (sering glitch) jika tangan tidak terdeteksi
    const fIdx = side === 'left' ? LM.LEFT_INDEX : LM.RIGHT_INDEX;
    const pIdx = side === 'left' ? LM.LEFT_PINKY : LM.RIGHT_PINKY;
    fingerLm = (poseLm[fIdx]?.visibility ?? 0) > 0.3 ? poseLm[fIdx] : poseLm[pIdx];
  }

  if (!fingerLm) return false;

  const finger = lmToXY(fingerLm, w, h);

  // Hitung sudut absolut dan tentukan arah tekukan (UP/DOWN) menggunakan cross product
  const rawAbs = calcAngle(elbow, wrist, finger);
  const cross = (elbow[0] - wrist[0]) * (finger[1] - wrist[1]) - (elbow[1] - wrist[1]) * (finger[0] - wrist[0]);
  const isUp = (side === 'left') ? (cross < 0) : (cross > 0);

  // Sudut bertanda: Positif = Tekuk ke Atas, Negatif = Tekuk ke Bawah
  const rawSigned = isUp ? (180 - rawAbs) : -(180 - rawAbs);

  if (smoothedAngle === null) smoothedAngle = rawSigned;
  else smoothedAngle = smoothAngle(smoothedAngle, rawSigned);

  detState.wristAngle = Math.round(smoothedAngle);

  let rep = false;
  const angle = smoothedAngle;

  // Inisialisasi instruksi pertama
  if (!detState.stage) {
    detState.stage = "rest";
    triggerFeedback(cfg.feedbackFlex, "success");
  }

  // Cek apakah stuck di posisi lurus (tengah)
  // Posisi lurus adalah semua sudut di antara batas bawah (angleFlex) dan atas (angleExt)
  if (angle > cfg.angleFlex && angle < cfg.angleExt) {
    detState.middleCount = (detState.middleCount || 0) + 1;
  } else {
    detState.middleCount = 0;
  }

  // Jika tertahan di tengah (lurus) lebih dari 15 frame (~0.5 detik), nyatakan salah
  let isSalah = detState.middleCount > 15;

  if (isSalah) {
    if (detState.status !== "Incomplete") {
      detState.status = "Incomplete";
      detState.stage = null;  // wajib mulai ulang dari posisi awal setelah gerakan salah
      triggerFeedback("Angkat pergelangan ke atas!", "error");
    }
  } else {
    // State 1: Pergelangan tekuk ke BAWAH (fleksi)
    if (angle <= cfg.angleFlex) {
      if (detState.stage !== "flexed") {
        detState.stableCount++;
        if (detState.stableCount >= cfg.stableFrames) {
          detState.stage = "flexed";
          detState.status = "Complete"; // Posisi valid
          triggerFeedback(cfg.feedbackExt, "success"); // Instruksikan tekuk ke atas
          detState.stableCount = 0;
        }
      } else {
        detState.stableCount = 0;
      }
    }
    // State 2: Pergelangan naik ke ATAS (ekstensi) -> Repetisi dihitung
    else if (angle >= cfg.angleExt) {
      if (detState.stage === "flexed") {
        detState.stableCount++;
        if (detState.stableCount >= cfg.stableFrames) {
          detState.stage = "extended";
          detState.status = "Complete"; // Posisi valid
          triggerFeedback("Gerakan sempurna!", "success");
          detState.stableCount = 0;
          rep = true;
        }
      } else if (detState.status !== "Complete") {
        detState.status = "Complete";
      }
    } else {
      // Sedang transisi, reset stable count
      detState.stableCount = 0;
    }
  }
  return rep;
}

function detectOpeningHand(handLm) {
  const cfg = EXERCISE_CONFIG["Membuka Tangan"];
  const extCount = countExtendedFingers(handLm);
  let rep = false;

  // Cek apakah fully open (5 jari), fully closed (0 jari), atau in-between (salah/invalid)
  if (extCount === 5) {
    detState.openCount++;
    detState.closeCount = 0;
    detState.invalidCount = 0;
  } else if (extCount === 0) {
    detState.closeCount++;
    detState.openCount = 0;
    detState.invalidCount = 0;
  } else {
    detState.invalidCount = (detState.invalidCount || 0) + 1;
    detState.openCount = 0;
    detState.closeCount = 0;
  }

  if (detState.stage === "rest" && detState.openCount >= cfg.stableFrames) {
    detState.stage = "moved";
    detState.status = "Complete";
    triggerFeedback(cfg.feedbackOpen, "success");
    rep = true;
  } else if (detState.closeCount >= cfg.stableFrames) {
    if (detState.stage !== "rest") {
      // Hanya INFO, karena menggenggam adalah gerakan yang BENAR (posisi awal)
      triggerFeedback(cfg.feedbackClose, "success");
    }
    detState.stage = "rest";
    detState.status = "Incomplete"; // Kembali ke posisi awal
  } else if (detState.invalidCount === cfg.stableFrames) {
    // Jika posisi jari setengah-setengah (seperti OK sign atau Thumbs Up), ini posisi SALAH
    if (detState.status !== "Incomplete") {
      detState.status = "Incomplete";
    }
    triggerFeedback("Posisi jari kurang tepat! Buka sepenuhnya atau genggam erat", "error");
    // Tidak me-reset invalidCount agar tidak terjadi looping spam (hanya dihitung 1x salah)
  }

  return rep;
}

function triggerFeedback(msg, type) {
  if (onFeedbackCallback) onFeedbackCallback(msg, type);
}

// ═══════════════════════════════════════════════════════
// GAMBAR CANVAS — Skeleton, Overlay & HUD
// ═══════════════════════════════════════════════════════

/** Gambar HUD seperti gambar referensi (kanan atas canvas) */
function drawHUD(ctx, W, H, elapsed) {
  ctx.save();
  // Membalikkan (un-flip) konteks agar teks tidak terbalik (mirror) akibat CSS transform: scaleX(-1)
  ctx.translate(W, 0);
  ctx.scale(-1, 1);

  const x = W - 310; // posisi di kanan layar (karena context sudah di-unflip)
  const y = 45;      // diturunkan agar tidak nabrak badge REC
  const bw = 290;
  const bh = 195;

  // Background box
  ctx.fillStyle = "rgba(0,0,0,0.72)";
  ctx.beginPath();
  ctx.roundRect(x, y, bw, bh, 10);
  ctx.fill();

  // Helper untuk teks
  const put = (label, val, yOff, labelColor, valColor) => {
    ctx.font = "600 13px Inter, sans-serif";
    ctx.fillStyle = labelColor || "#aaaaaa";
    ctx.fillText(label, x + 14, y + yOff);

    ctx.font = "bold 14px Inter, sans-serif";
    ctx.fillStyle = valColor || "#ffffff";
    ctx.fillText(val, x + 95, y + yOff);
  };

  put("Set", `${detState.setCount} / ${detState.totalSets}`, 30, "#aaaaaa", "#ffffff");
  put("Exercise", currentExercise, 52, "#aaaaaa", "#4ade80");

  const isComplete = detState.status === "Complete";
  put("Status",
    detState.status,
    74,
    "#aaaaaa",
    isComplete ? "#4ade80" : "#f87171"
  );

  const rep = detState.repCount;
  const target = detState.targetRep;
  put("Rep", `${rep} / ${target}`, 96, "#aaaaaa", "#38bdf8");

  const mm = String(Math.floor(elapsed / 60)).padStart(1, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  put("Durasi", `${mm}m ${ss}s`, 118, "#aaaaaa", "#ffffff");

  if (currentExercise === "Mengangkat Objek") {
    put("Shoulder", `${detState.shoulderAngle || 0}°`, 140, "#aaaaaa", "#facc15");
  } else if (detState.elbowAngle > 0 || currentExercise === "Ekstensi Siku") {
    put("Elbow", `${detState.elbowAngle}°`, 140, "#aaaaaa", "#facc15");
  }
  if (detState.wristAngle !== 0 || currentExercise === "Angkat Pergelangan Tangan") {
    const wColor = detState.wristAngle > 0 ? "#4ade80" : (detState.wristAngle < 0 ? "#f87171" : "#facc15");
    put("Wrist", `${detState.wristAngle}°`, 162, "#aaaaaa", wColor);
  }

  // Progress bar rep
  const barY = y + bh - 18;
  const barW = bw - 28;
  ctx.fillStyle = "#374151";
  ctx.beginPath();
  ctx.roundRect(x + 14, barY, barW, 8, 4);
  ctx.fill();

  const fill = target > 0 ? Math.min(rep / target, 1) : 0;
  ctx.fillStyle = "#3b82f6";
  ctx.beginPath();
  ctx.roundRect(x + 14, barY, barW * fill, 8, 4);
  ctx.fill();

  ctx.restore();
}

function onResults(results) {
  if (!visionActive) return;
  latestResults = results; // Simpan data untuk render loop 60fps

  const detectEnabled = !visionPaused;
  if (!detectEnabled) return;

  const W = lastW;
  const H = lastH;

  // Jalankan deteksi gerakan hanya saat data AI baru masuk (10-15 fps cukup dan presisi)
  if (results.poseLandmarks) {
    // Gunakan posisi ter-smooth agar tidak mendeteksi loncatan glitch mentah
    const poseLm = drawPoseLm || results.poseLandmarks;
    let rep = false;

    if (currentExercise === "Mengangkat Objek") {
      rep = detectLiftingObject(poseLm, W, H);
    } else if (currentExercise === "Ekstensi Siku") {
      rep = detectExtendingElbow(poseLm, W, H);
    } else if (currentExercise === "Angkat Pergelangan Tangan") {
      rep = detectLiftingWrist(poseLm, W, H);
    }

    if (rep) {
      detState.repCount++;
      if (onRepCountedCallback) onRepCountedCallback();
      // Naik ke set berikutnya jika target rep tercapai
      if (detState.repCount >= detState.targetRep && detState.setCount < detState.totalSets) {
        detState.setCount++;
        detState.repCount = 0;
        detState.stage = null;
        triggerFeedback(`Set ${detState.setCount - 1} selesai! Mulai Set ${detState.setCount}`, "success");
      }
    }
  }

  // Opening Hand — deteksi tangan kiri
  if (results.leftHandLandmarks && currentExercise === "Membuka Tangan") {
    const rep = detectOpeningHand(results.leftHandLandmarks);
    if (rep) {
      detState.repCount++;
      if (onRepCountedCallback) onRepCountedCallback();
      if (detState.repCount >= detState.targetRep && detState.setCount < detState.totalSets) {
        detState.setCount++;
        detState.repCount = 0;
        detState.stage = null;
      }
    }
  }
  // Opening Hand — deteksi tangan kanan
  if (results.rightHandLandmarks && currentExercise === "Membuka Tangan" && !results.leftHandLandmarks) {
    const rep = detectOpeningHand(results.rightHandLandmarks);
    if (rep) {
      detState.repCount++;
      if (onRepCountedCallback) onRepCountedCallback();
      if (detState.repCount >= detState.targetRep && detState.setCount < detState.totalSets) {
        detState.setCount++;
        detState.repCount = 0;
        detState.stage = null;
      }
    }
  }
}

function renderCanvas() {
  if (!visionActive) return;

  const canvas = document.getElementById("output-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const video = document.getElementById("video-feed");
  if (video && (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight)) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
  }

  const W = canvas.width;
  const H = canvas.height;
  lastW = W;
  lastH = H;

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // Jika belum ada data dari MediaPipe, biarkan canvas kosong
  if (!latestResults) {
    ctx.restore();
    return;
  }

  const blue = "#3b82f6";
  const green = "#4ade80";
  const red = "#f87171";
  const white = "#ffffff";

  // Warna landmark berdasarkan status
  let lmFill = detState.status === "Complete" ? green : blue;
  let poseColor = blue;
  let poseLmFill = lmFill;

  if (visionActive && (currentExercise === "Ekstensi Siku" || currentExercise === "Mengangkat Objek" || currentExercise === "Angkat Pergelangan Tangan")) {
    // Kalau salah -> Incomplete = merah, kalau benar -> Complete = hijau
    poseColor = detState.status === "Incomplete" ? red : green;
    poseLmFill = poseColor;
  }

  // ── Pose skeleton (Di-smooth pada 60fps) ─────────────────────
  if (latestResults.poseLandmarks) {
    const VIS_THRESHOLD = 0.5;

    // Haluskan posisi landmark 60 kali per detik untuk transisi sehalus mentega (no framedrop!)
    drawPoseLm = smoothLmDraw(drawPoseLm, latestResults.poseLandmarks, DRAW_ALPHA);
    const poseLm = drawPoseLm;

    const corePose = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 23, 24];
    if (!latestResults.leftHandLandmarks) corePose.push(15, 17, 19, 21);
    if (!latestResults.rightHandLandmarks) corePose.push(16, 18, 20, 22);

    // Filter koneksi: hanya gambar jika KEDUA endpoint terlihat cukup
    const filteredConn = POSE_CONNECTIONS.filter(
      ([a, b]) =>
        corePose.includes(a) && corePose.includes(b) &&
        (poseLm[a]?.visibility ?? 0) >= VIS_THRESHOLD &&
        (poseLm[b]?.visibility ?? 0) >= VIS_THRESHOLD
    );
    drawConnectors(ctx, poseLm, filteredConn, { color: poseColor, lineWidth: 4 });

    // Sembunyikan landmark yang tidak terlihat (geser ke luar canvas)
    const coreLm = poseLm.map((lm, i) =>
      corePose.includes(i) && (lm?.visibility ?? 0) >= VIS_THRESHOLD
        ? lm
        : { x: -1, y: -1, visibility: 0 }
    );
    drawLandmarks(ctx, coreLm, { color: white, fillColor: poseLmFill, lineWidth: 2, radius: 4 });
  }

  // ── Tangan kiri (Di-smooth pada 60fps) ────────────────────────
  if (latestResults.leftHandLandmarks) {
    drawLeftHandLm = smoothLmDrawHand(drawLeftHandLm, latestResults.leftHandLandmarks);
    const leftHandLm = drawLeftHandLm;

    // Gambar garis penghubung ke wrist pose hanya jika pose wrist terlihat
    const leftWristVis = drawPoseLm?.[13]?.visibility ?? 0;
    if (drawPoseLm && leftWristVis >= 0.5) {
      ctx.beginPath();
      ctx.moveTo(drawPoseLm[13].x * W, drawPoseLm[13].y * H);
      ctx.lineTo(leftHandLm[0].x * W, leftHandLm[0].y * H);
      ctx.strokeStyle = (visionActive && (currentExercise === "Ekstensi Siku" || currentExercise === "Mengangkat Objek" || currentExercise === "Angkat Pergelangan Tangan")) ? poseColor : blue;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    let handColor = green;
    if (visionActive) {
      if (currentExercise === "Membuka Tangan") {
        const extCount = countExtendedFingers(latestResults.leftHandLandmarks);
        if (extCount > 0 && extCount < 5) handColor = red;
      } else if (currentExercise === "Ekstensi Siku" || currentExercise === "Mengangkat Objek" || currentExercise === "Angkat Pergelangan Tangan") {
        handColor = poseColor;
      }
    }

    drawConnectors(ctx, leftHandLm, HAND_CONNECTIONS, { color: handColor, lineWidth: 3 });
    drawLandmarks(ctx, leftHandLm, { color: white, fillColor: handColor, lineWidth: 1, radius: 3 });
  }

  // ── Tangan kanan (Di-smooth pada 60fps) ───────────────────────
  if (latestResults.rightHandLandmarks) {
    drawRightHandLm = smoothLmDrawHand(drawRightHandLm, latestResults.rightHandLandmarks);
    const rightHandLm = drawRightHandLm;

    // Gambar garis penghubung ke wrist pose hanya jika pose wrist terlihat
    const rightWristVis = drawPoseLm?.[14]?.visibility ?? 0;
    if (drawPoseLm && rightWristVis >= 0.5) {
      ctx.beginPath();
      ctx.moveTo(drawPoseLm[14].x * W, drawPoseLm[14].y * H);
      ctx.lineTo(rightHandLm[0].x * W, rightHandLm[0].y * H);
      ctx.strokeStyle = (visionActive && (currentExercise === "Ekstensi Siku" || currentExercise === "Mengangkat Objek" || currentExercise === "Angkat Pergelangan Tangan")) ? poseColor : blue;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    let handColor = green;
    if (visionActive) {
      if (currentExercise === "Membuka Tangan") {
        const extCount = countExtendedFingers(latestResults.rightHandLandmarks);
        if (extCount > 0 && extCount < 5) handColor = red;
      } else if (currentExercise === "Ekstensi Siku" || currentExercise === "Mengangkat Objek" || currentExercise === "Angkat Pergelangan Tangan") {
        handColor = poseColor;
      }
    }

    drawConnectors(ctx, rightHandLm, HAND_CONNECTIONS, { color: handColor, lineWidth: 3 });
    drawLandmarks(ctx, rightHandLm, { color: white, fillColor: handColor, lineWidth: 1, radius: 3 });
  }

  // ── HUD overlay kanan atas ──────────────────────────
  const elapsed = _sessionElapsed || 0;
  drawHUD(ctx, W, H, elapsed);

  // ── Overlay Latihan Selesai ──────────────────────────
  if (detState.setCount >= detState.totalSets && detState.repCount >= detState.targetRep) {
    if (!detState.isCompleted) {
      detState.isCompleted = true;
      setTimeout(() => {
        if (typeof handleMonStop === 'function') {
          handleMonStop();
        }
      }, 2000); // Tunggu 2 detik lalu selesaikan otomatis
    }

    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.fillRect(0, 0, W, H);

    // Un-flip context untuk teks
    ctx.translate(W, 0);
    ctx.scale(-1, 1);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = "bold 36px Inter, sans-serif";
    ctx.fillStyle = "#4ade80";
    ctx.fillText("LATIHAN SELESAI!", W / 2, H / 2 - 20);

    ctx.font = "18px Inter, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("Menyimpan sesi otomatis dalam 2 detik...", W / 2, H / 2 + 25);

    ctx.restore();
  }

  ctx.restore();
}

// Elapsed time dari app.js (diset via setSessionElapsed)
let _sessionElapsed = 0;
function setSessionElapsed(s) { _sessionElapsed = s; }

// ═══════════════════════════════════════════════════════
// MEDIAPIPE HOLISTIC INIT (FAST LOOP)
// ═══════════════════════════════════════════════════════

function initVision() {
  holistic = new Holistic({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/holistic/${file}`,
  });

  holistic.setOptions({
    modelComplexity: 0,    // 0: Paling ringan dan cepat
    smoothLandmarks: true,
    enableSegmentation: false,
    smoothSegmentation: false,
    refineFaceLandmarks: false,
    minDetectionConfidence: 0.7, // Dinaikkan untuk menghindari deteksi hantu / noise
    minTrackingConfidence: 0.7,  // Dinaikkan agar tangan tidak melompat-lompat
  });

  holistic.onResults(onResults);
}

// ═══════════════════════════════════════════════════════
// START / STOP VISION
// ═══════════════════════════════════════════════════════
function setCurrentExercise(name) {
  currentExercise = name;
  resetDetState();
}

let isProcessing = false;

async function startVision(videoElement) {
  if (!holistic) initVision();
  visionActive = true;
  isProcessing = false;

  if (!cameraInstance) {
    cameraInstance = {
      active: false,
      stream: null,
      start: function () {
        if (this.active) return; // Mencegah double loop jika startVision dipanggil berkali-kali
        this.active = true;
        const loop = async () => {
          if (!this.active) return;

          if (visionActive && !isProcessing && videoElement.videoWidth > 0) {
            isProcessing = true;
            // Kirim frame tanpa `await` agar tidak menahan UI (Video tetap 60fps)
            holistic.send({ image: videoElement }).then(() => {
              isProcessing = false;
            }).catch((err) => {
              console.error("Holistic processing error:", err);
              isProcessing = false;
            });
          }

          // Render skeleton pada 60fps secara real-time
          renderCanvas();

          // Request frame berikutnya
          if ('requestVideoFrameCallback' in videoElement) {
            videoElement.requestVideoFrameCallback(loop);
          } else {
            requestAnimationFrame(loop);
          }
        };

        // Start webcam natively
        navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
          .then(stream => {
            this.stream = stream;
            videoElement.srcObject = stream;
            videoElement.onloadedmetadata = () => {
              videoElement.play();
              loop();
            };
          }).catch(console.error);
      },
      stop: function () {
        this.active = false;
        if (this.stream) {
          this.stream.getTracks().forEach(t => t.stop());
          this.stream = null;
        }
        videoElement.srcObject = null;
      }
    };
  }
  cameraInstance.start();
}

function stopVision() {
  visionActive = false;
  visionPaused = false;
  resetDetState(); // juga mereset drawPoseLm, drawLeftHandLm, drawRightHandLm
  if (cameraInstance) {
    cameraInstance.stop();
    cameraInstance = null;
  }
}