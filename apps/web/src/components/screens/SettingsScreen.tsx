import { PageHeader } from "@/components/Common/PageHeader";
import { Separator } from "@/components/UI";

export function SettingsScreen() {
  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Settings"
        description="Manage account details, workspace privacy, and preferences."
      />

      <div className="flex flex-1 flex-col gap-6 px-5 py-6 sm:px-7">
        <section className="max-w-xl rounded-[var(--radius-md)] border border-border-subtle bg-paper p-5">
          <h2 className="type-section-heading">Account & Privacy</h2>
          <p className="type-helper mt-1.5">
            Documents, extracted chunks, and conversation history are isolated
            to your authenticated workspace.
          </p>
          <Separator variant="dotted" className="my-4" />
          <p className="type-meta">
            Authentication and account controls will connect in a later block.
          </p>
        </section>
      </div>
    </div>
  );
}
