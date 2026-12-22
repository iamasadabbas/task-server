/**
 * Create the first admin, or promote an existing account.
 * Sign-up only creates normal users, so this is how a new installation gets an admin.
 *
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=... npm run create-admin
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/database');
const User = require('../models/User');

const run = async () => {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = 'Admin' } = process.env;
  if (!ADMIN_EMAIL) throw new Error('Set ADMIN_EMAIL');

  await connectDB();
  const existing = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });

  if (existing) {
    existing.role = 'admin';
    await existing.save({ validateModifiedOnly: true });
    console.log(`Promoted ${existing.email} to admin`);
    return;
  }

  if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
    throw new Error('Set ADMIN_PASSWORD to at least 12 characters');
  }
  await User.create({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    role: 'admin',
  });
  console.log(`Created admin ${ADMIN_EMAIL}`);
};

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
