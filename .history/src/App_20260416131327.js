// --- App.js ---
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar } from 'react-native';
import { generatePuzzle, hamleGecerliMi, checkWin } from './utils';

const SudokuApp = () => {
  // --- DURUMLAR (STATES) ---
  const [gameState, setGameState] = useState('menu'); // 'menu' veya 'playing'
  const [board, setBoard] = useState([]);
  const [selectedCell, setSelectedCell] = useState(null);
  
  // Zamanlayıcı Durumları
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  
  // Oyun Sonu Durumları
  const [isWon, setIsWon] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  
  // Tema
  const [isDarkMode, setIsDarkMode] = useState(false);

  // --- ZAMANLAYICI ETKİSİ (EFFECT) ---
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
  const startGame = (difficulty) => {
    let emptyCellsCount = 40;
    if (difficulty === 'easy') emptyCellsCount = 30;
    else if (difficulty === 'medium') emptyCellsCount = 45;
    else if (difficulty === 'hard') emptyCellsCount = 55;

    setBoard(generatePuzzle(emptyCellsCount));
    setSelectedCell(null);
    setSeconds(0);
    setMistakes(0);
    setIsWon(false);
    setIsGameOver(false);
    setIsActive(true);
    setGameState('playing');
  };

  const goBackToMenu = () => {
    setIsActive(false);
    setGameState('menu');
  };

  // --- HÜCRE VE SAYI ETKİLEŞİMLERİ ---
  const handleCellPress = (rowIndex, colIndex) => {
    if (!board[rowIndex][colIndex].isFixed && !isWon && !isGameOver) {
      setSelectedCell({ row: rowIndex, col: colIndex });
    }
  };

  const handleNumberPress = (num) => {
    if (isWon || isGameOver || !selectedCell) return;

    const { row, col } = selectedCell;
    const updatedBoard = board.map(r => r.map(c => ({ ...c })));
    
    const isValid = hamleGecerliMi(updatedBoard, row, col, num);

    updatedBoard[row][col] = {
      value: num,
      isError: !isValid,
      isFixed: false
    };
    setBoard(updatedBoard);

    if (!isValid) {
      const newMistakes = mistakes + 1;
      setMistakes(newMistakes);
      if (newMistakes >= 3) {
        setIsGameOver(true);
        setIsActive(false);
      }
    } else {
      if (checkWin(updatedBoard)) {
        setIsWon(true);
        setIsActive(false);
      }
    }
  };

  const handleErase = () => {
    if (selectedCell && !isWon && !isGameOver) {
      const { row, col } = selectedCell;
      const updatedBoard = board.map(r => r.map(c => ({ ...c })));
      updatedBoard[row][col] = { value: 0, isError: false, isFixed: false };
      setBoard(updatedBoard);
    }
  };

  // --- EKRAN 1: ANA MENÜ ---
  if (gameState === 'menu') {
    return (
      <SafeAreaView style={[styles.menuContainer, isDarkMode && styles.darkContainer]}>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        
        {/* Menü Tema Butonu */}
        <TouchableOpacity style={styles.themeToggleMenu} onPress={() => setIsDarkMode(!isDarkMode)}>
          <Text style={{ fontSize: 24 }}>{isDarkMode ? '☀️' : '🌙'}</Text>
        </TouchableOpacity>

        <Text style={[styles.mainTitle, isDarkMode && styles.darkText]}>SUDOKU</Text>
        <Text style={[styles.subTitle, isDarkMode && { color: '#aaa' }]}>Zorluk Seviyesi Seçin</Text>
        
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
              return (
                <TouchableOpacity
                  key={`cell-${rowIndex}-${colIndex}`}
                  style={[
                    styles.cell,
                    isDarkMode && styles.darkCell,
                    (colIndex + 1) % 3 === 0 && colIndex !== 8 ? (isDarkMode ? styles.darkThickBorderRight : styles.thickBorderRight) : null,
                    (rowIndex + 1) % 3 === 0 && rowIndex !== 8 ? (isDarkMode ? styles.darkThickBorderBottom : styles.thickBorderBottom) : null,
                    isSelected ? (isDarkMode ? styles.darkSelectedCell : styles.selectedCell) : null
                  ]}
                  onPress={() => handleCellPress(rowIndex, colIndex)}
                  activeOpacity={cell.isFixed ? 1 : 0.2}
                >
                  <Text style={[
                    styles.cellText,
                    cell.isFixed ? (isDarkMode ? styles.darkFixedText : styles.fixedText) : (isDarkMode ? styles.darkUserInputText : styles.userInputText),
                    cell.isError ? styles.errorText : null
                  ]}>
                    {cell.value === 0 ? '' : cell.value}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>

      {/* SİL BUTONU */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity style={styles.actionButton} onPress={handleErase}>
          <Text style={styles.actionButtonText}>Sil</Text>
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
          <Text style={[styles.winText, isDarkMode && styles.darkText]}>Bulmacayı başarıyla çözdünüz.</Text>
          <Text style={styles.winTimeText}>Süreniz: {formatTime(seconds)}</Text>
          <TouchableOpacity style={styles.newGameButton} onPress={goBackToMenu}>
            <Text style={styles.newGameButtonText}>Ana Menüye Dön</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* KAYBETME EKRANI (OVERLAY) */}
      {isGameOver && (
        <View style={[styles.overlayContainer, { borderColor: '#f44336' }, isDarkMode && styles.darkOverlay]}>
          <Text style={[styles.winTitle, { color: '#f44336' }]}>Oyun Bitti!</Text>
          <Text style={[styles.winText, isDarkMode && styles.darkText]}>3 hata yaptınız. Bulmacayı tamamlayamadınız.</Text>
          <TouchableOpacity style={[styles.newGameButton, { backgroundColor: '#f44336' }]} onPress={goBackToMenu}>
            <Text style={styles.newGameButtonText}>Ana Menüye Dön</Text>
          </TouchableOpacity>
        </View>
      )}
      
    </SafeAreaView>
  );
};

// --- STİLLER (STYLESHEET) ---
const styles = StyleSheet.create({
  // Genel
  container: { flex: 1, backgroundColor: '#f5f5f5', alignItems: 'center', paddingTop: 40 },
  menuContainer: { flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  
  // Dark Mode Genel
  darkContainer: { backgroundColor: '#121212' },
  darkText: { color: '#fff' },

  // Menü
  themeToggleMenu: { position: 'absolute', top: 50, right: 20 },
  mainTitle: { fontSize: 48, fontWeight: 'bold', color: '#333', marginBottom: 10 },
  subTitle: { fontSize: 18, color: '#666', marginBottom: 40 },
  menuButton: { width: 200, paddingVertical: 15, borderRadius: 25, alignItems: 'center', marginBottom: 15, elevation: 3 },
  menuButtonText: { color: '#fff', fontSize: 20, fontWeight: 'bold' },

  // Header
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: 360, marginBottom: 20, paddingHorizontal: 10 },
  backText: { fontSize: 16, color: '#007bff', fontWeight: 'bold' },
  mistakeText: { fontSize: 16, fontWeight: 'bold', color: '#ff4d4d' },
  timerText: { fontSize: 18, fontWeight: '600', color: '#333', backgroundColor: '#e0e0e0', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 15, overflow: 'hidden' },
  darkTimerText: { color: '#fff', backgroundColor: '#333' },

  // Board (Tahta)
  board: { borderWidth: 2, borderColor: '#000', backgroundColor: '#fff', marginBottom: 15 },
  darkBoard: { backgroundColor: '#1e1e1e', borderColor: '#555' },
  row: { flexDirection: 'row' },
  
  // Hücre (Cell)
  cell: { width: 40, height: 40, borderWidth: 0.5, borderColor: '#ccc', justifyContent: 'center', alignItems: 'center' },
  darkCell: { borderColor: '#444' },
  thickBorderRight: { borderRightWidth: 2, borderRightColor: '#000' },
  darkThickBorderRight: { borderRightWidth: 2, borderRightColor: '#555' },
  thickBorderBottom: { borderBottomWidth: 2, borderBottomColor: '#000' },
  darkThickBorderBottom: { borderBottomWidth: 2, borderBottomColor: '#555' },
  selectedCell: { backgroundColor: '#cce5ff' },
  darkSelectedCell: { backgroundColor: '#3a5f85' }, // Dark mode için daha koyu mavi

  // Hücre Metinleri
  cellText: { fontSize: 22 },
  fixedText: { color: '#000', fontWeight: 'bold' },
  darkFixedText: { color: '#fff', fontWeight: 'bold' },
  userInputText: { color: '#007bff', fontWeight: '500' },
  darkUserInputText: { color: '#64b5f6', fontWeight: '500' },
  errorText: { color: '#ff4d4d', fontWeight: 'bold' },

  // Kontroller
  controlsContainer: { flexDirection: 'row', marginBottom: 15, width: 360, justifyContent: 'flex-end', paddingHorizontal: 10 },
  actionButton: { paddingVertical: 10, paddingHorizontal: 20, backgroundColor: '#ff4d4d', borderRadius: 8, elevation: 2 },
  actionButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

  // Sayı Klavyesi (Number Pad)
  numberPad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', width: 300, gap: 10 },
  numberButton: { width: 80, height: 60, backgroundColor: '#007bff', justifyContent: 'center', alignItems: 'center', borderRadius: 10, margin: 5, elevation: 2 },
  darkNumberButton: { backgroundColor: '#1e88e5' },
  numberButtonText: { fontSize: 24, color: '#fff', fontWeight: 'bold' },

  // Kazanma / Kaybetme Ekranı (Overlay)
  overlayContainer: { position: 'absolute', top: '30%', left: '10%', right: '10%', backgroundColor: 'rgba(255, 255, 255, 0.95)', padding: 30, borderRadius: 20, alignItems: 'center', elevation: 10, borderWidth: 2, borderColor: '#4caf50' },
  darkOverlay: { backgroundColor: 'rgba(30, 30, 30, 0.95)' },
  winTitle: { fontSize: 32, fontWeight: 'bold', color: '#4caf50', marginBottom: 10 },
  winText: { fontSize: 18, color: '#333', textAlign: 'center', marginBottom: 10 },
  winTimeText: { fontSize: 20, fontWeight: 'bold', color: '#ff9800', marginBottom: 25 },
  newGameButton: { backgroundColor: '#007bff', paddingVertical: 12, paddingHorizontal: 30, borderRadius: 25 },
  newGameButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});

export default SudokuApp;