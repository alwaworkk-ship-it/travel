import { NextRequest, NextResponse } from "next/server";
import { createClientFolder } from "@/lib/google-drive";
import { createServerClient } from "@/lib/supabase-server";

export const runtime = "nodejs";

// POST /api/drive – manually trigger folder creation for an existing client
export async function POST(req: NextRequest) {
  try {
    const { clientId } = await req.json();
    if (!clientId) return NextResponse.json({ error: "clientId required" }, { status: 400 });

    const supabase = createServerClient();
    const { data: client, error } = await supabase
      .from("clients")
      .select("company_name")
      .eq("id", clientId)
      .single();

    if (error || !client) {
      return NextResponse.json({ error: "Kunde nicht gefunden" }, { status: 404 });
    }

    const { rootFolderId } = await createClientFolder(client.company_name);

    await supabase
      .from("clients")
      .update({ drive_folder_id: rootFolderId })
      .eq("id", clientId);

    return NextResponse.json({
      success: true,
      folderUrl: `https://drive.google.com/drive/folders/${rootFolderId}`,
    });
  } catch (error) {
    console.error("Drive API error:", error);
    return NextResponse.json({ error: "Fehler beim Erstellen des Ordners" }, { status: 500 });
  }
}
