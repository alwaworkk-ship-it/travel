import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase-server";
import { savePdfToDrive } from "@/lib/google-drive";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const { clientId, bible } = await req.json();

    if (!clientId) {
      return NextResponse.json({ error: "clientId required" }, { status: 400 });
    }

    const supabase = createServerClient();

    // Get client + drive folder info
    const { data: client } = await supabase
      .from("clients")
      .select("*")
      .eq("id", clientId)
      .single();

    if (!client) {
      return NextResponse.json({ error: "Kunde nicht gefunden" }, { status: 404 });
    }

    // Generate PDF server-side using @react-pdf/renderer
    const { renderToBuffer } = await import("@react-pdf/renderer");
    const { BrandBiblePDF } = await import("@/components/BrandBiblePDF");
    const React = await import("react");

    const pdfBuffer = await renderToBuffer(
      React.createElement(BrandBiblePDF, { client, bible })
    );

    const filename = `Brand-Bible-${client.company_name.replace(/[^a-zA-Z0-9]/g, "-")}.pdf`;

    // Find 06_Brand-Bible subfolder in Drive
    let driveFileId: string | undefined;
    let driveUrl: string | undefined;

    if (client.drive_folder_id) {
      try {
        const fileId = await savePdfToDrive(
          pdfBuffer,
          filename,
          client.drive_folder_id
        );
        driveFileId = fileId;
        driveUrl = `https://drive.google.com/file/d/${fileId}/view`;

        // Save Drive file ID to brand_bible record
        await supabase
          .from("brand_bibles")
          .upsert({ client_id: clientId, ...bible, pdf_drive_file_id: fileId, updated_at: new Date().toISOString() })
          .eq("client_id", clientId);
      } catch (driveErr) {
        console.error("Drive PDF save error:", driveErr);
      }
    }

    return NextResponse.json({ success: true, driveFileId, driveUrl, filename });
  } catch (error) {
    console.error("PDF generation error:", error);
    return NextResponse.json({ error: "PDF-Generierung fehlgeschlagen" }, { status: 500 });
  }
}
