import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { Conversation, MoodType } from '../types';
import { MOOD_OPTIONS } from '../components/common/MoodPicker';
import { TagBadge } from '../components/common/TagBadge';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { LoadingState } from '../components/common/LoadingState';
import { EmptyState } from '../components/common/EmptyState';
import { 
  Search, 
  Filter, 
  Star, 
  Calendar, 
  Trash2, 
  BookOpen, 
  Plus, 
  SlidersHorizontal,
  X
} from 'lucide-react';

export const HistoryPage: React.FC = () => {
  const navigate = useNavigate();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedMood, setSelectedMood] = useState<MoodType | null>(null);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedForDelete, setSelectedForDelete] = useState<string | null>(null);

  const loadConversations = async () => {
    setLoading(true);
    try {
      const data = await api.getConversations();
      setConversations(data);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const handleToggleFavorite = async (e: React.MouseEvent, id: string, currentFav?: boolean) => {
    e.stopPropagation();
    try {
      await api.updateConversation(id, { favorite: !currentFav });
      setConversations(prev =>
        prev.map(c => (c.id === id ? { ...c, favorite: !currentFav } : c))
      );
    } catch (err) {
      console.error('Failed to toggle favorite:', err);
    }
  };

  const handleDelete = async () => {
    if (!selectedForDelete) return;
    try {
      await api.deleteConversation(selectedForDelete);
      setConversations(prev => prev.filter(c => c.id !== selectedForDelete));
      setSelectedForDelete(null);
    } catch (err) {
      console.error('Failed to delete reflection:', err);
    }
  };

  // Collect all unique tags
  const allTags = Array.from(
    new Set(conversations.flatMap(c => c.tags || []))
  );

  // Filter conversations
  const filteredConversations = conversations.filter(c => {
    if (onlyFavorites && !c.favorite) return false;
    if (selectedMood && c.mood !== selectedMood) return false;
    if (selectedTag && !c.tags?.includes(selectedTag)) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchTitle = c.title?.toLowerCase().includes(q);
      const matchSummary = c.summary?.toLowerCase().includes(q);
      const matchPreview = c.lastMessagePreview?.toLowerCase().includes(q);
      const matchTags = c.tags?.some(t => t.toLowerCase().includes(q));
      if (!matchTitle && !matchSummary && !matchPreview && !matchTags) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Journal History
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Browse, search, and revisit your previous reflections and insights.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => navigate('/dashboard')}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          New Reflection
        </Button>
      </div>

      {/* Search & Filter Controls */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search reflections by topic, keywords, or takeaways..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-zinc-200 text-xs bg-zinc-50/50 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-100"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={() => setOnlyFavorites(!onlyFavorites)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
              onlyFavorites
                ? 'border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-700'
                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-amber-500 text-amber-500' : 'text-zinc-400'}`} />
            <span>Favorites</span>
          </button>
        </div>

        {/* Mood & Tag Pills Filter */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
          <span className="text-zinc-400 text-[11px] font-medium mr-1">Mood:</span>
          {MOOD_OPTIONS.map(m => (
            <button
              key={m.value}
              onClick={() => setSelectedMood(selectedMood === m.value ? null : m.value)}
              className={`px-2 py-0.5 rounded-md border text-[11px] transition-colors cursor-pointer ${
                selectedMood === m.value
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400'
              }`}
            >
              {m.emoji} {m.label}
            </button>
          ))}

          {allTags.length > 0 && (
            <>
              <div className="h-3 w-px bg-zinc-200 dark:bg-zinc-700 mx-1" />
              <span className="text-zinc-400 text-[11px] font-medium mr-1">Tags:</span>
              {allTags.slice(0, 8).map(tag => (
                <TagBadge
                  key={tag}
                  label={tag}
                  active={selectedTag === tag}
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                />
              ))}
            </>
          )}

          {(selectedMood || selectedTag || onlyFavorites || searchTerm) && (
            <button
              onClick={() => {
                setSelectedMood(null);
                setSelectedTag(null);
                setOnlyFavorites(false);
                setSearchTerm('');
              }}
              className="text-[11px] text-rose-600 hover:underline ml-auto cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Reflections Grid */}
      {loading ? (
        <LoadingState height="h-60" />
      ) : filteredConversations.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title={conversations.length === 0 ? "Your journal is empty" : "No matching reflections found"}
          description={
            conversations.length === 0
              ? "Start recording your thoughts and reflections to build a meaningful timeline."
              : "Try adjusting your search query, tags, or mood filters."
          }
          actionText={conversations.length === 0 ? "Begin First Reflection" : "Reset Filters"}
          onAction={() => {
            if (conversations.length === 0) {
              navigate('/dashboard');
            } else {
              setSelectedMood(null);
              setSelectedTag(null);
              setOnlyFavorites(false);
              setSearchTerm('');
            }
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredConversations.map(conv => (
            <div
              key={conv.id}
              onClick={() => navigate(`/journal/${conv.id}`)}
              className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs hover:shadow-md hover:border-zinc-300 transition-all cursor-pointer dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 line-clamp-1">
                    {conv.title || 'Untitled Reflection'}
                  </h3>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={(e) => handleToggleFavorite(e, conv.id, conv.favorite)}
                      className="p-1 rounded-md text-zinc-400 hover:text-amber-500 cursor-pointer"
                    >
                      <Star className={`w-4 h-4 ${conv.favorite ? 'text-amber-500 fill-amber-500' : ''}`} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedForDelete(conv.id);
                      }}
                      className="p-1 rounded-md text-zinc-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {conv.summary ? (
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-3 mb-3 leading-relaxed">
                    {conv.summary}
                  </p>
                ) : conv.lastMessagePreview ? (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 italic line-clamp-2 mb-3">
                    "{conv.lastMessagePreview}"
                  </p>
                ) : null}

                {conv.tags && conv.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {conv.tags.map(t => (
                      <span
                        key={t}
                        className="text-[10px] bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 px-1.5 py-0.5 rounded-md"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(conv.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>

                <div className="flex items-center gap-2">
                  {conv.mood && (
                    <span className="capitalize">{conv.mood}</span>
                  )}
                  {conv.mode && (
                    <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 capitalize">
                      {conv.mode.replace('_', ' ')}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!selectedForDelete}
        onClose={() => setSelectedForDelete(null)}
        onConfirm={handleDelete}
        title="Delete Reflection"
        message="Are you sure you want to permanently delete this reflection? This cannot be undone."
        variant="danger"
        confirmText="Delete"
      />
    </div>
  );
};
