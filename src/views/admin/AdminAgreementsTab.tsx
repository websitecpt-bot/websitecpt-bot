import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { FileText, Save, CheckCircle2 } from 'lucide-react';

type AgreementStatus = 'pending' | 'running' | 'success' | 'closed';

const statusOptions: Array<{
  value: AgreementStatus;
  label: string;
  selected: string;
  idle: string;
}> = [
  {
    value: 'pending',
    label: 'Pending',
    selected: 'border-rose-500 bg-rose-500 text-white shadow-lg shadow-rose-500/20',
    idle: 'border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20',
  },
  {
    value: 'running',
    label: 'Running',
    selected: 'border-emerald-400 bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20',
    idle: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20',
  },
  {
    value: 'success',
    label: 'Success',
    selected: 'border-green-400 bg-green-500 text-slate-950 shadow-lg shadow-green-500/20',
    idle: 'border-green-500/30 bg-green-500/10 text-green-300 hover:bg-green-500/20',
  },
  {
    value: 'closed',
    label: 'Closed',
    selected: 'border-slate-400 bg-slate-500 text-white',
    idle: 'border-slate-500/30 bg-slate-500/10 text-slate-300 hover:bg-slate-500/20',
  },
];

export const AdminAgreementsTab: React.FC = () => {
  const { systemSettings, updateSystemSettings } = useApp();
  const [heading, setHeading] = useState(systemSettings.agreementHeading || '');
  const [agreementText, setAgreementText] = useState(systemSettings.agreementText || '');
  const [status, setStatus] = useState<AgreementStatus>(systemSettings.agreementStatus || 'pending');
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    setHeading(systemSettings.agreementHeading || '');
    setAgreementText(systemSettings.agreementText || '');
    setStatus(systemSettings.agreementStatus || 'pending');
  }, [systemSettings.agreementHeading, systemSettings.agreementText, systemSettings.agreementStatus]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!heading.trim()) {
      setFeedback({ success: false, message: 'Enter the Agreement heading first.' });
      return;
    }
    if (!agreementText.trim()) {
      setFeedback({ success: false, message: 'Enter the Agreement text first.' });
      return;
    }

    setIsSaving(true);
    setFeedback(null);
    const result = await updateSystemSettings({
      agreementHeading: heading.trim(),
      agreementText: agreementText.trim(),
      agreementStatus: status,
    });
    setFeedback(result);
    setIsSaving(false);
  };

  const selectedStatus = statusOptions.find((option) => option.value === status) || statusOptions[0];

  return (
    <div className="w-full min-w-0 space-y-5">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <FileText className="h-5 w-5 text-amber-400" />
          Agreement Management
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Publish the Agreement heading, details and status. Customers can view these details in Account only.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-4 rounded-xl border border-[#273149] bg-[#111725] p-4 sm:p-5">
        <div className="space-y-1.5">
          <label htmlFor="admin-agreement-heading" className="block text-xs font-semibold text-slate-300">
            Agreement Heading
          </label>
          <input
            id="admin-agreement-heading"
            type="text"
            maxLength={180}
            value={heading}
            onChange={(event) => setHeading(event.target.value)}
            placeholder="Agreement with XXXXXXXXX"
            className="w-full rounded-lg border border-[#29364e] bg-[#0b111d] px-3.5 py-3 text-sm text-white outline-none transition-colors focus:border-amber-400"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="admin-agreement-text" className="block text-xs font-semibold text-slate-300">
            Agreement Details
          </label>
          <textarea
            id="admin-agreement-text"
            rows={7}
            maxLength={12000}
            value={agreementText}
            onChange={(event) => setAgreementText(event.target.value)}
            placeholder="Write the Agreement details that customers should be able to read..."
            className="w-full resize-y rounded-lg border border-[#29364e] bg-[#0b111d] px-3.5 py-3 text-sm leading-6 text-white outline-none transition-colors focus:border-amber-400"
          />
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-300">Agreement Status</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {statusOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={status === option.value}
                onClick={() => setStatus(option.value)}
                className={`min-h-11 rounded-lg border px-3 py-2.5 text-xs font-extrabold uppercase tracking-wide transition-colors ${status === option.value ? option.selected : option.idle}`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-slate-500">Selected status: <strong className="uppercase text-slate-300">{selectedStatus.label}</strong></p>
        </div>

        {feedback && (
          <div className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs ${feedback.success
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
            : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}>
            {feedback.success && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            <span>{feedback.message}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSaving}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-3 text-sm font-extrabold text-slate-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {isSaving ? 'Saving Agreement...' : 'Save Agreement'}
        </button>
      </form>
    </div>
  );
};
