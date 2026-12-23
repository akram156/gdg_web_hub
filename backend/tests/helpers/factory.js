const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');
const { hashPassword } = require('../../src/utils/password');

const PASSWORD = 'Passw0rdTest';
let counter = 0;

async function createUser(overrides = {}) {
  counter += 1;
  return User.create({
    firstName: 'Test',
    lastName: `User${counter}`,
    email: `user${counter}@example.com`,
    passwordHash: await hashPassword(PASSWORD),
    role: 'member',
    status: 'active',
    ...overrides,
  });
}

async function loginAs(user) {
  const res = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
  return res.body.data.token;
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { createUser, loginAs, bearer, PASSWORD };
