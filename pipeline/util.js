import { spawn } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';

export const W = 1080, H = 1920;

export function ffmpeg(args) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegPath, ['-y', '-hide_banner', '-loglevel', 'error', ...args], { stdio: ['ignore', 'inherit', 'pipe'] });
    let err = '';
    p.stderr.on('data', d => (err += d));
    p.on('close', c => (c === 0 ? resolve() : reject(new Error(`ffmpeg failed (${c}): ${err}`))));
  });
}

export function ffprobeDuration(file) {
  // ffmpeg-static ships no ffprobe; parse the duration from ffmpeg -i output.
  return new Promise(resolve => {
    const p = spawn(ffmpegPath, ['-i', file], { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', d => (err += d));
    p.on('close', () => {
      const m = err.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
      resolve(m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0);
    });
  });
}

export const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
