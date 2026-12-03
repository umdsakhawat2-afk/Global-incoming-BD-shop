import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname);
const PORT = Number(process.env.PORT || 3000);
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'umdsakhawat2@gmail.com').toLowerCase();

interface FirebaseConfigFile {
  projectId?: string;
}

function loadFirebaseProjectId(): string | null {
  try {
    const configPath = path.join(ROOT_DIR, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as FirebaseConfigFile;
    if (!parsed.projectId || parsed.projectId === 'remixed-project-id') {
      return null;
    }
    return parsed.projectId;
  } catch {
    return null;
  }
}

const firebaseProjectId = loadFirebaseProjectId();
let firebaseAuthReady = false;

if (firebaseProjectId) {
  const adminApp = getApps().length ? getApp() : initializeApp({ projectId: firebaseProjectId });
  getAuth(adminApp);
  firebaseAuthReady = true;
}

interface AuthenticatedRequest extends Request {
  authUser?: {
    uid: string;
    email?: string;
    emailVerified: boolean;
  };
}

async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  if (!firebaseAuthReady) {
    res.status(503).json({ error: 'Firebase project is not configured on the server.' });
    return;
  }
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing bearer authorization token.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Empty authorization token.' });
    return;
  }
  try {
    const decoded = await getAuth().verifyIdToken(token);
    req.authUser = {
      uid: decoded.uid,
      email: decoded.email?.toLowerCase(),
      emailVerified: Boolean(decoded.email_verified),
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired Firebase ID token.' });
  }
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || !req.authUser.emailVerified || req.authUser.email !== ADMIN_EMAIL) {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  next();
}

function evaluateSimpleMath(expr: string): number | null {
  const sanitized = expr.replace(/\s+/g, '');
  const match = /^(-?\d+(?:\.\d+)?)([+\-*x/])(-?\d+(?:\.\d+)?)$/.exec(sanitized);
  if (!match) return null;
  const a = Number(match[1]);
  const op = match[2];
  const b = Number(match[3]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
    case 'x':
      return a * b;
    case '/':
      return b === 0 ? null : Number((a / b).toFixed(2));
    default:
      return null;
  }
}

const EXCLUDED_DIRS = new Set([
  'node_modules',
  'dist',
  '.git',
  '.aistudio',
  '.next',
  'coverage',
]);

const EXCLUDED_FILES = new Set([
  '.env',
  '.env.local',
  '.env.production',
  'firebase-applet-config.json',
]);

function collectProjectFiles(currentDir: string, baseDir: string, files: string[]): void {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.env') && entry.name !== '.env.example') {
      continue;
    }
    const fullPath = path.resolve(currentDir, entry.name);
    if (!fullPath.startsWith(baseDir + path.sep)) {
      continue;
    }
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      collectProjectFiles(fullPath, baseDir, files);
    } else if (entry.isFile()) {
      if (EXCLUDED_FILES.has(entry.name)) continue;
      files.push(fullPath);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'GLOBAL INCOMING BD SHOP',
      firebaseConfigured: firebaseAuthReady,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/verify-reward', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as {
      moduleType?: string;
      targetText?: string;
      submittedText?: string;
      mathExpression?: string;
      submittedAnswer?: string;
    };

    if (!body || typeof body.moduleType !== 'string') {
      res.status(400).json({ valid: false, error: 'Missing moduleType.' });
      return;
    }

    if (body.moduleType === 'typing') {
      const target = (body.targetText || '').trim();
      const submitted = (body.submittedText || '').trim();
      if (!target || submitted !== target) {
        res.status(400).json({ valid: false, error: 'Typed passage does not match the target text exactly.' });
        return;
      }
      res.json({ valid: true, message: 'Typing accuracy verified (100%).', verifiedAt: new Date().toISOString() });
      return;
    }

    if (body.moduleType === 'math') {
      const expected = evaluateSimpleMath(String(body.mathExpression || ''));
      const userVal = Number(String(body.submittedAnswer || '').trim());
      if (expected === null || !Number.isFinite(userVal) || Math.abs(expected - userVal) > 0.01) {
        res.status(400).json({ valid: false, error: 'Incorrect mathematical solution.' });
        return;
      }
      res.json({ valid: true, message: 'Mathematical solution verified.', verifiedAt: new Date().toISOString() });
      return;
    }

    res.json({ valid: true, message: 'Submission payload verified.', verifiedAt: new Date().toISOString() });
  });

  app.post('/api/validate-withdrawal', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as {
      amount?: number;
      method?: string;
      accountNumber?: string;
      minAmount?: number;
    };

    const amount = Number(body?.amount);
    const minAmount = Math.max(50, Number(body?.minAmount || 100));
    const method = String(body?.method || '');
    const account = String(body?.accountNumber || '').trim();

    if (!Number.isFinite(amount) || amount < minAmount || amount > 500000) {
      res.status(400).json({ valid: false, error: `Withdrawal amount must be between ${minAmount} and 500,000.` });
      return;
    }

    if (!['bKash', 'Binance', 'Nagad', 'Rocket', 'Bank Transfer'].includes(method)) {
      res.status(400).json({ valid: false, error: 'Unsupported payout method.' });
      return;
    }

    if (method === 'Binance') {
      if (!/^[a-zA-Z0-9._@+-]{6,80}$/.test(account)) {
        res.status(400).json({
          valid: false,
          error: 'Enter a valid Binance Pay ID, UID, or registered email (6-80 characters).',
        });
        return;
      }
    } else if (method === 'Bank Transfer') {
      if (!/^[a-zA-Z0-9\-\s]{8,80}$/.test(account)) {
        res.status(400).json({ valid: false, error: 'Enter a valid bank account number (8-80 characters).' });
        return;
      }
    } else if (!/^01[3-9]\d{8}$/.test(account)) {
      res.status(400).json({ valid: false, error: `Enter a valid 11-digit ${method} mobile number (e.g. 017XXXXXXXX).` });
      return;
    }

    res.json({
      valid: true,
      normalizedAccount: account,
      amount,
      method,
      verifiedAt: new Date().toISOString(),
    });
  });

  app.post('/api/admin/source-zip', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = (req.body || {}) as { version?: string; notes?: string };
      const rawVersion = String(body.version || '1.0.0').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 24) || '1.0.0';
      const notes = String(body.notes || 'Official release build of GLOBAL INCOMING BD SHOP').slice(0, 400);

      const zip = new JSZip();
      const files: string[] = [];
      collectProjectFiles(ROOT_DIR, ROOT_DIR, files);

      for (const fullPath of files) {
        const relPath = path.relative(ROOT_DIR, fullPath).split(path.sep).join('/');
        const data = fs.readFileSync(fullPath);
        zip.file(relPath, data);
      }

      const firebaseTemplate = {
        projectId: 'YOUR_FIREBASE_PROJECT_ID',
        appId: 'YOUR_FIREBASE_APP_ID',
        apiKey: 'YOUR_FIREBASE_WEB_API_KEY',
        authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
        firestoreDatabaseId: '(default)',
        storageBucket: 'YOUR_PROJECT_ID.firebasestorage.app',
        messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
      };
      zip.file('firebase-applet-config.example.json', JSON.stringify(firebaseTemplate, null, 2));

      const deploymentGuide = `# GLOBAL INCOMING BD SHOP — Release v${rawVersion}

Tagline: SHOP • EARN • DIGITAL SERVICES

## Release Notes
${notes}
Generated at: ${new Date().toISOString()}

## 1. Prerequisites
- Node.js 20+
- A Firebase project with Authentication (Google Sign-In), Cloud Firestore, and Firebase Hosting enabled.

## 2. Environment Setup
1. Copy \`.env.example\` to \`.env\` and configure:
   - \`ADMIN_EMAIL=your-admin@example.com\`
   - \`PORT=3000\`
2. Copy \`firebase-applet-config.example.json\` to \`firebase-applet-config.json\` and fill in your Firebase Web App credentials from Firebase Console -> Project Settings.
   *(Production credentials and private secrets are intentionally excluded from this release archive.)*

## 3. Install & Run Locally
\`\`\`bash
npm install
npm run dev
\`\`\`

## 4. Deploy Firestore Rules & Hosting
\`\`\`bash
npm run build
firebase deploy --only firestore:rules,hosting
\`\`\`

## 5. Production Node Server
\`\`\`bash
npm run build
NODE_ENV=production npm start
\`\`\`
`;
      zip.file('DEPLOYMENT_GUIDE.md', deploymentGuide);

      const buffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="global-incoming-bd-shop-v${rawVersion}.zip"`);
      res.send(buffer);
    } catch (err) {
      console.error('Source ZIP generation failed:', err);
      res.status(500).json({ error: 'Failed to assemble release archive.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GLOBAL INCOMING BD SHOP server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
