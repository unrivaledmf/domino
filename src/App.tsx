/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { GamePhase, ThemeSettings } from './types';
import Login from './components/Login';
import Game from './components/Game';

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('login');
  const [username, setUsername] = useState<string>('');
  const [roomId, setRoomId] = useState<string>('');
  
  const [theme, setTheme] = useState<ThemeSettings>(() => {
    const saved = localStorage.getItem('gaple_theme');
    if (saved) return JSON.parse(saved);
    return { background: 'ocean', cardBack: 'blue' };
  });

  useEffect(() => {
    localStorage.setItem('gaple_theme', JSON.stringify(theme));
  }, [theme]);

  useEffect(() => {
    // Check URL for invite link
    const params = new URLSearchParams(window.location.search);
    const roomFromUrl = params.get('room');
    if (roomFromUrl) {
      setRoomId(roomFromUrl);
    }
  }, []);

  const handleLogin = (name: string, room: string) => {
    setUsername(name);
    setRoomId(room);
    
    // Update URL without reload to reflect room
    const newUrl = new URL(window.location.href);
    newUrl.searchParams.set('room', room);
    window.history.pushState({}, '', newUrl.toString());
    
    setPhase('playing');
  };

  const handleQuit = () => {
    setPhase('login');
    // Remove room from URL
    const newUrl = new URL(window.location.href);
    newUrl.searchParams.delete('room');
    window.history.pushState({}, '', newUrl.toString());
  };

  // Background map
  const bgMap = {
    classic: 'bg-[#05080a] bg-[radial-gradient(circle_at_50%_40%,#1f2937_0%,transparent_70%)]',
    emerald: 'bg-[#05080a] bg-[radial-gradient(circle_at_50%_40%,#1a3a32_0%,transparent_70%)]',
    crimson: 'bg-[#0a0505] bg-[radial-gradient(circle_at_50%_40%,#3a1a1a_0%,transparent_70%)]',
    ocean: 'bg-[#05060a] bg-[radial-gradient(circle_at_50%_40%,#1a2d3a_0%,transparent_70%)]',
    obsidian: 'bg-[#000] bg-[radial-gradient(circle_at_50%_40%,#111_0%,transparent_70%)]',
    carbon: 'bg-[#1a1a1a] bg-none'
  };

  return (
    <div className={`min-h-screen ${bgMap[theme.background] || bgMap.emerald} text-slate-200 flex flex-col relative overflow-hidden font-sans select-none transition-colors duration-500`}>
      <div className="absolute inset-0 opacity-40 pointer-events-none z-0"></div>
      <div className="relative z-10 flex flex-col flex-1 h-full">
        {phase === 'login' && <Login onLogin={handleLogin} initialRoom={roomId} theme={theme} setTheme={setTheme} />}
        {phase === 'playing' && <Game username={username} roomId={roomId || 'lobby'} onQuit={handleQuit} theme={theme} />}
      </div>
    </div>
  );
}

