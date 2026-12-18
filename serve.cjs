const http=require('node:http'),os=require('node:os'),fs=require('node:fs'),path=require('node:path')
const {fashionTypes,validStyleData,validHairPrefs}=require('./style-model.js')
const {DatabaseSync}=require('node:sqlite')
const {randomBytes,createHash}=require('node:crypto')
const root=process.env.PETAL_TEST_DIR||__dirname
const data=path.join(root,'Data'),backups=path.join(root,'Backups')
for(const folder of [data,backups])fs.mkdirSync(folder,{recursive:true})
const db=new DatabaseSync(path.join(data,'inventory.sqlite'))
db.exec(`CREATE TABLE IF NOT EXISTS library(rev INTEGER, body TEXT);
INSERT INTO library SELECT 0,'[]' WHERE NOT EXISTS(SELECT 1 FROM library);
CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY, jpeg BLOB);`)
db.exec("CREATE TABLE IF NOT EXISTS hair_preferences(id INTEGER PRIMARY KEY, body TEXT NOT NULL)")
const readHair=()=>JSON.parse(db.prepare('SELECT body FROM hair_preferences WHERE id=1').get()?.body||'{}')
const read=()=>db.prepare('SELECT * FROM library').get()
const photo=id=>db.prepare('SELECT jpeg FROM photos WHERE id=?').get(id)?.jpeg
// Derived previews live outside the inventory and its backups.
const sharp=require('sharp')
const previews=new DatabaseSync(path.join(data,'thumbnails.sqlite'))
previews.exec('CREATE TABLE IF NOT EXISTS thumbs(id TEXT PRIMARY KEY, small BLOB, regular BLOB)')
const hasPreview=previews.prepare('SELECT 1 FROM thumbs WHERE id=?')
const getPreview=previews.prepare('SELECT small,regular FROM thumbs WHERE id=?')
const putPreview=previews.prepare('INSERT OR REPLACE INTO thumbs VALUES(?,?,?)')
const pending=new Map()
let gridPhotos=new Set()
function generatePreview(id){
 if(pending.has(id))return pending.get(id)
 const task=(async()=>{
  const bytes=photo(id)
  if(!bytes)return
  const image=sharp(bytes,{limitInputPixels:16000000}).autoOrient()
  const resize=size=>image.clone().resize(size,size,{fit:'inside',withoutEnlargement:true}).jpeg({quality:82}).toBuffer()
  const regular=await resize(600),small=await resize(400)
  if(gridPhotos.has(id))putPreview.run(id,small,regular)
 })().catch(e=>console.warn('Preview unavailable:',e.message)).finally(()=>pending.delete(id))
 pending.set(id,task)
 return task
}
let generation=0
async function warmPreviews(items){
 const batch=++generation
 gridPhotos=new Set(items.map(p=>p.cover||p.openPhoto).filter(Boolean).map(url=>url.slice(7)))
 for(const {id} of previews.prepare('SELECT id FROM thumbs').all()){
  if(!gridPhotos.has(id))previews.prepare('DELETE FROM thumbs WHERE id=?').run(id)
 }
 // Process one photo at a time in the background. Visible cards can jump the queue.
 for(const id of gridPhotos){
  if(batch!==generation)break
  if(!hasPreview.get(id))await generatePreview(id)
 }
}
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
function save(items,hairPrefs){
 if(hairPrefs!==undefined&&!validHairPrefs(hairPrefs))throw Error('Invalid hair preferences')
 const ids=new Set()
 if(!Array.isArray(items))throw Error()
 snapshot()
 db.exec('BEGIN IMMEDIATE')
 try{
  const used=new Set(),setNames=new Map()
  for(const p of items){
   if(!validStyleData(p)||p.uid&&ids.has(p.uid))throw Error('Invalid style attributes or duplicate id')
   if(p.uid)ids.add(p.uid)
   const fashion=p.collection==='fashion'
   if(p.setAside!==undefined&&typeof p.setAside!=='boolean')throw Error()
   if(p.colourlessFinish!==undefined&&(!p.colourless||!['Matte','Satin','Pearlescent','Shimmer','Metallic','Glitter','Multichrome','Gloss'].includes(p.colourlessFinish)))throw Error()
   if(p.colourless!==undefined&&(p.colourless!==true||fashion||p.kind==='Fragrances'||p.shades.length))throw Error()
   for(const key of ['backupCount','refillCount']){
    if(p[key]!==undefined&&(!Number.isSafeInteger(p[key])||p[key]<0))throw Error()
   }
   if(![p.brand,p.name??'',p.place,p.format??'',p.detail??'',p.series??'',p.colourLabel??''].every(v=>typeof v==='string')||!Array.isArray(p.shades))throw Error()
   if(fashion){
    if(p.seasons!==undefined&&(!Array.isArray(p.seasons)||new Set(p.seasons).size!==p.seasons.length||
     !p.seasons.every(v=>['Spring','Summer','Autumn','Winter'].includes(v))))throw Error()
    if(p.setId!==undefined||p.setName!==undefined){
     if(typeof p.setId!=='string'||!/^[a-f0-9]{32}$/.test(p.setId)||typeof p.setName!=='string'||!p.setName.trim()||p.setName.length>80)throw Error()
     if(setNames.has(p.setId)&&setNames.get(p.setId)!==p.setName)throw Error()
     setNames.set(p.setId,p.setName)
    }
    if(!Object.hasOwn(fashionTypes,p.kind)||p.shades.length||![p.material,p.size].every(v=>typeof v==='string'))throw Error()
   }else if(p.collection||!['Aegyo sal','Eyeshadow','Blush','Lip','Highlighter/Illuminator','Contour','Eyebrow','Eyeliner','Face primer','Foundation','Mascara','Concealer','Setting & Finishing','Fragrances','Other'].includes(p.kind)||(p.kind==='Fragrances'?p.shades.length!==0:p.kind==='Eyebrow'&&p.format==='Clear gel'?p.shades.length!==0:!p.colourless&&p.kind!=='Mascara'&&p.kind!=='Setting & Finishing'&&!(p.kind==='Eyebrow'&&p.format==='Wax')&&!p.shades.length))throw Error()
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
  if(hairPrefs!==undefined)db.prepare('INSERT OR REPLACE INTO hair_preferences VALUES(1,?)').run(JSON.stringify(hairPrefs))
  db.exec('COMMIT')
 }catch(e){db.exec('ROLLBACK');throw e}
}
const port=process.env.PETAL_TEST_DIR?14782:4782
const homeDir=!process.env.PETAL_TEST_DIR&&process.env.LOCALAPPDATA&&path.join(process.env.LOCALAPPDATA,'Aurea')
const home=homeDir&&fs.existsSync(path.join(homeDir,'home.json'))&&JSON.parse(fs.readFileSync(path.join(homeDir,'home.json'),'utf8'))
const addresses=home?['127.0.0.1']:['127.0.0.1',...Object.values(os.networkInterfaces()).flat().filter(i=>!process.env.PETAL_TEST_DIR&&i.family==='IPv4'&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)).map(i=>i.address)]
const page=path.join(__dirname,'index.html')
const serverBuild=randomBytes(8).toString('hex')
function pageBuild(){
 const html=fs.readFileSync(page,'utf8')
 const version=createHash('sha256').update(serverBuild).update(html).digest('hex')
 return {html,version}
}
async function handle(req,res){
 const send=(code,body='',type='text/plain',cache='no-store')=>{
  res.writeHead(code,{'Content-Type':type,'Cache-Control':cache,'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'})
  res.end(body)
 }
 const host=req.headers.host,url=req.url
 const secure=!!req.socket.encrypted,protocol=secure?'https://':'http://'
 const listenPort=secure?port+1:port
 if(![...addresses,'localhost'].some(a=>host===a+':'+listenPort)||req.headers.origin&&req.headers.origin!==protocol+host)return send(403)

 if(req.method==='GET'&&(url==='/'||url==='/library')){
  try{
   const {html,version}=pageBuild()
   res.setHeader('X-Petal-Build',version)
   if(url==='/')return send(200,html.replace('__PETAL_BUILD__',version),'text/html; charset=utf-8')
  }catch{return send(503)}
 }

 try{
  if(home&&req.method==='GET'&&url==='/Aurea.cer')return send(200,fs.readFileSync(path.join(homeDir,'Aurea.cer')),'application/x-x509-ca-cert')
  if(req.method==='GET'&&url==='/style-model.js')return send(200,fs.readFileSync(path.join(__dirname,'style-model.js')),'text/javascript')
  if(req.method==='GET'&&/^\/hair-[1-4]\.webp$/.test(url))return send(200,fs.readFileSync(path.join(__dirname,url.slice(1))),'image/webp','private, max-age=86400')
  if(req.method==='GET'&&url==='/offline-worker.js')return send(200,fs.readFileSync(path.join(__dirname,'offline-worker.js')),'text/javascript')
  if(req.method==='GET'&&url==='/app.webmanifest')return send(200,fs.readFileSync(path.join(__dirname,'app.webmanifest')),'application/manifest+json')
  if(req.method==='GET'&&url==='/ImperialScript-Regular.ttf')return send(200,fs.readFileSync(path.join(__dirname,'ImperialScript-Regular.ttf')),'font/ttf')
  if(req.method==='GET'&&url==='/royal-damask.svg')return send(200,fs.readFileSync(path.join(__dirname,'royal-damask.svg')),'image/svg+xml')
  if(req.method==='GET'&&url==='/aurea-rays.webp')return send(200,fs.readFileSync(path.join(__dirname,'aurea-rays.webp')),'image/webp','public, max-age=86400')
  if(req.method==='GET'&&url==='/aurea-rays.png')return send(200,fs.readFileSync(path.join(__dirname,'aurea-rays.png')),'image/png','public, max-age=86400')
  if(req.method==='GET'&&url==='/aurea-pearl.png')return send(200,fs.readFileSync(path.join(__dirname,'aurea-pearl.png')),'image/png','public, max-age=86400')
  if(req.method==='GET'&&url==='/aurea-orbit.png')return send(200,fs.readFileSync(path.join(__dirname,'aurea-orbit.png')),'image/png','public, max-age=86400')
  if(req.method==='GET'&&url==='/aurea-sun.png')return send(200,fs.readFileSync(path.join(__dirname,'aurea-sun.png')),'image/png','public, max-age=86400')
  if(req.method==='GET'&&url==='/aurea.png')return send(200,fs.readFileSync(path.join(__dirname,'aurea.png')),'image/png')
  const thumb=/^\/thumb\/(400|600)\/([a-f0-9]{64})$/.exec(url)
  if(req.method==='GET'&&thumb){
   const [,size,id]=thumb
   if(!gridPhotos.has(id))return send(404)
   if(!hasPreview.get(id))await generatePreview(id)
   const pair=getPreview.get(id)
   if(!pair)return send(404)
   return send(200,size==='400'?pair.small:pair.regular,'image/jpeg','private, max-age=86400, immutable')
  }
  if(req.method==='GET'&&url.startsWith('/photo/')){
   const bytes=photo(url.slice(7))
   return bytes?send(200,bytes,'image/jpeg'):send(404)
  }
  if(req.method==='GET'&&url==='/export'){
   const items=JSON.parse(read().body)
   for(const p of items)for(const [owner,k] of photoFields(p))if(owner[k])owner[k]='data:image/jpeg;base64,'+Buffer.from(photo(owner[k].slice(7))).toString('base64')
   res.setHeader('Content-Disposition','attachment; filename="Aurea-'+new Date().toISOString().slice(0,10)+'.json"')
   return send(200,JSON.stringify({petal:1,items,hairPrefs:readHair()}),'application/json')
  }
  if(url!=='/library')return send(404)
  if(req.method==='PUT'&&req.headers['content-type']==='application/json'){
   const parts=[]
   let size=0
   for await(const chunk of req){if((size+=chunk.length)>512*1024*1024)return send(413);parts.push(chunk)}
   const payload=JSON.parse(Buffer.concat(parts).toString())
   if(payload.rev!==read().rev)return send(409)
   save(payload.items,payload.hairPrefs)
   warmPreviews(payload.items).catch(console.error)
  }else if(req.method!=='GET')return send(405)
  const {rev,body}=read()
  if(req.headers['x-revision']===String(rev))return send(204)
  send(200,JSON.stringify({rev,items:JSON.parse(body),hairPrefs:readHair()}),'application/json')
 }catch(e){console.error(e.message);send(400)}
}
console.log('Anyone who can reach Auréa on your network can view and edit your collection.')
console.log('Use only on trusted home Wi-Fi. Keep this window open. Close to stop.')
for(const addr of new Set(addresses))listen(addr)
function listen(addr){
 const server=http.createServer(handle)
 server.on('error',e=>console.error('Cannot listen on',addr,e.message))
 server.listen(port,addr,()=>console.log(addr==='127.0.0.1'?'Computer':'Phone', 'http://'+addr+':'+port))
 return server
}
if(home){
 const shell=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
 const tls={key:fs.readFileSync(path.join(homeDir,'server.key')),cert:fs.readFileSync(path.join(homeDir,'server.pem'))}
 const query='Get-NetConnectionProfile | ForEach-Object { $p=$_; Get-NetIPAddress -InterfaceIndex $p.InterfaceIndex -AddressFamily IPv4 | Select-Object IPAddress,@{Name="Network";Expression={$p.InstanceID}} } | ConvertTo-Json -Compress'
 let phones=[]
 function checkNetwork(){
  require('node:child_process').execFile(shell,['-NoProfile','-Command',query],{windowsHide:true,timeout:12000},(error,out)=>{
   let allowed=false
   try{allowed=!error&&[JSON.parse(out)].flat().some(p=>p.Network===home.network&&p.IPAddress===home.address)}catch{}
   if(allowed&&phones.length&&phones.every(server=>server.listening))return
   addresses.splice(1)
   for(const server of phones){server.close();server.closeAllConnections()}
   phones=[]
   if(!allowed)return
   addresses.push(home.address)
   const secure=require('node:https').createServer(tls,handle)
   secure.on('error',console.error)
   secure.listen(port+1,home.address,()=>console.log('Phone https://'+home.address+':'+(port+1)))
   phones=[listen(home.address),secure]
  })
 }
 checkNetwork()
 setInterval(checkNetwork,30000).unref()
}
function daily(){try{snapshot()}catch(e){console.error('Backup failed',e.message)}}
daily()
warmPreviews(JSON.parse(read().body)).catch(console.error)
setInterval(daily,3600000).unref()
