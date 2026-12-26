import soundManager from '../systems/SoundManager.js';
import a11yModalManager from './A11yModalManager.js';

const REPEAT_MS = 170;
const DEAD_ZONE = 0.28;
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Setas do teclado e controle andam pelos botões de qualquer tela; na partida o controle move o mago. */
class InputNavigator {
  constructor() {
    this.stick = { x: 0, y: 0 };
    this.held = [];
    this.nextMoveAt = 0;
    window.addEventListener('keydown', (e) => this.onKey(e));
    window.addEventListener('gamepadconnected', () => {
      if (this.polling) return;
      this.polling = true;
      this.poll();
    });
  }

  get scene() {
    const scene = window.__HABEY_SCENE__;
    return scene?.scene?.isActive() ? scene : null;
  }

  /** Tela que recebe a navegação agora, ou null durante o combate. */
  get screen() {
    const menu = document.getElementById('menu-screen');
    return a11yModalManager.activeModal || (menu.classList.contains('hidden') ? null : menu);
  }

  onKey(e) {
    const dir = ARROWS[e.key];
    if (!dir || !this.screen || e.ctrlKey || e.altKey || e.metaKey) return;
    const { type } = document.activeElement || {};
    if (type === 'text' || (type === 'range' && dir[0])) return;
    e.preventDefault();
    this.move(...dir);
  }

  move(dx, dy) {
    const screen = this.screen;
    const items = a11yModalManager.getFocusableElements(screen);
    const from = document.activeElement;
    if (!items.includes(from)) {
      items[0]?.focus();
      return;
    }
    const a = from.getBoundingClientRect();
    let best = null;
    let bestScore = Infinity;
    for (const el of items) {
      if (el === from) continue;
      const b = el.getBoundingClientRect();
      const ahead = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : dy > 0 ? b.top - a.bottom : a.top - b.bottom;
      if (ahead < -6) continue;
      // quem está alinhado ganha de quem está perto mas torto
      const aside = dx
        ? Math.max(0, b.top - a.bottom, a.top - b.bottom) * 4 + Math.abs(b.top + b.bottom - a.top - a.bottom) / 2
        : Math.max(0, b.left - a.right, a.left - b.right) * 2 + Math.abs(b.left + b.right - a.left - a.right) / 8;
      const score = Math.max(0, ahead) + aside;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }
    if (best) {
      best.focus();
      soundManager.playMenuMove();
      best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else if (dy) {
      (screen.querySelector('.grimoire-scroll, .modal-window') || screen).scrollBy({ top: dy * 140 });
    }
  }

  adjust(dx) {
    const el = document.activeElement;
    if (el?.type !== 'range' || !dx) return false;
    el.value = String(Number(el.value) + dx * 5);
    el.dispatchEvent(new window.Event('input', { bubbles: true }));
    return true;
  }

  poll() {
    const pad = Array.from(navigator.getGamepads()).find(Boolean);
    if (!pad) {
      this.stick = { x: 0, y: 0 };
      this.polling = false;
      return;
    }
    requestAnimationFrame(() => this.poll());

    const down = pad.buttons.map((b) => b.pressed);
    const pressed = (i) => down[i] && !this.held[i];
    const push = Math.hypot(pad.axes[0], pad.axes[1]);
    let x = push > DEAD_ZONE ? pad.axes[0] : 0;
    let y = push > DEAD_ZONE ? pad.axes[1] : 0;
    x += (down[15] ? 1 : 0) - (down[14] ? 1 : 0);
    y += (down[13] ? 1 : 0) - (down[12] ? 1 : 0);
    this.stick = { x, y };

    const screen = this.screen;
    if (screen) {
      const now = performance.now();
      if (!x && !y) this.nextMoveAt = 0;
      else if (now >= this.nextMoveAt) {
        this.nextMoveAt = now + (this.nextMoveAt ? REPEAT_MS : REPEAT_MS * 2);
        const sideways = Math.abs(x) > Math.abs(y);
        if (!sideways || !this.adjust(Math.sign(x))) this.move(sideways ? Math.sign(x) : 0, sideways ? 0 : Math.sign(y));
      }
      if (pressed(0)) {
        if (screen.contains(document.activeElement)) document.activeElement.click();
        else this.move(0, 1);
      }
      if (pressed(1) || pressed(9)) {
        document.body.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      }
    } else if (this.scene) {
      if (pressed(0) || pressed(1) || pressed(5) || pressed(7)) this.scene.player.tryDash(this.scene.gameTimeMs);
      if (pressed(9)) this.scene.uiManager.togglePause(true);
    }
    this.held = down;
  }
}

export const inputNavigator = new InputNavigator();
export default inputNavigator;
