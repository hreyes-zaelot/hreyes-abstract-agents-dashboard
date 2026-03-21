'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { login } from '@/api/auth';
import { Button } from '@/components/atoms/Button';
import { InputField } from '@/components/molecules/InputField';
import { useAuthStore } from '@/store/auth';

const isEmailValid = (email: string) => {
  const atIndex = email.indexOf('@');
  if (atIndex < 1) return false;
  const domain = email.slice(atIndex + 1);
  return domain.includes('.');
};

export const LoginForm = () => {
  const router = useRouter();
  const setAuth = useAuthStore(state => state.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const emailValid = isEmailValid(email);
  const passwordValid = password.length > 0;
  const formValid = emailValid && passwordValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formValid || loading) return;

    setLoading(true);
    setError(null);

    const result = await login({ email, password });
    if (result.ok && result.data) {
      setAuth(
        result.data.access_token,
        result.data.refresh_token,
        result.data.user
      );
      router.push('/specs');
    } else {
      setError(result.error ?? 'Login failed');
      setLoading(false);
    }
  };

  return (
    <div
      data-testid="login-form"
      className="flex w-full max-w-[360px] flex-col gap-6"
    >
      {/* Header */}
      <div>
        <h1 className="text-h3 font-bold text-neutral-950">Welcome back</h1>
        <p className="mt-2 text-sm font-normal text-neutral-400">
          Sign in to your account
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <InputField
          label="Email address"
          name="email"
          type="email"
          placeholder="alex@acme.com"
          value={email}
          onChange={e => setEmail(e.target.value)}
          disabled={loading}
        />

        <InputField
          label="Password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          placeholder="Enter your password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          disabled={loading}
          labelLink={{ text: 'Forgot password?', href: '/forgot-password' }}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="flex items-center text-neutral-400 hover:text-neutral-700"
            >
              {showPassword ? (
                <svg
                  aria-hidden="true"
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg
                  aria-hidden="true"
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          }
        />

        {error && (
          <p
            data-testid="login-error-message"
            className="text-center text-sm text-red-500"
          >
            {error}
          </p>
        )}

        <Button
          type="submit"
          variant="primary"
          fullWidth
          disabled={!formValid || loading}
          loading={loading}
          data-testid="login-submit-button"
        >
          Sign In
        </Button>
      </form>

      {/* Divider */}
      <div className="flex items-center">
        <div className="h-px flex-1 bg-neutral-200" />
        <span className="px-4 text-xs font-normal text-neutral-400">or</span>
        <div className="h-px flex-1 bg-neutral-200" />
      </div>

      {/* SSO button */}
      <Button
        variant="tertiary"
        fullWidth
        disabled
        className="border-[1.5px] rounded-md"
      >
        Continue with SSO
      </Button>

      {/* Footer */}
      <p className="text-center text-caption text-neutral-400">
        Don&apos;t have an account?
        <Link
          href="/create-user"
          className="ml-1 text-caption font-semibold text-neutral-950"
        >
          Create account
        </Link>
      </p>
    </div>
  );
};
