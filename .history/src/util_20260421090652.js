// --- utils.js ---

export const createEmptyBoard = () => Array(9).fill(null).map(() => Array(9).fill(0));

// Basit bir tohumlu rastgele sayı üretici (Günlük yarışma için)
const seededRandom = (seed) => {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
};

const isValidForGeneration = (board, row, col, num) => {
  for (let i = 0; i < 9; i++) {
    if (board[row][i] === num || board[i][col] === num) return false;
  }
  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (board[startRow + i][startCol + j] === num) return false;
    }
  }
  return true;
};

const fillBoard = (board, seed = null) => {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] === 0) {
        let numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
        // Eğer seed varsa, karıştırma işlemini tohumlu yap
        if (seed !== null) {
          for (let i = numbers.length - 1; i > 0; i--) {
            const j = Math.floor(seededRandom(seed + i + row + col) * (i + 1));
            [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
          }
        } else {
          numbers.sort(() => Math.random() - 0.5);
        }

        for (let num of numbers) {
          if (isValidForGeneration(board, row, col, num)) {
            board[row][col] = num;
            if (fillBoard(board, seed)) return true;
            board[row][col] = 0; 
          }
        }
        return false;
      }
    }
  }
  return true;
};

export const generatePuzzle = (emptyCells = 40, seed = null) => {
  const board = createEmptyBoard();
  fillBoard(board, seed);

  const solution = board.map(row => [...row]);

  let puzzle = board.map(row => row.map(val => ({ 
    value: val, 
    isError: false, 
    isFixed: true, 
    notes: [],
    isJustCorrected: false 
  })));

  let removed = 0;
  while (removed < emptyCells) {
    // Tohumlu kaldırma (Günlük yarışma için)
    let r, c;
    if (seed !== null) {
        r = Math.floor(seededRandom(seed + removed) * 9);
        c = Math.floor(seededRandom(seed + removed + 100) * 9);
    } else {
        r = Math.floor(Math.random() * 9);
        c = Math.floor(Math.random() * 9);
    }

    if (puzzle[r][c].value !== 0) {
      puzzle[r][c].value = 0;
      puzzle[r][c].isFixed = false;
      removed++;
    }
  }

  return { puzzle, solution };
};

export const checkWin = (currentBoard) => {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (currentBoard[r][c].value === 0 || currentBoard[r][c].isError) {
        return false;
      }
    }
  }
  return true;
};