"use client";

import { useState, useTransition, useEffect } from "react";
import { createDeal, updateDeal, updateDealStage, deleteDeal } from "./actions";
import { useRealtime } from "@/components/RealtimeProvider";
import { exportToCsv } from "@/lib/csv";

type Deal = {
  id: string;
  title: string;
  value: string;
  stage: string;
  contactId: string | null;
  contactName: string | null;
};

type Contact = {
  id: string;
  name: string;
};

const STAGES: { key: string; label: string }[] = [
  { key: "LEAD", label: "Lead" },
  { key: "QUALIFIED", label: "Qualified" },
  { key: "PROPOSAL", label: "Proposal" },
  { key: "WON", label: "Won" },
  { key: "LOST", label: "Lost" },
];

export default function DealsClient({
  initialDeals,
  contacts,
  actorName,
}: {
  initialDeals: Deal[];
  contacts: Contact[];
  actorName: string;
}) {
  const [deals, setDeals] = useState(initialDeals);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const { socket, onDealMoved, onDealCreated, onDealUpdated, onDealDeleted } =
    useRealtime();

  useEffect(() => {
    if (!socket) return;

    const offMoved = onDealMoved((e) => {
      setDeals((prev) =>
        prev.map((d) => (d.id === e.id ? { ...d, stage: e.stage } : d))
      );
    });

    const offCreated = onDealCreated((e) => {
      setDeals((prev) => {
        if (prev.some((d) => d.id === e.id)) return prev;
        return [
          {
            id: e.id,
            title: e.title,
            value: e.value,
            stage: e.stage,
            contactId: e.contactId,
            contactName: e.contactName,
          },
          ...prev,
        ];
      });
    });

    const offUpdated = onDealUpdated((e) => {
      setDeals((prev) =>
        prev.map((d) =>
          d.id === e.id
            ? {
                ...d,
                title: e.title,
                value: e.value,
                contactId: e.contactId,
                contactName: e.contactName,
              }
            : d
        )
      );
    });

    const offDeleted = onDealDeleted((e) => {
      setDeals((prev) => prev.filter((d) => d.id !== e.id));
    });

    return () => {
      offMoved();
      offCreated();
      offUpdated();
      offDeleted();
    };
  }, [socket, onDealMoved, onDealCreated, onDealUpdated, onDealDeleted]);

  const editingDeal = deals.find((d) => d.id === editingId) ?? null;

  function openAddForm() {
    setEditingId(null);
    setError(null);
    setShowForm(true);
  }

  function openEditForm(id: string) {
    setEditingId(id);
    setError(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setError(null);
  }

  async function handleSubmit(formData: FormData) {
    setError(null);

    const result = editingId
      ? await updateDeal(editingId, formData)
      : await createDeal(formData);

    if (result?.error) {
      setError(result.error);
      return;
    }

    const title = formData.get("title") as string;
    const value = (formData.get("value") as string) || "0";
    const contactId = (formData.get("contactId") as string) || null;
    const contactName = contacts.find((c) => c.id === contactId)?.name ?? null;

    if (editingId) {
      setDeals((prev) =>
        prev.map((d) =>
          d.id === editingId
            ? { ...d, title, value, contactId, contactName }
            : d
        )
      );
      socket?.emit("deal:updated", {
        id: editingId,
        title,
        value,
        contactId,
        contactName,
        actorName,
      });
    } else {
      const realId = (result as { success: true; id: string }).id ?? `temp-${Date.now()}`;
      setDeals((prev) => [
        { id: realId, title, value, stage: "LEAD", contactId, contactName },
        ...prev,
      ]);
      socket?.emit("deal:created", {
        id: realId,
        title,
        value,
        stage: "LEAD",
        contactId,
        contactName,
        actorName,
      });
    }

    closeForm();
  }

  function handleDrop(stage: string) {
    if (!draggedId) return;
    const id = draggedId;
    setDraggedId(null);

    const movedDeal = deals.find((d) => d.id === id);
    setDeals((prev) =>
      prev.map((d) => (d.id === id ? { ...d, stage } : d))
    );
    startTransition(async () => {
      await updateDealStage(id, stage);
    });
    socket?.emit("deal:moved", {
      id,
      stage,
      title: movedDeal?.title ?? "",
      actorName,
    });
  }

  function handleDelete(id: string) {
    if (!confirm("Delete this deal? This cannot be undone.")) return;
    setDeals((prev) => prev.filter((d) => d.id !== id));
    startTransition(async () => {
      await deleteDeal(id);
    });
    socket?.emit("deal:deleted", { id, actorName });
  }

  return (
    <div>
      <div className="mb-4 flex justify-end gap-2">
        <button
          onClick={() =>
            exportToCsv(
              "deals.csv",
              deals.map((d) => ({
                Title: d.title,
                Value: d.value,
                Stage: d.stage,
                Contact: d.contactName ?? "",
              }))
            )
          }
          className="rounded-md border border-[#262626] bg-[#161616] px-4 py-2 text-sm font-medium text-[#ededed] transition-colors hover:bg-[#1c1c1c]"
        >
          ↓ Export CSV
        </button>
        <button
          onClick={openAddForm}
          className="rounded-md bg-[#6366f1] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#818cf8]"
        >
          + Add deal
        </button>
      </div>

      {showForm && (
        <div className="mb-6 rounded-xl border border-[#262626] bg-[#161616] p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">
            {editingId ? "Edit deal" : "Add deal"}
          </h2>
          <form action={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#ededed]">
                  Title
                </label>
                <input
                  name="title"
                  required
                  defaultValue={editingDeal?.title ?? ""}
                  className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                  placeholder="Initial contract"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#ededed]">
                  Value ($)
                </label>
                <input
                  name="value"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={editingDeal?.value ?? "0"}
                  className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                  placeholder="5000"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#ededed]">
                  Contact
                </label>
                <select
                  name="contactId"
                  className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                  defaultValue={editingDeal?.contactId ?? ""}
                >
                  <option value="">No contact</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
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
                {editingId ? "Save changes" : "Add deal"}
              </button>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-md border border-[#262626] bg-[#161616] px-4 py-2 text-sm font-medium text-[#ededed] transition-colors hover:bg-[#1c1c1c]"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {contacts.length === 0 && (
        <p className="mb-4 text-sm text-[#8b8b8b]">
          Tip: add contacts first so you can link deals to a lead or client.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-5">
        {STAGES.map((stage) => {
          const stageDeals = deals.filter((d) => d.stage === stage.key);
          return (
            <div
              key={stage.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(stage.key)}
              className="rounded-lg border border-[#262626] bg-[#111111] p-3"
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <span className="text-xs font-medium uppercase tracking-wide text-[#8b8b8b]">
                  {stage.label}
                </span>
                <span className="rounded-full bg-[#1c1c1c] px-2 py-0.5 text-xs text-[#8b8b8b]">
                  {stageDeals.length}
                </span>
              </div>

              <div className="space-y-2">
                {stageDeals.map((deal) => (
                  <div
                    key={deal.id}
                    draggable
                    onDragStart={() => setDraggedId(deal.id)}
                    className="cursor-grab rounded-md border border-[#262626] bg-[#161616] p-3 active:cursor-grabbing"
                  >
                    <p className="text-sm font-medium text-white">
                      {deal.title}
                    </p>
                    <p className="mt-1 text-xs text-[#8b8b8b]">
                      ${Number(deal.value).toLocaleString()}
                      {deal.contactName ? ` · ${deal.contactName}` : ""}
                    </p>
                    <div className="mt-2 flex gap-3">
                      <button
                        onClick={() => openEditForm(deal.id)}
                        className="text-xs font-medium text-[#8b8b8b] hover:text-[#ededed]"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(deal.id)}
                        className="text-xs font-medium text-[#f87171] hover:text-[#fca5a5]"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}

                {stageDeals.length === 0 && (
                  <div className="rounded-md border border-dashed border-[#262626] p-3 text-center text-xs text-[#8b8b8b]">
                    Drop here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}