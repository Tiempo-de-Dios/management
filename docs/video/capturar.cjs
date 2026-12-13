// Saca las capturas del video: la demo real de Management, en un perfil aparte que empieza de cero (no toca la demo del navegador).
// Uso: con la app corriendo en modo demo en localhost:5179,
//   <Electron> capturar.cjs   (por ejemplo el de proyectos/clon-propresenter/app/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron)
const { app, BrowserWindow, clipboard } = require('electron');
const fs = require('fs'), path = require('path');
app.commandLine.appendSwitch('lang', 'es-MX');
const PERFIL = path.join(require('os').tmpdir(), 'management-video-perfil');
fs.rmSync(PERFIL, { recursive: true, force: true });
app.setPath('userData', PERFIL);
const BASE = 'http://localhost:5179/';
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
process.on('unhandledRejection', (e) => { console.log('ERROR', (e && e.stack) || e); app.exit(1); });
app.on('window-all-closed', () => {});

async function ventana(movil) {
  const w = new BrowserWindow({ show: false, width: movil ? 390 : 1920, height: movil ? 844 : 1080, webPreferences: { offscreen: true } });
  const d = w.webContents.debugger;
  d.attach('1.3');
  const js = (c) => w.webContents.executeJavaScript(c);
  const ir = async (url, ms = 2500) => { await w.loadURL(url); await d.sendCommand('Emulation.setDeviceMetricsOverride', movil ? { width: 390, height: 844, deviceScaleFactor: 3, mobile: true } : { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false }); await esperar(ms); };
  const foto = async (n) => { await esperar(600); const s = await d.sendCommand('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'capturas', n + '.png'), Buffer.from(s.data, 'base64')); console.log('foto', n); };
  const clic = async (txt, i = 0) => { const ok = await js(`(() => { const b = [...document.querySelectorAll('button, a, summary')].filter(b => b.offsetParent && b.textContent.trim().includes(${JSON.stringify(txt)}))[${i}]; if (b) { b.scrollIntoView({block:'center'}); b.click(); } return !!b; })()`); if (!ok) console.log('NO ENCONTRÉ', txt); await esperar(1500); return ok; };
  const texto = () => js(`(document.querySelector('main') || document.body).innerText`);
  return { w, js, ir, foto, clic, texto };
}

app.whenReady().then(async () => {
  let e = await ventana(false);
  await e.ir(BASE + '#/', 4000);
  await e.clic('Líder del Ministerio A');
  await esperar(4000);
  await e.foto('tablero');

  // Concierto A: comitiva y link del grupo
  await e.js(`location.hash = '#/evento/e0000000-0000-0000-0000-00000000000a'`); await esperar(3000);
  await e.js(`scrollTo(0,0)`); await e.foto('evento');
  await e.js(`window.__copiado=''; navigator.clipboard.writeText = async (x) => { window.__copiado = x; }; document.execCommand = () => true; 0`);
  await e.clic('Copiar link');
  const linkGrupo = await e.js('window.__copiado');
  console.log('link grupo', linkGrupo);

  // El músico en su celular. Cada ventana trae su copia de la base: cierro la del líder para que no pise la respuesta.
  e.w.destroy(); await esperar(1500);
  const m = await ventana(true);
  await m.ir(linkGrupo.replace(/^https?:\/\/[^/]+\//, BASE), 4000);
  await m.clic('Español'); await esperar(1000);
  await m.foto('musico-1');
  console.log('--- musico\n', (await m.texto()).slice(0, 800));
  await m.clic('Luis');
  await m.foto('musico-2');
  console.log('--- musico 2\n', (await m.texto()).slice(0, 800));
  await m.clic('Voy');
  await m.foto('musico-3');
  console.log('--- musico 3\n', (await m.texto()).slice(0, 800));
  await esperar(1500); m.w.destroy(); await esperar(1500);
  e = await ventana(false);
  await e.ir(BASE + '#/evento/e0000000-0000-0000-0000-00000000000a', 4000);
  await e.clic('Confirmados'); await e.js(`scrollTo(0,0)`); await e.foto('evento-2');
  await e.clic('Todos');

  // Contratación de Colegio Guadalupe
  await e.js(`location.hash = '#/evento/e0000000-0000-0000-0000-0000000000c1/trato'`); await esperar(3500);
  await e.js(`scrollTo(0,0)`); await e.foto('contratacion');
  await e.js(`(() => { const s=[...document.querySelectorAll('select')].find(s=>[...s.options].some(o=>o.text.includes('Concierto de un día'))); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s, [...s.options].find(o=>o.text.includes('Concierto')).value); s.dispatchEvent(new Event('change',{bubbles:true})); })()`); await esperar(800);
  await e.js(`(() => { const l=[...document.querySelectorAll('label.field')].find(l=>l.querySelector('span')?.textContent.trim().toLowerCase()==='personas'); const i=l.querySelector('input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'8'); i.dispatchEvent(new Event('input',{bubbles:true})); i.scrollIntoView({block:'center'}); })()`); await esperar(1200);
  await e.foto('cotizacion');
  console.log('--- trato\n', (await e.texto()).slice(0, 2500));
  await e.js(`window.__copiado=''; navigator.clipboard.writeText = async (x) => { window.__copiado = x; }; document.execCommand = () => true; 0`);
  await e.clic('Copiar link');
  const linkCliente = await e.js('window.__copiado');
  console.log('link cliente', linkCliente);
  await e.js(`location.hash = '#/evento/e0000000-0000-0000-0000-00000000000b/trato'`); await esperar(3000);
  await e.clic('Agregar contratación'); await esperar(2000);
  await e.js(`(() => { const ins=[...document.querySelectorAll('input')].filter(i=>i.offsetParent); const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; const poner=(i,v)=>{set.call(i,v); i.dispatchEvent(new Event('input',{bubbles:true}));}; const l=(t)=>ins.find(i=>i.closest('label')?.innerText.toUpperCase().includes(t)); poner(l('CLIENTE'),'Parroquia San José'); poner(l('TELÉFONO'),'4421234567'); })()`); await esperar(500);
  await e.clic('Crear'); await esperar(2500);
  console.log('--- retiro tras agregar\n', (await e.texto()).slice(0, 1500));
  console.log('--- botones', await e.js(`[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim()).join(' | ')`));
  await e.js(`window.__copiado=''; navigator.clipboard.writeText = async (x) => { window.__copiado = x; }; 0`);
  await e.clic('Copiar link');
  const linkNuevo = await e.js('window.__copiado');
  console.log('link nuevo', linkNuevo);
  if (linkCliente) {
    const c = await ventana(true);
    await c.ir((linkNuevo || linkCliente).replace(/^https?:\/\/[^/]+\//, BASE), 4000);
    await c.clic('Español'); await esperar(1000);
    await c.js(`(() => { const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; const i=[...document.querySelectorAll('input')].find(i=>i.closest('label')?.innerText.toUpperCase().includes('CÓMO TE LLAMAS')); set.call(i,'Marta López'); i.dispatchEvent(new Event('input',{bubbles:true})); })()`);
    await c.clic('Concierto / Alabanza');
    await c.js(`scrollTo(0,0)`); await c.foto('cliente');
    await c.js(`scrollTo(0, 700)`); await c.foto('cliente-2');
    console.log('--- cliente\n', (await c.texto()).slice(0, 800));
  }

  await e.js(`location.hash = '#/ajustes'`); await esperar(3000);
  await e.js(`scrollTo(0,0)`); await e.foto('ajustes');
  app.exit(0);
});
