import { ouverture } from './commun';
import { atelierSeul } from '../electricite';
/** L'atelier des inventions : rouages, pile, bobine et ampoule. Le soir, seule l'ampoule éclaire. */
export default ouverture([
  { de: [-0.25, 1.62, 3.15], vers: [0.05, 1.50, -0.2], champ: 40, net: 3.1, flou: 0.10 }, { de: [-0.25, 1.62, 3.15], vers: [0.05, 1.50, -0.2], champ: 40, net: 3.1, flou: 0.10 },
  { de: [0.95, 1.70, 3.9], vers: [1.05, 1.80, -0.2], champ: 50, net: 3.8, flou: 0.08 }, { de: [0.95, 1.70, 3.9], vers: [1.05, 1.80, -0.2], champ: 50, net: 3.8, flou: 0.08 },
], atelierSeul);
