import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Eye,
  FileDown,
  Loader2,
  PenLine,
  RefreshCw,
  Save,
  Sparkles,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { downloadProposalPdf } from '../lib/pdf';
import {
  CURRENCIES,
  PROPOSAL_SECTION_META,
  TEMPLATE_METADATA,
  WRITING_TONES,
  formatCurrencyAmount,
  type CurrencyCode,
  type ProposalInput,
  type ProposalRecord,
  type ProposalSectionKey,
  type ProposalSections,
  type ProposalStatus,
  type ProposalTemplateId,
  type UserProfile,
  type WritingTone,
} from '../types/proposal';
import { ProposalPreview } from './ProposalPreview';

interface CreateProposalWorkspaceProps {
  user: UserProfile;
  editingProposal: ProposalRecord | null;
  initialTemplate?: ProposalTemplateId;
  geminiConfigured: boolean;
  onSaved: (proposal: ProposalRecord, isNew: boolean) => void;
  onCancelEdit: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

function emptySections(freelancerName: string, clientName: string): ProposalSections {
  return {
    greeting: clientName ? `Dear ${clientName},` : 'Dear Client,',
    introduction: '',
    requirementsUnderstanding: '',
    proposedSolution: '',
    skillsAndExperience: '',
    projectTimeline: '',
    budgetAndPricing: '',
    expectedDeliverables: '',
    closingStatement: '',
    professionalSignature: freelancerName ? `Sincerely,\n${freelancerName}` : 'Sincerely,',
  };
}

function buildStarterDraft(input: ProposalInput, user: UserProfile): ProposalSections {
  const budgetText = formatCurrencyAmount(input.budget, input.currency);
  return {
    greeting: `Dear ${input.clientName || 'Client'},`,
    introduction: `Thank you for considering me for "${input.projectTitle}". As a ${user.profession || 'freelance specialist'}, I focus on delivering reliable, high-craft results aligned with your timeline and goals.`,
    requirementsUnderstanding: input.projectDescription,
    proposedSolution: `To achieve the objectives for ${input.companyName || 'your team'}, I will execute a structured workflow leveraging ${input.requiredSkills}, with transparent milestone check-ins through final delivery.`,
    skillsAndExperience: input.freelancerExperience,
    projectTimeline: `All deliverables are scheduled for completion by ${input.deadline || 'the agreed target date'}, with weekly progress summaries.`,
    budgetAndPricing: `Proposed investment: ${budgetText} ${input.currency}.`,
    expectedDeliverables: input.additionalRequirements
      ? `Core project scope deliverables plus: ${input.additionalRequirements}`
      : 'Complete project deliverables, source files, and handoff documentation.',
    closingStatement:
      'I look forward to reviewing these details with you and confirming the kickoff schedule.',
    professionalSignature: `Best regards,\n${input.freelancerName}\n${user.contactInfo || user.email}`,
  };
}

export function CreateProposalWorkspace({
  user,
  editingProposal,
  initialTemplate,
  geminiConfigured,
  onSaved,
  onCancelEdit,
  onNotify,
}: CreateProposalWorkspaceProps) {
  const [input, setInput] = useState<ProposalInput>(() =>
    editingProposal
      ? {
          freelancerName: editingProposal.freelancerName,
          clientName: editingProposal.clientName,
          companyName: editingProposal.companyName,
          projectTitle: editingProposal.projectTitle,
          projectDescription: editingProposal.projectDescription,
          requiredSkills: editingProposal.requiredSkills,
          freelancerExperience: editingProposal.freelancerExperience,
          budget: editingProposal.budget,
          currency: editingProposal.currency,
          deadline: editingProposal.deadline,
          additionalRequirements: editingProposal.additionalRequirements,
          tone: editingProposal.tone,
        }
      : {
          freelancerName: user.name,
          clientName: '',
          companyName: '',
          projectTitle: '',
          projectDescription: '',
          requiredSkills: user.skills || '',
          freelancerExperience: user.experience || '',
          budget: 2500,
          currency: user.defaultCurrency || 'USD',
          deadline: '3 weeks',
          additionalRequirements: '',
          tone: user.defaultTone || 'Professional',
        },
  );

  const [sections, setSections] = useState<ProposalSections>(() =>
    editingProposal
      ? editingProposal.proposalContent
      : emptySections(user.name, ''),
  );
  const [selectedTemplate, setSelectedTemplate] = useState<ProposalTemplateId>(
    editingProposal?.selectedTemplate ||
      initialTemplate ||
      user.defaultTemplate ||
      'modern-professional',
  );
  const [status, setStatus] = useState<ProposalStatus>(
    editingProposal?.status || 'draft',
  );

  const [hasGenerated, setHasGenerated] = useState<boolean>(Boolean(editingProposal));
  const [generating, setGenerating] = useState(false);
  const [regeneratingKey, setRegeneratingKey] = useState<ProposalSectionKey | null>(null);
  const [sectionHints, setSectionHints] = useState<Partial<Record<ProposalSectionKey, string>>>({});
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activePane, setActivePane] = useState<'edit' | 'preview'>(
    editingProposal ? 'edit' : 'edit',
  );
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (editingProposal) {
      setInput({
        freelancerName: editingProposal.freelancerName,
        clientName: editingProposal.clientName,
        companyName: editingProposal.companyName,
        projectTitle: editingProposal.projectTitle,
        projectDescription: editingProposal.projectDescription,
        requiredSkills: editingProposal.requiredSkills,
        freelancerExperience: editingProposal.freelancerExperience,
        budget: editingProposal.budget,
        currency: editingProposal.currency,
        deadline: editingProposal.deadline,
        additionalRequirements: editingProposal.additionalRequirements,
        tone: editingProposal.tone,
      });
      setSections(editingProposal.proposalContent);
      setSelectedTemplate(editingProposal.selectedTemplate);
      setStatus(editingProposal.status);
      setHasGenerated(true);
      setFormError(null);
    } else if (initialTemplate) {
      setSelectedTemplate(initialTemplate);
    }
  }, [editingProposal, initialTemplate]);

  function updateField<K extends keyof ProposalInput>(key: K, value: ProposalInput[K]) {
    setInput((prev) => ({ ...prev, [key]: value }));
  }

  function updateSection(key: ProposalSectionKey, value: string) {
    setSections((prev) => ({ ...prev, [key]: value }));
    if (!hasGenerated) setHasGenerated(true);
  }

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setGenerating(true);
    try {
      const res = await api.generateProposal(input);
      setSections(res.proposalContent);
      setHasGenerated(true);
      onNotify('success', 'AI proposal generated across all 10 sections.');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'GEMINI_NOT_CONFIGURED') {
        setFormError(
          'Gemini API key is not configured in Settings > Secrets. You can still edit a structured outline below.',
        );
        onNotify('info', 'Loaded a structured starter outline for manual editing.');
        setSections(buildStarterDraft(input, user));
        setHasGenerated(true);
      } else {
        const msg =
          err instanceof ApiError ? err.message : 'Failed to generate proposal.';
        setFormError(msg);
        onNotify('error', msg);
      }
    } finally {
      setGenerating(false);
    }
  }

  async function handleRegenerateSection(sectionKey: ProposalSectionKey) {
    setRegeneratingKey(sectionKey);
    try {
      const res = await api.regenerateSection({
        ...input,
        sectionKey,
        currentText: sections[sectionKey],
        instruction: sectionHints[sectionKey] || '',
      });
      setSections((prev) => ({ ...prev, [sectionKey]: res.text }));
      setHasGenerated(true);
      onNotify('success', 'Section updated with Gemini AI.');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Could not regenerate section.';
      onNotify('error', msg);
    } finally {
      setRegeneratingKey(null);
    }
  }

  async function handleSave(targetStatus: ProposalStatus) {
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        ...input,
        proposalContent: sections,
        selectedTemplate,
        status: targetStatus,
      };
      if (editingProposal) {
        const res = await api.updateProposal(editingProposal.proposalId, payload);
        setStatus(res.proposal.status);
        onSaved(res.proposal, false);
        onNotify(
          'success',
          targetStatus === 'completed'
            ? 'Proposal saved and marked completed.'
            : 'Proposal draft updated.',
        );
      } else {
        const res = await api.createProposal(payload);
        setStatus(res.proposal.status);
        onSaved(res.proposal, true);
        onNotify(
          'success',
          targetStatus === 'completed'
            ? 'Proposal saved as completed.'
            : 'Proposal saved to My Proposals.',
        );
      }
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Could not save proposal.';
      setFormError(msg);
      onNotify('error', msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleCopy() {
    const formatted = [
      `${input.projectTitle || 'Project Proposal'}`,
      `Prepared for: ${input.clientName}${input.companyName ? ` (${input.companyName})` : ''}`,
      `Prepared by: ${input.freelancerName}`,
      `Budget: ${formatCurrencyAmount(input.budget, input.currency)} ${input.currency} | Deadline: ${input.deadline}`,
      '',
      ...PROPOSAL_SECTION_META.map((m) => {
        const text = sections[m.key]?.trim();
        if (!text) return '';
        if (m.key === 'greeting' || m.key === 'professionalSignature') return text;
        return `${m.label}\n${text}`;
      }).filter(Boolean),
    ].join('\n\n');

    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      onNotify('success', 'Proposal text copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('error', 'Clipboard permission denied.');
    }
  }

  function handleDownloadPdf() {
    try {
      downloadProposalPdf({
        input,
        sections,
        template: selectedTemplate,
        user,
      });
      onNotify('success', 'PDF downloaded.');
    } catch {
      onNotify('error', 'Failed to export PDF.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {editingProposal ? 'Edit Proposal' : 'Create Proposal'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {editingProposal
              ? `Editing "${editingProposal.projectTitle}" · Status: ${status === 'completed' ? 'Completed' : 'Draft'}`
              : 'Enter client details, select a tone, and generate a structured 10-section proposal.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {editingProposal && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              Start Fresh
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy Text'}
          </button>

          <button
            type="button"
            onClick={() => handleSave('draft')}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Draft'}
          </button>

          <button
            type="button"
            onClick={() => handleSave('completed')}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-xl bg-slate-900 hover:bg-slate-800 cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <Check className="h-3.5 w-3.5" />
            Mark Completed
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 cursor-pointer whitespace-nowrap"
          >
            <FileDown className="h-3.5 w-3.5" />
            Download PDF
          </button>
        </div>
      </div>

      {!geminiConfigured && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-start gap-3 text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Gemini API key is not configured</p>
            <p className="text-xs text-amber-800 mt-0.5">
              Add <span className="font-mono">GEMINI_API_KEY</span> in Settings &gt; Secrets to enable live AI generation. Generating right now will build a structured starter outline you can edit and export.
            </p>
          </div>
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {formError}
        </div>
      )}

      {/* Brief Input Form */}
      <form
        onSubmit={handleGenerate}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">Project & Client Brief</h2>
            <p className="text-xs text-slate-500">
              AI strictly uses these facts without inventing credentials.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600 whitespace-nowrap">
              Writing Tone
            </label>
            <select
              value={input.tone}
              onChange={(e) => updateField('tone', e.target.value as WritingTone)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              {WRITING_TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Freelancer Name *
            </label>
            <input
              type="text"
              required
              value={input.freelancerName}
              onChange={(e) => updateField('freelancerName', e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Client Name *
            </label>
            <input
              type="text"
              required
              value={input.clientName}
              onChange={(e) => updateField('clientName', e.target.value)}
              placeholder="Maya Lin"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Client Company
            </label>
            <input
              type="text"
              value={input.companyName}
              onChange={(e) => updateField('companyName', e.target.value)}
              placeholder="Northstar Logistics"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Project Title *
            </label>
            <input
              type="text"
              required
              value={input.projectTitle}
              onChange={(e) => updateField('projectTitle', e.target.value)}
              placeholder="B2B SaaS Client Portal Redesign & API Integration"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Delivery Deadline *
            </label>
            <input
              type="text"
              required
              value={input.deadline}
              onChange={(e) => updateField('deadline', e.target.value)}
              placeholder="e.g. 4 weeks / Jan 30, 2027"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Project Budget *
            </label>
            <input
              type="number"
              required
              min={1}
              step="any"
              value={input.budget}
              onChange={(e) => updateField('budget', Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Currency *
            </label>
            <select
              value={input.currency}
              onChange={(e) => updateField('currency', e.target.value as CurrencyCode)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Required Skills *
            </label>
            <input
              type="text"
              required
              value={input.requiredSkills}
              onChange={(e) => updateField('requiredSkills', e.target.value)}
              placeholder="React, TypeScript, Tailwind CSS, Node.js"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Project Description *
            </label>
            <textarea
              required
              rows={3}
              value={input.projectDescription}
              onChange={(e) => updateField('projectDescription', e.target.value)}
              placeholder="Describe the client's goals, core features, target audience, and technical scope..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Freelancer Experience *
            </label>
            <input
              type="text"
              required
              value={input.freelancerExperience}
              onChange={(e) => updateField('freelancerExperience', e.target.value)}
              placeholder="6 years building SaaS dashboards and enterprise web portals"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Additional Requirements
            </label>
            <input
              type="text"
              value={input.additionalRequirements}
              onChange={(e) => updateField('additionalRequirements', e.target.value)}
              placeholder="Weekly demos, source handoff, Figma files"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <p className="text-xs text-slate-500">
            Generates 10 editable sections ready for template styling and PDF export.
          </p>

          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 transition-all shadow-sm cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating Proposal with AI...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Proposal
              </>
            )}
          </button>
        </div>
      </form>

      {/* AI Generation Loading Skeleton */}
      {generating && (
        <div className="bg-white rounded-2xl border border-indigo-200 p-8 text-center space-y-3">
          <Loader2 className="h-7 w-7 text-indigo-600 animate-spin mx-auto" />
          <h3 className="text-base font-bold text-slate-900">
            Drafting your 10-section proposal...
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Structuring client requirements, timeline milestones, pricing in{' '}
            {input.currency}, and deliverables in {input.tone} tone.
          </p>
        </div>
      )}

      {/* Editor + Live Preview Split Workspace */}
      {!generating && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setActivePane('edit')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  activePane === 'edit'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PenLine className="h-3.5 w-3.5" />
                Section Editor
              </button>
              <button
                type="button"
                onClick={() => setActivePane('preview')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer xl:hidden ${
                  activePane === 'preview'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Live Preview
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Template:</span>
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
                {TEMPLATE_METADATA.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTemplate(tpl.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      selectedTemplate === tpl.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tpl.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Section Editor Column */}
            <div
              className={`xl:col-span-6 space-y-4 ${
                activePane === 'preview' ? 'hidden xl:block' : 'block'
              }`}
            >
              {PROPOSAL_SECTION_META.map((meta, idx) => (
                <div
                  key={meta.key}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {String(idx + 1).padStart(2, '0')}. {meta.label}
                      </h3>
                      <p className="text-xs text-slate-500">{meta.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRegenerateSection(meta.key)}
                      disabled={regeneratingKey === meta.key}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                    >
                      {regeneratingKey === meta.key ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      {regeneratingKey === meta.key ? 'Rewriting...' : 'Regenerate'}
                    </button>
                  </div>

                  <textarea
                    rows={meta.key === 'greeting' ? 2 : 4}
                    value={sections[meta.key]}
                    onChange={(e) => updateSection(meta.key, e.target.value)}
                    placeholder={`Write or generate ${meta.label.toLowerCase()}...`}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={sectionHints[meta.key] || ''}
                      onChange={(e) =>
                        setSectionHints((prev) => ({
                          ...prev,
                          [meta.key]: e.target.value,
                        }))
                      }
                      placeholder="Optional AI note (e.g. make shorter, add weekly check-ins)"
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-indigo-400"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Live Preview Column */}
            <div
              className={`xl:col-span-6 xl:sticky xl:top-20 ${
                activePane === 'edit' ? 'hidden xl:block' : 'block'
              }`}
            >
              <ProposalPreview
                input={input}
                sections={sections}
                template={selectedTemplate}
                user={user}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
