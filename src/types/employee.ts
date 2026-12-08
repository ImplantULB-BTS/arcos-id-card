export type BloodGroup = 'O+' | 'O-' | 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-';

export type Gender = 'Male' | 'Female' | 'Other';

export type CardSide = 'front' | 'back' | 'both';

export type AppTab = 'apply' | 'track' | 'admin';

export interface EmployeeRecord {
  id: string;
  name: string;
  principleEmployer: string;
  vendorId: string; // Casper ID
  designation: string;
  gender: Gender;
  dept: string;
  doj: string;
  bloodGroup: BloodGroup;
  mobile: string;
  emergency: string;
  cardGenerated: boolean;
  photoData: string;
  updatedAt?: string;
}

export interface NewEmployeeInput {
  id: string;
  name: string;
  principleEmployer?: string;
  vendorId: string;
  designation: string;
  gender?: Gender;
  dept: string;
  doj: string;
}

export interface EmployeeApplicationInput {
  bloodGroup: string;
  gender?: string;
  mobile: string;
  emergency: string;
  photoData?: string;
}

export interface HrAuthStatus {
  configured: boolean;
  envConfigured: boolean;
  authenticated: boolean;
  adminEmail?: string;
}

export interface HrMetrics {
  total: number;
  issued: number;
  pending: number;
}
