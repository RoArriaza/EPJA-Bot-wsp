// EPJA LGM — Menús editables, bandeja humana, avisos y estadísticas, versión 2.5
// Copia de referencia para replicación; adaptar configuración y aviso de privacidad antes de desplegar.
// No contiene credenciales. Reutiliza las vinculaciones y variables actuales.

// Menús editables desde Google Docs. No contiene credenciales.
const areas = ['Matrículas EPJA', 'Exámenes libres', 'Información general'];
const normal = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
const words = s => normal(s).split(' ').filter(Boolean);
const contains = (s, p) => (' ' + s + ' ').includes(' ' + p + ' ');
const yes = v => ['si', 'yes'].includes(normal(v));
const numberFor = i => { let n = i + 1; if (n >= 8) n += 2; return n; };
const pathParts = s => String(s).split(/\s+\/\s+|\s*>\s*|\s*→\s*/u).map(x => x.trim()).filter(Boolean);
const ROOT = '@inicio';
const defaults = {
  'Bienvenida': '¡Hola! Soy el asistente virtual del Liceo Gabriela Mistral. ¿En qué puedo ayudarte?',
  'Información pendiente': 'Esta información todavía no está confirmada. Puedes elegir otra consulta del menú.',
  'Consulta no reconocida': 'No logré identificar tu consulta. Elige una opción del menú o escribe tu pregunta de otra manera.',
  'Atención humana': 'Puedes regresar al menú automático con 0 sin cerrar tu solicitud. Escribe 9 para retomar la atención humana.',
  'Atención humana no disponible': 'En este momento la atención humana no está disponible. Puedes continuar consultando al asistente.',
  'Adjuntos': 'No puedo interpretar fotos, audios ni archivos. Escribe tu consulta o elige una opción del menú.',
  'Título del menú principal': 'Menú principal',
  'Texto para elegir una opción': 'Escribe el número o tu pregunta.',
  'Nombre de volver atrás': 'Volver atrás',
  'Nombre de menú principal': 'Menú principal',
  'Nombre de atención humana': 'Atención humana',
  'Sin opciones disponibles': 'No hay opciones publicadas en este apartado. Puedes volver al menú anterior o al inicio.',
  'Opciones actualizadas': 'Las opciones cambiaron desde tu última consulta. Te muestro el menú actualizado.',
  'Elegir tema': 'Elige el tema para que pueda darte la respuesta correcta.',
  'Elegir área': 'Elige el área a la que corresponde tu consulta.'
};
function setting(data, key) { return data.cfg[key] || defaults[key] || ''; }
function message(data, key) {
  const value = setting(data, key);
  // Un texto antiguo puede invitar a pulsar 9. Con atención desactivada usamos
  // el mensaje neutral completo, nunca cortamos frases del texto institucional.
  if (!data.human && ['Información pendiente', 'Consulta no reconocida', 'Adjuntos'].includes(key)
      && /(?:\b9\b|atenci[oó]n humana|consultar con el equipo)/iu.test(value)) return defaults[key];
  return value;
}
function distOne(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, errors = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++errors > 1) return false;
    if (a.length >= b.length) i++;
    if (b.length >= a.length) j++;
  }
  return errors + (i < a.length || j < b.length ? 1 : 0) <= 1;
}
function score(text, keys) {
  const tokens = words(text); let best = 0;
  for (const key of keys) {
    if (contains(text, key)) best = Math.max(best, key.includes(' ') ? 4 + words(key).length : 3);
    else if (!key.includes(' ') && key.length >= 5 && tokens.some(w => w.length >= 5 && distOne(key, w))) best = Math.max(best, 2);
  }
  return best;
}
function readCatalog(catalog) {
  const allowedAdmin = new Set([...Object.keys(defaults), 'Atención humana disponible', 'Opciones del menú principal', 'Mostrar temas pendientes', 'Año académico', ...areas.map(a => 'Nombre de ' + a)]);
  const cfg = Object.fromEntries([...(catalog['Configuración'] || []), ...(catalog['Administración'] || []).filter(r => allowedAdmin.has(String(r[0]).trim()))]
    .filter(r => r[0]).map(r => [String(r[0]).trim(), String(r[1] ?? '').trim()]));
  const human = yes(cfg['Atención humana disponible']);
  const pending = yes(cfg['Mostrar temas pendientes']);
  /** @typedef {{id:string, label:string, children:string[], area:string|null, parent?:string, item?:{title:string,reply:string,status:string,keys:string[]}}} MenuNode */
  /** @type {Map<string, MenuNode>} */
  const nodes = new Map([[ROOT, { id: ROOT, label: cfg['Título del menú principal'] || defaults['Título del menú principal'], children: [], area: null }]]);
  const problems = [];
  for (const area of areas) {
    /** @type {MenuNode} */
    const areaNode = { id: 'area:' + normal(area), label: cfg['Nombre de ' + area] || area, area, children: [], parent: ROOT };
    nodes.set(areaNode.id, areaNode);
    for (const row of catalog[area] || []) {
      const parts = pathParts(row[0]); if (!parts.length) continue;
      let parent = areaNode, path = [];
      for (const label of parts) {
        path.push(normal(label));
        const id = areaNode.id + '/' + path.join('/');
        let node = nodes.get(id);
        if (!node) {
          node = { id, label, area, children: [], parent: parent.id };
          nodes.set(id, node); parent.children.push(id);
        }
        parent = node;
      }
      if (parent.item) { problems.push('Tema repetido: ' + area + ' / ' + row[0]); continue; }
      const status = String(row[2] ?? '').trim().toUpperCase();
      const response = String(row[1] ?? '').trim();
      parent.item = { title: String(row[0]).trim(), reply: response, status,
        keys: [parts.at(-1), ...String(row[3] ?? '').split(';')].map(normal).filter(Boolean) };
      if (response.length > 3000) problems.push('Respuesta de más de 3.000 caracteres: ' + row[0]);
      if (status === 'PUBLICAR' && !response && !parent.children.length) problems.push('Respuesta vacía: ' + row[0]);
    }
  }
  const eligible = id => {
    const visited = new Set();
    while (id && id !== ROOT) {
      const node = nodes.get(id); if (!node || visited.has(id)) return false;
      visited.add(id);
      if (node.item && !['PUBLICAR', ...(pending ? ['PENDIENTE'] : [])].includes(node.item.status)) return false;
      // Un padre PENDIENTE no permite abrir por consulta directa sus descendientes.
      if (visited.size > 1 && node.item?.status === 'PENDIENTE') return false;
      id = node.parent;
    }
    return true;
  };
  // Una rama implícita es visible si tiene al menos un descendiente publicado.
  const visible = id => {
    const node = nodes.get(id); if (!node || !eligible(id)) return false;
    if (node.item) return true;
    if (id === ROOT) return true;
    return node.children.some(visible);
  };
  const configured = Object.hasOwn(cfg, 'Opciones del menú principal');
  const entries = configured ? cfg['Opciones del menú principal'].split(/\r?\n|;/).map(x => x.trim()).filter(Boolean) : areas;
  const rootIds = [];
  for (let text of entries) {
    text = text.replace(/^\s*(?:[-•]\s+|\d+[.)]\s+)/u, '');
    const key = normal(text);
    if (['atencion humana', normal(cfg['Nombre de atención humana'] || '')].filter(Boolean).includes(key)) continue;
    const exactArea = areas.find(a => [normal(a), normal(cfg['Nombre de ' + a])].includes(key));
    const hits = exactArea ? [nodes.get('area:' + normal(exactArea))] : [...nodes.values()].filter(n => n.item &&
      [normal(n.label), normal(n.item.title), normal(n.area + ' / ' + n.item.title)].includes(key));
    if (hits.length !== 1) { problems.push('Opción inexistente o ambigua del menú principal: ' + text); continue; }
    if (visible(hits[0].id) && !rootIds.includes(hits[0].id)) rootIds.push(hits[0].id);
  }
  nodes.get(ROOT).children = rootIds;
  return { cfg, human, pending, nodes, visible, problems };
}
function nav(data, isRoot = false) {
  const lines = [];
  if (!isRoot) lines.push('8. ' + setting(data, 'Nombre de volver atrás'), '0. ' + setting(data, 'Nombre de menú principal'));
  if (data.human) lines.push('9. ' + setting(data, 'Nombre de atención humana'));
  return lines.join('\n');
}
function choices(data, id) {
  const node = data.nodes.get(id);
  if (node?.item?.status === 'PENDIENTE') return [];
  return (node?.children || []).filter(data.visible).slice(0, 30);
}
function render(data, id, header = '') {
  const node = data.nodes.get(id) || data.nodes.get(ROOT);
  const list = choices(data, node.id);
  const isRoot = node.id === ROOT;
  const title = node.area && !node.id.includes('/') && node.area === areas[0] && data.cfg['Año académico']
    ? node.label + ' ' + data.cfg['Año académico'] : node.label;
  const ready = node.item?.status === 'PUBLICAR' && !!node.item.reply && node.item.reply.length <= 3000;
  const body = node.item ? (ready ? node.item.reply : list.length && node.item.status === 'PUBLICAR' ? '' : message(data, 'Información pendiente')) : '';
  let text = [header, (isRoot || list.length) ? title : '', body,
    list.map((child, i) => numberFor(i) + '. ' + data.nodes.get(child).label).join('\n'),
    !body && !list.length ? setting(data, 'Sin opciones disponibles') : '',
    nav(data, isRoot), (isRoot || list.length) ? setting(data, 'Texto para elegir una opción') : ''].filter(Boolean).join('\n\n');
  if (text.length > 3000) {
    // Fallar con un aviso íntegro en vez de entregar una respuesta institucional cortada.
    text = [defaults['Información pendiente'], nav(data, isRoot)].filter(Boolean).join('\n\n');
    data.problems.push('Mensaje completo supera 3.000 caracteres: ' + node.label);
  }
  return { text, choices: list };
}
function decodeState(state, data) {
  let cursor = ROOT, trail = [], selected = null;
  if (areas.includes(state?.area)) cursor = 'area:' + normal(state.area);
  else if (typeof state?.area === 'string' && state.area.length <= 24000) {
    try {
      const saved = JSON.parse(state.area);
      if (saved.v === 2 && typeof saved.cursor === 'string') {
        cursor = saved.cursor;
        trail = Array.isArray(saved.trail) ? saved.trail.filter(x => typeof x === 'string').slice(-20) : [];
        selected = Array.isArray(saved.choices) ? saved.choices.filter(x => typeof x === 'string').slice(0, 30) : null;
      }
    } catch { /* Una sesión antigua o dañada vuelve al inicio. */ }
  }
  if (!data.visible(cursor)) { cursor = ROOT; trail = []; selected = null; }
  return { cursor, trail, selected, pause: Number(state?.pausedUntil) || 0 };
}
const greetings = new Set(['hola', 'buenas', 'buenos dias', 'buenas tardes', 'buenas noches', 'saludos', 'hola buenas', 'buen dia']);
function reply(raw, state, catalog, now = Date.now(), humanAvailable = true) {
  const data = readCatalog(catalog), text = normal(raw);
  data.human = data.human && humanAvailable;
  const saved = decodeState(state, data);
  let { cursor, trail, selected, pause } = saved;
  const home = ['0', 'menu', 'inicio', 'menu inicial', 'menu principal', normal(setting(data, 'Nombre de menú principal'))].includes(text);
  const back = ['8', 'atras', 'volver', 'volver atras', 'regresar', 'anterior', 'menu anterior', normal(setting(data, 'Nombre de volver atrás'))].includes(text);
  const explicitHuman = ['9', 'humano', 'persona', 'atencion humana', 'retomar atencion humana', 'hablar con una persona', 'hablar con el equipo', normal(setting(data, 'Nombre de atención humana'))].includes(text);
  const human = explicitHuman || /(?:hablar|comunicarme|contactar) con (?:una persona|alguien|el equipo|un funcionario)/u.test(text);
  const encode = (id, history, options) => id === ROOT && !history.length && options === null ? null
    : JSON.stringify({ v: 2, cursor: id, trail: history.slice(-20), choices: options });
  const emit = (id, history, header = '', pausedUntil = 0, kind = 'normal') => {
    const screen = render(data, id, header);
    return { text: screen.text, state: { area: encode(id, history, screen.choices), pausedUntil }, report: {area: data.nodes.get(id)?.area || 'Menú principal', kind} };
  };
  const go = (id, header = '') => emit(id, id === cursor ? trail : [...trail, cursor], header);
  if (home || greetings.has(text) && !(data.human && pause > now)) return emit(ROOT, [], greetings.has(text) ? setting(data, 'Bienvenida') : '');
  if (back) {
    while (trail.length) { const prev = trail.pop(); if (data.visible(prev)) return emit(prev, trail); }
    const parent = data.nodes.get(cursor)?.parent;
    return emit(parent && data.visible(parent) ? parent : ROOT, []);
  }
  // Al cerrar la atención humana, ninguna pausa antigua puede dejar mudo al bot.
  if (!data.human) pause = 0;
  if (data.human && pause > now && !explicitHuman) return { text: null, state: { area: encode(cursor, trail, selected), pausedUntil: pause } };
  if (human) return emit(cursor, trail, message(data, data.human ? 'Atención humana' : 'Atención humana no disponible'), data.human ? now + 86400000 : 0, data.human ? 'human_available' : 'human_unavailable');
  if (!text) return emit(cursor, trail, message(data, 'Adjuntos'), 0, 'attachment');
  if (/^\d{1,2}$/u.test(text)) {
    const n = Number(text), index = Array.from({ length: 30 }, (_, i) => i).find(i => numberFor(i) === n);
    const options = selected ?? choices(data, cursor);
    const id = index === undefined ? null : options[index];
    if (id && data.visible(id) && choices(data, cursor).includes(id)) return go(id);
    return emit(cursor, trail, id ? setting(data, 'Opciones actualizadas') : message(data, 'Consulta no reconocida'), 0, id ? 'normal' : 'unrecognized');
  }
  const visibleAreas = areas.map(a => data.nodes.get('area:' + normal(a))).filter(n => data.visible(n.id));
  const areaMatches = visibleAreas.filter(n => [normal(n.area), normal(n.label)].includes(text)
    || (n.area === areas[0] && text === normal('Hola, quisiera recibir información sobre el proceso de matrícula EPJA 2027.'))
    || n.area === areas[0] && /^(?:hola )?(?:quiero |quisiera |necesito )?(?:informacion (?:sobre |de )?)?(?:matriculas?(?: epja)?|epja)(?: 20\d\d)?$/u.test(text)
    || n.area === areas[1] && /^(?:hola )?(?:quiero |quisiera |necesito )?(?:informacion (?:sobre |de )?)?examenes? libres?$/u.test(text));
  if (areaMatches.length === 1) return go(areaMatches[0].id);
  // Primero buscar en el menú que se está mostrando; las consultas directas
  // siguen disponibles para todos los temas PUBLICAR aunque no estén en inicio.
 const scopedArea = data.nodes.get(cursor)?.area;
const preferredArea = /\b(?:examen(?:es)? libres?|validar estudios|validacion de estudios)\b/u.test(text)
  ? areas[1]
  : /\b(?:matriculas?|epja|estudiar)\b/u.test(text)
    ? areas[0]
    : scopedArea;

const candidates = [...data.nodes.values()]
  .filter(n => n.item && data.visible(n.id))
  .map(n => ({
    node: n,
    score: score(text, n.item.keys) + (preferredArea === n.area ? 0.2 : n.area === areas[0] ? 0.1 : 0)
  }))
  .filter(x => x.score >= 2)
  .sort((a, b) => b.score - a.score);
  if (candidates.length) {
    const tied = candidates.filter(x => x.score === candidates[0].score);
    if (tied.length === 1) return go(tied[0].node.id);
    const area = tied.every(x => x.node.area === tied[0].node.area) ? tied[0].node.area : null;
    return area ? go('area:' + normal(area), setting(data, 'Elegir tema')) : emit(ROOT, [], setting(data, 'Elegir área'));
  }
  return emit(cursor, trail, message(data, 'Consulta no reconocida'), 0, 'unrecognized');
}

// Lector del alimentador: mantiene Área, Tema, Estado, Palabras clave y Respuesta.
function findTab(tabs, tabId) {
  for (const tab of tabs || []) {
    if (tab.tabProperties?.tabId === tabId) return tab;
    const found = findTab(tab.childTabs, tabId); if (found) return found;
  }
  return null;
}
function findAdminTab(tabs) {
  for (const tab of tabs || []) {
    if (normal(tab.tabProperties?.title) === 'administracion del bot') return tab;
    const found = findAdminTab(tab.childTabs); if (found) return found;
  }
  return null;
}
function paragraphs(doc, tabId) {
  const tab = tabId ? findTab(doc.tabs, tabId) : doc.tabs?.[0];
  const body = tabId ? tab?.documentTab?.body?.content : doc.body?.content || tab?.documentTab?.body?.content;
  if (!Array.isArray(body)) throw Error(tabId ? 'Configured tab unavailable' : 'Missing document body');
  const walk = elements => elements.flatMap(el => el.paragraph
    ? [el.paragraph.elements.map(e => e.textRun?.content || '').join('')]
    : el.table ? el.table.tableRows.flatMap(row => row.tableCells.flatMap(cell => walk(cell.content))) : []);
  return walk(body).join('').split(/\r?\n/u);
}
function parseGuion(lines) {
  const result = Object.fromEntries(['Configuración', 'Administración', ...areas].map(a => [a, []]));
  let area = null, item = null, field = null, collecting = false;
  const flush = () => {
    if (item && areas.includes(area)) result[area].push([item.title, item.response.trim(), item.status, item.keys]);
    if (field && ['Configuración', 'Administración'].includes(area)) result[area].push([field.key, field.value.trim()]);
    item = null; field = null; collecting = false;
  };
  for (const line of lines) {
    const t = line.trim(); let m;
    if ((m = t.match(/^Área:\s*(.*)$/iu))) { flush(); area = Object.keys(result).find(a => normal(a) === normal(m[1])) || null; continue; }
    if (!area) continue;
    if (['Configuración', 'Administración'].includes(area)) {
      if ((m = t.match(/^Campo:\s*(.*)$/iu))) { flush(); field = { key: m[1].trim(), value: '' }; continue; }
      if (field && (m = t.match(/^Valor:\s*(.*)$/iu))) { field.value = m[1]; collecting = true; continue; }
      if (field && collecting) field.value += '\n' + line;
      continue;
    }
    if ((m = t.match(/^Tema:\s*(.*)$/iu))) { flush(); item = { title: m[1].trim(), status: 'PENDIENTE', keys: '', response: '' }; continue; }
    if (!item) continue;
    if ((m = t.match(/^Estado:\s*(.*)$/iu))) { item.status = m[1].trim().toUpperCase(); collecting = false; continue; }
    if ((m = t.match(/^Palabras clave:\s*(.*)$/iu))) { item.keys = m[1]; collecting = false; continue; }
    if ((m = t.match(/^Respuesta:\s*(.*)$/iu))) { item.response = m[1]; collecting = true; continue; }
    if (collecting) item.response += '\n' + line;
  }
  flush();
  if (result['Configuración'].filter(r => r[0] === 'Bot activo').length !== 1) throw Error('Invalid bot control');
  for (const a of areas) if (!result[a].length) throw Error('Missing area: ' + a);
  for (const a of areas) for (const row of result[a]) {
    // Solo eliminar el marcador de la plantilla, no textos reales entre corchetes.
    if (/^\[?\s*escribir aqu[ií]\s*\]?$/iu.test(row[1]) || /^\[\s*\]$/u.test(row[1])) row[1] = '';
  }
  return result;
}

function parseAdministration(lines) {
  const fields = []; let enabled = false, field = null, collecting = false;
  const flush = () => { if (field) fields.push([field.key, field.value.trim()]); field = null; collecting = false; };
  for (const line of lines) {
    const text = line.trim(); let match;
    if ((match = text.match(/^Área:\s*(.*)$/iu))) { flush(); enabled = normal(match[1]) === 'administracion'; continue; }
    if (!enabled) continue;
    if ((match = text.match(/^Campo:\s*(.*)$/iu))) { flush(); field = { key: match[1].trim(), value: '' }; continue; }
    if (field && (match = text.match(/^Valor:\s*(.*)$/iu))) { field.value = match[1]; collecting = true; continue; }
    if (field && collecting) field.value += '\n' + line;
  }
  flush(); return fields;
}


// worker.mjs
const enc = new TextEncoder();
const base64url=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const b64str=s=>base64url(enc.encode(s));
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
let cache=null, token=null;
async function hmac(key,body){
 const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const bytes=await crypto.subtle.sign('HMAC',k,typeof body==='string'?enc.encode(body):body);
 return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
}
function safeEq(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
async function accessToken(env){
 if(token&&token.exp>Date.now()+60000)return token.value;
 const credentials=JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON);
 const now=Math.floor(Date.now()/1000);
 const assertion=b64str(JSON.stringify({alg:'RS256',typ:'JWT'}))+'.'+b64str(JSON.stringify({iss:credentials.client_email,scope:'https://www.googleapis.com/auth/documents.readonly',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600}));
 const key=Uint8Array.from(atob(credentials.private_key.replace(/-----[^-]+-----|\s/g,'')),c=>c.charCodeAt(0));
 const imported=await crypto.subtle.importKey('pkcs8',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
 const signed=assertion+'.'+base64url(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',imported,enc.encode(assertion)));
 const res=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:signed})});
 if(!res.ok)throw Error('Google auth rejected');
 const j=await res.json();token={value:j.access_token,exp:Date.now()+Number(j.expires_in)*1000};return token.value;
}
async function catalog(env){
 if(!env.DOCUMENT_ID || !env.DOCUMENT_TAB_ID) throw Error('Configure DOCUMENT_ID and DOCUMENT_TAB_ID');
 if(cache&&Date.now()-cache.at<30000)return cache.value;
 const r=await fetch('https://docs.googleapis.com/v1/documents/'+encodeURIComponent(env.DOCUMENT_ID)+'?includeTabsContent=true',{headers:{Authorization:'Bearer '+await accessToken(env)}});
 if(!r.ok)throw Error('Docs response unavailable');
 const doc=await r.json();
 const entry=parseGuion(paragraphs(doc,env.DOCUMENT_TAB_ID));
 const adminTab=findAdminTab(doc.tabs);
 if(adminTab)entry['Administración'].push(...parseAdministration(paragraphs(doc,adminTab.tabProperties.tabId)));
 cache={at:Date.now(),value:entry};return entry;
}
// Estadísticas agregadas: no se registra texto, teléfono, ID de contacto ni mensaje.
const REPORT_TZ = 'America/Santiago';
const REPORT_CLOCK = new Intl.DateTimeFormat('en-CA',{timeZone:REPORT_TZ,year:'numeric',month:'2-digit',day:'2-digit'});
function reportDay(at=Date.now()){
 const parts=Object.fromEntries(REPORT_CLOCK.formatToParts(new Date(at)).map(p=>[p.type,p.value]));
 return parts.year+'-'+parts.month+'-'+parts.day;
}
const REPORT_START_DAY='0000-00-00';
// La lista de teléfonos de prueba es un secreto de configuración, no código.
// Los números pueden separarse por comas, punto y coma o saltos de línea.
function reportExclusions(env){
 const raw=env.REPORT_EXCLUDED_NUMBERS;
 if(typeof raw!=='string'||!raw.trim())return null;
 if(raw.trim()==='NONE')return new Set();
 const values=raw.split(/[,;\n]+/).map(v=>v.trim()).filter(Boolean);
 const normalized=values.map(v=>v.replace(/[+\s()-]/g,''));
 if(!normalized.length||normalized.some(v=>!/^\d{5,20}$/.test(v)))return null;
 return new Set(normalized);
}
function reportIncludes(env,phone){
 const excluded=reportExclusions(env);
 return !!(excluded&&typeof phone==='string'&&/^\d{5,20}$/.test(phone)&&!excluded.has(phone));
}
const reportStartStmt=(env,at)=>env.DB.prepare("INSERT OR IGNORE INTO report_daily(day,metric,category,total) VALUES(?,'coverage_start','',?)").bind(REPORT_START_DAY,at);
async function recordStats(env,at,items=[],phone=null){
 // Sin una lista válida, no iniciar ni modificar las estadísticas oficiales.
 // Las acciones que pertenecen a un contacto requieren un número no excluido.
 if(items.length?!reportIncludes(env,phone):!reportExclusions(env))return;
 // No detener respuestas, avisos ni limpieza si la tabla estadística no está disponible.
 try {
  const day=reportDay(at);
  const stmts=[reportStartStmt(env,at)];
  for(const [metric,category=''] of items){
   stmts.push(env.DB.prepare('INSERT INTO report_daily(day,metric,category,total) VALUES(?,?,?,1) ON CONFLICT(day,metric,category) DO UPDATE SET total=total+1').bind(day,metric,category));
  }
  await env.DB.batch(stmts);
 } catch { console.error('Report statistics write failed'); }
}
async function recordInteraction(env,at,result,phone){
 if(!result?.report)return;
 const {area,kind}=result.report;
 const items=[['automatic_interaction',areas.includes(area)?area:'Menú principal']];
 if(kind==='unrecognized')items.push(['unrecognized']);
 if(kind==='attachment')items.push(['attachment']);
 if(kind==='human_available'||kind==='human_unavailable')items.push(['human_requested',kind==='human_available'?'available':'unavailable']);
 await recordStats(env,at,items,phone);
}
function validReportDate(s){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return false;
 const dt=new Date(s+'T00:00:00Z');
 return Number.isFinite(dt.getTime())&&dt.toISOString().slice(0,10)===s;
}
// API de solo lectura, desactivada hasta crear el secreto REPORT_API_TOKEN.
// No se aceptan secretos en la URL ni se consulta ninguna tabla con datos de usuarios.
async function reportData(request,env,url){
 const secret=env.REPORT_API_TOKEN;
 if(typeof secret!=='string'||secret.length<32)return json({error:'Not found'},404);
 if(request.method!=='GET')return json({error:'Method not allowed'},405);
 if(!safeEq(request.headers.get('Authorization'),'Bearer '+secret))return json({error:'Forbidden'},403);
 if(!reportExclusions(env))return json({error:'Statistics exclusions not configured'},503);
 const from=url.searchParams.get('from'),to=url.searchParams.get('to');
 if(!validReportDate(from)||!validReportDate(to)||from>to||Date.parse(to)-Date.parse(from)>30*86400000)
  return json({error:'Invalid date interval (maximum 31 calendar days)'},400);
 try {
  const [start,rows]=await env.DB.batch([
   env.DB.prepare("SELECT total FROM report_daily WHERE day=? AND metric='coverage_start' AND category=''").bind(REPORT_START_DAY),
   env.DB.prepare('SELECT day,metric,category,total FROM report_daily WHERE day BETWEEN ? AND ? ORDER BY day,metric,category').bind(from,to)
  ]);
  const first=start.results?.[0]?.total;
  return json({version:1,timezone:REPORT_TZ,from,to,coverage_started_at:Number.isFinite(first)?new Date(first).toISOString():null,rows:rows.results||[]});
 } catch { console.error('Report statistics read failed'); return json({error:'Statistics unavailable'},503); }
}
const monthKey=()=>new Date().toISOString().slice(0,7);
// fail closed: counts attempts rather than successful deliveries, no templates, no outbound initiation
async function reserveQuota(env){
 const limit=Math.max(0,Math.min(700,Number(env.MONTHLY_LIMIT||0)||0));
 if(!limit)return false;
 const r=await env.DB.prepare('INSERT INTO quotas(month,sent) VALUES(?,1) ON CONFLICT(month) DO UPDATE SET sent=sent+1 WHERE sent<?').bind(monthKey(),limit).run();
 return r.meta.changes===1;
}
async function send(env,to,body,source='automatic'){
 const at=Date.now();let outcome='unknown';
 try {
 if(!await reserveQuota(env)){outcome='quota';return false;}
 const r=await fetch('https://graph.facebook.com/'+env.GRAPH_VERSION+'/'+env.PHONE_NUMBER_ID+'/messages',{method:'POST',headers:{Authorization:'Bearer '+env.WHATSAPP_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',recipient_type:'individual',to,type:'text',text:{preview_url:false,body:body.slice(0,4096)}})});
if(!r.ok){
 const details = await r.json().catch(()=>null);
 const code = details?.error?.code ?? 'N/D';
 const subcode = details?.error?.error_subcode ?? 'N/D';
 console.error('WhatsApp send failed',r.status,'Meta code',code,'subcode',subcode);
 outcome='rejected';return false;
} outcome='accepted';return true;
 } finally { await recordStats(env,at,[['send_'+outcome,source==='human'?'human':'automatic']],to); }
}
// Bandeja humana privada: solo solicitudes expresas, texto cifrado y caducidad.
const HUMAN_TTL = 24 * 3600000, HUMAN_SEND_WINDOW = 20 * 3600000;
const AUTH_TTL = 8 * 3600000, LOGIN_WINDOW = 15 * 60000, HUMAN_MAX_MESSAGES = 80;
const INBOX_COOKIE = '__Host-epja_inbox';
const inboxCredentials = env => typeof env.INBOX_KEY === 'string' && env.INBOX_KEY.length >= 32
  && typeof env.INBOX_PASSWORD === 'string' && env.INBOX_PASSWORD.length >= 24
  && env.INBOX_PASSWORD !== env.INBOX_KEY;
const inboxConfigured = env => env.INBOX_ENABLED === 'YES' && inboxCredentials(env);
const botActive = env => env.META_FREE_CONFIRMED === 'YES' && env.BOT_ENABLED === 'YES';
const randomToken = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
const validId = x => typeof x === 'string' && /^[a-f0-9-]{36}$/.test(x);
const from64url = s => Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/').padEnd(Math.ceil(s.length/4)*4,'=')), c => c.charCodeAt(0));
let inboxKeyCache=null;
function inboxCryptoKey(env) {
  if(inboxKeyCache?.secret===env.INBOX_KEY)return inboxKeyCache.key;
  const key=crypto.subtle.digest('SHA-256',enc.encode('EPJA inbox encryption v1:'+env.INBOX_KEY)).then(bytes=>crypto.subtle.importKey('raw',bytes,{name:'AES-GCM'},false,['encrypt','decrypt']));
  inboxKeyCache={secret:env.INBOX_KEY,key};return key;
}
async function seal(env, text, context) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const value = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(context)},await inboxCryptoKey(env),enc.encode(text));
  return base64url(iv)+'.'+base64url(value);
}
async function unseal(env, value, context) {
  const [iv,cipher] = value.split('.');
  const clear = await crypto.subtle.decrypt({name:'AES-GCM',iv:from64url(iv),additionalData:enc.encode(context)},await inboxCryptoKey(env),from64url(cipher));
  return new TextDecoder().decode(clear);
}
async function inboxReady(env) {
  if(!inboxConfigured(env)) return false;
  try {
    await env.DB.batch([
      env.DB.prepare('SELECT id FROM human_threads LIMIT 1'),
      env.DB.prepare('SELECT id FROM human_messages LIMIT 1'),
      env.DB.prepare('SELECT token_hash FROM human_auth_sessions LIMIT 1'),
      env.DB.prepare('SELECT bucket_hash FROM human_login_limits LIMIT 1')
    ]);
    return true;
  } catch { console.error('Inbox schema unavailable'); return false; }
}
async function activeThread(env,hash,now=Date.now()) {
  return env.DB.prepare('SELECT * FROM human_threads WHERE contact_hash=? AND expires_at>?').bind(hash,now).first();
}
async function openThread(env,hash,phone,ts,now) {
  const id=crypto.randomUUID(), expires=now+HUMAN_TTL;
  const phoneEnc=await seal(env,phone,'phone:'+id);
  const result=await env.DB.batch([
    env.DB.prepare('DELETE FROM human_threads WHERE contact_hash=? AND expires_at<=?').bind(hash,now),
    env.DB.prepare('INSERT OR IGNORE INTO human_threads(id,contact_hash,phone_enc,created_at,last_inbound,expires_at,updated_at,pending) VALUES(?,?,?,?,?,?,?,1)').bind(id,hash,phoneEnc,now,Math.min(ts,now),expires,now)
  ]);
  return result[1].meta.changes===1 ? {id,expires_at:expires} : null;
}
async function deleteThread(env,id,hash) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM human_threads WHERE id=? AND contact_hash=?').bind(id,hash),
    env.DB.prepare('UPDATE sessions SET paused_until=0 WHERE contact_hash=? AND NOT EXISTS(SELECT 1 FROM human_threads WHERE contact_hash=?)').bind(hash,hash)
  ]);
}
function trimHumanMessages(env,id) {
  return env.DB.prepare("DELETE FROM human_messages WHERE thread_id=? AND status!='sending' AND id NOT IN (SELECT id FROM human_messages WHERE thread_id=? ORDER BY at DESC,id DESC LIMIT ?)").bind(id,id,HUMAN_MAX_MESSAGES);
}
async function recordHuman(env,thread,msgHash,input,type,ts,now) {
  const body = type==='text'||type==='interactive' ? String(input||'[Mensaje sin texto]').slice(0,4096) : '[Archivo, audio o imagen no almacenado; solicita una consulta escrita.]';
  const encrypted=await seal(env,body,'message:'+thread.id+':'+msgHash+':in');
  const written=await env.DB.batch([
    env.DB.prepare('UPDATE human_threads SET last_inbound=max(last_inbound,?),updated_at=?,pending=1 WHERE id=? AND expires_at>?').bind(Math.min(ts,now),now,thread.id,now),
    env.DB.prepare("INSERT OR IGNORE INTO human_messages(id,thread_id,direction,body_enc,at,status) SELECT ?,id,'in',?,?,'received' FROM human_threads WHERE id=? AND expires_at>?").bind(msgHash,encrypted,now,thread.id,now),
    trimHumanMessages(env,thread.id)
  ]);
  return written[1].meta.changes===1;
}
async function cleanInbox(env,now=Date.now()) {
  try {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM human_threads WHERE expires_at<=?').bind(now),
      env.DB.prepare('DELETE FROM human_auth_sessions WHERE expires_at<=?').bind(now),
      env.DB.prepare('DELETE FROM human_login_limits WHERE expires_at<=?').bind(now),
      env.DB.prepare("UPDATE human_messages SET status='unknown' WHERE status='sending' AND at<?").bind(now-120000)
    ]);
  } catch { /* Es compatible con una instalación anterior sin tablas de bandeja. */ }
}
const inboxHeaders = {
  'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security':'max-age=31536000',
  'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
};
function inboxJson(body,status=200,extra={}) {
  return new Response(JSON.stringify(body),{status,headers:{...inboxHeaders,'Content-Type':'application/json; charset=utf-8',...extra}});
}
function authCookie(value,maxAge) {
  return INBOX_COOKIE+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+maxAge;
}
async function inboxSession(request,env) {
  const raw=(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(INBOX_COOKIE+'='))?.slice(INBOX_COOKIE.length+1);
  if(!raw||!/^[A-Za-z0-9_-]{43}$/.test(raw))return null;
  // Cambiar cualquiera de los secretos invalida las sesiones anteriores.
  const hash=await hmac(env.INBOX_KEY,'auth:'+await hmac(env.INBOX_KEY,env.INBOX_PASSWORD)+':'+raw);
  const found=await env.DB.prepare('SELECT token_hash FROM human_auth_sessions WHERE token_hash=? AND expires_at>?').bind(hash,Date.now()).first();
  return found?.token_hash||null;
}
async function loginAttempt(request,env,password) {
  if(typeof password!=='string'||password.length>256)return inboxJson({error:'Contraseña no válida.'},400);
  const now=Date.now(), bucket=Math.floor(now/LOGIN_WINDOW);
  const ip=request.headers.get('cf-connecting-ip')||'unknown';
  const hash=await hmac(env.INBOX_KEY,'rate:'+ip+':'+bucket);
  const r=await env.DB.prepare('INSERT INTO human_login_limits(bucket_hash,attempts,expires_at) VALUES(?,1,?) ON CONFLICT(bucket_hash) DO UPDATE SET attempts=attempts+1 WHERE attempts<8').bind(hash,(bucket+1)*LOGIN_WINDOW).run();
  if(r.meta.changes!==1)return inboxJson({error:'Demasiados intentos. Espera 15 minutos.'},429);
  const actual=await hmac(env.INBOX_KEY,'password:'+String(password||''));
  const expected=await hmac(env.INBOX_KEY,'password:'+env.INBOX_PASSWORD);
  if(!safeEq(actual,expected))return inboxJson({error:'Contraseña incorrecta.'},401);
  const raw=randomToken(), tokenHash=await hmac(env.INBOX_KEY,'auth:'+await hmac(env.INBOX_KEY,env.INBOX_PASSWORD)+':'+raw);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO human_auth_sessions(token_hash,expires_at) VALUES(?,?)').bind(tokenHash,now+AUTH_TTL),
    env.DB.prepare('DELETE FROM human_login_limits WHERE bucket_hash=?').bind(hash)
  ]);
  return inboxJson({ok:true},200,{'Set-Cookie':authCookie(raw,AUTH_TTL/1000)});
}
async function canStaffSend(env) {
  if(!inboxConfigured(env)||!botActive(env))return false;
  try {const data=readCatalog(await catalog(env));return data.human&&/^s[ií]$/i.test(data.cfg['Bot activo']||'');} catch {return false;}
}
function summarise(t,now,enabled) {
  return {id:t.id,created_at:t.created_at,last_inbound:t.last_inbound,expires_at:t.expires_at,updated_at:t.updated_at,pending:!!t.pending,
    can_reply:enabled&&t.expires_at>now&&t.last_inbound>now-HUMAN_SEND_WINDOW};
}
async function inboxList(env) {
  const now=Date.now();
  await cleanInbox(env,now);
  const enabled=await canStaffSend(env);
  const result=await env.DB.prepare('SELECT id,created_at,last_inbound,expires_at,updated_at,pending FROM human_threads WHERE expires_at>? ORDER BY pending DESC,updated_at DESC LIMIT 100').bind(now).all();
  return inboxJson({threads:result.results.map(t=>summarise(t,now,enabled)),enabled});
}
async function inboxDetail(env,id) {
  const now=Date.now();
  const t=await env.DB.prepare('SELECT * FROM human_threads WHERE id=? AND expires_at>?').bind(id,now).first();
  if(!t)return inboxJson({error:'La solicitud ya no está disponible.'},404);
  const result=await env.DB.prepare('SELECT id,direction,body_enc,at,status FROM human_messages WHERE thread_id=? ORDER BY at,id LIMIT 100').bind(id).all();
  const phone=await unseal(env,t.phone_enc,'phone:'+id);
  const messages=await Promise.all(result.results.map(async m=>({
    id:m.id,direction:m.direction,at:m.at,status:m.status==='sending'&&m.at<now-120000?'unknown':m.status,
    text:await unseal(env,m.body_enc,'message:'+id+':'+m.id+':'+m.direction)
  })));
  return inboxJson({thread:{...summarise(t,now,await canStaffSend(env)),phone_tail:phone.slice(-4)},messages});
}
async function inboxSend(env,id,messageId,body) {
  if(!validId(messageId)||typeof body!=='string'||!body.trim()||body.length>3000)return inboxJson({error:'Escribe un mensaje de hasta 3.000 caracteres.'},400);
  if(!await canStaffSend(env))return inboxJson({error:'La atención humana o los envíos están desactivados.'},409);
  const now=Date.now();
  const t=await env.DB.prepare('SELECT * FROM human_threads WHERE id=? AND expires_at>? AND last_inbound>?').bind(id,now,now-HUMAN_SEND_WINDOW).first();
  if(!t)return inboxJson({error:'La consulta expiró o está fuera del plazo de respuesta.'},409);
  // Un ID de envío no se utiliza más de una vez. Nunca se reintenta automáticamente.
  const old=await env.DB.prepare('SELECT status FROM human_messages WHERE id=? AND thread_id=?').bind(messageId,id).first();
  if(old)return inboxJson({error:'Este envío ya fue registrado. Actualiza la conversación; no lo reenvíes automáticamente.',status:old.status},409);
  const phone=await unseal(env,t.phone_enc,'phone:'+id);
  if(!/^\d{5,20}$/.test(phone))return inboxJson({error:'Destinatario no válido.'},409);
  const encrypted=await seal(env,body.trim(),'message:'+id+':'+messageId+':out');
  const lock=await env.DB.prepare('UPDATE human_threads SET lock_until=?,lock_id=? WHERE id=? AND expires_at>? AND last_inbound>? AND lock_until<=?').bind(now+120000,messageId,id,now,now-HUMAN_SEND_WINDOW,now).run();
  if(lock.meta.changes!==1)return inboxJson({error:'Hay otro envío en curso o la consulta expiró.'},409);
  let status='unknown';
  try {
    const inserted=await env.DB.prepare("INSERT OR IGNORE INTO human_messages(id,thread_id,direction,body_enc,at,status) SELECT ?,id,'out',?,?,'sending' FROM human_threads WHERE id=? AND lock_id=? AND expires_at>? AND last_inbound>?").bind(messageId,encrypted,now,id,messageId,Date.now(),Date.now()-HUMAN_SEND_WINDOW).run();
    if(inserted.meta.changes!==1)return inboxJson({error:'La solicitud cambió o ya se registró este envío.'},409);
    // No iniciar conversaciones, usar plantillas ni omitir el límite mensual.
    const latest=await env.DB.prepare('SELECT id FROM human_threads WHERE id=? AND lock_id=? AND expires_at>? AND last_inbound>?').bind(id,messageId,Date.now(),Date.now()-HUMAN_SEND_WINDOW).first();
    if(!latest)status='failed';
    else {
      try {status=await send(env,phone,'Respuesta del equipo EPJA:\n'+body.trim(),'human')?'accepted':'failed';} catch {status='unknown';}
    }
    await env.DB.batch([
      env.DB.prepare('UPDATE human_messages SET status=? WHERE id=? AND thread_id=?').bind(status,messageId,id),
      env.DB.prepare('UPDATE human_threads SET updated_at=?,pending=CASE WHEN last_inbound<=? AND ?=\'accepted\' THEN 0 ELSE pending END WHERE id=? AND lock_id=?').bind(Date.now(),t.last_inbound,status,id,messageId),
      trimHumanMessages(env,id)
    ]);
    return status==='accepted'?inboxJson({ok:true,status}):inboxJson({error:status==='failed'?'No se pudo enviar (límite de mensajes o rechazo de Meta).':'No se pudo confirmar el envío. No lo reenvíes sin comprobarlo.',status},409);
  } finally {
    await env.DB.prepare('UPDATE human_threads SET lock_until=0,lock_id=NULL WHERE id=? AND lock_id=?').bind(id,messageId).run();
  }
}
async function inboxClose(env,id) {
  const t=await env.DB.prepare('SELECT contact_hash,lock_until FROM human_threads WHERE id=?').bind(id).first();
  if(!t)return inboxJson({ok:true});
  if(t.lock_until>Date.now())return inboxJson({error:'Espera a que termine el envío antes de cerrar.'},409);
  const deleted=await env.DB.prepare('DELETE FROM human_threads WHERE id=? AND lock_until<=?').bind(id,Date.now()).run();
  if(deleted.meta.changes!==1)return inboxJson({error:'La solicitud cambió. Actualiza e inténtalo de nuevo.'},409);
  await env.DB.prepare('UPDATE sessions SET paused_until=0 WHERE contact_hash=? AND NOT EXISTS(SELECT 1 FROM human_threads WHERE contact_hash=?)').bind(t.contact_hash,t.contact_hash).run();
  return inboxJson({ok:true});
}
// Avisos Web Push opcionales. Un dispositivo autorizado; sin datos de consultantes.
const PUSH_TTL=90*86400000;
let pushKeyCache=null;
const concatBytes=(...parts)=>{const out=new Uint8Array(parts.reduce((n,p)=>n+p.byteLength,0));let offset=0;for(const p of parts){out.set(new Uint8Array(p.buffer||p,p.byteOffset||0,p.byteLength),offset);offset+=p.byteLength;}return out;};
async function pushConfig(env){
  if(!inboxConfigured(env)||!env.PUSH_VAPID_JWK)return null;
  try{
    if(pushKeyCache?.secret===env.PUSH_VAPID_JWK)return pushKeyCache.value;
    const jwk=JSON.parse(env.PUSH_VAPID_JWK);
    if(jwk.kty!=='EC'||jwk.crv!=='P-256'||!['x','y','d'].every(k=>typeof jwk[k]==='string'&&/^[A-Za-z0-9_-]{43}$/.test(jwk[k])))return null;
    const key=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:jwk.x,y:jwk.y,d:jwk.d},{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
    const publicKey=base64url(concatBytes(Uint8Array.of(4),from64url(jwk.x),from64url(jwk.y)));
    const value={key,publicKey};pushKeyCache={secret:env.PUSH_VAPID_JWK,value};return value;
  }catch{return null;}
}
const pushOwner=(env,cfg)=>hmac(env.INBOX_KEY,'push-owner:'+env.INBOX_PASSWORD+':'+cfg.publicKey);
const pushHash=(env,endpoint)=>hmac(env.INBOX_KEY,'push-endpoint:'+endpoint);
function allowedPushEndpoint(value){
  if(typeof value!=='string'||value.length>2000)return false;
  try{const u=new URL(value);return u.origin==='https://fcm.googleapis.com'&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/(?:fcm\/send|wp)\/[A-Za-z0-9_:.~-]+$/.test(u.pathname)&&value===u.href;}catch{return false;}
}
async function validatePushSubscription(sub){
  if(!allowedPushEndpoint(sub?.endpoint))return null;
  const {p256dh,auth}=sub.keys||{};
  if(typeof p256dh!=='string'||typeof auth!=='string'||!(/^[A-Za-z0-9_-]{87}$/.test(p256dh))||!(/^[A-Za-z0-9_-]{22}$/.test(auth)))return null;
  const raw=from64url(p256dh);
  if(raw.length!==65||raw[0]!==4||from64url(auth).length!==16)return null;
  try{await crypto.subtle.importKey('raw',raw,{name:'ECDH',namedCurve:'P-256'},false,[]);}catch{return null;}
  return {endpoint:sub.endpoint,keys:{p256dh,auth}};
}
// Diagnóstico seguro: solo etapas y categorías fijas; nunca claves o URL.
function pushFailure(stage,err){
  const rawName=String(err?.name||'Error');
  const names=['TypeError','OperationError','InvalidAccessError','DataError','NotSupportedError','TimeoutError','AbortError','InvalidStateError','NetworkError','RangeError','SyntaxError'];
  const name=names.includes(rawName)?rawName:'Error';
  const message=String(err?.message||'').toLowerCase();
  const hints=['public','namedcurve','derivebits','hkdf','importkey','exportkey','generatekey','ecdsa','ecdh','aes-gcm','algorithm','usage','buffer','fetch','redirect','header','encoding','abortsignal','timeout','length','unsupported','not supported','invalid'];
  const hint=hints.filter(h=>message.includes(h)).slice(0,5).map(h=>h.replaceAll(' ','_')).join('-');
  const error=new Error('PUSH_STAGE_'+stage+'_'+name+(hint?'_'+hint:''));
  return error;
}
async function pushStep(stage,fn){
  try{return await fn();}catch(err){
    if(/^PUSH_STAGE_[A-Za-z0-9_-]{1,160}$/.test(String(err?.message||'')))throw err;
    throw pushFailure(stage,err);
  }
}
async function pushHKDF(ikm,salt,info,length){
  const key=await pushStep('HKDF_IMPORT',()=>crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']));
  return new Uint8Array(await pushStep('HKDF_DERIVE',()=>crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},key,length*8)));
}
// RFC 8291/8188: ephemeral P-256 key, HKDF-SHA256, one aes128gcm record.
async function pushEncrypt(sub,kind){
  const client=from64url(sub.keys.p256dh);
  const recipient=await pushStep('ECDH_IMPORT',()=>crypto.subtle.importKey('raw',client,{name:'ECDH',namedCurve:'P-256'},false,[]));
  const ephemeral=/** @type {CryptoKeyPair} */ (await pushStep('ECDH_GENERATE',()=>crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits'])));
  const server=new Uint8Array(/** @type {ArrayBuffer} */ (await pushStep('ECDH_EXPORT',()=>crypto.subtle.exportKey('raw',ephemeral.publicKey))));
  const secret=new Uint8Array(await pushStep('ECDH_DERIVE',()=>crypto.subtle.deriveBits(/** @type {any} */ ({name:'ECDH',public:recipient}),ephemeral.privateKey,256)));
  const ikm=await pushHKDF(secret,from64url(sub.keys.auth),concatBytes(enc.encode('WebPush: info'),Uint8Array.of(0),client,server),32);
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const cek=await pushHKDF(ikm,salt,concatBytes(enc.encode('Content-Encoding: aes128gcm'),Uint8Array.of(0)),16);
  const nonce=await pushHKDF(ikm,salt,concatBytes(enc.encode('Content-Encoding: nonce'),Uint8Array.of(0)),12);
  const key=await pushStep('AES_IMPORT',()=>crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']));
  const plaintext=concatBytes(enc.encode(JSON.stringify({kind})),Uint8Array.of(2));
  const ciphertext=new Uint8Array(await pushStep('AES_ENCRYPT',()=>crypto.subtle.encrypt({name:'AES-GCM',iv:nonce,tagLength:128},key,plaintext)));
  const header=new Uint8Array(21);header.set(salt);new DataView(header.buffer).setUint32(16,4096);header[20]=server.length;
  return concatBytes(header,server,ciphertext);
}
async function pushAuthorization(cfg){
  const token=b64str(JSON.stringify({typ:'JWT',alg:'ES256'}))+'.'+b64str(JSON.stringify({aud:'https://fcm.googleapis.com',exp:Math.floor(Date.now()/1000)+3600,sub:'mailto:bot@example.org'}));
  const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},cfg.key,enc.encode(token));
  return 'vapid t='+token+'.'+base64url(signature)+', k='+cfg.publicKey;
}
async function pushDeliver(env,cfg,row,kind){
  const raw=await pushStep('DB_DECRYPT',()=>unseal(env,row.subscription_enc,'push:'+row.endpoint_hash));
  const sub=await pushStep('VALIDATE',()=>validatePushSubscription(JSON.parse(raw)));
  if(!sub)throw new Error('PUSH_SUB_INVALID');
  if(!safeEq(await pushStep('HASH',()=>pushHash(env,sub.endpoint)),row.endpoint_hash))throw new Error('PUSH_SUB_MISMATCH');
  const body=await pushStep('ENCRYPT',()=>pushEncrypt(sub,kind));
  const headers={Authorization:await pushStep('VAPID',()=>pushAuthorization(cfg)),'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:'300',Urgency:'high',Topic:'epja-'+kind};
  const response=await pushStep('HTTP_FETCH',()=>fetch(sub.endpoint,{method:'POST',headers,body,redirect:'manual',signal:AbortSignal.timeout(4000)}));
  if(response.status===404||response.status===410){
    await env.DB.prepare('DELETE FROM human_push_device WHERE slot=1 AND owner_hash=? AND endpoint_hash=?').bind(row.owner_hash,row.endpoint_hash).run();
  }
  if(!response.ok)throw new Error('PUSH_HTTP_'+response.status);
  return true;
}
async function notifyPush(env,kind){
  // El fallo de avisos no altera tickets, sesiones, respuestas ni cuotas WhatsApp.
  try{
    const cfg=await pushConfig(env);if(!cfg)return;
    const owner=await pushOwner(env,cfg),now=Date.now();
    const row=await env.DB.prepare('SELECT * FROM human_push_device WHERE slot=1 AND owner_hash=? AND expires_at>?').bind(owner,now).first();
    if(!row)return;
    const column=kind==='request'?'last_request':'last_message';
    const delay=kind==='request'?5000:15000;
    const claim=await env.DB.prepare('UPDATE human_push_device SET '+column+'=? WHERE slot=1 AND owner_hash=? AND endpoint_hash=? AND expires_at>? AND '+column+'<=?').bind(now,owner,row.endpoint_hash,now,now-delay).run();
    if(claim.meta.changes===1)await pushDeliver(env,cfg,row,kind);
  }catch{console.warn('Push notification unavailable');}
}
async function pushApi(env,path,data){
  const cfg=await pushConfig(env);
  if(!cfg)return inboxJson({configured:false,error:'Los avisos aún no están configurados.'},503);
  const now=Date.now(),owner=await pushOwner(env,cfg);
  const endpointHash=allowedPushEndpoint(data.endpoint)?await pushHash(env,data.endpoint):'';
  if(path==='status'){
    const row=await env.DB.prepare('SELECT endpoint_hash,expires_at FROM human_push_device WHERE slot=1 AND owner_hash=? AND expires_at>?').bind(owner,now).first();
    return inboxJson({configured:true,publicKey:cfg.publicKey,active:!!row,here:!!row&&safeEq(row.endpoint_hash,endpointHash),expires_at:row?.expires_at||null});
  }
  if(path==='enable'){
    const sub=await validatePushSubscription(data.subscription);
    if(!sub)return inboxJson({error:'Suscripción no compatible. Usa Chrome en Android.'},400);
    const hash=await pushHash(env,sub.endpoint);
    const sealed=await seal(env,JSON.stringify(sub),'push:'+hash);
    await env.DB.prepare('INSERT INTO human_push_device(slot,owner_hash,endpoint_hash,subscription_enc,expires_at) VALUES(1,?,?,?,?) ON CONFLICT(slot) DO UPDATE SET owner_hash=excluded.owner_hash,endpoint_hash=excluded.endpoint_hash,subscription_enc=excluded.subscription_enc,expires_at=excluded.expires_at,last_request=0,last_message=0,last_test=0').bind(owner,hash,sealed,now+PUSH_TTL).run();
    return inboxJson({ok:true});
  }
  if(path==='disable'){
    await env.DB.prepare('DELETE FROM human_push_device WHERE slot=1 AND owner_hash=?').bind(owner).run();
    return inboxJson({ok:true});
  }
  if(path==='test'){
    if(!endpointHash)return inboxJson({error:'Activa los avisos en este dispositivo primero.'},409);
    const row=await env.DB.prepare('SELECT * FROM human_push_device WHERE slot=1 AND owner_hash=? AND endpoint_hash=? AND expires_at>?').bind(owner,endpointHash,now).first();
    if(!row)return inboxJson({error:'Los avisos no están activos en este dispositivo.'},409);
    const claim=await env.DB.prepare('UPDATE human_push_device SET last_test=? WHERE slot=1 AND owner_hash=? AND endpoint_hash=? AND last_test<=?').bind(now,owner,endpointHash,now-30000).run();
    if(claim.meta.changes!==1)return inboxJson({error:'Espera 30 segundos entre pruebas.'},429);
    let sent=false;
    try{sent=await pushDeliver(env,cfg,row,'test');}catch(err){
      const msg=String(err?.message||'');
      const code=/^PUSH_(?:HTTP_\d{3}|SUB_INVALID|SUB_MISMATCH|STAGE_[A-Za-z0-9_-]{1,160})$/.test(msg)?msg:'PUSH_ERROR';
      return inboxJson({error:'Diagnóstico 2.2d: '+code},503);
    }
    return sent?inboxJson({ok:true}):inboxJson({error:'Diagnóstico 2.2d: SIN_CONFIRMACION'},503);
  }
  return inboxJson({error:'No encontrado.'},404);
}
async function pushLogout(env,endpoint){
  try{const cfg=await pushConfig(env);if(cfg&&allowedPushEndpoint(endpoint))await env.DB.prepare('DELETE FROM human_push_device WHERE slot=1 AND owner_hash=? AND endpoint_hash=?').bind(await pushOwner(env,cfg),await pushHash(env,endpoint)).run();}catch{}
}
async function cleanPush(env,now=Date.now()){
  try{
    const cfg=await pushConfig(env);
    if(cfg)await env.DB.prepare('DELETE FROM human_push_device WHERE expires_at<=? OR owner_hash!=?').bind(now,await pushOwner(env,cfg)).run();
    else await env.DB.prepare('DELETE FROM human_push_device WHERE expires_at<=?').bind(now).run();
  }catch{}
}
function pushServiceWorker(){
  const js=`'use strict';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
  let kind='message';try{kind=event.data.json().kind;}catch{}
  const texts={request:['Nueva solicitud de atención','Una persona está solicitando atención humana.'],message:['Nuevo mensaje recibido','Tienes un mensaje pendiente de atención.'],test:['Aviso de prueba','Las notificaciones de EPJA están funcionando.']};
  const content=texts[kind]||texts.message;
  event.waitUntil(self.registration.showNotification('EPJA · '+content[0],{body:content[1],tag:'epja-'+(Object.hasOwn(texts,kind)?kind:'message'),renotify:true}));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const target=new URL('/bandeja',self.location.origin).href;
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const existing=windows.find(w=>w.url===target);
    if(existing)return existing.focus();
    return self.clients.openWindow(target);
  })());
});`;
  return new Response(js,{headers:{...inboxHeaders,'Content-Type':'text/javascript; charset=utf-8','Service-Worker-Allowed':'/bandeja','Content-Security-Policy':"default-src 'none'; script-src 'self'"}});
}

async function inboxRoute(request,env,url) {
  try {
    if(url.pathname==='/bandeja/sw.js'&&request.method==='GET')return pushServiceWorker();
    if(!inboxConfigured(env))return inboxJson({error:'Bandeja no habilitada.'},503);
    if(url.pathname==='/bandeja'&&request.method==='GET') {
      return inboxPage(!!await inboxSession(request,env));
    }
    if(!['/bandeja/login','/bandeja/logout','/bandeja/api/list','/bandeja/api/detail','/bandeja/api/send','/bandeja/api/close','/bandeja/api/push/status','/bandeja/api/push/enable','/bandeja/api/push/disable','/bandeja/api/push/test'].includes(url.pathname))return inboxJson({error:'No encontrado.'},404);
    if(request.method!=='POST')return inboxJson({error:'Método no permitido.'},405);
    if(request.headers.get('origin')!==url.origin)return inboxJson({error:'Origen no autorizado.'},403);
    if(!(request.headers.get('content-type')||'').toLowerCase().startsWith('application/json'))return inboxJson({error:'Formato no permitido.'},415);
    if(Number(request.headers.get('content-length')||0)>16000)return inboxJson({error:'Solicitud demasiado grande.'},413);
    let size=0, body='';const decoder=new TextDecoder();
    const reader=request.body?.getReader();
    if(reader){while(true){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>16000){await reader.cancel();return inboxJson({error:'Solicitud demasiado grande.'},413);}body+=decoder.decode(part.value,{stream:true});}body+=decoder.decode();}
    let data;try{data=JSON.parse(body);}catch{return inboxJson({error:'Datos inválidos.'},400);}
    if(!data||typeof data!=='object'||Array.isArray(data))return inboxJson({error:'Datos inválidos.'},400);
    if(url.pathname==='/bandeja/login')return await loginAttempt(request,env,data.password);
    const session=await inboxSession(request,env);
    if(!session)return inboxJson({error:'La sesión expiró. Ingresa nuevamente.'},401);
    if(url.pathname.startsWith('/bandeja/api/push/'))return await pushApi(env,url.pathname.split('/').pop(),data);
    if(url.pathname==='/bandeja/logout'){
      await pushLogout(env,data.endpoint);
      await env.DB.prepare('DELETE FROM human_auth_sessions WHERE token_hash=?').bind(session).run();
      return inboxJson({ok:true},200,{'Set-Cookie':authCookie('',0)});
    }
    if(url.pathname==='/bandeja/api/list')return await inboxList(env);
    if(!validId(data.id))return inboxJson({error:'Solicitud inválida.'},400);
    if(url.pathname==='/bandeja/api/detail')return await inboxDetail(env,data.id);
    if(url.pathname==='/bandeja/api/send')return await inboxSend(env,data.id,data.messageId,data.text);
    if(url.pathname==='/bandeja/api/close')return await inboxClose(env,data.id);
    return inboxJson({error:'No encontrado.'},404);
  } catch {console.error('Inbox operation failed');return inboxJson({error:'No fue posible completar la operación. Comprueba la configuración o vuelve a cargar.'},503);}
}

function inboxPage(authenticated) {
  const nonce=randomToken();
  const html=`<!doctype html><html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#142b49"><title>Atención EPJA · LGM</title>
<style>
:root{color-scheme:light;--navy:#142b49;--gold:#d5a746;--bg:#f2f5f8;--text:#18263a;--muted:#52637a;--line:#dbe3eb;--white:#fff;--blue:#234e7d}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.45 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}button,input,textarea{font:inherit}button{cursor:pointer;border:0;border-radius:9px;padding:11px 14px;font-weight:650;min-height:44px;background:var(--navy);color:white}button:disabled{opacity:.5;cursor:not-allowed}button.secondary{color:var(--navy);background:white;border:1px solid var(--line)}button.danger{color:#9a2735;background:white;border:1px solid #e2bdc3}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid var(--gold);outline-offset:2px}header{background:var(--navy);color:white;border-bottom:3px solid var(--gold);padding:12px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px}header strong{font-size:1.1rem}header small{display:block;color:#cbd5e4;font-size:.82rem}header button{background:transparent;border:1px solid #70839d;padding:7px 12px;font-size:.9rem}main{max-width:1050px;margin:auto;padding:16px}h1,h2,p{margin:0}h1{font-size:1.35rem}h2{font-size:1.1rem}small,.muted{color:var(--muted)}.login{max-width:430px;margin:12vh auto 0;padding:28px;background:white;border:1px solid var(--line);border-radius:14px}.login h1{margin-bottom:6px}.login label{display:block;margin:22px 0 6px;font-weight:600}input,textarea{width:100%;background:#fff;color:var(--text);border:1px solid #bdcad8;border-radius:9px;padding:12px}textarea{min-height:94px;resize:vertical}.login button{width:100%;margin-top:16px}.toolbar,.chathead{display:flex;justify-content:space-between;align-items:center;gap:10px}.toolbar{margin-bottom:12px}.layout{display:grid;grid-template-columns:310px minmax(0,1fr);gap:14px}.panel{background:#fff;border:1px solid var(--line);border-radius:12px;overflow:hidden}.list{padding:8px;min-height:160px}.list button{display:block;text-align:left;width:100%;background:white;color:var(--text);border:1px solid transparent;padding:12px;margin-bottom:4px}.list button.active{background:#edf3fa;border-color:#b8cade}.list button strong,.list button small{display:block}.list button small{font-weight:400;line-height:1.5}.dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#d4a236;margin-right:7px}.chathead{padding:14px;border-bottom:1px solid var(--line);align-items:flex-start}.chathead p{color:var(--muted);font-size:.85rem}.messages{min-height:240px;max-height:55vh;overflow:auto;background:#f7f9fc;display:flex;flex-direction:column;gap:9px;padding:15px}.bubble{max-width:88%;white-space:pre-wrap;overflow-wrap:anywhere;border:1px solid var(--line);background:white;border-radius:11px 11px 11px 3px;padding:9px 12px;align-self:flex-start}.bubble.out{background:#e6edf7;border-color:#c5d4e5;border-radius:11px 11px 3px 11px;align-self:flex-end}.bubble small{display:block;margin-top:7px;font-size:.75rem;white-space:normal}.composer{padding:12px;border-top:1px solid var(--line)}.actions{display:flex;gap:8px;justify-content:space-between;align-items:center;margin-top:8px;flex-wrap:wrap}.error{color:#9a2735;font-size:.9rem;margin-top:8px;white-space:pre-wrap}.notice{font-size:.88rem;color:var(--muted);margin-bottom:12px}.empty{padding:24px;color:var(--muted)}[hidden]{display:none!important}.back{display:none}
@media(max-width:680px){main{padding:10px}.layout{display:block}.chathead{padding:11px}.chathead .danger{font-size:.85rem}.back{display:inline-flex;align-items:center}.layout.detail .left{display:none}.layout:not(.detail) .right{display:none}.messages{min-height:180px;max-height:52dvh}.login{margin-top:7vh;padding:20px}.toolbar h1{font-size:1.2rem}.bubble{max-width:93%;font-size:.96rem}.composer{padding:10px}.actions{justify-content:flex-end}}
</style></head><body><header><div><strong>EPJA · Atención humana</strong><small>Liceo Gabriela Mistral</small></div><button id="logout" ${authenticated?'':'hidden'}>Salir</button></header>
<main><section class="login" id="login" ${authenticated?'hidden':''}><h1>Ingresar a la bandeja</h1><p class="muted">Acceso exclusivo del equipo autorizado.</p><form id="loginForm"><label for="password">Contraseña</label><input id="password" type="password" autocomplete="current-password" required maxlength="256"><button id="loginBtn" type="submit">Ingresar</button><p class="error" id="loginError" role="alert"></p></form></section>
<section id="app" ${authenticated?'':'hidden'}><div class="toolbar"><h1>Solicitudes</h1><button class="secondary" id="refresh">Actualizar</button></div><p class="notice" id="availability" role="status">Cargando solicitudes…</p><details class="panel" style="margin:0 0 12px;padding:12px"><summary style="font-weight:650;cursor:pointer">Notificaciones · 2.5</summary><p class="muted" id="pushStatus" style="margin:8px 0">Comprobando avisos…</p><div class="actions"><button id="pushEnable" hidden>Activar avisos</button><button class="secondary" id="pushTest" hidden>Enviar aviso de prueba</button><button class="secondary" id="pushDisable" hidden>Desactivar avisos</button></div><p class="error" id="pushError" role="status"></p></details><div id="layout" class="layout"><aside class="panel left"><div id="list" class="list"></div></aside><section class="panel right"><div id="placeholder" class="empty">Selecciona una solicitud para responder.</div><div id="chat" hidden><div class="chathead"><div><button class="secondary back" id="back">‹ Solicitudes</button><h2 id="title"></h2><p id="deadline"></p></div><button class="danger" id="close">Cerrar y borrar</button></div><div id="messages" class="messages" aria-live="polite"></div><div class="composer"><label for="reply" class="muted">Respuesta de texto</label><textarea id="reply" maxlength="3000" placeholder="Escribe tu respuesta"></textarea><div class="actions"><small id="sendNote">No envíes datos privados.</small><button id="send">Enviar</button></div><p class="error" id="chatError" role="alert"></p></div></div></section></div><p class="notice" style="margin-top:12px">Las solicitudes se eliminan automáticamente al vencer. La bandeja no guarda los chats resueltos por el asistente.</p><p class="error" id="appError" role="alert"></p></section></main>
<script nonce="${nonce}">
'use strict';
const $=id=>document.getElementById(id);
let selected=null,threads=[],current=null,busy=false,refreshing=false,detailSeq=0,lastSignature='',draftId=null;
const fmt=new Intl.DateTimeFormat('es-CL',{dateStyle:'short',timeStyle:'short',timeZone:'America/Santiago'});
const localTime=t=>fmt.format(new Date(t));
const who=id=>'Consulta '+id.slice(-6).toUpperCase();
function errorText(err){return err && err.message ? err.message : 'No se pudo completar la operación.'}
async function api(path,data={}){
  const r=await fetch('/bandeja/'+path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store'});
  const j=await r.json().catch(()=>({error:'Respuesta no disponible.'}));
  if(r.status===401&&path!=='login'){location.reload();throw new Error('Sesión expirada.')}
  if(!r.ok){const error=new Error(j.error||'Error de conexión.');error.sendStatus=j.status;throw error;}
  return j;
}
$('loginForm').addEventListener('submit',async e=>{
  e.preventDefault();$('loginBtn').disabled=true;$('loginError').textContent='';
  try{await api('login',{password:$('password').value});$('password').value='';location.reload();}
  catch(err){$('loginError').textContent=errorText(err);$('password').value='';}
  finally{$('loginBtn').disabled=false;}
});
$('logout').addEventListener('click',async()=>{try{let sub=null;try{if(pushSupported()){const reg=await navigator.serviceWorker.getRegistration('/bandeja');sub=await reg?.pushManager.getSubscription();}}catch{}await api('logout',{endpoint:sub?.endpoint||''});if(sub)await sub.unsubscribe().catch(()=>false);location.reload();}catch(err){$('appError').textContent=errorText(err);}});
function drawList(){
  const list=$('list');list.replaceChildren();
  if(!threads.length){const p=document.createElement('p');p.className='empty';p.textContent='No hay solicitudes activas.';list.append(p);return;}
  for(const t of threads){
    const b=document.createElement('button');b.type='button';if(t.id===selected)b.className='active';
    const title=document.createElement('strong');if(t.pending){const dot=document.createElement('span');dot.className='dot';title.append(dot);}
    title.append(document.createTextNode(who(t.id)));
    const sub=document.createElement('small');sub.textContent=(t.pending?'Pendiente · ':'Respondida · ')+localTime(t.updated_at);
    b.append(title,sub);b.addEventListener('click',()=>select(t.id));list.append(b);
  }
}
function hideChat(){selected=null;current=null;detailSeq++;lastSignature='';draftId=null;$('reply').value='';$('layout').classList.remove('detail');$('chat').hidden=true;$('placeholder').hidden=false;drawList();}
function select(id){
  if(busy)return;
  if(selected!==id&&$('reply').value.trim()&&!confirm('¿Descartar la respuesta que estás escribiendo?'))return;
  if(selected!==id){$('reply').value='';draftId=null;lastSignature='';current=null;$('messages').replaceChildren();$('chatError').textContent='';}
  selected=id;$('title').textContent=who(id);$('deadline').textContent='Cargando…';$('send').disabled=true;$('reply').disabled=true;$('chat').hidden=false;$('placeholder').hidden=true;$('layout').classList.add('detail');drawList();
  detail().catch(err=>$('chatError').textContent=errorText(err));
}
async function detail(){
  if(!selected)return;
  const id=selected,seq=++detailSeq;
  const d=await api('api/detail',{id});if(seq!==detailSeq||selected!==id)return;
  current=d.thread;$('title').textContent=who(id)+' · •••• '+d.thread.phone_tail;
  $('deadline').textContent='Vence '+localTime(d.thread.expires_at);
  $('sendNote').textContent=d.thread.can_reply?'Solo texto. No solicites documentos ni datos sensibles.':'Fuera del plazo de respuesta o atención desactivada.';
  $('send').disabled=busy||!d.thread.can_reply;$('reply').disabled=busy||!d.thread.can_reply;
  const signature=JSON.stringify(d.messages.map(m=>[m.id,m.status]));
  if(lastSignature===signature)return;lastSignature=signature;
  const container=$('messages'),nearBottom=container.scrollHeight-container.scrollTop-container.clientHeight<100;
  container.replaceChildren();
  const note=document.createElement('p');note.className='muted';note.textContent='Solicitud de atención · '+localTime(d.thread.created_at);container.append(note);
  if(!d.messages.length){const p=document.createElement('p');p.className='muted';p.textContent='La persona aún no ha escrito su consulta.';container.append(p);}
  for(const m of d.messages){const b=document.createElement('div');b.className='bubble '+m.direction;b.append(document.createTextNode(m.text));const time=document.createElement('small');const label={received:'',accepted:' · Aceptado por Meta',failed:' · No enviado',unknown:' · Sin confirmación',sending:' · Enviando'}[m.status]||'';time.textContent=localTime(m.at)+label;b.append(time);container.append(b);}
  if(nearBottom||!container.scrollTop)container.scrollTop=container.scrollHeight;
}
async function refresh(){
  if(refreshing||busy||$('app').hidden)return;
  refreshing=true;$('refresh').disabled=true;$('appError').textContent='';
  try{
    const d=await api('api/list');threads=d.threads;$('availability').textContent=d.enabled?'Atención habilitada · '+threads.length+' solicitudes activas':'Atención desactivada · puedes cerrar las solicitudes restantes';
    if(selected&&!threads.some(t=>t.id===selected)){hideChat();$('appError').textContent='La solicitud terminó o expiró.';}
    drawList();if(selected)await detail();
  }catch(err){$('appError').textContent=errorText(err);}
  finally{refreshing=false;$('refresh').disabled=false;}
}
$('refresh').addEventListener('click',refresh);
$('back').addEventListener('click',()=>{if(!busy)$('layout').classList.remove('detail');});
$('reply').addEventListener('input',()=>{draftId=null;});
$('send').addEventListener('click',async()=>{
  const text=$('reply').value.trim();if(!selected||!current?.can_reply||busy||!text)return;
  busy=true;const id=selected;draftId=draftId||crypto.randomUUID();$('send').disabled=true;$('reply').disabled=true;$('close').disabled=true;$('chatError').textContent='';
  try{await api('api/send',{id,messageId:draftId,text});$('reply').value='';draftId=null;}
  catch(err){if(err.sendStatus==='failed')draftId=null;$('chatError').textContent=errorText(err)+' Revisa el estado antes de intentar otro envío.';}
  finally{busy=false;$('close').disabled=false;await refresh();}
});
$('close').addEventListener('click',async()=>{
  if(!selected||busy)return;
  if(!confirm('¿Cerrar la atención y borrar esta conversación de la bandeja? El menú automático seguirá disponible.'))return;
  busy=true;$('close').disabled=true;$('send').disabled=true;
  try{await api('api/close',{id:selected});hideChat();}
  catch(err){$('chatError').textContent=errorText(err);}
  finally{busy=false;$('close').disabled=false;await refresh();}
});
let pushRegistration=null,pushStatus=null,pushSubscription=null,pushBusy=false;
const pushSupported=()=>('serviceWorker' in navigator)&&('PushManager' in window)&&('Notification' in window);
function pushStatusUI(){
  const status=$('pushStatus');
  const available=!!pushStatus&&pushStatus.configured;
  $('pushEnable').hidden=!available||!pushSupported()||!!pushStatus.here;
  $('pushTest').hidden=!available||!pushStatus.here;
  $('pushDisable').hidden=!available||!pushStatus.active;
  for(const id of ['pushEnable','pushTest','pushDisable'])$(id).disabled=pushBusy;
  if(!available){status.textContent='Avisos no configurados.';return;}
  if(!pushSupported()){status.textContent=pushStatus.active?'Avisos activos en otro dispositivo.':'Este navegador no admite avisos.';return;}
  if(Notification.permission==='denied'){status.textContent='Permiso bloqueado. Habilítalo en los ajustes de Chrome.';return;}
  if(pushStatus.here){status.textContent='Activos en este dispositivo hasta '+localTime(pushStatus.expires_at)+'. Cierra la bandeja sin salir de la sesión para recibir avisos.';return;}
  status.textContent=pushStatus.active?'Activos en otro dispositivo. Activarlos aquí sustituirá ese dispositivo.':'Desactivados. Actívalos para recibir avisos aunque cierres la bandeja.';
}
async function pushRefresh(){
  if($('app').hidden)return;
  try{
    if(pushSupported()){
      pushRegistration=await navigator.serviceWorker.register('/bandeja/sw.js',{scope:'/bandeja',updateViaCache:'none'});
      if(!pushRegistration.active){await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('No se pudo preparar el servicio de notificaciones.')),7000))]);pushRegistration=await navigator.serviceWorker.getRegistration('/bandeja');}
      pushSubscription=await pushRegistration.pushManager.getSubscription();
    }
    pushStatus=await api('api/push/status',{endpoint:pushSubscription?.endpoint||''});
  }catch{pushStatus=null;}
  pushStatusUI();
}
function publicBytes(value){
  const decoded=atob(value.replaceAll('-','+').replaceAll('_','/').padEnd(Math.ceil(value.length/4)*4,'='));
  return Uint8Array.from(decoded,c=>c.charCodeAt(0));
}
$('pushEnable').addEventListener('click',async()=>{
  if(pushBusy||!pushStatus?.configured||!pushRegistration)return;
  if(pushStatus.active&&!pushStatus.here&&!confirm('¿Activar los avisos aquí y desactivarlos en el otro dispositivo?'))return;
  pushBusy=true;pushStatusUI();$('pushError').textContent='';
  try{
    const permission=await Notification.requestPermission();
    if(permission!=='granted')throw Error('Permite las notificaciones en Chrome para activarlas.');
    const publicKey=publicBytes(pushStatus.publicKey);
    let sub=await pushRegistration.pushManager.getSubscription();
    if(sub){
      const existing=new Uint8Array(sub.options.applicationServerKey||new ArrayBuffer(0));
      if(existing.length!==publicKey.length||!existing.every((b,i)=>b===publicKey[i])){await sub.unsubscribe();sub=null;}
    }
    if(!sub)sub=await pushRegistration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKey});
    pushSubscription=sub;
    await api('api/push/enable',{subscription:sub.toJSON()});
  }catch(err){$('pushError').textContent=errorText(err);}
  finally{pushBusy=false;await pushRefresh();}
});
$('pushTest').addEventListener('click',async()=>{
  if(pushBusy||!pushSubscription)return;
  pushBusy=true;pushStatusUI();$('pushError').textContent='';
  try{await api('api/push/test',{endpoint:pushSubscription.endpoint});$('pushError').textContent='Aviso enviado al servicio. Comprueba que llegue a tu celular.';}
  catch(err){$('pushError').textContent=errorText(err);}
  finally{pushBusy=false;await pushRefresh();}
});
$('pushDisable').addEventListener('click',async()=>{
  if(pushBusy)return;
  pushBusy=true;pushStatusUI();$('pushError').textContent='';
  try{
    await api('api/push/disable');
    if(pushSubscription)await pushSubscription.unsubscribe().catch(()=>false);
    if(pushRegistration){const notifications=await pushRegistration.getNotifications().catch(()=>[]);for(const n of notifications)n.close();}
  }catch(err){$('pushError').textContent=errorText(err);}
  finally{pushBusy=false;await pushRefresh();}
});
if(!$('app').hidden)pushRefresh();

if(!$('app').hidden){refresh();setInterval(()=>{if(document.visibilityState==='visible')refresh();},45000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh();});}
</script></body></html>`;
  return new Response(html,{headers:{...inboxHeaders,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; connect-src 'self'; worker-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"}});
}

async function saveMenuState(env,hash,state,now){
 await env.DB.prepare('INSERT INTO sessions(contact_hash,area,paused_until,updated_at) VALUES(?,?,?,?) ON CONFLICT(contact_hash) DO UPDATE SET area=excluded.area,paused_until=excluded.paused_until,updated_at=excluded.updated_at').bind(hash,state.area,state.pausedUntil,now).run();
}
async function process(env,payload){
 if(!botActive(env))return;
 if(!payload.entry?.some(e=>e.changes?.some(c=>c.field==='messages'&&String(c.value?.metadata?.phone_number_id)===String(env.PHONE_NUMBER_ID)&&c.value?.messages?.length)))return;
 const data=await catalog(env),parsed=readCatalog(data);
 if(!/^s[ií]$/i.test(parsed.cfg['Bot activo']||''))return;
 const ready=await inboxReady(env), humanAvailable=ready&&parsed.human;
 for(const entry of payload.entry||[])for(const change of entry.changes||[]){
  const v=change.value;if(change.field!=='messages'||String(v?.metadata?.phone_number_id)!==String(env.PHONE_NUMBER_ID))continue;
  for(const m of v.messages||[]){
   if(!m.id||!m.from||!/^\d{5,20}$/.test(m.from))continue;
   const now=Date.now(),ts=Number(m.timestamp)*1000;
   if(!Number.isFinite(ts)||ts>now+60000||now-ts>HUMAN_SEND_WINDOW)continue;
   const msgHash=await hmac(env.STATE_SECRET,'msg:'+m.id);
   const unique=await env.DB.prepare('INSERT OR IGNORE INTO processed(msg_hash,received_at) VALUES(?,?)').bind(msgHash,now).run();
   if(unique.meta.changes!==1)continue;
   await recordStats(env,now,[['received']],m.from);
   const contactHash=await hmac(env.STATE_SECRET,'contact:'+m.from);
   const row=await env.DB.prepare('SELECT area,paused_until,updated_at FROM sessions WHERE contact_hash=?').bind(contactHash).first();
   const recent=row&&now-row.updated_at<7*86400000;
   // La existencia de una solicitud y el modo de escritura son independientes.
   // paused_until solo marca el modo humano si coincide con la solicitud vigente.
   const input=m.type==='text'?m.text?.body:m.type==='interactive'?m.interactive?.list_reply?.title??m.interactive?.button_reply?.title:'';
   const thread=ready?await activeThread(env,contactHash,now):null;
   const inHumanMode=!!(humanAvailable&&thread&&recent&&Number(row.paused_until)===Number(thread.expires_at));
   const state=recent?{area:row.area,pausedUntil:inHumanMode?thread.expires_at:0}:{};

   if(['cerrar atencion','cerrar atencion humana'].includes(normal(input))){
    if(thread){
     await deleteThread(env,thread.id,contactHash);
     await recordStats(env,now,[['human_closed_user']],m.from);
    }
    const result=reply('0',{...state,pausedUntil:0},data,now,humanAvailable);
    await recordInteraction(env,now,result,m.from);
    const header=thread?'Tu solicitud de atención humana fue cerrada.':
      !ready&&env.INBOX_ENABLED==='YES'?'En este momento no puedo comprobar el cierre de una solicitud humana. Puedes continuar en el menú automático.':'No tienes una solicitud humana activa.';
    await saveMenuState(env,contactHash,result.state,now);
    await send(env,m.from,header+'\n\n'+result.text);
    continue;
   }

   const result=reply(input,state,data,now,humanAvailable);
   if(result.text===null&&thread&&inHumanMode){
    if(await recordHuman(env,thread,msgHash,input,m.type,ts,now)){
     await recordStats(env,now,[['human_inbound']],m.from);await notifyPush(env,'message');
    }
    continue;
   }
   const enteringHuman=humanAvailable&&result.state.pausedUntil>now;
   // Retomar una solicitud activa no crea otra ni prolonga su vencimiento.
   await recordInteraction(env,now,enteringHuman&&thread
     ?{...result,report:{...result.report,kind:'human_resume'}}:result,m.from);
   if(enteringHuman&&thread){
    const notice=[
     'Has retomado la atención humana. Escribe tu consulta; el equipo puede responder en este mismo chat.',
     '0 = menú automático sin cerrar la solicitud. 8 = menú anterior. CERRAR ATENCIÓN = finalizar y borrar la solicitud.',
     'Las respuestas del equipo se identifican como «Respuesta del equipo EPJA».'
    ].join('\n\n');
    if(await send(env,m.from,notice)){
     await saveMenuState(env,contactHash,{...result.state,pausedUntil:thread.expires_at},now);
     await recordStats(env,now,[['human_resumed']],m.from);
    }
    continue;
   }
   if(enteringHuman){
    let opened;
    try{opened=await openThread(env,contactHash,m.from,ts,now);}
    catch{console.error('Inbox ticket creation failed');}
    if(!opened){
     if(await activeThread(env,contactHash,now).catch(()=>null))continue;
     const fallback=reply(input,state,data,now,false);
     if(await send(env,m.from,fallback.text))await saveMenuState(env,contactHash,fallback.state,now);
     continue;
    }
    // Las instrucciones de coexistencia son fijas para no reutilizar textos antiguos del alimentador.
    const notice=[
     'Tu solicitud de atención humana fue registrada. Escribe tu consulta en texto; una persona del equipo podrá responder cuando esté disponible.',
     '0 = menú automático sin cerrar la solicitud. 8 = menú anterior. 9 = retomar la atención humana. CERRAR ATENCIÓN = finalizar y borrar la solicitud.',
     'El equipo podrá responder mientras navegas por el menú. Sus mensajes se identifican como «Respuesta del equipo EPJA».',
     'Se guardan temporalmente tu número y los mensajes de la atención humana, cifrados. Las consultas del menú automático no se guardan en la bandeja. No envíes RUT, certificados, contraseñas ni datos sensibles. La solicitud vence en 24 horas.',
     'Aviso de privacidad: https://bot.example.org/privacidad'
    ].join('\n\n');
    let sent=false;
    try{sent=await send(env,m.from,notice);}catch{console.error('Inbox acknowledgement failed');}
    if(sent){await saveMenuState(env,contactHash,{...result.state,pausedUntil:opened.expires_at},now);await recordStats(env,now,[['human_opened']],m.from);await notifyPush(env,'request');}
    else await deleteThread(env,opened.id,contactHash);
    continue;
   }

   // Salir del modo humano con 0/8 NO borra la solicitud ni sus mensajes.
   // Primero se desactiva la ruta humana, incluso si el menú no puede enviarse.
   if(inHumanMode||(!humanAvailable&&thread&&recent&&Number(row.paused_until)>now)){
    const reminder=humanAvailable?
     'Estás en el menú automático. Tu solicitud humana sigue abierta; puedes retomarla con 9 o finalizarla con CERRAR ATENCIÓN.':
     'La atención humana está desactivada temporalmente. Puedes continuar con el menú automático o escribir CERRAR ATENCIÓN para finalizar la solicitud.';
    await saveMenuState(env,contactHash,result.state,now);
    if(result.text)await send(env,m.from,reminder+'\n\n'+result.text);
    continue;
   }
   if(result.text&&await send(env,m.from,result.text))await saveMenuState(env,contactHash,result.state,now);
  }
 }
}
// Aviso de privacidad e instrucciones de supresión — fase de pruebas
function privacyPage(path,method){
 if(method!=='GET'&&method!=='HEAD')return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
 const deletion=path==='/eliminar-datos';
 const title=deletion?'Solicitud de eliminación de datos':'Política de privacidad';
 const email='bot@example.org';
 const policy=`
 <p class="lead">Este asistente de WhatsApp entrega información sobre matrículas EPJA, exámenes libres y consultas generales del Liceo Gabriela Mistral de Independencia. No realiza matrículas ni recibe documentos de inscripción.</p>
 <p class="notice"><strong>Alcance:</strong> versión 1.5 del aviso para la fase de pruebas controladas, 29 de diciembre de 2026. No habilita por sí sola el servicio para la comunidad.</p>
 <h2>Quién administra el servicio</h2>
 <p>Equipo Jornada EPJA del Liceo Gabriela Mistral.</p>
 <p><strong>Encargados:</strong> Convivencia Educativa y Unidad Técnica Pedagógica de la jornada EPJA.</p>
 <p><strong>Creadora del bot:</strong> RoArriaza.</p>
 <p>Contacto: <a href="mailto:${email}">${email}</a>. Antes de abrir el servicio al público se actualizará este aviso con la identificación formal del responsable y las condiciones del tratamiento institucional.</p>
 <h2>Qué datos se procesan y para qué</h2>
 <p>Al enviar un mensaje, WhatsApp comunica al sistema el número o identificador del remitente, los datos del mensaje y la hora. El asistente analiza el contenido de la consulta para identificar el tema y responder a quien escribió. En las pruebas se utiliza información de participantes voluntarios y datos ficticios; no se solicitan antecedentes de estudiantes.</p>
 <p>En la atención automática no se conservan los números de teléfono ni el texto de las conversaciones. Se guardan identificadores seudonimizados, la sección del menú, el estado y fechas técnicas, además de un contador mensual de intentos de envío y contadores estadísticos diarios agregados, sin identificadores ni contenido de las consultas, para evaluar el funcionamiento del servicio. Los números configurados como contactos de prueba quedan excluidos de esos contadores. Si solicitas atención humana (opción 9), se conserva temporalmente tu número, los mensajes que escribas en el modo humano y las respuestas del equipo, cifrados en la base de datos, para que el equipo autorizado pueda responder. Puedes volver al menú automático con 0 u 8 sin cerrar la solicitud y retomar el modo humano con 9. Los mensajes escritos en el menú automático no se incorporan a la bandeja humana. No se descargan fotos, audios ni documentos. No se incorpora a la bandeja el historial anterior a esa solicitud.</p>
 <p>No envíes por el chat RUT, contraseñas, documentos de identidad, certificados, datos de salud ni otros antecedentes privados. Las consultas personales deben tratarse por los canales institucionales autorizados.</p>
 <h2>Servicios que intervienen</h2>
 <ul><li>Meta y WhatsApp permiten recibir y responder mensajes y procesan los datos propios del servicio de mensajería.</li><li>Cloudflare aloja el programa y su base de datos; sus registros técnicos permiten diagnosticar el funcionamiento.</li><li>Google Docs contiene el catálogo de respuestas informativas; el bot no escribe allí las consultas de WhatsApp.</li></ul>
 <p>El equipo autorizado puede activar avisos de navegador en un dispositivo Chrome. Se guarda cifrada su suscripción técnica, sin asociarla a un consultante, por hasta 90 días o hasta que se desactive; Google Firebase Cloud Messaging transporta avisos genéricos cifrados de nueva solicitud o nuevo mensaje, sin nombres, teléfonos ni contenido de las consultas. Los avisos de una ráfaga pueden agruparse. No son una garantía de entrega. Cerrar la bandeja no desactiva los avisos, que pueden seguir activos tras expirar la sesión; salir explícitamente del dispositivo receptor o desactivar los avisos los detiene, salvo los que ya estén en tránsito.</p>
 <p>Estas plataformas pueden procesar información fuera de Chile. Sus registros e historiales tienen condiciones de conservación propias. Los informes internos de funcionamiento contienen exclusivamente estadísticas agregadas; se enviarán por correo institucional a destinatarios autorizados. El asistente no utiliza los mensajes para publicidad, venta de datos ni entrenamiento de inteligencia artificial.</p>
 <h2>Conservación y seguridad</h2>
 <p>Cada solicitud humana deja de estar disponible tras 24 horas desde su creación y se borra cuando la cierras escribiendo CERRAR ATENCIÓN, cuando el equipo la cierra desde la bandeja o en la limpieza automática diaria tras su vencimiento. Volver al menú automático no la cierra. Las copias de recuperación y los historiales externos pueden persistir temporalmente. El equipo dispone de una bandeja protegida por contraseña, sesiones de acceso de duración limitada y cifrado de números y mensajes. Las sesiones del asistente vencen tras siete días de inactividad y los registros de mensajes procesados se programan para eliminación diaria al superar siete días. Las copias de recuperación de Cloudflare D1 pueden conservar registros eliminados por hasta siete días adicionales en el plan gratuito. La limpieza automática no elimina el historial que pueda conservar WhatsApp, los dispositivos o los servicios de mensajería.</p>
 <p>La comunicación se realiza mediante HTTPS; se verifica la autenticidad de las notificaciones de Meta y las credenciales del programa se guardan como secretos de configuración. Estas medidas no garantizan que no pueda existir un incidente de seguridad.</p>
 <h2>Tus derechos y solicitudes</h2>
 <p>Si participas en la prueba, puedes dejar de hacerlo en cualquier momento. Para consultar, solicitar acceso, rectificación, supresión u oposición al tratamiento, o hacer preguntas sobre el uso de tus datos, escribe al correo de contacto. El equipo te indicará los pasos necesarios y confirmará el resultado cuando corresponda.</p>
 <p><a class="action" href="/eliminar-datos">Cómo solicitar la eliminación de datos</a></p>`;
 const instructions=`
 <p class="lead">Si quieres que el Equipo Jornada EPJA del Liceo Gabriela Mistral elimine los datos que conserva el asistente de prueba, puedes solicitarlo por correo electrónico, sin necesidad de ingresar a una cuenta en este sitio.</p>
 <ol><li>Escribe a <a href="mailto:${email}?subject=Solicitud%20de%20eliminaci%C3%B3n%20de%20datos">${email}</a>.</li><li>Indica que solicitas la eliminación de tus datos del bot y señala el teléfono de WhatsApp asociado, incluido el código de país, para identificar tu solicitud. No incluyas tu RUT, contraseñas ni documentos de identidad.</li><li>El equipo confirmará la recepción, verificará tu identidad de manera proporcionada si es necesario y gestionará la solicitud. Te informará el resultado o cualquier limitación aplicable.</li></ol>
 <p>Los datos de una solicitud humana activa también pueden eliminarse desde la bandeja autorizada. Los registros de sesión y deduplicación están sujetos a limpieza diaria automática cuando superan siete días. Las copias técnicas de recuperación pueden persistir temporalmente. El historial de WhatsApp o de los dispositivos requiere una gestión separada; esta solicitud no lo borra automáticamente.</p>
 <p><a class="action" href="/privacidad">Volver a la política de privacidad</a></p>`;
 const html=`<!doctype html><html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>${title} | EPJA LGM</title><style>
 :root{color-scheme:light;--ink:#18263a;--navy:#122b4c;--gold:#b68c35;--paper:#fff;--bg:#f4f6f9}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:17px;line-height:1.65}header{background:var(--navy);color:white;border-bottom:4px solid var(--gold);padding:20px 24px}.wrap{max-width:780px;margin:auto}header p{margin:0;font-weight:650;line-height:1.4}main{max-width:780px;margin:28px auto;padding:26px 36px;background:var(--paper);border:1px solid #dce3eb;border-radius:10px}h1{font-size:clamp(1.75rem,5vw,2.3rem);line-height:1.16;color:var(--navy);margin:0 0 20px}h2{font-size:1.2rem;line-height:1.3;color:var(--navy);margin:28px 0 8px}p{margin:0 0 14px}li{margin:0 0 9px}ul,ol{padding-left:24px}a{color:#154b85;overflow-wrap:anywhere}a:focus-visible{outline:3px solid var(--gold);outline-offset:3px}.lead{font-size:1.07rem}.notice{border-left:3px solid var(--gold);background:#f8f5eb;padding:12px 16px}.action{display:inline-block;border:1px solid #234469;border-radius:6px;padding:10px 14px;font-weight:600;text-decoration:none}footer{max-width:780px;margin:0 auto;padding:0 24px 28px;color:#40516a;font-size:.9rem}@media(max-width:810px){main{margin:16px;padding:24px 20px}header{padding:16px 20px}}
 </style></head><body><header><div class="wrap"><p>EPJA · Liceo Gabriela Mistral</p></div></header><main><h1>${title}</h1>${deletion?instructions:policy}</main><footer>Equipo Jornada EPJA del Liceo Gabriela Mistral · Independencia, Chile</footer></body></html>`;
 return new Response(method==='HEAD'?null:html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});
}

export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url);
  if(url.pathname==='/bandeja'||url.pathname.startsWith('/bandeja/'))return inboxRoute(request,env,url);
  if(url.pathname==='/privacidad'||url.pathname==='/eliminar-datos')return privacyPage(url.pathname,request.method);
  if(url.pathname==='/report-data')return reportData(request,env,url);
  if(url.pathname==='/health')return json({status:'ok',sending:env.META_FREE_CONFIRMED==='YES'&&env.BOT_ENABLED==='YES'});
  if(url.pathname!=='/webhook')return new Response('Not found',{status:404});
  if(request.method==='GET'){
   return url.searchParams.get('hub.mode')==='subscribe'&&env.VERIFY_TOKEN&&safeEq(url.searchParams.get('hub.verify_token'),env.VERIFY_TOKEN)?new Response(url.searchParams.get('hub.challenge')||''):new Response('Forbidden',{status:403});
  }
  if(request.method!=='POST')return new Response('Method not allowed',{status:405});
  if(!env.META_APP_SECRET||!env.STATE_SECRET)return new Response('Unavailable',{status:503});
  if(Number(request.headers.get('content-length')||0)>1048576)return new Response('Too large',{status:413});
  const body=await request.arrayBuffer();if(body.byteLength>1048576)return new Response('Too large',{status:413});
  const sig=await hmac(env.META_APP_SECRET,body);
  if(!safeEq(request.headers.get('x-hub-signature-256'),'sha256='+sig))return new Response('Forbidden',{status:403});
  let p;try{p=JSON.parse(new TextDecoder().decode(body));}catch{return new Response('Invalid JSON',{status:400});}
  if(p.object!=='whatsapp_business_account')return new Response('OK');
  ctx.waitUntil(process(env,p).catch(()=>console.error('Webhook processing failed')));
  return new Response('OK');
 },
 async scheduled(event,env,ctx){
  const cutoff=Date.now()-7*86400000;
  ctx.waitUntil(Promise.all([env.DB.batch([env.DB.prepare('DELETE FROM processed WHERE received_at<?').bind(cutoff),env.DB.prepare('DELETE FROM sessions WHERE updated_at<?').bind(cutoff)]),cleanInbox(env),cleanPush(env),recordStats(env,Date.now())]));
 }
};
