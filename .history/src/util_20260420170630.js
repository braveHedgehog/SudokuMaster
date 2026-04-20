// --- utils.js ---

// Boş bir 9x9 matris oluşturur
export const createEmptyBoard = () => Array(9).fill(null).map(() => Array(9).fill(0));

// Sayı yerleştirme kurallarını kontrol eder (Üretim aşaması için)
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

// Backtracking algoritması ile tam çözümlü bir tahta doldurur
const fillBoard = (board) => {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] === 0) {
        const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
        for (let num of numbers) {
          if (isValidForGeneration(board, row, col, num)) {
            board[row][col] = num;
            if (fillBoard(board)) return true;
            board[row][col] = 0; 
          }
        }
        return false;
      }
    }
  }
  return true;
};

// Bulmaca ve Çözümü aynı anda üretir
export const generatePuzzle = (emptyCells = 40) => {
  const board = createEmptyBoard();
  fillBoard(board);

  // Çözümü sakla (Kontrol ve ipucu için)
  const solution = board.map(row => [...row]);

  let puzzle = board.map(row => row.map(val => ({ 
    value: val, 
    isError: false, 
    isFixed: true, // Başlangıçta gelen sayılar değiştirilemez
    notes: [],
    isJustCorrected: false // Mavi parlama efekti için
  })));

  // Zorluğa göre hücreleri boşalt
  let removed = 0;
  while (removed < emptyCells) {
    let r = Math.floor(Math.random() * 9);
    let c = Math.floor(Math.random() * 9);
    if (puzzle[r][c].value !== 0) {
      puzzle[r][c].value = 0;
      puzzle[r][c].isFixed = false;
      removed++;
    }
  }

  return { puzzle, solution };
};

// Kazanma kontrolü (Boş veya hatalı hücre kalmamalı)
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