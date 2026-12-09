import { ActionIcon, Button } from "@mantine/core";
import {
  IconCalendarEvent,
  IconMenu2,
  IconRepeat,
} from "@tabler/icons-react";
import { formatChineseDate } from "../lib/dates";

interface TopbarProps {
  pageLabel: string;
  dueCount: number;
  notebookCount: number;
  onOpenMenu: () => void;
  onReview: () => void;
}

export function Topbar({
  pageLabel,
  dueCount,
  notebookCount,
  onOpenMenu,
  onReview,
}: TopbarProps) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <ActionIcon
          variant="subtle"
          color="ink"
          className="mobile-menu"
          aria-label="打开导航"
          onClick={onOpenMenu}
        >
          <IconMenu2 size={21} stroke={1.8} />
        </ActionIcon>
        <div className="topbar-crumb">
          <span className="crumb-root">拾字</span>
          <span className="crumb-slash">/</span>
          <span className="crumb-page">{pageLabel}</span>
        </div>
      </div>

      <div className="topbar-right">
        <div className="date-chip">
          <IconCalendarEvent size={15} stroke={1.7} />
          <span>{formatChineseDate()}</span>
        </div>
        <Button
          className="topbar-review"
          variant="light"
          color="ink"
          size="compact-md"
          leftSection={<IconRepeat size={16} stroke={1.8} />}
          onClick={onReview}
          disabled={notebookCount === 0}
        >
          复习
          {dueCount > 0 ? <span className="review-count">{dueCount}</span> : null}
        </Button>
      </div>
    </header>
  );
}
