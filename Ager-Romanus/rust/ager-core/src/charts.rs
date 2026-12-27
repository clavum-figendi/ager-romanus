use super::Fields;
use std::fmt::Write;

// At one decimal place .25 and .75 are the only exact binary ties.
// JS rounds ties away from zero, Rust to even.
fn tenth(out: &mut String, v: f64) {
    if v.fract() == 0.25 {
        write!(out, "{}.3", v as usize).unwrap();
    } else {
        write!(out, "{v:.1}").unwrap();
    }
}

pub(super) fn render(out: &mut String, f: &mut Fields, price: bool) {
    let mut values = [0.; 36];
    let mut n = 0;
    while !f.0.is_empty() && n < values.len() {
        values[n] = f.text().parse().unwrap_or(f64::NAN);
        n += 1;
    }
    let data = &values[..n];
    if price {
        if n < 2 {
            return;
        }
        let min = data.iter().copied().fold(f64::INFINITY, f64::min);
        let max = data.iter().copied().fold(1., f64::max);
        let range = (max - min).max(1.);
        let (lo, hi) = (min / 100., max / 100.);
        write!(out,r#"<figure class="chart-frame priced"><figcaption>Grain price, month by month</figcaption><svg class="chart" viewBox="0 0 680 100" preserveAspectRatio="none" role="img" aria-label="Grain price, lowest {lo}, highest {hi}"><polyline points=""#).unwrap();
        for (i, &v) in data.iter().enumerate() {
            if i > 0 {
                out.push(' ')
            }
            tenth(out, (i * 680) as f64 / (n - 1) as f64);
            out.push(',');
            tenth(out, 82. - (v - min) * 64. / range);
        }
        write!(out,r##"" fill="none" stroke="#77835b" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><span class="hi">{hi:.2}</span><span class="lo">{lo:.2}</span></figure>"##).unwrap();
    } else if n > 0 {
        write!(out,r##"<svg viewBox="0 0 288 74" role="img" aria-label="Wetness over eight days, from {} to {}">
 <rect y="5" width="288" height="26" fill="#4898bb29"/><rect y="40" width="288" height="28" fill="#d7873829"/>
 <path d="M0 31H288M0 40H288" stroke="#67472d70" stroke-dasharray="3,4"/>
 <polygon points="0,68 "##,data[0],data[n-1]).unwrap();
        let start = out.len();
        for (i, v) in data.iter().enumerate() {
            if i > 0 {
                out.push(' ')
            }
            write!(out, "{},{}", i * 36, 68. - v * 0.63).unwrap();
        }
        let end = out.len();
        out.push_str(
            r##" 288,68" fill="#3c85884d"/>
 <polyline points=""##,
        );
        out.extend_from_within(start..end);
        out.push_str("\" fill=\"none\" stroke=\"#195866\" stroke-width=\"2.6\"/>\n ");
        for (i, v) in data.iter().enumerate() {
            write!(
                out,
                r##"<circle cx="{}" cy="{}" r="3" stroke="#fff9db" fill="#154955"/>"##,
                i * 36,
                68. - v * 0.63
            )
            .unwrap();
        }
        out.push_str("</svg>");
    }
}
