// The same observations drive the guide and the notes in Overview. Read only
// the current town and its published conditions, never the future event queue.
import {canTend, moisture, plot, tendJobs} from './furrows.js';
import {canSignal, signals} from './signals.js';
import {canPost, crews} from './quarter.js';
import {waterAvailable, rounds} from './water-service.js';
import {canFair, commission, nextFair} from './market-day.js';
import {fieldQuote} from './field-work.js';
import {localDay} from './local-weather.js';

export function officeAdvice(w) {
  const tips = [];
  if (!w.authority?.spend || !w.options?.contractRevision || w.options.information === 'strict') return tips;
  const add = (tone, panel, icon, title, text, label) =>
    tips.push({tone, key: panel, panel, icon, title, text, action: {panel, label}});
  if (w.fires?.length && canPost(w,'fire') && !crews(w).some(c => c.data.duty === 'fire')) {
    add('bad','quarter','firewatch','Fire in town','Use the fire alert to find the blaze. Post a lamp patrol to protect nearby streets.','Night watch');
  }
  if (w.settlement?.world?.threats?.length && canSignal(w) && !signals(w).length) {
    add('bad','signals','tower','A raid threatens the farms','Look for a hill in sight of the forum and the exposed estates. A signal can warn the farms before the raiders arrive.','Signal fires');
  }
  if (canTend(w) && w.estates?.length) {
    const day = localDay(w);
    const jobs = tendJobs(w);
    const id = jobs.length < 2 ? w.estates.findIndex((farm,i) =>
      farm.soil < 100 && w.treasury >= 12 + farm.area*2 && !jobs.some(j => j.data.estate === i)) : -1;
    if (id >= 0) {
      const wetness = moisture(w,plot(w,id).band);
      const name = w.estates[id].name;
      if (wetness > 58) {
        add('warn','weather','rain',`Wet ground at ${name}`,'Compare the next eight days on the soil map before paying to clear a ditch.','Weather & soil');
      } else if (wetness < 45) {
        add('warn','weather','grain',`Dry soil at ${name}`,'Compare start dates for spreading straw. It helps most when the soil stays dry.','Weather & soil');
      }
    }
    if ((day.sky === 'dry' || w.weather === 'dry') && waterAvailable(w) && !rounds(w).length) {
      add('warn','water','water','Dry weather in town','Find homes beyond the wells. Preview a water round before hiring carriers.','Water supply');
    }
    if (w.logistics.crops?.some(c => c.work && c.work.harvestDay > w.day && c.work.harvestDay <= w.day+15 && !fieldQuote(w,c.estate,'hands').reason)) {
      add('warn','fields','farm','Harvest is close','Check which holdings lack workers. Hired hands stay for fifteen days.','Survey fields');
    }
  }
  if (canFair(w) && !commission(w) && nextFair(w) === w.day+1) {
    add('good','fair','market','Market day tomorrow','Compare the offers and delivery costs before choosing the town’s one commission.','Market day');
  }
  return tips;
}
