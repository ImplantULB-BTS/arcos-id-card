import { AlertCircle, ArrowRight, CheckCircle2, Clock, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { EmployeeRecord } from '../types/employee.ts';
import { verifyEmployeeById } from '../utils/api.ts';
import { normalizeEmployeeId } from '../utils/employeeLogic.ts';

interface TrackViewProps {
  onOpenInApply: (emp: EmployeeRecord) => void;
  onReturnToApply: () => void;
}

export function TrackView({ onOpenInApply, onReturnToApply }: TrackViewProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EmployeeRecord | null>(null);
  const [notFoundId, setNotFoundId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleTrackSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const id = normalizeEmployeeId(query);
    if (!id) return;

    setLoading(true);
    setResult(null);
    setNotFoundId(null);
    setErrorMsg('');

    try {
      const employee = await verifyEmployeeById(id);
      setResult(employee);
    } catch (err) {
      setNotFoundId(id);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Only employees present in the HR Admin-approved Master Database can check or access an ID card.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-labelledby="track-heading" className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
        <h1 id="track-heading" className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
          Track Employee ID Application
        </h1>
        <p className="text-xs sm:text-[13px] text-slate-600 mt-1.5 leading-relaxed">
          Enter your approved Employee ID to view verification status. Only employees present in
          the Admin-approved Employee Master Database can check or access an ID card.
        </p>

        <form onSubmit={handleTrackSubmit} className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <label htmlFor="track-input" className="sr-only">
              Employee ID
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="track-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Employee ID (e.g., ARC-1001)"
              required
              className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-xs sm:text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-lg bg-[#0B1528] hover:bg-slate-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? 'Checking...' : 'Check Status'}
          </button>
        </form>

        {notFoundId && (
          <div
            role="alert"
            className="mt-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1"
          >
            <p className="font-bold inline-flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-600" aria-hidden="true" />
              <span>Record Not Found ({notFoundId})</span>
            </p>
            <p className="text-rose-800">{errorMsg}</p>
          </div>
        )}

        {result && (
          <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-display font-bold text-slate-900 text-sm">
                  {result.name}
                </span>
                <span className="ml-2 font-mono font-semibold text-slate-600 tabular-nums">
                  ({result.id})
                </span>
              </div>

              {result.cardGenerated ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>ID Card Issued &amp; Active</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                  <span>Approved in Master DB (Pending Generation)</span>
                </span>
              )}
            </div>

            <div className="text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
              <span>
                <strong className="text-slate-800">Designation:</strong> {result.designation}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="text-slate-800">Casper ID:</strong>{' '}
                <span className="font-mono tabular-nums">{result.vendorId}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="text-slate-800">DOJ:</strong>{' '}
                <span className="font-mono tabular-nums">{result.doj}</span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => onOpenInApply(result)}
              className="inline-flex items-center gap-1.5 text-sky-600 hover:text-sky-700 font-semibold hover:underline"
            >
              <span>Open in ID Card Generator</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <hr className="my-6 border-slate-200" />

        <button
          type="button"
          onClick={onReturnToApply}
          className="text-xs font-semibold text-sky-600 hover:text-sky-700 hover:underline"
        >
          Return to Employee ID Application Form
        </button>
      </div>
    </section>
  );
}
