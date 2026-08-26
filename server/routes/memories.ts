import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { adminDb, sanitizeFirestorePayload } from '../firebaseAdmin';
import { CreateMemorySchema, UpdateMemorySchema } from '../validators';
import { AIMemory } from '../../src/types';

const router = Router();
router.use(requireAuth);

/**
 * GET /api/memories - List user memories
 */
router.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const memoriesRef = adminDb.collection('users').doc(uid).collection('memories');
    const snapshot = await memoriesRef.orderBy('createdAt', 'desc').get();

    const memories: AIMemory[] = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    } as AIMemory));

    res.json({
      success: true,
      data: memories,
    });
  } catch (error: any) {
    console.error('[Memories GET] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'DATABASE_ERROR', message: 'Failed to retrieve memories.' },
    });
  }
});

/**
 * POST /api/memories - Create memory (explicit user approval)
 */
router.post('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const parsed = CreateMemorySchema.parse(body);

    const nowIso = new Date().toISOString();
    const memoryRef = adminDb.collection('users').doc(uid).collection('memories').doc();

    const memoryData: Omit<AIMemory, 'id'> = {
      userId: uid,
      content: parsed.content,
      category: parsed.category || 'General',
      source: parsed.source,
      sourceConversationId: parsed.sourceConversationId,
      approved: parsed.approved ?? true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await memoryRef.set(sanitizeFirestorePayload(memoryData));

    res.status(201).json({
      success: true,
      data: { id: memoryRef.id, ...memoryData },
    });
  } catch (error: any) {
    console.error('[Memories POST] Error:', error);
    res.status(400).json({
      success: false,
      error: { code: 'CREATION_FAILED', message: error?.message || 'Failed to create memory.' },
    });
  }
});

/**
 * PATCH /api/memories/:id - Update memory
 */
router.patch('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const memoryId = req.params.id;
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const parsed = UpdateMemorySchema.parse(body);

    const memoryRef = adminDb.collection('users').doc(uid).collection('memories').doc(memoryId);
    const snap = await memoryRef.get();

    if (!snap.exists) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Memory not found.' },
      });
      return;
    }

    const updates = sanitizeFirestorePayload({
      ...parsed,
      updatedAt: new Date().toISOString(),
    });

    await memoryRef.update(updates);
    const updatedSnap = await memoryRef.get();

    res.json({
      success: true,
      data: { id: updatedSnap.id, ...updatedSnap.data() },
    });
  } catch (error: any) {
    console.error('[Memories PATCH] Error:', error);
    res.status(400).json({
      success: false,
      error: { code: 'UPDATE_FAILED', message: error?.message || 'Failed to update memory.' },
    });
  }
});

/**
 * DELETE /api/memories/:id - Delete memory
 */
router.delete('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const memoryId = req.params.id;

    const memoryRef = adminDb.collection('users').doc(uid).collection('memories').doc(memoryId);
    await memoryRef.delete();

    res.json({
      success: true,
      data: { deleted: true },
    });
  } catch (error: any) {
    console.error('[Memories DELETE] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'DELETE_FAILED', message: 'Failed to delete memory.' },
    });
  }
});

export default router;
