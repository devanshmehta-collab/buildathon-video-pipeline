# Founder Lingo: an AI page that explains one startup word a day

**Niche:** one startup term per day, explained in ~30 seconds for first-time founders.
**Pipeline:** topic in, finished 1080x1920 short video out. One command.

```
topic -> script -> voice -> visuals -> captions -> music + render -> output/<word>.mp4
```

## Run it
Requires Node 18+. No system ffmpeg needed (bundled via `ffmpeg-static`).

```
npm install
node make.js               # word of the day from the built-in bank
node make.js Runway        # a specific word
node make.js "cap table"   # any topic (needs ANTHROPIC_API_KEY)
```
Result: `output/<word>.mp4`. Committed example: [`output/runway.mp4`](output/runway.mp4).

## Keys (all optional; kept in `.env`, which is gitignored)
Copy `.env.example` to `.env`.

| Key | Effect |
|---|---|
| `PEXELS_API_KEY` | Real stock footage per line. Without it, animated gradient backgrounds. |
| `ANTHROPIC_API_KEY` | LLM writes the script for any topic. Without it, a hand-written word bank is used. |

Voice uses free Microsoft Edge TTS (no key). It sometimes rate-limits (HTTP 429); the code retries automatically, so a run can take 1-2 minutes.

## How it works
- `pipeline/script.js`: hook, 4 plain-spoken lines, CTA. Hook in the first 2 seconds, one idea, a concrete example.
- `pipeline/voice.js`: `en-IN` neural voice, one clip per script part, with word-level timings.
- `pipeline/visuals.js`: one 9:16 segment per part (Pexels clip cropped to 1080x1920, or generated gradient).
- `pipeline/captions.js`: big burned-in captions, 3 words at a time, current word highlighted, plus a page tag.
- `pipeline/render.js`: concatenates segments, burns captions, mixes in an original generated ambient pad under the voice (no copyrighted music).

## Daily schedule
`.github/workflows/daily.yml` runs `node make.js` every day at 08:00 IST (and on demand from the Actions tab), then commits the new MP4 to `output/`.
Add `PEXELS_API_KEY` (and optionally `ANTHROPIC_API_KEY`) under Settings > Secrets and variables > Actions. It also runs without them.
Locally, a Windows Task Scheduler entry running `node make.js` in this folder does the same.
