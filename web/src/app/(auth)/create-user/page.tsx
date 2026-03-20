'use client';

import type { Metadata } from 'next';
import { CreateUserForm } from '@/components/organisms/CreateUserForm';

export const metadata: Metadata = {
  title: 'Create Account | SpecRun',
};

const CreateUserPage = () => <CreateUserForm />;

export default CreateUserPage;
