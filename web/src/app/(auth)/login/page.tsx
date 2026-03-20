'use client';

import type { Metadata } from 'next';
import { LoginForm } from '@/components/organisms/LoginForm';

export const metadata: Metadata = {
  title: 'Sign In | SpecRun',
};

const LoginPage = () => <LoginForm />;

export default LoginPage;
