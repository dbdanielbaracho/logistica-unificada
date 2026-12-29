'use client';
import FixtureFreightNegotiation from '../fixture-freight-negotiation';
import {useEffect,useState} from 'react';
type Options={origins:string[],destinations:string[],vehicles:string[],bodies:string[],loads:string[]};
const blank={origin:'',destination:'',vehicle:'',body:'',loadType:'',weightVolume:'',pickupDate:'',conditions:''};
type Draft=typeof blank;
type Publication=Omit<Draft,'weightVolume'|'pickupDate'|'conditions'>&{id:string,weightVolume:string|null,pickupDate:string|null,conditions:string|null};
const endpoint='/api/fixture/freight-publications';
export default function FixtureFreightPublication({options,freightId}:{options:Options;freightId?:string}){
  const [negotiation,setNegotiation]=useState<Publication|null>(null);
  const [draft,setDraft]=useState<Draft>(blank);
  const [id,setId]=useState('');
  const [step,setStep]=useState<'form'|'review'|'published'>('form');
  const [mine,setMine]=useState<Publication[]>([]);
  const [authorized,setAuthorized]=useState(false);
  const [busy,setBusy]=useState(true);
  const [message,setMessage]=useState('');
  const [published,setPublished]=useState<Publication|null>(null);
  useEffect(()=>{
    let active=true;
    fetch(endpoint,{cache:'no-store'}).then(async r=>{
      if(!r.ok)throw Error('Entre com uma conta fictícia de empresa.');
      const data=await r.json();
      if(active){
        setMine(data.fretes);setAuthorized(true);
        if(freightId){
          const selected:Publication|undefined=data.fretes.find((p:Publication)=>p.id===freightId);
          if(selected)setNegotiation(selected);
          else setMessage('Frete fictício indisponível para esta conta.');
        }
      }
    }).catch(e=>{if(active)setMessage(e.message);}).finally(()=>{if(active)setBusy(false);});
    return ()=>{active=false;};
  },[freightId]);
  const choices:[keyof Draft,string,string[]][]=[
    ['origin','Origem',options.origins],['destination','Destino',options.destinations],
    ['loadType','Tipo de carga',options.loads],['vehicle','Tipo de veículo',options.vehicles],['body','Carroceria',options.bodies]];
  const update=(key:keyof Draft,value:string)=>setDraft(d=>({...d,[key]:value}));
  async function publish(){
    setBusy(true);setMessage('');
    try{
      const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...draft,id})});
      if(response.status===409){
        const r=await fetch(endpoint,{cache:'no-store'});
        if(r.ok){
          const data=await r.json();const existing:Publication|undefined=data.fretes.find((p:Publication)=>p.id===id);
          if(existing){setMine(data.fretes);setPublished(existing);setStep('published');return;}
        }
      }
      if(!response.ok)throw Error(response.status===401||response.status===403?'Sessão inválida. Entre novamente.':'Não foi possível publicar. Revise os dados e tente novamente.');
      const data=await response.json();setPublished(data.frete);setMine(prev=>[...prev,data.frete]);setStep('published');
    }catch(e){setMessage(e instanceof Error?e.message:'Publicação indisponível.');}finally{setBusy(false);}
  }
  if(negotiation)return <main className="shell"><section className="panel">
    <h1>Propostas e negociação</h1>
    <FixtureFreightNegotiation freight={negotiation} role="empresa" onBack={()=>setNegotiation(null)} />
    <a className="tile" href="/simulacao/operacoes">Operações</a>
    <a className="back" href="/simulacao/conta">Voltar ao painel</a>
  </section></main>;
  return <main className="shell"><section className="panel">
    <h1>{step==='form'?'Publicar frete':step==='review'?'Revisar anúncio':'Frete publicado'}</h1>
    <p className="notice">Simulação isolada. Use apenas dados fictícios. Nenhuma operação real, pagamento ou negociação é habilitada.</p>
    {message&&<p role="alert">{message}</p>}
    {authorized&&<>{step==='form'&&<form onSubmit={e=>{e.preventDefault();setId('TEST-publicacoesFrete-novo-'+crypto.randomUUID());setMessage('');setStep('review');}}>
      {choices.map(([key,label,items])=><label key={key}>{label}<select value={draft[key]} onChange={e=>update(key,e.target.value)} required disabled={busy}><option value="">Selecione</option>{items.map(item=><option key={item}>{item}</option>)}</select></label>)}
      <label>Peso / volume (fictício)<input value={draft.weightVolume} onChange={e=>update('weightVolume',e.target.value)} maxLength={120} disabled={busy}/></label>
      <label>Data de coleta<input type="date" value={draft.pickupDate} onChange={e=>update('pickupDate',e.target.value)} disabled={busy}/></label>
      <label>Condições do frete (fictícias)<input value={draft.conditions} onChange={e=>update('conditions',e.target.value)} maxLength={500} disabled={busy}/></label>
      <button className="tile" type="submit" disabled={busy}>Revisar anúncio</button>
    </form>}
    {step==='review'&&<><dl>{choices.map(([key,label])=><div key={key}><dt>{label}</dt><dd>{draft[key]}</dd></div>)}<dt>Peso / volume</dt><dd>{draft.weightVolume||'Não informado'}</dd><dt>Data de coleta</dt><dd>{draft.pickupDate||'Não informada'}</dd><dt>Condições do frete</dt><dd>{draft.conditions||'Não informadas'}</dd></dl>
    <button className="tile" type="button" disabled={busy} onClick={publish}>{busy?'Publicando…':'Publicar frete'}</button>
    <button className="tile" type="button" disabled={busy} onClick={()=>setStep('form')}>Editar dados</button></>}
    {step==='published'&&published&&<><p role="status">Publicado na busca fictícia: {published.origin} → {published.destination}.</p><button className="tile" onClick={()=>{setDraft(blank);setStep('form');setMessage('');}}>Publicar outro frete</button></>}
    <h2>Meus fretes fictícios</h2>{mine.length===0?<p>Nenhum frete publicado.</p>:<ul>{mine.map(p=><li key={p.id}>{p.origin} → {p.destination} · {p.vehicle} · {p.body}
      <button type="button" className="tile" disabled={busy} onClick={()=>setNegotiation(p)}>Ver propostas</button>
    </li>)}</ul>}</>}
    <a className="back" href="/simulacao/conta">{step==='published'?'Voltar ao painel':'Cancelar e voltar ao painel'}</a>
  </section></main>;
}
