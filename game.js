// ===== Game State =====
const state = {
  // Settings (defaults)
  timerDuration: 5 * 60, // seconds
  fuseDuration: 30,      // seconds
  targetWpm: 25,
  font: 'Geist Mono',
  fontSize: 16,
  theme: 'light',

  // Runtime
  gameStarted: false,
  gameOver: false,
  timerRemaining: 5 * 60,
  fuseRemaining: 30,
  fuseBurning: false,
  currentWpm: 0,

  // WPM tracking
  charTimestamps: [],    // timestamps of each character typed
  totalCharsTyped: 0,
  gameStartTime: null,

  // Intervals
  timerInterval: null,
  wpmInterval: null,
};

// ===== DOM Elements =====
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const el = {
  timer: $('#timer'),
  editor: $('#editor'),
  wpmValue: $('#wpmValue'),
  wpmTarget: $('#wpmTarget'),
  fuseBarContainer: $('#fuseBarContainer'),
  fuseBarFill: $('#fuseBarFill'),
  fuseSpark: $('#fuseSpark'),
  bombSvg: $('#bombSvg'),
  explosionSvg: $('#explosionSvg'),
  countdownOverlay: $('#countdownOverlay'),
  countdownNumber: $('#countdownNumber'),
  startOverlay: $('#startOverlay'),
  startBtn: $('#startBtn'),
  startWpm: $('#startWpm'),
  startTime: $('#startTime'),
  modalBackdrop: $('#modalBackdrop'),
  modalTitle: $('#modalTitle'),
  modalSubtitle: $('#modalSubtitle'),
  statWpm: $('#statWpm'),
  statWords: $('#statWords'),
  copyBtn: $('#copyBtn'),
  exportBtn: $('#exportBtn'),
  playAgainBtn: $('#playAgainBtn'),
  settingsBtn: $('#settingsBtn'),
  settingsBackdrop: $('#settingsBackdrop'),
  closeSettingsBtn: $('#closeSettingsBtn'),
  timerSetting: $('#timerSetting'),
  timerValue: $('#timerValue'),
  fuseSetting: $('#fuseSetting'),
  fuseSettingValue: $('#fuseSettingValue'),
  wpmSetting: $('#wpmSetting'),
  wpmSettingValue: $('#wpmSettingValue'),
  fontSizeSetting: $('#fontSizeSetting'),
  fontSizeValue: $('#fontSizeValue'),
};

// ===== Fuse Bar =====
function updateFuseBar(fraction) {
  const clamped = Math.max(0, Math.min(1, fraction));
  el.fuseBarFill.style.transform = `scaleX(${clamped})`;
  // Position spark at the burning end of the fuse
  el.fuseSpark.style.left = `${clamped * 100}%`;
  el.fuseSpark.style.display = clamped > 0 ? '' : 'none';
}

// ===== Timer Formatting =====
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// ===== WPM Calculation =====
function calculateWpm() {
  if (!state.gameStarted || state.gameOver) return 0;

  const now = Date.now();
  // Use a rolling window of the last 10 seconds
  const windowMs = 10000;
  const cutoff = now - windowMs;

  // Count chars typed in the window
  const recentChars = state.charTimestamps.filter(t => t > cutoff).length;

  // Standard: 1 word = 5 characters
  // WPM = (chars / 5) / (windowSeconds / 60)
  const windowSeconds = Math.min((now - state.gameStartTime) / 1000, windowMs / 1000);
  if (windowSeconds < 1) return 0;

  const wpm = Math.round((recentChars / 5) / (windowSeconds / 60));
  return wpm;
}

// ===== Update WPM Display =====
function updateWpmDisplay() {
  state.currentWpm = calculateWpm();
  el.wpmValue.textContent = state.currentWpm;

  if (state.currentWpm < state.targetWpm) {
    el.wpmValue.classList.add('danger');
  } else {
    el.wpmValue.classList.remove('danger');
  }
}

// ===== Fuse Logic =====
function updateFuse(dt) {
  if (!state.gameStarted || state.gameOver) return;

  if (state.currentWpm < state.targetWpm) {
    // Fuse is burning
    if (!state.fuseBurning) {
      state.fuseBurning = true;
    }
    state.fuseRemaining = Math.max(0, state.fuseRemaining - dt);

    // Update fuse bar
    const fraction = state.fuseRemaining / state.fuseDuration;
    updateFuseBar(fraction);

    if (state.fuseRemaining <= 0) {
      endGame(false);
      return;
    }
  } else {
    // WPM is above target, fuse stops (but doesn't regenerate)
    if (state.fuseBurning) {
      state.fuseBurning = false;
    }
  }
}

// ===== Game Timer =====
function startGameLoop() {
  let lastTime = Date.now();

  state.timerInterval = setInterval(() => {
    if (state.gameOver) return;

    const now = Date.now();
    const dt = (now - lastTime) / 1000;
    lastTime = now;

    // Update main timer
    state.timerRemaining = Math.max(0, state.timerRemaining - dt);
    el.timer.textContent = formatTime(Math.ceil(state.timerRemaining));

    // Update WPM
    updateWpmDisplay();

    // Update fuse
    updateFuse(dt);

    // Check win condition
    if (state.timerRemaining <= 0) {
      endGame(true);
    }
  }, 100);
}

// ===== Countdown =====
function startCountdown() {
  // Hide start overlay, show countdown
  el.startOverlay.classList.add('hidden');
  el.countdownOverlay.classList.remove('hidden');

  let count = 3;
  el.countdownNumber.textContent = count;
  // Re-trigger animation
  el.countdownNumber.style.animation = 'none';
  void el.countdownNumber.offsetHeight;
  el.countdownNumber.style.animation = '';

  const interval = setInterval(() => {
    count--;
    if (count > 0) {
      el.countdownNumber.textContent = count;
      // Re-trigger pulse animation
      el.countdownNumber.style.animation = 'none';
      void el.countdownNumber.offsetHeight;
      el.countdownNumber.style.animation = '';
    } else {
      clearInterval(interval);
      el.countdownOverlay.classList.add('hidden');
      startGame();
    }
  }, 1000);
}

// ===== Start Game =====
function startGame() {
  state.gameStarted = true;
  state.gameOver = false;
  state.timerRemaining = state.timerDuration;
  state.fuseRemaining = state.fuseDuration;
  state.fuseBurning = false;
  state.currentWpm = 0;
  state.charTimestamps = [];
  state.totalCharsTyped = 0;
  state.gameStartTime = Date.now();

  el.editor.value = '';
  el.editor.disabled = false;
  el.timer.textContent = formatTime(state.timerDuration);
  el.wpmValue.textContent = '0';
  el.wpmValue.classList.remove('danger');

  // Reset fuse bar
  updateFuseBar(1);

  // Focus editor
  setTimeout(() => el.editor.focus(), 100);

  // Start game loop
  startGameLoop();
}

// ===== End Game =====
function endGame(won) {
  state.gameOver = true;
  state.gameStarted = false;
  clearInterval(state.timerInterval);

  el.editor.disabled = true;

  // Calculate stats
  const elapsed = (Date.now() - state.gameStartTime) / 1000 / 60; // minutes
  const avgWpm = elapsed > 0 ? Math.round((state.totalCharsTyped / 5) / elapsed) : 0;
  const wordCount = el.editor.value.trim().split(/\s+/).filter(w => w.length > 0).length;

  if (won) {
    el.explosionSvg.setAttribute('hidden', '');
    el.modalTitle.textContent = 'Congratulations! You did it!';
    el.modalSubtitle.textContent = 'You survived the countdown. Your words saved the day.';
  } else {
    el.explosionSvg.removeAttribute('hidden');
    el.modalTitle.textContent = 'BOOM';
    el.modalSubtitle.textContent = 'The fuse ran out. Better luck next time.';
    // Shake the bomb
    el.bombSvg.classList.add('shaking');
    setTimeout(() => el.bombSvg.classList.remove('shaking'), 500);
    // Empty fuse bar
    updateFuseBar(0);
  }

  el.statWpm.textContent = avgWpm;
  el.statWords.textContent = wordCount;
  el.modalBackdrop.hidden = false;
}

// ===== Editor Input Handling =====
el.editor.addEventListener('input', (e) => {
  if (!state.gameStarted || state.gameOver) return;

  // Track character timestamps for WPM
  // inputType 'insertText' = normal typing, 'insertLineBreak' = enter
  if (e.inputType === 'insertText' || e.inputType === 'insertLineBreak') {
    const now = Date.now();
    const charsAdded = e.data ? e.data.length : 1;
    for (let i = 0; i < charsAdded; i++) {
      state.charTimestamps.push(now);
      state.totalCharsTyped++;
    }
  }
});

// Also track pastes (count characters)
el.editor.addEventListener('paste', (e) => {
  if (!state.gameStarted || state.gameOver) return;
  // We won't count pasted text for WPM to prevent cheating
});

// ===== Modal Buttons =====
el.copyBtn.addEventListener('click', () => {
  const text = el.editor.value;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(onCopySuccess, copyFallback);
  } else {
    copyFallback();
  }

  function onCopySuccess() {
    el.copyBtn.textContent = 'Copied!';
    setTimeout(() => { el.copyBtn.textContent = 'Copy Text'; }, 2000);
  }

  function copyFallback() {
    const tmp = document.createElement('textarea');
    tmp.value = text;
    tmp.style.position = 'fixed';
    tmp.style.opacity = '0';
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand('copy');
    document.body.removeChild(tmp);
    onCopySuccess();
  }
});

el.exportBtn.addEventListener('click', () => {
  const text = el.editor.value;
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'keep-typing-export.txt';
  a.click();
  URL.revokeObjectURL(url);
});

el.playAgainBtn.addEventListener('click', () => {
  el.modalBackdrop.hidden = true;
  resetAndShowStart();
});

// ===== Start Button =====
el.startBtn.addEventListener('click', startCountdown);

// ===== Settings =====
el.settingsBtn.addEventListener('click', () => {
  el.settingsBackdrop.hidden = false;
});

el.closeSettingsBtn.addEventListener('click', closeSettings);

el.settingsBackdrop.addEventListener('click', (e) => {
  if (e.target === el.settingsBackdrop) closeSettings();
});

function closeSettings() {
  el.settingsBackdrop.hidden = true;
}

// Timer setting
el.timerSetting.addEventListener('input', () => {
  const val = parseInt(el.timerSetting.value);
  state.timerDuration = val * 60;
  el.timerValue.textContent = val + ' min';
  updateStartScreen();
  if (!state.gameStarted) {
    state.timerRemaining = state.timerDuration;
    el.timer.textContent = formatTime(state.timerDuration);
  }
});

// Fuse setting
el.fuseSetting.addEventListener('input', () => {
  const val = parseInt(el.fuseSetting.value);
  state.fuseDuration = val;
  el.fuseSettingValue.textContent = val + 's';
  if (!state.gameStarted) {
    state.fuseRemaining = state.fuseDuration;
  }
});

// WPM setting
el.wpmSetting.addEventListener('input', () => {
  const val = parseInt(el.wpmSetting.value);
  state.targetWpm = val;
  el.wpmSettingValue.textContent = val + ' WPM';
  el.wpmTarget.textContent = val;
  updateStartScreen();
});

// Font size setting
el.fontSizeSetting.addEventListener('input', () => {
  const val = parseInt(el.fontSizeSetting.value);
  state.fontSize = val;
  el.fontSizeValue.textContent = val + 'px';
  el.editor.style.fontSize = val + 'px';
});

// Font buttons
$$('.font-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.font-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.font = btn.dataset.font;
    el.editor.style.fontFamily = `'${state.font}', sans-serif`;
  });
});

// Theme buttons
$$('.theme-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.theme-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.theme = btn.dataset.theme;
    document.documentElement.setAttribute('data-theme', state.theme);
  });
});

// ===== Helpers =====
function updateStartScreen() {
  el.startWpm.textContent = state.targetWpm;
  const mins = state.timerDuration / 60;
  el.startTime.textContent = mins === 1 ? '1 minute' : mins + ' minutes';
}

function resetAndShowStart() {
  clearInterval(state.timerInterval);
  state.gameStarted = false;
  state.gameOver = false;
  state.timerRemaining = state.timerDuration;
  state.fuseRemaining = state.fuseDuration;
  state.fuseBurning = false;
  state.currentWpm = 0;
  state.charTimestamps = [];
  state.totalCharsTyped = 0;

  el.editor.value = '';
  el.editor.disabled = false;
  el.timer.textContent = formatTime(state.timerDuration);
  el.wpmValue.textContent = '0';
  el.wpmValue.classList.remove('danger');
  updateFuseBar(1);

  el.startOverlay.classList.remove('hidden');
  updateStartScreen();
}

// ===== Initialize =====
function init() {
  // Apply initial font
  el.editor.style.fontFamily = `'${state.font}', sans-serif`;
  el.editor.style.fontSize = state.fontSize + 'px';

  // Set initial timer display
  el.timer.textContent = formatTime(state.timerDuration);
  el.wpmTarget.textContent = state.targetWpm;

  // Set full fuse bar
  updateFuseBar(1);

  updateStartScreen();
}

init();
