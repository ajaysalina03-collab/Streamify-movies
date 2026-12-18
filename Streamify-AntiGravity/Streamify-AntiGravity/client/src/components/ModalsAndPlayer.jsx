import React, { useState } from 'react';
import axios from 'axios';
import { motion } from 'motion/react';
import {
  X,
  Play,
  Plus,
  Check,
  Star,
  Clock,
  Calendar,
  Film,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { useStreamify } from '../App';

export function MovieDetailModal({ movie, onClose }) {
  const {
    playMovie,
    toggleWatchlist,
    watchlist,
    user,
    token,
    setMovies,
    setSelectedMovie,
    setAuthModalOpen,
    addToast,
  } = useStreamify();
  const movieId = movie._id || movie.id;
  const inWatchlist = watchlist.includes(movieId);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [posting, setPosting] = useState(false);

  const reviews = movie.reviews || [];
  const avgCommunity =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!comment.trim()) return;
    setPosting(true);
    try {
      const res = await axios.post(
        `/api/movies/${movieId}/reviews`,
        { rating, comment },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data.movie;
      setSelectedMovie(updated);
      setMovies((prev) => prev.map((m) => ((m._id || m.id) === movieId ? updated : m)));
      setComment('');
      addToast('Review posted!');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to post review', 'error');
    } finally {
      setPosting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
    >
      <motion.div
        layoutId={`movie-card-${movieId}`}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl rounded-3xl overflow-hidden bg-[#101018] border border-white/15 shadow-2xl my-auto"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-black/60 hover:bg-red-600 text-white border border-white/15 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Backdrop */}
        <div className="relative h-64 sm:h-80 w-full">
          <img
            src={movie.backdropUrl}
            alt={movie.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101018] via-[#101018]/40 to-transparent" />
          <div className="absolute bottom-4 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              {movie.isMarvel && (
                <span className="inline-block mb-2 px-2.5 py-0.5 rounded bg-red-600 text-[11px] font-extrabold uppercase tracking-wider">
                  Marvel Studios • {movie.mcuPhase}
                </span>
              )}
              <h2 className="text-2xl sm:text-4xl font-black text-white">{movie.title}</h2>
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-300">
            <span className="flex items-center gap-1.5 text-amber-400 font-bold">
              <Star className="w-4 h-4 fill-amber-400" />
              {movie.rating} IMDb
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-zinc-400" />
              {movie.year}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-zinc-400" />
              {movie.duration}
            </span>
            <span className="px-2 py-0.5 rounded border border-white/20 text-xs">
              {movie.maturity}
            </span>
          </div>

          <p className="text-zinc-300 leading-relaxed text-sm sm:text-base">
            {movie.description}
          </p>

          <div className="grid sm:grid-cols-2 gap-3 text-sm pt-1">
            <div>
              <span className="text-zinc-500">Director: </span>
              <span className="text-zinc-200 font-medium">{movie.director}</span>
            </div>
            <div>
              <span className="text-zinc-500">Cast: </span>
              <span className="text-zinc-200">{movie.cast.join(', ')}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {movie.genres.map((g) => (
              <span
                key={g}
                className="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-xs font-medium text-zinc-200"
              >
                {g}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-3">
            <button
              onClick={() => playMovie(movie)}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold transition-all neon-red-glow cursor-pointer"
            >
              <Play className="w-5 h-5 fill-white" />
              Watch Now
            </button>
            <button
              onClick={() => toggleWatchlist(movie)}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl border font-semibold transition-all cursor-pointer ${
                inWatchlist
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
              }`}
            >
              {inWatchlist ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
              {inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
            </button>
          </div>

          {/* Ratings & Reviews */}
          <div className="pt-5 border-t border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                Community Reviews ({reviews.length})
              </h3>
              {avgCommunity && (
                <span className="text-xs font-bold text-amber-400">
                  ★ {avgCommunity} / 5 Avg
                </span>
              )}
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-2.5">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= rating ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-xs text-zinc-400 ml-2">{rating} / 5 Stars</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Write a review..."
                  className="flex-1 px-3 py-2 rounded-xl bg-white/5 border border-white/15 text-sm text-white outline-none"
                />
                <button
                  type="submit"
                  disabled={posting}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white cursor-pointer"
                >
                  {posting ? 'Posting...' : 'Post'}
                </button>
              </div>
            </form>

            {reviews.length > 0 && (
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {reviews.map((r) => (
                  <div key={r._id} className="p-3 rounded-xl bg-white/5 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{r.userName}</span>
                      <span className="text-amber-400 font-bold">★ {r.rating}</span>
                    </div>
                    <p className="text-zinc-300">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function TheaterPlayerModal({ movie, onClose }) {
  const { movies, playMovie } = useStreamify();
  const primaryGenre = movie.genres?.[0];
  const upNext = movies
    .filter(
      (m) =>
        (m._id || m.id) !== (movie._id || movie.id) &&
        (primaryGenre ? m.genres.includes(primaryGenre) : true)
    )
    .slice(0, 8);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] bg-[#040407]/95 backdrop-blur-xl flex flex-col"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 sm:px-8 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <Film className="w-5 h-5 text-red-500" />
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white leading-tight">
              {movie.title}
            </h2>
            <p className="text-xs text-zinc-400">
              {movie.year} • {movie.duration} • {movie.genres.join(' / ')}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-red-600 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
          Close Theater
        </button>
      </div>

      {/* Main Content: Player + Up Next Sidebar */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 sm:p-6 overflow-y-auto">
        <div className="lg:col-span-9 flex flex-col">
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-white/10 shadow-2xl">
            <iframe
              key={movie.trailerId}
              title={movie.title}
              src={`https://www.youtube.com/embed/${movie.trailerId}?autoplay=1&rel=0&controls=1&modestbranding=1`}
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
          <div className="mt-4 p-4 rounded-2xl bg-white/5 border border-white/10">
            <p className="text-sm text-zinc-300 leading-relaxed">{movie.description}</p>
          </div>
        </div>

        {/* Up Next Sidebar */}
        <aside className="lg:col-span-3 flex flex-col gap-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
            Up Next in {primaryGenre || 'Streamify'}
          </h3>
          <div className="space-y-2.5 overflow-y-auto pr-1 max-h-[65vh]">
            {upNext.map((item) => (
              <button
                key={item._id || item.id}
                onClick={() => playMovie(item)}
                className="w-full flex items-center gap-3 p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 hover:border-red-500/40 text-left transition-all group cursor-pointer"
              >
                <div className="relative w-24 aspect-video rounded-lg overflow-hidden shrink-0 bg-zinc-900">
                  <img
                    src={item.backdropUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="w-4 h-4 fill-white text-white" />
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{item.title}</p>
                  <p className="text-[11px] text-zinc-400">
                    {item.year} • ★ {item.rating}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </motion.div>
  );
}

export function AuthModal({ onClose }) {
  const { loginSuccess, addToast } = useStreamify();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload = mode === 'login' ? { email, password } : { name, email, password };
      const res = await axios.post(endpoint, payload);
      loginSuccess(res.data.token, res.data.user);
    } catch (err) {
      addToast(err.response?.data?.message || 'Authentication failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (email = 'demo@streamify.io', password = 'streamify123') => {
    setSubmitting(true);
    try {
      const res = await axios.post('/api/auth/login', {
        email,
        password,
      });
      loginSuccess(res.data.token, res.data.user);
    } catch (err) {
      addToast(err.response?.data?.message || 'Demo login failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-3xl bg-[#11111a] border border-white/15 p-6 sm:p-8 shadow-2xl"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-red-600 text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h2 className="text-2xl font-black text-white mb-1">
          {mode === 'login' ? 'Sign In to Streamify' : 'Create Your Account'}
        </h2>
        <p className="text-sm text-zinc-400 mb-6">
          Sync your Watchlist and Continue Watching across sessions.
        </p>

        <div className="grid grid-cols-2 gap-2 mb-5">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleDemoLogin('demo@streamify.io', 'streamify123')}
            className="flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 font-semibold text-xs transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Demo Member
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleDemoLogin('admin@streamify.io', 'admin123')}
            className="flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-300 font-semibold text-xs transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Demo Admin
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 focus:border-red-500 text-sm text-white outline-none"
            />
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address"
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 focus:border-red-500 text-sm text-white outline-none"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 focus:border-red-500 text-sm text-white outline-none"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm transition-all neon-red-glow flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-zinc-400 mt-5">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            className="text-red-400 hover:text-red-300 font-semibold cursor-pointer"
          >
            {mode === 'login' ? 'Sign Up' : 'Sign In'}
          </button>
        </p>
      </motion.div>
    </motion.div>
  );
}
