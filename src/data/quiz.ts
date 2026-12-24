/** Trois affirmations « Vrai ou faux ? » par planche : [affirmation, réponse, explication]. Aucun score. */
export type Question = [string, boolean, string];

export const QUIZ: Record<string, Question[]> = {
  'systeme-solaire': [
    ['La lumière du Soleil met environ 8 minutes à nous atteindre.', true, 'Elle parcourt quelque 150 millions de kilomètres à environ 300 000 km par seconde.'],
    ['Mercure, la plus proche du Soleil, est la planète la plus chaude.', false, 'C’est Vénus : son épaisse atmosphère retient la chaleur.'],
    ['Pluton est classée planète naine depuis 2006.', true, 'L’Union astronomique internationale a précisé cette année-là ce qu’est une planète.'],
  ],
  'vie-etoile': [
    ['Le Soleil brûle comme un feu, grâce à de l’oxygène.', false, 'Il tire son énergie de la fusion nucléaire de l’hydrogène en hélium.'],
    ['Le Soleil finira sa vie en explosant en supernova.', false, 'Il n’est pas assez massif : il enflera en géante rouge puis laissera une naine blanche.'],
    ['Une partie des atomes de votre corps a été fabriquée dans des étoiles.', true, 'Le carbone, l’oxygène ou le fer se sont formés dans des étoiles.'],
  ],
  lune: [
    ['La Lune nous montre toujours à peu près la même face.', true, 'Elle tourne sur elle-même dans le même temps qu’elle tourne autour de la Terre.'],
    ['La face cachée de la Lune ne reçoit jamais de lumière.', false, 'Elle a ses jours et ses nuits comme l’autre face.'],
    ['La Lune s’éloigne lentement de la Terre.', true, 'D’environ 3,8 centimètres par an.'],
  ],
  coeur: [
    ['Le sang pauvre en oxygène est bleu.', false, 'Il est rouge sombre. Le bleu est une convention des schémas.'],
    ['Un cœur greffé peut battre sans les nerfs qui le reliaient au cerveau.', true, 'Son nœud sinusal déclenche lui-même les battements.'],
    ['L’artère pulmonaire transporte du sang pauvre en oxygène.', true, 'Une artère part du cœur, quelle que soit sa cargaison.'],
  ],
  cerveau: [
    ['Nous n’utilisons que 10 % de notre cerveau.', false, 'C’est un mythe : l’imagerie montre que toutes les régions ont une activité.'],
    ['Le cerveau compte environ 86 milliards de neurones.', true, 'C’est l’estimation actuelle pour un adulte.'],
    ['L’hémisphère gauche commande surtout le côté droit du corps.', true, 'La plupart des voies motrices se croisent.'],
  ],
  bouchee: [
    ['La digestion commence dès la bouche.', true, 'La mastication broie et la salive commence à découper l’amidon.'],
    ['L’essentiel des nutriments est absorbé dans l’estomac.', false, 'C’est le rôle de l’intestin grêle.'],
    ['On peut avaler la tête en bas.', true, 'Les contractions de l’œsophage poussent la bouchée, pas seulement la pesanteur.'],
  ],
  pyramides: [
    ['On a retrouvé près de Gizeh les lieux de vie et des tombes de bâtisseurs.', true, 'Ils renseignent sur des équipes nourries et organisées.'],
    ['La pyramide de Khéops est restée la plus haute construction du monde pendant des millénaires.', true, 'Elle n’a été dépassée qu’au Moyen Âge.'],
    ['Cléopâtre a vécu plus près de la construction de Khéops que de notre époque.', false, 'Environ 2 500 ans la séparent de Khéops, et un peu plus de 2 000 de nous.'],
  ],
  imprimerie: [
    ['Gutenberg a inventé le tout premier procédé d’impression au monde.', false, 'On imprimait déjà en Asie, à partir de planches gravées.'],
    ['Des caractères mobiles ont été utilisés en Chine avant Gutenberg.', true, 'Vers 1040, Bi Sheng en fabriquait en argile.'],
    ['La Bible de Gutenberg date des environs de 1455.', true, 'C’est le premier grand livre imprimé en Europe avec des caractères mobiles.'],
  ],
  'course-espace': [
    ['Spoutnik 1 emportait un cosmonaute.', false, 'C’était une petite sphère inhabitée émettant un signal radio.'],
    ['En 1961, Youri Gagarine a fait le tour de la Terre.', true, 'Son vol a duré 108 minutes.'],
    ['Des vaisseaux américain et soviétique se sont amarrés en 1975.', true, 'La mission Apollo-Soyouz a symbolisé une détente.'],
  ],
  extinction: [
    ['Tous les dinosaures ont disparu il y a 66 millions d’années.', false, 'Les oiseaux sont des dinosaures bien vivants.'],
    ['Une fine couche d’argile riche en iridium marque cette limite.', true, 'L’iridium, rare dans la croûte, a orienté vers un astéroïde.'],
    ['L’extinction de la fin du Permien a été encore plus sévère.', true, 'Il y a 252 millions d’années, la plupart des espèces marines ont disparu.'],
  ],
  tyrannosaure: [
    ['Le tyrannosaure a vécu en même temps que le stégosaure.', false, 'Plus de 70 millions d’années les séparent.'],
    ['Le tyrannosaure avait deux doigts à chaque main.', true, 'Ses bras étaient courts mais musclés.'],
    ['Le tyrannosaure vivait plus près de notre époque que de celle du stégosaure.', true, '66 millions d’années nous séparent de lui, davantage le séparaient du stégosaure.'],
  ],
  'oiseaux-dinosaures': [
    ['Les oiseaux descendent de dinosaures théropodes.', true, 'Ils partagent de nombreux caractères avec des prédateurs bipèdes.'],
    ['Les plumes sont apparues avant le vol.', true, 'Des dinosaures non volants en portaient déjà.'],
    ['Les ptérosaures sont les ancêtres des oiseaux.', false, 'Ces reptiles volants forment un groupe différent.'],
  ],
  abysses: [
    ['Posé au fond de la fosse des Mariannes, l’Everest dépasserait de l’eau.', false, 'Son sommet resterait à plus de 2 000 mètres sous la surface.'],
    ['Des communautés animales vivent grâce à la chimie des roches.', true, 'Autour des sources hydrothermales, des bactéries remplacent les plantes.'],
    ['La lumière utile aux algues atteint environ 200 mètres.', true, 'En dessous, la photosynthèse devient impossible.'],
  ],
  'baleine-bleue': [
    ['La baleine bleue est un poisson.', false, 'C’est un mammifère : elle respire de l’air et allaite.'],
    ['Elle se nourrit surtout de krill.', true, 'Elle le filtre avec ses fanons.'],
    ['En plongée, son cœur peut descendre à deux battements par minute.', true, 'Un capteur posé en 2019 l’a mesuré.'],
  ],
  courants: [
    ['Près du Groenland, l’eau plonge parce qu’elle est froide et salée.', true, 'Elle est alors plus dense que l’eau voisine.'],
    ['Une masse d’eau fait le tour du tapis roulant en quelques semaines.', false, 'Il faut de l’ordre de mille ans.'],
    ['L’océan a absorbé environ 90 % de la chaleur en excès.', true, 'C’est le grand amortisseur du réchauffement.'],
  ],
  pain: [
    ['La levure du boulanger est un champignon d’une seule cellule.', true, 'Elle se multiplie en bourgeonnant.'],
    ['C’est surtout le dioxyde de carbone qui fait lever la pâte.', true, 'Le réseau de gluten retient ses bulles.'],
    ['Le pain rassit seulement parce qu’il sèche.', false, 'L’amidon recristallise aussi, même dans un sac fermé.'],
  ],
  feu: [
    ['Dans une bougie, la cire solide brûle directement.', false, 'Elle fond, monte dans la mèche et se vaporise : c’est le gaz qui brûle.'],
    ['En apesanteur, la flamme d’une bougie devient presque sphérique.', true, 'L’air chaud ne monte plus.'],
    ['Une bougie qui brûle produit de l’eau.', true, 'L’hydrogène de la cire s’unit à l’oxygène.'],
  ],
  'feux-artifice': [
    ['Le rouge d’un feu d’artifice vient souvent du strontium.', true, 'Chaque métal a ses couleurs.'],
    ['Le bleu est la couleur la plus facile à obtenir.', false, 'Les composés qui le produisent supportent mal la chaleur.'],
    ['Le son met environ trois secondes par kilomètre.', true, 'La lumière, elle, arrive presque instantanément.'],
  ],
  roue: [
    ['La roue est apparue avant l’agriculture.', false, 'Elle vient des millénaires plus tard.'],
    ['En Mésoamérique, on fabriquait des figurines à roulettes.', true, 'Le principe était connu sans servir au transport.'],
    ['La roue à rayons apparaît vers 2000 avant notre ère.', true, 'Bien plus légère, elle permet des chars rapides.'],
  ],
  electricite: [
    ['Dans un fil, les électrons avancent presque à la vitesse de la lumière.', false, 'Ils dérivent très lentement ; c’est la poussée qui se transmet vite.'],
    ['Un aimant qui bouge dans une bobine crée un courant.', true, 'C’est l’induction, découverte par Faraday.'],
    ['Volta a présenté sa pile en 1800.', true, 'Pour la première fois, un courant continu et durable.'],
  ],
  internet: [
    ['Internet et le Web sont la même chose.', false, 'Le Web est un des services qui fonctionnent sur Internet.'],
    ['Le premier message envoyé sur ARPANET fut « LO ».', true, 'Le système a planté avant la fin de « LOGIN ».'],
    ['Le trafic entre continents passe surtout par satellite.', false, 'Il passe presque entièrement par des câbles sous-marins.'],
  ],
  volcan: [
    ['Les laves les plus fluides donnent les éruptions les plus explosives.', false, 'C’est le magma visqueux qui piège les gaz et explose.'],
    ['Une nuée ardente peut dévaler à plus de 100 km/h.', true, 'C’est le danger le plus meurtrier.'],
    ['Le Tambora est lié à « l’année sans été » de 1816.', true, 'Son voile de soufre a refroidi l’hémisphère Nord.'],
  ],
  tectonique: [
    ['L’Atlantique s’élargit de quelques centimètres par an.', true, 'Environ deux centimètres et demi.'],
    ['Le manteau terrestre est un océan de lave liquide.', false, 'C’est une roche solide qui se déforme très lentement.'],
    ['Le sommet de l’Everest est fait de calcaire marin.', true, 'Un ancien fond de mer soulevé par une collision.'],
  ],
  pompei: [
    ['Les habitants savaient vivre au pied d’un volcan actif.', false, 'Le Vésuve n’était pas entré en éruption de mémoire d’homme.'],
    ['Les moulages viennent de plâtre coulé dans des creux de la cendre.', true, 'La méthode est due à Giuseppe Fiorelli.'],
    ['Le Vésuve est aujourd’hui éteint.', false, 'Il est actif et très surveillé.'],
  ],
  'arc-en-ciel': [
    ['On voit un arc-en-ciel en regardant vers le Soleil.', false, 'Il faut lui tourner le dos.'],
    ['Dans l’arc secondaire, les couleurs sont inversées.', true, 'La lumière y a rebondi deux fois.'],
    ['Un arc-en-ciel est en réalité un cercle.', true, 'L’horizon en cache le bas.'],
  ],
  'ciel-bleu': [
    ['Le ciel est bleu parce qu’il reflète l’océan.', false, 'C’est l’air lui-même qui diffuse surtout le bleu.'],
    ['L’air diffuse davantage le bleu que le rouge.', true, 'Environ cinq à six fois plus.'],
    ['Sur Mars, le coucher de Soleil est bleuté.', true, 'À cause des fines poussières.'],
  ],
  'oeil-couleurs': [
    ['Les bâtonnets nous permettent de voir les couleurs.', false, 'Ce sont les cônes.'],
    ['Un écran produit une impression de jaune avec du rouge et du vert.', true, 'Les cônes répondent comme devant une lumière jaune.'],
    ['L’image se forme à l’envers sur la rétine.', true, 'Le cerveau l’interprète à l’endroit.'],
  ],
  cellule: [
    ['Toutes les cellules possèdent un noyau.', false, 'Les bactéries n’en ont pas.'],
    ['Les mitochondries descendent d’anciennes bactéries.', true, 'Elles ont gardé leur propre ADN.'],
    ['Robert Hooke a nommé les « cellules » en observant du liège.', true, 'En 1665.'],
  ],
  microbiote: [
    ['Nous avons dix fois plus de bactéries que de cellules.', false, 'Les estimations récentes donnent des nombres du même ordre.'],
    ['Le côlon est le quartier le plus peuplé du tube digestif.', true, 'Environ cent milliards de bactéries par millilitre.'],
    ['Les antibiotiques soignent un rhume.', false, 'Le rhume est viral : les antibiotiques sont sans effet.'],
  ],
  virus: [
    ['Un virus peut se multiplier tout seul.', false, 'Il a besoin des machines d’une cellule.'],
    ['Une partie de notre ADN vient d’anciens virus.', true, 'Environ 8 %.'],
    ['La variole a été éradiquée.', true, 'L’OMS l’a déclaré en 1980.'],
  ],
  nuages: [
    ['Un nuage est fait de vapeur d’eau.', false, 'Il est fait de gouttelettes ou de cristaux de glace ; la vapeur est invisible.'],
    ['Un petit cumulus peut contenir des centaines de tonnes d’eau.', true, 'Réparties dans un très grand volume d’air.'],
    ['Les cirrus sont faits de glace.', true, 'Ils flottent très haut, là où il fait très froid.'],
  ],
  orage: [
    ['La foudre ne frappe jamais deux fois au même endroit.', false, 'Les points hauts sont frappés de nombreuses fois.'],
    ['Une voiture protège de la foudre grâce à ses pneus.', false, 'C’est sa carrosserie métallique qui conduit le courant autour de vous.'],
    ['Trois secondes entre éclair et tonnerre, c’est environ un kilomètre.', true, 'Le son parcourt environ 340 mètres par seconde.'],
  ],
  'effet-serre': [
    ['Sans effet de serre, la surface serait en moyenne vers −18 °C.', true, 'Au lieu d’environ 15 °C.'],
    ['L’azote est le principal gaz à effet de serre.', false, 'Il n’absorbe presque pas l’infrarouge.'],
    ['Eunice Foote a étudié l’échauffement du CO₂ dès 1856.', true, 'Son travail est longtemps resté oublié.'],
  ],
  'lune-disparue': [
    ['Sans la Lune, il n’y aurait plus aucune marée.', false, 'Le Soleil en crée aussi, environ deux fois plus faibles que celles de la Lune.'],
    ['On verrait encore la Lune un peu plus d’une seconde après sa disparition.', true, 'Sa lumière met environ 1,28 seconde à nous parvenir.'],
    ['Sans la Lune, la Terre basculerait dès la première nuit.', false, 'Son axe mettrait des millions d’années à changer beaucoup.'],
  ],
};
