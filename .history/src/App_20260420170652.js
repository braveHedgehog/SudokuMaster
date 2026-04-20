// --- App.js ---
import React, { useState, useEffect } from 'react';
import { 
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView, 
  StatusBar, LayoutAnimation, UIManager, Platform, Dimensions 
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { generatePuzzle, checkWin } from './utils';

// Android için LayoutAnimation desteği
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Responsive Ölçüler
const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const BOARD_SIZE = screenWidth - 10; 
const CELL_SIZE = BOARD_SIZE / 9;

const SudokuApp = () => {
  // --- DURUMLAR (STATES) ---
  const [gameState, setGameState] = useState('menu'); // 'menu' | 'playing'
  const [board, setBoard] = useState([]);
  const [solvedBoard, setSolvedBoard] = useState([]);
  const [selectedCell, setSelectedCell] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  
  // Kariyer ve Zaman
  const [level, setLevel] = useState(1);
  const [isLevelMode, setIsLevelMode] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  
  // Oyun Sonu & Hatalar
  const [isWon, setIsWon] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  
  // Modlar & Yardımcılar
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isPencilMode, setIsPencilMode] = useState(false);
  const [hintsLeft, setHintsLeft] = useState(2);

  // --- YÜKLEME VE ZAMANLAYICI ---
  useEffect(() => {
    const loadSavedProgress = async () => {
      try {
        const saved = await AsyncStorage.getItem('@sudoku_level');
        if (saved) setLevel(parseInt(saved));
      } catch (e) { console.error(e); }
    };
    loadSavedProgress();
  }, []);

  useEffect(() => {
    let interval = null;
    if (isActive && !isPaused) {
      interval = setInterval(() => setSeconds(s => s + 1), 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isActive, isPaused]);

  const formatTime = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // --- OYUN AKIŞI ---
  const initGame = (emptyCount) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const { puzzle, solution } = generatePuzzle(emptyCount);
    setBoard(puzzle);
    setSolvedBoard(solution);
    setSelectedCell(null);
    setSeconds(0);
    setMistakes(0);
    setHintsLeft(2);
    setIsPencilMode(false);
    setIsPaused(false);
    setIsWon(false);
    setIsGameOver(false);
    setIsActive(true);
    setGameState('playing');
  };

  const startLevelGame = (currentLvl) => {
    setIsLevelMode(true);
    const emptyCount = Math.min(25 + (currentLvl * 2), 64);
    initGame(emptyCount);
  };

  const startFreeGame = (diff) => {
    setIsLevelMode(false);
    const counts = { easy: 30, medium: 45, hard: 58 };
    initGame(counts[diff]);
  };

  const handleNextLevel = async () => {
    const n = level + 1;
    setLevel(n);
    await AsyncStorage.setItem('@sudoku_level', n.toString());
    startLevelGame(n);
  };

  const goBackToMenu = () => {
    setIsActive(false);
    setGameState('menu');
  };

  const togglePause = () => {
    if (!isWon && !isGameOver) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsPaused(!isPaused);
    }
  };

  // --- OYNANIŞ ---
  const handleCellPress = (r, c) => {
    if (!isWon && !isGameOver && !isPaused) {
      setSelectedCell({ row: r, col: c });
    }
  };

  const handleNumberPress = (num) => {
    if (isWon || isGameOver || isPaused || !selectedCell) return;
    const { row, col } = selectedCell;
    if (board[row][col].isFixed) return;

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const updatedBoard = board.map(r => r.map(c => ({ ...c, notes: [...c.notes] })));

    if (isPencilMode) {
      if (updatedBoard[row][col].value !== 0) return;
      const idx = updatedBoard[row][col].notes.indexOf(num);
      if (idx > -1) updatedBoard[row][col].notes.splice(idx, 1);
      else updatedBoard[row][col].notes.push(num);
      setBoard(updatedBoard);
      return;
    }

    const correctValue = solvedBoard[row][col];
    if (num === correctValue) {
      updatedBoard[row][col] = { value: num, isError: false, isFixed: true, notes: [], isJustCorrected: true };
      setBoard(updatedBoard);
      setTimeout(() => {
        setBoard(prev => prev.map(r => r.map(c => ({ ...c, isJustCorrected: false }))));
      }, 500);

      if (checkWin(updatedBoard)) {
        setIsWon(true);
        setIsActive(false);
      }
    } else {
      updatedBoard[row][col] = { ...updatedBoard[row][col], value: num, isError: true };
      setBoard(updatedBoard);
      const m = mistakes + 1;
      setMistakes(m);
      if (m >= 3) { setIsGameOver(true); setIsActive(false); }
    }
  };

  const handleHint = () => {
    if (hintsLeft > 0 && !isWon && !isGameOver && !isPaused) {
      let empties = [];
      board.forEach((r, ri) => r.forEach((c, ci) => { if (c.value === 0) empties.push({ ri, ci }); }));
      if (empties.length > 0) {
        const rand = empties[Math.floor(Math.random() * empties.length)];
        const correct = solvedBoard[rand.ri][rand.ci];
        const updated = board.map(r => r.map(c => ({ ...c })));
        updated[rand.ri][rand.ci] = { value: correct, isError: false, isFixed: true, notes: [], isJustCorrected: true };
        setBoard(updated);
        setHintsLeft(hintsLeft - 1);
        setTimeout(() => setBoard(b => b.map(r => r.map(c => ({ ...c, isJustCorrected: false })))), 500);
        if (checkWin(updated)) { setIsWon(true); setIsActive(false); }
      }
    }
  };

  const handleErase = () => {
    if (selectedCell && !board[selectedCell.row][selectedCell.col].isFixed) {
      const updated = board.map(r => r.map(c => ({ ...c })));
      updated[selectedCell.row][selectedCell.col] = { value: 0, isError: false, isFixed: false, notes: [] };
      setBoard(updated);
    }
  };

  // --- RENDER ---
  if (gameState === 'menu') {
    return (
      <SafeAreaView style={[styles.menuContainer, isDarkMode && styles.darkContainer]}>
        <TouchableOpacity style={styles.themeToggleMenu} onPress={() => setIsDarkMode(!isDarkMode)}>
          <Text style={{ fontSize: 24 }}>{isDarkMode ? '☀️' : '🌙'}</Text>
        </TouchableOpacity>
        <Text style={[styles.mainTitle, isDarkMode && styles.darkText]}>SUDOKU MASTER</Text>
        <Text style={[styles.subTitle, isDarkMode && { color: '#aaa' }]}>Zihnini Özgür Bırak</Text>

        <TouchableOpacity style={[styles.menuButton, { backgroundColor: '#673ab7', marginBottom: 40 }]} onPress={() => startLevelGame(level)}>
          <Text style={styles.menuButtonText}>🚀 Kariyer: Seviye {level}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.menuButton, { backgroundColor: '#4caf50' }]} onPress={() => startFreeGame('easy')}>
          <Text style={styles.menuButtonText}>Kolay</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.menuButton, { backgroundColor: '#ff9800' }]} onPress={() => startFreeGame('medium')}>
          <Text style={styles.menuButtonText}>Orta</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.menuButton, { backgroundColor: '#f44336' }]} onPress={() => startFreeGame('hard')}>
          <Text style={styles.menuButtonText}>Zor</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, isDarkMode && styles.darkContainer]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <TouchableOpacity onPress={goBackToMenu}><Text style={styles.backText}>{"< Menü"}</Text></TouchableOpacity>
        <View style={styles.timerRow}>
          <Text style={[styles.timerText, isDarkMode && styles.darkTimerText]}>{formatTime(seconds)}</Text>
          <TouchableOpacity onPress={togglePause} style={{ marginLeft: 8 }}>
            <Text style={{ fontSize: 18 }}>{isPaused ? '▶️' : '⏸️'}</Text>
          </TouchableOpacity>
        </View>
        <Text style={[styles.mistakeText, isDarkMode && { color: '#ff6b6b' }]}>Hata: {mistakes}/3</Text>
        <TouchableOpacity onPress={() => setIsDarkMode(!isDarkMode)}><Text style={{ fontSize: 24 }}>{isDarkMode ? '☀️' : '🌙'}</Text></TouchableOpacity>
      </View>
      
      <View style={[styles.board, isDarkMode && styles.darkBoard]}>
        {board.map((row, ri) => (
          <View key={ri} style={styles.row}>
            {row.map((cell, ci) => {
              const isSelected = selectedCell?.row === ri && selectedCell?.col === ci;
              const isRelated = selectedCell && (ri === selectedCell.row || ci === selectedCell.col || (Math.floor(ri/3) === Math.floor(selectedCell.row/3) && Math.floor(ci/3) === Math.floor(selectedCell.col/3)));
              const isSame = selectedCell && board[selectedCell.row][selectedCell.col].value !== 0 && board[selectedCell.row][selectedCell.col].value === cell.value;
              return (
                <TouchableOpacity key={ci} style={[styles.cell, isDarkMode && styles.darkCell, (ci+1)%3===0 && ci!==8 && (isDarkMode?styles.darkBorderR:styles.borderR), (ri+1)%3===0 && ri!==8 && (isDarkMode?styles.darkBorderB:styles.borderB), isRelated && styles.relHighlight, isSame && styles.sameHighlight, isSelected && (isDarkMode?styles.darkSel:styles.sel), cell.isJustCorrected && {backgroundColor:'#4fc3f7'}]} onPress={() => handleCellPress(ri, ci)}>
                  {cell.value === 0 && cell.notes.length > 0 ? (
                    <View style={styles.notesContainer}>{[1,2,3,4,5,6,7,8,9].map(n => <Text key={n} style={[styles.noteText, isDarkMode && {color:'#aaa'}]}>{cell.notes.includes(n)?n:''}</Text>)}</View>
                  ) : (
                    <Text style={[styles.cellText, cell.isFixed ? (isDarkMode?styles.darkFixedT:styles.fixedT) : (isDarkMode?styles.darkUserT:styles.userT), cell.isError && styles.errorT]}>{cell.value || ''}</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
        {isPaused && <View style={[styles.pauseOverlay, isDarkMode && styles.darkPauseOverlay]}><Text style={[styles.pauseTitle, isDarkMode && styles.darkText]}>DURAKLATILDI</Text><TouchableOpacity style={styles.resumeBtn} onPress={togglePause}><Text style={styles.resumeBtnText}>DEVAM ET</Text></TouchableOpacity></View>}
      </View>

      <View style={styles.bottomContainer}>
        <View style={styles.controlsRow}>
          <TouchableOpacity style={[styles.actionBtn, {backgroundColor:'#7f8c8d'}]} onPress={handleErase}><Text style={styles.btnT}>⌫ Sil</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, {backgroundColor: isPencilMode ? '#3498db':'#95a5a6'}]} onPress={() => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setIsPencilMode(!isPencilMode); }}><Text style={styles.btnT}>✎ Not</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, {backgroundColor: hintsLeft>0 ? '#f1c40f':'#bdc3c7'}]} onPress={handleHint}><Text style={styles.btnT}>💡 İpucu({hintsLeft})</Text></TouchableOpacity>
        </View>
        <View style={styles.numPad}>{[1,2,3,4,5,6,7,8,9].map(n => <TouchableOpacity key={n} style={[styles.numBtn, isDarkMode && styles.darkNumBtn]} onPress={() => handleNumberPress(n)}><Text style={styles.numBtnT}>{n}</Text></TouchableOpacity>)}</View>
      </View>

      {(isWon || isGameOver) && (
        <View style={[styles.resOverlay, isDarkMode && styles.darkResOverlay, {borderColor: isWon ? '#4caf50' : '#e74c3c'}]}>
          <Text style={[styles.resTitle, {color: isWon ? '#4caf50' : '#e74c3c'}]}>{isWon ? 'TEBRİKLER!' : 'OYUN BİTTİ'}</Text>
          <Text style={[styles.resText, isDarkMode && styles.darkText]}>{isWon ? (isLevelMode ? `Seviye ${level} bitti!` : 'Çözüldü!') : '3 hata yaptınız.'}</Text>
          {isWon && isLevelMode ? <TouchableOpacity style={styles.nextBtn} onPress={handleNextLevel}><Text style={styles.btnT}>Sonraki Seviye 🚀</Text></TouchableOpacity> : <TouchableOpacity style={styles.nextBtn} onPress={goBackToMenu}><Text style={styles.btnT}>Menüye Dön</Text></TouchableOpacity>}
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafa', alignItems: 'center', paddingTop: Platform.OS==='ios'?10:30 },
  menuContainer: { flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  darkContainer: { backgroundColor: '#121212' },
  darkText: { color: '#fff' },
  themeToggleMenu: { position: 'absolute', top: 60, right: 25 },
  mainTitle: { fontSize: 40, fontWeight: 'bold', color: '#2c3e50', marginBottom: 5 },
  subTitle: { fontSize: 18, color: '#7f8c8d', marginBottom: 30 },
  menuButton: { width: 240, padding: 16, borderRadius: 30, alignItems: 'center', elevation: 4 },
  menuButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: BOARD_SIZE, marginBottom: 15 },
  backText: { fontSize: 16, color: '#3498db', fontWeight: 'bold' },
  mistakeText: { fontSize: 16, fontWeight: 'bold', color: '#e74c3c' },
  timerRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#e0e0e0', borderRadius: 15, paddingHorizontal: 10, paddingVertical: 4 },
  timerText: { fontSize: 16, fontWeight: '600', color: '#2c3e50' },
  darkTimerText: { color: '#ecf0f1' },
  board: { width: BOARD_SIZE, height: BOARD_SIZE, borderWidth: 2, borderColor: '#2c3e50', backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden', elevation: 10 },
  darkBoard: { backgroundColor: '#1e1e1e', borderColor: '#444' },
  row: { flexDirection: 'row' },
  cell: { width: CELL_SIZE, height: CELL_SIZE, borderWidth: 0.5, borderColor: '#e0e0e0', justifyContent: 'center', alignItems: 'center' },
  darkCell: { borderColor: '#333' },
  borderR: { borderRightWidth: 2, borderRightColor: '#2c3e50' },
  darkBorderR: { borderRightWidth: 2, borderRightColor: '#555' },
  borderB: { borderBottomWidth: 2, borderBottomColor: '#2c3e50' },
  darkBorderB: { borderBottomWidth: 2, borderBottomColor: '#555' },
  relHighlight: { backgroundColor: 'rgba(52, 152, 219, 0.08)' },
  sameHighlight: { backgroundColor: 'rgba(52, 152, 219, 0.2)' },
  sel: { backgroundColor: '#bbdefb' },
  darkSel: { backgroundColor: '#2c3e50' },
  cellText: { fontSize: CELL_SIZE*0.55, fontFamily: Platform.OS==='ios'?'Avenir Next':'sans-serif-light' },
  fixedT: { color: '#2c3e50', fontWeight: 'bold' },
  darkFixedT: { color: '#fff', fontWeight: 'bold' },
  userT: { color: '#3498db' },
  darkUserT: { color: '#64b5f6' },
  errorT: { color: '#e74c3c', fontWeight: 'bold' },
  notesContainer: { flexDirection: 'row', flexWrap: 'wrap', width: '100%', height: '100%', padding: 2 },
  noteText: { width: '33.3%', height: '33.3%', fontSize: CELL_SIZE*0.22, textAlign: 'center', color: '#7f8c8d' },
  bottomContainer: { flex: 1, justifyContent: 'flex-end', width: BOARD_SIZE, paddingBottom: 20 },
  controlsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  actionBtn: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 25 },
  btnT: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  numPad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  numBtn: { width: (BOARD_SIZE/5)-10, height: 55, backgroundColor: '#3498db', justifyContent: 'center', alignItems: 'center', borderRadius: 12 },
  darkNumBtn: { backgroundColor: '#1e88e5' },
  numBtnT: { fontSize: 26, color: '#fff', fontWeight: 'bold' },
  pauseOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.98)', justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  darkPauseOverlay: { backgroundColor: 'rgba(18,18,18,0.98)' },
  pauseTitle: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  resumeBtn: { backgroundColor: '#3498db', padding: 15, borderRadius: 25 },
  resumeBtnText: { color: '#fff', fontWeight: 'bold' },
  resOverlay: { position: 'absolute', top: '30%', width: BOARD_SIZE*0.85, backgroundColor: '#fff', padding: 25, borderRadius: 20, alignItems: 'center', elevation: 20, borderWidth: 3 },
  darkResOverlay: { backgroundColor: '#1e1e1e' },
  resTitle: { fontSize: 30, fontWeight: 'bold', marginBottom: 10 },
  resText: { fontSize: 18, marginBottom: 20 },
  nextBtn: { backgroundColor: '#3498db', padding: 14, borderRadius: 25 },
});

export default SudokuApp;