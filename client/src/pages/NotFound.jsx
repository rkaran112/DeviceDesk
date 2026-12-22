import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { EmptyState } from '../components/States.jsx';

export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" />
      <EmptyState title="This page does not exist" message="The address may be wrong, or the page may have moved.">
        <Link to="/" className="font-medium text-indigo-700 hover:underline">Go to the dashboard</Link>
      </EmptyState>
    </>
  );
}
