// src/components/RegistrationReminderBar.tsx
import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCircle2, ChevronDown, ChevronUp, Clock, Mail } from 'lucide-react';

export interface NotificationStatusPayload {
  id: number | null;
  delivered: boolean;
  deliveryStatus: 'sent' | 'queued' | 'failed';
  deliveryMode: 'smtp' | 'webhook' | 'not_configured';
  errorMessage: string;
}

export type DraftRegistrationType =
  | 'membership'
  | 'athlete'
  | 'event'
  | 'volunteer'
  | 'sponsor'
  | 'mentor'
  | 'mentorship_request'
  | 'idea';

interface RegistrationReminderBarProps {
  registrationType: DraftRegistrationType;
  email: string;
  fullName: string;
  targetLabel: string;
  targetEventId?: number | null;
  completionPct: number;
  missingFields: string[];
  disabled?: boolean;
  variant?: 'kpyf' | 'marathon';
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function formatNotificationSummary(
  status: NotificationStatusPayload | null | undefined,
  email?: string
): string {
  if (!status) return '';
  const target = email ? ` to ${email}` : '';
  if (status.deliveryStatus === 'sent') {
    return `Confirmation email sent${target}.`;
  }
  if (status.deliveryStatus === 'queued') {
    return `Notification logged and queued${target}. Live inbox delivery activates once SMTP or webhook mail credentials are configured by the administrator.`;
  }
  return status.errorMessage
    ? `Notification could not be delivered immediately (${status.errorMessage}), and has been logged for retry.`
    : `Notification could not be delivered immediately and has been logged for administrator retry.`;
}

export const NotificationNotice: React.FC<{
  status?: NotificationStatusPayload | null;
  email?: string;
  className?: string;
}> = ({ status, email, className = '' }) => {
  if (!status) return null;
  const isSent = status.deliveryStatus === 'sent';
  const isFailed = status.deliveryStatus === 'failed';
  return (
    <div
      className={`flex items-start gap-2.5 pt-2 text-xs leading-relaxed ${
        isSent ? 'text-[#0B6E4F]' : isFailed ? 'text-rose-800' : 'text-[#7A540C]'
      } ${className}`}
    >
      {isSent ? (
        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
      ) : (
        <Clock className="w-4 h-4 shrink-0 mt-0.5" />
      )}
      <span>{formatNotificationSummary(status, email)}</span>
    </div>
  );
};

export const RegistrationReminderBar: React.FC<RegistrationReminderBarProps> = ({
  registrationType,
  email,
  fullName,
  targetLabel,
  targetEventId = null,
  completionPct,
  missingFields,
  disabled = false,
  variant = 'kpyf',
}) => {
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'sent' | 'queued' | 'error';
    text: string;
  } | null>(null);
  const lastSavedSigRef = useRef<string>('');

  const trimmedEmail = email.trim().toLowerCase();
  const hasValidEmail = EMAIL_RE.test(trimmedEmail);
  const clampedPct = Math.max(0, Math.min(99, Math.round(completionPct)));

  useEffect(() => {
    if (disabled || !hasValidEmail || clampedPct <= 0) return;

    const payload = {
      registrationType,
      email: trimmedEmail,
      fullName: fullName.trim().slice(0, 120),
      targetLabel: targetLabel.trim().slice(0, 180),
      targetEventId: targetEventId ?? undefined,
      completionPct: clampedPct,
      missingFields: missingFields.slice(0, 20),
    };
    const sig = JSON.stringify(payload);
    if (sig === lastSavedSigRef.current) return;

    const timer = window.setTimeout(() => {
      fetch('/api/registrations/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: sig,
      })
        .then((r) => {
          if (r.ok) {
            lastSavedSigRef.current = sig;
          }
        })
        .catch(() => {
          // Non-blocking background draft save
        });
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [
    disabled,
    hasValidEmail,
    registrationType,
    trimmedEmail,
    fullName,
    targetLabel,
    targetEventId,
    clampedPct,
    missingFields,
  ]);

  const handleSendReminder = async () => {
    if (!hasValidEmail) {
      setFeedback({
        kind: 'error',
        text: 'Enter a valid email address above so we can send your completion reminder.',
      });
      return;
    }
    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/registrations/draft/remind', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          registrationType,
          email: trimmedEmail,
          fullName: fullName.trim().slice(0, 120),
          targetLabel: targetLabel.trim().slice(0, 180),
          targetEventId: targetEventId ?? undefined,
          completionPct: clampedPct,
          missingFields: missingFields.slice(0, 20),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          kind: 'error',
          text: json.error || 'Unable to send reminder email right now.',
        });
        return;
      }
      const status: NotificationStatusPayload | undefined = json.notificationStatus;
      if (status?.deliveryStatus === 'sent') {
        setFeedback({
          kind: 'sent',
          text: `Completion reminder email sent to ${trimmedEmail}.`,
        });
      } else if (status?.deliveryStatus === 'queued') {
        setFeedback({
          kind: 'queued',
          text: `Reminder recorded and queued for ${trimmedEmail}. Live inbox delivery activates once SMTP or webhook mail credentials are configured.`,
        });
      } else {
        setFeedback({
          kind: 'error',
          text: status?.errorMessage || 'Reminder logged, but mail delivery failed.',
        });
      }
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Network error while requesting reminder email.',
      });
    } finally {
      setSending(false);
    }
  };

  if (disabled) return null;

  const accentBar = variant === 'marathon' ? 'bg-[#E5A928]' : 'bg-[#0B6E4F]';

  return (
    <div className="rounded-xl border border-[#E2E7E3] bg-[#F8F9F7] p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 flex-1 min-w-0">
          <div className="flex items-center justify-between text-xs text-[#3B4A42]">
            <span className="font-semibold text-[#0F1F2E]">Registration Progress</span>
            <span className="font-mono font-semibold tabular-nums text-[#0B6E4F]">
              {clampedPct}% complete
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#E2E7E3] overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${accentBar}`}
              style={{ width: `${clampedPct}%` }}
            />
          </div>
          <p className="text-[11px] text-[#5A6B62]">
            {missingFields.length > 0
              ? `Remaining: ${missingFields.slice(0, 4).join(', ')}${
                  missingFields.length > 4 ? ` (+${missingFields.length - 4} more)` : ''
                }`
              : 'All required fields look ready. Submit below to confirm.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSendReminder}
          disabled={sending || !hasValidEmail}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5CF] bg-white hover:bg-[#F3F6F4] text-xs font-semibold text-[#0F1F2E] disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors"
        >
          <Bell className="w-3.5 h-3.5 text-[#0B6E4F]" />
          <span>{sending ? 'Sending...' : 'Email Me a Reminder to Finish'}</span>
        </button>
      </div>

      {!hasValidEmail && clampedPct > 0 && (
        <p className="text-[11px] text-[#5A6B62]">
          Add your email address to enable progress reminders and receive your completion confirmation.
        </p>
      )}

      {feedback && (
        <p
          className={`text-xs leading-relaxed ${
            feedback.kind === 'sent'
              ? 'text-[#0B6E4F]'
              : feedback.kind === 'queued'
                ? 'text-[#7A540C]'
                : 'text-rose-700'
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
};

interface AccountNotificationItem {
  id: number;
  registrationType: string;
  triggerEvent: string;
  referenceCode: string;
  subject: string;
  bodyText: string;
  deliveryStatus: string;
  deliveryMode: string;
  createdAt: string;
  sentAt: string | null;
}

const TRIGGER_LABELS: Record<string, string> = {
  completed: 'Registration Completed',
  incomplete_reminder: 'Completion Reminder',
  status_update: 'Status Update',
  event_reminder: 'Event Reminder',
  test: 'Test Message',
};

export const AccountNotificationsList: React.FC<{
  notifications: AccountNotificationItem[];
  title?: string;
}> = ({ notifications, title = 'Email Notifications & Reminders' }) => {
  const [expandedId, setExpandedId] = useState<number | null>(null);

  return (
    <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Mail className="w-4 h-4 text-[#0B6E4F]" />
        <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">{title}</h3>
      </div>

      {notifications.length === 0 ? (
        <p className="text-sm text-[#5A6B62]">
          No confirmation emails or reminders have been recorded for this email address yet.
        </p>
      ) : (
        <ul className="divide-y divide-[#E2E7E3]">
          {notifications.map((n) => {
            const isExpanded = expandedId === n.id;
            const dateLabel = n.createdAt ? new Date(n.createdAt).toLocaleString() : '—';
            const statusColor =
              n.deliveryStatus === 'sent'
                ? 'text-[#0B6E4F]'
                : n.deliveryStatus === 'failed'
                  ? 'text-rose-700'
                  : 'text-[#7A540C]';
            return (
              <li key={n.id} className="py-3 space-y-2">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : n.id)}
                  className="w-full text-left flex items-start justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-sm font-semibold text-[#0F1F2E] truncate">{n.subject}</p>
                    <p className="text-xs text-[#5A6B62] tabular-nums">
                      {TRIGGER_LABELS[n.triggerEvent] || n.triggerEvent}
                      {n.referenceCode ? ` · ${n.referenceCode}` : ''} ·{' '}
                      <span className={`font-semibold capitalize ${statusColor}`}>
                        {n.deliveryStatus}
                      </span>{' '}
                      · {dateLabel}
                    </p>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-[#5A6B62] shrink-0 mt-1" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#5A6B62] shrink-0 mt-1" />
                  )}
                </button>
                {isExpanded && (
                  <pre className="p-3.5 rounded-lg bg-[#F8F9F7] border border-[#E2E7E3] text-xs text-[#1F2D27] whitespace-pre-wrap font-sans leading-relaxed">
                    {n.bodyText}
                  </pre>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
