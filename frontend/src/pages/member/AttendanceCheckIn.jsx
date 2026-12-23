import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { checkInAttendance } from '../../services/attendanceService';

export default function AttendanceCheckIn() {
  const { code } = useParams(); const [result, setResult] = useState(null); const [error, setError] = useState('');
  useEffect(() => { checkInAttendance(code).then(setResult).catch((e) => setError(e.response?.data?.error?.message || 'Could not check in.')); }, [code]);
  return <><PageHeader title="Course attendance" description="Your scan is recorded for this course week." /><Card className="p-6">{!result && !error ? <Spinner label="Recording attendance" /> : error ? <p role="alert" className="text-sm text-danger">{error}</p> : <div className="flex items-center gap-3"><CheckCircle2 className="h-8 w-8 text-ok" /><div><h2 className="font-semibold">You’re marked present</h2><p className="mt-1 text-sm text-muted">Your course attendance has been recorded.</p></div></div>}</Card></>;
}
