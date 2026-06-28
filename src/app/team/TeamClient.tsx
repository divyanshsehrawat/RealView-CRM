"use client";

import { useState } from "react";
import { setUserRole } from "./actions";

type Member = {
  id: string;
  name: string | null;
  email: string;
  role: "ADMIN" | "MEMBER";
};

export default function TeamClient({
  members,
  currentUserId,
}: {
  members: Member[];
  currentUserId: string;
}) {
  const [list, setList] = useState(members);
  const [error, setError] = useState<string | null>(null);

  async function handleRoleChange(id: string, role: "ADMIN" | "MEMBER") {
    setError(null);
    const prev = list;
    setList((p) => p.map((m) => (m.id === id ? { ...m, role } : m)));

    const result = await setUserRole(id, role);
    if (result?.error) {
      setError(result.error);
      setList(prev);
    }
  }

  return (
    <div>
      {error && (
        <p className="mb-4 rounded-md border border-[#3a1f1f] bg-[#1f1414] px-3 py-2 text-sm text-[#f87171]">
          {error}
        </p>
      )}

      <div className="overflow-hidden rounded-lg border border-[#262626]">
        {list.map((member, i) => (
          <div
            key={member.id}
            className={`flex items-center justify-between bg-[#161616] px-5 py-4 ${
              i !== list.length - 1 ? "border-b border-[#262626]" : ""
            }`}
          >
            <div>
              <p className="font-medium text-white">
                {member.name ?? member.email}
                {member.id === currentUserId && (
                  <span className="ml-2 text-xs text-[#8b8b8b]">(you)</span>
                )}
              </p>
              <p className="text-sm text-[#8b8b8b]">{member.email}</p>
            </div>

            <select
              value={member.role}
              disabled={member.id === currentUserId}
              onChange={(e) =>
                handleRoleChange(member.id, e.target.value as "ADMIN" | "MEMBER")
              }
              className="rounded-md border px-3 py-1.5 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="MEMBER">Member</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}