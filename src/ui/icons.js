import { ICON_ALIASES, ICON_ORDER } from '../config/icons.js';

const index = new Map(ICON_ORDER.map((id, i) => [id, i]));
const place = (id) => index.get(ICON_ALIASES[id] || id) ?? index.get('star');

/** Desenho do jogo no lugar de emoji, que muda de cara em cada computador. */
export const icon = (id, size) => `<i class="ico" style="--i:${place(id)}${size ? `;--s:${size}px` : ''}"></i>`;

/** Fundo com os quatro quadros de respiração do personagem; o CSS (.strip) faz a animação. */
export const portrait = (spriteKey) => `url("${`assets/sprites/${spriteKey}_hd.png`}")`;

const absolute = (url) => new window.URL(url, document.baseURI).href;
document.documentElement.style.setProperty('--icons', `url("${absolute('assets/sprites/ui_icons.png')}")`);
for (const el of document.querySelectorAll('[data-ico]')) el.style.setProperty('--i', place(el.dataset.ico));
