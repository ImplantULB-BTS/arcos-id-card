import type {
  BloodGroup,
  EmployeeApplicationInput,
  EmployeeRecord,
  Gender,
  HrMetrics,
  NewEmployeeInput,
} from '../types/employee.ts';

export const ALLOWED_BLOOD_GROUPS: readonly BloodGroup[] = [
  'O+',
  'O-',
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
] as const;

export const ALLOWED_GENDERS: readonly Gender[] = ['Male', 'Female', 'Other'] as const;

export const DEFAULT_PRINCIPLE_EMPLOYER = 'Instakart Services Pvt. Ltd.';

export function normalizeEmployeeId(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidEmployeeId(id: string): boolean {
  const normalized = normalizeEmployeeId(id);
  return /^[A-Z0-9][A-Z0-9-]{2,19}$/.test(normalized);
}

export function isValidBloodGroup(value: string): value is BloodGroup {
  return (ALLOWED_BLOOD_GROUPS as readonly string[]).includes(value);
}

export function isValidGender(value: string): value is Gender {
  return (ALLOWED_GENDERS as readonly string[]).includes(value);
}

export function isValidPhoneNumber(raw: string): boolean {
  const trimmed = raw.trim();
  if (!/^[+\d\s()-]{8,20}$/.test(trimmed)) {
    return false;
  }
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidDoj(raw: string): boolean {
  const trimmed = raw.trim();
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(trimmed);
  if (!match) return false;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1980 || year > 2100) {
    return false;
  }
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function isSafePhotoSource(src: string): boolean {
  if (src === '') return true;
  if (/^\/src\/assets\/images\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/.test(src)) {
    return true;
  }
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src)) {
    return src.length <= 2_800_000;
  }
  return false;
}

export function validateEmployeeApplicationInput(
  input: EmployeeApplicationInput
):
  | {
      valid: true;
      normalized: {
        bloodGroup: BloodGroup;
        gender?: Gender;
        mobile: string;
        emergency: string;
        photoData?: string;
      };
    }
  | { valid: false; error: string } {
  if (!isValidBloodGroup(input.bloodGroup)) {
    return { valid: false, error: 'Please select a valid blood group.' };
  }
  if (input.gender !== undefined && !isValidGender(input.gender)) {
    return { valid: false, error: 'Please select a valid gender.' };
  }
  if (!isValidPhoneNumber(input.mobile)) {
    return { valid: false, error: 'Enter a valid 10–15 digit mobile number.' };
  }
  if (!isValidPhoneNumber(input.emergency)) {
    return { valid: false, error: 'Enter a valid 10–15 digit emergency contact number.' };
  }
  if (input.photoData !== undefined && !isSafePhotoSource(input.photoData)) {
    return { valid: false, error: 'Portrait image format is invalid or exceeds 2 MB.' };
  }
  return {
    valid: true,
    normalized: {
      bloodGroup: input.bloodGroup,
      ...(input.gender !== undefined ? { gender: input.gender as Gender } : {}),
      mobile: input.mobile.trim(),
      emergency: input.emergency.trim(),
      ...(input.photoData !== undefined ? { photoData: input.photoData } : {}),
    },
  };
}

export function validateNewEmployeeInput(
  input: NewEmployeeInput
):
  | { valid: true; normalized: Required<NewEmployeeInput> }
  | { valid: false; error: string } {
  const id = normalizeEmployeeId(input.id);
  const name = input.name.trim();
  const principleEmployer = (input.principleEmployer || DEFAULT_PRINCIPLE_EMPLOYER).trim();
  const vendorId = input.vendorId.trim().toUpperCase();
  const designation = input.designation.trim();
  const genderRaw = input.gender || 'Male';
  const dept = input.dept.trim();
  const doj = input.doj.trim();

  if (!isValidEmployeeId(id)) {
    return { valid: false, error: 'Employee ID must be 3–20 alphanumeric characters (e.g., ARC-1003).' };
  }
  if (name.length < 2 || name.length > 80) {
    return { valid: false, error: 'Full name must be between 2 and 80 characters.' };
  }
  if (principleEmployer.length < 2 || principleEmployer.length > 100) {
    return { valid: false, error: 'Principle Employer must be between 2 and 100 characters.' };
  }
  if (!/^[A-Z0-9][A-Z0-9-]{2,20}$/.test(vendorId)) {
    return { valid: false, error: 'Casper ID must be 3–21 alphanumeric characters (e.g., CSP-409).' };
  }
  if (designation.length < 2 || designation.length > 80) {
    return { valid: false, error: 'Designation must be between 2 and 80 characters.' };
  }
  if (!isValidGender(genderRaw)) {
    return { valid: false, error: 'Please select a valid gender.' };
  }
  if (dept.length < 2 || dept.length > 80) {
    return { valid: false, error: 'Department must be between 2 and 80 characters.' };
  }
  if (!isValidDoj(doj)) {
    return { valid: false, error: 'Date of Joining must be a valid date in DD-MM-YYYY format.' };
  }

  return {
    valid: true,
    normalized: {
      id,
      name,
      principleEmployer,
      vendorId,
      designation,
      gender: genderRaw,
      dept,
      doj,
    },
  };
}

export function filterEmployees(
  employees: readonly EmployeeRecord[],
  searchQuery: string,
  statusFilter: 'all' | 'issued' | 'approved'
): EmployeeRecord[] {
  const q = searchQuery.trim().toLowerCase();
  return employees.filter((emp) => {
    if (statusFilter === 'issued' && !emp.cardGenerated) return false;
    if (statusFilter === 'approved' && emp.cardGenerated) return false;
    if (!q) return true;
    return (
      emp.id.toLowerCase().includes(q) ||
      emp.name.toLowerCase().includes(q) ||
      emp.vendorId.toLowerCase().includes(q) ||
      emp.designation.toLowerCase().includes(q) ||
      emp.dept.toLowerCase().includes(q) ||
      emp.principleEmployer.toLowerCase().includes(q)
    );
  });
}

export function computeHrMetrics(employees: readonly EmployeeRecord[]): HrMetrics {
  let issued = 0;
  for (const emp of employees) {
    if (emp.cardGenerated) issued += 1;
  }
  return {
    total: employees.length,
    issued,
    pending: employees.length - issued,
  };
}
