import soundManager from '../systems/SoundManager.js';
import AnimationSystem from '../systems/AnimationSystem.js';
import { FINAL_BOSS_SEC } from '../systems/RunResult.js';

const BOSS_LABELS = {
  boss_final_triad: { title: 'Tríade do Eclipse', subtitle: 'O último chefe. Derrote-a para vencer.', color: '#fde047', theme: 'final' },
  boss_malakor_ash_titan: { title: 'Malakor', subtitle: 'Arconte da Cinza e Obsidiana', color: '#fb923c', theme: 'malakor' },
  boss_vorath_void_sovereign: { title: 'Vorath', subtitle: 'Soberano do Eclipse Abissal', color: '#c084fc', theme: 'vorath' },
  boss_kryos_eternal_winter: { title: 'Kryos', subtitle: 'Dragão do Inverno Eterno', color: '#38bdf8', theme: 'kryos' }
};

const FORM_COLORS = {
  boss_malakor_ash_titan: 0xf97316,
  boss_vorath_void_sovereign: 0xa855f7,
  boss_kryos_eternal_winter: 0x38bdf8
};

export class BossVfx {
  constructor(scene) {
    this.scene = scene;
    this.bannerTimer = null;
    this.activeTheme = 'normal';
    this.activeBiome = scene.biomes?.current?.id || 'aethelgard';
    this.ambientTick = 0;
    this.marks = new Set(); // desenhos de perigo no chão: somem junto com o chefe

    this.onBossFinal = (payload = {}) => this.handleBossFinal(payload);
    this.onBossPhase = (payload = {}) => this.handleBossPhase(payload);
    this.onBossTelegraph = (payload = {}) => this.handleBossTelegraph(payload);
    this.onBossZone = (payload = {}) => this.handleBossZone(payload);
    this.onBossWall = (payload = {}) => this.handleBossWall(payload);
    this.onBossExposed = (payload = {}) => this.handleBossExposed(payload);
    this.onBiomeChange = (payload = {}) => this.handleBiomeChange(payload);
    this.onRunEnded = (payload = {}) => this.handleRunEnded(payload);

    scene.events.on('boss:final', this.onBossFinal);
    scene.events.on('boss:phase', this.onBossPhase);
    scene.events.on('boss:telegraph', this.onBossTelegraph);
    scene.events.on('boss:zone', this.onBossZone);
    scene.events.on('boss:wall', this.onBossWall);
    scene.events.on('boss:exposed', this.onBossExposed);
    scene.events.on('biome:change', this.onBiomeChange);
    scene.events.on('run:ended', this.onRunEnded);

    soundManager.setBiomeTheme(this.activeBiome);
    soundManager.setBossTheme('normal');
    soundManager.startMusic();
  }

  update() {
    if (!this.scene) return;
    if (this.marks.size && !this.scene.spawnSystem?.getActiveBoss()) this.clearMarks();
    const paused = Boolean(
      this.scene.isPausedManually ||
      this.scene.isPausedByLevelUp ||
      this.scene.isPausedByDebug ||
      this.scene.isGameOver
    );
    soundManager.setMusicPaused(paused);
    if (paused) return;

    const runSec = Number(this.scene.runSeconds) || 0;
    const intensity = Math.min(1, Math.max(0, runSec / FINAL_BOSS_SEC));
    soundManager.setMusicIntensity(intensity);

    const boss = this.scene.spawnSystem?.getActiveBoss();
    if (boss && !boss.isDead) {
      const id = boss.typeData?.id || '';
      const targetTheme = boss.isFinalBoss
        ? 'final'
        : (BOSS_LABELS[id]?.theme || 'boss');
      if (this.activeTheme !== targetTheme) {
        this.activeTheme = targetTheme;
        soundManager.setBossTheme(targetTheme);
      }
    } else if (this.activeTheme !== 'normal') {
      this.activeTheme = 'normal';
      soundManager.setBossTheme('normal');
    }

    // Subtle biome ambient particles (throttled, zero setTimeout)
    this.ambientTick += 1;
    if (this.ambientTick % 24 === 0 && this.scene.player?.sprite?.active && this.scene.add && this.scene.tweens) {
      const px = this.scene.player.sprite.x + (Math.random() - 0.5) * 640;
      const py = this.scene.player.sprite.y + (Math.random() - 0.5) * 420;
      const col = this.activeBiome === 'crystal' ? 0x7dd3fc : (this.activeBiome === 'swamp' ? 0x84cc16 : 0xfbbf24);
      const alpha = this.scene.combatSystem?.getVfxAlpha?.(0.32) ?? 0.32;
      const mote = this.scene.add.circle(px, py, this.activeBiome === 'crystal' ? 2.5 : 3, col, alpha).setDepth(7);
      this.scene.tweens.add({
        targets: mote,
        y: py - (this.activeBiome === 'swamp' ? 26 : 16),
        x: px + (Math.random() - 0.5) * 20,
        alpha: 0,
        duration: 950,
        onComplete: () => mote.destroy()
      });
    }
  }

  handleBiomeChange({ biomeId = 'aethelgard' }) {
    this.activeBiome = biomeId;
    soundManager.setBiomeTheme(biomeId);
    soundManager.playBiomeTransition(biomeId);
  }

  mark(node) {
    this.marks.add(node);
    node.once('destroy', () => this.marks.delete(node));
    return node;
  }

  clearMarks() {
    for (const node of [...this.marks]) {
      this.scene.tweens.killTweensOf(node);
      node.destroy();
    }
  }

  showIntroBanner(title, subtitle, accentColor = '#fde047', durationMs = 2600) {
    const el = document.getElementById('boss-intro-banner');
    if (!el || !this.scene?.time) return;

    const titleEl = el.querySelector('.boss-intro-title');
    const subEl = el.querySelector('.boss-intro-sub');
    if (titleEl) {
      titleEl.textContent = title;
      titleEl.style.color = accentColor;
    }
    if (subEl) subEl.textContent = subtitle;
    el.classList.remove('hidden');

    if (this.bannerTimer) {
      this.bannerTimer.remove(false);
    }
    this.bannerTimer = this.scene.time.delayedCall(durationMs, () => {
      el.classList.add('hidden');
      this.bannerTimer = null;
    });
  }

  spawnShockwave(x, y, color = 0xfde047, maxRadius = 150, durationMs = 460) {
    if (!this.scene?.add || !this.scene?.tweens) return;
    const ring = this.scene.add.circle(x, y, 16, color, 0.14).setStrokeStyle(3, color, 0.9).setDepth(21);
    this.scene.tweens.add({
      targets: ring,
      scale: maxRadius / 16,
      alpha: 0,
      duration: durationMs,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy()
    });
  }

  handleBossFinal({ bossId = 'boss_final_triad' }) {
    const meta = BOSS_LABELS[bossId] || BOSS_LABELS.boss_final_triad;
    this.activeTheme = 'final';
    soundManager.setBossTheme('final');
    soundManager.playBossSpawn();
    this.showIntroBanner(meta.title, meta.subtitle, meta.color, 3000);

    const boss = this.scene.spawnSystem?.getActiveBoss();
    const bx = boss?.sprite?.x ?? this.scene.player?.sprite?.x ?? 0;
    const by = boss?.sprite?.y ?? this.scene.player?.sprite?.y ?? 0;
    this.spawnShockwave(bx, by, 0xfde047, 220, 620);
    this.scene.cameras?.main?.shake(280, 0.008);
  }

  handleBossPhase({ bossId, phase = 2, formId }) {
    soundManager.playBossPhaseShift();
    const boss = this.scene.spawnSystem?.getActiveBoss();
    const bx = boss?.sprite?.x ?? this.scene.player?.sprite?.x ?? 0;
    const by = boss?.sprite?.y ?? this.scene.player?.sprite?.y ?? 0;
    const color = FORM_COLORS[formId] || FORM_COLORS[bossId] || 0xf43f5e;

    this.spawnShockwave(bx, by, color, 185, 520);
    this.scene.cameras?.main?.shake(220, 0.006);

    if (formId) {
      const formLabel = BOSS_LABELS[formId]?.title || formId;
      this.showIntroBanner(`Forma de ${formLabel}`, `A Tríade do Eclipse mudou: forma ${phase} de 3`, '#fde047', 2200);
    } else {
      const meta = BOSS_LABELS[bossId];
      this.showIntroBanner(
        `${meta?.title || 'O chefe'} em fúria`,
        'Mais rápido e mais forte até o fim',
        meta?.color || '#f43f5e',
        2000
      );
    }
  }

  handleBossTelegraph({ attackId, shape = 'circle', x, y, radius = 70, angle = 0, length = 220, width = 36, durationMs = 700 }) {
    soundManager.playBossTelegraph();
    const boss = this.scene?.spawnSystem?.getActiveBoss();
    if (boss?.sprite?.active) {
      AnimationSystem.holdWindup(boss.sprite, this.scene.gameTimeMs + durationMs - 60);
      this.scene.time.delayedCall(Math.max(0, durationMs - 80), () => {
        if (boss.sprite?.active) AnimationSystem.playCastAnimation(boss.sprite);
      });
    }
    if (!this.scene?.add || !this.scene?.tweens || typeof x !== 'number' || typeof y !== 'number') return;

    const color = attackId === 'hail' || attackId === 'charge' || attackId === 'wall'
      ? 0x38bdf8
      : (attackId === 'singularity' || attackId === 'eclipse' || attackId === 'step' ? 0xc084fc : 0xf97316);

    if (shape === 'line' || shape === 'lane' || shape === 'rect') {
      const rect = this.scene.add
        .rectangle(x, y, length, width, color, 0.08)
        .setOrigin(0, 0.5) // a faixa começa no chefe
        .setStrokeStyle(1.8, color, 0.55)
        .setRotation(angle)
        .setDepth(6);
      this.mark(rect);
      this.scene.tweens.add({
        targets: rect,
        alpha: 0,
        duration: Math.max(180, durationMs),
        onComplete: () => rect.destroy()
      });
    } else {
      const ring = this.scene.add
        .circle(x, y, Math.max(14, radius), color, 0.05)
        .setStrokeStyle(2, color, 0.65)
        .setDepth(6);
      this.mark(ring);
      this.scene.tweens.add({
        targets: ring,
        scale: 1.08,
        alpha: 0,
        duration: Math.max(180, durationMs),
        onComplete: () => ring.destroy()
      });
    }
  }

  handleBossZone({ x, y, radius = 80, durationMs = 3000 }) {
    if (!this.scene?.add || !this.scene?.tweens || typeof x !== 'number' || typeof y !== 'number') return;
    const ember = this.scene.add
      .circle(x, y, Math.max(18, radius), 0xf97316, 0.12)
      .setStrokeStyle(2, 0xfbbf24, 0.5)
      .setDepth(5);
    this.mark(ember);
    this.scene.tweens.add({
      targets: ember,
      alpha: 0.22,
      yoyo: true,
      repeat: Math.max(1, Math.floor(durationMs / 400)),
      duration: 200
    });
    this.scene.time.delayedCall(Math.max(250, durationMs), () => {
      if (ember.active) ember.destroy();
    });
  }

  handleBossWall({ x, y, angle = 0, durationMs = 3500 }) {
    if (!this.scene?.add || !this.scene?.tweens || typeof x !== 'number' || typeof y !== 'number') return;
    const glow = this.scene.add
      .rectangle(x, y, 26, 296, 0x38bdf8, 0.18) // a muralha cruza a linha até o jogador
      .setStrokeStyle(2, 0xe0f2fe, 0.8)
      .setRotation(angle)
      .setDepth(13);
    this.mark(glow);
    this.scene.tweens.add({
      targets: glow,
      scaleX: { from: 0.2, to: 1 },
      duration: 180,
      ease: 'Back.easeOut'
    });
    this.scene.time.delayedCall(Math.max(250, durationMs), () => {
      if (glow.active) glow.destroy();
    });
  }

  handleBossExposed({ durationMs = 2000 }) {
    soundManager.playBossExposed();
    const boss = this.scene.spawnSystem?.getActiveBoss();
    if (!boss?.sprite?.active || !this.scene?.add || !this.scene?.tweens) return;
    const halo = this.scene.add
      .circle(boss.sprite.x, boss.sprite.y, 54, 0xfde047, 0.14)
      .setStrokeStyle(2.5, 0xfde047, 0.9)
      .setDepth(21);
    this.scene.tweens.add({
      targets: halo,
      scale: 1.25,
      alpha: 0,
      duration: Math.min(800, Math.max(250, durationMs)),
      onComplete: () => halo.destroy()
    });
  }

  handleRunEnded(payload) {
    soundManager.stopMusic();
    if (payload?.result?.victory) {
      soundManager.playVictoryFanfare();
    }
    window.dispatchEvent(new CustomEvent('habey:run-ended', { detail: payload }));
  }

  destroy() {
    if (this.bannerTimer) {
      this.bannerTimer.remove(false);
      this.bannerTimer = null;
    }
    const el = document.getElementById('boss-intro-banner');
    if (el) el.classList.add('hidden');

    if (this.scene?.events) {
      this.scene.events.off('boss:final', this.onBossFinal);
      this.scene.events.off('boss:phase', this.onBossPhase);
      this.scene.events.off('boss:telegraph', this.onBossTelegraph);
      this.scene.events.off('boss:zone', this.onBossZone);
      this.scene.events.off('boss:wall', this.onBossWall);
      this.scene.events.off('boss:exposed', this.onBossExposed);
      this.scene.events.off('biome:change', this.onBiomeChange);
      this.scene.events.off('run:ended', this.onRunEnded);
    }
    soundManager.stopMusic();
  }
}

export default BossVfx;
