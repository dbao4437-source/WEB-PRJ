const { randomBytes } = require('node:crypto');

const configuredSecret = process.env.JWT_SECRET;
module.exports = configuredSecret && configuredSecret !== 'secretkey'
  ? configuredSecret
  : randomBytes(32).toString('hex');
