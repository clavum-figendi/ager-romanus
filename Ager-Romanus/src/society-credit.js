import {clamp} from './kernel.js';
const group=(w,id)=>w.society.groups.find(g=>g.id===id);
const fail=(code,message)=>({ok:false,code,message});
const int=(x,min=0,max=1000000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
export function validateCredit(w,c){
 if(c.type==='society.patronage'){
  const a=w.society.actors.find(a=>a.id===c.candidate),payer=group(w,w.society.actors.find(a=>a.id===w.society.player).group);
  if(!a||!a.eligible||!['candidate','elite'].includes(a.kind)||!w.factions.some(f=>f.id===c.faction)||!int(c.amount,1,10000))return fail('PATRONAGE','Choose an eligible candidate, faction and bounded private gift.');
  if(c.faction==='landowners')return fail('PATRONAGE','Your landed family cannot sponsor itself to create patronage.');
  return payer.wealth<c.amount?fail('FUNDS','Your family cannot afford the gift.'):{ok:true};
 }
 if(c.type==='society.repay'){
  const loan=w.society.loans.find(l=>l.id===c.loan&&l.status!=='paid');
  return !loan||!int(c.amount,1,Math.min(loan.principal,group(w,loan.borrower).debt))||group(w,loan.borrower).wealth<c.amount?fail('CREDIT','Repayment must be affordable and within the outstanding claim.'):{ok:true};
 }
 const lender=group(w,c.lender),borrower=group(w,c.borrower),t=w.society.tenures.find(t=>t.estate===c.estate);
 if(!lender||!borrower||lender===borrower||!int(c.amount,1,100000)||!int(c.interest,0,10)||!int(c.estate)||!t||t.owner!==borrower.id)return fail('CREDIT','A bounded loan needs distinct consenting groups and collateral owned by the borrower.');
 if(w.society.loans.length>=128||w.society.loans.some(l=>l.estate===c.estate&&l.status==='active'))return fail('CREDIT','This collateral is already pledged or the registry is full.');
 if(t.tenant)return fail('TENURE','Existing tenants must consent before collateral can be pledged.');
 return lender.wealth<c.amount?fail('FUNDS','The lender does not own the principal.'):{ok:true};
}
export function executeCredit(w,c,remember){
 const s=w.society;
 if(c.type==='society.patronage'){
  const candidate=s.actors.find(a=>a.id===c.candidate),payer=group(w,s.actors.find(a=>a.id===s.player).group),recipient=s.groups.find(g=>g.cohort===(c.faction==='people'?0:2));
  payer.wealth-=c.amount;recipient.wealth+=c.amount;
  candidate.patronage[c.faction]=clamp(candidate.patronage[c.faction]+Math.max(1,Math.floor(c.amount/10)),0,100);
  recipient.patron=candidate.id;remember(w,'patronage',c.amount+' private coins bind '+candidate.name+' to '+c.faction,[candidate.id,recipient.id]);return;
 }
 if(c.type==='society.repay'){
  const loan=s.loans.find(l=>l.id===c.loan);group(w,loan.borrower).wealth-=c.amount;group(w,loan.lender).wealth+=c.amount;
  group(w,loan.borrower).debt-=c.amount;loan.principal-=c.amount;if(!loan.principal){loan.status='paid';for(const d of s.disputes)if(d.loan===loan.id&&d.status==='open')d.status='settled';}
  remember(w,'repayment',c.amount+' of a private claim settled',[loan.borrower,loan.lender]);return;
 }
 const lender=group(w,c.lender),borrower=group(w,c.borrower);lender.wealth-=c.amount;borrower.wealth+=c.amount;borrower.debt+=c.amount;
 s.loans.push({id:'loan-'+s.nextLoan++,lender:lender.id,borrower:borrower.id,estate:c.estate,principal:c.amount,interest:c.interest,nextDue:w.day+30,missed:0,status:'active'});
 remember(w,'credit',c.amount+' existing coins lent against title',[lender.id,borrower.id]);
}
export function advanceCredit(w,day,ctx,remember){
 const s=w.society;
 for(const loan of s.loans){
  if(loan.status!=='active')continue;
  const debtor=group(w,loan.borrower);
  // Legacy repayments can reduce aggregate debt outside the registry; never
  // permit a detailed claim to resurrect debt already extinguished there.
  const claims=s.loans.filter(l=>l.borrower===loan.borrower&&l.status==='active');
  const total=claims.reduce((n,l)=>n+l.principal,0);
  if(total>debtor.debt){let excess=total-debtor.debt;for(const l of claims){const q=Math.min(excess,l.principal);l.principal-=q;excess-=q;if(!l.principal)l.status='paid';}}
  if(loan.status!=='active'||day<loan.nextDue)continue;
  const interest=Math.min(Math.max(0,1000000000-debtor.debt),Math.floor(loan.principal*loan.interest/100));
  loan.principal+=interest;debtor.debt+=interest;s.ledger.interest+=interest;loan.nextDue+=30;
  // Obligatory monthly installment is 1/12 of outstanding, capped by actual cash.
  const due=Math.max(1,Math.floor(loan.principal/12)),paid=Math.min(due,debtor.wealth),creditor=group(w,loan.lender);
  debtor.wealth-=paid;creditor.wealth+=paid;debtor.debt-=paid;loan.principal-=paid;
  loan.missed=paid<due?loan.missed+1:0;
  if(!loan.principal)loan.status='paid';
  if(loan.missed>=3&&!s.disputes.some(d=>d.loan===loan.id&&d.status==='open')){
   s.disputes.push({id:'dispute-'+s.nextDispute++,kind:'debt',loan:loan.id,estate:loan.estate,claimant:loan.lender,respondent:loan.borrower,amount:loan.principal,status:'open',day});
   remember(w,'institutionConflict','Creditor invokes pledged title; household invokes protection against dispossession.',[loan.lender,loan.borrower]);
   ctx.report?.('politics','Pledged land contested','Three missed installments bring a private debt claim before the magistrate.','significant');
  }
 }
}
export function resolveDebt(w,dispute,choice,remember){
 const loan=w.society.loans.find(l=>l.id===dispute.loan),debtor=group(w,loan.borrower),t=w.society.tenures.find(t=>t.estate===loan.estate);
 if(choice==='mediate'){
  const forgiven=Math.floor(loan.principal/4);loan.principal-=forgiven;debtor.debt-=forgiven;loan.interest=0;loan.missed=0;dispute.status='mediated';
 }else{
  const estate=w.estates.find(e=>e.id===loan.estate),creditor=group(w,loan.lender),value=Math.min(loan.principal,estate.area*20);
  debtor.debt-=value;loan.principal-=value;t.owner=creditor.id;estate.owner=creditor.cohort;creditor.tenure='owner';
  // Surviving debt is unsecured: a second foreclosure cannot seize the same land.
  loan.status=loan.principal?'unsecured':'paid';dispute.status='foreclosed';
 }
 remember(w,'institutionConflict','Debt remedy '+choice+' changes private claims and land concentration.',[loan.lender,loan.borrower]);
}
