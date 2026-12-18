import { useState } from 'react';
import {
  Eye,
  FileDown,
  FilePenLine,
  FileText,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  TEMPLATE_METADATA,
  formatCurrencyAmount,
  type ProposalRecord,
  type ProposalStatus,
  type ProposalTemplateId,
  type UserProfile,
} from '../types/proposal';
import { downloadProposalPdf } from '../lib/pdf';
import { ProposalPreview } from './ProposalPreview';

interface MyProposalsViewProps {
  user: UserProfile;
  proposals: ProposalRecord[];
  loading: boolean;
  onCreateNew: () => void;
  onEditProposal: (proposal: ProposalRecord) => void;
  onDeleteProposal: (proposalId: string) => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function MyProposalsView({
  user,
  proposals,
  loading,
  onCreateNew,
  onEditProposal,
  onDeleteProposal,
  onNotify,
}: MyProposalsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProposalStatus>('all');
  const [inspecting, setInspecting] = useState<ProposalRecord | null>(null);
  const [inspectTemplate, setInspectTemplate] =
    useState<ProposalTemplateId>('modern-professional');
  const [confirmDelete, setConfirmDelete] = useState<ProposalRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const normalizedSearch = search.trim().toLowerCase();
  const filtered = proposals.filter((p) => {
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    if (!matchesStatus) return false;
    if (!normalizedSearch) return true;
    return (
      p.projectTitle.toLowerCase().includes(normalizedSearch) ||
      p.clientName.toLowerCase().includes(normalizedSearch) ||
      p.companyName.toLowerCase().includes(normalizedSearch)
    );
  });

  function openPreview(proposal: ProposalRecord) {
    setInspecting(proposal);
    setInspectTemplate(proposal.selectedTemplate);
  }

  async function handleConfirmDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await onDeleteProposal(confirmDelete.proposalId);
      if (inspecting?.proposalId === confirmDelete.proposalId) {
        setInspecting(null);
      }
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            My Proposals
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search, filter, inspect, edit, and export your saved proposals.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 transition-all shadow-sm cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          New Proposal
        </button>
      </div>

      {/* Search & Segmented Status Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 p-4">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client, company, or project title..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
          {(['all', 'draft', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer capitalize whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'all' ? 'All Proposals' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Proposal List / Empty State */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="p-6 flex items-center justify-between animate-pulse">
              <div className="space-y-2">
                <div className="h-4 w-64 bg-slate-200 rounded" />
                <div className="h-3 w-40 bg-slate-100 rounded" />
              </div>
              <div className="h-8 w-28 bg-slate-100 rounded-lg" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <FileText className="h-11 w-11 text-slate-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900">
            {proposals.length === 0
              ? 'No proposals created yet'
              : 'No matching proposals found'}
          </h2>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            {proposals.length === 0
              ? 'Start your first proposal draft to see it listed here for editing and PDF export.'
              : 'Try adjusting your search query or switching the status filter.'}
          </p>
          {proposals.length === 0 && (
            <button
              type="button"
              onClick={onCreateNew}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-xl bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Proposal
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3.5 px-6">Project & Client</th>
                  <th className="py-3.5 px-4">Budget</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Updated</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((proposal) => (
                  <tr
                    key={proposal.proposalId}
                    className="hover:bg-slate-50/60 transition-colors"
                  >
                    <td className="py-4 px-6">
                      <button
                        type="button"
                        onClick={() => openPreview(proposal)}
                        className="font-semibold text-slate-900 hover:text-indigo-600 transition-colors text-left cursor-pointer"
                      >
                        {proposal.projectTitle}
                      </button>
                      <div className="mt-0.5 text-xs text-slate-500 flex flex-wrap items-center gap-x-2">
                        <span>{proposal.clientName}</span>
                        {proposal.companyName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{proposal.companyName}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{proposal.tone}</span>
                      </div>
                    </td>

                    <td className="py-4 px-4 font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {formatCurrencyAmount(proposal.budget, proposal.currency)}
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          proposal.status === 'completed'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {proposal.status === 'completed' ? 'Completed' : 'Draft'}
                      </span>
                    </td>

                    <td className="py-4 px-4 text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                      {new Date(proposal.updatedAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>

                    <td className="py-4 px-6">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openPreview(proposal)}
                          title="View details"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditProposal(proposal)}
                          title="Edit proposal"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          <FilePenLine className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            downloadProposalPdf({
                              input: proposal,
                              sections: proposal.proposalContent,
                              template: proposal.selectedTemplate,
                              user,
                            });
                            onNotify('success', 'PDF downloaded.');
                          }}
                          title="Download PDF"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50/70 border border-indigo-200 rounded-lg hover:bg-indigo-100/70 cursor-pointer"
                        >
                          <FileDown className="h-3.5 w-3.5" />
                          PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(proposal)}
                          title="Delete proposal"
                          aria-label={`Delete ${proposal.projectTitle}`}
                          className="inline-flex items-center p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Proposal Details Preview Modal */}
      {inspecting && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#F8FAFC] rounded-2xl border border-slate-200 shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {inspecting.projectTitle}
                </h2>
                <p className="text-xs text-slate-500">
                  {inspecting.clientName}
                  {inspecting.companyName ? ` · ${inspecting.companyName}` : ''} ·{' '}
                  {inspecting.deadline}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {TEMPLATE_METADATA.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setInspectTemplate(tpl.id)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                        inspectTemplate === tpl.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tpl.name}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onEditProposal(inspecting);
                    setInspecting(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  <FilePenLine className="h-3.5 w-3.5" />
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => {
                    downloadProposalPdf({
                      input: inspecting,
                      sections: inspecting.proposalContent,
                      template: inspectTemplate,
                      user,
                    });
                    onNotify('success', 'PDF downloaded.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Download PDF
                </button>

                <button
                  type="button"
                  onClick={() => setInspecting(null)}
                  aria-label="Close modal"
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto">
              <ProposalPreview
                input={inspecting}
                sections={inspecting.proposalContent}
                template={inspectTemplate}
                user={user}
              />
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Delete Proposal?</h2>
            <p className="text-sm text-slate-600">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-900">
                "{confirmDelete.projectTitle}"
              </span>{' '}
              for {confirmDelete.clientName}? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={deleting}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Proposal'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
