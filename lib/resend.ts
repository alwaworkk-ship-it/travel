import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendOnboardingConfirmation({
  to,
  contactName,
  companyName,
  driveFolderUrl,
}: {
  to: string;
  contactName: string;
  companyName: string;
  driveFolderUrl?: string;
}) {
  await resend.emails.send({
    from: "Onboarding <onboarding@youragency.de>",
    to,
    subject: `Willkommen bei uns – ${companyName}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #4f6ef7;">Willkommen, ${contactName}! 🎉</h1>
        <p>Vielen Dank für dein Vertrauen. Wir haben dein Onboarding für <strong>${companyName}</strong> erfolgreich erhalten.</p>
        <p>Unser Team meldet sich in Kürze bei dir, um den nächsten Schritt zu planen.</p>
        ${driveFolderUrl ? `<p><a href="${driveFolderUrl}" style="color:#4f6ef7;">📁 Dein Google Drive Ordner</a></p>` : ""}
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
        <p style="color: #9ca3af; font-size: 12px;">Diese E-Mail wurde automatisch generiert.</p>
      </div>
    `,
  });
}

export async function sendInternalNotification({
  companyName,
  contactName,
  contactEmail,
  platforms,
}: {
  companyName: string;
  contactName: string;
  contactEmail: string;
  platforms: string;
}) {
  await resend.emails.send({
    from: "Onboarding System <onboarding@youragency.de>",
    to: "team@youragency.de",
    subject: `Neuer Kunde: ${companyName}`,
    html: `
      <div style="font-family: sans-serif;">
        <h2>Neuer Onboarding-Eintrag 🚀</h2>
        <table style="border-collapse: collapse; width: 100%;">
          <tr><td style="padding: 8px; color: #6b7280;">Firma</td><td style="padding: 8px; font-weight: bold;">${companyName}</td></tr>
          <tr><td style="padding: 8px; color: #6b7280;">Kontakt</td><td style="padding: 8px;">${contactName}</td></tr>
          <tr><td style="padding: 8px; color: #6b7280;">E-Mail</td><td style="padding: 8px;">${contactEmail}</td></tr>
          <tr><td style="padding: 8px; color: #6b7280;">Plattformen</td><td style="padding: 8px;">${platforms}</td></tr>
        </table>
      </div>
    `,
  });
}
