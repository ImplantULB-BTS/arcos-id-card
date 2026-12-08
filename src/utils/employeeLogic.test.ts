import assert from 'node:assert/strict';
import test from 'node:test';
import type { EmployeeRecord } from '../types/employee.ts';
import {
  computeHrMetrics,
  filterEmployees,
  isSafePhotoSource,
  isValidDoj,
  isValidEmployeeId,
  isValidPhoneNumber,
  normalizeEmployeeId,
  validateEmployeeApplicationInput,
  validateNewEmployeeInput,
} from './employeeLogic.ts';

test('normalizeEmployeeId trims and uppercases IDs', () => {
  assert.equal(normalizeEmployeeId('  arc-1001 '), 'ARC-1001');
});

test('isValidEmployeeId enforces valid corporate ID pattern', () => {
  assert.equal(isValidEmployeeId('ARC-1001'), true);
  assert.equal(isValidEmployeeId('arc-209'), true);
  assert.equal(isValidEmployeeId('A'), false);
  assert.equal(isValidEmployeeId('ARC 1001'), false);
});

test('isValidPhoneNumber accepts standard 10-15 digit phones and rejects short strings', () => {
  assert.equal(isValidPhoneNumber('+91 98765 43210'), true);
  assert.equal(isValidPhoneNumber('9876543210'), true);
  assert.equal(isValidPhoneNumber('12345'), false);
  assert.equal(isValidPhoneNumber('abc-123-4567'), false);
});

test('isValidDoj validates calendar dates in DD-MM-YYYY format', () => {
  assert.equal(isValidDoj('12-01-2026'), true);
  assert.equal(isValidDoj('29-02-2024'), true);
  assert.equal(isValidDoj('29-02-2026'), false);
  assert.equal(isValidDoj('2026-01-12'), false);
});

test('isSafePhotoSource restricts to local assets or safe raster data URLs', () => {
  assert.equal(isSafePhotoSource(''), true);
  assert.equal(isSafePhotoSource('/src/assets/images/portrait_1.jpg'), true);
  assert.equal(isSafePhotoSource('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
  assert.equal(isSafePhotoSource('javascript:alert(1)'), false);
  assert.equal(isSafePhotoSource('data:image/svg+xml;base64,PHN2Zz4='), false);
});

test('validateEmployeeApplicationInput validates fields and returns normalized object', () => {
  const ok = validateEmployeeApplicationInput({
    bloodGroup: 'A+',
    mobile: ' +91 98765 43210 ',
    emergency: '+91 91234 56789',
  });
  assert.equal(ok.valid, true);
  if (ok.valid) {
    assert.equal(ok.normalized.bloodGroup, 'A+');
    assert.equal(ok.normalized.mobile, '+91 98765 43210');
  }

  const badBlood = validateEmployeeApplicationInput({
    bloodGroup: 'Z+',
    mobile: '+91 98765 43210',
    emergency: '+91 91234 56789',
  });
  assert.equal(badBlood.valid, false);
});

test('validateNewEmployeeInput normalizes IDs and validates DOJ', () => {
  const res = validateNewEmployeeInput({
    id: ' arc-1003 ',
    name: ' Rohan Mehta ',
    principleEmployer: ' Instakart Services Pvt. Ltd. ',
    vendorId: ' csp-409 ',
    designation: 'Skill Trainer',
    gender: 'Male',
    dept: 'Training Ops',
    doj: '15-04-2026',
  });
  assert.equal(res.valid, true);
  if (res.valid) {
    assert.equal(res.normalized.id, 'ARC-1003');
    assert.equal(res.normalized.vendorId, 'CSP-409');
    assert.equal(res.normalized.name, 'Rohan Mehta');
    assert.equal(res.normalized.principleEmployer, 'Instakart Services Pvt. Ltd.');
    assert.equal(res.normalized.gender, 'Male');
  }
});

test('filterEmployees and computeHrMetrics work accurately', () => {
  const list: EmployeeRecord[] = [
    {
      id: 'ARC-1001',
      name: 'Aarav Kulkarni',
      principleEmployer: 'Instakart Services Pvt. Ltd.',
      vendorId: 'CSP-204',
      designation: 'Senior Skill Coordinator',
      gender: 'Male',
      dept: 'Vocational Operations',
      doj: '12-01-2026',
      bloodGroup: 'O+',
      mobile: '+91 98765 43210',
      emergency: '+91 91234 56789',
      cardGenerated: true,
      photoData: '',
    },
    {
      id: 'ARC-1002',
      name: 'Sneha Deshmukh',
      principleEmployer: 'Instakart Services Pvt. Ltd.',
      vendorId: 'CSP-318',
      designation: 'Corporate Placement Executive',
      gender: 'Female',
      dept: 'Enterprise Partnerships',
      doj: '03-03-2026',
      bloodGroup: 'B+',
      mobile: '+91 98220 11455',
      emergency: '+91 98220 99887',
      cardGenerated: false,
      photoData: '',
    },
  ];

  assert.deepEqual(computeHrMetrics(list), { total: 2, issued: 1, pending: 1 });
  assert.equal(filterEmployees(list, 'sneha', 'all').length, 1);
  assert.equal(filterEmployees(list, 'instakart', 'all').length, 2);
  assert.equal(filterEmployees(list, '', 'issued').length, 1);
  assert.equal(filterEmployees(list, '', 'approved').length, 1);
});
