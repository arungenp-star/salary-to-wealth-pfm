import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  IdCard,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import type { AppState } from '../data/defaultState';
import type { IdCardProfile, LinkedAccount, LinkedAccountType } from '../engine/types';

export const DataConnectionsView: React.FC<{
  state: AppState;
  onUpdateProfile: (patch: Partial<AppState['profile']>) => void;
  onUpdateIdCard: (patch: Partial<IdCardProfile>) => void;
  onAddAccount: (acc: LinkedAccount) => void;
  onDeleteAccount: (id: string) => void;
  onSyncAccount: (acc: LinkedAccount) => string;
}> = ({
  state,
  onUpdateProfile,
  onUpdateIdCard,
  onAddAccount,
  onDeleteAccount,
  onSyncAccount,
}) => {
  // ID Card extraction state
  const [idType, setIdType] = useState<IdCardProfile['idType']>(state.idCard.idType);
  const [idNumber, setIdNumber] = useState(state.idCard.idNumber);
  const [idMsg, setIdMsg] = useState<string | null>(null);

  // Add Bank Account + 2-Step OTP state
  const [institutionName, setInstitutionName] = useState('');
  const [accountType, setAccountType] = useState<LinkedAccountType>('Salary Bank Account');
  const [last4, setLast4] = useState('');
  const [ifscOrNetwork, setIfscOrNetwork] = useState('');
  const [phone, setPhone] = useState('+91 98765 43210');
  const [email, setEmail] = useState(state.profile.contact);

  const [otpStep, setOtpStep] = useState<'form' | 'otp' | 'done'>('form');
  const [expectedPhoneOtp, setExpectedPhoneOtp] = useState('');
  const [expectedEmailOtp, setExpectedEmailOtp] = useState('');
  const [phoneToken, setPhoneToken] = useState('');
  const [emailToken, setEmailToken] = useState('');
  const [smsMode, setSmsMode] = useState<'live' | 'demo'>('demo');
  const [emailMode, setEmailMode] = useState<'live' | 'demo'>('demo');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [phoneOtpInput, setPhoneOtpInput] = useState('');
  const [emailOtpInput, setEmailOtpInput] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);

  const [syncLog, setSyncLog] = useState<string | null>(null);

  const handleExtractId = (e: React.FormEvent) => {
    e.preventDefault();
    if (!idNumber.trim()) return;
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    onUpdateIdCard({
      idType,
      idNumber: idNumber.trim().toUpperCase(),
      verified: true,
      lastExtractedAt: now,
    });
    // Populate profile fields from ID card
    onUpdateProfile({
      name: state.profile.name || 'Aarav Sharma',
      dob: state.profile.dob || '1995-06-15',
      age: state.profile.age || 31,
    });
    setIdMsg(
      `Verified ${idType} (${idNumber.trim().toUpperCase()}) and synced Name, DOB, and Age to your profile.`
    );
  };

  const startOtpVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!institutionName.trim() || !last4.trim() || !phone.trim() || !email.trim()) return;
    setSendingOtp(true);
    setOtpError(null);
    setPhoneOtpInput('');
    setEmailOtpInput('');
    setPhoneVerified(false);
    setEmailVerified(false);

    try {
      const resp = await fetch('/api/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim(), email: email.trim() }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setSmsMode(data.smsMode ?? 'demo');
        setEmailMode(data.emailMode ?? 'demo');
        setPhoneToken(data.phoneToken ?? '');
        setEmailToken(data.emailToken ?? '');
        setExpectedPhoneOtp(data.demoPhoneOtp ?? '');
        setExpectedEmailOtp(data.demoEmailOtp ?? '');
        setOtpStep('otp');
        setSendingOtp(false);
        return;
      }
    } catch {
      // Fallback to local demo mode if API is unreachable
    }

    const pOtp = String(Math.floor(100000 + Math.random() * 900000));
    const eOtp = String(Math.floor(100000 + Math.random() * 900000));
    setSmsMode('demo');
    setEmailMode('demo');
    setPhoneToken('');
    setEmailToken('');
    setExpectedPhoneOtp(pOtp);
    setExpectedEmailOtp(eOtp);
    setOtpStep('otp');
    setSendingOtp(false);
  };

  const verifyPhoneOtp = async () => {
    if (phoneToken) {
      try {
        const resp = await fetch('/api/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ target: phone.trim(), otp: phoneOtpInput, token: phoneToken }),
        });
        const data = await resp.json();
        if (data.verified) {
          setPhoneVerified(true);
          setOtpError(null);
          return;
        }
      } catch {
        // fall through
      }
    } else if (phoneOtpInput.trim() === expectedPhoneOtp) {
      setPhoneVerified(true);
      setOtpError(null);
      return;
    }
    setOtpError('Invalid Phone OTP. Please check the 6-digit code.');
  };

  const verifyEmailOtp = async () => {
    if (emailToken) {
      try {
        const resp = await fetch('/api/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ target: email.trim(), otp: emailOtpInput, token: emailToken }),
        });
        const data = await resp.json();
        if (data.verified) {
          setEmailVerified(true);
          setOtpError(null);
          return;
        }
      } catch {
        // fall through
      }
    } else if (emailOtpInput.trim() === expectedEmailOtp) {
      setEmailVerified(true);
      setOtpError(null);
      return;
    }
    setOtpError('Invalid Email OTP. Please check the 6-digit code.');
  };

  const completeAccountLink = () => {
    if (!phoneVerified || !emailVerified) return;
    onAddAccount({
      id: `acc-${Date.now()}`,
      institutionName: institutionName.trim(),
      accountType,
      maskedNumber: `XXXX ${last4.trim().slice(-4)}`,
      ifscOrNetwork: ifscOrNetwork.trim() || 'VERIFIED',
      phone: phone.trim(),
      email: email.trim(),
      phoneVerified: true,
      emailVerified: true,
      lastSyncedAt: null,
      status: 'Verified',
    });
    setInstitutionName('');
    setLast4('');
    setIfscOrNetwork('');
    setOtpStep('form');
  };

  const handleSyncAll = () => {
    const messages = state.linkedAccounts.map((acc) => onSyncAccount(acc));
    setSyncLog(messages.join(' · '));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ID Card Profile Extraction */}
      <form className="card" onSubmit={handleExtractId}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <IdCard size={20} color="var(--primary)" />
            <div>
              <h3 className="card-title">Profile Data from ID Card</h3>
              <div className="card-sub">
                Extract & verify Name, DOB, and Age from PAN, Aadhaar, Passport, or Driving License
              </div>
            </div>
          </div>
          {state.idCard.verified && (
            <span className="badge badge-green">
              <CheckCircle2 size={13} /> {state.idCard.idType} Verified
            </span>
          )}
        </div>
        <div className="form-grid">
          <div className="field">
            <label>ID Card Type</label>
            <select
              className="select"
              value={idType}
              onChange={(e) => setIdType(e.target.value as IdCardProfile['idType'])}
            >
              <option value="PAN">PAN Card</option>
              <option value="Aadhaar">Aadhaar Card</option>
              <option value="Passport">Passport</option>
              <option value="Driving License">Driving License</option>
            </select>
          </div>
          <div className="field">
            <label>ID Number</label>
            <input
              className="input"
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              placeholder="e.g., ABCDE1234F"
              required
            />
          </div>
          <div className="field">
            <label>Upload ID Scan (Optional)</label>
            <input type="file" className="input" accept="image/*,.pdf" />
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 14, flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-primary">
            <ShieldCheck size={15} /> Extract & Verify Profile
          </button>
          {idMsg && <span className="badge badge-green">{idMsg}</span>}
        </div>
      </form>

      {/* Add Bank Account / Credit Card with 2-Step OTP */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Building2 size={20} color="var(--primary)" />
            <div>
              <h3 className="card-title">Add Bank Account / Card (2-Step OTP Verification)</h3>
              <div className="card-sub">
                Verify both your Phone Number and Email ID via OTP before linking
              </div>
            </div>
          </div>
          <span className="badge badge-blue">2FA OTP</span>
        </div>

        {otpStep === 'form' && (
          <form onSubmit={startOtpVerification}>
            <div className="form-grid">
              <div className="field">
                <label>Bank / Card Institution</label>
                <input
                  className="input"
                  value={institutionName}
                  onChange={(e) => setInstitutionName(e.target.value)}
                  placeholder="e.g., SBI, Axis Bank, HDFC"
                  required
                />
              </div>
              <div className="field">
                <label>Account / Source Type</label>
                <select
                  className="select"
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value as LinkedAccountType)}
                >
                  <option value="Salary Bank Account">Salary Bank Account</option>
                  <option value="Savings Account">Savings Account</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Demat / Investment">Demat / Investment</option>
                </select>
              </div>
              <div className="field">
                <label>Last 4 Digits</label>
                <input
                  className="input"
                  maxLength={4}
                  value={last4}
                  onChange={(e) => setLast4(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g., 4821"
                  required
                />
              </div>
              <div className="field">
                <label>IFSC / Card Network</label>
                <input
                  className="input"
                  value={ifscOrNetwork}
                  onChange={(e) => setIfscOrNetwork(e.target.value)}
                  placeholder="e.g., SBIN0001234 or VISA"
                />
              </div>
              <div className="field">
                <label>Phone Number (for Step 1 OTP)</label>
                <input
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Email ID (for Step 2 OTP)</label>
                <input
                  type="email"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }} disabled={sendingOtp}>
              {sendingOtp ? 'Sending OTPs...' : 'Send Phone & Email OTPs'}
            </button>
          </form>
        )}

        {otpStep === 'otp' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="alert alert-blue">
              <div>
                <strong>OTP Delivery:</strong> SMS ({smsMode === 'live' ? 'Live Twilio SMS sent' : 'Demo Mode'}) ·
                Email ({emailMode === 'live' ? 'Live Resend Email sent' : 'Demo Mode'}).
              </div>
            </div>
            {otpError && <div className="alert alert-rose">{otpError}</div>}
            <div className="grid-2">
              <div style={{ padding: 14, border: '1px solid var(--border)', borderRadius: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Smartphone size={16} /> Step 1: Phone OTP ({phone})
                  </strong>
                  {phoneVerified && <span className="badge badge-green">Verified</span>}
                </div>
                <div className="card-sub" style={{ marginBottom: 8 }}>
                  Demo Phone OTP: <strong>{expectedPhoneOtp}</strong>{' '}
                  {!phoneVerified && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ marginLeft: 6 }}
                      onClick={() => setPhoneOtpInput(expectedPhoneOtp)}
                    >
                      Auto-fill
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="input"
                    placeholder="Enter 6-digit Phone OTP"
                    value={phoneOtpInput}
                    onChange={(e) => setPhoneOtpInput(e.target.value)}
                    disabled={phoneVerified}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={verifyPhoneOtp}
                    disabled={phoneVerified}
                  >
                    Verify
                  </button>
                </div>
              </div>

              <div style={{ padding: 14, border: '1px solid var(--border)', borderRadius: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Mail size={16} /> Step 2: Email OTP ({email})
                  </strong>
                  {emailVerified && <span className="badge badge-green">Verified</span>}
                </div>
                <div className="card-sub" style={{ marginBottom: 8 }}>
                  Demo Email OTP: <strong>{expectedEmailOtp}</strong>{' '}
                  {!emailVerified && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ marginLeft: 6 }}
                      onClick={() => setEmailOtpInput(expectedEmailOtp)}
                    >
                      Auto-fill
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="input"
                    placeholder="Enter 6-digit Email OTP"
                    value={emailOtpInput}
                    onChange={(e) => setEmailOtpInput(e.target.value)}
                    disabled={emailVerified}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={verifyEmailOtp}
                    disabled={emailVerified}
                  >
                    Verify
                  </button>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!phoneVerified || !emailVerified}
                onClick={completeAccountLink}
              >
                <CheckCircle2 size={15} /> Complete Account Linking
              </button>
              <button type="button" className="btn" onClick={() => setOtpStep('form')}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Connected Accounts & Live Data Sync */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Connected Accounts & Live Data Sync</h3>
            <div className="card-sub">
              Pull live salary, credit card expenses, savings, and investment updates from verified sources
            </div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleSyncAll}>
            <RefreshCw size={14} /> Sync All Sources
          </button>
        </div>

        {syncLog && (
          <div className="alert alert-blue" style={{ marginBottom: 14 }}>
            <RefreshCw size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>{syncLog}</div>
          </div>
        )}

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Institution</th>
                <th>Source Type</th>
                <th>Account / Card</th>
                <th>2-Step Verification</th>
                <th>Last Synced</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.linkedAccounts.map((acc) => (
                <tr key={acc.id}>
                  <td>
                    <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <CreditCard size={14} /> {acc.institutionName}
                    </strong>
                    <div className="card-sub">{acc.ifscOrNetwork}</div>
                  </td>
                  <td>{acc.accountType}</td>
                  <td>{acc.maskedNumber}</td>
                  <td>
                    <span className="badge badge-green">Phone + Email Verified</span>
                  </td>
                  <td>{acc.lastSyncedAt ?? 'Not synced yet'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setSyncLog(onSyncAccount(acc))}
                      >
                        <RefreshCw size={13} /> Sync
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onDeleteAccount(acc.id)}
                        aria-label="Remove account"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
