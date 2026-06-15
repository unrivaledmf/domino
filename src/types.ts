export type Tile = [number, number];

export interface Player {
  id: number;     // 0, 1, 2, 3
  name: string;
  isBot: boolean;
  botDifficulty?: 'easy' | 'medium' | 'hard' | 'expert' | 'legend';
  hand: Tile[];
  connected: boolean;
  socketId?: string;
  avatar?: string;
  score?: number; // Total penalty score in the match history
}

export interface BoardTile {
  tile: Tile;
  flipped: boolean;
}

export type GamePhase = 'login' | 'lobby' | 'playing' | 'gameover';

export interface RoomSettings {
  maxPlayers: 2 | 3 | 4;
  drawMode: boolean; // if true, draw from stock when pass
  startRule: 'double-six' | 'highest-double' | 'random' | 'winner';
}

export interface GameState {
  roomId: string;
  settings: RoomSettings;
  players: Player[];
  board: BoardTile[];
  stock: Tile[]; // For Draw mode, or leftover tiles
  leftEnd: number | null;
  rightEnd: number | null;
  turn: number;
  consecutivePasses: number;
  gameOver: boolean;
  winnerMessage: string;
  gameStarted: boolean;
  history: { player: string; action: string }[];
  hostId?: string; // which player socket is the host
  lastWinnerId?: number; // for 'winner' start rule
}

// Emitted by client
export interface PlayMovePayload {
  tile: Tile;
  playAt: 'left' | 'right' | 'first';
}

export interface ThemeSettings {
  background: 'classic' | 'emerald' | 'crimson' | 'ocean' | 'obsidian' | 'carbon';
  cardBack: 'zinc' | 'blue' | 'red' | 'wood' | 'gold' | 'ivory';
}

