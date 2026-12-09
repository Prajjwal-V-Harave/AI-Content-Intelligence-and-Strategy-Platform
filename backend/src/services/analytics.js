const { engagementRate } = require('../utils/engagement');
const sum = (a, f) => a.reduce((t, x) => t + (f(x) || 0), 0);
const r2 = (n) => Math.round(n * 100) / 100;
function agg(items) {
  const m = (k) => sum(items, (c) => c.metrics[k]);
  const t = { likes: m('likes'), comments: m('comments'), shares: m('shares'), views: m('views'), impressions: m('impressions') };
  return { count: items.length, ...t,
    avgEngagementRate: items.length ? r2(sum(items, (c) => c.engagementRate ?? engagementRate(c.metrics)) / items.length) : 0 };
}
function computeOverview(items, topN = 5) {
  const rate = (c) => c.engagementRate ?? engagementRate(c.metrics);
  const sorted = [...items].sort((a, b) => rate(b) - rate(a));
  const byPlatform = {}, trend = {};
  items.forEach((c) => {
    (byPlatform[c.platform] ||= []).push(c);
    const k = new Date(c.publishedAt).toISOString().slice(0, 7);
    (trend[k] ||= []).push(c);
  });
  return {
    totals: agg(items),
    topPerforming: sorted.slice(0, topN),
    lowestPerforming: sorted.slice(-topN).reverse(),
    platforms: Object.entries(byPlatform).map(([platform, v]) => ({ platform, ...agg(v) })),
    trend: Object.entries(trend).sort(([a], [b]) => a.localeCompare(b)).map(([month, v]) => ({ month, ...agg(v) })),
  };
}

// Latest analysis per content (rows must be newest-first) -> chart-ready summary. Pure & testable.
function analysisSummary(rows) {
  const seen = new Set(), latest = rows.filter((r) => { const id = String(r.content._id); if (seen.has(id)) return false; seen.add(id); return true; });
  const count = (arr) => Object.entries(arr.reduce((m, k) => ((m[k] = (m[k] || 0) + 1), m), {})).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  const sentiment = { positive: 0, neutral: 0, negative: 0 };
  latest.forEach((r) => { sentiment[r.result.sentiment.label]++; });
  return { analysedCount: latest.length, sentiment, categories: count(latest.map((r) => r.result.category)),
    topics: count(latest.flatMap((r) => r.result.topics.map((t) => t.toLowerCase()))).slice(0, 10),
    keywords: count(latest.flatMap((r) => r.result.keywords.map((t) => t.toLowerCase()))).slice(0, 15),
    avgQuality: latest.length ? Math.round((latest.reduce((t, r) => t + r.result.quality.score, 0) / latest.length) * 100) / 100 : 0,
    scatter: latest.map((r) => ({ quality: r.result.quality.score, engagementRate: r.content.engagementRate || 0, title: r.content.title })) };
}
module.exports = { computeOverview, analysisSummary };
