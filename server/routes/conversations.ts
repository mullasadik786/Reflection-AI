import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { rateLimit } from '../middleware/rateLimiter';
import { adminDb, sanitizeFirestorePayload } from '../firebaseAdmin';
import { CreateConversationSchema, UpdateConversationSchema, SendMessageSchema } from '../validators';
import { generateReflectionResponse, generateConversationSummary } from '../geminiService';
import { Conversation, Message, AIMode } from '../../src/types';

const router = Router();

// Apply auth to all conversation routes
router.use(requireAuth);

/**
 * GET /api/conversations - List conversations for authenticated user
 */
router.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const { favorite, tag, search } = req.query;

    const convRef = adminDb.collection('users').doc(uid).collection('conversations');
    const snapshot = await convRef.orderBy('updatedAt', 'desc').limit(100).get();

    let conversations: Conversation[] = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    } as Conversation));

    // Optional in-memory filters
    if (favorite === 'true') {
      conversations = conversations.filter(c => c.favorite);
    }
    if (tag && typeof tag === 'string') {
      conversations = conversations.filter(c => c.tags?.includes(tag));
    }
    if (search && typeof search === 'string') {
      const q = search.toLowerCase();
      conversations = conversations.filter(c => 
        c.title?.toLowerCase().includes(q) || 
        c.summary?.toLowerCase().includes(q) ||
        c.tags?.some(t => t.toLowerCase().includes(q))
      );
    }

    res.json({
      success: true,
      data: conversations,
    });
  } catch (error: any) {
    console.error('[Conversations GET] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'DATABASE_ERROR', message: 'Failed to retrieve conversations.' },
    });
  }
});

/**
 * POST /api/conversations - Create new reflection conversation
 */
router.post('/', rateLimit({ windowMs: 60000, maxRequests: 20 }), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const parsed = CreateConversationSchema.parse(body);

    const nowIso = new Date().toISOString();
    const convRef = adminDb.collection('users').doc(uid).collection('conversations').doc();

    const title = parsed.title || (parsed.initialMessage ? parsed.initialMessage.slice(0, 45) + '...' : 'New Reflection');

    const conversationData: Omit<Conversation, 'id'> = {
      userId: uid,
      title: title,
      mode: parsed.mode as AIMode,
      mood: parsed.mood as any,
      tags: parsed.tags || [],
      favorite: false,
      archived: false,
      messageCount: 0,
      attachedDocumentIds: parsed.attachedDocumentIds || [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await convRef.set(sanitizeFirestorePayload(conversationData));

    let initialResponse: Message | undefined;

    // If an initial message was provided, process it immediately
    if (parsed.initialMessage) {
      const userMsgRef = convRef.collection('messages').doc();
      const userMsgData: Omit<Message, 'id'> = {
        conversationId: convRef.id,
        role: 'user',
        content: parsed.initialMessage,
        createdAt: nowIso,
        mode: parsed.mode,
      };
      await userMsgRef.set(sanitizeFirestorePayload(userMsgData));

      // Fetch user memories and documents if attached
      const memoriesSnap = await adminDb.collection('users').doc(uid).collection('memories').where('approved', '==', true).limit(10).get();
      const userMemories = memoriesSnap.docs.map(d => d.data().content);

      // Fetch attached docs
      let attachedDocuments: Array<{ name: string; content: string }> = [];
      if (parsed.attachedDocumentIds && parsed.attachedDocumentIds.length > 0) {
        for (const docId of parsed.attachedDocumentIds.slice(0, 3)) {
          const docSnap = await adminDb.collection('users').doc(uid).collection('documents').doc(docId).get();
          if (docSnap.exists) {
            const dData = docSnap.data();
            attachedDocuments.push({ name: dData?.name || 'Document', content: dData?.textContent || '' });
          }
        }
      }

      // Fetch settings
      const settingsSnap = await adminDb.collection('users').doc(uid).collection('settings').doc('preferences').get();
      const userSettings = settingsSnap.exists ? settingsSnap.data() : {};

      // Generate Gemini response
      const aiResult = await generateReflectionResponse({
        mode: parsed.mode,
        recentMessages: [{ role: 'user', content: parsed.initialMessage }],
        userMemories,
        attachedDocuments,
        userSettings,
      });

      const assistantMsgRef = convRef.collection('messages').doc();
      const assistantMsgData: Omit<Message, 'id'> = {
        conversationId: convRef.id,
        role: 'assistant',
        content: aiResult.text,
        createdAt: new Date().toISOString(),
        mode: parsed.mode,
        memoryCandidates: aiResult.memoryCandidates,
        suggestedGoals: aiResult.suggestedGoals,
      };
      await assistantMsgRef.set(sanitizeFirestorePayload(assistantMsgData));

      initialResponse = {
        id: assistantMsgRef.id,
        ...assistantMsgData,
      };

      await convRef.update(sanitizeFirestorePayload({
        messageCount: 2,
        lastMessagePreview: aiResult.text.slice(0, 100),
        updatedAt: new Date().toISOString(),
      }));
    }

    res.status(201).json({
      success: true,
      data: {
        conversation: {
          id: convRef.id,
          ...conversationData,
          messageCount: initialResponse ? 2 : 0,
        },
        initialResponse,
      },
    });
  } catch (error: any) {
    console.error('[Conversations POST] Error:', error);
    res.status(400).json({
      success: false,
      error: { code: 'CREATION_FAILED', message: error?.message || 'Failed to create conversation.' },
    });
  }
});

/**
 * GET /api/conversations/:id - Get conversation details & messages
 */
router.get('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const conversationId = req.params.id;

    const convRef = adminDb.collection('users').doc(uid).collection('conversations').doc(conversationId);
    const convSnap = await convRef.get();

    if (!convSnap.exists) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Conversation not found.' },
      });
      return;
    }

    const messagesSnap = await convRef.collection('messages').orderBy('createdAt', 'asc').limit(100).get();
    const messages: Message[] = messagesSnap.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    } as Message));

    res.json({
      success: true,
      data: {
        conversation: { id: convSnap.id, ...convSnap.data() } as Conversation,
        messages,
      },
    });
  } catch (error: any) {
    console.error('[Conversations GET :id] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'FETCH_FAILED', message: 'Failed to fetch conversation.' },
    });
  }
});

/**
 * PATCH /api/conversations/:id - Update conversation metadata
 */
router.patch('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const conversationId = req.params.id;
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const parsed = UpdateConversationSchema.parse(body);

    const convRef = adminDb.collection('users').doc(uid).collection('conversations').doc(conversationId);
    const convSnap = await convRef.get();

    if (!convSnap.exists) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Conversation not found.' },
      });
      return;
    }

    const updatePayload = sanitizeFirestorePayload({
      ...parsed,
      updatedAt: new Date().toISOString(),
    });

    await convRef.update(updatePayload);
    const updatedSnap = await convRef.get();

    res.json({
      success: true,
      data: { id: updatedSnap.id, ...updatedSnap.data() },
    });
  } catch (error: any) {
    console.error('[Conversations PATCH] Error:', error);
    res.status(400).json({
      success: false,
      error: { code: 'UPDATE_FAILED', message: error?.message || 'Failed to update conversation.' },
    });
  }
});

/**
 * DELETE /api/conversations/:id - Delete conversation and its messages
 */
router.delete('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const conversationId = req.params.id;

    const convRef = adminDb.collection('users').doc(uid).collection('conversations').doc(conversationId);
    const messagesSnap = await convRef.collection('messages').get();

    const batch = adminDb.batch();
    messagesSnap.docs.forEach(doc => batch.delete(doc.ref));
    batch.delete(convRef);

    await batch.commit();

    res.json({
      success: true,
      data: { deleted: true },
    });
  } catch (error: any) {
    console.error('[Conversations DELETE] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'DELETE_FAILED', message: 'Failed to delete conversation.' },
    });
  }
});

/**
 * POST /api/conversations/:id/messages - Send user message and get Gemini response
 */
router.post('/:id/messages', rateLimit({ windowMs: 60000, maxRequests: 30 }), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const conversationId = req.params.id;
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const parsed = SendMessageSchema.parse(body);

    const convRef = adminDb.collection('users').doc(uid).collection('conversations').doc(conversationId);
    const convSnap = await convRef.get();

    if (!convSnap.exists) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Conversation not found.' },
      });
      return;
    }

    const convData = convSnap.data() as Conversation;
    const activeMode = parsed.mode || convData.mode || 'reflect';

    // 1. Save user message to Firestore
    const userMsgRef = convRef.collection('messages').doc();
    const userMsgData: Omit<Message, 'id'> = {
      conversationId,
      role: 'user',
      content: parsed.content,
      createdAt: new Date().toISOString(),
      mode: activeMode,
    };
    await userMsgRef.set(sanitizeFirestorePayload(userMsgData));

    // 2. Fetch recent messages for context
    const recentMessagesSnap = await convRef.collection('messages').orderBy('createdAt', 'desc').limit(12).get();
    const recentMessages = recentMessagesSnap.docs.reverse().map(d => ({
      role: d.data().role as 'user' | 'assistant',
      content: d.data().content as string,
    }));

    // 3. Fetch user memories
    const memoriesSnap = await adminDb.collection('users').doc(uid).collection('memories').where('approved', '==', true).limit(10).get();
    const userMemories = memoriesSnap.docs.map(d => d.data().content);

    // 4. Fetch attached documents
    const docIds = parsed.attachedDocumentIds?.length ? parsed.attachedDocumentIds : (convData.attachedDocumentIds || []);
    let attachedDocuments: Array<{ name: string; content: string }> = [];
    if (docIds && docIds.length > 0) {
      for (const docId of docIds.slice(0, 3)) {
        const docSnap = await adminDb.collection('users').doc(uid).collection('documents').doc(docId).get();
        if (docSnap.exists) {
          const dData = docSnap.data();
          attachedDocuments.push({ name: dData?.name || 'Document', content: dData?.textContent || '' });
        }
      }
    }

    // 5. Fetch user settings
    const settingsSnap = await adminDb.collection('users').doc(uid).collection('settings').doc('preferences').get();
    const userSettings = settingsSnap.exists ? settingsSnap.data() : {};

    // 6. Generate AI response with Fallback Ladder
    const aiResult = await generateReflectionResponse({
      mode: activeMode,
      recentMessages,
      conversationSummary: convData.summary,
      userMemories,
      attachedDocuments,
      userSettings,
    });

    // 7. Save Assistant message to Firestore
    const assistantMsgRef = convRef.collection('messages').doc();
    const assistantMsgData: Omit<Message, 'id'> = {
      conversationId,
      role: 'assistant',
      content: aiResult.text,
      createdAt: new Date().toISOString(),
      mode: activeMode,
      memoryCandidates: aiResult.memoryCandidates,
      suggestedGoals: aiResult.suggestedGoals,
    };
    await assistantMsgRef.set(sanitizeFirestorePayload(assistantMsgData));

    // 8. Update conversation stats & trigger rolling summary if conversation gets long (> 8 messages)
    let updatedSummary = convData.summary;
    const newCount = (convData.messageCount || 0) + 2;

    if (newCount >= 8 && newCount % 4 === 0) {
      try {
        const allMessagesSnap = await convRef.collection('messages').orderBy('createdAt', 'asc').limit(30).get();
        const allMessages = allMessagesSnap.docs.map(d => ({ role: d.data().role, content: d.data().content }));
        updatedSummary = await generateConversationSummary(allMessages);
      } catch (sumErr) {
        console.warn('Rolling summary generation notice:', sumErr);
      }
    }

    await convRef.update(sanitizeFirestorePayload({
      messageCount: newCount,
      lastMessagePreview: aiResult.text.slice(0, 120),
      summary: updatedSummary || null,
      updatedAt: new Date().toISOString(),
    }));

    res.json({
      success: true,
      data: {
        userMessage: { id: userMsgRef.id, ...userMsgData },
        assistantMessage: { id: assistantMsgRef.id, ...assistantMsgData },
        updatedSummary,
      },
    });
  } catch (error: any) {
    console.error('[Conversations SendMessage] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'AI_GENERATION_FAILED', message: error?.message || 'Failed to process reflection with Gemini.' },
    });
  }
});

/**
 * POST /api/conversations/:id/summarize - Explicitly summarize reflection
 */
router.post('/:id/summarize', rateLimit({ windowMs: 60000, maxRequests: 15 }), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const uid = req.user!.uid;
    const conversationId = req.params.id;

    const convRef = adminDb.collection('users').doc(uid).collection('conversations').doc(conversationId);
    const messagesSnap = await convRef.collection('messages').orderBy('createdAt', 'asc').get();

    if (messagesSnap.empty) {
      res.status(400).json({
        success: false,
        error: { code: 'EMPTY_CONVERSATION', message: 'No messages to summarize.' },
      });
      return;
    }

    const messages = messagesSnap.docs.map(d => ({ role: d.data().role, content: d.data().content }));
    const summary = await generateConversationSummary(messages);

    await convRef.update(sanitizeFirestorePayload({
      summary,
      updatedAt: new Date().toISOString(),
    }));

    res.json({
      success: true,
      data: { summary },
    });
  } catch (error: any) {
    console.error('[Summarize POST] Error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SUMMARY_FAILED', message: error?.message || 'Failed to summarize conversation.' },
    });
  }
});

export default router;
