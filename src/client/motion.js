'use strict';
/** Cinematic navigation and bounded scroll effects; all motion has a reduced-motion path. */
(() => {
 const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
 let animations=[];
 let run=0;
 let frame=0;
 let stages=[];
 let hero;
 let heroRegion;
 let pointer={x:0,y:0};
 let sharedTransition;
 const canAnimate=()=>!preference.matches&&typeof Element.prototype.animate==='function';
 function cancel(){
  run++;sharedTransition?.skipTransition();sharedTransition=null;animations.forEach(animation=>animation.cancel());animations=[];
  document.getElementById('main')?.classList.remove('shared-entry');
 }
 function animate(element,keyframes,options){
  const animation=element.animate(keyframes,{fill:'both',...options});animations.push(animation);
  return animation.finished.catch(()=>{});
 }
 async function transition(update,_name,isCurrent=()=>true){
  if(!canAnimate()){update();return;}
  cancel();const id=run;const root=document.getElementById('main');
  if(!root){update();return;}
  await animate(root,[{opacity:1,transform:'translateY(0px)'},{opacity:0,transform:'translateY(10px)'}],{duration:120,easing:'cubic-bezier(.4,0,1,1)'});
  if(id!==run||!isCurrent())return;
  // Keep the shared shell and ambient background mounted; replace only page content.
  try{update();}catch(error){cancel();throw error;}
  if(id!==run)return;
  root.classList.add('has-client-navigated');
  const heading=root.querySelector('h1');
  const intro=root.querySelector('.hero-subtitle,.hero .lead,.page-heading .lead,.case-heading .lead');
  const effects=[
   animate(root,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0px)'}],{duration:220,easing:'cubic-bezier(.22,1,.36,1)'}),
  ];
  if(heading)effects.push(animate(heading,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0px)'}],{duration:220,delay:40,easing:'cubic-bezier(.22,1,.36,1)'}));
  if(intro)effects.push(animate(intro,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0px)'}],{duration:220,delay:90,easing:'cubic-bezier(.22,1,.36,1)'}));
  await Promise.all(effects);
  if(id===run){animations.forEach(animation=>animation.cancel());animations=[];}
 }
 async function projectTransition(update,origin,isCurrent=()=>true){
  if(!canAnimate()||typeof document.startViewTransition!=='function'){return transition(update,origin.querySelector('h3')?.textContent||'',isCurrent);}
  cancel();const id=run;
  const sourceImage=origin.querySelector('.project-visual img');const sourceTitle=origin.querySelector('h3');
  if(!sourceImage)return transition(update,sourceTitle?.textContent||'',isCurrent);
  const touched=[];
  const name=(element,value)=>{if(element){element.style.viewTransitionName=value;touched.push(element);}};
  name(sourceImage,'project-shot');name(sourceTitle,'project-heading');
  const view=document.startViewTransition(()=>{
   if(id!==run||!isCurrent())return;
   update();const root=document.getElementById('main');root.classList.add('shared-entry');
   name(root.querySelector('[data-shared-image]'),'project-shot');name(root.querySelector('.case-heading h1'),'project-heading');
  });
  sharedTransition=view;
  try{await view.updateCallbackDone;try{await view.finished;}catch{/* Snapshot animation failure does not undo completed navigation. */}}
  finally{touched.forEach(element=>element.style.removeProperty('view-transition-name'));if(id===run){sharedTransition=null;document.getElementById('main').classList.remove('shared-entry');}}
 }
 function resetHero(){if(hero)for(const property of ['--hero-x','--hero-y','--hero-rx','--hero-ry','--hero-shift'])hero.style.removeProperty(property);pointer={x:0,y:0};}
 let ambientPointerFrame=0;
 let ambientPointer={x:window.innerWidth/2,y:window.innerHeight/2,targetX:window.innerWidth/2,targetY:window.innerHeight/2,opacity:0,targetOpacity:0};
 function drawAmbientPointer(){
  ambientPointerFrame=0;
  if(preference.matches)return;
  ambientPointer.x+=(ambientPointer.targetX-ambientPointer.x)*.16;
  ambientPointer.y+=(ambientPointer.targetY-ambientPointer.y)*.16;
  ambientPointer.opacity+=(ambientPointer.targetOpacity-ambientPointer.opacity)*.14;
  const root=document.documentElement;
  root.style.setProperty('--pointer-x',ambientPointer.x.toFixed(1)+'px');
  root.style.setProperty('--pointer-y',ambientPointer.y.toFixed(1)+'px');
  root.style.setProperty('--pointer-opacity',ambientPointer.opacity.toFixed(3));
  if(Math.abs(ambientPointer.targetX-ambientPointer.x)>.5||Math.abs(ambientPointer.targetY-ambientPointer.y)>.5||Math.abs(ambientPointer.targetOpacity-ambientPointer.opacity)>.002){
   ambientPointerFrame=requestAnimationFrame(drawAmbientPointer);
  }
 }
 function scheduleAmbientPointer(){if(!ambientPointerFrame&&!preference.matches)ambientPointerFrame=requestAnimationFrame(drawAmbientPointer);}
 function clearAmbientPointer(){ambientPointer.targetOpacity=0;scheduleAmbientPointer();}
 const finePointer=window.matchMedia('(hover:hover) and (pointer:fine)');
 if(finePointer.matches){
  window.addEventListener('pointermove',event=>{
   if(preference.matches||event.pointerType!=='mouse')return;
   ambientPointer.targetX=event.clientX;ambientPointer.targetY=event.clientY;ambientPointer.targetOpacity=document.documentElement.dataset.theme==='light' ? 0.055 : 0.085;
   scheduleAmbientPointer();
  },{passive:true});
  document.addEventListener('pointerout',event=>{if(!event.relatedTarget)clearAmbientPointer();});
  window.addEventListener('blur',clearAmbientPointer);
 }
 function refresh(root){
  resetHero();stages=[...root.querySelectorAll('.project-stage')];hero=root.querySelector('.hero-art');heroRegion=root.querySelector('.hero');
  if(preference.matches){stages.forEach(stage=>stage.style.removeProperty('--scroll-lift'));hero?.style.removeProperty('--hero-shift');return;}
  schedule();
 }
 function schedule(){if(frame||preference.matches||document.hidden)return;frame=requestAnimationFrame(draw);}
 function draw(){
  frame=0;const height=window.innerHeight;
  // Read all geometry first, then write custom properties to avoid interleaved layout work.
  const positions=stages.map(stage=>({stage,rect:stage.getBoundingClientRect()}));
  positions.forEach(({stage,rect})=>{if(rect.top<height&&rect.bottom>0){const progress=Math.max(-1,Math.min(1,(rect.top+rect.height/2-height/2)/height));stage.style.setProperty('--scroll-lift',`${progress*18}px`);}});
  if(hero){const rect=hero.getBoundingClientRect();if(rect.bottom>0){hero.style.setProperty('--hero-shift',`${Math.min(45,window.scrollY*.07)}px`);hero.style.setProperty('--hero-rx',`${pointer.y*-8}deg`);hero.style.setProperty('--hero-ry',`${pointer.x*11}deg`);hero.style.setProperty('--hero-x',`${pointer.x*18}px`);hero.style.setProperty('--hero-y',`${pointer.y*13}px`);}}
 }
 window.addEventListener('pointermove',event=>{if(preference.matches||event.pointerType!=='mouse'||!heroRegion)return;const r=heroRegion.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom){pointer={x:0,y:0};}else pointer={x:(event.clientX-r.left)/r.width*2-1,y:(event.clientY-r.top)/r.height*2-1};schedule();},{passive:true});
 window.addEventListener('blur',()=>{resetHero();});
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
 preference.addEventListener?.('change',()=>{if(preference.matches){ambientPointer.targetOpacity=0;if(ambientPointerFrame)cancelAnimationFrame(ambientPointerFrame);ambientPointerFrame=0;document.documentElement.style.setProperty('--pointer-opacity','0');cancel();if(frame)cancelAnimationFrame(frame);frame=0;stages.forEach(stage=>stage.style.removeProperty('--scroll-lift'));resetHero();}else schedule();});
 window.PortfolioMotion={transition,projectTransition,cancel,refresh};
})();

