import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { getMyTransactions } from '../../services/transactionService';
import { formatDate } from '../../lib/date';
import { profileUpdateSchema, type ProfileUpdateValues } from '../../lib/schemas';
import { getErrorMessage } from '../../lib/api';
import { Button } from '../../components/ui/Button';

export function ProfilePage() {
  const { profile, updateProfile } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState<{ total: number; active: number } | null>(
    null
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileUpdateValues>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      fullName: profile?.full_name ?? '',
      studentNumber: profile?.student_number ?? '',
    },
  });

  useEffect(() => {
    if (!profile) return;
    reset({
      fullName: profile.full_name,
      studentNumber: profile.student_number ?? '',
    });

    Promise.all([
      getMyTransactions(profile.id, { status: 'all', pageSize: 1 }),
      getMyTransactions(profile.id, { status: 'active', pageSize: 1 }),
    ])
      .then(([allRes, activeRes]) => {
        setStats({ total: allRes.total, active: activeRes.total });
      })
      .catch(() => {
        setStats(null);
      });
  }, [profile, reset]);

  const onSubmit = async (values: ProfileUpdateValues) => {
    try {
      const updated = await updateProfile({
        fullName: values.fullName,
        studentNumber: values.studentNumber,
      });
      reset({
        fullName: updated.full_name,
        studentNumber: updated.student_number ?? '',
      });
      toast.success('Profile updated', 'Your profile details have been saved.');
    } catch (err) {
      toast.error('Update failed', getErrorMessage(err));
    }
  };

  if (!profile) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="border-b border-[#B68ADB]/40 pb-4">
        <h1 className="font-editorial text-3xl font-semibold text-[#30243F] sm:text-4xl">
          Member Profile
        </h1>
      </header>

      <div className="grid gap-6 md:grid-cols-[1fr_240px]">
        <section className="rounded-xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-6">
          <div className="flex items-center gap-3">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#30243F] text-[#F0CDEB]"
              aria-hidden="true"
            >
              <UserCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#30243F]">
                {profile.full_name}
              </h2>
              <p className="text-xs text-[#62427F]">{profile.email}</p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              void handleSubmit(onSubmit)(e);
            }}
            noValidate
            className="mt-6 space-y-4 border-t border-[#B68ADB]/30 pt-5"
          >
            <div>
              <label
                htmlFor="profile-fullname"
                className="block text-sm font-semibold text-[#30243F]"
              >
                Full Name
              </label>
              <input
                id="profile-fullname"
                type="text"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2.5 text-sm text-[#30243F]"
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
                htmlFor="profile-student-no"
                className="block text-sm font-semibold text-[#30243F]"
              >
                Student Number
              </label>
              <input
                id="profile-student-no"
                type="text"
                placeholder="e.g. STD-2026-001"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2.5 font-mono text-sm text-[#30243F]"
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
                htmlFor="profile-email"
                className="block text-sm font-semibold text-[#30243F]"
              >
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                value={profile.email}
                disabled
                className="mt-1.5 min-h-11 w-full cursor-not-allowed rounded-lg border border-[#B68ADB]/40 bg-[#EBDCF7]/70 px-3.5 py-2.5 text-sm text-[#62427F]"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              loading={isSubmitting}
              disabled={!isDirty}
              icon={<Save className="h-4 w-4" />}
            >
              Save Profile Changes
            </Button>
          </form>
        </section>

        <aside className="dark-panel space-y-4 rounded-xl border border-[#9065BB]/45 bg-[#30243F] p-5 text-[#F6EAFB]">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#C69BE8]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Membership Card</span>
          </div>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-[#C69BE8]">Student Number</dt>
              <dd className="mt-0.5 font-mono text-xs text-[#FCF7FD]">
                {profile.student_number || 'Unassigned'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#C69BE8]">Assigned Role</dt>
              <dd className="mt-0.5 font-semibold capitalize text-[#F0CDEB]">
                {profile.role}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#C69BE8]">Member Since</dt>
              <dd className="mt-0.5 tabular-nums">
                {formatDate(profile.created_at)}
              </dd>
            </div>
            {stats ? (
              <>
                <div>
                  <dt className="text-xs text-[#C69BE8]">Active Loans / Requests</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums">
                    {stats.active}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#C69BE8]">Lifetime Transactions</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums">
                    {stats.total}
                  </dd>
                </div>
              </>
            ) : null}
          </dl>
        </aside>
      </div>
    </div>
  );
}
