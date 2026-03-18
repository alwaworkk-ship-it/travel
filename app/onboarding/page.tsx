"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { OnboardingFormData, OnboardingStep } from "@/lib/types";

// ─── Validation Schema ───────────────────────────────────────────────
const schema = z.object({
  company_name: z.string().min(2, "Pflichtfeld"),
  industry: z.string().min(2, "Pflichtfeld"),
  website: z.string().url("Bitte gültige URL eingeben").or(z.literal("")),
  contact_name: z.string().min(2, "Pflichtfeld"),
  contact_email: z.string().email("Ungültige E-Mail-Adresse"),
  contact_phone: z.string().optional(),
  platforms: z.array(z.string()).min(1, "Mindestens eine Plattform wählen"),
  goals: z.string().min(10, "Bitte beschreibe die Ziele etwas ausführlicher"),
  target_audience: z.string().min(5, "Pflichtfeld"),
  brand_colors: z.string().optional(),
  brand_fonts: z.string().optional(),
  brand_voice: z.string().optional(),
  brand_values: z.string().optional(),
});

const PLATFORMS = ["Instagram", "TikTok", "Facebook", "LinkedIn", "YouTube", "Pinterest", "X / Twitter"];

const STEPS = [
  { label: "Unternehmen", icon: "🏢" },
  { label: "Kontakt", icon: "👤" },
  { label: "Social Media", icon: "📱" },
  { label: "Brand Assets", icon: "🎨" },
];

// ─── Step Progress Bar ────────────────────────────────────────────────
function StepBar({ current }: { current: OnboardingStep }) {
  return (
    <div className="flex items-center justify-center mb-10">
      {STEPS.map((s, i) => {
        const step = (i + 1) as OnboardingStep;
        const done = current > step;
        const active = current === step;
        return (
          <div key={step} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                  done
                    ? "bg-green-500 text-white"
                    : active
                    ? "bg-brand-500 text-white"
                    : "bg-gray-200 text-gray-400"
                }`}
              >
                {done ? "✓" : s.icon}
              </div>
              <span className={`text-xs mt-1 font-medium ${active ? "text-brand-600" : "text-gray-400"}`}>
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`w-16 h-0.5 mx-2 mb-4 ${done ? "bg-green-400" : "bg-gray-200"}`} />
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
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    trigger,
    formState: { errors },
  } = useForm<OnboardingFormData>({
    resolver: zodResolver(schema),
    defaultValues: { platforms: [] },
  });

  const togglePlatform = (p: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  const nextStep = async () => {
    const fields: Record<OnboardingStep, (keyof OnboardingFormData)[]> = {
      1: ["company_name", "industry", "website"],
      2: ["contact_name", "contact_email", "contact_phone"],
      3: ["goals", "target_audience"],
      4: ["brand_colors", "brand_fonts", "brand_voice", "brand_values"],
    };
    const valid = await trigger(fields[step]);
    if (valid) setStep((s) => (s < 4 ? ((s + 1) as OnboardingStep) : s));
  };

  const onSubmit = async (data: OnboardingFormData) => {
    if (selectedPlatforms.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      Object.entries({ ...data, platforms: selectedPlatforms.join(",") }).forEach(([k, v]) => {
        if (v !== undefined && v !== null) fd.append(k, String(v));
      });
      files.forEach((f) => fd.append("files", f));

      const res = await fetch("/api/onboarding", { method: "POST", body: fd });
      if (!res.ok) throw new Error(await res.text());
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Fehler beim Senden");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="card text-center max-w-md w-full">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">✅</span>
          </div>
          <h2 className="text-2xl font-bold mb-2">Vielen Dank!</h2>
          <p className="text-gray-500">
            Dein Onboarding wurde erfolgreich abgeschickt. Wir melden uns bald bei dir.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold">Kunden-Onboarding</h1>
          <p className="text-gray-500 mt-1">Schritt {step} von 4</p>
        </div>

        <StepBar current={step} />

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="card space-y-5">
            {/* ── Schritt 1: Unternehmen ── */}
            {step === 1 && (
              <>
                <h2 className="text-xl font-semibold">Unternehmensdaten</h2>
                <div>
                  <label className="label">Firmenname *</label>
                  <input {...register("company_name")} className="input-field" placeholder="Musterfirma GmbH" />
                  {errors.company_name && <p className="text-red-500 text-sm mt-1">{errors.company_name.message}</p>}
                </div>
                <div>
                  <label className="label">Branche *</label>
                  <input {...register("industry")} className="input-field" placeholder="z.B. Mode, Gastronomie, Tech…" />
                  {errors.industry && <p className="text-red-500 text-sm mt-1">{errors.industry.message}</p>}
                </div>
                <div>
                  <label className="label">Website</label>
                  <input {...register("website")} className="input-field" placeholder="https://www.example.de" />
                  {errors.website && <p className="text-red-500 text-sm mt-1">{errors.website.message}</p>}
                </div>
              </>
            )}

            {/* ── Schritt 2: Kontakt ── */}
            {step === 2 && (
              <>
                <h2 className="text-xl font-semibold">Ansprechpartner</h2>
                <div>
                  <label className="label">Name *</label>
                  <input {...register("contact_name")} className="input-field" placeholder="Max Mustermann" />
                  {errors.contact_name && <p className="text-red-500 text-sm mt-1">{errors.contact_name.message}</p>}
                </div>
                <div>
                  <label className="label">E-Mail *</label>
                  <input {...register("contact_email")} type="email" className="input-field" placeholder="max@example.de" />
                  {errors.contact_email && <p className="text-red-500 text-sm mt-1">{errors.contact_email.message}</p>}
                </div>
                <div>
                  <label className="label">Telefon</label>
                  <input {...register("contact_phone")} className="input-field" placeholder="+49 123 456789" />
                </div>
              </>
            )}

            {/* ── Schritt 3: Social Media ── */}
            {step === 3 && (
              <>
                <h2 className="text-xl font-semibold">Social-Media-Strategie</h2>
                <div>
                  <label className="label">Gewünschte Plattformen *</label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {PLATFORMS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => togglePlatform(p)}
                        className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                          selectedPlatforms.includes(p)
                            ? "bg-brand-500 text-white border-brand-500"
                            : "bg-white text-gray-600 border-gray-300 hover:border-brand-400"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  {selectedPlatforms.length === 0 && (
                    <p className="text-red-500 text-sm mt-1">Mindestens eine Plattform wählen</p>
                  )}
                </div>
                <div>
                  <label className="label">Ziele & Wünsche *</label>
                  <textarea
                    {...register("goals")}
                    rows={4}
                    className="input-field resize-none"
                    placeholder="Was möchtest du mit Social Media erreichen?"
                  />
                  {errors.goals && <p className="text-red-500 text-sm mt-1">{errors.goals.message}</p>}
                </div>
                <div>
                  <label className="label">Zielgruppe *</label>
                  <textarea
                    {...register("target_audience")}
                    rows={3}
                    className="input-field resize-none"
                    placeholder="Wer sind deine Wunschkunden? Alter, Interessen, Region…"
                  />
                  {errors.target_audience && <p className="text-red-500 text-sm mt-1">{errors.target_audience.message}</p>}
                </div>
              </>
            )}

            {/* ── Schritt 4: Brand ── */}
            {step === 4 && (
              <>
                <h2 className="text-xl font-semibold">Brand & Assets</h2>
                <div>
                  <label className="label">Markenfarben (Hex-Codes)</label>
                  <input {...register("brand_colors")} className="input-field" placeholder="#FF5733, #2C3E50" />
                </div>
                <div>
                  <label className="label">Schriftarten</label>
                  <input {...register("brand_fonts")} className="input-field" placeholder="z.B. Montserrat, Lato" />
                </div>
                <div>
                  <label className="label">Markenstimme / Tonalität</label>
                  <textarea
                    {...register("brand_voice")}
                    rows={3}
                    className="input-field resize-none"
                    placeholder="z.B. professionell & seriös, locker & nahbar, inspirierend…"
                  />
                </div>
                <div>
                  <label className="label">Markenwerte</label>
                  <textarea
                    {...register("brand_values")}
                    rows={3}
                    className="input-field resize-none"
                    placeholder="z.B. Nachhaltigkeit, Innovation, Qualität…"
                  />
                </div>
                <div>
                  <label className="label">Brand Assets hochladen</label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-brand-400 transition-colors">
                    <input
                      type="file"
                      multiple
                      accept="image/*,video/*,.pdf,.ai,.eps,.svg,.ttf,.otf,.woff,.woff2"
                      onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
                      className="hidden"
                      id="file-upload"
                    />
                    <label htmlFor="file-upload" className="cursor-pointer">
                      <div className="text-4xl mb-2">📁</div>
                      <p className="text-sm font-medium text-gray-600">Dateien auswählen oder hierher ziehen</p>
                      <p className="text-xs text-gray-400 mt-1">Logos, Bilder, Videos, Fonts, Dokumente (max. 50 MB)</p>
                    </label>
                    {files.length > 0 && (
                      <div className="mt-3 text-left space-y-1">
                        {files.map((f) => (
                          <div key={f.name} className="flex items-center gap-2 text-sm text-gray-600">
                            <span>📎</span> {f.name} ({(f.size / 1024 / 1024).toFixed(1)} MB)
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {error && (
              <div className="bg-red-50 text-red-600 rounded-lg p-3 text-sm">{error}</div>
            )}

            {/* Navigation */}
            <div className="flex justify-between pt-4 border-t border-gray-100">
              {step > 1 ? (
                <button type="button" onClick={() => setStep((s) => (s - 1) as OnboardingStep)} className="btn-secondary">
                  Zurück
                </button>
              ) : (
                <div />
              )}

              {step < 4 ? (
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
