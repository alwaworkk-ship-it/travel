"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase-browser";
import type { ChecklistItem, Client } from "@/lib/types";
import Link from "next/link";

const DEFAULT_ITEMS = [
  "Kick-off Call Termin vereinbart",
  "Briefing-Dokument versendet",
  "Zugänge zu Social-Media-Konten erhalten",
  "Google Drive Ordner angelegt und geteilt",
  "Brand Assets erhalten und sortiert",
  "Brand Bible erstellt",
  "Content-Strategie besprochen",
  "Erster Content-Plan erstellt",
  "Redaktionsplan für Monat 1 freigegeben",
  "Reporting-Template eingerichtet",
  "Regelmäßiger Meeting-Termin vereinbart",
  "Onboarding abgeschlossen – Kunde aktiv",
];

export default function ChecklistPage() {
  const { clientId } = useParams<{ clientId: string }>();
  const supabase = createBrowserClient();

  const [client, setClient] = useState<Client | null>(null);
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newLabel, setNewLabel] = useState("");

  const loadData = useCallback(async () => {
    const [{ data: c }, { data: ch }] = await Promise.all([
      supabase.from("clients").select("*").eq("id", clientId).single(),
      supabase
        .from("checklist_items")
        .select("*")
        .eq("client_id", clientId)
        .order("order_index"),
    ]);
    if (c) setClient(c as Client);

    if (ch && ch.length > 0) {
      setItems(ch as ChecklistItem[]);
    } else {
      // Seed default items
      const toInsert = DEFAULT_ITEMS.map((label, i) => ({
        client_id: clientId,
        label,
        checked: false,
        order_index: i,
      }));
      const { data: inserted } = await supabase
        .from("checklist_items")
        .insert(toInsert)
        .select();
      if (inserted) setItems(inserted as ChecklistItem[]);
    }
    setLoading(false);
  }, [clientId, supabase]);

  useEffect(() => { loadData(); }, [loadData]);

  const toggle = async (item: ChecklistItem) => {
    const updated = { ...item, checked: !item.checked };
    setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)));
    await supabase.from("checklist_items").update({ checked: updated.checked }).eq("id", item.id);
  };

  const addItem = async () => {
    if (!newLabel.trim()) return;
    const payload = {
      client_id: clientId,
      label: newLabel.trim(),
      checked: false,
      order_index: items.length,
    };
    const { data } = await supabase.from("checklist_items").insert(payload).select().single();
    if (data) setItems((prev) => [...prev, data as ChecklistItem]);
    setNewLabel("");
  };

  const checkedCount = items.filter((i) => i.checked).length;
  const progress = items.length ? Math.round((checkedCount / items.length) * 100) : 0;

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-400">Lädt…</div>;

  return (
    <main className="min-h-screen p-6 lg:p-10">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <Link href="/dashboard" className="text-sm text-brand-500 hover:underline mb-1 block">← Dashboard</Link>
          <h1 className="text-2xl font-bold">Kick-off Checkliste</h1>
          {client && <p className="text-gray-500">{client.company_name}</p>}
        </div>

        {/* Progress */}
        <div className="card mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">Fortschritt</span>
            <span className="text-sm font-bold text-brand-600">{checkedCount} / {items.length}</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-3">
            <div
              className="bg-brand-500 h-3 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-gray-400 mt-1">{progress}% abgeschlossen</p>
        </div>

        {/* Items */}
        <div className="card space-y-2 mb-6">
          {items.map((item) => (
            <label
              key={item.id}
              className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer group transition-colors"
            >
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => toggle(item)}
                className="mt-0.5 w-5 h-5 rounded border-gray-300 text-brand-500 accent-brand-500 cursor-pointer flex-shrink-0"
              />
              <span className={`text-sm ${item.checked ? "line-through text-gray-400" : "text-gray-700"}`}>
                {item.label}
              </span>
            </label>
          ))}
        </div>

        {/* Add item */}
        <div className="card">
          <p className="text-sm font-medium text-gray-600 mb-3">Eigenen Punkt hinzufügen</p>
          <div className="flex gap-2">
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addItem()}
              className="input-field flex-1"
              placeholder="Neuer Checkpoint…"
            />
            <button onClick={addItem} className="btn-primary px-4">+</button>
          </div>
        </div>
      </div>
    </main>
  );
}
