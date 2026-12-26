import 'dotenv/config';
import express,{type Request,type Response,type NextFunction} from 'express';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {registerCuration} from './server/verified/curation.ts';
import {jobIndex} from './server/verified/index.ts';
import {registerVerifiedJobRoutes} from './server/verified/routes.ts';
import {registerWorkforceRoutes} from './server/workforce/routes.ts';
import {resolveMember,requireMember} from './server/workforce/identity.ts';
import {getAdminAuthStatus,verifyAdminPasscodeLogin,setupInitialAdminPasscode} from './server/adminAuthService.ts';
import {registerServerAccount,loginServerAccount,getPublicAccountByIdOrEmail,listPublicAccounts,adminUpdateAccountAccess} from './server/accountService.ts';
import {requireAdmin,type AuthRequest} from './src/middleware/auth.ts';
const root=path.dirname(fileURLToPath(import.meta.url));
export const app=express();
if(process.env.NODE_ENV==='production'&&(!process.env.SESSION_SECRET||process.env.SESSION_SECRET.length<32))throw Error('Production requires a stable SESSION_SECRET of at least 32 characters.');
app.disable('x-powered-by');
app.use((req,res,next)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');if(/^\/(api|v1|mcp)(\/|$)/.test(req.path))res.setHeader('Cache-Control','no-store');next();});
app.use(express.json({limit:'1mb'}));
const attempts=new Map<string,{until:number;count:number}>();
function rate(limit:number,route:string){return (req:Request,res:Response,next:NextFunction)=>{const now=Date.now(),k=route+':'+req.ip;for(const [key,entry] of attempts)if(entry.until<now)attempts.delete(key);if(attempts.size>10000)return res.status(429).json({error:'Please retry later.'});const v=attempts.get(k)||{until:now+60_000,count:0};v.count++;attempts.set(k,v);if(v.count>limit)return res.status(429).json({error:'Too many requests. Please retry in one minute.'});next();};}
app.use('/api/jobs',rate(100,'jobs'));
app.use('/api/jobs/inspect',rate(20,'inspect'));
registerVerifiedJobRoutes(app);
registerCuration(app);
registerWorkforceRoutes(app);
app.get('/api/health',(_req,res)=>res.json({success:true,version:'3.1.0',mode:'source-backed'}));
app.post('/api/auth/signup',rate(12,'signup'),(req,res)=>{const r=registerServerAccount({...req.body,planId:'free-discovery',allowedPages:[],requestedServiceIds:[]});if(!r.success)return res.status(r.status).json({success:false,error:r.error});return res.status(201).json(r);});
app.post('/api/auth/login',rate(12,'login'),(req,res)=>{const r=loginServerAccount(String(req.body?.email||''),String(req.body?.password||''));return res.status(r.success?200:401).json(r);});
app.get('/api/auth/me',async(req,res)=>{const m=await resolveMember(req);if(!m)return res.status(401).json({success:false,error:'Sign in required'});const account=m.provider==='native'?getPublicAccountByIdOrEmail(m.id):{id:m.id,fullName:m.name,email:m.email,provider:m.provider};return res.json({success:true,account});});
app.get('/api/admin/auth/status',(_req,res)=>res.json({success:true,...getAdminAuthStatus()}));
app.post('/api/admin/auth/setup',rate(8,'admin-setup'),(req,res)=>{if(process.env.NODE_ENV==='production')return res.status(403).json({success:false,error:'Configure ADMIN_PASSCODE securely on the server.'});const r=setupInitialAdminPasscode(String(req.body?.passcode||''));return res.status(r.success?201:r.status).json(r);});
app.post('/api/admin/auth/login',rate(12,'admin-login'),(req,res)=>{const r=verifyAdminPasscodeLogin(String(req.body?.passcode||''));return res.status(r.success?200:401).json(r);});
app.get('/api/admin/auth/verify',requireAdmin,(req:AuthRequest,res)=>res.json({success:true,actor:req.adminActor}));
app.get('/api/admin/accounts',requireAdmin,(_req,res)=>res.json({success:true,accounts:listPublicAccounts()}));
app.patch('/api/admin/accounts/:id',requireAdmin,(req:AuthRequest,res)=>{const account=adminUpdateAccountAccess(req.params.id,{clearanceStatus:req.body?.clearanceStatus,actor:req.adminActor});return account?res.json({success:true,account}):res.status(404).json({success:false,error:'Account not found'});});
// Retire old browser-owned state; retain the authentication boundary for prior clients.
app.all('/api/freelance/job-state',requireMember,(_req,res)=>res.status(410).json({error:'Use /api/workforce/tracker for authenticated job tracking.'}));
app.use((req,res,next)=>{if(/^\/(api|v1|mcp|orchestrate|chat)(\/|$)/.test(req.path)||req.path==='/rss.xml')return res.status(410).json({success:false,error:'Retired legacy endpoint. Use /api/jobs/search or /api/workforce.'});next();});
app.use((err:unknown,_req:Request,res:Response,_next:NextFunction)=>{console.error(err instanceof Error?err.message:'Request error');res.status(400).json({success:false,error:'Invalid request.'});});
export default app;
async function start(){
 if(process.env.NODE_ENV==='production'){
  app.use(express.static(path.join(root,'dist'),{index:false}));app.get('*',(_req,res)=>{res.setHeader('Cache-Control','no-cache');res.sendFile(path.join(root,'dist','index.html'));});
 }else{
  const {createServer}=await import('vite');const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'spa'});app.use(vite.middlewares);
 }
 const port=Number(process.env.DEFAULT_APP_PORT||process.env.PORT||3000);app.listen(port,'0.0.0.0',()=>{console.log('OpenJobs verified index listening on '+port);if(process.env.JOB_BACKGROUND_REFRESH==='true'){const refresh=()=>jobIndex().refresh().catch(e=>console.error('Verified source refresh failed:',e?.message));void refresh();setInterval(refresh,300_000).unref();}});
}
if(!process.env.VERCEL)void start();
