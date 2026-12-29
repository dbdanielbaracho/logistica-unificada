'use client';
import FixtureFreightNegotiation from '../fixture-freight-negotiation';
import { useState, type FormEvent } from 'react';
type Freight={id:string; origin:string; destination:string; vehicle:string; body:string; loadType:string; distanceKm?:number; simulacao:boolean};
type Options={origins:string[];destinations:string[];vehicles:string[];bodies:string[];loads:string[]};
const endpoint='/api/fixture/freights';

export default function FixtureFreightSearch({options}:{options:Options}) {
  const [negotiating,setNegotiating]=useState(false);
  const [results,setResults]=useState<Freight[]|null>(null);
  const [detail,setDetail]=useState<Freight|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [filters,setFilters]=useState<Record<string,string>>({});
  async function execute(query:URLSearchParams,showDetail:boolean) {
    setBusy(true);setMessage('');
    try {
      const response=await fetch(endpoint+'?'+query.toString(),{cache:'no-store'});
      if(!response.ok){
        setDetail(null);setResults(null);
        setMessage(response.status===401?'Entre na sua conta fictícia.':response.status===403?'Área de caminhoneiro não autorizada.':response.status===400?'Confira os filtros.':'Consulta indisponível.');
        return;
      }
      const data=await response.json();
      if(showDetail)setDetail(data.frete);else {setDetail(null);setResults(data.fretes);}
    }catch{setMessage('Consulta indisponível.');}
    finally{setBusy(false);}
  }
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params=new URLSearchParams();
    for(const [key,value] of new FormData(event.currentTarget)) if(typeof value==='string'&&value)params.set(key,value);
    setFilters(Object.fromEntries(params));
    void execute(params,false);
  }
  function field(name:string,label:string,choices:string[],required=false) {
    return <label key={name} htmlFor={name}>{label}
      <select id={name} name={name} required={required} disabled={busy} defaultValue={filters[name]??""}>
        <option value="">{required?'Selecione':'Todos'}</option>
        {choices.map(choice=><option key={choice} value={choice}>{choice}</option>)}
      </select>
    </label>;
  }
  return <main className="shell"><section className="panel">
    <a className="back" href="/simulacao/conta">← Minha conta</a>
    <p className="notice">Simulação isolada. Todos os fretes e locais são fictícios; nenhuma negociação ou contratação real.</p>
    {negotiating&&detail?<><h1>Negociação de frete</h1>
      <FixtureFreightNegotiation freight={detail} role="caminhoneiro" onBack={()=>{setNegotiating(false);setDetail(null);}} />
    </>:<>
    <h1>{detail?'Detalhes do frete':'Buscar fretes'}</h1>
    {message&&<p role="alert">{message}</p>}
    {detail?<><dl>
      <dt>Origem</dt><dd>{detail.origin}</dd><dt>Destino</dt><dd>{detail.destination}</dd>
      <dt>Veículo</dt><dd>{detail.vehicle}</dd><dt>Carroceria</dt><dd>{detail.body}</dd>
      <dt>Tipo de carga</dt><dd>{detail.loadType}</dd>
    </dl>
      {detail.id.startsWith('TEST-publicacoesFrete-novo-')?
        <button type="button" className="tile" disabled={busy} onClick={()=>setNegotiating(true)}>Negociar / contato</button>:
        <p>Este exemplo não tem empresa anunciante. Selecione um frete publicado na simulação para negociar.</p>}
      <button type="button" className="back" disabled={busy} onClick={()=>setDetail(null)}>← Voltar à busca</button></>:<>
      <form onSubmit={submit}><div className="grid">
        {field('origem','Origem',options.origins,true)}{field('destino','Destino (opcional)',options.destinations)}
        {field('raio','Raio em km',['50','100','200'])}
        {field('vehicle','Veículo',options.vehicles)}{field('body','Carroceria',options.bodies)}
        {field('loadType','Tipo de carga',options.loads)}
      </div><button className="tile" disabled={busy} type="submit">Aplicar filtros</button></form>
      {results!==null&&<><p role="status">{results.length} fretes fictícios encontrados</p>
        <div className="grid">{results.map(f=><button className="tile" key={f.id} disabled={busy}
          onClick={()=>void execute(new URLSearchParams({id:f.id}),true)}>
          <strong>{f.origin} → {f.destination}</strong><span>{f.vehicle} · {f.body} · {f.loadType}</span>
          <span>{f.distanceKm?.toLocaleString('pt-BR')} km de distância simulada · Ver frete</span>
        </button>)}</div></>}
    </>}
    </>}
  </section></main>;
}
