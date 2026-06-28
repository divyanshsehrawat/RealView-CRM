"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    organizationName: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    setLoading(false);

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Signup failed");
      return;
    }

    router.push("/login?signedUp=true");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2 px-1">
          <span className="live-dot" />
          <span className="font-mono text-xs uppercase tracking-widest text-[#8b8b8b]">
            RealView CRM
          </span>
        </div>

        <div className="rounded-xl border border-[#262626] bg-[#161616] p-8 shadow-[0_0_0_1px_rgba(255,255,255,0.02)]">
          <h1 className="mb-1 text-2xl font-semibold text-white">Create your workspace</h1>
          <p className="mb-6 text-sm text-[#8b8b8b]">
            Set up your organization and admin account.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#ededed]">
                Organization name
              </label>
              <input
                type="text"
                required
                value={form.organizationName}
                onChange={(e) =>
                  setForm({ ...form, organizationName: e.target.value })
                }
                className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                placeholder="Acme Inc."
              />
              <p className="mt-1 text-xs text-[#8b8b8b]">
                Enter your team&apos;s existing name to join as a member, or a
                new name to create a new organization as its admin.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#ededed]">
                Your name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                placeholder="Jane Doe"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#ededed]">
                Email
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                placeholder="jane@acme.com"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#ededed]">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                placeholder="At least 8 characters"
              />
            </div>

            {error && (
              <p className="rounded-md border border-[#3a1f1f] bg-[#1f1414] px-3 py-2 text-sm text-[#f87171]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-[#6366f1] px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-[#818cf8] disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#8b8b8b]">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-[#818cf8] hover:text-[#a5b4fc]">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}