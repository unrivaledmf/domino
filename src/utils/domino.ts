import { Tile } from '../types';

export function generateDeck(): Tile[] {
  const deck: Tile[] = [];
  for (let i = 0; i <= 6; i++) {
    for (let j = i; j <= 6; j++) {
      deck.push([i, j]);
    }
  }
  return deck;
}

export function shuffleDeck(deck: Tile[]): Tile[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function distributeTiles(deck: Tile[], numPlayers: number = 4) {
  const hands: Tile[][] = Array.from({ length: numPlayers }, () => []);
  for (let i = 0; i < deck.length; i++) {
    hands[i % numPlayers].push(deck[i]);
  }
  return hands;
}

export function getPlayableTiles(hand: Tile[], leftEnd: number | null, rightEnd: number | null): Tile[] {
  if (leftEnd === null || rightEnd === null) return [...hand];
  return hand.filter(t => t[0] === leftEnd || t[1] === leftEnd || t[0] === rightEnd || t[1] === rightEnd);
}

export function determineFirstPlayer(hands: Tile[][], startRule: 'double-six' | 'highest-double' | 'random' | 'winner' = 'double-six', lastWinnerId?: number): number {
  if (startRule === 'winner' && lastWinnerId !== undefined) {
    return lastWinnerId;
  }
  if (startRule === 'random') {
    return Math.floor(Math.random() * hands.length);
  }
  if (startRule === 'double-six') {
    for (let i = 0; i < hands.length; i++) {
      if (hands[i].some(t => t[0] === 6 && t[1] === 6)) {
        return i;
      }
    }
  }
  // highest-double or fallback
  let highestDouble = -1;
  let starter = 0;
  for (let i = 0; i < hands.length; i++) {
    for (const t of hands[i]) {
      if (t[0] === t[1] && t[0] > highestDouble) {
        highestDouble = t[0];
        starter = i;
      }
    }
  }
  if (highestDouble === -1) {
    return Math.floor(Math.random() * hands.length);
  }
  return starter;
}

// Bot AI: play the highest value valid tile
export function getBotMove(
  hand: Tile[], 
  leftEnd: number | null, 
  rightEnd: number | null, 
  difficulty: 'easy' | 'medium' | 'hard' | 'expert' | 'legend' = 'hard',
  botId: number = -1,
  board: { tile: Tile, flipped: boolean }[] = [] // Optional context for advanced bots
): { tile: Tile, playAt: 'left' | 'right' } | null {
  const playable = getPlayableTiles(hand, leftEnd, rightEnd);
  if (playable.length === 0) return null;

  if (difficulty === 'easy') {
    // Random legal move
    const randomTile = playable[Math.floor(Math.random() * playable.length)];
    if (leftEnd === null) return { tile: randomTile, playAt: 'right' };
    const canLeft = randomTile[0] === leftEnd || randomTile[1] === leftEnd;
    const canRight = randomTile[0] === rightEnd || randomTile[1] === rightEnd;
    if (canLeft && canRight) return { tile: randomTile, playAt: Math.random() > 0.5 ? 'left' : 'right' };
    return { tile: randomTile, playAt: canLeft ? 'left' : 'right' };
  }

  if (difficulty === 'medium') {
    // Always play biggest pip count
    const sorted = [...playable].sort((a,b) => (b[0]+b[1]) - (a[0]+a[1]));
    const t = sorted[0];
    if (leftEnd === null) return { tile: t, playAt: 'right' };
    const canLeft = t[0] === leftEnd || t[1] === leftEnd;
    return { tile: t, playAt: canLeft ? 'left' : 'right' };
  }

  // Hard / Expert / Legend heuristic:
  const numCounts = Array(7).fill(0);
  hand.forEach(t => {
    numCounts[t[0]]++;
    if (t[0] !== t[1]) numCounts[t[1]]++;
  });

  const evaluateMove = (t: Tile, playEnd: 'left' | 'right') => {
    let score = 0;
    const isDouble = t[0] === t[1];
    
    // Evaluate pips
    score += (t[0] + t[1]) * 2;
    if (isDouble) score += 50; // High priority for balak

    // End leaving
    let openEnd = playEnd === 'left' ? 
      (leftEnd === null ? t[0] : (t[0] === leftEnd ? t[1] : t[0])) : 
      (rightEnd === null ? t[1] : (t[0] === rightEnd ? t[1] : t[0]));

    // Match numbers frequency in hand
    score += numCounts[openEnd] * 15;

    // Expert tweaks - penalize leaving ends we don't hold
    if (difficulty === 'expert' || difficulty === 'legend') {
      if (numCounts[openEnd] === 0) score -= 30; // Risky move setting an end we can't follow
      
      // Block analysis - try to keep both ends the same if we hold the only cards left
      if (leftEnd !== null && rightEnd !== null && openEnd === (playEnd === 'left' ? rightEnd : leftEnd)) {
        // We are matching both ends (creating a block potential)
        if (numCounts[openEnd] >= 2) score += 40; // We control the board!
      }
    }
    
    // Slight randomness to prevent completely deterministic bot loops at high level
    if (difficulty === 'hard') score += Math.random() * 5;

    return score;
  };

  let bestMove: { tile: Tile, playAt: 'left' | 'right' } | null = null;
  let bestScore = -1;

  for (const t of playable) {
    if (leftEnd === null && rightEnd === null) {
      const score = evaluateMove(t, 'right');
      if (score > bestScore) { bestScore = score; bestMove = { tile: t, playAt: 'right' }; }
      continue;
    }

    if (t[0] === leftEnd || t[1] === leftEnd) {
      const score = evaluateMove(t, 'left');
      if (score > bestScore) { bestScore = score; bestMove = { tile: t, playAt: 'left' }; }
    }
    
    if (t[0] === rightEnd || t[1] === rightEnd) {
      const score = evaluateMove(t, 'right');
      if (score > bestScore) { bestScore = score; bestMove = { tile: t, playAt: 'right' }; }
    }
  }

  return bestMove;
}
