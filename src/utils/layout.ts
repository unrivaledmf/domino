import { BoardTile } from '../types';

export function computeLayout(board: BoardTile[]) {
  const tiles: (BoardTile & { x: number, y: number, angle: number, isDouble: boolean })[] = [];
  if (board.length === 0) return { tiles, bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0 } };

  let jx = 0; 
  let jy = 0; 
  let dir = 0; // 0=Right, 1=Down, 2=Left, 3=Up

  const getDirVec = (d: number) => {
    if (d % 4 === 0) return { dx: 1, dy: 0 };
    if (d % 4 === 1) return { dx: 0, dy: 1 };
    if (d % 4 === 2) return { dx: -1, dy: 0 };
    return { dx: 0, dy: -1 };
  };

  let minX = 0, maxX = 0, minY = 0, maxY = 0;

  for (let i = 0; i < board.length; i++) {
    const tile = board[i];
    const isDouble = tile.tile[0] === tile.tile[1];
    
    let { dx, dy } = getDirVec(dir);
    const prevDir = dir;

    // Expanding box bounds to snake
    const layer = Math.floor(i / 12) + 1; 
    const LIMIT_X = 6 * layer;
    const LIMIT_Y = 3 * layer;

    // Snake turn logic
    if (dir === 0 && jx > LIMIT_X) { dir = 1; }
    else if (dir === 1 && jy > LIMIT_Y) { dir = 2; }
    else if (dir === 2 && jx < -LIMIT_X) { dir = 3; }
    else if (dir === 3 && jy < -LIMIT_Y) { dir = 0; }

    if (dir !== prevDir) {
      const vec = getDirVec(dir);
      dx = vec.dx;
      dy = vec.dy;
      // Add a slight corner clearance to prevent ugly overlaps
      jx += dx * 0.5;
      jy += dy * 0.5;
    }

    // A double takes 0.5 units along the path. A normal takes 1.0 units.
    const halfLen = isDouble ? 0.5 : 1.0;

    const cx = jx + dx * halfLen;
    const cy = jy + dy * halfLen;

    let visualAngle = dir * 90;
    if (isDouble) {
      visualAngle += 90; // doubles are perpendicular to path
    }

    tiles.push({
      ...tile,
      x: cx,
      y: cy,
      angle: visualAngle,
      isDouble
    });

    jx = cx + dx * halfLen;
    jy = cy + dy * halfLen;
    
    // Expand bounding box
    minX = Math.min(minX, cx);
    maxX = Math.max(maxX, cx);
    minY = Math.min(minY, cy);
    maxY = Math.max(maxY, cy);
  }

  // Padding
  minX -= 2; maxX += 2; minY -= 2; maxY += 2;

  return { tiles, bounds: { minX, maxX, minY, maxY } };
}
