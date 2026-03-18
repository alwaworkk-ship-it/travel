import Link from "next/link";
import { createServerClient } from "@/lib/supabase-server";
import type { Client, ClientStatus } from "@/lib/types";

const STATUS_CONFIG: Record<ClientStatus, { label: string; color: string; dot: string }> = {
  neu: { label: "Neu", color: "bg-blue-100 text-blue-700", dot: "bg-blue-500" },
  kickoff_ausstehend: { label: "Kick-off ausstehend", color: "bg-yellow-100 text-yellow-700", dot: "bg-yellow-500" },
  aktiv: { label: "Aktiv", color: "bg-green-100 text-green-700", dot: "bg-green-500" },
  pausiert: { label: "Pausiert", color: "bg-gray-100 text-gray-600", dot: "bg-gray-400" },
  abgeschlossen: { label: "Abgeschlossen", color: "bg-purple-100 text-purple-700", dot: "bg-purple-500" },
};

async function getClients(): Promise<Client[]> {
  try {
    const supabase = createServerClient();
    const { data } = await supabase
      .from("clients")
      .select("*, checklist_items(id, checked)")
      .order("created_at", { ascending: false });
    return (data as Client[]) ?? [];
  } catch {
    return [];
  }
}

export const revalidate = 0;

export default async function DashboardPage() {
  const clients = await getClients();

  const stats = [
    { label: "Gesamt", value: clients.length, color: "text-gray-800" },
    { label: "Aktiv", value: clients.filter((c) => c.status === "aktiv").length, color: "text-green-600" },
    { label: "Neu", value: clients.filter((c) => c.status === "neu").length, color: "text-blue-600" },
    { label: "Kick-off ausstehend", value: clients.filter((c) => c.status === "kickoff_ausstehend").length, color: "text-yellow-600" },
  ];

  return (
    <main className="p-6 lg:p-10">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">Kundenübersicht</h1>
            <p className="text-gray-500 text-sm mt-0.5">{clients.length} Kunden insgesamt</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((s) => (
            <div key={s.label} className="card text-center py-5">
              <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-400 mt-1 font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Client Cards */}
        {clients.length === 0 ? (
          <div className="card text-center py-20">
            <p className="text-5xl mb-4">📭</p>
            <p className="text-lg font-semibold text-gray-600">Noch keine Kunden</p>
            <p className="text-sm text-gray-400 mt-1">Starte das Onboarding für deinen ersten Kunden.</p>
            <Link href="/onboarding" target="_blank" className="btn-primary inline-block mt-6">
              Onboarding starten
            </Link>
          </div>
        ) : (
          <ClientSearch clients={clients} />
        )}
      </div>
    </main>
  );
}

// ─── Client Search + Cards (client component) ─────────────────────────
function StatusBadge({ status }: { status: ClientStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function ChecklistProgress({ client }: { client: Client & { checklist_items?: { id: string; checked: boolean }[] } }) {
  const items = client.checklist_items ?? [];
  if (items.length === 0) return <span className="text-xs text-gray-400">–</span>;
  const done = items.filter((i) => i.checked).length;
  const pct = Math.round((done / items.length) * 100);
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-100 rounded-full h-1.5 w-16">
        <div className="bg-brand-500 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-500">{done}/{items.length}</span>
    </div>
  );
}

// Note: wrapping in a client component for search but still exported from server page
import ClientSearch from "@/components/ClientSearch";
