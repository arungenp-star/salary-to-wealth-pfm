import crypto from 'node:crypto';

interface VerifyOtpBody {
  target?: string;
  otp?: string;
  token?: string;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { target, otp, token } = (req.body ?? {}) as VerifyOtpBody;
  if (!target || !otp || !token) {
    return res.status(400).json({ verified: false, error: 'Missing target, otp, or token' });
  }

  const secret = process.env.OTP_SECRET || 'pfm-default-otp-secret-change-in-prod';
  const expected = crypto.createHmac('sha256', secret).update(`${target}:${otp.trim()}`).digest('hex');

  const verified =
    expected.length === token.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(token));

  return res.status(200).json({ verified });
}
