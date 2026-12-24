/** Transforme une date écrite pour la lecture (« v. 2560 av. J.-C. », « −66 Ma ») en année, pour la trier. */
export function annee(texte: string): number {
  const s = texte.replace(/\s+/g, ' ').trim();
  const num = (x: string) => Number(x.replace(',', '.').replace(/ /g, ''));
  let m: RegExpMatchArray | null;
  const nombre = (x: string) => Number(x.replace(/,/g, ''));
  if ((m = s.match(/([\d.]+) billion/))) return -Number(m[1]) * 1e9;
  if ((m = s.match(/([\d.,]+) million years/))) return -nombre(m[1]) * 1e6;
  if ((m = s.match(/([\d,]+) years ago/))) return -nombre(m[1]);
  if ((m = s.match(/([\d,]+)(?:s)? BC/))) return -nombre(m[1]);
  if ((m = s.match(/(\d+)(?:st|nd|rd|th) century( BC)?/))) return m[2] ? -(Number(m[1]) * 100 - 50) : (Number(m[1]) - 1) * 100 + 50;
  if (/Antiquity|Ancient/.test(s)) return -500;
  if ((m = s.match(/([\d,]+) milliards? d/))) return -num(m[1]) * 1e9;
  if ((m = s.match(/([\d,]+) millions? d/))) return -num(m[1]) * 1e6;
  if ((m = s.match(/−\s?([\d,]+).*Ma/))) return -num(m[1]) * 1e6;
  if ((m = s.match(/([\d ]+) av\. J\.-C\./))) return -num(m[1]);
  if ((m = s.match(/^([IVXL]+)(?:ᵉ|e)? siècle/))) {
    const r: Record<string, number> = { I: 1, V: 5, X: 10, L: 50 };
    const n = [...m[1]].reduce((acc, c, i, a) => acc + (r[c] < (r[a[i + 1]] ?? 0) ? -r[c] : r[c]), 0);
    return (n - 1) * 100 + 50;
  }
  if (/Antiquité/.test(s)) return -500;
  const all = s.match(/\d{2,4}/g);
  if (all) return Number(all[all.length - 1]);
  throw new Error(`Date non reconnue dans une frise : « ${texte} »`);
}

export const EPOQUES: { id: string; nom: string; avant: number }[] = [
  { id: 'profond', nom: 'Le temps profond', avant: -500000 },
  { id: 'antiquite', nom: 'Préhistoire et Antiquité', avant: 476 },
  { id: 'moyen-age', nom: 'Moyen Âge', avant: 1500 },
  { id: 'lumieres', nom: 'De 1500 à 1800', avant: 1800 },
  { id: 'xix', nom: 'Le XIXᵉ siècle', avant: 1900 },
  { id: 'xx-a', nom: 'De 1900 à 1950', avant: 1950 },
  { id: 'xx-b', nom: 'De 1950 à 2000', avant: 2000 },
  { id: 'xxi', nom: 'Depuis 2000', avant: Infinity },
];
