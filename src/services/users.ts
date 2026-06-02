import { supabase } from '../lib/supabase';
import type { AppUser, AppUserWithPassword, PaginatedResult, UserRole } from '../types';

export interface CreateUserInput {
  name: string;
  username: string;
  password: string;
  mobile?: string;
  role: UserRole;
}

export interface UpdateUserInput {
  name: string;
  username: string;
  mobile?: string;
  role: UserRole;
}

const userColumns = 'id,name,username,mobile,role,created_at';

export async function loginWithUsername(username: string, password: string): Promise<AppUser> {
  const { data, error } = await supabase
    .from('app_users')
    .select(`${userColumns},password`)
    .eq('username', username.trim())
    .maybeSingle<AppUserWithPassword>();

  if (error) throw error;
  if (!data || data.password !== password) {
    throw new Error('Invalid username or password');
  }

  const { password: _password, ...user } = data;
  return user;
}

export async function createUser(input: CreateUserInput): Promise<AppUser> {
  const { data, error } = await supabase
    .from('app_users')
    .insert({
      name: input.name.trim(),
      username: input.username.trim(),
      password: input.password,
      mobile: input.mobile?.trim() || null,
      role: input.role,
    })
    .select(userColumns)
    .single<AppUser>();

  if (error) throw error;
  return data;
}

export async function listUsers(search: string, page: number, pageSize: number): Promise<PaginatedResult<AppUser>> {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  let query = supabase.from('app_users').select(userColumns, { count: 'exact' });

  if (search.trim()) {
    query = query.or(`name.ilike.%${search.trim()}%,username.ilike.%${search.trim()}%,mobile.ilike.%${search.trim()}%`);
  }

  const { data, error, count } = await query.order('created_at', { ascending: false }).range(from, to);
  if (error) throw error;

  return { data: data ?? [], count: count ?? 0 };
}

export async function updateUser(id: string, input: UpdateUserInput): Promise<AppUser> {
  const { data, error } = await supabase
    .from('app_users')
    .update({
      name: input.name.trim(),
      username: input.username.trim(),
      mobile: input.mobile?.trim() || null,
      role: input.role,
    })
    .eq('id', id)
    .select(userColumns)
    .single<AppUser>();

  if (error) throw error;
  return data;
}

export async function deleteUser(id: string): Promise<void> {
  const { error } = await supabase.from('app_users').delete().eq('id', id);
  if (error) throw error;
}
