import fs from 'node:fs';

const PROMPT = topic => `You write 30-second vertical video scripts for "Founder Lingo", a page that explains one startup term a day to first-time founders in India.
Term: "${topic}".
Return ONLY JSON: {"word":string,"hook":string,"lines":[{"text":string,"keyword":string}],"cta":string}
Rules: hook is a punchy first sentence (max 12 words) that creates curiosity. 4 lines, plain spoken English, one idea, one concrete example with numbers or a real company. Total under 90 words. "keyword" is 2 words for a stock-video search that visually matches the line. cta is "Follow for one founder word every day."`;

export async function writeScript(topic) {
  const bank = JSON.parse(fs.readFileSync(new URL('../assets/words.json', import.meta.url)));
  const key = process.env.ANTHROPIC_API_KEY;
  if (key && topic) {
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5', max_tokens: 800, messages: [{ role: 'user', content: PROMPT(topic) }] }),
      });
      const j = await r.json();
      const text = j.content[0].text;
      return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    } catch (e) {
      console.warn('LLM script failed, using built-in bank:', e.message);
    }
  }
  // Offline fallback: a hand-written bank, so the pipeline always runs.
  const hit = topic && bank.find(b => b.word.toLowerCase() === topic.toLowerCase());
  return hit || bank[Math.floor(Date.now() / 864e5) % bank.length];
}
