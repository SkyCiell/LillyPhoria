import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { registerSchema, type RegisterFormValues } from '../../lib/schemas';
import { getErrorMessage } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { MySqlSetupNotice } from '../../components/ui/StateViews';

export function RegisterPage() {
  const { isConfigured, setupMessage, register: registerAccount } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      studentNumber: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  if (!isConfigured) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#EBDCF7] p-6">
        <MySqlSetupNotice diagnosticMessage={setupMessage} />
      </div>
    );
  }

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);

    try {
      const profile = await registerAccount({
        fullName: values.fullName,
        studentNumber: values.studentNumber,
        email: values.email,
        password: values.password,
      });

      toast.success(
        'Account registered',
        `Welcome to LillyPhoria, ${profile.full_name}.`
      );
      navigate('/student', { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to register student account.');
      setServerError(msg);
      toast.error('Registration failed', msg);
    }
  };

  return (
    <AuthLayout
      title="Student Registration"
      subtitle="Register a student library account to browse holdings and request loans."
    >
      <form
        onSubmit={(e) => {
          void handleSubmit(onSubmit)(e);
        }}
        noValidate
        className="space-y-4"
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
            htmlFor="register-name"
            className="block text-sm font-semibold text-[#30243F]"
          >
            Full Name
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            aria-invalid={Boolean(errors.fullName)}
            className="mt-1.5 block min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2.5 text-sm text-[#30243F] placeholder:text-[#62427F]/60 focus:border-[#62427F]"
            {...register('fullName')}
          />
          {errors.fullName ? (
            <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
              {errors.fullName.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="register-student-no"
            className="block text-sm font-semibold text-[#30243F]"
          >
            Student Number (Optional)
          </label>
          <input
            id="register-student-no"
            type="text"
            placeholder="e.g. STD-2026-014"
            aria-invalid={Boolean(errors.studentNumber)}
            className="mt-1.5 block min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2.5 font-mono text-sm text-[#30243F] placeholder:text-[#62427F]/60 focus:border-[#62427F]"
            {...register('studentNumber')}
          />
          {errors.studentNumber ? (
            <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
              {errors.studentNumber.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block text-sm font-semibold text-[#30243F]"
          >
            Email Address
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="student@school.sch.id"
            aria-invalid={Boolean(errors.email)}
            className="mt-1.5 block min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2.5 text-sm text-[#30243F] placeholder:text-[#62427F]/60 focus:border-[#62427F]"
            {...register('email')}
          />
          {errors.email ? (
            <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="block text-sm font-semibold text-[#30243F]"
          >
            Password
          </label>
          <div className="relative mt-1.5">
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 8 characters with letters and numbers"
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
            <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="register-confirm"
            className="block text-sm font-semibold text-[#30243F]"
          >
            Confirm Password
          </label>
          <div className="relative mt-1.5">
            <input
              id="register-confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              aria-invalid={Boolean(errors.confirmPassword)}
              className="block min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] py-2.5 pr-12 pl-3.5 text-sm text-[#30243F] placeholder:text-[#62427F]/60 focus:border-[#62427F]"
              {...register('confirmPassword')}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={
                showConfirm ? 'Hide confirm password' : 'Show confirm password'
              }
              className="absolute top-0.5 right-1 flex h-10 w-10 items-center justify-center rounded-md text-[#62427F] hover:bg-[#EBDCF7]"
            >
              {showConfirm ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.confirmPassword ? (
            <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
              {errors.confirmPassword.message}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          variant="primary"
          loading={isSubmitting}
          icon={<UserPlus className="h-4 w-4" />}
          className="w-full"
        >
          Register Student Account
        </Button>

        <p className="pt-2 text-center text-sm text-[#62427F]">
          Already registered?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#30243F] underline decoration-[#9065BB] underline-offset-4 hover:text-[#62427F]"
          >
            Sign in here
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
