const { analysisSummary } = require('../src/services/analytics');
const row = (id, label, cat, q, er, topics = ['a'], t = new Date()) => ({ content: { _id: id, title: 't' + id, engagementRate: er }, createdAt: t,
  result: { sentiment: { label }, category: cat, topics, keywords: ['k'], quality: { score: q } } });
test('analysisSummary uses only the latest analysis per content and counts correctly', () => {
  const s = analysisSummary([row(1, 'positive', 'Tips', 8, 5), row(1, 'negative', 'Old', 1, 5), row(2, 'neutral', 'Tips', 6, 2, ['a', 'b'])]);
  expect(s.analysedCount).toBe(2); expect(s.sentiment).toEqual({ positive: 1, neutral: 1, negative: 0 });
  expect(s.categories[0]).toEqual({ name: 'Tips', count: 2 }); expect(s.avgQuality).toBe(7); expect(s.topics[0]).toEqual({ name: 'a', count: 2 }); expect(s.scatter).toHaveLength(2);
});
test('analysisSummary handles empty input', () => expect(analysisSummary([]).avgQuality).toBe(0));
