import Phaser from 'phaser';
import Player from '../entities/Player.js';
import GemManager from '../entities/GemManager.js';
import CombatSystem from '../systems/CombatSystem.js';
import SpawnSystem from '../systems/SpawnSystem.js';
import uiManager from '../ui/UIManager.js';
import inputNavigator from '../ui/InputNavigator.js';
import DebugPanel from '../ui/DebugPanel.js';
import saveManager from '../systems/SaveManager.js';
import soundManager from '../systems/SoundManager.js';
import LightingSystem from '../systems/LightingSystem.js';
import FloatingTextSystem from '../systems/FloatingTextSystem.js';
import ImpactFx, { reducedMotion } from '../vfx/ImpactFx.js';
import AnimationSystem from '../systems/AnimationSystem.js';
import AreaFx from '../vfx/AreaFx.js';
import RunRandom from '../systems/RunRandom.js';
import StorySystem from '../systems/StorySystem.js';
import BiomeSystem from '../systems/BiomeSystem.js';
import { DECOR_FRAMES } from '../config/biomesData.js';
import { computeScore, ECLIPSE_SEC, FINAL_BOSS_SEC, getDailyChallenge, getTodayKey } from '../systems/RunResult.js';

const LOOK_AHEAD = 60;
const FALL_MS = 1000;

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this.daily = data?.daily ? getDailyChallenge() : null;
    this.selectedCharacterId =
      this.daily?.characterId || data?.characterId || saveManager.getSelectedCharacterId() || 'petrus';
    this.rng = new RunRandom(this.daily?.seed);
    this.runDateKey = this.daily?.dateKey || getTodayKey();
    this.levelUpsDone = 0;
    this.isVictory = false;
    this.runSeconds = 0;
    this.gameTimeMs = 0; // Relógio de combate: só avança com a partida rodando
    this.isZoeira = false;
    this.isTimerLockedByBoss = false;
    this.isPausedByDebug = false;
    this.isPausedByLevelUp = false;
    this.isPausedManually = false;
    this.isGameOver = false;
    this.pendingLevelUps = 0;
    this.enemiesFrozenUntil = 0;
    this.joystickVec = { x: 0, y: 0 };
    this.hudTickTimer = 0;
  }

  create() {
    window.__HABEY_SCENE__ = this;

    const menuScreen = document.getElementById('menu-screen');
    const hudScreen = document.getElementById('hud-screen');
    const levelupModal = document.getElementById('levelup-modal');
    const debugModal = document.getElementById('debug-modal');
    const gameoverModal = document.getElementById('gameover-modal');

    if (menuScreen) menuScreen.classList.add('hidden');
    if (hudScreen) hudScreen.classList.remove('hidden');
    if (levelupModal) levelupModal.classList.add('hidden');
    if (debugModal) debugModal.classList.add('hidden');
    if (gameoverModal) gameoverModal.classList.add('hidden');

    // Infinite non-blocking Arcane Floor TileSprite
    const { width, height } = this.scale;
    this.floorTile = this.add
      .tileSprite(0, 0, width * 2, height * 2, 'arcane_floor')
      .setScrollFactor(0)
      .setDepth(0);

    // Non-colliding background props (ancient runes, fissures, low vegetation)
    this.groundProps = [];
    this.plants = [];
    this.weather = {};
    this.initGroundProps();
    this.bossAtmosphereActive = false;
    this.bossWeatherParticles = [];

    // Core Gameplay Systems & Entities
    this.impactFx = new ImpactFx(this);
    this.areaFx = new AreaFx(this);
    this.events.on('horde:warning', (payload) => {
      this.uiManager?.onHordeWarning(payload);
      this.story?.remark('horde');
    });
    this.player = new Player(this, 0, 0, this.selectedCharacterId);
    this.gemManager = new GemManager(this);
    this.combatSystem = new CombatSystem(this);
    this.spawnSystem = new SpawnSystem(this);
    this.spawnSystem.initStarterPets(this.player);

    this.cameras.main.startFollow(this.player.sprite, true, 0.12, 0.12);
    this.lookAhead = reducedMotion() ? 0 : LOOK_AHEAD;
    this.fitCamera();

    // Systems & Effects
    this.floatingTextSystem = new FloatingTextSystem(this);
    this.lightingSystem = new LightingSystem(this);

    // UI & Debug Panel
    this.uiManager = uiManager;
    uiManager.setGameScene(this);
    uiManager.clearBanners();
    this.debugPanel = new DebugPanel(this);
    this.biomes = new BiomeSystem(this);
    this.story = new StorySystem(this);

    // Spawn 1 initial Chest & 1 Pet Cage at moderate distance so edge arrows are immediately visible
    this.spawnSystem.createTreasureChest(520, -340);
    this.spawnSystem.createPetCage(-540, 320);

    this.setupInputs();
    this.syncPause();
    uiManager.setZoeira(false);
    this.onResizeBound = (size) => this.handleResize(size.width, size.height);
    this.scale.on('resize', this.onResizeBound);
    this.setBossAtmosphere(false, false);
    uiManager.updateHud();
    if (this.daily) {
      uiManager.showBanner(`Desafio do Dia com ${this.player.characterData.name.split(',')[0]}, sem talentos`, '#38bdf8');
    }

    // Global Restart / Return to Menu listeners
    this.onRestartBound = () => {
      this.cleanupListeners();
      this.combatSystem?.heroSkills.flushGold();
      saveManager.endSandbox();
      this.scene.restart({ characterId: saveManager.getSelectedCharacterId(), daily: Boolean(this.daily) });
    };
    this.onReturnMenuBound = () => {
      this.cleanupListeners();
      this.combatSystem?.heroSkills.flushGold();
      if (saveManager.endSandbox()) uiManager.renderMainMenu();
      this.scene.start('MenuScene');
    };
    window.addEventListener('habey:start-run', this.onRestartBound);
    window.addEventListener('habey:return-menu', this.onReturnMenuBound);
    this.events.once('shutdown', () => this.destroySystems());
    this.events.once('destroy', () => this.destroySystems());
  }

  initGroundProps() {
    this.initEmittersAndDecalPool();
    this.torches = [];
    for (let i = 0; i < 60; i++) {
      const px = (Math.random() - 0.5) * 2200;
      const py = (Math.random() - 0.5) * 1800;
      const isTorch = i % 5 === 0;
      const node = isTorch
        ? this.add.sprite(px, py, 'biome_torch').play({ key: 'torch_burn', startFrame: i % 4 })
        : this.add.image(px, py, 'decor_aethelgard', i % DECOR_FRAMES).setOrigin(0.5, 0.9).setFlipX(i % 2 === 0);
      if (isTorch) this.torches.push({ x: px, y: py, node, seed: Math.random() * 10 });
      this.groundProps.push(node.setDepth(1));
    }
    this.landmarks = [[620, -470], [-900, 760], [-420, -1250], [1300, 350], [-1000, -450]].map(([x, y], i) => this.add.image(x, y, 'landmark_aethelgard', i).setOrigin(0.5, 0.88).setDepth(2));
  }

  /** Cada bioma tem os próprios enfeites de chão, plantas que balançam e clima. */
  setDecor({ id, decorKey, landmarkKey, sway }) {
    this.plants = [];
    for (const node of this.groundProps) {
      if (!node.texture.key.startsWith('decor_')) continue;
      node.setTexture(decorKey, node.frame.name).setRotation(0);
      if (sway.includes(Number(node.frame.name))) this.plants.push(node);
    }
    for (const node of this.landmarks) node.setTexture(landmarkKey, node.frame.name);
    for (const [biome, emitter] of Object.entries(this.weather)) {
      emitter.startFollow(this.player.sprite).emitting = biome === id;
    }
  }

  /** Telas maiores mostram a mesma área com personagens maiores, em vez de encolher tudo. */
  fitCamera() {
    const { width, height } = this.scale;
    this.cameras.main.setZoom(1.18 * Math.max(1, Math.min(width / 1280, height / 720)));
  }

  /** Mostra um pouco mais do lado para onde o mago vai, no mesmo ritmo em qualquer taxa de quadros. */
  updateCamera(deltaMs) {
    const cam = this.cameras.main;
    cam.setLerp(1 - Math.exp(-deltaMs / 130));
    const { moveVel, moveSpeed } = this.player;
    const ease = 1 - Math.exp(-deltaMs / 420);
    const reach = this.lookAhead / Math.max(moveSpeed, Math.hypot(moveVel.x, moveVel.y));
    const { x, y } = cam.followOffset;
    cam.setFollowOffset(x + (-moveVel.x * reach - x) * ease, y + (-moveVel.y * reach - y) * ease);
  }

  initEmittersAndDecalPool() {
    // 1. Pre-allocated Decal Pool to eliminate dynamic GameObject churn
    this.decalPool = [];
    this.decalPoolIndex = 0;
    for (let i = 0; i < 32; i++) {
      const d = this.add.image(-9999, -9999, 'decal_splat').setAlpha(0).setDepth(0.8);
      this.decalPool.push(d);
    }

    // 2. Persistent GPU Particle Emitters for zero Garbage Collection (GC) pauses
    if (this.add.particles) {
      try {
        // Cinza que sobe, neve que cai, vaga-lumes que vagam: nascem em volta do mago e ficam no mundo
        const drift = (config) => this.add.particles(0, 0, 'particle_spark', {
          emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-620, -400, 1240, 800) },
          emitting: false,
          ...config
        }).setDepth(26);
        this.weather = {
          aethelgard: drift({ speedX: { min: 6, max: 26 }, speedY: { min: -34, max: -12 }, scale: { start: 0.95, end: 0.25 }, alpha: { start: 0.6, end: 0 }, lifespan: 2800, frequency: 95, tint: [0xffb347, 0xff7a3c, 0x9c8f80] }),
          crystal: drift({ speedX: { min: -26, max: -6 }, speedY: { min: 26, max: 58 }, scale: { min: 0.3, max: 0.85 }, alpha: { start: 0.7, end: 0 }, lifespan: 3600, frequency: 55, tint: [0xffffff, 0xbfe8ff] }),
          swamp: drift({ speed: { min: 5, max: 20 }, scale: { min: 0.7, max: 1.25 }, alpha: { values: [0, 0.95, 0.2, 0.95, 0] }, lifespan: 3400, frequency: 120, blendMode: 'ADD', tint: [0xd9ff6a, 0x8dffb0] })
        };

        this.bossAtmosphereEmitter = this.add.particles(0, 0, 'particle_spark', {
          speedY: { min: 380, max: 620 },
          speedX: { min: -80, max: -30 },
          scale: { start: 0.65, end: 0.1 },
          alpha: { start: 0.55, end: 0 },
          lifespan: 900,
          frequency: 160,
          tint: 0xef4444,
          emitting: false,
          depth: 19
        });
      } catch (e) {
        console.warn('[GameScene] GPU Particle Emitter fallback enabled:', e);
      }
    }
  }

  updateGroundPropsAndWeather(_deltaMs) {
    const px = this.player.sprite.x;
    const py = this.player.sprite.y;
    for (const prop of this.groundProps) {
      const dx = prop.x - px;
      const dy = prop.y - py;
      if (dx < -1100) prop.x += 2200;
      else if (dx > 1100) prop.x -= 2200;
      if (dy < -900) prop.y += 1800;
      else if (dy > 900) prop.y -= 1800;
    }

    if (this.torches) {
      for (const t of this.torches) {
        if (t.node) {
          t.x = t.node.x;
          t.y = t.node.y;
        }
      }
    }

    // Marcos: quem passa por trás aparece através deles; o Eclipse os tinge quando a Tríade se aproxima
    const omen = Phaser.Math.Clamp((this.runSeconds - ECLIPSE_SEC) / (FINAL_BOSS_SEC - ECLIPSE_SEC), 0, 1);
    const pulse = omen * (0.7 + 0.3 * Math.sin(this.gameTimeMs * 0.003));
    const tint = Phaser.Display.Color.GetColor(255 - 75 * pulse, 255 - 120 * pulse, 255);
    for (const node of this.landmarks) {
      if (Math.abs(node.x - px) > 1500) node.x += Math.sign(px - node.x) * 3000;
      if (Math.abs(node.y - py) > 1300) node.y += Math.sign(py - node.y) * 2600;
      const behind = py < node.y && py > node.y - 170 && Math.abs(node.x - px) < 110;
      node.setDepth(behind ? 17 : 2).setTint(tint);
      node.alpha += ((behind ? 0.5 : 1) - node.alpha) * 0.15;
    }

    // Plantas balançam com o vento e tremem quando o mago passa por elas
    const t = this.gameTimeMs * 0.0016;
    for (const plant of this.plants) {
      const touched = Math.hypot(plant.x - px, plant.y - py) < 58;
      const target = Math.sin(t + plant.x * 0.02) * 0.045 + (touched ? Math.sin(t * 9) * 0.1 : 0);
      plant.rotation += (target - plant.rotation) * 0.2;
    }

    if (this.bossAtmosphereEmitter) {
      this.bossAtmosphereEmitter.setPosition(px + (Math.random() - 0.5) * 700, py - 360);
      this.bossAtmosphereEmitter.emitting = Boolean(this.bossAtmosphereActive);
      if (this.isTimerLockedByBoss) {
        this.bossAtmosphereEmitter.setParticleTint(0xef4444);
      } else {
        this.bossAtmosphereEmitter.setParticleTint(0xf97316);
      }
    }
  }

  spawnGroundDecal(x, y, tint = 0x450a0a) {
    if (!this.decalPool || this.decalPool.length === 0) return;
    const decal = this.decalPool[this.decalPoolIndex];
    this.decalPoolIndex = (this.decalPoolIndex + 1) % this.decalPool.length;

    this.tweens.killTweensOf(decal);
    decal.setPosition(x, y);
    decal.setScale(0.45 + Math.random() * 0.45).setFlipX(Math.random() < 0.5);
    decal.setTint(tint);
    decal.setAlpha(0.42);

    this.tweens.add({
      targets: decal,
      alpha: 0,
      duration: 5000 + Math.random() * 1500,
      ease: 'Linear'
    });
  }

  cleanupListeners() {
    if (this.onResizeBound) {
      this.scale.off('resize', this.onResizeBound);
      this.onResizeBound = null;
    }
    if (this.onRestartBound) {
      window.removeEventListener('habey:start-run', this.onRestartBound);
      this.onRestartBound = null;
    }
    if (this.onReturnMenuBound) {
      window.removeEventListener('habey:return-menu', this.onReturnMenuBound);
      this.onReturnMenuBound = null;
    }
    if (this.onWindowPointerMoveBound) {
      window.removeEventListener('pointermove', this.onWindowPointerMoveBound);
      this.onWindowPointerMoveBound = null;
    }
    if (this.onWindowPointerUpBound) {
      window.removeEventListener('pointerup', this.onWindowPointerUpBound);
      window.removeEventListener('pointercancel', this.onWindowPointerUpBound);
      this.onWindowPointerUpBound = null;
    }
  }

  destroySystems() {
    this.cleanupListeners();
    this.combatSystem?.heroSkills.destroy();
    if (this.lightingSystem) {
      this.lightingSystem.destroy();
      this.lightingSystem = null;
    }
    if (this.floatingTextSystem) {
      this.floatingTextSystem.destroy();
      this.floatingTextSystem = null;
    }
  }

  setupInputs() {
    this.cleanupListeners();
    document.activeElement?.blur();
    this.input.keyboard.enableGlobalCapture();
    this.events.once('shutdown', () => this.input.keyboard?.disableGlobalCapture());

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      W: Phaser.Input.Keyboard.KeyCodes.W,
      A: Phaser.Input.Keyboard.KeyCodes.A,
      S: Phaser.Input.Keyboard.KeyCodes.S,
      D: Phaser.Input.Keyboard.KeyCodes.D,
      SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE,
      P: Phaser.Input.Keyboard.KeyCodes.P
    });

    this.keys.P.on('down', () => {
      this.debugPanel.toggle();
    });

    this.keys.SPACE.on('down', () => {
      if (!this.isPaused) {
        this.player.tryDash(this.gameTimeMs);
      }
    });

    // Mobile / Touch Virtual Joystick & Dash button (with multi-touch pointerId isolation)
    const joyZone = document.getElementById('mobile-joystick-zone');
    const joyKnob = document.getElementById('mobile-joystick-knob');
    const dashBtn = document.getElementById('btn-mobile-dash');

    if (dashBtn) {
      dashBtn.onpointerdown = (e) => {
        e.stopPropagation();
        if (!this.isPaused) {
          this.player.tryDash(this.gameTimeMs);
        }
      };
      // toque e mouse já esquivaram no pointerdown; aqui só o acionamento por teclado
      dashBtn.onclick = (e) => {
        if (e.detail === 0 && !this.isPaused) {
          this.player.tryDash(this.gameTimeMs);
        }
      };
    }

    if (joyZone && joyKnob) {
      let activePointerId = null;
      let startX = 0;
      let startY = 0;
      const maxRadius = 40;

      const updateStick = (clientX, clientY) => {
        const dx = clientX - startX;
        const dy = clientY - startY;
        const dist = Math.hypot(dx, dy) || 1;
        const clamped = Math.min(dist, maxRadius);
        const nx = dx / dist;
        const ny = dy / dist;
        joyKnob.style.transform = `translate(${nx * clamped}px, ${ny * clamped}px)`;
        this.joystickVec.x = (nx * clamped) / maxRadius;
        this.joystickVec.y = (ny * clamped) / maxRadius;
      };

      const endStick = () => {
        activePointerId = null;
        joyKnob.style.transform = 'translate(0px, 0px)';
        this.joystickVec.x = 0;
        this.joystickVec.y = 0;
      };

      joyZone.onpointerdown = (e) => {
        activePointerId = e.pointerId ?? 'mouse';
        const rect = joyZone.getBoundingClientRect();
        startX = rect.left + rect.width / 2;
        startY = rect.top + rect.height / 2;
        updateStick(e.clientX, e.clientY);
      };

      this.onWindowPointerMoveBound = (e) => {
        if (activePointerId !== null && (e.pointerId ?? 'mouse') === activePointerId) {
          updateStick(e.clientX, e.clientY);
        }
      };
      this.onWindowPointerUpBound = (e) => {
        if (activePointerId !== null && (e.pointerId ?? 'mouse') === activePointerId) {
          endStick();
        }
      };

      window.addEventListener('pointermove', this.onWindowPointerMoveBound);
      window.addEventListener('pointerup', this.onWindowPointerUpBound);
      window.addEventListener('pointercancel', this.onWindowPointerUpBound);
    }
  }

  getMovementInputVector() {
    let ix = this.joystickVec.x + inputNavigator.stick.x;
    let iy = this.joystickVec.y + inputNavigator.stick.y;

    if (this.cursors.left.isDown || this.keys.A.isDown) ix -= 1;
    if (this.cursors.right.isDown || this.keys.D.isDown) ix += 1;
    if (this.cursors.up.isDown || this.keys.W.isDown) iy -= 1;
    if (this.cursors.down.isDown || this.keys.S.isDown) iy += 1;

    return { x: ix, y: iy };
  }

  get isPaused() {
    return this.isPausedByDebug || this.isPausedByLevelUp || this.isPausedManually || this.isGameOver;
  }

  /** Único lugar que para ou retoma a partida. Chame após mudar qualquer flag de pausa. */
  syncPause() {
    if (this.isPaused) this.physics.pause();
    else this.physics.resume();

    // No game over os efeitos visuais terminam normalmente; nas pausas tudo congela
    // Nas janelas o teclado é da interface: espaço aciona botão e dá para digitar
    if (this.isPaused) this.input.keyboard.disableGlobalCapture();
    else this.input.keyboard.enableGlobalCapture();

    const freezeEffects = this.isPaused && !this.isGameOver;
    this.tweens.paused = freezeEffects;
    this.time.paused = freezeEffects;
  }

  handleResize(width, height) {
    this.floorTile?.setSize(width * 2, height * 2);
    this.lightingSystem?.resize(width, height);
    this.fitCamera();
  }

  /** Marca a partida como "zoeira": nada do que acontecer daqui em diante é salvo. */
  enableZoeira() {
    if (this.isZoeira) return false;
    this.isZoeira = true;
    saveManager.beginSandbox();
    uiManager.setZoeira(true);
    return true;
  }

  setBossAtmosphere(active, isMainBoss = false) {
    this.bossAtmosphereActive = Boolean(active);
    const vignette = document.getElementById('boss-vignette');
    if (vignette) {
      vignette.classList.toggle('hidden', !active);
      vignette.classList.toggle('main-boss-vignette', Boolean(active && isMainBoss));
    }
    if (this.floorTile) {
      this.floorTile.setTint(active ? (isMainBoss ? 0xfda4af : 0xd8b4fe) : 0xffffff);
    }
  }

  queueLevelUp() {
    this.pendingLevelUps += 1;
    if (!this.isPausedByLevelUp && !this.isGameOver) {
      this.openNextLevelUp();
    }
  }

  openNextLevelUp() {
    if (this.pendingLevelUps <= 0 || this.isGameOver) return;
    this.isPausedByLevelUp = true;
    this.syncPause();
    soundManager.playLevelUp();
    uiManager.openLevelUpModal();
  }

  onLevelUpChoiceCompleted() {
    this.levelUpsDone += 1;
    this.pendingLevelUps = Math.max(0, this.pendingLevelUps - 1);
    if (this.pendingLevelUps > 0 && !this.isGameOver) {
      uiManager.openLevelUpModal();
      return;
    }
    this.isPausedByLevelUp = false;
    this.syncPause();
  }

  handleVictory() {
    this.finishRun(true);
  }

  handleGameOver() {
    this.finishRun(false);
  }

  finishRun(victory) {
    if (this.isGameOver) return;
    this.isVictory = victory;
    this.isGameOver = true;
    this.syncPause();
    this.combatSystem.heroSkills.flushGold();
    this.combatSystem.heroSkills.fadeOut();

    saveManager.recordRunEnd({
      timeSeconds: this.runSeconds,
      level: this.player.level,
      kills: this.player.kills,
      goldEarned: this.player.goldEarned
    });

    if (victory) saveManager.discoverItem('epilogue');
    this.result = this.buildResult();
    const isRecord = saveManager.recordResult(this.result);
    const showEnd = () => {
      uiManager.showGameOverAnalytics();
      this.events.emit('run:ended', { result: this.result, isRecord, isZoeira: this.isZoeira });
    };
    if (victory || !this.player.isDead) {
      showEnd();
      return;
    }
    uiManager.updateHud();
    AnimationSystem.fall(this, this.player);
    this.time.delayedCall(FALL_MS, showEnd);
  }

  buildResult() {
    const result = {
      mode: this.daily ? 'daily' : 'normal',
      dateKey: this.runDateKey,
      characterId: this.player.characterData.id,
      victory: this.isVictory,
      clockSec: Math.floor(this.runSeconds),
      timeSec: Math.floor(this.gameTimeMs / 1000),
      level: this.player.level,
      kills: this.player.kills,
      bosses: this.player.bossesDefeated
    };
    return { ...result, score: computeScore(result) };
  }

  update(_time, deltaMs) {
    if (this.isGameOver) {
      // as últimas explosões terminam de sumir atrás da tela de fim
      this.areaFx.update(deltaMs);
      this.floatingTextSystem?.update(deltaMs);
    }
    if (this.isPaused) return;

    const clampedDelta = Math.min(deltaMs, 64);
    this.gameTimeMs += clampedDelta;
    const now = this.gameTimeMs;

    // Advance main run clock ONLY when not locked by a Main Boss!
    if (!this.isTimerLockedByBoss) {
      this.runSeconds += clampedDelta / 1000;
    }

    // Scroll infinite floor tile with camera
    if (this.floorTile) {
      this.floorTile.tilePositionX = this.cameras.main.scrollX;
      this.floorTile.tilePositionY = this.cameras.main.scrollY;
    }

    const inputVec = this.getMovementInputVector();
    this.player.update(now, clampedDelta, inputVec);
    this.updateCamera(clampedDelta);
    this.updateGroundPropsAndWeather(clampedDelta);
    this.spawnSystem.update(now, clampedDelta, this.player, this.runSeconds);
    this.biomes.update(clampedDelta, this.player, this.runSeconds);
    this.story.update(clampedDelta, this.player);
    this.combatSystem.update(now, clampedDelta, this.player);
    this.areaFx.update(clampedDelta);
    this.gemManager.update(now, clampedDelta, this.player);
    this.floatingTextSystem?.update(clampedDelta);
    this.lightingSystem?.update(now, this.player, this.combatSystem.playerProjectiles, this.torches);

    this.hudTickTimer += clampedDelta;
    if (this.hudTickTimer >= 120) {
      this.hudTickTimer = 0;
      uiManager.updateHud();
    }
  }
}

export default GameScene;
