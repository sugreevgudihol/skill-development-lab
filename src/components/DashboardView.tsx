import {
  ArrowRight,
  FileDown,
  FilePenLine,
  FileText,
  FolderOpen,
  Layers,
  Plus,
} from 'lucide-react';
import {
  formatCurrencyAmount,
  type ProposalRecord,
  type UserProfile,
} from '../types/proposal';
import { downloadProposalPdf } from '../lib/pdf';

interface DashboardViewProps {
  user: UserProfile;
  proposals: ProposalRecord[];
  loading: boolean;
  onCreateNew: () => void;
  onOpenProposal: (proposal: ProposalRecord) => void;
  onViewAllProposals: () => void;
  onOpenTemplates: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function DashboardView({
  user,
  proposals,
  loading,
  onCreateNew,
  onOpenProposal,
  onViewAllProposals,
  onOpenTemplates,
  onNotify,
}: DashboardViewProps) {
  const totalCount = proposals.length;
  const draftCount = proposals.filter((p) => p.status === 'draft').length;
  const completedCount = proposals.filter((p) => p.status === 'completed').length;
  const recentProposals = proposals.slice(0, 5);

  function handleQuickPdf(proposal: ProposalRecord) {
    try {
      downloadProposalPdf({
        input: proposal,
        sections: proposal.proposalContent,
        template: proposal.selectedTemplate,
        user,
      });
      onNotify('success', `Downloaded PDF for "${proposal.projectTitle}".`);
    } catch {
      onNotify('error', 'Failed to generate PDF document.');
    }
  }

  return (
    <div className="space-y-8">
      {/* Welcome & Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user.profession || 'Independent Freelancer'} · Manage your client
            proposals and export PDFs.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 transition-all shadow-sm cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Create New Proposal
        </button>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <p className="text-xs font-semibold text-slate-500">Total Proposals Created</p>
          <p className="mt-2 text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {loading ? '—' : totalCount}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Saved in your private workspace
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <p className="text-xs font-semibold text-slate-500">Draft Proposals</p>
          <p className="mt-2 text-3xl font-bold text-amber-600 font-mono tabular-nums">
            {loading ? '—' : draftCount}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            In progress and open for editing
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <p className="text-xs font-semibold text-slate-500">Completed Proposals</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600 font-mono tabular-nums">
            {loading ? '—' : completedCount}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Ready to share with clients
          </p>
        </div>
      </div>

      {/* Recent Proposals Table + Quick Access */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Proposals</h2>
              <p className="text-xs text-slate-500">
                Latest client drafts and finalized documents
              </p>
            </div>
            <button
              type="button"
              onClick={onViewAllProposals}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer whitespace-nowrap"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="divide-y divide-slate-100">
              {[1, 2, 3].map((row) => (
                <div key={row} className="px-6 py-4 flex items-center justify-between gap-4 animate-pulse">
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-48 bg-slate-200 rounded" />
                    <div className="h-3 w-32 bg-slate-100 rounded" />
                  </div>
                  <div className="h-4 w-20 bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          ) : recentProposals.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <FileText className="h-10 w-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-slate-900">
                No proposals saved yet
              </h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                Create your first client proposal using Gemini AI or draft from a
                clean template.
              </p>
              <button
                type="button"
                onClick={onCreateNew}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg bg-indigo-600 hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Create First Proposal
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentProposals.map((proposal) => (
                <div
                  key={proposal.proposalId}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenProposal(proposal)}
                      className="text-sm font-semibold text-slate-900 hover:text-indigo-600 transition-colors text-left truncate block max-w-full cursor-pointer"
                    >
                      {proposal.projectTitle}
                    </button>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span>{proposal.clientName}</span>
                      {proposal.companyName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{proposal.companyName}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          proposal.status === 'completed'
                            ? 'text-emerald-700 font-medium'
                            : 'text-amber-700 font-medium'
                        }
                      >
                        {proposal.status === 'completed' ? 'Completed' : 'Draft'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {new Date(proposal.updatedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                      {formatCurrencyAmount(proposal.budget, proposal.currency)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onOpenProposal(proposal)}
                      title="Edit proposal"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      <FilePenLine className="h-3.5 w-3.5" />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickPdf(proposal)}
                      title="Download PDF"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50/70 border border-indigo-200 rounded-lg hover:bg-indigo-100/70 cursor-pointer"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions Panel */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-base font-bold text-slate-900">Quick Access</h2>
            <p className="mt-1 text-xs text-slate-500">
              Jump directly to your tools and saved drafts.
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={onCreateNew}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Plus className="h-4 w-4 text-indigo-600 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">New AI Proposal</p>
                    <p className="text-xs text-slate-500">Generate 10 tailored sections</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={onViewAllProposals}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <FolderOpen className="h-4 w-4 text-blue-600 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Saved Proposals</p>
                    <p className="text-xs text-slate-500">Search, filter & manage drafts</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={onOpenTemplates}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Layers className="h-4 w-4 text-slate-700 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Browse Templates</p>
                    <p className="text-xs text-slate-500">Modern, Minimal, Corporate, Creative</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
