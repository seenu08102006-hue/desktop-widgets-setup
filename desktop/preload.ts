import {contextBridge,ipcRenderer} from 'electron'
contextBridge.exposeInMainWorld('desk',{
  phone:(action:string,value?:string)=>ipcRenderer.invoke('desk:phone',action,value),
  tutor:(payload:unknown)=>ipcRenderer.invoke('desk:tutor',payload),
  run:(action:string,payload?:unknown)=>ipcRenderer.invoke('desk:action',action,payload),
  subscribe:(cb:(s:unknown)=>void)=>{
    const handler=(_:unknown,data:unknown)=>cb(data)
    ipcRenderer.on('desk:sync',handler)
    return ()=>ipcRenderer.removeListener('desk:sync',handler)
  }
})
