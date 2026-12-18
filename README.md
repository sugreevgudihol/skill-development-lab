# Freelance Proposal Drafts

AI-powered SaaS web application that helps freelancers draft, customize, manage, and export client-ready project proposals in minutes.

## Features

- **User Authentication & Profile Management**: Email/password registration and sign-in with `scrypt` password hashing, signed Bearer tokens, and editable freelancer profile details (`profession`, `skills`, `experience`, `portfolioUrl`, `contactInfo`).
- **Dashboard**: Tracks total proposals created, draft vs. completed counts, recent proposals, and quick actions.
- **AI Proposal Generator (Google Gemini)**: Generates structured 10-section proposals grounded strictly in user-supplied project details across five selectable tones (`Professional`, `Friendly`, `Formal`, `Persuasive`, `Creative`).
- **Proposal Editor & Live Preview**: Inline editing for every section, single-section AI regeneration with optional refinement notes, one-click clipboard copy, and real-time template switching.
- **4 Proposal Templates**: `Modern Professional`, `Minimal`, `Corporate`, and `Creative`.
- **My Proposals**: Search by client, company, or project title, filter by `All`, `Draft`, or `Completed`, inspect previews, edit, delete with confirmation, and export PDFs.
- **PDF Export (`jsPDF`)**: Downloads formatted, paginated PDF documents with freelancer/client headers and page numbers.

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide React, jsPDF
- **Backend**: Node.js, Express
- **AI**: `@google/genai` SDK (`ai.interactions.create` with `gemini-4-hydrogen`)
- **Storage**: Server-side persistent JSON database (`.data/store.json`) with per-user access isolation

## Environment Variables

Copy `.env.example` to `.env` (or configure secrets in your hosting environment):

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
PORT=3000
```

## Installation & Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm start
```

## Security Practices

- `GEMINI_API_KEY` is used exclusively on the Express backend (`server/gemini.ts`) and is never exposed to the browser bundle.
- User passwords are salted and hashed with `crypto.scrypt` (`server/auth.ts`).
- Every `/api/proposals/*` and `/api/profile/*` route enforces authenticated ownership (`userId`) before reading or mutating records.
