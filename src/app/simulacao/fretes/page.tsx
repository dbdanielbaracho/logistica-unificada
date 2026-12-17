import { notFound } from 'next/navigation';
import { fixtureModeEnabled } from '../../../../lib/server/fixture-session-http.mjs';
import { fixtureOrigins, fixtureDestinations, vehicles, bodies, loads } from '../../../../lib/server/fixture-freight-search.mjs';
import FixtureFreightSearch from './fixture-freight-search';
export const dynamic = 'force-dynamic';
export default function FixtureFreightsPage() {
  if (!fixtureModeEnabled(process.env)) notFound();
  return <FixtureFreightSearch options={{
    origins:[...fixtureOrigins],destinations:[...fixtureDestinations],vehicles:[...vehicles],bodies:[...bodies],loads:[...loads]
  }}/>;
}
