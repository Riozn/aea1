const SPECIAL_NAME = "Lore";
const SPECIAL_DATE = "8 de marzo de 2026";
const BACKGROUND_MUSIC_URL = "ti.mp3";
const RESULT_STORAGE_KEY = "loreMemoryResult";
const RANKING_STORAGE_KEY = "loreRanking";
const REWARD_STORAGE_KEY = "loreRewardState";
const MUSIC_PREFERENCE_KEY = "loreMusicEnabled";

const PHOTO_POOL = [
  { id: "f01", name: "Internet 01", src: "https://randomuser.me/api/portraits/women/1.jpg" },
  { id: "f02", name: "Internet 02", src: "https://randomuser.me/api/portraits/women/2.jpg" },
  { id: "f03", name: "Internet 03", src: "https://randomuser.me/api/portraits/women/3.jpg" },
  { id: "f04", name: "Internet 04", src: "https://randomuser.me/api/portraits/women/4.jpg" },
  { id: "f05", name: "Internet 05", src: "https://randomuser.me/api/portraits/women/5.jpg" },
  { id: "f06", name: "Internet 06", src: "https://randomuser.me/api/portraits/women/6.jpg" },
  { id: "f07", name: "Internet 07", src: "https://randomuser.me/api/portraits/women/7.jpg" },
  { id: "f08", name: "Internet 08", src: "https://randomuser.me/api/portraits/women/8.jpg" },
  { id: "f09", name: "Internet 09", src: "https://randomuser.me/api/portraits/women/9.jpg" },
  { id: "f10", name: "Internet 10", src: "https://randomuser.me/api/portraits/women/10.jpg" },
  { id: "f11", name: "Internet 11", src: "https://randomuser.me/api/portraits/women/11.jpg" },
  { id: "f12", name: "Internet 12", src: "https://randomuser.me/api/portraits/women/12.jpg" },
];

const DIFFICULTY_MAP = {
  easy: { pairCount: 6, label: "Suave" },
  hard: { pairCount: 10, label: "Desafio" },
};

let globalMusicAudio = null;
let globalMusicAutoplayTimer = null;
let disposeHeartScene = null;

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function flowerHue() {
  return Math.random() < 0.5 ? randomBetween(330, 360) : randomBetween(0, 26);
}

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function shuffle(list) {
  const arr = [...list];

  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  return arr;
}

function formatTime(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function safeReadJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);

    if (!raw) {
      return fallback;
    }

    return JSON.parse(raw);
  } catch (_error) {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (_error) {
    // noop
  }
}
function resolvePhotoPoolFromIndex() {
  const routesNode = document.getElementById("game-photo-routes");

  if (!routesNode) {
    return PHOTO_POOL;
  }

  try {
    const parsed = JSON.parse(routesNode.textContent || "[]");

    if (!Array.isArray(parsed)) {
      return PHOTO_POOL;
    }

    const cleanRoutes = parsed
      .filter((entry) => typeof entry === "string")
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);

    if (cleanRoutes.length === 0) {
      return PHOTO_POOL;
    }

    return cleanRoutes.map((src, idx) => {
      const index = String(idx + 1).padStart(2, "0");
      return {
        id: `ix${index}`,
        name: `Internet ${index}`,
        src,
      };
    });
  } catch (_error) {
    return PHOTO_POOL;
  }
}

function initTilt() {
  if (!window.VanillaTilt) {
    return;
  }

  const tiltTargets = document.querySelectorAll("[data-tilt]");

  if (tiltTargets.length > 0) {
    window.VanillaTilt.init(tiltTargets);
  }
}

function initPageIntro() {
  if (!window.gsap) {
    return;
  }

  const targets = document.querySelectorAll("[data-reveal]");

  if (targets.length === 0) {
    return;
  }

  window.gsap.fromTo(
    targets,
    { opacity: 0, y: 28, scale: 0.98 },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.8,
      stagger: 0.12,
      ease: "power2.out",
    },
  );
}

function ensureHeartsLayer() {
  let layer = document.getElementById("heartsLayer");

  if (!layer) {
    layer = document.createElement("div");
    layer.id = "heartsLayer";
    layer.className = "hearts-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
  }

  return layer;
}

function spawnHeart(container, options = {}) {
  const heart = document.createElement("span");
  const icons = options.icons || ["❤", "💗", "💖", "💕", "💘"];

  heart.className = "heart";
  heart.textContent = icons[Math.floor(Math.random() * icons.length)];
  heart.style.left = `${randomBetween(0, 100)}%`;
  heart.style.fontSize = `${randomBetween(options.minSize || 1, options.maxSize || 2.1)}rem`;
  heart.style.animationDuration = `${randomBetween(options.minDuration || 3.5, options.maxDuration || 6)}s`;
  heart.style.opacity = `${randomBetween(0.65, 0.98)}`;

  container.appendChild(heart);

  heart.addEventListener("animationend", () => {
    heart.remove();
  });
}

function initAmbientHearts() {
  const layer = ensureHeartsLayer();
  const isFinal = document.body.classList.contains("page-final");
  const interval = isFinal ? 280 : 520;

  for (let i = 0; i < (isFinal ? 10 : 5); i += 1) {
    window.setTimeout(() => spawnHeart(layer), i * 80);
  }

  window.setInterval(() => {
    spawnHeart(layer, {
      minSize: isFinal ? 1.1 : 0.9,
      maxSize: isFinal ? 2.25 : 1.85,
      minDuration: isFinal ? 3.2 : 4.2,
      maxDuration: isFinal ? 5.4 : 6.2,
    });
  }, interval);
}

function difficultyLabel(mode) {
  const config = DIFFICULTY_MAP[mode] || DIFFICULTY_MAP.easy;
  return config.label;
}

function computeScore(difficulty, pairs, timeSeconds, moves) {
  const base = pairs * 120;
  const difficultyBonus = difficulty === "hard" ? 320 : 0;
  const timePenalty = timeSeconds * 2;
  const movePenalty = Math.max(0, moves - pairs) * 7;
  return Math.max(0, Math.round(base + difficultyBonus - timePenalty - movePenalty));
}

function saveResult(result) {
  safeWriteJson(RESULT_STORAGE_KEY, result);

  const ranking = safeReadJson(RANKING_STORAGE_KEY, []);
  ranking.push(result);

  ranking.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }

    if (a.timeSeconds !== b.timeSeconds) {
      return a.timeSeconds - b.timeSeconds;
    }

    return a.moves - b.moves;
  });

  safeWriteJson(RANKING_STORAGE_KEY, ranking.slice(0, 10));
}

function initHomePage() {
  const memoryGrid = document.getElementById("memoryGrid");
  const status = document.getElementById("statusMessage");
  const nextBtn = document.getElementById("nextBtn");
  const resetBtn = document.getElementById("resetGameBtn");
  const difficultySelect = document.getElementById("difficultySelect");
  const timerValue = document.getElementById("timerValue");
  const movesValue = document.getElementById("movesValue");
  const pairsValue = document.getElementById("pairsValue");
  const watermelonField = document.getElementById("watermelonField");

  if (!memoryGrid || !status || !nextBtn || !resetBtn || !difficultySelect || !timerValue || !movesValue || !pairsValue || !watermelonField) {
    return;
  }

  const activePhotoPool = resolvePhotoPoolFromIndex();

  let firstCard = null;
  let secondCard = null;
  let lockBoard = false;
  let solved = false;
  let pairsFound = 0;
  let targetPairs = 0;
  let moves = 0;
  let elapsedSeconds = 0;
  let hasStarted = false;
  let currentDifficulty = "easy";

  let turnTimer = null;
  let gameTimer = null;
  let redirectTimer = null;

  function setStatus(message, color) {
    status.textContent = message;
    status.style.color = color || "#94435d";
  }

  function updateStats() {
    timerValue.textContent = formatTime(elapsedSeconds);
    movesValue.textContent = String(moves);
    pairsValue.textContent = `${pairsFound}/${targetPairs}`;
  }

  function stopGameTimer() {
    if (gameTimer) {
      window.clearInterval(gameTimer);
      gameTimer = null;
    }
  }

  function startGameTimer() {
    if (hasStarted || gameTimer) {
      return;
    }

    hasStarted = true;
    gameTimer = window.setInterval(() => {
      elapsedSeconds += 1;
      updateStats();
    }, 1000);
  }

  function resetTurn() {
    firstCard = null;
    secondCard = null;
    lockBoard = false;
  }

  function clearTurnTimer() {
    if (turnTimer) {
      window.clearTimeout(turnTimer);
      turnTimer = null;
    }
  }

  function updateCardAccessibility(card, revealed, matched) {
    const cardNumber = Number(card.dataset.index) + 1;

    if (matched) {
      card.setAttribute("aria-label", `Carta ${cardNumber}, pareja encontrada`);
      card.setAttribute("aria-pressed", "true");
      card.setAttribute("aria-disabled", "true");
      return;
    }

    card.removeAttribute("aria-disabled");
    card.setAttribute("aria-pressed", revealed ? "true" : "false");
    card.setAttribute("aria-label", revealed ? `Carta ${cardNumber}, revelada` : `Carta ${cardNumber}, oculta`);
  }

  function setCardReveal(card, revealed) {
    const isMatched = card.classList.contains("matched");
    const inner = card.querySelector(".card-inner");
    const cardPhotoSrc = card.dataset.photoSrc;

    card.classList.toggle("flipped", revealed);

    if (inner) {
      inner.style.transform = revealed ? "scale(0.98)" : "scale(1)";
      inner.style.opacity = revealed ? "0" : "1";
    }

    if (revealed && cardPhotoSrc) {
      card.style.backgroundImage = `url("${cardPhotoSrc}")`;
      card.style.backgroundSize = "cover";
      card.style.backgroundPosition = "center";
      card.style.backgroundRepeat = "no-repeat";
      card.style.borderRadius = "14px";
      card.style.backgroundColor = "#111116";
    } else {
      card.style.backgroundImage = "none";
      card.style.backgroundColor = "transparent";
    }

    updateCardAccessibility(card, revealed, isMatched);
  }

  function buildDeck() {
    const config = DIFFICULTY_MAP[currentDifficulty] || DIFFICULTY_MAP.easy;
    targetPairs = config.pairCount;

    const sourcePool = activePhotoPool.length >= targetPairs ? activePhotoPool : PHOTO_POOL;
    const selected = shuffle(sourcePool).slice(0, targetPairs);
    const deck = shuffle([...selected, ...selected]);

    return deck.map((photo, idx) => ({
      photo,
      index: idx,
      uid: `${photo.id}-${idx}`,
    }));
  }

  function completeGame() {
    solved = true;
    stopGameTimer();

    const score = computeScore(currentDifficulty, targetPairs, elapsedSeconds, moves);

    const result = {
      name: SPECIAL_NAME,
      difficulty: currentDifficulty,
      pairs: targetPairs,
      timeSeconds: elapsedSeconds,
      moves,
      score,
      playedAt: new Date().toISOString(),
    };

    saveResult(result);

    nextBtn.classList.remove("d-none");
    setStatus(`Excelente, ${SPECIAL_NAME}. Puntaje: ${score}. Te llevo a tu carta...`, "#2f8b59");
    spawnWatermelons(watermelonField, 24);

    if (window.gsap) {
      window.gsap.fromTo(nextBtn, { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: "back.out(1.8)" });
    }

    if (redirectTimer) {
      window.clearTimeout(redirectTimer);
    }

    redirectTimer = window.setTimeout(() => {
      window.location.href = "carta.html";
    }, 2300);
  }

  function createCardEntry(item) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "memory-card";
    card.dataset.symbol = item.photo.id;
    card.dataset.index = String(item.index);
    card.dataset.uid = item.uid;
    card.dataset.photoSrc = item.photo.src;

    card.innerHTML = `
      <div class="card-inner">
        <div class="card-face card-front">💗</div>
        <div class="card-face card-back">
          <img class="card-photo" src="${item.photo.src}" alt="${item.photo.name}" loading="lazy" decoding="async" draggable="false" onerror="this.onerror=null;this.src='assets/photos/persona-01.svg'">
          <span class="photo-name">${item.photo.name}</span>
        </div>
      </div>
    `;

    updateCardAccessibility(card, false, false);

    card.addEventListener("click", () => {
      if (solved || lockBoard || card === firstCard || card.classList.contains("matched")) {
        return;
      }

      startGameTimer();
      setCardReveal(card, true);

      if (!firstCard) {
        firstCard = card;
        return;
      }

      secondCard = card;
      lockBoard = true;
      moves += 1;
      updateStats();

      const isMatch = firstCard.dataset.symbol === secondCard.dataset.symbol;
      const firstPick = firstCard;
      const secondPick = secondCard;

      if (isMatch) {
        clearTurnTimer();
        turnTimer = window.setTimeout(() => {
          firstPick.classList.add("matched");
          secondPick.classList.add("matched");
          firstPick.disabled = true;
          secondPick.disabled = true;
          updateCardAccessibility(firstPick, true, true);
          updateCardAccessibility(secondPick, true, true);
          pairsFound += 1;
          updateStats();
          setStatus(`Parejas encontradas: ${pairsFound}/${targetPairs}`);
          turnTimer = null;
          resetTurn();

          if (pairsFound === targetPairs) {
            completeGame();
          }
        }, 240);

        return;
      }

      clearTurnTimer();
      turnTimer = window.setTimeout(() => {
        setCardReveal(firstPick, false);
        setCardReveal(secondPick, false);
        turnTimer = null;
        resetTurn();
      }, 740);
    });

    card.addEventListener("touchstart", () => {
      card.classList.add("touching");
    }, { passive: true });

    card.addEventListener("touchend", () => {
      card.classList.remove("touching");
    }, { passive: true });

    return card;
  }

  function resetGameState() {
    stopGameTimer();
    clearTurnTimer();

    if (redirectTimer) {
      window.clearTimeout(redirectTimer);
      redirectTimer = null;
    }

    hasStarted = false;
    elapsedSeconds = 0;
    moves = 0;
    pairsFound = 0;
    solved = false;
    firstCard = null;
    secondCard = null;
    lockBoard = false;

    nextBtn.classList.add("d-none");
    watermelonField.innerHTML = "";
  }

  function startGame() {
    currentDifficulty = difficultySelect.value in DIFFICULTY_MAP ? difficultySelect.value : "easy";
    resetGameState();

    const deck = buildDeck();
    memoryGrid.innerHTML = "";

    deck.forEach((item) => {
      memoryGrid.appendChild(createCardEntry(item));
    });

    updateStats();
    setStatus(`Modo ${difficultyLabel(currentDifficulty)}: encuentra ${targetPairs} parejas para desbloquear la carta de ${SPECIAL_NAME}.`);
  }

  difficultySelect.addEventListener("change", startGame);
  resetBtn.addEventListener("click", startGame);

  startGame();
}

function initLetterPage() {
  const envelope = document.getElementById("envelope3d");
  const openBtn = document.getElementById("openEnvelopeBtn");
  const toggleBtn = document.getElementById("toggleEnvelopeBtn");

  if (!envelope || !openBtn || !toggleBtn) {
    return;
  }

  let isOpen = false;

  function syncState() {
    envelope.classList.toggle("envelope-open", isOpen);
    openBtn.textContent = isOpen ? "Carta abierta" : "Abrir carta";
    openBtn.disabled = isOpen;
    toggleBtn.textContent = isOpen ? "Cerrar sobre" : "Abrir sobre";
  }

  openBtn.addEventListener("click", () => {
    isOpen = true;
    syncState();
  });

  toggleBtn.addEventListener("click", () => {
    isOpen = !isOpen;
    syncState();
  });

  syncState();

  window.setTimeout(() => {
    isOpen = true;
    syncState();
  }, 480);
}

function spawnWatermelons(container, count) {
  container.innerHTML = "";

  for (let i = 0; i < count; i += 1) {
    const watermelon = document.createElement("span");
    const angle = (Math.PI * 2 * i) / count + randomBetween(-0.2, 0.2);
    const radius = randomBetween(39, 48);

    watermelon.className = "watermelon";
    watermelon.textContent = "🍉";
    watermelon.style.left = `${50 + Math.cos(angle) * radius}%`;
    watermelon.style.top = `${50 + Math.sin(angle) * radius}%`;
    watermelon.style.animationDelay = `${i * 0.08}s`;

    container.appendChild(watermelon);
  }
}

function getMusicHostWindow() {
  try {
    if (window.top && window.top !== window && window.top.location.origin === window.location.origin) {
      return window.top;
    }
  } catch (_error) {
    // ignore cross-origin access issue
  }

  return window;
}

function ensureBackgroundAudio() {
  const hostWindow = getMusicHostWindow();
  const hostDocument = hostWindow.document;

  if (hostWindow.__loreBgMusicAudio && hostWindow.__loreBgMusicAudio.isConnected) {
    globalMusicAudio = hostWindow.__loreBgMusicAudio;
    return globalMusicAudio;
  }

  if (globalMusicAudio && globalMusicAudio.isConnected) {
    return globalMusicAudio;
  }

  const existing = hostDocument.getElementById("bgMusicAudio");

  if (existing instanceof HTMLAudioElement) {
    globalMusicAudio = existing;
    hostWindow.__loreBgMusicAudio = existing;
    return globalMusicAudio;
  }

  const audio = document.createElement("audio");
  audio.id = "bgMusicAudio";
  audio.src = BACKGROUND_MUSIC_URL;
  audio.loop = true;
  audio.preload = "auto";
  audio.autoplay = true;
  audio.playsInline = true;
  audio.setAttribute("webkit-playsinline", "true");
  audio.style.position = "fixed";
  audio.style.width = "1px";
  audio.style.height = "1px";
  audio.style.opacity = "0";
  audio.style.pointerEvents = "none";
  audio.style.left = "-20px";
  audio.style.bottom = "-20px";
  audio.style.zIndex = "-1";
  (hostDocument.body || hostDocument.documentElement).appendChild(audio);

  globalMusicAudio = audio;
  hostWindow.__loreBgMusicAudio = audio;
  return audio;
}

function setMusicPreference(enabled) {
  safeWriteJson(MUSIC_PREFERENCE_KEY, Boolean(enabled));
}

function playBackgroundMusic(withSound = true, persistPreference = true) {
  const audio = ensureBackgroundAudio();

  if (!audio) {
    return;
  }

  if (persistPreference) {
    setMusicPreference(true);
  }

  audio.muted = !withSound;
  audio.volume = 0.72;

  const playPromise = audio.play();

  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch(() => {
      // ignore autoplay rejection; gesture listener will resume.
    });
  }
}

function pauseBackgroundMusic() {
  const audio = ensureBackgroundAudio();
  setMusicPreference(false);

  if (audio) {
    audio.pause();
  }
}

function initMusicController() {
  ensureBackgroundAudio();

  return {
    play: () => playBackgroundMusic(true, true),
    pause: pauseBackgroundMusic,
  };
}

function initBackgroundMusicAutoplay() {
  const shouldEnable = safeReadJson(MUSIC_PREFERENCE_KEY, true) !== false;

  if (!shouldEnable) {
    return;
  }

  const audio = ensureBackgroundAudio();

  if (audio && !audio.paused) {
    return;
  }

  setMusicPreference(true);
  playBackgroundMusic(false, false);

  let attempts = 0;

  if (globalMusicAutoplayTimer) {
    window.clearInterval(globalMusicAutoplayTimer);
    globalMusicAutoplayTimer = null;
  }

  globalMusicAutoplayTimer = window.setInterval(() => {
    attempts += 1;
    playBackgroundMusic(false, false);

    if (attempts >= 10 && globalMusicAutoplayTimer) {
      window.clearInterval(globalMusicAutoplayTimer);
      globalMusicAutoplayTimer = null;
    }
  }, 700);

  const unlockSound = () => {
    playBackgroundMusic(true, true);

    if (globalMusicAutoplayTimer) {
      window.clearInterval(globalMusicAutoplayTimer);
      globalMusicAutoplayTimer = null;
    }
  };

  document.addEventListener("pointerdown", unlockSound, { once: true });
  document.addEventListener("keydown", unlockSound, { once: true });
  document.addEventListener("touchstart", unlockSound, { once: true, passive: true });

  window.setTimeout(() => {
    playBackgroundMusic(true, false);
  }, 1300);
}

function initFinalModal() {
  const button = document.getElementById("openLoveModalBtn");
  const modalElement = document.getElementById("loveModal");

  if (!button || !modalElement || !window.bootstrap) {
    return;
  }

  const modal = new window.bootstrap.Modal(modalElement);

  button.addEventListener("click", () => {
    modal.show();
  });
}

function burstConfetti(layer, count = 72) {
  if (!layer) {
    return;
  }

  const colors = ["#ff5f9d", "#ffb061", "#ffd76f", "#ff8fc7", "#ffd5ec"];

  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.left = `${randomBetween(2, 98)}%`;
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.width = `${randomBetween(8, 12)}px`;
    piece.style.height = `${randomBetween(12, 20)}px`;
    piece.style.animationDuration = `${randomBetween(1.4, 2.8)}s`;
    piece.style.animationDelay = `${randomBetween(0, 0.3)}s`;
    piece.style.transform = `rotate(${randomBetween(0, 360)}deg)`;
    layer.appendChild(piece);

    piece.addEventListener("animationend", () => {
      piece.remove();
    });
  }
}

function typeLine(target, text, speed = 34) {
  return new Promise((resolve) => {
    let idx = 0;

    if (target.textContent.trim().length > 0) {
      target.textContent += "\n";
    }

    function step() {
      if (idx >= text.length) {
        resolve();
        return;
      }

      target.textContent += text.charAt(idx);
      idx += 1;
      window.setTimeout(step, speed);
    }

    step();
  });
}

function initFinalReward(musicStatus) {
  const launchButton = document.getElementById("launchSurpriseBtn");
  const codeInput = document.getElementById("secretCodeInput");
  const redeemButton = document.getElementById("redeemCodeBtn");
  const typedMessage = document.getElementById("typedMessage");
  const rewardArea = document.getElementById("rewardArea");
  const rewardStatus = document.getElementById("rewardStatus");
  const claimButton = document.getElementById("claimRewardBtn");
  const downloadButton = document.getElementById("downloadVoucherBtn");
  const voucher = document.getElementById("rewardVoucher");
  const confettiLayer = document.getElementById("confettiLayer");
  const bonusMessage = document.getElementById("bonusMessage");

  if (
    !launchButton ||
    !codeInput ||
    !redeemButton ||
    !typedMessage ||
    !rewardArea ||
    !rewardStatus ||
    !claimButton ||
    !downloadButton ||
    !voucher ||
    !confettiLayer ||
    !bonusMessage
  ) {
    return;
  }

  const stored = safeReadJson(REWARD_STORAGE_KEY, {});
  const state = {
    unlocked: Boolean(stored && stored.unlocked),
    claimed: Boolean(stored && stored.claimed),
    bonusUnlocked: Boolean(stored && stored.bonusUnlocked),
  };
  const SECRET_CODE = "LORE2026";
  const finalLines = [
    `${SPECIAL_NAME}, este final tiene algo especial para ti...`,
    "Gracias por tu luz, tu fuerza y tu corazon.",
    "Has desbloqueado una recompensa hecha con amor.",
  ];
  let sequenceRunning = false;

  function persistState() {
    safeWriteJson(REWARD_STORAGE_KEY, state);
  }

  function renderState() {
    rewardArea.classList.toggle("d-none", !state.unlocked);
    bonusMessage.classList.toggle("d-none", !state.bonusUnlocked);

    if (state.unlocked) {
      launchButton.textContent = "Sorpresa desbloqueada";
      launchButton.classList.remove("btn-rose");
      launchButton.classList.add("btn-outline-success");
    } else {
      launchButton.textContent = "Desbloquear sorpresa";
      launchButton.classList.remove("btn-outline-success");
      launchButton.classList.add("btn-rose");
    }

    claimButton.disabled = !state.unlocked || state.claimed;

    if (state.claimed) {
      claimButton.textContent = "Recompensa reclamada";
      rewardStatus.textContent = `${SPECIAL_NAME}, tu recompensa ya quedo reclamada.`;
    } else {
      claimButton.textContent = "Reclamar recompensa";
      if (!sequenceRunning) {
        rewardStatus.textContent = state.unlocked ? "Tu vale esta listo para canjear." : "";
      }
    }
  }

  async function runSequence() {
    if (sequenceRunning) {
      return;
    }

    if (state.unlocked) {
      rewardStatus.textContent = "La sorpresa ya esta desbloqueada.";
      burstConfetti(confettiLayer, 24);
      return;
    }

    sequenceRunning = true;
    launchButton.disabled = true;
    typedMessage.textContent = "";
    rewardStatus.textContent = "Preparando sorpresa...";
    burstConfetti(confettiLayer, 55);

    for (const line of finalLines) {
      await typeLine(typedMessage, line, 30);
      burstConfetti(confettiLayer, 28);
      await wait(260);
    }

    state.unlocked = true;
    persistState();
    renderState();
    rewardStatus.textContent = "Sorpresa completada. Ya puedes reclamar tu recompensa.";
    burstConfetti(confettiLayer, 95);

    if (musicStatus) {
      musicStatus.textContent = "Sorpresa final activada con exito.";
    }

    launchButton.disabled = false;
    sequenceRunning = false;
  }

  launchButton.addEventListener("click", () => {
    runSequence();
  });

  claimButton.addEventListener("click", () => {
    if (!state.unlocked || state.claimed) {
      return;
    }

    state.claimed = true;
    persistState();
    renderState();
    rewardStatus.textContent = `${SPECIAL_NAME}, recompensa reclamada. Esta cita ya tiene dueña.`;
    burstConfetti(confettiLayer, 110);
  });

  async function downloadVoucher() {
    if (!window.html2canvas) {
      rewardStatus.textContent = "No se pudo cargar la herramienta para descargar el vale.";
      return;
    }

    downloadButton.disabled = true;
    downloadButton.textContent = "Generando...";

    try {
      const canvas = await window.html2canvas(voucher, {
        scale: Math.min(window.devicePixelRatio || 1, 2),
        useCORS: true,
        backgroundColor: null,
      });
      const link = document.createElement("a");
      link.download = `vale-amor-${SPECIAL_NAME.toLowerCase()}-${SPECIAL_DATE.replace(/\s+/g, "-")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      rewardStatus.textContent = "Vale descargado correctamente.";
    } catch (_error) {
      rewardStatus.textContent = "No se pudo descargar el vale en este momento.";
    }

    downloadButton.disabled = false;
    downloadButton.textContent = "Descargar vale";
  }

  downloadButton.addEventListener("click", () => {
    downloadVoucher();
  });

  function redeemSecretCode() {
    const value = codeInput.value.trim().toUpperCase();

    if (!value) {
      rewardStatus.textContent = "Ingresa un codigo para canjear.";
      return;
    }

    if (value !== SECRET_CODE) {
      rewardStatus.textContent = "Codigo incorrecto. Intenta con otro.";
      codeInput.select();
      return;
    }

    state.bonusUnlocked = true;
    persistState();
    renderState();
    rewardStatus.textContent = "Codigo correcto. Bonus desbloqueado.";
    burstConfetti(confettiLayer, 82);
    codeInput.value = "";
  }

  redeemButton.addEventListener("click", redeemSecretCode);

  codeInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      redeemSecretCode();
    }
  });

  if (state.unlocked) {
    typedMessage.textContent = finalLines.join("\n");
  }

  renderState();
}

function initSaveMemory() {
  const saveBtn = document.getElementById("saveMemoryBtn");
  const captureArea = document.getElementById("captureArea");
  const musicStatus = document.getElementById("musicStatus");

  if (!saveBtn || !captureArea || !musicStatus) {
    return;
  }

  saveBtn.addEventListener("click", async () => {
    if (!window.html2canvas) {
      musicStatus.textContent = "No se pudo cargar la herramienta para guardar imagen.";
      return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = "Generando imagen...";

    try {
      const canvas = await window.html2canvas(captureArea, {
        scale: Math.min(window.devicePixelRatio || 1, 2),
        useCORS: true,
        backgroundColor: null,
      });

      const link = document.createElement("a");
      link.download = `recuerdo-${SPECIAL_NAME.toLowerCase()}-${SPECIAL_DATE.replace(/\s+/g, "-")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();

      musicStatus.textContent = `Listo, ${SPECIAL_NAME}. Se guardo tu recuerdo.`;
    } catch (_error) {
      musicStatus.textContent = "No se pudo generar la imagen en este momento.";
    }

    saveBtn.disabled = false;
    saveBtn.textContent = "Guardar recuerdo";
  });
}

function initRankingBoard() {
  const latestResult = document.getElementById("latestResult");
  const rankingList = document.getElementById("rankingList");

  if (!latestResult || !rankingList) {
    return;
  }

  const latest = safeReadJson(RESULT_STORAGE_KEY, null);
  const ranking = safeReadJson(RANKING_STORAGE_KEY, []);

  if (latest) {
    latestResult.textContent = `Ultima partida: ${latest.score} pts, ${formatTime(latest.timeSeconds)}, ${latest.moves} movimientos (${difficultyLabel(latest.difficulty)}).`;
  } else {
    latestResult.textContent = "Aun no hay partida registrada.";
  }

  rankingList.innerHTML = "";

  if (!Array.isArray(ranking) || ranking.length === 0) {
    rankingList.innerHTML = '<li class="ranking-empty">Juega una partida para crear el ranking.</li>';
    return;
  }

  ranking.slice(0, 5).forEach((entry, idx) => {
    const li = document.createElement("li");
    li.className = "ranking-item";
    li.innerHTML = `
      <span class="rank-pos">#${idx + 1}</span>
      <span class="rank-main">
        <span class="rank-name">${entry.name || SPECIAL_NAME}</span>
        <span class="rank-meta">${difficultyLabel(entry.difficulty)} · ${formatTime(entry.timeSeconds)} · ${entry.moves} mov.</span>
      </span>
      <span class="rank-score">${entry.score}</span>
    `;
    rankingList.appendChild(li);
  });
}

function initFinalPage() {
  const garden = document.getElementById("garden");
  const playButton = document.getElementById("playMusicBtn");
  const pauseButton = document.getElementById("pauseMusicBtn");
  const musicStatus = document.getElementById("musicStatus");

  if (!garden || !playButton || !pauseButton || !musicStatus) {
    return;
  }

  createGarden(garden, 10);
  initFinalModal();
  initSaveMemory();
  initRankingBoard();
  initFinalReward(musicStatus);

  const player = initMusicController();

  playButton.addEventListener("click", () => {
    if (!player) {
      musicStatus.textContent = "No se pudo cargar el reproductor de musica.";
      return;
    }

    player.play();
    musicStatus.textContent = `${SPECIAL_NAME}, esta cancion suena para ti.`;
  });

  pauseButton.addEventListener("click", () => {
    if (!player) {
      return;
    }

    player.pause();
    musicStatus.textContent = "Cancion pausada.";
  });

  initHeartScene();
}

function initHeartScene() {
  const sceneRoot = document.getElementById("heartScene");
  const sceneStatus = document.getElementById("sceneStatus");

  if (!sceneRoot || !sceneStatus) {
    return;
  }

  if (!window.THREE) {
    sceneStatus.textContent = "No se pudo cargar Three.js para la escena 3D.";
    return;
  }

  if (typeof disposeHeartScene === "function") {
    disposeHeartScene();
    disposeHeartScene = null;
  }

  const width = sceneRoot.clientWidth || 320;
  const height = sceneRoot.clientHeight || 320;

  const scene = new window.THREE.Scene();
  const camera = new window.THREE.PerspectiveCamera(38, width / height, 0.1, 100);
  camera.position.set(0, 0.6, 7.8);

  const renderer = new window.THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  sceneRoot.innerHTML = "";
  sceneRoot.appendChild(renderer.domElement);

  const ambient = new window.THREE.AmbientLight(0xffffff, 1.25);
  scene.add(ambient);

  const light1 = new window.THREE.DirectionalLight(0xff98bc, 1.6);
  light1.position.set(4, 5, 6);
  scene.add(light1);

  const light2 = new window.THREE.PointLight(0xfff0f4, 1.1, 30);
  light2.position.set(-4, -2, 4);
  scene.add(light2);

  const heartShape = new window.THREE.Shape();
  heartShape.moveTo(0, 0.25);
  heartShape.bezierCurveTo(0, 1.15, -1.25, 1.2, -1.25, 0.15);
  heartShape.bezierCurveTo(-1.25, -0.6, -0.45, -1.3, 0, -1.75);
  heartShape.bezierCurveTo(0.45, -1.3, 1.25, -0.6, 1.25, 0.15);
  heartShape.bezierCurveTo(1.25, 1.2, 0, 1.15, 0, 0.25);

  const heartGeometry = new window.THREE.ExtrudeGeometry(heartShape, {
    depth: 0.8,
    bevelEnabled: true,
    bevelSegments: 6,
    steps: 2,
    bevelSize: 0.15,
    bevelThickness: 0.12,
  });
  heartGeometry.center();

  const heartMaterial = new window.THREE.MeshStandardMaterial({
    color: 0xff4f8a,
    roughness: 0.22,
    metalness: 0.38,
  });

  const heartMesh = new window.THREE.Mesh(heartGeometry, heartMaterial);
  heartMesh.rotation.x = -0.12;
  scene.add(heartMesh);

  const ringGeometry = new window.THREE.TorusGeometry(2.4, 0.05, 20, 120);
  const ringMaterial = new window.THREE.MeshBasicMaterial({ color: 0xffa8c4, transparent: true, opacity: 0.55 });
  const ring = new window.THREE.Mesh(ringGeometry, ringMaterial);
  ring.rotation.x = 1.2;
  scene.add(ring);

  const particlesGroup = new window.THREE.Group();
  const particleGeometry = new window.THREE.SphereGeometry(0.045, 10, 10);

  for (let i = 0; i < 48; i += 1) {
    const particleMaterial = new window.THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xff92b8 : 0xffc1d8,
      transparent: true,
      opacity: randomBetween(0.45, 0.92),
    });

    const particle = new window.THREE.Mesh(particleGeometry, particleMaterial);
    const angle = (Math.PI * 2 * i) / 48;
    const radius = randomBetween(2.15, 2.65);
    particle.position.set(Math.cos(angle) * radius, randomBetween(-1.8, 1.9), Math.sin(angle) * radius);
    particlesGroup.add(particle);
  }

  scene.add(particlesGroup);

  let pointerX = 0;
  let pointerY = 0;
  let animationFrameId = null;
  let disposed = false;

  function onMove(event) {
    const rect = sceneRoot.getBoundingClientRect();
    pointerX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointerY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  }

  sceneRoot.addEventListener("pointermove", onMove);

  function onResize() {
    const newWidth = sceneRoot.clientWidth || 320;
    const newHeight = sceneRoot.clientHeight || 320;
    camera.aspect = newWidth / newHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(newWidth, newHeight);
  }

  window.addEventListener("resize", onResize);

  function disposeMaterial(material) {
    if (Array.isArray(material)) {
      material.forEach((entry) => {
        if (entry && typeof entry.dispose === "function") {
          entry.dispose();
        }
      });
      return;
    }

    if (material && typeof material.dispose === "function") {
      material.dispose();
    }
  }

  function cleanupScene() {
    if (disposed) {
      return;
    }

    disposed = true;

    if (animationFrameId) {
      window.cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }

    sceneRoot.removeEventListener("pointermove", onMove);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("pagehide", cleanupScene);

    scene.traverse((object3D) => {
      if (object3D.geometry && typeof object3D.geometry.dispose === "function") {
        object3D.geometry.dispose();
      }

      if (object3D.material) {
        disposeMaterial(object3D.material);
      }
    });

    renderer.dispose();

    if (renderer.domElement.parentNode === sceneRoot) {
      sceneRoot.removeChild(renderer.domElement);
    }
  }

  window.addEventListener("pagehide", cleanupScene);
  disposeHeartScene = cleanupScene;

  const clock = new window.THREE.Clock();

  function animate() {
    if (disposed) {
      return;
    }

    const elapsed = clock.getElapsedTime();
    const pulse = 1 + Math.sin(elapsed * 2.2) * 0.06;

    heartMesh.rotation.y += 0.009;
    heartMesh.rotation.z = Math.sin(elapsed * 0.8) * 0.09 + pointerX * 0.16;
    heartMesh.rotation.x = -0.12 + pointerY * 0.12;
    heartMesh.scale.setScalar(pulse);

    ring.rotation.z += 0.005;
    particlesGroup.rotation.y -= 0.0028;

    renderer.render(scene, camera);
    animationFrameId = window.requestAnimationFrame(animate);
  }

  animate();
}

function createGarden(container, count) {
  container.innerHTML = "";

  for (let i = 0; i < count; i += 1) {
    const flower = document.createElement("div");
    const leftBase = count > 1 ? (i * 90) / (count - 1) : 45;

    flower.className = "css-flower";
    flower.style.left = `${Math.min(92, Math.max(1, leftBase + randomBetween(-3, 3)))}%`;
    flower.style.setProperty("--hue", `${flowerHue()}`);
    flower.style.setProperty("--scale", `${randomBetween(0.85, 1.1)}`);
    flower.style.animationDelay = `${randomBetween(0, 1.4)}s`;
    flower.style.animationDuration = `${randomBetween(3.2, 4.8)}s`;

    flower.innerHTML = `
      <div class="bloom">
        <span class="petal p1"></span>
        <span class="petal p2"></span>
        <span class="petal p3"></span>
        <span class="petal p4"></span>
        <span class="petal p5"></span>
        <span class="center-dot"></span>
      </div>
      <span class="stem"></span>
      <span class="leaf leaf-left"></span>
      <span class="leaf leaf-right"></span>
    `;

    container.appendChild(flower);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initTilt();
  initPageIntro();
  initAmbientHearts();
  initBackgroundMusicAutoplay();

  if (document.body.classList.contains("page-home")) {
    initHomePage();
  }

  if (document.body.classList.contains("page-letter")) {
    initLetterPage();
  }

  if (document.body.classList.contains("page-final")) {
    initFinalPage();
  }
});











