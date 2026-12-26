# História — Team Habey: Macetando Infinitamente

## Quem é o Team Habey

O **Team Habey** começou como uma mesa de dez magos rejeitados pela Alta Academia Arcana — alguns por explosões demais, outros por falar com lobos, e um por estacionar quatro braços de pedra na vaga do reitor. Quando o céu escureceu e os arquimagos oficiais decidiram "aguardar o parecer do conselho", o Team Habey pegou o turno da noite porque alguém precisava manter o mundo inteiro de pé.

## Por que o Eclipse veio

Séculos atrás, o equilíbrio de três forças mantinha o dia rodando: o **Calor das Forjas** (Aethelgard), o **Frio dos Cristais** (Cavernas) e a **Fecundidade das Águas** (Pântano). Para selar excessos, os antigos criaram a **Tríade do Eclipse**, dividida entre três guardiões — os Arcontes **Malakor**, **Vorath** e **Kryos**.

O problema é que os três descobriram que, travando o relógio do mundo num eclipse eterno, ninguém nunca mais cobraria a devolução do poder. O selo rachou, as hordas vazaram pelas fendas e os três biomas viraram arenas de guerra.

## A ligação entre os 10 Magos, os 3 Arcontes e a Tríade

Cada um dos **10 magos do Team Habey** carrega, sem ter pedido, uma lasca do selo original que quebrou:

- **Petrus, Ignis e Solarius** herdaram centelhas da forja de **Malakor** (Rocha, Cinza e Luz Solar).
- **Crya, Zephyr e Volt** carregam fragmentos das tempestades presas por **Kryos** (Gelo, Vento e Raio).
- **Nyx, Sylas e Alchemius** absorveram ecos das marés sombrias onde **Vorath** se escondeu (Vazio, Natureza e Peste).
- **Chronos** era o relojoeiro original do selo — e foi quem deixou o recibo da Tríade vencer.

Derrotar os Arcontes nos três biomas enfraquece a barreira até o minuto **14:00**, quando a própria **Tríade do Eclipse** desce para cobrar a conta em suas três formas. Se o Team Habey vence, o sol volta a nascer (pelo menos até o próximo plantão).

## Dados estruturados

Todas as falas dos 10 magos (abertura, Desafio do Dia, entrada nos biomas em `BIOME_ENTER_LINES`, evolução suprema e resgate de pet em `MILESTONE_LINES`, reação ao aviso do Eclipse aos 12:00 em `ECLIPSE_12M_LINES`, primeira horda e coleção completa de páginas do bioma em `HORDE_AND_LORE_LINES`, queda de Arconte e matilha completa de 6 pets em `ARCHON_AND_PACK_LINES`, epílogo pós-vitória por bioma em `EPILOGUE_LINES`, um comentário por Arconte e pela Tríade, vitória e derrota — todas com até 90 caracteres), os 21 fragmentos espalhados pelos três biomas (7 por bioma) e as falas próprias dos 3 Arcontes e da Tríade (`BOSS_LINES`: entrada, troca de formas e derrota) estão em [`src/config/storyData.js`](../src/config/storyData.js).
