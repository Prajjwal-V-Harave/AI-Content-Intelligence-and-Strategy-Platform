process.env.JWT_SECRET = 'test-secret';
const request = require('supertest'); const jwt = require('jsonwebtoken'); const app = require('../src/app');
test('health endpoint', async () => { const r = await request(app).get('/api/health'); expect(r.status).toBe(200); expect(r.body.success).toBe(true); });
test('protected routes reject missing/invalid tokens', async () => {
  for (const p of ['/api/content', '/api/analytics/overview', '/api/calendar', '/api/recommendations']) expect((await request(app).get(p)).status).toBe(401);
  expect((await request(app).get('/api/content').set('Authorization', 'Bearer bad')).status).toBe(401);
});
test('register validates input before touching the DB', async () => {
  const r = await request(app).post('/api/auth/register').send({ name: '', email: 'x', password: '1' });
  expect(r.status).toBe(400); expect(r.body.error).toBe('Validation failed');
});
test('content validation and unknown routes', async () => {
  const t = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, 'test-secret');
  const r = await request(app).post('/api/content').set('Authorization', `Bearer ${t}`).send({ title: 'x', platform: 'tiktok' });
  expect(r.status).toBe(400);
  expect((await request(app).get('/api/nope')).status).toBe(404);
  expect((await request(app).post('/api/assistant/chat').set('Authorization', `Bearer ${t}`).send({ question: '' })).status).toBe(400);
});
