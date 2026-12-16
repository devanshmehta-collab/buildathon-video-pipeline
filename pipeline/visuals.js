import fs from 'node:fs';
import path from 'node:path';
import { ffmpeg, W, H } from './util.js';

const PALETTES = [['0x1b1464', '0xff3d71'], ['0x0f2027', '0x2c9a8c'], ['0x42275a', '0xf7971e'], ['0x141e30', '0x4facfe'], ['0x232526', '0xe94057']];

async function pexelsClip(keyword, dest) {
  const key = process.env.PEXELS_API_KEY;
  if (!key) return null;
  try {
    const r = await fetch(`https://api.pexels.com/videos/search?query=${encodeURIComponent(keyword)}&orientation=portrait&size=medium&per_page=8`, { headers: { Authorization: key } });
    const j = await r.json();
    const v = (j.videos || []).find(v => v.duration >= 4) || (j.videos || [])[0];
    if (!v) return null;
    const f = v.video_files.filter(f => f.height >= f.width && f.width >= 720).sort((a, b) => a.width - b.width)[0] || v.video_files[0];
    const buf = Buffer.from(await (await fetch(f.link)).arrayBuffer());
    fs.writeFileSync(dest, buf);
    return dest;
  } catch (e) {
    console.warn(`Pexels failed for "${keyword}":`, e.message);
    return null;
  }
}

// Renders one silent 1080x1920 segment of `dur` seconds.
export async function makeSegment({ keyword, dur, index, dir }) {
  const out = path.join(dir, `seg${index}.mp4`);
  const raw = path.join(dir, `clip${index}.mp4`);
  const clip = await pexelsClip(keyword, raw);
  const enc = ['-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30'];
  if (clip) {
    const vf = `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},eq=brightness=-0.08:saturation=1.1,setsar=1`;
    await ffmpeg(['-stream_loop', '-1', '-i', clip, '-t', dur.toFixed(2), '-vf', vf, ...enc, out]);
  } else {
    const [c0, c1] = PALETTES[index % PALETTES.length];
    await ffmpeg(['-f', 'lavfi', '-i', `gradients=s=${W}x${H}:c0=${c0}:c1=${c1}:x0=0:y0=0:x1=${W}:y1=${H}:speed=0.03:d=${dur.toFixed(2)}:r=30`, ...enc, out]);
  }
  return out;
}
