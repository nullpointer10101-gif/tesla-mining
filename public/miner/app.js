/**
 * Tesla Robot Miner - Telegram Mini App Engine
 * 60FPS Layered CSS + Canvas Tap-to-Mine Architecture
 */

(function () {
  'use strict';

  // --- Telegram WebApp SDK Initialization ---
  const tg = window.Telegram?.WebApp;
  if (tg) {
    try {
      tg.ready();
      tg.expand();
      if (tg.setHeaderColor) tg.setHeaderColor('#060207');
      if (tg.setBackgroundColor) tg.setBackgroundColor('#060207');
    } catch (e) {
      console.warn('Telegram WebApp SDK init notice:', e);
    }
  }

  // --- DOM Elements ---
  const appContainer = document.getElementById('app-container');
  const miningStage = document.getElementById('mining-stage');
  const robotRig = document.getElementById('robot-rig');
  const layerArm = document.getElementById('layer-arm');
  const impactFlash = document.getElementById('impact-flash');
  const coinCounterEl = document.getElementById('coin-counter');
  const energyCurrentEl = document.getElementById('energy-current');
  const energyMaxEl = document.getElementById('energy-max');
  const energyBarEl = document.getElementById('energy-bar');
  const floatersContainer = document.getElementById('floaters-container');
  const canvas = document.getElementById('particle-canvas');
  const ctx = canvas.getContext('2d');
  const soundBtn = document.getElementById('sound-btn');
  const userNameEl = document.getElementById('user-name');
  const userAvatarEl = document.getElementById('user-avatar');
  const comboMultiplierEl = document.getElementById('combo-multiplier');

  // Set user info if available from Telegram
  if (tg?.initDataUnsafe?.user) {
    const user = tg.initDataUnsafe.user;
    if (userNameEl) userNameEl.textContent = user.first_name || user.username || 'Tesla Operative';
    if (userAvatarEl && user.first_name) userAvatarEl.textContent = user.first_name.charAt(0).toUpperCase();
  }

  // --- Game State ---
  let coins = parseInt(localStorage.getItem('tesla_miner_coins') || '1420', 10);
  let maxEnergy = 500;
  let energy = parseInt(localStorage.getItem('tesla_miner_energy') || '500', 10);
  let soundEnabled = true;
  let combo = 1;
  let comboTimer = null;
  let idleTimer = null;
  let lastTapTime = 0;
  let isIdleSwinging = true;

  // --- Canvas Sizing & High DPI ---
  let canvasW = 0;
  let canvasH = 0;
  let dpr = window.devicePixelRatio || 1;

  function resizeCanvas() {
    const rect = miningStage.getBoundingClientRect();
    canvasW = rect.width;
    canvasH = rect.height;
    canvas.width = canvasW * dpr;
    canvas.height = canvasH * dpr;
    ctx.scale(dpr, dpr);
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // --- Particle Systems ---
  const particles = [];

  class Spark {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      const angle = -Math.PI * 0.85 + Math.random() * (Math.PI * 0.7); // Upward spray
      const speed = 4 + Math.random() * 11;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.life = 18 + Math.random() * 16;
      this.maxLife = this.life;
      this.size = 2 + Math.random() * 3.5;
      const palette = ['#ffffff', '#fef08a', '#ef4444', '#dc2626', '#fbbf24'];
      this.color = palette[Math.floor(Math.random() * palette.length)];
    }

    update() {
      this.vx *= 0.94;
      this.vy += 0.42; // Gravity
      this.x += this.vx;
      this.y += this.vy;
      this.life--;
    }

    draw(context) {
      const alpha = Math.max(0, this.life / this.maxLife);
      context.save();
      context.globalAlpha = alpha;
      context.fillStyle = this.color;
      context.shadowColor = '#ef4444';
      context.shadowBlur = 8;
      context.beginPath();
      context.arc(this.x, this.y, this.size * alpha, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  }

  class RockShard {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      const angle = -Math.PI * 0.8 + Math.random() * (Math.PI * 0.6);
      const speed = 3 + Math.random() * 7;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.life = 22 + Math.random() * 15;
      this.maxLife = this.life;
      this.size = 5 + Math.random() * 8;
      this.rot = Math.random() * Math.PI * 2;
      this.rotSpeed = (Math.random() - 0.5) * 0.35;
    }

    update() {
      this.vx *= 0.92;
      this.vy += 0.55;
      this.x += this.vx;
      this.y += this.vy;
      this.rot += this.rotSpeed;
      this.life--;
    }

    draw(context) {
      const alpha = Math.max(0, this.life / this.maxLife);
      context.save();
      context.globalAlpha = alpha;
      context.translate(this.x, this.y);
      context.rotate(this.rot);
      context.fillStyle = '#991b1b';
      context.strokeStyle = '#fca5a5';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(0, -this.size);
      context.lineTo(this.size * 0.8, this.size * 0.5);
      context.lineTo(-this.size * 0.8, this.size * 0.6);
      context.closePath();
      context.fill();
      context.stroke();
      context.restore();
    }
  }

  // Pre-load coin image for canvas popping particles
  const coinParticleImg = new Image();
  coinParticleImg.src = 'assets/tesla_coin_single.png';

  class PopCoin {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.vx = -1.5 + (Math.random() - 0.5) * 2;
      this.vy = -7 - Math.random() * 3;
      this.life = 28;
      this.maxLife = 28;
      this.scale = 0.55;
    }

    update() {
      this.vy += 0.45;
      this.x += this.vx;
      this.y += this.vy;
      this.life--;
    }

    draw(context) {
      if (!coinParticleImg.complete) return;
      const alpha = Math.max(0, this.life / this.maxLife);
      context.save();
      context.globalAlpha = alpha;
      const w = 32 * this.scale;
      const h = 32 * this.scale;
      context.drawImage(coinParticleImg, this.x - w / 2, this.y - h / 2, w, h);
      context.restore();
    }
  }

  function spawnBurst(originX, originY) {
    for (let i = 0; i < 35; i++) {
      particles.push(new Spark(originX, originY));
    }
    for (let i = 0; i < 7; i++) {
      particles.push(new RockShard(originX, originY));
    }
    particles.push(new PopCoin(originX, originY));
  }

  // 60FPS Render Loop for Canvas Particles
  function renderLoop() {
    ctx.clearRect(0, 0, canvasW, canvasH);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.update();
      p.draw(ctx);
      if (p.life <= 0) {
        particles.splice(i, 1);
      }
    }
    requestAnimationFrame(renderLoop);
  }
  requestAnimationFrame(renderLoop);

  // --- Web Audio Synthesized High-Tech Strike & Ping ---
  let audioCtx = null;
  function playHitSound() {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      const now = audioCtx.currentTime;

      // 1. Pickaxe Impact Noise Burst (Metallic crack)
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(280, now);
      osc1.frequency.exponentialRampToValueAtTime(60, now + 0.12);
      gain1.gain.setValueAtTime(0.35, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.start(now);
      osc1.stop(now + 0.15);

      // 2. High-Tech Laser Coin Ding
      const osc2 = audioCtx.createOscillator();
      const gain2 = audioCtx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880 + combo * 60, now + 0.04);
      osc2.frequency.exponentialRampToValueAtTime(1400 + combo * 60, now + 0.18);
      gain2.gain.setValueAtTime(0.2, now + 0.04);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc2.connect(gain2);
      gain2.connect(audioCtx.destination);
      osc2.start(now + 0.04);
      osc2.stop(now + 0.23);
    } catch (e) {
      // Audio context might be restricted before first gesture
    }
  }

  // --- UI Updates ---
  function updateUI() {
    if (coinCounterEl) {
      coinCounterEl.textContent = coins.toLocaleString();
    }
    if (energyCurrentEl) {
      energyCurrentEl.textContent = energy;
    }
    if (energyBarEl) {
      const pct = Math.max(0, Math.min(100, (energy / maxEnergy) * 100));
      energyBarEl.style.width = `${pct}%`;
    }
    if (comboMultiplierEl) {
      comboMultiplierEl.textContent = `${(1.0 + (combo - 1) * 0.1).toFixed(1)}x`;
    }
  }
  updateUI();

  // Energy Recharge Engine (+1 energy every 1.2s)
  setInterval(() => {
    if (energy < maxEnergy) {
      energy = Math.min(maxEnergy, energy + 1);
      updateUI();
      localStorage.setItem('tesla_miner_energy', energy.toString());
    }
  }, 1200);

  // --- Floating +1 Spawner ---
  function spawnFloater(clientX, clientY, text = '+1') {
    const stageRect = miningStage.getBoundingClientRect();
    const x = clientX - stageRect.left;
    const y = clientY - stageRect.top;

    const floater = document.createElement('div');
    floater.className = 'floating-number';
    floater.textContent = text;
    floater.style.left = `${x}px`;
    floater.style.top = `${y}px`;
    floater.style.setProperty('--dx', `${(Math.random() - 0.5) * 40}px`);

    floatersContainer.appendChild(floater);
    setTimeout(() => {
      floater.remove();
    }, 750);
  }

  // --- Impact Animation Trigger ---
  function triggerImpactEffects(isAuto = false, clickX = null, clickY = null) {
    // 1. Telegram Haptic Feedback
    if (tg?.HapticFeedback) {
      try {
        tg.HapticFeedback.impactOccurred(isAuto ? 'light' : 'medium');
      } catch (e) {}
    }

    // 2. Camera Shake
    miningStage.classList.remove('shake');
    void miningStage.offsetWidth; // Force reflow
    miningStage.classList.add('shake');
    setTimeout(() => miningStage.classList.remove('shake'), 240);

    // 3. Impact Flash
    impactFlash.classList.remove('flash-active');
    void impactFlash.offsetWidth;
    impactFlash.classList.add('flash-active');
    setTimeout(() => impactFlash.classList.remove('flash-active'), 280);

    // 4. Calculate Rock Impact Coordinates on Stage
    const stageRect = miningStage.getBoundingClientRect();
    const rockRect = document.getElementById('rock-pile').getBoundingClientRect();
    const impactX = (rockRect.left + rockRect.width * 0.4) - stageRect.left;
    const impactY = (rockRect.top + rockRect.height * 0.25) - stageRect.top;

    // 5. Spawn 60FPS Sparks & Tumbling Rocks
    spawnBurst(impactX, impactY);

    // 6. Sound
    playHitSound();

    // 7. Coin Counter Bounce Animation
    coinCounterEl.classList.add('pop');
    setTimeout(() => coinCounterEl.classList.remove('pop'), 120);
  }

  // --- User Tap Handler ---
  function handleMineTap(event) {
    const clientX = event.clientX || (event.touches && event.touches[0]?.clientX) || window.innerWidth / 2;
    const clientY = event.clientY || (event.touches && event.touches[0]?.clientY) || window.innerHeight / 2;

    const now = Date.now();
    if (now - lastTapTime < 1800) {
      combo = Math.min(10, combo + 1);
    } else {
      combo = 1;
    }
    lastTapTime = now;
    clearTimeout(comboTimer);
    comboTimer = setTimeout(() => {
      combo = 1;
      updateUI();
    }, 2200);

    // Check Energy
    if (energy > 0) {
      energy -= 1;
    }

    const earned = 1;
    coins += earned;
    updateUI();
    localStorage.setItem('tesla_miner_coins', coins.toString());

    // Switch Arm to Active Strike
    layerArm.classList.remove('idle-swing');
    layerArm.classList.remove('strike');
    void layerArm.offsetWidth;
    layerArm.classList.add('strike');

    // Trigger Impact Moment (strike reaches rock at ~120ms)
    setTimeout(() => {
      triggerImpactEffects(false, clientX, clientY);
      spawnFloater(clientX, clientY, `+${earned}`);
    }, 120);

    // Manage Idle Return
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      layerArm.classList.remove('strike');
      layerArm.classList.add('idle-swing');
    }, 800);
  }

  // --- Auto-Mine Idle State ---
  // The robot keeps swinging slowly (every 2.0s) when the user is idle
  layerArm.classList.add('idle-swing');

  setInterval(() => {
    const isUserIdle = (Date.now() - lastTapTime) > 2200;
    if (isUserIdle) {
      // Auto-mine generates +1 coin
      coins += 1;
      updateUI();
      localStorage.setItem('tesla_miner_coins', coins.toString());

      const rockRect = document.getElementById('rock-pile').getBoundingClientRect();
      const stageRect = miningStage.getBoundingClientRect();
      const autoX = (rockRect.left + rockRect.width * 0.4) - stageRect.left;
      const autoY = (rockRect.top + rockRect.height * 0.25) - stageRect.top;

      triggerImpactEffects(true);
      spawnFloater(stageRect.left + autoX, stageRect.top + autoY, '+1');
    }
  }, 2000);

  // --- Attach Tap Listeners ---
  miningStage.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handleMineTap(e);
  });

  // Sound toggle button
  soundBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    soundEnabled = !soundEnabled;
    soundBtn.querySelector('.icon').textContent = soundEnabled ? '🔊' : '🔇';
    soundBtn.style.opacity = soundEnabled ? '1' : '0.5';
  });

})();
