const mongoose = require('mongoose');

const ROLES = ['admin', 'mentor', 'member'];
const STATUSES = ['pending', 'active', 'deactivated'];
const LEVELS = ['beginner', 'intermediate', 'advanced'];

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 60 },
    lastName: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    profilePicture: { type: String, default: null, maxlength: 500 },
    role: { type: String, enum: ROLES, default: 'member', required: true },
    status: { type: String, enum: STATUSES, default: 'pending', required: true },
    learningLevel: { type: String, enum: LEVELS, default: 'beginner' },
    // Fine-grained mentor abilities, granted by an admin. Ignored for other roles.
    mentorPermissions: {
      canPublishChallenges: { type: Boolean, default: false },
    },
    mentorCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
    joinedAt: { type: Date, default: Date.now },
    lastLoginAt: { type: Date, default: null },

    // Incremented on logout, password change and deactivation; invalidates issued tokens.
    tokenVersion: { type: Number, default: 0, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: false,
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        // Defense in depth: these are `select: false`, but never serialize them regardless.
        delete ret.passwordHash;
        delete ret.tokenVersion;
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpires;
        return ret;
      },
    },
  }
);

// Frequently-used admin list filters and sort orders.
userSchema.index({ role: 1, status: 1 });
userSchema.index({ status: 1, createdAt: -1 });
userSchema.index({ lastName: 1, firstName: 1 });
userSchema.index({ learningLevel: 1 });
userSchema.index({ mentorCourses: 1, role: 1 });

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;
module.exports.STATUSES = STATUSES;
module.exports.LEVELS = LEVELS;
