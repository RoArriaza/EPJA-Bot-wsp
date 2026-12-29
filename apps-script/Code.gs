// INFORMES ESTADÍSTICOS BOT EPJA LGM · v1.0
// Crear e instalar este proyecto exclusivamente desde bot@example.org.
// El secreto REPORT_API_TOKEN se configura en Propiedades del script (no aquí).
const INFORMES = Object.freeze({
  timezone: 'America/Santiago',
  endpoint: 'https://bot.example.org/report-data',
  sender: 'bot@example.org',
  recipients: [
    'responsable1@example.org',
    'responsable2@example.org',
    'bot@example.org'
  ],
  intervalMinutes: 15,
  handler: 'enviarInformesProgramados',
  retryDays: 7
});
const AREAS = ['Matrículas EPJA','Exámenes libres','Información general','Menú principal'];
const TYPES = {semanal:'Semanal',quincenal:'Quincenal',mensual:'Mensual',prueba:'Prueba'};

function properties_(){return PropertiesService.getScriptProperties();}
function assertSender_(){
  const email=String(Session.getEffectiveUser().getEmail()||'').toLowerCase();
  if(email!==INFORMES.sender)throw new Error('Abre este proyecto e instala el activador desde '+INFORMES.sender+'. No se enviaron correos.');
}
function token_(){
  const v=properties_().getProperty('REPORT_API_TOKEN');
  if(!v||v.length<32||/\s/.test(v))throw new Error('Falta configurar REPORT_API_TOKEN en las propiedades del script (sin espacios).');
  return v;
}
function chileDay_(now){return Utilities.formatDate(now,INFORMES.timezone,'yyyy-MM-dd');}
function chileClock_(now){return Utilities.formatDate(now,INFORMES.timezone,'HHmm');}
function parseDay_(s){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s))throw new Error('Fecha inválida.');
  const d=new Date(s+'T00:00:00Z');
  if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==s)throw new Error('Fecha inválida.');
  return d;
}
function dateKey_(d){return d.toISOString().slice(0,10);}
function addDays_(s,n){const d=parseDay_(s);d.setUTCDate(d.getUTCDate()+n);return dateKey_(d);}
function civil_(y,m,d){return dateKey_(new Date(Date.UTC(y,m,d)));}
function showDate_(s){return s.split('-').reverse().join('/');}
function days_(from,to){const out=[];for(let d=from;d<=to;d=addDays_(d,1))out.push(d);return out;}
function job_(type,from,to,due){return {type,from,to,due};}
function planned_(day){
  const d=parseDay_(day), y=d.getUTCFullYear(), m=d.getUTCMonth(), n=d.getUTCDate();
  const jobs=[];
  if(d.getUTCDay()===1)jobs.push(job_('semanal',addDays_(day,-7),addDays_(day,-1),day));
  if(n===1){
    jobs.push(job_('quincenal',civil_(y,m-1,16),addDays_(day,-1),day));
    jobs.push(job_('mensual',civil_(y,m-1,1),addDays_(day,-1),day));
  }else if(n===16){
    jobs.push(job_('quincenal',civil_(y,m,1),civil_(y,m,15),day));
  }
  return jobs;
}
function jobKey_(j){return 'REPORTE_'+j.type+'_'+j.from+'_'+j.to;}

function fetchReport_(job){
  const url=INFORMES.endpoint+'?from='+encodeURIComponent(job.from)+'&to='+encodeURIComponent(job.to);
  let response;
  try {
    response=UrlFetchApp.fetch(url,{
      method:'get',headers:{Authorization:'Bearer '+token_()},
      muteHttpExceptions:true,followRedirects:false
    });
  }catch(e){throw new Error('No fue posible consultar Cloudflare. Comprueba la propiedad REPORT_API_TOKEN y la disponibilidad del Worker.');}
  const status=response.getResponseCode();
  if(status===403)throw new Error('Cloudflare rechazó la clave. Comprueba que REPORT_API_TOKEN coincide exactamente en ambos servicios.');
  if(status===404)throw new Error('La consulta privada del Worker no está habilitada. Revisa el secreto REPORT_API_TOKEN en Cloudflare y su implementación.');
  if(status!==200)throw new Error('Cloudflare devolvió HTTP '+status+'. No se envió el informe.');
  let data;
  try{data=JSON.parse(response.getContentText());}catch(e){throw new Error('Respuesta estadística inválida.');}
  if(!data||data.version!==1||data.timezone!==INFORMES.timezone||data.from!==job.from||data.to!==job.to||!Array.isArray(data.rows))
    throw new Error('La respuesta no coincide con el período solicitado.');
  if(data.coverage_started_at!==null&&!Number.isFinite(Date.parse(data.coverage_started_at)))throw new Error('Fecha de cobertura inválida.');
  if(data.rows.length>2000)throw new Error('Respuesta fuera del tamaño esperado.');
  for(const r of data.rows){
    if(!r||typeof r.day!=='string'||r.day<job.from||r.day>job.to||
       typeof r.metric!=='string'||typeof r.category!=='string'||!Number.isSafeInteger(r.total)||r.total<0)
      throw new Error('Fila estadística inválida.');
    parseDay_(r.day);
  }
  if(data.rows.length&&!data.coverage_started_at)throw new Error('Falta el comienzo de cobertura de las estadísticas.');
  return data;
}
function coverage_(job,data){
  if(!data.coverage_started_at)return {available:false,start:null,text:'Sin cobertura estadística inicial registrada. No es posible informar cifras para este período.'};
  const startAt=new Date(data.coverage_started_at), start=chileDay_(startAt);
  const label=Utilities.formatDate(startAt,INFORMES.timezone,'dd/MM/yyyy HH:mm');
  if(start>job.to)return {available:false,start,text:'Sin cobertura: la recopilación estadística comenzó el '+label+', después del período informado.'};
  if(start>=job.from)return {available:true,start,text:'Cobertura parcial: estadísticas disponibles desde el '+label+' (hora de Chile). No se reconstruyen datos anteriores.'};
  return {available:true,start,text:'Cobertura del período solicitado. La recopilación comenzó el '+label+' (hora de Chile).'};
}
function sum_(rows,metric,category,day){
  return rows.reduce((n,r)=>n+(r.metric===metric&&(category===undefined||r.category===category)&&(day===undefined||r.day===day)?r.total:0),0);
}
function escape_(v){return String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function num_(value,available=true){return available?String(value):'—';}
function table_(headers,rows){
  const cell='padding:8px 10px;border-bottom:1px solid #dbe2e9;text-align:left;color:#17334e;font-family:Arial,sans-serif;font-size:13px;';
  return '<table role="table" style="border-collapse:collapse;width:100%;margin:8px 0 20px;"><thead><tr>'+
    headers.map(h=>'<th style="'+cell+'background:#e9eef4;font-weight:bold;">'+escape_(h)+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td style="'+cell+'">'+escape_(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function reportMail_(job,data,test){
  const c=coverage_(job,data),rows=data.rows;
  const total=(m,k)=>num_(sum_(rows,m,k),c.available);
  const summary=[
    ['Mensajes recibidos',total('received')],
    ['Interacciones del asistente automático',total('automatic_interaction')],
    ['Respuestas automáticas aceptadas por WhatsApp',total('send_accepted','automatic')],
    ['Mensajes dirigidos al equipo humano',total('human_inbound')],
    ['Solicitudes humanas nuevas confirmadas',total('human_opened')],
    ['Intentos de solicitar atención humana disponible',total('human_requested','available')],
    ['Intentos de solicitar atención humana no disponible',total('human_requested','unavailable')],
    ['Reingresos a una solicitud humana abierta',total('human_resumed')],
    ['Respuestas humanas aceptadas por WhatsApp',total('send_accepted','human')],
    ['Solicitudes cerradas por el usuario',total('human_closed_user')],
    ['Consultas no reconocidas por el asistente',total('unrecognized')],
    ['Mensajes sin texto interpretable por el asistente',total('attachment')]
  ];
  const byArea=AREAS.map(a=>[a,total('automatic_interaction',a)]);
  const outcomes=[
    ['Aceptado por WhatsApp',total('send_accepted','automatic'),total('send_accepted','human')],
    ['Rechazado por WhatsApp',total('send_rejected','automatic'),total('send_rejected','human')],
    ['Bloqueado por límite mensual o envíos deshabilitados',total('send_quota','automatic'),total('send_quota','human')],
    ['Resultado no confirmado o error técnico',total('send_unknown','automatic'),total('send_unknown','human')]
  ];
  const daily=days_(job.from,job.to).map(day=>{
    const known=c.available&&day>=c.start;
    const v=(m,k)=>num_(sum_(rows,m,k,day),known);
    const label=showDate_(day)+(known&&day===c.start?' (parcial)':'');
    return [label,v('received'),v('send_accepted','automatic'),v('human_opened'),v('send_accepted','human')];
  });
  const period=showDate_(job.from)+' al '+showDate_(job.to);
  const type=TYPES[job.type];
  const notes=[
    'Estas cifras cuentan mensajes e interacciones, no personas distintas ni matrículas realizadas.',
    'Una respuesta aceptada por WhatsApp no acredita su entrega, lectura ni resolución de la consulta.',
    'Las áreas indican el destino de la interacción automática (incluye navegación y consultas no reconocidas). Las cifras pueden incluir pruebas de funcionamiento.',
    'Cero significa que no existe actividad registrada para un día cubierto; no certifica disponibilidad continua. El guion (—) indica falta de cobertura anterior al inicio del registro.',
    'No se incluyen números telefónicos, identificadores ni contenido de conversaciones.'
  ];
  const warning=test?'PRUEBA TÉCNICA — no corresponde a un informe programado. La fecha actual todavía está en curso.':null;
  const subject=(test?'[PRUEBA] ':'')+'Bot EPJA LGM | Informe '+type.toLowerCase()+' | '+period;
  const title=(test?'Prueba de informe':'Informe '+type.toLowerCase())+' de atenciones';
  const plainSection=(heading,values)=>heading+'\n'+values.map(r=>r.join(' | ')).join('\n');
  const dailyHeaders=['Fecha','Recibidos','Automáticas aceptadas','Solicitudes humanas nuevas','Humanas aceptadas'];
  const outcomeHeaders=['Resultado','Automáticas','Humanas'];
  const plain=[
    'LICEO GABRIELA MISTRAL · JORNADA EPJA',title,period,
    warning,c.text,
    plainSection('INDICADORES',summary),
    plainSection('INTERACCIONES POR ÁREA',byArea),
    plainSection('RESULTADOS DE ENVÍO',[outcomeHeaders,...outcomes]),
    plainSection('ACTIVIDAD DIARIA',[dailyHeaders,...daily]),
    'NOTAS DE INTERPRETACIÓN\n'+notes.map(n=>'• '+n).join('\n'),
    'Bot EPJA LGM · Informe automático · Hora de Chile'
  ].filter(Boolean).join('\n\n');
  const h2=t=>'<h2 style="font-size:17px;color:#17334e;margin:24px 0 4px;">'+escape_(t)+'</h2>';
  const html='<div style="font-family:Arial,sans-serif;max-width:760px;margin:auto;color:#24384b;line-height:1.45;">'+
    '<div style="background:#142a43;color:white;padding:20px 22px;border-bottom:5px solid #d3ad55;">'+
      '<div style="font-size:12px;font-weight:bold;letter-spacing:.6px;">LICEO GABRIELA MISTRAL · JORNADA EPJA</div>'+
      '<h1 style="font-size:25px;margin:8px 0 4px;">'+escape_(title)+'</h1><div>'+escape_(period)+'</div></div>'+
    '<div style="padding:12px 4px;">'+(warning?'<p style="background:#fff2cf;color:#654719;padding:10px;">'+escape_(warning)+'</p>':'')+
    '<p style="padding:11px;background:#f3f6f9;border-left:4px solid #d3ad55;">'+escape_(c.text)+'</p>'+
    h2('Indicadores del período')+table_(['Indicador','Total'],summary)+
    h2('Interacciones por área')+table_(['Área','Interacciones'],byArea)+
    h2('Resultados de envío')+table_(outcomeHeaders,outcomes)+
    h2('Actividad por día')+table_(dailyHeaders,daily)+
    h2('Notas de interpretación')+'<ul style="font-size:13px;padding-left:20px;">'+notes.map(n=>'<li>'+escape_(n)+'</li>').join('')+'</ul>'+
    '<p style="font-size:12px;color:#57697c;border-top:1px solid #dbe2e9;padding-top:10px;">Bot EPJA LGM · Informe automático · Hora de Chile</p></div></div>';
  return {subject,body:plain,htmlBody:html};
}

function sendMail_(mail,to){
  const recipients=Array.isArray(to)?to:[to];
  if(MailApp.getRemainingDailyQuota()<recipients.length)throw new Error('No hay cuota de correo suficiente para los destinatarios previstos.');
  MailApp.sendEmail({to:recipients.join(','),subject:mail.subject,body:mail.body,htmlBody:mail.htmlBody,name:'Bot EPJA LGM'});
}

// EJECUTAR PRIMERO. Un solo correo de prueba, exclusivamente al correo del bot.
function enviarPrueba(){
  assertSender_();token_();
  const today=chileDay_(new Date());
  const job=job_('prueba',today,today,today);
  const data=fetchReport_(job);
  sendMail_(reportMail_(job,data,true),INFORMES.sender);
  properties_().setProperty('PRUEBA_OK','YES');
  console.log('Prueba enviada únicamente a '+INFORMES.sender+'; '+data.rows.length+' filas estadísticas consultadas.');
}

// EJECUTAR SOLO DESPUÉS DE REVISAR EL CORREO DE PRUEBA.
function activarInformes(){
  assertSender_();token_();
  const p=properties_();
  if(p.getProperty('PRUEBA_OK')!=='YES')throw new Error('Primero ejecuta enviarPrueba y comprueba que llegó al correo del bot.');
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{
    // Instalar un único activador de este proyecto, sin tocar otros activadores.
    for(const t of ScriptApp.getProjectTriggers())if(t.getHandlerFunction()===INFORMES.handler)ScriptApp.deleteTrigger(t);
    ScriptApp.newTrigger(INFORMES.handler).timeBased().everyMinutes(INFORMES.intervalMinutes).create();
    if(!p.getProperty('ACTIVADO_DESDE'))p.setProperty('ACTIVADO_DESDE',chileDay_(new Date()));
    console.log('Informes activados. Se comprobará el calendario cada 15 minutos a partir de las 09:00, hora de Chile.');
  }finally{lock.releaseLock();}
}

// ACTIVADOR AUTOMÁTICO. No es necesario ejecutarlo manualmente.
function enviarInformesProgramados(){
  const p=properties_(),activated=p.getProperty('ACTIVADO_DESDE');
  if(!activated)return;
  const now=new Date(),today=chileDay_(now);
  if(chileClock_(now)<'0900')return;
  // Si el envío falla antes de llamar a MailApp, puede reintentarse durante 7 días.
  // No se generan informes cuya fecha de envío sea anterior a la activación.
  const first=addDays_(today,-(INFORMES.retryDays-1));
  const lower=activated>first?activated:first;
  const jobs=days_(lower,today).flatMap(planned_);
  if(!jobs.length)return;
  const lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
  const errors=[];
  try{
    for(const job of jobs){
      const key=jobKey_(job);
      // SENT, SENDING o UNCERTAIN impiden repetir un envío que pudo haberse completado.
      if(p.getProperty(key))continue;
      try{
        assertSender_();
        const mail=reportMail_(job,fetchReport_(job),false);
        if(MailApp.getRemainingDailyQuota()<INFORMES.recipients.length)throw new Error('Cuota de correo insuficiente.');
        p.setProperty(key,'SENDING '+new Date().toISOString());
        try{
          sendMail_(mail,INFORMES.recipients);
          p.setProperty(key,'SENT '+new Date().toISOString());
          console.log('Enviado: '+job.type+' '+job.from+' a '+job.to+'.');
        }catch(e){
          // El resultado puede ser ambiguo: evitar duplicados y dejar constancia para revisión.
          try{p.setProperty(key,'UNCERTAIN '+new Date().toISOString());}catch(ignore){}
          throw new Error('Envío no confirmado; no se reintentará automáticamente. Revisa Enviados en Gmail.');
        }
      }catch(e){errors.push(job.type+' '+job.from+' a '+job.to+': '+e.message);}
    }
  }finally{lock.releaseLock();}
  if(errors.length)throw new Error(errors.join('\n'));
}

// OPCIONAL: detener los correos sin modificar el Worker ni las estadísticas.
function desactivarInformes(){
  assertSender_();
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{
    properties_().deleteProperty('ACTIVADO_DESDE');
    for(const t of ScriptApp.getProjectTriggers())if(t.getHandlerFunction()===INFORMES.handler)ScriptApp.deleteTrigger(t);
    console.log('Envíos automáticos desactivados. El bot seguirá registrando estadísticas.');
  }finally{lock.releaseLock();}
}

// OPCIONAL: comprobar activación y registro de envíos. Nunca muestra el secreto.
function estadoInformes(){
  assertSender_();
  const p=properties_(),all=p.getProperties();
  console.log('Activado desde: '+(all.ACTIVADO_DESDE||'no activo'));
  console.log('Prueba: '+(all.PRUEBA_OK==='YES'?'correcta':'pendiente'));
  for(const key of Object.keys(all).filter(k=>k.startsWith('REPORTE_')).sort())console.log(key+' '+all[key]);
}
