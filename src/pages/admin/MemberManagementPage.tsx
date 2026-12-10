import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Edit3,
  Eye,
  EyeOff,
  History,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  createMember,
  deleteMember,
  getMemberWithHistory,
  listMembers,
  updateMember,
} from '../../services/memberService';
import { formatDate, getEffectiveStatus, isReturnedLate } from '../../lib/date';
import {
  memberCreateSchema,
  memberEditSchema,
  type MemberCreateValues,
  type MemberEditValues,
} from '../../lib/schemas';
import { getErrorMessage } from '../../lib/api';
import type {
  MemberListItem,
  Profile,
  TransactionWithRelations,
  UserRole,
} from '../../types/database';
import { BookDropdown } from '../../components/ui/BookDropdown';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function MemberManagementPage() {
  const { profile: currentAdmin } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [page, setPage] = useState(1);

  const [members, setMembers] = useState<MemberListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [editingMember, setEditingMember] = useState<MemberListItem | null>(null);
  const [deletingMember, setDeletingMember] = useState<MemberListItem | null>(
    null
  );
  const [deletingBusy, setDeletingBusy] = useState(false);

  const [historyMember, setHistoryMember] = useState<{
    profile: Profile;
    transactions: TransactionWithRelations[];
  } | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const pageSize = 10;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listMembers({
        search: debouncedSearch,
        role: roleFilter,
        page,
        pageSize,
      });
      setMembers(result.data);
      setTotal(result.total);
      setTotalPages(result.totalPages);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch registered members.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, roleFilter, page]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const createForm = useForm<MemberCreateValues>({
    resolver: zodResolver(memberCreateSchema),
    defaultValues: {
      fullName: '',
      studentNumber: '',
      email: '',
      password: '',
      role: 'student',
    },
  });

  const editForm = useForm<MemberEditValues>({
    resolver: zodResolver(memberEditSchema),
    defaultValues: {
      fullName: '',
      studentNumber: '',
      role: 'student',
      isActive: true,
    },
  });

  const openEditModal = (member: MemberListItem) => {
    setEditingMember(member);
    editForm.reset({
      fullName: member.full_name,
      studentNumber: member.student_number ?? '',
      role: member.role,
      isActive: member.is_active,
    });
  };

  const openHistoryModal = async (member: MemberListItem) => {
    setHistoryOpen(true);
    setHistoryLoading(true);
    setHistoryMember(null);
    try {
      const data = await getMemberWithHistory(member.id);
      setHistoryMember(data);
    } catch (err) {
      toast.error('History unavailable', getErrorMessage(err));
      setHistoryOpen(false);
    } finally {
      setHistoryLoading(false);
    }
  };

  const onCreateSubmit = async (values: MemberCreateValues) => {
    try {
      await createMember(values);
      toast.success(
        'Member created',
        `${values.fullName} has been added as a ${values.role}.`
      );
      createForm.reset();
      setCreateOpen(false);
      await loadMembers();
    } catch (err) {
      toast.error('Member creation failed', getErrorMessage(err));
    }
  };

  const onEditSubmit = async (values: MemberEditValues) => {
    if (!editingMember) return;
    try {
      await updateMember({
        userId: editingMember.id,
        fullName: values.fullName,
        studentNumber: values.studentNumber,
        role: values.role,
        isActive: values.isActive,
      });
      toast.success('Member updated', `${values.fullName}'s profile was saved.`);
      setEditingMember(null);
      await loadMembers();
    } catch (err) {
      toast.error('Update failed', getErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingMember) return;
    setDeletingBusy(true);
    try {
      await deleteMember(deletingMember.id);
      toast.success(
        'Member removed',
        `${deletingMember.full_name} has been deleted from the library.`
      );
      setDeletingMember(null);
      await loadMembers();
    } catch (err) {
      toast.error('Cannot delete member', getErrorMessage(err));
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-[#B68ADB]/40 pb-4 sm:flex-row sm:items-end">
        <h1 className="font-editorial text-3xl font-semibold text-[#30243F] sm:text-4xl">
          Member Management
        </h1>

        <Button
          variant="primary"
          icon={<UserPlus className="h-4 w-4" />}
          onClick={() => {
            createForm.reset();
            setCreateOpen(true);
          }}
        >
          Add Member
        </Button>
      </header>

      <section className="grid gap-3 rounded-xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="member-search"
            className="block text-xs font-semibold text-[#30243F]"
          >
            Search Name, Email, or Student Number
          </label>
          <div className="relative mt-1.5">
            <Search
              className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-[#62427F]"
              aria-hidden="true"
            />
            <input
              id="member-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or STD-..."
              className="min-h-11 w-full rounded-lg border border-[#9065BB]/50 bg-[#F6EAFB] py-2 pr-3 pl-9 text-sm text-[#30243F]"
            />
          </div>
        </div>

        <BookDropdown
          id="member-role-filter"
          label="Filter by Role"
          value={roleFilter}
          options={[
            { value: 'all', label: 'All Roles' },
            { value: 'student', label: 'Students Only' },
            { value: 'admin', label: 'Administrators Only' },
          ]}
          onChange={(val) => {
            setRoleFilter(val as 'all' | UserRole);
            setPage(1);
          }}
        />
      </section>

      {loading ? (
        <LoadingState label="Loading member directory..." />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            void loadMembers();
          }}
        />
      ) : members.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No members match your filter"
          description="Try another search query or add a new student member."
          action={
            <Button
              variant="primary"
              icon={<UserPlus className="h-4 w-4" />}
              onClick={() => setCreateOpen(true)}
            >
              Add Member
            </Button>
          }
        />
      ) : (
        <div className="rounded-xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-4 sm:p-5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#B68ADB]/40 text-xs font-semibold uppercase tracking-wider text-[#62427F]">
                  <th className="py-3 pr-4">Member</th>
                  <th className="py-3 pr-4">Student No.</th>
                  <th className="py-3 pr-4">Role &amp; Status</th>
                  <th className="py-3 pr-4">Loans</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B68ADB]/25">
                {members.map((member) => {
                  const isSelf = currentAdmin?.id === member.id;
                  return (
                    <tr key={member.id} className="hover:bg-[#F6EAFB]/75">
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-[#30243F]">
                          {member.full_name}
                          {isSelf ? (
                            <span className="ml-2 text-xs font-medium text-[#62427F]">
                              (You)
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-[#62427F]">{member.email}</p>
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-[#49345F]">
                        {member.student_number || 'N/A'}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-block rounded-md border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                              member.role === 'admin'
                                ? 'border-[#9065BB]/45 bg-[#30243F] text-[#F0CDEB]'
                                : 'border-[#9065BB]/35 bg-[#EBDCF7] text-[#49345F]'
                            }`}
                          >
                            {member.role}
                          </span>
                          {!member.is_active ? (
                            <span className="rounded-md border border-[#8F1D3A]/30 bg-[#FCE7EC] px-2 py-0.5 text-xs font-semibold text-[#8F1D3A]">
                              Inactive
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#49345F] tabular-nums">
                        {member.activeLoansCount} active ({member.totalTransactionsCount}{' '}
                        total)
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<History className="h-3.5 w-3.5" />}
                            onClick={() => {
                              void openHistoryModal(member);
                            }}
                          >
                            History
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            icon={<Edit3 className="h-3.5 w-3.5" />}
                            onClick={() => openEditModal(member)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={isSelf}
                            icon={<Trash2 className="h-3.5 w-3.5" />}
                            onClick={() => setDeletingMember(member)}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4">
            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={total}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Library Member"
        description="Provision a MySQL member account and assign a library role."
        disableClose={createForm.formState.isSubmitting}
      >
        <form
          onSubmit={(e) => {
            void createForm.handleSubmit(onCreateSubmit)(e);
          }}
          noValidate
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="create-member-name"
              className="block text-sm font-semibold text-[#30243F]"
            >
              Full Name *
            </label>
            <input
              id="create-member-name"
              type="text"
              placeholder="Student or librarian name"
              className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 text-sm text-[#30243F]"
              {...createForm.register('fullName')}
            />
            {createForm.formState.errors.fullName ? (
              <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                {createForm.formState.errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="create-member-student-no"
              className="block text-sm font-semibold text-[#30243F]"
            >
              Student / Member Number
            </label>
            <input
              id="create-member-student-no"
              type="text"
              placeholder="e.g. STD-2026-015"
              className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 font-mono text-sm text-[#30243F]"
              {...createForm.register('studentNumber')}
            />
          </div>

          <div>
            <label
              htmlFor="create-member-email"
              className="block text-sm font-semibold text-[#30243F]"
            >
              Email Address *
            </label>
            <input
              id="create-member-email"
              type="email"
              placeholder="member@school.sch.id"
              className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 text-sm text-[#30243F]"
              {...createForm.register('email')}
            />
            {createForm.formState.errors.email ? (
              <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                {createForm.formState.errors.email.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="create-member-password"
              className="block text-sm font-semibold text-[#30243F]"
            >
              Temporary Password *
            </label>
            <div className="relative mt-1.5">
              <input
                id="create-member-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Min. 8 chars with letters and digits"
                className="min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] py-2 pr-12 pl-3.5 text-sm text-[#30243F]"
                {...createForm.register('password')}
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
            {createForm.formState.errors.password ? (
              <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                {createForm.formState.errors.password.message}
              </p>
            ) : null}
          </div>

          <BookDropdown
            id="create-member-role"
            label="Assigned Role *"
            value={createForm.watch('role')}
            options={[
              { value: 'student', label: 'Student' },
              { value: 'admin', label: 'Administrator' },
            ]}
            onChange={(val) =>
              createForm.setValue('role', val as UserRole, {
                shouldValidate: true,
              })
            }
          />

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => setCreateOpen(false)}
              disabled={createForm.formState.isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={createForm.formState.isSubmitting}
            >
              Create Member Account
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        title="Edit Member Information"
        description={editingMember?.email}
        disableClose={editForm.formState.isSubmitting}
      >
        <form
          onSubmit={(e) => {
            void editForm.handleSubmit(onEditSubmit)(e);
          }}
          noValidate
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="edit-member-name"
              className="block text-sm font-semibold text-[#30243F]"
            >
              Full Name *
            </label>
            <input
              id="edit-member-name"
              type="text"
              className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 text-sm text-[#30243F]"
              {...editForm.register('fullName')}
            />
            {editForm.formState.errors.fullName ? (
              <p className="mt-1 text-xs font-medium text-[#8F1D3A]">
                {editForm.formState.errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="edit-member-student-no"
              className="block text-sm font-semibold text-[#30243F]"
            >
              Student / Member Number
            </label>
            <input
              id="edit-member-student-no"
              type="text"
              className="mt-1.5 min-h-11 w-full rounded-lg border border-[#9065BB]/55 bg-[#F6EAFB] px-3.5 py-2 font-mono text-sm text-[#30243F]"
              {...editForm.register('studentNumber')}
            />
          </div>

          <BookDropdown
            id="edit-member-role"
            label="Role *"
            value={editForm.watch('role')}
            disabled={editingMember?.id === currentAdmin?.id}
            options={[
              { value: 'student', label: 'Student' },
              { value: 'admin', label: 'Administrator' },
            ]}
            onChange={(val) =>
              editForm.setValue('role', val as UserRole, {
                shouldValidate: true,
              })
            }
          />

          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-[#9065BB]/40 bg-[#F6EAFB] px-3.5 py-2 text-sm text-[#30243F]">
            <input
              type="checkbox"
              disabled={editingMember?.id === currentAdmin?.id}
              className="h-4 w-4 accent-[#62427F]"
              {...editForm.register('isActive')}
            />
            <span>Active Library Account</span>
          </label>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => setEditingMember(null)}
              disabled={editForm.formState.isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={editForm.formState.isSubmitting}
            >
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={
          historyMember
            ? `${historyMember.profile.full_name}: Borrowing Ledger`
            : 'Member Borrowing History'
        }
        description={historyMember?.profile.email}
        maxWidthClass="max-w-3xl"
      >
        {historyLoading ? (
          <LoadingState label="Loading member circulation history..." />
        ) : !historyMember || historyMember.transactions.length === 0 ? (
          <EmptyState
            title="No borrowing records yet"
            description="This member has not requested or borrowed any books."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#B68ADB]/40 font-semibold uppercase tracking-wider text-[#62427F]">
                  <th className="py-2.5 pr-3">Book</th>
                  <th className="py-2.5 pr-3">Borrowed</th>
                  <th className="py-2.5 pr-3">Due</th>
                  <th className="py-2.5 pr-3">Returned</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B68ADB]/25">
                {historyMember.transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-[#30243F]">
                        {tx.book?.title ?? 'Book'}
                      </p>
                      <p className="text-[11px] text-[#62427F]">
                        {tx.book?.type_name}
                      </p>
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">
                      {formatDate(tx.borrowing_date)}
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">
                      {formatDate(tx.due_date)}
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">
                      {tx.return_date ? formatDate(tx.return_date) : 'Pending'}
                    </td>
                    <td className="py-2.5">
                      <StatusBadge
                        status={getEffectiveStatus(tx)}
                        returnedLate={isReturnedLate(tx)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingMember)}
        onClose={() => setDeletingMember(null)}
        onConfirm={handleConfirmDelete}
        loading={deletingBusy}
        variant="danger"
        title="Delete Library Member"
        message={`Permanently delete ${deletingMember?.full_name ?? 'this member'} (${deletingMember?.email ?? ''})? Members with borrowing history cannot be deleted and should be deactivated via Edit instead.`}
        confirmLabel="Delete Member"
      />
    </div>
  );
}
