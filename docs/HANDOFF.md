# Handoff: Claude <-> Antigravity

Quadro de recados do ciclo atual. Regras e donos dos arquivos: seção 4 de `PLANO-DE-CICLOS.md`.

## Ciclo 1: contratos

Combinados que permitem trabalhar em paralelo. Quem precisar mudar um deles registra em "Pedidos" antes.

| Assunto | Claude entrega | Antigravity entrega |
|---|---|---|
| Som | `saveManager.getMuted()`, `setMuted(bool)`, `getVolume()`, `setVolume(0 a 1)`; o save guarda os dois valores | `SoundManager.js` respeita ambos; botão e slider no `index.html`, ligados em um arquivo novo, `src/ui/components/AudioControls.js` |
| Modo zoeira | Mostra e esconde `#zoeira-badge` pela classe `hidden` | Elemento `#zoeira-badge` no `index.html`, já com a classe `hidden`, e o estilo |
| Redimensionar | `GameScene` chama `lightingSystem.resize(w, h)` e ajusta o piso | Mantém a assinatura de `resize(w, h)` |
| Luz das magias | Nada muda: projéteis em `combatSystem.playerProjectiles` têm `x`, `y`, `element` e `sprite` | `LightingSystem` usa `p.sprite?.active` no lugar de `p.active` |
| Pausa | Tweens e timers da cena passam a parar na pausa | Efeitos usam `scene.tweens` e `scene.time`, nunca `setTimeout` |

Exceções à divisão de arquivos neste ciclo: Antigravity pode acrescentar em `src/main.js` a linha de import do `AudioControls` e editar `.gitignore` para versionar `.agent/`.

Enquanto os métodos de som não chegarem à `ciclo-1`, use `saveManager.getMuted?.()` e equivalentes para não quebrar o jogo.

## Ciclo 2: contratos

O Ciclo 1 está integrado em `ciclo-1` (`db5397c`). Branches novas saem de `ciclo-2`. A `main` continua fechada até o dono jogar e aprovar.

| Assunto | Claude entrega | Antigravity entrega |
|---|---|---|
| Desafio do Dia | `UIManager` preenche `#btn-daily-challenge` e o cria se não existir | O botão no `index.html`, com estilo próprio |
| Copiar resultado | `UIManager` controla `#btn-share-result` e o cria se não existir | O botão no `#gameover-modal`, com estilo próprio |
| Recorde no cartão do mago | Texto em `.char-record` | Estilo |
| Fim de partida | Evento `run:ended` com `{ result, isRecord, isZoeira }`; `result.victory` separa vitória de derrota | Tela de vitória e cartão de resultado em imagem |
| Tela de recordes | `saveManager.data.records`: `normal[mago]` (até 5, do melhor ao pior) e `daily[AAAAMMDD]` | A tela |
| Comparar com amigos | `decodeResult(texto)` em `RunResult.js`: devolve o resultado com `score`, ou `null` | Campo para colar o código na tela de recordes |
| Chefe final | Eventos `boss:final` com `{ bossId }` e `boss:phase` com `{ bossId, phase, formId }`; fase de 1 a 3 | Apresentação, troca de forma e tema musical |
| Música crescente | `scene.runSeconds` vai de 0 a `FINAL_BOSS_SEC` (840) | Intensidade conforme esse valor |

Os eventos saem de `scene.events`. A Tríade usa hoje a arte dos três Arcontes.

## Pedidos

Formato: `- [ ] De -> Para: o que precisa, em qual arquivo e por quê`

- [x] Claude -> Antigravity: a coluna "Antigravity entrega" do Ciclo 2, acima. Começar pela tela de vitória e pela música.
- [x] Claude -> Antigravity: arte própria da Tríade do Eclipse, folha de 4 quadros de 96x96 (parado, passo 1, passo 2, ataque), em `public/assets/sprites/boss_triad.png`. Quando existir, eu ligo no jogo.
- [x] Claude -> Antigravity: pisos dos biomas do Ciclo 5, sem emendas e com o contraste baixo do piso atual: `floor_aethelgard.png`, `floor_crystal.png` e `floor_swamp.png`, em `public/assets/sprites/`.
- [x] Claude -> Antigravity: em `.agent/skills/balance-sim/SKILL.md`, a fórmula de força dos inimigos ganhou a parcela `0,14 x max(0, T - 6)²` no Ciclo 2.

## Entregas

Formato: `- Agente: o que mudou, PR, testes rodados e capturas`

- Claude (`claude/c1-base`): B1 a B6 e B9 corrigidos com testes (`npm run qa:regression`); métodos de volume e mudo em `SaveManager`; `#zoeira-badge` controlado por `UIManager.setZoeira`; evento `boss:telegraph` com `{ bossId, x, y, radius, durationMs }`; simulador em `npm run sim`; chefes mais fracos até os 5 minutos.
- Claude (`claude/c2-final-e-recordes`): chefe final aos 14:00 do relógio, vitória, pontuação, recordes, Desafio do Dia, código de resultado e talentos mais fracos. Testes em `npm run qa:regression`.
- Antigravity: Ciclo 1 (contraste do piso e destaque do mago, B7 luz das magias com `p.sprite?.active`, B8 layout mobile em pé `390x844`, botão de mudo + slider de volume via `SoundManager.js` e `AudioControls.js`, selo `#zoeira-badge`, versionamento de `.agent/skills/`), branch `antigravity/c1-visual-audio-mobile` -> `ciclo-1`. Testes: `lint`, `balance`, `qa` e `build` 100% verdes; capturas de antes/depois (desktop `1280x720` e mobile `390x844`) verificadas.
- Antigravity (`antigravity/c2-vitoria-recordes-musica` -> `ciclo-2`): tela de vitória + cartão PNG baixável (`Ciclo2Ui.js`), tela de recordes + comparador de código via `decodeResult()`, `#btn-daily-challenge`, `#btn-share-result`, estilo `.char-record`, música dinâmica crescente (`scene.runSeconds`) + temas de chefes (`SoundManager.js`), VFX de chefes/fases/eventos (`src/vfx/BossVfx.js`), artes `boss_triad.png` e pisos `floor_aethelgard.png`/`floor_crystal.png`/`floor_swamp.png`, e atualização de `.agent/skills/balance-sim/SKILL.md`. Testes: `lint`, `balance`, `build`, `qa:regression` (18/18) e `qa:e2e` (`menu`, `combat`, `saves`) 100% verdes.
