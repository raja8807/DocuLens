"use client";

import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { cn } from "@/lib/cn";

export interface RecentConversationItem {
  id: string;
  title: string;
  updatedAt: string;
}

const sampleConversations: RecentConversationItem[] = [
  { id: "q3-financials", title: "Q3 Financial Report Summary", updatedAt: "Today" },
  { id: "vendor-msa", title: "Vendor MSA Renewal Terms", updatedAt: "Yesterday" },
  { id: "security-audit", title: "SOC2 Audit Findings", updatedAt: "3d ago" },
];

export interface RecentConversationsProps {
  collapsed?: boolean;
  onSelect?: () => void;
}

export function RecentConversations({
  collapsed = false,
  onSelect,
}: RecentConversationsProps) {
  if (collapsed) {
    return null;
  }

  return (
    <section aria-label="Recent conversations" className="flex min-h-0 flex-1 flex-col">
      <div className="mb-2 flex items-center justify-between px-2.5">
        <span className="type-meta uppercase tracking-wider">Recent Chats</span>
      </div>

      <ul className="flex flex-1 flex-col gap-1 overflow-y-auto pr-0.5">
        {sampleConversations.map((conversation) => (
          <li key={conversation.id}>
            <Link
              href={`/history?chat=${encodeURIComponent(conversation.id)}`}
              onClick={onSelect}
              className={cn(
                "group flex items-start gap-2 rounded-[var(--radius-md)] px-2.5 py-2 text-xs transition-colors",
                "text-ink-secondary hover:bg-accent/55 hover:text-ink",
              )}
            >
              <MessageSquare
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted group-hover:text-ink"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-ink">
                  {conversation.title}
                </span>
                <span className="type-meta block">{conversation.updatedAt}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
