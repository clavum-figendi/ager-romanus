// Land & tenants: every holding as one row of a ledger — who owns it, who works it, what the soil and the
// granary hold, and how the rent stands. Pure markup from the world; leases and disputes are acted on in
// the countryside view and the civic registers, which this tab links to.
import { tally } from './number-words.js';
import { ico } from './icons.js';

import { escapeHTML as esc, dayLabel, dateLabel, number as num } from './view.js';
import { disc } from './surety.js';
const meter = (v, max, cls) => `<span class="rl-bar ${cls}"><i style="width:${Math.max(0, Math.min(100, Math.round(v * 100 / Math.max(1, max))))}%"></i></span>`;

export function tenantsPanel(w) {
  const s = w.society; if (!s?.tenures) return '<p class="rl-empty">This campaign keeps no register of holdings.</p>';
  const group = id => s.groups.find(g => g.id === id), disputes = new Map(s.disputes.filter(d => d.status === 'open').map(d => [d.estate, d]));
  const let_ = s.tenures.filter(t => t.tenant), arrears = let_.reduce((n, t) => n + t.arrears, 0);
  const tenantCount = s.groups.filter(g => g.cohort === 1).reduce((n, g) => n + g.count, 0);
  // Lets and quarrels first: the holdings their owners work need nothing from the magistrate.
  const rows = s.tenures.toSorted((a, b) => (disputes.has(b.estate) - disputes.has(a.estate)) || !!b.tenant - !!a.tenant).map(t => {
    const e = w.estates.find(x => x.id === t.estate), owner = group(t.owner), tenant = t.tenant ? group(t.tenant) : null, dispute = disputes.get(t.estate);
    const state = dispute ? ['poor', 'Claim before the magistrate'] : t.arrears ? ['fair', `${t.arrears} owed`] : tenant ? ['good', 'Rent paid up'] : ['', 'Worked by its owner'];
    return `<tr class="${state[0]}"><th scope="row">${esc(e.name)}<small>${e.area} iugera · ${tally(e.labor, 'hands')}</small></th>
      <td>${esc(owner?.name ?? '—')}</td>
      <td>${tenant ? `${esc(tenant.name)}<small>${tally(t.rent, 'coins')} every 30 days · lease ends ${esc(dateLabel(t.expires, w.startYearBCE))}</small>` : '<small>—</small>'}</td>
      <td>${meter(e.soil, 100, e.soil >= 70 ? 'good' : e.soil >= 45 ? 'fair' : 'poor')}<small>${e.soil} of 100</small></td>
      <td>${meter(e.grain, 1200, 'gold')}<small>${num(e.grain)} grain</small></td>
      <td>${tenant || dispute || t.arrears ? `<b class="rl-badge ${state[0]}">${state[1]}</b>` : '<small>No rent: worked by its owner</small>'}${tenant ? `<small>next rent in ${tally(Math.max(0, t.nextRent - w.day), 'days')} · household debt ${tenant.debt}</small>` : ''}</td></tr>`;
  }).join('');
  const KIND = { lease: ['estate', 'Lease sealed'], harvest: ['grain', 'Harvest'], rent: ['coin', 'Rent day'], mediation: ['council', 'Claim mediated'], eviction: ['warning', 'Evicted'] };
  const line = b => b.kind === 'harvest' ? `${num(b.amount)} grain cut · the household keeps ${num(b.share)}` : b.kind === 'rent' ? `${tally(b.amount, 'coins')} paid${b.share ? ` · ${b.share} unpaid` : ''}` : b.kind === 'lease' ? `${tally(b.amount, 'coins')} every 30 days` : b.kind === 'mediation' ? `${b.amount} forgiven · rent now ${b.share}` : `${tally(b.amount, 'coins')} owed`;
  const book = w.settlement?.realm?.book ?? [], families = [...new Set(book.map(b => b.tenant))].map(id => {
    const g = group(id), t = s.tenures.find(t => t.tenant === id), rows = book.filter(b => b.tenant === id).reduce((out, b) => { const last = out.at(-1); if (last && last.kind === b.kind && line(last) === line(b)) { last.times++; last.day = b.day; last.debt = b.debt; } else out.push({ ...b, times: 1, since: b.day }); return out; }, []).slice(t ? -3 : -1).reverse();
    return `<article class="rl-card rl-family"><header>${ico('people', 28)}<div><strong>${esc(rows[0].name)}</strong><small>${t ? esc(w.estates.find(e => e.id === t.estate).name) : 'No longer on the land'}${g ? ` · ${tally(g.count, 'people')} · ${g.inventory} grain · ${tally(g.wealth, 'coins')} · debt ${g.debt}` : ''}</small></div></header>
      <ol class="rl-book">${rows.map(b => `<li class="${b.kind}">${ico(KIND[b.kind][0], 18)}<span><b>${KIND[b.kind][1]}${b.times > 1 ? ` ×${b.times}` : ''}</b> · ${line(b)}</span><small>${b.times > 1 ? `${esc(dayLabel(w, b.since))} – ` : ''}${esc(dayLabel(w,b.day))}${b.debt ? ` · debt ${b.debt}` : ''}</small></li>`).join('')}</ol></article>`;
  }).join('');
  return `<section class="realm tenants">
    <div class="rl-strip three"><div class="rl-medal">${ico('estate', 30)}<b>${s.tenures.length}</b><small>holdings</small></div><div class="rl-medal">${ico('people', 30)}<b>${let_.length}</b><small>let to tenants</small></div><div class="rl-medal">${ico('coin', 30)}<b>${arrears}</b><small>coins of rent owed</small></div></div>
    <p class="rl-note">${ico('info', 16)}Leases are made on an estate in the countryside view; ${w.constitution ? 'a claim for rent comes to the desk of whoever judges in the town' : 'rent claims come to you under Civic registers'}. Three rents unpaid bring the owner to your court.</p>
    ${families ? `<h3>${ico('people', 22)}Three households to follow</h3>
     <p class="rl-note">${ico('info', 16)}Three of the town’s ${tally(tenantCount, 'tenants')}, followed by name, so you can see what rents, courts and bad seasons do to one household. The rest live by the same rules.</p>
     <div class="rl-cards">${families}</div><h3>${ico('estate', 22)}All holdings</h3>` : ''}
    <div class="table-scroll"><table class="rl-ledger"><thead><tr><th>Holding</th><th>Owner</th><th>Tenant</th><th>Soil</th><th>Granary</th><th>Rent</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="rl-meta">A tenant household keeps a quarter of the grain its holding yields. ${disc('partly', '<p>Cato and later writers show tenants (coloni) paying yearly in money or in a share of the crop. The evidence for the third century BCE is thin. Rent in coin at short intervals is invented.</p>')}</p>
  </section>`;
}
