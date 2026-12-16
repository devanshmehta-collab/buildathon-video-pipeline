import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import { FONTS_DIR } from './captions.js';

function run(args, cwd) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegPath, ['-y', '-hide_banner', '-loglevel', 'error', ...args], { cwd, stdio: ['ignore', 'inherit', 'pipe'] });
    let err = '';
    p.stderr.on('data', d => (err += d));
    p.on('close', c => (c === 0 ? resolve() : reject(new Error(`ffmpeg failed: ${err}`))));
  });
}

// dir contains: segments list, voice.mp3, captions.ass. Burns captions, mixes ambient music under voice.
export async function render({ dir, segFiles, voice, total, out }) {
  const list = path.join(dir, 'list.txt');
  fs.writeFileSync(list, segFiles.map(f => `file '${path.basename(f)}'`).join('\n'));
  const d = total.toFixed(2);
  // Original ambient pad generated here (no copyrighted music).
  const pad = [220, 277.18, 329.63, 440].map((f, i) => `sin(2*PI*${f}*t)*${[0.5, 0.35, 0.35, 0.15][i]}*(0.8+0.2*sin(2*PI*${0.1 + i * 0.03}*t))`).join('+');
  const fc = [
    `[0:v]subtitles=captions.ass:fontsdir=${FONTS_DIR}[v]`,
    `[2:a]lowpass=f=900,volume=0.11,afade=t=in:d=1.5,afade=t=out:st=${Math.max(0, total - 2).toFixed(2)}:d=2[m]`,
    `[1:a]volume=1.0[vo]`,
    `[vo][m]amix=inputs=2:duration=first:normalize=0[a]`,
  ].join(';');
  await run([
    '-f', 'concat', '-safe', '0', '-i', 'list.txt',
    '-i', path.basename(voice),
    '-f', 'lavfi', '-t', d, '-i', `aevalsrc='${pad}':s=44100:c=stereo`,
    '-filter_complex', fc, '-map', '[v]', '-map', '[a]',
    '-t', d, '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart',
    path.resolve(out),
  ], dir);
}
