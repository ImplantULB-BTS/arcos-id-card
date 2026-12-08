import fs from 'node:fs/promises';
import path from 'node:path';
import type { EmployeeRecord } from '../types/employee.ts';
import { DEFAULT_PRINCIPLE_EMPLOYER } from '../utils/employeeLogic.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');

function resolveDataPath(filename: string): string {
  const safeName = path.basename(filename);
  const resolved = path.resolve(DATA_DIR, safeName);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid data file path');
  }
  return resolved;
}

const DEFAULT_EMPLOYEES: EmployeeRecord[] = [
  {
    id: 'ARC-1001',
    name: 'Aarav Kulkarni',
    principleEmployer: DEFAULT_PRINCIPLE_EMPLOYER,
    vendorId: 'CSP-204',
    designation: 'Senior Skill Coordinator',
    gender: 'Male',
    dept: 'Vocational Operations',
    doj: '12-01-2026',
    bloodGroup: 'O+',
    mobile: '+91 98765 43210',
    emergency: '+91 91234 56789',
    cardGenerated: true,
    photoData: '/src/assets/images/portrait_aarav_kulkarni_1796748928278.jpg',
    updatedAt: '2026-01-12T09:00:00.000Z',
  },
  {
    id: 'ARC-1002',
    name: 'Sneha Deshmukh',
    principleEmployer: DEFAULT_PRINCIPLE_EMPLOYER,
    vendorId: 'CSP-318',
    designation: 'Corporate Placement Executive',
    gender: 'Female',
    dept: 'Enterprise Partnerships',
    doj: '03-03-2026',
    bloodGroup: 'B+',
    mobile: '+91 98220 11455',
    emergency: '+91 98220 99887',
    cardGenerated: false,
    photoData: '/src/assets/images/portrait_sneha_deshmukh_1796748930350.jpg',
    updatedAt: '2026-03-03T09:00:00.000Z',
  },
];

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function writeJsonAtomic(filePath: string, data: unknown): Promise<void> {
  await ensureDataDir();
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, filePath);
}

function hydrateEmployeeRecord(emp: Partial<EmployeeRecord>): EmployeeRecord {
  return {
    id: emp.id || '',
    name: emp.name || '',
    principleEmployer: emp.principleEmployer || DEFAULT_PRINCIPLE_EMPLOYER,
    vendorId: emp.vendorId || '',
    designation: emp.designation || '',
    gender: emp.gender || 'Male',
    dept: emp.dept || '',
    doj: emp.doj || '',
    bloodGroup: emp.bloodGroup || 'O+',
    mobile: emp.mobile || '',
    emergency: emp.emergency || '',
    cardGenerated: Boolean(emp.cardGenerated),
    photoData: emp.photoData || '',
    updatedAt: emp.updatedAt,
  };
}

export async function readEmployees(): Promise<EmployeeRecord[]> {
  const filePath = resolveDataPath('employees.json');
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => hydrateEmployeeRecord(item as Partial<EmployeeRecord>));
    }
  } catch {
    // Initialize seeded master database on first run
  }
  await writeJsonAtomic(filePath, DEFAULT_EMPLOYEES);
  return structuredClone(DEFAULT_EMPLOYEES);
}

export async function saveEmployees(employees: EmployeeRecord[]): Promise<void> {
  const filePath = resolveDataPath('employees.json');
  await writeJsonAtomic(filePath, employees);
}

export interface StoredHrCredentials {
  email: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export async function readHrCredentials(): Promise<StoredHrCredentials | null> {
  const filePath = resolveDataPath('hr-auth.json');
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as StoredHrCredentials;
    if (parsed && typeof parsed.email === 'string' && typeof parsed.passwordHash === 'string') {
      return parsed;
    }
  } catch {
    // Not claimed yet
  }
  return null;
}

export async function saveHrCredentials(creds: StoredHrCredentials): Promise<void> {
  const filePath = resolveDataPath('hr-auth.json');
  await writeJsonAtomic(filePath, creds);
}
