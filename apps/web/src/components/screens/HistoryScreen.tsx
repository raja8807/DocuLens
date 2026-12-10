import { Search } from "lucide-react";
import { PageHeader } from "@/components/Common/PageHeader";
import { Input, Separator } from "@/components/UI";

export function HistoryScreen() {
  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Chat History"
        description="Browse and reopen previous document conversations."
      />

      <div className="flex flex-1 flex-col gap-5 px-5 py-6 sm:px-7">
        <div className="max-w-sm">
          <Input
            aria-label="Search conversations"
            placeholder="Search conversations..."
            leftElement={<Search className="h-3.5 w-3.5" />}
          />
        </div>

        <Separator variant="dotted" />

        <div className="rounded-[var(--radius-md)] border border-border-subtle bg-paper p-6">
          <h2 className="type-section-heading">Saved Conversations</h2>
          <p className="type-helper mt-1.5">
            Previous conversations and their cited sources will be listed here.
          </p>
        </div>
      </div>
    </div>
  );
}
