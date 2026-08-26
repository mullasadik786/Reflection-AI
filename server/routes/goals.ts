import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { adminDb, sanitizeFirestorePayload } from '../firebaseAdmin';
import { CreateGoalSchema, UpdateGoalSchema } from '../validators';
import { Goal, GoalTask } from '../../src/types';

const router = Router();
router.use(requireAuth);

/**
 * GET /api/goals - List all goals for user
 */
router.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const goalsRef = adminDb.collection('users').doc(uid).collection('goals');
    const snapshot = await goalsRef.orderBy('createdAt', 'desc').get();

    const goals: Goal[] = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    } as Goal));

    res.json({
      success: true,
      data: goals,
    });
  } catch (error: any) {
    console.error('[Goals GET] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'DATABASE_ERROR', message: 'Failed to retrieve goals.' },
    });
  }
});

/**
 * POST /api/goals - Create new goal
 */
router.post('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const parsed = CreateGoalSchema.parse(body);

    const nowIso = new Date().toISOString();
    const goalRef = adminDb.collection('users').doc(uid).collection('goals').doc();

    const tasks: GoalTask[] = parsed.tasks.map((t, idx) => ({
      id: `task_${Date.now()}_${idx}`,
      title: t.title,
      completed: t.completed || false,
    }));

    const completedCount = tasks.filter(t => t.completed).length;
    const progress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;
    const status = progress === 100 ? 'completed' : progress > 0 ? 'in_progress' : 'not_started';

    const goalData: Omit<Goal, 'id'> = {
      userId: uid,
      title: parsed.title,
      description: parsed.description,
      category: parsed.category,
      progress,
      status,
      targetDate: parsed.targetDate,
      tasks,
      sourceConversationId: parsed.sourceConversationId,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await goalRef.set(sanitizeFirestorePayload(goalData));

    res.status(201).json({
      success: true,
      data: { id: goalRef.id, ...goalData },
    });
  } catch (error: any) {
    console.error('[Goals POST] Error:', error);
    res.status(400).json({
      success: false,
      error: { code: 'CREATION_FAILED', message: error?.message || 'Failed to create goal.' },
    });
  }
});

/**
 * PATCH /api/goals/:id - Update goal or checklist items
 */
router.patch('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const goalId = req.params.id;
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const parsed = UpdateGoalSchema.parse(body);

    const goalRef = adminDb.collection('users').doc(uid).collection('goals').doc(goalId);
    const snap = await goalRef.get();

    if (!snap.exists) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Goal not found.' },
      });
      return;
    }

    const currentData = snap.data() as Goal;
    const updatedTasks = parsed.tasks || currentData.tasks || [];

    // Recalculate progress if tasks updated
    let progress = parsed.progress !== undefined ? parsed.progress : currentData.progress;
    if (parsed.tasks) {
      const completed = updatedTasks.filter(t => t.completed).length;
      progress = updatedTasks.length > 0 ? Math.round((completed / updatedTasks.length) * 100) : 0;
    }

    let status = parsed.status || currentData.status;
    if (progress === 100) status = 'completed';
    else if (progress > 0 && status === 'not_started') status = 'in_progress';

    const updates = sanitizeFirestorePayload({
      ...parsed,
      tasks: updatedTasks,
      progress,
      status,
      updatedAt: new Date().toISOString(),
    });

    await goalRef.update(updates);
    const updatedSnap = await goalRef.get();

    res.json({
      success: true,
      data: { id: updatedSnap.id, ...updatedSnap.data() },
    });
  } catch (error: any) {
    console.error('[Goals PATCH] Error:', error);
    res.status(400).json({
      success: false,
      error: { code: 'UPDATE_FAILED', message: error?.message || 'Failed to update goal.' },
    });
  }
});

/**
 * DELETE /api/goals/:id - Delete goal
 */
router.delete('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const goalId = req.params.id;

    const goalRef = adminDb.collection('users').doc(uid).collection('goals').doc(goalId);
    await goalRef.delete();

    res.json({
      success: true,
      data: { deleted: true },
    });
  } catch (error: any) {
    console.error('[Goals DELETE] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'DELETE_FAILED', message: 'Failed to delete goal.' },
    });
  }
});

export default router;
