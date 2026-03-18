import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 to-white">
      <div className="text-center max-w-lg px-6">
        <div className="mb-8">
          <div className="w-16 h-16 bg-brand-500 rounded-2xl mx-auto mb-4 flex items-center justify-center">
            <svg className="w-9 h-9 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Willkommen</h1>
          <p className="text-gray-500">Social-Media-Agentur Onboarding-Plattform</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/onboarding" className="btn-primary text-center">
            Onboarding starten
          </Link>
          <Link href="/dashboard" className="btn-secondary text-center">
            Team-Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
