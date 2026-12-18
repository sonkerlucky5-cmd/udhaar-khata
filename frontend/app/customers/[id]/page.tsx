'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Shell, { useShop } from '@/components/Shell';
import { supabase } from '@/lib/supabase';
import { rupees, toPaise, waLink, cleanPhone } from '@/lib/format';
import { getLanguage, translate, type Language } from '@/lib/i18n';

type Cust = { id: string; name: string; phone: string | null; balance_paise: number };
type Tx = { id: string; type: 'credit' | 'payment'; amount_paise: number; note: string | null; due_date: string | null; created_at: string };
function Detail() {
  const { id } = useParams<{id:string}>();
  const { userId, shopName } = useShop();
  const [c,setC] = useState<Cust|null|undefined>(undefined); const [tx,setTx] = useState<Tx[]>([]);
  const [kind,setKind] = useState<'credit'|'payment'|null>(null); const [amount,setAmount] = useState(''); const [note,setNote] = useState(''); const [dueDate,setDueDate] = useState('');
  const [err,setErr] = useState(''); const [saving,setSaving] = useState(false); const [editing,setEditing] = useState(false); const [editName,setEditName] = useState(''); const [editPhone,setEditPhone] = useState(''); const [language,setLanguage] = useState<Language>('hi');
  useEffect(()=>{setLanguage(getLanguage())},[]);
  const load = useCallback(async()=>{
    const [a,b] = await Promise.all([
      supabase.from('customer_balances').select('id,name,phone,balance_paise').eq('id',id).maybeSingle(),
      supabase.from('transactions').select('id,type,amount_paise,note,due_date,created_at').eq('customer_id',id).order('created_at',{ascending:false}),
    ]);
    if(a.error) setErr(a.error.message); if(b.error) setErr(b.error.message);
    setC((a.data as Cust)||null); setTx((b.data as Tx[])||[]);
  },[id]);
  useEffect(()=>{load()},[load]);
  useEffect(()=>{if(c){setEditName(c.name);setEditPhone(c.phone||'')}},[c]);
  async function save(e:React.FormEvent){e.preventDefault();setErr('');const paise=toPaise(amount);if(!Number.isFinite(paise)||paise<=0)return setErr('Sahi amount likho (0 se zyada).');setSaving(true);const {error}=await supabase.from('transactions').insert({shop_id:userId,customer_id:id,type:kind,amount_paise:paise,note:note.trim()||null,due_date:kind==='credit'?dueDate||null:null});setSaving(false);if(error)return setErr(`Entry save nahi hui: ${error.message}`);setAmount('');setNote('');setDueDate('');setKind(null);await load()}
  async function saveCustomer(e:React.FormEvent){e.preventDefault();setErr('');const phone=cleanPhone(editPhone);if(!editName.trim())return setErr('Customer ka naam likho.');if(!/^\d{10}$/.test(phone))return setErr('Phone number 10 digit ka hona chahiye.');const {error}=await supabase.from('customers').update({name:editName.trim(),phone}).eq('id',id).eq('shop_id',userId);if(error)return setErr(`Customer save nahi hua: ${error.message}`);setEditing(false);await load()}
  async function remove(t:Tx){if(!confirm('Entry delete karein? Balance dobara calculate hoga.'))return;const {error}=await supabase.from('transactions').delete().eq('id',t.id).eq('shop_id',userId);if(error)setErr(`Entry delete nahi hui: ${error.message}`);else await load()}
  function csv(){const data=[['Date','Type','Amount (rupees)','Note'],...tx.map(t=>[new Date(t.created_at).toLocaleDateString('en-IN'),t.type==='credit'?'Credit':'Payment',(t.amount_paise/100).toFixed(2),t.note||''])];const body='\uFEFF'+data.map(row=>row.map(x=>'"'+x.replace(/"/g,'""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([body],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`hisaab-${(c?.name||'customer').replace(/[^a-z0-9-]/gi,'-')}.csv`;a.click();URL.revokeObjectURL(url)}
  if(c===undefined)return <p className="muted">Loading...</p>;
  if(c===null)return <p>Customer nahi mila. <Link href="/customers" className="t-brand">Customers pe wapas jao</Link></p>;
  const owes=c.balance_paise>0;
  return <>
    <Link href="/customers" className="muted">&larr; Customers</Link>
    <section className={`hero ${owes?'hero-due':'hero-paid'}`}><small>{c.name}{c.phone?`, ${c.phone}`:''} <button className="linkbtn" onClick={()=>setEditing(!editing)}>{translate(language,'edit')}</button></small><div className="big num">{rupees(Math.abs(c.balance_paise))}</div><small>{owes?'baki hai':c.balance_paise<0?'advance mein diya hai':'hisaab barabar hai'}</small></section>
    {editing&&<form onSubmit={saveCustomer} className="form"><label>Naam<input value={editName} onChange={e=>setEditName(e.target.value)}/></label><label>Phone (10 digit)<input value={editPhone} onChange={e=>setEditPhone(e.target.value)} inputMode="numeric"/></label><div className="actions"><button className="btn btn-brand">Save karo</button><button type="button" className="btn btn-ghost" onClick={()=>setEditing(false)}>Cancel</button></div></form>}
    {err&&<p className="err">{err}</p>}
    <div className="actions"><button className="btn btn-due" onClick={()=>setKind('credit')}>Udhaar diya</button><button className="btn btn-paid" onClick={()=>setKind('payment')}>Payment mili</button>{c.phone&&owes&&<a className="btn btn-info" target="_blank" rel="noreferrer" href={waLink(c.name,c.phone,c.balance_paise,shopName)}>WhatsApp reminder</a>}</div>
    {kind&&<form onSubmit={save} className="form"><b>{kind==='credit'?'Udhaar diya':'Payment mili'}</b><label>Amount (rupees)<input value={amount} onChange={e=>setAmount(e.target.value)} inputMode="decimal" placeholder="500" autoFocus/></label>{kind==='credit'&&<label>Due date (optional)<input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/></label>}<label>Note (optional)<input value={note} onChange={e=>setNote(e.target.value)} placeholder="atta, cheeni"/></label><button className={`btn ${kind==='credit'?'btn-due':'btn-paid'}`} disabled={saving}>{saving?'Save ho raha hai...':'Save karo'}</button></form>}
    <div className="between"><h2>Hisaab ki history</h2><button className="btn btn-ghost btn-sm" onClick={csv}>History download karo</button></div>
    {tx.length===0?<p className="muted">Abhi koi entry nahi hai. Upar se pehli entry likho.</p>:<div className="list">{tx.map(t=><div className="row" key={t.id}><div className="grow"><b>{t.type==='credit'?'Udhaar diya':'Payment mili'}</b><span className="muted">{new Date(t.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}{t.note?`, ${t.note}`:''}{t.due_date?` · Due ${new Date(`${t.due_date}T00:00:00`).toLocaleDateString('en-IN')}`:''}</span></div><span className={`amt num ${t.type==='credit'?'t-due':'t-paid'}`}>{t.type==='credit'?'+':'-'}{rupees(t.amount_paise)}</span><button className="btn btn-ghost btn-sm" onClick={()=>remove(t)}>Delete</button></div>)}</div>}
  </>
}
export default function Page(){return <Shell><Detail/></Shell>}
