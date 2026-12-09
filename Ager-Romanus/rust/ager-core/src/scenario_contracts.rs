//! Port of src/scenario-contracts.js: optional hash-bound scenario coverage contracts.
use crate::data;
use crate::maritime::WORKS_ROLES;
use crate::transport_graph::{edge_available, plan, Graph, RouteOpts};
use crate::value::*;
const CLASSES: [&str; 5] = ["attested", "inferred", "disputed", "abstraction", "fictional"];
fn require_at(ok: bool, path: &str, message: &str) -> R<()> { if ok { Ok(()) } else { Err(Error(format!("Invalid scenario contract {path}: {message}"))) } }
fn text(v: &V, p: &str) -> R<()> { require_at(v.is_str() && !v.as_str().trim().is_empty() && js_len(v.as_str()) <= 4000, p, "nonempty text required") }
fn record(v: &V, keys: &[&str], p: &str) -> R<()> { require_at(v.is_obj() && v.len() == keys.len() && keys.iter().all(|k| v.has(k)), p, "unknown/missing fields") }
fn unique(a: &V, p: &str) -> R<()> {
    let ok = a.is_arr() && a.len() <= 128 && { let items = a.items(); items.iter().enumerate().all(|(i, x)| !items[..i].iter().any(|y| y.same_zero(x))) };
    require_at(ok, p, "unique bounded list required")
}
fn market_node(s: &V) -> bool { let t = s.as_str(); s.is_str() && (t == "city" || t == "external" || (t.len() == 2 && t.starts_with('n') && (b'0'..=b'3').contains(&t.as_bytes()[1]))) }
pub fn validate_scenario_contracts(db: &V, base: &V) -> R<()> {
    if !db.has("scenarioContracts") { return Ok(()); }
    let contracts = db.get("scenarioContracts");
    require_at(contracts.is_obj() && contracts.len() <= 128, "root", "scenario dictionary required")?;
    let history = data::get("HISTORY");
    for (id, c) in contracts.entries() {
        let p: &str = &id; let s = db.get("scenarios").get(&id);
        require_at(s.truthy(), p, "unknown scenario")?;
        record(&c, &["revision", "origin", "geography", "chronology", "relations", "policy", "requiredMarkets", "coverage"], p)?;
        require_at(c.is("revision", "coverage-v1"), &format!("{p}.revision"), "unsupported revision")?;
        text(&c.get("geography"), &format!("{p}.geography"))?; require_at(c.get("geography").same(&s.get("geography")), &format!("{p}.geography"), "must match scenario geography")?;
        let co = c.get("origin"); record(&co, &["kind", "id", "version", "contentHash"], &format!("{p}.origin"))?;
        let origin = db.get("packs").find(|m| m.get("id").same(&co.get("id")));
        require_at(co.is("kind", "pack") && origin.truthy() && origin.get("version").same(&co.get("version")) && origin.get("contentHash").same(&co.get("contentHash")), &format!("{p}.origin"), "pack identity/hash mismatch")?;
        let ch = c.get("chronology"); record(&ch, &["startYearBCE", "endYearBCE", "eventIds", "absence"], &format!("{p}.chronology"))?;
        require_at(ch.get("startYearBCE").same(&s.get("startYearBCE")) && ch.get("endYearBCE").is_safe_int() && ch.f("endYearBCE") <= s.f("startYearBCE") && ch.f("endYearBCE") >= -500.0, &format!("{p}.chronology"), "scenario period mismatch")?;
        unique(&ch.get("eventIds"), &format!("{p}.chronology.eventIds"))?;
        require_at(ch.get("eventIds").len() == 0, &format!("{p}.chronology.eventIds"), "coverage-v1 has no period-specific chronology")?; text(&ch.get("absence"), &format!("{p}.chronology.absence"))?;
        let rel = c.get("relations");
        require_at(rel.is_arr() && rel.len() == 4, &format!("{p}.relations"), "four initial regional relationships required")?;
        let mut seen: Vec<f64> = Vec::new();
        for (i, r) in rel.items().iter().enumerate() {
            let q = format!("{p}.relations[{i}]"); record(r, &["neighbor", "name", "trust", "history"], &q)?;
            require_at(int(&r.get("neighbor"), 0.0, 3.0) && !seen.contains(&r.f("neighbor")), &format!("{q}.neighbor"), "unknown/duplicate neighbor")?; seen.push(r.f("neighbor"));
            text(&r.get("name"), &format!("{q}.name"))?; require_at(int(&r.get("trust"), 0.0, 100.0), &format!("{q}.trust"), "integer 0..100 required")?;
            require_at(s.get("history").includes(&r.get("history")), &format!("{q}.history"), "scenario history reference required")?;
        }
        let policy = c.get("policy"); record(&policy, &["annualGrain", "destination", "history"], &format!("{p}.policy"))?;
        require_at(p == "sicily-agyrium" && policy.f("annualGrain") == 200.0 && policy.is("destination", "n3"), &format!("{p}.policy"), "coverage-v1 supports the existing 200-unit Syracuse mandate only")?;
        require_at(s.get("history").includes(&policy.get("history")), &format!("{p}.policy.history"), "scenario history reference required")?;
        let rm = c.get("requiredMarkets");
        require_at(rm.is_arr() && !rm.is_empty() && rm.len() <= 16, &format!("{p}.requiredMarkets"), "nonempty bounded requirements required")?;
        let mut reqs: Vec<String> = Vec::new();
        for (i, r) in rm.items().iter().enumerate() {
            let q = format!("{p}.requiredMarkets[{i}]"); record(r, &["from", "to", "quantity", "reason"], &q)?;
            for ep in ["from", "to"] { require_at(market_node(&r.get(ep)), &format!("{q}.{ep}"), "unknown market node")?; }
            require_at(!r.get("from").same(&r.get("to")) && int(&r.get("quantity"), 1.0, 1e6), &q, "distinct endpoints and positive bounded cargo required")?;
            let key = format!("{}>{}", r.sv("from"), r.sv("to")); require_at(!reqs.contains(&key), &q, "duplicate directed requirement")?; reqs.push(key); text(&r.get("reason"), &format!("{q}.reason"))?;
        }
        require_at(rm.some(|r| r.is("from", "city") && r.get("to").same(&policy.get("destination")) && r.f("quantity") >= policy.f("annualGrain")), &format!("{p}.policy"), "mandate destination/capacity must be a required starting market")?;
        let cov = c.get("coverage");
        require_at(cov.is_arr() && !cov.is_empty() && cov.len() <= 128, &format!("{p}.coverage"), "mechanic inventory required")?;
        let mut mechanics: Vec<V> = Vec::new();
        for (i, r) in cov.items().iter().enumerate() {
            let q = format!("{p}.coverage[{i}]"); record(r, &["id", "targets", "history", "classification", "bias", "abstraction", "gap"], &q)?; text(&r.get("id"), &format!("{q}.id"))?;
            require_at(!mechanics.iter().any(|m| m.same(&r.get("id"))), &format!("{q}.id"), "duplicate mechanic")?; mechanics.push(r.get("id"));
            let targets = r.get("targets");
            require_at(targets.is_arr() && !targets.is_empty() && targets.len() <= 64, &format!("{q}.targets"), "implemented targets required")?;
            for t in targets.items() {
                record(&t, &["table", "id", "origin"], &format!("{q}.targets"))?;
                let (table, tid) = (t.sv("table"), t.sv("id"));
                require_at(["buildings", "crops", "offices", "scenarios"].contains(&&*table) && t.get("table").is_str() && db.get(&table).has(&tid) && t.get("id").is_str(), &format!("{q}.targets"), &format!("unknown implemented target {table}.{tid}"))?;
                let is_base = base.get(&table).has(&tid);
                let ok = if t.is("origin", "base") { is_base } else if t.is("origin", "expansion") { !is_base && &*table == "buildings" && WORKS_ROLES.contains(&&*tid) } else if t.is("origin", "settlement") {
                    let cat = crate::data::get("SETTLEMENT");
                    !is_base && match &*table { "buildings" => cat.get("BUILDINGS").has(&tid) || cat.get("BUILDINGS_V2").has(&tid) || cat.get("BUILDINGS_V5").has(&tid) || cat.get("BUILDINGS_V6").has(&tid), "crops" => cat.get("CROPS").has(&tid), _ => false }
                } else { !is_base && t.get("origin").same(&co.get("id")) && ((&*table == "offices" && s.get("office").str_eq(&tid)) || (&*table == "scenarios" && *tid == *id)) };
                require_at(ok, &format!("{q}.targets"), &format!("definition origin mismatch {table}.{tid}"))?;
            }
            unique(&r.get("history"), &format!("{q}.history"))?;
            for h in r.get("history").items() { require_at(s.get("history").includes(&h) || history.some(|v| v.get("id").same(&h)), &format!("{q}.history"), &format!("unknown visible history {}", h.to_js_string()))?; }
            require_at(CLASSES.contains(&r.get("classification").as_str()) && r.get("classification").is_str(), &format!("{q}.classification"), "unknown evidence class")?;
            text(&r.get("bias"), &format!("{q}.bias"))?; text(&r.get("abstraction"), &format!("{q}.abstraction"))?;
            require_at(r.get("gap").is_str() && js_len(r.get("gap").as_str()) <= 4000, &format!("{q}.gap"), "gap text required")?;
            require_at(!r.get("history").is_empty() || !r.get("gap").as_str().trim().is_empty(), &format!("{q}.gap"), "uncovered mechanics need an explicit absence")?;
            if r.is("classification", "attested") { require_at(r.get("history").some(|h| { let d = db.get("history").get(&h.s()); d.is("classification", "attested") && d.get("sources").len() > 0 }), &format!("{q}.classification"), "attested coverage needs an attested sourced scenario claim")?; }
        }
        let tables: [(&str, Vec<Rc<str>>); 4] = [("buildings", db.get("buildings").keys()), ("crops", db.get("crops").keys()), ("offices", vec![s.sv("office")]), ("scenarios", vec![id.clone()])];
        for (table, ids) in tables.iter() { for target in ids { require_at(cov.some(|r| r.get("targets").some(|t| t.is("table", table) && t.is("id", target))), &format!("{p}.coverage"), &format!("missing implemented target {table}.{target}"))?; } }
    }
    Ok(())
}
use std::rc::Rc;
pub fn validate_required_markets(w: &V, graph: &Graph) -> R<()> {
    let c = w.path(&["content", "scenarioContracts"]).get(&w.get("options").sv("scenario")); if !c.truthy() { return Ok(()); }
    let water = match w.get("weather").as_str() { "dry" => 45.0, "storm" => 140.0, _ => 100.0 };
    for r in c.get("requiredMarkets").items() {
        if !int(&r.get("quantity"), 1.0, 1e6) { return Err(Error("Invalid route request".into())); }
        let ro = RouteOpts::simple(w.f("day"), r.f("quantity"), water);
        if plan(graph, r.get("from").as_str(), r.get("to").as_str(), &ro, &V::obj())?.truthy() { continue; }
        let none = crate::value::FxMap::default();
        let mut reached: Vec<Rc<str>> = vec![r.sv("from")]; let mut changed = true;
        while changed { changed = false; for e in &graph.edges { if reached.contains(&e.from) && !reached.contains(&e.to) && edge_available(e, &ro, &none) { reached.push(e.to.clone()); changed = true; } } }
        let mut blocked: Vec<String> = graph.edges.iter().filter(|e| reached.contains(&e.from) && !reached.contains(&e.to)).map(|e| {
            let why = if !e.open { "closed".to_string() } else if e.capacity < r.f("quantity") { format!("capacity {}<{}", num_to_string(e.capacity), num_to_string(r.f("quantity"))) } else { "season/water window".to_string() };
            format!("{}({})", e.id, why)
        }).collect();
        blocked.sort_by(|a, b| utf16_cmp(a, b));
        let mut rs: Vec<String> = reached.iter().map(|s| s.to_string()).collect(); rs.sort_by(|a, b| utf16_cmp(a, b));
        return Err(Error(format!("Invalid scenario contract {}.requiredMarkets: unreachable {} -> {}; quantity={}; day={}; reached=[{}]; blocked=[{}]; reason={}", w.get("options").sv("scenario"), r.sv("from"), r.sv("to"), num_to_string(r.f("quantity")), num_to_string(w.f("day")), rs.join(","), blocked.join(","), r.sv("reason"))));
    }
    Ok(())
}
