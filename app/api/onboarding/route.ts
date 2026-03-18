import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase-server";
import { createClientFolder, classifyFile, uploadFileToDrive } from "@/lib/google-drive";
import { sendOnboardingConfirmation, sendInternalNotification } from "@/lib/resend";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const fd = await req.formData();

    const get = (key: string) => fd.get(key) as string | null;

    const clientData = {
      company_name: get("company_name") ?? "",
      industry: get("industry") ?? "",
      website: get("website") ?? null,
      contact_name: get("contact_name") ?? "",
      contact_email: get("contact_email") ?? "",
      contact_phone: get("contact_phone") ?? null,
      platforms: (get("platforms") ?? "").split(",").filter(Boolean),
      goals: get("goals") ?? "",
      target_audience: get("target_audience") ?? "",
      brand_colors: get("brand_colors") ?? null,
      brand_fonts: get("brand_fonts") ?? null,
      brand_voice: get("brand_voice") ?? null,
      brand_values: get("brand_values") ?? null,
      status: "neu" as const,
    };

    // Validate required fields
    if (!clientData.company_name || !clientData.contact_email) {
      return NextResponse.json({ error: "Pflichtfelder fehlen" }, { status: 400 });
    }

    // 1. Save client to Supabase
    const supabase = createServerClient();
    const { data: client, error: dbError } = await supabase
      .from("clients")
      .insert(clientData)
      .select()
      .single();

    if (dbError) {
      console.error("Supabase error:", dbError);
      return NextResponse.json({ error: "Datenbankfehler" }, { status: 500 });
    }

    // 2. Create Google Drive folder structure
    let driveFolderUrl: string | undefined;
    let subfolders: Record<string, string> = {};

    try {
      const { rootFolderId, subfolders: sf } = await createClientFolder(clientData.company_name);
      subfolders = sf;
      driveFolderUrl = `https://drive.google.com/drive/folders/${rootFolderId}`;

      await supabase
        .from("clients")
        .update({ drive_folder_id: rootFolderId })
        .eq("id", client.id);
    } catch (driveError) {
      console.error("Google Drive error:", driveError);
      // Continue – don't block the response if Drive fails
    }

    // 3. Upload files to Google Drive (sorted by type)
    const files = fd.getAll("files") as File[];
    if (files.length > 0 && Object.keys(subfolders).length > 0) {
      await Promise.allSettled(
        files.map(async (file) => {
          const targetFolder = classifyFile(file.name);
          const folderId = subfolders[targetFolder] ?? subfolders["05_Dokumente"];
          if (!folderId) return;

          const buffer = Buffer.from(await file.arrayBuffer());
          await uploadFileToDrive(buffer, file.name, file.type || "application/octet-stream", folderId);
        })
      );
    }

    // 4. Send confirmation emails
    try {
      await Promise.allSettled([
        sendOnboardingConfirmation({
          to: clientData.contact_email,
          contactName: clientData.contact_name,
          companyName: clientData.company_name,
          driveFolderUrl,
        }),
        sendInternalNotification({
          companyName: clientData.company_name,
          contactName: clientData.contact_name,
          contactEmail: clientData.contact_email,
          platforms: clientData.platforms.join(", "),
        }),
      ]);
    } catch (emailError) {
      console.error("Email error:", emailError);
    }

    return NextResponse.json({ success: true, clientId: client.id, driveFolderUrl });
  } catch (error) {
    console.error("Onboarding error:", error);
    return NextResponse.json({ error: "Interner Serverfehler" }, { status: 500 });
  }
}
