import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Sparkles, ArrowRight, Film } from 'lucide-react';
import { useStreamify } from '../App';
import { HeroBillboard } from '../components/NavbarAndHero';
import { MovieRow, MovieCard } from '../components/MovieRowAndCard';

const GENRES = [
  'All',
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

export function HomePage() {
  const { movies, loading, debouncedSearch, watchlist, history, activeProfile, recommendations } =
    useStreamify();
  const [activeGenre, setActiveGenre] = useState('All');
  const [mediaType, setMediaType] = useState('all');

  const visibleMovies = useMemo(() => {
    let list = movies;
    if (activeProfile?.isKids) {
      list = list.filter(
        (m) =>
          m.maturity === 'G' ||
          m.maturity === 'PG' ||
          m.genres?.includes('Animation & Family')
      );
    }
    if (mediaType !== 'all') {
      list = list.filter((m) => (m.type || 'movie') === mediaType);
    }
    return list;
  }, [movies, activeProfile?.isKids, mediaType]);

  const heroMovie = useMemo(() => {
    return (
      visibleMovies.find((m) => (m._id || m.id) === 'avengers-endgame') ||
      visibleMovies[0]
    );
  }, [visibleMovies]);

  const searchResults = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return null;
    return visibleMovies.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.director.toLowerCase().includes(q) ||
        m.genres.some((g) => g.toLowerCase().includes(q)) ||
        m.cast.some((c) => c.toLowerCase().includes(q))
    );
  }, [visibleMovies, debouncedSearch]);

  const continueWatchingMovies = useMemo(
    () => history.map((id) => visibleMovies.find((m) => (m._id || m.id) === id)).filter(Boolean),
    [history, visibleMovies]
  );

  const watchlistMovies = useMemo(
    () => watchlist.map((id) => visibleMovies.find((m) => (m._id || m.id) === id)).filter(Boolean),
    [watchlist, visibleMovies]
  );

  const getMoviesForGenre = (genre) => {
    if (genre === 'Marvel Cinematic Universe (MCU)') return visibleMovies.filter((m) => m.isMarvel);
    if (genre === 'Trending Now') return visibleMovies.filter((m) => m.isTrending);
    return visibleMovies.filter((m) => m.genres.includes(genre));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="pb-12">
      {!searchResults && <HeroBillboard movie={heroMovie} />}

      {/* Type Toggle + Genre Filter Pill Bar */}
      <div
        className={`max-w-7xl mx-auto px-4 sm:px-8 ${
          searchResults ? 'pt-28' : '-mt-6 relative z-20'
        } mb-6 space-y-2`}
      >
        <div className="flex items-center gap-2">
          {[
            { id: 'all', label: 'All' },
            { id: 'movie', label: 'Movies' },
            { id: 'series', label: 'TV Series' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setMediaType(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mediaType === t.id
                  ? 'bg-white text-black'
                  : 'bg-white/10 hover:bg-white/20 text-zinc-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-2">
          {GENRES.map((genre) => {
            const active = activeGenre === genre;
            return (
              <button
                key={genre}
                onClick={() => setActiveGenre(genre)}
                className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-red-600 text-white neon-red-glow'
                    : 'bg-white/10 hover:bg-white/20 text-zinc-300 border border-white/10'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search Results View */}
      {searchResults ? (
        <section className="max-w-7xl mx-auto px-4 sm:px-8 py-4">
          <h2 className="text-xl sm:text-2xl font-extrabold mb-6">
            Search Results for &ldquo;{debouncedSearch}&rdquo; ({searchResults.length})
          </h2>
          {searchResults.length === 0 ? (
            <div className="py-20 text-center text-zinc-400">
              <Film className="w-12 h-12 mx-auto mb-3 text-zinc-600" />
              <p>No movies matched your search. Try another title, actor, or genre.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
              {searchResults.map((m) => (
                <MovieCard key={m._id || m.id} movie={m} />
              ))}
            </div>
          )}
        </section>
      ) : activeGenre !== 'All' ? (
        <section className="max-w-7xl mx-auto px-4 sm:px-8 py-4">
          <h2 className="text-2xl font-extrabold mb-6">{activeGenre}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {getMoviesForGenre(activeGenre).map((m) => (
              <MovieCard key={m._id || m.id} movie={m} />
            ))}
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          {continueWatchingMovies.length > 0 && (
            <MovieRow title="Continue Watching" movies={continueWatchingMovies} />
          )}

          {recommendations.length > 0 && (
            <MovieRow title="Recommended For You" movies={recommendations} />
          )}

          {watchlistMovies.length > 0 && (
            <MovieRow title="My Watchlist" movies={watchlistMovies} />
          )}

          {/* Marvel Spotlight Banner Link */}
          <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-2">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Featured Universe
              </span>
              <Link
                to="/marvel"
                className="text-xs font-semibold text-red-400 hover:text-red-300 flex items-center gap-1"
              >
                Explore Marvel Hub <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <MovieRow
            title="Marvel Cinematic Universe (MCU)"
            movies={getMoviesForGenre('Marvel Cinematic Universe (MCU)')}
            accent
          />

          {GENRES.slice(2).map((genre) => (
            <MovieRow key={genre} title={genre} movies={getMoviesForGenre(genre)} />
          ))}
        </div>
      )}
    </div>
  );
}

export function MarvelHubPage() {
  const { movies, loading } = useStreamify();
  const [phase, setPhase] = useState('All');

  const marvelMovies = useMemo(() => {
    const allMarvel = movies.filter((m) => m.isMarvel);
    if (phase === 'All') return allMarvel;
    return allMarvel.filter((m) => m.mcuPhase === phase);
  }, [movies, phase]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="pt-24 pb-16 min-h-screen">
      {/* Metallic Red/Gold Header */}
      <div className="relative overflow-hidden border-y border-red-500/20 bg-gradient-to-r from-[#1a0508] via-[#140b18] to-[#1a1205] py-14 px-4 sm:px-8 mb-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600/20 border border-red-500/40 text-red-400 text-xs font-bold uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Official MCU Collection
            </span>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight marvel-gradient-text">
              MARVEL UNIVERSE
            </h1>
            <p className="text-sm sm:text-base text-zinc-300 max-w-2xl">
              Stream iconic blockbusters across the Infinity Saga and Multiverse Saga with
              instant full-screen theater playback.
            </p>
          </motion.div>

          {/* MCU Phase Filter Pills */}
          <div className="flex items-center gap-2">
            {['All', 'Phase 1–3', 'Phase 4–5'].map((p) => (
              <button
                key={p}
                onClick={() => setPhase(p)}
                className={`px-4 py-2 rounded-full text-sm font-bold transition-all cursor-pointer ${
                  phase === p
                    ? 'bg-gradient-to-r from-red-600 to-amber-500 text-white neon-gold-glow'
                    : 'bg-white/10 hover:bg-white/20 text-zinc-300 border border-white/15'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Marvel Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {marvelMovies.map((movie) => (
            <MovieCard key={movie._id || movie.id} movie={movie} />
          ))}
        </div>
      </div>
    </div>
  );
}
