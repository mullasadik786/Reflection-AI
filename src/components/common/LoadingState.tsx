import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingState: React.FC<{ message?: string; height?: string }> = ({
  message = 'Loading reflections...',
  height = 'h-64',
}) => {
  return (
    <div className={`w-full ${height} flex flex-col items-center justify-center text-center p-6`}>
      <Loader2 className="w-8 h-8 animate-spin text-zinc-600 dark:text-zinc-400 mb-3" />
      <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{message}</p>
    </div>
  );
};
