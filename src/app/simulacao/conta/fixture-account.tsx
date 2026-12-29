'use client';

import { useEffect, useState, type FormEvent } from 'react';

const endpoint = '/api/fixture/session';
const labels: Record<string, string> = {
  empresa: 'Empresa', caminhoneiro: 'Caminhoneiro', motorista: 'Motorista', ajudante: 'Ajudante'
};
export default function FixtureAccount() {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [areas, setAreas] = useState<string[]>([]);
  const [area, setArea] = useState('');
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    fetch(endpoint, {cache: 'no-store'}).then(async response => {
      if (active && response.ok) {
        const data = await response.json();
        if (active) setAreas(data.areas ?? []);
      }
    }).catch(() => { if (active) setMessage('Serviço indisponível.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);
  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const response = await fetch(endpoint, {method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({login, password}), cache: 'no-store'});
      if (!response.ok) { setMessage(response.status === 503 ? 'Serviço indisponível.' : 'Não foi possível entrar com estas credenciais fictícias.'); return; }
      setAreas((await response.json()).areas); setArea(''); setPassword('');
    } catch { setMessage('Serviço indisponível.'); }
    finally { setBusy(false); }
  }
  async function selectArea(value: string) {
    setBusy(true); setMessage('');
    try {
      const response = await fetch(endpoint + '?area=' + encodeURIComponent(value), {cache: 'no-store'});
      if (!response.ok) { setArea(''); setMessage('Área não autorizada ou sessão encerrada.'); return; }
      setArea((await response.json()).area);
    } catch { setMessage('Serviço indisponível.'); }
    finally { setBusy(false); }
  }
  async function leave() {
    setBusy(true); setMessage('');
    try {
      const response = await fetch(endpoint, {method: 'DELETE', cache: 'no-store'});
      if (!response.ok) { setMessage('Não foi possível encerrar a sessão. Tente novamente.'); return; }
      setAreas([]); setArea(''); setPassword(''); setLogin('');
    } catch { setMessage('Serviço indisponível.'); }
    finally { setBusy(false); }
  }
  return <main className="shell"><section className="panel">
    <h1>{areas.length ? 'Escolha de área' : 'Entrada'}</h1>
    <p className="notice">Simulação isolada com contas fictícias. Não informe dados pessoais reais.</p>
    {message && <p role="alert">{message}</p>}
    {areas.length ? <>
      <div className="grid">{areas.map(value =>
        <button type="button" className="tile" key={value} disabled={busy}
          aria-pressed={area === value} onClick={() => selectArea(value)}>{labels[value]}</button>)}</div>
      {area && <p role="status">Acesso autorizado: {labels[area]} (simulação).</p>}
      {area === 'caminhoneiro' && <a className="tile" href="/simulacao/fretes">Buscar fretes</a>}
      {area === 'empresa' && <a className="tile" href="/simulacao/profissionais?area=empresa">Contratar profissionais</a>}
      {area === 'empresa' && <a className="tile" href="/simulacao/publicar-frete">Publicar frete</a>}
      {area === 'empresa' && <a className="tile" href="/simulacao/operacoes">Minhas operações</a>}
      {area === 'motorista' && <a className="tile" href="/simulacao/profissionais?area=motorista">Buscar contratos</a>}
      {area === 'ajudante' && <a className="tile" href="/simulacao/profissionais?area=ajudante">Buscar diárias</a>}
      <button type="button" className="back" disabled={busy} onClick={leave}>Sair</button>
    </> : <form onSubmit={enter}>
      <label htmlFor="fixture-login">E-mail fictício</label>
      <input id="fixture-login" type="email" autoComplete="username" value={login}
        onChange={e => setLogin(e.target.value)} required disabled={busy} maxLength={80} />
      <label htmlFor="fixture-password">Senha</label>
      <input id="fixture-password" type="password" autoComplete="current-password" value={password}
        onChange={e => setPassword(e.target.value)} required disabled={busy} maxLength={1024} />
      <button className="tile" type="submit" disabled={busy}>Entrar</button>
    </form>}
  </section></main>;
}
