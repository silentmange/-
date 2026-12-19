// The OS controls the keyboard. Align editable fields with the bottom of the
// visible viewport, including browsers that pan without resizing the layout.
(() => {
  'use strict';
  const viewport=window.visualViewport;
  const root=document.documentElement;
  const keyboardInputs='textarea,input:not([type]),input[type=text],input[type=number],input[type=tel],input[type=email],input[type=search],input[type=url],input[type=password]';
  let fullHeight=innerHeight, width=innerWidth, frame,settle;
  function reset(){
    if(!root.dataset.keyboard)return;
    delete root.dataset.keyboard;
    root.style.removeProperty('--visible-height');
    root.style.removeProperty('--visible-top');
    root.style.removeProperty('--field-inset');
  }
  function align(){
    const target=document.activeElement;
    const editable=target?.matches(keyboardInputs)&&!target.disabled&&!target.readOnly&&target.inputMode!=='none';
    const height=Math.round(viewport?.height??innerHeight);
    const top=Math.round(viewport?.offsetTop||0);
    if(Math.abs(width-innerWidth)>50){
      width=innerWidth;
      fullHeight=innerHeight;
    }
    if(!editable){
      // Keep the original height through focus changes and keyboard dismissal.
      fullHeight=Math.max(fullHeight,innerHeight);
      reset();
      return;
    }
    const touch=navigator.maxTouchPoints>0||matchMedia('(any-pointer: coarse)').matches;
    if(!touch||Math.abs((viewport?.scale||1)-1)>.05||Math.max(fullHeight,innerHeight)-height<105){
      reset();
      return;
    }
    const dialog=target.closest('dialog');
    const mode=dialog?.id==='design'?'studio':dialog?.id==='review'?'review':'page';
    root.style.setProperty('--visible-height',height+'px');
    root.style.setProperty('--visible-top',top+'px');
    root.dataset.keyboard=mode;
    if(mode==='studio')return; // The modal uses its own fixed grid.
    const edge=top+height-12;
    if(!dialog){
      // On a tall screen the first row can sit above the target even at scrollY 0.
      const inset=parseFloat(root.style.getPropertyValue('--field-inset'))||0;
      const bottom=target.getBoundingClientRect().bottom+window.scrollY-inset;
      root.style.setProperty('--field-inset',Math.max(0,edge-bottom)+'px');
    }
    const delta=target.getBoundingClientRect().bottom-edge;
    if(Math.abs(delta)>1)(dialog||window).scrollBy({top:delta,behavior:'instant'});
  }
  function schedule(){
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(align);
    // A late pan can follow the resize on mobile Safari.
    clearTimeout(settle);
    settle=setTimeout(align,180);
  }
  for(const event of ['focusin','focusout'])document.addEventListener(event,schedule);
  window.addEventListener('resize',schedule);
  viewport?.addEventListener('resize',schedule);
  viewport?.addEventListener('scroll',schedule);
  window.addEventListener('pageshow',schedule);
})();
