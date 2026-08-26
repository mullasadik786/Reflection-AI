# Reflection AI — Private AI-Powered Journal & Personal Reflection Platform

Reflection AI is a private, owner-isolated AI-powered journal, philosophical sounding board, and goal organization platform built on Google Cloud Run, Firebase Auth/Firestore, and Google Gemini API (`@google/genai`).

---

## 1. Threat Summary & Countermeasures

| Threat Zone | Specific Threat / Vulnerability | OWASP Category | Countermeasure Implemented |
| :--- | :--- | :--- | :--- |
| **Input Surfaces** | Malicious injection in journal text / tags / documents | OWASP A03 / LLM02 | Zod schema validation across all routes, parameter sanitation, HTML/Markdown encoding. |
| **Planning & Reasoning** | Prompt injection via untrusted user inputs to alter AI rules | OWASP LLM01 | Strong system instructions delineating user reflection data from system directives; non-medical introspection guardrails. |
| **Tool & Key Execution** | Gemini API key extraction or client-side leakage | OWASP A01 / A05 | Zero client-side API keys. Server-side proxying in Node.js backend using GCP Secret Manager / `process.env.GEMINI_API_KEY`. |
| **Memory & State** | Cross-user data leakage or unauthorized document access | OWASP A01 | Strict Firebase Firestore Security Rules requiring `request.auth.uid == userId` on all document paths. Token verification on Express backend via Firebase Admin SDK. |
| **Inter-System Comms** | Unsanitized payloads crashing database drivers (`undefined` keys) | Reliability / CWE-476 | Zero-crash payload hygiene via `sanitizeFirestorePayload` utility stripping all `undefined` values before write operations. |

---

## 2. Functional Stability & Walkthrough Test Cases

Every user interaction has a corresponding test walkthrough:

### Test Case 1: Google Authentication & Owner-Bound Context
- **Step 1.1**: Open `/login`. Click "Continue with Google".
- **Step 1.2**: Complete federated Google authentication popup.
- **Step 1.3**: Verify redirection to `/dashboard`, greeting with user's first name, and initial profile creation under `/users/{uid}/profile/info`.
- **Step 1.4**: Confirm that accessing another user's UID or unauthorized endpoints returns `401 Unauthorized` or `403 Forbidden`.

### Test Case 2: Multi-Turn Journal Reflection with Gemini
- **Step 2.1**: On `/dashboard`, choose reflection mode (e.g. "Deep Reflection", "Socratic Coach"), select mood (e.g. "Great"), add tags (`#Growth`, `#Career`), type an initial entry and submit.
- **Step 2.2**: Verify navigation to `/journal/:id`. Check that the user message renders with timestamp and mode badge.
- **Step 2.3**: Verify Gemini responds with introspective reflections, empathy, and probing questions using fallback ladder (`gemini-3.6-flash` -> `gemini-3.1-flash-lite` -> `gemini-flash-latest`).
- **Step 2.4**: Type a follow-up response in the composer and verify conversational context is preserved.

### Test Case 3: Mode Switching & Quick Action Prompts
- **Step 3.1**: Inside `/journal/:id`, click the "Summarize Reflection" quick pill.
- **Step 3.2**: Verify Gemini generates a concise summary of core themes and insights.
- **Step 3.3**: Click "Extract Action Plan" and verify Gemini produces actionable steps formatted into structured goal suggestions.

### Test Case 4: Consensual AI Memory Management
- **Step 4.1**: In a reflection, express a key personal value (e.g., "I find that morning writing brings me high focus").
- **Step 4.2**: Observe Gemini proposing an inline candidate memory card (`<!--MEMORY_CANDIDATE-->`).
- **Step 4.3**: Click "Save Memory". Verify the memory is saved under `/api/memories`.
- **Step 4.4**: Navigate to `/memories`. Verify the memory appears in the list with source link. Test adding a manual memory and editing/deleting memories.

### Test Case 5: Goal Conversion & Milestone Checklists
- **Step 5.1**: Click "Save to My Goals" on an AI suggested goal card, or navigate to `/goals` and click "Create Goal".
- **Step 5.2**: Provide a goal title, category, description, and 3 milestone tasks. Click "Create Goal".
- **Step 5.3**: Click the checkbox on milestone task 1. Verify the progress bar recalculates to 33% and status updates to "In Progress". Complete all tasks and verify 100% "Completed" status.

### Test Case 6: Personal Document Vault & Context Ingestion
- **Step 6.1**: Navigate to `/documents`. Drag and drop or upload a `.txt` or `.md` notes file.
- **Step 6.2**: Verify file is parsed and stored in the vault with size, date, and extracted keywords. Click "Preview" to review content.
- **Step 6.3**: Open a reflection journal, click "Attach Docs", select the uploaded document, and ask Gemini a question referencing the document. Verify the AI incorporates the document content.

### Test Case 7: Reflection Insights & AI Synthesized Retrospectives
- **Step 7.1**: Navigate to `/insights`.
- **Step 7.2**: Verify real-time reflection streak counter, entry counts, word counts, and mood distribution bar breakdown.
- **Step 7.3**: Click "Synthesize Week". Verify Gemini processes the week's entries and outputs a synthesized weekly reflection report.

### Test Case 8: Data Portability & Complete Account Deletion
- **Step 8.1**: Navigate to `/settings`. Click "Export All Data (.json)". Verify an open JSON file containing all reflections, messages, memories, goals, and insights is downloaded.
- **Step 8.2**: Under Danger Zone, click "Permanently Delete Account" and confirm dialog. Verify all subcollections and Firebase Auth user are deleted and user is returned to the public landing page.

---

## 3. Firestore Security Rules

Deploy these owner-isolated security rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // User-isolated root: All subcollections restricted to authenticated owner
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## 4. Google Cloud Run Deployment Guide

### Prerequisites
1. Install [Google Cloud SDK (`gcloud`)](https://cloud.google.com/sdk).
2. Set your active Google Cloud Project:
   ```bash
   gcloud config set project primordial-mile-497717-r3
   ```
3. Enable Cloud Run and Secret Manager APIs:
   ```bash
   gcloud services enable run.googleapis.com secretmanager.googleapis.com
   ```

### Secret Manager Configuration
```bash
# 1. Create the Gemini API key secret
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# 2. Grant Cloud Run Service Account access to read the secret
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:YOUR_PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### Build & Deploy to Cloud Run
```bash
# Build and deploy service
gcloud run deploy reflection-ai \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest \
  --update-labels dev-tutorial=cloud-run-ai-challenge
```

---

## 5. Local Development Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your Firebase and Gemini credentials

# 3. Start local development server
npm run dev

# Server will be accessible at http://localhost:3000
```
