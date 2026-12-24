import { ouverture } from './commun';
import { chantierSeul } from '../pyramides';
/** Le chantier de la Grande Pyramide : le jour sous le soleil, le soir dans la lumière rasante. */
export default ouverture([
  { de: [-2.6, 1.7, 10.4], vers: [0.6, 3.3, -2], champ: 42, net: 10.5, flou: 0.06 }, { de: [-2.6, 1.7, 10.4], vers: [0.6, 3.3, -2], champ: 42, net: 10.5, flou: 0.06 },
  { de: [0.8, 1.9, 11.4], vers: [1.6, 5.0, -2], champ: 56, net: 10.5, flou: 0.05 }, { de: [0.8, 1.9, 11.4], vers: [1.6, 5.0, -2], champ: 56, net: 10.5, flou: 0.05 },
], chantierSeul, 8.5e5);
