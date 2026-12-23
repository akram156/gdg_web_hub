import { Hammer } from 'lucide-react';
import Card from '../components/common/Card';
import EmptyState from '../components/common/EmptyState';
import PageHeader from '../components/common/PageHeader';

export default function ComingSoon({ title, phase, description }) {
  return (
    <>
      <PageHeader title={title} />
      <Card>
        <EmptyState
          icon={Hammer}
          title={`${title} is not built yet`}
          description={description || `This module is planned for Phase ${phase} of the platform build.`}
        />
      </Card>
    </>
  );
}
