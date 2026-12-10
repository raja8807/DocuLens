import { ArrowUp, Paperclip } from "lucide-react";
import { PageHeader } from "@/components/Common/PageHeader";
import { Button, IconButton, Input, Separator } from "@/components/UI";

export function ChatScreen() {
  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="New Chat"
        description="Ask grounded questions across all processed documents or a selected scope."
        actions={
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Paperclip className="h-3.5 w-3.5" />}
          >
            Scope: All documents
          </Button>
        }
      />

      <div className="flex flex-1 flex-col justify-between px-5 py-6 sm:px-7">
        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center py-10">
          <p className="type-meta uppercase tracking-wider">Workspace Ready</p>
          <h2 className="type-section-heading mt-2">
            Your documents. Your answers. Your sources.
          </h2>
          <p className="type-body mt-2 text-ink-secondary">
            Upload PDFs in Documents or attach files directly from the composer
            to begin asking questions with page-level citations.
          </p>
          <Separator variant="dotted" className="my-6" />
          <p className="type-helper">
            Answers are strictly grounded in retrieved document passages.
          </p>
        </div>

        <div className="mx-auto w-full max-w-2xl pt-4">
          <div className="flex items-center gap-2 rounded-[var(--radius-lg)] border border-border-subtle bg-paper p-2 shadow-[var(--shadow-subtle)]">
            <Input
              aria-label="Ask a question about your documents"
              placeholder="Ask a question about your documents..."
              containerClassName="flex-1"
            />
            <IconButton
              label="Send message"
              variant="primary"
              icon={<ArrowUp className="h-4 w-4" />}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
