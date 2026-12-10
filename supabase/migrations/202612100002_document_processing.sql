-- DocuLens: Document processing metadata and extracted page storage

alter table public.documents
  add column if not exists page_count integer,
  add column if not exists requires_ocr boolean not null default false,
  add column if not exists ocr_required_pages integer not null default 0,
  add column if not exists processing_error text,
  add column if not exists processed_at timestamptz;

create table if not exists public.document_pages (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  page_number integer not null check (page_number >= 1),
  content text not null default '',
  char_count integer not null default 0 check (char_count >= 0),
  requires_ocr boolean not null default false,
  created_at timestamptz not null default now(),
  constraint uq_document_pages_document_page unique (document_id, page_number)
);

create index if not exists idx_document_pages_document_page
  on public.document_pages (document_id, page_number asc);

create index if not exists idx_document_pages_user_document
  on public.document_pages (user_id, document_id);

alter table public.document_pages enable row level security;

drop policy if exists "Users can view their own document pages" on public.document_pages;
create policy "Users can view their own document pages"
  on public.document_pages
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own document pages" on public.document_pages;
create policy "Users can insert their own document pages"
  on public.document_pages
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own document pages" on public.document_pages;
create policy "Users can update their own document pages"
  on public.document_pages
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own document pages" on public.document_pages;
create policy "Users can delete their own document pages"
  on public.document_pages
  for delete
  to authenticated
  using (auth.uid() = user_id);
