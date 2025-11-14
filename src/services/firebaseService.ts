import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  addDoc,
} from 'firebase/firestore';
import { db } from '../config/firebase';

// Types
export interface Bookmark {
  id?: string;
  surah: string;
  ayahNumber: number;
  arabic: string;
  translation: string;
  category: string;
  createdAt: Timestamp;
}

export interface SurahProgress {
  ayahsMemorized: number[];
  totalAyahs: number;
  completionPercentage: number;
  lastUpdated: Timestamp;
}

export interface RecitationSession {
  id?: string;
  surah: string;
  ayahRange: string;
  errors: any[];
  accuracy: number;
  tajweedScore: number;
  pronunciationScore: number;
  fluencyScore: number;
  timestamp: Timestamp;
}

export interface DailyPlan {
  id?: string;
  startDate: Timestamp;
  ayahsPerDay: number;
  goal: string;
  schedule: any[];
  active: boolean;
}

export interface Achievement {
  id?: string;
  badgeId: string;
  badgeName: string;
  earnedAt: Timestamp;
  points: number;
}

export interface Mistake {
  id?: string;
  type: 'tajweed' | 'pronunciation' | 'memory';
  word: string;
  issue: string;
  severity: 'low' | 'medium' | 'high';
  surah: string;
  ayahNumber: number;
  timestamp: Timestamp;
}

// Bookmarks
export const bookmarkService = {
  addBookmark: async (userId: string, bookmarkData: Omit<Bookmark, 'id' | 'createdAt'>) => {
    const bookmarkRef = collection(db, 'users', userId, 'bookmarks');
    return await addDoc(bookmarkRef, {
      ...bookmarkData,
      createdAt: Timestamp.now(),
    });
  },

  getBookmarks: async (userId: string): Promise<Bookmark[]> => {
    const bookmarksRef = collection(db, 'users', userId, 'bookmarks');
    const q = query(bookmarksRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Bookmark[];
  },

  deleteBookmark: async (userId: string, bookmarkId: string) => {
    await deleteDoc(doc(db, 'users', userId, 'bookmarks', bookmarkId));
  },
};

// Progress Tracking
export const progressService = {
  markAyahMemorized: async (
    userId: string,
    surah: string,
    ayahNumber: number
  ) => {
    const progressRef = doc(db, 'users', userId, 'progress', surah);
    const progressDoc = await getDoc(progressRef);

    if (progressDoc.exists()) {
      const data = progressDoc.data() as SurahProgress;
      const ayahsMemorized = [...new Set([...data.ayahsMemorized, ayahNumber])];
      const completionPercentage = (ayahsMemorized.length / data.totalAyahs) * 100;

      await updateDoc(progressRef, {
        ayahsMemorized,
        completionPercentage,
        lastUpdated: Timestamp.now(),
      });
    } else {
      // Initialize if doesn't exist (you'll need to pass totalAyahs)
      throw new Error('Surah progress not initialized');
    }
  },

  getSurahProgress: async (
    userId: string,
    surah: string
  ): Promise<SurahProgress | null> => {
    const progressRef = doc(db, 'users', userId, 'progress', surah);
    const progressDoc = await getDoc(progressRef);
    
    if (progressDoc.exists()) {
      return progressDoc.data() as SurahProgress;
    }
    return null;
  },

  initializeSurahProgress: async (
    userId: string,
    surah: string,
    totalAyahs: number
  ) => {
    const progressRef = doc(db, 'users', userId, 'progress', surah);
    await setDoc(progressRef, {
      ayahsMemorized: [],
      totalAyahs,
      completionPercentage: 0,
      lastUpdated: Timestamp.now(),
    });
  },

  getAllSurahProgress: async (userId: string): Promise<Record<string, SurahProgress>> => {
    const progressRef = collection(db, 'users', userId, 'progress');
    const snapshot = await getDocs(progressRef);
    const progress: Record<string, SurahProgress> = {};
    
    snapshot.docs.forEach((doc) => {
      progress[doc.id] = doc.data() as SurahProgress;
    });
    
    return progress;
  },

  updateStreak: async (userId: string, newStreak: number) => {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, { currentStreak: newStreak });
  },

  updateTotalAyahs: async (userId: string, total: number) => {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, { totalAyahsMemorized: total });
  },
};

// Recitation Sessions
export const recitationService = {
  saveSession: async (userId: string, sessionData: Omit<RecitationSession, 'id' | 'timestamp'>) => {
    const sessionsRef = collection(db, 'users', userId, 'recitationSessions');
    return await addDoc(sessionsRef, {
      ...sessionData,
      timestamp: Timestamp.now(),
    });
  },

  getRecentSessions: async (userId: string, limitCount: number = 10): Promise<RecitationSession[]> => {
    const sessionsRef = collection(db, 'users', userId, 'recitationSessions');
    const q = query(sessionsRef, orderBy('timestamp', 'desc'), limit(limitCount));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as RecitationSession[];
  },
};

// Daily Plans
export const planService = {
  createPlan: async (userId: string, planData: Omit<DailyPlan, 'id'>) => {
    const plansRef = collection(db, 'users', userId, 'dailyPlans');
    return await addDoc(plansRef, planData);
  },

  getActivePlan: async (userId: string): Promise<DailyPlan | null> => {
    const plansRef = collection(db, 'users', userId, 'dailyPlans');
    const q = query(plansRef, where('active', '==', true), limit(1));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) return null;
    
    return {
      id: snapshot.docs[0].id,
      ...snapshot.docs[0].data(),
    } as DailyPlan;
  },

  updatePlanProgress: async (
    userId: string,
    planId: string,
    updates: Partial<DailyPlan>
  ) => {
    const planRef = doc(db, 'users', userId, 'dailyPlans', planId);
    await updateDoc(planRef, updates);
  },
};

// Achievements
export const achievementService = {
  awardBadge: async (
    userId: string,
    badgeId: string,
    badgeName: string,
    points: number
  ) => {
    const achievementsRef = collection(db, 'users', userId, 'achievements');
    await addDoc(achievementsRef, {
      badgeId,
      badgeName,
      earnedAt: Timestamp.now(),
      points,
    });

    // Update user XP
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    if (userDoc.exists()) {
      const currentXP = userDoc.data().xp || 0;
      await updateDoc(userRef, { xp: currentXP + points });
    }
  },

  getAchievements: async (userId: string): Promise<Achievement[]> => {
    const achievementsRef = collection(db, 'users', userId, 'achievements');
    const q = query(achievementsRef, orderBy('earnedAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Achievement[];
  },
};

// Mistakes
export const mistakeService = {
  logMistake: async (userId: string, mistakeData: Omit<Mistake, 'id' | 'timestamp'>) => {
    const mistakesRef = collection(db, 'users', userId, 'mistakes');
    await addDoc(mistakesRef, {
      ...mistakeData,
      timestamp: Timestamp.now(),
    });
  },

  getMistakes: async (
    userId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<Mistake[]> => {
    const mistakesRef = collection(db, 'users', userId, 'mistakes');
    let q = query(mistakesRef, orderBy('timestamp', 'desc'));

    if (startDate && endDate) {
      q = query(
        mistakesRef,
        where('timestamp', '>=', Timestamp.fromDate(startDate)),
        where('timestamp', '<=', Timestamp.fromDate(endDate)),
        orderBy('timestamp', 'desc')
      );
    }

    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Mistake[];
  },

  getMistakeStats: async (userId: string) => {
    const mistakes = await mistakeService.getMistakes(userId);
    
    const stats = {
      total: mistakes.length,
      byType: {
        tajweed: mistakes.filter((m) => m.type === 'tajweed').length,
        pronunciation: mistakes.filter((m) => m.type === 'pronunciation').length,
        memory: mistakes.filter((m) => m.type === 'memory').length,
      },
      bySeverity: {
        low: mistakes.filter((m) => m.severity === 'low').length,
        medium: mistakes.filter((m) => m.severity === 'medium').length,
        high: mistakes.filter((m) => m.severity === 'high').length,
      },
    };

    return stats;
  },
};

// Learning Mode
export interface FlashcardSet {
  id?: string;
  surah: number;
  surahName: string;
  ayahs: Array<{
    ayahNumber: number;
    arabic: string;
    translation: string;
  }>;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface QuizQuestion {
  id?: string;
  surah: number;
  surahName: string;
  question: string;
  options: string[];
  correct: number;
  createdAt: Timestamp;
}

export const learningService = {
  // Flashcard Sets
  saveFlashcardSet: async (userId: string, setData: Omit<FlashcardSet, 'id' | 'createdAt' | 'updatedAt'>) => {
    const setsRef = collection(db, 'users', userId, 'flashcardSets');
    const q = query(setsRef, where('surah', '==', setData.surah));
    const existing = await getDocs(q);
    
    if (!existing.empty) {
      // Update existing set
      const docId = existing.docs[0].id;
      await updateDoc(doc(db, 'users', userId, 'flashcardSets', docId), {
        ...setData,
        updatedAt: Timestamp.now(),
      });
      return docId;
    } else {
      // Create new set
      return await addDoc(setsRef, {
        ...setData,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
    }
  },

  getFlashcardSet: async (userId: string, surah: number): Promise<FlashcardSet | null> => {
    const setsRef = collection(db, 'users', userId, 'flashcardSets');
    const q = query(setsRef, where('surah', '==', surah), limit(1));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) return null;
    
    return {
      id: snapshot.docs[0].id,
      ...snapshot.docs[0].data(),
    } as FlashcardSet;
  },

  getAllFlashcardSets: async (userId: string): Promise<FlashcardSet[]> => {
    const setsRef = collection(db, 'users', userId, 'flashcardSets');
    const q = query(setsRef, orderBy('updatedAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as FlashcardSet[];
  },

  // Quiz Questions
  saveQuizQuestion: async (userId: string, questionData: Omit<QuizQuestion, 'id' | 'createdAt'>) => {
    const questionsRef = collection(db, 'users', userId, 'quizQuestions');
    return await addDoc(questionsRef, {
      ...questionData,
      createdAt: Timestamp.now(),
    });
  },

  getQuizQuestions: async (userId: string, surah?: number): Promise<QuizQuestion[]> => {
    const questionsRef = collection(db, 'users', userId, 'quizQuestions');
    let q = query(questionsRef, orderBy('createdAt', 'desc'));
    
    if (surah) {
      q = query(questionsRef, where('surah', '==', surah), orderBy('createdAt', 'desc'));
    }
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as QuizQuestion[];
  },

  deleteQuizQuestion: async (userId: string, questionId: string) => {
    await deleteDoc(doc(db, 'users', userId, 'quizQuestions', questionId));
  },

  updateQuizQuestion: async (userId: string, questionId: string, updates: Partial<QuizQuestion>) => {
    await updateDoc(doc(db, 'users', userId, 'quizQuestions', questionId), updates);
  },
};

// User Statistics
export const statsService = {
  getUserStats: async (userId: string) => {
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) return null;
    
    const userData = userDoc.data();
    const progress = await progressService.getAllSurahProgress(userId);
    const achievements = await achievementService.getAchievements(userId);
    
    return {
      ...userData,
      progress,
      achievements,
    };
  },

  getWeeklyProgress: async (userId: string) => {
    // This would need to be calculated based on timestamps in progress updates
    // For now, return a placeholder structure
    const sessions = await recitationService.getRecentSessions(userId, 7);
    return sessions.map((session) => ({
      date: session.timestamp.toDate(),
      ayahs: 1, // This should be calculated from actual memorization activity
    }));
  },
};

