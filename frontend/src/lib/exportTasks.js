import { PriorityConfig } from "@/lib/data";

function formatDateIso(dateVal) {
  if (!dateVal) return "";
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTasksToCSV(tasks) {
  const headers = [
    "Tiêu đề",
    "Trạng thái",
    "Độ ưu tiên",
    "Hạn chót",
    "Thẻ",
    "Ngày tạo",
    "Hoàn thành lúc",
  ];

  const rows = tasks.map((t) => [
    t.title,
    t.status === "completed" ? "Đã xong" : "Đang làm",
    PriorityConfig[t.priority]?.label || "Trung bình",
    formatDateIso(t.dueAt),
    (t.tags || []).join("; "),
    formatDateIso(t.createdAt),
    formatDateIso(t.completedAt),
  ]);

  const csvBody = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(","))
    .join("\r\n");

  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    `\uFEFF${csvBody}`,
    `todox-tasks-${dateStamp}.csv`,
    "text/csv;charset=utf-8;"
  );
}

export function exportTasksToJSON(tasks) {
  const serialized = tasks.map((t) => ({
    id: t._id,
    title: t.title,
    status: t.status,
    priority: t.priority,
    dueAt: formatDateIso(t.dueAt) || null,
    tags: t.tags || [],
    order: t.order,
    createdAt: formatDateIso(t.createdAt),
    completedAt: formatDateIso(t.completedAt) || null,
  }));

  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    JSON.stringify(serialized, null, 2),
    `todox-tasks-${dateStamp}.json`,
    "application/json;charset=utf-8;"
  );
}
