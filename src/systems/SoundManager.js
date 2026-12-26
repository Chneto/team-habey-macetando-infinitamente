import saveManager from './SaveManager.js';

class SoundManager {
  constructor() {
    this.ctx = null;
    this.lastGemSoundTime = 0;
    this.lastHitSoundTime = 0;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicIntensity = 0;
    this.musicTheme = 'normal';
    this.biomeTheme = 'aethelgard';
    this.musicPaused = false;
  }

  getMuted() {
    if (typeof saveManager.getMuted === 'function') {
      return Boolean(saveManager.getMuted());
    }
    return Boolean(saveManager.data?.settings?.muted);
  }

  setMuted(muted) {
    const next = Boolean(muted);
    if (typeof saveManager.setMuted === 'function') {
      saveManager.setMuted(next);
    } else if (saveManager.data) {
      saveManager.data.settings = saveManager.data.settings || {};
      saveManager.data.settings.muted = next;
      saveManager.save?.();
    }
    return next;
  }

  getVolume() {
    let vol;
    if (typeof saveManager.getVolume === 'function') {
      vol = saveManager.getVolume();
    } else {
      vol = saveManager.data?.settings?.volume;
    }
    const num = Number(vol);
    if (!Number.isFinite(num)) return 1;
    return Math.min(1, Math.max(0, num));
  }

  setVolume(volume) {
    const clamped = Math.min(1, Math.max(0, Number(volume) || 0));
    if (typeof saveManager.setVolume === 'function') {
      saveManager.setVolume(clamped);
    } else if (saveManager.data) {
      saveManager.data.settings = saveManager.data.settings || {};
      saveManager.data.settings.volume = clamped;
      saveManager.save?.();
    }
    return clamped;
  }

  initContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      this.ctx = new AudioCtx();
      // Gentle master limiter prevents clipping/clicks when many SFX & music layers overlap
      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-14, this.ctx.currentTime);
        comp.knee.setValueAtTime(18, this.ctx.currentTime);
        comp.ratio.setValueAtTime(6, this.ctx.currentTime);
        comp.attack.setValueAtTime(0.004, this.ctx.currentTime);
        comp.release.setValueAtTime(0.12, this.ctx.currentTime);
        comp.connect(this.ctx.destination);
        this.masterOut = comp;
      } else {
        this.masterOut = this.ctx.destination;
      }
      return this.ctx;
    } catch (_err) {
      return null;
    }
  }

  playTone({ freq = 440, endFreq = null, duration = 0.12, type = 'sine', volume = 0.12, delay = 0, attack = 0.008 }) {
    if (this.getMuted()) return;
    const masterVolume = this.getVolume();
    if (masterVolume <= 0) return;

    const ctx = this.initContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const effectiveVolume = Math.max(0.0005, volume * masterVolume);
      const safeAttack = Math.min(Math.max(0.003, attack), duration * 0.4);

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      // Click-free envelope: smooth ramp from silence -> peak -> silence
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(effectiveVolume, now + safeAttack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.masterOut || ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.025);
    } catch (_err) {
      // Ignore audio scheduling errors in headless browsers
    }
  }

  playGemPickup(isSuper = false) {
    const now = performance.now();
    if (now - this.lastGemSoundTime < 35) return;
    this.lastGemSoundTime = now;
    if (isSuper) {
      this.playTone({ freq: 587.33, endFreq: 1174.66, duration: 0.18, type: 'triangle', volume: 0.14 });
    } else {
      this.playTone({ freq: 660 + Math.random() * 140, endFreq: 990, duration: 0.08, type: 'sine', volume: 0.08 });
    }
  }

  playHit(isCrit = false) {
    const now = performance.now();
    if (now - this.lastHitSoundTime < 40) return;
    this.lastHitSoundTime = now;
    if (isCrit) {
      this.playTone({ freq: 320, endFreq: 110, duration: 0.11, type: 'sawtooth', volume: 0.12 });
    } else {
      this.playTone({ freq: 190, endFreq: 75, duration: 0.07, type: 'triangle', volume: 0.07 });
    }
  }

  playReaction() {
    const now = performance.now();
    if (now - (this.lastReactionTime || 0) < 120) return;
    if (now - (this.lastReactionTime || 0) < 900) {
      this.reactionCombo = Math.min(5, (this.reactionCombo || 0) + 1);
    } else {
      this.reactionCombo = 0;
    }
    this.lastReactionTime = now;
    const pitch = 1 + this.reactionCombo * 0.06;
    this.playTone({ freq: 260 * pitch, endFreq: 680 * pitch, duration: 0.16, type: 'sawtooth', volume: 0.12 });
    this.playTone({ freq: 520 * pitch, endFreq: 880 * pitch, duration: 0.22, type: 'triangle', volume: 0.1, delay: 0.05 });
  }

  playLoreFound() {
    // Harpa arcana curta ao descobrir um fragmento de história no mapa
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, endFreq: n * 1.01, duration: 0.24, type: 'sine', volume: 0.095, delay: idx * 0.065, attack: 0.012 });
    });
  }

  playDash(element = null) {
    const now = performance.now();
    if (now - (this.lastDashTime || 0) < 180) return;
    this.lastDashTime = now;

    switch (element) {
      case 'earth':
        this.playTone({ freq: 165, endFreq: 68, duration: 0.15, type: 'sine', volume: 0.12, attack: 0.008 });
        this.playTone({ freq: 310, endFreq: 135, duration: 0.11, type: 'triangle', volume: 0.06, delay: 0.015, attack: 0.008 });
        break;
      case 'fire':
        this.playTone({ freq: 520, endFreq: 175, duration: 0.14, type: 'triangle', volume: 0.1, attack: 0.008 });
        this.playTone({ freq: 270, endFreq: 115, duration: 0.12, type: 'sawtooth', volume: 0.045, delay: 0.018, attack: 0.01 });
        break;
      case 'ice':
        this.playTone({ freq: 960, endFreq: 520, duration: 0.13, type: 'sine', volume: 0.09, attack: 0.008 });
        this.playTone({ freq: 1460, endFreq: 860, duration: 0.1, type: 'sine', volume: 0.045, delay: 0.02, attack: 0.008 });
        break;
      case 'lightning':
        this.playTone({ freq: 1180, endFreq: 340, duration: 0.11, type: 'triangle', volume: 0.095, attack: 0.007 });
        this.playTone({ freq: 640, endFreq: 1280, duration: 0.08, type: 'sine', volume: 0.05, delay: 0.018, attack: 0.007 });
        break;
      case 'poison':
        this.playTone({ freq: 340, endFreq: 185, duration: 0.14, type: 'sine', volume: 0.1, attack: 0.009 });
        this.playTone({ freq: 520, endFreq: 275, duration: 0.1, type: 'triangle', volume: 0.05, delay: 0.02, attack: 0.009 });
        break;
      case 'wind':
        this.playTone({ freq: 640, endFreq: 240, duration: 0.14, type: 'sine', volume: 0.1, attack: 0.008 });
        this.playTone({ freq: 1020, endFreq: 420, duration: 0.11, type: 'sine', volume: 0.05, delay: 0.018, attack: 0.008 });
        break;
      case 'arcane':
        this.playTone({ freq: 380, endFreq: 620, duration: 0.13, type: 'sine', volume: 0.095, attack: 0.009 });
        this.playTone({ freq: 760, endFreq: 310, duration: 0.12, type: 'triangle', volume: 0.055, delay: 0.02, attack: 0.009 });
        break;
      default:
        this.playTone({ freq: 440, endFreq: 145, duration: 0.14, type: 'sine', volume: 0.11, attack: 0.008 });
        this.playTone({ freq: 880, endFreq: 310, duration: 0.1, type: 'triangle', volume: 0.05, delay: 0.02, attack: 0.008 });
        break;
    }
  }

  playFootstep(biomeId = 'aethelgard') {
    const now = performance.now();
    if (now - (this.lastFootstepTime || 0) < 260) return;
    this.lastFootstepTime = now;

    if (biomeId === 'crystal') {
      this.playTone({ freq: 560 + Math.random() * 110, endFreq: 320, duration: 0.045, type: 'sine', volume: 0.02, attack: 0.009 });
    } else if (biomeId === 'swamp') {
      this.playTone({ freq: 110 + Math.random() * 20, endFreq: 68, duration: 0.065, type: 'triangle', volume: 0.024, attack: 0.01 });
    } else {
      this.playTone({ freq: 145 + Math.random() * 30, endFreq: 84, duration: 0.05, type: 'triangle', volume: 0.022, attack: 0.009 });
    }
  }

  playHordeWarning() {
    const now = performance.now();
    if (now - (this.lastHordeWarnTime || 0) < 1500) return;
    this.lastHordeWarnTime = now;

    [0, 0.24, 0.48].forEach((delay, idx) => {
      const base = 130.81 + idx * 14;
      this.playTone({ freq: base, endFreq: base * 0.86, duration: 0.22, type: 'sawtooth', volume: 0.11, delay, attack: 0.015 });
      this.playTone({ freq: base * 2, endFreq: base * 1.9, duration: 0.18, type: 'triangle', volume: 0.06, delay: delay + 0.02 });
    });
  }

  playPetLevelUp(level = 2) {
    const shift = 1 + Math.min(4, Math.max(0, level - 2)) * 0.08;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n * shift, endFreq: n * shift * 1.02, duration: 0.15, type: 'sine', volume: 0.1, delay: idx * 0.055 });
    });
  }

  playChestSpawn() {
    this.playTone({ freq: 587.33, endFreq: 880, duration: 0.16, type: 'sine', volume: 0.08 });
    this.playTone({ freq: 880, endFreq: 1174.66, duration: 0.2, type: 'triangle', volume: 0.07, delay: 0.07 });
  }

  playRadarPing(kind = 'horde') {
    const now = performance.now();
    this.lastRadarTimes ??= {};
    if (now - (this.lastRadarTimes[kind] || 0) < 900) return;
    this.lastRadarTimes[kind] = now;

    if (kind === 'boss') {
      this.playTone({ freq: 220, endFreq: 165, duration: 0.22, type: 'triangle', volume: 0.09, attack: 0.012 });
    } else if (kind === 'chest' || kind === 'cage') {
      this.playTone({ freq: kind === 'cage' ? 740 : 880, endFreq: kind === 'cage' ? 988 : 1174, duration: 0.12, type: 'sine', volume: 0.065 });
    } else {
      this.playTone({ freq: 440, endFreq: 660, duration: 0.14, type: 'sine', volume: 0.07 });
      this.playTone({ freq: 660, endFreq: 440, duration: 0.12, type: 'sine', volume: 0.045, delay: 0.12 });
    }
  }

  playWeaponCast(weaponId) {
    if (!weaponId) return;
    const id = String(weaponId).toLowerCase();
    const now = performance.now();
    // Global limiter avoids audio mud when 5 weapons fire rapidly
    if (now - (this.lastAnyWeaponSoundTime || 0) < 110) return;
    this.lastWeaponSoundTimes ??= {};
    const isContinuous =
      id.includes('ember') || id.includes('brasa') ||
      id.includes('blizzard') || id.includes('nevasca') ||
      id.includes('mist') || id.includes('nevoa') ||
      id.includes('still') || id.includes('zona');
    const minGap = isContinuous ? 520 : 380;
    if (now - (this.lastWeaponSoundTimes[id] || 0) < minGap) return;
    this.lastWeaponSoundTimes[id] = now;
    this.lastAnyWeaponSoundTime = now;

    if (id.includes('muralha') || id.includes('wall')) {
      this.playTone({ freq: 120, endFreq: 62, duration: 0.18, type: 'triangle', volume: 0.1 });
      return;
    }
    if (id.includes('sismico') || id.includes('seismic')) {
      this.playTone({ freq: 165, endFreq: 52, duration: 0.22, type: 'sawtooth', volume: 0.11 });
      return;
    }
    if (id.includes('brasa') || id.includes('ember')) {
      this.playTone({ freq: 260, endFreq: 160, duration: 0.11, type: 'sawtooth', volume: 0.06 });
      return;
    }
    if (id.includes('fenix') || id.includes('phoenix')) {
      this.playTone({ freq: 520, endFreq: 980, duration: 0.18, type: 'triangle', volume: 0.09 });
      return;
    }
    if (id.includes('jardim') || id.includes('garden')) {
      this.playTone({ freq: 880, endFreq: 1320, duration: 0.14, type: 'sine', volume: 0.08 });
      return;
    }
    if (id.includes('nevasca') || id.includes('sopro') || id.includes('blizzard') || id.includes('breath')) {
      this.playTone({ freq: 540, endFreq: 390, duration: 0.18, type: 'sine', volume: 0.065 });
      return;
    }
    if (id.includes('para_raio') || id.includes('rod')) {
      this.playTone({ freq: 680, endFreq: 1240, duration: 0.12, type: 'sawtooth', volume: 0.08 });
      return;
    }
    if (id.includes('trovao') || id.includes('thunder')) {
      this.playTone({ freq: 240, endFreq: 85, duration: 0.16, type: 'sawtooth', volume: 0.1 });
      return;
    }
    if (id.includes('raiz') || id.includes('root')) {
      this.playTone({ freq: 185, endFreq: 295, duration: 0.15, type: 'triangle', volume: 0.08 });
      return;
    }
    if (id.includes('matilha') || id.includes('pack') || id.includes('wolf') || id.includes('lobo')) {
      this.playTone({ freq: 310, endFreq: 480, duration: 0.2, type: 'triangle', volume: 0.09 });
      return;
    }
    if (id.includes('tornado')) {
      this.playTone({ freq: 340, endFreq: 560, duration: 0.19, type: 'sine', volume: 0.075 });
      return;
    }
    if (id.includes('corte') || id.includes('cut') || id.includes('slash')) {
      this.playTone({ freq: 920, endFreq: 280, duration: 0.08, type: 'sawtooth', volume: 0.07 });
      return;
    }
    if (id.includes('olho') || id.includes('eye')) {
      this.playTone({ freq: 420, endFreq: 220, duration: 0.14, type: 'sine', volume: 0.08 });
      return;
    }
    if (id.includes('portal') || id.includes('twin') || id.includes('gemeo')) {
      this.playTone({ freq: 240, endFreq: 660, duration: 0.18, type: 'sine', volume: 0.09 });
      return;
    }
    if (id.includes('aurora') || id.includes('dawn')) {
      this.playTone({ freq: 587.33, endFreq: 1174.66, duration: 0.2, type: 'triangle', volume: 0.1 });
      return;
    }
    if (id.includes('escudo') || id.includes('shield')) {
      this.playTone({ freq: 440, endFreq: 659.25, duration: 0.15, type: 'sine', volume: 0.09 });
      return;
    }
    if (id.includes('granada') || id.includes('grenade')) {
      this.playTone({ freq: 290, endFreq: 115, duration: 0.14, type: 'sawtooth', volume: 0.09 });
      return;
    }
    if (id.includes('nevoa') || id.includes('peste') || id.includes('mist') || id.includes('plague')) {
      this.playTone({ freq: 210, endFreq: 145, duration: 0.18, type: 'triangle', volume: 0.07 });
      return;
    }
    if (id.includes('eco') || id.includes('echo')) {
      this.playTone({ freq: 660, endFreq: 493.88, duration: 0.12, type: 'sine', volume: 0.08 });
      this.playTone({ freq: 660, endFreq: 493.88, duration: 0.12, type: 'sine', volume: 0.045, delay: 0.09 });
      return;
    }
    if (id.includes('still') || id.includes('zona') || id.includes('parada') || id.includes('stasis')) {
      this.playTone({ freq: 480, endFreq: 180, duration: 0.24, type: 'sine', volume: 0.09 });
      this.playTone({ freq: 240, endFreq: 120, duration: 0.26, type: 'triangle', volume: 0.07, delay: 0.04 });
      return;
    }
    this.playTone({ freq: 390, endFreq: 520, duration: 0.1, type: 'triangle', volume: 0.065 });
  }

  playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, endFreq: n * 1.02, duration: 0.18, type: 'triangle', volume: 0.14, delay: idx * 0.07 });
    });
  }

  playBossSpawn() {
    this.playTone({ freq: 140, endFreq: 65, duration: 0.65, type: 'sawtooth', volume: 0.20 });
    this.playTone({ freq: 98, endFreq: 49, duration: 0.75, type: 'square', volume: 0.15, delay: 0.15 });
  }

  playChestBreak() {
    this.playTone({ freq: 480, endFreq: 960, duration: 0.15, type: 'triangle', volume: 0.15 });
    this.playTone({ freq: 720, endFreq: 1240, duration: 0.22, type: 'sine', volume: 0.15, delay: 0.08 });
  }

  playButtonClick() {
    this.playTone({ freq: 480, endFreq: 320, duration: 0.05, type: 'sine', volume: 0.09 });
  }

  playMenuMove() {
    const now = performance.now();
    if (now - (this.lastMenuMoveTime || 0) < 70) return;
    this.lastMenuMoveTime = now;
    this.playTone({ freq: 520, endFreq: 620, duration: 0.035, type: 'sine', volume: 0.038, attack: 0.006 });
  }

  playTalentBuy() {
    this.playTone({ freq: 523.25, endFreq: 659.25, duration: 0.12, type: 'triangle', volume: 0.1, attack: 0.01 });
    this.playTone({ freq: 783.99, endFreq: 1046.5, duration: 0.18, type: 'sine', volume: 0.09, delay: 0.06, attack: 0.01 });
  }

  playMageUnlock() {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, idx) => {
      this.playTone({ freq, endFreq: freq * 1.01, duration: 0.22, type: 'triangle', volume: 0.11, delay: idx * 0.065, attack: 0.012 });
    });
  }

  playLowHpPulse() {
    const now = performance.now();
    if (now - (this.lastLowHpTime || 0) < 2200) return;
    this.lastLowHpTime = now;
    this.playTone({ freq: 92, endFreq: 72, duration: 0.18, type: 'sine', volume: 0.075, attack: 0.02 });
    this.playTone({ freq: 86, endFreq: 66, duration: 0.2, type: 'sine', volume: 0.055, delay: 0.18, attack: 0.02 });
  }

  playRewind() {
    // Efeito sonoro reverso/ascendente para a passiva Rebobinar do Chronos
    const notes = [330, 440, 587.33, 880, 1174.66];
    notes.forEach((freq, idx) => {
      this.playTone({ freq: freq * 0.85, endFreq: freq * 1.15, duration: 0.14, type: 'sine', volume: 0.095, delay: idx * 0.05, attack: 0.01 });
    });
  }

  playVictoryFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    this.playTone({ freq: 261.63, endFreq: 261.63, duration: 0.72, type: 'sine', volume: 0.11, attack: 0.025 });
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, endFreq: n * 1.01, duration: 0.3, type: 'triangle', volume: 0.15, delay: idx * 0.09, attack: 0.014 });
    });
  }

  playNewRecord() {
    const now = performance.now();
    if (now - (this.lastNewRecordTime || 0) < 600) return;
    this.lastNewRecordTime = now;
    const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
    this.playTone({ freq: 293.66, endFreq: 293.66, duration: 0.55, type: 'sine', volume: 0.09, attack: 0.02 });
    notes.forEach((freq, idx) => {
      this.playTone({ freq, endFreq: freq * 1.01, duration: 0.22, type: 'sine', volume: 0.11, delay: idx * 0.065, attack: 0.012 });
    });
  }

  playEvolution(isFusion = false) {
    const now = performance.now();
    if (now - (this.lastEvolutionTime || 0) < 350) return;
    this.lastEvolutionTime = now;
    const notes = isFusion
      ? [392.0, 493.88, 587.33, 783.99, 1046.5, 1318.5]
      : [392.0, 523.25, 659.25, 783.99];
    this.playTone({ freq: 196.0, endFreq: isFusion ? 392.0 : 261.63, duration: 0.36, type: 'sine', volume: 0.1, attack: 0.018 });
    notes.forEach((freq, idx) => {
      this.playTone({
        freq,
        endFreq: freq * 1.02,
        duration: isFusion ? 0.24 : 0.18,
        type: idx % 2 === 0 ? 'triangle' : 'sine',
        volume: isFusion ? 0.12 : 0.105,
        delay: idx * 0.055,
        attack: 0.012
      });
    });
  }

  playShrineHeal() {
    const now = performance.now();
    if (now - (this.lastHealSoundTime || 0) < 400) return;
    this.lastHealSoundTime = now;
    [440.0, 554.37, 659.25, 880.0].forEach((freq, idx) => {
      this.playTone({ freq, endFreq: freq * 1.01, duration: 0.24, type: 'sine', volume: 0.085, delay: idx * 0.055, attack: 0.018 });
    });
  }

  playGrimoireOpen() {
    const now = performance.now();
    if (now - (this.lastGrimoireSoundTime || 0) < 300) return;
    this.lastGrimoireSoundTime = now;
    this.playTone({ freq: 392.0, endFreq: 440.0, duration: 0.14, type: 'sine', volume: 0.065, attack: 0.015 });
    this.playTone({ freq: 587.33, endFreq: 659.25, duration: 0.18, type: 'triangle', volume: 0.055, delay: 0.05, attack: 0.015 });
  }

  playEclipseWarning() {
    const now = performance.now();
    if (now - (this.lastEclipseWarnTime || 0) < 1500) return;
    this.lastEclipseWarnTime = now;
    // Badalada grave e mística anunciando o minuto 12:00 (Tríade se aproxima)
    this.playTone({ freq: 146.83, endFreq: 138.59, duration: 0.72, type: 'sine', volume: 0.13, attack: 0.025 });
    this.playTone({ freq: 220.0, endFreq: 207.65, duration: 0.56, type: 'triangle', volume: 0.085, delay: 0.04, attack: 0.02 });
    this.playTone({ freq: 440.0, endFreq: 415.3, duration: 0.42, type: 'sine', volume: 0.05, delay: 0.1, attack: 0.02 });
  }

  playCardSelect() {
    const now = performance.now();
    if (now - (this.lastCardSelectTime || 0) < 120) return;
    this.lastCardSelectTime = now;
    this.playTone({ freq: 587.33, endFreq: 659.25, duration: 0.09, type: 'sine', volume: 0.085, attack: 0.008 });
    this.playTone({ freq: 880.0, endFreq: 1046.5, duration: 0.11, type: 'triangle', volume: 0.065, delay: 0.035, attack: 0.008 });
  }

  playChestOpen() {
    const now = performance.now();
    if (now - (this.lastChestOpenTime || 0) < 350) return;
    this.lastChestOpenTime = now;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      this.playTone({
        freq,
        endFreq: freq * 1.02,
        duration: 0.16,
        type: idx % 2 === 0 ? 'triangle' : 'sine',
        volume: 0.1,
        delay: idx * 0.05,
        attack: 0.01
      });
    });
  }

  playReroll() {
    const now = performance.now();
    if (now - (this.lastRerollTime || 0) < 160) return;
    this.lastRerollTime = now;
    [659.25, 523.25, 587.33, 783.99].forEach((freq, idx) => {
      this.playTone({ freq, endFreq: freq * 1.03, duration: 0.075, type: 'sine', volume: 0.075, delay: idx * 0.032, attack: 0.008 });
    });
  }

  playPassiveReady() {
    const now = performance.now();
    if (now - (this.lastPassiveReadyTime || 0) < 1200) return;
    this.lastPassiveReadyTime = now;
    this.playTone({ freq: 698.46, endFreq: 783.99, duration: 0.12, type: 'sine', volume: 0.055, attack: 0.012 });
    this.playTone({ freq: 1046.5, endFreq: 1174.66, duration: 0.14, type: 'sine', volume: 0.045, delay: 0.055, attack: 0.012 });
  }

  playPauseToggle(paused = true) {
    const now = performance.now();
    if (now - (this.lastPauseSoundTime || 0) < 150) return;
    this.lastPauseSoundTime = now;
    const [a, b] = paused ? [523.25, 392.0] : [392.0, 523.25];
    this.playTone({ freq: a, endFreq: a, duration: 0.07, type: 'sine', volume: 0.065, attack: 0.01 });
    this.playTone({ freq: b, endFreq: b, duration: 0.09, type: 'sine', volume: 0.055, delay: 0.04, attack: 0.01 });
  }

  playCodeCopy() {
    const now = performance.now();
    if (now - (this.lastCopySoundTime || 0) < 200) return;
    this.lastCopySoundTime = now;
    this.playTone({ freq: 783.99, endFreq: 880.0, duration: 0.07, type: 'sine', volume: 0.07, attack: 0.008 });
    this.playTone({ freq: 1046.5, endFreq: 1174.66, duration: 0.09, type: 'triangle', volume: 0.055, delay: 0.045, attack: 0.008 });
  }

  playSuperGem() {
    const now = performance.now();
    if (now - (this.lastSuperGemTime || 0) < 220) return;
    this.lastSuperGemTime = now;
    [659.25, 880.0, 1174.66, 1567.98].forEach((freq, idx) => {
      this.playTone({ freq, endFreq: freq * 1.03, duration: 0.13, type: 'sine', volume: 0.085, delay: idx * 0.036, attack: 0.01 });
    });
  }

  playGoldBurst() {
    const now = performance.now();
    if (now - (this.lastGoldBurstTime || 0) < 250) return;
    this.lastGoldBurstTime = now;
    [987.77, 1318.5, 1567.98].forEach((freq, idx) => {
      this.playTone({
        freq,
        endFreq: freq * 1.02,
        duration: 0.11,
        type: idx === 1 ? 'triangle' : 'sine',
        volume: 0.08,
        delay: idx * 0.04,
        attack: 0.008
      });
    });
  }

  playBossPhaseShift() {
    this.playTone({ freq: 110, endFreq: 220, duration: 0.35, type: 'sawtooth', volume: 0.14, attack: 0.015 });
    this.playTone({ freq: 220, endFreq: 82.41, duration: 0.5, type: 'triangle', volume: 0.12, delay: 0.18, attack: 0.015 });
  }

  playBossDefeated() {
    // Acorde triunfal curto ao derrubar um Arconte (separado da fanfarra final)
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      this.playTone({ freq, endFreq: freq * 1.01, duration: 0.24, type: 'triangle', volume: 0.12, delay: idx * 0.075, attack: 0.012 });
    });
    this.playTone({ freq: 196.0, endFreq: 196.0, duration: 0.45, type: 'sine', volume: 0.1, delay: 0.02, attack: 0.02 });
  }

  playTriadFormShift(phase = 2) {
    const base = phase >= 3 ? 146.83 : 123.47;
    this.playTone({ freq: base * 0.5, endFreq: base * 0.45, duration: 0.52, type: 'sine', volume: 0.13, attack: 0.02 });
    [1, 1.25, 1.5, 2].forEach((mult, idx) => {
      this.playTone({
        freq: base * mult,
        endFreq: base * mult * 1.04,
        duration: 0.26,
        type: 'triangle',
        volume: 0.09,
        delay: 0.08 + idx * 0.07,
        attack: 0.014
      });
    });
  }

  playBossTelegraph() {
    this.playTone({ freq: 240, endFreq: 420, duration: 0.16, type: 'triangle', volume: 0.11 });
  }

  playBossExposed() {
    this.playTone({ freq: 740, endFreq: 1174.66, duration: 0.22, type: 'sine', volume: 0.14 });
  }

  playSupremeCast(supremeId) {
    const now = performance.now();
    this.lastSupremeSoundTimes ??= {};
    if (now - (this.lastSupremeSoundTimes[supremeId] || 0) < 280) return;
    this.lastSupremeSoundTimes[supremeId] = now;

    if (supremeId.includes('volcanic') || supremeId.includes('cataclysm') || supremeId.includes('ancestors')) {
      this.playTone({ freq: 150, endFreq: 68, duration: 0.16, type: 'sawtooth', volume: 0.11 });
      this.playTone({ freq: 310, endFreq: 190, duration: 0.12, type: 'triangle', volume: 0.08, delay: 0.03 });
    } else if (supremeId.includes('sun') || supremeId.includes('solar') || supremeId.includes('golden')) {
      this.playTone({ freq: 520, endFreq: 880, duration: 0.15, type: 'triangle', volume: 0.1 });
      this.playTone({ freq: 780, endFreq: 1120, duration: 0.13, type: 'sine', volume: 0.08, delay: 0.04 });
    } else if (supremeId.includes('zero') || supremeId.includes('blizzard') || supremeId.includes('cyclone')) {
      this.playTone({ freq: 880, endFreq: 1480, duration: 0.14, type: 'sine', volume: 0.09 });
      this.playTone({ freq: 660, endFreq: 990, duration: 0.12, type: 'triangle', volume: 0.07, delay: 0.03 });
    } else if (supremeId.includes('thor') || supremeId.includes('plasma') || supremeId.includes('deluge')) {
      this.playTone({ freq: 440, endFreq: 980, duration: 0.12, type: 'sawtooth', volume: 0.09 });
      this.playTone({ freq: 720, endFreq: 320, duration: 0.14, type: 'square', volume: 0.06, delay: 0.03 });
    } else if (supremeId.includes('forest') || supremeId.includes('gaia')) {
      this.playTone({ freq: 330, endFreq: 554, duration: 0.15, type: 'triangle', volume: 0.09 });
    } else {
      // Void / Paradox / Spacetime
      this.playTone({ freq: 290, endFreq: 620, duration: 0.18, type: 'sine', volume: 0.1 });
      this.playTone({ freq: 580, endFreq: 240, duration: 0.16, type: 'triangle', volume: 0.08, delay: 0.04 });
    }
  }

  startMusic() {
    this.musicPaused = false;
    if (this.musicTimer) return;
    this.musicStep = 0;
    this.scheduleNextMusicBeat();
  }

  stopMusic() {
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicTheme = 'normal';
    this.musicIntensity = 0;
  }

  setMusicPaused(paused) {
    this.musicPaused = Boolean(paused);
  }

  setMusicIntensity(intensity) {
    this.musicIntensity = Math.min(1, Math.max(0, Number(intensity) || 0));
  }

  setBossTheme(theme = 'normal') {
    this.musicTheme = theme || 'normal';
  }

  setBiomeTheme(biomeId = 'aethelgard') {
    this.biomeTheme = biomeId || 'aethelgard';
  }

  playBiomeTransition(biomeId = 'aethelgard') {
    const chords = {
      aethelgard: [293.66, 349.23, 440.0],
      crystal: [369.99, 493.88, 739.99],
      swamp: [196.0, 207.65, 293.66]
    };
    const notes = chords[biomeId] || chords.aethelgard;
    notes.forEach((freq, idx) => {
      this.playTone({
        freq,
        endFreq: freq * 1.02,
        duration: 0.28,
        type: biomeId === 'crystal' ? 'sine' : 'triangle',
        volume: 0.11,
        delay: idx * 0.08
      });
    });
  }

  scheduleNextMusicBeat() {
    const isBoss = this.musicTheme !== 'normal';
    const biomeTempoOffset = this.biomeTheme === 'crystal' ? -20 : (this.biomeTheme === 'swamp' ? 35 : 0);
    const baseMs = this.musicTheme === 'final'
      ? 210
      : (isBoss ? 240 : Math.max(195, Math.round(370 + biomeTempoOffset - this.musicIntensity * 130)));
    this.musicTimer = setTimeout(() => {
      if (!this.musicTimer) return;
      this.playMusicStep();
      this.scheduleNextMusicBeat();
    }, baseMs);
  }

  playMusicStep() {
    if (this.musicPaused || this.getMuted() || this.getVolume() <= 0) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    const step = this.musicStep++;
    const theme = this.musicTheme === 'normal' ? (this.biomeTheme || 'aethelgard') : this.musicTheme;

    // Dark-fantasy scales (Hz): 3 biomes + 4 boss themes
    const scales = {
      aethelgard: [146.83, 174.61, 220.0, 233.08, 293.66, 329.63, 349.23, 440.0],
      crystal: [185.0, 220.0, 246.94, 277.18, 369.99, 440.0, 493.88, 554.37],
      swamp: [130.81, 138.59, 174.61, 196.0, 207.65, 261.63, 277.18, 311.13],
      normal: [146.83, 174.61, 220.0, 233.08, 293.66, 329.63, 349.23, 440.0],
      boss: [130.81, 138.59, 164.81, 196.0, 207.65, 246.94, 261.63, 311.13],
      malakor: [110.0, 116.54, 146.83, 164.81, 220.0, 233.08, 293.66, 329.63],
      vorath: [123.47, 130.81, 155.56, 185.0, 196.0, 246.94, 261.63, 311.13],
      kryos: [164.81, 196.0, 220.0, 246.94, 329.63, 392.0, 440.0, 493.88],
      final: [110.0, 130.81, 146.83, 164.81, 196.0, 220.0, 261.63, 329.63]
    };
    const scale = scales[theme] || scales.aethelgard;
    const bassPattern = theme === 'swamp' ? [0, 1, 0, 3, 0, 1, 2, 0] : [0, 0, 2, 1, 0, 3, 2, 1];
    const leadPattern = theme === 'crystal' ? [4, 7, 5, 6, 7, 5, 4, 6] : [4, 5, 7, 5, 6, 4, 3, 5];

    // Layer 1: Bass pulse (always active)
    if (step % 2 === 0 || theme === 'final') {
      const bIdx = bassPattern[(step >> 1) % bassPattern.length];
      this.playTone({
        freq: scale[bIdx] * 0.5,
        duration: theme === 'swamp' ? 0.22 : 0.16,
        type: this.musicTheme === 'normal' ? (theme === 'swamp' ? 'sawtooth' : 'triangle') : 'sawtooth',
        volume: 0.042 + this.musicIntensity * 0.025
      });
    }

    // Layer 2: Biome/Boss arpeggio (kicks in above 15% intensity, in crystal/swamp, or during bosses)
    if (this.musicIntensity >= 0.15 || theme === 'crystal' || theme === 'swamp' || this.musicTheme !== 'normal') {
      const lIdx = leadPattern[step % leadPattern.length];
      this.playTone({
        freq: scale[lIdx] * (theme === 'crystal' ? 1.5 : 1.0),
        duration: theme === 'crystal' ? 0.18 : 0.13,
        type: theme === 'kryos' || theme === 'crystal' ? 'sine' : 'triangle',
        volume: 0.028 + this.musicIntensity * 0.026
      });
    }

    // Layer 3: High tension pulse (smooth triangle avoids square-wave ear fatigue over 5+ min)
    if ((this.musicIntensity >= 0.55 || theme === 'final') && step % 4 === 2) {
      this.playTone({
        freq: scale[7] * (theme === 'final' ? 1.5 : 1.0),
        endFreq: scale[4],
        duration: 0.13,
        type: 'triangle',
        volume: 0.018,
        attack: 0.014
      });
    }

    // Layer 4: Warm harmonic drone pad on downbeats (gives depth to each biome & boss)
    if (step % 8 === 0) {
      const fifth = scale[2] || scale[0] * 1.5;
      this.playTone({
        freq: scale[0],
        duration: 0.62,
        type: 'sine',
        volume: 0.032,
        attack: 0.08
      });
      this.playTone({
        freq: fifth,
        duration: 0.56,
        type: 'triangle',
        volume: 0.02,
        attack: 0.09
      });
    }
  }
}

export const soundManager = new SoundManager();
export default soundManager;
