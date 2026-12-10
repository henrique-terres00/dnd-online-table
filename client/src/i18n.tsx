import { createContext, useContext, useState, type ReactNode } from 'react';

export type Lang = 'pt' | 'en';

const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'pt', setLang: () => undefined });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try { return localStorage.getItem('dnd-lang') === 'en' ? 'en' : 'pt'; } catch { return 'pt'; }
  });
  const setLang = (l: Lang) => {
    setLangState(l);
    try { localStorage.setItem('dnd-lang', l); } catch { /* ignore */ }
  };
  return <LangCtx.Provider value={{ lang, setLang }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);

/**
 * Dicionário plano PT→EN para strings vindas dos dados compartilhados
 * (nomes de raças/classes/perícias/monstros, descrições, características,
 * equipamento, magias, tiles, props, trilhas, tendências, status de PV).
 */
const D: Record<string, string> = {
  // atributos
  'Força': 'Strength', 'Destreza': 'Dexterity', 'Constituição': 'Constitution',
  'Inteligência': 'Intelligence', 'Sabedoria': 'Wisdom', 'Carisma': 'Charisma',
  FOR: 'STR', DES: 'DEX', SAB: 'WIS', CAR: 'CHA',
  // perícias
  'Acrobacia': 'Acrobatics', 'Adestrar Animais': 'Animal Handling', 'Arcanismo': 'Arcana', 'Atletismo': 'Athletics',
  'Atuação': 'Performance', 'Enganação': 'Deception', 'Furtividade': 'Stealth', 'História': 'History',
  'Intimidação': 'Intimidation', 'Intuição': 'Insight', 'Investigação': 'Investigation', 'Medicina': 'Medicine',
  'Natureza': 'Nature', 'Percepção': 'Perception', 'Persuasão': 'Persuasion', 'Prestidigitação': 'Sleight of Hand',
  'Religião': 'Religion', 'Sobrevivência': 'Survival',
  // raças
  'Humano': 'Human', 'Elfo': 'Elf', 'Anão': 'Dwarf', 'Halfling': 'Halfling', 'Meio-Orc': 'Half-Orc',
  'Draconato': 'Dragonborn', 'Tiefling': 'Tiefling', 'Gnomo': 'Gnome',
  'Versáteis e ambiciosos, os humanos se espalham por todos os cantos do mundo.': 'Versatile and ambitious, humans spread to every corner of the world.',
  'Graciosos e longevos, guardiões de magias antigas e florestas eternas.': 'Graceful and long-lived, keepers of ancient magic and eternal forests.',
  'Robustos filhos da montanha, mestres da forja e do machado.': 'Sturdy children of the mountain, masters of forge and axe.',
  'Pequenos, corajosos e incrivelmente sortudos.': 'Small, brave and incredibly lucky.',
  'Força bruta temperada por determinação implacável.': 'Raw strength tempered by relentless determination.',
  'Descendentes orgulhosos dos dragões, com fogo no sangue.': 'Proud descendants of dragons, with fire in their blood.',
  'Marcados por uma herança infernal, carregam olhares de desconfiança.': 'Marked by an infernal heritage, they carry looks of distrust.',
  'Inventores curiosos com uma faísca de magia natural.': 'Curious inventors with a spark of natural magic.',
  'Versatilidade: +1 em todos os atributos': 'Versatility: +1 to all ability scores',
  'Visão no Escuro (18 m)': 'Darkvision (60 ft)',
  'Sentidos Aguçados: proficiência em Percepção': 'Keen Senses: proficiency in Perception',
  'Ancestralidade Feérica': 'Fey Ancestry',
  'Resiliência Anã': 'Dwarven Resilience',
  'Robustez Anã: +1 PV por nível': 'Dwarven Toughness: +1 HP per level',
  'Sortudo: rerrola 1 natural no d20': 'Lucky: reroll a natural 1 on the d20',
  'Bravura': 'Brave', 'Agilidade Halfling': 'Halfling Nimbleness',
  'Resistência Implacável: cai a 1 PV em vez de 0 (1/descanso longo)': 'Relentless Endurance: drop to 1 HP instead of 0 (1/long rest)',
  'Ataques Selvagens': 'Savage Attacks', 'Ameaçador: proficiência em Intimidação': 'Menacing: proficiency in Intimidation',
  'Arma de Sopro (2d6, CD 8+CON+prof)': 'Breath Weapon (2d6, DC 8+CON+prof)',
  'Resistência a Dano (fogo)': 'Damage Resistance (fire)', 'Ancestral Dracônico': 'Draconic Ancestry',
  'Resistência Infernal (fogo)': 'Hellish Resistance (fire)', 'Legado Infernal: Taumaturgia': 'Infernal Legacy: Thaumaturgy',
  'Esperteza Gnômica: vantagem em salvaguardas de INT/SAB/CAR': 'Gnome Cunning: advantage on INT/WIS/CHA saves',
  // classes
  'Guerreiro': 'Fighter', 'Mago': 'Wizard', 'Ladino': 'Rogue', 'Clérigo': 'Cleric',
  'Bárbaro': 'Barbarian', 'Patrulheiro': 'Ranger', 'Paladino': 'Paladin', 'Bardo': 'Bard',
  'Mestre das armas e armaduras, linha de frente de qualquer grupo.': 'Master of weapons and armor, the front line of any party.',
  'Estudioso das artes arcanas, dobra a realidade com fórmulas e palavras de poder.': 'Scholar of the arcane arts, bending reality with formulas and words of power.',
  'Furtivo e preciso, ataca das sombras e abre qualquer fechadura.': 'Stealthy and precise, strikes from shadows and picks any lock.',
  'Canal do poder divino, cura aliados e castiga os profanos.': 'Channel of divine power, heals allies and smites the profane.',
  'Guerreiro feroz movido por uma fúria primordial.': 'Fierce warrior driven by primal fury.',
  'Caçador dos ermos, letal com o arco e conhecedor da natureza.': 'Hunter of the wilds, deadly with a bow and wise to nature.',
  'Guerreiro sagrado unido por um juramento inquebrável.': 'Holy warrior bound by an unbreakable oath.',
  'Artista inspirador cuja música tece magia.': 'Inspiring performer whose music weaves magic.',
  // antecedentes
  'Acólito': 'Acolyte', 'Criminoso': 'Criminal', 'Soldado': 'Soldier', 'Sábio': 'Sage',
  'Forasteiro': 'Outlander', 'Nobre': 'Noble', 'Artista': 'Entertainer', 'Herói do Povo': 'Folk Hero',
  'Serviu em um templo, intermediando o sagrado e o mortal.': 'Served in a temple, bridging the sacred and the mortal.',
  'Viveu à margem da lei, com contatos no submundo.': 'Lived on the fringes of the law, with contacts in the underworld.',
  'Lutou em guerras e conhece a disciplina militar.': 'Fought in wars and knows military discipline.',
  'Passou anos debruçado sobre tomos e manuscritos.': 'Spent years bent over tomes and manuscripts.',
  'Cresceu nos ermos, longe da civilização.': 'Grew up in the wilds, far from civilization.',
  'Nascido em berço de ouro, entende de poder e etiqueta.': 'Born with a silver spoon, versed in power and etiquette.',
  'Vive para o palco e o aplauso da multidão.': 'Lives for the stage and the crowd’s applause.',
  'De origem humilde, destinado a algo maior.': 'Of humble origin, destined for something greater.',
  // temas de cena
  'Cripta Esquecida': 'Forgotten Crypt', 'Salões de pedra fria e túmulos violados.': 'Cold stone halls and violated tombs.',
  'Cavernas Gotejantes': 'Dripping Caverns', 'Túneis naturais, lagos subterrâneos e fungos luminosos.': 'Natural tunnels, underground lakes and glowing fungi.',
  'Fortaleza em Ruínas': 'Ruined Fortress', 'Muralhas tomadas por orcs e goblins.': 'Walls overrun by orcs and goblins.',
  'Covil do Dragão': "Dragon's Lair", 'Basalto negro, rios de lava e tesouros ardentes.': 'Black basalt, rivers of lava and burning treasure.',
  'Floresta Sombria': 'Shadowed Forest', 'Árvores ancestrais, trilhas e clareiras.': 'Ancient trees, trails and clearings.',
  'Taverna do Javali Dourado': 'Golden Boar Tavern', 'Um refúgio quente com cerveja e boatos.': 'A warm refuge of ale and rumors.',
  'Sala em Branco': 'Blank Room', 'Um salão vazio — desenhe o mapa com o pincel do Mestre.': 'An empty hall — draw the map with the GM brush.',
  // tendências
  'Leal e Bom': 'Lawful Good', 'Neutro e Bom': 'Neutral Good', 'Caótico e Bom': 'Chaotic Good',
  'Leal e Neutro': 'Lawful Neutral', 'Neutro': 'True Neutral', 'Caótico e Neutro': 'Chaotic Neutral',
  'Leal e Mau': 'Lawful Evil', 'Neutro e Mau': 'Neutral Evil', 'Caótico e Mau': 'Chaotic Evil',
  // status de PV
  'Caído': 'Down', 'Ileso': 'Unharmed', 'Arranhado': 'Scratched', 'Ferido': 'Hurt',
  'Muito ferido': 'Badly hurt', 'À beira da morte': "At death's door",
  // tiles
  'Rocha': 'Rock', 'Piso': 'Floor', 'Corredor': 'Corridor', 'Porta': 'Door', 'Porta aberta': 'Open door',
  'Água rasa': 'Shallow water', 'Lava': 'Lava', 'Pilar': 'Pillar', 'Escadas': 'Stairs', 'Grama': 'Grass',
  'Árvore': 'Tree', 'Assoalho': 'Floorboards', 'Parede': 'Wall', 'Água funda': 'Deep water', 'Terra': 'Dirt',
  'Areia': 'Sand', 'Gelo': 'Ice', 'Ponte': 'Bridge', 'Lama': 'Mud',
  // props novos
  'Árvore frondosa': 'Leafy tree', 'Pinheiro': 'Pine tree', 'Árvore morta': 'Dead tree', 'Tronco caído': 'Fallen log',
  'Cogumelo gigante': 'Giant mushroom', 'Canteiro de flores': 'Flower bed',
  'Ossada gigante': 'Giant skeleton', 'Crânio colossal': 'Colossal skull', 'Túmulo': 'Grave', 'Sarcófago': 'Sarcophagus',
  'Jaula': 'Cage', 'Correntes': 'Chains', 'Poço antigo': 'Old well', 'Alavanca': 'Lever', 'Estacas afiadas': 'Sharp stakes',
  'Estandarte': 'Banner', 'Lareira': 'Fireplace', 'Bigorna': 'Anvil', 'Carroça': 'Wagon', 'Pilha de tesouro': 'Treasure hoard',
  'Atril de tomo': 'Tome lectern', 'Barraca': 'Tent', 'Sino de bronze': 'Bronze bell',
  'Círculo de invocação': 'Summoning circle', 'Portal arcano': 'Arcane portal', 'Cristal arcano': 'Arcane crystal',
  // props
  'Baú': 'Chest', 'Barril': 'Barrel', 'Mesa': 'Table', 'Estante': 'Bookshelf', 'Altar': 'Altar', 'Fonte': 'Fountain',
  'Estátua': 'Statue', 'Braseiro': 'Brazier', 'Tocha': 'Torch', 'Ossos': 'Bones', 'Entulho': 'Rubble', 'Sangue': 'Blood',
  'Fogueira': 'Campfire', 'Cama': 'Bed', 'Caixote': 'Crate', 'Trono': 'Throne', 'Teia': 'Web', 'Cogumelos': 'Mushrooms',
  'Pedra': 'Rock', 'Arbusto': 'Bush', 'Luz mágica': 'Magic light', 'Balcão': 'Counter',
  // trilhas
  'Silêncio': 'Silence', 'Exploração': 'Exploration', 'Combate': 'Combat', 'Taverna': 'Tavern', 'Chefão': 'Boss', 'Mistério': 'Mystery',
  // monstros (nomes + tipos + descrições)
  'Rato Gigante': 'Giant Rat', 'Lobo': 'Wolf', 'Kobold': 'Kobold', 'Goblin': 'Goblin', 'Goblin Arqueiro': 'Goblin Archer',
  'Esqueleto': 'Skeleton', 'Zumbi': 'Zombie', 'Bandido': 'Bandit', 'Cultista': 'Cultist', 'Orc': 'Orc', 'Gnoll': 'Gnoll',
  'Aranha Gigante': 'Giant Spider', 'Bugbear': 'Bugbear', 'Ogro': 'Ogre', 'Necromante': 'Necromancer',
  'Minotauro': 'Minotaur', 'Troll': 'Troll', 'Dragão Vermelho Jovem': 'Young Red Dragon', 'Mímico': 'Mimic',
  'Aldeão': 'Commoner', 'Guarda': 'Guard', 'Mercador': 'Merchant',
  'Fera': 'Beast', 'Humanoide': 'Humanoid', 'Morto-vivo': 'Undead', 'Gigante': 'Giant', 'Dragão': 'Dragon',
  'Monstruosidade': 'Monstrosity', 'Humanoide (NPC)': 'Humanoid (NPC)',
  'Um roedor do tamanho de um cão, de olhos vermelhos e dentes amarelados.': 'A dog-sized rodent with red eyes and yellowed teeth.',
  'Olhos amarelos brilham na escuridão. O uivo ecoa pelas pedras.': 'Yellow eyes gleam in the dark. The howl echoes through the stones.',
  'Pequeno réptil covarde que adora armadilhas e venera dragões.': 'A small cowardly reptile that loves traps and worships dragons.',
  'Criatura maliciosa de pele verde e orelhas pontudas, sempre em bando.': 'A malicious green-skinned, pointy-eared creature, always in a mob.',
  'Esconde-se nas sombras e dispara flechas envenenadas de risadas.': 'Hides in shadows, loosing arrows between giggles.',
  'Ossos animados por magia profana, que chacoalham a cada passo.': 'Bones animated by unholy magic, rattling with every step.',
  'Carne pútrida e olhar vazio. O cheiro chega antes dele.': 'Rotting flesh and empty stare. The smell arrives first.',
  'Um salteador mascarado que vive de emboscadas nas estradas.': 'A masked robber living off road ambushes.',
  'Encapuzado, murmura preces a um deus esquecido.': 'Hooded, muttering prayers to a forgotten god.',
  'Brutamontes de presas afiadas que vive para a guerra.': 'A sharp-tusked brute who lives for war.',
  'Hiena humanoide que gargalha enquanto devora suas presas.': 'A hyena-folk that cackles while devouring its prey.',
  'Oito olhos brilham entre as teias. Presas pingam veneno.': 'Eight eyes gleam among webs. Fangs drip venom.',
  'Peludo e silencioso, surge das sombras com uma maça cravejada.': 'Furry and silent, emerging from shadows with a studded club.',
  'Um gigante faminto e estúpido, com uma clava feita de tronco.': 'A hungry, dim-witted giant with a club made from a log.',
  'Mago corrompido que comanda os mortos com um cajado de ossos.': 'A corrupted mage commanding the dead with a bone staff.',
  'Meio homem, meio touro, senhor absoluto do labirinto.': 'Half man, half bull, absolute lord of the labyrinth.',
  'Esguio, verde e regenerativo. Só o fogo o detém.': 'Lanky, green and regenerating. Only fire stops it.',
  'Escamas como brasas, olhos de ouro derretido. O ar queima ao redor.': 'Scales like embers, eyes of molten gold. The air burns around it.',
  'Aquele baú parecia valioso demais...': 'That chest looked too valuable to be true...',
  'Gente simples, assustada com os perigos da região.': "Simple folk, scared of the region's dangers.",
  'Soldado da cidade, de armadura e lança.': 'City soldier, armored and spear in hand.',
  'Vende de tudo um pouco — por um preço justo, ele jura.': 'Sells a bit of everything — at a fair price, he swears.',
  // ataques de monstros
  'Mordida': 'Bite', 'Adaga': 'Dagger', 'Funda': 'Sling', 'Cimitarra': 'Scimitar', 'Pancada': 'Slam',
  'Espada Curta': 'Shortsword', 'Lança': 'Spear', 'Mordida Venenosa': 'Venomous Bite',
  'Maça Estrela': 'Morningstar', 'Clava Grande': 'Greatclub', 'Toque Necrótico': 'Necrotic Touch',
  'Raio Enfraquecedor': 'Enfeebling Ray', 'Chifrada': 'Gore', 'Garras': 'Claws', 'Sopro de Fogo': 'Fire Breath',
  'Pseudópode': 'Pseudopod', 'Porrete': 'Club', 'Machado Grande': 'Greataxe', 'Azagaia': 'Javelin',
  'Arco Curto': 'Shortbow', 'Arco Longo': 'Longbow', 'Besta Leve': 'Light Crossbow',
  // traços de monstros
  'Faro Aguçado': 'Keen Smell', 'Táticas de Matilha': 'Pack Tactics', 'Audição e Faro Aguçados': 'Keen Hearing and Smell',
  'Sensibilidade à Luz Solar': 'Sunlight Sensitivity', 'Fuga Ágil': 'Nimble Escape',
  'Fuga Ágil: Desengajar ou Esconder como ação bônus': 'Nimble Escape: Disengage or Hide as a bonus action',
  'Vulnerável a concussão': 'Vulnerable to bludgeoning', 'Imune a veneno': 'Immune to poison',
  'Fortitude Morta-viva: CON CD 5+dano para ficar com 1 PV': 'Undead Fortitude: CON DC 5+damage to stay at 1 HP',
  'Devoção Sombria: vantagem contra enfeitiçado e amedrontado': 'Dark Devotion: advantage vs charmed and frightened',
  'Agressivo: ação bônus para se mover em direção a um inimigo': 'Aggressive: bonus action to move toward an enemy',
  'Fúria Selvagem': 'Rampage', 'Escalar Aranha': 'Spider Climb', 'Sentido da Teia': 'Web Sense',
  'Ataque Surpresa: +2d6 contra criatura surpresa': 'Surprise Attack: +2d6 vs surprised creature',
  'Animar Mortos': 'Animate Dead', 'Colheita Sombria': 'Grim Harvest', 'Investida': 'Charge',
  'Memória Labiríntica': 'Labyrinthine Recall', 'Regeneração: 10 PV por turno (exceto fogo/ácido)': 'Regeneration: 10 HP per turn (except fire/acid)',
  'Imune a fogo': 'Immune to fire', 'Visão Cega 9 m': 'Blindsight 30 ft', 'Presença Aterradora': 'Frightful Presence',
  'Metamorfo': 'Shapechanger', 'Adesivo': 'Adhesive', 'Aparência Falsa': 'False Appearance',
  // tipos de dano
  'cortante': 'slashing', 'perfurante': 'piercing', 'concussão': 'bludgeoning', 'fogo': 'fire', 'radiante': 'radiant',
  'necrótico': 'necrotic', 'psíquico': 'psychic', 'contido': 'restrained', 'ácido': 'acid', 'frio': 'cold',
  'veneno': 'poison', 'trovão': 'thunder',
  // armas/armaduras dos jogadores
  'Espada Longa': 'Longsword', 'Raio de Fogo': 'Fire Bolt', 'Cajado': 'Quarterstaff', 'Rapieira': 'Rapier',
  'Maça': 'Mace', 'Chama Sagrada': 'Sacred Flame', 'Machadinha (arremesso)': 'Handaxe (thrown)',
  'Espadas Curtas': 'Shortswords', 'Zombaria Viciosa': 'Vicious Mockery',
  'Cota de Malha + Escudo': 'Chain Mail + Shield', 'Armadura Arcana': 'Arcane Armor', 'Armadura de Couro': 'Leather Armor',
  'Brunea + Escudo': 'Scale Mail + Shield', 'Defesa sem Armadura': 'Unarmored Defense', 'Couro Batido': 'Studded Leather',
  // características de classe
  'Retomar o Fôlego': 'Second Wind', 'Ação bônus: recupera 1d10 + nível PV.': 'Bonus action: regain 1d10 + level HP.',
  'Estilo de Luta: Defesa': 'Fighting Style: Defense', '+1 na CA usando armadura.': '+1 AC while wearing armor.',
  'Surto de Ação': 'Action Surge', 'Realiza uma ação adicional no turno.': 'Take one additional action on your turn.',
  'Ataque Extra': 'Extra Attack', 'Ataca duas vezes com a ação Atacar.': 'Attack twice with the Attack action.',
  'Conjuração Arcana': 'Arcane Spellcasting', 'Prepara magias do grimório usando Inteligência.': 'Prepare spells from your spellbook using Intelligence.',
  'Recuperação Arcana': 'Arcane Recovery', 'Recupera espaços de magia em um descanso curto.': 'Recover spell slots on a short rest.',
  'Ataque Furtivo': 'Sneak Attack', 'Dano extra (1d6 a cada 2 níveis) com vantagem ou aliado adjacente ao alvo.': 'Extra damage (1d6 per 2 levels) with advantage or an ally adjacent to the target.',
  'Especialização': 'Expertise', 'Dobra a proficiência em duas perícias.': 'Double proficiency in two skills.',
  'Ação Ardilosa': 'Cunning Action', 'Disparar, Desengajar ou Esconder como ação bônus.': 'Dash, Disengage or Hide as a bonus action.',
  'Esquiva Sobrenatural': 'Uncanny Dodge', 'Reação: reduz à metade o dano de um ataque.': "Reaction: halve an attack's damage.",
  'Conjuração Divina': 'Divine Spellcasting', 'Prepara magias usando Sabedoria.': 'Prepare spells using Wisdom.',
  'Canalizar Divindade: Expulsar Mortos-Vivos': 'Channel Divinity: Turn Undead', 'Mortos-vivos a 9 m fazem salvaguarda de SAB ou fogem.': 'Undead within 30 ft make a WIS save or flee.',
  'Fúria': 'Rage', 'Ação bônus: +2 de dano, vantagem em FOR e resistência a dano físico.': 'Bonus action: +2 damage, advantage on STR, resistance to physical damage.',
  'Ataque Descuidado': 'Reckless Attack', 'Vantagem nos ataques, mas inimigos também têm vantagem contra você.': 'Advantage on attacks, but enemies have advantage against you.',
  'Inimigo Favorito': 'Favored Enemy', 'Vantagem para rastrear e lembrar informações sobre um tipo de inimigo.': 'Advantage to track and recall info about one enemy type.',
  'Marca do Caçador': "Hunter's Mark", 'Ação bônus: +1d6 de dano no alvo marcado.': 'Bonus action: +1d6 damage on the marked target.',
  'Sentido Divino': 'Divine Sense', 'Detecta celestiais, corruptores e mortos-vivos.': 'Detect celestials, fiends and undead.',
  'Cura pelas Mãos': 'Lay on Hands', 'Reserva de 5 × nível PV para curar com o toque.': 'Pool of 5 × level HP to heal by touch.',
  'Golpe Divino': 'Divine Smite', 'Gasta espaço de magia: +2d8 radiante no acerto.': 'Spend a spell slot: +2d8 radiant on a hit.',
  'Inspiração de Bardo': 'Bardic Inspiration', 'Ação bônus: aliado ganha 1d6 para somar a um teste.': 'Bonus action: ally gains 1d6 to add to a roll.',
  'Canção de Descanso': 'Song of Rest', 'Aliados recuperam +1d6 PV no descanso curto.': 'Allies regain +1d6 HP on a short rest.',
  // magias
  'Mísseis Mágicos': 'Magic Missile', 'Escudo Arcano': 'Shield', 'Sono': 'Sleep', 'Mãos Flamejantes': 'Burning Hands',
  'Passo Nebuloso': 'Misty Step', 'Bola de Fogo': 'Fireball', 'Curar Ferimentos': 'Cure Wounds',
  'Palavra Curativa': 'Healing Word', 'Bênção': 'Bless', 'Escudo da Fé': 'Shield of Faith',
  'Arma Espiritual': 'Spiritual Weapon', 'Espíritos Guardiões': 'Spirit Guardians', 'Constrição': 'Entangle',
  'Passos Sem Pegadas': 'Pass without Trace', 'Destruição Colérica': 'Wrathful Smite', 'Auxílio': 'Aid',
  'Riso Histérico': 'Hideous Laughter', 'Onda Trovejante': 'Thunderwave', 'Enfeitiçar Pessoa': 'Charm Person',
  'Invisibilidade': 'Invisibility',
  // descrições de magias
  'Três dardos de energia que nunca erram. 1d4+1 cada.': 'Three energy darts that never miss. 1d4+1 each.',
  'Reação: +5 de CA até o início do seu próximo turno.': 'Reaction: +5 AC until the start of your next turn.',
  'Adormece criaturas somando até 5d8 PV, das mais fracas às mais fortes.': 'Puts creatures totaling up to 5d8 HP to sleep, weakest first.',
  'Cone de fogo de 4,5 m. Salvaguarda de DES ou 3d6 de dano.': '15 ft cone of fire. DEX save or 3d6 damage.',
  'Teleporte de até 9 m para um ponto visível.': 'Teleport up to 30 ft to a point you can see.',
  'Explosão de 6 m de raio. Salvaguarda de DES ou 8d6 de dano.': '20 ft radius explosion. DEX save or 8d6 damage.',
  'Toque: recupera 1d8 + mod. de conjuração de PV.': 'Touch: regains 1d8 + casting mod HP.',
  'Ação bônus à distância: recupera 1d4 + mod. de PV.': 'Bonus action at range: regains 1d4 + mod HP.',
  'Até 3 aliados somam +1d4 em ataques e salvaguardas por 1 min.': 'Up to 3 allies add +1d4 to attacks and saves for 1 min.',
  'Alvo ganha +2 de CA por até 10 minutos.': 'Target gains +2 AC for up to 10 minutes.',
  'Arma flutuante que ataca a cada turno: 1d8 + mod. de dano.': 'Floating weapon strikes each turn: 1d8 + mod damage.',
  'Aura de 4,5 m: inimigos sofrem 3d8 radiante por turno (SAB reduz à metade).': '15 ft aura: enemies take 3d8 radiant per turn (WIS halves).',
  'Marca um alvo: seus ataques contra ele causam +1d6 de dano.': 'Marks a target: your attacks against it deal +1d6 damage.',
  'Vinhas prendem o alvo (FOR solta): 1d6 de dano por turno.': 'Vines restrain the target (STR frees): 1d6 damage per turn.',
  'Você e aliados próximos ganham +10 em Furtividade por 1 hora.': 'You and nearby allies gain +10 Stealth for 1 hour.',
  'Ao acertar um ataque: +2d6 de dano radiante no golpe.': 'On a hit: +2d6 radiant damage on the strike.',
  'Até 3 aliados ganham +5 de PV máximo por 8 horas.': 'Up to 3 allies gain +5 max HP for 8 hours.',
  'Alvo cai gargalhando no chão (SAB resiste).': 'Target falls prone laughing (WIS resists).',
  'Cubo de 4,5 m empurra inimigos: 2d8 de dano (CON reduz à metade).': '15 ft cube pushes enemies: 2d8 damage (CON halves).',
  'Humanoide fica encantado e te vê como amigo (SAB resiste).': 'Humanoid is charmed and sees you as a friend (WIS resists).',
  'Alvo fica invisível até atacar ou conjurar.': 'Target turns invisible until it attacks or casts.',
  // armaduras
  'Sem Armadura': 'Unarmored', 'Acolchoada': 'Padded', 'Couro': 'Leather',
  'Placas Completas': 'Full Plate',
  // armas do catálogo (as demais já existem acima)
  'Espada Grande': 'Greatsword', 'Martelo de Guerra': 'Warhammer', 'Machado de Mão': 'Handaxe', 'Besta Pesada': 'Heavy Crossbow',
  // tipos de dano extras
  'energia': 'force', 'controle': 'control', 'trovejante': 'thunder',
  // equipamento inicial
  'Cota de Malha': 'Chain Mail', 'Escudo': 'Shield', 'Besta Leve + 20 virotes': 'Light Crossbow + 20 bolts',
  'Pacote de Aventureiro': "Adventurer's Pack", 'Grimório': 'Spellbook', 'Cajado Arcano': 'Arcane Staff',
  'Bolsa de Componentes': 'Component Pouch', 'Pacote de Estudioso': "Scholar's Pack",
  'Arco Curto + 20 flechas': 'Shortbow + 20 arrows', 'Ferramentas de Ladrão': "Thieves' Tools",
  'Pacote de Assaltante': "Burglar's Pack", 'Brunea': 'Scale Mail', 'Símbolo Sagrado': 'Holy Symbol',
  'Pacote de Sacerdote': "Priest's Pack", '2 Machadinhas': '2 Handaxes', 'Pacote de Explorador': "Explorer's Pack",
  'Arco Longo + 20 flechas': 'Longbow + 20 arrows', 'Duas Espadas Curtas': 'Two Shortswords',
  '5 Azagaias': '5 Javelins', 'Alaúde': 'Lute', 'Pacote de Artista': "Entertainer's Pack",
  // aparência
  'Curto': 'Short', 'Longo': 'Long', 'Rabo de cavalo': 'Ponytail', 'Tranças': 'Braids', 'Moicano': 'Mohawk', 'Careca': 'Bald',
  'Nenhuma': 'None', 'Cicatriz': 'Scar', 'Pintura de guerra': 'War paint', 'Tatuagem': 'Tattoo',
  // truques (cantrips) — alguns nomes já existem acima (Raio de Fogo, Chama Sagrada, Zombaria Viciosa)
  'Raio Congelante': 'Ray of Frost', 'Toque Chocante': 'Shocking Grasp', 'Chicote de Espinhos': 'Thorn Whip',
  'Luz': 'Light', 'Mão Mágica': 'Mage Hand', 'Prestidigitação (truque)': 'Prestidigitation', 'Orientação': 'Guidance',
  'Taumaturgia': 'Thaumaturgy', 'Reparar': 'Mending', 'Druidismo': 'Druidcraft', 'Ilusão Menor': 'Minor Illusion',
  'Amizade': 'Friends', 'gélido': 'cold',
  // descrições de truques
  'Labareda arremessada: 1d10 de dano de fogo.': 'Hurled flame: 1d10 fire damage.',
  'Chama radiante desce sobre o alvo: 1d8 (DES reduz).': 'Radiant flame descends on the target: 1d8 (DEX halves).',
  'Insulto mágico: 1d4 psíquico e desvantagem no próximo ataque (SAB resiste).': 'Magic insult: 1d4 psychic and disadvantage on next attack (WIS resists).',
  'Feixe gelado: 1d8 de dano gélido e deslocamento reduzido.': 'Icy beam: 1d8 cold damage and reduced movement.',
  'Descarga elétrica ao tocar: 1d8 de dano trovejante.': 'Electric shock on touch: 1d8 lightning damage.',
  'Vinhas espinhosas puxam o alvo: 1d6 perfurante.': 'Thorny vines pull the target: 1d6 piercing.',
  'Um objeto emite luz brilhante por 1 hora.': 'An object sheds bright light for 1 hour.',
  'Mão espectral flutuante manipula objetos à distância.': 'Floating spectral hand manipulates objects at range.',
  'Pequenos truques: acender velas, sabores, sons e marcas.': 'Minor tricks: light candles, flavors, sounds and marks.',
  'O alvo soma +1d4 em um teste de habilidade.': 'The target adds +1d4 to one ability check.',
  'Maravilhas menores: voz troante, chamas tremulando, tremores.': 'Minor wonders: booming voice, flickering flames, tremors.',
  'Conserta um rasgo ou quebra pequena num objeto.': 'Repairs a small tear or break in an object.',
  'Efeitos naturais: prever o tempo, flores que desabrocham.': 'Nature effects: predict weather, blooming flowers.',
  'Cria um som ou imagem estática pequena por 1 minuto.': 'Creates a small sound or static image for 1 minute.',
  'Vantagem em Carisma contra uma criatura por 1 minuto.': 'Advantage on Charisma against one creature for 1 minute.',
};

/**
 * t(pt, en) — traduz literal de UI.
 * n(pt) — traduz string vinda dos dados compartilhados (cai no PT se não houver tradução).
 */
export function useT() {
  const { lang } = useLang();
  const t = (pt: string, en: string) => (lang === 'en' ? en : pt);
  const n = (pt: string | undefined | null) => (lang === 'en' && pt ? (D[pt] ?? pt) : (pt ?? ''));
  return { lang, t, n };
}

const FlagBR = () => (
  <svg className="flag" viewBox="0 0 20 14" aria-hidden>
    <rect width="20" height="14" fill="#009c3b" />
    <path d="M10 1.8 18.2 7 10 12.2 1.8 7Z" fill="#ffdf00" />
    <circle cx="10" cy="7" r="3" fill="#002776" />
    <path d="M7.3 6.1a6 6 0 0 1 5.6 2.4" stroke="#fff" strokeWidth="0.55" fill="none" />
  </svg>
);

const FlagGB = () => (
  <svg className="flag" viewBox="0 0 20 12" aria-hidden>
    <rect width="20" height="12" fill="#012169" />
    <path d="M0 0l20 12M20 0L0 12" stroke="#fff" strokeWidth="2.4" />
    <path d="M0 0l20 12M20 0L0 12" stroke="#c8102e" strokeWidth="0.9" />
    <path d="M10 0v12M0 6h20" stroke="#fff" strokeWidth="3.6" />
    <path d="M10 0v12M0 6h20" stroke="#c8102e" strokeWidth="2" />
  </svg>
);

/** Toggle Brasil/Reino Unido — vai no canto superior das telas. */
export function LangToggle({ className }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <button
      className={`lang-toggle${className ? ` ${className}` : ''}`}
      onClick={() => setLang(lang === 'pt' ? 'en' : 'pt')}
      title={lang === 'pt' ? 'Switch to English' : 'Mudar para Português'}
      aria-label="language"
    >
      <span className={lang === 'pt' ? 'on' : ''}><FlagBR /> PT</span>
      <span className="lt-sep" />
      <span className={lang === 'en' ? 'on' : ''}><FlagGB /> EN</span>
    </button>
  );
}
