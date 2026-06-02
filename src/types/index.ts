export type UserRole = 'admin' | 'user';
export type ReportType = 'weekly' | 'monthly';

export interface AppUser {
  id: string;
  name: string;
  username: string;
  mobile: string | null;
  role: UserRole;
  created_at: string;
}

export interface AppUserWithPassword extends AppUser {
  password: string;
}

export interface Customer {
  id: string;
  customer_id: string;
  mobile_number: string;
  referred_by_customer_id: string | null;
  created_at: string;
  referred_by?: Pick<Customer, 'id' | 'customer_id' | 'mobile_number'> | null;
}

export interface Report {
  id: string;
  customer_id: string;
  report_type: ReportType;
  start_date: string;
  end_date: string;
  percentage: number;
  total_positive_points: number;
  total_negative_points: number;
  calculated_negative_value: number;
  final_value: number;
  created_at: string;
}

export interface ReportDetail {
  id: string;
  report_id: string;
  customer_id: string;
  customer_code: string;
  mobile_number: string;
  previous_points: number;
  current_total_points: number;
  actual_points: number;
  points: number;
  created_at: string;
}

export interface ReportWithDetails extends Report {
  report_details: ReportDetail[];
}

export interface PaginatedResult<T> {
  data: T[];
  count: number;
}
