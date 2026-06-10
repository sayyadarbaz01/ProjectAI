const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name:     { type: String, required: [true, 'Name is required'], trim: true },
    email:    { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true },
    password: { type: String, required: [true, 'Password is required'], minlength: 6, select: false },
    phone:    { type: String, trim: true },
    company:  { type: String, trim: true },
    role:     { type: String, enum: ['SuperAdmin', 'Admin', 'Manager', 'Accountant', 'CA', 'Consultant', 'Staff'], default: 'CA' },
    isSuperAdmin: { type: Boolean, default: false },
    avatar:   { type: String },
    status:   { type: String, enum: ['active', 'inactive'], default: 'active' },
    plan:     { type: String, enum: ['FounderMVP', 'Starter', 'Growth', 'Pro', 'Enterprise'], default: 'FounderMVP' },
    subscriptionStatus: { type: String, enum: ['trial', 'active', 'expired', 'cancelled'], default: 'trial' },
    subscriptionStart: { type: Date, default: Date.now },
    subscriptionEnd: { type: Date },
    usageLimitsOverride: { type: Object, default: null },
    firmOwnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// Hash password before saving
// Promise-based middleware avoids "next is not a function" on signup with Mongoose 8.
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// Auto-generate avatar initials from name
userSchema.pre('save', function () {
  if (!this.avatar && this.name) {
    this.avatar = this.name.trim().split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
  }
});

// Compare entered password with hashed password
userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
