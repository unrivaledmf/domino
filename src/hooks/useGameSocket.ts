import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { GameState, Tile } from '../types';

let socket: Socket;

export function useGameSocket(roomId: string, username: string) {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    // Only connect if it hasn't connected
    if (!socket) {
      socket = io();
    }

    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('join_room', { roomId, username });
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('state_update', (state: GameState) => {
      setGameState(state);
    });

    socket.on('error_message', (msg: string) => {
      setErrorMsg(msg);
    });

    // If socket is already connected when this mounts
    if (socket.connected) {
      setIsConnected(true);
      socket.emit('join_room', { roomId, username });
    } else {
      socket.connect();
    }

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('state_update');
      socket.off('error_message');
    };
  }, [roomId, username]);

  const startGame = () => {
    socket.emit('start_game', roomId);
  };

  const playTile = (tile: Tile, playAt: 'left' | 'right' | 'first') => {
    socket.emit('play_tile', { roomId, tile, playAt });
  };

  const passTurn = () => {
    socket.emit('pass_turn', roomId);
  };

  return { gameState, isConnected, errorMsg, startGame, playTile, passTurn, socketId: socket?.id };
}
