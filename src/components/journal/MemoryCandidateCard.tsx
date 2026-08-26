import React, { useState } from 'react';
import { Brain, Check, X, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';

export interface MemoryCandidateCardProps {
  content: string;
  conversationId: string;
  onSaved?: () => void;
}

export const MemoryCandidateCard: React.FC<MemoryCandidateCardProps> = ({
  content,
  conversationId,
  onSaved,
}) => {
  const [status, setStatus] = useState<'pending' | 'saving' | 'saved' | 'ignored'>('pending');
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setStatus('saving');
    setError(null);
    try {
      await api.createMemory({
        content,
        source: 'conversation',
        sourceConversationId: conversationId,
        approved: true,
      });
      setStatus('saved');
      if (onSaved) onSaved();
    } catch (err: any) {
      console.error('Failed to save memory candidate:', err);
      setError(err?.message || 'Failed to save memory.');
      setStatus('pending');
    }
  };

  if (status === 'ignored') return null;

  return (
    <div className="my-3 rounded-2xl border border-[#E5E3D8] bg-white p-4 dark:border-[#2D2D26] dark:bg-[#1C1C18] text-xs transition-all shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-[#F5F4EE] dark:bg-[#282820] text-[#5A5A40] dark:text-[#EDECE4] rounded-xl shrink-0 mt-0.5 border border-[#E5E3D8] dark:border-[#383830]">
            <Brain className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#8A8870] uppercase tracking-wider mb-1">
              Pending Memory Candidate
            </p>
            <p className="text-sm text-[#4A4A38] dark:text-[#EDECE4] italic leading-relaxed">
              "{content}"
            </p>
            {error && <p className="text-rose-700 mt-1">{error}</p>}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {status === 'saved' ? (
            <span className="inline-flex items-center gap-1 text-[#5A6D40] dark:text-[#A7C87D] font-medium px-2.5 py-1 bg-[#F0F4E8] dark:bg-[#28331E] rounded-full">
              <Check className="w-3.5 h-3.5" /> Stored
            </span>
          ) : (
            <>
              <button
                type="button"
                onClick={handleSave}
                disabled={status === 'saving'}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#5A5A40] text-white font-medium hover:bg-[#484833] disabled:opacity-50 cursor-pointer shadow-xs transition-colors"
              >
                {status === 'saving' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                <span>Store Memory</span>
              </button>
              <button
                type="button"
                onClick={() => setStatus('ignored')}
                className="p-1.5 rounded-lg text-[#8A8870] hover:text-[#34342F] hover:bg-[#F5F4EE] dark:hover:bg-[#282822] dark:hover:text-[#EDECE4] transition-colors cursor-pointer"
                title="Discard memory"
              >
                <X className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
