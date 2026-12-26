import saveManager from '../../systems/SaveManager.js';
import soundManager from '../../systems/SoundManager.js';
import a11yModalManager from '../A11yModalManager.js';
import { icon } from '../icons.js';
import { CHARACTERS_DATA, getCharacterById } from '../../config/charactersData.js';
import { decodeResult, encodeResult, formatClock, getTodayKey } from '../../systems/RunResult.js';

let latestRunPayload = null;

function formatDateKey(dateKey) {
  const s = String(dateKey || '');
  if (s.length !== 8) return s || '--/--';
  return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(0, 4)}`;
}

function drawResultCardCanvas(canvas, result, isRecord = false, art = null) {
  const ctx = canvas?.getContext('2d');
  if (!ctx || !result) return;
  const { width: w, height: h } = canvas;
  const mage = getCharacterById(result.characterId);
  const text = (str, x, y, size, color, weight = 600) => {
    ctx.font = `${weight} ${size}px "Jersey 20", "Trebuchet MS", sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  };

  ctx.fillStyle = '#1d2130';
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(560, 190, 10, 560, 190, 250);
  glow.addColorStop(0, `${mage.hexColor}88`);
  glow.addColorStop(1, `${mage.hexColor}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = result.victory ? '#f5c451' : '#4b5375';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  text('Team Habey', 36, 56, 26, '#f0e8d6');
  text(result.mode === 'daily' ? `Desafio do Dia ${formatDateKey(result.dateKey)}` : 'Macetando infinitamente', 36, 82, 18, '#ff8a3c', 500);
  text(result.victory ? 'Vitória!' : 'Fim da partida', 36, 142, 40, result.victory ? '#f5c451' : '#ff9d8d');
  text(`${result.score.toLocaleString('pt-BR')} pontos`, 36, 190, 36, '#f0e8d6');
  if (isRecord) text('Novo recorde!', 36, 216, 20, '#7cc35a');

  const stats = [['Tempo', formatClock(result.timeSec)], ['Nível', result.level], ['Derrotados', result.kills], ['Chefes', result.bosses]];
  stats.forEach(([label, value], i) => {
    text(label, 36 + i * 104, 250, 16, '#b1aebf', 500);
    text(String(value), 36 + i * 104, 278, 25, '#f0e8d6');
  });
  text(encodeResult(result), 36, 324, 16, '#b1aebf', 500);

  text(mage.name.split(',')[0], 500, 324, 26, mage.hexColor);
  ctx.imageSmoothingEnabled = false;
  if (art) ctx.drawImage(art, 0, 0, 216, 216, 460, 66, 216, 216);
  else {
    const image = new Image();
    image.onload = () => drawResultCardCanvas(canvas, result, isRecord, image);
    image.src = `assets/sprites/${mage.spriteKey}_hd.png`;
  }
}

function handleRunEndedUi(detail) {
  latestRunPayload = detail;
  const modal = document.getElementById('gameover-modal');
  const victoryBanner = document.getElementById('victory-banner');
  const cardWrap = document.getElementById('result-card-wrap');
  const cardCanvas = document.getElementById('result-card-canvas');
  const downloadBtn = document.getElementById('btn-download-result-card');
  if (!modal || !detail?.result) return;

  const { result, isRecord, isZoeira } = detail;
  const isVictory = Boolean(result.victory);
  modal.classList.toggle('is-victory', isVictory);

  if (victoryBanner) {
    if (isVictory) {
      victoryBanner.textContent = isRecord
        ? `Vitória com recorde novo: ${result.score.toLocaleString('pt-BR')} pontos`
        : `A Tríade do Eclipse foi derrotada: ${result.score.toLocaleString('pt-BR')} pontos`;
      victoryBanner.classList.remove('hidden');
    } else if (isRecord && !isZoeira) {
      victoryBanner.textContent = `Recorde novo: ${result.score.toLocaleString('pt-BR')} pontos`;
      victoryBanner.classList.remove('hidden');
    } else {
      victoryBanner.classList.add('hidden');
    }
  }

  if (cardWrap && cardCanvas) {
    if (isZoeira) {
      cardWrap.classList.add('hidden');
    } else {
      drawResultCardCanvas(cardCanvas, result, isRecord);
      cardWrap.classList.remove('hidden');
    }
  }

  if (downloadBtn) {
    downloadBtn.classList.toggle('hidden', Boolean(isZoeira));
  }
}

function renderRecordsModal() {
  const dailyBox = document.getElementById('records-daily-list');
  const normalBox = document.getElementById('records-normal-list');
  const records = saveManager.data?.records || { normal: {}, daily: {} };

  if (dailyBox) {
    const todayKey = getTodayKey();
    const dailyEntries = Object.entries(records.daily || {}).sort((a, b) => b[0].localeCompare(a[0]));
    if (dailyEntries.length === 0) {
      dailyBox.innerHTML = `<p class="records-empty">Você ainda não jogou nenhum Desafio do Dia. O de hoje está esperando no menu.</p>`;
    } else {
      dailyBox.innerHTML = dailyEntries
        .slice(0, 7)
        .map(([day, rec]) => {
          const mage = getCharacterById(rec.characterId);
          return `
            <div class="record-row ${day === todayKey ? 'is-today' : ''}">
              <span>${formatDateKey(day)} com <strong>${mage.name.split(',')[0]}</strong></span>
              <span>${icon(rec.victory ? 'trophy' : 'skull', 16)} <strong>${rec.score.toLocaleString('pt-BR')} pontos</strong>, ${formatClock(rec.timeSec)}, nível ${rec.level}</span>
            </div>
          `;
        })
        .join('');
    }
  }

  if (normalBox) {
    const cardsHtml = CHARACTERS_DATA.map((char) => {
      const list = records.normal?.[char.id] || [];
      const rows = list.length > 0
        ? list
          .map(
            (rec, i) => `
              <li>
                <span>${i + 1}º ${icon(rec.victory ? 'trophy' : 'star', 16)} <strong>${rec.score.toLocaleString('pt-BR')}</strong></span>
                <span>${formatClock(rec.timeSec)}, nível ${rec.level}</span>
              </li>
            `
          )
          .join('')
        : '<li class="records-empty">Nenhuma partida ainda</li>';

      return `
        <div class="record-mage-card">
          <h4>${icon(char.element)}${char.name.split(',')[0]}</h4>
          <ol class="record-mage-list">${rows}</ol>
        </div>
      `;
    }).join('');
    normalBox.innerHTML = cardsHtml;
  }
}

function handleCompareFriendCode() {
  const input = document.getElementById('friend-code-input');
  const output = document.getElementById('friend-code-result');
  if (!input || !output) return;

  const parsed = decodeResult(input.value.trim());
  if (!parsed) {
    output.className = 'friend-code-result is-error';
    output.textContent = 'Esse código não é válido. Copie de novo a mensagem inteira que o jogo gerou, com o trecho HB1-...';
    return;
  }

  const mage = getCharacterById(parsed.characterId);
  const myBest = saveManager.getBestResult?.({
    mode: parsed.mode,
    characterId: parsed.characterId,
    dateKey: parsed.dateKey
  });

  let diffText = 'Você ainda não tem recorde neste modo/mago.';
  if (myBest) {
    const diff = myBest.score - parsed.score;
    if (diff > 0) {
      diffText = `Você está ${diff.toLocaleString('pt-BR')} pontos na frente, com ${myBest.score.toLocaleString('pt-BR')}.`;
    } else if (diff < 0) {
      diffText = `Seu amigo está ${Math.abs(diff).toLocaleString('pt-BR')} pontos na frente. Seu recorde é ${myBest.score.toLocaleString('pt-BR')}.`;
    } else {
      diffText = `Empate exato em ${myBest.score.toLocaleString('pt-BR')} pontos!`;
    }
  }

  output.className = 'friend-code-result is-valid';
  output.innerHTML = `
    <div><strong>${parsed.mode === 'daily' ? `Desafio do Dia de ${formatDateKey(parsed.dateKey)}` : 'Partida normal'}</strong> com ${mage.name}</div>
    <div>${parsed.victory ? 'Vitória' : 'Derrota'} com <strong>${parsed.score.toLocaleString('pt-BR')} pontos</strong> em ${formatClock(parsed.timeSec)}: nível ${parsed.level}, ${parsed.kills} derrotados e ${parsed.bosses} chefes</div>
    <div class="friend-code-diff">${diffText}</div>
  `;
}

export function initCiclo2Ui() {
  const openRecordsBtn = document.getElementById('btn-open-records');
  const closeRecordsBtn = document.getElementById('btn-close-records');
  const recordsModal = document.getElementById('records-modal');

  if (openRecordsBtn && recordsModal) {
    openRecordsBtn.addEventListener('click', () => {
      soundManager.playButtonClick();
      renderRecordsModal();
      a11yModalManager.open(recordsModal, openRecordsBtn);
    });
  }

  if (closeRecordsBtn && recordsModal) {
    closeRecordsBtn.addEventListener('click', () => {
      soundManager.playButtonClick();
      a11yModalManager.close(recordsModal);
    });
  }

  const compareBtn = document.getElementById('btn-compare-code');
  if (compareBtn) {
    compareBtn.addEventListener('click', () => {
      soundManager.playButtonClick();
      handleCompareFriendCode();
    });
  }

  const downloadBtn = document.getElementById('btn-download-result-card');
  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
      const canvas = document.getElementById('result-card-canvas');
      if (!canvas || !latestRunPayload?.result) return;
      soundManager.playButtonClick();
      const link = document.createElement('a');
      link.download = `team-habey-${latestRunPayload.result.characterId}-${latestRunPayload.result.score}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    });
  }

  window.addEventListener('habey:run-ended', (event) => {
    handleRunEndedUi(event.detail);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCiclo2Ui, { once: true });
} else {
  initCiclo2Ui();
}

export default { initCiclo2Ui, renderRecordsModal, drawResultCardCanvas };
