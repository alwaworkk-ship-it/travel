import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase-server";
import { createClientFolder, classifyFile } from "@/lib/google-drive";
import { sendOnboardingConfirmation, sendInternalNotification } from "@/lib/resend";

export const runtime = "nodejs";
export const maxDuration = 30;

interface UploadedFileRef {
  path: string;
  name: string;
  type: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const {
      company_name, industry, website,
      contact_name, contact_email, contact_phone,
      target_audience, target_age, target_region,
      brand_voice, tone_keywords, brand_values,
      content_pillars, content_examples, competitor_examples, posting_frequency,
      platforms, social_accounts,
      brand_colors, brand_fonts_description,
      asset_folder_path, uploaded_files,
    } = body;

    if (!company_name || !contact_email) {
      return NextResponse.json({ error: "Pflichtfelder fehlen" }, { status: 400 });
    }

    const supabase = createServerClient();

    // 1. Save client
    const { data: client, error: dbError } = await supabase
      .from("clients")
      .insert({
        company_name, industry, website: website || null,
        contact_name, contact_email, contact_phone: contact_phone || null,
        target_audience, target_age: target_age || null, target_region: target_region || null,
        brand_voice, tone_keywords: tone_keywords || null, brand_values: brand_values || null,
        content_pillars: content_pillars || null, content_examples: content_examples || null,
        competitor_examples: competitor_examples || null, posting_frequency: posting_frequency || null,
        platforms: platforms ?? [],
        social_accounts: social_accounts ?? [],
        brand_colors: brand_colors || null,
        brand_fonts_description: brand_fonts_description || null,
        asset_folder_path: asset_folder_path || null,
        status: "neu",
      })
      .select()
      .single();

    if (dbError || !client) {
      console.error("Supabase insert error:", dbError);
      return NextResponse.json({ error: "Datenbankfehler" }, { status: 500 });
    }

    // 2. Create Google Drive folder structure (fast – just folder creation)
    let driveFolderUrl: string | undefined;
    let rootFolderId: string | undefined;

    try {
      const now = new Date();
      const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      const folderName = `${company_name} – ${monthStr}`;
      const result = await createClientFolder(folderName);
      rootFolderId = result.rootFolderId;
      driveFolderUrl = `https://drive.google.com/drive/folders/${rootFolderId}`;

      await supabase
        .from("clients")
        .update({ drive_folder_id: rootFolderId, drive_folder_url: driveFolderUrl })
        .eq("id", client.id);
    } catch (driveError) {
      console.error("Drive folder creation error:", driveError);
      // Non-fatal – continue
    }

    // 3. Queue files for async Drive upload
    if (uploaded_files?.length > 0 && rootFolderId) {
      const queueItems = (uploaded_files as UploadedFileRef[]).map((f) => ({
        client_id: client.id,
        storage_path: f.path,
        original_filename: f.name,
        mime_type: f.type || "application/octet-stream",
        target_drive_folder: classifyFile(f.name),
        status: "pending",
      }));

      await supabase.from("upload_queue").insert(queueItems);
    }

    // 4. Send emails (non-blocking)
    Promise.allSettled([
      sendOnboardingConfirmation({
        to: contact_email,
        contactName: contact_name,
        companyName: company_name,
        driveFolderUrl,
      }),
      sendInternalNotification({
        companyName: company_name,
        contactName: contact_name,
        contactEmail: contact_email,
        platforms: (platforms as string[]).join(", "),
      }),
    ]).catch(console.error);

    return NextResponse.json({
      success: true,
      clientId: client.id,
      driveFolderUrl,
    });
  } catch (error) {
    console.error("Onboarding error:", error);
    return NextResponse.json({ error: "Interner Serverfehler" }, { status: 500 });
  }
}
