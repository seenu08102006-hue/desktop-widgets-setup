import React,{useEffect,useState} from 'react'
import {Smartphone,ChevronDown} from 'lucide-react'
import type {ShareInfo} from '../shared/mobile'

export function PhoneSettings(){
 const [info,setInfo]=useState<ShareInfo>({addresses:[]})
 const [ip,setIp]=useState('')
 const [busy,setBusy]=useState(false)
 const address=info.addresses.includes(ip)?ip:info.addresses[0]
 async function request(action:string){
  setBusy(true)
  try{
   const api=window.desk as typeof window.desk&{phone:(a:string,v?:string)=>Promise<ShareInfo>}
   setInfo(await api.phone(action,address))
  }catch{setInfo(i=>({...i,notice:'Unable to reach the desktop app.'}))}
  finally{setBusy(false)}
 }
 useEffect(()=>{void request('status')},[])
 useEffect(()=>{
  if(!info.until)return
  const timer=setTimeout(()=>request('status'),Math.max(0,info.until-Date.now()+300))
  return ()=>clearTimeout(timer)
 },[info.until])
 return <details style={{padding:14}}>
  <summary><Smartphone/> Mobile companion {info.url?'· Sharing on Wi-Fi':''}<ChevronDown className="end"/></summary>
  <div style={{display:'grid',gap:10,marginTop:14}}>
   <strong>Connect a phone</strong>
   <small>Use trusted private Wi-Fi only. The link shares progress and scores over unencrypted HTTP for 30 minutes. Anyone with the link on this network can read them. Notes and chats stay private.</small>
   {info.url?<><img width={200} height={200} style={{justifySelf:'center'}} src={info.qr} alt="Scan to open Study Desk on your phone"/>
    <small>Scan with your phone camera. Sharing ends at {new Date(info.until!).toLocaleTimeString()} or when you quit the app.</small>
    <small style={{userSelect:'all',overflowWrap:'anywhere'}}>{info.url}</small>
    <button disabled={busy} onClick={()=>request('stop')}>Stop sharing</button></>:
    <div className="row wrap">{address?<><select aria-label="Private Wi-Fi address" value={address} onChange={e=>setIp(e.target.value)}>{info.addresses.map(a=><option key={a}>{a}</option>)}</select>
    <button className="primary" disabled={busy} onClick={()=>request('start')}>Show QR code</button></>:<small>Connect to a private network to share.</small>}
    <button disabled={busy} onClick={()=>request('status')}>Refresh</button></div>}
   <strong>Offline transfer</strong>
   <small>Transfer the progress file to your phone and open it in Progress. To bring back phone notes, export from Notes and import the file here.</small>
   <div className="row wrap"><button disabled={busy} onClick={()=>request('export')}>Export progress</button><button disabled={busy} onClick={()=>request('notes')}>Import mobile notes</button></div>
   {info.notice&&<div role="status">{info.notice}</div>}
  </div>
 </details>
}
