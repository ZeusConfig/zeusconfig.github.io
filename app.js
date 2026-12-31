(function(){
  var header=document.getElementById('header');
  function onScroll(){
    if(window.scrollY>10) header.classList.add('is-scrolled');
    else header.classList.remove('is-scrolled');
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  onScroll();

  var menuToggle=document.getElementById('menuToggle');
  var drawer=document.getElementById('drawer');
  var scrim=document.getElementById('drawerScrim');
  if(menuToggle && drawer){
    var setMenu=function(open){
      drawer.classList.toggle('is-open',open);
      drawer.setAttribute('aria-hidden',open?'false':'true');
      menuToggle.setAttribute('aria-expanded',open?'true':'false');
      document.body.style.overflow=open?'hidden':'';
    };
    menuToggle.addEventListener('click',function(){
      setMenu(!drawer.classList.contains('is-open'));
    });
    if(scrim) scrim.addEventListener('click',function(){ setMenu(false); });
    drawer.addEventListener('click',function(e){
      if(e.target && e.target.closest && e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown',function(e){
      if(e.key==='Escape') setMenu(false);
    });
    window.addEventListener('resize',function(){
      if(window.innerWidth>=768) setMenu(false);
    });
  }

  /* rail tabs: tap an icon to show only its pane */
  if(drawer){
    var railBtns=drawer.querySelectorAll('.rail__btn[data-panel]');
    Array.prototype.forEach.call(railBtns,function(btn){
      btn.addEventListener('click',function(){
        var id=btn.getAttribute('data-panel');
        Array.prototype.forEach.call(railBtns,function(b){ b.classList.toggle('is-active', b===btn); });
        var panes=drawer.querySelectorAll('.panel__pane');
        Array.prototype.forEach.call(panes,function(p){ p.classList.toggle('is-active', p.id===id); });
      });
    });
  }

  /* theme toggle (dark ⇄ light) — stickman walks, falls in the hole, theme wipes */
  var themeBtn=document.getElementById('themeToggle');
  var rootEl=document.documentElement;
  var stage=document.getElementById('stage');
  var sctx=null, SW=0, SH=0, DPR=1, toggling=false, idleX=0, holeX=0, midY=0;

  function applyTheme(t){
    if(t==='light') rootEl.setAttribute('data-theme','light');
    else rootEl.removeAttribute('data-theme');
    if(themeBtn) themeBtn.setAttribute('aria-pressed', t==='light'?'true':'false');
    try{ localStorage.setItem('zc-theme', t); }catch(e){}
  }

  function inkColors(){
    var light=rootEl.getAttribute('data-theme')==='light';
    return {
      ink: light ? '#0c1226' : '#f4f7ff',
      hole: '#0b0d15',
      rim: light ? 'rgba(36,56,130,.30)' : 'rgba(126,156,255,.30)'
    };
  }
  function clearStage(){ if(sctx) sctx.clearRect(0,0,SW,SH); }
  function drawHole(){
    if(!sctx) return;
    var c=inkColors();
    sctx.beginPath();
    sctx.ellipse(holeX,midY+6,8,3.4,0,0,Math.PI*2);
    sctx.fillStyle=c.hole; sctx.fill();
    sctx.lineWidth=1.2; sctx.strokeStyle=c.rim; sctx.stroke();
  }
  function drawStickman(x, dy, swing){
    if(!sctx) return;
    var c=inkColors(), y=midY-2+(dy||0);
    sctx.save();
    sctx.strokeStyle=c.ink; sctx.fillStyle=c.ink; sctx.lineWidth=1.6; sctx.lineCap='round';
    sctx.beginPath(); sctx.arc(x,y-8,3.2,0,Math.PI*2); sctx.fill();
    sctx.beginPath(); sctx.moveTo(x,y-5); sctx.lineTo(x,y+2); sctx.stroke();
    sctx.beginPath(); sctx.moveTo(x-4,y-2); sctx.lineTo(x,y-3.5); sctx.lineTo(x+4,y-2); sctx.stroke();
    var s=swing||0;
    sctx.beginPath(); sctx.moveTo(x,y+2); sctx.lineTo(x-3.2+s,y+8); sctx.stroke();
    sctx.beginPath(); sctx.moveTo(x,y+2); sctx.lineTo(x+3.2-s,y+8); sctx.stroke();
    sctx.restore();
  }
  function drawIdle(){
    clearStage(); drawHole();
  }
  function drawFrame(x,dy,swing,s){
    clearStage(); drawHole();
    if(sctx){
      var sc=(s==null?1:s);
      sctx.save();
      sctx.translate(x,midY+6); sctx.scale(sc,sc); sctx.translate(-x,-(midY+6));
      drawStickman(x,dy,swing);
      sctx.restore();
    }
  }
  function setupStage(){
    if(!stage) return;
    var r=stage.getBoundingClientRect();
    if(!r.width || !r.height) return;
    DPR=window.devicePixelRatio||1;
    SW=r.width; SH=r.height;
    stage.width=Math.round(SW*DPR);
    stage.height=Math.round(SH*DPR);
    sctx=stage.getContext('2d');
    sctx.setTransform(DPR,0,0,DPR,0,0);
    idleX=SW*0.5; holeX=SW-20; midY=SH/2;
    drawIdle();
  }
  function switchTheme(next){
    var r=themeBtn.getBoundingClientRect();
    rootEl.style.setProperty('--wx',(r.left+r.width/2)+'px');
    rootEl.style.setProperty('--wy',(r.top+r.height/2)+'px');
    var reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(document.startViewTransition && !reduced){
      document.startViewTransition(function(){ applyTheme(next); });
    }else{
      applyTheme(next);
    }
    setTimeout(drawIdle,650);
  }
  if(themeBtn){
    themeBtn.setAttribute('aria-pressed', rootEl.getAttribute('data-theme')==='light'?'true':'false');
    setupStage();
    window.addEventListener('resize',setupStage);
    window.addEventListener('load',setupStage);
    themeBtn.addEventListener('click',function(){
      if(toggling) return;
      var isLight = rootEl.getAttribute('data-theme')==='light';
      var next = isLight ? 'dark' : 'light';
      var reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(reduced || !sctx){ switchTheme(next); return; }
      toggling=true;

      var knob=themeBtn.querySelector('.theme-toggle__knob');
      if(knob){
        knob.classList.add('is-press');
        setTimeout(function(){ knob.classList.remove('is-press'); }, 200);
      }

      var t0=performance.now(), PRESS=170;

      if(isLight){
        /* light -> dark: guy appears beside the sun, walks to the hole, jumps in */
        var SP=200, WK=430, JP=380;
        function step1(now){
          var t=now-t0;
          if(t<PRESS){ requestAnimationFrame(step1); return; }
          var u=t-PRESS;
          if(u<SP){
            drawFrame(idleX,0,0,0.2+0.8*(u/SP));
            requestAnimationFrame(step1);
          }else if(u<SP+WK){
            var k=(u-SP)/WK;
            drawFrame(idleX+(holeX-idleX)*k,0,Math.sin(t/35)*2.6,1);
            requestAnimationFrame(step1);
          }else if(u<SP+WK+JP){
            var jt=(u-SP-WK)/JP, dy, sc=1;
            if(jt<0.45){ dy=-14*(jt/0.45); }
            else { var f=(jt-0.45)/0.55; dy=-14+16*f; sc=Math.max(0.05,1-f); }
            drawFrame(holeX,dy,0,sc);
            requestAnimationFrame(step1);
          }else{
            toggling=false;
            switchTheme(next);
          }
        }
        requestAnimationFrame(step1);
      }else{
        /* dark -> light: guy jumps out of the hole, walks to the moon, arrives -> sun */
        var JO=380, WK2=430, ARR=120;
        function step2(now){
          var t=now-t0;
          if(t<PRESS){ requestAnimationFrame(step2); return; }
          var u=t-PRESS;
          if(u<JO){
            var jt=u/JO, dy, sc;
            if(jt<0.55){ var f=jt/0.55; sc=Math.max(0.05,0.2+0.8*f); dy=4-18*f; }
            else { var g=(jt-0.55)/0.45; dy=-14+14*g; sc=1; }
            drawFrame(holeX,dy,0,sc);
            requestAnimationFrame(step2);
          }else if(u<JO+WK2){
            var k2=(u-JO)/WK2;
            drawFrame(holeX+(idleX-holeX)*k2,0,Math.sin(t/35)*2.6,1);
            requestAnimationFrame(step2);
          }else if(u<JO+WK2+ARR){
            drawFrame(idleX,0,0,1);
            requestAnimationFrame(step2);
          }else{
            toggling=false;
            switchTheme(next);
          }
        }
        requestAnimationFrame(step2);
      }
    });
  }

  var items=document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
      });
    },{threshold:.12});
    items.forEach(function(el){ io.observe(el); });
  }else{
    items.forEach(function(el){ el.classList.add('in'); });
  }

  var cv=document.getElementById('fx');
  if(cv && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    var ctx=cv.getContext('2d'), ps=[], W=0, H=0, raf;
    function resize(){
      var r=cv.getBoundingClientRect();
      W=cv.width=r.width*devicePixelRatio;
      H=cv.height=r.height*devicePixelRatio;
    }
    function make(){
      ps=[];
      var n=Math.min(46,Math.floor(W*H/26000));
      for(var i=0;i<n;i++){
        ps.push({x:Math.random()*W,y:Math.random()*H,
          vx:(Math.random()-.5)*.35,vy:(Math.random()-.5)*.35,
          r:(Math.random()*1.6+.7)*devicePixelRatio});
      }
    }
    function tick(){
      ctx.clearRect(0,0,W,H);
      for(var i=0;i<ps.length;i++){
        var p=ps[i]; p.x+=p.vx; p.y+=p.vy;
        if(p.x<0||p.x>W) p.vx*=-1;
        if(p.y<0||p.y>H) p.vy*=-1;
        ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,6.283);
        ctx.fillStyle='rgba(150,180,255,.7)'; ctx.fill();
        for(var j=i+1;j<ps.length;j++){
          var q=ps[j], dx=p.x-q.x, dy=p.y-q.y, d=dx*dx+dy*dy;
          var lim=130*130*devicePixelRatio*devicePixelRatio;
          if(d<lim){
            ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y);
            ctx.strokeStyle='rgba(90,130,255,'+(1-d/lim)*0.25+')'; ctx.stroke();
          }
        }
      }
      raf=requestAnimationFrame(tick);
    }
    resize(); make(); tick();
    window.addEventListener('resize',function(){ resize(); make(); });
    document.addEventListener('visibilitychange',function(){
      if(document.hidden) cancelAnimationFrame(raf);
      else raf=requestAnimationFrame(tick);
    });
  }
})();
