import { useState } from 'react';
import { ApplyView } from './components/ApplyView.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { HrAdminView } from './components/HrAdminView.tsx';
import { TrackView } from './components/TrackView.tsx';
import type { AppTab, EmployeeRecord } from './types/employee.ts';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('apply');
  const [activeEmployee, setActiveEmployee] = useState<EmployeeRecord | null>(null);
  // Bearer session token kept strictly in React memory (never persisted in Web Storage)
  const [hrToken, setHrToken] = useState<string | null>(null);

  const handleOpenInApply = (emp: EmployeeRecord) => {
    setActiveEmployee(emp);
    setActiveTab('apply');
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F8FAFC] text-slate-900">
      <Header activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1">
        {activeTab === 'apply' && (
          <ApplyView
            activeEmployee={activeEmployee}
            onEmployeeLoaded={setActiveEmployee}
          />
        )}

        {activeTab === 'track' && (
          <TrackView
            onOpenInApply={handleOpenInApply}
            onReturnToApply={() => setActiveTab('apply')}
          />
        )}

        {activeTab === 'admin' && (
          <HrAdminView
            token={hrToken}
            onTokenChange={setHrToken}
            onPreviewEmployee={handleOpenInApply}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
