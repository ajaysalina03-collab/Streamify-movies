import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, Plus, Lock, Baby, User, ShieldCheck } from 'lucide-react';
import { useStreamify } from '../App';

export function ProfileGateModal({ onClose }) {
  const { user, activeProfile, switchProfile, createProfile, updateParentalPin } = useStreamify();
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [isKids, setIsKids] = useState(false);
  const [dailyLimit, setDailyLimit] = useState(45);

  const [pinPromptFor, setPinPromptFor] = useState(null);
  const [pinInput, setPinInput] = useState('');
  const [newPin, setNewPin] = useState('');

  if (!user) return null;

  const handleSelectProfile = async (profile) => {
    if (profile.id === activeProfile?.id) {
      onClose();
      return;
    }
    if (activeProfile?.isKids && !profile.isKids) {
      setPinPromptFor(profile);
      setPinInput('');
      return;
    }
    await switchProfile(profile.id);
    onClose();
  };

  const handlePinSubmit = async (e) => {
    e.preventDefault();
    if (!pinPromptFor) return;
    const ok = await switchProfile(pinPromptFor.id, pinInput);
    if (ok) {
      setPinPromptFor(null);
      onClose();
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await createProfile({ name: newName.trim(), isKids, dailyLimitMinutes: dailyLimit });
    setNewName('');
    setCreating(false);
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[85] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl rounded-3xl bg-[#101018] border border-white/15 p-6 sm:p-8 shadow-2xl"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-red-600 text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {pinPromptFor ? (
          <form onSubmit={handlePinSubmit} className="max-w-sm mx-auto text-center space-y-4 py-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6 text-amber-400" />
            </div>
            <h3 className="text-xl font-black text-white">Parental PIN Required</h3>
            <p className="text-xs text-zinc-400">
              Enter your 4-digit PIN (default <span className="text-white font-mono">1234</span>) to exit Kids Mode.
            </p>
            <input
              type="password"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="••••"
              autoFocus
              className="w-full text-center tracking-[0.6em] text-2xl font-bold px-4 py-3 rounded-xl bg-white/5 border border-white/15 focus:border-red-500 text-white outline-none"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPinPromptFor(null)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-sm font-bold cursor-pointer"
              >
                Unlock
              </button>
            </div>
          </form>
        ) : creating ? (
          <form onSubmit={handleCreate} className="max-w-md mx-auto space-y-4">
            <h3 className="text-xl font-black text-white">Create New Profile</h3>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Profile Name (e.g., Leo, Family)"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-sm text-white outline-none"
            />
            <label className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Baby className="w-5 h-5 text-amber-400" />
                <div>
                  <p className="text-sm font-semibold text-white">Kids Profile</p>
                  <p className="text-xs text-zinc-400">Only G / PG titles & daily time limit</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isKids}
                onChange={(e) => setIsKids(e.target.checked)}
                className="w-4 h-4 accent-amber-500"
              />
            </label>
            {isKids && (
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Daily Viewing Limit (minutes)</label>
                <input
                  type="number"
                  min={10}
                  max={180}
                  value={dailyLimit}
                  onChange={(e) => setDailyLimit(Number(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-sm text-white outline-none"
                />
              </div>
            )}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 text-sm font-semibold cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-sm font-bold cursor-pointer"
              >
                Save Profile
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl sm:text-3xl font-black text-white">Who&apos;s Watching?</h2>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                Each profile keeps its own Watchlist, History, and Recommendations.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {(user.profiles || []).map((profile) => {
                const isActive = profile.id === activeProfile?.id;
                return (
                  <button
                    key={profile.id}
                    onClick={() => handleSelectProfile(profile)}
                    className={`group p-4 rounded-2xl border text-center transition-all cursor-pointer ${
                      isActive
                        ? 'bg-red-600/15 border-red-500'
                        : 'bg-white/5 hover:bg-white/10 border-white/10'
                    }`}
                  >
                    <div
                      style={{ backgroundColor: profile.avatarColor || '#e50914' }}
                      className="w-16 h-16 rounded-2xl mx-auto mb-3 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform"
                    >
                      {profile.isKids ? (
                        <Baby className="w-8 h-8 text-white" />
                      ) : (
                        <User className="w-8 h-8 text-white" />
                      )}
                    </div>
                    <p className="font-bold text-sm text-white">{profile.name}</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      {profile.isKids ? `Kids • ${profile.dailyLimitMinutes || 45}m/day` : 'Adult Profile'}
                    </p>
                  </button>
                );
              })}

              <button
                onClick={() => setCreating(true)}
                className="p-4 rounded-2xl border border-dashed border-white/20 hover:border-white/40 bg-white/5 hover:bg-white/10 flex flex-col items-center justify-center gap-2 text-zinc-300 transition-all cursor-pointer"
              >
                <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
                  <Plus className="w-6 h-6" />
                </div>
                <span className="text-xs font-semibold">Add Profile</span>
              </button>
            </div>

            {!activeProfile?.isKids && (
              <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Parental PIN:</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="New 4-digit PIN"
                    className="w-36 px-3 py-1.5 rounded-lg bg-white/5 border border-white/15 text-xs text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (/^\d{4}$/.test(newPin)) {
                        updateParentalPin(newPin);
                        setNewPin('');
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                  >
                    Update PIN
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
