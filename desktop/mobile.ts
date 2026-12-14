import http from 'node:http'
import os from 'node:os'
import {randomBytes} from 'node:crypto'
import {Progress,ShareInfo} from '../shared/mobile'
const QRCode=require('./vendor/QRCode')
export function privateAddresses(){
 return [...new Set(Object.values(os.networkInterfaces()).flatMap(entries=>(entries||[])
  .filter(n=>!n.internal&&n.family==='IPv4'&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address))
  .map(n=>n.address)))]
}
export class PhoneLink{
 private server?:http.Server
 private timeout?:NodeJS.Timeout
 private link:Omit<ShareInfo,'addresses'>={}
 constructor(private page:()=>Buffer,private progress:()=>Progress,private addresses=privateAddresses){}
 info():ShareInfo{
  if(this.link.until&&Date.now()>=this.link.until)this.stop()
  return {...this.link,addresses:this.addresses()}
 }
 stop(){
  clearTimeout(this.timeout)
  this.server?.close()
  this.server?.closeAllConnections()
  this.server=undefined;this.link={}
 }
 async start(ip:string){
  if(!this.addresses().includes(ip))throw Error('Choose a private Wi-Fi address.')
  this.stop()
  const token=randomBytes(24).toString('base64url')
  const page=this.page()
  let host=''
  const server=this.server=http.createServer({maxHeaderSize:4096,requestTimeout:6000,headersTimeout:5000},(req,res)=>{
   res.setHeader('Cache-Control','no-store')
   res.setHeader('X-Content-Type-Options','nosniff')
   res.setHeader('Referrer-Policy','no-referrer')
   res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
   if(this.server!==server||!this.link.until||Date.now()>=this.link.until||req.method!=='GET'||req.headers.host!==host||
     (req.headers.origin&&req.headers.origin!=='http://'+host)){res.writeHead(403);res.end();return}
   if(req.url==='/'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(page);return
   }
   if(req.url==='/progress'&&req.headers.authorization==='Bearer '+token){
    res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(this.progress()));return
   }
   res.writeHead(404);res.end()
  })
  server.maxConnections=8
  const until=Date.now()+30*60000
  try{
   await new Promise<void>((resolve,reject)=>{
    server.once('error',reject)
    server.listen(0,ip,resolve)
   })
   const address=server.address()
   if(this.server!==server||!address||typeof address==='string')throw Error()
   host=ip+':'+address.port
   const url='http://'+host+'/#'+token
   const code=new QRCode(0,0)
   code.addData(url);code.make()
   const size=code.getModuleCount()
   let path=''
   for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(code.isDark(y,x))path+='M'+x+' '+y+'h1v1h-1z'
   const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 '+(size+8)+' '+(size+8)+'" shape-rendering="crispEdges"><rect x="-4" y="-4" width="100%" height="100%" fill="white"/><path d="'+path+'"/></svg>'
   this.link={url,until,qr:'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')}
   this.timeout=setTimeout(()=>this.stop(),30*60000)
   return this.info()
  }catch{
   if(this.server===server)this.stop()
   throw Error('Could not open a Wi-Fi link. Check the selected address.')
  }
 }
}
