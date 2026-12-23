const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const AuditLog = require('../src/models/AuditLog');
const db = require('./helpers/db');
const { createUser, loginAs, bearer, PASSWORD } = require('./helpers/factory');

beforeAll(db.connect);
afterAll(db.disconnect);
beforeEach(db.clear);

async function actors() {
  const admin = await createUser({ role: 'admin' });
  const mentor = await createUser({ role: 'mentor' });
  const member = await createUser({ role: 'member' });
  return {
    admin, mentor, member,
    adminToken: await loginAs(admin),
    mentorToken: await loginAs(mentor),
    memberToken: await loginAs(member),
  };
}

describe('listing members', () => {
  it('is allowed for admin and mentor but not member or anonymous', async () => {
    const a = await actors();
    expect((await request(app).get('/api/members')).status).toBe(401);
    expect((await request(app).get('/api/members').set(bearer(a.memberToken))).status).toBe(403);
    const mentorRes = await request(app).get('/api/members').set(bearer(a.mentorToken));
    expect(mentorRes.status).toBe(200);
    const adminRes = await request(app).get('/api/members').set(bearer(a.adminToken));
    expect(adminRes.body.data).toHaveLength(3);
    expect(adminRes.body.meta).toMatchObject({ page: 1, total: 3 });
    expect(JSON.stringify(adminRes.body)).not.toMatch(/passwordHash|tokenVersion/);
  });

  it('supports search, filters and pagination', async () => {
    const a = await actors();
    await createUser({ firstName: 'Zoe', lastName: 'Quartz', status: 'pending' });
    const search = await request(app).get('/api/members?search=quartz').set(bearer(a.adminToken));
    expect(search.body.data).toHaveLength(1);
    const pending = await request(app).get('/api/members?status=pending').set(bearer(a.adminToken));
    expect(pending.body.data).toHaveLength(1);
    const page = await request(app).get('/api/members?limit=2&page=2').set(bearer(a.adminToken));
    expect(page.body.data).toHaveLength(2);
    expect(page.body.meta.totalPages).toBe(2);
  });

  it('treats search input literally (no regex injection)', async () => {
    const a = await actors();
    const res = await request(app).get('/api/members?search=.*').set(bearer(a.adminToken));
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
  });
});

describe('creating and editing members', () => {
  it('lets only admins create members', async () => {
    const a = await actors();
    const body = { firstName: 'New', lastName: 'Person', email: 'new@example.com', password: PASSWORD, role: 'mentor' };
    expect((await request(app).post('/api/members').set(bearer(a.mentorToken)).send(body)).status).toBe(403);
    expect((await request(app).post('/api/members').set(bearer(a.memberToken)).send(body)).status).toBe(403);
    const res = await request(app).post('/api/members').set(bearer(a.adminToken)).send(body);
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('mentor');
    expect(res.body.data.user.status).toBe('active');
    expect(await AuditLog.countDocuments({ action: 'member.create' })).toBe(1);
  });

  it('prevents mentors from changing roles or statuses', async () => {
    const a = await actors();
    const res = await request(app).patch(`/api/members/${a.member.id}`).set(bearer(a.mentorToken)).send({ role: 'admin' });
    expect(res.status).toBe(403);
    expect((await User.findById(a.member.id)).role).toBe('member');
  });

  it('lets an admin change role and status, with an audit entry', async () => {
    const a = await actors();
    const res = await request(app)
      .patch(`/api/members/${a.member.id}`)
      .set(bearer(a.adminToken))
      .send({ role: 'mentor', mentorPermissions: { canPublishChallenges: true } });
    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe('mentor');
    expect(res.body.data.user.mentorPermissions.canPublishChallenges).toBe(true);
    const log = await AuditLog.findOne({ action: 'member.update', entityId: a.member._id });
    expect(log.actor.toString()).toBe(a.admin.id);
    expect(log.metadata.changes.role).toEqual({ from: 'member', to: 'mentor' });
  });

  it('revokes sessions when an account is deactivated', async () => {
    const a = await actors();
    await request(app).patch(`/api/members/${a.member.id}`).set(bearer(a.adminToken)).send({ status: 'deactivated' });
    // Deactivation bumps tokenVersion, so the old token is rejected outright.
    expect((await request(app).get('/api/auth/me').set(bearer(a.memberToken))).status).toBe(401);
    const login = await request(app).post('/api/auth/login').send({ email: a.member.email, password: PASSWORD });
    expect(login.body.error.code).toBe('ACCOUNT_DEACTIVATED');
  });

  it('prevents locking the platform out of administration', async () => {
    const a = await actors();
    const self = await request(app).patch(`/api/members/${a.admin.id}`).set(bearer(a.adminToken)).send({ status: 'deactivated' });
    expect(self.status).toBe(403);
    const demote = await request(app).patch(`/api/members/${a.admin.id}`).set(bearer(a.adminToken)).send({ role: 'member' });
    expect(demote.status).toBe(403);

    const second = await createUser({ role: 'admin' });
    const secondToken = await loginAs(second);
    // With two admins, one may demote the other, but not the last one.
    expect((await request(app).patch(`/api/members/${a.admin.id}`).set(bearer(secondToken)).send({ role: 'member' })).status).toBe(200);
    const last = await request(app).patch(`/api/members/${second.id}`).set(bearer(await loginAs(a.admin))).send({ status: 'deactivated' });
    expect(last.status).toBe(403); // the demoted user is no longer an admin
  });
});

describe('self-service profile', () => {
  it('lets a member edit their own name but nothing privileged', async () => {
    const a = await actors();
    const ok = await request(app).patch(`/api/members/${a.member.id}`).set(bearer(a.memberToken)).send({ firstName: 'Renamed' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.user.firstName).toBe('Renamed');

    for (const field of [{ role: 'admin' }, { status: 'active' }, { email: 'x@example.com' }, { mentorPermissions: { canPublishChallenges: true } }]) {
      const res = await request(app).patch(`/api/members/${a.member.id}`).set(bearer(a.memberToken)).send(field);
      expect(res.status).toBe(400);
    }
    expect((await User.findById(a.member.id)).role).toBe('member');
  });

  it("forbids reading or editing someone else's profile", async () => {
    const a = await actors();
    const other = await createUser();
    expect((await request(app).get(`/api/members/${other.id}`).set(bearer(a.memberToken))).status).toBe(403);
    expect((await request(app).patch(`/api/members/${other.id}`).set(bearer(a.memberToken)).send({ firstName: 'Hax' })).status).toBe(403);
    expect((await request(app).get(`/api/members/${a.member.id}`).set(bearer(a.memberToken))).status).toBe(200);
    expect((await request(app).get(`/api/members/${other.id}`).set(bearer(a.mentorToken))).status).toBe(200);
  });

  it('rejects malformed ids and non-https picture URLs', async () => {
    const a = await actors();
    expect((await request(app).get('/api/members/not-an-id').set(bearer(a.adminToken))).status).toBe(400);
    const res = await request(app)
      .patch(`/api/members/${a.member.id}`)
      .set(bearer(a.memberToken))
      .send({ profilePicture: 'javascript:alert(1)' });
    expect(res.status).toBe(400);
  });
});

describe('stats', () => {
  it('returns real counts for staff only', async () => {
    const a = await actors();
    await createUser({ status: 'pending' });
    expect((await request(app).get('/api/members/stats').set(bearer(a.memberToken))).status).toBe(403);
    const res = await request(app).get('/api/members/stats').set(bearer(a.mentorToken));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      total: 4,
      byStatus: { pending: 1, active: 3, deactivated: 0 },
      byRole: { admin: 1, mentor: 1, member: 2 },
    });
  });
});
