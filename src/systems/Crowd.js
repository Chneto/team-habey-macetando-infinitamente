const CELL = 40;
const SIDE = 32; // a grade se repete a cada 32 células; quem está longe cai fora pela distância
const MAX_ENEMIES = 1024;
const MAX_NEIGHBORS = 12; // teto por inimigo: um amontoado não pesa mais que uma fila
const REACH = 26;
const PUSH = 46;

const heads = new Int16Array(SIDE * SIDE);
const next = new Int16Array(MAX_ENEMIES);
const cellOf = (v) => Math.floor(v / CELL) & (SIDE - 1);
const mingles = (e) => !e.isDead && !e.isBoss && !e.isMiniBoss && !e.stampedeVelocity && e.sprite?.active;

/**
 * Inimigos comuns abrem espaço entre si. O empurrão guardado em crowdPush é só para os lados de quem
 * vai até o mago (positivo = à esquerda do caminho), então ninguém chega antes nem depois por causa dele.
 */
export function spreadCrowd(enemies, px, py, deltaMs) {
  const count = Math.min(enemies.length, MAX_ENEMIES);
  heads.fill(-1);
  for (let i = 0; i < count; i++) {
    const e = enemies[i];
    if (!mingles(e)) continue;
    const cell = cellOf(e.sprite.y) * SIDE + cellOf(e.sprite.x);
    next[i] = heads[cell];
    heads[cell] = i;
  }

  const ease = 1 - Math.exp(-deltaMs / 90);
  for (let i = 0; i < count; i++) {
    const e = enemies[i];
    if (!mingles(e)) continue;
    const { x, y } = e.sprite;
    const dist = Math.hypot(px - x, py - y) || 1;
    const sideX = -(py - y) / dist;
    const sideY = (px - x) / dist;
    const cx = cellOf(x);
    const cy = cellOf(y);
    let push = 0;
    let found = 0;
    for (let c = 0; c < 9 && found < MAX_NEIGHBORS; c++) {
      const cell = ((cy + Math.floor(c / 3) - 1) & (SIDE - 1)) * SIDE + ((cx + (c % 3) - 1) & (SIDE - 1));
      for (let j = heads[cell]; j !== -1 && found < MAX_NEIGHBORS; j = next[j]) {
        if (j === i) continue;
        const other = enemies[j];
        const dx = x - other.sprite.x;
        const dy = y - other.sprite.y;
        const room = REACH * (e.baseScale + other.baseScale) * 0.5;
        const gap = Math.hypot(dx, dy);
        if (gap >= room) continue;
        found += 1;
        const side = dx * sideX + dy * sideY;
        // um exatamente atrás do outro: o sorteio de cada um decide o lado
        const way = Math.abs(side) > 1 ? Math.sign(side) : e.phaseOffset > other.phaseOffset ? 1 : -1;
        push += way * (1 - gap / room);
      }
    }
    // quem tem mais vizinhos de um lado sai mais rápido; é isso que desmancha o bolo
    const wanted = (push / (1 + Math.abs(push) * 0.35)) * PUSH * Math.min(1, dist / 60);
    e.crowdPush += (wanted - e.crowdPush) * ease;
  }
}
