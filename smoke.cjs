const vm=require('vm'),s=require('fs').readFileSync('index.html','utf8')
const els={},el=()=>({value:'',children:[],setAttribute(){},getContext(){},replaceChildren(){},reset(){},showModal(){},classList:{toggle(){}}})
const env=vm.createContext({location:{protocol:"file:"},document:{getElementById:id=>els[id]??=el(),createElement:el,querySelectorAll:()=>[]},indexedDB:{open:()=>({})},console})
for(let m of s.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],env)
vm.runInContext("console.log($('count').textContent);$('library').onclick();console.log($('count').textContent);$('query').value='olive';render();console.log($('count').textContent);$('add').onclick()",env)

const assert=require('node:assert/strict')
const samplePan=vm.runInContext('samplePan',env)
function sample(pixel,x=20,y=20){
 return samplePan({canvas:{width:41,height:41},getImageData(l,t,w,h){
  assert(l>=0&&t>=0&&l+w<=41&&t+h<=41)
  const data=new Uint8ClampedArray(w*h*4)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)data.set(pixel(l+i,t+j),4*(j*w+i))
  return {data}
 }},x,y,20)
}
const rose=[186,94,113]
for(const spot of [[30,15,20],[255,255,255]]){
 const result=sample((x,y)=>Math.hypot(x-20,y-20)<9?spot:rose)
 assert.equal(result.balanced,'#ba5e71')
 assert.notEqual(result.direct,result.balanced)
}
assert.equal(sample(x=>x<10?[20,20,20]:rose).balanced,'#ba5e71')
assert.equal(sample(()=>rose,0,0).balanced,'#ba5e71')
assert(sample(x=>x<20?[20,20,20]:rose).mixed)
console.log('Passed shadow, reflection, rim, clipped corner and mixed colour tests')
const {whiteTables,validReference,adjustHex,applyWhite}=vm.runInContext('({whiteTables,validReference,adjustHex,applyWhite})',env)
for(const c of ['#cdaf91','#8ea2bd','#999999']){
 assert(validReference(c))
 const neutral=adjustHex(c,whiteTables(c))
 assert.equal(new Set(neutral.slice(1).match(/../g)).size,1)
}
for(const c of ['#ffffff','#120f11','#f94b50',null])assert(!validReference(c))
const pan={children:[{value:'#bb8055'}],point:[5,5]},manual={children:[{value:'#ba4080'}],point:[2,2],manual:true}
els.entries.children=[pan,manual]
vm.runInContext('updateBalance=()=>{};showMatches=()=>{}',env)
applyWhite('#cdaf91')
assert.notEqual(pan.children[0].value,'#bb8055')
applyWhite('#8ea2bd')
assert.equal(pan.children[0].value,adjustHex('#bb8055',whiteTables('#8ea2bd')))
assert.equal(manual.children[0].value,'#ba4080')
applyWhite(null)
assert.equal(pan.children[0].value,'#bb8055')
console.log('Passed neutralization, invalid reference, repeat, manual and reset tests')

const ids=new Set([...s.matchAll(/\bid=([a-zA-Z]+)[ >]/g)].map(m=>m[1]))
for(const [,id] of s.matchAll(/\$\('([a-zA-Z]+)'\)/g))assert(ids.has(id),'Missing page element '+id)
vm.runInContext(`
items=['Muse',' muse ','Other'].map((brand,i)=>({...demo[i],brand,name:i===2?'Gloss':'Blush',colourLabel:i?'':'012 Rosewood'}))
samples=false;mode=false
$('query').value='012'
render()
`,env)
assert.equal(vm.runInContext("suggestions('brand').length",env),2)
assert.equal(vm.runInContext("suggestions('name','muse').join()",env),'Blush')
assert.equal(vm.runInContext("suggestions('name').length",env),2)
assert.match(els.grid.innerHTML,/012 Rosewood/)
assert.equal((els.grid.innerHTML.match(/data-row=/g)||[]).length,1)
console.log('Passed brand and product suggestions and colour code search')

vm.runInContext("items[0].series='Spring Bloom';$('query').value='spring';render()",env)
assert.equal(vm.runInContext("suggestions('series','muse').join()",env),'Spring Bloom')
assert.match(els.grid.innerHTML,/Spring Bloom/)
assert.equal((els.grid.innerHTML.match(/data-row=/g)||[]).length,1)
vm.runInContext("reset();$('brandFilter').value='muse';render()",env)
assert.equal((els.grid.innerHTML.match(/data-row=/g)||[]).length,2)
vm.runInContext("$('seriesFilter').value='spring bloom';render()",env)
assert.equal((els.grid.innerHTML.match(/data-row=/g)||[]).length,1)
vm.runInContext("$('library').onclick()",env)
assert.equal((els.grid.innerHTML.match(/data-row=/g)||[]).length,8)
vm.runInContext("$('brandFilter').value='other';render()",env)
assert.equal(els.seriesFilter.value,'')
vm.runInContext("reset()",env)
assert.equal(els.brandFilter.value,'')
console.log('Passed combined brand and series filters, shade view and reset')
vm.runInContext(`
const second='#c59978'
items=[['#b482b3','#8b7dc1'],['#b482b3','#c99c79',second],['#ebd7b1','#88af90','#f9818b','#b06987']].map((colours,i)=>({...demo[i],shades:colours.map((c,j)=>({c,n:'Pan '+j,f:'Matte'}))}))
reset();mode=false;target=second;render()
`,env)
assert.equal((els.grid.innerHTML.match(/data-row=/g)||[]).length,1)
assert.match(els.grid.innerHTML,/Shade 3/)
vm.runInContext('mode=true;render()',env)
assert.equal((els.grid.innerHTML.match(/data-row=/g)||[]).length,2)
assert(!els.grid.innerHTML.includes('#b482b3'))
vm.runInContext('items.splice(1,1);render()',env)
assert.match(els.grid.innerHTML,/No close shades/)
vm.runInContext('mode=false;render()',env)
assert.match(els.grid.innerHTML,/No close shades/)
vm.runInContext('reset()',env)
assert.equal((els.grid.innerHTML.match(/data-row=/g)||[]).length,2)
console.log('Passed light brown matching, purple exclusion, empty results and reset')
for(const dialog of [els.editor,els.back]){
 dialog.getBoundingClientRect=()=>({left:100,top:80,right:500,bottom:600})
 dialog.open=true;dialog.close=()=>dialog.open=false
 const point={target:dialog,isPrimary:true,pointerId:1,button:0,clientX:200,clientY:90}
 const outside={...point,clientX:45}
 dialog.onpointerdown(point);dialog.onclick(point);assert(dialog.open)
 dialog.onpointerdown(point);dialog.onclick(outside);assert(dialog.open)
 dialog.onpointerdown(outside);dialog.onclick(outside);assert(!dialog.open)
}
console.log('Passed backdrop dismissal and inside clicks for both dialogs')
const classify=vm.runInContext('colourFamily',env)
for(const [name,c] of Object.entries(vm.runInContext('families',env)))assert.equal(classify(c),name)
for(const c of ['#c59978','#784737','#432414'])assert.equal(classify(c),'Brown')
vm.runInContext("items[0].shades.push({c:'#432414',n:'Deep',f:'Matte'});family='Brown';mode=true;render()",env)
assert.match(els.grid.innerHTML,/#432414/)
assert(!els.grid.innerHTML.includes('#b482b3'))
vm.runInContext("family='Purple';render()",env)
assert.match(els.grid.innerHTML,/#b482b3/)
assert(!els.grid.innerHTML.includes('#432414'))
vm.runInContext("reset()",env)
assert.equal(vm.runInContext('family',env),'')
console.log('Passed colour family filters')
for(const [colour,expected] of Object.entries({
 '#ebd7b1':'Yellow','#88af90':'Green','#f9818b':'Pink',
 '#b482b3':'Purple','#b06987':'Pink','#8b7dc1':'Purple',
 '#ffe4b5':'Yellow','#d4af37':'Yellow','#ffff00':'Yellow',
 '#ffdab9':'Orange','#ffb347':'Orange','#ffa500':'Orange',
 '#0000ff':'Blue','#ff0000':'Red','#00ff00':'Green','#eeeeee':'Neutral'
}))assert.equal(classify(colour),expected,colour)
console.log('Passed palette and colour boundary checks')
vm.runInContext(`
items=[{...demo[0],shades:['#ebd7b1','#88af90','#f9818b','#b482b3','#b06987','#8b7dc1'].map((c,i)=>({n:'Pan '+(i+1),c,f:i===3?'Shimmer':'Matte'}))}]
mode=false;family='Purple';render()
`,env)
assert.equal((els.grid.innerHTML.match(/data-row=/g)||[]).length,1)
assert.match(els.grid.innerHTML,/2 matches.*Pan 4.*Pan 6/)
assert.equal((els.grid.innerHTML.match(/outline:2px solid white/g)||[]).length,2)
vm.runInContext("edit=(p,j,matches)=>globalThis.selected=matches",env)
els.grid.onclick({target:{closest:()=>({dataset:{row:0}})}})
assert.deepEqual([...env.selected],[3,5])
els.finish.selectedIndex=1;els.finish.value='Matte'
vm.runInContext('render()',env)
assert.match(els.grid.innerHTML,/Pan 6/)
assert.doesNotMatch(els.grid.innerHTML,/Pan 4/)
console.log('Passed multiple purple pans, editor selection and finish filter')
assert.match(els.grid.innerHTML,/1 match.*aria-label="Pan 6" style="--swatch:#8b7dc1"/)
assert.doesNotMatch(els.grid.innerHTML,/>Pan 6</)
els.finish.selectedIndex=0
vm.runInContext('render()',env)
assert.match(els.grid.innerHTML,/2 matches.*--swatch:#b482b3.*--swatch:#8b7dc1/)
assert.doesNotMatch(els.grid.innerHTML,/>Pan [46]</)
console.log('Passed consistent single and multiple match labels')
const detectPans=vm.runInContext('detectPans',env)
const pixels=new Uint8ClampedArray(350*250*4)
for(let y=0;y<250;y++)for(let x=0;x<350;x++){
 if(x%85>=15&&x%85<70&&y%80>=15&&y%80<70)pixels.set([180,120,90,255],4*(350*y+x))
}
const source={canvas:{width:350,height:250},getImageData:()=>({data:pixels})}
assert.equal(detectPans(source,null).length,12)
assert.equal(detectPans(source,{contains:x=>x>255}).length,9)
els.photo.width=350;els.photo.height=250
const gridPoints=vm.runInContext('gridPositions({x:42,y:42},{x:297,y:202},3,4)',env)
assert.equal(gridPoints.length,12)
assert.equal(gridPoints[11].x,297)
console.log('Passed automatic scanning, excluded area and grid layout')
const versionResponse=value=>({headers:{get:()=>value}})
let reloads=0
env.location.reload=()=>reloads++
env.document.querySelector=()=>({open:true})
const update=vm.runInContext('reloadIfChanged',env)
assert.equal(update(versionResponse('new')),false)
env.document.querySelector=()=>null
assert.equal(update(versionResponse('__PETAL_BUILD__')),false)
assert.equal(update(versionResponse('new')),true)
assert.equal(reloads,1)
console.log('Passed automatic reload and modal deferral')
vm.runInContext("items=['Blush','Lips','Blush','Eyes'].map((name,i)=>({...demo[i],brand:i===3?'Y':'X',series:i===1?'B':'A',name,place:'Drawer'}));$('brand').value='X';$('series').value='A'",env)
assert.equal(vm.runInContext("historyValues('name','lus').join()",env),'Blush')
assert.equal(vm.runInContext("historyValues('series').join()",env),'A,B')
assert.equal(vm.runInContext("historyValues('place').join()",env),'Drawer')
vm.runInContext(`
items=[{...demo[0],shades:['#432414','#c59978','#784737','#b482b3'].map((c,i)=>({n:'Pan '+(i+1),f:'Matte',c}))}]
mode=true;reset()
`,env)
assert.match(els.grid.innerHTML,/<h2>Brown<\/h2><b>3<\/b>.*data-row="1".*data-row="2".*data-row="0"/)
assert.match(els.grid.innerHTML,/<h2>Purple<\/h2><b>1<\/b>/)
vm.runInContext("target='#784737';render()",env)
assert.match(els.grid.innerHTML,/Closest matches.*Pan 3/)
vm.runInContext("reset();$('query').value='purple';render()",env)
assert.match(els.grid.innerHTML,/Pan 4/)
assert.doesNotMatch(els.grid.innerHTML,/Pan 1/)
console.log('Passed family sections, lightness ordering, original pan indices and custom search')
vm.runInContext("reset();family='Purple';render();$('filterToggle').onclick()",env)
assert.equal(els.filterPanel.hidden,true)
assert.equal(els.activeFilters.textContent,'Purple')
assert.equal(els.clearFilters.hidden,false)
assert.equal(vm.runInContext('family',env),'Purple')
els.clearFilters.onclick()
assert.equal(els.filterPanel.hidden,true)
assert.equal(els.clearFilters.hidden,true)
els.filterToggle.onclick()
assert.equal(els.filterPanel.hidden,false)
console.log('Passed search collapse, retained filters and compact reset')
vm.runInContext('mode=false;reset()',env)
const allStats=els.collectionStats.innerHTML
assert.match(allStats,/<b>4<\/b>shades/)
vm.runInContext("family='Purple';render()",env)
assert.equal(els.collectionStats.innerHTML,allStats)
assert.match(els.count.textContent,/1 shade$/)
console.log('Passed persistent collection totals and filtered results')
const categoryRules=vm.runInContext('({usesPans,propertyFor,unitLabel})',env)
assert.equal(categoryRules.usesPans('Lip','Lipstick'),false)
assert.equal(categoryRules.usesPans('Contour','Palette'),true)
assert.equal(categoryRules.propertyFor('Eyebrow','Gel').detail,'Hold')
assert.equal(categoryRules.propertyFor('Eyebrow','Pencil').detail,'Undertone')
assert.equal(categoryRules.unitLabel(0,1,false),'Shade')
vm.runInContext("reset();mode=false;items=[{name:'Garden',brand:'House',kind:'Fragrances',format:'Eau de Parfum',detail:'Floral',volume:'30',remaining:'0',heartNotes:'Jasmine',shades:[]}];$('query').value='jasmine';render()",env)
assert.match(els.grid.innerHTML,/Garden.*Floral.*30 ml.*0% left/)
vm.runInContext("mode=true;render()",env)
assert(!els.grid.innerHTML.includes('Garden'))
console.log('Passed fragrance note search and shade exclusion')
const glowEvents={},glowGrid={}
const pointerEvents={},media={matches:true,addEventListener(){}}
const ambient={style:{},classList:{add(){ambient.active=true},remove(){ambient.active=false}}}
const glowEnv=vm.createContext({matchMedia:()=>media,window:{addEventListener(k,fn){pointerEvents[k]=fn}},$:id=>id==='opalGlow'?ambient:glowGrid})
glowGrid.addEventListener=()=>{}
vm.runInContext(s.slice(s.indexOf("if(typeof matchMedia"),s.indexOf('function reset(){')),glowEnv)
const fakeCard={getBoundingClientRect:()=>({left:30,top:20}),clientLeft:1,clientTop:1,style:{setProperty:(k,v)=>glowEvents[k]=v},classList:{add:()=>glowEvents.active=true,remove:()=>glowEvents.active=false}}
const hover={pointerType:'mouse',target:{closest:()=>fakeCard},clientX:99,clientY:88}
glowGrid.onpointermove(hover)
assert.equal(glowEvents['--glow-x'],'68px')
assert.equal(glowEvents['--glow-y'],'67px')
assert(glowEvents.active)
glowGrid.onpointerleave()
glowGrid.onpointermove({...hover,pointerType:'touch'})
assert(!glowEvents.active)
console.log('Passed card glow tracking, mouse exit and touch exclusion')
const mouse={...hover,target:{closest:()=>null}}
pointerEvents.pointermove(mouse)
assert(ambient.active)
assert.equal(ambient.style.transform,'translate3d(99px,88px,0)')
pointerEvents.pointerout({relatedTarget:null})
assert(!ambient.active)
pointerEvents.pointermove({...mouse,pointerType:'touch'})
assert(!ambient.active)
media.matches=false
pointerEvents.pointermove(mouse)
assert(!ambient.active)
console.log('Passed background glow tracking, pointer exit, touch and motion preference checks')
for(const format of ['Powder','Palette',''])assert(categoryRules.usesPans('Eyebrow',format))
for(const format of ['Gel','Pencil','Pen'])assert(!categoryRules.usesPans('Eyebrow',format))
assert.equal(vm.runInContext("displayShade({kind:'Eyebrow',format:'Powder'},{n:'Shade'},0)",env),'Pan 1')
vm.runInContext("mode=false;items=[{...demo[0],shades:Array.from({length:21},(_,i)=>({n:'Pan '+(i+1),f:'Matte',c:i?'#432414':'#b482b3'}))},...items];reset()",env)
assert.equal((els.grid.innerHTML.match(/--swatch:/g)||[]).length,21)
assert.doesNotMatch(els.grid.innerHTML,/>21 matches</)
vm.runInContext("family='Purple';render()",env)
assert.equal((els.grid.innerHTML.match(/--swatch:/g)||[]).length,1)
vm.runInContext("reset()",env)
assert.equal((els.grid.innerHTML.match(/--swatch:/g)||[]).length,21)
console.log('Passed full palette, filtered swatches and reset')
vm.runInContext("items=[{...demo[0],name:'',colourLabel:'03'}];mode=false;reset()",env)
assert.match(els.grid.innerHTML,/<h3><span>Eyeshadow<\/span><span class=productCode>03/)
vm.runInContext("mode=true;render()",env)
assert.match(els.grid.innerHTML,/Eyeshadow .*03/)
assert.equal(vm.runInContext("items[0].name",env),'')
console.log('Passed optional name and category fallback')
assert.equal(vm.runInContext("categoryOptions.join(',')",env),'Blush,Contour,Eyebrow,Eyeliner,Eyeshadow,Foundation,Fragrances,Highlighter/Illuminator,Lip,Other')
assert.equal(vm.runInContext("finishes.join(',')",env),'Glitter,Gloss,Matte,Metallic,Satin,Shimmer,Unknown')
assert.equal(vm.runInContext("specs.Lip.values.join(',')",env),'Sheer,Medium,Full')
assert.equal(vm.runInContext("specs.Fragrances.values[0]",env),'Amber')
assert.equal(vm.runInContext("alphabetical(['A10','A2','A1']).join(',')",env),'A1,A2,A10')
assert.equal(vm.runInContext("kinds[0]",env),'Eyeshadow')
console.log('Passed dropdown order, natural sorting, scales and default category')

vm.runInContext("mode=false;render()",env)
const cardsBeforeGallery=els.grid.innerHTML
els.galleryToggle.onclick()
assert.equal(els.grid.className,'gallery')
assert.equal(els.grid.innerHTML,cardsBeforeGallery)
els.library.onclick()
assert.equal(els.grid.className,'shades')
const shadesBeforeCompact=els.grid.innerHTML
els.galleryToggle.onclick()
assert.equal(els.grid.className,'shades compact')
assert.equal(els.grid.innerHTML,shadesBeforeCompact)
els.collection.onclick()
assert.equal(els.grid.className,'gallery')
els.library.onclick()
assert.equal(els.grid.className,'shades compact')
els.galleryToggle.onclick()
assert.equal(els.grid.className,'shades')
els.collection.onclick()
assert.equal(els.grid.className,'gallery')
els.galleryToggle.onclick()
assert.equal(els.grid.className,'')
console.log('Passed photo grid toggle and shade library round trip')

vm.runInContext("edit=p=>globalThis.openedProduct=p;items=['Shade 10','Shade 2','Shade 1'].map((name,i)=>({...demo[i],name,series:['B','','A'][i],shades:demo[0].shades.slice(0,i+1)})); samples=false;reset()",env)
function sortProducts(key){
 els.sortOrder.value=key
 els.sortOrder.onchange()
 return [...els.grid.innerHTML.matchAll(/<h3><span>([^<]+)/g)].map(m=>m[1]).join(',')
}
assert.equal(sortProducts('name'),'Shade 1,Shade 2,Shade 10')
assert.equal(sortProducts('series'),'Shade 1,Shade 10,Shade 2')
assert.equal(sortProducts('most'),'Shade 1,Shade 2,Shade 10')
assert.equal(vm.runInContext('items[0].name',env),'Shade 10')
els.grid.onclick({target:{closest:()=>({dataset:{row:0}})}})
assert.equal(vm.runInContext('items.indexOf(openedProduct)',env),2)
els.library.onclick()
assert.equal(els.sortOrder.value,'')
sortProducts('dark')
els.collection.onclick()
assert.equal(els.sortOrder.value,'most')
assert.equal(sortProducts(''),'Shade 10,Shade 2,Shade 1')
console.log('Passed natural sorting, missing series, shade count, product identity and independent view orders')

const playgroundRun=code=>vm.runInContext(code,env)
const playClick=(dataset={},id='')=>els.studio.onclick({target:{closest:()=>({dataset,id})}})
playgroundRun("items=[...demo,{kind:'Fragrances',name:'Perfume',shades:[]}];samples=false")
const inventoryBefore=playgroundRun('JSON.stringify(items)')
els.playground.onclick()
assert(!els.studio.hidden&&els.browse.hidden)
assert(!els.lookKinds.innerHTML.includes('Fragrances'))
assert(els.lookKinds.innerHTML.includes('Contour'))
playClick({pick:'0'})
playClick({pick:'1'})
playClick({kind:'1'})
playClick({pick:'0'})
assert.equal(playgroundRun("look.map(x=>x.kind).join(',')"),'Eyeshadow,Eyeshadow,Blush')
playClick({kind:'0'})
playClick({pick:'2'})
assert.equal((els.lookStrip.innerHTML.match(/class=lookGroup /g)||[]).length,2)
assert.match(els.lookStrip.innerHTML,/Eyeshadow.*data-drop="0".*data-drop="1".*data-drop="3".*Blush.*data-drop="2"/)
playClick({drop:'3'})
assert.equal(playgroundRun("look.map(x=>x.kind).join(',')"),'Eyeshadow,Eyeshadow,Blush')
els.lookQuery.value='missing shade'
els.lookQuery.oninput()
assert.match(els.lookChoices.innerHTML,/No matching/)
playClick({drop:'1'})
assert.equal(playgroundRun('look.length'),2)
playClick({},'clearLook')
assert.equal(playgroundRun('look.length'),0)
playClick({},'undoLook')
els.collection.onclick()
assert(els.studio.hidden&&!els.browse.hidden)
els.playground.onclick()
assert.equal(playgroundRun('look.length'),2)
assert.equal(playgroundRun('JSON.stringify(items)'),inventoryBefore)
console.log('Passed Playground categories, mixing, search, removal, undo and inventory isolation')

playgroundRun("items=[{...demo[1],kind:'Foundation',format:'Liquid',detail:'Medium'}];look=[];playKind='Foundation';$('lookQuery').value='';render()")
playClick({pick:'0'})
assert.match(els.lookStrip.innerHTML,/Face.*Foundation/)
assert.equal(playgroundRun("usesPans('Foundation','Liquid')"),false)
assert.equal(playgroundRun("propertyFor('Foundation','Liquid').detail"),'Coverage')
els.collection.onclick()
playgroundRun("reset();$('category').selectedIndex=1;$('category').value='Foundation';render()")
assert.match(els.grid.innerHTML,/class=card/)
els.library.onclick()
assert.match(els.grid.innerHTML,/class="shadeTile"/)
console.log('Passed foundation in collection, shade library and Playground')

vm.runInContext(`
items=[{...demo[0],shades:['#ff0000','#c95e5e','#ec0000'].map((c,j)=>({c,n:'Pan '+(j+1),f:'Matte'}))}]
edit=(p,j)=>globalThis.clickedPan=j
sortKeys[1]=''; mode=true;reset()
`,env)
assert.match(els.sortOrder.innerHTML,/Similarity/)
assert.match(els.grid.innerHTML,/Red<\/h2>.*data-row="0".*data-row="2".*data-row="1"/)
els.grid.onclick({target:{closest:()=>({dataset:{row:2}})}})
assert.equal(env.clickedPan,2)
sortProducts('light')
assert.match(els.grid.innerHTML,/Pan 1.*Pan 2.*Pan 3/)
sortProducts('')
assert.match(els.grid.innerHTML,/Pan 1.*Pan 3.*Pan 2/)
const gap=vm.runInContext('shadeGap',env)
const lch=(hue,chroma=.1)=>({hue,chroma,lightness:.5})
assert(gap(lch(359),lch(1))<gap(lch(359),lch(350)))
assert.equal(gap(lch(0,0),lch(180,0)),0)
console.log('Passed OKLCH similarity, hue wrap, neutrals, manual order and pan identity')

assert.match(els.sortOrder.innerHTML,/Similarity \+ lightness/)
assert.match(els.sortOrder.innerHTML,/value="similar">Similarity</)
const gradient=vm.runInContext('orderGradient',env)
const ramp=[.74,.66,.63,.61,.52,.43,.36,.33,.26].map((lightness,i)=>({lightness,chroma:i%2?.21:.05,hue:10,index:i}))
gradient(ramp)
assert.equal(ramp[0].lightness,.74)
assert.equal(new Set(ramp.map(t=>t.index)).size,9)
for(const [i,tile] of ramp.entries()){
 for(const later of ramp.slice(i+1))assert(later.lightness-tile.lightness<=.05)
}
sortProducts('similar')
vm.runInContext("target='#ff0000';render()",env)
assert.equal(els.sortOrder.value,'')
assert.match(els.grid.innerHTML,/Closest matches.*Pan 1/)
console.log('Passed gradient bounds, shade retention and closest match override')

playgroundRun("look=playSources(demo)[0].shades.slice(0,3);drawLook()")
assert.match(els.lookStrip.innerHTML,/data-left="0" data-right="1"/)
const handle={setPointerCapture(){},dataset:{left:'0',right:'1'}}
els.lookStrip.querySelector=()=>({getBoundingClientRect:()=>({width:100})})
const press={target:{closest:()=>handle},pointerId:1,button:0,isPrimary:true,clientX:100}
els.lookStrip.onpointerdown(press)
els.lookStrip.onpointermove({...press,clientX:150})
els.lookStrip.onpointerup(press)
const amounts=()=>playgroundRun("look.map(amount).join(',')")
assert.equal(amounts(),'45,15,30')
playClick({},'evenLook')
assert.equal(amounts(),'30,30,30')
playClick({},'undoLook')
assert.equal(amounts(),'45,15,30')
els.lookStrip.onpointerdown(press)
els.lookStrip.onpointermove({...press,clientX:25})
els.lookStrip.onpointercancel(press)
assert.equal(amounts(),'45,15,30')
console.log('Passed shade resizing, equal widths, undo and cancelled drag')

vm.runInContext(`
items=[demo[0],{collection:'fashion',kind:'Shoes',name:'Slingbacks',brand:'Atelier',format:'Heels',detail:'Spring',size:'38',material:'Leather',shades:[],cover:'',openPhoto:''}]
samples=false;reset();$('fashionTab').onclick()
`,env)
assert.match(els.grid.innerHTML,/Slingbacks/)
assert.doesNotMatch(els.grid.innerHTML,/Rosewood/)
assert.equal(els.tones.hidden,true)
assert.equal(els.seasonFilter.hidden,false)
assert.doesNotMatch(els.sortOrder.innerHTML,/Most shades/)
els.seasonFilter.selectedIndex=2
els.seasonFilter.value='Winter'
els.seasonFilter.oninput()
assert.doesNotMatch(els.grid.innerHTML,/Slingbacks/)
els.seasonFilter.value='Spring'
els.query.value='leather'
els.query.oninput()
assert.match(els.grid.innerHTML,/Slingbacks/)
els.collection.onclick()
assert.match(els.grid.innerHTML,/Rosewood/)
assert.doesNotMatch(els.grid.innerHTML,/Slingbacks/)
assert.equal(els.seasonFilter.hidden,true)
els.library.onclick()
assert.doesNotMatch(els.grid.innerHTML,/Slingbacks/)
console.log('Passed Fashion separation, category controls, season filter and material search')

for(const feature of ['collection','library','playground']){
 els[feature].onclick()
 const draft=vm.runInContext('JSON.stringify(look)',env)
 els.fashionTab.onclick()
 assert.equal(els.beautyNav.hidden,true)
 assert.equal(els.studio.hidden,true)
 assert.equal(els.title.textContent,'My wardrobe')
 els.beautyTab.onclick()
 assert.equal(els.beautyNav.hidden,false)
 assert.equal(els[feature].className,'active')
 assert.equal(vm.runInContext('JSON.stringify(look)',env),draft)
}
console.log('Passed top-level switching, Beauty view restoration and draft retention')

const combos=playgroundRun(`
(()=>{
 const sources=playSources([...demo,{...demo[0],kind:'Fragrances',shades:[]},
  ...['Contour','Highlighter/Illuminator','Eyebrow','Foundation','Eyeliner'].map(kind=>({...demo[1],kind,shades:[{c:kind==='Foundation'?'#edcbaa':'#805f48',f:'Matte'}]}))])
 return aesthetics.map((_,i)=>createCombo(sources,i,[],()=>.5))
})()`)
for(const combo of combos){
 assert.equal(new Set(combo.map(x=>x.key)).size,combo.length)
 for(const k of ['Foundation','Contour','Highlighter/Illuminator','Eyebrow','Eyeliner','Lip'])assert.equal(combo.filter(x=>x.kind===k).length,1)
 assert([1,2].includes(combo.filter(x=>x.kind==='Blush').length))
 assert(!combo.some(x=>x.kind==='Fragrances'))
 assert(combo.filter(x=>x.kind==='Eyeshadow'&&x.role!=='wash').every(x=>x.weight<combo.find(y=>y.role==='wash').weight))
}
playgroundRun("playRows=playSources([demo[0],demo[1]]);changeLook(createCombo(playRows,0,[],()=>.5))")
assert.match(els.lookGuide.innerHTML,/No lip products saved/)
assert.match(els.lookGuide.innerHTML,/outer upper lashes/)
assert(!els.lookStrip.innerHTML.includes('Lips'))
const firstCombo=playgroundRun('JSON.stringify(look)')
playgroundRun('changeLook(createCombo(playRows,2,look,()=>.5))')
playClick({},'undoLook')
assert.equal(playgroundRun('JSON.stringify(look)'),firstCombo)
assert.equal(playgroundRun('createCombo([],0).length'),0)
assert.equal(playgroundRun('createCombo(playSources([{...demo[0],shades:demo[0].shades.slice(0,1)}]),0).length'),1)
assert.deepEqual(Array.from(combos,x=>x[0].style),['Goth','Y2K','Bold','Natural','Soft glam','Coquette'])
const lids=combos.map(xs=>xs.find(x=>x.role==='wash'))
assert(lids[0].lightness<lids[1].lightness)
assert(lids[1].shine)
assert(lids[2].chroma>lids[3].chroma)
assert.equal(combos[3].filter(x=>x.kind==='Eyeshadow').length,2)
const reroll=playgroundRun("createCombo(playSources(demo),0,[],()=>.5)")
env.firstRoll=reroll
assert.notEqual(playgroundRun("createCombo(playSources(demo),0,firstRoll,()=>.5)[0].key"),reroll[0].key)
console.log('Passed six styles, category counts, missing products, guide, weights, undo and sparse inventory')

const layered=playgroundRun(`(()=>{
 const sources=playSources(Object.entries({
  Eyebrow:['#806d60','#665348'],Contour:['#947967','#785e50'],
  Blush:['#f4a8ac','#cf8388'],Eyeshadow:['#e1ceb5','#b5957e','#806059','#563633','#342324']
 }).map(([kind,colours])=>({...demo[0],kind,shades:colours.map(c=>({c,f:'Matte'}))})))
 return aesthetics.map((theme,i)=>[0,.99].map(r=>createCombo(sources,i,[],()=>r)))
})()`)
for(const [i,rolls] of layered.entries()){
 for(const combo of rolls){
  assert.equal(new Set(combo.map(x=>x.key)).size,combo.length)
  assert(combo.every(x=>x.weight>=1))
  for(const [kind,role] of [['Eyebrow','tail'],['Contour','hollow'],['Blush','pop']]){
   const xs=combo.filter(x=>x.kind===kind)
   if(kind==='Contour'&&[1,3,5].includes(i)){assert.equal(xs.length,1);continue}
   assert.equal(xs.length,2,kind+' '+i)
   assert.equal(xs[1].role,role)
   assert(xs[0].lightness>xs[1].lightness)
   assert(xs[0].weight>xs[1].weight)
  }
  const shadows=combo.filter(x=>x.kind==='Eyeshadow')
  assert(shadows.length>=1&&shadows.length<=[4,3,4,2,4,3][i])
  assert(Math.abs(shadows.reduce((n,x)=>n+x.weight,0)-[90,91,90,91,91,91][i])<.001)
 }
}
assert.deepEqual(Array.from(layered[3],xs=>xs.filter(x=>x.kind==='Eyeshadow').length),[1,2])
env.layeredLook=layered[4][1]
playgroundRun('changeLook(layeredLook)')
assert.match(els.lookGuide.innerHTML,/Brow tail/)
assert.match(els.lookGuide.innerHTML,/Contour depth/)
assert.match(els.lookGuide.innerHTML,/Blush accent/)
console.log('Passed layered looks, placement, coverage and variable shadow counts')