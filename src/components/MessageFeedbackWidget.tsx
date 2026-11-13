import React, { useState, useEffect } from 'react';
import { Star, Check, MessageSquare, Edit3, ThumbsUp, ThumbsDown, Sparkles, Brain, Tag } from 'lucide-react';
import { FeedbackCategory, MessageFeedback } from '../types';
import { getMessageFeedback, saveMessageFeedback, FEEDBACK_UPDATED_EVENT } from '../lib/feedbackManager';
import { learnFromExplicitFeedback, UserMemory } from '../lib/learningEngine';

interface MessageFeedbackWidgetProps {
  messageId: string;
  sessionId: string;
  sessionTitle: string;
  model: string;
  userPromptSnippet?: string;
  assistantResponseSnippet?: string;
  onOpenMemoryModal?: () => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Needs Improvement',
  2: 'Partially Helpful',
  3: 'Acceptable',
  4: 'Very Good',
  5: 'Outstanding & Accurate',
};

const CATEGORIES: { id: FeedbackCategory; label: string }[] = [
  { id: 'accuracy', label: 'Accuracy' },
  { id: 'code_quality', label: 'Code Quality' },
  { id: 'formatting', label: 'Formatting' },
  { id: 'speed', label: 'Speed' },
  { id: 'completeness', label: 'Completeness' },
  { id: 'general', label: 'General' },
];

const QUICK_TAGS = [
  'Helpful',
  'Accurate',
  'Too verbose',
  'Too brief',
  'Needs more detail',
  'Inaccurate code',
  'Great code',
  'Unclear',
];

export const MessageFeedbackWidget: React.FC<MessageFeedbackWidgetProps> = ({
  messageId,
  sessionId,
  sessionTitle,
  model,
  userPromptSnippet,
  assistantResponseSnippet,
  onOpenMemoryModal,
}) => {
  const [feedback, setFeedback] = useState<MessageFeedback | null>(() => getMessageFeedback(messageId));
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [selectedRating, setSelectedRating] = useState<number>(feedback?.rating || 0);
  const [comment, setComment] = useState<string>(feedback?.comment || '');
  const [category, setCategory] = useState<FeedbackCategory>(feedback?.category || 'general');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [isSavedRecently, setIsSavedRecently] = useState<boolean>(false);
  const [learnedMemory, setLearnedMemory] = useState<UserMemory | null>(null);

  useEffect(() => {
    const handleUpdate = () => {
      const current = getMessageFeedback(messageId);
      setFeedback(current);
      if (current) {
        setSelectedRating(current.rating);
        setComment(current.comment || '');
        setCategory(current.category || 'general');
      }
    };

    window.addEventListener(FEEDBACK_UPDATED_EVENT, handleUpdate);
    return () => window.removeEventListener(FEEDBACK_UPDATED_EVENT, handleUpdate);
  }, [messageId]);

  const triggerLearning = async (rating: number, tags: string[], comm: string) => {
    try {
      const mem = await learnFromExplicitFeedback({
        messageId,
        rating,
        tags,
        comment: comm,
        assistantSnippet: assistantResponseSnippet,
        userPromptSnippet,
      });
      if (mem) {
        setLearnedMemory(mem);
        setTimeout(() => setLearnedMemory(null), 8000);
      }
    } catch (e) {
      console.warn('[FeedbackWidget] Learning trigger error:', e);
    }
  };

  const handleStarClick = (rating: number) => {
    setSelectedRating(rating);
    setIsDrawerOpen(true);
    const saved = saveMessageFeedback({
      messageId,
      sessionId,
      sessionTitle,
      model,
      rating,
      comment: comment.trim() || undefined,
      category,
      userPromptSnippet,
      assistantResponseSnippet,
    });
    setFeedback(saved);
    setIsSavedRecently(true);
    setTimeout(() => setIsSavedRecently(false), 2500);

    triggerLearning(rating, selectedTags, comment);
  };

  const handleThumbsClick = (sentiment: 'up' | 'down') => {
    const rating = sentiment === 'up' ? 5 : 2;
    setSelectedRating(rating);
    setIsDrawerOpen(true);
    const defaultTag = sentiment === 'up' ? 'Helpful' : 'Needs more detail';
    const newTags = selectedTags.includes(defaultTag) ? selectedTags : [...selectedTags, defaultTag];
    setSelectedTags(newTags);

    const saved = saveMessageFeedback({
      messageId,
      sessionId,
      sessionTitle,
      model,
      rating,
      comment: comment.trim() || undefined,
      category,
      userPromptSnippet,
      assistantResponseSnippet,
    });
    setFeedback(saved);
    setIsSavedRecently(true);
    setTimeout(() => setIsSavedRecently(false), 2500);

    triggerLearning(rating, newTags, comment);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSaveDetailedFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRating) return;

    const saved = saveMessageFeedback({
      messageId,
      sessionId,
      sessionTitle,
      model,
      rating: selectedRating,
      comment: comment.trim() || undefined,
      category,
      userPromptSnippet,
      assistantResponseSnippet,
    });
    setFeedback(saved);
    setIsDrawerOpen(false);
    setIsSavedRecently(true);
    setTimeout(() => setIsSavedRecently(false), 3000);

    triggerLearning(selectedRating, selectedTags, comment);
  };

  const activeRating = hoverRating || selectedRating;

  return (
    <div className="mt-2.5 pt-2 border-t border-neutral-200/50 dark:border-neutral-800/60 text-xs select-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {/* Quick Thumbs */}
          <div className="flex items-center gap-0.5 border-r border-neutral-200 dark:border-neutral-800 pr-2">
            <button
              type="button"
              onClick={() => handleThumbsClick('up')}
              className={`p-1 rounded-md transition ${
                selectedRating >= 4
                  ? 'bg-emerald-500/20 text-emerald-500'
                  : 'text-neutral-400 hover:text-emerald-500 hover:bg-emerald-500/10'
              }`}
              title="Good response"
            >
              <ThumbsUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleThumbsClick('down')}
              className={`p-1 rounded-md transition ${
                selectedRating > 0 && selectedRating <= 2
                  ? 'bg-red-500/20 text-red-500'
                  : 'text-neutral-400 hover:text-red-500 hover:bg-red-500/10'
              }`}
              title="Needs improvement"
            >
              <ThumbsDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Star rating buttons */}
          <div className="flex items-center gap-0.5" role="radiogroup" aria-label="Rate response helpfulness">
            {[1, 2, 3, 4, 5].map((star) => {
              const isFilled = star <= activeRating;
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => handleStarClick(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  title={`${star} Star${star > 1 ? 's' : ''} - ${RATING_LABELS[star]}`}
                  className="p-1 rounded-md text-neutral-400 hover:text-amber-400 dark:hover:text-amber-300 transition-colors cursor-pointer"
                  aria-label={`Rate ${star} star`}
                >
                  <Star
                    className={`w-3.5 h-3.5 transition-all ${
                      isFilled
                        ? 'text-amber-500 fill-amber-400 scale-105'
                        : 'text-neutral-300 dark:text-neutral-600'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {activeRating > 0 && (
            <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400/90 ml-1">
              {RATING_LABELS[activeRating]}
            </span>
          )}
        </div>

        {/* Feedback status & expand trigger */}
        <div className="flex items-center gap-2">
          {isSavedRecently && (
            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
              <Check className="w-3 h-3" /> Feedback Saved
            </span>
          )}

          {feedback && !isDrawerOpen && (
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="inline-flex items-center gap-1 text-[10px] text-neutral-400 hover:text-neutral-200 dark:hover:text-neutral-300 transition-colors cursor-pointer"
            >
              <Edit3 className="w-2.5 h-2.5" />
              <span>{feedback.comment ? 'Edit Note' : 'Add Note'}</span>
            </button>
          )}
        </div>
      </div>

      {/* AI Learning Notification Banner */}
      {learnedMemory && (
        <div className="mt-2 rounded-xl bg-purple-500/10 border border-purple-500/30 p-2 text-xs flex items-center justify-between text-purple-200 animate-in fade-in duration-300">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
            <span>
              <strong className="text-purple-300">AI Learned:</strong> {learnedMemory.content}
            </span>
          </div>
          {onOpenMemoryModal && (
            <button
              type="button"
              onClick={onOpenMemoryModal}
              className="ml-2 underline text-[11px] font-semibold text-purple-400 hover:text-purple-300 shrink-0"
            >
              View Brain
            </button>
          )}
        </div>
      )}

      {/* Expandable Comment & Category Drawer */}
      {isDrawerOpen && (
        <form
          onSubmit={handleSaveDetailedFeedback}
          className="mt-2.5 p-3 rounded-xl bg-neutral-100/80 dark:bg-neutral-900/90 border border-neutral-200 dark:border-neutral-800 space-y-2.5 animate-in fade-in slide-in-from-top-1 duration-200"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5 text-purple-400" />
              Provide Feedback to Train the AI Assistant
            </span>
            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              className="text-[10px] text-neutral-400 hover:text-neutral-200 cursor-pointer"
            >
              Close
            </button>
          </div>

          {/* Quick Learning Tags */}
          <div>
            <label className="text-[10px] text-neutral-400 dark:text-neutral-500 block mb-1">
              Select key feedback tags (AI will personalize future answers):
            </label>
            <div className="flex flex-wrap gap-1">
              {QUICK_TAGS.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition cursor-pointer ${
                      isSelected
                        ? 'bg-purple-600 text-white font-semibold'
                        : 'bg-neutral-200/70 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-300 dark:hover:bg-neutral-700'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Written Feedback Textarea */}
          <div>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell the AI what to remember (e.g., 'Prefer Celsius for temperatures' or 'Be more concise in summaries')..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 text-xs text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-purple-500 resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              className="px-2.5 py-1 rounded-md text-[11px] text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1 rounded-md bg-purple-600 hover:bg-purple-500 text-white font-semibold text-[11px] shadow-xs transition-colors cursor-pointer flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              Save & Train AI
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
