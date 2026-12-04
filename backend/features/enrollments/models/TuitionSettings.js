const mongoose = require('mongoose');

const tuitionSettingsSchema = new mongoose.Schema({
  _id: String,
  qrImage: { type: String, required: true, maxlength: 2800000 },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

module.exports = mongoose.model('TuitionSettings', tuitionSettingsSchema);
