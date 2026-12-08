import { User } from 'lucide-react';
import { useState } from 'react';
import type { BloodGroup, EmployeeRecord, Gender } from '../types/employee.ts';
import { DEFAULT_PRINCIPLE_EMPLOYER } from '../utils/employeeLogic.ts';
import { COMPANY_LOGO_SRC } from './Header.tsx';

interface Cr80CardFrontProps {
  employee: EmployeeRecord | null;
  bloodGroupOverride?: BloodGroup;
  genderOverride?: Gender;
  emergencyOverride?: string;
  photoOverride?: string;
  studioEnhance?: boolean;
}

export function Cr80CardFront({
  employee,
  bloodGroupOverride,
  genderOverride,
  emergencyOverride,
  photoOverride,
  studioEnhance = true,
}: Cr80CardFrontProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const photoSrc = photoOverride !== undefined ? photoOverride : employee?.photoData || '';
  const showImage = Boolean(photoSrc) && !imgFailed;

  const principleEmployer = employee?.principleEmployer || DEFAULT_PRINCIPLE_EMPLOYER;
  const employeeName = employee?.name || 'VERIFY EMPLOYEE ID';
  const designation = employee?.designation || 'Verified Designation';
  const empId = employee?.id || 'ARC-XXXX';
  const gender = genderOverride || employee?.gender || 'Male';
  const casperId = employee?.vendorId || 'CSP-XXX';
  const doj = employee?.doj || 'DD-MM-YYYY';
  const emergency = emergencyOverride || employee?.emergency || '+91 91234 56789';
  const department = employee?.dept || 'Operations';
  const bloodGroup = bloodGroupOverride || employee?.bloodGroup || 'O+';

  const detailRows: { label: string; value: string; mono?: boolean }[] = [
    { label: 'Name of Principle Employer', value: principleEmployer },
    { label: 'Name of the Employee', value: employeeName },
    { label: 'Designation', value: designation },
    { label: 'Employee ID', value: empId, mono: true },
    { label: 'Gender', value: gender },
    { label: 'Casper ID', value: casperId, mono: true },
    { label: 'Date of Joining', value: doj, mono: true },
    { label: 'Emergency Contact', value: emergency, mono: true },
    { label: 'Department', value: department },
    { label: 'Blood Group', value: bloodGroup, mono: true },
  ];

  return (
    <div
      data-testid="cr80-card-front"
      className="cr80-card bg-white rounded-xl border border-slate-300 shadow-md overflow-hidden flex flex-col justify-between px-3.5 py-3 shrink-0 select-none text-slate-900"
    >
      {/* Top Header: Company Legal Name (left) + Official ARCOS Logo (right) */}
      <div className="flex items-start justify-between gap-2">
        <div className="font-display font-extrabold text-[9.5px] leading-[1.18] tracking-tight text-slate-900 uppercase">
          ARCOS SKILL
          <br />
          MANAGEMENT
          <br />
          SERVICES PVT. LTD.
        </div>

        <img
          src={COMPANY_LOGO_SRC}
          alt="ARCOS company logo"
          referrerPolicy="no-referrer"
          className="w-[56px] h-auto object-contain mix-blend-multiply brightness-125 contrast-125 shrink-0"
        />
      </div>

      {/* Centered Rectangular 35x45 mm Portrait Box */}
      <div className="mt-1.5 mx-auto w-[66px] h-[84px] border-[1.5px] border-slate-900 bg-white overflow-hidden flex items-center justify-center shrink-0">
        {showImage ? (
          <img
            src={photoSrc}
            alt={employee ? `${employee.name} studio portrait` : 'Employee studio portrait'}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            style={{
              filter: studioEnhance
                ? 'contrast(1.06) brightness(1.05) saturate(1.03)'
                : 'none',
            }}
            className="w-full h-full object-cover bg-white"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-400">
            <User className="w-5 h-5" aria-hidden="true" />
            <span className="text-[6.5px] font-medium mt-0.5">35×45 mm</span>
          </div>
        )}
      </div>

      {/* Reference-Aligned Colon-Separated Metadata Rows */}
      <div className="mt-2 space-y-[2.5px] text-[7.3px] leading-[1.24] flex-1">
        {detailRows.map((row) => (
          <div
            key={row.label}
            className="grid grid-cols-[90px_7px_1fr] items-start gap-x-0.5"
          >
            <span className="font-semibold text-slate-900">{row.label}</span>
            <span className="font-bold text-slate-900">:</span>
            <span
              className={`font-medium text-slate-900 truncate ${
                row.mono ? 'font-mono tabular-nums' : ''
              }`}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>

      {/* Bottom-Right Seal & Stamp of Issuing Authority */}
      <div className="mt-1 flex justify-end">
        <div className="flex flex-col items-center">
          <div className="relative w-14 h-7 flex items-center justify-center">
            <svg
              viewBox="0 0 80 40"
              className="w-full h-full"
              aria-hidden="true"
            >
              {/* Circular Blue Stamp */}
              <circle
                cx="26"
                cy="20"
                r="14"
                fill="none"
                stroke="#334E8C"
                strokeWidth="1.6"
                opacity="0.72"
              />
              <circle
                cx="26"
                cy="20"
                r="10.5"
                fill="none"
                stroke="#334E8C"
                strokeWidth="0.9"
                strokeDasharray="1.5 1.2"
                opacity="0.65"
              />
              <text
                x="26"
                y="21.5"
                textAnchor="middle"
                fontSize="5"
                fontWeight="700"
                fill="#334E8C"
                opacity="0.8"
              >
                ARCOS
              </text>
              {/* Blue Ink Issuing Signature */}
              <path
                d="M36 24 C40 12, 46 28, 52 16 C55 11, 58 26, 65 18 C69 14, 73 20, 76 17"
                fill="none"
                stroke="#334E8C"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.8"
              />
            </svg>
          </div>
          <div className="text-[6.2px] leading-[1.15] font-semibold text-slate-900 text-center">
            Seal &amp; Stamp of
            <br />
            Issuing Authority
          </div>
        </div>
      </div>
    </div>
  );
}
