process.env.JWT_SECRET = 't';
const { engagementRate } = require('../src/utils/engagement');
const { parseContentCsv } = require('../src/utils/csv');
const { validateAnalysis, analyzeContent } = require('../src/services/gemini');
const { computeOverview } = require('../src/services/analytics');
const fs = require('fs');
test('engagement rate formula', () => {
  expect(engagementRate({ likes: 50, comments: 10, shares: 5, impressions: 1000 })).toBe(6.5);
  expect(engagementRate({ likes: 5, views: 0, impressions: 0 })).toBe(0);
});
test('csv parses valid sample, maps X->twitter', () => {
  const r = parseContentCsv(fs.readFileSync(__dirname + '/../sample-data/linkedin.csv', 'utf8'));
  expect(r.valid).toHaveLength(3); expect(r.errors).toHaveLength(0);
  expect(parseContentCsv('title,platform,publishedAt\nA,x,2026-01-01').valid[0].platform).toBe('twitter');
});
test('csv rejects missing columns, bad rows, in-file duplicates', () => {
  expect(parseContentCsv('title,likes\nA,1').errors[0].message).toMatch(/Missing columns/);
  const r = parseContentCsv('title,platform,publishedAt\nA,tiktok,2026-01-01\nB,youtube,2026-01-01\nB,youtube,2026-01-01');
  expect(r.valid).toHaveLength(1); expect(r.errors).toHaveLength(2);
});
test('gemini validation rejects bad output and accepts fenced JSON', async () => {
  expect(() => validateAnalysis('nope')).toThrow(/non-JSON/);
  expect(() => validateAnalysis({ summary: 'x' })).toThrow(/Invalid AI/);
  const { result, demo } = await analyzeContent({ title: 'Hello world post', description: '', platform: 'youtube' }, { apiKey: '' });
  expect(demo).toBe(true); expect(validateAnalysis('```json\n' + JSON.stringify(result) + '\n```').category).toBe('General');
});
test('analytics overview totals, ranking and platforms', () => {
  const mk = (p, l, i, d) => ({ platform: p, publishedAt: d, metrics: { likes: l, comments: 0, shares: 0, views: 0, impressions: i }, engagementRate: engagementRate({ likes: l, impressions: i }) });
  const o = computeOverview([mk('youtube', 10, 100, '2026-01-02'), mk('linkedin', 50, 100, '2026-02-02')]);
  expect(o.totals.likes).toBe(60); expect(o.totals.avgEngagementRate).toBe(30);
  expect(o.topPerforming[0].platform).toBe('linkedin'); expect(o.platforms).toHaveLength(2); expect(o.trend).toHaveLength(2);
});
