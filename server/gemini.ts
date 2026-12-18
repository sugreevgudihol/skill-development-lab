import { GoogleGenAI } from '@google/genai';
import {
  PROPOSAL_SECTION_META,
  type ProposalInput,
  type ProposalSectionKey,
  type ProposalSections,
  type WritingTone,
} from '../src/types/proposal.ts';

function getGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

export function isGeminiConfigured(): boolean {
  return getGeminiApiKey() !== null;
}

function createClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to generate AI proposals.',
    ) as Error & { statusCode?: number; code?: string };
    err.statusCode = 503;
    err.code = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getToneDirective(tone: WritingTone): string {
  switch (tone) {
    case 'Friendly':
      return 'Use a warm, approachable, collaborative tone that builds immediate rapport while remaining clear and business-ready.';
    case 'Formal':
      return 'Use an executive, formal, and structured business tone suited for enterprise procurement and leadership review.';
    case 'Persuasive':
      return 'Use a confident, outcome-oriented, value-focused tone that emphasizes ROI, clarity, and momentum without exaggeration.';
    case 'Creative':
      return 'Use an articulate, fresh, and studio-inspired tone with vivid clarity while staying grounded in the exact facts provided.';
    case 'Professional':
    default:
      return 'Use a crisp, trustworthy, modern consulting tone that balances clarity, precision, and warmth.';
  }
}

export async function generateFullProposal(
  input: ProposalInput,
  contactInfo: string,
): Promise<ProposalSections> {
  const ai = createClient();

  const systemInstruction = [
    'You are an expert freelance proposal writer helping an independent professional draft a client-ready project proposal.',
    getToneDirective(input.tone),
    'STRICT GROUNDING RULE: Base every statement strictly on the facts provided by the user. NEVER invent qualifications, years of experience, past employers, client names, metrics, certifications, tools, or deliverables that contradict or extrapolate beyond the user input.',
    'If a detail is not provided, frame the section cleanly around the stated scope, timeline, and budget without fabricating unverified claims.',
    'Write concise, well-structured, high-impact paragraphs suitable for a commercial client proposal.',
  ].join('\n');

  const prompt = [
    'Generate a complete 10-section freelance project proposal based strictly on the following details:',
    `- Freelancer Name: ${input.freelancerName}`,
    `- Contact Information: ${contactInfo || input.freelancerName}`,
    `- Client Name: ${input.clientName}`,
    `- Client Company: ${input.companyName || 'Independent Client'}`,
    `- Project Title: ${input.projectTitle}`,
    `- Project Description: ${input.projectDescription}`,
    `- Required Skills: ${input.requiredSkills}`,
    `- Freelancer Experience: ${input.freelancerExperience}`,
    `- Budget: ${input.budget} ${input.currency}`,
    `- Delivery Deadline: ${input.deadline}`,
    `- Additional Requirements: ${input.additionalRequirements || 'None specified'}`,
    `- Selected Writing Tone: ${input.tone}`,
    '',
    'Return a JSON object with these exact 10 string fields:',
    '1. greeting: Professional greeting addressed to the client.',
    '2. introduction: Brief introduction from the freelancer.',
    '3. requirementsUnderstanding: Clear summary demonstrating understanding of the client requirements.',
    '4. proposedSolution: Detailed proposed solution and execution approach.',
    '5. skillsAndExperience: Relevant skills and experience strictly matching the provided facts.',
    '6. projectTimeline: Structured timeline aligned to the provided deadline.',
    '7. budgetAndPricing: Clear pricing breakdown matching the exact budget and currency.',
    '8. expectedDeliverables: Numbered or bulleted list of expected deliverables.',
    '9. closingStatement: Professional closing statement and call to action.',
    '10. professionalSignature: Clean sign-off with the freelancer name and contact information.',
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: prompt,
    system_instruction: systemInstruction,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          greeting: { type: 'string' },
          introduction: { type: 'string' },
          requirementsUnderstanding: { type: 'string' },
          proposedSolution: { type: 'string' },
          skillsAndExperience: { type: 'string' },
          projectTimeline: { type: 'string' },
          budgetAndPricing: { type: 'string' },
          expectedDeliverables: { type: 'string' },
          closingStatement: { type: 'string' },
          professionalSignature: { type: 'string' },
        },
        required: [
          'greeting',
          'introduction',
          'requirementsUnderstanding',
          'proposedSolution',
          'skillsAndExperience',
          'projectTimeline',
          'budgetAndPricing',
          'expectedDeliverables',
          'closingStatement',
          'professionalSignature',
        ],
      },
    },
  });

  const raw = interaction.output_text?.trim();
  if (!raw) {
    throw new Error('The AI service returned an empty response. Please try again.');
  }
  const parsed = JSON.parse(raw) as Partial<ProposalSections>;
  return {
    greeting: parsed.greeting?.trim() || `Dear ${input.clientName},`,
    introduction: parsed.introduction?.trim() || '',
    requirementsUnderstanding: parsed.requirementsUnderstanding?.trim() || '',
    proposedSolution: parsed.proposedSolution?.trim() || '',
    skillsAndExperience: parsed.skillsAndExperience?.trim() || '',
    projectTimeline: parsed.projectTimeline?.trim() || '',
    budgetAndPricing: parsed.budgetAndPricing?.trim() || '',
    expectedDeliverables: parsed.expectedDeliverables?.trim() || '',
    closingStatement: parsed.closingStatement?.trim() || '',
    professionalSignature:
      parsed.professionalSignature?.trim() || `Sincerely,\n${input.freelancerName}`,
  };
}

export async function regenerateProposalSection(params: {
  input: ProposalInput;
  sectionKey: ProposalSectionKey;
  currentText: string;
  instruction?: string;
  contactInfo: string;
}): Promise<string> {
  const ai = createClient();
  const meta = PROPOSAL_SECTION_META.find((m) => m.key === params.sectionKey);
  const sectionLabel = meta?.label ?? params.sectionKey;

  const systemInstruction = [
    'You are an expert freelance proposal writer revising one specific section of an existing proposal.',
    getToneDirective(params.input.tone),
    'STRICT GROUNDING RULE: Only use facts, skills, experience, budget, and timeline supplied in the project context. Do not invent credentials, metrics, or unverified claims.',
    'Return ONLY the updated text for this single section, without markdown headings or extra commentary.',
  ].join('\n');

  const prompt = [
    `Section to rewrite: ${sectionLabel} (${meta?.description ?? ''})`,
    '',
    'Project Context:',
    `- Freelancer: ${params.input.freelancerName}`,
    `- Contact: ${params.contactInfo || params.input.freelancerName}`,
    `- Client: ${params.input.clientName} (${params.input.companyName || 'Independent'})`,
    `- Project: ${params.input.projectTitle}`,
    `- Description: ${params.input.projectDescription}`,
    `- Skills: ${params.input.requiredSkills}`,
    `- Experience: ${params.input.freelancerExperience}`,
    `- Budget: ${params.input.budget} ${params.input.currency}`,
    `- Deadline: ${params.input.deadline}`,
    `- Additional Requirements: ${params.input.additionalRequirements || 'None'}`,
    `- Tone: ${params.input.tone}`,
    '',
    `Current section draft:\n${params.currentText || '(empty)'}`,
    '',
    params.instruction?.trim()
      ? `User refinement request: ${params.instruction.trim()}`
      : 'Please provide a fresh, improved version of this section in the selected tone.',
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: prompt,
    system_instruction: systemInstruction,
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('The AI service returned an empty section draft. Please try again.');
  }
  return text;
}
