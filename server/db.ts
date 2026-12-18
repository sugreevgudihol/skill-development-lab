import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  CurrencyCode,
  ProposalRecord,
  ProposalSections,
  ProposalStatus,
  ProposalTemplateId,
  UserProfile,
  WritingTone,
} from '../src/types/proposal.ts';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  proposals: ProposalRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

let writeQueue: Promise<void> = Promise.resolve();

function hashPasswordSync(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function createSampleProposalForUser(
  user: Pick<UserProfile, 'userId' | 'name' | 'profession' | 'skills' | 'experience' | 'contactInfo'>,
  status: ProposalStatus = 'draft',
): ProposalRecord {
  const now = new Date().toISOString();
  const freelancerName = user.name || 'Alex Morgan';
  const skills =
    user.skills || 'React, TypeScript, Tailwind CSS, Node.js, Design Systems';
  const experience =
    user.experience ||
    '6 years building conversion-focused B2B SaaS web applications and marketing sites';

  const content: ProposalSections = {
    greeting: 'Dear Maya Lin,',
    introduction: `Thank you for sharing the details for the Northstar Logistics Client Portal Redesign. As a ${user.profession || 'Senior Full-Stack Product Designer & Engineer'}, I specialize in turning complex operational workflows into fast, intuitive web experiences that reduce onboarding friction and improve customer retention.`,
    requirementsUnderstanding:
      'Northstar Logistics needs a unified self-service client portal where enterprise shippers can track active freight milestones, download customs documentation, and review monthly billing statements without relying on manual email support. Key priorities include sub-second table filtering, responsive tablet/desktop layouts, and strict role-based data visibility.',
    proposedSolution:
      'I propose a modular React and TypeScript frontend architecture paired with a clean REST API integration layer. We will start with a component audit and clickable wireframe sprint, implement a high-contrast dashboard with real-time shipment status tables and document drawers, and conclude with automated end-to-end validation and performance optimization.',
    skillsAndExperience: `With ${experience}, I bring hands-on mastery in ${skills}. Across previous logistics and B2B SaaS engagements, I have delivered multi-tenant customer portals, accessible data grids, and streamlined document export pipelines on tight launch schedules.`,
    projectTimeline:
      'Week 1: Discovery, information architecture, and interactive Figma/UI specification.\nWeek 2–3: Core portal implementation, shipment tracking views, and API integration.\nWeek 4: Document downloads, accessibility QA, responsive polish, and production handoff.',
    budgetAndPricing:
      'The fixed project investment is $4,800 USD, structured in three milestone installments: 40% upon kickoff ($1,920), 30% at mid-point staging review ($1,440), and 30% upon final acceptance and deployment ($1,440).',
    expectedDeliverables:
      '1. Responsive React + TypeScript client portal source repository.\n2. Reusable UI component library and design tokens.\n3. Shipment search, filtering, and invoice download workflows.\n4. Deployment documentation and team walkthrough session.',
    closingStatement:
      'I would welcome a 20-minute kickoff call this week to confirm your API endpoints and finalize milestone dates. Please let me know if you would like any adjustments to the scope.',
    professionalSignature: `Warm regards,\n${freelancerName}\n${user.profession || 'Independent Full-Stack Developer'}\n${user.contactInfo || 'hello@proposaldrafts.app'}`,
  };

  return {
    proposalId: `prop_${crypto.randomUUID()}`,
    userId: user.userId,
    freelancerName,
    clientName: 'Maya Lin',
    companyName: 'Northstar Logistics',
    projectTitle: 'Client Shipment & Billing Portal Redesign',
    projectDescription:
      'Redesign and build a self-service B2B client portal where shippers track active freight milestones, filter invoices, and download customs PDFs.',
    requiredSkills: skills,
    freelancerExperience: experience,
    budget: 4800,
    currency: 'USD' as CurrencyCode,
    deadline: '4 weeks from kickoff',
    additionalRequirements:
      'Must support desktop and tablet layouts cleanly, include exportable PDF summaries, and prioritize fast table filtering.',
    tone: 'Professional' as WritingTone,
    proposalContent: content,
    selectedTemplate: 'modern-professional' as ProposalTemplateId,
    status,
    createdAt: now,
    updatedAt: now,
  };
}

function createInitialSeedData(): DatabaseSchema {
  const now = new Date().toISOString();
  const demoUserId = 'user_demo_freelancer';
  const demoUser: StoredUser = {
    userId: demoUserId,
    name: 'Elena Vance',
    email: 'demo@proposaldrafts.app',
    passwordHash: hashPasswordSync('DemoUser!2026'),
    profession: 'Senior Full-Stack Engineer & UI Designer',
    skills: 'React, TypeScript, Node.js, Tailwind CSS, API Architecture, PostgreSQL',
    experience: '7 years delivering SaaS dashboards, B2B web platforms, and design systems',
    portfolioUrl: 'https://elenavance.design',
    contactInfo: 'elena@proposaldrafts.app · +1 (415) 555-0194',
    defaultCurrency: 'USD',
    defaultTone: 'Professional',
    defaultTemplate: 'modern-professional',
    createdAt: now,
    updatedAt: now,
  };

  const sample1 = createSampleProposalForUser(demoUser, 'completed');
  const sample2: ProposalRecord = {
    ...createSampleProposalForUser(demoUser, 'draft'),
    proposalId: `prop_${crypto.randomUUID()}`,
    clientName: 'Rohan Mehta',
    companyName: 'FinStack Labs',
    projectTitle: 'SaaS Marketing Website & Interactive ROI Calculator',
    projectDescription:
      'Design and implement a high-converting marketing site for a B2B treasury platform, including an interactive savings calculator and CMS blog.',
    budget: 240000,
    currency: 'INR',
    deadline: '3 weeks',
    tone: 'Persuasive',
    selectedTemplate: 'corporate',
    proposalContent: {
      greeting: 'Dear Rohan Mehta,',
      introduction:
        'Thank you for reaching out regarding the new FinStack Labs marketing website and interactive ROI calculator. Having built conversion-focused web experiences for fintech teams, I am excited to help FinStack turn organic traffic into qualified enterprise demos.',
      requirementsUnderstanding:
        'FinStack Labs requires a crisp, authoritative marketing presence paired with an intuitive ROI calculator that lets CFOs and finance leads estimate treasury yield improvements in real time before booking a demo.',
      proposedSolution:
        'I will architect a fast, SEO-ready React application with modular landing sections, accessible interactive calculator sliders, and clean lead capture validation connected directly to your CRM webhook.',
      skillsAndExperience:
        'Over 7 years delivering SaaS dashboards and B2B web platforms using React, TypeScript, and Tailwind CSS, I have helped fintech startups improve demo conversion clarity and shorten time-to-launch.',
      projectTimeline:
        'Week 1: Wireframes, visual direction, and calculator formula specification.\nWeek 2: Responsive frontend build and interactive ROI calculator.\nWeek 3: Copy polish, Lighthouse performance tuning, and launch.',
      budgetAndPricing:
        'Total investment: ₹2,40,000 INR (50% advance on kickoff, 50% upon staging sign-off and production deployment).',
      expectedDeliverables:
        '1. Production marketing website across mobile, tablet, and desktop.\n2. Interactive ROI calculator component with validated inputs.\n3. Meta/SEO configuration and deployment handover.',
      closingStatement:
        'I am available for a brief alignment call this Thursday to review your brand guidelines and target launch date.',
      professionalSignature:
        'Best regards,\nElena Vance\nSenior Full-Stack Engineer & UI Designer\nelena@proposaldrafts.app · +1 (415) 555-0194',
    },
  };

  return {
    users: [demoUser],
    proposals: [sample1, sample2],
  };
}

async function ensureStoreFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(STORE_PATH);
  } catch {
    const seed = createInitialSeedData();
    await fs.writeFile(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
  }
}

async function readDb(): Promise<DatabaseSchema> {
  await ensureStoreFile();
  const raw = await fs.readFile(STORE_PATH, 'utf8');
  const parsed = JSON.parse(raw) as DatabaseSchema;
  return {
    users: Array.isArray(parsed.users) ? parsed.users : [],
    proposals: Array.isArray(parsed.proposals) ? parsed.proposals : [],
  };
}

async function writeDb(data: DatabaseSchema): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${STORE_PATH}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tempPath, STORE_PATH);
}

function withWriteLock<T>(fn: (db: DatabaseSchema) => Promise<{ db: DatabaseSchema; result: T }>): Promise<T> {
  const run = writeQueue.then(async () => {
    const current = await readDb();
    const { db: next, result } = await fn(current);
    await writeDb(next);
    return result;
  });
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function sanitizeUser(user: StoredUser): UserProfile {
  const { passwordHash: _ignored, ...profile } = user;
  return profile;
}

export async function findUserByEmail(email: string): Promise<StoredUser | undefined> {
  const db = await readDb();
  const normalized = email.trim().toLowerCase();
  return db.users.find((u) => u.email.toLowerCase() === normalized);
}

export async function findUserById(userId: string): Promise<StoredUser | undefined> {
  const db = await readDb();
  return db.users.find((u) => u.userId === userId);
}

export async function createUserWithSampleProposal(user: StoredUser): Promise<UserProfile> {
  return withWriteLock(async (db) => {
    if (db.users.some((u) => u.email.toLowerCase() === user.email.toLowerCase())) {
      throw new Error('EMAIL_EXISTS');
    }
    const sample = createSampleProposalForUser(user, 'draft');
    const nextDb: DatabaseSchema = {
      users: [...db.users, user],
      proposals: [sample, ...db.proposals],
    };
    return { db: nextDb, result: sanitizeUser(user) };
  });
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<
    Pick<
      StoredUser,
      | 'name'
      | 'email'
      | 'profession'
      | 'skills'
      | 'experience'
      | 'portfolioUrl'
      | 'contactInfo'
      | 'defaultCurrency'
      | 'defaultTone'
      | 'defaultTemplate'
      | 'passwordHash'
    >
  >,
): Promise<UserProfile | null> {
  return withWriteLock(async (db) => {
    const idx = db.users.findIndex((u) => u.userId === userId);
    if (idx === -1) {
      return { db, result: null };
    }
    if (updates.email) {
      const normalized = updates.email.trim().toLowerCase();
      const duplicate = db.users.find(
        (u) => u.userId !== userId && u.email.toLowerCase() === normalized,
      );
      if (duplicate) {
        throw new Error('EMAIL_EXISTS');
      }
    }
    const updated: StoredUser = {
      ...db.users[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    const nextUsers = [...db.users];
    nextUsers[idx] = updated;
    return {
      db: { ...db, users: nextUsers },
      result: sanitizeUser(updated),
    };
  });
}

export async function listProposalsByUser(userId: string): Promise<ProposalRecord[]> {
  const db = await readDb();
  return db.proposals
    .filter((p) => p.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getProposalByIdForUser(
  proposalId: string,
  userId: string,
): Promise<ProposalRecord | null> {
  const db = await readDb();
  const found = db.proposals.find((p) => p.proposalId === proposalId && p.userId === userId);
  return found ?? null;
}

export async function createProposal(proposal: ProposalRecord): Promise<ProposalRecord> {
  return withWriteLock(async (db) => {
    const nextDb: DatabaseSchema = {
      ...db,
      proposals: [proposal, ...db.proposals],
    };
    return { db: nextDb, result: proposal };
  });
}

export async function updateProposalForUser(
  proposalId: string,
  userId: string,
  updates: Partial<Omit<ProposalRecord, 'proposalId' | 'userId' | 'createdAt'>>,
): Promise<ProposalRecord | null> {
  return withWriteLock(async (db) => {
    const idx = db.proposals.findIndex(
      (p) => p.proposalId === proposalId && p.userId === userId,
    );
    if (idx === -1) {
      return { db, result: null };
    }
    const updated: ProposalRecord = {
      ...db.proposals[idx],
      ...updates,
      proposalId,
      userId,
      updatedAt: new Date().toISOString(),
    };
    const nextProposals = [...db.proposals];
    nextProposals[idx] = updated;
    return { db: { ...db, proposals: nextProposals }, result: updated };
  });
}

export async function deleteProposalForUser(
  proposalId: string,
  userId: string,
): Promise<boolean> {
  return withWriteLock(async (db) => {
    const exists = db.proposals.some(
      (p) => p.proposalId === proposalId && p.userId === userId,
    );
    if (!exists) {
      return { db, result: false };
    }
    const nextProposals = db.proposals.filter(
      (p) => !(p.proposalId === proposalId && p.userId === userId),
    );
    return { db: { ...db, proposals: nextProposals }, result: true };
  });
}
