import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import AddTask from "@/components/AddTask";
import AuthLanding from "@/components/AuthLanding";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import KeyboardShortcutsDialog from "@/components/KeyboardShortcutsDialog";
import StatsAndFilters from "@/components/StatsAndFilters";
import TaskList from "@/components/TaskList";
import TaskListPagination from "@/components/TaskListPagination";
import WorkspaceToolbar from "@/components/WorkspaceToolbar";
import { useAuth } from "@/contexts/AuthContext";
import {
  isTaskDueSoon,
  isTaskOverdue,
  useDeadlineReminders,
} from "@/hooks/useDeadlineReminders";
import { PriorityConfig, visibleTaskLimit } from "@/lib/data";
import { exportTasksToCSV, exportTasksToJSON } from "@/lib/exportTasks";
import {
  createTaskRecord,
  deleteTaskRecord,
  loadUserPreferences,
  reorderTasksBatch,
  saveUserPreferences,
  subscribeUserTasks,
  toggleTaskStatusRecord,
  updateTaskDetailsRecord,
} from "@/lib/taskService";

function getInitialTheme() {
  try {
    return localStorage.getItem("todox-theme") === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function getDateBoundary(dateQuery) {
  const now = new Date();
  switch (dateQuery) {
    case "today":
      return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    case "week": {
      const mondayDate =
        now.getDate() - (now.getDay() - 1) - (now.getDay() === 0 ? 7 : 0);
      return new Date(now.getFullYear(), now.getMonth(), mondayDate);
    }
    case "month":
      return new Date(now.getFullYear(), now.getMonth(), 1);
    case "all":
    default:
      return null;
  }
}

const HomePage = () => {
  const { user, authReady, signingIn, signInWithGoogle, signOutUser } =
    useAuth();

  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [fatalError, setFatalError] = useState(null);

  const [theme, setTheme] = useState(getInitialTheme);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  const [activeNavView, setActiveNavView] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [dateQuery, setDateQuery] = useState("all");
  const [sortBy, setSortBy] = useState("manual");
  const [page, setPage] = useState(1);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const addTaskInputRef = useRef(null);
  const searchInputRef = useRef(null);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem("todox-theme", theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    if (!authReady || !user?.uid) {
      return;
    }

    let cancelled = false;
    loadUserPreferences(user.uid)
      .then((prefs) => {
        if (cancelled || !prefs) return;
        setTheme(prefs.theme);
        setNotificationsEnabled(prefs.notificationsEnabled);
      })
      .catch((err) => {
        console.error("Load preferences failed:", err);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid]);

  useEffect(() => {
    if (!authReady || !user?.uid) {
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoadingTasks(true);
    const unsubscribe = subscribeUserTasks(
      user.uid,
      (loadedTasks) => {
        setTasks(loadedTasks);
        setLoadingTasks(false);
      },
      (err) => {
        setLoadingTasks(false);
        setFatalError(err);
      }
    );

    return () => unsubscribe();
  }, [authReady, user?.uid]);

  const { overdueTasks, dueSoonTasks, nowMs } = useDeadlineReminders(
    tasks,
    notificationsEnabled
  );

  const handleToggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    if (user?.uid) {
      saveUserPreferences(user.uid, {
        theme: nextTheme,
        notificationsEnabled,
      }).catch((err) => console.error("Save theme pref failed:", err));
    }
  };

  const handleToggleNotifications = async () => {
    const nextValue = !notificationsEnabled;
    if (nextValue && typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") {
          toast.info("Trình duyệt chưa cấp quyền thông báo. Nhắc hẹn vẫn hiển thị trong ứng dụng.");
        }
      } else if (Notification.permission === "denied") {
        toast.info("Quyền thông báo trình duyệt đang bị tắt; nhắc hẹn sẽ hiển thị trong ứng dụng.");
      }
    }

    setNotificationsEnabled(nextValue);
    toast.success(
      nextValue ? "Đã bật nhắc nhở hạn chót." : "Đã tắt nhắc nhở hạn chót."
    );
    if (user?.uid) {
      saveUserPreferences(user.uid, {
        theme,
        notificationsEnabled: nextValue,
      }).catch((err) => console.error("Save notification pref failed:", err));
    }
  };

  useEffect(() => {
    if (!user) return;

    const handleKeyDown = (event) => {
      const target = event.target;
      const isTyping =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (event.key === "Escape") {
        if (shortcutsOpen) setShortcutsOpen(false);
        return;
      }

      if (isTyping) return;

      if (event.key === "/") {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        addTaskInputRef.current?.focus();
      } else if (event.key === "1") {
        setFilter("all");
        setPage(1);
      } else if (event.key === "2") {
        setFilter("active");
        setPage(1);
      } else if (event.key === "3") {
        setFilter("completed");
        setPage(1);
      } else if (event.key.toLowerCase() === "t") {
        event.preventDefault();
        const nextTheme = theme === "dark" ? "light" : "dark";
        setTheme(nextTheme);
        if (user?.uid) {
          saveUserPreferences(user.uid, {
            theme: nextTheme,
            notificationsEnabled,
          }).catch(() => {});
        }
      } else if (event.key === "?") {
        event.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [user, shortcutsOpen, theme, notificationsEnabled]);

  const availableTags = useMemo(() => {
    const tagSet = new Set();
    for (const t of tasks) {
      for (const tag of t.tags || []) {
        tagSet.add(tag);
      }
    }
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  }, [tasks]);

  const activeCount = useMemo(
    () => tasks.filter((t) => t.status === "active").length,
    [tasks]
  );

  const completeCount = useMemo(
    () => tasks.filter((t) => t.status === "completed").length,
    [tasks]
  );

  const filteredAndSortedTasks = useMemo(() => {
    const dateStart = getDateBoundary(dateQuery);
    const queryLower = searchQuery.trim().toLowerCase();

    const filtered = tasks.filter((task) => {
      if (activeNavView === "overdue" && !isTaskOverdue(task, nowMs)) {
        return false;
      }
      if (activeNavView === "upcoming") {
        const isFutureActive =
          task.status === "active" &&
          task.dueAt &&
          new Date(task.dueAt).getTime() >= nowMs;
        if (!isFutureActive && !isTaskDueSoon(task, nowMs)) {
          return false;
        }
      }

      if (filter === "active" && task.status !== "active") return false;
      if (filter === "completed" && task.status !== "completed") return false;
      if (priorityFilter !== "all" && task.priority !== priorityFilter) {
        return false;
      }
      if (tagFilter !== "all" && !(task.tags || []).includes(tagFilter)) {
        return false;
      }
      if (dateStart && new Date(task.createdAt) < dateStart) {
        return false;
      }
      if (queryLower) {
        const inTitle = task.title.toLowerCase().includes(queryLower);
        const inTags = (task.tags || []).some((tg) =>
          tg.toLowerCase().includes(queryLower.replace(/^#/, ""))
        );
        if (!inTitle && !inTags) return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === "dueAt") {
        if (!a.dueAt && !b.dueAt) return a.order - b.order;
        if (!a.dueAt) return 1;
        if (!b.dueAt) return -1;
        return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
      }
      if (sortBy === "priority") {
        const weightDiff =
          (PriorityConfig[b.priority]?.weight || 0) -
          (PriorityConfig[a.priority]?.weight || 0);
        if (weightDiff !== 0) return weightDiff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === "newest") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (a.order !== b.order) return a.order - b.order;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return sorted;
  }, [
    tasks,
    activeNavView,
    filter,
    priorityFilter,
    tagFilter,
    dateQuery,
    searchQuery,
    sortBy,
    nowMs,
  ]);

  const hasActiveFilters =
    activeNavView !== "all" ||
    searchQuery.trim() !== "" ||
    filter !== "all" ||
    priorityFilter !== "all" ||
    tagFilter !== "all" ||
    dateQuery !== "all";

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedTasks.length / visibleTaskLimit)
  );
  const safePage = Math.min(page, totalPages);
  const visibleTasks = filteredAndSortedTasks.slice(
    (safePage - 1) * visibleTaskLimit,
    safePage * visibleTaskLimit
  );

  const handleSelectNavView = (view) => {
    setActiveNavView(view);
    if (view === "today") {
      setDateQuery("today");
      setFilter("all");
    } else if (view === "upcoming" || view === "overdue") {
      setDateQuery("all");
      setFilter("active");
    } else {
      setDateQuery("all");
    }
    setPage(1);
  };

  const handleResetFilters = () => {
    setActiveNavView("all");
    setSearchQuery("");
    setFilter("all");
    setPriorityFilter("all");
    setTagFilter("all");
    setDateQuery("all");
    setPage(1);
  };

  const handleCreateTask = async ({ title, priority, dueAt, tags }) => {
    if (!user?.uid) return;
    const minOrder =
      tasks.length > 0 ? Math.min(...tasks.map((t) => t.order || 0)) : 1;
    await createTaskRecord(user.uid, {
      title,
      priority,
      dueAt,
      tags,
      order: minOrder - 1,
    });
    toast.success(`Đã thêm công việc "${title}"`);
  };

  const handleToggleStatus = async (task) => {
    if (!user?.uid) return;
    try {
      await toggleTaskStatusRecord(user.uid, task);
      toast.success(
        task.status === "active"
          ? `Đã hoàn thành "${task.title}"`
          : `Đã mở lại "${task.title}"`
      );
    } catch (error) {
      console.error("Toggle status failed:", error);
      toast.error("Không thể cập nhật trạng thái công việc.");
    }
  };

  const handleUpdateDetails = async (taskId, details) => {
    if (!user?.uid) return;
    const existing = tasks.find((t) => t._id === taskId);
    if (existing) {
      const existingDue = existing.dueAt
        ? new Date(existing.dueAt).getTime()
        : null;
      const nextDue = details.dueAt ? new Date(details.dueAt).getTime() : null;
      const sameTags =
        JSON.stringify(existing.tags || []) ===
        JSON.stringify(details.tags || []);
      if (
        existing.title === details.title &&
        existing.priority === details.priority &&
        existingDue === nextDue &&
        sameTags
      ) {
        return;
      }
    }
    await updateTaskDetailsRecord(user.uid, taskId, details);
    toast.success("Đã cập nhật công việc.");
  };

  const handleDeleteTask = async (taskId) => {
    if (!user?.uid) return;
    try {
      await deleteTaskRecord(user.uid, taskId);
      toast.success("Đã xóa công việc.");
    } catch (error) {
      console.error("Delete task failed:", error);
      toast.error("Không thể xóa công việc.");
    }
  };

  const handleReorderTasks = async (sourceId, targetId) => {
    if (!user?.uid || sourceId === targetId) return;

    const orderedAll = [...tasks].sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const fromIndex = orderedAll.findIndex((t) => t._id === sourceId);
    const toIndex = orderedAll.findIndex((t) => t._id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const reordered = [...orderedAll];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    const updates = [];
    const nextTasks = reordered.map((item, idx) => {
      if (item.order !== idx) {
        updates.push({ id: item._id, order: idx });
        return { ...item, order: idx };
      }
      return item;
    });

    if (updates.length === 0) return;

    setTasks(nextTasks);
    try {
      await reorderTasksBatch(user.uid, updates);
    } catch (error) {
      console.error("Reorder batch failed:", error);
      toast.error("Không thể lưu thứ tự mới.");
    }
  };

  const handleMoveRelative = (taskId, delta) => {
    const idx = visibleTasks.findIndex((t) => t._id === taskId);
    if (idx === -1) return;
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= visibleTasks.length) return;
    handleReorderTasks(taskId, visibleTasks[targetIdx]._id);
  };

  const handleExportCsv = () => {
    if (filteredAndSortedTasks.length === 0) return;
    exportTasksToCSV(filteredAndSortedTasks);
    toast.success(`Đã xuất ${filteredAndSortedTasks.length} công việc ra CSV.`);
  };

  const handleExportJson = () => {
    if (filteredAndSortedTasks.length === 0) return;
    exportTasksToJSON(filteredAndSortedTasks);
    toast.success(`Đã xuất ${filteredAndSortedTasks.length} công việc ra JSON.`);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-3">
          <div className="h-6 w-28 rounded bg-secondary animate-pulse mx-auto" />
          <div className="h-24 rounded-xl border border-border bg-card animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthLanding
        onSignIn={signInWithGoogle}
        signingIn={signingIn}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header
        user={user}
        activeNavView={activeNavView}
        onSelectNavView={handleSelectNavView}
        onSignOut={() => {
          setTasks([]);
          signOutUser();
        }}
      />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <WorkspaceToolbar
          overdueCount={overdueTasks.length}
          dueSoonCount={dueSoonTasks.length}
          onJumpToDeadlineView={handleSelectNavView}
          notificationsEnabled={notificationsEnabled}
          onToggleNotifications={handleToggleNotifications}
          onExportCsv={handleExportCsv}
          onExportJson={handleExportJson}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          totalExportCount={filteredAndSortedTasks.length}
        />

        <AddTask
          onCreateTask={handleCreateTask}
          inputRef={addTaskInputRef}
          availableTags={availableTags}
        />

        <StatsAndFilters
          activeTasksCount={activeCount}
          completedTasksCount={completeCount}
          overdueTasksCount={overdueTasks.length}
          searchQuery={searchQuery}
          setSearchQuery={(v) => {
            setSearchQuery(v);
            setPage(1);
          }}
          searchInputRef={searchInputRef}
          filter={filter}
          setFilter={(v) => {
            setFilter(v);
            setPage(1);
          }}
          priorityFilter={priorityFilter}
          setPriorityFilter={(v) => {
            setPriorityFilter(v);
            setPage(1);
          }}
          tagFilter={tagFilter}
          setTagFilter={(v) => {
            setTagFilter(v);
            setPage(1);
          }}
          availableTags={availableTags}
          dateQuery={dateQuery}
          setDateQuery={(v) => {
            setDateQuery(v);
            setActiveNavView(v === "today" ? "today" : "all");
            setPage(1);
          }}
          sortBy={sortBy}
          setSortBy={(v) => {
            setSortBy(v);
            setPage(1);
          }}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
        />

        <TaskList
          tasks={visibleTasks}
          nowMs={nowMs}
          loading={loadingTasks}
          filter={filter}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
          onFocusAddTask={() => addTaskInputRef.current?.focus()}
          canReorder={sortBy === "manual"}
          onReorderTasks={handleReorderTasks}
          onMoveRelative={handleMoveRelative}
          onToggleStatus={handleToggleStatus}
          onUpdateDetails={handleUpdateDetails}
          onDeleteTask={handleDeleteTask}
          onTagClick={(tag) => {
            setTagFilter(tag);
            setPage(1);
          }}
        />

        <TaskListPagination
          handleNext={() => setPage((p) => Math.min(totalPages, p + 1))}
          handlePrev={() => setPage((p) => Math.max(1, p - 1))}
          handlePageChange={(newPage) => setPage(newPage)}
          page={safePage}
          totalPages={totalPages}
        />

        <Footer
          activeTasksCount={activeCount}
          completedTasksCount={completeCount}
        />
      </main>

      <KeyboardShortcutsDialog
        open={shortcutsOpen}
        onOpenChange={setShortcutsOpen}
      />
    </div>
  );
};

export default HomePage;
