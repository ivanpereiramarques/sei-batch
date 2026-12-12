/* Leitor local para PDFs com camada textual. Sem rede ou OCR. */
(function(root){
'use strict';
const latin=new TextDecoder('windows-1252');
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const rawString=b=>{let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return s;};
const bytes=s=>Uint8Array.from(s,c=>c.charCodeAt(0)&255);
const hex=s=>{s=s.replace(/\s/g,'');if(s.length%2)s+='0';return Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));};
const uni=s=>{const b=hex(s);let t='';for(let i=0;i+1<b.length;i+=2)t+=String.fromCharCode(b[i]*256+b[i+1]);return t;};
function literal(s){return bytes(s.slice(1,-1).replace(/\\(\r\n|\r|\n|[0-7]{1,3}|.)/gs,(_,v)=>{if(/^[0-7]+$/.test(v))return String.fromCharCode(parseInt(v,8));return ({n:'\n',r:'\r',t:'\t',b:'\b',f:'\f','\n':'','\r':'','\r\n':''})[v]??v;}));}
async function extract(file){
 if(file.size>25*1024*1024)throw Error('PDF acima de 25 MB: leitura manual');
 const raw=rawString(new Uint8Array(await file.arrayBuffer()));if(!raw.startsWith('%PDF-')||/\/Encrypt\b/.test(raw))throw Error('PDF inválido ou protegido');
 const objs=new Map(); const starts=[...raw.matchAll(/(?:^|[\r\n])(\d+)\s+(\d+)\s+obj\b/g)];
 for(let i=0;i<starts.length;i++){const m=starts[i],start=m.index+m[0].length,end=raw.lastIndexOf('endobj',starts[i+1]?.index??raw.length);if(end>start)objs.set(m[1],raw.slice(start,end));}
 async function stream(id){const o=objs.get(id)||'';const m=/\bstream\r?\n|\bstream\r/.exec(o);if(!m)return '';const dict=o.slice(0,m.index),begin=m.index+m[0].length;const len=/\/Length\s+(\d+)\s*(?!\d)(?=\/|>>|\r|\n)/.exec(dict);let end=len?begin+Number(len[1]):o.lastIndexOf('endstream');if(end<begin)return '';let b=bytes(o.slice(begin,end));if(/\/FlateDecode\b/.test(dict)){try{const payload=b;try{b=new Uint8Array(await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());}catch{ // PDFsharp may omit the Adler checksum; raw deflate retains the text stream.
 if(payload[0]!==0x78)return '';b=new Uint8Array(await new Response(new Blob([payload.subarray(2)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());}if(b.length>12*1024*1024)return '';}catch{return '';}}else if(/\/Filter\b/.test(dict))return '';return rawString(b);}
 function cmap(t){const map=new Map();for(const b of t.matchAll(/beginbfchar([\s\S]*?)endbfchar/g))for(const m of b[1].matchAll(/<([\da-f]+)>\s*<([\da-f]+)>/gi))map.set(m[1].toUpperCase(),uni(m[2]));for(const b of t.matchAll(/beginbfrange([\s\S]*?)endbfrange/g))for(const m of b[1].matchAll(/<([\da-f]+)>\s*<([\da-f]+)>\s*(<([\da-f]+)>|\[([^\]]*)\])/gi)){const a=parseInt(m[1],16),z=parseInt(m[2],16);if(z-a>4096)continue;const arr=m[5]?[...m[5].matchAll(/<([\da-f]+)>/gi)].map(x=>uni(x[1])):null;for(let j=a;j<=z;j++){const k=j.toString(16).padStart(m[1].length,'0').toUpperCase();map.set(k,arr?arr[j-a]||'':uni((parseInt(m[4],16)+j-a).toString(16).padStart(m[4].length,'0')));}}return map;}
 const fonts=new Map();for(const [id,o] of objs){if(!/\/Type\s*\/Font\b/.test(o))continue;const ref=/\/ToUnicode\s+(\d+)\s+\d+\s+R/.exec(o);fonts.set(id,{map:ref?cmap(await stream(ref[1])):null,wide:/\/Identity-[HV]|\/Subtype\s*\/Type0/.test(o)});}
 function decode(b,font){if(font?.map?.size){let out='',h=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();const widths=[...new Set([...font.map.keys()].map(k=>k.length))].sort((a,b)=>b-a);for(let i=0;i<h.length;){const w=widths.find(n=>font.map.has(h.slice(i,i+n)));if(w){out+=font.map.get(h.slice(i,i+w));i+=w;}else {out+='�';i+=font.wide?4:2;}}return out;}return font?.wide?'':latin.decode(b);}
 let text='';for(const [id,page] of objs){if(!/\/Type\s*\/Page\b/.test(page))continue;const c=/\/Contents\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/.exec(page);if(!c)continue;let res=page;const ref=/\/Resources\s+(\d+)\s+\d+\s+R/.exec(page);if(ref)res=objs.get(ref[1])||res;const fm=/\/Font\s*<<(.*?)>>/s.exec(res);const fref=/\/Font\s+(\d+)\s+\d+\s+R/.exec(res);const fs=fm?.[1]||(fref?objs.get(fref[1]):'')||'';const lookup=new Map([...fs.matchAll(/\/([^\s/]+)\s+(\d+)\s+\d+\s+R/g)].map(m=>[m[1],fonts.get(m[2])]));let font=null;
 for(const r of c[1].matchAll(/(\d+)\s+\d+\s+R/g)){const t=await stream(r[1]);if(!t)continue;const re=/(?:\/([^\s/]+)\s+[-.\d]+\s+Tf)|(?:([-.\d]+)\s+([-.\d]+)\s+T[dD]\b)|(?:\b(?:BT|ET|Tm)\b)|(?:(\((?:\\[\s\S]|[^\\()])*\)|<[\da-f\s]+>|\[(?:[^\]\\]|\\[\s\S])*\])\s*(Tj|TJ|'|"))/gi;let lastHex=false;for(const m of t.matchAll(re)){if(m[1]){font=lookup.get(m[1]);continue;}if(m[2]){if(Math.abs(Number(m[3]))>.01){text+='\n';lastHex=false;}continue;}if(!m[4]){text+='\n';lastHex=false;continue;}const token=m[4];let value='';if(token[0]==='['){for(const z of token.matchAll(/\((?:\\[\s\S]|[^\\()])*\)|<[\da-f\s]+>/gi))value+=decode(z[0][0]==='('?literal(z[0]):hex(z[0].slice(1,-1)),font);}else value=decode(token[0]==='('?literal(token):hex(token.slice(1,-1)),font);const h=token[0]==='<';if(!h||!lastHex)text+=' ';text+=value;lastHex=h;}}
 text+='\n';}return text.replace(/[^\S\r\n]+/g,' ').trim();}
function validDate(s){if(!/^\d{2}\/\d{2}\/\d{4}$/.test(s))return false;const [d,m,y]=s.split('/').map(Number),dt=new Date(y,m-1,d);return y>=1900&&y<=2100&&dt.getDate()===d&&dt.getMonth()===m-1&&dt.getFullYear()===y;}
const dateFmt=(d,m,y)=>`${String(d).padStart(2,'0')}/${String(m).padStart(2,'0')}/${y}`;
function analyze(text,name){const t=norm(text).replace(/\s+/g,' '),filename=norm(name);let type='',date='',reason='',amount='';const nf=/danf\s*se|nfs\s*-\s*e|nota fiscal|danfe/.test(t),uber=/obrigado por viajar|esperamos que voce tenha gostado da viagem/.test(t)&&/pagamentos|preco da viagem/.test(t);if(nf)type='339';else if(uber||/\brecibo\b/.test(t))type='169';else if(/\bcomprovante\b/.test(t))type='35';else if(/\bfatura\b/.test(t))type='84';else if(/\bboleto\b/.test(t))type='97';
 const found=[];for(const m of t.matchAll(/(?:data\s*(?:e\s*hora\s*)?(?:da\s*|de\s*)?emissao\s*(?:da\s*nfs\s*-\s*e\s*)?)(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})/g)){const d=dateFmt(m[1],m[2],m[3]);if(validDate(d))found.push(d);}// Municipal NFS-e: PDF drawing order puts the timestamp before its label.
 // Require the surrounding fiscal header, not an arbitrary date in the document.
 if(nf && /nfs\s*-\s*e composta por/.test(t)){
   for(const m of t.matchAll(/codigo de verificacao de autenticidade\s+[a-z0-9]+\s+(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})\s+as\s+\d{1,2}:\d{2}:\d{2}\s+chave de acesso\s+\d+\s+data e hora de emissao da nfs\s*-\s*e\s+numero da nfs\s*-\s*e/g)){
     const d=dateFmt(m[1],m[2],m[3]);if(validDate(d))found.push(d);
   }
 }
 if(uber&&!found.length){
   // Ignore dates in the e-mail wrapper or print header. Prefer the date/time
   // immediately preceding the actual receipt greeting; check payment dates.
   const months=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
   const headers=[];
   for(const m of t.matchAll(/\b(\d{1,2})\s+de\s+([a-z]{3,9})\.?\s+de\s+(\d{4})\s+\d{1,2}:\d{2}\s+obrigado por viajar/g)){const month=months.indexOf(m[2].slice(0,3))+1,d=dateFmt(m[1],month,m[3]);if(month&&validDate(d))headers.push(d);}
   for(const m of t.matchAll(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\s+\d{1,2}:\d{2}\s+obrigado por viajar/g)){const d=dateFmt(m[1],m[2],m[3]);if(validDate(d))headers.push(d);}
   const pay=/\bpagamentos\b([\s\S]{0,1200}?)(?=quer mudar|baixe o recibo|para mais informacoes|informacoes da viagem|o preco de servico|$)/.exec(t);
   const dates=[];if(pay)for(const m of pay[1].matchAll(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\s+\d{1,2}:\d{2}/g)){const d=dateFmt(m[1],m[2],m[3]);if(validDate(d))dates.push(d);}
   // If the header and payments disagree, request manual review; never use an unrelated date.
   if(headers.length){found.push(...headers);if(dates.length&&!headers.some(d=>dates.includes(d)))found.push(...dates);}else if(dates.length)found.push(...dates);
 }
 const unique=[...new Set(found)];if(unique.length===1){date=unique[0];reason='Data de emissão/viagem identificada';}else reason=unique.length?'Datas conflitantes':'Data de emissão não identificada';
 // Prefer the explicit net invoice amount; only use gross service total as fallback.
 // Never infer an amount from tax base, ISS, IBS/CBS or an unqualified total.
 const getAmounts=re=>[...new Set([...t.matchAll(re)].map(m=>m[1]))];
 let amounts=uber?getAmounts(/\btotal\s*r\$\s*([\d.]+,\d{2})\b/g):getAmounts(/valor liquido (?:da nfs\s*-\s*e|do servico)\s*:?\s*(?:r\$\s*)?([\d.]+,\d{2})\b/g);
 if(!uber&&!amounts.length)amounts=getAmounts(/valor total (?:da nfs\s*-\s*e|do servico|dos servicos)\s*:?\s*(?:r\$\s*)?([\d.]+,\d{2})\b/g);
 if(amounts.length===1)amount=amounts[0];
 // Filename dates are only hints, never accepted automatically.
 if(!date&&!unique.length){const hints=[...new Set([...name.matchAll(/(?:^|[^\d])(\d{1,2})[_. -](\d{1,2})[_. -](\d{4})(?!\d)/g)].map(m=>dateFmt(m[1],m[2],m[3])).filter(validDate))];if(hints.length===1)reason+='; sugestão do nome: '+hints[0];}
 // Preserve the user's descriptive hotel name and any distinguishing suffix.
 let tree=name.replace(/\.pdf$/i,'').replace(/_/g,' ').replace(/\s+/g,' ').trim();
 if(nf&&/hospedagem/.test(t)){const hotel=/\bhotel\s+.+$/i.exec(tree);if(hotel)tree=hotel[0].replace(/^hotel/i,'Hotel');}

 // A regra de acesso é uma sugestão de fluxo, não uma decisão jurídica automática.
 const access=(nf||uber)&&(/hospedagem|lavanderia|obrigado por viajar|pagamentos|cpf\s*[:\-]?\s*\d{3}[.\s]/.test(t))?'private':'';
 return {type,date,reason,amount,access,format:'optNato',tree,textRead:!!t,source:type?'conteúdo':'manual'};
}
root.SEIBatchPDF={extract,analyze,validDate};
})(globalThis);
