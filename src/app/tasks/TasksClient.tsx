"use client";

import { useState } from "react";
import { createTask, toggleTask, deleteTask } from "./actions";

type Task = {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
  contactName: string | null;
  dealTitle: string | null;
};

type Contact = { id: string; name: string };
type Deal = { id: string; title: string };

function startOfDay(d: Date) {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function groupTasks(tasks: Task[]) {
  const today = startOfDay(new Date());
  const overdue: Task[] = [];
  const dueToday: Task[] = [];
  const upcoming: Task[] = [];
  const done: Task[] = [];

  for (const t of tasks) {
    if (t.completed) {
      done.push(t);
      continue;
    }
    const due = startOfDay(new Date(t.dueDate));
    if (due.getTime() < today.getTime()) overdue.push(t);
    else if (due.getTime() === today.getTime()) dueToday.push(t);
    else upcoming.push(t);
  }

  return { overdue, dueToday, upcoming, done };
}

export default function TasksClient({
  initialTasks,
  contacts,
  deals,
}: {
  initialTasks: Task[];
  contacts: Contact[];
  deals: Deal[];
}) {
  const [tasks, setTasks] = useState(initialTasks);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setError(null);
    const result = await createTask(formData);

    if (result?.error) {
      setError(result.error);
      return;
    }

    const title = formData.get("title") as string;
    const dueDate = formData.get("dueDate") as string;
    const contactId = (formData.get("contactId") as string) || "";
    const dealId = (formData.get("dealId") as string) || "";
    const contactName = contacts.find((c) => c.id === contactId)?.name ?? null;
    const dealTitle = deals.find((d) => d.id === dealId)?.title ?? null;

    setTasks((prev) => [
      {
        id: `temp-${Date.now()}`,
        title,
        dueDate: new Date(dueDate).toISOString(),
        completed: false,
        contactName,
        dealTitle,
      },
      ...prev,
    ]);
    setShowForm(false);
  }

  function handleToggle(id: string, completed: boolean) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed } : t))
    );
    toggleTask(id, completed);
  }

  function handleDelete(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    deleteTask(id);
  }

  const { overdue, dueToday, upcoming, done } = groupTasks(tasks);

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button
          onClick={() => setShowForm((s) => !s)}
          className="rounded-md bg-[#6366f1] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#818cf8]"
        >
          + Add task
        </button>
      </div>

      {showForm && (
        <div className="mb-6 rounded-xl border border-[#262626] bg-[#161616] p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">Add task</h2>
          <form action={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#ededed]">
                  Title
                </label>
                <input
                  name="title"
                  required
                  className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                  placeholder="Follow up call"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#ededed]">
                  Due date
                </label>
                <input
                  name="dueDate"
                  type="date"
                  required
                  className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#ededed]">
                  Contact (optional)
                </label>
                <select
                  name="contactId"
                  defaultValue=""
                  className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                >
                  <option value="">None</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#ededed]">
                  Deal (optional)
                </label>
                <select
                  name="dealId"
                  defaultValue=""
                  className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                >
                  <option value="">None</option>
                  {deals.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <p className="rounded-md border border-[#3a1f1f] bg-[#1f1414] px-3 py-2 text-sm text-[#f87171]">
                {error}
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-md bg-[#6366f1] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#818cf8]"
              >
                Add task
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-md border border-[#262626] bg-[#161616] px-4 py-2 text-sm font-medium text-[#ededed] transition-colors hover:bg-[#1c1c1c]"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {tasks.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#262626] bg-[#161616] p-8 text-center text-sm text-[#8b8b8b]">
          No tasks yet. Add a follow-up reminder to get started.
        </div>
      ) : (
        <div className="space-y-6">
          <TaskGroup
            label="Overdue"
            color="#f87171"
            tasks={overdue}
            onToggle={handleToggle}
            onDelete={handleDelete}
          />
          <TaskGroup
            label="Due today"
            color="#fbbf24"
            tasks={dueToday}
            onToggle={handleToggle}
            onDelete={handleDelete}
          />
          <TaskGroup
            label="Upcoming"
            color="#60a5fa"
            tasks={upcoming}
            onToggle={handleToggle}
            onDelete={handleDelete}
          />
          <TaskGroup
            label="Completed"
            color="#34d399"
            tasks={done}
            onToggle={handleToggle}
            onDelete={handleDelete}
          />
        </div>
      )}
    </div>
  );
}

function TaskGroup({
  label,
  color,
  tasks,
  onToggle,
  onDelete,
}: {
  label: string;
  color: string;
  tasks: Task[];
  onToggle: (id: string, completed: boolean) => void;
  onDelete: (id: string) => void;
}) {
  if (tasks.length === 0) return null;

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <span
          className="inline-block h-2 w-2 rounded-full"
          style={{ backgroundColor: color }}
        />
        <span className="text-xs font-medium uppercase tracking-wide text-[#8b8b8b]">
          {label} · {tasks.length}
        </span>
      </div>
      <div className="overflow-hidden rounded-lg border border-[#262626]">
        {tasks.map((task, i) => (
          <div
            key={task.id}
            className={`flex items-center justify-between bg-[#161616] px-4 py-3 ${
              i !== tasks.length - 1 ? "border-b border-[#262626]" : ""
            }`}
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={task.completed}
                onChange={(e) => onToggle(task.id, e.target.checked)}
                className="h-4 w-4 rounded border-[#262626] accent-[#6366f1]"
              />
              <div>
                <p
                  className={`text-sm font-medium ${
                    task.completed
                      ? "text-[#8b8b8b] line-through"
                      : "text-white"
                  }`}
                >
                  {task.title}
                </p>
                <p className="text-xs text-[#8b8b8b]">
                  {new Date(task.dueDate).toLocaleDateString()}
                  {task.contactName ? ` · ${task.contactName}` : ""}
                  {task.dealTitle ? ` · ${task.dealTitle}` : ""}
                </p>
              </div>
            </div>
            <button
              onClick={() => onDelete(task.id)}
              className="text-xs font-medium text-[#f87171] hover:text-[#fca5a5]"
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}