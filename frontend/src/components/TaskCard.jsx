import React, { useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Flag,
  GripVertical,
  SquarePen,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  MAX_TAG_LENGTH,
  MAX_TAGS_COUNT,
  MAX_TITLE_LENGTH,
  PriorityConfig,
} from "@/lib/data";
import { isTaskDueSoon, isTaskOverdue } from "@/hooks/useDeadlineReminders";

function toDatetimeLocalValue(dateVal) {
  if (!dateVal) return "";
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "";
  const offsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

function formatShortDateTime(dateVal) {
  if (!dateVal) return "";
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const TaskCard = ({
  task,
  nowMs,
  canReorder,
  isFirst,
  isLast,
  isDragging,
  isDragOver,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onMoveRelative,
  onToggleStatus,
  onUpdateDetails,
  onDeleteTask,
  onTagClick,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title || "");
  const [editPriority, setEditPriority] = useState(task.priority || "medium");
  const [editDueAt, setEditDueAt] = useState(toDatetimeLocalValue(task.dueAt));
  const [editTags, setEditTags] = useState(task.tags || []);
  const [tagDraft, setTagDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const overdue = isTaskOverdue(task, nowMs);
  const dueSoon = isTaskDueSoon(task, nowMs);
  const priorityInfo = PriorityConfig[task.priority] || PriorityConfig.medium;

  const priorityTextClass =
    task.priority === "high"
      ? "text-destructive font-medium"
      : task.priority === "medium"
        ? "text-[hsl(var(--warning))] font-medium"
        : "text-muted-foreground";

  const openEditor = () => {
    setEditTitle(task.title || "");
    setEditPriority(task.priority || "medium");
    setEditDueAt(toDatetimeLocalValue(task.dueAt));
    setEditTags(task.tags || []);
    setTagDraft("");
    setIsEditing(true);
  };

  const handleAddEditTag = () => {
    const clean = tagDraft
      .replace(/^#/, "")
      .trim()
      .slice(0, MAX_TAG_LENGTH);
    if (!clean) return;
    if (editTags.includes(clean)) {
      setTagDraft("");
      return;
    }
    if (editTags.length >= MAX_TAGS_COUNT) {
      toast.error(`Tối đa ${MAX_TAGS_COUNT} thẻ cho mỗi công việc.`);
      return;
    }
    setEditTags((prev) => [...prev, clean]);
    setTagDraft("");
  };

  const handleSaveEdit = async (e) => {
    e?.preventDefault();
    const trimmed = editTitle.trim();
    if (!trimmed) {
      toast.error("Tiêu đề công việc không được để trống.");
      return;
    }

    const finalTags = [...editTags];
    const pending = tagDraft.replace(/^#/, "").trim().slice(0, MAX_TAG_LENGTH);
    if (pending && !finalTags.includes(pending) && finalTags.length < MAX_TAGS_COUNT) {
      finalTags.push(pending);
    }

    setSaving(true);
    try {
      await onUpdateDetails(task._id, {
        title: trimmed.slice(0, MAX_TITLE_LENGTH),
        priority: editPriority,
        dueAt: editDueAt || null,
        tags: finalTags,
      });
      setIsEditing(false);
    } catch (error) {
      console.error("Update task failed:", error);
      toast.error("Không thể cập nhật công việc.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      draggable={canReorder && !isEditing}
      onDragStart={(e) => canReorder && !isEditing && onDragStart(e, task._id)}
      onDragOver={(e) => canReorder && onDragOver(e, task._id)}
      onDrop={(e) => canReorder && onDrop(e, task._id)}
      onDragEnd={onDragEnd}
      className={cn(
        "px-4 py-3.5 bg-card border border-border transition-colors duration-150 group",
        task.status === "completed" && "opacity-70",
        isDragging && "opacity-45",
        isDragOver && "border-primary ring-1 ring-primary/40"
      )}
    >
      {isEditing ? (
        <form
          onSubmit={handleSaveEdit}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              setIsEditing(false);
            }
          }}
          className="space-y-3"
        >
          <Input
            autoFocus
            type="text"
            maxLength={MAX_TITLE_LENGTH}
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            placeholder="Nội dung công việc..."
            className="h-9 text-sm bg-background"
          />

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span>Ưu tiên:</span>
              <select
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value)}
                className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground cursor-pointer"
              >
                {Object.entries(PriorityConfig).map(([key, cfg]) => (
                  <option key={key} value={key}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span>Hạn chót:</span>
              <input
                type="datetime-local"
                value={editDueAt}
                onChange={(e) => setEditDueAt(e.target.value)}
                className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground font-mono tabular-nums"
              />
            </label>

            <div className="inline-flex items-center gap-1.5">
              <input
                type="text"
                maxLength={MAX_TAG_LENGTH}
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    handleAddEditTag();
                  }
                }}
                placeholder="Thêm thẻ..."
                className="h-8 w-32 rounded-md border border-border bg-background px-2 text-xs text-foreground"
              />
              {tagDraft.trim() && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleAddEditTag}
                  className="h-8 px-2 text-xs cursor-pointer"
                >
                  Thêm
                </Button>
              )}
            </div>
          </div>

          {editTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {editTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded border border-border bg-secondary px-2 py-0.5 text-secondary-foreground"
                >
                  <span>#{tag}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditTags((prev) => prev.filter((t) => t !== tag))
                    }
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label={`Xóa thẻ ${tag}`}
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsEditing(false)}
              className="gap-1 text-xs cursor-pointer"
            >
              <X className="size-3.5" />
              <span>Hủy</span>
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saving || !editTitle.trim()}
              className="gap-1 text-xs cursor-pointer"
            >
              <Check className="size-3.5" />
              <span>{saving ? "Đang lưu..." : "Lưu thay đổi"}</span>
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex items-start gap-3">
          {canReorder && (
            <div
              className="mt-1 text-muted-foreground/60 hover:text-foreground cursor-grab active:cursor-grabbing shrink-0"
              title="Kéo để sắp xếp lại thứ tự"
              aria-label="Kéo để sắp xếp lại"
            >
              <GripVertical className="size-4" />
            </div>
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onToggleStatus(task)}
            aria-label={
              task.status === "completed"
                ? `Mở lại công việc ${task.title}`
                : `Đánh dấu hoàn thành ${task.title}`
            }
            className={cn(
              "shrink-0 size-7 mt-0.5 rounded-full cursor-pointer",
              task.status === "completed"
                ? "text-success hover:text-success/80"
                : "text-muted-foreground hover:text-primary"
            )}
          >
            {task.status === "completed" ? (
              <CheckCircle2 className="size-5" />
            ) : (
              <Circle className="size-5" />
            )}
          </Button>

          <div className="flex-1 min-w-0">
            <p
              onDoubleClick={openEditor}
              className={cn(
                "text-sm sm:text-[15px] font-medium leading-snug break-words",
                task.status === "completed"
                  ? "line-through text-muted-foreground"
                  : "text-foreground"
              )}
            >
              {task.title}
            </p>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-xs text-muted-foreground">
              <span
                className={cn(
                  "inline-flex items-center gap-1 whitespace-nowrap",
                  priorityTextClass
                )}
              >
                <Flag className="size-3 shrink-0" />
                <span>Ưu tiên: {priorityInfo.label}</span>
              </span>

              {task.dueAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 font-mono tabular-nums whitespace-nowrap",
                      overdue
                        ? "text-destructive font-medium"
                        : dueSoon
                          ? "text-[hsl(var(--warning))] font-medium"
                          : "text-muted-foreground"
                    )}
                  >
                    {overdue ? (
                      <AlertCircle className="size-3 shrink-0" />
                    ) : (
                      <Clock className="size-3 shrink-0" />
                    )}
                    <span>
                      {overdue
                        ? `Quá hạn (${formatShortDateTime(task.dueAt)})`
                        : dueSoon
                          ? `Sắp đến hạn (${formatShortDateTime(task.dueAt)})`
                          : `Hạn: ${formatShortDateTime(task.dueAt)}`}
                    </span>
                  </span>
                </>
              )}

              {task.tags && task.tags.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    {task.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => onTagClick(tag)}
                        className="text-primary hover:underline underline-offset-2 cursor-pointer"
                      >
                        #{tag}
                      </button>
                    ))}
                  </span>
                </>
              )}

              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums whitespace-nowrap">
                <Calendar className="size-3 shrink-0" />
                <span>{formatShortDateTime(task.createdAt)}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
            {canReorder && (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={isFirst}
                  onClick={() => onMoveRelative(task._id, -1)}
                  aria-label="Di chuyển lên"
                  title="Di chuyển lên"
                  className="size-7 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <ArrowUp className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={isLast}
                  onClick={() => onMoveRelative(task._id, 1)}
                  aria-label="Di chuyển xuống"
                  title="Di chuyển xuống"
                  className="size-7 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <ArrowDown className="size-3.5" />
                </Button>
              </>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={openEditor}
              aria-label="Chỉnh sửa công việc"
              title="Chỉnh sửa"
              className="size-7 text-muted-foreground hover:text-info cursor-pointer"
            >
              <SquarePen className="size-3.5" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onDeleteTask(task._id)}
              aria-label="Xóa công việc"
              title="Xóa"
              className="size-7 text-muted-foreground hover:text-destructive cursor-pointer"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};

export default TaskCard;
