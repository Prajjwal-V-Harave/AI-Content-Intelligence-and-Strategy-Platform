process.env.JWT_SECRET = 't'; delete process.env.GEMINI_API_KEY;
const fs = require('fs'); const { parseContentCsv } = require('../src/utils/csv');
const { buildEvidence, generateRecommendations, validateRecommendations } = require('../src/services/recommendations');
const { ask } = require('../src/services/assistant');
const load = (f) => parseContentCsv(fs.readFileSync(`${__dirname}/../sample-data/${f}.csv`, 'utf8')).valid.map((v, i) => ({ ...v, _id: f + i }));
const items = ['instagram', 'youtube', 'twitter', 'linkedin'].flatMap(load);
test('all sample datasets parse cleanly', () => expect(items.length).toBe(6 + 4 + 4 + 3));
test('evidence is computed from data', () => {
  const e = buildEvidence(items);
  expect(e.totalPosts).toBe(17); expect(e.platforms[0].avgEngagementRate).toBeGreaterThanOrEqual(e.platforms[3].avgEngagementRate);
  expect(e.topPosts[0].engagementRate).toBeGreaterThanOrEqual(e.topPosts[2].engagementRate);
});
test('demo recommendations pass schema validation and are labelled', async () => {
  const { result, demo } = await generateRecommendations(buildEvidence(items));
  expect(demo).toBe(true); expect(() => validateRecommendations(result)).not.toThrow();
  expect(result.platformTips.length).toBeGreaterThan(0);
});
test('gemini recommendation output is validated', async () => {
  const bad = { generateContent: async () => ({ response: { text: () => '{"topics":1}' } }) };
  await expect(generateRecommendations(buildEvidence(items), { client: bad })).rejects.toThrow(/Invalid AI/);
});
test('assistant demo mode answers from stored data', async () => {
  const r = await ask('why did top post win?', items);
  expect(r.demo).toBe(true); expect(r.reply).toMatch(/17 posts/);
});
