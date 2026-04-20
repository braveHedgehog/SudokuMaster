// --- App.js ---
import React, { useState, useEffect } from 'react';
import { 
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView, 
  StatusBar, LayoutAnimation, UIManager, Platform, Dimensions 
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { generatePuzzle, checkWin } from './utils';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const { width: screenWidth } = Dimensions.get('window');
// Tahtayı biraz daha zarif tutmak için paddingi artırdık
const BOARD_SIZE = screenWidth - 24; 
const CELL_SIZE = BOARD_SIZE / 9;

const SudokuApp = () => {
  const [gameState, setGameState] = useState('menu'); 
  const [board, setBoard] = useState([]);
  const [solvedBoard, setSolvedBoard] = useState([]);
  const [selectedCell, setSelectedCell] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  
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
    setIsActive(false); // Kronometreyi durdur
    setIsPaused(false); // Duraklatmayı iptal et
    setGameState('menu'); // Ana menü ekranına geç
  };

  const togglePause = () => {
    if (!isWon && !isGameOver) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsPaused(!isPaused);
    }
  };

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

  // --- ANA MENÜ ---
  if (gameState === 'menu') {
    return (
      <SafeAreaView style={[styles.menuContainer, isDarkMode && styles.darkMenuContainer]}>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <TouchableOpacity style={styles.themeToggleMenu} onPress={() => setIsDarkMode(!isDarkMode)}>
          <Text style={{ fontSize: 24 }}>{isDarkMode ? '☀️' : '🌙'}</Text>
        </TouchableOpacity>
        
        <View style={styles.menuTitleBox}>
          <Text style={[styles.mainTitle, isDarkMode && styles.darkMainTitle]}>SUDOKU MASTER</Text>
          <Text style={[styles.subTitle, isDarkMode && styles.darkSubTitle]}>Zeka & Strateji</Text>
        </View>

        <TouchableOpacity style={[styles.menuButton, styles.careerButton]} onPress={() => startLevelGame(level)}>
          <Text style={styles.menuButtonText}>🚀 Kariyer: Seviye {level}</Text>
        </TouchableOpacity>
        
        <View style={styles.divider} />
        
        <TouchableOpacity style={[styles.menuButton, styles.diffBtnEasy]} onPress={() => startFreeGame('easy')}>
          <Text style={styles.menuButtonText}>Kolay</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.menuButton, styles.diffBtnMedium]} onPress={() => startFreeGame('medium')}>
          <Text style={styles.menuButtonText}>Orta</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.menuButton, styles.diffBtnHard]} onPress={() => startFreeGame('hard')}>
          <Text style={styles.menuButtonText}>Zor</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // --- OYUN EKRANI ---
  return (
    <SafeAreaView style={[styles.container, isDarkMode && styles.darkContainer]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      
      {/* HEADER (Zarif ve Temiz Tasarım) */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity onPress={() => setGameState('menu')}>
            <Text style={[styles.backText, isDarkMode && styles.darkBackText]}>← Menü</Text>
          </TouchableOpacity>
          <View style={styles.headerTitleBox}>
            <Text style={[styles.headerTitle, isDarkMode && styles.darkHeaderTitle]}>SUDOKU MASTER</Text>
            {isLevelMode && <Text style={styles.headerSubTitle}>Kariyer: Seviye {level}</Text>}
          </View>
          <TouchableOpacity onPress={() => setIsDarkMode(!isDarkMode)}>
            <Text style={{ fontSize: 22 }}>{isDarkMode ? '☀️' : '🌙'}</Text>
          </TouchableOpacity>
        </View>
        
        <View style={[styles.statsRow, isDarkMode && styles.darkStatsRow]}>
          <Text style={[styles.mistakeText, isDarkMode && styles.darkMistakeText]}>Hata: {mistakes}/3</Text>
          <View style={styles.timerBox}>
            <Text style={[styles.timerText, isDarkMode && styles.darkTimerText]}>{formatTime(seconds)}</Text>
            <TouchableOpacity onPress={togglePause} style={styles.pauseBtn}>
              <Text style={{ fontSize: 16 }}>{isPaused ? '▶️' : '⏸️'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
      
      {/* SUDOKU TAHTASI */}
      <View style={styles.boardWrapper}>
        <View style={[styles.board, isDarkMode && styles.darkBoard]}>
          {board.map((row, ri) => (
            <View key={ri} style={styles.row}>
              {row.map((cell, ci) => {
                const isSelected = selectedCell?.row === ri && selectedCell?.col === ci;
                const isRelated = selectedCell && (ri === selectedCell.row || ci === selectedCell.col || (Math.floor(ri/3) === Math.floor(selectedCell.row/3) && Math.floor(ci/3) === Math.floor(selectedCell.col/3)));
                const isSame = selectedCell && board[selectedCell.row][selectedCell.col].value !== 0 && board[selectedCell.row][selectedCell.col].value === cell.value;
                
                return (
                  <TouchableOpacity 
                    key={ci} 
                    activeOpacity={0.8}
                    style={[
                      styles.cell, 
                      isDarkMode && styles.darkCell, 
                      (ci+1)%3===0 && ci!==8 && (isDarkMode ? styles.darkBorderR : styles.borderR), 
                      (ri+1)%3===0 && ri!==8 && (isDarkMode ? styles.darkBorderB : styles.borderB), 
                      isRelated && (isDarkMode ? styles.darkRelHighlight : styles.relHighlight), 
                      isSame && (isDarkMode ? styles.darkSameHighlight : styles.sameHighlight), 
                      isSelected && (isDarkMode ? styles.darkSel : styles.sel), 
                      cell.isJustCorrected && styles.flashHighlight
                    ]} 
                    onPress={() => handleCellPress(ri, ci)}
                  >
                    {cell.value === 0 && cell.notes.length > 0 ? (
                      <View style={styles.notesContainer}>
                        {[1,2,3,4,5,6,7,8,9].map(n => (
                          <Text key={n} style={[styles.noteText, isDarkMode && styles.darkNoteText]}>
                            {cell.notes.includes(n) ? n : ''}
                          </Text>
                        ))}
                      </View>
                    ) : (
                      <Text style={[
                        styles.cellText, 
                        cell.isFixed ? (isDarkMode ? styles.darkFixedT : styles.fixedT) : (isDarkMode ? styles.darkUserT : styles.userT), 
                        cell.isError && (isDarkMode ? styles.darkErrorT : styles.errorT)
                      ]}>
                        {cell.value || ''}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
          {/* DURAKLATMA OVERLAY */}
          {isPaused && (
            <View style={[styles.pauseOverlay, isDarkMode && styles.darkPauseOverlay]}>
              <Text style={[styles.pauseTitle, isDarkMode && styles.darkHeaderTitle]}>Oyun Duraklatıldı</Text>
              <TouchableOpacity style={styles.resumeBtn} onPress={togglePause}>
                <Text style={styles.resumeBtnText}>▶ Devam Et</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      {/* ALT KONTROLLER */}
      <View style={styles.bottomContainer}>
        <View style={styles.controlsRow}>
          <TouchableOpacity style={[styles.actionBtn, isDarkMode ? styles.darkActionBtn : styles.lightActionBtn]} onPress={handleErase}>
            <Text style={[styles.btnT, isDarkMode && styles.darkBtnT]}>⌫ Sil</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, isPencilMode ? styles.activePencilBtn : (isDarkMode ? styles.darkActionBtn : styles.lightActionBtn)]} onPress={() => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setIsPencilMode(!isPencilMode); }}>
            <Text style={[styles.btnT, isPencilMode ? styles.activePencilText : (isDarkMode && styles.darkBtnT)]}>✎ Not Al</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, hintsLeft > 0 ? styles.hintBtn : styles.disabledHintBtn]} onPress={handleHint}>
            <Text style={[styles.btnT, hintsLeft > 0 ? styles.hintBtnText : styles.disabledHintText]}>💡 İpucu ({hintsLeft})</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.numPad}>
          {[1,2,3,4,5,6,7,8,9].map(n => (
            <TouchableOpacity key={n} style={[styles.numBtn, isDarkMode && styles.darkNumBtn]} onPress={() => handleNumberPress(n)}>
              <Text style={[styles.numBtnT, isDarkMode && styles.darkNumBtnT]}>{n}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* KAZANMA/KAYBETME OVERLAY */}
      {(isWon || isGameOver) && (
        <View style={[styles.resOverlay, isDarkMode && styles.darkResOverlay]}>
          <Text style={[styles.resTitle, {color: isWon ? '#10B981' : '#EF4444'}]}>
            {isWon ? 'Mükemmel Çözüm!' : 'Oyun Bitti'}
          </Text>
          <Text style={[styles.resText, isDarkMode && styles.darkHeaderTitle]}>
            {isWon ? (isLevelMode ? `Seviye ${level} başarıyla tamamlandı.` : 'Bulmacayı hatasız çözdünüz.') : '3 hata sınırını aştınız.'}
          </Text>
          {isWon && isLevelMode ? (
             <TouchableOpacity style={styles.nextBtn} onPress={handleNextLevel}>
               <Text style={styles.nextBtnText}>Sonraki Seviye 🚀</Text>
             </TouchableOpacity>
          ) : (
             <TouchableOpacity style={styles.menuReturnBtn} onPress={goBackToMenu}>
               <Text style={styles.menuReturnText}>Menüye Dön</Text>
             </TouchableOpacity>
          )}
        </View>
      )}
    </SafeAreaView>
  );
};

// --- STİLLER (PREMIUM AESTHETIC) ---
const styles = StyleSheet.create({
  // Ana Konteynerlar (Slate Paleti)
  container: { flex: 1, backgroundColor: '#F8FAFC', alignItems: 'center', paddingTop: Platform.OS==='ios'? 10 : 40 },
  darkContainer: { backgroundColor: '#0F172A' },
  menuContainer: { flex: 1, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  darkMenuContainer: { backgroundColor: '#0F172A' },
  
  // Ana Menü Tipografisi
  themeToggleMenu: { position: 'absolute', top: 60, right: 30 },
  menuTitleBox: { alignItems: 'center', marginBottom: 50 },
  mainTitle: { fontSize: 36, fontWeight: '800', color: '#0F172A', letterSpacing: 1 },
  darkMainTitle: { color: '#F8FAFC' },
  subTitle: { fontSize: 16, color: '#64748B', fontWeight: '500', marginTop: 8, letterSpacing: 3, textTransform: 'uppercase' },
  darkSubTitle: { color: '#94A3B8' },
  
  // Ana Menü Butonları
  menuButton: { width: '100%', paddingVertical: 18, borderRadius: 16, alignItems: 'center', marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3 },
  careerButton: { backgroundColor: '#3B82F6' }, // Blue 500
  diffBtnEasy: { backgroundColor: '#10B981' }, // Emerald 500
  diffBtnMedium: { backgroundColor: '#F59E0B' }, // Amber 500
  diffBtnHard: { backgroundColor: '#EF4444' }, // Red 500
  menuButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', letterSpacing: 0.5 },
  divider: { height: 1, backgroundColor: '#E2E8F0', width: '60%', marginVertical: 20 },

  // Oyun Header (Zarif)
  header: { width: BOARD_SIZE, marginBottom: 20 },
  headerTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  backText: { fontSize: 16, color: '#64748B', fontWeight: '600' },
  darkBackText: { color: '#94A3B8' },
  headerTitleBox: { alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#0F172A', letterSpacing: 0.5 },
  darkHeaderTitle: { color: '#F8FAFC' },
  headerSubTitle: { fontSize: 13, color: '#3B82F6', fontWeight: '600', marginTop: 2 },
  
  // Stats (Hata ve Süre)
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F1F5F9', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
  darkStatsRow: { backgroundColor: '#1E293B' },
  mistakeText: { fontSize: 15, fontWeight: '700', color: '#EF4444' }, // Red 500
  darkMistakeText: { color: '#F87171' }, // Red 400
  timerBox: { flexDirection: 'row', alignItems: 'center' },
  timerText: { fontSize: 15, fontWeight: '700', color: '#334155', marginRight: 10 },
  darkTimerText: { color: '#CBD5E1' },
  pauseBtn: { padding: 4, backgroundColor: '#E2E8F0', borderRadius: 8 },

  // Board Tasarımı (Keskin ve Temiz)
  boardWrapper: { shadowColor: '#0F172A', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.05, shadowRadius: 15, elevation: 5 },
  board: { width: BOARD_SIZE, height: BOARD_SIZE, borderWidth: 2, borderColor: '#0F172A', backgroundColor: '#FFFFFF', borderRadius: 12, overflow: 'hidden' },
  darkBoard: { backgroundColor: '#1E293B', borderColor: '#000000' },
  row: { flexDirection: 'row' },
  cell: { width: CELL_SIZE, height: CELL_SIZE, borderWidth: 0.5, borderColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' },
  darkCell: { borderColor: '#334155' },
  
  // 3x3 Kalın Sınırlar
  borderR: { borderRightWidth: 2, borderRightColor: '#0F172A' },
  darkBorderR: { borderRightWidth: 2, borderRightColor: '#000000' },
  borderB: { borderBottomWidth: 2, borderBottomColor: '#0F172A' },
  darkBorderB: { borderBottomWidth: 2, borderBottomColor: '#000000' },
  
  // Highlight Renkleri (Premium Soft)
  relHighlight: { backgroundColor: '#F1F5F9' }, // Slate 100
  darkRelHighlight: { backgroundColor: 'rgba(51, 65, 85, 0.4)' }, // Slate 700 alpha
  sameHighlight: { backgroundColor: '#E0F2FE' }, // Sky 100
  darkSameHighlight: { backgroundColor: 'rgba(56, 189, 248, 0.15)' }, // Sky 400 alpha
  sel: { backgroundColor: '#BAE6FD' }, // Sky 200
  darkSel: { backgroundColor: 'rgba(56, 189, 248, 0.3)' }, // Sky 400 higher alpha
  flashHighlight: { backgroundColor: '#60A5FA' }, // Blue 400

  // Tipografi (Hücre İçi)
  cellText: { fontSize: CELL_SIZE * 0.55, fontFamily: Platform.OS === 'ios' ? 'Avenir Next' : 'sans-serif' },
  fixedT: { color: '#0F172A', fontWeight: '700' }, // Slate 900 Bold
  darkFixedT: { color: '#F8FAFC', fontWeight: '700' }, // Slate 50 Bold
  userT: { color: '#2563EB', fontWeight: '500' }, // Blue 600 Medium
  darkUserT: { color: '#60A5FA', fontWeight: '500' }, // Blue 400 Medium
  errorT: { color: '#EF4444', fontWeight: '700' }, // Red 500 Bold
  darkErrorT: { color: '#F87171', fontWeight: '700' }, // Red 400 Bold

  // Not Alma Tipografisi
  notesContainer: { flexDirection: 'row', flexWrap: 'wrap', width: '100%', height: '100%', padding: 2 },
  noteText: { width: '33.3%', height: '33.3%', fontSize: CELL_SIZE * 0.24, textAlign: 'center', color: '#94A3B8', fontWeight: '500' },
  darkNoteText: { color: '#64748B' },

  // Alt Kontroller
  bottomContainer: { flex: 1, justifyContent: 'flex-end', width: BOARD_SIZE, paddingBottom: Platform.OS === 'ios' ? 20 : 30 },
  controlsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  actionBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginHorizontal: 4 },
  lightActionBtn: { backgroundColor: '#F1F5F9' },
  darkActionBtn: { backgroundColor: '#1E293B' },
  activePencilBtn: { backgroundColor: '#3B82F6' },
  activePencilText: { color: '#FFFFFF' },
  hintBtn: { backgroundColor: '#F59E0B' },
  disabledHintBtn: { backgroundColor: '#E2E8F0' },
  btnT: { color: '#475569', fontWeight: '700', fontSize: 14 },
  darkBtnT: { color: '#CBD5E1' },
  hintBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  disabledHintText: { color: '#94A3B8', fontWeight: '700', fontSize: 14 },

  // Numpad Tasarımı
  numPad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  numBtn: { width: (BOARD_SIZE / 5) - 10, height: 60, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', borderRadius: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  darkNumBtn: { backgroundColor: '#1E293B', shadowOpacity: 0.2 },
  numBtnT: { fontSize: 28, color: '#0F172A', fontWeight: '600' },
  darkNumBtnT: { color: '#F8FAFC' },

  // Overlays
  pauseOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(248, 250, 252, 0.95)', justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  darkPauseOverlay: { backgroundColor: 'rgba(15, 23, 42, 0.95)' },
  pauseTitle: { fontSize: 24, fontWeight: '800', color: '#0F172A', marginBottom: 24 },
  resumeBtn: { backgroundColor: '#3B82F6', paddingVertical: 16, paddingHorizontal: 32, borderRadius: 30, shadowColor: '#3B82F6', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  resumeBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },

  resOverlay: { position: 'absolute', top: '25%', width: BOARD_SIZE * 0.9, backgroundColor: '#FFFFFF', padding: 32, borderRadius: 24, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 20 }, shadowOpacity: 0.15, shadowRadius: 30, elevation: 20 },
  darkResOverlay: { backgroundColor: '#1E293B' },
  resTitle: { fontSize: 28, fontWeight: '800', marginBottom: 12 },
  resText: { fontSize: 16, color: '#475569', textAlign: 'center', marginBottom: 24, lineHeight: 24 },
  nextBtn: { backgroundColor: '#10B981', width: '100%', paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  nextBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  menuReturnBtn: { backgroundColor: '#F1F5F9', width: '100%', paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  menuReturnText: { color: '#475569', fontWeight: '700', fontSize: 16 },
});

export default SudokuApp;