'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  Loader2,
  ShieldCheck,
  AlertCircle,
  Camera,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

interface DecodedInviteUser {
  Organization_Id: number;
  email: string;
  UserType: string;
  Tenant?: string;
  Created_by?: number;
  groups?: number[];
  user_permissions?: number[];
  Designation?: string;
  role?: string;
}

function getBackendTenantBaseUrl(): string {
  const rawBase =
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'https://127.0.0.1:8000';
  const cleanBase = rawBase.replace(/\/+$/, '');
  const hostname =
    typeof window !== 'undefined' ? window.location.hostname : '';
  const subdomain =
    hostname &&
      hostname !== 'localhost' &&
      hostname !== '127.0.0.1' &&
      hostname.includes('.')
      ? hostname.split('.')[0]
      : process.env.NEXT_PUBLIC_TENANT_NAME || 'pegatto_superadmin';
  return `${cleanBase}/${subdomain}`;
}

function RegistrationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [verifying, setVerifying] = useState(true);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [inviteData, setInviteData] = useState<DecodedInviteUser | null>(null);

  // Profile photo
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string>('');
  const [photoName, setPhotoName] = useState<string>('');

  // Account & Personal fields (matching old registration form)
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [psw, setPsw] = useState('');
  const [pswrepeat, setPswrepeat] = useState('');
  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const [designation, setDesignation] = useState('');
  const [phone, setPhone] = useState('');
  const [userType, setUserType] = useState('User');

  // Address Details
  const [hNo, setHNo] = useState('');
  const [street, setStreet] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [country, setCountry] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!token) {
      setTokenError('Missing invitation token. Please use the link from your email.');
      setVerifying(false);
      return;
    }

    let cancelled = false;
    async function verifyToken() {
      setVerifying(true);
      setTokenError(null);
      try {
        const base = getBackendTenantBaseUrl();
        const res = await fetch(
          `${base}/useradmin/userreg/?token=${encodeURIComponent(token)}&format=json`,
          {
            method: 'GET',
            headers: { Accept: 'application/json' },
          }
        );
        if (!res.ok) {
          const msg = await res.text();
          throw new Error(msg || 'Invalid or expired invitation link.');
        }
        const json = await res.json();
        if (!cancelled && json?.user) {
          setInviteData(json.user);
          setEmail(json.user.email || '');
          setUsername(json.user.email || '');
          setUserType(json.user.UserType || 'User');
          setDesignation(json.user.Designation || json.user.role || '');
        }
      } catch (err: any) {
        if (!cancelled) {
          setTokenError(err?.message || 'Invalid or expired invitation link.');
        }
      } finally {
        if (!cancelled) setVerifying(false);
      }
    }

    verifyToken();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setPhotoPreview(result);
      const idx = result.indexOf(',');
      setPhotoBase64(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteData) return;
    setSubmitError(null);

    if (!username.trim() || !email.trim()) {
      const msg = 'Username and Email are required';
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    if (!psw || psw !== pswrepeat) {
      const msg = 'Password and Confirm Password must match';
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    if (!firstname.trim() || !lastname.trim()) {
      const msg = 'First Name and Last Name are required';
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    if (!designation.trim() || !phone.trim()) {
      const msg = 'Designation and Phone Number are required';
      setSubmitError(msg);
      toast.error(msg);
      return;
    }

    setSubmitting(true);
    try {
      const base = getBackendTenantBaseUrl();
      const res = await fetch(`${base}/useradmin/UserUpdate/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          Organization_Id: inviteData.Organization_Id,
          UserType: userType || inviteData.UserType || 'User',
          Url: typeof window !== 'undefined' ? window.location.origin : '',
          username: username.trim(),
          email: email.trim(),
          firstname: firstname.trim(),
          lastname: lastname.trim(),
          phone: phone.trim(),
          Designation: designation.trim(),
          role: inviteData.role || designation.trim() || 'User',
          groups: inviteData.groups || [],
          psw,
          pswrepeat,
          HNo: hNo.trim(),
          Street: street.trim(),
          Area: area.trim(),
          City: city.trim(),
          State: stateVal.trim(),
          Country: country.trim(),
          ...(photoBase64 ? { User_Photo: photoBase64, User_Photo_Name: photoName } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const rawMsg = Array.isArray(data?.error)
          ? data.error.join(' ')
          : String(data?.error || data?.message || 'Registration failed').replace(/^\[['"]|['"]\]$/g, '');
        throw new Error(rawMsg);
      }
      setCompleted(true);
      toast.success('Account registered successfully! You can now log in.');
    } catch (err: any) {
      const msg = err?.message || 'Registration failed';
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50 flex items-center justify-center p-4 py-8">
      <div className="w-full max-w-3xl bg-white rounded-2xl border border-purple-100 shadow-xl overflow-hidden">
        {/* Top Gradient Header */}
        <div className="bg-gradient-to-r from-[#6222cc] via-purple-600 to-indigo-600 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight">Pegatto SuperAdmin</h1>
              <p className="text-[11px] text-purple-100">User Registration</p>
            </div>
          </div>
          {inviteData?.role && (
            <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-semibold">
              Role: {inviteData.role}
            </span>
          )}
        </div>

        <div className="p-6 sm:p-8">
          {verifying ? (
            <div className="py-12 text-center space-y-3">
              <Loader2 className="h-7 w-7 animate-spin text-[#6222cc] mx-auto" />
              <p className="text-xs text-slate-500">Verifying your invitation link...</p>
            </div>
          ) : tokenError ? (
            <div className="py-8 text-center space-y-3">
              <div className="h-11 w-11 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h2 className="text-sm font-bold text-slate-900">Invitation Unavailable</h2>
              <p className="text-xs text-slate-500">{tokenError}</p>
              <Button
                type="button"
                onClick={() => router.push('/login')}
                className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-5"
              >
                Go to Login
              </Button>
            </div>
          ) : completed ? (
            <div className="py-8 text-center space-y-3">
              <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="text-base font-bold text-slate-900">Registration Complete</h2>
              <p className="text-xs text-slate-500">
                Your account for <strong>{email}</strong> has been created.
              </p>
              <Button
                type="button"
                onClick={() => router.push('/login')}
                className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-6 font-semibold"
              >
                Sign In Now
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6 text-xs">
              {submitError && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="font-medium leading-relaxed">{submitError}</div>
                </div>
              )}
              {/* Profile Photo Upload */}
              <div className="flex flex-col items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="relative h-20 w-20 rounded-full bg-slate-200 flex items-center justify-center cursor-pointer hover:opacity-90 transition"
                >
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Profile preview"
                      className="h-20 w-20 rounded-full object-cover"
                    />
                  ) : (
                    <User className="h-10 w-10 text-slate-400" />
                  )}
                  <span className="absolute bottom-0 right-0 h-6 w-6 rounded-full bg-emerald-600 text-white flex items-center justify-center border-2 border-white shadow">
                    <Camera className="h-3 w-3" />
                  </span>
                </button>
                <span className="text-[11px] text-slate-500">
                  Click to upload profile photo
                </span>
              </div>

              {/* Account & Personal Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Username <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter Username"
                    className="h-9 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Email <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter Email"
                    className="h-9 text-xs bg-slate-50"
                    readOnly={Boolean(inviteData?.email)}
                    required
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    type="password"
                    value={psw}
                    onChange={(e) => setPsw(e.target.value)}
                    placeholder="Enter Password"
                    className="h-9 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Confirm Password <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    type="password"
                    value={pswrepeat}
                    onChange={(e) => setPswrepeat(e.target.value)}
                    placeholder="Confirm Password"
                    className="h-9 text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    First Name <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={firstname}
                    onChange={(e) => setFirstname(e.target.value)}
                    placeholder="Enter First Name"
                    className="h-9 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Last Name <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={lastname}
                    onChange={(e) => setLastname(e.target.value)}
                    placeholder="Enter Last Name"
                    className="h-9 text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Designation <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="Enter Designation"
                    className="h-9 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter Phone Number"
                    className="h-9 text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    User Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={userType}
                    onChange={(e) => setUserType(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                    required
                  >
                    <option value="User">User</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
              </div>

              {/* Address Details */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h2 className="text-sm font-bold text-slate-800">Address Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Building/House No
                    </label>
                    <Input
                      value={hNo}
                      onChange={(e) => setHNo(e.target.value)}
                      placeholder="Enter Building/House No"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Street
                    </label>
                    <Input
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="Enter Street"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Area
                    </label>
                    <Input
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="Enter Area"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      City
                    </label>
                    <Input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Enter City"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      State
                    </label>
                    <Input
                      value={stateVal}
                      onChange={(e) => setStateVal(e.target.value)}
                      placeholder="Enter State"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Country
                    </label>
                    <Input
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="Enter Country"
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/login')}
                  disabled={submitting}
                  className="h-9 px-5 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-9 px-6 bg-gradient-to-r from-[#6222cc] to-indigo-600 hover:from-[#521cb0] hover:to-indigo-700 text-white font-semibold text-xs rounded-lg cursor-pointer"
                >
                  {submitting ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" /> Registering...
                    </span>
                  ) : (
                    'Register'
                  )}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function RegistrationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-purple-50">
          <Loader2 className="h-7 w-7 animate-spin text-[#6222cc]" />
        </div>
      }
    >
      <RegistrationContent />
    </Suspense>
  );
}
