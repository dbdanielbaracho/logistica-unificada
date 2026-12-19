// Inject a dedicated fixture pool only. No public route or production activation.
const fixtureId = value => typeof value === 'string' &&
  value.length <= 128 && /^fixture-[a-z0-9-]+$/.test(value);
const roles = Object.freeze({ company: 'empresa', driver: 'motorista', helper: 'ajudante' });
function validate(actor, expectedRole, type, id) {
  if (!['driver', 'helper'].includes(type)) throw new Error('invalid-kind');
  if (!actor || actor.role !== expectedRole || !fixtureId(actor.id)) throw new Error('forbidden');
  if (!fixtureId(id)) throw new Error('invalid-id');
}
async function transaction(pool, work) {
  const client = await pool.connect();
  let discard;
  try {
    await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (failure) { discard = failure; }
    throw error;
  } finally {
    client.release(discard);
  }
}
async function authorize(client, actor) {
  const result = await client.query(
    'SELECT account_id FROM auth_account_roles WHERE account_id=$1 AND role=$2 FOR KEY SHARE',
    [actor.id, roles[actor.role]]);
  if (result.rowCount !== 1) throw new Error('forbidden');
}
async function lockOffer(client, type, id) {
  const { rows } = await client.query(
    'SELECT owner_id, selected_id FROM fixture_professional_offers WHERE kind=$1 AND id=$2 FOR UPDATE',
    [type, id]);
  return rows[0];
}
export function createFixtureProfessionalPostgres(pool) {
  if (typeof pool?.connect !== 'function') throw new TypeError('Invalid fixture pool');
  return Object.freeze({
    async list(actor, type) {
      if (!['driver','helper'].includes(type)) throw new Error('invalid-kind');
      if (!actor || !['company',type].includes(actor.role) || !fixtureId(actor.id)) throw new Error('forbidden');
      return transaction(pool, async client => {
        await authorize(client, actor);
        if (actor.role === 'company') {
          const { rows } = await client.query(
            "SELECT o.id,o.selected_id,COALESCE(array_agg(a.professional_id ORDER BY a.professional_id) FILTER (WHERE a.professional_id IS NOT NULL),ARRAY[]::text[]) AS candidates FROM fixture_professional_offers o LEFT JOIN fixture_professional_applications a ON a.kind=o.kind AND a.offer_id=o.id WHERE o.kind=$1 AND o.owner_id=$2 GROUP BY o.id,o.selected_id ORDER BY o.id",
            [type,actor.id]);
          return rows.map(row => ({id:row.id,state:row.selected_id?'selected':'open',selected:row.selected_id,candidates:row.candidates}));
        }
        const { rows } = await client.query(
          "SELECT o.id,CASE WHEN o.selected_id=$2 THEN 'selected' WHEN o.selected_id IS NOT NULL THEN 'closed' WHEN a.professional_id IS NOT NULL THEN 'applied' ELSE 'open' END AS state FROM fixture_professional_offers o LEFT JOIN fixture_professional_applications a ON a.kind=o.kind AND a.offer_id=o.id AND a.professional_id=$2 WHERE o.kind=$1 AND (o.selected_id IS NULL OR a.professional_id IS NOT NULL) ORDER BY o.id",
          [type,actor.id]);
        return rows.map(row => ({id:row.id,state:row.state}));
      });
    },
    async publish(actor, type, id) {
      validate(actor, 'company', type, id);
      return transaction(pool, async client => {
        await authorize(client, actor);
        const result = await client.query(
          'INSERT INTO fixture_professional_offers(kind,id,owner_id) VALUES($1,$2,$3) ON CONFLICT(kind,id) DO NOTHING',
          [type,id,actor.id]);
        if (result.rowCount !== 1) throw new Error('duplicate');
        return {id,type,simulation:true};
      });
    },
    async apply(actor, type, id) {
      validate(actor, type, type, id);
      return transaction(pool, async client => {
        await authorize(client, actor);
        const offer = await lockOffer(client, type, id);
        if (!offer || offer.selected_id !== null) throw new Error('unavailable');
        const result = await client.query(
          'INSERT INTO fixture_professional_applications(kind,offer_id,professional_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
          [type,id,actor.id]);
        if (result.rowCount !== 1) throw new Error('duplicate');
        return {id,type,simulation:true};
      });
    },
    async select(actor, type, id, professional) {
      validate(actor, 'company', type, id);
      if (!fixtureId(professional)) throw new Error('invalid-id');
      return transaction(pool, async client => {
        await authorize(client, actor);
        const offer = await lockOffer(client, type, id);
        if (!offer || offer.owner_id !== actor.id) throw new Error('forbidden');
        if (offer.selected_id !== null) throw new Error('unavailable');
        const result = await client.query(
          'UPDATE fixture_professional_offers o SET selected_id=$4 WHERE o.kind=$1 AND o.id=$2 AND o.owner_id=$3 AND o.selected_id IS NULL AND EXISTS (SELECT 1 FROM fixture_professional_applications a WHERE a.kind=o.kind AND a.offer_id=o.id AND a.professional_id=$4)',
          [type,id,actor.id,professional]);
        if (result.rowCount !== 1) throw new Error('unavailable');
        return {id,type,professional,simulation:true};
      });
    }
  });
}
