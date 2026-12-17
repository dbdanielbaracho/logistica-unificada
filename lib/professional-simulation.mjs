// Isolated synthetic domain; never call from production routes.
export function createProfessionalSimulation() {
  const offers = new Map(), applications = new Map();
  const identity = (a, role) => {
    if (!a || a.role !== role || typeof a.id !== 'string' || !/^fixture-[a-z0-9-]+$/.test(a.id)) throw new Error('forbidden');
    return a.id;
  };
  const kind = k => { if (!['driver','helper'].includes(k)) throw new Error('invalid-kind'); return k; };
  const key = (k,id) => JSON.stringify([k,id]);
  const idCheck = id => { if(typeof id !== 'string' || !/^fixture-[a-z0-9-]+$/.test(id)) throw new Error('invalid-id'); return id; };
  return Object.freeze({
    publish(actor, type, id) {
      const owner = identity(actor,'company'), k = key(kind(type),idCheck(id));
      if(offers.has(k)) throw new Error('duplicate');
      offers.set(k,{owner,selected:null});
      return {id,type,simulation:true};
    },
    apply(actor,type,id) {
      const professional = identity(actor,kind(type)), k = key(type,idCheck(id)), offer = offers.get(k);
      if(!offer || offer.selected !== null) throw new Error('unavailable');
      const a = key(k,professional);
      if(applications.has(a)) throw new Error('duplicate');
      applications.set(a,true);
      return {id,type,simulation:true};
    },
    select(actor,type,id,professional) {
      const owner = identity(actor,'company'), k = key(kind(type),idCheck(id)), offer = offers.get(k);
      if(!offer || offer.owner !== owner) throw new Error('forbidden');
      if(offer.selected !== null || !applications.has(key(k,idCheck(professional)))) throw new Error('unavailable');
      offer.selected = professional;
      return {id,type,professional,simulation:true};
    }
  });
}
