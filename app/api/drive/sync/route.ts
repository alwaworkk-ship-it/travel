import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase-server";
import { uploadFileToDrive } from "@/lib/google-drive";
import type { UploadQueueItem } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60; // Vercel Pro: 60s, Free: 10s (process in batches)

const SUBFOLDER_NAMES = [
  "01_Logos", "02_Bilder", "03_Videos",
  "04_Fonts", "05_Dokumente", "06_Brand-Bible",
];

export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get("clientId");

  if (!clientId) {
    return NextResponse.json({ error: "clientId required" }, { status: 400 });
  }

  const supabase = createServerClient();

  // Get client drive info
  const { data: client } = await supabase
    .from("clients")
    .select("drive_folder_id, company_name")
    .eq("id", clientId)
    .single();

  if (!client?.drive_folder_id) {
    return NextResponse.json({ error: "Drive Ordner nicht gefunden" }, { status: 404 });
  }

  // Get pending queue items
  const { data: queue } = await supabase
    .from("upload_queue")
    .select("*")
    .eq("client_id", clientId)
    .eq("status", "pending")
    .limit(10); // Process in batches to respect Vercel timeout

  if (!queue || queue.length === 0) {
    return NextResponse.json({ message: "Keine Dateien in der Warteschlange" });
  }

  // Get subfolder IDs from Drive
  const { google } = await import("googleapis");
  const auth = new google.auth.JWT(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!,
    undefined,
    process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
    ["https://www.googleapis.com/auth/drive"]
  );
  const drive = google.drive({ version: "v3", auth });

  const { data: subfolderList } = await drive.files.list({
    q: `'${client.drive_folder_id}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    fields: "files(id, name)",
  });

  const subfolderMap: Record<string, string> = {};
  for (const f of subfolderList?.files ?? []) {
    if (f.name && f.id) subfolderMap[f.name] = f.id;
  }

  // Process each queued file
  const results = await Promise.allSettled(
    (queue as UploadQueueItem[]).map(async (item) => {
      // Mark as processing
      await supabase.from("upload_queue").update({ status: "processing" }).eq("id", item.id);

      try {
        // Download from Supabase Storage
        const { data: fileData, error: dlError } = await supabase.storage
          .from("onboarding-assets")
          .download(item.storage_path);

        if (dlError || !fileData) throw new Error("Storage download failed");

        const buffer = Buffer.from(await fileData.arrayBuffer());
        const folderId = subfolderMap[item.target_drive_folder] ?? subfolderMap["05_Dokumente"];

        if (!folderId) throw new Error(`Subfolder ${item.target_drive_folder} not found`);

        const driveFileId = await uploadFileToDrive(
          buffer,
          item.original_filename,
          item.mime_type,
          folderId
        );

        await supabase.from("upload_queue").update({ status: "done" }).eq("id", item.id);
        return { id: item.id, driveFileId };
      } catch (err) {
        await supabase.from("upload_queue").update({ status: "error" }).eq("id", item.id);
        throw err;
      }
    })
  );

  const succeeded = results.filter((r) => r.status === "fulfilled").length;
  const failed = results.filter((r) => r.status === "rejected").length;

  return NextResponse.json({
    processed: queue.length,
    succeeded,
    failed,
  });
}
