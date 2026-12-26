function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

function generator(state) {
  let s = state;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Sorteio da partida. A mesma seed gera as mesmas ondas, baús, afixos e cartas.
 * Cada assunto tem sua própria sequência: abrir um baú a mais não muda as ondas de ninguém.
 */
export class RunRandom {
  constructor(seed = Math.floor(Math.random() * 4294967296)) {
    this.seed = String(seed);
    this.streams = new Map();
  }

  /** Próximo número (0 a 1) da sequência de um assunto. */
  next(subject) {
    if (!this.streams.has(subject)) this.streams.set(subject, generator(hash(`${this.seed}|${subject}`)));
    return this.streams.get(subject)();
  }

  pick(subject, list) {
    return list[Math.floor(this.next(subject) * list.length)];
  }

  /** Número fixo para uma chave: não depende de quantos sorteios já aconteceram. */
  at(...key) {
    return generator(hash([this.seed, ...key].join('|')))();
  }
}

export default RunRandom;
