
const list=v=>String(v??'').split(',').filter(Boolean);
export function search(items,f={}){
 const text=String(f.q??'').trim().toLowerCase();
 let rows=items.filter(p=>p.status==='approved'&&(!f.stay||p.stay_type===f.stay)&&(!f.category||list(f.category).includes(p.category))&&(!f.city||p.city.toLowerCase()===String(f.city).toLowerCase())&&(!text||[p.title,p.city,p.locality,p.state,p.pincode].some(x=>String(x).toLowerCase().includes(text)))&&(!f.min||p.price>=Number(f.min))&&(!f.max||p.price<=Number(f.max))&&(f.verified!=='true'||p.is_verified)&&list(f.amenities).every(x=>p.amenities.includes(x))&&(!f.gender||p.gender_pref===f.gender)&&(!f.occ||p.occupancy.includes(f.occ))&&(!f.furnishing||p.furnishing===f.furnishing)&&(!f.suited||p.suited_for.includes(f.suited)));
 rows.sort((a,b)=>f.sort==='price_asc'?a.price-b.price:f.sort==='price_desc'?b.price-a.price:f.sort==='newest'?new Date(b.created_at||0)-new Date(a.created_at||0):Number(b.is_featured)-Number(a.is_featured)||Number(b.is_verified)-Number(a.is_verified));
 const page=Math.max(1,Math.floor(Number(f.page)||1));return {items:rows.slice((page-1)*9,page*9),total:rows.length};
}
export function quote(p,body,bookings,coupons,firstBooking=true){
 const {_check_in:a,_check_out:b,_rooms:rooms,_coupon:code}=body;
 const nights=(Date.parse(b)-Date.parse(a))/86400000;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(a)||!/^\d{4}-\d{2}-\d{2}$/.test(b)||a<new Date().toISOString().slice(0,10)||!Number.isInteger(nights)||nights<1||nights>30||!Number.isInteger(rooms)||rooms<1||rooms>10||p.stay_type!=='short')throw Error('Choose valid future dates, 1–30 nights and 1–10 rooms.');
 const left=Math.max(0,p.total_units-bookings.filter(x=>['requested','confirmed'].includes(x.status)&&x.check_in<b&&a<x.check_out).reduce((n,x)=>n+x.rooms,0));
 const subtotal=p.price*nights*rooms;let discount=0,coupon_error=null;
 if(code){const c=coupons.find(x=>x.code===String(code).toUpperCase()&&x.active&&(!x.expires_at||new Date(x.expires_at)>new Date()));if(!c||subtotal<c.min_amount||c.first_booking_only&&!firstBooking)coupon_error='Coupon not eligible';else discount=Math.min(subtotal,c.max_discount??Infinity,c.discount_type==='percent'?Math.floor(subtotal*c.value/100):c.value)}
 return {nights,nightly_price:p.price,rooms,subtotal,discount,total:subtotal-discount,rooms_left:left,available:left>=rooms,coupon_error};
}
