import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import Card from '../../components/common/Card';
import EmptyState from '../../components/common/EmptyState';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { listCourses } from '../../services/courseService';

export default function Courses() {
  const [courses, setCourses] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { listCourses().then(setCourses).catch(() => setError('Could not load courses. Please try again.')); }, []);
  return <>
    <PageHeader title="Courses" description="Learn at your own pace and track your progress." />
    {error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}
    {!courses ? <Spinner label="Loading courses" /> : courses.length === 0 ? <Card><EmptyState icon={BookOpen} title="No courses published yet" description="Published courses will appear here when they are ready." /></Card> :
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{courses.map((course) => <Card key={course.id} className="overflow-hidden">
        {course.thumbnail ? <img src={course.thumbnail} alt="" className="h-44 w-full object-cover" /> : <div className="flex h-36 items-center justify-center bg-brand-soft text-brand"><BookOpen className="h-10 w-10" /></div>}
        <div className="p-5"><div className="flex items-center justify-between gap-3"><span className="rounded-full bg-sunken px-2.5 py-1 text-xs capitalize">{course.level}</span>{course.enrolled && <span className="flex items-center gap-1 text-xs text-ok"><CheckCircle2 className="h-4 w-4" /> Enrolled</span>}</div>
          <h2 className="mt-3 text-lg font-semibold">{course.title}</h2><p className="mt-2 line-clamp-3 min-h-14 text-sm text-muted">{course.description}</p>
          <div className="mt-4 flex items-center justify-between text-xs text-muted"><span>{course.lessonCount} lessons</span>{course.enrolled && <span>{course.completedLessons}/{course.lessonCount} complete</span>}</div>
          <Link to={`/courses/${course.id}`} className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-lg bg-brand px-4 text-sm font-medium text-brand-ink hover:opacity-90">{course.enrolled ? 'Continue learning' : 'View course'}</Link>
        </div>
      </Card>)}</div>}
  </>;
}
