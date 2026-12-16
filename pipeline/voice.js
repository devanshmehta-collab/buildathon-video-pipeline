import { EdgeTTS } from 'node-edge-tts';
import fs from 'node:fs';

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Returns { audio, words:[{text,start,end}] } with times in seconds. Retries on rate limits (HTTP 429).
export async function makeVoice(text, outFile) {
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      const tts = new EdgeTTS({
        voice: process.env.TTS_VOICE || 'en-IN-NeerjaExpressiveNeural',
        lang: 'en-IN',
        outputFormat: 'audio-24khz-96kbitrate-mono-mp3',
        rate: '+8%',
        saveSubtitles: true,
        timeout: 30000,
      });
      await tts.ttsPromise(text, outFile);
      const raw = JSON.parse(fs.readFileSync(outFile + '.json', 'utf8'));
      const words = raw.map(w => ({ text: w.part.trim(), start: w.start / 1000, end: w.end / 1000 })).filter(w => w.text);
      await sleep(600); // be gentle with the free endpoint
      return { audio: outFile, words };
    } catch (e) {
      if (attempt === 6) throw e;
      const wait = 2000 * attempt;
      console.warn(`  TTS attempt ${attempt} failed (${e.message}); retrying in ${wait / 1000}s`);
      await sleep(wait);
    }
  }
}
