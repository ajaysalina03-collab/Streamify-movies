import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Routes, Route } from 'react-router-dom';
import axios from 'axios';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { Navbar } from './components/NavbarAndHero';
import { HomePage, MarvelHubPage } from './pages/HomeAndMarvel';
import { PlansPage, AdminDashboardPage } from './pages/AdminAndPlans';
import { MovieDetailModal, AuthModal, TheaterPlayerModal } from './components/ModalsAndPlayer';
import { ProfileGateModal } from './components/ProfileGate';

const StreamifyContext = createContext(null);

export const useStreamify = () => useContext(StreamifyContext);

export default function App() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('streamify_token') || '');
  const [watchlist, setWatchlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('streamify_watchlist') || '[]');
    } catch {
      return [];
    }
  });
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('streamify_history') || '[]');
    } catch {
      return [];
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [playingMovie, setPlayingMovie] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [kidsSecondsLeft, setKidsSecondsLeft] = useState(null);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 260);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch all movies on mount
  useEffect(() => {
    let active = true;
    async function loadMovies() {
      try {
        const res = await axios.get('/api/movies');
        if (active) {
          setMovies(res.data.movies || []);
        }
      } catch (err) {
        console.error('Failed to load movies:', err);
        addToast('Could not connect to Streamify API', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadMovies();
    return () => {
      active = false;
    };
  }, [addToast]);

  // Hydrate authenticated user
  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    axios
      .get('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        const u = res.data.user;
        setUser(u);
        if (Array.isArray(u.watchlist)) {
          setWatchlist(u.watchlist);
          localStorage.setItem('streamify_watchlist', JSON.stringify(u.watchlist));
        }
        if (Array.isArray(u.history)) {
          setHistory(u.history);
          localStorage.setItem('streamify_history', JSON.stringify(u.history));
        }
      })
      .catch(() => {
        localStorage.removeItem('streamify_token');
        setToken('');
        setUser(null);
      });
  }, [token]);

  const loginSuccess = useCallback(
    (newToken, newUser) => {
      localStorage.setItem('streamify_token', newToken);
      setToken(newToken);
      setUser(newUser);
      if (Array.isArray(newUser.watchlist)) {
        setWatchlist(newUser.watchlist);
        localStorage.setItem('streamify_watchlist', JSON.stringify(newUser.watchlist));
      }
      if (Array.isArray(newUser.history)) {
        setHistory(newUser.history);
        localStorage.setItem('streamify_history', JSON.stringify(newUser.history));
      }
      setAuthModalOpen(false);
      addToast(`Welcome back, ${newUser.name}!`);
    },
    [addToast]
  );

  const logout = useCallback(() => {
    localStorage.removeItem('streamify_token');
    setToken('');
    setUser(null);
    addToast('Signed out of Streamify');
  }, [addToast]);

  const toggleWatchlist = useCallback(
    async (movie) => {
      const movieId = movie._id || movie.id;
      const isAdded = watchlist.includes(movieId);
      const next = isAdded
        ? watchlist.filter((id) => id !== movieId)
        : [movieId, ...watchlist];
      setWatchlist(next);
      localStorage.setItem('streamify_watchlist', JSON.stringify(next));
      addToast(
        isAdded ? `Removed "${movie.title}" from Watchlist` : `Added "${movie.title}" to Watchlist`
      );

      if (token) {
        try {
          const res = await axios.post(
            '/api/watchlist',
            { movieId },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          if (Array.isArray(res.data.watchlist)) {
            setWatchlist(res.data.watchlist);
            localStorage.setItem('streamify_watchlist', JSON.stringify(res.data.watchlist));
          }
        } catch {
          // Local state already updated
        }
      }
    },
    [watchlist, token, addToast]
  );

  const activeProfile = user?.activeProfile || null;

  // Kids Mode Daily Viewing Limit Countdown
  useEffect(() => {
    if (activeProfile?.isKids) {
      const limitMins = activeProfile.dailyLimitMinutes || 45;
      setKidsSecondsLeft((prev) => (prev === null ? limitMins * 60 : prev));
    } else {
      setKidsSecondsLeft(null);
    }
  }, [activeProfile?.id, activeProfile?.isKids, activeProfile?.dailyLimitMinutes]);

  useEffect(() => {
    if (!activeProfile?.isKids || !playingMovie || kidsSecondsLeft === null) return;
    if (kidsSecondsLeft <= 0) {
      setPlayingMovie(null);
      addToast('Daily Kids Viewing Limit reached!', 'error');
      return;
    }
    const timer = setInterval(() => {
      setKidsSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeProfile?.isKids, playingMovie, kidsSecondsLeft, addToast]);

  // Fetch personalized recommendations
  useEffect(() => {
    if (!token) {
      setRecommendations([]);
      return;
    }
    axios
      .get('/api/recommendations', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setRecommendations(res.data.recommendations || []))
      .catch(() => {});
  }, [token, activeProfile?.id, watchlist.length, history.length]);

  const switchProfile = useCallback(
    async (profileId, pin) => {
      try {
        const res = await axios.post(
          '/api/profiles/switch',
          { profileId, pin },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const u = res.data.user;
        setUser(u);
        setWatchlist(u.watchlist || []);
        setHistory(u.history || []);
        addToast(`Switched to ${u.activeProfile?.name}`);
        return true;
      } catch (err) {
        addToast(err.response?.data?.message || 'Could not switch profile', 'error');
        return false;
      }
    },
    [token, addToast]
  );

  const createProfile = useCallback(
    async (payload) => {
      try {
        const res = await axios.post('/api/profiles', payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const u = res.data.user;
        setUser(u);
        setWatchlist(u.watchlist || []);
        setHistory(u.history || []);
        addToast(`Profile "${payload.name}" created!`);
      } catch (err) {
        addToast(err.response?.data?.message || 'Failed to create profile', 'error');
      }
    },
    [token, addToast]
  );

  const updateParentalPin = useCallback(
    async (pin) => {
      try {
        const res = await axios.post(
          '/api/profiles/pin',
          { pin },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setUser(res.data.user);
        addToast('Parental PIN updated!');
      } catch (err) {
        addToast(err.response?.data?.message || 'Failed to update PIN', 'error');
      }
    },
    [token, addToast]
  );

  const playMovie = useCallback(
    async (movie) => {
      if (!movie) return;
      if (activeProfile?.isKids && kidsSecondsLeft !== null && kidsSecondsLeft <= 0) {
        addToast('Daily Kids Viewing Limit reached!', 'error');
        return;
      }
      const hasPaidPlan =
        user?.subscription?.plan && user.subscription.plan !== 'free';
      if (movie.isPremium && !hasPaidPlan && user?.role !== 'admin') {
        addToast('Premium title! Upgrade on Plans to unlock 4K streaming.', 'error');
        setSelectedMovie(movie);
        return;
      }
      setSelectedMovie(null);
      setPlayingMovie(movie);
      const movieId = movie._id || movie.id;
      const nextHistory = [movieId, ...history.filter((id) => id !== movieId)].slice(0, 12);
      setHistory(nextHistory);
      localStorage.setItem('streamify_history', JSON.stringify(nextHistory));

      if (token) {
        try {
          await axios.post(
            '/api/history',
            { movieId },
            { headers: { Authorization: `Bearer ${token}` } }
          );
        } catch {
          // Ignore network errors for history sync
        }
      }
    },
    [history, token]
  );

  const value = {
    movies,
    setMovies,
    loading,
    user,
    setUser,
    activeProfile,
    token,
    watchlist,
    history,
    recommendations,
    kidsSecondsLeft,
    searchQuery,
    setSearchQuery,
    debouncedSearch,
    selectedMovie,
    setSelectedMovie,
    playingMovie,
    setPlayingMovie,
    authModalOpen,
    setAuthModalOpen,
    profileModalOpen,
    setProfileModalOpen,
    loginSuccess,
    logout,
    toggleWatchlist,
    playMovie,
    switchProfile,
    createProfile,
    updateParentalPin,
    addToast,
  };

  return (
    <StreamifyContext.Provider value={value}>
      <div className="min-h-screen bg-[#07070b] text-white flex flex-col">
        <Navbar />

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/marvel" element={<MarvelHubPage />} />
            <Route path="/plans" element={<PlansPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Routes>
        </main>

        <footer className="border-t border-white/10 bg-[#050508] py-10 px-6 md:px-12 mt-16">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-zinc-400">
            <div className="flex items-center gap-2">
              <span className="text-lg font-black tracking-tight text-white">
                STREAM<span className="text-red-600">IFY</span>
              </span>
              <span className="text-zinc-600">|</span>
              <span>Cinematic MERN Streaming Platform</span>
            </div>
            <p className="text-xs text-zinc-500">
              24 Curated Titles • Marvel Cinematic Universe Hub • Full-Screen Theater Playback
            </p>
          </div>
        </footer>

        <AnimatePresence>
          {selectedMovie && (
            <MovieDetailModal
              movie={selectedMovie}
              onClose={() => setSelectedMovie(null)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {playingMovie && (
            <TheaterPlayerModal
              movie={playingMovie}
              onClose={() => setPlayingMovie(null)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {authModalOpen && <AuthModal onClose={() => setAuthModalOpen(false)} />}
        </AnimatePresence>

        <AnimatePresence>
          {profileModalOpen && <ProfileGateModal onClose={() => setProfileModalOpen(false)} />}
        </AnimatePresence>

        {/* Toast Notifications */}
        <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 16, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl bg-zinc-900/95 backdrop-blur-md border border-white/10 shadow-2xl text-sm text-white"
              >
                {t.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <span>{t.message}</span>
                <button
                  onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                  className="ml-1 text-zinc-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </StreamifyContext.Provider>
  );
}
