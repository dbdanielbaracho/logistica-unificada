import { notFound } from 'next/navigation';
import { fixtureModeEnabled } from '../../../../lib/server/fixture-session-http.mjs';
import { fixtureOrigins, fixtureDestinations, vehicles, bodies, loads } from '../../../../lib/server/fixture-freight-search.mjs';
import FixtureFreightPublication from './fixture-freight-publication';
export const dynamic = 'force-dynamic';
export default async function FixtureFreightPublicationPage({searchParams}:{searchParams:Promise<{freightId?:string|string[]}>}) {
  if (!fixtureModeEnabled(process.env)) notFound();
  const {freightId}=await searchParams;
  return <FixtureFreightPublication freightId={typeof freightId==='string'?freightId:undefined} options={{
    origins:[...fixtureOrigins],destinations:[...fixtureDestinations],vehicles:[...vehicles],bodies:[...bodies],loads:[...loads]
  }}/>;
}
