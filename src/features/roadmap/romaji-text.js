/* Splits kana into sounds with their roman letters. No React in here, so the lesson planner can use it. */
const ROWS = {
  a: 'あいうえお', k: 'かきくけこ', s: 'さしすせそ', t: 'たちつてと', n: 'なにぬねの', h: 'はひふへほ', m: 'まみむめも',
  r: 'らりるれろ', g: 'がぎぐげご', z: 'ざじずぜぞ', d: 'だぢづでど', b: 'ばびぶべぼ', p: 'ぱぴぷぺぽ',
};
const MAP = { や: 'ya', ゆ: 'yu', よ: 'yo', わ: 'wa', を: 'o', ん: 'n', ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o' };
for (const [c, row] of Object.entries(ROWS)) [...row].forEach((k, i) => (MAP[k] = (c === 'a' ? '' : c) + 'aiueo'[i]));
Object.assign(MAP, { し: 'shi', ち: 'chi', つ: 'tsu', ふ: 'fu', じ: 'ji', ぢ: 'ji', づ: 'zu' });
const SMALL = { ゃ: 'a', ゅ: 'u', ょ: 'o' };
const hira = (c) => (c >= 'ァ' && c <= 'ヶ' ? String.fromCharCode(c.charCodeAt(0) - 96) : c);

/* 'きって' -> [['き','ki'],['っ','t'],['て','te']] */
export function split(text) {
  const out = [];
  const chars = [...text];
  for (let i = 0; i < chars.length; i++) {
    const c = hira(chars[i]);
    const next = SMALL[hira(chars[i + 1] || '')];
    const base = MAP[c];
    if (base && next) {
      const stem = base.slice(0, -1);
      out.push([chars[i] + chars[++i], (/^(sh|ch|j)$/.test(stem) ? stem : stem + 'y') + next]);
    } else if (c === 'っ') out.push([chars[i], (MAP[hira(chars[i + 1] || '')] || '')[0] || '']);
    else if (c === 'ー') out.push([chars[i], out.length ? out.at(-1)[1].slice(-1) : '']);
    else out.push([chars[i], base || '']);
  }
  return out;
}
