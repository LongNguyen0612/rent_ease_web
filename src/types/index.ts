export interface Room {
  id: string;
  room_number: string;
  room_price: number;
  electric_price_per_unit: number;
  water_price_per_unit: number;
  status: "available" | "occupied";
  checkin_date: string | null;
  created_at: string;
  updated_at: string;
  tenants: TenantInRoom[];
}

export interface TenantInRoom {
  id: string;
  name: string | null;
  phone_number: string;
}

export interface Tenant {
  id: string;
  phone_number: string;
  name: string | null;
  created_at: string;
  updated_at: string;
}

export interface Bill {
  id: string;
  room_id: string;
  tenant_id: string;
  billing_month: string;
  room_price: number;
  electric_old: number;
  electric_new: number;
  electric_used: number;
  electric_unit_price: number;
  electric_total: number;
  water_old: number;
  water_new: number;
  water_used: number;
  water_unit_price: number;
  water_total: number;
  total_amount: number;
  status: "UNPAID" | "PENDING_PAYMENT" | "PAID";
  payment_confirmed_at: string | null;
  payment_proof_url: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
  room_number?: string;
  tenant_name?: string;
}

export interface MeterReading {
  id: string;
  room_id: string;
  reading_date: string;
  electric_reading: number;
  water_reading: number;
  scan_image_url: string | null;
  created_at: string;
}

export interface Document {
  id: string;
  tenant_id: string;
  document_type:
    | "cccd_front"
    | "cccd_back"
    | "temporary_residence"
    | "temporary_absence"
    | "rental_contract";
  file_url: string;
  original_filename: string;
  uploaded_at: string;
}

export interface LandlordSettings {
  id: string;
  name: string | null;
  logo_url: string | null;
  phone_number: string;
  bank_account_number: string | null;
  bank_name: string | null;
  electric_price_per_unit: number;
  water_price_per_unit: number;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  address: string | null;
  room_count: number;
  tenant_count: number;
  created_at: string;
}

export interface OrganizationDetail extends OrganizationSummary {
  phone: string | null;
  electric_price_per_unit: number;
  water_price_per_unit: number;
  bank_account_number: string;
  bank_name: string;
  logo_url: string | null;
  landlords: UserSummary[];
}

export interface UserSummary {
  id: string;
  phone_number: string;
  name: string;
  role: "global" | "landlord" | "tenant";
  org_id: string | null;
  created_at: string;
}
