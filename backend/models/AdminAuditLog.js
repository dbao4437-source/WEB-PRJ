const mongoose = require('mongoose');

const adminAuditLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  actorName: { type: String, default: 'Admin' },
  action: { type: String, required: true, index: true },
  targetType: { type: String, required: true },
  targetId: { type: String, required: true },
  targetLabel: { type: String, default: '' },
  details: { type: String, default: '' },
}, { timestamps: true, collection: 'admin_audit_logs' });

adminAuditLogSchema.index({ createdAt: -1 });
<<<<<<< HEAD
adminAuditLogSchema.index({ targetId: 1, createdAt: -1 });
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10

module.exports = mongoose.models.AdminAuditLog || mongoose.model('AdminAuditLog', adminAuditLogSchema);
