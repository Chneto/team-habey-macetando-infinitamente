import saveManager from '../../systems/SaveManager.js';
import soundManager from '../../systems/SoundManager.js';
import a11yModalManager from '../A11yModalManager.js';
import { CHARACTERS_DATA, getCharacterById } from '../../config/charactersData.js';
import { decodeResult, encodeResult, formatClock, getTodayKey } from '../../systems/RunResult.js';

let latestRunPayload = null;

function formatDateKey(dateKey) {
  const s = String(dateKey || '');
  if (s.length !== 8) return s || '--/--';
  return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(0, 4)}`;
}

function drawResultCardCanvas(canvas, result, isRecord = false) {
  if (!canvas || !result) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const mage = getCharacterById(result.characterId);
  const victory = Boolean(result.victory);

  // Dark fantasy background gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, victory ? '#1c1536' : '#160d1e');
  bg.addColorStop(1, '#080a14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Ornate border
  ctx.strokeStyle = victory ? '#fbbf24' : '#a855f7';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Header
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 13px "Segoe UI", sans-serif';
  const modeLabel = result.mode === 'daily'
    ? `TEAM HABEY • DESAFIO DO DIA (${formatDateKey(result.dateKey)})`
    : 'TEAM HABEY: MACETANDO INFINITAMENTE';
  ctx.fillText(modeLabel, 34, 48);

  // Outcome title
  ctx.fillStyle = victory ? '#fde047' : '#f87171';
  ctx.font = '900 32px Georgia, serif';
  ctx.fillText(victory ? '🏆 VITÓRIA SUPREMA' : '💀 FIM DE PARTIDA', 34, 92);

  if (isRecord) {
    ctx.fillStyle = '#10b981';
    ctx.font = '800 14px "Segoe UI", sans-serif';
    ctx.fillText('★ NOVO RECORDE PESSOAL', 430, 88);
  }

  // Mage & Score highlight
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 20px "Segoe UI", sans-serif';
  ctx.fillText(`Mago: ${mage.name}`, 34, 134);

  ctx.fillStyle = '#fde047';
  ctx.font = '900 38px Georgia, serif';
  ctx.fillText(`${result.score.toLocaleString('pt-BR')} PTS`, 34, 188);

  // Stats boxes
  const stats = [
    { label: 'TEMPO', value: formatClock(result.timeSec) },
    { label: 'NÍVEL', value: `Nv. ${result.level}` },
    { label: 'ABATES', value: String(result.kills) },
    { label: 'CHEFES', value: String(result.bosses) }
  ];
  stats.forEach((st, idx) => {
    const bx = 34 + idx * 165;
    const by = 212;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
    ctx.fillRect(bx, by, 150, 68);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, 150, 68);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.fillText(st.label, bx + 12, by + 22);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 22px "Segoe UI", sans-serif';
    ctx.fillText(st.value, bx + 12, by + 52);
  });

  // Shareable verification code footer
  const code = encodeResult(result);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(34, 300, w - 68, 44);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.strokeRect(34, 300, w - 68, 44);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 13px Consolas, monospace';
  ctx.fillText(`CÓDIGO: ${code}`, 48, 327);
}

function handleRunEndedUi(detail) {
  latestRunPayload = detail;
  const modal = document.getElementById('gameover-modal');
  const titleEl = document.getElementById('gameover-modal-title');
  const victoryBanner = document.getElementById('victory-banner');
  const cardWrap = document.getElementById('result-card-wrap');
  const cardCanvas = document.getElementById('result-card-canvas');
  const downloadBtn = document.getElementById('btn-download-result-card');
  if (!modal || !detail?.result) return;

  const { result, isRecord, isZoeira } = detail;
  const isVictory = Boolean(result.victory);
  modal.classList.toggle('is-victory', isVictory);

  if (titleEl) {
    titleEl.textContent = isVictory
      ? '🏆 VITÓRIA SUPREMA — A TRÍADE DO ECLIPSE FOI DERROTADA!'
      : '📊 RELATÓRIO FINAL DA PARTIDA & ANALYTICS DE DPS';
  }

  if (victoryBanner) {
    if (isVictory) {
      victoryBanner.textContent = isRecord
        ? `👑 NOVO RECORDE DE VITÓRIA: ${result.score.toLocaleString('pt-BR')} PONTOS!`
        : `👑 VITÓRIA CONQUISTADA: ${result.score.toLocaleString('pt-BR')} PONTOS!`;
      victoryBanner.classList.remove('hidden');
    } else if (isRecord && !isZoeira) {
      victoryBanner.textContent = `⭐ NOVO RECORDE PESSOAL: ${result.score.toLocaleString('pt-BR')} PONTOS!`;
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
      dailyBox.innerHTML = `<p class="records-empty">Nenhum Desafio do Dia concluído ainda (Hoje: ${formatDateKey(todayKey)}).</p>`;
    } else {
      dailyBox.innerHTML = dailyEntries
        .slice(0, 7)
        .map(([day, rec]) => {
          const mage = getCharacterById(rec.characterId);
          return `
            <div class="record-row ${day === todayKey ? 'is-today' : ''}">
              <span>📅 ${formatDateKey(day)} — <strong>${mage.name.split(',')[0]}</strong></span>
              <span>${rec.victory ? '🏆' : '💀'} <strong>${rec.score.toLocaleString('pt-BR')} pts</strong> • ⏱️ ${formatClock(rec.timeSec)} • Nv.${rec.level}</span>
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
                <span>#${i + 1} ${rec.victory ? '🏆' : '⭐'} <strong>${rec.score.toLocaleString('pt-BR')} pts</strong></span>
                <span>⏱️ ${formatClock(rec.timeSec)} • Nv.${rec.level} • 💀 ${rec.kills}</span>
              </li>
            `
          )
          .join('')
        : '<li class="records-empty">Sem partidas registradas</li>';

      return `
        <div class="record-mage-card">
          <h4>${char.icon || '🧙‍♂️'} ${char.name}</h4>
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
    output.textContent = '❌ Código inválido ou corrompido. Cole o texto completo copiado do jogo (HB1-...).';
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
      diffText = `🏆 Seu recorde está +${diff.toLocaleString('pt-BR')} pts à frente (${myBest.score.toLocaleString('pt-BR')} pts)!`;
    } else if (diff < 0) {
      diffText = `🔥 Seu amigo está +${Math.abs(diff).toLocaleString('pt-BR')} pts à frente (seu recorde: ${myBest.score.toLocaleString('pt-BR')} pts).`;
    } else {
      diffText = `🤝 Empate exato em ${myBest.score.toLocaleString('pt-BR')} pts!`;
    }
  }

  output.className = 'friend-code-result is-valid';
  output.innerHTML = `
    <div><strong>${parsed.mode === 'daily' ? `📅 Desafio do Dia (${formatDateKey(parsed.dateKey)})` : '⚔️ Partida Normal'}</strong> — ${mage.name}</div>
    <div>${parsed.victory ? '🏆 Vitória' : '💀 Derrota'} • <strong>${parsed.score.toLocaleString('pt-BR')} pts</strong> • ⏱️ ${formatClock(parsed.timeSec)} • Nv.${parsed.level} • 💀 ${parsed.kills} abates • 👑 ${parsed.bosses} chefes</div>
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
