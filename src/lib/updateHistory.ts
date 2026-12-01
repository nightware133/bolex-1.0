/**
 * Application Update History & Release Chart Engine
 * Tracks every milestone from initial launch (v1.0.0) to the current release,
 * merges baseline releases with user-logged updates, computes chart series,
 * and persists custom updates to localStorage + Firestore (when signed in).
 */

import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export type UpdateCategory =
  | 'core'
  | 'ai'
  | 'feature'
  | 'improvement'
  | 'bugfix'
  | 'ui'
  | 'security';

export interface AppUpdateEntry {
  id: string;
  version: string;
  title: string;
  summary: string;
  category: UpdateCategory;
  date: string; // YYYY-MM-DD
  featuresAdded: number;
  improvementsAdded: number;
  bugsFixed: number;
  highlights: string[];
  isBaseline?: boolean;
  createdAt: string;
}

export interface UpdateChartPoint {
  id: string;
  version: string;
  shortLabel: string;
  title: string;
  date: string;
  category: UpdateCategory;
  featuresAdded: number;
  improvementsAdded: number;
  bugsFixed: number;
  totalChanges: number;
  cumulativeFeatures: number;
  cumulativeImprovements: number;
  cumulativeBugsFixed: number;
  cumulativeScore: number;
}

export const CURRENT_APP_VERSION = 'v4.3.0';
export const CUSTOM_UPDATES_STORAGE_KEY = 'bolex_update_history_custom_v1';
export const UPDATES_CHANGED_EVENT = 'bolex:updates-changed';

export const UPDATE_CATEGORY_LABELS: Record<UpdateCategory, string> = {
  core: 'Core Architecture',
  ai: 'AI & Reasoning',
  feature: 'New Features',
  improvement: 'Improvements',
  bugfix: 'Bug Fixes',
  ui: 'UI & Customization',
  security: 'Security & Rules',
};

/**
 * Curated chronological history from initial launch to current release.
 * Every release here feeds directly into the Update History timeline and Growth Chart.
 */
export const CORE_UPDATE_HISTORY: AppUpdateEntry[] = [
  {
    id: 'rel-v1-0-0',
    version: 'v1.0.0',
    title: 'Initial Launch & Core Streaming Chat',
    summary: 'Launched Bolex AI Assistant with real-time Express SSE streaming, Markdown rendering, syntax-clean code blocks, and core Persona Roles.',
    category: 'core',
    date: '2026-08-18',
    featuresAdded: 5,
    improvementsAdded: 2,
    bugsFixed: 0,
    highlights: [
      'Built React + Vite + Express backend architecture with Server-Sent Events (SSE) token streaming.',
      'Launched 5 specialized Persona Roles (General, Code Architect, Research Analyst, Concise Solver, Creative Strategist).',
      'Added Markdown renderer with interactive code copy buttons and localStorage chat persistence.',
    ],
    isBaseline: true,
    createdAt: '2026-08-18T10:00:00.000Z',
  },
  {
    id: 'rel-v1-4-0',
    version: 'v1.4.0',
    title: 'Multimodal Vision & Web Speech Studio',
    summary: 'Added multi-image vision uploads (up to 6 images with lightbox navigation) and hands-free Web Speech dictation & narration.',
    category: 'feature',
    date: '2026-08-29',
    featuresAdded: 4,
    improvementsAdded: 3,
    bugsFixed: 2,
    highlights: [
      'Enabled drag-and-drop, clipboard paste, and responsive grid gallery for up to 6 attached images with fullscreen lightbox.',
      'Integrated Web Speech API read-aloud narration with equalizer visualizer and 0.5x–2.5x playback speeds.',
      'Added voice microphone dictation with live interim transcripts and tier-based recording timers.',
    ],
    isBaseline: true,
    createdAt: '2026-08-29T12:00:00.000Z',
  },
  {
    id: 'rel-v2-0-0',
    version: 'v2.0.0',
    title: 'Cognitive Trace & Multi-Model Selector',
    summary: 'Introduced transparent <thought> reasoning traces, Quantum multi-branch evaluation, and dynamic AI architecture switching.',
    category: 'ai',
    date: '2026-09-12',
    featuresAdded: 4,
    improvementsAdded: 4,
    bugsFixed: 3,
    highlights: [
      'Added collapsible Cognitive Trace panel extracting step-by-step <thought> reasoning before final responses.',
      'Launched AI Model switcher (Bolex 4.0 Omni, o1 Deep Thinker, 3.8 Turbo, and Flash Lite).',
      'Added Token Usage & Analytics dashboard powered by interactive Recharts graphs.',
    ],
    isBaseline: true,
    createdAt: '2026-09-12T14:00:00.000Z',
  },
  {
    id: 'rel-v2-5-0',
    version: 'v2.5.0',
    title: 'Folders, Trash Recovery & Smart Clipboard',
    summary: 'Added color-coded chat folders, 30-day soft-delete Trash bin, hover 1-sentence summaries, and anti-copy paste sanitization.',
    category: 'improvement',
    date: '2026-09-25',
    featuresAdded: 5,
    improvementsAdded: 4,
    bugsFixed: 4,
    highlights: [
      'Built Folder organization, Pin-to-Top chats, search filtering, and 30-day Trash restoration.',
      'Added hover 1-sentence conversation summaries and permanent Auto-Scroll Lock toggle.',
      'Shipped Smart Paste-on-Focus clipboard detection that strips educational anti-copy warnings.',
    ],
    isBaseline: true,
    createdAt: '2026-09-25T15:00:00.000Z',
  },
  {
    id: 'rel-v3-0-0',
    version: 'v3.0.0',
    title: 'Firebase Auth, Security Rules & Community Hub',
    summary: 'Integrated Firebase Auth, PII-isolated Public Profiles, People Search directory, memberships, and Founder Admin tools.',
    category: 'security',
    date: '2026-10-08',
    featuresAdded: 6,
    improvementsAdded: 3,
    bugsFixed: 3,
    highlights: [
      'Added Google Sign-In and Email/Password authentication with Firestore user profile synchronization.',
      'Hardened Firestore ABAC rules with split private users and PII-free publicProfiles collections.',
      'Launched People Search directory, 3-day tier trials, Giveaways, and Share Link / QR Code studio.',
    ],
    isBaseline: true,
    createdAt: '2026-10-08T16:00:00.000Z',
  },
  {
    id: 'rel-v3-5-0',
    version: 'v3.5.0',
    title: 'Knowledge Base, NLU Engine & Cloud Studios',
    summary: 'Added Wikipedia + DevDocs knowledge grounding, Semantic NLU intent detection, Map Studio, Colab Exporter, and Extension ZIP builder.',
    category: 'feature',
    date: '2026-10-21',
    featuresAdded: 6,
    improvementsAdded: 4,
    bugsFixed: 2,
    highlights: [
      'Integrated hybrid Wikipedia REST & Developer Docs retrieval with inline citation pills.',
      'Added client-side NLU intent, entity, and idiom analyzer shown on assistant messages.',
      'Built Interactive Map Studio, Google Colab .ipynb generator, and downloadable Browser Extension ZIP.',
    ],
    isBaseline: true,
    createdAt: '2026-10-21T16:00:00.000Z',
  },
  {
    id: 'rel-v3-8-0',
    version: 'v3.8.0',
    title: 'Visual Math & Chart OCR Solver',
    summary: 'Launched Grade K-12 Visual Math Solver capable of analyzing pictographs, bar charts, line plots, and scale-key tables.',
    category: 'ai',
    date: '2026-11-02',
    featuresAdded: 4,
    improvementsAdded: 3,
    bugsFixed: 4,
    highlights: [
      'Built interactive Visual Math & Chart OCR Solver supporting uploads, clipboard screenshots, and guided samples.',
      'Added step-by-step arithmetic derivation, multiple-choice verification, and 1-click export to chat.',
      'Fixed SVG markup handling in multimodal solver fallback so chart questions always decode cleanly.',
    ],
    isBaseline: true,
    createdAt: '2026-11-02T14:00:00.000Z',
  },
  {
    id: 'rel-v4-0-0',
    version: 'v4.0.0',
    title: 'Resilient Multi-Model Failover & Stream Recovery',
    summary: 'Resolved 8s deadline errors and silent stream failures with automatic candidate model rotation and EOF delimiter recovery.',
    category: 'bugfix',
    date: '2026-11-08',
    featuresAdded: 2,
    improvementsAdded: 5,
    bugsFixed: 5,
    highlights: [
      'Fixed manually set 8s timeout errors by enforcing 30s compliant Gemini client deadlines.',
      'Added automatic cooldown tracking and multi-model failover across core Gemini models.',
      'Added trailing SSE JSON delimiter recovery and smart fallback synthesis so replies never fail silently.',
    ],
    isBaseline: true,
    createdAt: '2026-11-08T11:00:00.000Z',
  },
  {
    id: 'rel-v4-1-0',
    version: 'v4.1.0',
    title: 'Live Weather/News APIs & Learning Memory Engine',
    summary: 'Connected real-time Open-Meteo Weather & Google/Hacker News feeds alongside persistent AI Memory & 1–5 Star Feedback learning.',
    category: 'ai',
    date: '2026-11-11',
    featuresAdded: 5,
    improvementsAdded: 4,
    bugsFixed: 2,
    highlights: [
      'Added live WeatherCard (Open-Meteo forecasts) and NewsCard (Google News + Hacker News headlines) triggered directly in chat.',
      'Implemented Continuous Learning Engine extracting user preferences, city, coding stack, and style from conversations.',
      'Added Memory Manager modal and 1–5 Star Message Feedback learning synced to Firestore.',
    ],
    isBaseline: true,
    createdAt: '2026-11-11T15:00:00.000Z',
  },
  {
    id: 'rel-v4-2-0',
    version: 'v4.2.0',
    title: 'Custom Fonts & Chat Bubble Theme Engine',
    summary: 'Added dynamic :root CSS variable customization for chat bubble font family, size, weight, and left/right bubble color palettes.',
    category: 'ui',
    date: '2026-11-13',
    featuresAdded: 4,
    improvementsAdded: 3,
    bugsFixed: 1,
    highlights: [
      'Added 9 Google Fonts typefaces (Inter, Plus Jakarta Sans, DM Sans, Space Grotesk, Merriweather, Lora, JetBrains Mono, Fira Code, System UI).',
      'Added Fonts & Bubbles tab in Settings with live chat preview, font size slider, weight selector, and color pickers.',
      'Updated MarkdownRenderer and MessageItem bubbles to inherit dynamic --bubble-* CSS custom properties cleanly.',
    ],
    isBaseline: true,
    createdAt: '2026-11-13T18:30:00.000Z',
  },
  {
    id: 'rel-v4-3-0',
    version: 'v4.3.0',
    title: 'Update History Timeline, Live Release Chart & Bug Sweep',
    summary: 'Added full launch-to-current Update History & Growth Chart where every new update plots automatically, plus 6 stability bug fixes.',
    category: 'feature',
    date: '2026-11-16',
    featuresAdded: 4,
    improvementsAdded: 5,
    bugsFixed: 6,
    highlights: [
      'Launched Update History & Release Chart tracking every version from initial launch (v1.0.0) to v4.3.0.',
      'Added "+ Log Update" composer & Firestore sync so every newly added update immediately plots onto the interactive charts.',
      'Fixed duplicate Ctrl/Cmd+Shift+L keyboard shortcut collision (rebound Share Link to Ctrl/Cmd+Shift+H and History to Ctrl/Cmd+Shift+Y).',
      'Fixed Esc key closing across Checkout, Founder, Giveaways, Share, Visual Math, Memory, and Update History modals.',
      'Fixed uncaught URL parsing crash on malformed grounding source links and cleaned up leaked speech-test polling intervals.',
      'Decoded raw HTML entities in Google News RSS headlines and added timeout guards on Open-Meteo weather requests.',
    ],
    isBaseline: true,
    createdAt: '2026-11-16T06:35:00.000Z',
  },
];

function notifyUpdatesChanged(entries: AppUpdateEntry[]): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(UPDATES_CHANGED_EVENT, { detail: entries }));
  }
}

export function getCustomUpdateEntries(): AppUpdateEntry[] {
  try {
    const raw = localStorage.getItem(CUSTOM_UPDATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && typeof item.id === 'string' && typeof item.version === 'string');
  } catch {
    return [];
  }
}

function saveCustomUpdateEntries(entries: AppUpdateEntry[]): void {
  try {
    localStorage.setItem(CUSTOM_UPDATES_STORAGE_KEY, JSON.stringify(entries));
  } catch (err) {
    console.warn('[UpdateHistory] Failed writing custom updates to localStorage:', err);
  }
}

/**
 * Returns all updates sorted chronologically (oldest -> newest)
 * combining baseline releases with any custom user-logged updates.
 */
export function getAllUpdateHistory(): AppUpdateEntry[] {
  const customEntries = getCustomUpdateEntries();
  const byId = new Map<string, AppUpdateEntry>();

  for (const base of CORE_UPDATE_HISTORY) {
    byId.set(base.id, base);
  }
  for (const custom of customEntries) {
    if (!byId.has(custom.id)) {
      byId.set(custom.id, { ...custom, isBaseline: false });
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    const dateDiff = a.date.localeCompare(b.date);
    if (dateDiff !== 0) return dateDiff;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

/**
 * Builds chronological chart points for Recharts.
 * Every update added automatically produces a new point & cumulative growth curve.
 */
export function buildUpdateChartData(entries: AppUpdateEntry[]): UpdateChartPoint[] {
  let cumulativeFeatures = 0;
  let cumulativeImprovements = 0;
  let cumulativeBugsFixed = 0;

  return entries.map((entry) => {
    const f = Math.max(0, Number(entry.featuresAdded) || 0);
    const imp = Math.max(0, Number(entry.improvementsAdded) || 0);
    const bugs = Math.max(0, Number(entry.bugsFixed) || 0);

    cumulativeFeatures += f;
    cumulativeImprovements += imp;
    cumulativeBugsFixed += bugs;

    const totalChanges = f + imp + bugs;
    const cumulativeScore = cumulativeFeatures + cumulativeImprovements + cumulativeBugsFixed;

    return {
      id: entry.id,
      version: entry.version,
      shortLabel: entry.version.startsWith('v') ? entry.version : `v${entry.version}`,
      title: entry.title,
      date: entry.date,
      category: entry.category,
      featuresAdded: f,
      improvementsAdded: imp,
      bugsFixed: bugs,
      totalChanges,
      cumulativeFeatures,
      cumulativeImprovements,
      cumulativeBugsFixed,
      cumulativeScore,
    };
  });
}

/**
 * Suggests the next semantic version string based on the latest release.
 */
export function suggestNextVersion(entries: AppUpdateEntry[]): string {
  if (entries.length === 0) return 'v1.0.0';
  const latest = entries[entries.length - 1].version.replace(/^v/i, '');
  const parts = latest.split('.').map((n) => parseInt(n, 10));
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    return `v${parts[0]}.${parts[1]}.${parts[2] + 1}`;
  }
  return `v4.3.${entries.length}`;
}

/**
 * Adds a new update entry, immediately updating localStorage, the live chart,
 * and Firestore (if user is authenticated).
 */
export async function addAppUpdateEntry(input: {
  version: string;
  title: string;
  summary: string;
  category: UpdateCategory;
  date?: string;
  featuresAdded?: number;
  improvementsAdded?: number;
  bugsFixed?: number;
  highlights?: string[];
}): Promise<AppUpdateEntry> {
  const cleanTitle = input.title.trim().slice(0, 140);
  if (!cleanTitle) {
    throw new Error('Update title is required.');
  }

  const rawVersion = input.version.trim() || suggestNextVersion(getAllUpdateHistory());
  const cleanVersion = (rawVersion.startsWith('v') ? rawVersion : `v${rawVersion}`).slice(0, 32);
  const cleanSummary = (input.summary.trim() || cleanTitle).slice(0, 600);
  const cleanDate = (input.date?.trim() || new Date().toISOString().slice(0, 10)).slice(0, 20);
  const cleanHighlights = (input.highlights || [])
    .map((h) => h.trim())
    .filter(Boolean)
    .slice(0, 20);

  const nowIso = new Date().toISOString();
  const id = `upd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const newEntry: AppUpdateEntry = {
    id,
    version: cleanVersion,
    title: cleanTitle,
    summary: cleanSummary,
    category: input.category,
    date: cleanDate,
    featuresAdded: Math.max(0, Math.min(100, Number(input.featuresAdded) || 0)),
    improvementsAdded: Math.max(0, Math.min(100, Number(input.improvementsAdded) || 0)),
    bugsFixed: Math.max(0, Math.min(100, Number(input.bugsFixed) || 0)),
    highlights: cleanHighlights.length > 0 ? cleanHighlights : [cleanSummary],
    isBaseline: false,
    createdAt: nowIso,
  };

  const currentCustom = getCustomUpdateEntries();
  const updatedCustom = [...currentCustom, newEntry];
  saveCustomUpdateEntries(updatedCustom);

  const merged = getAllUpdateHistory();
  notifyUpdatesChanged(merged);

  // Sync to Firestore if signed in
  if (auth.currentUser) {
    const path = `users/${auth.currentUser.uid}/updates/${id}`;
    try {
      const firestorePayload = {
        id: newEntry.id,
        version: newEntry.version,
        title: newEntry.title,
        summary: newEntry.summary,
        category: newEntry.category,
        date: newEntry.date,
        featuresAdded: newEntry.featuresAdded,
        improvementsAdded: newEntry.improvementsAdded,
        bugsFixed: newEntry.bugsFixed,
        highlights: newEntry.highlights,
        createdAt: newEntry.createdAt,
      };
      await setDoc(doc(db, 'users', auth.currentUser.uid, 'updates', id), firestorePayload);
    } catch (err: any) {
      if (String(err?.code || '').includes('permission-denied') || String(err?.message || '').includes('Missing or insufficient permissions')) {
        handleFirestoreError(err, OperationType.CREATE, path);
      } else {
        console.warn('[UpdateHistory] Firestore sync skipped:', err);
      }
    }
  }

  return newEntry;
}

/**
 * Deletes a custom user-logged update entry (baseline entries cannot be removed).
 */
export async function deleteCustomUpdateEntry(id: string): Promise<void> {
  const currentCustom = getCustomUpdateEntries();
  const filtered = currentCustom.filter((e) => e.id !== id);
  saveCustomUpdateEntries(filtered);
  notifyUpdatesChanged(getAllUpdateHistory());

  if (auth.currentUser) {
    const path = `users/${auth.currentUser.uid}/updates/${id}`;
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'updates', id));
    } catch (err: any) {
      if (String(err?.code || '').includes('permission-denied') || String(err?.message || '').includes('Missing or insufficient permissions')) {
        handleFirestoreError(err, OperationType.DELETE, path);
      } else {
        console.warn('[UpdateHistory] Firestore delete skipped:', err);
      }
    }
  }
}

/**
 * Pulls user-logged updates from Firestore and merges with localStorage.
 */
export async function syncUpdatesFromFirestore(): Promise<AppUpdateEntry[]> {
  if (!auth.currentUser) return getAllUpdateHistory();

  const path = `users/${auth.currentUser.uid}/updates`;
  try {
    const snap = await getDocs(collection(db, 'users', auth.currentUser.uid, 'updates'));
    const remoteEntries: AppUpdateEntry[] = [];
    snap.forEach((d) => {
      const data = d.data() as Partial<AppUpdateEntry>;
      if (data && data.id && data.version && data.title) {
        remoteEntries.push({
          id: data.id,
          version: data.version,
          title: data.title,
          summary: data.summary || data.title,
          category: (data.category as UpdateCategory) || 'feature',
          date: data.date || new Date().toISOString().slice(0, 10),
          featuresAdded: Number(data.featuresAdded) || 0,
          improvementsAdded: Number(data.improvementsAdded) || 0,
          bugsFixed: Number(data.bugsFixed) || 0,
          highlights: Array.isArray(data.highlights) ? data.highlights : [],
          isBaseline: false,
          createdAt: data.createdAt || new Date().toISOString(),
        });
      }
    });

    if (remoteEntries.length > 0) {
      const localCustom = getCustomUpdateEntries();
      const map = new Map<string, AppUpdateEntry>();
      localCustom.forEach((item) => map.set(item.id, item));
      remoteEntries.forEach((item) => map.set(item.id, item));
      saveCustomUpdateEntries(Array.from(map.values()));
    }
  } catch (err: any) {
    if (String(err?.code || '').includes('permission-denied') || String(err?.message || '').includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.LIST, path);
    } else {
      console.warn('[UpdateHistory] Firestore load skipped:', err);
    }
  }

  const all = getAllUpdateHistory();
  notifyUpdatesChanged(all);
  return all;
}

/**
 * Exports full update history as clean Markdown.
 */
export function exportUpdateHistoryMarkdown(entries: AppUpdateEntry[]): string {
  const ordered = [...entries].reverse(); // newest first for changelog markdown
  const lines: string[] = [
    '# Bolex AI Assistant — Full Update History',
    '',
    `Generated: ${new Date().toISOString().slice(0, 10)} · Total Releases: ${entries.length}`,
    '',
  ];

  for (const entry of ordered) {
    lines.push(`## ${entry.version} — ${entry.title} (${entry.date})`);
    lines.push(`*Category: ${UPDATE_CATEGORY_LABELS[entry.category]} · +${entry.featuresAdded} features · +${entry.improvementsAdded} improvements · ${entry.bugsFixed} bugs fixed*`);
    lines.push('');
    lines.push(entry.summary);
    if (entry.highlights.length > 0) {
      lines.push('');
      for (const h of entry.highlights) {
        lines.push(`- ${h}`);
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}
