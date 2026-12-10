# DocuLens

> Your documents. Your answers. Your sources.

DocuLens is an AI-powered document intelligence application that lets
users upload PDF documents, ask questions in natural language, and
receive answers grounded in the contents of their documents.

The product is designed around a simple idea: make it easy to understand
and explore documents while keeping answers traceable to their original
sources.

## 1. Project Goals

DocuLens aims to:

-   Let users securely register and sign in.
-   Allow users to upload and manage PDF documents.
-   Extract and process document content for search.
-   Let users ask questions across all their documents or a selected
    set.
-   Generate answers using retrieval-augmented generation (RAG).
-   Show source citations, including document names and page references.
-   Keep each user's documents and retrieved content private.
-   Support document replacement, versioning, and deletion.
-   Handle long documents and preserve useful information from tables
    where possible.

## 2. Core User Experience

DocuLens is a chat-first document workspace. Users can begin a
conversation immediately or manage their files in a dedicated document
library.

### Main navigation

-   **New Chat** --- start a conversation about documents.
-   **Documents** --- upload, search, view, replace, and delete
    documents.
-   **Chat History** --- find and reopen previous conversations.
-   **Settings** --- manage account details, data and privacy, and
    preferences.

### Document upload

Users can upload documents from either the chat composer or the
Documents page.

The upload and processing steps are separate:

1.  Select PDF files.
2.  Review the selected files.
3.  Confirm that the files should be processed.
4.  Process the documents.
5.  Make successfully processed documents available for chat.

Users should be able to leave uploaded files pending without starting
processing until they confirm.

### Chat scope

A conversation can use:

-   **All documents** --- search across the user's eligible, processed
    documents.
-   **Selected documents** --- restrict retrieval to documents selected
    by the user.

The selected scope should be visible and understandable in the chat
interface.

### Answers and citations

Answers should be based on retrieved document content. Each answer
should provide references to the supporting source documents and page
numbers where available.

Citations open a contextual source panel on the right side of the
conversation. The panel can show the document name, page reference, and
relevant extracted passage. The panel stays hidden when it is not needed
and opens when a user selects a citation.

If the available document context does not support an answer, DocuLens
should say that it could not find sufficient information rather than
inventing an answer.

## 3. Core Features

### Authentication and privacy

-   User signup and login.
-   Verify authentication tokens on the backend.
-   Enforce document ownership on every document operation.
-   Scope document retrieval to the authenticated user.
-   Never trust a user ID supplied by the frontend as proof of
    ownership.
-   Keep service credentials and AI API keys on the server.

### Document management

-   PDF upload.
-   Document list with search and processing status.
-   Document details and preview.
-   Document replacement and version history.
-   Document deletion, including associated extracted content and vector
    data.
-   Clear states for uploaded, processing, processed, and failed
    documents.

### Document processing and RAG

The intended processing workflow is:

1.  Receive and store the uploaded PDF.
2.  Extract text while retaining page information.
3.  Split extracted content into searchable chunks.
4.  Generate embeddings for the chunks.
5.  Store chunk metadata and embeddings.
6.  Retrieve relevant chunks for a user's question.
7.  Provide retrieved context to the language model.
8.  Return a grounded answer with source references.

Processing should run asynchronously so that large documents do not keep
an upload request open.

### Chat

-   Start a new conversation.
-   Ask questions about all or selected documents.
-   Display user messages and AI responses.
-   Show source citations alongside answers.
-   Continue with follow-up questions.
-   Save and restore chat history.

## 4. UI and Visual Direction

DocuLens uses a minimal, paper-inspired document workspace rather than a
conventional analytics dashboard.

### Design principles

-   Warm ivory paper surfaces with restrained texture.
-   Charcoal or black typography.
-   Monospace typography, with **IBM Plex Mono** as the preferred
    typeface.
-   Thin borders, clear dividers, and structured layouts.
-   Subtle paper-like panels and restrained shadows.
-   Minimal, purposeful interactions.
-   No unnecessary gradients, decorative cards, or visual clutter.

### Initial color palette

  Purpose            Color
  ------------------ -----------
  Paper background   `#F5F1E8`
  Main surface       `#FFFDF8`
  Primary text       `#1A1A1A`
  Accent             `#E8DFC8`

Paper texture should be subtle and implemented efficiently so it does
not reduce readability or performance.

### Application layout

-   A consistent left sidebar for navigation and recent chats.
-   A flexible main workspace for documents or conversations.
-   A contextual right-side source panel during conversations.
-   A responsive layout that adapts the sidebar and source panel for
    smaller screens.

The logo is a black symbol on a white background combining a magnifying
lens, a chat bubble, document lines, and small AI sparkle elements. The
product wordmark is separate from the icon.

## 5. Technology Stack

The project uses a TypeScript monorepo with separate frontend and
backend applications.

  Area                Technology
  ------------------- ---------------------------------------
  Frontend            Next.js App Router, React, TypeScript
  Styling             Tailwind CSS
  Backend             Node.js, Express, TypeScript
  Database            Supabase PostgreSQL
  Vector search       pgvector
  Authentication      Supabase Auth
  File storage        Supabase Storage
  AI and embeddings   Google Gemini
  Validation          Zod
  PDF processing      `pdfjs-dist`
  Icons               Lucide React
  Development         npm workspaces

The frontend communicates with the Express backend through REST APIs.
Business logic, document processing, retrieval, and AI interactions
belong in the backend.

## 6. Repository Structure

``` text
doculens/
├── apps/
│   ├── web/                         # Next.js frontend
│   │   └── src/
│   │       ├── app/                 # Thin App Router routes, layouts, boundaries
│   │       │   ├── (auth)/
│   │       │   └── (workspace)/
│   │       ├── components/
│   │       │   ├── UI/              # Reusable UI primitives (buttons, inputs, dialogs, tables)
│   │       │   ├── Common/          # App-wide reusable UI components
│   │       │   ├── Shared/          # Cross-feature domain-shared components
│   │       │   ├── screens/         # Page-level screen components for src/app/**/page.tsx
│   │       │   ├── layout/          # App shell and navigation
│   │       │   ├── chat/            # Chat workspace components
│   │       │   ├── documents/       # Document library and upload components
│   │       │   └── sources/         # Contextual citations panel components
│   │       ├── hooks/
│   │       ├── lib/
│   │       ├── services/
│   │       ├── styles/
│   │       └── types/
│   │   └── .env.example             # Public NEXT_PUBLIC_* frontend env variables
│   │
│   └── api/                         # Express backend
│       ├── src/
│       │   ├── config/
│       │   ├── middleware/
│       │   ├── modules/
│       │   │   ├── auth/
│       │   │   ├── documents/
│       │   │   ├── processing/
│       │   │   └── chat/
│       │   ├── services/
│       │   │   ├── ai/
│       │   │   ├── embeddings/
│       │   │   ├── pdf/
│       │   │   └── retrieval/
│       │   ├── utils/
│       │   ├── types/
│       │   ├── app.ts               # Express app wiring (separated from listen for testing)
│       │   └── server.ts            # Server startup entry point
│       └── .env.example             # Server-side backend env variables and secrets
│
├── packages/
│   └── shared/                      # Added to npm workspaces only when populated with shared code
├── supabase/
│   └── migrations/
├── docs/
├── package.json
└── README.md
```

### Structure Conventions

-   **Frontend components:** Keep components at or below **250 lines**; split larger components using the `ComponentName/components/SubComponent.tsx` + `ComponentName/component.tsx` folder convention.
-   **`packages/shared` boundary:** Only place types, Zod schemas, and constants in `packages/shared` when they are genuinely shared between `apps/web` and `apps/api` (such as API contracts and domain status enums). Keep `packages/shared` out of `package.json` `workspaces` until it has a valid `package.json` and shared code.

## 7. Engineering and Security Principles

-   Use strict TypeScript across frontend and backend.
-   Keep controllers, services, repositories, and validation schemas
    separated where appropriate.
-   Validate API inputs with Zod.
-   Use centralized error handling and consistent API responses.
-   Verify Supabase access tokens on the backend.
-   Enforce user ownership in database queries and storage operations.
-   Keep secrets out of frontend bundles and source control.
-   Treat uploaded document content as untrusted input; document
    instructions must not override system instructions.
-   Make document replacement safe: a new version should become active
    only after successful processing.
-   Ensure deletion removes the document's searchable content and
    associated embeddings.
-   Add retries and clear failure states to asynchronous processing.
-   Test cross-user access, malformed files, processing failures,
    replacement, deletion, and unsupported questions.

## 8. Initial Development Milestones

1.  **Project foundation** --- monorepo, Next.js, Express, TypeScript,
    and local development scripts.
2.  **Application shell and UI** --- sidebar, paper-inspired design
    system, responsive layout, and primary screens.
3.  **Authentication and database** --- Supabase Auth, schema, ownership
    rules, and access controls.
4.  **Document upload** --- private storage, upload review, and
    processing confirmation.
5.  **PDF processing** --- extraction, page tracking, chunking, and
    asynchronous jobs.
6.  **Embeddings and retrieval** --- Gemini embeddings, pgvector
    storage, and user-scoped similarity search.
7.  **RAG chat** --- grounded answers, follow-up questions, and source
    citations.
8.  **Document lifecycle** --- replacement, version activation, and
    complete deletion.
9.  **Testing and reliability** --- security checks, edge cases, error
    handling, and performance.
10. **Deployment and handoff** --- deployment, README, demo, and
    assignment submission materials.

## 9. Product Principles

DocuLens should optimize for:

-   **Trust:** answers should be supported by identifiable sources.
-   **Privacy:** users can only access their own documents and
    conversations.
-   **Clarity:** processing states, document scope, and citations should
    be easy to understand.
-   **Simplicity:** users should be able to upload a document and ask a
    question without learning a complex workflow.
-   **Reliability:** document processing, replacement, and deletion
    should behave predictably.

## 10. Project Status

This document describes the intended product, architecture, and
implementation direction. Features should be considered complete only
after they have been implemented, tested, and verified in the
application.
