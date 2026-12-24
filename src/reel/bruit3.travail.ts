import { calculer } from './bruit3';
const D = calculer();
(self as unknown as Worker).postMessage(D, [D.buffer]);
