import React, { useState } from 'react';
import { Message } from '../../types';
import { Sparkles, User, Copy, Check } from 'lucide-react';
import { MemoryCandidateCard } from './MemoryCandidateCard';
import { GoalSuggestionCard } from './GoalSuggestionCard';

export interface MessageBubbleProps {
  message: Message;
  conversationId: string;
  onRefreshContext?: () => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  conversationId,
  onRefreshContext,
}) => {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} mb-6 group`}>
      <div className={`flex items-start gap-3 max-w-2xl w-full ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar */}
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-semibold shadow-xs ${
            isUser
              ? 'bg-[#8A8870] text-white dark:bg-[#A5A390] dark:text-[#171714]'
              : 'bg-[#5A5A40] text-white'
          }`}
        >
          {isUser ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
        </div>

        {/* Message Content Body */}
        <div className="flex flex-col flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 px-1">
            <span className="text-xs font-semibold text-[#4A4A38] dark:text-[#EDECE4]">
              {isUser ? 'You' : 'Reflection AI'}
            </span>
            <span className="text-[10px] text-[#8A8870] dark:text-[#A5A390]">
              {formatTime(message.createdAt)}
            </span>
            {message.mode && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F0F4E8] text-[#5A6D40] dark:bg-[#28331E] dark:text-[#A7C87D] font-medium capitalize">
                {message.mode.replace('_', ' ')}
              </span>
            )}
          </div>

          <div
            className={`relative rounded-2xl px-5 py-3.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-xs ${
              isUser
                ? 'bg-[#5A5A40] text-white rounded-tr-xs'
                : 'bg-white text-[#34342F] dark:bg-[#1C1C18] dark:text-[#EDECE4] border border-[#F0EFE8] dark:border-[#2D2D26] rounded-tl-xs'
            }`}
          >
            {message.content}

            {/* Quick copy button */}
            <button
              onClick={handleCopy}
              className={`absolute top-2.5 right-2.5 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer ${
                isUser
                  ? 'text-white/70 hover:text-white hover:bg-black/20'
                  : 'text-[#8A8870] hover:text-[#34342F] hover:bg-[#F5F4EE] dark:hover:bg-[#282822] dark:hover:text-[#EDECE4]'
              }`}
              title="Copy text"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Render Memory Candidates if suggested by Gemini */}
          {!isUser && message.memoryCandidates && message.memoryCandidates.length > 0 && (
            <div className="mt-2 space-y-2">
              {message.memoryCandidates.map((candidate, idx) => (
                <MemoryCandidateCard
                  key={idx}
                  content={candidate}
                  conversationId={conversationId}
                  onSaved={onRefreshContext}
                />
              ))}
            </div>
          )}

          {/* Render Suggested Goals if suggested by Gemini */}
          {!isUser && message.suggestedGoals && message.suggestedGoals.length > 0 && (
            <div className="mt-2 space-y-2">
              {message.suggestedGoals.map((goal, idx) => (
                <GoalSuggestionCard
                  key={idx}
                  goal={goal}
                  conversationId={conversationId}
                  onGoalCreated={onRefreshContext}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
