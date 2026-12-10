"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, FileText } from "lucide-react";
import { cn } from "@/lib/cn";
import { DocumentStatusBadge } from "@/components/Shared/DocumentStatusBadge";
import { formatFileSize, formatUploadDate } from "../mockDocuments";
import type { DocumentItem, DocumentSortField, SortDirection } from "../types";
import { DocumentActionsMenu } from "./components/DocumentActionsMenu";

export interface DocumentTableProps {
  documents: DocumentItem[];
  sortField: DocumentSortField;
  sortDirection: SortDirection;
  onSort: (field: DocumentSortField) => void;
  onOpen: (doc: DocumentItem) => void;
  onRename: (doc: DocumentItem) => void;
  onDelete: (doc: DocumentItem) => void;
}

function SortIcon({
  field,
  activeField,
  direction,
}: {
  field: DocumentSortField;
  activeField: DocumentSortField;
  direction: SortDirection;
}) {
  if (field !== activeField) {
    return <ArrowUpDown className="h-3 w-3 text-ink-muted" aria-hidden="true" />;
  }
  return direction === "asc" ? (
    <ArrowUp className="h-3 w-3 text-ink" aria-hidden="true" />
  ) : (
    <ArrowDown className="h-3 w-3 text-ink" aria-hidden="true" />
  );
}

export function DocumentTable({
  documents,
  sortField,
  sortDirection,
  onSort,
  onOpen,
  onRename,
  onDelete,
}: DocumentTableProps) {
  const renderSortButton = (field: DocumentSortField, label: string) => (
    <button
      type="button"
      onClick={() => onSort(field)}
      className={cn(
        "inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider cursor-pointer transition-colors",
        sortField === field ? "text-ink" : "text-ink-muted hover:text-ink",
      )}
    >
      <span>{label}</span>
      <SortIcon field={field} activeField={sortField} direction={sortDirection} />
    </button>
  );

  return (
    <div>
      {/* Desktop Table */}
      <div className="hidden overflow-visible rounded-[var(--radius-md)] border border-border-subtle bg-surface md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border-subtle bg-paper">
              <th className="px-4 py-2.5">
                {renderSortButton("name", "Document")}
              </th>
              <th className="px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                Type
              </th>
              <th className="px-4 py-2.5">
                {renderSortButton("sizeBytes", "Size")}
              </th>
              <th className="px-4 py-2.5">
                {renderSortButton("uploadedAt", "Uploaded")}
              </th>
              <th className="px-4 py-2.5">
                {renderSortButton("status", "Status")}
              </th>
              <th className="px-4 py-2.5 text-right text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {documents.map((doc) => (
              <tr
                key={doc.id}
                className="border-b border-border-subtle last:border-b-0 transition-colors hover:bg-paper/70"
              >
                <td className="max-w-xs px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onOpen(doc)}
                    className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer group"
                  >
                    <FileText
                      className="h-4 w-4 shrink-0 text-ink-muted group-hover:text-ink"
                      aria-hidden="true"
                    />
                    <span className="truncate text-xs font-medium text-ink group-hover:underline">
                      {doc.name}
                    </span>
                  </button>
                </td>
                <td className="px-4 py-3 text-xs text-ink-secondary">
                  {doc.fileType}
                </td>
                <td className="px-4 py-3 text-xs text-ink-secondary">
                  {formatFileSize(doc.sizeBytes)}
                </td>
                <td className="px-4 py-3 text-xs text-ink-secondary">
                  {formatUploadDate(doc.uploadedAt)}
                </td>
                <td className="px-4 py-3">
                  <DocumentStatusBadge status={doc.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <DocumentActionsMenu
                    document={doc}
                    onOpen={onOpen}
                    onRename={onRename}
                    onDelete={onDelete}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile List */}
      <ul className="flex flex-col gap-2.5 md:hidden">
        {documents.map((doc) => (
          <li
            key={doc.id}
            className="rounded-[var(--radius-md)] border border-border-subtle bg-surface p-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => onOpen(doc)}
                className="flex min-w-0 items-start gap-2 text-left cursor-pointer"
              >
                <FileText
                  className="mt-0.5 h-4 w-4 shrink-0 text-ink-secondary"
                  aria-hidden="true"
                />
                <span className="break-all text-xs font-medium text-ink">
                  {doc.name}
                </span>
              </button>
              <DocumentActionsMenu
                document={doc}
                onOpen={onOpen}
                onRename={onRename}
                onDelete={onDelete}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="type-meta">
                {doc.fileType} · {formatFileSize(doc.sizeBytes)} ·{" "}
                {formatUploadDate(doc.uploadedAt)}
              </p>
              <DocumentStatusBadge status={doc.status} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
