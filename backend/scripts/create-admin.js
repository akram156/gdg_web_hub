// Creates the first administrator. Safe to use in production: credentials come from the
// environment of this one command and are never stored in the repository.
//
//   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-strong-password-1' \
//   ADMIN_FIRST_NAME=Ada ADMIN_LAST_NAME=Lovelace npm run create-admin
const env = require('../src/config/env');
const { connectDb, disconnectDb } = require('../src/config/db');
const User = require('../src/models/User');
const { hashPassword } = require('../src/utils/password');
const v = require('../src/validators/common');

(async () => {
  const email = v.email.safeParse(process.env.ADMIN_EMAIL);
  const password = v.password.safeParse(process.env.ADMIN_PASSWORD);
  const firstName = v.name.safeParse(process.env.ADMIN_FIRST_NAME);
  const lastName = v.name.safeParse(process.env.ADMIN_LAST_NAME);
  const problems = [
    !email.success && `ADMIN_EMAIL: ${email.error.issues[0].message}`,
    !password.success && `ADMIN_PASSWORD: ${password.error.issues[0].message}`,
    !firstName.success && 'ADMIN_FIRST_NAME is required',
    !lastName.success && 'ADMIN_LAST_NAME is required',
  ].filter(Boolean);
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }

  await connectDb();
  if (await User.exists({ email: email.data })) {
    console.error('A user with that email already exists. Nothing was changed.');
    await disconnectDb();
    process.exit(1);
  }
  await User.create({
    firstName: firstName.data,
    lastName: lastName.data,
    email: email.data,
    passwordHash: await hashPassword(password.data),
    role: 'admin',
    status: 'active',
    learningLevel: 'advanced',
  });
  console.log(`Administrator ${email.data} created (${env.NODE_ENV}).`);
  await disconnectDb();
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
