import React, { useState } from 'react';
import {
  ArrowRight,
  Lock,
  User,
  Mail,
  AlertCircle,
  ArrowLeft
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function GmailIcon({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.3 7.4l3.2 2.3C7.4 7.6 9.5 6 12 6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2c-3.8 0-7.1 2.2-8.7 5.2z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.8c2.6 0 4.9-.9 6.5-2.4l-3-2.5c-.8.6-1.9 1-3.5 1-2.7 0-5-1.8-5.8-4.3l-3.2 2.5c1.6 3.3 5 5.7 9 5.7z"
      />
      <path
        fill="#4285F4"
        d="M21.4 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.2-1 2.2-2 2.9l3 2.5c1.8-1.6 2.9-4.1 2.9-7.7z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const { login, register, gmailAuth } = useAuth();
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'signup'
  const [useGmailFlow, setUseGmailFlow] = useState(false);

  // Standard Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Standard Sign Up state
  const [fullName, setFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [university, setUniversity] = useState('Chanakya University');
  const [programme, setProgramme] = useState('Computer Science & Engineering');
  const [academicYear, setAcademicYear] = useState('1st Year');

  // Gmail Sign In / Login state
  const [gmailAddress, setGmailAddress] = useState('');
  const [gmailFullName, setGmailFullName] = useState('');
  const [gmailNeedsSignupName, setGmailNeedsSignupName] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const switchTab = (tab) => {
    setAuthTab(tab);
    setUseGmailFlow(false);
    setGmailNeedsSignupName(false);
    setError('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err.message || 'Login failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await register({
        full_name: fullName.trim(),
        username: regUsername.trim(),
        email: regEmail.trim(),
        password: regPassword,
        confirm_password: regConfirmPassword,
        university: university.trim(),
        programme: programme.trim(),
        academic_year: academicYear
      });
    } catch (err) {
      setError(err.message || 'Sign up failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cleanEmail = gmailAddress.trim().toLowerCase();

    if (!cleanEmail.endsWith('@gmail.com') || cleanEmail.indexOf('@') < 1) {
      setError('Please enter a valid Gmail address (@gmail.com).');
      return;
    }

    if ((authTab === 'signup' || gmailNeedsSignupName) && !gmailFullName.trim()) {
      setError('Please enter your Full Name to sign up with Gmail.');
      return;
    }

    setLoading(true);
    try {
      await gmailAuth({
        email: cleanEmail,
        mode: authTab === 'signup' || gmailNeedsSignupName ? 'signup' : 'login',
        full_name: gmailFullName.trim(),
        university: university.trim(),
        programme: programme.trim(),
        academic_year: academicYear
      });
    } catch (err) {
      const msg = err.message || 'Gmail authentication failed.';
      if (msg.toLowerCase().includes('no account found')) {
        setGmailNeedsSignupName(true);
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blush-50 via-[#fff7f9] to-brand-50/50 flex items-center justify-center px-4 py-10">
      <div className="max-w-5xl w-full flex flex-col lg:flex-row items-center justify-between gap-12">
        {/* Welcome Section */}
        <div className="lg:w-1/2 text-center lg:text-left space-y-4">
          <div className="inline-flex items-center space-x-2.5">
            <div className="w-11 h-11 bg-brand-600 rounded-xl flex items-center justify-center text-white font-bold shadow-md">
              <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                <circle cx="5" cy="12" r="3" />
                <circle cx="19" cy="5" r="3" />
                <circle cx="19" cy="19" r="3" />
                <path d="M7.5 10.5l9-4.5M7.5 13.5l9 4.5" stroke="currentColor" strokeWidth="2.5" fill="none" />
              </svg>
            </div>
            <span className="text-2xl font-bold text-gray-900 tracking-tight">
              Campus<span className="text-brand-600">Connect</span>
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 leading-tight">
            Welcome to CampusConnect
          </h1>
        </div>

        {/* Login & Sign Up Card */}
        <div className="lg:w-[430px] w-full">
          <div className="bg-white border border-blush-200 rounded-2xl shadow-xl p-6 sm:p-8 space-y-5">
            {/* Login / Sign Up Tabs */}
            <div className="grid grid-cols-2 bg-blush-50 p-1 rounded-xl border border-blush-200">
              <button
                type="button"
                onClick={() => switchTab('login')}
                className={`py-2 text-xs font-bold rounded-lg transition ${
                  authTab === 'login'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => switchTab('signup')}
                className={`py-2 text-xs font-bold rounded-lg transition ${
                  authTab === 'signup'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Sign Up
              </button>
            </div>

            {error && (
              <div className="p-3 bg-blush-100 text-blush-800 text-xs rounded-xl border border-blush-300 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-blush-600 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* GMAIL FLOW (Both Login & Sign Up) */}
            {useGmailFlow ? (
              <form onSubmit={handleGmailSubmit} className="space-y-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <GmailIcon className="w-4 h-4" />
                    <h2 className="text-sm font-bold text-gray-900">
                      {authTab === 'signup' || gmailNeedsSignupName
                        ? 'Sign Up with Gmail'
                        : 'Login with Gmail'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUseGmailFlow(false);
                      setGmailNeedsSignupName(false);
                      setError('');
                    }}
                    className="text-brand-700 hover:underline font-semibold flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                </div>

                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Gmail Address *</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      placeholder="yourname@gmail.com"
                      value={gmailAddress}
                      onChange={(e) => setGmailAddress(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
                      required
                    />
                  </div>
                </div>

                {(authTab === 'signup' || gmailNeedsSignupName) && (
                  <>
                    <div>
                      <label className="font-semibold text-gray-700 block mb-1">Full Name *</label>
                      <input
                        type="text"
                        placeholder="Enter your full name"
                        value={gmailFullName}
                        onChange={(e) => setGmailFullName(e.target.value)}
                        className="w-full px-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-semibold text-gray-700 block mb-1">University</label>
                        <input
                          type="text"
                          value={university}
                          onChange={(e) => setUniversity(e.target.value)}
                          className="w-full px-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-600"
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-gray-700 block mb-1">Academic Year</label>
                        <select
                          value={academicYear}
                          onChange={(e) => setAcademicYear(e.target.value)}
                          className="w-full px-2 py-2 border border-blush-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
                        >
                          <option value="1st Year">1st Year</option>
                          <option value="2nd Year">2nd Year</option>
                          <option value="3rd Year">3rd Year</option>
                          <option value="4th Year">4th Year</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-full transition shadow flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  <GmailIcon className="w-4 h-4 bg-white rounded-full p-0.5" />
                  <span>
                    {loading
                      ? 'Please wait...'
                      : authTab === 'signup' || gmailNeedsSignupName
                      ? 'Sign Up with Gmail'
                      : 'Login with Gmail'}
                  </span>
                </button>
              </form>
            ) : authTab === 'login' ? (
              /* STANDARD LOGIN FORM */
              <div className="space-y-4">
                <form onSubmit={handleLoginSubmit} className="space-y-3.5 text-xs">
                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">Username or Gmail</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Username or yourname@gmail.com"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-full transition shadow flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    <span>{loading ? 'Logging in...' : 'Login'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-blush-200" />
                  <span className="flex-shrink mx-3 text-[11px] font-semibold text-gray-400 uppercase">or</span>
                  <div className="flex-grow border-t border-blush-200" />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setUseGmailFlow(true);
                    setError('');
                  }}
                  className="w-full py-2.5 bg-blush-50 hover:bg-blush-100 text-gray-800 border border-blush-200 font-bold text-xs rounded-full transition flex items-center justify-center space-x-2"
                >
                  <GmailIcon className="w-4 h-4" />
                  <span>Login with Gmail</span>
                </button>
              </div>
            ) : (
              /* STANDARD SIGN UP FORM */
              <div className="space-y-4">
                <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">Full Name *</label>
                    <input
                      type="text"
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-600"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="font-semibold text-gray-700 block mb-1">Username *</label>
                      <input
                        type="text"
                        placeholder="username"
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        className="w-full px-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-600"
                        required
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-gray-700 block mb-1">Gmail (Optional)</label>
                      <input
                        type="email"
                        placeholder="name@gmail.com"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="w-full px-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="font-semibold text-gray-700 block mb-1">Password *</label>
                      <input
                        type="password"
                        placeholder="Min 6 chars"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full px-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-600"
                        required
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-gray-700 block mb-1">Confirm Password *</label>
                      <input
                        type="password"
                        placeholder="Repeat password"
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        className="w-full px-3 py-2 border border-blush-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-600"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="font-semibold text-gray-700 block mb-1">University</label>
                      <input
                        type="text"
                        value={university}
                        onChange={(e) => setUniversity(e.target.value)}
                        className="w-full px-3 py-2 border border-blush-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-gray-700 block mb-1">Academic Year</label>
                      <select
                        value={academicYear}
                        onChange={(e) => setAcademicYear(e.target.value)}
                        className="w-full px-2 py-2 border border-blush-200 rounded-lg bg-white"
                      >
                        <option value="1st Year">1st Year</option>
                        <option value="2nd Year">2nd Year</option>
                        <option value="3rd Year">3rd Year</option>
                        <option value="4th Year">4th Year</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">Programme / Branch</label>
                    <input
                      type="text"
                      value={programme}
                      onChange={(e) => setProgramme(e.target.value)}
                      className="w-full px-3 py-2 border border-blush-200 rounded-lg"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-full transition shadow flex items-center justify-center space-x-2 disabled:opacity-50 mt-1"
                  >
                    <span>{loading ? 'Creating Account...' : 'Sign In / Create Account'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-blush-200" />
                  <span className="flex-shrink mx-3 text-[11px] font-semibold text-gray-400 uppercase">or</span>
                  <div className="flex-grow border-t border-blush-200" />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setUseGmailFlow(true);
                    setError('');
                  }}
                  className="w-full py-2.5 bg-blush-50 hover:bg-blush-100 text-gray-800 border border-blush-200 font-bold text-xs rounded-full transition flex items-center justify-center space-x-2"
                >
                  <GmailIcon className="w-4 h-4" />
                  <span>Sign In with Gmail</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
