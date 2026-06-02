import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, FileText, Link2, Unlink } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { DataTable } from '../components/DataTable';
import { Field, Input } from '../components/Form';
import { Modal } from '../components/Modal';
import { ErrorState, LoadingState } from '../components/Status';
import { CustomerSearchSelect } from '../components/CustomerSearchSelect';
import { addReferral, getCustomer, listDirectReferrals, removeReferral } from '../services/customers';
import { calculateReport, createReport, getLatestCustomerPointTotals, getReportWithDetails, listReportsForCustomer } from '../services/reports';
import type { ReportRowInput } from '../services/reports';
import type { Customer, Report, ReportType, ReportWithDetails } from '../types';

export function CustomerDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [referrals, setReferrals] = useState<Customer[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reportType, setReportType] = useState<ReportType | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [addReferralOpen, setAddReferralOpen] = useState(false);
  const [referralActionError, setReferralActionError] = useState('');
  const [updatingReferralId, setUpdatingReferralId] = useState<string | null>(null);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const [customerData, referralData, reportData] = await Promise.all([
        getCustomer(id),
        listDirectReferrals(id),
        listReportsForCustomer(id),
      ]);
      setCustomer(customerData);
      setReferrals(referralData);
      setReports(reportData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load customer details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  if (loading) return <LoadingState label="Loading customer details..." />;
  if (error) return <ErrorState message={error} />;
  if (!customer) return <ErrorState message="Customer not found." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Button variant="secondary" className="h-10 w-10 px-0" onClick={() => navigate('/customers')}>
            <ArrowLeft size={17} />
          </Button>
          <div>
            <h2 className="text-2xl font-black text-slate-950 dark:text-white">{customer.customer_id}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{customer.mobile_number}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setAddReferralOpen(true)}><Link2 size={16} />Add Referral</Button>
          <Button onClick={() => setReportType('weekly')}><CalendarDays size={16} />Generate Weekly Report</Button>
          <Button variant="secondary" onClick={() => setReportType('monthly')}><FileText size={16} />Generate Monthly Report</Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <InfoCard label="Mobile Number" value={customer.mobile_number} />
        <InfoCard label="Referred By" value={customer.referred_by?.customer_id || '-'} />
        <InfoCard label="Direct Referrals" value={String(referrals.length)} />
      </div>

      <section className="rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-black">Direct referrals</h3>
          <Button variant="secondary" className="h-9" onClick={() => setAddReferralOpen(true)}>
            <Link2 size={15} />
            Add Referral
          </Button>
        </div>
        {referralActionError ? <div className="p-4"><ErrorState message={referralActionError} /></div> : null}
        <DataTable
          data={referrals}
          emptyMessage="This customer has no direct referrals."
          columns={[
            { header: 'Customer ID', cell: (referral) => <span className="font-bold">{referral.customer_id}</span> },
            { header: 'Mobile', cell: (referral) => referral.mobile_number },
            { header: 'Created', cell: (referral) => new Date(referral.created_at).toLocaleDateString() },
            {
              header: 'Action',
              cell: (referral) => (
                <Button
                  variant="danger"
                  className="h-9"
                  disabled={updatingReferralId === referral.id}
                  onClick={async () => {
                    setReferralActionError('');
                    setUpdatingReferralId(referral.id);
                    try {
                      await removeReferral(referral.id);
                      await loadDetails();
                    } catch (err) {
                      setReferralActionError(err instanceof Error ? err.message : 'Unable to remove referral.');
                    } finally {
                      setUpdatingReferralId(null);
                    }
                  }}
                >
                  <Unlink size={15} />
                  {updatingReferralId === referral.id ? 'Removing...' : 'Remove'}
                </Button>
              ),
            },
          ]}
        />
      </section>

      <section className="rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <h3 className="font-black">Saved reports</h3>
        </div>
        <DataTable
          data={reports}
          emptyMessage="No saved reports for this customer."
          columns={[
            { header: 'Type', cell: (report) => <Badge tone={report.report_type === 'weekly' ? 'green' : 'blue'}>{report.report_type}</Badge> },
            { header: 'Period', cell: (report) => `${report.start_date} to ${report.end_date}` },
            { header: 'Positive', cell: (report) => report.total_positive_points },
            { header: 'Negative', cell: (report) => report.total_negative_points },
            { header: 'Final', cell: (report) => <span className="font-bold">{report.final_value}</span> },
            { header: 'Action', cell: (report) => <Button variant="secondary" className="h-9" onClick={() => setSelectedReportId(report.id)}>View</Button> },
          ]}
        />
      </section>

      {reportType ? (
        <GenerateReportModal
          reportType={reportType}
          customer={customer}
          referrals={referrals}
          onClose={() => setReportType(null)}
          onSaved={() => { setReportType(null); void loadDetails(); }}
        />
      ) : null}

      {addReferralOpen ? (
        <AddReferralModal
          customer={customer}
          onClose={() => setAddReferralOpen(false)}
          onSaved={() => { setAddReferralOpen(false); void loadDetails(); }}
        />
      ) : null}

      {selectedReportId ? <ReportDetailsModal reportId={selectedReportId} onClose={() => setSelectedReportId(null)} /> : null}
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-2 text-xl font-black text-slate-950 dark:text-white">{value}</p>
    </div>
  );
}

function AddReferralModal({
  customer,
  onClose,
  onSaved,
}: {
  customer: Customer;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave() {
    setError('');
    if (!selectedCustomer) {
      setError('Select a customer to add as a referral.');
      return;
    }

    setSaving(true);
    try {
      await addReferral(customer.id, selectedCustomer.id);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add referral.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={`Add referral to ${customer.customer_id}`} onClose={onClose} width="max-w-xl">
      <div className="space-y-4">
        {error ? <ErrorState message={error} /> : null}
        <Field label="Referral Customer">
          <CustomerSearchSelect value={selectedCustomer} onChange={setSelectedCustomer} excludeId={customer.id} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button disabled={!selectedCustomer || saving} onClick={handleSave}>
            {saving ? 'Saving...' : 'Add Referral'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function GenerateReportModal({
  reportType,
  customer,
  referrals,
  onClose,
  onSaved,
}: {
  reportType: ReportType;
  customer: Customer;
  referrals: Customer[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const reportCustomers = useMemo(() => [customer, ...referrals], [customer, referrals]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [percentage, setPercentage] = useState('');
  const [previousPoints, setPreviousPoints] = useState<Record<string, number>>({});
  const [currentTotals, setCurrentTotals] = useState<Record<string, string>>({});
  const [pointsLoading, setPointsLoading] = useState(true);
  const [summary, setSummary] = useState<ReturnType<typeof calculateReport> | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadPreviousPoints() {
      setPointsLoading(true);
      setError('');
      try {
        const totals = await getLatestCustomerPointTotals(reportCustomers.map((item) => item.id));
        if (!active) return;
        setPreviousPoints(totals);
        setCurrentTotals(Object.fromEntries(reportCustomers.map((item) => [item.id, '0'])));
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load previous report points.');
      } finally {
        if (active) setPointsLoading(false);
      }
    }
    void loadPreviousPoints();
    return () => {
      active = false;
    };
  }, [reportCustomers]);

  const rows: ReportRowInput[] = reportCustomers.map((item) => ({
    customer: item,
    previousPoints: previousPoints[item.id] ?? 0,
    currentTotalPoints: toNumber(currentTotals[item.id]),
    actualPoints: toNumber(currentTotals[item.id]) - (previousPoints[item.id] ?? 0),
  }));
  const liveTotals = calculateReport(rows, Number(percentage || 0));
  const liveNetPoints = liveTotals.totalPositivePoints + liveTotals.totalNegativePoints;
  const customerLastReportValue = previousPoints[customer.id] ?? 0;
  const canGenerate = startDate && endDate && percentage !== '' && !pointsLoading;

  async function handleGenerate() {
    setError('');
    if (!canGenerate) {
      setError('Start date, end date, and percentage are required.');
      return;
    }
    setSaving(true);
    try {
      const saved = await createReport({
        customerId: customer.id,
        reportType,
        startDate,
        endDate,
        percentage: Number(percentage),
        rows,
      });
      setSummary({
        totalPositivePoints: saved.total_positive_points,
        totalNegativePoints: saved.total_negative_points,
        calculatedNegativeValue: saved.calculated_negative_value,
        finalValue: saved.final_value,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save report.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={`Generate ${reportType} report`} onClose={onClose} width="max-w-5xl">
      <div className="space-y-5">
        {error ? <ErrorState message={error} /> : null}
        {summary ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950">
            <h3 className="font-black text-emerald-800 dark:text-emerald-200">Report saved</h3>
            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-4">
              <Metric label="Total +" value={formatSigned(summary.totalPositivePoints)} />
              <Metric label="Total -" value={formatSigned(summary.totalNegativePoints)} />
              <Metric label="Net" value={formatSigned(summary.totalPositivePoints + summary.totalNegativePoints)} />
              <Metric label="Final" value={formatSigned(summary.finalValue)} />
            </div>
            <div className="mt-4 flex justify-end">
              <Button onClick={onSaved}>Done</Button>
            </div>
          </div>
        ) : null}
        {!summary ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <Metric label="Customer" value={customer.customer_id} />
              <Metric label="Last report value" value={customerLastReportValue} />
              <Metric label="Rows included" value={reportCustomers.length} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Start Date"><Input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></Field>
              <Field label="End Date"><Input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></Field>
              <Field label="Percentage"><Input type="number" min="0" step="0.01" value={percentage} onChange={(event) => setPercentage(event.target.value)} /></Field>
            </div>
            {pointsLoading ? <LoadingState label="Loading previous report points..." /> : null}
            {!pointsLoading ? <div className="rounded-lg border border-slate-200 dark:border-slate-800">
              <DataTable
                data={rows}
                emptyMessage="No report rows available."
                columns={[
                  { header: 'Customer ID', cell: (row) => <span className="font-bold">{row.customer.customer_id}</span> },
                  { header: 'Mobile', cell: (row) => row.customer.mobile_number },
                  { header: 'Previous', cell: (row) => row.previousPoints },
                  {
                    header: 'Current Total',
                    cell: (row) => (
                      <Input
                        type="number"
                        step="0.01"
                        value={currentTotals[row.customer.id] ?? '0'}
                        onChange={(event) => setCurrentTotals({ ...currentTotals, [row.customer.id]: event.target.value })}
                      />
                    ),
                  },
                  {
                    header: 'Actual',
                    cell: (row) => (
                      <span className={row.actualPoints < 0 ? 'font-bold text-rose-600' : 'font-bold text-emerald-600'}>
                        {formatSigned(row.actualPoints)}
                      </span>
                    ),
                  },
                ]}
              />
            </div> : null}
            <div className="grid gap-3 sm:grid-cols-4">
              <Metric label="Total +" value={formatSigned(liveTotals.totalPositivePoints)} />
              <Metric label="Total -" value={formatSigned(liveTotals.totalNegativePoints)} />
              <Metric label="Net" value={formatSigned(liveNetPoints)} />
              <Metric label="Final value" value={formatSigned(liveTotals.finalValue)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={onClose}>Cancel</Button>
              <Button disabled={!canGenerate || saving} onClick={handleGenerate}>{saving ? 'Saving...' : 'Generate'}</Button>
            </div>
          </>
        ) : null}
      </div>
    </Modal>
  );
}

function ReportDetailsModal({ reportId, onClose }: { reportId: string; onClose: () => void }) {
  const [report, setReport] = useState<ReportWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadReport() {
      setLoading(true);
      try {
        setReport(await getReportWithDetails(reportId));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load report.');
      } finally {
        setLoading(false);
      }
    }
    void loadReport();
  }, [reportId]);

  function handleDownloadCsv() {
    if (!report) return;

    const rows = [
      ['Id', 'Mobile', 'Actual Value'],
      ...report.report_details.map((detail) => [
        detail.customer_code,
        detail.mobile_number,
        formatSigned(detail.actual_points ?? detail.points),
      ]),
      ['', '', ''],
      ['Client Profit', '', formatSigned(report.final_value * -1)],
    ];

    const csv = rows.map((row) => row.map(escapeCsvValue).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `report-${report.report_type}-${report.start_date}-${report.end_date}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <Modal title="Report details" onClose={onClose} width="max-w-5xl">
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {report ? (
        <div className="space-y-5">
          <div className="flex justify-end">
            <Button variant="secondary" onClick={handleDownloadCsv}>Download CSV</Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <Metric label="Type" value={report.report_type} />
            <Metric label="Period" value={`${report.start_date} to ${report.end_date}`} />
            <Metric label="Percentage" value={`${report.percentage}%`} />
            <Metric label="Final value" value={formatSigned(report.final_value)} />
            <Metric label="Total +" value={formatSigned(report.total_positive_points)} />
            <Metric label="Total -" value={formatSigned(report.total_negative_points)} />
            <Metric label="Net" value={formatSigned(report.total_positive_points + report.total_negative_points)} />
            <Metric label="Created" value={new Date(report.created_at).toLocaleDateString()} />
          </div>
          <DataTable
            data={report.report_details}
            emptyMessage="No report rows found."
            columns={[
              { header: 'Customer Code', cell: (row) => <span className="font-bold">{row.customer_code}</span> },
              { header: 'Mobile', cell: (row) => row.mobile_number },
              { header: 'Previous', cell: (row) => row.previous_points ?? 0 },
              { header: 'Current Total', cell: (row) => row.current_total_points ?? row.points },
              {
                header: 'Actual',
                cell: (row) => {
                  const actualPoints = row.actual_points ?? row.points;
                  return <span className={actualPoints < 0 ? 'font-bold text-rose-600' : 'font-bold text-emerald-600'}>{formatSigned(actualPoints)}</span>;
                },
              },
            ]}
          />
          <div className="flex justify-end">
            <Button variant="secondary" onClick={onClose}>Close</Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 break-words text-lg font-black text-slate-950 dark:text-white">{value}</p>
    </div>
  );
}

function toNumber(value: string | undefined) {
  const numberValue = Number(value ?? 0);
  return Number.isFinite(numberValue) ? numberValue : 0;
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
