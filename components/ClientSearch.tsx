"use client";

import { useState } from "react";
import Link from "next/link";
import type { Client, ClientStatus } from "@/lib/types";

const STATUS_CONFIG: Record<ClientStatus, { label: string; color: string; dot: string }> = {
  neu: { label: "Neu", color: "bg-blue-100 text-blue-700", dot: "bg-blue-500" },
  kickoff_ausstehend: { label: "Kick-off ausstehend", color: "bg-yellow-100 text-yellow-700", dot: "bg-yellow-500" },
  aktiv: { label: "Aktiv", color: "bg-green-100 text-green-700", dot: "bg-green-500" },
  pausiert: { label: "Pausiert", color: "bg-gray-100 text-gray-600", dot: "bg-gray-400" },
  abgeschlossen: { label: "Abgeschlossen", color: "bg-purple-100 text-purple-700", dot: "bg-purple-500" },
};

const ALL_STATUSES = Object.keys(STATUS_CONFIG) as ClientStatus[];

type ClientWithChecklist = Client & { checklist_items?: { id: string; checked: boolean }[] };

function StatusBadge({ status }: { status: ClientStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function ChecklistBar({ items }: { items?: { id: string; checked: boolean }[] }) {
  if (!items || items.length === 0) return <span className="text-xs text-gray-400">Keine Checkliste</span>;
  const done = items.filter((i) => i.checked).length;
  const pct = Math.round((done / items.length) * 100);
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-100 rounded-full h-1.5">
        <div className="bg-brand-500 h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-500 whitespace-nowrap">{done}/{items.length}</span>
    </div>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "short", year: "numeric" });
}

export default function ClientSearch({ clients }: { clients: ClientWithChecklist[] }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ClientStatus | "alle">("alle");

  const filtered = clients.filter((c) => {
    const q = query.toLowerCase();
    const matchesQuery =
      !q ||
      c.company_name.toLowerCase().includes(q) ||
      c.industry.toLowerCase().includes(q) ||
      c.contact_name.toLowerCase().includes(q) ||
      c.contact_email.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "alle" || c.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  return (
    <div>
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="input-field pl-9"
            placeholder="Suche nach Name, Branche, E-Mail…"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ClientStatus | "alle")}
          className="input-field sm:w-52"
        >
          <option value="alle">Alle Status</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
          ))}
        </select>
      </div>

      {/* Results count */}
      {query || statusFilter !== "alle" ? (
        <p className="text-sm text-gray-400 mb-4">{filtered.length} Ergebnis{filtered.length !== 1 ? "se" : ""}</p>
      ) : null}

      {/* Cards grid */}
      {filtered.length === 0 ? (
        <div className="card text-center py-16 text-gray-400">
          <p className="text-3xl mb-2">🔍</p>
          <p>Keine Kunden gefunden</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((client) => (
            <div key={client.id} className="card hover:shadow-md transition-shadow flex flex-col">
              {/* Card Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-gray-900 truncate">{client.company_name}</h3>
                  <p className="text-sm text-gray-500">{client.industry}</p>
                </div>
                <StatusBadge status={client.status} />
              </div>

              {/* Contact */}
              <div className="text-sm text-gray-600 space-y-1 mb-4">
                <p className="flex items-center gap-1.5">
                  <span>👤</span> {client.contact_name}
                </p>
                <p className="flex items-center gap-1.5 truncate">
                  <span>✉️</span>
                  <a href={`mailto:${client.contact_email}`} className="text-brand-500 hover:underline truncate">
                    {client.contact_email}
                  </a>
                </p>
              </div>

              {/* Platforms */}
              {client.platforms?.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-4">
                  {client.platforms.slice(0, 4).map((p) => (
                    <span key={p} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">{p}</span>
                  ))}
                  {client.platforms.length > 4 && (
                    <span className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded text-xs">+{client.platforms.length - 4}</span>
                  )}
                </div>
              )}

              {/* Checklist progress */}
              <div className="mb-4">
                <p className="text-xs text-gray-400 mb-1.5 font-medium">Checkliste</p>
                <ChecklistBar items={client.checklist_items} />
              </div>

              {/* Drive Link */}
              {client.drive_folder_url && (
                <a
                  href={client.drive_folder_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-500 transition-colors mb-4"
                >
                  <span>📁</span>
                  <span className="truncate">Google Drive Ordner</span>
                  <span className="text-xs">↗</span>
                </a>
              )}

              {/* Footer */}
              <div className="mt-auto pt-4 border-t border-gray-50 flex items-center justify-between">
                <span className="text-xs text-gray-400">{formatDate(client.created_at)}</span>
                <div className="flex gap-2">
                  <Link
                    href={`/dashboard/${client.id}/brand-bible`}
                    className="text-xs px-3 py-1.5 bg-brand-50 text-brand-600 rounded-lg hover:bg-brand-100 font-medium transition-colors"
                  >
                    Brand Bible
                  </Link>
                  <Link
                    href={`/dashboard/${client.id}/checklist`}
                    className="text-xs px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 font-medium transition-colors"
                  >
                    Checkliste
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
