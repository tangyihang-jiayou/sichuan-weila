(() => {
  'use strict';
  const {Flight, stops, names, chargeAt, perfect, finish, rescueTime, tapsNeeded} = Weila;
  const view = document.querySelector('#view'), safe = document.querySelector('#safe');
  const poster = document.querySelector('#poster');
  const duel = Challenge.incoming;
  let c = view.getContext('2d', {alpha:false});
  const ink='#1d1127', cream='#fff8d9', yellow='#ffdb29', orange='#ff5520', red='#e42a20';
  const tau = Math.PI*2, H=900, PY=648;
  const min=Math.min, max=Math.max, sin=Math.sin, cos=Math.cos, abs=Math.abs;
  const clamp=(v,l=0,r=1)=>min(r,max(l,v));
  const ease=p=>1-(1-clamp(p))**3;
  const bounce=p=>1+2.70158*(clamp(p)-1)**3+1.70158*(clamp(p)-1)**2;
  let W=506, C=W/2, lane=92, scale=1, S=1, top=0, bottom=0, desktop=false;
  let state='home', modal='', clock=0, age=0, held=0, run, record=false, hits=[], pointer=null;
  let flashes=0, flashColor=cream, shake=0, kick=0, message=null, notices=[], sparks=[];
  let steerKeys=new Set(), lastTime=0, ready=false;
  const storage = {
    read(key){try{return Number(localStorage.getItem('weila.'+key))||0}catch{return 0}},
    put(key,value){try{localStorage.setItem('weila.'+key,value)}catch{}}
  };
  let best=storage.read('best'), fastest=storage.read('fastest'), mute=!!storage.read('mute');
  SFX.mute(mute);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const art={};
  const portrait = ()=>innerWidth/innerHeight < .8;
  function load(name,path=name+'.webp') {
    const img=new Image();
    art[name]=img;
    return new Promise((resolve,reject)=>{
      let retries=0;
      img.onload=resolve;
      img.onerror=()=>{
        if(++retries>2)return reject(new Error('加载失败 '+name));
        setTimeout(()=>{img.src='assets/'+path+'?retry='+retries},retries*350);
      };
      img.src='assets/'+path;
    });
  }
  function resize(){
    const width=view.clientWidth, height=view.clientHeight;
    if (!width || !height) return;
    W=width*H/height;
    C=W*.5;
    desktop=W>=720;
    scale=min(2.7,devicePixelRatio||1,Math.sqrt(3300000/(width*height)))*height/H;
    view.width=Math.round(W*scale);
    view.height=Math.round(H*scale);
    S=min(1,W/406);
    lane=min(W*.193,desktop?min(188,W*.144):116);
    const inset=getComputedStyle(safe);
    top=min(54,(parseFloat(inset.top)||0)*H/height);
    bottom=min(42,(parseFloat(inset.bottom)||0)*H/height);
    if (ready) draw();
  }
  function group(x,y,angle=0,k=1){ c.save();c.translate(x,y);if(angle)c.rotate(angle);if(k!==1)c.scale(k,k); }
  function end(){c.restore()}
  function paint(fill,stroke,width){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke&&width){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function box(x,y,w,h,r,fill,stroke,b=0){
    c.beginPath();
    c.roundRect(x-w/2,y-h/2,w,h,min(r,w/2,h/2));
    paint(fill,stroke,b);
  }
  function oval(x,y,w,h,fill,stroke,b=0){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);paint(fill,stroke,b);
  }
  function poly(points,fill,stroke,b=0){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();paint(fill,stroke,b);
  }
  function line(x,y,x2,y2,stroke,b){
    c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);paint(null,stroke,b);
  }
  function gradient(x,y,x1,y1,...colors){
    const grad=c.createLinearGradient(x,y,x1,y1);
    colors.forEach((col,i)=>grad.addColorStop(i/(colors.length-1),col));
    return grad;
  }
  function word(text,x,y,size,color=cream,stroke=ink,b=0,limit=1000,digits=false,weight=.028){
    c.font=size+'px '+(digits?'Digits, Hero':'Hero')+', sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    if(b){c.strokeStyle=stroke;c.lineWidth=b;c.strokeText(text,x,y,limit)}
    c.fillStyle=color;
    if(weight&&!digits){c.lineWidth=size*weight;c.strokeStyle=color;c.strokeText(text,x,y,limit)}
    c.fillText(text,x,y,limit);
  }
  function shout(text,x,y,size,fill=cream,limit=1000,angle=0){
    group(x,y,angle);
    const sw=size*.18;
    word(text,0,size*.09,size,ink,ink,sw+2,limit);
    word(text,0,0,size,fill,ink,sw,limit,false,.052);
    end();
  }
  function pic(name,x,y,w,h=0,angle=0){
    const a=art[name];
    if(!a?.naturalWidth)return;
    h=h||w*a.naturalHeight/a.naturalWidth;
    if(angle){group(x,y,angle);c.drawImage(a,-w*.5,-h*.5,w,h);end()}
    else c.drawImage(a,x-w*.5,y-h*.5,w,h);
  }
  function sparkle(x,y,r,col=cream,a=0,outline=0){
    group(x,y,a,r);
    poly([0,-1.25,.23,-.28,.98,0,.24,.25,0,1.25,-.25,.27,-.98,0,-.23,-.28],col,ink,outline/r);
    end();
  }
  function action(id,x,y,w,h){
    hits.push({id,x,y,w,h});
  }
  function icon(id,x,y,rad=24){
    const k=rad/24;
    group(x,y,0,k);
    oval(0,3,24.5,24.5,ink,ink,3);
    oval(0,0,24,24,cream,ink,3.5);
    if(id==='mute'){
      poly([-14,-5,-9,-5,-1,-12,-1,12,-9,5,-14,5],ink,ink,2);
      if(mute){line(5,-5,14,5,ink,3.5);line(14,-5,5,5,ink,3.5)}
      else for(const r of [9,15]){c.beginPath();c.arc(-1,0,r,-.7,.7);paint(null,ink,3.4)}
    }else if(id==='pause'){
      box(-6,0,7,21,2,ink);box(6,0,7,21,2,ink);
    }else if(id==='home'){
      poly([-14,0,0,-12,14,0,10,0,10,11,3,11,3,3,-3,3,-3,11,-10,11,-10,0],ink,ink,2);
    }else if(id==='close'){
      line(-8,-8,8,8,ink,5);line(8,-8,-8,8,ink,5);
    }else word('?',0,1,33,ink,null,0,40,true);
    end();
    action(id,x,y,rad*2.4,rad*2.4);
  }
  function button(id,x,y,w,h,text,mark='',primary=true){
    group(x,y);
    const r=h*.42;
    box(0,7,w,h,r,'#b73319',ink,5);
    box(0,0,w,h,r,primary?gradient(0,-h/2,0,h/2,'#fff05e','#ffcf12','#ffa515'):cream,ink,5);
    box(0,-1,w-11,h-12,r,'transparent',primary?'#fff5a3':'#ffc870',3);
    if(primary) {
      line(-w/2+r*.93,-h/2+8,-w/2+r*1.65,-h/2+8,'#fffada',4);
      sparkle(w/2-24,-h/2+18,7,'white');
    }
    if(mark)pic(mark,-w*.31,0,h*.69,0,-.1);
    word(text,mark?w*.082:0,1,h*.54,ink,null,0,w*(mark?.57:.84),false,.06);
    end();
    action(id,x,y+2,w+10,h+17);
  }
  function shadow(x,y,w,h){oval(x,y,w,h,'#4b141575');oval(x,y,w*.84,h*.82,'#36122199')}
  function badge(x,y,label){
    group(x,y,0,S);
    box(0,2,149,45,22,ink,ink,3);
    box(0,-1,149,45,22,'#3d1d29',cream,2.5);
    group(-50,-2,0,.88);
    poly([-16,-10,-7,-3,0,-14,7,-3,16,-10,12,8,-12,8],yellow,'#ed7811',2.4);
    line(-10,13,10,13,yellow,3.5);end();
    word(label,15,0,22,cream,null,0,97);
    end();
  }
  function coverHome(){
    const isTall=W/H<.8, a=isTall?'alley':'street';
    const w=isTall?max(W,405):max(W,1150);
    pic(a,C,450,w,900);
  }
  function tableProps(){
    // Loose floating peppers and glints flank the central diner on wide screens.
    if(W<720)return;
    for(const [i,off,y,sz,a] of [[1,-.64,488,94,-.32],[2,.68,401,65,.35],[3,.57,594,94,1.15],[4,-.51,337,50,-1]]){
      const pos=C+off*min(W*.55,825);
      if(abs(pos-C)<268)continue;
      pic(i===2?'tile':'pepper',pos,y+10*sin(clock*2+i),sz,0,a+sin(clock*1.3+i)*.11);
      sparkle(pos+sz*.47,y+23,8+3*sin(clock*3+i),yellow,.1,2);
    }
  }
  function steam(x,y,w){
    for(let i=0;i<13;i++){
      const p=(clock*(.62+i%3*.25)+i*.221)%1, xx=x+sin(i*7.7)*w*.37+sin(p*6+i)*12;
      const yy=y-(p*76+8)*w/420;
      if(i%2){
        oval(xx,yy,4*(1-p)+2,6*(1-p)+2,'#fa5116','#791908',1.5);
        oval(xx-1,yy-1,1.6,2,'#ffe198');
      }else{
        c.save();c.globalAlpha=.55*sin(p*Math.PI);
        c.beginPath();c.moveTo(xx,yy+4);c.bezierCurveTo(xx+11,yy-18,xx-16,yy-23,xx,yy-39);
        paint(null,'#fff5ba',3+p*2);c.restore();
      }
    }
  }
  function meter(p){
    const w=min(W-64,388), y=777-bottom*.47;
    group(C,y);
    box(0,4,w+20,53,25,ink,ink,4);
    box(0,0,w+20,53,24,cream,ink,4);
    box(0,0,w,35,18,gradient(-w/2,0,w/2,0,'#fc7f28','#f23c13','#b60818'),ink,3);
    for(let i=1;i<14;i++)line(w*(i/14-.5),-15,w*(i/14-.5),-7,'#fff4cfaa',2);
    const center=w*.36;
    box(center,0,w*.16,38,4,yellow,ink,3);
    sparkle(center,0,9,'#fff8cc',0,2);
    const x=w*(p-.5);
    box(x,0,8,50,4,cream,ink,3);
    poly([x-12,-34,x+12,-34,x,-16],'#fffbee',ink,4);
    end();
    shout(perfect(p)?'就是现在！':'瞄准金区，松手起飞',C,y+65,perfect(p)?39:29,perfect(p)?yellow:cream,W-35);
  }
  function home(){
    coverHome();
    const charging=state==='charge', p=chargeAt(held);
    const offset=charging&&!reduce?sin(clock*92)*(2+p*3):0;
    const titleW=min(W*.95,W<906?543:681), titleY=desktop?148+top*.38:161+top*.6;
    const ground=716-bottom*.35, size=min(W*.98,desktop?462:446);
    tableProps();
    const swell=charging ? 1+.024*p+.022*sin(clock*29) : 1+sin(clock*3)*.009;
    shadow(C,ground-10,size*.49,29);
    const y=ground-size*swell/2;
    pic(charging?'mouthful':'diner',C+offset,y,size,size*swell);
    steam(C,ground-size*.31,size);
    if (charging){
      for(let i=0;i<14;i++){
        const a=i*tau/14+clock*.1;
        const r=size*(.49+.08*((i*.62-clock*1.7)%1));
        sparkle(C+cos(a)*r,y+sin(a)*r,8+5*p,i%2?yellow:cream,a,1.5);
      }
    }
    const tw=titleW*(1+.009*sin(clock*2.6));
    pic('title',C,titleY+3*sin(clock*2.6),tw,0,-.048);
    for(const side of [-1,1]){
      const x=C+side*titleW*.414, y=titleY+(side===1?1:-1)*titleW*.156;
      sparkle(x,y,10+4*sin(clock*5+side),cream,clock*.36,2);
    }
    if (!desktop && size<440) {
      const y=(titleY+titleW*.17+ground-size)*.5;
      if (ground-size-titleY-titleW*.17>48) shout(charging?'遭了，来真的！':'老板，微辣哈！',C,y,29,cream,W*.76,-.045);
    }
    if(charging)meter(p);
    else {
      const w=min(W*.76,340), h=84*S;
      button('charge',C,773-bottom*.51+sin(clock*4)*2,w,h,'按住加辣','pepper');
      word('松手起飞  ·  左右'+(desktop?'移动':'滑动'),C,854-bottom*.7,24,cream,ink,5,W-20);
      const target=duel?.alt===finish?(duel.time/100).toFixed(2)+'秒':duel?.alt+'米';
      badge(16+74*S,top+45,duel?'挑战 '+target:best?'最高 '+best+' 米':'目标 4096 米');
      icon('mute',W-(desktop?105:97)*S,top+44,23*S);
      icon('help',W-37*S,top+44,23*S);
    }
  }
  function radial(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'#fff3af00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function rays(x,y,color,count=34,skip=160,turn=0){
    group(x,y,turn);
    const len=W+H;
    for(let i=0;i<count;i++) {
      const d=skip*(.72+.57*(i*1.23%1));
      poly([d,0,len,-len*.026,len,len*(.008+.035*(i%3))],color);
      c.rotate(tau/count);
    }
    end();
  }
  function streaks(power){
    for(let i=0;i<44;i++){
      const x=(i*.137 %1)*W;
      if(abs(x-C)<min(W*.27,230))continue;
      const p=(clock*(.8+i%4*.18)*power+i*.642)%1;
      const y=p*1140-180;
      const v=power*(60+20*(i%6));
      poly([x,y,x+3,y+v,x-1,y+v*.8],i%4?'#fff9dd94':'#ffef7499');
    }
  }
  function jet(x,y,width,power,ice=false){
    group(x,y,0,width/100);
    const l=power*(105+12*sin(clock*61)+12*sin(clock*43));
    radial(0,l*.42,l*.76,ice?'#94fcff':'#ffdb29c7');
    for(let j=0;j<3;j++){
      const b=(34-j*9)*(1+.08*sin(clock*41+j));
      const len=l*(1-j*.19);
      c.beginPath();c.moveTo(-b,-9);
      c.quadraticCurveTo(-b*1.5,len*.24,-b*.64,len*.64);
      c.lineTo(-b*.62,len*.36);
      c.quadraticCurveTo(-b*.56,len*.75,sin(clock*45)*b*.21,len);
      c.quadraticCurveTo(b*.58,len*.65,b*.67,len*.33);
      c.lineTo(b*.83,len*.59);c.quadraticCurveTo(b*1.45,len*.25,b,-9);
      c.closePath();
      paint((ice?['#3ab3ff','#a4f8ff','#fafcff']:['#ff431d','#ffbe09','#fff8bc'])[j],j===0?(ice?'#1861c3':'#b31b0c'):null,2);
    }
    for(let i=0;i<17;i++){
      const p=(clock*2.4+i*.427)%1;
      const x=sin(i*7)*p*73;
      oval(x,p*(l+65),2+(1-p)*3,3+(1-p)*6,i%2?cream:ice?'#82e7ff':'#ff9823');
    }
    end();
  }
  function launch(){
    const p=clamp(age/.94);
    const burst=ease(p*2.9);
    const retreat=ease((p-.39)*1.64);
    if(p<.24)coverHome();
    else Sky.draw(c,W,H,0,clock,0);
    c.fillStyle=p<.24?'#fc390ee6':'#ffa514';
    c.save();c.globalAlpha=1-retreat;c.fillRect(0,0,W,H);
    rays(C,428,cream,30,70+80*p,clock*.14);end();
    const w=min(W*.79,445)*(.43+.64*burst)*(1-retreat)+playerSize()*retreat;
    const y=538-burst*177+retreat*(PY-361);
    jet(C,y+w*.31,w*.9,1.38);
    pic('fly',C+w*.06,y,w,0,sin(age*43)*.041);
    c.save();c.globalAlpha=1-clamp((p-.59)*3.5);
    shout(run.perfect?'完美微辣！':'这叫微辣？！',C,168,76*max(.25,burst),yellow,min(W*.9,650),-.12);
    if(p>.12)shout(run.perfect?'满辣起飞':'遭了，遭了！',C,690,47,cream,min(W*.8,420),.056);
    end();
    streaks(1.8);
  }
  function playerSize(){return min(123,max(82,lane*1.25))}
  function player(){
    const f=run, mask=f.mask>0, cold=f.chill>.15;
    const rush=mask||f.surge>0;
    const w=playerSize()*(1+kick*.15+(mask?.23:0));
    const x=C+f.x*lane, y=PY+sin(clock*9)*4;
    const angle=f.vx*.024+sin(clock*6)*.04;
    group(x,y,angle);
    if(f.immune) {
      radial(0,0,w*1.02,'#fff077');
      for(let j=0;j<2;j++){
        const r=w*(.47+(.17*(clock*2+j*.5)% .17));
        oval(0,0,r,r,null,j?'#fff8c8cc':'#ffb718',3);
      }
    }
    jet(0,w*.3,w*.84,rush?1.46:f.heat<22?.64:1,cold);
    pic(mask?'masked':cold?'cold':'fly',w*.059,0,w);
    if(mask){
      for(let i=0;i<6;i++) sparkle(cos(clock*5+i)*w*.54,sin(clock*5+i)*w*.49,8,yellow,i,1.6);
    }
    end();
  }
  function item(it){
    const f=run;
    const y=PY+(f.alt-it.h)*3.8;
    if (y>945 || y< -55 || it.done)return;
    let x=C+it.lane*lane;
    const a=clock*4+it.id*.42+it.lane;
    const hazard=it.type==='milk';
    const special=it.type!=='pepper'&&!hazard;
    const size=min(81,lane*.77)*(special?1.13:hazard?.95:1);
    if(f.mask>0&&!hazard) x+=(C+f.x*lane-x)*clamp((y-PY+155)/115);
    if(hazard && f.immune) c.globalAlpha=.55;
    if(special) {
      radial(x,y,size,'#ffe335f0');
      sparkle(x+size*.48,y-18,8+3*sin(a),yellow,clock*2,2);
      sparkle(x-size*.43,y+9,6-3*sin(a),cream,clock,1.8);
    }
    oval(x,y+size*.37,size*.33,6,'#32163d44');
    pic(it.type,x,y,size,0,.115*sin(a));
    c.globalAlpha=1;
  }
  function pop(x,y,color,count=14,shape='star',speed=1){
    for(let i=0;i<count;i++){
      const angle=Math.random()*tau, v=(130+Math.random()*330)*speed;
      const life=.32+Math.random()*.34;
      sparks.push({x,y,dx:cos(angle)*v,dy:sin(angle)*v-113,color,shape,
        size:4+Math.random()*10,t:0,life,angle});
    }
  }
  function particles(){
    for(const s of sparks){
      const r=(1-s.t/s.life)*s.size;
      const color=s.angle>4?cream:s.color;
      if(s.shape==='star')sparkle(s.x,s.y,r,color,s.angle+s.t*7,r*.11);
      else if(s.shape==='shard'){
        group(s.x,s.y,s.angle+s.t*4);
        box(0,0,r*1.6,r*1.4,2,color,'#2767bf',1.6);end();
      }else {group(s.x,s.y,s.angle+s.t*6);box(0,0,r*.72,r*2,1,color);end()}
    }
  }
  function jolt(n,fill,t=.19){shake=n;flashColor=fill;flashes=t}
  function toast(title,sub='',color=yellow,duration=1.12){
    message={title,sub,color,duration,t:0};
  }
  function label(str,x,y,color){
    notices.push({str,x,y,color,t:0});
  }
  function onGame(name,it){
    const f=run,x=C+f.x*lane;
    SFX.play(name, name==='tap'?it:name==='end'?Number(f.won):f.combo);
    if(['pepper','tile','gold','milk','break'].includes(name)){
      pop(x,PY-32,name==='milk'||name==='break'?'#87defa':yellow,name==='pepper'?10:21,
        name==='milk'||name==='break'?'shard':'star');
      kick=1;
    }
    switch(name){
      case 'tile':
        if(f.tiles<3) label('红中 '+f.tiles+'/3',x,PY-65,cream);
        break;
      case 'milk':
        jolt(9,'#59cdff',.28);
        label(f.stage<2?'冰奶 -22':'冰奶 -28',x,PY-70,'#a6fcff');break;
      case 'gold':
        label('金椒 +23',x,PY-66,yellow);break;
      case 'mask':
        jolt(11,'#ffec81',.33);
        pop(x,PY,red,42,'card',1.45);
        toast('碰！川剧变脸','无敌 · 自动吸辣',yellow,1.4);
        break;
      case 'combo':
        if(!message)toast(f.combo+' 连吃！','加速喷射',yellow,.78);
        break;
      case 'stage':
        pop(C,183,yellow,24,'card',.77);
        toast(names[f.stage],['','大佛都看懵了！','猴哥，借个道！','比雪山还冒烟','咋个还在四川？'][f.stage],cream,1.4);
        break;
      case 'fall': message=null;jolt(7,'#fff',.15);break;
      case 'tap': kick=1;pop(C,588,yellow,10);break;
      case 'rescue': jolt(8,'#fff07b');toast('回锅成功！','再整一口');break;
      case 'end':{
        const r=f.result;
        record=r.alt>best||r.won&&(!fastest||r.time<fastest);
        if(r.alt>best){ best=r.alt;storage.put('best',best); }
        if(r.won&&(!fastest||r.time<fastest)){fastest=r.time;storage.put('fastest',fastest)}
        jolt(9,r.won?'#fff374':'#fff',.22);
        message=null;notices=[];pointer=null;
        SFX.music(false);
        if(r.won)pop(C,402,yellow,90,'card',1.75);
        setState('ending');
        break;
      }
    }
  }
  function drawMessage(){
    if(message){
      const m=message;
      const p=m.t/m.duration;
      const k=bounce(m.t*6)*clamp((1-p)*6);
      if(k>0){
        group(C,desktop?198:207+top,-.068,k);
        shout(m.title,0,0,49,m.color,min(W*.86,516));
        if(m.sub)shout(m.sub,0,53,26,cream,W*.8);
        end();
      }
    }
    for(const n of notices){
      c.save();c.globalAlpha=clamp((.66-n.t)*5);
      shout(n.str,clamp(n.x,82,W-82),n.y-ease(n.t/.72)*83,28,n.color,152,-.11);
      end();
    }
  }
  function heatBar(){
    const f=run, w=min(W-56,462), y=855-bottom*.72;
    const x=C-w*.5;
    const b=w-46;
    group(x+18,y);
    box(b/2,3,b+25,38,18,ink,ink,4);
    box(b/2,0,b+24,39,20,cream,ink,4);
    box(b/2,0,b+8,26,13,'#4c1d35');
    if(f.heat>0){
      const len=(b+6)*f.heat/100;
      box(-3+len*.5,0,len,24,12,gradient(0,0,b,0,'#ff3521','#ff8913','#ffe833'));
      box(-3+len*.5,-6,len*.93,4,2,'#fff4a685');
    }
    for(let i=1;i<5;i++)line(i*b/5,-11,i*b/5,11,'#4516268a',2.2);
    pic('fire',-4,-6,58+(f.heat<28?sin(clock*20)*5:0),0,sin(clock*4)*.08);
    word(Math.ceil(f.heat)+'%',b-21,1,24,cream,ink,5,58,true);
    if(f.heat<26&&f.phase==='flight')shout('快吃海椒！',b/2,-42,30+2*sin(clock*13),yellow);
    end();
  }
  function hud(){
    const f=run;
    const wide=W>=751;
    const t=top+43;
    group(wide?111:79*S,t,-.04,wide?1.12:S);
    box(0,2,133,40,9,ink,ink,4);
    box(0,-1,133,40,9,red,ink,4);
    word(names[f.stage],0,0,26,cream,null,0,117);
    end();
    icon('pause',W-(wide?53:39)*S,t,24*S);
    group(C+(wide?0:31*S),t+4,0,wide?1.15:S);
    const digits=''+Math.floor(f.alt);
    const size=wide?65:55, dw=digits.length*size*.264;
    word(digits,-12,5,size,ink,ink,9,180,true);
    word(digits,-12,1,size,cream,ink,8,180,true);
    word('米',dw+7,10,24,yellow,ink,5,28);
    end();
    const w=min(460,W-48);
    const y=793-bottom*.62;
    const left=C-w*.5;
    for(let i=0;i<3;i++){
      const x=left+20+i*32;
      box(x,y,30,35,6,'#281534aa',cream,2);
      if(i<f.tiles||f.mask)pic('tile',x,y,39,0,-.09);
      else word('中',x,y,22,cream);
    }
    if(f.mask>0) {
      pic('mask',left+128,y-2,47,0,sin(clock*8)*.1);
      shout(f.mask.toFixed(1)+'秒',left+181,y,22,yellow);
    }else if(f.combo<3||f.time<4)word('凑齐变脸',left+151,y,22,cream,ink,4,92);
    if(f.combo>=3) {
      group(C+w/2-58,y,-.095,1+kick*.09);
      word('连吃',-30,1,23,cream,ink,6,54);
      word('×'+f.combo,24,-1,36,yellow,ink,6,79,true);
      end();
    }
    heatBar();
    if(f.time<3.75){
      c.save();c.globalAlpha=clamp((3.75-f.time)*3);
      group(C,top+126,0,S);
      box(0,0,358,47,22,'#19122be6',cream,2);
      word(desktop?'左右移动':'左右滑动',-115,1,22,cream);
      pic('pepper',-46,0,36);
      word('吃海椒',4,1,22,yellow);
      pic('milk',58,0,35);
      word('躲冰奶',114,1,22,'#96eeff');
      end();end();
    }
  }
  function backdrop(){
    const f=run;
    Sky.draw(c,W,H,f.alt,clock,f.x*lane);
    const tint=f.stage<3?'#e1fdff36':'#251d4e17';
    c.fillStyle=tint;c.fillRect(0,0,W,H);
    if(f.mask>0){
      rays(C,PY,'#ffeb564f',29,246,clock*.37);
      const k=f.mask/2.55;
      c.fillStyle=gradient(0,0,W,0,'#ff5c2288','#ffa40800','#ffa40800','#ff661e88');
      c.fillRect(0,0,W,H);
      if(k>.81){
        c.save();c.globalAlpha=.31*clamp((k-.81)*12);
        pic('mask',C,443,400*ease((1-k)*7));end();
      }
    }else if(f.heat<=22){
      c.fillStyle=gradient(0,0,0,H,'#f00a2055','#ff591900','#fc09057a');
      c.fillRect(0,0,W,H);
    }
    c.fillStyle=gradient(0,670,0,900,'#16173100','#19143875');
    c.fillRect(0,670,W,230);
  }
  function world(){
    const f=run;
    backdrop();
    if(!reduce)streaks(f.speed/93);
    if(f.phase==='rescue')return rescue();
    if(duel&&abs(duel.alt-f.alt)<180){
      const y=PY+(f.alt-duel.alt)*3.8;
      c.save();c.setLineDash([12,9]);line(0,y,W,y,ink,6);line(0,y,W,y,yellow,3);end();
      word('好友 '+duel.alt+' 米',72,y-17,21,yellow,ink,5,130);
    }
    for(const o of f.items){
      if(o.h>f.alt+190)break;
      item(o);
    }
    player();particles();drawMessage();hud();
  }
  function rescue(){
    const f=run, p=clamp(f.spent/rescueTime);
    c.fillStyle='#1009278c';c.fillRect(0,0,W,H);
    rays(C,425,'#d7acba40',19,220,clock*-.085);
    shout('熄火了！',C,148,70,yellow,W*.85,-.095);
    shout('连点 '+tapsNeeded+' 下，回锅再飞',C,234,34,cream,W*.89);
    const w=min(234,W*.56)*(1+kick*.1);
    pic('dizzy',C,375+p*59,w,0,clock*1.4);
    const k=1+kick*.13;
    group(C,611,0,k);
    oval(0,8,85,85,red,ink,6);oval(0,0,83,83,yellow,ink,5);
    oval(0,0,70,70,'#ff9218',cream,5);
    word('回锅',0,-19,38,cream,ink,6);
    word(f.taps+' / '+tapsNeeded,0,23,37,cream,ink,6,100,true);
    end();
    const bw=min(W-60,367);
    box(C,760,bw,28,14,ink,cream,4);
    if(p<1)box(C-p*(bw-8)/2,760,(bw-8)*(1-p),20,10,p>.65?orange:yellow);
    particles();
  }
  function ending(){
    backdrop();
    const w=min(W*.78,435);
    const f=run, win=f.won;
    if(win){
      rays(C,400,'#fff5cb70',25,180,clock*.25);
      pic('hotpot',C,575,w*1.03,0,sin(clock*4)*.07);
      pic('masked',C,395+sin(clock*6)*22,w*.72,0,sin(clock*5)*.13);
      shout('辣穿宇宙！',C,177,72,yellow,W*.95,-.08);
    }else{
      const p=clamp(age/1.04);
      pic('dizzy',C,464-124*sin(p*Math.PI)+680*p**4,w*(.54+.46*sin(p*3)),0,p*tau*1.35);
      shout('遭不住了！',C,186,60,yellow,W*.92,-.1);
    }
    particles();
  }
  function paper(w,h){
    box(0,9,w,h,28,'#ae351f',ink,6);
    box(0,0,w,h,28,'#fff2ca',ink,6);
    box(0,0,w-19,h-19,21,null,'#f7974f',2.5);
    for(const side of [-1,1]){
      for(const sign of [-1,1])sparkle(side*(w/2-29),sign*(h/2-28),9,'#e74b23');
    }
  }
  function ticket(r,showQR=false){
    const width=406;
    paper(width,showQR?566:468);
    const y=showQR?-49:0;
    group(0,y);
    word('四 川 微 辣 鉴 定 单',0,-183,23,'#86331d');
    word(r.grade,0,-127,51,red,ink,0,358,false,.059);
    const m=''+r.alt;
    word(m,-18,-46,98,ink,ink,0,247,true);
    word('米',m.length*26.5+7,-30,30,ink);
    word(r.won?'用时 '+r.time.toFixed(2)+' 秒  ·  天府太空站':'落点  /  '+r.stage,0,23,25,'#9f361f');
    c.save();c.setLineDash([5,7]);line(-172,56,172,56,'#ce824d',2);end();
    for (const [i,label,n] of [[-1,'吃海椒',r.peppers],[0,'最长连吃',r.combo],[1,'变脸',r.masks]]){
      const x=i*112;
      word(label,x,85,21,'#834429');
      word(n+'',x,123,37,ink,null,0,88,true);
    }
    box(0,181,353,50,11,'#ffdca3');
    word(r.quote,0,182,22,ink,null,0,335);
    if(showQR){
      Challenge.qr(c,run,-127,260,98);
      word('老板说，只放了一点点。',53,244,21,ink,null,0,232);
      word(r.won?'扫码挑战我的用时':'扫码挑战这条路线',53,280,24,red);
    }
    end();
  }
  function makePoster(){
    const sheet=document.createElement('canvas');
    sheet.width=1080;sheet.height=1920;
    const prev=c;
    c=sheet.getContext('2d');
    try{
      c.scale(1080/506.25,1080/506.25);
      c.lineJoin='round';c.lineCap='round';
      const x=253.125;
      pic('alley',x,450,506.25,900);
      pic('title',x,105,461,0,-.064);
      pic(run.won?'masked':'fly',x+14,276,235,0,.095);
      group(x,582,-.025,.98);ticket(run.result,true);end();
    }finally{c=prev}
    const url=sheet.toDataURL('image/png');
    poster.querySelector('img').src=url;
    const link=poster.querySelector('a');
    link.href=url;link.download='四川微辣-'+run.result.alt+'米.png';
    poster.querySelector('p').textContent='长按图片保存，扫码挑战同一条路线';
    poster.showModal();
  }
  function result(){
    const r=run.result;
    backdrop();
    c.fillStyle='#180e2c74';c.fillRect(0,0,W,H);
    const k=min((W-32)/406,1.04);
    const cy=423+top*.34-bottom*.36;
    group(C,cy+(1-ease(age*4))*210,-.016,k);
    pic(r.won?'masked':'dizzy',6,-258,226,0,-.12+sin(clock*4)*.05);
    ticket(r);
    if(record){
      group(150,-204,.22);
      oval(0,0,43,43,red,ink,4);
      oval(0,0,37,37,null,cream,2);
      word('新纪录',0,0,23,cream,null,0,65);
      end();
    }
    end();
    const y=747-bottom*.6;
    button('poster',C-99*S,y,162*S,70*S,'存战报','',false);
    button('again',C+88*S,y,188*S,70*S,'再来一锅');
    word(Challenge.score(run)||(fastest?'最快通关  '+fastest.toFixed(2)+' 秒':'最高纪录  '+best+' 米'),C,y+78,25,cream,ink,5,W-30);
    icon('home',42*S,top+48,24*S);
    icon('mute',W-42*S,top+48,24*S);
  }
  function overlay(){
    const paused=modal==='pause';
    c.fillStyle='#150c27a6';c.fillRect(0,0,W,H);
    hits=[];
    const k=min((W-35)/404,1.13);
    group(C,440,0,k);
    if(paused){
      paper(382,408);
      pic('hotpot',0,-120,127,0,sin(clock*3)*.08);
      word('歇一哈',0,-21,49,ink);
      word('吃海椒，躲冰奶，红中变脸',0,29,23,'#8b3324');
    } else {
      paper(404,565);
      word('微辣生存指南',-22,-221,41,red);
      const rows=[
        ['fire','按住加辣，金区松手','辣度越高，起飞越猛'],
        ['pepper','左右移动吃海椒','金椒大补，连吃八个就加速'],
        ['milk','躲开冰牛奶','碰到降辣，辣度归零就熄火'],
        ['tile','凑三张红中，川剧变脸','无敌冲刺，海椒自动飞过来'],
        ['hotpot','熄火后连点六下','回锅续命，每局仅此一次']
      ];
      for(const [i,[obj,head,body]] of rows.entries()){
        const y=-142+i*73;
        pic(obj,-141,y,52);
        c.font='27px Hero';
        c.textAlign='left';c.textBaseline='middle';c.fillStyle=ink;
        c.fillText(head,-97,y-13,268);
        c.font='20px Hero';c.fillStyle='#8a4024';c.fillText(body,-96,y+15,266);
      }
    }
    end();
    if(paused){
      button('resume',C,440+118*k,255*k,67*k,'继续起飞');
      icon('home',C-139*k,440-146*k,24*k);
      icon('mute',C+139*k,440-146*k,24*k);
    }else{
      icon('close',C+150*k,440-227*k,21*k);
      button('close',C,440+222*k,223*k,60*k,'晓得了');
    }
  }
  function draw(){
    hits=[];
    c.setTransform(view.width/W,0,0,view.height/H,0,0);
    c.lineJoin='round';c.lineCap='round';
    c.save();
    if(!reduce && shake>.1 && !modal) {
      c.translate(C,450);c.scale(1+2*shake/W,1+2*shake/H);
      c.translate(-C+sin(clock*143)*shake,-450+cos(clock*170)*shake);
    }
    if(state==='home'||state==='charge')home();
    else if(state==='launch')launch();
    else if(state==='play')world();
    else if(state==='ending')ending();
    else if(state==='result')result();
    end();
    if(!reduce&&flashes>0){c.save();c.globalAlpha=flashes;c.fillStyle=flashColor;c.fillRect(0,0,W,H);end()}
    if(modal)overlay();
  }
  function setState(next){state=next; age=0;hits=[]}
  function update(dt){
    if(modal||poster.open)return;
    clock+=dt;age+=dt;
    shake=max(0,shake-dt*38);flashes=max(0,flashes-dt*1.46);kick=max(0,kick-dt*4.7);
    if(state==='charge'){
      const old=Math.floor(chargeAt(held)*10);
      held+=dt;
      if(old!==Math.floor(chargeAt(held)*10))SFX.play('tick',chargeAt(held));
    }else if(state==='launch'&&age>=.94)setState('play');
    else if(state==='play'){
      const dir=Number(steerKeys.has('right'))-Number(steerKeys.has('left'));
      if(dir)run.steer(run.target+dir*dt*6.4);
      run.step(dt);
    }else if(state==='ending'&&age>(run.won?1.8:1.05))setState('result');
    if(message && (message.t+=dt)>message.duration)message=null;
    notices=notices.filter(n=>(n.t+=dt)<.66);
    sparks=sparks.filter(s=>{
      s.t+=dt;s.x+=s.dx*dt;s.y+=s.dy*dt;s.dy+=dt*715;
      return s.t<s.life;
    });
  }
  function frame(t){
    let dt=lastTime?clamp((t-lastTime)/1000,0,.09):0;
    lastTime=t;
    while(dt>0){const h=min(dt,1/120);update(h);dt-=h}
    draw();
    requestAnimationFrame(frame);
  }
  function goHome(){
    SFX.pause(false);SFX.play('cancel');SFX.music(false);
    pointer=null;modal='';sparks=[];notices=[];message=null;steerKeys.clear();
    shake=flashes=kick=0;setState('home');
  }
  function press(){
    if(!ready||modal||poster.open||state!=='home')return;
    SFX.unlock();held=0;SFX.play('charge');setState('charge');
  }
  function release(){
    if(state!=='charge')return;
    const q=chargeAt(held);
    run=new Flight(q,duel?.seed??(Date.now()>>>0),onGame);
    if(run.perfect)SFX.play('perfect');
    SFX.play('launch');SFX.music(true);
    jolt(14,cream,.52);setState('launch');
  }
  function pause(){
    if(modal||!['play','launch'].includes(state))return;
    pointer=null;steerKeys.clear();modal='pause';SFX.pause(true);draw();
  }
  function doAction(id){
    if(id==='charge'){press();return}
    if(id==='pause'){pause();return}
    if(id==='home'||id==='again'){
      goHome();SFX.play('button');return;
    }
    if(id==='mute'){
      mute=!mute;storage.put('mute',+mute);SFX.mute(mute);
    }else if(id==='help')modal='help';
    else if(id==='resume'||id==='close'){modal='';SFX.pause(false);lastTime=0}
    else if(id==='poster')makePoster();
    SFX.play('button');
  }
  const toXY = e=>({x:e.clientX*W/view.clientWidth,y:e.clientY*H/view.clientHeight});
  const hit=(x,y)=>hits.find(o=>abs(o.x-x)<o.w/2 && abs(o.y-y)<o.h/2)?.id;
  view.addEventListener('pointerdown',e=>{
    if(!ready||e.button!==0||pointer||poster.open)return;
    e.preventDefault();view.setPointerCapture(e.pointerId);SFX.unlock();
    const {x,y}=toXY(e), id=hit(x,y);
    if(state==='result'&&age<.35)return;
    if(id){doAction(id);if(id!=='charge')return}
    else if(modal)return;
    else if(state==='home')press();
    else if(state==='play'&&run.phase==='rescue'){run.tap();return}
    else if(state==='play'||state==='launch'){
      if(e.pointerType==='mouse'||y<PY+43)run.steer((x-C)/lane);
    }else return;
    pointer={id:e.pointerId,x,y};
  });
  view.addEventListener('pointermove',e=>{
    if(!ready||poster.open)return;
    const {x,y}=toXY(e);
    if(e.pointerType==='mouse')view.style.cursor=hit(x,y)||state==='home'?'pointer':state==='play'?'crosshair':'default';
    if(modal||!['play','launch'].includes(state)||run.phase!=='flight')return;
    if(e.pointerType==='mouse')run.steer((x-C)/lane);
    else if(pointer?.id===e.pointerId){
      run.steer(run.target+(x-pointer.x)*1.26/lane);
      pointer.x=x;
    }
  });
  view.addEventListener('pointerup',e=>{
    if(pointer?.id!==e.pointerId)return;
    pointer=null;release();
  });
  view.addEventListener('pointercancel',e=>{
    if(pointer?.id!==e.pointerId)return;
    pointer=null;if(state==='charge')goHome();
  });
  view.addEventListener('contextmenu',e=>e.preventDefault());
  const dirs={ArrowLeft:'left',ArrowRight:'right',KeyA:'left',KeyD:'right'};
  addEventListener('keydown',e=>{
    if(poster.open||!ready||e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.code;
    if(!['Space','Enter','KeyP','Escape','KeyH','KeyM',...Object.keys(dirs)].includes(k))return;
    e.preventDefault();if(e.repeat)return;
    SFX.unlock();
    if(k==='KeyM')return doAction('mute');
    if(modal)return doAction('close');
    if(k==='KeyP'||k==='Escape')return state==='charge'?goHome():pause();
    if(k==='KeyH'&&state==='home')return doAction('help');
    if(dirs[k])return steerKeys.add(dirs[k]);
    if(k!=='Space'&&k!=='Enter')return;
    if(state==='result'&&age>.35)goHome();
    if(state==='home')press();
    else if(state==='play')run.tap();
  });
  addEventListener('keyup',e=>{
    if(dirs[e.code])steerKeys.delete(dirs[e.code]);
    if((e.code==='Space'||e.code==='Enter')&&!pointer)release();
  });
  function lost(){steerKeys.clear();if(state==='charge')goHome();else pause()}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)lost()});
  addEventListener('blur',lost);
  poster.querySelector('button').onclick=()=>poster.close();
  poster.querySelector('#copy').onclick=async()=>{
    const link=Challenge.link(run), status=poster.querySelector('p');
    try{
      await navigator.clipboard.writeText(link);
      status.textContent='挑战链接已复制！';
    }catch{
      const field=document.createElement('input');
      field.type='text';field.value=link;field.readOnly=true;
      field.style.cssText='font-size:16px;width:min(86vw,420px);padding:7px;user-select:text';
      status.replaceChildren(field);field.select();
    }
  };
  poster.onpointerdown=e=>{if(e.target===poster)poster.close()};
  addEventListener('resize',resize);
  resize();
  async function init(){
    const hero=['title','diner','mouthful',portrait()?'alley':'street','fly'];
    const critical=hero.map(key=>load(key));
    const extra=['masked','cold','dizzy'].map(k=>load(k));
    const props=['pepper','gold','milk','tile','mask','fire','hotpot'].map(k=>load(k,'items/'+k+'.webp'));
    const otherView=hero.includes('alley')?'street':'alley';
    load(otherView).catch(()=>{art[otherView]=art[hero[3]]});
    await Promise.all([...critical,...extra,...props,document.fonts.load('30px Hero'),document.fonts.load('30px Digits')]);
    document.querySelector('#loading').remove();
    ready=true;
    requestAnimationFrame(frame);
  }
  init().catch(err=>{
    console.error(err);
    const loading=document.querySelector('#loading');
    if(loading){
      loading.querySelector('span').textContent='锅底没烧开，点此重试';
      loading.onclick=()=>location.reload();
    }
  });
})();
