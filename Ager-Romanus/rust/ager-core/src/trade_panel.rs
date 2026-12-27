//! The public trade view receives observations only. Names and report text
//! have already passed through the same escaping as other game panels.
use super::Fields;
use std::fmt::Write;
struct Town<'a> {
    id: &'a str,
    name: &'a str,
    reports: [Option<(&'a str, &'a str)>; 2],
    actions: [&'a str; 4],
}
struct Leg<'a> {
    id: &'a str,
    from: &'a str,
    to: &'a str,
    kind: &'a str,
    days: usize,
    cost: usize,
    load: usize,
    open: bool,
}
struct Row<'a> {
    away: &'a str,
    kind: &'a str,
    days: [usize; 2],
    cost: usize,
    load: usize,
    ways: usize,
    open: bool,
}
fn grouped(n: usize) -> String {
    if n < 1000 {
        n.to_string()
    } else {
        format!("{},{:03}", grouped(n / 1000), n % 1000)
    }
}
fn table(out: &mut String, legs: &[Leg], labels: &[(String, &str, f64, f64)]) {
    // Keep first-seen order. Multiple ways add capacity but only the first
    // contributes its advertised time and tariff.
    let mut groups: Vec<(&str, Vec<&Leg>)> = Vec::new();
    for leg in legs {
        let name = leg.id.split(':').next().unwrap();
        if let Some((_, group)) = groups.iter_mut().find(|(id, _)| *id == name) {
            group.push(leg)
        } else {
            groups.push((name, vec![leg]))
        }
    }
    let mut rows: Vec<Row> = Vec::new();
    for (_, group) in groups {
        let away = group
            .iter()
            .flat_map(|x| [x.from, x.to])
            .find(|s| s.starts_with('n') || *s == "external")
            .unwrap_or("");
        let kind = group[0].kind;
        let row = if let Some(row) = rows.iter_mut().find(|r| r.away == away && r.kind == kind) {
            row
        } else {
            let mut row = Row {
                away,
                kind,
                days: [0; 2],
                cost: 0,
                load: 0,
                ways: 0,
                open: false,
            };
            for leg in &group {
                let outward = leg.id.contains("up-") || leg.id.contains(":out");
                row.days[outward as usize] += leg.days;
                if !outward {
                    row.cost += leg.cost
                }
            }
            rows.push(row);
            rows.last_mut().unwrap()
        };
        row.load += group.iter().map(|l| l.load).min().unwrap();
        row.ways += 1;
        row.open |= group.iter().all(|l| l.open);
    }
    out.push_str(r#"<details><summary>Routes · time, cost & capacity</summary><div class="table-scroll"><table><thead><tr><th>Route</th><th>By</th><th class="num">Days in / out</th><th class="num">Coins per 100</th><th class="num">Load</th><th>Now</th></tr></thead><tbody>"#);
    for r in rows {
        let label = labels
            .iter()
            .find(|p| p.0 == r.away)
            .map_or(r.away, |p| p.1);
        write!(out, "<tr><td>{label}</td><td>{}", r.kind).unwrap();
        if r.ways > 1 {
            write!(out, " · {} ways", r.ways).unwrap()
        }
        write!(out,r#"</td><td class="num">{} / {}</td><td class="num">{}</td><td class="num">{}</td><td>{}</td></tr>"#,r.days[0],r.days[1],r.cost,grouped(r.load),if r.open{"Open"}else{"Closed or out of season"}).unwrap()
    }
    out.push_str("</tbody></table></div></details>");
}
pub(super) fn render(out: &mut String, f: &mut Fields) {
    let mut labels = vec![
        ("city".to_string(), f.text(), 340., 210.),
        ("external".to_string(), "External market", 340., 35.),
    ];
    let gift = f.text();
    let purchase = f.text();
    let mut towns = Vec::new();
    for i in 0..f.count() {
        let id = f.text();
        let name = f.text();
        let (x, y) = [(85., 100.), (595., 100.), (85., 330.), (595., 330.)][i];
        labels.push((format!("n{id}"), name, x, y));
        labels.push((format!("port{id}"), "", (x + 340.) / 2., (y + 210.) / 2.));
        towns.push(Town {
            id,
            name,
            reports: std::array::from_fn(|_| f.flag().then(|| (f.text(), f.text()))),
            actions: std::array::from_fn(|_| f.text()),
        });
    }
    let legs: Vec<_> = (0..f.count())
        .map(|_| Leg {
            id: f.text(),
            from: f.text(),
            to: f.text(),
            kind: f.text(),
            days: f.count(),
            cost: f.count(),
            load: f.count(),
            open: f.flag(),
        })
        .collect();
    out.push_str(r##"<details><summary>All connections · external market and transfers</summary><svg class="region-map" viewBox="0 0 680 390" role="img" aria-label="Trade routes and their current state"><defs><marker id="trade-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6" fill="#756e51"/></marker></defs>"##);
    for l in &legs {
        if l.id.contains("up-") {
            continue;
        }
        let point = |id: &str| labels.iter().find(|p| p.0 == id);
        let (Some(a), Some(b)) = (point(l.from), point(l.to)) else {
            continue;
        };
        write!(out,r#"<path d="M{} {}L{} {}" fill="none" stroke="{}" stroke-width="2" {} marker-end="url(#trade-arrow)"/>"#,a.2,a.3,b.2,b.3,if l.kind=="road"{"#9b825b"}else{"#6b929b"},if l.open{""}else{"stroke-dasharray=\"5 4\""}).unwrap();
    }
    for (id, name, x, y) in &labels {
        let (size, color) = if id == "city" {
            (9, "#9a593d")
        } else {
            (5, "#66764e")
        };
        write!(out,r#"<circle cx="{x}" cy="{y}" r="{size}" fill="{color}"/><text x="{x}" y="{}" text-anchor="middle" font-size="12">{name}</text>"#,y-14.).unwrap()
    }
    out.push_str(r#"</svg></details><p class="fine-print">Dashed links are closed for now; directions, costs and capacity can differ."#);
    if towns.iter().any(|t| t.reports[0].is_none()) {
        out.push_str(
            " Ask by letter (Civic registers) for the stores of towns that have sent no report.",
        )
    }
    write!(
        out,
        r#"</p><h3>Buy, give and ask</h3>{gift}{purchase}<div class="neighbor-grid">"#
    )
    .unwrap();
    for t in towns {
        let (id, name) = (t.id, t.name);
        write!(out, r#"<section class="neighbor"><div><h3>{name}</h3>"#).unwrap();
        for (label, o) in ["Stores", "Price"].into_iter().zip(t.reports) {
            if let Some((report, source)) = o {
                write!(out, r#"<p class="small">{label}: {report} ({source})</p>"#).unwrap()
            }
        }
        write!(out,r#"<div class="buy-line"><input id="buy-{id}" type="number" min="1" max="10000" value="200" aria-label="Grain quantity from {name}"><button class="primary" data-import="{id}" {}>Purchase grain</button>"#,t.actions[0]).unwrap();
        for ((action, label), attr) in [
            ("gift", "Gift"),
            ("road", "Joint road"),
            ("aid", "Grain aid"),
        ]
        .iter()
        .zip(&t.actions[1..])
        {
            write!(out,r#"<button class="secondary" data-diplomacy="{action}" data-neighbor="{id}" {attr}>{label}</button>"#).unwrap();
        }
        out.push_str("</div></div></section>");
    }
    out.push_str("</div>");
    table(out, &legs, &labels);
    out.push_str("<h3>Goods in motion</h3>");
    let done = f.count();
    let moving = f.count();
    if moving == 0 {
        out.push_str(r#"<p class="empty">Nothing on the road or the water.</p>"#)
    } else {
        out.push_str(r#"<div class="table-scroll"><table><thead><tr><th>Cargo</th><th>Route</th><th>Next leg</th></tr></thead><tbody>"#);
        for _ in 0..moving {
            let (q, what, from, to) = (f.text(), f.text(), f.text(), f.text());
            let to = if to == "city" { "town store" } else { to };
            write!(
                out,
                "<tr><td>{q} {what}</td><td>{from}{}{to}</td><td>{}",
                if from.is_empty() { "" } else { " → " },
                f.text()
            )
            .unwrap();
            let reroutes = f.count();
            if reroutes > 0 {
                write!(out, " · {reroutes} reroutes").unwrap()
            }
            out.push_str("</td></tr>")
        }
        out.push_str("</tbody></table></div>");
    }
    out.push_str(r#"<p class="fine-print">"#);
    if done > 0 {
        write!(
            out,
            "{} earlier {} arrived. ",
            grouped(done),
            if done == 1 {
                "cargo has"
            } else {
                "cargoes have"
            }
        )
        .unwrap()
    }
    out.push_str("Cargo on the way is still physical stock; each leg is rechecked against routes, water and capacity, and arrival credits a store once.</p>");
}
