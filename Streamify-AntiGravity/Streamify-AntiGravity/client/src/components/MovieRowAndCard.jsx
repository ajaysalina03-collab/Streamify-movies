import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Play, Plus, Check, Star } from 'lucide-react';
import { useStreamify } from '../App';

const posterCache = new Map();

export function MovieCard({ movie }) {
  const { playMovie, setSelectedMovie, toggleWatchlist, watchlist } = useStreamify();
  const movieId = movie._id || movie.id;
  const inWatchlist = watchlist.includes(movieId);

  const [imgSrc, setImgSrc] = useState(() => posterCache.get(movieId) || movie.posterUrl);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  useEffect(() => {
    let active = true;
    if (posterCache.has(movieId)) {
      setImgSrc(posterCache.get(movieId));
      return;
    }
    fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(movie.title)}&entity=movie&limit=1`
    )
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        const art = data?.results?.[0]?.artworkUrl100;
        if (art) {
          const hd = art.replace('100x100bb', '600x900bb');
          posterCache.set(movieId, hd);
          setImgSrc(hd);
        }
      })
      .catch(() => {
        // Fallback to movie.posterUrl
      });
    return () => {
      active = false;
    };
  }, [movie.title, movieId]);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rotateX: -y * 10, rotateY: x * 10 });
  };

  return (
    <motion.div
      layoutId={`movie-card-${movieId}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rotateX: 0, rotateY: 0 })}
      animate={{ rotateX: tilt.rotateX, rotateY: tilt.rotateY }}
      whileHover={{ scale: 1.05, zIndex: 20 }}
      transition={{ type: 'spring', stiffness: 280, damping: 22 }}
      style={{ transformPerspective: 900 }}
      onClick={() => setSelectedMovie(movie)}
      className="group relative shrink-0 w-[180px] sm:w-[210px] aspect-[2/3] rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 hover:border-red-500/60 shadow-xl cursor-pointer"
    >
      <img
        src={imgSrc}
        alt={movie.title}
        loading="lazy"
        onError={() => setImgSrc(movie.posterUrl)}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
      />

      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent opacity-85 group-hover:opacity-95 transition-opacity" />

      {/* Top Badges */}
      <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1">
          {movie.isMarvel ? (
            <span className="px-2 py-0.5 rounded-md bg-red-600/90 text-[10px] font-extrabold uppercase tracking-wider text-white">
              MCU
            </span>
          ) : movie.type === 'series' ? (
            <span className="px-2 py-0.5 rounded-md bg-indigo-600/90 text-[10px] font-extrabold uppercase tracking-wider text-white">
              SERIES
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-[10px] font-semibold text-zinc-200 border border-white/10">
              {movie.year}
            </span>
          )}
          {movie.isPremium && (
            <span className="px-1.5 py-0.5 rounded-md bg-amber-500 text-[9px] font-black uppercase tracking-wider text-black">
              PREMIUM
            </span>
          )}
        </div>
        <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-[11px] font-bold text-amber-400 border border-white/10">
          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
          {movie.rating}
        </span>
      </div>

      {/* Bottom Info + Actions */}
      <div className="absolute bottom-0 inset-x-0 p-3.5 space-y-2">
        <h3 className="text-sm font-bold text-white leading-snug line-clamp-2">
          {movie.title}
        </h3>

        <div className="flex flex-wrap gap-1">
          {movie.genres.slice(0, 2).map((g) => (
            <span
              key={g}
              className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-zinc-300 truncate max-w-[90px]"
            >
              {g.split(' ')[0]}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2 pt-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              playMovie(movie);
            }}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            Play
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleWatchlist(movie);
            }}
            title={inWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              inWatchlist
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
            }`}
          >
            {inWatchlist ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export function MovieRow({ title, movies, accent = false }) {
  const rowRef = useRef(null);

  if (!movies || movies.length === 0) return null;

  const scrollByAmount = (dir) => {
    if (!rowRef.current) return;
    const amount = rowRef.current.clientWidth * 0.78;
    rowRef.current.scrollBy({ left: dir * amount, behavior: 'smooth' });
  };

  return (
    <section className="relative py-4">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 mb-3 flex items-center justify-between">
        <h2
          className={`text-lg sm:text-xl md:text-2xl font-extrabold tracking-tight ${
            accent ? 'marvel-gradient-text' : 'text-white'
          }`}
        >
          {title}
        </h2>
        <span className="text-xs font-medium text-zinc-500">{movies.length} titles</span>
      </div>

      <div className="relative group/row max-w-7xl mx-auto px-4 sm:px-8">
        <button
          onClick={() => scrollByAmount(-1)}
          aria-label="Scroll left"
          className="hidden md:flex items-center justify-center absolute left-2 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/75 hover:bg-red-600 text-white border border-white/15 opacity-0 group-hover/row:opacity-100 transition-all cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div
          ref={rowRef}
          className="flex gap-4 overflow-x-auto no-scrollbar py-2 scroll-smooth"
        >
          {movies.map((movie) => (
            <MovieCard key={movie._id || movie.id} movie={movie} />
          ))}
        </div>

        <button
          onClick={() => scrollByAmount(1)}
          aria-label="Scroll right"
          className="hidden md:flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/75 hover:bg-red-600 text-white border border-white/15 opacity-0 group-hover/row:opacity-100 transition-all cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
}
