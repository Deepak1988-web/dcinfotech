import { supabase } from '../lib/supabase';
import type { Customer, Report, ReportDetail, ReportType, ReportWithDetails } from '../types';

export interface ReportRowInput {
  customer: Customer;
  previousPoints: number;
  currentTotalPoints: number;
  actualPoints: number;
}

export interface CreateReportInput {
  customerId: string;
  reportType: ReportType;
  startDate: string;
  endDate: string;
  percentage: number;
  rows: ReportRowInput[];
}

export function calculateReport(rows: ReportRowInput[], percentage: number) {
  const totalPositivePoints = rows.reduce((sum, row) => sum + Math.max(0, row.actualPoints || 0), 0);
  const totalNegativePoints = rows.reduce((sum, row) => sum + Math.min(0, row.actualPoints || 0), 0);
  const netPoints = totalPositivePoints + totalNegativePoints;
  const calculatedNegativeValue = Math.sign(netPoints) * Math.ceil((Math.abs(netPoints) * percentage) / 100);
  const finalValue = calculatedNegativeValue;

  return {
    totalPositivePoints,
    totalNegativePoints,
    calculatedNegativeValue,
    finalValue,
  };
}

export async function createReport(input: CreateReportInput): Promise<ReportWithDetails> {
  const safeRows = input.rows.map((row) => ({
    ...row,
    previousPoints: Number.isFinite(row.previousPoints) ? row.previousPoints : 0,
    currentTotalPoints: Number.isFinite(row.currentTotalPoints) ? row.currentTotalPoints : 0,
    actualPoints: Number.isFinite(row.actualPoints) ? row.actualPoints : 0,
  }));
  const safePercentage = Number.isFinite(input.percentage) ? input.percentage : 0;
  const totals = calculateReport(safeRows, safePercentage);

  const { data: report, error: reportError } = await supabase
    .from('reports')
    .insert({
      customer_id: input.customerId,
      report_type: input.reportType,
      start_date: input.startDate,
      end_date: input.endDate,
      percentage: safePercentage,
      total_positive_points: totals.totalPositivePoints,
      total_negative_points: totals.totalNegativePoints,
      calculated_negative_value: totals.calculatedNegativeValue,
      final_value: totals.finalValue,
    })
    .select('*')
    .single<Report>();

  if (reportError) throw reportError;

  const detailRows = safeRows.map((row) => ({
    report_id: report.id,
    customer_id: row.customer.id,
    customer_code: row.customer.customer_id,
    mobile_number: row.customer.mobile_number,
    previous_points: row.previousPoints,
    current_total_points: row.currentTotalPoints,
    actual_points: row.actualPoints,
    points: row.actualPoints,
  }));

  const { data: details, error: detailsError } = await supabase
    .from('report_details')
    .insert(detailRows)
    .select('*')
    .returns<ReportDetail[]>();

  if (detailsError) throw detailsError;

  return { ...report, report_details: details ?? [] };
}

export async function listReportsForCustomer(customerId: string): Promise<Report[]> {
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function getLatestCustomerPointTotals(customerIds: string[]): Promise<Record<string, number>> {
  if (!customerIds.length) return {};

  const { data, error } = await supabase
    .from('report_details')
    .select('customer_id,current_total_points,points,created_at')
    .in('customer_id', customerIds)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).reduce<Record<string, number>>((totals, row) => {
    if (totals[row.customer_id] === undefined) {
      totals[row.customer_id] = Number(row.current_total_points ?? row.points ?? 0);
    }
    return totals;
  }, {});
}

export async function getReportWithDetails(reportId: string): Promise<ReportWithDetails> {
  const { data, error } = await supabase
    .from('reports')
    .select('*, report_details(*)')
    .eq('id', reportId)
    .single<ReportWithDetails>();

  if (error) throw error;
  return data;
}
