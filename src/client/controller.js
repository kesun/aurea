import {styleTags,wardrobeTypes,fashionTypes,attributeOptions,hairFlags,validHairPrefs,validStyleData} from '../domain/style.ts'
export function mount(){

'use strict'
const $=id=>document.getElementById(id), finishEffects={
 Matte:'Flat colour with no shine.',
 Satin:'A subtle, silky sheen.',
 Pearlescent:'A smooth, luminous glow like the surface of a pearl.',
 Shimmer:'Fine, individually visible sparkles.',
 Metallic:'An intense, foil-like reflection.',
 Glitter:'Larger, distinct flecks of sparkle.',
 Multichrome:'Colour shifts as the viewing angle changes.',
 Gloss:'A wet, glassy shine.'
}
const finishes=[...Object.keys(finishEffects),'Unknown']
const reflectiveFinishes=['Pearlescent','Shimmer','Metallic','Multichrome','Glitter']
const opts=a=>a.map(x=>'<option>'+x+'</option>').join('')
const settingKind='Setting & Finishing'
const browDefinition=['Pen','Pencil','Pomade','Powder','Powder palette']
const browStyling=['Brow mascara','Clear gel','Tinted gel','Wax']
const stylingBrow=p=>p.kind==='Eyebrow'&&(browStyling.includes(p.format)||p.format==='Gel')
const lashBase='Lash primer / mascara base',lashCurl='Curl-holding base',lashTop='Mascara top coat',lashMulti='3-in-1 curl holder'
function lashRole(format){
 return format===lashBase||format===lashCurl?'lashBase':format===lashTop?'lashTop':'lashes'
}
const optionalShade=(kind,format)=>kind==='Mascara'||kind===settingKind||kind==='Eyebrow'&&['Clear gel','Wax'].includes(format)
const clearFormat=(kind,format)=>kind==='Eyebrow'&&format==='Clear gel'||kind==='Mascara'&&format==='Clear mascara'
const isClear=p=>!p.shades.length&&(p.colourless===true||optionalShade(p.kind,p.format))
const clearCrystal='<svg viewBox="0 0 32 32" preserveAspectRatio="none" aria-hidden="true"><use href="#clearCrystal"/></svg>'
const surfaceFinish=p=>p.kind===settingKind?p.detail||'':p.colourlessFinish||''
const clearChip=finish=>'<i class="lookChip clearChip" role="img" aria-label="Clear / colourless" title="Clear / colourless">'+clearCrystal+finishIcon(finish)+'</i>'
const specs={
 Eyeshadow:{forms:['Palette','Pressed single','Loose powder','Cream','Liquid','Shadow stick'],detail:'Colour payoff',values:['Sheer','Buildable','Intense']},
 Blush:{forms:['Pressed powder','Palette','Loose powder','Cream','Liquid','Stick','Tint'],detail:'Colour payoff',values:['Sheer','Buildable','Intense']},
 Lip:{forms:['Lipstick','Liquid lipstick','Lip tint','Lip gloss','Lip liner','Lip balm','Lip oil','Lip crayon'],detail:'Coverage',values:['Sheer','Medium','Full']},
 'Highlighter/Illuminator':{forms:['Pressed powder','Palette','Loose powder','Cream','Liquid','Stick','Drops'],detail:'Glow intensity',values:['Subtle','Radiant','Intense']},
 Contour:{forms:['Pressed powder','Palette','Cream','Stick','Liquid'],detail:'Undertone',values:['Cool','Neutral','Warm','Olive']},
 Eyebrow:{forms:[...browDefinition,...browStyling],detail:'Hold',values:['None','Light','Medium','Strong']},
 Mascara:{forms:[lashBase,lashCurl,'Regular mascara','Tubing mascara','Waterproof mascara','Clear mascara',lashTop,lashMulti],detail:'Effect',values:['Curling','Defining','Lengthening','Lifting','Separating','Volumising']},
 'Aegyo sal':{forms:['Palette','Dual-ended pencil','Gel liner','Highlighting stick','Liquid glitter','Pencil','Powder','Shadow liner'],detail:'Purpose',values:['Brightening','Highlight & shadow','Shading','Sparkle']},
 Eyeliner:{forms:['Pencil','Kohl','Gel liner','Gel pot','Liquid','Felt tip','Brush tip','Retractable pencil'],detail:'Wear',values:['Regular','Water-resistant','Waterproof','Smudge-proof']},
 Concealer:{forms:['Liquid','Cream','Stick','Pot','Pencil','Pen','Serum','Palette'],detail:'Coverage',values:['Sheer','Light','Medium','Full']},
 'Face primer':{forms:['Balm','Cream','Gel','Liquid','Lotion','Mousse','Putty','Serum','Spray','Stick'],detail:'Primer effect',values:['Blurring','Brightening','Colour correcting','Gripping','Hydrating','Illuminating','Mattifying','Pore minimising','Smoothing']},
 Foundation:{forms:['Liquid','Cream','Stick','Cushion','Loose powder','Pressed powder','Serum','Skin tint','Mousse'],detail:'Coverage',values:['Sheer','Light','Medium','Full']},
 [settingKind]:{forms:['Loose powder','Pressed powder','Setting powder','Finishing powder','Setting spray','Fixing spray','Blotting powder'],detail:'Finish',values:['Dewy','Matte','Natural','Radiant','Satin','Soft-focus']},
 Fragrances:{forms:['Extrait de Parfum','Parfum','Eau de Parfum','Eau de Toilette','Eau de Cologne','Eau Fraiche','Perfume oil','Body mist','Solid perfume'],detail:'Scent family',values:['Floral','Fruity','Citrus','Fresh','Aquatic','Green','Aromatic','Woody','Amber','Spicy','Gourmand','Musky','Leather','Chypre','Caramel','Honey','Milky','Powdery','Rose','Sweet','Tea','Vanilla','Other']},
 Other:{forms:['Palette','Powder','Cream','Liquid','Stick','Pencil','Other'],detail:'Coverage',values:['Sheer','Medium','Full']}
}
const kinds=Object.keys(specs)
const byName=new Intl.Collator('en',{sensitivity:'base',numeric:true}).compare
function alphabetical(values){
 return [...values].sort((a,b)=>Number(a==='Other')-Number(b==='Other')||byName(a,b))
}
const categoryOptions=alphabetical(kinds)
let hairView=false,hairPrefs={},hairActive=null
const freshID=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
function ensureIDs(list){
 const seen=new Set()
 return list.map(p=>{
  if(p.uid&&!seen.has(p.uid)){seen.add(p.uid);return p}
  const uid=freshID()
  seen.add(uid)
  return {...p,uid}
 })
}
function choicesHTML(values,selected=[]){
 return values.map(v=>'<label><input type=checkbox value="'+v+'"'+(selected.includes(v)?' checked':'')+'>'+v+'</label>').join('')
}
function checkedValues(id){
 return Array.from($(id).querySelectorAll?.('input:checked')||[],el=>el.value)
}
function attributeFields(keys,values={}){
 return keys.map(k=>'<label>'+k+'<select data-attribute="'+k+'"><option value="">Not specified</option>'+alphabetical(attributeOptions[k].split('|')).map(v=>'<option'+(values[k]===v?' selected':'')+'>'+v+'</option>').join('')+'</select></label>').join('')
}
function readAttributes(id){
 const a={}
 for(const el of $(id).querySelectorAll?.('[data-attribute]')||[])if(el.value)a[el.dataset.attribute]=el.value
 return a
}
function specificKeys(kind,type){
 if(kind==='Clothing')kind=['Blouse','Shirt','Top','T-shirt','Knitwear'].includes(type)?'Tops':['Jeans','Skirt','Trousers','Shorts'].includes(type)?'Bottoms':['Jacket','Coat'].includes(type)?'Outerwear':'Dresses & one-pieces'
 if(kind==='Jewellery')return ['Hardware',...(['Earrings','Necklace','Pendant'].includes(type)?['Jewellery length']:[]),...(type==='Earrings'?['Attachment']:['Layer friendly'])]
 return ({
  Tops:['Neckline','Sleeves','Fit','Length'],
  Bottoms:['Rise','Silhouette','Length'],
  'Dresses & one-pieces':['Neckline','Sleeves','Silhouette','Length','Volume'],
  Outerwear:['Length','Fit','Layering','Hardware'],
  Shoes:['Heel height','Toe','Hardware'],Bags:['Capacity','Carry','Hardware'],
  'Hair accessories':['Attachment','Hold','Decoration','Hardware'],
  Headwear:['Brim','Decoration'],Hosiery:['Sock height','Coverage'],Belts:['Width','Hardware'],
  Scarves:['Width','Hair friendly'],Eyewear:['Frame','Frame weight','Hardware'],
  Accessories:type==='Hair accessory'?['Attachment','Hold','Decoration']:['Hardware','Decoration']
 })[kind]||[]
}
function updateCut(p){
 const kind=$('kind').value,type=$('format').value
 const quantity=kind==='Hair accessories'||type==='Hair accessory'
 const prior=p?.quantity||$('hairQuantity')?.value||1
 $('cutFields').innerHTML=attributeFields(specificKeys(kind,type),p?.attributes||readAttributes('cutFields'))+
 (quantity?'<label>Pieces owned<input id=hairQuantity type=number min=1 max=999 value="'+Number(prior)+'"></label>':'')
}
function addColour(value='#c39282'){
 const box=$('colourPicks')
 const part=document.createElement('span')
 part.innerHTML='<input type=color aria-label="Wardrobe colour" value="'+value+'"><button type=button aria-label="Remove colour">×</button>'
 part.querySelector('button').onclick=()=>{part.remove();$('newColour').hidden=false}
 box.insertBefore(part,$('newColour'))
 $('newColour').hidden=box.children.length>5
}
function tagSummary(){
 const count=checkedValues('styleTags').length
 $('tagCount').textContent=count?count+' aesthetic'+(count===1?'':'s'):'Optional'
}
$('styleTags').onchange=tagSummary
function loadStyle(p){
 $('styleEditor').open=$('tagPicker').open=false
 $('styleTags').innerHTML=choicesHTML(styleTags,p?.aesthetics)
 tagSummary()
 $('styleCommon').innerHTML=attributeFields(['Formality','Visual prominence'],p?.attributes)
 $('garmentDetails').hidden=!fashion
 if(!fashion)return
 $('wearFields').innerHTML='<label>Availability<select id=wearState>'+opts(['Available','In laundry','Set aside'])+'</select></label>'+attributeFields(['Pattern','Temperature','Intensity','Comfort','Warmth'],p?.attributes)
 $('wearState').value=p?.wearState||'Available'
 $('colourPicks').innerHTML='<button type=button id=newColour>+ Add colour</button>'
 $('newColour').onclick=()=>addColour()
 for(const c of p?.colours||[])addColour(c)
 $('cutFields').innerHTML=''
 updateCut(p)
}
function saveStyle(p,previous){
 p.uid=previous?.uid||freshID()
 const tags=checkedValues('styleTags')
 if(tags.length)p.aesthetics=tags
 const a=readAttributes('styleCommon')
 if(fashion){
  Object.assign(a,readAttributes('wearFields'),readAttributes('cutFields'))
  const colours=Array.from($('colourPicks').querySelectorAll?.('input')||[],el=>el.value)
  if(colours.length)p.colours=colours
  if($('wearState').value!=='Available')p.wearState=$('wearState').value
  if($('hairQuantity')?.value)p.quantity=Number($('hairQuantity').value)
 }
 if(Object.keys(a).length)p.attributes=a
}
$('aestheticFilter').innerHTML=$('hairStyle').innerHTML='<option value="">All aesthetics</option>'+opts(styleTags)
$('aestheticFilter').onchange=$('wearFilter').onchange=()=>render()
const hairCatalogue=[{"id":1,"name":"Pearl side sweep","time":1,"level":"Very easy","shape":"Down","kit":"Pearl barrette","how":"Move your part just off centre. Sweep the smaller side back and clip it a finger above the glasses arm. Let the fuller side fall forward.","needs":["bar"],"extra":"","tags":["Elegant","Romantic"],"frame":"Soft","ears":"Partial","neck":"Covered","length":"Any","formality":"Casual"},
{"id":2,"name":"Velvet headband","time":1,"level":"Very easy","shape":"Down","kit":"Slim velvet band","how":"Slide the band back about two fingers from your hairline. Ease the hair forward slightly at the temples. A soft band works well if rigid ends press on your frames.","needs":["band"],"extra":"","tags":["Preppy","Vintage"],"frame":"Open","ears":"Partial","neck":"Covered","length":"Any","formality":"Casual"},
{"id":3,"name":"Crossed gold pins","time":2,"level":"Very easy","shape":"Down","kit":"Four gold pins","how":"Part near the middle. Pin a narrow section above each temple, angling backwards. Cross a second pin over the first on each side.","needs":["pin4"],"extra":"","tags":["Edgy","Minimalist"],"frame":"Open","ears":"Partial","neck":"Covered","length":"Any","formality":"Casual"},
{"id":4,"name":"Ivory bow half-up","time":2,"level":"Very easy","shape":"Half up","kit":"Elastic and bow clip","how":"Take the hair above the ears and gather it just below the crown. Tie first, loosen the sides a little, then clip the bow over the elastic.","needs":["tie"],"extra":"bow","tags":["Coquette","Princess"],"frame":"Soft","ears":"Partial","neck":"Covered","length":"Medium to long","formality":"Smart casual"},
{"id":5,"name":"Satin low pony","time":1,"level":"Very easy","shape":"Ponytail","kit":"Rose scrunchie","how":"Keep your usual part and gather at the nape. Wrap the scrunchie over a plain elastic if it slips. Lift the crown gently with your fingertips.","needs":["tie"],"extra":"scrunchie","tags":["Natural","Minimalist"],"frame":"Soft","ears":"Visible","neck":"Partial","length":"Medium to long","formality":"Casual"},
{"id":6,"name":"Ribbon side pony","time":2,"level":"Very easy","shape":"Ponytail","kit":"Elastic and black ribbon","how":"Sweep the lengths around the nape to one side. Tie just below the ear and cover the elastic with a narrow bow. Let one fine strand loose opposite the pony.","needs":["tie"],"extra":"ribbon","tags":["Goth","Parisian"],"frame":"Soft","ears":"Partial","neck":"Partial","length":"Medium to long","formality":"Smart casual"},
{"id":7,"name":"Folded claw twist","time":2,"level":"Easy","shape":"Up","kit":"Large deep claw clip","how":"Twist a low pony upward. Fold the long ends back down inside the twist. Clip vertically through the fold and a little hair against your head.","needs":["claw"],"extra":"","tags":["Elegant","Minimalist"],"frame":"Open","ears":"Visible","neck":"Open","length":"Medium to long","formality":"Casual"},
{"id":8,"name":"Pearl chignon","time":4,"level":"Easy","shape":"Up","kit":"Elastic, U-pins and pearl pins","how":"Tie low, twist the pony loosely and coil it around the tie. Tuck the ends under. Anchor with U-pins, then group three pearls on one edge.","needs":["tie","pin2"],"extra":"pearl","tags":["Balletcore","Elegant"],"frame":"Open","ears":"Visible","neck":"Open","length":"Medium to long","formality":"Formal"},
{"id":9,"name":"Bubble pony","time":4,"level":"Easy","shape":"Ponytail","kit":"Four soft elastics and gold cuffs","how":"Tie at the nape. Add elastics a palm apart down the tail. Pull each section gently sideways, then cover the ties with cuffs.","needs":["tie4"],"extra":"cuff","tags":["Streetwear","Bold"],"frame":"Open","ears":"Partial","neck":"Partial","length":"Medium to long","formality":"Casual"},
{"id":10,"name":"Tiny accent braids","time":5,"level":"Easy","shape":"Down","kit":"Two mini ties and cuffs","how":"Take a pencil-width lock on each side of your part. Braid down outside the edges of your frames, tie near the ends and slide cuffs over the ties.","needs":["miniTie2"],"extra":"cuff","tags":["Y2K","Edgy"],"frame":"Soft","ears":"Hidden","neck":"Covered","length":"Any","formality":"Casual"},
{"id":11,"name":"Flower half-bun","time":4,"level":"Easy","shape":"Half up","kit":"Elastic, pins and mini comb","how":"Tie the upper third of your hair behind the crown. Twist into a small bun and pin. Slide the comb into the base at an angle.","needs":["tie","pin"],"extra":"comb","tags":["Fairytale","Romantic"],"frame":"Soft","ears":"Partial","neck":"Covered","length":"Medium to long","formality":"Casual"},
{"id":12,"name":"High bow pony","time":3,"level":"Easy","shape":"Ponytail","kit":"Strong elastic and velvet bow","how":"Gather at the back of the crown rather than the very top. Tie, split the pony to tighten and add the bow. Keep a soft strand near each cheek.","needs":["tie"],"extra":"bow","tags":["Preppy","Bold"],"frame":"Soft","ears":"Visible","neck":"Partial","length":"Medium to long","formality":"Casual"},
{"id":13,"name":"Butterfly twists","time":4,"level":"Easy","shape":"Half up","kit":"Mini elastic and butterfly clip","how":"Twist a section above each ear away from your face. Join the twists at the back with a small elastic. Pinch the twists wider and hide the tie with the clip.","needs":["miniTie"],"extra":"butterfly","tags":["Fairytale","Coquette"],"frame":"Soft","ears":"Partial","neck":"Covered","length":"Medium to long","formality":"Smart casual"},
{"id":14,"name":"Loose side braid","time":4,"level":"Easy","shape":"Braid","kit":"Small elastic and ribbon","how":"Bring all hair over one shoulder. Divide in three and alternate crossing the outer sections over the middle. Tie, widen the loops gently and add the bow.","needs":["miniTie"],"extra":"ribbon","tags":["Romantic","Cottagecore"],"frame":"Soft","ears":"Partial","neck":"Partial","length":"Medium to long","formality":"Casual"},
{"id":15,"name":"Flipped low pony","time":3,"level":"Easy","shape":"Ponytail","kit":"Elastic and oval barrette","how":"Tie low and slide the elastic down two fingers. Make a gap above it. Flip the tail over and down through the gap, tighten gently and clip over the tie.","needs":["tie"],"extra":"bar","tags":["Vintage","Elegant"],"frame":"Soft","ears":"Partial","neck":"Partial","length":"Medium to long","formality":"Smart casual"},
{"id":16,"name":"Twin ribbon braids","time":7,"level":"Intermediate","shape":"Braid","kit":"Two ties and matching bows","how":"Part down the back and braid each side from just below the ear. Keep the first few crossings loose. Tie at equal heights and add matching bows.","needs":["miniTie2"],"extra":"ribbon","tags":["Academia","Cottagecore"],"frame":"Soft","ears":"Partial","neck":"Partial","length":"Medium to long","formality":"Casual"},
{"id":17,"name":"Braided flower bun","time":8,"level":"Intermediate","shape":"Up","kit":"Two ties, pins and flower clip","how":"Make a low pony, braid it and secure the end. Coil the braid around its base. Pin along the outer edge, tuck the tip underneath and add a flower.","needs":["tie2","pin2"],"extra":"flower","tags":["Romantic","Princess"],"frame":"Open","ears":"Visible","neck":"Open","length":"Long","formality":"Formal"},
{"id":18,"name":"Pearl crown braid","time":12,"level":"Intermediate","shape":"Up","kit":"Mini ties, hairpins and pearls","how":"Make two low braids. Bring them up behind the ears, cross over the crown and pin the ends beneath the opposite braid. If they fall short, cross at the back instead. Add pearls last.","needs":["miniTie2","pin4"],"extra":"pearl","tags":["Fairytale","Princess"],"frame":"Open","ears":"Visible","neck":"Open","length":"Long","formality":"Formal"},
{"id":19,"name":"Blossom sweep","time":1,"level":"Very easy","shape":"Down","kit":"Flower clip and two pins","how":"Sweep all the hair over one shoulder. Pin the underside at the nape so it stays there. Clip a flower above the opposite ear, clear of your frames.","needs":["pin2"],"extra":"flower","tags":["Romantic","Soft glam"],"frame":"Soft","ears":"Partial","neck":"Covered","length":"Any","formality":"Smart casual"},
{"id":20,"name":"Silk scarf pony","time":2,"level":"Very easy","shape":"Ponytail","kit":"Elastic and narrow scarf","how":"Tie a low pony. Pull the scarf halfway through the elastic, knot once over the band and let both tails fall beside your hair.","needs":["tie","scarf"],"extra":"","tags":["Parisian","Vintage"],"frame":"Open","ears":"Visible","neck":"Partial","length":"Medium to long","formality":"Smart casual"},
{"id":21,"name":"Knotted headwrap","time":1,"level":"Very easy","shape":"Down","kit":"Wide fabric headband","how":"Centre the knot just behind your hairline. Tuck the band behind your ears before putting on your glasses. Pull a little hair forward at the sides.","needs":["band"],"extra":"","tags":["Bohemian","Vintage"],"frame":"Open","ears":"Partial","neck":"Covered","length":"Any","formality":"Casual"},
{"id":22,"name":"Amber half-clip","time":1,"level":"Very easy","shape":"Half up","kit":"Small claw clip","how":"Gather the top third from temple to temple. Cross the two sides at the back. Clamp through both layers, catching a little hair underneath.","needs":["smallClaw"],"extra":"","tags":["Natural","Minimalist"],"frame":"Soft","ears":"Partial","neck":"Covered","length":"Medium to long","formality":"Casual"},
{"id":23,"name":"Lilac twin tails","time":2,"level":"Very easy","shape":"Ponytail","kit":"Two small scrunchies","how":"Split the hair down the back. Bring each half forward and tie just below the ears. Slide the ties down slightly for a softer shape.","needs":["tie2"],"extra":"scrunchie","tags":["Y2K","Coquette"],"frame":"Soft","ears":"Partial","neck":"Partial","length":"Medium to long","formality":"Casual"},
{"id":24,"name":"Velvet loop bun","time":2,"level":"Very easy","shape":"Up","kit":"Elastic and velvet scrunchie","how":"Tie at the nape. Pull the pony only halfway through the last wrap. Wind the loose ends around the base and cover them with velvet.","needs":["tie"],"extra":"scrunchie","tags":["Goth","Minimalist"],"frame":"Open","ears":"Visible","neck":"Open","length":"Medium to long","formality":"Casual"},
{"id":25,"name":"Butterfly pair","time":1,"level":"Very easy","shape":"Down","kit":"Two mini butterfly clips","how":"Keep a centre part. Lift a slim section from each temple and clip it back above the glasses arms. Angle the butterflies slightly upward.","needs":["mini2"],"extra":"","tags":["Y2K","Fairytale"],"frame":"Soft","ears":"Partial","neck":"Covered","length":"Any","formality":"Casual"},
{"id":26,"name":"Cascade pony","time":3,"level":"Easy","shape":"Ponytail","kit":"Long banana clip","how":"Open the clip and place its hinge at the nape. Scoop the hair between the teeth, close near the crown and fan the tail over the clip.","needs":["banana"],"extra":"","tags":["Streetwear","Soft glam"],"frame":"Open","ears":"Partial","neck":"Partial","length":"Medium to long","formality":"Casual"},
{"id":27,"name":"Soft topknot","time":3,"level":"Easy","shape":"Up","kit":"Scrunchie and pins","how":"Gather a high pony, leaving two wisps free. Coil the lengths loosely around the tie. Pin the ends and slip a scrunchie around the base.","needs":["tie","pin"],"extra":"scrunchie","tags":["Natural","Balletcore"],"frame":"Soft","ears":"Visible","neck":"Open","length":"Medium to long","formality":"Casual"},
{"id":28,"name":"Burgundy plait","time":4,"level":"Easy","shape":"Braid","kit":"Two ties and velvet bow","how":"Tie a loose pony at the nape. Make a three-strand braid down the centre, secure it and remove the top tie. Add the bow at the end.","needs":["tie2"],"extra":"bow","tags":["Academia","Goth"],"frame":"Soft","ears":"Partial","neck":"Partial","length":"Medium to long","formality":"Casual"},
{"id":29,"name":"Twin half-buns","time":5,"level":"Easy","shape":"Half up","kit":"Two ties and pins","how":"Part the upper third in two. Tie high on either side of the crown. Twist each tail around its tie and pin underneath. Leave the lower hair loose.","needs":["tie2","pin2"],"extra":"","tags":["Y2K","Streetwear"],"frame":"Open","ears":"Partial","neck":"Covered","length":"Medium to long","formality":"Casual"},
{"id":30,"name":"Jade stick bun","time":5,"level":"Easy","shape":"Up","kit":"Hair stick and elastic","how":"Secure a low pony and coil it into a bun. Slide the stick through one rim, catch hair near the base and bring it out through the opposite rim.","needs":["tie","stick"],"extra":"","tags":["Elegant","Vintage"],"frame":"Open","ears":"Visible","neck":"Open","length":"Long","formality":"Formal"},
{"id":31,"name":"Ribbon braid halo","time":7,"level":"Intermediate","shape":"Half up","kit":"Mini elastics and bow","how":"Braid a narrow section above each ear towards the back. Tie the braids together in a shallow V. Undo any braid below the join and add the bow.","needs":["miniTie3"],"extra":"bow","tags":["Coquette","Cottagecore"],"frame":"Soft","ears":"Partial","neck":"Covered","length":"Medium to long","formality":"Smart casual"},
{"id":32,"name":"Side fishtail","time":10,"level":"Intermediate","shape":"Braid","kit":"Two ties and mint ribbon","how":"Tie loosely over one shoulder. Split in two. Cross a thin strand from the outside of one half into the other. Alternate sides. Tie the end, remove the top tie and add ribbon.","needs":["tie2"],"extra":"ribbon","tags":["Bohemian","Romantic"],"frame":"Soft","ears":"Partial","neck":"Partial","length":"Long","formality":"Smart casual"},
{"id":33,"name":"Twin flower buns","time":7,"level":"Intermediate","shape":"Up","kit":"Two ties, pins and blossoms","how":"Make two low tails behind the ears. Twist them towards the centre and coil each separately. Pin the ends under and add flowers at the top edges.","needs":["tie2","pin2"],"extra":"flower","tags":["Fairytale","Coquette"],"frame":"Open","ears":"Visible","neck":"Open","length":"Medium to long","formality":"Casual"},
{"id":34,"name":"French braid","time":10,"level":"Intermediate","shape":"Braid","kit":"Small tie and black bow","how":"Start a three-strand braid at the crown. Add a little side hair to each outer strand before crossing it over the middle. Below the nape, braid normally and tie.","needs":["miniTie"],"extra":"bow","tags":["Academia","Preppy"],"frame":"Open","ears":"Partial","neck":"Partial","length":"Medium to long","formality":"Casual"},
{"id":35,"name":"Jewelled French roll","time":9,"level":"Intermediate","shape":"Up","kit":"Pins and decorative comb","how":"Sweep the hair to one side and pin vertically up the centre. Roll the lengths back over the pins, tuck the ends inside and secure the seam. Slide the comb in last.","needs":["pin3"],"extra":"comb","tags":["Elegant","Soft glam"],"frame":"Open","ears":"Visible","neck":"Open","length":"Long","formality":"Formal"},
{"id":36,"name":"Scarf braid","time":7,"level":"Intermediate","shape":"Braid","kit":"Narrow scarf and two ties","how":"Tie at the nape. Secure the scarf midpoint under the tie. Divide hair in three and lay a scarf end along each outer strand. Braid together, tie and knot the scarf.","needs":["tie2","scarf"],"extra":"","tags":["Bohemian","Parisian"],"frame":"Soft","ears":"Partial","neck":"Partial","length":"Long","formality":"Smart casual"}]
const kitTypes={
 bar:['Barrette','Snap clip','Bow','Flower clip','Butterfly clip'],band:['Headband'],
 pin:['Bobby pin','Hairpin','U-pin'],tie:['Elastic','Scrunchie'],miniTie:['Elastic'],
 bow:['Bow','Ribbon'],scrunchie:['Scrunchie'],ribbon:['Ribbon','Bow'],
 claw:['Claw clip'],pearl:['Pearl pin','Hairpin'],cuff:['Hair cuff'],
 comb:['Comb','Flower clip'],butterfly:['Butterfly clip','Barrette','Bow','Flower clip'],
 flower:['Flower clip','Barrette'],scarf:['Scarf'],smallClaw:['Claw clip','Mini clip'],
 mini:['Butterfly clip','Mini clip','Snap clip'],banana:['Banana clip'],stick:['Hair stick']
}
function accessoryType(p){
 if(p.kind==='Scarves'&&p.attributes?.['Hair friendly']==='Yes')return 'Scarf'
 if(p.kind==='Hair accessories')return p.format
 if(p.kind==='Accessories'&&p.format==='Hair accessory')return ({Clip:'Mini clip',Comb:'Comb',Elastic:'Elastic',Pin:'Hairpin',Band:'Headband',Stick:'Hair stick',Tie:'Ribbon'})[p.attributes?.Attachment]
}
function matchKit(style,inventory,focus=''){
 const stock=inventory.filter(p=>accessoryType(p)&&!p.setAside&&(!p.wearState||p.wearState==='Available')).map(p=>({p,type:accessoryType(p),left:p.quantity||1}))
 const matched=[],missing=[]
 for(const code of [...style.needs,style.extra].filter(Boolean)){
  const key=code.replace(/[0-9]/g,''),types=kitTypes[key]
  const optional=code===style.extra
  let need=Number(code.slice(key.length))||1
  const score=x=>(x.p.aesthetics?.includes(focus)?10:0)+(x.p.aesthetics?.some(t=>style.tags.includes(t))?3:0)+
   (x.left>=need?2:0)-types.indexOf(x.type)
  const eligible=stock.filter(x=>{
   const hold=x.p.attributes?.Hold
   if(!types.includes(x.type)||!x.left)return false
   if(!optional&&hold==='Decorative')return false
   if(['claw','banana'].includes(key)&&hold==='Small section')return false
   return true
  }).sort((a,b)=>score(b)-score(a))
  for(const x of eligible){
   const count=Math.min(need,x.left)
   matched.push({p:x.p,count,optional})
   x.left-=count;need-=count
   if(!need)break
  }
  if(need&&!optional)missing.push((need>1?need+' × ':'')+(key==='claw'?'Large claw clip':types[0]))
 }
 return {matched,missing}
}
$('hairFilter').innerHTML='<option value="">All preferences</option>'+opts(hairFlags)
$('addHair').onclick=()=>{
 if(hubbyMode)return
 wardrobeSets=setsFor(items.filter(isFashion))
 edit()
 $('kind').value='Hair accessories'
 $('kind').onchange()
 $('styleEditor').open=true
}
const cardDivider='<svg class="cardDivider" viewBox="-54 -24 108 48" aria-hidden="true"><use href="#diamondDivider"/></svg>'
function showHairList(){
 $('addHair').hidden=hubbyMode
 const focus=$('hairStyle').value,flag=$('hairFilter').value,kit=$('hairKit').value
 const inventory=items.filter(accessoryType)
 const query=$('hairQuery').value.trim().toLowerCase()
 const count=hairFilters.filter(id=>$(id).value).length+Number(!!query)
 $('hairActive').textContent=count?count+' active':''
 $('hairClear').hidden=!$('hairPanel').hidden||!count
 const rows=hairCatalogue.filter(h=>
  (!query||[h.name,h.shape,h.kit,...h.tags].join(' ').toLowerCase().includes(query))&&
  (!$('hairLevel').value||h.level===$('hairLevel').value)&&
  (!$('hairShape').value||h.shape===$('hairShape').value)&&
  (!$('hairTime').value||h.time<=Number($('hairTime').value))&&
  (!focus||h.tags.includes(focus))&&(!flag||hairPrefs[h.id]?.includes(flag)))
  .map(h=>({h,...matchKit(h,inventory,focus)}))
  .filter(r=>!kit||(kit==='ready'?!r.missing.length:r.missing.length))
  .sort((a,b)=>a.h.time-b.h.time||a.h.id-b.h.id)
 $('hairCount').textContent=rows.length+' of 36 styles · '+inventory.length+' accessories listed'
 $('hairGrid').innerHTML=rows.map(({h,missing})=>'<button class=card data-hair="'+h.id+'"><div class=art>'+portrait(h)+'</div>'+
  '<div class=info>'+cardDivider+'<div class=cardLabel><div class=brand>'+h.level+' &middot; '+h.time+' min</div>'+
  '<h3>'+h.name+'</h3><div class=cardType>'+(!missing.length?'Essentials ready':missing.join(' + ')+' needed')+'</div>'+
  (hairPrefs[h.id]?.length?'<div class=cardType>'+hairPrefs[h.id].join(' &middot; ')+'</div>':'')+'</div></div></button>').join('')||'<p>No styles match. Try resetting the filters.</p>'
}
function portrait(h){
 const i=h.id-1
 return '<span aria-hidden="true" class=hairPortrait style="background-image:url(hair-'+(1+Math.floor(i/9))+'.webp);background-position:'+i%3*50+'% '+Math.floor(i%9/3)*50+'%"></span>'
}
function showHair(h){
 hairActive=h
 const {matched,missing}=matchKit(h,items,$('hairStyle').value)
 $('hairTitle').textContent=h.name
 $('hairContents').innerHTML=portrait(h)+'<b>'+h.level+' · '+h.time+' min</b><p>'+h.shape+' · '+h.formality+'<br>'+h.tags.join(' · ')+'</p><p>'+h.length+' length · '+h.frame+' framing<br>Ears · '+h.ears+'<br>Neck · '+h.neck+'</p><p>'+h.how+'</p><p><b>With glasses</b> '+(h.kit.toLowerCase().includes('headband')?'Set the band behind the arms of your glasses to avoid pressure above your ears.':'Put your glasses on first. Leave a little slack at the temples so you can slide the frames off freely.')+'</p><h3>Accessories</h3><p>As illustrated · '+h.kit+'</p>'+
 matched.map(({p,count,optional})=>'<div class=hairMatch>'+(p.cover?'<img alt="" src="'+attrText(gridPhoto(p.cover))+'">':'')+'<div>'+placeTag(p.place||'No location')+' '+esc([p.brand,p.name,p.format,p.colourLabel].filter(Boolean).join(' · '))+'<small>'+count+' × '+(optional?'Optional accent':'Essential')+'</small></div></div>').join('')+
 (missing.length?'<p>Still needed · '+missing.join(', ')+'</p>':'<p>You have the essentials.</p>')+'<h3>My preferences</h3>'
 $('hairFlags').innerHTML=choicesHTML(hairFlags,hairPrefs[h.id])
 for(const el of $('hairFlags').querySelectorAll('input'))el.disabled=hubbyMode
 $('saveHair').hidden=hubbyMode
 if(!$('hairDialog').open)$('hairDialog').showModal()
 $('hairDialog').scrollTop=0
}
$('hairGrid').onclick=e=>{
 const tile=e.target.closest('[data-hair]')
 if(tile)showHair(hairCatalogue[Number(tile.dataset.hair)-1])
}
$('hairClose').onclick=()=>$('hairDialog').close()
$('saveHair').onclick=()=>{
 if(hubbyMode||busy||!hairActive)return
 const next={...hairPrefs,[hairActive.id]:checkedValues('hairFlags')}
 writeShared(items,()=>$('hairDialog').close(),true,next)
}
const hairFilters=['hairLevel','hairShape','hairTime','hairStyle','hairFilter','hairKit']
for(const id of hairFilters)$(id).onchange=showHairList
$('hairQuery').oninput=showHairList
$('hairClear').onclick=$('hairReset').onclick=()=>{$('hairQuery').value='';for(const id of hairFilters)$(id).value='';showHairList()}
$('hairHome').onclick=()=>{if(selecting)endSelection();hairView=true;render()}
$('wardrobeHome').onclick=()=>{hairView=false;render()}

const fashionKinds=alphabetical(Object.keys(fashionTypes))
const seasons=['All year','Spring','Summer','Autumn','Winter']
const quarters=seasons.slice(1)
function wornIn(p){
 if(Array.isArray(p.seasons))return p.seasons
 return p.detail==='All year'?quarters:quarters.filter(v=>v===p.detail)
}
function seasonLabel(p){
 const values=wornIn(p)
 return values.length===4?'All year':values.join(', ')
}
function validWardrobe(p){
 return (p.seasons===undefined||Array.isArray(p.seasons)&&new Set(p.seasons).size===p.seasons.length&&p.seasons.every(v=>quarters.includes(v)))&&
  (p.setId===undefined&&p.setName===undefined||typeof p.setId==='string'&&/^[a-f0-9]{32}$/.test(p.setId)&&typeof p.setName==='string'&&p.setName.trim()&&p.setName.length<=80)
}
$('seasonChoices').innerHTML=seasons.map((name,i)=>'<label><input type=checkbox id=wear'+i+'>'+name+'</label>').join('')
const selectedSeasons=()=>quarters.filter((v,i)=>$('wear'+(i+1)).checked)
function setSeasons(values){
 quarters.forEach((v,i)=>$('wear'+(i+1)).checked=values.includes(v))
 $('wear0').checked=values.length===4
}
$('wear0').onchange=()=>setSeasons($('wear0').checked?quarters:[])
quarters.forEach((v,i)=>$('wear'+(i+1)).onchange=()=>setSeasons(selectedSeasons()))
function setsFor(list){
 const sets=new Map()
 for(const p of list)if(isFashion(p)&&p.setId){
  if(!sets.has(p.setId))sets.set(p.setId,{id:p.setId,name:p.setName,pieces:[]})
  sets.get(p.setId).pieces.push(p)
 }
 return sets
}
function setOptions(select,sets,filter=false){
 const previous=select.value
 const options=filter?[['','All items'],['solo','Standalone items'],['sets','Items in sets']]:[['','Standalone item'],['new','＋ Create a set']]
 for(const {id,name} of [...sets.values()].sort((a,b)=>byName(a.name,b.name)))options.push([id,name])
 select.innerHTML=options.map(([id,label])=>'<option value="'+id+'">'+esc(label)+'</option>').join('')
 select.value=options.some(([id])=>id===previous)?previous:''
 return select.value
}
function piecesMarkup(pieces,interactive){
 return pieces.map((p,i)=>{
  const photo=p.cover?'<img loading=lazy alt="" src="'+gridPhoto(p.cover)+'">':wardrobeCard(p.kind)
  const body='<span class=piecePhoto>'+photo+'</span>'+esc([productTitle(p),p.colourLabel].filter(Boolean).join(' · '))
  return interactive?'<button type=button data-piece="'+i+'">'+body+'</button>':'<figure>'+body+'</figure>'
 }).join('')
}
let wardrobeSets=new Map()
function showSet(p){
 const set=wardrobeSets.get(p.setId)
 if(!set)return
 $('setTitle').textContent=set.name
 $('setPieces').innerHTML=piecesMarkup(set.pieces,true)
 $('setPieces').onclick=e=>{
  const b=e.target.closest('[data-piece]')
  if(b){$('setView').close();edit(set.pieces[b.dataset.piece])}
 }
 $('joinSet').hidden=hubbyMode
 $('joinSet').onclick=()=>{$('setView').close();startPiece(p)}
 $('setView').showModal()
 $('setView').scrollTop=0
}
function updateSetChoice(){
 const id=$('setChoice').value,set=wardrobeSets.get(id)
 $('setNameField').hidden=$('addPiece').hidden=!id
 $('setName').value=set?.name||''
 $('setNameLabel').textContent=set?'Set name (renames all pieces)':'Set name'
 $('setCaption').textContent=id?' · '+(set?.name||'New set'):''
 $('relatedPieces').innerHTML=piecesMarkup((set?.pieces||[]).filter(p=>p!==items[current]),false)
}
$('addPiece').onclick=()=>$('product').requestSubmit($('saveNext'))
$('setChoice').onchange=updateSetChoice
function startPiece(p){
 edit()
 $('brand').value=p.brand||''
 $('setChoice').value=p.setId
 updateSetChoice()
 $('setDetails').open=true
}
function assignSet(p){
 const id=$('setChoice').value
 if(!id)return true
 const name=$('setName').value.trim()
 if(!name||[...wardrobeSets.values()].some(set=>set.id!==id&&filterKey(set.name)===filterKey(name))){
  $('setDetails').open=true
  $('setName').focus()
  alert(name?'Choose the existing set or enter a different name.':'Enter a name for the set.')
  return false
 }
 p.setId=id==='new'?Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join(''):id
 p.setName=name
 return true
}
const isFashion=p=>Object.hasOwn(fashionTypes,p.kind)
let fashion=false,beautyView='collection'
function configureCollection(){
 $('seriesField').hidden=$('seriesFilter').hidden=$('detailField').hidden=fashion
 $('setFilter').hidden=$('wardrobeOptions').hidden=!fashion
 $('itemNameLabel').textContent=fashion?'Item name (optional)':'Product name (optional)'
 $('colourLabel').placeholder=fashion?'e.g. Dusty rose':'e.g. 012 Rosewood'
 const choices=fashion?fashionKinds:categoryOptions
 $('category').innerHTML=opts([fashion?'All categories':'All products',...choices])
 $('kind').innerHTML=opts(choices)
 $('query').placeholder=fashion?'Search wardrobe…':'Search products…'
 $('add').title=fashion?'Add fashion item':'Add product'
 $('add').setAttribute('aria-label',$('add').title)
}
function wardrobeCard(kind){
 const shapes={
  Clothing:'M27 14L12 23 4 42 18 49 23 38 21 77H69L67 38 72 49 86 42 78 23 63 14Q45 42 27 14ZM27 14Q45 23 63 14',
  Shoes:'M12 27Q25 34 37 45T59 56L77 54Q86 55 86 65Q51 78 38 62L21 44 18 70H13Q15 49 7 40Z',
  Bags:'M16 32H74L82 74H8ZM31 36V22A14 14 0 0 1 59 22V36M15 39Q45 62 75 39M41 48H49V57H41Z',
  Jewellery:'M8 15Q45 89 82 15M45 52L55 66 45 79 35 66ZM35 66H55',
  Accessories:'M10 28L19 39M80 28L71 39M37 44Q45 39 53 44M6 38Q20 31 37 39Q38 65 18 59Q6 57 6 38ZM84 38Q70 31 53 39Q52 65 72 59Q84 57 84 38Z'
 }
 return '<svg aria-hidden="true" width="55%" height="55%" viewBox="0 0 90 90" fill="#fff8ef99" stroke="#aa7159" stroke-width="2.2" stroke-linejoin="round"><path d="'+(shapes[kind]||shapes[['Tops','Bottoms','Outerwear','Dresses & one-pieces'].includes(kind)?'Clothing':'Accessories'])+'"/></svg>'
}
finishes.sort(byName)
const finishGuide='<summary>Finish guide</summary><dl>'+Object.entries(finishEffects).map(([name,effect])=>
 '<dt>'+finishIcon(name)+name+'</dt><dd>'+effect+'</dd>').join('')+'</dl>'
$('clearTexture').innerHTML='<option value="">Not specified</option>'+opts(Object.keys(finishEffects).sort())
$('clearTexture').onchange=()=>{$('clearSample').innerHTML=clearCrystal+finishIcon($('clearTexture').value)}
$('clearHelp').innerHTML=$('finishHelp').innerHTML=$('scanHelp').innerHTML=finishGuide
for(const spec of Object.values(specs)){
 spec.forms=alphabetical(spec.forms)
 if(['Scent family','Undertone','Wear'].includes(spec.detail))spec.values=alphabetical(spec.values)
}
const scentKeys=['volume','remaining','topNotes','heartNotes','baseNotes']
$('scentFilter').innerHTML=opts(['All scent families',...specs.Fragrances.values])
function browPans(kind,format){
 return kind==='Eyebrow'&&(!format||format==='Powder'||format==='Palette'||format==='Powder palette')
}
function editingBrowPans(){return browPans($('kind').value,$('format').value)}
const originalBrand=$('wordmark').innerHTML, originalIcon=$('siteIcon').href, originalTitle=document.title||'Auréa'
const eggplantLogo=`<svg class="emblem" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs>
<linearGradient id="eggGold" x1="0" y1="0" x2=".42" y2="1">
 <stop stop-color="#9a510f"/><stop offset=".22" stop-color="#fff4a8"/><stop offset=".36" stop-color="#ce781c"/><stop offset=".56" stop-color="#ffdf78"/><stop offset=".7" stop-color="#fff6c4"/><stop offset=".86" stop-color="#b35a11"/><stop offset="1" stop-color="#ffce61"/>
</linearGradient>
<radialGradient id="berry" cx=".47" cy=".59" r=".58">
 <stop stop-color="#f5caff"/><stop offset=".46" stop-color="#ca85f8"/><stop offset=".78" stop-color="#8435bc"/><stop offset="1" stop-color="#391064"/>
</radialGradient>
<linearGradient id="peridot" x2=".3" y2="1"><stop stop-color="#fffeb6"/><stop offset=".48" stop-color="#a8e073"/><stop offset="1" stop-color="#137052"/></linearGradient>
<path id="eggStone" d="M40 11C23 10 31 23 14 28C-6 34 4 65 28 60Q53 55 53 24Q53 13 40 11Z"/>
<path id="eggLeaves" d="M42 12Q46 1 54 3Q59 5 54 9Q51 9 49 14Q61 16 59 29L48 23L43 31L38 20L26 21Q29 10 42 12Z"/>
<clipPath id="eggCut"><use href="#eggStone"/></clipPath>
<path id="eggGlint" fill="#fffef0" d="M0-6 1-1 5 0 1 1 0 6-1 1-5 0-1-1Z"/>
</defs>
<g stroke-linejoin="round" stroke-linecap="round">
<use href="#eggStone" fill="url(#berry)" stroke="#87420e" stroke-width="3.5"/>
<g clip-path="url(#eggCut)">
 <path fill="#531288" d="M1 42 13 48 10 59ZM10 59 22 53 31 61ZM31 61 39 49 51 45ZM45 35 54 21 54 45ZM14 28 29 31 35 12Z"/>
 <path fill="#d897ff" d="M1 42 14 28 13 37ZM10 59 13 48 22 53ZM31 61 28 54 39 49ZM39 49 45 35 51 45ZM29 31 39 15 40 30Z"/>
 <path fill="#fcdeff" d="M5 36 19 26 25 30 14 33ZM17 57 22 53 29 54ZM42 45 49 39 45 35Z"/>
 <path fill="#7825ab" d="M2 39 13 37 13 48ZM22 53 28 54 31 61ZM45 35 40 30 53 23Z"/>
 <path fill="#fff" opacity=".22" d="M12 38 24 30 40 30 45 35 33 34 21 35Z"/>
</g>
<use href="#eggStone" fill="none" stroke="url(#eggGold)" stroke-width="2.25"/>
<use href="#eggLeaves" fill="url(#peridot)" stroke="#884510" stroke-width="3.3"/>
<path fill="#247350" d="M27 21 43 15 38 20ZM43 30 43 15 48 23ZM49 14 53 9 56 6 47 10ZM43 15 58 28 48 23Z"/>
<path fill="#edffac" d="M29 18 38 12 43 15ZM43 15 53 16 58 24Z"/>
<use href="#eggLeaves" fill="none" stroke="url(#eggGold)" stroke-width="2"/>
<circle cx="43" cy="15" r="2.5" fill="#fff2ce" stroke="#ca8428"/>
<path fill="none" stroke="white" stroke-width="2.6" d="M10 40Q11 36 16 34"/>
<use href="#eggGlint" x="19" y="32"/><use href="#eggGlint" transform="translate(46 38) scale(.66)"/>
<g transform="rotate(12 28 43)" stroke="#30113f">
 <path stroke="#ff89af" stroke-width="4.6" d="M15 46h3m21 0h3"/>
 <path stroke-width="4.3" d="M20 40v2m17-2v2"/>
 <path fill="none" stroke-width="2.5" d="M25 44q3.5 6 7 0"/>
 <path stroke="white" stroke-width="1.3" d="M19.5 39.7h.2m16.8 0h.2"/>
</g></g></svg>`
let hubbyMode=false,offline=false,preferredMode=false
// Carry existing preferences forward once, without overwriting newer choices.
function migratePreference(storage,setting){
 const key='aurea-'+setting
 if(storage.getItem(key)!==null)return
 const old=Object.keys(storage).find(k=>k.split('-').length===setting.split('-').length+1&&k.endsWith('-'+setting))
 if(old)storage.setItem(key,storage.getItem(old))
}
try{
 migratePreference(localStorage,'hubby-mode')
 migratePreference(localStorage,'search-open')
 migratePreference(sessionStorage,'reload-view')
}catch{}
function setHubbyMode(enabled,persist=true){
 preferredMode=enabled
 hubbyMode=offline||enabled
 $('wordmark').innerHTML=enabled?eggplantLogo+'Zaloupeau':originalBrand
 $('wordmark').classList.toggle('playful',enabled)
 document.title=enabled?originalTitle.replace('Auréa','Zaloupeau'):originalTitle
 $('siteIcon').href=enabled?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(eggplantLogo):originalIcon
 for(const meta of document.querySelectorAll('meta[name="application-name"],meta[name="apple-mobile-web-app-title"]'))meta.content=enabled?'Zaloupeau':'Auréa'
 $('hubbyMode').setAttribute('aria-checked',String(enabled))
 enabled=hubbyMode
 $('editor').classList.toggle('locked',enabled)
 $('recoverProducts').classList.toggle('locked',enabled)
 $('add').hidden=$('importBackup').hidden=$('upload').disabled=enabled
 if(persist)try{localStorage.setItem('aurea-hubby-mode',String(preferredMode))}catch{}
}
try{setHubbyMode(localStorage.getItem('aurea-hubby-mode')==='true')}catch{}
$('hubbyMode').onclick=()=>{setHubbyMode(!hubbyMode);render()}
function usesPans(kind,format){
 if(kind===settingKind)return false
 if(browPans(kind,format))return true
 if(!format)return kind==='Eyeshadow'||kind==='Aegyo sal'
 return ['Palette','Pressed single','Pressed powder'].includes(format)
}
function editorPans(){return usesPans($('kind').value,$('format').value)}

function unitLabel(i,count,pans){
 return pans?'Pan '+(i+1):count===1?'Shade':'Shade '+(i+1)
}
function displayShade(p,s,j){
 if(browPans(p.kind,p.format))return 'Pan '+(j+1)
 if(usesPans(p.kind,p.format))return s.n||'Pan '+(j+1)
 if(p.shades.length===1)return s.f==='Unknown'?'Shade':s.f
 return 'Shade '+(j+1)
}
function propertyFor(kind,format){
 if(kind==='Mascara'){
  if(format===lashTop)return {detail:'Top coat effect',values:['Curl hold','Gloss','Shimmer','Smudge protection','Waterproofing']}
  if(lashRole(format)==='lashBase')return {detail:'Primer effect',values:['Conditioning','Curl hold','Lengthening','Volumising']}
 }
 if(Object.hasOwn(fashionTypes,kind))return {detail:'Season',values:seasons}
 if(browPans(kind,format)||kind==='Eyebrow'&&['Pencil','Pen','Pomade'].includes(format))return specs.Contour
 return specs[kind]||specs.Other
}
const scentFamilies=p=>(p?.detail||'').split(',').map(x=>x.trim()).filter(Boolean)
function selectedScents(){
 return Array.from($('scentChoices').querySelectorAll?.('input:checked')||[],el=>el.value)
}
function summarizeScents(){
 const values=selectedScents()
 $('scentSummary').textContent=values.length>2?values[0]+' +'+(values.length-1):values.join(', ')||'Not specified'
 $('scentSummary').title=values.join(', ')
}
$('scentChoices').onchange=summarizeScents
$('scentMenu').onkeydown=e=>{
 if(e.key==='Escape'&&$('scentMenu').open){e.preventDefault();$('scentMenu').open=false;$('scentMenu').querySelector('summary').focus()}
}
$('editorBody').addEventListener?.('click',e=>{if(!e.target.closest('#scentPicker'))$('scentMenu').open=false})
function syncDetails(p){
 const spec=fashion?{forms:alphabetical(fashionTypes[$('kind').value])}:specs[$('kind').value]||specs.Other
 const optionList=values=>'<option value="">Not specified</option>'+opts(values)
 $('format').innerHTML=optionList(spec.forms)
 if($('kind').value==='Eyebrow'){
  $('format').innerHTML=optionList([])+'<optgroup label="Definition">'+opts(browDefinition)+'</optgroup><optgroup label="Styling">'+opts(browStyling)+'</optgroup>'
  $('format').value=p?.format==='Gel'?'Tinted gel':p?.format==='Palette'||p?.format==='Powder'&&p?.shades?.length>1?'Powder palette':p?.format||''
 }else $('format').value=p?.format??($('kind').value==='Aegyo sal'?'Palette':'')
 const property=propertyFor($('kind').value,$('format').value)
 $('detailName').textContent=property.detail
 $('detail').innerHTML=optionList(property.values)
 $('detail').value=p?.detail||''
 const fragrance=!fashion&&$('kind').value==='Fragrances'
 $('detailField').hidden=fashion||fragrance
 $('scentPicker').hidden=!fragrance
 $('scentMenu').open=false
 if(fragrance){
  const selected=scentFamilies(p)
  $('scentChoices').innerHTML=spec.values.map(v=>'<label><input type=checkbox value="'+v+'"'+(selected.includes(v)?' checked':'')+'>'+v+'</label>').join('')
  summarizeScents()
 }
 syncFormat()
}
function syncFormat(){
 const pans=editorPans(),scent=$('kind').value==='Fragrances'
 $('scentFields').hidden=$('scentFields').disabled=!scent
 $('fashionFields').hidden=!fashion
 const clearBrow=$('kind').value==='Eyebrow'&&$('format').value==='Clear gel'
 const fixed=clearFormat($('kind').value,$('format').value)
 $('clearField').hidden=scent||fashion
 $('pauseField').hidden=scent||fashion
 if(fixed)$('colourless').checked=true
 $('colourless').disabled=hubbyMode||fixed
 const clear=!scent&&!fashion&&$('colourless').checked
 $('colourField').hidden=scent||clearBrow
 $('makeupTools').hidden=$('insideAdd').hidden=scent||fashion||clear
 $('categoryHelp').hidden=scent||fashion
 $('formatName').textContent=fashion?'Item type':scent?'Concentration / type':'Product format'
 $('autoPans').hidden=$('gridPans').hidden=!pans
 $('coverText').textContent=fashion?'+ Item photo':scent?'+ Bottle photo':'+ Exterior photo'
 $('interiorText').textContent='+ Interior photo'
 const setting=$('kind').value===settingKind
 $('clearOptions').hidden=!clear||setting
 $('clearTexture').onchange()
 $('shadeEdits').classList.toggle('productFinish',setting)
 $('finishHelp').hidden=setting
 if(setting)$('bulkFinish').open=false
 $('categoryHelp').textContent=clear?'Applies without colour. No shade sampling needed.':$('kind').value==='Face primer'?'Sample the tint, or select Clear / colourless if the primer dries clear.':$('kind').value==='Aegyo sal'?(pans?'Scan the palette or tap each pan. Set each finish to distinguish soft shadows from sparkle.':'Sample each shade separately. For a dual-ended pencil, add both ends.'):$('kind').value==='Mascara'?'Choose the type and effect. Leave clear products without a shade. Add a swatch for coloured mascara.':clearBrow?'Clear gel needs no colour. Choose its hold and add a product photo.':
  $('kind').value==='Eyebrow'&&$('format').value==='Wax'?'Add a shade only for tinted wax. Leave clear wax without a shade.':setting?'Shades are optional. Skip sampling for clear sprays and translucent powders. For tinted powder, sample the product or add a shade manually.':editingBrowPans()?'Tap each brow colour to add it, or use Auto-detect pans or Grid.':pans?'Scan the open palette or tap individual pans.':'Photograph the product or a swatch to sample its colour, or add a shade manually.'
}
function refreshFormat(){
 photoAction=editingBrowPans()||!$('entries').children.length?'add':'select'
 showTiers();draw()
}
$('colourless').onchange=syncFormat
$('kind').onchange=()=>{$('colourless').checked=false;$('clearTexture').value='';syncDetails();if(fashion)updateCut();refreshFormat()}
$('format').onchange=()=>{
 if(fashion)updateCut()
 if($('colourless').disabled&&!hubbyMode)$('colourless').checked=false
 const property=propertyFor($('kind').value,$('format').value)
 if($('detailName').textContent!==property.detail)syncDetails({format:$('format').value})
 else syncFormat()
 refreshFormat()
}

configureCollection()
$('seasonFilter').innerHTML=opts(['All seasons',...seasons])
const allFinishes=alphabetical(new Set([...finishes,...specs[settingKind].values]))
$('finish').innerHTML=opts(['All finishes',...allFinishes])
let revision=-1,busy=false,reading=null;let items=[],mode=false,target='',current,cover='',openPhoto='',focusIndex=-1
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function rgb(c){return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16))}
// Compare colours in OKLab. Limit hue drift for distinct colour families.
function lab(hex){
 const [r,g,b]=rgb(hex).map(n=>n<=10?n/3294.6:((n/255+.055)/1.055)**2.4)
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b)
 const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b)
 const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
 return [.2104542553*l+.793617785*m-.0040720468*s,
  1.9779984951*l-2.428592205*m+.4505937099*s,
  .0259040371*l+.7827717662*m-.808675766*s]
}
let family=''
const families={Red:'#c83243',Pink:'#e785a2',Orange:'#ec8242',Yellow:'#e8bd36',Green:'#579364',Blue:'#5686c7',Purple:'#9254aa',Brown:'#89513a',Neutral:'#999491'}
function oklch(hex){
 const [lightness,a,b]=lab(hex)
 return {lightness,chroma:Math.hypot(a,b),hue:(Math.atan2(b,a)*180/Math.PI+360)%360}
}
function colourFamily(hex,coordinates=oklch(hex)){
 const {lightness,chroma,hue}=coordinates
 if(chroma<.019||lightness<.12)return 'Neutral'
 if(hue>=33&&hue<78){
  if(lightness<.54||(lightness<.8&&chroma<.125*lightness))return 'Brown'
  return 'Orange'
 }
 if(hue>=78&&hue<122)return 'Yellow'
 if(hue>=122&&hue<188)return 'Green'
 if(hue>=188&&hue<280)return 'Blue'
 if(hue>=280&&hue<330)return 'Purple'
 if(hue>=330&&hue<350)return 'Pink'
 return lightness>=.71||(lightness>=.55&&chroma<.125)?'Pink':'Red'
}
const matchLimit=.075
function distance(c,reference){
 if(!reference)return 0
 const [L,a,b]=lab(c),[T,x,y]=reference
 const chroma=Math.hypot(a,b),wanted=Math.hypot(x,y)
 if(Math.min(chroma,wanted)>.022&&a*x+b*y<chroma*wanted*Math.cos(Math.PI/6))return Infinity
 return Math.hypot(L-T,1.25*(a-x),1.25*(b-y))
}
function matchList(shades,showCount){
 if(!shades.length)return ''
 const count=showCount?'<b>'+shades.length+(shades.length===1?' match':' matches')+'</b>':''
 return count+shades.map(s=>'<i role="img" aria-label="'+esc(s.n).replaceAll('"','&quot;')+'" style="--swatch:'+s.c+'"></i>').join('')
}
// Rotate only tall photos in wide cards. A near-square frame needs little cropping.
if(typeof window!=='undefined'){
 $('grid').addEventListener('load',event=>{
  const img=event.target
  if(!img.matches('.art > img'))return
  img.classList.toggle('portrait',img.naturalHeight>img.naturalWidth*1.1)
  img.classList.remove('photoPending')
  img.nextElementSibling?.remove()
 },true)
 $('grid').addEventListener('error',event=>{
  const img=event.target
  if(!img.matches('.art > img'))return
  if(img.dataset.original){
   img.src=img.dataset.original
   delete img.dataset.original
   return
  }
  const message=document.createElement('span')
  message.className='photoMissing'
  message.textContent='Photo unavailable'
  img.parentElement.replaceChildren(message)
 },true)
}
function updateGridPhoto(img){
 const next=gridPhoto(img.dataset.original)
 if(img.getAttribute('src')!==next)img.src=next
}
function gridPhoto(src){
 const size=selecting||galleryViews[fashion?2:0]?400:600
 return src.replace(/^\/photo\/([a-f0-9]{64})$/,'/thumb/'+size+'/$1')
}
function art(p,j,matches){
 if(p.kind==='Fragrances'&&!p.cover)return '<div class=bottle aria-hidden="true"></div>'
let s=p.shades[j],a=p.shades.slice(0,12),cols=Math.min(4,a.length),w=Math.min(37,Math.floor(134/Math.ceil(a.length/cols))-6)
if(p.cover||p.openPhoto){
 const original=p.cover||p.openPhoto,src=gridPhoto(original)
 const fallback=src===original?'':' data-original="'+original+'"'
 return '<img class=photoPending loading=lazy decoding=async alt="Product" src="'+src+'"'+fallback+'><span class=photoSheen aria-hidden="true"></span>'
}
if(isFashion(p))return wardrobeCard(p.kind)
if((p.kind==='Eyebrow'||p.kind==='Mascara')&&!s)return '<div class=bottle aria-hidden="true"></div>'
if(p.kind===settingKind&&!s)return /spray/i.test(p.format)?'<div class=bottle aria-hidden="true"></div>':'<div class="pan blush" style="--c:var(--nacre)"></div>'
if(!usesPans(p.kind,p.format)&&!(p.kind==='Lip'&&(!p.format||p.format==='Lipstick')))return '<div class=shadeDisc style="--c:'+s.c+'"></div>'
if(a.length===1||p.kind==='Lip')return '<div class="pan '+(p.kind==='Lip'?'lip':'blush')+'" style="--c:'+s.c+'"></div>'
return '<div class=case style="grid-template-columns:repeat('+cols+','+w+'px)">'+a.map((x,i)=>'<div class="pan '+(reflectiveFinishes.includes(x.f)?'shine ':'')+'" style="height:'+w+'px;--c:'+x.c+(matches.includes(i)?';outline:2px solid white':'')+'"></div>').join('')+'</div>'
}
const filterKey=value=>String(value??'').trim().toLowerCase()
function filterOptions(id,label,values){
 const select=$(id),selected=select.value
 const labels=[label,...values]
 if(select.options?.length===labels.length&&labels.every((name,i)=>select.options[i].textContent===name))return selected
 const options=labels.map((name,i)=>{
  const option=document.createElement('option')
  option.textContent=name
  option.value=i?filterKey(name):''
  return option
 })
 select.replaceChildren(...options)
 select.value=options.some(o=>o.value===selected)?selected:''
 return select.value
}
$('brandFilter').onchange=$('seriesFilter').onchange=$('placeFilter').onchange=$('availabilityFilter').onchange=()=>render()
function productTitle(p){return p.name?.trim()||productType(p)||p.kind}
function productType(p){
 if(p.kind==='Eyebrow'&&p.format==='Palette')return 'Powder palette'
 if(p.kind==='Eyebrow'&&p.format==='Gel')return 'Tinted gel'
 return p.format?.trim()
}
const stockFields=['backupCount','refillCount']
function validStock(p){
 return stockFields.every(key=>p[key]===undefined||Number.isSafeInteger(p[key])&&p[key]>=0)
}
function stockLabel(p){
 return stockFields.map((key,i)=>{
  const n=p[key]
  return n?n+' '+(i?'refill':'backup')+(n===1?'':'s'):''
 }).filter(Boolean).join(' · ')
}
function readStock(){
 return Object.fromEntries(stockFields.map(key=>[key,Number($(key).value)]))
}
function updateStockSummary(){
 const counts=readStock()
 const label=validStock(counts)&&stockLabel(counts)
 $('stockSummary').textContent=label?' · '+label:''
}
for(const key of stockFields)$(key).oninput=updateStockSummary
function cardHeading(p){
 const line=[p.brand,isFashion(p)?'':p.series].filter(Boolean).join(' \u00b7 ')
 const code=p.colourLabel?'<span class=productCode>'+esc(p.colourLabel)+'</span>':''
 const heading=productTitle(p)
 const types=[p.kind,productType(p)].filter((v,i,all)=>v&&byName(v,heading)!==0&&all.findIndex(t=>byName(t,v)===0)===i).join(' · ')
 const caption=[types,p.setAside?'Set aside':'',stockLabel(p)].filter(Boolean).map(text=>'<div class=cardType>'+esc(text)+'</div>').join('')
 const title=esc([line,heading,p.colourLabel,types,isFashion(p)?seasonLabel(p):p.detail].filter(Boolean).join(' / ')).replaceAll('"','&quot;')
 return '<div class=cardLabel title="'+title+'"><div class=brand>'+esc(line)+'</div><h3><span>'+esc(heading)+'</span>'+code+'</h3>'+caption+'</div>'
}
function cardDetails(p,matches){
 if(isFashion(p)){
  const set=wardrobeSets.get(p.setId)
  const badge=set?'<span role="button" tabindex="0" class=setBadge aria-label="View set '+attrText(set.name)+'"><svg width="22" height="14" viewBox="0 0 22 14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="7" cy="7" r="5"/><circle cx="15" cy="7" r="5"/></svg><span>'+esc(set.name)+'</span> · '+set.pieces.length+'</span>':''
  return (p.colours||[]).map(c=>'<i class=wardSwatch style="background:'+c+'"></i>').join('')+'<small>'+esc([p.size,p.material,seasonLabel(p),p.wearState,p.quantity>1?'× '+p.quantity:''].filter(Boolean).join(' · '))+'</small>'+badge
 }
 if(p.kind==='Fragrances'){
  const info=[p.detail,p.volume&&p.volume+' ml',p.remaining!==''&&p.remaining!=null?p.remaining+'% left':'']
  return '<small>'+esc(info.filter(Boolean).join(' / '))+'</small>'
 }
 const formatLabel=(!p.shades.length||p.kind==='Mascara')&&p.detail?'<small>'+esc(p.detail)+'</small>':''
 if(isClear(p))return formatLabel+'<div class=matches>'+clearChip(surfaceFinish(p))+'</div>'
 const indices=matches.length?matches:p.shades.map((_,i)=>i)
 const swatches=indices.map(id=>({c:p.shades[id].c,n:colourFamily(p.shades[id].c)+' '+p.shades[id].c}))
 return formatLabel+'<div class=matches>'+matchList(swatches,matches.length>0)+'</div>'
}
const commonSort={brand:'Brand',kind:'Category',name:'Product name A–Z',reverse:'Product name Z–A'}
const sortChoices={...commonSort,series:'Series'}
const sortViews=[
 {...sortChoices,most:'Most shades',fewest:'Fewest shades'},
 {...sortChoices,dark:'Dark to light',light:'Light to dark',finish:'Finish',similar:'Similarity'},
 {...commonSort,setName:'Set',format:'Item type',detail:'Season',size:'Size',material:'Material'}
]
const sortKeys=['','','']
for(const [i,choices] of sortViews.entries()){
 try{
  const key=localStorage.getItem('aurea-sort-'+i)
  if(Object.hasOwn(choices,key))sortKeys[i]=key
 }catch{}
}
function currentSort(){
 const i=fashion?2:Number(mode),select=$('sortOrder'),choices=sortViews[i]
 const label=target?'Closest match':mode?'Similarity + lightness':'Last added first'
 const options='<option value="">'+label+'</option>'+Object.entries(choices)
  .filter(([key,name])=>name!==label&&!(target&&key==='similar')).sort((a,b)=>byName(a[1],b[1]))
  .map(([key,name])=>'<option value="'+key+'">'+name+'</option>').join('')
 if(select.innerHTML!==options)select.innerHTML=options
 const key=target&&sortKeys[i]==='similar'?'':sortKeys[i]
 select.value=choices[key]===label?'':key
 return key
}
$('sortOrder').onchange=()=>{
 const i=fashion?2:Number(mode)
 sortKeys[i]=$('sortOrder').value
 try{localStorage.setItem('aurea-sort-'+i,sortKeys[i])}catch{}
 render()
}
function sortResults(rows,key){
 if(!key||key==='similar')return rows.sort((a,b)=>a.d-b.d)
 if(key==='light'||key==='dark'){
  for(const row of rows)row.lightness=lab(row.s.c)[0]
  return rows.sort((a,b)=>(a.lightness-b.lightness)*(key==='light'?-1:1))
 }
 rows.sort((a,b)=>{
  const name=byName(productTitle(a.p),productTitle(b.p))
  if(key==='reverse')return -name
  if(key==='name')return name
  if(key==='most'||key==='fewest')return (a.p.shades.length-b.p.shades.length)*(key==='most'?-1:1)||name
  const value=row=>(key==='finish'?row.s.f:key==='detail'&&isFashion(row.p)?seasonLabel(row.p):row.p[key])?.trim()||''
  const x=value(a),y=value(b)
  return Number(!x)-Number(!y)||byName(x,y)||name
 })
}
// Squared OKLab distance in polar coordinates. Hue wraps at 360° and
// contributes less when either colour is nearly neutral.
function shadeGap(a,b){
 const arc=Math.sin((a.hue-b.hue)*Math.PI/360)
 return (a.lightness-b.lightness)**2+(a.chroma-b.chroma)**2+4*a.chroma*b.chroma*arc*arc
}
function orderBySimilarity(tiles){
 // Start at the lightest shade and follow the nearest unused colour.
 // Sorting first makes ties stable regardless of product insertion order.
 tiles.sort((a,b)=>b.lightness-a.lightness||a.hue-b.hue||a.chroma-b.chroma)
 for(let i=1;i<tiles.length-1;i++){
  const last=tiles[i-1]
  let best=i,gap=shadeGap(last,tiles[i])
  for(let j=i+1;j<tiles.length&&gap>0;j++){
   const candidate=shadeGap(last,tiles[j])
   if(candidate<gap){gap=candidate;best=j}
  }
  if(best!==i)tiles.splice(i,0,tiles.splice(best,1)[0])
 }
}
// Keep every inversion within five OKLCH lightness points. Start in
// lightness order, then reverse short runs to smooth both joins at once.
function orderGradient(tiles){
 tiles.sort((a,b)=>b.lightness-a.lightness||a.hue-b.hue||a.chroma-b.chroma)
 const rise=(a,b)=>b?Math.max(0,b.lightness-a.lightness)**2:0
 const gap=(a,b)=>b?shadeGap(a,b)+rise(a,b):0
 for(let pass=0;pass<6;pass++){
  let changed=false
  for(let i=1;i<tiles.length-1;i++){
   const left=tiles[i-1],first=tiles[i]
   let low=first.lightness,high=low,best=i,gain=0,reverseCost=0
   for(let j=i+1;j<Math.min(i+32,tiles.length);j++){
    const last=tiles[j],right=tiles[j+1]
    low=Math.min(low,last.lightness)
    high=Math.max(high,last.lightness)
    if(high-low>.05)break
    reverseCost+=rise(last,tiles[j-1])-rise(tiles[j-1],last)
    // Internal colour distances are unchanged by reversing the run.
    // Penalise uphill movement so tiny colour gains don't cause zigzags.
    const improvement=gap(left,first)+gap(last,right)-gap(left,last)-gap(first,right)
    const score=improvement-reverseCost
    if(score>gain+1e-10){gain=score;best=j}
   }
   if(best!==i){
    tiles.splice(i,best-i+1,...tiles.slice(i,best+1).reverse())
    changed=true
   }
  }
  if(!changed)break
 }
}
function shadeLibrary(rows){
 // Keep each tile's original result index so a sorted tile opens the right pan.
 const groups=new Map()
 const order=target?['Closest matches']:Object.keys(families)
 for(const name of order)groups.set(name,[])
 rows.forEach(({s},index)=>{
  const coords=target?null:oklch(s.c)
  const key=target?'Closest matches':colourFamily(s.c,coords)
  groups.get(key).push({index,...coords})
 })
 let html=''
 for(const [name,tiles] of groups){
  if(!tiles.length)continue
  if(!target&&!sortKeys[1])orderGradient(tiles)
  else if(!target&&sortKeys[1]==='similar')orderBySimilarity(tiles)
  const cards=tiles.map(({index})=>{
   const {s,p}=rows[index]
   const label=[productTitle(p),p.colourLabel].filter(Boolean).join(' \u00b7 ')
   const details=[p.extraPhotos?.length&&s.point?'Photo '+((s.tier??0)+1):'',s.f==='Unknown'?'':s.f].filter(Boolean).join(' \u00b7 ')
   return '<button class="shadeTile" data-row="'+index+'"><span class=shadePaint style="--paint:'+s.c+'">'+finishIcon(s.f)+'</span><span class=shadeText><b>'+esc([p.brand,p.series].filter(Boolean).join(' \u00b7 '))+'</b><span>'+esc(label)+'</span><small>'+esc(details)+'</small></span></button>'
  }).join('')
  const heading=family?'':'<div class=shadeHeading><h2>'+name+'</h2>'+(tiles.length===rows.length?'':'<b>'+tiles.length+'</b>')+'</div>'
  html+='<section class=shadeGroup>'+heading+'<div class=shadeTiles style="--tiles:'+tiles.length+'">'+cards+'</div></section>'
 }
 return html
}
function setSearchOpen(open,hair=false){
 const [panel,button,clear,active,key]=hair?
  ['hairPanel','hairToggle','hairClear','hairActive','aurea-hair-search-open']:
  ['filterPanel','filterToggle','clearFilters','activeFilters','aurea-search-open']
 $(panel).hidden=!open
 $(button).setAttribute('aria-expanded',String(open))
 $(clear).hidden=open||!$(active).textContent
 try{localStorage.setItem(key,String(open))}catch{}
}
$('hairToggle').onclick=()=>setSearchOpen($('hairPanel').hidden,true)
try{setSearchOpen(localStorage.getItem('aurea-hair-search-open')!=='false',true)}catch{}
try{setSearchOpen(localStorage.getItem('aurea-search-open')!=='false')}catch{}
$('filterToggle').onclick=()=>setSearchOpen($('filterPanel').hidden)
$('clearFilters').onclick=reset
const galleryKeys=['aurea-gallery','aurea-shade-gallery','aurea-fashion-gallery']
const galleryViews=galleryKeys.map(key=>{
 try{return localStorage.getItem(key)==='true'}catch{return false}
})
// Product objects are replaced on edits. Keep their measurements only for the current layout.
const cardSizes=new WeakMap()
let productWindow=null
function showProducts(rows){
 const grid=$('grid')
 const info=({p,matches})=>'<div class=info>'+cardDivider+''+cardHeading(p)+cardDetails(p,matches)+'</div>'
 const content=row=>{
  const {p,i,s,j,matches}=row
  if(isClear(p)&&!p.cover)return '<div class="art clearChip">'+clearCrystal+finishIcon(surfaceFinish(p))+'</div>'+info(row)
  return '<div class="art" style="--c:'+(s?.c||'transparent')+';--bg:'+(['#f6dee6','#fae7dc','#ece1ef','#f4e8de'][i%4])+'">'+(art(p,j,matches))+'</div>'+info(row)
 }
 if(rows.length<24||typeof IntersectionObserver==='undefined'||typeof ResizeObserver==='undefined'){
  grid.innerHTML=rows.map((row,r)=>'<button class=card data-row="'+r+'">'+content(row)+'</button>').join('')
  return
 }
 // Keep native focus, scrolling and grid placement even when a card's contents are offscreen.
 grid.innerHTML=rows.map(({p},r)=>'<button class=card data-row="'+r+'" aria-label="'+attrText([p.brand,isFashion(p)?p.setName:p.series,productTitle(p),p.colourLabel].filter(Boolean).join(' · '))+'"></button>').join('')
 const cards=Array.from(grid.children)
 const mounted=new Set()
 function mount(card){
  if(mounted.has(card)){
   const img=card.querySelector('img[data-original]')
   if(img)updateGridPhoto(img)
   return
  }
  card.innerHTML=content(rows[card.dataset.row])
  card.removeAttribute('aria-label')
  mounted.add(card)
 }
 const labels=cards.map(card=>card.getAttribute('aria-label'))
 function release(card){
  if(!mounted.delete(card))return
  card.setAttribute('aria-label',labels[card.dataset.row])
  card.replaceChildren()
 }
 let observer,width
 function layout(){
  observer?.disconnect()
  width=grid.clientWidth
  const compact=grid.classList.contains('gallery')
  // Cache each card's own minimum height, never its stretched row height.
  // CSS can then regroup cards after sorting without leaving gaps or clipping text.
  const pending=[]
  const layoutKey=[width,innerWidth,document.fonts?.status].join('/')
  cards.forEach((card,i)=>{
   card.style.minHeight=''
   if(compact)return
   const row=rows[i]
   // Match labels and swatches take the same space for equal match counts.
   let saved=cardSizes.get(row.p)
   if(saved?.layout!==layoutKey){
    saved={layout:layoutKey,heights:new Map()}
    cardSizes.set(row.p,saved)
   }
   const height=saved.heights.get(row.matches.length)
   if(height){
    card.style.minHeight=height
    return
   }
   card.style.alignSelf='start'
   if(!mounted.has(card))card.innerHTML='<div class=art></div>'+info(row)
   pending.push({card,row,saved})
  })
  // Batch layout reads before removing the temporary measuring content.
  for(const entry of pending)entry.height=entry.card.getBoundingClientRect().height+'px'
  for(const {card,row,saved,height} of pending){
   saved.heights.set(row.matches.length,height)
   card.style.alignSelf=''
   card.style.minHeight=height
   if(!mounted.has(card))card.replaceChildren()
  }
  observer=new IntersectionObserver((entries,current)=>{
   if(current!==observer)return
   for(const {target,isIntersecting} of entries){
    if(isIntersecting)mount(target)
    else release(target)
   }
  },{rootMargin:Math.max(550,Math.round(innerHeight*.85))+'px 0px'})
  cards.forEach(card=>observer.observe(card))
 }
 const resize=new ResizeObserver(()=>{
  if(grid.clientWidth&&grid.clientWidth!==width)layout()
 })
 resize.observe(grid)
 productWindow={layout,dispose(){resize.disconnect();observer?.disconnect();observer=null}}
 layout()
 if(document.fonts?.status==='loading')document.fonts.ready.then(()=>{if(productWindow?.layout===layout&&!grid.classList.contains('gallery'))layout()})
}
let selecting=false,batchRows=[],batchLibrary
const selectedItems=new Set()
function endSelection(){
 selecting=false
 batchRows=[]
 batchLibrary=null
 selectedItems.clear()
 if($('batchDialog').open)$('batchDialog').close()
 $('batchBar').hidden=true
}
function paintSelection(){
 const visible=batchRows.filter(row=>selectedItems.has(row.p)).length
 const count=selectedItems.size,hidden=count-visible
 $('batchCount').textContent=count+' selected'+(hidden?' · '+hidden+' outside filters':'')
 $('batchDelete').disabled=$('batchEdit').disabled=$('batchClear').disabled=!count
 $('batchAll').disabled=visible===batchRows.length
 $('batchAll').textContent='Select all ('+batchRows.length+')'
 for(const card of $('grid').querySelectorAll('.card[data-row]')){
  card.setAttribute('aria-pressed',String(selectedItems.has(batchRows[card.dataset.row].p)))
 }
}
$('selectItems').onclick=()=>{
 if(hubbyMode||mode||playing||busy)return
 selecting=true
 batchLibrary=items
 render()
 $('batchAll').focus({preventScroll:true})
}
$('batchCancel').onclick=()=>{endSelection();render()}
$('batchAll').onclick=()=>{for(const row of batchRows)selectedItems.add(row.p);paintSelection()}
$('batchClear').onclick=()=>{selectedItems.clear();paintSelection()}
$('batchClose').onclick=()=>$('batchDialog').close()
function batchFields(products){
 const fields=[['place',"Where it’s stored"]]
 if(fashion)fields.push(['size','Size'],['material','Material'])
 else{

  if(products.every(p=>p.kind!=='Fragrances'))fields.push(['setAside','Availability'])
 }
 return fields
}
function batchPatch(){
 const patch={}
 for(const field of $('batchFields').querySelectorAll('[data-field]')){
  const key=field.dataset.field,value=field.value.trim()
  if(key==='setAside'){
   if(value)patch[key]=value==='pause'
  }else if($('erase-'+key).checked)patch[key]=''
  else if(value)patch[key]=value
 }
 return patch
}
function batchUpdate(source,selected,patch){
 const order=source.reduce((max,p)=>Math.max(max,placeOrder(p)),0)+1
 return source.map(p=>{
  if(!selected.has(p))return p
  const next={...p,...patch}
  if('place' in patch&&patch.place!==p.place)next.placeOrder=order
  if(next.setAside===false)delete next.setAside
  return next
 })
}
function previewBatch(){
 const patch=batchPatch()
 const changed=[...selectedItems].filter(p=>Object.keys(patch).some(k=>patch[k]!== (k==='setAside'?!!p[k]:p[k]||''))).length
 $('batchChanges').textContent=changed?changed+' will change':'No changes'
 $('batchApply').disabled=!changed
}
$('batchDelete').onclick=()=>{
 if(!selecting||!selectedItems.size||hubbyMode||busy||items!==batchLibrary)return
 const count=selectedItems.size
 const hidden=count-batchRows.filter(row=>selectedItems.has(row.p)).length
 const label=(fashion?'fashion item':'product')+(count===1?'':'s')
 const warning=hidden?'\n\n'+hidden+' selected outside the current filters.':''
 if(!confirm('Delete '+count+' selected '+label+' from your collection?'+warning+'\n\nThis cannot be undone.'))return
 writeShared(items.filter(p=>!selectedItems.has(p)),null,true)
}
$('batchEdit').onclick=()=>{
 if(!selecting||!selectedItems.size||hubbyMode)return
 $('batchHint').textContent=$('batchCount').textContent+'. Blank fields stay unchanged. Choose Clear to remove a value.'
 $('batchFields').innerHTML=batchFields([...selectedItems]).map(([key,label])=>{
  if(key==='setAside')return '<label>Availability<select data-field=setAside><option value="">Keep current</option><option value=use>Available for Playground</option><option value=pause>Set aside</option></select></label>'
  const options=suggestions(key).map(v=>'<option value="'+attrText(v)+'"></option>').join('')
  return '<div class=batchLine><label>'+label+'<input data-field="'+key+'" list="values-'+key+'" placeholder="Keep current" autocomplete=off></label><datalist id="values-'+key+'">'+options+'</datalist><label><input type=checkbox id="erase-'+key+'"> Clear</label></div>'
 }).join('')
 previewBatch()
 $('batchDialog').showModal()
}
$('batchFields').oninput=e=>{
 if(e.target.type==='checkbox')e.target.closest('.batchLine').querySelector('[data-field]').disabled=e.target.checked
 previewBatch()
}
$('batchForm').onsubmit=e=>{
 e.preventDefault()
 if(!selecting||busy||hubbyMode||items!==batchLibrary||$('batchApply').disabled)return
 const next=batchUpdate(items,selectedItems,batchPatch())
 writeShared(next,null,true)
}

function syncGallery(){
 const toggle=$('galleryToggle'),compact=selecting||galleryViews[fashion?2:Number(mode)]
 toggle.setAttribute('aria-label',mode?'Compact shade grid':'Photo grid')
 toggle.setAttribute('aria-pressed',String(compact))
 toggle.title=mode?(compact?'Show shade details':'Show swatches only'):(compact?'Show product details':'Show photos only')
 $('grid').className=mode?(compact?'shades compact':'shades'):(compact?'gallery':'')
}
$('galleryToggle').onclick=()=>{
 const i=fashion?2:Number(mode)
 galleryViews[i]=!galleryViews[i]
 syncGallery()
 if(productWindow)productWindow.layout()
 else if(!mode)document.querySelectorAll('#grid img[data-original]').forEach(updateGridPhoto)
 try{localStorage.setItem(galleryKeys[i],String(galleryViews[i]))}catch{}
}
let playing=false,playKind='Eyeshadow',playRows=[],look=[],previousLook=null
const playKinds=kinds.filter(k=>k!=='Fragrances')
const lookKey='aurea-playground'
try{
 const saved=JSON.parse(sessionStorage.getItem(lookKey))
 if(Array.isArray(saved))look=saved.filter(x=>x&&playKinds.includes(x.kind)&&typeof x.name==='string'&&typeof x.detail==='string'&&(/^#[0-9a-f]{6}$/i.test(x.c)||x.c===null))
}catch{}
$('lookFamily').innerHTML='<option value="">All colours</option>'+opts(alphabetical([...Object.keys(families),'Clear']))
$('lookDetails').open=typeof matchMedia!=='function'||!matchMedia('(max-width:760px)').matches
const attrText=value=>esc(value).replaceAll('"','&quot;')
const shadePhotos=new Map()
function playSources(list,photos){
 photos?.clear()
 const seen=new Map()
 return list.filter(p=>playKinds.includes(p.kind)&&(p.shades?.length||isClear(p))).map(p=>{
  const name=[p.brand,p.series,productTitle(p),p.colourLabel].filter(Boolean).join(' · ')
  // Keep existing saved look keys independent of the display fallback.
  const keyName=[p.brand,p.series,p.name?.trim()||p.kind,p.colourLabel].filter(Boolean).join(' · ')
  const base=JSON.stringify([p.kind,keyName,p.format,p.place])
  const copy=(seen.get(base)||0)+1
  seen.set(base,copy)
  // Reserve the copy number so identical products retain their look keys.
  if(p.archivedAt||p.setAside)return null
  const exterior=p.cover?{photo:{src:p.cover}}:null
  if(photos&&exterior)photos.set(JSON.stringify([base,copy]),exterior)
  return {kind:p.kind,name,format:p.format,finish:p.detail,surface:surfaceFinish(p),place:p.place,key:JSON.stringify([base,copy]),shades:(p.kind==='Mascara'&&!p.shades.length?[{c:null,f:surfaceFinish(p)}]:p.shades).map((s,j)=>{
   if(photos){
    const photo=s.tier?p.extraPhotos?.[s.tier-1]:{src:p.openPhoto,whiteRef:p.whiteRef}
    const source=p.shades.length>1?(photo?.src?{photo,shade:s}:exterior):exterior
    if(source)photos.set(JSON.stringify([base,copy,j,s.c]),source)
   }
   if(p.kind==='Mascara'){
    const format=p.format||'Regular mascara',role=lashRole(format)
    const detail=p.detail||''
    return {key:JSON.stringify([base,copy,j,s.c]),kind:p.kind,name,format,role,detail,place:p.place||'',productKey:JSON.stringify([base,copy]),effect:p.detail,c:s.c,
     label:role==='lashBase'?'Base':role==='lashTop'?'Top coat':'Mascara',finish:s.f==='Unknown'?'':s.f}
   }
   const finish=s.f==='Unknown'?'':s.f
   const detail=[p.kind==='Face primer'&&p.detail,stylingBrow(p)&&p.detail&&p.detail+' hold',finish,p.extraPhotos?.length&&s.point?'Photo '+((s.tier??0)+1):''].filter(Boolean).join(' · ')
   return {key:JSON.stringify([base,copy,j,s.c]),productKey:JSON.stringify([base,copy]),kind:p.kind,name,detail,place:p.place||'',finish,format:p.format,purpose:['Aegyo sal','Face primer'].includes(p.kind)?p.detail:undefined,c:s.c}
  })}
 }).filter(Boolean)
}

// Style profiles describe placement, finish and relative contrast. Colours come from the inventory.
const aesthetics=[
 {name:'Goth',eyes:[3,6],layers:{tail:0.42,pop:0.18,hollow:0.32},
  tail:'Sharpen the arch and taper the tail to a point.',pop:'Keep the flush muted and close to the outer cheek.',hollow:'Deepen only the hollow nearest the ear for an angular shadow.',
  mood:'Smoked edges and sharp definition',weights:[34,22,30,4],face:[64,22,9,5],lipTip:'a deep, opaque lip',
  wash:'Press colour close to the upper lashes. Blend upwards until a soft smoky edge shows when you look straight ahead.',depth:'Press the darkest shade along the outer half of the upper lashes. Smudge outwards into a short point.',blush:'Diffuse just a trace below the outer cheekbone.',Lip:'Define the edges, then fill in for a strong, even lip.'},
 {name:'Y2K',eyes:[1,5],layers:{tail:0.2,pop:0.27,hollow:0},
  tail:'Keep the tail fine and elongated.',pop:'Tap the brighter colour over the apples and fade into the sheer base.',
  mood:'Frosted lids and glossy highlights',weights:[55,13,6,17],face:[62,7,15,16],lipTip:'a high-shine gloss',
  wash:'Press a slim ribbon of frost just above the upper lashes. Open your eyes and build only where the colour disappears.',gleam:'Tap a small flash above the inner third of the upper lashes. Keep the brightest spot low.',blush:'Pat a sheer flush on the apples of the cheeks.',Lip:'Concentrate shine in the middle of the lips.'},
 {name:'Bold',eyes:[2,7],layers:{tail:0.35,pop:0.32,hollow:0.25},
  tail:'Define the arch with a clean, angled tail.',pop:'Sweep a narrow band toward the temple, leaving the centre soft.',hollow:'Add a short angled shadow at the outer cheek and blend upward.',
  mood:'Vivid colour and graphic contrast',weights:[51,16,17,6],face:[67,12,15,6],lipTip:'a soft lip tint to keep the eyes in focus',
  wash:'Build a vivid band from the upper lashes outwards. Check the visible width on both eyes before intensifying it.',depth:'Mark the tip of a short wing with your eyes open. Connect it to the outer lashes and fill the small triangle.',blush:'Sweep a light layer high along the cheekbones.'},
 {name:'Natural',eyes:[1,3],layers:{tail:0.14,pop:0.16,hollow:0},
  tail:'Fill only gaps in the tail with fine strokes.',pop:'Tap a tiny amount into the centre of the flush and diffuse thoroughly.',
  mood:'Sheer layers and soft definition',weights:[69,22,0,0],face:[72,8,17,3],lipTip:'a lightly tinted balm',
  wash:'Sweep a sheer layer along the upper lash line. Use what is left on the brush to fade it upwards.',crease:'Smudge a little along the outer third of the upper lashes. Soften the edge with a clean brush.',blush:'Blend a thin layer into the centre of the cheeks, fading outward.'},
 {name:'Soft glam',eyes:[2,6],layers:{tail:0.28,pop:0.34,hollow:0.2},
  tail:'Feather through the outer third and brush through to soften.',pop:'Blend the deeper tone up the outer cheek into the lighter wash.',hollow:'Blend a little beneath the outer cheekbone, keeping the edge hazy.',
  mood:'Blended depth with a satin spotlight',weights:[45,24,12,10],face:[65,14,14,7],lipTip:'a satin lipstick',
  crease:'Blend from the outer lash roots towards the outer edge of the iris. Use small circles to fade the colour upwards.',gleam:'Tap a narrow satin accent just above the lashes at the inner edge of the iris. Soften the edges with a fingertip.',blush:'Blend up and back toward the temples, just above the contour.'},
 {name:'Coquette',eyes:[2,5],layers:{tail:0.2,pop:0.42,hollow:0},
  tail:'Keep the tail soft and gently rounded.',pop:'Press a round pop of colour onto the apples inside the lighter halo.',
  mood:'Doll-like eyes and a flushed cheek',weights:[59,14,5,13],face:[60,5,26,9],lipTip:'a soft stain with a glossy centre',
  wash:'Blend a soft arc along the upper lashes, slightly taller above the pupil. Check the rounded shape with your eyes open.',depth:'Keep the accent close to the outer lashes for a delicate flick.',blush:'Build a rounded flush on the apples, then soften its edges.',Lip:'Tap colour at the centre and blur it toward the edges.'}
]

const steps={
 'Face primer':['Prime','After skincare and sunscreen have settled, smooth a thin layer over the areas that need priming. Let it set before applying your base.'],
 Foundation:['Base','Check the shade at your jawline. If it blends in, smooth a thin layer from the centre outward.'],
 Concealer:['Conceal','Check the shade against your skin. Tap a small amount where needed and blend the edges.'],
 Contour:['Contour','Only if slightly deeper than your skin, softly shade under the cheekbones and blend upward.'],
 hollow:['Contour depth',''],
 Blush:['Blush',''],
 pop:['Blush accent',''],
 'Highlighter/Illuminator':['Highlight','Tap a little along the tops of the cheekbones, above the blush.'],
 Eyebrow:['Brows','Check against your brow hair. Use short, light strokes only where sparse.'],
 tail:['Brow tail',''],
 browStyle:['Brow styling','Brush a little through the hairs in their natural direction. Keep the front light.'],
 wash:['Lid wash','Start at the upper lash line and blend upwards until a thin veil of colour shows with your eyes open.'],
 contrast:['Colour block','Place the contrasting colour from the outer edge of the iris to the outer corner. Keep the edges distinct.'],
 crease:['Outer blend','Start at the outer third of the upper lash line. Blend outwards and slightly up, keeping the colour deepest at the lash roots.'],
 depth:['Depth','Press into the outer lash roots and taper towards the outer edge of the iris.'],
 transition:['Soft edge','With a fluffy brush, skim this lighter shade along the top edge of the colour. Stop once the edge looks soft with your eyes open.'],
 gleam:['Light','Tap a pinpoint of shine just above the lashes, slightly inward from the pupil.'],
 aegyoShade:['Aegyo sal · shadow','Smile to find the raised crescent below your lashes. Trace a faint, short line beneath it and soften the lower edge.'],
 aegyoLight:['Aegyo sal · brighten','Smile and lightly brighten the raised crescent just below your lower lashes. Taper at both ends.'],
 aegyoGleam:['Aegyo sal · glint','Tap a tiny glint on the raised area below the pupil. Keep it off the waterline.'],
 lower:['Lower lash accent','Sweep a thin veil beneath the outer third of the lower lashes and connect it to the outer corner.'],
 inner:['Inner corner','Tap a tiny point of light at the inner corner and blend onto the inner lid.'],
 Eyeliner:['Liner','With eyes open, mark where the flick should end. Draw back towards the outer upper lashes, keeping the line thin. Blink to check for transfer.'],
 lashBase:['Lash base','Comb on a thin layer before mascara. Follow the base instructions for drying time.'],
 lashes:['Mascara','Brush from roots to tips and separate the lashes.'],
 lashTop:['Lash top coat','Finish with a light coat over mascara, following the product directions.'],
 lipEdge:['Lip liner','Trace the outer edge lightly and feather the line inward before adding lip colour.'],
 Lip:['Lips','Apply a single layer, then blot to keep the eyes in focus.'],
 lipTop:['Gloss topper','Tap clear gloss onto the centre of both lips, then spread it lightly towards the edges.'],
 setting:['Set','Press a light layer onto areas that need shine control.']
}
// Reuse the original shade key so the photo and selection stay linked.
function aegyoLiner(x){
 if(x.kind!=='Eyeliner'||!['Gel liner','Gel pot','Pencil','Retractable pencil','Kohl'].includes(x.format))return false
 const {lightness,chroma}=oklch(x.c)
 return lightness>=.72&&chroma<=.115
}
function asAegyo(x){
 return x.kind==='Eyeliner'?{...x,kind:'Aegyo sal'}:x
}
// Compare the intended shade with a replacement, not with the base colour.
function paletteMatch(a,b){
 if(a.finish!==b.finish||a.kind!==b.kind)return false
 const powder=x=>!x.format||['Palette','Powder palette','Pressed single','Pressed powder','Powder'].includes(x.format)
 if(a.format!==b.format&&!(powder(a)&&powder(b)))return false
 const brow=a.kind==='Eyebrow'
 return Math.abs(a.lightness-b.lightness)<=(brow?.025:.035)&&
  shadeGap(a,b)<=(brow?.03:.045)**2&&tintDistance(a,b)<=(brow?.022:.032)
}
function tintDistance(a,b){
 return Math.sqrt(Math.max(0,shadeGap(a,b)-(a.lightness-b.lightness)**2))
}
function clearPick(p){
 return {key:p.key,kind:p.kind,name:p.name,place:p.place,format:p.format,purpose:p.kind==='Face primer'?p.finish:undefined,c:null,finish:p.surface||'',label:'Clear',
  detail:[...new Set([p.finish,p.surface].filter(Boolean))].join(' · ')}
}
function createCombo(sources,style,prior=[],random=Math.random,onePalette=false){
 const theme=aesthetics[style],name=theme.name,result=[]
 const products=sources.map(p=>p.shades.map(x=>({...x,...(x.c?oklch(x.c):{}),shine:reflectiveFinishes.includes(x.finish)})))
 const pool=products.flat()
 const owner=new Map()
 products.forEach((shades,i)=>shades.forEach(x=>owner.set(x.key,i)))
 sources.forEach((p,i)=>owner.set(p.key,i))
 const previousProducts=new Set(prior.map(x=>owner.get(x.productKey||x.key)))
 for(const item of prior)if(item.clearFinish)previousProducts.add(owner.get(item.clearFinish.key))
 const used=new Set(prior.map(x=>x.key))
 // A category can draw from one multi-shade product or the pool of singles.
 function compatible(first,x){
  if(!onePalette||!first?.c||!x.c)return true
  const a=owner.get(first.key),b=owner.get(x.key)
  return a===b||products[a].length===1&&products[b].length===1
 }
 function allowed(kind,x){
  return !onePalette||compatible(result.find(y=>y.kind===kind&&y.c),x)
 }
 const available=kind=>pool.filter(x=>x.kind===kind)
 // Hue is unreliable for nearly neutral shades. Compare the chromatic component only.
 const tint=(a,b)=>a&&b?tintDistance(a,b):0
 // Weight each product by its best compatible candidate, then choose within it.
 // A large palette should not win just because it has more pans or pairs.
 function drawWeighted(rows){
  if(rows.length===1)return rows[0]
  const sorted=rows.sort((a,b)=>a.weight-b.weight)
  let ticket=random()*sorted.reduce((sum,r)=>sum+r.weight,0)
  for(const row of sorted)if((ticket-=row.weight)<0)return row
  return sorted.at(-1)
 }
 function sample(candidates,role,width=.055){
  if(!candidates.length)return
  const best=candidates.reduce((v,r)=>Math.min(v,r.cost),Infinity)
  const groups=new Map(),last=prior.find(x=>x.role===role)
  for(const row of candidates){
   const gap=(row.cost-best)/width
   if(gap>3.5)continue
   const id=owner.get(row.x.key)
   if(!groups.has(id))groups.set(id,{rows:[],weight:0})
   const group=groups.get(id)
   const fit=Math.exp(-gap)
   group.weight=Math.max(group.weight,fit)
   const repeat=used.has(row.x.key)||last?.c===row.x.c
   group.rows.push({...row,weight:fit*(repeat?.12:1)})
  }
  const groupsList=Array.from(groups,([id,group])=>{
   if(previousProducts.has(id))group.weight*=role==='Eyebrow'?.035:.16
   return group
  })
  return drawWeighted(drawWeighted(groupsList).rows)
 }
 // Keep the normal style draw, then look only among pans eligible for this step.
 function preferPalette(pick,candidates){
  const target=pick.x
  if(!['Eyeshadow','Blush'].includes(target.kind))return target
  const palette=x=>products[owner.get(x.key)].length>1&&(!x.format||usesPans(x.kind,x.format))
  const open=new Set(result.filter(x=>x.kind===target.kind&&palette(x)).map(x=>owner.get(x.key)))
  if(open.has(owner.get(target.key))||(!open.size&&palette(target)))return target
  let choice=target,best=Infinity
  for(const {x,cost} of candidates){
   if(!palette(x)||open.size&&!open.has(owner.get(x.key)))continue
   if(cost>pick.cost+.035||!paletteMatch(target,x))continue
   const gap=shadeGap(target,x)
   if(gap<best){choice=x;best=gap}
  }
  return choice
 }
 function choose(kind,role,weight,score,test=()=>true){
  if(!weight)return
  const candidates=available(kind).filter(x=>allowed(kind,x)&&test(x)).map(x=>({x,cost:score(x)}))
  const pick=sample(candidates,role)
  if(!pick)return
  const x=preferPalette(pick,candidates)
  result.push({...x,role,style:name,weight})
  return result[result.length-1]
 }
 const [low,high]=theme.eyes
 const limit=low+Math.floor(random()*(high-low+1))
 const [wash,crease,depth,gleam]=theme.weights
 const shadows=available('Eyeshadow')
 const lights=shadows.map(x=>x.lightness).sort((a,b)=>a-b)
 const level=q=>lights[Math.floor(q*(lights.length-1))]
 const lid=choose('Eyeshadow','wash',wash,x=>{
  const l=x.lightness,c=x.chroma
  const matte=x.finish==='Pearlescent'? .08:x.shine? .21:0
  const glitter=x.finish==='Glitter'? .4:0
  switch(name){
   case 'Goth':return Math.abs(l-level(.19))+matte+c*.45+glitter
   case 'Y2K':return Math.abs(l-level(.8))+(x.shine?0:.32)+glitter-c*.3
   case 'Bold':return -2*c+glitter
   case 'Natural':return Math.abs(l-level(.68))+2.4*c+matte
   case 'Coquette':return Math.abs(l-level(.83))+matte+glitter
   default:return Math.abs(l-level(.65))+c*.7+matte
  }
 })
 if(lid){
  const distinct=x=>result.length<limit&&result.every(y=>y.key!==x.key&&shadeGap(x,y)>.0012)
  const addLight=()=>choose('Eyeshadow','gleam',gleam,x=>tint(lid,x)*1.5-x.lightness*.6+(x.finish==='Glitter'&&name!=='Y2K'? .1:0),
   x=>distinct(x)&&x.shine&&x.lightness>=lid.lightness-.04)
  const frost=['Y2K','Coquette'].includes(name)||(name==='Soft glam'&&random()<.5)
  if(frost)addLight()
  const step=name==='Natural'? .085:name==='Goth'? .09:.14
  if(name==='Bold'&&(limit>=5||random()<.6)){
   choose('Eyeshadow','contrast',20,x=>-tint(lid,x)-x.chroma,
    x=>distinct(x)&&x.chroma>.075&&tint(lid,x)>.12&&x.finish!=='Glitter')
  }
  const mid=choose('Eyeshadow','crease',crease,x=>Math.abs(lid.lightness-step-x.lightness)+tint(lid,x)*.85+(x.shine? .22:0),
   x=>distinct(x)&&x.lightness<lid.lightness-.035&&x.finish!=='Glitter')
  if(!mid)choose('Eyeshadow','crease',crease,x=>Math.abs(x.lightness-lid.lightness-.13)+tint(lid,x)+(x.shine? .22:0),
   x=>distinct(x)&&x.lightness>lid.lightness+.035&&x.finish!=='Glitter')
  const edge=name==='Goth'?level(0):name==='Bold'?level(.07):level(.22)
  choose('Eyeshadow','depth',depth,x=>Math.abs(x.lightness-edge)+tint(lid,x)*1.2+(x.shine? .2:0),
   x=>distinct(x)&&x.lightness<(mid||lid).lightness-.045&&!['Glitter','Metallic','Multichrome'].includes(x.finish))
  if(!frost)addLight()
  // Spend any remaining slots on small accents suited to the look.
  const creaseTone=result.find(x=>x.role==='crease')||lid
  const transition=()=>choose('Eyeshadow','transition',10,
   x=>Math.abs(x.lightness-creaseTone.lightness-.12)+tint(creaseTone,x)+x.chroma,
   x=>distinct(x)&&!x.shine&&x.lightness>creaseTone.lightness+.035&&x.chroma<.115&&tint(creaseTone,x)<.14)
  const lowerTone=result.find(x=>x.role==='contrast')||lid
  const lower=()=>choose('Eyeshadow','lower',name==='Goth'?9:5,
   x=>Math.abs(x.lightness-lowerTone.lightness)+tint(lowerTone,x),
   x=>distinct(x)&&x.finish!=='Glitter'&&tint(lowerTone,x)<.14&&Math.abs(x.lightness-lowerTone.lightness)<.22)
  const inner=()=>choose('Eyeshadow','inner',4,
   x=>tint(lid,x)*.5-x.lightness+(x.shine?0:.1),
   x=>distinct(x)&&x.finish!=='Glitter'&&x.lightness>=Math.max(.72,lid.lightness-.02)&&x.chroma<.13)
  const accents={
   Goth:[lower,transition,inner],Y2K:[inner,lower],Bold:[lower,inner,transition],
   Natural:[transition],'Soft glam':[transition,inner,lower],Coquette:[inner,transition]
  }
  for(const add of accents[name]){
   if(result.length>=limit)break
   add()
  }
  // Keep the total eye area stable as the number of colours changes.
  const scale=theme.weights.reduce((a,b)=>a+b,0)/result.reduce((a,x)=>a+x.weight,0)
  for(const x of result)x.weight*=scale
 }
 const [baseSize,sculpt,flush,glow]=theme.face
 const match=available('Foundation').find(x=>used.has(x.key))||available('Foundation')[0]
 // Keep skin matches stable across rerolls and preserve a manually chosen shade.
 const concealers=available('Concealer')
 const selected=concealers.find(x=>prior.some(y=>y.key===x.key&&!y.style))
 const closest=match&&concealers.filter(x=>shadeGap(x,match)<=.12**2)
  .sort((a,b)=>shadeGap(a,match)-shadeGap(b,match))[0]
 const concealer=selected||closest||(!match&&(concealers.find(x=>used.has(x.key))||concealers[0]))
 const concealSize=name==='Natural'?3:5
 if(match)result.push({...match,role:'Foundation',style:name,weight:baseSize-(concealer?concealSize:0)})
 if(concealer)result.push({...concealer,role:'Concealer',style:name,weight:concealSize})
 // Split the original area only when a compatible partner exists.
 function layer(base,role,fraction,maxGap,maxTint,allowShine=false){
  if(!base||!fraction)return
  const share=Math.max(1,base.weight*fraction)
  let partner=choose(base.kind,role,share,
   x=>tint(base,x)+Math.abs(base.lightness-x.lightness-maxGap*.55),
   x=>x.key!==base.key&&(allowShine||!x.shine)&&x.finish!=='Glitter'&&
    base.lightness-x.lightness>=.035&&base.lightness-x.lightness<=maxGap&&tint(base,x)<=maxTint&&
    (role!=='hollow'||!match||match.lightness-x.lightness<=.25)&&
    (role!=='lipEdge'||x.format==='Lip liner'))
  // When the roll picked the accent first, look for a lighter base underneath it.
  if(!partner&&(role==='pop'||role==='hollow'&&(!match||match.lightness-base.lightness<=.25))&&base.finish!=='Glitter'){
   partner=choose(base.kind,role,share,x=>tint(base,x)+Math.abs(x.lightness-base.lightness-.1),
    x=>x.finish!=='Glitter'&&(allowShine||!x.shine)&&(!match||role!=='hollow'||x.lightness<match.lightness)&&x.lightness-base.lightness>=.035&&x.lightness-base.lightness<=maxGap&&tint(base,x)<=maxTint)
   if(partner){
    const original={...base}
    Object.assign(base,partner,{role:original.role,weight:original.weight})
    Object.assign(partner,original,{role,weight:share})
   }
  }
  if(partner)base.weight-=share
 }
 const target=match?match.lightness-.105:.59
 let contour=choose('Contour','Contour',sculpt,x=>Math.abs(x.lightness-target)+x.chroma+(x.shine? .3:0),x=>!match||x.lightness<match.lightness)
 // Allow a close photographic mismatch only as a single, conditional skin check.
 if(!contour&&match){
  const deepest=available('Contour').filter(x=>!x.shine&&x.lightness<=match.lightness+.06)
   .sort((a,b)=>a.lightness-b.lightness)[0]
  if(deepest)contour=choose('Contour','Contour',sculpt,()=>0,x=>x===deepest)
  if(contour)contour.checkDepth=true
 }
 if(!contour?.checkDepth&&!contour?.shine)layer(contour,'hollow',theme.layers.hollow,.14,.045)
 const cheek=choose('Blush','Blush',flush,x=>tint(lid,x)+(name==='Coquette'?-x.chroma*.5:x.chroma*.45)+(x.shine? .06:0)-.38*x.lightness)
 layer(cheek,'pop',theme.layers.pop,.21,.105,true)
 choose('Highlighter/Illuminator','Highlighter/Illuminator',glow,x=>tint(cheek||lid,x)-x.lightness*.5+(x.shine===(name==='Natural'||name==='Goth')? .14:0))
 // A powder duo can borrow a tail shade if its own pans miss the intended depth or finish.
 const [frontLevel,contrast]={
  Goth:[.43,.17],Y2K:[.61,.09],Bold:[.49,.15],
  Natural:[.58,.065],'Soft glam':[.54,.11],Coquette:[.63,.075]
 }[name]
 const targetFront=frontLevel+((lid?.lightness??.55)-.55)*.18
 // Echo the lid and cheek undertones without copying saturated pigments.
 const browTint=x=>[lid,cheek].reduce((sum,tone)=>tone?
  sum+tint(x,{...tone,chroma:Math.min(.045,tone.chroma)}):sum,0)
 const browCost=(x,level)=>Math.abs(x.lightness-level)+browTint(x)*.65+x.chroma*.35+(x.shine?.5:0)
 const browOptions=[]
 const browPowders=available('Eyebrow').filter(x=>browPans(x.kind,x.format))
 function browTails(front,local){
  if(onePalette||!browPans(front.kind,front.format)||!local.length||!local[0])return local
  const depthError=x=>Math.abs(front.lightness-x.lightness-contrast)
  const suitable=(x,tolerance)=>!x.shine&&front.lightness-x.lightness>=.035&&depthError(x)<=tolerance&&tint(front,x)<=.065
  const own=local.filter(x=>suitable(x,.06))
  if(own.length)return own
  // Keep a slightly imperfect pair if the alternative is also a poor fit.
  const score=x=>depthError(x)+tint(front,x)+browCost(x,targetFront-contrast)*.5
  const better=browPowders.filter(x=>suitable(x,.09))
  const best=better.sort((a,b)=>score(a)-score(b))[0]
  if(!best)return local
  const close=local.filter(x=>front.lightness-x.lightness>=.035&&paletteMatch(best,x)&&score(x)<=score(best)+.035)
  return close.length?close:[best]
 }
 for(const shades of products){
  if(shades[0]?.kind!=='Eyebrow'||stylingBrow(shades[0]))continue
  const colours=new Set(shades.map(x=>x.c.toLowerCase()))
  for(const front of shades){
   const tails=colours.size>1?shades.filter(x=>x.lightness<=front.lightness&&x.c.toLowerCase()!==front.c.toLowerCase()):[null]
   for(const tail of browTails(front,tails)){
    const gap=tail?front.lightness-tail.lightness:0
    const cost=tail?(browCost(front,targetFront)+browCost(tail,targetFront-contrast))/2+
     Math.abs(gap-contrast)*.55+tint(front,tail)*.35:browCost(front,targetFront-contrast*.4)
    const powder=browPans(front.kind,front.format)
    const preferred=name==='Y2K'?['Pencil','Pen'].includes(front.format):
     name==='Goth'?!!tail||front.format==='Pencil':name==='Bold'||name==='Natural'||powder
    browOptions.push({x:front,front,tail,cost:cost+(preferred?0:.09)})
   }
  }
 }
 // Styling is optional. Compare tinted products to the selected brow, not the eye shadow.
 let bestBrow=sample(browOptions,'Eyebrow',.09)
 const stylers=sources.filter(stylingBrow)
 const soft=['Natural','Coquette','Y2K'].includes(name)
 const strong=['Goth','Bold'].includes(name)
 const gelOnly=name==='Natural'&&stylers.some(p=>p.shades.length)&&random()<.15
 const shouldStyle=!bestBrow||gelOnly||stylers.length&&random()<(strong?.85:soft?.6:.75)
 const stylingOptions=shouldStyle?stylers.flatMap(p=>{
  const desired=strong?'Strong':soft?'Light':'Medium'
  const holdCost=p.finish===desired?0:p.finish==='Medium'||!p.finish?.03:.065
  if(!p.shades.length)return [{x:p,cost:holdCost+(strong?.08:.015)}]
  const front=bestBrow?.front,tail=bestBrow?.tail||front
  return products[owner.get(p.key)].flatMap(x=>{
   if(x.shine)return []
   if(gelOnly&&(Math.abs(x.lightness-targetFront)>.17||x.chroma>.13))return []
   if(!front||gelOnly)return [{x,cost:holdCost+browCost(x,targetFront)}]
   if(!compatible(front,x))return []
   const tintGap=Math.min(tint(front,x),tint(tail,x))
   const depth=strong?tail.lightness:(front.lightness+tail.lightness)/2
   if(tintGap>.075||x.lightness<tail.lightness-(soft?.035:.075)||
     x.lightness>front.lightness+.09||soft&&front.lightness-x.lightness>.13)return []
   return [{x,cost:holdCost+tintGap+Math.abs(depth-x.lightness)*.6}]
  })
 }):[]
 const styler=sample(gelOnly?stylingOptions.filter(r=>r.x.c):stylingOptions,'browStyle')?.x
 if(gelOnly&&styler)bestBrow=null
 if(bestBrow){
  const {front,tail}=bestBrow,total=name==='Goth'?7:5
  const styleShare=styler?.c?Math.max(1,total*(tail?.15:.2)):0
  const accent=tail?Math.max(1,(total-styleShare)*theme.layers.tail):0
  result.push({...front,role:'Eyebrow',style:name,weight:total-styleShare-accent})
  if(tail)result.push({...tail,role:'tail',style:name,weight:accent})
  if(styleShare)result.push({...styler,role:'browStyle',style:name,weight:styleShare})
 }else if(styler?.c)result.push({...styler,role:'browStyle',style:name,weight:4})
 // Work relative to the matched base when available. Keep the fold shadow soft.
 const skin=match?.lightness??.75
 const bright=Math.min(.97,skin+.085)
 const aegyo=available('Aegyo sal').concat(available('Eyeliner').filter(aegyoLiner))
 const sparkle=x=>x.shine||x.purpose==='Sparkle'||x.format==='Liquid glitter'
 function accent(role,weight,test,score){
  const candidates=aegyo.filter(x=>allowed('Aegyo sal',x)&&test(x)&&!result.some(y=>y.key===x.key)).map(x=>({x,cost:score(x)}))
  const picked=sample(candidates,role)?.x
  if(picked)result.push({...asAegyo(picked),style:name,role,weight})
  return picked
 }
 const light=accent('aegyoLight',name==='Coquette'?6:4,
  x=>!sparkle(x)&&x.purpose!=='Shading'&&x.format!=='Shadow liner'&&x.lightness>=skin-.015&&x.chroma<.135,
  x=>Math.abs(x.lightness-bright)+tint(x,lid)*.4+(x.kind==='Eyeliner'?.085:0))
 const samePalette=x=>light&&owner.get(light.key)===owner.get(x.key)?-.07:0
 accent('aegyoShade',2,x=>x.kind==='Aegyo sal'&&!sparkle(x)&&x.purpose!=='Brightening'&&
  x.lightness<skin-.025&&x.lightness>=skin-.26&&x.chroma<.11&&(x.chroma<.035||x.hue<95||x.hue>325),
  x=>Math.abs(x.lightness-skin+.12)+x.chroma*.5+samePalette(x))
 if(name!=='Natural')accent('aegyoGleam',['Y2K','Coquette'].includes(name)?2:1,
  x=>sparkle(x)&&x.purpose!=='Shading'&&x.lightness>=skin-.1&&x.chroma<.16,
  x=>tint(lid,x)*.6+Math.abs(x.lightness-bright)+samePalette(x)+(x.finish==='Glitter'&&!['Bold','Y2K'].includes(name)?.1:0))
 choose('Eyeliner','Eyeliner',name==='Goth'?9:4,x=>x.lightness+tint(lid,x)*.5,x=>!aegyoLiner(x)&&!result.some(y=>y.key===x.key))
 // A primer or seal alone is not a substitute for a main coat.
 const mascara=available('Mascara')
 const effects={Goth:['Volumising','Lifting'],Bold:['Volumising','Lengthening'],
  Y2K:['Separating','Lengthening'],Natural:['Defining','Separating'],
  'Soft glam':['Lifting','Lengthening'],Coquette:['Curling','Lengthening']}[name]
 const lashPick=(xs,role,score)=>sample(xs.map(x=>({x,cost:score(x)})),role)?.x
 const main=lashPick(mascara.filter(x=>x.role==='lashes'),'lashes',x=>{
  const effect=effects.includes(x.effect)?0:.065
  if(!x.c)return effect+(name==='Natural'?.015:.15)
  const colour=name==='Bold'?tint(x,lid)*.45-x.chroma*.4:Math.abs(x.lightness-(strong?.24:soft?.44:.35))*.42+tint(x,lid)*.38
  return effect+colour
 })
 if(main){
  const other=mascara.filter(x=>compatible(main,x)&&owner.get(x.key)!==owner.get(main.key))
  const base=lashPick(other.filter(x=>x.role==='lashBase'||x.format===lashMulti),'lashBase',x=>{
   if(x.format===lashCurl||x.format===lashMulti||x.effect==='Curl hold')return 0
   return effects.includes(x.effect)?.015:.065
  })
  const top=lashPick(other.filter(x=>compatible(base,x)&&(x.role==='lashTop'||x.format===lashMulti)&&owner.get(x.key)!==owner.get(base?.key)
   &&main.format!=='Tubing mascara'&&!(main.format==='Waterproof mascara'&&x.effect==='Waterproofing')
   &&(!x.c||main.c&&tint(x,main)<.1&&Math.abs(x.lightness-main.lightness)<.23)),
   'lashTop',x=>x.effect==='Shimmer'&&!['Bold','Y2K'].includes(name)?.16:0)
  if(base&&main.format!=='Clear mascara'&&(name!=='Natural'||random()<.35))result.push({...base,key:base.format===lashMulti?base.key+'-base':base.key,role:'lashBase',style:name,weight:1})
  result.push({...main,role:'lashes',style:name,weight:strong?6:soft?3:4})
  if(top&&main.format!=='Clear mascara'&&name!=='Natural')result.push({...top,key:top.format===lashMulti?top.key+'-top':top.key,role:'lashTop',style:name,weight:1})
 }
 const lip=choose('Lip','Lip',100,x=>{
  const gloss=x.finish==='Gloss'||x.format==='Lip gloss'
  const emphasis=name==='Goth'?x.lightness*1.6:name==='Y2K'?(gloss?-.4:0):tint(cheek||lid,x)
  const subtle=name==='Natural'||name==='Bold'
  return emphasis+(subtle?x.chroma*.55+(x.format==='Lip balm'?-.07:0):0)+(x.format==='Lip liner'? .4:0)
 })
 if(lip&&lip.format!=='Lip liner'&&['Goth','Y2K','Soft glam'].includes(name))layer(lip,'lipEdge',name==='Y2K'?.22:.14,.24,.11)
 // A clear topper adds a step without adding a colour to the preview.
 if(lip&&['Lipstick','Liquid lipstick','Lip tint','Lip crayon',''].includes(lip.format||'')&&lip.finish!=='Gloss'){
  const playful=['Y2K','Bold','Goth'].includes(name)
  const glosses=sources.filter(p=>p.kind==='Lip'&&p.format==='Lip gloss'&&!p.shades.length&&
   (playful||!p.surface||['Gloss','Pearlescent','Shimmer'].includes(p.surface)))
  const chance={Y2K:1,Coquette:.7,'Soft glam':.4,Bold:.35,Goth:.2}[name]||0
  if(glosses.length&&chance&&random()<chance){
   const topper=sample(glosses.map(x=>({x,cost:name==='Y2K'&&!reflectiveFinishes.includes(x.surface)?.06:0})),'lipTop').x
   result.push({...clearPick(topper),role:'lipTop',style:name,weight:1})
  }
 }
 // Primer sits under the base. Keep a chosen tint, and prefer subtle tints near the base shade.
 const primers=[...available('Face primer'),...sources.filter(p=>p.kind==='Face primer'&&!p.shades.length).map(clearPick)]
 const preferredPrimer=primers.find(x=>prior.some(y=>!y.style&&y.key===x.key))
 const primer=preferredPrimer||sample(primers.map(x=>{
  const tintCost=x.c&&match&&x.purpose!=='Colour correcting'?Math.sqrt(shadeGap(x,match))*.45:0
  const luminous=['Illuminating','Brightening'].includes(x.purpose)
  const effectCost=luminous&&['Goth','Natural'].includes(name)||x.purpose==='Mattifying'&&['Coquette','Y2K'].includes(name)?.09:0
  return {x,cost:tintCost+effectCost}
 }),'Face primer')?.x
 if(primer)result.push({...primer,role:'Face primer',style:name,weight:match?2:5})
 // Include clear sprays and colourless powders in the guide only.
 const preferred={Goth:['Matte','Soft-focus'],Bold:['Matte','Satin'],Natural:['Natural','Satin'],
  Y2K:['Dewy','Radiant'],Coquette:['Radiant','Dewy'],'Soft glam':['Soft-focus','Satin']}[name]
 const finishesForLook=sources.filter(p=>p.kind===settingKind).flatMap(p=>{
  const finishCost=preferred.includes(p.finish)?0:!p.finish?.12:p.finish==='Matte'&&preferred.includes('Dewy')?.16:.09
  if(!p.shades.length)return [{x:p,cost:finishCost}]
  return p.shades.map(x=>({x,cost:finishCost+(match?Math.sqrt(shadeGap(oklch(x.c),match))*.45:0)}))
 })
 if(styler&&!styler.c&&result.length){
  const anchor=result.find(x=>x.role==='Eyebrow')||result[0]
  anchor.clearBrow={finish:styler.surface,key:styler.key,name:styler.name,detail:[styler.finish&&styler.finish+' hold'].filter(Boolean).join(' · '),place:styler.place||'',role:'browStyle',style:name}
 }
 const finalStep=sample(finishesForLook,'setting')
 if(finalStep){
  const x=finalStep.x
  if(x.c)result.push({...x,role:'setting',style:name,weight:3})
  else if(result.length)result[0].clearFinish={key:x.key,name:x.name,format:x.format,finish:x.finish,place:x.place}
 }
 return result
}

function photoFor(x){
 return shadePhotos.get(x.key)||(x.format===lashMulti&&shadePhotos.get(x.key.replace(/-(base|top)$/,'')))
}
function guideDetail(x){
 return (x.detail||'').split(' · ').filter(part=>part!==x.finish).join(' · ')
}
function lookSwatch(x,i,detail=x.detail){
 const chip=!x.c?clearChip(x.finish):'<i class=lookChip style="background:'+(x.c||'transparent')+'">'+finishIcon(x.finish)+'</i>'
 const source=photoFor(x)
 if(!source||i<0)return chip
 const extra=x===look[i].clearBrow?'clearBrow':x===look[i].clearFinish?'clearFinish':''
 const label=attrText('View '+(source.shade?'interior':'exterior')+' photo of '+x.name+(!x.c?' (clear)':'')+' '+(detail||''))
 return '<button type="button" data-photo="'+i+'" data-extra="'+extra+'" aria-label="'+label+'" title="'+label+'">'+chip+'</button>'
}
let photoRequest=0
$('shadePhoto').onclose=()=>{photoRequest++;$('shadeCanvas').width=0}
$('shadePhoto').querySelector?.('button')?.addEventListener('click',()=>$('shadePhoto').close())
function openShadePhoto(x){
 return openProductPhoto(photoFor(x),()=>look.some(y=>y===x||y.clearBrow===x||y.clearFinish===x))
}
function exteriorFor(product){
 return product.cover?{photo:{src:product.cover}}:shadePhotos.get(product.productKey||product.key)
}
async function openProductPhoto(source,stillCurrent){
 if(!source)return
 const {photo,shade}=source,dialog=$('shadePhoto'),surface=$('shadeCanvas')
 const request=++photoRequest,img=new Image()
 img.src=photo.src
 try{await img.decode()}catch{
  if(request===photoRequest)alert('Unable to load the product photo. Check your connection and try again.')
  return
 }
 if(request!==photoRequest||!playing||!stillCurrent())return
 surface.width=img.naturalWidth;surface.height=img.naturalHeight
 const brush=surface.getContext('2d')
 brush.drawImage(img,0,0)
 if(validReference(photo.whiteRef))balanceCanvas(surface,surface,photo.whiteRef)
 if(shade?.point){
  const radius=Math.max(1,Math.round(Math.min(surface.width,surface.height)*(shade.area||.038)))
  ring(shade.point,radius,brush)
 }
 dialog.showModal()
}
function placeTag(place){
 if(!place?.trim())return ''
 return '<span class="placeTag"><svg width="10" height="12" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M8 18Q1 10 1 7.8a7 7 0 0 1 14 0Q15 10 8 18Z"/><circle cx="8" cy="7.5" r="2.3"/></svg>'+esc(place.trim())+'</span>'
}
function setGuideSteps(open){
 for(const step of $('lookGuide').querySelectorAll?.('li details')||[])step.open=open
}
$('lookGuide').onclick=e=>{
 const action=e.target.closest('[data-steps]')
 if(action)setGuideSteps(action.dataset.steps==='expand')
}
function drawGuide(){
 const guide=$('lookGuide')
 const style=look.find(x=>typeof x.style==='string')?.style
 const theme=aesthetics.find(a=>a.name===style)
 guide.hidden=!theme
 if(!theme){guide.innerHTML='';return []}
 const has=k=>look.some(x=>x.kind===k)
 const lineWith=look.filter(x=>['wash','crease','depth'].includes(x.role)&&!x.shine).sort((a,b)=>a.lightness-b.lightness)[0]
 const guideItems=look.flatMap(x=>{
  const entries=[x]
  if(x.clearBrow)entries.push(x.clearBrow)
  if(x.clearFinish)entries.push(Object.assign(x.clearFinish,{role:'setting',style:x.style}))
  return entries
 })
 const ordered=Object.keys(steps).map(role=>guideItems.find(x=>x.role===role&&x.style===style)).filter(Boolean)
 const openRoles=new Set(Array.from(guide.querySelectorAll?.('li details[open]')||[],step=>step.dataset.role))
 const cards=ordered.map(x=>{
  const [title,direction]=steps[x.role]
  let text=x.role==='Blush'?theme.blush:theme[x.role]||direction
  if(x.role==='Eyebrow'&&look.some(y=>y.role==='tail'))text='Check against your brow hair. Feather the lighter shade from the front to the arch.'
  if(x.role==='browStyle'&&x.format==='Wax')text='Use a spoolie to smooth a small amount of wax through the brows and shape the hairs.'
  if(x.role==='Eyebrow'&&!look.some(y=>y.role==='tail')&&browPans(x.kind,x.format))text='Use an angled brush to fill sparse areas with light strokes of powder.'
  if(x.role==='Face primer'){
   const action=x.format==='Spray'?'Mist lightly following the bottle directions.':x.purpose==='Colour correcting'?'Tap a thin layer only where the tint helps even out discolouration.':x.purpose==='Gripping'?'Pat on a thin layer and wait until it feels tacky.':x.purpose==='Mattifying'?'Smooth a thin layer over areas prone to shine.':'Smooth a thin layer over the areas that need priming.'
   text='After skincare and sunscreen have settled, apply primer. '+action+(x.purpose==='Gripping'&&x.format!=='Spray'?'':' Let it set before the next step.')
  }
  if(x.role==='Contour'&&x.checkDepth)text='Optional · This pan photographed lighter than the foundation. Test it on your cheek first. If it creates a soft shadow, blend upward under the cheekbone. Otherwise skip it.'
  if(x.role==='Contour'&&look.some(y=>y.role==='hollow'))text='Check both colours against your skin. Blend this softer shadow under the cheekbone first.'
  if(x.role==='lower'&&style==='Goth')text='Smudge beneath the lower lashes, keeping the deepest smoke at the outer corner.'
  if(x.role==='lower'&&style==='Bold')text='Draw a narrow stripe under the outer lashes to echo the colour on the lid.'
  if(x.role==='wash'&&x.shine&&style!=='Y2K')text+=' Keep the shine in a narrow band near the lashes.'
  if(x.role==='Eyeliner'&&style==='Natural')text='Dot colour between the outer upper lash roots. Check with eyes open and stop once the lashes look fuller.'
  if(x.role==='crease'&&x.lightness>look.find(y=>y.role==='wash')?.lightness)text='Feather this lighter shade along the upper edge of the lid colour to soften the transition.'
  if(x.role==='crease'&&x.shine)text='Keep the reflective colour low, close to the outer upper lashes. Blend sideways in a short stroke.'
  if(x===lineWith&&!has('Eyeliner'))text+=theme.name==='Goth'?' Extend the outer upper lashes with a dark, sharply angled flick of shadow.':' Smudge a little along the outer upper lashes for soft definition.'
  if(x.role==='Lip'&&look.some(y=>y.role==='lipTop'))text='Apply a thin layer of lip colour and let it settle before adding gloss.'
  if(x.role==='Lip'&&x.format==='Lip liner')text='Trace the lip edge and feather inward.'
  if(x.role==='lashBase'&&(x.format===lashCurl||x.effect==='Curl hold'))text='After curling, comb a light layer from the roots upwards to hold the lift before mascara.'
  if(x.role==='lashes')text=theme.name==='Coquette'?'Lift the centre lashes upwards for a rounded, fluttery shape.':theme.name==='Natural'?'Use one light coat and separate the lashes.':theme.name==='Goth'||theme.name==='Bold'?'Concentrate colour at the roots and fan the outer lashes outward.':direction
  if(x.role==='setting'&&/spray/i.test(x.format))text='Mist lightly to finish, following the product directions.'
  const detail=[x.name,guideDetail(x)].filter(Boolean).join(' · ')
  const index=look.findIndex(y=>y===x||y.clearBrow===x||y.clearFinish===x)
  return '<li>'+lookSwatch(x,index,guideDetail(x))+'<details data-role="'+x.role+'"'+(openRoles.has(x.role)?' open':'')+'><summary><span><b>'+title+'</b> · '+placeTag(x.place)+esc(detail)+'</span></summary><p>'+text+'</p></details></li>'
 }).join('')
 const notes=[]
 if(has('Eyeshadow')||has('Eyeliner'))notes.push('Look straight into a mirror at eye level with your brows relaxed. Check each layer with both eyes open and adjust each side for the same visible width.')
 if(has('Foundation'))notes.push('To use a different base, pick your match under Foundation before generating again.')
 if(!has('Foundation')&&!has('Face primer'))notes.push('Start with bare skin or your usual matched base.')
 if(!has('Lip'))notes.push((playRows.some(p=>p.kind==='Lip')?'Optional lip pairing':'No lip products saved. Optional pairing')+' — '+theme.lipTip+'.')
 const expanded=guide.querySelector?.('.guideTips')?.open
 guide.innerHTML='<summary>'+theme.name+' · How to apply</summary><div class=guideTools><details class=guideTips'+(expanded?' open':'')+'><summary>Look tips</summary><p>'+theme.mood+'. '+notes.join(' ')+'</p><small>Widths show relative emphasis within each row. Drag the dividers to adjust.</small></details><button type=button data-steps=expand>Expand all</button><button type=button data-steps=collapse>Collapse all</button></div><ol>'+cards+'</ol>'
 const list=guide.querySelector?.('ol')
 if(list&&ordered.length){
  list.style.setProperty('--twoRows',Math.ceil(ordered.length/2))
  list.style.setProperty('--threeRows',Math.ceil(ordered.length/3))
 }
 return ordered
}
const styleFaces={
 Goth:['#2c1c39','#70416b','#481632','M6 17Q5 1 20 3T34 17L27 9L20 15L13 9Z'],
 Y2K:['#744778','#66c9fa','#dd4189','M5 18Q4 0 20 3Q36 1 35 18Q25 16 20 7Q15 16 5 18'],
 Bold:['#422033','#eb3968','#a00432','M5 19Q3 1 20 3T35 18L28 8Q20 16 5 19'],
 Natural:['#704129','#ad724f','#ac5044','M5 19Q4 2 19 3T35 17Q22 13 16 7Q14 15 5 19'],
 'Soft glam':['#774434','#ffd493','#a34052','M5 20Q2 2 19 3T35 19Q26 16 24 8Q18 15 5 20'],
 Coquette:['#71384b','#f78ea3','#c42357','M5 18Q3 1 20 3T35 18L29 13L28 16L19 14L17 10L16 15L10 16Z']
}
function styleSymbol(name){
 const skin='#e8c6af'
 const [hair,shadow,lip,fringe]=styleFaces[name]
 const ornaments={
  Goth:'<path fill="#f9dea1" d="M22 5a4 4 0 1 0 3 5q-5 1-3-5"/>',
  Y2K:'<path fill="#fff49c" d="m9 5 1.5 4L15 10l-4 2-1 4-2-4-4-1 4-2Zm21 19 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>',
  Bold:'<path fill="#ffbc55" d="m33 20-5 6h3l-1 5 6-7h-4Z"/>',
  Natural:'<path fill="#719450" d="M30 13Q21 3 31 3l1 7q1-7 7-6-1 8-9 9"/><path stroke="#985433" stroke-width="1.6" stroke-linecap="round" d="M12 27h0m3-1h0m10 0h0m3 1h0"/>',
  'Soft glam':'<g fill="#fff7d9"><circle cx="5" cy="28" r="2.5"/><circle cx="35" cy="28" r="2.5"/><path d="m30 3 1.6 5 4.4 1.5-4.4 1.4L30 16l-1.4-5-4.6-1.5L28.6 8Z"/></g>',
  Coquette:'<path fill="#ff97b6" stroke="#94294e" d="M29 8Q18-3 20 9q0 6 9 1 12 6 9-5-1-4-9 3Z"/><circle fill="#fff4d9" cx="29" cy="9" r="2.4"/>'
 }
 const wing=name==='Goth'||name==='Bold'
 // Keep the lid low, with a fine lash line and a soft highlight beneath the eye.
 const liner=wing?'M5.5 18.5 10 20Q14 18.5 18 22Q13 20.3 9 22Z':'M8 20Q13 18.2 18 22Q13 20.7 9 22Z'
 const eye='<path d="M8 17.5Q12 15.8 17 17" stroke="'+hair+'" stroke-width="1.35" fill="none" stroke-linecap="round"/>'+
  '<path fill="'+shadow+'" d="M8 21Q12 15 18 22L13 23Z"/>'+
  '<path fill="#fff7ed" d="M9 21Q13 19 18 22Q13 26 9 21"/>'+
  '<circle cx="13.6" cy="21.8" r="1.95" fill="#382129"/><circle cx="14.3" cy="21.5" r=".55" fill="white"/>'+
  '<path fill="#281723" d="'+liner+'"/><path d="M11 24Q14 25 16 24" fill="none" stroke="#fff1db" opacity=".68"/>'+
  '<ellipse cx="12.5" cy="26" rx="4" ry="2" fill="#ed607a" opacity="'+(name==='Coquette'?.65:.28)+'"/>'
 return '<svg aria-hidden="true" viewBox="0 0 40 40" width="32" height="32"><g fill="'+hair+'"><path d="M4 35Q-2 1 20 2T36 35Q20 41 4 35"/>'+(name==='Y2K'?'<circle cx="7" cy="9" r="7"/><circle cx="33" cy="9" r="7"/>':'')+'</g><path fill="'+skin+'" d="M5.5 18Q6 5 20 5T34.5 18Q35 29 26 35Q20 40 14 35Q5 29 5.5 18"/><path fill="'+hair+'" d="'+fringe+'"/>'+eye+'<g transform="translate(40) scale(-1 1)">'+eye+'</g><path d="M19 26.5q1 1 2 0" fill="none" stroke="#a8584a" stroke-linecap="round" opacity=".6"/><path fill="'+lip+'" d="M15 30q3-2 5-1 2-1 5 1-5 7-10 0"/>'+ornaments[name]+'</svg>'
}
$('styleChoices').innerHTML=aesthetics.map((a,i)=>'<button data-style="'+i+'"><b>'+styleSymbol(a.name)+a.name+'</b><small>'+a.mood+'</small></button>').join('')
function showStyles(open){
 $('styleChoices').hidden=!open
 $('surprise').setAttribute('aria-expanded',String(open))
}
try{$('onePalette').checked=localStorage.getItem('aurea-one-palette')==='true'}catch{}
$('onePalette').onchange=()=>{
 try{localStorage.setItem('aurea-one-palette',String($('onePalette').checked))}catch{}
}
$('surprise').onclick=()=>showStyles($('styleChoices').hidden)
$('styleChoices').onclick=e=>{
 const b=e.target.closest('[data-style]')
 if(!b)return
 const next=createCombo(playRows,Number(b.dataset.style),look,Math.random,$('onePalette').checked)
 if(!next.length)return
 const scent=pairScent(items,next[0].style,currentScent()?.key)
 if(scent)for(const x of next)x.scentKey=scent.key
 setGuideSteps(false)
 changeLook(next)
 $('lookGuide').open=true
 const tips=$('lookGuide').querySelector?.('.guideTips')
 if(tips)tips.open=false
}
function renderPlayground(){
 $('title').textContent='Playground'
 $('summary').textContent=''
 playRows=playSources(items.filter(p=>!isFashion(p)),shadePhotos)
 // Refresh the display details of a look restored from an older session.
 const currentShades=new Map(playRows.flatMap(p=>p.shades.length?p.shades.map(x=>[x.key,x]):[[p.key,clearPick(p)]]))
 // A saved look or Undo must not bring back a product that is no longer available.
 const availableKeys=new Set(playRows.map(p=>p.key))
 function availablePicks(picks){
  return picks.filter(x=>currentShades.has(x.key)||currentShades.has(x.key?.replace(/-(base|top)$/,''))).map(x=>{
   if(x.clearFinish&&!availableKeys.has(x.clearFinish.key)){x={...x};delete x.clearFinish}
   if(x.clearBrow&&!availableKeys.has(x.clearBrow.key)){x={...x};delete x.clearBrow}
   return x
  })
 }
 if(revision>=0){
  look=availablePicks(look)
  if(previousLook)previousLook=availablePicks(previousLook)
  saveLook()
 }
 for(const x of look){
  const saved=currentShades.get(x.key)||currentShades.get(x.key?.replace(/-(base|top)$/,''))
  if(saved){
   const source=x.kind==='Aegyo sal'?asAegyo(saved):saved
   x.productKey=source.productKey
   x.name=source.name
   x.place=source.place
   x.purpose=source.purpose
   x.finish=source.finish
   x.detail=source.detail
   x.label=source.label
  }
  if(x.clearFinish){
   const product=playRows.find(p=>p.key===x.clearFinish.key)
   if(product)x.clearFinish.name=product.name
  }
  if(x.clearBrow){
   const brow=playRows.find(p=>p.key===x.clearBrow.key)
   if(brow)Object.assign(x.clearBrow,{finish:brow.surface,name:brow.name,place:brow.place,detail:[brow.finish&&brow.finish+' hold'].filter(Boolean).join(' · ')})
  }
 }
 $('surprise').disabled=!playRows.some(p=>p.kind==='Mascara'?p.shades.some(s=>s.role==='lashes'):p.shades.length&&p.kind!=='Other')
 const counts=new Map(playKinds.map(k=>[k,0]))
 for(const p of playRows)counts.set(p.kind,counts.get(p.kind)+(p.shades.length||1))
 counts.set('Aegyo sal',counts.get('Aegyo sal')+playRows.flatMap(p=>p.shades).filter(aegyoLiner).length)
 if(!counts.get(playKind))playKind=playRows[0]?.kind||'Eyeshadow'
 $('lookKinds').innerHTML=playKinds.map((k,i)=>'<button data-kind="'+i+'" aria-pressed="'+(playKind===k)+'" '+(counts.get(k)?'':'disabled')+'>'+k+'<small>'+counts.get(k)+'</small></button>').join('')
 drawLook()
 drawChoices()
}
let pickOptions=[]
function finishIcon(finish){
 if(!reflectiveFinishes.includes(finish))return ''
 return '<svg class="finishIcon" aria-hidden="true" viewBox="0 0 24 24" stroke="#744333" stroke-width="1.25" stroke-linejoin="round"><use href="#finish'+finish+'"/></svg>'
}
function drawChoices(){
 const q=$('lookQuery').value.trim().toLowerCase(),colour=$('lookFamily').value
 pickOptions=[]
 const chosen=new Set(look.map(x=>x.key))
 let html=''
 for(const p of playRows){
  const borrowed=playKind==='Aegyo sal'&&p.kind==='Eyeliner'
  if(p.kind!==playKind&&!borrowed)continue
  let pans=''
  const choices=!p.shades.length&&!borrowed?[clearPick(p)]:borrowed?p.shades.filter(aegyoLiner).map(asAegyo):p.kind==='Mascara'&&p.format===lashMulti?p.shades.flatMap(x=>[
   {...x,role:'lashBase',label:'Base',key:x.key+'-base'},x,
   {...x,role:'lashTop',label:'Top coat',key:x.key+'-top'}
  ]):p.shades
  for(const x of choices){
   const familyName=x.c?colourFamily(x.c):'Clear'
   if(colour&&familyName!==colour||![x.name,x.format,x.detail,x.place,x.c,familyName].join(' ').toLowerCase().includes(q))continue
   const i=pickOptions.push(x)-1
   const title=attrText([x.place,x.name,x.label,x.detail,x.c].filter(Boolean).join(' · '))
   pans+='<button data-pick="'+i+'" aria-label="'+title+'" title="'+title+'" aria-pressed="'+chosen.has(x.key)+'">'+(x.c?'<i style="--paint:'+x.c+'">'+finishIcon(x.finish)+'</i>':clearChip(x.finish))+esc(x.label||familyName)+(x.finish?'<small>'+esc(x.finish)+'</small>':'')+'</button>'
  }
  if(pans)html+='<div class=lookProduct><h3>'+esc(p.kind==='Mascara'?[p.name,p.finish].filter(Boolean).join(' · '):p.name)+'</h3><div class=lookPans>'+pans+'</div></div>'
 }
 $('lookChoices').innerHTML=html||(playRows.length?'<p>No matching shades. Try another colour or search.</p>':'<p>Add a makeup product with shades in Collection to start a look.</p>')
}
const lookAreas={
 Eyes:['Eyeshadow','Aegyo sal','Eyeliner','Mascara','Eyebrow'],
 Face:['Face primer','Foundation','Concealer','Blush','Contour','Highlighter/Illuminator',settingKind],
 Lips:['Lip'],
 Other:['Other']
}
if(typeof ResizeObserver==='function'){
 const bar=$('lookStrip').parentElement
 new ResizeObserver(()=>{
  $('studio').style.setProperty('--look-offset',(bar.offsetHeight+22)+'px')
 }).observe(bar)
}
// Weights describe relative coverage within one area, never product data.
const amount=x=>Number.isFinite(x.weight)?Math.min(100,Math.max(1,x.weight)):30
function weightedLook(original,index,value,other=-1){
 const total=other<0?0:amount(original[index])+amount(original[other])
 const weight=Math.max(1,total-100,Math.min(100,other<0?100:total-1,value))
 const next=original.slice()
 next[index]={...original[index],weight}
 if(other>=0)next[other]={...original[other],weight:total-weight}
 return next
}
function saveLook(){
 try{sessionStorage.setItem(lookKey,JSON.stringify(look))}catch{}
}
function previewWeights(next){
 for(const group of document.querySelectorAll('#lookStrip .lookGroup')){
  let sum=0
  for(const btn of group.querySelectorAll('[data-drop]')){
   const weight=amount(next[btn.dataset.drop])
   btn.style.flexGrow=weight
   sum+=weight
  }
  group.style.flexGrow=sum
 }
 for(const slider of document.querySelectorAll('#lookList [data-weight]')){
  slider.value=amount(next[slider.dataset.weight])
 }
}
function commitWeights(next){
 previousLook=look
 look=next
 $('undoLook').disabled=false
 $('evenLook').disabled=false
 saveLook()
}
const ribbon=$('lookStrip')
let sizing=null
ribbon.onpointerdown=e=>{
 const handle=e.target.closest('.lookGrip')
 if(!handle||!e.isPrimary||e.button!==0)return
 const a=Number(handle.dataset.left),b=Number(handle.dataset.right)
 const width=i=>ribbon.querySelector('[data-drop="'+i+'"]').getBoundingClientRect().width
 const left=width(a),right=width(b)
 handle.setPointerCapture(e.pointerId)
 sizing={a,b,id:e.pointerId,x:e.clientX,left,right,original:look}
}
ribbon.onpointermove=e=>{
 if(!sizing||sizing.id!==e.pointerId||sizing.original!==look)return
 const {a,b,x,left,right}=sizing
 const delta=Math.max(26-left,Math.min(right-26,e.clientX-x))
 const value=amount(look[a])+delta*(amount(look[a])+amount(look[b]))/(left+right)
 sizing.next=weightedLook(look,a,value,b)
 previewWeights(sizing.next)
}
ribbon.onpointerup=e=>{
 if(sizing?.id!==e.pointerId)return
 if(sizing.original===look&&sizing.next)commitWeights(sizing.next)
 sizing=null
}
ribbon.onlostpointercapture=ribbon.onpointercancel=e=>{
 if(sizing?.id!==e.pointerId)return
 sizing=null
 previewWeights(look)
}
$('lookList').oninput=e=>{
 const i=e.target.dataset.weight
 if(i!==undefined)previewWeights(weightedLook(look,i,e.target.valueAsNumber))
}
$('lookList').onchange=e=>{
 const i=e.target.dataset.weight
 if(i!==undefined)commitWeights(weightedLook(look,i,e.target.valueAsNumber))
}

// Style pairings are suggestions. Only the family and notes on the bottle record count as evidence.
const scentStyles={
 Goth:{
  idea:'Herbal woods, incense, dark rose or amber',
  families:{Amber:4,Leather:4,Woody:3.5,Chypre:3.5,Spicy:3,Aromatic:2,Rose:2},
  blends:['Aromatic Woody','Amber Woody','Leather Spicy','Rose Woody','Rose Amber','Chypre Woody'],
  notes:/\b(?:medicin\w*|herb\w*|incense|oud|agarwood|patchouli|smok\w*|black rose|dark rose|myrrh|leather|plum|amber|labdanum|wormwood|mugwort|vetiver|resin\w*)\b|中药|中藥|草药|草藥|沉香|焚香/i
 },
 Y2K:{
  idea:'Juicy fruit, sparkling citrus or sweet vanilla',
  families:{Fruity:4,Citrus:3.5,Gourmand:3.5,Aquatic:3,Sweet:3,Vanilla:3,Caramel:3,Fresh:2,Milky:2},
  blends:['Fruity Sweet','Fruity Citrus','Fruity Aquatic','Vanilla Caramel','Gourmand Fruity','Citrus Fresh'],
  notes:/\b(?:peach|lychee|strawberry|raspberry|apple|pineapple|candy|caramel|vanilla|mandarin|grapefruit|bubblegum|watermelon|pear)\b/i
 },
 Bold:{
  idea:'Vivid spices, rich white flowers or leather',
  families:{Spicy:4,Leather:4,Amber:3.5,Floral:2.5,Rose:3,Woody:2,Chypre:3},
  blends:['Spicy Amber','Spicy Woody','Leather Woody','Leather Floral','Amber Floral','Spicy Rose'],
  notes:/\b(?:pepper|saffron|tuberose|ginger|cinnamon|leather|orchid|jasmine|cherry|clove|cardamom|gardenia)\b/i
 },
 Natural:{
  idea:'Fresh greens, herbal tea or clean musk',
  families:{Green:4,Fresh:4,Tea:3.5,Citrus:3.5,Aquatic:3,Aromatic:3,Musky:2,Woody:1},
  blends:['Green Aromatic','Green Fresh','Citrus Tea','Fresh Musky','Citrus Aquatic','Green Tea'],
  notes:/\b(?:tea|grass|bergamot|lemon|neroli|fig leaf|mint|sage|sea salt|clean musk|basil|rosemary|lavender|bamboo)\b/i
 },
 'Soft glam':{
  idea:'Velvety musk, powdery florals or warm sandalwood',
  families:{Musky:4,Woody:3,Powdery:4,Amber:3,Milky:3,Vanilla:3,Floral:3,Caramel:2},
  blends:['Musky Floral','Powdery Floral','Amber Vanilla','Milky Vanilla','Woody Floral','Woody Amber','Musky Powdery'],
  notes:/\b(?:musk|milk|cream|caramel|iris|orris|sandalwood|tonka|vanilla|cashmere|powdery?|heliotrope)\b/i
 },
 Coquette:{
  idea:'Soft rose, peony or sugared berries',
  families:{Floral:4,Rose:4,Fruity:3,Gourmand:3,Sweet:3,Honey:3,Milky:3,Vanilla:3,Powdery:3},
  blends:['Floral Fruity','Floral Milky','Floral Honey','Floral Sweet','Rose Powdery','Rose Vanilla','Fruity Sweet'],
  notes:/\b(?:rose|peony|violet|strawberry|raspberry|marshmallow|honey|milk|cream|sugar|cherry blossom|lily of the valley)\b/i
 }
}
function scentScore(p,profile){
 const selected=new Set(scentFamilies(p))
 const family=Math.max(0,...Array.from(selected,f=>Object.hasOwn(profile.families,f)?profile.families[f]:0))
 const blend=profile.blends.some(pair=>pair.split(' ').every(f=>selected.has(f)))
 // Count distinct notes once, even if repeated across the opening and dry-down.
 const matches=new Set([p.topNotes,p.heartNotes,p.baseNotes].flatMap(v=>(v||'').toLowerCase().split(/[,;·/，、\n]/)).map(v=>v.trim()).filter(v=>profile.notes.test(v)))
 return family+(blend?2:0)+Math.min(3,matches.size)*1.5
}
function scentId(p){return JSON.stringify([p.kind,p.brand,p.series,p.name,p.format,p.volume])}
function pairScent(list,style,previous='',random=Math.random){
 const profile=scentStyles[style],idea=profile.idea
 const choices=[]
 for(const p of list){
  if(p.archivedAt||p.kind!=='Fragrances'||p.setAside||String(p.remaining)==='0')continue
  const key=scentId(p)
  const score=scentScore(p,profile)
  const name=[p.brand,p.series,productTitle(p)].filter(Boolean).join(' · ')
  choices.push({key,name,place:p.place||'',family:p.detail,cover:p.cover,score,idea})
 }
 if(!choices.length)return
 const best=Math.max(...choices.map(x=>x.score))
 const close=choices.filter(x=>x.score>=best-1.25&&(!best||x.score))
 const fresh=close.filter(x=>x.key!==previous)
 const pool=fresh.length?fresh:close
 const weights=pool.map(x=>Math.exp(x.score-best))
 let draw=random()*weights.reduce((sum,w)=>sum+w,0)
 return pool.find((_,i)=>(draw-=weights[i])<0)||pool[pool.length-1]
}
function currentScent(){
 const pick=look.find(x=>x.style&&x.scentKey)
 if(!pick||!scentStyles[pick.style])return
 return pairScent(items.filter(p=>p.kind==='Fragrances'&&scentId(p)===pick.scentKey),pick.style,'',()=>0)
}
function drawScent(scent){
 const box=$('scentPair')
 box.hidden=!scent
 if(!scent){box.innerHTML='';return}
 const photo=scent.cover?'<img src="'+attrText(gridPhoto(scent.cover))+'" alt="">':''
 const title=scent.score?'Fragrance pairing':'Fragrance from your collection'
 const families=scentFamilies({detail:scent.family}).map(f=>'<span>'+esc(f)+'</span>').join('')
 box.innerHTML=photo+'<div><small>'+title+'</small><div class=scentName>'+placeTag(scent.place)+' '+esc(scent.name)+
  (families?'<span class=scentFamilies>'+families+'</span>':'')+'</div>'+
  '<small>For '+esc(look.find(x=>x.scentKey).style)+' · '+scent.idea+'</small></div>'
}
function drawPrepList(scent,ordered){
 // A palette can supply several steps. Clear styling and setting products
 // are attached to a step and have their own inventory keys.
 const unique=new Map()
 for(const x of ordered)unique.set(x.productKey||x.key,x)
 for(const pick of look){
  for(const x of [pick,pick.clearBrow,pick.clearFinish]){
   if(x)unique.set(x.productKey||x.key,x)
  }
 }
 if(scent)unique.set(scent.key,scent)
 const prep=$('prepList')
 if(prep.hidden)prep.open=true
 prep.hidden=!unique.size
 $('prepCount').textContent=unique.size+(unique.size===1?' product':' products')
 // Keep adjacent locations together without moving products ahead of their first use.
 const products=[...unique.values()]
 if(!ordered.length)products.sort((a,b)=>{
  const left=filterKey(a.place),right=filterKey(b.place)
  return Number(!left)-Number(!right)||byName(left,right)||byName(a.name,b.name)
 })
 const groups=[]
 for(const product of products){
  const key=filterKey(product.place)
  if(groups.at(-1)?.key!==key)groups.push({key,place:product.place||'',entries:[]})
  groups.at(-1).entries.push(product)
 }
 const prepGroups=$('prepGroups')
 prepGroups.onclick=e=>{
  const button=e.target.closest('button[data-prep]')
  if(button)return openProductPhoto(exteriorFor(products[button.dataset.prep]),()=>prepGroups.contains(button))
 }
 let index=0
 prepGroups.innerHTML=groups
  .map(({place,entries})=>'<div>'+placeTag(place.trim()||'No location')+'<ul>'+
   entries.map(product=>{
    const i=index++,name=esc(product.name)
    return '<li>'+(exteriorFor(product)?'<button type="button" data-prep="'+i+'" aria-haspopup="dialog" aria-label="View exterior photo of '+attrText(product.name)+'">'+name+'</button>':name)+'</li>'
   }).join('')+'</ul></div>').join('')
}
function drawLook(){
 const scent=currentScent()
 drawScent(scent)
 const ordered=drawGuide()
 drawPrepList(scent,ordered)
 $('lookCount').textContent=look.length?'My look · '+look.length:'My look'
 $('undoLook').disabled=!previousLook
 $('clearLook').disabled=!look.length
 const removeLabel=x=>attrText('Remove '+x.name+' '+x.detail)
 let strip='',canResize=false
 const adjustable=new Set()
 for(const [area,categories] of Object.entries(lookAreas)){
  const row=categories.flatMap(k=>look.flatMap((x,i)=>x.kind===k&&x.c?[i]:[]))
  if(!row.length)continue
  if(row.length>1){
   canResize=true
   for(const i of row)adjustable.add(i)
  }
  let groups=''
  for(const kind of categories){
   const ids=row.filter(i=>look[i].kind===kind)
   if(!ids.length)continue
   const label=categories.length>1?'<b title="'+kind+'">'+(kind==='Highlighter/Illuminator'?'Highlighter':kind)+'</b>':''
   const sum=ids.reduce((n,i)=>n+amount(look[i]),0)
   const picks=ids.map(i=>{
    const x=look[i],next=row[row.indexOf(i)+1]
    const grip=next===undefined?'':'<span class="lookGrip" aria-hidden="true" data-left="'+i+'" data-right="'+next+'" title="Drag to resize"></span>'
    return '<button data-drop="'+i+'" style="--paint:'+x.c+';flex-grow:'+amount(x)+'" title="'+removeLabel(x)+'" aria-label="'+removeLabel(x)+'">'+finishIcon(x.finish)+'</button>'+grip
   })
   groups+='<div class=lookGroup role=group aria-label="'+kind+'" style="flex:'+sum+';min-width:'+Math.max(ids.length*26,56)+'px">'+label+'<div class=lookColours>'+picks.join('')+'</div></div>'
  }
  strip+='<div class=lookRow><span>'+area+'</span><div class=lookTrack>'+groups+'</div></div>'
 }
 $('evenLook').hidden=!canResize
 $('evenLook').disabled=!look.some(x=>amount(x)!==30)
 const slider=(x,i)=>adjustable.has(i)?'<input type="range" min="1" max="100" step="any" value="'+amount(x)+'" data-weight="'+i+'" aria-label="Relative amount of '+attrText(x.name+' '+x.detail)+'">':''

 $('lookStrip').innerHTML=strip||(look.length?'<p>Colourless products are listed in My picks.</p>':'<p>Pick shades below to see them side by side.</p>')
 let html=''
 const collapsed=new Set(Array.from($('lookList').querySelectorAll?.('details:not([open])')||[],d=>d.dataset.category))
 for(const k of playKinds){
  const rows=look.map((x,i)=>x.kind!==k?'':'<div class=lookPick>'+lookSwatch(x,i)+'<span>'+placeTag(x.place)+esc(x.name)+'<small>'+esc(x.detail)+'</small>'+slider(x,i)+'</span><button data-drop="'+i+'" aria-label="'+removeLabel(x)+'">×</button></div>').join('')
  if(rows){
   html+='<details data-category="'+esc(k)+'"'+(collapsed.has(k)?'':' open')+'><summary>'+esc(k)+'</summary>'+rows
   if(k==='Mascara'&&!look.some(x=>x.role==='lashes'))html+='<small>Add a main mascara between primer and top coat.</small>'
   html+='</details>'
  }
 }
 $('lookList').innerHTML=html||'<p>Your products and shade details will appear here.</p>'
}
function addLash(items,x){
 // Replace the same step and display the routine in application order.
 const rest=items.filter(y=>y.kind!=='Mascara')
 const lashes=items.filter(y=>y.kind==='Mascara'&&y.role!==x.role&&y.productKey!==x.productKey)
 const order=['lashBase','lashes','lashTop']
 const style=items.find(y=>y.style)?.style
 lashes.push({...x,style,weight:x.role==='lashes'?4:1})
 return rest.concat(lashes.sort((a,b)=>order.indexOf(a.role)-order.indexOf(b.role)))
}
function changeLook(next,undo=false){
 previousLook=undo?null:look
 look=next
 saveLook()
 drawLook()
 const chosen=new Set(look.map(x=>x.key))
 for(const b of document.querySelectorAll('#lookChoices [data-pick]'))b.setAttribute('aria-pressed',String(chosen.has(pickOptions[b.dataset.pick].key)))
}
$('studio').onclick=e=>{
 const button=e.target.closest('button')
 if(!button)return
 if(button.dataset.photo!==undefined){
  const item=look[button.dataset.photo]
  return openShadePhoto(button.dataset.extra?item[button.dataset.extra]:item)
 }
 const {kind,pick,drop}=button.dataset
 if(kind!==undefined){
  playKind=playKinds[kind]
  for(const b of document.querySelectorAll('#lookKinds button'))b.setAttribute('aria-pressed',String(b===button))
  drawChoices()
 }else if(pick!==undefined){
  const x=pickOptions[pick]
  const adding=!look.some(a=>a.key===x.key)
  changeLook(adding?(x.kind==='Mascara'?addLash(look,x):[...look,x]):look.filter(a=>a.key!==x.key))
  if(adding){
   const strip=$('lookStrip')
   const added=strip.querySelector?.('[data-drop="'+look.findIndex(y=>y.key===x.key)+'"]')
   if(added){
    const track=added.closest('.lookTrack')
    const box=track.getBoundingClientRect(),swatch=added.getBoundingClientRect()
    if(swatch.left<box.left)track.scrollLeft+=swatch.left-box.left
    else if(swatch.right>box.right)track.scrollLeft+=swatch.right-box.right
   }
  }
 }else if(drop!==undefined)changeLook(look.filter((_,i)=>i!==Number(drop)))
 else if(button.id==='evenLook')changeLook(look.map(x=>({...x,weight:30})))
 else if(button.id==='clearLook')changeLook([])
 else if(button.id==='undoLook'&&previousLook)changeLook(previousLook,true)
}
$('lookQuery').oninput=$('lookFamily').onchange=drawChoices
$('playground').onclick=()=>navigate(false,false,true)

function moveView(direction){
 const button=$('beautyNav').querySelector('[data-side="'+direction+'"]')
 button.click()
 button.focus({preventScroll:true})
}
$('beautyNav').onkeydown=e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault()
 moveView(e.key==='ArrowLeft'?'prev':'next')
}
let swipeOrigin
$('beautyNav').ontouchstart=e=>{swipeOrigin=e.touches.length===1?e.touches[0]:null}
$('beautyNav').ontouchcancel=()=>{swipeOrigin=null}
$('beautyNav').ontouchend=e=>{
 if(!swipeOrigin)return
 const end=e.changedTouches[0],dx=end.clientX-swipeOrigin.clientX,dy=end.clientY-swipeOrigin.clientY
 swipeOrigin=null
 if(Math.abs(dx)>38&&Math.abs(dx)>Math.abs(dy)*1.5){
  if(e.cancelable)e.preventDefault()
  moveView(dx<0?'next':'prev')
 }
}
function navigate(wardrobe,shades=false,play=false){
 hairView=false
 if(selecting)endSelection()
 const switching=fashion!==wardrobe
 const nav=$('beautyNav')
 const targetView=play?'playground':shades?'library':'collection'
 const slide=!switching&&!wardrobe&&targetView!==beautyView&&nav.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const side=slide&&$(targetView).getAttribute('data-side')==='next'?1:-1
 if(!wardrobe)beautyView=play?'playground':shades?'library':'collection'
 fashion=wardrobe;mode=shades;playing=play
 if(switching){configureCollection();reset()}
 else render()
 if(slide){
  const ease={duration:320,easing:'cubic-bezier(.2,.7,.25,1)'}
  const offset=side*nav.clientWidth*.38
  const enter=(el,x)=>el.animate([{transform:'translateX('+x+'px) scale(.8)',opacity:0},{transform:'none',opacity:1}],ease)
  enter(nav.nextElementSibling.querySelector('.viewIcon'),offset)
  enter($('title'),offset*.25)
  enter(nav.querySelector(side===1?'[data-side="prev"]':'[data-side="next"]'),offset)
  enter(nav.querySelector(side===1?'[data-side="next"]':'[data-side="prev"]'),side*12)
 }
}
function inCollection(p){return !p.archivedAt&&isFashion(p)===fashion}
function drawArchive(){
 const query=filterKey($('archiveQuery').value)
 const archived=items.filter(p=>p.archivedAt&&[p.brand,p.series,p.name,p.kind,p.format,p.colourLabel,p.detail].join(' ').toLowerCase().includes(query))
  .sort((a,b)=>b.archivedAt-a.archivedAt)
 const list=$('archiveList')
 list.innerHTML=archived.map((p,i)=>{
  const src=p.cover||p.openPhoto
  const image=src?'<img loading=lazy alt="" src="'+attrText(gridPhoto(src))+'">':''
  const date=new Date(p.archivedAt).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'})
  return '<button type=button data-archived="'+i+'" aria-haspopup=dialog>'+image+'<div class=archiveInfo>'+cardHeading(p)+cardDetails(p,[])+
   '<small>Archived '+date+'</small></div></button>'
 }).join('')||'<p>'+(query?'No matching archived products.':'No used up products. To archive one, open a product, tick Used up and save.')+'</p>'
 list.onclick=e=>{
  const button=e.target.closest('[data-archived]')
  if(button)edit(archived[button.dataset.archived])
 }
}
$('archiveQuery').oninput=drawArchive
function openArchive(){
 $('archiveQuery').value=''
 drawArchive()
 $('usedArchive').showModal()
 $('archiveList').scrollTop=0
}
function collectionOverview(list){
 const unit=fashion?'items':'products'
 if(!list.length)return '<p>No '+unit+' in this collection yet.</p>'
 const shades=list.flatMap(p=>p.shades)
 function group(rows,field){
  const groups=new Map()
  for(const row of rows){
   const label=field(row)?.trim()||'Unspecified',key=filterKey(label)
   if(!groups.has(key))groups.set(key,{label,count:0,shades:0})
   const entry=groups.get(key)
   entry.count++
   entry.shades+=row.shades?.length||0
  }
  return [...groups.values()].sort((a,b)=>b.count-a.count||byName(a.label,b.label))
 }
 const categories=group(list,p=>p.kind)
 const brands=group(list.filter(p=>filterKey(p.brand)),p=>p.brand)
 function chart(title,groups,total,kind=''){
  if(!groups.length)return ''
  const rows=groups.map(({label,count,shades})=>{
   const paint=kind==='family'?families[label]:'linear-gradient(90deg,#b16e77,#dfaa8e)'
   const extra=kind==='category'&&!fashion?' <small>· '+shades+' shade'+(shades===1?'':'s')+'</small>':''
   return '<div class=statRow><span>'+esc(label)+'</span><span><b>'+count+'</b>'+extra+'</span><i aria-hidden=true style="--share:'+100*count/total+'%;--paint:'+paint+'"></i></div>'
  })
  const limit=kind?rows.length:6
  return '<section><h3>'+title+'</h3>'+rows.slice(0,limit).join('')+(rows.length>limit?'<details><summary>Show '+(rows.length-limit)+' more</summary>'+rows.slice(limit).join('')+'</details>':'')+'</section>'
 }
 const extras=stockLabel(Object.fromEntries(stockFields.map(key=>[key,list.reduce((sum,p)=>sum+(p[key]||0),0)])))
 const metrics=[[list.length,unit],fashion?[categories.length,'categories']:[shades.length,'shades'],[brands.length,'brands']]
 const breakdown=fashion?
  chart('Item types',group(list,p=>p.format),list.length)+chart('Seasons',group(list.flatMap(wornIn),v=>v),list.length)+chart('Sets · pieces',group(list.filter(p=>p.setId),p=>p.setName),list.length):
  chart('Colour families · shades',group(shades,s=>colourFamily(s.c)),shades.length,'family')+
  chart('Finishes · shades',group(shades,s=>s.f),shades.length)
 return '<p>Entire collection · filters excluded</p><div class=overviewMetrics>'+
  metrics.map(([n,label])=>'<div><b>'+n+'</b>'+(n===1?label==='categories'?'category':label.slice(0,-1):label)+'</div>').join('')+'</div>'+
  (extras?'<p class=stockTotal>Extra stock · '+extras+'</p>':'')+
  chart('Categories · '+unit,categories,list.length,'category')+
  '<div class=overviewGrid>'+breakdown+chart('Brands · '+unit,brands,list.length)+
  chart('Storage · '+unit,group(list,p=>p.place),list.length)+'</div>'
}
$('collectionStats').onclick=()=>{
 $('overviewTitle').textContent=fashion?'Wardrobe summary':'Beauty summary'
 $('overviewBody').innerHTML=collectionOverview(items.filter(inCollection))
 if(!fashion){
  $('overviewBody').innerHTML+='<button type=button id=summaryArchive>Used up archive</button>'
  $('summaryArchive').onclick=()=>{$('overview').close();openArchive()}
 }
 $('overview').showModal()
 $('overviewBody').scrollTop=0
}
function render(){
 if(selecting&&(hubbyMode||items!==batchLibrary))endSelection()
 $('batchBar').hidden=!selecting
 $('galleryToggle').hidden=selecting
 $('selectItems').hidden=selecting||hubbyMode||mode||playing||!items.some(inCollection)
 productWindow?.dispose()
 productWindow=null
 $('beautyTab').setAttribute('aria-pressed',String(!fashion))
 $('fashionTab').setAttribute('aria-pressed',String(fashion))
 $('beautyNav').hidden=fashion
 const currentView=playing?'playground':mode?'library':'collection'
 const views=['collection','library','playground']
 views.forEach((id,i)=>{
  $(id).setAttribute('aria-current',!fashion&&id===currentView?'page':'false')
  $(id).setAttribute('data-side',['centre','next','prev'][(i-views.indexOf(currentView)+3)%3])
 })
 $('viewGlyph').setAttribute('href','#'+currentView+'Icon')
 $('wardrobeNav').hidden=!fashion
 $('wardrobeHome').setAttribute('aria-pressed',String(!hairView))
 $('hairHome').setAttribute('aria-pressed',String(hairView))
 $('hairRoom').hidden=!hairView
 $('browse').hidden=playing||hairView
 if(hairView){
  $('studio').hidden=true;$('summary').innerHTML='';$('title').textContent='Hairstyles'
  showHairList()
  return
 }
 $('studio').hidden=!playing
 $('playground').className=playing?'active':''
 if(playing){
  $('collection').className=$('library').className=''
  renderPlayground()
  return
 }
const reference=target?lab(target):null
const totals=new Map()
let list=items.filter(inCollection),rows=[],q=$('query').value.trim().toLowerCase()
const brand=filterOptions('brandFilter','All brands',suggestions('brand','',list))
const place=filterOptions('placeFilter','All locations',suggestions('place','',list))
if(fashion)wardrobeSets=setsFor(list)
const setFilter=fashion?setOptions($('setFilter'),wardrobeSets,true):''
const series=fashion?'':filterOptions('seriesFilter','All series',suggestions('series',brand,list))
const scentOnly=!mode&&$('category').value==='Fragrances'
 if(mode&&$('category').value==='Fragrances')$('category').selectedIndex=0
 const scentOption=Array.from($('category').options||[]).find(o=>o.value==='Fragrances')
 if(scentOption)scentOption.hidden=mode
 $('seasonFilter').hidden=!fashion
 $('availabilityFilter').hidden=fashion||scentOnly
 if(fashion||scentOnly)$('availabilityFilter').value=''
 $('wearFilter').hidden=!fashion
 const aesthetic=$('aestheticFilter').value,wear=fashion&&$('wearFilter').value
 const availability=$('availabilityFilter').value
 $('finish').hidden=$('tones').hidden=scentOnly||fashion
 $('scentFilter').hidden=!scentOnly
 if(scentOnly){family='';target='';$('finish').selectedIndex=0}
 else $('scentFilter').selectedIndex=0
 const activeCount=[q,brand,series,place,aesthetic,wear,availability,setFilter,fashion&&$('seasonFilter').selectedIndex,$('scentFilter').selectedIndex,$('category').selectedIndex,$('finish').selectedIndex,family||target].filter(Boolean).length
$('activeFilters').textContent=family||target?(family||'Custom')+(activeCount>1?' +'+(activeCount-1):''):activeCount?activeCount+' active':''
$('clearFilters').hidden=!$('filterPanel').hidden||!activeCount
$('collection').className=mode||fashion?'':'active';$('library').className=mode?'active':''
$('title').textContent=fashion?'My wardrobe':mode?'Shade library':'My collection'

list.forEach((p,i)=>{
if(aesthetic&&!p.aesthetics?.includes(aesthetic))return
if(wear&&(p.wearState||'Available')!==wear)return
if(availability&&(p.kind==='Fragrances'||!!p.setAside!==(availability==='aside')))return
if(place&&filterKey(p.place)!==place)return
if(brand&&filterKey(p.brand)!==brand||series&&filterKey(p.series)!==series)return
if($('category').selectedIndex&&p.kind!==$('category').value)return
if(fashion){
 if(setFilter&&(setFilter==='sets'?!p.setId:setFilter==='solo'?!!p.setId:p.setId!==setFilter))return
 const season=$('seasonFilter').value
 if($('seasonFilter').selectedIndex&&(season==='All year'?wornIn(p).length!==4:!wornIn(p).includes(season)))return
 const terms=[p.kind,p.name,p.brand,p.setName,p.place,p.format,...wornIn(p),seasonLabel(p),p.colourLabel,p.size,p.material,...(p.aesthetics||[]),...Object.values(p.attributes||{}),...(p.colours||[]).map(c=>colourFamily(c))]
 if(terms.join(' ').toLowerCase().includes(q))rows.push({p,i,j:-1,d:0,matches:[]})
 return
}
if(isClear(p)){
 if(mode||family||target||($('finish').selectedIndex&&(surfaceFinish(p)||'Unknown')!==$('finish').value))return
 if(['clear colourless colorless translucent',surfaceFinish(p),p.kind,p.name,p.brand,p.series,p.place,p.format,p.detail,p.colourLabel].join(' ').toLowerCase().includes(q))rows.push({p,i,j:-1,d:0,matches:[]})
 return
}
if(p.kind==='Fragrances'){
 if(mode||family||target||$('finish').selectedIndex)return
 if(scentOnly&&$('scentFilter').selectedIndex&&!scentFamilies(p).includes($('scentFilter').value))return
 const terms=[p.kind,p.name,p.brand,p.series,p.place,p.format,p.detail,p.format==='Eau de Parfum'?'EDP':p.format==='Eau de Toilette'?'EDT':'',p.volume&&p.volume+' ml',p.topNotes,p.heartNotes,p.baseNotes]
 if(terms.join(' ').toLowerCase().includes(q))rows.push({p,i,j:-1,d:0,matches:[]})
 return
}
if(!mode&&!family&&!target&&!q&&!$('finish').selectedIndex&&p.shades.length){
 rows.push({p,i,s:p.shades[0],j:0,d:0,matches:[]})
 return
}
let hits=p.shades.map((s,j)=>({p,i,s,j,d:distance(s.c,reference)})).filter(({s,j})=>(!$('finish').selectedIndex||s.f===$('finish').value)&&(!q||[p.name,p.brand,p.place,usesPans(p.kind,p.format)?displayShade(p,s,j):undefined,s.f,p.kind,p.format,p.detail,p.colourLabel,p.series,mode?colourFamily(s.c):''].join(' ').toLowerCase().includes(q)))
if(mode)for(const {s} of hits){const key=colourFamily(s.c);totals.set(key,(totals.get(key)||0)+1)}
hits=hits.filter(({s,d})=>(!family||colourFamily(s.c)===family)&&d<=matchLimit).sort((a,b)=>a.d-b.d)
if(!hits.length)return
const matches=family||target||$('finish').selectedIndex||(q&&hits.length<p.shades.length)?hits.map(h=>h.j):[]
if(mode)rows.push(...hits.map(hit=>({...hit,matches})))
else rows.push({...hits[0],matches})
})
sortResults(rows,currentSort())
const brandCount=new Set(list.map(p=>filterKey(p.brand)).filter(Boolean)).size
const totalShades=list.reduce((n,p)=>n+p.shades.length,0)
$('collectionStats').setAttribute('aria-label','Open collection summary, '+list.length+(fashion?' fashion items':' beauty products'))
$('collectionStats').innerHTML=[[brandCount,'brand'],[list.length,fashion?'item':'product'],fashion?[new Set(list.map(p=>p.kind)).size,'category']:[totalShades,'shade']].map(([n,label])=>'<span><b>'+n+'</b>'+(label==='category'&&n!==1?'categories':label+(n===1?'':'s'))+'</span>').join('')
const productCount=mode?new Set(rows.map(row=>row.i)).size:rows.length
const shadeCount=mode?rows.length:rows.reduce((n,row)=>n+(row.matches.length||row.p.shades.length),0)
const products=productCount+(fashion?' item':' product')+(productCount===1?'':'s')
const shades=shadeCount+(shadeCount===1?' shade':' shades')
$('summary').innerHTML=''
$('count').textContent=!activeCount?'':(mode?shades+' across '+products:!shadeCount?products:products+' \u00b7 '+shades)+(target?' near '+target:'')
if(!fashion&&!mode){
 const count=items.filter(p=>p.archivedAt).length
 if(count){
  $('summary').innerHTML='<button id=archiveOpen type=button aria-haspopup=dialog>Used up archive ('+count+')</button>'
  $('archiveOpen').onclick=openArchive
 }
}
if($('usedArchive').open)drawArchive()
syncGallery()
if(!rows.length)$('grid').innerHTML='<p>'+(list.length&&family?'No '+family.toLowerCase()+' shades found with these filters.':list.length&&target?'No close shades found. Try another colour.':list.length?'No matches. Try changing your filters.':'Add your first product to start your library.')+'</p>'
else if(mode)$('grid').innerHTML=shadeLibrary(rows)
else showProducts(rows)
if(selecting){batchRows=rows;paintSelection()}
if(fashion&&!list.length&&revision>=0){
 $('grid').innerHTML='<div class=wardrobeStart>'+wardrobeCard('Clothing')+'<h2>Your wardrobe is empty</h2><p>'+(hubbyMode?'No fashion items yet.':'Tap + to add clothing, shoes, bags, jewellery or accessories.')+'</p></div>'
}
$('grid').onkeydown=e=>{
 if(e.target.matches('.setBadge')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click()}
}
$('grid').onclick=e=>{
 const b=e.target.closest('button')
 if(b){
  const {p,j,matches}=rows[b.dataset.row]
  if(selecting){
   if(selectedItems.has(p))selectedItems.delete(p);else selectedItems.add(p)
   paintSelection();return
  }
  if(fashion&&e.target.closest('.setBadge'))showSet(p)
  else edit(p,j,matches)
  return
 }
}
document.querySelectorAll('.family').forEach(b=>{
 const key=b.dataset.family,n=totals.get(key)||0
 b.setAttribute('aria-pressed',String(family===key))
 const count=b.querySelector('.total')
 count.textContent=mode?String(n):''
 count.classList.toggle('wide',n>=100)
 b.setAttribute('aria-label',mode?key+', '+n+(n===1?' shade':' shades'):key)
 b.disabled=mode&&!n&&family!==key
})
}
// One delegated listener also covers cards replaced by filters or live updates.
if(typeof matchMedia==='function'){
 const glowMedia=matchMedia('(any-hover:hover) and (any-pointer:fine) and (prefers-reduced-motion:no-preference)')
 const glow=$('opalGlow')
 const dimGlow=()=>glow.classList.remove('visible')
 window.addEventListener('pointermove',e=>{
  if(!glowMedia.matches||e.pointerType!=='mouse'||e.target.closest('dialog'))return dimGlow()
  glow.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0)'
  glow.classList.add('visible')
 })
 window.addEventListener('pointerout',e=>{if(!e.relatedTarget)dimGlow()})
 window.addEventListener('blur',dimGlow)
 glowMedia.addEventListener('change',dimGlow)
 const grid=$('grid')
 let litCard=null
 function dimCard(){
  litCard?.classList.remove('lit')
  litCard=null
 }
 grid.onpointermove=e=>{
  if(e.pointerType!=='mouse'||!glowMedia.matches)return
  const card=e.target.closest('.card, #grid:not(.compact) .shadeTile')
  if(card!==litCard)dimCard()
  if(!card)return
  const rect=card.getBoundingClientRect()
  card.style.setProperty('--glow-x',(e.clientX-rect.left-card.clientLeft)+'px')
  card.style.setProperty('--glow-y',(e.clientY-rect.top-card.clientTop)+'px')
  if(!litCard){
   litCard=card
   card.classList.add('lit')
  }
 }
 grid.onpointerleave=grid.onpointercancel=dimCard
 grid.addEventListener('click',dimCard)
 const hairGrid=$('hairGrid')
 hairGrid.onpointermove=grid.onpointermove
 hairGrid.onpointerleave=hairGrid.onpointercancel=dimCard
 hairGrid.addEventListener('click',dimCard)
 window.addEventListener('blur',dimCard)
 glowMedia.addEventListener('change',dimCard)
}
function reset(){$('aestheticFilter').value=$('wearFilter').value='';$('availabilityFilter').value='';$('setFilter').value='';$('seasonFilter').selectedIndex=0;family='';$('brandFilter').value=$('seriesFilter').value=$('placeFilter').value='';target='';$('query').value='';$('category').selectedIndex=$('finish').selectedIndex=$('scentFilter').selectedIndex=0;render()}
function countInk(hex){
 const [r,g,b]=rgb(hex).map(v=>v<=10?v/3294.6:((v/255+.055)/1.055)**2.4)
 const light=.2126*r+.7152*g+.0722*b
 return light>.179?'#000':'#fff'
}
$('tones').innerHTML='<small>Find a shade</small><div id=families>'+Object.entries(families).map(([name,c])=>'<button class=family data-family="'+name+'" aria-pressed="false" title="'+name+'" aria-label="'+name+'"><span class=dot style="--c:'+c+';--ink:'+countInk(c)+'"><span class=total aria-hidden=true></span></span></button>').join('')+'</div><label class=customPicker style="display:flex;align-items:center;flex:none;--picked:#ac5272"><input type=color aria-label="Custom colour" title="Custom colour" id=custom value="#ac5272"></label>'
$('tones').onclick=e=>{
 const button=e.target.closest('[data-family]')
 if(!button)return
 const name=button.dataset.family
 family=family===name?'':name
 target=''
 render()
}
$('custom').oninput=e=>{family='';target=e.target.value;e.target.parentElement?.style.setProperty('--picked',target);render()}
$('collection').onclick=()=>navigate(false)
$('library').onclick=()=>navigate(false,true)
$('beautyTab').onclick=()=>{if(fashion)navigate(false,beautyView==='library',beautyView==='playground')}
$('fashionTab').onclick=()=>{if(!fashion)navigate(true)}
for(let id of ['query','finish','category','scentFilter','seasonFilter','setFilter'])$(id).oninput=render
$('reset').onclick=reset


const canvas=$('photo'),ctx=canvas.getContext('2d',{willReadFrequently:true})
let tiers=[],activeTier=0,loadVersion=0,editVersion=0
let photoAction='select'
function selectShade(row){
 focusIndex=Array.from($('entries').children).indexOf(row)
 photoAction='select'
 if(row.point&&row.tier!==activeTier&&tiers[row.tier]){return switchTier(row.tier,false,focusIndex)}
 draw()
}
$('bulkType').innerHTML='<option value="">Choose finish</option>'+opts(finishes)
$('scanFinish').innerHTML=opts(['Unknown',...finishes.filter(f=>f!=='Unknown')])
function finishTargets(rows,scope){
 return rows.filter(row=>{
  if(scope==='unknown')return row.children[2].value==='Unknown'
  if(scope==='tier')return row.point&&row.tier===activeTier
  if(scope==='selected')return row.children[3].checked
  return scope==='all'
 })
}
function updateBulk(message=''){
 const rows=Array.from($('entries').children)
 $('bulkFinish').hidden=rows.length<2||$('kind').value===settingKind
 $('tierScope').hidden=tiers.length<2
 $('tierScope').textContent='Photo '+(activeTier+1)
 if(tiers.length<2&&$('bulkScope').value==='tier')$('bulkScope').value='all'
 const scope=$('bulkScope').value
 $('entries').classList.toggle('picking',$('bulkFinish').open&&scope==='selected')
 const n=finishTargets(rows,scope).length
 $('bulkApply').textContent='Apply to '+n
 $('bulkApply').disabled=!n||!$('bulkType').value
 $('bulkNote').textContent=message||(scope==='selected'?'Tick the shades below.':scope==='unknown'?'Keeps finishes you already assigned.':'Replaces existing finishes in this group.')
}
$('bulkScope').onchange=$('bulkType').onchange=$('bulkFinish').ontoggle=()=>updateBulk()
$('bulkApply').onclick=()=>{
 const type=$('bulkType').value
 if(!finishes.includes(type))return
 const rows=finishTargets(Array.from($('entries').children),$('bulkScope').value)
 for(const row of rows)row.children[2].value=type
 updateBulk('Applied '+type+' to '+rows.length+(rows.length===1?' shade.':' shades.')+' Save the product to keep changes.')
}
function shadeControls(){
 updateBulk()
 const rows=Array.from($('entries').children),selected=rows[focusIndex]
 for(const row of rows)row.classList.toggle('chosen',row===selected)
 $('photoTools').hidden=canvas.hidden||choosing
 $('sampleAgain').disabled=!selected
 $('sampleAgain').textContent=photoAction==='move'?'Cancel resample':'Resample '+(selected?unitLabel(focusIndex,rows.length,editorPans()):'shade')
 $('sampleAgain').setAttribute('aria-pressed',String(photoAction==='move'))
 $('newPan').setAttribute('aria-pressed',String(photoAction==='add'))
 $('tip').textContent=hubbyMode?(canvas.hidden?'':'Select a shade to locate it in the photo.'):choosing?'':canvas.hidden?'Select a shade below to edit its colour or finish.':
 photoAction==='move'?'Tap the photo to replace the selected colour. The finish stays the same.':
 !editorPans()?(photoAction==='add'?'Tap a swatch to sample a shade.':'Select a shade and use Resample to change its colour.'):
 photoAction==='add'?'Tap a new pan to add it. Tap an existing pan to select it.':
 'Tap a pan or its number to select it. Choose Resample to change its colour.'
 showMatches()
}
$('sampleAgain').onclick=()=>{photoAction=photoAction==='move'?'select':'move';shadeControls()}
$('newPan').onclick=()=>{photoAction=photoAction==='add'?'select':'add';shadeControls()}
function entry(s={c:'#bc7772',f:'Unknown'},highlight=false){
let row=document.createElement('div');row.className='entry';row.point=s.point;row.tier=s.tier??0
row.innerHTML='<input aria-label="Shade colour" type=color value="'+s.c+'"><div><span class=panNumber></span><input class=panName type=text maxlength=100 hidden></div><select aria-label="Finish">'+opts(allFinishes)+'</select><input type=checkbox class=mark aria-label="Select shade for bulk finish"><button type=button aria-label="Remove shade">×</button>'
row.panName=row.querySelector('.panName')
row.panName.value=/^(Pan|Shade) [0-9]+$/.test(s.n)?'':s.n||''
row.children[2].value=s.f

row.children[2].onchange=row.children[3].onchange=()=>updateBulk()

row.lastChild.onclick=()=>{row.remove();focusIndex=-1;photoAction='select';draw()}
row.manual=s.manual===true
row.raw=typeof s.raw==='string'&&/^#[a-f0-9]{6}$/i.test(s.raw)?s.raw:undefined
row.children[0].oninput=()=>{row.manual=true;row.raw=undefined;draw();showMatches()}
row.area=Number.isFinite(s.area)&&s.area>0&&s.area<=.13?s.area:Number($('area').value)
row.onfocusin=e=>{if(e.target!==row.children[3])selectShade(row)}
row.onclick=e=>{if(e.target!==row.children[3]&&e.target!==row.lastChild&&row!==$('entries').children[focusIndex])selectShade(row)}
if(highlight)row.classList.add('chosen')
$('entries').append(row)
}
let original=document.createElement('canvas')
// Robust local estimate. Start with channel medians, then average nearby
// pixels with decreasing weight for colours far from the centre.
function samplePan(source,x,y,r){
 const {width:w,height:h}=source.canvas
 x=Math.max(0,Math.min(w-1,Math.round(x)))
 y=Math.max(0,Math.min(h-1,Math.round(y)))
 const left=Math.max(0,x-r),top=Math.max(0,y-r)
 const width=Math.min(w,x+r+1)-left,height=Math.min(h,y+r+1)-top
 const data=source.getImageData(left,top,width,height).data
 const bins=[0,1,2].map(()=>new Uint32Array(256))
 const offsets=[]
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  if((left+i-x)**2+(top+j-y)**2>r*r)continue
  const k=4*(j*width+i)
  offsets.push(k)
  for(let c=0;c<3;c++)bins[c][data[k+c]]++
 }
 let centre=bins.map(hist=>{
  let n=0
  return hist.findIndex(count=>(n+=count)>=offsets.length/2)
 })
 let support=0
 for(let pass=0;pass<2;pass++){
  let sum=[0,0,0],total=0
  support=0
  for(const k of offsets){
   const d2=(data[k]-centre[0])**2+(data[k+1]-centre[1])**2+(data[k+2]-centre[2])**2
   const weight=1/(1+(d2/1600)**2)
   if(d2<1600)support++
   total+=weight
   for(let c=0;c<3;c++)sum[c]+=weight*data[k+c]
  }
  centre=sum.map(v=>v/total)
 }
 const hex=a=>'#'+Array.from(a,v=>Math.round(v).toString(16).padStart(2,'0')).join('')
 const k=4*((y-top)*width+x-left)
 return {balanced:hex(centre),direct:hex(data.slice(k,k+3)),mixed:support<offsets.length*.65}
}
﻿let whiteRef=null,choosing=false,pendingRef=null
const corrected=document.createElement('canvas')
function validReference(c){
 if(typeof c!=='string'||!/^#[a-f0-9]{6}$/i.test(c))return false
 const a=rgb(c),low=Math.min(...a),high=Math.max(...a)
 return low>=40&&high<249&&high/low<=1.65
}
function locateLumina(source){
 const {width:w,height:h}=source.canvas
 const pixels=source.getImageData(0,0,w,h).data
 const light=new Uint8Array(w*h)
 for(let i=0;i<light.length;i++)light[i]=(pixels[4*i]+2*pixels[4*i+1]+pixels[4*i+2])>>2
 let detected=null
 // Match the three nested squares of a QR marker without reading its payload.
 for(const threshold of [135,95,175]){
  const hits=[]
  function finder(a,b,c,d,e){
   const m=(a+b+c+d+e)/7
   return m>=1.6&&c>2*m&&c<4*m&&Math.min(a,b,d,e)>.42*m&&Math.max(a,b,d,e)<1.75*m
  }
  for(let y=0;y<h;y++){
   let a=0,b=0,c=0,d=0,last=0
   for(let x=1;x<w;x++){
    const k=y*w+x
    if((light[k]<threshold)===(light[k-1]<threshold))continue
    const e=x-last
    if(light[k]>=threshold&&finder(a,b,c,d,e)){
     const cx=Math.floor(x-e-d-c/2),m=(a+b+c+d+e)/7
     function run(start,step,dark){
      let n=0
      while(n<5*m&&start>=0&&start<h&&(light[start*w+cx]<threshold)===dark){n++;start+=step}
      return n
     }
     const u=run(y,-1,true),v=run(y+1,1,true)
     const top=run(y-u,-1,false),bottom=run(y+v+1,1,false)
     if(finder(run(y-u-top,-1,true),top,u+v,bottom,run(y+v+1+bottom,1,true))&&Math.abs((u+v)/3-m)<.55*m){
      const cy=y+(v-u+1)/2
      const prev=hits.find(p=>Math.hypot(p.x-cx,p.y-cy)<m*1.6)
      if(prev){prev.x+=(cx-prev.x)/++prev.n;prev.y+=(cy-prev.y)/prev.n}
      else if(hits.length<500)hits.push({x:cx,y:cy,m,n:1})
     }
    }
    a=b;b=c;c=d;d=e;last=x
   }
  }
  const pts=hits.filter(p=>p.n>=2).sort((a,b)=>b.n-a.n).slice(0,32)
  for(const o of pts)for(const r of pts){
   const ux=r.x-o.x,uy=r.y-o.y,L=Math.hypot(ux,uy)
   if(L<10*o.m||L>19*o.m)continue
   for(const b of pts){
    const vx=b.x-o.x,vy=b.y-o.y
    if(Math.hypot(vx+uy,vy-ux)>.28*L)continue
    const pos=(x,y)=>[Math.round(o.x+x*ux+y*vx),Math.round(o.y+x*uy+y*vy)]
    const checks=[[-1.69,.88,0,2],[-.81,.88,2,0],[-1.69,1.76,2,1],[-.8,1.76,1,0],[.1,1.76,0,1],[.1,2.65,0,1],[1,2.65,0,2]]
    let score=0
    for(const [a,d,i,j] of checks){
     const [x,y]=pos(a,d)
     if(x<0||x>=w||y<0||y>=h)continue
     const k=4*(y*w+x)
     if(pixels[k+i]-pixels[k+j]>19)score++
    }
    if(score<6)continue
    // Search the large lower grey square for a flat, unclipped reference.
    const radius=Math.max(2,Math.round(L*.23))
    for(const t of [4.08,4.38,3.78]){
     const [x,y]=pos(-1.25,t)
     if(x<radius||x>=w-radius||y<radius||y>=h-radius)continue
     const patch=samplePan(source,x,y,radius)
     const card={x,y,radius,ref:null,contains(px,py){
      const det=ux*vy-uy*vx
      const a=((px-o.x)*vy-(py-o.y)*vx)/det,b=((py-o.y)*ux-(px-o.x)*uy)/det
      return a>-2.38&&a<1.95&&b>-.55&&b<5.95
     }}
     if(!patch.mixed&&validReference(patch.balanced))return {...card,ref:patch.balanced}
     // A confirmed card still needs masking even if its grey patch is unusable.
     if(score===checks.length)detected??=card
    }
   }
  }
 }
 return detected
}
function detectPans(source,card,wide=false){
 const {width:W,height:H}=source.canvas
 const pixels=source.getImageData(0,0,W,H).data
 const step=Math.max(1,Math.round(Math.max(W,H)/350))
 const w=Math.floor(W/step),h=Math.floor(H/step),n=w*h
 const values=new Float32Array(n*3),seen=new Uint8Array(n)
 for(let k=0;k<n;k++){
  const x=k%w*step,y=Math.floor(k/w)*step
  if(card?.contains(x,y)){seen[k]=1;continue}
  let r=0,g=0,b=0
  for(let j=0;j<step;j++)for(let i=0;i<step;i++){
   const l=((y+j)*W+x+i)*4
   r+=pixels[l];g+=pixels[l+1];b+=pixels[l+2]
  }
  const count=step*step
  values[3*k]=(r+2*g+b)/(4*count)
  values[3*k+1]=(r-g)/count
  values[3*k+2]=(b-g)/count
 }
 // A stricter edge threshold separates embossed pans from reflective rims.
 const threshold=wide?7:12,minArea=wide?.008:.0018,maxAspect=wide?3:2
 const queue=new Int32Array(n),regions=[]
 for(let k=0;k<n;k++){
  if(seen[k])continue
  let count=1,sx=0,sy=0,left=w,right=0,top=h,bottom=0
  queue[0]=k;seen[k]=1
  for(let i=0;i<count;i++){
   const p=queue[i],x=p%w,y=Math.floor(p/w)
   sx+=x;sy+=y;left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)
   for(const q of [p-1,p+1,p-w,p+w]){
    if(q<0||q>=n||seen[q]||Math.abs(q%w-x)>1)continue
    const a=3*p,b=3*q
    const diff=((values[a]-values[b])*.45)**2+(values[a+1]-values[b+1])**2+(values[a+2]-values[b+2])**2
    if(diff<threshold**2){queue[count++]=q;seen[q]=1}
   }
  }
  const dx=right-left+1,dy=bottom-top+1
  if(count<n*minArea||count>n*.24||!left||!top||right===w-1||bottom===h-1||Math.max(dx,dy)>maxAspect*Math.min(dx,dy)||count/(dx*dy)<.34)continue
  regions.push({x:Math.round((sx/count+.5)*step),y:Math.round((sy/count+.5)*step),radius:Math.max(2,Math.round(.26*step*Math.min(dx,dy)))})
 }
 if(!regions.length&&card&&!wide)return detectPans(source,card,true)
 return regions
}



function whiteTables(ref){
 // Scale linear sRGB channels to the reference's original luminance.
 const linear=Array.from({length:256},(_,i)=>{
  const v=i/255
  return v<=.04045?v/12.92:((v+.055)/1.055)**2.4
 })
 const [r,g,b]=rgb(ref).map(i=>linear[i])
 const y=.2126*r+.7152*g+.0722*b
 return [r,g,b].map(channel=>Uint8ClampedArray.from(linear,v=>{
  const t=v*y/channel
  return 255*(t<=.0031308?12.92*t:1.055*t**(1/2.4)-.055)
 }))
}
function adjustHex(hex,tables){
 return '#'+rgb(hex).map((v,i)=>tables[i][v].toString(16).padStart(2,'0')).join('')
}
let comparing=false
$('compare').onclick=()=>{
 comparing=!comparing
 $('compare').textContent=comparing?'Show correction':'Show original'
 draw()
}
function balanceCanvas(input,output,ref){
 const image=input.getContext('2d').getImageData(0,0,input.width,input.height)
 const [r,g,b]=whiteTables(ref),d=image.data
 for(let i=0;i<d.length;i+=4){
  d[i]=r[d[i]];d[i+1]=g[d[i+1]];d[i+2]=b[d[i+2]]
 }
 if(input!==output){output.width=input.width;output.height=input.height}
 output.getContext('2d').putImageData(image,0,0)
}
function updateBalance(message=''){
 const ref=choosing?pendingRef:whiteRef
 $('lumina').hidden=choosing;$('wbStart').hidden=choosing
 $('wbCancel').hidden=!choosing
 comparing=false;$('compare').textContent='Show original';$('compare').hidden=!pendingRef
 $('wbApply').hidden=!pendingRef
 $('wbClear').hidden=choosing||!whiteRef
 $('wbInfo').textContent=message||(choosing?(pendingRef?'Preview only. Apply to update photo shades, or tap another reference.':'Tap a matte grey or white patch in the same light as your makeup. Avoid glare and shadows.'):whiteRef?'White balance on · Manually chosen colours stay unchanged.':'Auréa looks for the Lumina card in new photos. Keep the QR marker, colour patches and grey square visible.')
 if(ref)balanceCanvas(original,corrected,ref)
 draw()
}
function chooseWhite(x,y){
 const radius=Math.max(1,Math.round(Math.min(canvas.width,canvas.height)*.014))
 const patch=samplePan(original.getContext('2d'),x,y,radius)
 pendingRef=null
 if(patch.mixed||!validReference(patch.balanced)){
  updateBalance('Try an evenly lit grey or white patch. This area is too dark, bright, colourful or uneven.')
  return
 }
 pendingRef=patch.balanced
 updateBalance()
}
function applyWhite(ref){
 const tables=ref&&whiteTables(ref)
 for(const row of $('entries').children){
  if((row.tier??0)!==activeTier||!row.point||row.manual)continue
  row.raw??=row.children[0].value
  row.children[0].value=tables?adjustHex(row.raw,tables):row.raw
 }
 showMatches();whiteRef=ref;if(tiers[activeTier])tiers[activeTier].whiteRef=ref
 choosing=false;pendingRef=null
 updateBalance()
}
$('wbStart').onclick=()=>{choosing=true;pendingRef=null;updateBalance()}
$('wbCancel').onclick=()=>{choosing=false;pendingRef=null;updateBalance()}
$('wbApply').onclick=()=>applyWhite(pendingRef)
$('wbClear').onclick=()=>applyWhite(null)

function showMatches(){
 const rows=Array.from($('entries').children)
 const count=rows.filter(row=>row.classList.contains('matched')).length
 const panel=$('panMatches')
 panel.innerHTML=rows.length?'<b>'+(count?count+(count===1?' match':' matches')+' \u00b7 ':'')+'Select a shade</b>':''
 rows.forEach((row,i)=>{
  const label=unitLabel(i,rows.length,editorPans())
  const number=row.children[1].firstElementChild
  number.textContent=label
  number.hidden=editorPans()
  row.panName.hidden=!editorPans()
  row.panName.placeholder=label
  row.panName.setAttribute('aria-label',label+' name (optional)')
  row.children[0].setAttribute('aria-label',label+' colour')
  row.children[2].setAttribute('aria-label',label+' finish')
  row.children[3].setAttribute('aria-label','Select '+label)
  row.lastChild.setAttribute('aria-label','Remove '+label)
  const button=document.createElement('button')
  button.type='button'
  button.classList.toggle('matched',row.classList.contains('matched'))
  button.setAttribute('aria-pressed',String(i===focusIndex))
  const swatch=document.createElement('i')
  swatch.style.setProperty('--swatch',row.children[0].value)
  const tier=tiers.length>1&&row.point?'Photo '+(row.tier+1):''
  if(hubbyMode){
   const text=document.createElement('span'),meta=document.createElement('small')
   text.textContent=label
   const finish=row.children[2].value
   meta.textContent=[finish==='Unknown'?'':finish,tier].filter(Boolean).join(' / ')
   if(meta.textContent)text.append(meta)
   button.append(swatch,text)
  }else button.append(swatch,label+(tier?' / '+tier:''))
  button.onclick=async()=>{
   await selectShade(row)
   if(!hubbyMode)row.scrollIntoView({block:'nearest'})
   else if(row.point&&!canvas.hidden)canvas.scrollIntoView({block:'nearest'})
  }
  panel.append(button)
 })
}
function ring(point,radius,ctx=canvas.getContext('2d')){
 ctx.beginPath();ctx.arc(...point,radius,0,2*Math.PI)
 ctx.lineWidth=Math.max(2,radius*.16);ctx.strokeStyle='#432732';ctx.stroke()
 ctx.lineWidth/=2;ctx.strokeStyle='white';ctx.stroke()
}
function draw(auto=false){
shadeControls()
$('picker').hidden=true
if(canvas.hidden)return
if(!openPhoto||!canvas.width)return
ctx.drawImage(!comparing&&(choosing?pendingRef:whiteRef)?corrected:original,0,0)
if(choosing)return
let row=$('entries').children[focusIndex],point=row?.tier===activeTier?row.point:null

for(const other of document.querySelectorAll('#entries .matched')){
 if(other!==row&&other.tier===activeTier&&other.point)ring(other.point,Math.max(1,Math.round(Math.min(canvas.width,canvas.height)*other.area)))
}
if(!point)return
if(hubbyMode){ring(point,Math.max(1,Math.round(Math.min(canvas.width,canvas.height)*row.area)));return}
$('picker').hidden=false
$('area').querySelector('[data-scan]')?.remove()
if(![.015,.038,.075].includes(row.area)){
 const opt=new Option('Detected area',String(row.area));opt.dataset.scan='1';$('area').append(opt)
}
$('area').value=String(row.area)
const radius=Math.max(1,Math.round(Math.min(canvas.width,canvas.height)*row.area))
const picked=samplePan(original.getContext('2d'),...point,radius)
const tables=whiteRef&&whiteTables(whiteRef)
function setSample(key){
 row.manual=false;row.raw=picked[key]
 row.children[0].value=tables?adjustHex(row.raw,tables):row.raw
}
if(auto===true){setSample('balanced');showMatches()}
$('pickName').textContent=unitLabel(focusIndex,$('entries').children.length,editorPans())+' · '+row.children[0].value
for(const key of ['balanced','direct']){
 const button=$(key)
 const colour=tables?adjustHex(picked[key],tables):picked[key]
 button.firstChild.style.background=colour
 button.setAttribute('aria-pressed',String(row.children[0].value===colour))
 button.onclick=()=>{setSample(key);draw();showMatches()}
}
$('quality').textContent=picked.mixed?'Mixed colours in the circle. Try a smaller area for edges or a wider area for a shadow.':'Balanced uses the circle. At tap uses the centre pixel.'
ring(point,radius)
}
function balanceSelection(){
 const row=$('entries').children[focusIndex]
 if(!row?.point||canvas.hidden)return
 row.area=Number($('area').value)
 draw(true)
}
$('area').onchange=balanceSelection
function resetPicker(){
 $('picker').hidden=true
}
function photoX(label,remove){
 const x=document.createElement('button')
 x.type='button';x.className='photoX';x.textContent=String.fromCharCode(215)
 x.title=label;x.setAttribute('aria-label',label);x.onclick=remove
 return x
}
function showCover(){
 $('caseAdd').hidden=!!cover
 $('preview').replaceChildren()
 if(!cover)return
 const img=new Image();img.src=cover;img.alt=fashion?'Fashion item':'Product packaging'
 if(fashion&&!hubbyMode){
  const hint=document.createElement('small')
  hint.textContent='Tap the photo to add up to five colours. Pick the main colour first.'
  img.style.cursor='crosshair'
  img.onclick=e=>{
   if(hubbyMode||!img.naturalWidth)return
   if($('colourPicks').children.length>5){hint.textContent='Remove a colour in Style & details to pick another.';return}
   const rect=img.getBoundingClientRect()
   const tile=document.createElement('canvas')
   tile.width=tile.height=9
   const ctx=tile.getContext('2d')
   const x=(e.clientX-rect.left)/rect.width*img.naturalWidth
   const y=(e.clientY-rect.top)/rect.height*img.naturalHeight
   ctx.drawImage(img,Math.max(0,Math.min(img.naturalWidth-9,x-4)),Math.max(0,Math.min(img.naturalHeight-9,y-4)),9,9,0,0,9,9)
   const pixels=ctx.getImageData(0,0,9,9).data
   const colour='#'+[0,1,2].map(i=>pixels.filter((_,j)=>j%4===i).sort()[40].toString(16).padStart(2,'0')).join('')
   addColour(colour)
   $('styleEditor').open=true
   hint.textContent='Added '+colour+' · '+($('colourPicks').children.length-1)+' of 5 colours'
  }
  $('preview').append(hint)
 }
 $('preview').append(img,photoX(fashion?'Remove item photo':'Remove packaging photo',()=>{cover='';showCover()}))
}
function showTiers(){
 $('tiers').replaceChildren()
 tiers.forEach((t,i)=>{
  const box=document.createElement('div'),button=document.createElement('button'),img=new Image()
  box.className='tier';button.type='button';button.setAttribute('aria-pressed',String(i===activeTier))
  img.src=t.src;img.alt=''
  button.append(img,'Photo '+(i+1))
  button.onclick=()=>{if(i!==activeTier)switchTier(i)}
  box.append(button,photoX('Remove photo '+(i+1),()=>{
   if(!confirm('Remove photo '+(i+1)+'? Its shades will stay, without photo positions.'))return
   tiers.splice(i,1)
   for(const row of $('entries').children){
    if(row.tier===i){row.point=undefined;row.tier=0}
    else if(row.tier>i)row.tier--
   }
   switchTier(Math.max(0,Math.min(activeTier-(i<activeTier?1:0),tiers.length-1)))
  }))
  $('tiers').append(box)
 })
 const active=$('tiers').children[activeTier]
 if(active)$('tiers').scrollLeft=active.offsetLeft-$('tiers').firstChild.offsetLeft
}
async function switchTier(i,scan=false,selected=-1){
 activeTier=i
 const t=tiers[i]
 openPhoto=t?.src||''
 whiteRef=validReference(t?.whiteRef)?t.whiteRef:null
 const rows=Array.from($('entries').children)
 focusIndex=selected>=0?selected:rows.findIndex(row=>row.point&&row.tier===i)
 photoAction=focusIndex<0||editingBrowPans()?'add':'select'
 showTiers()
 await showOpen(scan)
}
function findCard(){
 const found=locateLumina(original.getContext('2d'))
 if(!found){
  $('wbInfo').textContent='Lumina card not detected. Use Manual balance and tap the large grey square.'
  return
 }
 if(!found.ref){
  $('wbInfo').textContent='Lumina card found, but the grey patch is unreliable. Colours unchanged. Try even lighting or use Manual balance.'
  return
 }
 choosing=true;pendingRef=found.ref
 updateBalance('Lumina preview · Check the ring is inside the large grey patch. Apply balance or cancel to keep the previous colours.')
 ctx.beginPath();ctx.arc(found.x,found.y,found.radius,0,Math.PI*2)
 ctx.strokeStyle='#482138';ctx.lineWidth=Math.max(3,found.radius*.24);ctx.stroke()
 ctx.strokeStyle='white';ctx.lineWidth/=2;ctx.stroke()
}
$('lumina').onclick=findCard
async function showOpen(scan=false){
const load=++loadVersion
choosing=false;pendingRef=null;$('wb').hidden=true
resetPicker();canvas.hidden=true;shadeControls();if(!openPhoto)return
let img=new Image();img.src=openPhoto;try{await img.decode()}catch{if(load===loadVersion)$('tip').textContent='Photo unavailable. Check your connection and reopen this product.';return}if(load!==loadVersion)return
original.width=canvas.width=img.width;original.height=canvas.height=img.height
original.getContext('2d').drawImage(img,0,0);canvas.hidden=false;$('wb').hidden=false;updateBalance();if(scan)findCard()
}
function suggestions(field,brand='',source=items.filter(p=>isFashion(p)===fashion)){
 const names=new Map()
 if(field==='place')source=[...source].sort((a,b)=>placeOrder(b)-placeOrder(a))
 for(const p of source){
  if(brand&&p.brand.trim().toLowerCase()!==brand)continue
  const value=String(p[field]??'').trim(),key=value.toLowerCase()
  if(value&&!names.has(key))names.set(key,value)
 }
 return field==='place'?[...names.values()]:[...names.values()].sort(byName)
}
function historyValues(field,query=''){
 const brand=filterKey($('brand').value),series=filterKey($('series').value),name=filterKey($('name').value)
 const term=filterKey(query)
 let source=items.filter(p=>isFashion(p)===fashion)
 if(field!=='brand'&&field!=='place'){
  const matchingBrand=source.filter(p=>filterKey(p.brand)===brand)
  if(brand&&matchingBrand.length)source=matchingBrand
  if(!fashion&&(field==='name'||field==='colourLabel')&&series){
   const same=source.filter(p=>filterKey(p.series)===series)
   if(same.length)source=same
  }
  if(field==='colourLabel'&&name){
   const same=source.filter(p=>filterKey(p.name)===name)
   if(same.length)source=same
  }
 }
 const matches=suggestions(field,'',source).filter(v=>filterKey(v).includes(term))
 return field==='place'?matches:matches
  .sort((a,b)=>Number(filterKey(b).startsWith(term))-Number(filterKey(a).startsWith(term)))
}
// Older products retain their newest-first inventory order until a location is used.
const placeOrder=p=>Number.isSafeInteger(p.placeOrder)?p.placeOrder:0
let placePicked=false
function rememberPlace(p,previous){
 if(!p.place)return
 if(placePicked||filterKey(p.place)!==filterKey(previous?.place)){
  p.placeOrder=items.reduce((max,item)=>Math.max(max,placeOrder(item)),0)+1
 }else if(previous?.placeOrder)p.placeOrder=previous.placeOrder
}
let dismissHistory=()=>{}
function setupHistory(input){
 const field=input.id,list=$(field+'List'),toggle=input.nextElementSibling
 let cursor=-1,values=[]
 function close(){
  list.hidden=true;cursor=-1
  input.setAttribute('aria-expanded','false')
  input.removeAttribute('aria-activedescendant')
 }
 function choose(i){
  input.focus({preventScroll:true})
  if(field==='place')placePicked=true
  input.value=values[i]
  input.dispatchEvent(new Event('change',{bubbles:true}))
  close()
 }
 function show(query=''){
  dismissHistory();dismissHistory=close
  values=historyValues(field,query)
  list.replaceChildren()
  values.forEach((value,i)=>{
   const option=document.createElement('div')
   option.setAttribute('role','option')
   option.id=field+'Opt'+i;option.textContent=value
   option.onmousedown=e=>e.preventDefault()
   option.onclick=()=>choose(i)
   list.append(option)
  })
  if(!values.length){
   if(query){close();return}
   const empty=document.createElement('small')
   empty.textContent='No saved suggestions yet'
   list.append(empty)
  }
  list.hidden=false;list.scrollTop=0
  input.setAttribute('aria-expanded','true')
  const box=input.getBoundingClientRect(),modal=$('editorBody').getBoundingClientRect()
  const below=Math.min(modal.bottom,window.visualViewport?.height||innerHeight)-box.bottom
  const above=box.top-Math.max(0,modal.top)
  const up=below<165&&above>below
  list.classList.toggle('above',up)
  list.style.maxHeight=Math.max(70,Math.min(210,(up?above:below)-10))+'px'
 }
 input.onfocus=()=>show()
 input.onclick=()=>{if(list.hidden)show()}
 input.oninput=()=>show(input.value)
 input.onblur=()=>close()
 toggle.onmousedown=e=>e.preventDefault()
 toggle.onclick=()=>{
  if(!list.hidden){close();return}
  input.focus({preventScroll:true});show()
 }
 input.onkeydown=e=>{
  if(e.isComposing)return
  if(e.key==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();close();return}
  if(e.key==='Enter'&&cursor>=0){e.preventDefault();choose(cursor);return}
  if(!['ArrowDown','ArrowUp'].includes(e.key))return
  e.preventDefault()
  if(list.hidden)show()
  if(!values.length)return
  if(cursor>=0)list.children[cursor].setAttribute('aria-selected','false')
  cursor=e.key==='ArrowDown'?(cursor+1)%values.length:cursor<=0?values.length-1:cursor-1
  const option=list.children[cursor]
  option.setAttribute('aria-selected','true')
  input.setAttribute('aria-activedescendant',option.id)
  option.scrollIntoView({block:'nearest'})
 }
}
document.querySelectorAll('.historyBox input').forEach(setupHistory)
if(typeof window!=='undefined'){
 window.addEventListener('storage',event=>{
  if(event.key!=='aurea-hubby-mode')return
  setHubbyMode(event.newValue==='true')
  if($('hairDialog').open)showHair(hairActive)
  render()
  if($('editor').open){
   if($('review').open)$('review').close()
   for(const field of document.querySelectorAll('#product input,#product select'))field.disabled=hubbyMode
   syncFormat()
   $('heading').textContent=hubbyMode?'View only':current<0?'New product':'Edit product'
   if(hubbyMode){choosing=false;pendingRef=null;photoAction='select';dismissHistory()}
   draw()
  }
 })
}
function edit(p,j=-1,matches=[]){
if(hubbyMode&&!p)return
placePicked=false
photoAction=p?.shades.length?'select':'add';current=items.indexOf(p);$('product').reset();$('finishHelp').open=false;$('bulkFinish').open=false;$('entries').replaceChildren();focusIndex=j
$('heading').textContent=hubbyMode?'View only':p?'Edit product':'New product'
$('remove').hidden=current<0;$('save').textContent='Save product'
for(let k of ['name','brand','place','kind','colourLabel','series'])$(k).value=p?.[k]??(k==='kind'?(fashion?'Clothing':kinds[0]):'')
if(fashion){
 $('heading').textContent=hubbyMode?'View only':p?'Edit fashion item':'New fashion item'
 $('save').textContent='Save item'
 $('series').value=''
 setSeasons(p?wornIn(p):[])
 setOptions($('setChoice'),wardrobeSets)
 $('setChoice').value=p?.setId||''
 $('setDetails').open=!!p?.setId
 updateSetChoice()
}
$('remove').textContent=fashion?'Delete item':'Delete product'
$('usedField').hidden=fashion||current<0
$('usedUp').checked=!!p?.archivedAt
$('usedHelp').textContent=p?.archivedAt?'In the archive. Untick and save to restore this product.':'Move to the archive on save. Photos and shades are kept, but excluded from your collection and looks.'
if(p?.archivedAt){
 $('heading').textContent='Archived product'
}
$('usedUp').onchange=()=>{
 $('save').textContent=$('usedUp').checked&&!p?.archivedAt?'Archive':!$('usedUp').checked&&p?.archivedAt?'Restore':'Save product'
}
$('stock').hidden=fashion
$('stock').open=false
for(const key of stockFields)$(key).value=p?.[key]||''
updateStockSummary()
$('itemSize').value=p?.size||''
$('material').value=p?.material||''
dismissHistory()
$('setAside').checked=p?.setAside===true
$('colourless').checked=!!p&&isClear(p)
$('clearTexture').value=p?.colourlessFinish||''
$('clearHelp').open=false
syncDetails(p)
loadStyle(p)
for(const key of scentKeys)$(key).value=p?.[key]??''
editVersion++
cover=p?.cover||'';showCover()
tiers=p?.openPhoto?[{src:p.openPhoto,whiteRef:p.whiteRef},...(p.extraPhotos||[]).map(t=>({...t}))]:[]
p?.shades.forEach((s,i)=>{
 entry(s,i===j)
 if(matches.includes(i))$('entries').lastChild.classList.add('matched')
})
switchTier(tiers[p?.shades[j]?.tier]?p.shades[j].tier:0,false,j)
for(const field of document.querySelectorAll('#product input,#product select'))field.disabled=hubbyMode
$('colourless').disabled=hubbyMode||clearFormat($('kind').value,$('format').value)
$('editor').showModal();$('editorBody').scrollTop=0
}
$('add').onclick=()=>edit();$('more').onclick=()=>{entry();$('entries').lastChild.children[2].focus()}
for(let id of ['inside','outside'])$(id).onchange=async e=>{
const version=editVersion;let file=e.target.files[0];if(!file)return
let url=URL.createObjectURL(file),img=new Image();$('save').disabled=true
try{img.src=url;await img.decode();let c=document.createElement('canvas'),scale=Math.min(1,1400/Math.max(img.width,img.height));c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height)
let data=c.toDataURL('image/jpeg',.85)
if(version!==editVersion)return
if(id==='inside'){tiers.push({src:data,whiteRef:null});await switchTier(tiers.length-1,true)}else{cover=data;showCover()}
}catch{alert('Could not open this photo. Try a JPEG or a screenshot.')}finally{URL.revokeObjectURL(url);$('save').disabled=false;e.target.value=''}
}
canvas.onclick=e=>{
let b=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)*canvas.width/b.width),y=Math.floor((e.clientY-b.top)*canvas.height/b.height)
if(choosing){chooseWhite(x,y);return}
const rows=Array.from($('entries').children)
if(photoAction==='move'&&rows[focusIndex]){
 rows[focusIndex].tier=activeTier;rows[focusIndex].point=[x,y]
 photoAction='select'
 balanceSelection()
 return
}
let nearest=null,limit=editingBrowPans()&&photoAction==='add'
 ?Math.max(8*canvas.width/b.width,.022*Math.min(canvas.width,canvas.height))
 :Math.max(18*canvas.width/b.width,.055*Math.min(canvas.width,canvas.height))
for(const row of rows){
 if(!row.point||row.tier!==activeTier)continue
 const d=Math.hypot(x-row.point[0],y-row.point[1])
 if(d<=limit){nearest=row;limit=d}
}
if(nearest){
 const addingBrow=editingBrowPans()&&photoAction==='add'
 selectShade(nearest)
 if(addingBrow){photoAction='add';shadeControls()}
 return
}
if(hubbyMode)return
if(photoAction!=='add'&&rows.length){
 $('tip').textContent='No saved point here. Select a shade by number or choose Add from photo.'
 return
}
focusIndex=$('entries').children.length
entry({c:'#000000',f:'Unknown',tier:activeTier,point:[x,y]})
if(!editorPans())photoAction='select'
balanceSelection()
}
let proposals=[],corners=[],gridPicking=false,drag=null,selectedPan=-1
const reviewCanvas=$('reviewPhoto'),reviewCtx=reviewCanvas.getContext('2d')
const reviewScale=()=>reviewCanvas.width/Math.max(1,reviewCanvas.getBoundingClientRect().width)
function blocked(x,y){
 if(reviewCard?.contains(x,y))return true
 return Array.from($('entries').children).some(row=>row.tier===activeTier&&row.point&&Math.hypot(row.point[0]-x,row.point[1]-y)<Math.min(canvas.width,canvas.height)*.06)
}
function proposal(x,y,r){
 const radius=Math.max(1,Math.round(r))
 const raw=samplePan(original.getContext('2d'),x,y,radius).balanced
 return {x,y,radius,raw,c:whiteRef?adjustHex(raw,whiteTables(whiteRef)):raw}
}
function paintReview(){
 const scale=reviewScale()
 reviewCtx.drawImage(whiteRef?corrected:original,0,0)
 function marker(x,y,r,label,active){
  reviewCtx.beginPath();reviewCtx.arc(x,y,r,0,2*Math.PI)
  reviewCtx.lineWidth=4*scale;reviewCtx.strokeStyle='#482832';reviewCtx.stroke()
  reviewCtx.lineWidth=2*scale;reviewCtx.strokeStyle=active?'#ffda80':'white';reviewCtx.stroke()
  reviewCtx.font='bold '+12*scale+'px sans-serif'
  reviewCtx.textAlign='center';reviewCtx.textBaseline='middle'
  reviewCtx.lineWidth=3*scale;reviewCtx.strokeStyle='#492331';reviewCtx.strokeText(label,x,y)
  reviewCtx.fillStyle='white';reviewCtx.fillText(label,x,y)
 }
 for(const row of $('entries').children){
  if(row.tier===activeTier&&row.point)marker(...row.point,8*scale,'✓',false)
 }
 if(gridPicking)corners.forEach(({x,y})=>marker(x,y,10*scale,'1',true))
 else proposals.forEach((p,i)=>marker(p.x,p.y,p.radius,String(i+1),i===selectedPan))
}
function reviewUI(){
 paintReview()
 const p=proposals[selectedPan]
 $('scanHint').textContent=gridPicking?(corners.length?'Tap the centre of the bottom-right pan.':'Set rows and columns, then tap the centre of the top-left pan.'):
 proposals.length?'Drag a circle to move it. Tap an empty spot to add a pan. Select a swatch to resize or remove it.':'No new pans selected. Tap the photo to add one or try Grid.'
 $('panSizes').hidden=!p||gridPicking
 $('scanGrid').hidden=!gridPicking
 $('acceptPans').disabled=gridPicking||!proposals.length
 $('acceptPans').textContent='Add '+proposals.length+(proposals.length===1?' shade':' shades')
 $('scanChips').replaceChildren()
 if(gridPicking)return
 if(p){
  $('panSize').max=Math.max(p.radius,Math.round(Math.min(canvas.width,canvas.height)*.12))
  $('panSize').value=p.radius
  $('dropPan').textContent='Remove '+(selectedPan+1)
 }
 proposals.forEach((pan,i)=>{
  const b=document.createElement('button')
  b.type='button';b.textContent=String(i+1);b.style.setProperty('--swatch',pan.c)
  b.setAttribute('aria-pressed',String(i===selectedPan))
  b.onclick=()=>{selectedPan=i;reviewUI()}
  $('scanChips').append(b)
 })
}
let reviewCard=null
function scan(grid){
 if(hubbyMode)return
 if(canvas.hidden||choosing)return
 if(!$('review').open){$('scanHelp').open=false;$('scanFinish').value='Unknown';$('review').showModal();$('reviewBody').scrollTop=0}
 reviewCanvas.width=canvas.width;reviewCanvas.height=canvas.height
 const source=original.getContext('2d')
 reviewCard=locateLumina(source)
 gridPicking=grid;corners=[];drag=null;proposals=[]
 if(!grid){
  const found=detectPans(source,reviewCard).filter(p=>!blocked(p.x,p.y)).sort((a,b)=>a.y-b.y)
  while(found.length){
   const first=found.shift(),batch=[first]
   while(found.length&&found[0].y-first.y<first.radius*2.4)batch.push(found.shift())
   for(const p of batch.sort((a,b)=>a.x-b.x))proposals.push(proposal(p.x,p.y,p.radius))
  }
 }
 selectedPan=proposals.length?0:-1
 reviewUI()
}
$('autoPans').onclick=$('retryScan').onclick=()=>scan(false)
$('gridPans').onclick=$('retryGrid').onclick=()=>scan(true)
$('cancelScan').onclick=()=>$('review').close()
$('dropPan').onclick=()=>{
 proposals.splice(selectedPan,1);selectedPan=Math.min(selectedPan,proposals.length-1);reviewUI()
}
$('panSize').oninput=e=>{
 const p=proposals[selectedPan]
 proposals[selectedPan]=proposal(p.x,p.y,+e.target.value);reviewUI()
}
function gridPositions(a,b,rows,cols){
 const dx=cols>1?(b.x-a.x)/(cols-1):0,dy=rows>1?(b.y-a.y)/(rows-1):0
 if((cols>1&&dx<3)||(rows>1&&dy<3))return []
 const radius=Math.min(dx||Infinity,dy||Infinity,Math.min(canvas.width,canvas.height)*.22)*.22
 return Array.from({length:rows*cols},(_,i)=>({x:Math.round(a.x+dx*(i%cols)),y:Math.round(a.y+dy*Math.floor(i/cols)),radius}))
}
function reviewPoint(e){
 const b=reviewCanvas.getBoundingClientRect()
 return {x:Math.max(0,Math.min(canvas.width-1,Math.round((e.clientX-b.left)*canvas.width/b.width))),y:Math.max(0,Math.min(canvas.height-1,Math.round((e.clientY-b.top)*canvas.height/b.height)))}
}
reviewCanvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 const {x,y}=reviewPoint(e)
 if(gridPicking){
  const rows=+$('gridRows').value,cols=+$('gridCols').value
  if(![rows,cols].every(v=>Number.isInteger(v)&&v>=1&&v<=20)||rows*cols>100){$('scanHint').textContent='Use 1 to 20 rows and columns, up to 100 pans.';return}
  if(!corners.length&&rows*cols>1){corners.push({x,y});reviewUI();return}
  const points=gridPositions(corners[0]||{x,y},{x,y},rows,cols)
  if(!points.length){corners=[];reviewUI();return}
  proposals=points.filter(p=>!blocked(p.x,p.y)).map(p=>proposal(p.x,p.y,p.radius))
  selectedPan=proposals.length?0:-1;gridPicking=false;reviewUI();return
 }
 let best=Infinity,index=-1
 proposals.forEach((p,i)=>{
  const d=Math.hypot(p.x-x,p.y-y)
  if(d<best&&d<Math.max(p.radius,13*reviewScale())){index=i;best=d}
 })
 if(index<0){
  if(blocked(x,y)){$('scanHint').textContent='This area contains a saved shade or the Lumina card.';return}
  index=proposals.push(proposal(x,y,Math.min(canvas.width,canvas.height)*.03))-1
 }
 selectedPan=index
 drag={...proposals[index],startX:x,startY:y}
 reviewCanvas.setPointerCapture(e.pointerId);reviewUI()
}
reviewCanvas.onpointermove=e=>{
 if(!drag||!e.isPrimary)return
 const p=reviewPoint(e)
 const x=Math.max(0,Math.min(canvas.width-1,drag.x+p.x-drag.startX)),y=Math.max(0,Math.min(canvas.height-1,drag.y+p.y-drag.startY))
 if(!blocked(x,y)){Object.assign(proposals[selectedPan],{x,y});paintReview()}
}
reviewCanvas.onlostpointercapture=()=>{
 if(!drag)return
 const p=proposals[selectedPan];drag=null
 if(p)proposals[selectedPan]=proposal(p.x,p.y,p.radius)
 reviewUI()
}
$('acceptPans').onclick=()=>{
 if(gridPicking||!proposals.length)return
 focusIndex=$('entries').children.length

 for(const p of proposals){

  entry({f:$('scanFinish').value,c:p.c,raw:p.raw,point:[p.x,p.y],tier:activeTier,area:p.radius/Math.min(canvas.width,canvas.height)})
 }
 $('review').close();photoAction='select';draw()
}

$('product').onsubmit=e=>{
e.preventDefault()
if(hubbyMode)return
const scent=$('kind').value==='Fragrances'
const clearBrow=$('kind').value==='Eyebrow'&&$('format').value==='Clear gel'
const clear=!fashion&&!scent&&($('colourless').checked||clearFormat($('kind').value,$('format').value))
if(!fashion&&!scent&&!clear&&choosing)return alert('Apply or cancel white balance before saving.')
let shades=Array.from($('entries').children,({children:a,point,raw,manual,tier,area,panName},i)=>({tier,area,raw,manual,c:a[0].value,n:(editorPans()&&panName.value.trim())||unitLabel(i,$('entries').children.length,editorPans()),f:a[2].value,point}))
if($('kind').value===settingKind)for(const shade of shades)shade.f=$('detail').value||'Unknown'
if(clear&&shades.length){
 if(!confirm('Saving as clear removes the recorded shades. Keep the product photos and continue?'))return
 shades=[]
}
if(!fashion&&!scent&&!clear&&!optionalShade($('kind').value,$('format').value)&&!shades.length)return alert('Sample the photo or add a shade first.')
let p={shades,cover,format:$('format').value,detail:scent?selectedScents().join(', '):$('detail').value,openPhoto:tiers[0]?.src||'',whiteRef:tiers[0]?.whiteRef??null,extraPhotos:tiers.slice(1)};for(let k of ['brand','name','place','kind','colourLabel','series'])p[k]=$(k).value.trim()

if(!fashion){
 const counts=readStock()
 if(!scent&&$('setAside').checked)p.setAside=true
 if(!validStock(counts))return alert('Enter whole numbers of zero or more for backups and refills.')
 for(const key of stockFields)if(counts[key])p[key]=counts[key]
 if(current>=0&&$('usedUp').checked){
  if(!items[current].archivedAt&&stockLabel(p)&&!confirm('This entry includes '+stockLabel(p)+'. Archive the entire entry? To keep using a spare, cancel, untick Used up and reduce the spare count instead.'))return
  p.archivedAt=items[current].archivedAt||Date.now()
 }
}
if(fashion){
 delete p.series
 delete p.detail
 p.seasons=selectedSeasons()
 if(!assignSet(p))return
 Object.assign(p,{collection:'fashion',size:$('itemSize').value.trim(),material:$('material').value.trim(),shades:[],openPhoto:'',extraPhotos:[]})
}else if(clear){
 p.colourless=true
 if(p.kind!==settingKind&&$('clearTexture').value)p.colourlessFinish=$('clearTexture').value
 if(clearBrow)p.colourLabel=''
}else if(scent){
 if(current>=0&&items[current].kind!=='Fragrances'&&!confirm('Changing to Fragrances removes the saved makeup shades and product photos. Continue?'))return
 Object.assign(p,{shades:[],openPhoto:'',whiteRef:null,extraPhotos:[],colourLabel:''})
 for(const key of scentKeys)p[key]=$(key).value.trim()
}else if(current>=0&&items[current].kind==='Fragrances'&&!confirm('Changing category removes the saved fragrance details. Continue?'))return
saveStyle(p,items[current])
rememberPlace(p,items[current])
const next=items.map(item=>p.setId&&isFashion(item)&&item.setId===p.setId&&item.setName!==p.setName?{...item,setName:p.setName}:item)
if(current<0)next.unshift(p);else next[current]=p
writeShared(next,e.submitter===$('saveNext')&&p.setId?()=>startPiece(p):undefined)
}
$('remove').onclick=()=>{if(confirm(fashion?'Delete this fashion item?':'Delete this product?'))writeShared(items.filter((_,i)=>i!==current))}
$('data').onclick=()=>$('back').showModal()
$('download').onclick=()=>{
if(!items.length&&!Object.keys(hairPrefs).length)return alert('Add your own products before exporting.')
location.href='/export'
}
$('upload').onchange=async e=>{
try{
const backup=JSON.parse(await e.target.files[0].text())
const {items:next,hairPrefs:restored={}}=backup
// Version 1 exports used a single app-specific marker plus the collection and optional preferences.
const fields=Object.keys(backup).filter(key=>key!=='items'&&key!=='hairPrefs')
const version=Object.hasOwn(backup,'aurea')?backup.aurea:fields.length===1?backup[fields[0]]:undefined
if(!validHairPrefs(restored)||version!==1||!Array.isArray(next)||(!next.length&&!Object.keys(restored).length)||!next.every(p=>validStyleData(p)&&validStock(p)&&(p.setAside===undefined||typeof p.setAside==='boolean')&&(p.colourlessFinish===undefined||p.colourless===true&&typeof p.colourlessFinish==='string'&&Object.hasOwn(finishEffects,p.colourlessFinish))&&(p.colourless===undefined||p.colourless===true&&!p.shades.length&&!isFashion(p)&&p.kind!=='Fragrances')&&[p.brand,p.name??'',p.place,p.colourLabel??'',p.series??'',p.format??'',p.detail??''].every(v=>typeof v==='string')&&(isFashion(p)?p.collection==='fashion'&&validWardrobe(p)&&[p.size,p.material].every(v=>typeof v==='string'):kinds.includes(p.kind)&&!p.collection)&&Array.isArray(p.extraPhotos??[])&&[p.cover,p.openPhoto,...(p.extraPhotos??[]).map(t=>t.src)].every(v=>typeof v==='string'&&(!v||/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(v)))&&Array.isArray(p.shades)&&(isFashion(p)?p.shades.length===0:p.kind==='Fragrances'?p.shades.length===0&&scentKeys.every(key=>typeof (p[key]??'')==='string'):p.kind==='Eyebrow'&&p.format==='Clear gel'?p.shades.length===0:isClear(p)||p.shades.length>0)&&p.shades.every(s=>typeof s.n==='string'&&typeof s.c==='string'&&/^#[a-f0-9]{6}$/i.test(s.c)&&allFinishes.includes(s.f)&&(!s.point||Array.isArray(s.point)&&s.point.length===2&&s.point.every(Number.isFinite)))))throw Error()
const clothingCount=next.filter(isFashion).length,archiveCount=next.filter(p=>p.archivedAt).length
if(confirm('Replace both collections with '+(next.length-clothingCount-archiveCount)+' active Beauty, '+archiveCount+' archived and '+clothingCount+' Fashion items?'+(!clothingCount&&items.some(isFashion)?' This clears your wardrobe.':''))){
 await writeShared(next,null,false,restored)
}
}catch{alert('Choose a valid Auréa backup.')}finally{e.target.value=''}
}
function outsideDialog(dialog,event){
 const b=dialog.getBoundingClientRect()
 return event.target===dialog&&(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)
}
for(const id of ['editor','back','review','shadePhoto','usedArchive','overview','setView','batchDialog','hairDialog']){
 const dialog=$(id)
 let outsidePointer=null
 dialog.onpointerdown=e=>{
  outsidePointer=e.isPrimary&&e.button===0&&outsideDialog(dialog,e)?e.pointerId:null
 }
 dialog.onpointercancel=()=>{outsidePointer=null}
 dialog.onclick=e=>{
  const dismiss=outsidePointer!==null&&(e.pointerId==null||e.pointerId===outsidePointer)&&outsideDialog(dialog,e)
  outsidePointer=null
  if(dismiss&&dialog.open&&!busy)dialog.close()
 }
}
if(typeof window!=='undefined'&&window.addEventListener){
 const updateTopButton=()=>{$('toTop').inert=window.scrollY<250}
 window.addEventListener('scroll',updateTopButton,{passive:true})
 updateTopButton()
 $('toTop').onclick=()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
function statusText(t){$('state').textContent=t}
const loadedBuild=document.querySelector?.('meta[name="aurea-build"]')?.content||'__AUREA_BUILD__'
const viewKey='aurea-reload-view'
function reloadIfChanged(response){
 const version=response.headers.get('X-Aurea-Build')
 if(selecting||!version||version===loadedBuild||busy||document.hidden||document.querySelector('dialog[open]'))return false
 try{
  const filters=Object.fromEntries(['query','brandFilter','seriesFilter','setFilter','placeFilter','availabilityFilter','aestheticFilter','wearFilter','category','finish','scentFilter','seasonFilter','custom'].map(id=>[id,$(id).value]))
  sessionStorage.setItem(viewKey,JSON.stringify({mode,playing,fashion,hairView,beautyView,family,target,filters,y:window.scrollY}))
 }catch{}
 location.reload()
 return true
}
function restoreView(){
 let view
 try{
  view=JSON.parse(sessionStorage.getItem(viewKey))
  sessionStorage.removeItem(viewKey)
 }catch{return}
 if(!view?.filters)return
 fashion=!!view.fashion;hairView=fashion&&!!view.hairView;configureCollection()
 for(const id of ['aestheticFilter','wearFilter'])$(id).value=view.filters[id]||''
 mode=!!view.mode;playing=!!view.playing
 beautyView=view.beautyView||(playing?'playground':mode?'library':'collection')
 family=Object.hasOwn(families,view.family)?view.family:''
 target=/^#[a-f0-9]{6}$/i.test(view.target)?view.target:''
 for(const id of ['query','category','finish','scentFilter','seasonFilter','custom'])$(id).value=view.filters[id]
 filterOptions('brandFilter','All brands',suggestions('brand'))
 $('brandFilter').value=view.filters.brandFilter
 filterOptions('seriesFilter','All series',suggestions('series',$('brandFilter').value))
 $('seriesFilter').value=view.filters.seriesFilter
 if(fashion){
  setOptions($('setFilter'),setsFor(items),true)
  $('setFilter').value=view.filters.setFilter||''
 }
 filterOptions('placeFilter','All locations',suggestions('place'))
 $('placeFilter').value=view.filters.placeFilter||''
 $('availabilityFilter').value=view.filters.availabilityFilter||''
 requestAnimationFrame(()=>window.scrollTo(0,view.y))
}
// Only publish a snapshot after its photos have all been stored.
const canCache=typeof navigator!=='undefined'&&'serviceWorker' in navigator&&window.isSecureContext&&'caches' in window
let offlineEnabled=false,syncing=false,cachedRev=-1,retryAt=0
function browsingOnly(value){
 if(offline===value)return
 offline=value
 $('hubbyMode').disabled=$('download').disabled=value
 setHubbyMode(preferredMode,false)
 $('addHair').hidden=hubbyMode
 if(value&&!playing)render()
 else if(!value&&!playing&&!mode)$('selectItems').hidden=hubbyMode||!items.some(inCollection)
 $('offlineNotice').hidden=!value
 if(copyMessage)progress(copyMessage,connectionDependent)
}
let copyMessage='',connectionDependent=false
function progress(message,connected=false){
 copyMessage=message
 connectionDependent=connected
 $('copyStatus').textContent=message
 $('copyStatus').hidden=offline&&connected
}
function offlineFiles(list){
 const files=new Set()
 for(const p of list){
  for(const url of [p.cover,p.openPhoto,...(p.extraPhotos||[]).map(t=>t.src)])
   if(/^\/photo\/[0-9a-f]{64}$/.test(url))files.add(url)
  const grid=p.cover||p.openPhoto
  if(grid?.startsWith('/photo/'))for(const size of [400,600])files.add(grid.replace('/photo/','/thumb/'+size+'/'))
 }
 return files
}
async function cacheLibrary(data){
 if(!offlineEnabled||syncing||cachedRev===data.rev||Date.now()<retryAt||offline)return
 syncing=true
 try{
  await navigator.serviceWorker.ready
  const store=async()=>{
   const cache=await caches.open('aurea-photos-1')
   const files=offlineFiles(data.items)
   const existing=new Set((await cache.keys()).map(r=>new URL(r.url).pathname))
   const todo=[...files].filter(url=>!existing.has(url))
   let done=files.size-todo.length
   const showProgress=()=>progress('Connected · Syncing '+done+' / '+files.size+' images · Keep Auréa open',true)
   showProgress()
   const workers=Array.from({length:3},async()=>{
    while(todo.length){
     const url=todo.shift()
     const r=await fetch(url,{headers:{'X-Offline-Copy':'1'},signal:AbortSignal.timeout(30000)})
     if(r.status!==200||!r.headers.get('Content-Type')?.startsWith('image/'))throw Error()
     await cache.put(url,r)
     done++
     if(done%5===0||done===files.size)showProgress()
    }
   })
   const results=await Promise.allSettled(workers)
   if(results.some(r=>r.status==='rejected'))throw Error()
   if(revision!==data.rev)return
   const previous=await cache.match('/offline-library')
   if(previous&&(await previous.json()).rev>data.rev)return
   await cache.put('/offline-library',new Response(JSON.stringify({...data,saved:Date.now()})))
   cachedRev=data.rev
   progress('Connected · Synced',true)
   for(const path of existing)if(path!=='/offline-library'&&!files.has(path))await cache.delete(path)
  }
  if(navigator.locks)await navigator.locks.request('aurea-sync',store)
  else await store()
 }catch{
  retryAt=Date.now()+30000
  progress('Sync incomplete · Check storage and Wi-Fi. Retrying automatically.')
 }finally{syncing=false}
}
async function startBrowsing(){
 if(canCache)try{
  offlineEnabled=localStorage.getItem('aurea-cache')==='yes'||navigator.standalone===true||window.matchMedia('(display-mode: standalone)').matches
  $('enableOffline').hidden=offlineEnabled
  $('enableOffline').onclick=()=>{
   localStorage.setItem('aurea-cache','yes')
   offlineEnabled=true
   $('enableOffline').hidden=true
   $('back').close()
   navigator.storage?.persist?.().catch(()=>{})
   cacheLibrary({rev:revision,items,hairPrefs})
  }
  navigator.serviceWorker.register('/offline-worker.js').catch(()=>progress('Offline setup failed · Reload on home Wi-Fi'))
  if(offlineEnabled)navigator.storage?.persist?.().catch(()=>{})
  if(offlineEnabled){
   const cache=await caches.open('aurea-photos-1')
   const saved=await cache.match('/offline-library')
   if(saved){
    const data=await saved.json()
    applyLibrary(data,true)
    progress('Last saved · '+new Date(data.saved).toLocaleString())
   }else progress('Preparing offline copy · Keep Auréa open')
  }
 }catch{progress('Offline copy unavailable · Check device storage')}
 refresh()
}
function applyLibrary(data,cached=false){
 browsingOnly(cached)
 if(!offlineEnabled)$('copyStatus').hidden=true
 const initial=revision<0
 revision=data.rev;items=data.items;hairPrefs=data.hairPrefs||{}
 if(initial)restoreView()
 $('add').disabled=$('data').disabled=false
 statusText(cached?'Offline · View only':'Connected · Stored on computer')
 if(!cached)cacheLibrary(data)
 render()
}
function reconnect(){
 if(document.hidden)return
 reading?.abort()
 reading=null
 retryAt=0
 refresh()
}
async function refresh(){
 if(busy||reading||$('hairDialog').open||$('batchDialog').open||$('editor').open||$('setView').open||$('back').open||document.hidden)return
 const request=new AbortController()
 reading=request
 const timeout=setTimeout(()=>request.abort(),10000)
 if(offline)$('reconnect').textContent='Connecting…'
 const old=revision
 try{
  const r=await fetch('/library',{headers:{'X-Revision':String(old)},cache:'no-store',signal:request.signal})
  if(reading!==request)return

  if(r.ok&&reloadIfChanged(r))return
  if(r.status===204){browsingOnly(false);cacheLibrary({rev:revision,items,hairPrefs});return statusText('Connected · Stored on computer')}
  if(!r.ok)throw Error()
  const data=await r.json()
  if(reading===request&&!busy&&revision===old&&!$('hairDialog').open&&!$('batchDialog').open&&!$('editor').open&&!$('setView').open&&!$('back').open)applyLibrary(data)
 }catch{if(reading===request&&!busy&&revision===old&&!$('hairDialog').open&&!$('batchDialog').open&&!$('editor').open){browsingOnly(true);if(revision<0)progress('No offline copy yet · Connect to your computer on home Wi-Fi.');statusText('Offline · Check home Wi-Fi and your computer')}}
 finally{
  clearTimeout(timeout)
  if(reading===request){
   reading=null
   $('reconnect').textContent='Retry connection'
  }
 }
}
async function writeShared(next,afterSave,keepFilters=false,prefs=hairPrefs){
 if(hubbyMode)return
 if(busy||revision<0)return
 busy=true;statusText('Saving to computer…')
 const controls=document.querySelectorAll('#editor button,#saveHair,#batchDialog button,#back button,#recoverProducts,#add,#data')
 controls.forEach(b=>b.disabled=true)
 try{
  const r=await fetch('/library',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rev:revision,items:ensureIDs(next),hairPrefs:prefs})})

  if(r.status===409){statusText('Collection changed on another device');alert('Another device changed the collection. Your changes were not saved. Note your edits, close this window and reopen the updated product.');return}
  if(!r.ok)throw Error()
  const data=await r.json()
  $('editor').close();$('back').close();applyLibrary(data);if(!keepFilters)reset();afterSave?.()
 }catch{statusText('Save unconfirmed');alert('Could not confirm the save. Check your computer and Wi-Fi before trying again.')}
 finally{busy=false;controls.forEach(b=>b.disabled=false)}
}
function startApp(){
 if(location.protocol==='file:')return recoverFile()
 $('add').disabled=$('data').disabled=true
 for(const id of ['editor','back','overview','batchDialog','hairDialog'])$(id).onclose=()=>refresh()
 setInterval(refresh,4000)
 $('reconnect').onclick=reconnect
 document.addEventListener('visibilitychange',reconnect)
 window.addEventListener?.('pageshow',e=>{if(e.persisted)reconnect()})
 startBrowsing()
 window.addEventListener?.('online',reconnect)
 render()
 // Only offer recovery on origins with earlier browser records.
 readBrowserProducts().then(saved=>{
  if(!saved.length)return
  const button=$('recoverProducts')
  button.hidden=false
  button.onclick=async()=>{
   if(revision<0||busy||hubbyMode)return
   if(confirm('Append '+saved.length+' earlier products from this browser? Existing products stay in place. Copy only once to avoid duplicates.')){
    const before=revision
    await writeShared([...saved,...items])
    if(revision>before)button.hidden=true
   }
  }
 }).catch(()=>{})
}

// Read-only recovery. Never create, upgrade, overwrite or delete a browser database.
async function readBrowserProducts(){
 if(!window.indexedDB)throw Error('Browser storage unavailable')
 if(!indexedDB.databases)return []
 const candidates=(await indexedDB.databases()).filter(d=>d.version===1&&d.name)
 if(candidates.length!==1)return []
 const [{name}]=candidates
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open(name)
  request.onupgradeneeded=()=>{request.transaction.abort();resolve([])}
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const old=request.result
   try{
    if(old.objectStoreNames.length!==1||!old.objectStoreNames.contains('products'))return resolve([])
    const read=old.transaction('products','readonly').objectStore('products').getAll()
    read.onsuccess=()=>resolve(read.result.every(p=>p&&typeof p.kind==='string'&&Array.isArray(p.shades))?read.result:[])
    read.onerror=()=>reject(read.error)
   }finally{old.close()}
  }
 })
}
async function recoverFile(){
 // A file URL has no server. Keep old records available for browsing and export.
 browsingOnly(true)
 $('reconnect').hidden=true
 $('offlineNotice').innerHTML='<a href="http://127.0.0.1:4782/">Open Auréa on this computer</a>'
 statusText('Looking for earlier products...')
 try{
  items=await readBrowserProducts()
  try{hairPrefs=JSON.parse(localStorage.getItem('aurea-hair')||'{}')}catch{
   if(!items.length)throw Error('Cannot access previous preferences')
  }
  if(!items.length&&!Object.keys(hairPrefs).length){
   location.replace('http://127.0.0.1:4782/')
   return
  }
  statusText('Earlier browser collection - view only')
  $('back').querySelector('p').textContent='Export this earlier collection before moving it to the computer. Keep the original export.'
  $('download').disabled=false
  $('download').onclick=()=>{
   const a=document.createElement('a')
   a.download='Aurea-recovery.json'
   a.href=URL.createObjectURL(new Blob([JSON.stringify({aurea:1,items,hairPrefs})],{type:'application/json'}))
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  }
  render()
 }catch{statusText('Could not read the earlier collection. Open this file in the original browser with site storage enabled.')}
}



startApp()
}
