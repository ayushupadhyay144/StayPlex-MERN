// Small helpers keep the existing UI's links and search filters readable.
// All navigation is performed by React Router.
import {Link as RouterLink,useNavigate as rrNavigate,useLocation,useParams} from 'react-router-dom';
import {forwardRef} from 'react';
export {useParams};
export function useSearch(){return Object.fromEntries(new URLSearchParams(useLocation().search))}
function url(to,params={},search={}) {
 let path=to.replace(/\$(\w+)/g,(_,k)=>encodeURIComponent(params[k]??''));
 const q=new URLSearchParams(Object.entries(search).filter(([,v])=>v!==undefined&&v!==null&&v!==''));
 return path+(q.size?'?'+q:'');
}
export const Link=forwardRef(function Link({to,params,search,activeOptions,...props},ref){return <RouterLink ref={ref} to={url(to,params,search)} {...props}/>});
export function useNavigate(){const navigate=rrNavigate(),loc=useLocation();return ({to='.',params,search,replace})=>navigate(url(to==='.'?loc.pathname:to,params,typeof search==='function'?search(Object.fromEntries(new URLSearchParams(loc.search))):search),{replace});}
export function ClientOnly({children}){return children}
export function notFound(){return new Error('Page not found')}
