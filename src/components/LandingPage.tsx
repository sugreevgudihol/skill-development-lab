import { useState } from 'react';
import {
  ArrowRight,
  Check,
  FileDown,
  FileText,
  Layers,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  TEMPLATE_METADATA,
  type ProposalInput,
  type ProposalSections,
  type ProposalTemplateId,
} from '../types/proposal';
import { ProposalPreview } from './ProposalPreview';

interface LandingPageProps {
  onGetStarted: () => void;
  onLoginClick: () => void;
  onDemoLogin: () => Promise<void>;
  demoLoading: boolean;
}

const SAMPLE_INPUT: ProposalInput = {
  freelancerName: 'Elena Vance',
  clientName: 'Maya Lin',
  companyName: 'Northstar Logistics',
  projectTitle: 'Client Shipment & Billing Portal Redesign',
  projectDescription:
    'Redesign and build a self-service B2B client portal where enterprise shippers track active freight milestones, filter invoices, and export customs PDFs.',
  requiredSkills: 'React, TypeScript, Tailwind CSS, REST APIs, Data Grids',
  freelancerExperience: '7 years delivering SaaS dashboards and B2B platforms',
  budget: 4800,
  currency: 'USD',
  deadline: '4 weeks',
  additionalRequirements: 'Responsive tablet and desktop layouts with exportable PDF summaries.',
  tone: 'Professional',
};

const SAMPLE_SECTIONS: ProposalSections = {
  greeting: 'Dear Maya Lin,',
  introduction:
    'Thank you for sharing the scope for the Northstar Logistics Client Portal Redesign. I specialize in turning complex operational workflows into fast, clear web applications.',
  requirementsUnderstanding:
    'Northstar Logistics requires a unified self-service portal where shippers track active freight milestones, review monthly billing statements, and download customs PDFs without manual support tickets.',
  proposedSolution:
    'We will deliver a modular React and TypeScript portal featuring sub-second table filtering, milestone timelines, and one-click invoice exports.',
  skillsAndExperience:
    'Across 7 years building SaaS dashboards and B2B platforms, I have delivered multi-tenant customer portals and high-density operational grids on schedule.',
  projectTimeline:
    'Week 1: Wireframes & architecture · Week 2–3: Core portal & API integration · Week 4: QA & production handoff.',
  budgetAndPricing:
    'Fixed investment of $4,800 USD across three milestones (40% kickoff, 30% staging review, 30% final delivery).',
  expectedDeliverables:
    '1. Responsive React + TypeScript portal repository · 2. Reusable UI component system · 3. Deployment guide.',
  closingStatement:
    'I would welcome a 20-minute kickoff call this week to confirm API endpoints and lock in your launch timeline.',
  professionalSignature:
    'Warm regards,\nElena Vance · Senior Full-Stack Engineer & UI Designer',
};

export function LandingPage({
  onGetStarted,
  onLoginClick,
  onDemoLogin,
  demoLoading,
}: LandingPageProps) {
  const [previewTemplate, setPreviewTemplate] =
    useState<ProposalTemplateId>('modern-professional');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [portraitImgFailed, setPortraitImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Freelance Proposal Drafts
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#features"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#templates"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Templates
            </a>
            <button
              type="button"
              onClick={onLoginClick}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onGetStarted}
              className="px-4 py-2 text-sm font-semibold text-white rounded-lg bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split Section */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-indigo-600 tracking-tight">
                AI-Assisted Proposal Workspace for Independent Professionals
              </p>

              <h1 className="mt-3 text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-slate-900 leading-[1.08] text-balance">
                Create Professional Freelance Proposals in Minutes.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Turn client project briefs, budgets, and deadlines into structured
                10-section proposals. Edit individual sections with AI, switch
                between four client-ready layouts, and export crisp PDFs.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 transition-all shadow-sm cursor-pointer whitespace-nowrap"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onDemoLogin}
                  disabled={demoLoading}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {demoLoading ? 'Opening Workspace...' : 'Explore Live Demo'}
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
                <span>10 structured sections</span>
                <span aria-hidden="true">·</span>
                <span>5 writing tones</span>
                <span aria-hidden="true">·</span>
                <span>INR, USD & EUR formatting</span>
                <span aria-hidden="true">·</span>
                <span>Instant PDF download</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_proposal_workspace_1797608443877.jpg"
                    alt="Independent consultant desk with open laptop and printed project proposal folio"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full min-h-[320px] lg:min-h-[440px] object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[320px] bg-gradient-to-br from-slate-100 to-indigo-50 flex flex-col items-center justify-center p-10 text-center">
                    <FileText className="h-12 w-12 text-indigo-600 mb-3" />
                    <p className="text-base font-semibold text-slate-900">
                      Freelance Proposal Drafts Workspace
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Feature Highlights (Asymmetric Bento Grid) */}
        <section id="features" className="border-t border-slate-200 bg-white py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                Built around how freelancers actually pitch and win work
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Every draft stays grounded in the exact scope, skills, experience,
                and pricing you enter—never fabricated claims.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-7">
                <div className="flex items-center gap-3 text-indigo-600">
                  <SlidersHorizontal className="h-5 w-5" />
                  <span className="text-sm font-semibold">Fact-Grounded AI Drafting</span>
                </div>
                <h3 className="mt-3 text-xl font-bold text-slate-900">
                  Complete 10-section proposals tailored to client scope & tone
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-2xl">
                  Generate a structured greeting, requirement analysis, technical
                  solution, milestone timeline, currency-accurate pricing, and
                  deliverables in Professional, Friendly, Formal, Persuasive, or
                  Creative voice.
                </p>
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs text-slate-700">
                  {[
                    'Professional Greeting',
                    'Requirements Analysis',
                    'Proposed Solution',
                    'Milestone Timeline',
                    'Budget & Pricing',
                    'Expected Deliverables',
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 font-medium"
                    >
                      <Check className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                      <span className="truncate">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 text-blue-600">
                    <RefreshCw className="h-5 w-5" />
                    <span className="text-sm font-semibold">Section Regeneration</span>
                  </div>
                  <h3 className="mt-3 text-xl font-bold text-slate-900">
                    Refine one section without rewriting everything
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Edit any section inline with live preview, copy to clipboard
                    with one click, or ask Gemini to rewrite just the timeline or
                    pricing block.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-200 text-xs text-slate-500">
                  Live editor · Instant clipboard copy · Draft & Completed tracking
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-7">
                <div className="flex items-center gap-3 text-indigo-600">
                  <Layers className="h-5 w-5" />
                  <span className="text-sm font-semibold">4 Client-Ready Templates</span>
                </div>
                <h3 className="mt-3 text-xl font-bold text-slate-900">
                  Switch layouts before you export
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Preview Modern Professional, Minimal, Corporate, and Creative
                  styles in real time and save your preferred default per client.
                </p>
              </div>

              <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="max-w-lg">
                  <div className="flex items-center gap-3 text-blue-600">
                    <FileDown className="h-5 w-5" />
                    <span className="text-sm font-semibold">Print-Grade PDF Export</span>
                  </div>
                  <h3 className="mt-3 text-xl font-bold text-slate-900">
                    Formatted PDF documents with pagination & contact headers
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Download clean PDF files containing freelancer profile details,
                    client summaries, consistent headings, and automatic page
                    numbering ready to email or upload.
                  </p>
                </div>
                <div className="shrink-0 flex items-center gap-3 bg-white border border-slate-200 rounded-xl p-4">
                  <div className="h-12 w-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                    {!portraitImgFailed ? (
                      <img
                        src="/src/assets/images/freelancer_portrait_1797608442772.jpg"
                        alt="Elena Vance, Senior Full-Stack Engineer"
                        referrerPolicy="no-referrer"
                        onError={() => setPortraitImgFailed(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full bg-indigo-50" />
                    )}
                  </div>
                  <div className="text-xs">
                    <p className="font-semibold text-slate-900">Elena Vance</p>
                    <p className="text-slate-500">Product Engineer · Cut drafting from 2h to 6m</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-16 lg:py-24 max-w-7xl mx-auto px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              How It Works
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Three direct steps from client inquiry to signed-off PDF proposal.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-slate-200 pt-10">
            <div>
              <p className="text-sm font-mono font-semibold text-indigo-600">01</p>
              <h3 className="mt-2 text-lg font-bold text-slate-900">
                Enter client scope & terms
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Fill in client details, project summary, required skills, your
                experience, currency (INR, USD, EUR), budget, and delivery deadline.
              </p>
            </div>

            <div>
              <p className="text-sm font-mono font-semibold text-indigo-600">02</p>
              <h3 className="mt-2 text-lg font-bold text-slate-900">
                Generate & edit every section
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Choose your writing tone, generate all 10 sections via Gemini AI,
                and refine individual sections inline or via targeted regeneration.
              </p>
            </div>

            <div>
              <p className="text-sm font-mono font-semibold text-indigo-600">03</p>
              <h3 className="mt-2 text-lg font-bold text-slate-900">
                Pick a template & export PDF
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Switch between Modern Professional, Minimal, Corporate, and Creative
                templates, mark the proposal completed, and download your PDF.
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Template & Sample Preview */}
        <section id="templates" className="border-t border-slate-200 bg-white py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Preview the four proposal templates
                </h2>
                <p className="mt-2 text-base text-slate-600">
                  Switch layouts below to inspect how your exported proposal adapts.
                </p>
              </div>

              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
                {TEMPLATE_METADATA.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setPreviewTemplate(tpl.id)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      previewTemplate === tpl.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tpl.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8">
              <ProposalPreview
                input={SAMPLE_INPUT}
                sections={SAMPLE_SECTIONS}
                template={previewTemplate}
              />
            </div>

            <div className="mt-12 rounded-2xl bg-slate-900 text-white px-8 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
                  Ready to draft your next client proposal?
                </h3>
                <p className="mt-1.5 text-sm text-slate-300">
                  Create a free workspace in seconds with a sample proposal preloaded.
                </p>
              </div>
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-indigo-500 to-blue-500 hover:from-indigo-600 hover:to-blue-600 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                Create Your Workspace
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-[#F8FAFC] py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p className="font-semibold text-slate-700">Freelance Proposal Drafts</p>
          <p>AI-powered proposal drafting, editing, and PDF delivery for freelancers.</p>
        </div>
      </footer>
    </div>
  );
}
