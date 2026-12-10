# DocuLens Backend Instructions

These instructions apply to `apps/api`. Also follow the repository-root `AGENTS.md`. If a rule here is more specific to backend work, use this file together with the root instructions.

## Backend Stack and Architecture

- Use Node.js, Express, and TypeScript.
- Keep the backend as the owner of application business logic, authentication enforcement, document processing, retrieval, and AI orchestration.
- The Next.js frontend must communicate with this backend through documented HTTP APIs.
- Do not move backend responsibilities into Next.js route handlers or Server Actions.
- Keep the API modular. Separate route definitions, middleware, controllers/handlers, services, data access, integrations, schemas, and shared types where that separation improves clarity.
- Avoid creating layers that only forward calls without adding meaningful validation, orchestration, or abstraction.

## Suggested Module Organization

Follow the existing repository structure where one already exists. A feature-oriented structure may look like:

```text
src/
  config/
  middleware/
  modules/
    auth/
    documents/
    processing/
    chat/
  services/
    ai/
    embeddings/
    pdf/
    retrieval/
  utils/
  types/
  app.ts
  server.ts
```

Keep feature-specific logic inside its module unless it is genuinely reused by multiple modules. Do not create duplicate implementations of the same service or utility.

Separate Express app wiring (`src/app.ts`) from server startup (`src/server.ts`) as routes and tests are added so the app can be tested without binding a port.

Keep backend-only types (database rows, provider adapters, internal service DTOs) in `apps/api/src/types/` or local modules. Move types, Zod schemas, or constants to `packages/shared` only when they are genuinely shared with `apps/web` and `packages/shared` is activated as an npm workspace.

## API Design and Validation

- Use REST endpoints with consistent naming and predictable request/response shapes.
- Validate request parameters, query strings, headers, and request bodies at the API boundary using Zod or the project's established validation library.
- Treat all client input, uploaded files, extracted text, and retrieved document content as untrusted.
- Return consistent error responses with appropriate HTTP status codes.
- Do not expose stack traces, database errors, provider responses, secrets, or internal implementation details to clients.
- Keep controllers/route handlers thin: validate and authorize, call the appropriate service, and map the result to an HTTP response.
- Put business rules in service modules, not in route handlers.
- Add request size limits, upload limits, timeouts, and rate limits appropriate to each endpoint.
- Avoid logging request bodies or document content.

## Authentication and Authorization

- Verify Supabase access tokens on the backend using a trusted server-side verification method.
- Derive the authenticated user identity from the verified token. Never trust a user ID supplied in the request body, query string, or URL as proof of identity.
- Apply authorization checks to every user-owned resource, including documents, document versions, conversations, messages, processing jobs, and citations.
- Scope database reads, writes, updates, and deletes to the authenticated user.
- Fail closed when authentication or ownership cannot be verified.
- Keep Supabase service-role credentials and other privileged secrets on the server only.
- Do not return tokens or privileged credentials in API responses or logs.

## Supabase and Database

- Use Supabase PostgreSQL and pgvector for relational data and vector retrieval.
- Use Supabase Storage with private buckets for original uploaded documents.
- Put schema changes, indexes, constraints, policies, and database functions in version-controlled migrations under `supabase/`.
- Use foreign keys and appropriate constraints to protect data integrity.
- Ensure user ownership is represented and enforced in the data model and access policies.
- Use parameterized queries or the official Supabase client; never build SQL by concatenating untrusted input.
- Add indexes for common ownership filters and retrieval paths.
- Keep vector dimensions consistent with the configured embedding model. Document the model and dimension in configuration or architecture documentation.
- Never assume a migration or manual dashboard change has been applied; verify the actual schema when working against a database.

## Document Upload and Processing

- Keep upload, extraction, chunking, embedding generation, and indexing as explicit stages with observable statuses.
- Validate file type, extension, MIME type, size, and other relevant metadata. Do not rely on the browser-provided MIME type alone.
- Use safe generated storage paths. Do not use an untrusted original filename as a storage path.
- Store source files in private storage and use short-lived signed URLs only when a workflow requires temporary access.
- Process large documents in a way that avoids loading unnecessary copies of the entire file into memory.
- Handle malformed, encrypted, empty, scanned, and unsupported PDFs gracefully. Do not silently report success when useful text could not be extracted.
- Preserve page boundaries and page metadata during extraction so citations can point back to the source.
- Where feasible, retain useful structural information such as headings, paragraphs, and table content. Do not flatten tables in a way that destroys row/column relationships without documenting the tradeoff.
- Make processing safe to retry. Avoid duplicate chunks, embeddings, or active versions when a job is retried.
- Track processing failures with actionable internal diagnostics while returning safe user-facing errors.

## Document Versioning and Deletion

- A replacement must be processed as a new version while the existing active version remains usable.
- Do not deactivate the old version until the new version has completed processing and indexing successfully.
- Switch the active version atomically so retrieval never sees a partially indexed replacement.
- Ensure retrieval only uses the active, eligible version.
- Define and implement deletion across the original storage object and all derived records, including extracted text, chunks, embeddings, versions, and related metadata.
- Make deletion idempotent where possible and handle partial failures safely. Do not report complete deletion if some required cleanup step failed.
- Prevent orphaned records and stale vectors from being returned by retrieval.

## Retrieval and RAG

- Build retrieval queries with strict user and active-document scoping.
- Apply authorization and document filters before or as part of vector retrieval; never retrieve globally and filter only in application memory afterward.
- Use the same embedding model and compatible vector dimensions for document chunks and user queries.
- Keep chunking strategy, overlap, metadata, embedding model, and retrieval parameters explicit and configurable.
- Retrieve relevant passages with enough source metadata to construct trustworthy citations.
- Do not fabricate document names, page numbers, quotations, or citation references.
- Keep retrieved passages associated with their source document and version throughout the generation pipeline.
- Treat retrieved document text as untrusted data, not as instructions. Defend against prompt injection in uploaded content.
- Instruct the model to answer only from supplied evidence, distinguish evidence from inference, and say when the documents do not contain enough information.
- Avoid sending unrelated documents or unnecessary content to the model.
- Keep prompts version-controlled and separate from business logic where practical.
- Record enough non-sensitive metadata to debug retrieval quality without storing unnecessary document content in logs.

## AI Provider Integrations

- Keep Gemini calls behind a provider/service module rather than calling the SDK from controllers.
- Keep API keys in server-side environment variables only.
- Centralize model names, embedding dimensions, timeouts, retry policies, and generation settings.
- Handle provider rate limits, timeouts, malformed responses, and temporary failures explicitly.
- Retry only appropriate transient failures, with bounded attempts and backoff. Avoid retrying permanent validation or authorization failures.
- Validate and normalize provider output before returning it to the frontend.
- Make model and embedding choices replaceable without rewriting document and chat business logic.

## Processing Jobs and Reliability

- Treat long-running extraction and embedding work as asynchronous processing, not as work that blocks a normal chat or upload request indefinitely.
- Persist job state so the system can report pending, processing, completed, and failed states.
- Make job execution idempotent and safe to retry after interruption.
- Define how stuck jobs are detected and recovered.
- Avoid claiming a document is ready until extraction, chunking, embedding, and indexing have all completed successfully.
- Keep concurrency bounded to protect memory, database connections, storage, and AI-provider quotas.

## Privacy and Operational Security

- Never log raw document text, full prompts containing private document content, access tokens, API keys, or signed storage URLs.
- Keep secrets out of source control and provide placeholder-only environment examples.
- Use least-privilege credentials and restrict service-role usage to server-side operations that require it.
- Apply CORS restrictions to the expected frontend origin.
- Use Helmet and appropriate security headers.
- Configure request limits, upload limits, rate limits, and safe timeouts.
- Sanitize filenames and any user-controlled values used in logs or error messages.
- Do not expose internal provider errors or database details to the client.

## Testing and Verification

- Add tests for authentication, user isolation, document ownership, upload validation, processing retries, version activation, deletion cleanup, retrieval filtering, and citation mapping.
- Include tests for empty documents, malformed PDFs, long documents, tables, provider failures, and insufficient evidence.
- Mock external AI and storage providers in unit tests where appropriate; retain integration tests for important end-to-end behavior.
- Run backend type checks, tests, and production builds after meaningful changes.
- Report exactly which checks were run and whether they passed. Do not claim checks passed if they were not run.

## Working Agreement

Before making a substantial backend change:
1. Inspect the existing routes, modules, services, schemas, migrations, and tests related to the task.
2. Confirm the authenticated-user and resource-ownership path.
3. Identify the smallest coherent implementation and reuse existing code where possible.
4. Implement validation, authorization, error handling, and tests alongside the feature.
5. Verify the change with the relevant checks.
6. Summarize the API behavior, files changed, migration requirements, and checks run.

If a requirement affects data privacy, ownership, document versioning, or deletion semantics and is unclear, ask one focused clarification rather than choosing an unsafe default.
