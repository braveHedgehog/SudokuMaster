// --- App.js ---
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar, LayoutAnimation, UIManager, Platform, Dimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { generatePuzzle, checkWin } from './util.js';

// Android için LayoutAnimation ayarı
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Responsive Ekran Boyutları
const screenWidth = Dimensions.get('window').width;
const BOARD_SIZE = screenWidth - 20; // Yanlardan 10px boşluk
const CELL_SIZE = BOARD_SIZE / 9;

const SudokuApp = () => {
  // --- DURUMLAR (STATES) ---
  const [gameState, setGameState] = useState('menu');
  const [board, setBoard] = useState([]);
  const [solvedBoard, setSolvedBoard] = useState([]);
  const [selectedCell, setSelectedCell] = useState(null);
  
  const [level, setLevel] = useState(1);
  const [isLevelMode, setIsLevelMode] = useState(false);
  
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  
  const [isWon, setIsWon] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isPencilMode, setIsPencilMode] = useState(false);
  const [hintsLeft, setHintsLeft] = useState(2);

  // --- BAŞLANGIÇ YÜKLEMELERİ ---
  useEffect(() => {
    const loadLevel = async () => {
      try {
        const savedLevel = await AsyncStorage.getItem('@sudoku_level');
        if (savedLevel) setLevel(parseInt(savedLevel));
      } catch (e) { console.error(e); }
    };
    loadLevel();
  }, []);

  useEffect(() => {
    let interval = null;
    if (isActive) {
      interval = setInterval(() => setSeconds(s => s + 1), 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isActive]);

  const formatTime = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // --- OYUN KONTROLLERİ ---
  const initGame = (emptyCellsCount) => {
    const { puzzle, solution } = generatePuzzle(emptyCellsCount);
    setBoard(puzzle);
    setSolvedBoard(solution);
    setSelectedCell(null);
    setSeconds(0);
    setMistakes(0);
    setHintsLeft(2);
    setIsPencilMode(false);
    setIsWon(false);
    setIsGameOver(false);
    setIsActive(true);
    setGameState('playing');
  };

  const startLevelGame = (currentLvl) => {
    setIsLevelMode(true);
    const emptyCellsCount = Math.min(25 + (currentLvl * 2), 60);
    initGame(emptyCellsCount);
  };

  const startGame = (difficulty) => {
    setIsLevelMode(false);
    let emptyCellsCount = 40;
    if (difficulty === 'easy') emptyCellsCount = 30;
    else if (difficulty === 'medium') emptyCellsCount = 45;
    else if (difficulty === 'hard') emptyCellsCount = 55;
    initGame(emptyCellsCount);
  };

  const handleNextLevel = async () => {
    const nextLvl = level + 1;
    setLevel(nextLvl);
    try { await AsyncStorage.setItem('@sudoku_level', nextLvl.toString()); } catch(e){}
    startLevelGame(nextLvl);
  };

  const goBackToMenu = () => {
    setIsActive(false);
    setIsLevelMode(false);
    setGameState('menu');
  };

  // --- ETKİLEŞİMLER ---
  const handleCellPress = (rowIndex, colIndex) => {
    if (!isWon && !isGameOver) {
      setSelectedCell({ row: rowIndex, col: colIndex });
    }
  };

  const triggerHighlight = (row, col) => {
    setTimeout(() => {
      setBoard(prevBoard => {
        const resetBoard = prevBoard.map(r => r.map(c => ({ ...c })));
        if (resetBoard[row] && resetBoard[row][col]) resetBoard[row][col].isJustCorrected = false;
        return resetBoard;
      });
    }, 500);
  };

  const handleNumberPress = (num) => {
    if (isWon || isGameOver || !selectedCell) return;

    const { row, col } = selectedCell;
    const currentCell = board[row][col];

    if (currentCell.isFixed) return;

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const updatedBoard = board.map(r => r.map(c => ({ ...c, notes: [...c.notes] })));

    if (isPencilMode) {
      if (currentCell.value !== 0) return;
      const noteIndex = updatedBoard[row][col].notes.indexOf(num);
      if (noteIndex > -1) updatedBoard[row][col].notes.splice(noteIndex, 1);
      else updatedBoard[row][col].notes.push(num);
      setBoard(updatedBoard);
      return;
    }

    const isCorrect = (num === solvedBoard[row][col]);

    if (isCorrect) {
      updatedBoard[row][col] = { value: num, isError: false, isFixed: true, notes: [], isJustCorrected: true };
      setBoard(updatedBoard);
      triggerHighlight(row, col);

      if (checkWin(updatedBoard)) {
        setIsWon(true);
        setIsActive(false);
      }
    } else {
      updatedBoard[row][col] = { value: num, isError: true, isFixed: false, notes: [] };
      setBoard(updatedBoard);

      const newMistakes = mistakes + 1;
      setMistakes(newMistakes);
      if (newMistakes >= 3) {
        setIsGameOver(true);
        setIsActive(false);
      }
    }
  };

  const handleHint = () => {
    if (hintsLeft > 0 && selectedCell && board[selectedCell.row][selectedCell.col].value === 0) {
      const { row, col } = selectedCell;
      const correctValue = solvedBoard[row][col];

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      const updatedBoard = board.map(r => r.map(c => ({ ...c })));
      
      updatedBoard[row][col] = { value: correctValue, isError: false, isFixed: true, notes: [], isJustCorrected: true };
      setBoard(updatedBoard);
      setHintsLeft(hintsLeft - 1);
      triggerHighlight(row, col);

      if (checkWin(updatedBoard)) {
        setIsWon(true);
        setIsActive(false);
      }
    }
  };

  const handleErase = () => {
    if (selectedCell && !isWon && !isGameOver && !board[selectedCell.row][selectedCell.col].isFixed) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      const { row, col } = selectedCell;
      const updatedBoard = board.map(r => r.map(c => ({ ...c })));
      updatedBoard[row][col] = { value: 0, isError: false, isFixed: false, notes: [] };
      setBoard(updatedBoard);
    }
  };

  // --- EKRAN 1: ANA MENÜ ---
  if (gameState === 'menu') {
    return (
      <SafeAreaView style={[styles.menuContainer, isDarkMode && styles.darkContainer]}>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <TouchableOpacity style={styles.themeToggleMenu} onPress={() => setIsDarkMode(!isDarkMode)}>
          <Text style={{ fontSize: 24 }}>{isDarkMode ? '☀️' : '🌙'}</Text>
        </TouchableOpacity>

        <Text style={[styles.mainTitle, isDarkMode && styles.darkText]}>SUDOKU</Text>
        <Text style={[styles.subTitle, isDarkMode && { color: '#aaa' }]}>Kendi Sınırlarını Zorla</Text>

        <TouchableOpacity style={[styles.menuButton, { backgroundColor: '#673ab7', marginBottom: 40 }]} onPress={() => startLevelGame(level)}>
          <Text style={styles.menuButtonText}>🚀 Kariyer: Seviye {level}</Text>
        </TouchableOpacity>
        
        <Text style={[styles.subTitle, { fontSize: 14 }, isDarkMode && { color: '#aaa' }]}>veya Serbest Oyun Seç</Text>

        <TouchableOpacity style={[styles.menuButton, { backgroundColor: '#4caf50' }]} onPress={() => startGame('easy')}>
          <Text style={styles.menuButtonText}>Kolay</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.menuButton, { backgroundColor: '#ff9800' }]} onPress={() => startGame('medium')}>
          <Text style={styles.menuButtonText}>Orta</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.menuButton, { backgroundColor: '#f44336' }]} onPress={() => startGame('hard')}>
          <Text style={styles.menuButtonText}>Zor</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // --- EKRAN 2: OYUN EKRANI ---
  return (
    <SafeAreaView style={[styles.container, isDarkMode && styles.darkContainer]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={goBackToMenu}>
          <Text style={[styles.backText, isDarkMode && { color: '#64b5f6' }]}>{"< Menü"}</Text>
        </TouchableOpacity>
        
        {isLevelMode && <Text style={[styles.levelText, isDarkMode && { color: '#b39ddb' }]}>Lvl {level}</Text>}
        
        <Text style={[styles.mistakeText, isDarkMode && { color: '#ff6b6b' }]}>Hata: {mistakes}/3</Text>
        <Text style={[styles.timerText, isDarkMode && styles.darkTimerText]}>{formatTime(seconds)}</Text>
        <TouchableOpacity onPress={() => setIsDarkMode(!isDarkMode)}>
          <Text style={{ fontSize: 24 }}>{isDarkMode ? '☀️' : '🌙'}</Text>
        </TouchableOpacity>
      </View>
      
      {/* SUDOKU TAHTASI */}
      <View style={[styles.board, isDarkMode && styles.darkBoard]}>
        {board.map((row, rowIndex) => (
          <View key={`row-${rowIndex}`} style={styles.row}>
            {row.map((cell, colIndex) => {
              const isSelected = selectedCell?.row === rowIndex && selectedCell?.col === colIndex;
              const isRelated = selectedCell && (rowIndex === selectedCell.row || colIndex === selectedCell.col || (Math.floor(rowIndex / 3) === Math.floor(selectedCell.row / 3) && Math.floor(colIndex / 3) === Math.floor(selectedCell.col / 3)));
              const isSameValue = selectedCell && board[selectedCell.row][selectedCell.col].value !== 0 && board[selectedCell.row][selectedCell.col].value === cell.value;

              return (
                <TouchableOpacity
                  key={`cell-${rowIndex}-${colIndex}`}
                  style={[
                    styles.cell,
                    isDarkMode && styles.darkCell,
                    (colIndex + 1) % 3 === 0 && colIndex !== 8 ? (isDarkMode ? styles.darkThickBorderRight : styles.thickBorderRight) : null,
                    (rowIndex + 1) % 3 === 0 && rowIndex !== 8 ? (isDarkMode ? styles.darkThickBorderBottom : styles.thickBorderBottom) : null,
                    isRelated ? styles.highlightRelated : null,
                    isSameValue ? styles.highlightSameValue : null,
                    isSelected ? (isDarkMode ? styles.darkSelectedCell : styles.selectedCell) : null,
                    cell.isJustCorrected ? { backgroundColor: '#4fc3f7' } : null // Mavi Parlama Efekti
                  ]}
                  onPress={() => handleCellPress(rowIndex, colIndex)}
                  activeOpacity={cell.isFixed ? 1 : 0.5}
                >
                  {cell.value === 0 && cell.notes.length > 0 ? (
                    <View style={styles.notesContainer}>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                        <Text key={`note-${n}`} style={[styles.noteText, isDarkMode && { color: '#aaa' }]}>
                          {cell.notes.includes(n) ? n : ''}
                        </Text>
                      ))}
                    </View>
                  ) : (
                    <Text style={[
                      styles.cellText,
                      cell.isFixed ? (isDarkMode ? styles.darkFixedText : styles.fixedText) : (isDarkMode ? styles.darkUserInputText : styles.userInputText),
                      cell.isError ? styles.errorText : null
                    ]}>
                      {cell.value === 0 ? '' : cell.value}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>

      {/* KONTROLLER (Sil, Kalem, İpucu) */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#7f8c8d' }]} onPress={handleErase}>
          <Text style={styles.actionButtonText}>⌫ Sil</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.actionButton, { backgroundColor: isPencilMode ? '#3498db' : '#95a5a6' }]} 
          onPress={() => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setIsPencilMode(!isPencilMode);
          }}
        >
          <Text style={styles.actionButtonText}>✎ Kalem</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.actionButton, { backgroundColor: hintsLeft > 0 ? '#f1c40f' : '#bdc3c7' }]} onPress={handleHint}>
          <Text style={styles.actionButtonText}>💡 {hintsLeft}</Text>
        </TouchableOpacity>
      </View>

      {/* SAYI KLAVYESİ */}
      <View style={styles.numberPad}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
          <TouchableOpacity key={`numpad-${num}`} style={[styles.numberButton, isDarkMode && styles.darkNumberButton]} onPress={() => handleNumberPress(num)}>
            <Text style={styles.numberButtonText}>{num}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* KAZANMA EKRANI (OVERLAY) */}
      {isWon && (
        <View style={[styles.overlayContainer, isDarkMode && styles.darkOverlay]}>
          <Text style={styles.winTitle}>Tebrikler!</Text>
          <Text style={[styles.winText, isDarkMode && styles.darkText]}>
            {isLevelMode ? `Seviye ${level} başarıyla tamamlandı!` : 'Bulmacayı başarıyla çözdünüz.'}
          </Text>
          <Text style={styles.winTimeText}>Süreniz: {formatTime(seconds)}</Text>
          
          {isLevelMode ? (
            <TouchableOpacity style={styles.newGameButton} onPress={handleNextLevel}>
              <Text style={styles.newGameButtonText}>Sonraki Seviye {level + 1} 🚀</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.newGameButton} onPress={goBackToMenu}>
              <Text style={styles.newGameButtonText}>Ana Menüye Dön</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* KAYBETME EKRANI (OVERLAY) */}
      {isGameOver && (
        <View style={[styles.overlayContainer, { borderColor: '#e74c3c' }, isDarkMode && styles.darkOverlay]}>
          <Text style={[styles.winTitle, { color: '#e74c3c' }]}>Oyun Bitti!</Text>
          <Text style={[styles.winText, isDarkMode && styles.darkText]}>3 hata yaptınız. Bulmacayı tamamlayamadınız.</Text>
          <TouchableOpacity style={[styles.newGameButton, { backgroundColor: '#e74c3c' }]} onPress={goBackToMenu}>
            <Text style={styles.newGameButtonText}>Ana Menüye Dön</Text>
          </TouchableOpacity>
        </View>
      )}
      
    </SafeAreaView>
  );
};

// --- STİLLER (STYLESHEET) ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafa', alignItems: 'center', paddingTop: Platform.OS === 'ios' ? 10 : 30 },
  menuContainer: { flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  darkContainer: { backgroundColor: '#121212' },
  darkText: { color: '#fff' },

  themeToggleMenu: { position: 'absolute', top: 60, right: 25 },
  mainTitle: { fontSize: 48, fontWeight: 'bold', color: '#2c3e50', marginBottom: 5 },
  subTitle: { fontSize: 18, color: '#7f8c8d', marginBottom: 30 },
  menuButton: { width: 220, paddingVertical: 16, borderRadius: 30, alignItems: 'center', marginBottom: 15, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 5 },
  menuButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: BOARD_SIZE, marginBottom: 20 },
  backText: { fontSize: 16, color: '#3498db', fontWeight: 'bold' },
  levelText: { fontSize: 16, fontWeight: 'bold', color: '#673ab7' },
  mistakeText: { fontSize: 16, fontWeight: 'bold', color: '#e74c3c' },
  timerText: { fontSize: 16, fontWeight: '600', color: '#2c3e50', backgroundColor: '#e0e0e0', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 15, overflow: 'hidden' },
  darkTimerText: { color: '#ecf0f1', backgroundColor: '#333' },

  board: { width: BOARD_SIZE, height: BOARD_SIZE, borderWidth: 2, borderColor: '#2c3e50', backgroundColor: '#fff', marginBottom: 20, borderRadius: 8, overflow: 'hidden', elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 10 },
  darkBoard: { backgroundColor: '#1e1e1e', borderColor: '#444' },
  row: { flexDirection: 'row' },
  
  cell: { width: CELL_SIZE, height: CELL_SIZE, borderWidth: 0.5, borderColor: '#e0e0e0', justifyContent: 'center', alignItems: 'center' },
  darkCell: { borderColor: '#333' },
  thickBorderRight: { borderRightWidth: 2, borderRightColor: '#2c3e50' },
  darkThickBorderRight: { borderRightWidth: 2, borderRightColor: '#555' },
  thickBorderBottom: { borderBottomWidth: 2, borderBottomColor: '#2c3e50' },
  darkThickBorderBottom: { borderBottomWidth: 2, borderBottomColor: '#555' },
  
  highlightRelated: { backgroundColor: 'rgba(52, 152, 219, 0.1)' },
  highlightSameValue: { backgroundColor: 'rgba(52, 152, 219, 0.25)' },
  selectedCell: { backgroundColor: '#bbdefb' },
  darkSelectedCell: { backgroundColor: '#2c3e50' },

  cellText: { fontSize: CELL_SIZE * 0.55, fontFamily: Platform.OS === 'ios' ? 'Avenir Next' : 'sans-serif-light' },
  fixedText: { color: '#2c3e50', fontWeight: '500' },
  darkFixedText: { color: '#ecf0f1', fontWeight: '500' },
  userInputText: { color: '#3498db', fontWeight: '400' },
  darkUserInputText: { color: '#64b5f6', fontWeight: '400' },
  errorText: { color: '#e74c3c', fontWeight: '600' },

  notesContainer: { flexDirection: 'row', flexWrap: 'wrap', width: '100%', height: '100%', padding: 2, justifyContent: 'center', alignItems: 'center' },
  noteText: { width: '33.3%', height: '33.3%', fontSize: CELL_SIZE * 0.22, textAlign: 'center', color: '#7f8c8d', fontFamily: Platform.OS === 'ios' ? 'Avenir Next' : 'sans-serif-light' },

  controlsContainer: { flexDirection: 'row', marginBottom: 15, width: BOARD_SIZE, justifyContent: 'space-between' },
  actionButton: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 25, elevation: 2 },
  actionButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

  numberPad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', width: BOARD_SIZE, gap: 8 },
  numberButton: { width: (BOARD_SIZE / 5) - 10, height: 55, backgroundColor: '#3498db', justifyContent: 'center', alignItems: 'center', borderRadius: 12, margin: 4, elevation: 3 },
  darkNumberButton: { backgroundColor: '#1e88e5' },
  numberButtonText: { fontSize: 26, color: '#fff', fontWeight: '600', fontFamily: Platform.OS === 'ios' ? 'Avenir Next' : 'sans-serif-light' },

  overlayContainer: { position: 'absolute', top: '30%', width: BOARD_SIZE * 0.9, backgroundColor: 'rgba(255, 255, 255, 0.98)', padding: 30, borderRadius: 20, alignItems: 'center', elevation: 15, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, borderWidth: 2, borderColor: '#4caf50' },
  darkOverlay: { backgroundColor: 'rgba(30, 30, 30, 0.98)' },
  winTitle: { fontSize: 32, fontWeight: 'bold', color: '#4caf50', marginBottom: 10 },
  winText: { fontSize: 18, color: '#333', textAlign: 'center', marginBottom: 15 },
  winTimeText: { fontSize: 20, fontWeight: 'bold', color: '#ff9800', marginBottom: 25 },
  newGameButton: { backgroundColor: '#3498db', paddingVertical: 14, paddingHorizontal: 30, borderRadius: 30 },
  newGameButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});

export default SudokuApp;