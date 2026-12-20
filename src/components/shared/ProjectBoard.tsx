"use client";

import { useEffect, useState, FormEvent, DragEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import {
  Plus,
  Lock,
  GripVertical,
  Trash2,
  Loader2,
  ChevronDown,
  User,
  ShieldCheck,
  AlertCircle,
  Clock,
  Sparkles,
  CheckCircle2,
  Layers,
  Eye,
  Flame,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { SideDrawer } from "@/components/admin/SideDrawer";
import type {
  ProjectTask,
  TaskStatus,
  TaskPriority,
  TaskTag,
} from "@/types/admin";

interface ColumnConfig {
  id: TaskStatus;
  label: string;
  emptyHint: string;
  dotClass: string;
  badgeClass: string;
}

const EASE = [0.22, 1, 0.36, 1] as const;

export const BOARD_COLUMNS: ColumnConfig[] = [
  {
    id: "raised-by-client",
    label: "Raised by Client",
    emptyHint: "Share requests, tweaks, or bugs",
    dotClass: "bg-[#ee4412]",
    badgeClass: "bg-[#ffece4] text-[#c73509] border border-[#f8c9b8]",
  },
  {
    id: "todo",
    label: "To Do",
    emptyHint: "Queued up for upcoming sprint",
    dotClass: "bg-[#6b635b]",
    badgeClass: "bg-[#efe9df] text-[#14110f] border border-[#dfd7cb]",
  },
  {
    id: "in-progress",
    label: "In Progress",
    emptyHint: "Actively being engineered",
    dotClass: "bg-blue-600",
    badgeClass: "bg-blue-50 text-blue-700 border border-blue-200",
  },
  {
    id: "in-review",
    label: "In Review",
    emptyHint: "In QA & staging verification",
    dotClass: "bg-amber-500",
    badgeClass: "bg-amber-50 text-amber-800 border border-amber-200",
  },
  {
    id: "done",
    label: "Done",
    emptyHint: "Completed & shipped",
    dotClass: "bg-emerald-600",
    badgeClass: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  },
];

const PRIORITY_META: Record<
  TaskPriority,
  { label: string; className: string }
> = {
  low: {
    label: "Low",
    className: "bg-[#f3ede4] text-[#6b635b]",
  },
  medium: {
    label: "Medium",
    className: "bg-amber-50 text-amber-800 border border-amber-200/70",
  },
  high: {
    label: "High",
    className: "bg-rose-50 text-rose-700 border border-rose-200/70",
  },
};

const TAG_OPTIONS: TaskTag[] = [
  "Feature",
  "Bug",
  "Design",
  "Content",
  "Update",
  "General",
];

function formatDate(d: Date | null): string {
  if (!d) return "Just now";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

export interface ProjectBoardProps {
  projectId: string;
  projectTitle: string;
  clientUid: string;
  role: "admin" | "client";
  currentUserUid: string;
  currentUserName: string;
  /** Increment this number from parent header button to trigger create drawer */
  createTrigger?: number;
  /** Hide internal toolbar when parent renders action button in its own top bar */
  compact?: boolean;
  /** Minimum column height CSS class */
  columnHeightClass?: string;
  onStatsChange?: (stats: {
    total: number;
    raised: number;
    done: number;
  }) => void;
}

export function ProjectBoard({
  projectId,
  projectTitle,
  clientUid,
  role,
  currentUserUid,
  currentUserName,
  createTrigger,
  compact = false,
  columnHeightClass = "min-h-[420px]",
  onStatsChange,
}: ProjectBoardProps) {
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [boardError, setBoardError] = useState("");
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  // Drawer state (create / view / edit)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTask, setActiveTask] = useState<ProjectTask | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("raised-by-client");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [tag, setTag] = useState<TaskTag>("Feature");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const isAdmin = role === "admin";
  const subKey = `${projectId}:${clientUid}`;
  const loading = Boolean(db && loadedKey !== subKey);

  // Allow parent header bar button to open the create drawer cleanly (adjusting state on prop change)
  const [lastTrigger, setLastTrigger] = useState(createTrigger ?? 0);
  if (createTrigger && createTrigger !== lastTrigger) {
    setLastTrigger(createTrigger);
    setActiveTask(null);
    setTitle("");
    setDescription("");
    setStatus("raised-by-client");
    setPriority("medium");
    setTag("Feature");
    setFormError("");
    setDrawerOpen(true);
  }

  useEffect(() => {
    if (!db || !projectId || !clientUid) return;

    const q = query(
      collection(db, "projectTasks"),
      where("projectId", "==", projectId),
      where("clientUid", "==", clientUid)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows: ProjectTask[] = snap.docs.map((d) => {
          const data = d.data();
          const createdTs = data.createdAt as Timestamp | undefined;
          const updatedTs = data.updatedAt as Timestamp | undefined;
          return {
            id: d.id,
            projectId: String(data.projectId ?? ""),
            clientUid: String(data.clientUid ?? ""),
            title: String(data.title ?? ""),
            description: String(data.description ?? ""),
            status: (data.status as TaskStatus) || "raised-by-client",
            priority: (data.priority as TaskPriority) || "medium",
            tag: (data.tag as TaskTag) || "General",
            createdByRole: data.createdByRole === "admin" ? "admin" : "client",
            createdByName: String(data.createdByName ?? "User"),
            createdByUid: String(data.createdByUid ?? ""),
            createdAt: createdTs?.toDate ? createdTs.toDate() : null,
            updatedAt: updatedTs?.toDate ? updatedTs.toDate() : null,
          };
        });

        rows.sort(
          (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
        );
        setTasks(rows);
        setBoardError("");
        setLoadedKey(subKey);
        onStatsChange?.({
          total: rows.length,
          raised: rows.filter((t) => t.status === "raised-by-client").length,
          done: rows.filter((t) => t.status === "done").length,
        });
      },
      (err) => {
        setBoardError(
          err.message.includes("permissions")
            ? isAdmin
              ? "Publish the updated security rules from Admin → Settings to enable Task Board."
              : "Task board is being activated for your workspace."
            : "Could not load tasks right now."
        );
        setLoadedKey(subKey);
      }
    );

    return () => unsub();
  }, [projectId, clientUid, subKey, isAdmin, onStatsChange]);

  function canEditTask(task: ProjectTask): boolean {
    if (isAdmin) return true;
    return (
      task.createdByRole === "client" &&
      task.status === "raised-by-client" &&
      task.clientUid === currentUserUid
    );
  }

  function openCreateDrawer(defaultCol: TaskStatus = "raised-by-client") {
    setActiveTask(null);
    setTitle("");
    setDescription("");
    setStatus(isAdmin ? defaultCol : "raised-by-client");
    setPriority("medium");
    setTag("Feature");
    setFormError("");
    setDrawerOpen(true);
  }

  function openTaskDrawer(task: ProjectTask) {
    setActiveTask(task);
    setTitle(task.title);
    setDescription(task.description);
    setStatus(task.status);
    setPriority(task.priority);
    setTag(task.tag);
    setFormError("");
    setDrawerOpen(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!db) return;
    if (!title.trim()) {
      setFormError("Please enter a task title.");
      return;
    }

    setSaving(true);
    setFormError("");

    try {
      if (activeTask) {
        if (!canEditTask(activeTask)) {
          setFormError("This task is now locked by the team and cannot be edited.");
          setSaving(false);
          return;
        }
        await updateDoc(doc(db, "projectTasks", activeTask.id), {
          title: title.trim(),
          description: description.trim(),
          status: isAdmin ? status : "raised-by-client",
          priority,
          tag,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, "projectTasks"), {
          projectId,
          clientUid,
          title: title.trim(),
          description: description.trim(),
          status: isAdmin ? status : "raised-by-client",
          priority,
          tag,
          createdByRole: role,
          createdByName: currentUserName,
          createdByUid: currentUserUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setDrawerOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save task."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteTask(task: ProjectTask) {
    if (!db || !canEditTask(task)) return;
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    await deleteDoc(doc(db, "projectTasks", task.id));
    setDrawerOpen(false);
  }

  async function handleQuickStatusMove(task: ProjectTask, nextStatus: TaskStatus) {
    if (!db || !isAdmin || task.status === nextStatus) return;
    await updateDoc(doc(db, "projectTasks", task.id), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  }

  function handleDragStart(e: DragEvent<HTMLDivElement>, task: ProjectTask) {
    if (!isAdmin) return;
    setDraggedTaskId(task.id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", task.id);
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>, colId: TaskStatus) {
    if (!isAdmin) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverCol !== colId) setDragOverCol(colId);
  }

  async function handleDrop(e: DragEvent<HTMLDivElement>, colId: TaskStatus) {
    if (!isAdmin) return;
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || draggedTaskId;
    setDragOverCol(null);
    setDraggedTaskId(null);
    if (!id) return;
    const task = tasks.find((t) => t.id === id);
    if (task && task.status !== colId) {
      await handleQuickStatusMove(task, colId);
    }
  }

  const raisedCount = tasks.filter(
    (t) => t.status === "raised-by-client"
  ).length;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const drawerEditable = activeTask ? canEditTask(activeTask) : true;

  return (
    <div className="space-y-3 min-w-0">
      {/* Slim Optional Toolbar */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-[#14110f]">
              {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
            </span>
            {raisedCount > 0 && (
              <span className="rounded-full bg-[#ffece4] border border-[#f8c9b8] px-2.5 py-0.5 text-[11px] font-bold text-[#c73509]">
                {raisedCount} Raised by Client
              </span>
            )}
            {doneCount > 0 && (
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                {doneCount} Done
              </span>
            )}
            <span className="hidden sm:inline text-[#9a9189]">
              •{" "}
              {isAdmin
                ? "Drag cards across columns to change status"
                : "Points stay editable while in Raised by Client"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => openCreateDrawer("raised-by-client")}
            className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-xs shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {isAdmin ? "Add Task" : "Raise a Point"}
          </button>
        </div>
      )}

      {boardError && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-800">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{boardError}</span>
        </div>
      )}

      {/* Full-Width Responsive 5-Column Trello Board */}
      <div className="overflow-x-auto pb-2">
        <div className="grid grid-flow-col auto-cols-[minmax(240px,1fr)] xl:grid-flow-row xl:grid-cols-5 xl:auto-cols-auto xl:w-full gap-3 w-max">
          {BOARD_COLUMNS.map((col, colIdx) => {
            const colTasks = tasks.filter((t) => t.status === col.id);
            const isDropTarget = isAdmin && dragOverCol === col.id;
            const showAddBtn = isAdmin || col.id === "raised-by-client";

            const EmptyColIcon =
              col.id === "raised-by-client"
                ? Sparkles
                : col.id === "in-progress"
                ? Flame
                : col.id === "in-review"
                ? Eye
                : col.id === "done"
                ? CheckCircle2
                : Layers;

            return (
              <motion.div
                key={col.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.45,
                  delay: colIdx * 0.055,
                  ease: EASE,
                }}
                onDragOver={(e) => handleDragOver(e, col.id)}
                onDragLeave={() => {
                  if (dragOverCol === col.id) setDragOverCol(null);
                }}
                onDrop={(e) => handleDrop(e, col.id)}
                className={`flex flex-col rounded-2xl border p-3 ${columnHeightClass} min-w-0 transition-colors duration-200 ${
                  isDropTarget
                    ? "bg-[#fff6f2] border-[#ee4412] ring-2 ring-[#ee4412]/15"
                    : "bg-[#f6f2eb]/80 border-[#e8e0d4]/90"
                }`}
              >
                {/* Ultra-Compact Column Header */}
                <div className="flex items-center justify-between gap-2 px-0.5 pb-3 border-b border-[#e8e0d4]/70 mb-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${col.dotClass}`}
                    />
                    <span className="text-[12.5px] font-bold tracking-tight text-[#14110f] truncate">
                      {col.label}
                    </span>
                    <span className="rounded-full bg-white/90 border border-[#e8e0d4] px-2 py-0.5 text-[10px] font-bold text-[#6b635b] shrink-0 shadow-2xs">
                      {colTasks.length}
                    </span>
                  </div>

                  {showAddBtn && (
                    <button
                      type="button"
                      onClick={() => openCreateDrawer(col.id)}
                      aria-label={`Add task to ${col.label}`}
                      className="rounded-lg p-1 text-[#6b635b] hover:bg-white hover:text-[#ee4412] hover:shadow-2xs transition-all cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Cards Stack */}
                <div className="flex-1 space-y-2.5">
                  {loading ? (
                    <div className="py-12 flex justify-center">
                      <Loader2 className="w-4 h-4 animate-spin text-[#9a9189]" />
                    </div>
                  ) : colTasks.length === 0 ? (
                    showAddBtn ? (
                      <motion.button
                        type="button"
                        whileHover={{ y: -2, scale: 1.01 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => openCreateDrawer(col.id)}
                        className="group w-full rounded-2xl border border-dashed border-[#dfd4c5] bg-white/55 hover:bg-white hover:border-[#ee4412]/55 px-3.5 py-6 text-center transition-colors shadow-[0_2px_10px_-6px_rgba(20,17,15,0.08)] cursor-pointer"
                      >
                        <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-[#ffece4] text-[#ee4412] group-hover:bg-[#ee4412] group-hover:text-white transition-colors">
                          <Plus className="w-4 h-4" />
                        </span>
                        <p className="mt-2.5 text-xs font-bold text-[#14110f] group-hover:text-[#ee4412] transition-colors">
                          {col.id === "raised-by-client" && !isAdmin
                            ? "Raise a new point"
                            : "Add task"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#9a9189]">
                          {col.emptyHint}
                        </p>
                      </motion.button>
                    ) : (
                      <div className="w-full rounded-2xl border border-dashed border-[#e5dccf]/80 bg-white/35 px-3.5 py-7 text-center">
                        <span className="mx-auto flex h-7 w-7 items-center justify-center rounded-xl bg-white/80 border border-[#ece4d8] text-[#b0a69b]">
                          <EmptyColIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                        <p className="mt-2 text-[11px] font-medium text-[#9a9189]">
                          {col.emptyHint}
                        </p>
                      </div>
                    )
                  ) : (
                    <AnimatePresence initial={false}>
                      {colTasks.map((task) => {
                        const editable = canEditTask(task);
                        const isDragging = draggedTaskId === task.id;
                        return (
                          <motion.div
                            layout
                            key={task.id}
                            initial={{ opacity: 0, y: 10, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            whileHover={{ y: -2 }}
                            transition={{ duration: 0.22, ease: EASE }}
                            draggable={isAdmin}
                            onDragStart={(e) =>
                              handleDragStart(
                                e as unknown as DragEvent<HTMLDivElement>,
                                task
                              )
                            }
                            onDragEnd={() => {
                              setDraggedTaskId(null);
                              setDragOverCol(null);
                            }}
                            onClick={() => openTaskDrawer(task)}
                            className={`group rounded-2xl bg-white border border-[#e8e0d4] hover:border-[#ee4412]/40 p-3.5 shadow-[0_2px_8px_-2px_rgba(20,17,15,0.06)] hover:shadow-[0_14px_28px_-12px_rgba(238,68,18,0.18)] transition-colors cursor-pointer ${
                              isDragging ? "opacity-40 scale-95" : ""
                            }`}
                          >
                            {/* Top Row */}
                            <div className="flex items-center justify-between gap-1.5 mb-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded-md bg-[#f3ede4] px-2 py-0.5 text-[10px] font-bold text-[#14110f]">
                                  {task.tag}
                                </span>
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                                    PRIORITY_META[task.priority]?.className ??
                                    PRIORITY_META.medium.className
                                  }`}
                                >
                                  {PRIORITY_META[task.priority]?.label ??
                                    "Medium"}
                                </span>
                              </div>

                              {isAdmin ? (
                                <GripVertical
                                  className="w-3.5 h-3.5 text-[#c9bfb0] group-hover:text-[#6b635b] shrink-0"
                                  aria-hidden="true"
                                />
                              ) : !editable ? (
                                <Lock
                                  className="w-3 h-3 text-[#9a9189] shrink-0"
                                  aria-hidden="true"
                                />
                              ) : (
                                <span className="rounded-full bg-[#ffece4] border border-[#f8c9b8] px-2 py-0.5 text-[9px] font-bold text-[#c73509]">
                                  Editable
                                </span>
                              )}
                            </div>

                            <h4 className="text-[13px] font-bold text-[#14110f] leading-snug group-hover:text-[#ee4412] transition-colors">
                              {task.title}
                            </h4>

                            {task.description && (
                              <p className="mt-1 text-[11.5px] text-[#6b635b] line-clamp-2 leading-relaxed">
                                {task.description}
                              </p>
                            )}

                            <div className="mt-3 pt-2 border-t border-[#f3ede4] flex items-center justify-between gap-2 text-[10px] text-[#9a9189]">
                              <span className="inline-flex items-center gap-1 font-semibold">
                                {task.createdByRole === "client" ? (
                                  <User className="w-2.5 h-2.5 text-[#ee4412]" />
                                ) : (
                                  <ShieldCheck className="w-2.5 h-2.5 text-[#14110f]" />
                                )}
                                <span
                                  className={
                                    task.createdByRole === "client"
                                      ? "text-[#c73509]"
                                      : "text-[#14110f]"
                                  }
                                >
                                  {task.createdByRole === "client"
                                    ? "Client"
                                    : "Antech Team"}
                                </span>
                              </span>

                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-2.5 h-2.5" />
                                {formatDate(task.createdAt)}
                              </span>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  )}

                  {/* Quick bottom Add / Raise button inside column when tasks already exist */}
                  {!loading && colTasks.length > 0 && showAddBtn && (
                    <button
                      type="button"
                      onClick={() => openCreateDrawer(col.id)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#dfd5c6] hover:border-[#ee4412]/55 hover:bg-white/80 py-2 text-[11px] font-semibold text-[#6b635b] hover:text-[#ee4412] transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      {col.id === "raised-by-client" && !isAdmin
                        ? "Raise a point"
                        : "Add task"}
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Right-Side Slide-Over Task Drawer */}
      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={
          !activeTask
            ? isAdmin
              ? "Create Project Task"
              : "Raise a Point / Task"
            : drawerEditable
            ? "Edit Task"
            : "Task Details"
        }
        subtitle={`Project: ${projectTitle}`}
        badge={
          activeTask ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  BOARD_COLUMNS.find((c) => c.id === activeTask.status)
                    ?.badgeClass
                }`}
              >
                {
                  BOARD_COLUMNS.find((c) => c.id === activeTask.status)
                    ?.label
                }
              </span>
              {!drawerEditable && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#f3ede4] border border-[#e8e0d4] px-2.5 py-0.5 text-[10px] font-semibold text-[#6b635b]">
                  <Lock className="w-2.5 h-2.5" />
                  Read-only
                </span>
              )}
            </div>
          ) : !isAdmin ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffece4] border border-[#f8c9b8] px-2.5 py-0.5 text-[10px] font-bold text-[#c73509]">
              Added under: Raised by Client
            </span>
          ) : undefined
        }
        widthClass="max-w-md"
        footer={
          drawerEditable ? (
            <div className="flex items-center justify-between gap-2.5">
              {activeTask ? (
                <button
                  type="button"
                  onClick={() => handleDeleteTask(activeTask)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 px-4 py-2 text-xs font-semibold text-rose-700 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-4 py-2 text-xs font-semibold text-[#6b635b] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="board-task-form"
                  disabled={saving}
                  className="bg-[#ee4412] hover:bg-[#d63a0b] transition-colors shadow-sm shadow-[#ee4412]/20 inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {activeTask ? "Save Changes" : isAdmin ? "Add Task" : "Submit Point"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#6b635b] inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                Managed by Antech Digital team
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-full border border-[#e8e0d4] bg-white hover:bg-[#f3ede4] px-4 py-2 text-xs font-semibold text-[#14110f] cursor-pointer"
              >
                Close
              </button>
            </div>
          )
        }
      >
        {!drawerEditable && activeTask ? (
          <div className="space-y-5">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#9a9189] mb-1">
                Title
              </div>
              <h4 className="text-base font-bold text-[#14110f]">
                {activeTask.title}
              </h4>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#f3ede4] p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#9a9189]">
                  Category
                </div>
                <div className="text-xs font-bold text-[#14110f] mt-1">
                  {activeTask.tag}
                </div>
              </div>
              <div className="rounded-2xl bg-[#f3ede4] p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#9a9189]">
                  Priority
                </div>
                <div className="text-xs font-bold text-[#14110f] mt-1">
                  {PRIORITY_META[activeTask.priority]?.label}
                </div>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#9a9189] mb-1.5">
                Description
              </div>
              <div className="rounded-2xl bg-[#fbf8f3] border border-[#e8e0d4] p-4 text-sm text-[#3f3934] leading-relaxed whitespace-pre-wrap">
                {activeTask.description || "No additional details provided."}
              </div>
            </div>

            <div className="rounded-2xl bg-[#fbf8f3] border border-[#e8e0d4] p-3.5 text-xs text-[#6b635b] flex items-center justify-between">
              <span>
                Raised by{" "}
                <strong className="text-[#14110f]">
                  {activeTask.createdByName}
                </strong>{" "}
                ({activeTask.createdByRole === "client" ? "Client" : "Antech Team"})
              </span>
              <span>{formatDate(activeTask.createdAt)}</span>
            </div>
          </div>
        ) : (
          <form id="board-task-form" onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="task-title"
                className="block text-xs font-medium text-[#6b635b] mb-1.5"
              >
                Title / Point *
              </label>
              <input
                id="task-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Add WhatsApp invoice share button"
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15"
              />
            </div>

            <div>
              <label
                htmlFor="task-desc"
                className="block text-xs font-medium text-[#6b635b] mb-1.5"
              >
                Details / Reference Notes
              </label>
              <textarea
                id="task-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add context, links, expected behavior, or feedback..."
                className="w-full rounded-xl border border-[#e8e0d4] bg-[#f3ede4] px-3.5 py-2.5 text-sm text-[#14110f] placeholder:text-[#9a9189] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="task-tag"
                  className="block text-xs font-medium text-[#6b635b] mb-1.5"
                >
                  Category
                </label>
                <div className="relative">
                  <select
                    id="task-tag"
                    value={tag}
                    onChange={(e) => setTag(e.target.value as TaskTag)}
                    className="w-full appearance-none rounded-xl border border-[#e8e0d4] bg-[#f3ede4] pl-3.5 pr-9 py-2.5 text-sm text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 cursor-pointer"
                  >
                    {TAG_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none w-4 h-4 text-[#6b635b] absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div>
                <label
                  htmlFor="task-priority"
                  className="block text-xs font-medium text-[#6b635b] mb-1.5"
                >
                  Priority
                </label>
                <div className="relative">
                  <select
                    id="task-priority"
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as TaskPriority)
                    }
                    className="w-full appearance-none rounded-xl border border-[#e8e0d4] bg-[#f3ede4] pl-3.5 pr-9 py-2.5 text-sm text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 cursor-pointer"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                  <ChevronDown className="pointer-events-none w-4 h-4 text-[#6b635b] absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            </div>

            {isAdmin && (
              <div>
                <label
                  htmlFor="task-status"
                  className="block text-xs font-medium text-[#6b635b] mb-1.5"
                >
                  Column Status
                </label>
                <div className="relative">
                  <select
                    id="task-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="w-full appearance-none rounded-xl border border-[#e8e0d4] bg-[#f3ede4] pl-3.5 pr-9 py-2.5 text-sm text-[#14110f] focus:bg-white focus:border-[#ee4412] focus:outline-none focus:ring-2 focus:ring-[#ee4412]/15 cursor-pointer"
                  >
                    {BOARD_COLUMNS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none w-4 h-4 text-[#6b635b] absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            )}

            {!isAdmin && (
              <div className="rounded-xl bg-[#fff6f2] border border-[#f4d7cb] px-3.5 py-2.5 text-xs text-[#6b635b] leading-relaxed">
                New points go into{" "}
                <strong className="text-[#c73509]">Raised by Client</strong>.
                You can edit or delete it until our team moves it to the next
                stage.
              </div>
            )}

            {formError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {formError}
              </div>
            )}
          </form>
        )}
      </SideDrawer>
    </div>
  );
}
