import { Navigate, useParams } from 'react-router-dom';

export default function JoinQuiz() {
  const { code } = useParams();
  return <Navigate to={`/quizzes/session/${code}`} replace />;
}
