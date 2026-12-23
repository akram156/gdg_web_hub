import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Modal from '../common/Modal';
import Button from '../common/Button';
import ErrorMessage from '../common/ErrorMessage';
import { Checkbox, Input, Select } from '../common/Field';
import { createMemberSchema, editMemberSchema } from '../../validations/member';
import { memberService } from '../../services/memberService';
import { listCourses } from '../../services/courseService';
import { getErrorMessage } from '../../utils/errors';

const blank = { firstName: '', lastName: '', email: '', password: '', role: 'member', status: 'active', learningLevel: 'beginner', canPublishChallenges: false, mentorCourses: [] };

export default function MemberFormModal({ open, member, isSelf, onClose, onSaved }) {
  const editing = Boolean(member);
  const [error, setError] = useState('');
  const [courses, setCourses] = useState([]);
  const [courseLoadError, setCourseLoadError] = useState('');
  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(editing ? editMemberSchema : createMemberSchema),
    defaultValues: blank,
  });
  const role = watch('role');

  useEffect(() => {
    if (!open) return;
    setError('');
    setCourseLoadError('');
    listCourses().then(setCourses).catch(() => setCourseLoadError('Could not load course assignments.'));
    reset(
      member
        ? { ...blank, ...member, password: '', mentorCourses: (member.mentorCourses || []).map(String), canPublishChallenges: Boolean(member.mentorPermissions?.canPublishChallenges) }
        : blank
    );
  }, [open, member, reset]);

  const onSubmit = async ({ canPublishChallenges, mentorCourses, password, ...values }) => {
    setError('');
    try {
      const body = { ...values, mentorCourses: values.role === 'mentor' ? mentorCourses : [], mentorPermissions: { canPublishChallenges } };
      const saved = editing
        ? await memberService.update(member.id, { firstName: body.firstName, lastName: body.lastName, email: body.email, role: body.role, status: body.status, learningLevel: body.learningLevel, mentorPermissions: body.mentorPermissions, mentorCourses: body.mentorCourses })
        : await memberService.create({ ...body, password });
      onSaved(saved, editing);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const formId = 'member-form';
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit member' : 'Add member'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
          <Button type="submit" form={formId} loading={isSubmitting}>{editing ? 'Save changes' : 'Add member'}</Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <ErrorMessage message={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="First name" error={errors.firstName?.message} {...register('firstName')} />
          <Input label="Last name" error={errors.lastName?.message} {...register('lastName')} />
        </div>
        <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
        {!editing && (
          <Input label="Initial password" type="password" autoComplete="new-password" hint="Share it with the member securely. They can change it from their profile." error={errors.password?.message} {...register('password')} />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Role" disabled={isSelf} hint={isSelf ? 'You cannot change your own role.' : undefined} error={errors.role?.message} {...register('role')}>
            <option value="member">Member</option>
            <option value="mentor">Mentor</option>
            <option value="admin">Admin</option>
          </Select>
          <Select label="Status" disabled={isSelf} hint={isSelf ? 'You cannot deactivate yourself.' : undefined} error={errors.status?.message} {...register('status')}>
            <option value="active">Active</option>
            <option value="pending">Pending approval</option>
            <option value="deactivated">Deactivated</option>
          </Select>
        </div>
        <Select label="Learning level" error={errors.learningLevel?.message} {...register('learningLevel')}>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </Select>
        {role === 'mentor' && <>
          <Select label="Assigned courses" multiple size={Math.min(Math.max(courses.length, 3), 6)} aria-invalid={Boolean(errors.mentorCourses)} {...register('mentorCourses')}>
            {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
          </Select>
          <p className="text-xs text-muted">Select one or more courses. This mentor will only manage the courses selected here.{errors.mentorCourses?.message && <span className="ml-1 text-danger">{errors.mentorCourses.message}</span>}</p>
          {courseLoadError && <p role="alert" className="text-xs text-danger">{courseLoadError}</p>}
          {!courses.length && !courseLoadError && <p className="text-xs text-muted">Create a course before assigning a mentor.</p>}
          <Checkbox label="Can publish weekly challenges" {...register('canPublishChallenges')} />
        </>}
      </form>
    </Modal>
  );
}
