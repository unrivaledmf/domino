import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ThemeSettings } from '../types';

interface LoginProps {
  onLogin: (username: string, room: string) => void;
  initialRoom: string;
  theme: ThemeSettings;
  setTheme: React.Dispatch<React.SetStateAction<ThemeSettings>>;
}

export default function Login({ onLogin, initialRoom, theme, setTheme }: LoginProps) {
  const [name, setName] = useState('');
  const [room, setRoom] = useState(initialRoom || Math.random().toString(36).substring(2, 8).toUpperCase());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && room.trim()) {
      onLogin(name.trim(), room.trim().toUpperCase());
    }
  };

  return (
    <div className="flex flex-col items-center justify-center flex-1 p-4 relative z-10 w-full">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm bg-black/50 backdrop-blur-md p-8 rounded-2xl shadow-[0_0_40px_rgba(16,185,129,0.1)] border border-white/5"
      >
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20 mb-4">
             <span className="font-black text-white text-3xl">F</span>
          </div>
          <h1 className="text-xl font-bold font-sans tracking-wider uppercase text-blue-400 mb-1">Fadil Domino</h1>
          <p className="text-[10px] opacity-50 uppercase tracking-[0.2em] text-slate-300">Multiplayer</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="username" className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">
              Display Name
            </label>
            <input
              type="text"
              id="username"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-white placeholder-slate-600 font-mono text-sm"
              placeholder="PLAYER_1"
              autoFocus
              maxLength={15}
            />
          </div>

          <div>
            <label htmlFor="room" className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">
              Room ID (Invite Code)
            </label>
            <input
              type="text"
              id="room"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors text-white placeholder-slate-600 font-mono text-sm uppercase"
              placeholder="ROOM_123"
              maxLength={10}
            />
          </div>

          {/* Theme Settings */}
          <div className="pt-4 border-t border-white/10 space-y-4">
            <div>
               <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">
                  Table Background
               </label>
               <div className="flex gap-2">
                  {['ocean', 'emerald', 'classic', 'crimson', 'obsidian', 'carbon'].map(bg => (
                     <button
                        key={bg}
                        type="button"
                        onClick={() => setTheme(prev => ({ ...prev, background: bg as any }))}
                        className={`w-8 h-8 rounded-full border-2 ${theme.background === bg ? 'border-white scale-110' : 'border-transparent opacity-50 hover:opacity-100'} transition-all`}
                        style={{
                           background: bg === 'emerald' ? '#0f332a' : bg === 'classic' ? '#1f2937' : bg === 'ocean' ? '#1a2d3a' : bg === 'crimson' ? '#3a1a1a' : bg === 'obsidian' ? '#111' : '#222'
                        }}
                     />
                  ))}
               </div>
            </div>

            <div>
               <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">
                  Tile Back Color
               </label>
               <div className="flex gap-2 flex-wrap">
                  {['blue', 'zinc', 'red', 'wood', 'ivory', 'gold'].map(cb => (
                     <button
                        key={cb}
                        type="button"
                        onClick={() => setTheme(prev => ({ ...prev, cardBack: cb as any }))}
                        className={`w-8 h-8 rounded border-2 ${theme.cardBack === cb ? 'border-white scale-110' : 'border-transparent opacity-50 hover:opacity-100'} transition-all`}
                        style={{
                           background: cb === 'zinc' ? '#3f3f46' : cb === 'blue' ? '#1e3a8a' : cb === 'red' ? '#7f1d1d' : cb === 'wood' ? '#78350f' : cb === 'ivory' ? '#f5f5f4' : '#fbbf24'
                        }}
                     />
                  ))}
               </div>
            </div>
          </div>
          
          <button
            type="submit"
            disabled={!name.trim() || !room.trim()}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold uppercase tracking-widest text-xs py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-900/40"
          >
            Enter Lobby
          </button>
        </form>
      </motion.div>
    </div>
  );
}
