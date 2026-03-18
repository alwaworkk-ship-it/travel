"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import { createBrowserClient } from "@/lib/supabase-browser";
import type { BrandBible, Client } from "@/lib/types";

// Load PDF components lazily (they use browser APIs)
const PDFDownloadLink = dynamic(
  () => import("@react-pdf/renderer").then((m) => m.PDFDownloadLink),
  { ssr: false, loading: () => <button className="btn-secondary text-sm opacity-50">PDF wird geladen…</button> }
);

// PDF template (imported dynamically to avoid SSR issues)
import { BrandBiblePDF } from "@/components/BrandBiblePDF";

// ─── Auto-populate from client data ──────────────────────────────────
function buildInitialBible(client: Client): Partial<BrandBible> {
  return {
    values: client.brand_values ?? undefined,
    tone_of_voice: [
      client.brand_voice,
      client.tone_keywords ? `Keywords: ${client.tone_keywords}` : undefined,
    ]
      .filter(Boolean)
      .join("\n"),
    visual_guidelines: [
      client.brand_colors ? `Farben: ${client.brand_colors}` : undefined,
      client.brand_fonts_description ? `Schriften: ${client.brand_fonts_description}` : undefined,
    ]
      .filter(Boolean)
      .join("\n"),
    content_pillars: client.content_pillars ?? undefined,
  };
}

const SECTIONS: { key: keyof BrandBible; label: string; placeholder: string; rows: number }[] = [
  { key: "mission", label: "Mission", placeholder: "Was ist der Kernzweck dieser Marke?", rows: 3 },
  { key: "vision", label: "Vision", placeholder: "Wohin soll sich die Marke in Zukunft entwickeln?", rows: 3 },
  { key: "values", label: "Markenwerte", placeholder: "Welche Werte verkörpert die Marke?", rows: 3 },
  { key: "tone_of_voice", label: "Tone of Voice", placeholder: "Wie spricht die Marke? Welcher Ton wird verwendet?", rows: 4 },
  { key: "content_pillars", label: "Content-Säulen", placeholder: "Über welche Themen wird kommuniziert?", rows: 4 },
  { key: "visual_guidelines", label: "Visuelle Richtlinien", placeholder: "Farben, Schriften, Bildstil, Layout-Prinzipien…", rows: 4 },
  { key: "dos", label: "Do's ✓", placeholder: "Was passt zur Marke? Was sollte immer gemacht werden?", rows: 3 },
  { key: "donts", label: "Don'ts ✗", placeholder: "Was sollte niemals gemacht werden?", rows: 3 },
];

export default function BrandBiblePage() {
  const { clientId } = useParams<{ clientId: string }>();
  const supabase = createBrowserClient();

  const [client, setClient] = useState<Client | null>(null);
  const [bible, setBible] = useState<Partial<BrandBible>>({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingPdf, setSavingPdf] = useState(false);

  const load = useCallback(async () => {
    const [{ data: c }, { data: b }] = await Promise.all([
      supabase.from("clients").select("*").eq("id", clientId).single(),
      supabase.from("brand_bibles").select("*").eq("client_id", clientId).maybeSingle(),
    ]);
    if (c) {
      const clientData = c as Client;
      setClient(clientData);
      if (b) {
        setBible(b as BrandBible);
      } else {
        // Auto-populate from onboarding data
        setBible(buildInitialBible(clientData));
      }
    }
    setLoading(false);
  }, [clientId, supabase]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setSaving(true);
    const payload = { ...bible, client_id: clientId, updated_at: new Date().toISOString() };
    if ((bible as BrandBible).id) {
      await supabase.from("brand_bibles").update(payload).eq("id", (bible as BrandBible).id);
    } else {
      const { data } = await supabase.from("brand_bibles").insert(payload).select().single();
      if (data) setBible(data as BrandBible);
    }
    setSaving(false);
    setSavedMsg("Gespeichert ✓");
    setTimeout(() => setSavedMsg(""), 2000);
  };

  const savePdfToDrive = async () => {
    setSavingPdf(true);
    try {
      const res = await fetch("/api/brand-bible/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, bible }),
      });
      if (res.ok) {
        const { driveUrl } = await res.json();
        setSavedMsg(`PDF in Drive gespeichert ✓`);
        if (driveUrl) window.open(driveUrl, "_blank");
      }
    } catch {
      setSavedMsg("Fehler beim Speichern in Drive");
    } finally {
      setSavingPdf(false);
      setTimeout(() => setSavedMsg(""), 3000);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-400">Lädt…</div>;

  return (
    <main className="min-h-screen p-6 lg:p-10 bg-gray-50">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <Link href="/dashboard" className="text-sm text-brand-500 hover:underline mb-1 block">
              ← Dashboard
            </Link>
            <h1 className="text-2xl font-bold">Brand Bible</h1>
            {client && (
              <p className="text-gray-500 text-sm">
                {client.company_name} · {client.industry}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {savedMsg && (
              <span className="flex items-center text-sm text-green-600 font-medium">{savedMsg}</span>
            )}

            {/* Drive PDF Save */}
            <button
              onClick={savePdfToDrive}
              disabled={savingPdf}
              className="btn-secondary text-sm"
            >
              {savingPdf ? "Speichert…" : "📁 In Drive speichern"}
            </button>

            {/* Local PDF Download */}
            {client && (
              <PDFDownloadLink
                document={<BrandBiblePDF client={client} bible={bible as BrandBible} />}
                fileName={`brand-bible-${client.company_name.toLowerCase().replace(/\s+/g, "-")}.pdf`}
              >
                {({ loading: pdfLoading }) => (
                  <button className="btn-secondary text-sm" disabled={pdfLoading}>
                    {pdfLoading ? "Generiert…" : "📄 PDF herunterladen"}
                  </button>
                )}
              </PDFDownloadLink>
            )}

            <button onClick={save} disabled={saving} className="btn-primary text-sm">
              {saving ? "Speichert…" : "Speichern"}
            </button>
          </div>
        </div>

        {/* Client info banner */}
        {client && (
          <div className="card mb-6 bg-brand-50 border-brand-100">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-xs text-gray-400 font-medium mb-0.5">Zielgruppe</p>
                <p className="text-gray-700 line-clamp-2">{client.target_audience || "–"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium mb-0.5">Markenfarben</p>
                <p className="text-gray-700">{client.brand_colors || "–"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium mb-0.5">Plattformen</p>
                <p className="text-gray-700">{client.platforms?.join(", ") || "–"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium mb-0.5">Posting-Frequenz</p>
                <p className="text-gray-700">{client.posting_frequency || "–"}</p>
              </div>
            </div>
          </div>
        )}

        {/* Sections */}
        <div className="grid gap-5">
          {SECTIONS.map(({ key, label, placeholder, rows }) => (
            <div key={key} className="card">
              <label className="block font-semibold text-gray-800 mb-2">{label}</label>
              <textarea
                rows={rows}
                value={(bible[key] as string) ?? ""}
                onChange={(e) => setBible((b) => ({ ...b, [key]: e.target.value }))}
                className="input-field resize-y"
                placeholder={placeholder}
              />
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button onClick={savePdfToDrive} disabled={savingPdf} className="btn-secondary">
            {savingPdf ? "Speichert…" : "📁 In Drive speichern"}
          </button>
          <button onClick={save} disabled={saving} className="btn-primary">
            {saving ? "Speichert…" : "Brand Bible speichern"}
          </button>
        </div>
      </div>
    </main>
  );
}
