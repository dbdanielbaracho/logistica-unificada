import { notFound } from 'next/navigation';
import { fixtureModeEnabled } from '../../../../lib/server/fixture-session-http.mjs';
import FixtureAccount from './fixture-account';

export const dynamic = 'force-dynamic';

export default function FixtureAccountPage() {
  if (!fixtureModeEnabled(process.env)) notFound();
  return <FixtureAccount />;
}
