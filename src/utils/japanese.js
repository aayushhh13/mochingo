/* ---------- speech ---------- */
export const canSpeak =
  typeof window !== 'undefined' &&
  'speechSynthesis' in window &&
  typeof SpeechSynthesisUtterance !== 'undefined';

let jaVoice = null;

if (typeof window !== 'undefined') {
  if (canSpeak) {
    const pick = () => {
      jaVoice = speechSynthesis.getVoices().find((v) => /^ja/i.test(v.lang)) || null;
    };
    pick();
    if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', pick);
  } else {
    document.body.classList.add('no-speech');
  }
}

export function speak(text) {
  if (!canSpeak || !text) return;
  const t = text
    .split('/')[0]
    .replace(/[（(].*?[）)]/g, '')
    .replace(/[～〜・。、…]/g, '');
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'ja-JP';
    u.rate = 0.85;
    if (jaVoice) u.voice = jaVoice;
    speechSynthesis.speak(u);
  } catch {
    // ignore speech synthesis errors
  }
}

/* ---------- array / text helpers ---------- */
export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function enSize(t) {
  const n = t.length;
  return n <= 14 ? 2.6 : n <= 26 ? 2.05 : n <= 48 ? 1.6 : 1.25;
}

export function jpSize(t, wrapWidth) {
  const w = Math.max(200, (wrapWidth || 320) - 64);
  return Math.max(22, Math.min(84, (w * 0.92) / Math.max(1, [...t].length * 1.02)));
}

export const KAN = /[一-鿿々]/;

export const kata = (s) =>
  s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

export const norm = (s) =>
  s
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s\u3000・･～〜\-（）()/.]/g, '');

const VOW = {};
for (const [v, row] of [
  ['あ', 'ぁあかがさざただなはばぱまやゃらわゎ'],
  ['い', 'ぃいきぎしじちぢにひびぴみり'],
  ['う', 'ぅうくぐすずっつづぬふぶぷむゆゅる'],
  ['え', 'ぇえけげせぜてでねへべぺめれ'],
  ['お', 'ぉおこごそぞとどのほぼぽもよょろをん'],
]) {
  for (const ch of row) VOW[ch] = v;
}

/* compare kana loosely: katakana = hiragana, ー = the vowel before it */
export const nv = (s) =>
  norm(s)
    .replace(/[。、！？!?.,]/g, '')
    .replace(/(.)ー/g, (m, p) => ((VOW[p] || 'ー') === 'ー' ? m : p + VOW[p]))
    .replace(/ー/g, '');

/* ---- romaji -> hiragana ---- */
const ROM = (() => {
  const t = { a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お' };
  const rows = {
    k: 'かきくけこ',
    g: 'がぎぐげご',
    s: 'さしすせそ',
    z: 'ざじずぜぞ',
    t: 'たちつてと',
    d: 'だぢづでど',
    h: 'はひふへほ',
    b: 'ばびぶべぼ',
    p: 'ぱぴぷぺぽ',
    m: 'まみむめも',
    r: 'らりるれろ',
    n: 'なにぬねの',
  };
  for (const c in rows) {
    [...rows[c]].forEach((k, i) => {
      t[c + 'aiueo'[i]] = k;
    });
  }
  Object.assign(t, {
    ya: 'や',
    yu: 'ゆ',
    yo: 'よ',
    wa: 'わ',
    wo: 'を',
    shi: 'し',
    chi: 'ち',
    tsu: 'つ',
    fu: 'ふ',
    ji: 'じ',
    je: 'じぇ',
    she: 'しぇ',
    che: 'ちぇ',
    fa: 'ふぁ',
    fi: 'ふぃ',
    fe: 'ふぇ',
    fo: 'ふぉ',
    '-': 'ー',
  });
  const y = {
    ky: 'き',
    gy: 'ぎ',
    sy: 'し',
    sh: 'し',
    zy: 'じ',
    j: 'じ',
    jy: 'じ',
    ty: 'ち',
    ch: 'ち',
    cy: 'ち',
    dy: 'ぢ',
    ny: 'に',
    hy: 'ひ',
    by: 'び',
    py: 'ぴ',
    my: 'み',
    ry: 'り',
  };
  const sm = { a: 'ゃ', u: 'ゅ', o: 'ょ' };
  for (const p in y) {
    for (const v in sm) t[p + v] = y[p] + sm[v];
  }
  const sk = { a: 'ぁ', i: 'ぃ', u: 'ぅ', e: 'ぇ', o: 'ぉ' };
  for (const v in sk) {
    t['x' + v] = sk[v];
    t['l' + v] = sk[v];
  }
  for (const p of ['x', 'l']) {
    Object.assign(t, {
      [p + 'ya']: 'ゃ',
      [p + 'yu']: 'ゅ',
      [p + 'yo']: 'ょ',
      [p + 'tu']: 'っ',
      [p + 'tsu']: 'っ',
      [p + 'wa']: 'ゎ',
    });
  }
  return t;
})();

export function toKana(src, fin) {
  const s = src.toLowerCase();
  let out = '';
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (!/[a-z'-]/.test(ch)) {
      out += src[i];
      i++;
      continue;
    }
    let hit = null;
    for (let L = 4; L >= 1; L--) {
      const k = s.substr(i, L);
      if (k.length === L && ROM[k]) {
        hit = k;
        break;
      }
    }
    if (hit) {
      out += ROM[hit];
      i += hit.length;
      continue;
    }
    if (ch === 'n') {
      const nx = s[i + 1];
      if (nx === undefined) {
        out += fin ? 'ん' : 'n';
        i++;
        continue;
      }
      if (nx === "'") {
        out += 'ん';
        i += 2;
        continue;
      }
      if (nx === 'n') {
        const th = s[i + 2];
        out += 'ん';
        i += th && /[aiueoy]/.test(th) ? 1 : 2;
        continue;
      }
      if (!/[aiueoy]/.test(nx)) {
        out += 'ん';
        i++;
        continue;
      }
      out += 'n';
      i++;
      continue;
    }
    if (ch === s[i + 1] && /[a-z]/.test(ch) && !/[aiueo]/.test(ch)) {
      out += 'っ';
      i++;
      continue;
    }
    if (ch === 't' && s.startsWith('ch', i + 1)) {
      out += 'っ';
      i++;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}
