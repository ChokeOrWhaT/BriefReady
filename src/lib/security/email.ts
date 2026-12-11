import { isEmailConfigured } from '@/lib/env';

export interface EmailSendResult {
  sent: boolean;
  provider: 'resend' | 'fallback_link';
  message: string;
}

export async function sendInvitationEmail({
  to,
  projectName,
  inviterName,
  inviteUrl,
}: {
  to: string;
  projectName: string;
  inviterName: string;
  inviteUrl: string;
}): Promise<EmailSendResult> {
  if (!isEmailConfigured()) {
    return {
      sent: false,
      provider: 'fallback_link',
      message:
        'Email delivery is not configured (set RESEND_API_KEY and EMAIL_FROM in .env.local). Use the Copy Invitation Link button to share access directly.',
    };
  }

  const from = process.env.EMAIL_FROM || 'BriefReady <noreply@briefready.app>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `${inviterName} invited you to clarify requirements for "${projectName}" on BriefReady`,
      text: `You have been invited to review requirements and collaborate on "${projectName}".\n\nOpen your invitation link:\n${inviteUrl}\n\nThis invitation is bound to ${to}.`,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    return {
      sent: false,
      provider: 'fallback_link',
      message: `Email provider returned ${res.status}. Invitation link was still created — copy and share it directly. ${errText.slice(0, 120)}`,
    };
  }

  return {
    sent: true,
    provider: 'resend',
    message: `Invitation email sent to ${to}.`,
  };
}
