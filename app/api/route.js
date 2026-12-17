import { NextResponse } from 'next/server'
import {paperAI} from '../../lib/paperAI.mjs'
import {connect,dir,getUser,login,logout,processAction,waitForDraft,getMedia,putMedia} from '../../lib/store.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const reply=(obj,status=200)=>NextResponse.json(obj,{status,headers:{'Cache-Control':'private,no-store'}})
const token=req=>req.cookies.get('zy')?.value
export async function GET(req){
 const user=getUser(token(req)), id=req.nextUrl.searchParams.get('media')
 if(!user||!id)return reply({},401)
 const file=getMedia(id)
 return file?new Response(file.body,{headers:{'Content-Type':file.mime,'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}}):reply({},404)
}
export async function POST(req){
 try{
  if(req.headers.get('x-zhiya')!=='1'||req.headers.get('sec-fetch-site')==='cross-site')return reply({},403)
  if(+req.headers.get('content-length')>10000000)return reply({error:'请求过大，请分批处理'},413)
  const t=token(req),mime=req.headers.get('content-type')?.split(';')[0]
  if(mime!=='application/json'){
   const u=getUser(t)
   if(!u)return reply({},401)
   return reply({url:putMedia(u,mime,Buffer.from(await req.arrayBuffer()))})
  }
  const {action,p={},cachedBank,cachedHistory}=await req.json()
  const cookie={httpOnly:true,sameSite:'strict',path:'/',secure:req.headers.get('x-forwarded-proto')==='https'||!!process.env.VERCEL}
  if(action==='logout'){logout(t);const r=reply({});r.cookies.delete('zy');return r}
  if(action==='login'){
   const a=login(p),r=reply(processAction(getUser(a.token),'state'))
   r.cookies.set('zy',a.token,p.remember?{...cookie,maxAge:a.seconds}:cookie)
   return r
  }
  const u=getUser(t)
  if(!u)return action==='state'?reply({signedOut:true,demo:!!process.env.VERCEL}):reply({error:'请重新登录',demo:!!process.env.VERCEL},401)
  if(action==='draftRead'&&p.wait){
    await waitForDraft(u,p,req.signal)
    if(getUser(t)?.id!==u.id)return reply({error:'请重新登录'},401)
  }
  if(['paperInfo','paperSave','paperClear','paperGenerate'].includes(action)){
    if(u.role!=='admin'||process.env.VERCEL)return reply({error:'仅正式站管理员可使用智能组卷'},403)
    try{return reply({result:await paperAI(u,action,p,connect(),dir)})}
    catch(e){return reply({error:/[一-龥]/.test(e.message)?e.message:'组卷接口暂不可用'},400)}
  }
  return reply(processAction(u,action,p,cachedBank,cachedHistory))
 }catch(e){
  if(!/[\u4e00-\u9fff]/.test(e.message)){console.error(e);return reply({error:'请求未完成，请检查输入后重试'},400)}
  return reply({error:e.message},400)
 }
}

