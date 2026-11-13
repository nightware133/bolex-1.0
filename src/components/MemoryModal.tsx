import React, { useState, useEffect } from 'react';
import {
  Brain,
  Sparkles,
  Sliders,
  History,
  Trash2,
  Plus,
  Check,
  X,
  Compass,
  MessageSquare,
  Thermometer,
  Zap,
  Tag,
  ShieldCheck,
  AlertCircle,
  Lightbulb,
} from 'lucide-react';
import {
  UserMemory,
  UserPreferences,
  getAllMemories,
  addMemory,
  updateMemory,
  deleteMemory,
  clearAllMemories,
  getStoredPreferences,
  savePreferences,
  MEMORIES_UPDATED_EVENT,
  PREFERENCES_UPDATED_EVENT,
  FEEDBACK_LEARNING_KEY,
  FeedbackLearningRecord,
  ResponseStyle,
  TemperatureUnit,
} from '../lib/learningEngine';

interface MemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MemoryModal: React.FC<MemoryModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'memories' | 'preferences' | 'feedback'>('memories');
  const [memories, setMemories] = useState<UserMemory[]>(() => getAllMemories());
  const [preferences, setPreferences] = useState<UserPreferences>(() => getStoredPreferences());
  const [feedbackHistory, setFeedbackHistory] = useState<FeedbackLearningRecord[]>([]);

  // New Memory input state
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<UserMemory['category']>('preference');
  const [isAdding, setIsAdding] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // New Topic tag input
  const [topicInput, setTopicInput] = useState('');

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleMemoriesUpdate = (e: any) => {
      setMemories(e.detail || getAllMemories());
    };
    const handlePreferencesUpdate = (e: any) => {
      setPreferences(e.detail || getStoredPreferences());
    };

    window.addEventListener(MEMORIES_UPDATED_EVENT, handleMemoriesUpdate);
    window.addEventListener(PREFERENCES_UPDATED_EVENT, handlePreferencesUpdate);

    // Load feedback history
    try {
      const raw = localStorage.getItem(FEEDBACK_LEARNING_KEY);
      if (raw) setFeedbackHistory(JSON.parse(raw));
    } catch {}

    return () => {
      window.removeEventListener(MEMORIES_UPDATED_EVENT, handleMemoriesUpdate);
      window.removeEventListener(PREFERENCES_UPDATED_EVENT, handlePreferencesUpdate);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleActive = async (memory: UserMemory) => {
    const updated = await updateMemory(memory.id, { active: !memory.active });
    if (updated) {
      setMemories(getAllMemories());
      showToast(`Memory ${updated.active ? 'activated' : 'paused'}`);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteMemory(id);
    setMemories(getAllMemories());
    showToast('Memory removed');
  };

  const handleClearAll = async () => {
    if (confirm('Are you sure you want to clear all stored memories? The AI will start with a fresh slate.')) {
      await clearAllMemories();
      setMemories([]);
      showToast('All memories cleared');
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;

    try {
      await addMemory(newContent.trim(), newCategory, 'explicit_input', 1.0);
      setNewContent('');
      setIsAdding(false);
      setMemories(getAllMemories());
      showToast('New memory saved to AI brain');
    } catch (err: any) {
      alert(err?.message || 'Failed to save memory');
    }
  };

  const handlePreferenceChange = async (updates: Partial<UserPreferences>) => {
    const updated = await savePreferences(updates);
    setPreferences(updated);
    showToast('Preferences updated');
  };

  const handleAddTopic = () => {
    const t = topicInput.trim();
    if (t && !preferences.favoriteTopics.includes(t)) {
      const updatedTopics = [...preferences.favoriteTopics, t];
      handlePreferenceChange({ favoriteTopics: updatedTopics });
      setTopicInput('');
    }
  };

  const handleRemoveTopic = (topic: string) => {
    const updatedTopics = preferences.favoriteTopics.filter((t) => t !== topic);
    handlePreferenceChange({ favoriteTopics: updatedTopics });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl border border-slate-800 bg-slate-900/95 shadow-2xl text-slate-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-500 text-white shadow-lg shadow-purple-500/20">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                AI Memory & Learning
                <span className="rounded-full bg-purple-500/20 px-2 py-0.5 text-[11px] font-semibold text-purple-300 border border-purple-500/30">
                  {memories.filter((m) => m.active).length} Active Memories
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Personalized context, learned preferences, and feedback loop
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center border-b border-slate-800 bg-slate-950/40 px-6">
          <button
            type="button"
            onClick={() => setActiveTab('memories')}
            className={`flex items-center gap-2 border-b-2 py-3 px-3 text-sm font-semibold transition ${
              activeTab === 'memories'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Brain className="w-4 h-4" />
            Learned Memories ({memories.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preferences')}
            className={`flex items-center gap-2 border-b-2 py-3 px-3 text-sm font-semibold transition ${
              activeTab === 'preferences'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className="w-4 h-4" />
            User Preferences
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('feedback')}
            className={`flex items-center gap-2 border-b-2 py-3 px-3 text-sm font-semibold transition ${
              activeTab === 'feedback'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-4 h-4" />
            Feedback Learning ({feedbackHistory.length})
          </button>
        </div>

        {/* Success Toast */}
        {successToast && (
          <div className="absolute top-20 right-6 z-50 flex items-center gap-2 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-white shadow-xl animate-in slide-in-from-top-2">
            <Check className="w-4 h-4" />
            {successToast}
          </div>
        )}

        {/* Tab Content Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: LEARNED MEMORIES */}
          {activeTab === 'memories' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-white">Knowledge Vault About You</h4>
                  <p className="text-xs text-slate-400">
                    The assistant continuously learns your preferences and previous interactions to tailor its answers.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAdding(!isAdding)}
                    className="flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 px-3 py-1.5 text-xs font-semibold text-white shadow-lg transition"
                  >
                    <Plus className="w-4 h-4" />
                    {isAdding ? 'Cancel' : 'Teach New Memory'}
                  </button>
                  {memories.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-3 py-1.5 text-xs font-medium text-red-400 transition"
                    >
                      Clear All
                    </button>
                  )}
                </div>
              </div>

              {/* Add Memory Form */}
              {isAdding && (
                <form
                  onSubmit={handleAddMemory}
                  className="rounded-2xl border border-purple-500/40 bg-purple-950/20 p-4 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
                    <Sparkles className="w-4 h-4" />
                    Teach the AI a new rule or preference:
                  </div>
                  <textarea
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    placeholder="e.g. Always format SQL queries with uppercase keywords, or Remember that my preferred weather unit is Celsius."
                    rows={2}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
                    autoFocus
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400">Category:</span>
                      <select
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value as any)}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200 focus:border-purple-500"
                      >
                        <option value="preference">Preference</option>
                        <option value="fact">Fact</option>
                        <option value="work_context">Work Context</option>
                        <option value="communication_style">Communication Style</option>
                        <option value="interest">Interest</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      disabled={!newContent.trim()}
                      className="rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-1.5 text-xs font-bold text-white transition disabled:opacity-50"
                    >
                      Save Memory
                    </button>
                  </div>
                </form>
              )}

              {/* Memory Cards List */}
              {memories.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-slate-400">
                  <Brain className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                  <p className="text-sm font-medium">No stored memories yet.</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Ask questions or use the "Teach New Memory" button above to give the assistant context.
                  </p>
                </div>
              ) : (
                <div className="grid gap-2.5">
                  {memories.map((mem) => {
                    const sourceLabel =
                      mem.source === 'feedback_learning'
                        ? 'Learned from Feedback'
                        : mem.source === 'interaction_extraction'
                        ? 'Auto-Learned in Chat'
                        : 'Added Manually';
                    const sourceColor =
                      mem.source === 'feedback_learning'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        : mem.source === 'interaction_extraction'
                        ? 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                        : 'bg-purple-500/20 text-purple-300 border-purple-500/30';

                    return (
                      <div
                        key={mem.id}
                        className={`rounded-2xl border p-3.5 transition flex items-start justify-between gap-3 ${
                          mem.active
                            ? 'border-slate-800 bg-slate-800/40 hover:border-slate-700'
                            : 'border-slate-800/50 bg-slate-900/30 opacity-60'
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm ${mem.active ? 'text-slate-100 font-medium' : 'text-slate-400 line-through'}`}>
                            {mem.content}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px]">
                            <span className="rounded-md bg-slate-700/50 px-2 py-0.5 text-slate-300 uppercase font-semibold text-[10px]">
                              {mem.category.replace('_', ' ')}
                            </span>
                            <span className={`rounded-md border px-2 py-0.5 font-medium ${sourceColor}`}>
                              {sourceLabel}
                            </span>
                            <span className="text-slate-500">
                              {new Date(mem.updatedAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(mem)}
                            className={`rounded-xl px-2.5 py-1 text-xs font-semibold transition ${
                              mem.active
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-slate-800 text-slate-400 hover:text-white'
                            }`}
                            title={mem.active ? 'Memory active in future chats' : 'Paused memory'}
                          >
                            {mem.active ? 'Active' : 'Paused'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(mem.id)}
                            className="rounded-xl p-1.5 text-slate-400 hover:bg-red-500/20 hover:text-red-400 transition"
                            title="Delete memory"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: USER PREFERENCES */}
          {activeTab === 'preferences' && (
            <div className="space-y-6">
              {/* Weather Units Preference */}
              <div className="rounded-2xl border border-slate-800 bg-slate-800/30 p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-blue-500/20 p-2 text-blue-400">
                    <Thermometer className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Default Weather Unit</h4>
                    <p className="text-xs text-slate-400">
                      Used when answering questions like "What's the weather in London?"
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handlePreferenceChange({ temperatureUnit: 'celsius' })}
                    className={`rounded-xl border p-3 text-left transition ${
                      preferences.temperatureUnit === 'celsius'
                        ? 'border-blue-500 bg-blue-500/20 text-white font-semibold'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-base font-bold">Celsius (°C)</div>
                    <div className="text-xs opacity-75">Metric system (default worldwide)</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePreferenceChange({ temperatureUnit: 'fahrenheit' })}
                    className={`rounded-xl border p-3 text-left transition ${
                      preferences.temperatureUnit === 'fahrenheit'
                        ? 'border-blue-500 bg-blue-500/20 text-white font-semibold'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-base font-bold">Fahrenheit (°F)</div>
                    <div className="text-xs opacity-75">Imperial system</div>
                  </button>
                </div>
              </div>

              {/* Response Style Preference */}
              <div className="rounded-2xl border border-slate-800 bg-slate-800/30 p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-emerald-500/20 p-2 text-emerald-400">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Response Style & Tone</h4>
                    <p className="text-xs text-slate-400">
                      Control the verbosity and cognitive depth of future answers.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {(['concise', 'balanced', 'detailed', 'technical'] as ResponseStyle[]).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => handlePreferenceChange({ responseStyle: style })}
                      className={`rounded-xl border p-2.5 text-center capitalize text-xs font-semibold transition ${
                        preferences.responseStyle === style
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                          : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              {/* Default Location */}
              <div className="rounded-2xl border border-slate-800 bg-slate-800/30 p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-amber-500/20 p-2 text-amber-400">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Default City / Location</h4>
                    <p className="text-xs text-slate-400">
                      When you ask "What's the weather?" without specifying a city, this city is used.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={preferences.defaultCity}
                    onChange={(e) => handlePreferenceChange({ defaultCity: e.target.value })}
                    placeholder="e.g. London, Tokyo, San Francisco"
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Topics of Interest Tags */}
              <div className="rounded-2xl border border-slate-800 bg-slate-800/30 p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-purple-500/20 p-2 text-purple-400">
                    <Tag className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Favorite Topics of Interest</h4>
                    <p className="text-xs text-slate-400">
                      The AI prioritizes these areas when presenting news headlines and insights.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {preferences.favoriteTopics.map((topic) => (
                    <span
                      key={topic}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-purple-500/20 px-2.5 py-1 text-xs font-semibold text-purple-300 border border-purple-500/30"
                    >
                      {topic}
                      <button
                        type="button"
                        onClick={() => handleRemoveTopic(topic)}
                        className="hover:text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={topicInput}
                      onChange={(e) => setTopicInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTopic())}
                      placeholder="Add topic (e.g. Robotics)..."
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200 placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddTopic}
                      className="rounded-lg bg-purple-600 p-1 text-white hover:bg-purple-500"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Custom Directives */}
              <div className="rounded-2xl border border-slate-800 bg-slate-800/30 p-4 space-y-2">
                <h4 className="text-sm font-bold text-white">Custom System Directives</h4>
                <p className="text-xs text-slate-400">
                  Persistent instructions applied to every session.
                </p>
                <textarea
                  value={preferences.customDirectives}
                  onChange={(e) => handlePreferenceChange({ customDirectives: e.target.value })}
                  placeholder="e.g. Always include a quick takeaway summary at the end of answers."
                  rows={2}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* TAB 3: FEEDBACK LEARNING */}
          {activeTab === 'feedback' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-bold text-white">Continuous Feedback Learning Loop</h4>
                <p className="text-xs text-slate-400">
                  Every time you rate a response or submit constructive tags, the AI extracts key takeaways to avoid repeated mistakes.
                </p>
              </div>

              {feedbackHistory.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-slate-400">
                  <Lightbulb className="w-10 h-10 text-amber-500/50 mx-auto mb-2" />
                  <p className="text-sm font-medium">No feedback learning records yet.</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Rate any assistant message using the thumbs or star widget at the bottom of a response to train the AI.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {feedbackHistory.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-800 bg-slate-800/40 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className={`font-bold ${item.rating >= 4 ? 'text-emerald-400' : item.rating <= 2 ? 'text-red-400' : 'text-amber-400'}`}>
                            {'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}
                          </span>
                          <span className="text-slate-400">Rating {item.rating}/5</span>
                        </div>
                        <span className="text-slate-500 text-[11px]">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      {item.tags && item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md bg-white/5 border border-white/10 px-2 py-0.5 text-[11px] text-slate-300"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {item.comment && (
                        <p className="text-xs text-slate-300 italic bg-black/20 p-2 rounded-lg">
                          "{item.comment}"
                        </p>
                      )}

                      {item.learnedTakeaway && (
                        <div className="rounded-xl bg-purple-950/30 border border-purple-500/30 p-2.5 text-xs flex items-start gap-2 text-purple-200">
                          <Sparkles className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold block text-purple-300">Learned Takeaway:</span>
                            {item.learnedTakeaway}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-800 bg-slate-950/60 px-6 py-3.5 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Zero PII leaks · Private to your session and account
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 hover:bg-slate-700 px-4 py-1.5 text-xs font-semibold text-white transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
