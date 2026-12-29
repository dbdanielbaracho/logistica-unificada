import {notFound} from 'next/navigation';
import {fixtureModeEnabled} from '../../../../lib/server/fixture-session-http.mjs';
import FixtureOperations from './fixture-operations';
export const dynamic='force-dynamic';
export default function FixtureOperationsPage() {
  if(!fixtureModeEnabled(process.env))notFound();
  return <FixtureOperations/>;
}
