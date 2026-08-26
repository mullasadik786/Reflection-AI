import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { adminDb, sanitizeFirestorePayload } from '../firebaseAdmin';
import { UploadDocumentSchema } from '../validators';
import { DocumentItem } from '../../src/types';

const router = Router();
router.use(requireAuth);

/**
 * GET /api/documents - List user documents
 */
router.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const docsRef = adminDb.collection('users').doc(uid).collection('documents');
    const snapshot = await docsRef.orderBy('createdAt', 'desc').get();

    const documents: DocumentItem[] = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        userId: uid,
        name: data.name,
        size: data.size,
        mimeType: data.mimeType,
        textContent: data.textContent?.slice(0, 500) + (data.textContent?.length > 500 ? '...' : ''),
        summary: data.summary,
        extractedKeywords: data.extractedKeywords || [],
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      } as DocumentItem;
    });

    res.json({
      success: true,
      data: documents,
    });
  } catch (error: any) {
    console.error('[Documents GET] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'DATABASE_ERROR', message: 'Failed to retrieve documents.' },
    });
  }
});

/**
 * POST /api/documents - Upload document
 */
router.post('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const parsed = UploadDocumentSchema.parse(body);

    const nowIso = new Date().toISOString();
    const docRef = adminDb.collection('users').doc(uid).collection('documents').doc();

    // Basic keyword extraction from text
    const words = parsed.textContent.toLowerCase().match(/\b[a-z]{4,}\b/g) || [];
    const freq: Record<string, number> = {};
    words.forEach(w => {
      if (!['with', 'from', 'this', 'that', 'have', 'were', 'which', 'about', 'there'].includes(w)) {
        freq[w] = (freq[w] || 0) + 1;
      }
    });
    const keywords = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([k]) => k);

    const docData: Omit<DocumentItem, 'id'> = {
      userId: uid,
      name: parsed.name,
      size: parsed.size,
      mimeType: parsed.mimeType,
      textContent: parsed.textContent,
      summary: parsed.textContent.slice(0, 200) + '...',
      extractedKeywords: keywords,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await docRef.set(sanitizeFirestorePayload(docData));

    res.status(201).json({
      success: true,
      data: {
        id: docRef.id,
        ...docData,
      },
    });
  } catch (error: any) {
    console.error('[Documents POST] Error:', error);
    res.status(400).json({
      success: false,
      error: { code: 'UPLOAD_FAILED', message: error?.message || 'Failed to process document.' },
    });
  }
});

/**
 * DELETE /api/documents/:id - Delete document
 */
router.delete('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const docId = req.params.id;

    const docRef = adminDb.collection('users').doc(uid).collection('documents').doc(docId);
    await docRef.delete();

    res.json({
      success: true,
      data: { deleted: true },
    });
  } catch (error: any) {
    console.error('[Documents DELETE] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'DELETE_FAILED', message: 'Failed to delete document.' },
    });
  }
});

export default router;
