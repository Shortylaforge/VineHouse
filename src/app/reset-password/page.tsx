"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRequestReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        message?: string;
        devResetUrl?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Fehler bei der Anfrage.");
        return;
      }
      setMessage(data.message ?? "Reset-Link wurde erstellt.");
      if (data.devResetUrl) setDevResetUrl(data.devResetUrl);
    } catch {
      setError("Netzwerkfehler.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Reset fehlgeschlagen.");
        return;
      }
      setMessage(data.message ?? "Passwort erfolgreich geändert.");
    } catch {
      setError("Netzwerkfehler.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-16">
      <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <h1 className="text-xl font-bold text-stone-900 dark:text-stone-100">
          {token ? "Neues Passwort setzen" : "Passwort zurücksetzen"}
        </h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          {token
            ? "Gib dein neues Passwort ein. Alle alten Sessions werden beendet."
            : "Gib deine E-Mail-Adresse ein, um einen Einmal-Reset-Link anzufordern."}
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}
        {message && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
            {message}
            {devResetUrl && (
              <div className="mt-2 break-all text-xs">
                <strong>Dev-Link:</strong>{" "}
                <Link href={devResetUrl} className="underline">
                  {devResetUrl}
                </Link>
              </div>
            )}
          </div>
        )}

        {token ? (
          <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
            <div>
              <label htmlFor="new-pw" className="mb-1 block text-sm font-medium">
                Neues Passwort
              </label>
              <input
                id="new-pw"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-amber-600 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              {loading ? "Wird gespeichert…" : "Passwort ändern"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRequestReset} className="mt-5 space-y-4">
            <div>
              <label htmlFor="reset-email" className="mb-1 block text-sm font-medium">
                E-Mail-Adresse
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-amber-600 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              {loading ? "Wird gesendet…" : "Reset-Link anfordern"}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-stone-600 dark:text-stone-400">
          <Link href="/login" className="text-amber-700 hover:underline dark:text-amber-400">
            Zurück zum Login
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Lädt…</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
