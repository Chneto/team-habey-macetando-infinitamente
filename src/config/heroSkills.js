/**
 * Habilidades exclusivas: duas armas e uma passiva por mago. Só aparecem para o dono.
 * `max` é o efeito extra do nível 5. O comportamento está em systems/combat/HeroSkills.js.
 */
const weapon = (heroId, id, name, element, baseDamage, cooldown, description, max) => ({
  id, heroId, name, element, baseDamage, cooldown, max,
  targeting: 'hero',
  description: `${description} No nível 5: ${max}`
});
const passive = (heroId, id, name, description) => ({ id, heroId, name, category: 'hero', description });

export const HERO_ACTIVES = [
  weapon('petrus', 'living_wall', 'Muralha Viva', 'earth', 46, 5200, 'Ergue pedras que barram a horda e os tiros, depois desabam.', 'a muralha dá a volta em você.'),
  weapon('petrus', 'seismic_fist', 'Punho Sísmico', 'earth', 34, 2100, 'Um soco no chão abre uma fenda em linha reta.', 'a fenda também se abre para trás.'),
  weapon('ignis', 'ember_trail', 'Trilha de Brasas', 'fire', 20, 340, 'O chão por onde você passa pega fogo.', 'cada brasa explode ao apagar.'),
  weapon('ignis', 'lesser_phoenix', 'Fênix Menor', 'fire', 38, 3400, 'Uma ave de fogo mergulha no maior grupo e volta para você.', 'são duas aves.'),
  weapon('crya', 'ice_garden', 'Jardim de Gelo', 'ice', 48, 3600, 'Cristais brotam em volta e congelam quem encosta.', 'cada cristal solta lascas ao quebrar.'),
  weapon('crya', 'blizzard_breath', 'Sopro da Nevasca', 'ice', 15, 240, 'Um cone de neve gira devagar em volta de você.', 'são dois cones opostos.'),
  weapon('volt', 'lightning_rod', 'Para-raios', 'lightning', 26, 6500, 'Finca um poste que descarrega raios sem parar.', 'o poste explode e atordoa no fim.'),
  weapon('volt', 'thunder_fist', 'Punho Trovão', 'lightning', 72, 1300, 'Golpe curto e pesado que atravessa a fila e empurra.', 'o golpe salta para mais inimigos.'),
  weapon('sylas', 'hungry_roots', 'Raízes Famintas', 'poison', 24, 4200, 'Raízes prendem um grupo e devolvem vida para você.', 'as raízes se espalham para um segundo grupo.'),
  weapon('sylas', 'pack_call', 'Chamado da Matilha', 'wind', 40, 4600, 'Lobos espectrais atravessam a tela correndo.', 'a matilha volta pelo outro lado.'),
  weapon('zephyr', 'wandering_tornado', 'Tornado Errante', 'wind', 22, 5600, 'Um tornado passeia pela arena arrastando inimigos.', 'são dois tornados.'),
  weapon('zephyr', 'thousand_cuts', 'Mil Cortes', 'wind', 30, 2600, 'Cortes rápidos em volta. Esquivar solta uma rajada extra.', 'os cortes alcançam muito mais longe.'),
  weapon('nyx', 'void_eye', 'Olho do Vazio', 'arcane', 24, 6000, 'Um olho parado dispara em quem se aproxima.', 'são dois olhos.'),
  weapon('nyx', 'twin_portal', 'Portal Gêmeo', 'arcane', 60, 6400, 'Quem entra por um portal sai pelo outro, ferido e tonto.', 'a saída também explode.'),
  weapon('solarius', 'dawn_lance', 'Lança da Aurora', 'fire', 62, 3400, 'Uma coluna de luz varre a tela.', 'a luz dá a volta completa.'),
  weapon('solarius', 'solar_shield', 'Escudo Solar', 'fire', 44, 6800, 'Absorve os tiros inimigos e devolve cada um.', 'o escudo explode ao terminar.'),
  weapon('alchemius', 'unstable_grenade', 'Granada Instável', 'poison', 52, 2300, 'Efeito sorteado: fogo, gelo, veneno, vácuo ou ouro.', 'dois efeitos de uma vez.'),
  weapon('alchemius', 'plague_mist', 'Névoa da Peste', 'poison', 21, 5200, 'Uma nuvem gruda em um inimigo e pula para o próximo.', 'a nuvem se divide em duas.'),
  weapon('chronos', 'temporal_echo', 'Eco Temporal', 'arcane', 40, 2800, 'Repete seu último ataque um instante depois.', 'repete três vezes.'),
  weapon('chronos', 'still_zone', 'Zona Parada', 'arcane', 20, 6600, 'Uma bolha onde inimigos e tiros quase param.', 'a bolha implode no fim.')
];

export const HERO_PASSIVES = [
  passive('petrus', 'basalt_skin', 'Pele de Basalto', 'Parado, você ganha armadura aos poucos: até 7% por nível.'),
  passive('ignis', 'combustion', 'Combustão', 'Cada inimigo em chamas aumenta seu dano em 0,4% por nível, até 20 inimigos.'),
  passive('crya', 'shatter', 'Estilhaço', 'Inimigo gelado que morre solta lascas que ferem os vizinhos.'),
  passive('volt', 'overcharge', 'Sobrecarga', 'Andar carrega uma barra. Cheia, seus ataques ficam duas vezes mais rápidos por 3 s.'),
  passive('sylas', 'wild_bond', 'Laço Selvagem', 'Cada pet aumenta seu dano em 1,5% por nível.'),
  passive('zephyr', 'tailwind', 'Vento a Favor', 'Em movimento, 5% de chance por nível de escapar de um golpe.'),
  passive('nyx', 'dark_pact', 'Pacto Sombrio', 'Por nível: 5% menos vida máxima e 9% mais dano.'),
  passive('solarius', 'oath', 'Juramento', 'Cura acima do máximo vira escudo: até 10% da vida por nível.'),
  passive('alchemius', 'transmutation', 'Transmutação', 'Inimigo envenenado que morre tem 4% de chance por nível de virar ouro e curar 2 de vida.'),
  passive('chronos', 'rewind', 'Rebobinar', 'Volta no tempo em vez de morrer. Recarrega em 2 minutos, 10 s a menos por nível.')
];

export const getHeroSkills = (heroId) => ({
  actives: HERO_ACTIVES.filter((s) => s.heroId === heroId),
  passives: HERO_PASSIVES.filter((s) => s.heroId === heroId)
});
