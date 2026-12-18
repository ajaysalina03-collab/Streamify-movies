import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'motion/react';
import {
  Crown,
  Check,
  Tag,
  CreditCard,
  ShieldCheck,
  BarChart3,
  Film,
  Users,
  Ticket,
  Bell,
  Trash2,
  Plus,
  Loader2,
} from 'lucide-react';
import { useStreamify } from '../App';

const PLANS = [
  {
    id: 'trial',
    name: 'Free Trial',
    price: 0,
    period: '7 Days',
    badge: 'Starter',
    features: ['HD Streaming', '1 Profile', 'Standard Catalogue'],
  },
  {
    id: 'standard',
    name: 'Standard',
    price: 199,
    period: '/month',
    badge: 'Popular',
    features: ['Full HD 1080p', '2 Profiles + Kids Mode', 'Full Movie & Series Access'],
  },
  {
    id: 'premium',
    name: 'Premium 4K',
    price: 499,
    period: '/month',
    badge: 'Best Value',
    features: ['4K Ultra HD + HDR', 'Unlimited Profiles', 'Unlocks All PREMIUM Titles'],
  },
];

export function PlansPage() {
  const { user, token, setUser, setAuthModalOpen, addToast } = useStreamify();
  const [selectedPlan, setSelectedPlan] = useState(PLANS[2]);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [method, setMethod] = useState('UPI');
  const [paymentInput, setPaymentInput] = useState('');
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const finalPrice = appliedCoupon
    ? Math.round(selectedPlan.price * (1 - appliedCoupon.discountPercent / 100))
    : selectedPlan.price;

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await axios.post('/api/subscriptions/apply-coupon', { code: couponCode });
      setAppliedCoupon(res.data);
      addToast(`Coupon ${res.data.code} applied (${res.data.discountPercent}% off)!`);
    } catch (err) {
      setAppliedCoupon(null);
      addToast(err.response?.data?.message || 'Invalid coupon', 'error');
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setProcessing(true);
    try {
      const res = await axios.post(
        '/api/subscriptions/checkout',
        {
          plan: selectedPlan.id,
          couponCode: appliedCoupon?.code || null,
          method,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setUser(res.data.user);
      setReceipt(res.data.payment);
      addToast(`Subscribed to ${selectedPlan.name}!`);
    } catch (err) {
      addToast(err.response?.data?.message || 'Payment verification failed', 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="pt-28 pb-16 px-4 sm:px-8 max-w-6xl mx-auto space-y-10">
      <div className="text-center space-y-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-wider">
          <Crown className="w-3.5 h-3.5" /> Streamify Membership
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-white">Choose Your Plan</h1>
        <p className="text-sm text-zinc-400">
          Use coupon <span className="text-amber-300 font-mono font-bold">STREAM50</span> for 50% off or{' '}
          <span className="text-emerald-300 font-mono font-bold">FREE100</span> for 100% off.
        </p>
      </div>

      {/* Plan Cards */}
      <div className="grid md:grid-cols-3 gap-6">
        {PLANS.map((plan) => {
          const active = selectedPlan.id === plan.id;
          return (
            <motion.div
              key={plan.id}
              whileHover={{ y: -4 }}
              onClick={() => setSelectedPlan(plan)}
              className={`p-6 rounded-3xl border cursor-pointer transition-all ${
                active
                  ? 'bg-gradient-to-b from-red-600/20 to-[#11111a] border-red-500 neon-red-glow'
                  : 'bg-[#101018] border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-lg font-extrabold text-white">{plan.name}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[11px] font-bold text-amber-300">
                  {plan.badge}
                </span>
              </div>
              <div className="mb-6">
                <span className="text-3xl font-black text-white">₹{plan.price}</span>
                <span className="text-xs text-zinc-400 ml-1">{plan.period}</span>
              </div>
              <ul className="space-y-2.5 text-sm text-zinc-300">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </motion.div>
          );
        })}
      </div>

      {/* Checkout & Coupon */}
      <div className="max-w-xl mx-auto p-6 sm:p-8 rounded-3xl bg-[#101018] border border-white/15 space-y-5">
        {receipt ? (
          <div className="text-center space-y-3 py-4">
            <ShieldCheck className="w-12 h-12 text-emerald-400 mx-auto" />
            <h2 className="text-2xl font-black text-white">Payment Verified!</h2>
            <p className="text-sm text-zinc-300">
              Transaction ID: <span className="font-mono text-amber-300">{receipt.txnId}</span>
            </p>
            <p className="text-xs text-zinc-400">
              Plan: {receipt.plan.toUpperCase()} • Paid: ₹{receipt.amount} via {receipt.method}
            </p>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="space-y-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-red-500" />
              Checkout: {selectedPlan.name} (₹{finalPrice})
            </h2>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Coupon (STREAM50 or FREE100)"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/5 border border-white/15 text-sm text-white outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold cursor-pointer"
              >
                Apply
              </button>
            </div>

            <div className="flex gap-2">
              {['UPI', 'Card'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`flex-1 py-2 rounded-xl text-sm font-semibold border cursor-pointer ${
                    method === m
                      ? 'bg-red-600/20 border-red-500 text-white'
                      : 'bg-white/5 border-white/10 text-zinc-400'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <input
              type="text"
              required={finalPrice > 0}
              value={paymentInput}
              onChange={(e) => setPaymentInput(e.target.value)}
              placeholder={method === 'UPI' ? 'Enter UPI ID (e.g. alex@okaxis)' : 'Card Number (4242 •••• •••• 4242)'}
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-sm text-white outline-none"
            />

            <button
              type="submit"
              disabled={processing}
              className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm neon-red-glow flex items-center justify-center gap-2 cursor-pointer"
            >
              {processing && <Loader2 className="w-4 h-4 animate-spin" />}
              Verify & Activate {selectedPlan.name} (₹{finalPrice})
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const { user, token, movies, setMovies, addToast } = useStreamify();
  const [tab, setTab] = useState('analytics');
  const [data, setData] = useState(null);

  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState('movie');
  const [newTrailer, setNewTrailer] = useState('TcMBFSGVi1c');
  const [newPremium, setNewPremium] = useState(true);
  const [newMaturity, setNewMaturity] = useState('PG-13');

  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponPct, setCouponPct] = useState(30);

  const loadAnalytics = async () => {
    if (!token) return;
    try {
      const res = await axios.get('/api/admin/analytics', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setData(res.data);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') loadAnalytics();
  }, [user, token]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="pt-32 pb-20 text-center px-4">
        <ShieldCheck className="w-12 h-12 text-red-500 mx-auto mb-3" />
        <h1 className="text-2xl font-black text-white">Administrator Access Required</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Please sign in with the Demo Admin account to access this dashboard.
        </p>
      </div>
    );
  }

  const handleAddMovie = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(
        '/api/admin/movies',
        {
          title: newTitle,
          type: newType,
          trailerId: newTrailer,
          isPremium: newPremium,
          maturityRating: newMaturity,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMovies((prev) => [res.data.movie, ...prev]);
      setNewTitle('');
      addToast('Title added to catalogue!');
      loadAnalytics();
    } catch {
      addToast('Failed to add title', 'error');
    }
  };

  const handleDeleteMovie = async (id) => {
    await axios.delete(`/api/admin/movies/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setMovies((prev) => prev.filter((m) => (m._id || m.id) !== id));
    addToast('Title removed');
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    await axios.post(
      '/api/admin/notifications',
      { title: notifTitle, message: notifMsg },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    setNotifTitle('');
    setNotifMsg('');
    addToast('Notification broadcasted!');
    loadAnalytics();
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    await axios.post(
      '/api/admin/coupons',
      { code: couponCode, discountPercent: couponPct },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    setCouponCode('');
    addToast('Coupon created!');
    loadAnalytics();
  };

  const handleDeleteReview = async (movieId, reviewId) => {
    await axios.delete(`/api/admin/reviews/${movieId}/${reviewId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setMovies((prev) =>
      prev.map((m) =>
        (m._id || m.id) === movieId
          ? { ...m, reviews: (m.reviews || []).filter((r) => r._id !== reviewId) }
          : m
      )
    );
    addToast('Review deleted');
  };

  const tabs = [
    { id: 'analytics', label: 'Analytics & Alerts', icon: BarChart3 },
    { id: 'catalogue', label: 'Catalogue Manager', icon: Film },
    { id: 'users', label: 'Users & Payments', icon: Users },
    { id: 'coupons', label: 'Coupons & Reviews', icon: Ticket },
  ];

  return (
    <div className="pt-28 pb-16 px-4 sm:px-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white">Admin Control Center</h1>
          <p className="text-sm text-zinc-400">Manage catalogue, users, payments, coupons, and reviews.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
                  tab === t.id
                    ? 'bg-red-600 text-white'
                    : 'bg-white/10 hover:bg-white/20 text-zinc-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'analytics' && data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Users', value: data.stats.totalUsers },
              { label: 'Active Subscriptions', value: data.stats.activeSubscriptions },
              { label: 'Verified Revenue', value: `₹${data.stats.totalRevenue}` },
              { label: 'Catalogue Titles', value: data.stats.totalTitles },
            ].map((s) => (
              <div key={s.label} className="p-5 rounded-2xl bg-[#101018] border border-white/10">
                <p className="text-xs text-zinc-400">{s.label}</p>
                <p className="text-2xl font-black text-white mt-1">{s.value}</p>
              </div>
            ))}
          </div>

          <form onSubmit={handleBroadcast} className="p-6 rounded-2xl bg-[#101018] border border-white/10 space-y-3">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-400" /> Broadcast Platform Notification
            </h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
                placeholder="Notification Title"
                className="px-3 py-2 rounded-xl bg-white/5 border border-white/15 text-sm text-white outline-none"
              />
              <input
                type="text"
                required
                value={notifMsg}
                onChange={(e) => setNotifMsg(e.target.value)}
                placeholder="Message to all users..."
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-white/5 border border-white/15 text-sm text-white outline-none"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-red-600 text-xs font-bold cursor-pointer">
              Send Broadcast
            </button>
          </form>
        </div>
      )}

      {tab === 'catalogue' && (
        <div className="space-y-6">
          <form onSubmit={handleAddMovie} className="p-6 rounded-2xl bg-[#101018] border border-white/10 grid sm:grid-cols-6 gap-3 items-end">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Movie / Series Title"
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-white/5 border border-white/15 text-sm text-white outline-none"
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              className="px-3 py-2 rounded-xl bg-zinc-900 border border-white/15 text-sm text-white outline-none"
            >
              <option value="movie">Movie</option>
              <option value="series">TV Series</option>
            </select>
            <select
              value={newMaturity}
              onChange={(e) => setNewMaturity(e.target.value)}
              className="px-3 py-2 rounded-xl bg-zinc-900 border border-white/15 text-sm text-white outline-none"
            >
              <option value="G">G</option>
              <option value="PG">PG</option>
              <option value="PG-13">PG-13</option>
              <option value="R">R</option>
            </select>
            <input
              type="text"
              value={newTrailer}
              onChange={(e) => setNewTrailer(e.target.value)}
              placeholder="YouTube ID"
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/15 text-sm text-white outline-none"
            />
            <button type="submit" className="flex items-center justify-center gap-1 py-2 px-4 rounded-xl bg-red-600 text-sm font-bold cursor-pointer">
              <Plus className="w-4 h-4" /> Add
            </button>
          </form>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {movies.map((m) => (
              <div key={m._id || m.id} className="p-3 rounded-xl bg-[#101018] border border-white/10 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{m.title}</p>
                  <p className="text-xs text-zinc-400">
                    {(m.type || 'movie').toUpperCase()} • {m.maturityRating || m.maturity} • {m.isPremium ? 'PREMIUM' : 'FREE'}
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteMovie(m._id || m.id)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-red-600/30 text-zinc-400 hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && data && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl bg-[#101018] border border-white/10 space-y-3">
            <h3 className="font-bold text-white">Registered Users</h3>
            {data.users.map((u) => (
              <div key={u.id} className="p-3 rounded-xl bg-white/5 flex justify-between text-xs">
                <div>
                  <p className="font-bold text-white">{u.name} ({u.role})</p>
                  <p className="text-zinc-400">{u.email}</p>
                </div>
                <span className="px-2 py-1 rounded bg-amber-500/20 text-amber-300 h-fit uppercase">
                  {u.subscription?.plan || 'free'}
                </span>
              </div>
            ))}
          </div>
          <div className="p-5 rounded-2xl bg-[#101018] border border-white/10 space-y-3">
            <h3 className="font-bold text-white">Payment Verification Logs</h3>
            {data.payments.length === 0 ? (
              <p className="text-xs text-zinc-500">No payments recorded yet.</p>
            ) : (
              data.payments.map((p) => (
                <div key={p.txnId} className="p-3 rounded-xl bg-white/5 flex justify-between text-xs">
                  <div>
                    <p className="font-mono text-emerald-400">{p.txnId}</p>
                    <p className="text-zinc-400">{p.userEmail} • {p.method}</p>
                  </div>
                  <span className="font-bold text-white">₹{p.amount}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'coupons' && data && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl bg-[#101018] border border-white/10 space-y-4">
            <h3 className="font-bold text-white">Coupons</h3>
            <form onSubmit={handleCreateCoupon} className="flex gap-2">
              <input
                type="text"
                required
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Code (e.g. VIP25)"
                className="flex-1 px-3 py-2 rounded-xl bg-white/5 border border-white/15 text-sm text-white outline-none"
              />
              <input
                type="number"
                min={1}
                max={100}
                value={couponPct}
                onChange={(e) => setCouponPct(Number(e.target.value))}
                className="w-20 px-3 py-2 rounded-xl bg-white/5 border border-white/15 text-sm text-white outline-none"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-red-600 text-xs font-bold cursor-pointer">
                Add
              </button>
            </form>
            <div className="space-y-2">
              {data.coupons.map((c) => (
                <div key={c.code} className="p-2.5 rounded-xl bg-white/5 flex justify-between text-xs">
                  <span className="font-mono font-bold text-amber-300">{c.code}</span>
                  <span className="text-zinc-300">{c.discountPercent}% OFF</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#101018] border border-white/10 space-y-3">
            <h3 className="font-bold text-white">Review Moderation</h3>
            {movies.flatMap((m) =>
              (m.reviews || []).map((r) => (
                <div key={r._id} className="p-3 rounded-xl bg-white/5 flex justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-white">{m.title} — ★ {r.rating}</p>
                    <p className="text-zinc-400">{r.userName}: &ldquo;{r.comment}&rdquo;</p>
                  </div>
                  <button
                    onClick={() => handleDeleteReview(m._id || m.id, r._id)}
                    className="text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
