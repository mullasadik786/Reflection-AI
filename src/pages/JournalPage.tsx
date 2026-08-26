import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { Conversation, Message, AIMode, MoodType } from '../types';
import { MessageBubble } from '../components/journal/MessageBubble';
import { ModeSelector } from '../components/journal/ModeSelector';
import { MoodPicker } from '../components/common/MoodPicker';
import { TagBadge } from '../components/common/TagBadge';
import { DocumentAttachModal } from '../components/journal/DocumentAttachModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { LoadingState } from '../components/common/LoadingState';
import { Button } from '../components/common/Button';
import { 
  Send, 
  Paperclip, 
  ArrowLeft, 
  Star, 
  Trash2, 
  Sparkles, 
  Lightbulb, 
  CheckSquare, 
  Compass, 
  FileText, 
  Loader2,
  AlertCircle,
  ShieldCheck
} from 'lucide-react';

export const JournalPage: React.FC = () => {
  const { conversationId } = useParams<{ conversationId: string }>();
  const navigate = useNavigate();

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [currentMode, setCurrentMode] = useState<AIMode>('reflect');
  const [selectedMood, setSelectedMood] = useState<MoodType | undefined>();
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [attachedDocIds, setAttachedDocIds] = useState<string[]>([]);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadConversationData = async () => {
    if (!conversationId) return;
    setLoading(true);
    setError(null);
    try {
      const { conversation: conv, messages: msgs } = await api.getConversation(conversationId);
      setConversation(conv);
      setMessages(msgs);
      if (conv.mode) setCurrentMode(conv.mode);
      if (conv.mood) setSelectedMood(conv.mood);
      if (conv.tags) setTags(conv.tags);
      if (conv.attachedDocumentIds) setAttachedDocIds(conv.attachedDocumentIds);
    } catch (err: any) {
      console.error('Failed to load conversation:', err);
      setError(err?.message || 'Failed to load reflection journal.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversationData();
  }, [conversationId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, sending]);

  const handleSendMessage = async (customPrompt?: string, modeOverride?: AIMode) => {
    const textToSend = customPrompt || inputText;
    if (!textToSend.trim() || !conversationId || sending) return;

    const activeMode = modeOverride || currentMode;
    setSending(true);
    setError(null);
    setInputText('');

    // Optimistically add user message
    const tempUserMsg: Message = {
      id: `temp_${Date.now()}`,
      conversationId,
      role: 'user',
      content: textToSend.trim(),
      mode: activeMode,
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const response = await api.sendMessage(
        conversationId,
        textToSend.trim(),
        activeMode,
        attachedDocIds
      );

      // Update messages with actual server records
      setMessages(prev => [
        ...prev.filter(m => m.id !== tempUserMsg.id),
        response.userMessage,
        response.assistantMessage,
      ]);

      // If title or summary was updated, update conversation state
      if (response.updatedSummary) {
        setConversation(prev => prev ? { ...prev, summary: response.updatedSummary } : prev);
      }
    } catch (err: any) {
      console.error('Failed to send message:', err);
      setError(err?.message || 'Failed to send message to Gemini. Please try again.');
      // Remove optimistic message on error so user can retry
      setMessages(prev => prev.filter(m => m.id !== tempUserMsg.id));
      setInputText(textToSend);
    } finally {
      setSending(false);
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleToggleFavorite = async () => {
    if (!conversation) return;
    const nextFav = !conversation.favorite;
    try {
      await api.updateConversation(conversation.id, { favorite: nextFav });
      setConversation({ ...conversation, favorite: nextFav });
    } catch (err) {
      console.error('Failed to toggle favorite:', err);
    }
  };

  const handleUpdateMood = async (mood: MoodType | undefined) => {
    if (!conversation) return;
    setSelectedMood(mood);
    try {
      await api.updateConversation(conversation.id, { mood });
      setConversation({ ...conversation, mood });
    } catch (err) {
      console.error('Failed to update mood:', err);
    }
  };

  const handleAddTag = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'Enter' || e.key === ',') && conversation) {
      e.preventDefault();
      const val = tagInput.trim().replace(/^#/, '');
      if (val && !tags.includes(val)) {
        const nextTags = [...tags, val];
        setTags(nextTags);
        setTagInput('');
        await api.updateConversation(conversation.id, { tags: nextTags });
        setConversation({ ...conversation, tags: nextTags });
      }
    }
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    if (!conversation) return;
    const nextTags = tags.filter(t => t !== tagToRemove);
    setTags(nextTags);
    await api.updateConversation(conversation.id, { tags: nextTags });
    setConversation({ ...conversation, tags: nextTags });
  };

  const handleDeleteConversation = async () => {
    if (!conversationId) return;
    try {
      await api.deleteConversation(conversationId);
      navigate('/history');
    } catch (err) {
      console.error('Failed to delete conversation:', err);
    }
  };

  if (loading) {
    return <LoadingState message="Opening private reflection journal..." height="h-[70vh]" />;
  }

  if (error && !conversation) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mb-3" />
        <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-1">Reflection Not Found</h3>
        <p className="text-xs text-zinc-500 mb-6">{error}</p>
        <Button variant="primary" size="sm" onClick={() => navigate('/dashboard')}>
          Back to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-6.5rem)] max-w-4xl mx-auto">
      {/* Top Header Bar */}
      <div className="flex flex-col gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/history"
              className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              title="Back to Journal History"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="truncate">
              <h1 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100 truncate">
                {conversation?.title || 'Reflection Journal'}
              </h1>
              <p className="text-[11px] text-zinc-400">
                Created on {new Date(conversation?.createdAt || '').toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleToggleFavorite}
              className="p-2 rounded-lg text-zinc-400 hover:text-amber-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              title={conversation?.favorite ? 'Unfavorite' : 'Favorite'}
            >
              <Star className={`w-4 h-4 ${conversation?.favorite ? 'text-amber-500 fill-amber-500' : ''}`} />
            </button>
            <button
              onClick={() => setIsDeleteDialogOpen(true)}
              className="p-2 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
              title="Delete reflection"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Selector & Mood & Tags Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
          <ModeSelector selectedMode={currentMode} onSelectMode={setCurrentMode} size="sm" />

          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-400 text-xs">Mood:</span>
              <MoodPicker selectedMood={selectedMood} onSelect={handleUpdateMood} size="sm" />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {tags.map(t => (
                <TagBadge key={t} label={t} onRemove={() => handleRemoveTag(t)} />
              ))}
              <input
                type="text"
                placeholder="+ Tag"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                className="w-16 rounded-md border border-dashed border-zinc-300 px-1.5 py-0.5 text-[11px] text-zinc-700 focus:outline-none focus:w-24 transition-all dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto py-6 pr-1 space-y-2">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-xs text-zinc-400 p-8">
            <Sparkles className="w-8 h-8 text-zinc-300 dark:text-zinc-700 mb-2" />
            <p>Start your reflection by sending a message below.</p>
          </div>
        ) : (
          messages.map(msg => (
            <MessageBubble
              key={msg.id}
              message={msg}
              conversationId={conversationId!}
              onRefreshContext={loadConversationData}
            />
          ))
        )}

        {sending && (
          <div className="flex items-center gap-3 p-3 bg-zinc-50 dark:bg-zinc-900/50 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 max-w-sm">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400" />
            <span>Gemini is reflecting on your entry...</span>
          </div>
        )}

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Actions & Quick Socratic Prompts */}
      <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 shrink-0 space-y-2">
        {/* Quick Mode Action Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
          <button
            type="button"
            onClick={() => handleSendMessage("Could you summarize the key insights, emotions, and themes from our reflection today?", 'summarize')}
            disabled={sending || messages.length === 0}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-40"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-600" />
            <span>Summarize Reflection</span>
          </button>

          <button
            type="button"
            onClick={() => handleSendMessage("Help me turn what we discussed into clear, actionable goals and next steps.", 'action_plan')}
            disabled={sending || messages.length === 0}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-40"
          >
            <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
            <span>Extract Action Plan</span>
          </button>

          <button
            type="button"
            onClick={() => handleSendMessage("Ask me a probing Socratic question to help me explore this from a deeper or counter-intuitive angle.", 'socratic')}
            disabled={sending || messages.length === 0}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-40"
          >
            <Compass className="w-3.5 h-3.5 text-purple-600" />
            <span>Ask Socratic Question</span>
          </button>

          <button
            type="button"
            onClick={() => handleSendMessage("Let's brainstorm creative alternatives, possibilities, or reframings for this.", 'brainstorm')}
            disabled={sending || messages.length === 0}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-40"
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
            <span>Brainstorm Ideas</span>
          </button>
        </div>

        {/* Input Composer */}
        <div className="relative rounded-2xl border border-zinc-300 bg-white p-2 shadow-xs dark:border-zinc-700 dark:bg-zinc-900 focus-within:ring-2 focus-within:ring-zinc-900 dark:focus-within:ring-zinc-100">
          <textarea
            ref={textareaRef}
            rows={2}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Reflecting in ${currentMode.replace('_', ' ')} mode... (Press Enter to send, Shift+Enter for newline)`}
            className="w-full resize-none border-0 bg-transparent px-2 py-1 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
          />

          <div className="flex items-center justify-between pt-1 border-t border-zinc-100 dark:border-zinc-800 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsDocModalOpen(true)}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                title="Attach Document Vault context"
              >
                <Paperclip className="w-3.5 h-3.5" />
                <span className="text-[11px]">
                  {attachedDocIds.length > 0 ? `${attachedDocIds.length} docs` : 'Attach Docs'}
                </span>
              </button>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => handleSendMessage()}
              disabled={!inputText.trim() || sending}
              isLoading={sending}
              rightIcon={<Send className="w-3.5 h-3.5" />}
            >
              Reflect
            </Button>
          </div>
        </div>

        {/* Non-medical disclaimer footer */}
        <div className="flex items-center justify-center gap-1.5 text-[10px] text-zinc-400 pt-1">
          <ShieldCheck className="w-3 h-3 text-emerald-500" />
          <span>Private & Isolated • Reflection AI is an introspective tool, not medical or mental health advice.</span>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleDeleteConversation}
        title="Delete Reflection Journal"
        message="Are you sure you want to permanently delete this reflection and all associated messages? This action cannot be undone."
        variant="danger"
        confirmText="Delete Forever"
      />

      {/* Document Attach Modal */}
      <DocumentAttachModal
        isOpen={isDocModalOpen}
        onClose={() => setIsDocModalOpen(false)}
        attachedDocIds={attachedDocIds}
        onToggleDoc={(docId) => {
          const next = attachedDocIds.includes(docId)
            ? attachedDocIds.filter(id => id !== docId)
            : [...attachedDocIds, docId];
          setAttachedDocIds(next);
          if (conversation) {
            api.updateConversation(conversation.id, { attachedDocumentIds: next });
          }
        }}
      />
    </div>
  );
};
