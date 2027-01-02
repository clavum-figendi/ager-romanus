// Opt-in detail overlay: never applied when loading a released campaign.
import {townOf} from './towns.js';
import {sicilian} from './founding.js';
import {registerOf} from './polity/register.js';
export const POPULATION_REVISION='legal-populations-v1';
// A founded Latin colony's settlers gave up Roman citizenship for Latin rights.
const latinCivic=w=>w.options.governanceRevision==='republican-governance-v1'&&(townOf(w.options.scenario)?.profile==='latin-colony'||w.options.scenario==='italian-allied-town'||w.options.founding?.charter==='latin')&&!w.settlement?.realm?.municipium;
export const legalPopulations=w=>w.options.populationRevision===POPULATION_REVISION;
export function validatePopulationOptions(o){
 if(Object.hasOwn(o,'populationRevision')&&(o.populationRevision!==POPULATION_REVISION||o.contractRevision!=='contracts-v1'))throw new Error('Legal populations require contracts-v1 and a known population revision');
}
export function populationRights(w,g){
 if(!legalPopulations(w))return null;
 const free=g.legalCondition!=='enslaved',local=sicilian(w);
 const citizen=latinCivic(w)?['local','latin'].includes(g.citizenship):g.citizenship==='roman'||local&&g.citizenship==='local';
 return {contract:free,property:free,credit:free,independentMovement:free,ballot:free&&citizen,office:free&&citizen&&g.legalCondition==='freeborn',ritual:true,foodRelief:true};
}
export function initializeLegalPopulation(w){
 if(!legalPopulations(w))return;
 const s=w.society,local=sicilian(w),n=registerOf(w);
 // A new farm may be rented by a colonist. Tenancy alone does not confer Latin status.
 if(n.roll)w.cohorts[1].status='tenant households';
 for(const g of s.groups)Object.assign(g,{legalCondition:g.cohort===2?'freed':'freeborn',citizenship:n.roll??(local?'local':latinCivic(w)?'latin':g.cohort===1?'latin':'roman'),controller:null,hungryMonths:0});
 function partition(source,count,name,condition,citizenship,controller=null){
  const child={...structuredClone(source),id:'g'+s.nextGroup++,name,count,legalCondition:condition,citizenship,controller};
  for(const k of ['wealth','debt','inventory']){child[k]=Math.floor(source[k]*count/source.count);source[k]-=child[k];}
  source.count-=count;s.groups.push(child);
  for(const n of s.religion.networks)if(n.members.includes(source.id))n.members.push(child.id);
  return child;
 }
 partition(s.groups[0],n.peregrine,'Peregrine working households','freeborn','peregrine');
 partition(s.groups[2],n.foreignFreed,'Peregrine liberti and libertae','freed','peregrine');
 const enslaved=partition(s.groups[0],n.enslaved,'Enslaved people in dependent households','enslaved','none','g3');
 // Debt is not attached to dependent people; existing claims remain with the source.
 s.groups[0].debt+=enslaved.debt;enslaved.debt=0;
 partition(s.groups[0],n.freed,'Freed wage-working households','freed',local?'local':latinCivic(w)?'latin':'roman');
 partition(s.groups[3],n.richFreed,'Prosperous freed households','freed',local?'local':latinCivic(w)?'latin':'roman');
 s.groups[2].name='Freedmen and freedwomen · artisan households';
 s.memories.push({id:s.nextMemory++,day:w.day,kind:'legalPopulation',text:'Legal population register opened: status, citizenship and wealth are tracked separately.',parties:[]});
}
export const populationContext={
 title:'Legal condition is not citizenship or occupation',
 explanation:'Peregrini are free non-citizens, rich or poor. Liberti and libertae may have Roman, Latin, local or peregrine citizenship; freedom does not erase patronal obligations. The game excludes freed households from the simulated civic office in both scenarios; local constitutions varied. Enslaved people lack independent contracts, title, credit and movement in this model, but remain counted, fed, and visible in ritual and relief. Dependent stores are administered peculium/provisioning accounts that the master owns. No sale, purchase, capture or trading of people is implemented.',
 rates:'A model: the number of foreigners, freed people and enslaved people differs by town and date (src/polity/register.js), as invented shares of the residents; no population or stock is added. In the fourth-century foundations tenancy is an occupation shared by settlers. Elsewhere outside Sicily Latin tenants keep a distinct citizenship: in a Roman colony they contract privately but neither vote nor stand; in a Latin colony they belong to the citizen body. Historical municipal rights varied. Dependent workers retain 20% of allocated earnings; 80% goes to their controlling household, which provisions food from its finite coins. Rates are balancing assumptions. Ballots remain schematic household constituency weights; sex, age, individual manumission, patronal operae, citizenship grants and Roman title doctrines are not reconstructed.',
 sources:[{label:'Gaius, Institutes 1.9–12, 1.14–17 (second century CE; later legal taxonomy)',url:'https://droitromain.univ-grenoble-alpes.fr/Anglica/gai1_Poste.htm'},{label:'Cicero, Against Verres 2.3 (Sicilian grain administration; partisan prosecution)',url:'https://www.perseus.tufts.edu/hopper/text?doc=Cic.+Ver.+2.3'},{label:'Digest 50.2.7,9 (later juristic distinctions between municipal office and free descent)',url:'https://droitromain.univ-grenoble-alpes.fr/Anglica/D50_Scott.htm'}]
};
