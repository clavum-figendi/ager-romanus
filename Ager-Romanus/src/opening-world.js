// The same two passes in a worker or on the page. A survey needs a provisional
// town to lay out the lots. Only the second world may be played or saved.
import { createWorld } from './sim.js';
import { openingContent } from './opening-content.js';
import { expandedContent } from './expansion.js';
import { enlargedContent } from './enlarged-content.js';
import { surveyContent } from './survey-content.js';
import { fregellaeContent } from './settlement.js';

export function makeOpening({seed, options, surveySite, ground}) {
  let content = expandedContent(options.content);
  if (options.settlementRevision) content = enlargedContent(content);
  if (surveySite) content = surveyContent(content, surveySite);
  if (options.scenario === 'fregellae-209' && options.settlementRevision &&
      content.scenarios[options.scenario].office === 'fregellae-magistracy') content = fregellaeContent(content);
  const first = createWorld(seed, {...options, content});
  return ground ? createWorld(seed, {...options, content: openingContent(content, first, ground)}) : first;
}
