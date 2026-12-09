//! Port of src/society-information.js.
use crate::kernel::keyed;
use crate::sim::report;
use crate::society::{failure, memory, ok};
use crate::value::*;
use crate::{obj};
fn source(s: &str) -> (f64, f64) { match s { "hearsay" => (35.0, 35.0), "merchant" => (60.0, 20.0), _ => (90.0, 5.0) } }
pub fn observe(w: &V, neighbor: &V, subject: &str, src: &str, day: f64, id: f64) -> V {
    let (confidence, error) = source(src);
    let offset = keyed(&[w.get("seed"), V::from("observation"), V::from(id), neighbor.get("id"), V::from(subject), V::from(day)]) % (error * 2.0 + 1.0) - error;
    obj! {"id" => id, "neighbor" => neighbor.get("id"), "subject" => subject, "estimate" => max(0.0, floor(neighbor.f(subject) * (100.0 + offset) / 100.0)), "source" => src, "confidence" => confidence, "observedDay" => day, "receivedDay" => day}
}
pub fn initial_observations(w: &V) -> V { V::arr(w.get("neighbors").items().iter().enumerate().map(|(i, n)| observe(w, n, "price", "hearsay", w.f("day"), i as f64)).collect()) }
fn payer(w: &V) -> V { crate::society::player_group(w) }
pub fn validate_information(w: &V, c: &V) -> V {
    let n = w.get("neighbors").find(|n| n.get("id").same(&c.get("neighbor")));
    if !c.get("neighbor").is_safe_int() || !n.truthy() { return failure("NEIGHBOR", "Choose an existing neighboring community."); }
    if c.is("type", "society.negotiate") {
        let a = w.get("authority");
        if !a.t("trade") || !a.t("spend") { return failure("AUTHORITY", "An official agreement needs trade and spending powers."); }
        if !["commerce", "sanctuary", "boundary"].contains(&c.get("policy").as_str()) || !c.get("policy").is_str() || !int(&c.get("amount"), 20.0, 10000.0) { return failure("POLICY", "Choose a policy and a whole budget between 20 and 10000."); }
        return if w.f("treasury") < c.f("amount") { failure("FUNDS", "The agreement exceeds the public budget.") } else { ok() };
    }
    if !["merchant", "scout"].contains(&c.get("source").as_str()) || !["grain", "price", "population"].contains(&c.get("subject").as_str()) || !c.get("source").is_str() || !c.get("subject").is_str() { return failure("INFORMATION", "Choose a merchant or scout and a recognized subject."); }
    let enq = w.get("society").get("enquiries");
    if enq.len() >= 32 || enq.some(|e| e.get("neighbor").same(&c.get("neighbor")) && e.get("subject").same(&c.get("subject"))) { return failure("PENDING", "An enquiry is already pending or the network is at capacity."); }
    let fee = if c.is("source", "merchant") { 12.0 } else { 25.0 };
    if payer(w).f("wealth") < fee { failure("FUNDS", "Your family cannot pay the information service.") } else { ok() }
}
pub fn execute_information(w: &V, c: &V) {
    let s = w.get("society");
    let n = w.get("neighbors").find(|n| n.get("id").same(&c.get("neighbor"))); let r = s.get("relations").find(|r| r.get("neighbor").same(&c.get("neighbor")));
    if c.is("type", "society.negotiate") {
        w.add("treasury", -c.f("amount")); n.add("wealth", c.f("amount"));
        let gain = min(15.0, floor(c.f("amount") / 20.0));
        let bump = |k: &str, d: f64| r.set(k, clamp(r.f(k) + d, 0.0, 100.0));
        match c.get("policy").as_str() { "commerce" => { bump("commerce", gain); bump("boundary", -2.0); } "sanctuary" => { bump("ritual", gain); bump("commerce", -1.0); } "boundary" => { bump("boundary", gain); bump("commerce", -3.0); } _ => {} }
        bump("trust", floor(gain / 2.0)); n.set("trust", r.get("trust"));
        let m = r.get("memories"); m.push(obj! {"day" => w.f("day"), "kind" => "agreement", "policy" => c.get("policy"), "amount" => c.get("amount")}); if m.len() > 32 { m.shift(); }
        memory(w, "agreement", &format!("{} agreement with {}", c.sv("policy"), n.sv("name")), &[V::from(n.get("id").to_js_string())]);
        report(w, "region", "Regional agreement", &format!("{} strengthens one relationship while another interest bears a cost.", c.sv("policy")));
        return;
    }
    let p = payer(w); let fee = if c.is("source", "merchant") { 12.0 } else { 25.0 };
    p.add("wealth", -fee); s.get("groups").find(|g| g.f("cohort") == 2.0).add("wealth", fee); s.get("ledger").add("fees", fee);
    let delay = if c.is("source", "merchant") { max(2.0, ceil(n.f("distance") / 6.0)) } else { max(3.0, ceil(n.f("distance") / 3.0) + 2.0) };
    let id = s.f("nextEnquiry"); s.set("nextEnquiry", id + 1.0);
    s.get("enquiries").push(obj! {"id" => id, "neighbor" => c.get("neighbor"), "source" => c.get("source"), "subject" => c.get("subject"), "sent" => w.f("day"), "due" => w.f("day") + delay});
    memory(w, "enquiry", &format!("{} enquiry sent to {}", c.sv("source"), n.sv("name")), &[p.get("id")]);
}
pub fn advance_information(w: &V, day: f64) {
    let s = w.get("society");
    for e in s.get("enquiries").items().into_iter().filter(|e| e.f("due") <= day) {
        let n = w.get("neighbors").find(|n| n.get("id").same(&e.get("neighbor")));
        let id = s.f("nextObservation"); s.set("nextObservation", id + 1.0);
        let o = observe(w, &n, e.get("subject").as_str(), e.get("source").as_str(), day, id);
        s.set("observations", s.get("observations").filter(|x| !(x.get("neighbor").same(&e.get("neighbor")) && x.get("subject").same(&e.get("subject")))));
        s.get("observations").push(o.clone()); if s.get("observations").len() > 128 { s.get("observations").shift(); }
        memory(w, "information", &format!("{} reports {} from {}", e.sv("source"), e.sv("subject"), n.sv("name")), &[V::from(n.get("id").to_js_string())]);
        report(w, "region", "An enquiry returns", &format!("{}: estimated {} {}; source {}, confidence {}%.", n.sv("name"), e.sv("subject"), num_to_string(o.f("estimate")), e.sv("source"), num_to_string(o.f("confidence"))));
    }
    s.set("enquiries", s.get("enquiries").filter(|e| e.f("due") > day));
    for r in s.get("relations").items() { let n = w.get("neighbors").find(|n| n.get("id").same(&r.get("neighbor"))); r.set("trust", n.get("trust")); }
}
pub fn read_observations(w: &V) -> V {
    w.get("society").get("observations").map(|o| { let age = max(0.0, w.f("day") - o.f("observedDay")); let x = o.shallow(); x.set("age", age); x.set("confidence", max(10.0, o.f("confidence") - floor(age / 15.0) * 3.0)); x })
}
