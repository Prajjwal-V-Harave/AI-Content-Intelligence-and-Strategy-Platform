const { z } = require('zod'); const { generate } = require('./llm'); const { RULES, wrap } = require('../utils/untrusted');
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const r2 = (n) => Math.round(n * 100) / 100;
const avg = (a) => (a.length ? r2(a.reduce((t, x) => t + x, 0) / a.length) : 0);
function group(items, keyFn) {
  const m = {};
  items.forEach((c) => [].concat(keyFn(c)).forEach((k) => k && (m[k] ||= []).push(c)));
  return Object.entries(m).map(([key, v]) => ({ key, posts: v.length, avgEngagementRate: avg(v.map((c) => c.engagementRate || 0)) }))
    .sort((a, b) => b.avgEngagementRate - a.avgEngagementRate);
}
// Every number the AI may cite is computed here, deterministically.
function buildEvidence(items, analyses = []) {
  if (!items.length) return null;
  const res = new Map(analyses.map((a) => [String(a.content), a.result]));
  const enriched = items.map((c) => ({ ...c, a: res.get(String(c._id)) }));
  const dates = items.map((c) => +new Date(c.publishedAt));
  const weeks = Math.max(1, (Math.max(...dates) - Math.min(...dates)) / (7 * 864e5));
  const top = [...items].sort((a, b) => b.engagementRate - a.engagementRate);
  return {
    totalPosts: items.length, analysedPosts: enriched.filter((c) => c.a).length,
    platforms: group(items, (c) => c.platform),
    weekdays: group(items, (c) => DAYS[new Date(c.publishedAt).getUTCDay()]),
    categories: group(enriched, (c) => c.a?.category),
    keywords: group(enriched, (c) => (c.a?.keywords || []).map((k) => k.toLowerCase())).filter((k) => k.posts >= 2).slice(0, 10),
    postsPerWeek: Object.fromEntries(group(items, (c) => c.platform).map((p) => [p.key, r2(p.posts / weeks)])),
    topPosts: top.slice(0, 3).map((c) => ({ title: c.title, platform: c.platform, engagementRate: c.engagementRate })),
    bottomPosts: top.slice(-3).reverse().map((c) => ({ title: c.title, platform: c.platform, engagementRate: c.engagementRate })),
  };
}
const recSchema = z.object({
  topics: z.array(z.object({ topic: z.string(), reason: z.string() })),
  keywords: z.array(z.object({ keyword: z.string(), reason: z.string() })),
  improvements: z.array(z.object({ suggestion: z.string(), evidence: z.string() })),
  platformTips: z.array(z.object({ platform: z.string(), tip: z.string(), evidence: z.string() })),
  patterns: z.array(z.string()),
  postingFrequency: z.array(z.object({ platform: z.string(), postsPerWeek: z.number().min(0), rationale: z.string() })),
  calendarIdeas: z.array(z.object({ title: z.string(), platform: z.string(), category: z.string(), suggestedDay: z.string() })),
});
function validateRecommendations(raw) {
  let o = raw;
  if (typeof raw === 'string') { try { o = JSON.parse(raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim()); } catch { throw new Error('non-JSON recommendation output'); } }
  const p = recSchema.safeParse(o);
  if (!p.success) throw new Error('Invalid AI recommendation: ' + p.error.issues.map((i) => i.path.join('.')).join(', '));
  return p.data;
}
// Rule-based fallback (demo mode): derived purely from evidence, no AI.
function ruleBased(e) {
  const bp = e.platforms[0], wp = e.platforms[e.platforms.length - 1], bd = e.weekdays[0];
  const kw = e.keywords.length ? e.keywords : [];
  return {
    topics: e.topPosts.map((p) => ({ topic: `More like "${p.title}"`, reason: `Engagement ${p.engagementRate}% on ${p.platform}` })),
    keywords: kw.map((k) => ({ keyword: k.key, reason: `${k.posts} posts averaging ${k.avgEngagementRate}%` })),
    improvements: [{ suggestion: `Rework patterns from "${e.bottomPosts[0].title}"`, evidence: `Lowest performer at ${e.bottomPosts[0].engagementRate}%` }],
    platformTips: [{ platform: bp.key, tip: 'Double down here', evidence: `Best avg engagement ${bp.avgEngagementRate}% across ${bp.posts} posts` },
      ...(wp.key !== bp.key ? [{ platform: wp.key, tip: 'Test new formats', evidence: `Lowest avg engagement ${wp.avgEngagementRate}%` }] : [])],
    patterns: [`${bd.key} posts perform best (${bd.avgEngagementRate}% avg over ${bd.posts} posts)`],
    postingFrequency: Object.entries(e.postsPerWeek).map(([platform, n]) => ({ platform, postsPerWeek: n, rationale: 'Maintain current observed cadence' })),
    calendarIdeas: e.topPosts.map((p) => ({ title: `Follow-up: ${p.title}`, platform: p.platform, category: 'General', suggestedDay: bd.key })),
  };
}
async function generateRecommendations(evidence, opts = {}) {
  const text = await generate(`${RULES}\nTASK: You are a content strategist. Using ONLY the evidence block, return JSON with keys: topics[{topic,reason}], keywords[{keyword,reason}], improvements[{suggestion,evidence}], platformTips[{platform,tip,evidence}], patterns[string], postingFrequency[{platform,postsPerWeek,rationale}], calendarIdeas[{title,platform,category,suggestedDay}]. Every reason/evidence must cite a number from the evidence. Do not invent data.\n${wrap('evidence', evidence)}`, { json: true, client: opts.client, system: RULES });
  if (text == null) return { result: ruleBased(evidence), demo: true, model: 'demo-rules' };
  return { result: validateRecommendations(text), demo: false, model: process.env.GEMINI_MODEL || 'gemini-2.0-flash' };
}
module.exports = { buildEvidence, generateRecommendations, validateRecommendations, ruleBased };
