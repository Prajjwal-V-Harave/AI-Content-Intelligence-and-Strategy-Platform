process.env.JWT_SECRET = 't'; process.env.AUTH_LOGIN_MAX = '3'; process.env.AUTH_REGISTER_MAX = '2';
const request = require('supertest'); const app = require('../src/app');
test('login is rate limited (429) after the limit', async () => {
  for (let i = 0; i < 3; i++) expect((await request(app).post('/api/auth/login').send({})).status).toBe(400);
  const r = await request(app).post('/api/auth/login').send({});
  expect(r.status).toBe(429); expect(r.body.error).toMatch(/too many login/i);
});
test('registration is rate limited (429) independently', async () => {
  for (let i = 0; i < 2; i++) expect((await request(app).post('/api/auth/register').send({})).status).toBe(400);
  expect((await request(app).post('/api/auth/register').send({})).status).toBe(429);
});
