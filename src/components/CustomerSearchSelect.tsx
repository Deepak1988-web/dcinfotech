import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from './Form';
import { searchCustomers } from '../services/customers';
import type { Customer } from '../types';

type CustomerOption = Pick<Customer, 'id' | 'customer_id' | 'mobile_number'>;

export function CustomerSearchSelect({
  value,
  onChange,
  excludeId,
}: {
  value: CustomerOption | null;
  onChange: (customer: Customer | null) => void;
  excludeId?: string;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function runSearch() {
      if (query.trim().length < 2) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const customers = await searchCustomers(query);
        if (active) setResults(customers.filter((customer) => customer.id !== excludeId));
      } finally {
        if (active) setLoading(false);
      }
    }
    void runSearch();
    return () => {
      active = false;
    };
  }, [query, excludeId]);

  return (
    <div className="space-y-2">
      {value ? (
        <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
          <span className="font-bold">{value.customer_id} · {value.mobile_number}</span>
          <button type="button" className="text-xs font-bold text-rose-600" onClick={() => onChange(null)}>Clear</button>
        </div>
      ) : null}
      <div className="relative">
        <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
        <Input className="pl-10" placeholder="Search customer ID or mobile" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      {loading ? <p className="text-xs text-slate-500">Searching...</p> : null}
      {results.length ? (
        <div className="rounded-md border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
          {results.map((customer) => (
            <button
              key={customer.id}
              type="button"
              className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-900"
              onClick={() => {
                onChange(customer);
                setQuery('');
                setResults([]);
              }}
            >
              <span className="font-bold">{customer.customer_id}</span>
              <span className="text-slate-500">{customer.mobile_number}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
