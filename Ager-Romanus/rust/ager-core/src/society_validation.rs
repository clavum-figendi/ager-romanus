//! Port of src/society-validation.js: strict validation of the persisted society substate.
use crate::json::stringify;
use crate::legal_population::{legal_populations, population_rights};
use crate::value::*;
fn ok(cond: bool, why: &str) -> R<()> { if cond { Ok(()) } else { Err(Error(format!("Invalid society: {why}"))) } }
fn int_(v: &V, min: f64, max: f64) -> bool { v.int_in(min, max) }
/// A vote can wait a few days past its date: the augurs may forbid the assembly for three days, and none meets on a feast.
const ELECTION_GRACE: f64 = 8.0;
fn i(v: &V) -> bool { v.int_in(0.0, 1e12) }
fn text(v: &V, max: usize) -> bool { v.is_str() && !v.as_str().is_empty() && js_len(v.as_str()) <= max }
fn id(v: &V) -> bool { text(v, 80) && v.as_str().bytes().all(|b| b.is_ascii_alphanumeric() || b"_.:-".contains(&b)) }
fn record(o: &V, required: &str, optional: &str) -> R<()> {
    let req: Vec<&str> = required.split(' ').filter(|s| !s.is_empty()).collect();
    let opt: Vec<&str> = optional.split(' ').filter(|s| !s.is_empty()).collect();
    ok(o.is_obj() && o.keys().iter().all(|k| req.contains(&&**k) || opt.contains(&&**k)) && req.iter().all(|k| o.has(k)), &format!("record fields {required}"))
}
fn list(a: &V, max: usize, min: usize) -> R<()> { ok(a.is_arr() && a.len() >= min && a.len() <= max, "collection bound") }
fn unique(a: &V, key: &str) -> R<()> {
    let items = a.items(); let vals: Vec<V> = items.iter().map(|x| x.get(key)).collect();
    ok(vals.iter().enumerate().all(|(i, v)| !vals[..i].iter().any(|u| u.same_zero(v))), &format!("duplicate {key}"))
}
fn json_tree(root: &V) -> R<()> {
    fn walk(x: &V, depth: usize, count: &mut usize) -> R<()> {
        *count += 1; ok(*count <= 100000 && depth <= 14, "JSON size/depth")?;
        match x {
            V::Null | V::Bool(_) => Ok(()),
            V::Str(s) => ok(js_len(s) <= 2000, "string bound"),
            V::Num(_) => ok(x.is_safe_int(), "integer JSON"),
            V::Arr(_) | V::Obj(_) => { for (k, v) in x.entries() { ok(!["__proto__", "prototype", "constructor"].contains(&&*k), "unsafe key/accessor")?; ok(!v.is_undef(), "non-JSON property")?; walk(&v, depth + 1, count)?; } Ok(()) }
            V::Undef => ok(false, "plain acyclic JSON"),
        }
    }
    let mut n = 0; walk(root, 0, &mut n)
}
pub fn validate_society_state(w: &V, defs: &[V]) -> R<()> {
    let s = w.get("society"); json_tree(&s)?;
    record(&s, "version player primaryOffice lastDay nextGroup nextMemory actors groups offices aggregate memories elections tenures disputes nextDispute observations enquiries nextEnquiry relations religion ledger dailyLaborDelta nextObservation loans nextLoan", "")?;
    let day = w.f("day");
    ok(s.f("version") == 1.0 && int_(&s.get("lastDay"), 0.0, day) && int_(&s.get("dailyLaborDelta"), -10000.0, 10000.0), "version/clock/labor")?;
    for k in ["nextGroup", "nextMemory", "nextDispute", "nextEnquiry", "nextObservation", "nextLoan"] { ok(int_(&s.get(k), 0.0, 1e9), "sequence")?; }
    let (ne, nn) = (w.get("estates").len(), w.get("neighbors").len());
    list(&s.get("groups"), 128, 4)?; list(&s.get("actors"), 128, 1)?; list(&s.get("offices"), 32, 1)?; list(&s.get("aggregate"), 4, 4)?; list(&s.get("memories"), 160, 0)?; list(&s.get("elections"), 40, 0)?;
    list(&s.get("tenures"), ne, ne)?; list(&s.get("disputes"), 256, 0)?; list(&s.get("observations"), 128, 0)?; list(&s.get("enquiries"), 32, 0)?; list(&s.get("relations"), nn, nn)?; list(&s.get("loans"), 128, 0)?;
    for k in ["groups", "actors", "offices", "memories", "disputes", "observations", "enquiries", "loans"] { unique(&s.get(k), "id")?; }
    unique(&s.get("tenures"), "estate")?; unique(&s.get("relations"), "neighbor")?; unique(&s.get("aggregate"), "id")?;
    let group = |x: &V| s.get("groups").find(|g| g.get("id").same(x));
    let actor = |x: &V| s.get("actors").find(|a| a.get("id").same(x));
    let estate = |x: &V| w.get("estates").find(|e| e.get("id").same(x));
    let neighbor = |x: &V| w.get("neighbors").find(|n| n.get("id").same(x));
    let office = |x: &V| s.get("offices").find(|o| o.get("id").same(x));
    let lp = legal_populations(w); let nc = w.get("options").is("contractRevision", "contracts-v1");
    let opt = if nc { if lp { "legalStatus hungryMonths lastMarket legalCondition citizenship controller" } else { "legalStatus hungryMonths lastMarket" } } else { "" };
    for g in s.get("groups").items() {
        record(&g, "id cohort name count wealth debt inventory food health tenure networks patron", opt)?;
        if lp {
            ok(g.get("legalStatus").is_undef(), "legacy legal label in new register")?;
            ok(["freeborn", "freed", "enslaved"].contains(&g.get("legalCondition").as_str()) && g.get("legalCondition").is_str() && ["roman", "latin", "local", "peregrine", "none"].contains(&g.get("citizenship").as_str()) && g.get("citizenship").is_str(), "condition/citizenship")?;
            let ctl = group(&g.get("controller"));
            ok(if g.is("legalCondition", "enslaved") { g.is("citizenship", "none") && ctl.truthy() && !ctl.is("legalCondition", "enslaved") && g.f("debt") == 0.0 } else { g.get("controller").is_null() && !g.is("citizenship", "none") }, "dependent account")?;
        }
        if !g.get("legalStatus").is_undef() { ok(["citizen", "resident", "freed"].contains(&g.get("legalStatus").as_str()) && g.get("legalStatus").is_str(), "legal status")?; }
        if !g.get("hungryMonths").is_undef() { ok(i(&g.get("hungryMonths")), "hunger duration")?; }
        let lm = g.get("lastMarket");
        if !lm.is_undef() {
            record(&lm, "day need purchased consumed borrowed access", "")?; for v in lm.values() { ok(i(&v), "food market ledger")?; }
            ok(lm.f("day") <= day && lm.f("access") == if lm.t("need") { floor(lm.f("consumed") * 100.0 / lm.f("need")) } else { 100.0 } && lm.f("consumed") <= lm.f("need") && lm.f("purchased") <= lm.f("consumed"), "food market bounds")?;
        }
        ok(id(&g.get("id")) && text(&g.get("name"), 120) && w.get("cohorts").some(|c| c.get("id").same(&g.get("cohort"))) && int_(&g.get("count"), 0.0, 1e6), "group identity/count")?;
        for k in ["wealth", "debt", "inventory"] { ok(i(&g.get(k)), "group stock")?; }
        ok(int_(&g.get("food"), 0.0, 100.0) && int_(&g.get("health"), 0.0, 100.0) && ["landless", "tenant", "owner"].contains(&g.get("tenure").as_str()) && g.get("tenure").is_str(), "group indices/tenure")?;
        list(&g.get("networks"), 4, 0)?;
        let nets = g.get("networks").items();
        ok(nets.iter().enumerate().all(|(i, n)| !nets[..i].iter().any(|m| m.same_zero(n))) && (g.get("patron").is_null() || actor(&g.get("patron")).truthy()), "group network/patron")?;
    }
    for a in s.get("actors").items() {
        record(&a, "id name kind cohort legitimacy appeal group patronage memories eligible platform", "")?;
        ok(a.get("platform").is_null() || (a.get("platform").is_str() && ["tenants", "owners", "civic"].contains(&a.get("platform").as_str())), "actor platform")?;
        ok(id(&a.get("id")) && text(&a.get("name"), 120) && a.get("kind").is_str() && ["candidate", "elite", "priest", "sanctuary"].contains(&a.get("kind").as_str()) && group(&a.get("group")).get("cohort").same(&a.get("cohort")) && a.get("eligible").is_bool() && int_(&a.get("legitimacy"), 0.0, 100.0), "actor identity")?;
        record(&a.get("appeal"), "people landowners priests", "")?; record(&a.get("patronage"), "people landowners priests", "")?;
        for v in a.get("appeal").values().into_iter().chain(a.get("patronage").values()) { ok(int_(&v, 0.0, 100.0), "actor political dimensions")?; }
        list(&a.get("memories"), 32, 0)?; for n in a.get("memories").items() { ok(int_(&n, 0.0, s.f("nextMemory") - 1.0), "actor memory reference")?; }
    }
    ok(actor(&s.get("player")).truthy() && office(&s.get("primaryOffice")).truthy() && s.get("offices").len() == defs.len(), "player/office reference")?;
    for o in s.get("offices").items() {
        record(&o, "id name capabilities termDays holder termStart nextElection", "")?;
        let d = defs.iter().find(|d| d.get("id").same(&o.get("id")));
        if lp { let h = actor(&o.get("holder")); ok(h.truthy() && population_rights(w, &group(&h.get("group"))).t("office"), "office holder legal eligibility")?; }
        ok(d.is_some_and(|d| o.get("name").same(&d.get("name")) && o.get("termDays").same(&d.get("termDays")) && stringify(&o.get("capabilities")) == stringify(&d.get("capabilities"))), "office definition mismatch")?;
        let caps = o.get("capabilities").items();
        ok(caps.iter().enumerate().all(|(i, c)| !caps[..i].iter().any(|x| x.same_zero(c))) && actor(&o.get("holder")).truthy() && int_(&o.get("termStart"), 0.0, day) && int_(&o.get("nextElection"), o.f("termStart") + 1.0, 1e12) && o.f("nextElection") == o.f("termStart") + crate::society::term_of(w, &o, o.f("termStart")) && o.f("nextElection") > s.f("lastDay") - ELECTION_GRACE, "office term/holder")?;
    }
    for c in w.get("cohorts").items() {
        let snap = s.get("aggregate").find(|a| a.get("id").same(&c.get("id"))); let gs: Vec<V> = s.get("groups").items().into_iter().filter(|g| g.get("cohort").same(&c.get("id"))).collect();
        record(&snap, "id count wealth debt inventory food health", "")?;
        ok(!gs.is_empty(), "empty stratum")?;
        for k in ["count", "wealth", "debt", "inventory"] {
            ok(i(&snap.get(k)) && gs.iter().map(|g| g.f(k)).sum::<f64>() == snap.f(k), &format!("group/snapshot totals {k}"))?;
            ok(i(&c.get(k)), &format!("root aggregate {k}"))?;
        }
        for k in ["food", "health"] { ok(int_(&snap.get(k), 0.0, 100.0) && int_(&c.get(k), 0.0, 100.0), "aggregate index")?; }
    }
    for m in s.get("memories").items() {
        record(&m, "id day kind text parties", "")?;
        ok(int_(&m.get("id"), 0.0, s.f("nextMemory") - 1.0) && int_(&m.get("day"), 0.0, day) && id(&m.get("kind")) && text(&m.get("text"), 1000), "memory")?;
        list(&m.get("parties"), 8, 0)?; ok(m.get("parties").every(|x| text(x, 80)), "memory parties")?;
    }
    for e in s.get("elections").items() {
        record(&e, "day office winner ballots", "")?; ok(int_(&e.get("day"), 1.0, day) && office(&e.get("office")).truthy() && actor(&e.get("winner")).truthy(), "election")?;
        list(&e.get("ballots"), 128, 1)?; unique(&e.get("ballots"), "actor")?;
        for b in e.get("ballots").items() { record(&b, "actor votes factions", "")?; record(&b.get("factions"), "people landowners priests", "")?; ok(actor(&b.get("actor")).truthy() && int_(&b.get("votes"), 0.0, 10000.0) && b.get("factions").values().iter().all(|n| int_(n, 0.0, 10000.0)), "ballot")?; }
    }
    for t in s.get("tenures").items() {
        record(&t, "estate owner tenant rent arrears expires nextRent", "")?;
        let e = estate(&t.get("estate")); let o = group(&t.get("owner"));
        ok(e.truthy() && o.truthy() && e.get("owner").same(&o.get("cohort")) && (t.get("tenant").is_null() || (group(&t.get("tenant")).truthy() && !t.get("tenant").same(&t.get("owner")))), "title ownership")?;
        ok(int_(&t.get("rent"), 0.0, 10000.0) && i(&t.get("arrears")) && i(&t.get("expires")) && i(&t.get("nextRent")), "lease terms")?;
    }
    for l in s.get("loans").items() {
        record(&l, "id lender borrower estate principal interest nextDue missed status", "")?;
        ok(id(&l.get("id")) && group(&l.get("lender")).truthy() && group(&l.get("borrower")).truthy() && !l.get("lender").same(&l.get("borrower")) && estate(&l.get("estate")).truthy() && i(&l.get("principal")) && int_(&l.get("interest"), 0.0, 10.0) && i(&l.get("nextDue")) && i(&l.get("missed")) && l.get("status").is_str() && ["active", "paid", "unsecured"].contains(&l.get("status").as_str()), "loan")?;
        if l.is("status", "active") { ok(s.get("tenures").find(|t| t.get("estate").same(&l.get("estate"))).get("owner").same(&l.get("borrower")), "collateral title")?; }
    }
    for d in s.get("disputes").items() {
        record(&d, "id kind estate claimant respondent amount status day", "loan")?;
        ok(id(&d.get("id")) && d.get("kind").is_str() && ["rent", "debt"].contains(&d.get("kind").as_str()) && estate(&d.get("estate")).truthy() && group(&d.get("claimant")).truthy() && group(&d.get("respondent")).truthy() && !d.get("claimant").same(&d.get("respondent")) && i(&d.get("amount")) && int_(&d.get("day"), 0.0, day) && d.get("status").is_str() && ["open", "mediated", "evicted", "foreclosed", "settled"].contains(&d.get("status").as_str()), "dispute")?;
        if d.is("kind", "debt") { ok(s.get("loans").some(|l| l.get("id").same(&d.get("loan"))), "dispute loan reference")?; } else { ok(d.get("loan").is_undef(), "rent cannot forge loan")?; }
    }
    let one_of = |v: &V, xs: &[&str]| v.is_str() && xs.contains(&v.as_str());
    for o in s.get("observations").items() {
        record(&o, "id neighbor subject estimate source confidence observedDay receivedDay", "")?;
        ok(int_(&o.get("id"), 0.0, s.f("nextObservation") - 1.0) && neighbor(&o.get("neighbor")).truthy() && one_of(&o.get("subject"), &["grain", "price", "population"]) && i(&o.get("estimate")) && one_of(&o.get("source"), &["hearsay", "merchant", "scout"]) && int_(&o.get("confidence"), 0.0, 100.0) && int_(&o.get("observedDay"), 0.0, day) && int_(&o.get("receivedDay"), o.f("observedDay"), day), "observation")?;
    }
    for e in s.get("enquiries").items() {
        record(&e, "id neighbor source subject sent due", "")?;
        ok(int_(&e.get("id"), 0.0, s.f("nextEnquiry") - 1.0) && neighbor(&e.get("neighbor")).truthy() && one_of(&e.get("source"), &["merchant", "scout"]) && one_of(&e.get("subject"), &["grain", "price", "population"]) && int_(&e.get("sent"), 0.0, day) && int_(&e.get("due"), e.f("sent") + 1.0, 1e12) && e.f("due") > s.f("lastDay"), "enquiry")?;
    }
    for r in s.get("relations").items() {
        record(&r, "neighbor trust commerce ritual boundary memories", "")?;
        ok(neighbor(&r.get("neighbor")).truthy() && ["trust", "commerce", "ritual", "boundary"].iter().all(|k| int_(&r.get(k), 0.0, 100.0)), "relationship")?; list(&r.get("memories"), 32, 0)?;
        for m in r.get("memories").items() {
            if m.is("kind", "agreement") { record(&m, "day kind policy amount", "")?; ok(one_of(&m.get("policy"), &["commerce", "sanctuary", "boundary"]) && int_(&m.get("amount"), 20.0, 10000.0), "agreement memory")?; }
            else { record(&m, "day kind network grain", "")?; ok(m.is("kind", "visit") && i(&m.get("grain")), "visit memory")?; }
            ok(int_(&m.get("day"), 0.0, day), "relationship memory day")?;
        }
    }
    record(&s.get("ledger"), "charity ritualFood ritualMoney visitorGrain visitorMoney rent purchases interest fees", "")?;
    for n in s.get("ledger").values() { ok(int_(&n, 0.0, MAX_SAFE), "ledger")?; }
    let r = s.get("religion"); record(&r, "networks calendar workUntil workLost lastRitual visitors observables", "activeWork")?;
    ok(i(&r.get("workUntil")) && i(&r.get("workLost")) && int_(&r.get("lastRitual"), -360.0, day) && (r.get("activeWork").is_undef() || int_(&r.get("activeWork"), 0.0, 1000.0)), "religious work")?;
    list(&r.get("networks"), 4, 4)?; unique(&r.get("networks"), "id")?; list(&r.get("calendar"), 4, 4)?; unique(&r.get("calendar"), "network")?; list(&r.get("visitors"), 128, 0)?; list(&r.get("observables"), 24, 0)?;
    for n in r.get("networks").items() {
        record(&n, "id kind name leader members food money days work visitors", "")?;
        ok(n.get("id").same(&n.get("kind")) && one_of(&n.get("kind"), &["domestic", "civic", "sanctuary", "association"]) && text(&n.get("name"), 120) && actor(&n.get("leader")).truthy(), "religious network")?;
        list(&n.get("members"), 128, 0)?;
        let mem = n.get("members").items();
        ok(mem.iter().enumerate().all(|(i, m)| !mem[..i].iter().any(|x| x.same_zero(m))) && mem.iter().all(|id| group(id).truthy()), "network members")?;
        ok(int_(&n.get("food"), 1.0, 1000.0) && int_(&n.get("money"), 1.0, 1000.0) && int_(&n.get("days"), 1.0, 7.0) && int_(&n.get("work"), 1.0, 100.0) && int_(&n.get("visitors"), 0.0, 20.0), "ritual costs")?;
    }
    let nets = r.get("networks");
    for g in s.get("groups").items() {
        ok(g.get("networks").every(|id| nets.some(|n| n.get("id").same(id) && n.get("members").includes(&g.get("id")))) && nets.items().iter().filter(|n| n.get("members").includes(&g.get("id"))).all(|n| g.get("networks").includes(&n.get("id"))), "network reciprocity")?;
    }
    for c in r.get("calendar").items() {
        record(&c, "network day enabled source lastYear", "")?;
        ok(nets.some(|n| n.get("id").same(&c.get("network"))) && int_(&c.get("day"), 1.0, 360.0) && c.get("enabled").is_bool() && one_of(&c.get("source"), &["owned", "public"]) && int_(&c.get("lastYear"), -1.0, floor(day / 360.0)), "calendar")?;
    }
    for v in r.get("visitors").items() {
        record(&v, "neighbor people arrived depart labor", "")?;
        ok(neighbor(&v.get("neighbor")).truthy() && int_(&v.get("people"), 1.0, 20.0) && int_(&v.get("arrived"), 0.0, day) && int_(&v.get("depart"), v.f("arrived") + 1.0, 1e12) && int_(&v.get("labor"), 0.0, v.f("people")), "visitor")?;
    }
    for o in r.get("observables").items() {
        record(&o, "day source description interpretations", "")?;
        ok(int_(&o.get("day"), 0.0, day) && text(&o.get("source"), 240) && text(&o.get("description"), 240), "observable")?;
        list(&o.get("interpretations"), 4, 2)?; ok(o.get("interpretations").every(|x| text(x, 240)), "interpretations")?;
    }
    Ok(())
}
