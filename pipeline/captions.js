import { W, H } from './util.js';

const t = s => {
  const cs = Math.round(s * 100);
  const h = Math.floor(cs / 360000), m = Math.floor((cs % 360000) / 6000), sec = Math.floor((cs % 6000) / 100), c = cs % 100;
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(c).padStart(2, '0')}`;
};

// words: [{text,start,end}] on the final timeline. Shows 3-word chunks, current word highlighted.
export const FONT = process.platform === 'win32' ? 'Arial' : 'Liberation Sans';
export const FONTS_DIR = process.platform === 'win32' ? 'C\\\\:/Windows/Fonts' : '/usr/share/fonts/truetype/liberation';

export function buildASS(words, tag, total) {
  const head = `[Script Info]
ScriptType: v4.00+
PlayResX: ${W}
PlayResY: ${H}
WrapStyle: 0

[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Cap,${FONT},84,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,9,3,5,60,60,0,1
Style: Tag,${FONT},52,&H0000D7FF,&H0000D7FF,&H00000000,&H80000000,-1,0,0,0,100,100,4,0,1,5,0,8,60,60,150,1

[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
`;
  const ev = [`Dialogue: 1,${t(0)},${t(total)},Tag,,0,0,0,,${tag}`];
  const chunks = [];
  let cur = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length === 3 || cur.map(x => x.text).join(' ').length > 13 || /[.!?,]$/.test(w.text)) { chunks.push(cur); cur = []; }
  }
  if (cur.length) chunks.push(cur);
  for (const ch of chunks) {
    ch.forEach((w, k) => {
      const start = w.start;
      const end = k < ch.length - 1 ? ch[k + 1].start : Math.max(w.end, w.start + 0.25);
      const text = ch.map((x, j) => (j === k ? `{\\c&H0000D7FF&\\fscx112\\fscy112}${x.text.toUpperCase()}{\\r}` : x.text.toUpperCase())).join(' ');
      ev.push(`Dialogue: 2,${t(start)},${t(end)},Cap,,0,0,0,,${text}`);
    });
  }
  return head + ev.join('\n') + '\n';
}
