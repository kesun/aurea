const {spawn}=require('node:child_process'),fs=require('node:fs'),assert=require('node:assert/strict')
const root=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'petal-test-'))
let child
const url='http://127.0.0.1:14782'
async function start(){
 child=spawn(process.execPath,['serve.cjs'],{env:{...process.env,PETAL_TEST_DIR:root},stdio:['ignore','pipe','inherit']})
 let log=''
 for await(const chunk of child.stdout){log+=chunk;if(log.includes(url))return}
 throw Error('Start failed')
}
const stop=()=>new Promise(resolve=>{child.once('exit',resolve);child.kill()})
function client(){
 return (path='/library',body)=>fetch(url+path,{headers:{'Content-Type':'application/json'},method:body?'PUT':'GET',body:JSON.stringify(body)})
}
async function test(){
 await start()
 assert.equal((await fetch(url+'/library')).status,200)
 assert.equal((await fetch(url+"/library",{headers:{Origin:"https://example.org"}})).status,403)
 const phone=client(),pc=client()
 const jpeg='data:image/jpeg;base64,/9j/2Q=='
 const items=Array.from({length:120},(_,i)=>({name:'Palette '+i,brand:'Brand',place:'Drawer',kind:'Eyeshadow',cover:'',openPhoto:jpeg,shades:[{c:'#ccaa88',n:'Peach',f:i===1?'Multichrome':i===2?'Pearlescent':'Matte',point:[10,20]}]}))
 items[0].extraPhotos=[{src:'data:image/jpeg;base64,/9gA/9k=',whiteRef:'#aaaaaa'}]
 items[0].shades[0].tier=1
 Object.assign(items[9],{kind:'Lip',format:'Gloss',colourless:true,shades:[]})
 items[7].name=''
 Object.assign(items[8],{backupCount:2,refillCount:3,kind:'Foundation',format:'Cushion',detail:'Medium'})
 Object.assign(items[6],{kind:'Fragrances',format:'Eau de Parfum',detail:'Floral',heartNotes:'Jasmine',volume:'30',remaining:'0',cover:jpeg,openPhoto:'',shades:[]})
 const categories=[['Highlighter/Illuminator','Liquid','Radiant'],['Contour','Stick','Cool'],['Eyebrow','Gel','Strong'],['Eyeliner','Pencil','Waterproof'],['Lip','Lipstick','Full']]
 categories.forEach(([kind,format,detail],i)=>Object.assign(items[i+1],{kind,format,detail}))
 assert.equal((await phone('/library',{rev:0,items})).status,200)
 const saved=await (await pc()).json()
 assert.equal(saved.items[9].colourless,true)
 assert.equal(saved.items.length,120)
 assert.equal(saved.items[2].shades[0].f,'Pearlescent')
 assert.equal(saved.items[8].backupCount,2)
 assert.equal(saved.items[8].refillCount,3)
 assert.equal(saved.items[8].shades.length,1)
 assert.equal((await pc(saved.items[0].openPhoto)).status,200)
 assert.equal((await phone(saved.items[0].extraPhotos[0].src)).status,200)
 saved.items[0].name='Changed';saved.items[0].colourLabel='012 Rosewood';saved.items[0].series='Bloom'
 assert.equal((await pc('/library',saved)).status,200)
 assert.equal((await phone('/library',saved)).status,409)
 assert.equal((await (await phone('/export')).json()).items[0].openPhoto,jpeg)
 assert.equal((await (await phone('/export')).json()).items[0].colourLabel,'012 Rosewood')
 assert.equal((await (await phone('/export')).json()).items[0].series,'Bloom')
 const exported=await (await phone('/export')).json()
 assert.equal(exported.items[0].extraPhotos[0].src,'data:image/jpeg;base64,/9gA/9k=')
 assert.equal(exported.items[0].shades[0].tier,1)
 assert.equal(exported.items[7].name,'')
 assert.deepEqual(exported.items.slice(1,6).map(p=>[p.kind,p.format,p.detail]),categories)
 assert.equal(fs.readdirSync(root+'/Backups').length,1)
 assert.deepEqual(exported.items[6],items[6])
 assert.deepEqual(exported.items[8],items[8])
 assert.equal((await pc('/library',{rev:2,items:exported.items})).status,200)
 const dress={collection:'fashion',kind:'Clothing',name:'Wrap dress',format:'Dress',size:'M',material:'Silk',brand:'Studio',place:'Wardrobe',detail:'Spring',cover:jpeg,openPhoto:'',shades:[]}
 assert.equal((await phone('/library',{rev:3,items:[...exported.items,dress]})).status,200)
 const mixed=await (await pc('/export')).json()
 assert.deepEqual(mixed.items.at(-1),dress)
 assert.deepEqual(mixed.items.slice(0,-1),exported.items)
 const spray={kind:'Setting & Finishing',brand:'Mist',cover:'',openPhoto:'',place:'Shelf',format:'Setting spray',detail:'Dewy',shades:[]}
 const powder={...spray,format:'Pressed powder',detail:'Natural',shades:[{n:'Shade',c:'#d0baa0',f:'Natural'}]}
 const concealer={...powder,kind:'Concealer',format:'Cream',detail:'Full',shades:[{n:'Shade',c:'#d6b095',f:'Satin'}]}
 const clearGel={...spray,kind:'Eyebrow',format:'Clear gel',detail:'Light'}
 const primer={...spray,kind:'Mascara',format:'Curl-holding base',detail:'Curl hold'}
 const aegyo={...powder,kind:'Aegyo sal',format:'Palette',detail:'Highlight & shadow'}
 assert.equal((await pc('/library',{rev:4,items:[...mixed.items,spray,powder,concealer,clearGel,primer,aegyo]})).status,200)
 await stop()
 await start()
 const again=client()
 assert.deepEqual((await (await again('/export')).json()).items.slice(-7),[dress,spray,powder,concealer,clearGel,primer,aegyo])
 assert.equal((await (await again()).json()).items[7].name,'')
 assert.equal((await (await again()).json()).items[6].heartNotes,'Jasmine')
 assert.equal((await (await again()).json()).items[0].name,'Changed')
 console.log('Passed: direct access and origin checks, 120 products, photo retrieval, editing, stale update, export, backup creation, restart')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>child?.kill())
