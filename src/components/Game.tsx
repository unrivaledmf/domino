import React, { useCallback, useRef, useState, useEffect } from 'react';
import { ThemeSettings, Tile } from '../types';
import { getPlayableTiles } from '../utils/domino';
import DominoTile from './Tile';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameSocket } from '../hooks/useGameSocket';
import { computeLayout } from '../utils/layout';

interface GameProps {
  username: string;
  roomId: string;
  onQuit: () => void;
  theme: ThemeSettings;
}

export default function Game({ username, roomId, onQuit, theme }: GameProps) {
  const { gameState, isConnected, errorMsg, startGame, playTile, passTurn, socketId } = useGameSocket(roomId, username);

  const handlePlayerTileClick = (tile: Tile) => {
    if (!gameState || gameState.gameOver || gameState.turn !== myPlayerId) return;
    
    if (gameState.leftEnd === null && gameState.rightEnd === null) {
      playTile(tile, 'first');
      return;
    }

    const canPlayLeft = tile[0] === gameState.leftEnd || tile[1] === gameState.leftEnd;
    const canPlayRight = tile[0] === gameState.rightEnd || tile[1] === gameState.rightEnd;

    if (canPlayLeft && canPlayRight && gameState.leftEnd !== gameState.rightEnd) {
      playTile(tile, 'right');
    } else if (canPlayRight) {
      playTile(tile, 'right');
    } else if (canPlayLeft) {
      playTile(tile, 'left');
    }
  };

  const copyInviteLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    alert('Invite link copied!');
  };

  // Layout processing
  const tableRef = useRef<HTMLDivElement>(null);
  const [tableSize, setTableSize] = useState({ width: 800, height: 400 });

  useEffect(() => {
    if (!tableRef.current) return;
    const obs = new ResizeObserver(entries => {
      if (entries[0]) {
        setTableSize({
           width: entries[0].contentRect.width,
           height: entries[0].contentRect.height
        });
      }
    });
    obs.observe(tableRef.current);
    return () => obs.disconnect();
  }, [isConnected, !!gameState]);

  if (errorMsg) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="bg-black/60 p-8 rounded-xl border border-red-500/30 text-center">
          <p className="text-red-400 mb-4">{errorMsg}</p>
          <button onClick={onQuit} className="px-4 py-2 bg-zinc-800 text-white rounded">Back to Menu</button>
        </div>
      </div>
    );
  }

  if (!gameState || !isConnected) {
    return (
      <div className="flex-1 flex items-center justify-center font-mono text-emerald-500 animate-pulse">
        Connecting to Server...
      </div>
    );
  }

  // Find my player index
  const myPlayerId = gameState.players.findIndex(p => p.socketId === socketId);
  const myPlayer = myPlayerId !== -1 ? gameState.players[myPlayerId] : null;

  // We map players relative to my position to put me at the bottom.
  // bottom = myPlayerId, left = (myPlayerId + 1) % 4, top = (myPlayerId + 2) % 4, right = (myPlayerId + 3) % 4
  const getRelativePlayer = (offset: number) => {
    if (!gameState.players.length) return null;
    if (myPlayerId === -1) return gameState.players[offset]; // Spectator view
    return gameState.players[(myPlayerId + offset) % 4];
  };

  const bottomPlayer = getRelativePlayer(0);
  const leftPlayer = getRelativePlayer(1);
  const topPlayer = getRelativePlayer(2);
  const rightPlayer = getRelativePlayer(3);

  const isMyTurn = gameState.turn === myPlayerId && !gameState.gameOver;

  const myPlayable = myPlayer && !gameState.gameOver ? getPlayableTiles(myPlayer.hand, gameState.leftEnd, gameState.rightEnd) : [];
  const iMustPass = isMyTurn && myPlayable.length === 0;

  const layoutData = computeLayout(gameState.board);
  
  // 1 unit = 48px width of Tile size "md". We'll use a fixed unit to calculate logical pixels, then CSS scale.
  const UNIT_PX = 48; 
  const logicalWidth = (layoutData.bounds.maxX - layoutData.bounds.minX) * UNIT_PX || UNIT_PX;
  const logicalHeight = (layoutData.bounds.maxY - layoutData.bounds.minY) * UNIT_PX || UNIT_PX;
  const cx = (layoutData.bounds.minX + layoutData.bounds.maxX) / 2;
  const cy = (layoutData.bounds.minY + layoutData.bounds.maxY) / 2;

  // We want the logical size to fit inside the tableSize
  // Keep some padding
  const scaleX = (tableSize.width * 0.8) / logicalWidth;
  const scaleY = (tableSize.height * 0.8) / logicalHeight;
  const scale = Math.min(scaleX, scaleY, 0.75); // cap max scale so tiles don't get huge


  return (
    <div className="flex-1 flex flex-col relative w-full h-full">
      {/* Header Navigate */}
      <nav className="h-16 px-4 md:px-8 flex flex-wrap items-center justify-between border-b border-white/5 bg-black/40 backdrop-blur-md z-20 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-700 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
            <span className="font-black text-white text-xl">F</span>
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-wider uppercase text-blue-400">Fadil Domino</span>
            <span className="text-[10px] opacity-50 uppercase tracking-[0.2em] hidden sm:block">Multiplayer Table</span>
          </div>
        </div>
        <div className="flex items-center gap-4 md:gap-6">
          <button onClick={copyInviteLink} className="text-[10px] uppercase font-bold bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded transition">
            Copy Invite
          </button>
          <div className="h-4 w-[1px] bg-white/10 hidden sm:block"></div>
          <div className="flex items-center gap-3 bg-white/5 border border-white/10 px-4 py-1.5 rounded-full">
            <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
            <span className="text-sm font-medium">{username}</span>
          </div>
        </div>
      </nav>

      {/* Main Table Area */}
      <main className="flex-1 relative flex items-center justify-center overflow-hidden py-4">
        
        {/* The Oval Table */}
        <div 
             ref={tableRef}
             className="w-[95vw] lg:w-[1024px] h-[65vh] md:h-[540px] border-[8px] md:border-[16px] border-[#151515] rounded-[150px] md:rounded-[300px] relative flex items-center justify-center shadow-[0_30px_100px_rgba(0,0,0,0.8)] overflow-hidden"
             style={{ background: theme.background === 'classic' ? '#1f2937' : theme.background === 'emerald' ? '#0a201a' : theme.background === 'ocean' ? '#1a2d3a' : theme.background === 'crimson' ? '#3a1a1a' : theme.background === 'obsidian' ? '#111' : '#222' }}
        >
          <div className="absolute inset-2 md:inset-6 border-[2px] border-white/5 shadow-inner"
               style={{ borderRadius: 'inherit', background: `radial-gradient(ellipse at center, ${theme.background === 'classic' ? '#374151' : theme.background === 'emerald' ? '#0f332a' : theme.background === 'ocean' ? '#253f52' : theme.background === 'crimson' ? '#4a2424' : theme.background === 'obsidian' ? '#1a1a1a' : '#2d2d2d'} 0%, transparent 100%)` }}
          ></div>
          
          {/* Tiles on the board */}
          <div className="relative flex items-center justify-center z-10 w-full h-full" style={{ transform: `scale(${scale})`, transition: 'transform 0.3s ease' }}>
              <AnimatePresence>
                {layoutData.tiles.map((t, i) => {
                  return (
                    <motion.div
                      key={`board-${i}-${t.tile[0]}-${t.tile[1]}`}
                      initial={{ opacity: 0, scale: 0.5, y: -40 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      className="absolute top-1/2 left-1/2"
                      style={{
                        marginLeft: '-24px', // half width of 'md' tile vertical
                        marginTop: '-48px',  // half height
                        x: (t.x - cx) * UNIT_PX,
                        y: (t.y - cy) * UNIT_PX,
                        rotate: t.angle
                      }}
                    >
                      <DominoTile 
                        value={t.tile} 
                        orientation="vertical" 
                        flipped={t.flipped}
                        size="md"
                        className="!shadow-2xl !border-black/50"
                        cardBack={theme.cardBack}
                      />
                    </motion.div>
                  )
                })}
                {!gameState.gameStarted && (
                   <div className="absolute flex flex-col items-center gap-4 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50">
                      <div className="text-blue-400 font-bold uppercase tracking-widest text-sm bg-black/40 backdrop-blur-sm p-6 rounded-2xl border border-blue-500/20 text-center shadow-2xl">
                        Waiting for host to start...<br/>
                        Players: {gameState.players.filter(p => !p.isBot).length} / {gameState.settings.maxPlayers}
                      </div>
                      {gameState.hostId === socketId && (
                        <button onClick={startGame} className="px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase tracking-widest shadow-lg shadow-blue-500/30 rounded-xl transition-all hover:scale-105 active:scale-95">
                          Start Match
                        </button>
                      )}
                   </div>
                )}
              </AnimatePresence>
          </div>

          {/* Opponent 1 (Top) */}
          {topPlayer && (
            <div className="absolute top-4 md:top-8 left-1/2 -translate-x-1/2 flex flex-col items-center z-20 transition-all bg-black/40 px-6 py-2 rounded-xl backdrop-blur-sm border border-white/5">
               <div className={`w-10 h-10 md:w-16 md:h-16 rounded-full border-2 ${gameState.turn === topPlayer.id ? 'border-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.6)] bg-blue-900' : (!topPlayer.connected ? 'border-red-500 bg-red-900' : 'border-white/20 bg-zinc-800')} mb-2 flex items-center justify-center overflow-hidden`}>
                 <span className="text-sm md:text-xl font-black text-white">{topPlayer.hand.length}</span>
               </div>
               <span className={`text-[10px] uppercase font-bold tracking-widest ${gameState.turn === topPlayer.id ? 'text-blue-400' : 'text-slate-300 opacity-80'}`}>{topPlayer.name}</span>
               {!topPlayer.connected && <span className="text-[8px] text-red-500 uppercase font-bold mt-1">DISCONNECTED</span>}
            </div>
          )}

          {/* Opponent 2 (Right) */}
          {rightPlayer && (
            <div className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 flex flex-col items-center z-20 transition-all bg-black/40 px-4 py-6 rounded-xl backdrop-blur-sm border border-white/5">
               <div className={`w-10 h-10 md:w-16 md:h-16 rounded-full border-2 ${gameState.turn === rightPlayer.id ? 'border-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.6)] bg-blue-900' : (!rightPlayer.connected ? 'border-red-500 bg-red-900' : 'border-white/20 bg-zinc-800')} mb-2 flex items-center justify-center overflow-hidden`}>
                  <span className="text-sm md:text-xl font-black text-white">{rightPlayer.hand.length}</span>
               </div>
               <span className={`text-[10px] uppercase font-bold tracking-widest ${gameState.turn === rightPlayer.id ? 'text-blue-400' : 'text-slate-300 opacity-80'}`}>{rightPlayer.name}</span>
            </div>
          )}

          {/* Opponent 3 (Left) */}
          {leftPlayer && (
            <div className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 flex flex-col items-center z-20 transition-all bg-black/40 px-4 py-6 rounded-xl backdrop-blur-sm border border-white/5">
               <div className={`w-10 h-10 md:w-16 md:h-16 rounded-full border-2 ${gameState.turn === leftPlayer.id ? 'border-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.6)] bg-blue-900' : (!leftPlayer.connected ? 'border-red-500 bg-red-900' : 'border-white/20 bg-zinc-800')} mb-2 flex items-center justify-center overflow-hidden`}>
                  <span className="text-sm md:text-xl font-black text-white">{leftPlayer.hand.length}</span>
               </div>
               <span className={`text-[10px] uppercase font-bold tracking-widest ${gameState.turn === leftPlayer.id ? 'text-blue-400' : 'text-slate-300 opacity-80'}`}>{leftPlayer.name}</span>
            </div>
          )}
        </div>

        {/* Player Hand / Dock */}
        <div className="absolute bottom-16 md:bottom-20 left-0 right-0 flex justify-center z-30 pointer-events-none px-4">
          <div className="flex justify-center gap-1 sm:gap-2 flex-wrap items-end pointer-events-auto max-w-full">
            {bottomPlayer?.hand.map((tile, i) => {
              const playable = !gameState.gameOver && (gameState.leftEnd === null || gameState.rightEnd === null || tile[0] === gameState.leftEnd || tile[1] === gameState.leftEnd || tile[0] === gameState.rightEnd || tile[1] === gameState.rightEnd);
              return (
                <DominoTile
                  key={`hand-${tile[0]}-${tile[1]}-${i}`}
                  value={tile}
                  isPlayable={isMyTurn && playable}
                  onClick={() => handlePlayerTileClick(tile)}
                  orientation="vertical"
                  size="md"
                  cardBack={theme.cardBack}
                />
              );
            })}
          </div>
        </div>

      </main>

      {/* Footer Settings / Controls */}
      <footer className="relative bg-black/60 backdrop-blur-xl border-t border-white/5 px-4 md:px-10 py-3 z-30 shrink-0">
        <div className="flex flex-wrap items-center justify-between min-h-[48px] gap-4">
          <div className="flex gap-4">
            {gameState.gameStarted && (
              <button 
                onClick={passTurn}
                disabled={!isMyTurn || !iMustPass}
                className="px-4 md:px-6 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                Pass
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 md:gap-4 text-xs font-bold uppercase tracking-widest">
             {!gameState.gameStarted ? (
               <span className="opacity-50">Lobby</span>
             ) : isMyTurn ? (
                <div className="animate-pulse flex items-center gap-2 text-blue-400">
                   <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                   <span>Your Turn</span>
                </div>
             ) : (
                <div className="flex items-center gap-2 opacity-50">
                   <div className="w-2 h-2 bg-slate-500 rounded-full"></div>
                   <span>Waiting...</span>
                </div>
             )}
          </div>
          <div className="flex gap-2">
            <button onClick={onQuit} className="px-4 py-2 bg-zinc-800 text-zinc-300 border border-zinc-700 rounded text-xs font-bold uppercase tracking-widest hover:bg-zinc-700 transition">
              Leave
            </button>
          </div>
        </div>
      </footer>

      {/* Game History Sidebar */}
      <div className="absolute top-[80px] right-4 z-50 hidden lg:block opacity-80 hover:opacity-100 transition-opacity pointer-events-none">
        <div className="bg-black/40 border border-white/5 p-4 rounded-xl backdrop-blur-md w-48 shadow-2xl">
          <h3 className="text-[10px] uppercase tracking-widest font-bold text-blue-500 mb-3 border-b border-white/10 pb-2">Match Events</h3>
          <div className="space-y-2 text-[10px] font-mono leading-tight">
             {gameState.history.length === 0 && <span className="opacity-40">No events yet...</span>}
             {gameState.history.map((h, i) => (
                <div key={i} className={`flex justify-between ${h.player === username ? 'text-blue-400 font-bold' : 'text-slate-400'}`}>
                  <span className="truncate pr-2">{h.player === username ? 'You' : h.player}</span>
                  <span className={h.action === 'Passed' ? 'opacity-50 line-through' : 'text-white'}>{h.action}</span>
                </div>
             ))}
          </div>
        </div>
      </div>

      {/* Game Over Modal */}
      <AnimatePresence>
        {gameState.gameOver && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            className="absolute inset-0 z-[100] bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm shadow-2xl"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-zinc-900 border border-blue-500/30 p-8 rounded-3xl shadow-2xl max-w-md w-full text-center relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent pointer-events-none"></div>
              <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tight">Match Finished</h2>
              <p className="text-sm text-blue-400 font-medium mb-8 font-mono leading-relaxed">{gameState.winnerMessage}</p>
              
              <div className="space-y-3 relative z-10">
                {gameState.hostId === socketId && (
                  <button 
                    onClick={startGame}
                    className="w-full px-6 py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold uppercase tracking-widest text-sm rounded-xl transition-colors shadow-lg shadow-blue-900/40"
                  >
                    Play Again
                  </button>
                )}
                <button 
                  onClick={onQuit}
                  className="w-full px-6 py-4 bg-black/50 border border-white/10 hover:bg-white/10 text-white font-bold uppercase tracking-widest text-sm rounded-xl transition-colors"
                >
                  Return to Lobby
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
