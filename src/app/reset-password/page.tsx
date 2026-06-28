"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { resetPassword } from "./actions";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") ?? "";

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setError(null);
    setLoading(true);
    const result = await resetPassword(formData);
    setLoading(false);

    if (result?.error) {
      setError(result.error);
      return;
    }

    router.push("/login?resetSuccess=true");
  }

  if (!token) {
    return (
      <div className="rounded-xl border border-[#262626] bg-[#161616] p-8">
        <h1 className="mb-1 text-2xl font-semibold text-white">
          Invalid link
        </h1>
        <p className="mb-6 text-sm text-[#8b8b8b]">
          This password reset link is missing a token. Please request a new one.
        </p>
        <Link
          href="/forgot-password"
          className="font-medium text-[#818cf8] hover:text-[#a5b4fc]"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#262626] bg-[#161616] p-8 shadow-[0_0_0_1px_rgba(255,255,255,0.02)]">
      <h1 className="mb-1 text-2xl font-semibold text-white">
        Set a new password
      </h1>
      <p className="mb-6 text-sm text-[#8b8b8b]">
        Choose a new password for your account.
      </p>

      <form action={handleSubmit} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#ededed]">
            New password
          </label>
          <input
            type="password"
            name="password"
            required
            minLength={8}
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
          {loading ? "Saving..." : "Save new password"}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2 px-1">
          <span className="live-dot" />
          <span className="font-mono text-xs uppercase tracking-widest text-[#8b8b8b]">
            RealView CRM
          </span>
        </div>

        <Suspense
          fallback={
            <div className="rounded-xl border border-[#262626] bg-[#161616] p-8 text-sm text-[#8b8b8b]">
              Loading...
            </div>
          }
        >
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}