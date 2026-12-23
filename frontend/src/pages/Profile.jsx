import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { memberService } from '../services/memberService';
import { authService } from '../services/authService';
import { profileSchema, changePasswordSchema } from '../validations/auth';
import { getErrorMessage } from '../utils/errors';
import { capitalize, formatDate, fullName } from '../utils/format';
import Card from '../components/common/Card';
import Avatar from '../components/common/Avatar';
import Badge, { roleTone, statusTone } from '../components/common/Badge';
import Button from '../components/common/Button';
import { Input } from '../components/common/Field';
import ErrorMessage from '../components/common/ErrorMessage';
import PageHeader from '../components/common/PageHeader';

function ProfileForm() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting, isDirty }, reset } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: user.firstName, lastName: user.lastName, profilePicture: user.profilePicture || '' },
  });

  const onSubmit = async (values) => {
    setError('');
    try {
      const updated = await memberService.update(user.id, { ...values, profilePicture: values.profilePicture || null });
      setUser(updated);
      reset({ firstName: updated.firstName, lastName: updated.lastName, profilePicture: updated.profilePicture || '' });
      toast.success('Profile updated.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold">Profile</h2>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 space-y-4">
        <ErrorMessage message={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="First name" error={errors.firstName?.message} {...register('firstName')} />
          <Input label="Last name" error={errors.lastName?.message} {...register('lastName')} />
        </div>
        <Input label="Profile picture link" placeholder="https://…" hint="Link to an image hosted over https. File uploads are not available yet." error={errors.profilePicture?.message} {...register('profilePicture')} />
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>Save changes</Button>
      </form>
    </Card>
  );
}

function PasswordForm() {
  const { replaceSession } = useAuth();
  const toast = useToast();
  const [error, setError] = useState('');
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(changePasswordSchema) });

  const onSubmit = async ({ currentPassword, newPassword }) => {
    setError('');
    try {
      const { user, token } = await authService.changePassword({ currentPassword, newPassword });
      replaceSession(user, token);
      reset();
      toast.success('Password updated. Other devices were signed out.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold">Change password</h2>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 space-y-4">
        <ErrorMessage message={error} />
        <Input label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="New password" type="password" autoComplete="new-password" error={errors.newPassword?.message} {...register('newPassword')} />
          <Input label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        </div>
        <Button type="submit" loading={isSubmitting}>Update password</Button>
      </form>
    </Card>
  );
}

export default function Profile() {
  const { user } = useAuth();
  return (
    <>
      <PageHeader title="Profile" description="Your account details and security." />
      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <Card className="h-fit p-5">
          <div className="flex items-center gap-4">
            <Avatar user={user} size="lg" />
            <div className="min-w-0">
              <p className="truncate font-semibold">{fullName(user)}</p>
              <p className="truncate text-sm text-muted">{user.email}</p>
            </div>
          </div>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between"><dt className="text-muted">Role</dt><dd><Badge tone={roleTone[user.role]}>{capitalize(user.role)}</Badge></dd></div>
            <div className="flex items-center justify-between"><dt className="text-muted">Status</dt><dd><Badge tone={statusTone[user.status]}>{capitalize(user.status)}</Badge></dd></div>
            <div className="flex items-center justify-between"><dt className="text-muted">Level</dt><dd>{capitalize(user.learningLevel)}</dd></div>
            <div className="flex items-center justify-between"><dt className="text-muted">Joined</dt><dd>{formatDate(user.joinedAt)}</dd></div>
          </dl>
        </Card>
        <div className="space-y-6">
          <ProfileForm />
          <PasswordForm />
        </div>
      </div>
    </>
  );
}
