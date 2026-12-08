import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { EmployeeRecord, Gender, HrAuthStatus, HrMetrics } from '../types/employee.ts';
import {
  createHrEmployee,
  deleteHrEmployee,
  fetchHrEmployees,
  getHrAuthStatus,
  loginHrAdmin,
  setupHrAdmin,
} from '../utils/api.ts';
import {
  ALLOWED_GENDERS,
  computeHrMetrics,
  DEFAULT_PRINCIPLE_EMPLOYER,
  filterEmployees,
  validateNewEmployeeInput,
} from '../utils/employeeLogic.ts';

interface HrAdminViewProps {
  token: string | null;
  onTokenChange: (token: string | null) => void;
  onPreviewEmployee: (emp: EmployeeRecord) => void;
}

export function HrAdminView({ token, onTokenChange, onPreviewEmployee }: HrAdminViewProps) {
  const [authStatus, setAuthStatus] = useState<HrAuthStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [metrics, setMetrics] = useState<HrMetrics>({ total: 0, issued: 0, pending: 0 });
  const [tableLoading, setTableLoading] = useState(false);
  const [tableError, setTableError] = useState('');

  // Search & filter
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'issued' | 'approved'>('all');

  // Add Employee Form
  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');
  const [newEmployer, setNewEmployer] = useState(DEFAULT_PRINCIPLE_EMPLOYER);
  const [newVendor, setNewVendor] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newGender, setNewGender] = useState<Gender>('Male');
  const [newDept, setNewDept] = useState('');
  const [newDoj, setNewDoj] = useState('');
  const [addError, setAddError] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let active = true;
    setStatusLoading(true);
    getHrAuthStatus(token)
      .then((status) => {
        if (!active) return;
        setAuthStatus(status);
        if (token && !status.authenticated) {
          onTokenChange(null);
        }
      })
      .catch(() => {
        if (!active) return;
        setAuthStatus({ configured: true, envConfigured: false, authenticated: false });
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, onTokenChange]);

  useEffect(() => {
    if (!token || !authStatus?.authenticated) return;
    let active = true;
    setTableLoading(true);
    setTableError('');
    fetchHrEmployees(token)
      .then((data) => {
        if (!active) return;
        setEmployees(data.employees);
        setMetrics(data.metrics);
      })
      .catch((err) => {
        if (!active) return;
        setTableError(err instanceof Error ? err.message : 'Unable to load Master Database.');
      })
      .finally(() => {
        if (active) setTableLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, authStatus?.authenticated]);

  const filteredEmployees = useMemo(
    () => filterEmployees(employees, searchQuery, statusFilter),
    [employees, searchQuery, statusFilter]
  );

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await setupHrAdmin(email, password);
      onTokenChange(res.token);
      setAuthStatus({
        configured: true,
        envConfigured: false,
        authenticated: true,
        adminEmail: res.adminEmail,
      });
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to initialize HR Admin.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await loginHrAdmin(email, password);
      onTokenChange(res.token);
      setAuthStatus((prev) => ({
        configured: true,
        envConfigured: prev?.envConfigured || false,
        authenticated: true,
        adminEmail: res.adminEmail,
      }));
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid HR credentials.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignOut = () => {
    onTokenChange(null);
    setEmployees([]);
    setAuthStatus((prev) =>
      prev ? { ...prev, authenticated: false, adminEmail: undefined } : prev
    );
  };

  const handleAddEmployee = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setAddError('');

    const validation = validateNewEmployeeInput({
      id: newId,
      name: newName,
      principleEmployer: newEmployer,
      vendorId: newVendor,
      designation: newRole,
      gender: newGender,
      dept: newDept,
      doj: newDoj,
    });
    if (!validation.valid) {
      setAddError(validation.error);
      return;
    }

    setAdding(true);
    try {
      const res = await createHrEmployee(token, validation.normalized);
      setEmployees(res.employees);
      setMetrics(res.metrics);
      setNewId('');
      setNewName('');
      setNewEmployer(DEFAULT_PRINCIPLE_EMPLOYER);
      setNewVendor('');
      setNewRole('');
      setNewGender('Male');
      setNewDept('');
      setNewDoj('');
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Unable to add employee record.');
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveEmployee = async (id: string) => {
    if (!token) return;
    setTableError('');
    try {
      const res = await deleteHrEmployee(token, id);
      setEmployees(res.employees);
      setMetrics(res.metrics ?? computeHrMetrics(res.employees));
    } catch (err) {
      setTableError(err instanceof Error ? err.message : 'Unable to remove employee record.');
    }
  };

  if (statusLoading) {
    return (
      <section className="max-w-md mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 space-y-4 animate-pulse">
          <div className="w-10 h-10 rounded-xl bg-slate-100" />
          <div className="h-5 w-48 bg-slate-100 rounded" />
          <div className="h-3 w-64 bg-slate-100 rounded" />
          <div className="h-10 w-full bg-slate-100 rounded-lg" />
          <div className="h-10 w-full bg-slate-100 rounded-lg" />
        </div>
      </section>
    );
  }

  // First-Run Setup when env secrets are unset and no admin hash has been claimed yet
  if (authStatus && !authStatus.configured) {
    return (
      <section aria-labelledby="hr-setup-heading" className="max-w-md mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
          <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 mb-4">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>

          <h1 id="hr-setup-heading" className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
            First-Run HR Admin Setup
          </h1>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Claim the HR Admin portal for Arcos Skill Management Pvt. Ltd. Once claimed, credentials
            are hashed server-side and setup locks permanently.
          </p>

          <hr className="my-5 border-slate-200" />

          <form onSubmit={handleSetupSubmit} className="space-y-4">
            <div>
              <label htmlFor="setup-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                HR Admin Email
              </label>
              <input
                id="setup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hr@arcosskill.com"
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label htmlFor="setup-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Create Password (min. 8 characters)
              </label>
              <input
                id="setup-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label htmlFor="setup-confirm" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Confirm Password
              </label>
              <input
                id="setup-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            {authError && (
              <div role="alert" className="text-xs text-rose-600 font-medium flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0B1528] hover:bg-slate-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              {authSubmitting ? 'Initializing HR Vault...' : 'Claim HR Admin & Sign In'}
            </button>
          </form>

          <div className="mt-5 flex items-start gap-2 text-[11px] text-slate-500 leading-snug">
            <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Server-side environment secrets (HR_ADMIN_EMAIL &amp; HR_ADMIN_PASSWORD) automatically
              override claimed credentials when configured.
            </span>
          </div>
        </div>
      </section>
    );
  }

  // Standard Sign In Card
  if (!token || !authStatus?.authenticated) {
    return (
      <section aria-labelledby="hr-signin-heading" className="max-w-md mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
          <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 mb-4">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>

          <h1 id="hr-signin-heading" className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
            HR Administration Sign In
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Authorized HR personnel only · Arcos Skill Management Pvt. Ltd.
          </p>

          <hr className="my-5 border-slate-200" />

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label htmlFor="hr-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                HR Admin Email
              </label>
              <input
                id="hr-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hr@arcosskill.com"
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label htmlFor="hr-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <input
                id="hr-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            {authError && (
              <div role="alert" className="text-xs text-rose-600 font-medium flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0B1528] hover:bg-slate-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              {authSubmitting ? 'Signing In...' : 'Sign In to HR Dashboard'}
            </button>
          </form>

          <div className="mt-5 flex items-start gap-2 text-[11px] text-slate-500 leading-snug">
            <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Protected by server-side environment secrets (HR_ADMIN_EMAIL &amp; HR_ADMIN_PASSWORD).
            </span>
          </div>
        </div>
      </section>
    );
  }

  // Authenticated HR Vault Dashboard
  return (
    <section aria-labelledby="hr-dashboard-heading" className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <span className="text-xs font-semibold text-sky-600">
            HR Vault &amp; Master Database
            {authStatus.adminEmail ? ` · ${authStatus.adminEmail}` : ''}
          </span>
          <h1 id="hr-dashboard-heading" className="font-display text-xl font-extrabold text-slate-900 mt-0.5">
            Arcos Employee Identity Administration
          </h1>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          Sign Out
        </button>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <span className="text-xs font-medium text-slate-500">Approved Master Records</span>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.total}
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <span className="text-xs font-medium text-slate-500">ID Cards Issued</span>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {metrics.issued}
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <span className="text-xs font-medium text-slate-500">Pending Card Generation</span>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">
            {metrics.pending}
          </p>
        </div>
      </div>

      {/* Add Approved Employee Form */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200">
        <h2 className="font-display text-sm font-bold text-slate-900 mb-4">
          Add Approved Employee to Master Database
        </h2>
        <form onSubmit={handleAddEmployee} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label htmlFor="new-emp-id" className="sr-only">
              Employee ID
            </label>
            <input
              id="new-emp-id"
              type="text"
              value={newId}
              onChange={(e) => setNewId(e.target.value)}
              placeholder="Employee ID (e.g., ARC-1003)"
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono uppercase placeholder:normal-case placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label htmlFor="new-emp-name" className="sr-only">
              Full Name
            </label>
            <input
              id="new-emp-name"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Full Name"
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label htmlFor="new-emp-employer" className="sr-only">
              Principle Employer
            </label>
            <input
              id="new-emp-employer"
              type="text"
              value={newEmployer}
              onChange={(e) => setNewEmployer(e.target.value)}
              placeholder="Principle Employer"
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label htmlFor="new-emp-vendor" className="sr-only">
              Casper ID
            </label>
            <input
              id="new-emp-vendor"
              type="text"
              value={newVendor}
              onChange={(e) => setNewVendor(e.target.value)}
              placeholder="Casper ID (e.g., CSP-409)"
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono uppercase placeholder:normal-case placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label htmlFor="new-emp-role" className="sr-only">
              Designation
            </label>
            <input
              id="new-emp-role"
              type="text"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              placeholder="Designation (e.g., Skill Trainer)"
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label htmlFor="new-emp-gender" className="sr-only">
              Gender
            </label>
            <select
              id="new-emp-gender"
              value={newGender}
              onChange={(e) => setNewGender(e.target.value as Gender)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {ALLOWED_GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="new-emp-dept" className="sr-only">
              Department
            </label>
            <input
              id="new-emp-dept"
              type="text"
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              placeholder="Department (e.g., Training Ops)"
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label htmlFor="new-emp-doj" className="sr-only">
              Date of Joining (DD-MM-YYYY)
            </label>
            <input
              id="new-emp-doj"
              type="text"
              value={newDoj}
              onChange={(e) => setNewDoj(e.target.value)}
              placeholder="DOJ (DD-MM-YYYY)"
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {addError && (
            <div
              role="alert"
              className="sm:col-span-4 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-1.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{addError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={adding}
            className="sm:col-span-4 py-2.5 px-4 rounded-lg bg-[#0B1528] hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{adding ? 'Adding Record...' : 'Approve & Add to Employee Master Database'}</span>
          </button>
        </form>
      </div>

      {/* Master Employee Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900">
              Approved Employee Master Records
            </h2>
            <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
              {filteredEmployees.length} of {employees.length} Approved Records
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <label htmlFor="hr-search" className="sr-only">
                Filter employee records
              </label>
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="hr-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, name, vendor..."
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div
              role="group"
              aria-label="Filter by ID status"
              className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200 text-xs"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'issued', label: 'Issued' },
                  { id: 'approved', label: 'Approved' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {tableError && (
          <div role="alert" className="px-6 py-3 bg-rose-50 text-rose-700 text-xs border-b border-rose-200">
            {tableError}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 text-[11px] font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Employee ID</th>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Casper ID</th>
                <th className="px-5 py-3">Designation</th>
                <th className="px-5 py-3">DOJ</th>
                <th className="px-5 py-3">ID Card Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tableLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                    Loading Employee Master Database...
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                    No matching employee records found.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3 font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {emp.id}
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-800 whitespace-nowrap">
                      {emp.name}
                    </td>
                    <td className="px-5 py-3 font-mono font-semibold text-sky-700 tabular-nums whitespace-nowrap">
                      {emp.vendorId}
                    </td>
                    <td className="px-5 py-3 text-slate-600">{emp.designation}</td>
                    <td className="px-5 py-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {emp.doj}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      {emp.cardGenerated ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Issued</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Approved</span>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => onPreviewEmployee(emp)}
                        aria-label={`Preview ID for ${emp.id}`}
                        className="text-sky-600 font-semibold hover:underline"
                      >
                        Preview ID
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveEmployee(emp.id)}
                        aria-label={`Remove ${emp.id}`}
                        className="inline-flex items-center gap-1 text-rose-600 font-semibold hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
