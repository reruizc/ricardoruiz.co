// Prueba sin red de navegación, cambio de candidatura y puestos municipales.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const {chromium} = await import('playwright').catch(() => import(process.env.PLAYWRIGHT_PATH));
const dist = process.env.LEAFLET_DIST || 'node_modules/leaflet/dist';
const browser = await chromium.launch();
try {
for (const width of [1280,375]) {
  const p = await browser.newPage({viewport:{width,height:810},reducedMotion:'reduce'});
  const errores = [];
  p.on('pageerror', e => errores.push(e.message));
  p.setDefaultTimeout(3500);
  const geo = {type:'FeatureCollection',features:[{type:'Feature',properties:{mpio_cnmbr:'PUEBLO',mun_elec:'033'},geometry:{type:'Polygon',coordinates:[[[-75,5],[-74,5],[-74,6],[-75,6],[-75,5]]]}}]};
  await p.route('**',async r => {
    const u = new URL(r.request().url());
    if (u.pathname.endsWith('01.json') && u.pathname.includes('Departamentos-mps')) return r.fulfill({json:geo});
    if (u.pathname.includes('leaflet.min.')) {
      const ext = u.pathname.split('.').pop();
      return r.fulfill({path:dist+'/leaflet.'+ext});
    }
    if (u.hostname==='local.test' && /\.(js|html|css|json)$/.test(u.pathname)) {
      const path = process.cwd()+decodeURIComponent(u.pathname);
      if (await readFile(path).then(()=>true,()=>false)) return r.fulfill({path});
    }
    return r.abort();
  });
  const url = 'https://local.test/candidato-360.html';
  await p.goto(url);
  await p.waitForFunction(()=>window.L && window.showNewWizardStep);
  await p.evaluate(()=>{
    showScreen('new'); showNewWizardStep(1); showNewWizardStep(2);
  });
  await p.goBack();
  await p.waitForFunction(()=>history.state.c360.paso===1);
  await p.locator('.nav-back').first().click();
  await p.waitForFunction(()=>history.state.c360.paso===0);
  await p.goForward();
  assert.equal(await p.evaluate(()=>[...document.querySelectorAll('.new-wizard-step')].findIndex(x=>x.classList.contains('active'))),1);
  const cambio = await p.evaluate(()=>{
    abrirRutaCandidato({nombre:'Prueba Uno',corp:'CONCEJO',partido:'UNO'});
    document.querySelector('input[name="avalRuta"][value="indeciso"]').checked = true;
    abrirRutaCandidato({nombre:'Prueba Dos',corp:'CONCEJO',partido:'DOS'});
    return [$('campaignParty').value,!!document.querySelector('input[name="avalRuta"]:checked')];
  });
  assert.deepEqual(cambio,['DOS',false]);
  await p.evaluate(async ()=>{
    showScreen('crm'); C360Plan.portada(); C360Plan.abrir('planeacion');
    window.puestosPorBarrio = async ()=>({
      '010330101':{barrio:'Centro',lat:5.52,lng:-74.52,censo:50},
      '010330102':{barrio:'Centro',lat:5.53,lng:-74.53,censo:40},
      '010330103':{barrio:'Rural',lat:0,lng:0,censo:20}
    });
    await renderTerritorioDeCampana({corp:'concejo',departamento:'01',municipio:'PUEBLO'});
  });
  const btn = p.locator('#crmMap [data-level="puestos"]');
  await btn.click();
  await p.waitForFunction(()=>window.document.querySelectorAll('#crmBreakdown button').length===3);
  await p.waitForTimeout(350);
  assert.equal(await p.evaluate(()=>crmBarrioLayer.getLayers().filter(l=>l.getLatLng && crmLeafletMap.getBounds().contains(l.getLatLng())).length),2);
  assert.equal(await p.locator('#crmBreakdown button:disabled').count(),1);
  await p.evaluate(()=>{document.body.style.paddingBottom='1100px'; $('crmMap').scrollIntoView({behavior:'instant'});});
  assert.ok(await p.evaluate(()=>document.elementFromPoint(innerWidth/2,15)?.closest('.topbar,.electoral-nav')!=null),'barra superior');
  await p.goBack();
  await p.waitForFunction(()=>!!document.querySelector('#crmMap [data-level="territorio"].active'));
  assert.equal(await p.locator('#crmBreakdown button').count(),0);
  await p.evaluate(()=>{
    MAPA_MUNICIPAL.mesas = MAPA_MUNICIPAL.mesas.slice(0,1);
  });
  await btn.click();
  await p.waitForFunction(()=>document.querySelectorAll('#crmBreakdown button').length===1);
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>crmLeafletMap.getZoom()),16);
  await p.locator('.nav-back').first().click();
  await p.waitForFunction(()=>!!document.querySelector('#crmMap [data-level="territorio"].active'));
  await p.goBack();
  await p.waitForFunction(()=>document.querySelector('#crm.plan-portada'));
  await p.evaluate(()=>{
    C360Cand.recibir({cupo:2,cand:1,candidaturas:[{n:1,nombre:'Uno'},{n:2,nombre:'Dos'}]});
    C360Cand.ir(2);
  });
  await p.waitForURL('**/*cand=2*');
  await p.waitForFunction(()=>window.C360Cand?.n===2);
  await p.goBack();
  await p.waitForFunction(()=>window.C360Cand?.n===1);
  assert.deepEqual(errores,[]);
  console.log(width,'OK');
  await p.close();
}
} finally { await browser.close(); }
