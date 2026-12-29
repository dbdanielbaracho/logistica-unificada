import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate } from '../scripts/asaas-sandbox.mjs'

const env={ LU_ASAAS_MODE:'sandbox', LU_ASAAS_SANDBOX_KEY:'$aact_hmlg_'+'test',LU_ASAAS_SANDBOX_CUSTOMER:'cus_test' }
function mock(change={},status='CONFIRMED'){
  const calls=[]
  let payment
  async function send(url,opts){
    calls.push([url,opts.method])
    assert.equal(opts.redirect,'error')
    assert.equal(opts.headers.access_token,env.LU_ASAAS_SANDBOX_KEY)
    if(calls.length===1) payment={...JSON.parse(opts.body),id:'pay_test',status:'PENDING'}
    return Response.json(calls.length===3?{...payment,status,...change}:payment)
  }
  return {send,calls}
}
for(const domain of ['frete','profissional']) test('sandbox '+domain,async()=>{
  const {send,calls}=mock()
  const result=await simulate(domain,env,send)
  assert.equal(result.realOperations,false)
  assert.match(result.externalReference,new RegExp('^lu-'+domain+'-'))
  const base='https://api-sandbox.asaas.com/v3/'
  assert.deepEqual(calls,[[base+'payments','POST'],[base+'sandbox/payment/pay_test/confirm','POST'],[base+'payments/pay_test','GET']])
})
for(const [key,value] of Object.entries({NODE_ENV:'production',RAILWAY_ENVIRONMENT_NAME:'production',LU_ASAAS_MODE:'live',LU_ASAAS_SANDBOX_KEY:'invalid',LU_ASAAS_SANDBOX_CUSTOMER:'../'}))
  test('recusa '+key,async()=>{
    const {send,calls}=mock()
    await assert.rejects(simulate('frete',{...env,[key]:value},send),/não configurado/)
    assert.equal(calls.length,0)
  })
for(const [key,value] of Object.entries({customer:'cus_other',externalReference:'lu-other',value:11,id:'pay_other',deleted:true,status:'PENDING'}))
  test('divergência '+key,async()=>assert.rejects(simulate('profissional',env,mock({[key]:value}).send),/divergência|pendente/))
test('sem nova tentativa nem exposição da resposta',async()=>{
  let count=0
  await assert.rejects(simulate('frete',env,async()=>{count++;return new Response('private',{status:401})}),
    error=>error.message.includes('401')&&!error.message.includes('private'))
  assert.equal(count,1)
})
test('recusa domínio misto',async()=>assert.rejects(simulate('ambos',env),/domínio/))
