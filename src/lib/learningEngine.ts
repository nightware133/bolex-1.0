/**
 * AI Assistant Learning Mechanism & Personalization Engine
 * Stores user preferences, tracks previous interactions, extracts learned facts/memories,
 * and incorporates explicit user feedback into continuous learning.
 * Synchronizes with Firestore (when signed in) and localStorage (for offline/instant access).
 */

import { doc, getDoc, setDoc, deleteDoc, collection, getDocs } from 'firebase/firestore';
import { db, auth } from './firebase';

export type ResponseStyle = 'balanced' | 'concise' | 'detailed' | 'technical';
export type TemperatureUnit = 'celsius' | 'fahrenheit';

export interface UserPreferences {
  temperatureUnit: TemperatureUnit;
  responseStyle: ResponseStyle;
  defaultCity: string;
  favoriteTopics: string[];
  codeLanguage: string;
  customDirectives: string;
  updatedAt: string;
}

export type MemoryCategory =
  | 'preference'
  | 'fact'
  | 'work_context'
  | 'communication_style'
  | 'interest';

export type MemorySource =
  | 'explicit_input'
  | 'feedback_learning'
  | 'interaction_extraction';

export interface UserMemory {
  id: string;
  category: MemoryCategory;
  content: string;
  source: MemorySource;
  confidence: number; // 0.0 to 1.0
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FeedbackLearningRecord {
  id: string;
  messageId: string;
  rating: number; // 1 to 5
  sentiment: 'positive' | 'negative' | 'neutral';
  tags: string[];
  comment?: string;
  learnedTakeaway?: string;
  createdAt: string;
}

export const PREFERENCES_STORAGE_KEY = 'bolex_user_preferences_v2';
export const MEMORIES_STORAGE_KEY = 'bolex_ai_memories_v2';
export const FEEDBACK_LEARNING_KEY = 'bolex_feedback_learning_v2';

export const MEMORIES_UPDATED_EVENT = 'bolex:memories-updated';
export const PREFERENCES_UPDATED_EVENT = 'bolex:preferences-updated';

export const DEFAULT_PREFERENCES: UserPreferences = {
  temperatureUnit: 'celsius',
  responseStyle: 'balanced',
  defaultCity: 'London',
  favoriteTopics: ['Technology', 'Artificial Intelligence', 'Software Engineering'],
  codeLanguage: 'TypeScript',
  customDirectives: '',
  updatedAt: new Date().toISOString(),
};

export const INITIAL_SEED_MEMORIES: UserMemory[] = [
  {
    id: 'mem_seed_1',
    category: 'preference',
    content: 'Prefers real-time data for weather and news with structured visual cards',
    source: 'explicit_input',
    confidence: 1.0,
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mem_seed_2',
    category: 'interest',
    content: 'Interested in tech news headlines, frontier AI developments, and software architecture',
    source: 'interaction_extraction',
    confidence: 0.95,
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

/**
 * Retrieve user preferences from localStorage with fallback to defaults
 */
export function getStoredPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_PREFERENCES, ...parsed };
    }
  } catch (err) {
    console.warn('[LearningEngine] Failed to read stored preferences:', err);
  }
  return DEFAULT_PREFERENCES;
}

/**
 * Save user preferences to localStorage and Firestore
 */
export async function savePreferences(prefs: Partial<UserPreferences>): Promise<UserPreferences> {
  const current = getStoredPreferences();
  const updated: UserPreferences = {
    ...current,
    ...prefs,
    updatedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(updated));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(PREFERENCES_UPDATED_EVENT, { detail: updated }));
    }
  } catch (err) {
    console.warn('[LearningEngine] Failed persisting preferences to local storage:', err);
  }

  // Sync to Firestore if authenticated
  if (auth.currentUser) {
    try {
      const prefDocRef = doc(db, 'users', auth.currentUser.uid, 'preferences', 'main');
      await setDoc(prefDocRef, updated, { merge: true });
    } catch (fsErr) {
      console.warn('[LearningEngine] Firestore preferences sync skipped:', fsErr);
    }
  }

  return updated;
}

/**
 * Retrieve all user memories
 */
export function getAllMemories(): UserMemory[] {
  try {
    const raw = localStorage.getItem(MEMORIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[LearningEngine] Failed reading memories from storage:', err);
  }
  // Initialize with initial seed memories
  saveMemoriesToLocalStorage(INITIAL_SEED_MEMORIES);
  return INITIAL_SEED_MEMORIES;
}

function saveMemoriesToLocalStorage(memories: UserMemory[]): void {
  try {
    localStorage.setItem(MEMORIES_STORAGE_KEY, JSON.stringify(memories));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(MEMORIES_UPDATED_EVENT, { detail: memories }));
    }
  } catch (err) {
    console.error('[LearningEngine] Failed to save memories to localStorage:', err);
  }
}

/**
 * Add a new learned memory
 */
export async function addMemory(
  content: string,
  category: MemoryCategory = 'fact',
  source: MemorySource = 'explicit_input',
  confidence: number = 1.0
): Promise<UserMemory> {
  const cleanContent = content.trim();
  if (!cleanContent) {
    throw new Error('Memory content cannot be empty');
  }

  const all = getAllMemories();
  // Check for duplicate or very similar memory
  const existingIdx = all.findIndex(
    (m) => m.content.toLowerCase() === cleanContent.toLowerCase()
  );

  const now = new Date().toISOString();
  if (existingIdx >= 0) {
    all[existingIdx] = {
      ...all[existingIdx],
      active: true,
      confidence: Math.max(all[existingIdx].confidence, confidence),
      updatedAt: now,
    };
    saveMemoriesToLocalStorage(all);
    return all[existingIdx];
  }

  const newMemory: UserMemory = {
    id: `mem_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    category,
    content: cleanContent,
    source,
    confidence,
    active: true,
    createdAt: now,
    updatedAt: now,
  };

  all.unshift(newMemory);
  saveMemoriesToLocalStorage(all);

  // Sync to Firestore if authenticated
  if (auth.currentUser) {
    try {
      const memDocRef = doc(db, 'users', auth.currentUser.uid, 'memories', newMemory.id);
      await setDoc(memDocRef, newMemory);
    } catch (fsErr) {
      console.warn('[LearningEngine] Firestore memory sync skipped:', fsErr);
    }
  }

  return newMemory;
}

/**
 * Update an existing memory
 */
export async function updateMemory(
  id: string,
  updates: Partial<Omit<UserMemory, 'id' | 'createdAt'>>
): Promise<UserMemory | null> {
  const all = getAllMemories();
  const index = all.findIndex((m) => m.id === id);
  if (index === -1) return null;

  const updated: UserMemory = {
    ...all[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  all[index] = updated;
  saveMemoriesToLocalStorage(all);

  if (auth.currentUser) {
    try {
      const memDocRef = doc(db, 'users', auth.currentUser.uid, 'memories', id);
      await setDoc(memDocRef, updated, { merge: true });
    } catch (fsErr) {
      console.warn('[LearningEngine] Firestore memory update skipped:', fsErr);
    }
  }

  return updated;
}

/**
 * Delete a memory by ID
 */
export async function deleteMemory(id: string): Promise<boolean> {
  const all = getAllMemories();
  const filtered = all.filter((m) => m.id !== id);
  saveMemoriesToLocalStorage(filtered);

  if (auth.currentUser) {
    try {
      const memDocRef = doc(db, 'users', auth.currentUser.uid, 'memories', id);
      await deleteDoc(memDocRef);
    } catch (fsErr) {
      console.warn('[LearningEngine] Firestore memory delete skipped:', fsErr);
    }
  }

  return true;
}

/**
 * Clear all memories
 */
export async function clearAllMemories(): Promise<void> {
  saveMemoriesToLocalStorage([]);
}

/**
 * Extract learned facts, locations, and preferences from user interaction
 */
export function extractLearnedFacts(userText: string): { memory?: Partial<UserMemory>; prefUpdate?: Partial<UserPreferences> }[] {
  const text = (userText || '').normalize('NFKC').trim();
  if (text.length < 5) return [];

  const results: { memory?: Partial<UserMemory>; prefUpdate?: Partial<UserPreferences> }[] = [];

  // 1. Detect location / city: "I live in London", "I'm in Tokyo", "I am based in San Francisco"
  const cityMatch = text.match(/\b(?:i\s+live\s+in|i'm\s+in|i\s+am\s+in|based\s+in|located\s+in)\s+([A-Z][a-zA-Z\s]{2,20})\b/i);
  if (cityMatch) {
    const rawCity = cityMatch[1].trim().replace(/[.,!]+$/, '');
    if (rawCity && !/^(the|a|an|here|there|my|this|that|today|now)\b/i.test(rawCity)) {
      results.push({
        memory: {
          category: 'work_context',
          content: `Lives in or is located in ${rawCity}`,
          source: 'interaction_extraction',
          confidence: 0.9,
        },
        prefUpdate: {
          defaultCity: rawCity,
        },
      });
    }
  }

  // 2. Detect unit preference: "use celsius", "use fahrenheit", "prefer celsius", "in fahrenheit"
  if (/\b(?:prefer|use|in|want)\s+(?:celsius|metric|centigrade)\b/i.test(text)) {
    results.push({
      memory: {
        category: 'preference',
        content: 'Prefers weather and temperature in Celsius (°C)',
        source: 'interaction_extraction',
        confidence: 0.95,
      },
      prefUpdate: {
        temperatureUnit: 'celsius',
      },
    });
  } else if (/\b(?:prefer|use|in|want)\s+(?:fahrenheit|imperial)\b/i.test(text)) {
    results.push({
      memory: {
        category: 'preference',
        content: 'Prefers weather and temperature in Fahrenheit (°F)',
        source: 'interaction_extraction',
        confidence: 0.95,
      },
      prefUpdate: {
        temperatureUnit: 'fahrenheit',
      },
    });
  }

  // 3. Detect response style preference: "keep it concise", "be brief", "give short answers", "detailed explanation"
  if (/\b(?:keep\s+it\s+concise|be\s+concise|be\s+brief|short\s+answers?|no\s+fluff|straight\s+to\s+the\s+point)\b/i.test(text)) {
    results.push({
      memory: {
        category: 'communication_style',
        content: 'Prefers concise, direct responses without conversational filler or introductions',
        source: 'interaction_extraction',
        confidence: 0.95,
      },
      prefUpdate: {
        responseStyle: 'concise',
      },
    });
  } else if (/\b(?:be\s+detailed|in-depth|deep\s+dive|thorough\s+explanation|explain\s+everything)\b/i.test(text)) {
    results.push({
      memory: {
        category: 'communication_style',
        content: 'Prefers comprehensive, in-depth explanations with step-by-step reasoning',
        source: 'interaction_extraction',
        confidence: 0.9,
      },
      prefUpdate: {
        responseStyle: 'detailed',
      },
    });
  }

  // 4. Detect profession / technical role: "I am a frontend developer", "I'm a data scientist", "I write TypeScript"
  const roleMatch = text.match(/\b(?:i\s+am\s+a|i'm\s+a|work\s+as\s+a)\s+([a-zA-Z\s]{3,30}(?:developer|engineer|designer|researcher|scientist|student|architect|manager|coder))\b/i);
  if (roleMatch) {
    const role = roleMatch[1].trim();
    results.push({
      memory: {
        category: 'work_context',
        content: `Works as a ${role}`,
        source: 'interaction_extraction',
        confidence: 0.9,
      },
    });
  }

  // 5. Detect coding language preference: "I use Python", "I code in TypeScript", "My stack is React"
  const langMatch = text.match(/\b(?:i\s+use|i\s+code\s+in|my\s+stack\s+is|primary\s+language\s+is)\s+(TypeScript|JavaScript|Python|Go|Golang|Rust|Java|C\+\+|Swift|Kotlin|React|Node\.js)\b/i);
  if (langMatch) {
    const lang = langMatch[1].trim();
    results.push({
      memory: {
        category: 'preference',
        content: `Prefers code examples in ${lang}`,
        source: 'interaction_extraction',
        confidence: 0.9,
      },
      prefUpdate: {
        codeLanguage: lang,
      },
    });
  }

  return results;
}

/**
 * Incorporate explicit feedback into the learning mechanism.
 * When the user rates an answer or submits constructive tags/comments,
 * the AI extracts actionable learnings and saves them to memory.
 */
export async function learnFromExplicitFeedback(feedback: {
  messageId: string;
  rating: number;
  tags?: string[];
  comment?: string;
  assistantSnippet?: string;
  userPromptSnippet?: string;
}): Promise<UserMemory | null> {
  const { rating, tags = [], comment = '', assistantSnippet = '', userPromptSnippet = '' } = feedback;
  const isPositive = rating >= 4;
  const isConstructive = rating <= 2;

  let learnedContent = '';
  let category: MemoryCategory = 'communication_style';

  // Analyze constructive tags
  if (tags.includes('Too verbose') || tags.includes('Too long')) {
    learnedContent = 'Prefers concise, punchy answers with zero preamble or conversational padding';
    category = 'communication_style';
    await savePreferences({ responseStyle: 'concise' });
  } else if (tags.includes('Too brief') || tags.includes('Needs more detail')) {
    learnedContent = 'Prefers thorough, comprehensive answers with deep explanations and clear takeaways';
    category = 'communication_style';
    await savePreferences({ responseStyle: 'detailed' });
  } else if (tags.includes('Inaccurate code') || tags.includes('Buggy')) {
    learnedContent = 'Requires strictly verified, production-grade code with error handling and types';
    category = 'work_context';
  } else if (tags.includes('Confusing') || tags.includes('Unclear')) {
    learnedContent = 'Prefers structured formatting with bullet points, simple analogies, and clear headings';
    category = 'communication_style';
  } else if (isPositive && (tags.includes('Accurate') || tags.includes('Helpful') || tags.includes('Great depth'))) {
    learnedContent = 'Values authoritative, structured analysis with clear logical steps';
    category = 'preference';
  }

  // Analyze user written comment for direct instructions
  if (comment.trim()) {
    const cleanComment = comment.trim();
    if (/\b(?:celsius|metric)\b/i.test(cleanComment)) {
      await savePreferences({ temperatureUnit: 'celsius' });
      learnedContent = 'Prefers temperature and weather data presented in Celsius (°C)';
      category = 'preference';
    } else if (/\b(?:fahrenheit|imperial)\b/i.test(cleanComment)) {
      await savePreferences({ temperatureUnit: 'fahrenheit' });
      learnedContent = 'Prefers temperature and weather data presented in Fahrenheit (°F)';
      category = 'preference';
    } else if (cleanComment.length >= 10) {
      learnedContent = `User feedback note: "${cleanComment.replace(/["\n]/g, ' ').slice(0, 150)}"`;
      category = 'preference';
    }
  }

  if (learnedContent) {
    const memory = await addMemory(
      learnedContent,
      category,
      'feedback_learning',
      isConstructive ? 0.95 : 0.85
    );

    // Save feedback learning history entry
    try {
      const raw = localStorage.getItem(FEEDBACK_LEARNING_KEY);
      const history: FeedbackLearningRecord[] = raw ? JSON.parse(raw) : [];
      history.unshift({
        id: `fb_learn_${Date.now()}`,
        messageId: feedback.messageId,
        rating,
        sentiment: isPositive ? 'positive' : isConstructive ? 'negative' : 'neutral',
        tags,
        comment,
        learnedTakeaway: learnedContent,
        createdAt: new Date().toISOString(),
      });
      localStorage.setItem(FEEDBACK_LEARNING_KEY, JSON.stringify(history.slice(0, 50)));

      // Sync to Firestore if authenticated
      if (auth.currentUser) {
        const fbDocRef = doc(db, 'users', auth.currentUser.uid, 'feedback', feedback.messageId);
        await setDoc(fbDocRef, {
          messageId: feedback.messageId,
          rating,
          tags,
          comment,
          learnedTakeaway: learnedContent,
          createdAt: new Date().toISOString(),
        });
      }
    } catch (e) {
      console.warn('[LearningEngine] Could not persist feedback history:', e);
    }

    return memory;
  }

  return null;
}

/**
 * Compiles active user memories, preferences, and learned feedback into
 * a high-impact system prompt block for the AI model.
 */
export function compilePersonalizationContext(
  preferences?: UserPreferences,
  memories?: UserMemory[]
): string {
  const prefs = preferences || getStoredPreferences();
  const allMemories = memories || getAllMemories();
  const activeMemories = allMemories.filter((m) => m.active);

  let block = `\n\n[AI PERSONALIZATION & LEARNED USER CONTEXT]:
The following preferences and memories have been learned from user interactions and explicit feedback. Apply them seamlessly:

1. User Preferences:
- Preferred Temperature Unit: ${prefs.temperatureUnit === 'celsius' ? 'Celsius (°C)' : 'Fahrenheit (°F)'}
- Preferred Response Style: ${prefs.responseStyle.toUpperCase()} (concise = punchy & direct; detailed = deep & thorough; technical = code/math-first)
- Default Location: ${prefs.defaultCity || 'London'}
- Preferred Code Language: ${prefs.codeLanguage || 'TypeScript'}
- Topics of High Interest: ${prefs.favoriteTopics.join(', ')}`;

  if (prefs.customDirectives?.trim()) {
    block += `\n- Custom User Directives: ${prefs.customDirectives.trim()}`;
  }

  if (activeMemories.length > 0) {
    block += `\n\n2. Learned Facts & User Profile Memories:
${activeMemories.map((m) => `- [${m.category.replace('_', ' ').toUpperCase()}]: ${m.content} (source: ${m.source})`).join('\n')}`;
  }

  block += `\n\n3. Conversational Instructions:
- Seamlessly adapt tone, code examples, default units, and detail level to these learned preferences.
- If asked about weather and no city is named, default to ${prefs.defaultCity || 'London'} and report in ${prefs.temperatureUnit === 'celsius' ? 'Celsius' : 'Fahrenheit'}.
- If asked for tech news headlines, emphasize areas aligned with user interests (${prefs.favoriteTopics.join(', ')}).
- Never roboticly declare "Based on my memory of you..." — simply naturally integrate your understanding into your answer.`;

  return block;
}
