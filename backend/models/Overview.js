const mongoose = require('mongoose');

const overviewSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'main' },
  eyebrow: { type: String, default: '' },
  headline: { type: String, default: '' },
  headlineAccent: { type: String, default: '' },
  description: { type: String, default: '' },
  partners: [{
    code: String,
    name: String,
    description: String,
    logo: String,
    order: Number,
  }],
  stats: [{ value: String, label: String }],
}, { timestamps: true, collection: 'overview' });

module.exports = mongoose.models.Overview || mongoose.model('Overview', overviewSchema);
