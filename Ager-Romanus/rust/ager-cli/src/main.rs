//! `ager`: Linux host for the Rust simulation core.
use ager_core::json::{parse, stringify, stringify_pretty};
use ager_core::sim::{advance, command, create_world, export_replay, load_world, play_replay, save_world, state_hash, validate_world};
use ager_core::{obj, value::V, R};
use std::time::Instant;
use std::{env, fs, process};

const USAGE: &str = "ager — Ager Romanus simulation core (Rust)

USAGE:
  ager new [--seed N] [--scenario ID] [--rules living] [--days N] [--out save.json]
  ager run <save.json> [--days N] [--out save.json]
  ager cmd <save.json> '<command JSON>' [--out save.json]
  ager status <save.json>
  ager replay <replay.json>            verify a replay and print its final hash
  ager export-replay <save.json> [--out replay.json]
  ager conformance <dir>               check vectors written by `npm run conformance`
  ager dump <dir> <vector> <day>       print the canonical state of a vector at a day
  ager bench [--days N]
  ager play [save.json]                interactive text session (type `help`)";

fn arg(args: &[String], k: &str) -> Option<String> { args.iter().position(|a| a == k).and_then(|i| args.get(i + 1).cloned()) }
fn read(path: &str) -> R<String> { fs::read_to_string(path).map_err(|e| ager_core::Error(format!("{path}: {e}"))) }
fn write(path: &str, text: &str) -> R<()> { fs::write(path, text).map_err(|e| ager_core::Error(format!("{path}: {e}"))) }
fn options(args: &[String]) -> R<V> {
    let o = V::obj();
    for (flag, key) in [("--scenario", "scenario"), ("--rules", "rules"), ("--history", "historyMode"), ("--climate", "climate"), ("--contracts", "contractRevision"), ("--evidence", "evidenceProfile"), ("--population", "populationRevision"), ("--governance", "governanceRevision"), ("--economy", "economyRevision"), ("--chronicle", "chronicleRevision"), ("--hazard", "hazardRevision")] {
        if let Some(v) = arg(args, flag) { o.set(key, v); }
    }
    let campaign = ager_core::data::get("CAMPAIGN_CONTENT");
    if o.has("scenario") && !ager_core::content::default_content().get("scenarios").has(o.get("scenario").as_str()) { o.set("content", campaign); }
    Ok(o)
}
fn summary(w: &V) -> R<String> {
    Ok(format!("day {} · year {} · treasury {} · grain {} · population {} / housing {} · labor {} · price {} · hash {}", w.f("day"), (w.f("day") / 360.0).floor() + 1.0, w.f("treasury"), w.f("grain"), w.f("population"), w.f("housing"), w.f("labor"), w.f("price"), state_hash(w)?))
}
struct Vector { id: String, seed: V, options: V, content: V, journal: Vec<V>, checkpoints: Vec<(f64, String)> }
/// Journal entries as `[day, command, expected code]`; tours also carry rejected attempts.
fn steps(data: &V) -> Vec<V> {
    let attempts = data.get("attempts");
    if attempts.is_arr() { attempts.items() } else { data.get("journal").items().iter().map(|e| ager_core::arr![e.get("day"), e.get("command"), "ok"]).collect() }
}
fn vectors(dir: &str) -> R<Vec<Vector>> {
    let index = parse(&read(&format!("{dir}/index.json"))?)?;
    let mut out = Vec::new();
    for v in index.get("vectors").items() {
        let data = parse(&read(&format!("{dir}/{}.json", v.sv("id")))?)?;
        let content = parse(&read(&format!("{dir}/content/{}.json", data.sv("contentHash")))?)?;
        out.push(Vector { id: v.sv("id").to_string(), seed: data.get("seed"), options: data.get("options"), content, journal: steps(&data), checkpoints: data.get("checkpoints").items().iter().map(|c| (c.at(0).n(), c.at(1).s().to_string())).collect() });
    }
    Ok(out)
}
fn world_for(v: &Vector) -> R<V> { create_world(&v.seed, &v.options.merged(&obj! {"content" => v.content.clone()})) }
/// Replays a vector, calling `check(day, hash)` at every checkpoint; stops early when it returns false.
fn run_vector(v: &Vector, mut check: impl FnMut(&V, f64, &str) -> R<bool>) -> R<V> {
    let w = world_for(v)?; let mut j = 0;
    for (day, hash) in &v.checkpoints {
        while j < v.journal.len() && v.journal[j].at(0).n() < *day {
            let e = &v.journal[j]; let d = e.at(0).n(); if d > w.f("day") { advance(&w, d - w.f("day"), true)?; }
            let r = command(&w, &e.at(1))?; let code = if r.t("ok") { "ok".into() } else { r.sv("code") };
            if *code != *e.at(2).as_str() { return Err(ager_core::Error(format!("{}: day {d} attempt {j} {} → {} (expected {})", v.id, stringify(&e.at(1)), stringify(&r), e.at(2).as_str()))); }
            j += 1;
        }
        if *day > w.f("day") { advance(&w, day - w.f("day"), true)?; }
        if !check(&w, *day, hash)? { break; }
    }
    Ok(w)
}
fn conformance(dir: &str) -> R<bool> {
    let mut all = true;
    for v in vectors(dir)? {
        let t = Instant::now(); let mut failed = None; let mut n = 0;
        let run = run_vector(&v, |w, day, hash| { n += 1; let got = state_hash(w)?; if got != hash { failed = Some((day, hash.to_string(), got)); return Ok(false); } Ok(true) });
        match (run, failed) {
            (Ok(_), None) => println!("✓ {:<18} {} checkpoints, {} commands  {:>7.1} ms", v.id, n, v.journal.len(), t.elapsed().as_secs_f64() * 1e3),
            (Ok(_), Some((day, want, got))) => { all = false; println!("✗ {:<18} diverges by day {day}: expected {want}, got {got}", v.id); }
            (Err(e), _) => { all = false; println!("✗ {:<18} {e}", v.id); }
        }
    }
    Ok(all)
}
fn dump(dir: &str, id: &str, day: f64) -> R<()> {
    let v = vectors(dir)?.into_iter().find(|v| v.id == id).ok_or_else(|| ager_core::Error(format!("unknown vector {id}")))?;
    let w = world_for(&v)?; let mut j = 0;
    while j < v.journal.len() && v.journal[j].at(0).n() < day {
        let e = &v.journal[j]; let d = e.at(0).n(); if d > w.f("day") { advance(&w, d - w.f("day"), true)?; } command(&w, &e.at(1))?; j += 1;
    }
    if day > w.f("day") { advance(&w, day - w.f("day"), true)?; }
    println!("{}", ager_core::json::canonical(&w)?);
    Ok(())
}
fn bench(days: f64) -> R<()> {
    for (name, o) in [("classic", obj! {}), ("living", obj! {"rules" => "living", "contractRevision" => "contracts-v1"}),
        ("frontier-full", obj! {"scenario" => "cosa-218", "rules" => "living", "contractRevision" => "contracts-v1", "chronicleRevision" => "local-v1", "hazardRevision" => "spatial-v1", "content" => ager_core::data::get("CAMPAIGN_CONTENT")})] {
        let w = create_world(&V::from(240), &o)?; let t = Instant::now(); advance(&w, days, true)?;
        println!("{name:<14} {days} days  {:>8.1} ms  hash {}", t.elapsed().as_secs_f64() * 1e3, state_hash(&w)?);
    }
    Ok(())
}
fn play(path: Option<String>) -> R<()> {
    use std::io::{BufRead, Write};
    let w = match &path { Some(p) => load_world(&read(p)?)?, None => create_world(&V::from(240), &V::obj())? };
    println!("{}\n{}", "Ager Romanus — text session. Commands: help, status, advance N, cmd <JSON>, events, decisions, decide <id> <choice>, save <file>, quit", summary(&w)?);
    let stdin = std::io::stdin();
    loop {
        print!("> "); std::io::stdout().flush().ok();
        let mut line = String::new(); if stdin.lock().read_line(&mut line).unwrap_or(0) == 0 { break; }
        let line = line.trim(); let (head, rest) = line.split_once(' ').unwrap_or((line, ""));
        let r: R<()> = (|| {
            match head {
                "" => {}
                "help" => println!("status · advance N · cmd {{\"type\":\"build\",\"building\":\"well\",\"tile\":400}} · events · decisions · decide <id> <choice> · save <file> · quit"),
                "status" => println!("{}", summary(&w)?),
                "advance" => { advance(&w, rest.parse::<f64>().unwrap_or(1.0), true)?; println!("{}", summary(&w)?); }
                "cmd" => println!("{}", stringify(&command(&w, &parse(rest)?)?)),
                "events" => for e in w.get("events").items().iter().take(10) { println!("[day {}] {} — {}", e.f("day"), e.sv("title"), e.sv("text")); },
                "decisions" => for d in w.get("decisions").items() { println!("{} · {} · {}", d.sv("id"), d.sv("title"), d.get("choices").items().iter().map(|c| c.sv("id").to_string()).collect::<Vec<_>>().join(" / ")); },
                "decide" => { let (id, choice) = rest.split_once(' ').unwrap_or((rest, "")); println!("{}", stringify(&command(&w, &obj! {"type" => "decide", "id" => id, "choice" => choice})?)); }
                "save" => { write(rest, &save_world(&w)?)?; println!("saved {rest}"); }
                "quit" | "exit" => process::exit(0),
                _ => println!("unknown command; type help"),
            }
            Ok(())
        })();
        if let Err(e) = r { println!("error: {e}"); }
    }
    Ok(())
}
fn main() {
    let args: Vec<String> = env::args().skip(1).collect();
    let days = |d: f64| arg(&args, "--days").and_then(|s| s.parse().ok()).unwrap_or(d);
    let need = |i: usize| args.get(i).map(String::as_str).ok_or_else(|| ager_core::Error(format!("missing argument\n\n{USAGE}")));
    let out = |default: Option<&str>, text: String| -> R<()> { match arg(&args, "--out").or(default.map(String::from)) { Some(p) => write(&p, &text), None => { println!("{text}"); Ok(()) } } };
    let result: R<bool> = (|| {
        match args.first().map(String::as_str) {
            Some("new") => { let w = create_world(&V::from(arg(&args, "--seed").and_then(|s| s.parse::<f64>().ok()).unwrap_or(240.0)), &options(&args)?)?; advance(&w, days(0.0), true)?; eprintln!("{}", summary(&w)?); out(None, save_world(&w)?)?; }
            Some("run") => { let p = need(1)?; let w = load_world(&read(p)?)?; advance(&w, days(30.0), true)?; eprintln!("{}", summary(&w)?); out(Some(p), save_world(&w)?)?; }
            Some("cmd") => { let p = need(1)?; let w = load_world(&read(p)?)?; let r = command(&w, &parse(need(2)?)?)?; println!("{}", stringify(&r)); if r.t("ok") { out(Some(p), save_world(&w)?)?; } }
            Some("status") => { let w = load_world(&read(need(1)?)?)?; validate_world(&w)?; println!("{}", summary(&w)?); for d in w.get("decisions").items() { println!("pending: {} ({})", d.sv("title"), d.sv("id")); } }
            Some("replay") => { let t = Instant::now(); let w = play_replay(&read(need(1)?)?)?; println!("replay verified · {} · {:.1} ms", summary(&w)?, t.elapsed().as_secs_f64() * 1e3); }
            Some("export-replay") => { let w = load_world(&read(need(1)?)?)?; out(None, export_replay(&w)?)?; }
            Some("conformance") => return conformance(args.get(1).map_or("dist/conformance", String::as_str)),
            Some("dump") => dump(need(1)?, need(2)?, need(3)?.parse().unwrap_or(0.0))?,
            Some("bench") => bench(days(720.0))?,
            Some("play") => play(args.get(1).cloned())?,
            Some("pretty") => println!("{}", stringify_pretty(&parse(&read(need(1)?)?)?, 1)),
            _ => { println!("{USAGE}"); }
        }
        Ok(true)
    })();
    match result { Ok(true) => {}, Ok(false) => process::exit(1), Err(e) => { eprintln!("error: {e}"); process::exit(2); } }
}
