import { Download, Printer, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import type { BloodGroup, CardSide, EmployeeRecord, Gender } from '../types/employee.ts';
import { exportCr80CardPng } from '../utils/cr80Export.ts';
import { Cr80CardBack } from './Cr80CardBack.tsx';
import { Cr80CardFront } from './Cr80CardFront.tsx';

interface LiveCardPreviewProps {
  employee: EmployeeRecord | null;
  bloodGroupOverride?: BloodGroup;
  genderOverride?: Gender;
  mobileOverride?: string;
  emergencyOverride?: string;
  photoOverride?: string;
  studioEnhance?: boolean;
}

export function LiveCardPreview({
  employee,
  bloodGroupOverride,
  genderOverride,
  mobileOverride,
  emergencyOverride,
  photoOverride,
  studioEnhance = true,
}: LiveCardPreviewProps) {
  const [cardSide, setCardSide] = useState<CardSide>('front');
  const [exportingSide, setExportingSide] = useState<'front' | 'back' | null>(null);

  const effectiveEmployee: EmployeeRecord | null = employee
    ? {
        ...employee,
        bloodGroup: bloodGroupOverride || employee.bloodGroup,
        gender: genderOverride || employee.gender,
        mobile: mobileOverride || employee.mobile,
        emergency: emergencyOverride || employee.emergency,
        photoData: photoOverride !== undefined ? photoOverride : employee.photoData,
      }
    : null;

  const handleDownload = async (side: 'front' | 'back') => {
    if (!effectiveEmployee) return;
    setExportingSide(side);
    try {
      await exportCr80CardPng(effectiveEmployee, side);
    } finally {
      setExportingSide(null);
    }
  };

  const handlePrint = () => {
    setCardSide('both');
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
      }, 60);
    });
  };

  const caption =
    cardSide === 'front'
      ? 'Front · CR80 54×85.6 mm'
      : cardSide === 'back'
        ? 'Back · CR80 54×85.6 mm'
        : 'Front & Back · CR80 54×85.6 mm';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
      <div>
        <h2 className="font-display text-sm sm:text-[15px] font-bold text-slate-900">
          Live ID Card Preview
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Exact CR80 vertical 54×85.6 mm print layout · Auto-populated from Master DB
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="ID Card Side View"
          className="inline-flex p-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-medium"
        >
          {(
            [
              { id: 'front', label: 'Front Side' },
              { id: 'back', label: 'Back Side' },
              { id: 'both', label: 'Both Sides' },
            ] as const
          ).map((tab) => {
            const active = cardSide === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCardSide(tab.id)}
                className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                  active
                    ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setCardSide(cardSide === 'front' ? 'back' : 'front')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 hover:text-sky-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 rounded px-1.5 py-1"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Flip card</span>
        </button>
      </div>

      <div
        id="cr80-print-stage"
        className="mt-6 flex flex-wrap items-center justify-center gap-3.5 sm:gap-4 py-2"
      >
        {(cardSide === 'front' || cardSide === 'both') && (
          <Cr80CardFront
            employee={employee}
            bloodGroupOverride={bloodGroupOverride}
            genderOverride={genderOverride}
            emergencyOverride={emergencyOverride}
            photoOverride={photoOverride}
            studioEnhance={studioEnhance}
          />
        )}
        {(cardSide === 'back' || cardSide === 'both') && (
          <Cr80CardBack
            employee={employee}
            bloodGroupOverride={bloodGroupOverride}
            genderOverride={genderOverride}
            mobileOverride={mobileOverride}
            emergencyOverride={emergencyOverride}
          />
        )}
      </div>

      <div className="mt-4 text-center space-y-1.5">
        <p className="text-xs font-semibold text-slate-700">{caption}</p>
        <p className="text-[11px] text-slate-500">
          Official Arcos Skill Management Services Pvt. Ltd. CR80 300-DPI print render.
        </p>

        {effectiveEmployee && (
          <div className="pt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={exportingSide !== null}
              onClick={() => handleDownload('front')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B1528] hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{exportingSide === 'front' ? 'Rendering...' : 'Download Front (300 DPI PNG)'}</span>
            </button>
            <button
              type="button"
              disabled={exportingSide !== null}
              onClick={() => handleDownload('back')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 disabled:opacity-60 text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{exportingSide === 'back' ? 'Rendering...' : 'Download Back (300 DPI PNG)'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print CR80 Layout</span>
            </button>
          </div>
        )}
      </div>

      <div className="mt-5 pt-4 border-t border-slate-200 text-[11px] text-slate-500 space-y-1 leading-relaxed">
        <p className="font-bold text-slate-700">Included on generated card:</p>
        <p>
          <strong className="text-slate-700">Front:</strong> Arcos Skill Management Services Pvt.
          Ltd. header &amp; ARCOS logo · 35×45 mm portrait · Principle Employer · Name · Designation
          · Employee ID · Gender · Casper ID · Date of Joining · Emergency Contact · Department ·
          Blood Group · Seal &amp; Stamp of Issuing Authority
        </p>
        <p>
          <strong className="text-slate-700">Back:</strong> Principle Employer · Employee ID ·
          Casper ID · Gender · Department · Date of Joining · Blood Group · Mobile &amp; Emergency
          contact · Company instructions · Verification QR code · Issuing Authority
        </p>
      </div>
    </div>
  );
}
