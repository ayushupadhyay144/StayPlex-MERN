import {test} from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';
import { search, quote } from './catalog.js';

const demoProperties = JSON.parse(
    fs.readFileSync(
        new URL('./data/properties.json', import.meta.url)
    )
);

const demoCoupons = JSON.parse(
    fs.readFileSync(
        new URL('./data/coupons.json', import.meta.url)
    )
);
test('all 24 source listings retained and labeled',()=>{assert.equal(demoProperties.length,24);assert.ok(demoProperties.every(p=>p.is_demo&&!p.is_verified));});
test('city, type and budget filter',()=>{let r=search(demoProperties,{city:'Lucknow',stay:'long',max:7000});assert.ok(r.total>0);assert.ok(r.items.every(p=>p.city==='Lucknow'&&p.stay_type==='long'&&p.price<=7000));});
test('pagination and sort',()=>{let a=search(demoProperties,{sort:'price_asc'}),b=search(demoProperties,{sort:'price_asc',page:2});assert.equal(a.items.length,9);assert.notEqual(a.items[0].id,b.items[0].id);assert.ok(a.items[8].price<=b.items[0].price);});
const p=demoProperties.find(p=>p.stay_type==='short');
const dates={_check_in:'2099-01-01',_check_out:'2099-01-03',_rooms:1};
test('quote calculates price on server',()=>{let q=quote(p,dates,[],demoCoupons);assert.equal(q.total,p.price*2);assert.equal(q.nights,2);});
test('unavailable inventory and invalid date',()=>{assert.equal(quote(p,dates,[{status:'requested',check_in:'2099-01-01',check_out:'2099-01-03',rooms:p.total_units}],[]).available,false);assert.throws(()=>quote(p,{...dates,_check_out:'2098-01-01'},[],[]));});
test('coupon rules',()=>{const q=quote(p,{...dates,_coupon:'FIRSTSTAY'},[],demoCoupons,false);assert.ok(q.coupon_error);assert.equal(q.discount,0)});
