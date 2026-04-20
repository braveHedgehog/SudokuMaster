// --- utils.js ---

// 1. Boş bir 9x9 tahta oluşturur
export const createEmptyBoard = () => Array(9).fill(null).map(() => Array(9).fill(0));

// 2. Tahta üretimi (Generator) için kural kontrolü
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

// 3. Backtracking ile tahtayı tamamen çözen/dolduran fonksiyon
const fillBoard = (board) => {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] === 0) {
        // Sayıları rastgele karıştırarak dene (Her oyun farklı olsun diye)
        const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
        for (let num of numbers) {
          if (isValidForGeneration(board, row, col, num)) {
            board[row][col] = num;
            if (fillBoard(board)) return true;
            board[row][col] = 0; // Hata varsa geri al
          }
        }
        return false;
      }
    }
  }
  return true;
};

// 4. Ana oyun üretici fonksiyon (Zorluğa göre hücre siler)
export const generatePuzzle = (emptyCells = 40) => {
  const board = createEmptyBoard();
  fillBoard(board);

  // Sayıları oyun objesine dönüştür { value, isError, isFixed }
  let puzzle = board.map(row => row.map(val => ({ 
    value: val, 
    isError: false, 
    isFixed: true // Başlangıçta hepsi sabit
  })));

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
  return puzzle;
};

// 5. Oyuncunun hamlesinin geçerliliğini kontrol eden fonksiyon
export const hamleGecerliMi = (currentBoard, row, col, num) => {
  for (let i = 0; i < 9; i++) {
    if (i !== col && currentBoard[row][i].value === num) return false;
    if (i !== row && currentBoard[i][col].value === num) return false;
  }
  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const r = startRow + i;
      const c = startCol + j;
      if ((r !== row || c !== col) && currentBoard[r][c].value === num) return false;
    }
  }
  return true;
};

// 6. Oyunun kazanılıp kazanılmadığını kontrol eder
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