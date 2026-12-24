/** Typographie française : espaces insécables avant : ; ! ? et à l'intérieur des guillemets. */
export const fr = (s) =>
  typeof s !== 'string'
    ? s
    : s
        .replace(/ ([;!?])/g, '\u202F$1')
        .replace(/ :/g, '\u00A0:')
        .replace(/« /g, '«\u00A0')
        .replace(/ »/g, '\u00A0»');

