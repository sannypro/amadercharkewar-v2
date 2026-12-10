import {describe,it,expect} from 'vitest';
import {financialTotal,remainingBalance,safeUrl,contactSchema,validPin} from './rules';
const row=(id:string,kind:string,amount:number,extra={})=>({id,kind,amount,is_published:true,verification_status:'verified',workflow_state:'published',scope_key:'fund-a',fiscal_year:'2026-27',...extra});
describe('financial publication rules',()=>{
 it('keeps allocation, released funds and expenditure separate',()=>{const rows=[row('a','allocation',100),row('r','released',80),row('e','expenditure',30)];expect(financialTotal(rows,'allocation')).toBe(100);expect(financialTotal(rows,'released')).toBe(80);expect(financialTotal(rows,'expenditure')).toBe(30);});
 it('excludes drafts and rejected records',()=>expect(financialTotal([row('d','expenditure',100,{workflow_state:'draft'}),row('r','expenditure',200,{workflow_state:'rejected'})],'expenditure')).toBeNull());
 it('excludes unverified expenditure',()=>expect(financialTotal([row('u','expenditure',500,{verification_status:'unverified'})],'expenditure')).toBeNull());
 it('deduplicates ledger ids',()=>expect(financialTotal([row('a','allocation',100),row('a','allocation',100)],'allocation')).toBe(100));
 it('does not replace absent amounts with zero',()=>expect(financialTotal([],'released')).toBeNull());
 it('calculates balance only for matching scope and period',()=>{expect(remainingBalance([row('r','released',80),row('e','expenditure',30)])).toBe(50);expect(remainingBalance([row('r','released',80),row('e','expenditure',30,{scope_key:'other'})])).toBeNull();});
});
it('rejects script URLs',()=>expect(safeUrl('javascript:alert(1)')).toBe(''));
it('rejects honeypot contact spam',()=>expect(contactSchema.safeParse({name:'Citizen',email:'test@example.org',subject:'Contact',body:'A valid message body',key:'11111111-1111-4111-8111-111111111111',website:'spam'}).success).toBe(false));

it('preserves four through eight digit PINs and rejects missing PINs',()=>{expect(validPin('1234')).toBe(true);expect(validPin('12345678')).toBe(true);expect(validPin(null)).toBe(false);expect(validPin('123456789')).toBe(false);});
