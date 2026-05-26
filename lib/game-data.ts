import { db } from './firebase';
import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  addDoc,
  query,
  orderBy,
  limit,
  writeBatch,
  onSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import type { Language } from './translations';

export interface Word {
  id: string;
  german: string;
  topic: string;
  classLevel: string;
  translations: Record<Language, string>;
}

export interface Topic {
  id: string;
  icon: string;
  names: Record<Language, string>;
}

export interface LeaderboardEntry {
  id: string;
  nickname: string;
  classLevel: string;
  language: Language;
  points: number;
  errors: number;
  time: number;
  date: string;
  topic: string;
}

export interface Player {
  id: string;
  nickname: string;
  gamesPlayed: number;
  lastPlayed: string;
  totalPoints: number;
  totalErrors: number;
}

export interface GameState {
  nickname: string;
  language: Language;
  classLevel: string;
  topic: string;
  points: number;
  errors: number;
  streak: number;
  maxStreak: number;
  currentWordIndex: number;
  words: Word[];
  startTime: number;
  answers: { wordId: string; correct: boolean; time: number }[];
}

// Collection names
const COLLECTIONS = {
  WORDS: 'words',
  TOPICS: 'topics',
  LEADERBOARD: 'leaderboard',
  PLAYERS: 'players',
  CLASSES: 'classes',
};

export const defaultTopics: Topic[] = [
  { id: 'hobby', icon: '⚽', names: { ru: 'Хобби', uk: 'Хобі', en: 'Hobby', fr: 'Loisirs', sq: 'Hobi', hi: 'शौक', ar: 'هوايات', az: 'Hobbi' } },
  { id: 'time', icon: '🕒', names: { ru: 'Время', uk: 'Час', en: 'Time', fr: 'Temps', sq: 'Koha', hi: 'समय', ar: 'الوقت', az: 'Vaxt' } },
  { id: 'transport', icon: '🚆', names: { ru: 'Транспорт', uk: 'Транспорт', en: 'Transport', fr: 'Transport', sq: 'Transport', hi: 'परिवहन', ar: 'النقل', az: 'Nəqliyyat' } },
  { id: 'home', icon: '🏠', names: { ru: 'Дом', uk: 'Дім', en: 'Home', fr: 'Maison', sq: 'Shtëpia', hi: 'घर', ar: 'البيت', az: 'Ev' } },
  { id: 'communication', icon: '📞', names: { ru: 'Общение', uk: 'Спілкування', en: 'Communication', fr: 'Communication', sq: 'Komunikimi', hi: 'संचार', ar: 'التواصل', az: 'Ünsiyyət' } },
  { id: 'shopping', icon: '🛒', names: { ru: 'Покупки', uk: 'Покупки', en: 'Shopping', fr: 'Achats', sq: 'Blerje', hi: 'खरीदारी', ar: 'التسوق', az: 'Alış-veriş' } },
  { id: 'school', icon: '🎓', names: { ru: 'Школа', uk: 'Школа', en: 'School', fr: 'École', sq: 'Shkolla', hi: 'स्कूल', ar: 'المدرسة', az: 'Məktəb' } },
  { id: 'food', icon: '🍎', names: { ru: 'Еда', uk: 'Їжа', en: 'Food', fr: 'Nourriture', sq: 'Ushqimi', hi: 'भोजन', ar: 'الطعام', az: 'Yemək' } },
  { id: 'travel', icon: '🌍', names: { ru: 'Путешествия', uk: 'Подорожі', en: 'Travel', fr: 'Voyage', sq: 'Udhëtimi', hi: 'यात्रा', ar: 'السفر', az: 'Səyahət' } },
];

export const defaultWords: Word[] = [
  {
    id: '1',
    german: 'spielen',
    topic: 'hobby',
    classLevel: '5',
    translations: { ru: 'играть', uk: 'грати', en: 'to play', fr: 'jouer', sq: 'luaj', hi: 'खेलना', ar: 'يلعب', az: 'oynamaq' }
  },
  {
    id: '2',
    german: 'die Schule',
    topic: 'school',
    classLevel: '5',
    translations: { ru: 'школа', uk: 'школа', en: 'school', fr: 'école', sq: 'shkolla', hi: 'स्कूल', ar: 'المدرسة', az: 'məktəb' }
  },
  {
    id: '3',
    german: 'essen',
    topic: 'food',
    classLevel: '5',
    translations: { ru: 'есть, кушать', uk: 'їсти', en: 'to eat', fr: 'manger', sq: 'ha', hi: 'खाना', ar: 'يأكل', az: 'yemək' }
  },
];

export const defaultClasses = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];

// Cache for data
let wordsCache: Word[] | null = null;
let topicsCache: Topic[] | null = null;
let classesCache: string[] | null = null;

// ============== WORDS ==============

export async function getWordsAsync(): Promise<Word[]> {
  try {
    const querySnapshot = await getDocs(collection(db, COLLECTIONS.WORDS));
    const words: Word[] = [];
    querySnapshot.forEach((doc) => {
      words.push({ id: doc.id, ...doc.data() } as Word);
    });
    wordsCache = words.length > 0 ? words : defaultWords;
    return wordsCache;
  } catch (error) {
    console.error('Error fetching words:', error);
    return defaultWords;
  }
}

export function getWords(): Word[] {
  return wordsCache || defaultWords;
}

export function subscribeToWords(callback: (words: Word[]) => void): Unsubscribe {
  return onSnapshot(collection(db, COLLECTIONS.WORDS), (snapshot) => {
    const words: Word[] = [];
    snapshot.forEach((doc) => {
      words.push({ id: doc.id, ...doc.data() } as Word);
    });
    wordsCache = words.length > 0 ? words : defaultWords;
    callback(wordsCache);
  }, (error) => {
    console.error('Error subscribing to words:', error);
    callback(defaultWords);
  });
}

export async function saveWord(word: Word): Promise<void> {
  try {
    const wordRef = doc(db, COLLECTIONS.WORDS, word.id);
    const { id, ...wordData } = word;
    await setDoc(wordRef, wordData);
  } catch (error) {
    console.error('Error saving word:', error);
    throw error;
  }
}

export async function deleteWord(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, COLLECTIONS.WORDS, id));
  } catch (error) {
    console.error('Error deleting word:', error);
    throw error;
  }
}

export async function saveWords(words: Word[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    
    // First, delete all existing words
    const existingDocs = await getDocs(collection(db, COLLECTIONS.WORDS));
    existingDocs.forEach((existingDoc) => {
      batch.delete(existingDoc.ref);
    });
    
    // Then add all new words
    words.forEach((word) => {
      const wordRef = doc(db, COLLECTIONS.WORDS, word.id);
      const { id, ...wordData } = word;
      batch.set(wordRef, wordData);
    });
    
    await batch.commit();
    wordsCache = words;
  } catch (error) {
    console.error('Error saving words:', error);
    throw error;
  }
}

// ============== TOPICS ==============

export async function getTopicsAsync(): Promise<Topic[]> {
  try {
    const querySnapshot = await getDocs(collection(db, COLLECTIONS.TOPICS));
    const topics: Topic[] = [];
    querySnapshot.forEach((doc) => {
      topics.push({ id: doc.id, ...doc.data() } as Topic);
    });
    topicsCache = topics.length > 0 ? topics : defaultTopics;
    return topicsCache;
  } catch (error) {
    console.error('Error fetching topics:', error);
    return defaultTopics;
  }
}

export function getTopics(): Topic[] {
  return topicsCache || defaultTopics;
}

export function subscribeToTopics(callback: (topics: Topic[]) => void): Unsubscribe {
  return onSnapshot(collection(db, COLLECTIONS.TOPICS), (snapshot) => {
    const topics: Topic[] = [];
    snapshot.forEach((doc) => {
      topics.push({ id: doc.id, ...doc.data() } as Topic);
    });
    topicsCache = topics.length > 0 ? topics : defaultTopics;
    callback(topicsCache);
  }, (error) => {
    console.error('Error subscribing to topics:', error);
    callback(defaultTopics);
  });
}

export async function saveTopic(topic: Topic): Promise<void> {
  try {
    const topicRef = doc(db, COLLECTIONS.TOPICS, topic.id);
    const { id, ...topicData } = topic;
    await setDoc(topicRef, topicData);
  } catch (error) {
    console.error('Error saving topic:', error);
    throw error;
  }
}

export async function deleteTopic(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, COLLECTIONS.TOPICS, id));
  } catch (error) {
    console.error('Error deleting topic:', error);
    throw error;
  }
}

export async function saveTopics(topics: Topic[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    
    const existingDocs = await getDocs(collection(db, COLLECTIONS.TOPICS));
    existingDocs.forEach((existingDoc) => {
      batch.delete(existingDoc.ref);
    });
    
    topics.forEach((topic) => {
      const topicRef = doc(db, COLLECTIONS.TOPICS, topic.id);
      const { id, ...topicData } = topic;
      batch.set(topicRef, topicData);
    });
    
    await batch.commit();
    topicsCache = topics;
  } catch (error) {
    console.error('Error saving topics:', error);
    throw error;
  }
}

// ============== LEADERBOARD ==============

export async function getLeaderboardAsync(): Promise<LeaderboardEntry[]> {
  try {
    const q = query(
      collection(db, COLLECTIONS.LEADERBOARD),
      orderBy('errors', 'asc'),
      orderBy('time', 'asc'),
      limit(100)
    );
    const querySnapshot = await getDocs(q);
    const entries: LeaderboardEntry[] = [];
    querySnapshot.forEach((doc) => {
      entries.push({ id: doc.id, ...doc.data() } as LeaderboardEntry);
    });
    return entries;
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    return [];
  }
}

export function getLeaderboard(): LeaderboardEntry[] {
  return [];
}

export function subscribeToLeaderboard(callback: (entries: LeaderboardEntry[]) => void): Unsubscribe {
  const q = query(
    collection(db, COLLECTIONS.LEADERBOARD),
    orderBy('errors', 'asc'),
    orderBy('time', 'asc'),
    limit(100)
  );
  
  return onSnapshot(q, (snapshot) => {
    const entries: LeaderboardEntry[] = [];
    snapshot.forEach((doc) => {
      entries.push({ id: doc.id, ...doc.data() } as LeaderboardEntry);
    });
    callback(entries);
  }, (error) => {
    console.error('Error subscribing to leaderboard:', error);
    callback([]);
  });
}

export async function saveLeaderboardEntry(entry: Omit<LeaderboardEntry, 'id'>): Promise<void> {
  try {
    await addDoc(collection(db, COLLECTIONS.LEADERBOARD), entry);
    // Also update player stats
    await updatePlayerStats(entry.nickname, entry.points, entry.errors);
  } catch (error) {
    console.error('Error saving leaderboard entry:', error);
    throw error;
  }
}

export async function clearLeaderboard(): Promise<void> {
  try {
    const querySnapshot = await getDocs(collection(db, COLLECTIONS.LEADERBOARD));
    const batch = writeBatch(db);
    querySnapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });
    await batch.commit();
  } catch (error) {
    console.error('Error clearing leaderboard:', error);
    throw error;
  }
}

// ============== PLAYERS ==============

export async function getPlayersAsync(): Promise<Player[]> {
  try {
    const querySnapshot = await getDocs(collection(db, COLLECTIONS.PLAYERS));
    const players: Player[] = [];
    querySnapshot.forEach((doc) => {
      players.push({ id: doc.id, ...doc.data() } as Player);
    });
    return players.sort((a, b) => b.gamesPlayed - a.gamesPlayed);
  } catch (error) {
    console.error('Error fetching players:', error);
    return [];
  }
}

export function subscribeToPlayers(callback: (players: Player[]) => void): Unsubscribe {
  return onSnapshot(collection(db, COLLECTIONS.PLAYERS), (snapshot) => {
    const players: Player[] = [];
    snapshot.forEach((doc) => {
      players.push({ id: doc.id, ...doc.data() } as Player);
    });
    callback(players.sort((a, b) => b.gamesPlayed - a.gamesPlayed));
  }, (error) => {
    console.error('Error subscribing to players:', error);
    callback([]);
  });
}

async function updatePlayerStats(nickname: string, points: number, errors: number): Promise<void> {
  try {
    const playersSnapshot = await getDocs(collection(db, COLLECTIONS.PLAYERS));
    let existingPlayer: Player | null = null;
    let existingDocId: string | null = null;
    
    playersSnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.nickname === nickname) {
        existingPlayer = { id: doc.id, ...data } as Player;
        existingDocId = doc.id;
      }
    });
    
    if (existingPlayer && existingDocId) {
      const playerRef = doc(db, COLLECTIONS.PLAYERS, existingDocId);
      await setDoc(playerRef, {
        nickname,
        gamesPlayed: existingPlayer.gamesPlayed + 1,
        lastPlayed: new Date().toISOString(),
        totalPoints: existingPlayer.totalPoints + points,
        totalErrors: existingPlayer.totalErrors + errors,
      });
    } else {
      await addDoc(collection(db, COLLECTIONS.PLAYERS), {
        nickname,
        gamesPlayed: 1,
        lastPlayed: new Date().toISOString(),
        totalPoints: points,
        totalErrors: errors,
      });
    }
  } catch (error) {
    console.error('Error updating player stats:', error);
  }
}

export async function deletePlayer(nickname: string): Promise<void> {
  try {
    // Delete player record
    const playersSnapshot = await getDocs(collection(db, COLLECTIONS.PLAYERS));
    const batch = writeBatch(db);
    
    playersSnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.nickname === nickname) {
        batch.delete(doc.ref);
      }
    });
    
    // Delete leaderboard entries for this player
    const leaderboardSnapshot = await getDocs(collection(db, COLLECTIONS.LEADERBOARD));
    leaderboardSnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.nickname === nickname) {
        batch.delete(doc.ref);
      }
    });
    
    await batch.commit();
  } catch (error) {
    console.error('Error deleting player:', error);
    throw error;
  }
}

// Legacy function for compatibility
export function getAllPlayers(): { nickname: string; gamesPlayed: number; lastPlayed: string }[] {
  return [];
}

export function deletePlayerFromLeaderboard(nickname: string): void {
  deletePlayer(nickname).catch(console.error);
}

// ============== CLASSES ==============

export async function getClassesAsync(): Promise<string[]> {
  try {
    const querySnapshot = await getDocs(collection(db, COLLECTIONS.CLASSES));
    if (querySnapshot.empty) {
      return defaultClasses;
    }
    const classes: string[] = [];
    querySnapshot.forEach((doc) => {
      classes.push(doc.data().name as string);
    });
    classesCache = classes.sort((a, b) => parseInt(a) - parseInt(b));
    return classesCache;
  } catch (error) {
    console.error('Error fetching classes:', error);
    return defaultClasses;
  }
}

export function getClasses(): string[] {
  return classesCache || defaultClasses;
}

export async function saveClasses(classes: string[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    
    const existingDocs = await getDocs(collection(db, COLLECTIONS.CLASSES));
    existingDocs.forEach((existingDoc) => {
      batch.delete(existingDoc.ref);
    });
    
    classes.forEach((cls) => {
      const classRef = doc(db, COLLECTIONS.CLASSES, cls);
      batch.set(classRef, { name: cls });
    });
    
    await batch.commit();
    classesCache = classes;
  } catch (error) {
    console.error('Error saving classes:', error);
    throw error;
  }
}

// ============== UTILITY FUNCTIONS ==============

export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function generateOptions(correctWord: Word, allWords: Word[], language: Language): string[] {
  const correctTranslation = correctWord.translations[language];
  const otherWords = allWords.filter(w => w.id !== correctWord.id && w.translations[language] !== correctTranslation);
  
  const shuffledOthers = shuffleArray(otherWords);
  const wrongOptions = shuffledOthers.slice(0, 3).map(w => w.translations[language]);
  
  while (wrongOptions.length < 3) {
    wrongOptions.push(`---`);
  }
  
  const options = [correctTranslation, ...wrongOptions];
  return shuffleArray(options);
}

export function speakGerman(text: string): void {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'de-DE';
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// ============== LOCAL STORAGE FUNCTIONS (for nickname/language persistence) ==============

const STORAGE_KEYS = {
  SAVED_NICKNAME: 'german-battle-nickname',
  SAVED_LANGUAGE: 'german-battle-language',
};

export function getSavedNickname(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(STORAGE_KEYS.SAVED_NICKNAME) || '';
}

export function saveNickname(nickname: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.SAVED_NICKNAME, nickname);
}

export function getSavedLanguage(): string {
  if (typeof window === 'undefined') return 'ru';
  return localStorage.getItem(STORAGE_KEYS.SAVED_LANGUAGE) || 'ru';
}

export function saveLanguage(language: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.SAVED_LANGUAGE, language);
}

// ============== BEST RESULTS (keep in Firebase) ==============

export async function getBestResult(nickname: string, classLevel: string, topic: string): Promise<LeaderboardEntry | null> {
  try {
    const leaderboard = await getLeaderboardAsync();
    const filtered = leaderboard.filter(
      e => e.nickname === nickname && e.classLevel === classLevel && e.topic === topic
    );
    if (filtered.length === 0) return null;
    return filtered.sort((a, b) => {
      if (a.errors !== b.errors) return a.errors - b.errors;
      return a.time - b.time;
    })[0];
  } catch (error) {
    console.error('Error getting best result:', error);
    return null;
  }
}

// ============== INITIALIZE DATA ==============

export async function initializeData(): Promise<void> {
  try {
    // Check if topics exist, if not, initialize with defaults
    const topicsSnapshot = await getDocs(collection(db, COLLECTIONS.TOPICS));
    if (topicsSnapshot.empty) {
      console.log('Initializing default topics...');
      await saveTopics(defaultTopics);
    }
    
    // Check if words exist, if not, initialize with defaults
    const wordsSnapshot = await getDocs(collection(db, COLLECTIONS.WORDS));
    if (wordsSnapshot.empty) {
      console.log('Initializing default words...');
      await saveWords(defaultWords);
    }
    
    // Check if classes exist, if not, initialize with defaults
    const classesSnapshot = await getDocs(collection(db, COLLECTIONS.CLASSES));
    if (classesSnapshot.empty) {
      console.log('Initializing default classes...');
      await saveClasses(defaultClasses);
    }
  } catch (error) {
    console.error('Error initializing data:', error);
  }
}
