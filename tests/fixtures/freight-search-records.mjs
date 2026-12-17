import { fixtures } from './synthetic-scenarios.mjs';
import { fixtureOrigins, fixtureDestinations, vehicles, bodies, loads } from '../../lib/server/fixture-freight-search.mjs';

// Coordinates only in synthetic test geography; no real city or company.
export const places = [...fixtureOrigins,...fixtureDestinations].map((label,i)=>
  ({label,latitude:0,longitude:i<=10?i*0.4:10+i}));
export const publications = fixtures().publicacoesFrete.map((f,i)=>({
  id:f.id,origin:fixtureOrigins[i%11],destination:fixtureDestinations[i%2],
  vehicle:vehicles[i%vehicles.length],body:bodies[i%bodies.length],loadType:loads[i%loads.length]
}));
export async function seedFreightFixtures(client) {
  await client.query('BEGIN');
  try {
    for (const place of places) await client.query(
      'INSERT INTO fixture_freight_locations(label,latitude,longitude) VALUES ($1,$2,$3)',
      [place.label,place.latitude,place.longitude]);
    for (const p of publications) await client.query(
      'INSERT INTO fixture_freight_publications(id,origin,destination,vehicle,body,load_type) VALUES ($1,$2,$3,$4,$5,$6)',
      [p.id,p.origin,p.destination,p.vehicle,p.body,p.loadType]);
    await client.query('COMMIT');
  } catch(error) {await client.query('ROLLBACK');throw error;}
}
