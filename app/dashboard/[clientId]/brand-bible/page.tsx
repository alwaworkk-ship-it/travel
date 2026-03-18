"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { PDFDownloadLink } from "@react-pdf/renderer";
import { BrandBiblePDF } from "@/components/BrandBiblePDF";
import { createBrowserClient } from "@/lib/supabase-browser";
import type { BrandBible, Client } from "@/lib/types";
import Link from "next/link";

const SECTIONS: { key: keyof BrandBible; label: string; placeholder: string }[] = [
  { key: "mission", label: "Mission", placeholder: "Was ist der Zweck der Marke?" },
  { key: "vision", label: "Vision", placeholder: "Wohin entwickelt sich die Marke in Zukunft?" },
  { key: "values", label: "Markenwerte", placeholder: "Welche Werte stehen für die Marke?" },
  { key: "tone_of_voice", label: "Tone of Voice", placeholder: "Wie kommuniziert die Marke?" },
  { key: "content_pillars", label: "Content-Säulen", placeholder: "Über welche Themen wird kommuniziert?" },
  { key: "visual_guidelines", label: "Visuelle Richtlinien", placeholder: "Farben, Schriften, Bildstil…" },
  { key: "dos", label: "Do's", placeholder: "Was passt zur Marke?" },
  { key: "donts", label: "Don'ts", placeholder: "Was passt nicht zur Marke?" },
];

export default function BrandBiblePage() {
  const { clientId } = useParams<{ clientId: string }>();
  const supabase = createBrowserClient();

  const [client, setClient] = useState<Client | null>(null);
  const [bible, setBible] = useState<Partial<BrandBible>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [{ data: c }, { data: b }] = await Promise.all([
        supabase.from("clients").select("*").eq("id", clientId).single(),
        supabase.from("brand_bibles").select("*").eq("client_id", clientId).single(),
      ]);
      if (c) setClient(c as Client);
      if (b) setBible(b as BrandBible);
      setLoading(false);
    }
    load();
  }, [clientId, supabase]);

  const save = async () => {
    setSaving(true);
    const payload = { ...bible, client_id: clientId, updated_at: new Date().toISOString() };
    if (bible.id) {
      await supabase.from("brand_bibles").update(payload).eq("id", bible.id);
    } else {
      const { data } = await supabase.from("brand_bibles").insert(payload).select().single();
      if (data) setBible(data as BrandBible);
    }
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-400">Lädt…</div>;

  return (
    <main className="min-h-screen p-6 lg:p-10">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <Link href="/dashboard" className="text-sm text-brand-500 hover:underline mb-1 block">← Dashboard</Link>
            <h1 className="text-2xl font-bold">Brand Bible</h1>
            {client && <p className="text-gray-500">{client.company_name}</p>}
          </div>
          <div className="flex gap-3">
            {client && bible.mission && (
              <PDFDownloadLink
                document={<BrandBiblePDF client={client} bible={bible as BrandBible} />}
                fileName={`brand-bible-${client.company_name.toLowerCase().replace(/\s+/g, "-")}.pdf`}
              >
                {({ loading: pdfLoading }) => (
                  <button className="btn-secondary text-sm" disabled={pdfLoading}>
                    {pdfLoading ? "Generiert…" : "📄 PDF Export"}
                  </button>
                )}
              </PDFDownloadLink>
            )}
            <button onClick={save} disabled={saving} className="btn-primary text-sm">
              {saved ? "✓ Gespeichert" : saving ? "Speichert…" : "Speichern"}
            </button>
          </div>
        </div>

        <div className="grid gap-5">
          {SECTIONS.map(({ key, label, placeholder }) => (
            <div key={key} className="card">
              <label className="label text-base font-semibold mb-2">{label}</label>
              <textarea
                rows={4}
                value={(bible[key] as string) ?? ""}
                onChange={(e) => setBible((b) => ({ ...b, [key]: e.target.value }))}
                className="input-field resize-y"
                placeholder={placeholder}
              />
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <button onClick={save} disabled={saving} className="btn-primary">
            {saved ? "✓ Gespeichert" : saving ? "Speichert…" : "Brand Bible speichern"}
          </button>
        </div>
      </div>
    </main>
  );
}
