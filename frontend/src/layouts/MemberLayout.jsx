import AppShell from '../components/layout/AppShell';
import { memberNav } from '../utils/navigation';

export default function MemberLayout() {
  return <AppShell nav={memberNav} />;
}
