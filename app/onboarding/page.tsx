"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import UploadDropzone from "@/components/UploadDropzone";
import { createBrowserClient } from "@/lib/supabase-browser";
import type { OnboardingFormData, OnboardingStep, SocialAccount, UploadedFile } from "@/lib/types";

// ─── Validation ──────────────────────────────────────────────────────
const schema = z.object({
  company_name: z.string().min(2, "Pflichtfeld"),
  industry: z.string().min(2, "Pflichtfeld"),
  website: z.string().url("Bitte gültige URL").or(z.literal("")),
  contact_name: z.string().min(2, "Pflichtfeld"),
  contact_email: z.string().email("Ungültige E-Mail"),
  contact_phone: z.string().optional(),
  target_audience: z.string().min(5, "Pflichtfeld"),
  target_age: z.string().optional(),
  target_region: z.string().optional(),
  brand_voice: z.string().min(3, "Pflichtfeld"),
  tone_keywords: z.string().optional(),
  brand_values: z.string().optional(),
  content_pillars: z.string().min(5, "Bitte mindestens ein Thema angeben"),
  content_examples: z.string().optional(),
  competitor_examples: z.string().optional(),
  posting_frequency: z.string().optional(),
  platforms: z.array(z.string()).min(1, "Mindestens eine Plattform"),
  brand_colors: z.string().optional(),
  brand_fonts_description: z.string().optional(),
});

const PLATFORMS = ["Instagram", "TikTok", "Facebook", "LinkedIn", "YouTube", "Pinterest", "X / Twitter"];

const STEPS = [
  { label: "Kontakt", icon: "👤" },
  { label: "Zielgruppe", icon: "🎯" },
  { label: "Content", icon: "📝" },
  { label: "Zugänge", icon: "🔑" },
  { label: "Assets", icon: "🎨" },
];

// ─── Step bar ────────────────────────────────────────────────────────
function StepBar({ current }: { current: OnboardingStep }) {
  return (
    <div className="flex items-center justify-center mb-10 overflow-x-auto pb-1">
      {STEPS.map((s, i) => {
        const step = (i + 1) as OnboardingStep;
        const done = current > step;
        const active = current === step;
        return (
          <div key={step} className="flex items-center flex-shrink-0">
            <div className="flex flex-col items-center">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                done ? "bg-green-500 text-white" : active ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-400"
              }`}>
                {done ? "✓" : s.icon}
              </div>
              <span className={`text-xs mt-1 font-medium whitespace-nowrap ${active ? "text-brand-600" : "text-gray-400"}`}>
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`w-10 md:w-16 h-0.5 mx-1.5 mb-4 flex-shrink-0 ${done ? "bg-green-400" : "bg-gray-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────
export default function OnboardingPage() {
  const [step, setStep] = useState<OnboardingStep>(1);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [socialAccounts, setSocialAccounts] = useState<SocialAccount[]>([]);
  const [uploadFiles, setUploadFiles] = useState<UploadedFile[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadPhase, setUploadPhase] = useState<"idle" | "uploading" | "saving">("idle");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createBrowserClient();

  const {
    register,
    handleSubmit,
    trigger,
    formState: { errors },
  } = useForm<OnboardingFormData>({ resolver: zodResolver(schema) });

  const togglePlatform = (p: string) => {
    setSelectedPlatforms((prev) => prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]);
    // Sync social accounts list
    setSocialAccounts((prev) => {
      const exists = prev.find((a) => a.platform === p);
      if (exists) return prev.filter((a) => a.platform !== p);
      return [...prev, { platform: p, username: "", email: "", has_access: false }];
    });
  };

  const updateAccount = (idx: number, field: keyof SocialAccount, value: string | boolean) => {
    setSocialAccounts((prev) => prev.map((a, i) => i === idx ? { ...a, [field]: value } : a));
  };

  // Step-level validation
  const STEP_FIELDS: Record<OnboardingStep, (keyof OnboardingFormData)[]> = {
    1: ["company_name", "industry", "website", "contact_name", "contact_email", "contact_phone"],
    2: ["target_audience", "target_age", "target_region", "brand_voice", "tone_keywords", "brand_values"],
    3: ["content_pillars", "content_examples", "competitor_examples", "posting_frequency"],
    4: ["platforms"],
    5: ["brand_colors", "brand_fonts_description"],
  };

  const nextStep = async () => {
    const valid = await trigger(STEP_FIELDS[step]);
    if (step === 4 && selectedPlatforms.length === 0) return;
    if (valid) setStep((s) => Math.min(s + 1, 5) as OnboardingStep);
  };

  // Upload files to Supabase Storage and return paths
  const uploadToStorage = async (clientFolder: string): Promise<string[]> => {
    const paths: string[] = [];
    for (let i = 0; i < uploadFiles.length; i++) {
      const f = uploadFiles[i];
      const path = `${clientFolder}/${Date.now()}_${f.file.name}`;

      setUploadFiles((prev) =>
        prev.map((x, idx) => idx === i ? { ...x, status: "uploading", progress: 0 } : x)
      );

      // Use XHR for real progress tracking
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/onboarding-assets/${path}`;

        xhr.upload.addEventListener("progress", (e) => {
          if (e.lengthComputable) {
            const pct = Math.round((e.loaded / e.total) * 100);
            setUploadFiles((prev) =>
              prev.map((x, idx) => idx === i ? { ...x, progress: pct } : x)
            );
          }
        });

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            setUploadFiles((prev) =>
              prev.map((x, idx) => idx === i ? { ...x, status: "done", progress: 100, storagePath: path } : x)
            );
            paths.push(path);
            resolve();
          } else {
            setUploadFiles((prev) =>
              prev.map((x, idx) => idx === i ? { ...x, status: "error", error: "Upload fehlgeschlagen" } : x)
            );
            resolve(); // continue even if one fails
          }
        });

        xhr.addEventListener("error", () => {
          setUploadFiles((prev) =>
            prev.map((x, idx) => idx === i ? { ...x, status: "error", error: "Netzwerkfehler" } : x)
          );
          resolve();
        });

        xhr.open("POST", url);
        xhr.setRequestHeader("Authorization", `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`);
        xhr.setRequestHeader("x-upsert", "true");
        const fd = new FormData();
        fd.append("", f.file, f.file.name);
        xhr.send(fd);
      });
    }
    return paths;
  };

  const onSubmit = async (data: OnboardingFormData) => {
    if (selectedPlatforms.length === 0) return;
    setSubmitting(true);
    setError(null);

    try {
      const clientFolder = `${data.company_name.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`;

      // Phase 1: Upload files to Supabase Storage
      if (uploadFiles.length > 0) {
        setUploadPhase("uploading");
        await uploadToStorage(clientFolder);
      }

      // Phase 2: Save to backend
      setUploadPhase("saving");

      const uploadedPaths = uploadFiles
        .filter((f) => f.storagePath)
        .map((f) => ({ path: f.storagePath!, name: f.file.name, type: f.file.type }));

      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          platforms: selectedPlatforms,
          social_accounts: socialAccounts,
          asset_folder_path: clientFolder,
          uploaded_files: uploadedPaths,
        }),
      });

      if (!res.ok) throw new Error(await res.text());
      const result = await res.json();

      // Phase 3: Trigger async Drive sync (fire & forget — handles Vercel 10s timeout)
      if (result.clientId) {
        fetch(`/api/drive/sync?clientId=${result.clientId}`, { method: "POST" }).catch(() => null);
      }

      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Fehler beim Senden");
    } finally {
      setSubmitting(false);
      setUploadPhase("idle");
    }
  };

  // ── Done Screen ──────────────────────────────────────────────────
  if (done) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="card text-center max-w-md w-full">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-5xl">🎉</span>
          </div>
          <h2 className="text-2xl font-bold mb-3">Danke schön!</h2>
          <p className="text-gray-500 leading-relaxed">
            Dein Onboarding wurde erfolgreich abgeschickt. Du erhältst in Kürze eine Bestätigung
            per E-Mail. Wir freuen uns, mit dir zu arbeiten!
          </p>
        </div>
      </main>
    );
  }

  // ── Form ─────────────────────────────────────────────────────────
  return (
    <main className="min-h-screen py-12 px-4 bg-gray-50">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold">Kunden-Onboarding</h1>
          <p className="text-gray-500 mt-1">Schritt {step} von 5</p>
        </div>

        <StepBar current={step} />

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="card space-y-5">
            {/* ── Schritt 1: Kontaktdaten ── */}
            {step === 1 && (
              <>
                <h2 className="text-xl font-semibold">Kontaktdaten & Unternehmen</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="label">Firmenname *</label>
                    <input {...register("company_name")} className="input-field" placeholder="Musterfirma GmbH" />
                    {errors.company_name && <p className="text-red-500 text-sm mt-1">{errors.company_name.message}</p>}
                  </div>
                  <div>
                    <label className="label">Branche *</label>
                    <input {...register("industry")} className="input-field" placeholder="z.B. Mode, Gastronomie" />
                    {errors.industry && <p className="text-red-500 text-sm mt-1">{errors.industry.message}</p>}
                  </div>
                  <div>
                    <label className="label">Website</label>
                    <input {...register("website")} className="input-field" placeholder="https://www.example.de" />
                    {errors.website && <p className="text-red-500 text-sm mt-1">{errors.website.message}</p>}
                  </div>
                  <div>
                    <label className="label">Ansprechpartner *</label>
                    <input {...register("contact_name")} className="input-field" placeholder="Max Mustermann" />
                    {errors.contact_name && <p className="text-red-500 text-sm mt-1">{errors.contact_name.message}</p>}
                  </div>
                  <div>
                    <label className="label">Telefon</label>
                    <input {...register("contact_phone")} className="input-field" placeholder="+49 123 456789" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label">E-Mail *</label>
                    <input {...register("contact_email")} type="email" className="input-field" placeholder="max@example.de" />
                    {errors.contact_email && <p className="text-red-500 text-sm mt-1">{errors.contact_email.message}</p>}
                  </div>
                </div>
              </>
            )}

            {/* ── Schritt 2: Zielgruppe & Tonalität ── */}
            {step === 2 && (
              <>
                <h2 className="text-xl font-semibold">Zielgruppe & Tonalität</h2>
                <div>
                  <label className="label">Zielgruppe beschreiben *</label>
                  <textarea {...register("target_audience")} rows={3} className="input-field resize-none"
                    placeholder="Wer sind deine Wunschkunden? Was sind ihre Interessen, Probleme, Wünsche?" />
                  {errors.target_audience && <p className="text-red-500 text-sm mt-1">{errors.target_audience.message}</p>}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Altersgruppe</label>
                    <input {...register("target_age")} className="input-field" placeholder="z.B. 25–45 Jahre" />
                  </div>
                  <div>
                    <label className="label">Region / Markt</label>
                    <input {...register("target_region")} className="input-field" placeholder="z.B. DACH, Berlin" />
                  </div>
                </div>
                <div>
                  <label className="label">Markenstimme / Tonalität *</label>
                  <textarea {...register("brand_voice")} rows={3} className="input-field resize-none"
                    placeholder="z.B. professionell & seriös, locker & nahbar, inspirierend & motivierend…" />
                  {errors.brand_voice && <p className="text-red-500 text-sm mt-1">{errors.brand_voice.message}</p>}
                </div>
                <div>
                  <label className="label">Tone Keywords (kommagetrennt)</label>
                  <input {...register("tone_keywords")} className="input-field"
                    placeholder="z.B. authentisch, modern, warm, innovativ" />
                </div>
                <div>
                  <label className="label">Markenwerte</label>
                  <textarea {...register("brand_values")} rows={2} className="input-field resize-none"
                    placeholder="z.B. Nachhaltigkeit, Qualität, Transparenz…" />
                </div>
              </>
            )}

            {/* ── Schritt 3: Content-Themen & Beispiele ── */}
            {step === 3 && (
              <>
                <h2 className="text-xl font-semibold">Content-Themen & Strategie</h2>
                <div>
                  <label className="label">Content-Säulen / Hauptthemen *</label>
                  <textarea {...register("content_pillars")} rows={4} className="input-field resize-none"
                    placeholder={"z.B.:\n• Behind the Scenes\n• Produkt-Highlights\n• Kunden-Erfolgsgeschichten\n• Branchen-Tipps"} />
                  {errors.content_pillars && <p className="text-red-500 text-sm mt-1">{errors.content_pillars.message}</p>}
                </div>
                <div>
                  <label className="label">Beispiel-Content oder Inspiration (Links / Beschreibung)</label>
                  <textarea {...register("content_examples")} rows={3} className="input-field resize-none"
                    placeholder="Instagram-Accounts, Reels, Posts die dir gefallen…" />
                </div>
                <div>
                  <label className="label">Mitbewerber / Inspiration (kommagetrennt)</label>
                  <input {...register("competitor_examples")} className="input-field"
                    placeholder="z.B. @konkurrent1, @konkurrent2" />
                </div>
                <div>
                  <label className="label">Gewünschte Posting-Frequenz</label>
                  <select {...register("posting_frequency")} className="input-field">
                    <option value="">Bitte wählen…</option>
                    <option>1× pro Woche</option>
                    <option>3× pro Woche</option>
                    <option>5× pro Woche</option>
                    <option>Täglich</option>
                    <option>Nach Absprache</option>
                  </select>
                </div>
              </>
            )}

            {/* ── Schritt 4: Social-Media-Zugänge ── */}
            {step === 4 && (
              <>
                <h2 className="text-xl font-semibold">Social-Media-Zugänge</h2>
                <div>
                  <label className="label">Gewünschte Plattformen *</label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {PLATFORMS.map((p) => (
                      <button key={p} type="button" onClick={() => togglePlatform(p)}
                        className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                          selectedPlatforms.includes(p)
                            ? "bg-brand-500 text-white border-brand-500"
                            : "bg-white text-gray-600 border-gray-300 hover:border-brand-400"
                        }`}>
                        {p}
                      </button>
                    ))}
                  </div>
                  {selectedPlatforms.length === 0 && (
                    <p className="text-red-500 text-sm mt-2">Mindestens eine Plattform wählen</p>
                  )}
                </div>

                {socialAccounts.length > 0 && (
                  <div className="space-y-4 mt-2">
                    <p className="text-sm font-medium text-gray-600">Account-Details (optional, aber hilfreich):</p>
                    {socialAccounts.map((acc, i) => (
                      <div key={acc.platform} className="border border-gray-100 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-sm text-brand-600">{acc.platform}</span>
                          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                            <input type="checkbox" checked={acc.has_access}
                              onChange={(e) => updateAccount(i, "has_access", e.target.checked)}
                              className="accent-brand-500" />
                            Zugang vorhanden
                          </label>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="label text-xs">Benutzername / Handle</label>
                            <input value={acc.username} onChange={(e) => updateAccount(i, "username", e.target.value)}
                              className="input-field text-sm" placeholder="@username" />
                          </div>
                          <div>
                            <label className="label text-xs">Login-E-Mail (optional)</label>
                            <input value={acc.email ?? ""} onChange={(e) => updateAccount(i, "email", e.target.value)}
                              type="email" className="input-field text-sm" placeholder="login@example.de" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* ── Schritt 5: Brand Assets ── */}
            {step === 5 && (
              <>
                <h2 className="text-xl font-semibold">Brand Assets hochladen</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Markenfarben (Hex-Codes)</label>
                    <input {...register("brand_colors")} className="input-field"
                      placeholder="#FF5733, #2C3E50" />
                  </div>
                  <div>
                    <label className="label">Schriftarten</label>
                    <input {...register("brand_fonts_description")} className="input-field"
                      placeholder="z.B. Montserrat Bold" />
                  </div>
                </div>

                <div>
                  <label className="label mb-2">Dateien hochladen</label>
                  <UploadDropzone files={uploadFiles} onChange={setUploadFiles} />
                  <p className="text-xs text-gray-400 mt-2">
                    SVG/AI/EPS → Logos · JPG/PNG → Bilder · MP4/MOV → Videos · TTF/OTF → Fonts · PDF/DOC → Dokumente
                  </p>
                </div>
              </>
            )}

            {/* Error */}
            {error && (
              <div className="bg-red-50 text-red-600 rounded-lg p-3 text-sm">{error}</div>
            )}

            {/* Submitting status */}
            {submitting && (
              <div className="bg-brand-50 text-brand-700 rounded-lg p-3 text-sm flex items-center gap-2">
                <span className="animate-spin">↻</span>
                {uploadPhase === "uploading"
                  ? "Dateien werden hochgeladen…"
                  : "Daten werden gespeichert…"}
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between pt-4 border-t border-gray-100">
              {step > 1 ? (
                <button type="button" onClick={() => setStep((s) => (s - 1) as OnboardingStep)} className="btn-secondary">
                  ← Zurück
                </button>
              ) : <div />}

              {step < 5 ? (
                <button type="button" onClick={nextStep} className="btn-primary">
                  Weiter →
                </button>
              ) : (
                <button type="submit" disabled={submitting || selectedPlatforms.length === 0} className="btn-primary">
                  {submitting ? "Wird gesendet…" : "Onboarding abschicken ✓"}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
