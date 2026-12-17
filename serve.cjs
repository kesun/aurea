const http=require('node:http'),os=require('node:os'),fs=require('node:fs'),path=require('node:path')
const {DatabaseSync}=require('node:sqlite')
const {randomBytes,createHash}=require('node:crypto')
const root=process.env.PETAL_TEST_DIR||__dirname
const data=path.join(root,'Data'),backups=path.join(root,'Backups')
for(const folder of [data,backups])fs.mkdirSync(folder,{recursive:true})
const db=new DatabaseSync(path.join(data,'inventory.sqlite'))
db.exec(`CREATE TABLE IF NOT EXISTS library(rev INTEGER, body TEXT);
INSERT INTO library SELECT 0,'[]' WHERE NOT EXISTS(SELECT 1 FROM library);
CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY, jpeg BLOB);`)
const read=()=>db.prepare('SELECT * FROM library').get()
const photo=id=>db.prepare('SELECT jpeg FROM photos WHERE id=?').get(id)?.jpeg
function snapshot(){
 const date=new Date().toISOString().slice(0,10)
 const dest=path.join(backups,date+'.sqlite')
 if(fs.existsSync(dest)||!read().rev)return
 const tmp=dest+'.'+randomBytes(6).toString('hex')
 db.prepare('VACUUM INTO ?').run(tmp)
 fs.renameSync(tmp,dest)
}
function photoFields(p){
 const extras=p.extraPhotos??[]
 if(!Array.isArray(extras)||extras.some(t=>!t?.src)||extras.length&&!p.openPhoto)throw Error()
 return [[p,'cover'],[p,'openPhoto'],...extras.map(t=>[t,'src'])]
}
function save(items){
 if(!Array.isArray(items))throw Error()
 snapshot()
 db.exec('BEGIN IMMEDIATE')
 try{
  const used=new Set()
  for(const p of items){
   const fashion=p.collection==='fashion'
   if(p.colourless!==undefined&&(p.colourless!==true||fashion||p.kind==='Fragrances'||p.shades.length))throw Error()
   for(const key of ['backupCount','refillCount']){
    if(p[key]!==undefined&&(!Number.isSafeInteger(p[key])||p[key]<0))throw Error()
   }
   if(![p.brand,p.name??'',p.place,p.format??'',p.detail??'',p.series??'',p.colourLabel??''].every(v=>typeof v==='string')||!Array.isArray(p.shades))throw Error()
   if(fashion){
    if(!['Clothing','Shoes','Accessories','Bags','Jewellery'].includes(p.kind)||p.shades.length||![p.material,p.size].every(v=>typeof v==='string'))throw Error()
   }else if(p.collection||!['Aegyo sal','Eyeshadow','Blush','Lip','Highlighter/Illuminator','Contour','Eyebrow','Eyeliner','Foundation','Mascara','Concealer','Setting & Finishing','Fragrances','Other'].includes(p.kind)||(p.kind==='Fragrances'?p.shades.length!==0:p.kind==='Eyebrow'&&p.format==='Clear gel'?p.shades.length!==0:!p.colourless&&p.kind!=='Mascara'&&p.kind!=='Setting & Finishing'&&!(p.kind==='Eyebrow'&&p.format==='Wax')&&!p.shades.length))throw Error()
   if(p.kind==='Fragrances'){
    for(const field of ['topNotes','heartNotes','baseNotes','volume','remaining'])if(typeof (p[field]??'')!=='string')throw Error()
    if(p.volume&&!(Number.isFinite(+p.volume)&&+p.volume>0))throw Error()
    if(p.remaining&&!(Number.isInteger(+p.remaining)&&+p.remaining>=0&&+p.remaining<=100))throw Error()
   }
   for(const s of p.shades){
    if(typeof s.n!=='string'||typeof s.c!=='string'||!/^#[0-9a-f]{6}$/i.test(s.c)||!['Matte','Pearlescent','Shimmer','Satin','Gloss','Metallic','Multichrome','Glitter','Dewy','Natural','Radiant','Soft-focus','Unknown'].includes(s.f))throw Error()
    if(s.point&&(!Array.isArray(s.point)||s.point.length!==2||!s.point.every(Number.isFinite)))throw Error()
   }
   for(const [owner,key] of photoFields(p)){
    const v=owner[key]
    if(v==='')continue
    if(typeof v!=='string')throw Error()
    let id
    if(/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(v)){
     const bytes=Buffer.from(v.slice(23),'base64')
     if(bytes[0]!==255||bytes[1]!==216)throw Error()
     id=createHash('sha256').update(bytes).digest('hex')
     db.prepare('INSERT OR IGNORE INTO photos VALUES(?,?)').run(id,bytes)
    }else{
     id=v.slice(7)
     if(!/^\/photo\/[a-f0-9]{64}$/.test(v)||!db.prepare('SELECT 1 FROM photos WHERE id=?').get(id))throw Error()
    }
    owner[key]='/photo/'+id
    used.add(id)
   }
  }
  for(const {id} of db.prepare('SELECT id FROM photos').all())if(!used.has(id))db.prepare('DELETE FROM photos WHERE id=?').run(id)
  db.prepare('UPDATE library SET rev=rev+1,body=?').run(JSON.stringify(items))
  db.exec('COMMIT')
 }catch(e){db.exec('ROLLBACK');throw e}
}
const port=process.env.PETAL_TEST_DIR?14782:4782
const addresses=['127.0.0.1',...Object.values(os.networkInterfaces()).flat().filter(i=>!process.env.PETAL_TEST_DIR&&i.family==='IPv4'&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)).map(i=>i.address)]
const page=path.join(__dirname,'index.html')
const serverBuild=randomBytes(8).toString('hex')
function pageBuild(){
 const html=fs.readFileSync(page,'utf8')
 const version=createHash('sha256').update(serverBuild).update(html).digest('hex')
 return {html,version}
}
async function handle(req,res){
 const send=(code,body='',type='text/plain')=>{
  res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'})
  res.end(body)
 }
 const host=req.headers.host,url=req.url
 if(![...addresses,'localhost'].some(a=>host===a+':'+port)||req.headers.origin&&req.headers.origin!=='http://'+host)return send(403)

 if(req.method==='GET'&&(url==='/'||url==='/library')){
  try{
   const {html,version}=pageBuild()
   res.setHeader('X-Petal-Build',version)
   if(url==='/')return send(200,html.replace('__PETAL_BUILD__',version),'text/html; charset=utf-8')
  }catch{return send(503)}
 }

 try{
  if(req.method==='GET'&&url==='/ImperialScript-Regular.ttf')return send(200,fs.readFileSync(path.join(__dirname,'ImperialScript-Regular.ttf')),'font/ttf')
  if(req.method==='GET'&&url==='/royal-damask.svg')return send(200,fs.readFileSync(path.join(__dirname,'royal-damask.svg')),'image/svg+xml')
  if(req.method==='GET'&&url==='/aurea.png')return send(200,fs.readFileSync(path.join(__dirname,'aurea.png')),'image/png')
  if(req.method==='GET'&&url.startsWith('/photo/')){
   const bytes=photo(url.slice(7))
   return bytes?send(200,bytes,'image/jpeg'):send(404)
  }
  if(req.method==='GET'&&url==='/export'){
   const items=JSON.parse(read().body)
   for(const p of items)for(const [owner,k] of photoFields(p))if(owner[k])owner[k]='data:image/jpeg;base64,'+Buffer.from(photo(owner[k].slice(7))).toString('base64')
   res.setHeader('Content-Disposition','attachment; filename="Aurea-'+new Date().toISOString().slice(0,10)+'.json"')
   return send(200,JSON.stringify({petal:1,items}),'application/json')
  }
  if(url!=='/library')return send(404)
  if(req.method==='PUT'&&req.headers['content-type']==='application/json'){
   const parts=[]
   let size=0
   for await(const chunk of req){if((size+=chunk.length)>512*1024*1024)return send(413);parts.push(chunk)}
   const payload=JSON.parse(Buffer.concat(parts).toString())
   if(payload.rev!==read().rev)return send(409)
   save(payload.items)
  }else if(req.method!=='GET')return send(405)
  const {rev,body}=read()
  if(req.headers['x-revision']===String(rev))return send(204)
  send(200,JSON.stringify({rev,items:JSON.parse(body)}),'application/json')
 }catch(e){console.error(e.message);send(400)}
}
console.log('Anyone who can reach Auréa on your network can view and edit your collection.')
console.log('Use only on trusted home Wi-Fi. Keep this window open. Close to stop.')
for(const addr of new Set(addresses)){
 const server=http.createServer(handle)
 server.on('error',e=>console.error('Cannot listen on',addr,e.message))
 server.listen(port,addr,()=>console.log(addr==='127.0.0.1'?'Computer':'Phone', 'http://'+addr+':'+port))
}
function daily(){try{snapshot()}catch(e){console.error('Backup failed',e.message)}}
daily()
setInterval(daily,3600000).unref()
