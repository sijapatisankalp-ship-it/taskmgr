"use client";

import * as React from "react";
import {
  FileJson,
  FileSpreadsheet,
  MoreHorizontal,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ActionsMenuProps {
  onExportJson: () => void;
  onExportCsv: () => void;
  onClearAll: () => void;
}

export function ActionsMenu({
  onExportJson,
  onExportCsv,
  onClearAll,
}: ActionsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" aria-label="More actions">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onSelect={onExportJson}>
          <FileJson className="size-4" />
          Export as JSON
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onExportCsv}>
          <FileSpreadsheet className="size-4" />
          Export as CSV
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={onClearAll}
          className="text-destructive focus:text-destructive"
        >
          <Trash2 className="size-4" />
          Clear all data
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
