import { Search, Upload } from "lucide-react";
import { PageHeader } from "@/components/Common/PageHeader";
import { Button, Input, Separator } from "@/components/UI";

export function DocumentsScreen() {
  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Documents"
        description="Upload, review, process, replace, and manage your private PDF library."
        actions={
          <Button variant="primary" size="sm" leftIcon={<Upload className="h-3.5 w-3.5" />}>
            Upload PDF
          </Button>
        }
      />

      <div className="flex flex-1 flex-col gap-5 px-5 py-6 sm:px-7">
        <div className="max-w-sm">
          <Input
            aria-label="Search documents"
            placeholder="Search documents..."
            leftElement={<Search className="h-3.5 w-3.5" />}
          />
        </div>

        <Separator variant="dotted" />

        <div className="rounded-[var(--radius-md)] border border-border-subtle bg-paper p-6">
          <h2 className="type-section-heading">Document Library</h2>
          <p className="type-helper mt-1.5">
            Uploaded PDFs will appear here for review before processing begins.
          </p>
        </div>
      </div>
    </div>
  );
}
