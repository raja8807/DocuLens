# DocuLens — Repository Instructions

These instructions apply to the entire DocuLens repository. More specific `AGENTS.md` files inside an app or package may add rules for that area. Follow the most specific applicable instructions, provided they do not conflict with these repository-wide rules.

## Project Overview

DocuLens is a private, citation-first “Chat With Your Documents” application.

Core product priorities:
- Ground answers in the user's uploaded documents and show clear citations.
- Keep each user's documents and retrieval data isolated.
- Support long PDFs, including documents containing tables.
- Handle document replacement and versioning safely.
- Make deletion remove the document and its derived data.
- Be transparent when the answer is not present in the available documents.

## Architecture

Use the agreed npm-workspaces monorepo structure:

- `apps/web`: Next.js App Router frontend, React, TypeScript, and Tailwind CSS.
- `apps/api`: Node.js, Express, and TypeScript backend.
- `packages/shared`: shared types, Zod schemas, and domain constants only when genuinely reused by both `apps/web` and `apps/api`. Keep `packages/shared` out of root `package.json` `workspaces` until it has a valid `package.json` and shared code.
- `supabase`: database migrations and Supabase-related project configuration.
- `docs`: architecture notes, decisions, and project documentation.

### Code Placement: `packages/shared` vs Individual Apps

- **Put in `packages/shared`** only when both `apps/web` and `apps/api` consume it: API request/response contracts, shared Zod schemas, and domain enums/constants (such as document/processing statuses, citation shapes, and error codes).
- **Keep in `apps/web`** for frontend-only concerns: UI component props, view models, client state types, and browser helpers.
- **Keep in `apps/api`** for backend-only concerns: database row/query types, Supabase/Gemini SDK wrappers, PDF/chunking/retrieval internals, and server configuration.

The frontend communicates with the Express API over HTTP. Keep application business logic, document processing, retrieval, and AI orchestration in the backend. Do not move backend responsibilities into Next.js route handlers or Server Actions.

Use TypeScript throughout the project, as required by the assignment.

## Repository-Wide Engineering Rules

- Keep implementations simple, readable, and maintainable. Avoid unnecessary abstractions and dependencies.
- Do not duplicate components, functions, types, schemas, or business logic.
- Before creating something reusable, search the repository for an existing implementation that can be extended.
- Keep shared code in the appropriate shared location; do not create shared packages for one-off code.
- Validate untrusted input at API boundaries.
- Handle loading, empty, success, and error states explicitly.
- Use clear names and small, focused functions.
- Avoid `any`. Use `unknown` and narrow types when the input is not known.
- Do not suppress TypeScript errors with `@ts-ignore` or unsafe casts to make code compile. Fix the underlying typing issue.
- Do not leave dead code, unused imports, debug logs, or placeholder implementations in completed work.
- Never claim a feature or test works unless it has actually been implemented or run.

## Component and File Organization

- No component should exceed 250 lines. Split large components into focused subcomponents.
- Follow the component folder convention:
  ```text
  ComponentName/
    components/
      SubComponent.tsx
    component.tsx
  ```
- Keep a function inside the component or local module when it is only used there. Do not pass a function down from a parent solely to make it accessible. Pass callbacks when they represent a real parent-child interaction.
- Use the standardized frontend component directories consistently:
  - `src/components/UI/`: reusable UI primitives (buttons, inputs, dialogs, tables, dropdowns, tooltips).
  - `src/components/Common/`: application-wide reusable UI components (e.g., shell chrome, empty/error states).
  - `src/components/Shared/`: cross-feature domain-shared components (e.g., status badges, citation pills).
  - `src/components/screens/`: page-level screen components.
  - Feature-specific folders under `src/components/` (`layout/`, `chat/`, `documents/`, `sources/`, etc.) for components scoped to a single feature.
- Do not define the same component more than once. Extend and reuse the existing component instead.
- Every route page must render a Screen Component from `src/components/screens/`. Do not put the page's full UI directly in `src/app/**/page.tsx`; keep route files thin and have them import and render the corresponding screen.

## Security and Privacy

- Never expose Gemini API keys, Supabase service-role keys, database credentials, or other secrets to the browser.
- Only public configuration values may use the `NEXT_PUBLIC_` prefix.
- Enforce user ownership on the backend for every document, conversation, message, and related resource.
- Do not trust a user ID supplied by the client as proof of identity. Verify the user's Supabase access token on the backend and derive the authenticated user from that verified token.
- Use private document storage. Do not make uploaded documents publicly accessible.
- Apply authorization checks before reading, replacing, or deleting user data.
- Avoid logging document contents, access tokens, API keys, or other sensitive data.

## Document Processing and RAG

- Treat uploaded files and extracted document content as untrusted input.
- Keep document processing separate from chat request handling. Long-running processing should be represented with explicit processing states.
- Store document versions so a replacement can be processed before it becomes the active version.
- Keep the previous active version available until the replacement has completed successfully; then switch the active version atomically.
- Ensure retrieval excludes superseded or deleted versions.
- Ground generated answers in retrieved document passages. Do not invent citations or page references.
- When the documents do not contain enough information, the assistant should clearly say so rather than guess.
- Return citation metadata that lets the frontend identify the source document and page or relevant passage.
- Deletion must remove the source file and all derived records, including extracted text, chunks, embeddings, and related metadata, according to the documented deletion workflow.

## Database and API Changes

- Put database schema changes in version-controlled Supabase migrations.
- Do not rely on undocumented manual database changes.
- Keep request and response shapes explicit and validated.
- Return consistent API error responses without leaking internal details.
- Keep API routes focused; move reusable business logic into service modules.

## Testing and Verification

- Add or update tests for meaningful business logic, especially authorization, document versioning, deletion, retrieval filtering, and citation handling.
- Run the relevant type checks, tests, and builds after changes.
- Report exactly which checks were run and whether they passed. If a check was not run, say so.
- Include a manual verification path for important user-facing flows when automated coverage is incomplete.

## Git and Delivery

- Make focused commits with descriptive messages as work progresses.
- Do not commit secrets, local environment files, uploaded documents, generated build output, or dependency folders.
- Keep `.env.example` files updated when environment variables change, using placeholder values only.
- Update the README and relevant documentation when setup, architecture, environment variables, or important tradeoffs change.
- Preserve a clear commit history suitable for review as part of the take-home assignment.

## Working Agreement

Before making a substantial change:
1. Inspect the existing project structure and relevant files.
2. Identify the smallest coherent implementation.
3. Check whether an existing component, utility, type, or service can be reused.
4. Implement the change without unrelated refactoring.
5. Verify the change with appropriate checks.
6. Summarize files changed, behavior added, and checks run.

If requirements are ambiguous, ask one focused clarification instead of making a risky assumption.
