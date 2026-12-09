//! Port of src/society-credit.js.
use crate::sim::report_s;
use crate::society::{failure, group, memory, ok};
use crate::value::*;
use crate::obj;
pub fn validate_credit(w: &V, c: &V) -> V {
    let s = w.get("society");
    if c.is("type", "society.patronage") {
        let a = s.get("actors").find(|a| a.get("id").same(&c.get("candidate")));
        let payer = group(w, &s.get("actors").find(|a| a.get("id").same(&s.get("player"))).get("group"));
        if !a.truthy() || !a.t("eligible") || !(a.is("kind", "candidate") || a.is("kind", "elite")) || !w.get("factions").some(|f| f.get("id").same(&c.get("faction"))) || !int(&c.get("amount"), 1.0, 10000.0) { return failure("PATRONAGE", "Choose an eligible candidate, faction and bounded private gift."); }
        if c.is("faction", "landowners") { return failure("PATRONAGE", "Your landed family cannot sponsor itself to create patronage."); }
        return if payer.f("wealth") < c.f("amount") { failure("FUNDS", "Your family cannot afford the gift.") } else { ok() };
    }
    if c.is("type", "society.repay") {
        let loan = s.get("loans").find(|l| l.get("id").same(&c.get("loan")) && !l.is("status", "paid"));
        return if !loan.truthy() || !int(&c.get("amount"), 1.0, min(loan.f("principal"), group(w, &loan.get("borrower")).f("debt"))) || group(w, &loan.get("borrower")).f("wealth") < c.f("amount") { failure("CREDIT", "Repayment must be affordable and within the outstanding claim.") } else { ok() };
    }
    let lender = group(w, &c.get("lender")); let borrower = group(w, &c.get("borrower")); let t = s.get("tenures").find(|t| t.get("estate").same(&c.get("estate")));
    if !lender.truthy() || !borrower.truthy() || lender.same(&borrower) || !int(&c.get("amount"), 1.0, 100000.0) || !int(&c.get("interest"), 0.0, 10.0) || !int0(&c.get("estate")) || !t.truthy() || !t.get("owner").same(&borrower.get("id")) { return failure("CREDIT", "A bounded loan needs distinct consenting groups and collateral owned by the borrower."); }
    if s.get("loans").len() >= 128 || s.get("loans").some(|l| l.get("estate").same(&c.get("estate")) && l.is("status", "active")) { return failure("CREDIT", "This collateral is already pledged or the registry is full."); }
    if t.t("tenant") { return failure("TENURE", "Existing tenants must consent before collateral can be pledged."); }
    if lender.f("wealth") < c.f("amount") { failure("FUNDS", "The lender does not own the principal.") } else { ok() }
}
pub fn execute_credit(w: &V, c: &V) {
    let s = w.get("society");
    if c.is("type", "society.patronage") {
        let candidate = s.get("actors").find(|a| a.get("id").same(&c.get("candidate")));
        let payer = group(w, &s.get("actors").find(|a| a.get("id").same(&s.get("player"))).get("group"));
        let rc = if c.is("faction", "people") { 0.0 } else { 2.0 };
        let recipient = s.get("groups").find(|g| g.f("cohort") == rc);
        payer.add("wealth", -c.f("amount")); recipient.add("wealth", c.f("amount"));
        let f = c.sv("faction"); let p = candidate.get("patronage");
        p.set(&f, clamp(p.f(&f) + max(1.0, floor(c.f("amount") / 10.0)), 0.0, 100.0));
        recipient.set("patron", candidate.get("id"));
        memory(w, "patronage", &format!("{} private coins bind {} to {}", num_to_string(c.f("amount")), candidate.sv("name"), f), &[candidate.get("id"), recipient.get("id")]);
        return;
    }
    if c.is("type", "society.repay") {
        let loan = s.get("loans").find(|l| l.get("id").same(&c.get("loan"))); let a = c.f("amount");
        group(w, &loan.get("borrower")).add("wealth", -a); group(w, &loan.get("lender")).add("wealth", a);
        group(w, &loan.get("borrower")).add("debt", -a); loan.add("principal", -a);
        if !loan.t("principal") { loan.set("status", "paid"); for d in s.get("disputes").items() { if d.get("loan").same(&loan.get("id")) && d.is("status", "open") { d.set("status", "settled"); } } }
        memory(w, "repayment", &format!("{} of a private claim settled", num_to_string(a)), &[loan.get("borrower"), loan.get("lender")]);
        return;
    }
    let lender = group(w, &c.get("lender")); let borrower = group(w, &c.get("borrower")); let a = c.f("amount");
    lender.add("wealth", -a); borrower.add("wealth", a); borrower.add("debt", a);
    let n = s.f("nextLoan"); s.set("nextLoan", n + 1.0);
    s.get("loans").push(obj! {"id" => format!("loan-{}", num_to_string(n)), "lender" => lender.get("id"), "borrower" => borrower.get("id"), "estate" => c.get("estate"), "principal" => a, "interest" => c.get("interest"), "nextDue" => w.f("day") + 30.0, "missed" => 0, "status" => "active"});
    memory(w, "credit", &format!("{} existing coins lent against title", num_to_string(a)), &[lender.get("id"), borrower.get("id")]);
}
pub fn advance_credit(w: &V, day: f64) {
    let s = w.get("society");
    for loan in s.get("loans").items() {
        if !loan.is("status", "active") { continue; }
        let debtor = group(w, &loan.get("borrower"));
        let claims: Vec<V> = s.get("loans").items().into_iter().filter(|l| l.get("borrower").same(&loan.get("borrower")) && l.is("status", "active")).collect();
        let total: f64 = claims.iter().map(|l| l.f("principal")).sum();
        if total > debtor.f("debt") { let mut excess = total - debtor.f("debt"); for l in &claims { let q = min(excess, l.f("principal")); l.add("principal", -q); excess -= q; if !l.t("principal") { l.set("status", "paid"); } } }
        if !loan.is("status", "active") || day < loan.f("nextDue") { continue; }
        let interest = min(max(0.0, 1e9 - debtor.f("debt")), floor(loan.f("principal") * loan.f("interest") / 100.0));
        loan.add("principal", interest); debtor.add("debt", interest); s.get("ledger").add("interest", interest); loan.add("nextDue", 30.0);
        let due = max(1.0, floor(loan.f("principal") / 12.0)); let paid = min(due, debtor.f("wealth")); let creditor = group(w, &loan.get("lender"));
        debtor.add("wealth", -paid); creditor.add("wealth", paid); debtor.add("debt", -paid); loan.add("principal", -paid);
        loan.set("missed", if paid < due { loan.f("missed") + 1.0 } else { 0.0 });
        if !loan.t("principal") { loan.set("status", "paid"); }
        if loan.f("missed") >= 3.0 && !s.get("disputes").some(|d| d.get("loan").same(&loan.get("id")) && d.is("status", "open")) {
            let n = s.f("nextDispute"); s.set("nextDispute", n + 1.0);
            s.get("disputes").push(obj! {"id" => format!("dispute-{}", num_to_string(n)), "kind" => "debt", "loan" => loan.get("id"), "estate" => loan.get("estate"), "claimant" => loan.get("lender"), "respondent" => loan.get("borrower"), "amount" => loan.get("principal"), "status" => "open", "day" => day});
            memory(w, "institutionConflict", "Creditor invokes pledged title; household invokes protection against dispossession.", &[loan.get("lender"), loan.get("borrower")]);
            report_s(w, "politics", "Pledged land contested", "Three missed installments bring a private debt claim before the magistrate.", "significant");
        }
    }
}
pub fn resolve_debt(w: &V, dispute: &V, choice: &str) {
    let s = w.get("society");
    let loan = s.get("loans").find(|l| l.get("id").same(&dispute.get("loan"))); let debtor = group(w, &loan.get("borrower"));
    let t = s.get("tenures").find(|t| t.get("estate").same(&loan.get("estate")));
    if choice == "mediate" {
        let forgiven = floor(loan.f("principal") / 4.0); loan.add("principal", -forgiven); debtor.add("debt", -forgiven); loan.set("interest", 0); loan.set("missed", 0); dispute.set("status", "mediated");
    } else {
        let estate = w.get("estates").find(|e| e.get("id").same(&loan.get("estate"))); let creditor = group(w, &loan.get("lender"));
        let value = min(loan.f("principal"), estate.f("area") * 20.0);
        debtor.add("debt", -value); loan.add("principal", -value); t.set("owner", creditor.get("id")); estate.set("owner", creditor.get("cohort")); creditor.set("tenure", "owner");
        loan.set("status", if loan.t("principal") { "unsecured" } else { "paid" }); dispute.set("status", "foreclosed");
    }
    memory(w, "institutionConflict", &format!("Debt remedy {choice} changes private claims and land concentration."), &[loan.get("lender"), loan.get("borrower")]);
}
