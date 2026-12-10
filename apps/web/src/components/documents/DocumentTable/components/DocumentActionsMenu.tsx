"use client";

import { Eye, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Dropdown, DropdownItem, IconButton, Separator } from "@/components/UI";
import type { DocumentItem } from "../../types";

export interface DocumentActionsMenuProps {
  document: DocumentItem;
  onOpen: (doc: DocumentItem) => void;
  onRename: (doc: DocumentItem) => void;
  onDelete: (doc: DocumentItem) => void;
}

export function DocumentActionsMenu({
  document,
  onOpen,
  onRename,
  onDelete,
}: DocumentActionsMenuProps) {
  return (
    <Dropdown
      align="right"
      trigger={({ toggle }) => (
        <IconButton
          label={`Actions for ${document.name}`}
          size="sm"
          onClick={toggle}
          icon={<MoreHorizontal className="h-4 w-4" />}
        />
      )}
    >
      <DropdownItem
        icon={<Eye className="h-3.5 w-3.5" />}
        onClick={() => onOpen(document)}
      >
        Open Details
      </DropdownItem>
      <DropdownItem
        icon={<Pencil className="h-3.5 w-3.5" />}
        onClick={() => onRename(document)}
      >
        Rename
      </DropdownItem>
      <Separator className="my-1" />
      <DropdownItem
        variant="danger"
        icon={<Trash2 className="h-3.5 w-3.5" />}
        onClick={() => onDelete(document)}
      >
        Delete
      </DropdownItem>
    </Dropdown>
  );
}
