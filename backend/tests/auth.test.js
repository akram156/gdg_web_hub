const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const AuditLog = require('../src/models/AuditLog');
const { outbox } = require('../src/utils/mailer');
const db = require('./helpers/db');
const { createUser, loginAs, bearer, PASSWORD } = require('./helpers/factory');

beforeAll(db.connect);
afterAll(db.disconnect);
beforeEach(async () => {
  await db.clear();
  outbox.length = 0;
});

const registration = { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', password: PASSWORD };

describe('registration', () => {
  it('creates a pending member and never returns secrets', async () => {
    const res = await request(app).post('/api/auth/register').send(registration);
    expect(res.status).toBe(201);
    expect(res.body.data.user.status).toBe('pending');
    expect(res.body.data.user.role).toBe('member');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.token).toBeUndefined();
    const stored = await User.findOne({ email: 'ada@example.com' }).select('+passwordHash');
    expect(stored.passwordHash).not.toBe(PASSWORD);
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it('rejects attempts to self-assign a role', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...registration, role: 'admin' });
    expect(res.status).toBe(400);
    expect(await User.countDocuments()).toBe(0);
  });

  it('rejects weak passwords and duplicate emails', async () => {
    const weak = await request(app).post('/api/auth/register').send({ ...registration, password: 'short' });
    expect(weak.status).toBe(400);
    await request(app).post('/api/auth/register').send(registration);
    const dup = await request(app).post('/api/auth/register').send(registration);
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('EMAIL_TAKEN');
  });
});

describe('login', () => {
  it('signs in an active member', async () => {
    const user = await createUser();
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.tokenVersion).toBeUndefined();
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    const user = await createUser();
    const wrong = await request(app).post('/api/auth/login').send({ email: user.email, password: 'Wrong-pass1' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: PASSWORD });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });

  it('blocks pending and deactivated accounts', async () => {
    const pending = await createUser({ status: 'pending' });
    const off = await createUser({ status: 'deactivated' });
    const a = await request(app).post('/api/auth/login').send({ email: pending.email, password: PASSWORD });
    const b = await request(app).post('/api/auth/login').send({ email: off.email, password: PASSWORD });
    expect(a.status).toBe(403);
    expect(a.body.error.code).toBe('ACCOUNT_PENDING');
    expect(b.status).toBe(403);
    expect(b.body.error.code).toBe('ACCOUNT_DEACTIVATED');
  });

  it('is not vulnerable to NoSQL operator injection', async () => {
    await createUser();
    const res = await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
  });

  it('records the login in the audit log', async () => {
    const user = await createUser();
    await loginAs(user);
    expect(await AuditLog.countDocuments({ action: 'auth.login', actor: user._id })).toBe(1);
  });
});

describe('sessions', () => {
  it('requires a valid token for /me', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set(bearer('garbage'))).status).toBe(401);
    const user = await createUser();
    const token = await loginAs(user);
    const res = await request(app).get('/api/auth/me').set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(user.email);
  });

  it('invalidates the token on logout', async () => {
    const token = await loginAs(await createUser());
    expect((await request(app).post('/api/auth/logout').set(bearer(token))).status).toBe(200);
    expect((await request(app).get('/api/auth/me').set(bearer(token))).status).toBe(401);
  });

  it('stops working as soon as an account is deactivated', async () => {
    const user = await createUser();
    const token = await loginAs(user);
    await User.updateOne({ _id: user._id }, { status: 'deactivated' });
    const res = await request(app).get('/api/auth/me').set(bearer(token));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_DEACTIVATED');
  });
});

describe('password management', () => {
  it('changes the password, keeps the current session and revokes older tokens', async () => {
    const user = await createUser();
    const oldToken = await loginAs(user);
    const res = await request(app)
      .post('/api/auth/change-password')
      .set(bearer(oldToken))
      .send({ currentPassword: PASSWORD, newPassword: 'NewPassw0rd' });
    expect(res.status).toBe(200);
    expect((await request(app).get('/api/auth/me').set(bearer(oldToken))).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set(bearer(res.body.data.token))).status).toBe(200);
    const relogin = await request(app).post('/api/auth/login').send({ email: user.email, password: 'NewPassw0rd' });
    expect(relogin.status).toBe(200);
  });

  it('rejects a wrong current password', async () => {
    const token = await loginAs(await createUser());
    const res = await request(app)
      .post('/api/auth/change-password')
      .set(bearer(token))
      .send({ currentPassword: 'Nope-nope1', newPassword: 'NewPassw0rd' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('WRONG_PASSWORD');
  });

  it('runs the forgot/reset flow with a single-use token', async () => {
    const user = await createUser();
    const generic = await request(app).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });
    expect(generic.status).toBe(200);
    expect(outbox).toHaveLength(0);

    const res = await request(app).post('/api/auth/forgot-password').send({ email: user.email });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(generic.body);
    expect(outbox).toHaveLength(1);
    const token = outbox[0].text.match(/token=([a-f0-9]{64})/)[1];

    const reset = await request(app).post('/api/auth/reset-password').send({ token, password: 'Reset-Passw0rd' });
    expect(reset.status).toBe(200);
    expect((await request(app).post('/api/auth/login').send({ email: user.email, password: 'Reset-Passw0rd' })).status).toBe(200);

    const reuse = await request(app).post('/api/auth/reset-password').send({ token, password: 'Another-Passw0rd' });
    expect(reuse.status).toBe(400);
  });

  it('does not store the reset token in plain text', async () => {
    const user = await createUser();
    await request(app).post('/api/auth/forgot-password').send({ email: user.email });
    const token = outbox[0].text.match(/token=([a-f0-9]{64})/)[1];
    const stored = await User.findById(user._id).select('+passwordResetTokenHash');
    expect(stored.passwordResetTokenHash).toBeDefined();
    expect(stored.passwordResetTokenHash).not.toBe(token);
  });
});
