import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { api } from '../../lib/api';
import { DocumentItem } from '../../types';
import { FileText, Check, Plus, FolderLock } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface DocumentAttachModalProps {
  isOpen: boolean;
  onClose: () => void;
  attachedDocIds: string[];
  onToggleDoc: (docId: string) => void;
}

export const DocumentAttachModal: React.FC<DocumentAttachModalProps> = ({
  isOpen,
  onClose,
  attachedDocIds,
  onToggleDoc,
}) => {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      api.getDocuments()
        .then(docs => setDocuments(docs))
        .catch(err => console.error('Failed to load documents:', err))
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Attach Documents for AI Context"
      description="Select documents from your private vault for Gemini to analyze during this reflection."
      maxWidth="md"
    >
      {loading ? (
        <div className="py-8 text-center text-xs text-zinc-500">Loading document vault...</div>
      ) : documents.length === 0 ? (
        <div className="py-6 text-center">
          <FolderLock className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mb-3">
            Your Document Vault is empty. Upload personal notes or documents to reference them.
          </p>
          <Link
            to="/documents"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 text-white text-xs font-medium dark:bg-zinc-100 dark:text-zinc-900"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Go to Document Vault</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-2 max-h-60 overflow-y-auto my-3">
          {documents.map(doc => {
            const isAttached = attachedDocIds.includes(doc.id);
            return (
              <div
                key={doc.id}
                onClick={() => onToggleDoc(doc.id)}
                className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  isAttached
                    ? 'border-[#5A5A40] bg-[#F5F4EE] dark:border-[#EDECE4] dark:bg-[#282820]'
                    : 'border-[#E5E3D8] hover:bg-[#F5F4EE] dark:border-[#2D2D26] dark:hover:bg-[#24241E]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-[#5A5A40] dark:text-[#A7C87D] shrink-0" />
                  <div className="truncate">
                    <p className="text-xs font-semibold text-[#4A4A38] dark:text-[#EDECE4] truncate">
                      {doc.name}
                    </p>
                    <p className="text-[10px] text-[#8A8870] dark:text-[#A5A390]">
                      {(doc.size / 1024).toFixed(1)} KB • {doc.mimeType || 'text'}
                    </p>
                  </div>
                </div>
                <div
                  className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                    isAttached
                      ? 'bg-[#5A5A40] border-[#5A5A40] text-white dark:bg-[#EDECE4] dark:border-[#EDECE4] dark:text-[#171714]'
                      : 'border-[#E5E3D8] dark:border-[#383830]'
                  }`}
                >
                  {isAttached && <Check className="w-3.5 h-3.5" />}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex justify-end">
        <Button variant="primary" size="sm" onClick={onClose}>
          Done ({attachedDocIds.length} attached)
        </Button>
      </div>
    </Modal>
  );
};
