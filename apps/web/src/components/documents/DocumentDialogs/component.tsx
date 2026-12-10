"use client";

import { useState, type FormEvent } from "react";
import { FormAlert } from "@/components/Common/FormAlert";
import { DocumentStatusBadge } from "@/components/Shared/DocumentStatusBadge";
import { Button, Dialog, Input, Separator } from "@/components/UI";
import { formatFileSize, formatUploadDate } from "../mockDocuments";
import type { DocumentItem } from "../types";

export interface DocumentDialogsProps {
  openDoc: DocumentItem | null;
  renameDoc: DocumentItem | null;
  deleteDoc: DocumentItem | null;
  onCloseOpen: () => void;
  onCloseRename: () => void;
  onCloseDelete: () => void;
  onConfirmRename: (id: string, nextName: string) => void;
  onConfirmDelete: (id: string) => void;
}

export function DocumentDialogs({
  openDoc,
  renameDoc,
  deleteDoc,
  onCloseOpen,
  onCloseRename,
  onCloseDelete,
  onConfirmRename,
  onConfirmDelete,
}: DocumentDialogsProps) {
  return (
    <>
      <Dialog
        open={Boolean(openDoc)}
        onClose={onCloseOpen}
        title={openDoc?.name ?? "Document Details"}
        description="Document metadata and processing summary."
        footer={
          <Button variant="secondary" size="sm" onClick={onCloseOpen}>
            Close
          </Button>
        }
      >
        {openDoc ? (
          <div className="flex flex-col gap-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Status</span>
              <DocumentStatusBadge status={openDoc.status} />
            </div>
            <Separator variant="dotted" />
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">File type</span>
              <span className="font-medium text-ink">{openDoc.fileType}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">File size</span>
              <span className="font-medium text-ink">
                {formatFileSize(openDoc.sizeBytes)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Uploaded</span>
              <span className="font-medium text-ink">
                {formatUploadDate(openDoc.uploadedAt)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Version</span>
              <span className="font-medium text-ink">v{openDoc.version}</span>
            </div>
            {openDoc.pageCount !== undefined ? (
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Pages</span>
                <span className="font-medium text-ink">{openDoc.pageCount}</span>
              </div>
            ) : null}
            <Separator variant="dotted" />
            <p className="type-helper">
              Document preview and extracted passage inspection will connect
              once storage and PDF processing are wired.
            </p>
          </div>
        ) : null}
      </Dialog>

      {renameDoc ? (
        <RenameDocumentDialog
          key={renameDoc.id}
          document={renameDoc}
          onClose={onCloseRename}
          onConfirm={onConfirmRename}
        />
      ) : null}

      <Dialog
        open={Boolean(deleteDoc)}
        onClose={onCloseDelete}
        title="Delete document"
        description="This action permanently removes the document."
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={onCloseDelete}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                if (deleteDoc) {
                  onConfirmDelete(deleteDoc.id);
                }
              }}
            >
              Delete Document
            </Button>
          </>
        }
      >
        {deleteDoc ? (
          <div className="flex flex-col gap-3">
            <FormAlert
              variant="error"
              message={`Deleting "${deleteDoc.name}" removes the source PDF, extracted text, chunks, and vector embeddings from your workspace.`}
            />
          </div>
        ) : null}
      </Dialog>
    </>
  );
}

function RenameDocumentDialog({
  document,
  onClose,
  onConfirm,
}: {
  document: DocumentItem;
  onClose: () => void;
  onConfirm: (id: string, nextName: string) => void;
}) {
  const [name, setName] = useState(document.name);
  const [error, setError] = useState<string | undefined>();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Document name cannot be empty.");
      return;
    }
    const normalized = trimmed.toLowerCase().endsWith(".pdf")
      ? trimmed
      : `${trimmed}.pdf`;
    onConfirm(document.id, normalized);
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="Rename document"
      description="Update the display filename for this PDF."
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="rename-doc-form" variant="primary" size="sm">
            Save Name
          </Button>
        </>
      }
    >
      <form id="rename-doc-form" onSubmit={handleSubmit} noValidate>
        <Input
          label="Filename"
          value={name}
          error={error}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(undefined);
          }}
        />
      </form>
    </Dialog>
  );
}
