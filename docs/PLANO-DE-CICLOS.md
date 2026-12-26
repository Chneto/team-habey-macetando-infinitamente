# Plano de Ciclos: Claude + Antigravity

> Status: **aprovado em 2026-12-25**. Base analisada: commit `e2e4d3e`.
> Substitui o loop de 20 etapas do `roadmap.md` como plano ativo.

## 1. O que foi decidido

| Tema | Decisão do dono do projeto |
|---|---|
| Objetivo | Diversão com amigos, disputando recordes |
| Partida | 15 a 20 min, com final e vitória |
| Plataforma | PC primeiro; celular apenas utilizável |
| Conteúdo | Chefes com personalidade, armas e fusões, mapas e biomas |
| Painel DEV | Vira "modo zoeira": não conta recorde nem salva ouro |
| Divisão | Por especialidade |
| Publicação | O dono joga e aprova cada ciclo antes de ir para a `main` |

**Fora do plano:** co-op, servidor, monetização, redesenho para celular, novos magos.

**Seria um fracasso se:** os testes passassem e ninguém do grupo quisesse jogar a segunda partida.

## 2. Diagnóstico

Lint, balance, build e QA passam. As falhas abaixo escapam porque o QA aciona quase tudo por atalhos internos, e o `balance` valida receitas e fórmulas, mas não simula combate.

### Confirmado rodando o jogo

| # | Problema | Onde |
|---|---|---|
| B1 | ESC não pausa: dois ouvintes abrem e fecham o menu na mesma tecla | `GameScene.setupInputs`, `UIManager.bindGlobalUiEvents` |
| B2 | ESC durante o level-up abre a pausa por cima; ao continuar, a partida fica congelada | `UIManager.togglePause` |
| B3 | Abrir e fechar o painel DEV com o jogo pausado religa a física | `DebugPanel.close` |
| B4 | Buffs com prazo expiram durante a pausa, pois usam o relógio real | `performance.now()` em várias classes |
| B5 | O Titã do nível 10 é pulado ao ganhar vários níveis de uma vez (ex.: 5 para 15) | `SpawnSystem.update` |
| B6 | Aumentar a janela deixa parte da tela sem chão e sem iluminação | `GameScene`, `LightingSystem.resize` nunca é chamado |
| B7 | Magias não iluminam: a luz exige `p.active`, que os projéteis não têm | `LightingSystem.update` |
| B8 | No celular em pé, a barra de vida some, o botão DEV é cortado e os controles cobrem os slots | `css/style.css` |
| B9 | O painel DEV funciona no build de produção e grava +10.000 de ouro | `DebugPanel`, `index.html` |

### Dificuldade

Uma partida por linha, com bot simples. Serve como indício, não como estatística.

| Mago | Talentos | Tempo jogado | Resultado |
|---|---|---|---|
| Petrus parado | nenhum | 12 s | morreu |
| Ignis | nenhum | 57 s | morreu |
| Petrus | nenhum | 65 s | morreu |
| Zephyr | nenhum | 77 s | morreu |
| Solarius | nenhum | 83 s | morreu |
| Petrus | todos no máximo | 480 s | vivo no nível 94 (limite do teste) |

- Nas quatro mortes em movimento havia um **Titã de Ascensão** vivo. O Boss Principal só viria aos 150 s. O nível 10 chega em cerca de 1 min, e o Titã nasce com mais de 14.000 de vida antes do escalonamento. É a principal suspeita.
- Com talentos no máximo, o jogador quase não perde vida.

### Confirmado por leitura do código

- **Promessas não cumpridas.** Todas as evoluções usam o ataque genérico com números maiores. Não existem: crítico garantido (Zero Absoluto), cura solar (Deus Sol), dano triplo (Espaço-Tempo), abates que viram ouro (Apocalipse Dourado), roubo de vida (Floresta Carnívora) e sucção de gemas (Horizonte de Eventos).
- **Chefes iguais.** Todos compartilham leque de tiros e círculo no chão. Mudam arte, atributos e afixos sorteados.
- **Relatório de dano inflado.** Parte do dano das reações é somada duas vezes.
- **`DamageCalculator.js` é código morto**, e sua fórmula difere da usada no jogo.
- **Som.** Só há efeitos sintetizados. Não há música nem botão de mudo.
- **Governança defasada.** `agents.md` cita `EnemySpawner.js`, `weaponsData.js` e a maga Marina, que não existem. A pasta `.agent/` está fora do Git.

### Visual

O piso tem contraste mais forte que os personagens e esconde o mago. É o item visual de maior retorno.

### Desempenho

A lógica por quadro custou 5,4 ms (mediana) com 220 inimigos e 5,8 ms com 300, sem contar a renderização. O orçamento a 60 FPS é 16,7 ms. **Não há urgência em criar pools**: medir em placa de vídeo real antes de otimizar.

## 3. Caminhos considerados

| Caminho | Vantagem | Custo |
|---|---|---|
| **A. Base curta, depois conteúdo (escolhido)** | Cada ciclo entrega algo jogável sobre uma base confiável | O conteúdo novo começa no ciclo 3 |
| B. Conteúdo primeiro | Novidade imediata | Chefes novos seriam ajustados sobre dificuldade quebrada e refeitos |
| C. Manter as 20 etapas | Já está escrito | 16 papéis e muita burocracia para um projeto entre amigos |

## 4. Como os dois trabalham juntos

### Donos dos arquivos

| Claude | Antigravity |
|---|---|
| `src/systems/CombatSystem.js`, `SpawnSystem.js`, `SaveManager.js`, `combat/` | `src/systems/AnimationSystem.js`, `LightingSystem.js`, `FloatingTextSystem.js`, `SoundManager.js`, `AssetManager.js` |
| `src/entities/`, `src/scenes/`, `src/config/` | `public/assets/`, `css/`, `index.html` |
| `src/ui/UIManager.js`, `DebugPanel.js`, `A11yModalManager.js` | `tools/flux_client.py`, `tools/art/`, `generate_all_sprites_art.py` |
| `tools/` de teste e simulação, `.github/` | Pasta nova `src/vfx/` |

Precisa mexer no arquivo do outro? Registre o pedido em `docs/HANDOFF.md`; não edite direto.

### Contrato entre lógica e visual

A lógica emite eventos e o visual reage. Assim, um golpe novo funciona antes da arte ficar pronta.

```js
// Claude emite
scene.events.emit('boss:telegraph', { bossId, attackId, x, y, radius, durationMs });
// Antigravity escuta, em src/vfx/
scene.events.on('boss:telegraph', drawTelegraph);
```

### Pastas e branches

1. **Um clone para cada agente, fora do OneDrive** (ex.: `C:\dev\habey-claude` e `C:\dev\habey-antigravity`). Dois agentes na mesma pasta trocam a branch um do outro, e o OneDrive pode sincronizar o `.git` no meio de uma operação.
2. Cada ciclo tem uma branch `ciclo-N`. As entregas saem de `claude/cN-assunto` e `antigravity/cN-assunto` e entram em `ciclo-N` por PR.
3. O agente que não escreveu revisa o PR.
4. `ciclo-N` só entra na `main` depois que o dono jogar e aprovar.

### Rito do ciclo

1. **Abrir:** Claude escreve as tarefas e os eventos em `docs/HANDOFF.md`.
2. **Produzir:** os dois trabalham em paralelo.
3. **Integrar:** testes verdes em `ciclo-N`.
4. **Jogar:** o dono joga pelo menos 2 partidas e responde: o que foi divertido, o que irritou, jogaria de novo?
5. **Decidir:** aprovar, ajustar ou cortar.

## 5. Ciclos

### Ciclo 1: Base confiável

| Claude | Antigravity |
|---|---|
| Corrigir B1 a B6 e B9, cada um com teste que falha antes da correção | Reduzir o contraste do piso e destacar mago, inimigos e perigos |
| Relógio único de jogo, que para na pausa | B7: luz das magias |
| Modo zoeira: partida marcada, sem recorde e sem ouro | B8: barra de vida visível e controles sem cobrir os slots |
| Simulador com bot em `tools/`, rodando partidas em paralelo | Botão de mudo e controle de volume |
| Suavizar o primeiro Titã e a abertura | Selo visual do modo zoeira |
| CI também em PRs para `ciclo-*`; QA dividido em partes paralelas | Versionar as skills úteis de `.agent/` |
| Atualizar `agents.md` e `roadmap.md`; remover `DamageCalculator.js` | |

**Pronto quando:** B1 a B9 têm teste ou captura de tela; em 20 partidas por mago sem talentos, o bot tem mediana de pelo menos 5 min; em uma captura parada, dá para achar o mago de imediato.

### Ciclo 2: Final e recordes

| Claude | Antigravity |
|---|---|
| Chefe final e condição de vitória; duração real de 15 a 20 min | Tela de vitória e apresentação do chefe final |
| Pontuação e recordes locais por mago | Tela de recordes e cartão de resultado em imagem |
| **Desafio do Dia:** seed igual para todos, com talentos desligados | Música com intensidade crescente |
| Código de resultado para colar no grupo | Tema próprio para chefes |
| Limitar o excesso de poder dos talentos | |

- A seed iguala ondas, baús e cartas oferecidas. A partida ainda varia conforme as ações de cada um.
- Talentos ficam desligados no Desafio para que quem jogou mais não comece na frente.
- Sem servidor, o código detecta erro de digitação, mas não impede trapaça. Entre amigos, basta.

**Pronto quando:** a mesma seed gera a mesma sequência em dois navegadores; o bot com talentos no máximo não vence sempre; dois amigos comparam resultados pelo grupo.

### Ciclo 3: Chefes com personalidade

Cada chefe ganha 2 fases, 3 golpes próprios e uma fraqueza que se aprende jogando.

| Chefe | Ideia central (proposta) |
|---|---|
| Malakor | Queima partes da arena e obriga a mudar de lugar |
| Vorath | Puxa o jogador e apaga a luz; os projéteis viram referência |
| Kryos | Cria paredes de gelo que bloqueiam, mas também protegem |

Claude faz fases, golpes e avisos de ataque. Antigravity faz animações, efeitos, som e entrada em cena.

**Pronto quando:** alguém identifica o chefe só pelos golpes; todo golpe forte tem aviso visível; o bot derrota cada chefe em parte das partidas, nem sempre nem nunca.

### Ciclo 4: Armas e fusões malucas

1. Cumprir o que os textos das 12 evoluções e 6 fusões prometem, ou corrigir o texto.
2. Dar a cada fusão um comportamento que nenhuma outra arma tem.
3. Corrigir a contagem dobrada das reações no relatório.
4. Antigravity cria projéteis, efeitos e sons próprios das supremas.

**Pronto quando:** cada efeito prometido tem teste; nenhuma suprema passa do dobro da mediana de dano das outras no simulador.

### Ciclo 5: Mapas e biomas

Três biomas, usando os nomes já previstos em `agents.md`: Ruínas de Aethelgard, Cavernas de Cristal e Pântano Corrompido. Cada um tem piso, um perigo próprio, uma mistura de inimigos e um chefe associado. A partida atravessa os três até o final.

**Pronto quando:** cada bioma muda a forma de jogar, não só a cor; não há emendas no piso; FPS medido em PC real continua estável.

### Ciclo 6: Arte, movimento e interface

Pedido do dono depois do Ciclo 5: elenco, monstros, cenário e ícones redesenhados em um só estilo, movimento com peso, telas novas e jogo inteiro navegável por teclado e controle. Detalhes em `HANDOFF.md`.

### Depois do ciclo 5

Parar e perguntar ao grupo. Candidatos: co-op local, novos magos, suporte a controle.

## 6. Portões de todo ciclo

- `lint`, `balance`, `qa` e `build` verdes.
- Simulador comparado ao ciclo anterior. Mudança grande de dificuldade precisa ser explicada.
- Teste novo usa teclado e clique reais quando o assunto é controle ou menu.
- Nenhum agente declara "pronto" sem anexar a evidência.

## 7. Mensagem para colar no Antigravity (ciclo 1)

> Enviar só depois que este plano for aprovado e a branch `ciclo-1` existir.

```text
Leia docs/PLANO-DE-CICLOS.md inteiro. Ele substitui o loop de 20 etapas do roadmap.md.
Você cuida da coluna "Antigravity" do Ciclo 1. O Claude cuida da outra.

Regras:
- Trabalhe no seu próprio clone, fora do OneDrive, em branches antigravity/c1-<assunto> criadas a partir de ciclo-1.
- Edite apenas os arquivos da sua coluna na seção 4. Se precisar de outro, registre o pedido em docs/HANDOFF.md.
- Abra PR para ciclo-1. Nunca faça push na main: ela publica o jogo.
- Rode lint, balance, qa e build antes de cada PR e anexe capturas de antes e depois.

Ordem:
1. Piso com menos contraste; mago, inimigos e perigos em destaque.
2. Luz das magias: LightingSystem exige p.active, que os projéteis não têm.
3. Celular em pé (390x844): barra de vida visível e controles sem cobrir os slots.
4. Botão de mudo e controle de volume.
5. Selo do modo zoeira.
6. Versionar as skills úteis de .agent/.
```
