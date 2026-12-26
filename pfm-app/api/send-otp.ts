import crypto from 'node:crypto';

interface SendOtpBody {
  phone?: string;
  email?: string;
}

function signOtp(target: string, otp: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(`${target}:${otp}`).digest('hex');
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { phone, email } = (req.body ?? {}) as SendOtpBody;
  if (!phone || !email) {
    return res.status(400).json({ error: 'Phone and email are required' });
  }

  const secret = process.env.OTP_SECRET || 'pfm-default-otp-secret-change-in-prod';
  const phoneOtp = String(Math.floor(100000 + Math.random() * 900000));
  const emailOtp = String(Math.floor(100000 + Math.random() * 900000));

  let smsMode: 'live' | 'demo' = 'demo';
  let emailMode: 'live' | 'demo' = 'demo';

  // 1. Live SMS via Twilio if configured
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_PHONE_NUMBER;
  if (twilioSid && twilioToken && twilioFrom) {
    const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
    const form = new URLSearchParams({
      To: phone,
      From: twilioFrom,
      Body: `Your Salary-to-Wealth PFM verification OTP is: ${phoneOtp}`,
    });
    const smsResp = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      }
    );
    if (smsResp.ok) {
      smsMode = 'live';
    }
  }

  // 2. Live Email via Resend if configured
  const resendKey = process.env.RESEND_API_KEY;
  const resendFrom = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
  if (resendKey) {
    const emailResp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: resendFrom,
        to: [email],
        subject: 'Salary-to-Wealth PFM - Email Verification OTP',
        html: `<p>Your Email verification OTP is: <strong>${emailOtp}</strong></p>`,
      }),
    });
    if (emailResp.ok) {
      emailMode = 'live';
    }
  }

  return res.status(200).json({
    smsMode,
    emailMode,
    phoneToken: signOtp(phone, phoneOtp, secret),
    emailToken: signOtp(email, emailOtp, secret),
    // Only expose demo codes when the respective live provider is not configured
    demoPhoneOtp: smsMode === 'demo' ? phoneOtp : undefined,
    demoEmailOtp: emailMode === 'demo' ? emailOtp : undefined,
  });
}
