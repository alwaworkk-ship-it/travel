export type ClientStatus =
  | "neu"
  | "in_bearbeitung"
  | "aktiv"
  | "pausiert"
  | "abgeschlossen";

export interface Client {
  id: string;
  created_at: string;
  // Schritt 1: Unternehmen
  company_name: string;
  industry: string;
  website?: string;
  // Schritt 2: Kontakt
  contact_name: string;
  contact_email: string;
  contact_phone?: string;
  // Schritt 3: Social Media
  platforms: string[];
  goals: string;
  target_audience: string;
  // Schritt 4: Brand
  brand_colors?: string;
  brand_fonts?: string;
  brand_voice?: string;
  brand_values?: string;
  // Status
  status: ClientStatus;
  drive_folder_id?: string;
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

export type OnboardingStep = 1 | 2 | 3 | 4;

export interface OnboardingFormData {
  // Schritt 1
  company_name: string;
  industry: string;
  website: string;
  // Schritt 2
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  // Schritt 3
  platforms: string[];
  goals: string;
  target_audience: string;
  // Schritt 4
  brand_colors: string;
  brand_fonts: string;
  brand_voice: string;
  brand_values: string;
  files: FileList | null;
}
