// Package one portable HTML file without any build dependencies.
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const mime={'.woff2':'font/woff2','.png':'image/png','.webp':'image/webp'};
const inline=file=>'data:'+mime[path.extname(file)]+';base64,'+fs.readFileSync(path.join(__dirname,file)).toString('base64');
const assets={};
for(const dir of ['','items/','sky/']){
  for(const name of fs.readdirSync(path.join(__dirname,'assets',dir))){
    if(name.endsWith('.webp'))assets[dir+name]=inline('assets/'+dir+name);
  }
}
const notices=['assets/fonts/OFL.txt','vendor/LICENSE-qr.txt','vendor/LICENSE-dijkstra.txt'].map(read).join('\n');
const out=read('index.html')
  .replace(/<link rel="preload".+?\n/g,'')
  .replace(/assets\/(?:icon\.png|fonts\/\w+\.woff2)/g,inline)
  .replace(/<script src="(.*?)"><\/script>/g,(_,file)=>{
    const script=read(file)
      .replace("img.src='assets/'+path;","img.src=embedded[path];")
      .replace("image.src = 'assets/sky/' + names[i] + '.webp';","image.src = embedded['sky/'+names[i]+'.webp'];");
    return '<script>\n'+script+'\n</script>';
  })
  .replace('</head>',()=>'<script>const embedded='+JSON.stringify(assets)+'</script></head>')
  .replace('</body>',()=>'<script type="text/plain" id="licenses">'+notices+'</script></body>');
fs.writeFileSync(process.argv[2]||'weila.html',out,{flag:'wx'});
