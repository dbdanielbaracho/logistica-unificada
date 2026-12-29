'use client';
import {useEffect,useState} from 'react';
type Freight={id:string;origin:string;destination:string;vehicle:string;body:string;proposals:number};
type Contract={kind:'driver'|'helper';id:string;professional:string};
type Snapshot={simulacao:true;freights:Freight[];contracts:Contract[]};
export default function FixtureOperations(){
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState('');
  const [version,refresh]=useState(0);
  const [contract,setContract]=useState<Contract|null>(null);
  useEffect(()=>{
    const controller=new AbortController();
    setBusy(true);setError('');setSnapshot(null);setContract(null);
    fetch('/api/fixture/operations',{cache:'no-store',signal:controller.signal})
      .then(async r=>{
        if(!r.ok)throw Error(r.status===401?'Entre com uma conta fictícia.':r.status===403?'Área de empresa não autorizada.':'Operações indisponíveis.');
        const data=await r.json();
        if(data.simulacao!==true||!Array.isArray(data.freights)||!Array.isArray(data.contracts))throw Error('Resposta indisponível.');
        if(!controller.signal.aborted)setSnapshot(data);
      }).catch(e=>{if(!controller.signal.aborted)setError(e.message);})
      .finally(()=>{if(!controller.signal.aborted)setBusy(false);});
    return ()=>controller.abort();
  },[version]);
  return <main className="shell"><section className="panel">
    <h1>{contract?'Contrato e execução':'Minhas operações'}</h1>
    <p className="notice">Simulação isolada. Nenhuma viagem, contratação, cobrança ou pagamento real.</p>
    {error&&<p role="alert">{error}</p>}
    {busy&&<p role="status">Consultando operações…</p>}
    {snapshot&&contract?<><h2>{contract.kind==='driver'?'Motorista':'Ajudante'}</h2>
      <dl><dt>Contrato fictício</dt><dd>{contract.id}</dd><dt>Profissional selecionado</dt><dd>{contract.professional}</dd>
        <dt>Situação</dt><dd>Selecionado em simulação</dd><dt>Execução e avaliação</dt><dd>Não habilitadas.</dd></dl>
      <button type="button" className="back" onClick={()=>setContract(null)}>Voltar aos contratos</button></>:
      snapshot&&<>
      <h2>Fretes publicados e propostas</h2>
      {!snapshot.freights.length?<p>Nenhum frete fictício publicado.</p>:<ul>{snapshot.freights.map(f=><li key={f.id}>
        <p>{f.origin} → {f.destination} · {f.vehicle} · {f.body}</p>
        <p>Propostas recebidas: {f.proposals}</p>
        <a className="tile" href={'/simulacao/publicar-frete?freightId='+encodeURIComponent(f.id)}>Abrir frete</a>
      </li>)}</ul>}
      {(['driver','helper'] as const).map(kind=><section key={kind}>
        <h2>{kind==='driver'?'Contratos de motoristas':'Contratos de ajudantes'}</h2>
        {!snapshot.contracts.some(c=>c.kind===kind)?<p>Nenhum profissional selecionado.</p>:
          <ul>{snapshot.contracts.filter(c=>c.kind===kind).map(c=><li key={c.id}>
            <p>{c.id} · Selecionado</p>
            <button className="tile" type="button" onClick={()=>setContract(c)}>Abrir contrato</button></li>)}</ul>}
      </section>)}
      <h2>Viagens</h2><p>Aceite de frete e execução de viagem ainda não habilitados.</p>
      <h2>Financeiro</h2><p>Operações financeiras reais aguardam homologação.</p>
      </>}
    <button className="back" type="button" disabled={busy} onClick={()=>refresh(v=>v+1)}>Atualizar operações</button>
    <a className="back" href="/simulacao/conta">Voltar ao painel</a>
  </section></main>;
}
