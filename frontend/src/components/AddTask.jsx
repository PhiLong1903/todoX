import React, { useState } from "react";
import { Calendar, Flag, Plus, Tag, X } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  MAX_TAG_LENGTH,
  MAX_TAGS_COUNT,
  MAX_TITLE_LENGTH,
  PriorityConfig,
} from "@/lib/data";

const AddTask = ({ onCreateTask, inputRef, availableTags = [] }) => {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueAt, setDueAt] = useState("");
  const [tags, setTags] = useState([]);
  const [tagDraft, setTagDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAddTag = (rawValue) => {
    const clean = String(rawValue ?? tagDraft)
      .replace(/^#/, "")
      .trim()
      .slice(0, MAX_TAG_LENGTH);
    if (!clean) return;
    if (tags.includes(clean)) {
      setTagDraft("");
      return;
    }
    if (tags.length >= MAX_TAGS_COUNT) {
      toast.error(`Tối đa ${MAX_TAGS_COUNT} thẻ cho mỗi công việc.`);
      return;
    }
    setTags((prev) => [...prev, clean]);
    setTagDraft("");
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      toast.error("Vui lòng nhập nội dung công việc.");
      return;
    }

    const finalTags = [...tags];
    const pendingTag = tagDraft.replace(/^#/, "").trim().slice(0, MAX_TAG_LENGTH);
    if (pendingTag && !finalTags.includes(pendingTag) && finalTags.length < MAX_TAGS_COUNT) {
      finalTags.push(pendingTag);
    }

    setSubmitting(true);
    try {
      await onCreateTask({
        title: trimmed.slice(0, MAX_TITLE_LENGTH),
        priority,
        dueAt: dueAt || null,
        tags: finalTags,
      });
      setTitle("");
      setPriority("medium");
      setDueAt("");
      setTags([]);
      setTagDraft("");
    } catch (error) {
      console.error("Create task failed:", error);
      toast.error("Không thể thêm công việc. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  const suggestedTags = availableTags
    .filter((t) => !tags.includes(t))
    .slice(0, 4);

  return (
    <Card className="p-4 sm:p-5 border border-border bg-card shadow-sm">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="flex flex-col sm:flex-row gap-3">
          <Input
            ref={inputRef}
            type="text"
            maxLength={MAX_TITLE_LENGTH}
            placeholder="Thêm công việc mới... (Nhấn phím N để nhập nhanh)"
            className="h-11 text-sm sm:flex-1 bg-background border-border"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Button
            type="submit"
            size="lg"
            disabled={!title.trim() || submitting}
            className="h-11 px-5 gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="size-4" />
            <span>{submitting ? "Đang lưu..." : "Thêm việc"}</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
          <label className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Flag className="size-3.5 shrink-0" />
            <span>Ưu tiên:</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
            >
              {Object.entries(PriorityConfig).map(([key, cfg]) => (
                <option key={key} value={key}>
                  {cfg.label}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Calendar className="size-3.5 shrink-0" />
            <span>Hạn chót:</span>
            <input
              type="datetime-local"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </label>

          <div className="inline-flex items-center gap-1.5 text-muted-foreground flex-1 min-w-[180px]">
            <Tag className="size-3.5 shrink-0" />
            <input
              type="text"
              maxLength={MAX_TAG_LENGTH}
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
              placeholder="Gắn thẻ rồi Enter..."
              className="h-8 w-full max-w-[180px] rounded-md border border-border bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {tagDraft.trim() && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => handleAddTag()}
                className="h-8 px-2.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
              >
                Gắn
              </Button>
            )}
          </div>
        </div>

        {(tags.length > 0 || suggestedTags.length > 0) && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2 py-0.5 text-secondary-foreground"
              >
                <span>#{tag}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label={`Xóa thẻ ${tag}`}
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}

            {suggestedTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
                <span>Gợi ý:</span>
                {suggestedTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleAddTag(tag)}
                    className="text-muted-foreground hover:text-primary underline-offset-2 hover:underline cursor-pointer"
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </form>
    </Card>
  );
};

export default AddTask;
