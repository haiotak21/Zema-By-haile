// Transactional email via Resend (https://resend.com) — plain HTTP API, no SDK needed.
//
//   RESEND_API_KEY  — required in production
//   EMAIL_FROM      — e.g. "Zema <no-reply@yourdomain.com>" (the domain must be verified in Resend)
//
// Without RESEND_API_KEY (development) emails are printed to the server log instead of sent,
// so sign-up / reset flows can be tested locally. In tests they are kept in `testOutbox`.

export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** Emails "sent" while TEST_MODE=true (tests read verification / reset links from here). */
export const testOutbox: OutgoingEmail[] = [];

export const isEmailConfigured = () => Boolean(process.env.RESEND_API_KEY);

/** Sends an email. Returns false (never throws) so a mail outage can't break sign-up. */
export async function sendEmail(msg: OutgoingEmail): Promise<boolean> {
  if (process.env.TEST_MODE === 'true') {
    testOutbox.push(msg);
    return true;
  }
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV === 'production') {
      console.error(`❌ [EMAIL]: RESEND_API_KEY is not set — could not send "${msg.subject}" to ${msg.to}`);
      return false;
    }
    console.log(`\n📧 [EMAIL — dev mode, not sent] To: ${msg.to}\n   Subject: ${msg.subject}\n${msg.text.replace(/^/gm, '   ')}\n`);
    return true;
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'Zema <onboarding@resend.dev>',
        to: [msg.to],
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`❌ [EMAIL]: Resend rejected "${msg.subject}" (${res.status}): ${(await res.text()).slice(0, 300)}`);
      // Before a domain is verified, Resend only delivers to the account owner. In development, print the
      // email so links (confirm / reset) can still be used for testing.
      if (process.env.NODE_ENV !== 'production') {
        console.log(`\n📧 [EMAIL — not delivered, shown here for testing] To: ${msg.to}\n   Subject: ${msg.subject}\n${msg.text.replace(/^/gm, '   ')}\n`);
      }
      return false;
    }
    return true;
  } catch (err) {
    console.error(`❌ [EMAIL]: could not reach Resend: ${(err as Error).message}`);
    return false;
  }
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Simple, email-client-safe layout (inline styles, one button, plain-text fallback). */
function layout(opts: { name: string; intro: string; buttonLabel: string; link: string; outro: string }) {
  const name = escapeHtml(opts.name);
  const html = `<!doctype html><html><body style="margin:0;background:#131315;font-family:Arial,Helvetica,sans-serif;color:#e5e1e4">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#1c1b1d;border-radius:16px;padding:32px">
<tr><td style="font-size:22px;font-weight:bold;color:#00ddfa;padding-bottom:16px">Zema · ዜማ</td></tr>
<tr><td style="font-size:15px;line-height:1.6;padding-bottom:8px">ሰላም ${name},</td></tr>
<tr><td style="font-size:15px;line-height:1.6;padding-bottom:24px">${escapeHtml(opts.intro)}</td></tr>
<tr><td style="padding-bottom:24px"><a href="${opts.link}" style="display:inline-block;background:#00ddfa;color:#001f25;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:10px">${escapeHtml(opts.buttonLabel)}</a></td></tr>
<tr><td style="font-size:12px;line-height:1.6;color:#bac9cd;padding-bottom:16px">If the button doesn't work, copy this link into your browser:<br><span style="word-break:break-all;color:#00ddfa">${opts.link}</span></td></tr>
<tr><td style="font-size:12px;line-height:1.6;color:#859397">${escapeHtml(opts.outro)}</td></tr>
</table></td></tr></table></body></html>`;
  const text = `Selam ${opts.name},\n\n${opts.intro}\n\n${opts.buttonLabel}: ${opts.link}\n\n${opts.outro}`;
  return { html, text };
}

export function verificationEmail(to: string, name: string, link: string): OutgoingEmail {
  return {
    to,
    subject: 'Confirm your email for Zema',
    ...layout({
      name,
      intro: 'Welcome to Zema! Please confirm this is your email address. The link works for 24 hours.',
      buttonLabel: 'Confirm my email',
      link,
      outro: "If you didn't create a Zema account, you can ignore this email.",
    }),
  };
}

export function passwordResetEmail(to: string, name: string, link: string): OutgoingEmail {
  return {
    to,
    subject: 'Reset your Zema password',
    ...layout({
      name,
      intro: 'We received a request to reset your password. The link works for 1 hour and can be used once.',
      buttonLabel: 'Choose a new password',
      link,
      outro: "If you didn't ask for this, ignore this email — your password stays the same. Resetting it signs you out on all devices.",
    }),
  };
}

// ---- Copyright claims ----

export function copyrightReceivedEmail(to: string, name: string, ref: string, link: string): OutgoingEmail {
  return {
    to,
    subject: `We received your copyright claim (ref ${ref})`,
    ...layout({
      name,
      intro: `Thank you. Your copyright claim was received and its reference is ${ref}. Our team reviews claims within 5 working days and will email you the outcome. Please keep this reference.`,
      buttonLabel: 'Read our copyright policy',
      link,
      outro: "If you didn't submit this claim, reply to this email and let us know.",
    }),
  };
}

export function copyrightDecisionEmail(to: string, name: string, ref: string, upheld: boolean, note: string, link: string): OutgoingEmail {
  return {
    to,
    subject: `Decision on your copyright claim (ref ${ref})`,
    ...layout({
      name,
      intro: upheld
        ? `We reviewed your claim ${ref} and removed the content from Zema.${note ? ` Note from our team: ${note}` : ''}`
        : `We reviewed your claim ${ref} and did not remove the content.${note ? ` Reason: ${note}` : ''} You can send a new claim with more evidence at any time.`,
      buttonLabel: 'Read our copyright policy',
      link,
      outro: 'This is an automatic message about a claim you submitted to Zema.',
    }),
  };
}

export function songTakenDownEmail(to: string, name: string, songTitle: string, ref: string, note: string, link: string): OutgoingEmail {
  return {
    to,
    subject: `"${songTitle}" was removed after a copyright claim`,
    ...layout({
      name,
      intro: `Your song "${songTitle}" was removed from Zema after a copyright claim (ref ${ref}) was upheld.${note ? ` Note from our team: ${note}` : ''} If you believe this is a mistake and you own the rights, contact support from Artist Studio and quote the reference.`,
      buttonLabel: 'Open Artist Studio',
      link,
      outro: 'Repeated copyright violations can lead to your artist account being suspended.',
    }),
  };
}

export function errorAlertEmail(to: string, name: string, source: 'server' | 'app', message: string, link: string): OutgoingEmail {
  return {
    to,
    subject: source === 'server' ? 'Zema: server error' : 'Zema: app error',
    ...layout({
      name,
      intro: `Zema recorded a problem in the ${source}: ${message}`,
      buttonLabel: 'Open the admin panel',
      link,
      outro: 'The same problem is emailed at most once a day. Close it under Admin → Errors when it is fixed.',
    }),
  };
}

export function payoutDetailsChangedEmail(to: string, name: string, summary: string, link: string): OutgoingEmail {
  return {
    to,
    subject: 'Your Zema payout details were changed',
    ...layout({
      name,
      intro: `The account your Zema royalties are paid to was just changed to: ${summary}. If you made this change, you don't need to do anything.`,
      buttonLabel: 'Review in Artist Studio',
      link,
      outro: "If you didn't make this change, change your password right away and contact Zema support — someone may be trying to redirect your earnings.",
    }),
  };
}
