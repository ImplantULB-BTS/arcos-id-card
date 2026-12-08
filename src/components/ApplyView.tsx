import {
  AlertCircle,
  BadgeCheck,
  CheckCircle2,
  Lock,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { BloodGroup, EmployeeRecord, Gender } from '../types/employee.ts';
import { issueEmployeeIdCard, verifyEmployeeById } from '../utils/api.ts';
import { exportCr80CardPng } from '../utils/cr80Export.ts';
import {
  ALLOWED_BLOOD_GROUPS,
  ALLOWED_GENDERS,
  normalizeEmployeeId,
  validateEmployeeApplicationInput,
} from '../utils/employeeLogic.ts';
import { processStudioPortrait } from '../utils/studioPhoto.ts';
import { LiveCardPreview } from './LiveCardPreview.tsx';

interface ApplyViewProps {
  activeEmployee: EmployeeRecord | null;
  onEmployeeLoaded: (emp: EmployeeRecord | null) => void;
}

export function ApplyView({ activeEmployee, onEmployeeLoaded }: ApplyViewProps) {
  const [empIdQuery, setEmpIdQuery] = useState(activeEmployee?.id || '');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(activeEmployee?.bloodGroup || 'O+');
  const [gender, setGender] = useState<Gender>(activeEmployee?.gender || 'Male');
  const [mobile, setMobile] = useState(activeEmployee?.mobile || '');
  const [emergency, setEmergency] = useState(activeEmployee?.emergency || '');
  const [photoData, setPhotoData] = useState<string>(activeEmployee?.photoData || '');
  const [studioEnhance, setStudioEnhance] = useState(true);
  const [processingPhoto, setProcessingPhoto] = useState(false);

  const [formError, setFormError] = useState('');
  const [issuing, setIssuing] = useState(false);
  const [issuedBanner, setIssuedBanner] = useState(false);

  useEffect(() => {
    if (activeEmployee) {
      setEmpIdQuery(activeEmployee.id);
      setBloodGroup(activeEmployee.bloodGroup);
      setGender(activeEmployee.gender);
      setMobile(activeEmployee.mobile);
      setEmergency(activeEmployee.emergency);
      setPhotoData(activeEmployee.photoData);
      setVerifyError('');
      setFormError('');
    }
  }, [activeEmployee]);

  const runVerification = async (targetId: string) => {
    const cleanId = normalizeEmployeeId(targetId);
    if (!cleanId) {
      setVerifyError('Please enter your official Employee ID.');
      return;
    }
    setVerifying(true);
    setVerifyError('');
    setIssuedBanner(false);
    try {
      const emp = await verifyEmployeeById(cleanId);
      onEmployeeLoaded(emp);
      setBloodGroup(emp.bloodGroup);
      setGender(emp.gender);
      setMobile(emp.mobile);
      setEmergency(emp.emergency);
      setPhotoData(emp.photoData);
    } catch (err) {
      setVerifyError(
        err instanceof Error
          ? err.message
          : 'Employee ID not found in the HR-approved Master Database.'
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifySubmit = async (e: FormEvent) => {
    e.preventDefault();
    await runVerification(empIdQuery);
  };

  const handleReset = () => {
    onEmployeeLoaded(null);
    setEmpIdQuery('');
    setVerifyError('');
    setFormError('');
    setIssuedBanner(false);
    setPhotoData('');
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeEmployee) return;
    setProcessingPhoto(true);
    setFormError('');
    try {
      const processed = await processStudioPortrait(file, studioEnhance);
      setPhotoData(processed);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to process portrait photo.');
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleIssueCard = async () => {
    if (!activeEmployee) return;
    setFormError('');
    setIssuedBanner(false);

    const validation = validateEmployeeApplicationInput({
      bloodGroup,
      gender,
      mobile,
      emergency,
      photoData,
    });
    if (!validation.valid) {
      setFormError(validation.error);
      return;
    }

    setIssuing(true);
    try {
      const updated = await issueEmployeeIdCard(activeEmployee.id, validation.normalized);
      onEmployeeLoaded(updated);
      setIssuedBanner(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to issue official CR80 ID card.');
    } finally {
      setIssuing(false);
    }
  };

  return (
    <section aria-labelledby="apply-heading" className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
      <div className="mb-6">
        <p className="text-xs font-semibold text-sky-600">
          Arcos Skill Management Services Pvt. Ltd. · Employee Onboarding Portal
        </p>
        <h1
          id="apply-heading"
          className="font-display text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight mt-1 text-balance"
        >
          Employee ID Card Application
        </h1>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 mt-1.5 pb-4 border-b border-slate-200">
          <p className="text-xs sm:text-[13px] text-slate-600 max-w-2xl leading-relaxed">
            Enter your approved Employee ID first to automatically load your verified official
            details (Name, Principle Employer, Casper ID, Date of Joining, Designation) from Arcos
            HR records, then upload your portrait for automatic pure-white background 35×45 mm
            studio enhancement.
          </p>
          <span className="text-[11px] text-slate-500 font-medium shrink-0">
            Verified Employee ID required · Auto-populated from HR Master Database
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
          <h2 className="font-display text-sm sm:text-[15px] font-bold text-slate-900">
            01. Verify Employee ID (Approved Employee Database)
          </h2>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Only employees present in the HR Admin-approved Employee Master Database may apply for
            or generate an Arcos Employee ID card.
          </p>

          <form onSubmit={handleVerifySubmit} className="mt-4 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <label htmlFor="emp-id-input" className="sr-only">
                Employee ID
              </label>
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="emp-id-input"
                type="text"
                value={empIdQuery}
                onChange={(e) => setEmpIdQuery(e.target.value)}
                placeholder="Enter Employee ID (e.g., ARC-1001)"
                required
                className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-xs sm:text-sm font-mono uppercase placeholder:normal-case placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
            </div>
            <button
              type="submit"
              disabled={verifying}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B1528] hover:bg-slate-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-4 h-4 text-sky-400" aria-hidden="true" />
              <span>{verifying ? 'Verifying...' : 'Verify Employee ID'}</span>
            </button>
          </form>

          <p className="mt-2 text-[11px] text-slate-500">
            Approved sample IDs:{' '}
            <button
              type="button"
              onClick={() => {
                setEmpIdQuery('ARC-1001');
                runVerification('ARC-1001');
              }}
              className="font-mono font-semibold text-sky-700 hover:underline"
            >
              ARC-1001
            </button>
            {' · '}
            <button
              type="button"
              onClick={() => {
                setEmpIdQuery('ARC-1002');
                runVerification('ARC-1002');
              }}
              className="font-mono font-semibold text-sky-700 hover:underline"
            >
              ARC-1002
            </button>
          </p>

          {verifyError && (
            <div
              role="alert"
              className="mt-3 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {verifyError} Try <strong className="font-mono">ARC-1001</strong> or{' '}
                <strong className="font-mono">ARC-1002</strong>, or contact HR Admin.
              </span>
            </div>
          )}

          <hr className="my-5 border-slate-200" />

          {!activeEmployee ? (
            <div className="border border-dashed border-slate-300 rounded-xl bg-slate-50 px-6 py-10 text-center">
              <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center mx-auto text-slate-400 mb-3">
                <Lock className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xs sm:text-sm font-bold text-slate-800">
                Verify Your Employee ID to Unlock Application &amp; ID Card Generation
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 max-w-md mx-auto mt-1.5 leading-relaxed">
                Enter your official Employee ID above and click <strong>Verify Employee ID</strong>.
                Your Name, Principle Employer, Casper ID, Date of Joining, and Designation will load
                automatically from Arcos HR&apos;s approved employee database.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Auto-Populated HR Record Summary */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Verified in HR Master Database</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
                  >
                    Change ID
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="col-span-2">
                    <span className="text-[11px] text-slate-500 block">Principle Employer</span>
                    <span className="font-semibold text-slate-900">
                      {activeEmployee.principleEmployer}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Employee Name</span>
                    <span className="font-bold text-slate-900">{activeEmployee.name}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Designation</span>
                    <span className="font-semibold text-slate-800">
                      {activeEmployee.designation}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Casper ID</span>
                    <span className="font-mono font-semibold text-sky-700 tabular-nums">
                      {activeEmployee.vendorId}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Date of Joining</span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      {activeEmployee.doj}
                    </span>
                  </div>
                </div>
              </div>

              {/* Step 02: Studio Portrait & Contact Details */}
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 mb-3">
                  02. Studio Portrait (35×45 mm) &amp; Emergency Details
                </h3>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="photo-upload"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Upload Portrait Photo
                    </label>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <label
                        htmlFor="photo-upload"
                        className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer text-xs text-slate-700 transition-colors"
                      >
                        <Upload className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
                        <span className="truncate font-medium">
                          {processingPhoto ? 'Processing 35×45 mm...' : 'Choose portrait image'}
                        </span>
                        <input
                          id="photo-upload"
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handlePhotoUpload}
                          className="sr-only"
                        />
                      </label>
                      <label className="inline-flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={studioEnhance}
                          onChange={(e) => setStudioEnhance(e.target.checked)}
                          className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                        />
                        <span>Auto Studio White-Balance &amp; Contrast</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="input-gender"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Gender
                    </label>
                    <select
                      id="input-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value as Gender)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      {ALLOWED_GENDERS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="input-blood"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Blood Group
                    </label>
                    <select
                      id="input-blood"
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      {ALLOWED_BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="input-mobile"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Mobile Number
                    </label>
                    <input
                      id="input-mobile"
                      type="tel"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="input-emergency"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Emergency Contact
                    </label>
                    <input
                      id="input-emergency"
                      type="tel"
                      value={emergency}
                      onChange={(e) => setEmergency(e.target.value)}
                      placeholder="+91 91234 56789"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="mt-3 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={issuing || processingPhoto}
                  onClick={handleIssueCard}
                  className="mt-4 w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                  <span>{issuing ? 'Issuing Official ID Card...' : 'Save & Issue Official CR80 ID Card'}</span>
                </button>

                {issuedBanner && (
                  <div
                    role="status"
                    className="mt-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex flex-wrap items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>Official ID Card generated and logged in HR Vault.</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        exportCr80CardPng(
                          {
                            ...activeEmployee,
                            bloodGroup,
                            gender,
                            mobile,
                            emergency,
                            photoData,
                          },
                          'front'
                        )
                      }
                      className="font-bold underline text-emerald-900 hover:text-emerald-700"
                    >
                      Download PNG
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANEL */}
        <div className="lg:col-span-6">
          <LiveCardPreview
            employee={activeEmployee}
            bloodGroupOverride={activeEmployee ? bloodGroup : undefined}
            genderOverride={activeEmployee ? gender : undefined}
            mobileOverride={activeEmployee ? mobile : undefined}
            emergencyOverride={activeEmployee ? emergency : undefined}
            photoOverride={activeEmployee ? photoData : undefined}
            studioEnhance={studioEnhance}
          />
        </div>
      </div>
    </section>
  );
}
