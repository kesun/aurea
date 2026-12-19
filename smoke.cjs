const vm=require('vm'),{s,load}=require('./scripts/harness.cjs')
const els={},el=()=>({value:'',children:[],setAttribute(){},getContext(){},replaceChildren(){},reset(){},showModal(){},classList:{toggle(){}}})
const env=vm.createContext({location:{protocol:'http:'},document:{addEventListener(){},getElementById:id=>els[id]??=el(),createElement:el,querySelectorAll:()=>[]},console})
load(env)
vm.runInContext(`const demo=[
['Muse','Rosewood',0,'f3cfb2 d99085 a66560 723a49 c08d76 eab3a3 97555a 542d39'],
['Petite','Peach Veil',1,'e58571'],
['Maison Elle','Fig Jam',2,'913a51'],
['Forma','Olive Dusk',0,'ead7ad b5a564 797844 424530 dba777 936c3b 745346 423431'],
['Velour','Tea Rose',2,'ba6863'],
['Muse','Moonstone',0,'e8dcdf c4a9bd 927797 443349 dec6af af8582 725a69 39323e'],
['Forma','Berry Cloud',1,'b95370'],
['Petite','Honey Glow',0,'fbd4ad e7ae64 ab633e 693831']
].map(([brand,name,k,c],i)=>({brand,name,kind:kinds[k],place:'Drawer '+(i%3+1),shades:c.split(' ').map((v,j)=>({c:'#'+v,n:k?'Shade 1':'Row '+(1+Math.floor(j/4))+' · '+(j%4+1),f:k===2?'Satin':j%3===1?'Shimmer':'Matte'}))}))
items=demo.slice();revision=0;render()`,env)
vm.runInContext("console.log($('count').textContent);switchView('library');console.log($('count').textContent);$('query').value='olive';render();console.log($('count').textContent);$('add').onclick()",env)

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
assert(!validReference('#669cb8'))
assert(validReference('#9ca7a6'))
assert(!validReference('#4499dc'))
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
useNavigation.setState({beautyView:'collection'})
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
vm.runInContext("switchView('library')",env)
assert.equal((els.grid.innerHTML.match(/data-row=/g)||[]).length,8)
vm.runInContext("$('brandFilter').value='other';render()",env)
assert.equal(els.seriesFilter.value,'')
vm.runInContext("reset()",env)
assert.equal(els.brandFilter.value,'')
console.log('Passed combined brand and series filters, shade view and reset')
vm.runInContext(`
const second='#c59978'
items=[['#b482b3','#8b7dc1'],['#b482b3','#c99c79',second],['#ebd7b1','#88af90','#f9818b','#b06987']].map((colours,i)=>({...demo[i],shades:colours.map((c,j)=>({c,n:'Pan '+j,f:'Matte'}))}))
reset();useNavigation.setState({beautyView:'collection'});target=second;render()
`,env)
assert.equal((els.grid.innerHTML.match(/data-row=/g)||[]).length,1)
assert.match(els.grid.innerHTML,/--swatch:#c59978/)
vm.runInContext("useNavigation.setState({beautyView:'library'});render()",env)
assert.equal((els.grid.innerHTML.match(/data-row=/g)||[]).length,2)
assert(!els.grid.innerHTML.includes('#b482b3'))
vm.runInContext('items.splice(1,1);render()',env)
assert.match(els.grid.innerHTML,/No close shades/)
vm.runInContext("useNavigation.setState({beautyView:'collection'});render()",env)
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
vm.runInContext("items[0].shades.push({c:'#432414',n:'Deep',f:'Matte'});family='Brown';useNavigation.setState({beautyView:'library'});render()",env)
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
useNavigation.setState({beautyView:'collection'});family='Purple';render()
`,env)
assert.equal((els.grid.innerHTML.match(/data-row=/g)||[]).length,1)
assert.match(els.grid.innerHTML,/2 matches.*--swatch:#b482b3.*--swatch:#8b7dc1/)
assert.equal((els.grid.innerHTML.match(/outline:2px solid white/g)||[]).length,2)
vm.runInContext("edit=(p,j,matches)=>globalThis.selected=matches",env)
els.grid.onclick({target:{closest:()=>({dataset:{row:0}})}})
assert.deepEqual([...env.selected],[3,5])
els.finish.selectedIndex=1;els.finish.value='Matte'
vm.runInContext('render()',env)
assert.match(els.grid.innerHTML,/--swatch:#8b7dc1/)
assert.doesNotMatch(els.grid.innerHTML,/--swatch:#b482b3/)
console.log('Passed multiple purple pans, editor selection and finish filter')
assert.match(els.grid.innerHTML,/1 match.*aria-label="Purple #8b7dc1" style="--swatch:#8b7dc1"/)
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
assert.equal(update(versionResponse('__AUREA_BUILD__')),false)
assert.equal(update(versionResponse('new')),true)
assert.equal(reloads,1)
console.log('Passed automatic reload and modal deferral')
vm.runInContext("items=['Blush','Lips','Blush','Eyes'].map((name,i)=>({...demo[i],brand:i===3?'Y':'X',series:i===1?'B':'A',name,place:'Drawer'}));$('brand').value='X';$('series').value='A'",env)
assert.equal(vm.runInContext("historyValues('name','lus').join()",env),'Blush')
assert.equal(vm.runInContext("historyValues('series').join()",env),'A,B')
assert.equal(vm.runInContext("historyValues('place').join()",env),'Drawer')
vm.runInContext(`
items=[{...demo[0],shades:['#432414','#c59978','#784737','#b482b3'].map((c,i)=>({n:'Pan '+(i+1),f:'Matte',c}))}]
useNavigation.setState({beautyView:'library'});reset()
`,env)
assert.match(els.grid.innerHTML,/<h2>Brown<\/h2><b>3<\/b>.*data-row="1".*data-row="2".*data-row="0"/)
assert.match(els.grid.innerHTML,/<h2>Purple<\/h2><b>1<\/b>/)
vm.runInContext("target='#784737';render()",env)
assert.match(els.grid.innerHTML,/Closest matches.*--paint:#784737/)
vm.runInContext("reset();$('query').value='purple';render()",env)
assert.match(els.grid.innerHTML,/--paint:#b482b3/)
assert.doesNotMatch(els.grid.innerHTML,/--paint:#432414/)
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
vm.runInContext("useNavigation.setState({beautyView:'collection'});reset()",env)
const allStats=els.collectionStats.innerHTML
assert.match(allStats,/<b>4<\/b>shades/)
vm.runInContext("family='Purple';render()",env)
assert.equal(els.collectionStats.innerHTML,allStats)
assert.match(els.count.textContent,/1 shade$/)
{
 vm.runInContext("useNavigation.setState({beautyView:'library'});render()",env)
 vm.runInContext("useNavigation.setState({beautyView:'collection'});render()",env)
}
console.log('Passed persistent collection totals and filtered results')
const categoryRules=vm.runInContext('({usesPans,propertyFor,unitLabel})',env)
assert.equal(categoryRules.usesPans('Lip','Lipstick'),false)
assert.equal(categoryRules.usesPans('Contour','Palette'),true)
assert.equal(categoryRules.propertyFor('Eyebrow','Gel').detail,'Hold')
assert.equal(categoryRules.propertyFor('Eyebrow','Pencil').detail,'Undertone')
assert.equal(categoryRules.unitLabel(0,1,false),'Shade')
vm.runInContext("reset();useNavigation.setState({beautyView:'collection'});items=[{name:'Garden',brand:'House',kind:'Fragrances',format:'Eau de Parfum',detail:'Floral',volume:'30',remaining:'0',heartNotes:'Jasmine',shades:[]}];$('query').value='jasmine';render()",env)
assert.match(els.grid.innerHTML,/Garden.*Floral.*30 ml.*0% left/)
vm.runInContext("useNavigation.setState({beautyView:'library'});render()",env)
assert(!els.grid.innerHTML.includes('Garden'))
console.log('Passed fragrance note search and shade exclusion')
const glowEvents={},glowGrid={}
const pointerEvents={},media={matches:true,addEventListener(){}}
const ambient={style:{},classList:{add(){ambient.active=true},remove(){ambient.active=false}}}
const glowEnv=vm.createContext({signal:undefined,matchMedia:()=>media,window:{addEventListener(k,fn){pointerEvents[k]=fn}},$:id=>id==='opalGlow'?ambient:glowGrid})
glowGrid.addEventListener=()=>{}
vm.runInContext(s.slice(s.indexOf("if (typeof matchMedia"),s.indexOf("$('tones').innerHTML =",s.indexOf('if (typeof matchMedia'))),glowEnv)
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
vm.runInContext("useNavigation.setState({beautyView:'collection'});items=[{...demo[0],shades:Array.from({length:21},(_,i)=>({n:'Pan '+(i+1),f:'Matte',c:i?'#432414':'#b482b3'}))},...items];reset()",env)
assert.equal((els.grid.innerHTML.match(/--swatch:/g)||[]).length,21)
assert.doesNotMatch(els.grid.innerHTML,/>21 matches</)
vm.runInContext("family='Purple';render()",env)
assert.equal((els.grid.innerHTML.match(/--swatch:/g)||[]).length,1)
vm.runInContext("reset()",env)
assert.equal((els.grid.innerHTML.match(/--swatch:/g)||[]).length,21)
console.log('Passed full palette, filtered swatches and reset')
vm.runInContext("items=[{...demo[0],name:'',colourLabel:'03'}];useNavigation.setState({beautyView:'collection'});reset()",env)
assert.match(els.grid.innerHTML,/<h3><span>Eyeshadow<\/span><span class=productCode>03/)
vm.runInContext("useNavigation.setState({beautyView:'library'});render()",env)
assert.match(els.grid.innerHTML,/Eyeshadow .*03/)
assert.equal(vm.runInContext("items[0].name",env),'')
console.log('Passed optional name and category fallback')
assert.equal(vm.runInContext("categoryOptions.join(',')",env),'Aegyo sal,Blush,Concealer,Contour,Eyebrow,Eyeliner,Eyeshadow,Face primer,Foundation,Fragrances,Highlighter/Illuminator,Lip,Mascara,Setting & Finishing,Other')
assert.equal(vm.runInContext("finishes.join(',')",env),'Glitter,Gloss,Matte,Metallic,Multichrome,Pearlescent,Satin,Shimmer,Unknown')
assert.equal(vm.runInContext("specs.Lip.values.join(',')",env),'Sheer,Medium,Full')
assert.equal(vm.runInContext("specs.Fragrances.values[0]",env),'Amber')
assert.equal(vm.runInContext("alphabetical(['A10','A2','A1']).join(',')",env),'A1,A2,A10')
assert.equal(vm.runInContext("kinds[0]",env),'Eyeshadow')
console.log('Passed dropdown order, natural sorting, scales and default category')

vm.runInContext("useNavigation.setState({beautyView:'collection'});render()",env)
const cardsBeforeGallery=els.grid.innerHTML
els.galleryToggle.onclick()
assert.equal(els.grid.className,'gallery')
assert.equal(els.grid.innerHTML,cardsBeforeGallery)
env.switchView('library')
assert.equal(els.grid.className,'shades')
const shadesBeforeCompact=els.grid.innerHTML
els.galleryToggle.onclick()
assert.equal(els.grid.className,'shades compact')
assert.equal(els.grid.innerHTML,shadesBeforeCompact)
env.switchView('collection')
assert.equal(els.grid.className,'gallery')
env.switchView('library')
assert.equal(els.grid.className,'shades compact')
els.galleryToggle.onclick()
assert.equal(els.grid.className,'shades')
env.switchView('collection')
assert.equal(els.grid.className,'gallery')
els.galleryToggle.onclick()
assert.equal(els.grid.className,'')
console.log('Passed photo grid toggle and shade library round trip')

vm.runInContext("edit=p=>globalThis.openedProduct=p;items=['Shade 10','Shade 2','Shade 1'].map((name,i)=>({...demo[i],name,series:['B','','A'][i],shades:demo[0].shades.slice(0,i+1)})); reset()",env)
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
env.switchView('library')
assert.equal(els.sortOrder.value,'')
sortProducts('dark')
env.switchView('collection')
assert.equal(els.sortOrder.value,'most')
assert.equal(sortProducts(''),'Shade 10,Shade 2,Shade 1')
console.log('Passed natural sorting, missing series, shade count, product identity and independent view orders')

const playgroundRun=code=>vm.runInContext(code,env)
const playClick=(dataset={},id='')=>els.studio.onclick({target:{closest:()=>({dataset,id})}})
playgroundRun("items=[...demo,{kind:'Fragrances',name:'Perfume',shades:[]}];")
const inventoryBefore=playgroundRun('JSON.stringify(items)')
env.switchView('playground')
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
env.switchView('collection')
env.switchView('playground')
assert.equal(playgroundRun('look.length'),2)
assert.equal(playgroundRun('JSON.stringify(items)'),inventoryBefore)
console.log('Passed Playground categories, mixing, search, removal, undo and inventory isolation')

playgroundRun("items=[{...demo[1],kind:'Foundation',format:'Liquid',detail:'Medium'}];look=[];playKind='Foundation';$('lookQuery').value='';render()")
playClick({pick:'0'})
assert.match(els.lookStrip.innerHTML,/Face.*Foundation/)
assert.equal(playgroundRun("usesPans('Foundation','Liquid')"),false)
assert.equal(playgroundRun("propertyFor('Foundation','Liquid').detail"),'Coverage')
env.switchView('collection')
playgroundRun("reset();$('category').selectedIndex=1;$('category').value='Foundation';render()")
assert.match(els.grid.innerHTML,/class="card"/)
env.switchView('library')
assert.match(els.grid.innerHTML,/class="shadeTile"/)
console.log('Passed foundation in collection, shade library and Playground')

vm.runInContext(`
items=[{...demo[0],shades:['#ff0000','#c95e5e','#ec0000'].map((c,j)=>({c,n:'Pan '+(j+1),f:'Matte'}))}]
edit=(p,j)=>globalThis.clickedPan=j
sortKeys[1]=''; useNavigation.setState({beautyView:'library'});reset()
`,env)
assert.match(els.sortOrder.innerHTML,/Similarity/)
assert.match(els.grid.innerHTML,/Red<\/h2>.*data-row="0".*data-row="2".*data-row="1"/)
els.grid.onclick({target:{closest:()=>({dataset:{row:2}})}})
assert.equal(env.clickedPan,2)
sortProducts('light')
assert.match(els.grid.innerHTML,/#ff0000.*#c95e5e.*#ec0000/)
sortProducts('')
assert.match(els.grid.innerHTML,/#ff0000.*#ec0000.*#c95e5e/)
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
assert.match(els.grid.innerHTML,/Closest matches.*--paint:#ff0000/)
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
reset();switchView('wardrobe')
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
env.switchView('collection')
assert.match(els.grid.innerHTML,/Rosewood/)
assert.doesNotMatch(els.grid.innerHTML,/Slingbacks/)
assert.equal(els.seasonFilter.hidden,true)
env.switchView('library')
assert.doesNotMatch(els.grid.innerHTML,/Slingbacks/)
console.log('Passed Fashion separation, category controls, season filter and material search')

for(const feature of ['collection','library','playground']){
 env.switchView(feature)
 const draft=vm.runInContext('JSON.stringify(look)',env)
 env.switchView('wardrobe')
 env.switchView(env.useNavigation.getState().beautyView)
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
  Blush:['#f4a8ac','#cf8388'],Eyeshadow:['#fff3e1','#e1ceb5','#b5957e','#806059','#563633','#342324']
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
  assert(shadows.length>=1&&shadows.length<=[6,5,7,3,6,5][i])
  assert(Math.abs(shadows.reduce((n,x)=>n+x.weight,0)-[90,91,90,91,91,91][i])<.001)
 }
}
assert.deepEqual(Array.from(layered[3],xs=>xs.filter(x=>x.kind==='Eyeshadow').length),[1,3])
env.layeredLook=layered[4][1]
playgroundRun('changeLook(layeredLook)')
assert.match(els.lookGuide.innerHTML,/Brow tail/)
assert.match(els.lookGuide.innerHTML,/Contour depth/)
assert.match(els.lookGuide.innerHTML,/Blush accent/)
console.log('Passed layered looks, placement, coverage and variable shadow counts')
const richLooks=playgroundRun(`(()=>{
 const shades=['#18111c','#362237','#543343','#705566','#906b76','#ae938a','#cab5a9','#e1cfc4','#fff4ef','#aa2277','#294acd','#7d51cb','#eeaece','#e6e5fc','#fff9d1'].map((c,i)=>({c,f:i>=12?'Shimmer':'Matte'}))
 const sources=playSources([{...demo[0],shades}])
 return aesthetics.map((_,i)=>createCombo(sources,i,[],()=>.999))
})()`)
assert.deepEqual(Array.from(richLooks,x=>x.length),[6,5,7,3,6,5])
for(const shades of richLooks){
 assert.equal(new Set(shades.map(x=>x.role)).size,shades.length)
 assert.equal(new Set(shades.map(x=>x.c)).size,shades.length)
}
console.log('Passed expanded eyeshadow ranges and unique placements')
playgroundRun("switchView('collection');reset();items=[{kind:settingKind,brand:'Mist',format:'Setting spray',detail:'Dewy',shades:[]},{kind:settingKind,brand:'Veil',format:'Pressed powder',detail:'Natural',shades:[{c:'#dec4af',f:'Natural'}]}];render()")
assert.match(els.grid.innerHTML,/Setting spray.*Dewy/)
assert.equal(playgroundRun("usesPans(settingKind,'Pressed powder')"),false)
playgroundRun("$('finish').selectedIndex=1;$('finish').value='Dewy';render()")
assert.match(els.grid.innerHTML,/Mist/)
assert.doesNotMatch(els.grid.innerHTML,/Veil/)
playgroundRun("reset();switchView('library')")
assert.match(els.grid.innerHTML,/Veil/)
assert.doesNotMatch(els.grid.innerHTML,/Mist/)
console.log('Passed Setting & Finishing optional colours, filtering and shade library')

const browTest=playgroundRun(`(()=>{
 const product=(colours,kind='Eyebrow')=>({...demo[0],kind,format:'Palette',shades:colours.map(c=>({c,f:'Matte'}))})
 const pair=(sources,style)=>createCombo(playSources(sources),style,[],()=>.999).filter(x=>x.kind==='Eyebrow')
 const split=[product(['#342322','#bf9f88']),product(['#684938','#eee8df'])]
 const tonal=product(['#362a28','#584645','#836860','#a48c80','#bba79b'])
 const warmCool=product(['#917665','#73574a','#867586','#675767'])
 return {
  pairs:aesthetics.map((_,i)=>pair(split,i)),
  dark:pair([tonal],0),soft:pair([tonal],5),
  warm:pair([warmCool,product(['#dd9955'],'Eyeshadow')],4),
  cool:pair([warmCool,product(['#aa77de'],'Eyeshadow')],4),
  single:pair([product(['#765644'])],3)
 }
})()`)
for(const pair of browTest.pairs){
 assert.equal(pair.length,2)
 assert.equal(JSON.parse(pair[0].key)[1],JSON.parse(pair[1].key)[1])
 assert.notEqual(pair[0].c,pair[1].c)
 assert(pair[0].lightness>pair[1].lightness)
 assert.equal(pair[0].weight+pair[1].weight,pair[0].style==='Goth'?7:5)
}
assert(browTest.dark[0].lightness<browTest.soft[0].lightness)
assert.notEqual(browTest.warm[0].c,browTest.cool[0].c)
assert.equal(browTest.single.length,1)
console.log('Passed same-palette brow pairs, style depth, lid undertones and single shades')
const sampling=playgroundRun(`(()=>{
 const make=(kind,brand,colours,format='Palette')=>({kind,brand,format,shades:colours.map(c=>({c,f:'Matte'}))})
 const palette=make('Eyebrow','Brow',['#896454','#674536'])
 const list=playSources([palette,palette,...Array.from({length:20},(_,i)=>make('Blush','Brand '+i,['#db8789'])),
  make('Foundation','Base',['#dfbbaa']),make('Foundation','Other base',['#eddccd']),
  make('Contour','Sculpt',['#a27d67','#ae8b77','#fffafa']),make(settingKind,'Mist',[],'Setting spray')])
 let seed=42,prior=[],repeats=0
 const brands=new Set(),contours=new Set()
 for(let i=0;i<200;i++){
  const next=createCombo(list,3,prior,()=>((seed=1664525*seed+1013904223>>>0)/4294967296))
  const brow=next.filter(x=>x.kind==='Eyebrow')
  if(brow.length!==2||JSON.parse(brow[0].key)[1]!==JSON.parse(brow[1].key)[1])throw Error('Mixed brow palettes')
  if(prior.some(x=>x.key===brow[0].key))repeats++
  brands.add(next.find(x=>x.kind==='Blush').name)
  contours.add(next.find(x=>x.kind==='Contour').c)
  if(!next[0].clearFinish||next.some(x=>x.kind===settingKind))throw Error('Clear setting spray needs guide only')
  if(next.find(x=>x.kind==='Foundation').c!=='#dfbbaa')throw Error('Foundation changed')
  prior=next
 }
 return [brands.size,contours.size,repeats]
})()`)
assert.equal(sampling[0],20)
assert.equal(sampling[1],2)
assert(sampling[2]<25)
console.log('Passed collection-wide rerolls, brow variety, stable base and clear finishing suggestions')
playgroundRun("switchView('collection');reset();items=[{...demo[1],kind:'Concealer',format:'Palette',detail:'Medium',shades:[{c:'#825438',f:'Matte'},{c:'#ddbba5',f:'Satin'}]}];render()")
assert.match(els.grid.innerHTML,/Peach Veil/)
assert(playgroundRun("usesPans('Concealer','Palette')&&!usesPans('Concealer','Liquid')"))
assert.equal(playgroundRun("propertyFor('Concealer','Stick').detail"),'Coverage')
playgroundRun("switchView('library')")
assert.match(els.grid.innerHTML,/shadeTile/)
playgroundRun("switchView('playground');changeLook(createCombo(playSources([...items,{...demo[1],kind:'Foundation',shades:[{c:'#ddbaa3',f:'Satin'}]}]),3))")
assert.equal(playgroundRun("look.find(x=>x.kind==='Concealer').c"),'#ddbba5')
assert.match(els.lookStrip.innerHTML,/Face.*Concealer/)
assert.match(els.lookGuide.innerHTML,/Conceal/)
console.log('Passed Concealer formats, palette, shade library and base matching')

const browRoutine=playgroundRun(`(()=>{
 const make=(format,...colours)=>({kind:'Eyebrow',brand:'Studio',format,detail:'Light',shades:colours.map(c=>({c,f:'Matte'}))})
 const pencil=make('Pencil','#856452'),powder=make('Powder palette','#987869','#725445')
 const gel=make('Tinted gel','#826655'),clear=make('Clear gel')
 const roll=(ps,i=4,r=.35)=>createCombo(playSources(ps),i,[],()=>r)
 return {
  pencil:roll([pencil,gel]),powder:roll([powder,gel]),clear:roll([pencil,clear]),
  dark:roll([pencil,make('Tinted gel','#231006')],5),
  cool:roll([pencil,make('Brow mascara','#596ba8')]),
  solo:roll([powder,gel],3,.01),skip:roll([pencil,gel],2,.99),
  old:roll([make('Palette','#987869','#725445'),make('Gel','#826655')])
 }
})()`)
for(const key of ['powder','old','pencil']){
 const xs=browRoutine[key]
 assert.equal(xs.length,key==='pencil'?2:3)
 assert.equal(xs.at(-1).role,'browStyle')
 assert.equal(xs.reduce((n,x)=>n+x.weight,0),5)
}
for(const key of ['dark','cool','skip','clear'])assert.equal(browRoutine[key].length,1)
assert.equal(browRoutine.solo.length,1)
assert.equal(browRoutine.solo[0].role,'browStyle')
env.clearRoutine=browRoutine.clear
playgroundRun('changeLook(clearRoutine)')
assert.match(els.lookGuide.innerHTML,/Clear gel/)
assert.match(els.lookGuide.innerHTML,/Brow styling/)
assert.equal(playgroundRun("propertyFor('Eyebrow','Tinted gel').detail"),'Hold')
assert.equal(playgroundRun("propertyFor('Eyebrow','Powder palette').detail"),'Undertone')
console.log('Passed brow definition, styling, colour compatibility, legacy gels and optional clear gel')
for(const compact of [false,true]){
 playgroundRun("items=[{...demo[0],shades:['Shimmer','Metallic','Glitter','Multichrome','Pearlescent','Matte'].map((f,i)=>({f,c:['#f6e5cf','#ce877c','#36273c','#8667ae','#eeddda','#98123a'][i]}))}];switchView('library');galleryViews[1]="+compact+";render()")
 assert.equal(els.grid.className.includes('compact'),compact)
 for(const finish of ['Shimmer','Metallic','Glitter','Multichrome','Pearlescent'])assert(els.grid.innerHTML.includes('href="#finish'+finish+'"'))
 assert.equal(els.grid.innerHTML.match(/class="finishIcon"/g).length,5)
}
playgroundRun("switchView('playground');changeLook(playSources(items)[0].shades)")
for(const finish of ['Shimmer','Metallic','Glitter','Multichrome','Pearlescent'])assert(els.lookStrip.innerHTML.includes('href="#finish'+finish+'"'))
console.log('Passed five SVG finish symbols in both shade grids and My look')
const lashTest=playgroundRun(`(()=>{
 const make=(format,c,detail='')=>({kind:'Mascara',brand:'Studio',format,detail,shades:c?[{c,f:'Matte'}]:[]})
 const base=make(lashCurl,null,'Curl hold'),main=make('Regular mascara','#211411','Volumising'),top=make(lashTop,null,'Waterproofing')
 const roll=ps=>createCombo(playSources(ps),0,[],()=>.5)
 items=[base,main,top,make(lashMulti,'#211411')]
 playKind='Mascara';look=[];switchView('playground')
 return {routine:roll([base,main,top]),noMain:roll([base,top]),tubing:roll([base,make('Tubing mascara','#241414'),top]),
  multi:roll([items[3]]),waterproof:roll([make('Waterproof mascara','#241414'),top])}
})()`)
assert.deepEqual(Array.from(lashTest.routine,x=>x.role),['lashBase','lashes','lashTop'])
assert.equal(lashTest.noMain.length,0)
assert.equal(lashTest.multi.length,1)
assert.equal(lashTest.tubing.length,2)
assert.equal(lashTest.waterproof.length,1)
env.lashRoutine=lashTest.routine
playgroundRun('changeLook(lashRoutine)')
assert.match(els.lookGuide.innerHTML,/Lash base.*Mascara.*Lash top coat/)
assert.equal((els.lookStrip.innerHTML.match(/data-drop=/g)||[]).length,1)
assert.match(els.lookStrip.innerHTML,/Eyes.*Mascara/)
playgroundRun('changeLook([])')
els.lookStrip.querySelector=()=>null
for(const pick of [2,1,0])playClick({pick:String(pick)})
assert.equal(playgroundRun("look.map(x=>x.role).join(',')"),'lashBase,lashes,lashTop')
playClick({pick:'3'})
playClick({pick:'5'})
assert.equal(playgroundRun("look.filter(x=>x.format===lashMulti).length"),1)
console.log('Passed mascara roles, clear layers, manual order, multi-use and missing products')
playgroundRun(`items=[{...demo[0],openPhoto:'/photo/front',extraPhotos:[{src:'/photo/second'}],shades:[{c:'#883344',f:'Matte',tier:1,point:[123,150],area:.1},{c:'#abcdef',f:'Matte'}]}];switchView('playground');changeLook([{...playRows[0].shades[0],style:'Goth',role:'wash'}])`)
assert.match(els.lookGuide.innerHTML,/data-photo="0"/)
assert.match(els.lookList.innerHTML,/data-photo="0"/)
assert.equal(playgroundRun("photoFor(look[0]).photo.src"),'/photo/second')
assert.equal(playgroundRun("photoFor(look[0]).shade.point.join(',')"),'123,150')
assert(!playgroundRun("JSON.stringify(look).includes('/photo/')"))
assert.doesNotMatch(els.prepGroups.innerHTML,/data-prep=/)
playgroundRun("items[0].cover='/photo/outer';render()")
assert.match(els.prepGroups.innerHTML,/data-prep="0"/)
assert.equal(playgroundRun(`(()=>{
 const original=openProductPhoto
 try{
  openProductPhoto=source=>source.photo.src
  return $('prepGroups').onclick({target:{closest:()=>({dataset:{prep:'0'}})}})
 }finally{openProductPhoto=original}
})()`),'/photo/outer')
assert.equal(playgroundRun("photoFor(look[0]).photo.src"),'/photo/second')
playgroundRun("items[0].cover=''")
playgroundRun("items[0].extraPhotos=[];render()")
assert.doesNotMatch(els.lookList.innerHTML,/data-photo=/)
console.log('Passed shade photo links, tier selection and missing photos')
playgroundRun("items[0].shades.pop();items[0].cover='/photo/case';render()")
assert.equal(playgroundRun("photoFor(look[0]).photo.src"),'/photo/case')
assert.equal(playgroundRun("photoFor(look[0]).shade"),undefined)
assert.match(els.lookGuide.innerHTML,/View exterior photo/)
playgroundRun("items=[{kind:'Mascara',format:'Clear mascara',cover:'/photo/tube',shades:[]}];render();changeLook(createCombo(playRows,3))")
assert.equal(playgroundRun("photoFor(look[0]).photo.src"),'/photo/tube')
assert.match(els.lookList.innerHTML,/clearChip/)
console.log('Passed single-shade and clear exterior photos')

const underEye=playgroundRun(`(()=>{
 const palette={brand:'Eye',kind:'Aegyo sal',format:'Palette',detail:'Highlight & shadow',shades:[{n:'Pan 1',c:'#917767',f:'Matte'},{n:'Pan 2',c:'#f3d9ca',f:'Matte'},{n:'Pan 3',c:'#ffe7df',f:'Shimmer'}]}
 const liner=c=>({brand:'Gel',kind:'Eyeliner',format:'Gel liner',shades:[{c,f:'Matte'}]})
 const roll=(products,style)=>createCombo(playSources(products),style,[],()=>.5)
 items=[palette,liner('#fff3df'),liner('#281217')];playKind='Aegyo sal';renderPlayground()
 const full=roll([palette],5);changeLook(full)
 return {full,natural:roll([palette],3),liners:roll(items.slice(1),4),options:pickOptions.length}
})()`)
assert.equal(underEye.options,4)
assert.equal(underEye.full.length,3)
assert.equal(underEye.natural.length,2)
assert.match(els.lookGuide.innerHTML,/Aegyo sal · shadow.*brighten.*glint/)
assert.match(els.lookStrip.innerHTML,/Eyes.*Aegyo sal/)
assert.equal(underEye.liners.find(x=>x.kind==='Aegyo sal').c,'#fff3df')
assert.equal(underEye.liners.find(x=>x.kind==='Eyeliner').c,'#281217')
assert.equal(new Set(underEye.liners.map(x=>x.key)).size,2)
assert(playgroundRun("usesPans('Aegyo sal','Palette')&&!usesPans('Aegyo sal','Gel liner')"))
console.log('Passed Aegyo sal palette, Natural look and shared gel liners')
playgroundRun(`for(const [i,theme] of aesthetics.entries()){
 const eyes=playSources([demo[0]])[0].shades
 const roles=['wash','crease','transition','depth','gleam','Eyeliner']
 changeLook(roles.map((role,j)=>({...eyes[j],role,style:theme.name,kind:role==='Eyeliner'?'Eyeliner':'Eyeshadow',lightness:j?.4:.6})))
 const guide=$('lookGuide').innerHTML.replace(/<[^>]*>/g,' ')
 if(/crease|socket|mobile lid/i.test(guide)||!guide.includes('Outer blend')||!guide.includes('brows relaxed'))throw Error(theme.name)
}`)
console.log('Passed open-eye placement instructions across all six styles')
playgroundRun("items=[{...demo[0],name:'Velvet',place:'Drawer 2',shades:[{c:'#bc8792',n:'Secret rose',f:'Matte'}]}];playKind='Eyeshadow';renderPlayground();changeLook(createCombo(playRows,0))")
for(const box of [els.lookGuide,els.lookList]){
 assert.match(box.innerHTML,/placeTag.*Drawer 2.*Velvet/)
 assert.doesNotMatch(box.innerHTML,/Secret rose|Pan 1/)
}
assert.doesNotMatch(els.lookChoices.innerHTML,/Secret rose|Pan 1/)
console.log('Passed inline location plaques and hidden pan names')

playgroundRun("switchView('collection');reset();items=[{...demo[0],kind:'Eyebrow',format:'Pencil',brand:'',name:'Fine Arch',shades:[{c:'#654321',f:'Matte'}]}];render()")
assert.match(els.grid.innerHTML,/Fine Arch/)
assert.match(els.grid.innerHTML,/class=cardType>Eyebrow · Pencil</)
assert.match(playgroundRun("cardHeading({kind:'Blush',format:'Cream'})"),/Cream<.*class=cardType>Blush</)
assert.doesNotMatch(playgroundRun("cardHeading({kind:'Blush'})"),/cardType/)
playgroundRun("switchView('library')")
assert.doesNotMatch(els.grid.innerHTML,/Pencil|Eyebrow/)
playgroundRun("switchView('playground');changeLook(createCombo(playRows,0))")
for(const box of [els.lookGuide,els.lookList,els.lookChoices])assert.doesNotMatch(box.innerHTML,/Pencil/)
assert.equal(playgroundRun("productTitle({name:' ',format:'Pencil',kind:'Eyebrow'})"),'Pencil')
assert.equal(playgroundRun("productTitle({name:'',kind:'Eyebrow'})"),'Eyebrow')
console.log('Passed product name and type fallback')
playgroundRun("changeLook([{...look[0],name:'Rose',detail:'Shimmer · Photo 2',finish:'Shimmer',role:'wash',style:'Natural'}])")
assert.match(els.lookGuide.innerHTML,/Rose · Photo 2/)
assert.doesNotMatch(els.lookGuide.innerHTML,/>Rose · Shimmer|Rose · Shimmer/)
assert.match(els.lookGuide.innerHTML,/finishShimmer/)
assert.match(els.lookList.innerHTML,/Shimmer · Photo 2/)
console.log('Passed guide finish display')

playgroundRun(`(()=>{
 const shades={Eyeshadow:'#a37569',Blush:'#c97881',Lip:'#b24455','Highlighter/Illuminator':'#ffeeca',
  Contour:'#e8b889',Eyebrow:'#604436',Mascara:'#231817','Aegyo sal':'#fff4ea',Eyeliner:'#321921',
  Concealer:'#e3aa78','Face primer':'#efd2bf',Foundation:'#e3aa78',[settingKind]:null}
 if(kinds.some(k=>!(k in shades)&&!['Fragrances','Other'].includes(k)))throw Error('Update Surprise me category coverage')
 const fixture=Object.entries(shades).map(([kind,c])=>({kind,name:'Test '+kind,
  format:kind===settingKind?'Setting spray':specs[kind].forms[0],shades:c?[{c,f:'Matte'}]:[]}))
 fixture.find(x=>x.kind==='Eyebrow').format='Pencil'
 fixture.find(x=>x.kind==='Mascara').format='Regular mascara'
 fixture.find(x=>x.kind==='Aegyo sal').format='Palette'
 for(const i of aesthetics.keys()){
  playRows=playSources(fixture)
  look=createCombo(playRows,i)
  drawGuide()
  const html=$('lookGuide').innerHTML.split('<ol>')[1]
  if(html.indexOf('Test Face primer')>html.indexOf('Test Foundation'))throw Error('Primer must come first')
  for(const kind in shades)if(!html.includes('Test '+esc(kind)))throw Error('Missing '+kind+' in '+aesthetics[i].name)
  if(!html.includes('Test it on your cheek')||!html.includes('Mist lightly'))throw Error('Missing conditional contour or spray')
 }
})()`)
playgroundRun(`(()=>{
 const clear={kind:'Face primer',format:'Gel',detail:'Gripping',name:'Clear grip',colourless:true,shades:[]}
 const picks=createCombo(playSources([clear]),0)
 if(picks.length!==1||picks[0].c!==null||picks[0].role!=='Face primer')throw Error('Clear primer')
 look=picks
 drawGuide()
 if(!$('lookGuide').innerHTML.includes('tacky'))throw Error('Gripping primer instructions')
})()`)
console.log('Passed all Surprise me categories across every style')

playgroundRun(`items=[
 {...demo[0],brand:'A & B',place:'Top drawer',shades:[{c:'#ff0000',f:'Matte'}]},
 {...demo[1],brand:' a & b ',place:'Top drawer',shades:[{c:'#ff0000',f:'Matte'}]},
 {...demo[1],kind:'Shoes',format:'Boots',detail:'Winter',shades:[]}
];switchView('collection');$('query').value='no results';render();$('collectionStats').onclick()`)
assert.match(els.overviewBody.innerHTML,/<b>2<\/b>products.*<b>2<\/b>shades.*<b>1<\/b>brand/)
assert.match(els.overviewBody.innerHTML,/Red.*Matte.*A &amp; B.*Top drawer/)
assert.doesNotMatch(els.overviewBody.innerHTML,/Boots/)
playgroundRun("switchView('wardrobe');$('collectionStats').onclick()")
assert.match(els.overviewBody.innerHTML,/Shoes.*Boots.*Winter/)
assert.doesNotMatch(els.overviewBody.innerHTML,/Colour families/)
assert.match(playgroundRun('collectionOverview([])'),/No items/)
console.log('Passed collection summaries, filters, brand grouping and empty state')

playgroundRun("useNavigation.setState({fashion:false});items=[{place:'Z drawer'},{place:'Drawer A'},{place:'z drawer'}]")
assert.equal(playgroundRun("historyValues('place','drawer').join()"),'Z drawer,Drawer A')
playgroundRun("placePicked=false;rememberPlace(items[1],{place:'Shelf'});rememberPlace(items[0],{place:'Z drawer'})")
assert.equal(playgroundRun("historyValues('place').join()"),'Drawer A,Z drawer')
playgroundRun("placePicked=true;rememberPlace(items[2],{place:'z drawer'})")
assert.equal(playgroundRun("historyValues('place').join()"),'z drawer,Drawer A')
console.log('Passed recent storage locations and case-insensitive deduplication')

playgroundRun(`items=[
 {kind:'Eyebrow',name:'Hold',format:'Clear gel',shades:[],cover:'/photo/gel'},
 {kind:settingKind,name:'Veil',format:'Finishing powder',detail:'Matte',shades:[]},
 {kind:'Lip',name:'Glass',colourless:true,colourlessFinish:'Glitter',format:'Lip gloss',shades:[]},
 {kind:'Mascara',name:'Prep',format:lashBase,shades:[]},
 {kind:'Eyeshadow',name:'Rose',format:'Cream',shades:[{c:'#be7788',f:'Matte'}]}
];switchView('collection');reset();render()`)
assert.match(els.collectionStats.innerHTML,/<b>1<\/b>shade/)
assert.match(els.grid.innerHTML,/clearChip/)
playgroundRun("switchView('library')")
assert.doesNotMatch(els.grid.innerHTML,/clearChip|Glass|Veil/)
playgroundRun("playKind='Lip';switchView('playground');changeLook(createCombo(playRows,0))")
assert.match(els.lookChoices.innerHTML,/clearChip/)
assert.match(els.lookGuide.innerHTML,/data-extra="clearBrow".*clearCrystal/)
assert.match(els.lookGuide.innerHTML,/clearCrystal.*Veil/)
assert.doesNotMatch(els.lookGuide.innerHTML,/photoSymbol/)
playgroundRun("changeLook([pickOptions[0]])")
assert.match(els.lookList.innerHTML,/clearCrystal/)
assert.doesNotMatch(els.lookStrip.innerHTML,/--paint:null/)
assert.match(els.lookList.innerHTML,/finishGlitter/)
playgroundRun(`items.push({kind:'Lip',name:'Cherry',format:'Lipstick',shades:[{c:'#a44455',f:'Matte'}]})
renderPlayground()
changeLook(createCombo(playRows,aesthetics.findIndex(a=>a.name==='Y2K'),[],()=>.5))`)
assert.match(els.lookGuide.innerHTML,/Cherry.*finishGlitter.*Gloss topper.*Glass/)
assert.doesNotMatch(els.lookStrip.innerHTML,/--paint:null/)
playgroundRun("changeLook(createCombo(playRows,aesthetics.findIndex(a=>a.name==='Natural'),[],()=>.01))")
assert.doesNotMatch(els.lookGuide.innerHTML,/Gloss topper/)
console.log('Passed clear finishes, shade exclusion and style-specific lip layering')

const paletteCases=playgroundRun(`(()=>{
 function roll(kind,finish,deep,format='Palette'){
  const blush=kind==='Blush'
  const a={kind,name:'A',format:'Palette',shades:[{c:blush?'#b99785':'#987864',f:'Matte'},{c:deep||(blush?'#966f61':'#785a4a'),f:finish}]}
  const b={kind,name:'B',format,shades:[{c:blush?'#977062':'#775949',f:'Matte'}]}
  if(!blush)b.shades.push({c:'#fefaff',f:'Matte'})
  return createCombo(playSources([a,b]),3,[],()=>.999).slice(0,2).map(x=>x.name).join('')
 }
 return ['Eyeshadow','Blush','Eyebrow'].map(kind=>[roll(kind,'Matte'),roll(kind,'Shimmer'),roll(kind,'Matte','#251218')]).concat([[roll('Blush','Matte',null,'Cream')]])
})()`)
assert.deepEqual(JSON.parse(JSON.stringify(paletteCases)),[['AA','AB','AB'],['AA','AB','AB'],['AA','AB','AB'],['AB']])
console.log('Passed palette reuse, colour, finish and cream versus powder fallbacks')

playgroundRun(`items=[{...demo[0],brand:'A',place:'Drawer 1'},{...demo[1],brand:'B',place:' drawer 1 '},{...demo[0],brand:'A',place:'Drawer 10'}];switchView('collection');reset();$('placeFilter').value='drawer 1';$('placeFilter').onchange()`)
assert.equal(els.grid.innerHTML.match(/data-row=/g).length,2)
playgroundRun("$('brandFilter').value='a';render()")
assert.equal(els.grid.innerHTML.match(/data-row=/g).length,1)
playgroundRun("switchView('library')")
assert.equal(els.grid.innerHTML.match(/data-row=/g).length,8)
playgroundRun('reset()')
assert.equal(els.placeFilter.value,'')
console.log('Passed location filtering, combined brand, library and reset')

playgroundRun(`items=[
 {kind:'Clothing',format:'Jacket',collection:'fashion',brand:'House',name:'Jacket',seasons:['Spring','Summer','Autumn'],setId:'a'.repeat(32),setName:'Meadow',shades:[]},
 {kind:'Bags',format:'Tote',collection:'fashion',brand:'House',name:'Tote',seasons:quarters,setId:'a'.repeat(32),setName:'Meadow',shades:[]},
 {kind:'Shoes',collection:'fashion',brand:'House',name:'Shoes',detail:'Winter',shades:[]}
];switchView('wardrobe');reset()`)
assert.equal(els.seriesField.hidden,true)
assert.equal(els.seriesFilter.hidden,true)
assert.doesNotMatch(els.sortOrder.innerHTML,/Series/)
assert.match(els.grid.innerHTML,/Meadow.*2<\/span>/)
assert.equal(playgroundRun("wardrobeSets.size"),1)
playgroundRun("$('setFilter').value='sets';$('setFilter').oninput()")
assert.equal(els.grid.innerHTML.match(/data-row=/g).length,2)
playgroundRun("$('seasonFilter').selectedIndex=5;$('seasonFilter').value='Winter';render()")
assert.doesNotMatch(els.grid.innerHTML,/Jacket/)
assert.match(els.grid.innerHTML,/Tote/)
playgroundRun("$('setFilter').value='solo';render()")
assert.match(els.grid.innerHTML,/Shoes/)
assert.doesNotMatch(els.grid.innerHTML,/Tote/)
playgroundRun("reset();$('setFilter').value=items[0].setId;$('query').value='meadow';render()")
assert.equal(els.grid.innerHTML.match(/data-row=/g).length,2)
playgroundRun("switchView('collection')")
assert.equal(els.seriesField.hidden,false)
assert.equal(els.setFilter.hidden,true)
console.log('Passed wardrobe sets, standalone pieces, seasonal overlap and Beauty series isolation')

playgroundRun(`(()=>{
 const palette={...demo[0],place:'A10',brand:'Muse',name:'Bloom'}
 const [one,two]=playSources([palette,{...palette,place:'A2'}])
 changeLook([{...one.shades[0],clearBrow:{key:'gel',name:'Clear gel',place:' a2 '},clearFinish:{key:'mist',name:'Mist',place:''}},one.shades[1],two.shades[0]])
})()`)
assert.equal(els.prepCount.textContent,'4 products')
assert.equal(els.prepGroups.innerHTML.match(/<li>/g).length,4)
assert.equal(els.prepGroups.innerHTML.match(/class="placeTag"/g).length,3)
assert.match(els.prepGroups.innerHTML,/Clear gel.*A10.*No location.*Mist/)
playgroundRun("changeLook([look[1]])")
assert.equal(els.prepCount.textContent,'1 product')
playgroundRun(`(()=>{
 const base=playSources([demo[0]])[0].shades[0]
 const pick=(role,name,place)=>({...base,style:'Goth',role,name,place,productKey:name})
 changeLook([pick('Lip','Rose','Z'),pick('depth','Palette','A'),pick('wash','Palette','A'),
  pick('Concealer','Almond','Z'),pick('Foundation','Vanilla','Z')])
})()`)
assert.match(els.prepGroups.innerHTML,/Vanilla.*Almond.*Palette.*Rose/)
assert.equal(els.prepGroups.innerHTML.match(/<li>/g).length,4)
assert.equal(els.prepGroups.innerHTML.match(/class="placeTag"/g).length,3)
playgroundRun("changeLook([])")
assert.equal(els.prepList.hidden,true)
console.log('Passed prep list grouping, palette deduplication and clear extras')

playgroundRun(`(()=>{
 revision=1
 const twin={kind:'Lip',name:'Twin',format:'Lipstick',shades:[{c:'#aa4455',f:'Satin'}]}
 items=[{...twin},{...twin},{kind:'Face primer',name:'New gel',colourless:true,shades:[]}]
 const all=playSources(items)
 look=all.slice(0,2).map(p=>p.shades[0])
 previousLook=[...look]
 items[0].setAside=items[2].setAside=true
 renderPlayground()
 if(playRows.length!==1||playRows[0].key!==all[1].key)throw Error('Wrong twin excluded')
 for(const picks of [look,previousLook,createCombo(playRows,0)]){
  if(picks.length!==1||picks[0].key!==all[1].shades[0].key)throw Error('Set aside item returned')
 }
 if(!cardHeading(items[0]).includes('Set aside'))throw Error('Missing status')
 items[0].setAside=false
 if(playSources(items).length!==2)throw Error('Re-enable failed')
})()`)
console.log('Passed set aside, matching copies, undo and reactivation')

playgroundRun(`(()=>{
 const first={kind:'Lip',brand:'Rose',place:'A',shades:[{c:'#ab3444'}],cover:'/photo/1',setAside:true}
 const second={...first,placeOrder:7}
 const next=batchUpdate([first,second],new Set([first]),{place:'B',setAside:false,brand:''})
 if(next[1]!==second||first.place!=='A'||next[0].brand!==''||next[0].placeOrder!==8||next[0].setAside)throw Error('Bulk patch')
 if(next[0].shades!==first.shades||next[0].cover!==first.cover)throw Error('Bulk product detail loss')
 useNavigation.setState({fashion:false})
 if(batchFields([first]).map(([k])=>k).join(',')!=='place,setAside'||!batchFields([first,{kind:'Fragrances'}]).some(([k])=>k==='setAside'))throw Error('Bulk availability')
 useNavigation.setState({fashion:true})
 if(batchFields([]).map(([k])=>k).join(',')!=='place,size,material')throw Error('Fashion bulk fields')
})()`)
console.log('Passed selective bulk edits, preserved photos and shades, and category-specific fields')

playgroundRun(`useNavigation.setState({fashion:false});useNavigation.setState({beautyView:'collection'});useNavigation.setState({beautyView:'collection'});items=[{...demo[0],name:'Stored',setAside:true},{...demo[1],name:'Opened'}];reset();setAvailability('aside');render()`)
assert.match(els.grid.innerHTML,/Stored/)
assert.doesNotMatch(els.grid.innerHTML,/Opened/)
playgroundRun("setAvailability('available');render()")
assert.match(els.grid.innerHTML,/Opened/)
assert.doesNotMatch(els.grid.innerHTML,/Stored/)
playgroundRun("reset()")
assert.equal(env.useAvailability.getState().value,'all')
console.log('Passed availability filter and reset')

playgroundRun(`(()=>{
 const product=(kind,format,...colours)=>({kind,format,name:colours.join(' '),shades:colours.map((c,i)=>({c,f:i===3?'Shimmer':'Matte'}))})
 const singles=['#f0ccbb','#bc8977','#773d2a','#392322'].map(c=>product('Eyeshadow','Cream',c))
 const fixture=[...singles]
 for(const [kind,format] of [['Eyeshadow','Palette'],['Blush','Palette'],['Contour','Palette'],['Eyebrow','Powder palette'],['Aegyo sal','Palette']]){
  fixture.push(product(kind,format,'#f2decb','#cb9586','#533c2e','#f4e7d7'),product(kind,format,'#af7966','#915e59','#503224'),product(kind,'Cream','#a88174'))
 }
 fixture.push(product('Eyebrow','Tinted gel','#654c42'),product('Eyeliner','Gel liner','#ffe9cc'))
 const rows=playSources(fixture)
 let seed=7
 const rng=()=>((seed=seed*16807%2147483647)/2147483647)
 for(const style of aesthetics.keys()){
  for(let n=0;n<25;n++){
   const combo=createCombo(rows,style,[],rng,true)
   for(const p of rows.filter(p=>p.shades.length>1)){
    const first=combo.find(x=>x.productKey===p.key)
    if(first&&combo.some(x=>x.kind===first.kind&&x.c&&x.productKey!==p.key))throw Error('Mixed palette '+first.kind)
   }
  }
  if(!Array.from({length:12},()=>createCombo(playSources(singles),style,[],rng,true)).some(combo=>combo.length>=2))throw Error('Singles should mix')
 }
})()`)
console.log('Passed one palette per category and mixed singles across all styles')

playgroundRun(`(()=>{
 const bottle=(name,detail,baseNotes='')=>({kind:'Fragrances',name,detail,baseNotes,place:'Vanity',shades:[]})
 const scents=[bottle('Night','Amber','Incense'),bottle('Pop','Fruity','Lychee'),bottle('Fire','Spicy','Pepper'),bottle('Herb','Green','Mint'),bottle('Silk','Musky','Iris'),bottle('Bloom','Floral','Peony')]
 for(const [i,a] of aesthetics.entries()){
  if(pairScent(scents,a.name).name!==scents[i].name)throw Error('Unexpected fragrance for '+a.name)
 }
 if(pairScent([{...scents[0],remaining:'0'}],'Goth'))throw Error('Empty bottle')
 items=[...scents,{...demo[0],kind:'Eyeshadow'}]
 useNavigation.setState({fashion:false});useNavigation.setState({beautyView:'playground'});renderPlayground()
 $('styleChoices').onclick({target:{closest:()=>({dataset:{style:'0'}})}})
 if(!$('scentPair').innerHTML.includes('Night')||!$('prepGroups').innerHTML.includes('Night'))throw Error('Missing fragrance pairing')
 changeLook([])
 if(!$('scentPair').hidden)throw Error('Scent remained after clearing')
})()`)
console.log('Passed fragrance pairings for all styles, empty bottles, prep list and clear')

playgroundRun(`(()=>{
 const perfume=detail=>({kind:'Fragrances',name:detail,detail,shades:[]})
 for(const [style,families] of [['Natural','Citrus, Tea'],['Coquette','Floral, Fruity, Honey'],['Soft glam','Sweet, Milky, Floral'],['Y2K','Caramel, Vanilla']]){
  const p=perfume(families)
  if(scentFamilies(p).some(f=>!specs.Fragrances.values.includes(f)))throw Error('Missing scent family')
  if(pairScent([perfume('Other'),p],style).name!==families)throw Error('Missing scent pairing')
 }
})()`)
console.log('Passed Flower Knows scent family combinations')

playgroundRun(`(()=>{
 const bottle=(name,detail,baseNotes='')=>({kind:'Fragrances',name,detail,baseNotes})
 const trio=[bottle('Herbal','Aromatic, Woody'),bottle('Warm','Amber, Woody'),bottle('Flowers','Floral, Woody')]
 const goth=pairScent(trio,'Goth','',()=>0)
 if(goth.name!=='Herbal'||pairScent(trio,'Goth',goth.key).name!=='Warm')throw Error('Goth rotation')
 const medicinal={...trio[0],baseNotes:'Medicinal herbs'}
 if(scentScore(medicinal,scentStyles.Goth)<=scentScore(trio[1],scentStyles.Goth))throw Error('Medicinal woods')
 for(const [style,blend] of [['Goth','Woody, Aromatic'],['Natural','Green, Tea'],['Coquette','Floral, Honey'],['Bold','Spicy, Woody'],['Y2K','Fruity, Sweet'],['Soft glam','Woody, Floral']]){
  const profile=scentStyles[style]
  if(scentScore(bottle('',blend),profile)<=scentScore(bottle('',blend.split(',')[0]),profile))throw Error(style)
 }
})()`)
console.log('Passed style blends, medicinal herbs and Goth rotation')

playgroundRun(`(()=>{
 const pair=hairCatalogue.find(h=>h.id===25)
 const clips={kind:'Hair accessories',format:'Butterfly clip',quantity:2}
 if(new Set(hairCatalogue.map(h=>h.id)).size!==36)throw Error('Incomplete catalogue')
 for(const style of hairCatalogue){
  if(!style.tags.every(t=>styleTags.includes(t)))throw Error(style.tags)
  matchKit(style,[])
 }
 if(matchKit(pair,[clips]).missing.length||!matchKit(pair,[{...clips,quantity:1}]).missing.length||
    !matchKit(pair,[{...clips,wearState:'In laundry'}]).missing.length)throw Error('Accessory availability')
})()`)
console.log('Passed hairstyle catalogue and accessory matching')

playgroundRun(`(()=>{
 const used={...demo[0],name:'Finished palette',archivedAt:1000}
 const fresh={...demo[0],name:'Finished palette'}
 const scent={kind:'Fragrances',brand:'Test',name:'Empty',detail:'Woody',archivedAt:1000,shades:[]}
 const key=playSources([fresh,fresh])[1].key
 useNavigation.setState({fashion:false});useNavigation.setState({beautyView:'collection'});useNavigation.setState({beautyView:'collection'});items=[used,scent,fresh];reset()
 if(items.filter(inCollection).length!==1||playSources(items)[0].key!==key||playSources(items).length!==1)throw Error('Archive leaked or copy changed')
 if(pairScent(items,'Goth'))throw Error('Archived fragrance suggested')
 $('archiveQuery').value='finished';drawArchive()
 if(!$('archiveList').innerHTML.includes('Finished palette')||$('archiveList').innerHTML.includes('Empty'))throw Error('Archive search')
 useNavigation.setState({beautyView:'library'});render()
 if(($('grid').innerHTML.match(/data-row=/g)||[]).length!==fresh.shades.length)throw Error('Archived shades counted')
 delete used.archivedAt
 if(items.filter(inCollection).length!==2||playSources(items).length!==2)throw Error('Restoring product')
})()`)
console.log('Passed archive, search, shade count, restored copies and fragrance exclusion')
