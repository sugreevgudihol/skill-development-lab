import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  CURRENCIES,
  PROPOSAL_SECTION_META,
  PROPOSAL_STATUSES,
  PROPOSAL_TEMPLATES,
  WRITING_TONES,
  type CurrencyCode,
  type ProposalInput,
  type ProposalRecord,
  type ProposalSectionKey,
  type ProposalSections,
  type ProposalStatus,
  type ProposalTemplateId,
  type WritingTone,
} from './src/types/proposal.ts';
import {
  hashPassword,
  requireAuth,
  signAuthToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  createProposal,
  createUserWithSampleProposal,
  deleteProposalForUser,
  findUserByEmail,
  findUserById,
  getProposalByIdForUser,
  listProposalsByUser,
  sanitizeUser,
  updateProposalForUser,
  updateUserProfile,
  type StoredUser,
} from './server/db.ts';
import {
  generateFullProposal,
  isGeminiConfigured,
  regenerateProposalSection,
} from './server/gemini.ts';

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

function cleanString(value: unknown, maxLen = 4000): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function isSafeHttpUrl(raw: string): boolean {
  if (!raw) return true;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isCurrency(val: unknown): val is CurrencyCode {
  return typeof val === 'string' && (CURRENCIES as readonly string[]).includes(val);
}

function isWritingTone(val: unknown): val is WritingTone {
  return typeof val === 'string' && (WRITING_TONES as readonly string[]).includes(val);
}

function isTemplateId(val: unknown): val is ProposalTemplateId {
  return typeof val === 'string' && (PROPOSAL_TEMPLATES as readonly string[]).includes(val);
}

function isStatus(val: unknown): val is ProposalStatus {
  return typeof val === 'string' && (PROPOSAL_STATUSES as readonly string[]).includes(val);
}

function isSectionKey(val: unknown): val is ProposalSectionKey {
  return (
    typeof val === 'string' &&
    PROPOSAL_SECTION_META.some((item) => item.key === val)
  );
}

function validateProposalInput(body: Record<string, unknown>): {
  ok: true;
  data: ProposalInput;
} | {
  ok: false;
  error: string;
} {
  const freelancerName = cleanString(body.freelancerName, 120);
  const clientName = cleanString(body.clientName, 120);
  const companyName = cleanString(body.companyName, 160);
  const projectTitle = cleanString(body.projectTitle, 200);
  const projectDescription = cleanString(body.projectDescription, 4000);
  const requiredSkills = cleanString(body.requiredSkills, 800);
  const freelancerExperience = cleanString(body.freelancerExperience, 1200);
  const deadline = cleanString(body.deadline, 160);
  const additionalRequirements = cleanString(body.additionalRequirements, 2000);
  const budgetNum = Number(body.budget);
  const currency = body.currency;
  const tone = body.tone;

  if (!freelancerName) return { ok: false, error: 'Freelancer name is required.' };
  if (!clientName) return { ok: false, error: 'Client name is required.' };
  if (!projectTitle) return { ok: false, error: 'Project title is required.' };
  if (!projectDescription || projectDescription.length < 15) {
    return { ok: false, error: 'Please provide a project description (at least 15 characters).' };
  }
  if (!requiredSkills) return { ok: false, error: 'Required skills are required.' };
  if (!freelancerExperience) return { ok: false, error: 'Freelancer experience is required.' };
  if (!Number.isFinite(budgetNum) || budgetNum <= 0 || budgetNum > 1000000000) {
    return { ok: false, error: 'Please enter a valid positive budget amount.' };
  }
  if (!isCurrency(currency)) return { ok: false, error: 'Invalid currency selection.' };
  if (!deadline) return { ok: false, error: 'Project delivery deadline is required.' };
  if (!isWritingTone(tone)) return { ok: false, error: 'Invalid writing tone selection.' };

  return {
    ok: true,
    data: {
      freelancerName,
      clientName,
      companyName,
      projectTitle,
      projectDescription,
      requiredSkills,
      freelancerExperience,
      budget: budgetNum,
      currency,
      deadline,
      additionalRequirements,
      tone,
    },
  };
}

function sanitizeProposalSections(raw: unknown): ProposalSections {
  const obj = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  return {
    greeting: cleanString(obj.greeting, 1000),
    introduction: cleanString(obj.introduction, 4000),
    requirementsUnderstanding: cleanString(obj.requirementsUnderstanding, 4000),
    proposedSolution: cleanString(obj.proposedSolution, 5000),
    skillsAndExperience: cleanString(obj.skillsAndExperience, 4000),
    projectTimeline: cleanString(obj.projectTimeline, 4000),
    budgetAndPricing: cleanString(obj.budgetAndPricing, 3000),
    expectedDeliverables: cleanString(obj.expectedDeliverables, 4000),
    closingStatement: cleanString(obj.closingStatement, 3000),
    professionalSignature: cleanString(obj.professionalSignature, 1500),
  };
}

function handleGeminiError(err: unknown, res: Response): void {
  const anyErr = err as { statusCode?: number; status?: number; code?: string; message?: string };
  const status = anyErr.statusCode || anyErr.status || 500;
  const message = anyErr.message || 'AI proposal generation failed.';

  if (anyErr.code === 'GEMINI_NOT_CONFIGURED' || status === 503) {
    res.status(503).json({
      code: 'GEMINI_NOT_CONFIGURED',
      error: message,
    });
    return;
  }
  if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error: 'AI quota limit reached. Please wait a moment or check your billing tier in Settings > Secrets.',
    });
    return;
  }
  if (status === 401 || status === 403 || message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
    res.status(502).json({
      error: 'The configured Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }
  console.error('Gemini API error:', err);
  res.status(500).json({ error: message });
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    geminiConfigured: isGeminiConfigured(),
    storageMode: 'local-persistent-json',
  });
});

app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = cleanString(body.name, 120);
    const email = cleanString(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const profession = cleanString(body.profession, 160) || 'Freelance Consultant';
    const skills = cleanString(body.skills, 600);
    const experience = cleanString(body.experience, 1000);

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const passwordHash = await hashPassword(password);
    const now = new Date().toISOString();
    const newUser: StoredUser = {
      userId: `user_${crypto.randomUUID()}`,
      name,
      email,
      passwordHash,
      profession,
      skills,
      experience,
      portfolioUrl: '',
      contactInfo: email,
      defaultCurrency: 'USD',
      defaultTone: 'Professional',
      defaultTemplate: 'modern-professional',
      createdAt: now,
      updatedAt: now,
    };

    const created = await createUserWithSampleProposal(newUser);
    const token = signAuthToken(created.userId);
    res.status(201).json({ token, user: created });
  } catch (err) {
    if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    console.error('Register error:', err);
    res.status(500).json({ error: 'Could not create account. Please try again.' });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = cleanString(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await findUserByEmail(email);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken(user.userId);
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Sign-in failed. Please try again.' });
  }
});

app.post('/api/auth/demo', async (_req: Request, res: Response) => {
  try {
    const demoUser = await findUserByEmail('demo@proposaldrafts.app');
    if (!demoUser) {
      res.status(404).json({ error: 'Demo account is unavailable.' });
      return;
    }
    const token = signAuthToken(demoUser.userId);
    res.json({ token, user: sanitizeUser(demoUser) });
  } catch (err) {
    console.error('Demo login error:', err);
    res.status(500).json({ error: 'Could not sign into demo workspace.' });
  }
});

app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const user = await findUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ user: sanitizeUser(user) });
});

app.put('/api/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = cleanString(body.name, 120);
    const email = cleanString(body.email, 160).toLowerCase();
    const profession = cleanString(body.profession, 160);
    const skills = cleanString(body.skills, 800);
    const experience = cleanString(body.experience, 1200);
    const portfolioUrl = cleanString(body.portfolioUrl, 300);
    const contactInfo = cleanString(body.contactInfo, 300);
    const defaultCurrency = body.defaultCurrency;
    const defaultTone = body.defaultTone;
    const defaultTemplate = body.defaultTemplate;

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Name must be at least 2 characters.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!isSafeHttpUrl(portfolioUrl)) {
      res.status(400).json({ error: 'Portfolio URL must start with http:// or https://.' });
      return;
    }

    const updated = await updateUserProfile(req.userId!, {
      name,
      email,
      profession,
      skills,
      experience,
      portfolioUrl,
      contactInfo,
      ...(isCurrency(defaultCurrency) ? { defaultCurrency } : {}),
      ...(isWritingTone(defaultTone) ? { defaultTone } : {}),
      ...(isTemplateId(defaultTemplate) ? { defaultTemplate } : {}),
    });

    if (!updated) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    res.json({ user: updated });
  } catch (err) {
    if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
      res.status(409).json({ error: 'That email address is already registered to another account.' });
      return;
    }
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Could not update profile.' });
  }
});

app.put('/api/profile/password', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Both current and new passwords are required.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 6 and 128 characters.' });
      return;
    }

    const user = await findUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const passwordHash = await hashPassword(newPassword);
    await updateUserProfile(req.userId!, { passwordHash });
    res.json({ ok: true });
  } catch (err) {
    console.error('Password change error:', err);
    res.status(500).json({ error: 'Could not update password.' });
  }
});

app.get('/api/proposals', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const proposals = await listProposalsByUser(req.userId!);
    res.json({ proposals });
  } catch (err) {
    console.error('List proposals error:', err);
    res.status(500).json({ error: 'Failed to load proposals.' });
  }
});

app.get('/api/proposals/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = cleanString(req.params.id, 128);
    const proposal = await getProposalByIdForUser(id, req.userId!);
    if (!proposal) {
      res.status(404).json({ error: 'Proposal not found.' });
      return;
    }
    res.json({ proposal });
  } catch (err) {
    console.error('Get proposal error:', err);
    res.status(500).json({ error: 'Failed to fetch proposal.' });
  }
});

app.post('/api/proposals', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const validated = validateProposalInput(body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    const selectedTemplate = isTemplateId(body.selectedTemplate)
      ? body.selectedTemplate
      : 'modern-professional';
    const status = isStatus(body.status) ? body.status : 'draft';
    const proposalContent = sanitizeProposalSections(body.proposalContent);
    const now = new Date().toISOString();

    const record: ProposalRecord = {
      proposalId: `prop_${crypto.randomUUID()}`,
      userId: req.userId!,
      ...validated.data,
      proposalContent,
      selectedTemplate,
      status,
      createdAt: now,
      updatedAt: now,
    };

    const created = await createProposal(record);
    res.status(201).json({ proposal: created });
  } catch (err) {
    console.error('Create proposal error:', err);
    res.status(500).json({ error: 'Failed to save proposal.' });
  }
});

app.put('/api/proposals/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = cleanString(req.params.id, 128);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const validated = validateProposalInput(body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    const selectedTemplate = isTemplateId(body.selectedTemplate)
      ? body.selectedTemplate
      : 'modern-professional';
    const status = isStatus(body.status) ? body.status : 'draft';
    const proposalContent = sanitizeProposalSections(body.proposalContent);

    const updated = await updateProposalForUser(id, req.userId!, {
      ...validated.data,
      proposalContent,
      selectedTemplate,
      status,
    });

    if (!updated) {
      res.status(404).json({ error: 'Proposal not found or access denied.' });
      return;
    }
    res.json({ proposal: updated });
  } catch (err) {
    console.error('Update proposal error:', err);
    res.status(500).json({ error: 'Failed to update proposal.' });
  }
});

app.delete('/api/proposals/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = cleanString(req.params.id, 128);
    const deleted = await deleteProposalForUser(id, req.userId!);
    if (!deleted) {
      res.status(404).json({ error: 'Proposal not found or access denied.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete proposal error:', err);
    res.status(500).json({ error: 'Failed to delete proposal.' });
  }
});

app.post('/api/proposals/generate', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const validated = validateProposalInput(body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    const user = await findUserById(req.userId!);
    const contactInfo = user?.contactInfo || user?.email || '';
    const sections = await generateFullProposal(validated.data, contactInfo);
    res.json({ proposalContent: sections });
  } catch (err) {
    handleGeminiError(err, res);
  }
});

app.post('/api/proposals/regenerate-section', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const validated = validateProposalInput(body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    if (!isSectionKey(body.sectionKey)) {
      res.status(400).json({ error: 'Invalid proposal section key.' });
      return;
    }
    const currentText = cleanString(body.currentText, 6000);
    const instruction = cleanString(body.instruction, 500);
    const user = await findUserById(req.userId!);
    const contactInfo = user?.contactInfo || user?.email || '';

    const text = await regenerateProposalSection({
      input: validated.data,
      sectionKey: body.sectionKey,
      currentText,
      instruction,
      contactInfo,
    });
    res.json({ sectionKey: body.sectionKey, text });
  } catch (err) {
    handleGeminiError(err, res);
  }
});

async function startServer(): Promise<void> {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Freelance Proposal Drafts server running on http://0.0.0.0:${port}`);
  });
}

startServer();
