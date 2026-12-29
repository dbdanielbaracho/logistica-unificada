// Technical smoke test only. Never imported by application routes.
import { randomUUID } from 'node:crypto'

export async function simulate(domain, env = process.env, send = fetch) {
  const key = env.LU_ASAAS_SANDBOX_KEY
  const customer = env.LU_ASAAS_SANDBOX_CUSTOMER
  if (!['frete','profissional'].includes(domain)) throw Error('domínio inválido')
  if (env.NODE_ENV === 'production' || env.RAILWAY_ENVIRONMENT_NAME === 'production'
      || env.LU_ASAAS_MODE !== 'sandbox' || !/^\$aact_hmlg_\S+$/.test(key)
      || !/^cus_[a-zA-Z0-9]+$/.test(customer)) throw Error('sandbox não configurado')
  const externalReference = 'lu-' + domain + '-' + randomUUID()
  const value = 10
  const dueDate = new Date(Date.now()+ 3*86400000).toISOString().slice(0,10)

  async function request(step, method, path, payload) {
    let response
    try {
      response = await send('https://api-sandbox.asaas.com/v3/' + path, {
        method, redirect:'error', signal:AbortSignal.timeout(15000),
        headers:{access_token:key, 'User-Agent':'LogisticaUnificada-Sandbox/1.0','Content-Type':'application/json'},
        body:payload && JSON.stringify(payload)
      })
      if (response.ok) return await response.json()
    } catch {
      throw Error(step + ': resposta incerta, consultar antes de repetir ' + externalReference)
    }
    throw Error(step + ': HTTP ' + Number(response.status) + ' ' + externalReference)
  }

  function check(record, id) {
    if (!/^pay_[a-zA-Z0-9]+$/.test(record?.id) || record.id !== id ||
        record.externalReference !== externalReference || record.customer !== customer ||
        record.value !== value || record.deleted === true)
      throw Error('divergência na conciliação ' + externalReference)
  }
  const payment = await request('criar','POST','payments',{
    customer, value, dueDate, billingType:'UNDEFINED', externalReference
  })
  check(payment,payment?.id)
  if (payment.status !== 'PENDING') throw Error('estado inicial inesperado ' + externalReference)
  await request('confirmar','POST','sandbox/payment/'+payment.id+'/confirm')
  const result = await request('consultar','GET','payments/'+payment.id)
  check(result,payment.id)
  if (!['RECEIVED','CONFIRMED'].includes(result.status))
    throw Error('confirmação pendente ' + externalReference)
  return {sandbox:true,realOperations:false,domain,externalReference,status:result.status}
}

if (import.meta.main) {
  try { console.log(await simulate(process.argv[2])) }
  catch (error) { console.error(error.message); process.exitCode=1 }
}
