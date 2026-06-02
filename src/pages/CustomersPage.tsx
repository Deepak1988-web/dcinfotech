import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Download, Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { CustomerSearchSelect } from '../components/CustomerSearchSelect';
import { DataTable } from '../components/DataTable';
import { Field, Input } from '../components/Form';
import { Modal } from '../components/Modal';
import { Pagination } from '../components/Pagination';
import { ErrorState, LoadingState } from '../components/Status';
import { createCustomer, deleteCustomer, listCustomers, updateCustomer } from '../services/customers';
import { getReportWithDetails, listReportsForCustomer } from '../services/reports';
import type { Customer, Report, ReportWithDetails } from '../types';

export function CustomersPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [combinedCsvOpen, setCombinedCsvOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [deletingCustomerId, setDeletingCustomerId] = useState<string | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await listCustomers(search, page, pageSize);
      setCustomers(result.data);
      setCount(result.count);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load customers.');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  async function handleDelete(customer: Customer) {
    const confirmed = window.confirm(`Delete customer "${customer.customer_id}"? Reports for this customer will also be deleted.`);
    if (!confirmed) return;

    setDeletingCustomerId(customer.id);
    setError('');
    try {
      await deleteCustomer(customer.id);
      await loadCustomers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete customer.');
    } finally {
      setDeletingCustomerId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-950 dark:text-white">Customers</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage customer IDs, mobile numbers, and direct referrals.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setCombinedCsvOpen(true)}>
            <Download size={16} />
            Combined CSV
          </Button>
          <Button onClick={() => setModalOpen(true)}>
            <Plus size={16} />
            New Customer
          </Button>
        </div>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 p-4 dark:border-slate-800">
          <Input placeholder="Search customer ID or mobile" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </div>
        {error ? <div className="p-4"><ErrorState message={error} /></div> : null}
        {loading ? (
          <div className="p-4"><LoadingState /></div>
        ) : (
          <>
            <DataTable
              data={customers}
              emptyMessage="No customers found."
              columns={[
                { header: 'Customer ID', cell: (customer) => <span className="font-bold">{customer.customer_id}</span> },
                { header: 'Mobile', cell: (customer) => customer.mobile_number },
                { header: 'Referred By', cell: (customer) => customer.referred_by?.customer_id || '-' },
                { header: 'Created', cell: (customer) => new Date(customer.created_at).toLocaleDateString() },
                {
                  header: 'Action',
                  cell: (customer) => (
                    <div className="flex flex-wrap gap-2">
                      <Button variant="secondary" className="h-9" onClick={() => navigate(`/customers/${customer.id}`)}>
                        <Eye size={15} />
                        Details
                      </Button>
                      <Button variant="secondary" className="h-9" onClick={() => setEditingCustomer(customer)}>
                        <Pencil size={15} />
                        Edit
                      </Button>
                      <Button variant="danger" className="h-9" disabled={deletingCustomerId === customer.id} onClick={() => void handleDelete(customer)}>
                        <Trash2 size={15} />
                        {deletingCustomerId === customer.id ? 'Deleting...' : 'Delete'}
                      </Button>
                    </div>
                  ),
                },
              ]}
            />
            <Pagination
              page={page}
              pageSize={pageSize}
              total={count}
              onPageChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
              showPageSize
            />
          </>
        )}
      </section>

      {modalOpen ? <CustomerFormModal onClose={() => setModalOpen(false)} onSaved={() => { setModalOpen(false); void loadCustomers(); }} /> : null}
      {combinedCsvOpen ? <CombinedReportsCsvModal onClose={() => setCombinedCsvOpen(false)} /> : null}
      {editingCustomer ? <CustomerFormModal customer={editingCustomer} onClose={() => setEditingCustomer(null)} onSaved={() => { setEditingCustomer(null); void loadCustomers(); }} /> : null}
    </div>
  );
}

function CombinedReportsCsvModal({ onClose }: { onClose: () => void }) {
  const [selectedCustomers, setSelectedCustomers] = useState<Customer[]>([]);
  const [customerToAdd, setCustomerToAdd] = useState<Customer | null>(null);
  const [reportsByCustomer, setReportsByCustomer] = useState<Record<string, Report[]>>({});
  const [selectedReportIds, setSelectedReportIds] = useState<Record<string, string>>({});
  const [loadingReports, setLoadingReports] = useState<Record<string, boolean>>({});
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  async function handleAddCustomer() {
    if (!customerToAdd) return;
    if (selectedCustomers.some((customer) => customer.id === customerToAdd.id)) {
      setCustomerToAdd(null);
      return;
    }

    setSelectedCustomers((current) => [...current, customerToAdd]);
    setLoadingReports((current) => ({ ...current, [customerToAdd.id]: true }));
    setError('');
    try {
      const reports = await listReportsForCustomer(customerToAdd.id);
      setReportsByCustomer((current) => ({ ...current, [customerToAdd.id]: reports }));
      if (reports[0]) {
        setSelectedReportIds((current) => ({ ...current, [customerToAdd.id]: reports[0].id }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reports for selected customer.');
    } finally {
      setLoadingReports((current) => ({ ...current, [customerToAdd.id]: false }));
      setCustomerToAdd(null);
    }
  }

  function handleRemoveCustomer(customerId: string) {
    setSelectedCustomers((current) => current.filter((customer) => customer.id !== customerId));
    setSelectedReportIds((current) => {
      const next = { ...current };
      delete next[customerId];
      return next;
    });
  }

  async function handleDownload() {
    setError('');
    const missingReport = selectedCustomers.find((customer) => !selectedReportIds[customer.id]);
    if (!selectedCustomers.length) {
      setError('Select at least one customer.');
      return;
    }
    if (missingReport) {
      setError(`Select a report for ${missingReport.customer_id}.`);
      return;
    }

    setDownloading(true);
    try {
      const reportSections = await Promise.all(
        selectedCustomers.map(async (customer) => ({
          customer,
          report: await getReportWithDetails(selectedReportIds[customer.id]),
        })),
      );
      downloadCombinedReportsCsv(reportSections);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to download combined CSV.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Modal title="Download combined reports CSV" onClose={onClose} width="max-w-4xl">
      <div className="space-y-5">
        {error ? <ErrorState message={error} /> : null}
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Select Customer">
            <CustomerSearchSelect value={customerToAdd} onChange={setCustomerToAdd} />
          </Field>
          <Button disabled={!customerToAdd} onClick={handleAddCustomer}>Add</Button>
        </div>

        <DataTable
          data={selectedCustomers}
          emptyMessage="No customers selected."
          columns={[
            { header: 'Customer ID', cell: (customer) => <span className="font-bold">{customer.customer_id}</span> },
            { header: 'Mobile', cell: (customer) => customer.mobile_number },
            {
              header: 'Report',
              cell: (customer) => {
                const reports = reportsByCustomer[customer.id] ?? [];
                if (loadingReports[customer.id]) return 'Loading reports...';
                if (!reports.length) return <span className="font-semibold text-rose-600">No reports</span>;
                return (
                  <select
                    className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                    value={selectedReportIds[customer.id] ?? ''}
                    onChange={(event) => setSelectedReportIds({ ...selectedReportIds, [customer.id]: event.target.value })}
                  >
                    {reports.map((report) => (
                      <option key={report.id} value={report.id}>
                        {report.report_type} · {report.start_date} to {report.end_date} · {formatSigned(report.final_value)}
                      </option>
                    ))}
                  </select>
                );
              },
            },
            {
              header: 'Action',
              cell: (customer) => (
                <Button variant="danger" className="h-9" onClick={() => handleRemoveCustomer(customer.id)}>
                  Remove
                </Button>
              ),
            },
          ]}
        />

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button disabled={downloading || !selectedCustomers.length} onClick={handleDownload}>
            {downloading ? 'Preparing...' : 'Download CSV'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function CustomerFormModal({ customer, onClose, onSaved }: { customer?: Customer; onClose: () => void; onSaved: () => void }) {
  const isEditing = Boolean(customer);
  const [customerId, setCustomerId] = useState(customer?.customer_id ?? '');
  const [mobileNumber, setMobileNumber] = useState(customer?.mobile_number ?? '');
  const [referredBy, setReferredBy] = useState<Customer | Pick<Customer, 'id' | 'customer_id' | 'mobile_number'> | null>(customer?.referred_by ?? null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!customerId.trim() || !mobileNumber.trim()) {
      setError('Customer ID and mobile number are required.');
      return;
    }

    setSaving(true);
    try {
      if (customer) {
        await updateCustomer(customer.id, { customerId, mobileNumber, referredByCustomerId: referredBy?.id });
      } else {
        await createCustomer({ customerId, mobileNumber, referredByCustomerId: referredBy?.id });
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create customer.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={isEditing ? 'Edit customer' : 'Create customer'} onClose={onClose} width="max-w-xl">
      <form className="space-y-4" onSubmit={handleSubmit}>
        {error ? <ErrorState message={error} /> : null}
        <Field label="Customer ID"><Input value={customerId} onChange={(event) => setCustomerId(event.target.value)} /></Field>
        <Field label="Mobile Number"><Input value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value)} /></Field>
        <Field label="Referred By optional"><CustomerSearchSelect value={referredBy} onChange={setReferredBy} excludeId={customer?.id} /></Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button disabled={saving}>{saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Customer'}</Button>
        </div>
      </form>
    </Modal>
  );
}

function downloadCombinedReportsCsv(sections: Array<{ customer: Customer; report: ReportWithDetails }>) {
  const rows: Array<Array<string | number>> = [];

  sections.forEach(({ customer, report }, index) => {
    if (index > 0) rows.push([]);
    rows.push([`Customer: ${customer.customer_id}`]);
    rows.push([`Report: ${report.report_type} ${report.start_date} to ${report.end_date}`]);
    rows.push(['Id', 'Mobile', 'Actual Value']);
    report.report_details.forEach((detail) => {
      rows.push([
        detail.customer_code,
        detail.mobile_number,
        formatSigned(detail.actual_points ?? detail.points),
      ]);
    });
    rows.push(['Client Profit', '', formatSigned(report.final_value * -1)]);
  });

  const csv = rows.map((row) => row.map(escapeCsvValue).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'combined-reports.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function formatSigned(value: number) {
  if (value > 0) return `+${value}`;
  return String(value);
}

function escapeCsvValue(value: string | number) {
  const stringValue = String(value);
  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}
