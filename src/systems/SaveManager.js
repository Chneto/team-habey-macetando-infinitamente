import { HERO_ACTIVES, HERO_PASSIVES } from '../config/heroSkills.js';
import { CHARACTERS_DATA } from '../config/charactersData.js';
import {
  ACTIVE_SKILLS,
  PASSIVE_SKILLS,
  SYNERGY_EVOLUTIONS,
  DUAL_FUSIONS
} from '../config/skillsData.js';

import { computeScore } from './RunResult.js';

const STORAGE_KEY = 'team_habey_save_v1';

export const TALENT_SHOP_ITEMS = [
  {
    id: 'elemental_power',
    name: '+Força Elemental',
    icon: '🔥',
    maxLevel: 5,
    baseCost: 120,
    costScale: 1.5,
    bonusPerLevel: 0.06,
    description: '+6% de Dano Global por nível em todas as habilidades e reações.'
  },
  {
    id: 'arcane_luck',
    name: '+Sorte Arcana',
    icon: '🍀',
    maxLevel: 5,
    baseCost: 110,
    costScale: 1.5,
    bonusPerLevel: 0.10,
    description: '+10% de Sorte para cartas Raras/Épicas/Lendárias e baús por nível.'
  },
  {
    id: 'base_speed',
    name: '+Velocidade Base',
    icon: '🥾',
    maxLevel: 5,
    baseCost: 100,
    costScale: 1.45,
    bonusPerLevel: 0.05,
    description: '+5% de Velocidade de movimento por nível.'
  },
  {
    id: 'casting_speed',
    name: '+Velocidade de Casting',
    icon: '⚡',
    maxLevel: 5,
    baseCost: 140,
    costScale: 1.55,
    bonusPerLevel: 0.04,
    description: '-4% de Tempo de recarga de habilidades por nível.'
  },
  {
    id: 'extra_shot',
    name: '+Disparo Adicional',
    icon: '🏹',
    maxLevel: 3,
    baseCost: 320,
    costScale: 2.0,
    bonusPerLevel: 1,
    description: '+1 Projétil base em todas as habilidades ativas por nível.'
  },
  {
    id: 'supreme_tamer',
    name: '+Domador Supremo',
    icon: '🐾',
    maxLevel: 3,
    baseCost: 240,
    costScale: 1.75,
    bonusPerLevel: 1,
    description: '+1 Limite de Pets resgatados e +20% de poder dos Pets por nível.'
  },
  {
    id: 'ethereal_breath',
    name: '+Fôlego Etéreo',
    icon: '💨',
    maxLevel: 3,
    baseCost: 200,
    costScale: 1.7,
    bonusPerLevel: 1,
    description: '+1 Carga de Dash e +15% de recuperação de Stamina por nível.'
  },
  {
    id: 'elemental_cloning',
    name: 'Clonagem Elemental',
    icon: '👥',
    maxLevel: 3,
    baseCost: 500,
    costScale: 2.2,
    bonusPerLevel: 1,
    isUltimate: true,
    description: 'Invoca Clones Espectrais permanentes (1 a 3) que caminham em formação e copiam todas as suas habilidades ativas com 35% do dano!'
  }
];

export const ACHIEVEMENTS_DATA = [
  {
    id: 'first_blood',
    name: 'Batismo Elemental',
    icon: '⚔️',
    description: 'Derrote 100 inimigos em uma única partida.'
  },
  {
    id: 'synergy_master',
    name: 'Alquimista Sinérgico',
    icon: '★',
    description: 'Desbloqueie sua primeira Evolução Suprema (Ativa + Passiva Nv.5).'
  },
  {
    id: 'fusion_archon',
    name: 'Arconte da Fusão Dupla',
    icon: '★★',
    description: 'Realize uma Fusão Dupla de Armas (Ativa A Nv.5 + Ativa B Nv.5).'
  },
  {
    id: 'boss_slayer',
    name: 'Matador de Titãs',
    icon: '💀',
    description: 'Derrote um Boss Principal antes da Maldição de Sangue de 3 minutos.'
  },
  {
    id: 'pack_rescuer',
    name: 'Libertador de Feras',
    icon: '🐾',
    description: 'Resgate um Pet Autônomo quebrando uma Jaula Mágica.'
  },
  {
    id: 'clone_legion',
    name: 'Legião Espectral',
    icon: '👥',
    description: 'Adquira pelo menos 1 nível de Clonagem Elemental na Loja de Talentos.'
  }
];

const CURRENT_SAVE_VERSION = 2;
const RECORDS_PER_MAGE = 5;
const DAILY_RECORDS_KEPT = 30;
const CORRUPT_BACKUP_KEY = 'habey_elemental_save_corrupt_backup';

function createDefaultSave() {
  return {
    version: CURRENT_SAVE_VERSION,
    gold: 250,
    selectedCharacterId: 'petrus',
    unlockedCharacters: ['petrus'],
    talents: {
      elemental_power: 0,
      arcane_luck: 0,
      base_speed: 0,
      casting_speed: 0,
      extra_shot: 0,
      supreme_tamer: 0,
      ethereal_breath: 0,
      elemental_cloning: 0
    },
    grimoireDiscovered: ['rock_barrage', 'titan_glove'],
    achievements: [],
    stats: {
      totalKills: 0,
      totalRuns: 0,
      bestTimeSeconds: 0,
      highestLevel: 1
    },
    records: { normal: {}, daily: {} },
    settings: {
      vfxOpacity: 1.0,
      muted: false,
      volume: 1.0
    },
    lastUpdated: Date.now()
  };
}

function sanitizeResult(r) {
  if (!r || typeof r !== 'object' || !CHARACTERS_DATA.some((c) => c.id === r.characterId)) return null;
  if (!/^\d{8}$/.test(r.dateKey)) return null;
  const clean = {
    mode: r.mode === 'daily' ? 'daily' : 'normal',
    dateKey: r.dateKey,
    characterId: r.characterId,
    victory: Boolean(r.victory)
  };
  for (const k of ['clockSec', 'timeSec', 'level', 'kills', 'bosses']) {
    if (!Number.isFinite(r[k]) || r[k] < 0) return null;
    clean[k] = Math.floor(r[k]);
  }
  return { ...clean, score: computeScore(clean) };
}

function sanitizeRecords(raw) {
  const normal = {};
  for (const { id } of CHARACTERS_DATA) {
    const list = Array.isArray(raw?.normal?.[id]) ? raw.normal[id].map(sanitizeResult).filter(Boolean) : [];
    if (list.length) normal[id] = list.sort((a, b) => b.score - a.score).slice(0, RECORDS_PER_MAGE);
  }
  const daily = {};
  for (const key of Object.keys(raw?.daily || {}).sort().slice(-DAILY_RECORDS_KEPT)) {
    const best = sanitizeResult(raw.daily[key]);
    if (best && best.dateKey === key) daily[key] = best;
  }
  return { normal, daily };
}

function migrateAndValidateSave(rawObj) {
  const def = createDefaultSave();
  if (!rawObj || typeof rawObj !== 'object') {
    return def;
  }

  // Version migrations
  const currentVersion = Number(rawObj.version) || 1;
  let migrated = { ...rawObj };

  if (currentVersion < 2) {
    migrated.version = 2;
    migrated.settings = { ...def.settings, ...(migrated.settings || {}) };
  }

  // Sanitize and validate fields
  const gold = Math.max(0, Math.floor(Number(migrated.gold) || 0));
  const validCharIds = new Set(CHARACTERS_DATA.map((c) => c.id));
  const unlocked = Array.isArray(migrated.unlockedCharacters)
    ? migrated.unlockedCharacters.filter((id) => validCharIds.has(id))
    : ['petrus'];
  if (!unlocked.includes('petrus')) unlocked.unshift('petrus');

  const selected = validCharIds.has(migrated.selectedCharacterId) && unlocked.includes(migrated.selectedCharacterId)
    ? migrated.selectedCharacterId
    : 'petrus';

  const talents = { ...def.talents };
  if (migrated.talents && typeof migrated.talents === 'object') {
    for (const k of Object.keys(def.talents)) {
      const v = Number(migrated.talents[k]);
      talents[k] = Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
    }
  }

  const stats = { ...def.stats };
  if (migrated.stats && typeof migrated.stats === 'object') {
    for (const k of Object.keys(def.stats)) {
      const v = Number(migrated.stats[k]);
      stats[k] = Number.isFinite(v) && v >= 0 ? Math.floor(v) : def.stats[k];
    }
  }

  const grimoireDiscovered = Array.isArray(migrated.grimoireDiscovered)
    ? Array.from(new Set(migrated.grimoireDiscovered.filter((s) => typeof s === 'string')))
    : def.grimoireDiscovered;

  const achievements = Array.isArray(migrated.achievements)
    ? Array.from(new Set(migrated.achievements.filter((s) => typeof s === 'string')))
    : [];

  const settings = {
    vfxOpacity: typeof migrated.settings?.vfxOpacity === 'number' ? Math.max(0.1, Math.min(1.0, migrated.settings.vfxOpacity)) : 1.0,
    muted: Boolean(migrated.settings?.muted),
    volume: typeof migrated.settings?.volume === 'number' ? Math.max(0, Math.min(1, migrated.settings.volume)) : 1.0
  };

  return {
    version: CURRENT_SAVE_VERSION,
    gold,
    selectedCharacterId: selected,
    unlockedCharacters: unlocked,
    talents,
    grimoireDiscovered,
    achievements,
    stats,
    records: sanitizeRecords(migrated.records),
    settings,
    lastUpdated: Date.now()
  };
}

class SaveManager {
  constructor() {
    this.persistenceBlocked = false;
    this.blockedSaveWarningSent = false;
    this.startupNotice = null;
    this.sandboxBackup = null;
    this.data = this.load();
    this.firebaseConnected = false;
  }

  dispatchSaveEvent(eventName, detail) {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent(eventName, { detail }));
    }
  }

  load() {
    let raw = null;
    try {
      if (typeof localStorage === 'undefined') {
        return createDefaultSave();
      }
      raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const def = createDefaultSave();
        if (!this.persistRaw(JSON.stringify(def))) {
          this.startupNotice = {
            kind: 'error',
            message: 'O armazenamento local está indisponível. Seu progresso não poderá ser salvo neste dispositivo.'
          };
        }
        return def;
      }
      const parsed = JSON.parse(raw);

      const savedVersion = Number(parsed?.version ?? 1);
      if (Number.isFinite(savedVersion) && savedVersion > CURRENT_SAVE_VERSION) {
        this.persistenceBlocked = true;
        this.startupNotice = {
          kind: 'warning',
          message: 'Este progresso foi salvo por uma versão mais nova do jogo. Seus dados foram preservados; atualize o jogo para continuar salvando.'
        };
        return createDefaultSave();
      }

      const validated = migrateAndValidateSave(parsed);
      if (!this.persistRaw(JSON.stringify(validated))) {
        this.startupNotice = {
          kind: 'error',
          message: 'Não foi possível atualizar o save neste dispositivo. Seu progresso atual pode não ser gravado.'
        };
      }
      return validated;
    } catch (err) {
      console.warn('[SaveManager] Corrupted save detected. Preserving backup before recovery:', err);
      let backupPreserved = false;
      if (raw && typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem(`${CORRUPT_BACKUP_KEY}_${Date.now()}`, raw);
          backupPreserved = true;
        } catch (_bErr) {
          // Recovery below still allows the game to start if storage has no room for a backup.
        }
      }
      const def = createDefaultSave();
      const persisted = this.persistRaw(JSON.stringify(def));
      if (!persisted) {
        this.startupNotice = {
          kind: 'error',
          message: 'O save anterior estava corrompido e não foi possível gravar a recuperação neste dispositivo.'
        };
      } else if (backupPreserved) {
        this.startupNotice = {
          kind: 'warning',
          message: 'O save anterior estava corrompido. Uma cópia foi preservada e o jogo restaurou os dados padrão.'
        };
      } else {
        this.startupNotice = {
          kind: 'warning',
          message: 'O save anterior estava corrompido. O jogo restaurou os dados padrão, mas não conseguiu criar uma cópia de segurança.'
        };
      }
      this.dispatchSaveEvent('habey:save-recovered', { message: this.startupNotice.message });
      return def;
    }
  }

  persistRaw(jsonString) {
    if (typeof localStorage === 'undefined') return true;
    try {
      localStorage.setItem(STORAGE_KEY, jsonString);
      return true;
    } catch (err) {
      console.error('[SaveManager] Failed to write localStorage:', err);
      this.dispatchSaveEvent('habey:save-failed', {
        error: err.name || 'StorageError',
        message: 'Armazenamento local cheio ou indisponível. Seu progresso pode não ser salvo.'
      });
      return false;
    }
  }

  /** Modo zoeira: o progresso passa a valer só na memória até endSandbox(). */
  beginSandbox() {
    if (!this.sandboxBackup) this.sandboxBackup = JSON.parse(JSON.stringify(this.data));
  }

  /** Descarta o que aconteceu no modo zoeira. Retorna true se havia algo a descartar. */
  endSandbox() {
    if (!this.sandboxBackup) return false;
    this.data = this.sandboxBackup;
    this.sandboxBackup = null;
    return true;
  }

  /** Preferências (som, efeitos) são gravadas mesmo no modo zoeira. */
  saveSettings() {
    if (!this.sandboxBackup) return this.save();
    this.sandboxBackup.settings = { ...this.data.settings };
    return this.persistenceBlocked ? false : this.persistRaw(JSON.stringify(this.sandboxBackup));
  }

  save() {
    if (this.sandboxBackup) return false;
    if (this.persistenceBlocked) {
      if (!this.blockedSaveWarningSent) {
        this.blockedSaveWarningSent = true;
        this.dispatchSaveEvent('habey:save-failed', {
          message: 'O save pertence a uma versão mais nova. O jogo está impedido de sobrescrevê-lo.'
        });
      }
      return false;
    }

    this.data.lastUpdated = Date.now();
    const serialized = JSON.stringify(this.data);
    const success = this.persistRaw(serialized);
    this.syncWithFirebase();
    this.dispatchSaveEvent('habey:save-updated', { ...this.data, isPersisted: success });
    return success;
  }

  async syncWithFirebase() {
    if (typeof window === 'undefined' || !window.FIREBASE_CONFIG || !window.FIREBASE_SYNC_URL) return false;
    try {
      const response = await window.fetch(window.FIREBASE_SYNC_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: this.data.userId || 'anonymous_mage',
          saveData: this.data,
          timestamp: Date.now()
        })
      });
      if (response.ok) {
        this.firebaseConnected = true;
        return true;
      }
      return false;
    } catch (_err) {
      this.firebaseConnected = false;
      return false;
    }
  }

  getGold() {
    return this.data.gold || 0;
  }

  addGold(amount) {
    this.data.gold = Math.max(0, Math.floor((this.data.gold || 0) + amount));
    this.save();
    return this.data.gold;
  }

  isCharacterUnlocked(charId) {
    if (charId === 'petrus') return true;
    return this.data.unlockedCharacters.includes(charId);
  }

  unlockCharacter(charId) {
    const char = CHARACTERS_DATA.find((c) => c.id === charId);
    if (!char) return false;
    if (this.isCharacterUnlocked(charId)) return true;
    if (this.data.gold < char.unlockCost) return false;

    this.data.gold -= char.unlockCost;
    this.data.unlockedCharacters.push(charId);
    this.discoverItem(char.starterSkillId);
    this.save();
    return true;
  }

  selectCharacter(charId) {
    if (!this.isCharacterUnlocked(charId)) return false;
    this.data.selectedCharacterId = charId;
    this.save();
    return true;
  }

  getSelectedCharacterId() {
    return this.data.selectedCharacterId || 'petrus';
  }

  getTalentLevel(talentId) {
    return this.data.talents[talentId] || 0;
  }

  getTalentCost(talentId) {
    const item = TALENT_SHOP_ITEMS.find((t) => t.id === talentId);
    if (!item) return 999999;
    const lvl = this.getTalentLevel(talentId);
    if (lvl >= item.maxLevel) return null;
    return Math.floor(item.baseCost * Math.pow(item.costScale, lvl));
  }

  buyTalent(talentId) {
    const item = TALENT_SHOP_ITEMS.find((t) => t.id === talentId);
    if (!item) return false;
    const lvl = this.getTalentLevel(talentId);
    if (lvl >= item.maxLevel) return false;
    const cost = this.getTalentCost(talentId);
    if (this.data.gold < cost) return false;

    this.data.gold -= cost;
    this.data.talents[talentId] = lvl + 1;
    if (talentId === 'elemental_cloning') {
      this.unlockAchievement('clone_legion');
    }
    this.save();
    return true;
  }

  getTalentBonuses(t = this.data.talents) {
    return {
      damageMult: (t.elemental_power || 0) * 0.06,
      luckMult: (t.arcane_luck || 0) * 0.10,
      moveSpeedMult: (t.base_speed || 0) * 0.05,
      cooldownReduction: (t.casting_speed || 0) * 0.04,
      extraProjectiles: t.extra_shot || 0,
      petLimitBonus: t.supreme_tamer || 0,
      petPowerMult: (t.supreme_tamer || 0) * 0.20,
      extraDashCharges: t.ethereal_breath || 0,
      staminaRegenMult: (t.ethereal_breath || 0) * 0.15,
      cloneCount: t.elemental_cloning || 0
    };
  }

  discoverItem(id) {
    if (!id) return;
    if (!this.data.grimoireDiscovered.includes(id)) {
      this.data.grimoireDiscovered.push(id);
      this.save();
    }
  }

  unlockAchievement(achId) {
    if (!this.data.achievements.includes(achId)) {
      this.data.achievements.push(achId);
      this.save();
      return true;
    }
    return false;
  }

  recordRunEnd({ timeSeconds, level, kills, goldEarned }) {
    this.data.stats.totalRuns += 1;
    this.data.stats.totalKills += kills;
    this.data.stats.lastRunGoldEarned = Math.floor(goldEarned || 0);
    if (timeSeconds > this.data.stats.bestTimeSeconds) {
      this.data.stats.bestTimeSeconds = Math.floor(timeSeconds);
    }
    if (level > this.data.stats.highestLevel) {
      this.data.stats.highestLevel = level;
    }
    if (kills >= 100) this.unlockAchievement('first_blood');
    this.save();
  }

  /** Guarda o resultado e informa se é o melhor do mago (ou do dia, no Desafio). */
  recordResult(result) {
    if (this.sandboxBackup) return false;
    const { records } = this.data;
    const previous = this.getBestResult(result);
    if (result.mode === 'daily') {
      if (!previous || result.score > previous.score) records.daily[result.dateKey] = result;
    } else {
      records.normal[result.characterId] = [...(records.normal[result.characterId] || []), result];
    }
    this.data.records = sanitizeRecords(records);
    this.save();
    return !previous || result.score > previous.score;
  }

  getBestResult({ mode, characterId, dateKey }) {
    const { normal, daily } = this.data.records;
    return (mode === 'daily' ? daily[dateKey] : normal[characterId]?.[0]) || null;
  }

  setVfxOpacity(opacity) {
    this.data.settings.vfxOpacity = Math.max(0.2, Math.min(1.0, Number(opacity) || 1.0));
    this.saveSettings();
  }

  getMuted() {
    return Boolean(this.data.settings.muted);
  }

  setMuted(muted) {
    this.data.settings.muted = Boolean(muted);
    this.saveSettings();
  }

  getVolume() {
    return this.data.settings.volume ?? 1.0;
  }

  setVolume(volume) {
    const value = Number(volume);
    if (!Number.isFinite(value)) return;
    this.data.settings.volume = Math.max(0, Math.min(1, value));
    this.saveSettings();
  }

  getVfxOpacity() {
    return this.data.settings.vfxOpacity ?? 1.0;
  }

  /**
   * Debug Button #10: +10.000 Gold & Unlock all 10 Characters / Grimoire / Achievements
   */
  unlockAllDebug() {
    this.data.gold += 10000;
    this.data.unlockedCharacters = CHARACTERS_DATA.map((c) => c.id);
    const allIds = [
      ...ACTIVE_SKILLS.map((s) => s.id),
      ...PASSIVE_SKILLS.map((s) => s.id),
      ...SYNERGY_EVOLUTIONS.map((s) => s.id),
      ...DUAL_FUSIONS.map((s) => s.id),
      ...HERO_ACTIVES.map((s) => s.id),
      ...HERO_PASSIVES.map((s) => s.id)
    ];
    this.data.grimoireDiscovered = Array.from(new Set([...this.data.grimoireDiscovered, ...allIds]));
    this.data.achievements = ACHIEVEMENTS_DATA.map((a) => a.id);
    this.save();
  }
}

export const saveManager = new SaveManager();
export default saveManager;
