// Thin Gemini wrapper. Returns null when no key/client (caller falls back to labelled demo mode).
async function generate(prompt, { json = false, client, system } = {}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key && !client) return null;
  const m = client || new (require('@google/generative-ai').GoogleGenerativeAI)(key).getGenerativeModel({
    model: process.env.GEMINI_MODEL || 'gemini-2.0-flash', ...(system && { systemInstruction: system }),
    ...(json && { generationConfig: { responseMimeType: 'application/json' } }) });
  return (await m.generateContent(prompt)).response.text();
}
module.exports = { generate };
