// --- App.js ---
import React, { useState, useEffect } from 'react';
import { 
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView, 
  StatusBar, LayoutAnimation, UIManager, Platform, Dimensions 
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BootSplash from "react-native-bootsplash";
import { generatePuzzle, checkWin } from './util';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const { width: screenWidth } = Dimensions.get('window');
const BOARD_SIZE = screenWidth - 24; 
const CELL_SIZE = BOARD_SIZE / 9;

const SudokuApp = () => {
  const [gameState, setGameState] = useState('menu'); 
  const [board, setBoard] = useState([]);
  const [solvedBoard, setSolvedBoard] = useState([]);
  const [selectedCell, setSelectedCell] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  
  const [isLevelMode, setIsLevelMode] = useState(false);
  const [isDailyMode, setIsDailyMode] = useState(false);
  const [difficulty, setDifficulty] = useState('medium');

  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [hintsLeft, setHintsLeft] = useState(2);
  const [stats, setStats] = useState({
    totalGames: 0, totalWins: 0, totalScore: 0,
    bestTimes: { easy: null, medium: null, hard: null }
  });

  const [isActive, setIsActive] = useState(false);
  const [isWon, setIsWon] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true); // Varsayılanı Dark Mode yapabilirsin
  const [isPencilMode, setIsPencilMode] = useState(false);

  // --- VERİ YÜKLEME VE SPLASH KAPANIŞI ---
  useEffect(() => {
    const loadAllData = async () => {
      try {
        const savedLvl = await AsyncStorage.getItem('@sudoku_level');
        if (savedLvl) setLevel(parseInt(savedLvl));
        const savedStats = await AsyncStorage.getItem('@sudoku_stats');
        if (savedStats) setStats(JSON.parse(savedStats));
      } catch (e) { 
        console.error(e); 
      } finally {
        BootSplash.hide({ fade: true });
      }
    };
    loadAllData();
  }, []);

  useEffect(() => {
    let interval = null;
    if (isActive && !isPaused) interval = setInterval(() => setSeconds(s => s + 1), 1000);
    else clearInterval(interval);
    return () => clearInterval(interval);
  }, [isActive, isPaused]);

  // --- YARDIMCI FONKSİYONLAR ---
  const formatTime = (totalSeconds) => {
    if (totalSeconds === null) return "--:--";
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const updateStats = async (won, diff, time, earnedScore) => {
    let newStats = { ...stats };
    newStats.totalGames += 1;
    if (won) {
      newStats.totalWins += 1;
      newStats.totalScore += earnedScore;
      if (diff !== 'level' && diff !== 'daily') {
        const currentBest = newStats.bestTimes[diff];
        if (currentBest === null || time < currentBest) newStats.bestTimes[diff] = time;
      }
    }
    setStats(newStats);
    await AsyncStorage.setItem('@sudoku_stats', JSON.stringify(newStats));
  };

  // --- KONTROL FONKSİYONLARI ---
  const togglePause = () => {
    if (!isWon && !isGameOver) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsPaused(!isPaused);
    }
  };

  const handleCellPress = (row, col) => {
    if (!isWon && !isGameOver && !isPaused) setSelectedCell({ row, col });
  };

  const handleErase = () => {
    if (selectedCell && !board[selectedCell.row][selectedCell.col].isFixed && !isPaused && !isWon && !isGameOver) {
      const updated = board.map(r => r.map(c => ({ ...c })));
      updated[selectedCell.row][selectedCell.col] = { value: 0, isError: false, isFixed: false, notes: [] };
      setBoard(updated);
    }
  };

  const goBackToMenu = () => {
    setIsActive(false);
    setIsPaused(false);
    setGameState('menu');
  };

  const handleNextLevel = async () => {
    const n = level + 1;
    setLevel(n);
    await AsyncStorage.setItem('@sudoku_level', n.toString());
    startLevelGame(n);
  };

  // --- OYUN BAŞLATMA ---
  const initGame = (emptyCount, seed = null) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const { puzzle, solution } = generatePuzzle(emptyCount, seed);
    setBoard(puzzle); setSolvedBoard(solution); setSelectedCell(null);
    setSeconds(0); setScore(0); setMistakes(0); setHintsLeft(2);
    setIsPaused(false); setIsWon(false); setIsGameOver(false); setIsActive(true);
    setGameState('playing');
  };

  const startLevelGame = (currentLvl) => {
    setIsLevelMode(true); setIsDailyMode(false); setDifficulty('level');
    initGame(Math.min(25 + (currentLvl * 2), 64));
  };

  const startFreeGame = (diff) => {
    setIsLevelMode(false); setIsDailyMode(false); setDifficulty(diff);
    const counts = { easy: 30, medium: 45, hard: 58 };
    initGame(counts[diff]);
  };

  const startDailyChallenge = () => {
    setIsLevelMode(false); setIsDailyMode(true); setDifficulty('daily');
    const todaySeed = parseInt(new Date().toISOString().slice(0, 10).replace(/-/g, ""));
    initGame(48, todaySeed);
  };

  // --- OYNANIŞ ---
  const calculatePoints = (row, col) => {
    let emptyRelated = 0;
    for (let i = 0; i < 9; i++) {
        if (board[row][i].value === 0) emptyRelated++;
        if (board[i][col].value === 0) emptyRelated++;
    }
    return 10 + (emptyRelated * 5); 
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

    if (num === solvedBoard[row][col]) {
      const earned = calculatePoints(row, col);
      setScore(s => s + earned);
      updatedBoard[row][col] = { value: num, isError: false, isFixed: true, notes: [], isJustCorrected: true };
      setBoard(updatedBoard);
      setTimeout(() => setBoard(b => b.map(r => r.map(c => ({ ...c, isJustCorrected: false })))), 500);

      if (checkWin(updatedBoard)) {
        setIsWon(true); setIsActive(false);
        updateStats(true, difficulty, seconds, score + earned);
      }
    } else {
      updatedBoard[row][col] = { ...updatedBoard[row][col], value: num, isError: true };
      setBoard(updatedBoard);
      setMistakes(m => {
        const nextM = m + 1;
        if (nextM >= 3) { setIsGameOver(true); setIsActive(false); updateStats(false, difficulty, seconds, score); }
        return nextM;
      });
    }
  };

  const getNumberCounts = () => {
    const c = {1:0, 2:0, 3:0, 4:0, 5:0, 6:0, 7:0, 8:0, 9:0};
    board.forEach(r => r.forEach(cell => { if (cell.value && !cell.isError) c[cell.value]++; }));
    return c;
  };

  // --- RENDER MENU ---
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

        <TouchableOpacity style={[styles.menuButton, {backgroundColor: '#3B82F6'}]} onPress={() => startLevelGame(level)}>
          <Text style={styles.menuButtonText}>🚀 Kariyer: Seviye {level}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.menuButton, {backgroundColor: '#F59E0B'}]} onPress={startDailyChallenge}>
          <Text style={styles.menuButtonText}>📅 Günlük Yarışma</Text>
        </TouchableOpacity>

        <View style={styles.divider} />

        <View style={styles.freePlayRow}>
            <TouchableOpacity style={[styles.smallBtn, {backgroundColor: '#10B981'}]} onPress={() => startFreeGame('easy')}><Text style={styles.btnT_W}>Kolay</Text></TouchableOpacity>
            <TouchableOpacity style={[styles.smallBtn, {backgroundColor: '#6366F1'}]} onPress={() => startFreeGame('medium')}><Text style={styles.btnT_W}>Orta</Text></TouchableOpacity>
            <TouchableOpacity style={[styles.smallBtn, {backgroundColor: '#EF4444'}]} onPress={() => startFreeGame('hard')}><Text style={styles.btnT_W}>Zor</Text></TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.statsEntryBtn} onPress={() => setGameState('stats')}>
          <Text style={styles.statsEntryText}>📊 İstatistikler ve Başarılar</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // --- RENDER STATS ---
  if (gameState === 'stats') {
    return (
        <SafeAreaView style={[styles.menuContainer, isDarkMode && styles.darkMenuContainer]}>
            <Text style={[styles.mainTitle, isDarkMode && styles.darkMainTitle, {fontSize: 28, marginBottom: 30}]}>İSTATİSTİKLER</Text>
            
            <View style={[styles.statsCard, isDarkMode && styles.darkStatsCard]}>
                <View style={styles.statItem}><Text style={[styles.statLabel, isDarkMode && styles.darkStatLabel]}>Toplam Oyun</Text><Text style={[styles.statValue, isDarkMode && styles.darkStatValue]}>{stats.totalGames}</Text></View>
                <View style={styles.statItem}><Text style={[styles.statLabel, isDarkMode && styles.darkStatLabel]}>Kazanma Oranı</Text><Text style={[styles.statValue, isDarkMode && styles.darkStatValue]}>%{stats.totalGames > 0 ? Math.round((stats.totalWins / stats.totalGames) * 100) : 0}</Text></View>
                <View style={styles.statItem}><Text style={[styles.statLabel, isDarkMode && styles.darkStatLabel]}>Toplam Puan</Text><Text style={[styles.statValue, isDarkMode && styles.darkStatValue]}>{stats.totalScore.toLocaleString()}</Text></View>
            </View>

            <Text style={[styles.subTitle, isDarkMode && styles.darkSubTitle, {marginTop: 20, marginBottom: 10}]}>En İyi Süreler</Text>
            <View style={[styles.statsCard, isDarkMode && styles.darkStatsCard]}>
                <View style={styles.statItem}><Text style={[styles.statLabel, isDarkMode && styles.darkStatLabel]}>Kolay</Text><Text style={[styles.statValue, isDarkMode && styles.darkStatValue]}>{formatTime(stats.bestTimes.easy)}</Text></View>
                <View style={styles.statItem}><Text style={[styles.statLabel, isDarkMode && styles.darkStatLabel]}>Orta</Text><Text style={[styles.statValue, isDarkMode && styles.darkStatValue]}>{formatTime(stats.bestTimes.medium)}</Text></View>
                <View style={styles.statItem}><Text style={[styles.statLabel, isDarkMode && styles.darkStatLabel]}>Zor</Text><Text style={[styles.statValue, isDarkMode && styles.darkStatValue]}>{formatTime(stats.bestTimes.hard)}</Text></View>
            </View>

            <TouchableOpacity style={[styles.menuButton, {backgroundColor: '#64748B', marginTop: 40}]} onPress={() => setGameState('menu')}>
                <Text style={styles.menuButtonText}>Ana Menüye Dön</Text>
            </TouchableOpacity>
        </SafeAreaView>
    );
  }

  // --- RENDER GAME ---
  const numCounts = getNumberCounts();

  return (
    <SafeAreaView style={[styles.container, isDarkMode && styles.darkContainer]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity onPress={goBackToMenu}><Text style={[styles.backText, isDarkMode && styles.darkBackText]}>← Menü</Text></TouchableOpacity>
          <View style={styles.headerTitleBox}>
            <Text style={[styles.headerTitle, isDarkMode && styles.darkHeaderTitle]}>{isDailyMode ? "GÜNLÜK YARIŞMA" : "SUDOKU MASTER"}</Text>
            {isLevelMode && <Text style={styles.headerSubTitle}>Seviye {level}</Text>}
          </View>
          <TouchableOpacity onPress={() => setIsDarkMode(!isDarkMode)}><Text style={{ fontSize: 22 }}>{isDarkMode ? '☀️' : '🌙'}</Text></TouchableOpacity>
        </View>
        <View style={[styles.statsRow, isDarkMode && styles.darkStatsRow]}>
          <Text style={[styles.mistakeText, isDarkMode && styles.darkMistakeText]}>Hata: {mistakes}/3</Text>
          <View style={styles.scoreBox}><Text style={styles.scoreTitle}>SKOR</Text><Text style={styles.scoreValue}>{score}</Text></View>
          <View style={styles.timerBox}>
            <Text style={[styles.timerText, isDarkMode && styles.darkTimerText]}>{formatTime(seconds)}</Text>
            <TouchableOpacity onPress={togglePause} style={styles.pauseBtn}><Text>{isPaused ? '▶️' : '⏸️'}</Text></TouchableOpacity>
          </View>
        </View>
      </View>
      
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
                      cell.isJustCorrected && (isDarkMode ? styles.darkFlashHighlight : styles.flashHighlight)
                    ]} 
                    onPress={() => handleCellPress(ri, ci)}
                  >
                    {cell.value === 0 && cell.notes.length > 0 ? (
                      <View style={styles.notesContainer}>{[1,2,3,4,5,6,7,8,9].map(n => <Text key={n} style={[styles.noteText, isDarkMode && styles.darkNoteText]}>{cell.notes.includes(n)?n:''}</Text>)}</View>
                    ) : (
                      <Text style={[styles.cellText, cell.isFixed ? (isDarkMode?styles.darkFixedT:styles.fixedT) : (isDarkMode?styles.darkUserT:styles.userT), cell.isError && (isDarkMode?styles.darkErrorT:styles.errorT)]}>{cell.value || ''}</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
          {isPaused && <View style={[styles.pauseOverlay, isDarkMode && styles.darkPauseOverlay]}><Text style={[styles.pauseTitle, isDarkMode && styles.darkHeaderTitle]}>Duraklatıldı</Text><TouchableOpacity style={styles.resumeBtn} onPress={togglePause}><Text style={styles.resumeBtnText}>▶ Devam Et</Text></TouchableOpacity></View>}
        </View>
      </View>

      <View style={styles.bottomContainer}>
        <View style={styles.controlsRow}>
          <TouchableOpacity style={[styles.actionBtn, isDarkMode ? styles.darkActionBtn : styles.lightActionBtn]} onPress={handleErase}><Text style={[styles.btnT, isDarkMode && styles.darkBtnT]}>⌫ Sil</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, isPencilMode ? styles.activePencilBtn : (isDarkMode ? styles.darkActionBtn : styles.lightActionBtn)]} onPress={() => setIsPencilMode(!isPencilMode)}><Text style={isPencilMode ? styles.activePencilText : (isDarkMode ? styles.darkBtnT : styles.btnT)}>✎ Notlar</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, hintsLeft > 0 ? styles.hintBtn : (isDarkMode ? styles.darkActionBtn : {backgroundColor: '#E2E8F0'})]} onPress={() => !isPaused && !isWon && (async () => {
              let empties = [];
              board.forEach((r, ri) => r.forEach((c, ci) => { if (c.value === 0) empties.push({ ri, ci }); }));
              if (hintsLeft > 0 && empties.length > 0) {
                const rand = empties[Math.floor(Math.random() * empties.length)];
                const correct = solvedBoard[rand.ri][rand.ci];
                const updated = board.map(r => r.map(c => ({ ...c })));
                updated[rand.ri][rand.ci] = { value: correct, isError: false, isFixed: true, notes: [], isJustCorrected: true };
                setBoard(updated);
                setHintsLeft(hintsLeft - 1);
                setTimeout(() => setBoard(b => b.map(r => r.map(c => ({ ...c, isJustCorrected: false })))), 500);
                if (checkWin(updated)) { setIsWon(true); setIsActive(false); updateStats(true, difficulty, seconds, score); }
              }
          })()}><Text style={hintsLeft > 0 ? {color: '#fff', fontWeight: 'bold'} : (isDarkMode ? styles.darkBtnT : {color: '#94A3B8'})}>💡 İpucu({hintsLeft})</Text></TouchableOpacity>
        </View>
        <View style={styles.numPad}>
          {[1,2,3,4,5,6,7,8,9].map(n => {
            const completed = numCounts[n] >= 9;
            return (
              <TouchableOpacity key={n} style={[styles.numBtn, isDarkMode && styles.darkNumBtn, completed && {opacity: 0.15}]} onPress={() => !completed && handleNumberPress(n)}>
                <Text style={[styles.numBtnT, isDarkMode && styles.darkNumBtnT]}>{n}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {(isWon || isGameOver) && (
        <View style={[styles.resOverlay, isDarkMode && styles.darkResOverlay]}>
          <Text style={[styles.resTitle, {color: isWon ? '#10B981' : '#EF4444'}]}>{isWon ? 'TEBRİKLER!' : 'OYUN BİTTİ'}</Text>
          <Text style={[styles.resText, isDarkMode && styles.darkHeaderTitle]}>{isWon ? `Skorunuz: ${score}` : '3 hata yaptınız.'}</Text>
          {isWon && isLevelMode ? <TouchableOpacity style={styles.nextBtn} onPress={handleNextLevel}><Text style={styles.nextBtnText}>Sonraki Seviye 🚀</Text></TouchableOpacity> : <TouchableOpacity style={styles.menuReturnBtn} onPress={goBackToMenu}><Text style={styles.menuReturnText}>Menüye Dön</Text></TouchableOpacity>}
        </View>
      )}
    </SafeAreaView>
  );
};

// --- STİLLER VE KUSURSUZ DARK MODE RENKLERİ ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', alignItems: 'center', paddingTop: Platform.OS === 'ios' ? 10 : 40 },
  darkContainer: { backgroundColor: '#0F172A' },
  menuContainer: { flex: 1, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', padding: 20 },
  darkMenuContainer: { backgroundColor: '#0F172A' },
  themeToggleMenu: { position: 'absolute', top: 60, right: 30 },
  menuTitleBox: { alignItems: 'center', marginBottom: 40 },
  mainTitle: { fontSize: 36, fontWeight: '800', color: '#0F172A' },
  darkMainTitle: { color: '#F8FAFC' },
  subTitle: { fontSize: 14, color: '#64748B', letterSpacing: 2, textTransform: 'uppercase' },
  darkSubTitle: { color: '#94A3B8' },
  menuButton: { width: '100%', padding: 18, borderRadius: 16, alignItems: 'center', marginBottom: 12 },
  menuButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  divider: { height: 1, backgroundColor: '#E2E8F0', width: '80%', marginVertical: 20 },
  freePlayRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 20 },
  smallBtn: { flex: 1, padding: 15, borderRadius: 12, marginHorizontal: 5, alignItems: 'center' },
  btnT_W: { color: '#fff', fontWeight: 'bold' },
  statsEntryBtn: { marginTop: 20 },
  statsEntryText: { color: '#3B82F6', fontWeight: 'bold', fontSize: 16 },
  
  statsCard: { backgroundColor: '#F1F5F9', width: '100%', padding: 20, borderRadius: 20 },
  darkStatsCard: { backgroundColor: '#1E293B' },
  statItem: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  statLabel: { color: '#64748B', fontWeight: '600' },
  darkStatLabel: { color: '#94A3B8' },
  statValue: { color: '#0F172A', fontWeight: '800' },
  darkStatValue: { color: '#F8FAFC' },

  header: { width: BOARD_SIZE, marginBottom: 15 },
  headerTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  backText: { fontSize: 16, color: '#64748B', fontWeight: 'bold' },
  darkBackText: { color: '#94A3B8' },
  headerTitleBox: { alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  darkHeaderTitle: { color: '#F8FAFC' },
  headerSubTitle: { fontSize: 12, color: '#3B82F6', fontWeight: 'bold', textAlign: 'center' },
  
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F1F5F9', padding: 12, borderRadius: 12 },
  darkStatsRow: { backgroundColor: '#1E293B' },
  mistakeText: { color: '#EF4444', fontWeight: 'bold' },
  darkMistakeText: { color: '#F87171' },
  scoreBox: { alignItems: 'center' },
  scoreTitle: { fontSize: 8, color: '#64748B', fontWeight: 'bold' },
  scoreValue: { fontSize: 16, fontWeight: '800', color: '#3B82F6' },
  timerBox: { flexDirection: 'row', alignItems: 'center' },
  timerText: { fontWeight: 'bold', marginRight: 8, color: '#0F172A' },
  darkTimerText: { color: '#F8FAFC' },
  pauseBtn: { padding: 4, backgroundColor: '#E2E8F0', borderRadius: 8 },

  boardWrapper: { elevation: 5, shadowColor: '#000', shadowOffset: {width:0, height:4}, shadowOpacity: 0.1, shadowRadius: 10 },
  board: { width: BOARD_SIZE, height: BOARD_SIZE, borderWidth: 2, borderColor: '#0F172A', backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden' },
  darkBoard: { backgroundColor: '#1E293B', borderColor: '#020617' },
  row: { flexDirection: 'row' },
  cell: { width: CELL_SIZE, height: CELL_SIZE, borderWidth: 0.5, borderColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' },
  darkCell: { borderColor: '#334155' },
  borderR: { borderRightWidth: 2, borderRightColor: '#0F172A' },
  darkBorderR: { borderRightWidth: 2, borderRightColor: '#020617' },
  borderB: { borderBottomWidth: 2, borderBottomColor: '#0F172A' },
  darkBorderB: { borderBottomWidth: 2, borderBottomColor: '#020617' },

  /* --- KUSURSUZ DARK MODE VURGULARI --- */
  relHighlight: { backgroundColor: '#F1F5F9' },
  darkRelHighlight: { backgroundColor: '#334155' }, // Çok soft bir gri/mavi
  sameHighlight: { backgroundColor: '#E0F2FE' },
  darkSameHighlight: { backgroundColor: '#312E81' }, // İndigo (Göz yormaz, beyaz yazıyı net gösterir)
  sel: { backgroundColor: '#BAE6FD' },
  darkSel: { backgroundColor: '#1E3A8A' }, // Koyu Safir Mavi (Seçili olduğunu net belli eder)
  flashHighlight: { backgroundColor: '#60A5FA' },
  darkFlashHighlight: { backgroundColor: '#059669' }, // Doğru bilince yeşil parlama
  /* ------------------------------------ */

  cellText: { fontSize: CELL_SIZE * 0.55, fontWeight: 'bold', fontFamily: Platform.OS === 'ios' ? 'Avenir Next' : 'sans-serif' },
  fixedT: { color: '#0F172A' },
  darkFixedT: { color: '#F8FAFC' },
  userT: { color: '#2563EB' },
  darkUserT: { color: '#60A5FA' },
  errorT: { color: '#EF4444' },
  darkErrorT: { color: '#F87171' },

  notesContainer: { flexDirection: 'row', flexWrap: 'wrap', width: '100%', height: '100%', padding: 2 },
  noteText: { width: '33.3%', height: '33.3%', fontSize: CELL_SIZE * 0.24, textAlign: 'center', color: '#94A3B8', fontWeight: '500' },
  darkNoteText: { color: '#64748B' },

  bottomContainer: { flex: 1, justifyContent: 'flex-end', width: BOARD_SIZE, paddingBottom: Platform.OS === 'ios' ? 20 : 30 },
  controlsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  actionBtn: { flex: 1, padding: 14, borderRadius: 12, marginHorizontal: 4, alignItems: 'center' },
  lightActionBtn: { backgroundColor: '#F1F5F9' },
  darkActionBtn: { backgroundColor: '#1E293B' },
  activePencilBtn: { backgroundColor: '#3B82F6' },
  activePencilText: { color: '#fff', fontWeight: 'bold' },
  hintBtn: { backgroundColor: '#F59E0B' },
  btnT: { color: '#475569', fontWeight: 'bold' },
  darkBtnT: { color: '#94A3B8' },

  numPad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  numBtn: { width: (BOARD_SIZE / 5) - 10, height: 60, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', borderRadius: 16, elevation: 2 },
  darkNumBtn: { backgroundColor: '#1E293B' },
  numBtnT: { fontSize: 28, fontWeight: '600', color: '#0F172A' },
  darkNumBtnT: { color: '#F8FAFC' },

  pauseOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(248,250,252,0.95)', justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  darkPauseOverlay: { backgroundColor: 'rgba(15,23,42,0.95)' },
  pauseTitle: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  resumeBtn: { backgroundColor: '#3B82F6', paddingVertical: 16, paddingHorizontal: 32, borderRadius: 30 },
  resumeBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

  resOverlay: { position: 'absolute', top: '25%', width: BOARD_SIZE * 0.9, backgroundColor: '#fff', padding: 32, borderRadius: 24, alignItems: 'center', elevation: 20 },
  darkResOverlay: { backgroundColor: '#1E293B' },
  resTitle: { fontSize: 28, fontWeight: '800', marginBottom: 12 },
  resText: { fontSize: 16, marginBottom: 24, textAlign: 'center' },
  nextBtn: { backgroundColor: '#10B981', padding: 16, borderRadius: 16, width: '100%', alignItems: 'center' },
  nextBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  menuReturnBtn: { backgroundColor: '#F1F5F9', padding: 16, borderRadius: 16, width: '100%', alignItems: 'center' },
  menuReturnText: { color: '#475569', fontWeight: 'bold', fontSize: 16 },
});

export default SudokuApp;