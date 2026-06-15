import { Server, Socket } from "socket.io";
import { GameState, Player, ThemeSettings } from "../types";
import { determineFirstPlayer, distributeTiles, generateDeck, getBotMove, getPlayableTiles, shuffleDeck } from "../utils/domino";

const rooms: Record<string, GameState> = {};

export function handleSocketConnection(io: Server) {
  io.on("connection", (socket: Socket) => {
    console.log("Client connected:", socket.id);

    socket.on("join_room", ({ roomId, username }: { roomId: string; username: string }) => {
      socket.join(roomId);

      if (!rooms[roomId]) {
        rooms[roomId] = {
          roomId,
          settings: { maxPlayers: 4, drawMode: false, startRule: 'double-six' },
          players: [],
          board: [],
          stock: [],
          leftEnd: null,
          rightEnd: null,
          turn: 0,
          consecutivePasses: 0,
          gameOver: false,
          winnerMessage: "",
          gameStarted: false,
          history: [],
          hostId: socket.id,
        };
      }

      const room = rooms[roomId];

      // Reconnection logic
      let player = room.players.find(p => p.name === username && !p.isBot);
      
      if (player) {
         player.connected = true;
         player.socketId = socket.id;
      } else {
         // Join as new player if game not started
         if (!room.gameStarted && room.players.filter(p => !p.isBot).length < 2) {
             const newPlayer: Player = {
                 id: room.players.length,
                 name: username,
                 isBot: false,
                 hand: [],
                 connected: true,
                 socketId: socket.id
             };
             room.players.push(newPlayer);
         } else {
             // Just observe or error, but we'll assign them a spectator role (not fully implemented)
             socket.emit("error_message", "Room is full or game already started.");
             return;
         }
      }

      io.to(roomId).emit("state_update", room);
    });

    socket.on("start_game", (roomId: string) => {
      const room = rooms[roomId];
      if (!room || room.gameStarted || room.hostId !== socket.id) return;

      // Fill with bots if needed up to maxPlayers
      const maxP = room.settings.maxPlayers;
      while (room.players.length < maxP) {
        room.players.push({
          id: room.players.length,
          name: `Bot ${room.players.length}`,
          isBot: true,
          botDifficulty: 'legend',
          hand: [],
          connected: true,
        });
      }

      let deck = shuffleDeck(generateDeck());
      
      const hands: [number, number][][] = Array.from({ length: maxP }, () => []);
      // Distribute 7 to everyone
      for (let i = 0; i < maxP; i++) {
        hands[i] = deck.splice(0, 7);
        room.players[i].hand = hands[i];
      }
      
      room.stock = room.settings.drawMode ? deck : []; // If not draw mode, stock is discarded
      room.board = [];
      room.leftEnd = null;
      room.rightEnd = null;
      room.consecutivePasses = 0;
      room.gameOver = false;
      room.winnerMessage = "";
      room.history = [];
      
      room.turn = determineFirstPlayer(hands, room.settings.startRule, room.lastWinnerId);
      room.gameStarted = true;

      io.to(roomId).emit("state_update", room);
      
      processBotTurn(roomId, io);
    });

    const isPlayLogicValid = (roomId: string, socketId: string) => {
      const room = rooms[roomId];
      if (!room || !room.gameStarted || room.gameOver) return null;
      const player = room.players.find(p => p.socketId === socketId);
      if (!player || player.id !== room.turn) return null;
      return { room, player };
    };

    socket.on("play_tile", ({ roomId, tile, playAt }) => {
      const valid = isPlayLogicValid(roomId, socket.id);
      if (!valid) return;
      const { room, player } = valid;

      // Validate move structurally
      const handHasTile = player.hand.some(t => t[0] === tile[0] && t[1] === tile[1]);
      if (!handHasTile) return;

      playTileInternal(room, player.id, tile, playAt);
      io.to(roomId).emit("state_update", room);
      processBotTurn(roomId, io);
    });

    socket.on("pass_turn", (roomId: string) => {
      const valid = isPlayLogicValid(roomId, socket.id);
      if (!valid) return;
      const { room, player } = valid;

      const playable = getPlayableTiles(player.hand, room.leftEnd, room.rightEnd);
      if (playable.length > 0) return; // Cannot pass if playable tiles exist

      if (room.settings.drawMode && room.stock.length > 0) {
        // Draw instead of passing
        const drawn = room.stock.pop()!;
        player.hand.push(drawn);
        logAction(room, player.name, `Drew a tile`);
        io.to(roomId).emit("state_update", room);
        return; // still their turn
      }

      passTurnInternal(room, player.id);
      io.to(roomId).emit("state_update", room);
      processBotTurn(roomId, io);
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
      for (const roomId in rooms) {
        const room = rooms[roomId];
        const player = room.players.find(p => p.socketId === socket.id);
        if (player) {
          player.connected = false;
          
          if (room.hostId === socket.id && !room.gameStarted) {
             const nextHost = room.players.find(p => p.connected && !p.isBot);
             room.hostId = nextHost ? nextHost.socketId : undefined;
          }
          
          io.to(roomId).emit("state_update", room);
        }
      }
    });

  });
}

function processBotTurn(roomId: string, io: Server) {
  const room = rooms[roomId];
  if (!room || !room.gameStarted || room.gameOver) return;

  const currentPlayer = room.players[room.turn];
  if (!currentPlayer.isBot) return;

  setTimeout(() => {
    // Check if state changed during timeout
    if (room.turn !== currentPlayer.id || room.gameOver) return;

    const move = getBotMove(currentPlayer.hand, room.leftEnd, room.rightEnd, currentPlayer.botDifficulty || 'hard', currentPlayer.id, room.board);
    if (move) {
      playTileInternal(room, currentPlayer.id, move.tile, room.leftEnd === null ? 'first' : move.playAt);
    } else {
      if (room.settings.drawMode && room.stock.length > 0) {
        currentPlayer.hand.push(room.stock.pop()!);
        logAction(room, currentPlayer.name, `Drew a tile`);
        io.to(roomId).emit("state_update", room);
        processBotTurn(roomId, io); // Go again immediately since they drew
        return;
      } else {
        passTurnInternal(room, currentPlayer.id);
      }
    }
    
    io.to(roomId).emit("state_update", room);
    
    // Chain Next Bot
    if (!room.gameOver && room.players[room.turn].isBot) {
      processBotTurn(roomId, io);
    }
  }, 1200);
}

function playTileInternal(room: GameState, playerId: number, tile: [number, number], playAt: 'left' | 'right' | 'first') {
  const player = room.players[playerId];
  
  // Remove from hand
  player.hand = player.hand.filter(t => !(t[0] === tile[0] && t[1] === tile[1]));

  logAction(room, player.name, `Played ${tile[0]}|${tile[1]}`);

  if (playAt === 'first') {
    room.board.push({ tile, flipped: false });
    room.leftEnd = tile[0];
    room.rightEnd = tile[1];
  } else if (playAt === 'left') {
    const flipped = tile[0] === room.leftEnd;
    room.board.unshift({ tile, flipped });
    room.leftEnd = flipped ? tile[1] : tile[0];
  } else if (playAt === 'right') {
    const flipped = tile[1] === room.rightEnd;
    room.board.push({ tile, flipped });
    room.rightEnd = flipped ? tile[0] : tile[1];
  }

  room.consecutivePasses = 0;

  if (player.hand.length === 0) {
    handleGameOver(room, 'empty', playerId);
  } else {
    room.turn = (playerId + 1) % room.settings.maxPlayers;
  }
}

function passTurnInternal(room: GameState, playerId: number) {
  const player = room.players[playerId];
  logAction(room, player.name, 'Passed');
  
  room.consecutivePasses += 1;
  if (room.consecutivePasses >= room.settings.maxPlayers) {
    handleGameOver(room, 'blocked');
  } else {
    room.turn = (room.turn + 1) % room.settings.maxPlayers;
  }
}

function logAction(room: GameState, playerName: string, actionStr: string) {
  room.history.unshift({ player: playerName, action: actionStr });
  if (room.history.length > 6) room.history.pop();
}

function handleGameOver(room: GameState, reason: 'empty' | 'blocked', winnerId?: number) {
  room.gameOver = true;
  
  // Calculate raw hand scores for everyone first
  const scores = room.players.map(p => ({
    id: p.id,
    name: p.name,
    score: p.hand.reduce((sum, tile) => sum + tile[0] + tile[1], 0)
  }));

  if (reason === 'empty' && winnerId !== undefined) {
    room.lastWinnerId = winnerId;
    
    // Total opponent sum equals winner's points
    let pointsObtained = 0;
    scores.forEach(s => {
      if (s.id !== winnerId) pointsObtained += s.score;
    });

    room.winnerMessage = `DOMINO! ${room.players[winnerId].name} won! Opponents had ${pointsObtained} points remaining.`;
  } else if (reason === 'blocked') {
    scores.sort((a, b) => a.score - b.score);
    const winner = scores[0];
    room.lastWinnerId = winner.id;
    
    // Total opponent sum equals winner's points
    let pointsObtained = 0;
    scores.forEach(s => {
      if (s.id !== winner.id) pointsObtained += s.score;
    });
    
    room.winnerMessage = `BLOCK GAME! ${winner.name} wins by lowest points (${winner.score})! Gained ${pointsObtained} points.`;
  }
}
