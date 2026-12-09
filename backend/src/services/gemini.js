const { z } = require('zod'); const { RULES, wrap } = require('../utils/untrusted');
const analysisSchema = z.object({
  summary: z.string().min(1),
  keywords: z.array(z.string()).max(15),
  sentiment: z.object({ label: z.enum(['positive', 'neutral', 'negative']), score: z.number().min(-1).max(1) }),
  topics: z.array(z.string()).max(8),
  category: z.string().min(1),
  audienceRelevance: z.object({ audience: z.string(), score: z.number().min(0).max(10), reasoning: z.string() }),
  quality: z.object({ score: z.number().min(0).max(10), strengths: z.array(z.string()), weaknesses: z.array(z.string()) }),
  tone: z.object({ tone: z.string(), style: z.string() }),
});
const stripFences = (t) => t.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
function validateAnalysis(raw) {
  let obj = raw;
  if (typeof raw === 'string') { try { obj = JSON.parse(stripFences(raw)); } catch { throw new Error('Gemini returned non-JSON output'); } }
  const p = analysisSchema.safeParse(obj);
  if (!p.success) throw new Error(`Invalid AI response: ${p.error.issues.map((i) => i.path.join('.')).join(', ')}`);
  return p.data;
}
function mockAnalysis(c) {
  const words = [...new Set(`${c.title} ${c.description}`.toLowerCase().match(/[a-z]{5,}/g) || [])].slice(0, 6);
  return { summary: `[DEMO] ${c.title}`, keywords: words, sentiment: { label: 'neutral', score: 0 },
    topics: words.slice(0, 3), category: 'General',
    audienceRelevance: { audience: 'General audience', score: 5, reasoning: 'Demo mode: no AI call was made.' },
    quality: { score: 5, strengths: ['Demo placeholder'], weaknesses: ['Add GEMINI_API_KEY for real analysis'] },
    tone: { tone: 'neutral', style: 'unknown (demo)' } };
}
async function analyzeContent(c, { apiKey = process.env.GEMINI_API_KEY, model = process.env.GEMINI_MODEL || 'gemini-2.0-flash', client } = {}) {
  if (!apiKey && !client) return { result: mockAnalysis(c), demo: true, model: 'demo-mock' };
  const gen = client || new (require('@google/generative-ai').GoogleGenerativeAI)(apiKey).getGenerativeModel({ model, generationConfig: { responseMimeType: 'application/json' } });
  const prompt = `${RULES}\nTASK: Analyse the ${c.platform} content in the content block. Respond ONLY with JSON with keys: summary, keywords[], sentiment{label(positive|neutral|negative),score(-1..1)}, topics[], category, audienceRelevance{audience,score(0-10),reasoning}, quality{score(0-10),strengths[],weaknesses[]}, tone{tone,style}.\n${wrap('content', { title: c.title, description: c.description })}`;
  const res = await gen.generateContent(prompt);
  return { result: validateAnalysis(res.response.text()), demo: false, model };
}
module.exports = { analyzeContent, validateAnalysis, mockAnalysis };
