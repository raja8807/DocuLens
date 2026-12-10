"use client";

import { useMemo, useState } from "react";
import { FileText, RefreshCw, Search, Upload } from "lucide-react";
import { FormAlert } from "@/components/Common/FormAlert";
import { PageHeader } from "@/components/Common/PageHeader";
import { DocumentDialogs } from "@/components/documents/DocumentDialogs/component";
import { DocumentTable } from "@/components/documents/DocumentTable/component";
import { UploadDropzone } from "@/components/documents/UploadDropzone/component";
import { initialMockDocuments } from "@/components/documents/mockDocuments";
import type {
  DocumentItem,
  DocumentSortField,
  SortDirection,
} from "@/components/documents/types";
import {
  Button,
  Input,
  LoadingIndicator,
  Separator,
} from "@/components/UI";

function sortDocuments(
  items: DocumentItem[],
  field: DocumentSortField,
  direction: SortDirection,
): DocumentItem[] {
  const multiplier = direction === "asc" ? 1 : -1;
  return [...items].sort((a, b) => {
    if (field === "sizeBytes") {
      return (a.sizeBytes - b.sizeBytes) * multiplier;
    }
    if (field === "uploadedAt") {
      return (
        (new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime()) *
        multiplier
      );
    }
    return a[field].localeCompare(b[field]) * multiplier;
  });
}

export function DocumentsScreen() {
  const [documents, setDocuments] = useState<DocumentItem[]>(initialMockDocuments);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<DocumentSortField>("uploadedAt");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [showUpload, setShowUpload] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [openDoc, setOpenDoc] = useState<DocumentItem | null>(null);
  const [renameDoc, setRenameDoc] = useState<DocumentItem | null>(null);
  const [deleteDoc, setDeleteDoc] = useState<DocumentItem | null>(null);

  const filteredDocuments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = query
      ? documents.filter(
          (doc) =>
            doc.name.toLowerCase().includes(query) ||
            doc.status.toLowerCase().includes(query),
        )
      : documents;

    return sortDocuments(filtered, sortField, sortDirection);
  }, [documents, searchQuery, sortField, sortDirection]);

  const handleSort = (field: DocumentSortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setSortField(field);
    setSortDirection(field === "uploadedAt" || field === "sizeBytes" ? "desc" : "asc");
  };

  const handleRefresh = () => {
    setLoadError(null);
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
    }, 400);
  };

  const handleUploadComplete = (newDocs: DocumentItem[]) => {
    setDocuments((prev) => [...newDocs, ...prev]);
  };

  const handleConfirmRename = (id: string, nextName: string) => {
    setDocuments((prev) =>
      prev.map((doc) => (doc.id === id ? { ...doc, name: nextName } : doc)),
    );
    setRenameDoc(null);
  };

  const handleConfirmDelete = (id: string) => {
    setDocuments((prev) => prev.filter((doc) => doc.id !== id));
    setDeleteDoc(null);
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Documents"
        description="Upload, search, review, and manage your private PDF library."
        actions={
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Upload className="h-3.5 w-3.5" />}
            onClick={() => setShowUpload((prev) => !prev)}
          >
            {showUpload ? "Hide Upload" : "Upload PDF"}
          </Button>
        }
      />

      <div className="flex flex-1 flex-col gap-5 px-5 py-6 sm:px-7">
        {showUpload ? (
          <UploadDropzone
            onUploadComplete={handleUploadComplete}
            onClose={() => setShowUpload(false)}
          />
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Input
            aria-label="Search documents"
            placeholder="Search by filename or status..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftElement={<Search className="h-3.5 w-3.5" />}
            containerClassName="w-full sm:max-w-sm"
          />

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="doc-sort-select" className="type-meta">
              Sort by
            </label>
            <select
              id="doc-sort-select"
              value={sortField}
              onChange={(e) => handleSort(e.target.value as DocumentSortField)}
              className="h-9 rounded-[var(--radius-md)] border border-border-subtle bg-surface px-2.5 text-xs text-ink focus:border-ink focus:outline-none"
            >
              <option value="uploadedAt">Upload date</option>
              <option value="name">Name</option>
              <option value="sizeBytes">File size</option>
              <option value="status">Status</option>
            </select>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"))
              }
            >
              {sortDirection === "asc" ? "Asc" : "Desc"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              loading={loading}
              leftIcon={!loading ? <RefreshCw className="h-3.5 w-3.5" /> : undefined}
              onClick={handleRefresh}
            >
              Refresh
            </Button>
          </div>
        </div>

        <Separator variant="dotted" />

        {loadError ? (
          <div className="flex flex-col items-start gap-3">
            <FormAlert variant="error" message={loadError} />
            <Button variant="secondary" size="sm" onClick={handleRefresh}>
              Try Again
            </Button>
          </div>
        ) : loading ? (
          <div className="flex min-h-48 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-paper">
            <LoadingIndicator size="md" label="Loading documents..." />
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-paper px-6 py-12 text-center">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-surface text-ink-secondary">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="type-section-heading mt-3">
              {documents.length === 0
                ? "No documents uploaded yet"
                : "No matching documents"}
            </h2>
            <p className="type-helper mt-1 max-w-md">
              {documents.length === 0
                ? "Upload your first PDF to review and prepare it for citation-backed chat."
                : "Try clearing your search filter or upload a new PDF document."}
            </p>
            <div className="mt-4 flex gap-2">
              {documents.length > 0 && searchQuery ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSearchQuery("")}
                >
                  Clear Search
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Upload className="h-3.5 w-3.5" />}
                  onClick={() => setShowUpload(true)}
                >
                  Upload PDF
                </Button>
              )}
            </div>
          </div>
        ) : (
          <DocumentTable
            documents={filteredDocuments}
            sortField={sortField}
            sortDirection={sortDirection}
            onSort={handleSort}
            onOpen={setOpenDoc}
            onRename={setRenameDoc}
            onDelete={setDeleteDoc}
          />
        )}
      </div>

      <DocumentDialogs
        openDoc={openDoc}
        renameDoc={renameDoc}
        deleteDoc={deleteDoc}
        onCloseOpen={() => setOpenDoc(null)}
        onCloseRename={() => setRenameDoc(null)}
        onCloseDelete={() => setDeleteDoc(null)}
        onConfirmRename={handleConfirmRename}
        onConfirmDelete={handleConfirmDelete}
      />
    </div>
  );
}
