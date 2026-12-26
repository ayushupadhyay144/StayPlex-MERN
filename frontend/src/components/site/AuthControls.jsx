import {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import {useQueryClient} from '@tanstack/react-query';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {api} from '@/lib/api';
export function SignInButtons({callbackURL='/dashboard',className='flex gap-2'}){
 const {t}=useTranslation();return <div className={className}><Button asChild variant="outline" className="rounded-full"><Link to={'/sign-in?next='+encodeURIComponent(callbackURL)}>{t('nav.login')}</Link></Button><Button asChild className="rounded-full"><Link to={'/sign-in?mode=register&next='+encodeURIComponent(callbackURL)}>{t('nav.register')}</Link></Button></div>
}
export function AuthForm({next='/dashboard'}){
 const [params]=useSearchParams();const [mode,setMode]=useState(params.get('mode')==='register'?'register':params.get('mode')==='forgot'?'forgot':'login');
const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    emailOtp: ''
});
 const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);const nav=useNavigate(),qc=useQueryClient();
 const field=(key,label,type='text')=><label className="block text-left text-sm font-medium">{label}<Input className="mt-1" type={type} required value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>;
 async function submit(e){e.preventDefault();setBusy(true);setMessage('');
 const path=mode==='register'?'/auth/register':mode==='verify'?'/auth/verify':mode==='forgot'?'/auth/forgot':mode==='reset'?'/auth/reset':'/auth/login';
 const r=await api(path,'POST',form);setBusy(false);
 if(r.error){setMessage(r.error.message);return}
 if(mode==='register'){setMode('verify');setMessage(r.data.message);return}
 if(mode==='forgot'){setMode('reset');setMessage(r.data.message);return}
 if(mode==='reset'){setMode('login');setMessage('Password changed. Sign in again.');return}
 await qc.invalidateQueries({queryKey:['session']});nav(next.startsWith('/')&&!next.startsWith('//')?next:'/dashboard');
 }
 return <form onSubmit={submit} className="mt-6 space-y-3">{mode==='register'&&field('name','Full name')}{field('email','Email','email')}{mode==='register'&&field('phone','Mobile (+91...)','tel')}{!['verify','forgot'].includes(mode)&&field('password',mode==='reset'?'New password':'Password','password')}{['verify','reset'].includes(mode)&&field('emailOtp','Email OTP')}
 <Button className="w-full" disabled={busy}>{busy?'Please wait…':({register:'Send verification codes',verify:'Verify both codes',forgot:'Send reset code',reset:'Reset password',login:'Sign in'})[mode]}</Button>
 {message&&<p role="status" className="text-sm">{message}</p>}
 <div className="flex flex-wrap justify-center gap-3 text-sm text-primary"><button type="button" onClick={()=>setMode('login')}>Login</button><button type="button" onClick={()=>setMode('register')}>Register</button><button type="button" onClick={()=>setMode('forgot')}>Forgot password</button><button type="button" onClick={()=>setMode('verify')}>Verify account</button></div><p className="text-xs text-muted-foreground">Google login requires a future OAuth integration.</p></form>
}
