const fs=require('fs')
const path=require('path')
const read=f=>fs.readFileSync(f,'utf8')
const images={}
const css=read('style.css').replace(/url\((assets[^)]+)\)/g,(_,file)=>{
 const data=fs.readFileSync(file).toString('base64')
 if(file.endsWith('.woff2'))return 'url(data:font/woff2;base64,'+data+')'
 images[file]=data
 return 'url('+file+')'
})
const style=`<script>
{
 const images=${JSON.stringify(images)}
 const style=document.createElement('style')
 const urls={}
 style.textContent=${JSON.stringify(css)}.replace(/assets[\\w/.-]+\\.png/g,file=>{
   if(!urls[file])urls[file]=URL.createObjectURL(new Blob([Uint8Array.from(atob(images[file]),c=>c.charCodeAt(0))],{type:'image/png'}))
   return urls[file]
 })
 document.head.appendChild(style)
}
</script>`
const out=path.join('_temp','build','Qixia.html')
fs.mkdirSync(path.dirname(out),{recursive:true})
fs.writeFileSync(out,read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>style).replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>'+read(f)+'</script>')+'<!--'+read('assets/LICENSE')+'-->')
