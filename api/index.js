import express from 'express'
import {fileURLToPath} from 'node:url'
import auction from '../server/src/index.js'
import preview from '../server/src/preview.js'
const app=express()
const files=fileURLToPath(new URL('../private-auction/',import.meta.url))
app.disable('x-powered-by')
app.use((req,res,next)=>{
 if(req.method==='POST'&&req.path==='/api/dv-unlock')return auction(req,res,next)
 if(req.method==='GET'&&req.path==='/sw.js')return res.set('Cache-Control','no-store').sendFile('sw.js',{root:files})
 return preview(req,res,next)
})
app.use((req,res,next)=>req.path.startsWith('/api/')?auction(req,res,next):next())
app.use(express.static(files,{cacheControl:false,redirect:false}))
export default app
