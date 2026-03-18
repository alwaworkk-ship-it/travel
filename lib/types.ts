export type ClientStatus =
  | "neu"
  | "kickoff_ausstehend"
  | "aktiv"
  | "pausiert"
  | "abgeschlossen";

export interface SocialAccount {
  platform: string;
  username: string;
  email?: string;
  has_access: boolean;
}

export interface Client {
  id: string;
  created_at: string;
  // Schritt 1: Kontaktdaten
  company_name: string;
  industry: string;
  website?: string;
  contact_name: string;
  contact_email: string;
  contact_phone?: string;
  // Schritt 2: Zielgruppe & Tonalität
  target_audience: string;
  target_age?: string;
  target_region?: string;
  brand_voice: string;
  tone_keywords?: string;
  brand_values?: string;
  // Schritt 3: Content-Themen & Beispiele
  content_pillars?: string;
  content_examples?: string;
  competitor_examples?: string;
  posting_frequency?: string;
  // Schritt 4: Social-Media-Zugänge
  platforms: string[];
  social_accounts?: SocialAccount[];
  // Schritt 5: Brand Assets (stored as Supabase Storage paths)
  brand_colors?: string;
  brand_fonts_description?: string;
  asset_folder_path?: string;
  // Status & Drive
  status: ClientStatus;
  drive_folder_id?: string;
  drive_folder_url?: string;
  notes?: string;
}

export interface BrandBible {
  id: string;
  client_id: string;
  mission?: string;
  vision?: string;
  values?: string;
  tone_of_voice?: string;
  visual_guidelines?: string;
  content_pillars?: string;
  dos?: string;
  donts?: string;
  pdf_drive_file_id?: string;
  created_at: string;
  updated_at: string;
}

export interface ChecklistItem {
  id: string;
  client_id: string;
  label: string;
  checked: boolean;
  order_index: number;
}

export interface UploadQueueItem {
  id: string;
  client_id: string;
  storage_path: string;
  original_filename: string;
  mime_type: string;
  target_drive_folder: string;
  status: "pending" | "processing" | "done" | "error";
  created_at: string;
}

// ── Form types ────────────────────────────────────────────────────────
export type OnboardingStep = 1 | 2 | 3 | 4 | 5;

export interface OnboardingFormData {
  // Step 1
  company_name: string;
  industry: string;
  website: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  // Step 2
  target_audience: string;
  target_age: string;
  target_region: string;
  brand_voice: string;
  tone_keywords: string;
  brand_values: string;
  // Step 3
  content_pillars: string;
  content_examples: string;
  competitor_examples: string;
  posting_frequency: string;
  // Step 4
  platforms: string[];
  social_accounts: SocialAccount[];
  // Step 5
  brand_colors: string;
  brand_fonts_description: string;
}

export interface UploadedFile {
  file: File;
  storagePath?: string;
  progress: number;
  status: "idle" | "uploading" | "done" | "error";
  error?: string;
}
