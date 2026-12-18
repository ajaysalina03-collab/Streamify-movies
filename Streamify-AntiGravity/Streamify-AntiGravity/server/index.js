const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const moviesData = require('./data/moviesData');
const { Movie, User, Coupon, Payment, Notification } = require('./models/Models');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/streamify';
const JWT_SECRET = process.env.JWT_SECRET || 'streamify_super_secret_key_2026';

app.use(cors());
app.use(express.json());

// In-memory fallback store when MongoDB is not running
let useMemoryStore = true;
const memoryUsers = new Map();
const memoryMovies = [...moviesData];
const memoryCoupons = new Map([
  ['STREAM50', { _id: 'c-1', code: 'STREAM50', discountPercent: 50, active: true }],
  ['FREE100', { _id: 'c-2', code: 'FREE100', discountPercent: 100, active: true }],
]);
const memoryPayments = [];
const memoryNotifications = [
  {
    _id: 'notif-1',
    title: 'Welcome to Streamify 2.0',
    message: 'Explore 6 new TV Series including Loki, Arcane, and Stranger Things!',
    createdAt: new Date().toISOString(),
  },
];

const GENRES_LIST = [
  'Marvel Cinematic Universe (MCU)',
  'Trending Now',
  'Action & Adventure',
  'Sci-Fi & Fantasy',
  'Thriller & Mystery',
  'Horror & Supernatural',
  'Comedy',
  'Drama & Crime',
  'Animation & Family',
];

const PLAN_PRICES = {
  trial: 0,
  standard: 199,
  premium: 499,
};

function defaultProfiles(watchlist = [], history = []) {
  return [
    {
      id: 'profile-adult',
      name: 'Main Profile',
      isKids: false,
      avatarColor: '#e50914',
      dailyLimitMinutes: 0,
      watchlist: [...watchlist],
      history: [...history],
      preferredGenres: ['Action & Adventure', 'Sci-Fi & Fantasy'],
    },
    {
      id: 'profile-kids',
      name: 'Kids',
      isKids: true,
      avatarColor: '#f59e0b',
      dailyLimitMinutes: 45,
      watchlist: ['coco', 'spider-verse'],
      history: [],
      preferredGenres: ['Animation & Family'],
    },
  ];
}

async function seedDatabase() {
  try {
    const existingCount = await Movie.countDocuments();
    if (existingCount === 0) {
      await Movie.insertMany(moviesData);
      console.log(`Seeded ${moviesData.length} movies & series into MongoDB.`);
    }

    const demoEmail = 'demo@streamify.io';
    if (!(await User.findOne({ email: demoEmail }))) {
      const hashedPassword = await bcrypt.hash('streamify123', 10);
      await User.create({
        name: 'Alex Mercer',
        email: demoEmail,
        password: hashedPassword,
        role: 'member',
        parentalPin: '1234',
        activeProfileId: 'profile-adult',
        profiles: defaultProfiles(
          ['avengers-endgame', 'dune-part-two', 'inception'],
          ['spider-man-no-way-home']
        ),
        subscription: { plan: 'free', status: 'active' },
        watchlist: ['avengers-endgame', 'dune-part-two', 'inception'],
        history: ['spider-man-no-way-home'],
      });
    }

    const adminEmail = 'admin@streamify.io';
    if (!(await User.findOne({ email: adminEmail }))) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await User.create({
        name: 'Streamify Admin',
        email: adminEmail,
        password: hashedPassword,
        role: 'admin',
        parentalPin: '1234',
        activeProfileId: 'profile-adult',
        profiles: defaultProfiles(['loki-series', 'arcane-series'], []),
        subscription: { plan: 'premium', status: 'active' },
        watchlist: ['loki-series', 'arcane-series'],
        history: [],
      });
    }

    for (const c of memoryCoupons.values()) {
      await Coupon.updateOne({ code: c.code }, { $setOnInsert: c }, { upsert: true });
    }
  } catch (err) {
    console.error('MongoDB seeding error:', err.message);
  }
}

async function initMemoryStore() {
  const demoEmail = 'demo@streamify.io';
  if (!memoryUsers.has(demoEmail)) {
    const hashedPassword = await bcrypt.hash('streamify123', 10);
    memoryUsers.set(demoEmail, {
      _id: 'demo-user-1',
      name: 'Alex Mercer',
      email: demoEmail,
      password: hashedPassword,
      role: 'member',
      parentalPin: '1234',
      activeProfileId: 'profile-adult',
      profiles: defaultProfiles(
        ['avengers-endgame', 'dune-part-two', 'inception'],
        ['spider-man-no-way-home']
      ),
      subscription: { plan: 'free', status: 'active' },
      watchlist: ['avengers-endgame', 'dune-part-two', 'inception'],
      history: ['spider-man-no-way-home'],
    });
  }

  const adminEmail = 'admin@streamify.io';
  if (!memoryUsers.has(adminEmail)) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    memoryUsers.set(adminEmail, {
      _id: 'admin-user-1',
      name: 'Streamify Admin',
      email: adminEmail,
      password: hashedPassword,
      role: 'admin',
      parentalPin: '1234',
      activeProfileId: 'profile-adult',
      profiles: defaultProfiles(['loki-series', 'arcane-series'], []),
      subscription: { plan: 'premium', status: 'active' },
      watchlist: ['loki-series', 'arcane-series'],
      history: [],
    });
  }
}

async function connectDB() {
  try {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 2500 });
    useMemoryStore = false;
    console.log('Connected to MongoDB:', MONGO_URI);
    await seedDatabase();
  } catch (err) {
    useMemoryStore = true;
    console.warn('MongoDB not reachable. Running with automatic in-memory fallback.');
    await initMemoryStore();
  }
}

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), email: user.email, role: user.role || 'member' },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function sanitizeUser(user) {
  const profiles =
    user.profiles && user.profiles.length > 0
      ? user.profiles
      : defaultProfiles(user.watchlist || [], user.history || []);
  const activeProfileId = user.activeProfileId || profiles[0].id;
  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role || 'member',
    parentalPin: user.parentalPin || '1234',
    activeProfileId,
    activeProfile,
    profiles,
    subscription: user.subscription || { plan: 'free', status: 'active' },
    watchlist: activeProfile.watchlist || [],
    history: activeProfile.history || [],
  };
}

async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authorization token required' });
  }
  const token = authHeader.split(' ')[1];
  try {
    req.userPayload = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function adminMiddleware(req, res, next) {
  if (req.userPayload?.role !== 'admin') {
    return res.status(403).json({ message: 'Administrator access required' });
  }
  next();
}

async function getUserByEmail(email) {
  return useMemoryStore ? memoryUsers.get(email) : await User.findOne({ email });
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', mode: useMemoryStore ? 'in-memory' : 'mongodb' });
});

// Auth: Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }
    const normalizedEmail = email.toLowerCase().trim();
    const hashedPassword = await bcrypt.hash(password, 10);

    if (await getUserByEmail(normalizedEmail)) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const baseUser = {
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'member',
      parentalPin: '1234',
      activeProfileId: 'profile-adult',
      profiles: defaultProfiles([], []),
      subscription: { plan: 'free', status: 'active' },
      watchlist: [],
      history: [],
    };

    let created;
    if (useMemoryStore) {
      created = { _id: `user-${Date.now()}`, ...baseUser };
      memoryUsers.set(normalizedEmail, created);
    } else {
      created = await User.create(baseUser);
    }

    const token = signToken(created);
    return res.status(201).json({ token, user: sanitizeUser(created) });
  } catch (err) {
    return res.status(500).json({ message: 'Registration failed', error: err.message });
  }
});

// Auth: Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    const user = await getUserByEmail(email.toLowerCase().trim());
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid email or password' });

    const token = signToken(user);
    return res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ message: 'Login failed', error: err.message });
  }
});

// Auth: Me
app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const user = await getUserByEmail(req.userPayload.email);
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json({ user: sanitizeUser(user) });
  } catch {
    return res.status(500).json({ message: 'Failed to load profile' });
  }
});

// Profiles: Create, Switch, Update PIN
app.post('/api/profiles', authMiddleware, async (req, res) => {
  try {
    const { name, isKids, dailyLimitMinutes } = req.body;
    if (!name) return res.status(400).json({ message: 'Profile name is required' });
    const user = await getUserByEmail(req.userPayload.email);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const newProfile = {
      id: `profile-${Date.now()}`,
      name: name.trim(),
      isKids: Boolean(isKids),
      avatarColor: isKids ? '#f59e0b' : '#3b82f6',
      dailyLimitMinutes: isKids ? Number(dailyLimitMinutes) || 45 : 0,
      watchlist: [],
      history: [],
      preferredGenres: isKids ? ['Animation & Family'] : [],
    };
    user.profiles = [...(user.profiles || []), newProfile];
    user.activeProfileId = newProfile.id;
    if (!useMemoryStore) await user.save();

    return res.status(201).json({ user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to create profile', error: err.message });
  }
});

app.post('/api/profiles/switch', authMiddleware, async (req, res) => {
  try {
    const { profileId, pin } = req.body;
    const user = await getUserByEmail(req.userPayload.email);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const currentProfile = (user.profiles || []).find((p) => p.id === user.activeProfileId);
    const targetProfile = (user.profiles || []).find((p) => p.id === profileId);
    if (!targetProfile) return res.status(404).json({ message: 'Profile not found' });

    if (currentProfile?.isKids && !targetProfile.isKids) {
      if (pin !== (user.parentalPin || '1234')) {
        return res.status(403).json({ message: 'Incorrect Parental PIN' });
      }
    }

    user.activeProfileId = targetProfile.id;
    if (!useMemoryStore) await user.save();
    return res.json({ user: sanitizeUser(user) });
  } catch {
    return res.status(500).json({ message: 'Failed to switch profile' });
  }
});

app.post('/api/profiles/pin', authMiddleware, async (req, res) => {
  try {
    const { pin } = req.body;
    if (!pin || !/^\d{4}$/.test(pin)) {
      return res.status(400).json({ message: 'PIN must be 4 digits' });
    }
    const user = await getUserByEmail(req.userPayload.email);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.parentalPin = pin;
    if (!useMemoryStore) await user.save();
    return res.json({ message: 'Parental PIN updated', user: sanitizeUser(user) });
  } catch {
    return res.status(500).json({ message: 'Failed to update PIN' });
  }
});

// Movies: Genres
app.get('/api/movies/genres', (req, res) => {
  res.json({ genres: GENRES_LIST });
});

// Movies: List
app.get('/api/movies', async (req, res) => {
  try {
    const { genre, search, marvel, phase, type } = req.query;
    let list = useMemoryStore ? [...memoryMovies] : await Movie.find({}).lean();

    if (type && type !== 'all') {
      list = list.filter((m) => (m.type || 'movie') === type);
    }
    if (marvel === 'true') list = list.filter((m) => m.isMarvel);
    if (phase && phase !== 'All') list = list.filter((m) => m.mcuPhase === phase);
    if (genre && genre !== 'All') {
      if (genre === 'Marvel Cinematic Universe (MCU)') list = list.filter((m) => m.isMarvel);
      else if (genre === 'Trending Now') list = list.filter((m) => m.isTrending);
      else list = list.filter((m) => m.genres.includes(genre));
    }
    if (search) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.director.toLowerCase().includes(q) ||
          m.genres.some((g) => g.toLowerCase().includes(q)) ||
          m.cast.some((c) => c.toLowerCase().includes(q))
      );
    }

    res.json({ movies: list, total: list.length });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch movies', error: err.message });
  }
});

// Movies: Single
app.get('/api/movies/:id', async (req, res) => {
  try {
    const movie = useMemoryStore
      ? memoryMovies.find((m) => m._id === req.params.id)
      : await Movie.findById(req.params.id).lean();
    if (!movie) return res.status(404).json({ message: 'Movie not found' });
    res.json({ movie });
  } catch {
    res.status(500).json({ message: 'Failed to fetch movie' });
  }
});

// Reviews: Post 1-5 star rating & comment
app.post('/api/movies/:id/reviews', authMiddleware, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const numRating = Number(rating);
    if (!numRating || numRating < 1 || numRating > 5 || !comment?.trim()) {
      return res.status(400).json({ message: 'Rating (1-5) and comment are required' });
    }
    const user = await getUserByEmail(req.userPayload.email);
    const review = {
      _id: `rev-${Date.now()}`,
      userId: user ? user._id.toString() : req.userPayload.id,
      userName: user ? user.name : 'Streamify Member',
      rating: numRating,
      comment: comment.trim(),
      createdAt: new Date().toISOString(),
    };

    if (useMemoryStore) {
      const movie = memoryMovies.find((m) => m._id === req.params.id);
      if (!movie) return res.status(404).json({ message: 'Title not found' });
      movie.reviews = [review, ...(movie.reviews || [])];
      return res.status(201).json({ movie });
    }

    const movie = await Movie.findById(req.params.id);
    if (!movie) return res.status(404).json({ message: 'Title not found' });
    movie.reviews = [review, ...(movie.reviews || [])];
    await movie.save();
    return res.status(201).json({ movie });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to post review', error: err.message });
  }
});

// Recommendations Engine
app.get('/api/recommendations', authMiddleware, async (req, res) => {
  try {
    const user = await getUserByEmail(req.userPayload.email);
    const allMovies = useMemoryStore ? [...memoryMovies] : await Movie.find({}).lean();
    if (!user) return res.json({ recommendations: allMovies.slice(0, 8) });

    const profile =
      (user.profiles || []).find((p) => p.id === user.activeProfileId) ||
      user.profiles?.[0] || { watchlist: user.watchlist, history: user.history };

    const watchedSet = new Set(profile.history || []);
    const watchlistSet = new Set(profile.watchlist || []);
    const genreScores = {};

    allMovies.forEach((m) => {
      const id = m._id.toString();
      if (watchedSet.has(id) || watchlistSet.has(id)) {
        m.genres.forEach((g) => {
          genreScores[g] = (genreScores[g] || 0) + 2;
        });
      }
      if ((m.reviews || []).some((r) => r.userId === user._id.toString() && r.rating >= 4)) {
        m.genres.forEach((g) => {
          genreScores[g] = (genreScores[g] || 0) + 3;
        });
      }
    });

    const scored = allMovies
      .filter((m) => !watchedSet.has(m._id.toString()))
      .filter((m) => (!profile.isKids ? true : m.maturity === 'G' || m.maturity === 'PG'))
      .map((m) => ({
        movie: m,
        score: m.genres.reduce((acc, g) => acc + (genreScores[g] || 0), 0) + (m.isTrending ? 1 : 0),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map((x) => x.movie);

    res.json({ recommendations: scored });
  } catch {
    res.status(500).json({ message: 'Failed to compute recommendations' });
  }
});

// Watchlist & History (profile-aware)
app.post('/api/watchlist', authMiddleware, async (req, res) => {
  try {
    const { movieId } = req.body;
    if (!movieId) return res.status(400).json({ message: 'movieId is required' });
    const user = await getUserByEmail(req.userPayload.email);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const profile = (user.profiles || []).find((p) => p.id === user.activeProfileId);
    const list = profile ? profile.watchlist : user.watchlist;
    const exists = list.includes(movieId);
    const updated = exists ? list.filter((id) => id !== movieId) : [movieId, ...list];

    if (profile) profile.watchlist = updated;
    else user.watchlist = updated;

    if (!useMemoryStore) await user.save();
    return res.json({ watchlist: updated, added: !exists });
  } catch {
    return res.status(500).json({ message: 'Failed to update watchlist' });
  }
});

app.post('/api/history', authMiddleware, async (req, res) => {
  try {
    const { movieId } = req.body;
    if (!movieId) return res.status(400).json({ message: 'movieId is required' });
    const user = await getUserByEmail(req.userPayload.email);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const profile = (user.profiles || []).find((p) => p.id === user.activeProfileId);
    const list = profile ? profile.history : user.history;
    const updated = [movieId, ...list.filter((id) => id !== movieId)].slice(0, 12);

    if (profile) profile.history = updated;
    else user.history = updated;

    if (!useMemoryStore) await user.save();
    return res.json({ history: updated });
  } catch {
    return res.status(500).json({ message: 'Failed to update history' });
  }
});

// Subscriptions: Apply Coupon & Checkout
app.post('/api/subscriptions/apply-coupon', async (req, res) => {
  try {
    const code = (req.body.code || '').toUpperCase().trim();
    const coupon = useMemoryStore
      ? memoryCoupons.get(code)
      : await Coupon.findOne({ code, active: true }).lean();

    if (!coupon || !coupon.active) {
      return res.status(404).json({ message: 'Invalid or expired coupon code' });
    }
    return res.json({ code: coupon.code, discountPercent: coupon.discountPercent });
  } catch {
    return res.status(500).json({ message: 'Failed to validate coupon' });
  }
});

app.post('/api/subscriptions/checkout', authMiddleware, async (req, res) => {
  try {
    const { plan, couponCode, method } = req.body;
    if (!['trial', 'standard', 'premium'].includes(plan)) {
      return res.status(400).json({ message: 'Invalid subscription plan' });
    }
    const user = await getUserByEmail(req.userPayload.email);
    if (!user) return res.status(404).json({ message: 'User not found' });

    let amount = PLAN_PRICES[plan];
    let appliedCode = null;
    if (couponCode) {
      const code = couponCode.toUpperCase().trim();
      const coupon = useMemoryStore
        ? memoryCoupons.get(code)
        : await Coupon.findOne({ code, active: true }).lean();
      if (coupon && coupon.active) {
        amount = Math.round(amount * (1 - coupon.discountPercent / 100));
        appliedCode = coupon.code;
      }
    }

    const txnId = `TXN-${Date.now().toString(36).toUpperCase()}`;
    const paymentRecord = {
      txnId,
      userId: user._id.toString(),
      userEmail: user.email,
      plan,
      amount,
      couponCode: appliedCode,
      method: method || 'UPI',
      status: 'verified',
      createdAt: new Date().toISOString(),
    };

    user.subscription = {
      plan,
      status: 'active',
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    };

    if (useMemoryStore) {
      memoryPayments.unshift(paymentRecord);
    } else {
      await Payment.create(paymentRecord);
      await user.save();
    }

    return res.json({ payment: paymentRecord, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ message: 'Checkout failed', error: err.message });
  }
});

// Notifications (Public read)
app.get('/api/notifications', async (req, res) => {
  const list = useMemoryStore
    ? memoryNotifications
    : await Notification.find({}).sort({ createdAt: -1 }).limit(10).lean();
  res.json({ notifications: list });
});

// Admin Endpoints
app.get('/api/admin/analytics', authMiddleware, adminMiddleware, async (req, res) => {
  const users = useMemoryStore ? Array.from(memoryUsers.values()) : await User.find({}).lean();
  const movies = useMemoryStore ? memoryMovies : await Movie.find({}).lean();
  const payments = useMemoryStore ? memoryPayments : await Payment.find({}).sort({ createdAt: -1 }).lean();
  const coupons = useMemoryStore ? Array.from(memoryCoupons.values()) : await Coupon.find({}).lean();
  const notifications = useMemoryStore
    ? memoryNotifications
    : await Notification.find({}).sort({ createdAt: -1 }).lean();

  const totalRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const activeSubscriptions = users.filter((u) => u.subscription?.plan && u.subscription.plan !== 'free').length;
  const topRated = [...movies].sort((a, b) => b.rating - a.rating).slice(0, 5);

  res.json({
    stats: {
      totalUsers: users.length,
      activeSubscriptions,
      totalRevenue,
      totalTitles: movies.length,
    },
    topRated,
    users: users.map(sanitizeUser),
    payments,
    coupons,
    notifications,
  });
});

app.post('/api/admin/movies', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const body = req.body;
    const id = body.id || `${(body.title || 'title').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
    const trailerId = body.trailerId || 'TcMBFSGVi1c';
    const newMovie = {
      _id: id,
      id,
      title: body.title,
      year: Number(body.year) || 2025,
      rating: Number(body.rating) || 8.0,
      duration: body.duration || '2h 00m',
      director: body.director || 'Streamify Originals',
      cast: Array.isArray(body.cast) ? body.cast : ['Featured Cast'],
      description: body.description || 'Added via Streamify Admin Catalogue.',
      genres: Array.isArray(body.genres) && body.genres.length > 0 ? body.genres : ['Action & Adventure'],
      trailerId,
      isMarvel: Boolean(body.isMarvel),
      mcuPhase: body.isMarvel ? body.mcuPhase || 'Phase 4–5' : null,
      isTrending: Boolean(body.isTrending),
      maturity: body.maturityRating || 'PG-13',
      maturityRating: body.maturityRating || 'PG-13',
      type: body.type || 'movie',
      seasons: body.type === 'series' ? Number(body.seasons) || 1 : null,
      isPremium: Boolean(body.isPremium),
      reviews: [],
      backdropUrl: `https://img.youtube.com/vi/${trailerId}/maxresdefault.jpg`,
      posterUrl: `https://img.youtube.com/vi/${trailerId}/hqdefault.jpg`,
    };

    if (useMemoryStore) {
      memoryMovies.unshift(newMovie);
    } else {
      await Movie.create(newMovie);
    }
    res.status(201).json({ movie: newMovie });
  } catch (err) {
    res.status(500).json({ message: 'Failed to add title', error: err.message });
  }
});

app.delete('/api/admin/movies/:id', authMiddleware, adminMiddleware, async (req, res) => {
  if (useMemoryStore) {
    const idx = memoryMovies.findIndex((m) => m._id === req.params.id);
    if (idx !== -1) memoryMovies.splice(idx, 1);
  } else {
    await Movie.findByIdAndDelete(req.params.id);
  }
  res.json({ deleted: req.params.id });
});

app.post('/api/admin/coupons', authMiddleware, adminMiddleware, async (req, res) => {
  const code = (req.body.code || '').toUpperCase().trim();
  const discountPercent = Number(req.body.discountPercent) || 25;
  if (!code) return res.status(400).json({ message: 'Coupon code required' });

  const coupon = { _id: `c-${Date.now()}`, code, discountPercent, active: true };
  if (useMemoryStore) {
    memoryCoupons.set(code, coupon);
  } else {
    await Coupon.updateOne({ code }, { $set: { discountPercent, active: true } }, { upsert: true });
  }
  res.status(201).json({ coupon });
});

app.post('/api/admin/notifications', authMiddleware, adminMiddleware, async (req, res) => {
  const { title, message } = req.body;
  if (!title || !message) return res.status(400).json({ message: 'Title and message required' });
  const notif = { _id: `notif-${Date.now()}`, title, message, createdAt: new Date().toISOString() };
  if (useMemoryStore) memoryNotifications.unshift(notif);
  else await Notification.create(notif);
  res.status(201).json({ notification: notif });
});

app.delete('/api/admin/reviews/:movieId/:reviewId', authMiddleware, adminMiddleware, async (req, res) => {
  const { movieId, reviewId } = req.params;
  if (useMemoryStore) {
    const movie = memoryMovies.find((m) => m._id === movieId);
    if (movie) movie.reviews = (movie.reviews || []).filter((r) => r._id !== reviewId);
  } else {
    await Movie.findByIdAndUpdate(movieId, { $pull: { reviews: { _id: reviewId } } });
  }
  res.json({ deleted: reviewId });
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Streamify Server running on http://localhost:${PORT}`);
  });
});
