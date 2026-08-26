import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { adminDb, sanitizeFirestorePayload } from '../firebaseAdmin';
import { UpdateSettingsSchema } from '../validators';
import { UserSettings } from '../../src/types';

const router = Router();
router.use(requireAuth);

const defaultSettings: UserSettings = {
  theme: 'light',
  accentColor: 'indigo',
  aiTone: 'empathetic',
  aiResponseLength: 'balanced',
  defaultMode: 'reflect',
  memoryEnabled: true,
  dailyReminderEnabled: true,
  dailyReminderTime: '20:00',
  weeklyReflectionDay: 'Sunday',
  notificationPreferences: {
    inApp: true,
    reflectionPrompts: true,
    goalMilestones: true,
  },
};

/**
 * GET /api/settings - Fetch user settings
 */
router.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const settingsDoc = await adminDb.collection('users').doc(uid).collection('settings').doc('preferences').get();

    if (!settingsDoc.exists) {
      res.json({
        success: true,
        data: defaultSettings,
      });
      return;
    }

    res.json({
      success: true,
      data: { ...defaultSettings, ...settingsDoc.data() },
    });
  } catch (error: any) {
    console.error('[Settings GET] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'FETCH_ERROR', message: 'Failed to fetch settings.' },
    });
  }
});

/**
 * PATCH /api/settings - Update user settings
 */
router.patch('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const parsed = UpdateSettingsSchema.parse(body);

    const settingsRef = adminDb.collection('users').doc(uid).collection('settings').doc('preferences');
    await settingsRef.set(sanitizeFirestorePayload({
      ...parsed,
      updatedAt: new Date().toISOString(),
    }), { merge: true });

    const updatedDoc = await settingsRef.get();

    res.json({
      success: true,
      data: { ...defaultSettings, ...updatedDoc.data() },
    });
  } catch (error: any) {
    console.error('[Settings PATCH] Error:', error);
    res.status(400).json({
      success: false,
      error: { code: 'UPDATE_FAILED', message: error?.message || 'Failed to update settings.' },
    });
  }
});

export default router;
