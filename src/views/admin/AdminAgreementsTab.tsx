import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { CustomerAgreementStatus } from '../../types';
import { FileText, Save, CheckCircle2, UserRound, History } from 'lucide-react';

const statusOptions: Array<{
  value: CustomerAgreementStatus;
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

const statusBadge = (status: CustomerAgreementStatus) => {
  if (status === 'pending') return 'border-rose-500/40 bg-rose-500/10 text-rose-300';
  if (status === 'running') return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300';
  if (status === 'success') return 'border-green-500/40 bg-green-500/10 text-green-300';
  return 'border-slate-500/40 bg-slate-500/10 text-slate-300';
};

export const AdminAgreementsTab: React.FC = () => {
  const { users, customerAgreements, createCustomerAgreement, updateCustomerAgreementStatus } = useApp();
  const [selectedUserId, setSelectedUserId] = useState('');
  const [heading, setHeading] = useState('');
  const [details, setDetails] = useState('');
  const [status, setStatus] = useState<CustomerAgreementStatus>('pending');
  const [isSaving, setIsSaving] = useState(false);
  const [updatingAgreementId, setUpdatingAgreementId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);

  const customers = useMemo(
    () => (Array.isArray(users) ? users : [])
      .filter((user) => user && (!user.role || user.role === 'user'))
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''))),
    [users]
  );

  const selectedCustomer = customers.find((user) => user.id === selectedUserId);
  const selectedAgreements = useMemo(
    () => customerAgreements
      .filter((agreement) => agreement.userId === selectedUserId)
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()),
    [customerAgreements, selectedUserId]
  );

  const handlePublish = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedUserId) {
      setFeedback({ success: false, message: 'Select a customer account first.' });
      return;
    }
    if (!heading.trim() || !details.trim()) {
      setFeedback({ success: false, message: 'Enter both Agreement text fields.' });
      return;
    }

    setIsSaving(true);
    setFeedback(null);
    const result = await createCustomerAgreement({
      userId: selectedUserId,
      heading: heading.trim(),
      details: details.trim(),
      status,
    });
    setFeedback(result);
    if (result.success) {
      setHeading('');
      setDetails('');
      setStatus('pending');
    }
    setIsSaving(false);
  };

  const handleStatusChange = async (agreementId: string, nextStatus: CustomerAgreementStatus) => {
    setUpdatingAgreementId(agreementId);
    setFeedback(null);
    const result = await updateCustomerAgreementStatus(agreementId, nextStatus);
    setFeedback(result);
    setUpdatingAgreementId(null);
  };

  return (
    <div className="w-full min-w-0 space-y-5">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <FileText className="h-5 w-5 text-amber-400" />
          Agreement Management
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Select one customer to publish an Agreement only to that customer's Account.
        </p>
      </div>

      <section className="space-y-3 rounded-xl border border-[#273149] bg-[#111725] p-4 sm:p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <UserRound className="h-4 w-4 text-cyan-400" />
          Select Customer
        </div>
        <select
          value={selectedUserId}
          onChange={(event) => {
            setSelectedUserId(event.target.value);
            setFeedback(null);
          }}
          className="w-full rounded-lg border border-[#29364e] bg-[#0b111d] px-3.5 py-3 text-sm text-white outline-none focus:border-cyan-400"
        >
          <option value="">Choose a customer account</option>
          {customers.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name} · UID {customer.uid}
            </option>
          ))}
        </select>
        {selectedCustomer && (
          <p className="text-[11px] text-slate-400">
            Selected: <strong className="text-cyan-300">{selectedCustomer.name}</strong>
            {' · '}UID {selectedCustomer.uid}
          </p>
        )}
      </section>

      {selectedCustomer ? (
        <>
          <form onSubmit={handlePublish} className="space-y-4 rounded-xl border border-[#273149] bg-[#111725] p-4 sm:p-5">
            <div>
              <h3 className="text-sm font-bold text-white">Create Agreement</h3>
              <p className="mt-1 text-[11px] text-slate-400">
                This Agreement will be visible only in {selectedCustomer.name}'s Account.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="customer-agreement-heading" className="block text-xs font-semibold text-slate-300">
                Agreement Heading
              </label>
              <input
                id="customer-agreement-heading"
                type="text"
                maxLength={180}
                value={heading}
                onChange={(event) => setHeading(event.target.value)}
                placeholder="Agreement with XXXXXXXXX"
                className="w-full rounded-lg border border-[#29364e] bg-[#0b111d] px-3.5 py-3 text-sm text-white outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="customer-agreement-details" className="block text-xs font-semibold text-slate-300">
                Agreement Details
              </label>
              <textarea
                id="customer-agreement-details"
                rows={7}
                maxLength={12000}
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                placeholder="Write the Agreement details for this customer..."
                className="w-full resize-y rounded-lg border border-[#29364e] bg-[#0b111d] px-3.5 py-3 text-sm leading-6 text-white outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-300">Initial Status</span>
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
            </div>

            {feedback && (
              <div className={`rounded-lg border px-3 py-2.5 text-xs ${feedback.success
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              }`}>
                {feedback.message}
              </div>
            )}

            <button
              type="submit"
              disabled={isSaving}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-3 text-sm font-extrabold text-slate-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {isSaving ? 'Publishing...' : 'Publish Agreement to Selected Customer'}
            </button>
          </form>

          <section className="space-y-3 rounded-xl border border-[#273149] bg-[#111725] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                <History className="h-4 w-4 text-cyan-400" />
                Agreement History
              </h3>
              <span className="text-[10px] text-slate-500">{selectedAgreements.length} record(s)</span>
            </div>

            {selectedAgreements.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#344158] px-4 py-8 text-center text-xs text-slate-500">
                No Agreement has been assigned to this customer yet.
              </div>
            ) : (
              <div className="space-y-3">
                {selectedAgreements.map((agreement) => (
                  <article key={agreement.id} className="rounded-lg border border-[#29364e] bg-[#141a26] p-3.5 sm:p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="break-words text-sm font-bold text-white">{agreement.heading}</h4>
                        <p className="mt-1 text-[10px] text-slate-500">
                          Published {agreement.createdAt ? new Date(agreement.createdAt).toLocaleString() : '—'}
                        </p>
                      </div>
                      <span className={`rounded-lg border px-2.5 py-1 text-[10px] font-extrabold uppercase ${statusBadge(agreement.status)}`}>
                        {agreement.status}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap break-words text-xs leading-6 text-slate-300">{agreement.details}</p>
                    <div className="flex flex-wrap items-center gap-2 border-t border-[#273149] pt-3">
                      <label htmlFor={`agreement-status-${agreement.id}`} className="text-[10px] font-semibold text-slate-400">
                        Change status
                      </label>
                      <select
                        id={`agreement-status-${agreement.id}`}
                        value={agreement.status}
                        disabled={updatingAgreementId === agreement.id}
                        onChange={(event) => void handleStatusChange(agreement.id, event.target.value as CustomerAgreementStatus)}
                        className="min-w-0 flex-1 rounded-lg border border-[#344158] bg-[#0b111d] px-2.5 py-2 text-xs text-white outline-none focus:border-cyan-400 disabled:opacity-50"
                      >
                        {statusOptions.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                      {updatingAgreementId === agreement.id && (
                        <span className="text-[10px] text-cyan-300">Saving status...</span>
                      )}
                    </div>
                    {Array.isArray(agreement.statusHistory) && agreement.statusHistory.length > 0 && (
                      <details className="rounded-lg border border-[#29364e] bg-[#101725] px-3 py-2">
                        <summary className="cursor-pointer text-[10px] font-semibold text-slate-300">
                          Status history ({agreement.statusHistory.length})
                        </summary>
                        <div className="mt-2 space-y-2">
                          {agreement.statusHistory.map((entry, index) => (
                            <div key={`${agreement.id}-status-${index}`} className="flex flex-wrap justify-between gap-2 text-[10px]">
                              <span className={`font-bold uppercase ${statusBadge(entry.status)} rounded px-2 py-0.5`}>{entry.status}</span>
                              <span className="text-slate-500">{entry.changedAt ? new Date(entry.changedAt).toLocaleString() : ''} · {entry.changedBy}</span>
                            </div>
                          ))}
                        </div>
                      </details>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-[#344158] bg-[#111725] px-4 py-12 text-center">
          <UserRound className="mx-auto h-8 w-8 text-slate-500" />
          <p className="mt-3 text-sm font-semibold text-slate-300">Select a customer first</p>
          <p className="mt-1 text-xs text-slate-500">The Agreement editor and history will appear after you choose one account.</p>
        </div>
      )}
    </div>
  );
};
