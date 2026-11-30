// Artist payout details: validation and safe display.
export const ETHIOPIAN_BANKS = [
  'Commercial Bank of Ethiopia',
  'Awash Bank',
  'Dashen Bank',
  'Bank of Abyssinia',
  'Wegagen Bank',
  'Hibret Bank',
  'Nib International Bank',
  'Cooperative Bank of Oromia',
  'Zemen Bank',
  'Bunna Bank',
  'Berhan Bank',
  'Abay Bank',
  'Enat Bank',
  'Oromia Bank',
  'Global Bank Ethiopia',
  'Amhara Bank',
  'Ahadu Bank',
  'Siinqee Bank',
  'Tsehay Bank',
  'Gadaa Bank',
  'Hijra Bank',
  'ZamZam Bank',
  'Goh Betoch Bank',
  'Tsedey Bank',
  'Other',
] as const;

export interface PayoutInput {
  method: 'bank' | 'telebirr';
  accountHolderName: string;
  bankName: string | null;
  accountNumber: string | null;
  phone: string | null;
}

/** Ethiopian mobile number → +2519XXXXXXXX / +2517XXXXXXXX, or null if it isn't one. */
export function normaliseEthiopianPhone(raw: string): string | null {
  const digits = raw.replace(/[\s()-]/g, '');
  const m = /^(?:\+?251|0)?([79]\d{8})$/.exec(digits);
  return m ? `+251${m[1]}` : null;
}

export function validatePayoutInput(b: any): { value?: PayoutInput; error?: string } {
  const method = b?.method;
  if (method !== 'bank' && method !== 'telebirr') return { error: 'Choose bank account or telebirr.' };
  const accountHolderName = String(b?.accountHolderName ?? '').trim().replace(/\s+/g, ' ');
  if (accountHolderName.length < 3 || accountHolderName.length > 120) {
    return { error: 'Enter the full name on the account, exactly as the bank or telebirr shows it.' };
  }
  if (method === 'bank') {
    const bankName = String(b?.bankName ?? '').trim();
    if (!bankName || bankName.length > 80) return { error: 'Choose your bank.' };
    const accountNumber = String(b?.accountNumber ?? '').replace(/[\s-]/g, '');
    if (!/^\d{8,20}$/.test(accountNumber)) return { error: 'The account number should be 8 to 20 digits.' };
    return { value: { method, accountHolderName, bankName, accountNumber, phone: null } };
  }
  const phone = normaliseEthiopianPhone(String(b?.phone ?? ''));
  if (!phone) return { error: 'Enter the telebirr phone number, e.g. 0911 234 567.' };
  return { value: { method, accountHolderName, bankName: null, accountNumber: null, phone } };
}

/** "Commercial Bank of Ethiopia ••••6789" / "telebirr ••••4567" — safe to show in emails and lists. */
export function maskedPayoutSummary(p: { method: string; bankName: string | null; accountNumber: string | null; phone: string | null }): string {
  const last4 = (s: string | null) => (s ? `••••${s.slice(-4)}` : '');
  return p.method === 'bank' ? `${p.bankName} ${last4(p.accountNumber)}` : `telebirr ${last4(p.phone)}`;
}
