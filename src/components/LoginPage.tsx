import React, { useState } from 'react';
import { 
  Database, 
  ShieldCheck, 
  User, 
  Lock, 
  ArrowRight, 
  Building2, 
  Stethoscope, 
  GraduationCap, 
  Briefcase,
  KeyRound,
  UserPlus,
  Mail,
  CheckCircle2,
  AlertCircle,
  Briefcase as JobIcon,
  Phone,
  MapPin,
  RefreshCw
} from 'lucide-react';
import { UserProfile, Role, IndustryType, UserAccount } from '../types';

interface LoginPageProps {
  onLogin: (user: UserProfile, industry: IndustryType) => void;
}

type AuthTab = 'login' | 'register' | 'forgot';

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [activeTab, setActiveTab] = useState<AuthTab>('login');
  
  // Login form state
  const [selectedRole, setSelectedRole] = useState<Role>('admin');
  const [loginEmail, setLoginEmail] = useState('admin@mu-analyzer.com');
  const [loginPassword, setLoginPassword] = useState('admin123');
  const [selectedIndustry, setSelectedIndustry] = useState<IndustryType>('bank');
  const [loginError, setLoginError] = useState('');

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDepartment, setRegDepartment] = useState('Operations');
  const [regRole, setRegRole] = useState<Role>('staff');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regSuccessMsg, setRegSuccessMsg] = useState('');
  const [regErrorMsg, setRegErrorMsg] = useState('');

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [otpStep, setOtpStep] = useState<1 | 2 | 3>(1);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');
  const [forgotError, setForgotError] = useState('');

  const handleRoleSelect = (role: Role) => {
    setSelectedRole(role);
    if (role === 'admin') {
      setLoginEmail('admin@mu-analyzer.com');
      setLoginPassword('admin123');
    } else if (role === 'manager') {
      setLoginEmail('manager@mu-analyzer.com');
      setLoginPassword('manager123');
    } else {
      setLoginEmail('staff@mu-analyzer.com');
      setLoginPassword('staff123');
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!loginEmail || !loginPassword) {
      setLoginError('Please provide both email and password.');
      return;
    }

    // Role-based profiles mapping
    const roleNames: Record<Role, string> = {
      admin: 'System Administrator',
      manager: 'Operations Manager',
      staff: 'Staff Officer',
      user: 'Standard Operator'
    };

    const roleAvatars: Record<Role, string> = {
      admin: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      manager: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200',
      staff: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      user: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200'
    };

    const newUser: UserProfile = {
      id: `USR-${selectedRole.toUpperCase()}`,
      name: roleNames[selectedRole] || 'System Operator',
      email: loginEmail,
      role: selectedRole,
      avatar: roleAvatars[selectedRole],
      department: selectedRole === 'admin' ? 'Executive Oversight' : selectedRole === 'manager' ? 'Departmental Control' : 'Operations',
      lastLogin: new Date().toISOString()
    };

    onLogin(newUser, selectedIndustry);
  };

  const handleQuickDemo = (role: Role) => {
    handleRoleSelect(role);
    const demoUser: UserProfile = {
      id: `USR-${role.toUpperCase()}`,
      name: role === 'admin' ? 'Muhammad Umar (Admin)' : role === 'manager' ? 'Ayesha Khan (Manager)' : 'Bilal Ahmed (Staff)',
      email: `${role}@mu-analyzer.com`,
      role: role,
      avatar: role === 'admin' 
        ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'
        : role === 'manager'
        ? 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200'
        : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      department: role === 'admin' ? 'Executive Control' : role === 'manager' ? 'Audit & Verification' : 'Customer Service',
      lastLogin: new Date().toISOString()
    };
    onLogin(demoUser, selectedIndustry);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegSuccessMsg('');
    setRegErrorMsg('');

    if (!regName || !regEmail || !regPassword) {
      setRegErrorMsg('Please fill out all required fields.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegErrorMsg('Passwords do not match.');
      return;
    }

    if (regPassword.length < 6) {
      setRegErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setRegSuccessMsg(`Account created successfully for ${regName}! Switching to Sign In...`);
    setTimeout(() => {
      setSelectedRole(regRole);
      setLoginEmail(regEmail);
      setLoginPassword(regPassword);
      setActiveTab('login');
      setRegSuccessMsg('');
    }, 1500);
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    if (!forgotEmail) {
      setForgotError('Please enter your registered email address.');
      return;
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(code);
    setOtpStep(2);
    setForgotMsg(`Security OTP code sent to ${forgotEmail}. (Demo Verification Code: ${code})`);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    if (enteredOtp !== generatedOtp) {
      setForgotError('Invalid OTP code. Please enter the 6-digit code displayed above.');
      return;
    }

    setOtpStep(3);
    setForgotMsg('OTP Verified! Enter your new password below.');
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    if (!newPassword || newPassword.length < 6) {
      setForgotError('Password must be at least 6 characters long.');
      return;
    }

    setForgotMsg('Password reset successfully! Returning to Sign In...');
    setTimeout(() => {
      setLoginPassword(newPassword);
      setActiveTab('login');
      setOtpStep(1);
      setForgotMsg('');
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background Blue Glow & Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-900/40 via-slate-950 to-slate-900"></div>
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none"></div>

      <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200 grid grid-cols-1 lg:grid-cols-12 my-6">
        
        {/* Left Side: Brand & Developer Profile */}
        <div className="lg:col-span-5 bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-950 p-8 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none"></div>
          
          <div>
            <div className="flex items-center gap-3.5 mb-6">
              <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 text-white shadow-inner shrink-0">
                <Database className="w-8 h-8 text-blue-200" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white leading-tight">Muhammad Umar</h1>
                <p className="text-xs text-blue-200 font-semibold tracking-wider uppercase">AI Database Analyzer</p>
              </div>
            </div>

            <div className="space-y-4 my-6">
              {/* Developer Info Card */}
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-blue-200">System Developer</h3>
                  <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 text-[10px] font-bold rounded-full border border-emerald-400/30">
                    Verified
                  </span>
                </div>
                <div className="space-y-1.5 text-xs text-blue-50">
                  <p className="font-bold text-sm text-white flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-blue-300" /> Muhammad Umar
                  </p>
                  <p className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-blue-300" /> 03152643791</p>
                  <p className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-blue-300" /> shaniumar87@gmail.com</p>
                  <p className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-blue-300" /> Azizabad, Karachi, Pakistan</p>
                </div>
              </div>

              {/* Enterprise Security Features */}
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15">
                <h3 className="font-semibold text-xs uppercase tracking-wider text-blue-200 mb-2 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" /> Multi-Role Security
                </h3>
                <ul className="text-xs text-blue-100 space-y-1">
                  <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> <strong>Admin:</strong> Full CRUD & Settings</li>
                  <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-blue-400" /> <strong>Manager:</strong> Operational Control & Reports</li>
                  <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-amber-400" /> <strong>Staff:</strong> View, Entry & Search</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/15 text-xs text-blue-200/80">
            <p className="font-medium">Enterprise Blue Architecture v3.5</p>
            <p className="text-[11px] text-blue-300/70">Banks • Hospitals • Schools • Offices</p>
          </div>
        </div>

        {/* Right Side: Auth Forms */}
        <div className="lg:col-span-7 p-6 md:p-8 bg-white flex flex-col justify-center">
          
          {/* Top Auth Navigation Tabs */}
          <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-2xl border border-slate-200 mb-6">
            <button
              type="button"
              onClick={() => setActiveTab('login')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'login'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('register')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'register'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Register</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('forgot')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'forgot'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Forgot Password</span>
            </button>
          </div>

          {/* TAB 1: LOGIN FORM */}
          {activeTab === 'login' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Secure Database Access</h2>
                <p className="text-xs text-slate-500 mt-1">Select your role and sector environment to launch analyzer.</p>
              </div>

              {/* Sector Selector */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Sector Environment Preset
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'bank', name: 'Bank', icon: Building2 },
                    { id: 'hospital', name: 'Hospital', icon: Stethoscope },
                    { id: 'school', name: 'School', icon: GraduationCap },
                    { id: 'office', name: 'Office', icon: Briefcase }
                  ].map((sec) => {
                    const IconComp = sec.icon;
                    const isSelected = selectedIndustry === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setSelectedIndustry(sec.id as IndustryType)}
                        className={`flex flex-col items-center justify-center p-2 rounded-xl border text-xs font-medium transition-all ${
                          isSelected
                            ? 'bg-blue-50 border-blue-600 text-blue-700 shadow-xs ring-2 ring-blue-600/20'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <IconComp className={`w-4 h-4 mb-1 ${isSelected ? 'text-blue-600' : 'text-slate-400'}`} />
                        <span>{sec.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Role Toggle */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Select Access Privilege Role
                </label>
                <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => handleRoleSelect('admin')}
                    className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                      selectedRole === 'admin'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Admin</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleSelect('manager')}
                    className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                      selectedRole === 'manager'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <JobIcon className="w-3.5 h-3.5" />
                    <span>Manager</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleSelect('staff')}
                    className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                      selectedRole === 'staff'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Staff</span>
                  </button>
                </div>
              </div>

              {loginError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              {/* Credentials Form */}
              <form onSubmit={handleLoginSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Security Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 transition-all group"
                >
                  <span>Sign In as {selectedRole.toUpperCase()}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </form>

              {/* 1-Click Demo Section */}
              <div className="pt-4 border-t border-slate-100 text-center">
                <p className="text-[11px] text-slate-400 mb-2">⚡ Quick 1-Click Role Login Demos:</p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickDemo('admin')}
                    className="py-1.5 px-2 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 rounded-xl text-[11px] font-bold border border-slate-200 transition-all"
                  >
                    Demo Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemo('manager')}
                    className="py-1.5 px-2 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 rounded-xl text-[11px] font-bold border border-slate-200 transition-all"
                  >
                    Demo Manager
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemo('staff')}
                    className="py-1.5 px-2 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 rounded-xl text-[11px] font-bold border border-slate-200 transition-all"
                  >
                    Demo Staff
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: REGISTER FORM */}
          {activeTab === 'register' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Create New Account</h2>
                <p className="text-xs text-slate-500 mt-1">Register user profile for Muhammad Umar AI Database Analyzer.</p>
              </div>

              {regSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{regSuccessMsg}</span>
                </div>
              )}

              {regErrorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{regErrorMsg}</span>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Ali Raza"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                    <input
                      type="email"
                      placeholder="ali@company.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Department</label>
                    <input
                      type="text"
                      placeholder="Operations / Accounts / IT"
                      value={regDepartment}
                      onChange={(e) => setRegDepartment(e.target.value)}
                      className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Requested Role</label>
                    <select
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value as Role)}
                      className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                    >
                      <option value="staff">Staff Officer</option>
                      <option value="manager">Operations Manager</option>
                      <option value="admin">System Administrator</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Confirm Password</label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all"
                >
                  Register Account
                </button>
              </form>
            </div>
          )}

          {/* TAB 3: FORGOT PASSWORD */}
          {activeTab === 'forgot' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Reset Password</h2>
                <p className="text-xs text-slate-500 mt-1">
                  {otpStep === 1 && 'Enter your account email to receive a 6-digit OTP code.'}
                  {otpStep === 2 && 'Enter the 6-digit verification code below.'}
                  {otpStep === 3 && 'Set a new password for your account.'}
                </p>
              </div>

              {forgotMsg && (
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>{forgotMsg}</span>
                </div>
              )}

              {forgotError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{forgotError}</span>
                </div>
              )}

              {/* Step 1: Send OTP */}
              {otpStep === 1 && (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Registered Email Address</label>
                    <input
                      type="email"
                      placeholder="user@mu-analyzer.com"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all"
                  >
                    Send Verification OTP
                  </button>
                </form>
              )}

              {/* Step 2: Verify OTP */}
              {otpStep === 2 && (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Enter 6-Digit Verification Code</label>
                    <input
                      type="text"
                      placeholder="e.g. 849201"
                      value={enteredOtp}
                      onChange={(e) => setEnteredOtp(e.target.value)}
                      className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-center font-mono tracking-widest text-base font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all"
                  >
                    Verify Code
                  </button>
                </form>
              )}

              {/* Step 3: New Password */}
              {otpStep === 3 && (
                <form onSubmit={handleResetPassword} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">New Security Password</label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all"
                  >
                    Update Password & Sign In
                  </button>
                </form>
              )}

            </div>
          )}

        </div>
      </div>
    </div>
  );
};
