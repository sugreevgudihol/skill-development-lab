export const CURRENCIES = ['USD', 'INR', 'EUR'] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export const WRITING_TONES = [
  'Professional',
  'Friendly',
  'Formal',
  'Persuasive',
  'Creative',
] as const;
export type WritingTone = (typeof WRITING_TONES)[number];

export const PROPOSAL_TEMPLATES = [
  'modern-professional',
  'minimal',
  'corporate',
  'creative',
] as const;
export type ProposalTemplateId = (typeof PROPOSAL_TEMPLATES)[number];

export const PROPOSAL_STATUSES = ['draft', 'completed'] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export interface ProposalSections {
  greeting: string;
  introduction: string;
  requirementsUnderstanding: string;
  proposedSolution: string;
  skillsAndExperience: string;
  projectTimeline: string;
  budgetAndPricing: string;
  expectedDeliverables: string;
  closingStatement: string;
  professionalSignature: string;
}

export type ProposalSectionKey = keyof ProposalSections;

export const PROPOSAL_SECTION_META: ReadonlyArray<{
  key: ProposalSectionKey;
  label: string;
  description: string;
}> = [
  {
    key: 'greeting',
    label: 'Professional Greeting',
    description: 'Salutation addressed directly to the client.',
  },
  {
    key: 'introduction',
    label: 'Introduction',
    description: 'Concise opening establishing context and intent.',
  },
  {
    key: 'requirementsUnderstanding',
    label: 'Understanding of Requirements',
    description: 'Restatement of client goals, scope, and priorities.',
  },
  {
    key: 'proposedSolution',
    label: 'Proposed Solution',
    description: 'Technical and strategic approach to deliver the project.',
  },
  {
    key: 'skillsAndExperience',
    label: 'Skills & Experience',
    description: 'Relevant qualifications grounded in your background.',
  },
  {
    key: 'projectTimeline',
    label: 'Project Timeline',
    description: 'Milestones aligned with the target delivery deadline.',
  },
  {
    key: 'budgetAndPricing',
    label: 'Budget & Pricing',
    description: 'Transparent investment breakdown in the selected currency.',
  },
  {
    key: 'expectedDeliverables',
    label: 'Expected Deliverables',
    description: 'Concrete outputs and handoff items at completion.',
  },
  {
    key: 'closingStatement',
    label: 'Closing Statement',
    description: 'Clear next step and invitation to collaborate.',
  },
  {
    key: 'professionalSignature',
    label: 'Professional Signature',
    description: 'Formal sign-off with your name and contact details.',
  },
];

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  profession: string;
  skills: string;
  experience: string;
  portfolioUrl: string;
  contactInfo: string;
  defaultCurrency: CurrencyCode;
  defaultTone: WritingTone;
  defaultTemplate: ProposalTemplateId;
  createdAt: string;
  updatedAt: string;
}

export interface ProposalInput {
  freelancerName: string;
  clientName: string;
  companyName: string;
  projectTitle: string;
  projectDescription: string;
  requiredSkills: string;
  freelancerExperience: string;
  budget: number;
  currency: CurrencyCode;
  deadline: string;
  additionalRequirements: string;
  tone: WritingTone;
}

export interface ProposalRecord extends ProposalInput {
  proposalId: string;
  userId: string;
  proposalContent: ProposalSections;
  selectedTemplate: ProposalTemplateId;
  status: ProposalStatus;
  createdAt: string;
  updatedAt: string;
}

export const TEMPLATE_METADATA: ReadonlyArray<{
  id: ProposalTemplateId;
  name: string;
  subtitle: string;
  description: string;
  accentHex: string;
}> = [
  {
    id: 'modern-professional',
    name: 'Modern Professional',
    subtitle: 'Editorial Slate & Indigo',
    description:
      'Clean contemporary hierarchy with an indigo header band, structured summary grid, and crisp section spacing.',
    accentHex: '#4F46E5',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    subtitle: 'Swiss Monochrome',
    description:
      'Typography-first layout with generous whitespace, hairline rules, and distraction-free client readability.',
    accentHex: '#0F172A',
  },
  {
    id: 'corporate',
    name: 'Corporate',
    subtitle: 'Executive Navy',
    description:
      'Formal boardroom layout with structured metadata table, numbered sections, and executive cover styling.',
    accentHex: '#1E3A8A',
  },
  {
    id: 'creative',
    name: 'Creative',
    subtitle: 'Studio Cobalt & Violet',
    description:
      'Expressive modern layout featuring asymmetric typography, refined accent framing, and dynamic section rhythm.',
    accentHex: '#2563EB',
  },
];

export function formatCurrencyAmount(amount: number, currency: CurrencyCode): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(safeAmount);
  } catch {
    return `${currency} ${safeAmount.toLocaleString()}`;
  }
}
