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

## Pedidos

Formato: `- [ ] De -> Para: o que precisa, em qual arquivo e por quê`

_Nenhum pedido aberto._

## Entregas

Formato: `- Agente: o que mudou, PR, testes rodados e capturas`

- Claude (`claude/c1-base`): B1 a B6 e B9 corrigidos com testes (`npm run qa:regression`); métodos de volume e mudo em `SaveManager`; `#zoeira-badge` controlado por `UIManager.setZoeira`; evento `boss:telegraph` com `{ bossId, x, y, radius, durationMs }`; simulador em `npm run sim`; chefes mais fracos até os 5 minutos.
- Antigravity: Ciclo 1 (contraste do piso e destaque do mago, B7 luz das magias com `p.sprite?.active`, B8 layout mobile em pé `390x844`, botão de mudo + slider de volume via `SoundManager.js` e `AudioControls.js`, selo `#zoeira-badge`, versionamento de `.agent/skills/`), branch `antigravity/c1-visual-audio-mobile` -> `ciclo-1`. Testes: `lint`, `balance`, `qa` e `build` 100% verdes; capturas de antes/depois (desktop `1280x720` e mobile `390x844`) verificadas.
