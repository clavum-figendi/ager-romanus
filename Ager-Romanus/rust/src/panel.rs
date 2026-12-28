//! Multiplayer panel. The adapter supplies display strings escaped by the
//! game's prose formatter. No session credential or private city is passed.
#[path = "charts.rs"]
mod charts;
#[path = "trade_panel.rs"]
mod trade_panel;
use std::cell::RefCell;
use std::fmt::Write;
struct Fields<'a>(&'a [u8]);
impl<'a> Fields<'a> {
    fn text(&mut self) -> &'a str {
        let (size, data) = self.0.split_at(4);
        let n = u32::from_le_bytes(size.try_into().unwrap()) as usize;
        let (value, rest) = data.split_at(n);
        self.0 = rest;
        std::str::from_utf8(value).unwrap()
    }
    fn flag(&mut self) -> bool {
        self.text() == "1"
    }
    fn count(&mut self) -> usize {
        self.text().parse().unwrap()
    }
}
fn welcome(f: &mut Fields) -> String {
    let mode = f.text();
    let revision = f.text();
    let command = f.text();
    let rules = f.text();
    let scenario = f.text();
    let hash = f.text();
    let name = f.text();
    let file = f.flag();
    let saved = f.flag();
    let unsupported = matches!(mode, "contract" | "evidence");
    let instructions = match mode {
        "contract" => format!(
            r#"<p class="danger">Network contract revisions are unsupported. This campaign uses {revision} and remains available offline. For multiplayer, return to the title, choose Released contracts and Released calendar, and start a new campaign. This does not convert your current campaign; keep its save to continue offline.</p>"#
        ),
        "evidence" => format!(
            r#"<p class="danger">Network evidence profiles are unsupported. This campaign uses {revision} and remains available offline. For multiplayer, return to the title, choose Released calendar and start a new campaign. This does not convert your current campaign; keep its save to continue offline.</p>"#
        ),
        "builtin" => format!(
            r#"<p>Start the server from the operator archive and open its browser client over HTTP. Ordinary offline play needs none of this.</p><p class="fine-print">Server command: <code>{command}</code> (from a source checkout: <code>node src/server.js</code> with the same options)</p>"#
        ),
        _ => format!(
            r#"<p>This imported campaign uses custom content. Start a host with the same local packs and selected scenario using <code>--profile profile.json{rules}</code> or <code>--mod pack.rmod --scenario {scenario}{rules}</code>. Add --expanded for packs used in a campaign started in this version (or --immersive for one started in 1.8). Match the client rules and content hash: <code>{hash}</code>. Mixed rules are unsupported.</p>"#
        ),
    };
    let warning = if file {
        r#"<p class="danger">Network mode requires an HTTP-served client. Run npm start from the source package and open http://127.0.0.1:4173.</p>"#
    } else {
        ""
    };
    let disabled = if unsupported {
        r#"disabled title="This campaign cannot be shared: see above.""#
    } else if file {
        r#"disabled title="Open the game from a server first: see above.""#
    } else {
        ""
    };
    let reconnect = if saved {
        let lock = if file || unsupported { "disabled" } else { "" };
        format!(r#"<button data-action="network-reconnect" {lock}>Reconnect this tab</button>"#)
    } else {
        String::new()
    };
    format!(
        r#"<p class="intro">Two towns, one clock. Optional multiplayer for a trusted local network.</p>{instructions}<details><summary>Connection &amp; security details</summary><p>Do not expose this prototype to the public Internet. Keep it on a trusted LAN; allow only the client’s exact HTTP origin with --origin.</p><p>Each browser keeps its own generated session in session storage. Tokens are never displayed or put in URLs. A closed/lost session may lose its slot; this prototype has no account recovery.</p><p>A city-only save or world package cannot restore a shared regional campaign. To resume multiplayer, the operator uses <code>--load region.json</code> with a full regional snapshot and no content overrides. Keep snapshots private: they contain every administration’s private data. A fresh host starts new towns; your single-player city stays on this device.</p></details>{warning}<div class="policy net-field"><label for="network-url">Server</label><input id="network-url" type="url" value="http://127.0.0.1:4174" autocomplete="off"></div><div class="policy net-field"><label for="network-name">Administration name</label><input id="network-name" value="{name}" maxlength="40" autocomplete="off"></div><div class="button-row"><button data-action="network-connect" {disabled}>Join a free administration</button>{reconnect}</div><p id="network-status" class="network-status">Not connected. Two administrators must join before time advances.</p>"#
    )
}
fn connected(f: &mut Fields) -> String {
    let seat = f.count() + 1;
    let host = f.flag();
    let day = f.text();
    let paused = f.flag();
    let role = if host { "host" } else { "guest" };
    let clock = if paused { "paused" } else { "running" };
    let mut out = format!(
        r#"<p id="network-status" class="network-status">Connected · administration {seat} · {role} · shared day {day} · {clock}</p><p>Every town trades with the same four finite regional communities. Roads, strategic conditions, clock and contracts are shared; other administrations’ treasuries are private.</p><div class="button-row"><button data-action="network-refresh">Refresh</button><button data-action="network-disconnect">Disconnect to title</button>"#
    );
    if host {
        let action = if paused {
            "Resume shared clock"
        } else {
            "Pause shared clock"
        };
        write!(out,r#"<button data-action="network-clock">{action}</button><button data-action="network-advance">Advance 6 shared days</button><button data-action="network-save">Download server snapshot</button><button data-action="network-replay">Download private regional replay</button>"#).unwrap();
    }
    out.push_str(r#"</div><p class="fine-print">Host snapshots contain all administrations’ private data. Keep them private. Use a full regional snapshot to resume sessions, or a private regional replay to verify the authority ledger. City-only replays do not encode regional trade.</p>"#);
    let options = |on| {
        if on {
            ("on", "", "selected")
        } else {
            ("off", "selected", "")
        }
    };
    let (ration, closed, opened) = options(f.flag());
    let (conserve, ordinary, careful) = options(f.flag());
    write!(out,r#"<h3>Disconnected caretaker policy</h3><p class="small" id="routine-saved">Saved routine: rations {ration} · conservation {conserve}.</p><p class="fine-print">Saved standing settings apply only while detached; the city’s current policies stay as they are.</p><div class="two-col"><label>Grain policy <select id="routine-ration"><option value="false" {closed}>Keep ration closed</option><option value="true" {opened}>Open ration</option></select></label><label>Land policy <select id="routine-conserve"><option value="false" {ordinary}>Ordinary cultivation</option><option value="true" {careful}>Conserve land</option></select></label></div><button data-action="network-routine">Save standing routine</button>"#).unwrap();
    if host {
        let mut roads = String::new();
        for _ in 0..f.count() {
            let id = f.text();
            let a = f.text();
            let b = f.text();
            write!(
                roads,
                r#"<option value="{id}">Road {id}: {a} ↔ {b}</option>"#
            )
            .unwrap();
        }
        write!(out,r#"<h3>Shared route access</h3><div class="two-col"><label>Road <select id="network-route">{roads}</select></label><label>Close for days <input id="network-closed-days" type="number" min="0" max="360" value="0"></label><label>Season starts (day 0–359) <input id="network-season-start" type="number" min="0" max="359" value="0"></label><label>Season ends (day 0–359) <input id="network-season-end" type="number" min="0" max="359" value="359"></label></div><button data-action="network-route-policy">Apply shared access policy</button>"#).unwrap();
    }
    out.push_str("<h3>Offer goods to another town</h3>");
    let mut buyers = String::new();
    for _ in 0..f.count() {
        let id = f.count();
        let occupied = f.flag();
        let name = f.text();
        if occupied && id + 1 != seat {
            write!(buyers, r#"<option value="{id}">{name}</option>"#).unwrap();
        }
    }
    let mut goods = String::new();
    for _ in 0..f.count() {
        let id = f.text();
        let name = f.text();
        let selected = if id == "grain" { "selected" } else { "" };
        write!(goods, r#"<option value="{id}" {selected}>{name}</option>"#).unwrap();
    }
    if buyers.is_empty() {
        out.push_str(r#"<p class="empty">Waiting for a second administration to join.</p>"#);
    } else {
        write!(out,r#"<div class="two-col"><label>Buyer <select id="trade-buyer">{buyers}</select></label><label>Commodity <select id="trade-commodity">{goods}</select></label><label>Quantity <input id="trade-quantity" type="number" value="100" min="1" max="1000"></label><label>Unit price, hundredths of coin <input id="trade-price" type="number" value="100" min="1" max="10000"></label><label>Transit days <input id="trade-days" type="number" value="6" min="6" max="360"></label><label>Acceptance window, days <input id="trade-window" type="number" value="30" min="1" max="360"></label><label>Freight paid by <select id="trade-transport"><option value="seller">Seller</option><option value="buyer">Buyer</option></select></label></div><button class="primary" data-action="network-propose">Offer & reserve goods</button>"#).unwrap();
    }
    out.push_str(r#"<p class="fine-print">Proposing reserves actual public stock. The buyer pays into escrow on acceptance; delivery releases payment. Closures and seasonal windows can delay or reroute cargo. The named transport principal pays the quoted freight at dispatch. Expired or cancelled proposals return goods once.</p><h3>Shared contract book</h3>"#);
    let count = f.count();
    if count == 0 {
        out.push_str(r#"<p class="empty">No contracts yet.</p>"#);
    }
    for _ in 0..count {
        let id = f.text();
        let status = f.text();
        let quantity = f.text();
        let commodity = f.text();
        let seller = f.count() + 1;
        let buyer = f.count() + 1;
        let cost = f.text();
        let freight = if f.flag() {
            format!(" + {} freight ({})", f.text(), f.text())
        } else {
            String::new()
        };
        let delivery = if f.flag() {
            format!("arrival day {}", f.text())
        } else {
            format!("{} days transit", f.text())
        };
        let pending = status == "proposed";
        let accept = if pending && buyer == seat {
            format!(r#"<button data-network-accept="{id}">Accept & dispatch</button>"#)
        } else {
            String::new()
        };
        let cancel = if pending && (buyer == seat || seller == seat) {
            format!(r#"<button data-network-cancel="{id}">Cancel / decline</button>"#)
        } else {
            String::new()
        };
        write!(out,r#"<article class="petition"><div class="row"><strong>{id}</strong><span class="tag">{status}</span></div><p>{quantity} {commodity} · administration {seller} → {buyer} · {cost} coins{freight} · {delivery}</p><div class="button-row">{accept}{cancel}</div></article>"#).unwrap();
    }
    out
}
thread_local! {
 static INPUT:RefCell<Vec<u8>>=const{RefCell::new(Vec::new())};
 static HTML:RefCell<String>=const{RefCell::new(String::new())};
}
#[unsafe(no_mangle)]
pub fn fields(size: usize) -> *mut u8 {
    INPUT.with_borrow_mut(|b| {
        b.resize(size, 0);
        b.as_mut_ptr()
    })
}
#[unsafe(no_mangle)]
pub fn render(mode: u32, n: usize) -> *const u8 {
    INPUT.with_borrow(|b| {
        HTML.with_borrow_mut(|out| {
            let mut f = Fields(&b[..n]);
            if mode == 3 || mode == 4 {
                out.clear();
                charts::render(out, &mut f, mode == 3);
            } else if mode == 2 {
                out.clear();
                trade_panel::render(out, &mut f);
            } else {
                *out = if mode == 1 {
                    connected(&mut f)
                } else {
                    welcome(&mut f)
                };
            }
            out.as_ptr()
        })
    })
}
#[unsafe(no_mangle)]
pub fn html_size() -> usize {
    HTML.with_borrow(|s| s.len())
}
