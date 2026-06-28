"use client";

import { useState, useTransition, useEffect } from "react";
import { createContact, updateContact, deleteContact, importContacts } from "./actions";
import { useRealtime } from "@/components/RealtimeProvider";
import { exportToCsv } from "@/lib/csv";

type Contact = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  source: string;
};

const SOURCE_META: Record<string, { label: string; color: string }> = {
  WEBSITE: { label: "Website", color: "#60a5fa" },
  REFERRAL: { label: "Referral", color: "#34d399" },
  ADS: { label: "Ads", color: "#fbbf24" },
  COLD_OUTREACH: { label: "Cold outreach", color: "#a78bfa" },
  OTHER: { label: "Other", color: "#8b8b8b" },
};

export default function ContactsClient({
  initialContacts,
  actorName,
}: {
  initialContacts: Contact[];
  actorName: string;
}) {
  const [contacts, setContacts] = useState(initialContacts);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [importing, setImporting] = useState(false);
  const { socket, onContactCreated, onContactDeleted } = useRealtime();

  useEffect(() => {
    if (!socket) return;

    const offCreated = onContactCreated((e) => {
      setContacts((prev) => {
        if (prev.some((c) => c.id === e.id)) return prev;
        return [
          { id: e.id, name: e.name, email: null, phone: null, company: null, source: "OTHER" },
          ...prev,
        ];
      });
    });

    const offDeleted = onContactDeleted((e) => {
      setContacts((prev) => prev.filter((c) => c.id !== e.id));
    });

    return () => {
      offCreated();
      offDeleted();
    };
  }, [socket, onContactCreated, onContactDeleted]);

  const editingContact = contacts.find((c) => c.id === editingId) ?? null;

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
      ? await updateContact(editingId, formData)
      : await createContact(formData);

    if (result?.error) {
      setError(result.error);
      return;
    }

    const name = formData.get("name") as string;
    const email = (formData.get("email") as string) || null;
    const phone = (formData.get("phone") as string) || null;
    const company = (formData.get("company") as string) || null;
    const source = (formData.get("source") as string) || "OTHER";

    if (editingId) {
      setContacts((prev) =>
        prev.map((c) =>
          c.id === editingId ? { ...c, name, email, phone, company, source } : c
        )
      );
    } else {
      const realId = (result as { success: true; id: string }).id ?? `temp-${Date.now()}`;
      setContacts((prev) => [
        { id: realId, name, email, phone, company, source },
        ...prev,
      ]);
      socket?.emit("contact:created", { id: realId, name, actorName });
    }

    closeForm();
  }

  function handleDelete(id: string) {
    if (!confirm("Delete this contact? This cannot be undone.")) return;
    setContacts((prev) => prev.filter((c) => c.id !== id));
    startTransition(async () => {
      await deleteContact(id);
    });
    socket?.emit("contact:deleted", { id, actorName });
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    const text = await file.text();
    const lines = text.trim().split("\n");
    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/"/g, ""));

    const rows = lines.slice(1).map((line) => {
      const vals = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
      return Object.fromEntries(headers.map((h, i) => [h, vals[i] ?? ""])) as {
        name: string;
        email?: string;
        phone?: string;
        company?: string;
        source?: string;
      };
    });

    const result = await importContacts(rows);
    setImporting(false);

    if (result?.error && result.count === 0) {
      alert(result.error);
    } else if (result?.success && result.contacts) {
      setContacts((prev) => {
        const existingIds = new Set(prev.map((c) => c.id));
        const newOnes = result.contacts!
          .filter((c) => !existingIds.has(c.id))
          .map((c) => ({ ...c, source: c.source as string }));
        return [...newOnes, ...prev];
      });
      alert(`Successfully imported ${result.count} contacts!`);
    }
    e.target.value = "";
  }

  const filteredContacts = contacts.filter((c) => {
    const matchesSearch =
      search.trim() === "" ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.company ?? "").toLowerCase().includes(search.toLowerCase());
    const matchesSource = sourceFilter === "ALL" || c.source === sourceFilter;
    return matchesSearch && matchesSource;
  });

  return (
    <div>
      <div className="mb-4 flex justify-end gap-2">
        <label
          className={`cursor-pointer rounded-md border border-[#262626] bg-[#161616] px-4 py-2 text-sm font-medium text-[#ededed] transition-colors hover:bg-[#1c1c1c] ${importing ? "opacity-50" : ""}`}
        >
          {importing ? "Importing..." : "↑ Import CSV"}
          <input
            type="file"
            accept=".csv"
            className="hidden"
            disabled={importing}
            onChange={handleImport}
          />
        </label>
        <button
          onClick={() =>
            exportToCsv(
              "contacts.csv",
              filteredContacts.map((c) => ({
                Name: c.name,
                Company: c.company ?? "",
                Email: c.email ?? "",
                Phone: c.phone ?? "",
                Source: c.source,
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
          + Add contact
        </button>
      </div>

      {showForm && (
        <div className="mb-6 rounded-xl border border-[#262626] bg-[#161616] p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">
            {editingId ? "Edit contact" : "Add contact"}
          </h2>
          <form action={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#ededed]">Name</label>
                <input
                  name="name"
                  required
                  defaultValue={editingContact?.name ?? ""}
                  className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                  placeholder="Alex Rivera"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#ededed]">Company</label>
                <input
                  name="company"
                  defaultValue={editingContact?.company ?? ""}
                  className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                  placeholder="Rivera Co"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#ededed]">Email</label>
                <input
                  name="email"
                  type="email"
                  defaultValue={editingContact?.email ?? ""}
                  className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                  placeholder="alex@example.com"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#ededed]">Phone</label>
                <input
                  name="phone"
                  defaultValue={editingContact?.phone ?? ""}
                  className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                  placeholder="+1 555 0100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#ededed]">Lead source</label>
                <select
                  name="source"
                  defaultValue={editingContact?.source ?? "OTHER"}
                  className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                >
                  {Object.entries(SOURCE_META).map(([key, meta]) => (
                    <option key={key} value={key}>{meta.label}</option>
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
                {editingId ? "Save changes" : "Add contact"}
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

      {contacts.length > 0 && (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or company..."
            className="flex-1 rounded-md border px-3 py-2 text-sm transition-colors"
          />
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="rounded-md border px-3 py-2 text-sm transition-colors sm:w-48"
          >
            <option value="ALL">All sources</option>
            {Object.entries(SOURCE_META).map(([key, meta]) => (
              <option key={key} value={key}>{meta.label}</option>
            ))}
          </select>
        </div>
      )}

      {contacts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#262626] bg-[#161616] p-8 text-center text-sm text-[#8b8b8b]">
          No contacts yet. Add your first lead or client to get started.
        </div>
      ) : filteredContacts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#262626] bg-[#161616] p-8 text-center text-sm text-[#8b8b8b]">
          No contacts match your search or filter.
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#262626]">
          {filteredContacts.map((contact, i) => {
            const meta = SOURCE_META[contact.source] ?? SOURCE_META.OTHER;
            return (
              <div
                key={contact.id}
                className={`flex items-center justify-between bg-[#161616] px-5 py-4 ${
                  i !== filteredContacts.length - 1 ? "border-b border-[#262626]" : ""
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-white">{contact.name}</p>
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs"
                      style={{
                        backgroundColor: `${meta.color}22`,
                        color: meta.color,
                      }}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-sm text-[#8b8b8b]">
                    {[contact.company, contact.email, contact.phone]
                      .filter(Boolean)
                      .join(" · ") || "No additional details"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => openEditForm(contact.id)}
                    className="rounded-md border border-[#262626] bg-[#0a0a0a] px-3 py-1.5 text-sm font-medium text-[#ededed] transition-colors hover:bg-[#1c1c1c]"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(contact.id)}
                    disabled={isPending}
                    className="rounded-md border border-[#3a1f1f] bg-[#0a0a0a] px-3 py-1.5 text-sm font-medium text-[#f87171] transition-colors hover:bg-[#1f1414] disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}