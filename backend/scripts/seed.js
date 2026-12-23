// Development seed: one admin, two mentors, several members.
// Refuses to run in production. Passwords are random unless SEED_PASSWORD is set, and are
// printed once so no credential is ever committed to the repository.
const crypto = require('crypto');
const env = require('../src/config/env');
const { connectDb, disconnectDb } = require('../src/config/db');
const User = require('../src/models/User');
const { hashPassword } = require('../src/utils/password');

const people = [
  ['Amina', 'Bensalem', 'admin@gdg.local', 'admin', 'advanced'],
  ['Yacine', 'Haddad', 'mentor1@gdg.local', 'mentor', 'advanced'],
  ['Lina', 'Merabet', 'mentor2@gdg.local', 'mentor', 'advanced'],
  ['Sofiane', 'Kaci', 'member1@gdg.local', 'member', 'beginner'],
  ['Nour', 'Ziane', 'member2@gdg.local', 'member', 'beginner'],
  ['Walid', 'Brahimi', 'member3@gdg.local', 'member', 'intermediate'],
  ['Meriem', 'Touati', 'member4@gdg.local', 'member', 'intermediate'],
  ['Rayan', 'Cherif', 'member5@gdg.local', 'member', 'advanced'],
];

(async () => {
  if (env.isProd) {
    console.error('Refusing to seed development data in production.');
    process.exit(1);
  }
  await connectDb();
  const password = process.env.SEED_PASSWORD || `Dev-${crypto.randomBytes(6).toString('hex')}9`;
  const passwordHash = await hashPassword(password);
  for (const [firstName, lastName, email, role, learningLevel] of people) {
    await User.updateOne(
      { email },
      { $setOnInsert: { firstName, lastName, email, role, learningLevel, status: 'active', passwordHash, mentorPermissions: { canPublishChallenges: role === 'mentor' } } },
      { upsert: true }
    );
  }
  console.log(`Seeded ${people.length} users (existing emails were left untouched).`);
  console.log(`Password for newly created accounts: ${password}`);
  console.log('Accounts:', people.map((p) => p[2]).join(', '));
  await disconnectDb();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
