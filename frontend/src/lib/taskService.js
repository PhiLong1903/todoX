import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import {
  MAX_TAG_LENGTH,
  MAX_TAGS_COUNT,
  MAX_TITLE_LENGTH,
} from "@/lib/data";

const VALID_PRIORITIES = new Set(["high", "medium", "low"]);

export function sanitizeTitle(raw) {
  return String(raw ?? "")
    .trim()
    .slice(0, MAX_TITLE_LENGTH);
}

export function sanitizePriority(raw) {
  return VALID_PRIORITIES.has(raw) ? raw : "medium";
}

export function sanitizeTags(tagsInput) {
  const list = Array.isArray(tagsInput)
    ? tagsInput
    : String(tagsInput ?? "")
        .split(",")
        .map((t) => t.trim());

  const unique = [];
  for (const rawTag of list) {
    const clean = String(rawTag ?? "")
      .replace(/^#/, "")
      .trim()
      .slice(0, MAX_TAG_LENGTH);
    if (clean && !unique.includes(clean)) {
      unique.push(clean);
      if (unique.length >= MAX_TAGS_COUNT) break;
    }
  }
  return unique;
}

export function toDateValue(tsOrIso) {
  if (!tsOrIso) return null;
  if (typeof tsOrIso?.toDate === "function") return tsOrIso.toDate();
  const d = new Date(tsOrIso);
  return Number.isNaN(d.getTime()) ? null : d;
}

function normalizeTaskDoc(docSnap) {
  const data = docSnap.data();
  return {
    _id: docSnap.id,
    ownerId: data.ownerId,
    title: data.title || "",
    status: data.status === "completed" ? "completed" : "active",
    priority: sanitizePriority(data.priority),
    tags: Array.isArray(data.tags) ? data.tags : [],
    order: typeof data.order === "number" ? data.order : 0,
    dueAt: toDateValue(data.dueAt),
    completedAt: toDateValue(data.completedAt),
    createdAt: toDateValue(data.createdAt) || new Date(),
    updatedAt: toDateValue(data.updatedAt) || new Date(),
  };
}

export function subscribeUserTasks(uid, onData, onError) {
  if (!uid) return () => {};
  const tasksPath = `users/${uid}/tasks`;
  const q = query(
    collection(db, tasksPath),
    where("ownerId", "==", uid),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map(normalizeTaskDoc);
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, tasksPath);
    }
  );
}

export async function createTaskRecord(
  uid,
  { title, priority = "medium", dueAt = null, tags = [], order = 0 }
) {
  const cleanTitle = sanitizeTitle(title);
  if (!cleanTitle) {
    throw new Error("Nội dung công việc không được để trống.");
  }

  const taskId = crypto.randomUUID();
  const taskPath = `users/${uid}/tasks/${taskId}`;
  const dueDateObj = dueAt ? new Date(dueAt) : null;
  const validDueAt =
    dueDateObj && !Number.isNaN(dueDateObj.getTime())
      ? Timestamp.fromDate(dueDateObj)
      : null;

  const payload = {
    ownerId: uid,
    title: cleanTitle,
    status: "active",
    priority: sanitizePriority(priority),
    tags: sanitizeTags(tags),
    order: Number.isFinite(Number(order)) ? Number(order) : 0,
    dueAt: validDueAt,
    completedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "users", uid, "tasks", taskId), payload);
    return taskId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, taskPath);
  }
}

export async function toggleTaskStatusRecord(uid, task) {
  const taskPath = `users/${uid}/tasks/${task._id}`;
  const isCompleting = task.status === "active";

  const payload = isCompleting
    ? {
        status: "completed",
        completedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    : {
        status: "active",
        completedAt: null,
        updatedAt: serverTimestamp(),
      };

  try {
    await updateDoc(doc(db, "users", uid, "tasks", task._id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, taskPath);
  }
}

export async function updateTaskDetailsRecord(
  uid,
  taskId,
  { title, priority, dueAt, tags }
) {
  const cleanTitle = sanitizeTitle(title);
  if (!cleanTitle) {
    throw new Error("Nội dung công việc không được để trống.");
  }

  const dueDateObj = dueAt ? new Date(dueAt) : null;
  const validDueAt =
    dueDateObj && !Number.isNaN(dueDateObj.getTime())
      ? Timestamp.fromDate(dueDateObj)
      : null;

  const taskPath = `users/${uid}/tasks/${taskId}`;
  const payload = {
    title: cleanTitle,
    priority: sanitizePriority(priority),
    dueAt: validDueAt,
    tags: sanitizeTags(tags),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, "users", uid, "tasks", taskId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, taskPath);
  }
}

export async function reorderTasksBatch(uid, updates) {
  if (!uid || !Array.isArray(updates) || updates.length === 0) return;
  const tasksPath = `users/${uid}/tasks`;
  const batch = writeBatch(db);

  for (const item of updates) {
    const ref = doc(db, "users", uid, "tasks", item.id);
    batch.update(ref, {
      order: item.order,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, tasksPath);
  }
}

export async function deleteTaskRecord(uid, taskId) {
  const taskPath = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "tasks", taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, taskPath);
  }
}

export async function loadUserPreferences(uid) {
  if (!uid) return null;
  const prefPath = `users/${uid}/preferences/settings`;
  try {
    const snap = await getDoc(doc(db, "users", uid, "preferences", "settings"));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      theme: data.theme === "light" ? "light" : "dark",
      notificationsEnabled: Boolean(data.notificationsEnabled),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, prefPath);
  }
}

export async function saveUserPreferences(uid, { theme, notificationsEnabled }) {
  if (!uid) return;
  const prefPath = `users/${uid}/preferences/settings`;
  const payload = {
    ownerId: uid,
    theme: theme === "light" ? "light" : "dark",
    notificationsEnabled: Boolean(notificationsEnabled),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "users", uid, "preferences", "settings"), payload, {
      merge: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, prefPath);
  }
}
