"use client";

import { useCallback, useEffect, useState } from "react";
import { Shield, Trash2, UserCheck, UserX } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface AdminUserRow {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  isActive: boolean;
  createdAt: string;
  _count: { corkItems: number };
}

interface AuditLogRow {
  id: string;
  action: string;
  details: string;
  createdAt: string;
  actor: { email: string; name: string } | null;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [auditQuery, setAuditQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    const sp = new URLSearchParams({
      q,
      role: roleFilter,
      status: statusFilter,
      page: String(page),
      pageSize: "10",
    });
    const res = await fetch(`/api/admin/users?${sp.toString()}`);
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Zugriff verweigert (Admin erforderlich).");
      return;
    }
    const data = (await res.json()) as {
      users: AdminUserRow[];
      totalPages: number;
    };
    setError(null);
    setUsers(data.users);
    setTotalPages(data.totalPages);
  }, [q, roleFilter, statusFilter, page]);

  const loadLogs = useCallback(async () => {
    const sp = new URLSearchParams({ q: auditQuery });
    const res = await fetch(`/api/admin/audit?${sp.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as { logs: AuditLogRow[] };
      setLogs(data.logs);
    }
  }, [auditQuery]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const toggleRole = async (row: AdminUserRow) => {
    const nextRole = row.role === "admin" ? "user" : "admin";
    const res = await fetch(`/api/admin/users/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    if (res.ok) {
      await Promise.all([loadUsers(), loadLogs()]);
    }
  };

  const toggleActive = async (row: AdminUserRow) => {
    const res = await fetch(`/api/admin/users/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !row.isActive }),
    });
    if (res.ok) {
      await Promise.all([loadUsers(), loadLogs()]);
    }
  };

  const softDelete = async (row: AdminUserRow) => {
    const res = await fetch(`/api/admin/users/${row.id}`, { method: "DELETE" });
    if (res.ok) {
      await Promise.all([loadUsers(), loadLogs()]);
    } else {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Löschen fehlgeschlagen.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-600 text-white">
          <Shield className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin-Benutzerverwaltung</h1>
          <p className="text-sm text-stone-500">
            Nutzer:innen suchen, filtern, Rollen anpassen, deaktivieren oder soft-löschen.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Filter */}
      <div className="flex flex-wrap gap-3">
        <input
          placeholder="Nach Name oder E-Mail suchen…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          className="w-64 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
        />
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
        >
          <option value="">Alle Rollen</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
        >
          <option value="">Alle Status</option>
          <option value="active">Aktiv</option>
          <option value="inactive">Deaktiviert</option>
        </select>
      </div>

      {/* Benutzertabelle */}
      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500 dark:border-stone-800 dark:bg-stone-950">
              <tr>
                <th className="px-4 py-3">Benutzer</th>
                <th className="px-4 py-3">Rolle</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Korken-Einträge</th>
                <th className="px-4 py-3">Erstellt</th>
                <th className="px-4 py-3 text-right">Aktionen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {users.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{row.name}</p>
                    <p className="text-xs text-stone-500">{row.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleRole(row)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                        row.role === "admin"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                          : "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                      }`}
                    >
                      {row.role}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-medium ${
                        row.isActive ? "text-emerald-600" : "text-red-500"
                      }`}
                    >
                      {row.isActive ? "Aktiv" : "Deaktiviert"}
                    </span>
                  </td>
                  <td className="px-4 py-3">{row._count.corkItems}</td>
                  <td className="px-4 py-3 text-xs text-stone-500">
                    {formatDate(row.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleActive(row)}
                        className="rounded p-1.5 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                        title={row.isActive ? "Deaktivieren" : "Aktivieren"}
                      >
                        {row.isActive ? (
                          <UserX className="h-4 w-4" />
                        ) : (
                          <UserCheck className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => softDelete(row)}
                        className="rounded p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                        title="Soft-Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3 text-xs dark:border-stone-800">
          <span>
            Seite {page} von {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded border border-stone-300 px-2.5 py-1 disabled:opacity-40 dark:border-stone-700"
            >
              Zurück
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border border-stone-300 px-2.5 py-1 disabled:opacity-40 dark:border-stone-700"
            >
              Weiter
            </button>
          </div>
        </div>
      </div>

      {/* Audit-Log */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Audit-Log</h2>
          <input
            placeholder="Audit-Log durchsuchen…"
            value={auditQuery}
            onChange={(e) => setAuditQuery(e.target.value)}
            className="w-64 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm dark:border-stone-700 dark:bg-stone-900"
          />
        </div>
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
          <ul className="divide-y divide-stone-100 text-sm dark:divide-stone-800">
            {logs.length === 0 ? (
              <li className="px-4 py-6 text-center text-stone-500">
                Keine Einträge vorhanden.
              </li>
            ) : (
              logs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-col justify-between gap-1 px-4 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <span className="mr-2 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold dark:bg-stone-800">
                      {log.action}
                    </span>
                    <span className="text-stone-700 dark:text-stone-300">
                      {log.details}
                    </span>
                  </div>
                  <span className="text-xs text-stone-500">
                    {formatDate(log.createdAt)}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>
      </section>
    </div>
  );
}
