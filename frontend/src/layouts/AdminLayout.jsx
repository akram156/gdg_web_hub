import AppShell from '../components/layout/AppShell';
import { adminNav } from '../utils/navigation';

export default function AdminLayout() {
  return <AppShell nav={adminNav} />;
}
