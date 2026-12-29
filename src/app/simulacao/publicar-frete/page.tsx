import { notFound } from 'next/navigation';
import { fixtureModeEnabled } from '../../../../lib/server/fixture-session-http.mjs';
import { fixtureOrigins, fixtureDestinations, vehicles, bodies, loads } from '../../../../lib/server/fixture-freight-search.mjs';
import FixtureFreightPublication from './fixture-freight-publication';
export const dynamic = 'force-dynamic';
export default function FixtureFreightPublicationPage() {
  if (!fixtureModeEnabled(process.env)) notFound();
  return <FixtureFreightPublication options={{
    origins:[...fixtureOrigins],destinations:[...fixtureDestinations],vehicles:[...vehicles],bodies:[...bodies],loads:[...loads]
  }}/>;
}
