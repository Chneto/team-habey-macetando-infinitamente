import soundManager from '../../systems/SoundManager.js';
import { icon } from '../icons.js';

function syncAudioControlsUi() {
  const muted = soundManager.getMuted();
  const volume = soundManager.getVolume();
  const pct = Math.round(volume * 100);
  const face = icon(muted || pct === 0 ? 'mute' : 'sound');

  const muteButtons = document.querySelectorAll('#btn-audio-mute, .btn-audio-mute');
  for (const btn of muteButtons) {
    btn.innerHTML = face;
    btn.setAttribute('aria-pressed', String(muted));
    btn.setAttribute('aria-label', muted ? 'Ativar som' : 'Silenciar som');
    btn.title = muted ? 'Som silenciado (clique para ativar)' : 'Silenciar som';
    btn.classList.toggle('is-muted', muted || pct === 0);
  }

  const sliders = document.querySelectorAll('#audio-volume-slider, .audio-volume-slider');
  for (const slider of sliders) {
    if (Number(slider.value) !== pct) {
      slider.value = String(pct);
    }
    slider.setAttribute('aria-valuetext', `${pct}%`);
  }

  const labels = document.querySelectorAll('#audio-volume-value, .audio-volume-value');
  for (const label of labels) {
    label.textContent = `${pct}%`;
  }
}

export function initAudioControls() {
  const muteButtons = document.querySelectorAll('#btn-audio-mute, .btn-audio-mute');
  for (const btn of muteButtons) {
    btn.addEventListener('click', () => {
      const nextMuted = !soundManager.getMuted();
      soundManager.setMuted(nextMuted);
      syncAudioControlsUi();
      if (!nextMuted) {
        soundManager.playButtonClick();
      }
    });
  }

  const sliders = document.querySelectorAll('#audio-volume-slider, .audio-volume-slider');
  for (const slider of sliders) {
    slider.addEventListener('input', (event) => {
      const pct = Math.min(100, Math.max(0, Number(event.target.value) || 0));
      soundManager.setVolume(pct / 100);
      if (pct > 0 && soundManager.getMuted()) {
        soundManager.setMuted(false);
      }
      syncAudioControlsUi();
    });
  }

  syncAudioControlsUi();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAudioControls, { once: true });
} else {
  initAudioControls();
}

export default { initAudioControls, syncAudioControlsUi };
