require('dotenv').config();
const mongoose = require('mongoose'); const User = require('../src/models/User');
(async () => {
  const email = (process.argv[2] || '').toLowerCase();
  if (!email) { console.error('Usage: npm run make-admin -- <email>'); process.exit(1); }
  await mongoose.connect(process.env.MONGODB_URI);
  const r = await User.updateOne({ email }, { $set: { role: 'admin' } });
  console.log(r.matchedCount ? `${email} is now an admin` : `No user with email ${email}`);
  await mongoose.disconnect(); process.exit(r.matchedCount ? 0 : 1);
})();