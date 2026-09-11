'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { useRouter } from '@/i18n/navigation';
import { apiRequest } from '@/lib/admin-client';
import { loginSchema } from '@/lib/validation/auth.schema';

import type { LoginInput } from '@/lib/validation/auth.schema';

/**
 * `useSearchParams` (for the `?next=` redirect) opts this out of prerendering,
 * so the boundary is kept here rather than leaving it to the page.
 */
export function LoginForm() {
  return (
    <Suspense fallback={<div className="h-64" />}>
      <LoginFormFields />
    </Suspense>
  );
}

function LoginFormFields() {
  const t = useTranslations('admin');
  const te = useTranslations('errors');
  const router = useRouter();
  const params = useSearchParams();

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values: LoginInput) {
    setSubmitting(true);
    setFormError(null);

    const result = await apiRequest<{ name: string }>('/api/admin/login', {
      method: 'POST',
      body: values,
    });

    if (!result.ok) {
      setFormError(
        result.error === 'invalidCredentials' ? t('invalidCredentials') : te(errorKey(result.error))
      );
      setSubmitting(false);
      return;
    }

    // The middleware reads the cookie, so a full refresh is what lets it see
    // the new session rather than serving the cached signed-out shell.
    const next = params.get('next');
    router.replace(next && next.includes('/admin') ? next : '/admin');
    router.refresh();
  }

  return (
    <form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit(onSubmit)}>
      {formError ? (
        <p
          className="rounded-md border border-maroon-border bg-maroon-subtle px-3 py-2 text-sm font-medium text-maroon"
          role="alert"
        >
          {formError}
        </p>
      ) : null}

      <Field error={errors.email ? te('invalidEmail') : undefined} label={t('email')} required>
        {(props) => (
          <Input autoComplete="username" type="email" {...props} {...register('email')} />
        )}
      </Field>

      <Field error={errors.password ? te('required') : undefined} label={t('password')} required>
        {(props) => (
          <Input autoComplete="current-password" type="password" {...props} {...register('password')} />
        )}
      </Field>

      <Button block disabled={submitting} size="lg" type="submit">
        {submitting ? t('signingIn') : t('signIn')}
      </Button>
    </form>
  );
}

function errorKey(key: string) {
  return key === 'rateLimited' ? 'rateLimited' : 'generic';
}
