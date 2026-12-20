'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect,useState} from 'react';
import {getLanguage,setLanguage} from '@/lib/i18n';
import {isConfigured,supabase} from '@/lib/supabase';
import {api,selectShop,type Shop} from '@/lib/api';

type Member={id:string;user_id:string;role:string;active:boolean};
type Invitation={id:string;email:string;accepted_at:string|null;cancelled_at:string|null;expires_at:string};
const titles={
 login:['Sign in','Sign in'],signup:['Create account','Sign up'],
 forgot:['Forgot password?','Forgot password'],reset:['Reset password','Reset password'],
 verify:['Verify email','Verify email'],onboarding:['Create shop','Create shop'],
 shops:['Choose a shop','Select shop'],invite:['Accept invitation','Accept invitation'],
 profile:['My profile','My profile'],staff:['Manage team','Manage staff'],
 unauthorized:['Access denied','Access denied']
};
export default function Account({mode}:{mode:keyof typeof titles}){
 const router=useRouter();
 const [en,english]=useState(true),[busy,wait]=useState(false),[show,reveal]=useState(false);
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState('');
 const [token,setToken]=useState(''),[message,msg]=useState(''),[error,fail]=useState('');
 const [user,uid]=useState(''),[address,setAddress]=useState('');
 const [shops,list]=useState<Shop[]>([]),[members,team]=useState<Member[]>([]),[invites,inbox]=useState<Invitation[]>([]);
 const [shop,current]=useState<Shop>(),[loaded,ready]=useState(false);
 const t=(hi:string,eng:string)=>en?eng:hi;
 const title=titles[mode][en?1:0];
 const protectedPage=['shops','profile','staff','onboarding','invite','reset'].includes(mode);
 const sign=mode==='signup'||mode==='login';
 const path='/shops/'+shop?.id;
 function choose(id:string){
 selectShop(user,id);
 window.location.assign('/dashboard');
 }
 async function refresh(id:string){
 const [m,i]=await Promise.all([api<Member[]>('/shops/'+id+'/members'),api<Invitation[]>('/shops/'+id+'/invitations')]);
 team(m);inbox(i);
 }
 useEffect(()=>{
 english(getLanguage()==='en');
 if(!protectedPage){ready(true);return}
 let active=true;
 const {data}=supabase.auth.onAuthStateChange((event)=>{
 if(event==='SIGNED_OUT'&&active)router.replace('/login?expired=1');
 });
 async function init(){
 const {data:{session}}=await supabase.auth.getSession();
 if(!session){router.replace('/login?expired=1');return}
 if(mode==='reset'){ready(true);return}
 const me=await api<{id:string;email:string}>('/auth/me');
 const all=await api<Shop[]>('/shops');
 if(!active)return;
 uid(me.id);setAddress(me.email);list(all);
 const selected=all.find(s=>s.id===selectShop(me.id))??all[0];
 current(selected);
 if(mode==='staff'){
 if(selected?.role!=='OWNER'){router.replace('/unauthorized');return}
 await refresh(selected.id);
 }
 if(active)ready(true);
 }
 init().catch(e=>{if(active){if(e.message==='401')router.replace('/login?expired=1');else fail(e.message)}});
 return ()=>{active=false;data.subscription.unsubscribe()};
 },[mode,protectedPage,router]);
 useEffect(()=>{if(mode==='login'&&location.search==='?expired=1')fail('401')},[mode]);
 async function run(fn:()=>Promise<void>){
 wait(true);fail('');msg('');
 try{await fn()}catch(e){
 const code=e instanceof Error?e.message:'unknown';
 if(code==='401'&&protectedPage)router.replace('/login?expired=1');
 fail(code);
 }finally{wait(false)}
 }
 async function submit(){
 if(!isConfigured)throw Error('config');
 const auth=supabase.auth;
 if(mode==='login'){
 const {error}=await auth.signInWithPassword({email,password});
 if(error){
 if(error.code==='email_not_confirmed')throw Error('emailNotConfirmed');
 if(error.code==='invalid_credentials')throw Error('login');
 if(error.status===429)throw Error('429');
 throw Error('loginUnavailable');
 }
 router.replace('/shops');return;
 }
 if(mode==='signup'){
 const {data,error}=await auth.signUp({email,password,options:{emailRedirectTo:location.origin+'/verify'}});
 if(error){
 if(error.status===429)throw Error('429');
 if(error.code==='weak_password')throw Error('signupPassword');
 if(error.code==='email_address_invalid')throw Error('signupEmail');
 if(error.code==='signup_disabled')throw Error('signupDisabled');
 if(error.code==='user_already_exists'||error.code==='email_exists')throw Error('signupExisting');
 throw Error('signupUnavailable');
 }
 router.replace(data.session?'/shops':'/verify');return;
 }
 if(mode==='forgot'){
 const {error}=await auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/reset'});
 if(error&&error.status!==400&&error.status!==422)throw error;
 msg(t('??? ???? ????? ??, ?? ???? ??????','If eligible, check your email for a reset link.'));return;
 }
 if(mode==='reset'||mode==='profile'){
 const {error}=await auth.updateUser({password});
 if(error)throw Error('password');
 setPassword('');msg(t('??????? ????? ?? ????','Password updated.'));return;
 }
 if(mode==='staff'){
 const result=await api<{token:string}>(path+'/invitations','POST',{email});
 setToken(result.token);setEmail('');await refresh(shop!.id);return;
 }
 const result=mode==='invite'?await api<Shop>('/invitations/accept','POST',{token:token.trim()}):await api<Shop>('/shops','POST',{name});
 choose(result.id);
 }
 function manage(url:string,role?:string){
 if(!confirm(t('????? ?? ?????? ?????','Confirm change?')))return;
 run(async()=>{await api(path+url,role?'PATCH':'DELETE',role?{role}:undefined);setToken('');if(url.endsWith('/'+members.find(m=>m.user_id===user)?.id))location.assign('/shops');else await refresh(shop!.id)});
 }
 const messages:Record<string,string>={
 '401':t('???? ?????? ?? ???? ??? ???? ?? ?????','Session expired. Sign in again.'),
 '403':t('????? ???? ???? ?? ???????? ?????? ???','Access denied or invitation invalid.'),
 '409':t('????????? ?????? ?? ?????? ????? ??? ????? ?? ?????? ???? ???','Duplicate request or last owner change blocked.'),
 '429':t('????? ??? ??? ??? ????? ?????','Too many attempts. Try later.'),
 login:t('???? ?? ??????? ???????','Check your email and password.'),
 emailNotConfirmed:'Confirm your email using the link in your inbox, then sign in.',
 loginUnavailable:'Sign-in is unavailable right now. Try again shortly.',
 signupPassword:'Choose a stronger password and try again.',
 signupEmail:'Enter a valid email address.',
 signupDisabled:'Account registration is disabled. Contact the shop administrator.',
 signupExisting:'Try signing in or use the password reset page.',
 signupUnavailable:'We could not create your account. Try again shortly.',
 password:t('??????? ?? ?????? ?????? ?? ??? ????? ???? ???????','Check password requirements or request a new link.')
 };
 return <main className="auth account">
 <button className="linkbtn" onClick={()=>{setLanguage(en?'hi':'en');english(!en)}}>{en?'हिन्दी':'English'}</button>
 <header className="hero hero-brand">Udhaar Khata<h1>{title}</h1></header>
 {!isConfigured&&<p className="banner">Supabase setup required. Ask the app administrator to configure the Supabase project before signing in or creating an account.</p>}
 {error&&<p role="alert" className="err">{messages[error]||t('?????? ???? ???? ??????? ?????? ??? ????? ?????','Request failed. Check your connection and retry.')}</p>}
 {message&&<p role="status">{message}</p>}
 {!loaded?error?<button onClick={()=>location.reload()}>{t('??? ????? ????','Retry')}</button>:<p role="status">{t('Rukiye…','Loading…')}</p>:<>
 {protectedPage&&<p>{address} {shop?.name}</p>}
 {mode==='verify'&&<p>{t('???? ?? ?????? ???? ????? ???? ?? ?????','Open the confirmation link if received, then sign in.')}</p>}
 {mode==='shops'&&shops.map(s=><button key={s.id} className="btn btn-brand" onClick={()=>choose(s.id)}>{s.name} · {s.role}</button>)}
 {!['shops','verify','unauthorized'].includes(mode)&&<form className="form" onSubmit={e=>{e.preventDefault();run(submit)}}>
 {(sign||mode==='forgot'||mode==='staff')&&<label>Email<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>}
 {(sign||mode==='reset'||mode==='profile')&&<><label>Password<input required minLength={mode==='login'?1:8} autoComplete={mode==='login'?'current-password':'new-password'} type={show?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)}/></label>
 <button type="button" className="linkbtn" aria-pressed={show} onClick={()=>reveal(!show)}>{show?t('??????? ??????','Hide password'):t('??????? ??????','Show password')}</button></>}
 {mode==='onboarding'&&<label>{t('????? ?? ???','Shop name')}<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label>}
 {mode==='invite'&&<label>{t('???????? ???','Invitation code')}<input required autoComplete="off" value={token} onChange={e=>setToken(e.target.value)}/></label>}
 <button disabled={busy||!isConfigured} className="btn btn-brand">{busy?'…':mode==='staff'?t('???????? ?????','Create invitation'):mode==='profile'?t('??????? ?????','Change password'):mode==='forgot'?t('????? ???? ??????','Request reset link'):title}</button>
 </form>}
 {mode==='staff'&&<>
 {token&&<label>{t('?? ??? ???????? ??? ?? ???? ????? ???? ???? ???? ????','Share this code securely. No email sent.')}<input readOnly value={token} onFocus={e=>e.target.select()}/></label>}
 {invites.filter(i=>!i.accepted_at&&!i.cancelled_at&&Date.parse(i.expires_at)>Date.now()).map(i=><p key={i.id}>{i.email} <button disabled={busy} onClick={()=>manage('/invitations/'+i.id)}>{t('???????? ???? ????','Cancel invitation')}</button></p>)}
 {members.filter(m=>m.active).map(m=><section className="form" key={m.id}>{m.user_id===user?address:m.user_id} · {m.role}
 <button disabled={busy} onClick={()=>manage('/members/'+m.id,m.role==='STAFF'?'OWNER':'STAFF')}>{t('?????? ?????','Change role')}</button>
 <button disabled={busy} className="err" onClick={()=>manage('/members/'+m.id)}>{t('????? ?????','Revoke access')}</button></section>)}</>}
 <nav className="actions">
 {(mode==='login'?['signup','forgot']:mode==='signup'?['login','forgot']:mode==='verify'?['login']:protectedPage?['shops','invite','profile',...(!shops.some(s=>s.role==='OWNER')?['onboarding']:[]),...(shop?.role==='OWNER'?['staff']:[])]:['login','shops']).filter(k=>k!==mode).map(k=><Link className="t-brand" key={k} href={'/'+k}>{titles[k as keyof typeof titles][en?1:0]}</Link>)}
 {protectedPage&&<button onClick={()=>run(async()=>{const {error}=await supabase.auth.signOut({scope:'local'});if(error)throw error;location.assign('/login')})}>{t('???? ???','Sign out')}</button>}
 </nav></>}
 </main>;
}
