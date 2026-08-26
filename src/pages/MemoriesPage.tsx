import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Memory, UserSettings } from '../types';
import { LoadingState } from '../components/common/LoadingState';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { 
  Brain, 
  Plus, 
  Trash2, 
  Edit, 
  Calendar, 
  Link as LinkIcon, 
  Check, 
  ShieldCheck,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const MemoriesPage: React.FC = () => {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMemory, setEditingMemory] = useState<Memory | null>(null);
  const [memoryContent, setMemoryContent] = useState('');
  const [deletingMemoryId, setDeletingMemoryId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [mList, sData] = await Promise.all([
        api.getMemories(),
        api.getSettings(),
      ]);
      setMemories(mList);
      setSettings(sData);
    } catch (err) {
      console.error('Failed to load memories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleMemorySystem = async () => {
    if (!settings) return;
    const nextState = !settings.memoryEnabled;
    try {
      const updated = await api.updateSettings({ memoryEnabled: nextState });
      setSettings(updated);
    } catch (err) {
      console.error('Failed to toggle memory system:', err);
    }
  };

  const handleSaveMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memoryContent.trim()) return;

    setSaving(true);
    setError(null);
    try {
      if (editingMemory) {
        const updated = await api.updateMemory(editingMemory.id, {
          content: memoryContent.trim(),
        });
        setMemories(prev => prev.map(m => (m.id === editingMemory.id ? updated : m)));
      } else {
        const created = await api.createMemory({
          content: memoryContent.trim(),
          source: 'manual',
          approved: true,
        });
        setMemories(prev => [created, ...prev]);
      }
      setIsModalOpen(false);
      setEditingMemory(null);
      setMemoryContent('');
    } catch (err: any) {
      console.error('Failed to save memory:', err);
      setError(err?.message || 'Failed to save memory.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingMemoryId) return;
    try {
      await api.deleteMemory(deletingMemoryId);
      setMemories(prev => prev.filter(m => m.id !== deletingMemoryId));
      setDeletingMemoryId(null);
    } catch (err) {
      console.error('Failed to delete memory:', err);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            AI Long-Term Memories
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Explicitly approved personal facts, insights, and core context retained across conversations.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setEditingMemory(null);
            setMemoryContent('');
            setIsModalOpen(true);
          }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add Memory
        </Button>
      </div>

      {/* Global Memory System Switch Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 flex items-center justify-between">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 rounded-xl mt-0.5">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Long-Term Memory Integration
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              When enabled, Gemini references these approved memories to provide personalized context.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleMemorySystem}
          className="flex items-center gap-2 cursor-pointer focus:outline-none"
        >
          {settings?.memoryEnabled ? (
            <ToggleRight className="w-8 h-8 text-zinc-900 dark:text-zinc-100" />
          ) : (
            <ToggleLeft className="w-8 h-8 text-zinc-400" />
          )}
        </button>
      </div>

      {/* Memories List */}
      {loading ? (
        <LoadingState height="h-64" message="Loading approved memories..." />
      ) : memories.length === 0 ? (
        <EmptyState
          icon={<Brain className="w-6 h-6" />}
          title="No AI memories saved yet"
          description="As you reflect in the journal, Gemini will suggest key insights to remember. You can also add memories manually."
          actionText="Add First Memory"
          onAction={() => {
            setEditingMemory(null);
            setMemoryContent('');
            setIsModalOpen(true);
          }}
        />
      ) : (
        <div className="space-y-3">
          {memories.map(memory => (
            <div
              key={memory.id}
              className="rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="p-1.5 bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 rounded-lg shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 leading-relaxed">
                    {memory.content}
                  </p>
                  <div className="flex items-center gap-3 text-[10px] text-zinc-400 mt-1">
                    <span className="capitalize">Source: {memory.source}</span>
                    <span>•</span>
                    <span>{new Date(memory.createdAt).toLocaleDateString()}</span>
                    {memory.sourceConversationId && (
                      <>
                        <span>•</span>
                        <Link
                          to={`/journal/${memory.sourceConversationId}`}
                          className="flex items-center gap-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                        >
                          <LinkIcon className="w-3 h-3" />
                          <span>Source Reflection</span>
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                <button
                  onClick={() => {
                    setEditingMemory(memory);
                    setMemoryContent(memory.content);
                    setIsModalOpen(true);
                  }}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  title="Edit Memory"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDeletingMemoryId(memory.id)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  title="Delete Memory"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit/Create Memory Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingMemory(null);
        }}
        title={editingMemory ? 'Edit Memory' : 'Add New Memory'}
        description="Write a key fact, core value, or insight you want Gemini to remember."
        maxWidth="md"
      >
        <form onSubmit={handleSaveMemory} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Memory Content *
            </label>
            <textarea
              rows={3}
              value={memoryContent}
              onChange={(e) => setMemoryContent(e.target.value)}
              placeholder="e.g., I value deep work in the morning and feel energized by creative writing."
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-100"
              required
            />
          </div>

          {error && <p className="text-xs text-rose-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIsModalOpen(false);
                setEditingMemory(null);
              }}
              type="button"
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" isLoading={saving}>
              {editingMemory ? 'Update Memory' : 'Save Memory'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingMemoryId}
        onClose={() => setDeletingMemoryId(null)}
        onConfirm={handleDelete}
        title="Delete Memory"
        message="Are you sure you want to delete this memory? Gemini will no longer consider this context in future reflections."
        variant="danger"
        confirmText="Delete"
      />
    </div>
  );
};
