import { CHARACTERS_DATA, getCharacterById } from '../config/charactersData.js';
import { RunRandom } from './RunRandom.js';

/** Momento do relógio da partida em que o chefe final aparece. */
export const FINAL_BOSS_SEC = 840;
/** A partir daqui o cenário vai ficando roxo, anunciando a Tríade. */
export const ECLIPSE_SEC = 720;

const CODE_VERSION = 'HB1';
const CODE_PATTERN = /HB1(?:-[0-9A-Z]+){10}/i;
const PAR_TIME_SEC = 1800;

const pad = (n) => String(n).padStart(2, '0');
export const formatClock = (sec) => `${pad(Math.floor(sec / 60))}:${pad(Math.floor(sec % 60))}`;

export function getTodayKey(date = new Date()) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
}

/** Desafio do Dia: mesma seed e mesmo mago para todos, liberado ou não. */
export function getDailyChallenge(dateKey = getTodayKey()) {
  const seed = `desafio-${dateKey}`;
  return { dateKey, seed, characterId: new RunRandom(seed).pick('mago', CHARACTERS_DATA).id };
}

/**
 * clockSec é o relógio da partida, que trava durante chefes; timeSec é o tempo jogado.
 * Pontuar pelo relógio impede ganhar pontos só enrolando um chefe.
 */
export function computeScore({ clockSec, timeSec, level, kills, bosses, victory }) {
  const survival = Math.min(clockSec, FINAL_BOSS_SEC) * 5;
  const speedBonus = victory ? 3000 + Math.max(0, PAR_TIME_SEC - timeSec) * 3 : 0;
  return survival + kills + level * 20 + bosses * 200 + speedBonus;
}

function checksum(body) {
  return Math.floor(new RunRandom(body).at('soma') * 36 ** 4)
    .toString(36)
    .padStart(4, '0')
    .toUpperCase();
}

/** Código curto para colar no grupo. A soma pega erro de digitação, não trapaça. */
export function encodeResult(r) {
  const body = [
    CODE_VERSION,
    r.mode === 'daily' ? 'D' : 'L',
    ...[r.dateKey, r.clockSec, r.timeSec, r.level, r.kills, r.bosses].map((n) => Number(n).toString(36)),
    r.characterId,
    r.victory ? 'V' : 'X'
  ]
    .join('-')
    .toUpperCase();
  return `${body}-${checksum(body)}`;
}

/** Aceita o código sozinho ou no meio de uma mensagem. Retorna null se for inválido. */
export function decodeResult(text) {
  const code = String(text).match(CODE_PATTERN)?.[0].toUpperCase();
  if (!code) return null;
  const cut = code.lastIndexOf('-');
  if (checksum(code.slice(0, cut)) !== code.slice(cut + 1)) return null;

  const parts = code.slice(0, cut).split('-');
  const [dateKey, clockSec, timeSec, level, kills, bosses] = parts.slice(2, 8).map((p) => parseInt(p, 36));
  const characterId = parts[8].toLowerCase();
  if (!CHARACTERS_DATA.some((c) => c.id === characterId)) return null;

  const result = {
    mode: parts[1] === 'D' ? 'daily' : 'normal',
    dateKey: String(dateKey),
    characterId,
    victory: parts[9] === 'V',
    clockSec,
    timeSec,
    level,
    kills,
    bosses
  };
  return { ...result, score: computeScore(result) };
}

export function buildShareText(r) {
  const day = `${r.dateKey.slice(6)}/${r.dateKey.slice(4, 6)}`;
  return [
    r.mode === 'daily' ? `⚔️ Team Habey: Desafio do Dia ${day}` : '⚔️ Team Habey',
    `${r.victory ? '🏆 Vitória' : '💀 Derrota'} com ${getCharacterById(r.characterId).name}: ${r.score.toLocaleString('pt-BR')} pontos`,
    `⏱️ ${formatClock(r.timeSec)} | Nv. ${r.level} | ${r.kills} abates | ${r.bosses} chefes`,
    encodeResult(r)
  ].join('\n');
}
