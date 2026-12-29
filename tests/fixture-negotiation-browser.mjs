import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

export async function checkNegotiationBrowser(origin, owner, truck, publication) {
  assert.equal(origin,'http://localhost:3100')
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try {
    async function open(cookie,path,width) {
      const context=await browser.newContext({viewport:{width,height:844},locale:'pt-BR'})
      const [name,...value]=cookie.split('=')
      assert.ok(name && value.length && value.join('='))
      await context.addCookies([{domain:new URL(origin).hostname,path:'/',name,value:value.join('='),httpOnly:true,secure:true,sameSite:'Strict'}])
      const page=await context.newPage()
      page.setDefaultTimeout(15000)
      await page.goto(origin+path,{waitUntil:'load',timeout:30000})
      return page
    }
    const button=(p,name)=>p.getByRole('button',{name}).click()
    const company=await open(owner,'/simulacao/publicar-frete',1280)
    await button(company,'Ver propostas')
    await button(company,/Abrir proposta/)
    await company.getByText('Coleta fictícia',{exact:true}).waitFor()
    await company.getByLabel('Preço (R$)').fill('145,30')
    await company.getByLabel('Condições fictícias').fill('Retorno fictício no navegador')
    await button(company,'Enviar proposta fictícia')
    await company.locator('li').filter({hasText:'Retorno fictício no navegador'}).getByText(/145,30/).waitFor()
    await button(company,'Voltar às propostas')
    await company.getByText('Propostas recebidas',{exact:true}).waitFor()

    const driver=await open(truck,'/simulacao/fretes',390)
    await driver.locator('#origem').selectOption({label:publication.origin})
    await driver.locator('#raio').selectOption('100')
    const results=driver.waitForResponse(r=>r.url().includes('/api/fixture/freights?'))
    await button(driver,'Aplicar filtros')
    const data=await (await results).json()
    const position=data.fretes.findIndex(x=>x.id===publication.id)
    assert.ok(position>=0)
    await driver.getByRole('button',{name:/Ver frete/}).nth(position).click()
    await button(driver,'Negociar / contato')
    await driver.getByText('Retorno fictício no navegador',{exact:true}).waitFor()
    await driver.getByLabel('Condições fictícias').fill('Proposta fictícia no celular')
    await button(driver,'Enviar proposta fictícia')
    await driver.getByText('Proposta fictícia no celular',{exact:true}).waitFor()
    await button(company,'Atualizar propostas')
    await button(company,/Abrir proposta/)
    await company.getByText('Proposta fictícia no celular',{exact:true}).waitFor()
    await button(driver,/Voltar à busca/)
    await driver.getByRole('heading',{name:'Buscar fretes'}).waitFor()
    await company.getByRole('link',{name:'Operações',exact:true}).click()
    await company.getByRole('heading',{name:'Minhas operações'}).waitFor()
    await company.getByText('Propostas recebidas: 1',{exact:true}).waitFor()
    await company.getByRole('heading',{name:'Contratos de motoristas'}).waitFor()
    await company.getByRole('heading',{name:'Contratos de ajudantes'}).waitFor()
    await company.getByRole('button',{name:'Abrir contrato'}).first().click()
    await company.getByRole('heading',{name:'Contrato e execução'}).waitFor()
    await company.getByText('Selecionado em simulação',{exact:true}).waitFor()
    await button(company,'Voltar aos contratos')
    await company.getByRole('link',{name:'Abrir frete',exact:true}).click()
    await company.getByRole('heading',{name:'Propostas e negociação'}).waitFor()
    await company.getByRole('button',{name:/Abrir proposta/}).waitFor()

  } finally { await browser.close() }
}
