import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Search,
  Play,
  Info,
  Plus,
  Check,
  Sparkles,
  LogOut,
  User,
  X,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useStreamify } from '../App';

export function Navbar() {
  const {
    user,
    activeProfile,
    kidsSecondsLeft,
    searchQuery,
    setSearchQuery,
    setAuthModalOpen,
    setProfileModalOpen,
    logout,
    watchlist,
  } = useStreamify();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Marvel Universe', to: '/marvel', highlight: true },
    { label: 'Plans', to: '/plans' },
    ...(user?.role === 'admin' ? [{ label: 'Admin Dashboard', to: '/admin' }] : []),
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#07070b]/85 backdrop-blur-xl border-b border-white/10 shadow-2xl'
          : 'bg-gradient-to-b from-black/85 via-black/45 to-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 md:h-20 flex items-center justify-between gap-4">
        {/* Brand + Links */}
        <div className="flex items-center gap-6 md:gap-10">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center neon-red-glow group-hover:scale-105 transition-transform">
              <Play className="w-4 h-4 fill-white text-white ml-0.5" />
            </div>
            <span className="text-xl md:text-2xl font-black tracking-tight text-white">
              STREAM<span className="text-red-600">IFY</span>
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-2">
            {navLinks.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-semibold transition-all flex items-center gap-1.5 ${
                    active
                      ? item.highlight
                        ? 'bg-red-600/20 text-red-400 border border-red-500/40'
                        : 'bg-white/15 text-white'
                      : 'text-zinc-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {item.highlight && <Sparkles className="w-3.5 h-3.5 text-amber-400" />}
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Search + Auth */}
        <div className="flex items-center gap-3">
          <div className="relative w-40 sm:w-64 md:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles, cast, genres..."
              className="w-full bg-white/10 hover:bg-white/15 focus:bg-zinc-900/90 border border-white/10 focus:border-red-500/60 rounded-full pl-9 pr-8 py-1.5 text-sm text-white placeholder-zinc-400 outline-none transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {user ? (
            <div className="flex items-center gap-2">
              {activeProfile?.isKids && kidsSecondsLeft !== null && (
                <span className="hidden lg:inline-flex px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
                  Kids: {Math.floor(kidsSecondsLeft / 60)}m left
                </span>
              )}
              <button
                onClick={() => setProfileModalOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-xs font-medium cursor-pointer transition-all"
              >
                <User className="w-3.5 h-3.5 text-red-500" />
                <span className="hidden sm:inline">{activeProfile?.name || user.name}</span>
                <span className="px-1.5 py-0.5 rounded-full bg-red-600/30 text-red-300 text-[10px]">
                  {watchlist.length}
                </span>
              </button>
              <button
                onClick={logout}
                title="Sign out"
                className="p-2 rounded-full bg-white/10 hover:bg-red-600/20 border border-white/10 hover:border-red-500/40 text-zinc-300 hover:text-white transition-all cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="px-4 py-1.5 rounded-full bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition-all neon-red-glow cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export function HeroBillboard({ movie }) {
  const { playMovie, setSelectedMovie, toggleWatchlist, watchlist } = useStreamify();
  const [muted, setMuted] = useState(true);

  if (!movie) return null;

  const movieId = movie._id || movie.id;
  const inWatchlist = watchlist.includes(movieId);

  return (
    <section className="relative w-full h-[82vh] min-h-[540px] max-h-[860px] overflow-hidden">
      {/* Background Video Preview + Fallback Image */}
      <div className="absolute inset-0">
        <img
          src={movie.backdropUrl}
          alt={movie.title}
          className="w-full h-full object-cover scale-105"
        />
        <iframe
          title={`${movie.title} Preview`}
          src={`https://www.youtube.com/embed/${movie.trailerId}?autoplay=1&mute=${
            muted ? 1 : 0
          }&controls=0&loop=1&playlist=${movie.trailerId}&rel=0&modestbranding=1`}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          className="hidden md:block absolute inset-0 w-full h-full scale-[1.25] pointer-events-none opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07070b] via-[#07070b]/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07070b] via-transparent to-black/40" />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto h-full px-4 sm:px-8 flex flex-col justify-end pb-16 md:pb-24">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-2xl space-y-4"
        >
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
            {movie.isMarvel && (
              <span className="px-2.5 py-1 rounded-md bg-red-600 text-white tracking-wider uppercase">
                Marvel Studios
              </span>
            )}
            <span className="px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
              ★ {movie.rating} IMDb
            </span>
            <span className="text-zinc-300">{movie.year}</span>
            <span className="text-zinc-500">•</span>
            <span className="text-zinc-300">{movie.duration}</span>
            <span className="px-2 py-0.5 rounded border border-white/20 text-zinc-300">
              {movie.maturity}
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-none text-white drop-shadow-2xl">
            {movie.title}
          </h1>

          <p className="text-sm sm:text-base text-zinc-300 line-clamp-3 leading-relaxed">
            {movie.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => playMovie(movie)}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm sm:text-base transition-all neon-red-glow cursor-pointer"
            >
              <Play className="w-5 h-5 fill-white" />
              Watch Now
            </button>

            <button
              onClick={() => setSelectedMovie(movie)}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white font-semibold text-sm sm:text-base border border-white/15 transition-all cursor-pointer"
            >
              <Info className="w-5 h-5" />
              More Info
            </button>

            <button
              onClick={() => toggleWatchlist(movie)}
              className={`flex items-center gap-2 px-4 py-3 rounded-xl backdrop-blur-md font-semibold text-sm border transition-all cursor-pointer ${
                inWatchlist
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
              }`}
            >
              {inWatchlist ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
              {inWatchlist ? 'In Watchlist' : 'Watchlist'}
            </button>

            <button
              onClick={() => setMuted((m) => !m)}
              title={muted ? 'Unmute preview' : 'Mute preview'}
              className="hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-all ml-auto cursor-pointer"
            >
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
