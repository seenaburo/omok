
// Constants
export const BOARD_SIZE = 15;
export const WIN_COUNT = 5;

// Checks if the move at (row, col) by player leads to a win
export const checkWin = (board, row, col, player) => {
    // Directions: [dRow, dCol]
    // 1. Horizontal
    // 2. Vertical
    // 3. Diagonal \
    // 4. Diagonal /

    // Check all 4 directions centered on the current move
    if (checkDirection(board, row, col, player, 0, 1)) return true; // Horizontal
    if (checkDirection(board, row, col, player, 1, 0)) return true; // Vertical
    if (checkDirection(board, row, col, player, 1, 1)) return true; // Diagonal \
    if (checkDirection(board, row, col, player, 1, -1)) return true;// Diagonal /

    return false;
};

// Helper: Count consecutive stones in a direction
const checkDirection = (board, row, col, player, dRow, dCol) => {
    let count = 1; // Current stone itself

    // Check Forward
    for (let i = 1; i < WIN_COUNT; i++) {
        const r = row + dRow * i;
        const c = col + dCol * i;
        if (isValid(r, c) && board[r][c] === player) {
            count++;
        } else {
            break;
        }
    }

    // Check Backward
    for (let i = 1; i < WIN_COUNT; i++) {
        const r = row - dRow * i;
        const c = col - dCol * i;
        if (isValid(r, c) && board[r][c] === player) {
            count++;
        } else {
            break;
        }
    }

    return count >= WIN_COUNT;
};

// Simple Heuristic AI
export const getBestMove = (board, aiPlayer) => {
    const opponent = aiPlayer === 1 ? 2 : 1;
    let bestScore = -Infinity;
    let bestMoves = [];

    // Valid moves
    const moves = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            if (board[r][c] === 0) {
                // Optimize: only consider moves near existing stones (within 2 steps)
                if (hasNeighbor(board, r, c)) {
                    moves.push({ r, c });
                }
            }
        }
    }

    // If board is empty (first move), center
    if (moves.length === 0) return { r: 7, c: 7 };

    for (const move of moves) {
        let score = evaluateMove(board, move.r, move.c, aiPlayer, opponent);
        if (score > bestScore) {
            bestScore = score;
            bestMoves = [move];
        } else if (score === bestScore) {
            bestMoves.push(move);
        }
    }

    // Pick random from best
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
};

const hasNeighbor = (board, r, c) => {
    // Check 2-cell radius
    for (let i = -2; i <= 2; i++) {
        for (let j = -2; j <= 2; j++) {
            if (i === 0 && j === 0) continue;
            const nr = r + i, nc = c + j;
            if (isValid(nr, nc) && board[nr][nc] !== 0) return true;
        }
    }
    return false;
}

const evaluateMove = (board, r, c, aiPlayer, opponent) => {
    let score = 0;

    // 1. Check if AI wins (5 in row)
    board[r][c] = aiPlayer;
    if (checkWin(board, r, c, aiPlayer)) score += 10000;
    board[r][c] = 0; // backtrack

    // 2. Check if Opponent wins (Block it)
    board[r][c] = opponent;
    if (checkWin(board, r, c, opponent)) score += 5000; // Blocking is critical
    board[r][c] = 0;

    // 3. Strategic scoring (Consecutive stones checks)
    // Check AI potential
    score += countConsecutive(board, r, c, aiPlayer) * 10;
    // Check Opponent potential (Block)
    score += countConsecutive(board, r, c, opponent) * 8;

    // Prefer center/near center slightly
    const centerDist = Math.abs(r - 7) + Math.abs(c - 7);
    score -= centerDist * 0.1;

    return score;
}

const countConsecutive = (board, r, c, player) => {
    let max = 0;
    // Check 4 directions
    const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];

    directions.forEach(([dr, dc]) => {
        let count = 0;
        // Check surrounding
        for (let i = 1; i <= 4; i++) {
            const nr = r + dr * i, nc = c + dc * i;
            if (isValid(nr, nc) && board[nr][nc] === player) count++;
            else break;
        }
        for (let i = 1; i <= 4; i++) {
            const nr = r - dr * i, nc = c - dc * i;
            if (isValid(nr, nc) && board[nr][nc] === player) count++;
            else break;
        }
        if (count > max) max = count;
    });
    return max;
}

const isValid = (r, c) => r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;
