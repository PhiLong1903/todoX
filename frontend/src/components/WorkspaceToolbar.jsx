import React, { useState } from "react";
import {
  AlertCircle,
  Bell,
  BellOff,
  Clock,
  Download,
  Keyboard,
  Moon,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const WorkspaceToolbar = ({
  overdueCount,
  dueSoonCount,
  onJumpToDeadlineView,
  notificationsEnabled,
  onToggleNotifications,
  onExportCsv,
  onExportJson,
  onOpenShortcuts,
  theme,
  onToggleTheme,
  totalExportCount,
}) => {
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <section
      aria-label="Thanh công cụ không gian làm việc"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 border-b border-border"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        {overdueCount > 0 && (
          <button
            type="button"
            onClick={() => onJumpToDeadlineView("overdue")}
            className="inline-flex items-center gap-1.5 text-destructive hover:underline font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <AlertCircle className="size-3.5 shrink-0" />
            <span className="tabular-nums">{overdueCount} việc quá hạn</span>
          </button>
        )}

        {dueSoonCount > 0 && (
          <button
            type="button"
            onClick={() => onJumpToDeadlineView("upcoming")}
            className="inline-flex items-center gap-1.5 text-[hsl(var(--warning))] hover:underline font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Clock className="size-3.5 shrink-0" />
            <span className="tabular-nums">
              {dueSoonCount} việc đến hạn trong 24h
            </span>
          </button>
        )}

        {overdueCount === 0 && dueSoonCount === 0 && (
          <span className="text-muted-foreground">
            Không có công việc quá hạn hoặc sắp đến hạn
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Button
          type="button"
          variant={notificationsEnabled ? "secondary" : "ghost"}
          size="sm"
          onClick={onToggleNotifications}
          className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
          title="Bật hoặc tắt nhắc nhở hạn chót trên trình duyệt"
        >
          {notificationsEnabled ? (
            <>
              <Bell className="size-3.5 text-primary" />
              <span>Nhắc hẹn: Bật</span>
            </>
          ) : (
            <>
              <BellOff className="size-3.5" />
              <span>Nhắc hẹn: Tắt</span>
            </>
          )}
        </Button>

        <Popover open={exportOpen} onOpenChange={setExportOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={totalExportCount === 0}
              className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="size-3.5" />
              <span>Xuất dữ liệu</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-48 p-1.5">
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => {
                  onExportCsv();
                  setExportOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs rounded-md hover:bg-accent text-foreground transition-colors cursor-pointer"
              >
                Xuất định dạng CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportJson();
                  setExportOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs rounded-md hover:bg-accent text-foreground transition-colors cursor-pointer"
              >
                Xuất định dạng JSON
              </button>
            </div>
          </PopoverContent>
        </Popover>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onOpenShortcuts}
          className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
          title="Xem phím tắt (?)"
        >
          <Keyboard className="size-3.5" />
          <span>Phím tắt</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onToggleTheme}
          className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
          title="Chuyển đổi chế độ Sáng / Tối (T)"
        >
          {theme === "dark" ? (
            <>
              <Sun className="size-3.5" />
              <span>Sáng</span>
            </>
          ) : (
            <>
              <Moon className="size-3.5" />
              <span>Tối</span>
            </>
          )}
        </Button>
      </div>
    </section>
  );
};

export default WorkspaceToolbar;
