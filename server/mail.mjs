// Only the server handles sender credentials. Never log messages or provider responses.
export function mailProvider(env = process.env) {
  const from = env.DECOMPLIEME_EMAIL_FROM?.trim();
  if (!from || /[\r\n]/.test(from)) return null;
  if (env.BREVO_API_KEY?.trim()) return /^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(from) ? 'brevo' : null;
  if (env.RESEND_API_KEY?.trim()) return 'resend';
  return null;
}

export async function sendVerificationCode(email, code, purpose = 'signup') {
  const provider = mailProvider();
  if (!provider) throw new Error('Email is not configured');
  const from = process.env.DECOMPLIEME_EMAIL_FROM.trim();
  const admin = purpose === 'admin';
  const subject = admin ? 'Activate DeComplieMe administrator access' : 'Your DeComplieMe verification code';
  const text = admin
    ? `Your DeComplieMe admin code is ${code}.\n\nOnly enter it in the account where you requested admin access, within 10 minutes. This grants control of site settings and user accounts. Never share this code.\n\nIf you did not request admin access, ignore this email.`
    : `Your DeComplieMe signup code is ${code}.\n\nEnter it on the signup page within 10 minutes. Never share this code with anyone.\n\nIf you did not request this code, you can ignore this email.`;
  // Use one provider per request. Retrying with another could send duplicate codes.
  const brevo = provider === 'brevo';
  const url = brevo ? 'https://api.brevo.com/v3/smtp/email' : 'https://api.resend.com/emails';
  const auth = brevo ? { 'api-key': process.env.BREVO_API_KEY.trim() }
    : { Authorization: 'Bearer ' + process.env.RESEND_API_KEY.trim() };
  const body = brevo
    ? { sender: { name: 'DeComplieMe', email: from }, to: [{ email }], subject, textContent: text }
    : { from, to: [email], subject, text };
  const result = await fetch(url, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(12000),
    headers: { ...auth, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body)
  });
  const receipt = result.ok && await result.json();
  if (!(brevo ? receipt?.messageId : receipt?.id)) throw new Error('Email was not accepted');
}
