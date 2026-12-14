import React, { useState, useEffect } from 'react';
import {
  Account,
  UserRole,
  PageRoute,
  ActivityLog,
  Transaction,
  ConnectedDevice,
} from '../types/index.ts';
import {
  AuthResponse,
  ForgotAccountMatch,
  loginRequest,
  registerRequest,
  forgotAccountRequest,
  requestPasswordReset,
  verifyPasswordResetLink,
  confirmPasswordReset,
} from '../utils/api.ts';
import { SalesSummaryCards } from '../components/SalesSummaryCards.tsx';
import { SalesTrendChart } from '../components/SalesTrendChart.tsx';
import {
  Users,
  LogIn,
  LogOut,
  UserPlus,
  AlertCircle,
  CheckCircle2,
  Lock,
  Mail,
  Key,
  ClipboardList,
  Search,
  Package,
  RefreshCw,
  ArrowLeft,
  MonitorSmartphone,
  Unplug,
  Wifi,
  HelpCircle,
  KeyRound,
  ShieldCheck,
  Link2,
  Send,
  Copy,
  Check,
  ExternalLink
} from 'lucide-react';

interface AkunPageProps {
  accounts: Account[];
  activityLogs: ActivityLog[];
  transactions: Transaction[];
  connectedDevices?: ConnectedDevice[];
  currentDeviceId?: string | null;
  wsStatus?: 'disconnected' | 'connecting' | 'connected';
  currentRole: UserRole;
  currentUser: Account | null;
  authFocusMode?: 'login' | 'register';
  openAuthFormNonce?: number;
  preselectedRole?: UserRole;
  initialResetToken?: string;
  onConsumeResetToken?: () => void;
  onChangeAuthMode?: (mode: 'login' | 'register') => void;
  onBackToBeranda?: () => void;
  onDisconnectDevice?: (deviceId: string) => void;
  onLogin: (auth: AuthResponse, redirectTo: PageRoute) => void;
  onRegister: (auth: AuthResponse, redirectTo: PageRoute) => void;
}

export const AkunPage: React.FC<AkunPageProps> = ({
  activityLogs,
  transactions,
  connectedDevices = [],
  currentDeviceId,
  wsStatus = 'disconnected',
  currentRole,
  currentUser,
  authFocusMode = 'login',
  openAuthFormNonce = 0,
  preselectedRole,
  initialResetToken = '',
  onConsumeResetToken,
  onChangeAuthMode,
  onBackToBeranda,
  onDisconnectDevice,
  onLogin,
  onRegister,
}) => {
  // Left Form: Masuk
  const [loginRole, setLoginRole] = useState<UserRole>(preselectedRole || 'Owner');
  const [loginIdentifier, setLoginIdentifier] = useState('owner@senjacafe.id');
  const [loginPassword, setLoginPassword] = useState('password123');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginRememberMe, setLoginRememberMe] = useState(true);

  // Right Form: Buat Akun
  const [regRole, setRegRole] = useState<UserRole>('Kasir');
  const [regIdentifier, setRegIdentifier] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');
  const [regLoading, setRegLoading] = useState(false);
  const [regRememberMe, setRegRememberMe] = useState(true);

  // Active auth view mode (strictly 1 card at a time)
  type AuthViewMode = 'login' | 'register' | 'forgot-account' | 'forgot-password';
  const [localAuthMode, setLocalAuthMode] = useState<AuthViewMode>(
    initialResetToken ? 'forgot-password' : authFocusMode
  );

  // Lupa Akun (Find Account) State
  const [forgotAccQuery, setForgotAccQuery] = useState('');
  const [forgotAccRoleFilter, setForgotAccRoleFilter] = useState<'Semua' | UserRole>('Semua');
  const [forgotAccMatches, setForgotAccMatches] = useState<ForgotAccountMatch[]>([]);
  const [forgotAccSearched, setForgotAccSearched] = useState(false);
  const [forgotAccLoading, setForgotAccLoading] = useState(false);
  const [forgotAccError, setForgotAccError] = useState('');

  // Lupa Password (Link Reset Password) State
  const [resetStep, setResetStep] = useState<'request' | 'sent' | 'reset-form' | 'done'>('request');
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetMaskedIdentifier, setResetMaskedIdentifier] = useState('');
  const [resetChannel, setResetChannel] = useState<'email' | 'sms'>('email');
  const [resetToken, setResetToken] = useState('');
  const [resetPath, setResetPath] = useState('');
  const [resetVerifiedRole, setResetVerifiedRole] = useState<UserRole>('Owner');
  const [resetExpiresIn, setResetExpiresIn] = useState(15);
  const [resetLinkCopied, setResetLinkCopied] = useState(false);
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  useEffect(() => {
    if (!initialResetToken) {
      setLocalAuthMode(authFocusMode);
    }
  }, [authFocusMode, initialResetToken]);

  // Verify incoming ?resetToken= link opened directly in browser
  useEffect(() => {
    if (!initialResetToken) return;
    let cancelled = false;
    setLocalAuthMode('forgot-password');
    setResetError('');
    setResetLoading(true);

    verifyPasswordResetLink(initialResetToken)
      .then((info) => {
        if (cancelled) return;
        setResetToken(initialResetToken);
        setResetMaskedIdentifier(info.maskedIdentifier);
        setResetVerifiedRole(info.role);
        setResetChannel(info.channel);
        setResetExpiresIn(info.expiresInMinutes);
        setResetStep('reset-form');
      })
      .catch((err) => {
        if (cancelled) return;
        setResetStep('request');
        setResetError(
          err instanceof Error
            ? err.message
            : 'Link reset password tidak valid atau sudah kedaluwarsa.'
        );
      })
      .finally(() => {
        if (!cancelled) {
          setResetLoading(false);
          onConsumeResetToken?.();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialResetToken, onConsumeResetToken]);

  const activeAuthMode = localAuthMode;

  const switchAuthMode = (mode: AuthViewMode) => {
    setLocalAuthMode(mode);
    setLoginError('');
    setRegError('');
    setRegSuccess('');
    setForgotAccError('');
    setResetError('');
    if (mode === 'forgot-password') {
      setResetStep('request');
      setResetSuccess('');
      setResetNewPassword('');
      setResetConfirmPassword('');
      setResetToken('');
      setResetPath('');
      setResetLinkCopied(false);
      if (loginIdentifier.trim()) {
        setResetIdentifier(loginIdentifier.trim());
      }
    }
    if (mode === 'forgot-account') {
      setForgotAccSearched(false);
      setForgotAccMatches([]);
    }
    if (mode === 'login' || mode === 'register') {
      onChangeAuthMode?.(mode);
    }
  };

  // When already logged in, allow toggling the single Login OR Buat Akun form
  const [showAuthFormsWhenLoggedIn, setShowAuthFormsWhenLoggedIn] = useState(false);

  useEffect(() => {
    if (openAuthFormNonce > 0) {
      setShowAuthFormsWhenLoggedIn(true);
    }
  }, [openAuthFormNonce]);

  // Activity Log Filter State
  const [logSearch, setLogSearch] = useState('');
  const [logCategoryFilter, setLogCategoryFilter] = useState<'Semua' | 'Autentikasi' | 'Perubahan Stok'>('Semua');
  const [logRoleFilter, setLogRoleFilter] = useState<'Semua' | UserRole>('Semua');

  // Determine redirection route based on role as specified in Section 3.1 & 4.4
  const getFirstAllowedPage = (role: UserRole): PageRoute => {
    switch (role) {
      case 'Owner':
        return '/menu'; // Page 1
      case 'Kasir':
        return '/kasir'; // Page 2
      case 'Dapur':
        return '/dapur'; // Page 5
      default:
        return '/menu';
    }
  };

  // Login handler (server-verified across devices)
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const auth = await loginRequest({
        emailOrPhone: loginIdentifier.trim(),
        password: loginPassword,
        role: loginRole,
        rememberMe: loginRememberMe,
      });
      const redirectPath = getFirstAllowedPage(auth.user.role);
      onLogin(auth, redirectPath);
    } catch (err) {
      setLoginError(
        err instanceof Error
          ? err.message
          : 'Email/nomor atau sandi tidak cocok, ulangi.'
      );
    } finally {
      setLoginLoading(false);
    }
  };

  // Register handler (server-persisted across devices)
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegSuccess('');

    const targetId = regIdentifier.trim();
    if (!targetId || !regPassword) {
      setRegError('Semua kolom wajib diisi.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegError('Sandi tidak sama, silakan ulangi.');
      return;
    }

    setRegLoading(true);
    try {
      const auth = await registerRequest({
        emailOrPhone: targetId,
        password: regPassword,
        role: regRole,
        rememberMe: regRememberMe,
      });
      const redirectPath = getFirstAllowedPage(auth.user.role);
      setRegSuccess(`Akun berhasil dibuat! Mengalihkan ke Halaman ${redirectPath}...`);
      setTimeout(() => {
        onRegister(auth, redirectPath);
      }, 600);
    } catch (err) {
      setRegError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat akun baru. Silakan coba lagi.'
      );
    } finally {
      setRegLoading(false);
    }
  };

  // Sync preselectedRole from Beranda if provided
  useEffect(() => {
    if (preselectedRole) {
      handleQuickDemoFill(preselectedRole);
      setRegRole(preselectedRole);
    }
  }, [preselectedRole]);

  // Quick Demo credentials helper
  const handleQuickDemoFill = (role: UserRole) => {
    setLoginRole(role);
    if (role === 'Owner') {
      setLoginIdentifier('owner@senjacafe.id');
      setLoginPassword('password123');
    } else if (role === 'Kasir') {
      setLoginIdentifier('kasir@senjacafe.id');
      setLoginPassword('password123');
    } else if (role === 'Dapur') {
      setLoginIdentifier('dapur@senjacafe.id');
      setLoginPassword('password123');
    }
    setLoginError('');
  };

  // Lupa Akun Submit
  const handleForgotAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotAccError('');
    setForgotAccSearched(false);
    if (forgotAccQuery.trim().length < 2) {
      setForgotAccError('Masukkan minimal 2 karakter nama, email, atau nomor telepon.');
      return;
    }
    setForgotAccLoading(true);
    try {
      const matches = await forgotAccountRequest({
        query: forgotAccQuery.trim(),
        role: forgotAccRoleFilter,
      });
      setForgotAccMatches(matches);
      setForgotAccSearched(true);
    } catch (err) {
      setForgotAccError(
        err instanceof Error ? err.message : 'Gagal mencari akun. Silakan coba lagi.'
      );
    } finally {
      setForgotAccLoading(false);
    }
  };

  // Lupa Password Step 1: Enter email or phone number to send reset password link
  const handleResetRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    if (!resetIdentifier.trim()) {
      setResetError('Masukkan email atau nomor telepon akun Anda.');
      return;
    }
    setResetLoading(true);
    try {
      const res = await requestPasswordReset({
        emailOrPhone: resetIdentifier.trim(),
      });
      setResetChannel(res.channel);
      setResetMaskedIdentifier(res.maskedIdentifier);
      setResetVerifiedRole(res.accountRole);
      setResetExpiresIn(res.expiresInMinutes);
      setResetToken(res.resetToken);
      setResetPath(res.resetPath);
      setResetLinkCopied(false);
      setResetStep('sent');
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : 'Gagal mengirim link reset password.'
      );
    } finally {
      setResetLoading(false);
    }
  };

  // Lupa Password Step 2: Open reset password link (verifies token with server)
  const handleOpenResetLink = async () => {
    if (!resetToken) return;
    setResetError('');
    setResetLoading(true);
    try {
      const info = await verifyPasswordResetLink(resetToken);
      setResetMaskedIdentifier(info.maskedIdentifier);
      setResetVerifiedRole(info.role);
      setResetChannel(info.channel);
      setResetExpiresIn(info.expiresInMinutes);
      setResetStep('reset-form');
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : 'Link reset password tidak valid atau kedaluwarsa.'
      );
    } finally {
      setResetLoading(false);
    }
  };

  const handleCopyResetLink = async () => {
    if (!resetPath) return;
    const fullUrl = `${window.location.origin}${resetPath}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setResetLinkCopied(true);
      setTimeout(() => setResetLinkCopied(false), 2500);
    } catch {
      setResetLinkCopied(false);
    }
  };

  // Lupa Password Step 3: Save new password via reset link token
  const handleResetConfirmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');

    if (resetNewPassword.length < 6) {
      setResetError('Password baru minimal 6 karakter.');
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setResetError('Konfirmasi password baru tidak cocok.');
      return;
    }

    setResetLoading(true);
    try {
      const res = await confirmPasswordReset({
        token: resetToken,
        newPassword: resetNewPassword,
      });
      setResetSuccess(res.message);
      setResetStep('done');
      // Prefill login form so user can sign in immediately with the new password
      setLoginRole(res.role);
      setLoginIdentifier(res.emailOrPhone);
      setLoginPassword('');
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : 'Gagal mereset password. Silakan coba lagi.'
      );
    } finally {
      setResetLoading(false);
    }
  };

  // Filtered activity logs
  const filteredLogs = activityLogs.filter((log) => {
    const query = logSearch.trim().toLowerCase();
    const matchesSearch =
      !query ||
      log.actorName.toLowerCase().includes(query) ||
      log.actorIdentifier.toLowerCase().includes(query) ||
      log.action.toLowerCase().includes(query) ||
      log.detail.toLowerCase().includes(query);

    const matchesCategory =
      logCategoryFilter === 'Semua' || log.category === logCategoryFilter;

    const matchesRole =
      logRoleFilter === 'Semua' || log.role === logRoleFilter;

    return matchesSearch && matchesCategory && matchesRole;
  });

  const authLogCount = activityLogs.filter((l) => l.category === 'Autentikasi').length;
  const stockLogCount = activityLogs.filter((l) => l.category === 'Perubahan Stok').length;

  const getRoleBadgeStyle = (role: UserRole) => {
    if (role === 'Owner') return 'bg-[#8B5E3C] text-white';
    if (role === 'Kasir') return 'bg-[#D97706] text-white';
    return 'bg-[#2E7D32] text-white';
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#D8CFC4]">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-[#2B1D14]">
            {currentUser
              ? 'Akun & Aktivitas Karyawan'
              : activeAuthMode === 'register'
              ? 'Buka Akun Baru Senja Café'
              : activeAuthMode === 'forgot-account'
              ? 'Lupa Akun Senja Café'
              : activeAuthMode === 'forgot-password'
              ? 'Reset Sandi Akun Senja Café'
              : 'Masuk ke Akun Senja Café'}
          </h1>
          <p className="text-xs text-stone-600 mt-0.5">
            {currentUser
              ? 'Role terkunci sesuai akun saat login. Untuk berpindah role, silakan login menggunakan akun pada role tujuan.'
              : activeAuthMode === 'register'
              ? 'Daftarkan akun karyawan baru dan pilih peran tugas Anda sebelum mengakses menu utama.'
              : activeAuthMode === 'forgot-account'
              ? 'Cari akun terdaftar berdasarkan nama karyawan, sebagian email, atau nomor telepon.'
              : activeAuthMode === 'forgot-password'
              ? 'Verifikasi akun Anda untuk mengatur ulang sandi yang lupa secara aman.'
              : 'Silakan masuk menggunakan akun karyawan Anda untuk membuka menu utama.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!currentUser && onBackToBeranda && (
            <button
              type="button"
              onClick={onBackToBeranda}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-[#F1E9DF] text-[#2B1D14] border border-[#D8CFC4] transition whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#8B5E3C]" />
              <span>Kembali ke Beranda</span>
            </button>
          )}
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-stone-700 text-white">
            <Users className="w-3.5 h-3.5" />
            Akses: Semua Role
          </span>
        </div>
      </div>

      {/* Active Session Bar when logged in */}
      {currentUser && (
        <div className="bg-white border border-[#D8CFC4] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-[#2B1D14]">
                Sesi Aktif: {currentUser.name}
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getRoleBadgeStyle(currentRole)}`}>
                {currentRole}
              </span>
            </div>
            <p className="text-[11px] text-stone-600 truncate">
              {currentUser.emailOrPhone} &middot; Role terkunci sampai Anda login dengan akun lain.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => {
                if (showAuthFormsWhenLoggedIn && activeAuthMode === 'login') {
                  setShowAuthFormsWhenLoggedIn(false);
                } else {
                  switchAuthMode('login');
                  setShowAuthFormsWhenLoggedIn(true);
                }
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold border transition whitespace-nowrap cursor-pointer ${
                showAuthFormsWhenLoggedIn && activeAuthMode === 'login'
                  ? 'bg-[#8B5E3C] text-white border-[#8B5E3C]'
                  : 'bg-[#FAF6F1] hover:bg-[#F1E9DF] text-[#2B1D14] border-[#D8CFC4]'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>
                {showAuthFormsWhenLoggedIn && activeAuthMode === 'login'
                  ? 'Tutup Form Login'
                  : 'Login Akun Lain'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (showAuthFormsWhenLoggedIn && activeAuthMode === 'register') {
                  setShowAuthFormsWhenLoggedIn(false);
                } else {
                  switchAuthMode('register');
                  setShowAuthFormsWhenLoggedIn(true);
                }
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold border transition whitespace-nowrap cursor-pointer ${
                showAuthFormsWhenLoggedIn && activeAuthMode === 'register'
                  ? 'bg-[#8B5E3C] text-white border-[#8B5E3C]'
                  : 'bg-white hover:bg-[#F1E9DF] text-[#2B1D14] border-[#D8CFC4]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>
                {showAuthFormsWhenLoggedIn && activeAuthMode === 'register'
                  ? 'Tutup Buat Akun'
                  : 'Buka Akun Baru'}
              </span>
            </button>
          </div>
        </div>
      )}

      {(!currentUser || showAuthFormsWhenLoggedIn) && (
        <div className="space-y-5 max-w-xl mx-auto w-full">
          {activeAuthMode === 'login' ? (
            <>
              {/* Quick Demo Login Credentials helper (only shown on Login view) */}
              <div className="bg-[#FAF6F1] border border-[#D8CFC4] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 text-xs text-stone-700">
                  <Key className="w-4 h-4 text-[#8B5E3C] shrink-0" />
                  <span className="font-medium">Isi Cepat Demo:</span>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleQuickDemoFill('Owner')}
                    className={`px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition cursor-pointer ${
                      loginRole === 'Owner'
                        ? 'bg-[#8B5E3C] text-white shadow-xs'
                        : 'bg-white text-stone-700 border border-[#D8CFC4] hover:bg-stone-50'
                    }`}
                  >
                    Demo Owner
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemoFill('Kasir')}
                    className={`px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition cursor-pointer ${
                      loginRole === 'Kasir'
                        ? 'bg-[#D97706] text-white shadow-xs'
                        : 'bg-white text-stone-700 border border-[#D8CFC4] hover:bg-stone-50'
                    }`}
                  >
                    Demo Kasir
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemoFill('Dapur')}
                    className={`px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition cursor-pointer ${
                      loginRole === 'Dapur'
                        ? 'bg-[#2E7D32] text-white shadow-xs'
                        : 'bg-white text-stone-700 border border-[#D8CFC4] hover:bg-stone-50'
                    }`}
                  >
                    Demo Dapur
                  </button>
                </div>
              </div>

              {/* Single-Page Login Card */}
              <div className="bg-white rounded-xl border border-[#D8CFC4] p-5 sm:p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 pb-3 mb-4 border-b border-stone-200">
                    <LogIn className="w-5 h-5 text-[#8B5E3C]" />
                    <h2 className="font-heading font-bold text-base text-[#2B1D14]">
                      Masuk ke Akun
                    </h2>
                  </div>

                  {loginError && (
                    <div
                      role="alert"
                      aria-live="assertive"
                      className="mb-4 p-3 rounded-lg text-xs bg-red-50 text-red-800 border border-red-200 flex items-center gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    {/* Status Chips */}
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                        Status
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(['Owner', 'Kasir', 'Dapur'] as UserRole[]).map((r) => {
                          const isSelected = loginRole === r;
                          return (
                            <button
                              key={r}
                              type="button"
                              onClick={() => {
                                setLoginRole(r);
                                setLoginError('');
                              }}
                              className={`py-2.5 px-3 rounded-lg text-xs font-medium text-center transition cursor-pointer ${
                                isSelected
                                  ? 'bg-[#8B5E3C] text-white shadow-xs font-semibold'
                                  : 'bg-[#FAF6F1] hover:bg-[#F1E9DF] text-stone-700 border border-[#D8CFC4]'
                              }`}
                            >
                              {r}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Email / Nomor Telepon */}
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Email / Nomor Telepon
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                        <input
                          type="text"
                          value={loginIdentifier}
                          onChange={(e) => setLoginIdentifier(e.target.value)}
                          placeholder="nama@email.com atau 08xxxxxxxxxx"
                          required
                          className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
                        />
                      </div>
                    </div>

                    {/* Sandi */}
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="block text-xs font-semibold text-stone-700">
                          Sandi
                        </label>
                        <div className="flex items-center gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() => switchAuthMode('forgot-account')}
                            className="font-semibold text-[#8B5E3C] hover:text-[#6F472B] hover:underline cursor-pointer"
                          >
                            Lupa Akun?
                          </button>
                          <span className="text-stone-300" aria-hidden="true">|</span>
                          <button
                            type="button"
                            onClick={() => switchAuthMode('forgot-password')}
                            className="font-semibold text-[#8B5E3C] hover:text-[#6F472B] hover:underline cursor-pointer"
                          >
                            Lupa Password?
                          </button>
                        </div>
                      </div>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                        <input
                          type="password"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="••••••••"
                          required
                          className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
                        />
                      </div>
                    </div>

                    {/* Remember Me */}
                    <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={loginRememberMe}
                        onChange={(e) => setLoginRememberMe(e.target.checked)}
                        className="mt-0.5 w-4 h-4 rounded border-[#D8CFC4] accent-[#8B5E3C] cursor-pointer shrink-0"
                      />
                      <span className="text-xs leading-snug">
                        <span className="font-semibold text-stone-800 block">
                          Ingat saya (Remember me)
                        </span>
                        <span className="text-[11px] text-stone-500">
                          Tetap masuk otomatis dari perangkat ini saat website ditutup dan dibuka kembali.
                        </span>
                      </span>
                    </label>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={loginLoading}
                      className="w-full py-3 min-h-[44px] mt-2 bg-[#8B5E3C] hover:bg-[#6F472B] text-white text-xs font-semibold rounded-lg shadow-sm transition active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{loginLoading ? 'Memverifikasi...' : 'Masuk ke Akun'}</span>
                    </button>
                  </form>
                </div>

                <div className="pt-4 mt-5 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-center gap-1.5 text-xs">
                  <span className="text-stone-500">Belum punya akun?</span>
                  <button
                    type="button"
                    onClick={() => switchAuthMode('register')}
                    className="font-semibold text-[#8B5E3C] hover:text-[#6F472B] hover:underline cursor-pointer py-1 px-1"
                  >
                    Buka Akun Baru &rarr;
                  </button>
                </div>
              </div>
            </>
          ) : activeAuthMode === 'forgot-account' ? (
            /* Single-Page Lupa Akun (Cari & Pulihkan Akun) Card */
            <div className="bg-white rounded-xl border border-[#D8CFC4] p-5 sm:p-6 shadow-xs flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-200">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-[#8B5E3C]" />
                    <h2 className="font-heading font-bold text-base text-[#2B1D14]">
                      Lupa Akun? Cari Akun Anda
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchAuthMode('login')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B5E3C] hover:text-[#6F472B] hover:underline cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Kembali ke Login</span>
                  </button>
                </div>

                <p className="text-xs text-stone-600 leading-relaxed">
                  Masukkan nama karyawan, potongan email, atau 4 digit terakhir nomor telepon untuk melihat petunjuk akun serta status role yang terdaftar.
                </p>

                {forgotAccError && (
                  <div
                    role="alert"
                    aria-live="assertive"
                    className="p-3 rounded-lg text-xs bg-red-50 text-red-800 border border-red-200 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{forgotAccError}</span>
                  </div>
                )}

                <form onSubmit={handleForgotAccountSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                      Filter Role (Opsional)
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(['Semua', 'Owner', 'Kasir', 'Dapur'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setForgotAccRoleFilter(r)}
                          className={`py-2 px-3 rounded-lg text-xs font-medium text-center transition cursor-pointer ${
                            forgotAccRoleFilter === r
                              ? 'bg-[#8B5E3C] text-white shadow-xs font-semibold'
                              : 'bg-[#FAF6F1] hover:bg-[#F1E9DF] text-stone-700 border border-[#D8CFC4]'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Nama, Potongan Email, atau Nomor Telepon
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                      <input
                        type="text"
                        value={forgotAccQuery}
                        onChange={(e) => setForgotAccQuery(e.target.value)}
                        placeholder="Cth: Rafael, Budi, senjacafe, atau 7890"
                        required
                        className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={forgotAccLoading}
                    className="w-full py-3 min-h-[44px] bg-[#8B5E3C] hover:bg-[#6F472B] text-white text-xs font-semibold rounded-lg shadow-sm transition active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Search className="w-4 h-4" />
                    <span>{forgotAccLoading ? 'Mencari Akun...' : 'Cari Akun Saya'}</span>
                  </button>
                </form>

                {forgotAccSearched && (
                  <div className="pt-2 space-y-2.5">
                    <h3 className="text-xs font-semibold text-[#2B1D14]">
                      Hasil Pencarian ({forgotAccMatches.length})
                    </h3>
                    {forgotAccMatches.length === 0 ? (
                      <div className="p-4 rounded-lg bg-[#FAF6F1] border border-[#D8CFC4] text-xs text-stone-600 text-center space-y-2">
                        <p>Tidak ditemukan akun yang cocok dengan kata kunci tersebut.</p>
                        <button
                          type="button"
                          onClick={() => switchAuthMode('register')}
                          className="font-semibold text-[#8B5E3C] hover:underline cursor-pointer"
                        >
                          Buka Akun Baru &rarr;
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {forgotAccMatches.map((acc) => (
                          <div
                            key={acc.id}
                            className="p-3.5 rounded-lg bg-[#FAF6F1] border border-[#D8CFC4] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-xs text-[#2B1D14]">
                                  {acc.name}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${getRoleBadgeStyle(
                                    acc.role
                                  )}`}
                                >
                                  {acc.role}
                                </span>
                              </div>
                              <p className="text-xs font-mono text-stone-700">
                                Login ID: <strong>{acc.maskedIdentifier}</strong>
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setLoginRole(acc.role);
                                  switchAuthMode('login');
                                }}
                                className="px-3 py-2 min-h-[36px] rounded-lg text-[11px] font-semibold bg-[#8B5E3C] hover:bg-[#6F472B] text-white transition cursor-pointer"
                              >
                                Pakai Role Ini &amp; Login
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setLoginRole(acc.role);
                                  switchAuthMode('forgot-password');
                                }}
                                className="px-3 py-2 min-h-[36px] rounded-lg text-[11px] font-semibold bg-white hover:bg-[#F1E9DF] text-[#2B1D14] border border-[#D8CFC4] transition cursor-pointer"
                              >
                                Reset Password
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-4 mt-5 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => switchAuthMode('forgot-password')}
                  className="font-semibold text-[#8B5E3C] hover:underline cursor-pointer"
                >
                  Ingat email tapi lupa sandi? Reset Password &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => switchAuthMode('register')}
                  className="text-stone-600 hover:text-[#2B1D14] hover:underline cursor-pointer"
                >
                  Buka Akun Baru
                </button>
              </div>
            </div>
          ) : activeAuthMode === 'forgot-password' ? (
            /* Single-Page Lupa Password (Kirim Link Reset Password) Card */
            <div className="bg-white rounded-xl border border-[#D8CFC4] p-5 sm:p-6 shadow-xs flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-200">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-5 h-5 text-[#8B5E3C]" />
                    <h2 className="font-heading font-bold text-base text-[#2B1D14]">
                      Lupa Password &middot; Link Reset
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchAuthMode('login')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B5E3C] hover:text-[#6F472B] hover:underline cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Kembali ke Login</span>
                  </button>
                </div>

                {resetError && (
                  <div
                    role="alert"
                    aria-live="assertive"
                    className="p-3 rounded-lg text-xs bg-red-50 text-red-800 border border-red-200 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{resetError}</span>
                  </div>
                )}

                {resetStep === 'request' && (
                  <form onSubmit={handleResetRequestSubmit} className="space-y-4">
                    <p className="text-xs text-stone-600 leading-relaxed">
                      Masukkan alamat <strong>email</strong> atau <strong>nomor telepon</strong> yang terdaftar. Kami akan mengirimkan link aman untuk mengatur ulang password Anda.
                    </p>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Email / Nomor Telepon
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                        <input
                          type="text"
                          value={resetIdentifier}
                          onChange={(e) => setResetIdentifier(e.target.value)}
                          placeholder="nama@email.com atau 08xxxxxxxxxx"
                          required
                          className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={resetLoading}
                      className="w-full py-3 min-h-[44px] bg-[#8B5E3C] hover:bg-[#6F472B] text-white text-xs font-semibold rounded-lg shadow-sm transition active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Send className="w-4 h-4" />
                      <span>{resetLoading ? 'Mengirim Link Reset...' : 'Kirim Link Reset Password'}</span>
                    </button>
                  </form>
                )}

                {resetStep === 'sent' && (
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="font-semibold">Link Reset Password Berhasil Dikirim!</p>
                        <p className="text-[11px] text-emerald-800 leading-relaxed">
                          Link pemulihan dikirim ke {resetChannel === 'email' ? 'email' : 'SMS / WhatsApp'} <strong className="font-mono">{resetMaskedIdentifier}</strong> dan berlaku selama {resetExpiresIn} menit (sekali pakai).
                        </p>
                      </div>
                    </div>

                    {/* Simulated Inbox / SMS delivery preview with clickable & copyable reset link */}
                    <div className="p-4 rounded-xl bg-[#FAF6F1] border border-[#D8CFC4] space-y-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#2B1D14] flex items-center gap-1.5">
                          <Link2 className="w-4 h-4 text-[#8B5E3C]" />
                          <span>
                            {resetChannel === 'email'
                              ? 'Pratinjau Kotak Masuk Email (Lokal)'
                              : 'Pratinjau Pesan SMS / WhatsApp (Lokal)'}
                          </span>
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white border border-[#D8CFC4] text-[10px] font-semibold text-stone-600">
                          {resetVerifiedRole}
                        </span>
                      </div>

                      <p className="text-[11px] text-stone-600 leading-relaxed">
                        Klik tombol di bawah ini atau buka tautan reset password di tab baru untuk membuat password baru akun Anda:
                      </p>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <button
                          type="button"
                          onClick={handleOpenResetLink}
                          disabled={resetLoading}
                          className="flex-1 py-2.5 px-3 min-h-[40px] bg-[#8B5E3C] hover:bg-[#6F472B] text-white text-xs font-semibold rounded-lg shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{resetLoading ? 'Memverifikasi Link...' : 'Buka Link Reset Password'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleCopyResetLink}
                          className="py-2.5 px-3 min-h-[40px] bg-white hover:bg-[#F1E9DF] text-[#2B1D14] border border-[#D8CFC4] text-xs font-semibold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                          {resetLinkCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-[#8B5E3C]" />
                              <span>Salin Link</span>
                            </>
                          )}
                        </button>
                      </div>

                      {resetPath && (
                        <div className="p-2.5 rounded-lg bg-white border border-[#D8CFC4] font-mono text-[10px] text-stone-600 break-all select-all">
                          {`${window.location.origin}${resetPath}`}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setResetStep('request');
                        setResetError('');
                      }}
                      className="w-full py-2.5 min-h-[40px] bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-lg transition cursor-pointer"
                    >
                      Kirim ke Email / Nomor Telepon Lain
                    </button>
                  </div>
                )}

                {resetStep === 'reset-form' && (
                  <form onSubmit={handleResetConfirmSubmit} className="space-y-4">
                    <div className="p-3.5 rounded-lg bg-[#FAF6F1] border border-[#D8CFC4] flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <ShieldCheck className="w-4 h-4 text-[#2E7D32] shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#2B1D14] truncate">
                            Link Reset Terverifikasi ({resetMaskedIdentifier})
                          </p>
                          <p className="text-[11px] text-stone-600">
                            Role Akun: <strong>{resetVerifiedRole}</strong> &middot; Berlaku {resetExpiresIn} menit
                          </p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Password Baru (Minimal 6 Karakter)
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                        <input
                          type="password"
                          minLength={6}
                          value={resetNewPassword}
                          onChange={(e) => setResetNewPassword(e.target.value)}
                          placeholder="••••••••"
                          required
                          className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Konfirmasi Password Baru
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                        <input
                          type="password"
                          minLength={6}
                          value={resetConfirmPassword}
                          onChange={(e) => setResetConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          required
                          className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setResetStep('request');
                          setResetError('');
                        }}
                        className="sm:w-1/3 py-2.5 min-h-[42px] bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-lg transition cursor-pointer"
                      >
                        Minta Link Baru
                      </button>
                      <button
                        type="submit"
                        disabled={resetLoading}
                        className="sm:flex-1 py-2.5 min-h-[42px] bg-[#8B5E3C] hover:bg-[#6F472B] text-white text-xs font-semibold rounded-lg shadow-sm transition active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{resetLoading ? 'Menyimpan Password...' : 'Simpan Password Baru'}</span>
                      </button>
                    </div>
                  </form>
                )}

                {resetStep === 'done' && (
                  <div className="space-y-4 py-2">
                    <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="font-bold">Reset Password Berhasil</p>
                        <p>{resetSuccess}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => switchAuthMode('login')}
                      className="w-full py-3 min-h-[44px] bg-[#8B5E3C] hover:bg-[#6F472B] text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Masuk dengan Password Baru</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-4 mt-5 border-t border-stone-200 flex items-center justify-center gap-1.5 text-xs">
                <span className="text-stone-500">Lupa alamat email/nomor akun?</span>
                <button
                  type="button"
                  onClick={() => switchAuthMode('forgot-account')}
                  className="font-semibold text-[#8B5E3C] hover:underline cursor-pointer"
                >
                  Cari Akun di Sini &rarr;
                </button>
              </div>
            </div>
          ) : (
            /* Single-Page Create Account (Buka Akun) Card */
            <div className="bg-white rounded-xl border border-[#D8CFC4] p-5 sm:p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 pb-3 mb-4 border-b border-stone-200">
                  <UserPlus className="w-5 h-5 text-[#8B5E3C]" />
                  <h2 className="font-heading font-bold text-base text-[#2B1D14]">
                    Buka Akun Baru
                  </h2>
                </div>

                {regError && (
                  <div
                    role="alert"
                    aria-live="assertive"
                    className="mb-4 p-3 rounded-lg text-xs bg-red-50 text-red-800 border border-red-200 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{regError}</span>
                  </div>
                )}

                {regSuccess && (
                  <div className="mb-4 p-3 rounded-lg text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>{regSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  {/* Status Chips */}
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                      Status
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['Owner', 'Kasir', 'Dapur'] as UserRole[]).map((r) => {
                        const isSelected = regRole === r;
                        return (
                          <button
                            key={r}
                            type="button"
                            onClick={() => {
                              setRegRole(r);
                              setRegError('');
                            }}
                            className={`py-2.5 px-3 rounded-lg text-xs font-medium text-center transition cursor-pointer ${
                              isSelected
                                ? 'bg-[#8B5E3C] text-white shadow-xs font-semibold'
                                : 'bg-[#FAF6F1] hover:bg-[#F1E9DF] text-stone-700 border border-[#D8CFC4]'
                            }`}
                          >
                            {r}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Email / Nomor Telepon */}
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Email / Nomor Telepon
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                      <input
                        type="text"
                        value={regIdentifier}
                        onChange={(e) => setRegIdentifier(e.target.value)}
                        placeholder="nama@email.com atau 08xxxxxxxxxx"
                        required
                        className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
                      />
                    </div>
                  </div>

                  {/* Sandi */}
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Sandi
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                      <input
                        type="password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
                      />
                    </div>
                  </div>

                  {/* Konfirmasi Sandi */}
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Konfirmasi Sandi
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                      <input
                        type="password"
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
                      />
                    </div>
                  </div>

                  {/* Remember Me */}
                  <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={regRememberMe}
                      onChange={(e) => setRegRememberMe(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded border-[#D8CFC4] accent-[#8B5E3C] cursor-pointer shrink-0"
                    />
                    <span className="text-xs leading-snug">
                      <span className="font-semibold text-stone-800 block">
                        Ingat saya (Remember me)
                      </span>
                      <span className="text-[11px] text-stone-500">
                        Tetap masuk otomatis dari perangkat ini saat website ditutup dan dibuka kembali.
                      </span>
                    </span>
                  </label>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={regLoading}
                    className="w-full py-3 min-h-[44px] mt-2 bg-[#8B5E3C] hover:bg-[#6F472B] text-white text-xs font-semibold rounded-lg shadow-sm transition active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{regLoading ? 'Menyimpan Akun...' : 'Buat Akun & Masuk'}</span>
                  </button>
                </form>
              </div>

              <div className="pt-4 mt-5 border-t border-stone-200 space-y-2 text-center">
                <p className="text-[10px] text-stone-500">
                  Akun tersinkronisasi di server sehingga dapat diakses dari perangkat berbeda.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 text-xs">
                  <span className="text-stone-500">Sudah punya akun?</span>
                  <button
                    type="button"
                    onClick={() => switchAuthMode('login')}
                    className="font-semibold text-[#8B5E3C] hover:text-[#6F472B] hover:underline cursor-pointer py-1 px-1"
                  >
                    Masuk ke Akun &rarr;
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Summary Access Panel */}
          <div className="bg-[#FAF6F1] border border-[#D8CFC4] rounded-xl p-4 space-y-2">
            <h3 className="font-heading font-semibold text-xs text-[#2B1D14]">
              Hak akses setelah masuk (menu sidebar mengikuti status)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="flex items-center gap-2 p-2.5 bg-white rounded-lg border border-[#D8CFC4]">
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#8B5E3C] text-white">
                  Owner
                </span>
                <span className="text-xs text-stone-700">Halaman 1–5</span>
              </div>

              <div className="flex items-center gap-2 p-2.5 bg-white rounded-lg border border-[#D8CFC4]">
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#D97706] text-white">
                  Kasir
                </span>
                <span className="text-xs text-stone-700">Halaman 2, 3</span>
              </div>

              <div className="flex items-center gap-2 p-2.5 bg-white rounded-lg border border-[#D8CFC4]">
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#2E7D32] text-white">
                  Dapur
                </span>
                <span className="text-xs text-stone-700">Halaman 5</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Internal Analytics, Multi-Device Sync & Activity Log (Only visible after user logs in) */}
      {currentUser && (
        <>
          {/* Multi-Device Same-Email Connection Panel */}
          <section className="bg-white rounded-xl border border-[#D8CFC4] overflow-hidden shadow-xs">
            <div className="p-5 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <MonitorSmartphone className="w-5 h-5 text-[#8B5E3C]" />
                  <h2 className="font-heading font-bold text-base text-[#2B1D14]">
                    Perangkat Saling Terhubung ({currentUser.emailOrPhone})
                  </h2>
                </div>
                <p className="text-xs text-stone-600 mt-0.5">
                  Setiap perangkat lain yang login menggunakan alamat email dan sandi yang sama akan otomatis terhubung dan menyinkronkan data POS secara langsung.
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs shrink-0">
                <Wifi
                  className={`w-4 h-4 ${
                    wsStatus === 'connected' ? 'text-[#2E7D32]' : 'text-[#D97706]'
                  }`}
                />
                <span
                  className={`font-semibold ${
                    wsStatus === 'connected' ? 'text-[#2E7D32]' : 'text-[#B45309]'
                  }`}
                >
                  {wsStatus === 'connected'
                    ? 'Sinkronisasi Real-Time Aktif'
                    : 'Menyambungkan Koneksi...'}
                </span>
              </div>
            </div>

            {(() => {
              const sameAccountDevices = connectedDevices.filter(
                (d) =>
                  d.emailOrPhone.toLowerCase() ===
                  currentUser.emailOrPhone.toLowerCase()
              );
              const otherAccountDevices = connectedDevices.filter(
                (d) =>
                  d.emailOrPhone.toLowerCase() !==
                  currentUser.emailOrPhone.toLowerCase()
              );

              return (
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {sameAccountDevices.length === 0 ? (
                      <div className="p-3.5 rounded-lg bg-[#FAF6F1] border border-[#D8CFC4] text-xs text-stone-600">
                        Perangkat ini sedang terhubung dengan akun{' '}
                        <strong>{currentUser.emailOrPhone}</strong>.
                      </div>
                    ) : (
                      sameAccountDevices.map((dev) => {
                        const isThisDevice = dev.deviceId === currentDeviceId;
                        return (
                          <div
                            key={dev.deviceId}
                            className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${
                              isThisDevice
                                ? 'bg-[#FAF6F1] border-[#8B5E3C]'
                                : 'bg-white border-[#D8CFC4]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-xs font-semibold text-[#2B1D14]">
                                <span className="truncate">{dev.deviceLabel}</span>
                                <span className="text-stone-300" aria-hidden="true">
                                  &middot;
                                </span>
                                <span
                                  className={
                                    isThisDevice ? 'text-[#8B5E3C]' : 'text-[#2E7D32]'
                                  }
                                >
                                  {isThisDevice ? 'Perangkat Ini' : 'Perangkat Lain Terhubung'}
                                </span>
                              </div>
                              <div className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                                Login: {dev.connectedAt} &middot; Role: {dev.role}
                              </div>
                            </div>

                            {!isThisDevice && onDisconnectDevice && (
                              <button
                                type="button"
                                onClick={() => onDisconnectDevice(dev.deviceId)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#C62828] bg-red-50 hover:bg-red-100 border border-red-200 transition whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Unplug className="w-3 h-3" />
                                <span>Putuskan</span>
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {otherAccountDevices.length > 0 && (
                    <div className="pt-3 border-t border-stone-100 text-xs text-stone-600 flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-stone-700">
                        Perangkat staf lain aktif ({otherAccountDevices.length}):
                      </span>
                      {otherAccountDevices.map((d, idx) => (
                        <span key={d.deviceId}>
                          {idx > 0 && ' · '}
                          {d.userName} ({d.deviceLabel})
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </section>

          {/* Owner Daily Summary Cards & 7-Day Sales Trend Bar Chart */}
          {currentRole === 'Owner' ? (
            <div className="space-y-6">
              <SalesSummaryCards transactions={transactions} />
              <SalesTrendChart
                transactions={transactions}
                title="Performa Penjualan 7 Hari Terakhir (Owner)"
                subtitle="Pantau tren omset harian dan volume pesanan Senja Cafe selama 7 hari terakhir."
              />
            </div>
          ) : (
            <div className="bg-[#FAF6F1] border border-[#D8CFC4] rounded-xl p-4 flex items-center justify-between gap-3 text-xs text-stone-700">
              <span>
                Ringkasan pendapatan hari ini, best seller, dan grafik tren penjualan 7 hari terakhir hanya ditampilkan untuk role <strong>Owner</strong>. Silakan masuk dengan akun Owner untuk melihat analisis performa cafe.
              </span>
            </div>
          )}

          {/* Employee Activity Log Section */}
          <section className="bg-white rounded-xl border border-[#D8CFC4] overflow-hidden shadow-xs">
        <div className="p-5 border-b border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-[#8B5E3C]" />
              <h2 className="font-heading font-bold text-base text-[#2B1D14]">
                Log Aktivitas Karyawan
              </h2>
            </div>
            <p className="text-xs text-stone-600 mt-0.5">
              Catatan otomatis setiap aksi login/logout dan perubahan stok oleh seluruh karyawan.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs text-stone-600 flex-wrap">
            <span>
              Sesi aktif:{' '}
              <strong className="text-[#2B1D14]">
                {currentUser ? currentUser.name : `Tamu (${currentRole})`}
              </strong>
            </span>
            <span className="text-stone-300" aria-hidden="true">&middot;</span>
            <span className="tabular-nums">
              Total log: <strong className="text-[#2B1D14]">{activityLogs.length}</strong>
            </span>
            <span className="text-stone-300" aria-hidden="true">&middot;</span>
            <span className="tabular-nums">
              Autentikasi: <strong className="text-[#2B1D14]">{authLogCount}</strong>
            </span>
            <span className="text-stone-300" aria-hidden="true">&middot;</span>
            <span className="tabular-nums">
              Perubahan Stok: <strong className="text-[#2B1D14]">{stockLogCount}</strong>
            </span>
          </div>
        </div>

        {/* Log Filters Bar */}
        <div className="p-3 sm:p-4 bg-[#FAF6F1] border-b border-[#D8CFC4] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 lg:max-w-md min-w-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            <input
              type="text"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Cari nama karyawan, aksi, atau menu stok..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] transition"
            />
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Category segmented control */}
            <div className="flex items-center p-1 bg-white rounded-lg border border-[#D8CFC4] overflow-x-auto max-w-full">
              {(['Semua', 'Autentikasi', 'Perubahan Stok'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setLogCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition cursor-pointer ${
                    logCategoryFilter === cat
                      ? 'bg-[#8B5E3C] text-white font-semibold shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Role filter dropdown */}
            <div className="flex items-center gap-1.5 text-xs">
              <label htmlFor="log-role-filter" className="text-stone-600 font-medium whitespace-nowrap">
                Role:
              </label>
              <select
                id="log-role-filter"
                value={logRoleFilter}
                onChange={(e) => setLogRoleFilter(e.target.value as 'Semua' | UserRole)}
                className="bg-white border border-[#D8CFC4] rounded-lg px-2.5 py-2 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C]"
              >
                <option value="Semua">Semua Role</option>
                <option value="Owner">Owner</option>
                <option value="Kasir">Kasir</option>
                <option value="Dapur">Dapur</option>
              </select>
            </div>
          </div>
        </div>

        {/* Mobile Activity Logs Cards (< md) */}
        <div className="md:hidden divide-y divide-stone-200 max-h-[460px] overflow-y-auto">
          {filteredLogs.length === 0 ? (
            <div className="py-10 px-4 text-center text-stone-400 text-xs">
              Tidak ada catatan aktivitas yang sesuai dengan filter pencarian.
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div key={log.id} className="p-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${getRoleBadgeStyle(
                        log.role
                      )}`}
                    >
                      {log.role}
                    </span>
                    <span className="font-semibold text-stone-900 truncate">
                      {log.actorName}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-stone-500 whitespace-nowrap shrink-0 tabular-nums">
                    {log.timestamp}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      log.action === 'Logout'
                        ? 'text-stone-600'
                        : log.action === 'Pengurangan Stok (Kasir)'
                        ? 'text-[#C62828]'
                        : log.category === 'Perubahan Stok'
                        ? 'text-[#2E7D32]'
                        : 'text-[#8B5E3C]'
                    }`}
                  >
                    {log.action === 'Login' && <LogIn className="w-3 h-3" />}
                    {log.action === 'Logout' && <LogOut className="w-3 h-3" />}
                    <span>{log.action}</span>
                  </span>
                  <span className="text-stone-500">{log.category}</span>
                </div>

                <p className="text-[11px] font-mono text-stone-700 bg-[#FAF6F1] rounded-md px-2.5 py-1.5 border border-[#D8CFC4]/60 break-words">
                  {log.detail}
                </p>
              </div>
            ))
          )}
        </div>

        {/* Desktop Activity Logs Table (md+) */}
        <div className="hidden md:block overflow-x-auto max-h-[420px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF6F1] text-stone-700 font-semibold sticky top-0 border-b border-[#D8CFC4]">
              <tr>
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">Karyawan</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Aksi</th>
                <th className="py-3 px-4">Detail Aktivitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-stone-400 text-xs">
                    Tidak ada catatan aktivitas yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-stone-50 transition-colors">
                    <td className="py-3 px-4 font-mono text-[11px] text-stone-600 whitespace-nowrap tabular-nums">
                      {log.timestamp}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-stone-900">{log.actorName}</div>
                      <div className="text-[10px] text-stone-500">{log.actorIdentifier}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${getRoleBadgeStyle(
                          log.role
                        )}`}
                      >
                        {log.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-stone-700 font-medium">
                        {log.category === 'Autentikasi' ? (
                          <RefreshCw className="w-3.5 h-3.5 text-[#8B5E3C]" />
                        ) : (
                          <Package className="w-3.5 h-3.5 text-[#D97706]" />
                        )}
                        <span>{log.category}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          log.action === 'Logout'
                            ? 'text-stone-600'
                            : log.action === 'Pengurangan Stok (Kasir)'
                            ? 'text-[#C62828]'
                            : log.category === 'Perubahan Stok'
                            ? 'text-[#2E7D32]'
                            : 'text-[#8B5E3C]'
                        }`}
                      >
                        {log.action === 'Login' && <LogIn className="w-3.5 h-3.5" />}
                        {log.action === 'Logout' && <LogOut className="w-3.5 h-3.5" />}
                        <span>{log.action}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-stone-700 font-mono text-[11px]">
                      {log.detail}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
        </>
      )}
    </div>
  );
};
