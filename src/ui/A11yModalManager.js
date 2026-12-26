/**
 * A11yModalManager.js
 * Gerenciador de Acessibilidade (WCAG 2.2) para Diálogos e Modais HTML.
 * - Gerenciamento de foco: Foco inicial no elemento interativo principal.
 * - Trap de foco: Impede que a tecla Tab escape para o fundo ou canvas.
 * - Restauração de foco: Devolve o foco ao botão de abertura ao fechar.
 * - Suporte a tecla Escape para fechar modais não-críticos.
 */

export class A11yModalManager {
  constructor() {
    this.stack = []; // Modais abertos, do mais antigo ao mais recente
    this.onKeyDown = this.handleKeyDown.bind(this);
  }

  get activeModal() {
    return this.stack[this.stack.length - 1]?.modal || null;
  }

  open(modalIdOrEl, triggerEl = null) {
    const modal = typeof modalIdOrEl === 'string' ? document.getElementById(modalIdOrEl) : modalIdOrEl;
    if (!modal) return;

    const reopened = this.stack.find((entry) => entry.modal === modal);
    this.stack = this.stack.filter((entry) => entry !== reopened);
    this.stack.push({
      modal,
      previousFocus: triggerEl || reopened?.previousFocus || document.activeElement
    });

    modal.classList.remove('hidden');
    modal.setAttribute('aria-hidden', 'false');
    modal.style.zIndex = 40 + this.stack.length; // o último a abrir fica na frente

    // Foco no primeiro elemento interagível (priorizando botões de fechamento ou primeiro botão útil)
    setTimeout(() => {
      if (this.activeModal !== modal) return;
      const focusable = this.getFocusableElements(modal);
      if (focusable.length > 0) {
        const preferred =
          focusable.find((el) => el.classList.contains('btn-primary-glow')) ||
          focusable.find((el) => el.classList.contains('btn-close')) ||
          focusable[0];
        preferred.focus();
      }
    }, 50);

    document.addEventListener('keydown', this.onKeyDown);
  }

  close(modalIdOrEl = null) {
    const modal = modalIdOrEl
      ? (typeof modalIdOrEl === 'string' ? document.getElementById(modalIdOrEl) : modalIdOrEl)
      : this.activeModal;
    if (!modal) return;

    modal.classList.add('hidden');
    modal.setAttribute('aria-hidden', 'true');

    const wasActive = this.activeModal === modal;
    const entry = this.stack.find((item) => item.modal === modal);
    this.stack = this.stack.filter((item) => item !== entry);
    if (this.stack.length === 0) document.removeEventListener('keydown', this.onKeyDown);

    // Fechar um modal que está por baixo não pode roubar o foco do que está na frente
    if (wasActive) entry.previousFocus?.focus?.();
  }

  closeAll() {
    const openModals = document.querySelectorAll('.modal-backdrop:not(.hidden)');
    for (const m of openModals) {
      m.classList.add('hidden');
      m.setAttribute('aria-hidden', 'true');
    }
    document.removeEventListener('keydown', this.onKeyDown);
    this.stack = [];
  }

  getFocusableElements(container) {
    const selector =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(container.querySelectorAll(selector)).filter((el) => {
      return el.offsetParent !== null || el.offsetWidth > 0 || el.offsetHeight > 0;
    });
  }

  handleKeyDown(e) {
    if (!this.activeModal) return;

    if (e.key === 'Escape') {
      // Modais que podem ser fechados livremente por Escape
      if (
        this.activeModal.id === 'shop-modal' ||
        this.activeModal.id === 'grimoire-modal' ||
        this.activeModal.id === 'records-modal' ||
        this.activeModal.id === 'debug-modal' ||
        this.activeModal.id === 'pause-modal'
      ) {
        e.preventDefault();
        const closeBtn = this.activeModal.querySelector('.btn-close');
        if (closeBtn) closeBtn.click();
        else this.close();
      }
      return;
    }

    if (e.key === 'Tab') {
      const focusable = this.getFocusableElements(this.activeModal);
      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first || !this.activeModal.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last || !this.activeModal.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  }
}

export const a11yModalManager = new A11yModalManager();
export default a11yModalManager;
