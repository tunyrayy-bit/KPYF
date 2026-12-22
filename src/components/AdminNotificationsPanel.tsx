// src/components/AdminNotificationsPanel.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, Eye, Mail, RefreshCw, Send, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface MailProviderStatus {
  smtpConfigured: boolean;
  webhookConfigured: boolean;
  activeMode: 'smtp' | 'webhook' | 'not_configured';
  fromAddress: string;
}

interface AdminNotificationRow {
  id: number;
  recipientEmail: string;
  recipientName: string;
  registrationType: string;
  triggerEvent: string;
  referenceCode: string;
  subject: string;
  bodyText: string;
  deliveryStatus: 'sent' | 'queued' | 'failed';
  deliveryMode: string;
  errorMessage: string;
  sentAt: string | null;
  createdAt: string;
}

interface RegistrationDraftRow {
  id: number;
  registrationType: string;
  email: string;
  fullName: string;
  targetLabel: string;
  targetEventId: number | null;
  completionPct: number;
  missingFields: string[];
  status: 'in_progress' | 'reminded' | 'completed';
  reminderCount: number;
  reminderSentAt: string | null;
  lastActivityAt: string;
  updatedAt: string;
}

interface AdminNotificationsPanelProps {
  events: Array<{ id: number; title: string; eventDate: string }>;
  onToast: (msg: string) => void;
}

const TRIGGER_LABELS: Record<string, string> = {
  completed: 'Completed',
  incomplete_reminder: 'Reminder',
  status_update: 'Status Update',
  event_reminder: 'Event Reminder',
  test: 'Test',
};

export const AdminNotificationsPanel: React.FC<AdminNotificationsPanelProps> = ({
  events,
  onToast,
}) => {
  const { authFetch } = useAuth();
  const [provider, setProvider] = useState<MailProviderStatus | null>(null);
  const [logs, setLogs] = useState<AdminNotificationRow[]>([]);
  const [drafts, setDrafts] = useState<RegistrationDraftRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [logFilter, setLogFilter] = useState('all');
  const [previewItem, setPreviewItem] = useState<AdminNotificationRow | null>(null);

  const [eventTarget, setEventTarget] = useState('marathon_athletes');
  const [customNote, setCustomNote] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/notifications');
      if (res.ok) {
        const json = await res.json();
        setProvider(json.provider);
        setLogs(json.notifications || []);
        setDrafts(json.drafts || []);
      } else {
        onToast('Unable to load notification records.');
      }
    } catch {
      onToast('Network error loading notifications.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, onToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const sendTestEmail = async () => {
    setBusyAction('test');
    try {
      const res = await authFetch('/api/admin/notifications/test', { method: 'POST' });
      const json = await res.json();
      if (res.ok) {
        const st = json.result?.deliveryStatus;
        onToast(
          st === 'sent'
            ? 'Test email sent to your inbox.'
            : st === 'queued'
              ? 'Test email logged and queued (SMTP/webhook not configured yet).'
              : `Test email failed: ${json.result?.errorMessage || 'Check mail configuration.'}`
        );
        await loadData();
      } else {
        onToast(json.error || 'Could not send test email.');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const sendDraftReminder = async (draftId?: number) => {
    setBusyAction(draftId ? `draft-${draftId}` : 'batch-drafts');
    try {
      const res = await authFetch('/api/admin/notifications/send-reminders', {
        method: 'POST',
        body: JSON.stringify(draftId ? { draftId } : {}),
      });
      const json = await res.json();
      if (res.ok) {
        onToast(
          `Processed ${json.total} reminder(s): ${json.sentCount} sent, ${json.queuedCount} queued, ${json.failedCount} failed.`
        );
        await loadData();
      } else {
        onToast(json.error || 'Failed to dispatch reminder(s).');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const sendEventReminders = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('event-reminders');
    try {
      const body =
        eventTarget === 'marathon_athletes'
          ? { targetType: 'marathon_athletes', customNote }
          : { targetType: 'event', eventId: Number(eventTarget), customNote };
      const res = await authFetch('/api/admin/notifications/send-event-reminders', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (res.ok) {
        onToast(
          `Event reminders processed: ${json.sentCount} sent, ${json.queuedCount} queued, ${json.failedCount} failed.`
        );
        setCustomNote('');
        await loadData();
      } else {
        onToast(json.error || 'Unable to send event reminders.');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const retryEmail = async (id: number) => {
    setBusyAction(`retry-${id}`);
    try {
      const res = await authFetch(`/api/admin/notifications/${id}/retry`, { method: 'POST' });
      const json = await res.json();
      if (res.ok) {
        const st = json.result?.deliveryStatus;
        onToast(
          st === 'sent'
            ? 'Email delivered successfully on retry.'
            : `Retry result: ${st}${json.result?.errorMessage ? ` (${json.result.errorMessage})` : ''}.`
        );
        await loadData();
      } else {
        onToast(json.error || 'Retry failed.');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const incompleteDrafts = useMemo(
    () => drafts.filter((d) => d.status !== 'completed'),
    [drafts]
  );

  const filteredLogs = useMemo(() => {
    return logs.filter((n) => {
      if (logFilter === 'all') return true;
      if (logFilter === 'needs_attention') {
        return n.deliveryStatus === 'queued' || n.deliveryStatus === 'failed';
      }
      return n.triggerEvent === logFilter;
    });
  }, [logs, logFilter]);

  const counts = useMemo(() => {
    return {
      sent: logs.filter((l) => l.deliveryStatus === 'sent').length,
      queued: logs.filter((l) => l.deliveryStatus === 'queued').length,
      failed: logs.filter((l) => l.deliveryStatus === 'failed').length,
      incomplete: incompleteDrafts.length,
    };
  }, [logs, incompleteDrafts]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[#0F1F2E]">
            Email Notifications & Registration Reminders
          </h2>
          <p className="text-xs text-[#5A6B62]">
            Automatic confirmation emails on completed registrations, reminders for unfinished forms, and event notifications.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E7E3] bg-white hover:bg-[#F3F6F4] text-xs font-semibold text-[#0F1F2E]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={sendTestEmail}
            disabled={busyAction === 'test'}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-xs font-semibold disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{busyAction === 'test' ? 'Sending...' : 'Send Test Email to Me'}</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ['Sent', counts.sent, 'text-[#0B6E4F]'],
          ['Queued (Awaiting Mailer)', counts.queued, 'text-[#7A540C]'],
          ['Failed', counts.failed, 'text-rose-700'],
          ['Unfinished Registrations', counts.incomplete, 'text-[#0F1F2E]'],
        ].map(([label, val, tone]) => (
          <div key={String(label)} className="bg-white border border-[#E2E7E3] rounded-xl p-4 space-y-1">
            <p className="text-xs text-[#5A6B62]">{label}</p>
            <p className={`font-mono text-2xl font-bold tabular-nums ${tone}`}>
              {Number(val).toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      {/* Provider Configuration Card */}
      <div className="bg-white border border-[#E2E7E3] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#0B6E4F]" />
            <h3 className="text-sm font-bold text-[#0F1F2E]">
              Outbound Mail Provider:{' '}
              <span
                className={
                  provider?.activeMode === 'not_configured' ? 'text-[#7A540C]' : 'text-[#0B6E4F]'
                }
              >
                {provider?.activeMode === 'smtp'
                  ? 'SMTP Connected'
                  : provider?.activeMode === 'webhook'
                    ? 'Email Webhook Connected'
                    : 'Not Configured (Queue & Preview Mode)'}
              </span>
            </h3>
          </div>
          <p className="text-xs text-[#5A6B62]">
            Sender address: <span className="font-mono text-[#0F1F2E]">{provider?.fromAddress || '—'}</span>
          </p>
          {provider?.activeMode === 'not_configured' && (
            <p className="text-xs text-[#5A6B62] leading-relaxed">
              Emails are logged and previewable here right now. To deliver live emails to Gmail and other inboxes, add{' '}
              <span className="font-mono">SMTP_HOST</span>, <span className="font-mono">SMTP_PORT</span>,{' '}
              <span className="font-mono">SMTP_USER</span>, <span className="font-mono">SMTP_PASS</span>, and{' '}
              <span className="font-mono">SMTP_FROM</span> (or <span className="font-mono">EMAIL_WEBHOOK_URL</span>) in environment Secrets and retry queued messages.
            </p>
          )}
        </div>
      </div>

      {/* Incomplete / About-to-Complete Registrations */}
      <div className="bg-white border border-[#E2E7E3] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#E2E7E3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
              Incomplete & About-to-Complete Registrations ({incompleteDrafts.length})
            </h3>
            <p className="text-xs text-[#5A6B62]">
              Users who began filling out a form and have not yet submitted. Medical notes and photos are never stored in drafts.
            </p>
          </div>
          <button
            type="button"
            disabled={incompleteDrafts.length === 0 || busyAction === 'batch-drafts'}
            onClick={() => sendDraftReminder()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F1F2E] hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50 shrink-0"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>
              {busyAction === 'batch-drafts' ? 'Sending Batch...' : 'Remind All Incomplete'}
            </span>
          </button>
        </div>

        {incompleteDrafts.length === 0 ? (
          <p className="p-6 text-sm text-[#5A6B62]">
            No unfinished registrations recorded yet. When visitors enter an email address in a registration form without finishing, they will appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E7E3] text-[#5A6B62] uppercase">
                <tr>
                  <th className="py-3 px-4">Individual</th>
                  <th className="py-3 px-4">Registration</th>
                  <th className="py-3 px-4">Progress</th>
                  <th className="py-3 px-4">Missing Fields</th>
                  <th className="py-3 px-4">Reminders</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E7E3]">
                {incompleteDrafts.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0F1F2E]">{d.fullName || 'Prospective Applicant'}</p>
                      <p className="text-[#5A6B62]">{d.email}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#0F1F2E]">{d.targetLabel || d.registrationType}</p>
                      <p className="text-[#5A6B62] capitalize">{d.status.replace('_', ' ')}</p>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#0B6E4F] tabular-nums">
                      {d.completionPct}%
                    </td>
                    <td className="py-3 px-4 text-[#5A6B62] max-w-xs">
                      {Array.isArray(d.missingFields) && d.missingFields.length > 0
                        ? d.missingFields.join(', ')
                        : 'Review & submit'}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#5A6B62]">
                      {d.reminderCount}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={busyAction === `draft-${d.id}`}
                        onClick={() => sendDraftReminder(d.id)}
                        className="px-3 py-1.5 rounded-lg border border-[#E2E7E3] bg-white hover:bg-[#F3F6F4] font-semibold text-[#0F1F2E] disabled:opacity-50"
                      >
                        {busyAction === `draft-${d.id}` ? 'Sending...' : 'Send Reminder'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Upcoming Event & Marathon Reminder Sender */}
      <form
        onSubmit={sendEventReminders}
        className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-4"
      >
        <div>
          <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
            Send Upcoming Event / Marathon Reminders
          </h3>
          <p className="text-xs text-[#5A6B62]">
            Notify registered attendees or Harmony Marathon 2027 athletes with schedule, kit collection, or event updates.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            value={eventTarget}
            onChange={(e) => setEventTarget(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#E2E7E3] bg-white text-xs md:col-span-1"
          >
            <option value="marathon_athletes">All Harmony Marathon 2027 Athletes</option>
            {events.map((ev) => (
              <option key={ev.id} value={String(ev.id)}>
                {ev.title} ({ev.eventDate})
              </option>
            ))}
          </select>
          <input
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="Optional reminder message (e.g. kit collection timing, reporting gate)..."
            className="px-3 py-2 rounded-lg border border-[#E2E7E3] text-xs md:col-span-2"
          />
        </div>
        <button
          type="submit"
          disabled={busyAction === 'event-reminders'}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-xs font-semibold disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          <span>
            {busyAction === 'event-reminders' ? 'Dispatching...' : 'Send Event Reminder Emails'}
          </span>
        </button>
      </form>

      {/* Email Notification Log */}
      <div className="bg-white border border-[#E2E7E3] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#E2E7E3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
            Email Notification Log ({filteredLogs.length})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {[
              ['all', 'All'],
              ['completed', 'Completed'],
              ['incomplete_reminder', 'Reminders'],
              ['status_update', 'Status Updates'],
              ['event_reminder', 'Events'],
              ['needs_attention', 'Queued / Failed'],
            ].map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setLogFilter(k)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  logFilter === k
                    ? 'bg-[#0B6E4F] text-white'
                    : 'text-[#3B4A42] hover:bg-[#F3F6F4]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <p className="p-6 text-sm text-[#5A6B62]">No matching notification records found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E7E3] text-[#5A6B62] uppercase">
                <tr>
                  <th className="py-3 px-4">Recipient</th>
                  <th className="py-3 px-4">Subject / Ref</th>
                  <th className="py-3 px-4">Trigger</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E7E3]">
                {filteredLogs.map((row) => (
                  <tr key={row.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0F1F2E]">{row.recipientName || '—'}</p>
                      <p className="text-[#5A6B62]">{row.recipientEmail}</p>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <p className="font-medium text-[#0F1F2E] truncate">{row.subject}</p>
                      <p className="font-mono text-[11px] text-[#5A6B62]">
                        {row.registrationType}
                        {row.referenceCode ? ` · ${row.referenceCode}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-[#3B4A42]">
                      {TRIGGER_LABELS[row.triggerEvent] || row.triggerEvent}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-semibold uppercase ${
                          row.deliveryStatus === 'sent'
                            ? 'text-[#0B6E4F]'
                            : row.deliveryStatus === 'failed'
                              ? 'text-rose-700'
                              : 'text-[#7A540C]'
                        }`}
                      >
                        {row.deliveryStatus}
                      </span>
                      <p className="text-[11px] text-[#5A6B62]">{row.deliveryMode}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-[#5A6B62] tabular-nums whitespace-nowrap">
                      {row.createdAt ? new Date(row.createdAt).toLocaleString() : '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(row)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E2E7E3] hover:bg-[#F3F6F4] text-[#0F1F2E]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                      {(row.deliveryStatus === 'queued' || row.deliveryStatus === 'failed') && (
                        <button
                          type="button"
                          disabled={busyAction === `retry-${row.id}`}
                          onClick={() => retryEmail(row.id)}
                          className="px-2.5 py-1 rounded bg-[#0B6E4F] text-white font-semibold disabled:opacity-50"
                        >
                          {busyAction === `retry-${row.id}` ? '...' : 'Retry'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Safe Plain-Text Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#E2E7E3] max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E7E3] pb-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#0B6E4F]">
                  {TRIGGER_LABELS[previewItem.triggerEvent] || previewItem.triggerEvent} ·{' '}
                  {previewItem.deliveryStatus.toUpperCase()} ({previewItem.deliveryMode})
                </p>
                <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                  {previewItem.subject}
                </h3>
                <p className="text-xs text-[#5A6B62]">
                  To: {previewItem.recipientName ? `${previewItem.recipientName} ` : ''}
                  &lt;{previewItem.recipientEmail}&gt;
                </p>
              </div>
              <button
                type="button"
                aria-label="Close email preview"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {previewItem.errorMessage && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900">
                Delivery note: {previewItem.errorMessage}
              </div>
            )}
            <pre className="p-4 rounded-lg bg-[#F8F9F7] border border-[#E2E7E3] text-xs text-[#1F2D27] whitespace-pre-wrap font-sans leading-relaxed">
              {previewItem.bodyText}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
