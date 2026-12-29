import { normalizePublicFreightSearchFilters } from '../../src/lib/public-freight-search.mjs';
export const vehicles = Object.freeze(['Rodotrem','Bitrem','Carreta LS','Carreta','Vanderleia','Truck','Bitruck']);
export const bodies = Object.freeze(['Baú','Baú Frigorífico','Sider','Caçamba','Grade Baixa','Graneleiro','Prancha']);
export const loads = Object.freeze(['Carga completa','Complemento','Agregamento']);
export const fixtureOrigins = Object.freeze(['Origem fictícia', ...Array.from({length:10},(_,i)=>'Origem fictícia '+i)]);
export const fixtureDestinations = Object.freeze(['Destino fictício','Outro destino fictício']);

export function distanceKm(a,b) {
  const rad = value => value * Math.PI / 180;
  const lat = rad(b.latitude-a.latitude), lon=rad(b.longitude-a.longitude);
  const x = Math.sin(lat/2)**2+Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(lon/2)**2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.max(0,Math.min(1,x))));
}
function optional(value, allowed) {
  if (value === undefined || value === null || value === '') return null;
  if (!allowed.includes(value)) throw new TypeError('Filtro inválido');
  return value;
}
export function createFixtureFreightRepository(client) {
  if (typeof client?.query !== 'function') throw new TypeError('Invalid SQL client');
  return {
    async location(label) {
      const {rows}=await client.query('SELECT latitude, longitude FROM fixture_freight_locations WHERE label = $1',[label]);
      return rows.length===1?rows[0]:null;
    },
    async publications() {
      const {rows}=await client.query(
        'SELECT p.id,p.origin,p.destination,p.vehicle,p.body,p.load_type AS "loadType",l.latitude,l.longitude FROM fixture_freight_publications p JOIN fixture_freight_locations l ON l.label=p.origin WHERE p.synthetic IS TRUE ORDER BY p.id');
      return rows;
    },
    async detail(id) {
      const {rows}=await client.query(
        'SELECT id,origin,destination,vehicle,body,load_type AS "loadType" FROM fixture_freight_publications WHERE id=$1 AND synthetic IS TRUE',[id]);
      return rows.length===1?rows[0]:null;
    }
  };
}
export function createFixtureFreightSearch(repo) {
  return {
    async search(input) {
      if (!input || !fixtureOrigins.includes(input.origem)) throw new TypeError('Origem inválida');
      const {radiusKm,destination}=normalizePublicFreightSearchFilters(input.raio,input.destino);
      const dest=optional(destination,fixtureDestinations);
      const vehicle=optional(input.vehicle,vehicles), body=optional(input.body,bodies), load=optional(input.loadType,loads);
      const origin=await repo.location(input.origem);
      if (!origin) throw new Error('Fixture location unavailable');
      const rows=await repo.publications();
      return rows.filter(row=>(!dest||row.destination===dest)&&(!vehicle||row.vehicle===vehicle)&&
        (!body||row.body===body)&&(!load||row.loadType===load))
        .map(({latitude,longitude,...row})=>({...row,distanceKm:distanceKm(origin,{latitude,longitude})}))
        .filter(row=>radiusKm===null?row.origin===input.origem:row.distanceKm<=radiusKm)
        .sort((a,b)=>a.distanceKm-b.distanceKm||a.id.localeCompare(b.id))
        .map(row=>({...row,distanceKm:Math.round(row.distanceKm*100)/100,simulacao:true}));
    },
    async detail(id) {
      if (typeof id!=='string'||!/^TEST-publicacoesFrete-(?:0[1-9]|[12][0-9]|30|novo-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/.test(id)) return null;
      const row=await repo.detail(id);
      return row?{...row,simulacao:true}:null;
    }
  };
}
