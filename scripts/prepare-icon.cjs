const fs=require('node:fs');
const ico=fs.readFileSync('assets/desk.ico');
const count=ico.readUInt16LE(4);
let found=false;
for(let i=0;i<count;i++){
 const entry=6+i*16,size=ico.readUInt32LE(entry+8),offset=ico.readUInt32LE(entry+12);
 const bytes=ico.subarray(offset,offset+size);
 if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))){fs.writeFileSync('assets/desk.png',bytes);found=true;break;}
}
if(!found)throw Error('No portable PNG icon in ICO asset');
