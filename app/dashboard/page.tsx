import Link from "next/link";
import { createServerClient } from "@/lib/supabase-server";
import type { Client, ClientStatus } from "@/lib/types";

const STATUS_LABELS: Record<ClientStatus, string> = {
  neu: "Neu",
  in_bearbeitung: "In Bearbeitung",
  aktiv: "Aktiv",
  pausiert: "Pausiert",
  abgeschlossen: "Abgeschlossen",
};

const STATUS_COLORS: Record<ClientStatus, string> = {
  neu: "bg-blue-100 text-blue-700",
  in_bearbeitung: "bg-yellow-100 text-yellow-700",
  aktiv: "bg-green-100 text-green-700",
  pausiert: "bg-gray-100 text-gray-600",
  abgeschlossen: "bg-purple-100 text-purple-700",
};

async function getClients(): Promise<Client[]> {
  try {
    const supabase = createServerClient();
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data as Client[]) ?? [];
  } catch {
    return [];
  }
}

export const revalidate = 0;

export default async function DashboardPage() {
  const clients = await getClients();

  const stats = {
    total: clients.length,
    aktiv: clients.filter((c) => c.status === "aktiv").length,
    neu: clients.filter((c) => c.status === "neu").length,
    in_bearbeitung: clients.filter((c) => c.status === "in_bearbeitung").length,
  };

  return (
    <main className="min-h-screen p-6 lg:p-10">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Team-Dashboard</h1>
            <p className="text-gray-500 mt-1">Kundenübersicht & Status</p>
          </div>
          <Link href="/onboarding" className="btn-primary">
            + Neuer Kunde
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Gesamt", value: stats.total, color: "text-gray-700" },
            { label: "Aktiv", value: stats.aktiv, color: "text-green-600" },
            { label: "Neu", value: stats.neu, color: "text-blue-600" },
            { label: "In Bearbeitung", value: stats.in_bearbeitung, color: "text-yellow-600" },
          ].map((s) => (
            <div key={s.label} className="card text-center">
              <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-sm text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Client List */}
        {clients.length === 0 ? (
          <div className="card text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-lg font-medium">Noch keine Kunden</p>
            <p className="text-sm mt-1">Starte das Onboarding für deinen ersten Kunden.</p>
          </div>
        ) : (
          <div className="card overflow-hidden p-0">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left px-6 py-4 font-semibold text-gray-600">Unternehmen</th>
                  <th className="text-left px-6 py-4 font-semibold text-gray-600 hidden md:table-cell">Branche</th>
                  <th className="text-left px-6 py-4 font-semibold text-gray-600 hidden lg:table-cell">Kontakt</th>
                  <th className="text-left px-6 py-4 font-semibold text-gray-600">Status</th>
                  <th className="text-right px-6 py-4 font-semibold text-gray-600">Aktionen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {clients.map((client) => (
                  <tr key={client.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900">{client.company_name}</div>
                      <div className="text-xs text-gray-400 mt-0.5">
                        {new Date(client.created_at).toLocaleDateString("de-DE")}
                      </div>
                    </td>
                    <td className="px-6 py-4 hidden md:table-cell text-gray-600">{client.industry}</td>
                    <td className="px-6 py-4 hidden lg:table-cell">
                      <div>{client.contact_name}</div>
                      <div className="text-xs text-gray-400">{client.contact_email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[client.status]}`}>
                        {STATUS_LABELS[client.status]}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
