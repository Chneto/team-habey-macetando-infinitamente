import { BIOME_FRAGMENTS, MAGE_LINES } from '../config/storyData.js';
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
    this.page = null;
    this.timer = FIRST_PAGE_MS;
  }

  update(deltaMs, player) {
    this.scene.uiManager?.tickSpeech(deltaMs);
    if (!this.greeted && this.scene.gameTimeMs > 1500) {
      this.greeted = true;
      this.say(this.scene.daily ? this.lines.dailyOpening : this.lines.opening);
    }

    const boss = this.scene.spawnSystem.getActiveBoss();
    const line = boss && this.lines.bosses[boss.typeData?.id];
    if (line && !this.met.has(line)) {
      this.met.add(line);
      this.say(line);
    }

    if (this.page) this.updatePage(player);
    else if (!boss && (this.timer -= deltaMs) <= 0) this.dropPage(player);
  }

  say(text) {
    this.scene.uiManager?.speak(text, this.scene.player.characterData);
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
    this.page = { x, y, sprite, id: pageId(biomeId, n), text: BIOME_FRAGMENTS[biomeId][n] };
  }

  updatePage(player) {
    const { x, y, sprite, id, text } = this.page;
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
    // No Desafio do Dia todos têm o mesmo caminho, tenham lido a página antes ou não
    if (!this.scene.daily) player.gainXp(Math.round(player.xpToNext * 0.2));
  }

  removePage() {
    this.page?.sprite.destroy();
    this.page = null;
  }
}

export default StorySystem;
