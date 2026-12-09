// Absence is deliberately the released contract; never normalize old origins.
const CONTRACT_REVISION='contracts-v1';
export const newContracts=w=>w.options.contractRevision===CONTRACT_REVISION;
export function newCampaignRuleOptions(rules='living',evidenceProfile='mediterranean-v1',contractRevision=CONTRACT_REVISION){
 if(rules==='classic')return {};
 if(rules!=='living')throw new Error('Unknown rules profile');
 const options={rules};
 if(evidenceProfile!=='legacy-v1')options.evidenceProfile=evidenceProfile;
 if(contractRevision!=='legacy')options.contractRevision=contractRevision;
 validateContractRevision(options);
 return options;
}
export function validateContractRevision(options){
 if(Object.hasOwn(options,'contractRevision')&&options.contractRevision!==CONTRACT_REVISION)throw new Error('Unknown contract revision');
}
