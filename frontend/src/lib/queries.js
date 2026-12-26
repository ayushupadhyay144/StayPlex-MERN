import {queryOptions} from '@tanstack/react-query';
import {get} from './api';
export const PAGE_SIZE=9;
export const searchQuery=f=>queryOptions({queryKey:['properties','search',f],queryFn:()=>get('/properties?'+new URLSearchParams(Object.entries(f).filter(([,v])=>v!==undefined&&v!==null)))});
export const propertyQuery=id=>queryOptions({queryKey:['properties','detail',id],queryFn:()=>get('/properties/'+encodeURIComponent(id))});
export const similarQuery=p=>queryOptions({queryKey:['properties','similar',p.id],queryFn:()=>get('/properties/'+p.id+'/similar')});
export const homeQuery=queryOptions({queryKey:['properties','home'],queryFn:()=>get('/properties/home')});
export const couponsQuery=queryOptions({queryKey:['coupons','active'],queryFn:()=>get('/coupons')});
export const propertiesByIdsQuery=ids=>queryOptions({queryKey:['properties','byIds',[...ids].sort()],queryFn:()=>ids.length?get('/properties/by-ids?ids='+encodeURIComponent(ids.join(','))):[]});
