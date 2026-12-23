import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheck } from 'lucide-react';
import { authService } from '../../services/authService';
import { forgotSchema } from '../../validations/auth';
import { getErrorMessage } from '../../utils/errors';
import { Input } from '../../components/common/Field';
import Button from '../../components/common/Button';
import ErrorMessage from '../../components/common/ErrorMessage';

export default function ForgotPassword() {
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(forgotSchema) });

  const onSubmit = async (values) => {
    setError('');
    try {
      const result = await authService.forgotPassword(values);
      setMessage(result.message);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (message) {
    return (
      <div className="text-center">
        <MailCheck className="mx-auto h-10 w-10 text-brand" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-semibold">Check your email</h1>
        <p className="mt-2 text-sm text-muted">{message}</p>
        <Link to="/login" className="mt-6 inline-block text-sm font-medium text-brand hover:underline">Back to sign in</Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Reset your password</h1>
      <p className="mt-1 text-sm text-muted">Enter your email and we will send you a link to choose a new password.</p>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
        <ErrorMessage message={error} />
        <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <Button type="submit" className="w-full" loading={isSubmitting}>Send reset link</Button>
      </form>
      <p className="mt-6 text-center text-sm"><Link to="/login" className="text-brand hover:underline">Back to sign in</Link></p>
    </>
  );
}
