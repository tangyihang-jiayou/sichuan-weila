(() => {
  'use strict';
  const base='https://tangyihang-jiayou.github.io/sichuan-weila/';
  const limit=Weila.finish;
  // A challenge is self-contained. Keep the shared course and result in the URL fragment.
  function parse(hash){
    const match=/^#v1-([a-z0-9]{1,7})-([0-9]{1,4})-([0-9]{1,5})$/.exec(hash);
    if(!match)return null;
    const [seed,alt,time]=[parseInt(match[1],36),Number(match[2]),Number(match[3])];
    if(seed>0xffffffff||alt>limit||!alt||!time)return null;
    return {seed,alt,time};
  }
  const incoming=parse(location.hash);
  function link(f){
    return base+'#v1-'+f.seed.toString(36)+'-'+f.result.alt+'-'+Math.round(f.time*100);
  }
  function score(f){
    if(!incoming)return '';
    const {alt,time}=incoming;
    const difference=f.result.alt-alt;
    if(difference>0)return '挑战成功！多飞了 '+difference+' 米';
    if(difference<0)return '还差 '+(-difference)+' 米追平好友';
    if(alt!==limit)return '和好友打平了！';
    const seconds=time-Math.round(f.time*100);
    if(!seconds)return '和好友同时到站！';
    return (seconds>0?'挑战成功！快了 ':'比好友慢了 ')+(Math.abs(seconds)/100).toFixed(2)+' 秒';
  }
  function qr(c,run,x,y,w){
    const {data,size}=WeilaQR.create(link(run),{errorCorrectionLevel:'M'}).modules;
    const unit=w/(size+8);
    const svg=document.createElement('canvas');
    svg.width=svg.height=(size+8)*6;
    const g=svg.getContext('2d');
    g.fillStyle='#fffdf6';g.fillRect(0,0,svg.width,svg.height);g.fillStyle='#1d1127';
    for(let i=0;i<data.length;i++){
      if(data[i])g.fillRect(6*(4+i%size),6*(4+Math.floor(i/size)),6,6);
    }
    c.drawImage(svg,x-w/2,y-w/2,w,(size+8)*unit);
  }
  window.Challenge={incoming,link,qr,score};
})();
