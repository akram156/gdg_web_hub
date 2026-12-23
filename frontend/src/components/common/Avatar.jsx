import { initials } from '../../utils/format';

export default function Avatar({ user, size = 'md' }) {
  const dim = size === 'lg' ? 'h-14 w-14 text-lg' : size === 'sm' ? 'h-8 w-8 text-xs' : 'h-9 w-9 text-sm';
  if (user?.profilePicture) {
    return <img src={user.profilePicture} alt="" referrerPolicy="no-referrer" className={`${dim} shrink-0 rounded-full object-cover`} />;
  }
  return (
    <span aria-hidden="true" className={`${dim} grid shrink-0 place-items-center rounded-full bg-brand-soft font-semibold text-brand`}>
      {initials(user)}
    </span>
  );
}
