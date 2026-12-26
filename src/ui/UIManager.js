import { CHARACTERS_DATA } from '../config/charactersData.js';
import {
  ACTIVE_SKILLS,
  PASSIVE_SKILLS,
  SYNERGY_EVOLUTIONS,
  DUAL_FUSIONS,
  LIMIT_BREAK_OPTIONS,
  rollCardRarity,
  getSkillById
} from '../config/skillsData.js';
import { getHeroSkills } from '../config/heroSkills.js';
import { ELEMENTAL_REACTIONS, ELEMENTS } from '../config/elementsData.js';
import { ENEMY_TYPES, MINI_BOSS_TEMPLATES, MAIN_BOSS_TEMPLATES } from '../config/enemiesData.js';
import saveManager, { TALENT_SHOP_ITEMS, ACHIEVEMENTS_DATA } from '../systems/SaveManager.js';
import soundManager from '../systems/SoundManager.js';
import a11yModalManager from './A11yModalManager.js';
import { buildShareText, getDailyChallenge } from '../systems/RunResult.js';
import { icon, portrait } from './icons.js';
import { BIOME_FRAGMENTS, BOSS_LINES, EPILOGUE_LINES, MAGE_LINES, STORY_OVERVIEW } from '../config/storyData.js';
import { BIOMES } from '../config/biomesData.js';
import { isPageFound, pageId } from '../systems/StorySystem.js';
import Minimap from './Minimap.js';
import './InputNavigator.js';

const ACTIVE_CARD_WEIGHT = 2.5;
const HERO_CARD_WEIGHT = 3.2;
const RARITY_NAMES = { common: 'Comum', rare: 'Rara', epic: 'Épica', legendary: 'Lendária' };
const LEVELUP_KEY_GUARD_MS = 450;

const $ = (id) => document.getElementById(id);
const num = (n) => Math.round(n).toLocaleString('pt-BR');
const firstName = (char) => char.name.split(',')[0];
/** As estrelas de "(★)" já aparecem na raridade e no ícone. */
const plainName = (name) => name.replace(/\s*\(★+\)/, '');
const pips = (level, max, upTo = level) =>
  `<span class="pips">${Array.from({ length: max }, (_, i) => `<b class="${i < level ? 'on' : i < upTo ? 'new' : ''}"></b>`).join('')}</span>`;
const replay = (el, cls) => {
  el.classList.remove(cls);
  void el.offsetWidth; // reinicia a animação
  el.classList.add(cls);
};

export class UIManager {
  constructor(gameScene = null) {
    this.scene = gameScene;
    this.currentChoices = [];
    this.banishMode = false;
    this.bannerTimeout = null;
    this.saveNoticeTimeout = null;
    this.bindGlobalUiEvents();
    this.bindSaveEvents();
  }

  setGameScene(gameScene) {
    this.scene = gameScene;
    this.gameScene = gameScene;
  }

  bindSaveEvents() {
    window.addEventListener('habey:save-failed', (event) => {
      this.showSaveNotice(
        event.detail?.message || 'Não foi possível salvar seu progresso neste dispositivo.',
        'error'
      );
    });
    window.addEventListener('habey:save-recovered', (event) => {
      this.showSaveNotice(event.detail?.message || 'O jogo recuperou os dados salvos.', 'warning');
    });

    if (saveManager.startupNotice) {
      this.showSaveNotice(saveManager.startupNotice.message, saveManager.startupNotice.kind);
      saveManager.startupNotice = null;
    }
  }

  showSaveNotice(message, kind = 'warning') {
    const status = document.getElementById('save-status');
    if (!status) return;

    status.textContent = message;
    status.classList.toggle('is-error', kind === 'error');
    status.hidden = false;

    if (this.saveNoticeTimeout) clearTimeout(this.saveNoticeTimeout);
    this.saveNoticeTimeout = setTimeout(() => {
      status.hidden = true;
      this.saveNoticeTimeout = null;
    }, 8000);
  }

  bindGlobalUiEvents() {
    // VFX Opacity Slider (20% to 100%)
    const vfxSlider = document.getElementById('vfx-opacity-slider');
    const vfxLabel = document.getElementById('vfx-opacity-value');
    if (vfxSlider) {
      const initVal = Math.round(saveManager.getVfxOpacity() * 100);
      vfxSlider.value = String(initVal);
      if (vfxLabel) vfxLabel.textContent = `${initVal}%`;

      vfxSlider.oninput = (e) => {
        const pct = Number(e.target.value);
        saveManager.setVfxOpacity(pct / 100);
        if (vfxLabel) vfxLabel.textContent = `${pct}%`;
      };
    }

    // Level-Up Modal Action Buttons (Reroll, Banish, Skip)
    const rerollBtn = document.getElementById('btn-lvl-reroll');
    if (rerollBtn) {
      rerollBtn.onclick = () => {
        soundManager.playButtonClick();
        this.handleReroll();
      };
    }

    const banishBtn = document.getElementById('btn-lvl-banish');
    if (banishBtn) {
      banishBtn.onclick = () => {
        soundManager.playButtonClick();
        this.handleToggleBanishMode();
      };
    }

    const skipBtn = document.getElementById('btn-lvl-skip');
    if (skipBtn) {
      skipBtn.onclick = () => {
        soundManager.playButtonClick();
        this.handleSkipLevelUp();
      };
    }

    // Game Over Restart, Select Character & Menu buttons
    const restartBtn = document.getElementById('btn-gameover-restart');
    if (restartBtn) {
      restartBtn.onclick = () => {
        a11yModalManager.close('gameover-modal');
        window.dispatchEvent(new CustomEvent('habey:start-run'));
      };
    }

    const goSelectCharBtn = document.getElementById('btn-gameover-select-char');
    if (goSelectCharBtn) {
      goSelectCharBtn.onclick = () => {
        a11yModalManager.closeAll();
        const menuScreen = document.getElementById('menu-screen');
        const hudScreen = document.getElementById('hud-screen');
        if (menuScreen) menuScreen.classList.remove('hidden');
        if (hudScreen) hudScreen.classList.add('hidden');
        this.renderMainMenu();
        window.dispatchEvent(new CustomEvent('habey:return-menu'));
      };
    }

    const toMenuBtn = document.getElementById('btn-gameover-menu');
    if (toMenuBtn) {
      toMenuBtn.onclick = () => {
        a11yModalManager.closeAll();
        const menuScreen = document.getElementById('menu-screen');
        const hudScreen = document.getElementById('hud-screen');
        if (menuScreen) menuScreen.classList.remove('hidden');
        if (hudScreen) hudScreen.classList.add('hidden');
        this.renderMainMenu();
        window.dispatchEvent(new CustomEvent('habey:return-menu'));
      };
    }

    // Pause Modal Buttons & HUD Pause Toggle
    const pauseToggleBtn = document.getElementById('btn-pause-game');
    if (pauseToggleBtn) {
      pauseToggleBtn.onclick = () => {
        this.togglePause();
      };
    }

    window.addEventListener('blur', () => {
      const { scene } = this;
      if (scene?.scene.isActive() && !scene.isPaused) this.togglePause(true);
    });
    window.addEventListener('keydown', (e) => this.onLevelUpKey(e));
    window.addEventListener('keyup', (e) => {
      // no Firefox o clique da barra de espaço acontece ao soltar
      if (e.key === ' ' && this.isLevelUpGuarded()) e.preventDefault();
    });

    // Global Escape key handler to toggle pause during active runs
    window.addEventListener('keydown', (e) => {
      // defaultPrevented: o gerenciador de modais já usou este ESC para fechar algo
      if (e.key === 'Escape' && !e.defaultPrevented) {
        const scene = this.gameScene || this.scene || window.__HABEY_SCENE__;
        if (scene && !scene.isGameOver && scene.scene.isActive()) {
          const lvlModal = document.getElementById('levelup-modal');
          if (lvlModal && !lvlModal.classList.contains('hidden')) return;

          const subModalOpen = ['shop-modal', 'grimoire-modal', 'debug-modal'].some(
            (id) => !document.getElementById(id)?.classList.contains('hidden')
          );
          if (subModalOpen) return;

          this.togglePause();
        }
      }
    });

    const closePauseBtn = document.getElementById('btn-close-pause');
    if (closePauseBtn) {
      closePauseBtn.onclick = () => {
        this.togglePause(false);
      };
    }

    const pauseResumeBtn = document.getElementById('btn-pause-resume');
    if (pauseResumeBtn) {
      pauseResumeBtn.onclick = () => {
        this.togglePause(false);
      };
    }

    const pauseSelectCharBtn = document.getElementById('btn-pause-select-char');
    if (pauseSelectCharBtn) {
      pauseSelectCharBtn.onclick = () => {
        saveManager.save();
        this.togglePause(false);
        a11yModalManager.closeAll();
        const menuScreen = document.getElementById('menu-screen');
        const hudScreen = document.getElementById('hud-screen');
        if (menuScreen) menuScreen.classList.remove('hidden');
        if (hudScreen) hudScreen.classList.add('hidden');
        this.renderMainMenu();
        window.dispatchEvent(new CustomEvent('habey:return-menu'));
      };
    }

    const pauseShopBtn = document.getElementById('btn-pause-shop');
    if (pauseShopBtn) {
      pauseShopBtn.onclick = () => {
        soundManager.playButtonClick();
        this.renderTalentShop();
        a11yModalManager.open('shop-modal', pauseShopBtn);
      };
    }

    const pauseGrimoireBtn = document.getElementById('btn-pause-grimoire');
    if (pauseGrimoireBtn) {
      pauseGrimoireBtn.onclick = () => {
        soundManager.playGrimoireOpen();
        this.renderGrimoire();
        a11yModalManager.open('grimoire-modal', pauseGrimoireBtn);
      };
    }

    const pauseRestartBtn = document.getElementById('btn-pause-restart');
    if (pauseRestartBtn) {
      pauseRestartBtn.onclick = () => {
        this.togglePause(false);
        a11yModalManager.closeAll();
        window.dispatchEvent(new CustomEvent('habey:start-run'));
      };
    }
  }

  isLevelUpGuarded() {
    return !$('levelup-modal').classList.contains('hidden') && performance.now() - this.levelUpOpenedAt < LEVELUP_KEY_GUARD_MS;
  }

  onLevelUpKey(e) {
    if ($('levelup-modal').classList.contains('hidden') || e.ctrlKey || e.metaKey || e.altKey) return;
    // quem estava apertando espaço para esquivar não pode escolher uma carta sem ler
    if (e.key === ' ' && (e.repeat || this.isLevelUpGuarded())) {
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    const cards = document.querySelectorAll('#levelup-cards-container .lvl-card');
    const target = cards[Number(e.key) - 1] || { r: $('btn-lvl-reroll'), b: $('btn-lvl-banish'), x: $('btn-lvl-skip') }[e.key.toLowerCase()];
    if (target && !target.disabled) target.click();
  }

  togglePause(forceState) {
    const pauseModal = document.getElementById('pause-modal');
    if (!pauseModal) return;
    const isCurrentlyOpen = !pauseModal.classList.contains('hidden');
    const shouldOpen = forceState !== undefined ? forceState : !isCurrentlyOpen;
    const scene = this.gameScene || this.scene || window.__HABEY_SCENE__;

    if (shouldOpen) {
      if (!scene || scene.isGameOver || scene.isPausedByLevelUp) return;
      scene.isPausedManually = true;
      scene.syncPause();
      this.updatePauseModalStats();
      a11yModalManager.open(pauseModal, document.getElementById('btn-pause-game'));
      soundManager.playPauseToggle(true);
    } else {
      a11yModalManager.close(pauseModal);
      if (scene) {
        scene.isPausedManually = false;
        scene.syncPause();
      }
      soundManager.playPauseToggle(false);
    }
  }

  setZoeira(active) {
    document.getElementById('zoeira-badge')?.classList.toggle('hidden', !active);
  }

  updatePauseModalStats() {
    const scene = this.gameScene || this.scene || window.__HABEY_SCENE__;
    if (!scene) return;
    const p = scene.player;
    const charName = document.getElementById('pause-char-name');
    const runTime = document.getElementById('pause-run-time');
    const runKills = document.getElementById('pause-run-kills');
    const runGold = document.getElementById('pause-run-gold');
    const hudTimer = document.getElementById('hud-timer');

    if (charName && p) charName.textContent = p.characterData?.name || 'Mago';
    if (runTime && hudTimer) runTime.textContent = hudTimer.textContent;
    if (runKills && p) runKills.textContent = num(p.kills);
    if (runGold) runGold.textContent = num(saveManager.getGold());
    if (p) {
      $('pause-build').innerHTML = [...p.activeSkills.values(), ...p.passiveSkills.values()]
        .map((slot) => `<div>${icon(slot.data.id)}${plainName(slot.data.name)}<b>${slot.data.stars ? '★'.repeat(slot.data.stars) : slot.level}</b></div>`)
        .join('');
      const { pets } = this.scene.spawnSystem;
      if (pets.length) {
        $('pause-build').insertAdjacentHTML('beforeend', pets
          .map((pet) => `<div><i class="pet-face strip" style="background-image:${portrait(pet.petData.spriteKey).replace(/"/g, "'")}"></i>${pet.petData.name}<b>${pet.level}</b></div>`)
          .join(''));
      }
    }
  }

  // ===========================================================================
  // MAIN MENU, CHARACTER SELECT, TALENT SHOP & GRIMOIRE
  // ===========================================================================

  renderMainMenu() {
    this.renderDailyButton();
    this.updateMenuGoldDisplay();
    this.renderCharacterGrid();
    this.renderTalentShop();
    this.renderGrimoire();
  }

  renderDailyButton() {
    const daily = getDailyChallenge();
    const mage = CHARACTERS_DATA.find((c) => c.id === daily.characterId);
    const best = saveManager.getBestResult({ mode: 'daily', dateKey: daily.dateKey });
    const btn = $('btn-daily-challenge');
    btn.innerHTML = `${icon('calendar')}Desafio do Dia com ${firstName(mage)}${best ? `: ${num(best.score)} pontos` : ''}`;
    btn.title = 'As mesmas ondas, baús e cartas para todo mundo, sem talentos';
  }

  renderShareButton() {
    const btn = $('btn-share-result');
    btn.classList.toggle('hidden', this.scene.isZoeira);
    btn.innerHTML = `${icon('share')}Copiar resultado`;
    btn.onclick = async () => {
      const text = buildShareText(this.scene.result);
      try {
        await navigator.clipboard.writeText(text);
        soundManager.playCodeCopy();
        btn.innerHTML = `${icon('check')}Copiado`;
      } catch (_err) {
        window.prompt('Copie o resultado:', text);
      }
    };
  }

  updateMenuGoldDisplay() {
    const gold = saveManager.getGold();
    const els = document.querySelectorAll('.menu-gold-amount');
    els.forEach((el) => {
      el.textContent = String(gold);
    });
  }

  renderCharacterGrid() {
    const grid = $('char-grid');
    // O menu pode se desenhar duas vezes ao voltar da partida: a escolha já feita continua valendo
    this.previewId ??= saveManager.getSelectedCharacterId();
    if (!grid.childElementCount) {
      for (const char of CHARACTERS_DATA) {
        const card = document.createElement('button');
        card.type = 'button';
        card.dataset.charId = char.id;
        card.style.setProperty('--mage', char.hexColor);
        card.innerHTML = '<span class="char-sprite-preview strip"></span><span class="char-name"></span><small></small>';
        card.children[0].style.backgroundImage = portrait(char.spriteKey);
        card.children[1].textContent = firstName(char);
        card.onclick = () => this.previewCharacter(char.id);
        grid.append(card);
      }
      $('btn-unlock-char').onclick = () => this.unlockPreviewed();
    }
    this.refreshCharacterSelection();
  }

  previewCharacter(id) {
    if (id === this.previewId) return;
    soundManager.playButtonClick();
    this.previewId = id;
    if (saveManager.isCharacterUnlocked(id)) saveManager.selectCharacter(id);
    this.refreshCharacterSelection();
  }

  unlockPreviewed() {
    if (!saveManager.unlockCharacter(this.previewId)) return;
    soundManager.playMageUnlock();
    saveManager.selectCharacter(this.previewId);
    this.updateMenuGoldDisplay();
    this.refreshCharacterSelection();
    $('btn-start-game').focus();
  }

  refreshCharacterSelection() {
    const selectedId = saveManager.getSelectedCharacterId();
    for (const card of $('char-grid').children) {
      const char = CHARACTERS_DATA.find((c) => c.id === card.dataset.charId);
      const unlocked = saveManager.isCharacterUnlocked(char.id);
      const best = saveManager.getBestResult({ mode: 'normal', characterId: char.id });
      const previewing = char.id === this.previewId;
      card.className = `char-card ${unlocked ? 'unlocked' : 'locked'}${char.id === selectedId ? ' selected' : ''}${previewing ? ' previewing' : ''}`;
      card.setAttribute('aria-pressed', String(previewing));
      card.lastElementChild.innerHTML = unlocked
        ? best ? `${icon(best.victory ? 'trophy' : 'star')}${num(best.score)}` : ''
        : `${icon('lock')}${num(char.unlockCost)}`;
    }
    this.renderHero(CHARACTERS_DATA.find((c) => c.id === this.previewId));
  }

  renderHero(char) {
    const { stats } = char;
    const unlocked = saveManager.isCharacterUnlocked(char.id);
    $('menu-screen').style.setProperty('--mage', char.hexColor);

    const sprite = $('hero-sprite');
    sprite.style.backgroundImage = portrait(char.spriteKey);
    sprite.classList.toggle('is-locked', !unlocked);
    replay(sprite, 'enter');

    const meter = (label, value, text) =>
      `<span>${label}</span><span class="meter"><b style="width:${Math.round(Math.max(0.06, Math.min(1, value)) * 100)}%"></b></span><span>${text}</span>`;
    const pct = (v) => `${Math.round(v * 100)}%`;
    $('hero-text').innerHTML = `
      <h2>${char.name}</h2>
      <p class="hero-element">${icon(char.element)}${char.elementLabel}: ${char.title}</p>
      <p class="char-visual-trait">${char.visualDescription}</p>
      <div class="hero-stats">
        ${meter('Vida', (stats.hp - 60) / 90, stats.hp)}
        ${meter('Velocidade', (stats.speedMult - 0.8) / 0.45, pct(stats.speedMult))}
        ${meter('Dano', (stats.damageMult - 0.6) / 0.6, pct(stats.damageMult))}
        ${meter('Crítico', stats.critChance / 0.25, pct(stats.critChance))}
        ${meter('Armadura', stats.armor / 0.12, pct(stats.armor))}
      </div>
      <div class="hero-skill">${icon(char.starterSkillId, 40)}<div><h3>${getSkillById(char.starterSkillId).name}</h3><p class="hint">Arma inicial</p></div></div>
      <div class="hero-skill">${icon('star', 40)}<div><h3>${char.innatePassive.name}</h3><p>${char.innatePassive.description}</p></div></div>`;

    const missing = char.unlockCost - saveManager.getGold();
    const unlockBtn = $('btn-unlock-char');
    $('btn-start-game').classList.toggle('hidden', !unlocked);
    unlockBtn.classList.toggle('hidden', unlocked);
    unlockBtn.disabled = missing > 0;
    unlockBtn.innerHTML = missing > 0 ? `${icon('lock')}Faltam ${num(missing)} de ouro` : `${icon('coin')}Liberar por ${num(char.unlockCost)}`;
  }

  renderTalentShop() {
    const container = $('talent-shop-list');
    const gold = saveManager.getGold();
    const focused = document.activeElement?.dataset.talent;
    container.innerHTML = TALENT_SHOP_ITEMS.map((item) => {
      const lvl = saveManager.getTalentLevel(item.id);
      const cost = saveManager.getTalentCost(item.id);
      const isMax = lvl >= item.maxLevel;
      return `
        <div class="talent-card ${item.isUltimate ? 'talent-ultimate' : ''}">
          ${icon(item.id, 48)}
          <div><h3>${item.name.replace(/^\W+(?=\p{L})/u, '')}</h3>${pips(lvl, item.maxLevel)}<p>${item.description}</p></div>
          <button class="btn-buy-talent" data-talent="${item.id}" ${isMax || cost > gold ? 'disabled' : ''}>
            ${isMax ? `${icon('check')}No máximo` : `${icon('coin')}${num(cost)}`}
          </button>
        </div>`;
    }).join('');

    for (const btn of container.querySelectorAll('[data-talent]')) {
      btn.onclick = () => {
        if (!saveManager.buyTalent(btn.dataset.talent)) return;
        soundManager.playTalentBuy();
        this.updateMenuGoldDisplay();
        this.renderTalentShop();
        if (this.previewId) this.refreshCharacterSelection();
      };
      if (btn.dataset.talent === focused) (btn.disabled ? $('btn-close-shop') : btn).focus();
    }
  }

  renderGrimoire() {
    const { grimoireDiscovered, achievements } = saveManager.data;
    const item = (id, title, body, { known = true, extra = '' } = {}) => `
      <div class="grimoire-item ${known ? '' : 'undiscovered'}">
        ${icon(id, 48)}<div class="grimoire-item-title">${title}</div>${extra}<p>${body}</p>
      </div>`;
    const recipe = (a, b) => `<div class="grimoire-recipe"><span>${icon(a)} ${getSkillById(a).name}</span> + <span>${icon(b)} ${getSkillById(b).name}</span></div>`;
    const skills = (list) => list.map((s) => item(s.id, s.name, s.description, { known: grimoireDiscovered.includes(s.id) })).join('');
    const found = (list) => `${list.filter((s) => grimoireDiscovered.includes(s.id)).length} de ${list.length} já usadas.`;

    const sections = [
      ['Armas', 'Armas', found(ACTIVE_SKILLS), skills(ACTIVE_SKILLS)],
      ['Passivas', 'Passivas', found(PASSIVE_SKILLS), skills(PASSIVE_SKILLS)],
      ['Exclusivas', 'Exclusivas', 'Duas armas e uma passiva que só o dono pode usar.',
        CHARACTERS_DATA.map((c) => {
          const { actives, passives } = getHeroSkills(c.id);
          return [...actives, ...passives].map((s) => item(s.id, s.name, s.description, {
            known: grimoireDiscovered.includes(s.id),
            extra: `<div class="grimoire-recipe"><i class="owner strip" data-sprite="${c.spriteKey}"></i>${firstName(c)}</div>`
          })).join('');
        }).join('')],
      ['Evoluções', 'Evoluções', 'Leve a arma e a passiva ao nível 5. A passiva sai e libera o espaço dela.',
        SYNERGY_EVOLUTIONS.map((e) => item(e.id, plainName(e.name), e.description, { extra: recipe(e.activeId, e.passiveId) })).join('')],
      ['Fusões', 'Fusões', 'Leve as duas armas ao nível 5. Elas viram uma só e sobra um espaço de arma.',
        DUAL_FUSIONS.map((f) => item(f.id, plainName(f.name), f.description, { extra: recipe(f.activeAId, f.activeBId) })).join('')],
      ['Reações', 'Reações', 'Acerte o mesmo inimigo com dois elementos.',
        ELEMENTAL_REACTIONS.map((r) => item(r.elements[0], r.name, r.description, {
          extra: `<div class="grimoire-recipe">${r.elements.map((e) => `${icon(e)}${ELEMENTS[e]?.name || 'Outro elemento'}`).join(' + ')}</div>`
        })).join('')],
      ['Conquistas', 'Conquistas', `${achievements.length} de ${ACHIEVEMENTS_DATA.length} conquistadas.`,
        ACHIEVEMENTS_DATA.map((a) => item(a.id, a.name, a.description, { known: achievements.includes(a.id) })).join('')],
      ['História', 'História', Object.values(STORY_OVERVIEW).join(' '),
        BIOMES.flatMap(({ id, name }) => BIOME_FRAGMENTS[id].map((text, n) => {
          const known = isPageFound(pageId(id, n));
          return item('book', `${name}, página ${n + 1}`, known ? text : 'Perdida. Procure o papel que brilha no mapa e no radar.', { known });
        })).join('') + ['dawn', ...BIOMES.map((b) => b.id)].map((id) => {
          const known = grimoireDiscovered.includes('epilogue');
          const place = BIOMES.find((b) => b.id === id)?.name || 'o relógio';
          return item('trophy', `Epílogo: ${place}`, known ? EPILOGUE_LINES[id] : 'Derrote a Tríade para ler.', { known });
        }).join('')],
      ['Bestiário', null, 'Quem você vai encontrar pela frente.',
        [...ENEMY_TYPES, ...MINI_BOSS_TEMPLATES, ...MAIN_BOSS_TEMPLATES].map((m) => `
          <div class="grimoire-item bestiary-item">
            <div class="bestiary-sprite strip" data-sprite="${m.spriteKey}"></div>
            <div class="grimoire-item-title">${m.name}</div>
            <p>${m.roleLabel || m.affinityLabel || 'Chefe'}</p>
            <p>${m.visualTrait || ''}</p>
          </div>`).join('')]
    ];

    const container = $('grimoire-content');
    container.innerHTML = `
      <div class="tabs" role="tablist">${sections.map(([tab]) => `<button class="tab" role="tab">${tab}</button>`).join('')}</div>
      ${sections.map(([, title, tip, body]) => `
        <section class="grimoire-section" role="tabpanel">
          ${title ? `<h3 class="grimoire-section-title">${title}</h3>` : '<h3 class="grimoire-bestiary-subtitle">Bestiário</h3>'}
          <p class="hint">${tip}</p>
          <div class="grimoire-grid">${body}</div>
        </section>`).join('')}`;
    for (const el of container.querySelectorAll('[data-sprite]')) el.style.backgroundImage = portrait(el.dataset.sprite);

    const tabs = [...container.querySelectorAll('.tab')];
    const panels = [...container.querySelectorAll('.grimoire-section')];
    const show = (n) => {
      this.grimoireTab = n;
      tabs.forEach((t, i) => t.setAttribute('aria-selected', String(i === n)));
      panels.forEach((p, i) => { p.hidden = i !== n; });
      container.scrollTop = 0;
    };
    tabs.forEach((t, i) => {
      t.onclick = () => {
        soundManager.playButtonClick();
        show(i);
      };
    });
    show(this.grimoireTab || 0);
  }

  // ===========================================================================
  // IN-GAME HUD, SLOTS, BOSS BAR & EDGE INDICATOR ARROWS
  // ===========================================================================

  updateHud() {
    const scene = this.scene;
    const player = scene?.player;
    if (!player) return;

    if (this.hudMage !== player.characterData.id) {
      this.hudMage = player.characterData.id;
      $('hud-portrait').style.backgroundImage = portrait(player.characterData.spriteKey);
      $('hud-screen').style.setProperty('--mage', player.characterData.hexColor);
    }

    const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
    $('hud-hp-fill').style.width = $('hud-hp-ghost').style.width = `${hpPct}%`;
    $('hud-hp-fill').classList.toggle('critical', hpPct <= 25);
    $('hurt-vignette').classList.toggle('is-low', hpPct <= 25);
    if (hpPct > 0 && hpPct <= 25 && !scene.isGameOver) soundManager.playLowHpPulse();
    const shield = player.fairyShieldHp + player.oathShield + player.barrierCharges * 25;
    $('hud-hp-text').textContent = `${Math.ceil(player.hp)} / ${Math.round(player.maxHp)}${shield > 0 ? ` + ${Math.round(shield)}` : ''}`;

    $('hud-xp-fill').style.width = `${Math.max(0, Math.min(100, (player.xp / player.xpToNext) * 100))}%`;
    const level = $('hud-level-badge');
    if (level.textContent !== String(player.level)) {
      level.textContent = String(player.level);
      replay(level, 'bump');
    }

    const totalSec = Math.floor(scene.runSeconds || 0);
    const timer = $('hud-timer');
    timer.textContent = `${String(Math.floor(totalSec / 60)).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')}`;
    timer.classList.toggle('timer-locked', Boolean(scene.isTimerLockedByBoss));
    timer.title = scene.isTimerLockedByBoss ? 'O relógio para enquanto o chefe estiver vivo' : '';

    $('hud-kills').textContent = num(player.kills);
    $('hud-gold').textContent = num(saveManager.getGold());

    const recharge = Math.min(1, (player.dashRechargeProgress || 0) / player.baseDashCooldownMs);
    $('hud-dash-charges').innerHTML = Array.from({ length: player.maxDashCharges }, (_, i) => {
      const fill = i < player.dashCharges ? 1 : i === player.dashCharges ? recharge : 0;
      return `<span><b style="width:${Math.round(fill * 100)}%"></b></span>`;
    }).join('');

    $('hud-traits').innerHTML = player.traitMeters
      .map(({ label, fill }) => `<div class="hud-trait ${fill >= 1 ? 'is-full' : ''}"><span><b style="width:${Math.round(fill * 100)}%"></b></span><em>${label}</em></div>`)
      .join('');

    this.renderSkillSlotsHud(player);
    this.updateBossHud();
    this.updateEdgeArrows();
    this.minimap ||= new Minimap($('minimap'));
    this.minimap.draw(scene);
  }

  onHordeWarning(payload) {
    soundManager.playHordeWarning();
    this.minimap?.warn(payload);
  }

  onPlayerHurt() {
    replay($('hurt-vignette'), 'hit');
  }

  /** Só refaz os espaços quando algo muda; antes eram recriados oito vezes por segundo. */
  renderSkillSlotsHud(player) {
    for (const [id, skills] of [['hud-active-slots', player.activeSkills], ['hud-passive-slots', player.passiveSkills]]) {
      const row = $(id);
      const slots = Array.from(skills.values());
      const signature = slots.map((s) => `${s.data.id}:${s.level}`).join('|');
      if (row.dataset.signature === signature && row.childElementCount) continue;
      const before = (row.dataset.signature || '').split('|');
      row.dataset.signature = signature;
      row.innerHTML = Array.from({ length: 5 }, (_, i) => {
        const slot = slots[i];
        if (!slot) return '<div class="hud-slot"></div>';
        const fresh = !before.includes(`${slot.data.id}:${slot.level}`);
        return `<div class="hud-slot occupied ${slot.isEvolution ? 'evolved' : ''} ${fresh ? 'fresh' : ''}" title="${slot.data.name}">
          ${icon(slot.data.id)}${slot.isEvolution ? '' : pips(slot.level, 5)}</div>`;
      }).join('');
    }
  }

  updateBossHud() {
    const bossHud = document.getElementById('boss-hud');
    if (!bossHud || !this.scene?.spawnSystem) return;

    const boss = this.scene.spawnSystem.getActiveBoss();
    if (!boss) {
      bossHud.classList.add('hidden');
      return;
    }

    bossHud.classList.remove('hidden');
    const nameEl = document.getElementById('boss-hud-name');
    const affixEl = document.getElementById('boss-hud-affixes');
    const affinityEl = document.getElementById('boss-hud-affinity');
    const hpFill = document.getElementById('boss-hud-hp-fill');
    const subTimerEl = document.getElementById('boss-hud-subtimer');

    if (nameEl) nameEl.textContent = boss.template.name;
    if (affixEl) affixEl.textContent = boss.getAffixLabel();
    if (affinityEl) affinityEl.textContent = (boss.template.affinityLabel || '').replace(' | ', ', ').replace(/[[\]]/g, '');
    if (hpFill) {
      const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
      hpFill.style.width = `${pct}%`;
    }

    if (subTimerEl) {
      if (boss.isBoss) {
        const rem = Math.ceil(boss.suddenDeathRemainingSec);
        if (rem > 0) {
          const mm = String(Math.floor(rem / 60)).padStart(2, '0');
          const ss = String(rem % 60).padStart(2, '0');
          subTimerEl.textContent = `Maldição em ${mm}:${ss}`;
          subTimerEl.className = 'boss-subtimer';
        } else {
          subTimerEl.textContent = 'Maldição de sangue: você perde vida';
          subTimerEl.className = 'boss-subtimer blood-curse-active';
        }
      } else {
        subTimerEl.textContent = 'Mini-chefe';
        subTimerEl.className = 'boss-subtimer';
      }
    }
  }

  /** Só o baú e a jaula mais próximos ganham seta; o resto está no radar. */
  updateEdgeArrows() {
    const { player, spawnSystem, cameras } = this.scene;
    const view = cameras.main.worldView;
    const { x: px, y: py } = player.sprite;
    const { innerWidth: w, innerHeight: h } = window;
    const radar = $('minimap').getBoundingClientRect();
    const onScreen = (o) => o.x >= view.x + 20 && o.x <= view.right - 20 && o.y >= view.y + 20 && o.y <= view.bottom - 20;
    const distance = (o) => Math.hypot(o.x - px, o.y - py);

    this.edgeArrows ||= ['chest', 'cage'].map((type) => {
      const node = document.createElement('div');
      node.className = `edge-arrow edge-${type}`;
      node.innerHTML = `${icon(type === 'chest' ? 'chest' : 'paw', 28)}<span></span>`;
      $('edge-indicators').append(node);
      return node;
    });
    for (const [i, list] of [spawnSystem.chests, spawnSystem.cages].entries()) {
      const node = this.edgeArrows[i];
      const target = list.filter((o) => o.active).sort((a, b) => distance(a) - distance(b))[0];
      node.hidden = !target || onScreen(target);
      if (node.hidden) continue;
      const angle = Math.atan2(target.y - py, target.x - px);
      const x = Math.max(44, Math.min(w - 44, w / 2 + Math.cos(angle) * w * 0.44));
      let y = Math.max(spawnSystem.getActiveBoss() ? 200 : 118, Math.min(h - 110, h / 2 + Math.sin(angle) * h * 0.42));
      if (x > radar.left - 40 && y > radar.top - 40 && y < radar.bottom + 40) y = radar.top > h / 2 ? radar.top - 40 : radar.bottom + 40;
      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
      node.style.setProperty('--turn', `${angle}rad`);
      node.lastChild.textContent = `${Math.max(1, Math.round(distance(target) / 32))} m`;
    }
  }

  /** Um aviso por vez. Os importantes (chefe, horda) passam na frente; os demais esperam, no máximo dois. */
  showBanner(text, color = '#fbbf24', { important = false } = {}) {
    const next = { text, color };
    this.bannerQueue ||= [];
    if (!this.bannerTimeout || important) return this.presentBanner(next);
    if (this.bannerText === text || this.bannerQueue.some((b) => b.text === text)) return;
    this.bannerQueue.push(next);
    if (this.bannerQueue.length > 2) this.bannerQueue.shift();
  }

  presentBanner({ text, color }) {
    const el = $('event-banner');
    this.bannerText = text;
    el.textContent = text;
    el.style.color = color;
    el.classList.remove('hidden');
    replay(el, 'show');
    clearTimeout(this.bannerTimeout);
    this.bannerTimeout = setTimeout(() => {
      this.bannerTimeout = null;
      this.bannerText = '';
      const next = this.bannerQueue.shift();
      if (next) this.presentBanner(next);
      else el.classList.add('hidden');
    }, this.bannerQueue.length ? 1600 : 2600);
  }

  get isSpeaking() {
    return this.speechLeft > 0;
  }

  /** Fala com retrato no canto, de mago ou chefe. Sem ninguém, é uma página da história. */
  speak(text, mage = null) {
    const el = $('speech');
    if (mage) el.style.setProperty('--mage', mage.hexColor);
    else el.style.removeProperty('--mage');
    const face = el.firstElementChild;
    face.className = `speech-face ${mage ? 'strip' : ''}`;
    face.innerHTML = mage ? '' : icon('book', 60);
    face.style.backgroundImage = mage ? portrait(mage.spriteKey) : '';
    el.lastElementChild.textContent = text;
    el.hidden = false;
    replay(el, 'show');
    this.speechLeft = mage ? 5000 : 7000;
  }

  /** Conta no relógio da partida: pausa e escolha de cartas não comem o tempo de leitura. */
  tickSpeech(deltaMs) {
    if (this.speechLeft > 0 && (this.speechLeft -= deltaMs) <= 0) $('speech').hidden = true;
  }

  clearBanners() {
    this.speechLeft = 0;
    $('speech').hidden = true;
    clearTimeout(this.bannerTimeout);
    this.bannerTimeout = null;
    this.bannerQueue = [];
    $('event-banner').classList.add('hidden');
  }

  // ===========================================================================
  // LEVEL UP CARDS (RARITIES, SYNERGY HINTS, EVOLUTION/FUSION, REROLL/BANISH/SKIP)
  // ===========================================================================

  openLevelUpModal() {
    const modal = document.getElementById('levelup-modal');
    if (!modal || !this.scene?.player) return;

    this.banishMode = false;
    this.cardRerolls = 0;
    this.levelUpOpenedAt = performance.now();
    this.generateAndRenderLevelUpCards();
    const waiting = this.scene.pendingLevelUps - 1;
    $('levelup-modal-title').textContent = `Nível ${Math.max(1, this.scene.player.level - Math.max(0, waiting))}: escolha um poder`;
    $('levelup-tip').textContent = waiting > 0 ? `Mais ${waiting} ${waiting > 1 ? 'escolhas' : 'escolha'} depois desta` : '';
    a11yModalManager.open(modal);
  }

  closeLevelUpModal() {
    const modal = document.getElementById('levelup-modal');
    if (modal) a11yModalManager.close(modal);
    this.scene?.onLevelUpChoiceCompleted();
  }

  generateAndRenderLevelUpCards() {
    const player = this.scene.player;
    const cardCount = player.characterData.stats.levelUpCards || 3; // 4 for Chronos!
    const choices = [];

    // 1. Guaranteed Supreme Evolution (★) or Dual Fusion (★★) when requirements are met!
    const readyEvos = player.getAvailableEvolutionsAndFusions();
    for (const evoItem of readyEvos) {
      choices.push({
        choiceType: evoItem.kind,
        id: evoItem.recipe.id,
        data: evoItem.recipe,
        rarity: {
          id: 'supreme',
          name: evoItem.kind === 'fusion' ? 'Fusão ★★' : 'Evolução ★',
          levelJump: 5
        },
        pairs: evoItem.kind === 'fusion'
          ? [evoItem.recipe.activeAId, evoItem.recipe.activeBId]
          : [evoItem.recipe.activeId, evoItem.recipe.passiveId],
        pairNote: evoItem.kind === 'fusion' ? 'Libera um espaço de arma' : 'Libera um espaço de passiva'
      });
    }

    // 2. Build regular candidate pool respecting 5 Active and 5 Passive slot caps
    const mage = player.characterData;
    const own = getHeroSkills(mage.id);
    const pool = [];
    for (const act of [...ACTIVE_SKILLS, ...own.actives]) {
      if (player.consumedSkills.has(act.id) || player.banishedSkills.has(act.id)) continue;
      const existing = player.activeSkills.get(act.id);
      if (existing) {
        if (existing.level < 5) pool.push({ choiceType: 'active', id: act.id, data: act, currentLevel: existing.level });
      } else if (player.activeSkills.size < 5) {
        pool.push({ choiceType: 'active', id: act.id, data: act, currentLevel: 0 });
      }
    }

    for (const pas of [...PASSIVE_SKILLS, ...own.passives]) {
      if (player.consumedSkills.has(pas.id) || player.banishedSkills.has(pas.id)) continue;
      const existing = player.passiveSkills.get(pas.id);
      if (existing) {
        if (existing.level < 5) pool.push({ choiceType: 'passive', id: pas.id, data: pas, currentLevel: existing.level });
      } else if (player.passiveSkills.size < 5) {
        pool.push({ choiceType: 'passive', id: pas.id, data: pas, currentLevel: 0 });
      }
    }

    // A ordem depende só da seed, do level-up e do reroll: a mesma seed oferece as mesmas cartas
    const { rng, levelUpsDone } = this.scene;
    const draw = `${levelUpsDone}:${this.cardRerolls || 0}`;
    // Armas saem mais que passivas; sem isso o começo da partida fica fraco demais
    for (const item of pool) {
      const weight = item.data.heroId ? HERO_CARD_WEIGHT : item.choiceType === 'active' ? ACTIVE_CARD_WEIGHT : 1;
      item.order = -Math.log(1 - rng.at('carta', draw, item.id)) / weight;
    }
    pool.sort((a, b) => a.order - b.order);

    // Toda escolha traz pelo menos uma carta do mago: exclusiva dele ou do elemento dele
    const last = cardCount - choices.length - 1;
    const mine = pool.findIndex((c) => c.data.heroId || c.data.element === mage.element);
    if (last >= 0 && mine > last) pool.splice(last, 0, ...pool.splice(mine, 1));

    for (const item of pool) {
      if (choices.length >= cardCount) break;
      const rarity = rollCardRarity(player.luckMult, () => rng.at('raridade', draw, item.id));
      const nextLvl = Math.min(5, item.currentLevel + rarity.levelJump);

      choices.push({
        ...item,
        rarity,
        targetLevel: nextLvl,
        pairs: item.data.heroId ? null : item.choiceType === 'active' ? [item.data.synergyPassiveId, item.data.fusionPartnerId] : [item.data.synergyActiveId]
      });
    }

    // 3. Fallback to Limit Break options if all 5+5 slots are maxed
    if (choices.length === 0) {
      for (const lb of LIMIT_BREAK_OPTIONS) {
        choices.push({
          choiceType: 'limit_break',
          id: lb.id,
          data: lb,
          rarity: {
            id: 'legendary',
            name: 'Além do limite',
            levelJump: 1
          }
        });
      }
    }

    this.currentChoices = choices;
    this.renderLevelUpCardsDom();
  }

  renderLevelUpCardsDom() {
    const container = document.getElementById('levelup-cards-container');
    if (!container || !this.scene?.player) return;

    const player = this.scene.player;
    const owns = (id) => player.activeSkills.has(id) || player.passiveSkills.has(id);
    const pairLine = (choice, id) => {
      const pair = getSkillById(id);
      if (!pair) return '';
      if (choice.pairNote) return `<span class="has">${icon(id)}${pair.name}</span>`;
      const verb = choice.choiceType === 'active' && ACTIVE_SKILLS.includes(pair) ? 'Funde' : 'Evolui';
      return `<span class="${owns(id) ? 'has' : ''}">${icon(id)}${verb} com ${pair.name}${owns(id) ? ' (você tem)' : ''}</span>`;
    };

    const mage = player.characterData;
    container.innerHTML = '';
    container.style.setProperty('--cards', this.currentChoices.length);
    this.currentChoices.forEach((choice, n) => {
      const { data, rarity } = choice;
      const leveled = choice.choiceType === 'active' || choice.choiceType === 'passive';
      const kind = choice.choiceType === 'active' ? 'Arma' : 'Passiva';
      const step = !leveled ? choice.pairNote || 'Bônus permanente nesta partida'
        : `${choice.currentLevel ? kind : `${kind} nova`} ${pips(choice.currentLevel, 5, choice.targetLevel)}`;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `lvl-card rarity-${rarity.id} ${this.banishMode && leveled ? 'banish-target' : ''} ${data.heroId ? 'is-hero' : ''}`;
      card.style.setProperty('--n', n);
      card.innerHTML = `
        <span class="lvl-card-rarity">${RARITY_NAMES[rarity.id] && leveled ? RARITY_NAMES[rarity.id] : rarity.name}</span>
        ${icon(choice.id, 96)}
        <span class="lvl-card-title">${plainName(data.name.replace('Limit Break: ', ''))}</span>
        <span class="lvl-card-step">${step}</span>
        <span class="lvl-card-desc">${data.description}</span>
        ${choice.pairs ? `<span class="lvl-card-synergy">${choice.pairs.map((id) => pairLine(choice, id)).join('')}</span>` : ''}
        ${data.heroId ? `<span class="lvl-card-synergy"><span class="has"><i class="owner strip"></i>Só ${firstName(mage)} tem</span></span>` : ''}
        <kbd>${n + 1}</kbd>`;
      const owner = card.querySelector('.owner');
      if (owner) owner.style.backgroundImage = portrait(mage.spriteKey);
      card.onclick = () => this.selectLevelUpCard(choice);
      container.append(card);
    });

    const reroll = $('btn-lvl-reroll');
    reroll.innerHTML = `${icon('dice')}Trocar cartas (${player.rerollsRemaining}) <kbd>R</kbd>`;
    reroll.disabled = player.rerollsRemaining <= 0;
    const banish = $('btn-lvl-banish');
    banish.innerHTML = `${icon('ban')}${this.banishMode ? 'Escolha qual banir' : `Banir (${player.banishesRemaining})`} <kbd>B</kbd>`;
    banish.setAttribute('aria-pressed', String(this.banishMode));
    banish.disabled = player.banishesRemaining <= 0;
  }

  selectLevelUpCard(choice) {
    const player = this.scene?.player;
    if (!player) return;

    if (this.banishMode && (choice.choiceType === 'active' || choice.choiceType === 'passive')) {
      player.banishedSkills.add(choice.id);
      player.banishesRemaining = Math.max(0, player.banishesRemaining - 1);
      this.banishMode = false;
      this.cardRerolls += 1;
      this.generateAndRenderLevelUpCards();
      return;
    }

    const isUltimate = choice.choiceType === 'evolution' || choice.choiceType === 'fusion';
    if (!isUltimate) soundManager.playCardSelect();
    if (isUltimate) {
      player.applyEvolutionOrFusion(choice.data);
    } else if (choice.choiceType === 'active') {
      player.addOrUpgradeActiveSkill(choice.id, choice.rarity.levelJump);
    } else if (choice.choiceType === 'passive') {
      player.addOrUpgradePassiveSkill(choice.id, choice.rarity.levelJump);
    } else if (choice.choiceType === 'limit_break') {
      player.limitBreakBonuses[choice.data.stat] += choice.data.amount;
      player.recalculateStats();
    }

    this.updateHud();
    this.closeLevelUpModal();
  }

  handleReroll() {
    const player = this.scene?.player;
    if (!player || player.rerollsRemaining <= 0) return;
    player.rerollsRemaining -= 1;
    soundManager.playReroll();
    this.cardRerolls += 1;
    this.generateAndRenderLevelUpCards();
  }

  handleToggleBanishMode() {
    const player = this.scene?.player;
    if (!player || player.banishesRemaining <= 0) return;
    this.banishMode = !this.banishMode;
    this.renderLevelUpCardsDom();
  }

  handleSkipLevelUp() {
    const player = this.scene?.player;
    if (!player) return;
    // Skip grants +50% XP toward next level without re-triggering infinite loop
    player.xp = Math.min(player.xpToNext - 1, player.xp + Math.floor(player.xpToNext * 0.5));
    this.updateHud();
    this.closeLevelUpModal();
  }

  // ===========================================================================
  // GAME OVER & DPS ANALYTICS REPORT
  // ===========================================================================

  showGameOverAnalytics() {
    const modal = document.getElementById('gameover-modal');
    if (!modal || !this.scene?.player) return;

    const player = this.scene.player;
    const elapsedSec = Math.max(1, this.scene.result.timeSec);
    const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
    const ss = String(elapsedSec % 60).padStart(2, '0');

    const titleEl = document.getElementById('gameover-modal-title');
    if (titleEl) titleEl.textContent = this.scene.isVictory ? 'Vitória! A Tríade caiu' : 'Você caiu, mas levou um monte junto';
    this.renderShareButton();
    const last = MAGE_LINES[player.characterData.id][this.scene.isVictory ? 'victory' : 'defeat'];
    $('gameover-quote').textContent = this.scene.isVictory ? `${BOSS_LINES.boss_final_triad.defeat}\n“${last}”` : `“${last}”`;
    $('gameover-epilogue').classList.toggle('hidden', !this.scene.isVictory);
    $('gameover-epilogue').textContent = `${EPILOGUE_LINES.dawn} O resto do epílogo está no Grimório.`;

    const summaryEl = document.getElementById('gameover-summary');
    if (summaryEl) {
      const stat = (label, value) => `<div class="stat-pill"><span>${label}</span><strong>${value}</strong></div>`;
      summaryEl.innerHTML = [
        stat('Pontos', num(this.scene.result.score)),
        stat('Tempo', `${mm}:${ss}`),
        stat('Nível', player.level),
        stat('Derrotados', num(player.kills)),
        this.scene.isZoeira ? stat('Modo zoeira', 'não vale recorde') : stat('Ouro ganho', num(player.goldEarned))
      ].join('');
    }

    // Build DPS Rows for all Active Skills, Pets & Elemental Reactions
    const rows = [];
    for (const slot of player.activeSkills.values()) {
      rows.push({
        icon: slot.data.id,
        name: plainName(slot.data.name),
        damage: Math.round(slot.totalDamage || 0)
      });
    }

    for (const pet of this.scene.spawnSystem?.pets || []) {
      rows.push({
        icon: 'paw',
        name: pet.petData.name,
        damage: Math.round(pet.totalDamage || 0)
      });
    }

    if (this.scene.combatSystem?.reactionDamageTotal > 0) {
      rows.push({
        icon: 'arcane',
        name: 'Reações elementais',
        damage: Math.round(this.scene.combatSystem.reactionDamageTotal)
      });
    }

    const grandTotal = Math.max(1, rows.reduce((acc, r) => acc + r.damage, 0));
    rows.sort((a, b) => b.damage - a.damage);

    const tbody = document.getElementById('dps-analytics-tbody');
    if (tbody) {
      tbody.innerHTML = rows
        .map((r) => {
          const dps = r.damage / elapsedSec;
          const pct = Math.round((r.damage / grandTotal) * 100);
          return `
            <tr>
              <td><span class="dps-name">${icon(r.icon)}${r.name}</span></td>
              <td>${num(r.damage)}</td>
              <td>${num(dps)}</td>
              <td>
                <div class="dps-bar-wrap">
                  <div class="dps-bar-fill" style="width:${pct}%"></div>
                  <span>${pct}%</span>
                </div>
              </td>
            </tr>
          `;
        })
        .join('');
    }

    a11yModalManager.open(modal);
  }
}

export const uiManager = new UIManager();
export default uiManager;
