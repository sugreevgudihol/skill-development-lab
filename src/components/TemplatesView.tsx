import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import {
  TEMPLATE_METADATA,
  type ProposalInput,
  type ProposalSections,
  type ProposalTemplateId,
  type UserProfile,
} from '../types/proposal';
import { ProposalPreview } from './ProposalPreview';

interface TemplatesViewProps {
  user: UserProfile;
  onUseTemplate: (templateId: ProposalTemplateId) => void;
  onSetDefaultTemplate: (templateId: ProposalTemplateId) => Promise<void>;
}

export function TemplatesView({
  user,
  onUseTemplate,
  onSetDefaultTemplate,
}: TemplatesViewProps) {
  const [selected, setSelected] = useState<ProposalTemplateId>(
    user.defaultTemplate || 'modern-professional',
  );
  const [savingDefault, setSavingDefault] = useState(false);

  const sampleInput: ProposalInput = {
    freelancerName: user.name,
    clientName: 'Jordan Ellis',
    companyName: 'Meridian Health',
    projectTitle: 'Patient Onboarding & Telehealth Web Application',
    projectDescription:
      'Design and engineer a responsive patient intake and scheduling web portal with encrypted document uploads and appointment reminders.',
    requiredSkills: user.skills || 'React, TypeScript, Tailwind CSS, Node.js',
    freelancerExperience:
      user.experience || '6 years building compliant web platforms and client portals',
    budget: 5400,
    currency: user.defaultCurrency || 'USD',
    deadline: '5 weeks',
    additionalRequirements: 'WCAG AA accessibility and mobile-first intake forms.',
    tone: user.defaultTone || 'Professional',
  };

  const sampleSections: ProposalSections = {
    greeting: 'Dear Jordan Ellis,',
    introduction: `Thank you for inviting me to submit a proposal for Meridian Health's Patient Onboarding & Telehealth Web Application.`,
    requirementsUnderstanding:
      'Meridian Health needs an intuitive intake flow that lowers drop-off rates on mobile while syncing appointments cleanly with your clinical calendar.',
    proposedSolution:
      'We will structure a stepped intake form with inline validation, accessible controls, and a responsive scheduling view.',
    skillsAndExperience:
      sampleInput.freelancerExperience,
    projectTimeline:
      'Week 1: UX flows · Weeks 2–3: Frontend & API integration · Week 4–5: Accessibility QA & launch.',
    budgetAndPricing: `Fixed project scope at ${sampleInput.budget.toLocaleString()} ${sampleInput.currency}.`,
    expectedDeliverables:
      '1. Production React codebase · 2. Reusable UI form system · 3. Launch documentation.',
    closingStatement:
      'Happy to walk through the milestone schedule on a brief call this week.',
    professionalSignature: `Best regards,\n${user.name}\n${user.contactInfo || user.email}`,
  };

  async function handleMakeDefault() {
    setSavingDefault(true);
    try {
      await onSetDefaultTemplate(selected);
    } finally {
      setSavingDefault(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Proposal Templates
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare all four client-ready layouts and pick a default style for your
            exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleMakeDefault}
            disabled={savingDefault || user.defaultTemplate === selected}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Check className="h-3.5 w-3.5" />
            {user.defaultTemplate === selected
              ? 'Default Template'
              : savingDefault
                ? 'Saving...'
                : 'Set as Default'}
          </button>

          <button
            type="button"
            onClick={() => onUseTemplate(selected)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 cursor-pointer whitespace-nowrap"
          >
            Use in New Proposal
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Template Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {TEMPLATE_METADATA.map((tpl) => {
          const active = selected === tpl.id;
          const isDefault = user.defaultTemplate === tpl.id;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => setSelected(tpl.id)}
              className={`text-left rounded-2xl border p-5 transition-all cursor-pointer ${
                active
                  ? 'bg-white border-indigo-500 ring-2 ring-indigo-500/15'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="h-3 w-8 rounded-sm"
                  style={{ backgroundColor: tpl.accentHex }}
                />
                {isDefault && (
                  <span className="text-[11px] font-semibold text-indigo-600">
                    Default
                  </span>
                )}
              </div>
              <h2 className="mt-3 text-sm font-bold text-slate-900">{tpl.name}</h2>
              <p className="text-xs font-medium text-slate-500">{tpl.subtitle}</p>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                {tpl.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Full Live Preview */}
      <ProposalPreview
        input={sampleInput}
        sections={sampleSections}
        template={selected}
        user={user}
      />
    </div>
  );
}
