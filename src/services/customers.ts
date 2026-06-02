import { supabase } from '../lib/supabase';
import type { Customer, PaginatedResult } from '../types';

export interface CreateCustomerInput {
  customerId: string;
  mobileNumber: string;
  referredByCustomerId?: string | null;
}

export interface UpdateCustomerInput {
  customerId: string;
  mobileNumber: string;
  referredByCustomerId?: string | null;
}

const customerColumns = 'id,customer_id,mobile_number,referred_by_customer_id,created_at';

export async function createCustomer(input: CreateCustomerInput): Promise<Customer> {
  const { data, error } = await supabase
    .from('customers')
    .insert({
      customer_id: input.customerId.trim(),
      mobile_number: input.mobileNumber.trim(),
      referred_by_customer_id: input.referredByCustomerId || null,
    })
    .select(customerColumns)
    .single<Customer>();

  if (error) throw error;
  return data;
}

export async function listCustomers(search: string, page: number, pageSize: number): Promise<PaginatedResult<Customer>> {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  let query = supabase
    .from('customers')
    .select(`${customerColumns}, referred_by:referred_by_customer_id(id,customer_id,mobile_number)`, { count: 'exact' });

  if (search.trim()) {
    query = query.or(`customer_id.ilike.%${search.trim()}%,mobile_number.ilike.%${search.trim()}%`);
  }

  const { data, error, count } = await query.order('created_at', { ascending: false }).range(from, to);
  if (error) throw error;

  return { data: (data ?? []) as unknown as Customer[], count: count ?? 0 };
}

export async function searchCustomers(search: string, limit = 8): Promise<Customer[]> {
  if (!search.trim()) return [];

  const { data, error } = await supabase
    .from('customers')
    .select(customerColumns)
    .or(`customer_id.ilike.%${search.trim()}%,mobile_number.ilike.%${search.trim()}%`)
    .order('customer_id')
    .limit(limit);

  if (error) throw error;
  return data ?? [];
}

export async function getCustomer(id: string): Promise<Customer> {
  const { data, error } = await supabase
    .from('customers')
    .select(`${customerColumns}, referred_by:referred_by_customer_id(id,customer_id,mobile_number)`)
    .eq('id', id)
    .single<Customer>();

  if (error) throw error;
  return data;
}

export async function listDirectReferrals(customerId: string): Promise<Customer[]> {
  const { data, error } = await supabase
    .from('customers')
    .select(customerColumns)
    .eq('referred_by_customer_id', customerId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function addReferral(parentCustomerId: string, referralCustomerId: string): Promise<Customer> {
  const { data, error } = await supabase
    .from('customers')
    .update({ referred_by_customer_id: parentCustomerId })
    .eq('id', referralCustomerId)
    .select(customerColumns)
    .single<Customer>();

  if (error) throw error;
  return data;
}

export async function removeReferral(referralCustomerId: string): Promise<Customer> {
  const { data, error } = await supabase
    .from('customers')
    .update({ referred_by_customer_id: null })
    .eq('id', referralCustomerId)
    .select(customerColumns)
    .single<Customer>();

  if (error) throw error;
  return data;
}

export async function updateCustomer(id: string, input: UpdateCustomerInput): Promise<Customer> {
  const { data, error } = await supabase
    .from('customers')
    .update({
      customer_id: input.customerId.trim(),
      mobile_number: input.mobileNumber.trim(),
      referred_by_customer_id: input.referredByCustomerId || null,
    })
    .eq('id', id)
    .select(customerColumns)
    .single<Customer>();

  if (error) throw error;
  return data;
}

export async function deleteCustomer(id: string): Promise<void> {
  const { error } = await supabase.from('customers').delete().eq('id', id);
  if (error) throw error;
}
