// 18/11/2026 (pedido do usuário): enquadrar a foto de perfil antes de enviar. Canvas puro, sem biblioteca: arrastar
// (mouse, dedo ou setas do teclado) e zoom (controle deslizante, roda do mouse ou pinça), com a máscara redonda do
// avatar por cima. A saída é quadrada (JPEG 512 × 512, fundo branco para PNG transparente). Cancelar devolve null.
const SAIDA=512,ZOOM_MAXIMO=4;
const el=(tag,texto,classe)=>{const n=document.createElement(tag);if(texto!==undefined)n.textContent=texto;if(classe)n.className=classe;return n;};

function carregarImagem(arquivo){
 return new Promise((resolve,reject)=>{const url=URL.createObjectURL(arquivo),img=new Image();
  img.onload=()=>resolve({img,url});img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Não foi possível abrir esta foto.'));};img.src=url;});
}

export async function recortarFoto(arquivo){
 const {img,url}=await carregarImagem(arquivo);
 return new Promise(resolve=>{
  const d=el('dialog',undefined,'profile-foto-dialog profile-recorte-dialog');const titulo=el('h2','Enquadrar foto');titulo.id='profile-recorte-titulo';d.setAttribute('aria-labelledby',titulo.id);
  const ajuda=el('p','Arraste para posicionar e use o zoom. O que está dentro do círculo vira a sua foto.','profile-recorte-ajuda');
  const palco=el('div',undefined,'profile-recorte-palco'),canvas=el('canvas');canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Prévia do recorte. Use as setas para mover e + ou − para o zoom.');palco.append(canvas);
  const zoomRotulo=el('label',undefined,'profile-recorte-zoom'),menos=el('span','−'),mais=el('span','+'),zoom=el('input');zoom.type='range';zoom.min='1';zoom.max=String(ZOOM_MAXIMO);zoom.step='0.01';zoom.value='1';zoom.setAttribute('aria-label','Zoom');
  menos.setAttribute('aria-hidden','true');mais.setAttribute('aria-hidden','true');zoomRotulo.append(menos,zoom,mais);
  const acoes=el('div',undefined,'profile-foto-acoes'),usar=el('button','Usar esta foto','profile-foto-principal'),cancelar=el('button','Cancelar','profile-foto-cancelar');usar.type=cancelar.type='button';acoes.append(usar,cancelar);
  d.append(titulo,ajuda,palco,zoomRotulo,acoes);

  const ctx=canvas.getContext('2d');let lado=280,escala=1,base=1,x=0,y=0,resultado=null;
  // A imagem cobre sempre o quadrado (base = menor escala que cobre); x/y = canto da imagem em pixels do palco.
  const limitar=()=>{const w=img.naturalWidth*base*escala,h=img.naturalHeight*base*escala;x=Math.min(0,Math.max(lado-w,x));y=Math.min(0,Math.max(lado-h,y));};
  function desenhar(){
   const dpr=window.devicePixelRatio||1;canvas.width=Math.round(lado*dpr);canvas.height=Math.round(lado*dpr);canvas.style.width=canvas.style.height=lado+'px';
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,lado,lado);ctx.imageSmoothingQuality='high';
   ctx.drawImage(img,x,y,img.naturalWidth*base*escala,img.naturalHeight*base*escala);
   // Máscara redonda: escurece fora do círculo e marca a borda.
   ctx.save();ctx.fillStyle='rgba(8,20,34,.55)';ctx.beginPath();ctx.rect(0,0,lado,lado);ctx.arc(lado/2,lado/2,lado/2-2,0,Math.PI*2,true);ctx.fill('evenodd');
   ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(lado/2,lado/2,lado/2-2,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  function medir(){
   const novo=Math.max(180,Math.min(320,Math.floor((d.clientWidth||320)-44)));
   const cx=(lado/2-x)/(base*escala),cy=(lado/2-y)/(base*escala);lado=novo;base=Math.max(lado/img.naturalWidth,lado/img.naturalHeight);
   x=lado/2-cx*base*escala;y=lado/2-cy*base*escala;limitar();desenhar();
  }
  // Zoom em torno de um ponto do palco (o centro, ou o dedo/mouse).
  function aplicarZoom(nova,px=lado/2,py=lado/2){
   nova=Math.min(ZOOM_MAXIMO,Math.max(1,nova));const ix=(px-x)/(base*escala),iy=(py-y)/(base*escala);escala=nova;x=px-ix*base*escala;y=py-iy*base*escala;limitar();zoom.value=String(escala);desenhar();
  }
  zoom.oninput=()=>aplicarZoom(Number(zoom.value));
  canvas.addEventListener('wheel',e=>{e.preventDefault();const r=canvas.getBoundingClientRect();aplicarZoom(escala*(e.deltaY<0?1.08:1/1.08),e.clientX-r.left,e.clientY-r.top);},{passive:false});
  const toques=new Map();let distancia=0;
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);toques.set(e.pointerId,{x:e.clientX,y:e.clientY});if(toques.size===2){const [a,b]=[...toques.values()];distancia=Math.hypot(a.x-b.x,a.y-b.y);}});
  canvas.addEventListener('pointermove',e=>{
   const antes=toques.get(e.pointerId);if(!antes)return;const agora={x:e.clientX,y:e.clientY};toques.set(e.pointerId,agora);
   if(toques.size===1){x+=agora.x-antes.x;y+=agora.y-antes.y;limitar();desenhar();return;}
   const [a,b]=[...toques.values()],nova=Math.hypot(a.x-b.x,a.y-b.y),r=canvas.getBoundingClientRect();
   if(distancia>0)aplicarZoom(escala*nova/distancia,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);distancia=nova;
  });
  const soltar=e=>{toques.delete(e.pointerId);if(toques.size<2)distancia=0;};
  canvas.addEventListener('pointerup',soltar);canvas.addEventListener('pointercancel',soltar);
  canvas.addEventListener('keydown',e=>{
   const passo=e.shiftKey?40:10,mover={ArrowLeft:[passo,0],ArrowRight:[-passo,0],ArrowUp:[0,passo],ArrowDown:[0,-passo]}[e.key];
   if(mover){e.preventDefault();x+=mover[0];y+=mover[1];limitar();desenhar();}
   else if(e.key==='+'||e.key==='='){e.preventDefault();aplicarZoom(escala*1.1);}
   else if(e.key==='-'){e.preventDefault();aplicarZoom(escala/1.1);}
  });

  usar.onclick=()=>{
   const saida=document.createElement('canvas');saida.width=saida.height=SAIDA;const c=saida.getContext('2d'),fator=SAIDA/lado;
   c.fillStyle='#fff';c.fillRect(0,0,SAIDA,SAIDA);c.imageSmoothingQuality='high';c.drawImage(img,x*fator,y*fator,img.naturalWidth*base*escala*fator,img.naturalHeight*base*escala*fator);
   usar.disabled=true;saida.toBlob(blob=>{resultado=blob?new File([blob],'foto-perfil.jpg',{type:'image/jpeg'}):null;d.close();},'image/jpeg',0.9);
  };
  cancelar.onclick=()=>d.close();
  const aoRedimensionar=()=>medir();window.addEventListener('resize',aoRedimensionar);
  d.addEventListener('close',()=>{window.removeEventListener('resize',aoRedimensionar);URL.revokeObjectURL(url);d.remove();resolve(resultado);},{once:true});
  document.body.append(d);d.showModal();
  base=Math.max(lado/img.naturalWidth,lado/img.naturalHeight);x=(lado-img.naturalWidth*base)/2;y=(lado-img.naturalHeight*base)/2;medir();canvas.focus();
 });
}
