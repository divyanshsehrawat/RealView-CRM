"use client";

import { useState } from "react";
import Link from "next/link";
import { requestPasswordReset } from "./actions";

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setError(null);
    setLoading(true);
    const result = await requestPasswordReset(formData);
    setLoading(false);

    if (result?.error) {
      setError(result.error);
      return;
    }

    setSubmitted(true);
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
          {submitted ? (
            <>
              <h1 className="mb-1 text-2xl font-semibold text-white">
                Check your email
              </h1>
              <p className="mb-6 text-sm text-[#8b8b8b]">
                If an account exists for that email, we&apos;ve sent a link
                to reset your password. It expires in 1 hour.
              </p>
              <Link
                href="/login"
                className="font-medium text-[#818cf8] hover:text-[#a5b4fc]"
              >
                ← Back to login
              </Link>
            </>
          ) : (
            <>
              <h1 className="mb-1 text-2xl font-semibold text-white">
                Forgot password
              </h1>
              <p className="mb-6 text-sm text-[#8b8b8b]">
                Enter your email and we&apos;ll send you a reset link.
              </p>

              <form action={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#ededed]">
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    required
                    className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                    placeholder="jane@acme.com"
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
                  {loading ? "Sending..." : "Send reset link"}
                </button>
              </form>

              <p className="mt-5 text-center text-sm text-[#8b8b8b]">
                <Link
                  href="/login"
                  className="font-medium text-[#818cf8] hover:text-[#a5b4fc]"
                >
                  ← Back to login
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}