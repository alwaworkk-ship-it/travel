import { google } from "googleapis";

const SUBFOLDER_NAMES = [
  "01_Logos",
  "02_Bilder",
  "03_Videos",
  "04_Fonts",
  "05_Dokumente",
  "06_Brand-Bible",
];

function getAuth() {
  const credentials = {
    client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!,
    private_key: process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
  };
  return new google.auth.JWT(credentials.client_email, undefined, credentials.private_key, [
    "https://www.googleapis.com/auth/drive",
  ]);
}

export async function createClientFolder(companyName: string): Promise<{
  rootFolderId: string;
  subfolders: Record<string, string>;
}> {
  const auth = getAuth();
  const drive = google.drive({ version: "v3", auth });

  // Create root folder
  const rootRes = await drive.files.create({
    requestBody: {
      name: companyName,
      mimeType: "application/vnd.google-apps.folder",
      parents: [process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID!],
    },
    fields: "id",
  });
  const rootFolderId = rootRes.data.id!;

  // Create subfolders in parallel
  const subfolderResults = await Promise.all(
    SUBFOLDER_NAMES.map((name) =>
      drive.files
        .create({
          requestBody: {
            name,
            mimeType: "application/vnd.google-apps.folder",
            parents: [rootFolderId],
          },
          fields: "id,name",
        })
        .then((r) => ({ name, id: r.data.id! }))
    )
  );

  const subfolders = Object.fromEntries(subfolderResults.map((s) => [s.name, s.id]));
  return { rootFolderId, subfolders };
}

export function classifyFile(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  if (["svg", "ai", "eps"].includes(ext)) return "01_Logos";
  if (/logo/i.test(filename) && ["png", "jpg", "jpeg", "webp"].includes(ext)) return "01_Logos";
  if (["png", "jpg", "jpeg", "webp", "gif"].includes(ext)) return "02_Bilder";
  if (["mp4", "mov", "avi", "webm", "mkv"].includes(ext)) return "03_Videos";
  if (["ttf", "otf", "woff", "woff2"].includes(ext)) return "04_Fonts";
  if (["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "zip"].includes(ext)) return "05_Dokumente";
  return "05_Dokumente";
}

export async function savePdfToDrive(
  pdfBuffer: Buffer,
  filename: string,
  rootFolderId: string
): Promise<string> {
  const auth = getAuth();
  const drive = google.drive({ version: "v3", auth });

  // Find the 06_Brand-Bible subfolder
  const { data: folderList } = await drive.files.list({
    q: `'${rootFolderId}' in parents and name = '06_Brand-Bible' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    fields: "files(id)",
  });

  const brandBibleFolderId = folderList?.files?.[0]?.id ?? rootFolderId;

  const { Readable } = await import("stream");
  const stream = Readable.from(pdfBuffer);

  const res = await drive.files.create({
    requestBody: {
      name: filename,
      parents: [brandBibleFolderId],
    },
    media: {
      mimeType: "application/pdf",
      body: stream,
    },
    fields: "id",
  });
  return res.data.id!;
}

export async function uploadFileToDrive(
  fileBuffer: Buffer,
  filename: string,
  mimeType: string,
  folderId: string
): Promise<string> {
  const auth = getAuth();
  const drive = google.drive({ version: "v3", auth });

  const { Readable } = await import("stream");
  const stream = Readable.from(fileBuffer);

  const res = await drive.files.create({
    requestBody: {
      name: filename,
      parents: [folderId],
    },
    media: {
      mimeType,
      body: stream,
    },
    fields: "id",
  });
  return res.data.id!;
}
