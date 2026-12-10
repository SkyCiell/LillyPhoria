import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Eye, EyeOff, LogIn } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { loginSchema, type LoginFormValues } from '../../lib/schemas';
import { getErrorMessage } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { MySqlSetupNotice } from '../../components/ui/StateViews';

export function LoginPage() {
  const { isConfigured, setupMessage, signIn } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (!isConfigured) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#EBDCF7] p-6">
        <MySqlSetupNotice diagnosticMessage={setupMessage} />
      </div>
    );
  }

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const profile = await signIn(values.email, values.password);
      toast.success('Welcome back', `Signed in as ${profile.full_name}.`);
      navigate(profile.role === 'admin' ? '/admin' : '/student', {
        replace: true,
      });
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid email or password.');
      setServerError(msg);
      toast.error('Sign in failed', msg);
    }
  };

  return (
    <AuthLayout
      title="Member Sign In"
      subtitle="Enter your school library credentials to access the catalog and circulation desk."
    >
      <form
        onSubmit={(e) => {
          void handleSubmit(onSubmit)(e);
        }}
        noValidate
        className="space-y-5"
      >
        {serverError ? (
          <div
            role="alert"
            className="rounded-lg border border-[#8F1D3A]/35 bg-[#FCE7EC] px-4 py-3 text-sm text-[#8F1D3A]"
          >
            {serverError}
          </div>
        ) : null}

        <div>
          <label
            htmlFor="login-email"
            className="block text-sm font-semibold text-[#30243F]"
          >
            Email Address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="email@school.sch.id"
            aria-invalid={Boolean(errors.email)}
            className="mt-1.5 block min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2.5 text-sm text-[#30243F] placeholder:text-[#62427F]/60 focus:border-[#62427F]"
            {...register('email')}
          />
          {errors.email ? (
            <p className="mt-1.5 text-xs font-medium text-[#8F1D3A]">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-sm font-semibold text-[#30243F]"
          >
            Password
          </label>
          <div className="relative mt-1.5">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={Boolean(errors.password)}
              className="block min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] py-2.5 pr-12 pl-3.5 text-sm text-[#30243F] placeholder:text-[#62427F]/60 focus:border-[#62427F]"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute top-0.5 right-1 flex h-10 w-10 items-center justify-center rounded-md text-[#62427F] hover:bg-[#EBDCF7]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password ? (
            <p className="mt-1.5 text-xs font-medium text-[#8F1D3A]">
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          variant="primary"
          loading={isSubmitting}
          icon={<LogIn className="h-4 w-4" />}
          className="w-full"
        >
          Sign In to Library
        </Button>

        <div className="space-y-3 pt-1">
          <p className="text-center text-sm text-[#62427F]">
            New student member?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#30243F] underline decoration-[#9065BB] underline-offset-4 hover:text-[#62427F]"
            >
              Create a student account
            </Link>
          </p>

          <Link
            to="/"
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#9884B7]/55 bg-[#F7EAF7] px-4 py-2 text-sm font-medium text-[#303242] transition-colors hover:bg-[#E6C5E6]/65"
          >
            <ArrowLeft className="h-4 w-4 text-[#595279]" aria-hidden="true" />
            <span>Back to Landing</span>
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
