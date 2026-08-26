import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../lib/api';
import { Conversation, AIMode, MoodType, Goal, InsightData } from '../types';
import { ModeSelector } from '../components/journal/ModeSelector';
import { MoodPicker } from '../components/common/MoodPicker';
import { TagBadge } from '../components/common/TagBadge';
import { Button } from '../components/common/Button';
import { DocumentAttachModal } from '../components/journal/DocumentAttachModal';
import { LoadingState } from '../components/common/LoadingState';
import { 
  Sparkles, 
  Send, 
  Paperclip, 
  Flame, 
  BookOpen, 
  Target, 
  Brain, 
  Star, 
  ArrowRight, 
  Clock, 
  Calendar,
  Compass,
  AlertCircle
} from 'lucide-react';

const DAILY_PROMPTS = [
  "What is one thing that brought you genuine energy today, and why?",
  "What challenge or tension did you face recently, and what did it reveal about your values?",
  "If you stepped back and looked at your week with complete compassion, what would you notice?",
  "What is a decision you have been putting off, and what fears or desires surround it?",
  "What boundary do you need to honor more fiercely right now?",
];

export const DashboardPage: React.FC = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  // Quick Composer State
  const [initialText, setInitialText] = useState('');
  const [selectedMode, setSelectedMode] = useState<AIMode>('reflect');
  const [selectedMood, setSelectedMood] = useState<MoodType | undefined>('good');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(['DailyCheckin']);
  const [attachedDocIds, setAttachedDocIds] = useState<string[]>([]);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dashboard Data State
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [insights, setInsights] = useState<InsightData | null>(null);
  const [loading, setLoading] = useState(true);

  // Daily prompt rotation
  const dailyPrompt = DAILY_PROMPTS[new Date().getDate() % DAILY_PROMPTS.length];

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [convs, gList, ins] = await Promise.all([
        api.getConversations(),
        api.getGoals(),
        api.getInsights().catch(() => null),
      ]);
      setConversations(convs);
      setGoals(gList);
      setInsights(ins);
    } catch (err: any) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = tagInput.trim().replace(/^#/, '');
      if (val && !tags.includes(val)) {
        setTags([...tags, val]);
        setTagInput('');
      }
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const handleToggleDoc = (docId: string) => {
    setAttachedDocIds(prev =>
      prev.includes(docId) ? prev.filter(id => id !== docId) : [...prev, docId]
    );
  };

  const handleStartReflection = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!initialText.trim()) return;

    setSubmitting(true);
    setError(null);

    try {
      // 1. Create conversation with initial message
      const title = initialText.slice(0, 45) + (initialText.length > 45 ? '...' : '');
      const { conversation } = await api.createConversation({
        title,
        mode: selectedMode,
        mood: selectedMood,
        tags,
        initialMessage: initialText.trim(),
        attachedDocumentIds: attachedDocIds,
      });

      // 2. Navigate to conversation journal page
      navigate(`/journal/${conversation.id}`);
    } catch (err: any) {
      console.error('Failed to start reflection:', err);
      setError(err?.message || 'Failed to start reflection. Please try again.');
      setSubmitting(false);
    }
  };

  const handleToggleFavorite = async (e: React.MouseEvent, convId: string, currentFav?: boolean) => {
    e.stopPropagation();
    try {
      await api.updateConversation(convId, { favorite: !currentFav });
      setConversations(prev =>
        prev.map(c => (c.id === convId ? { ...c, favorite: !currentFav } : c))
      );
    } catch (err) {
      console.error('Failed to toggle favorite:', err);
    }
  };

  const activeGoalsCount = goals.filter(g => g.status !== 'completed').length;

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user?.displayName?.split(' ')[0] || 'Reflector'}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Take a moment to pause, center your thoughts, and reflect with Gemini.
          </p>
        </div>

        {/* Quick streak / count badges */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
            <Flame className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              {insights?.reflectionStreakDays || 0} Day Streak
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
            <BookOpen className="w-4 h-4 text-indigo-500" />
            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              {conversations.length} Reflections
            </span>
          </div>
        </div>
      </div>

      {/* Daily Reflection Prompt Card */}
      <div className="rounded-2xl border border-zinc-200 bg-linear-to-r from-zinc-50 to-indigo-50/30 p-5 dark:border-zinc-800 dark:from-zinc-900 dark:to-indigo-950/20">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 rounded-xl mt-0.5">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 mb-1">
                Daily Socratic Prompt
              </p>
              <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200 leading-relaxed italic">
                "{dailyPrompt}"
              </p>
            </div>
          </div>
          <button
            onClick={() => setInitialText(dailyPrompt + '\n\n')}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 whitespace-nowrap cursor-pointer hover:underline"
          >
            Use Prompt →
          </button>
        </div>
      </div>

      {/* Main Quick Reflection Composer Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
          <span>New Journal Reflection</span>
        </h2>

        {error && (
          <div className="mb-4 flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleStartReflection} className="space-y-4">
          {/* Mode Selector */}
          <div>
            <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
              Reflection Mode
            </label>
            <ModeSelector selectedMode={selectedMode} onSelectMode={setSelectedMode} />
          </div>

          {/* Text Area */}
          <div>
            <textarea
              rows={4}
              value={initialText}
              onChange={(e) => setInitialText(e.target.value)}
              placeholder="What's on your mind? What happened today? How are you feeling about your goals or challenges? (Markdown supported)"
              className="w-full rounded-xl border border-zinc-300 p-4 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:ring-zinc-100"
              required
            />
          </div>

          {/* Mood, Tags, Documents Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              {/* Mood */}
              <div className="flex items-center gap-2">
                <span className="text-zinc-500 font-medium">Mood:</span>
                <MoodPicker selectedMood={selectedMood} onSelect={setSelectedMood} size="sm" />
              </div>

              {/* Document Attach Button */}
              <button
                type="button"
                onClick={() => setIsDocModalOpen(true)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 cursor-pointer"
              >
                <Paperclip className="w-3.5 h-3.5" />
                <span>
                  {attachedDocIds.length > 0
                    ? `${attachedDocIds.length} docs attached`
                    : 'Attach Vault Docs'}
                </span>
              </button>
            </div>

            {/* Submit Action Button */}
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={submitting}
              disabled={!initialText.trim()}
              rightIcon={<Send className="w-4 h-4" />}
            >
              Start Reflection
            </Button>
          </div>

          {/* Tags bar */}
          <div className="flex items-center gap-2 flex-wrap pt-2">
            <span className="text-zinc-400 text-xs">Tags:</span>
            {tags.map(t => (
              <TagBadge key={t} label={t} onRemove={() => handleRemoveTag(t)} />
            ))}
            <input
              type="text"
              placeholder="+ Add tag (Enter)"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
              className="rounded-md border border-dashed border-zinc-300 px-2 py-0.5 text-xs text-zinc-700 focus:outline-none focus:border-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
            />
          </div>
        </form>
      </div>

      {/* Grid: Recent Reflections & Active Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Reflections (2 cols on lg) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-zinc-500" />
              <span>Recent Reflections</span>
            </h3>
            <Link
              to="/history"
              className="text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              View all ({conversations.length}) →
            </Link>
          </div>

          {loading ? (
            <LoadingState height="h-40" />
          ) : conversations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E3D8] bg-[#FDFCF8] p-8 text-center text-xs text-[#706F5E] dark:border-[#2D2D26] dark:bg-[#1C1C18] space-y-3">
              <p>No reflections recorded yet. Use the composer above or load sample starter entries to explore features!</p>
              <button
                type="button"
                onClick={async () => {
                  setLoading(true);
                  try {
                    await api.seedData();
                    await loadDashboardData();
                  } catch (err: any) {
                    setError(err?.message || 'Failed to seed sample data');
                  } finally {
                    setLoading(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#5A5A40] text-white font-medium hover:bg-[#484833] transition-colors cursor-pointer text-xs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Load Sample Reflections & Goals</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {conversations.slice(0, 4).map(conv => (
                <div
                  key={conv.id}
                  onClick={() => navigate(`/journal/${conv.id}`)}
                  className="rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs hover:shadow-md hover:border-zinc-300 transition-all cursor-pointer dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-3 mb-1.5">
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {conv.title || 'Untitled Reflection'}
                    </h4>
                    <button
                      onClick={(e) => handleToggleFavorite(e, conv.id, conv.favorite)}
                      className="p-1 text-zinc-400 hover:text-amber-500 rounded-md cursor-pointer"
                      title={conv.favorite ? 'Unfavorite' : 'Favorite'}
                    >
                      <Star className={`w-4 h-4 ${conv.favorite ? 'text-amber-500 fill-amber-500' : ''}`} />
                    </button>
                  </div>

                  {conv.summary ? (
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 mb-3">
                      {conv.summary}
                    </p>
                  ) : conv.lastMessagePreview ? (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 italic line-clamp-1 mb-3">
                      "{conv.lastMessagePreview}"
                    </p>
                  ) : null}

                  <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-2 border-t border-zinc-100 dark:border-zinc-800/60">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(conv.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>

                    <div className="flex items-center gap-2">
                      {conv.mood && (
                        <span className="capitalize">{conv.mood}</span>
                      )}
                      {conv.mode && (
                        <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 dark:bg-zinc-800 capitalize">
                          {conv.mode.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Goals & Quick Insights Widget (1 col) */}
        <div className="space-y-6">
          {/* Goals Card */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Target className="w-4 h-4 text-blue-500" />
                <span>Active Goals</span>
              </h3>
              <Link
                to="/goals"
                className="text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                View all →
              </Link>
            </div>

            {goals.length === 0 ? (
              <div className="text-center py-6 text-xs text-zinc-500">
                <p className="mb-2">No goals tracked yet.</p>
                <Link
                  to="/goals"
                  className="text-xs text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
                >
                  + Add your first goal
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {goals.slice(0, 3).map(goal => (
                  <div key={goal.id} className="text-xs border-b border-zinc-100 pb-2.5 dark:border-zinc-800 last:border-0 last:pb-0">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate max-w-[170px]">
                        {goal.title}
                      </span>
                      <span className="text-[10px] text-zinc-400">{goal.progress || 0}%</span>
                    </div>
                    <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-blue-600 h-full rounded-full"
                        style={{ width: `${goal.progress || 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick AI Synthesis trigger */}
          <div className="rounded-2xl border border-zinc-200 bg-zinc-900 text-white p-5 shadow-xs dark:bg-zinc-100 dark:text-zinc-900">
            <h4 className="text-sm font-semibold mb-1 flex items-center gap-2">
              <Brain className="w-4 h-4 text-indigo-400 dark:text-indigo-600" />
              <span>Weekly AI Synthesis</span>
            </h4>
            <p className="text-xs text-zinc-300 dark:text-zinc-700 mb-4 leading-relaxed">
              Generate a synthesized review of your emotional patterns, insights, and breakthroughs over the past week.
            </p>
            <Link
              to="/insights"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 dark:bg-zinc-900 dark:text-white dark:hover:bg-zinc-800 text-xs font-medium transition-colors"
            >
              <span>Explore Insights</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Document Attach Modal */}
      <DocumentAttachModal
        isOpen={isDocModalOpen}
        onClose={() => setIsDocModalOpen(false)}
        attachedDocIds={attachedDocIds}
        onToggleDoc={handleToggleDoc}
      />
    </div>
  );
};
