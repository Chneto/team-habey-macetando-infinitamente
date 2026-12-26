import { ARCHON_AND_PACK_LINES, BIOME_ENTER_LINES, BIOME_FRAGMENTS, BOSS_LINES, ECLIPSE_12M_LINES, HORDE_AND_LORE_LINES, MAGE_LINES, MILESTONE_LINES } from '../config/storyData.js';
import { ECLIPSE_SEC } from './RunResult.js';
import saveManager from './SaveManager.js';
import soundManager from './SoundManager.js';

const FIRST_PAGE_MS = 25000;
const NEXT_PAGE_MS = 60000;
const LOST_DISTANCE = 1500;

export const pageId = (biomeId, n) => `lore_${biomeId}_${n}`;
export const isPageFound = (id) => saveManager.data.grimoireDiscovered.includes(id);

/** Falas do mago e páginas perdidas: uma por vez no mapa, só as que o jogador ainda não leu. */
export class StorySystem {
  constructor(scene) {
    this.scene = scene;
    this.lines = MAGE_LINES[scene.player.characterData.id];
    this.greeted = false;
    this.met = new Set();
    this.queue = [];
    this.page = null;
    this.timer = FIRST_PAGE_MS;
  }

  update(deltaMs, player) {
    this.scene.uiManager?.tickSpeech(deltaMs);
    if (!this.greeted && this.scene.gameTimeMs > 1500) {
      this.greeted = true;
      this.talk([this.scene.daily ? this.lines.dailyOpening : this.lines.opening]);
    }

    const boss = this.scene.spawnSystem.getActiveBoss();
    const id = boss?.typeData?.id;
    if (BOSS_LINES[id]) {
      // O chefe provoca, o mago responde; a Tríade fala de novo a cada forma
      const moment = boss.isFinalBoss && boss.formIndex ? `phase${boss.formIndex + 1}` : 'intro';
      if (!this.met.has(id + moment)) {
        this.met.add(id + moment);
        const taunt = [BOSS_LINES[id][moment], this.voiceOf(boss)];
        if (moment === 'intro') this.talk(taunt, [this.lines.bosses[id]]);
        else this.talk(taunt);
      }
    }
    if (this.scene.runSeconds >= ECLIPSE_SEC && !this.met.has('eclipse')) {
      this.met.add('eclipse');
      if (!this.scene.spawnSystem.finalBossSpawned) {
        soundManager.playEclipseWarning();
        this.scene.uiManager?.showBanner('O Eclipse avança: a Tríade chega aos 14:00', '#c4a1ff', { important: true });
        if (!BOSS_LINES[id]) this.queue.push([ECLIPSE_12M_LINES[this.scene.player.characterData.id]]);
      }
    }
    const biomeId = this.scene.biomes.current.id;
    this.biomeId ??= biomeId;
    if (biomeId !== this.biomeId) {
      this.biomeId = biomeId;
      const line = BIOME_ENTER_LINES[this.scene.player.characterData.id][biomeId];
      if (line && !boss) this.queue.push([line]);
    }
    if (this.queue.length && !this.scene.uiManager?.isSpeaking) this.next();

    if (this.page) this.updatePage(player);
    else if (!boss && (this.timer -= deltaMs) <= 0) this.dropPage(player);
  }

  voiceOf(boss) {
    return { spriteKey: boss.template.spriteKey, hexColor: `#${boss.baseTint.toString(16).padStart(6, '0')}` };
  }

  /** Conversa: cada fala é [texto, quem]; sem "quem", fala o mago. Corta o que estava sendo dito. */
  talk(...lines) {
    this.queue = lines;
    this.next();
  }

  next() {
    const [text, who = this.scene.player.characterData] = this.queue.shift();
    this.scene.uiManager?.speak(text, who);
  }

  bossDefeated(boss) {
    const line = BOSS_LINES[boss.typeData?.id]?.defeat;
    if (!line) return;
    this.talk([line, this.voiceOf(boss)]);
    this.remark('archonDown');
  }

  /** Comentário do mago, uma vez por partida (ou por `key`), na fila. Durante um Arconte ele tem mais com que se preocupar. */
  remark(moment, key = moment) {
    if (this.met.has(key) || BOSS_LINES[this.scene.spawnSystem.getActiveBoss()?.typeData?.id]) return;
    this.met.add(key);
    const { id } = this.scene.player.characterData;
    const lines = { ...MILESTONE_LINES[id], ...HORDE_AND_LORE_LINES[id], ...ARCHON_AND_PACK_LINES[id] };
    this.queue.push([lines[moment]]);
  }

  dropPage(player) {
    this.timer = NEXT_PAGE_MS;
    const biomeId = this.scene.biomes.current.id;
    const n = BIOME_FRAGMENTS[biomeId].findIndex((_, i) => !isPageFound(pageId(biomeId, i)));
    if (n === -1) return;
    const angle = this.scene.rng.next('historia') * Math.PI * 2;
    // De preferência ao pé de um marco do bioma: dá motivo para explorar
    const { x: px, y: py } = player.sprite;
    const place = this.scene.landmarks.find((m) => Math.abs(Math.hypot(m.x - px, m.y - py) - 650) < 350);
    const x = place ? place.x : px + Math.cos(angle) * 460;
    const y = place ? place.y + 34 : py + Math.sin(angle) * 460;
    const sprite = this.scene.add.image(x, y, 'lore_page').setDepth(8);
    this.page = { x, y, sprite, biomeId, id: pageId(biomeId, n), text: BIOME_FRAGMENTS[biomeId][n] };
  }

  updatePage(player) {
    const { x, y, sprite, biomeId, id, text } = this.page;
    const wave = Math.sin(this.scene.gameTimeMs * 0.004);
    sprite.setY(y + wave * 4).setScale(1 + wave * 0.05);
    const away = Math.hypot(player.sprite.x - x, player.sprite.y - y);
    if (away > LOST_DISTANCE) return this.removePage();
    if (away > 48) return;
    this.removePage();
    saveManager.discoverItem(id);
    soundManager.playLoreFound();
    this.scene.areaFx.ring(x, y, 80, 0xfcd34d, 500);
    this.scene.uiManager?.speak(text);
    if (BIOME_FRAGMENTS[biomeId].every((_, i) => isPageFound(pageId(biomeId, i)))) this.remark('biomeLoreComplete', `lore_${biomeId}`);
    // No Desafio do Dia todos têm o mesmo caminho, tenham lido a página antes ou não
    if (!this.scene.daily) player.gainXp(Math.round(player.xpToNext * 0.2));
  }

  removePage() {
    this.page?.sprite.destroy();
    this.page = null;
  }
}

export default StorySystem;
