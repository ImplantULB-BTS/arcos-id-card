import { useMemo } from 'react';
import type { BloodGroup, EmployeeRecord, Gender } from '../types/employee.ts';
import { DEFAULT_PRINCIPLE_EMPLOYER } from '../utils/employeeLogic.ts';
import { generateVerificationMatrix } from '../utils/qrMatrix.ts';
import { COMPANY_LOGO_SRC } from './Header.tsx';

interface Cr80CardBackProps {
  employee: EmployeeRecord | null;
  bloodGroupOverride?: BloodGroup;
  genderOverride?: Gender;
  mobileOverride?: string;
  emergencyOverride?: string;
}

export function Cr80CardBack({
  employee,
  bloodGroupOverride,
  genderOverride,
  mobileOverride,
  emergencyOverride,
}: Cr80CardBackProps) {
  const empId = employee?.id || 'ARC-XXXX';
  const casperId = employee?.vendorId || 'CSP-XXX';
  const principleEmployer = employee?.principleEmployer || DEFAULT_PRINCIPLE_EMPLOYER;

  const qrMatrix = useMemo(
    () => generateVerificationMatrix(`ARCOS|${empId}|${casperId}`),
    [empId, casperId]
  );

  const infoRows: { label: string; value: string; mono?: boolean }[] = [
    { label: 'Principle Employer', value: principleEmployer },
    { label: 'Employee ID', value: empId, mono: true },
    { label: 'Casper ID', value: casperId, mono: true },
    { label: 'Gender', value: genderOverride || employee?.gender || 'Male' },
    { label: 'Department', value: employee?.dept || 'Operations' },
    { label: 'Date of Joining', value: employee?.doj || 'DD-MM-YYYY', mono: true },
    { label: 'Blood Group', value: bloodGroupOverride || employee?.bloodGroup || 'O+', mono: true },
    { label: 'Mobile', value: mobileOverride || employee?.mobile || '+91 98765 43210', mono: true },
    {
      label: 'Emergency',
      value: emergencyOverride || employee?.emergency || '+91 91234 56789',
      mono: true,
    },
  ];

  return (
    <div
      data-testid="cr80-card-back"
      className="cr80-card bg-white rounded-xl border border-slate-300 shadow-md overflow-hidden flex flex-col justify-between px-3.5 py-3 shrink-0 select-none text-slate-900"
    >
      {/* Clean White Header Matching Front Card */}
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-200">
        <div>
          <div className="font-display font-extrabold text-[8.5px] leading-tight text-slate-900 uppercase">
            ARCOS SKILL MANAGEMENT
            <br />
            SERVICES PVT. LTD.
          </div>
          <p className="text-[6.8px] font-semibold text-slate-500 uppercase mt-0.5 tracking-wide">
            Employee Identity Verification
          </p>
        </div>

        <img
          src={COMPANY_LOGO_SRC}
          alt="ARCOS company logo"
          referrerPolicy="no-referrer"
          className="w-[46px] h-auto object-contain mix-blend-multiply brightness-125 contrast-125 shrink-0"
        />
      </div>

      {/* Structured Verification Details */}
      <div className="my-2 space-y-[3px] text-[7.3px] leading-[1.25] bg-slate-50/70 p-2 rounded border border-slate-200">
        {infoRows.map((row) => (
          <div key={row.label} className="grid grid-cols-[80px_7px_1fr] items-start gap-x-0.5">
            <span className="font-semibold text-slate-700">{row.label}</span>
            <span className="font-bold text-slate-700">:</span>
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

      {/* Instructions */}
      <div className="text-[7px] text-slate-700 leading-snug">
        <p className="font-bold text-slate-900 mb-0.5">Company Instructions:</p>
        <p>
          1. This card is the property of Arcos Skill Management Services Pvt. Ltd. and must be
          displayed while on duty.
        </p>
        <p>2. If found, please return to the nearest Arcos HR office.</p>
      </div>

      {/* Bottom Row: QR Verification + Seal & Stamp */}
      <div className="flex items-end justify-between pt-2 mt-1 border-t border-slate-200">
        <div className="flex items-center gap-1.5">
          <div className="w-10 h-10 p-0.5 border border-slate-400 bg-white flex items-center justify-center shrink-0">
            <svg
              viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`}
              className="w-full h-full fill-slate-900"
              role="img"
              aria-label={`Verification QR matrix for ${empId}`}
            >
              {qrMatrix.map((row, rIdx) =>
                row.map((on, cIdx) =>
                  on ? (
                    <rect key={`${rIdx}-${cIdx}`} x={cIdx} y={rIdx} width={1} height={1} />
                  ) : null
                )
              )}
            </svg>
          </div>
          <span className="text-[6.2px] text-slate-500 max-w-[58px] leading-tight">
            Scan to verify HR Master record
          </span>
        </div>

        <div className="text-center">
          <div className="italic font-serif text-[10px] text-[#334E8C]">Arcos HR</div>
          <div className="border-t border-slate-400 text-[6.2px] font-semibold text-slate-800 pt-0.5">
            Issuing Authority
          </div>
        </div>
      </div>
    </div>
  );
}
