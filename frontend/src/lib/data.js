export const MAX_TITLE_LENGTH = 200;
export const MAX_TAGS_COUNT = 5;
export const MAX_TAG_LENGTH = 24;

export const FilterType = {
  all: "Tất cả",
  active: "Đang làm",
  completed: "Đã xong",
};

export const PriorityConfig = {
  high: { label: "Cao", weight: 3 },
  medium: { label: "Trung bình", weight: 2 },
  low: { label: "Thấp", weight: 1 },
};

export const DateOptions = [
  { value: "all", label: "Mọi thời gian" },
  { value: "today", label: "Hôm nay" },
  { value: "week", label: "Tuần này" },
  { value: "month", label: "Tháng này" },
];

export const SortOptions = [
  { value: "manual", label: "Thứ tự tùy chỉnh (Kéo thả)" },
  { value: "dueAt", label: "Hạn chót gần nhất" },
  { value: "priority", label: "Độ ưu tiên cao nhất" },
  { value: "newest", label: "Mới tạo nhất" },
];

export const TopNavViews = [
  { value: "all", label: "Tất cả" },
  { value: "today", label: "Hôm nay" },
  { value: "upcoming", label: "Sắp tới" },
  { value: "overdue", label: "Quá hạn" },
];

export const visibleTaskLimit = 8;
