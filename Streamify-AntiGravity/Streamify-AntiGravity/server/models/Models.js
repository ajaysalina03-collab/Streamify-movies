const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const movieSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    year: { type: Number, required: true },
    rating: { type: Number, required: true },
    duration: { type: String, required: true },
    director: { type: String, required: true },
    cast: [{ type: String }],
    description: { type: String, required: true },
    genres: [{ type: String, required: true }],
    trailerId: { type: String, required: true },
    isMarvel: { type: Boolean, default: false },
    mcuPhase: { type: String, default: null },
    isTrending: { type: Boolean, default: false },
    maturity: { type: String, default: 'PG-13' },
    maturityRating: { type: String, default: 'PG-13' },
    type: { type: String, enum: ['movie', 'series'], default: 'movie' },
    seasons: { type: Number, default: null },
    isPremium: { type: Boolean, default: false },
    reviews: [reviewSchema],
    backdropUrl: { type: String, required: true },
    posterUrl: { type: String, required: true },
  },
  { timestamps: true }
);

const profileSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    isKids: { type: Boolean, default: false },
    avatarColor: { type: String, default: '#e50914' },
    dailyLimitMinutes: { type: Number, default: 60 },
    watchlist: [{ type: String }],
    history: [{ type: String }],
    preferredGenres: [{ type: String }],
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['member', 'admin'], default: 'member' },
    parentalPin: { type: String, default: '1234' },
    activeProfileId: { type: String, default: 'profile-adult' },
    profiles: [profileSchema],
    subscription: {
      plan: { type: String, enum: ['free', 'trial', 'standard', 'premium'], default: 'free' },
      status: { type: String, default: 'active' },
      expiresAt: { type: Date, default: null },
    },
    watchlist: [{ type: String }],
    history: [{ type: String }],
  },
  { timestamps: true }
);

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    discountPercent: { type: Number, required: true, min: 1, max: 100 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const paymentSchema = new mongoose.Schema(
  {
    txnId: { type: String, required: true, unique: true },
    userId: { type: String, required: true },
    userEmail: { type: String, required: true },
    plan: { type: String, required: true },
    amount: { type: Number, required: true },
    couponCode: { type: String, default: null },
    method: { type: String, required: true },
    status: { type: String, default: 'verified' },
  },
  { timestamps: true }
);

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const Movie = mongoose.model('Movie', movieSchema);
const User = mongoose.model('User', userSchema);
const Coupon = mongoose.model('Coupon', couponSchema);
const Payment = mongoose.model('Payment', paymentSchema);
const Notification = mongoose.model('Notification', notificationSchema);

module.exports = { Movie, User, Coupon, Payment, Notification };
