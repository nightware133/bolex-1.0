import { useState, useEffect, useRef } from 'react';
import { 
  X, 
  CheckCircle2, 
  AlertCircle, 
  KeyRound, 
  Sliders, 
  ShieldCheck, 
  Chrome,
  Volume2,
  Play,
  VolumeX,
  Gauge,
  Headphones,
  Activity,
  FileCode2,
  Sparkles,
  Palette,
  Sun,
  Moon,
  Laptop,
  Monitor,
  AlertTriangle,
  Lock,
  BarChart3,
  Star,
  ClipboardPaste,
  ArrowDownToLine,
  Type,
  RotateCcw,
  History
} from 'lucide-react';
import { speechManager } from '../lib/speechManager';
import { ChatSession } from '../types';
import { AI_MODELS } from '../constants';
import { TokenUsageAnalytics } from './TokenUsageAnalytics';
import { FeedbackAnalyticsTab } from './FeedbackAnalyticsTab';
import {
  useTheme,
  FONT_OPTIONS,
  BUBBLE_COLOR_PRESETS,
  DEFAULT_BUBBLE_APPEARANCE,
} from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export type SettingsTab = 'appearance' | 'fonts' | 'analytics' | 'feedback' | 'voice' | 'model';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  temperature: number;
  onSaveTemperature: (temp: number) => void;
  customSystemPrompt: string;
  onSaveCustomPrompt: (prompt: string) => void;
  isBackendConnected: boolean;
  statusMessage: string;
  onOpenExtension?: () => void;
  sessions?: ChatSession[];
  activeSessionId?: string;
  onSelectSession?: (id: string) => void;
  selectedModelVersion?: string;
  onSelectModelVersion?: (modelId: string) => void;
  onOpenBolexPlus?: () => void;
  showPerformanceMonitor: boolean;
  onTogglePerformanceMonitor: (val: boolean) => void;
  isAutoScrollLocked?: boolean;
  onToggleAutoScroll?: () => void;
  initialTab?: SettingsTab;
  onOpenUpdateHistory?: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  temperature,
  onSaveTemperature,
  customSystemPrompt,
  onSaveCustomPrompt,
  isBackendConnected,
  statusMessage,
  onOpenExtension,
  sessions = [],
  activeSessionId,
  onSelectSession,
  selectedModelVersion = 'bolex-3.8',
  onSelectModelVersion,
  onOpenBolexPlus,
  showPerformanceMonitor,
  onTogglePerformanceMonitor,
  isAutoScrollLocked = true,
  onToggleAutoScroll,
  initialTab = 'appearance',
  onOpenUpdateHistory,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [localTemp, setLocalTemp] = useState(temperature);
  const { effectiveTier, isTrialActive } = useAuth();
  const isFreeTier = effectiveTier === 'free' && !isTrialActive;
  const [localPrompt, setLocalPrompt] = useState(customSystemPrompt);
  const [speechState, setSpeechState] = useState(() => speechManager.getState());
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isTestingSpeech, setIsTestingSpeech] = useState(false);
  const speechTestIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const {
    themeMode,
    resolvedTheme,
    setThemeMode,
    systemPreference,
    bubbleAppearance,
    updateBubbleAppearance,
    resetBubbleAppearance,
  } = useTheme();

  const [pasteOnFocusEnabled, setPasteOnFocusEnabled] = useState<boolean>(() => {
    try {
      const val = localStorage.getItem('bolex_paste_on_focus_enabled');
      return val === null ? true : val === 'true';
    } catch {
      return true;
    }
  });

  const handleTogglePasteOnFocus = (val: boolean) => {
    setPasteOnFocusEnabled(val);
    try {
      localStorage.setItem('bolex_paste_on_focus_enabled', String(val));
      window.dispatchEvent(new CustomEvent('bolex_paste_on_focus_changed', { detail: val }));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setLocalTemp(temperature);
    setLocalPrompt(customSystemPrompt);
    setActiveTab(initialTab);
  }, [isOpen, temperature, customSystemPrompt, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const unsub = speechManager.subscribe((st) => setSpeechState(st));
    
    // Load voices
    const loadVoices = () => {
      const v = speechManager.getVoices();
      if (v.length > 0) {
        setAvailableVoices(v);
      }
    };

    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      unsub();
      if (speechTestIntervalRef.current) {
        clearInterval(speechTestIntervalRef.current);
        speechTestIntervalRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveTemperature(localTemp);
    onSaveCustomPrompt(localPrompt);
    onClose();
  };

  const handleTestSpeech = () => {
    if (speechTestIntervalRef.current) {
      clearInterval(speechTestIntervalRef.current);
      speechTestIntervalRef.current = null;
    }

    if (isTestingSpeech) {
      speechManager.stop();
      setIsTestingSpeech(false);
      return;
    }

    setIsTestingSpeech(true);
    speechManager.speak(
      'settings-voice-test',
      `Bolex Web Speech audio engine test. Speech rate is set to ${speechState.rate}x.`
    );

    speechTestIntervalRef.current = setInterval(() => {
      const current = speechManager.getState();
      if (current.status === 'idle') {
        setIsTestingSpeech(false);
        if (speechTestIntervalRef.current) {
          clearInterval(speechTestIntervalRef.current);
          speechTestIntervalRef.current = null;
        }
      }
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-950/80 backdrop-blur-xs">
      <div className="w-full max-w-2xl rounded-2xl bg-neutral-900 border border-neutral-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-400" />
            <h3 className="text-base font-semibold text-white">Assistant Settings &amp; Analytics</h3>
          </div>
          <button
            id="close-settings-modal-btn"
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-5 pt-3 pb-0 border-b border-neutral-800 bg-neutral-900/60 overflow-x-auto">
          <button
            id="tab-appearance-btn"
            type="button"
            onClick={() => setActiveTab('appearance')}
            className={`pb-2.5 px-3 text-xs font-medium border-b-2 flex items-center gap-2 transition-all shrink-0 ${
              activeTab === 'appearance'
                ? 'border-amber-500 text-amber-300 font-semibold'
                : 'border-transparent text-neutral-400 hover:text-neutral-200 hover:border-neutral-700'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Theme &amp; Appearance</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 font-mono capitalize">
              {themeMode === 'system' ? 'Auto OS' : themeMode}
            </span>
          </button>

          <button
            id="tab-fonts-bubbles-btn"
            type="button"
            onClick={() => setActiveTab('fonts')}
            className={`pb-2.5 px-3 text-xs font-medium border-b-2 flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
              activeTab === 'fonts'
                ? 'border-amber-500 text-amber-300 font-semibold'
                : 'border-transparent text-neutral-400 hover:text-neutral-200 hover:border-neutral-700'
            }`}
          >
            <Type className="w-3.5 h-3.5 text-amber-400" />
            <span>Fonts &amp; Bubbles</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-neutral-800 text-neutral-300 font-mono">
              {bubbleAppearance.fontSize}px
            </span>
          </button>

          <button
            id="tab-token-analytics-btn"
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`pb-2.5 px-3 text-xs font-medium border-b-2 flex items-center gap-2 transition-all shrink-0 ${
              activeTab === 'analytics'
                ? 'border-amber-500 text-amber-300 font-semibold'
                : 'border-transparent text-neutral-400 hover:text-neutral-200 hover:border-neutral-700'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Token Usage</span>
          </button>

          <button
            id="tab-feedback-analytics-btn"
            type="button"
            onClick={() => setActiveTab('feedback')}
            className={`pb-2.5 px-3 text-xs font-medium border-b-2 flex items-center gap-2 transition-all shrink-0 ${
              activeTab === 'feedback'
                ? 'border-amber-500 text-amber-300 font-semibold'
                : 'border-transparent text-neutral-400 hover:text-neutral-200 hover:border-neutral-700'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-amber-400" />
            <span>Feedback &amp; Quality</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 font-mono">
              CSV
            </span>
          </button>

          <button
            id="tab-model-prefs-btn"
            type="button"
            onClick={() => setActiveTab('model')}
            className={`pb-2.5 px-3 text-xs font-medium border-b-2 flex items-center gap-2 transition-all shrink-0 ${
              activeTab === 'model'
                ? 'border-amber-500 text-amber-300 font-semibold'
                : 'border-transparent text-neutral-400 hover:text-neutral-200 hover:border-neutral-700'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Model &amp; System Prompt</span>
          </button>

          <button
            id="tab-voice-speech-btn"
            type="button"
            onClick={() => setActiveTab('voice')}
            className={`pb-2.5 px-3 text-xs font-medium border-b-2 flex items-center gap-2 transition-all shrink-0 ${
              activeTab === 'voice'
                ? 'border-amber-500 text-amber-300 font-semibold'
                : 'border-transparent text-neutral-400 hover:text-neutral-200 hover:border-neutral-700'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Web Speech Voice</span>
          </button>
        </div>

        {/* Body content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 text-sm flex-1">
          {/* TAB 0: THEME & APPEARANCE */}
          {activeTab === 'appearance' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Palette className="w-4 h-4 text-amber-400" />
                    <span>Interface Theme &amp; Color Scheme</span>
                  </div>
                  <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                    Bolex automatically detects your operating system's light or dark mode preference on load and adjusts seamlessly in real time. Use the options below for manual override.
                  </p>
                </div>

                {/* 3 Theme Options */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  {/* Option 1: Dark Theme (Recommended & Normal) */}
                  <button
                    id="theme-option-dark-btn"
                    type="button"
                    onClick={() => setThemeMode('dark')}
                    className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                      themeMode === 'dark'
                        ? 'bg-purple-500/15 border-purple-500/80 text-purple-300 ring-1 ring-purple-500/40 shadow-sm'
                        : 'bg-neutral-900/90 border-neutral-800 text-neutral-300 hover:border-neutral-700 hover:bg-neutral-850'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="p-2 rounded-lg bg-neutral-800 text-purple-400">
                        <Moon className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        RECOMMENDED
                      </span>
                    </div>
                    <div>
                      <div className="font-bold text-xs text-white flex items-center gap-1">
                        <span>Dark Theme</span>
                        {themeMode === 'dark' && <span className="text-[10px] text-purple-400 font-normal">(Active)</span>}
                      </div>
                      <div className="text-[11px] text-neutral-400 mt-0.5 leading-snug">
                        Deep obsidian contrast. Normal &amp; best for eyes.
                      </div>
                    </div>
                  </button>

                  {/* Option 2: Auto (System OS) */}
                  <button
                    id="theme-option-system-btn"
                    type="button"
                    onClick={() => setThemeMode('system')}
                    className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                      themeMode === 'system'
                        ? 'bg-amber-500/15 border-amber-500/80 text-amber-300 ring-1 ring-amber-500/40 shadow-sm'
                        : 'bg-neutral-900/90 border-neutral-800 text-neutral-300 hover:border-neutral-700 hover:bg-neutral-850'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="p-2 rounded-lg bg-neutral-800 text-amber-400">
                        <Laptop className="w-4 h-4" />
                      </div>
                      {themeMode === 'system' && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-amber-500/25 text-amber-300 border border-amber-500/40">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-xs text-white">Auto (System OS)</div>
                      <div className="text-[11px] text-neutral-400 mt-0.5 leading-snug">
                        Syncs with OS ({systemPreference === 'dark' ? 'Dark' : 'Light'})
                      </div>
                    </div>
                  </button>

                  {/* Option 3: Light Theme (Not Recommended) */}
                  <button
                    id="theme-option-light-btn"
                    type="button"
                    onClick={() => setThemeMode('light')}
                    className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                      themeMode === 'light'
                        ? 'bg-amber-500/15 border-amber-500/80 text-amber-300 ring-1 ring-amber-500/40 shadow-sm'
                        : 'bg-neutral-900/90 border-neutral-800 text-neutral-300 hover:border-amber-500/40 hover:bg-neutral-850'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="p-2 rounded-lg bg-neutral-800 text-amber-400">
                        <Sun className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1">
                        <AlertTriangle className="w-2.5 h-2.5" />
                        <span>NOT RECOMMENDED</span>
                      </span>
                    </div>
                    <div>
                      <div className="font-bold text-xs text-white flex items-center gap-1">
                        <span>Light Theme</span>
                        {themeMode === 'light' && <span className="text-[10px] text-amber-400 font-normal">(Active)</span>}
                      </div>
                      <div className="text-[11px] text-neutral-400 mt-0.5 leading-snug">
                        High glare; dark mode is normal.
                      </div>
                    </div>
                  </button>
                </div>

                {/* Light Mode Warning Alert Box */}
                {resolvedTheme === 'light' && (
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-200">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="flex-1 space-y-1.5">
                      <div className="font-bold text-amber-300 flex items-center gap-1.5">
                        <span>⚠️ Light Mode is Not Recommended</span>
                      </div>
                      <p className="text-[11px] text-amber-200/90 leading-relaxed">
                        Light mode can cause eye strain and doesn't match the application's dark obsidian color scheme. Dark mode is the normal, intended setting and is strongly recommended.
                      </p>
                      <button
                        type="button"
                        onClick={() => setThemeMode('dark')}
                        className="mt-1 px-3 py-1 rounded-md bg-amber-500 text-neutral-950 font-bold text-[11px] hover:bg-amber-400 transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Moon className="w-3.5 h-3.5" />
                        <span>Switch back to Dark Mode (Recommended)</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Status & Live Preference Detection Banner */}
                <div className="p-3 rounded-lg bg-neutral-900 border border-neutral-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-neutral-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Active Theme: <strong className="text-white capitalize">{resolvedTheme} Mode</strong> {resolvedTheme === 'dark' ? '(Normal / Recommended)' : '(Not Recommended)'}</span>
                  </div>
                  <div className="text-[11px] text-neutral-400 font-mono">
                    OS Preference Detected: <strong className="text-amber-300 capitalize">{systemPreference}</strong> ({themeMode === 'system' ? 'Synced' : 'Manual'})
                  </div>
                </div>
              </div>

              {/* Clipboard & Input Convenience Settings */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <ClipboardPaste className="w-4 h-4 text-emerald-400" />
                    <span>Smart Clipboard &amp; Paste-on-Focus</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    CONVENIENCE
                  </span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Automatically detect when the clipboard contains text upon focusing the chat window and display an interactive prompt to insert it directly. Also automatically neutralizes anti-copy educational warnings (e.g. <em>"Copying this information won't help you achieve mastery of the content..."</em>).
                </p>

                {/* Toggle Control Card */}
                <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800/80 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-xs text-white flex items-center gap-1.5">
                      <span>Paste-on-Focus Auto-Detection</span>
                      {pasteOnFocusEnabled ? (
                        <span className="text-[10px] text-emerald-400 font-normal">(Active)</span>
                      ) : (
                        <span className="text-[10px] text-neutral-500 font-normal">(Disabled)</span>
                      )}
                    </div>
                    <div className="text-[11px] text-neutral-400 mt-0.5">
                      Prompts 1-click insertion when switching back to Bolex with copied text
                    </div>
                  </div>

                  <button
                    id="toggle-paste-on-focus-setting-btn"
                    type="button"
                    onClick={() => handleTogglePasteOnFocus(!pasteOnFocusEnabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      pasteOnFocusEnabled ? 'bg-emerald-500' : 'bg-neutral-750'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        pasteOnFocusEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Performance Monitor Toggle Control Card */}
                <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800/80 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-xs text-white flex items-center gap-1.5">
                      <span>Real-time Performance Overlay</span>
                      {showPerformanceMonitor ? (
                        <span className="text-[10px] text-emerald-400 font-normal">(Active)</span>
                      ) : (
                        <span className="text-[10px] text-neutral-500 font-normal">(Disabled)</span>
                      )}
                    </div>
                    <div className="text-[11px] text-neutral-400 mt-0.5">
                      Shows memory usage and API latency in real-time
                    </div>
                  </div>

                  <button
                    id="toggle-performance-monitor-setting-btn"
                    type="button"
                    onClick={() => onTogglePerformanceMonitor(!showPerformanceMonitor)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      showPerformanceMonitor ? 'bg-emerald-500' : 'bg-neutral-750'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        showPerformanceMonitor ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Auto-Scroll to Bottom Lock Toggle Card */}
                <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800/80 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-xs text-white flex items-center gap-1.5">
                      <ArrowDownToLine className="w-3.5 h-3.5 text-amber-400" />
                      <span>Lock Scroll to Bottom (Streaming)</span>
                      {isAutoScrollLocked ? (
                        <span className="text-[10px] text-amber-400 font-normal">(Locked to Bottom)</span>
                      ) : (
                        <span className="text-[10px] text-neutral-400 font-normal">(Free Scrolling)</span>
                      )}
                    </div>
                    <div className="text-[11px] text-neutral-400 mt-0.5">
                      Permanently locks view to latest tokens during long responses. Also toggleable in ChatInput toolbar.
                    </div>
                  </div>

                  <button
                    id="toggle-autoscroll-locked-setting-btn"
                    type="button"
                    onClick={onToggleAutoScroll}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      isAutoScrollLocked ? 'bg-amber-500' : 'bg-neutral-750'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        isAutoScrollLocked ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Shortcut card to Fonts & Bubbles customization */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <Type className="w-4 h-4 text-amber-400" />
                    <span>Typography &amp; Chat Bubble Colors</span>
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    Current: {FONT_OPTIONS.find((f) => f.value === bubbleAppearance.fontFamily)?.label || 'Custom Font'} · {bubbleAppearance.fontSize}px · Weight {bubbleAppearance.fontWeight}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('fonts')}
                  className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-semibold transition-colors cursor-pointer shrink-0"
                >
                  Customize Fonts &amp; Bubbles
                </button>
              </div>
            </div>
          )}

          {/* TAB: FONTS & CHAT BUBBLES */}
          {activeTab === 'fonts' && (
            <div className="space-y-4">
              {/* Live Bubble & Typography Preview */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
                    <Type className="w-4 h-4 text-amber-400" />
                    <span>Live Chat Preview</span>
                  </div>
                  <button
                    id="reset-bubble-appearance-btn"
                    type="button"
                    onClick={resetBubbleAppearance}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 hover:text-white text-[11px] font-medium transition-colors cursor-pointer"
                    title="Reset font & bubble colors to defaults"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Defaults</span>
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-neutral-900/70 border border-neutral-800/80 space-y-3">
                  <div className="flex justify-end">
                    <div className="max-w-[82%] rounded-2xl px-4 py-2.5 chat-bubble-right border border-black/10 shadow-xs leading-relaxed">
                      Can you summarize how custom CSS variables work in this workspace?
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="max-w-[88%] rounded-2xl px-4 py-2.5 chat-bubble-left border border-white/5 shadow-xs leading-relaxed">
                      Sure! Typography and bubble colors sync directly to <code className="px-1 py-0.5 rounded bg-neutral-900/80 text-amber-300 font-mono text-[0.85em]">:root</code> variables and save automatically.
                    </div>
                  </div>
                </div>
              </div>

              {/* Font Family Selector */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs sm:text-sm font-bold text-white">Font Family</div>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Choose a typeface for chat messages, or enter a custom CSS font stack.
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-amber-300 px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 shrink-0">
                    {FONT_OPTIONS.find((f) => f.value === bubbleAppearance.fontFamily)?.label || 'Custom'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {FONT_OPTIONS.map((font) => {
                    const isSelected = bubbleAppearance.fontFamily === font.value;
                    return (
                      <button
                        key={font.id}
                        id={`font-option-${font.id}-btn`}
                        type="button"
                        onClick={() => updateBubbleAppearance({ fontFamily: font.value })}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-500/80 ring-1 ring-amber-500/30 text-white'
                            : 'bg-neutral-900/80 border-neutral-800 text-neutral-300 hover:border-neutral-700 hover:bg-neutral-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-sm font-semibold text-white truncate ${font.previewClass}`}>
                            {font.label}
                          </span>
                          <span className="text-[9.5px] uppercase tracking-wider px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-400 border border-neutral-700 shrink-0">
                            {font.category}
                          </span>
                        </div>
                        <div className={`text-[11px] text-neutral-400 truncate ${font.previewClass}`}>
                          {font.sample}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Custom CSS Font Stack Input */}
                <div className="pt-1 space-y-1.5">
                  <label htmlFor="custom-font-family-input" className="text-[11px] font-medium text-neutral-300 block">
                    Custom CSS <code className="text-amber-300 font-mono">--bubble-font-family</code> Stack
                  </label>
                  <input
                    id="custom-font-family-input"
                    type="text"
                    value={bubbleAppearance.fontFamily}
                    onChange={(e) => updateBubbleAppearance({ fontFamily: e.target.value })}
                    placeholder="'Inter', system-ui, sans-serif"
                    className="w-full px-3 py-2 rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-200 text-xs font-mono focus:outline-hidden focus:border-amber-500/50"
                  />
                </div>

                {/* Apply Font Globally Toggle */}
                <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800/80 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-xs text-white">
                      Apply Font Across Entire Interface
                    </div>
                    <div className="text-[11px] text-neutral-400 mt-0.5">
                      Use the selected font for sidebar, headers, and menus in addition to chat bubbles.
                    </div>
                  </div>
                  <button
                    id="toggle-global-font-btn"
                    type="button"
                    onClick={() => updateBubbleAppearance({ applyFontGlobally: !bubbleAppearance.applyFontGlobally })}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      bubbleAppearance.applyFontGlobally ? 'bg-amber-500' : 'bg-neutral-750'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        bubbleAppearance.applyFontGlobally ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Font Size & Font Weight */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <label htmlFor="bubble-font-size-slider" className="text-xs font-bold text-white">
                      Font Size
                    </label>
                    <span className="font-mono text-xs text-amber-400 px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800">
                      {bubbleAppearance.fontSize}px
                    </span>
                  </div>
                  <input
                    id="bubble-font-size-slider"
                    type="range"
                    min="11"
                    max="22"
                    step="1"
                    value={bubbleAppearance.fontSize}
                    onChange={(e) => updateBubbleAppearance({ fontSize: Number(e.target.value) })}
                    className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[12, 14, 16, 18, 20].map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => updateBubbleAppearance({ fontSize: size })}
                        className={`px-2 py-1 rounded-md text-[11px] font-mono border transition-colors cursor-pointer ${
                          bubbleAppearance.fontSize === size
                            ? 'bg-amber-500 text-neutral-950 font-bold border-amber-400'
                            : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:bg-neutral-800'
                        }`}
                      >
                        {size}px
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Font Weight</span>
                    <span className="font-mono text-xs text-amber-400 px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800">
                      {bubbleAppearance.fontWeight}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[
                      { value: 300, label: 'Light' },
                      { value: 400, label: 'Reg' },
                      { value: 500, label: 'Med' },
                      { value: 600, label: 'Semi' },
                      { value: 700, label: 'Bold' },
                    ].map((weight) => (
                      <button
                        key={weight.value}
                        type="button"
                        onClick={() => updateBubbleAppearance({ fontWeight: weight.value })}
                        className={`py-2 px-1 rounded-lg border text-center transition-colors cursor-pointer ${
                          bubbleAppearance.fontWeight === weight.value
                            ? 'bg-amber-500 text-neutral-950 font-bold border-amber-400'
                            : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:bg-neutral-800'
                        }`}
                      >
                        <div className="text-[11px] font-mono leading-none">{weight.value}</div>
                        <div className="text-[9.5px] opacity-80 mt-1">{weight.label}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bubble Color Presets & Custom Pickers */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-4">
                <div>
                  <div className="text-xs sm:text-sm font-bold text-white">Bubble Color Presets &amp; CSS Variables</div>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Customize left assistant and right user bubble background and text colors.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {BUBBLE_COLOR_PRESETS.map((preset) => {
                    const isActivePreset =
                      bubbleAppearance.bubbleBgLeft.toLowerCase() === preset.bubbleBgLeft.toLowerCase() &&
                      bubbleAppearance.bubbleTextLeft.toLowerCase() === preset.bubbleTextLeft.toLowerCase() &&
                      bubbleAppearance.bubbleBgRight.toLowerCase() === preset.bubbleBgRight.toLowerCase() &&
                      bubbleAppearance.bubbleTextRight.toLowerCase() === preset.bubbleTextRight.toLowerCase();

                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          updateBubbleAppearance({
                            bubbleBgLeft: preset.bubbleBgLeft,
                            bubbleTextLeft: preset.bubbleTextLeft,
                            bubbleBgRight: preset.bubbleBgRight,
                            bubbleTextRight: preset.bubbleTextRight,
                          })
                        }
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                          isActivePreset
                            ? 'bg-amber-500/15 border-amber-500/80 ring-1 ring-amber-500/30'
                            : 'bg-neutral-900/80 border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white">{preset.name}</span>
                          {isActivePreset && <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        </div>
                        <p className="text-[10.5px] text-neutral-400 leading-snug">{preset.description}</p>
                      </button>
                    );
                  })}
                </div>

                {/* 4 Color Pickers + Hex Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2">
                    <div className="text-[11px] font-semibold text-neutral-200 flex items-center justify-between">
                      <span>Left Bubble Background</span>
                      <code className="text-[10px] text-neutral-400 font-mono">--bubble-bg-left</code>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        aria-label="Left bubble background color picker"
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(bubbleAppearance.bubbleBgLeft) ? bubbleAppearance.bubbleBgLeft : DEFAULT_BUBBLE_APPEARANCE.bubbleBgLeft}
                        onChange={(e) => updateBubbleAppearance({ bubbleBgLeft: e.target.value })}
                        className="w-9 h-8 rounded cursor-pointer bg-transparent border border-neutral-700 p-0.5 shrink-0"
                      />
                      <input
                        type="text"
                        value={bubbleAppearance.bubbleBgLeft}
                        onChange={(e) => updateBubbleAppearance({ bubbleBgLeft: e.target.value })}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-xs font-mono text-neutral-200 focus:outline-hidden focus:border-amber-500/50"
                      />
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2">
                    <div className="text-[11px] font-semibold text-neutral-200 flex items-center justify-between">
                      <span>Left Bubble Font Color</span>
                      <code className="text-[10px] text-neutral-400 font-mono">--bubble-text-left</code>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        aria-label="Left bubble text color picker"
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(bubbleAppearance.bubbleTextLeft) ? bubbleAppearance.bubbleTextLeft : DEFAULT_BUBBLE_APPEARANCE.bubbleTextLeft}
                        onChange={(e) => updateBubbleAppearance({ bubbleTextLeft: e.target.value })}
                        className="w-9 h-8 rounded cursor-pointer bg-transparent border border-neutral-700 p-0.5 shrink-0"
                      />
                      <input
                        type="text"
                        value={bubbleAppearance.bubbleTextLeft}
                        onChange={(e) => updateBubbleAppearance({ bubbleTextLeft: e.target.value })}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-xs font-mono text-neutral-200 focus:outline-hidden focus:border-amber-500/50"
                      />
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2">
                    <div className="text-[11px] font-semibold text-neutral-200 flex items-center justify-between">
                      <span>Right Bubble Background</span>
                      <code className="text-[10px] text-neutral-400 font-mono">--bubble-bg-right</code>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        aria-label="Right bubble background color picker"
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(bubbleAppearance.bubbleBgRight) ? bubbleAppearance.bubbleBgRight : DEFAULT_BUBBLE_APPEARANCE.bubbleBgRight}
                        onChange={(e) => updateBubbleAppearance({ bubbleBgRight: e.target.value })}
                        className="w-9 h-8 rounded cursor-pointer bg-transparent border border-neutral-700 p-0.5 shrink-0"
                      />
                      <input
                        type="text"
                        value={bubbleAppearance.bubbleBgRight}
                        onChange={(e) => updateBubbleAppearance({ bubbleBgRight: e.target.value })}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-xs font-mono text-neutral-200 focus:outline-hidden focus:border-amber-500/50"
                      />
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2">
                    <div className="text-[11px] font-semibold text-neutral-200 flex items-center justify-between">
                      <span>Right Bubble Font Color</span>
                      <code className="text-[10px] text-neutral-400 font-mono">--bubble-text-right</code>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        aria-label="Right bubble text color picker"
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(bubbleAppearance.bubbleTextRight) ? bubbleAppearance.bubbleTextRight : DEFAULT_BUBBLE_APPEARANCE.bubbleTextRight}
                        onChange={(e) => updateBubbleAppearance({ bubbleTextRight: e.target.value })}
                        className="w-9 h-8 rounded cursor-pointer bg-transparent border border-neutral-700 p-0.5 shrink-0"
                      />
                      <input
                        type="text"
                        value={bubbleAppearance.bubbleTextRight}
                        onChange={(e) => updateBubbleAppearance({ bubbleTextRight: e.target.value })}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-xs font-mono text-neutral-200 focus:outline-hidden focus:border-amber-500/50"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: TOKEN USAGE & ANALYTICS VISUALIZATION */}
          {activeTab === 'analytics' && (
            <div className="space-y-4">
              <TokenUsageAnalytics
                sessions={sessions}
                activeSessionId={activeSessionId}
                onSelectSession={(id) => {
                  onSelectSession?.(id);
                  onClose();
                }}
              />
            </div>
          )}

          {/* TAB: FEEDBACK & QUALITY ANALYTICS */}
          {activeTab === 'feedback' && (
            <div className="space-y-4">
              <FeedbackAnalyticsTab
                sessions={sessions}
                onSelectSession={(id) => {
                  onSelectSession?.(id);
                  onClose();
                }}
              />
            </div>
          )}

          {/* TAB 2: MODEL & SYSTEM PROMPT */}
          {activeTab === 'model' && (
            <div className="space-y-4">
              {/* AI Model Version Selector */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-neutral-200 font-semibold text-xs sm:text-sm">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Default AI Model Architecture</span>
                  </div>
                  <span className="text-[11px] text-amber-400 font-mono">
                    {AI_MODELS.find(m => m.id === selectedModelVersion)?.name || 'Bolex 3.8 Turbo'}
                  </span>
                </div>
                <p className="text-[11px] text-neutral-400 leading-relaxed">
                  Configure the default neural intelligence tier for new conversations. Bolex 4.0 Omni and Bolex o1 Deep Thinker are exclusive to Bolex Plus and Ultra members.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {AI_MODELS.map((model) => {
                    const isLocked = Boolean(model.isLockedForFree && isFreeTier);
                    const isSelected = selectedModelVersion === model.id || (!selectedModelVersion && model.id === 'bolex-3.8');

                    return (
                      <button
                        key={model.id}
                        type="button"
                        onClick={() => {
                          if (isLocked) {
                            onOpenBolexPlus?.();
                            onClose();
                            return;
                          }
                          onSelectModelVersion?.(model.id);
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                          isSelected
                            ? 'bg-neutral-900 border-amber-500/80 shadow-xs shadow-amber-500/10 ring-1 ring-amber-500/30'
                            : isLocked
                            ? 'bg-neutral-900/40 border-neutral-800/80 hover:border-amber-500/40 hover:bg-amber-950/10'
                            : 'bg-neutral-900/60 border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-1.5 font-bold text-xs text-white">
                            <span>{model.name}</span>
                            <span className={`px-1.5 py-0.2 rounded text-[9.5px] font-bold border ${model.tagColor}`}>
                              {model.versionNumber}
                            </span>
                            {isLocked && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center gap-0.5">
                                <Lock className="w-2.5 h-2.5" />
                                <span>{model.requiredTier === 'ultra' ? 'ULTRA' : 'PLUS'}</span>
                              </span>
                            )}
                          </div>
                          {isLocked ? (
                            <span className="text-[10px] text-amber-400 font-semibold flex items-center gap-1">
                              <span>Upgrade</span>
                            </span>
                          ) : isSelected ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : null}
                        </div>
                        <p className="text-[10.5px] text-neutral-400 leading-snug line-clamp-2">
                          {model.description}
                        </p>
                        <div className="flex items-center justify-between text-[10px] text-neutral-500 pt-1 border-t border-neutral-800/80">
                          <span>⚡ {model.speed}</span>
                          <span>🧠 {model.intelligence}</span>
                          <span>📚 {model.contextLength}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Unpaid / Free API Key Guide Banner */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs sm:text-sm">
                    <KeyRound className="w-4 h-4" />
                    <span>API Key &amp; Free Tier Compatibility</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                      isBackendConnected
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                    }`}
                  >
                    {isBackendConnected ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Key Connected</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-3 h-3" />
                        <span>Setup via Settings</span>
                      </>
                    )}
                  </span>
                </div>

                <p className="text-neutral-300 text-xs leading-relaxed">
                  <strong className="text-white font-medium">Does Bolex need an API key?</strong> Yes, Bolex communicates with the cloud intelligence engine through Gemini endpoints.
                </p>
                <p className="text-neutral-300 text-xs leading-relaxed">
                  <strong className="text-white font-medium">Does an unpaid key work?</strong> <span className="text-emerald-300 font-medium">Yes, 100%!</span> Bolex supports standard free tier quota.
                </p>

                <div className="p-2.5 rounded-lg bg-neutral-900 border border-neutral-800/80 flex items-start gap-2.5 text-xs text-neutral-400">
                  <ShieldCheck className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-neutral-200 font-medium">How to connect:</span>{' '}
                    Keys in AI Studio are managed via the platform's <strong className="text-neutral-200">Settings &gt; Secrets</strong> menu (<code className="text-amber-300 font-mono text-[11px]">GEMINI_API_KEY</code>).
                  </div>
                </div>
              </div>

              {/* Temperature Control */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <label htmlFor="temperature-slider" className="text-xs font-semibold text-neutral-200">
                    Creativity &amp; Temperature
                  </label>
                  <span className="font-mono text-xs text-amber-400 px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800">
                    {localTemp.toFixed(2)}
                  </span>
                </div>
                <input
                  id="temperature-slider"
                  type="range"
                  min="0"
                  max="1.5"
                  step="0.05"
                  value={localTemp}
                  onChange={(e) => setLocalTemp(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
                <div className="flex justify-between text-[11px] text-neutral-400">
                  <span>0.0 (Precise / Code)</span>
                  <span>0.7 (Balanced)</span>
                  <span>1.5 (Creative)</span>
                </div>
              </div>

              {/* Custom System Prompt */}
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="custom-system-prompt" className="text-xs font-semibold text-neutral-200 flex items-center gap-1.5">
                    <FileCode2 className="w-3.5 h-3.5 text-amber-400" />
                    <span>Custom System Instructions (Active Session)</span>
                  </label>
                </div>
                <textarea
                  id="custom-system-prompt"
                  value={localPrompt}
                  onChange={(e) => setLocalPrompt(e.target.value)}
                  rows={3}
                  placeholder="e.g., Always respond with concise bullet points and provide code examples in TypeScript..."
                  className="w-full px-3 py-2 rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-200 text-xs focus:outline-hidden focus:border-amber-500/50 resize-none font-mono"
                />
                <div className="text-[11px] text-neutral-400">
                  Appended to persona instructions to customize answers for this chat.
                </div>
              </div>

              {/* Browser Extension Promo */}
              {onOpenExtension && (
                <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                      <Chrome className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white">Browser Extension Package</div>
                      <div className="text-[11px] text-neutral-400">Install Bolex directly in Chrome, Edge, or Brave</div>
                    </div>
                  </div>
                  <button
                    id="settings-open-extension-btn"
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenExtension();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-750 text-amber-400 hover:text-amber-300 text-xs font-medium border border-neutral-700 transition-colors shrink-0"
                  >
                    Get Extension
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: WEB SPEECH NARRATION */}
          {activeTab === 'voice' && (
            <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs sm:text-sm">
                  <Volume2 className="w-4 h-4" />
                  <span>Web Speech API Narration</span>
                </div>
                <button
                  type="button"
                  onClick={handleTestSpeech}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                    isTestingSpeech
                      ? 'bg-rose-950/70 text-rose-300 border border-rose-800'
                      : 'bg-neutral-800 hover:bg-neutral-750 text-neutral-200 border border-neutral-700'
                  }`}
                >
                  {isTestingSpeech ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Test Voice</span>
                    </>
                  )}
                </button>
              </div>

              {/* Auto-Narrate Toggle */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-900 border border-neutral-850">
                <div className="flex items-center gap-2">
                  <Headphones className="w-4 h-4 text-amber-400" />
                  <div>
                    <div className="text-xs font-semibold text-neutral-200">Auto-Narrate Responses</div>
                    <div className="text-[11px] text-neutral-400">Automatically read AI answers aloud when completed</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => speechManager.setAutoNarrate(!speechState.autoNarrate)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                    speechState.autoNarrate ? 'bg-amber-500' : 'bg-neutral-800'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                      speechState.autoNarrate ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* AI Narration Pace / Read Speed Slider */}
              <div className="space-y-2.5 p-3 rounded-lg bg-neutral-900 border border-neutral-850">
                <div className="flex items-center justify-between">
                  <label htmlFor="speech-rate-slider" className="text-xs font-semibold text-neutral-200 flex items-center gap-1.5">
                    <Gauge className="w-3.5 h-3.5 text-amber-400" />
                    <span>Narration Pace &amp; Read Speed</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-neutral-400">
                      {speechState.rate <= 0.75
                        ? 'Slow'
                        : speechState.rate <= 0.95
                        ? 'Relaxed'
                        : speechState.rate <= 1.05
                        ? 'Normal'
                        : speechState.rate <= 1.35
                        ? 'Brisk'
                        : speechState.rate <= 1.75
                        ? 'Fast'
                        : 'Ultra Fast'}
                    </span>
                    <span className="font-mono text-amber-400 text-xs px-2 py-0.5 rounded bg-neutral-950 border border-neutral-800 font-semibold">
                      {speechState.rate.toFixed(2)}x
                    </span>
                  </div>
                </div>

                {/* Range Slider */}
                <input
                  id="speech-rate-slider"
                  type="range"
                  min="0.5"
                  max="2.5"
                  step="0.05"
                  value={speechState.rate}
                  onChange={(e) => speechManager.setReadSpeed(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />

                <div className="flex justify-between text-[10px] text-neutral-400 font-mono">
                  <span>0.5x (Slow)</span>
                  <span>1.0x (Normal)</span>
                  <span>1.5x (Brisk)</span>
                  <span>2.0x (Fast)</span>
                  <span>2.5x (Ultra)</span>
                </div>

                {/* Quick Preset Buttons */}
                <div className="pt-1 flex items-center gap-1.5">
                  <span className="text-[10px] text-neutral-400 font-medium mr-1">Presets:</span>
                  {[0.75, 1.0, 1.25, 1.5, 2.0].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => speechManager.setReadSpeed(rate)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors border ${
                        Math.abs(speechState.rate - rate) < 0.02
                          ? 'bg-amber-500 text-neutral-950 font-bold border-amber-400 shadow-xs'
                          : 'bg-neutral-950 text-neutral-400 hover:text-white border-neutral-800 hover:bg-neutral-850'
                      }`}
                    >
                      {rate}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Voice Selector if browser has multiple voices */}
              {availableVoices.length > 0 && (
                <div className="space-y-1 text-xs">
                  <label className="text-neutral-300 font-medium">Synthesizer Voice</label>
                  <select
                    value={speechState.voiceURI}
                    onChange={(e) => speechManager.setVoiceURI(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-200 text-xs focus:outline-hidden focus:border-amber-500/50"
                  >
                    <option value="">Default System Natural Voice</option>
                    {availableVoices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-neutral-800 bg-neutral-900/50 flex items-center justify-between gap-2">
          <div className="text-[11px] text-neutral-400 hidden sm:flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Bolex Intelligence &amp; Analytics Dashboard</span>
            {onOpenUpdateHistory && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenUpdateHistory();
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-800 hover:bg-neutral-700 text-amber-300 border border-neutral-700 transition-colors cursor-pointer"
                title="View Update History & Release Chart"
              >
                <History className="w-3 h-3" />
                <span>Release Chart</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <button
              id="cancel-settings-btn"
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors"
            >
              Close
            </button>
            <button
              id="save-settings-btn"
              type="button"
              onClick={handleSave}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-neutral-950 transition-colors shadow-xs"
            >
              Apply Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
