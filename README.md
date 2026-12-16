# Build-a-thon: AI short-video pipeline

One command in, one short 1080x1920 video out: topic -> script -> voice -> visuals -> captions -> MP4.

## Status
Scaffold only. Pipeline is being built.

## Setup
1. Install Python 3.10+ and ffmpeg.
2. `pip install -r requirements.txt`
3. Copy `.env.example` to `.env` and add your keys (`.env` is gitignored).

## Run
```
python make.py "your topic"
```
Output lands in `output/<slug>.mp4`.

## Pipeline
`script` -> `voice` -> `visuals` -> `captions` -> `render`
