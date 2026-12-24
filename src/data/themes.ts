export type ThemeId = 'espace' | 'corps' | 'histoire' | 'terre' | 'oceans' | 'chimie' | 'inventions' | 'volcans' | 'lumiere' | 'vivant' | 'meteo' | 'et-si';

export interface Theme {
  id: ThemeId;
  num: string;
  nom: string;
  court: string;
  devise: string;
  intro: string;
}

export const THEMES: Theme[] = [
  {
    id: 'espace',
    num: 'I',
    nom: 'L’Espace',
    court: 'Espace',
    devise: 'Ce qui brille au-dessus de nos têtes',
    intro:
      'Une nuit claire, loin des villes, l’œil nu voit quelques milliers d’étoiles. Chacune est un soleil. Ce chapitre mesure les distances, raconte la vie des étoiles et revient vers notre plus proche voisine : la Lune.',
  },
  {
    id: 'corps',
    num: 'II',
    nom: 'Le Corps humain',
    court: 'Corps humain',
    devise: 'La machine que vous habitez',
    intro:
      'Vous portez en vous une pompe qui ne s’arrête jamais, un réseau de quelque 86 milliards de neurones et un tube digestif long de plusieurs mètres. Ouvrons la planche.',
  },
  {
    id: 'histoire',
    num: 'III',
    nom: 'L’Histoire',
    court: 'Histoire',
    devise: 'Ce que les humains ont osé',
    intro:
      'Des blocs de calcaire hissés sans poulie, des lettres de plomb qui changent le monde, deux puissances qui se défient jusqu’à la Lune. Trois moments où l’humanité a changé d’échelle.',
  },
  {
    id: 'terre',
    num: 'IV',
    nom: 'La Terre & les Dinosaures',
    court: 'Terre & Dinosaures',
    devise: 'Lire le temps dans la pierre',
    intro:
      'Les roches s’empilent comme les pages d’un livre très ancien. Dans l’une d’elles, une fine couche d’argile raconte la fin d’un monde, et les oiseaux du jardin racontent la suite.',
  },
  {
    id: 'oceans',
    num: 'V',
    nom: 'Les Océans',
    court: 'Océans',
    devise: 'Le monde que l’on connaît le moins',
    intro:
      'Les océans couvrent environ 71 % de la planète, et leur profondeur moyenne dépasse 3 600 mètres. Ce chapitre descend dans le noir des abysses, suit le plus grand animal ayant jamais vécu, et le tapis roulant d’eau qui fait le tour du monde.',
  },
  {
    id: 'chimie',
    num: 'VI',
    nom: 'La Chimie du quotidien',
    court: 'Chimie du quotidien',
    devise: 'Ce qui se transforme sous nos yeux',
    intro:
      'Une miche qui gonfle, une bougie qui brûle, un ciel de 14 juillet qui se colore : derrière chaque geste ordinaire, des atomes se réarrangent. Ouvrons le carnet de laboratoire.',
  },
  {
    id: 'inventions',
    num: 'VII',
    nom: 'Les Inventions',
    court: 'Inventions',
    devise: 'Les idées qui ont changé le monde',
    intro:
      'Un rondin devenu roue, une pile de disques de métal qui fait jaillir le courant, quatre ordinateurs reliés en 1969. Trois plans d’ingénieur pour trois révolutions.',
  },
  {
    id: 'volcans',
    num: 'VIII',
    nom: 'Volcans & Séismes',
    court: 'Volcans & Séismes',
    devise: 'Une planète qui bouge encore',
    intro:
      'Sous nos pieds, la Terre n’est ni froide ni immobile. Ses plaques glissent, ses volcans respirent, et une ville romaine figée sous les cendres raconte ce qui arrive quand la montagne se réveille.',
  },
  {
    id: 'lumiere',
    num: 'IX',
    nom: 'La Lumière & les Couleurs',
    court: 'Lumière & Couleurs',
    devise: 'Ce que voient nos yeux, et comment',
    intro:
      'Un rayon de Soleil contient toutes les couleurs. Le ciel les trie, les gouttes de pluie les déplient, et notre œil les recompose avec seulement trois sortes de capteurs. Éteignons la lumière et ouvrons le prisme.',
  },
  {
    id: 'vivant',
    num: 'X',
    nom: 'Le Vivant invisible',
    court: 'Vivant invisible',
    devise: 'Le monde sous la lentille',
    intro:
      'Une goutte d’eau de mare, une pincée de terre, votre propre intestin : partout grouille une vie trop petite pour être vue. Glissons la lame sous le microscope.',
  },
  {
    id: 'meteo',
    num: 'XI',
    nom: 'La Météo & le Climat',
    court: 'Météo & Climat',
    devise: 'Le ciel qui change, la planète qui se réchauffe',
    intro:
      'Les nuages pèsent des centaines de tonnes, la foudre chauffe l’air plus que la surface du Soleil, et quelques molécules de gaz suffisent à réchauffer une planète entière. Déplions la carte du temps.',
  },
  {
    id: 'et-si',
    num: 'XII',
    nom: 'Et si… ?',
    court: 'Et si… ?',
    devise: 'Le monde, à un détail près',
    intro:
      'Retirons une pièce du monde et regardons ce qui bouge. Ce chapitre pose des questions impossibles et y répond avec de vraies études. À chaque étape, il dit ce qui est établi, ce qui est estimé et ce que personne ne sait encore.',
  },
];

export const themeById = (id: string) => THEMES.find((t) => t.id === id)!;
