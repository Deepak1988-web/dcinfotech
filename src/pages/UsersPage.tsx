import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { DataTable } from '../components/DataTable';
import { Field, Input, Select } from '../components/Form';
import { Modal } from '../components/Modal';
import { Pagination } from '../components/Pagination';
import { ErrorState, LoadingState } from '../components/Status';
import { useAuth } from '../context/AuthContext';
import { createUser, deleteUser, listUsers, updateUser } from '../services/users';
import type { AppUser, UserRole } from '../types';

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const pageSize = 10;

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await listUsers(search, page, pageSize);
      setUsers(result.data);
      setCount(result.count);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function handleDelete(user: AppUser) {
    if (user.id === currentUser?.id) {
      setError('You cannot delete the user you are currently logged in with.');
      return;
    }

    const confirmed = window.confirm(`Delete user "${user.username}"? This cannot be undone.`);
    if (!confirmed) return;

    setDeletingUserId(user.id);
    setError('');
    try {
      await deleteUser(user.id);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete user.');
    } finally {
      setDeletingUserId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-950 dark:text-white">Users</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Create and manage admin dashboard users.</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={16} />
          New User
        </Button>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 p-4 dark:border-slate-800">
          <Input placeholder="Search by name, username, or mobile" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </div>
        {error ? <div className="p-4"><ErrorState message={error} /></div> : null}
        {loading ? (
          <div className="p-4"><LoadingState /></div>
        ) : (
          <>
            <DataTable
              data={users}
              emptyMessage="No users found."
              columns={[
                { header: 'Name', cell: (user) => <span className="font-bold">{user.name}</span> },
                { header: 'Username', cell: (user) => user.username },
                { header: 'Mobile', cell: (user) => user.mobile || '-' },
                { header: 'Role', cell: (user) => <Badge tone={user.role === 'admin' ? 'blue' : 'neutral'}>{user.role}</Badge> },
                { header: 'Created', cell: (user) => new Date(user.created_at).toLocaleDateString() },
                {
                  header: 'Action',
                  cell: (user) => (
                    <div className="flex flex-wrap gap-2">
                      <Button variant="secondary" className="h-9" onClick={() => setEditingUser(user)}>
                        <Pencil size={15} />
                        Edit
                      </Button>
                      <Button variant="danger" className="h-9" disabled={deletingUserId === user.id} onClick={() => void handleDelete(user)}>
                        <Trash2 size={15} />
                        {deletingUserId === user.id ? 'Deleting...' : 'Delete'}
                      </Button>
                    </div>
                  ),
                },
              ]}
            />
            <Pagination page={page} pageSize={pageSize} total={count} onPageChange={setPage} />
          </>
        )}
      </section>

      {modalOpen ? <UserFormModal onClose={() => setModalOpen(false)} onSaved={() => { setModalOpen(false); void loadUsers(); }} /> : null}
      {editingUser ? <UserFormModal user={editingUser} onClose={() => setEditingUser(null)} onSaved={() => { setEditingUser(null); void loadUsers(); }} /> : null}
    </div>
  );
}

function UserFormModal({ user, onClose, onSaved }: { user?: AppUser; onClose: () => void; onSaved: () => void }) {
  const isEditing = Boolean(user);
  const [form, setForm] = useState({
    name: user?.name ?? '',
    username: user?.username ?? '',
    password: '',
    mobile: user?.mobile ?? '',
    role: user?.role ?? ('user' as UserRole),
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!form.name.trim() || !form.username.trim() || !form.role || (!isEditing && !form.password)) {
      setError(isEditing ? 'Name, username, and role are required.' : 'Name, username, password, and role are required.');
      return;
    }

    setSaving(true);
    try {
      if (user) {
        await updateUser(user.id, form);
      } else {
        await createUser(form);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create user.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={isEditing ? 'Edit user' : 'Create user'} onClose={onClose} width="max-w-xl">
      <form className="space-y-4" onSubmit={handleSubmit}>
        {error ? <ErrorState message={error} /> : null}
        <Field label="Name"><Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
        <Field label="Username"><Input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} /></Field>
        {!isEditing ? (
          <Field label="Password"><Input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></Field>
        ) : null}
        <Field label="Mobile optional"><Input value={form.mobile} onChange={(event) => setForm({ ...form, mobile: event.target.value })} /></Field>
        <Field label="Role">
          <Select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as UserRole })}>
            <option value="user">user</option>
            <option value="admin">admin</option>
          </Select>
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button disabled={saving}>{saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create User'}</Button>
        </div>
      </form>
    </Modal>
  );
}
