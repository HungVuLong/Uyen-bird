'use strict';

/* ============================================================
   Flappy Parrot — game.js
   Tách module: CONFIG / SKINS / STORAGE / AUDIO / STATE /
   PHYSICS / RENDERER / INPUT
   ============================================================ */

// ---------- DOM ----------
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const gameFrame = document.getElementById('gameFrame');
const scoreDisplay = document.getElementById('scoreDisplay');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalScoreEl = document.getElementById('finalScore');
const bestScoreEl = document.getElementById('bestScore');
const newRecordEl = document.getElementById('newRecord');
const unlockNoticeEl = document.getElementById('unlockNotice');
const startBestScoreEl = document.getElementById('startBestScore');
const muteBtn = document.getElementById('muteBtn');
const homeBtn = document.getElementById('homeBtn');
const playBtn = document.getElementById('playBtn');
const restartBtn = document.getElementById('restartBtn');
const gameOverHomeBtn = document.getElementById('gameOverHomeBtn');
const charCards = Array.from(document.querySelectorAll('.char-card'));

// ---------- CONFIG ----------
const CONFIG = {
  width: 420,
  height: 640,
  groundHeight: 84,
  gravity: 1500,          // px/s^2
  jumpStrength: -470,     // px/s
  maxFallSpeed: 880,      // px/s
  birdX: 92,
  birdWidth: 48,
  birdHeight: 38,
  hitboxScale: 0.86,      // thu nhỏ hitbox ~14% cho công bằng
  pipeWidth: 74,
  pipeGap: 170,
  pipeSpeed: 175,         // px/s
  pipeSpeedPer10: 14,     // +mỗi 10 điểm
  maxPipeSpeed: 285,
  pipeSpacing: 280,       // px bay giữa hai ống
  startBirdY: 268,
  restartCooldown: 450,   // ms, tránh Space "dính" sau khi chết
  poopInterval: 3,        // giây: cứ 3s chim thả một cục
  poopGravity: 1250,      // px/s^2
  speechInterval: 2,      // giây: cứ 2s chim kêu một lần
  speechDuration: 1.7,    // giây bong bóng lời thoại tồn tại
  foodChancePerPipe: 0.3, // tỉ lệ mỗi ống mang theo đồ ăn
  seedChance: 0.65,       // tỉ lệ đồ ăn là hạt hướng dương (còn lại là bột)
  streakWindow: 6,        // giây ăn đồ ăn tiếp theo để giữ / tăng streak
};

const OUTLINE = '#5b3a29';
const GROUND_TOP = CONFIG.height - CONFIG.groundHeight;

// ---------- SKINS ----------
const SKINS = {
  lovebird: {
    label: 'bép bép',
    body: '#FFD93D',        // vàng chanh
    belly: '#FFF3AE',
    face: '#FF9E9E',        // hồng đào
    cheek: '#FF7B8A',
    wing: '#FFC531',
    wingSecondary: '#FFB703',
    tail: '#FFC531',
    crest: '#FFD93D',
    beak: '#FFF3D6',        // mỏ kem
    beakShadow: '#F0D08F',
    foot: '#E8833A',
    scallop: false,
    phrases: ['ĐỒ ĂN CỦA TAO'],
  },
  conure: {
    label: 'Cam',
    body: '#FF9F1C',        // vàng cam rực
    belly: '#FFD166',
    face: '#FFB703',
    cheek: '#FF6B35',
    wing: '#2FBF71',        // xanh lá
    wingSecondary: '#3A86FF', // pha xanh dương
    tail: '#2FBF71',
    crest: '#FF6B35',
    beak: '#565656',        // mỏ xám đen
    beakShadow: '#3B3B3B',
    foot: '#8A8A8A',
    scallop: false,
    phrases: ['Kẹc', 'Két'],
  },
  quaker: {
    label: 'Cục ki',
    body: '#8FE3CF',        // xanh ngọc pastel
    belly: '#EFF3F1',       // bụng xám trắng
    face: '#A8EAD9',
    cheek: '#F6B8C1',
    wing: '#63C7B2',
    wingSecondary: '#4FB3A9',
    tail: '#63C7B2',
    crest: '#8FE3CF',
    beak: '#F6B8C1',        // mỏ hồng da
    beakShadow: '#E892A2',
    foot: '#D98C7A',
    scallop: true,          // vảy cá trên bụng
    phrases: ['cục ki', 'Hà ơi', 'chào khách'],
  },
  poodle: {
    label: 'Đen',
    body: '#3B3638',        // lông đen
    belly: '#5A5355',
    face: '#454043',
    cheek: '#8A5A68',
    wing: '#8D8480',        // cánh xám trên lưng
    wingSecondary: '#B8AFA9',
    tail: '#3B3638',
    crest: '#3B3638',
    beak: '#FF8FA3',
    beakShadow: '#E86B84',
    foot: '#3B3638',
    scallop: false,
    phrases: ['Gâu', 'Gâu gâu'],
    unlockAt: 30,           // mở khoá khi kỷ lục >= 30
    muzzle: '#7D7470',
    nose: '#171212',
    ear: '#241F21',
    collar: '#E63946',
    tongue: '#FF8FA3',
  },
};
const CHARACTER_IDS = Object.keys(SKINS);

// ---------- ĐỒ ĂN (xuất hiện random, ăn được cộng điểm) ----------
const FOODS = {
  seed: { points: 3, label: 'Hạt hướng dương', badge: '#5CB83A', poodleLabel: 'Xúc xích', poodleBadge: '#E63946' },
  powder: { points: 5, label: 'Bột', badge: '#FF8C42', poodleLabel: 'Xương', poodleBadge: '#8D6E63' },
};

// Khi chơi Đen: hạt hướng dương -> xúc xích (+3), bột -> xương (+5)
function getFoodDef(type) {
  const base = FOODS[type];
  if (currentCharacter !== 'poodle') return base;
  return { points: base.points, label: base.poodleLabel, badge: base.poodleBadge };
}

// ---------- STORAGE (an toàn khi mở bằng file://) ----------
const Storage = {
  get(key, fallback) {
    try {
      const value = window.localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (err) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (err) { /* bỏ qua nếu trình duyệt chặn lưu trữ */ }
  },
};
const KEYS = {
  character: 'flappyParrotCharacter',
  highScore: 'flappyParrotHighScore',
  muted: 'flappyParrotMuted',
};

// ---------- AUDIO (Web Audio API, tự tổng hợp) ----------
const AudioFX = (() => {
  let audioCtx = null;
  let lastFlapAt = 0;
  let muted = Storage.get(KEYS.muted, '0') === '1';

  function ensure() {
    // Chỉ tạo/resume AudioContext sau tương tác thật để tránh warning của trình duyệt
    const hasActivation = !navigator.userActivation || navigator.userActivation.hasBeenActive;
    if (!audioCtx) {
      if (!hasActivation) return null;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      } catch (err) {
        audioCtx = null;
      }
    }
    if (audioCtx && audioCtx.state === 'suspended' && hasActivation) {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function tone({ type = 'sine', from, to, duration, delay = 0, volume = 0.16 }) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(from, 1), t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t0 + duration);
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
      osc.connect(gain).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch (err) { /* âm thanh là phụ trợ, bỏ qua lỗi */ }
  }

  function updateMuteButton() {
    const iconOn = muteBtn.querySelector('.icon-sound-on');
    const iconOff = muteBtn.querySelector('.icon-sound-off');
    if (iconOn) iconOn.hidden = muted;
    if (iconOff) iconOff.hidden = !muted;
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.setAttribute('aria-label', muted ? 'Bật âm thanh' : 'Tắt âm thanh');
  }

  return {
    ensure,
    updateMuteButton,
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      Storage.set(KEYS.muted, muted ? '1' : '0');
      updateMuteButton();
      if (!muted) this.flap();
    },
    flap() {
      const now = performance.now();
      if (now - lastFlapAt < 60) return;
      lastFlapAt = now;
      tone({ type: 'triangle', from: 540, to: 180, duration: 0.12, volume: 0.14 });
    },
    point() {
      tone({ type: 'sine', from: 987, to: 987, duration: 0.08, volume: 0.16 });
      tone({ type: 'sine', from: 1318, to: 1318, duration: 0.16, delay: 0.07, volume: 0.16 });
    },
    hit() {
      tone({ type: 'sawtooth', from: 220, to: 45, duration: 0.35, volume: 0.2 });
      tone({ type: 'sine', from: 95, to: 40, duration: 0.3, delay: 0.02, volume: 0.24 });
    },
    chirp(characterId) {
      if (characterId === 'conure') {
        // Cam kêu quang quác, to và chói
        tone({ type: 'square', from: 650, to: 280, duration: 0.14, volume: 0.12 });
        tone({ type: 'square', from: 920, to: 350, duration: 0.12, delay: 0.16, volume: 0.1 });
      } else if (characterId === 'poodle') {
        // Đen sủa "gâu": hai tiếng ngắn, trầm
        tone({ type: 'sawtooth', from: 320, to: 130, duration: 0.09, volume: 0.16 });
        tone({ type: 'sawtooth', from: 340, to: 140, duration: 0.09, delay: 0.13, volume: 0.14 });
      } else if (characterId === 'quaker') {
        // Cục ki kêu líu lo, nhẹ nhàng
        tone({ type: 'sine', from: 880, to: 1320, duration: 0.09, volume: 0.12 });
        tone({ type: 'sine', from: 990, to: 1480, duration: 0.09, delay: 0.12, volume: 0.1 });
      } else {
        // bép bép kêu chíp chíp thanh cao
        tone({ type: 'sine', from: 1500, to: 1150, duration: 0.07, volume: 0.12 });
        tone({ type: 'sine', from: 1500, to: 1150, duration: 0.07, delay: 0.09, volume: 0.12 });
      }
    },
    bonus() {
      // Ăn Bột (+5): arpeggio lấp lánh đi lên
      tone({ type: 'sine', from: 1046, to: 1046, duration: 0.09, volume: 0.14 });
      tone({ type: 'sine', from: 1318, to: 1318, duration: 0.09, delay: 0.06, volume: 0.14 });
      tone({ type: 'sine', from: 1568, to: 1568, duration: 0.16, delay: 0.12, volume: 0.14 });
    },
    transform() {
      // Lên Level streak: quét đi lên + chuông lấp lánh
      tone({ type: 'sawtooth', from: 200, to: 900, duration: 0.25, volume: 0.1 });
      tone({ type: 'sine', from: 880, to: 880, duration: 0.1, delay: 0.18, volume: 0.14 });
      tone({ type: 'sine', from: 1174, to: 1174, duration: 0.1, delay: 0.27, volume: 0.14 });
      tone({ type: 'sine', from: 1568, to: 1568, duration: 0.2, delay: 0.36, volume: 0.14 });
    },
  };
})();

// ---------- SPRITE (tùy chọn: assets/<id>.png, không có thì fallback Canvas) ----------
const sprites = {};
function tryLoadSprites() {
  // Fetch chỉ chạy khi qua HTTP(S); mở file:// sẽ dùng bản vẽ Canvas (không sinh lỗi console).
  if (window.location.protocol === 'file:') return;
  CHARACTER_IDS.forEach((id) => {
    const url = 'assets/' + id + '.png';
    fetch(url, { method: 'HEAD' })
      .then((res) => {
        if (!res.ok) return;
        const img = new Image();
        img.onload = () => { sprites[id] = img; };
        img.onerror = () => { delete sprites[id]; };
        img.src = url;
      })
      .catch(() => { /* không có sprite: dùng bản vẽ Canvas */ });
  });
}

// ---------- STATE ----------
const GameState = { START: 'START', PLAYING: 'PLAYING', GAMEOVER: 'GAMEOVER' };
let gameState = GameState.START;
let currentCharacter = Storage.get(KEYS.character, 'lovebird');
if (!SKINS[currentCharacter]) currentCharacter = 'lovebird';
let highScore = parseInt(Storage.get(KEYS.highScore, '0'), 10) || 0;
if ((SKINS[currentCharacter].unlockAt || 0) > highScore) currentCharacter = 'lovebird';

let bird = null;
let pipes = [];
let clouds = [];
let score = 0;
let elapsed = 0;
let groundOffset = 0;
let spawnAccumulator = 0;
let flapTimer = 0;
let gameOverAt = 0;
let gameOverTimeout = null;
let isNewRecord = false;
let poops = [];
let splats = [];
let splashParticles = [];
let poopTimer = 0;
let totalPoopsDropped = 0;
let speechTimer = 0;
let currentSpeech = null;
let lastSpeechText = '';
let foods = [];
let popups = [];
let sparkles = [];
let totalFoodsSpawned = 0;
let foodsCollected = 0;
let streakCount = 0;
let streakTimer = 0;
let streakBanner = null;

function createBird() {
  return {
    x: CONFIG.birdX,
    y: CONFIG.startBirdY,
    velocity: 0,
    rotation: 0,
    wingPhase: 0,
  };
}

function currentPipeSpeed() {
  const bonus = Math.floor(score / 10) * CONFIG.pipeSpeedPer10;
  return Math.min(CONFIG.maxPipeSpeed, CONFIG.pipeSpeed + bonus);
}

function resetGame() {
  if (gameOverTimeout) {
    clearTimeout(gameOverTimeout);
    gameOverTimeout = null;
  }
  bird = createBird();
  pipes = [];
  score = 0;
  flapTimer = 0;
  isNewRecord = false;
  spawnAccumulator = CONFIG.pipeSpacing - 210; // ống đầu tiên xuất hiện sớm vừa phải
  groundOffset = 0;
  poops = [];
  splats = [];
  splashParticles = [];
  poopTimer = 0;
  speechTimer = 0;
  currentSpeech = null;
  lastSpeechText = '';
  foods = [];
  popups = [];
  sparkles = [];
  streakCount = 0;
  streakTimer = 0;
  streakBanner = null;
  updateScoreDisplay(false);
}

// ---------- UI ----------
function updateScoreDisplay(animatePop) {
  scoreDisplay.textContent = String(score);
  if (animatePop && typeof scoreDisplay.animate === 'function') {
    scoreDisplay.animate(
      [
        { transform: 'translateX(-50%) scale(1.28)' },
        { transform: 'translateX(-50%) scale(1)' },
      ],
      { duration: 180, easing: 'ease-out' }
    );
  }
}

function updateStartBest() {
  startBestScoreEl.textContent = 'Kỷ lục: ' + highScore;
  updateCharacterLocks();
}

function isCharacterUnlocked(id) {
  const unlockAt = (SKINS[id] && SKINS[id].unlockAt) || 0;
  return highScore >= unlockAt;
}

function updateCharacterLocks() {
  charCards.forEach((card) => {
    const id = card.dataset.character;
    const locked = !isCharacterUnlocked(id);
    card.classList.toggle('locked', locked);
    card.setAttribute('aria-disabled', String(locked));
    const badge = card.querySelector('[data-lock-badge]');
    if (badge) {
      badge.hidden = !locked;
      if (locked) badge.textContent = 'Khoá · ' + highScore + '/' + (SKINS[id].unlockAt || 0);
    }
  });
}

function selectCharacter(id) {
  if (!SKINS[id]) return false;
  if (!isCharacterUnlocked(id)) return false;
  currentCharacter = id;
  Storage.set(KEYS.character, id);
  charCards.forEach((card) => {
    const selected = card.dataset.character === id;
    card.classList.toggle('selected', selected);
    card.setAttribute('aria-pressed', String(selected));
  });
  updateCharacterLocks();
  return true;
}

function showStartScreen() {
  gameState = GameState.START;
  resetGame();
  startScreen.hidden = false;
  gameOverScreen.hidden = true;
  scoreDisplay.hidden = true;
  homeBtn.hidden = true;
  updateStartBest();
}

function saveHighScoreIfNeeded() {
  if (score > highScore) {
    highScore = score;
    Storage.set(KEYS.highScore, highScore);
  }
}

// Về màn hình chính: giữ nguyên kỷ lục (đang chơi dở vượt kỷ lục cũng lưu luôn)
function goHome() {
  if (gameState === GameState.PLAYING) saveHighScoreIfNeeded();
  showStartScreen();
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
}

function startGame() {
  resetGame();
  gameState = GameState.PLAYING;
  startScreen.hidden = true;
  gameOverScreen.hidden = true;
  scoreDisplay.hidden = false;
  homeBtn.hidden = false;
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
  flap();
}

function endGame(hitGround) {
  if (gameState !== GameState.PLAYING) return;
  gameState = GameState.GAMEOVER;
  gameOverAt = performance.now();
  flapTimer = 0;
  AudioFX.hit();

  if (hitGround) {
    bird.y = GROUND_TOP - CONFIG.birdHeight / 2 + 5;
    bird.velocity = 0;
    bird.rotation = 1.25;
  } else {
    bird.velocity = Math.min(bird.velocity, -220); // nảy nhẹ rồi rơi xuống đất
  }

  const wasPoodleUnlocked = isCharacterUnlocked('poodle');
  isNewRecord = score > highScore && score > 0;
  saveHighScoreIfNeeded();
  const justUnlockedPoodle = !wasPoodleUnlocked && isCharacterUnlocked('poodle');
  finalScoreEl.textContent = String(score);
  bestScoreEl.textContent = String(highScore);
  newRecordEl.hidden = !isNewRecord;
  unlockNoticeEl.hidden = !justUnlockedPoodle;
  updateStartBest();
  scoreDisplay.hidden = true;

  // Hiện panel sau một nhịp để người chơi thấy chim choáng/rơi
  if (gameOverTimeout) clearTimeout(gameOverTimeout);
  gameOverTimeout = setTimeout(() => {
    if (gameState === GameState.GAMEOVER) gameOverScreen.hidden = false;
  }, 450);
}

// ---------- PHYSICS ----------
function flap() {
  if (gameState !== GameState.PLAYING || !bird) return;
  bird.velocity = CONFIG.jumpStrength;
  flapTimer = 0.22;
  AudioFX.flap();
}

function spawnPipe() {
  const margin = 58;
  const minTop = margin;
  const maxTop = GROUND_TOP - CONFIG.pipeGap - margin;
  const topH = minTop + Math.random() * Math.max(0, maxTop - minTop);
  pipes.push({ x: CONFIG.width + 12, topH, passed: false });
  spawnFoodForPipe(pipes[pipes.length - 1]);
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function getBirdHitRect() {
  const hitW = CONFIG.birdWidth * CONFIG.hitboxScale;
  const hitH = CONFIG.birdHeight * CONFIG.hitboxScale;
  return {
    x: bird.x - hitW / 2,
    y: bird.y - hitH / 2,
    w: hitW,
    h: hitH,
  };
}

function checkCollisions() {
  const birdRect = getBirdHitRect();
  const hitH = birdRect.h;

  if (bird.y + hitH / 2 >= GROUND_TOP) {
    endGame(true);
    return true;
  }

  for (const pipe of pipes) {
    const topRect = { x: pipe.x, y: -8, w: CONFIG.pipeWidth, h: pipe.topH + 8 };
    const bottomRect = {
      x: pipe.x,
      y: pipe.topH + CONFIG.pipeGap,
      w: CONFIG.pipeWidth,
      h: GROUND_TOP - (pipe.topH + CONFIG.pipeGap) + 8,
    };
    if (rectsOverlap(birdRect, topRect) || rectsOverlap(birdRect, bottomRect)) {
      endGame(false);
      return true;
    }
  }
  return false;
}

function updatePipes(dt, speed) {
  // Sinh ống theo quãng đường bay (đồng nhất theo tốc độ hiện tại)
  spawnAccumulator += speed * dt;
  if (spawnAccumulator >= CONFIG.pipeSpacing) {
    spawnAccumulator -= CONFIG.pipeSpacing;
    spawnPipe();
  }

  const birdRight = bird.x + CONFIG.birdWidth / 2;
  for (const pipe of pipes) {
    pipe.x -= speed * dt;
    if (!pipe.passed && birdRight > pipe.x + CONFIG.pipeWidth / 2) {
      pipe.passed = true;
      score += 1;
      updateScoreDisplay(true);
      AudioFX.point();
    }
  }

  // Xóa ống đã ra khỏi màn hình
  pipes = pipes.filter((pipe) => pipe.x + CONFIG.pipeWidth > -16);
}

function updateBirdPlaying(dt) {
  bird.velocity = Math.min(CONFIG.maxFallSpeed, bird.velocity + CONFIG.gravity * dt);
  bird.y += bird.velocity * dt;

  // Trần: không cho bay khỏi màn hình
  const minY = CONFIG.birdHeight / 2;
  if (bird.y < minY) {
    bird.y = minY;
    if (bird.velocity < 0) bird.velocity = 0;
  }

  if (flapTimer > 0) flapTimer = Math.max(0, flapTimer - dt);
  const wingSpeed = flapTimer > 0 ? 38 : bird.velocity < 0 ? 24 : bird.velocity > 480 ? 6 : 11;
  bird.wingPhase += dt * wingSpeed;

  // Xoay mũi: vỗ cánh ngẩng lên, rơi chúi xuống
  let targetRotation;
  if (bird.velocity < 0) {
    targetRotation = -0.38;
  } else {
    const dive = Math.min(1, bird.velocity / CONFIG.maxFallSpeed);
    targetRotation = dive * 1.3;
  }
  const lerpRate = bird.velocity < 0 ? 20 : 7;
  bird.rotation += (targetRotation - bird.rotation) * Math.min(1, lerpRate * dt);
}

function updateBirdStart(dt) {
  // Chim idle ở vùng trống phía trên mặt đất (dưới nội dung overlay)
  bird.y = 502 + Math.sin(elapsed * 2.6) * 9;
  bird.rotation = Math.sin(elapsed * 2.6 + 0.6) * 0.09;
  bird.wingPhase += dt * 12;
}

function updateBirdGameOver(dt) {
  const floorY = GROUND_TOP - CONFIG.birdHeight / 2 + 5;
  if (bird.y < floorY) {
    bird.velocity = Math.min(CONFIG.maxFallSpeed, bird.velocity + CONFIG.gravity * dt);
    bird.y += bird.velocity * dt;
    bird.rotation += (1.3 - bird.rotation) * Math.min(1, 6 * dt);
    if (bird.y >= floorY) {
      bird.y = floorY;
      bird.velocity = 0;
      bird.rotation = 1.3;
    }
  } else {
    bird.rotation += (1.3 - bird.rotation) * Math.min(1, 8 * dt);
  }
}

// ---------- HIỆU ỨNG: cứ 3s chim thả một cục (chỉ trang trí, không gây va chạm) ----------
function spawnPoop() {
  if (!bird || poops.length >= 10) return;
  poops.push({
    x: bird.x - CONFIG.birdWidth / 2 + 4,
    y: bird.y + CONFIG.birdHeight / 2 - 2,
    vx: -currentPipeSpeed() * 0.25 - 20,
    vy: Math.max(-60, Math.min(220, bird.velocity * 0.25)),
    rotation: (Math.random() - 0.5) * 0.4,
    spin: (Math.random() - 0.5) * 2.4,
    scale: 0.9 + Math.random() * 0.25,
  });
  totalPoopsDropped += 1;
}

function spawnSplash(x, y) {
  for (let i = 0; i < 10; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 130;
    splashParticles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 70,
      r: 1.5 + Math.random() * 2.5,
      life: 0,
      maxLife: 0.35 + Math.random() * 0.25,
    });
  }
  if (splashParticles.length > 80) splashParticles.splice(0, splashParticles.length - 80);
}

function createSplat(x) {
  const droplets = [];
  for (let i = 0; i < 6; i++) {
    droplets.push({
      dx: (Math.random() - 0.5) * 46,
      dy: Math.random() * 3,
      r: 1.5 + Math.random() * 2.5,
    });
  }
  splats.push({ x, life: 0, maxLife: 1.4, droplets });
  if (splats.length > 10) splats.shift();
}

function updatePoops(dt) {
  if (gameState === GameState.PLAYING) {
    poopTimer += dt;
    if (poopTimer >= CONFIG.poopInterval) {
      poopTimer -= CONFIG.poopInterval;
      spawnPoop();
    }
  }

  const speed = gameState === GameState.PLAYING ? currentPipeSpeed() : 0;

  poops = poops.filter((poop) => {
    poop.vy = Math.min(950, poop.vy + CONFIG.poopGravity * dt);
    poop.x += poop.vx * dt;
    poop.y += poop.vy * dt;
    poop.rotation += poop.spin * dt;

    if (poop.y + 10 >= GROUND_TOP) {
      createSplat(poop.x);
      spawnSplash(poop.x, GROUND_TOP - 2);
      return false;
    }

    const poopRect = { x: poop.x - 8, y: poop.y - 8, w: 16, h: 18 };
    for (const pipe of pipes) {
      const topRect = { x: pipe.x, y: -8, w: CONFIG.pipeWidth, h: pipe.topH + 8 };
      const bottomRect = {
        x: pipe.x,
        y: pipe.topH + CONFIG.pipeGap,
        w: CONFIG.pipeWidth,
        h: GROUND_TOP - (pipe.topH + CONFIG.pipeGap) + 8,
      };
      if (rectsOverlap(poopRect, topRect) || rectsOverlap(poopRect, bottomRect)) {
        spawnSplash(poop.x, poop.y + 8);
        return false;
      }
    }

    return poop.x > -30 && poop.y < GROUND_TOP;
  });

  splats = splats.filter((splat) => {
    splat.life += dt;
    splat.x -= speed * dt;
    return splat.life < splat.maxLife && splat.x > -40;
  });

  splashParticles = splashParticles.filter((particle) => {
    particle.life += dt;
    particle.vy += 900 * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    if (gameState === GameState.PLAYING) particle.x -= speed * 0.4 * dt;
    return particle.life < particle.maxLife;
  });
}

// ---------- HIỆU ỨNG: cứ 2s chim kêu + hiện bong bóng chữ trên đầu ----------
function sayPhrase() {
  const phrases = (SKINS[currentCharacter] && SKINS[currentCharacter].phrases) || [];
  if (!phrases.length) return;
  let text = phrases[0];
  do {
    text = phrases[Math.floor(Math.random() * phrases.length)];
  } while (phrases.length > 1 && text === lastSpeechText);
  lastSpeechText = text;
  currentSpeech = { text, life: 0, maxLife: CONFIG.speechDuration };
  AudioFX.chirp(currentCharacter);
}

function updateSpeech(dt) {
  if (gameState === GameState.PLAYING) {
    speechTimer += dt;
    if (speechTimer >= CONFIG.speechInterval) {
      speechTimer -= CONFIG.speechInterval;
      sayPhrase();
    }
  }
  if (currentSpeech) {
    currentSpeech.life += dt;
    if (currentSpeech.life >= currentSpeech.maxLife) currentSpeech = null;
  }
}

// ---------- ĐỒ ĂN RANDOM: gắn theo ống, ăn được cộng điểm ----------
function spawnFoodForPipe(pipe) {
  if (Math.random() >= CONFIG.foodChancePerPipe) return;
  const type = Math.random() < CONFIG.seedChance ? 'seed' : 'powder';
  const y = pipe.topH + CONFIG.pipeGap / 2 + (Math.random() - 0.5) * 52;
  foods.push({
    x: pipe.x + CONFIG.pipeWidth / 2,
    y,
    currentY: y,
    type,
    phase: Math.random() * Math.PI * 2,
    taken: false,
  });
  totalFoodsSpawned += 1;
}

function spawnSparkles(x, y, type) {
  const colors = type === 'powder' ? ['#FFB35C', '#FFD93D', '#FFFFFF'] : ['#FFD93D', '#7BC950', '#FFF3B0'];
  for (let i = 0; i < 10; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 110;
    sparkles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      r: 2 + Math.random() * 2,
      color: colors[i % colors.length],
      life: 0,
      maxLife: 0.5 + Math.random() * 0.3,
    });
  }
  if (sparkles.length > 80) sparkles.splice(0, sparkles.length - 80);
}

// ---------- STREAK: ăn đồ ăn liên tiếp -> biến hình Level 2 / 3 ----------
function getStreakLevel(count) {
  if (count >= 3) return 3;
  if (count === 2) return 2;
  return 1;
}

function resetStreak(missed) {
  const hadLevel = getStreakLevel(streakCount);
  streakCount = 0;
  streakTimer = 0;
  if (hadLevel >= 2 && bird) {
    popups.push({
      x: bird.x + 34,
      y: bird.y - 34,
      text: missed ? 'MẤT STREAK!' : 'STREAK KẾT THÚC',
      color: '#E63946',
      life: 0,
      maxLife: 0.9,
    });
    if (popups.length > 6) popups.shift();
  }
}

function updateStreak(dt) {
  if (gameState === GameState.PLAYING) {
    if (streakCount > 0) {
      streakTimer -= dt;
      if (streakTimer <= 0) resetStreak(false);
    }

    // Vệt sparkles sau chim khi đã biến hình
    const level = getStreakLevel(streakCount);
    if (level >= 2 && bird && Math.random() < dt * 28) {
      const colors =
        level >= 3
          ? ['#FFD93D', '#FF8C42', '#FF6B9D', '#4CC9F0']
          : ['#FF8C42', '#FFD93D'];
      sparkles.push({
        x: bird.x - 24,
        y: bird.y + 6 + (Math.random() - 0.5) * 12,
        vx: -60 - Math.random() * 60,
        vy: (Math.random() - 0.5) * 50,
        r: 2 + Math.random() * 2.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0,
        maxLife: 0.5 + Math.random() * 0.3,
      });
      if (sparkles.length > 80) sparkles.splice(0, sparkles.length - 80);
    }
  }

  if (streakBanner) {
    streakBanner.life += dt;
    if (streakBanner.life >= streakBanner.maxLife) streakBanner = null;
  }
}

function collectFood(food) {
  food.taken = true;
  foodsCollected += 1;
  const def = getFoodDef(food.type);
  const prevLevel = getStreakLevel(streakCount);
  streakCount += 1;
  streakTimer = CONFIG.streakWindow;
  score += def.points;
  updateScoreDisplay(true);
  popups.push({
    x: food.x,
    y: food.currentY - 16,
    text: '+' + def.points,
    color: def.badge,
    life: 0,
    maxLife: 0.9,
  });
  if (popups.length > 6) popups.shift();
  spawnSparkles(food.x, food.currentY, food.type);

  const newLevel = getStreakLevel(streakCount);
  if (newLevel > prevLevel) {
    streakBanner = { level: newLevel, life: 0, maxLife: 1.5 };
    spawnSparkles(bird.x, bird.y, 'powder');
    AudioFX.transform();
  } else if (food.type === 'powder') {
    AudioFX.bonus();
  } else {
    AudioFX.point();
  }
}

function updateFoods(dt, speed, canCollect) {
  const birdRect = getBirdHitRect();
  foods = foods.filter((food) => {
    if (food.taken) return false;
    food.x -= speed * dt;
    food.currentY = food.y + Math.sin(elapsed * 3 + food.phase) * 4;
    if (canCollect) {
      const foodRect = { x: food.x - 14, y: food.currentY - 14, w: 28, h: 28 };
      if (rectsOverlap(birdRect, foodRect)) {
        collectFood(food);
        return false;
      }
    }
    if (food.x <= -30) {
      if (canCollect) resetStreak(true); // bỏ lỡ đồ ăn -> mất streak
      return false;
    }
    return true;
  });

  popups = popups.filter((popup) => {
    popup.life += dt;
    popup.y -= 42 * dt;
    return popup.life < popup.maxLife;
  });

  sparkles = sparkles.filter((sparkle) => {
    sparkle.life += dt;
    sparkle.vy -= 120 * dt;
    sparkle.x += (sparkle.vx - speed * 0.3) * dt;
    sparkle.y += sparkle.vy * dt;
    return sparkle.life < sparkle.maxLife;
  });
}

function initClouds() {
  clouds = [];
  for (let i = 0; i < 7; i++) {
    clouds.push({
      x: Math.random() * CONFIG.width,
      y: 24 + Math.random() * 170,
      scale: 0.6 + Math.random() * 0.75,
      speed: 9 + Math.random() * 14,
    });
  }
}

function updateBackground(dt) {
  const bgSpeed =
    gameState === GameState.PLAYING ? currentPipeSpeed() : gameState === GameState.START ? 50 : 0;
  groundOffset += bgSpeed * dt;

  for (const cloud of clouds) {
    cloud.x -= cloud.speed * dt;
    if (cloud.x < -80) {
      cloud.x = CONFIG.width + 70;
      cloud.y = 24 + Math.random() * 170;
      cloud.scale = 0.6 + Math.random() * 0.75;
    }
  }
}

function update(dt) {
  elapsed += dt;
  updateBackground(dt);
  if (!bird) return;

  if (gameState === GameState.START) {
    updateBirdStart(dt);
  } else if (gameState === GameState.PLAYING) {
    updateBirdPlaying(dt);
    updatePipes(dt, currentPipeSpeed());
    checkCollisions();
    updatePoops(dt);
    updateSpeech(dt);
    updateFoods(dt, currentPipeSpeed(), true);
    updateStreak(dt);
  } else if (gameState === GameState.GAMEOVER) {
    updateBirdGameOver(dt);
    updatePoops(dt);
    updateSpeech(dt);
    updateFoods(dt, 0, false);
    updateStreak(dt);
  }
}

// ---------- RENDERER: vẽ chim vẹt ----------
function getWingAngle(mode, wingPhase) {
  if (mode === 'hit') return 0.75;
  if (mode === 'flap') return -0.45 + Math.sin(wingPhase) * 0.8;
  if (mode === 'dive') return 0.55 + Math.sin(wingPhase * 0.5) * 0.08;
  return Math.sin(wingPhase) * 0.38 - 0.12; // glide
}

function drawLevelSunglasses(c, lw) {
  c.beginPath();
  c.moveTo(11, -14);
  c.lineTo(2, -17);
  c.lineWidth = 3 * lw;
  c.strokeStyle = OUTLINE;
  c.stroke();
  c.beginPath();
  c.ellipse(18, -12, 7, 6, 0, 0, Math.PI * 2);
  c.fillStyle = '#2B2118';
  c.fill();
  c.lineWidth = 2.2 * lw;
  c.stroke();
  c.beginPath();
  c.ellipse(15.5, -14.5, 2.2, 1.4, -0.5, 0, Math.PI * 2);
  c.fillStyle = 'rgba(255, 255, 255, 0.75)';
  c.fill();
}

function drawLevelCrown(c, lw) {
  c.beginPath();
  c.moveTo(2, -23);
  c.lineTo(4, -34);
  c.lineTo(9, -27);
  c.lineTo(13, -37);
  c.lineTo(17, -27);
  c.lineTo(22, -34);
  c.lineTo(24, -23);
  c.closePath();
  c.fillStyle = '#FFD93D';
  c.fill();
  c.lineWidth = 2.5 * lw;
  c.stroke();
  const gems = [
    [7, -28, '#E63946'],
    [13, -29, '#3A86FF'],
    [19, -28, '#2FBF71'],
  ];
  for (const [gx, gy, color] of gems) {
    c.beginPath();
    c.arc(gx, gy, 2, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
}

// Đen: Poodle đen có cánh — vẽ chó trong cùng hệ tọa độ 48x38 như vẹt
function drawPoodleLocal(c, lw, skin, wingAngle, mode) {
  c.strokeStyle = OUTLINE;
  c.lineJoin = 'round';
  c.lineCap = 'round';

  // Đuôi bông xù vẫy tít sau lưng
  c.save();
  c.translate(-20, -4);
  c.rotate(Math.sin(elapsed * 12) * 0.18);
  c.fillStyle = skin.body;
  c.lineWidth = 2.6 * lw;
  [[-4, -4, 6], [-1, -9, 5], [3, -5, 4.5]].forEach(([x, y, r]) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });
  c.restore();

  // Chân nhỏ thõng xuống + bàn chân
  c.strokeStyle = skin.body;
  c.lineWidth = 5 * lw;
  c.beginPath();
  c.moveTo(-11, 12);
  c.lineTo(-13, 19);
  c.moveTo(11, 12);
  c.lineTo(13, 19);
  c.stroke();
  c.strokeStyle = OUTLINE;
  c.fillStyle = skin.body;
  c.lineWidth = 2.2 * lw;
  [[-13, 20], [13, 20]].forEach(([x, y]) => {
    c.beginPath();
    c.ellipse(x, y, 4.5, 3, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });

  // Thân đen + bụng xám nhạt + búi lông trên lưng
  c.beginPath();
  c.ellipse(0, 0, 23, 17, 0, 0, Math.PI * 2);
  c.fillStyle = skin.body;
  c.fill();
  c.lineWidth = 3 * lw;
  c.stroke();
  c.beginPath();
  c.ellipse(4, 7, 12, 9, 0, 0, Math.PI * 2);
  c.fillStyle = skin.belly;
  c.fill();
  c.lineWidth = 1.8 * lw;
  c.stroke();
  c.fillStyle = skin.body;
  [[-13, -9, 7], [-2, -13, 8], [9, -11, 7]].forEach(([x, y, r]) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  });

  // Cánh xám vỗ trên lưng (điểm nhấn "biết bay")
  c.save();
  c.translate(-3, -3);
  c.rotate(wingAngle);
  c.beginPath();
  c.ellipse(-11, 3, 17, 9.5, -0.18, 0, Math.PI * 2);
  c.fillStyle = skin.wing;
  c.fill();
  c.lineWidth = 2.8 * lw;
  c.stroke();
  c.beginPath();
  c.ellipse(-13, 4.5, 10, 5, -0.18, 0, Math.PI * 2);
  c.fillStyle = skin.wingSecondary;
  c.globalAlpha = 0.85;
  c.fill();
  c.globalAlpha = 1;
  c.strokeStyle = 'rgba(20, 16, 15, 0.5)';
  c.lineWidth = 1.6 * lw;
  c.beginPath();
  c.moveTo(-22, 1);
  c.quadraticCurveTo(-14, 6, -8, 4);
  c.stroke();
  c.strokeStyle = OUTLINE;
  c.restore();

  // Đầu: búi lông đỉnh đầu kiểu Poodle
  c.fillStyle = skin.face;
  c.lineWidth = 2.6 * lw;
  [[7, -20, 6], [14, -24, 7], [21, -20, 5.5]].forEach(([x, y, r]) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });
  c.beginPath();
  c.arc(14, -11, 13.5, 0, Math.PI * 2);
  c.fillStyle = skin.face;
  c.fill();
  c.lineWidth = 3 * lw;
  c.stroke();

  // Vòng cổ đỏ + chuông vàng (vẽ trước tai để tai che một phần tự nhiên)
  c.beginPath();
  c.arc(14, -11, 13.5, Math.PI * 0.62, Math.PI * 0.98);
  c.strokeStyle = skin.collar;
  c.lineWidth = 5 * lw;
  c.stroke();
  c.beginPath();
  c.arc(10, 5, 3.5, 0, Math.PI * 2);
  c.fillStyle = '#FFD93D';
  c.fill();
  c.strokeStyle = OUTLINE;
  c.lineWidth = 2 * lw;
  c.stroke();

  // Tai dài rũ xuống một bên đầu
  c.save();
  c.translate(4, -14);
  c.rotate(0.35 + Math.sin(elapsed * 3) * 0.04);
  c.beginPath();
  c.ellipse(0, 7, 6, 11, 0, 0, Math.PI * 2);
  c.fillStyle = skin.ear;
  c.fill();
  c.lineWidth = 2.6 * lw;
  c.stroke();
  c.restore();

  // Mõm xám + lưỡi hồng thè ra + mũi đen
  c.beginPath();
  c.ellipse(24, -6, 9, 6.5, 0, 0, Math.PI * 2);
  c.fillStyle = skin.muzzle;
  c.fill();
  c.lineWidth = 2.4 * lw;
  c.stroke();
  c.beginPath();
  c.ellipse(28, -1, 3, 4.5, 0.2, 0, Math.PI * 2);
  c.fillStyle = skin.tongue;
  c.fill();
  c.lineWidth = 2 * lw;
  c.stroke();
  c.beginPath();
  c.ellipse(31, -9, 4, 3, 0, 0, Math.PI * 2);
  c.fillStyle = skin.nose;
  c.fill();
  c.lineWidth = 2 * lw;
  c.stroke();
  c.beginPath();
  c.moveTo(27, -4);
  c.quadraticCurveTo(25, -2, 23, -3);
  c.stroke();

  // Mắt: trắng + con ngươi, hoặc X khi choáng
  if (mode === 'hit') {
    c.strokeStyle = OUTLINE;
    c.lineWidth = 3 * lw;
    c.beginPath();
    c.moveTo(14, -17);
    c.lineTo(22, -9);
    c.moveTo(22, -17);
    c.lineTo(14, -9);
    c.stroke();
  } else {
    c.beginPath();
    c.ellipse(17, -13, 5.5, 6, 0, 0, Math.PI * 2);
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.lineWidth = 2 * lw;
    c.stroke();
    c.beginPath();
    c.arc(19, -12, 3, 0, Math.PI * 2);
    c.fillStyle = '#171212';
    c.fill();
    c.beginPath();
    c.arc(20, -13.5, 1.1, 0, Math.PI * 2);
    c.fillStyle = '#FFFFFF';
    c.fill();
  }
}

function drawParrotShape(c, characterId, opts) {
  const skin = SKINS[characterId] || SKINS.lovebird;
  const {
    x = 0, y = 0, width = 48, height = 38,
    rotation = 0, wingAngle = 0, mode = 'glide', useSprite = true, level = 1,
  } = opts;

  c.save();
  c.translate(x, y);
  c.rotate(rotation);

  // Sprite ngoài (nếu có tải được) — chuyển động vỗ cánh thể hiện bằng độ nén
  if (useSprite && sprites[characterId]) {
    const squash = mode === 'flap' ? 1 + Math.sin(bird ? bird.wingPhase : 0) * 0.05 : 1;
    c.save();
    c.scale(1, squash);
    c.drawImage(sprites[characterId], -width * 0.62, -height * 0.62, width * 1.24, height * 1.24);
    c.restore();
    c.restore();
    return;
  }

  // Vẽ bằng Canvas 2D theo hệ tọa độ gốc 48x38, đầu hướng sang phải
  const lw = 48 / width; // giữ độ dày viền ổn định ở mọi cỡ vẽ
  c.scale(width / 48, height / 38);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.strokeStyle = OUTLINE;

  // Biến hình Level 2/3: hào quang sau lưng chim
  if (level >= 2) {
    c.save();
    if (level >= 3) {
      c.rotate(elapsed * 2.2);
      const rayColors = [
        'rgba(255,140,40,0.45)',
        'rgba(255,215,0,0.45)',
        'rgba(255,80,120,0.4)',
        'rgba(80,180,255,0.4)',
      ];
      for (let i = 0; i < 8; i++) {
        c.rotate(Math.PI / 4);
        c.beginPath();
        c.moveTo(-6, -26);
        c.lineTo(6, -26);
        c.lineTo(0, -41);
        c.closePath();
        c.fillStyle = rayColors[i % rayColors.length];
        c.fill();
      }
    } else {
      const pulse = 1 + Math.sin(elapsed * 10) * 0.08;
      c.beginPath();
      c.ellipse(-4, 2, 34 * pulse, 22 * pulse, 0, 0, Math.PI * 2);
      c.fillStyle = 'rgba(255,140,40,0.45)';
      c.fill();
    }
    c.restore();
  }

  // Đen (Poodle có cánh): vẽ chó thay vẹt — vẫn hưởng hào quang/áo choàng ở trên
  if (characterId === 'poodle') {
    drawPoodleLocal(c, lw, skin, wingAngle, mode);
    if (level >= 2) drawLevelSunglasses(c, lw);
    if (level >= 3) drawLevelCrown(c, lw);
    c.restore();
    return;
  }

  // Đuôi sau thân
  [0.22, 0.45, 0.68].forEach((angle) => {
    c.save();
    c.translate(-19, 5);
    c.rotate(angle);
    c.beginPath();
    c.ellipse(-9, 0, 11, 3.8, 0, 0, Math.PI * 2);
    c.fillStyle = skin.tail;
    c.fill();
    c.lineWidth = 2.4 * lw;
    c.stroke();
    c.restore();
  });

  // Biến hình Level 2/3: áo choàng bay sau thân (vẽ trên đuôi, dưới thân)
  if (level >= 2) {
    const wave = Math.sin(elapsed * 10) * 3 * (level >= 3 ? 1.5 : 1);
    c.beginPath();
    c.moveTo(6, -12);
    c.quadraticCurveTo(-24, -8 + wave, -52, 2 + wave * 1.4);
    c.quadraticCurveTo(-30, 13 + wave, -6, 15);
    c.quadraticCurveTo(4, 7, 6, -12);
    c.closePath();
    c.fillStyle = level >= 3 ? '#7B2CBF' : '#E63946';
    c.fill();
    c.lineWidth = 3 * lw;
    c.stroke();
    if (level >= 3) {
      c.beginPath();
      c.moveTo(-50, 3 + wave * 1.4);
      c.quadraticCurveTo(-30, 13 + wave, -8, 14);
      c.strokeStyle = '#FFD93D';
      c.lineWidth = 2.5 * lw;
      c.stroke();
      c.strokeStyle = OUTLINE;
    }
  }

  // Chân nhỏ dưới thân
  c.strokeStyle = skin.foot;
  c.lineWidth = 2.6 * lw;
  c.beginPath();
  c.moveTo(1, 15);
  c.lineTo(1, 19);
  c.moveTo(8, 15);
  c.lineTo(8, 19);
  c.stroke();
  c.strokeStyle = OUTLINE;

  // Thân
  c.beginPath();
  c.ellipse(0, 0, 23, 17.5, 0, 0, Math.PI * 2);
  c.fillStyle = skin.body;
  c.fill();
  c.lineWidth = 3 * lw;
  c.stroke();

  // Bụng
  c.beginPath();
  c.ellipse(5, 6, 12.5, 10, 0, 0, Math.PI * 2);
  c.fillStyle = skin.belly;
  c.fill();
  c.lineWidth = 1.8 * lw;
  c.stroke();

  // Vảy cá cho Cục ki
  if (skin.scallop) {
    c.save();
    c.beginPath();
    c.ellipse(5, 6, 12.5, 10, 0, 0, Math.PI * 2);
    c.clip();
    c.strokeStyle = 'rgba(95, 120, 112, 0.6)';
    c.lineWidth = 1.7 * lw;
    [[0, 2], [7, 3], [3, 8], [10, 8], [0, 9]].forEach(([cx, cy]) => {
      c.beginPath();
      c.arc(cx, cy, 5, Math.PI * 0.15, Math.PI * 0.85);
      c.stroke();
    });
    c.restore();
    c.strokeStyle = OUTLINE;
  }

  // Cánh (xoay quanh khớp vai)
  c.save();
  c.translate(-3, -3);
  c.rotate(wingAngle);
  c.beginPath();
  c.ellipse(-11, 3, 17, 9.5, -0.18, 0, Math.PI * 2);
  c.fillStyle = skin.wing;
  c.fill();
  c.lineWidth = 2.8 * lw;
  c.stroke();
  c.beginPath();
  c.ellipse(-13, 4.5, 10, 5, -0.18, 0, Math.PI * 2);
  c.fillStyle = skin.wingSecondary;
  c.globalAlpha = 0.85;
  c.fill();
  c.globalAlpha = 1;
  // Nếp lông cánh
  c.strokeStyle = 'rgba(91, 58, 41, 0.45)';
  c.lineWidth = 1.6 * lw;
  c.beginPath();
  c.moveTo(-22, 1);
  c.quadraticCurveTo(-14, 6, -8, 4);
  c.stroke();
  c.strokeStyle = OUTLINE;
  c.restore();

  // Mào trên đầu
  c.save();
  c.fillStyle = skin.crest;
  c.lineWidth = 2.4 * lw;
  c.beginPath();
  c.ellipse(8, -26, 3.8, 8, -0.55, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.beginPath();
  c.ellipse(15, -27, 3.4, 7.5, 0.15, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();

  // Đầu
  c.beginPath();
  c.arc(13, -11, 14.5, 0, Math.PI * 2);
  c.fillStyle = skin.face;
  c.fill();
  c.lineWidth = 3 * lw;
  c.stroke();

  // Trán sáng cho Cục ki
  if (skin.scallop) {
    c.beginPath();
    c.ellipse(15, -19, 8, 5.5, 0.25, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255, 255, 255, 0.55)';
    c.fill();
  }

  // Má hồng
  c.beginPath();
  c.ellipse(10, -4, 5, 3.2, 0, 0, Math.PI * 2);
  c.fillStyle = skin.cheek;
  c.globalAlpha = 0.55;
  c.fill();
  c.globalAlpha = 1;

  // Mắt
  if (mode === 'hit') {
    // Mắt X choáng sau khi va chạm
    c.strokeStyle = OUTLINE;
    c.lineWidth = 3 * lw;
    c.beginPath();
    c.moveTo(14, -16);
    c.lineTo(22, -8);
    c.moveTo(22, -16);
    c.lineTo(14, -8);
    c.stroke();
  } else {
    c.beginPath();
    c.ellipse(18, -12, 6, 6.5, 0, 0, Math.PI * 2);
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.lineWidth = 2 * lw;
    c.stroke();
    c.beginPath();
    c.arc(20, -11.5, 3.2, 0, Math.PI * 2);
    c.fillStyle = '#2B2118';
    c.fill();
    c.beginPath();
    c.arc(21.2, -13, 1.2, 0, Math.PI * 2);
    c.fillStyle = '#FFFFFF';
    c.fill();
  }

  // Mỏ trên
  c.beginPath();
  c.moveTo(23, -15);
  c.quadraticCurveTo(35, -13.5, 36.5, -8.5);
  c.quadraticCurveTo(35, -5, 28, -4.5);
  c.quadraticCurveTo(24, -5, 23, -9);
  c.closePath();
  c.fillStyle = skin.beak;
  c.fill();
  c.lineWidth = 2.6 * lw;
  c.stroke();

  // Mỏ dưới
  c.beginPath();
  c.moveTo(24.5, -4.5);
  c.quadraticCurveTo(31, -4, 31.5, -2);
  c.quadraticCurveTo(27, -0.5, 24.5, -2.5);
  c.closePath();
  c.fillStyle = skin.beakShadow;
  c.fill();
  c.lineWidth = 2.2 * lw;
  c.stroke();

  // Biến hình Level 2+: kính râm ngầu
  if (level >= 2) drawLevelSunglasses(c, lw);

  // Biến hình Level 3: vương miện vàng trên đầu
  if (level >= 3) drawLevelCrown(c, lw);

  c.restore();
}

function drawBird() {
  if (!bird) return;
  let mode = 'glide';
  if (gameState === GameState.GAMEOVER) mode = 'hit';
  else if (flapTimer > 0) mode = 'flap';
  else if (bird.velocity > 480) mode = 'dive';

  const level = getStreakLevel(streakCount);
  const levelScale = [1, 1, 1.15, 1.3][level];
  drawParrotShape(ctx, currentCharacter, {
    x: bird.x,
    y: bird.y,
    width: CONFIG.birdWidth * levelScale,
    height: CONFIG.birdHeight * levelScale,
    rotation: bird.rotation,
    wingAngle: getWingAngle(mode, bird.wingPhase),
    mode,
    level,
  });
}

function drawPreviews() {
  document.querySelectorAll('[data-preview]').forEach((previewCanvas) => {
    const pctx = previewCanvas.getContext('2d');
    if (!pctx) return;
    pctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    drawParrotShape(pctx, previewCanvas.dataset.preview, {
      x: previewCanvas.width / 2,
      y: previewCanvas.height / 2 + 4,
      width: 86,
      height: 68,
      rotation: -0.07,
      wingAngle: -0.45,
      mode: 'glide',
      useSprite: false,
    });
  });
}

// ---------- RENDERER: nền & ống ----------
let skyGradient = null;
function createSkyGradient() {
  skyGradient = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
  skyGradient.addColorStop(0, '#8ED8FF');
  skyGradient.addColorStop(0.55, '#BDEFFF');
  skyGradient.addColorStop(1, '#E8FBFF');
}

function drawSky() {
  ctx.fillStyle = skyGradient || '#87CEEB';
  ctx.fillRect(0, 0, CONFIG.width, GROUND_TOP + 2);
}

function drawSun() {
  const x = 342;
  const y = 86;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(elapsed * 0.12);
  ctx.strokeStyle = 'rgba(255, 217, 61, 0.75)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.lineTo(0, -45);
    ctx.stroke();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(x, y, 34, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 243, 176, 0.45)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fillStyle = '#FFF3B0';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
}

function drawClouds() {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  for (const cloud of clouds) {
    ctx.save();
    ctx.translate(cloud.x, cloud.y);
    ctx.scale(cloud.scale, cloud.scale);
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.arc(20, 3, 15, 0, Math.PI * 2);
    ctx.arc(-20, 4, 14, 0, Math.PI * 2);
    ctx.arc(4, -8, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawHills() {
  const offset = (groundOffset * 0.35) % 200;
  ctx.fillStyle = '#A9DFF0'; // lớp xa mờ xanh nhạt tạo chiều sâu
  ctx.globalAlpha = 0.5;
  for (let x = -200 - offset; x < CONFIG.width + 200; x += 200) {
    ctx.beginPath();
    ctx.ellipse(x + 40, GROUND_TOP + 24, 130, 52, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#B5E7A8';
  const offset2 = (groundOffset * 0.55) % 170;
  for (let x = -170 - offset2; x < CONFIG.width + 170; x += 170) {
    ctx.beginPath();
    ctx.ellipse(x, GROUND_TOP + 18, 105, 42, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
}

function roundedRect(x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawPipeBody(x, y, w, h, gradient) {
  if (h <= 0) return;
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, w, h);

  // Vệt sáng
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(x + 11, y, 12, h);

  // Đốt tre
  ctx.strokeStyle = 'rgba(27, 77, 36, 0.5)';
  ctx.lineWidth = 3;
  for (let by = y + 30; by < y + h - 4; by += 46) {
    ctx.beginPath();
    ctx.moveTo(x + 2, by);
    ctx.lineTo(x + w - 2, by);
    ctx.stroke();
  }

  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y - 2, w, h + 4);
}

function drawPipeLip(x, y, w, h, gradient) {
  roundedRect(x, y, w, h, 7);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(x + 12, y + 2, 12, h - 4);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawPipe(pipe) {
  const w = CONFIG.pipeWidth;
  const gradient = ctx.createLinearGradient(pipe.x, 0, pipe.x + w, 0);
  gradient.addColorStop(0, '#5FBF4D');
  gradient.addColorStop(0.35, '#8ED081');
  gradient.addColorStop(0.7, '#4CAF50');
  gradient.addColorStop(1, '#2E7D32');

  const bottomY = pipe.topH + CONFIG.pipeGap;
  const lipH = 26;
  const lipOverhang = 5;

  // Ống trên (miệng ống ở phía khe hở)
  drawPipeBody(pipe.x, -4, w, pipe.topH - lipH + 4, gradient);
  drawPipeLip(pipe.x - lipOverhang, pipe.topH - lipH, w + lipOverhang * 2, lipH, gradient);

  // Ống dưới
  drawPipeBody(pipe.x, bottomY + lipH, w, GROUND_TOP - (bottomY + lipH) + 4, gradient);
  drawPipeLip(pipe.x - lipOverhang, bottomY, w + lipOverhang * 2, lipH, gradient);
}

function drawPipes() {
  for (const pipe of pipes) drawPipe(pipe);
}

function drawGround() {
  const y = GROUND_TOP;

  // Đất
  ctx.fillStyle = '#EBCB8B';
  ctx.fillRect(0, y + 20, CONFIG.width, CONFIG.groundHeight - 20);

  // Hoa văn cuộn vô hạn
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y + 20, CONFIG.width, CONFIG.groundHeight - 20);
  ctx.clip();
  ctx.fillStyle = 'rgba(184, 140, 80, 0.45)';
  const stripeSpacing = 48;
  const stripeOffset = -(groundOffset % stripeSpacing);
  for (let x = stripeOffset - stripeSpacing; x < CONFIG.width + stripeSpacing; x += stripeSpacing) {
    ctx.beginPath();
    ctx.moveTo(x, y + CONFIG.groundHeight);
    ctx.lineTo(x + 18, y + 20);
    ctx.lineTo(x + 32, y + 20);
    ctx.lineTo(x + 14, y + CONFIG.groundHeight);
    ctx.closePath();
    ctx.fill();
  }
  // Sỏi
  ctx.fillStyle = 'rgba(160, 120, 70, 0.55)';
  const pebbleOffset = -(groundOffset % 56);
  for (let x = pebbleOffset; x < CONFIG.width + 56; x += 56) {
    ctx.beginPath();
    ctx.ellipse(x + 20, y + 52, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Cỏ
  ctx.fillStyle = '#74C94F';
  ctx.fillRect(0, y, CONFIG.width, 22);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(0, y, CONFIG.width, 6);

  // Cọng cỏ cuộn theo mặt đất
  ctx.strokeStyle = '#4E9A32';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  const grassOffset = -(groundOffset % 34);
  for (let x = grassOffset; x < CONFIG.width + 34; x += 34) {
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 4);
    ctx.lineTo(x + 5, y - 3);
    ctx.moveTo(x + 14, y + 4);
    ctx.lineTo(x + 17, y - 3);
    ctx.stroke();
  }

  // Viền trên
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(0, y, CONFIG.width, 4);
}

// ---------- RENDERER: cục thả từ chim ----------
function drawPoopShape(poop) {
  ctx.save();
  ctx.translate(poop.x, poop.y);
  ctx.rotate(poop.rotation);
  ctx.scale(poop.scale, poop.scale);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;

  const blobs = [
    [0, 6, 10, 7],
    [0, -1, 7.5, 6],
    [0, -7, 4.6, 4.6],
    [-1.5, -11, 2.6, 2.6],
  ];
  ctx.fillStyle = '#9C6B30';
  for (const [bx, by, rx, ry] of blobs) {
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [bx, by, rx, ry] of blobs) {
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Bóng tối dưới đáy + vệt sáng
  ctx.beginPath();
  ctx.ellipse(0, 8, 8, 3.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(80, 50, 18, 0.35)';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-4, 0, 2.4, 5, 0.3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fill();

  // Mặt ngộ nghĩnh
  ctx.fillStyle = '#3A2410';
  ctx.beginPath();
  ctx.arc(-3, -1, 1.4, 0, Math.PI * 2);
  ctx.arc(3, -1, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3A2410';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0.5, 3, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();

  ctx.restore();
}

function drawPoops() {
  for (const poop of poops) drawPoopShape(poop);

  for (const particle of splashParticles) {
    const alpha = Math.max(0, 1 - particle.life / particle.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
    ctx.fillStyle = '#9C6B30';
    ctx.fill();
    ctx.restore();
  }
}

function drawSplats() {
  for (const splat of splats) {
    const alpha = Math.max(0, 0.85 * (1 - splat.life / splat.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#8D5A2B';
    ctx.beginPath();
    ctx.ellipse(splat.x, GROUND_TOP + 3, 15, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A9713D';
    ctx.beginPath();
    ctx.ellipse(splat.x - 3, GROUND_TOP + 2, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8D5A2B';
    for (const droplet of splat.droplets) {
      ctx.beginPath();
      ctx.arc(splat.x + droplet.dx, GROUND_TOP + 3 + droplet.dy, droplet.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawBirdShadow() {
  if (!bird) return;
  const dist = Math.max(0, GROUND_TOP - bird.y);
  const alpha = Math.max(0.05, 0.22 * (1 - dist / 520));
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(bird.x, GROUND_TOP + 14, 24, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(91, 58, 41,' + alpha.toFixed(3) + ')';
  ctx.fill();
  ctx.restore();
}

function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

// ---------- RENDERER: đồ ăn ----------
function drawSausageShape() {
  ctx.save();
  ctx.rotate(-0.35);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Đầu thắt hai đầu xúc xích
  ctx.fillStyle = '#A63D33';
  [-17, 17].forEach((x) => {
    ctx.beginPath();
    ctx.ellipse(x, 0, 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Thân xúc xích
  roundedRect(-16, -7.5, 32, 15, 7.5);
  ctx.fillStyle = '#D96C5F';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Vân nướng chéo
  ctx.strokeStyle = 'rgba(90, 30, 20, 0.55)';
  ctx.lineWidth = 2.5;
  [-6, 2, 10].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, -6);
    ctx.lineTo(x + 4, 6);
    ctx.stroke();
  });

  // Vệt sáng
  ctx.beginPath();
  ctx.ellipse(-6, -3, 8, 2.5, -0.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fill();
  ctx.restore();
}

function drawBoneShape() {
  ctx.save();
  ctx.rotate(-0.3);
  ctx.fillStyle = '#F5EFE0';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';

  roundedRect(-13, -4.5, 26, 9, 4.5);
  ctx.fill();
  ctx.stroke();

  [[-14, -5], [-14, 5], [14, -5], [14, 5]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  ctx.restore();
}

function drawSeedShape() {
  function seedPath() {
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.quadraticCurveTo(9, -5, 7, 5);
    ctx.quadraticCurveTo(5, 12, 0, 13);
    ctx.quadraticCurveTo(-5, 12, -7, 5);
    ctx.quadraticCurveTo(-9, -5, 0, -13);
    ctx.closePath();
  }
  seedPath();
  ctx.fillStyle = '#5A3A22';
  ctx.fill();

  ctx.save();
  seedPath();
  ctx.clip();
  ctx.strokeStyle = '#F5E6C8';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  [-4.5, 0, 4.5].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, -13);
    ctx.quadraticCurveTo(x * 1.4, 0, x, 13);
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.ellipse(-3, -2, 2, 5, 0.3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fill();
  ctx.restore();

  seedPath();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function drawPowderShape() {
  // Đám bụi bột mờ quanh đống bột
  ctx.fillStyle = 'rgba(255, 248, 225, 0.85)';
  [[-11, 1, 4], [11, -1, 4], [0, -10, 4]].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Đống bột ba tầng
  const layers = [
    [0, 7, 13, 6.5],
    [0, 2, 9.5, 5.5],
    [0, -3, 5.5, 4.5],
  ];
  ctx.fillStyle = '#EFE3C8';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  for (const [x, y, rx, ry] of layers) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Hạt lấm chấm + vệt sáng
  ctx.fillStyle = '#B08954';
  [[-5, 4], [3, 6], [0, -1], [5, 1]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 1.3, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.beginPath();
  ctx.ellipse(-3, -5, 2.4, 1.6, 0.4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.fill();
}

function drawFoods() {
  for (const food of foods) {
    const def = getFoodDef(food.type);

    // Quầng sáng thu hút
    ctx.save();
    ctx.globalAlpha = 0.2 + 0.08 * Math.sin(elapsed * 4 + food.phase);
    ctx.beginPath();
    ctx.arc(food.x, food.currentY, 21, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD93D';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(food.x, food.currentY);
    ctx.rotate(Math.sin(elapsed * 2 + food.phase) * 0.15);
    if (currentCharacter === 'poodle') {
      // Đen ăn xúc xích / xương thay hạt hướng dương / bột
      if (food.type === 'seed') drawSausageShape();
      else drawBoneShape();
    } else if (food.type === 'seed') {
      drawSeedShape();
    } else {
      ctx.scale(1.3, 1.3);
      drawPowderShape();
    }

    // Huy hiệu điểm thưởng
    ctx.beginPath();
    ctx.arc(13, -13, 10, 0, Math.PI * 2);
    ctx.fillStyle = def.badge;
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 10px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+' + def.points, 13, -12);
    ctx.restore();
  }
}

function drawSparkles() {
  for (const sparkle of sparkles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - sparkle.life / sparkle.maxLife);
    ctx.beginPath();
    ctx.arc(sparkle.x, sparkle.y, sparkle.r, 0, Math.PI * 2);
    ctx.fillStyle = sparkle.color;
    ctx.fill();
    ctx.restore();
  }
}

function drawPopups() {
  for (const popup of popups) {
    const alpha = Math.max(0, 1 - popup.life / popup.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '800 20px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = OUTLINE;
    ctx.lineJoin = 'round';
    ctx.strokeText(popup.text, popup.x, popup.y);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
    ctx.restore();
  }
}

// ---------- RENDERER: HUD streak + banner biến hình ----------
function drawStreakHud() {
  if (streakCount < 1 || gameState === GameState.START) return;
  const level = getStreakLevel(streakCount);
  const color = level >= 3 ? '#FFB703' : level === 2 ? '#FF8C42' : '#7BC950';
  const label = 'STREAK x' + streakCount + '  •  LEVEL ' + level;

  ctx.save();
  ctx.translate(CONFIG.width / 2, 92);
  const pulse = 1 + Math.sin(elapsed * 8) * 0.05;
  ctx.scale(pulse, pulse);

  ctx.font = '800 16px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.strokeText(label, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(label, 0, 0);

  // Thanh thời gian giữ streak
  const barW = 110;
  const barH = 6;
  const ratio = Math.max(0, Math.min(1, streakTimer / CONFIG.streakWindow));
  roundedRect(-barW / 2, 11, barW, barH, 3);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (ratio > 0) {
    roundedRect(-barW / 2, 11, barW * ratio, barH, 3);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

function drawStreakBanner() {
  if (!streakBanner) return;
  const level = streakBanner.level;
  const color = level >= 3 ? '#FFB703' : '#FF8C42';
  const pop = streakBanner.life < 0.22 ? Math.max(0.01, easeOutBack(streakBanner.life / 0.22)) : 1;
  const remain = streakBanner.maxLife - streakBanner.life;
  const alpha = remain < 0.4 ? Math.max(0, remain / 0.4) : 1;

  ctx.save();
  ctx.translate(CONFIG.width / 2, 168);
  ctx.rotate(Math.sin(streakBanner.life * 6) * 0.03);
  ctx.scale(pop, pop);
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  ctx.font = '900 36px "Segoe UI", Arial, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = OUTLINE;
  ctx.strokeText('LEVEL ' + level + '!', 0, 0);
  ctx.fillStyle = color;
  ctx.fillText('LEVEL ' + level + '!', 0, 0);

  ctx.font = '800 16px "Segoe UI", Arial, sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeText(SKINS[currentCharacter].label + ' biến hình!', 0, 30);
  ctx.fillStyle = '#FFFDF5';
  ctx.fillText(SKINS[currentCharacter].label + ' biến hình!', 0, 30);
  ctx.restore();
}

function drawSpeechBubble() {
  if (!bird || !currentSpeech) return;

  const fontSize = currentSpeech.text.length > 14 ? 13 : 15;
  ctx.font = '800 ' + fontSize + 'px "Segoe UI", Arial, sans-serif';
  const textWidth = ctx.measureText(currentSpeech.text).width;
  const bubbleW = textWidth + 28;
  const bubbleH = 34;

  let centerX = bird.x + 6;
  centerX = Math.max(bubbleW / 2 + 6, Math.min(CONFIG.width - bubbleW / 2 - 6, centerX));

  let centerY = bird.y - 56;
  let below = false;
  if (centerY - bubbleH / 2 < 8) {
    centerY = bird.y + 54;
    below = true;
  }

  const life = currentSpeech.life;
  const pop = life < 0.18 ? Math.max(0.01, easeOutBack(life / 0.18)) : 1;
  const fadeOut = Math.max(0, currentSpeech.maxLife - life);
  const alpha = fadeOut < 0.35 ? fadeOut / 0.35 : 1;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(Math.sin(life * 6) * 0.03);
  ctx.scale(pop, pop);
  ctx.globalAlpha = alpha;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Đuôi bong bóng hướng về đầu chim
  ctx.beginPath();
  if (below) {
    ctx.moveTo(-8, -bubbleH / 2 + 2);
    ctx.lineTo(6, -bubbleH / 2 + 2);
    ctx.lineTo(-2, -bubbleH / 2 - 12);
  } else {
    ctx.moveTo(-8, bubbleH / 2 - 2);
    ctx.lineTo(6, bubbleH / 2 - 2);
    ctx.lineTo(-2, bubbleH / 2 + 12);
  }
  ctx.closePath();
  ctx.fillStyle = '#FFFDF5';
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Thân bong bóng
  roundedRect(-bubbleW / 2, -bubbleH / 2, bubbleW, bubbleH, 12);
  ctx.fillStyle = '#FFFDF5';
  ctx.fill();
  ctx.stroke();

  // Chữ
  ctx.fillStyle = OUTLINE;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(currentSpeech.text, 0, 1);

  ctx.restore();
}

function render() {
  drawSky();
  drawSun();
  drawClouds();
  drawHills();
  drawPipes();
  drawGround();
  drawSplats();
  drawPoops();
  drawFoods();
  drawSparkles();
  drawBirdShadow();
  drawBird();
  drawPopups();
  drawSpeechBubble();
  drawStreakHud();
  drawStreakBanner();
}

// ---------- INPUT ----------
function handlePrimaryAction() {
  if (gameState === GameState.START) {
    startGame();
  } else if (gameState === GameState.PLAYING) {
    flap();
  } else if (gameState === GameState.GAMEOVER) {
    if (performance.now() - gameOverAt > CONFIG.restartCooldown) startGame();
  }
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space' || event.code === 'ArrowUp') {
    event.preventDefault();
    if (event.repeat) return;
    if (document.activeElement && document.activeElement.tagName === 'BUTTON') {
      document.activeElement.blur();
    }
    handlePrimaryAction();
  } else if (event.code === 'Escape') {
    if (gameState !== GameState.START) goHome();
  } else if (event.code === 'Enter') {
    const activeTag = document.activeElement ? document.activeElement.tagName : '';
    if (activeTag !== 'BUTTON') handlePrimaryAction();
  }
});

gameFrame.addEventListener('pointerdown', (event) => {
  if (event.target.closest('button')) return;
  if (gameState === GameState.START) return; // ở START phải bấm Chơi ngay
  event.preventDefault();
  handlePrimaryAction();
});

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

charCards.forEach((card) => {
  card.addEventListener('click', (event) => {
    if (!isCharacterUnlocked(card.dataset.character)) {
      card.classList.remove('shake');
      void card.offsetWidth;
      card.classList.add('shake');
      return;
    }
    selectCharacter(card.dataset.character);
    AudioFX.ensure();
    event.currentTarget.blur();
  });
});

playBtn.addEventListener('click', (event) => {
  AudioFX.ensure();
  startGame();
  event.currentTarget.blur();
});

restartBtn.addEventListener('click', (event) => {
  AudioFX.ensure();
  startGame();
  event.currentTarget.blur();
});

muteBtn.addEventListener('click', (event) => {
  AudioFX.toggleMute();
  event.currentTarget.blur();
});

homeBtn.addEventListener('click', (event) => {
  goHome();
  event.currentTarget.blur();
});

gameOverHomeBtn.addEventListener('click', (event) => {
  goHome();
  event.currentTarget.blur();
});

// ---------- CANVAS SETUP (mịn theo DPR) ----------
function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = CONFIG.width * dpr;
  canvas.height = CONFIG.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  createSkyGradient();
}
window.addEventListener('resize', fitCanvas);

// ---------- MAIN LOOP (requestAnimationFrame + Delta Time) ----------
let lastTimestamp = null;
function loop(timestamp) {
  requestAnimationFrame(loop);
  if (lastTimestamp === null) lastTimestamp = timestamp;
  let dt = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;
  if (dt < 0) dt = 0;
  if (dt > 0.05) dt = 0.05; // kẹp dt khi chuyển tab / giật khung hình
  update(dt);
  render();
}

// ---------- INIT ----------
fitCanvas();
initClouds();
selectCharacter(currentCharacter);
drawPreviews();
AudioFX.updateMuteButton();
showStartScreen();
tryLoadSprites();
requestAnimationFrame(loop);
