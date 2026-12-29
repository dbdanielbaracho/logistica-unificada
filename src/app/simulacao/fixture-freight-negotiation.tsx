'use client';
import {useEffect, useRef, useState, type FormEvent} from 'react';

type Role = 'empresa' | 'caminhoneiro';
type Message = {
  id: string; freightId: string; threadId: string; author: Role;
  priceCents: number | null; conditions: string; createdAt: string;
};
type Props = {
  freight: {id: string; origin: string; destination: string};
  role: Role; onBack: () => void;
};
const endpoint = '/api/fixture/freight-negotiations';
const currency = new Intl.NumberFormat('pt-BR', {style:'currency', currency:'BRL'});
function failure(status: number) {
  if (status === 401) return 'Entre novamente na conta fictícia.';
  if (status === 403 || status === 404) return 'Negociação indisponível para esta conta ou frete.';
  if (status === 409) return 'Conflito na proposta. Atualize o histórico antes de tentar novamente.';
  if (status === 400) return 'Confira o frete e os dados da proposta.';
  return 'Serviço de negociação indisponível. Tente novamente.';
}

export default function FixtureFreightNegotiation({freight, role, onBack}: Props) {
  const company = role === 'empresa';
  const [history, setHistory] = useState<Message[]>([]);
  const [chosen, choose] = useState<string | null>(null);
  const [price, setPrice] = useState('');
  const [conditions, setConditions] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [sending, setSending] = useState(false);
  const [version, refresh] = useState(0);
  const retry = useRef<{key: string; id: string} | null>(null);
  const threads = Array.from(new Set(history.map(m => m.threadId)));
  const threadId = company ? chosen : threads[0] ?? null;
  const busy = loading || sending;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const url = endpoint + '?' + new URLSearchParams({freightId: freight.id});
      try {
        const response = await fetch(url, {cache:'no-store', signal:controller.signal});
        if (!response.ok) {
          if (!controller.signal.aborted) setError(failure(response.status));
          return;
        }
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (data.simulacao !== true || !Array.isArray(data.messages) ||
            data.messages.some((m: Message) => m.freightId !== freight.id)) throw Error();
        setHistory(data.messages);
        setReady(true);
      } catch {
        if (!controller.signal.aborted) setError(failure(503));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [freight.id, version]);

  function reload() {
    setError(''); setLoading(true); setReady(false); setHistory([]);
    refresh(n => n + 1);
  }
  function selectThread(id: string | null) {
    choose(id); setPrice(''); setConditions(''); setNotice(''); setError('');
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !ready || (company && !threadId)) return;
    setError(''); setNotice('');
    const raw = price.trim();
    const text = conditions.trim();
    const cents = raw ? Math.round(Number(raw.replace(',', '.')) * 100) : null;
    if (cents !== null && (!/^\d+([,.]\d{1,2})?$/.test(raw) || cents < 1 || cents > 2147483647)) {
      setError('Informe um preço positivo com até duas casas decimais.'); return;
    }
    if (!text && cents === null) { setError('Informe preço ou condições.'); return; }
    setSending(true);
    try {
      const body = {freightId:freight.id, threadId, priceCents:cents, conditions:text};
      const key = JSON.stringify(body);
      if (retry.current?.key !== key) retry.current = {key, id:crypto.randomUUID()};
      const response = await fetch(endpoint, {method:'POST', headers:{'content-type':'application/json'},
        body:JSON.stringify({...body, id:retry.current.id})});
      if (!response.ok) {
        setError(failure(response.status));
        if (response.status === 401 || response.status === 403 || response.status === 404) {
          setHistory([]); setReady(false);
        }
        return;
      }
      retry.current = null;
      setPrice(''); setConditions(''); setNotice('Proposta fictícia enviada.');
      reload();
    } catch { setError('Não foi possível confirmar o envio. Atualize o histórico.'); }
    finally { setSending(false); }
  }

  return <section aria-label="Negociação de frete">
    <h2>{freight.origin} → {freight.destination}</h2>
    <p>Simulação. Não informe dados pessoais. Não há aceite, contratação ou pagamento real.</p>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {loading && <p role="status">Consultando propostas…</p>}
    {ready && company && !chosen && <>
      <h3>Propostas recebidas</h3>
      {!threads.length && <p>Nenhuma proposta recebida para este frete.</p>}
      {threads.map((id,i) => <button className="tile" key={id} type="button" onClick={() => selectThread(id)}>
        Caminhoneiro fictício {i+1} · Abrir proposta
      </button>)}
    </>}
    {ready && (!company || chosen) && <>
      <h3>Histórico de contato</h3>
      {!history.length && <p>Envie uma proposta à empresa anunciante.</p>}
      <ol>{history.filter(m => m.threadId === threadId).map(m => <li key={m.id}>
        <strong>{m.author === role ? 'Você' : company ? 'Caminhoneiro' : 'Empresa'}</strong>
        {' · '}<time dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleString('pt-BR')}</time>
        {m.priceCents !== null && <p>{currency.format(m.priceCents/100)}</p>}
        {m.conditions && <p style={{overflowWrap:'anywhere'}}>{m.conditions}</p>}
      </li>)}</ol>
      <form onSubmit={submit}>
        <label>Preço (R$)<input inputMode="decimal" placeholder="0,00" value={price}
          disabled={busy} onChange={e => setPrice(e.target.value)} /></label>
        <label>Condições fictícias<input maxLength={500} value={conditions}
          disabled={busy} onChange={e => setConditions(e.target.value)} /></label>
        <button type="submit" className="tile" disabled={busy}>{sending ? 'Enviando…' : 'Enviar proposta fictícia'}</button>
      </form>
    </>}
    <button type="button" className="tile" disabled={busy} onClick={reload}>Atualizar propostas</button>
    <button type="button" className="back" disabled={sending}
      onClick={() => company && chosen ? selectThread(null) : onBack()}>
      {company ? chosen ? 'Voltar às propostas' : 'Voltar aos anúncios' : 'Voltar à busca'}
    </button>
  </section>;
}
