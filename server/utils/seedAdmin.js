const User = require('../models/User');

const seedAdmin = async () => {
  const adminExists = await User.exists({ role: 'admin' });

  if (adminExists) {
    console.log('Admin user already exists.');
    return;
  }

  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error(
      'Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD in server/.env before starting the server.'
    );
  }

  await User.create({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    role: 'admin',
  });

  console.log('First admin user created.');
};

module.exports = seedAdmin;
