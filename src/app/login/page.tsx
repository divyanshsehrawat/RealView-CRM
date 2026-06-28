"use client";

import { useState } from "react";
import { signIn, signOut, getSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<"ADMIN" | "MEMBER">("ADMIN");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (res?.error) {
      setLoading(false);
      setError("Invalid email or password");
      return;
    }

    // Credentials were correct — now confirm the account's real role
    // matches the role the person selected before signing in.
    const session = await getSession();
    const actualRole = (session?.user as { role?: string } | undefined)?.role;

    if (actualRole && actualRole !== selectedRole) {
      await signOut({ redirect: false });
      setLoading(false);
      setError(
        `This account is not a ${selectedRole === "ADMIN" ? "Admin" : "Member"}. Please select the correct role.`
      );
      return;
    }

    setLoading(false);
    router.push("/dashboard");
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
          <h1 className="mb-1 text-2xl font-semibold text-white">Welcome back</h1>
          <p className="mb-6 text-sm text-[#8b8b8b]">Log in to your workspace.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-[#ededed]">
                Log in as
              </label>
              <div className="flex items-center justify-center gap-8 py-2">
                <button
                  type="button"
                  onClick={() => setSelectedRole("ADMIN")}
                  className={`flex h-16 w-16 rotate-45 items-center justify-center rounded-md border-2 transition-colors ${
                    selectedRole === "ADMIN"
                      ? "border-[#6366f1] bg-[#6366f1]/20"
                      : "border-[#262626] bg-[#161616] hover:border-[#3a3a3a]"
                  }`}
                  aria-pressed={selectedRole === "ADMIN"}
                >
                  <span
                    className={`-rotate-45 text-xs font-semibold uppercase tracking-wide ${
                      selectedRole === "ADMIN" ? "text-[#818cf8]" : "text-[#8b8b8b]"
                    }`}
                  >
                    Admin
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRole("MEMBER")}
                  className={`flex h-16 w-16 rotate-45 items-center justify-center rounded-md border-2 transition-colors ${
                    selectedRole === "MEMBER"
                      ? "border-[#6366f1] bg-[#6366f1]/20"
                      : "border-[#262626] bg-[#161616] hover:border-[#3a3a3a]"
                  }`}
                  aria-pressed={selectedRole === "MEMBER"}
                >
                  <span
                    className={`-rotate-45 text-xs font-semibold uppercase tracking-wide ${
                      selectedRole === "MEMBER" ? "text-[#818cf8]" : "text-[#8b8b8b]"
                    }`}
                  >
                    Member
                  </span>
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#ededed]">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                placeholder="jane@acme.com"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-medium text-[#ededed]">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-[#818cf8] hover:text-[#a5b4fc]"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-sm transition-colors"
                placeholder="••••••••"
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
              {loading ? "Logging in..." : "Log in"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#8b8b8b]">
            No account yet?{" "}
            <Link href="/signup" className="font-medium text-[#818cf8] hover:text-[#a5b4fc]">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}