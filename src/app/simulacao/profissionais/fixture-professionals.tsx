'use client';
import { useEffect, useState } from 'react';

type Area='empresa'|'motorista'|'ajudante';
type Kind='driver'|'helper';
type Offer={id:string;state:'open'|'applied'|'selected'|'closed';selected?:string|null;candidates?:string[]};
type Action='publish'|'apply'|'select';
const endpoint='/api/fixture/professionals';
const states:Record<Offer['state'],string>={open:'Disponível',applied:'Candidatura enviada',selected:'Selecionado',closed:'Encerrado'};
const kindLabel:Record<Kind,string>={driver:'Motorista',helper:'Ajudante'};
function failure(status:number) {
  return status===401?'Entre com sua conta fictícia.':status===403?'Acesso não autorizado.':
    status===409?'A operação já foi realizada ou a oferta não está disponível.':
    status===400?'Dados inválidos.':'Serviço indisponível. Tente novamente.';
}
export default function FixtureProfessionals({area}:{area:Area}) {
  const company=area==='empresa';
  const [type,setType]=useState<Kind>(area==='ajudante'?'helper':'driver');
  const role=company?'company':type;
  const [offers,setOffers]=useState<Offer[]|null>(null);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState('');
  const [status,setStatus]=useState('');
  const [version,setVersion]=useState(0);
  useEffect(()=>{
    const abort=new AbortController();
    setBusy(true);setOffers(null);setError('');
    fetch(endpoint+'?'+new URLSearchParams({type,role}),{cache:'no-store',signal:abort.signal})
      .then(async response=>{
        if (abort.signal.aborted)return;
        if(!response.ok){setError(failure(response.status));return;}
        const payload=await response.json();
        if(!abort.signal.aborted)setOffers(payload.offers);
      }).catch(()=>{if(!abort.signal.aborted)setError(failure(503));})
      .finally(()=>{if(!abort.signal.aborted)setBusy(false);});
    return ()=>abort.abort();
  },[type,role,version]);
  async function mutate(action:Action,id:string,professional?:string) {
    setBusy(true);setError('');setStatus('');
    try {
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
        cache:'no-store',body:JSON.stringify({action,type,id,...(professional?{professional}:{})})});
      if(!response.ok){setError(failure(response.status));setBusy(false);return;}
      setStatus(action==='publish'?'Oferta fictícia publicada.':action==='apply'?'Candidatura fictícia enviada.':'Profissional fictício selecionado.');
      setVersion(v=>v+1);
    }catch{setError(failure(503));setBusy(false);}
  }
  const title=company?(type==='driver'?'Contratar motorista':'Contratar ajudante'):(type==='driver'?'Buscar contratos':'Buscar diárias');
  return <main className="shell"><section className="panel">
    <a className="back" href="/simulacao/conta">← Minha conta</a>
    <p className="notice">Simulação isolada. As ofertas e contas são fictícias. Nenhum contrato, pagamento ou serviço real é realizado.</p>
    <h1>{title}</h1>
    {company&&<div className="grid">{(['driver','helper'] as const).map(kind=><button key={kind} type="button" className="tile"
      aria-pressed={type===kind} disabled={busy} onClick={()=>{setStatus('');setType(kind);}}>{kindLabel[kind]}</button>)}</div>}
    {error&&<p role="alert">{error}</p>}
    {status&&<p role="status">{status}</p>}
    {company&&offers!==null&&<button className="tile" type="button" disabled={busy}
      onClick={()=>void mutate('publish','fixture-offer-'+crypto.randomUUID())}>Publicar oferta fictícia</button>}
    {busy&&<p role="status">Carregando…</p>}
    {offers!==null&&<><h2>{company?'Minhas ofertas':'Oportunidades'}</h2>
      {!offers.length&&<p>Nenhuma oferta fictícia disponível.</p>}
      <div className="grid">{offers.map(offer=><article className="tile" key={offer.id}>
        <strong>{kindLabel[type]} · {states[offer.state]}</strong><span>{offer.id}</span>
        {company?<><h3>Candidaturas fictícias</h3>
          {!offer.candidates?.length&&<p>Sem candidaturas.</p>}
          {offer.candidates?.map(id=><div key={id}><span>{id}</span>
            {offer.state==='open'&&<button type="button" className="back" disabled={busy}
              onClick={()=>void mutate('select',offer.id,id)}>Selecionar profissional</button>}
            {offer.selected===id&&<p>Selecionado</p>}</div>)}</>:
          offer.state==='open'&&<button type="button" className="back" disabled={busy}
            onClick={()=>void mutate('apply',offer.id)}>Candidatar-se</button>}
      </article>)}</div></>}
    <button className="back" type="button" disabled={busy} onClick={()=>setVersion(v=>v+1)}>Atualizar ofertas</button>
  </section></main>;
}
