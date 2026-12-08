import type {
  EmployeeApplicationInput,
  EmployeeRecord,
  HrAuthStatus,
  HrMetrics,
  NewEmployeeInput,
} from '../types/employee.ts';

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === 'string' && data.error
        ? data.error
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export async function verifyEmployeeById(id: string): Promise<EmployeeRecord> {
  const res = await fetch(`/api/employees/verify/${encodeURIComponent(id.trim())}`);
  const data = await parseJsonResponse<{
    found?: boolean;
    employee?: EmployeeRecord;
    error?: string;
  }>(res);
  if (data.found === false || !data.employee) {
    throw new Error(
      data.error || 'Employee ID not found in the HR-approved Master Database.'
    );
  }
  return data.employee;
}

export async function issueEmployeeIdCard(
  id: string,
  payload: EmployeeApplicationInput
): Promise<EmployeeRecord> {
  const res = await fetch(`/api/employees/${encodeURIComponent(id.trim())}/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ employee: EmployeeRecord }>(res);
  return data.employee;
}

export async function getHrAuthStatus(token: string | null): Promise<HrAuthStatus> {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch('/api/hr/status', { headers });
  return parseJsonResponse<HrAuthStatus>(res);
}

export async function setupHrAdmin(
  email: string,
  password: string
): Promise<{ token: string; adminEmail: string }> {
  const res = await fetch('/api/hr/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return parseJsonResponse<{ token: string; adminEmail: string }>(res);
}

export async function loginHrAdmin(
  email: string,
  password: string
): Promise<{ token: string; adminEmail: string }> {
  const res = await fetch('/api/hr/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return parseJsonResponse<{ token: string; adminEmail: string }>(res);
}

export async function fetchHrEmployees(
  token: string
): Promise<{ employees: EmployeeRecord[]; metrics: HrMetrics }> {
  const res = await fetch('/api/hr/employees', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonResponse<{ employees: EmployeeRecord[]; metrics: HrMetrics }>(res);
}

export async function createHrEmployee(
  token: string,
  payload: NewEmployeeInput
): Promise<{ employee: EmployeeRecord; employees: EmployeeRecord[]; metrics: HrMetrics }> {
  const res = await fetch('/api/hr/employees', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{
    employee: EmployeeRecord;
    employees: EmployeeRecord[];
    metrics: HrMetrics;
  }>(res);
}

export async function deleteHrEmployee(
  token: string,
  id: string
): Promise<{ employees: EmployeeRecord[]; metrics: HrMetrics }> {
  const res = await fetch(`/api/hr/employees/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonResponse<{ employees: EmployeeRecord[]; metrics: HrMetrics }>(res);
}
