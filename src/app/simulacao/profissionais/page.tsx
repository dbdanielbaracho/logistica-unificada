import { notFound } from 'next/navigation';
import { fixtureModeEnabled } from '../../../../lib/server/fixture-session-http.mjs';
import FixtureProfessionals from './fixture-professionals';

export const dynamic = 'force-dynamic';
export default async function FixtureProfessionalsPage({searchParams}:{searchParams:Promise<{area?:string|string[]}>}) {
  if (!fixtureModeEnabled(process.env)) notFound();
  const {area}=await searchParams;
  if (area!=='empresa' && area!=='motorista' && area!=='ajudante') notFound();
  return <FixtureProfessionals area={area}/>;
}
