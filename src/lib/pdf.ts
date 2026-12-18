import { jsPDF } from 'jspdf';
import {
  PROPOSAL_SECTION_META,
  formatCurrencyAmount,
  type ProposalInput,
  type ProposalSections,
  type ProposalTemplateId,
  type UserProfile,
} from '../types/proposal';

interface TemplatePalette {
  primaryRgb: [number, number, number];
  accentRgb: [number, number, number];
  headerBgRgb: [number, number, number];
  headerTextRgb: [number, number, number];
  label: string;
}

function getTemplatePalette(template: ProposalTemplateId): TemplatePalette {
  switch (template) {
    case 'minimal':
      return {
        primaryRgb: [15, 23, 42],
        accentRgb: [100, 116, 139],
        headerBgRgb: [248, 250, 252],
        headerTextRgb: [15, 23, 42],
        label: 'PROJECT PROPOSAL',
      };
    case 'corporate':
      return {
        primaryRgb: [30, 58, 138],
        accentRgb: [30, 64, 175],
        headerBgRgb: [15, 23, 42],
        headerTextRgb: [255, 255, 255],
        label: 'EXECUTIVE PROPOSAL',
      };
    case 'creative':
      return {
        primaryRgb: [37, 99, 235],
        accentRgb: [109, 40, 217],
        headerBgRgb: [37, 99, 235],
        headerTextRgb: [255, 255, 255],
        label: 'CREATIVE STUDIO PROPOSAL',
      };
    case 'modern-professional':
    default:
      return {
        primaryRgb: [79, 70, 229],
        accentRgb: [37, 99, 235],
        headerBgRgb: [79, 70, 229],
        headerTextRgb: [255, 255, 255],
        label: 'FREELANCE PROJECT PROPOSAL',
      };
  }
}

export function downloadProposalPdf(params: {
  input: ProposalInput;
  sections: ProposalSections;
  template: ProposalTemplateId;
  user?: UserProfile | null;
}): void {
  const { input, sections, template, user } = params;
  const palette = getTemplatePalette(template);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 56;
  let y = 0;

  // Header band
  const headerHeight = template === 'minimal' ? 112 : 128;
  doc.setFillColor(...palette.headerBgRgb);
  doc.rect(0, 0, pageWidth, headerHeight, 'F');

  if (template === 'minimal') {
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(1);
    doc.line(marginX, headerHeight, pageWidth - marginX, headerHeight);
  } else if (template === 'creative') {
    doc.setFillColor(...palette.accentRgb);
    doc.rect(0, headerHeight - 6, pageWidth, 6, 'F');
  }

  doc.setTextColor(...palette.headerTextRgb);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(palette.label, marginX, 34);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  const titleLines = doc.splitTextToSize(
    input.projectTitle || 'Untitled Project Proposal',
    contentWidth,
  ) as string[];
  doc.text(titleLines.slice(0, 2), marginX, 58);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const dateLabel = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const subHeaderText = `Prepared for ${input.clientName}${input.companyName ? ` (${input.companyName})` : ''}  ·  ${dateLabel}`;
  doc.text(subHeaderText, marginX, headerHeight - 18);

  y = headerHeight + 24;

  // Client & Freelancer summary grid
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, y, contentWidth, 74, 6, 6, 'FD');

  const col1X = marginX + 14;
  const col2X = marginX + contentWidth / 2 + 10;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('CLIENT', col1X, y + 18);
  doc.text('PREPARED BY', col2X, y + 18);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(input.clientName || 'Client', col1X, y + 34);
  doc.text(input.freelancerName || 'Freelancer', col2X, y + 34);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${input.companyName || 'Independent'}  ·  Due: ${input.deadline || 'TBD'}`,
    col1X,
    y + 50,
  );
  doc.text(
    `${user?.profession || 'Consultant'}  ·  ${user?.contactInfo || user?.email || ''}`,
    col2X,
    y + 50,
  );

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...palette.primaryRgb);
  doc.text(
    `Budget: ${formatCurrencyAmount(input.budget, input.currency)} ${input.currency}`,
    col1X,
    y + 64,
  );
  if (user?.portfolioUrl) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(user.portfolioUrl, col2X, y + 64);
  }

  y += 96;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > bottomLimit) {
      doc.addPage();
      y = 52;
    }
  };

  // Render all 10 sections cleanly
  PROPOSAL_SECTION_META.forEach((meta, idx) => {
    const bodyText = (sections[meta.key] || '').trim();
    if (!bodyText) return;

    const showHeading = meta.key !== 'greeting' && meta.key !== 'professionalSignature';
    const bodyLines = doc.splitTextToSize(bodyText, contentWidth) as string[];
    const estimatedHeight = (showHeading ? 24 : 0) + bodyLines.length * 14.5 + 16;

    ensureSpace(Math.min(estimatedHeight, 80));

    if (showHeading) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11.5);
      doc.setTextColor(...palette.primaryRgb);
      const headingLabel =
        template === 'corporate'
          ? `${String(idx).padStart(2, '0')}. ${meta.label}`
          : meta.label;
      doc.text(headingLabel, marginX, y);
      y += 6;

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.75);
      doc.line(marginX, y, pageWidth - marginX, y);
      y += 14;
    }

    doc.setFont('helvetica', meta.key === 'greeting' ? 'bold' : 'normal');
    doc.setFontSize(10.2);
    doc.setTextColor(30, 41, 59);

    for (const line of bodyLines) {
      ensureSpace(16);
      doc.text(line, marginX, y);
      y += 14.5;
    }

    y += 12;
  });

  // Add page numbers & footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(marginX, pageHeight - 38, pageWidth - marginX, pageHeight - 38);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${input.projectTitle || 'Project Proposal'}  ·  ${input.freelancerName}`,
      marginX,
      pageHeight - 24,
    );
    doc.text(
      `Page ${i} of ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 24,
      { align: 'right' },
    );
  }

  const slug = (input.projectTitle || 'freelance-proposal')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

  doc.save(`${slug || 'proposal'}.pdf`);
}
