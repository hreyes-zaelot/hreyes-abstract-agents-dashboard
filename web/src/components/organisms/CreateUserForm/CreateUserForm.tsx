'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { AuthResponse } from '@/api/auth';
import { register } from '@/api/auth';
import { Button } from '@/components/atoms/Button';
import { InputField } from '@/components/molecules/InputField';
import { useAuthStore } from '@/store/auth';

const isEmailValid = (email: string): boolean => {
  const atIndex = email.indexOf('@');
  if (atIndex < 1) return false;
  const domain = email.slice(atIndex + 1);
  return domain.includes('.');
};

export const CreateUserForm = () => {
  const router = useRouter();
  const setAuth = useAuthStore(state => state.setAuth);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  const registerMutation = useMutation<
    AuthResponse,
    Error,
    { name: string; email: string; password: string }
  >({
    mutationFn: async payload => {
      const res = await register(payload);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Registration failed');
      }
      return res.data;
    },
    onSuccess: data => {
      setAuth(data.access_token, data.refresh_token, data.user);
      router.push('/specs');
    },
  });

  const nameValid = name.length >= 2;
  const emailValid = isEmailValid(email);
  const passwordValid = password.length >= 8;
  const formValid = nameValid && emailValid && passwordValid;
  const isPending = registerMutation.isPending;
  const formError = registerMutation.isError
    ? (registerMutation.error?.message ?? 'Registration failed')
    : null;

  const nameError =
    nameTouched && !nameValid ? 'Name must be at least 2 characters' : null;
  const passwordError =
    passwordTouched && !passwordValid
      ? 'Password must be at least 8 characters'
      : null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formValid || isPending) return;
    registerMutation.mutate({ name, email, password });
  };

  return (
    <div
      data-testid="create-user-form"
      className="flex w-full max-w-[360px] flex-col gap-6"
    >
      {/* Header */}
      <div>
        <h1 className="text-h3 font-bold text-neutral-950">Create account</h1>
        <p className="mt-2 text-sm font-normal text-neutral-400">
          Set up your SpecRun account
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <InputField
          label="Name"
          name="name"
          placeholder="Jane Smith"
          value={name}
          onChange={e => setName(e.target.value)}
          onBlur={() => setNameTouched(true)}
          disabled={isPending}
          error={nameError}
        />

        <InputField
          label="Email address"
          name="email"
          type="email"
          placeholder="alex@acme.com"
          value={email}
          onChange={e => setEmail(e.target.value)}
          disabled={isPending}
        />

        <InputField
          label="Password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          placeholder="At least 8 characters"
          value={password}
          onChange={e => setPassword(e.target.value)}
          onBlur={() => setPasswordTouched(true)}
          disabled={isPending}
          error={passwordError}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="flex items-center text-neutral-400 transition-colors duration-fast ease-out-quart hover:text-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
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

        {/* Error banner — animated height using grid-template-rows */}
        <div
          className="grid transition-[grid-template-rows] duration-fast ease-out-quart"
          style={{ gridTemplateRows: formError ? '1fr' : '0fr' }}
        >
          <div className="overflow-hidden">
            <p
              data-testid="create-user-error-message"
              className={`text-center text-sm text-red-500 transition-opacity duration-fast ease-out-quart ${formError ? 'opacity-100' : 'opacity-0'}`}
            >
              {formError}
            </p>
          </div>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            fullWidth
            disabled={!formValid || isPending}
            loading={isPending}
            data-testid="create-user-submit-button"
          >
            Create Account
          </Button>
        </div>
      </form>

      {/* Footer */}
      <p className="text-center text-caption text-neutral-400">
        Already have an account?
        <Link
          href="/login"
          className="ml-1 text-caption font-semibold text-neutral-950 transition-colors duration-fast ease-out-quart hover:text-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 rounded-sm"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
};
