import { ArrowRight, Check, Eye, EyeOff, LockKeyhole, Mail, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../../api';
import { SESSION_NOTICE_KEY, useAuth } from '../../contexts/AuthContext';
import { errorMessage } from '../../utils/format';
import { consumeGoogleRedirect, signInWithGoogle } from '../../utils/firebase';
import { Logo, Mark } from '../common/Logo';
import { Spinner } from '../common/Spinner';

type Step = 'form' | 'verify';

export function AuthPage() {
  const { applySession } = useAuth();
  const [step, setStep] = useState<Step>('form');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [debugCode, setDebugCode] = useState<string | null>(null);

  useEffect(() => {
    const value = sessionStorage.getItem(SESSION_NOTICE_KEY);
    if (value) { sessionStorage.removeItem(SESSION_NOTICE_KEY); setNotice(value); }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const token = await consumeGoogleRedirect();
        if (!token || !active) return;
        setGoogleLoading(true);
        applySession(await api.auth.google(token));
      } catch (cause) {
        if (active) setError(errorMessage(cause));
      } finally {
        if (active) setGoogleLoading(false);
      }
    })();
    return () => { active = false; };
  }, [applySession]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (password.length < 8) { setError('Пароль має містити щонайменше 8 символів.'); return; }
    setLoading(true);
    try {
      const result = await api.auth.vidistContinue(email.trim(), password);
      if (result.status === 'ok' && result.token && result.refreshToken && result.user) {
        applySession({ token: result.token, refreshToken: result.refreshToken, user: result.user });
        return;
      }
      setDebugCode(result.debugCode ?? null);
      setStep('verify');
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await api.auth.vidistVerifyEmail({
        email: email.trim(),
        code: code.trim(),
        password,
        ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
      });
      applySession({ token: result.token, refreshToken: result.refreshToken, user: result.user });
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }

  async function signInGoogle() {
    setError('');
    setGoogleLoading(true);
    try {
      applySession(await api.auth.google(await signInWithGoogle()));
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <main className="auth-viewport subtle-scrollbar relative overflow-y-auto bg-ios-bg">
      <div className="pointer-events-none absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-ios-blue/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-ios-blue/[.07] blur-3xl" />
      <div className="relative mx-auto flex min-h-full max-w-lg items-center justify-center p-5 sm:p-8">
        <div className="w-full rounded-[32px] border border-ios-separator/10 bg-ios-glass/80 p-6 shadow-soft backdrop-blur-2xl sm:p-8">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-4"><Mark size={56} className="rounded-[18px] shadow-glow" /></div>
            <Logo compact size={0} />
            <h1 className="text-[28px] font-bold tracking-tight">Vidist</h1>
            <p className="mt-2 text-sm leading-6 text-ios-secondary">
              {step === 'form' ? 'Увійдіть або створіть акаунт за email' : `Ми надіслали код на ${email.trim()}`}
            </p>
          </div>

          {notice && (
            <div role="status" className="ios-glass mb-5 flex items-start justify-between gap-3 rounded-2xl border border-amber-500/25 px-3.5 py-3 text-sm text-amber-700 dark:text-amber-300">
              <span className="flex min-w-0 items-start gap-2"><ShieldAlert size={16} className="mt-0.5 shrink-0" /><span>{notice}</span></span>
              <button type="button" onClick={() => setNotice('')} className="shrink-0 font-semibold underline">Зрозуміло</button>
            </div>
          )}

          {step === 'form' ? (
            <form onSubmit={submit} className="space-y-4">
              <label className="block">
                <span className="field-label">Email</span>
                <input className="text-input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </label>
              <label className="block">
                <span className="field-label">Пароль</span>
                <span className="relative block">
                  <input className="text-input pr-11" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Щонайменше 8 символів" />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200" aria-label={showPassword ? 'Приховати пароль' : 'Показати пароль'}>
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </span>
              </label>
              {error && <div role="alert" className="ios-glass rounded-2xl border border-rose-500/25 px-3.5 py-3 text-sm text-rose-600 dark:text-rose-300">{error}</div>}
              <button type="submit" className="primary-btn mt-2 w-full py-3" disabled={loading || googleLoading}>
                {loading ? <Spinner label="Перевіряємо…" className="text-white" /> : <>Продовжити <ArrowRight size={17} /></>}
              </button>
            </form>
          ) : (
            <form onSubmit={verify} className="space-y-4">
              <div className="ios-glass flex items-start gap-3 rounded-[20px] border p-4 text-sm text-ios-secondary">
                <Mail size={20} className="mt-0.5 shrink-0 text-ios-blue" />
                <p>Введіть 6-значний код з листа. Якщо акаунта з цією поштою ще немає — ми створимо його після підтвердження.</p>
              </div>
              {debugCode && <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-3 text-sm text-amber-700 dark:text-amber-300">Тестовий код: <b>{debugCode}</b></div>}
              <label className="block">
                <span className="field-label">Код з email</span>
                <input className="text-input text-center text-lg tracking-[0.3em]" inputMode="numeric" autoComplete="one-time-code" required pattern="\d{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" />
              </label>
              <label className="block">
                <span className="field-label">Імʼя (необовʼязково)</span>
                <input className="text-input" autoComplete="name" maxLength={80} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Як вас називати" />
              </label>
              {error && <div role="alert" className="ios-glass rounded-2xl border border-rose-500/25 px-3.5 py-3 text-sm text-rose-600 dark:text-rose-300">{error}</div>}
              <button type="submit" className="primary-btn mt-2 w-full py-3" disabled={loading || code.length !== 6}>
                {loading ? <Spinner label="Підтверджуємо…" className="text-white" /> : <>Підтвердити <Check size={17} /></>}
              </button>
              <button type="button" className="secondary-btn w-full" onClick={() => { setStep('form'); setCode(''); setError(''); }}>Назад</button>
            </form>
          )}

          <div className="my-5 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-ios-separator/20" />
            <span className="text-[11px] font-semibold uppercase tracking-wide text-ios-secondary">або</span>
            <span className="h-px flex-1 bg-ios-separator/20" />
          </div>
          <button type="button" onClick={() => void signInGoogle()} disabled={googleLoading || loading} className="secondary-btn flex w-full justify-center gap-2.5 py-3" aria-label="Увійти через Google">
            <svg viewBox="0 0 18 18" width="17" height="17" aria-hidden="true">
              <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.71-1.57 2.68-3.88 2.68-6.62z" />
              <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.34A9 9 0 0 0 9 18z" />
              <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.94H.96a9 9 0 0 0 0 8.12l3.01-2.34z" />
              <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.43 1.35l2.58-2.58C13.47.89 11.43 0 9 0A9 9 0 0 0 .96 4.94l3.01 2.34C4.68 5.16 6.66 3.58 9 3.58z" />
            </svg>
            {googleLoading ? 'Підключаємо…' : 'Увійти через Google'}
          </button>

          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-ios-secondary">
            <LockKeyhole size={13} /> {step === 'form' ? 'Один email — вхід або реєстрація' : 'Код одноразовий і діє 10 хвилин'}
          </div>
        </div>
      </div>
    </main>
  );
}
