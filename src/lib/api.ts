import { auth, db } from './firebase';
import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  limit, 
  where,
  writeBatch
} from 'firebase/firestore';
import { 
  ApiResponse, 
  Conversation, 
  Message, 
  Goal, 
  AIMemory, 
  DocumentItem, 
  InsightData, 
  UserSettings, 
  AIMode,
  MoodType
} from '../types';

/**
 * Strict undefined-stripping utility (Zero-Crash Payload Hygiene)
 */
function sanitizePayload<T>(obj: T): T {
  if (!obj || typeof obj !== 'object') return obj;
  return JSON.parse(JSON.stringify(obj, (_, value) => (value === undefined ? null : value)));
}

async function getAuthHeaders(): Promise<HeadersInit> {
  const user = auth.currentUser;
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (user) {
    try {
      const token = await user.getIdToken();
      headers['Authorization'] = `Bearer ${token}`;
    } catch (err) {
      console.error('Error fetching ID token:', err);
    }
  }

  return headers;
}

async function aiRequest<T>(endpoint: string, payload: any): Promise<T> {
  const headers = await getAuthHeaders();
  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload || {}),
  });

  let json: ApiResponse<T>;
  try {
    json = await response.json();
  } catch (err) {
    throw new Error(`Server returned invalid response status ${response.status}`);
  }

  if (!response.ok || !json.success) {
    const errorMsg = json.error?.message || `AI Request failed with status ${response.status}`;
    const errorObj = new Error(errorMsg);
    (errorObj as any).code = json.error?.code || 'AI_ERROR';
    throw errorObj;
  }

  return json.data as T;
}

function getUserId(): string {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('User is not signed in. Please log in to continue.');
  }
  return user.uid;
}

export const api = {
  // ==========================================
  // CONVERSATIONS
  // ==========================================
  async getConversations(params?: { tag?: string; favorite?: boolean; search?: string }): Promise<Conversation[]> {
    const uid = getUserId();
    const convRef = collection(db, 'users', uid, 'conversations');
    const q = query(convRef, orderBy('updatedAt', 'desc'), limit(100));
    const snapshot = await getDocs(q);

    let conversations: Conversation[] = snapshot.docs.map(d => ({
      id: d.id,
      ...d.data(),
    } as Conversation));

    if (params?.favorite) {
      conversations = conversations.filter(c => c.favorite);
    }
    if (params?.tag) {
      conversations = conversations.filter(c => c.tags?.includes(params.tag!));
    }
    if (params?.search) {
      const s = params.search.toLowerCase();
      conversations = conversations.filter(c => 
        c.title?.toLowerCase().includes(s) || 
        c.summary?.toLowerCase().includes(s) ||
        c.tags?.some(t => t.toLowerCase().includes(s))
      );
    }

    return conversations;
  },

  async getConversation(id: string): Promise<{ conversation: Conversation; messages: Message[] }> {
    const uid = getUserId();
    const convDocRef = doc(db, 'users', uid, 'conversations', id);
    const convSnap = await getDoc(convDocRef);

    if (!convSnap.exists()) {
      throw new Error('Conversation not found.');
    }

    const messagesRef = collection(db, 'users', uid, 'conversations', id, 'messages');
    const messagesQuery = query(messagesRef, orderBy('createdAt', 'asc'), limit(200));
    const messagesSnap = await getDocs(messagesQuery);

    const messages: Message[] = messagesSnap.docs.map(d => ({
      id: d.id,
      ...d.data(),
    } as Message));

    return {
      conversation: { id: convSnap.id, ...convSnap.data() } as Conversation,
      messages,
    };
  },

  async createConversation(data: {
    title?: string;
    mode: AIMode;
    mood?: string;
    tags?: string[];
    initialMessage?: string;
    attachedDocumentIds?: string[];
  }): Promise<{ conversation: Conversation; initialResponse?: Message }> {
    const uid = getUserId();
    const nowIso = new Date().toISOString();
    const convRef = doc(collection(db, 'users', uid, 'conversations'));
    
    const title = data.title || (data.initialMessage ? data.initialMessage.slice(0, 45) + '...' : 'New Reflection');

    const convData: Omit<Conversation, 'id'> = {
      userId: uid,
      title: title,
      mode: data.mode,
      mood: data.mood as any,
      tags: data.tags || [],
      favorite: false,
      archived: false,
      messageCount: 0,
      attachedDocumentIds: data.attachedDocumentIds || [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await setDoc(convRef, sanitizePayload(convData));

    let initialResponse: Message | undefined;

    if (data.initialMessage) {
      // 1. Save user initial message
      const userMsgRef = doc(collection(db, 'users', uid, 'conversations', convRef.id, 'messages'));
      const userMsgData: Omit<Message, 'id'> = {
        conversationId: convRef.id,
        role: 'user',
        content: data.initialMessage,
        createdAt: nowIso,
        mode: data.mode,
      };
      await setDoc(userMsgRef, sanitizePayload(userMsgData));

      // 2. Fetch context memories and docs
      let userMemories: string[] = [];
      try {
        const memSnap = await getDocs(query(collection(db, 'users', uid, 'memories'), where('approved', '==', true), limit(10)));
        userMemories = memSnap.docs.map(d => d.data().content);
      } catch (e) {
        console.warn('Memory fetch note:', e);
      }

      let attachedDocuments: Array<{ name: string; content: string }> = [];
      if (data.attachedDocumentIds && data.attachedDocumentIds.length > 0) {
        for (const docId of data.attachedDocumentIds.slice(0, 3)) {
          try {
            const dSnap = await getDoc(doc(db, 'users', uid, 'documents', docId));
            if (dSnap.exists()) {
              const dData = dSnap.data();
              attachedDocuments.push({ name: dData?.name || 'Document', content: dData?.textContent || '' });
            }
          } catch (e) {
            console.warn('Doc fetch note:', e);
          }
        }
      }

      // 3. Call server AI generation route
      const aiResult = await aiRequest<{
        text: string;
        memoryCandidates?: string[];
        suggestedGoals?: Array<{ title: string; description: string; tasks: string[]; category?: string }>;
      }>('/api/ai/generate', {
        mode: data.mode,
        recentMessages: [{ role: 'user', content: data.initialMessage }],
        userMemories,
        attachedDocuments,
      });

      // 4. Save assistant message
      const assistantMsgRef = doc(collection(db, 'users', uid, 'conversations', convRef.id, 'messages'));
      const assistantMsgData: Omit<Message, 'id'> = {
        conversationId: convRef.id,
        role: 'assistant',
        content: aiResult.text,
        createdAt: new Date().toISOString(),
        mode: data.mode,
        memoryCandidates: aiResult.memoryCandidates,
        suggestedGoals: aiResult.suggestedGoals,
      };
      await setDoc(assistantMsgRef, sanitizePayload(assistantMsgData));

      initialResponse = {
        id: assistantMsgRef.id,
        ...assistantMsgData,
      };

      await updateDoc(convRef, sanitizePayload({
        messageCount: 2,
        lastMessagePreview: aiResult.text.slice(0, 100),
        updatedAt: new Date().toISOString(),
      }));
    }

    return {
      conversation: {
        id: convRef.id,
        ...convData,
        messageCount: initialResponse ? 2 : 0,
      },
      initialResponse,
    };
  },

  async updateConversation(id: string, updates: Partial<Conversation>): Promise<Conversation> {
    const uid = getUserId();
    const convRef = doc(db, 'users', uid, 'conversations', id);
    const payload = sanitizePayload({
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    await updateDoc(convRef, payload);
    const snap = await getDoc(convRef);
    return { id: snap.id, ...snap.data() } as Conversation;
  },

  async deleteConversation(id: string): Promise<{ deleted: boolean }> {
    const uid = getUserId();
    const convRef = doc(db, 'users', uid, 'conversations', id);
    const msgsSnap = await getDocs(collection(db, 'users', uid, 'conversations', id, 'messages'));
    
    const batch = writeBatch(db);
    msgsSnap.docs.forEach(d => batch.delete(d.ref));
    batch.delete(convRef);
    await batch.commit();

    return { deleted: true };
  },

  async sendMessage(
    conversationId: string,
    content: string,
    mode?: AIMode,
    attachedDocIds?: string[]
  ): Promise<{ userMessage: Message; assistantMessage: Message; updatedSummary?: string }> {
    const uid = getUserId();
    const convRef = doc(db, 'users', uid, 'conversations', conversationId);
    const convSnap = await getDoc(convRef);

    if (!convSnap.exists()) {
      throw new Error('Conversation not found.');
    }

    const convData = convSnap.data() as Conversation;
    const activeMode = mode || convData.mode || 'reflect';

    // 1. Save user message to Firestore
    const userMsgRef = doc(collection(db, 'users', uid, 'conversations', conversationId, 'messages'));
    const userMsgData: Omit<Message, 'id'> = {
      conversationId,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
      mode: activeMode,
    };
    await setDoc(userMsgRef, sanitizePayload(userMsgData));

    // 2. Fetch recent messages
    const recentSnap = await getDocs(
      query(collection(db, 'users', uid, 'conversations', conversationId, 'messages'), orderBy('createdAt', 'desc'), limit(12))
    );
    const recentMessages = recentSnap.docs.reverse().map(d => ({
      role: d.data().role as 'user' | 'assistant',
      content: d.data().content as string,
    }));

    // 3. Fetch approved memories
    let userMemories: string[] = [];
    try {
      const memSnap = await getDocs(query(collection(db, 'users', uid, 'memories'), where('approved', '==', true), limit(10)));
      userMemories = memSnap.docs.map(d => d.data().content);
    } catch (e) {
      console.warn('Memory query note:', e);
    }

    // 4. Fetch attached docs
    const targetDocIds = attachedDocIds?.length ? attachedDocIds : (convData.attachedDocumentIds || []);
    let attachedDocuments: Array<{ name: string; content: string }> = [];
    if (targetDocIds && targetDocIds.length > 0) {
      for (const docId of targetDocIds.slice(0, 3)) {
        try {
          const dSnap = await getDoc(doc(db, 'users', uid, 'documents', docId));
          if (dSnap.exists()) {
            const dData = dSnap.data();
            attachedDocuments.push({ name: dData?.name || 'Document', content: dData?.textContent || '' });
          }
        } catch (e) {
          console.warn('Doc lookup note:', e);
        }
      }
    }

    // 5. Fetch user settings
    let userSettings: any = {};
    try {
      const setSnap = await getDoc(doc(db, 'users', uid, 'settings', 'preferences'));
      if (setSnap.exists()) userSettings = setSnap.data();
    } catch (e) {
      console.warn('Settings note:', e);
    }

    // 6. Generate AI response from backend with Fallback Ladder
    const aiResult = await aiRequest<{
      text: string;
      memoryCandidates?: string[];
      suggestedGoals?: Array<{ title: string; description: string; tasks: string[]; category?: string }>;
    }>('/api/ai/generate', {
      mode: activeMode,
      recentMessages,
      conversationSummary: convData.summary,
      userMemories,
      attachedDocuments,
      userSettings,
    });

    // 7. Save Assistant message to Firestore
    const assistantMsgRef = doc(collection(db, 'users', uid, 'conversations', conversationId, 'messages'));
    const assistantMsgData: Omit<Message, 'id'> = {
      conversationId,
      role: 'assistant',
      content: aiResult.text,
      createdAt: new Date().toISOString(),
      mode: activeMode,
      memoryCandidates: aiResult.memoryCandidates,
      suggestedGoals: aiResult.suggestedGoals,
    };
    await setDoc(assistantMsgRef, sanitizePayload(assistantMsgData));

    const newCount = (convData.messageCount || 0) + 2;
    await updateDoc(convRef, sanitizePayload({
      messageCount: newCount,
      lastMessagePreview: aiResult.text.slice(0, 120),
      updatedAt: new Date().toISOString(),
    }));

    return {
      userMessage: { id: userMsgRef.id, ...userMsgData },
      assistantMessage: { id: assistantMsgRef.id, ...assistantMsgData },
    };
  },

  async summarizeConversation(conversationId: string): Promise<{ summary: string }> {
    const uid = getUserId();
    const convRef = doc(db, 'users', uid, 'conversations', conversationId);
    const msgsSnap = await getDocs(query(collection(db, 'users', uid, 'conversations', conversationId, 'messages'), orderBy('createdAt', 'asc')));

    const messages = msgsSnap.docs.map(d => ({ role: d.data().role, content: d.data().content }));
    const { summary } = await aiRequest<{ summary: string }>('/api/ai/summarize', { messages });

    await updateDoc(convRef, sanitizePayload({
      summary,
      updatedAt: new Date().toISOString(),
    }));

    return { summary };
  },

  // ==========================================
  // REFLECTIONS (WEEKLY / MONTHLY)
  // ==========================================
  async generateWeeklyReflection(): Promise<{ weeklyReflection: string; period: string }> {
    const uid = getUserId();
    const convSnap = await getDocs(query(collection(db, 'users', uid, 'conversations'), orderBy('updatedAt', 'desc'), limit(15)));

    if (convSnap.empty) {
      throw new Error('No journal reflections recorded yet. Write a few reflections to generate a weekly synthesis!');
    }

    const summariesText = convSnap.docs
      .map(d => {
        const c = d.data();
        return `Reflection: "${c.title}" (Mood: ${c.mood || 'unspecified'}, Tags: ${(c.tags || []).join(', ')})\nSummary: ${c.summary || c.lastMessagePreview || 'Reflection recorded'}`;
      })
      .join('\n\n');

    const result = await aiRequest<{ text: string; period: string }>('/api/ai/periodic-reflection', {
      type: 'weekly',
      summariesText,
    });

    const nowIso = new Date().toISOString();
    await setDoc(doc(db, 'users', uid, 'insights', 'latest'), sanitizePayload({
      weeklySummary: {
        period: result.period,
        summary: result.text,
        createdAt: nowIso,
      },
      updatedAt: nowIso,
    }), { merge: true });

    return {
      weeklyReflection: result.text,
      period: result.period,
    };
  },

  async generateMonthlyReflection(): Promise<{ monthlyReflection: string; period: string }> {
    const uid = getUserId();
    const convSnap = await getDocs(query(collection(db, 'users', uid, 'conversations'), orderBy('updatedAt', 'desc'), limit(30)));

    if (convSnap.empty) {
      throw new Error('No journal reflections recorded yet.');
    }

    const summariesText = convSnap.docs
      .map(d => {
        const c = d.data();
        return `Reflection: "${c.title}" (Date: ${c.createdAt?.slice(0, 10)}, Mood: ${c.mood || 'unspecified'})\nSummary: ${c.summary || c.lastMessagePreview || 'Reflection'}`;
      })
      .join('\n\n');

    const result = await aiRequest<{ text: string; period: string }>('/api/ai/periodic-reflection', {
      type: 'monthly',
      summariesText,
    });

    const nowIso = new Date().toISOString();
    await setDoc(doc(db, 'users', uid, 'insights', 'latest'), sanitizePayload({
      monthlySummary: {
        period: result.period,
        summary: result.text,
        createdAt: nowIso,
      },
      updatedAt: nowIso,
    }), { merge: true });

    return {
      monthlyReflection: result.text,
      period: result.period,
    };
  },

  // ==========================================
  // GOALS
  // ==========================================
  async getGoals(): Promise<Goal[]> {
    const uid = getUserId();
    const snapshot = await getDocs(query(collection(db, 'users', uid, 'goals'), orderBy('createdAt', 'desc'), limit(100)));
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Goal));
  },

  async createGoal(data: {
    title: string;
    description: string;
    category?: string;
    targetDate?: string;
    tasks?: Array<{ title: string; completed?: boolean }>;
    sourceConversationId?: string;
  }): Promise<Goal> {
    const uid = getUserId();
    const nowIso = new Date().toISOString();
    const goalRef = doc(collection(db, 'users', uid, 'goals'));

    const goalTasks = (data.tasks || []).map((t, idx) => ({
      id: `task_${Date.now()}_${idx}`,
      title: t.title,
      completed: !!t.completed,
    }));

    const newGoal: Omit<Goal, 'id'> = {
      userId: uid,
      title: data.title,
      description: data.description,
      category: data.category || 'Personal Growth',
      status: 'not_started',
      progress: 0,
      targetDate: data.targetDate || undefined,
      tasks: goalTasks,
      sourceConversationId: data.sourceConversationId || undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await setDoc(goalRef, sanitizePayload(newGoal));
    return { id: goalRef.id, ...newGoal } as Goal;
  },

  async updateGoal(id: string, updates: Partial<Goal>): Promise<Goal> {
    const uid = getUserId();
    const goalRef = doc(db, 'users', uid, 'goals', id);
    const payload = sanitizePayload({
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    await updateDoc(goalRef, payload);
    const snap = await getDoc(goalRef);
    return { id: snap.id, ...snap.data() } as Goal;
  },

  async deleteGoal(id: string): Promise<{ deleted: boolean }> {
    const uid = getUserId();
    await deleteDoc(doc(db, 'users', uid, 'goals', id));
    return { deleted: true };
  },

  // ==========================================
  // AI MEMORIES
  // ==========================================
  async getMemories(): Promise<AIMemory[]> {
    const uid = getUserId();
    const snapshot = await getDocs(query(collection(db, 'users', uid, 'memories'), orderBy('createdAt', 'desc'), limit(100)));
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as AIMemory));
  },

  async createMemory(data: {
    content: string;
    category?: string;
    source?: 'conversation' | 'manual' | 'document';
    sourceConversationId?: string;
    approved?: boolean;
  }): Promise<AIMemory> {
    const uid = getUserId();
    const nowIso = new Date().toISOString();
    const memRef = doc(collection(db, 'users', uid, 'memories'));

    const newMem: Omit<AIMemory, 'id'> = {
      userId: uid,
      content: data.content,
      category: data.category || 'General Context',
      source: data.source || 'manual',
      sourceConversationId: data.sourceConversationId || undefined,
      approved: data.approved !== undefined ? data.approved : true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await setDoc(memRef, sanitizePayload(newMem));
    return { id: memRef.id, ...newMem } as AIMemory;
  },

  async updateMemory(id: string, updates: Partial<AIMemory>): Promise<AIMemory> {
    const uid = getUserId();
    const memRef = doc(db, 'users', uid, 'memories', id);
    const payload = sanitizePayload({
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    await updateDoc(memRef, payload);
    const snap = await getDoc(memRef);
    return { id: snap.id, ...snap.data() } as AIMemory;
  },

  async deleteMemory(id: string): Promise<{ deleted: boolean }> {
    const uid = getUserId();
    await deleteDoc(doc(db, 'users', uid, 'memories', id));
    return { deleted: true };
  },

  // ==========================================
  // INSIGHTS & ANALYTICS
  // ==========================================
  async getInsights(): Promise<InsightData> {
    const uid = getUserId();
    
    const insightSnap = await getDoc(doc(db, 'users', uid, 'insights', 'summary'));
    const latestSnap = await getDoc(doc(db, 'users', uid, 'insights', 'latest'));
    
    const convSnap = await getDocs(query(collection(db, 'users', uid, 'conversations'), orderBy('createdAt', 'desc'), limit(100)));
    const goalsSnap = await getDocs(query(collection(db, 'users', uid, 'goals'), limit(100)));

    const conversations = convSnap.docs.map(d => d.data());
    const goals = goalsSnap.docs.map(d => d.data());

    const moodCounts: Record<MoodType, number> = {
      great: 0,
      good: 0,
      okay: 0,
      low: 0,
      difficult: 0,
    };
    const tagCounts: Record<string, number> = {};

    conversations.forEach(c => {
      if (c.mood && c.mood in moodCounts) {
        moodCounts[c.mood as MoodType] += 1;
      }
      if (Array.isArray(c.tags)) {
        c.tags.forEach((t: string) => {
          tagCounts[t] = (tagCounts[t] || 0) + 1;
        });
      }
    });

    const topThemes = Object.entries(tagCounts)
      .map(([theme, count]) => ({ theme, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const topTags = Object.entries(tagCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const completedGoals = goals.filter(g => g.status === 'completed').length;
    const inProgressGoals = goals.filter(g => g.status === 'in_progress').length;

    const storedData = insightSnap.exists() ? insightSnap.data() : {};
    const latestData = latestSnap.exists() ? latestSnap.data() : {};

    const insightData: InsightData = {
      id: 'summary',
      userId: uid,
      totalReflections: conversations.length,
      totalWordsReflected: storedData?.totalWordsReflected || (conversations.length * 120),
      reflectionStreakDays: storedData?.reflectionStreakDays || (conversations.length > 0 ? 1 : 0),
      moodDistribution: moodCounts,
      topThemes,
      topTags,
      goalsSummary: {
        total: goals.length,
        completed: completedGoals,
        inProgress: inProgressGoals,
        completionRate: goals.length > 0 ? Math.round((completedGoals / goals.length) * 100) : 0,
      },
      weeklySummary: latestData?.weeklySummary || undefined,
      monthlySummary: latestData?.monthlySummary || undefined,
      updatedAt: storedData?.updatedAt || new Date().toISOString(),
    };

    return insightData;
  },

  async generateInsights(): Promise<InsightData> {
    const uid = getUserId();
    const convSnap = await getDocs(query(collection(db, 'users', uid, 'conversations'), limit(20)));
    const goalsSnap = await getDocs(query(collection(db, 'users', uid, 'goals'), limit(10)));
    const memSnap = await getDocs(query(collection(db, 'users', uid, 'memories'), limit(10)));

    const reflectionsText = convSnap.docs.map(d => `Title: ${d.data().title}, Summary: ${d.data().summary || d.data().lastMessagePreview || ''}`).join('\n');
    const goalsText = goalsSnap.docs.map(d => `Goal: ${d.data().title} (${d.data().status})`).join('\n');
    const memoriesText = memSnap.docs.map(d => `Memory: ${d.data().content}`).join('\n');

    const synthesis = await aiRequest<{
      aiSynthesisSummary: string;
      keyBreakthroughs: string[];
      growthRecommendations: string[];
    }>('/api/ai/insights-synthesis', {
      reflectionsText,
      goalsText,
      memoriesText,
    });

    const nowIso = new Date().toISOString();
    const updatedInsights = {
      ...synthesis,
      updatedAt: nowIso,
    };

    await setDoc(doc(db, 'users', uid, 'insights', 'summary'), sanitizePayload(updatedInsights), { merge: true });
    return this.getInsights();
  },

  // ==========================================
  // DOCUMENTS
  // ==========================================
  async getDocuments(): Promise<DocumentItem[]> {
    const uid = getUserId();
    const snapshot = await getDocs(query(collection(db, 'users', uid, 'documents'), orderBy('createdAt', 'desc'), limit(50)));
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as DocumentItem));
  },

  async uploadDocument(data: {
    name: string;
    textContent: string;
    size: number;
    mimeType: string;
  }): Promise<DocumentItem> {
    const uid = getUserId();
    const nowIso = new Date().toISOString();
    const docRef = doc(collection(db, 'users', uid, 'documents'));

    const newDoc: Omit<DocumentItem, 'id'> = {
      userId: uid,
      name: data.name,
      textContent: data.textContent,
      size: data.size,
      mimeType: data.mimeType,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await setDoc(docRef, sanitizePayload(newDoc));
    return { id: docRef.id, ...newDoc } as DocumentItem;
  },

  async deleteDocument(id: string): Promise<{ deleted: boolean }> {
    const uid = getUserId();
    await deleteDoc(doc(db, 'users', uid, 'documents', id));
    return { deleted: true };
  },

  // ==========================================
  // USER SETTINGS
  // ==========================================
  async getSettings(): Promise<UserSettings> {
    const uid = getUserId();
    const snap = await getDoc(doc(db, 'users', uid, 'settings', 'preferences'));
    if (snap.exists()) {
      return snap.data() as UserSettings;
    }
    return {
      theme: 'system',
      accentColor: '#5A5A40',
      aiTone: 'empathetic',
      aiResponseLength: 'balanced',
      defaultMode: 'reflect',
      memoryEnabled: true,
      dailyReminderEnabled: false,
      dailyReminderTime: '20:00',
      weeklyReflectionDay: 'Sunday',
      notificationPreferences: {
        inApp: true,
        reflectionPrompts: true,
        goalMilestones: true,
      },
    };
  },

  async updateSettings(settings: Partial<UserSettings>): Promise<UserSettings> {
    const uid = getUserId();
    const setRef = doc(db, 'users', uid, 'settings', 'preferences');
    await setDoc(setRef, sanitizePayload(settings), { merge: true });
    const updatedSnap = await getDoc(setRef);
    return updatedSnap.data() as UserSettings;
  },

  // ==========================================
  // SEARCH
  // ==========================================
  async searchJournal(searchQuery: string, filters?: { tag?: string; mood?: string; startDate?: string; endDate?: string }): Promise<{
    conversations: Conversation[];
    messages: Message[];
  }> {
    const allConvs = await this.getConversations();
    const q = searchQuery.toLowerCase().trim();

    const matchedConvs = allConvs.filter(c => {
      if (filters?.tag && !c.tags?.includes(filters.tag)) return false;
      if (filters?.mood && c.mood !== filters.mood) return false;
      if (filters?.startDate && c.createdAt < filters.startDate) return false;
      if (filters?.endDate && c.createdAt > filters.endDate) return false;

      if (!q) return true;
      return (
        c.title?.toLowerCase().includes(q) ||
        c.summary?.toLowerCase().includes(q) ||
        c.lastMessagePreview?.toLowerCase().includes(q) ||
        c.tags?.some(t => t.toLowerCase().includes(q))
      );
    });

    return {
      conversations: matchedConvs,
      messages: [],
    };
  },

  // ==========================================
  // STARTER SAMPLE DATA SEEDING
  // ==========================================
  async seedData(): Promise<{ success: boolean; message: string; data: any }> {
    const uid = getUserId();
    const now = new Date();

    const sampleConversations = [
      {
        title: "Morning Clarity & Prioritizing Deep Work",
        mode: "reflect" as AIMode,
        mood: "peaceful",
        tags: ["Focus", "Mindfulness", "DailyCheckin"],
        favorite: true,
        summary: "Explored intentional focus boundaries and shifting from reactive firefighting to proactive creative blocks.",
        lastMessagePreview: "Recognizing that saying yes to unplanned meetings was actually saying no to deep strategic progress.",
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 2).toISOString(),
        updatedAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 2).toISOString(),
        messages: [
          {
            role: "user" as const,
            content: "I felt overwhelmed by incoming pings this morning. I want to build a routine where mornings are protected for deep creative thinking.",
            createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 2).toISOString(),
          },
          {
            role: "assistant" as const,
            content: "That awareness is a powerful catalyst for change. When you look at your most energizing mornings, what boundary was in place that allowed you to feel centered before the noise arrived?",
            createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 2 + 10000).toISOString(),
          }
        ]
      },
      {
        title: "Socratic Inquiry into Leadership Communication",
        mode: "socratic" as AIMode,
        mood: "good",
        tags: ["Leadership", "Growth"],
        favorite: false,
        summary: "Deconstructed assumptions about direct feedback and emotional safety in team check-ins.",
        lastMessagePreview: "Clarity is kindness; framing feedback around shared goals prevents defensive reactions.",
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24).toISOString(),
        updatedAt: new Date(now.getTime() - 1000 * 60 * 60 * 24).toISOString(),
        messages: [
          {
            role: "user" as const,
            content: "I noticed I hesitate to give direct critical feedback because I worry about discouraging people.",
            createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24).toISOString(),
          },
          {
            role: "assistant" as const,
            content: "What underlying belief makes you equate honest feedback with discouragement, rather than an investment in their growth?",
            createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 + 12000).toISOString(),
          }
        ]
      },
      {
        title: "Evening Decompression & Gratitude",
        mode: "reflect" as AIMode,
        mood: "good",
        tags: ["Gratitude", "EveningReflection"],
        favorite: true,
        summary: "Reflected on supportive colleagues, time outdoors, and personal resilience.",
        lastMessagePreview: "Gratitude grounds us in what is present rather than what is pending.",
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 3).toISOString(),
        updatedAt: new Date(now.getTime() - 1000 * 60 * 60 * 3).toISOString(),
        messages: [
          {
            role: "user" as const,
            content: "Grateful for a quiet evening walk in the crisp air and an encouraging note from my project partner.",
            createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 3).toISOString(),
          },
          {
            role: "assistant" as const,
            content: "Carrying these small moments of grace into your evening creates restorative sleep. Notice how your body feels right now when honoring these gifts.",
            createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 3 + 15000).toISOString(),
          }
        ]
      }
    ];

    for (const conv of sampleConversations) {
      const { messages, ...meta } = conv;
      const cRef = doc(collection(db, 'users', uid, 'conversations'));
      await setDoc(cRef, sanitizePayload({ ...meta, userId: uid, messageCount: messages.length }));

      for (const msg of messages) {
        const mRef = doc(collection(db, 'users', uid, 'conversations', cRef.id, 'messages'));
        await setDoc(mRef, sanitizePayload({ ...msg, conversationId: cRef.id, userId: uid }));
      }
    }

    const sampleGoals = [
      {
        title: "Establish 90-Minute Morning Deep Work Blocks",
        description: "Protect uninterrupted focus before opening email and communication channels.",
        category: "Career & Skills",
        status: "in_progress" as const,
        progress: 66,
        targetDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 14).toISOString().slice(0, 10),
        tasks: [
          { id: "task-1", title: "Set calendar block for 9:00 - 10:30 AM", completed: true },
          { id: "task-2", title: "Configure Do Not Disturb on phone and Slack", completed: true },
          { id: "task-3", title: "Track completed deep work days for 2 consecutive weeks", completed: false }
        ],
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 4).toISOString(),
        updatedAt: now.toISOString(),
        userId: uid,
      },
      {
        title: "Mindful Evening Wind-Down Routine",
        description: "Disconnect from screen blue-light 45 minutes prior to sleep.",
        category: "Wellbeing & Health",
        status: "in_progress" as const,
        progress: 50,
        targetDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 30).toISOString().slice(0, 10),
        tasks: [
          { id: "task-a", title: "Put phone on charger in separate room", completed: true },
          { id: "task-b", title: "10 minutes of journaling or reading physical book", completed: false }
        ],
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 7).toISOString(),
        updatedAt: now.toISOString(),
        userId: uid,
      }
    ];

    for (const g of sampleGoals) {
      const gRef = doc(collection(db, 'users', uid, 'goals'));
      await setDoc(gRef, sanitizePayload(g));
    }

    const sampleMemories = [
      {
        content: "Values morning quiet time and prefers direct, compassionate feedback over indirect suggestions.",
        category: "Core Values",
        source: "conversation" as const,
        approved: true,
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 3).toISOString(),
        userId: uid,
      },
      {
        content: "Working on transitioning from reactive multitasking to disciplined single-tasking.",
        category: "Growth & Habits",
        source: "conversation" as const,
        approved: true,
        createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 1).toISOString(),
        userId: uid,
      }
    ];

    for (const m of sampleMemories) {
      const mRef = doc(collection(db, 'users', uid, 'memories'));
      await setDoc(mRef, sanitizePayload(m));
    }

    const sampleInsights = {
      reflectionStreakDays: 5,
      totalReflections: 3,
      totalGoalsCompleted: 1,
      totalMemoriesRetained: 2,
      moodDistribution: {
        great: 1,
        good: 2,
        okay: 0,
        low: 0,
        difficult: 0,
      },
      topThemes: [
        { theme: "Focus & Boundaries", count: 3 },
        { theme: "Growth Mindset", count: 2 },
        { theme: "Evening Restoration", count: 1 }
      ],
      aiSynthesisSummary: "Your reflections show a steady commitment to protecting your creative focus and deepening relational honesty. Evening reflections continue to nurture grounding and emotional clarity.",
      keyBreakthroughs: [
        "Identified that setting morning boundaries directly enhances daily calm and output quality.",
        "Shifted perception of critical feedback to an act of care and shared growth."
      ],
      growthRecommendations: [
        "Continue tracking the 90-minute morning deep work blocks.",
        "Experiment with a 5-minute mid-day somatic check-in before switching tasks."
      ],
      updatedAt: now.toISOString(),
      userId: uid,
    };

    await setDoc(doc(db, 'users', uid, 'insights', 'summary'), sanitizePayload(sampleInsights));

    return {
      success: true,
      message: "Sample data loaded successfully!",
      data: {
        conversationsCount: sampleConversations.length,
        goalsCount: sampleGoals.length,
        memoriesCount: sampleMemories.length,
      }
    };
  },

  // ==========================================
  // EXPORT & GDPR DELETION
  // ==========================================
  async exportData(): Promise<any> {
    const uid = getUserId();
    const convs = await this.getConversations();
    const goals = await this.getGoals();
    const memories = await this.getMemories();
    const documents = await this.getDocuments();
    const settings = await this.getSettings();
    const insights = await this.getInsights();

    return {
      exportTimestamp: new Date().toISOString(),
      userId: uid,
      conversations: convs,
      goals,
      memories,
      documents,
      settings,
      insights,
    };
  },

  async deleteAccount(): Promise<{ deleted: boolean }> {
    const uid = getUserId();
    const convsSnap = await getDocs(collection(db, 'users', uid, 'conversations'));
    for (const c of convsSnap.docs) {
      await this.deleteConversation(c.id);
    }
    const goalsSnap = await getDocs(collection(db, 'users', uid, 'goals'));
    for (const g of goalsSnap.docs) {
      await deleteDoc(g.ref);
    }
    const memSnap = await getDocs(collection(db, 'users', uid, 'memories'));
    for (const m of memSnap.docs) {
      await deleteDoc(m.ref);
    }
    const docsSnap = await getDocs(collection(db, 'users', uid, 'documents'));
    for (const d of docsSnap.docs) {
      await deleteDoc(d.ref);
    }
    await deleteDoc(doc(db, 'users', uid, 'settings', 'preferences'));
    await deleteDoc(doc(db, 'users', uid, 'insights', 'summary'));
    await deleteDoc(doc(db, 'users', uid, 'insights', 'latest'));
    await deleteDoc(doc(db, 'users', uid));

    return { deleted: true };
  }
};
