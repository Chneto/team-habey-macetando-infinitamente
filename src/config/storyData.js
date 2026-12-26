/**
 * Dados puros de história, falas dos 10 magos e fragmentos dos 3 biomas (Ciclo 7).
 * Sem lógica de jogo. Todas as falas e fragmentos têm no máximo 90 caracteres.
 */

export const STORY_OVERVIEW = {
  team: 'Dez magos que a Academia recusou, mas que toparam segurar o fim do mundo no turno da noite.',
  eclipse: 'Os três Arcontes travaram o relógio do céu para não devolver o poder da Tríade.',
  connection: 'Cada mago carrega uma lasca do selo original — e uma conta antiga com os Arcontes.'
};

export const MAGE_LINES = {
  petrus: {
    opening: 'Quatro braços de pedra e zero paciência. Bora abrir caminho.',
    dailyOpening: 'Desafio do Dia sem talentos? Ótimo, só eu e meus quatro punhos.',
    bosses: {
      boss_malakor_ash_titan: 'Malakor! Essa sua forja já passou da validade, grandão.',
      boss_vorath_void_sovereign: 'Pode apagar a luz, Vorath. Eu acerto pedra até no escuro.',
      boss_kryos_eternal_winter: 'Gelo quebra fácil quando leva quatro punhos na cara, Kryos.',
      boss_final_triad: 'Três formas num chefe só? Perfeito, eu tenho quatro braços.'
    },
    victory: 'Eclipse encerrado. Agora quero duas semanas de descanso na pedreira.',
    defeat: 'Virei brita... mas deixei a horda cheia de galo.'
  },
  ignis: {
    opening: 'Alguém pediu aquecimento? Porque eu só sei trabalhar no máximo.',
    dailyOpening: 'Sem talentos hoje? Relaxa, fogo bom não precisa de muleta.',
    bosses: {
      boss_malakor_ash_titan: 'Fogo contra fogo, Malakor? Que bom, eu odeio passar frio.',
      boss_vorath_void_sovereign: 'O vazio é escuro demais, Vorath. Vou acender sua sala.',
      boss_kryos_eternal_winter: 'Kryos, vim aqui derreter seu castelo e fazer um cafezinho.',
      boss_final_triad: 'A Tríade desceu! Hora de transformar esse eclipse em churrasco.'
    },
    victory: 'Tríade torrada no ponto. A Academia ainda vai me pedir desculpas.',
    defeat: 'Apaguei... alguém joga uma faísca aqui por favor.'
  },
  crya: {
    opening: 'Calma, horda. Vou congelar todo mundo por ordem de chegada.',
    dailyOpening: 'Mesmo mapa para todos. Vamos ver quem aguenta o frio melhor.',
    bosses: {
      boss_malakor_ash_titan: 'Muita fumaça e pouca elegância, Malakor. Esfria a cabeça.',
      boss_vorath_void_sovereign: 'Até o abismo treme quando a temperatura cai, Vorath.',
      boss_kryos_eternal_winter: 'Inverno eterno, Kryos? Amador. Observe quem manda no gelo.',
      boss_final_triad: 'Tríade do Eclipse? Pode trocar de forma, eu congelo as três.'
    },
    victory: 'Céu limpo e ar geladinho. Trabalho impecável como sempre.',
    defeat: 'Rachou meu cristal... da próxima vez trago um casaco maior.'
  },
  volt: {
    opening: 'Piscou, levou choque. Vamos resolver esse Eclipse correndo.',
    dailyOpening: 'Desafio do Dia! Quem fizer menos pontos paga o café do grupo.',
    bosses: {
      boss_malakor_ash_titan: 'Lento demais para um titã, Malakor. Tenta me acompanhar.',
      boss_vorath_void_sovereign: 'Vorath, seu eclipse não bloqueia um relâmpago na testa.',
      boss_kryos_eternal_winter: 'Gelo conduz super bem, Kryos. Obrigado pela força.',
      boss_final_triad: 'Finalmente a Tríade! Vai tomar tanto raio que o céu clareia.'
    },
    victory: 'Recorde de velocidade! Deu tempo de vencer e voltar pro almoço.',
    defeat: 'Acabou a bateria... preciso de uma tomada urgente.'
  },
  sylas: {
    opening: 'A matilha já farejou a horda. Tentem não pisar nas minhas plantas.',
    dailyOpening: 'Sem talentos na loja, mas a matilha veio completa mesmo assim.',
    bosses: {
      boss_malakor_ash_titan: 'Queimar floresta dá azar, Malakor. Meus lobos estão com fome.',
      boss_vorath_void_sovereign: 'Nem sua sombra espanta a matilha, Vorath. Pega ele!',
      boss_kryos_eternal_winter: 'Raiz boa fura até o gelo mais grosso, Kryos.',
      boss_final_triad: 'Chefe final, matilha! Hoje a caçada vale por três!'
    },
    victory: 'A floresta agradece e os bichos ganharam petisco extra hoje.',
    defeat: 'Recuar pro mato... a matilha volta mais brava na próxima.'
  },
  zephyr: {
    opening: 'Se eles não conseguem me encostar, eu já ganhei metade da luta.',
    dailyOpening: 'Todo mundo na mesma ventania hoje. Boa sorte tentando me alcançar.',
    bosses: {
      boss_malakor_ash_titan: 'Lança pesada, Malakor. Vai acertar só a minha ventania.',
      boss_vorath_void_sovereign: 'Puxa à vontade, Vorath. Eu passo direto rindo.',
      boss_kryos_eternal_winter: 'Muralha de gelo, Kryos? Minhas lâminas adoram fazer curva.',
      boss_final_triad: 'Três formas e nenhum freio. Vamos dançar, Tríade!'
    },
    victory: 'Sem um arranhão no cachecol. Próximo Eclipse, chamem o vento.',
    defeat: 'Vento contra... ok, essa doeu um pouquinho.'
  },
  nyx: {
    opening: 'O vazio olha de volta. E hoje ele está de mau humor.',
    dailyOpening: 'Sem talentos, só o vazio puro e a mesma sorte para todo mundo.',
    bosses: {
      boss_malakor_ash_titan: 'Toda essa brasa cabe certinho dentro de uma singularidade.',
      boss_vorath_void_sovereign: 'Vorath, você copiou meu estilo e ainda fez mal feito.',
      boss_kryos_eternal_winter: 'No espaço não faz frio, Kryos. Só silêncio.',
      boss_final_triad: 'A Tríade inteira num lugar só? Economia de espaço pro vazio.'
    },
    victory: 'A Tríade virou poeira estelar. Quem diria que o vazio salva o dia.',
    defeat: 'Dobrei o espaço pro lado errado... acontece.'
  },
  solarius: {
    opening: 'Pelo sol, pelo escudo e pelo café forte da guarda astral!',
    dailyOpening: 'Desafio justo, sem talentos extras! Que vença o brilho mais forte.',
    bosses: {
      boss_malakor_ash_titan: 'Sua chama é cinza, Malakor. A minha é pura aurora!',
      boss_vorath_void_sovereign: 'Chega de escuridão, Vorath. Hora de abrir as janelas!',
      boss_kryos_eternal_winter: 'Nenhum inverno resiste a um martelo solar bem dado!',
      boss_final_triad: 'A Tríade do Eclipse! Hoje o sol retoma o próprio céu!'
    },
    victory: 'O sol voltou a brilhar! Quem duvidou do Team Habey pode aplaudir.',
    defeat: 'Meu escudo cedeu... mas a luz não apaga fácil.'
  },
  alchemius: {
    opening: 'Poção nova, efeito surpresa! Se borbulhar roxo, corre.',
    dailyOpening: 'Mesma receita para o grupo inteiro! Vamos ver quem mistura melhor.',
    bosses: {
      boss_malakor_ash_titan: 'Malakor, tenho um ácido especial pra essa armadura de cinza.',
      boss_vorath_void_sovereign: 'Será que o vazio tem azia, Vorath? Vamos testar!',
      boss_kryos_eternal_winter: 'Anticongelante alquímico na cara do dragão, Kryos!',
      boss_final_triad: 'Três formas da Tríade? Que bom, trouxe três frascos novos!'
    },
    victory: 'Fórmula aprovada em campo! Só falta registrar a patente.',
    defeat: 'Misturei o frasco errado... anota aí: não repetir essa dose.'
  },
  chronos: {
    opening: 'Já vi esse futuro três vezes. Nesta aqui eu não tropeço.',
    dailyOpening: 'Mesma linha do tempo para todos. Quero ver quem acerta o relógio.',
    bosses: {
      boss_malakor_ash_titan: 'Malakor, seu prazo acabou há dois séculos. Devolve o selo.',
      boss_vorath_void_sovereign: 'Vorath, você não rouba tempo de quem inventou o relógio.',
      boss_kryos_eternal_winter: 'Congelar o tempo é trabalho meu, Kryos. Sai da fila.',
      boss_final_triad: '14:00 em ponto, Tríade. Hora de assinar o recibo vencido.'
    },
    victory: 'Relógio acertado, Tríade arquivada. Enfim posso tirar um cochilo.',
    defeat: 'Voltar dez segundos... opa, acabou a corda da ampulheta.'
  }
};

export const BIOME_FRAGMENTS = {
  aethelgard: [
    'Placa rachada: "Proibido estacionar braços de pedra — ass. Reitor."',
    'Diário de guarda: "O relógio parou às 14h e ninguém quis avisar o chefe."',
    'Cinza quente no altar: Malakor forjou correntes com os ponteiros do sol.',
    'Rabisco na coluna: "Se o céu cair, chama o Team Habey. Eles aceitam ouro."',
    'Selo partido de Aethelgard: ainda cheira a brasa velha e café requentado.',
    'Ata da Academia: "Rejeitados por excesso de entusiasmo e falta de extintor."',
    'Página chamuscada: "Solarius jurou trazer o sol de volta antes do almoço."'
  ],
  crystal: [
    'Nota congelada: "Kryos trancou o verão aqui embaixo e perdeu a chave."',
    'Cristal cantante: ecoa uma discussão antiga entre Crya e o dragão.',
    'Pegadas escorregadias terminando num monte de neve com uma bota só.',
    'Mapa de mineiro: "Onde o gelo brilha azul, não tenta frear de uma vez."',
    'Lasca do selo glacial: fria demais até pra segurar com luva de titã.',
    'Recibo congelado: "Volt tentou carregar a lanterna aqui e apagou o andar."',
    'Ponte partida: "Se o cristal cantar fino, corra — Kryos está por perto."'
  ],
  swamp: [
    'Bilhete úmido: "A lama segura monstros também. Use isso a seu favor."',
    'Frasco vazio de Alchemius com o rótulo: "NÃO BEBER (sério, Sylas)."',
    'Poste de vaga-lumes: último ponto claro antes do domínio de Vorath.',
    'Raiz gravada: "Vorath apagou o sol porque tinha vergonha da bagunça."',
    'Selo do pântano: pulsa no mesmo ritmo da Tríade esperando lá na frente.',
    'Caderno do barqueiro: "Nyx passou aqui e o pântano ficou mais educado."',
    'Receita no caldeirão: "Duas pitadas de musgo e zero paciência com hordas."'
  ]
};

export const BOSS_LINES = {
  boss_malakor_ash_titan: {
    intro: 'Malakor: Forjei impérios em brasa. Vocês não passam de faísca solta.',
    defeat: 'Malakor: Minha forja... esfriou? A Academia vai pagar o conserto...'
  },
  boss_vorath_void_sovereign: {
    intro: 'Vorath: O eclipse apaga nomes, relógios e magos intrometidos.',
    defeat: 'Vorath: Como vocês enxergaram no meu vazio?! Quem deixou a luz acesa?'
  },
  boss_kryos_eternal_winter: {
    intro: 'Kryos: Silêncio, invasores. O inverno eterno não aceita reclamações.',
    defeat: 'Kryos: Derretido... justo no meu melhor dia de geada...'
  },
  boss_final_triad: {
    intro: 'Tríade do Eclipse: Três selos quebrados, uma só conta. Fim do turno.',
    phase2: 'Tríade (Forma II): O vazio engole o relógio! Ninguém sai das 14:00!',
    phase3: 'Tríade (Forma III): Chega de aquecimento. Agora quem cobra é o gelo!',
    defeat: 'Tríade do Eclipse: O selo... voltou? O sol nasceu mesmo sem autorização...'
  }
};

export const BIOME_ENTER_LINES = {
  petrus: {
    crystal: 'Piso escorregadio? Quatro braços ajudam a não cair de cara no gelo.',
    swamp: 'Lama até o joelho... pelo menos pedra não pega resfriado.'
  },
  ignis: {
    crystal: 'Caverna de gelo? Ótimo, vou derreter tudo até virar piscina morna.',
    swamp: 'Esse pântano fede a enxofre... cheirinho de casa!'
  },
  crya: {
    crystal: 'Finalmente uma temperatura decente. Quase me sinto de férias.',
    swamp: 'Umidade e barro... que lugar sem educação.'
  },
  volt: {
    crystal: 'Patinando no gelo em alta voltagem! Segurem os chapéus!',
    swamp: 'Lama molhada conduz eletricidade? Vamos descobrir agora!'
  },
  sylas: {
    crystal: 'Frio demais pros lobos, mas cristal também tem raiz embaixo.',
    swamp: 'Pântano vivo! Só cuidado pra matilha não beber dessa água.'
  },
  zephyr: {
    crystal: 'Escorregar no gelo? Só quem precisa pisar no chão passa por isso.',
    swamp: 'Lama pesada... boa sorte tentando segurar o vento.'
  },
  nyx: {
    crystal: 'Cristais bonitos. Pena que o vazio prefere tudo escuro.',
    swamp: 'Nébula de pântano... parece a bagunça do laboratório do Alchemius.'
  },
  solarius: {
    crystal: 'A luz solar reflete nesses cristais como uma catedral!',
    swamp: 'Nem o nevoeiro desse pântano esconde o brilho da aurora!'
  },
  alchemius: {
    crystal: 'Quartzo puro! Se eu coletar uma lasca, minha poção fica azul neon!',
    swamp: 'Pântano Corrompido! Ingredientes grátis por toda parte!'
  },
  chronos: {
    crystal: 'Gelo conserva o tempo... mas atrasa minha agenda em dois minutos.',
    swamp: 'Pântano de novo? Já pisei nessa poça semana que vem.'
  }
};

export const MILESTONE_LINES = {
  petrus: {
    evolution: 'Arma suprema pronta! Agora até montanha pede licença.',
    petRescue: 'Mais um parceiro fora da jaula! Fica perto dos meus punhos.'
  },
  ignis: {
    evolution: 'Evolução máxima! Se a temperatura subir mais, derrete o relógio.',
    petRescue: 'Sai dessa jaula, amigão! Só não encosta no meu manto quente.'
  },
  crya: {
    evolution: 'Fusão perfeita. Elegância absoluta em grau negativo.',
    petRescue: 'Livre enfim. Prometo não congelar suas patinhas sem querer.'
  },
  volt: {
    evolution: 'Potência suprema ligada! A conta de luz da horda vai explodir!',
    petRescue: 'Resgate relâmpago! Cola em mim se conseguir acompanhar!'
  },
  sylas: {
    evolution: 'A natureza respondeu em dobro! Nenhuma horda passa dessa mata.',
    petRescue: 'Bem-vindo à matilha! Aqui todo bicho tem vaga e petisco.'
  },
  zephyr: {
    evolution: 'Lâminas no auge! O vento acabou de virar furacão particular.',
    petRescue: 'Jaula aberta! Vamos ver quem corre mais rápido agora.'
  },
  nyx: {
    evolution: 'Forma suprema desperta. O vazio agradece a colaboração.',
    petRescue: 'Não tenha medo da sombra, pequenino. Ela morde só os outros.'
  },
  solarius: {
    evolution: 'Glória suprema! Até os Arcontes vão precisar de óculos escuros!',
    petRescue: 'Nenhum aliado fica para trás sob a guarda do sol!'
  },
  alchemius: {
    evolution: 'Eureca! Essa reação suprema merece capa na revista da Academia!',
    petRescue: 'Livre! Fica longe dos frascos roxos e a gente se dá super bem.'
  },
  chronos: {
    evolution: 'Evolução no segundo exato. Adoro quando a linha do tempo colabora.',
    petRescue: 'Cheguei na hora certa pra abrir a jaula. Pontualidade é tudo.'
  }
};

export const ECLIPSE_12M_LINES = {
  petrus: 'Os marcos ficaram roxos! Dois minutos pra Tríade e meus punhos estão prontos.',
  ignis: '12:00! O céu escureceu de vez — ótimo, vou iluminar tudo na base da brasa!',
  crya: 'Dois minutos para a Tríade. Hora de deixar a arena gelada na temperatura ideal.',
  volt: 'O relógio badalou! Dois minutos pra Tríade, bora carregar a bateria no máximo!',
  sylas: 'A matilha arrepiou o pelo... a Tríade chega em dois minutos. Fiquem firmes!',
  zephyr: 'O vento ficou pesado aos 12:00. Sinal de que a Tríade já está descendo!',
  nyx: 'Os marcos acenderam no tom do vazio. Em dois minutos a Tríade paga a conta.',
  solarius: 'Dois minutos para o confronto final! A aurora vai vencer este Eclipse!',
  alchemius: '12:00! Os marcos ficaram roxos — bora agitar os frascos antes da Tríade chegar!',
  chronos: 'Faltam exatamente dois minutos para as 14:00. A Tríade odeia atrasos.'
};

export const HORDE_AND_LORE_LINES = {
  petrus: {
    horde: 'Horda vindo dos quatro lados? Ótimo, eu tenho um punho pra cada!',
    biomeLoreComplete: 'Todas as páginas daqui! Até o Reitor ia me dar nota dez.'
  },
  ignis: {
    horde: 'Olha o tamanho dessa horda! Vai dar uma fogueira linda!',
    biomeLoreComplete: 'Li todas as páginas antes que pegassem fogo. Novo recorde pessoal!'
  },
  crya: {
    horde: 'Multidão sem educação... vou congelar todo mundo em fila indiana.',
    biomeLoreComplete: 'Arquivo completo deste bioma. Organização é tudo.'
  },
  volt: {
    horde: 'Horda gigante! Quanto mais alvos juntos, mais bonito o raio salta!',
    biomeLoreComplete: 'Sete páginas lidas em tempo recorde! Cadê o próximo bioma?'
  },
  sylas: {
    horde: 'Eles vieram em bando, matilha! Mostrem quem manda nesse terreno!',
    biomeLoreComplete: 'Cada página deste bioma guardada. A mata nunca esquece.'
  },
  zephyr: {
    horde: 'Tentando me cercar? Boa sorte tentando prender uma rajada de vento!',
    biomeLoreComplete: 'Todas as folhas perdidas recolhidas. O vento sempre acha tudo.'
  },
  nyx: {
    horde: 'Mais alvos reunidos significa menos trabalho pro vazio.',
    biomeLoreComplete: 'História deste bioma completa. Os Arcontes deixaram rastros demais.'
  },
  solarius: {
    horde: 'Horda à vista! Firme o escudo e que a aurora limpe o horizonte!',
    biomeLoreComplete: 'Todas as páginas recuperadas! A verdade brilha como o sol!'
  },
  alchemius: {
    horde: 'Horda inteira no alcance do frasco! Experimento em larga escala!',
    biomeLoreComplete: 'Sete páginas catalogadas! Isso vai render um artigo premiado!'
  },
  chronos: {
    horde: 'Horda pontual como sempre. Hora de desacelerar essa turma.',
    biomeLoreComplete: 'Cronologia deste bioma fechada. Nenhuma página escapou.'
  }
};

export const ARCHON_AND_PACK_LINES = {
  petrus: {
    archonDown: 'Um Arconte a menos! Essa cura caiu melhor que almoço de pedreiro.',
    fullPack: 'Seis pets no time! Agora sim o Team Habey parece um exército!'
  },
  ignis: {
    archonDown: 'Arconte derretido com sucesso! Quem é o próximo na fila?',
    fullPack: 'Seis mascotes correndo comigo! Cuidado pra ninguém torrar o rabo!'
  },
  crya: {
    archonDown: 'Um Arconte derrubado com classe. Fôlego renovado para o próximo.',
    fullPack: 'Seis guardiões em formação. Equipe completa e impecável.'
  },
  volt: {
    archonDown: 'Arconte no chão! Recarreguei as pilhas e já estou pronto pra outra!',
    fullPack: 'Seis pets a mil por hora! A horda não vai saber pra onde olhar!'
  },
  sylas: {
    archonDown: 'O Arconte caiu e a mata respirou aliviada. Seguimos fortes!',
    fullPack: 'Matilha completa com seis! Agora ninguém encosta na gente!'
  },
  zephyr: {
    archonDown: 'Menos um Arconte no caminho. Fôlego novo e vento a favor!',
    fullPack: 'Seis aliados voando ao meu lado! O furacão ganhou reforço!'
  },
  nyx: {
    archonDown: 'Arconte absorvido pelo silêncio. O selo ficou bem mais leve.',
    fullPack: 'Seis criaturas seguindo o vazio. Até que faz boa companhia.'
  },
  solarius: {
    archonDown: 'Um Arconte tombou perante a aurora! A vitória está mais perto!',
    fullPack: 'Seis guardiões sob a luz do sol! Nenhum mal resiste a essa guarda!'
  },
  alchemius: {
    archonDown: 'Arconte neutralizado! E essa cura espontânea deu um ótimo tônico!',
    fullPack: 'Seis assistentes de laboratório! Prometo lembrar o nome de todos!'
  },
  chronos: {
    archonDown: 'Arconte encerrado dentro do prazo. Ganhei fôlego extra no relógio.',
    fullPack: 'Seis aliados sincronizados. Linha do tempo operando em capacidade máxima.'
  }
};

export const EPILOGUE_LINES = {
  dawn: 'O relógio destravou às 14:01. A Academia mandou um parabéns por carta simples.',
  aethelgard: 'Em Aethelgard, os sinos voltaram a bater — e o Reitor liberou a vaga do Petrus.',
  crystal: 'Nas Cavernas de Cristal, o verão descongelou a entrada sem derreter o charme.',
  swamp: 'No Pântano, a lama acalmou e os vaga-lumes iluminam o laboratório do Alchemius.'
};

export default {
  STORY_OVERVIEW,
  MAGE_LINES,
  BIOME_FRAGMENTS,
  BOSS_LINES,
  BIOME_ENTER_LINES,
  MILESTONE_LINES,
  ECLIPSE_12M_LINES,
  HORDE_AND_LORE_LINES,
  ARCHON_AND_PACK_LINES,
  EPILOGUE_LINES
};
