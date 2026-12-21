"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";

interface ProfileDTO {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  avatarUrl: string | null;
  theme: "light" | "dark" | "system";
}

export default function ProfilePage() {
  const router = useRouter();
  const { setTheme } = useTheme();

  const [user, setUser] = useState<ProfileDTO | null>(null);
  const [name, setName] = useState("");
  const [themePref, setThemePref] = useState<"light" | "dark" | "system">("system");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then(async (res) => {
        if (!res.ok) {
          router.push("/login");
          return;
        }
        const data = (await res.json()) as { user: ProfileDTO };
        setUser(data.user);
        setName(data.user.name);
        setThemePref(data.user.theme);
        setAvatarUrl(data.user.avatarUrl);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  const handleAvatar = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 350_000) {
      setError("Avatar-Datei ist zu groß (max. 350 KB).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus(null);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, theme: themePref, avatarUrl }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Speichern fehlgeschlagen.");
      return;
    }
    setTheme(themePref);
    setStatus("Profil gespeichert.");
    router.refresh();
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus(null);
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = (await res.json()) as { message?: string; error?: string };
    if (!res.ok) {
      setError(data.error ?? "Passwort konnte nicht geändert werden.");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setStatus(data.message ?? "Passwort geändert.");
  };

  if (!user) {
    return <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-stone-500">Lädt…</div>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Mein Profil</h1>
        <p className="text-sm text-stone-500">
          {user.email} · Rolle: <strong className="uppercase">{user.role}</strong>
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}
      {status && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          {status}
        </div>
      )}

      <form
        onSubmit={handleSaveProfile}
        className="space-y-4 rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900"
      >
        <h2 className="text-base font-semibold">Profildaten & Theme</h2>

        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-amber-100 text-xl font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
            ) : (
              user.name.slice(0, 1).toUpperCase()
            )}
          </div>
          <label className="cursor-pointer rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800">
            Avatar hochladen
            <input type="file" accept="image/*" onChange={handleAvatar} className="hidden" />
          </label>
        </div>

        <div>
          <label htmlFor="profile-name" className="mb-1 block text-xs font-medium">
            Anzeigename
          </label>
          <input
            id="profile-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
          />
        </div>

        <div>
          <label htmlFor="profile-theme" className="mb-1 block text-xs font-medium">
            Erscheinungsbild
          </label>
          <select
            id="profile-theme"
            value={themePref}
            onChange={(e) =>
              setThemePref(e.target.value as "light" | "dark" | "system")
            }
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
          >
            <option value="system">System</option>
            <option value="light">Hell</option>
            <option value="dark">Dunkel</option>
          </select>
        </div>

        <button
          type="submit"
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
        >
          Profil speichern
        </button>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="space-y-4 rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900"
      >
        <h2 className="text-base font-semibold">Passwort ändern</h2>
        <p className="text-xs text-stone-500">
          Beim Ändern des Passworts werden alle anderen aktiven Sitzungen serverseitig abgemeldet.
        </p>

        <div>
          <label htmlFor="cur-pw" className="mb-1 block text-xs font-medium">
            Aktuelles Passwort
          </label>
          <input
            id="cur-pw"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
          />
        </div>

        <div>
          <label htmlFor="new-pw" className="mb-1 block text-xs font-medium">
            Neues Passwort (mind. 8 Zeichen)
          </label>
          <input
            id="new-pw"
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
          />
        </div>

        <button
          type="submit"
          className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
        >
          Passwort aktualisieren
        </button>
      </form>
    </div>
  );
}
