const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const code=fs.readFileSync('index.html','utf8')
const detect=vm.runInNewContext('const document={createElement(){}};'+code.match(/function rgb.*$/m)[0]+'\n'+code.slice(code.indexOf('function samplePan'),code.indexOf('function whiteTables'))+'\nlocateLumina')
const file=process.argv[2]
const raw=require('child_process').execFileSync('powershell.exe',['-NoProfile','-Command',`
Add-Type -AssemblyName System.Drawing
$i=[Drawing.Image]::FromFile($env:PETAL_PHOTO)
$b=[Drawing.Bitmap]::new($i,1400,1050)
$d=$b.LockBits([Drawing.Rectangle]::new(0,0,1400,1050),'ReadOnly','Format32bppArgb')
$a=[byte[]]::new(1400*1050*4)
[Runtime.InteropServices.Marshal]::Copy($d.Scan0,$a,0,$a.Length)
[Console]::OpenStandardOutput().Write($a,0,$a.Length)
`],{env:{...process.env,PETAL_PHOTO:file},maxBuffer:8000000})
for(let i=0;i<raw.length;i+=4){let t=raw[i];raw[i]=raw[i+2];raw[i+2]=t}
function test(width,height,bytes){
 const result=detect({canvas:{width,height},getImageData(x,y,w,h){
 const data=Buffer.alloc(w*h*4)
 for(let j=0;j<h;j++)bytes.copy(data,j*w*4,4*((y+j)*width+x),4*((y+j)*width+x+w))
 return {data}
 }})
 console.log(result)
 return result
}
const match=test(1400,1050,raw)
assert(match&&match.x>940&&match.x<1030&&match.y>655&&match.y<745)
const rotated=Buffer.alloc(raw.length)
for(let y=0;y<1050;y++)for(let x=0;x<1400;x++)rotated.writeUInt32LE(raw.readUInt32LE(4*(1400*y+x)),4*(1050*x+1049-y))
assert(test(1050,1400,rotated))
for(let y=0;y<1050;y++)raw.fill(0,4*(1400*y+900),4*(1400*y+1400))
assert.equal(test(1400,1050,raw),null)

