import {
  PROPOSAL_SECTION_META,
  formatCurrencyAmount,
  type ProposalInput,
  type ProposalSections,
  type ProposalTemplateId,
  type UserProfile,
} from '../types/proposal';

interface ProposalPreviewProps {
  input: ProposalInput;
  sections: ProposalSections;
  template: ProposalTemplateId;
  user?: UserProfile | null;
}

export function ProposalPreview({
  input,
  sections,
  template,
  user,
}: ProposalPreviewProps) {
  const formattedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const budgetFormatted = formatCurrencyAmount(input.budget, input.currency);

  const isMinimal = template === 'minimal';
  const isCorporate = template === 'corporate';
  const isCreative = template === 'creative';

  const headerClasses = isMinimal
    ? 'bg-slate-50 text-slate-900 border-b border-slate-200'
    : isCorporate
      ? 'bg-slate-900 text-white'
      : isCreative
        ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white'
        : 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white';

  const headingAccent = isMinimal
    ? 'text-slate-900'
    : isCorporate
      ? 'text-blue-900'
      : isCreative
        ? 'text-blue-600'
        : 'text-indigo-600';

  return (
    <article
      className={`bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm ${
        isCreative ? 'ring-1 ring-blue-100' : ''
      }`}
    >
      <header className={`px-7 py-8 ${headerClasses}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium tracking-wide opacity-80">
          <span>
            {isMinimal
              ? 'Project Proposal'
              : isCorporate
                ? 'Executive Proposal'
                : isCreative
                  ? 'Studio Proposal'
                  : 'Freelance Project Proposal'}
          </span>
          <span className="font-mono tabular-nums">{formattedDate}</span>
        </div>

        <h2 className="mt-3 text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-balance">
          {input.projectTitle || 'Untitled Project Proposal'}
        </h2>

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm opacity-90">
          <span>Prepared for {input.clientName || 'Client'}</span>
          {input.companyName && (
            <>
              <span aria-hidden="true">·</span>
              <span>{input.companyName}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>By {input.freelancerName || 'Freelancer'}</span>
        </div>
      </header>

      <div className="px-7 py-6 border-b border-slate-100 bg-slate-50/70">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">Client & Company</p>
            <p className="mt-1 font-semibold text-slate-900">
              {input.clientName || '—'}
            </p>
            <p className="text-xs text-slate-600">{input.companyName || 'Independent'}</p>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500">Investment & Deadline</p>
            <p className={`mt-1 font-semibold font-mono tabular-nums ${headingAccent}`}>
              {budgetFormatted} {input.currency}
            </p>
            <p className="text-xs text-slate-600">Target: {input.deadline || 'TBD'}</p>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500">Prepared By</p>
            <p className="mt-1 font-semibold text-slate-900">
              {input.freelancerName || '—'}
            </p>
            <p className="text-xs text-slate-600 truncate">
              {user?.contactInfo || user?.email || input.tone}
            </p>
          </div>
        </div>
      </div>

      <div className="px-7 py-7 space-y-6">
        {PROPOSAL_SECTION_META.map((meta, idx) => {
          const text = (sections[meta.key] || '').trim();
          if (!text) return null;

          const showHeading =
            meta.key !== 'greeting' && meta.key !== 'professionalSignature';

          return (
            <section key={meta.key} className="space-y-2">
              {showHeading && (
                <div className="flex items-baseline justify-between border-b border-slate-100 pb-1.5">
                  <h3 className={`text-sm font-bold tracking-tight ${headingAccent}`}>
                    {isCorporate
                      ? `${String(idx).padStart(2, '0')}. ${meta.label}`
                      : meta.label}
                  </h3>
                </div>
              )}
              <div
                className={`text-sm leading-relaxed text-slate-700 whitespace-pre-line ${
                  meta.key === 'greeting' ? 'font-semibold text-slate-900 text-base' : ''
                } ${
                  meta.key === 'professionalSignature'
                    ? 'pt-3 border-t border-slate-100 font-medium text-slate-900'
                    : ''
                }`}
              >
                {text}
              </div>
            </section>
          );
        })}
      </div>
    </article>
  );
}
