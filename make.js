#!/usr/bin/env node
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { writeScript } from './pipeline/script.js';
import { makeVoice } from './pipeline/voice.js';
import { makeSegment } from './pipeline/visuals.js';
import { buildASS } from './pipeline/captions.js';
import { render } from './pipeline/render.js';
import { ffmpeg, ffprobeDuration, slug } from './pipeline/util.js';

const topic = process.argv.slice(2).join(' ').trim();
const t0 = Date.now();
console.log(`[1/5] Script${topic ? ` for "${topic}"` : ' (word of the day)'}`);
const s = await writeScript(topic);
const name = slug(s.word);
const dir = path.resolve('build', name);
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
fs.mkdirSync('output', { recursive: true });
fs.writeFileSync(path.join(dir, 'script.json'), JSON.stringify(s, null, 2));

const parts = [
  { text: s.hook, keyword: s.lines[0].keyword },
  ...s.lines,
  { text: s.cta, keyword: 'startup office' },
];

console.log(`[2/5] Voice (${parts.length} parts)`);
const GAP = 0.2;
let offset = 0;
const allWords = [], segs = [], audioParts = [];
for (const [i, p] of parts.entries()) {
  const f = path.join(dir, `v${i}.mp3`);
  const v = await makeVoice(p.text, f);
  const dur = (await ffprobeDuration(f)) + GAP;
  v.words.forEach(w => allWords.push({ text: w.text, start: w.start + offset, end: w.end + offset }));
  // pad each part's audio to its segment length so audio and video stay aligned
  const padded = path.join(dir, `p${i}.wav`);
  await ffmpeg(['-i', f, '-af', `apad=whole_dur=${dur.toFixed(2)}`, '-ar', '44100', '-ac', '1', padded]);
  audioParts.push(padded);
  segs.push({ keyword: p.keyword, dur, index: i });
  offset += dur;
}
const total = offset;
const listA = path.join(dir, 'alist.txt');
fs.writeFileSync(listA, audioParts.map(f => `file '${path.basename(f)}'`).join('\n'));
await ffmpeg(['-f', 'concat', '-safe', '0', '-i', listA, path.join(dir, 'voice.wav')]);

console.log(`[3/5] Visuals (${process.env.PEXELS_API_KEY ? 'Pexels' : 'generated backgrounds, no PEXELS_API_KEY'})`);
const segFiles = [];
for (const sg of segs) segFiles.push(await makeSegment({ ...sg, dir }));

console.log('[4/5] Captions');
fs.writeFileSync(path.join(dir, 'captions.ass'), buildASS(allWords, `FOUNDER LINGO  |  ${s.word.toUpperCase()}`, total));

console.log('[5/5] Render');
const out = path.join('output', `${name}.mp4`);
await render({ dir, segFiles, voice: path.join(dir, 'voice.wav'), total, out });
console.log(`Done in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${out} (${total.toFixed(1)}s)`);
