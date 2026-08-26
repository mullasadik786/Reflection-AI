import React, { useState, useEffect, useRef } from 'react';
import { api } from '../lib/api';
import { DocumentItem } from '../types';
import { LoadingState } from '../components/common/LoadingState';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { 
  FolderLock, 
  Upload, 
  FileText, 
  Trash2, 
  Eye, 
  Calendar, 
  ShieldCheck, 
  AlertCircle,
  Loader2
} from 'lucide-react';

export const DocumentsPage: React.FC = () => {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const data = await api.getDocuments();
      setDocuments(data);
    } catch (err: any) {
      console.error('Failed to load documents:', err);
      setError(err?.message || 'Failed to load documents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      // Read file content
      const textContent = await file.text();
      if (!textContent.trim()) {
        throw new Error('The uploaded file appears to be empty.');
      }

      const uploaded = await api.uploadDocument({
        name: file.name,
        size: file.size,
        mimeType: file.type || 'text/plain',
        textContent,
      });

      setDocuments(prev => [uploaded, ...prev]);
    } catch (err: any) {
      console.error('Upload failed:', err);
      setError(err?.message || 'Failed to upload document.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleDelete = async () => {
    if (!deletingDocId) return;
    try {
      await api.deleteDocument(deletingDocId);
      setDocuments(prev => prev.filter(d => d.id !== deletingDocId));
      setDeletingDocId(null);
    } catch (err) {
      console.error('Failed to delete document:', err);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Personal Document Vault
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Securely upload personal documents, journal notes, or letters to provide background context for your reflections.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md,.json,.csv,.doc,.docx,.pdf"
          onChange={handleFileInputChange}
          className="hidden"
        />

        <Button
          variant="primary"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          isLoading={uploading}
          leftIcon={<Upload className="w-4 h-4" />}
        >
          Upload Document
        </Button>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Drag and Drop Zone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 text-center bg-white dark:bg-zinc-900 hover:border-zinc-400 dark:hover:border-zinc-700 transition-colors cursor-pointer"
      >
        <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 flex items-center justify-center mx-auto mb-3">
          <Upload className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
          {uploading ? 'Processing & Ingesting Document...' : 'Drag and drop your file here, or click to browse'}
        </h3>
        <p className="text-xs text-zinc-400 max-w-sm mx-auto">
          Supports text, Markdown (.md), PDF extracts, and plain notes up to 10MB.
        </p>
      </div>

      {/* Document List */}
      {loading ? (
        <LoadingState height="h-64" message="Opening secure vault..." />
      ) : documents.length === 0 ? (
        <EmptyState
          icon={<FolderLock className="w-6 h-6" />}
          title="Document Vault is empty"
          description="Upload personal files to reference them directly inside reflection sessions with Gemini."
          actionText="Upload First Document"
          onAction={() => fileInputRef.current?.click()}
        />
      ) : (
        <div className="space-y-3">
          {documents.map(doc => (
            <div
              key={doc.id}
              className="rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="p-2 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 rounded-xl shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="truncate">
                  <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {doc.name}
                  </h4>
                  <div className="flex items-center gap-2 text-[10px] text-zinc-400 mt-1 flex-wrap">
                    <span>{(doc.size / 1024).toFixed(1)} KB</span>
                    <span>•</span>
                    <span>Uploaded on {new Date(doc.createdAt).toLocaleDateString()}</span>
                    {doc.extractedKeywords && doc.extractedKeywords.length > 0 && (
                      <>
                        <span>•</span>
                        <span>Keywords: {doc.extractedKeywords.slice(0, 3).join(', ')}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewDoc(doc)}
                  leftIcon={<Eye className="w-3.5 h-3.5" />}
                >
                  Preview
                </Button>
                <button
                  onClick={() => setDeletingDocId(doc.id)}
                  className="p-2 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  title="Delete Document"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Document Preview Modal */}
      <Modal
        isOpen={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.name || 'Document Preview'}
        description={`Size: ${((previewDoc?.size || 0) / 1024).toFixed(1)} KB`}
        maxWidth="lg"
      >
        <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 max-h-96 overflow-y-auto text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap font-mono">
          {previewDoc?.textContent || 'No text content available.'}
        </div>
        <div className="mt-4 flex justify-end">
          <Button variant="primary" size="sm" onClick={() => setPreviewDoc(null)}>
            Close Preview
          </Button>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingDocId}
        onClose={() => setDeletingDocId(null)}
        onConfirm={handleDelete}
        title="Delete Document"
        message="Are you sure you want to delete this document from your vault? It will no longer be referenced in future reflections."
        variant="danger"
        confirmText="Delete Document"
      />
    </div>
  );
};
