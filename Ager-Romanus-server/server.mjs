// src/server.js
import { createServer } from "node:http";
import { open as open2 } from "node:fs/promises";
import { constants } from "node:fs";

// node_modules/fflate/esm/index.mjs
import { createRequire } from "module";
var require2 = createRequire("/");
var _a;
var Worker;
var isMarkedAsUntransferable;
try {
  _a = require2("worker_threads"), Worker = _a.Worker, isMarkedAsUntransferable = _a.isMarkedAsUntransferable;
} catch (e) {
}
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]);
var fdeb = new u8([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start) {
  var b = new u16(31);
  for (var i = 0; i < 31; ++i) {
    b[i] = start += 1 << eb[i - 1];
  }
  var r = new i32(b[30]);
  for (var i = 1; i < 30; ++i) {
    for (var j = b[i]; j < b[i + 1]; ++j) {
      r[j] = j - b[i] << 5 | i;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = (function(cd, mb, r) {
  var s = cd.length;
  var i = 0;
  var l = new u16(mb);
  for (; i < s; ++i) {
    if (cd[i])
      ++l[cd[i] - 1];
  }
  var le = new u16(mb);
  for (i = 1; i < mb; ++i) {
    le[i] = le[i - 1] + l[i - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i = 0; i < s; ++i) {
      if (cd[i]) {
        var sv = i << 4 | cd[i];
        var r_1 = mb - cd[i];
        var v = le[cd[i] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i = 0; i < s; ++i) {
      if (cd[i]) {
        co[i] = rev[le[cd[i] - 1]++] >> 15 - cd[i];
      }
    }
  }
  return co;
});
var flt = new u8(288);
for (i = 0; i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144; i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256; i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280; i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0; i < 32; ++i)
  fdt[i] = 5;
var i;
var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
var max = function(a) {
  var m = a[0];
  for (var i = 1; i < a.length; ++i) {
    if (a[i] > m)
      m = a[i];
  }
  return m;
};
var bits = function(d, p, m) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
};
var bits16 = function(d, p) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
};
var shft = function(p) {
  return (p + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var ec = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "extra field too long",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data"
  // determined by unknown compression method
];
var err = function(ind, msg, nt) {
  var e = new Error(msg || ec[ind]);
  e.code = ind;
  if (Error.captureStackTrace)
    Error.captureStackTrace(e, err);
  if (!nt)
    throw e;
  return e;
};
var inflt = function(dat, st, buf, dict) {
  var sl = dat.length, dl = dict ? dict.length : 0;
  if (!sl || st.f && !st.l)
    return buf || new u8(0);
  var noBuf = !buf;
  var resize = noBuf || st.i != 2;
  var noSt = st.i;
  if (noBuf)
    buf = new u8(sl * 3);
  var cbuf = function(l2) {
    var bl = buf.length;
    if (l2 > bl) {
      var nbuf = new u8(Math.max(bl * 2, l2));
      nbuf.set(buf);
      buf = nbuf;
    }
  };
  var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
  var tbts = sl * 8;
  do {
    if (!lm) {
      final = bits(dat, pos, 1);
      var type = bits(dat, pos + 1, 3);
      pos += 3;
      if (!type) {
        var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
        if (t > sl) {
          if (noSt)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + l);
        buf.set(dat.subarray(s, t), bt);
        st.b = bt += l, st.p = pos = t * 8, st.f = final;
        continue;
      } else if (type == 1)
        lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
      else if (type == 2) {
        var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
        var tl = hLit + bits(dat, pos + 5, 31) + 1;
        pos += 14;
        var ldt = new u8(tl);
        var clt = new u8(19);
        for (var i = 0; i < hcLen; ++i) {
          clt[clim[i]] = bits(dat, pos + i * 3, 7);
        }
        pos += hcLen * 3;
        var clb = max(clt), clbmsk = (1 << clb) - 1;
        var clm = hMap(clt, clb, 1);
        for (var i = 0; i < tl; ) {
          var r = clm[bits(dat, pos, clbmsk)];
          pos += r & 15;
          var s = r >> 4;
          if (s < 16) {
            ldt[i++] = s;
          } else {
            var c3 = 0, n = 0;
            if (s == 16)
              n = 3 + bits(dat, pos, 3), pos += 2, c3 = ldt[i - 1];
            else if (s == 17)
              n = 3 + bits(dat, pos, 7), pos += 3;
            else if (s == 18)
              n = 11 + bits(dat, pos, 127), pos += 7;
            while (n--)
              ldt[i++] = c3;
          }
        }
        var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
        lbt = max(lt);
        dbt = max(dt);
        lm = hMap(lt, lbt, 1);
        dm = hMap(dt, dbt, 1);
      } else
        err(1);
      if (pos > tbts) {
        if (noSt)
          err(0);
        break;
      }
    }
    if (resize)
      cbuf(bt + 131072);
    var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
    var lpos = pos;
    for (; ; lpos = pos) {
      var c3 = lm[bits16(dat, pos) & lms], sym = c3 >> 4;
      pos += c3 & 15;
      if (pos > tbts) {
        if (noSt)
          err(0);
        break;
      }
      if (!c3)
        err(2);
      if (sym < 256)
        buf[bt++] = sym;
      else if (sym == 256) {
        lpos = pos, lm = null;
        break;
      } else {
        var add = sym - 254;
        if (sym > 264) {
          var i = sym - 257, b = fleb[i];
          add = bits(dat, pos, (1 << b) - 1) + fl[i];
          pos += b;
        }
        var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
        if (!d)
          err(3);
        pos += d & 15;
        var dt = fd[dsym];
        if (dsym > 3) {
          var b = fdeb[dsym];
          dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
        }
        if (pos > tbts) {
          if (noSt)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + 131072);
        var end = bt + add;
        if (bt < dt) {
          var shift2 = dl - dt, dend = Math.min(dt, end);
          if (shift2 + bt < 0)
            err(3);
          for (; bt < dend; ++bt)
            buf[bt] = dict[shift2 + bt];
        }
        for (; bt < end; ++bt)
          buf[bt] = buf[bt - dt];
      }
    }
    st.l = lm, st.p = lpos, st.b = bt, st.f = final;
    if (lm)
      final = 1, st.m = lbt, st.d = dm, st.n = dbt;
  } while (!final);
  return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
};
var et = /* @__PURE__ */ new u8(0);
var Inflate = /* @__PURE__ */ (function() {
  function Inflate2(opts, cb) {
    if (typeof opts == "function")
      cb = opts, opts = {};
    this.ondata = cb;
    var dict = opts && opts.dictionary && opts.dictionary.subarray(-32768);
    this.s = { i: 0, b: dict ? dict.length : 0 };
    this.o = new u8(32768);
    this.p = new u8(0);
    if (dict)
      this.o.set(dict);
  }
  Inflate2.prototype.e = function(c3) {
    if (!this.ondata)
      err(5);
    if (this.d)
      err(4);
    if (!this.p.length)
      this.p = c3;
    else if (c3.length) {
      var n = new u8(this.p.length + c3.length);
      n.set(this.p), n.set(c3, this.p.length), this.p = n;
    }
  };
  Inflate2.prototype.c = function(final) {
    this.s.i = +(this.d = final || false);
    var bts = this.s.b;
    var dt = inflt(this.p, this.s, this.o);
    this.ondata(slc(dt, bts, this.s.b), this.d);
    this.o = slc(dt, this.s.b - 32768), this.s.b = this.o.length;
    this.p = slc(this.p, this.s.p / 8 | 0), this.s.p &= 7;
  };
  Inflate2.prototype.push = function(chunk, final) {
    this.e(chunk), this.c(final);
  };
  return Inflate2;
})();
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {
}
var dutf8 = function(d) {
  for (var r = "", i = 0; ; ) {
    var c3 = d[i++];
    var eb = (c3 > 127) + (c3 > 223) + (c3 > 239);
    if (i + eb > d.length)
      return { s: r, r: slc(d, i - 1) };
    if (!eb)
      r += String.fromCharCode(c3);
    else if (eb == 3) {
      c3 = ((c3 & 15) << 18 | (d[i++] & 63) << 12 | (d[i++] & 63) << 6 | d[i++] & 63) - 65536, r += String.fromCharCode(55296 | c3 >> 10, 56320 | c3 & 1023);
    } else if (eb & 1)
      r += String.fromCharCode((c3 & 31) << 6 | d[i++] & 63);
    else
      r += String.fromCharCode((c3 & 15) << 12 | (d[i++] & 63) << 6 | d[i++] & 63);
  }
};
function strFromU8(dat, latin1) {
  if (latin1) {
    var r = "";
    for (var i = 0; i < dat.length; i += 16384)
      r += String.fromCharCode.apply(null, dat.subarray(i, i + 16384));
    return r;
  } else if (td) {
    return td.decode(dat);
  } else {
    var _a2 = dutf8(dat), s = _a2.s, r = _a2.r;
    if (r.length)
      err(8);
    return s;
  }
}

// src/kernel.js
function compareEvents(a, b) {
  return a.day - b.day || a.phase - b.phase || a.priority - b.priority || a.seq - b.seq;
}
function pushEvent(heap, event) {
  let i = heap.length;
  heap.push(event);
  while (i > 0) {
    const p = i - 1 >> 1;
    if (compareEvents(heap[p], event) <= 0) break;
    heap[i] = heap[p];
    i = p;
  }
  heap[i] = event;
}
function popEvent(heap) {
  if (!heap.length) return null;
  const first = heap[0], last = heap.pop();
  if (heap.length) {
    let i = 0;
    while (i * 2 + 1 < heap.length) {
      let c3 = i * 2 + 1;
      if (c3 + 1 < heap.length && compareEvents(heap[c3 + 1], heap[c3]) < 0) c3++;
      if (compareEvents(last, heap[c3]) <= 0) break;
      heap[i] = heap[c3];
      i = c3;
    }
    heap[i] = last;
  }
  return first;
}
function canonicalHash(value) {
  let a = 2166136261, b = 2246822519;
  const feed = (text4) => {
    for (let i = 0; i < text4.length; i++) {
      const c3 = text4.charCodeAt(i);
      a = Math.imul(a ^ c3, 16777619);
      b = Math.imul(b ^ c3, 3266489917);
    }
  };
  const put2 = (c3) => {
    a = Math.imul(a ^ c3, 16777619);
    b = Math.imul(b ^ c3, 3266489917);
  };
  const quoted = (text4) => {
    for (let i = 0; i < text4.length; i++) {
      const c3 = text4.charCodeAt(i);
      if (c3 < 32 || c3 > 126 || c3 === 34 || c3 === 92) return feed(JSON.stringify(text4));
    }
    put2(34);
    feed(text4);
    put2(34);
  };
  const walk = (v) => {
    if (v === null) return feed("null");
    switch (typeof v) {
      case "boolean":
        return feed(v ? "true" : "false");
      case "string":
        return quoted(v);
      case "number":
        if (!Number.isSafeInteger(v)) throw new Error("Authority numbers must be safe integers");
        return feed(String(v));
      case "object": {
        if (Array.isArray(v)) {
          put2(91);
          for (let i = 0; i < v.length; i++) {
            if (i) put2(44);
            walk(v[i]);
          }
          return put2(93);
        }
        const keys = Object.keys(v).sort();
        put2(123);
        for (let i = 0; i < keys.length; i++) {
          if (i) put2(44);
          quoted(keys[i]);
          put2(58);
          walk(v[keys[i]]);
        }
        return put2(125);
      }
      default:
        throw new Error("Unsupported state value");
    }
  };
  walk(value);
  return (a >>> 0).toString(16).padStart(8, "0") + (b >>> 0).toString(16).padStart(8, "0");
}
function keyedRandom(seed, ...keys) {
  const text4 = JSON.stringify([seed, ...keys]);
  let h = 2166136261;
  for (let i = 0; i < text4.length; i++) h = Math.imul(h ^ text4.charCodeAt(i), 16777619) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 2146121005);
  h ^= h >>> 15;
  h = Math.imul(h, 2221713035);
  h ^= h >>> 16;
  return h >>> 0;
}
var clamp = (x, min, max2) => Math.max(min, Math.min(max2, x));
var roll = (world, system, id2, limit) => keyedRandom(world.seed, system, id2) % limit;

// src/towns.js
var deepFreeze = (v) => {
  if (v && typeof v === "object") {
    Object.values(v).forEach(deepFreeze);
    Object.freeze(v);
  }
  return v;
};
var latin = "Latin colonial magistracy";
var TOWNS = deepFreeze({
  "cosa-218": {
    hazards: ["tempest"],
    eras: [{ start: 197, name: "The colony reinforced", blurb: "The war with Hannibal is won and Cosa is short of men. The senate has granted a thousand new colonists.", peoples: [["hostile", 25], ["tributary", 15]] }],
    harbour: { at: [11.29, 42.41], via: ["corsica", "tyrrhenian"] },
    peoples: [{ name: "Ligurians", from: "sea", strength: 30, stance: "hostile" }, { name: "Etruscans of the Albegna", from: 0, strength: 15, stance: "tributary", subject: true }],
    town: "Cosa",
    place: "cosa",
    atlas: "cosa-arx",
    founded: 273,
    start: 218,
    innerWater: "Lagoon",
    // The rival houses: the Sestii, whose amphorae stamped SES carried Cosa's wine (Manacorda); the others are invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [["Publius Sestius", "wine", "colonist"], ["Gaius Volusius", "grain", "colonist"], ["Lucius Titius", "wool", "colonist"], ["Gnaeus Fulcinius", "fish", "colonist"], ["Aulus Caesius", "amphorae", "colonist"], ["Titus Sulpicius", "oil", "colonist"]],
    name: "Cosa \xB7 Tyrrhenian headland",
    geography: "Cosa and Portus Cosanus \xB7 Etruria",
    office: "cosa-magistracy",
    officeName: latin,
    profile: "latin-colony",
    italy: true,
    coastal: true,
    navigation: "coastal",
    romeDays: 5,
    fever: 1,
    herds: [60, 20, 180],
    neighbors: ["Rusellae", "Vulci", "Graviscae", "Portus Cosanus"],
    climate: "dry",
    initial: { treasury: 3800, grain: 3500 },
    routes: [["road", 620, 6], ["road", 680, 8], ["road", 740, 10], ["sea", 1250, 7]],
    source: "https://www.cosaexcavations.org/welcome",
    authority: "Cosa Excavations",
    interpretation: "A Latin colony on the Tyrrhenian coast, with a hilltop town and coastal approach."
  },
  "fregellae-209": {
    hazards: ["quake", "flood"],
    eras: [{ start: 177, name: "Four thousand families", blurb: "Samnites and Paelignians have moved to Fregellae in their thousands, and their own towns complain at Rome that they cannot fill their levies.", peoples: [["friendly", 30], ["ally", 15], ["friendly", 20]] }],
    peoples: [{ name: "Samnites", from: 0, strength: 40, stance: "truce" }, { name: "Volsci", from: 1, strength: 15, stance: "ally", subject: true }, { name: "Hernici", from: 2, strength: 20, stance: "friendly" }],
    town: "Fregellae",
    place: "fregellae",
    atlas: "fregellae-plateau",
    founded: 328,
    start: 209,
    // The rival houses: Marcus Sextilius spoke for the eighteen loyal colonies in 209 (Livy 27.10.3); Lucius Papirius of Fregellae was an orator (Cicero, Brutus 170); Q. Numitorius Pullus opened the gates in 125.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [["Marcus Sextilius", "grain", "colonist"], ["Lucius Papirius", "wool", "colonist"], ["Quintus Numitorius", "wine", "colonist"], ["Gaius Vettius", "cloth", "colonist"], ["Publius Ovius", "iron", "native"], ["Titus Pontius", "wool", "native"]],
    name: "Fregellae \xB7 The Liris crossing",
    geography: "Fregellae and the Liris\u2013Sacco confluence \xB7 Latium",
    office: "fregellae-magistracy",
    officeName: latin,
    profile: "latin-colony",
    italy: true,
    coastal: false,
    navigation: "inland",
    romeDays: 4,
    fever: 0,
    herds: [40, 30, 160],
    neighbors: ["Aquinum", "Fabrateria Vetus", "Frusino", "Sora"],
    climate: "normal",
    initial: { treasury: 2850, grain: 4200 },
    routes: [["road", 620, 6], ["road", 680, 8], ["road", 740, 10], ["road", 800, 12]],
    source: "https://www.sifcultura.it/museo-archeologico-a-maiuri-di-ceprano/",
    authority: "Museo Archeologico A. Maiuri",
    interpretation: "A Latin colony established in 328 BCE on a plateau near the Liris\u2013Sacco confluence."
  },
  "alba-fucens-303": {
    hazards: ["quake"],
    eras: [{ start: 209, name: "The twelve colonies", blurb: "Ten years into the war with Hannibal, Alba is one of twelve Latin colonies that tell the consuls they have no more men or money to give.", peoples: [["friendly", 20], ["ally", 30], ["friendly", 25]] }, { start: 167, name: "A king in custody", blurb: "Macedon has fallen at Pydna. The senate sends King Perseus and his son to be held at Alba.", peoples: [["friendly", 15], ["ally", 30], ["ally", 25]] }, { start: 91, name: "The Italian war", blurb: "The allies have risen for the citizenship Rome refused them. The Marsi are in arms all round the lake, and Alba, a Latin colony in their midst, is about to be besieged (Livy, Periochae 72).", peoples: [["friendly", 15], ["hostile", 70], ["hostile", 40]] }],
    town: "Alba Fucens",
    place: "alba-fucens",
    atlas: "alba-heights",
    founded: 303,
    start: 303,
    // The broad water is the Fucine lake, drained only under Claudius (Suetonius, Claud. 20).
    openWater: "Lake Fucinus",
    // The rival houses: invented, with names of the central Apennines.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    // Poppaedius is the family of the Marsian leader in the Social War.
    houses: [["Gaius Vettius", "wool", "colonist"], ["Numerius Obellius", "grain", "colonist"], ["Titus Aufidius", "iron", "colonist"], ["Lucius Pacuvius", "fish", "colonist"], ["Sextus Herius", "wool", "native"], ["Quintus Poppaedius", "grain", "native"]],
    name: "Alba Fucens \xB7 Among the Aequi",
    geography: "Alba Fucens above the Fucine Lake \xB7 the Marsic frontier",
    office: "alba-magistracy",
    officeName: latin,
    profile: "latin-colony",
    italy: true,
    coastal: false,
    navigation: "inland",
    romeDays: 4,
    fever: 0,
    herds: [30, 70, 140],
    neighbors: ["Carsioli", "Marruvium", "Sora", "Roma"],
    climate: "wet",
    initial: { treasury: 2600, grain: 3800, timber: 600, stone: 300 },
    routes: [["road", 480, 8], ["road", 520, 7], ["road", 500, 9], ["road", 560, 6]],
    source: "https://www.perseus.tufts.edu/hopper/text?doc=Liv.+10.1",
    authority: "Livy 10.1",
    interpretation: "Six thousand colonists sent to a height among the Aequi in 303 BCE, beside the Fucine Lake.",
    map: { town: [27, 24], ops: [
      ["blob", "water", 50, 53, 19, 11, 0],
      ["blob", "water", 59, 42, 6, 5, 0],
      ["blob", "hill", 8, 6, 12, 8, 1],
      ["blob", "hill", 44, 8, 9, 6, 1],
      ["blob", "hill", 4, 40, 6, 14, 1],
      ["blob", "forest", 8, 4, 11, 6, 1],
      ["blob", "forest", 46, 6, 8, 4, 1],
      ["rect", "forest", 0, 0, 63, 2, 0],
      ["rect", "field", 30, 33, 46, 44, 0.9],
      ["rect", "field", 8, 30, 20, 38, 0.9],
      ["rect", "field", 50, 18, 62, 32, 0.8],
      ["hilltown", 9, 4, [[15, 18], [40, 20], [25, 37]], [6, 2, 3, 4], 1.4],
      // The town lies on a saddle between its three hills: San Pietro to the west, Pettorino to the north-east, San Nicola to the south.
      ["blob", "hill", 19, 19, 3.2, 2.6, 0.6],
      ["blob", "hill", 35, 16, 3.2, 2.6, 0.6],
      ["blob", "hill", 30, 32, 3, 2.2, 0.6],
      ["blob", "hill", 20, 18, 2.5, 2, 0],
      ["blob", "hill", 34, 17, 2.5, 2, 0],
      ["core", [-1, 0], [-7, -6, "hill"], [1, 0], [-1, 4], [3, 0]],
      ["put", 34, 17, "temple", "sacred", "hill"],
      ["lane", 0, 17, 15, 18],
      ["lane", 40, 20, 63, 26],
      ["lane", 25, 37, 31, 47],
      ["lane", 31, 47, 14, 50],
      ["lane", 31, 46, 35, 46],
      ["put", 35, 47, "landing"],
      ["farms", 32, 35, 5, 5],
      ["estates", 0, 18, 63, 50]
    ] },
    title: {
      region: "Marsic frontier \xB7 central Apennines",
      at: [13.411, 42.08],
      icon: "mountain",
      label: "right",
      tags: [["shield", "Hill colony"], ["sheep", "Upland flocks"], ["water", "Fucine Lake"]],
      blurb: "Six thousand settlers on a height among the Aequi, a thousand metres up. Long winters, flocks and a hostile frontier."
    },
    briefing: [["shield", "Hold the heights", "Alba stands among the Aequi, whom Rome has just defeated. Walls and a watch keep the frontier."], ["sheep", "Live off the uplands", "Flocks on the mountain pastures and grain round the lake shore feed the town through long winters."], ["road", "Keep the road open", "One road leads west to Rome over the passes. Snow and raiders can close it."]],
    landscape: { scenery: ["lake", "snow"], name: "Alba Fucens \xB7 Fucine basin", landform: "Apennine height \xB7 lake basin", waterLabel: "Fucine Lake", sanctuary: "Hilltop sanctuary", clusters: ["Hill farms", "Lake-shore fields", "Mountain pastures", "Pass farmsteads"], palette: { land: "#93a07a", roof: "#9c6145", water: "#6f98a3" }, caption: "Alba Fucens on its three hills above the Fucine Lake, with mountain pastures behind." },
    region: { bounds: [12.75, 41.65, 14.15, 42.5], rivers: [[[13.15, 42.17], [13.07, 42.11], [13, 42.05]]], riverNames: [["Tolenus", 13.06, 42.13]], seas: [], lakes: [["Lacus Fucinus", 13.535, 41.995, 0.08, 0.049]], peaks: [["Mons Velinus", 13.39, 42.15, 2], ["Mons Sirente", 13.57, 42.13, 1]] },
    lessons: { years: 4, goals: [["residents", 650], ["fed", 85], ["works", ["tower", "pasture"]], ["reserve", 2500]] },
    patron: "Gaius Junius",
    icon: "mountain",
    folk: "Aequi",
    peoples: [{ name: "Aequi", from: 0, strength: 45, stance: "hostile" }, { name: "Marsi", from: 1, strength: 35, stance: "friendly" }, { name: "Vestini", from: 2, strength: 25, stance: "friendly" }]
  },
  "paestum-273": {
    hazards: ["quake", "flood", "locusts"],
    eras: [{ start: 216, name: "After Cannae", blurb: "Hannibal has destroyed the army at Cannae and half the south has gone over to him. Paestum holds; before the battle it had sent the senate its golden bowls.", peoples: [["hostile", 45], ["tributary", 15]] }],
    harbour: { at: [15.005, 40.421], via: ["campania"] },
    town: "Paestum",
    place: "paestum",
    atlas: "paestum-plain",
    founded: 273,
    start: 273,
    // The rival houses: invented, with Oscan and Latin names.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [["Lucius Statius", "oil", "native"], ["Gaius Herennius", "wine", "native"], ["Marcus Calpurnius", "grain", "colonist"], ["Gnaeus Cocceius", "amphorae", "colonist"], ["Decimus Licinius", "oil", "colonist"], ["Sextus Flavius", "wine", "colonist"]],
    name: "Paestum \xB7 Poseidonia made Latin",
    geography: "Paestum on the Silarus plain \xB7 Lucania",
    office: "paestum-magistracy",
    officeName: latin,
    profile: "latin-colony",
    italy: true,
    coastal: true,
    navigation: "coastal",
    romeDays: 10,
    fever: 1,
    herds: [45, 30, 170],
    neighbors: ["Velia", "Volcei", "Nuceria", "Neapolis"],
    climate: "dry",
    initial: { treasury: 3600, grain: 4200, stone: 260 },
    routes: [["road", 600, 8], ["road", 560, 9], ["road", 640, 7], ["sea", 1300, 6]],
    source: "https://pleiades.stoa.org/places/442733",
    authority: "Pleiades \xB7 Poseidonia/Paestum",
    interpretation: "A Latin colony founded in 273 BCE in the Greek city of Poseidonia, whose Doric temples still stand.",
    map: { town: [30, 30], ops: [
      ["sea", "w", 7, 1.5, 9, 0],
      ["blob", "water", 12, 46, 5, 3, 0],
      ["river", "x", 47, -0.12, 1.5, 8, 2],
      ["blob", "forest", 58, 8, 8, 9, 1],
      ["rect", "forest", 56, 0, 63, 63, 0],
      ["blob", "hill", 59, 22, 4, 6, 1],
      ["rect", "field", 14, 4, 50, 18, 0.8],
      ["rect", "field", 40, 22, 54, 42, 0.8],
      ["rect", "field", 14, 50, 50, 60, 0.9],
      ["grid", [[16, 30], [44, 32], [30, 18], [30, 42]], [6, 2, 3, 7]],
      ["core", [0, 0], [2, -4], [-2, 0], [0, 4], [2, 2]],
      ["put", 28, 37, "temple", "sacred"],
      ["put", 28, 39, "temple", "sacred"],
      ["put", 31, 23, "temple", "sacred"],
      ["lane", 16, 30, 9, 31],
      ["lane", 44, 32, 63, 34],
      ["lane", 30, 18, 30, 0],
      ["lane", 30, 42, 26, 46],
      ["put", 8, 31, "landing"],
      ["farms", 18, 8, 9, 5],
      ["estates", 12, 0, 56, 63]
    ] },
    title: {
      region: "Lucania \xB7 Gulf of Poseidonia",
      at: [15.005, 40.421],
      icon: "temple",
      label: "left",
      tags: [["temple", "Greek temples"], ["people", "Greeks & Latins"], ["landing", "Coastal trade"]],
      blurb: "A Latin colony planted in an old Greek city. Doric temples, Greek neighbours and a marshy coastal plain."
    },
    briefing: [["temple", "Inherit a Greek city", "Poseidonia\u2019s great Doric temples still stand. Latin colonists now share the town with its Greek and Lucanian families."], ["landing", "Trade by sea", "The gulf links Paestum to Velia and Neapolis. Ships carry grain, oil and wine along the coast."], ["grain", "Drain and farm the plain", "The Silarus plain is fertile, but standing water near the shore breeds fever."]],
    landscape: { scenery: ["temples"], name: "Paestum \xB7 Silarus plain", landform: "Coastal plain \xB7 travertine shelf", waterLabel: "Gulf of Poseidonia", sanctuary: "Temple of Hera", clusters: ["Plain farms", "Shore pastures", "Terrace farms", "River farmsteads"], palette: { land: "#a9a575", roof: "#b06a4c", water: "#5e95a1" }, caption: "Paestum on its plain by the sea: the old Greek temples, a new Latin forum and farms to the hills." },
    region: { bounds: [14.45, 40.05, 15.75, 40.95], rivers: [[[15.32, 40.68], [15.18, 40.6], [15.06, 40.51], [14.98, 40.47]], [[15.25, 40.45], [15.12, 40.43], [15, 40.42]]], riverNames: [["Silarus", 15.14, 40.57], ["Capodifiume", 15.12, 40.42]], seas: [["Sinus Paestanus", 14.75, 40.4]], peaks: [["Mons Alburnus", 15.3, 40.52, 2], ["Mons Calpazio", 15.1, 40.37, 1]] },
    lessons: { years: 4, goals: [["residents", 650], ["fed", 85], ["works", ["harbor", "clinic"]], ["reserve", 3e3]] },
    patron: "Gnaeus Fulvius",
    icon: "temple",
    folk: "Greeks and Lucanians",
    peoples: [{ name: "Lucanians", from: 1, strength: 40, stance: "truce" }, { name: "Picentini", from: 2, strength: 15, stance: "tributary", subject: true }]
  },
  "placentia-218": {
    hazards: ["flood"],
    eras: [{ start: 190, name: "Six thousand families", blurb: "War and plague have emptied Placentia and Cremona. The senate enrols six thousand families to refill them, a year after the Boii surrendered.", peoples: [["truce", 25], ["truce", 35], ["friendly", 15], ["ally", 40]] }],
    town: "Placentia",
    place: "placentia",
    atlas: "placentia-padus",
    founded: 218,
    start: 218,
    // The broad water is the Po (Padus), on whose bank the colony stood (Polybius 3.40).
    openWater: "The Padus",
    // The rival houses: invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [["Marcus Atilius", "grain", "colonist"], ["Gaius Sempronius", "wool", "colonist"], ["Lucius Valerius", "grain", "colonist"], ["Publius Mucius", "cloth", "colonist"], ["Gnaeus Terentius", "wool", "colonist"], ["Aulus Plautius", "grain", "colonist"]],
    name: "Placentia \xB7 The Po frontier, 218 BCE",
    geography: "Placentia on the Padus by the Trebia \xB7 Cisalpine Gaul",
    office: "placentia-magistracy",
    officeName: latin,
    profile: "latin-colony",
    italy: true,
    coastal: false,
    navigation: "fluvial",
    romeDays: 17,
    fever: 1,
    herds: [70, 15, 160],
    neighbors: ["Cremona", "Clastidium", "Mutina", "Ariminum"],
    climate: "wet",
    initial: { treasury: 2400, grain: 3e3, timber: 500 },
    routes: [["road", 520, 4], ["road", 480, 5], ["road", 460, 9], ["river", 1400, 6]],
    source: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/3*.html",
    authority: "Polybius 3.40",
    interpretation: "Founded on the Po in 218 BCE with six thousand settlers, months before Hannibal crossed the Alps.",
    map: { town: [30, 30], ops: [
      ["river", "x", 7, 0.04, 2, 11, 3],
      ["river", "y", 9, 0.05, 2.5, 7, 2, 10],
      ["rect", "forest", 0, 10, 63, 13, 0.4],
      ["blob", "forest", 10, 50, 7, 6, 1],
      ["blob", "forest", 54, 52, 8, 6, 1],
      ["rect", "field", 14, 16, 62, 24, 0.9],
      ["rect", "field", 40, 36, 62, 50, 0.9],
      ["rect", "field", 14, 40, 34, 58, 0.9],
      ["blob", "hill", 40, 61, 14, 4, 1],
      ["grid", [[16, 30], [44, 28], [30, 14], [30, 42]], [4, 4, 4, 4]],
      ["core", [-1, 0], [1, -4], [1, 0], [-1, 4], [3, 2]],
      ["put", 21, 21, "tower"],
      ["put", 39, 21, "tower"],
      ["lane", 16, 30, 12, 30],
      ["lane", 44, 28, 63, 30],
      ["lane", 30, 42, 30, 63],
      ["lane", 30, 14, 30, 12],
      ["put", 31, 12, "landing"],
      ["farms", 18, 18, 8, 4],
      ["estates", 12, 14, 63, 60]
    ] },
    title: {
      region: "Cisalpine Gaul \xB7 river Padus",
      at: [9.698, 45.053],
      icon: "military",
      label: "right",
      tags: [["military", "Frontier at war"], ["landing", "River port"], ["grain", "Po plain"]],
      blurb: "Six thousand colonists on the Po, months before Hannibal comes over the Alps. The Boii are already in arms."
    },
    briefing: [["military", "Survive the first year", "The Boii have attacked the land commissioners. Hannibal is crossing the Alps, and the consul\u2019s army will fight beside the town."], ["landing", "Hold the river", "The Padus brings grain upstream when the roads are closed. Keep the landing working."], ["grain", "Clear the plain", "The plain is rich but wet and wooded. Every field cleared feeds the garrison."]],
    landscape: { scenery: ["camp"], name: "Placentia \xB7 Po plain", landform: "River plain \xB7 Trebia confluence", waterLabel: "Padus and Trebia", sanctuary: "Riverside shrine", clusters: ["Riverside farms", "Plain grainlands", "Woodland clearings", "Trebia meadows"], palette: { land: "#93a274", roof: "#a6644a", water: "#6d9aa6" }, caption: "Placentia on the Po plain where the Trebia comes in: a new grid of streets in cleared woodland." },
    region: { bounds: [9, 44.6, 10.5, 45.45], rivers: [[[9, 45.13], [9.4, 45.12], [9.7, 45.07], [10, 45.11], [10.5, 45]], [[9.45, 44.75], [9.55, 44.9], [9.63, 45.05]]], riverNames: [["Padus", 10.1, 45.1], ["Trebia", 9.52, 44.84]], seas: [], peaks: [["Appenninus", 9.55, 44.68, 2]] },
    lessons: { years: 3, goals: [["residents", 600], ["fed", 80], ["works", ["barracks", "clinic"]], ["reserve", 2e3]] },
    patron: "Gaius Lutatius",
    icon: "military",
    folk: "Boii and Insubres",
    peoples: [{ name: "Boii", from: 2, strength: 60, stance: "hostile" }, { name: "Insubres", from: 1, strength: 55, stance: "hostile" }, { name: "Anares", from: 1, strength: 15, stance: "friendly", subject: true }, { name: "Cenomani", from: 0, strength: 40, stance: "ally" }]
  },
  "brundisium-244": {
    hazards: ["tempest", "locusts"],
    eras: [{ start: 200, name: "The gate to the East", blurb: "Rome declares war on Philip of Macedon. The consul\u2019s army and fleet cross from Brundisium.", peoples: [["friendly", 20], ["truce", 25], ["tributary", 15]] }],
    harbour: { at: [17.943, 40.639], via: ["otranto"] },
    town: "Brundisium",
    place: "brundisium",
    atlas: "brundisium-harbour",
    founded: 244,
    start: 244,
    innerWater: "Harbour",
    // The rival houses: the Laenii of Brundisium were Cicero's hosts (Pro Plancio 97); the others are invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [["Marcus Laenius", "wine", "colonist"], ["Gaius Annaeus", "oil", "colonist"], ["Lucius Ennius", "amphorae", "native"], ["Publius Rufrius", "fish", "colonist"], ["Quintus Blattius", "salt", "native"], ["Gnaeus Plotius", "wine", "colonist"]],
    name: "Brundisium \xB7 Gateway to Greece",
    geography: "Brundisium and its double harbour \xB7 Calabria",
    office: "brundisium-magistracy",
    officeName: latin,
    profile: "latin-colony",
    italy: true,
    coastal: true,
    navigation: "coastal",
    romeDays: 18,
    fever: 0,
    herds: [40, 35, 190],
    neighbors: ["Tarentum", "Uria", "Lupiae", "Apollonia"],
    climate: "dry",
    initial: { treasury: 3400, grain: 3600, timber: 300 },
    routes: [["road", 640, 6], ["road", 560, 3], ["sea", 1e3, 4], ["sea", 1500, 5]],
    source: "https://pleiades.stoa.org/places/442509",
    authority: "Pleiades \xB7 Brundisium/Brentesion",
    interpretation: "A Latin colony founded in 244 BCE at the Adriatic harbour, the crossing to Greece and Illyria.",
    map: { town: [30, 30], ops: [
      ["sea", "e", 54, 1.5, 8, 0],
      ["blob", "water", 34, 18, 22, 2.6, 0],
      ["blob", "water", 34, 42, 22, 2.6, 0],
      ["blob", "water", 54, 30, 4, 10, 0],
      ["rect", "forest", 0, 0, 10, 63, 0.5],
      ["blob", "hill", 4, 56, 6, 5, 1],
      ["rect", "field", 10, 2, 50, 13, 0.8],
      ["rect", "field", 10, 48, 50, 61, 0.8],
      ["rect", "field", 10, 22, 18, 38, 0.9],
      ["grid", [[20, 30], [42, 30], [30, 24], [30, 36]], [5, 2, 3, 3]],
      ["core", [-1, 0], [1, -4], [1, 0], [-1, 4], [3, 2]],
      ["lane", 20, 30, 0, 30],
      ["lane", 6, 30, 6, 4],
      ["lane", 6, 30, 6, 58],
      ["lane", 42, 30, 42, 22],
      ["lane", 42, 30, 42, 38],
      ["put", 42, 21, "landing"],
      ["put", 42, 39, "landing"],
      ["farms", 14, 4, 10, 5],
      ["estates", 10, 0, 52, 63]
    ] },
    title: {
      region: "Calabria \xB7 Adriatic",
      at: [17.943, 40.639],
      icon: "harbor",
      label: "below-left",
      tags: [["harbor", "Double harbour"], ["amphora", "Greek trade"], ["military", "Fleet base"]],
      blurb: "The finest harbour of the Adriatic, Rome\u2019s crossing to Greece. Fleets, merchants and the end of the First Punic War."
    },
    briefing: [["harbor", "Run the harbour", "Two arms of the sea shelter ships on both sides of the town. Merchants come from Greece and Illyria."], ["military", "Serve the fleet", "Rome is finishing its long war with Carthage at sea. Ships put in for timber, grain and crews."], ["grain", "Farm a dry land", "Calabria is flat and dry. Keep a reserve when the rains fail."]],
    landscape: { scenery: ["harbour"], name: "Brundisium \xB7 Calabrian shore", landform: "Harbour peninsula \xB7 coastal plain", waterLabel: "Adriatic and the inner harbour", sanctuary: "Harbour shrine", clusters: ["Harbour farms", "Plain farms", "Coastal grainlands", "Inland farmsteads"], palette: { land: "#b0a777", roof: "#b36d4c", water: "#4f8fa4" }, caption: "Brundisium between the two arms of its harbour, looking out to the Adriatic." },
    region: { bounds: [17.2, 40.2, 18.6, 41], rivers: [], riverNames: [], seas: [["Mare Hadriaticum", 18.25, 40.8]], peaks: [] },
    lessons: { years: 4, goals: [["residents", 650], ["fed", 85], ["works", ["harbor", "shipyard"]], ["reserve", 3e3]] },
    patron: "Aulus Atilius",
    icon: "harbor",
    folk: "Messapians",
    peoples: [{ name: "Messapians", from: 1, strength: 25, stance: "friendly" }, { name: "Illyrians", from: "sea", strength: 35, stance: "hostile" }, { name: "Sallentini", from: 2, strength: 15, stance: "tributary", subject: true }]
  },
  "aquileia-181": {
    hazards: ["quake", "flood"],
    eras: [{ start: 169, name: "Fifteen hundred families", blurb: "The colony\u2019s envoys have told the senate that it is weak and unwalled among Istrians and Illyrians. Fifteen hundred families are enrolled to strengthen it.", peoples: [["tributary", 25], ["friendly", 30], ["friendly", 20], ["hostile", 40]] }],
    harbour: { at: [13.371, 45.77], via: ["histria"] },
    town: "Aquileia",
    place: "aquileia",
    atlas: "aquileia-lagoon",
    founded: 181,
    start: 181,
    innerWater: "Lagoon",
    // The rival houses: the Barbii are the commonest family on Aquileia's inscriptions; the others are invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    // The Caesernii, like the Barbii, are among the leading families on Aquileia's inscriptions.
    houses: [["Gaius Barbius", "wine", "colonist"], ["Lucius Statius", "iron", "colonist"], ["Quintus Etuvius", "salt", "colonist"], ["Publius Caesernius", "iron", "colonist"], ["Gaius Vibius", "wool", "colonist"], ["Titus Annius", "grain", "colonist"]],
    name: "Aquileia \xB7 The northern march",
    geography: "Aquileia on the Natiso by the lagoon \xB7 Venetia",
    office: "aquileia-magistracy",
    officeName: latin,
    profile: "latin-colony",
    italy: true,
    coastal: true,
    navigation: "fluvial",
    romeDays: 22,
    fever: 2,
    herds: [60, 25, 170],
    neighbors: ["Patavium", "Ateste", "Tergeste", "Altinum"],
    climate: "wet",
    initial: { treasury: 2200, grain: 3200, timber: 600 },
    routes: [["road", 520, 9], ["road", 480, 11], ["road", 420, 4], ["river", 1200, 6]],
    source: "https://www.perseus.tufts.edu/hopper/text?doc=Liv.+40.34",
    authority: "Livy 40.34",
    interpretation: "Three thousand Latin colonists sent in 181 BCE to the head of the Adriatic, against Gauls and Istrians.",
    map: { town: [28, 26], ops: [
      ["sea", "s", 55, 1.5, 7, 0],
      ["rect", "water", 0, 48, 63, 50, 0],
      ["river", "y", 42, 0.03, 1.5, 9, 2],
      ["blob", "water", 14, 51, 6, 2, 0],
      ["blob", "water", 50, 51, 8, 2, 0],
      ["blob", "hill", 20, 2, 18, 5, 1],
      ["blob", "hill", 54, 4, 12, 6, 1],
      ["blob", "forest", 6, 10, 7, 8, 1],
      ["blob", "forest", 56, 18, 7, 9, 1],
      ["rect", "field", 6, 22, 16, 44, 0.9],
      ["rect", "field", 46, 10, 62, 44, 0.8],
      ["rect", "field", 16, 38, 40, 46, 0.9],
      ["grid", [[14, 26], [41, 24], [28, 12], [28, 38]], [3, 4, 4, 3]],
      ["core", [1, 0], [-1, -4], [-1, 0], [1, 4], [3, 2]],
      ["put", 21, 19, "tower"],
      ["put", 35, 33, "tower"],
      ["lane", 14, 26, 0, 24],
      ["lane", 28, 12, 26, 0],
      ["lane", 28, 38, 28, 47],
      ["lane", 44, 24, 63, 22],
      ["lane", 41, 24, 41, 30],
      ["put", 42, 30, "landing"],
      ["farms", 18, 39, 7, 4],
      ["estates", 0, 20, 63, 47]
    ] },
    title: {
      region: "Venetia \xB7 head of the Adriatic",
      at: [13.371, 45.77],
      icon: "tower",
      label: "right",
      tags: [["tower", "Frontier colony"], ["water", "Lagoon & river"], ["shield", "Gauls & Istrians"]],
      blurb: "Three thousand settlers at the far edge of Italy. A river port in the lagoon, and Istrians and Alpine Gauls beyond."
    },
    briefing: [["tower", "Guard the march", "Gauls tried to settle here only two years ago, and the Istrians raid from the east. Towers and a drill ground keep the colony safe."], ["landing", "Use the river and lagoon", "The Natiso links the town to the lagoon and the sea. Grain comes by water."], ["people", "Grow or wither", "The colony is far from Rome and short of men. In 169 BCE it will ask for more settlers."]],
    landscape: { scenery: ["snow", "camp"], name: "Aquileia \xB7 lagoon plain", landform: "Alluvial plain \xB7 lagoon shore", waterLabel: "Natiso and the lagoon", sanctuary: "River shrine", clusters: ["Lagoon farms", "Natiso meadows", "Plain grainlands", "Foothill farmsteads"], palette: { land: "#8fa476", roof: "#a3644b", water: "#6a9aa0" }, caption: "Aquileia on its river above the lagoon, with the Alpine foothills to the north." },
    region: { bounds: [12.7, 45.3, 14.1, 46.2], rivers: [[[13.42, 46.15], [13.4, 45.95], [13.37, 45.77], [13.4, 45.66]], [[13.55, 46.1], [13.52, 45.9], [13.55, 45.72]]], riverNames: [["Natiso", 13.35, 45.9], ["Sontius", 13.6, 45.95]], seas: [["Mare Hadriaticum", 13.2, 45.5]], peaks: [["Alpes Iuliae", 13.6, 46.15, 2]] },
    lessons: { years: 4, goals: [["residents", 600], ["fed", 80], ["works", ["barracks", "clinic"]], ["reserve", 2e3]] },
    patron: "Lucius Manlius",
    icon: "tower",
    folk: "Istrians and Carni",
    peoples: [{ name: "Istri", from: 2, strength: 45, stance: "hostile" }, { name: "Carni", from: 0, strength: 30, stance: "friendly" }, { name: "Veneti of the lagoons", from: 1, strength: 20, stance: "friendly", subject: true, note: "The Veneti as a people are old allies of Rome. These are their fishing and salt villages inside the colony\u2019s bounds." }, { name: "Iapydes", from: 2, strength: 40, stance: "hostile" }]
  },
  "tarraco-218": {
    hazards: ["tempest"],
    eras: [{ start: 197, name: "Hither Spain", blurb: "Rome makes two provinces of Spain and sends a praetor to each. The tribes rise almost at once.", peoples: [["friendly", 30], ["hostile", 45], ["hostile", 35], ["ally", 20]] }],
    harbour: { at: [1.258, 41.117], via: ["iberus"] },
    town: "Tarraco",
    place: "tarraco",
    atlas: "tarraco-base",
    founded: 218,
    start: 218,
    // The rival houses: invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [["Lucius Cornelius", "wine", "colonist"], ["Gnaeus Fulvius", "oil", "colonist"], ["Marcus Porcius", "cloth", "colonist"], ["Quintus Fabius", "wine", "colonist"], ["Gaius Valerius", "grain", "colonist"], ["Publius Licinius", "iron", "colonist"]],
    name: "Tarraco \xB7 The Scipios\u2019 base",
    geography: "Tarraco above its anchorage \xB7 Hispania Citerior",
    office: "tarraco-prefecture",
    officeName: "Prefect of the garrison",
    profile: "appointed-commission",
    italy: false,
    coastal: true,
    navigation: "coastal",
    romeDays: 30,
    fever: 0,
    herds: [50, 50, 160],
    neighbors: ["Emporiae", "Ilerda", "Hibera", "Massalia"],
    climate: "dry",
    initial: { treasury: 3e3, grain: 4e3, timber: 400, stone: 200 },
    routes: [["sea", 1100, 5], ["road", 460, 6], ["road", 520, 5], ["sea", 1300, 9]],
    source: "https://www.perseus.tufts.edu/hopper/text?doc=Liv.+21.61",
    authority: "Livy 21.60\u201361",
    interpretation: "The army base of the Scipios from 218 BCE on an Iberian height above the sea, later Pliny\u2019s \u201Cwork of the Scipios\u201D.",
    map: { town: [32, 26], ops: [
      ["sea", "s", 46, 2, 8, 0.1],
      ["river", "y", 9, 0.02, 1.5, 8, 2],
      ["blob", "hill", 56, 10, 9, 12, 1],
      ["blob", "forest", 56, 8, 7, 9, 1],
      ["blob", "hill", 4, 6, 6, 6, 1],
      ["rect", "forest", 14, 0, 50, 3, 0.5],
      ["rect", "field", 14, 6, 46, 14, 0.9],
      ["rect", "field", 14, 36, 50, 44, 0.9],
      ["rect", "field", 0, 20, 7, 44, 0.8],
      ["hilltown", 8, 3, [[18, 20], [46, 22], [34, 37]], [4, 2, 3, 4], 1.2],
      ["core", [1, 0], [-1, -4], [-1, 0], [1, 4], [3, 2]],
      ["put", 25, 20, "barracks"],
      ["put", 40, 32, "tower"],
      ["put", 24, 31, "tower"],
      ["lane", 18, 20, 9, 22],
      ["lane", 46, 22, 63, 24],
      ["lane", 34, 37, 37, 43],
      ["put", 37, 44, "landing"],
      ["put", 40, 44, "housing", "private"],
      ["put", 42, 44, "housing", "private"],
      ["put", 44, 43, "housing", "private"],
      ["farms", 18, 37, 9, 4],
      ["estates", 0, 4, 63, 45]
    ] },
    title: {
      region: "Hispania \xB7 Cessetanian coast",
      at: [1.258, 41.117],
      icon: "military",
      label: "right",
      inset: true,
      tags: [["military", "Army base"], ["amphora", "Supply by sea"], ["people", "Iberian neighbours"]],
      blurb: "The Scipios\u2019 base on an Iberian height above the sea. Feed the legions in Spain while Hannibal ravages Italy."
    },
    briefing: [["military", "Supply the legions", "Gnaeus and Publius Scipio fight Carthage in Spain. Their winter quarters, arsenal and grain depot are yours to run."], ["amphora", "Live by the sea", "Supplies come from Italy and Massalia by sea, and Carthaginian fleets are about."], ["people", "Keep the Iberians friendly", "The Cessetani and their neighbours can be allies or enemies. Pay fairly and they bring grain."]],
    landscape: { scenery: ["camp", "harbour"], name: "Tarraco \xB7 Cessetanian coast", landform: "Coastal height \xB7 river mouth", waterLabel: "Mare Balearicum", sanctuary: "Garrison altar", clusters: ["Iberian farmsteads", "Coastal grainlands", "Slope farms", "River farms"], palette: { land: "#b4a678", roof: "#ae6a47", water: "#4f8ea8" }, caption: "Tarraco on its height above the anchorage: an Iberian town, a Roman camp and the road along the coast." },
    region: { bounds: [0.5, 40.7, 2, 41.6], rivers: [[[1.13, 41.45], [1.2, 41.3], [1.23, 41.12]], [[0.52, 41.2], [0.6, 41], [0.75, 40.8]]], riverNames: [["Tulcis", 1.18, 41.3], ["Iberus", 0.6, 40.95]], seas: [["Mare Balearicum", 1.4, 40.9]], peaks: [["Mons Pratensis", 1.02, 41.37, 1]] },
    lessons: { years: 3, goals: [["residents", 550], ["fed", 85], ["works", ["harbor", "clinic"]], ["reserve", 3e3]] },
    patron: "Gnaeus Cornelius Scipio",
    icon: "military",
    folk: "Cessetani",
    treaty: true,
    peoples: [{ name: "Cessetani", from: 2, strength: 30, stance: "friendly", subject: true, note: "The people of Kese, the Iberian town beside which the Scipios made their base." }, { name: "Ilergetes", from: 1, strength: 50, stance: "hostile" }, { name: "Lacetani", from: 1, strength: 35, stance: "hostile" }, { name: "Greeks of Emporion", from: 0, strength: 20, stance: "ally" }]
  },
  "puteoli-194": {
    hazards: ["quake", "tempest", "locusts"],
    eras: [{ start: 105, name: "Little Delos", blurb: "Puteoli has become the great harbour of Italy. The duumvirs let a contract for a wall before the temple of Serapis; the Cimbri are loose in Gaul." }],
    harbour: { at: [14.122, 40.826], via: ["campania"] },
    town: "Puteoli",
    place: "puteoli",
    atlas: "puteoli-bay",
    founded: 194,
    start: 194,
    // The rival houses: the Granii, merchants of Puteoli (Plutarch, Sulla 37), and the banker Vestorius (Cicero, Att. 4.6); Calpurnius is invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    // Marcus Cluvius of Puteoli was a banker whose estate Cicero inherited (Fam. 13.56; Att. 13.46).
    houses: [["Gaius Granius", "wine", "colonist"], ["Gaius Vestorius", "cloth", "colonist"], ["Marcus Calpurnius", "oil", "colonist"], ["Marcus Cluvius", "amphorae", "colonist"], ["Lucius Lollius", "iron", "colonist"], ["Titus Annius", "salt", "colonist"]],
    name: "Puteoli \xB7 A citizen port on the bay",
    geography: "Puteoli on the Phlegraean shore \xB7 Campania",
    office: "duumvir",
    officeName: null,
    profile: "citizen-colony",
    italy: true,
    coastal: true,
    navigation: "coastal",
    romeDays: 7,
    fever: 0,
    herds: [30, 25, 200],
    neighbors: ["Cumae", "Neapolis", "Capua", "Liternum"],
    climate: "dry",
    initial: { treasury: 4200, grain: 2600, stone: 300 },
    routes: [["road", 520, 2], ["sea", 1200, 2], ["road", 600, 3], ["road", 440, 2]],
    source: "https://www.perseus.tufts.edu/hopper/text?doc=Liv.+34.45",
    authority: "Livy 34.45",
    interpretation: "A citizen colony of three hundred families founded in 194 BCE at the old Greek port of Dikaiarcheia.",
    map: { town: [30, 30], ops: [
      ["sea", "s", 42, 2.5, 9, -0.08],
      ["blob", "water", 6, 30, 4, 3, 0],
      ["blob", "water", 12, 40, 4, 2, 0],
      ["blob", "hill", 46, 14, 7, 6, 1],
      ["blob", "hill", 14, 12, 6, 5, 1],
      ["blob", "hill", 58, 34, 6, 8, 1],
      ["blob", "forest", 14, 10, 5, 4, 1],
      ["rect", "forest", 0, 0, 63, 2, 0.4],
      ["rect", "field", 22, 4, 40, 14, 0.8],
      ["rect", "field", 0, 16, 10, 26, 0.9],
      ["rect", "field", 50, 20, 62, 28, 0.9],
      ["hilltown", 7, 2, [[18, 27], [43, 29], [30, 16]], [3, 2, 3, 3]],
      ["core", [-1, 0], [1, -4], [1, 0], [-1, 4], [3, 2]],
      ["lane", 18, 27, 0, 28],
      ["lane", 43, 29, 63, 26],
      ["lane", 30, 16, 30, 0],
      ["lane", 32, 36, 32, 40],
      ["put", 33, 40, "landing"],
      ["farms", 24, 5, 6, 5],
      ["estates", 0, 3, 63, 40]
    ] },
    title: {
      region: "Campania \xB7 Bay of Naples",
      at: [14.122, 40.826],
      icon: "amphora",
      label: "left",
      tags: [["amphora", "Port of trade"], ["people", "Roman citizens"], ["mountain", "Volcanic fields"]],
      blurb: "Three hundred Roman families at an old Greek port on the bay. Their votes count at Rome, and so does their trade."
    },
    briefing: [["amphora", "Make the port pay", "Ships from Greece, Africa and the East already call here. A quay and warehouses turn passing trade into revenue."], ["people", "Vote at Rome", "The colonists are Roman citizens. Each year the propertied travel to Rome for the elections."], ["grain", "Buy your bread", "The volcanic hills grow vines and little grain. Most food comes by sea."]],
    landscape: { scenery: ["harbour"], name: "Puteoli \xB7 Phlegraean shore", landform: "Volcanic headland \xB7 bay", waterLabel: "Bay of Puteoli", sanctuary: "Harbour temple", clusters: ["Crater farms", "Shore farms", "Lake-side farms", "Hill farmsteads"], palette: { land: "#a3a072", roof: "#b4704e", water: "#4d8ea6" }, caption: "Puteoli on its headland over the bay, with crater hills and vineyards behind." },
    region: { bounds: [13.75, 40.6, 14.65, 41.15], rivers: [[[14.25, 41.1], [14.12, 41.02], [14.03, 40.98]]], riverNames: [["Clanis", 14.15, 41.04]], seas: [["Sinus Cumanus", 14.15, 40.72]], lakes: [["Lacus Avernus", 14.075, 40.839, 0.012, 8e-3]], peaks: [["Vesuvius", 14.426, 40.821, 3], ["Gaurus", 14.09, 40.86, 1]] },
    lessons: { years: 4, goals: [["residents", 600], ["fed", 85], ["works", ["harbor", "warehouse"]], ["reserve", 4e3]] },
    patron: "Quintus Minucius Thermus",
    icon: "amphora",
    folk: "Campanians and Greeks",
    peoples: [{ name: "Greeks of Neapolis", from: 1, strength: 30, stance: "ally" }]
  },
  "carteia-171": {
    hazards: ["tempest", "locusts"],
    harbour: { at: [-5.41, 36.18], via: ["pillars"] },
    town: "Carteia",
    place: "carteia",
    atlas: "carteia-bay",
    founded: 171,
    start: 171,
    // The rival houses: invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [["Lucius Marcius", "fish", "colonist"], ["Gaius Antonius", "salt", "colonist"], ["Marcus Fabius", "wine", "colonist"], ["Quintus Curvius", "oil", "colonist"], ["Publius Mummius", "fish", "colonist"], ["Gaius Minius", "wool", "native"]],
    name: "Carteia \xB7 The soldiers\u2019 sons",
    geography: "Carteia on the bay under Calpe \xB7 Hispania Ulterior",
    office: "carteia-magistracy",
    officeName: "Latin colonial magistracy",
    profile: "latin-colony",
    italy: false,
    coastal: true,
    navigation: "coastal",
    romeDays: 40,
    fever: 0,
    herds: [45, 40, 170],
    neighbors: ["Gades", "Malaca", "Corduba", "Tingis"],
    climate: "dry",
    initial: { treasury: 2600, grain: 3e3, timber: 300 },
    routes: [["sea", 900, 4], ["road", 700, 5], ["road", 1100, 8], ["sea", 500, 2]],
    source: "https://www.perseus.tufts.edu/hopper/text?doc=Liv.+43.3",
    authority: "Livy 43.3",
    interpretation: "In 171 BCE over four thousand sons of Roman soldiers and Spanish women asked the senate for a town; it settled them at Carteia as a Latin colony, the first outside Italy, with the old inhabitants enrolled beside them.",
    map: { town: [30, 26], ops: [
      ["sea", "s", 44, 2.5, 7, 0.06],
      ["river", "y", 12, 0.03, 1.5, 9, 2, 0, 46],
      ["blob", "hill", 58, 44, 5, 9, 1],
      ["blob", "hill", 50, 8, 9, 6, 1],
      ["blob", "forest", 52, 10, 7, 5, 1],
      ["rect", "forest", 0, 0, 63, 2, 0.5],
      ["rect", "field", 18, 5, 44, 14, 0.9],
      ["rect", "field", 0, 20, 8, 40, 0.8],
      ["rect", "field", 42, 30, 54, 40, 0.8],
      ["hilltown", 7, 2, [[19, 26], [41, 26], [30, 37]], [4, 2, 3, 3], 1.3],
      ["core", [1, 0], [-1, -4], [-1, 0], [1, 4], [3, 2]],
      ["lane", 19, 26, 15, 26],
      ["lane", 41, 26, 63, 22],
      ["lane", 30, 37, 30, 42],
      ["put", 30, 42, "landing"],
      ["put", 33, 42, "fishery"],
      ["put", 36, 42, "housing", "private"],
      ["put", 26, 42, "housing", "private"],
      ["put", 24, 22, "tower"],
      ["farms", 20, 6, 8, 4],
      ["estates", 0, 4, 62, 40]
    ] },
    title: { region: "Hispania Ulterior \xB7 Strait of Gades", at: [-5.41, 36.18], icon: "fishery", label: "right", inset: true, tags: [["people", "Sons of soldiers"], ["fishery", "Tunny and fish sauce"], ["military", "Lusitanian raids"]], blurb: "Four thousand sons of Roman soldiers and Spanish mothers, given a town of their own on the strait. The first Latin colony beyond Italy." },
    briefing: [["people", "A town for the soldiers\u2019 sons", "Your colonists have Roman fathers and Spanish mothers and, until now, no city. The Punic-speaking townsfolk already here are enrolled beside them."], ["fishery", "Live off the strait", "Tunny run past the bay every spring. Boats, salt and vats turn them into the fish sauce the whole sea buys."], ["military", "Watch the north", "Lusitanian bands raid down into the valley of the Baetis. Rome\u2019s one praetor for both Spains is far away."]],
    landscape: { scenery: ["harbour"], name: "Carteia \xB7 Bay of Calpe", landform: "Bay shore \xB7 river mouth \xB7 the Rock", waterLabel: "Fretum Gaditanum", sanctuary: "Shrine of Hercules-Melqart", clusters: ["Bay farms", "River farms", "Marsh-edge farms", "Hill pastures"], palette: { land: "#b3a56f", roof: "#b06c48", water: "#4a8cab" }, caption: "Carteia on its low hill by the river mouth, the Rock of Calpe across the bay and Africa beyond the strait." },
    region: { bounds: [-6.4, 35.7, -4.3, 36.9], rivers: [[[-5.45, 36.5], [-5.44, 36.3], [-5.43, 36.18]], [[-5.9, 36.85], [-6, 36.7], [-6.2, 36.6]]], riverNames: [["Palmones", -5.5, 36.32]], seas: [["Fretum Gaditanum", -5.5, 35.95], ["Oceanus", -6.25, 36.2]], peaks: [["Calpe", -5.345, 36.14, 1], ["Abila", -5.3, 35.89, 1]] },
    lessons: { years: 4, goals: [["residents", 520], ["fed", 85], ["works", ["fishery", "garum"]], ["reserve", 2500]] },
    patron: "Lucius Canuleius",
    icon: "fishery",
    folk: "Turdetani and Punic townsfolk",
    peoples: [{ name: "Turdetani", from: 2, strength: 25, stance: "friendly" }, { name: "Lusitani", from: 1, strength: 50, stance: "hostile" }, { name: "Bastuli", from: 1, strength: 20, stance: "tributary", subject: true, note: "The coast about Calpe belongs to the Bastetani, whom some call Bastuli (Strabo 3.1.7)." }, { name: "Mauri", from: "sea", strength: 35, stance: "truce" }]
  },
  "narbo-118": {
    hazards: ["flood", "tempest"],
    eras: [{ start: 45, name: "Veterans of the Tenth", blurb: "Caesar refounds the colony with the veterans of his Tenth legion. It is the chief town of Roman Gaul.", peoples: [["ally", 30], ["ally", 40], ["ally", 20], ["truce", 30]] }],
    harbour: { at: [3, 43.18], via: ["lion"] },
    town: "Narbo Martius",
    place: "narbo",
    atlas: "narbo-lagoon",
    founded: 118,
    start: 118,
    innerWater: "Lagoon",
    // The rival houses: invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    houses: [["Gaius Licinius", "wine", "colonist"], ["Lucius Aponius", "salt", "colonist"], ["Quintus Pompeius", "wool", "colonist"], ["Marcus Fonteius", "wine", "colonist"], ["Publius Usulenus", "cloth", "colonist"], ["Sextus Pomponius", "grain", "colonist"]],
    name: "Narbo Martius \xB7 Rome\u2019s watchtower in Gaul",
    geography: "Narbo on the Atax and the Domitian road \xB7 Gallia Transalpina",
    office: "duumvir",
    officeName: null,
    profile: "citizen-colony",
    italy: false,
    coastal: true,
    navigation: "fluvial",
    romeDays: 30,
    fever: 1,
    herds: [60, 30, 180],
    neighbors: ["Massalia", "Tolosa", "Baeterrae", "Ruscino"],
    climate: "dry",
    initial: { treasury: 3800, grain: 3200, timber: 300, stone: 200 },
    routes: [["sea", 1200, 4], ["river", 800, 6], ["road", 500, 2], ["road", 520, 3]],
    source: "https://www.perseus.tufts.edu/hopper/text?doc=Cic.+Font.+13",
    authority: "Cicero, Pro Fonteio 13; Velleius 1.15.5",
    interpretation: "A colony of Roman citizens founded about 118 BCE beside a native town on the Atax, on the road Domitius had just built from Italy to Spain. Cicero calls it a watchtower and bulwark of the Roman people.",
    map: { town: [30, 30], ops: [
      ["river", "y", 44, -0.04, 2, 8, 3],
      ["sea", "s", 56, 2, 9, 0],
      ["blob", "water", 52, 48, 8, 5, 1],
      ["blob", "water", 14, 54, 9, 4, 1],
      ["blob", "hill", 6, 8, 7, 6, 1],
      ["blob", "forest", 8, 10, 5, 4, 1],
      ["blob", "hill", 58, 10, 6, 6, 1],
      ["rect", "field", 12, 4, 36, 14, 0.9],
      ["rect", "field", 4, 22, 14, 44, 0.9],
      ["rect", "field", 14, 42, 36, 50, 0.8],
      ["rect", "field", 50, 18, 62, 40, 0.8],
      ["grid", [[18, 30], [41, 30], [30, 18], [30, 41]], [4, 3, 4, 4]],
      ["core", [-1, 0], [1, -4], [1, 0], [-1, 4], [3, 2]],
      ["lane", 18, 30, 0, 32],
      ["lane", 41, 30, 44, 30],
      ["lane", 47, 30, 63, 28],
      ["lane", 30, 18, 30, 0],
      ["lane", 30, 41, 30, 46],
      ["put", 41, 31, "landing"],
      ["put", 46, 27, "housing", "private"],
      ["put", 21, 23, "tower"],
      ["farms", 14, 6, 8, 4],
      ["estates", 0, 2, 62, 50]
    ] },
    title: { region: "Gallia Transalpina \xB7 Atax mouth", at: [3, 43.18], icon: "amphora", label: "right", inset: true, tags: [["amphora", "Wine for Gaul"], ["route", "Road to Spain"], ["people", "Volcae neighbours"]], blurb: "Roman citizens planted on the new road from Italy to Spain, where the tin route from the Ocean meets the sea. Gaul is thirsty for Italian wine." },
    briefing: [["route", "Hold the road", "The Domitian road is being measured out as the colony is founded. Everything that goes by land between Italy and Spain passes your gate."], ["amphora", "Sell wine, buy tin", "Gallic chiefs pay extravagantly for wine. Tin from the Ocean comes down from Tolosa by the Atax and the portage."], ["people", "Mind the Volcae", "The Volcae Arecomici keep their own town beside yours and their truce with Rome. The Arverni were beaten only three years ago."]],
    landscape: { scenery: ["harbour"], name: "Narbo \xB7 Atax lagoons", landform: "River plain \xB7 lagoons behind the shore", waterLabel: "Lacus Rubresus", sanctuary: "Altar of Mars", clusters: ["Farms of the plain", "River meadows", "Lagoon-side farms", "Garrigue pastures"], palette: { land: "#a9a26e", roof: "#b4704a", water: "#5490a4" }, caption: "Narbo on the Atax, lagoons between the town and the open sea, the road to Spain running west." },
    region: { bounds: [2.2, 42.6, 4, 43.7], rivers: [[[2.3, 43.2], [2.7, 43.22], [3, 43.18], [3.1, 43.05]], [[3, 43.6], [3.2, 43.35], [3.3, 43.28]]], riverNames: [["Atax", 2.6, 43.24], ["Orbis", 3.15, 43.45]], seas: [["Sinus Gallicus", 3.5, 42.95]], lakes: [["Lacus Rubresus", 3.03, 43.08, 0.05, 0.04]], peaks: [["Mons Cebenna", 2.9, 43.62, 2]] },
    lessons: { years: 4, goals: [["residents", 620], ["fed", 85], ["works", ["warehouse", "winepress"]], ["reserve", 4e3]] },
    patron: "Lucius Licinius Crassus",
    icon: "amphora",
    folk: "Volcae and Italian traders",
    peoples: [{ name: "Volcae Arecomici", from: 2, strength: 35, stance: "truce" }, { name: "Volcae Tectosages", from: 1, strength: 55, stance: "friendly" }, { name: "Atacini", from: 3, strength: 20, stance: "friendly", subject: true, note: "The people of the Atax, in whose country the colony stands (Pomponius Mela 2.75)." }, { name: "Ruteni", from: 1, strength: 40, stance: "hostile" }]
  },
  "corinth-44": {
    hazards: ["quake", "tempest"],
    harbour: { at: [22.88, 37.91], via: ["gulf", "saronic"] },
    town: "Corinth",
    place: "corinth",
    atlas: "corinth-isthmus",
    founded: 44,
    start: 44,
    // The rival houses: the Babbii, a freedman family who gave Corinth its monuments (Cn. Babbius Philinus), and Antony's freedman Hipparchus, who settled there (Plutarch, Antony 67); Heius is invented.
    // The six leading houses: the first three stand for office, the rest sit in the council and wait their turn.
    // Strabo says Caesar settled Corinth mostly with freedmen (8.6.23).
    houses: [["Gnaeus Babbius", "oil", "freedman"], ["Marcus Antonius", "cloth", "freedman"], ["Gaius Heius", "wine", "freedman"], ["Lucius Castricius", "amphorae", "freedman"], ["Publius Caninius", "oil", "colonist"], ["Gaius Iulius", "cloth", "freedman"]],
    name: "Corinth \xB7 Caesar\u2019s colony on the Isthmus",
    geography: "Colonia Laus Iulia Corinthiensis \xB7 Achaia",
    office: "duumvir",
    officeName: null,
    profile: "citizen-colony",
    italy: false,
    coastal: true,
    navigation: "coastal",
    romeDays: 25,
    fever: 0,
    herds: [25, 45, 150],
    neighbors: ["Sicyon", "Argos", "Athens", "Patrae"],
    climate: "dry",
    initial: { treasury: 4500, grain: 2400, stone: 500 },
    routes: [["road", 300, 2], ["road", 620, 4], ["sea", 700, 3], ["sea", 1100, 5]],
    source: "https://www.perseus.tufts.edu/hopper/text?doc=Strab.+8.6.23",
    authority: "Strabo 8.6.23; Plutarch, Caesar 57",
    interpretation: "Corinth lay ruined for a century after Mummius sacked it in 146 BCE. Caesar refounded it in 44 as a Roman colony, settled largely with freedmen, between its two harbours on the Isthmus.",
    map: { town: [30, 28], ops: [
      ["sea", "n", 8, 2, 8, 0.05],
      ["blob", "water", 62, 34, 5, 12, 1],
      ["blob", "hill", 30, 52, 13, 8, 1],
      ["blob", "hill", 8, 40, 6, 7, 1],
      ["blob", "forest", 10, 44, 4, 4, 1],
      ["rect", "field", 6, 12, 22, 22, 0.9],
      ["rect", "field", 38, 12, 54, 24, 0.9],
      ["rect", "field", 42, 30, 54, 42, 0.8],
      ["rect", "field", 4, 26, 14, 34, 0.8],
      ["grid", [[18, 28], [41, 28], [30, 17], [30, 39]], [5, 3, 3, 5]],
      ["core", [1, 0], [-1, -4], [-1, 0], [1, 4], [3, 2]],
      ["lane", 30, 17, 30, 9],
      ["lane", 41, 28, 57, 30],
      ["lane", 18, 28, 0, 26],
      ["lane", 30, 39, 30, 45],
      ["put", 30, 8, "landing"],
      ["put", 33, 10, "housing", "private"],
      ["put", 57, 30, "landing"],
      ["put", 30, 46, "temple", "sacred"],
      ["put", 27, 12, "housing", "private"],
      ["farms", 8, 13, 6, 4],
      ["estates", 2, 10, 56, 44]
    ] },
    title: { region: "Achaia \xB7 the Isthmus", at: [22.88, 37.91], icon: "temple", label: "right", box: [236, 52, "Achaia"], tags: [["people", "Freedmen colonists"], ["amphora", "Two harbours"], ["temple", "Ruins of a great city"]], blurb: "A hundred years after Rome destroyed it, Caesar refounds Corinth with freedmen and veterans. Two seas meet at your door." },
    briefing: [["temple", "Build among ruins", "The old temple still stands over a field of rubble. The settlers dig the graves for bronzes to sell at Rome."], ["amphora", "Join two seas", "Lechaeum faces Italy and Cenchreae faces Asia. Cargoes cross the Isthmus rather than round the capes."], ["people", "Freedmen in the council", "Caesar let freedmen hold office here. Your colonists are ambitious, and the Greek cities around you remember who they are."]],
    landscape: { scenery: ["harbour", "temples"], name: "Corinth \xB7 the Isthmus", landform: "Coastal terrace \xB7 Acrocorinth behind", waterLabel: "Sinus Corinthiacus", sanctuary: "Temple of Apollo", clusters: ["Coastal plain farms", "Terrace farms", "Isthmus farms", "Mountain pastures"], palette: { land: "#b6a878", roof: "#b06a46", water: "#4b8fb0" }, caption: "Corinth on its terrace between the gulf and the rock of Acrocorinth, the Isthmus running east." },
    region: { bounds: [22.2, 37.5, 23.6, 38.3], rivers: [[[22.6, 37.75], [22.72, 37.9], [22.8, 37.97]]], riverNames: [["Asopus", 22.66, 37.86]], seas: [["Sinus Corinthiacus", 22.7, 38.12], ["Sinus Saronicus", 23.3, 37.75]], peaks: [["Acrocorinthus", 22.87, 37.89, 2], ["Geraneia", 23.1, 38.03, 2]] },
    lessons: { years: 4, goals: [["residents", 650], ["fed", 85], ["works", ["harbor", "emporium"]], ["reserve", 5e3]] },
    patron: "Gaius Julius Caesar",
    icon: "temple",
    folk: "Freedmen, veterans and Greeks",
    // Sicyon had held most of the Corinthian land and the Isthmian games since 146 (Strabo 8.6.23; Pausanias 2.2.2) and
    // loses both to the colony; Greeks who stayed on in the ruined territory farm it in hamlets (Cicero, Tusc. 3.53).
    peoples: [{ name: "Sicyonians", from: 0, strength: 20, stance: "friendly" }, { name: "Greeks of the Corinthia", from: 1, strength: 10, stance: "tributary", subject: true }]
  }
});
var eraOf = (options) => options.era && townOf(options.scenario)?.eras?.[options.era - 1] || null;
var townOf = (id2) => Object.hasOwn(TOWNS, id2) ? TOWNS[id2] : null;
var OSTIA_HOUSES = Object.freeze([["Publius Lucilius", "grain", "colonist"], ["Gaius Cartilius", "salt", "colonist"], ["Lucius Naevius", "fish", "colonist"], ["Aulus Caninius", "amphorae", "colonist"], ["Titus Maecius", "wine", "colonist"], ["Quintus Voconius", "grain", "colonist"]]);
var SCENARIO_HOUSES = Object.freeze({
  colony: OSTIA_HOUSES,
  harbor: OSTIA_HOUSES,
  "wartime-218": OSTIA_HOUSES,
  "generated-colony": Object.freeze([["Quintus Fabius", "grain", "colonist"], ["Lucius Junius", "wool", "colonist"], ["Publius Terentius", "wine", "colonist"], ["Gaius Arrius", "oil", "colonist"], ["Titus Rubrius", "iron", "colonist"], ["Aulus Furius", "cloth", "colonist"]])
});
var housesFor = (id2) => townOf(id2)?.houses ?? (Object.hasOwn(SCENARIO_HOUSES, id2) ? SCENARIO_HOUSES[id2] : []);
var SITE_ATLASES = Object.freeze(Object.fromEntries(Object.values(TOWNS).filter((t) => t.map).map((t) => [t.atlas, t.place])));

// src/frontier-maps.js
var SIZE = 64;
var ESTATE_REACH = 2;
var FRONTIER_ATLASES = Object.freeze({
  "cosa-arx": "cosa",
  "fregellae-plateau": "fregellae",
  "agyrium-height": "agyrium",
  ...SITE_ATLASES
});
var ATLAS_IDS = Object.freeze(["ostia-castrum", ...Object.keys(FRONTIER_ATLASES), "generated"]);
var placeOfAtlas = (id2) => id2 === "ostia-castrum" ? "ostia" : FRONTIER_ATLASES[id2] ?? null;
function canvas(w) {
  const tiles = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const id2 = y * SIZE + x;
    tiles.push({ id: id2, x, y, terrain: "grass", owner: "public", road: false, building: null, fertility: 75 + roll(w, "soil", id2, 25) });
  }
  w.map = { width: SIZE, height: SIZE, tiles };
  const at2 = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE ? tiles[y * SIZE + x] : null;
  const paint = (test, terrain) => {
    for (const t of tiles) if (test(t.x, t.y)) t.terrain = terrain;
  };
  const mark = (t) => {
    if (t && t.terrain !== "water") {
      t.road = true;
      t.owner = "public";
      if (t.terrain === "field" || t.terrain === "forest") t.terrain = "grass";
    }
  };
  const lane = (a, b) => {
    let [x, y] = a;
    const [ex, ey] = b, dx = Math.abs(ex - x), dy = Math.abs(ey - y), sx = x < ex ? 1 : -1, sy = y < ey ? 1 : -1;
    let error = dx - dy;
    mark(at2(x, y));
    while (x !== ex || y !== ey) {
      const e = 2 * error;
      if (e > -dy && x !== ex) {
        error -= dy;
        x += sx;
        mark(at2(x, y));
      }
      if (e < dx && y !== ey) {
        error += dx;
        y += sy;
        mark(at2(x, y));
      }
    }
  };
  const put2 = (x, y, type, owner = "public", terrain) => {
    const t = at2(x, y);
    t.owner = owner;
    t.road = false;
    t.terrain = terrain ?? (type === "farm" ? "field" : "grass");
    t.building = { type, progress: 100, level: 1, condition: 100 };
  };
  const estates = (test) => {
    const open3 = tiles.filter((t) => t.terrain === "field" && !t.building && !t.road && test(t.x, t.y));
    if (open3.length < 20) throw new Error("Map needs twenty estate parcels");
    for (let i = 0; i < 20; i++) {
      const t = open3[Math.floor((i + 0.5) * open3.length / 20)];
      t.owner = "private";
      t.estateId = i;
    }
    for (const e of tiles.filter((t) => t.estateId !== void 0)) for (let dy = -ESTATE_REACH; dy <= ESTATE_REACH; dy++) for (let dx = -ESTATE_REACH; dx <= ESTATE_REACH; dx++) {
      const t = at2(e.x + dx, e.y + dy);
      if (t && t.terrain === "field" && !t.building && !t.road) t.owner = "private";
    }
  };
  const wobble = (x, y, a, b) => Math.sin(x * a + y * b) + Math.sin(x * b * 1.7 - y * a * 1.3) * 0.5;
  return { tiles, at: at2, mark, paint, lane, put: put2, estates, wobble };
}
function hillTown(m, cx, cy, r, { gates, slope = 3, shape: shape5, stretch = 1 }) {
  m.paint((x, y) => {
    const d = Math.hypot((x - cx) / stretch, (y - cy) * 1.15) + m.wobble(x, y, 0.5, 0.7) * 0.8;
    return d >= r && d < r + slope;
  }, "hill");
  return grid(m, cx, cy, gates, shape5, true);
}
var PLAN = Object.freeze([3, 2, 4, 4]);
function grid(m, cx, cy, gates, [cols, rows, sx, sy] = PLAN, brow = false) {
  const hx = Math.floor(cols * sx / 2), hy = Math.floor(rows * sy / 2), clamp2 = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  for (const g of gates) m.lane([clamp2(g[0], cx - hx, cx + hx), clamp2(g[1], cy - hy, cy + hy)], g);
  const street = (x0, y0, x1, y1) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = m.at(x, y);
      if (!(brow && t?.terrain === "hill")) m.mark(t);
    }
  };
  for (let i = 0; i <= cols; i++) street(cx - hx + i * sx, cy - hy - 2, cx - hx + i * sx, cy + hy + 2);
  for (let j = 0; j <= rows; j++) street(cx - hx - 1, cy - hy + j * sy, cx + hx + 1, cy - hy + j * sy);
  return { cx, cy, hx, hy, sx, sy, cols, rows };
}
function core(m, { cx, cy, hx, hy, sx, sy, cols, rows }, { forum, temple, granary, market, well }) {
  m.put(cx + forum[0], cy + forum[1], "forum");
  m.put(cx + granary[0], cy + granary[1], "granary");
  m.put(cx + market[0], cy + market[1], "market");
  m.put(cx + well[0], cy + well[1], "well");
  m.put(cx + temple[0], cy + temple[1], "temple", "sacred", temple[2]);
  const free = (x, y) => {
    const t = m.at(cx + x, cy + y);
    return t && !t.building && !t.road && !["water", "hill"].includes(t.terrain);
  };
  const square = (x, y) => Math.max(Math.abs(x - forum[0]), Math.abs(y - forum[1])) <= 1;
  const linesX = Array.from({ length: cols + 1 }, (_, i) => i * sx - hx), linesY = Array.from({ length: rows + 1 }, (_, j) => j * sy - hy);
  const forge = linesY.slice(0, -1).flatMap((y) => linesX.slice(0, -1).map((x) => [x + (sx >> 1), y + (sy >> 1)])).find(([x, y]) => free(x, y) && !square(x, y));
  if (forge) m.put(cx + forge[0], cy + forge[1], "smithy");
  const fronts = [...new Set(linesY.flatMap((y) => [y - 1, y + 1]))].filter((y) => !linesY.includes(y)).sort((a, b) => a - b);
  for (const y of fronts) for (let x = 1 - hx; x < hx; x++) if (!linesX.includes(x) && free(x, y) && !square(x, y)) m.put(cx + x, cy + y, "housing", "private");
}
function cosa(w) {
  const m = canvas(w), { paint, wobble } = m, cx = 27, cy = 27;
  const shore = (x) => 50 + Math.round(3 * Math.sin(x / 7) + (x > 40 ? -(x - 40) * 0.35 : 0));
  paint((x, y) => y >= shore(x), "water");
  paint((x, y) => ((x - 49) / 8) ** 2 + ((y - 38) / 3.4) ** 2 <= 1, "water");
  paint((x, y) => x >= 46 && x <= 47 && y >= 40 && y < shore(x), "water");
  paint((x, y) => y < 5 + wobble(x, y, 0.3, 0.2) * 2 || x < 5 && y < 30, "forest");
  paint((x, y) => x >= 6 && x <= 18 && y >= 10 && y <= 24 && wobble(x, y, 0.9, 0.6) > -1.1, "field");
  paint((x, y) => x >= 40 && x <= 60 && y >= 11 && y <= 30 && !(((x - 49) / 8) ** 2 + ((y - 38) / 3.4) ** 2 <= 1), "field");
  paint((x, y) => x >= 8 && x <= 13 && y >= 38 && y <= 43, "hill");
  const plan = hillTown(m, cx, cy, 9, { gates: [[cx - 11, cy - 6], [cx + 12, cy - 4], [cx + 6, cy + 11]], shape: [4, 3, 3, 4] });
  paint((x, y) => Math.hypot(x - (cx - 5), y - (cy + 6)) < 2.3, "hill");
  core(m, plan, { forum: [3, -2], temple: [-5, 6, "hill"], granary: [1, -2], market: [3, 2], well: [-1, -2] });
  m.put(cx - 1, cy - 6, "temple", "sacred");
  m.lane([0, 45], [63, 41]);
  m.lane([cx + 6, cy + 11], [45, 41]);
  m.lane([cx - 11, cy - 6], [12, 17]);
  m.lane([cx + 12, cy - 4], [50, 20]);
  m.lane([38, 30], [38, 44]);
  m.put(45, 42, "landing");
  for (let i = 0; i < 6; i++) m.put(43 + i % 3 * 5, 14 + Math.floor(i / 3) * 6, "farm", "private");
  m.estates((x, y) => x >= 6 && x <= 18 || x >= 40 && y <= 30);
}
function fregellae(w) {
  const m = canvas(w), { paint, wobble } = m, cx = 26, cy = 24;
  const liris = (y) => 48 - Math.round(y * 0.2 + 2 * Math.sin(y / 6));
  paint((x, y) => x >= liris(y) && x <= liris(y) + 1, "water");
  const sacco = (x) => 50 + Math.round(2 * Math.sin(x / 9));
  paint((x, y) => x <= liris(y) && y >= sacco(x) && y <= sacco(x) + 1, "water");
  paint((x, y) => x > liris(y) + 6 && y < 26 + 3 * Math.sin(x / 6) || y < 6 + Math.sin(x / 4) && x < 20, "forest");
  paint((x, y) => y > 38 && y < sacco(x) - 1 && x < liris(y) - 1, "field");
  paint((x, y) => x > liris(y) + 2 && y > 30, "field");
  paint((x, y) => x >= 3 && x <= 9 && y >= 30 && y <= 35, "hill");
  const plan = hillTown(m, cx, cy, 9, { gates: [[cx - 12, cy - 8], [cx + 13, cy + 2], [cx - 2, cy + 12]], slope: 4, shape: [4, 3, 4, 4] });
  core(m, plan, { forum: [1, 0], temple: [-1, -4], granary: [-1, 0], market: [1, 4], well: [3, 0] });
  m.lane([0, 8], [cx - 12, cy - 8]);
  m.lane([cx + 13, cy + 2], [liris(cy + 2) - 1, cy + 2]);
  m.lane([liris(cy + 2) + 2, cy + 2], [63, cy - 2]);
  m.lane([cx - 2, cy + 12], [cx - 2, 47]);
  m.lane([cx - 2, 44], [liris(44) - 2, 44]);
  m.put(liris(cy + 2) - 1, cy + 3, "landing");
  for (let i = 0; i < 6; i++) m.put(8 + i % 3 * 8, 41 + Math.floor(i / 3) * 4, "farm", "private");
  m.estates(() => true);
}
function agyrium(w) {
  const m = canvas(w), { paint, wobble } = m, cx = 30, cy = 25;
  const river = (x) => 52 + Math.round(3 * Math.sin(x / 9));
  paint((x, y) => y >= river(x) && y <= river(x) + 1, "water");
  paint((x, y) => y > 36 && y < river(x) - 1, "field");
  paint((x, y) => y > river(x) + 2, "field");
  paint((x, y) => y < 6 + 2 * Math.sin(x / 5) || x > 55 + Math.sin(y / 4) * 2 && y < 30, "forest");
  paint((x, y) => x >= 4 && x <= 12 && y >= 6 && y <= 16 && wobble(x, y, 0.7, 0.5) > -0.6, "field");
  paint((x, y) => x >= 50 && x <= 55 && y >= 32 && y <= 36, "hill");
  const plan = hillTown(m, cx, cy, 9, { gates: [[cx - 13, cy + 4], [cx + 12, cy - 6], [cx + 2, cy + 12]], slope: 5 });
  core(m, plan, { forum: [-1, 0], temple: [1, -4], granary: [1, 0], market: [-1, 4], well: [3, 2] });
  m.lane([cx - 13, cy + 4], [0, 32]);
  m.lane([cx + 12, cy - 6], [63, 18]);
  m.lane([cx + 2, cy + 12], [cx + 2, river(cx + 2) - 1]);
  m.lane([4, 44], [60, 44]);
  for (let i = 0; i < 6; i++) m.put(10 + i % 3 * 18, 40 + Math.floor(i / 3) * 5, "farm", "private");
  m.estates(() => true);
}
function generated(w) {
  const m = canvas(w), { tiles, at: at2, paint, put: put2 } = m, r = (key, n, id2 = 0) => roll(w, "generated-" + key, id2, n);
  const coast = r("coast", 3);
  let edge = 5 + r("shore", 4);
  for (let i = 0; i < SIZE; i++) {
    edge = Math.max(3, Math.min(10, edge + r("shore-step", 3, i) - 1));
    for (let j = 0; j < edge; j++) {
      const t = coast === 1 ? at2(j, i) : coast === 2 ? at2(i, SIZE - 1 - j) : null;
      if (t) t.terrain = "water";
    }
  }
  let rx = 20 + r("river", 24);
  for (let y = 0; y < SIZE; y++) {
    rx = Math.max(6, Math.min(SIZE - 8, rx + r("meander", 3, y) - 1));
    for (const x of [rx, rx + 1]) at2(x, y).terrain = "water";
  }
  const blob = (key, terrain, count2, radius) => {
    for (let k = 0; k < count2; k++) {
      const bx = 6 + r(key + "-x", SIZE - 12, k), by = 6 + r(key + "-y", SIZE - 12, k), rad = radius + r(key + "-r", 3, k);
      paint((x, y) => at2(x, y).terrain !== "water" && (x - bx) ** 2 + (y - by) ** 2 <= rad * rad - r(key + "-edge", rad + 1, y * SIZE + x), terrain);
    }
  };
  blob("hill", "hill", 2, 4);
  blob("wood", "forest", 3, 4);
  paint((x, y) => at2(x, y).terrain === "grass" && (x < 2 || y < 2 || x > SIZE - 3 || y > SIZE - 3), "forest");
  const clear = (cx2, cy2) => {
    for (let y = cy2 - 8; y <= cy2 + 8; y++) for (let x = cx2 - 9; x <= cx2 + 9; x++) {
      const t = at2(x, y);
      if (!t || t.terrain === "water" || t.terrain === "hill") return false;
    }
    return true;
  };
  let site = null;
  for (let cy2 = 12; cy2 < SIZE - 12; cy2++) for (let cx2 = 12; cx2 < SIZE - 12; cx2++) {
    if (!clear(cx2, cy2)) continue;
    const gap = Math.abs(cx2 - 10 - rx) + r("site", 4, cy2 * SIZE + cx2);
    if (!site || gap < site[2]) site = [cx2, cy2, gap];
  }
  if (!site) {
    site = [32, 32];
    paint((x, y) => Math.abs(x - 32) <= 9 && Math.abs(y - 32) <= 8, "grass");
  }
  const [cx, cy] = site;
  paint((x, y) => Math.abs(x - cx) <= 9 && Math.abs(y - cy) <= 8, "grass");
  core(m, grid(m, cx, cy, [], [3 + r("cols", 2), 2 + r("rows", 2), 3 + r("sx", 2), 3 + r("sy", 2)]), { forum: [-1, 0], temple: [1, -4], granary: [1, 0], market: [-1, 4], well: [3, 2] });
  for (const [ex, ey] of [[cx, 2], [cx, SIZE - 3], [2, cy], [SIZE - 3, cy]]) if (at2(ex, ey).terrain !== "water") m.lane([cx, cy], [ex, ey]);
  paint((x, y) => {
    const t = at2(x, y), d = Math.abs(x - cx) + Math.abs(y - cy);
    return t.terrain === "grass" && !t.road && !t.building && d >= 12 && d <= 30 && r("field", 100, y * SIZE + x) < 72;
  }, "field");
  for (let i = 0; i < 6; i++) {
    const t = tiles.find((t2) => t2.terrain === "field" && !t2.road && !t2.building && r("farm", 40, t2.id) === i);
    if (t) put2(t.x, t.y, "farm", "private");
  }
  m.estates(() => true);
}
var SPECS = Object.fromEntries(Object.values(TOWNS).filter((t) => t.map).map((t) => [t.atlas, t.map]));
function siteMap(w, { town: [cx, cy], ops }) {
  const m = canvas(w), { paint, wobble } = m;
  let plan = null;
  const cover = (terrain, test) => paint((x, y) => test(x, y) && (terrain === "water" || m.at(x, y).terrain !== "water"), terrain);
  for (const [op, ...a] of ops) switch (op) {
    case "sea": {
      const [side, base2, amp, period, tilt] = a, edge = (v) => base2 + Math.round(amp * Math.sin(v / period) + tilt * (v - 32));
      cover("water", (x, y) => side === "s" ? y >= edge(x) : side === "n" ? y <= edge(x) : side === "e" ? x >= edge(y) : x <= edge(y));
      break;
    }
    case "river": {
      const [axis, base2, drift, amp, period, width, from = 0, to = SIZE - 1] = a, course = (v) => base2 + Math.round(drift * v + amp * Math.sin(v / period));
      cover("water", (x, y) => {
        const [along, across] = axis === "x" ? [x, y] : [y, x], c3 = course(along);
        return along >= from && along <= to && across >= c3 && across < c3 + width;
      });
      break;
    }
    case "blob": {
      const [terrain, bx, by, rx, ry, wob] = a;
      cover(terrain, (x, y) => ((x - bx) / rx) ** 2 + ((y - by) / ry) ** 2 + wob * 0.25 * wobble(x, y, 0.5, 0.7) <= 1);
      break;
    }
    case "rect": {
      const [terrain, x0, y0, x1, y1, wob] = a;
      cover(terrain, (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && (!wob || wobble(x, y, 0.9, 0.6) > -1.5 * wob));
      break;
    }
    case "hilltown":
      plan = hillTown(m, cx, cy, a[0], { slope: a[1], gates: a[2], shape: a[3], stretch: a[4] });
      break;
    case "grid":
      plan = grid(m, cx, cy, a[0], a[1]);
      break;
    case "core": {
      const [forum, temple, granary, market, well] = a;
      core(m, plan, { forum, temple, granary, market, well });
      break;
    }
    case "lane":
      m.lane([a[0], a[1]], [a[2], a[3]]);
      break;
    case "put":
      m.put(a[0], a[1], a[2], a[3] ?? "public", a[4]);
      break;
    case "farms":
      for (let i = 0; i < 6; i++) m.put(a[0] + i % 3 * a[2], a[1] + Math.floor(i / 3) * a[3], "farm", "private");
      break;
    case "estates":
      m.estates((x, y) => x >= a[0] && x <= a[2] && y >= a[1] && y <= a[3]);
      break;
    default:
      throw new Error("Unknown map operation");
  }
}
var MAKERS = { "cosa-arx": cosa, "fregellae-plateau": fregellae, "agyrium-height": agyrium, generated };
function makeFrontierMap(w, atlasId) {
  if (Object.hasOwn(SPECS, atlasId)) return siteMap(w, SPECS[atlasId]);
  const make = MAKERS[atlasId];
  if (!make) throw new Error("Unknown frontier atlas");
  make(w);
}

// src/built.js
var live = /* @__PURE__ */ new WeakMap();
var trackBuilt = (w, on) => {
  if (on) live.set(w.map, null);
  else live.delete(w.map);
};
var touchBuilt = (w) => {
  if (live.has(w.map)) live.set(w.map, null);
};
function builtTiles(w) {
  let list2 = live.get(w.map);
  if (!list2) {
    list2 = w.map.tiles.filter((t) => t.building);
    if (live.has(w.map)) live.set(w.map, list2);
  }
  return list2;
}
var functioning = (t) => t?.building?.progress === 100 && (t.building.condition ?? 100) >= 25;

// src/maritime.js
var WORKS_ROLES = Object.freeze(["harbor", "shipyard", "fishery", "tower", "barracks"]);
function worksCount(w, roleOf) {
  const out = { harbor: 0, shipyard: 0, fishery: 0, tower: 0, barracks: 0, landing: 0 }, tiles = w.map.tiles;
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    if (functioning(t)) {
      const r = roleOf(t.building.type);
      if (r in out) out[r]++;
    }
  }
  return out;
}
var harborCapacityBp = (n) => 1e4 + 3e3 * Math.min(2, n.harbor);
var hasWaterAccess = (n) => n.landing > 0 || n.harbor > 0;
var stormFactor = (n) => n.harbor ? 70 : 35;
var securityBonusBp = (n) => 600 * Math.min(3, n.tower);
var levyShareBp = (n) => 1e4 - 2e3 * Math.min(2, n.barracks);
var closureDays = (days, n) => Math.ceil(days * (100 - 25 * Math.min(2, n.tower)) / 100);
function monthlyWorks(w, n) {
  let repaired = 0, sold = 0;
  for (let i = 0; i < n.shipyard && w.timber >= 6; i++) {
    w.timber -= 6;
    for (const r of w.routes) if (r.type !== "road" && r.condition < 100) {
      r.condition = Math.min(100, r.condition + 10);
      repaired++;
    }
  }
  if (n.fishery) {
    sold = 24 * n.fishery;
    w.treasury += sold;
  }
  return { repaired, sold };
}

// src/transport-graph.js
var integer = (n, min, max2) => Number.isSafeInteger(n) && n >= min && n <= max2;
var identifier = (s) => typeof s === "string" && /^[a-zA-Z0-9_.:-]{1,80}$/.test(s) && !["__proto__", "constructor", "prototype"].includes(s);
var order = (a, b) => a < b ? -1 : a > b ? 1 : 0;
function validateGraph(graph) {
  if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges) || graph.nodes.length < 1 || graph.nodes.length > 4126 || graph.edges.length > 8192) throw new Error("Invalid transport graph bounds");
  const nodes = /* @__PURE__ */ new Set(), edges = /* @__PURE__ */ new Set();
  for (const n of graph.nodes) {
    if (!identifier(n.id) || nodes.has(n.id)) throw new Error("Invalid transport node");
    nodes.add(n.id);
  }
  for (const e of graph.edges) {
    if (!identifier(e.id) || edges.has(e.id) || !nodes.has(e.from) || !nodes.has(e.to) || e.from === e.to || !["road", "river", "sea"].includes(e.type) || !integer(e.days, 1, 360) || !integer(e.cost, 0, 1e6) || !integer(e.capacity, 1, 1e9) || typeof e.open !== "boolean" || !integer(e.security, 0, 1e4)) throw new Error("Invalid transport edge");
    for (const k of ["seasonStart", "seasonEnd"]) if (e[k] !== void 0 && !integer(e[k], 0, 359)) throw new Error("Invalid route season");
    for (const k of ["waterMin", "waterMax"]) if (e[k] !== void 0 && !integer(e[k], 0, 200)) throw new Error("Invalid navigability");
    if (e.waterMin !== void 0 && e.waterMax !== void 0 && e.waterMin > e.waterMax) throw new Error("Invalid water window");
    edges.add(e.id);
  }
  return true;
}
function edgeAvailable(edge, { day, quantity, waterLevel = 100, minSecurity = 0, allowedTypes = ["road", "river", "sea"] }, used = {}) {
  if (!edge.open || !allowedTypes.includes(edge.type) || edge.security < minSecurity || edge.capacity - (used[edge.id] || 0) < quantity) return false;
  const season2 = day % 360, start = edge.seasonStart ?? 0, end = edge.seasonEnd ?? 359;
  if (start <= end ? season2 < start || season2 > end : season2 < start && season2 > end) return false;
  return edge.type !== "river" || waterLevel >= (edge.waterMin ?? 0) && waterLevel <= (edge.waterMax ?? 200);
}
function connectedRoads(map, starts = null) {
  if (!map || !integer(map.width, 1, 128) || !integer(map.height, 1, 128) || !Array.isArray(map.tiles) || map.tiles.length !== map.width * map.height) throw new Error("Invalid urban map");
  const W = map.width, H = map.height, tiles = map.tiles;
  const neighbors = (id2) => {
    const x = id2 % W, y = (id2 - x) / W, out = [];
    if (x > 0) out.push(id2 - 1);
    if (x < W - 1) out.push(id2 + 1);
    if (y > 0) out.push(id2 - W);
    if (y < H - 1) out.push(id2 + W);
    return out;
  };
  const origins = starts || tiles.filter((t) => t.building?.type === "forum" || t.building?.role === "forum").flatMap((t) => [t.id, ...neighbors(t.id)]);
  const seen = new Uint8Array(tiles.length), reached = /* @__PURE__ */ new Set(), queue = [];
  for (const id2 of origins) if (integer(id2, 0, tiles.length - 1) && tiles[id2].road) queue.push(id2);
  for (let i = 0; i < queue.length; i++) {
    const id2 = queue[i];
    if (seen[id2]) continue;
    seen[id2] = 1;
    reached.add(id2);
    const x = id2 % W, y = (id2 - x) / W;
    if (x > 0 && !seen[id2 - 1] && tiles[id2 - 1].road) queue.push(id2 - 1);
    if (x < W - 1 && !seen[id2 + 1] && tiles[id2 + 1].road) queue.push(id2 + 1);
    if (y > 0 && !seen[id2 - W] && tiles[id2 - W].road) queue.push(id2 - W);
    if (y < H - 1 && !seen[id2 + W] && tiles[id2 + W].road) queue.push(id2 + W);
  }
  return reached;
}
function hasRoadAccess(map, tileId, reached = connectedRoads(map)) {
  const t = map.tiles[tileId];
  if (!t) return false;
  if (reached.has(tileId)) return true;
  const W = map.width;
  return t.x > 0 && reached.has(tileId - 1) || t.x < W - 1 && reached.has(tileId + 1) || t.y > 0 && reached.has(tileId - W) || t.y < map.height - 1 && reached.has(tileId + W);
}
function bucket(graph) {
  validateGraph(graph);
  const outgoing = new Map(graph.nodes.map((n) => [n.id, []]));
  for (const e of graph.edges) outgoing.get(e.from).push(e);
  for (const list2 of outgoing.values()) list2.sort((a, b) => order(a.id, b.id));
  return outgoing;
}
var indexed = /* @__PURE__ */ new WeakMap();
function indexGraph(graph) {
  indexed.set(graph, bucket(graph));
  return graph;
}
function planRoute(graph, from, to, options, used = {}) {
  const outgoing = indexed.get(graph) ?? bucket(graph), opts = { waterLevel: 100, minSecurity: 0, allowedTypes: ["road", "river", "sea"], ...options };
  if (!integer(opts.day, 0, 1e9) || !integer(opts.quantity, 1, 1e6) || !integer(opts.waterLevel, 0, 200) || !integer(opts.minSecurity, 0, 1e4) || !Array.isArray(opts.allowedTypes) || opts.allowedTypes.some((t) => !["road", "river", "sea"].includes(t)) || Object.values(used).some((n) => !integer(n, 0, 1e9))) throw new Error("Invalid route request");
  if (!outgoing.has(from) || !outgoing.has(to)) throw new Error("Unknown route endpoint");
  const queue = [{ node: from, nodes: [from], edges: [], legs: [], cost: 0, days: 0, risk: 0, key: "" }], seen = /* @__PURE__ */ new Set();
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost || a.days - b.days || order(a.key, b.key));
    const current = queue.shift();
    if (seen.has(current.node)) continue;
    if (current.node === to) {
      const { node, key, ...result } = current;
      return { ...result, from, to };
    }
    seen.add(current.node);
    for (const edge of outgoing.get(current.node)) {
      if (seen.has(edge.to) || !edgeAvailable(edge, opts, used)) continue;
      const cost = Math.ceil(opts.quantity * edge.cost / 100), days = current.days + edge.days;
      queue.push({ node: edge.to, nodes: [...current.nodes, edge.to], edges: [...current.edges, edge.id], legs: [...current.legs, { edge: edge.id, from: edge.from, to: edge.to, departOffset: current.days, arrivalOffset: days, cost }], cost: current.cost + cost, days, risk: Math.max(current.risk, 1e4 - edge.security), key: current.key + "|" + edge.id });
    }
  }
  return null;
}

// src/settlement-catalog.js
var SETTLEMENT_ROLES = Object.freeze(["cistern", "baths", "theatre", "tavern", "warehouse", "bakery", "monument", "necropolis", "annex", "shrine", "comitium", "basilica", "macellum", "curia", "wall", "emporium", "bridge"]);
var SETTLEMENT_VISUALS = Object.freeze([...SETTLEMENT_ROLES, "claypit", "pottery", "winepress", "oilpress", "weaver", "saltworks", "tannery", "armoury", "garum", "amphitheatre", "fountain", "arch", "aqueduct", "porticus", "school", "stabulum"]);
var TRADE_GOODS = Object.freeze(["clay", "tiles", "amphorae", "grapes", "olives", "wine", "oil", "cloth", "salt"]);
var COMMODITIES = Object.freeze({
  clay: ["Clay", "basket"],
  tiles: ["Roof tiles", "stack"],
  amphorae: ["Amphorae", "jar"],
  grapes: ["Grapes", "basket"],
  olives: ["Olives", "basket"],
  wine: ["Wine", "amphora"],
  oil: ["Olive oil", "amphora"],
  cloth: ["Woollen cloth", "bolt"],
  salt: ["Salt", "sack"]
});
var PRICES = Object.freeze({ clay: 1, tiles: 3, amphorae: 3, grapes: 2, olives: 2, wine: 6, oil: 6, cloth: 6, salt: 3 });
var PERENNIAL = Object.freeze({ grapes: 720, olives: 1440 });
var CROPS = Object.freeze({
  grapes: { name: "Vineyard", commodity: "grapes", harvestDay: 215, yield: 34 },
  olives: { name: "Olive grove", commodity: "olives", harvestDay: 275, yield: 30 }
});
var work = (name, role3, visual, cost, timber, stone, days, description, history, extra = {}) => ({ name, cost, timber, stone, days, description, history, placeable: true, role: role3, visual, ...extra });
var producer = (name, visual, cost, timber, stone, days, inputs, outputs, labor, description, history, extra = {}) => work(name, "producer", visual, cost, timber, stone, days, description, history, { production: { inputs, outputs, labor }, ...extra });
var BUILDINGS = Object.freeze({
  claypit: producer(
    "Clay pit",
    "claypit",
    60,
    6,
    0,
    8,
    {},
    { clay: 30 },
    6,
    "Digs 30 clay a month from the river or shore bank. Must stand next to water.",
    "Potters dug clay from alluvial beds; the Tiber valley and coastal lagoons supplied many workshops.",
    { adjacentTerrain: "water" }
  ),
  pottery: producer(
    "Potter\u2019s kiln",
    "pottery",
    140,
    20,
    25,
    18,
    { clay: 24, timber: 4 },
    { amphorae: 16, tiles: 8 },
    8,
    "Fires clay into 16 amphorae and 8 roof tiles a month, burning timber.",
    "Amphorae carried Italian wine and oil across the Mediterranean; kiln sites are among the best-dated Roman remains."
  ),
  winepress: producer(
    "Wine press",
    "winepress",
    150,
    30,
    20,
    18,
    { grapes: 40, amphorae: 12 },
    { wine: 36 },
    10,
    "Treads and presses the vintage: 40 grapes and 12 amphorae make 36 measures of wine.",
    "Cato describes press rooms, vats and jars on second-century estates (De agri cultura 18\u201326)."
  ),
  oilpress: producer(
    "Olive press",
    "oilpress",
    160,
    30,
    30,
    20,
    { olives: 40, amphorae: 12 },
    { oil: 30 },
    10,
    "Crushes olives in a trapetum and presses the paste: 40 olives and 12 amphorae make 30 measures of oil.",
    "Cato lists the trapetum, lever presses and settling jars of an olive yard (De agri cultura 3, 18\u201322, 64\u201369)."
  ),
  weaver: producer(
    "Weavers and fullers",
    "weaver",
    120,
    20,
    15,
    16,
    { wool: 20 },
    { cloth: 14 },
    8,
    "Spins, weaves and fulls 20 wool into 14 bolts of cloth a month.",
    "Spinning and weaving were household work; urban fullers finished cloth, as the fulleries of Pompeii show."
  ),
  saltworks: producer(
    "Salt pans",
    "saltworks",
    90,
    10,
    10,
    12,
    {},
    { salt: 20 },
    6,
    "Evaporates seawater into 20 sacks of salt a month. Coastal towns only, beside the water.",
    "The salt beds at the Tiber mouth were old and valuable; the Via Salaria carried salt inland.",
    { adjacentTerrain: "water" }
  ),
  cistern: work(
    "Cistern",
    "cistern",
    "cistern",
    110,
    6,
    30,
    14,
    "Stores rainwater: water for houses within 4 parcels, like a well.",
    "Cosa, on its waterless hill, relied on large rain-fed cisterns."
  ),
  bakery: work(
    "Mill-bakery",
    "bakery",
    "bakery",
    120,
    20,
    25,
    16,
    "Donkey mills and an oven: bread for houses within 6 parcels; elegant houses insist on it. Available from 171 BCE.",
    "Pliny says Rome had no professional bakers until the war with Perseus (171 BCE); before that bread was baked at home.",
    { fromYearBCE: 171 }
  ),
  tavern: work(
    "Tavern",
    "tavern",
    "tavern",
    90,
    16,
    10,
    12,
    "Serves wine and hot food to houses within 6 parcels. Uses 2 wine a month.",
    "Cauponae and popinae with counters and jars lined the streets of Roman towns."
  ),
  baths: work(
    "Public baths",
    "baths",
    "baths",
    420,
    60,
    90,
    45,
    "Bathing for houses within 6 parcels; everyone\u2019s health improves. Burns 3 timber a month. Available from 150 BCE.",
    "Bath suites with heated rooms appear in Italian towns in the second century BCE; Fregellae\u2019s are among the earliest known.",
    { fromYearBCE: 150, materials: { tiles: 30 } }
  ),
  theatre: work(
    "Theatre",
    "theatre",
    "theatre",
    600,
    90,
    160,
    60,
    "Plays at festivals for houses within 10 parcels; common households\u2019 support rises. Available from 120 BCE.",
    "Stone theatres spread through Campania and Latium in the late second century BCE; Rome\u2019s first came only in 55 BCE.",
    { fromYearBCE: 120, materials: { tiles: 40 } }
  ),
  warehouse: work(
    "Warehouse",
    "warehouse",
    "warehouse",
    200,
    40,
    40,
    24,
    "Each warehouse lets the town hold 600 more of every trade good before the surplus spoils.",
    "Horrea stored goods behind thick walls; Ostia\u2019s later warehouses are the best preserved.",
    { materials: { tiles: 20 } }
  ),
  monument: work(
    "Honorific statue",
    "monument",
    "monument",
    160,
    0,
    40,
    15,
    "A statue for a benefactor: civic pride for houses within 8 parcels; the landed council warms to you.",
    "Towns honoured patrons and magistrates with statues on inscribed bases in the forum."
  )
});
var BUILDINGS_V2 = Object.freeze({
  necropolis: work(
    "Burial ground",
    "necropolis",
    "necropolis",
    80,
    4,
    20,
    10,
    "Tombs along a road outside the town. Without one the priests grow uneasy; with one they are content. Must lie beyond the walls.",
    "The Twelve Tables forbade burial or cremation inside the city; tombs lined the roads out of Roman towns."
  ),
  annex: {
    name: "Part of a large work",
    cost: 0,
    timber: 0,
    stone: 0,
    days: 0,
    placeable: false,
    role: "annex",
    visual: "annex",
    description: "Covered by the large work next to it.",
    history: "Baths, theatres and warehouses filled whole blocks of a town plan."
  }
});
var BUILDINGS_V5 = Object.freeze({
  compitum: work(
    "Crossroads shrine",
    "shrine",
    "shrine",
    45,
    4,
    12,
    6,
    "A small altar of the Lares where streets meet: a sanctuary for houses within 4 parcels.",
    "Each Roman neighbourhood kept a shrine to the Lares of its crossroads, honoured at the Compitalia every winter."
  ),
  comitium: work(
    "Comitium",
    "comitium",
    "comitium",
    220,
    20,
    70,
    25,
    "Stepped comitium beside the forum. Each month the least contented faction gains support, up to 70.",
    "Cosa, Paestum, Fregellae and Alba Fucens each built a round, stepped comitium beside the forum, on the model of Rome\u2019s."
  ),
  basilica: work(
    "Basilica",
    "basilica",
    "basilica",
    520,
    60,
    120,
    50,
    "A roofed hall for courts and business: fees bring a coin a month for every 40 residents. Available from 184 BCE.",
    "Cato built Rome\u2019s first basilica, the Porcia, as censor in 184 BCE (Livy 39.44); Cosa had one by the mid-second century.",
    { fromYearBCE: 184, materials: { tiles: 30 } }
  ),
  macellum: work(
    "Provisions market",
    "macellum",
    "macellum",
    240,
    30,
    50,
    24,
    "Meat and fish stalls: serves houses within 6 like a market; stall rents bring 3 coins a month for each working pasture or fishery. Available from 179 BCE.",
    "The censors of 179 BCE built Rome a fish market ringed with shops, the beginning of its macellum (Livy 40.51).",
    { fromYearBCE: 179 }
  )
});
var REALM_COMMODITIES = Object.freeze({ fish: ["Fish", "basket"], garum: ["Fish sauce", "amphora"], leather: ["Leather", "bundle"], arms: ["Arms and armour", "bundle"], copper: ["Copper", "ingot"], tin: ["Tin", "ingot"], dye: ["Dyestuffs", "sack"], amber: ["Amber", "piece"], bronze: ["Bronze ware", "piece"], finecloth: ["Dyed cloth", "bolt"] });
var REALM_PRICES = Object.freeze({ fish: 2, garum: 8, leather: 4, arms: 9, copper: 10, tin: 14, dye: 9, amber: 20, bronze: 24, finecloth: 20 });
var BUILDINGS_V6 = Object.freeze({
  tannery: producer(
    "Tannery",
    "tannery",
    110,
    15,
    10,
    14,
    {},
    { leather: 12 },
    6,
    "Works the hides of the town\u2019s cattle and sheep into 12 bundles of leather a month. Must stand by water.",
    "Tanneries stank and stood at the edge of town by running water; leather went into shoes, harness, tents and shields.",
    { adjacentTerrain: "water" }
  ),
  armoury: producer(
    "Armourer\u2019s workshop",
    "armoury",
    220,
    30,
    40,
    24,
    { iron: 4, timber: 2, leather: 4 },
    { arms: 6 },
    8,
    "Smiths and leatherworkers make 6 bundles of helmets, shields and spears a month. Each ten bundles in store adds 1 to defence (up to 20).",
    "Scipio set two thousand artisans of New Carthage to making arms for his army (Livy 26.47; Polybius 10.17, 10.20)."
  ),
  garum: producer(
    "Garum vats",
    "garum",
    130,
    15,
    30,
    16,
    { fish: 20, salt: 4 },
    { garum: 10 },
    6,
    "Salts 20 fish into 10 amphorae of fish sauce a month, a dear export. Must stand by water.",
    "Fish-salting vats lined the shores of the western Mediterranean; garum travelled in amphorae as far as Britain.",
    { adjacentTerrain: "water" }
  ),
  foundry: producer(
    "Bronze foundry",
    "armoury",
    240,
    30,
    40,
    24,
    { copper: 6, tin: 2, timber: 2 },
    { bronze: 8 },
    8,
    "Casts 6 copper and 2 tin, both brought in by trade, into 8 pieces of bronze ware a month: vessels, fittings and votives that sell dear abroad.",
    "Italy had copper but almost no tin, which came by sea through Massalia and Gades. Capua and the Etruscan towns were known for their bronzes (Cato, Agr. 135)."
  ),
  dyeworks: producer(
    "Dyers\u2019 yard",
    "tannery",
    150,
    15,
    20,
    16,
    { cloth: 6, dye: 2 },
    { finecloth: 6 },
    6,
    "Dyes 6 bolts of woollen cloth with 2 sacks of imported dyestuffs into 6 bolts of dyed cloth a month. Must stand by water.",
    "Dyers worked with madder, saffron and shellfish purple. Tarentum was famous for its purple wool; Plautus lists dyers among the tradesmen who dun a husband (Aulularia 508\u2013522).",
    { adjacentTerrain: "water" }
  ),
  capitolium: work(
    "Capitolium",
    "temple",
    "temple",
    760,
    90,
    240,
    80,
    "The great temple of Jupiter, Juno and Minerva on its high podium, a sanctuary like any temple but the mark of a Roman town. Covers four parcels. Available from 200 BCE.",
    "Colonies copied Rome\u2019s Capitoline temple: Minturnae\u2019s temple of Jupiter is recorded in 191 BCE (Livy 36.37) and Cosa\u2019s three-cella Capitolium was built about 150 BCE.",
    { fromYearBCE: 200, materials: { tiles: 40 } }
  ),
  amphitheatre: work(
    "Amphitheatre",
    "theatre",
    "amphitheatre",
    900,
    120,
    260,
    90,
    "A stone oval for gladiators and beast hunts: serves houses within 10 like a theatre and pleases the people. Covers four parcels. Available from 70 BCE.",
    "Pompeii\u2019s amphitheatre, the oldest in stone, was built about 70 BCE by the colony\u2019s duumvirs; before that, games were held in the forum (Vitruvius 5.1).",
    { fromYearBCE: 70, materials: { tiles: 20 } }
  ),
  fountain: work(
    "Street fountain",
    "cistern",
    "fountain",
    70,
    2,
    24,
    8,
    "A stone basin at a street corner: water for houses within 4 parcels, like a cistern, on a single small lot. Available from 184 BCE.",
    "Cato as censor in 184 BCE paved the basins of Rome\u2019s public fountains in stone (Livy 39.44); Pompeii\u2019s streets had one every few blocks.",
    { fromYearBCE: 184 }
  ),
  arch: work(
    "Arch",
    "monument",
    "arch",
    320,
    10,
    110,
    30,
    "A free-standing arch with gilded statues over a street: honours the town like a statue. Available from 196 BCE.",
    "L. Stertinius set up the first recorded arches at Rome in 196 BCE from his Spanish spoils, two in the Forum Boarium and one in the Circus (Livy 33.27).",
    { fromYearBCE: 196 }
  ),
  ludus: work(
    "Schoolroom",
    "monument",
    "school",
    70,
    10,
    10,
    10,
    "A schoolmaster\u2019s room open to the street, where boys and girls learn letters and sums: civic pride for houses within 8, like a statue.",
    "Livy places a reading school among the shops of the Forum in 449 BCE (3.44.6); Plutarch says Spurius Carvilius first taught for fees, about 230 BCE (Roman Questions 59). A painted frieze from the forum of Pompeii shows a lesson under the colonnade."
  ),
  stabulum: work(
    "Inn and stable",
    "tavern",
    "stabulum",
    130,
    25,
    15,
    16,
    "Rooms over a stable yard for carters and travellers: serves houses within 6 like a tavern. Uses 2 wine a month.",
    "Inns with stable yards (stabula) stood by the gates of Pompeii, where carts were left outside the town; Horace counts the innkeepers along the Appian Way on his journey to Brundisium (Satires 1.5)."
  ),
  bridge: work(
    "Bridge",
    "bridge",
    "bridge",
    150,
    60,
    40,
    30,
    "A span of timber on stone piers across a river or inlet up to three parcels wide. It carries a road like any other parcel.",
    "Rome\u2019s first bridge, the Sublicius, was of timber without iron. The censors of 179 BCE set stone piers in the Tiber for the Pons Aemilius, and those of 142 added its arches (Livy 40.51)."
  ),
  aqueduct: work(
    "Aqueduct",
    "cistern",
    "aqueduct",
    640,
    30,
    220,
    80,
    "Arches bring a spring to a distribution tower: running water for every house within 12 parcels, three times a cistern\u2019s reach. Available from 130 BCE.",
    "Rome had the Appia from 312 BCE and the Anio Vetus from 272. Among the towns, L. Betilienus Varus gave Aletrium a pressure aqueduct on arches about 130\u2013120 BCE and recorded it on stone (CIL I\xB2 1529).",
    { fromYearBCE: 130, reach: 12 }
  ),
  porticus: work(
    "Porticus",
    "monument",
    "porticus",
    240,
    40,
    70,
    30,
    "A roofed colonnade along the street: shade, shops and a place to walk. Honours the town like a statue for houses within 8 parcels. Available from 193 BCE.",
    "The aediles of 193 BCE built the Porticus Aemilia and another from the Porta Fontinalis to the altar of Mars (Livy 35.10); colonnades soon framed the fora of the colonies.",
    { fromYearBCE: 193, materials: { tiles: 20 } }
  ),
  curia: work(
    "Curia",
    "curia",
    "curia",
    260,
    40,
    70,
    30,
    "The curia of the decurions: the landed council gains support (up to 75) and influence at Rome +1 a month.",
    "The colony\u2019s councillors met in a curia beside the forum and comitium, as at Cosa and Paestum."
  ),
  wall: work(
    "Wall and gate",
    "wall",
    "wall",
    160,
    10,
    80,
    30,
    "A stretch of the town circuit with a gate: defence +8 each, up to five.",
    "Colonies were walled from the start: Cosa\u2019s and Alba Fucens\u2019 polygonal circuits still stand."
  ),
  emporium: work(
    "Emporium",
    "emporium",
    "emporium",
    300,
    40,
    60,
    30,
    "A trading floor with stores: counts twice for market dues on open routes.",
    "Rome laid out its Emporium on the Tiber below the Aventine in 193 BCE (Livy 35.10).",
    { materials: { tiles: 20 } }
  )
});
var LARGE_WORKS = Object.freeze(["baths", "theatre", "warehouse", "basilica", "amphitheatre", "capitolium"]);
var GENERATED_SCENARIO = Object.freeze({
  id: "generated-colony",
  name: "A new foundation",
  startYearBCE: 194,
  geography: "Generated landscape (fictional; drawn from the world seed)",
  office: "duumvir",
  history: [],
  climate: "normal",
  initial: { mapSize: 64, atlasId: "generated" }
});
var GENERATED_NEIGHBORS = Object.freeze(["Vicus Superior", "Pagus Silvanus", "Castellum Novum", "Forum Vetus"]);
var PLACE_COORDINATES = Object.freeze({
  Ostia: [12.288, 41.756],
  Roma: [12.483, 41.893],
  Tibur: [12.798, 41.963],
  Nomentum: [12.64, 42.033],
  Ficulea: [12.6, 41.99],
  Laurentum: [12.393, 41.679],
  Lavinium: [12.481, 41.664],
  Fregenae: [12.196, 41.855],
  Cosa: [11.285, 42.411],
  Rusellae: [11.165, 42.828],
  Vulci: [11.63, 42.419],
  Graviscae: [11.703, 42.212],
  "Portus Cosanus": [11.29, 42.405],
  Fregellae: [13.517, 41.553],
  Aquinum: [13.716, 41.523],
  "Fabrateria Vetus": [13.333, 41.567],
  Frusino: [13.35, 41.64],
  Sora: [13.613, 41.718],
  Agyrium: [14.522, 37.656],
  Herbita: [14.39, 37.75],
  Henna: [14.279, 37.567],
  Catina: [15.087, 37.502],
  Syracuse: [15.287, 37.075],
  "Alba Fucens": [13.411, 42.08],
  Carsioli: [13.05, 42.1],
  Marruvium: [13.624, 42.004],
  Paestum: [15.005, 40.421],
  Velia: [15.155, 40.161],
  Volcei: [15.33, 40.64],
  Nuceria: [14.67, 40.745],
  Neapolis: [14.25, 40.84],
  Placentia: [9.698, 45.053],
  Cremona: [10.02, 45.135],
  Clastidium: [9.13, 45],
  Mutina: [10.925, 44.645],
  Ariminum: [12.568, 44.06],
  Brundisium: [17.943, 40.639],
  Tarentum: [17.24, 40.47],
  Uria: [17.66, 40.53],
  Lupiae: [18.17, 40.35],
  Apollonia: [19.43, 40.72],
  Aquileia: [13.371, 45.77],
  Patavium: [11.876, 45.408],
  Ateste: [11.66, 45.227],
  Tergeste: [13.77, 45.65],
  Altinum: [12.4, 45.55],
  Carteia: [-5.41, 36.18],
  Gades: [-6.29, 36.53],
  Malaca: [-4.42, 36.72],
  Corduba: [-4.78, 37.88],
  Tingis: [-5.8, 35.78],
  "Narbo Martius": [3, 43.18],
  Tolosa: [1.44, 43.6],
  Baeterrae: [3.22, 43.34],
  Ruscino: [2.94, 42.71],
  Corinth: [22.88, 37.91],
  Sicyon: [22.72, 37.98],
  Argos: [22.72, 37.63],
  Athens: [23.73, 37.98],
  Patrae: [21.73, 38.25],
  Tarraco: [1.258, 41.117],
  Emporiae: [3.12, 42.135],
  Ilerda: [0.62, 41.615],
  Hibera: [0.52, 40.81],
  Massalia: [5.37, 43.3],
  Puteoli: [14.122, 40.826],
  Cumae: [14.05, 40.85],
  Capua: [14.255, 41.085],
  Liternum: [14.03, 40.92]
});
var HOUSE_LEVELS = Object.freeze([
  null,
  { name: "Simple house", capacity: 28 },
  { name: "Comfortable house", capacity: 34, needs: "water within 4, a market within 6" },
  { name: "Prosperous house", capacity: 40, needs: "a sanctuary within 8, salt, bread (a granary within 8 or a mill-bakery within 6), baths or a tavern within 6, olive oil, 4 roof tiles" },
  { name: "Elegant house", capacity: 48, needs: "a theatre within 10 or a statue, arch, porticus or schoolroom within 8, a mill-bakery within 6 once bakers exist, wine, cloth, 4 roof tiles" }
]);
var HOUSE_GOODS = Object.freeze([null, {}, {}, { salt: 1, oil: 1 }, { salt: 1, oil: 1, wine: 2, cloth: 1 }]);
var RADIUS = Object.freeze({ water: 4, market: 6, temple: 8, bakery: 6, granary: 8, baths: 6, tavern: 6, theatre: 10, monument: 8, shrine: 4, macellum: 6 });

// src/history.js
var SOURCES = {
  cato: { id: 1, label: "Cato, On Agriculture 1\u20136 (2nd century BCE)", url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Cato/De_Agricultura/A*.html", bias: "An elite owner\u2019s prescriptive manual, later than this scenario. Its treatment of enslaved people as property documents exploitation, and the game presents it as such." },
  polybius: { id: 2, label: "Polybius, Histories 6.12, 6.17, 6.19\u201326 (2nd century BCE)", url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/6*.html", bias: "A Greek elite observer explaining Roman institutions to his audience. His idealized account is neither a municipal charter nor direct evidence for every colony." },
  varro: { id: 3, label: "Varro, On Agriculture 1.9\u201313 (1st century BCE)", url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Varro/de_Re_Rustica/1*.html", bias: "A much later literary dialogue among wealthy landowners. It preserves the agronomic opinions of wealthy landowners." }
};
var HISTORY = [
  { id: "scenario", title: "A fictional colony, a real set of questions", evidence: "Gameplay abstraction", text: "Valle del Sole is an invented Roman town. Its landscape, population, parcel pattern and administrative office are designed to make interdependent choices understandable. The opening date is 240 BCE, but later Republican texts provide comparative context for this town.", mechanic: "All prices, yields, taxes, capacities, distances and support values are balancing assumptions. Coins and grain units are deliberately generic. The calendar has twelve 30-day months, beginning in March. Historical chronology uses sourced year-level external developments; within-year timing and numerical effects remain abstractions. Grounded and counterfactual schedules are labeled separately.", source: "polybius" },
  { id: "agriculture", title: "The year belongs to the fields", evidence: "Attested practice \xB7 abstract yields", text: "Cato considers soil, water, climate, labour and transport when judging a farm. Varro distinguishes soils and the crops suited to them. These texts justify treating the countryside as varied and consequential rather than as interchangeable food-producing squares.", mechanic: "Twenty aggregated estates retain seed and produce a seasonal harvest. Weather and available labour affect their yields. Wheat and barley have distinct implemented harvest windows, and content can define other crops. Their dates and numerical yields are engineering choices.", source: "cato" },
  { id: "road", title: "A road is an economic intervention", evidence: "Strong reconstruction", text: "Cato recommends an estate near a flourishing town, sea, navigable stream, or well-traveled road. Access matters because produce and supplies must move. A road also puts neighbours, workers and prospective customers within reach.", mechanic: "New roads can make vacant private land attractive for autonomous housing. Regional road improvements affect freight. This reconstruction does not claim a historically calibrated investment formula.", source: "cato" },
  { id: "well", title: "Water close to home", evidence: "Directly attested \xB7 later source", text: "Varro recommends water within or near the farmstead: a spring, a perennial stream, or cisterns and reservoirs where running water is absent. Access to water was a practical concern; the health rating is the game\u2019s.", mechanic: "Wells support health and resilience. Their simplified range and benefits are game rules.", source: "varro" },
  { id: "granary", title: "Storing one harvest against another", evidence: "Directly attested \xB7 abstract storage", text: "Cato recommends sufficient storage so that produce can be retained for sale. Varro argues that grain farms need suitably sized granaries and that undersized buildings can lead to damaged produce.", mechanic: "The public reserve is separate from private estate and household grain. Storage losses, public distributions and purchased cargoes all change physical stocks. Owning a reserve alone does not feed poor households.", source: "varro" },
  { id: "market", title: "Need and purchasing power differ", evidence: "Gameplay abstraction", text: "Agronomic writings discuss sales, accounts, prices, borrowing and stored produce from the owner\u2019s point of view. They do not describe a universal market-clearing equation. Their emphasis on ownership also warns us not to equate total grain with equal access.", mechanic: "Households have different wealth, income and debt. The simulation distinguishes available grain from grain they can afford. Its bounded price solver is a modern analytical model.", source: "cato" },
  { id: "property", title: "You govern land you do not own", evidence: "Strong reconstruction \xB7 simplified law", text: "Cato writes from the position of an estate owner, while Polybius describes public contracts and revenue-bearing resources. Public administration and private property are distinct, though neither source supplies this fictional colony\u2019s constitution.", mechanic: "You may commission works on public land, negotiate purchase of vacant private urban parcels, and influence private investment. Sacred property cannot simply be appropriated. These rules simplify varied and changing legal arrangements.", source: "polybius" },
  { id: "people", title: "Each household is different", evidence: "Gameplay abstraction", text: "Cato\u2019s estate contains an owner, an overseer, hired workers and enslaved labourers. This is evidence of differentiated and coercive labour relations. Legal status, occupation and wealth were not the same thing.", mechanic: "Four aggregate strata simplify status, work and wealth; detailed household groups conserve their totals while contracts, debt and tenure can produce different outcomes within a stratum. Enslavement is discussed here but is not modeled as a playable labour market. Cohort labels should not be read as a reconstruction of local demography.", source: "cato" },
  { id: "temple", title: "Religion belongs to ordinary life", evidence: "Directly attested \xB7 later source", text: "Cato begins an estate visit with respect to the household god and requires feast days to be observed. He mentions rites at the crossroads and hearth. Religious obligations were entangled with household and working life.", mechanic: "Household, civic, sanctuary and association observance overlaps. Funded gatherings spend real grain and money, interrupt work, attract finite visitors and create social memories. No piety score or promise of supernatural benefit is calculated. The temple silhouette and ritual schedule are interpretive artwork.", source: "cato" },
  { id: "levy", title: "The army takes people from somewhere", evidence: "Attested dilectus \xB7 reconstructed impacts", text: "Polybius describes Roman recruitment and allied contingents. His account establishes organised obligations, while the consequences for this town\u2019s seasonal farm labour are a simulation hypothesis rather than a scripted historical outcome.", mechanic: "Service removes available labour. Its timing can slow construction and reduce the harvest. Choices about supplies, deferment and support expose a cost rather than manufacture a famine.", source: "polybius" },
  { id: "landing", title: "Goods travel by water and road", evidence: "Attested transport \xB7 abstract routes", text: "Cato includes a navigable stream and the sea among favourable connections for a farm. Polybius lists navigable rivers and harbours among public revenue interests. Neither implies that every river is navigable at every season.", mechanic: "A landing unlocks higher-capacity river shipments. Seasonal limits and closures can favour the road alternative. Distances and fictional connections to the named neighbours are gameplay geography.", source: "cato" },
  { id: "resources", title: "A finite landscape", evidence: "Attested resources \xB7 abstract extraction", text: "Polybius includes mines and lands among revenue-bearing public resources. Cato recommends trees along boundaries and roads for fodder and timber. The evidence supports diverse uses of land but not this game\u2019s production ratios.", mechanic: "Stone and ore deplete; timber can recover. Smelting and smithing consume inputs. Public facilities and inventories simplify ownership and processing without pretending resources are inexhaustible.", source: "polybius" },
  { id: "pasture", title: "Animals are also infrastructure", evidence: "Directly attested \xB7 abstract ecology", text: "Cato urges care for draft oxen, ploughs, sheep and cattle, and attention to fodder, manure and animal disease. Animals connected field work, transport and household production.", mechanic: "Herd-level cattle and sheep produce traction or animal goods. Grazing pressure and conservation matter; breeding, meat and wool are coarse quantities rather than individual animal simulation.", source: "cato" },
  { id: "health", title: "Uncertain causes, practical responses", evidence: "Attested concerns \xB7 abstract hazards", text: "Varro discusses water supply, building location, unhealthy marshes, ventilation and flood risk. His explanations are ancient agronomic ideas about bad air and damp ground.", mechanic: "Nutrition, water and public works influence simplified health and hazard recovery. The physician and watch are player-readable abstractions.", source: "varro" },
  { id: "neighbors", title: "A good neighbour is a material asset", evidence: "Directly attested \xB7 later source", text: "Cato connects good neighborly relations with easier sales, hired help, access to teams and materials, and support in adversity. These relationships were practical as well as moral.", mechanic: "Communities retain their own grain and relationships. Aid, gifts and shared roads change trust and resources. Foreign reports carry a source, delay, age and confidence. Merchant and scout enquiries buy information rather than instant access to true reserves; relationships retain distinct commercial, ritual and boundary memories.", source: "cato" },
  { id: "art", title: "Art, music & credits", evidence: "Original code \xB7 separately licensed assets", text: "Domestic and utilitarian architecture, selected terrain, derived construction previews and recorded music and ambience are adapted from 0 A.D. by Wildfire Games and contributors under CC BY-SA 3.0. Original application code, fallback artwork, illustrations and synthesized cues remain MIT. The source archive retains pinned originals, licenses and conversion records.", mechanic: "Meshes preserve their authored ground origin and independent texture/AO coordinates. Recorded audio is embedded without transcoding; the program applies spatial gain, panning and scheduling. The Compendium credits link the original authors and licenses. Art direction evokes the setting rather than certifying a specific archaeological reconstruction.", source: null }
].map((e) => ({ ...e, chronology: "Scenario: 240 BCE; comparative evidence: 2nd\u20131st centuries BCE", geography: "Central Italy; fictional settlement and route geometry", source: e.source ? SOURCES[e.source] : null }));

// src/scenario-contracts.js
var SETTLEMENT_DEFINITIONS = { buildings: { ...BUILDINGS, ...BUILDINGS_V2, ...BUILDINGS_V5, ...BUILDINGS_V6 }, crops: CROPS };
var classes = ["attested", "inferred", "disputed", "abstraction", "fictional"];
var fail = (path, message) => {
  throw new Error(`Invalid scenario contract ${path}: ${message}`);
};
var requireAt = (ok, path, message) => {
  if (!ok) fail(path, message);
};
var text = (v, p) => requireAt(typeof v === "string" && v.trim().length > 0 && v.length <= 4e3, p, "nonempty text required");
function record(v, keys, p) {
  requireAt(v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === keys.length && keys.every((k) => Object.hasOwn(v, k)), p, "unknown/missing fields");
}
var unique = (a, p) => requireAt(Array.isArray(a) && a.length <= 128 && new Set(a).size === a.length, p, "unique bounded list required");
function validateScenarioContracts(db, base2) {
  if (!Object.hasOwn(db, "scenarioContracts")) return true;
  const contracts = db.scenarioContracts;
  requireAt(contracts && typeof contracts === "object" && !Array.isArray(contracts) && Object.keys(contracts).length <= 128, "root", "scenario dictionary required");
  for (const [id2, c3] of Object.entries(contracts)) {
    const p = id2, s = db.scenarios[id2];
    requireAt(!!s, p, "unknown scenario");
    record(c3, ["revision", "origin", "geography", "chronology", "relations", "policy", "requiredMarkets", "coverage"], p);
    requireAt(c3.revision === "coverage-v1", p + ".revision", "unsupported revision");
    text(c3.geography, p + ".geography");
    requireAt(c3.geography === s.geography, p + ".geography", "must match scenario geography");
    record(c3.origin, ["kind", "id", "version", "contentHash"], p + ".origin");
    const origin = db.packs.find((m) => m.id === c3.origin.id);
    requireAt(c3.origin.kind === "pack" && origin && origin.version === c3.origin.version && origin.contentHash === c3.origin.contentHash, p + ".origin", "pack identity/hash mismatch");
    record(c3.chronology, ["startYearBCE", "endYearBCE", "eventIds", "absence"], p + ".chronology");
    requireAt(c3.chronology.startYearBCE === s.startYearBCE && Number.isSafeInteger(c3.chronology.endYearBCE) && c3.chronology.endYearBCE <= s.startYearBCE && c3.chronology.endYearBCE >= -500, p + ".chronology", "scenario period mismatch");
    unique(c3.chronology.eventIds, p + ".chronology.eventIds");
    requireAt(c3.chronology.eventIds.length === 0, p + ".chronology.eventIds", "coverage-v1 has no period-specific chronology");
    text(c3.chronology.absence, p + ".chronology.absence");
    requireAt(Array.isArray(c3.relations) && c3.relations.length === 4, p + ".relations", "four initial regional relationships required");
    const seen = /* @__PURE__ */ new Set();
    for (const [i, r] of c3.relations.entries()) {
      const q = p + ".relations[" + i + "]";
      record(r, ["neighbor", "name", "trust", "history"], q);
      requireAt(Number.isSafeInteger(r.neighbor) && r.neighbor >= 0 && r.neighbor <= 3 && !seen.has(r.neighbor), q + ".neighbor", "unknown/duplicate neighbor");
      seen.add(r.neighbor);
      text(r.name, q + ".name");
      requireAt(Number.isSafeInteger(r.trust) && r.trust >= 0 && r.trust <= 100, q + ".trust", "integer 0..100 required");
      requireAt(s.history.includes(r.history), q + ".history", "scenario history reference required");
    }
    record(c3.policy, ["annualGrain", "destination", "history"], p + ".policy");
    requireAt(id2 === "sicily-agyrium" && c3.policy.annualGrain === 200 && c3.policy.destination === "n3", p + ".policy", "coverage-v1 supports the existing 200-unit Syracuse mandate only");
    requireAt(s.history.includes(c3.policy.history), p + ".policy.history", "scenario history reference required");
    requireAt(Array.isArray(c3.requiredMarkets) && c3.requiredMarkets.length > 0 && c3.requiredMarkets.length <= 16, p + ".requiredMarkets", "nonempty bounded requirements required");
    const requirements = /* @__PURE__ */ new Set();
    for (const [i, r] of c3.requiredMarkets.entries()) {
      const q = p + ".requiredMarkets[" + i + "]";
      record(r, ["from", "to", "quantity", "reason"], q);
      for (const endpoint of ["from", "to"]) requireAt(/^(city|n[0-3]|external)$/.test(r[endpoint]), q + "." + endpoint, "unknown market node");
      requireAt(r.from !== r.to && Number.isSafeInteger(r.quantity) && r.quantity >= 1 && r.quantity <= 1e6, q, "distinct endpoints and positive bounded cargo required");
      const key = r.from + ">" + r.to;
      requireAt(!requirements.has(key), q, "duplicate directed requirement");
      requirements.add(key);
      text(r.reason, q + ".reason");
    }
    requireAt(c3.requiredMarkets.some((r) => r.from === "city" && r.to === c3.policy.destination && r.quantity >= c3.policy.annualGrain), p + ".policy", "mandate destination/capacity must be a required starting market");
    requireAt(Array.isArray(c3.coverage) && c3.coverage.length > 0 && c3.coverage.length <= 128, p + ".coverage", "mechanic inventory required");
    const mechanics = /* @__PURE__ */ new Set();
    for (const [i, r] of c3.coverage.entries()) {
      const q = p + ".coverage[" + i + "]";
      record(r, ["id", "targets", "history", "classification", "bias", "abstraction", "gap"], q);
      text(r.id, q + ".id");
      requireAt(!mechanics.has(r.id), q + ".id", "duplicate mechanic");
      mechanics.add(r.id);
      requireAt(Array.isArray(r.targets) && r.targets.length > 0 && r.targets.length <= 64, q + ".targets", "implemented targets required");
      for (const t of r.targets) {
        record(t, ["table", "id", "origin"], q + ".targets");
        requireAt(["buildings", "crops", "offices", "scenarios"].includes(t.table) && Object.hasOwn(db[t.table], t.id), q + ".targets", `unknown implemented target ${t.table}.${t.id}`);
        const isBase = Object.hasOwn(base2?.[t.table] ?? {}, t.id);
        requireAt(t.origin === "base" ? isBase : t.origin === "expansion" ? !isBase && t.table === "buildings" && WORKS_ROLES.includes(t.id) : t.origin === "settlement" ? !isBase && Object.hasOwn(SETTLEMENT_DEFINITIONS[t.table] ?? {}, t.id) : !isBase && t.origin === c3.origin.id && (t.table === "offices" && t.id === s.office || t.table === "scenarios" && t.id === id2), q + ".targets", `definition origin mismatch ${t.table}.${t.id}`);
      }
      unique(r.history, q + ".history");
      for (const h of r.history) requireAt(s.history.includes(h) || HISTORY.some((v) => v.id === h), q + ".history", "unknown visible history " + h);
      requireAt(classes.includes(r.classification), q + ".classification", "unknown evidence class");
      text(r.bias, q + ".bias");
      text(r.abstraction, q + ".abstraction");
      requireAt(typeof r.gap === "string" && r.gap.length <= 4e3, q + ".gap", "gap text required");
      requireAt(r.history.length > 0 || r.gap.trim().length > 0, q + ".gap", "uncovered mechanics need an explicit absence");
      if (r.classification === "attested") requireAt(r.history.some((h) => db.history[h]?.classification === "attested" && db.history[h].sources.length), q + ".classification", "attested coverage needs an attested sourced scenario claim");
    }
    for (const [table, ids] of [["buildings", Object.keys(db.buildings)], ["crops", Object.keys(db.crops)], ["offices", [s.office]], ["scenarios", [id2]]]) for (const target of ids)
      requireAt(c3.coverage.some((r) => r.targets.some((t) => t.table === table && t.id === target)), p + ".coverage", `missing implemented target ${table}.${target}`);
  }
  return true;
}
function validateRequiredMarkets(w, graph) {
  const c3 = w.content.scenarioContracts?.[w.options.scenario];
  if (!c3) return true;
  const options = { day: w.day, waterLevel: w.weather === "dry" ? 45 : w.weather === "storm" ? 140 : 100 };
  for (const r of c3.requiredMarkets) {
    if (planRoute(graph, r.from, r.to, { ...options, quantity: r.quantity })) continue;
    const reached = /* @__PURE__ */ new Set([r.from]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const e of graph.edges) if (reached.has(e.from) && !reached.has(e.to) && edgeAvailable(e, { ...options, quantity: r.quantity })) {
        reached.add(e.to);
        changed = true;
      }
    }
    const blocked = graph.edges.filter((e) => reached.has(e.from) && !reached.has(e.to)).map((e) => `${e.id}(${!e.open ? "closed" : e.capacity < r.quantity ? `capacity ${e.capacity}<${r.quantity}` : "season/water window"})`).sort();
    fail(w.options.scenario + ".requiredMarkets", `unreachable ${r.from} -> ${r.to}; quantity=${r.quantity}; day=${w.day}; reached=[${[...reached].sort()}]; blocked=[${blocked}]; reason=${r.reason}`);
  }
  return true;
}

// src/content.js
var def = (name, cost, timber, stone, days, description, history) => ({ name, cost, timber, stone, days, description, history, placeable: true });
var BASE_BUILDINGS = {
  road: def("Gravel road", 18, 0, 2, 4, "Connect public parcels, ease cart transport and invite private investment.", "Roman roads varied from simple tracks to engineered paved routes; these local lanes are an abstraction."),
  well: def("Public well", 90, 8, 18, 12, "Reliable water lowers illness and protects nearby homes from fire.", "Wells and springs supplied many communities; aqueducts were not universal."),
  granary: def("Public granary", 180, 30, 35, 24, "Protect reserve grain from spoilage and hold emergency stores.", "Public grain provision varied by place and period; municipal control here is simplified."),
  market: def("Market colonnade", 160, 20, 28, 20, "Better market access and wages, especially for poorer households.", "Markets connected town and countryside; prices and purchasing power remained unequal."),
  temple: def("Civic sanctuary", 240, 24, 60, 35, "A functioning sanctuary enables civic feasts: shared food, time away from work and stronger regional ties.", "Civic religious practice structured work calendars, institutions and public expenditure."),
  quarry: def("Stone quarry", 120, 18, 10, 18, "Work a finite hill deposit, supplying stone each month. Must be on hills.", "Stone quarrying required labor, tools and transport; local material shaped architecture."),
  forester: def("Woodcutters\u2019 lodge", 95, 12, 6, 14, "Cut local woodland for timber. Conservation slows cutting and improves regeneration.", "Woodland supplied construction, tools and fuel, often under complex access rights."),
  mine: def("Iron working", 190, 32, 25, 28, "Extract finite ore with timber fuel. A smithy makes tools from iron. Must be on hills.", "Mining, smelting and smithing are compressed into a small local production chain."),
  smithy: def("Smith\u2019s workshop", 145, 25, 20, 20, "Consumes iron and fuel to make tools, improving harvest and quarry productivity.", "Smiths repaired agricultural tools and produced iron goods; fuel was a substantial input."),
  pasture: def("Managed pasture", 70, 12, 4, 10, "Raise carrying capacity for cattle and sheep, improving traction and wool income.", "Livestock, grazing rights and crop cultivation shared a finite landscape."),
  landing: def("River landing", 160, 35, 18, 22, "Open higher-capacity river trade. Must stand next to the river.", "Seasonal river navigation linked inland settlements to regional markets."),
  clinic: def("Care house", 135, 18, 20, 18, "Water, rest and charitable care reduce the consequences of illness.", "A dedicated municipal clinic is a gameplay abstraction for the care that households and healers gave."),
  firewatch: def("Night watch", 105, 24, 12, 16, "Organized watchmen protect homes and grain from fire; consumes upkeep.", "Fire response relied on local organization; later imperial services should not be projected unchanged backward."),
  housing: { name: "Private courtyard house", cost: 65, timber: 8, stone: 6, days: 20, placeable: false, description: "Private households invest when road access, capital and crowding justify building.", history: "Private building responds to opportunity rather than direct public placement." },
  farm: { name: "Farmstead", cost: 0, timber: 0, stone: 0, days: 0, placeable: false, description: "An autonomous estate grows grain according to labor, soil, tools and rainfall.", history: "Aggregated estate units are an engineering abstraction of many holdings." },
  forum: { name: "Forum", cost: 0, timber: 0, stone: 0, days: 0, placeable: false, description: "The public heart of civic business and administration.", history: "The scale and form of public spaces varied between communities." }
};
for (const [key, d] of Object.entries(BASE_BUILDINGS)) Object.assign(d, { role: key, visual: key });
var BUILDINGS2 = deepFreeze2(BASE_BUILDINGS);
var VERSION = 3;
var COMMAND_FIELDS = { build: ["building", "tile"], purchase: ["tile"], import: ["neighbor", "quantity"], release: ["quantity"], tax: ["rate"], ration: ["enabled"], festival: [], diplomacy: ["neighbor", "action"], conserve: ["enabled"], levy: ["accept"], decide: ["id", "choice"] };
for (const definition of Object.values(BUILDINGS2)) Object.freeze(definition);
for (const fields2 of Object.values(COMMAND_FIELDS)) Object.freeze(fields2);
Object.freeze(COMMAND_FIELDS);
function deepFreeze2(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const v of Object.values(value)) deepFreeze2(v);
    Object.freeze(value);
  }
  return value;
}
var TABLES = ["buildings", "commodities", "crops", "offices", "scenarios", "history", "assets"];
var ROLES = [...Object.keys(BUILDINGS2), "producer", ...WORKS_ROLES, ...SETTLEMENT_ROLES];
var CAPABILITIES = ["construct", "spend", "tax", "trade", "ritual", "levy"];
var idPattern = /^[a-z][a-z0-9_.-]{0,79}$/;
var integer2 = (x, min = 0, max2 = 1e9) => Number.isSafeInteger(x) && x >= min && x <= max2;
function check(ok, message) {
  if (!ok) throw new Error("Invalid content: " + message);
}
function fields(v, required, optional = []) {
  check(v && typeof v === "object" && !Array.isArray(v), "expected record");
  check(required.every((k) => Object.hasOwn(v, k)) && Object.keys(v).every((k) => [...required, ...optional].includes(k)), "unknown/missing fields");
}
function text2(v, max2 = 4e3) {
  check(typeof v === "string" && v.length > 0 && v.length <= max2, "text");
}
function safeContentTree(v, depth = 0, budget = { n: 15e4 }) {
  check(depth < 24 && --budget.n >= 0, "complexity limit");
  if (typeof v === "number") check(integer2(v, -1e12, 1e12), "safe integer required");
  else if (typeof v === "string") check(v.length <= 5e5, "string too long");
  else if (Array.isArray(v)) {
    check(v.length <= 1e4, "collection too long");
    for (const x of v) safeContentTree(x, depth + 1, budget);
  } else if (v && typeof v === "object") {
    check(Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null, "plain object required");
    for (const [k, x] of Object.entries(v)) {
      check(!["__proto__", "constructor", "prototype"].includes(k), "unsafe key");
      safeContentTree(x, depth + 1, budget);
    }
  } else check(v === null || typeof v === "boolean", "JSON values only");
}
var base = {
  schemaVersion: 1,
  buildings: BUILDINGS2,
  commodities: Object.fromEntries(["grain", "timber", "stone", "iron", "ore", "tools", "wool", "meat"].map((k) => [k, { name: k[0].toUpperCase() + k.slice(1), unit: "unit", initial: 0 }])),
  crops: { grain: { name: "Grain", commodity: "grain", harvestDay: 240, yield: 110 }, barley: { name: "Barley (bulk grain)", commodity: "grain", harvestDay: 210, yield: 95 } },
  offices: { duumvir: { name: "Colonial magistrate", capabilities: CAPABILITIES, termDays: 360 }, "harbor-commissioner": { name: "Harbor works commissioner (gameplay office)", capabilities: ["construct", "spend", "trade", "ritual"], termDays: 360 }, "supply-prefect": { name: "Emergency supply commissioner (gameplay office)", capabilities: ["construct", "spend", "trade", "levy"], termDays: 180 } },
  scenarios: {
    colony: { id: "colony", name: "Valle del Sole", startYearBCE: 240, geography: "Central Italy (fictional locality)", office: "duumvir", history: [], initial: {}, climate: "normal" },
    harbor: { id: "harbor", name: "A coastal community", startYearBCE: 240, geography: "Tyrrhenian coast (fictional map)", office: "harbor-commissioner", history: [], climate: "wet", initial: { treasury: 4600, grain: 7e3, timber: 400, stone: 260, parcels: [{ tile: 387, terrain: "grass", owner: "public", road: true, building: "landing" }], routes: [{ id: 0, type: "sea", capacity: 1400, travelDays: 8, closedUntil: 0 }, { id: 1, type: "sea", capacity: 1200, travelDays: 10, closedUntil: 0 }] } },
    "wartime-218": { id: "wartime-218", name: "Emergency supply, 218 BCE", startYearBCE: 218, geography: "Central Italy (fictional inland supply community)", office: "supply-prefect", history: [], climate: "dry", initial: { treasury: 1800, grain: 2400, timber: 180, tools: 24, levy: { workers: 48, days: 180 }, routes: [{ id: 0, type: "road", capacity: 350, travelDays: 12, closedUntil: 90 }] } }
  },
  history: {},
  assets: {},
  packs: []
};
function dictionary(v) {
  check(v && typeof v === "object" && !Array.isArray(v), "table record");
  check(Object.keys(v).length <= 2e3, "table size");
  for (const k of Object.keys(v)) check(idPattern.test(k), "identifier");
}
function quantities(v, db, { allowGrain = true, positive = false } = {}) {
  dictionary(v);
  for (const [k, q] of Object.entries(v)) {
    check(Object.hasOwn(db.commodities, k), "unknown commodity " + k);
    check(allowGrain || k !== "grain", "grain recipes/costs are reserved for the reconciled food ledger");
    check(integer2(q, positive ? 1 : 0, 1e6), "commodity quantity");
  }
}
function validateContent(db) {
  safeContentTree(db);
  fields(db, ["schemaVersion", ...TABLES, "packs", "hash"], ["scenarioContracts"]);
  check(db.schemaVersion === 1, "schema version");
  for (const table of TABLES) dictionary(db[table]);
  for (const k of Object.keys(BUILDINGS2)) check(Object.hasOwn(db.buildings, k), "missing base building " + k);
  for (const k of Object.keys(base.commodities)) check(Object.hasOwn(db.commodities, k), "missing base commodity " + k);
  for (const [k, d] of Object.entries(db.commodities)) {
    fields(d, ["name", "unit", "initial"]);
    text2(d.name, 100);
    text2(d.unit, 80);
    check(integer2(d.initial, 0, 1e6), "initial stock");
    if (Object.hasOwn(base.commodities, k)) check(d.initial === 0, "base stock is scenario controlled");
  }
  for (const [key, d] of Object.entries(db.buildings)) {
    fields(d, ["name", "cost", "timber", "stone", "days", "description", "history", "placeable", "role", "visual"], ["production", "materials", "terrain", "adjacentTerrain", "asset", "fromYearBCE", "footprint", "reach"]);
    text2(d.name, 100);
    text2(d.description);
    text2(d.history);
    check(ROLES.includes(d.role) && (Object.hasOwn(BUILDINGS2, d.visual) || WORKS_ROLES.includes(d.visual) || SETTLEMENT_VISUALS.includes(d.visual)), "unsupported role/visual");
    if (Object.hasOwn(d, "fromYearBCE")) check(integer2(d.fromYearBCE, -500, 1e3), "building era");
    if (Object.hasOwn(d, "footprint")) check(integer2(d.footprint, 1, 2) && d.placeable, "building footprint");
    if (Object.hasOwn(d, "reach")) check(integer2(d.reach, 1, 40), "building reach");
    for (const k of ["cost", "timber", "stone"]) check(integer2(d[k], 0, 1e6), "building " + k);
    check(typeof d.placeable === "boolean" && integer2(d.days, d.placeable || ["housing", "producer"].includes(d.role) ? 1 : 0, 1e3), "building time/placeable");
    if (Object.hasOwn(BUILDINGS2, key)) check(d.role === key && d.placeable === BUILDINGS2[key].placeable, "base semantic identity");
    if (Object.hasOwn(d, "materials")) quantities(d.materials, db, { allowGrain: false, positive: true });
    for (const k of ["terrain", "adjacentTerrain"]) if (Object.hasOwn(d, k)) check(["grass", "forest", "hill", "field"].concat(k === "adjacentTerrain" ? ["water"] : []).includes(d[k]), "terrain requirement");
    if (Object.hasOwn(d, "asset")) check(typeof d.asset === "string" && Object.hasOwn(db.assets, d.asset), "building asset reference");
    if (d.role === "producer") check(!!d.production, "producer needs a recipe");
    if (Object.hasOwn(d, "production")) {
      check(d.role === "producer", "only producer role accepts a recipe");
      fields(d.production, ["inputs", "outputs", "labor"]);
      quantities(d.production.inputs, db, { allowGrain: false, positive: true });
      quantities(d.production.outputs, db, { allowGrain: false, positive: true });
      check(Object.keys(d.production.outputs).length > 0 && integer2(d.production.labor, 1, 1e3), "production labor/output");
    }
  }
  for (const d of Object.values(db.crops)) {
    fields(d, ["name", "commodity", "harvestDay", "yield"]);
    text2(d.name, 100);
    check(Object.hasOwn(db.commodities, d.commodity) && integer2(d.harvestDay, 1, 360) && integer2(d.yield, 1, 1e4), "crop definition");
  }
  for (const d of Object.values(db.offices)) {
    fields(d, ["name", "capabilities", "termDays"]);
    text2(d.name, 100);
    check(Array.isArray(d.capabilities) && new Set(d.capabilities).size === d.capabilities.length && d.capabilities.every((c3) => CAPABILITIES.includes(c3)) && integer2(d.termDays, 1, 3600), "office capabilities/term");
  }
  for (const [id2, d] of Object.entries(db.history)) {
    fields(d, ["title", "text", "classification", "sources"], ["yearBCE", "geography"]);
    text2(d.title, 200);
    text2(d.text, 1e4);
    check(["attested", "inferred", "disputed", "abstraction", "fictional"].includes(d.classification), "historical evidence classification");
    check(Array.isArray(d.sources) && d.sources.length <= 20 && d.sources.every((s) => typeof s === "string" && s.length > 0 && s.length <= 2e3), "historical sources");
    if (d.classification === "attested") check(d.sources.length > 0, "attested claims need sources");
    if (d.yearBCE !== void 0) check(integer2(d.yearBCE, -500, 1e3), "history year");
    if (d.geography) text2(d.geography, 200);
  }
  for (const [id2, d] of Object.entries(db.scenarios)) {
    fields(d, ["id", "name", "startYearBCE", "geography", "office", "history", "initial", "climate"]);
    check(d.id === id2 && integer2(d.startYearBCE, -500, 1e3), "scenario identity/date");
    text2(d.name, 100);
    text2(d.geography, 200);
    check(Object.hasOwn(db.offices, d.office) && ["normal", "dry", "wet"].includes(d.climate), "scenario office/climate");
    check(Array.isArray(d.history) && new Set(d.history).size === d.history.length && d.history.every((k) => Object.hasOwn(db.history, k)), "scenario history");
    fields(d.initial, [], ["treasury", "grain", "timber", "stone", "iron", "ore", "tools", "taxRate", "inventory", "parcels", "routes", "levy", "mapSize", "atlasId"]);
    const mapSize = d.initial.mapSize ?? 28;
    check([28, 64, 80, 96].includes(mapSize), "scenario map size");
    if (Object.hasOwn(d.initial, "atlasId")) check(ATLAS_IDS.includes(d.initial.atlasId) && mapSize >= 64, "scenario atlas/map pairing");
    check(mapSize < 64 || ATLAS_IDS.includes(d.initial.atlasId), "expanded map requires atlas");
    for (const [k, v] of Object.entries(d.initial)) {
      if (k === "mapSize" || k === "atlasId") continue;
      if (k === "inventory") {
        quantities(v, db);
        check(Object.keys(v).every((id3) => !Object.hasOwn(base.commodities, id3)), "base stocks use root fields");
      } else if (k === "parcels") {
        check(Array.isArray(v) && v.length <= (mapSize === 28 ? 128 : mapSize * mapSize), "initial parcels");
        const ids = /* @__PURE__ */ new Set();
        for (const p of v) {
          fields(p, ["tile", "terrain", "owner", "road", "building"]);
          check(integer2(p.tile, 0, mapSize * mapSize - 1) && !ids.has(p.tile), "initial parcel id");
          ids.add(p.tile);
          check(["grass", "forest", "hill", "field", "water"].includes(p.terrain) && ["public", "private", "sacred"].includes(p.owner) && typeof p.road === "boolean", "initial parcel");
          check(p.building === null || Object.hasOwn(db.buildings, p.building), "initial building reference");
          check(p.terrain !== "water" || !p.road && p.building === null, "water parcel");
          if (p.building) {
            const role3 = db.buildings[p.building].role;
            check((p.owner !== "private" || ["housing", "farm"].includes(role3)) && (p.owner !== "sacred" || role3 === "temple") && role3 !== "road", "initial building ownership");
          }
        }
      } else if (k === "routes") {
        check(Array.isArray(v) && v.length <= 8, "initial routes");
        const ids = /* @__PURE__ */ new Set();
        for (const r of v) {
          fields(r, ["id", "type", "capacity", "travelDays", "closedUntil"]);
          check(integer2(r.id, 0, 7) && !ids.has(r.id), "initial route id");
          ids.add(r.id);
          check(["road", "river", "sea"].includes(r.type) && integer2(r.capacity, 1, 1e6) && integer2(r.travelDays, 1, 360) && integer2(r.closedUntil, 0, 360), "initial route settings");
          if (d.initial.atlasId === "ostia-castrum") check(r.id % 4 === 3 ? r.type !== "sea" : r.type === "road", "atlas inland access");
        }
      } else if (k === "levy") {
        fields(v, ["workers", "days"]);
        check(integer2(v.workers, 1, 264) && integer2(v.days, 1, 180), "initial levy");
      } else check(integer2(v, 0, k === "taxRate" ? 20 : 1e6), "initial " + k);
    }
  }
  check(Object.hasOwn(db.scenarios, "colony"), "default scenario");
  for (const d of Object.values(db.assets)) {
    fields(d, ["name", "mediaType", "data", "license"]);
    text2(d.name, 100);
    text2(d.license, 500);
    check(["image/png", "image/webp", "audio/ogg", "audio/wav"].includes(d.mediaType), "asset media type");
    check(typeof d.data === "string" && d.data.length <= 5e5 && /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(d.data), "asset base64");
  }
  check(Array.isArray(db.packs) && db.packs.length <= 64, "pack manifest list");
  const seen = /* @__PURE__ */ new Set();
  for (const m of db.packs) {
    fields(m, ["id", "version", "dependencies", "contentHash"]);
    validateManifest({ id: m.id, version: m.version, dependencies: m.dependencies });
    check(!seen.has(m.id) && typeof m.contentHash === "string" && /^[0-9a-f]{16}$/.test(m.contentHash), "manifest hash/duplicate");
    seen.add(m.id);
  }
  const applied = /* @__PURE__ */ new Map();
  for (const m of db.packs) {
    for (const [id2, range] of Object.entries(m.dependencies)) check(applied.has(id2) && compatible(applied.get(id2), range), "resolved dependency order/version " + id2);
    applied.set(m.id, m.version);
  }
  validateScenarioContracts(db, base);
  const { hash, ...payload } = db;
  check(hash === canonicalHash(payload), "content hash mismatch");
  return true;
}
function validateManifest(m) {
  fields(m, ["id", "version", "dependencies"]);
  check(idPattern.test(m.id), "pack id");
  check(typeof m.version === "string" && /^\d+\.\d+\.\d+$/.test(m.version), "semantic version");
  dictionary(m.dependencies);
  for (const [id2, range] of Object.entries(m.dependencies)) check(id2 !== m.id && typeof range === "string" && /^\^?\d+\.\d+\.\d+$/.test(range), "dependency version");
  return true;
}
function validatePack(pack) {
  safeContentTree(pack);
  fields(pack, ["manifest", "content"]);
  validateManifest(pack.manifest);
  fields(pack.content, [], [...TABLES, "patches"]);
  for (const t of TABLES) if (pack.content[t]) dictionary(pack.content[t]);
  if (pack.content.patches) {
    check(Array.isArray(pack.content.patches) && pack.content.patches.length <= 2e3, "patch list");
    for (const p of pack.content.patches) {
      fields(p, ["table", "id", "field", "expect", "value"]);
      check(TABLES.includes(p.table) && idPattern.test(p.id) && typeof p.field === "string" && /^[a-zA-Z][a-zA-Z0-9]*$/.test(p.field), "patch path");
    }
  }
  return true;
}
function compatible(version, range) {
  const v = version.split(".").map(Number), r = range.replace(/^\^/, "").split(".").map(Number);
  if (!range.startsWith("^")) return version === range;
  const cmp = v[0] - r[0] || v[1] - r[1] || v[2] - r[2];
  return cmp >= 0 && (r[0] > 0 ? v[0] === r[0] : r[1] > 0 ? v[0] === 0 && v[1] === r[1] : v[0] === 0 && v[1] === 0 && v[2] === r[2]);
}
function resolveContent(packs = []) {
  check(Array.isArray(packs) && packs.length <= 64, "pack count");
  const byId = /* @__PURE__ */ new Map();
  for (const p of packs) {
    validatePack(p);
    check(!byId.has(p.manifest.id), "duplicate pack " + p.manifest.id);
    byId.set(p.manifest.id, structuredClone(p));
  }
  const ordered = [], visited = /* @__PURE__ */ new Set(), active = /* @__PURE__ */ new Set(), ancestors = /* @__PURE__ */ new Map();
  function visit(id2) {
    if (visited.has(id2)) return;
    check(!active.has(id2), "dependency cycle");
    active.add(id2);
    const p = byId.get(id2), a = /* @__PURE__ */ new Set();
    for (const dep of Object.keys(p.manifest.dependencies).sort()) {
      check(byId.has(dep), "missing dependency " + dep);
      check(compatible(byId.get(dep).manifest.version, p.manifest.dependencies[dep]), "dependency version " + dep);
      visit(dep);
      a.add(dep);
      for (const x of ancestors.get(dep)) a.add(x);
    }
    active.delete(id2);
    visited.add(id2);
    ancestors.set(id2, a);
    ordered.push(p);
  }
  for (const id2 of [...byId.keys()].sort()) visit(id2);
  const db = structuredClone(base), writers = /* @__PURE__ */ new Map();
  for (const p of ordered) {
    const id2 = p.manifest.id;
    for (const table of TABLES) for (const [key, d] of Object.entries(p.content[table] ?? {})) {
      check(!Object.hasOwn(db[table], key), "duplicate definition " + table + "." + key);
      db[table][key] = d;
      writers.set(table + "." + key, id2);
    }
    for (const patch of p.content.patches ?? []) {
      const { table, id: key, field, expect, value } = patch, target = db[table][key], path = table + "." + key + "." + field;
      check(target && Object.hasOwn(target, field), "patch target " + path);
      const owner = writers.get(path) ?? writers.get(table + "." + key);
      check(!owner || ancestors.get(id2).has(owner), "patch conflict " + path + " (declare dependency)");
      check(canonicalHash(target[field]) === canonicalHash(expect), "patch expectation conflict " + path);
      target[field] = value;
      writers.set(path, id2);
    }
    db.packs.push({ ...p.manifest, contentHash: canonicalHash(p.content) });
  }
  db.hash = canonicalHash(db);
  validateContent(db);
  return deepFreeze2(db);
}
var DEFAULT_CONTENT = resolveContent();
var CONTENT_HASH = DEFAULT_CONTENT.hash;
function getContent(world) {
  return world?.content ?? DEFAULT_CONTENT;
}
function getBuildings(world) {
  return getContent(world).buildings;
}
var ROLE_TABLES = /* @__PURE__ */ new WeakMap();
function roleTable(world) {
  const b = getContent(world).buildings;
  let m = ROLE_TABLES.get(b);
  if (!m) {
    m = new Map(Object.entries(b).map(([k, d]) => [k, d.role]));
    ROLE_TABLES.set(b, m);
  }
  return m;
}

// src/packs.js
var PACK_LIMITS = Object.freeze({ compressed: 8 * 1024 * 1024, uncompressed: 4 * 1024 * 1024, entries: 2 });
function check2(ok, message) {
  if (!ok) throw new Error("Invalid rmod ZIP: " + message);
}
function crc32(data) {
  let crc = 4294967295;
  for (const b of data) {
    crc ^= b;
    for (let n = 0; n < 8; n++) crc = crc >>> 1 ^ (crc & 1 ? 3988292384 : 0);
  }
  return (crc ^ 4294967295) >>> 0;
}
function inspect(bytes) {
  check2(bytes instanceof Uint8Array && bytes.length >= 22 && bytes.length <= PACK_LIMITS.compressed, "compressed size");
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), u162 = (i) => v.getUint16(i, true), u32 = (i) => v.getUint32(i, true);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (u32(i) === 101010256 && i + 22 + u162(i + 20) === bytes.length) {
      end = i;
      break;
    }
  }
  check2(end >= 0, "end directory");
  check2(u162(end + 4) === 0 && u162(end + 6) === 0 && u162(end + 8) === 2 && u162(end + 10) === 2, "entry count / multi-volume");
  const offset = u32(end + 16), size = u32(end + 12);
  check2(offset + size === end, "central directory bounds");
  let p = offset, total = 0;
  const entries = [], names2 = /* @__PURE__ */ new Set();
  for (let n = 0; n < 2; n++) {
    check2(p + 46 <= end && u32(p) === 33639248, "directory record");
    const flags = u162(p + 8), method = u162(p + 10), crc = u32(p + 16), compressed = u32(p + 20), uncompressed = u32(p + 24), nl = u162(p + 28), el = u162(p + 30), cl = u162(p + 32), local = u32(p + 42);
    check2(p + 46 + nl + el + cl <= end, "directory length");
    const name = strFromU8(bytes.subarray(p + 46, p + 46 + nl));
    check2(["manifest.json", "content.json"].includes(name) && !names2.has(name), "unsafe, duplicate or unexpected entry");
    names2.add(name);
    check2((flags & ~2062) === 0 && !(flags & 1) && [0, 8].includes(method), "unsupported compression/encryption");
    check2((u32(p + 38) >>> 16 & 61440) !== 40960 && u162(p + 34) === 0, "symlink / volume");
    total += uncompressed;
    check2(total <= PACK_LIMITS.uncompressed && compressed <= PACK_LIMITS.compressed, "uncompressed size limit");
    check2(local + 30 <= offset && u32(local) === 67324752, "local header");
    const lnl = u162(local + 26), lel = u162(local + 28), start = local + 30 + lnl + lel;
    check2(u162(local + 6) === flags && u162(local + 8) === method && start + compressed <= offset, "local header mismatch / bounds");
    check2(strFromU8(bytes.subarray(local + 30, local + 30 + lnl)) === name, "local filename mismatch");
    if (!(flags & 8)) check2(u32(local + 14) === crc && u32(local + 18) === compressed && u32(local + 22) === uncompressed, "local size/checksum mismatch");
    entries.push({ name, crc, uncompressed, local, start, compressed, method, flags, end: start + compressed });
    p += 46 + nl + el + cl;
  }
  check2(p === end, "directory trailing data");
  entries.sort((a, b) => a.local - b.local);
  check2(entries[0].local === 0, "leading data");
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i], limit = entries[i + 1]?.local ?? offset;
    let tail = e.end;
    if (e.flags & 8) {
      if (tail + 4 <= limit && u32(tail) === 134695760) tail += 4;
      check2(tail + 12 === limit && u32(tail) === e.crc && u32(tail + 4) === e.compressed && u32(tail + 8) === e.uncompressed, "data descriptor");
      tail += 12;
    }
    check2(tail === limit, "overlapping entries / hidden data");
  }
  return entries;
}
function inflateBounded(bytes, e) {
  const compressed = bytes.subarray(e.start, e.end);
  if (e.method === 0) {
    check2(compressed.length === e.uncompressed, "stored entry length");
    return compressed;
  }
  const chunks = [];
  let length = 0;
  const stream = new Inflate((chunk) => {
    length += chunk.length;
    check2(length <= e.uncompressed && length <= PACK_LIMITS.uncompressed, "inflated length limit");
    chunks.push(chunk);
  });
  try {
    for (let i = 0; i < compressed.length; i += 512) stream.push(compressed.subarray(i, i + 512), i + 512 >= compressed.length);
  } catch (error) {
    throw new Error("Invalid rmod ZIP: inflated data/length: " + error.message);
  }
  check2(length === e.uncompressed, "inflated length mismatch");
  const result = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}
function readContentPack(bytes) {
  const entries = inspect(bytes), files = {};
  for (const e of entries) {
    files[e.name] = inflateBounded(bytes, e);
    check2(crc32(files[e.name]) === e.crc, "entry CRC/length");
  }
  let pack;
  try {
    pack = { manifest: JSON.parse(strFromU8(files["manifest.json"])), content: JSON.parse(strFromU8(files["content.json"])) };
  } catch {
    throw new Error("Invalid rmod ZIP: JSON");
  }
  validatePack(pack);
  return pack;
}

// src/immersive-campaign.js
var cache = /* @__PURE__ */ new WeakMap();
var immutable = (v) => !v || typeof v !== "object" || Object.isFrozen(v) && Object.values(v).every(immutable);
var names = { colony: "Ostia \xB7 240 BCE", harbor: "Ostia \xB7 River and sea", "wartime-218": "Ostia \xB7 218 BCE" };
function immersiveContent(baseContent = DEFAULT_CONTENT) {
  if (cache.has(baseContent)) return cache.get(baseContent);
  validateContent(baseContent);
  const db = structuredClone(baseContent);
  for (const [id2, name] of Object.entries(names)) {
    const s = db.scenarios[id2];
    if (!s) continue;
    s.name = name;
    s.geography = "Ostia, Tiber delta \xB7 Latium";
    s.initial = { ...s.initial, mapSize: 64, atlasId: "ostia-castrum" };
    if (id2 === "harbor") s.initial.parcels = (s.initial.parcels ?? []).map((p) => canonicalHash(p) === canonicalHash(DEFAULT_CONTENT.scenarios.harbor.initial.parcels[0]) ? { ...p, tile: 24 * 64 + 32 } : p);
    const previous = new Map((s.initial.routes ?? []).map((r) => [r.id, r]));
    s.initial.routes = Array.from({ length: 8 }, (_, id3) => ({ id: id3, capacity: id3 === 7 ? 1350 : 500 + id3 % 4 * 100, travelDays: 6 + id3 % 4 * 3, closedUntil: 0, ...previous.get(id3), type: id3 === 7 ? "river" : "road" }));
  }
  delete db.hash;
  db.hash = canonicalHash(db);
  validateContent(db);
  deepFreeze2(db);
  if (immutable(baseContent)) cache.set(baseContent, db);
  cache.set(db, db);
  return db;
}
function makeOstiaMap(w) {
  const size = 64, tiles = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const bank = 23 + Math.floor((32 - x) / 8);
    let terrain = y >= bank - 1 && y <= bank || x < 10 && y > 53 + x ? "water" : "grass";
    if (x >= 47 && x <= 54 && y >= 39 && y <= 46 || x >= 16 && x <= 23 && y >= 43 && y <= 50 || x >= 2 && x <= 7 && y >= 8 && y <= 15) terrain = "forest";
    if (x >= 55 && x <= 58 && y >= 48 && y <= 50) terrain = "hill";
    if (x >= 36 && x <= 56 && y >= 37 && y <= 55 && terrain === "grass") terrain = "field";
    const owner = terrain === "field" ? "private" : "public", id2 = y * size + x;
    tiles.push({ id: id2, x, y, terrain, owner, road: false, building: null, fertility: 75 + roll(w, "soil", id2, 25) });
  }
  w.map = { width: size, height: size, tiles };
  const at2 = (x, y) => tiles[y * size + x];
  const local = (u, v) => [32 + Math.round((883 * u + 469 * v) / 1e3), 32 + Math.round((-469 * u + 883 * v) / 1e3)];
  const lane = (a, b) => {
    let [x, y] = a;
    const [ex, ey] = b, dx = Math.abs(ex - x), dy = Math.abs(ey - y), sx = x < ex ? 1 : -1, sy = y < ey ? 1 : -1;
    let error = dx - dy;
    const mark = () => {
      const t = at2(x, y);
      if (t.terrain !== "water") {
        t.road = true;
        t.owner = "public";
        if (t.terrain === "field") t.terrain = "grass";
      }
    };
    mark();
    while (x !== ex || y !== ey) {
      const e = 2 * error;
      if (e > -dy && x !== ex) {
        error -= dy;
        x += sx;
        mark();
      }
      if (e < dx && y !== ey) {
        error += dx;
        y += sy;
        mark();
      }
    }
  };
  lane(local(-6, 0), local(6, 0));
  lane(local(0, -4), local(0, 4));
  lane([32, 32], [32, 24]);
  lane([37, 29], [61, 24]);
  lane([34, 36], [43, 61]);
  lane([38, 46], [55, 47]);
  const put2 = (x, y, type, owner = "public") => {
    const t = at2(x, y);
    t.owner = owner;
    t.terrain = type === "farm" ? "field" : "grass";
    t.building = { type, progress: 100, level: 1, condition: 100 };
  };
  put2(32, 32, "forum");
  put2(...local(-2, 2), "granary");
  put2(...local(2, 2), "market");
  put2(...local(0, 2), "well");
  put2(...local(0, -2), "temple", "sacred");
  const houses = [[-5, -3], [-3, -3], [-1, -3], [1, -3], [3, -3], [5, -3], [-5, 3], [-3, 3], [-1, 3], [1, 3], [3, 3], [5, 3], [-7, -1], [-7, 1], [7, -1], [7, 1], [-4, 5], [4, 5]];
  for (const p of houses) put2(...local(...p), "housing", "private");
  for (let i = 0; i < 6; i++) put2(40 + i % 3 * 3, 42 + Math.floor(i / 3) * 4, "farm", "private");
  for (let i = 0; i < 20; i++) {
    const t = at2(38 + i % 10, 39 + Math.floor(i / 10));
    t.terrain = "field";
    t.owner = "private";
    t.estateId = i;
  }
  for (const [x, y] of [[40, 27], [41, 27], [42, 27], [43, 27], [44, 27], [45, 26], [46, 26], [47, 26], [48, 26], [42, 29], [44, 29], [46, 28]]) {
    const t = at2(x, y);
    if (t.owner === "public" && t.terrain === "grass" && !t.road && !t.building && t.estateId === void 0) t.owner = "private";
  }
}

// content/sicily-coverage-v1.json
var sicily_coverage_v1_default = {
  revision: "coverage-v1",
  geography: "Inland Sicily; schematic Agyrium district, NOT surveyed ancient parcels",
  chronology: {
    startYearBCE: 73,
    endYearBCE: 63,
    eventIds: [],
    absence: "The dated events of this campaign are news that reaches the town from the province and from Rome: Verres and Apronius, the pirates, the civil wars. The grain target, the elections and the recurring pressures are gameplay and follow no dated fiscal record."
  },
  relations: [
    {
      neighbor: 0,
      name: "Herbita",
      trust: 55,
      history: "sicily-cult"
    },
    {
      neighbor: 1,
      name: "Henna",
      trust: 55,
      history: "sicily-cult"
    },
    {
      neighbor: 2,
      name: "Catina",
      trust: 55,
      history: "sicily-cult"
    },
    {
      neighbor: 3,
      name: "Syracuse",
      trust: 55,
      history: "sicily-cult"
    }
  ],
  policy: {
    annualGrain: 200,
    destination: "n3",
    history: "sicily-tithe"
  },
  requiredMarkets: [
    {
      to: "n3",
      quantity: 200,
      reason: "Annual grain mandate to the Syracuse depot",
      from: "city"
    },
    {
      from: "n0",
      to: "city",
      quantity: 1,
      reason: "Initial regional grain market access"
    },
    {
      from: "n1",
      to: "city",
      quantity: 1,
      reason: "Initial regional grain market access"
    },
    {
      from: "n2",
      to: "city",
      quantity: 1,
      reason: "Initial regional grain market access"
    },
    {
      from: "n3",
      to: "city",
      quantity: 1,
      reason: "Initial regional grain market access"
    }
  ],
  coverage: [
    {
      id: "agriculture",
      targets: [
        {
          table: "buildings",
          id: "farm",
          origin: "base"
        },
        {
          table: "crops",
          id: "grain",
          origin: "base"
        },
        {
          table: "crops",
          id: "barley",
          origin: "base"
        }
      ],
      history: [
        "agriculture"
      ],
      classification: "abstraction",
      bias: "Agronomic elite prescriptions are comparative evidence, not a survey of Agyrium.",
      abstraction: "Seed, labor, soil, weather, cattle and crop yields use authored coefficients.",
      gap: "No measured Agyrium production series or local sowing chronology."
    },
    {
      id: "transport",
      targets: [
        {
          table: "buildings",
          id: "road",
          origin: "base"
        },
        {
          table: "buildings",
          id: "landing",
          origin: "base"
        }
      ],
      history: [
        "road",
        "landing",
        "neighbors",
        "sicily-cult"
      ],
      classification: "inferred",
      bias: "Roman and elite agronomic perspectives do not establish surveyed Sicilian routes.",
      abstraction: "Directed cargo, finite capacity, freight, closure and arrival use schematic roads and distances.",
      gap: "No archaeological route calibration or period-specific transport chronology."
    },
    {
      id: "storage",
      targets: [
        {
          table: "buildings",
          id: "granary",
          origin: "base"
        }
      ],
      history: [
        "granary"
      ],
      classification: "abstraction",
      bias: "Owner-oriented storage advice is not evidence of this public grain system.",
      abstraction: "Separate public/private stocks and spoilage are model rules.",
      gap: "No Agyrium granary inventory."
    },
    {
      id: "exchange",
      targets: [
        {
          table: "buildings",
          id: "market",
          origin: "base"
        }
      ],
      history: [
        "market"
      ],
      classification: "abstraction",
      bias: "Agronomic accounts privilege owners, not household purchasing power.",
      abstraction: "Wealth, debt, food access and price solver are analytical rules.",
      gap: "No local price series or quantified household accounts."
    },
    {
      id: "cult",
      targets: [
        {
          table: "buildings",
          id: "temple",
          origin: "base"
        }
      ],
      history: [
        "temple",
        "sicily-cult"
      ],
      classification: "inferred",
      bias: "Cicero is a partisan prosecutor; Henna testimony is not an Agyrium cult calendar.",
      abstraction: "Paid food, visitors and lost work are finite model flows; cult officers are composites.",
      gap: "No attested Agyrium sanctuary or festival date."
    },
    {
      id: "resources",
      targets: [
        {
          table: "buildings",
          id: "quarry",
          origin: "base"
        },
        {
          table: "buildings",
          id: "forester",
          origin: "base"
        },
        {
          table: "buildings",
          id: "mine",
          origin: "base"
        },
        {
          table: "buildings",
          id: "smithy",
          origin: "base"
        }
      ],
      history: [
        "resources"
      ],
      classification: "abstraction",
      bias: "Elite revenue accounts are not extraction accounts for this locality.",
      abstraction: "Finite deposits, timber regeneration and recipes compress ownership and processing.",
      gap: "No calibrated local ore, fuel or woodland quantities."
    },
    {
      id: "herds",
      targets: [
        {
          table: "buildings",
          id: "pasture",
          origin: "base"
        }
      ],
      history: [
        "pasture"
      ],
      classification: "abstraction",
      bias: "Agronomic owner prescriptions do not reconstruct local herds.",
      abstraction: "Cattle traction, wool, meat, disease and grazing use aggregate stocks.",
      gap: "No Agyrium herd census or measured ecological parameters."
    },
    {
      id: "health",
      targets: [
        {
          table: "buildings",
          id: "well",
          origin: "base"
        },
        {
          table: "buildings",
          id: "clinic",
          origin: "base"
        },
        {
          table: "buildings",
          id: "firewatch",
          origin: "base"
        }
      ],
      history: [
        "well",
        "health"
      ],
      classification: "abstraction",
      bias: "Later water and siting advice is not proof of a municipal clinic or watch.",
      abstraction: "Nutrition, hazard damage, building protection and recovery use authored rules.",
      gap: "No local disease series or attested clinic institution."
    },
    {
      id: "property",
      targets: [
        {
          table: "buildings",
          id: "housing",
          origin: "base"
        },
        {
          table: "buildings",
          id: "forum",
          origin: "base"
        }
      ],
      history: [
        "property",
        "people",
        "sicily-rights"
      ],
      classification: "abstraction",
      bias: "Elite property writing and prosecution rhetoric do not give a civic charter.",
      abstraction: "Consensual acquisitions, leases, household debt, elections and tenure are simplified; no coercive levy or tithe editing.",
      gap: "No Agyrium charter, election schedule or reconstructed households."
    },
    {
      id: "provincial-government",
      targets: [
        {
          table: "offices",
          id: "sicilian-delegate",
          origin: "sicily-community"
        },
        {
          table: "scenarios",
          id: "sicily-agyrium",
          origin: "sicily-community"
        }
      ],
      history: [
        "sicily-tithe",
        "sicily-rights",
        "sicily-cult"
      ],
      classification: "disputed",
      bias: "Cicero In Verrem II.3.12\u201315 and 67\u201374 is partisan prosecution rhetoric; second-action speeches were published, not delivered. Pointers are editorial leads, not newly collated passages.",
      abstraction: "Initial regional trust 55 is invented. The grain delegation, 200-unit annual mandate to the Syracuse depot, generic fiscal share and 360-day calendar are game rules, not attested quantities or chronology.",
      gap: "No 73 BCE period-specific fiscal events are implemented. Annual elections, transport pressure and the mandate are generic mechanics, not dated Verres episodes."
    }
  ]
};

// src/provincial-scenario.js
var SICILY_ID = "sicily-agyrium";
var sources = ["Cicero, In Verrem II.3.67\u201374: https://www.attalus.org/cicero/verres23_2.html", "Cicero, In Verrem II.3.12\u201315: https://www.attalus.org/cicero/verres23.html", "Cicero, In Verrem II.4.106\u2013115 (Ceres at Henna): https://www.attalus.org/cicero/verres24_3.html"];
var SICILY_PACK = deepFreeze2({ manifest: { id: "sicily-community", version: "1.0.0", dependencies: {} }, content: {
  offices: { "sicilian-delegate": { name: "Agyrium civic grain delegate (gameplay office)", capabilities: ["construct", "spend", "trade", "ritual"], termDays: 360 } },
  scenarios: { [SICILY_ID]: { id: SICILY_ID, name: "Agyrium \xB7 Sicily, 73 BCE", startYearBCE: 73, geography: "Inland Sicily; schematic Agyrium district, NOT surveyed ancient parcels", office: "sicilian-delegate", history: ["sicily-tithe", "sicily-rights", "sicily-cult"], climate: "normal", initial: { treasury: 3800, grain: 6400, timber: 240, stone: 220, taxRate: 10, routes: Array.from({ length: 8 }, (_, id2) => ({ id: id2, type: "road", capacity: 700 + id2 % 4 * 150, travelDays: 5 + id2 % 4 * 3, closedUntil: 0 })) } } },
  history: {
    "sicily-tithe": { title: "Agyrium and the tithe collector", classification: "disputed", yearBCE: 73, geography: "Agyrium, Sicily", text: "Cicero alleges that Apronius and Verres coerced Agyrium into collective collection and a huge supplementary grain payment (II.3.67\u201374). He names Apollodorus Pyragrus as a leading witness. This is prosecution rhetoric; the second-action speeches were published without being delivered. The game starts in 73 BCE as a composite of the governorship. Ten percent is a simplified lawful baseline, NOT the alleged bonus. Grain units, prices, mandates and freight are authored gameplay values.", sources },
    "sicily-rights": { title: "Local rights under provincial power", classification: "abstraction", text: "Sicilian communities had differing treaty, exemption and tithe statuses (II.3.12\u201315); Sicilian towns paid on different terms. Agyrium is a tithe-paying case. You manage civic grain and works, with less power than a Roman colonial duumvirate: no dilectus, no power to rewrite the tithe, and no general power to adjudicate private tenure; consensual lease registration remains available through works and trade powers. Private land cannot simply become public; consensual acquisition remains available. Leases, actors other than Apollodorus and household groups are composites. Roman class labels and names are replaced, but underlying social categories and annual elections remain engine abstractions.", sources },
    "sicily-cult": { title: "Cult, food and work", classification: "inferred", text: "Cicero II.4.106\u2013115 describes the importance of Ceres at Henna. A Demeter/Kore gathering in this district is a regional inference. Ritual commands consume actual food, pay services and interrupt work. Local cult officials are invented composites. Map geometry and route lengths are schematic; Herbita, Henna, Catina and Syracuse are named contacts on a schematic network.", sources }
  }
} });
function provincialDuty(w) {
  const year2 = Math.floor(w.day / 360), shipments = (w.logistics?.shipments ?? []).filter((s) => s.purpose !== "aid" && s.commodity === "grain" && s.to === "n3" && Math.floor(s.depart / 360) === year2);
  const dispatched = shipments.reduce((n, s) => n + s.quantity, 0), delivered = shipments.filter((s) => s.status === "arrived").reduce((n, s) => n + s.quantity, 0);
  const required = w.content.scenarioContracts?.[SICILY_ID]?.policy.annualGrain ?? 200;
  return { year: year2, required, dispatched, delivered, remaining: Math.max(0, required - dispatched) };
}
var cache2 = /* @__PURE__ */ new WeakMap();
function provincialContent(base2 = DEFAULT_CONTENT, { revision } = {}) {
  if (revision !== void 0) {
    if (revision !== "coverage-v1") throw new Error("Unknown scenario coverage revision");
    const released = provincialContent(base2);
    if (released.scenarioContracts?.[SICILY_ID]?.revision === revision) return released;
    const db2 = structuredClone(released), origin = db2.packs.find((m) => m.id === SICILY_PACK.manifest.id);
    db2.scenarioContracts = { ...db2.scenarioContracts, [SICILY_ID]: { ...structuredClone(sicily_coverage_v1_default), origin: { kind: "pack", id: origin?.id, version: origin?.version, contentHash: origin?.contentHash } } };
    delete db2.hash;
    db2.hash = canonicalHash(db2);
    validateContent(db2);
    return deepFreeze2(db2);
  }
  if (cache2.has(base2)) return cache2.get(base2);
  validateContent(base2);
  if (base2.scenarios[SICILY_ID]) return base2;
  const db = structuredClone(base2);
  for (const table of ["offices", "scenarios", "history"]) Object.assign(db[table], structuredClone(SICILY_PACK.content[table]));
  db.packs.push({ ...SICILY_PACK.manifest, contentHash: canonicalHash(SICILY_PACK.content) });
  delete db.hash;
  db.hash = canonicalHash(db);
  validateContent(db);
  deepFreeze2(db);
  cache2.set(base2, db);
  cache2.set(db, db);
  return db;
}
function initializeProvince(w) {
  if (w.options.scenario !== SICILY_ID) return;
  const contract = w.content.scenarioContracts?.[SICILY_ID];
  if (contract) for (const r of contract.relations) Object.assign(w.neighbors[r.neighbor], { name: r.name, trust: r.trust });
  else ["Herbita", "Henna", "Catina", "Syracuse"].forEach((name, i) => w.neighbors[i].name = name);
  const groups = [["Rural laboring households", "Sicilian laboring families"], ["Tenant cultivators", "Sicilian leaseholders"], ["Craft and carrying households", "Artisans and freed persons (composite)"], ["Landed civic families", "Sicilian landholders"]];
  w.cohorts.forEach((c3, i) => {
    [c3.name, c3.status] = groups[i];
    w.society.groups[i].name = c3.name;
  });
  const names2 = ["Apollodorus Pyragrus", "Damon (composite)", "Sosistratos (composite)", "Philistos (composite)", "Damatra (composite)", "Kallias (composite)"];
  w.society.actors.forEach((a, i) => a.name = names2[i]);
  w.estates.forEach((e, i) => e.name = "Agyrium holding " + (i + 1) + " (schematic)");
  const cult = ["Household offerings (composite)", "Civic Demeter/Kore gathering (inferred)", "District sanctuary gathering (inferred)", "Carriers dining association (composite)"];
  w.society.religion.networks.forEach((n, i) => n.name = cult[i]);
  w.factions.forEach((f, i) => f.name = ["Cultivator households", "Civic landholders", "Local cult attendants"][i]);
}

// src/bundled-content.js
var bundledContent = (base2) => provincialContent(immersiveContent(base2));

// src/frontier-cities.js
var frontierCity = townOf;
var cache3 = /* @__PURE__ */ new WeakMap();
function parcels(coastal2) {
  const list2 = /* @__PURE__ */ new Map();
  const p = (x, y, terrain, owner = "public", road = false, building = null) => list2.set(y * 28 + x, { tile: y * 28 + x, terrain, owner, road, building });
  if (coastal2) {
    for (let x = 22; x < 28; x++) for (let y = 16; y < 28; y++) if (y >= 25 || x >= 25 || x + y >= 47) p(x, y, "water");
    for (let y = 5; y <= 13; y++) for (let x = 18; x <= 25; x++) if (Math.hypot(x - 21.5, y - 9) + 0.8 * Math.sin(x * 1.7 + y * 2.3) < 3.3) p(x, y, "hill");
    p(24, 22, "grass", "public", true, "landing");
    for (const [x, y] of [[20, 17], [21, 17], [21, 18], [21, 19], [21, 20], [21, 21], [21, 22], [22, 22], [23, 22]]) p(x, y, "grass", "public", true);
    for (let y = 0; y < 16; y++) {
      const rx = 22 + Math.floor(y % 14 / 5);
      for (const x of [rx, rx + 1]) if (!list2.has(y * 28 + x)) p(x, y, y < 3 ? "forest" : "grass");
    }
    for (const [x, y] of [[21, 12], [21, 11], [21, 10]]) p(x, y, list2.get(y * 28 + x)?.terrain === "hill" ? "hill" : "grass", "public", true);
    p(20, 21, "grass", "public", false, "granary");
    p(21, 9, "hill", "sacred", false, "temple");
  } else {
    for (let y = 2; y <= 10; y++) for (let x = 2; x <= 10; x++) if (!(x >= 9 && y >= 9) && Math.hypot(x - 6, y - 6) + 0.8 * Math.sin(x * 1.9 + y * 1.3) < 3.6) p(x, y, "hill");
    for (let x = 15; x <= 26; x++) for (let y = 24; y <= 27; y++) if (y === 25 || y === 26) p(x, y, "water");
    for (const [x, y] of [[20, 13], [21, 13], [22, 13], [23, 13], [24, 13], [25, 13], [25, 14], [25, 15]]) p(x, y, "grass", "public", true);
    p(25, 12, "grass", "public", false, "granary");
    p(20, 12, "grass", "sacred", false, "temple");
  }
  return [...list2.values()].sort((a, b) => a.tile - b.tile);
}
function addTowns(db, test) {
  for (const [id2, c3] of Object.entries(TOWNS)) {
    if (!test(c3) || Object.hasOwn(db.scenarios, id2)) continue;
    if (c3.officeName && !Object.hasOwn(db.offices, c3.office)) db.offices[c3.office] = { name: c3.officeName, capabilities: ["construct", "spend", "tax", "trade", "ritual", "levy"], termDays: 360 };
    const site = c3.map ? { mapSize: 64, atlasId: c3.atlas } : { parcels: parcels(c3.coastal) };
    db.scenarios[id2] = { id: id2, name: c3.name, geography: c3.geography, office: c3.office, startYearBCE: c3.start, history: [], climate: c3.climate, initial: { ...c3.initial, ...site, routes: c3.routes.map(([type, capacity, travelDays], i) => ({ id: i + 4, type, capacity, travelDays, closedUntil: 0 })) } };
  }
}
function frontierContent(base2) {
  if (cache3.has(base2)) return cache3.get(base2);
  const db = structuredClone(base2);
  addTowns(db, (c3) => !c3.map);
  delete db.hash;
  db.hash = canonicalHash(db);
  validateContent(db);
  const result = deepFreeze2(db);
  cache3.set(base2, result);
  cache3.set(result, result);
  return result;
}
function nameFrontierNeighbors(w) {
  const c3 = frontierCity(w.options.scenario);
  if (c3 && w.content.scenarios[w.options.scenario].office === c3.office) w.neighbors.forEach((n, i) => n.name = c3.neighbors[i]);
}

// src/expansion.js
var work2 = (name, role3, cost, timber, stone, days, description, history, extra = {}) => ({ name, cost, timber, stone, days, description, history, placeable: true, role: role3, visual: role3, ...extra });
var WORKS = Object.freeze({
  harbor: work2(
    "Stone quay",
    "harbor",
    260,
    60,
    70,
    30,
    "Works as a landing, carries 30% more by water (two quays: 60%) and keeps river traffic moving in storms.",
    "Quays of concrete and stone lined Roman ports; Cosa\u2019s harbour moles used hydraulic concrete.",
    { adjacentTerrain: "water" }
  ),
  shipyard: work2(
    "Shipyard",
    "shipyard",
    220,
    80,
    30,
    28,
    "Each month spends 6 timber to restore every water route by 10 condition.",
    "Ship-sheds (navalia) built and repaired hulls on slipways.",
    { adjacentTerrain: "water" }
  ),
  fishery: work2(
    "Fish-salting works",
    "fishery",
    150,
    25,
    40,
    20,
    "Salted fish and fish sauce earn the treasury 24 coins a month.",
    "Salting vats for fish and garum stood beside Cosa\u2019s port lagoon.",
    { adjacentTerrain: "water" }
  ),
  tower: work2(
    "Watchtower",
    "tower",
    140,
    20,
    45,
    22,
    "Each tower makes roads and coasts 6% safer (up to three) and shortens wartime road closures by a quarter (up to half).",
    "Towers punctuated colonial walls such as Cosa\u2019s and watched the roads."
  ),
  barracks: work2(
    "Drill ground",
    "barracks",
    230,
    40,
    50,
    30,
    "Trained men: each drill ground cuts the labour a dilectus takes by a fifth (up to two).",
    "Colonies supplied soldiers to Rome; drilled citizens served more efficiently."
  )
});
var MAPS = { "sicily-agyrium": "agyrium-height", ...Object.fromEntries(Object.entries(TOWNS).map(([id2, t]) => [id2, t.atlas])) };
var cache4 = /* @__PURE__ */ new WeakMap();
function expandedContent(base2) {
  if (cache4.has(base2)) return cache4.get(base2);
  const db = structuredClone(base2);
  for (const [id2, d] of Object.entries(WORKS)) if (!Object.hasOwn(db.buildings, id2)) db.buildings[id2] = structuredClone(d);
  addTowns(db, (t) => t.map);
  for (const [id2, atlasId] of Object.entries(MAPS)) {
    const s = db.scenarios[id2];
    if (!s || s.initial.mapSize === 64) continue;
    s.initial = { ...s.initial, mapSize: 64, atlasId };
    delete s.initial.parcels;
  }
  for (const c3 of Object.values(db.scenarioContracts ?? {})) if (!c3.coverage.some((r) => r.id === "expansion-works")) c3.coverage.push({
    id: "expansion-works",
    targets: Object.keys(WORKS).map((id2) => ({ table: "buildings", id: id2, origin: "expansion" })),
    history: [],
    classification: "abstraction",
    bias: "Port, shipyard, fish-salting, tower and drill-ground works are generic Roman forms of the period.",
    abstraction: "Each work applies a fixed capacity, security, labour or income effect.",
    gap: "No site-specific evidence for these works in this district."
  });
  delete db.hash;
  db.hash = canonicalHash(db);
  validateContent(db);
  const result = deepFreeze2(db);
  cache4.set(base2, result);
  cache4.set(result, result);
  return result;
}

// src/server.js
import { pathToFileURL } from "node:url";
import { resolve, dirname } from "node:path";

// src/network.js
import { deflateRawSync } from "node:zlib";

// src/sea-lanes.js
var WAYPOINTS = Object.freeze({
  gades: [-6.6, 36.3],
  pillars: [-5.4, 35.95],
  alboran: [-1.2, 36.5],
  palos: [0, 37.9],
  iberus: [1.6, 40.7],
  lion: [4.2, 42.7],
  ligurian: [8.6, 43.6],
  corsica: [9.9, 42.6],
  tyrrhenian: [12, 41.2],
  campania: [13.8, 40.4],
  lipari: [15.2, 38.6],
  messina: [15.7, 38.1],
  lilybaeum: [12.2, 37.8],
  sardinia: [9.4, 38.6],
  africa: [10.6, 37.2],
  syrtis: [15.5, 34],
  pachynus: [15.3, 36.5],
  tarentine: [17.4, 39.6],
  iapygia: [18.6, 39.7],
  otranto: [19, 40.6],
  adriatic: [16.6, 42.6],
  histria: [13.3, 45],
  ionian: [20.3, 38.2],
  gulf: [22.6, 38.1],
  taenarum: [22.5, 36.3],
  malea: [23.3, 36.3],
  saronic: [23.4, 37.6],
  cyclades: [25.3, 37.3],
  icaria: [26.6, 37.6],
  carpathian: [27.6, 36.1],
  crete: [24, 34.6],
  libyan: [26.5, 32.8],
  pharos: [29.8, 31.4],
  cyprus: [32.6, 34.4],
  phoenicia: [35, 33.4]
});
var LANES = Object.freeze([
  ["gades", "pillars"],
  ["pillars", "alboran"],
  ["alboran", "palos"],
  ["palos", "iberus"],
  ["iberus", "lion"],
  ["lion", "ligurian"],
  ["ligurian", "corsica"],
  ["corsica", "tyrrhenian"],
  ["lion", "sardinia"],
  ["palos", "sardinia"],
  ["sardinia", "africa"],
  ["sardinia", "tyrrhenian"],
  ["sardinia", "lilybaeum"],
  ["tyrrhenian", "campania"],
  ["campania", "lipari"],
  ["lipari", "messina"],
  ["campania", "lilybaeum"],
  ["lipari", "lilybaeum"],
  ["lilybaeum", "africa"],
  ["lilybaeum", "pachynus"],
  ["africa", "syrtis"],
  ["messina", "pachynus"],
  ["messina", "tarentine"],
  ["pachynus", "syrtis"],
  ["pachynus", "ionian"],
  ["pachynus", "crete"],
  ["tarentine", "iapygia"],
  ["iapygia", "otranto"],
  ["iapygia", "ionian"],
  ["otranto", "adriatic"],
  ["adriatic", "histria"],
  ["otranto", "ionian"],
  ["ionian", "gulf"],
  ["ionian", "taenarum"],
  ["taenarum", "malea"],
  ["taenarum", "crete"],
  ["malea", "saronic"],
  ["malea", "cyclades"],
  ["saronic", "cyclades"],
  ["cyclades", "icaria"],
  ["cyclades", "carpathian"],
  ["icaria", "carpathian"],
  ["crete", "carpathian"],
  ["crete", "libyan"],
  ["syrtis", "libyan"],
  ["libyan", "pharos"],
  ["carpathian", "pharos"],
  ["carpathian", "cyprus"],
  ["cyprus", "phoenicia"],
  ["pharos", "phoenicia"]
]);
var RAD = Math.PI / 180;
function kilometres([lon1, lat1], [lon2, lat2]) {
  const a = Math.sin((lat2 - lat1) * RAD / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin((lon2 - lon1) * RAD / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
var NAMES = Object.keys(WAYPOINTS);
var LEGS = (() => {
  const d = Object.fromEntries(NAMES.map((a) => [a, Object.fromEntries(NAMES.map((b) => [b, a === b ? 0 : Infinity]))]));
  for (const [a, b] of LANES) d[a][b] = d[b][a] = kilometres(WAYPOINTS[a], WAYPOINTS[b]);
  for (const k of NAMES) for (const a of NAMES) for (const b of NAMES) if (d[a][k] + d[k][b] < d[a][b]) d[a][b] = d[a][k] + d[k][b];
  return d;
})();
function passage(from, to) {
  let best = { km: Infinity };
  for (const m of from.via) for (const n of to.via) {
    const km = m === n ? kilometres(from.at, to.at) : kilometres(from.at, WAYPOINTS[m]) + LEGS[m][n] + kilometres(WAYPOINTS[n], to.at);
    if (km < best.km) best = { km, m, n };
  }
  return best;
}
var seaKilometres = (from, to) => passage(from, to).km;
var SAILING_KM_PER_DAY = 110;
var sailingDays = (from, to) => Math.ceil(seaKilometres(from, to) / SAILING_KM_PER_DAY) + 2;

// src/legal-population.js
var POPULATION_REVISION = "legal-populations-v1";
var latinCivic = (w) => w.options.governanceRevision === "republican-governance-v1" && (townOf(w.options.scenario)?.profile === "latin-colony" || w.options.scenario === "italian-allied-town" || w.options.founding?.charter === "latin") && !w.settlement?.realm?.municipium;
var legalPopulations = (w) => w.options.populationRevision === POPULATION_REVISION;
function validatePopulationOptions(o) {
  if (Object.hasOwn(o, "populationRevision") && (o.populationRevision !== POPULATION_REVISION || o.contractRevision !== "contracts-v1")) throw new Error("Legal populations require contracts-v1 and a known population revision");
}
function populationRights(w, g) {
  if (!legalPopulations(w)) return null;
  const free = g.legalCondition !== "enslaved", local = w.options.scenario === "sicily-agyrium";
  const citizen = latinCivic(w) ? ["local", "latin"].includes(g.citizenship) : g.citizenship === "roman" || local && g.citizenship === "local";
  return { contract: free, property: free, credit: free, independentMovement: free, ballot: free && citizen, office: free && citizen && g.legalCondition === "freeborn", ritual: true, foodRelief: true };
}
function initializeLegalPopulation(w) {
  if (!legalPopulations(w)) return;
  const s = w.society, local = w.options.scenario === "sicily-agyrium";
  for (const g of s.groups) Object.assign(g, { legalCondition: g.cohort === 2 ? "freed" : "freeborn", citizenship: local ? "local" : latinCivic(w) ? "latin" : g.cohort === 1 ? "latin" : "roman", controller: null, hungryMonths: 0 });
  function partition(source, count2, name, condition, citizenship, controller = null) {
    const child = { ...structuredClone(source), id: "g" + s.nextGroup++, name, count: count2, legalCondition: condition, citizenship, controller };
    for (const k of ["wealth", "debt", "inventory"]) {
      child[k] = Math.floor(source[k] * count2 / source.count);
      source[k] -= child[k];
    }
    source.count -= count2;
    s.groups.push(child);
    for (const n of s.religion.networks) if (n.members.includes(source.id)) n.members.push(child.id);
    return child;
  }
  partition(s.groups[0], local ? 45 : 25, "Peregrine working households", "freeborn", "peregrine");
  partition(s.groups[2], 10, "Peregrine liberti and libertae", "freed", "peregrine");
  const enslaved = partition(s.groups[0], local ? 70 : 55, "Enslaved people in dependent households", "enslaved", "none", "g3");
  s.groups[0].debt += enslaved.debt;
  enslaved.debt = 0;
  partition(s.groups[0], 20, "Freed wage-working households", "freed", local ? "local" : latinCivic(w) ? "latin" : "roman");
  partition(s.groups[3], 5, "Prosperous freed households", "freed", local ? "local" : latinCivic(w) ? "latin" : "roman");
  s.groups[2].name = "Freedmen and freedwomen \xB7 artisan households";
  s.memories.push({ id: s.nextMemory++, day: w.day, kind: "legalPopulation", text: "Legal population register opened: status, citizenship and wealth are tracked separately.", parties: [] });
}

// src/crop-calendars.js
var freeze = (value) => {
  if (value && typeof value === "object") {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};
var EVIDENCE_PROFILE = "mediterranean-v1";
var LEGACY_EVIDENCE_PROFILE = "legacy-v1";
var EVIDENCE_PROFILES = Object.freeze([LEGACY_EVIDENCE_PROFILE, EVIDENCE_PROFILE]);
function evidenceProfileOf(w) {
  const selected = w?.options?.evidenceProfile;
  const profile = selected === void 0 ? LEGACY_EVIDENCE_PROFILE : selected;
  if (!EVIDENCE_PROFILES.includes(profile)) throw new Error("Unknown evidence profile");
  if (profile !== LEGACY_EVIDENCE_PROFILE && w?.options?.rules !== "living") throw new Error("Evidence profile requires living rules");
  return profile;
}
var CALENDAR_SOURCES = freeze({
  varro: {
    title: "Varro, Res rusticae, Book 1",
    date: "37 BCE",
    url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Varro/de_Re_Rustica/1*.html",
    limitations: "Late-Republican elite agronomic dialogue; third-century smallholders are inferred from it. Seasonal and regional variation is explicit."
  },
  columella: {
    title: "Columella, De re rustica, Book 2",
    date: "First century CE",
    url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Columella/de_Re_Rustica/2*.html",
    limitations: "Imperial prescriptive estate management, centuries later than these campaigns. Not direct evidence for local Republican crop dates."
  },
  cato: {
    title: "Cato, De agri cultura, 64\u201365",
    date: "Second century BCE",
    url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Cato/De_Agricultura/C*.html",
    limitations: "Prescriptive advice on picking and processing olives at ripeness; it does not supply the numerical harvest window used here."
  }
});
var citation = (source, passage3, paraphrase) => ({ source, passage: passage3, paraphrase });
var cereal = [citation("varro", "1.32, 1.34", "Harvest belongs after the solstice; sowing begins after the autumnal equinox."), citation("columella", "2.8\u20139; 2.20", "Autumn sowing is preferred in temperate places; reap mature cereals and account for climate.")];
var crop = (label, sowing, harvest2, harvestDay, citations) => ({
  label,
  sowing,
  harvest: harvest2,
  harvestDay,
  citations,
  classification: "seasonal-reconstruction",
  geography: "Temperate Mediterranean lowlands; an Italian agronomic analogue for Sicily",
  limitations: "Inclusive windows and the single output day are gameplay approximations. No altitude, cultivar, rainfall or intercalation model. Sowing windows are advisory; production remains one annual pulse."
});
var MEDITERRANEAN_CALENDAR = freeze({
  id: EVIDENCE_PROFILE,
  version: 1,
  yearDays: 360,
  chronology: "Idealised seasonal year, kept apart from the Republican civil calendar. Roman years did not uniformly begin in March throughout this period.",
  crops: {
    grain: crop("Winter wheat / bulk grain", [[211, 270]], [91, 150], 120, cereal),
    barley: crop("Autumn barley", [[211, 270]], [76, 120], 100, [citation("columella", "2.9", "Barley has its own sowing treatment and is cut sooner than other wheat-like grains."), ...cereal]),
    beans: crop("Field beans", [[241, 270], [331, 360]], [91, 135], 110, [citation("varro", "1.32, 1.34", "Beans are pulled in the summer harvest period; sowing at the setting of the Pleiades is preferred."), citation("columella", "2.10.8\u20139", "Autumn sowing is preferred; a lower-yielding three-month variety may be sown in February. The February window is the alternative; autumn sowing is the principal crop.")]),
    millet: crop("Spring millet / panic", [[1, 60]], [151, 210], 180, [citation("columella", "2.9", "Millet and panic are sown in spring, unlike the principal winter cereals. The later summer output window is a model inference from this passage.")]),
    grapes: crop("Grapes / vintage", [], [181, 240], 215, [citation("varro", "1.34.2", "Vintage falls between the autumnal equinox and the setting of the Pleiades. The broader two-month game window allows regional variation.")]),
    olives: crop("Olives / oil crop", [], [241, 300], 275, [citation("cato", "64\u201365", "Collect ripe olives promptly and process without delay. The late-autumn/winter window is a seasonal modelling choice; Cato gives no day.")])
  }
});
function cropCalendarOf(w, cropId) {
  if (evidenceProfileOf(w) !== EVIDENCE_PROFILE) return null;
  return Object.hasOwn(MEDITERRANEAN_CALENDAR.crops, cropId) ? MEDITERRANEAN_CALENDAR.crops[cropId] : null;
}
function calendarHarvestDay(w, definition, cropId) {
  const profile = evidenceProfileOf(w);
  if (profile !== EVIDENCE_PROFILE) return null;
  const id2 = cropId ?? Object.entries(w.content?.crops ?? {}).find(([, value]) => value === definition)?.[0];
  return cropCalendarOf(w, id2)?.harvestDay ?? definition.harvestDay;
}

// src/chronicle-evidence.js
var freeze2 = (value) => {
  if (value && typeof value === "object") {
    Object.values(value).forEach(freeze2);
    Object.freeze(value);
  }
  return value;
};
var CHRONICLE_EVIDENCE_VERSION = 1;
var CHRONICLE_SOURCES = freeze2({
  polybius: { title: "Polybius, Histories", date: "Second century BCE", url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Polybius/home.html", limitations: "Elite Greek observer with Roman aristocratic connections, writing after some of the events; portions survive only in excerpts." },
  livy: { title: "Livy, Ab urbe condita", date: "Late first century BCE / early first century CE", url: "https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.02.0126", limitations: "Later annalistic narrative with moral and Roman civic framing; speeches are literary constructions, and early books and summaries have uneven evidential value." },
  plutarch: { title: "Plutarch, Parallel Lives", date: "Late first / early second century CE", url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Plutarch/Lives/home.html", limitations: "Late moral biography written long after the events; anecdotes and totals require caution." },
  pliny: { title: "Pliny, Natural History", date: "First century CE", url: "https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.02.0137", limitations: "Later encyclopedic compilation; monetary totals and dates are retrospective." },
  cil: { title: "Senatus consultum de Bacchanalibus (CIL I\xB2 581)", date: "186 BCE", url: "https://www.attalus.org/docs/cil/i_581.html", limitations: "Surviving official prescriptive decree, from the Roman authority\u2019s viewpoint; does not establish the truth of Livy\u2019s accusations against worshippers." },
  cicero: { title: "Cicero, Speeches and Letters (In Verrem, Pro Sestio, Ad Atticum)", date: "70\u201344 BCE", url: "https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.02.0018", limitations: "Contemporary but partisan: prosecution speeches and private letters argue a case; figures for exactions are the prosecutor\u2019s." },
  appian: { title: "Appian, Civil Wars", date: "Second century CE", url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Appian/Civil_Wars/home.html", limitations: "Later Greek narrative drawing on lost sources; sums and timings are approximate." },
  caesar: { title: "Caesar, The Civil War", date: "c. 48\u201347 BCE", url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/home.html", limitations: "Self-justifying account by a combatant." },
  diodorus: { title: "Diodorus Siculus, Library of History", date: "c. 60\u201330 BCE", url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Diodorus_Siculus/home.html", limitations: "Universal history by a native of Agyrium; local pride colours his notices of the town." },
  strabo: { title: "Strabo, Geography", date: "Early first century CE", url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Strabo/home.html", limitations: "A geographer writing under Augustus and Tiberius from earlier authors; anecdotes about treasure and trade are colourful and not independently checked." },
  rrc: { title: "M. H. Crawford, Roman Republican Coinage (1974), chronology of the denarius", date: "Modern numismatic reconstruction", url: "https://numismatics.org/crro/", limitations: "The conventional c. 211 BCE introduction relies on archaeological and numismatic interpretation, including Morgantina; exact chronology remains scholarly reconstruction. CRRO is a type catalogue; the excavation report is the primary record." }
});
var anchors = {
  sardinia: ["polybius", "1.88", "Sardinia, Rome and Carthage", "Polybius describes the coercive acquisition of Sardinia and calls it unjust (3.28); he does not mention Corsica."],
  janus: ["plutarch", "Numa 20", "Rome, shrine of Janus", "Livy 1.19 explains the shrine but does not establish the closure in 235 BCE. Plutarch recalls the post-First-Punic-War closure; the assigned year is conventional chronology."],
  "flaminius-land": ["polybius", "2.21", "Ager Gallicus, Adriatic Italy", "Polybius is hostile to Flaminius\u2019s popular politics; local settler choices in this game are invented."],
  illyria: ["polybius", "2.8\u201312", "Adriatic and Illyria", "Roman justification and the portrayal of Teuta reflect a hostile narrative."],
  "illyria-peace": ["polybius", "2.12", "Illyria and Rome", "Peace terms do not establish a quantified improvement in every Adriatic trade route."],
  praetors: ["livy", "Periocha 20", "Rome, Sicily and Sardinia", "A compressed summary attesting institutional expansion; provincial administration and local tax rates are inferred."],
  gauls: ["polybius", "2.23\u201324", "Italy", "Manpower figures and coalition totals are debated; no game population derives directly from them."],
  telamon: ["polybius", "2.27\u201331", "Telamon, Etruria", "Victory is attested; faction support changes are invented."],
  "via-flaminia": ["livy", "Periocha 20", "Rome and road to the Adriatic", "An attested public work does not prove that all local roads gained the same capacity."],
  saguntum: ["livy", "21.6\u201315", "Saguntum, Iberia; Rome and Carthage", "Embassies and speeches are narrated retrospectively from a Roman perspective."],
  "lex-claudia": ["livy", "21.63", "Roman senators and their sons", "The restriction concerns ships above a stated capacity; elite commerce by other means went on."],
  "punic-war": ["livy", "21.18", "Rome and Carthage", "The declaration scene is literary narrative; a municipal tax demand at this moment is a game device."],
  trebia: ["polybius", "3.71\u201374", "Trebia, northern Italy", "The winter battle is attested; the exact game day and local grain demand are not."],
  fabius: ["livy", "22.8\u201312", "Rome and central Italy", "The response to Trasimene is compressed; quantified route closures are invented."],
  cannae: ["livy", "22.47\u201357", "Cannae, Apulia; Rome", "Ancient casualty totals vary; the effects on this town are the game\u2019s."],
  volones: ["livy", "22.57", "Rome", "Livy reports the purchase and arming of eight thousand enslaved volunteers; this does not make enslavement voluntary."],
  "lex-oppia": ["livy", "34.1\u20138", "Roman citizens", "The law is discussed in the later debate about repeal; the game omits exceptions and legal complexity."],
  "double-tributum": ["livy", "23.31", "Rome", "A wartime dilectus is attested; game payment levels and household incidence are invented."],
  "fleet-gifts": ["livy", "24.11", "Roman households and fleet", "Census-based obligations are compressed into a local grain petition."],
  syracuse: ["livy", "25.23\u201331", "Syracuse, Sicily; Rome", "Conquest and removal of art are told by the conquerors\u2019 tradition; the positive support modifier is a game assumption."],
  "hannibal-rome": ["livy", "26.7\u201311", "Rome and Capua, Italy", "March and Roman alarm are attested; closure of particular local roads is a counterfactual model consequence."],
  denarius: ["rrc", "Introduction of the denarius, conventionally c. 211 BCE; Morgantina finds", "Rome and Morgantina, Sicily", "A numismatic reconstruction; the placement within the year is the game\u2019s."],
  "dear-grain": ["polybius", "9.11a", "Rome and Ptolemaic Egypt", "An excerpt on a Roman grain embassy; Italian prices and this town\u2019s shortage are inferred from it."],
  "twelve-colonies": ["livy", "27.9\u201310", "Latin colonies in Italy", "Colonial refusal is narrated from Rome; faction reactions in the game are invented."],
  metaurus: ["livy", "27.46\u201351", "Metaurus, Italy", "Battle and Hasdrubal\u2019s death are attested; local morale numbers are not."],
  "magna-mater": ["livy", "29.10\u201314", "Pessinus, Ostia and Rome", "A Roman religious narrative explains the transfer; the town-wide support change is the game\u2019s."],
  zama: ["polybius", "15.9\u201316", "North Africa", "Victory is attested; local Italian faction effects are invented."],
  "peace-201": ["polybius", "15.18", "Rome and Carthage", "Treaty terms are distinct from the game\u2019s invented offer of forty settlers."],
  "macedon-2": ["livy", "31.6\u20138", "Rome and Macedonia", "The voting narrative is retrospective; the exact game dilectus is invented."],
  cynoscephalae: ["polybius", "18.20\u201327; 18.46", "Thessaly and Greece", "The battle in 197 and proclamation of Greek freedom in 196 are distinct events compressed into one report."],
  "maritime-colonies": ["livy", "34.45", "Coasts of Italy", "Colonial foundations do not establish that settlers applied to this simulated town."],
  antiochus: ["livy", "36.15\u201319", "Greece and Rome", "The war\u2019s opening and Thermopylae are compressed into one assigned day."],
  magnesia: ["livy", "37.37\u201345; 38.38", "Asia Minor", "The battle (190/189 in differing modern chronologies) and settlement at Apamea in 188 are compressed."],
  bacchanalia: ["cil", "CIL I\xB2 581; compare Livy 39.8\u201319", "Italy; surviving copy from Tiriolo", "The decree regulates assemblies and authorisation; Livy\u2019s sensational allegations are reported as his."],
  "cato-censor": ["livy", "39.42\u201344", "Rome", "The censorship is attested; dating the farming handbook and applying the measures locally require separate evidence."],
  "macedon-3": ["livy", "42.30\u201336", "Rome and Macedonia", "Roman narrative of war preparations, told from Rome\u2019s side."],
  pydna: ["plutarch", "Aemilius 16\u201322", "Pydna, Macedonia", "Later biography; the game day is set near the reconstructed battle date."],
  "cosa-ships": ["livy", "22.11.6", "Portus Cosanus, Tyrrhenian coast", "The capture is attested; the route closure and support changes are invented consequences."],
  "ostia-exempt": ["livy", "27.38.3\u20135", "Maritime colonies; Ostia and Antium", "The exemption terms are reported briefly; local reactions are invented."],
  "loyal-eighteen": ["livy", "27.10.7\u201310", "Eighteen Latin colonies including Cosa and Fregellae", "Livy\u2019s list is attested; local faction changes are invented."],
  "fregellae-sextilius": ["livy", "27.10.3\u20136", "Fregellae and Rome", "The speech is a literary reconstruction of a reported answer."],
  "twelve-punished": ["livy", "29.15", "The twelve defaulting Latin colonies", "The penalties fall on other colonies; the effect on this town is an invented consequence."],
  "ostia-navy": ["livy", "36.3.4\u20136", "Ostia and seven maritime colonies", "The refusal is attested; the grain petition stands in for naval service and is a game device."],
  "cosa-refused": ["livy", "32.2.7", "Cosa and Rome", "A one-line notice; the game date within the year is invented."],
  "cosa-reinforced": ["livy", "33.24.8\u20139", "Cosa", "A thousand colonists are attested; the forty settlers offered in game are a scaled abstraction."],
  "etruria-slaves": ["livy", "33.36.1\u20133", "Etruria", "The suppression is told from the Roman side; route closure is invented."],
  "fregellae-migrants": ["livy", "41.8.6\u20138", "Fregellae; Samnium and the Paeligni", "The complaint is attested; the forty settlers offered in game are a scaled abstraction."],
  "latins-home": ["livy", "41.9.9\u201312", "Latin communities and Rome", "The law\u2019s enforcement at Fregellae is inferred; support changes are invented."],
  "aequi-rise": ["livy", "10.1.7\u20139", "Alba Fucens and the Aequi", "Livy compresses the campaign; the road closure and support changes are invented consequences."],
  carsioli: ["livy", "10.3.2; 10.13.1", "Carsioli, on the road from Alba to Rome", "Livy gives two dates for the foundation (302 and 298); the game uses the later. The road improvement is invented."],
  sentinum: ["livy", "10.27\u201329", "Sentinum, Umbria", "Livy\u2019s battle narrative is dramatised and his figures doubtful; the local effect is invented."],
  "samnite-peace": ["livy", "Periochae 11", "Samnium and the Sabine country", "Known only from the epitome of a lost book; the game date within the year is invented."],
  "alba-refuses": ["livy", "27.9.7", "The twelve defaulting Latin colonies, Alba among them", "The refusal is attested; local reactions are invented."],
  "alba-punished": ["livy", "29.15", "The twelve defaulting Latin colonies, Alba among them", "The penalties are attested; local reactions are invented."],
  "alba-besieged": ["livy", "Periochae 72", "Alba Fucens and Aesernia", "The epitome records the siege and nothing of its course or end; closed roads and local reactions are invented."],
  tolenus: ["appian", "Civil Wars 1.43; Ovid, Fasti 6 (11 June)", "The Tolenus, by Carsioli", "Appian calls the river the Liris; Ovid, who gives the day, names the Tolenus. Livy\u2019s epitome (73) has only that the consul fell. Local effects are invented."],
  "tarentum-falls": ["livy", "Periochae 15", "Tarentum and southern Italy", "Known from the epitome; sea-route improvement is an invented consequence."],
  messana: ["polybius", "1.10\u201311", "Messana and Rome", "Polybius explains Roman motives from a Roman-friendly viewpoint; the requisition is a game device."],
  "fleet-loan": ["polybius", "1.59.6\u20138", "Rome and the coasts of Italy", "The private financing of the fleet is attested; this town\u2019s share is a game device."],
  aegates: ["polybius", "1.60\u201363", "Aegates Islands and Sicily", "The battle and treaty are compressed into one report."],
  "paestum-paterae": ["livy", "22.36.9", "Paestum and Rome", "The gift is attested; the support changes are invented."],
  "tarentum-betrayed": ["livy", "25.8\u201311", "Tarentum", "The betrayal is attested; effects on Brundisium are invented."],
  "paestum-ships": ["livy", "26.39.5", "Paestum, Velia and Rhegium", "The ships are attested; the grain petition stands in for naval service and is a game device."],
  "boii-rise": ["polybius", "3.40; compare Livy 21.25", "Placentia, Cremona and Mutina", "The attack on the commissioners is attested; the route closure is invented."],
  "hasdrubal-siege": ["livy", "27.39.11\u201314", "Placentia", "The siege is attested briefly; its local consequences are invented."],
  "placentia-sacked": ["livy", "31.10.2\u20133", "Placentia", "The sack is attested; Livy\u2019s survivor count is approximate. Route closure and support changes are invented."],
  "placentia-colonists": ["livy", "37.46.9\u201347.2", "Placentia and Cremona", "New colonists are attested; the forty settlers offered in game are a scaled abstraction."],
  "brundisium-crossing": ["livy", "31.14.1\u20133", "Brundisium and Macedonia", "The crossing is attested; the requisition is a game device."],
  "istrian-war": ["livy", "41.1\u20134", "Lacus Timavi near Aquileia", "Livy\u2019s account of the panic is moralising; the route closure is invented."],
  "istria-subdued": ["livy", "41.11", "Istria, Nesactium", "The fall of Nesactium is attested; local support changes are invented."],
  "aquileia-envoys": ["livy", "43.1.5\u20136", "Aquileia and Rome", "The complaint is attested; the support change is invented."],
  "aquileia-families": ["livy", "43.17.1", "Aquileia", "Fifteen hundred families are attested; the forty settlers offered in game are a scaled abstraction."],
  "ebro-victory": ["polybius", "3.95\u201396; compare Livy 22.19\u201320", "Mouth of the Ebro, Hispania", "The victory is attested; the sea-route improvement is invented."],
  "publius-arrives": ["livy", "22.22.1\u20132", "Hispania", "The reinforcement is attested; the requisition is a game device."],
  "scipios-fall": ["livy", "25.32\u201336", "Upper Baetis, Hispania", "The defeats are attested; effects on the base are invented."],
  "africanus-lands": ["livy", "26.19.10\u201320.6", "Emporiae and Tarraco", "The landing and wintering are attested; the support changes are invented."],
  "new-carthage": ["livy", "26.42\u201346", "Carthago Nova", "Livy\u2019s account of the assault is embellished; the support changes are invented."],
  "puteoli-founded": ["livy", "34.45.1", "Puteoli and four other citizen colonies", "The foundation is attested; the game date within the year is invented."],
  verres: ["cicero", "In Verrem 2.1\u20132.5", "Sicily", "The prosecution\u2019s portrait is partisan; the grain petition is a game device."],
  spartacus: ["cicero", "In Verrem 2.5.5\u20137", "Italy and Sicily", "Cicero disputes Verres\u2019 claim to have protected Sicily; local effects are invented."],
  apronius: ["cicero", "In Verrem 2.3.67\u201374", "Agyrium", "Cicero\u2019s account of Agyrium is a prosecutor\u2019s case; quantities are his."],
  crassus: ["plutarch", "Crassus 8\u201311", "Southern Italy", "Later biography; support changes are invented."],
  "verres-trial": ["cicero", "In Verrem 1; 2.3.67\u201374", "Rome; Sicilian towns", "Agyrium\u2019s envoys appear in the speeches; local morale effects are invented."],
  pirates: ["plutarch", "Pompey 24\u201328", "Mediterranean", "Speed of the campaign is emphasised by later sources; capacity changes are invented."],
  diodorus: ["diodorus", "1.4.1; 4.24.1; 16.83.3", "Agyrium", "The historian names Agyrium as his home and describes its monuments; the dating of his work is approximate."],
  "clodius-grain": ["cicero", "Pro Sestio 55", "Rome", "A hostile description of Clodius\u2019 law; the Sicilian petition is a game device."],
  "civil-war": ["caesar", "Civil War 1.30\u201331", "Sicily", "Caesar\u2019s own account; route closures are invented."],
  munda: ["appian", "Civil Wars 2.103\u2013105", "Munda, Spain", "Support changes in Sicily are invented."],
  "latin-rights": ["cicero", "Ad Atticum 14.12.1", "Sicily", "A letter reports Caesar\u2019s grant and Antony\u2019s claim; the extent of the grant is debated."],
  sextus: ["appian", "Civil Wars 4.84\u201385; 5.143", "Sicily and Rome", "Grain shortages in Rome are attested; local closures are invented."],
  naulochus: ["appian", "Civil Wars 5.118\u2013122", "Naulochus, Sicily", "The battle is attested; local morale effects are invented."],
  "sicily-fined": ["appian", "Civil Wars 5.129", "Sicily", "The indemnity is attested as one total for the whole island."],
  "lex-ogulnia": ["livy", "10.6\u20139", "Rome", "Livy\u2019s account of the debate is a literary set piece; no local effect is claimed."],
  "samnite-war-3": ["livy", "10.11\u201312", "Samnium, Lucania and Latium", "Annalistic narrative; the requisition is a game device."],
  "lex-hortensia": ["livy", "Periochae 11", "Rome", "A summary of a lost book of Livy: the event is secure, the detail thin; local effects are invented."],
  pyrrhus: ["plutarch", "Pyrrhus 13\u201317", "Tarentum and southern Italy", "A later biography drawing on Hellenistic historians; closures and support changes are invented."],
  beneventum: ["plutarch", "Pyrrhus 25\u201326", "Beneventum", "Roman tradition makes the battle a victory; it may have been indecisive."],
  "silver-269": ["pliny", "Natural History 33.44", "Rome", "Pliny\u2019s date is debated against the coins themselves; no local effect is claimed."],
  regulus: ["polybius", "1.33\u201337", "Africa and Sicily", "Polybius draws on Philinus and Fabius Pictor; losses at sea are his figures."],
  drepana: ["polybius", "1.49\u201351", "Drepana, Sicily", "The story of the sacred chickens comes from later writers; Polybius omits it."],
  delos: ["polybius", "30.20; 30.31", "Delos, Athens and Rhodes", "Polybius reports the grant and Rhodes\u2019 loss of harbour revenue; the Italian community is known from inscriptions."],
  "carthage-war": ["livy", "Periochae 49", "Rome and Carthage", "A summary of a lost book of Livy: the event is secure, the detail thin; local effects are invented."],
  "carthage-corinth": ["polybius", "38.19\u201322; 39.2", "Carthage and Corinth", "Polybius was present at Carthage; the surviving text is fragmentary. Support changes are invented."],
  "gracchus-land": ["plutarch", "Tiberius Gracchus 8\u201319", "Rome and the public land of Italy", "A later biography sympathetic to the Gracchi; local support changes are invented."],
  numantia: ["livy", "Periochae 59", "Numantia, Spain", "A summary of a lost book of Livy: the event is secure, the detail thin; local effects are invented."],
  "fregellae-razed": ["livy", "Periochae 60", "Fregellae", "The epitome gives the revolt and the destruction but no motive; the link to the failed citizenship proposal of 125 is a modern inference."],
  "gaius-gracchus": ["plutarch", "Gaius Gracchus 5\u20136, 10\u201311; Livy, Periochae 60", "Rome", "A later biography; the law\u2019s price and scope are debated."],
  jugurtha: ["livy", "Periochae 64", "Numidia and Rome", "A summary of a lost book of Livy: the event is secure, the detail thin; local effects are invented."],
  "jugurtha-taken": ["plutarch", "Marius 10", "Numidia", "Plutarch follows Sulla\u2019s own memoirs for his part in the capture."],
  arausio: ["livy", "Periochae 67", "Arausio, Gaul", "The figure of eighty thousand is Valerius Antias\u2019, quoted by the epitome, and unverifiable; closures are invented."],
  vercellae: ["plutarch", "Marius 25\u201327", "Vercellae, northern Italy", "Plutarch draws on the rival memoirs of Sulla and Catulus."],
  "social-war": ["appian", "Civil Wars 1.38\u201339", "Central and southern Italy", "Appian writes two centuries later; local closures and requisitions are invented."],
  "lex-julia": ["appian", "Civil Wars 1.49", "Italy", "The terms and timing of the citizenship laws are debated."],
  "sulla-march": ["appian", "Civil Wars 1.57\u201360", "Rome", "Later narrative; local support changes are invented."],
  "colline-gate": ["appian", "Civil Wars 1.93\u201395", "Rome", "Numbers of the proscribed differ between sources."],
  "sulla-veterans": ["appian", "Civil Wars 1.96; 1.100", "Italy", "Which towns lost land is known only in part; local effects are invented."],
  "spartacus-rising": ["plutarch", "Crassus 8\u20139", "Capua and Campania", "Later biography; route closures are invented."],
  "spartacus-crushed": ["appian", "Civil Wars 1.120", "Lucania and the Appian Way", "The figure of six thousand is Appian\u2019s."],
  gabinian: ["plutarch", "Pompey 25\u201328", "Mediterranean", "The speed of the campaign is emphasised by admiring sources; capacity changes are invented."],
  catiline: ["cicero", "In Catilinam 1\u20134", "Rome and Etruria", "The consul\u2019s own speeches, revised for publication."],
  "caesar-gaul": ["plutarch", "Caesar 18\u201319", "Gaul", "Plutarch follows Caesar\u2019s own commentaries."],
  rubicon: ["caesar", "Civil War 1.8\u201314", "Ariminum and Rome", "Caesar\u2019s own account, which does not name the river; closures and requisitions are invented."],
  pharsalus: ["caesar", "Civil War 3.88\u2013104", "Thessaly and Egypt", "Caesar\u2019s own account of his victory."],
  "munda-peace": ["appian", "Civil Wars 2.103\u2013105", "Munda, Spain", "Later narrative; no local effect is claimed."],
  ides: ["plutarch", "Caesar 66", "Rome", "Later biography; local support changes are invented."],
  mutina: ["appian", "Civil Wars 3.49\u201371", "Mutina and Rome", "Later narrative compressing a year of war and bargaining; the requisition is a game device."],
  philippi: ["appian", "Civil Wars 4.105\u2013131", "Philippi, Macedonia", "Later narrative; no local effect is claimed."],
  confiscations: ["appian", "Civil Wars 4.3; 5.12\u201313; 5.32\u201349", "Italy; Perusia", "Appian names seven of the eighteen towns; local support changes are invented."],
  "brundisium-pact": ["appian", "Civil Wars 5.64\u201365", "Brundisium", "Later narrative; support changes are invented."],
  "sextus-defeated": ["appian", "Civil Wars 5.118\u2013122", "Naulochus, Sicily", "The battle is attested; capacity changes are invented."],
  actium: ["plutarch", "Antony 65\u201368", "Actium, Greece", "A biography shaped by the victor\u2019s version of the war."],
  egypt: ["plutarch", "Antony 74\u201386", "Alexandria", "A biography shaped by the victor\u2019s version; support changes are invented."],
  "carteia-founded": ["livy", "43.3", "Carteia, Further Spain", "Livy gives the petition and the senate\u2019s answer; local support changes are invented."],
  "spain-envoys": ["livy", "43.2", "Rome; the Spanish provinces", "The trials ended in acquittal or voluntary exile; local effects are invented."],
  viriathus: ["livy", "Periochae 52; Appian, Iberica 61\u201363", "Further Spain", "The epitome of Livy gives the career, Appian the escape from Galba and the ambush; local effects are invented."],
  "viriathus-killed": ["livy", "Periochae 54; Appian, Iberica 74", "Further Spain", "The epitome of Livy names Caepio as instigator; the tent and the three friends are Appian\u2019s; local effects are invented."],
  "narbo-founded": ["cicero", "Brutus 160", "Narbo, Gaul", "Cicero recalls the speech decades later; the foundation date of 118 BCE rests on Velleius and a coin issue."],
  "via-domitia": ["polybius", "3.39.8", "Southern Gaul", "The sentence is generally held to be a later addition to Polybius\u2019 text; a milestone of Domitius survives."],
  "tolosa-gold": ["strabo", "4.1.13", "Tolosa, Gaul", "Strabo reports Posidonius\u2019 doubts about the size of the treasure."],
  "corinth-refounded": ["plutarch", "Caesar 57", "Corinth", "The colony\u2019s first settlers and exact date in 44 BCE are debated; support changes are invented."],
  "corinth-graves": ["strabo", "8.6.23", "Corinth", "Strabo\u2019s anecdote; the trade\u2019s scale is unknown."],
  "no-tributum": ["plutarch", "Aemilius 38; compare Pliny NH 33.56", "Roman citizen tributum", "The citizen tributum was suspended; provincial taxes went on."]
};
freeze2(anchors);
function chronicleClaim(entry) {
  const anchor = Object.hasOwn(anchors, entry?.id) ? anchors[entry.id] : null;
  if (!anchor) throw new Error("Unknown chronicle claim");
  const [source, passage3, geography, limitations] = anchor;
  return freeze2({
    id: `chronicle:${entry.id}:v1`,
    version: CHRONICLE_EVIDENCE_VERSION,
    eventId: entry.id,
    statement: entry.text,
    classification: entry.id === "denarius" ? "scholarly-reconstruction" : "attested-event-with-modelled-placement",
    chronology: { yearBCE: entry.yearBCE, precision: "year-level-conventional", gameOffset: entry.at, offsetClassification: "invented-within-year-placement" },
    geography,
    citations: [{ source, passage: passage3, mode: "paraphrase-reference", supports: "Historical anchor; the numbers and the game day are the game\u2019s" }],
    limitations,
    abstraction: { effects: structuredClone(entry.effects ?? {}), petition: entry.petition ?? null, war: entry.war ?? null, classification: "invented-local-gameplay-consequences", caveat: "Local support, capacity, closure lengths, taxes and settlers are balancing choices." }
  });
}
function chronicleReportProvenance(w, entry, scheduledDay, jitter) {
  if (evidenceProfileOf(w) !== EVIDENCE_PROFILE) return null;
  const claim = chronicleClaim(entry);
  return freeze2({
    profile: EVIDENCE_PROFILE,
    version: CHRONICLE_EVIDENCE_VERSION,
    claimId: claim.id,
    eventId: entry.id,
    scheduledDay,
    jitter,
    reportedDay: w.day,
    timing: w.historyMode === "grounded" ? "invented-placement-plus-seeded-jitter-monthly-dispatch" : "invented-placement-monthly-dispatch"
  });
}
function validateChronicleProvenance(w, value, entries, requireState4) {
  const keys = ["profile", "version", "claimId", "eventId", "scheduledDay", "jitter", "reportedDay", "timing"];
  requireState4(value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === keys.length && keys.every((k) => Object.hasOwn(value, k)), "chronicle provenance record");
  requireState4(evidenceProfileOf(w) === EVIDENCE_PROFILE && value.profile === EVIDENCE_PROFILE && value.version === CHRONICLE_EVIDENCE_VERSION, "chronicle provenance version");
  const entry = entries.find((e) => e.id === value.eventId);
  requireState4(Boolean(entry), "chronicle provenance event");
  const scheduledDay = (w.startYearBCE - entry.yearBCE) * 360 + entry.at;
  requireState4(value.claimId === chronicleClaim(entry).id && value.scheduledDay === scheduledDay, "chronicle provenance claim");
  const expectedJitter = w.historyMode !== "grounded" ? 0 : entry.places ? roll(w, "living-local-news", entries.filter((e) => e.places?.includes(w.options.scenario)).indexOf(entry), 41) - 20 : roll(w, "living-news", entries.indexOf(entry), 41) - 20;
  requireState4(value.jitter === expectedJitter, "chronicle provenance jitter");
  requireState4(Number.isSafeInteger(value.reportedDay) && value.reportedDay >= 0 && value.reportedDay <= w.day && value.reportedDay % 30 === 0 && value.reportedDay >= scheduledDay + value.jitter, "chronicle provenance report day");
  const expected = chronicleReportProvenance(w, entry, scheduledDay, value.jitter);
  requireState4(w.historyMode !== "counterfactual" && value.timing === expected.timing, "chronicle provenance timing");
}

// src/living.js
var LIVING_RULES = "living";
var CALENDAR_SHIFT = 120;
var isLiving = (w) => w?.options?.rules === LIVING_RULES;
function harvestDayOf(w, crop2, cropId) {
  const day = calendarHarvestDay(w, crop2, cropId);
  return day ?? (isLiving(w) ? (crop2.harvestDay - 1 - CALENDAR_SHIFT + 360) % 360 + 1 : crop2.harvestDay);
}
var YEAR = 360;
var B = 12e4;
var DEATH_SEASON = [9500, 9e3, 9500, 10500, 12e3, 13500, 14e3, 12500, 10500, 9500, 9500, 9500];
var CHRONICLE = Object.freeze([
  { id: "sardinia", yearBCE: 238, at: 60, kind: "politics", title: "Sardinia taken from Carthage", text: "Invited by mutinous mercenaries, Rome takes Sardinia; Carthage, worn out by its own war, gives up the island and pays twelve hundred talents more (Polybius 1.88)." },
  { id: "janus", yearBCE: 235, at: 120, kind: "religion", title: "The gates of Janus are closed", text: "For a rare moment Rome is at peace with all; the shrine of Janus is shut (Livy 1.19).", effects: { support: [3, 1, 4] } },
  { id: "flaminius-land", yearBCE: 232, at: 150, kind: "politics", title: "The ager Gallicus is divided", text: "On the motion of C. Flaminius the Gallic land in Picenum is divided among Roman citizens (Polybius 2.21).", petition: "colonists" },
  { id: "illyria", yearBCE: 229, at: 30, kind: "war", war: "First Illyrian War", title: "War with the Illyrians", text: "Raids on Adriatic shipping bring a Roman fleet and army across the sea (Polybius 2.8\u201312)." },
  { id: "illyria-peace", yearBCE: 228, at: 60, kind: "peace", war: null, title: "Peace in Illyria", text: "Queen Teuta accepts terms; the Adriatic is quieter." },
  { id: "praetors", yearBCE: 227, at: 0, kind: "politics", title: "Praetors for Sicily and Sardinia", text: "Two new praetors are elected to govern the overseas provinces." },
  { id: "gauls", yearBCE: 225, at: 60, kind: "war", war: "Gallic invasion", title: "Gauls cross the Apennines", text: "A great Gallic army moves south; Rome and its allies count their men of military age (Polybius 2.23\u201324).", effects: { closeRoutes: 60 }, petition: "requisition" },
  { id: "telamon", yearBCE: 225, at: 180, kind: "peace", war: null, title: "Victory at Telamon", text: "The Gallic army is destroyed on the Etruscan coast (Polybius 2.27\u201331).", effects: { support: [4, 4, 2] } },
  { id: "via-flaminia", yearBCE: 220, at: 90, kind: "politics", title: "The censor builds a road north", text: "C. Flaminius lays out the Via Flaminia and the Circus Flaminius in Rome.", effects: { roads: true } },
  { id: "saguntum", yearBCE: 219, at: 60, kind: "politics", title: "Saguntum besieged", text: "Hannibal attacks Rome\u2019s friend in Spain; envoys go to Carthage (Livy 21.6\u201315)." },
  { id: "lex-claudia", yearBCE: 218, at: 30, kind: "politics", title: "The lex Claudia", text: "Senators may no longer own large sea-going ships; trade passes to other hands (Livy 21.63)." },
  { id: "punic-war", yearBCE: 218, at: 75, kind: "war", war: "Second Punic War", title: "War is declared on Carthage", text: "Fabius offers peace or war in the Carthaginian senate; war is accepted (Livy 21.18).", petition: "tributum" },
  { id: "trebia", yearBCE: 218, at: 280, kind: "war", title: "Defeat at the Trebia", text: "A consular army is routed in the winter cold of the Po valley (Polybius 3.71\u201374).", effects: { support: [-3, -2, -2] }, petition: "requisition" },
  { id: "fabius", yearBCE: 217, at: 120, kind: "war", title: "A dictator, Q. Fabius Maximus", text: "After Trasimene, with the surviving consul out of reach, the people themselves name a dictator, who avoids battle and wears the enemy down (Livy 22.8).", effects: { closeRoutes: 45 } },
  { id: "cannae", yearBCE: 216, at: 150, kind: "war", title: "Catastrophe at Cannae", text: "Tens of thousands fall in a single day; mourning fills Rome and its allies (Livy 22.47\u201356).", effects: { support: [-6, -4, -5], closeRoutes: 60 }, petition: "requisition" },
  { id: "volones", yearBCE: 216, at: 210, kind: "war", title: "Slaves enlisted as volunteers", text: "With citizen manpower exhausted, the state buys and arms eight thousand slaves (Livy 22.57).", petition: "tributum" },
  { id: "lex-oppia", yearBCE: 215, at: 60, kind: "politics", title: "The lex Oppia", text: "No woman may own more than half an ounce of gold, wear a dress of many colours or ride in a carriage in town. The law will stand for twenty years (Livy 34.1)." },
  { id: "double-tributum", yearBCE: 215, at: 180, kind: "war", title: "A double tributum", text: "The senate doubles the war tax on citizens to pay the legions (Livy 23.31).", petition: "tributum" },
  { id: "fleet-gifts", yearBCE: 214, at: 90, kind: "war", title: "Citizens fund oarsmen", text: "Private households supply and pay rowers for the fleet according to their census (Livy 24.11).", petition: "requisition" },
  { id: "syracuse", yearBCE: 212, at: 200, kind: "war", title: "Syracuse falls to Marcellus", text: "After a long siege Syracuse is taken; its works of art travel to Rome (Livy 25.31).", effects: { support: [2, 2, 1] } },
  { id: "hannibal-rome", yearBCE: 211, at: 120, kind: "war", title: "Hannibal at the gates", text: "Hannibal marches on Rome to draw the besiegers off Capua; roads in Latium fill with soldiers and refugees (Livy 26.10).", effects: { closeRoutes: 40 } },
  { id: "denarius", yearBCE: 211, at: 240, kind: "politics", title: "A new silver coin", text: "The denarius is introduced in the reformed coinage of the war years (dated by archaeology at Morgantina)." },
  { id: "dear-grain", yearBCE: 210, at: 60, kind: "war", title: "Grain is dear in Italy", text: "War has emptied fields; Rome sends to Egypt for grain (Polybius 9.11a).", petition: "requisition" },
  { id: "twelve-colonies", yearBCE: 209, at: 90, kind: "politics", title: "Twelve Latin colonies refuse", text: "Twelve of thirty Latin colonies declare they have neither men nor money left for the dilectus (Livy 27.9).", effects: { support: [2, -3, 0] } },
  { id: "metaurus", yearBCE: 207, at: 120, kind: "war", title: "Hasdrubal falls at the Metaurus", text: "Hannibal\u2019s brother is defeated before the armies can join (Livy 27.46\u201351).", effects: { support: [5, 4, 3] } },
  { id: "magna-mater", yearBCE: 204, at: 30, kind: "religion", title: "The Great Mother comes to Rome", text: "On the advice of the Sibylline books the sacred stone of Cybele is received at Ostia by Publius Scipio Nasica, and the matrons carry it hand to hand to Rome (Livy 29.14).", effects: { support: [1, 1, 6] } },
  { id: "zama", yearBCE: 202, at: 210, kind: "war", title: "Scipio wins at Zama", text: "Hannibal is defeated in Africa (Polybius 15.9\u201316).", effects: { support: [5, 5, 4] } },
  { id: "peace-201", yearBCE: 201, at: 60, kind: "peace", war: null, title: "Peace with Carthage", text: "Carthage gives up its fleet and pays indemnity over fifty years. Veterans look for land.", petition: "colonists" },
  { id: "macedon-2", yearBCE: 200, at: 60, kind: "war", war: "Second Macedonian War", title: "War with Philip of Macedon", text: "The comitia centuriata at first refuse, then vote for war in the East (Livy 31.6\u20138).", petition: "tributum" },
  { id: "cynoscephalae", yearBCE: 197, at: 120, kind: "peace", war: null, title: "Victory at Cynoscephalae", text: "Flamininus defeats Philip; the Greeks are declared free the next year (Polybius 18.20\u201327).", effects: { support: [3, 3, 2] } },
  { id: "maritime-colonies", yearBCE: 194, at: 90, kind: "politics", title: "New citizen colonies on the coast", text: "Eight small maritime colonies are founded, among them Puteoli and Salernum (Livy 34.45).", petition: "colonists" },
  { id: "antiochus", yearBCE: 191, at: 60, kind: "war", war: "War with Antiochus", title: "War with King Antiochus", text: "Antiochus III lands in Greece and is beaten at Thermopylae (Livy 36.15\u201319).", petition: "requisition" },
  { id: "magnesia", yearBCE: 190, at: 270, kind: "peace", war: null, title: "Victory at Magnesia", text: "Antiochus is defeated in Asia and gives up his lands west of the Taurus." },
  { id: "bacchanalia", yearBCE: 186, at: 120, kind: "religion", title: "The senate suppresses the Bacchanalia", text: "A decree regulates the worship of Bacchus across Italy; the bronze copy survives (Livy 39.8\u201319; CIL I\xB2 581).", effects: { support: [-2, 2, -4] } },
  { id: "cato-censor", yearBCE: 184, at: 60, kind: "politics", title: "Cato is censor", text: "M. Porcius Cato taxes luxury and rebuilds sewers; his farming handbook will follow (Livy 39.42\u201344)." },
  { id: "macedon-3", yearBCE: 171, at: 60, kind: "war", war: "Third Macedonian War", title: "War with Perseus", text: "Rome goes to war with the last king of Macedon (Livy 42.30\u201336).", petition: "tributum" },
  { id: "pydna", yearBCE: 168, at: 150, kind: "peace", war: null, title: "Victory at Pydna", text: "Aemilius Paullus defeats Perseus; the spoils are immense (Plutarch, Aemilius 16\u201322).", effects: { support: [4, 4, 3] } },
  { id: "no-tributum", yearBCE: 167, at: 90, kind: "politics", title: "The tributum is no longer levied", text: "Macedonian treasure lets Rome stop taxing citizens directly (Plutarch, Aemilius 38; Pliny NH 33.56).", effects: { endTributum: true, support: [4, 3, 1] } }
]);
var CHRONICLE_REVISION = "local-v1";
var OSTIA = ["colony", "harbor", "wartime-218"];
var LOYAL_EIGHTEEN = ["cosa-218", "fregellae-209", "paestum-273", "brundisium-244", "placentia-218"];
var TOWNS2 = ["cosa-218", "fregellae-209", "alba-fucens-303", "paestum-273", "placentia-218", "brundisium-244", "aquileia-181", "tarraco-218", "puteoli-194", "carteia-171", "narbo-118", "corinth-44"];
var era = (id2, yearBCE2, at2, kind2, title2, text4, extra = {}) => ({ id: id2, places: TOWNS2, yearBCE: yearBCE2, at: at2, kind: kind2, title: title2, text: text4, ...extra });
var ERA = [
  era("lex-ogulnia", 300, 90, "politics", "Plebeians enter the priesthoods", "The Ogulnian law adds plebeian seats to the colleges of pontifices and augurs (Livy 10.6\u20139)."),
  era("samnite-war-3", 298, 60, "war", "War with the Samnites", "The Lucanians ask for protection and Rome goes to war with the Samnites for the third time (Livy 10.11\u201312).", { war: "Third Samnite War", petition: "requisition" }),
  era("lex-hortensia", 287, 90, "politics", "The plebs withdraw to the Janiculum", "After a secession over debt the dictator Hortensius makes the decisions of the plebs binding on the whole people (Livy, Periochae 11).", { effects: { support: [2, -2, 0] } }),
  era("pyrrhus", 280, 90, "war", "King Pyrrhus lands in Italy", "Called in by Tarentum, Pyrrhus of Epirus brings elephants to Italy and beats a consular army at Heraclea (Plutarch, Pyrrhus 13\u201317).", { war: "War with Pyrrhus", effects: { support: [-3, -2, -2], closeRoutes: 40 }, petition: "requisition" }),
  era("beneventum", 275, 150, "peace", "Pyrrhus leaves Italy", "Curius Dentatus checks the king near Beneventum; Pyrrhus sails home to Epirus (Plutarch, Pyrrhus 25\u201326).", { war: null, effects: { support: [4, 3, 2] } }),
  era("silver-269", 269, 90, "politics", "Rome strikes silver", "For the first time the Roman people coin silver (Pliny, Natural History 33.44)."),
  era("regulus", 255, 120, "war", "Regulus taken in Africa", "The consul who carried the war to Carthage is beaten and captured; the fleet that rescues the survivors is wrecked off Camarina (Polybius 1.33\u201337).", { effects: { support: [-3, -2, -2] } }),
  era("drepana", 249, 150, "war", "A fleet lost at Drepana", "Claudius Pulcher attacks the Carthaginian harbour and loses most of his ships (Polybius 1.49\u201351).", { effects: { support: [-2, -2, -3] } }),
  era("delos", 166, 90, "politics", "Delos a free port", "Rome hands Delos to Athens and frees it of harbour dues; Italian traders make the island the market of the Aegean (Polybius 30.20, 30.31)."),
  era("carthage-war", 149, 90, "war", "War on Carthage", "The consuls cross to Africa with a great fleet to make an end of Carthage (Livy, Periochae 49).", { war: "Third Punic War", petition: "requisition" }),
  era("carthage-corinth", 146, 150, "peace", "Carthage and Corinth destroyed", "Scipio Aemilianus razes Carthage; in the same year Mummius sacks Corinth and sends its statues to Italy (Polybius 38.19\u201322; 39.2).", { war: null, effects: { support: [3, 4, 2] } }),
  era("gracchus-land", 133, 90, "politics", "A tribune\u2019s land law", "Tiberius Gracchus proposes to give out the ager publicus in small lots and is killed in a riot before the year is out (Plutarch, Tiberius Gracchus 8\u201319).", { effects: { support: [3, -4, 0] } }),
  era("numantia", 133, 200, "politics", "Numantia falls", "After years of defeats Scipio Aemilianus starves the Celtiberian town of Numantia into surrender (Livy, Periochae 59)."),
  era("fregellae-razed", 125, 120, "politics", "Fregellae destroyed", "In the year a proposal to give the allies the citizenship fails, the Latin colony of Fregellae revolts; the praetor Opimius takes its surrender and razes it (Livy, Periochae 60).", { effects: { support: [-2, -1, 0] } }),
  era("gaius-gracchus", 123, 90, "politics", "Cheap grain at Rome", "Gaius Gracchus carries a law to sell grain to citizens at a fixed price and plans colonies, one of them on the soil of Carthage (Plutarch, Gaius Gracchus 5\u20136, 10\u201311; Livy, Periochae 60).", { effects: { support: [2, -2, 0] } }),
  era("jugurtha", 111, 90, "war", "War with Jugurtha", "War is declared on the king of Numidia amid charges that he has bought the nobles (Livy, Periochae 64).", { war: "Jugurthine War" }),
  era("jugurtha-taken", 105, 60, "peace", "Jugurtha in chains", "The king is betrayed to Sulla, quaestor of Marius, and the war in Numidia ends (Plutarch, Marius 10).", { war: null }),
  era("arausio", 105, 200, "war", "Disaster at Arausio", "The Cimbri take both camps of the consul Mallius and the proconsul Caepio at Arausio on the Rh\xF4ne; eighty thousand soldiers are said to have died (Livy, Periochae 67). Italy lies open.", { war: "Cimbric War", effects: { support: [-5, -4, -4], closeRoutes: 40 }, petition: "requisition" }),
  era("vercellae", 101, 150, "peace", "Marius destroys the Cimbri", "After Aquae Sextiae the year before, Marius and Catulus destroy the Cimbri at Vercellae (Plutarch, Marius 25\u201327).", { war: null, effects: { support: [5, 4, 3] } }),
  era("social-war", 91, 240, "war", "The allies take up arms", "After the murder of the tribune Drusus, the Marsi, the Samnites and others revolt for the citizenship (Appian, Civil Wars 1.38\u201339).", { war: "Social War", effects: { support: [-4, -3, -2], closeRoutes: 60 }, petition: "requisition" }),
  era("lex-julia", 90, 240, "politics", "Citizenship for loyal Italy", "The lex Iulia gives the citizenship to Latins and allies who have not taken up arms (Appian, Civil Wars 1.49).", { effects: { support: [4, 2, 1] } }),
  era("sulla-march", 88, 150, "war", "Sulla marches on Rome", "For the first time a consul leads his legions into the city (Appian, Civil Wars 1.57\u201360).", { effects: { support: [-2, -1, -1] } }),
  era("colline-gate", 82, 240, "peace", "Sulla master of Rome", "Sulla wins at the Colline Gate; lists of the proscribed are posted in the forum (Appian, Civil Wars 1.93\u201395).", { war: null, effects: { support: [-2, 2, -1] } }),
  era("sulla-veterans", 81, 90, "politics", "Land for Sulla\u2019s soldiers", "Towns across Italy lose land to the dictator\u2019s veterans (Appian, Civil Wars 1.96, 1.100).", { effects: { support: [-3, -2, 0] } }),
  era("spartacus-rising", 73, 120, "war", "Gladiators break out at Capua", "Spartacus and his companions escape the school at Capua; an army of the enslaved defeats the praetors sent against it (Plutarch, Crassus 8\u20139).", { war: "War of Spartacus", effects: { closeRoutes: 40 } }),
  era("spartacus-crushed", 71, 120, "peace", "Crassus ends the rising", "Crassus destroys the army of Spartacus; six thousand prisoners are crucified along the road from Capua to Rome (Appian, Civil Wars 1.120).", { war: null }),
  era("gabinian", 67, 120, "politics", "Pompey clears the seas", "Under the Gabinian law Pompey sweeps the pirates from the whole Mediterranean in three months (Plutarch, Pompey 25\u201328).", { effects: { seas: true, support: [3, 3, 1] } }),
  era("catiline", 63, 270, "politics", "The conspiracy of Catiline", "The consul Cicero exposes a plot of ruined nobles and debtors; the conspirators in the city are put to death without trial (Cicero, In Catilinam 1\u20134)."),
  era("caesar-gaul", 58, 90, "politics", "Caesar in Gaul", "The proconsul turns back the Helvetii and begins the conquest of Gaul (Plutarch, Caesar 18\u201319)."),
  era("rubicon", 49, 30, "war", "Caesar crosses the Rubicon", "Refused a second consulship in absence, Caesar leads a legion into Italy; Pompey and the consuls abandon Rome (Caesar, Civil War 1.8\u201314).", { war: "Civil war", effects: { closeRoutes: 40 }, petition: "requisition" }),
  era("pharsalus", 48, 170, "war", "Pharsalus", "Caesar defeats Pompey in Thessaly; Pompey flees to Egypt and is murdered on the beach (Caesar, Civil War 3.88\u2013104)."),
  era("munda-peace", 45, 60, "peace", "The last Pompeian army", "Caesar wins at Munda in Spain and returns to Rome as dictator (Appian, Civil Wars 2.103\u2013105).", { war: null }),
  era("ides", 44, 15, "politics", "Caesar is murdered", "On the Ides of March the dictator is stabbed at a meeting of the senate (Plutarch, Caesar 66).", { effects: { support: [-3, -3, -2] } }),
  era("mutina", 43, 60, "war", "War at Mutina", "Antony besieges Decimus Brutus in Mutina; both consuls die of the fighting, and by autumn three men rule by proscription (Appian, Civil Wars 3.49\u201371).", { war: "Civil war", petition: "requisition" }),
  era("philippi", 42, 240, "war", "Philippi", "Antony and Octavian defeat Brutus and Cassius in Macedonia (Appian, Civil Wars 4.105\u2013131)."),
  era("confiscations", 41, 90, "politics", "Land for the veterans", "Eighteen towns of Italy lose their land to the triumvirs\u2019 soldiers; Perusia rises and is starved out (Appian, Civil Wars 4.3; 5.12\u201313, 5.32\u201349).", { effects: { support: [-4, -4, 0] } }),
  era("brundisium-pact", 40, 210, "peace", "Peace at Brundisium", "Antony and Octavian divide the Roman world between them, and Antony marries Octavia (Appian, Civil Wars 5.64\u201365).", { war: null, effects: { support: [3, 3, 2] } }),
  era("sextus-defeated", 36, 210, "politics", "The grain ships sail again", "Agrippa destroys the fleet of Sextus Pompeius off Sicily and the blockade of Italy ends (Appian, Civil Wars 5.118\u2013122).", { effects: { seas: true, support: [3, 2, 1] } }),
  era("actium", 31, 200, "politics", "Actium", "Octavian and Agrippa defeat Antony and Cleopatra at sea off Actium (Plutarch, Antony 65\u201368)."),
  era("egypt", 30, 150, "peace", "Egypt a Roman province", "Alexandria falls, Antony and Cleopatra die, and the grain of Egypt goes to Rome (Plutarch, Antony 74\u201386).", { effects: { support: [3, 3, 2] } }),
  { id: "carteia-founded", places: ["carteia-171"], yearBCE: 171, at: 30, kind: "politics", title: "A colony for soldiers\u2019 sons", text: "More than four thousand sons of Roman soldiers and Spanish women petition the senate. They are settled at Carteia as a Latin colony, and the old inhabitants are enrolled beside them (Livy 43.3).", effects: { support: [2, 2, 1] } },
  { id: "spain-envoys", places: ["carteia-171"], yearBCE: 171, at: 150, kind: "politics", title: "Spain accuses its governors", text: "Envoys of both Spanish provinces kneel in the senate and charge former governors with extortion; Cato is among the advocates named for them (Livy 43.2).", effects: { support: [1, 0, 0] } },
  { id: "viriathus", places: ["carteia-171"], yearBCE: 147, at: 90, kind: "war", title: "Viriathus", text: "A Lusitanian who escaped Galba\u2019s treachery, once a shepherd and a bandit, traps and takes the praetor Vetilius in the south (Livy, Periochae 52; Appian, Iberica 61\u201363).", effects: { closeRoutes: 40, support: [-2, -2, 0] } },
  { id: "viriathus-killed", places: ["carteia-171"], yearBCE: 139, at: 120, kind: "peace", title: "Viriathus murdered", text: "Three of his own friends, sent to treat with Servilius Caepio and bribed by him, kill Viriathus asleep in his tent (Appian, Iberica 74; Livy, Periochae 54).", effects: { support: [1, 2, 0] } },
  { id: "narbo-founded", places: ["narbo-118"], yearBCE: 118, at: 30, kind: "politics", title: "A colony beyond the Alps", text: "Against the wish of the senate a citizen colony, Narbo Martius, is founded in Gaul on the road to Spain; the young L. Crassus speaks for it (Cicero, Brutus 160).", effects: { support: [2, 2, 1] } },
  { id: "via-domitia", places: ["narbo-118"], yearBCE: 118, at: 150, kind: "politics", title: "The Via Domitia", text: "Cn. Domitius, conqueror of the Allobroges, builds the road to Spain. The stretch from Narbo to the crossing of the Rh\xF4ne is measured and marked with a milestone every eight stades (Polybius 3.39.8, a later note in the text).", effects: { roads: true } },
  { id: "tolosa-gold", places: ["narbo-118"], yearBCE: 106, at: 150, kind: "politics", title: "The gold of Tolosa", text: "The consul Caepio takes Tolosa and the treasure of its sacred lakes, fifteen thousand talents by Posidonius\u2019 count. He will end his days in disgrace, cast out as a temple robber (Strabo 4.1.13).", effects: { support: [0, -1, -2] } },
  { id: "corinth-refounded", places: ["corinth-44"], yearBCE: 44, at: 30, kind: "politics", title: "A colony on the ruins", text: "Caesar refounds Corinth, a century after Mummius destroyed it, and settles freedmen from Rome on the site (Strabo 8.6.23; Plutarch, Caesar 57).", effects: { support: [2, 2, 1] } },
  { id: "corinth-graves", places: ["corinth-44"], yearBCE: 44, at: 200, kind: "politics", title: "Bronzes from the graves", text: "Clearing the ruins, the colonists open the old graves and find bronzes and painted pots, which fetch high prices at Rome as \u201CNecrocorinthia\u201D (Strabo 8.6.23).", effects: { support: [1, 2, -2] } }
];
var LOCAL_CHRONICLE = Object.freeze([
  { id: "cosa-ships", places: ["cosa-218", ...OSTIA], yearBCE: 217, at: 90, kind: "war", title: "Supply ships taken off Cosa", text: "A Carthaginian fleet captures transports carrying supplies from Ostia to the army in Spain near the harbour of Cosa (Livy 22.11).", effects: { closeRoutes: 40, support: [-2, -1, 0] } },
  { id: "ostia-exempt", places: OSTIA, yearBCE: 207, at: 60, kind: "politics", title: "Ostia keeps its young men at home", text: "The maritime colonies ask to be spared the dilectus; only Ostia and Antium are excused, on oath that their men of military age stay within the walls (Livy 27.38).", effects: { support: [3, 2, 1] } },
  { id: "loyal-eighteen", places: LOYAL_EIGHTEEN, yearBCE: 209, at: 95, kind: "politics", title: "Among the eighteen loyal colonies", text: "While twelve Latin colonies refuse, eighteen \u2014 Cosa and Fregellae among them \u2014 promise men and money; the senate thanks them publicly (Livy 27.10).", effects: { support: [5, 5, 3] } },
  { id: "fregellae-sextilius", places: ["fregellae-209"], yearBCE: 209, at: 96, kind: "politics", title: "M. Sextilius of Fregellae speaks", text: "A Fregellan, Marcus Sextilius, answers for the loyal colonies: their soldiers are ready, and more will come if Rome asks (Livy 27.10).", effects: { support: [2, 3, 2] } },
  { id: "twelve-punished", places: LOYAL_EIGHTEEN, yearBCE: 204, at: 60, kind: "politics", title: "The twelve colonies pay double", text: "The colonies that refused in 209 must now give twice their largest contingent and pay a tax by census (Livy 29.15).", effects: { support: [1, 2, 0] } },
  { id: "ostia-navy", places: OSTIA, yearBCE: 191, at: 30, kind: "war", title: "Maritime colonies called to the fleet", text: "Ostia and seven other coastal colonies claim exemption from naval service; the senate refuses (Livy 36.3).", effects: { support: [-3, 0, 0] }, petition: "requisition" },
  { id: "cosa-refused", places: ["cosa-218"], yearBCE: 199, at: 120, kind: "politics", title: "Cosa asks for more colonists", text: "The Cosans ask Rome to enlarge their colony. The request is refused for now (Livy 32.2)." },
  { id: "cosa-reinforced", places: ["cosa-218"], yearBCE: 197, at: 120, kind: "politics", title: "A thousand new settlers for Cosa", text: "Rome enrols a thousand colonists for Cosa, excluding anyone who had been an enemy since 218 (Livy 33.24).", effects: { support: [3, 3, 1] }, petition: "colonists" },
  { id: "etruria-slaves", places: ["cosa-218"], yearBCE: 196, at: 150, kind: "war", title: "Slave conspiracy in Etruria", text: "A rising of enslaved people in Etruria is crushed by a praetor\u2019s legion; leaders are crucified (Livy 33.36).", effects: { support: [-2, -1, 0], closeRoutes: 20 } },
  { id: "fregellae-migrants", places: ["fregellae-209"], yearBCE: 177, at: 60, kind: "politics", title: "Four thousand families move to Fregellae", text: "Samnite and Paelignian envoys complain that four thousand of their families have migrated to Fregellae (Livy 41.8).", petition: "colonists" },
  { id: "latins-home", places: ["fregellae-209"], yearBCE: 177, at: 120, kind: "politics", title: "Latins ordered home", text: "A law orders Latin migrants back to their own communities before the Kalends of November (Livy 41.9).", effects: { support: [-3, 1, 0] } },
  { id: "aequi-rise", places: ["alba-fucens-303"], yearBCE: 302, at: 60, kind: "war", title: "The Aequi take up arms", text: "The Aequi rise against the new colony on their land; a dictator, C. Junius Bubulcus, defeats them in a single battle (Livy 10.1).", effects: { closeRoutes: 30, support: [-2, -1, 0] } },
  { id: "carsioli", places: ["alba-fucens-303"], yearBCE: 298, at: 90, kind: "politics", title: "A sister colony at Carsioli", text: "A colony is planted at Carsioli on the road between Alba and Rome. The four thousand enrolled for it four years ago were kept off the land by force (Livy 10.3; 10.13).", effects: { roads: true, support: [1, 1, 0] } },
  { id: "sentinum", places: ["alba-fucens-303"], yearBCE: 295, at: 150, kind: "war", title: "Victory at Sentinum", text: "Samnites and Gauls are beaten in the greatest battle yet fought in Italy (Livy 10.27\u201329).", effects: { support: [2, 2, 1] } },
  { id: "samnite-peace", places: ["alba-fucens-303"], yearBCE: 290, at: 120, kind: "peace", war: null, title: "Peace with the Samnites", text: "Curius Dentatus ends the long Samnite war; the Sabines are conquered (Livy, Periochae 11).", effects: { support: [3, 2, 1] } },
  { id: "alba-refuses", places: ["alba-fucens-303"], yearBCE: 209, at: 95, kind: "politics", title: "Alba among the twelve", text: "Exhausted by the war, Alba is one of twelve Latin colonies that tell the consuls they have no more men or money (Livy 27.9).", effects: { support: [-3, -2, 0] } },
  { id: "alba-punished", places: ["alba-fucens-303"], yearBCE: 204, at: 60, kind: "politics", title: "Alba must give double", text: "The senate turns to the twelve colonies that refused. Each is to send twice the most foot it has given since Hannibal came, and a hundred and twenty horse; to pay one as in a thousand every year; and to be counted by the Roman censors\u2019 rule (Livy 29.15).", effects: { support: [-4, -3, 0] } },
  { id: "alba-besieged", places: ["alba-fucens-303"], yearBCE: 91, at: 300, kind: "war", title: "The Italians besiege Alba", text: "The Marsi and their allies are in arms all round the lake. Alba and Aesernia, Latin colonies in the midst of the rising, are besieged (Livy, Periochae 72).", effects: { closeRoutes: 90, support: [-4, -3, -2] } },
  { id: "tolenus", places: ["alba-fucens-303"], yearBCE: 90, at: 100, kind: "war", title: "A consul falls on the Tolenus", text: "On the river of Carsioli the consul Rutilius crosses against the Marsi. Vettius Scato, hidden in the ravines, falls on him, and he dies of a missile in the head. Marius, further down, sees the bodies in the current, crosses and takes the Marsic camp (Appian, Civil Wars 1.43; Ovid, Fasti 6, under 11 June, names the river).", effects: { closeRoutes: 30, support: [-3, -2, -2] } },
  { id: "tarentum-falls", places: ["paestum-273"], yearBCE: 272, at: 120, kind: "peace", title: "Tarentum surrenders", text: "With Pyrrhus gone the Tarentines are beaten and granted peace and their freedom. Southern Italy is Roman (Livy, Periochae 15).", effects: { seas: true, support: [2, 2, 1] } },
  { id: "messana", places: ["alba-fucens-303", "paestum-273"], yearBCE: 264, at: 90, kind: "war", war: "First Punic War", title: "War with Carthage over Messana", text: "Rome crosses to Sicily to help the Mamertines, and war with Carthage begins (Polybius 1.10\u201311).", petition: "requisition" },
  { id: "fleet-loan", places: ["alba-fucens-303", "paestum-273", "brundisium-244"], yearBCE: 243, at: 120, kind: "war", war: "First Punic War", title: "A fleet built on loans", text: "With the treasury empty, wealthy citizens pay for two hundred warships to be repaid after victory (Polybius 1.59).", petition: "requisition" },
  { id: "aegates", places: ["alba-fucens-303", "paestum-273", "brundisium-244"], yearBCE: 241, at: 70, kind: "peace", war: null, title: "Victory off the Aegates Islands", text: "Lutatius Catulus destroys the Carthaginian relief fleet; Carthage gives up Sicily and pays an indemnity (Polybius 1.60\u201363).", effects: { seas: true, support: [4, 3, 2] } },
  { id: "paestum-paterae", places: ["paestum-273"], yearBCE: 216, at: 60, kind: "politics", title: "Golden bowls from Paestum", text: "In the year of Cannae, before the battle, envoys from Paestum bring golden bowls to the senate. They are thanked, as the Neapolitans were; the gold is not taken (Livy 22.36).", effects: { support: [2, 3, 2] } },
  { id: "tarentum-betrayed", places: ["brundisium-244"], yearBCE: 212, at: 30, kind: "war", title: "Tarentum betrayed to Hannibal", text: "Young Tarentines open the gates to Hannibal; the Roman garrison holds only the citadel (Livy 25.8\u201311).", effects: { closeRoutes: 30, support: [-2, -1, 0] } },
  { id: "paestum-ships", places: ["paestum-273"], yearBCE: 210, at: 120, kind: "war", title: "Ships for the siege of Tarentum", text: "Paestum, Velia and Rhegium send ships to the fleet blockading the citadel of Tarentum (Livy 26.39).", petition: "requisition" },
  { id: "boii-rise", places: ["placentia-218"], yearBCE: 218, at: 60, kind: "war", title: "The Boii attack the commissioners", text: "Angered by the new colonies, the Boii call in the Insubres, overrun the allotted land and shut the three land commissioners up in Mutina (Polybius 3.40; Livy 21.25).", effects: { closeRoutes: 40, support: [-3, -2, -1] } },
  { id: "hasdrubal-siege", places: ["placentia-218"], yearBCE: 207, at: 120, kind: "war", title: "Hasdrubal before Placentia", text: "Hannibal\u2019s brother comes over the Alps and lays siege to Placentia, then moves on south (Livy 27.39).", effects: { closeRoutes: 40, support: [-2, -1, 0] } },
  { id: "placentia-sacked", places: ["placentia-218"], yearBCE: 200, at: 90, kind: "war", title: "Gauls sack Placentia", text: "Insubres, Cenomani and Boii led by the Carthaginian Hamilcar sack and burn Placentia; barely two thousand escape (Livy 31.10).", effects: { closeRoutes: 60, support: [-5, -4, -2] } },
  { id: "placentia-colonists", places: ["placentia-218"], yearBCE: 190, at: 120, kind: "politics", title: "New settlers for Placentia", text: "The senate enrols new colonists for Placentia and Cremona, emptied by war and disease (Livy 37.46\u201347).", petition: "colonists" },
  { id: "brundisium-crossing", places: ["brundisium-244"], yearBCE: 200, at: 200, kind: "war", title: "The army crosses to Macedonia", text: "Sulpicius Galba sails from Brundisium with his legions for the war against Philip (Livy 31.14).", petition: "requisition" },
  { id: "istrian-war", places: ["aquileia-181"], yearBCE: 178, at: 90, kind: "war", war: "Istrian War", title: "The Istrians surprise the camp", text: "Istrians storm the consul\u2019s camp by the Timavus at dawn; the soldiers rally and retake it (Livy 41.1\u20134).", effects: { closeRoutes: 40, support: [-2, -2, 0] } },
  { id: "istria-subdued", places: ["aquileia-181"], yearBCE: 177, at: 150, kind: "peace", war: null, title: "Istria subdued", text: "Nesactium falls and the Istrian king takes his own life; the march is quiet (Livy 41.11).", effects: { support: [3, 2, 1] } },
  { id: "aquileia-envoys", places: ["aquileia-181"], yearBCE: 171, at: 60, kind: "politics", title: "Aquileia asks for help", text: "Envoys tell the senate the colony is new and weak, unwalled among hostile Istrians and Illyrians (Livy 43.1).", effects: { support: [-2, 0, 0] } },
  { id: "aquileia-families", places: ["aquileia-181"], yearBCE: 169, at: 120, kind: "politics", title: "Fifteen hundred families more", text: "At Aquileia\u2019s request the senate enrols fifteen hundred more families for the colony (Livy 43.17).", petition: "colonists" },
  { id: "ebro-victory", places: ["tarraco-218"], yearBCE: 217, at: 120, kind: "war", title: "Victory at the mouth of the Ebro", text: "Gnaeus Scipio\u2019s fleet surprises the Carthaginian squadron and takes twenty-five ships (Polybius 3.95\u201396; Livy 22.19\u201320).", effects: { seas: true, support: [3, 2, 1] } },
  { id: "publius-arrives", places: ["tarraco-218"], yearBCE: 217, at: 210, kind: "war", title: "Publius Scipio arrives", text: "The consul of 218 joins his brother with thirty warships and eight thousand men; the base must feed them (Livy 22.22).", petition: "requisition" },
  { id: "scipios-fall", places: ["tarraco-218"], yearBCE: 211, at: 150, kind: "war", title: "Both Scipios killed", text: "Deserted by their Celtiberian allies, Publius and Gnaeus Scipio are defeated and killed within a month (Livy 25.32\u201336).", effects: { closeRoutes: 40, support: [-5, -4, -3] } },
  { id: "africanus-lands", places: ["tarraco-218"], yearBCE: 210, at: 270, kind: "politics", title: "The young Scipio lands", text: "Publius Scipio, son of the fallen consul, lands at Emporiae and winters at Tarraco, gathering the allies (Livy 26.19\u201320).", effects: { support: [4, 3, 2] } },
  { id: "new-carthage", places: ["tarraco-218"], yearBCE: 209, at: 90, kind: "peace", title: "New Carthage taken", text: "Scipio storms Carthage\u2019s capital in Spain with its arsenal, hostages and silver (Livy 26.42\u201346).", effects: { support: [3, 3, 2] } },
  { id: "puteoli-founded", places: ["puteoli-194"], yearBCE: 194, at: 30, kind: "politics", title: "Three hundred families settle", text: "Citizen colonies of three hundred are planted at Puteoli, Volturnum, Liternum, Salernum and Buxentum (Livy 34.45).", effects: { support: [2, 2, 1] } },
  { id: "verres", places: ["sicily-agyrium"], yearBCE: 73, at: 30, kind: "politics", title: "C. Verres governs Sicily", text: "A new praetor arrives at Syracuse. His three years will become a byword for extortion (Cicero, Verrines).", petition: "frumentum" },
  { id: "spartacus", places: ["sicily-agyrium"], yearBCE: 73, at: 120, kind: "war", war: "Slave war of Spartacus", title: "Spartacus in Italy", text: "Gladiators break out at Capua and an army of the enslaved grows; Sicily watches its own estates (Cicero, Verrines 2.5.5\u20137).", effects: { support: [-2, -2, 0] } },
  { id: "apronius", places: ["sicily-agyrium"], yearBCE: 72, at: 120, kind: "politics", title: "Apronius at Agyrium", text: "Verres\u2019 tithe collector Apronius demands far more than the legal tenth from Agyrium\u2019s farmers (Cicero, Verrines 2.3.67\u201374).", effects: { support: [-5, -3, 0] }, petition: "frumentum" },
  { id: "crassus", places: ["sicily-agyrium"], yearBCE: 71, at: 120, kind: "peace", war: null, title: "Crassus crushes Spartacus", text: "The slave army is destroyed in southern Italy (Plutarch, Crassus 11).", effects: { support: [2, 3, 0] } },
  { id: "verres-trial", places: ["sicily-agyrium"], yearBCE: 70, at: 210, kind: "politics", title: "Cicero prosecutes Verres", text: "Sicilian towns, Agyrium among them, send witnesses to Rome. Verres goes into exile after the first hearing (Cicero, Verrines).", effects: { support: [5, 2, 3] } },
  { id: "pirates", places: ["sicily-agyrium"], yearBCE: 67, at: 90, kind: "politics", title: "Pompey sweeps the pirates", text: "Under the lex Gabinia Pompey clears the seas in a single summer; grain ships sail freely again (Plutarch, Pompey 25\u201328).", effects: { seas: true, support: [3, 3, 1] } },
  { id: "diodorus", places: ["sicily-agyrium"], yearBCE: 60, at: 60, kind: "politics", title: "Diodorus of Agyrium at work", text: "A citizen of Agyrium is writing a history of the whole world; he will praise his town\u2019s theatre and temples (Diodorus 1.4; 16.83).", effects: { support: [1, 1, 3] } },
  { id: "clodius-grain", places: ["sicily-agyrium"], yearBCE: 58, at: 60, kind: "politics", title: "Free grain at Rome", text: "A law of Clodius gives citizens in Rome grain for free; Sicily must feed the city (Cicero, Pro Sestio 55).", petition: "frumentum" },
  { id: "civil-war", places: ["sicily-agyrium"], yearBCE: 49, at: 120, kind: "war", war: "Civil war", title: "Curio takes Sicily for Caesar", text: "Cato abandons the island without a fight as Caesar\u2019s legate lands (Caesar, Civil War 1.30).", effects: { closeRoutes: 40 } },
  { id: "munda", places: ["sicily-agyrium"], yearBCE: 45, at: 90, kind: "peace", war: null, title: "Caesar wins at Munda", text: "The last Pompeian army falls in Spain.", effects: { support: [2, 2, 1] } },
  { id: "latin-rights", places: ["sicily-agyrium"], yearBCE: 44, at: 120, kind: "politics", title: "Latin rights for the Sicilians", text: "Caesar had granted Sicilians Latin rights; after his murder Antony claims he promised full citizenship (Cicero, Letters to Atticus 14.12).", effects: { support: [3, 2, 2] } },
  { id: "sextus", places: ["sicily-agyrium"], yearBCE: 42, at: 120, kind: "war", war: "War with Sextus Pompeius", title: "Sextus Pompeius holds Sicily", text: "Pompey\u2019s son seizes the island, gathers ships and men and beats Octavian\u2019s admiral off Scyllaeum (Appian, Civil Wars 4.84\u201385). In the years that follow his fleet brings famine on Italy (5.143).", effects: { closeRoutes: 90, support: [-2, -3, 0] } },
  { id: "naulochus", places: ["sicily-agyrium"], yearBCE: 36, at: 210, kind: "peace", war: null, title: "Agrippa wins at Naulochus", text: "Octavian\u2019s admiral destroys Sextus\u2019 fleet off the Sicilian coast (Appian, Civil Wars 5.118\u2013122)." },
  { id: "sicily-fined", places: ["sicily-agyrium"], yearBCE: 36, at: 240, kind: "politics", title: "Sicily pays for its loyalty", text: "Octavian imposes a heavy indemnity on the island\u2019s towns (Appian, Civil Wars 5.129).", effects: { support: [-4, -4, -1] }, petition: "frumentum" },
  ...ERA
  // Each town reads its entries in order of date; a later entry must not stand in front of an earlier one.
].sort((a, b) => b.yearBCE - a.yearBCE || a.at - b.at));
var localChronicle = (w) => LOCAL_CHRONICLE.filter((e) => e.places.includes(w.options.scenario));
var hasLocal = (w) => w.options.chronicleRevision === CHRONICLE_REVISION;
var HONOURS = Object.freeze([
  { id: "benefactor", title: "Public benefactor", text: "Complete a public work you commissioned.", points: 1 },
  { id: "harvest", title: "Harvest home", text: "Bring in the first harvest.", points: 1 },
  { id: "year", title: "A year in office", text: "Govern for a full year.", points: 1 },
  { id: "water", title: "Fresh water", text: "Keep two wells working.", points: 2 },
  { id: "trade", title: "Grain from afar", text: "Import grain from a neighbour.", points: 1 },
  { id: "plenty", title: "A year without hunger", text: "Every household eats through a whole year.", points: 3 },
  { id: "growing", title: "A growing town", text: "Reach 600 residents.", points: 2 },
  { id: "builders", title: "Builders\u2019 boom", text: "Five private buildings completed.", points: 2 },
  { id: "feast", title: "Pietas", text: "Hold a civic feast.", points: 1 },
  { id: "loyal", title: "Faithful ally", text: "Supply the legions in time of war.", points: 2 },
  { id: "concord", title: "Concordia", text: "Every faction\u2019s support at 70 or more.", points: 3 },
  { id: "treasury", title: "A full chest", text: "Hold 10,000 coins in the treasury.", points: 2 },
  { id: "survivor", title: "Through the storm", text: "See a war through to peace.", points: 3 },
  { id: "thriving", title: "A thriving town", text: "Reach 1,000 residents.", points: 4 },
  { id: "decade", title: "Ten years of office", text: "Govern for ten years.", points: 4 }
]);
var DEEDS = Object.freeze([
  { id: "cosa-eighteen", place: "cosa-218", icon: "military", title: "Among the eighteen", text: "Send grain to the legions twice. In 209 BCE Cosa was one of the eighteen colonies that kept faith (Livy 27.10).", points: 3, test: { served: 2 } },
  { id: "cosa-portus", place: "cosa-218", icon: "amphora", title: "Portus Cosanus", text: "Bring 600 grain in by water and keep the landing in repair.", points: 3, test: { imported: 600, working: ["landing", 1] } },
  { id: "cosa-refounded", place: "cosa-218", icon: "people", title: "Refounded", text: "Grow Cosa to 750 residents, as Rome\u2019s thousand new settlers did in 197 BCE (Livy 33.24).", points: 4, test: { population: 750 } },
  { id: "freg-sextilius", place: "fregellae-209", icon: "military", title: "Sextilius\u2019 promise", text: "Send grain to the legions twice, as M. Sextilius pledged for the loyal colonies (Livy 27.10).", points: 3, test: { served: 2 } },
  { id: "freg-granary", place: "fregellae-209", icon: "granary", title: "Granary of the Liris", text: "Hold 8,000 grain in the public granary.", points: 3, test: { grain: 8e3 } },
  { id: "freg-magnet", place: "fregellae-209", icon: "people", title: "A magnet for migrants", text: "Reach 900 residents. By 177 BCE four thousand Samnite and Paelignian families had moved to Fregellae (Livy 41.8).", points: 4, test: { population: 900 } },
  { id: "alba-walls", place: "alba-fucens-303", icon: "tower", title: "The polygonal circuit", text: "Keep two watchtowers working. Alba\u2019s walls of fitted polygonal blocks still run for some three kilometres.", points: 3, test: { working: ["tower", 2] } },
  { id: "alba-flocks", place: "alba-fucens-303", icon: "sheep", title: "Summer pastures", text: "Keep two managed pastures working on the uplands above the lake.", points: 3, test: { working: ["pasture", 2] } },
  { id: "alba-six-thousand", place: "alba-fucens-303", icon: "people", title: "Six thousand colonists", text: "Reach 800 residents. Rome enrolled six thousand settlers for Alba in 303 BCE (Livy 10.1).", points: 4, test: { population: 800 } },
  { id: "paestum-temples", place: "paestum-273", icon: "temple", title: "The old gods kept", text: "Keep three temples working and the priests\u2019 support at 75 for three years. The Greek temples of Poseidonia stayed in use under the colony.", points: 3, test: { day: 1080, working: ["temple", 3], support: [2, 75] } },
  { id: "paestum-paterae", place: "paestum-273", icon: "coins", title: "Golden bowls for Rome", text: "Hold 6,000 coins. In 216 the Paestans sent golden bowls to the senate (Livy 22.36).", points: 3, test: { treasury: 6e3 } },
  { id: "paestum-ships", place: "paestum-273", icon: "harbor", title: "Ships for the fleet", text: "Send grain to the legions twice. In 210 BCE Paestum sent ships to the fleet besieging Tarentum (Livy 26.39).", points: 3, test: { served: 2 } },
  { id: "placentia-holds", place: "placentia-218", icon: "shield", title: "The colony holds", text: "Keep 500 residents through three years of war. Placentia held out against Hasdrubal in 207 BCE (Livy 27.39).", points: 4, test: { day: 1080, population: 500 } },
  { id: "placentia-river", place: "placentia-218", icon: "landing", title: "Grain up the Po", text: "Bring 600 grain in by river and keep the landing in repair.", points: 3, test: { imported: 600, working: ["landing", 1] } },
  { id: "placentia-refounded", place: "placentia-218", icon: "people", title: "Colonists again", text: "Reach 800 residents. New settlers were sent to Placentia and Cremona in 190 BCE (Livy 37.46\u201347).", points: 3, test: { population: 800 } },
  { id: "brund-harbour", place: "brundisium-244", icon: "harbor", title: "A harbour for fleets", text: "Build a stone quay and bring in 800 grain by sea.", points: 3, test: { imported: 800, working: ["harbor", 1] } },
  { id: "brund-eighteen", place: "brundisium-244", icon: "military", title: "Among the eighteen", text: "Send grain to the legions twice. Brundisium was one of the eighteen colonies that kept faith in 209 BCE (Livy 27.10).", points: 3, test: { served: 2 } },
  { id: "brund-crossing", place: "brundisium-244", icon: "granary", title: "Stores for the crossing", text: "Hold 6,000 grain. In 200 BCE the consul\u2019s army crossed to Macedonia from Brundisium (Livy 31.14).", points: 3, test: { grain: 6e3 } },
  { id: "aquileia-towers", place: "aquileia-181", icon: "tower", title: "Watch on the Alps", text: "Keep two watchtowers and a drill ground working on the northern march.", points: 3, test: { working: ["tower", 2], drill: ["barracks", 1] } },
  { id: "aquileia-families", place: "aquileia-181", icon: "people", title: "Fifteen hundred families", text: "Reach 800 residents. In 169 BCE Rome added fifteen hundred families to Aquileia (Livy 43.17).", points: 4, test: { population: 800 } },
  { id: "aquileia-river", place: "aquileia-181", icon: "landing", title: "Port of the north", text: "Bring 600 grain in by water and keep the landing in repair.", points: 3, test: { imported: 600, working: ["landing", 1] } },
  { id: "tarraco-depot", place: "tarraco-218", icon: "granary", title: "The army\u2019s granary", text: "Hold 8,000 grain for the legions in Spain.", points: 3, test: { grain: 8e3 } },
  { id: "tarraco-legions", place: "tarraco-218", icon: "military", title: "Feed the Scipios", text: "Send grain to the legions twice.", points: 3, test: { served: 2 } },
  { id: "tarraco-trade", place: "tarraco-218", icon: "amphora", title: "Iberian grain", text: "Buy 800 grain from the neighbouring peoples and from overseas.", points: 3, test: { imported: 800 } },
  { id: "puteoli-quay", place: "puteoli-194", icon: "harbor", title: "A port of trade", text: "Keep a stone quay and a warehouse working.", points: 3, test: { working: ["harbor", 1], store: ["warehouse", 1] } },
  { id: "puteoli-wealth", place: "puteoli-194", icon: "coins", title: "Little Delos", text: "Hold 12,000 coins. Puteoli grew into Italy\u2019s great port for the eastern trade.", points: 4, test: { treasury: 12e3 } },
  { id: "puteoli-growth", place: "puteoli-194", icon: "people", title: "Beyond three hundred", text: "Reach 700 residents from the colony\u2019s three hundred founding families (Livy 34.45).", points: 3, test: { population: 700 } },
  { id: "agy-ploughmen", place: "sicily-agyrium", icon: "farm", title: "The ploughmen stay", text: "Keep 150 tenant cultivators through Verres\u2019s governorship, to 70 BCE. Cicero says Agyrium\u2019s 250 farmers fell to 80 (Verrines 2.3.120).", points: 4 },
  { id: "agy-heracles", place: "sicily-agyrium", icon: "temple", title: "Heracles and Iolaus", text: "Keep a temple standing and the priests\u2019 support at 75. Diodorus describes Agyrium\u2019s cults of Heracles and Iolaus (4.24).", points: 3 },
  { id: "agy-frumentum", place: "sicily-agyrium", icon: "landing", title: "The tithe to Syracuse", text: "Deliver the full year\u2019s grain remittance to Syracuse; it needs reserves, freight and an open route.", points: 3 }
]);
var deedsFor = (w) => hasLocal(w) ? DEEDS.filter((d) => d.place === w.options.scenario) : [];
var DEED_TESTS = Object.fromEntries(DEEDS.filter((d) => d.test).map((d) => [d.id, d.test]));
var workingCount = (w, type) => w.map.tiles.filter((t) => t.building?.type === type && t.building.progress === 100 && (t.building.condition ?? 100) >= 25).length;
function deedMeasures(w, test) {
  const out = [];
  for (const [k, v] of Object.entries(test)) {
    if (Array.isArray(v)) out.push(typeof v[0] === "string" ? [workingCount(w, v[0]), v[1]] : [w.factions[v[0]].support, v[1]]);
    else out.push([k === "served" ? w.living?.served ?? 0 : k === "imported" ? w.stats.imported : k === "population" ? w.population : k === "grain" ? w.grain : k === "treasury" ? w.treasury : w.day, v]);
  }
  return out;
}
var honoursFor = (w) => [...HONOURS, ...deedsFor(w)];
var HONOUR_IDS = [...HONOURS, ...DEEDS].map((h) => h.id);
var int = (n, min = 0, max2 = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= min && n <= max2;
var dayOf = (w, e) => (w.startYearBCE - e.yearBCE) * YEAR + e.at;
function createLiving(w) {
  evidenceProfileOf(w);
  const p = w.population;
  const children = Math.floor(p * 35 / 100), elders = Math.floor(p * 7 / 100);
  let news = 0;
  while (news < CHRONICLE.length && dayOf(w, CHRONICLE[news]) < 0) news++;
  return {
    ages: [children, p - children - elders, elders],
    acc: { birth: [0, 0, 0, 0], death: [0, 0, 0, 0], age: [0, 0] },
    tally: { births: 0, deaths: 0, arrivals: 0, departures: 0, minFood: 100, startPopulation: p, startTreasury: w.treasury },
    years: [],
    war: null,
    warStart: 0,
    wars: 0,
    served: 0,
    tributum: true,
    news,
    honours: [],
    ...hasLocal(w) ? { local: localStart(w) } : {}
  };
}
function localStart(w) {
  const list2 = localChronicle(w);
  let i = 0;
  while (i < list2.length && dayOf(w, list2[i]) < 0) i++;
  return i;
}
function livingLabor(w) {
  const [children, adults] = w.living.ages;
  return Math.floor(adults * 90 / 100 + children * 12 / 100);
}
function reconcileAges(L, population) {
  let diff = population - (L.ages[0] + L.ages[1] + L.ages[2]);
  if (diff > 0) {
    L.ages[1] += diff;
    return;
  }
  for (const i of [1, 0, 2]) {
    const take = Math.min(L.ages[i], -diff);
    L.ages[i] -= take;
    diff += take;
    if (!diff) return;
  }
}
function demography(w, ctx) {
  const L = w.living, month2 = Math.floor(w.day % YEAR / 30), season2 = DEATH_SEASON[month2];
  let births = 0, deaths = 0;
  for (const c3 of w.cohorts) {
    if (c3.count <= 0) continue;
    let birthBp = 400;
    if (c3.food < 85) birthBp = Math.floor(birthBp * Math.max(20, c3.food) / 85);
    if (c3.health < 60) birthBp = Math.floor(birthBp * 8 / 10);
    if (w.activeLevy > 0) birthBp = Math.floor(birthBp * 93 / 100);
    let deathBp = c3.id === 3 ? 280 : 325;
    deathBp = Math.floor(deathBp * season2 / 1e4);
    if (c3.food < 85) deathBp = Math.floor(deathBp * (60 + 85 - c3.food) / 60);
    if (c3.health < 70) deathBp = Math.floor(deathBp * (70 + 70 - c3.health) / 70);
    L.acc.birth[c3.id] += c3.count * birthBp;
    L.acc.death[c3.id] += c3.count * deathBp;
    const b = Math.floor(L.acc.birth[c3.id] / B), d = Math.min(c3.count - 1, Math.floor(L.acc.death[c3.id] / B));
    L.acc.birth[c3.id] -= b * B;
    L.acc.death[c3.id] = Math.max(0, L.acc.death[c3.id] - Math.floor(L.acc.death[c3.id] / B) * B);
    c3.count += b - Math.max(0, d);
    births += b;
    deaths += Math.max(0, d);
  }
  L.ages[0] += births;
  const risk = [14, 7, 30].map((r, i) => L.ages[i] * r), total = risk[0] + risk[1] + risk[2];
  let remaining = deaths;
  for (const i of [2, 0]) {
    const n = Math.min(L.ages[i], remaining, total ? Math.round(deaths * risk[i] / total) : 0);
    L.ages[i] -= n;
    remaining -= n;
  }
  for (const i of [1, 0, 2]) {
    const n = Math.min(L.ages[i], remaining);
    L.ages[i] -= n;
    remaining -= n;
  }
  L.acc.age[0] += L.ages[0];
  L.acc.age[1] += L.ages[1];
  const grow = Math.min(L.ages[0], Math.floor(L.acc.age[0] / 180)), old = Math.min(L.ages[1], Math.floor(L.acc.age[1] / 540));
  L.acc.age[0] -= Math.floor(L.acc.age[0] / 180) * 180;
  L.acc.age[1] -= Math.floor(L.acc.age[1] / 540) * 540;
  L.ages[0] -= grow;
  L.ages[1] += grow - old;
  L.ages[2] += old;
  L.tally.births += births;
  L.tally.deaths += deaths;
  ctx.refresh();
}
var BROUGHT = [30, 60, 90];
function migration(w, ctx) {
  const L = w.living, food = Math.min(...w.cohorts.map((c3) => c3.food));
  const room = w.housing - w.population;
  const stored = w.grain + w.estates.reduce((n, e) => n + e.grain, 0);
  if (Math.floor(w.day / 30) % 3 === 0 && room > 4 && food >= 80 && w.health >= 60 && stored >= w.population * 18 && (w.stats.lastHarvest ?? 0) >= w.population * 40) {
    const repute = Math.floor((w.factions.reduce((n, f) => n + f.support, 0) / w.factions.length - 50) / 10);
    const rate = Math.max(0, 1 + roll(w, "living-migration", w.day, 3) + (L.war ? 2 : 0) + repute);
    const arrivals = Math.min(room - 2, Math.max(1, Math.floor(w.population * rate * 3 / 1e3)));
    const shares = [Math.ceil(arrivals * 60 / 100), Math.floor(arrivals * 20 / 100)];
    shares.push(arrivals - shares[0] - shares[1]);
    for (const [i, n] of shares.entries()) {
      const incolae2 = legalPopulations(w) && i !== 1 ? w.society.groups.find((g) => g.cohort === i && g.citizenship === "peregrine") : null, foreign = incolae2 ? Math.floor(n / 2) : 0;
      if (foreign) for (const x of [incolae2, w.society.aggregate.find((a) => a.id === i)]) {
        x.count += foreign;
        x.wealth += foreign * BROUGHT[i];
      }
      w.cohorts[i].count += n;
      w.cohorts[i].wealth += n * BROUGHT[i];
    }
    L.ages[1] += arrivals - Math.floor(arrivals / 4);
    L.ages[0] += Math.floor(arrivals / 4);
    L.tally.arrivals += arrivals;
    ctx.refresh();
  }
}
function applyEffects(w, ctx, effects = {}) {
  if (effects.support) {
    for (const [i, d] of effects.support.entries()) if (w.factions[i]) w.factions[i].support = clamp(w.factions[i].support + d, 0, 100);
  }
  if (effects.closeRoutes) {
    const defs = getBuildings(w), works = worksCount(w, (k) => defs[k]?.role), days = works.tower ? closureDays(effects.closeRoutes, works) : effects.closeRoutes;
    for (const r of w.routes) if (r.type === "road" && roll(w, "living-route", w.day * 8 + r.id, 3) === 0) r.closedUntil = Math.max(r.closedUntil, w.day + days);
  }
  if (effects.roads) {
    for (const r of w.routes) if (r.type === "road") r.capacity += 60;
  }
  if (effects.endTributum) w.living.tributum = false;
  if (effects.seas) {
    for (const r of w.routes) if (r.type === "sea" || r.type === "river") r.capacity += 100;
  }
}
function chronicle(w, ctx) {
  const L = w.living;
  if (w.historyMode === "counterfactual") return;
  while (L.news < CHRONICLE.length) {
    const e = CHRONICLE[L.news];
    const jitter = w.historyMode === "grounded" ? roll(w, "living-news", L.news, 41) - 20 : 0;
    if (dayOf(w, e) + jitter > w.day) break;
    L.news++;
    if (e.war !== void 0) {
      if (e.war && !L.war) {
        L.war = e.war;
        L.warStart = w.day;
      } else if (e.war === null && L.war) {
        L.war = null;
        L.wars++;
      }
    }
    applyEffects(w, ctx, e.effects);
    const provenance = chronicleReportProvenance(w, e, dayOf(w, e), jitter);
    const severity = e.kind === "war" ? "significant" : "info";
    if (provenance) ctx.report("politics", e.title, e.text, severity, provenance);
    else ctx.report("politics", e.title, e.text, severity);
    if (e.petition) offer(w, ctx, e.petition);
  }
  if (!hasLocal(w)) return;
  const list2 = localChronicle(w);
  while (L.local < list2.length) {
    const e = list2[L.local];
    const jitter = w.historyMode === "grounded" ? roll(w, "living-local-news", L.local, 41) - 20 : 0;
    if (dayOf(w, e) + jitter > w.day) break;
    L.local++;
    if (e.war !== void 0) {
      if (e.war && !L.war) {
        L.war = e.war;
        L.warStart = w.day;
      } else if (e.war === null && L.war) {
        L.war = null;
        L.wars++;
      }
    }
    applyEffects(w, ctx, e.effects);
    const provenance = chronicleReportProvenance(w, e, dayOf(w, e), jitter);
    const severity = e.kind === "war" ? "significant" : "info";
    if (provenance) ctx.report("politics", e.title, e.text, severity, provenance);
    else ctx.report("politics", e.title, e.text, severity);
    if (e.petition) offer(w, ctx, e.petition);
  }
}
function offer(w, ctx, kind2) {
  const { choice: choice2 } = ctx;
  if (kind2 === "requisition") ctx.addDecision("requisition", "The legions need grain", `Commissaries ask the town for grain${w.living.war ? ` for the ${w.living.war}` : ""}. Supply is not compulsory, but loyalty is remembered in Rome.`, [
    choice2("supply", "Send grain \xB7 300", "The public reserve ships 300 grain to the army. Landed families and Rome approve."),
    choice2("plead", "Plead poverty", "Keep the grain. Landed families think the town shirks its duty.")
  ], 60);
  else if (kind2 === "tributum" && w.living.tributum) ctx.addDecision("tributum", "The tributum is due", "Rome levies its war tax on citizens according to their census rating.", [
    choice2("collect", "Collect from households", "Each household group pays a twentieth of its wealth. Common households resent it."),
    choice2("treasury", "Pay from the treasury \xB7 250", "The town pays on its citizens\u2019 behalf. Popular, but expensive.")
  ], 60);
  else if (kind2 === "frumentum") ctx.addDecision("frumentum", "The governor orders grain", "The praetor buys grain from the town at the official price, below what the market pays.", [
    choice2("deliver", "Deliver 250 grain", "The reserve ships 250 grain to Syracuse and the town receives 150 coins. Landholders and Rome approve."),
    choice2("appeal", "Appeal to patrons in Rome", "Keep the grain and seek protection. Landholders fear the governor; common households approve.")
  ], 60);
  else if (kind2 === "colonists") ctx.addDecision("colonists", "Settlers ask for a place", "Families with a land grant and a little money ask to join the town.", [
    choice2("welcome", "Welcome forty settlers", "Needs room for them in the town\u2019s housing. More hands, more mouths."),
    choice2("decline", "Send them on", "No change.")
  ], 60);
}
function livingDecisionIssue(w, d, c3) {
  if (d.kind === "requisition" && c3 === "supply" && w.grain < 300) return { ok: false, code: "GRAIN", message: "Sending grain requires 300 in the public reserve." };
  if (d.kind === "tributum" && c3 === "treasury" && (!w.authority.spend || w.treasury < 250)) return { ok: false, code: "FUNDS", message: "Paying the tributum requires 250 coins and spending authority." };
  if (d.kind === "frumentum" && c3 === "deliver" && w.grain < 250) return { ok: false, code: "GRAIN", message: "Delivering grain requires 250 in the public reserve." };
  if (d.kind === "colonists" && c3 === "welcome" && w.population + 40 > w.housing + 10) return { ok: false, code: "HOUSING", message: "There is no room for forty more residents. Build roads so owners can add housing." };
  return null;
}
function resolveLivingDecision(w, d, c3, ctx) {
  const L = w.living;
  if (d.kind === "requisition") {
    if (c3 === "supply") {
      w.grain -= 300;
      w.stats.grainLedger.aid += 300;
      w.stats.grainExported += 300;
      w.factions[1].support = clamp(w.factions[1].support + 4, 0, 100);
      if (L) L.served++;
    } else w.factions[1].support = clamp(w.factions[1].support - 6, 0, 100);
  } else if (d.kind === "tributum") {
    if (c3 === "collect") {
      for (const g of w.cohorts) g.wealth -= Math.floor(g.wealth / 20);
      w.factions[0].support = clamp(w.factions[0].support - 6, 0, 100);
    } else {
      w.treasury -= 250;
      w.factions[0].support = clamp(w.factions[0].support + 2, 0, 100);
    }
  } else if (d.kind === "frumentum") {
    if (c3 === "deliver") {
      w.grain -= 250;
      w.stats.grainLedger.aid += 250;
      w.stats.grainExported += 250;
      w.treasury += 150;
      w.factions[1].support = clamp(w.factions[1].support + 3, 0, 100);
    } else {
      w.factions[1].support = clamp(w.factions[1].support - 3, 0, 100);
      w.factions[0].support = clamp(w.factions[0].support + 2, 0, 100);
    }
  } else if (d.kind === "colonists" && c3 === "welcome") {
    w.cohorts[1].count += 25;
    w.cohorts[1].wealth += 25 * 80;
    w.cohorts[0].count += 15;
    w.cohorts[0].wealth += 15 * 30;
    if (L) {
      L.ages[1] += 30;
      L.ages[0] += 10;
      L.tally.arrivals += 40;
    }
    ctx.refresh();
  }
}
function earned(w, id2) {
  const L = w.living;
  if (Object.hasOwn(DEED_TESTS, id2)) return deedMeasures(w, DEED_TESTS[id2]).every(([v, goal]) => v >= goal);
  switch (id2) {
    case "benefactor":
      return w.journal.some((j) => j.command?.type === "build" && w.map.tiles[j.command.tile]?.building?.progress === 100);
    case "harvest":
      return w.stats.harvestHistory.length > 0;
    case "year":
      return w.day >= YEAR;
    case "water":
      return w.map.tiles.filter((t) => t.building?.type === "well" && t.building.progress === 100 && (t.building.condition ?? 100) >= 25).length >= 2;
    case "trade":
      return w.stats.imported > 0;
    case "plenty":
      return L.years.some((y) => y.minFood >= 85);
    case "growing":
      return w.population >= 600;
    case "builders":
      return w.stats.privateBuildings >= 5;
    case "feast":
      return w.lastFestival > 0;
    case "loyal":
      return L.served > 0;
    case "concord":
      return w.factions.every((f) => f.support >= 70);
    case "treasury":
      return w.treasury >= 1e4;
    case "survivor":
      return L.wars > 0;
    case "thriving":
      return w.population >= 1e3;
    case "decade":
      return w.day >= YEAR * 10;
    case "agy-ploughmen":
      return w.day >= YEAR * 3 && w.cohorts[1].count >= 150;
    case "agy-heracles":
      return w.factions[2].support >= 75 && w.map.tiles.some((t) => t.building?.type === "temple" && t.building.progress === 100 && (t.building.condition ?? 100) >= 25);
    case "agy-frumentum": {
      const d = provincialDuty(w);
      return d.delivered >= d.required;
    }
    default:
      return false;
  }
}
function honours(w, ctx) {
  const L = w.living;
  for (const h of honoursFor(w)) if (!L.honours.some((x) => x.id === h.id) && earned(w, h.id)) {
    L.honours.push({ id: h.id, day: w.day });
    ctx.report("administration", `${h.place ? "Deed" : "Honour"}: ${h.title}`, h.text, "significant");
  }
}
function census(w, ctx) {
  const L = w.living, t = L.tally;
  t.minFood = Math.min(t.minFood, ...w.cohorts.map((c3) => c3.food));
  if (w.day % YEAR !== 0 || w.day === 0) return;
  const harvest2 = w.stats.harvestHistory.at(-1);
  L.years.push({
    year: w.day / YEAR,
    births: t.births,
    deaths: t.deaths,
    arrivals: t.arrivals,
    departures: Math.max(0, t.startPopulation + t.births + t.arrivals - t.deaths - w.population),
    population: w.population,
    startPopulation: t.startPopulation,
    treasury: w.treasury,
    startTreasury: t.startTreasury,
    harvest: harvest2 && harvest2.day > w.day - YEAR ? harvest2.quantity : 0,
    minFood: t.minFood,
    war: L.war
  });
  if (L.years.length > 60) L.years.shift();
  ctx.report("population", "The year\u2019s reckoning", `${t.births} born, ${t.deaths} died, ${t.arrivals} settled. ${w.population} residents.`);
  L.tally = { births: 0, deaths: 0, arrivals: 0, departures: 0, minFood: 100, startPopulation: w.population, startTreasury: w.treasury };
}
function wartime(w, ctx) {
  if (!w.living.war) return;
  if (roll(w, "living-war", w.day, 8) === 0) offer(w, ctx, roll(w, "living-war-kind", w.day, 2) ? "requisition" : hasLocal(w) && w.options.scenario === "sicily-agyrium" ? "frumentum" : "tributum");
}
function monthlyLiving(w, ctx) {
  demography(w, ctx);
  migration(w, ctx);
  reconcileAges(w.living, w.population);
  chronicle(w, ctx);
  wartime(w, ctx);
  census(w, ctx);
  honours(w, ctx);
  reconcileAges(w.living, w.population);
}
function syncLiving(w) {
  if (w.living) reconcileAges(w.living, w.population);
}
var LIVING_PETITIONS = { requisition: ["supply", "plead"], tributum: ["collect", "treasury"], colonists: ["welcome", "decline"], frumentum: ["deliver", "appeal"] };
function validateLiving(w, requireState4) {
  evidenceProfileOf(w);
  const L = w.living;
  if (w.options.rules !== LIVING_RULES) {
    requireState4(L === void 0, "living state without living rules");
    return;
  }
  const keys = "ages acc tally years war warStart wars served tributum news honours" + (hasLocal(w) ? " local" : "");
  requireState4(L && typeof L === "object" && Object.keys(L).sort().join(" ") === keys.split(" ").sort().join(" "), "living record");
  requireState4(Array.isArray(L.ages) && L.ages.length === 3 && L.ages.every((n) => int(n)) && L.ages[0] + L.ages[1] + L.ages[2] === w.population, "living age structure");
  requireState4(L.acc && Array.isArray(L.acc.birth) && L.acc.birth.length === 4 && L.acc.birth.every((n) => int(n, 0, B * 1e3)) && Array.isArray(L.acc.death) && L.acc.death.length === 4 && L.acc.death.every((n) => int(n, 0, B * 1e3)) && Array.isArray(L.acc.age) && L.acc.age.length === 2 && L.acc.age.every((n) => int(n)), "living accumulators");
  requireState4(L.tally && ["births", "deaths", "arrivals", "departures", "minFood", "startPopulation", "startTreasury"].every((k) => int(L.tally[k])) && Object.keys(L.tally).length === 7, "living tally");
  requireState4(Array.isArray(L.years) && L.years.length <= 60 && L.years.every((y) => y && int(y.year, 1) && int(y.population) && int(y.births) && int(y.deaths)), "living census years");
  requireState4((L.war === null || typeof L.war === "string") && int(L.warStart) && int(L.wars) && int(L.served) && typeof L.tributum === "boolean" && int(L.news, 0, CHRONICLE.length), "living war state");
  if (hasLocal(w)) requireState4(int(L.local, 0, localChronicle(w).length), "living local chronicle");
  requireState4(Array.isArray(L.honours) && L.honours.every((h) => HONOUR_IDS.includes(h.id) && (!DEEDS.some((d) => d.id === h.id) || deedsFor(w).some((d) => d.id === h.id)) && int(h.day, 0, w.day)) && new Set(L.honours.map((h) => h.id)).size === L.honours.length, "living honours");
}
var honourOf = (id2) => HONOURS.find((x) => x.id === id2) || DEEDS.find((x) => x.id === id2);
var dignitas = (w) => (w.living?.honours || []).reduce((s, h) => s + (honourOf(h.id)?.points || 0), 0);

// src/contracts.js
var CONTRACT_REVISION = "contracts-v1";
var newContracts = (w) => w.options.contractRevision === CONTRACT_REVISION;
function validateContractRevision(options) {
  if (Object.hasOwn(options, "contractRevision") && options.contractRevision !== CONTRACT_REVISION) throw new Error("Unknown contract revision");
}

// src/fasti.js
var PRAENOMINA = { A: "Aulus", Ap: "Appius", C: "Gaius", Cn: "Gnaeus", D: "Decimus", L: "Lucius", M: "Marcus", "M'": "Manius", Mam: "Mamercus", N: "Numerius", P: "Publius", Q: "Quintus", Ser: "Servius", Sex: "Sextus", Sp: "Spurius", T: "Titus", Ti: "Tiberius", Imp: "Imperator" };
var RAW = `303 Ser. Cornelius Lentulus|L. Genucius Aventinensis
302 M. Livius Denter|M. Aemilius Paullus
300 M. Valerius Corvus V|Q. Appuleius Pansa
299 M. Fulvius Paetinus|T. Manlius Torquatus
298 L. Cornelius Scipio Barbatus|Cn. Fulvius Maximus Centumalus
297 Q. Fabius Maximus Rullianus IV|P. Decius Mus III
296 L. Volumnius Flamma Violens II|Ap. Claudius Caecus II
295 Q. Fabius Maximus Rullianus V|P. Decius Mus IV
294 L. Postumius Megellus II|M. Atilius Regulus
293 L. Papirius Cursor|Sp. Carvilius Maximus
292 Q. Fabius Maximus Gurges|D. Junius Brutus Scaeva
291 L. Postumius Megellus III|C. Junius Bubulcus Brutus
290 P. Cornelius Rufinus|M'. Curius Dentatus
289 M. Valerius Maximus Corvinus II|Q. Caedicius Noctua
288 Q. Marcius Tremulus II|P. Cornelius Arvina II
287 M. Claudius Marcellus|C. Nautius Rutilus
286 M. Valerius Maximus|C. Aelius Paetus
285 C. Claudius Canina|M. Aemilius Lepidus
284 C. Servilius Tucca|L. Caecilius Metellus Denter
283 P. Cornelius Dolabella|Cn. Domitius Calvinus Maximus
282 C. Fabricius Luscinus|Q. Aemilius Papus
281 L. Aemilius Barbula|Q. Marcius Philippus
280 P. Valerius Laevinus|Ti. Coruncanius
279 P. Sulpicius Saverrio|P. Decius Mus
278 C. Fabricius Luscinus II|Q. Aemilius Papus II
277 P. Cornelius Rufinus II|C. Junius Bubulcus Brutus II
276 Q. Fabius Maximus Gurges II|C. Genucius Clepsina
275 M'. Curius Dentatus II|L. Cornelius Lentulus Caudinus
274 M'. Curius Dentatus III|Ser. Cornelius Merenda
273 C. Fabius Licinus|C. Claudius Canina II
272 L. Papirius Cursor II|Sp. Carvilius Maximus II
271 C. Quinctius Claudus|L. Genucius Clepsina
270 C. Genucius Clepsina II|Cn. Cornelius Blasio
269 Q. Ogulnius Gallus|C. Fabius Pictor
268 P. Sempronius Sophus|Ap. Claudius Russus
267 M. Atilius Regulus|L. Julius Libo
266 D. Junius Pera|N. Fabius Pictor
265 Q. Fabius Maximus Gurges|L. Mamilius Vitulus
264 Ap. Claudius Caudex|M. Fulvius Flaccus
263 M'. Valerius Maximus Messalla|M'. Otacilius Crassus
262 L. Postumius Megellus|Q. Mamilius Vitulus
261 L. Valerius Flaccus|T. Otacilius Crassus
260 Cn. Cornelius Scipio Asina|C. Duilius
259 L. Cornelius Scipio|C. Aquillius Florus
258 A. Atilius Caiatinus|C. Sulpicius Paterculus
257 C. Atilius Regulus|Cn. Cornelius Blasio II
256 L. Manlius Vulso Longus|Q. Caedicius
255 Ser. Fulvius Paetinus Nobilior|M. Aemilius Paullus
254 Cn. Cornelius Scipio Asina II|A. Atilius Caiatinus II
253 Cn. Servilius Caepio|C. Sempronius Blaesus
252 C. Aurelius Cotta|P. Servilius Geminus
251 L. Caecilius Metellus|C. Furius Pacilus
250 C. Atilius Regulus II|L. Manlius Vulso Longus II
249 P. Claudius Pulcher|L. Junius Pullus
248 C. Aurelius Cotta II|P. Servilius Geminus II
247 L. Caecilius Metellus II|N. Fabius Buteo
246 M'. Otacilius Crassus II|M. Fabius Licinus
245 M. Fabius Buteo|C. Atilius Bulbus
244 A. Manlius Torquatus Atticus|C. Sempronius Blaesus II
243 C. Fundanius Fundulus|C. Sulpicius Galus
242 C. Lutatius Catulus|A. Postumius Albinus
241 A. Manlius Torquatus Atticus II|Q. Lutatius Cerco
240 C. Claudius Centho|M. Sempronius Tuditanus
239 C. Mamilius Turrinus|Q. Valerius Falto
238 Ti. Sempronius Gracchus|P. Valerius Falto
237 L. Cornelius Lentulus Caudinus|Q. Fulvius Flaccus
236 P. Cornelius Lentulus Caudinus|C. Licinius Varus
235 T. Manlius Torquatus|C. Atilius Bulbus II
234 L. Postumius Albinus|Sp. Carvilius Maximus Ruga
233 Q. Fabius Maximus Verrucosus|M'. Pomponius Matho
232 M. Aemilius Lepidus|M. Publicius Malleolus
231 M. Pomponius Matho|C. Papirius Maso
230 M. Aemilius Barbula|M. Junius Pera
229 L. Postumius Albinus II|Cn. Fulvius Centumalus
228 Sp. Carvilius Maximus Ruga II|Q. Fabius Maximus Verrucosus II
227 P. Valerius Flaccus|M. Atilius Regulus
226 M. Valerius Messalla|L. Apustius Fullo
225 L. Aemilius Papus|C. Atilius Regulus
224 T. Manlius Torquatus II|Q. Fulvius Flaccus II
223 C. Flaminius|P. Furius Philus
222 M. Claudius Marcellus|Cn. Cornelius Scipio Calvus
221 P. Cornelius Scipio Asina|M. Minucius Rufus
220 C. Lutatius Catulus|L. Veturius Philo
219 L. Aemilius Paullus|M. Livius Salinator
218 P. Cornelius Scipio|Ti. Sempronius Longus
217 Cn. Servilius Geminus|C. Flaminius II
216 L. Aemilius Paullus II|C. Terentius Varro
215 L. Postumius Albinus III|Ti. Sempronius Gracchus
214 Q. Fabius Maximus Verrucosus IV|M. Claudius Marcellus III
213 Q. Fabius Maximus|Ti. Sempronius Gracchus II
212 Q. Fulvius Flaccus III|Ap. Claudius Pulcher
211 Cn. Fulvius Centumalus Maximus|P. Sulpicius Galba Maximus
210 M. Claudius Marcellus IV|M. Valerius Laevinus II
209 Q. Fabius Maximus Verrucosus V|Q. Fulvius Flaccus IV
208 M. Claudius Marcellus V|T. Quinctius Crispinus
207 C. Claudius Nero|M. Livius Salinator II
206 L. Veturius Philo|Q. Caecilius Metellus
205 P. Cornelius Scipio|P. Licinius Crassus Dives
204 M. Cornelius Cethegus|P. Sempronius Tuditanus
203 Cn. Servilius Caepio|C. Servilius Geminus
202 M. Servilius Pulex Geminus|Ti. Claudius Nero
201 Cn. Cornelius Lentulus|P. Aelius Paetus
200 P. Sulpicius Galba Maximus II|C. Aurelius Cotta
199 L. Cornelius Lentulus|P. Villius Tappulus
198 T. Quinctius Flamininus|Sex. Aelius Paetus Catus
197 C. Cornelius Cethegus|Q. Minucius Rufus
196 L. Furius Purpureo|M. Claudius Marcellus
195 L. Valerius Flaccus|M. Porcius Cato
194 P. Cornelius Scipio Africanus II|Ti. Sempronius Longus
193 L. Cornelius Merula|Q. Minucius Thermus
192 L. Quinctius Flamininus|Cn. Domitius Ahenobarbus
191 P. Cornelius Scipio Nasica|M'. Acilius Glabrio
190 L. Cornelius Scipio Asiaticus|C. Laelius
189 M. Fulvius Nobilior|Cn. Manlius Vulso
188 M. Valerius Messalla|C. Livius Salinator
187 M. Aemilius Lepidus|C. Flaminius
186 Sp. Postumius Albinus|Q. Marcius Philippus
185 Ap. Claudius Pulcher|M. Sempronius Tuditanus
184 P. Claudius Pulcher|L. Porcius Licinus
183 M. Claudius Marcellus|Q. Fabius Labeo
182 Cn. Baebius Tamphilus|L. Aemilius Paullus
181 P. Cornelius Cethegus|M. Baebius Tamphilus
180 A. Postumius Albinus Luscus|C. Calpurnius Piso
179 Q. Fulvius Flaccus|L. Manlius Acidinus Fulvianus
178 M. Junius Brutus|A. Manlius Vulso
177 C. Claudius Pulcher|Ti. Sempronius Gracchus
176 Cn. Cornelius Scipio Hispallus|Q. Petillius Spurinus
175 P. Mucius Scaevola|M. Aemilius Lepidus II
174 Sp. Postumius Albinus Paullulus|Q. Mucius Scaevola
173 L. Postumius Albinus|M. Popillius Laenas
172 C. Popillius Laenas|P. Aelius Ligus
171 P. Licinius Crassus|C. Cassius Longinus
170 A. Hostilius Mancinus|A. Atilius Serranus
169 Q. Marcius Philippus II|Cn. Servilius Caepio
168 L. Aemilius Paullus II|C. Licinius Crassus
167 Q. Aelius Paetus|M. Junius Pennus
166 M. Claudius Marcellus|C. Sulpicius Galus
165 T. Manlius Torquatus|Cn. Octavius
164 A. Manlius Torquatus|Q. Cassius Longinus
163 Ti. Sempronius Gracchus II|M'. Juventius Thalna
162 P. Cornelius Scipio Nasica Corculum|C. Marcius Figulus
161 M. Valerius Messalla|C. Fannius Strabo
160 L. Anicius Gallus|M. Cornelius Cethegus
159 Cn. Cornelius Dolabella|M. Fulvius Nobilior
158 M. Aemilius Lepidus|C. Popillius Laenas II
157 Sex. Julius Caesar|L. Aurelius Orestes
156 L. Cornelius Lentulus Lupus|C. Marcius Figulus II
155 P. Cornelius Scipio Nasica Corculum II|M. Claudius Marcellus II
154 Q. Opimius|L. Postumius Albinus
153 Q. Fulvius Nobilior|T. Annius Luscus
152 M. Claudius Marcellus III|L. Valerius Flaccus
151 L. Licinius Lucullus|A. Postumius Albinus
150 T. Quinctius Flamininus|M'. Acilius Balbus
149 L. Marcius Censorinus|M'. Manilius
148 Sp. Postumius Albinus Magnus|L. Calpurnius Piso Caesoninus
147 P. Cornelius Scipio Aemilianus|C. Livius Drusus
146 Cn. Cornelius Lentulus|L. Mummius
145 Q. Fabius Maximus Aemilianus|L. Hostilius Mancinus
144 Ser. Sulpicius Galba|L. Aurelius Cotta
143 Ap. Claudius Pulcher|Q. Caecilius Metellus Macedonicus
142 L. Caecilius Metellus Calvus|Q. Fabius Maximus Servilianus
141 Cn. Servilius Caepio|Q. Pompeius
140 C. Laelius Sapiens|Q. Servilius Caepio
139 Cn. Calpurnius Piso|M. Popillius Laenas
138 P. Cornelius Scipio Nasica Serapio|D. Junius Brutus
137 M. Aemilius Lepidus Porcina|C. Hostilius Mancinus
136 L. Furius Philus|Sex. Atilius Serranus
135 Ser. Fulvius Flaccus|Q. Calpurnius Piso
134 P. Cornelius Scipio Aemilianus II|C. Fulvius Flaccus
133 P. Mucius Scaevola|L. Calpurnius Piso Frugi
132 P. Popillius Laenas|P. Rupilius
131 P. Licinius Crassus Dives Mucianus|L. Valerius Flaccus
130 L. Cornelius Lentulus|M. Perperna
129 C. Sempronius Tuditanus|M'. Aquillius
128 Cn. Octavius|T. Annius Rufus
127 L. Cassius Longinus Ravilla|L. Cornelius Cinna
126 M. Aemilius Lepidus|L. Aurelius Orestes
125 M. Plautius Hypsaeus|M. Fulvius Flaccus
124 C. Cassius Longinus|C. Sextius Calvinus
123 Q. Caecilius Metellus|T. Quinctius Flamininus
122 Cn. Domitius Ahenobarbus|C. Fannius
121 L. Opimius|Q. Fabius Maximus
120 P. Manilius|C. Papirius Carbo
119 L. Caecilius Metellus|L. Aurelius Cotta
118 M. Porcius Cato|Q. Marcius Rex
117 L. Caecilius Metellus Diadematus|Q. Mucius Scaevola
116 C. Licinius Geta|Q. Fabius Maximus Eburnus
115 M. Aemilius Scaurus|M. Caecilius Metellus
114 M'. Acilius Balbus|C. Porcius Cato
113 C. Caecilius Metellus Caprarius|Cn. Papirius Carbo
112 M. Livius Drusus|L. Calpurnius Piso Caesoninus
111 P. Cornelius Scipio Nasica|L. Calpurnius Bestia
110 M. Minucius Rufus|Sp. Postumius Albinus
109 Q. Caecilius Metellus|M. Junius Silanus
108 Ser. Sulpicius Galba|Hortensius
107 C. Marius|L. Cassius Longinus
106 Q. Servilius Caepio|C. Atilius Serranus
105 P. Rutilius Rufus|Cn. Mallius Maximus
104 C. Marius II|C. Flavius Fimbria
103 C. Marius III|L. Aurelius Orestes
102 C. Marius IV|Q. Lutatius Catulus
101 C. Marius V|M'. Aquillius
100 C. Marius VI|L. Valerius Flaccus
99 M. Antonius|A. Postumius Albinus
98 Q. Caecilius Metellus Nepos|T. Didius
97 Cn. Cornelius Lentulus|P. Licinius Crassus
96 Cn. Domitius Ahenobarbus|C. Cassius Longinus
95 L. Licinius Crassus|Q. Mucius Scaevola
94 C. Coelius Caldus|L. Domitius Ahenobarbus
93 C. Valerius Flaccus|M. Herennius
92 C. Claudius Pulcher|M. Perperna
91 L. Marcius Philippus|Sex. Julius Caesar
90 L. Julius Caesar|P. Rutilius Lupus
89 Cn. Pompeius Strabo|L. Porcius Cato
88 L. Cornelius Sulla|Q. Pompeius Rufus
87 Cn. Octavius|L. Cornelius Cinna
86 L. Cornelius Cinna II|C. Marius VII
85 L. Cornelius Cinna III|Cn. Papirius Carbo
84 Cn. Papirius Carbo II|L. Cornelius Cinna IV
83 L. Cornelius Scipio Asiaticus|C. Norbanus
82 C. Marius the younger|Cn. Papirius Carbo III
81 M. Tullius Decula|Cn. Cornelius Dolabella
80 L. Cornelius Sulla Felix II|Q. Caecilius Metellus Pius
79 P. Servilius Vatia|Ap. Claudius Pulcher
78 M. Aemilius Lepidus|Q. Lutatius Catulus
77 D. Junius Brutus|Mam. Aemilius Lepidus Livianus
76 Cn. Octavius|C. Scribonius Curio
75 L. Octavius|C. Aurelius Cotta
74 L. Licinius Lucullus|M. Aurelius Cotta
73 M. Terentius Varro Lucullus|C. Cassius Longinus
72 L. Gellius|Cn. Cornelius Lentulus Clodianus
71 P. Cornelius Lentulus Sura|Cn. Aufidius Orestes
70 Cn. Pompeius Magnus|M. Licinius Crassus
69 Q. Hortensius Hortalus|Q. Caecilius Metellus
68 L. Caecilius Metellus|Q. Marcius Rex
67 C. Calpurnius Piso|M'. Acilius Glabrio
66 M'. Aemilius Lepidus|L. Volcacius Tullus
65 L. Aurelius Cotta|L. Manlius Torquatus
64 L. Julius Caesar|C. Marcius Figulus
63 M. Tullius Cicero|C. Antonius Hybrida
62 D. Junius Silanus|L. Licinius Murena
61 M. Pupius Piso Frugi Calpurnianus|M. Valerius Messalla Niger
60 L. Afranius|Q. Caecilius Metellus Celer
59 C. Julius Caesar|M. Calpurnius Bibulus
58 L. Calpurnius Piso Caesoninus|A. Gabinius
57 P. Cornelius Lentulus Spinther|Q. Caecilius Metellus Nepos
56 Cn. Cornelius Lentulus Marcellinus|L. Marcius Philippus
55 Cn. Pompeius Magnus II|M. Licinius Crassus II
54 L. Domitius Ahenobarbus|Ap. Claudius Pulcher
53 Cn. Domitius Calvinus|M. Valerius Messalla Rufus
52 Cn. Pompeius Magnus III|Q. Caecilius Metellus Pius Scipio
51 Ser. Sulpicius Rufus|M. Claudius Marcellus
50 L. Aemilius Paullus|C. Claudius Marcellus
49 C. Claudius Marcellus|L. Cornelius Lentulus Crus
48 C. Julius Caesar II|P. Servilius Isauricus
47 Q. Fufius Calenus|P. Vatinius
46 C. Julius Caesar III|M. Aemilius Lepidus
45 C. Julius Caesar IV
44 C. Julius Caesar V|M. Antonius
43 C. Vibius Pansa Caetronianus|A. Hirtius
42 M. Aemilius Lepidus II|L. Munatius Plancus
41 L. Antonius|P. Servilius Isauricus II
40 Cn. Domitius Calvinus II|C. Asinius Pollio
39 L. Marcius Censorinus|C. Calvisius Sabinus
38 Ap. Claudius Pulcher|C. Norbanus Flaccus
37 M. Vipsanius Agrippa|L. Caninius Gallus
36 L. Gellius Poplicola|M. Cocceius Nerva
35 L. Cornificius|Sex. Pompeius
34 M. Antonius II|L. Scribonius Libo
33 Imp. Caesar II|L. Volcacius Tullus
32 Cn. Domitius Ahenobarbus|C. Sosius
31 Imp. Caesar III|M. Valerius Messalla Corvinus
30 Imp. Caesar IV|M. Licinius Crassus
29 Imp. Caesar V|Sex. Appuleius
28 Imp. Caesar VI|M. Vipsanius Agrippa II
27 Imp. Caesar Augustus VII|M. Vipsanius Agrippa III`;
var spelled = (name) => name.replace(/^([A-Z][a-z']*)\. /, (_, p) => `${PRAENOMINA[p]} `);
var FASTI = Object.freeze(Object.fromEntries(RAW.split("\n").map((line) => {
  const at2 = line.indexOf(" ");
  return [line.slice(0, at2), Object.freeze(line.slice(at2 + 1).split("|").map(spelled))];
})));
var SUFFECTS = Object.freeze({
  215: "M. Claudius Marcellus for the fallen L. Postumius Albinus; he abdicated on a flaw in the auspices, and Q. Fabius Maximus took his place (Livy 23.31)",
  176: "C. Valerius Laevinus for Cn. Cornelius Scipio Hispallus, who died in office (Livy 41.16\u201317)",
  162: "P. Cornelius Lentulus and Cn. Domitius Ahenobarbus after both consuls abdicated on a flaw in their election (Cicero, Nat. D. 2.11)",
  154: "M'. Acilius Glabrio for L. Postumius Albinus, who died in office",
  108: "M. Aurelius Scaurus for L. Hortensius, condemned before he took office",
  86: "L. Valerius Flaccus for C. Marius, who died on 13 January",
  45: "Q. Fabius Maximus and C. Trebonius, then C. Caninius Rebilus for a single day, after Caesar laid down his sole consulship",
  44: "P. Cornelius Dolabella for the murdered Caesar",
  43: "Octavian and Q. Pedius for Hirtius and Pansa, who fell at Mutina; then C. Carrinas and P. Ventidius"
});

// src/census.js
var CENSUS_CLASSES = Object.freeze([
  { id: "equites", name: "Equites", min: 1e3, centuries: 18, turnoutBp: 7e3, weight: 6 },
  { id: "prima", name: "First class", min: 400, centuries: 80, turnoutBp: 5e3, weight: 4 },
  { id: "secunda", name: "Second class", min: 300, centuries: 20, turnoutBp: 3e3, weight: 2 },
  { id: "tertia", name: "Third class", min: 200, centuries: 20, turnoutBp: 1500, weight: 1 },
  { id: "quarta", name: "Fourth class", min: 100, centuries: 20, turnoutBp: 800, weight: 1 },
  { id: "quinta", name: "Fifth class", min: 44, centuries: 30, turnoutBp: 400, weight: 1 },
  { id: "proletarii", name: "Proletarii (capite censi)", min: 0, centuries: 1, turnoutBp: 100, weight: 0 }
].map(Object.freeze));
var LAND_COINS = 30;
var romanCitizens = (g) => g.citizenship === "roman" && g.legalCondition !== "enslaved" && g.count > 0;
function censusRating(w, g) {
  let land2 = 0;
  for (const t of w.society.tenures) if (t.owner === g.id) {
    const e = w.estates.find((x) => x.id === t.estate);
    land2 += e.area * e.soil;
  }
  return Math.floor((g.wealth + Math.floor(land2 * LAND_COINS / 100)) / g.count);
}
function censusClass(w, g) {
  if (!romanCitizens(g)) return null;
  const r = censusRating(w, g);
  return CENSUS_CLASSES.find((c3) => r >= c3.min && (c3.id !== "equites" || g.legalCondition === "freeborn"));
}

// src/republican-governance.js
var GOVERNANCE_REVISION = "republican-governance-v1";
var republicanGovernance = (w) => w?.options?.governanceRevision === GOVERNANCE_REVISION;
function validateGovernanceOptions(o) {
  if (Object.hasOwn(o, "governanceRevision") && (o.governanceRevision !== GOVERNANCE_REVISION || o.contractRevision !== "contracts-v1" || o.populationRevision !== "legal-populations-v1")) throw new Error("Republican governance requires contracts-v1 and legal-populations-v1");
}
function institutionalProfile(w) {
  if (w.options.scenario === "sicily-agyrium") return "provincial-city";
  const town = townOf(w.options.scenario);
  if (town) return w.settlement?.realm?.municipium ? "citizen-colony" : town.profile;
  if (w.options.founding?.charter === "latin") return "latin-colony";
  if (w.options.scenario === "italian-allied-town") return "italian-ally";
  if (w.options.scenario === "colony" || w.geography?.atlasId === "ostia-castrum") return "citizen-colony";
  return "appointed-commission";
}
var consuls = (w, year2) => w.historyMode !== "counterfactual" && FASTI[year2];
var datedLatinObligation = (w) => republicanGovernance(w) && w.options.scenario === "fregellae-209" && w.historyMode === "chronology";
var firstGovernanceDemandDay = (w) => datedLatinObligation(w) ? 90 : 540;
function governanceOfficeEligible(w, a) {
  if (!a) return false;
  const g = w.society.groups.find((g2) => g2.id === a.group);
  if (!g || g.legalCondition !== "freeborn") return false;
  const profile = institutionalProfile(w);
  return ["italian-ally", "latin-colony", "provincial-city"].includes(profile) ? g.citizenship === "local" || profile !== "provincial-city" && g.citizenship === "latin" : g.citizenship === "roman";
}
var eligibleGroups = (w) => w.society.groups.filter((g) => g.legalCondition === "freeborn" && (["italian-ally", "latin-colony"].includes(institutionalProfile(w)) ? ["local", "latin"].includes(g.citizenship) : g.citizenship === "roman"));
var civicDutyLabor = (w) => republicanGovernance(w) && w.governance?.readinessUntil > w.day ? 6 : 0;
var ROME_DAYS = Object.freeze({ ostia: 1, ...Object.fromEntries(Object.values(TOWNS).map((t) => [t.place, t.romeDays])) });
var COMITIA_NOTICE = 20;
var COMITIA_COST = 60;
var COMITIA_FAVOUR = 120;
var romeTravelDays = (w) => ROME_DAYS[w.geography?.placeId] ?? 3;
var comitiaLabor = (w) => republicanGovernance(w) && w.governance.comitia?.status === "away" ? w.governance.comitia.count : 0;
var consularEntry = (w, year2) => year2 > 222 ? (w.startYearBCE - year2) * 360 + 1 : year2 > 153 ? (w.startYearBCE - year2) * 360 + 15 : (w.startYearBCE - year2 - 1) * 360 + 301;
function consularYearOn(w, day) {
  const g = w.startYearBCE - Math.floor(day / 360);
  return [g, g - 1].find((y) => consularEntry(w, y) === day) ?? null;
}
function consularYearAt(w, day) {
  let y = w.startYearBCE + 1;
  while (consularEntry(w, y - 1) <= day) y--;
  return consularEntry(w, y) <= day && consularEntry(w, y) > 0 ? y : null;
}
function consularNews(w, day) {
  const now = consularYearAt(w, day);
  if (now === null) return 0;
  let first = w.startYearBCE + 1;
  while (consularEntry(w, first) < 1) first--;
  return Math.min(40, first - now + 1);
}
function comitiaCalendar(w, day) {
  const travel = romeTravelDays(w);
  let year2 = w.startYearBCE;
  while (consularEntry(w, year2) <= day + travel + COMITIA_NOTICE) year2--;
  const election2 = consularEntry(w, year2);
  return { year: year2, election: election2, depart: election2 - travel - 2, notice: election2 - travel - 2 - COMITIA_NOTICE, returns: election2 + travel + 1 };
}
function comitiaMembers(w, funded) {
  const taken = /* @__PURE__ */ new Map();
  let patrons = 0, influence = 0, clients = 0;
  for (const g of w.society.groups) {
    const c3 = censusClass(w, g);
    if (!c3) continue;
    const q = Math.min(g.count, Math.floor(g.count * c3.turnoutBp * (funded ? 15 : 10) / 1e5));
    if (!q) continue;
    taken.set(g.id, q);
    influence += q * c3.weight;
    if (c3.id === "equites" || c3.id === "prima") patrons += q;
  }
  const pool = w.society.groups.filter((g) => romanCitizens(g) && g.cohort < 3).sort((a, b) => (b.legalCondition === "freed") - (a.legalCondition === "freed") || a.id.localeCompare(b.id));
  for (const g of pool) {
    if (clients === patrons) break;
    const q = Math.min(patrons - clients, g.count - (taken.get(g.id) ?? 0));
    if (q > 0) {
      taken.set(g.id, (taken.get(g.id) ?? 0) + q);
      clients += q;
      influence += q;
    }
  }
  const members = w.society.groups.filter((g) => taken.has(g.id)).map((g) => ({ group: g.id, count: taken.get(g.id) }));
  return { members, count: members.reduce((n, m) => n + m.count, 0), clients, influence };
}
function advanceComitia(w, ctx) {
  const g = w.governance, c3 = g.comitia;
  if (c3?.status === "away" && w.day === c3.returns) {
    c3.status = "returned";
    ctx.refresh();
    ctx.report("politics", "Voters return from Rome", `${c3.count} citizens are home from the comitia. ${c3.influence >= COMITIA_FAVOUR ? "The town's voters were seen and counted: the new consuls lighten its recruitment assessment." : "Their votes were lost among the centuries of Rome."}`);
    return;
  }
  if (c3?.status === "announced" && w.day === c3.depart) {
    Object.assign(c3, comitiaMembers(w, c3.funded), { status: "away" });
    ctx.refresh();
    ctx.report("politics", "Citizens set out for the comitia", `${c3.count} heads of household walk to Rome to vote for the consuls, ${c3.clients} of them clients escorting their patrons. Their work waits ${c3.returns - c3.depart} days.`, "significant");
    return;
  }
  const next = comitiaCalendar(w, w.day);
  if (w.day === next.notice && (!c3 || c3.status === "returned") && townOf(w.options.scenario)?.italy !== false && w.society.groups.some(romanCitizens)) {
    g.comitia = { year: next.year, notice: next.notice, depart: next.depart, election: next.election, returns: next.returns, status: "announced", funded: false, members: [], count: 0, clients: 0, influence: 0 };
    ctx.report("politics", "Comitia called at Rome", `The consuls' elections will be held at Rome. Roman citizens who mean to vote must leave in ${COMITIA_NOTICE} days; the town may pay the journey of poorer voters.`, "significant");
  }
}
var serviceGroupLocked = (w, id2) => republicanGovernance(w) && w.governance.cohorts.some((c3) => c3.status === "away" && c3.members.some((m) => m.group === id2));
function membersFor(w, count2) {
  let left = count2;
  const members = [];
  for (const g of eligibleGroups(w)) {
    const q = Math.min(left, Math.floor(g.count * 55 / 100));
    if (q) {
      members.push({ group: g.id, count: q });
      left -= q;
    }
    if (!left) break;
  }
  return { members, left };
}
function plannedDilectus(w) {
  const demand = w.governance.romeDemandBp * (w.logistics?.strategic.militaryDemandBp ?? 1e4) / 1e4;
  const target = Math.min(w.baseLabor, Math.max(12, Math.floor(w.baseLabor * demand / 5e4)));
  const capacity = eligibleGroups(w).reduce((n, g) => n + Math.floor(g.count * 55 / 100), 0);
  return Math.min(target, capacity);
}
function governanceLevyIssue(w, accept) {
  if (!republicanGovernance(w)) return null;
  if (!w.authority.levy) return { ok: false, code: "AUTHORITY", message: "Recruitment is administered by an office with the relevant civic jurisdiction." };
  if (accept && w.activeLevy) return { ok: false, code: "SERVICE", message: "The current service cohort completes its recorded absence before another departure." };
  if (accept && !plannedDilectus(w)) return { ok: false, code: "ELIGIBILITY", message: "The service register has no eligible freeborn contingent available." };
  return null;
}
function appendCohort(w, count2, provisions, depart2, returns) {
  const { members, left } = membersFor(w, count2);
  if (left) throw new Error("Service contingent exceeds eligible household register");
  const g = w.governance;
  g.cohorts.push({ id: "service-" + g.nextCohort++, status: "away", depart: depart2, returns, returned: null, count: count2, members, provisions, remaining: provisions });
  if (g.cohorts.length > 40) g.cohorts.shift();
}
function initializeGovernance(w) {
  if (!republicanGovernance(w)) return;
  w.governance = { version: 1, institution: institutionalProfile(w), readinessUntil: 0, nextCohort: 0, cohorts: [], romeDemandBp: 1e4, rome: [], lastRomeYear: null, comitia: null };
  if (w.activeLevy) {
    const e = w.queue.find((e2) => e2.type === "returnLevy");
    appendCohort(w, w.activeLevy, 0, w.day, e.day);
  }
}
function departDilectus(w, ctx) {
  const count2 = plannedDilectus(w);
  appendCohort(w, count2, 200, w.day, w.day + 180);
  w.activeLevy = count2;
  w.stats.levied += count2;
  w.grain -= 200;
  w.stats.grainLedger.aid += 200;
  w.stats.grainExported += 200;
  ctx.schedule(w.day + 180, 0, "returnLevy");
  ctx.report("politics", "A service cohort departs", `${count2} registered workers leave on dilectus with a 200-grain contribution. Their households retain their civic accounts; their labor returns in 180 game days.`, "urgent");
}
function returnDilectus(w, ctx) {
  for (const c3 of w.governance.cohorts) if (c3.status === "away" && c3.returns <= w.day) {
    c3.status = "returned";
    c3.returned = w.day;
    c3.remaining = 0;
  }
  w.activeLevy = w.governance.cohorts.filter((c3) => c3.status === "away").reduce((n, c3) => n + c3.count, 0);
  ctx.refresh();
  ctx.report("politics", "Service cohort returns", "The registered contingent resumes local work. Its finite departing contribution has been used during the abstract service period.");
}
function advanceGovernance(w, ctx) {
  if (!republicanGovernance(w)) return;
  const g = w.governance;
  for (const c3 of g.cohorts) if (c3.status === "away") c3.remaining = c3.provisions - Math.floor(c3.provisions * Math.min(w.day - c3.depart, c3.returns - c3.depart) / (c3.returns - c3.depart));
  advanceComitia(w, ctx);
  const year2 = consularYearOn(w, w.day);
  if (year2 === null) return;
  const recorded = consuls(w, year2);
  const choice2 = keyedRandom(w.seed, "consular-administration", year2) % 2;
  const names2 = recorded ? [...recorded] : [];
  const kind2 = recorded ? "recorded-result" : w.historyMode === "counterfactual" ? "counterfactual-play" : "grounded-play";
  const influence = g.comitia?.election === w.day ? g.comitia.influence : 0;
  g.romeDemandBp = (choice2 ? 12e3 : 1e4) - (influence >= COMITIA_FAVOUR ? 1e3 : 0);
  g.lastRomeYear = year2;
  g.rome.push({ year: year2, day: w.day, kind: kind2, names: names2, demandBp: g.romeDemandBp, influence });
  if (g.rome.length > 40) g.rome.shift();
  ctx.report("politics", "New consuls at Rome", `${names2.length ? `${names2.join(" and ")} take${names2.length > 1 ? "" : "s"} office` : "The new consuls take office"}${choice2 ? " and press the towns hard for men" : ""}. The town's recruitment assessment stands at ${g.romeDemandBp / 100}% of its base.`, "significant");
}
function governanceSyntax(c3) {
  return ["governance.readiness", "governance.comitia"].includes(c3?.type) && Object.keys(c3).length === 1;
}
function validateGovernanceCommand(w, c3) {
  if (!governanceSyntax(c3)) return { ok: false, code: "MALFORMED", message: "Choose a recognized civic administration action." };
  if (!republicanGovernance(w)) return { ok: false, code: "REVISION", message: "This campaign retains its original administration rules." };
  if (c3.type === "governance.comitia") {
    if (w.governance.comitia?.status !== "announced") return { ok: false, code: "COMITIA", message: "No comitia at Rome has been called." };
    if (w.governance.comitia.funded) return { ok: false, code: "COMITIA", message: "The town already pays this journey." };
    if (!w.authority.spend) return { ok: false, code: "AUTHORITY", message: "Paying voters' journeys requires spending powers." };
    if (w.treasury < COMITIA_COST) return { ok: false, code: "RESOURCES", message: `The journey costs ${COMITIA_COST} coins.` };
    return { ok: true };
  }
  if (!w.authority.construct || !w.authority.spend) return { ok: false, code: "AUTHORITY", message: "Readiness funding requires civic works and spending powers." };
  if (w.governance.readinessUntil > w.day) return { ok: false, code: "READINESS", message: "The funded civic readiness period is already running." };
  if (w.treasury < 40 || w.grain < 24 || w.labor < 6) return { ok: false, code: "RESOURCES", message: "A civic readiness period needs 40 coins, 24 grain and six local workers." };
  return { ok: true };
}
function executeGovernanceCommand(w, c3, ctx) {
  const r = validateGovernanceCommand(w, c3);
  if (!r.ok) return r;
  if (c3.type === "governance.comitia") {
    w.treasury -= COMITIA_COST;
    w.governance.comitia.funded = true;
    ctx.report("politics", "The town pays the journey to Rome", `${COMITIA_COST} coins feed and lodge poorer citizens on the road: half as many again will vote.`);
    return { ok: true };
  }
  w.treasury -= 40;
  ctx.releaseGrain(24);
  w.governance.readinessUntil = w.day + 30;
  ctx.refresh();
  ctx.report("administration", "Civic readiness funded", "Six workers maintain the civic register, inspect public stores and coordinate local watch duties for thirty days. Forty coins fund administration; 24 existing public grain reach household stores. This is an abstract civic service, with no battlefield orders.");
  return { ok: true };
}
function validateGovernance(w, check3) {
  if (!republicanGovernance(w)) {
    check3(!Object.hasOwn(w, "governance"), "governance revision");
    return;
  }
  const g = w.governance;
  const record5 = (v, keys) => check3(v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).sort().join(" ") === keys.split(" ").sort().join(" "), "governance record");
  const integer7 = (n, min = 0, max2 = 1e9) => Number.isSafeInteger(n) && n >= min && n <= max2;
  record5(g, "version institution readinessUntil nextCohort cohorts romeDemandBp rome lastRomeYear comitia");
  check3(g.version === 1 && g.institution === institutionalProfile(w) && integer7(g.readinessUntil, 0, w.day + 30) && integer7(g.nextCohort), "governance identity");
  check3(Array.isArray(g.cohorts) && g.cohorts.length === Math.min(40, g.nextCohort) && Array.isArray(g.rome) && g.rome.length === consularNews(w, w.day), "governance bounds");
  const ids = /* @__PURE__ */ new Set();
  let away = 0;
  for (const c4 of g.cohorts) {
    record5(c4, "id status depart returns returned count members provisions remaining");
    check3(typeof c4.id === "string" && /^service-\d+$/.test(c4.id) && integer7(Number(c4.id.slice(8)), 0, g.nextCohort - 1) && !ids.has(c4.id), "service identity");
    ids.add(c4.id);
    check3(integer7(c4.depart, 0, w.day) && c4.returns === c4.depart + 180 && integer7(c4.count, 1, 1e6) && [0, 200].includes(c4.provisions) && integer7(c4.remaining, 0, c4.provisions), "service accounts");
    check3(["away", "returned"].includes(c4.status) && Array.isArray(c4.members) && c4.members.length > 0 && c4.members.length <= 128, "service status");
    const groups = /* @__PURE__ */ new Set();
    let count2 = 0;
    for (const m of c4.members) {
      record5(m, "group count");
      check3(typeof m.group === "string" && /^g\d+$/.test(m.group) && !groups.has(m.group) && integer7(m.count, 1, 1e6), "service member");
      groups.add(m.group);
      count2 += m.count;
      if (c4.status === "away") {
        const household = w.society.groups.find((h) => h.id === m.group);
        check3(household && eligibleGroups(w).some((h) => h.id === m.group) && m.count <= household.count, "service household");
      }
    }
    check3(count2 === c4.count, "service count");
    if (c4.status === "away") {
      away += c4.count;
      check3(c4.returned === null && c4.returns > w.day && c4.remaining === c4.provisions - Math.floor(c4.provisions * (w.day - c4.depart) / 180), "service timer");
      check3(w.queue.filter((e) => e.type === "returnLevy" && e.day === c4.returns).length === 1, "service return event");
    } else check3(c4.returned === c4.returns && c4.returned <= w.day && c4.remaining === 0, "returned service");
  }
  check3(away === w.activeLevy && g.cohorts.filter((c4) => c4.status === "away").length <= 1, "tracked active service");
  let previous = -1;
  for (const r of g.rome) {
    record5(r, "year day kind names demandBp influence");
    check3(integer7(r.day, 1, w.day) && r.day > previous && consularYearOn(w, r.day) === r.year, "consular calendar");
    previous = r.day;
    check3(["recorded-result", "grounded-play", "counterfactual-play"].includes(r.kind) && Array.isArray(r.names) && r.names.length <= 2 && r.names.every((n) => typeof n === "string" && n.length < 120) && integer7(r.influence), "consular record");
    const recorded = consuls(w, r.year);
    check3(r.kind === (recorded ? "recorded-result" : w.historyMode === "counterfactual" ? "counterfactual-play" : "grounded-play"), "consular evidence mode");
    const choice2 = keyedRandom(w.seed, "consular-administration", r.year) % 2;
    const expected = recorded || [];
    check3(JSON.stringify(r.names) === JSON.stringify(expected) && r.demandBp === (choice2 ? 12e3 : 1e4) - (r.influence >= COMITIA_FAVOUR ? 1e3 : 0), "consular names and modeled demand");
  }
  const c3 = g.comitia;
  if (c3 !== null) {
    record5(c3, "year notice depart election returns status funded members count clients influence");
    const cal = comitiaCalendar(w, c3.notice);
    check3(c3.notice === cal.notice && c3.depart === cal.depart && c3.election === cal.election && c3.returns === cal.returns && c3.year === consularYearOn(w, c3.election) && typeof c3.funded === "boolean", "comitia calendar");
    check3(c3.status === "announced" ? w.day >= c3.notice && w.day < c3.depart && !c3.members.length && !c3.count && !c3.clients && !c3.influence : c3.status === "away" ? w.day >= c3.depart && w.day < c3.returns : c3.status === "returned" && w.day >= c3.returns, "comitia status");
    check3(Array.isArray(c3.members) && c3.members.length <= 128 && integer7(c3.count) && integer7(c3.clients, 0, c3.count) && integer7(c3.influence, 0, CENSUS_CLASSES[0].weight * c3.count) && c3.members.reduce((n, m) => n + m.count, 0) === c3.count, "comitia voters");
    const seen = /* @__PURE__ */ new Set();
    for (const m of c3.members) {
      record5(m, "group count");
      check3(typeof m.group === "string" && /^g\d+$/.test(m.group) && !seen.has(m.group) && integer7(m.count, 1, 1e6), "comitia member");
      seen.add(m.group);
    }
  }
  const last = g.rome.at(-1);
  check3(g.lastRomeYear === (last?.year ?? null) && g.romeDemandBp === (last?.demandBp ?? 1e4), "consular current assessment");
  {
    const now = consularYearAt(w, w.day);
    check3(now === null ? g.rome.length === 0 : !!last && last.year === now, "consular news coverage");
  }
}

// src/construction-labor.js
function constructionAllocation(w) {
  let left = Math.max(0, w.baseLabor - w.activeLevy - civicDutyLabor(w) - comitiaLabor(w) - realmLabor(w) - (w.festivalUntil > w.day ? 12 : 0) + (w.society?.dailyLaborDelta ?? 0));
  const allocations = {};
  const projects = builtTiles(w).filter((t) => t.building.progress < 100);
  projects.sort((a, b) => (b.building.priority ?? 0) - (a.building.priority ?? 0) || a.id - b.id);
  for (const t of projects) {
    const b = t.building, q = w.festivalUntil > w.day ? 0 : Math.min(left, b.crew ?? 6, Math.max(0, b.required - b.work));
    allocations[t.id] = q;
    left -= q;
  }
  return { allocations, remaining: left };
}

// src/agriculture-work.js
function createStapleWork(w, a, after = w.day) {
  const h = harvestDayOf(w, w.content.crops[a.crop], a.crop);
  const harvestDay = Math.floor(after / 360) * 360 + h + (after % 360 >= h ? 360 : 0);
  const calendar = cropCalendarOf(w, a.crop);
  let sowEnd = calendar ? harvestDay - (h - calendar.sowing[0][1] + 360) % 360 : harvestDay - 121;
  let sowStart = sowEnd - 59;
  if (sowStart < 1) {
    sowStart = 1;
    sowEnd = Math.min(30, harvestDay - 16);
  }
  return { harvestDay, sowStart, sowEnd, sow: 0, tend: 0, harvest: 0, seedSpent: 0, lastWorkDay: after };
}
function initializeStapleWork(w, crops) {
  if (newContracts(w)) for (const a of crops) a.work = a.crop === "grain" ? createStapleWork(w, a) : null;
}
function advanceAgriculturalWork(w) {
  if (!newContracts(w)) return;
  const available = constructionAllocation(w).remaining;
  const ratio = Math.min(100, Math.floor(available * 100 / Math.max(1, w.baseLabor, w.estates.reduce((n, e) => n + e.labor, 0))));
  for (const a of w.logistics.crops) {
    if (a.crop !== "grain") continue;
    if (w.day > a.work.harvestDay) a.work = createStapleWork(w, a, w.day - 1);
    const r = a.work, e = w.estates[a.estate];
    if (r.lastWorkDay >= w.day) continue;
    r.lastWorkDay = w.day;
    const work4 = e.labor * ratio;
    if (w.day >= r.sowStart && w.day <= r.sowEnd) {
      const required = (r.sowEnd - r.sowStart + 1) * e.labor * 100;
      const next = Math.min(required, r.sow + work4), needed = Math.ceil(e.seed * next / required) - r.seedSpent;
      const seed = Math.min(e.grain, needed);
      e.grain -= seed;
      w.stats.consumed += seed;
      r.seedSpent += seed;
      r.sow = e.seed ? Math.min(next, Math.floor(r.seedSpent * required / e.seed)) : next;
    } else if (w.day > r.sowEnd && w.day < r.harvestDay - 14) r.tend += work4;
    else if (w.day >= r.harvestDay - 14 && w.day <= r.harvestDay) r.harvest += work4;
  }
}
function stapleYieldFactor(w, a) {
  const r = a.work, e = w.estates[a.estate], unit = e.labor * 100;
  const sow = Math.min(1e4, Math.floor(r.sow * 1e4 / ((r.sowEnd - r.sowStart + 1) * unit)));
  const tend = Math.min(1e4, Math.floor(r.tend * 1e4 / (Math.max(1, r.harvestDay - 15 - r.sowEnd) * unit)));
  const harvest2 = Math.min(1e4, Math.floor(r.harvest * 1e4 / (15 * unit)));
  return Math.floor(sow * (5e3 + Math.floor(tend / 2)) / 1e4 * harvest2 / 1e4);
}
function validateStapleWork(w, a) {
  const r = a.work;
  if (a.crop !== "grain") {
    if (r !== null) throw new Error("Invalid non-staple work");
    return;
  }
  const keys = "harvestDay sowStart sowEnd sow tend harvest seedSpent lastWorkDay".split(" ");
  if (!r || Object.keys(r).sort().join(" ") !== keys.sort().join(" ") || keys.some((k) => !Number.isSafeInteger(r[k]) || r[k] < 0)) throw new Error("Invalid agricultural work");
  const e = w.estates[a.estate], expected = createStapleWork(w, a, r.harvestDay - 1);
  const unit = e.labor * 100, elapsed = (start, end) => Math.max(0, Math.min(w.day, end) - start + 1);
  const sowRequired = (r.sowEnd - r.sowStart + 1) * unit;
  if (r.lastWorkDay !== w.day || r.sow > elapsed(r.sowStart, r.sowEnd) * unit || r.tend > elapsed(r.sowEnd + 1, r.harvestDay - 15) * unit || r.harvest > elapsed(r.harvestDay - 14, r.harvestDay) * unit || e.seed && r.sow > Math.floor(r.seedSpent * sowRequired / e.seed)) throw new Error("Invalid agricultural elapsed work or seed backing");
  if (r.harvestDay !== expected.harvestDay || r.sowStart !== expected.sowStart || r.sowEnd !== expected.sowEnd || r.lastWorkDay > w.day || r.harvestDay < w.day || r.harvestDay > w.day + 360 || r.seedSpent > e.seed || r.sow > (r.sowEnd - r.sowStart + 1) * e.labor * 100 || r.tend > Math.max(1, r.harvestDay - 15 - r.sowEnd) * e.labor * 100 || r.harvest > 15 * e.labor * 100) throw new Error("Invalid agricultural work bounds");
}
function cropSwitchWindow(w, crop2) {
  const calendar = cropCalendarOf(w, crop2), day = (w.day - 1 + 360) % 360 + 1;
  if (calendar?.sowing.length) return calendar.sowing.some(([start, end]) => day >= start && day <= end);
  const h = harvestDayOf(w, w.content.crops[crop2], crop2), until = (h - day + 360) % 360;
  return until >= 121 && until <= 180;
}
function canSwitchCrop(w, a, crop2) {
  return cropSwitchWindow(w, crop2) && !(a.crop === "grain" && a.work.seedSpent > 0 && w.day > a.work.sowStart && w.day <= a.work.harvestDay);
}

// src/society-religion.js
var getGroup = (w, id2) => w.society.groups.find((g) => g.id === id2);
var playerGroup = (w) => getGroup(w, w.society.actors.find((a) => a.id === w.society.player).group);
var network = (w, id2) => w.society.religion.networks.find((n) => n.id === id2);
var fail2 = (code, message) => ({ ok: false, code, message });
function createReligion(groups, day) {
  const networks = [
    { id: "domestic", kind: "domestic", name: "Household observances", leader: "aelia", members: groups.map((g) => g.id), food: 12, money: 8, days: 1, work: 4, visitors: 0 },
    { id: "civic", kind: "civic", name: "Civic gathering", leader: "valeria", members: groups.map((g) => g.id), food: 120, money: 100, days: 3, work: 12, visitors: 3 },
    { id: "sanctuary", kind: "sanctuary", name: "Local sanctuary", leader: "marcius", members: ["g0", "g1", "g3"], food: 60, money: 40, days: 2, work: 8, visitors: 6 },
    { id: "association", kind: "association", name: "Artisan burial and dining association", leader: "terentia", members: ["g1", "g2"], food: 30, money: 20, days: 1, work: 5, visitors: 1 }
  ];
  for (const g of groups) g.networks = networks.filter((n) => n.members.includes(g.id)).map((n) => n.id);
  return { networks, calendar: networks.map((n, i) => ({ network: n.id, day: [12, 90, 180, 270][i], enabled: false, source: i === 1 ? "public" : "owned", lastYear: -1 })), workUntil: day, workLost: 0, lastRitual: -360, visitors: [], observables: [] };
}
function ownedGrain(w, g) {
  return g.inventory + w.estates.filter((e) => w.society.tenures.find((t) => t.estate === e.id)?.owner === g.id).reduce((n, e) => n + e.grain, 0);
}
function withdraw(w, source, q) {
  if (source === "public") {
    w.grain -= q;
    return;
  }
  const g = playerGroup(w), take = Math.min(q, g.inventory);
  g.inventory -= take;
  q -= take;
  for (const e of w.estates.filter((e2) => w.society.tenures.find((t) => t.estate === e2.id)?.owner === g.id)) {
    const n = Math.min(q, e.grain);
    e.grain -= n;
    q -= n;
    if (!q) break;
  }
  if (q) throw new Error("Private grain overdraft");
}
function validateReligious(w, c3) {
  if (!["public", "owned"].includes(c3.source)) return fail2("SOURCE", "Choose public stores or the player family\u2019s owned grain.");
  if (c3.source === "public" && !w.authority.spend) return fail2("AUTHORITY", "Your office cannot spend public resources.");
  const payer = playerGroup(w);
  if (c3.type === "society.charity") {
    if (!getGroup(w, c3.group) || !Number.isSafeInteger(c3.quantity) || c3.quantity < 1 || c3.quantity > 1e9) return fail2("GRAIN", "Choose a real group and a bounded grain quantity.");
    if ((c3.source === "public" ? w.grain : ownedGrain(w, payer)) < c3.quantity) return fail2("GRAIN", "The donor does not own enough grain.");
    return { ok: true };
  }
  const n = network(w, c3.network);
  if (!n) return fail2("NETWORK", "Unknown religious network.");
  if (c3.source === "public" && !w.authority.ritual) return fail2("AUTHORITY", "Your office has no civic ritual powers.");
  if (c3.type === "society.calendar") return typeof c3.enabled === "boolean" ? { ok: true } : fail2("MALFORMED", "Calendar enabled requires a boolean.");
  if (w.day - w.society.religion.lastRitual < 7) return fail2("CALENDAR", "A community gathering was held in the last seven days.");
  if (!w.map.tiles.some((t) => t.owner === "sacred" && t.building?.progress === 100 && (t.building.condition ?? 100) >= 25) && ["civic", "sanctuary"].includes(n.kind)) return fail2("SANCTUARY", "The gathering needs a functioning sanctuary.");
  if ((c3.source === "public" ? w.grain : ownedGrain(w, payer)) < n.food || (c3.source === "public" ? w.treasury : payer.wealth) < n.money) return fail2("RESOURCES", "Ritual food and service payments must be covered before gathering.");
  return { ok: true };
}
function visitors(w, n, day, ctx) {
  if (!n.visitors) return;
  const neighbors = w.neighbors.filter((x) => x.grain > 0 && x.wealth > 0).sort((a, b) => a.id - b.id);
  if (!neighbors.length) return;
  const other = neighbors[keyedRandom(w.seed, "visitors", n.id, day) % neighbors.length], buyer = playerGroup(w);
  let quantity = Math.min(other.grain, n.visitors * 4, Math.floor(buyer.wealth * 100 / Math.max(1, other.price)));
  let cost = Math.ceil(quantity * other.price / 100);
  if (newContracts(w)) {
    const trade = quantity > 0 ? ctx.visitorTrade?.(other.id, quantity, buyer) : null;
    quantity = trade?.quantity ?? 0;
    cost = trade?.cost ?? 0;
  } else {
    other.grain -= quantity;
    buyer.inventory += quantity;
    buyer.wealth -= cost;
    other.wealth += cost;
  }
  w.society.ledger.visitorGrain += quantity;
  w.society.ledger.visitorMoney += cost;
  const relation = w.society.relations.find((r) => r.neighbor === other.id);
  relation.ritual = clamp(relation.ritual + 4, 0, 100);
  relation.commerce = clamp(relation.commerce + 2, 0, 100);
  relation.memories.push({ day, kind: "visit", network: n.id, grain: quantity });
  if (relation.memories.length > 32) relation.memories.shift();
  w.society.religion.visitors.push({ neighbor: other.id, people: n.visitors, arrived: day, depart: day + n.days, labor: Math.floor(n.visitors / 2) });
  if (newContracts(w)) ctx.report?.("region", "Visitors arrange grain transport", other.name + " visitors contract " + quantity + " grain for " + cost + " coins including freight; private estate credit waits for convoy arrival. Temporary workers leave after the gathering.");
  else ctx.report?.("region", "Visitors bring grain and labor", other.name + " visitors exchange " + quantity + " grain for " + cost + " coins; temporary workers leave after the gathering.");
}
function ritual(w, c3, ctx, remember) {
  const n = network(w, c3.network), r = w.society.religion, payer = playerGroup(w);
  withdraw(w, c3.source, n.food);
  if (c3.source === "public") {
    w.treasury -= n.money;
    w.stats.grainLedger.festivals += n.food;
  } else payer.wealth -= n.money;
  const service = w.society.groups.find((g) => g.cohort === 2);
  service.wealth += n.money;
  w.stats.consumed += n.food;
  w.society.ledger.ritualFood += n.food;
  w.society.ledger.ritualMoney += n.money;
  r.lastRitual = w.day;
  r.workUntil = Math.max(r.workUntil, w.day + n.days);
  r.workLost += n.work * n.days;
  r.activeWork = n.work;
  visitors(w, n, w.day, ctx);
  w.society.dailyLaborDelta = -n.work + r.visitors.reduce((n2, v) => n2 + v.labor, 0);
  const priest = w.society.actors.find((a) => a.id === n.leader);
  priest.legitimacy = clamp(priest.legitimacy + 2, 0, 100);
  remember(w, "ritual", n.name + ": food consumed, services paid and work paused.", [n.leader]);
  ctx.report?.("religion", n.name, n.food + " grain consumed; " + n.money + " paid for services; " + n.work + " workers pause for " + n.days + " days.", "significant");
}
function executeReligious(w, c3, ctx, remember) {
  if (c3.type === "society.calendar") {
    const entry = w.society.religion.calendar.find((x) => x.network === c3.network);
    entry.enabled = c3.enabled;
    entry.source = c3.source;
    remember(w, "calendar", c3.network + " calendar " + (c3.enabled ? "funded" : "suspended"), []);
    return;
  }
  if (c3.type === "society.charity") {
    withdraw(w, c3.source, c3.quantity);
    getGroup(w, c3.group).inventory += c3.quantity;
    if (c3.source === "public") w.stats.grainLedger.releases += c3.quantity;
    w.society.ledger.charity += c3.quantity;
    remember(w, "charity", c3.quantity + " existing grain transferred from " + c3.source, [c3.group]);
    ctx.report?.("religion", "Charitable grain delivered", c3.quantity + " grain now belongs to " + getGroup(w, c3.group).name + ".");
    return;
  }
  ritual(w, c3, ctx, remember);
}
function advanceReligion(w, day, ctx, remember) {
  const r = w.society.religion;
  r.visitors = r.visitors.filter((v) => v.depart > day);
  for (const entry of r.calendar) {
    const year2 = Math.floor((day - 1) / 360), date = (day - 1) % 360 + 1;
    if (!entry.enabled || entry.day !== date || entry.lastYear === year2) continue;
    entry.lastYear = year2;
    const c3 = { type: "society.ritual", network: entry.network, source: entry.source }, valid = validateReligious(w, c3);
    if (valid.ok) ritual(w, c3, ctx, remember);
    else {
      remember(w, "ritualDeferred", entry.network + ": " + valid.message, []);
      ctx.report?.("religion", "Gathering deferred", valid.message);
    }
  }
  if (day % 120 === 0) {
    const sign = ["an unusual bird flight", "a damaged offering vessel", "distant thunder"][keyedRandom(w.seed, "observable", day) % 3];
    const observation = { day, source: "sanctuary attendant", description: sign, interpretations: ["ordinary occurrence", "possible prodigy requiring discussion"] };
    r.observables.push(observation);
    if (r.observables.length > 24) r.observables.shift();
    ctx.report?.("religion", "An ambiguous report", sign + " is reported; witnesses disagree about its meaning. No supernatural outcome is inferred.");
  }
  w.society.dailyLaborDelta = (r.workUntil > day ? -(r.activeWork ?? 0) : 0) + r.visitors.reduce((n, v) => n + v.labor, 0);
}

// src/society-information.js
var SOURCES2 = { hearsay: { confidence: 35, error: 35 }, merchant: { confidence: 60, error: 20 }, scout: { confidence: 90, error: 5 } };
var fail3 = (code, message) => ({ ok: false, code, message });
function observe(w, neighbor, subject, source, day, id2) {
  const spec = SOURCES2[source], offset = keyedRandom(w.seed, "observation", id2, neighbor.id, subject, day) % (spec.error * 2 + 1) - spec.error;
  return { id: id2, neighbor: neighbor.id, subject, estimate: Math.max(0, Math.floor(neighbor[subject] * (100 + offset) / 100)), source, confidence: spec.confidence, observedDay: day, receivedDay: day };
}
function initialObservations(w) {
  return w.neighbors.map((n, i) => observe(w, n, "price", "hearsay", w.day, i));
}
function validateInformation(w, c3) {
  const n = w.neighbors.find((n2) => n2.id === c3.neighbor);
  if (!Number.isSafeInteger(c3.neighbor) || !n) return fail3("NEIGHBOR", "Choose an existing neighboring community.");
  if (c3.type === "society.negotiate") {
    if (!w.authority.trade || !w.authority.spend) return fail3("AUTHORITY", "An official agreement needs trade and spending powers.");
    if (!["commerce", "sanctuary", "boundary"].includes(c3.policy) || !Number.isSafeInteger(c3.amount) || c3.amount < 20 || c3.amount > 1e4) return fail3("POLICY", "Choose a policy and a whole budget between 20 and 10000.");
    return w.treasury < c3.amount ? fail3("FUNDS", "The agreement exceeds the public budget.") : { ok: true };
  }
  if (!["merchant", "scout"].includes(c3.source) || !["grain", "price", "population"].includes(c3.subject)) return fail3("INFORMATION", "Choose a merchant or scout and a recognized subject.");
  if (w.society.enquiries.length >= 32 || w.society.enquiries.some((e) => e.neighbor === c3.neighbor && e.subject === c3.subject)) return fail3("PENDING", "An enquiry is already pending or the network is at capacity.");
  const payer = w.society.groups.find((g) => g.id === w.society.actors.find((a) => a.id === w.society.player).group), fee = c3.source === "merchant" ? 12 : 25;
  return payer.wealth < fee ? fail3("FUNDS", "Your family cannot pay the information service.") : { ok: true };
}
function executeInformation(w, c3, ctx, remember) {
  const n = w.neighbors.find((n2) => n2.id === c3.neighbor), s = w.society, r = s.relations.find((r2) => r2.neighbor === c3.neighbor);
  if (c3.type === "society.negotiate") {
    w.treasury -= c3.amount;
    n.wealth += c3.amount;
    const gain = Math.min(15, Math.floor(c3.amount / 20));
    if (c3.policy === "commerce") {
      r.commerce = clamp(r.commerce + gain, 0, 100);
      r.boundary = clamp(r.boundary - 2, 0, 100);
    }
    if (c3.policy === "sanctuary") {
      r.ritual = clamp(r.ritual + gain, 0, 100);
      r.commerce = clamp(r.commerce - 1, 0, 100);
    }
    if (c3.policy === "boundary") {
      r.boundary = clamp(r.boundary + gain, 0, 100);
      r.commerce = clamp(r.commerce - 3, 0, 100);
    }
    r.trust = clamp(r.trust + Math.floor(gain / 2), 0, 100);
    n.trust = r.trust;
    r.memories.push({ day: w.day, kind: "agreement", policy: c3.policy, amount: c3.amount });
    if (r.memories.length > 32) r.memories.shift();
    remember(w, "agreement", c3.policy + " agreement with " + n.name, [String(n.id)]);
    ctx.report?.("region", "Regional agreement", c3.policy + " strengthens one relationship while another interest bears a cost.");
    return;
  }
  const payer = s.groups.find((g) => g.id === s.actors.find((a) => a.id === s.player).group), fee = c3.source === "merchant" ? 12 : 25;
  payer.wealth -= fee;
  s.groups.find((g) => g.cohort === 2).wealth += fee;
  s.ledger.fees += fee;
  const delay = c3.source === "merchant" ? Math.max(2, Math.ceil(n.distance / 6)) : Math.max(3, Math.ceil(n.distance / 3) + 2);
  s.enquiries.push({ id: s.nextEnquiry++, neighbor: c3.neighbor, source: c3.source, subject: c3.subject, sent: w.day, due: w.day + delay });
  remember(w, "enquiry", c3.source + " enquiry sent to " + n.name, [payer.id]);
}
function advanceInformation(w, day, ctx, remember) {
  const s = w.society;
  for (const e of s.enquiries.filter((e2) => e2.due <= day)) {
    const n = w.neighbors.find((n2) => n2.id === e.neighbor);
    const observation = observe(w, n, e.subject, e.source, day, s.nextObservation++);
    s.observations = s.observations.filter((o) => !(o.neighbor === e.neighbor && o.subject === e.subject));
    s.observations.push(observation);
    if (s.observations.length > 128) s.observations.shift();
    remember(w, "information", e.source + " reports " + e.subject + " from " + n.name, [String(n.id)]);
    ctx.report?.("region", "An enquiry returns", n.name + ": estimated " + e.subject + " " + observation.estimate + "; source " + e.source + ", confidence " + observation.confidence + "%.");
  }
  s.enquiries = s.enquiries.filter((e) => e.due > day);
  for (const r of s.relations) {
    const n = w.neighbors.find((n2) => n2.id === r.neighbor);
    r.trust = n.trust;
  }
}
function readObservations(w) {
  return w.society.observations.map((o) => ({ ...o, age: Math.max(0, w.day - o.observedDay), confidence: Math.max(10, o.confidence - Math.floor(Math.max(0, w.day - o.observedDay) / 15) * 3) }));
}

// src/society-credit.js
var group = (w, id2) => w.society.groups.find((g) => g.id === id2);
var fail4 = (code, message) => ({ ok: false, code, message });
var int2 = (x, min = 0, max2 = 1e9) => Number.isSafeInteger(x) && x >= min && x <= max2;
function validateCredit(w, c3) {
  if (c3.type === "society.patronage") {
    const a = w.society.actors.find((a2) => a2.id === c3.candidate), payer = group(w, w.society.actors.find((a2) => a2.id === w.society.player).group);
    if (!a || !a.eligible || !["candidate", "elite"].includes(a.kind) || !w.factions.some((f) => f.id === c3.faction) || !int2(c3.amount, 1, 1e4)) return fail4("PATRONAGE", "Choose an eligible candidate, faction and bounded private gift.");
    if (c3.faction === "landowners") return fail4("PATRONAGE", "Your landed family cannot sponsor itself to create patronage.");
    return payer.wealth < c3.amount ? fail4("FUNDS", "Your family cannot afford the gift.") : { ok: true };
  }
  if (c3.type === "society.repay") {
    const loan = w.society.loans.find((l) => l.id === c3.loan && l.status !== "paid");
    return !loan || !int2(c3.amount, 1, Math.min(loan.principal, group(w, loan.borrower).debt)) || group(w, loan.borrower).wealth < c3.amount ? fail4("CREDIT", "Repayment must be affordable and within the outstanding claim.") : { ok: true };
  }
  const lender = group(w, c3.lender), borrower = group(w, c3.borrower), t = w.society.tenures.find((t2) => t2.estate === c3.estate);
  if (!lender || !borrower || lender === borrower || !int2(c3.amount, 1, 1e5) || !int2(c3.interest, 0, 10) || !int2(c3.estate) || !t || t.owner !== borrower.id) return fail4("CREDIT", "A bounded loan needs distinct consenting groups and collateral owned by the borrower.");
  if (w.society.loans.length >= 128 || w.society.loans.some((l) => l.estate === c3.estate && l.status === "active")) return fail4("CREDIT", "This collateral is already pledged or the registry is full.");
  if (t.tenant) return fail4("TENURE", "Existing tenants must consent before collateral can be pledged.");
  return lender.wealth < c3.amount ? fail4("FUNDS", "The lender does not own the principal.") : { ok: true };
}
function executeCredit(w, c3, remember) {
  const s = w.society;
  if (c3.type === "society.patronage") {
    const candidate = s.actors.find((a) => a.id === c3.candidate), payer = group(w, s.actors.find((a) => a.id === s.player).group), recipient = s.groups.find((g) => g.cohort === (c3.faction === "people" ? 0 : 2));
    payer.wealth -= c3.amount;
    recipient.wealth += c3.amount;
    candidate.patronage[c3.faction] = clamp(candidate.patronage[c3.faction] + Math.max(1, Math.floor(c3.amount / 10)), 0, 100);
    recipient.patron = candidate.id;
    remember(w, "patronage", c3.amount + " private coins bind " + candidate.name + " to " + c3.faction, [candidate.id, recipient.id]);
    return;
  }
  if (c3.type === "society.repay") {
    const loan = s.loans.find((l) => l.id === c3.loan);
    group(w, loan.borrower).wealth -= c3.amount;
    group(w, loan.lender).wealth += c3.amount;
    group(w, loan.borrower).debt -= c3.amount;
    loan.principal -= c3.amount;
    if (!loan.principal) {
      loan.status = "paid";
      for (const d of s.disputes) if (d.loan === loan.id && d.status === "open") d.status = "settled";
    }
    remember(w, "repayment", c3.amount + " of a private claim settled", [loan.borrower, loan.lender]);
    return;
  }
  const lender = group(w, c3.lender), borrower = group(w, c3.borrower);
  lender.wealth -= c3.amount;
  borrower.wealth += c3.amount;
  borrower.debt += c3.amount;
  s.loans.push({ id: "loan-" + s.nextLoan++, lender: lender.id, borrower: borrower.id, estate: c3.estate, principal: c3.amount, interest: c3.interest, nextDue: w.day + 30, missed: 0, status: "active" });
  remember(w, "credit", c3.amount + " existing coins lent against title", [lender.id, borrower.id]);
}
function advanceCredit(w, day, ctx, remember) {
  const s = w.society;
  for (const loan of s.loans) {
    if (loan.status !== "active") continue;
    const debtor = group(w, loan.borrower);
    const claims = s.loans.filter((l) => l.borrower === loan.borrower && l.status === "active");
    const total = claims.reduce((n, l) => n + l.principal, 0);
    if (total > debtor.debt) {
      let excess = total - debtor.debt;
      for (const l of claims) {
        const q = Math.min(excess, l.principal);
        l.principal -= q;
        excess -= q;
        if (!l.principal) l.status = "paid";
      }
    }
    if (loan.status !== "active" || day < loan.nextDue) continue;
    const interest = Math.min(Math.max(0, 1e9 - debtor.debt), Math.floor(loan.principal * loan.interest / 100));
    loan.principal += interest;
    debtor.debt += interest;
    s.ledger.interest += interest;
    loan.nextDue += 30;
    const due = Math.max(1, Math.floor(loan.principal / 12)), paid = Math.min(due, debtor.wealth), creditor = group(w, loan.lender);
    debtor.wealth -= paid;
    creditor.wealth += paid;
    debtor.debt -= paid;
    loan.principal -= paid;
    loan.missed = paid < due ? loan.missed + 1 : 0;
    if (!loan.principal) loan.status = "paid";
    if (loan.missed >= 3 && !s.disputes.some((d) => d.loan === loan.id && d.status === "open")) {
      s.disputes.push({ id: "dispute-" + s.nextDispute++, kind: "debt", loan: loan.id, estate: loan.estate, claimant: loan.lender, respondent: loan.borrower, amount: loan.principal, status: "open", day });
      remember(w, "institutionConflict", "Creditor invokes pledged title; household invokes protection against dispossession.", [loan.lender, loan.borrower]);
      ctx.report?.("politics", "Pledged land contested", "Three missed installments bring a private debt claim before the magistrate.", "significant");
    }
  }
}
function resolveDebt(w, dispute, choice2, remember) {
  const loan = w.society.loans.find((l) => l.id === dispute.loan), debtor = group(w, loan.borrower), t = w.society.tenures.find((t2) => t2.estate === loan.estate);
  if (choice2 === "mediate") {
    const forgiven = Math.floor(loan.principal / 4);
    loan.principal -= forgiven;
    debtor.debt -= forgiven;
    loan.interest = 0;
    loan.missed = 0;
    dispute.status = "mediated";
  } else {
    const estate = w.estates.find((e) => e.id === loan.estate), creditor = group(w, loan.lender), value = Math.min(loan.principal, estate.area * 20);
    debtor.debt -= value;
    loan.principal -= value;
    t.owner = creditor.id;
    estate.owner = creditor.cohort;
    creditor.tenure = "owner";
    loan.status = loan.principal ? "unsecured" : "paid";
    dispute.status = "foreclosed";
  }
  remember(w, "institutionConflict", "Debt remedy " + choice2 + " changes private claims and land concentration.", [loan.lender, loan.borrower]);
}

// src/civil-calendar.js
var SOLAR_YEAR = 360;
var COMMON_YEAR = 355;
var NUNDINAE = 8;
var INTERCALARIS = 12;
var CIVIL_MONTHS = Object.freeze(["March", "April", "May", "June", "Quinctilis", "Sextilis", "September", "October", "November", "December", "January", "February", "Intercalaris", "Intercalaris prior", "Intercalaris posterior"]);
var LATIN_MONTHS = Object.freeze(["Martius", "Aprilis", "Maius", "Iunius", "Quinctilis", "Sextilis", "September", "October", "November", "December", "Ianuarius", "Februarius", "Intercalaris", "Intercalaris prior", "Intercalaris posterior"]);
var LENGTHS = Object.freeze([31, 29, 31, 29, 31, 29, 29, 31, 29, 29, 29, 28]);
var AHEAD = Object.freeze([[214, 0], [190, 119], [168, 74], [146, 0], [64, 0], [47, 80]]);
var JULIAN_FROM = 45;
function aheadTarget(yearBCE2) {
  if (yearBCE2 >= AHEAD[0][0] || yearBCE2 <= JULIAN_FROM) return 0;
  const i = AHEAD.findIndex(([y]) => y < yearBCE2), [y0, a0] = AHEAD[i - 1] ?? AHEAD.at(-1), [y1, a1] = AHEAD[i] ?? AHEAD.at(-1);
  return y0 === y1 ? a0 : Math.round(a0 + (a1 - a0) * (y0 - yearBCE2) / (y0 - y1));
}
function added(yearBCE2, ahead, count2) {
  if (yearBCE2 <= JULIAN_FROM) return SOLAR_YEAR - COMMON_YEAR;
  if (yearBCE2 === 47) return 23;
  if (yearBCE2 === 46) return 67;
  return ahead + SOLAR_YEAR - COMMON_YEAR - aheadTarget(yearBCE2 - 1) > 11 ? 22 + count2 % 2 : 0;
}
function civil(dayIndex, startYearBCE = 240) {
  let yearBCE2 = startYearBCE, ahead = aheadTarget(startYearBCE), kalends = -ahead, count2 = 0, extra = added(yearBCE2, ahead, count2);
  while (dayIndex >= kalends + COMMON_YEAR + extra) {
    kalends += COMMON_YEAR + extra;
    ahead += SOLAR_YEAR - COMMON_YEAR - extra;
    if (extra === 22 || extra === 23) count2++;
    yearBCE2--;
    extra = added(yearBCE2, ahead, count2);
  }
  const of = dayIndex - kalends, julian = yearBCE2 <= JULIAN_FROM, date = { yearBCE: yearBCE2, kalends, days: COMMON_YEAR + extra, added: julian ? 0 : extra, ahead: julian ? 0 : ahead, of, julian };
  if (julian) return { ...date, month: Math.floor(of / 30), day: of % 30 + 1, length: 30 };
  const months = LENGTHS.map((n, m) => [m, m === 11 && extra && extra < 67 ? extra + 1 : n]);
  if (extra === 67) months.splice(9, 0, [13, 33], [14, 34]);
  else if (extra) months.push([INTERCALARIS, 27]);
  let rest = of;
  for (const [month2, length] of months) {
    if (rest < length) return { ...date, month: month2, day: rest + 1, length };
    rest -= length;
  }
  throw new Error("Civil date out of range");
}
var civilYearDays = (dayIndex, startYearBCE) => civil(dayIndex, startYearBCE).days;
function intercalationDay(dayIndex, startYearBCE) {
  const c3 = civil(dayIndex, startYearBCE);
  return c3.added === 22 || c3.added === 23 ? c3.kalends + c3.days - 27 : -1;
}

// src/society-validation.js
var int3 = (n, min = 0, max2 = 1e12) => Number.isSafeInteger(n) && n >= min && n <= max2;
var ELECTION_GRACE = 8;
var requireState = (ok, why) => {
  if (!ok) throw new Error("Invalid society: " + why);
};
var text3 = (x, max2 = 240) => typeof x === "string" && x.length > 0 && x.length <= max2;
var id = (x) => text3(x, 80) && /^[a-zA-Z0-9_.:-]+$/.test(x);
function record2(o, required, optional = "") {
  const req = required.split(" ").filter(Boolean), allowed = [...req, ...optional.split(" ").filter(Boolean)];
  requireState(o && typeof o === "object" && !Array.isArray(o) && Object.keys(o).every((k) => allowed.includes(k)) && req.every((k) => Object.hasOwn(o, k)), "record fields " + required);
}
function list(a, max2, min = 0) {
  requireState(Array.isArray(a) && a.length >= min && a.length <= max2, "collection bound");
}
function unique2(a, key) {
  requireState(new Set(a.map((x) => x[key])).size === a.length, "duplicate " + key);
}
function jsonTree(root) {
  let count2 = 0;
  const seen = /* @__PURE__ */ new Set();
  function walk(x, depth) {
    requireState(++count2 <= 1e5 && depth <= 14, "JSON size/depth");
    if (x === null || typeof x === "boolean" || typeof x === "string") {
      if (typeof x === "string") requireState(x.length <= 2e3, "string bound");
      return;
    }
    if (typeof x === "number") {
      requireState(Number.isSafeInteger(x), "integer JSON");
      return;
    }
    requireState(typeof x === "object" && !seen.has(x), "plain acyclic JSON");
    seen.add(x);
    requireState(Object.getOwnPropertySymbols(x).length === 0, "symbol keys");
    requireState(Array.isArray(x) ? Object.getPrototypeOf(x) === Array.prototype : [Object.prototype, null].includes(Object.getPrototypeOf(x)), "prototype");
    const ds = Object.getOwnPropertyDescriptors(x);
    if (Array.isArray(x)) requireState(Object.keys(x).length === x.length, "dense array");
    for (const [k, d] of Object.entries(ds)) {
      requireState(!["__proto__", "prototype", "constructor"].includes(k) && !d.get && !d.set, "unsafe key/accessor");
      if (Array.isArray(x) && k === "length") continue;
      requireState(d.enumerable, "non-JSON property");
      walk(d.value, depth + 1);
    }
    seen.delete(x);
  }
  walk(root, 0);
}
function validateSocietyState(w, defs) {
  const s = w.society;
  jsonTree(s);
  record2(s, "version player primaryOffice lastDay nextGroup nextMemory actors groups offices aggregate memories elections tenures disputes nextDispute observations enquiries nextEnquiry relations religion ledger dailyLaborDelta nextObservation loans nextLoan");
  requireState(s.version === 1 && int3(s.lastDay, 0, w.day) && int3(s.dailyLaborDelta, -1e4, 1e4), "version/clock/labor");
  for (const key of ["nextGroup", "nextMemory", "nextDispute", "nextEnquiry", "nextObservation", "nextLoan"]) requireState(int3(s[key], 0, 1e9), "sequence");
  list(s.groups, 128, 4);
  list(s.actors, 128, 1);
  list(s.offices, 32, 1);
  list(s.aggregate, 4, 4);
  list(s.memories, 160);
  list(s.elections, 40);
  list(s.tenures, w.estates.length, w.estates.length);
  list(s.disputes, 256);
  list(s.observations, 128);
  list(s.enquiries, 32);
  list(s.relations, w.neighbors.length, w.neighbors.length);
  list(s.loans, 128);
  for (const a of [s.groups, s.actors, s.offices, s.memories, s.disputes, s.observations, s.enquiries, s.loans]) unique2(a, "id");
  unique2(s.tenures, "estate");
  unique2(s.relations, "neighbor");
  unique2(s.aggregate, "id");
  const group3 = (id2) => s.groups.find((g) => g.id === id2), actor2 = (id2) => s.actors.find((a) => a.id === id2), estate = (id2) => w.estates.find((e) => e.id === id2), neighbor = (id2) => w.neighbors.find((n) => n.id === id2), office = (id2) => s.offices.find((o) => o.id === id2);
  for (const g of s.groups) {
    record2(g, "id cohort name count wealth debt inventory food health tenure networks patron", w.options.contractRevision === "contracts-v1" ? "legalStatus hungryMonths lastMarket" + (legalPopulations(w) ? " legalCondition citizenship controller" : "") : "");
    if (legalPopulations(w)) {
      requireState(g.legalStatus === void 0, "legacy legal label in new register");
      requireState(["freeborn", "freed", "enslaved"].includes(g.legalCondition) && ["roman", "latin", "local", "peregrine", "none"].includes(g.citizenship), "condition/citizenship");
      requireState(g.legalCondition === "enslaved" ? g.citizenship === "none" && group3(g.controller) && group3(g.controller).legalCondition !== "enslaved" && g.debt === 0 : g.controller === null && g.citizenship !== "none", "dependent account");
    }
    if (g.legalStatus !== void 0) requireState(["citizen", "resident", "freed"].includes(g.legalStatus), "legal status");
    if (g.hungryMonths !== void 0) requireState(int3(g.hungryMonths), "hunger duration");
    if (g.lastMarket !== void 0) {
      record2(g.lastMarket, "day need purchased consumed borrowed access");
      for (const v of Object.values(g.lastMarket)) requireState(int3(v), "food market ledger");
      requireState(g.lastMarket.day <= w.day && g.lastMarket.access === (g.lastMarket.need ? Math.floor(g.lastMarket.consumed * 100 / g.lastMarket.need) : 100) && g.lastMarket.consumed <= g.lastMarket.need && g.lastMarket.purchased <= g.lastMarket.consumed, "food market bounds");
    }
    requireState(id(g.id) && text3(g.name, 120) && w.cohorts.some((c3) => c3.id === g.cohort) && int3(g.count, 0, 1e6), "group identity/count");
    for (const key of ["wealth", "debt", "inventory"]) requireState(int3(g[key]), "group stock");
    requireState(int3(g.food, 0, 100) && int3(g.health, 0, 100) && ["landless", "tenant", "owner"].includes(g.tenure), "group indices/tenure");
    list(g.networks, 4);
    requireState(new Set(g.networks).size === g.networks.length && (g.patron === null || actor2(g.patron)), "group network/patron");
  }
  for (const a of s.actors) {
    record2(a, "id name kind cohort legitimacy appeal group patronage memories eligible platform");
    requireState(a.platform === null || ["tenants", "owners", "civic"].includes(a.platform), "actor platform");
    requireState(id(a.id) && text3(a.name, 120) && ["candidate", "elite", "priest", "sanctuary"].includes(a.kind) && group3(a.group)?.cohort === a.cohort && typeof a.eligible === "boolean" && int3(a.legitimacy, 0, 100), "actor identity");
    record2(a.appeal, "people landowners priests");
    record2(a.patronage, "people landowners priests");
    for (const v of [...Object.values(a.appeal), ...Object.values(a.patronage)]) requireState(int3(v, 0, 100), "actor political dimensions");
    list(a.memories, 32);
    for (const n of a.memories) requireState(int3(n, 0, s.nextMemory - 1), "actor memory reference");
  }
  requireState(actor2(s.player) && office(s.primaryOffice) && s.offices.length === defs.length, "player/office reference");
  for (const o of s.offices) {
    record2(o, "id name capabilities termDays holder termStart nextElection");
    const d = defs.find((d2) => d2.id === o.id);
    if (legalPopulations(w)) requireState(actor2(o.holder) && populationRights(w, group3(actor2(o.holder).group)).office, "office holder legal eligibility");
    requireState(d && o.name === d.name && o.termDays === d.termDays && JSON.stringify(o.capabilities) === JSON.stringify(d.capabilities), "office definition mismatch");
    requireState(new Set(o.capabilities).size === o.capabilities.length && actor2(o.holder) && int3(o.termStart, 0, w.day) && int3(o.nextElection, o.termStart + 1) && o.nextElection === o.termStart + (o.termDays === 360 && w.settlement?.realm ? civilYearDays(o.termStart, w.startYearBCE) : o.termDays) && o.nextElection > s.lastDay - ELECTION_GRACE, "office term/holder");
  }
  for (const c3 of w.cohorts) {
    const snapshot = s.aggregate.find((a) => a.id === c3.id), gs = s.groups.filter((g) => g.cohort === c3.id);
    record2(snapshot, "id count wealth debt inventory food health");
    requireState(gs.length > 0, "empty stratum");
    for (const key of ["count", "wealth", "debt", "inventory"]) {
      requireState(int3(snapshot[key]) && gs.reduce((n, g) => n + g[key], 0) === snapshot[key], "group/snapshot totals " + key);
      requireState(int3(c3[key]), "root aggregate " + key);
    }
    for (const key of ["food", "health"]) requireState(int3(snapshot[key], 0, 100) && int3(c3[key], 0, 100), "aggregate index");
  }
  for (const m of s.memories) {
    record2(m, "id day kind text parties");
    requireState(int3(m.id, 0, s.nextMemory - 1) && int3(m.day, 0, w.day) && id(m.kind) && text3(m.text, 1e3), "memory");
    list(m.parties, 8);
    requireState(m.parties.every((x) => text3(x, 80)), "memory parties");
  }
  for (const e of s.elections) {
    record2(e, "day office winner ballots");
    requireState(int3(e.day, 1, w.day) && office(e.office) && actor2(e.winner), "election");
    list(e.ballots, 128, 1);
    unique2(e.ballots, "actor");
    for (const b of e.ballots) {
      record2(b, "actor votes factions");
      record2(b.factions, "people landowners priests");
      requireState(actor2(b.actor) && int3(b.votes, 0, 1e4) && Object.values(b.factions).every((n) => int3(n, 0, 1e4)), "ballot");
    }
  }
  for (const t of s.tenures) {
    record2(t, "estate owner tenant rent arrears expires nextRent");
    requireState(estate(t.estate) && group3(t.owner) && estate(t.estate).owner === group3(t.owner).cohort && (t.tenant === null || group3(t.tenant) && t.tenant !== t.owner), "title ownership");
    requireState(int3(t.rent, 0, 1e4) && int3(t.arrears) && int3(t.expires) && int3(t.nextRent), "lease terms");
  }
  for (const l of s.loans) {
    record2(l, "id lender borrower estate principal interest nextDue missed status");
    requireState(id(l.id) && group3(l.lender) && group3(l.borrower) && l.lender !== l.borrower && estate(l.estate) && int3(l.principal) && int3(l.interest, 0, 10) && int3(l.nextDue) && int3(l.missed) && ["active", "paid", "unsecured"].includes(l.status), "loan");
    if (l.status === "active") requireState(s.tenures.find((t) => t.estate === l.estate).owner === l.borrower, "collateral title");
  }
  for (const d of s.disputes) {
    record2(d, "id kind estate claimant respondent amount status day", "loan");
    requireState(id(d.id) && ["rent", "debt"].includes(d.kind) && estate(d.estate) && group3(d.claimant) && group3(d.respondent) && d.claimant !== d.respondent && int3(d.amount) && int3(d.day, 0, w.day) && ["open", "mediated", "evicted", "foreclosed", "settled"].includes(d.status), "dispute");
    if (d.kind === "debt") requireState(s.loans.some((l) => l.id === d.loan), "dispute loan reference");
    else requireState(d.loan === void 0, "rent cannot forge loan");
  }
  for (const o of s.observations) {
    record2(o, "id neighbor subject estimate source confidence observedDay receivedDay");
    requireState(int3(o.id, 0, s.nextObservation - 1) && neighbor(o.neighbor) && ["grain", "price", "population"].includes(o.subject) && int3(o.estimate) && ["hearsay", "merchant", "scout"].includes(o.source) && int3(o.confidence, 0, 100) && int3(o.observedDay, 0, w.day) && int3(o.receivedDay, o.observedDay, w.day), "observation");
  }
  for (const e of s.enquiries) {
    record2(e, "id neighbor source subject sent due");
    requireState(int3(e.id, 0, s.nextEnquiry - 1) && neighbor(e.neighbor) && ["merchant", "scout"].includes(e.source) && ["grain", "price", "population"].includes(e.subject) && int3(e.sent, 0, w.day) && int3(e.due, e.sent + 1) && e.due > s.lastDay, "enquiry");
  }
  for (const r2 of s.relations) {
    record2(r2, "neighbor trust commerce ritual boundary memories");
    requireState(neighbor(r2.neighbor) && ["trust", "commerce", "ritual", "boundary"].every((k) => int3(r2[k], 0, 100)), "relationship");
    list(r2.memories, 32);
    for (const m of r2.memories) {
      if (m.kind === "agreement") {
        record2(m, "day kind policy amount");
        requireState(["commerce", "sanctuary", "boundary"].includes(m.policy) && int3(m.amount, 20, 1e4), "agreement memory");
      } else {
        record2(m, "day kind network grain");
        requireState(m.kind === "visit" && int3(m.grain), "visit memory");
      }
      requireState(int3(m.day, 0, w.day), "relationship memory day");
    }
  }
  record2(s.ledger, "charity ritualFood ritualMoney visitorGrain visitorMoney rent purchases interest fees");
  for (const n of Object.values(s.ledger)) requireState(int3(n, 0, Number.MAX_SAFE_INTEGER), "ledger");
  const r = s.religion;
  record2(r, "networks calendar workUntil workLost lastRitual visitors observables", "activeWork");
  requireState(int3(r.workUntil) && int3(r.workLost) && int3(r.lastRitual, -360, w.day) && (r.activeWork === void 0 || int3(r.activeWork, 0, 1e3)), "religious work");
  list(r.networks, 4, 4);
  unique2(r.networks, "id");
  list(r.calendar, 4, 4);
  unique2(r.calendar, "network");
  list(r.visitors, 128);
  list(r.observables, 24);
  for (const n of r.networks) {
    record2(n, "id kind name leader members food money days work visitors");
    requireState(n.id === n.kind && ["domestic", "civic", "sanctuary", "association"].includes(n.kind) && text3(n.name, 120) && actor2(n.leader), "religious network");
    list(n.members, 128);
    requireState(new Set(n.members).size === n.members.length && n.members.every((id2) => group3(id2)), "network members");
    requireState(int3(n.food, 1, 1e3) && int3(n.money, 1, 1e3) && int3(n.days, 1, 7) && int3(n.work, 1, 100) && int3(n.visitors, 0, 20), "ritual costs");
  }
  for (const g of s.groups) requireState(g.networks.every((id2) => r.networks.some((n) => n.id === id2 && n.members.includes(g.id))) && r.networks.filter((n) => n.members.includes(g.id)).every((n) => g.networks.includes(n.id)), "network reciprocity");
  for (const c3 of r.calendar) {
    record2(c3, "network day enabled source lastYear");
    requireState(r.networks.some((n) => n.id === c3.network) && int3(c3.day, 1, 360) && typeof c3.enabled === "boolean" && ["owned", "public"].includes(c3.source) && int3(c3.lastYear, -1, Math.floor(w.day / 360)), "calendar");
  }
  for (const v of r.visitors) {
    record2(v, "neighbor people arrived depart labor");
    requireState(neighbor(v.neighbor) && int3(v.people, 1, 20) && int3(v.arrived, 0, w.day) && int3(v.depart, v.arrived + 1) && int3(v.labor, 0, v.people), "visitor");
  }
  for (const o of r.observables) {
    record2(o, "day source description interpretations");
    requireState(int3(o.day, 0, w.day) && text3(o.source) && text3(o.description), "observable");
    list(o.interpretations, 4, 2);
    requireState(o.interpretations.every((x) => text3(x)), "interpretations");
  }
  return true;
}

// src/town-houses.js
var YEAR2 = 360;
var TRADES = Object.freeze(["grain", "wine", "oil", "wool", "cloth", "amphorae", "fish", "salt", "iron"]);
var PRIESTHOODS = Object.freeze(["", "pontifex", "augur"]);
var ORIGINS = Object.freeze(["colonist", "native", "freedman"]);
var PATRONS = Object.freeze(["Cornelius", "Fabius", "Claudius", "Aemilius", "Fulvius", "Sempronius", "Valerius", "Caecilius", "Licinius", "Domitius"]);
var LAND_LOT = 10;
var LAND_PRICE = 150;
var PRAENOMINA2 = Object.freeze(["Marcus", "Lucius", "Gaius", "Quintus", "Publius", "Titus", "Gnaeus", "Aulus", "Sextus", "Decimus"]);
var NOMINA = Object.freeze(["Vibius", "Pacuvius", "Herennius", "Cluvius", "Seius", "Lollius", "Mamilius", "Salvius", "Trebius", "Veturius", "Allius", "Numisius"]);
var GREEK = Object.freeze(["Philinus", "Eros", "Hilarus", "Antiochus", "Diodotus", "Pamphilus", "Hermes", "Philargyrus"]);
var SEAPORTS = Object.freeze(["corinth-44", "puteoli-194", "brundisium-244", "aquileia-181", "narbo-118", "carteia-171"]);
var STOCK = { grain: (w) => w.grain, iron: (w) => w.iron };
var ageOf = (w, born) => Math.floor((w.day - born) / YEAR2);
var nomen = (name) => name.split(" ")[1];
var death = (age) => age < 50 ? 12 : age < 60 ? 40 : age < 70 ? 80 : 180;
var housesOf = (w) => w.settlement?.realm?.houses ?? null;
var houseOfActor = (w, actor2) => housesOf(w)?.find((h) => h.actor === actor2) ?? null;
function house(w, id2, name, trade, origin, born) {
  return { id: id2, actor: "", name, born, heir: -1, land: 60 + roll(w, "house-land", id2, 60), clients: 4 + roll(w, "house-clients", id2, 8), priest: "", patron: PATRONS[roll(w, "house-patron", id2, PATRONS.length)], trade, origin, risen: w.day };
}
function createTownHouses(w) {
  const s = w.society, seats = ["fabia", "junius", "terentia"];
  const list2 = housesFor(w.options.scenario).map(([name, trade, origin], i) => {
    const age = 30 + roll(w, "house-age", i, 31), born = w.day - age * YEAR2, h = house(w, i, name, trade, origin, born);
    h.actor = seats[i] ?? "";
    h.land = 100 + roll(w, "house-land", i, 201);
    h.clients = 8 + roll(w, "house-clients", i, 25);
    h.priest = ["pontifex", "", "augur", "", "pontifex", ""][i];
    h.risen = 0;
    if (age >= 38 && roll(w, "house-heir", i, 4)) h.heir = born + (22 + roll(w, "house-heir-age", i, 14)) * YEAR2;
    return h;
  });
  for (const h of list2) if (h.actor) s.actors.find((a) => a.id === h.actor).name = h.name;
  list2.push({ id: list2.length, actor: s.player, name: s.actors.find((a) => a.id === s.player).name, born: 0, heir: -1, land: 240, clients: 24, priest: "", patron: PATRONS[roll(w, "house-patron", list2.length, PATRONS.length)], trade: "grain", origin: "colonist", risen: 0 });
  return list2;
}
function houseVotes(w, actor2) {
  const h = houseOfActor(w, actor2);
  if (!h) return 0;
  const consuls2 = w.historyMode !== "counterfactual" ? FASTI[w.startYearBCE - Math.floor(w.day / YEAR2)] ?? [] : [];
  return Math.floor(h.clients / 2) + Math.floor(h.land / 40) + (h.priest ? 6 : 0) + (consuls2.some((c3) => c3.split(" ").includes(h.patron)) ? 8 : 0);
}
function rivalGains(w, actor2, lean) {
  const h = houseOfActor(w, actor2);
  if (!h) return;
  if (lean === "landowners") h.land = Math.min(4e3, h.land + LAND_LOT);
  else if (lean === "people") h.clients = Math.min(400, h.clients + 2);
}
var buyLandIssue = (w, coins) => coins < LAND_PRICE ? `${LAND_LOT} iugera cost ${LAND_PRICE} coins from the family purse.` : null;
function buyLand(w) {
  const h = houseOfActor(w, w.society.player);
  h.land = Math.min(4e3, h.land + LAND_LOT);
  return h;
}
function coopt(w, office, ctx) {
  const list2 = housesOf(w), you = houseOfActor(w, w.society.player), priests = w.factions.find((f) => f.id === "priests")?.support ?? 0;
  const chosen = !you.priest && priests >= 60 ? you : list2.filter((h) => !h.priest && h !== you).sort((a, b) => b.land + b.clients * 10 - a.land - a.clients * 10 || a.id - b.id)[0];
  if (!chosen) return;
  chosen.priest = office;
  ctx.report?.("religion", `${chosen.name} is co-opted ${office === "augur" ? "augur" : "pontifex"}`, chosen === you ? "The college chooses the head of your house to fill the vacant place. He will sit with the priests for life." : "The college fills the vacant place from another house.", chosen === you ? "significant" : "info");
}
function townHousesYear(w, ctx) {
  const list2 = housesOf(w), s = w.society, report3 = (...a) => ctx.report?.(...a), you = houseOfActor(w, s.player), key = (h) => w.day * 8 + h.id;
  you.name = s.actors.find((a) => a.id === s.player).name;
  you.clients = Math.min(400, you.clients + Math.floor(you.land / 150));
  for (const h of list2.slice()) {
    if (h === you) continue;
    const good = (STOCK[h.trade] ?? ((x) => x.inventory[h.trade] ?? 0))(w) >= 20;
    h.land = Math.min(4e3, h.land + (good ? 6 : 2));
    h.clients = Math.min(400, h.clients + (good ? 1 : 0));
    if (h.heir < 0 && ageOf(w, h.born) >= 22 && ageOf(w, h.born) <= 55 && roll(w, "house-son", key(h), 100) < 10) h.heir = w.day;
    if (roll(w, "house-head", key(h), 1e3) >= death(ageOf(w, h.born))) continue;
    const old = h.name, priest = h.priest, praenomen = PRAENOMINA2[roll(w, "house-praenomen", key(h), PRAENOMINA2.length)];
    if (h.heir >= 0) {
      h.name = `${praenomen} ${old.split(" ").slice(1).join(" ")}`;
      h.born = h.heir;
      h.heir = -1;
      h.priest = "";
      report3("politics", `${old} has died`, `${h.name}, his son, heads the house${ageOf(w, h.born) < 17 ? ", with guardians until he comes of age" : ""}.`);
    } else if (roll(w, "house-adopt", key(h), 2)) {
      const from = list2.find((x) => x !== h && x !== you && x.heir >= 0) ?? list2.find((x) => x !== h && x !== you);
      h.name = `${praenomen} ${nomen(old)} ${nomen(from.name).replace(/ius$/, "ianus")}`;
      h.born = w.day - (25 + roll(w, "house-adopt-age", key(h), 11)) * YEAR2;
      h.priest = "";
      report3("politics", `${old} has died`, `He leaves no son. A grown man of the ${nomen(from.name)} family is adopted into the house and takes its name: ${h.name}.`);
    } else {
      const buyer = list2.filter((x) => x !== h).sort((a, b) => b.land - a.land || a.id - b.id)[0], seat = h.actor;
      buyer.land = Math.min(4e3, buyer.land + Math.floor(h.land / 2));
      const freed = roll(w, "house-new", key(h), 10) < (SEAPORTS.includes(w.options.scenario) ? 6 : 2), taken = new Set(list2.map((x) => nomen(x.name))), k = roll(w, "house-nomen", key(h), NOMINA.length);
      const fresh = NOMINA[[...NOMINA.keys()].map((i) => (k + i) % NOMINA.length).find((i) => !taken.has(NOMINA[i])) ?? k];
      const name = freed ? `${old.split(" ")[0]} ${nomen(old)} ${GREEK[roll(w, "house-greek", key(h), GREEK.length)]}` : `${praenomen} ${fresh}`;
      const rise = house(w, Math.max(...list2.map((x) => x.id)) + 1, name, freed ? ["wine", "oil", "cloth", "amphorae"][roll(w, "house-trade", key(h), 4)] : h.trade, freed ? "freedman" : "colonist", w.day - (35 + roll(w, "house-new-age", key(h), 16)) * YEAR2);
      list2.splice(list2.indexOf(h), 1, rise);
      report3("politics", `The house of ${old} dies out`, `${old} leaves no heir. ${buyer.name} buys half the land. ${name}${freed ? ", freed by the old house and grown rich in trade," : ", a new man,"} takes its place in the council.`, "significant");
      if (seat) {
        const next = list2.filter((x) => !x.actor && x !== you).sort((a, b) => b.land + b.clients * 40 - a.land - a.clients * 40 || a.id - b.id)[0];
        next.actor = seat;
        s.actors.find((a) => a.id === seat).name = next.name;
        report3("politics", `${next.name} stands among the candidates`, `With the old house gone, the house of ${nomen(next.name)} takes its place among those who stand for the magistracy.`, "significant");
      }
    }
    if (h.actor && list2.includes(h)) s.actors.find((a) => a.id === h.actor).name = h.name;
    if (priest) coopt(w, priest, ctx);
  }
}
function validateTownHouses(w, requireState4, int6) {
  const list2 = housesOf(w), keys = (o) => Object.keys(o).sort().join(), s = w.society;
  requireState4(Array.isArray(list2) && list2.length === housesFor(w.options.scenario).length + 1 && list2.every((h) => keys(h) === "actor,born,clients,heir,id,land,name,origin,patron,priest,risen,trade" && int6(h.id) && typeof h.name === "string" && h.name.length <= 60 && Number.isSafeInteger(h.born) && h.born <= w.day && Number.isSafeInteger(h.heir) && h.heir <= w.day && int6(h.land, 0, 4e3) && int6(h.clients, 0, 400) && PRIESTHOODS.includes(h.priest) && PATRONS.includes(h.patron) && TRADES.includes(h.trade) && ORIGINS.includes(h.origin) && int6(h.risen, 0, w.day) && (h.actor === "" || s.actors.some((a) => a.id === h.actor))), "town houses");
  requireState4(new Set(list2.map((h) => h.id)).size === list2.length && list2.filter((h) => h.actor).length === new Set(list2.filter((h) => h.actor).map((h) => h.actor)).size && list2.some((h) => h.actor === s.player), "town house seats");
}

// src/house.js
var YEAR3 = 360;
var MAJORITY = 17;
var OFFICE_AGE = 30;
var SERVED_AGE = 20;
var SERVICE_YEARS = 3;
var SERVICE_COST = 150;
var DOWRY = 600;
var BRIDE_AGE = 14;
var ADOPTION = 300;
var ALLIANCE_YEARS = 5;
var PER_MAGISTRATUM = 124;
var HOUSE_ACTS = Object.freeze(["stand", "serve", "wed", "adopt", "buy"]);
var TIES = Object.freeze(["head", "wife", "widow", "brother", "son", "daughter"]);
var PRAENOMINA3 = Object.freeze(["Marcus", "Lucius", "Gaius", "Quintus", "Publius", "Titus", "Gnaeus", "Aulus", "Sextus", "Decimus"]);
var BRIDES = Object.freeze(["Caecilia", "Papiria", "Hostilia", "Vibia"]);
var ORDINALS = Object.freeze(["", " Secunda", " Tertia", " Quarta", " Quinta", " Sexta"]);
var GREEK_MEN = Object.freeze(["Sthenios", "Herakleios", "Epikrates", "Sopatros", "Dion", "Nymphodoros", "Polemarchos", "Xenon", "Philinos", "Apollonios"]);
var GREEK_WOMEN = Object.freeze(["Aristokleia", "Nikarete", "Timareta", "Kallisto", "Sosistrata", "Myrto"]);
var GREEK_BRIDES = Object.freeze(["Damo", "Xenokleia", "Philinna", "Theano"]);
var greekCity = (w) => institutionalProfile(w) === "provincial-city";
var brides = (w) => greekCity(w) ? GREEK_BRIDES : BRIDES;
var fail5 = (code, message) => ({ ok: false, code, message });
var realm = (w) => w.settlement?.realm ?? null;
var houseOf = (w) => realm(w)?.house ?? null;
var ageOf2 = (w, m) => Math.floor((w.day - m.born) / YEAR3);
var player = (w) => w.society.actors.find((a) => a.id === w.society.player);
var purse = (w) => w.society.groups.find((g) => g.id === player(w).group);
var pay = (w, coins) => changeGroupWealth(w, purse(w).id, -coins);
var men = (w, h) => h.members.filter((m) => m.sex === "m" && ageOf2(w, m) >= MAJORITY);
var civicStatus = (w) => townOf(w.options.scenario)?.profile === "latin-colony" && !realm(w)?.municipium ? "latin" : "roman";
function named(w, h, sex) {
  const [, nomen2, cognomen] = player(w).name.split(" "), greek = greekCity(w), daughters = Math.min(ORDINALS.length - 1, h.members.filter((m) => m.tie === "daughter").length);
  if (sex === "f") return greek ? GREEK_WOMEN[daughters] : nomen2.replace(/us$/, "a") + ORDINALS[daughters];
  const pool = greek ? GREEK_MEN : PRAENOMINA3, taken = new Set(h.members.map((m) => m.name.split(" ")[0])), k = roll(w, "house-name", h.next, pool.length), order2 = pool.map((_, i) => pool[(k + i) % pool.length]);
  const first = order2.find((p) => !taken.has(p)) ?? order2[0];
  return greek ? first : [first, nomen2, cognomen].filter(Boolean).join(" ");
}
function join(w, h, tie, sex, age, served = false, name = named(w, h, sex)) {
  const m = { id: h.next++, name, sex, born: w.day - age * YEAR3 - (age ? 40 * h.members.length : 0), tie, served, service: 0, terms: 0, wed: "" };
  h.members.push(m);
  return m;
}
function createHouse(w) {
  const h = { members: [], next: 0, head: 0, candidate: -1, last: 0, citizenship: civicStatus(w), alliances: [] };
  join(w, h, "head", "m", 40, true, player(w).name);
  join(w, h, "wife", "f", 33, false, brides(w)[roll(w, "house-bride", 0, BRIDES.length)]);
  join(w, h, "brother", "m", 34, true);
  join(w, h, "son", "m", 16);
  join(w, h, "daughter", "f", 13);
  join(w, h, "son", "m", 6);
  return h;
}
var mayStand = (w, m) => m.sex === "m" && !m.service && (ageOf2(w, m) >= OFFICE_AGE || m.served && ageOf2(w, m) >= SERVED_AGE);
var standing = (h, m) => 2 * Math.min(4, m.terms) + (m.served ? 3 : 0) + (m.id === h.head ? 4 : 0);
function houseRunner(w) {
  const h = houseOf(w);
  if (!h) return null;
  const able = h.members.filter((m) => mayStand(w, m));
  return able.find((m) => m.id === h.candidate) ?? able.sort((a, b) => (a.id === h.last) - (b.id === h.last) || standing(h, b) - standing(h, a) || a.id - b.id)[0] ?? null;
}
var houseAllied = (w, actor2) => !!houseOf(w)?.alliances.some((x) => x.actor === actor2 && x.until > w.day);
var secondOf = (w) => {
  const s = w.society, office = houseOf(w) && s?.offices?.find((o) => o.id === s.primaryOffice), poll = office && s.elections.filter((x) => x.office === office.id).at(-1);
  if (!poll) return office && office.holder !== "fabia" && s.actors.some((a) => a.id === "fabia") ? "fabia" : null;
  if (poll.winner !== office.holder) return null;
  return poll.ballots.filter((b) => b.actor !== poll.winner).sort((a, b) => b.votes - a.votes || (a.actor < b.actor ? -1 : a.actor > b.actor ? 1 : 0))[0]?.actor ?? null;
};
var magistrates = (w) => {
  const s = w.society, office = s.offices.find((o) => o.id === s.primaryOffice), second = secondOf(w);
  return office ? [office.holder, ...second ? [second] : []] : [];
};
var sitsIn = (w, office, id2) => office.holder === id2 || office.id === w.society.primaryOffice && secondOf(w) === id2;
function colleagueOf(w) {
  const s = w.society, second = secondOf(w);
  if (second === null) return null;
  const other = second === s.player ? s.offices.find((o) => o.id === s.primaryOffice).holder : second;
  return s.actors.find((a) => a.id === other) ?? null;
}
function colleagueVeto(w, rate) {
  const c3 = colleagueOf(w), office = c3 && w.society.offices.find((o) => o.id === w.society.primaryOffice);
  return c3 && sitsIn(w, office, w.society.player) && c3.id !== w.society.player && rate > w.taxRate + 2 && c3.appeal.people >= 60 && !houseAllied(w, c3.id) ? c3 : null;
}
function houseElection(w, office, served, runner, ctx) {
  const h = houseOf(w), s = w.society, r = realm(w), won = sitsIn(w, office, s.player);
  if (served && h.citizenship === "latin" && yearOf(w) <= PER_MAGISTRATUM) {
    h.citizenship = "roman";
    r.rome.influence = Math.min(100, r.rome.influence + 10);
    ctx.report?.("politics", "Roman citizens by the magistracy", "A man who has held office in a Latin colony becomes a citizen of Rome, and his parents, wife and children with him. Your house may now appeal to the Roman people, and its word weighs more with the senate: influence +10.", "significant");
  }
  if (!won) h.last = -1;
  if (!runner || !won) return;
  runner.terms++;
  h.last = runner.id;
  player(w).name = runner.name;
  if (office.holder !== s.player) ctx.report?.("politics", "Second of the two magistrates", `${runner.name} comes second at the poll and sits beside ${s.actors.find((a) => a.id === office.holder).name}. The two hold the same powers, and each may check the other.`, "significant");
}
function houseIssue(w, c3) {
  const h = houseOf(w), m = h.members.find((x) => x.id === c3.member), age = m ? ageOf2(w, m) : 0, coins = purse(w).wealth;
  switch (c3.act) {
    case "stand":
      return c3.member === -1 || m && mayStand(w, m) ? null : fail5("ELIGIBILITY", `A man stands at ${OFFICE_AGE}, or from ${SERVED_AGE} if he has served his campaigns, and not while he is with the army.`);
    case "serve":
      if (!m || m.sex !== "m" || age < MAJORITY || age >= OFFICE_AGE || m.served || m.service) return fail5("ELIGIBILITY", `Only a young man of ${MAJORITY} to ${OFFICE_AGE - 1} who has not yet served can be sent to the army.`);
      if (m.id === h.last) return fail5("OFFICE", "He holds the magistracy this year.");
      return coins < SERVICE_COST ? fail5("FUNDS", `A horse and arms cost ${SERVICE_COST} coins from the family purse.`) : null;
    case "wed": {
      const rival = w.society.actors.find((a) => a.id === c3.house && a.id !== w.society.player && ["candidate", "elite"].includes(a.kind));
      if (!rival) return fail5("HOUSE", "Choose one of the town\u2019s other leading houses.");
      if (!m || m.wed || !["son", "daughter", "brother"].includes(m.tie) || m.service || age < (m.sex === "f" ? BRIDE_AGE : MAJORITY)) return fail5("ELIGIBILITY", `Only an unmarried daughter of ${BRIDE_AGE} or more, or an unmarried man of the house who is at home, can be given in marriage.`);
      if (houseAllied(w, rival.id)) return fail5("ALLIED", `Your house is already allied to the house of ${rival.name}.`);
      return m.sex === "f" && coins < DOWRY ? fail5("FUNDS", `Her dowry is ${DOWRY} coins from the family purse.`) : null;
    }
    case "buy": {
      const why = buyLandIssue(w, coins);
      return why ? fail5("FUNDS", why) : null;
    }
    case "adopt":
      return men(w, h).length > 1 ? fail5("HEIRS", "The house already has two grown men.") : coins < ADOPTION ? fail5("FUNDS", `Adopting a grown kinsman costs ${ADOPTION} coins from the family purse.`) : null;
    default:
      return fail5("MALFORMED", "Unknown act.");
  }
}
function executeHouse(w, c3, ctx) {
  const h = houseOf(w), m = h.members.find((x) => x.id === c3.member), report3 = (...a) => ctx.report?.(...a);
  switch (c3.act) {
    case "stand":
      h.candidate = c3.member;
      report3("politics", m ? `${m.name} will stand` : "The house will choose its man", m ? "He is the house\u2019s candidate at the next vote." : "At the next vote the house puts forward whichever of its men stands best.");
      break;
    case "serve":
      pay(w, SERVICE_COST);
      m.service = w.day + SERVICE_YEARS * YEAR3;
      if (h.candidate === m.id) h.candidate = -1;
      report3("politics", `${m.name} goes to the army`, `He rides with the cavalry of the allies for ${SERVICE_YEARS} campaigns. When he comes home he may stand for office before he is ${OFFICE_AGE}.`);
      break;
    case "wed": {
      const rival = w.society.actors.find((a) => a.id === c3.house);
      h.alliances = h.alliances.filter((x) => x.actor !== rival.id).concat({ actor: rival.id, until: w.day + ALLIANCE_YEARS * YEAR3 });
      if (m.sex === "f") {
        pay(w, DOWRY);
        h.members = h.members.filter((x) => x !== m);
      } else {
        pay(w, -DOWRY / 2);
        m.wed = rival.id;
      }
      report3("politics", `A marriage with the house of ${rival.name}`, `${m.name} ${m.sex === "f" ? `is given with a dowry of ${DOWRY} coins` : `takes a bride, who brings ${DOWRY / 2} coins`}. For ${ALLIANCE_YEARS} years ${rival.name} will not stand against your house.`, "significant");
      break;
    }
    case "buy": {
      pay(w, LAND_PRICE);
      const mine = buyLand(w);
      report3("politics", `Your house buys ${LAND_LOT} iugera`, `It now holds ${mine.land} iugera. Land brings clients and the votes of the landed.`);
      break;
    }
    case "adopt": {
      pay(w, ADOPTION);
      const son = join(w, h, "son", "m", 24, true);
      report3("politics", `${son.name} adopted`, "A grown kinsman who has served takes the family\u2019s name and its gods. He may stand for office.", "significant");
      break;
    }
  }
}
var mortality = (age, serving) => (age < 5 ? 60 : age < 50 ? 12 : age < 60 ? 40 : age < 70 ? 80 : 180) + (serving ? 40 : 0);
function succeed(w, h, ctx) {
  const adult = (t) => h.members.filter((m) => m.sex === "m" && m.tie === t && ageOf2(w, m) >= MAJORITY).sort((a, b) => a.born - b.born || a.id - b.id)[0];
  const widow = h.members.find((m) => m.tie === "wife"), extinct = !h.members.length;
  const heir = adult("son") ?? adult("brother") ?? widow ?? h.members.slice().sort((a, b) => a.born - b.born || a.id - b.id)[0] ?? join(w, h, "head", "m", OFFICE_AGE, true);
  h.head = heir.id;
  if (heir.sex === "m") {
    heir.tie = "head";
    if (widow) widow.tie = "widow";
    if (heir.wed) join(w, h, "wife", "f", 24, false, brides(w)[roll(w, "house-bride", heir.id, BRIDES.length)]);
  }
  ctx.report?.("politics", `${heir.name} heads the house`, extinct ? "No one of the old line is left. A cousin from the mother city takes up the name, the land and the clients." : heir.sex === "m" ? "The masks of the ancestors, the land and the clients pass to him." : "Until a son comes of age she holds the house together as its guardians allow.", "significant");
}
function houseYear(w, ctx) {
  const h = houseOf(w), report3 = (...a) => ctx.report?.(...a);
  let orphaned = false;
  for (const m of h.members.slice()) {
    if (roll(w, "house-death", w.day * 16 + m.id, 1e3) >= mortality(ageOf2(w, m), m.service > 0)) continue;
    h.members = h.members.filter((x) => x !== m);
    if (h.candidate === m.id) h.candidate = -1;
    if (h.last === m.id) h.last = -1;
    if (h.head === m.id) orphaned = true;
    report3("politics", `${m.name} has died`, m.service ? "Word comes from the army that he fell on campaign." : `${m.sex === "m" ? "He" : "She"} was ${ageOf2(w, m)}. The house keeps nine days of mourning.`, "significant");
  }
  if (orphaned) succeed(w, h, ctx);
  for (const m of h.members) if (m.sex === "m" && ageOf2(w, m) === MAJORITY && m.tie !== "head") report3("politics", `${m.name} comes of age`, `He lays aside the boy\u2019s toga. He can be sent to the army, or wait until he is ${OFFICE_AGE} to stand for office.`);
  const wife = h.members.find((m) => m.tie === "wife"), head = h.members.find((m) => m.id === h.head);
  if (wife && head?.sex === "m" && ageOf2(w, wife) <= 42 && h.members.length < 12 && roll(w, "house-birth", w.day, 100) < 16) {
    const child = roll(w, "house-child", w.day, 2) ? join(w, h, "son", "m", 0) : join(w, h, "daughter", "f", 0);
    report3("politics", `A ${child.sex === "m" ? "son" : "daughter"} is born to the house`, `${child.name} is named on the ${child.sex === "m" ? "ninth" : "eighth"} day.`);
  }
  for (const x of h.alliances.filter((x2) => x2.until <= w.day)) report3("politics", "A marriage alliance has run its course", `The house of ${w.society.actors.find((a) => a.id === x.actor).name} is free to stand against yours again.`);
  h.alliances = h.alliances.filter((x) => x.until > w.day);
  townHousesYear(w, ctx);
}
function houseDay(w, ctx) {
  const h = houseOf(w), r = realm(w);
  for (const m of h.members) if (m.service && w.day >= m.service) {
    m.service = 0;
    m.served = true;
    const decorated = roll(w, "house-service", m.id, 6) === 0;
    if (decorated) {
      m.terms++;
      r.rome.influence = Math.min(100, r.rome.influence + 3);
    }
    ctx.report?.("politics", `${m.name} comes home from the army`, decorated ? "He was decorated before the legions, and his commander knows his name: influence +3. He may stand for office." : "His campaigns are served. He may stand for office.", "significant");
  }
  if (w.day % 30 === 15) rivalMoves(w, ctx);
}
var RIVAL_MOVES = { people: ["gives a grain dole to his clients", "The commons he feeds will remember it at the vote, and two families become his clients."], landowners: ["buys out a smallholder", `His house gains ${LAND_LOT} iugera, and the landed take note at the vote.`], priests: ["pays for a sacrifice and a banquet for the priests", "The priesthood will remember it at the vote."] };
function rivalMoves(w, ctx) {
  const s = w.society, office = s.offices.find((o) => o.id === s.primaryOffice), you = s.actors.find((a) => a.id === s.player);
  if (w.day % 360 === 15) for (const a of s.actors) for (const f of Object.keys(a.patronage)) a.patronage[f] = Math.max(0, a.patronage[f] - 2);
  s.actors.forEach((a, i) => {
    if (a.id === s.player || !["candidate", "elite"].includes(a.kind) || roll(w, "rival-move", w.day * 8 + i, 100) >= 6) return;
    if (office && sitsIn(w, office, s.player) && roll(w, "rival-charge", w.day * 8 + i, 4) === 0) {
      you.legitimacy = Math.max(0, you.legitimacy - 2);
      ctx.report?.("politics", `${a.name} brings a charge against you`, "He accuses the magistrate of favouring his friends with the town\u2019s contracts. Nothing is proved, but the charge is repeated in the forum: your house\u2019s standing \u22122.", "info");
      return;
    }
    const lean = Object.keys(a.appeal).sort((x, y) => a.appeal[y] - a.appeal[x] || (x < y ? -1 : 1))[0];
    a.patronage[lean] = Math.min(100, a.patronage[lean] + 4);
    rivalGains(w, a.id, lean);
    ctx.report?.("politics", `${a.name} ${RIVAL_MOVES[lean][0]}`, RIVAL_MOVES[lean][1], "info");
  });
}
var SACRA = Object.freeze(["lean", "customary", "lavish"]);
var SACRA_COST = Object.freeze([15, 20, 45]);
var SACRA_DAYS = 10;
var FERIAE = Object.freeze([
  [0, 1, "the Kalends of March", 0],
  [0, 17, "the Liberalia", 2],
  [1, 19, "the Cerialia", 1],
  [1, 21, "the Parilia", 0],
  [1, 25, "the Robigalia", 2],
  [3, 9, "the Vestalia", 1],
  [5, 19, "the Vinalia", 2],
  [5, 21, "the Consualia", 1],
  [7, 11, "the Meditrinalia", 1],
  [9, 17, "the Saturnalia", 0],
  [10, 3, "the Compitalia", 2],
  [11, 23, "the Terminalia", 0]
]);
var feria = (w, day) => {
  const c3 = civil(day, w.startYearBCE);
  return FERIAE.find((f) => f[0] === c3.month && f[1] === c3.day) ?? null;
};
var LONG = [0, 2, 4, 7];
function comitial(w, day) {
  if (!realm(w)) return true;
  const c3 = civil(day, w.startYearBCE), nones = LONG.includes(c3.month) ? 7 : 5, ides = nones + 8;
  return ![1, 2, nones, nones + 1, ides, ides + 1].includes(c3.day) && !feria(w, day) && day % NUNDINAE !== 0;
}
var termStart = (w) => w.society.offices.find((o) => o.id === w.society.primaryOffice).termStart;
var sacraIssue = (w, c3) => !w.authority.ritual ? fail5("AUTHORITY", "Only the sitting magistrate lays the festal days before the council.") : w.day - termStart(w) > SACRA_DAYS ? fail5("CALENDAR", `The festal days are fixed within ${SACRA_DAYS} days of taking office; this year\u2019s are settled.`) : null;
function executeSacra(w, c3, ctx) {
  realm(w).sacra = c3.plan;
  ctx.report?.("religion", "The festal year is fixed", `The council votes a ${c3.plan} observance: ${FERIAE.filter((f) => f[3] <= SACRA.indexOf(c3.plan)).length} feast days at ${SACRA_COST[SACRA.indexOf(c3.plan)]} coins each.`);
}
function sacraDay(w, ctx) {
  const r = realm(w), f = feria(w, w.day), plan = SACRA.indexOf(r.sacra), report3 = (...a) => ctx.report?.(...a);
  if (w.day === intercalationDay(w.day, w.startYearBCE)) report3("religion", "The pontifices put in a month", `Word from Rome: after the Terminalia a month of 27 days is put in. The year, and the term of every magistrate in it, runs ${civil(w.day, w.startYearBCE).added} days longer.`, "significant");
  if (!f || greekCity(w)) return;
  if (f[3] > plan) {
    if (f[3] === 1) bump(w, [0, 0, -1]);
    return;
  }
  if (w.treasury < SACRA_COST[plan]) {
    bump(w, [0, 0, -2]);
    report3("religion", `${f[2].replace(/^t/, "T")} unkept`, "The treasury could not pay for the victims. The priests warn that the gods keep accounts.", "significant");
    return;
  }
  w.treasury -= SACRA_COST[plan];
  w.society.religion.lastRitual = w.day;
  if (plan === 2) bump(w, [1, 0, 1]);
}
var incolae = (w) => legalPopulations(w) ? w.society.groups.find((g) => g.cohort === 0 && g.citizenship === "peregrine" && g.legalCondition === "freeborn") ?? null : null;
var citizens = (w) => w.society.groups.find((g) => g.cohort === 0 && g.legalCondition === "freeborn" && g.citizenship !== "peregrine");
var enrolLeave = (w) => civicStatus(w) === "latin" ? 4 : 8;
var ENROL_FEE = 2;
function enrolIssue(w, c3) {
  const r = realm(w), g = incolae(w);
  if (!w.authority.tax) return fail5("AUTHORITY", "Only the sitting magistrate keeps the register.");
  if (!g || g.count - 1 < c3.count) return fail5("REGISTER", `There are not ${c3.count} households of resident foreigners to enrol.`);
  if (r.rome.influence < enrolLeave(w)) return fail5("INFLUENCE", `The senate\u2019s leave needs ${enrolLeave(w)} influence (you have ${r.rome.influence}).`);
  return !w.authority.spend || w.treasury < c3.count * ENROL_FEE ? fail5("FUNDS", `Surveying their lots costs ${c3.count * ENROL_FEE} coins.`) : null;
}
function executeEnrol(w, c3, ctx) {
  reconcileSociety(w);
  const r = realm(w), from = incolae(w), to = citizens(w);
  for (const k of ["wealth", "debt", "inventory"]) {
    const share = Math.floor(from[k] * c3.count / from.count);
    from[k] -= share;
    to[k] += share;
  }
  from.count -= c3.count;
  to.count += c3.count;
  r.rome.influence -= enrolLeave(w);
  w.treasury -= c3.count * ENROL_FEE;
  r.enrolled += c3.count;
  bump(w, [3, -2, 0]);
  ctx.report?.("politics", `${c3.count} households enrolled`, `With the senate\u2019s leave they are written into the register as ${civicStatus(w) === "latin" ? "colonists of Latin right" : "Roman citizens of the colony"}: they vote, they are liable for the dilectus, and they draw lots for land. The old colonists grumble.`, "significant");
}
function enfranchise(w) {
  const r = realm(w);
  r.municipium = true;
  r.house.citizenship = "roman";
  for (const g of w.society.groups) if (g.citizenship === "latin") g.citizenship = "roman";
  if (w.governance) w.governance.institution = institutionalProfile(w);
}
function validateHouse(w, requireState4, int6) {
  const r = realm(w), h = r.house, keys = (o) => Object.keys(o ?? {}).sort().join(), actors = w.society.actors.map((a) => a.id);
  requireState4(keys(h) === "alliances,candidate,citizenship,head,last,members,next" && int6(h.next, 0, 1e5) && ["latin", "roman"].includes(h.citizenship) && h.members.length > 0 && h.members.length <= 16, "house record");
  requireState4(h.members.every((m, i) => keys(m) === "born,id,name,served,service,sex,terms,tie,wed" && int6(m.id, 0, h.next - 1) && (!i || m.id > h.members[i - 1].id) && typeof m.name === "string" && m.name.length <= 80 && ["m", "f"].includes(m.sex) && Number.isSafeInteger(m.born) && m.born <= w.day && TIES.includes(m.tie) && typeof m.served === "boolean" && int6(m.service) && int6(m.terms, 0, 1e3) && (m.wed === "" || actors.includes(m.wed))), "house members");
  const ids = h.members.map((m) => m.id);
  requireState4(ids.includes(h.head) && (h.candidate === -1 || ids.includes(h.candidate)) && (h.last === -1 || ids.includes(h.last)), "house head and candidate");
  requireState4(h.alliances.length <= 8 && h.alliances.every((x) => keys(x) === "actor,until" && actors.includes(x.actor) && x.actor !== w.society.player && int6(x.until, w.day + 1)) && new Set(h.alliances.map((x) => x.actor)).size === h.alliances.length, "house alliances");
  requireState4(SACRA.includes(r.sacra) && int6(r.quartered) && int6(r.enrolled, 0, 1e6) && typeof r.municipium === "boolean", "realm sacra and register");
}

// src/society.js
var CAPABILITIES2 = ["construct", "spend", "tax", "trade", "ritual", "levy", "adjudicate", "lease"];
var FALLBACK_OFFICES = {
  duumvir: { id: "duumvir", name: "Colonial magistrate", capabilities: ["construct", "spend", "tax", "trade", "ritual", "levy"], termDays: 360 }
};
var EXTENSIVE = ["count", "wealth", "debt", "inventory"];
var PLATFORMS = { tenants: { people: 15, landowners: -15, priests: 0 }, owners: { people: -10, landowners: 12, priests: -3 }, civic: { people: 2, landowners: -3, priests: 10 } };
var clone = (x) => JSON.parse(JSON.stringify(x));
var integer3 = (x, min = 0, max2 = 1e9) => Number.isSafeInteger(x) && x >= min && x <= max2;
var failure = (code, message) => ({ ok: false, code, message });
var sum = (a, key) => a.reduce((n, x) => n + x[key], 0);
var actor = (w, id2) => w.society.actors.find((a) => a.id === id2);
var group2 = (w, id2) => w.society.groups.find((g) => g.id === id2);
var memory = (w, kind2, text4, parties = []) => {
  const s = w.society;
  const m = { id: s.nextMemory++, day: w.day, kind: kind2, text: text4, parties: [...parties] };
  s.memories.push(m);
  for (const a of s.actors) if (parties.includes(a.id) || parties.includes(a.group)) {
    a.memories.push(m.id);
    if (a.memories.length > 32) a.memories.shift();
  }
  if (s.memories.length > 160) s.memories.shift();
};
function report(ctx, category, title2, text4, severity = "info") {
  ctx.report?.(category, title2, text4, severity);
}
function refreshSociety(w, ctx) {
  if (ctx.refresh) {
    ctx.refresh();
    return;
  }
  syncLiving(w);
  w.baseLabor = w.living ? livingLabor(w) : Math.floor(w.population * 55 / 100);
  const builders = w.map.tiles.filter((t) => t.building && t.building.progress < 100).length * 6;
  w.labor = Math.max(0, w.baseLabor - builders - w.activeLevy - civicDutyLabor(w) - comitiaLabor(w) - realmLabor(w) - (w.festivalUntil > w.day ? 12 : 0) + w.society.dailyLaborDelta);
}
var ROOT_POWERS = CAPABILITIES2.slice(0, 6);
function powers(w) {
  const held = Object.fromEntries(ROOT_POWERS.map((cap) => [cap, false]));
  for (const office of w.society.offices) if (sitsIn(w, office, w.society.player) && (!legalPopulations(w) || officeEligible(w, actor(w, w.society.player)))) {
    for (const cap of office.capabilities) if (Object.hasOwn(held, cap)) held[cap] = true;
  }
  return held;
}
var authority = (w) => Object.assign(w.authority, powers(w));
function legalPower(w, cap) {
  if (w.society.offices.some((o) => sitsIn(w, o, w.society.player) && o.capabilities.includes(cap) && (!legalPopulations(w) || officeEligible(w, actor(w, w.society.player))))) return true;
  return cap === "lease" ? w.authority.trade && w.authority.construct : w.authority.tax && w.authority.construct;
}
function officesFor(w, selected) {
  const raw = w.content?.offices;
  const defs = raw ? Array.isArray(raw) ? raw : Object.entries(raw).map(([id2, d]) => ({ id: id2, ...d })) : Object.values(FALLBACK_OFFICES);
  if (!defs.length || defs.length > 32) throw new Error("Society office definitions are empty or too large");
  const primary = selected ?? w.content?.scenarios?.[w.options?.scenario || "colony"]?.office ?? w.society?.primaryOffice ?? defs[0].id;
  return defs.filter((d) => d.id === primary).map((d) => {
    if (typeof d.id !== "string" || !Array.isArray(d.capabilities) || d.capabilities.some((c3) => !CAPABILITIES2.includes(c3)) || !integer3(d.termDays, 1, 36e3)) throw new Error("Invalid society office definition");
    return { id: d.id, name: d.name ?? d.id, capabilities: [...d.capabilities], termDays: d.termDays };
  });
}
function createSociety(w, scenario = {}) {
  const defs = officesFor(w, scenario.office), primary = scenario.office ?? defs[0]?.id;
  if (!defs.some((d) => d.id === primary)) throw new Error("Unknown society scenario office");
  const actors = [
    { id: "aelia", name: "Marcus Aelius Secundus", kind: "candidate", cohort: 3, legitimacy: 65, appeal: { people: 45, landowners: 70, priests: 50 } },
    { id: "fabia", name: "Quintus Fabius Primus", kind: "candidate", cohort: 3, legitimacy: 55, appeal: { people: 70, landowners: 35, priests: 55 } },
    { id: "junius", name: "Lucius Junius", kind: "candidate", cohort: 0, legitimacy: 45, appeal: { people: 80, landowners: 20, priests: 35 } },
    { id: "terentia", name: "Publius Terentius", kind: "elite", cohort: 3, legitimacy: 60, appeal: { people: 30, landowners: 85, priests: 60 } },
    { id: "valeria", name: "Valeria Sacra", kind: "priest", cohort: 2, legitimacy: 70, appeal: { people: 50, landowners: 55, priests: 90 } },
    { id: "marcius", name: "Gaius Marcius", kind: "sanctuary", cohort: 1, legitimacy: 55, appeal: { people: 65, landowners: 40, priests: 75 } }
  ].map((a) => ({ ...a, platform: null, group: "g" + a.cohort, patronage: { people: 0, landowners: 0, priests: 0 }, memories: [], eligible: true }));
  const houses = townOf(w.options?.scenario)?.houses;
  if (houses) ["fabia", "junius", "terentia"].forEach((id2, i) => {
    actors.find((a) => a.id === id2).name = houses[i][0];
  });
  const groups = w.cohorts.map((c3) => ({ id: "g" + c3.id, cohort: c3.id, name: c3.name, count: c3.count, wealth: c3.wealth, debt: c3.debt, inventory: c3.inventory, food: c3.food, health: c3.health, tenure: c3.id === 1 ? "tenant" : w.estates.some((e) => e.owner === c3.id) ? "owner" : "landless", networks: ["domestic", c3.id === 2 ? "association" : "civic"], patron: null }));
  const s = {
    version: 1,
    player: "aelia",
    primaryOffice: primary,
    lastDay: w.day,
    nextGroup: 4,
    nextMemory: 0,
    actors,
    groups,
    offices: defs.map((d) => ({ ...d, holder: d.id === primary ? "aelia" : d.id === "priest" ? "valeria" : "terentia", termStart: w.day, nextElection: w.day + termOf(w, d, w.day) })),
    aggregate: clone(w.cohorts.map((c3) => Object.fromEntries(["id", ...EXTENSIVE, "food", "health"].map((k) => [k, c3[k]])))),
    memories: [],
    elections: [],
    loans: [],
    nextLoan: 0,
    tenures: w.estates.map((e) => ({ estate: e.id, owner: "g" + e.owner, tenant: null, rent: 0, arrears: 0, expires: 0, nextRent: 0 })),
    disputes: [],
    nextDispute: 0,
    observations: initialObservations(w),
    nextObservation: w.neighbors.length,
    enquiries: [],
    nextEnquiry: 0,
    relations: (w.neighbors ?? []).map((n) => ({ neighbor: n.id, trust: n.trust, commerce: 50, ritual: 40, boundary: 50, memories: [] })),
    religion: createReligion(groups, w.day),
    dailyLaborDelta: 0,
    ledger: { charity: 0, ritualFood: 0, ritualMoney: 0, visitorGrain: 0, visitorMoney: 0, rent: 0, purchases: 0, interest: 0, fees: 0 }
  };
  const previous = w.society;
  w.society = s;
  authority(w);
  if (previous !== void 0) w.society = previous;
  else delete w.society;
  return s;
}
function allocate(total, weights) {
  if (!integer3(total)) throw new Error("Invalid allocation");
  const divisor = weights.reduce((a, b) => a + b, 0) || weights.length;
  const ws = weights.some((x) => x > 0) ? weights : weights.map(() => 1);
  const shares = ws.map((n) => Number(BigInt(total) * BigInt(n) / BigInt(divisor)));
  let left = total - shares.reduce((a, b) => a + b, 0);
  const order2 = ws.map((n, i) => ({ i, remainder: BigInt(total) * BigInt(n) % BigInt(divisor) })).sort((a, b) => a.remainder === b.remainder ? a.i - b.i : a.remainder > b.remainder ? -1 : 1);
  for (let i = 0; i < left; i++) shares[order2[i].i]++;
  return shares;
}
function tally(w, c3) {
  const gs = w.society.groups.filter((g) => g.cohort === c3.id), out = Object.fromEntries(EXTENSIVE.map((k) => [k, sum(gs, k)]));
  for (const k of ["food", "health"]) out[k] = out.count ? Math.floor(gs.reduce((n, g) => n + g[k] * g.count, 0) / out.count) : 0;
  return out;
}
function publishSociety(w) {
  for (const c3 of w.cohorts) Object.assign(c3, tally(w, c3));
  w.population = sum(w.cohorts, "count");
  w.society.aggregate = clone(w.cohorts.map((c3) => Object.fromEntries(["id", ...EXTENSIVE, "food", "health"].map((k) => [k, c3[k]]))));
}
function reconcileSociety(w) {
  const s = w.society;
  if (newContracts(w)) for (const g of s.groups) {
    if (!legalPopulations(w)) g.legalStatus ??= w.options.scenario === "sicily-agyrium" ? "resident" : "citizen";
    g.hungryMonths ??= 0;
  }
  for (const c3 of w.cohorts) {
    const gs = s.groups.filter((g) => g.cohort === c3.id), old = s.aggregate.find((x) => x.id === c3.id);
    if (!old || !gs.length) throw new Error("Missing society aggregate");
    for (const k of ["wealth", "debt", "inventory", "count"]) {
      const delta = c3[k] - old[k];
      if (!delta) continue;
      const shares = allocate(Math.abs(delta), gs.map((g) => delta < 0 ? g[k] : legalPopulations(w) && k === "debt" && g.legalCondition === "enslaved" ? 0 : g.count));
      for (let i = 0; i < gs.length; i++) gs[i][k] += delta < 0 ? -shares[i] : shares[i];
    }
    for (const k of ["food", "health"]) if (c3[k] !== old[k]) for (const g of gs) g[k] = clamp(g[k] + c3[k] - old[k], 0, 100);
  }
  publishSociety(w);
}
var reconcile = reconcileSociety;
function changeGroupWealth(w, id2, delta) {
  reconcileSociety(w);
  const g = group2(w, id2);
  if (!g || !Number.isSafeInteger(delta) || g.wealth + delta < 0) throw new Error("Invalid owner payment");
  g.wealth += delta;
  w.cohorts[g.cohort].wealth += delta;
  w.society.aggregate[g.cohort].wealth += delta;
}
function settled(w) {
  const s = w.society, held = powers(w);
  if (newContracts(w) && s.groups.some((g) => g.hungryMonths == null || !legalPopulations(w) && g.legalStatus == null)) return false;
  return w.population === sum(w.cohorts, "count") && ROOT_POWERS.every((cap) => w.authority[cap] === held[cap]) && w.cohorts.every((c3) => {
    const old = s.aggregate.find((x) => x.id === c3.id), now = tally(w, c3);
    return old && s.groups.some((g) => g.cohort === c3.id) && Object.keys(now).every((k) => c3[k] === now[k] && old[k] === now[k]);
  });
}
function projection(w) {
  if (settled(w)) return w;
  const p = { ...w, authority: clone(w.authority), cohorts: clone(w.cohorts), society: clone(w.society) };
  reconcile(p);
  authority(p);
  return p;
}
var tenure = (w, id2) => w.society.tenures.find((t) => t.estate === id2);
function splitTenantFamily(w, group3, name, count2) {
  const id2 = "g" + w.society.nextGroup;
  split(w, { group: group3, name, count: count2 });
  return id2;
}
function split(w, c3) {
  const g = group2(w, c3.group), child = { ...clone(g), id: "g" + w.society.nextGroup++, name: c3.name, count: c3.count };
  for (const k of ["wealth", "debt", "inventory"]) {
    child[k] = Number(BigInt(g[k]) * BigInt(c3.count) / BigInt(g.count));
    g[k] -= child[k];
  }
  if (newContracts(w)) {
    delete g.lastMarket;
    delete child.lastMarket;
  }
  g.count -= c3.count;
  w.society.groups.push(child);
  for (const network2 of w.society.religion.networks) if (network2.members.includes(g.id)) network2.members.push(child.id);
  memory(w, "groupSplit", g.name + " separates " + child.name, [g.id, child.id]);
}
function merge(w, c3) {
  const a = group2(w, c3.from), b = group2(w, c3.into), n = a.count + b.count;
  for (const k of ["food", "health"]) b[k] = n ? Math.floor((a[k] * a.count + b[k] * b.count) / n) : 0;
  if (newContracts(w)) {
    b.hungryMonths = n ? Math.ceil((a.hungryMonths * a.count + b.hungryMonths * b.count) / n) : 0;
    delete b.lastMarket;
  }
  for (const k of EXTENSIVE) b[k] += a[k];
  for (const t of w.society.tenures) {
    if (t.owner === a.id) t.owner = b.id;
    if (t.tenant === a.id) t.tenant = b.id;
  }
  for (const t of w.society.disputes) {
    if (t.claimant === a.id) t.claimant = b.id;
    if (t.respondent === a.id) t.respondent = b.id;
  }
  if (legalPopulations(w)) {
    for (const dependent of w.society.groups) if (dependent.controller === a.id) dependent.controller = b.id;
  }
  for (const a1 of w.society.actors) if (a1.group === a.id) a1.group = b.id;
  for (const loan of w.society.loans) {
    if (loan.lender === a.id) loan.lender = b.id;
    if (loan.borrower === a.id) loan.borrower = b.id;
  }
  for (const network2 of w.society.religion.networks) network2.members = [...new Set(network2.members.map((id2) => id2 === a.id ? b.id : id2))];
  w.society.groups = w.society.groups.filter((g) => g.id !== a.id);
  memory(w, "groupMerge", a.name + " joins " + b.name, [a.id, b.id]);
}
function advanceTenures(w, d, ctx) {
  for (const t of w.society.tenures) {
    if (!t.tenant || d < t.nextRent) continue;
    if (d > t.expires) {
      t.tenant = null;
      t.rent = 0;
      continue;
    }
    const tenant = group2(w, t.tenant), owner = group2(w, t.owner), paid = Math.min(tenant.wealth, t.rent), unpaid = t.rent - paid;
    tenant.wealth -= paid;
    owner.wealth += paid;
    w.society.ledger.rent += paid;
    tenant.debt += unpaid;
    t.arrears += unpaid;
    t.nextRent += 30;
    recordTenant(w, t, "rent", paid, unpaid);
    if (t.arrears >= t.rent * 3 && !w.society.disputes.some((x) => x.estate === t.estate && x.status === "open")) {
      const dispute = { id: "dispute-" + w.society.nextDispute++, kind: "rent", estate: t.estate, claimant: t.owner, respondent: t.tenant, amount: t.arrears, status: "open", day: d };
      w.society.disputes.push(dispute);
      memory(w, "institutionConflict", "Owner seeks eviction; tenants invoke customary tenure.", [t.owner, t.tenant]);
      report(ctx, "politics", "A tenure dispute", tenant.name + " cannot meet the agreed rent. An adjudication can protect tenure or enforce title.", "significant");
    }
  }
}
function officeEligible(w, a) {
  if (republicanGovernance(w)) return governanceOfficeEligible(w, a);
  if (legalPopulations(w)) return !!a && !!populationRights(w, group2(w, a.group))?.office;
  if (!newContracts(w)) return true;
  const status = group2(w, a.group)?.legalStatus ?? (w.options.scenario === "sicily-agyrium" ? "resident" : "citizen");
  return w.options.scenario === "sicily-agyrium" ? status === "resident" || status === "citizen" : status === "citizen";
}
var INCUMBENCY = 25;
var AUSPICE_DAYS = 3;
var AUSPICE_SIGNS = Object.freeze(["thunder was heard", "lightning was seen in a clear sky", "the sacred chickens would not feed", "a man fell in a fit among the voters"]);
var auspiceRisk = (w) => w.settlement?.realm ? 20 - (w.day - w.society.religion.lastRitual <= 90 ? 10 : 0) - (w.settlement.realm.dedications.some((d) => d.god === "jupiter") ? 6 : 0) : 0;
var auspicesForbid = (w, office, d) => d < office.nextElection + AUSPICE_DAYS && keyedRandom(w.seed, "auspices", office.id, d) % 100 < auspiceRisk(w);
function postpone(w, office, d, ctx) {
  const sign = AUSPICE_SIGNS[keyedRandom(w.seed, "auspice-sign", office.id, d) % AUSPICE_SIGNS.length];
  memory(w, "auspices", office.name + ": vote put off, " + sign, [office.holder]);
  report(ctx, "religion", "The auspices forbid the vote", `At dawn the augur announced that ${sign}. The comitia for ${office.name} are put off to another day.`, "significant");
}
var termOf = (w, office, day) => office.termDays === 360 && w.settlement?.realm ? civilYearDays(day, w.startYearBCE) : office.termDays;
function election(w, office, ctx) {
  const s = w.society, h = office.id === s.primaryOffice ? w.settlement?.realm?.house : null, runner = h ? houseRunner(w) : null;
  const candidates = s.actors.filter((a) => a.eligible && officeEligible(w, a) && (office.id === "priest" ? a.kind === "priest" || a.kind === "sanctuary" : a.kind === "candidate" || a.kind === "elite") && (a.cohort === 3 || a.legitimacy >= 40) && (!h || (a.id === s.player ? !!runner : !houseAllied(w, a.id))));
  const ballots = candidates.map((a) => {
    let votes = 0;
    const factions = {};
    for (const f of w.factions) {
      const preference = (a.appeal[f.id] ?? 40) + Math.floor((a.patronage[f.id] ?? 0) / 2) + Math.floor(a.legitimacy / 3) + (a.id === s.player ? Math.floor((f.support - 50) / 2) : 0);
      let weight = f.id === "landowners" ? 3 : f.id === "people" ? 4 : 2;
      if (legalPopulations(w)) {
        const gs = s.groups.filter((g) => f.id === "landowners" ? g.cohort === 3 : f.id === "people" ? g.cohort < 2 : g.cohort === 2);
        const all = sum(gs, "count"), enfranchised = sum(gs.filter((g) => populationRights(w, g).ballot), "count");
        weight = all ? Math.floor(weight * 100 * enfranchised / all) : 0;
      }
      factions[f.id] = legalPopulations(w) ? Math.floor(Math.max(0, preference) * weight / 100) : Math.max(0, preference) * weight;
      votes += factions[f.id];
    }
    const own = h && a.id === s.player;
    votes += (w.settlement && a.id === office.holder && !(own && runner.id === h.last) ? INCUMBENCY : 0) + (own ? standing(h, runner) : 0) + (h ? houseVotes(w, a.id) : 0) + keyedRandom(w.seed, "election", office.id, office.nextElection, a.id) % 31;
    return { actor: a.id, votes, factions };
  }).sort((a, b) => b.votes - a.votes || a.actor.localeCompare(b.actor));
  if (ballots.length) {
    const old = office.holder, served = sitsIn(w, office, s.player);
    office.holder = ballots[0].actor;
    s.elections.push({ day: office.nextElection, office: office.id, winner: office.holder, ballots });
    if (s.elections.length > 40) s.elections.shift();
    if (h) houseElection(w, office, served, runner, ctx);
    memory(w, "election", office.name + ": " + old + " \u2192 " + office.holder, [old, office.holder]);
    report(ctx, "politics", "Office transferred", actor(w, office.holder).name + " holds " + office.name + (h ? "; the runner-up at the poll sits beside him as colleague." : "; civic powers follow the holder."), "significant");
  }
  office.termStart = office.nextElection;
  office.nextElection += termOf(w, office, office.termStart);
  authority(w);
}
function advanceSociety(w, ctx = {}) {
  const s = w.society;
  if (!s) return;
  if (!integer3(w.day, s.lastDay, 1e9)) throw new Error("Society clock cannot move backward");
  reconcile(w);
  const target = w.day;
  try {
    for (let d = s.lastDay + 1; d <= target; d++) {
      w.day = d;
      advanceTenures(w, d, ctx);
      advanceCredit(w, d, ctx, memory);
      advanceReligion(w, d, ctx, memory);
      advanceInformation(w, d, ctx, memory);
      for (const office of s.offices) if (d >= office.nextElection && comitial(w, d)) {
        if (auspicesForbid(w, office, d)) postpone(w, office, d, ctx);
        else election(w, office, ctx);
      }
    }
  } finally {
    w.day = target;
  }
  function trimDisputes() {
    while (s.disputes.length > 256) {
      const i = s.disputes.findIndex((d) => d.status !== "open");
      if (i < 0) throw new Error("Too many simultaneous society disputes");
      s.disputes.splice(i, 1);
    }
  }
  s.lastDay = w.day;
  trimDisputes();
  publishSociety(w);
  authority(w);
  refreshSociety(w, ctx);
}
var FIELDS = {
  "society.platform": ["candidate", "policy"],
  "society.patronage": ["candidate", "faction", "amount"],
  "society.credit": ["lender", "borrower", "amount", "interest", "estate"],
  "society.repay": ["loan", "amount"],
  "society.enquire": ["neighbor", "source", "subject"],
  "society.negotiate": ["neighbor", "policy", "amount"],
  "society.charity": ["source", "group", "quantity"],
  "society.ritual": ["network", "source"],
  "society.calendar": ["network", "enabled", "source"],
  "society.split": ["group", "count", "name"],
  "society.merge": ["from", "into"],
  "society.landSale": ["estate", "buyer", "offer"],
  "society.purchaseLand": ["tile", "offer"],
  "society.lease": ["estate", "tenant", "rent", "days"],
  "society.resolveDispute": ["dispute", "choice"]
};
function shape(c3) {
  if (!c3 || typeof c3 !== "object" || Array.isArray(c3) || ![Object.prototype, null].includes(Object.getPrototypeOf(c3)) || Object.getOwnPropertySymbols(c3).length) return false;
  const ds = Object.getOwnPropertyDescriptors(c3);
  if (Object.values(ds).some((d) => d.get || d.set || !d.enumerable) || !Object.hasOwn(ds, "type") || typeof ds.type.value !== "string" || !Object.hasOwn(FIELDS, ds.type.value)) return false;
  if (Object.values(ds).some((d) => !["string", "number", "boolean"].includes(typeof d.value) || typeof d.value === "number" && !Number.isSafeInteger(d.value))) return false;
  const fields2 = FIELDS[c3.type];
  return Object.keys(c3).length === fields2.length + 1 && Object.keys(c3).every((k) => k === "type" || fields2.includes(k)) && fields2.every((k) => Object.hasOwn(c3, k));
}
function validateSocietyCommand(w, c3, ctx = {}) {
  if (!shape(c3)) return failure("MALFORMED", "Unexpected society command shape.");
  if (!w.society) return failure("UNAVAILABLE", "No society state.");
  if (c3.type === "society.split" && serviceGroupLocked(w, c3.group) || c3.type === "society.merge" && (serviceGroupLocked(w, c3.from) || serviceGroupLocked(w, c3.into))) return failure("SERVICE", "Household records with an absent service contingent remain together until its registered return.");
  w = projection(w);
  if (legalPopulations(w)) {
    const ids = c3.type === "society.landSale" ? [c3.buyer, w.society.tenures.find((t) => t.estate === c3.estate)?.owner] : c3.type === "society.lease" ? [c3.tenant] : c3.type === "society.credit" ? [c3.lender, c3.borrower] : [];
    if (ids.some((id2) => group2(w, id2) && !populationRights(w, group2(w, id2)).contract)) return failure("LEGAL_CONDITION", "Enslaved people cannot independently hold title, lease land or enter credit contracts. Relief remains available.");
    if (c3.type === "society.patronage" && !officeEligible(w, actor(w, c3.candidate))) return failure("ELIGIBILITY", "This household cannot sponsor a candidate excluded from office.");
  }
  if (c3.type === "society.split") {
    const g = group2(w, c3.group);
    if (!g || !integer3(c3.count, 1, g.count - 1) || typeof c3.name !== "string" || !c3.name.trim() || c3.name.length > 80 || w.society.groups.length >= 128) return failure("GROUP", "Choose a proper subset of a group and a bounded name.");
    if (w.society.loans.some((l) => l.status !== "paid" && (l.borrower === g.id || l.lender === g.id)) || w.society.tenures.some((t) => t.tenant === g.id && t.arrears > 0)) return failure("CREDIT", "Contractual claims must be settled before this group can divide.");
    return { ok: true };
  }
  if (c3.type === "society.merge") {
    const a = group2(w, c3.from), b = group2(w, c3.into);
    if (!a || !b || a === b || a.cohort !== b.cohort || a.tenure !== b.tenure || newContracts(w) && a.legalStatus !== b.legalStatus || legalPopulations(w) && (a.legalCondition !== b.legalCondition || a.citizenship !== b.citizenship || a.controller !== b.controller) || a.patron !== b.patron || a.networks.join("|") !== b.networks.join("|")) return failure("GROUP", "Only compatible groups of the same stratum can merge.");
    if (w.society.loans.some((l) => l.borrower === a.id && l.lender === b.id || l.borrower === b.id && l.lender === a.id)) return failure("CREDIT", "A merger cannot erase a creditor\u2013debtor relationship.");
    if (w.society.tenures.some((t) => t.owner === a.id && t.tenant === b.id || t.owner === b.id && t.tenant === a.id)) return failure("GROUP", "Merge cannot erase a lease between these groups.");
    if (w.society.disputes.some((d) => d.claimant === a.id && d.respondent === b.id || d.claimant === b.id && d.respondent === a.id)) return failure("GROUP", "A merger cannot erase a dispute recorded between these groups.");
    return { ok: true };
  }
  if (c3.type === "society.landSale") {
    const t = tenure(w, c3.estate), buyer = group2(w, c3.buyer), e = w.estates.find((e2) => e2.id === c3.estate);
    if (!integer3(c3.estate) || !t || !buyer || buyer.id === t.owner || !integer3(c3.offer, 1) || !e) return failure("PROPERTY", "Choose a real seller, buyer and whole price.");
    if (t.tenant === buyer.id) return failure("TENURE", "The current tenant cannot acquire this title while its lease remains registered; settle the lease and its claims first.");
    const seller = group2(w, t.owner), minimum = Math.max(20, e.area * 12 + Math.floor(e.grain / 20) - Math.min(e.area * 6, Math.floor(seller.debt / 10)));
    if (c3.offer < minimum) return failure("CONSENT", "The owner refuses this price.");
    if (w.society.loans.some((l) => l.estate === c3.estate && l.status === "active")) return failure("CREDIT", "Pledged land cannot be sold out of creditor reach.");
    if (buyer.wealth < c3.offer) return failure("FUNDS", "The private buyer cannot afford the negotiated price.");
    if (w.society.disputes.some((d) => d.estate === e.id && d.status === "open")) return failure("DISPUTE", "Resolve the title dispute first.");
    return { ok: true };
  }
  if (c3.type === "society.purchaseLand") {
    const t = integer3(c3.tile) ? w.map.tiles[c3.tile] : void 0;
    if (!w.authority.spend || !w.authority.construct) return failure("AUTHORITY", "Public land acquisition needs spending and works powers.");
    if (!integer3(c3.tile) || !t || t.owner !== "private" || t.building || t.terrain !== "grass" || t.estateId !== void 0 || !integer3(c3.offer, 120)) return failure("OWNERSHIP", "Only a consenting vacant private urban parcel is offered; sacred ground is excluded.");
    return w.treasury < c3.offer ? failure("FUNDS", "The treasury cannot meet the offer.") : { ok: true };
  }
  if (c3.type === "society.lease") {
    const t = tenure(w, c3.estate), g = group2(w, c3.tenant);
    if (!legalPower(w, "lease")) return failure("AUTHORITY", "Your office cannot register leases.");
    if (!integer3(c3.estate) || !t || !g || t.owner === g.id || t.tenant || !integer3(c3.rent, 1, 1e4) || !integer3(c3.days, 30, 3600) || c3.days % 30) return failure("TENURE", "Choose an available estate and a whole-month lease.");
    const e = w.estates.find((e2) => e2.id === t.estate);
    if (w.society.loans.some((l) => l.estate === c3.estate && l.status === "active")) return failure("CREDIT", "The creditor must release pledged land before a lease can encumber it.");
    if (c3.rent < e.area || c3.rent > g.count * 2 + Math.floor(g.wealth / 12)) return failure("CONSENT", "Rent must satisfy both the owner and tenant budget.");
    return { ok: true };
  }
  if (c3.type === "society.resolveDispute") {
    if (!legalPower(w, "adjudicate")) return failure("AUTHORITY", "Your office cannot adjudicate private tenure.");
    const d = w.society.disputes.find((d2) => d2.id === c3.dispute && d2.status === "open");
    if (!d || (d.kind === "debt" ? !["mediate", "foreclose"].includes(c3.choice) : !["mediate", "evict"].includes(c3.choice))) return failure("DISPUTE", "Choose an open dispute and a lawful remedy.");
    if (d.kind === "debt") {
      const loan = w.society.loans.find((l) => l.id === d.loan);
      if (!loan || loan.status !== "active" || loan.principal <= 0 || group2(w, loan.borrower).debt <= 0) return failure("CREDIT", "No enforceable pledged claim remains.");
      if (c3.choice === "foreclose" && tenure(w, loan.estate).tenant === loan.lender) return failure("TENURE", "Foreclosure cannot make the creditor its own tenant; settle the lease and its claims first.");
    }
    return { ok: true };
  }
  if (c3.type === "society.platform") {
    if (!officeEligible(w, actor(w, w.society.player))) return failure("ELIGIBILITY", "Legal status excludes this household from candidacy in this scenario.");
    if (c3.candidate !== w.society.player || !["tenants", "owners", "civic"].includes(c3.policy)) return failure("ELIGIBILITY", "Only your candidate can adopt a recognized platform.");
    if (actor(w, c3.candidate).platform === c3.policy) return failure("POLICY", "That platform is already adopted.");
    return { ok: true };
  }
  if (["society.credit", "society.repay", "society.patronage"].includes(c3.type)) return validateCredit(w, c3);
  if (["society.enquire", "society.negotiate"].includes(c3.type)) return validateInformation(w, c3);
  if (["society.charity", "society.ritual", "society.calendar"].includes(c3.type)) return validateReligious(w, c3);
  return failure("UNAVAILABLE", "Unknown society command.");
}
function executeSocietyCommand(w, c3, ctx = {}) {
  const valid = validateSocietyCommand(w, c3, ctx);
  if (!valid.ok) return valid;
  reconcile(w);
  switch (c3.type) {
    case "society.credit":
    case "society.repay":
    case "society.patronage":
      executeCredit(w, c3, memory);
      break;
    case "society.enquire":
    case "society.negotiate":
      executeInformation(w, c3, ctx, memory);
      break;
    case "society.charity":
    case "society.ritual":
    case "society.calendar":
      executeReligious(w, c3, ctx, memory);
      break;
    case "society.split":
      split(w, c3);
      break;
    case "society.merge":
      merge(w, c3);
      break;
    case "society.landSale": {
      const t = tenure(w, c3.estate), buyer = group2(w, c3.buyer), seller = group2(w, t.owner);
      buyer.wealth -= c3.offer;
      seller.wealth += c3.offer;
      t.owner = buyer.id;
      w.estates.find((e) => e.id === c3.estate).owner = buyer.cohort;
      buyer.tenure = "owner";
      w.society.ledger.purchases += c3.offer;
      memory(w, "landSale", "Negotiated title transfer for " + c3.offer, [seller.id, buyer.id]);
      break;
    }
    case "society.purchaseLand": {
      w.treasury -= c3.offer;
      w.map.tiles[c3.tile].owner = "public";
      const seller = w.society.groups.find((g) => g.cohort === 3);
      seller.wealth += c3.offer;
      w.society.ledger.purchases += c3.offer;
      memory(w, "publicPurchase", "Public acquisition by consent, parcel " + c3.tile, [seller.id]);
      break;
    }
    case "society.lease": {
      const t = tenure(w, c3.estate);
      Object.assign(t, { tenant: c3.tenant, rent: c3.rent, arrears: 0, expires: w.day + c3.days, nextRent: w.day + 30 });
      group2(w, c3.tenant).tenure = "tenant";
      recordTenant(w, t, "lease", t.rent, 0);
      memory(w, "lease", "A registered private lease at " + c3.rent + " per month", [t.owner, t.tenant]);
      break;
    }
    case "society.resolveDispute": {
      const d = w.society.disputes.find((x) => x.id === c3.dispute), t = tenure(w, d.estate);
      if (d.kind === "debt") {
        resolveDebt(w, d, c3.choice, memory);
        break;
      }
      if (c3.choice === "mediate") {
        const debtor = group2(w, d.respondent), forgiven = Math.min(debtor.debt, t.arrears, Math.floor(t.arrears / 2));
        debtor.debt -= forgiven;
        t.arrears -= forgiven;
        t.rent = Math.max(1, Math.floor(t.rent * 3 / 4));
        d.status = "mediated";
        recordTenant(w, t, "mediation", forgiven, t.rent);
        w.factions.find((f) => f.id === "people").support = clamp(w.factions.find((f) => f.id === "people").support + 4, 0, 100);
        w.factions.find((f) => f.id === "landowners").support = clamp(w.factions.find((f) => f.id === "landowners").support - 4, 0, 100);
      } else {
        recordTenant(w, t, "eviction", t.arrears, 0);
        t.tenant = null;
        t.rent = 0;
        d.status = "evicted";
      }
      memory(w, "institutionConflict", "Adjudication " + c3.choice + " changes contractual rights.", [d.claimant, d.respondent]);
      break;
    }
  }
  if (c3.type === "society.platform") {
    const a = actor(w, c3.candidate), delta = PLATFORMS[c3.policy], previous = a.platform === null ? {} : PLATFORMS[a.platform];
    for (const f of Object.keys(delta)) a.appeal[f] = clamp(a.appeal[f] - (previous[f] ?? 0) + delta[f], 0, 100);
    if (a.platform !== null) a.legitimacy = Math.max(0, a.legitimacy - 2);
    a.platform = c3.policy;
    memory(w, "platform", a.name + " adopts " + c3.policy, [a.id]);
  }
  publishSociety(w);
  authority(w);
  refreshSociety(w, ctx);
  return { ok: true };
}
function validateSociety(w) {
  return validateSocietyState(w, officesFor(w));
}

// src/town-circuit.js
var CORE = /* @__PURE__ */ new Set(["housing", "forum", "temple", "market", "well", "granary", "smithy"]);
var DOCKS = /* @__PURE__ */ new Set(["landing", "harbor", "shipyard"]);
var RURAL = /* @__PURE__ */ new Set(["farm", "pasture", "quarry", "forester", "mine", "necropolis", "claypit", "saltworks"]);
var STEPS4 = [[0, -1], [-1, 0], [1, 0], [0, 1]];
var STEPS8 = [...STEPS4, [-1, -1], [1, -1], [-1, 1], [1, 1]];
var BOX2 = [-2, -1, 0, 1, 2].flatMap((dy) => [-2, -1, 0, 1, 2].map((dx) => [dx, dy])).filter(([dx, dy]) => dx || dy);
var built = (t) => t.building?.progress === 100;
var open = (t) => t.terrain !== "water" && t.terrain !== "field" && t.ground !== "marsh" && t.estateId === void 0 && !(t.building && RURAL.has(t.building.type));
var kind = (t) => built(t) && CORE.has(t.building.type) ? 1 : built(t) && DOCKS.has(t.building.type) ? 2 : open(t) ? 3 : 0;
var masks = /* @__PURE__ */ new WeakMap();
function townMask(map) {
  const { width: W, height: H, tiles } = map, kinds = new Uint8Array(W * H);
  let sig = 0;
  for (let i = 0; i < W * H; i++) {
    kinds[i] = kind(tiles[i]);
    sig = Math.imul(sig ^ kinds[i], 16777619) + i | 0;
  }
  const cached = masks.get(map);
  if (cached?.sig === sig) return cached.mask;
  const mask = new Uint8Array(W * H), near3 = (i, steps, f) => {
    const x = i % W, y = (i - x) / W;
    for (const [dx, dy] of steps) {
      const u = x + dx, v = y + dy;
      if (u >= 0 && v >= 0 && u < W && v < H) f(v * W + u);
    }
  };
  const forum = tiles.findIndex((t) => built(t) && t.building.type === "forum");
  if (forum >= 0 && kinds.filter((k) => k === 1).length >= 3) {
    const grown = new Uint8Array(W * H);
    kinds.forEach((k, i) => {
      if (k === 1) {
        grown[i] = 1;
        near3(i, STEPS8, (j) => {
          if (kinds[j] >= 2) grown[j] = 1;
        });
      }
    });
    const stack = [forum];
    mask[forum] = 1;
    while (stack.length) near3(stack.pop(), STEPS8, (j) => {
      if (grown[j] && !mask[j]) {
        mask[j] = 1;
        stack.push(j);
      }
    });
    const wide = Uint8Array.from(mask);
    mask.forEach((m, i) => {
      if (m) near3(i, BOX2, (j) => {
        if (kinds[j] >= 2) wide[j] = 1;
      });
    });
    wide.forEach((m, i) => {
      if (m && !mask[i]) {
        let shut = true;
        near3(i, BOX2, (j) => {
          if (!wide[j] && tiles[j].terrain !== "water") shut = false;
        });
        if (shut) mask[i] = 1;
      }
    });
    kinds.forEach((k, i) => {
      if (k !== 2 || mask[i]) return;
      const from = /* @__PURE__ */ new Map([[i, -1]]), queue = [[i, 0]];
      for (let q = 0; q < queue.length; q++) {
        const [at2, d] = queue[q];
        if (mask[at2]) {
          for (let p = from.get(at2); p >= 0; p = from.get(p)) {
            mask[p] = 1;
            near3(p, STEPS4, (j) => {
              if (kinds[j] >= 2) mask[j] = 1;
            });
          }
          break;
        }
        if (d < 6) near3(at2, STEPS4, (j) => {
          if (!from.has(j) && (mask[j] || kinds[j] >= 2)) {
            from.set(j, at2);
            queue.push([j, d + 1]);
          }
        });
      }
    });
    const outside = new Uint8Array(W * H), edge = [];
    for (let i = 0; i < W * H; i++) {
      const x = i % W, y = (i - x) / W;
      if (!mask[i] && (x === 0 || y === 0 || x === W - 1 || y === H - 1)) {
        outside[i] = 1;
        edge.push(i);
      }
    }
    while (edge.length) near3(edge.pop(), STEPS4, (j) => {
      if (!mask[j] && !outside[j]) {
        outside[j] = 1;
        edge.push(j);
      }
    });
    for (let i = 0; i < W * H; i++) if (!outside[i]) mask[i] = 1;
  }
  masks.set(map, { sig, mask });
  return mask;
}
function insideCircuit(map, t, margin = 0) {
  const mask = townMask(map);
  for (let y = Math.max(0, t.y - margin); y <= Math.min(map.height - 1, t.y + margin); y++) for (let x = Math.max(0, t.x - margin); x <= Math.min(map.width - 1, t.x + margin); x++) if (mask[y * map.width + x]) return true;
  return false;
}

// src/settlement-geography.js
var near4 = (map, t) => [[0, -1], [-1, 0], [1, 0], [0, 1]].map(([dx, dy]) => map.tiles[(t.y + dy) * map.width + t.x + dx]).filter((n) => n && Math.abs(n.x - t.x) + Math.abs(n.y - t.y) === 1);
var at = (map, x, y) => x >= 0 && y >= 0 && x < map.width && y < map.height ? map.tiles[y * map.width + x] : null;
function distances(map, test, cap) {
  const d = new Uint8Array(map.tiles.length).fill(cap), queue = [];
  for (const t of map.tiles) if (test(t)) {
    d[t.id] = 0;
    queue.push(t);
  }
  for (let i = 0; i < queue.length; i++) {
    const t = queue[i];
    if (d[t.id] >= cap) continue;
    for (const n of near4(map, t)) if (d[n.id] > d[t.id] + 1) {
      d[n.id] = d[t.id] + 1;
      queue.push(n);
    }
  }
  return d;
}
function prepareGround(w) {
  const map = w.map, water = (t) => t.terrain === "water";
  const fromWater = distances(map, water, 12), intoHill = distances(map, (t) => t.terrain !== "hill", 6);
  for (const t of map.tiles) t.elevation = water(t) ? 0 : t.terrain === "hill" ? Math.min(9, 4 + intoHill[t.id]) : Math.min(5, (fromWater[t.id] >> 1) + (t.terrain === "forest" ? 1 : 0));
  const open3 = (t) => {
    let n = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const o = at(map, t.x + dx, t.y + dy);
      n += !o || o.terrain === "water" ? 1 : 0;
    }
    return n >= 20;
  };
  const seed = map.tiles.filter((t) => water(t) && open3(t)), body = /* @__PURE__ */ new Set(), queue = [];
  for (const t of seed) if (t.x === 0 || t.y === 0 || t.x === map.width - 1 || t.y === map.height - 1) {
    body.add(t.id);
    queue.push(t);
  }
  for (let i = 0; i < queue.length; i++) for (const n of near4(map, queue[i])) if (water(n) && open3(n) && !body.has(n.id)) {
    body.add(n.id);
    queue.push(n);
  }
  for (let step2 = 0; step2 < 2; step2++) for (const id2 of [...body]) for (const n of near4(map, map.tiles[id2])) if (water(n)) body.add(n.id);
  for (const id2 of body) map.tiles[id2].ground = "sea";
  const sea = distances(map, (t) => t.ground === "sea", 3), broad = distances(map, (t) => water(t) && open3(t), 3);
  const forum = map.tiles.find((t) => t.building?.type === "forum"), urban2 = (t) => forum && Math.max(Math.abs(t.x - forum.x), Math.abs(t.y - forum.y)) < 12;
  let marsh = 0;
  for (const t of map.tiles) {
    if (water(t) || t.building || t.road || t.estateId !== void 0) continue;
    if (t.owner === "public" && t.terrain === "grass" && t.elevation <= 1 && !urban2(t) && marsh < 160 && roll(w, "marsh", t.id, 100) < (broad[t.id] <= 2 ? 55 : 25)) {
      t.ground = "marsh";
      marsh++;
    } else if (sea[t.id] === 1) t.ground = "shore";
  }
}
function groundIssue(w, d, t) {
  if (t.ground === "marsh") return "This parcel is marsh. Drain it first.";
  if (d.visual === "saltworks" && !near4(w.map, t).some((n) => n.ground === "sea")) return "Salt pans need the open sea beside them.";
  if (d.role === "necropolis" && insideCircuit(w.map, t, 3)) return "Romans buried their dead outside the town: choose ground beyond the walls.";
  return null;
}
function footprint(w, d, t) {
  if ((d.footprint ?? 1) === 1) return [t];
  const cells = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([dx, dy]) => at(w.map, t.x + dx, t.y + dy));
  return cells.every(Boolean) ? cells : null;
}
function footprintIssue(w, d, t) {
  const cells = footprint(w, d, t);
  if (!cells) return "There is no room for this large work here.";
  for (const c3 of cells.slice(1)) if (c3.owner !== "public" || c3.terrain === "water" || c3.building || c3.road || c3.ground === "marsh") return "This large work needs 2\xD72 open public parcels.";
  return null;
}
var FEVER_COUNTRY = Object.freeze({ ostia: 2, ...Object.fromEntries(Object.values(TOWNS).filter((t) => t.fever).map((t) => [t.place, t.fever])) });
function groundMonth(w, ctx, publishHealth2, homes, damage) {
  const map = w.map, doy = (w.day - 1 + 360) % 360 + 1;
  if (doy >= 181 && doy <= 300 && homes.length) {
    const marsh = map.tiles.filter((t) => t.ground === "marsh"), low = homes.filter((h) => h.elevation < 5);
    const sick = low.filter((h) => marsh.some((m) => Math.max(Math.abs(m.x - h.x), Math.abs(m.y - h.y)) <= 3)).length;
    const country = FEVER_COUNTRY[w.geography?.placeId] ?? 0, peak = doy >= 240 && doy <= 270 ? 2 : 1;
    const loss = (Math.ceil(3 * sick / homes.length) + Math.ceil(country * low.length / homes.length)) * peak;
    if (loss) {
      publishHealth2(-loss);
      if (doy === 240) ctx.report?.("population", "Late-summer fever", `${sick ? `${sick} household${sick > 1 ? "s" : ""} near the marsh fall ill` : "The fever comes in from the marshes around the town"}${country && low.length ? `, and the low-lying quarters suffer as every year here` : ""}. Drain the marsh and build on higher ground.`, "significant");
    }
  }
  if (w.weather === "storm" || w.weather === "rain") {
    let flooded = 0;
    for (const t of map.tiles) {
      const b = t.building;
      if (!b || b.type === "annex" || t.elevation > 1 || !near4(map, t).some((n) => n.terrain === "water")) continue;
      if (roll(w, "flood", w.day * 4096 + t.id, 100) >= (w.weather === "storm" ? 40 : 15)) continue;
      b.condition = Math.max(0, b.condition - 6);
      flooded++;
      damage(t);
    }
    if (flooded && doy % 90 === 0) ctx.report?.("environment", "Low ground floods", `High water damaged ${flooded} building${flooded > 1 ? "s" : ""} on the riverbank and shore.`, "significant");
  }
}
function validateGround(w, requireState4, int6) {
  const roles = w.content.buildings;
  for (const t of w.map.tiles) {
    requireState4(int6(t.elevation, 0, 9) && (!Object.hasOwn(t, "ground") || ["sea", "marsh", "shore"].includes(t.ground)), "parcel ground");
    requireState4(t.ground !== "sea" || t.terrain === "water", "sea on dry land");
    requireState4(t.ground !== "marsh" || t.terrain !== "water" && !t.building, "built marsh");
    const b = t.building;
    if (b?.type === "annex") {
      const main2 = w.map.tiles[b.of], d = roles[main2?.building?.type];
      requireState4(int6(b.of, 0, w.map.tiles.length - 1) && d?.footprint === 2 && main2.x <= t.x && t.x <= main2.x + 1 && main2.y <= t.y && t.y <= main2.y + 1 && main2.id !== t.id && t.owner === main2.owner, "annex parcel");
    } else requireState4(!b || !Object.hasOwn(b, "of"), "annex reference");
    if (b && roles[b.type]?.footprint === 2) for (const c3 of footprint(w, roles[b.type], t).slice(1)) requireState4(c3.building?.type === "annex" && c3.building.of === t.id, "large work footprint");
  }
}

// src/settlement-world.js
var YEAR4 = 360;
var yearOf2 = (w) => w.startYearBCE - Math.floor(w.day / YEAR4);
var towns = (test) => Object.keys(TOWNS).filter((id2) => test(TOWNS[id2]));
var ITALY = ["colony", "harbor", "wartime-218", "generated-colony", ...towns((t) => t.italy)];
var LATIN = towns((t) => t.profile === "latin-colony");
var COASTAL = ["colony", "harbor", "wartime-218", "generated-colony", ...towns((t) => t.coastal)];
var HOME = { colony: "Ostia", harbor: "Ostia", "wartime-218": "Ostia", "sicily-agyrium": "Agyrium", ...Object.fromEntries(Object.entries(TOWNS).map(([id2, t]) => [id2, t.town])) };
var DIFFICULTIES = Object.freeze({
  easy: { label: "Gentle", troubles: 7, threats: 40, epidemic: 60, treasury: 1e3, severity: -1 },
  normal: { label: "Standard", troubles: 5, threats: 24, epidemic: 40, treasury: 0, severity: 0 },
  hard: { label: "Harsh", troubles: 3, threats: 14, epidemic: 24, treasury: -400, severity: 1 }
});
var INFORMATION = Object.freeze(["full", "strict"]);
var difficultyOf = (w) => DIFFICULTIES[w.options.difficulty ?? "normal"];
function validateWorldOptions(o, level) {
  for (const [key, ok] of [["difficulty", (v) => Object.hasOwn(DIFFICULTIES, v)], ["information", (v) => INFORMATION.includes(v)]]) {
    if (!Object.hasOwn(o, key)) continue;
    if (level < 4) throw new Error(`The ${key} option needs Towns & trades v4`);
    if (!ok(o[key])) throw new Error(`Unknown ${key}`);
  }
}
var c = (id2, label, description, o = {}) => ({ id: id2, label, description, ...o });
var THREAT_NAMES = { brigands: "Brigands in the hills", pirates: "Pirate ships off the coast", foragers: "Enemy foragers on the roads", raiders: "War bands on the border" };
var tributeOf = (t) => 100 + t.strength * 3;
var raidersOf = (w, t) => peopleDef(w, w.settlement.realm?.peoples.find((p) => peopleDef(w, p.id).from === t.from)?.id ?? 0)?.name ?? "hill peoples";
var threat = (w) => w.settlement.world.threats[0];
var WORLD_PETITIONS = Object.freeze({
  threat: { title: (w) => THREAT_NAMES[threat(w).kind], text: (w) => {
    const t = threat(w);
    return `Scouts report ${t.kind === "pirates" ? "pirate ships" : t.kind === "brigands" ? "an armed band" : t.kind === "raiders" ? `a war band of the ${raidersOf(w, t)}` : "enemy foragers"} ${t.from === "sea" ? "at sea" : `near ${w.neighbors[t.from].name}`}, perhaps ${t.strength} strong, making for ${targetOf(w, t)}. They may strike within ${t.arrives - w.day} days.`;
  }, choices: [
    c("muster", "Muster the militia \xB7 60 grain", "Citizens stand guard where the band strikes; at the town towers and barracks stand with them.", { cost: { grain: 60, ledger: "rations" }, effect: (w) => {
      threat(w).prepared = "muster";
    } }),
    c("shelter", "Bring the country inside", "Families, herds and seed corn crowd into the town until the danger passes. If the enemy comes, a quarter as much is lost. The owners resent the idle fields.", {
      support: [0, -3, 0],
      issue: (w) => threat(w).from === "sea" ? { ok: false, code: "SEA", message: "Pirates come for ships and captives. Muster or pay." } : null,
      effect: (w) => {
        threat(w).prepared = "shelter";
      }
    }),
    c("allies", "Send to a friendly town for men", "A neighbouring town that trusts yours (60 or more) sends a company to stand beside your own: defence +20. You will owe them the same when they ask.", {
      issue: (w) => friend(w) ? null : { ok: false, code: "FRIENDS", message: "No neighbouring town trusts yours enough (60) to send men." },
      effect: (w) => {
        const r = friend(w);
        threat(w).prepared = "allies";
        r.dependence = clamp(r.dependence + 10, 0, 100);
      }
    }),
    c("tribute", "Buy them off", "Pay to be left alone. Cheap safety now; it marks the town as easy prey.", { tribute: true, effect: (w) => {
      const t = threat(w);
      w.treasury -= tributeOf(t);
      t.prepared = "tribute";
    } })
  ] },
  pestilence: { title: () => "Pestilence in the town", text: (w) => w.settlement.world.epidemic?.source ? `Sickness spreads through town and country, as the annals record (${w.settlement.world.epidemic.source}).` : "Fever spreads from house to house in the crowded quarters.", choices: [
    c("supplicatio", "Prayers and a feast for the gods \xB7 100 coins", "A supplicatio and lectisternium: the priests lead the town in prayer. The sickness eases a little.", { cost: { coins: 100 }, support: [0, 0, 6], effect: (w) => {
      const e = w.settlement.world.epidemic;
      if (e) e.severity = Math.max(1, e.severity - 1);
    } }),
    c("isolate", "Close the market and keep apart", "Fewer gatherings, a shorter outbreak. Traders and labourers lose income.", { support: [-4, 0, 0], effect: (w) => {
      const e = w.settlement.world.epidemic;
      if (e) e.until = Math.max(w.day + 30, e.until - 30);
      w.cohorts[0].wealth -= Math.floor(w.cohorts[0].wealth / 20);
    } })
  ] },
  prodigy: { title: () => "Etna erupts", text: () => "Fire and ash pour from Etna, darkening the sky over the island (Vergil, Georgics 1.471\u2013473, for the eruption of 44 BCE). Ash lies on the fields; the people ask what it portends.", choices: [
    c("expiate", "Expiate the prodigy \xB7 120 coins", "Sacrifices and processions calm the town.", { cost: { coins: 120 }, support: [1, 0, 5] }),
    c("ignore", "Carry on", "The priests and the frightened protest.", { support: [-2, 0, -5] })
  ] },
  murrain: { title: () => "Murrain among the herds", text: () => "A disease is killing cattle and sheep (Cato, On Agriculture 5, 73, on caring for sick oxen). Herdsmen ask for help to keep the sick apart.", choices: [
    c("isolate", "Pay herdsmen to isolate the sick \xB7 60 coins", "The outbreak stops here.", { cost: { coins: 60 } }),
    c("wait", "Let it run its course", "More animals will die next month.", { effect: (w) => {
      w.settlement.world.murrain = true;
    } })
  ] },
  contingent: { title: () => "Rome calls for the colony\u2019s contingent", text: (w) => `As a Latin colony we must raise, pay and feed our own soldiers each year under the formula (Livy 27.10). Rome asks for ${contingent(w).grain} grain and ${contingent(w).coins} coins for this year\u2019s men${w.settlement.world.arrears ? ", doubled for the year we fell behind" : ""}.`, choices: [
    c("supply", "Supply the contingent", "Grain and pay go with our men. Rome is satisfied.", { contingent: true, effect: (w, ctx) => {
      const q = contingent(w);
      w.grain -= q.grain;
      w.stats.grainLedger.aid += q.grain;
      w.stats.grainExported += q.grain;
      w.treasury -= q.coins;
      w.settlement.world.arrears = 0;
      if (w.settlement.story) {
        w.settlement.story.people[0].favour = clamp(w.settlement.story.people[0].favour + 5, 0, 100);
        w.settlement.story.career.points++;
      }
      bump(w, [-1, 2, 0]);
      ctx.report?.("politics", "The contingent marches", `${q.grain} grain and ${q.coins} coins leave with the colony\u2019s soldiers.`, "info");
    } }),
    c("defer", "Plead hardship", "In 209 BCE twelve colonies refused and were made to pay double in 204 (Livy 27.9; 29.15).", { effect: (w, ctx) => {
      const s = w.settlement.world;
      s.arrears = Math.min(3, s.arrears + 1);
      if (w.settlement.story) w.settlement.story.people[0].favour = clamp(w.settlement.story.people[0].favour - 8, 0, 100);
      if (s.arrears >= 2) {
        bump(w, [0, -4, 0]);
        ctx.report?.("politics", "Rome threatens the colony", "The senate lists the colony among the defaulters. The landed council fears punishment.", "significant");
      }
    } })
  ] },
  veterans: { title: () => "Veterans come home", text: () => "The war is over and the colony\u2019s soldiers return. They want land, or at least a reward.", choices: [
    c("allot", "Settle them on the land \xB7 200 coins", "Forty veterans and their families settle as tenants, if there is housing.", { cost: { coins: 200 }, support: [3, -2, 0], issue: (w) => livingDecisionIssue(w, { kind: "colonists" }, "welcome"), effect: (w, ctx) => resolveLivingDecision(w, { kind: "colonists" }, "welcome", ctx) }),
    c("reward", "A cash reward \xB7 150 coins", "Grateful, the veterans scatter to their old homes.", { cost: { coins: 150 }, support: [2, 0, 0] })
  ] },
  captives: { title: () => "Captives for sale", text: (w) => {
    const e = CAPTIVES.find((x) => x.yearBCE === yearOf2(w));
    return `${e.text} Dealers offer the landowners workers for their estates at low prices.`;
  }, choices: [
    c("allow", "Let the owners buy", "More hands on the estates and richer owners; free labourers lose work.", { support: [-3, 4, 0], effect: (w) => {
      const s = w.settlement.world;
      s.enslaved += Math.max(5, Math.floor(s.enslaved * 15 / 100));
    } }),
    c("discourage", "Discourage the trade", "The landowners are annoyed; labourers are relieved.", { support: [2, -3, 0] })
  ] }
});
var WORLD_PETITION_CHOICES = Object.freeze(Object.fromEntries(Object.entries(WORLD_PETITIONS).map(([k, p]) => [k, p.choices.map((x) => x.id)])));
var contingent = (w) => {
  const k = w.settlement.world.arrears ? 2 : 1;
  return { grain: Math.ceil(w.population / 4) * k, coins: Math.ceil(w.population / 3) * k };
};
function worldDecisionIssue(w, d, choice2) {
  const x = WORLD_PETITIONS[d.kind].choices.find((o) => o.id === choice2), cost = x.cost ?? {};
  const coins = (cost.coins ?? 0) + (x.tribute ? tributeOf(threat(w)) : 0) + (x.contingent ? contingent(w).coins : 0), grain = (cost.grain ?? 0) + (x.contingent ? contingent(w).grain : 0);
  if (coins && (!w.authority.spend || w.treasury < coins)) return { ok: false, code: "RESOURCES", message: `This needs ${coins} coins and spending authority.` };
  if (grain && w.grain < grain) return { ok: false, code: "GRAIN", message: `This needs ${grain} grain in the public reserve.` };
  return x.issue?.(w) ?? null;
}
function resolveWorldDecision(w, d, choice2, ctx) {
  const x = WORLD_PETITIONS[d.kind].choices.find((o) => o.id === choice2), cost = x.cost ?? {};
  if (cost.coins) w.treasury -= cost.coins;
  if (cost.grain) {
    w.grain -= cost.grain;
    w.stats.grainLedger[cost.ledger] += cost.grain;
  }
  if (x.support) bump(w, x.support);
  x.effect?.(w, ctx);
}
function addPetition(w, kind2, ctx) {
  const p = WORLD_PETITIONS[kind2];
  ctx.addDecision(kind2, p.title(w), p.text(w), p.choices.map(({ id: id2, label, description }) => ({ id: id2, label, description })), 30);
  return w.decisions.some((d) => d.kind === kind2);
}
var PESTILENCES = Object.freeze([{ yearBCE: 208, source: "Livy 27.23" }, { yearBCE: 181, source: "Livy 40.19" }, { yearBCE: 174, source: "Livy 41.21" }]);
var CAPTIVES = Object.freeze([
  { yearBCE: 209, text: "Tarentum has been retaken; thirty thousand slaves are said to have been taken there (Livy 27.16)." },
  { yearBCE: 177, text: "The war in Sardinia ends; so many captives come to market that \u201CSardinians for sale\u201D becomes a byword for cheap (Livy 41.28; Festus 428L)." },
  { yearBCE: 167, text: "On the senate\u2019s order Aemilius Paullus has sacked seventy towns of Epirus in a day and carried off 150,000 people as slaves (Livy 45.34; Plutarch, Aemilius 29)." }
]);
var ETNA = 44;
var HERDS = { "sicily-agyrium": [20, 60, 150], ...Object.fromEntries(Object.entries(TOWNS).map(([id2, t]) => [id2, t.herds])) };
var LIVESTOCK_CAPS = Object.freeze({ pigs: 150, goats: 150, poultry: 400 });
var MULE_PRICE = 40;
var MAX_MULES = 60;
function initializeWorld(w) {
  const [pigs, goats, poultry] = HERDS[w.options.scenario] ?? [35, 20, 180];
  const enslaved = w.society.groups.find((g) => g.legalCondition === "enslaved")?.count ?? Math.floor(w.population * 8 / 100);
  w.treasury = Math.max(0, w.treasury + difficultyOf(w).treasury);
  w.settlement.world = {
    threats: [],
    nextThreat: 0,
    repelled: 0,
    repute: REPUTE_START,
    relations: w.neighbors.map((n) => ({ neighbor: n.id, fear: 20, dependence: 20, resentment: 10, trust: n.trust, seen: 0 })),
    // Year of the last contingent and captive market offered, and veterans waiting for an answer.
    owed: { contingent: -1, captives: -1, veterans: false },
    epidemic: null,
    murrain: false,
    livestock: { pigs, goats, poultry },
    mules: 0,
    transhumance: false,
    enslaved,
    arrears: 0,
    war: w.living.war
  };
}
var MAX_THREAT = 80;
var REPUTE_START = 30;
var MAX_SALLY = 200;
function aim(w, kind2) {
  if (kind2 === "pirates") return { target: "coast", site: 0 };
  const r = roll(w, "world-threat-aim", w.day, 10), realm2 = w.settlement.realm;
  const villages = (realm2?.peoples ?? []).filter((p) => peopleDef(w, p.id).subject && p.stance !== "hostile").map((p) => p.id);
  if (r < 2 && villages.length) return { target: "village", site: villages[roll(w, "world-threat-village", w.day, villages.length)] };
  if (r < 7 && w.estates.length) return { target: "estate", site: roll(w, "world-threat-estate", w.day, w.estates.length) };
  return { target: "town", site: 0 };
}
var newThreat = (w, kind2, from, strength, arrives) => {
  const s = w.settlement.world;
  s.threats.push({ id: s.nextThreat++, kind: kind2, from, strength, arrives, prepared: "none", ...aim(w, kind2), sally: 0 });
};
var visibleDefence = (w) => clamp(10 + working(w, ["tower"]) * 8 + working(w, ["barracks"]) * 6 + working(w, ["wall"]) * 6 + Math.floor((w.settlement.realm?.garrison ?? 0) / 5), 0, 90);
var sallyCap = (w) => Math.min(MAX_SALLY, (w.settlement.realm?.garrison ?? 0) + Math.floor(w.baseLabor / 4));
function targetOf(w, t) {
  if (t.target === "estate") return w.estates[t.site]?.name.replace(/ \(schematic\)$/, "") ?? "an estate";
  if (t.target === "village") return `the villages of the ${peopleDef(w, t.site)?.name ?? "subject people"}`;
  return t.target === "coast" ? "the coast" : "the town";
}
function raiseThreat(w, ctx) {
  const s = w.settlement.world, war = w.living.war, year2 = yearOf2(w);
  if (roll(w, "world-deterred", w.day, 100) < Math.floor(s.repute * 3 / 5)) return;
  const kinds = ["brigands", ...war ? ["foragers"] : [], ...(COASTAL.includes(w.options.scenario) || w.routes.some((r) => r.type === "sea")) && (year2 > 67 || year2 <= 42 && year2 >= 36) ? ["pirates"] : []];
  const kind2 = kinds[roll(w, "world-threat-kind", w.day, kinds.length)];
  const angry = s.relations.reduce((a, b) => b.resentment > a.resentment ? b : a);
  const from = kind2 === "pirates" ? "sea" : angry.resentment >= 50 ? angry.neighbor : roll(w, "world-threat-from", w.day, w.neighbors.length);
  const base2 = { brigands: 20, pirates: 30, foragers: 40 }[kind2], strength = Math.min(MAX_THREAT, base2 + roll(w, "world-threat-strength", w.day, 31) + (from !== "sea" && s.relations[from].resentment >= 70 ? 15 : 0));
  newThreat(w, kind2, from, strength, w.day + 30 + roll(w, "world-threat-eta", w.day, 3) * 15);
  if (!addPetition(w, "threat", ctx)) ctx.report?.("region", THREAT_NAMES[kind2], "Scouts report raiders, but the council is too busy to answer. Towers and barracks will have to do.", "significant");
}
var defenceOf = (w, t) => 10 + working(w, ["tower"]) * 15 + working(w, ["barracks"]) * 10 + (t?.prepared === "muster" ? 25 : t?.prepared === "allies" ? 20 : 0) + realmDefence(w, t);
var friend = (w) => w.settlement.world.relations.reduce((best, r) => r.trust >= 60 && r.neighbor !== threat(w).from && (!best || r.trust > best.trust) ? r : best, null);
function raiseRaid(w, kind2, from, strength, ctx) {
  newThreat(w, kind2, from, strength, w.day + 30);
  if (!addPetition(w, "threat", ctx)) ctx.report?.("region", THREAT_NAMES[kind2], "Scouts report raiders, but the council is too busy to answer.", "significant");
}
var shift = (s, n) => {
  s.repute = clamp(s.repute + n, 0, 100);
};
function strike(w, t, ctx) {
  const s = w.settlement.world, field = t.target === "estate" || t.target === "village", where = t.from === "sea" ? "the coast" : w.neighbors[t.from].name;
  const defence = field ? t.sally + (t.prepared === "muster" ? 25 : t.prepared === "allies" ? 20 : 0) : defenceOf(w, t) + t.sally, d = t.prepared === "tribute" ? 0 : Math.max(0, t.strength - defence);
  const fallen = !t.sally || t.prepared === "tribute" ? 0 : Math.min(t.sally, d ? Math.ceil(t.sally / 3) : Math.ceil(t.strength / 12)), lost = fallen ? ` ${fallen} of the ${t.sally} men sent out are killed.` : "";
  if (fallen) w.cohorts[0].count = Math.max(1, w.cohorts[0].count - fallen);
  if (t.prepared === "tribute") {
    shift(s, -12);
    ctx.report?.("region", "The raiders take their price", `Paid off, the ${t.kind} leave ${where} alone this time. Word gets round that the town pays.`, "info");
  } else if (!d) {
    s.repelled++;
    shift(s, field ? 10 : 8);
    if (w.settlement.story) w.settlement.story.career.points++;
    for (const p of w.settlement.realm?.peoples ?? []) if (p.stance === "hostile" && t.kind === "raiders" && peopleDef(w, p.id).from === t.from) p.strength = Math.max(5, p.strength - 10);
    for (const r of s.relations) r.fear = clamp(r.fear + 5, 0, 100);
    if (field) ctx.report?.("region", "The band is caught in the fields", `The town\u2019s men meet the ${t.kind} at ${targetOf(w, t)} and drive them off.${lost} Neighbours take note.`, "significant");
    else ctx.report?.("region", "Raiders driven off", `The ${t.kind} find the town ready and turn away.${lost} Neighbours take note.`, "significant");
  } else if (field) {
    shift(s, -8);
    if (t.target === "estate") {
      const e = w.estates[t.site], taken = Math.min(e.grain, Math.floor(e.grain * d / 150));
      e.grain -= taken;
      w.stats.losses += taken;
      const c3 = w.cohorts[e.owner];
      c3.wealth -= Math.floor(c3.wealth * d / 800);
      w.routes[t.from === "sea" ? 0 : t.from].closedUntil = Math.max(w.routes[t.from === "sea" ? 0 : t.from].closedUntil, w.day + 15);
      ctx.report?.("region", "An estate is plundered", `The ${t.kind} fall on ${targetOf(w, t)}: ${taken} grain carried off, the farmstead burned.${lost}`, "urgent");
    } else {
      const p = w.settlement.realm.peoples[t.site];
      p.temper = clamp(p.temper - 15, 0, 100);
      p.strength = Math.max(5, p.strength - Math.ceil(d / 4));
      ctx.report?.("region", "A village burns", `The ${t.kind} fall on ${targetOf(w, t)}. Their men are killed or carried off, and they ask what the town\u2019s protection is worth.${lost}`, "urgent");
    }
  } else {
    shift(s, -8);
    const spared = t.prepared === "shelter", k = spared ? 4 : 1;
    if (t.kind === "brigands" || t.kind === "raiders") {
      w.cohorts[1].wealth -= Math.floor(w.cohorts[1].wealth * d / (400 * k));
      for (const h of w.herds) h.count -= Math.floor(h.count * d / (400 * k));
      w.routes[t.from].closedUntil = Math.max(w.routes[t.from].closedUntil, w.day + 20 + Math.floor(d / 2));
      bump(w, [0, -Math.ceil(d / 10), 0]);
      ctx.report?.("region", t.kind === "raiders" ? "War bands burn the farms" : "Brigands raid the farms", (spared ? `Empty farmsteads near ${where} are burned. Families and herds were inside the walls and little is taken. The road is unsafe for a while.` : `Farmsteads near ${where} are plundered and animals driven off. The road is unsafe for a while.`) + lost, "urgent");
    } else if (t.kind === "pirates") {
      for (const r of w.routes) if (r.type === "sea" || r.type === "river") r.closedUntil = Math.max(r.closedUntil, w.day + 30 + d);
      w.treasury -= Math.min(w.treasury, d * 5);
      bump(w, [-Math.ceil(d / 10), 0, 0]);
      ctx.report?.("region", "Pirates strike", `Ships are taken and citizens seized for ransom: ${d * 5} coins. No ship sails for ${30 + d} days.${lost}`, "urgent");
    } else {
      const taken = Math.min(w.grain, Math.floor(w.grain * d / (300 * k)));
      w.grain -= taken;
      w.stats.losses += taken;
      w.stats.grainLedger.losses += taken;
      w.cohorts[1].wealth -= Math.floor(w.cohorts[1].wealth * d / (300 * k));
      for (const r of w.routes) if (r.type === "road") r.closedUntil = Math.max(r.closedUntil, w.day + 30);
      ctx.report?.("region", "Foragers strip the countryside", (spared ? `${taken} grain is lost from the outlying barns; the rest was carried inside. The roads are closed for a month.` : `${taken} grain is lost and the tenants\u2019 stores are emptied. The roads are closed for a month.`) + lost, "urgent");
    }
  }
  if (t.prepared === "tribute" && t.from !== "sea") s.relations[t.from].fear = clamp(s.relations[t.from].fear - 10, 0, 100);
  s.threats = s.threats.filter((x) => x.id !== t.id);
}
function relations(w, ctx) {
  const s = w.settlement.world, towers = working(w, ["tower"]), barracks = working(w, ["barracks"]);
  for (const r of s.relations) {
    const n = w.neighbors[r.neighbor];
    for (const m of n.memories) if (m.day >= r.seen) {
      if (m.action === "aid") {
        r.dependence = clamp(r.dependence + 10, 0, 100);
        r.resentment = clamp(r.resentment - 3, 0, 100);
      } else if (m.action === "gift") r.resentment = clamp(r.resentment - 6, 0, 100);
      else if (m.action === "road") r.dependence = clamp(r.dependence + 5, 0, 100);
    }
    r.seen = n.memories.reduce((a, m) => Math.max(a, m.day + 1), r.seen);
    if (n.trust <= r.trust - 5) r.resentment = clamp(r.resentment + Math.ceil((r.trust - n.trust) / (r.fear >= 60 ? 2 : 1)), 0, 100);
    const target = clamp(Math.floor(w.population * 30 / Math.max(1, n.population)) + towers * 10 + barracks * 10, 0, 90);
    r.fear += Math.sign(target - r.fear) * Math.min(2, Math.abs(target - r.fear));
    if (w.day % 90 === 0) {
      r.resentment = Math.max(0, r.resentment - 2);
      r.dependence = Math.max(0, r.dependence - 1);
      if (n.trust !== 50) n.trust += n.trust < 50 ? 1 : -1;
    }
    r.trust = n.trust;
    if (w.day % YEAR4 === 240 && r.dependence >= 60 && n.wealth >= 100) {
      n.wealth -= 100;
      w.treasury += 100;
      ctx.report?.("region", `A gift from ${n.name}`, `${n.name} relies on the town and sends 100 coins in thanks.`, "info");
    }
    if (r.resentment >= 70 && w.day % 90 === 0) ctx.report?.("region", `${n.name} is hostile`, `Old grievances fester in ${n.name}. Raiders may find shelter there.`, "significant");
  }
}
function livestock(w, ctx) {
  const s = w.settlement.world, l = s.livestock, woods = w.deposits.timber > 1e3, doy = w.day % YEAR4;
  const grow = (k, pct) => {
    l[k] = Math.min(LIVESTOCK_CAPS[k], l[k] + Math.max(1, Math.floor(l[k] * pct / 100)));
  };
  grow("pigs", woods ? 4 : 1);
  grow("goats", 3);
  grow("poultry", 5);
  w.cohorts[1].wealth += Math.floor(l.pigs / 4 + l.goats / 6 + l.poultry / 20);
  const upkeep = Math.min(w.treasury, Math.floor(s.mules / 4));
  w.treasury -= upkeep;
  if (s.murrain) {
    s.murrain = false;
    for (const h of w.herds) h.count -= Math.floor(h.count / 10);
    ctx.report?.("agriculture", "The murrain spreads", "Another tenth of the cattle and sheep die.", "significant");
  }
  if (s.transhumance && w.logistics.grazing[1]) {
    const away = doy >= 150 && doy < 270, g = w.logistics.grazing[1], sheep = w.herds[1];
    if (doy === 150) ctx.report?.("agriculture", "The flocks go up to the mountains", "Shepherds drive the sheep along the drove roads to summer pastures. The home pasture rests.", "info");
    if (away) {
      g.grass = sheep.pasture = Math.min(100, g.grass + 5);
      if (roll(w, "world-drove", w.day, 12) === 0) {
        const lost = Math.floor(sheep.count / 20);
        sheep.count -= lost;
        ctx.report?.("agriculture", "Rustlers on the drove road", `${lost} sheep are lost on the way to the summer pastures.`, "info");
      }
    }
    if (doy === 270) {
      sheep.count += Math.floor(sheep.count * 8 / 100);
      ctx.report?.("agriculture", "The flocks come home", "Fattened on mountain grass, the sheep return with lambs.", "info");
    }
  }
}
function enslavement(w, ctx) {
  const s = w.settlement.world, ratio = Math.floor(s.enslaved * 100 / Math.max(1, w.population));
  w.cohorts[3].wealth += s.enslaved;
  if (ratio > 12) {
    bump(w, [-1, 0, 0]);
    if (w.day % YEAR4 === 0) ctx.report?.("population", "Free labourers undercut", "Owners work their estates with enslaved hands; free day labourers find less work and lower wages.", "info");
  }
  const kinder = w.settlement.story?.arcs.find((a) => a.id === "henna")?.picks.includes("rations");
  if (s.enslaved >= 10 && roll(w, "world-runaways", w.day, 200) < ratio * (kinder ? 1 : 2)) {
    const fled = Math.max(1, Math.floor(s.enslaved / 20));
    s.enslaved -= fled;
    bump(w, [0, -2, 0]);
    ctx.report?.("population", "Runaways from the estates", `${fled} enslaved workers escape into the hills. Owners demand that the roads be watched.`, "info");
  }
}
function dailyWorld(w, ctx) {
  for (const t of [...w.settlement.world.threats]) if (w.day >= t.arrives) strike(w, t, ctx);
}
function monthlyWorld(w, ctx) {
  const s = w.settlement.world, odds = difficultyOf(w), year2 = yearOf2(w), doy = w.day % YEAR4, italy = ITALY.includes(w.options.scenario);
  shift(s, Math.sign(visibleDefence(w) - s.repute));
  if (!s.threats.length && w.day >= 60 && roll(w, "world-threat", w.day, odds.threats) === 0) raiseThreat(w, ctx);
  relations(w, ctx);
  const dated = italy && doy === 120 ? PESTILENCES.find((p) => p.yearBCE === year2) : null;
  if (!s.epidemic && (dated || (w.health < 60 || w.population > w.housing) && roll(w, "world-epidemic", w.day, odds.epidemic) === 0)) {
    const care = working(w, ["clinic", "baths", "cistern"]) ? 1 : 0;
    s.epidemic = { until: w.day + 90, severity: Math.max(1, 3 + odds.severity - care), source: dated?.source ?? null };
    if (!addPetition(w, "pestilence", ctx)) ctx.report?.("population", "Pestilence in the town", "Sickness spreads through the crowded quarters.", "urgent");
  }
  if (s.epidemic) {
    publishHealth(w, -s.epidemic.severity);
    if (w.day >= s.epidemic.until) {
      s.epidemic = null;
      ctx.report?.("population", "The pestilence passes", "The sick recover and the markets fill again.", "info");
    }
  }
  if (w.options.scenario === "sicily-agyrium" && (year2 === ETNA && doy === 60 || roll(w, "world-etna", w.day, 600) === 0) && !w.decisions.some((d) => d.kind === "prodigy")) {
    w.cohorts[1].wealth -= Math.floor(w.cohorts[1].wealth * 15 / 100);
    publishHealth(w, -3);
    if (!addPetition(w, "prodigy", ctx)) ctx.report?.("environment", "Etna erupts", "Ash falls on the fields.", "urgent");
  }
  if (w.day >= YEAR4 && w.herds.some((h) => h.count >= 20) && roll(w, "world-murrain", w.day, 48) === 0 && !w.decisions.some((d) => d.kind === "murrain")) {
    for (const h of w.herds) h.count -= Math.floor(h.count * 15 / 100);
    for (const k of ["pigs", "goats"]) s.livestock[k] -= Math.floor(s.livestock[k] / 10);
    if (!addPetition(w, "murrain", ctx)) ctx.report?.("agriculture", "Murrain among the herds", "Cattle and sheep sicken and die.", "significant");
  }
  livestock(w, ctx);
  enslavement(w, ctx);
  const index = Math.floor(w.day / YEAR4), o = s.owed;
  if (italy && doy >= 150 && o.captives < index && CAPTIVES.some((e) => e.yearBCE === year2) && addPetition(w, "captives", ctx)) o.captives = index;
  if (LATIN.includes(w.options.scenario) && doy >= 60 && o.contingent < index && addPetition(w, "contingent", ctx)) o.contingent = index;
  if (s.war && !w.living.war && w.options.scenario !== "sicily-agyrium") o.veterans = true;
  if (o.veterans && addPetition(w, "veterans", ctx)) o.veterans = false;
  s.war = w.living.war;
}
function expireWorldDecision(w, d, ctx) {
  if (d.kind === "contingent") WORLD_PETITIONS.contingent.choices[1].effect(w, ctx);
}
var worldSyntax = (c3) => Object.keys(c3).length === 2 && (c3.type === "settlement.transhumance" && typeof c3.enabled === "boolean" || c3.type === "settlement.mules" && Number.isSafeInteger(c3.count) && c3.count >= 1 && c3.count <= 20 || c3.type === "settlement.sally" && Number.isSafeInteger(c3.men) && c3.men >= 0 && c3.men <= MAX_SALLY);
function worldIssue(w, c3) {
  if (c3.type === "settlement.transhumance") return w.authority.trade || w.authority.construct ? null : { ok: false, code: "AUTHORITY", message: "Your office cannot regulate the drove roads." };
  if (c3.type === "settlement.sally") {
    const t = threat(w);
    if (!t) return { ok: false, code: "THREAT", message: "No band is on its way." };
    if (!w.authority.levy) return { ok: false, code: "AUTHORITY", message: "Your office cannot call the citizens to arms." };
    if (t.prepared === "tribute") return { ok: false, code: "TRIBUTE", message: "The band has been paid to stay away." };
    return c3.men > sallyCap(w) ? { ok: false, code: "MEN", message: `The garrison and a quarter of the working hands come to ${sallyCap(w)} men.` } : null;
  }
  if (!w.authority.spend) return { ok: false, code: "AUTHORITY", message: "Your office cannot buy public animals." };
  if (w.settlement.world.mules + c3.count > MAX_MULES) return { ok: false, code: "LIMIT", message: `The town can keep at most ${MAX_MULES} mules.` };
  return w.treasury < c3.count * MULE_PRICE ? { ok: false, code: "FUNDS", message: `${c3.count} mules cost ${c3.count * MULE_PRICE} coins.` } : null;
}
function executeWorldCommand(w, c3, ctx) {
  const s = w.settlement.world;
  if (c3.type === "settlement.transhumance") {
    s.transhumance = c3.enabled;
    return;
  }
  if (c3.type === "settlement.sally") {
    const t = threat(w);
    t.sally = c3.men;
    ctx.report?.("region", c3.men ? "The citizens take up arms" : "The men stand down", c3.men ? `${c3.men} men march out to meet the ${t.kind} at ${targetOf(w, t)}. They are away from their work until the band is met.` : "The men sent out against the band come home.");
    return;
  }
  s.mules += c3.count;
  w.treasury -= c3.count * MULE_PRICE;
  ctx.report?.("economy", "Mules bought", `${c3.count} mules join the public string. Without a farm track, each carries ten more units a month from the estates.`);
}
var muleLoad = (w) => 40 + (w.settlement.world?.mules ?? 0) * 10;
var STRATEGIC = Object.freeze([
  ["Hannibal\u2019s army", "army", [[218, 9.6, 45], [217, 12.1, 43.2], [216, 16.13, 41.3], [215, 14.25, 41.08], [214, 14.25, 41.08], [213, 17.24, 40.47], [212, 17.24, 40.47], [211, 12.55, 41.9], [210, 15.8, 40.6], [209, 15.8, 40.6], [208, 15.8, 40.6], [207, 17.12, 39.08], [206, 17.12, 39.08], [205, 17.12, 39.08], [204, 17.12, 39.08], [203, 17.12, 39.08]]],
  ["Hasdrubal\u2019s army", "army", [[207, 12.95, 43.73]]],
  ["Gallic army", "army", [[225, 11.2, 42.55]]],
  ["Carthaginian fleet", "fleet", [[217, 11.1, 42.3]]],
  ["Spartacus", "army", [[73, 14.43, 40.82], [72, 10.92, 44.65], [71, 15.65, 38.11]]],
  ["Pirate squadrons", "fleet", [[100, 13.5, 38.6], [80, 13.5, 38.6], [75, 13.5, 38.6], [74, 13.5, 38.6], [73, 13.5, 38.6], [72, 13.5, 38.6], [71, 13.5, 38.6], [70, 13.5, 38.6], [69, 13.5, 38.6], [68, 13.5, 38.6]]],
  ["Fleet of Sextus Pompeius", "fleet", [[42, 15.4, 38.3], [41, 15.4, 38.3], [40, 15.4, 38.3], [39, 15.4, 38.3], [38, 15.4, 38.3], [37, 15.4, 38.3], [36, 15.4, 38.3]]]
]);
function validateWorldState(w, requireState4, int6) {
  const s = w.settlement.world, keys = (o) => Object.keys(o ?? {}).sort().join();
  requireState4(keys(s) === "arrears,enslaved,epidemic,livestock,mules,murrain,nextThreat,owed,relations,repelled,repute,threats,transhumance,war" && int6(s.repute, 0, 100), "world record");
  requireState4(keys(s.owed) === "captives,contingent,veterans" && int6(s.owed.captives + 1, 0, w.day / YEAR4 + 1) && int6(s.owed.contingent + 1, 0, w.day / YEAR4 + 1) && typeof s.owed.veterans === "boolean", "world obligations");
  requireState4(Array.isArray(s.threats) && s.threats.length <= 1 && int6(s.nextThreat) && int6(s.repelled) && s.threats.every((t) => keys(t) === "arrives,from,id,kind,prepared,sally,site,strength,target" && Object.hasOwn(THREAT_NAMES, t.kind) && int6(t.sally, 0, MAX_SALLY) && (t.target === "estate" ? int6(t.site, 0, w.estates.length - 1) : t.target === "village" ? int6(t.site, 0, (w.settlement.realm?.peoples.length ?? 0) - 1) : ["town", "coast"].includes(t.target) && t.site === 0) && t.target === "coast" === (t.kind === "pirates") && int6(t.id, 0, s.nextThreat - 1) && (t.from === "sea" ? t.kind === "pirates" : int6(t.from, 0, w.neighbors.length - 1)) && int6(t.strength, 1, MAX_THREAT) && int6(t.arrives, 0, w.day + 60) && ["none", "muster", "tribute", "shelter", "allies"].includes(t.prepared)), "world threats");
  requireState4(Array.isArray(s.relations) && s.relations.length === w.neighbors.length && s.relations.every((r, i) => keys(r) === "dependence,fear,neighbor,resentment,seen,trust" && r.neighbor === i && ["fear", "dependence", "resentment"].every((k) => int6(r[k], 0, 100)) && int6(r.seen, 0, w.day + 1) && int6(r.trust, 0, 100)), "world relations");
  requireState4(s.epidemic === null || keys(s.epidemic) === "severity,source,until" && int6(s.epidemic.severity, 1, 9) && int6(s.epidemic.until, 0, w.day + 90) && (s.epidemic.source === null || PESTILENCES.some((p) => p.source === s.epidemic.source)), "world epidemic");
  requireState4(keys(s.livestock) === "goats,pigs,poultry" && Object.entries(s.livestock).every(([k, v]) => int6(v, 0, LIVESTOCK_CAPS[k])) && int6(s.mules, 0, MAX_MULES) && typeof s.transhumance === "boolean" && typeof s.murrain === "boolean", "world livestock");
  requireState4(int6(s.enslaved) && int6(s.arrears, 0, 3) && (s.war === null || typeof s.war === "string"), "world labour and obligations");
  requireState4(!w.decisions.some((d) => d.kind === "threat") || s.threats.length === 1, "threat petition without a threat");
}

// src/settlement.js
var LEVELS = Object.freeze({ "settlement-v1": 1, "settlement-v2": 2, "settlement-v3": 3, "settlement-v4": 4, "settlement-v5": 5, "settlement-v6": 6 });
var settlementLevel = (w) => LEVELS[w?.options?.settlementRevision] ?? 0;
var yearBCE = (w) => w.startYearBCE - Math.floor(w.day / 360);
var COMFORTS = ["salt", "oil", "wine", "cloth"];
var PROCESSORS = [["grapes", "winepress", 40, "wine"], ["olives", "oilpress", 40, "oil"], ["wool", "weaver", 20, "cloth"]];
var INITIAL_GROVES = ["grapes", "olives", "grapes"];
var MAX_CONVERSIONS = 4;
var zeros = (keys) => Object.fromEntries(keys.map((k) => [k, 0]));
var near = (t, list2, r, defs) => list2.some((o) => Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)) <= (defs[o.building.type].reach ?? r));
var coastal = (w) => w.options.scenario === "harbor" || townOf(w.options.scenario)?.coastal || w.geography?.atlasId === "ostia-castrum";
function validateSettlementOptions(o) {
  validateWorldOptions(o, LEVELS[o.settlementRevision] ?? 0);
  if (!Object.hasOwn(o, "settlementRevision")) return;
  if (!Object.hasOwn(LEVELS, o.settlementRevision)) throw new Error("Unknown settlement revision");
  if (o.rules !== "living" || o.contractRevision !== "contracts-v1") throw new Error("Towns & trades requires Living rules and Contracts v1");
}
var tierOf = (level) => level >= 5 ? level : Math.min(level, 2);
var caches = { 1: /* @__PURE__ */ new WeakMap(), 2: /* @__PURE__ */ new WeakMap(), 5: /* @__PURE__ */ new WeakMap(), 6: /* @__PURE__ */ new WeakMap() };
var worksAt = (level) => ({ ...BUILDINGS, ...level >= 2 ? BUILDINGS_V2 : {}, ...level >= 5 ? BUILDINGS_V5 : {}, ...level >= 6 ? BUILDINGS_V6 : {} });
function settlementContent(base2, rulesetLevel = 1) {
  const level = tierOf(rulesetLevel), cache5 = caches[level];
  if (cache5.has(base2)) return cache5.get(base2);
  const db = structuredClone(base2), works = worksAt(level);
  for (const [k, [name, unit]] of Object.entries({ ...COMMODITIES, ...level >= 6 ? REALM_COMMODITIES : {} })) db.commodities[k] ??= { name, unit, initial: 0 };
  for (const [k, d] of Object.entries(CROPS)) db.crops[k] ??= structuredClone(d);
  for (const [k, d] of Object.entries(works)) if (!Object.hasOwn(db.buildings, k)) db.buildings[k] = { ...structuredClone(d), ...level >= 2 && LARGE_WORKS.includes(k) ? { footprint: 2 } : {} };
  if (level >= 2) db.scenarios[GENERATED_SCENARIO.id] ??= structuredClone(GENERATED_SCENARIO);
  for (const c3 of Object.values(db.scenarioContracts ?? {})) if (!c3.coverage.some((r) => r.id === "settlement-works")) c3.coverage.push({
    id: "settlement-works",
    targets: [...Object.keys(works).map((id2) => ({ table: "buildings", id: id2, origin: "settlement" })), ...Object.keys(CROPS).filter((id2) => !Object.hasOwn(base2.crops, id2)).map((id2) => ({ table: "crops", id: id2, origin: "settlement" }))],
    history: [],
    classification: "abstraction",
    bias: "Kilns, presses, workshops, baths, taverns and theatres are generic Roman forms of the period.",
    abstraction: "Fixed monthly recipes, service radii and comfort steps.",
    gap: "No site-specific evidence for these works in this district."
  });
  delete db.hash;
  db.hash = canonicalHash(db);
  validateContent(db);
  const result = deepFreeze2(db);
  cache5.set(base2, result);
  cache5.set(result, result);
  return result;
}
function settlementBuildIssue(w, d, t) {
  if (Object.hasOwn(d, "fromYearBCE") && yearBCE(w) > d.fromYearBCE) return { code: "ERA", message: `${d.name} becomes available in ${d.fromYearBCE} BCE (it is now ${yearBCE(w)} BCE).` };
  if (settlementLevel(w) >= 2) {
    const issue = groundIssue(w, d, t) ?? footprintIssue(w, d, t);
    return issue ? { code: "TERRAIN", message: issue } : null;
  }
  if (d.visual === "saltworks" && !coastal(w)) return { code: "TERRAIN", message: "Salt pans need the sea. Inland towns buy salt from traders." };
  return null;
}
function placeAnnexes(w, d, t) {
  if (settlementLevel(w) < 2 || (d.footprint ?? 1) === 1) return;
  for (const c3 of footprint(w, d, t).slice(1)) c3.building = { type: "annex", progress: 100, level: 1, condition: 100, of: t.id };
  touchBuilt(w);
}
function initializeSettlement(w) {
  if (!settlementLevel(w)) return;
  if (w.day !== 0) throw new Error("Towns & trades starts with a new campaign");
  for (const id2 of Object.keys(worksAt(settlementLevel(w)))) if (!Object.hasOwn(w.content.buildings, id2)) throw new Error("Towns & trades needs its catalogue");
  if (settlementLevel(w) >= 2) {
    prepareGround(w);
    placeRoads(w);
  }
  const l = w.logistics;
  Object.assign(l.market.prices, PRICES, settlementLevel(w) >= 6 ? REALM_PRICES : {});
  w.settlement = {
    revision: w.options.settlementRevision,
    supply: zeros(COMFORTS),
    groves: [],
    lastShiftYear: -1,
    bought: zeros(["grapes", "olives", "wool"]),
    sold: zeros([...COMFORTS, "tiles"]),
    exported: zeros(EXPORTS),
    spoiled: zeros(TRADE_GOODS),
    revenue: 0,
    spent: 0,
    fees: 0,
    best: 1,
    exports: true
  };
  for (const [i, estate] of byAccess(w, w.estates.map((e) => e.id)).slice(0, INITIAL_GROVES.length).entries()) {
    const crop2 = INITIAL_GROVES[i];
    cartTrack(w, estate);
    w.settlement.groves.push({ estate, crop: crop2, bearsFrom: w.day, mixed: true });
  }
  w.settlement.groves.sort((a, b) => a.estate - b.estate);
  if (settlementLevel(w) >= 4) initializeWorld(w);
  if (settlementLevel(w) >= 3) initializeStory(w);
  if (settlementLevel(w) >= 6) initializeRealm(w);
}
function byAccess(w, ids) {
  const open3 = new Set(logisticsGraph(w).edges.filter((e) => e.open && /^estate\d+:haul$/.test(e.id)).map((e) => Number(e.id.slice(6, -5))));
  const roads2 = w.map.tiles.filter((t) => t.road), tile = /* @__PURE__ */ new Map();
  for (const t of w.map.tiles) if (t.estateId !== void 0 && !tile.has(t.estateId)) tile.set(t.estateId, t);
  const gap = (id2) => {
    const t = tile.get(id2);
    return roads2.reduce((m, r) => Math.min(m, Math.abs(r.x - t.x) + Math.abs(r.y - t.y)), 1e9);
  };
  return ids.map((id2) => [id2, open3.has(id2) ? 0 : 1, gap(id2)]).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]).map(([id2]) => id2);
}
function cartTrack(w, estate) {
  const map = w.map, reached = connectedRoads(map), start = map.tiles.find((t) => t.estateId === estate);
  if (hasRoadAccess(map, start.id, reached)) return;
  const step2 = (t) => [[0, -1], [-1, 0], [1, 0], [0, 1]].map(([dx, dy]) => map.tiles[(t.y + dy) * map.width + t.x + dx]).filter((n) => n && Math.abs(n.x - t.x) + Math.abs(n.y - t.y) === 1);
  const open3 = (t) => t.owner === "public" && t.terrain !== "water" && t.ground !== "marsh" && !t.building && !t.road, prev = /* @__PURE__ */ new Map(), queue = [];
  for (const n of step2(start)) if (open3(n)) {
    prev.set(n.id, -1);
    queue.push(n.id);
  }
  for (let i = 0; i < queue.length; i++) {
    const id2 = queue[i];
    if (hasRoadAccess(map, id2, reached)) {
      for (let at2 = id2; at2 !== -1; at2 = prev.get(at2)) map.tiles[at2].road = true;
      return;
    }
    for (const n of step2(map.tiles[id2])) if (open3(n) && !prev.has(n.id)) {
      prev.set(n.id, id2);
      queue.push(n.id);
    }
  }
}
var TOWNS3 = { colony: "Ostia", "sicily-agyrium": "Agyrium", ...Object.fromEntries(Object.entries(TOWNS).map(([id2, t]) => [id2, t.town])) };
function placeRoads(w) {
  if (w.options.scenario === GENERATED_SCENARIO.id) w.neighbors.forEach((n, i) => {
    n.name = GENERATED_NEIGHBORS[i];
  });
  const home = PLACE_COORDINATES[TOWNS3[w.options.scenario]];
  if (!home) return;
  const km = ([lon1, lat1], [lon2, lat2]) => {
    const k = Math.PI / 180, x = (lon2 - lon1) * k * Math.cos((lat1 + lat2) * k / 2), y = (lat2 - lat1) * k;
    return Math.max(1, Math.round(Math.hypot(x, y) * 6371));
  };
  for (const r of w.routes) {
    const there = PLACE_COORDINATES[w.neighbors[r.from].name];
    if (!there) continue;
    const d = km(home, there);
    w.neighbors[r.from].distance = d;
    r.travelDays = Math.min(360, Math.ceil(d / (r.type === "road" ? 12 : r.type === "river" ? 10 : 40)) + 1);
  }
}
function storesFull(w, outputs) {
  const room = 300 + 600 * serviceSites(w).warehouse;
  return Object.keys(outputs).every((k) => TRADE_GOODS.includes(k) && publicStock(w, k) >= room);
}
function canPlant(w, a, crop2) {
  if (!w.settlement || !Object.hasOwn(PERENNIAL, crop2)) return canSwitchCrop(w, a, crop2);
  const doy = (w.day - 1 + 360) % 360 + 1, r = a.work;
  return doy >= 121 && doy <= 210 && !(a.crop === "grain" && r && r.seedSpent > 0 && w.day > r.sowStart && w.day <= r.harvestDay);
}
function cropChanged(w, estate, crop2) {
  const s = w.settlement;
  if (!s) return;
  s.groves = s.groves.filter((g) => g.estate !== estate);
  if (Object.hasOwn(PERENNIAL, crop2)) {
    s.groves.push({ estate, crop: crop2, bearsFrom: w.day + PERENNIAL[crop2], mixed: false });
    s.groves.sort((a, b) => a.estate - b.estate);
  }
}
var bearing = (w, estate) => {
  const g = w.settlement?.groves.find((g2) => g2.estate === estate);
  return !g || g.mixed || g.bearsFrom <= w.day;
};
function pickMixed(w) {
  const doy = (w.day - 1) % 360 + 1, l = w.logistics;
  for (const g of w.settlement.groves) {
    const h = harvestDayOf(w, w.content.crops[g.crop], g.crop);
    if (!g.mixed || h > doy || h <= doy - 30) continue;
    const e = w.estates[g.estate], q = Math.floor(e.area * 10 * e.soil / 100);
    l.privateInventory[e.owner][g.crop] += q;
    produceCommodity(w, g.crop, q);
    w.stats.commodityProduced[g.crop] = (w.stats.commodityProduced[g.crop] ?? 0) + q;
  }
}
function housingCapacity(w) {
  const roles = getBuildings(w);
  let n = 0;
  for (const t of builtTiles(w)) if (functioning(t) && roles[t.building.type]?.role === "housing") n += HOUSE_LEVELS[t.building.level].capacity;
  return n;
}
function serviceSites(w) {
  const roles = getBuildings(w), s = { water: [], market: [], temple: [], bakery: [], granary: [], baths: [], tavern: [], theatre: [], monument: [], necropolis: [], shrine: [], comitium: [], basilica: [], macellum: [], warehouse: 0, houses: [], producers: {} };
  for (const t of w.map.tiles) {
    if (!functioning(t)) continue;
    const d = roles[t.building.type], r = d?.role;
    if (r === "well" || r === "cistern") s.water.push(t);
    else if (r === "housing") s.houses.push(t);
    else if (r === "warehouse") s.warehouse++;
    else if (r === "producer") s.producers[t.building.type] = (s.producers[t.building.type] ?? 0) + 1;
    else if (Object.hasOwn(s, r) && Array.isArray(s[r])) s[r].push(t);
  }
  return s;
}
function houseOutlook(w, t, s = serviceSites(w)) {
  const defs = getBuildings(w), supply = w.settlement.supply, bakeries = yearBCE(w) <= defs.bakery.fromYearBCE;
  const steps = [
    [near(t, s.water, RADIUS.water, defs), "water within 4 parcels (well or cistern) or an aqueduct within 12"],
    [near(t, s.market, RADIUS.market, defs) || near(t, s.macellum, RADIUS.macellum, defs), "a market within 6"],
    [near(t, s.temple, RADIUS.temple, defs) || near(t, s.shrine, RADIUS.shrine, defs), "a sanctuary within 8"],
    [supply.salt >= 50, "salt on sale"],
    [near(t, s.bakery, RADIUS.bakery, defs) || near(t, s.granary, RADIUS.granary, defs), "bread: a granary within 8 or a mill-bakery within 6"],
    [near(t, s.baths, RADIUS.baths, defs) || near(t, s.tavern, RADIUS.tavern, defs), "baths or a stocked tavern within 6"],
    [supply.oil >= 50, "olive oil on sale"],
    [near(t, s.theatre, RADIUS.theatre, defs) || near(t, s.monument, RADIUS.monument, defs), "a theatre within 10 or a statue, arch, porticus or schoolroom within 8"],
    [!bakeries || near(t, s.bakery, RADIUS.bakery, defs), "a mill-bakery within 6"],
    [supply.wine >= 50, "wine on sale"],
    [supply.cloth >= 50, "cloth on sale"]
  ];
  const gates = [2, 7, 11];
  let level = 1;
  for (const [i, end] of gates.entries()) {
    if (steps.slice(i ? gates[i - 1] : 0, end).every(([ok]) => ok)) level = i + 2;
    else break;
  }
  return { level, lacking: level < 4 ? steps.slice(level > 1 ? gates[level - 2] : 0, gates[level - 1]).find(([ok]) => !ok)?.[1] ?? null : null };
}
var payable = (w) => w.cohorts.reduce((n, c3) => n + Math.floor(c3.wealth / 2), 0);
function pay2(w, cost) {
  for (const i of [3, 2, 1, 0]) {
    const c3 = w.cohorts[i], q = Math.min(cost, Math.floor(c3.wealth / 2));
    c3.wealth -= q;
    cost -= q;
    if (!cost) break;
  }
  if (cost) throw new Error("Settlement payment exceeds household means");
}
function sell(w, k, q) {
  const price = w.logistics.market.prices[k] * q;
  pay2(w, price);
  changePublic(w, k, -q);
  consumeCommodity(w, k, q);
  w.treasury += price;
  w.settlement.revenue += price;
}
function publishHealth(w, delta) {
  for (const g of w.society.groups) g.health = clamp(g.health + delta, 0, 100);
  for (const c3 of w.cohorts) {
    const members = w.society.groups.filter((g) => g.cohort === c3.id);
    c3.health = c3.count ? Math.floor(members.reduce((n, g) => n + g.health * g.count, 0) / c3.count) : 0;
    w.society.aggregate[c3.id].health = c3.health;
  }
  w.health = Math.floor(w.cohorts.reduce((n, c3) => n + c3.health * c3.count, 0) / Math.max(1, w.population));
}
var inTransit = (w, k) => w.logistics.shipments.reduce((n, p) => n + (p.status !== "arrived" && p.to === "city" && p.commodity === k ? p.quantity : 0), 0);
function saltTraders(w, s) {
  const l = w.logistics, restock = Math.min(20, 500 - l.market.goods.salt);
  if (restock > 0) {
    l.market.goods.salt += restock;
    l.ledger.salt.boundaryIn += restock;
  }
  if (!s.market.length || publicStock(w, "salt") + inTransit(w, "salt") >= 40) return;
  const q = Math.min(60, l.market.goods.salt);
  if (!q) return;
  const [from, plan] = cheapestIn(w, q);
  const price = q * (l.market.prices.salt + 1);
  if (!plan || w.treasury < price + plan.cost) return;
  cartIn(w, "salt", q, price, from, plan);
}
var cheapest = (plans) => plans.filter(([, p]) => p).sort((a, b) => a[1].cost - b[1].cost)[0] ?? [];
var cheapestIn = (w, q) => graphPass(w, () => cheapest(w.neighbors.map((n) => ["n" + n.id, route(w, "n" + n.id, "city", q)])));
function cartIn(w, k, q, price, from, plan) {
  const l = w.logistics;
  l.market.goods[k] -= q;
  l.market.cash += price;
  l.market.received += price;
  w.treasury -= price + plan.cost;
  l.freight += plan.cost;
  w.settlement.spent += price + plan.cost;
  ship(w, { from, to: "city", commodity: k, quantity: q, owner: "trade", plan });
}
function cargoPlan(w, { quantity, price }) {
  const [from, plan] = cheapestIn(w, quantity);
  return plan && w.treasury >= price + plan.cost ? { from, plan } : null;
}
function buyCargo(w, offer3) {
  const { from, plan } = cargoPlan(w, offer3), l = w.logistics;
  l.market.goods[offer3.good] += offer3.quantity;
  l.ledger[offer3.good].boundaryIn += offer3.quantity;
  cartIn(w, offer3.good, offer3.quantity, offer3.price, from, plan);
}
var EXPORTS = ["wine", "oil", "cloth", "tiles", "amphorae"];
function exportMerchants(w) {
  const l = w.logistics, st = w.settlement;
  if (!st.exports) return;
  for (const k of EXPORTS) {
    const q = Math.min(publicStock(w, k) - 150, 80);
    if (q < 10) continue;
    const [to, plan] = graphPass(w, () => cheapest([["external", route(w, "city", "external", q)], ...w.neighbors.map((n) => ["n" + n.id, route(w, "city", "n" + n.id, q)])]));
    const price = Math.floor(q * l.market.prices[k] * 2 / 3);
    if (!plan || l.market.cash < price || w.treasury + price < plan.cost) continue;
    changePublic(w, k, -q);
    l.market.cash -= price;
    l.market.spent += price;
    w.treasury += price - plan.cost;
    l.freight += plan.cost;
    st.exported[k] += q;
    st.revenue += price;
    st.spent += plan.cost;
    ship(w, { from: "city", to, commodity: k, quantity: q, owner: "trade", plan });
  }
}
var DRAINAGE = Object.freeze({ coins: 80, timber: 10, labor: 12 });
var settlementSyntax = (c3, w) => settlementLevel(w) > 0 && (settlementLevel(w) >= 6 && c3.type?.startsWith("realm.") ? realmSyntax(c3, w) : Object.keys(c3).length === 2 && (c3.type === "settlement.exports" && typeof c3.enabled === "boolean" || settlementLevel(w) >= 4 && worldSyntax(c3) || c3.type === "settlement.drain" && settlementLevel(w) >= 2 && Number.isSafeInteger(c3.tile) && c3.tile >= 0 && c3.tile < w.map.tiles.length));
function settlementIssue(w, c3) {
  if (!settlementSyntax(c3, w)) return { ok: false, code: "MALFORMED", message: "This towns & trades command has invalid fields." };
  if (c3.type.startsWith("realm.")) return realmIssue(w, c3);
  if (c3.type === "settlement.exports") return w.authority.trade ? null : { ok: false, code: "AUTHORITY", message: "Your office cannot regulate trade." };
  if (c3.type !== "settlement.drain") return worldIssue(w, c3);
  const t = w.map.tiles[c3.tile];
  if (!w.authority.construct || !w.authority.spend) return { ok: false, code: "AUTHORITY", message: "Your office cannot commission drainage." };
  if (t.ground !== "marsh" || t.owner !== "public") return { ok: false, code: "TERRAIN", message: "Only public marsh can be drained." };
  if (w.treasury < DRAINAGE.coins || w.timber < DRAINAGE.timber) return { ok: false, code: "RESOURCES", message: `Drainage ditches cost ${DRAINAGE.coins} coins and ${DRAINAGE.timber} timber.` };
  return w.labor < DRAINAGE.labor ? { ok: false, code: "LABOR", message: `Digging ditches needs ${DRAINAGE.labor} free hands.` } : null;
}
function executeSettlementCommand(w, c3, ctx = {}) {
  if (c3.type.startsWith("realm.")) {
    executeRealm(w, c3, ctx);
    return;
  }
  if (c3.type === "settlement.exports") {
    w.settlement.exports = c3.enabled;
    return;
  }
  if (c3.type !== "settlement.drain") {
    executeWorldCommand(w, c3, ctx);
    return;
  }
  const t = w.map.tiles[c3.tile];
  w.treasury -= DRAINAGE.coins;
  w.timber -= DRAINAGE.timber;
  consumeCommodity(w, "timber", DRAINAGE.timber);
  delete t.ground;
  ctx.report?.("construction", "Marsh drained", "Ditches carry the water away: dry ground to build on, and less fever.");
}
function buyHarvests(w, s) {
  const l = w.logistics, st = w.settlement;
  for (const [k, type, batch] of PROCESSORS) {
    let want = (s.producers[type] ?? 0) * batch * 2 - publicStock(w, k) - inTransit(w, k);
    const sellers = k === "wool" ? l.productStores.map((p) => p.estate) : st.groves.filter((g) => g.crop === k).map((g) => g.estate);
    for (const estate of sellers) {
      if (want <= 0) break;
      const cohort = w.estates[estate].owner, held = k === "wool" ? l.productStores[estate].goods.wool : l.privateInventory[cohort][k];
      const q = Math.min(held, want, 150);
      if (q <= 0) continue;
      const plan = route(w, "estate" + estate, "city", q), n = plan ? q : Math.min(q, settlementLevel(w) >= 4 ? muleLoad(w) : 40), freight = plan ? plan.cost : n;
      const price = n * l.market.prices[k];
      if (w.treasury < price + freight) break;
      if (k === "wool") {
        l.productStores[estate].goods.wool -= n;
        changeGroupWealth(w, w.society.tenures.find((t) => t.estate === estate).owner, price);
      } else {
        l.privateInventory[cohort][k] -= n;
        w.cohorts[cohort].wealth += price;
      }
      w.treasury -= price + freight;
      l.freight += freight;
      st.bought[k] += n;
      st.spent += price + freight;
      want -= n;
      if (plan) ship(w, { from: "estate" + estate, to: "city", commodity: k, quantity: n, owner: "trade", plan });
      else changePublic(w, k, n);
    }
  }
  syncProducts(w);
}
function shiftCrops(w, s, ctx) {
  const st = w.settlement, l = w.logistics, year2 = Math.floor(w.day / 360);
  if (year2 <= st.lastShiftYear) return;
  const player2 = w.society.actors.find((a) => a.id === w.society.player).group;
  for (const [crop2, type, , product] of PROCESSORS.slice(0, 2)) {
    const presses = s.producers[type] ?? 0;
    if (!presses || publicStock(w, product) >= 150 * presses || st.groves.filter((g) => !g.mixed).length >= MAX_CONVERSIONS) continue;
    const ids = l.crops.filter((a2) => a2.crop === "grain" && w.society.tenures.find((t) => t.estate === a2.estate).owner !== player2 && canPlant(w, a2, crop2)).map((a2) => a2.estate);
    const a = ids.length ? l.crops[byAccess(w, ids)[0]] : null;
    if (!a) continue;
    Object.assign(a, { crop: crop2, planted: w.day, lastHarvest: w.day });
    if (newContracts(w)) a.work = null;
    cropChanged(w, a.estate, crop2);
    st.lastShiftYear = year2;
    ctx.report?.(
      "agriculture",
      `${w.estates[a.estate].name.replace(/ \(schematic\)$/, "")} plants ${crop2 === "grapes" ? "vines" : "olives"}`,
      `With presses short of fruit, the owners trade grain for a cash crop. It bears in ${PERENNIAL[crop2] / 360} years and grows no grain meanwhile.`,
      "significant"
    );
    return;
  }
}
function monthlySettlement(w, ctx = {}) {
  const st = w.settlement;
  if (!st) return;
  const s = serviceSites(w);
  pickMixed(w);
  s.baths = s.baths.filter(() => {
    if (w.timber < 3) return false;
    w.timber -= 3;
    consumeCommodity(w, "timber", 3);
    return true;
  });
  s.tavern = s.tavern.filter(() => {
    if (publicStock(w, "wine") < 2 || payable(w) < 2 * w.logistics.market.prices.wine) return false;
    sell(w, "wine", 2);
    return true;
  });
  saltTraders(w, s);
  const demand = zeros(COMFORTS);
  for (const t of s.houses) for (const [k, q] of Object.entries(HOUSE_GOODS[t.building.level])) demand[k] += q;
  for (const k of COMFORTS) {
    if (!demand[k]) {
      st.supply[k] = publicStock(w, k) > 0 ? 100 : 0;
      continue;
    }
    const q = Math.min(demand[k], publicStock(w, k), Math.floor(payable(w) / w.logistics.market.prices[k]));
    if (q) {
      sell(w, k, q);
      st.sold[k] += q;
    }
    st.supply[k] = Math.floor(q * 100 / demand[k]);
  }
  const tilePrice = w.logistics.market.prices.tiles * 4;
  for (const t of s.houses) {
    const b = t.building, target = houseOutlook(w, t, s).level;
    if (target > b.level) {
      if (b.level >= 2) {
        if (publicStock(w, "tiles") < 4 || payable(w) < tilePrice) continue;
        sell(w, "tiles", 4);
        st.sold.tiles += 4;
      }
      b.level++;
      if (b.level > st.best) {
        st.best = b.level;
        ctx.report?.("population", `The first ${HOUSE_LEVELS[b.level].name.toLowerCase()}`, `Services and goods within reach let a household rebuild: room for ${HOUSE_LEVELS[b.level].capacity} people instead of 28.`, "significant");
      }
    } else if (target < b.level) b.level--;
  }
  if (s.baths.length) publishHealth(w, 1);
  if (settlementLevel(w) >= 2) {
    groundMonth(w, ctx, (delta) => publishHealth(w, delta), s.houses, (t) => {
      if (getBuildings(w)[t.building.type]?.role !== "granary" || !w.grain) return;
      const lost2 = Math.min(w.grain, Math.ceil(w.grain / 50));
      w.grain -= lost2;
      w.stats.losses += lost2;
      w.stats.grainLedger.losses += lost2;
    });
    const priests = w.factions[2];
    if (s.necropolis.length) {
      if (priests.support < 70) priests.support++;
    } else if (w.day >= 360 && priests.support > 40) {
      priests.support--;
      if (w.day % 360 === 0) ctx.report?.("religion", "No burial ground", "Families must carry their dead far along the roads. The priesthood asks for a burial ground outside the walls.", "significant");
    }
  }
  if (s.theatre.length && w.factions[0].support < 75) w.factions[0].support++;
  if (s.monument.length && w.factions[1].support < 75) w.factions[1].support++;
  if (s.comitium.length) {
    const low = w.factions.reduce((a, f) => f.support < a.support ? f : a);
    if (low.support < 70) low.support++;
  }
  const income = (s.basilica.length ? Math.floor(w.population / 40) : 0) + (s.macellum.length ? 3 * w.map.tiles.filter((t) => functioning(t) && ["pasture", "fishery"].includes(getBuildings(w)[t.building.type]?.role)).length : 0);
  w.treasury += income;
  st.revenue += income;
  buyHarvests(w, s);
  exportMerchants(w);
  shiftCrops(w, s, ctx);
  w.logistics.shipments = w.logistics.shipments.filter((p) => !(p.owner === "trade" && p.status === "arrived" && w.day - p.depart > 30));
  const room = 300 + 600 * s.warehouse;
  let lost = 0;
  for (const k of TRADE_GOODS) {
    const over = publicStock(w, k) - room;
    if (over > 0) {
      changePublic(w, k, -over);
      consumeCommodity(w, k, over);
      st.spoiled[k] += over;
      lost += over;
    }
  }
  if (lost && w.day % 90 === 0) ctx.report?.("economy", "Goods spoil in crowded stores", `${lost} units of trade goods were lost beyond the ${room} the town can store of each. Build a warehouse or sell the surplus.`, "significant");
  if (settlementLevel(w) >= 4) monthlyWorld(w, ctx);
  if (settlementLevel(w) >= 6) monthlyRealm(w, { ...ctx, raid: (kind2, from, strength) => raiseRaid(w, kind2, from, strength, ctx) });
  if (settlementLevel(w) >= 3) monthlyStory(w, ctx);
}
function validateSettlement(w, requireState4, int6) {
  if (!settlementLevel(w)) {
    requireState4(!Object.hasOwn(w, "settlement"), "settlement state without its revision");
    return;
  }
  const s = w.settlement, keys = (obj) => Object.keys(obj ?? {}).sort().join();
  requireState4(keys(s) === `best,bought,exported,exports,fees,groves,lastShiftYear,${settlementLevel(w) >= 6 ? "realm," : ""}revenue,revision,sold,spent,spoiled,${settlementLevel(w) >= 3 ? "story," : ""}supply${settlementLevel(w) >= 4 ? ",world" : ""}` && s.revision === w.options.settlementRevision && typeof s.exports === "boolean", "settlement record");
  requireState4(keys(s.supply) === [...COMFORTS].sort().join() && COMFORTS.every((k) => int6(s.supply[k], 0, 100)), "settlement supply");
  requireState4(keys(s.bought) === "grapes,olives,wool" && keys(s.sold) === [...COMFORTS, "tiles"].sort().join() && keys(s.spoiled) === [...TRADE_GOODS].sort().join() && keys(s.exported) === [...EXPORTS].sort().join(), "settlement ledgers");
  for (const v of [...Object.values(s.bought), ...Object.values(s.sold), ...Object.values(s.exported), ...Object.values(s.spoiled), s.revenue, s.spent, s.fees]) requireState4(int6(v), "settlement ledger value");
  requireState4(int6(s.lastShiftYear, -1, Math.floor(w.day / 360)) && int6(s.best, 1, 4) && Array.isArray(s.groves) && s.groves.length <= w.estates.length, "settlement progress");
  let last = -1;
  for (const g of s.groves) {
    requireState4(keys(g) === "bearsFrom,crop,estate,mixed" && typeof g.mixed === "boolean" && int6(g.estate, last + 1, w.estates.length - 1) && Object.hasOwn(PERENNIAL, g.crop) && (g.mixed ? !Object.hasOwn(PERENNIAL, w.logistics.crops[g.estate].crop) : w.logistics.crops[g.estate].crop === g.crop) && int6(g.bearsFrom, 0, w.day + PERENNIAL[g.crop]), "grove record");
    last = g.estate;
  }
  requireState4(w.logistics.crops.every((a) => !Object.hasOwn(PERENNIAL, a.crop) || s.groves.some((g) => g.estate === a.estate && !g.mixed)), "perennial crop without grove record");
  const roles = getBuildings(w);
  for (const id2 of Object.keys(worksAt(settlementLevel(w)))) requireState4(Object.hasOwn(roles, id2), "settlement catalogue");
  if (settlementLevel(w) >= 2) validateGround(w, requireState4, int6);
  if (settlementLevel(w) >= 3) validateStory(w, requireState4, int6);
  if (settlementLevel(w) >= 4) validateWorldState(w, requireState4, int6);
  if (settlementLevel(w) >= 6) validateRealm(w, requireState4, int6);
  for (const t of w.map.tiles) if (t.building && roles[t.building.type]?.role === "housing") requireState4(int6(t.building.level, 1, 4), "house comfort step");
}

// src/settlement-story.js
var YEAR5 = 360;
var OSTIA2 = ["colony", "harbor", "wartime-218"];
var exported = (w) => Object.values(w.settlement.exported).reduce((a, b) => a + b, 0);
var working = (w, roles) => {
  const defs = getBuildings(w);
  return builtTiles(w).filter((t) => functioning(t) && roles.includes(defs[t.building.type]?.role)).length;
};
var bump = (w, d) => {
  for (const [i, v] of d.entries()) if (v) w.factions[i].support = clamp(w.factions[i].support + v, 0, 100);
};
var person = (w, role3) => w.settlement.story.people.find((p) => p.role === role3);
var favour = (w, role3, d) => {
  const p = person(w, role3);
  p.favour = clamp(p.favour + d, 0, 100);
};
var roads = (w, days) => {
  for (const r of w.routes) if (r.type === "road") r.closedUntil = Math.max(r.closedUntil, w.day + days);
};
var PATRONS2 = { colony: "Quintus Marcius", harbor: "Quintus Marcius", "wartime-218": "Quintus Marcius", "cosa-218": "Gaius Claudius Canina", "fregellae-209": "Publius Plautius Proculus", "sicily-agyrium": "Claudius Marcellus", "generated-colony": "Publius Aelius", ...Object.fromEntries(Object.entries(TOWNS).filter(([, t]) => t.patron).map(([id2, t]) => [id2, t.patron])) };
var ROLES2 = Object.freeze({
  patron: { title: "Patron in Rome", start: 55, agendas: ["loyalty", "works", "concord", "revenue"] },
  rival: { title: "Rival", start: 30, actor: "fabia", agendas: ["lowtax", "feast", "order"] },
  priest: { title: "Leading priest", start: 50, actor: "valeria", agendas: ["temple", "feast", "burial"] },
  trader: { title: "Merchant", start: 50, agendas: ["exports", "roads", "warehouse"] }
});
var ROLE_IDS = Object.keys(ROLES2);
var AGENDAS = Object.freeze({
  loyalty: "wants the town to answer Rome\u2019s next call for grain or men",
  works: "wants a new temple, baths, theatre or monument finished",
  concord: "wants every faction\u2019s support at 55 or more",
  revenue: "wants 3,000 coins in the treasury",
  lowtax: "wants the tax rate at 4 or lower",
  feast: "wants a civic feast",
  order: "wants the town\u2019s health at 65 or better",
  temple: "wants a working temple",
  burial: "wants a burial ground outside the walls",
  exports: "wants goods leaving town with the merchants",
  roads: "wants a road repaired jointly with a neighbour",
  warehouse: "wants a working warehouse"
});
function nameOf(w, role3) {
  const actor2 = ROLES2[role3].actor && w.society.actors.find((a) => a.id === ROLES2[role3].actor);
  if (actor2) return actor2.name;
  return role3 === "patron" ? PATRONS2[w.options.scenario] ?? "Publius Aelius" : w.options.scenario === "sicily-agyrium" ? "Heraclius of Syracuse (composite)" : "Lucius Ofellius (composite)";
}
function markOf(w, agenda) {
  if (agenda === "loyalty") return (w.living?.served ?? 0) + w.stats.levied;
  if (agenda === "works") return working(w, ["temple", "baths", "theatre", "monument"]);
  return agenda === "exports" ? exported(w) : 0;
}
function agendaMet(w, p) {
  switch (p.agenda) {
    case "loyalty":
    case "works":
    case "exports":
      return markOf(w, p.agenda) > p.mark;
    case "concord":
      return w.factions.every((f) => f.support >= 55);
    case "revenue":
      return w.treasury >= 3e3;
    case "lowtax":
      return w.taxRate <= 4;
    case "feast":
      return w.lastFestival > 0 && w.lastFestival >= p.since;
    case "order":
      return w.health >= 65;
    case "temple":
      return working(w, ["temple"]) > 0;
    case "burial":
      return working(w, ["necropolis"]) > 0;
    case "roads":
      return w.neighbors.some((n) => n.memories.some((m) => m.action === "road" && m.day >= p.since));
    case "warehouse":
      return working(w, ["warehouse"]) > 0;
    default:
      return false;
  }
}
var setAgenda = (w, p, agenda) => Object.assign(p, { agenda, since: w.day, mark: markOf(w, agenda) });
var c2 = (id2, label, description, o = {}) => ({ id: id2, label, description, ...o });
function restoreWorst(w) {
  let worst = null;
  for (const t of w.map.tiles) {
    const b = t.building;
    if (b && b.progress === 100 && !b.private && b.type !== "annex" && (b.condition ?? 100) < (worst?.condition ?? 100)) worst = b;
  }
  if (worst) worst.condition = 100;
}
var LIRIS = "Frusino";
var lirisRoute = (w) => {
  const i = w.neighbors.findIndex((n) => n.name === LIRIS);
  return w.routes[i < 0 ? 0 : i];
};
var PETITIONS = Object.freeze({
  // Fregellae
  "liris-bridge": { title: () => "The Liris bridge lies broken", text: () => "In 211 BCE the Fregellans cut their bridge to delay Hannibal\u2019s march on Rome (Livy 26.9). Carts still cross by ferry; the road to Frusino is slow and carries half its load.", choices: [
    c2("rebuild", "Rebuild in stone \xB7 300 coins, 20 timber, 30 stone", "The road to Frusino carries full loads again and is two days shorter. Rome notices.", { cost: { coins: 300, timber: 20, stone: 30 }, support: [2, 3, 0], favour: { patron: 10, trader: 10 }, points: 2, effect: (w) => {
      const r = lirisRoute(w);
      r.capacity = r.capacity * 2 + 100;
      r.travelDays = Math.max(2, r.travelDays - 2);
    } }),
    c2("ferry", "Keep the ferry", "No cost. The merchants grumble.", { favour: { trader: -5 } })
  ] },
  "hasdrubal": { title: () => "Hasdrubal crosses the Alps", text: () => "A second Carthaginian army is coming over the Alps. Rome asks the loyal colonies to guard the roads and feed the troops passing south (Livy 27.38\u201343).", choices: [
    c2("guard", "Guard the roads \xB7 150 coins, 200 grain", "Men and grain for the passing army. Rome and the landed families approve.", { cost: { coins: 150, grain: 200 }, support: [-1, 3, 0], favour: { patron: 10 }, points: 1 }),
    c2("excuse", "Plead exhaustion", "Keep the grain. Rome remembers which colonies held back.", { favour: { patron: -12 } })
  ] },
  "latin-revolt": { title: () => "Fregellae weighs revolt", text: () => "Rome has again refused the Latins citizenship. Leading men talk of arms; one of them, Q. Numitorius Pullus, may betray any plot (Cicero, De finibus 5.62; Livy, Periochae 60).", choices: [
    c2("loyal", "Stay loyal to Rome", "The town is spared (unlike history). Common households are bitter; Rome is grateful.", { support: [-8, 5, 0], favour: { patron: 15 }, points: 2 }),
    c2("revolt", "Rise against Rome", "As in 125 BCE: the praetor Opimius takes and razes the town.", { effect: (w, ctx) => {
      for (const t of w.map.tiles) if (t.building && t.building.type !== "annex") t.building.condition = Math.max(0, (t.building.condition ?? 100) - 60);
      w.treasury = 0;
      for (const f of w.factions) f.support = Math.min(f.support, 20);
      person(w, "patron").favour = 0;
      w.settlement.story.career.points -= 10;
      ctx.report?.("politics", "Fregellae is razed", "Betrayed from within, the town falls to Opimius. Walls and houses are pulled down; Rome founds Fabrateria Nova nearby the next year.", "urgent");
    } })
  ] },
  // Agyrium
  "verres-silver": { title: () => "The praetor\u2019s men admire our silver", text: () => "Verres\u2019 agents tour Sicilian towns asking for plate and statues \u201Con loan\u201D (Cicero, Verrines 2.4). They have seen the silver in our temples.", choices: [
    c2("yield", "Hand it over \xB7 200 coins", "The temples lose their treasures; the governor\u2019s men leave satisfied.", { cost: { coins: 200 }, support: [0, 1, -4] }),
    c2("refuse", "Refuse politely", "Our patron approves. The governor will remember at tithe time.", { support: [2, 0, 2], favour: { patron: 5 } })
  ] },
  "apronius": { title: () => "Apronius demands a supplement", text: () => "The tithe collector wants far more than the legal tenth, in grain and coin (Cicero, Verrines 2.3.67\u201374).", choices: [
    c2("pay", "Pay to be left alone \xB7 300 coins, 200 grain", "Landholders and farmers bear the cost. More if we refused the governor\u2019s men their silver.", { cost: { coins: 300, grain: 200 }, support: [-2, -3, 0], effect: (w) => {
      if (picked(w, "verres", "refuse")) w.treasury -= Math.min(w.treasury, 150);
    } }),
    c2("resist", "Resist the demand", "Common households cheer. The collector\u2019s men harass the roads for two months.", { support: [4, -4, 0], effect: (w) => roads(w, 60) })
  ] },
  "cicero": { title: () => "Cicero seeks witnesses", text: (w) => `Cicero is gathering evidence against Verres across Sicily. ${nameOf(w, "patron")}\u2019s family, the island\u2019s old patrons, once gave Halaesa the rules for its senate that Verres has sold to boys of sixteen (Cicero, Verrines 2.2.122). Cicero asks the towns to testify.`, choices: [
    c2("testify", "Go to Rome as witness \xB7 250 coins", "You travel to Rome yourself, as Apollodorus Pyragrus did. Restitution may follow.", { cost: { coins: 250 }, favour: { patron: 10 }, points: 1 }),
    c2("silent", "Stay silent", "Safer, perhaps. The patron is disappointed and the farmers feel abandoned.", { support: [-3, 0, 0], favour: { patron: -10 } })
  ] },
  "henna": { title: () => "Landowners fear another Henna", text: () => "With Spartacus loose in Italy, owners remember 135 BCE, when the enslaved rose at Henna under Eunus (Diodorus 34/35.2). They want guards on the estates.", choices: [
    c2("guard", "Hire guards \xB7 150 coins", "The landed families sleep easier. Harsh treatment breeds runaways.", { cost: { coins: 150 }, support: [-2, 4, 0] }),
    c2("rations", "Feed the estate workers better \xB7 150 grain", "Fewer reasons to run. Owners call it softness.", { cost: { grain: 150, ledger: "rations" }, support: [3, -3, 0] })
  ] },
  // Cosa
  "cosa-envoys": { title: () => "Envoys to ask for colonists", text: () => "Cosa is short of men after the war. The council could send envoys to Rome to ask for new settlers (Livy 32.2).", choices: [
    c2("send", "Send envoys \xB7 150 coins", "Rome may refuse at first. A patron\u2019s goodwill would help when the senate decides.", { cost: { coins: 150 }, favour: { patron: 5 } }),
    c2("wait", "Wait for better times", "No cost.")
  ] },
  // Ostia
  "ostia-oath": { title: () => "The dilectus and the maritime colonies", text: () => "The coastal colonies ask to be spared the dilectus. Ostia may be excused if its young men swear to stay within the walls (Livy 27.38).", choices: [
    c2("swear", "Swear the oath", "The young men stay home to guard the coast. The landed families are relieved.", { support: [0, 3, 0], favour: { patron: 4 } }),
    c2("serve", "Send volunteers anyway \xB7 150 grain", "Grain and men go with the army. Rome is impressed; households miss their sons.", { cost: { grain: 150 }, support: [-3, 0, 0], favour: { patron: 10 }, points: 1 })
  ] },
  "great-mother": { title: () => "The Great Mother comes to Ostia", text: () => "The sacred stone of Cybele is arriving from Asia. The best man in Rome, P. Scipio Nasica, will receive it at Ostia (Livy 29.14).", choices: [
    c2("receive", "Receive her with honour \xB7 150 coins, 100 grain", "Garlands, incense and a feast at the river mouth.", { cost: { coins: 150, grain: 100, ledger: "festivals" }, support: [2, 0, 8], favour: { patron: 8, priest: 10 }, points: 1 }),
    c2("modest", "A modest welcome", "The priests are mortified.", { support: [0, 0, -4], favour: { priest: -6 } })
  ] },
  "quaestor": { title: () => "The quaestor at Ostia needs crews", text: () => "Rome\u2019s quaestor at Ostia must move the harvest grain up the Tiber (Cicero, Pro Murena 18). He asks the town for barge crews.", choices: [
    c2("crews", "Pay the crews \xB7 80 coins", "The grain reaches Rome on time.", { cost: { coins: 80 }, support: [0, 2, 0], favour: { patron: 6 } }),
    c2("decline", "Decline", "The quaestor writes to Rome.", { favour: { patron: -4 } })
  ] },
  // A new foundation
  "survey": { title: () => "Boundary stones for the colony", text: () => "Surveyors offer to set out the allotments with stones and bronze maps, so that neighbours cannot quarrel over boundaries.", choices: [
    c2("survey", "Pay the surveyors \xB7 120 coins", "Clear boundaries; the landholders are pleased.", { cost: { coins: 120 }, support: [0, 5, 0], points: 1 }),
    c2("later", "Later", "The landholders grumble.", { support: [0, -2, 0] })
  ] },
  // Everyday troubles
  "crop-damage": { title: () => "Hail flattens the fields", text: () => "A storm has damaged crops on the tenants\u2019 farms. They have lost a tenth of what they had.", choices: [
    c2("relief", "Help the tenants \xB7 150 coins", "Coins go to the farming households.", { cost: { coins: 150 }, support: [3, 0, 0], effect: (w) => {
      w.cohorts[1].wealth += 150;
    } }),
    c2("endure", "They must manage", "Common households resent it.", { support: [-3, 0, 0] })
  ] },
  "labour-unrest": { title: () => "Labourers down tools", text: () => "Day labourers say food is dear and wages are too low. They gather in the forum.", choices: [
    c2("wages", "Raise wages on public works \xB7 120 coins", "The money goes to labouring households.", { cost: { coins: 120 }, support: [5, -2, 0], effect: (w) => {
      w.cohorts[0].wealth += 120;
    } }),
    c2("firm", "Stand firm", "The landed council approves; the labourers do not forget.", { support: [-6, 2, 0] })
  ] },
  "credit-squeeze": { title: () => "Moneylenders call in their loans", text: () => "Lenders want their money back at once. Poor households face losing what little they own.", choices: [
    c2("mediate", "Settle part of the debts \xB7 100 coins", "Up to 100 of the poorest households\u2019 debt is paid to their creditors.", { cost: { coins: 100 }, support: [3, -1, 0], effect: (w) => {
      const p = Math.min(100, w.cohorts[0].debt);
      w.cohorts[0].debt -= p;
      w.cohorts[3].wealth += p;
      w.cohorts[0].wealth += 100 - p;
    } }),
    c2("stand", "Contracts are contracts", "Common households lose support.", { support: [-4, 1, 0] })
  ] },
  "ritual-dispute": { title: () => "Feast day or nundinae?", text: (w) => `${nameOf(w, "priest")} wants the coming nundinae kept as a holy day. ${nameOf(w, "trader")} says the merchants cannot lose it.`, choices: [
    c2("priests", "Keep the holy day", "The priests are pleased; the merchants are not.", { support: [0, 0, 5], favour: { priest: 6, trader: -8 } }),
    c2("market", "Hold the market", "Trade goes on; the priests are offended.", { support: [0, 0, -5], favour: { priest: -6, trader: 8 } })
  ] },
  "sanctuary": { title: () => "A country shrine needs a roof", text: () => "Farmers ask the council to repair a rural sanctuary whose roof has fallen in.", choices: [
    c2("fund", "Repair it \xB7 80 coins, 10 timber", "The shrine is roofed again.", { cost: { coins: 80, timber: 10 }, support: [1, 0, 4], favour: { priest: 6 } }),
    c2("decline", "Not this year", "The priests are disappointed.", { support: [0, 0, -2] })
  ] },
  "store-damage": { title: () => "Damp and rats in the stores", text: () => "The storekeepers report a leaking roof and rats in the public granary.", choices: [
    c2("repair", "Repair the roof \xB7 60 coins, 8 timber", "The grain stays dry.", { cost: { coins: 60, timber: 8 } }),
    c2("accept", "Make do", "A twentieth of the grain is lost.", { effect: (w) => {
      const lost = Math.ceil(w.grain / 20);
      w.grain -= lost;
      w.stats.losses += lost;
      w.stats.grainLedger.losses += lost;
    } })
  ] },
  "merchant-offer": { title: (w) => `${nameOf(w, "trader")} offers a cargo`, text: (w) => {
    const o = w.settlement.story.offer;
    return `${o.quantity} ${o.good} at ${o.price} coins, carted in from the nearest open road.`;
  }, choices: [
    c2("buy", "Buy the cargo", "The goods arrive by road. The merchant is pleased.", { favour: { trader: 5 }, effect: (w) => buyCargo(w, w.settlement.story.offer) }),
    c2("pass", "Pass", "No cost.")
  ] },
  "rival-bid": { title: (w) => `${nameOf(w, "rival")} canvasses against you`, text: (w) => `${nameOf(w, "rival")} tells the forum the town is badly run and promises banquets.`, choices: [
    c2("canvass", "Answer with your own banquets \xB7 150 coins", "Common households enjoy it; the rival loses ground.", { cost: { coins: 150 }, support: [4, 0, 0], favour: { rival: 8 } }),
    c2("ignore", "Ignore it", "Some believe the rival.", { support: [-3, -2, 0] })
  ] },
  // Euergetism: leading men paid for public works and games in return for an inscription or a statue
  // (e.g. the duoviri who built Pompeii's amphitheatre "de sua pequnia", CIL X 852).
  "benefaction": { title: () => "A leading man offers a gift", text: () => "One of the landed families offers to pay for public works from his own purse, as leading men did in every Italian town. He expects his name cut in stone over the door.", choices: [
    c2("repair", "Let him restore a public building", "The most worn public building is restored at his expense, his name on the lintel. The landed families gain standing.", { support: [0, 3, 0], effect: restoreWorst }),
    c2("coins", "Take the gift for the treasury \xB7 +300 coins", "The money goes to the town chest. The landed families gain standing; some say the town is in his debt.", { cost: { coins: -300 }, support: [-1, 3, 0] }),
    c2("decline", "Decline with thanks", "The town keeps its independence. The family is offended.", { support: [1, -4, 0] })
  ] },
  // Every fifth year the chief magistrates sat as quinquennales: they took the census and revised the roll of decurions.
  // In 204 Rome made the twelve colonies that had refused men in 209 take their census on the Roman censors' list, sworn by
  // the colonies' own censors (Livy 29.15.9–10): Latin colonies kept censors of their own.
  "census": { title: () => "The census of the quinquennales", text: () => "This fifth year the magistrates sit as quinquennales. They count the citizens and their property on the Roman formula and revise the roll of the council of decurions, which then stands for five years.", choices: [
    c2("strict", "Strike off the indebted and the absent", "The roll is purged by the property rule and the census dues come in: +150 coins. The landed families approve; the commons resent it.", { cost: { coins: -150 }, support: [-3, 4, 0], points: 1 }),
    c2("lenient", "Keep the old roll", "No one is struck off. Quiet all round, and nothing gained.", { support: [1, 0, 1] }),
    c2("clients", "Enrol men of your own following", "Your clients join the council and your hold on it grows. The other houses and the priests take note.", { support: [0, -3, -2], favour: { rival: -8 }, points: 2 })
  ] },
  "patron-favour": { title: (w) => `${nameOf(w, "patron")} asks a favour`, text: (w) => `${nameOf(w, "patron")} writes from Rome: a client of his needs a public contract in the town.`, choices: [
    c2("grant", "Give the client a contract \xB7 120 coins", "The patron is obliged; local builders feel passed over.", { cost: { coins: 120 }, support: [-2, 0, 0], favour: { patron: 12 } }),
    c2("refuse", "Refuse politely", "The patron is cooler.", { favour: { patron: -8 } })
  ] }
});
var STORY_PETITIONS = Object.freeze(Object.fromEntries(Object.entries(PETITIONS).map(([k, p]) => [k, p.choices.map((x) => x.id)])));
var ARCS = Object.freeze([
  { id: "liris", title: "The Liris crossing", places: ["fregellae-209"], stages: [{ kind: "liris-bridge", yearBCE: 209, at: 40 }, { kind: "hasdrubal", yearBCE: 207, at: 100 }] },
  { id: "fregellae-125", title: "Latin grievances", places: ["fregellae-209"], stages: [{ kind: "latin-revolt", yearBCE: 125, at: 60 }] },
  { id: "verres", title: "Verres in Sicily", places: ["sicily-agyrium"], stages: [{ kind: "verres-silver", yearBCE: 73, at: 90 }, { kind: "apronius", yearBCE: 72, at: 130 }, { kind: "cicero", yearBCE: 70, at: 100 }, { outcome: "verdict", yearBCE: 70, at: 215 }] },
  { id: "henna", title: "The shadow of Henna", places: ["sicily-agyrium"], stages: [{ kind: "henna", yearBCE: 73, at: 140 }, { outcome: "estates", yearBCE: 72, at: 60 }] },
  { id: "cosa", title: "New settlers for Cosa", places: ["cosa-218"], stages: [{ kind: "cosa-envoys", yearBCE: 199, at: 100 }, { outcome: "settlers", yearBCE: 197, at: 130 }] },
  { id: "ostia", title: "Ostia in the Hannibalic war", places: OSTIA2, stages: [{ kind: "ostia-oath", yearBCE: 207, at: 70 }, { kind: "great-mother", yearBCE: 204, at: 25 }] },
  { id: "foundation", title: "Founding the colony", places: ["generated-colony"], stages: [{ kind: "survey", day: 30 }] }
]);
var dueDay = (w, s) => s.day ?? (w.startYearBCE - s.yearBCE) * YEAR5 + s.at;
var arcsFor = (w) => ARCS.filter((a) => a.places.includes(w.options.scenario));
var arcDef = (id2) => ARCS.find((a) => a.id === id2);
function picked(w, id2, choice2) {
  return w.settlement.story.arcs.find((a) => a.id === id2)?.picks.includes(choice2) ?? false;
}
var OUTCOMES = {
  verdict(w, ctx) {
    if (picked(w, "verres", "testify")) {
      w.treasury += 500;
      bump(w, [3, 3, 3]);
      w.settlement.story.career.points += 3;
      ctx.report?.("politics", "Verres condemned", "Verres flees into exile. Agyrium\u2019s testimony earns it 500 coins in restitution and the thanks of the island.", "significant");
    } else ctx.report?.("politics", "Verres goes into exile", "The governor is ruined, but Agyrium gave no evidence and recovers nothing.", "info");
  },
  estates(w, ctx) {
    if (picked(w, "henna", "guard")) {
      bump(w, [0, -2, 0]);
      ctx.report?.("agriculture", "Runaways from the estates", "Harshly guarded workers slip away in the night. The owners count their losses.", "info");
    } else {
      bump(w, [0, 2, 0]);
      ctx.report?.("agriculture", "The estates stay quiet", "Better-fed workers stay at their tasks. The owners concede the point.", "info");
    }
  },
  settlers(w, ctx) {
    if (!picked(w, "cosa", "send") || person(w, "patron").favour < 60) {
      ctx.report?.("politics", "No extra settlers", "Rome enrols colonists for Cosa without any special help from its patrons.", "info");
      return;
    }
    if (livingDecisionIssue(w, { kind: "colonists" }, "welcome")) {
      ctx.report?.("politics", "Settlers turned away", "Your envoys won forty extra settlers, but there is no housing for them.", "significant");
      return;
    }
    resolveLivingDecision(w, { kind: "colonists" }, "welcome", ctx);
    ctx.report?.("population", "Your envoys\u2019 settlers arrive", "Thanks to your patron, forty more families join the thousand Rome enrolled.", "significant");
  }
};
var OFFER_GOODS = ["salt", "oil", "wine", "cloth", "tiles"];
var EVENTS = Object.freeze([
  ["crop-damage", (w) => w.day % YEAR5 >= 60 && w.day % YEAR5 <= 210 && w.cohorts[1].wealth > 0, (w) => {
    w.cohorts[1].wealth -= Math.floor(w.cohorts[1].wealth / 10);
  }],
  ["labour-unrest", (w) => w.cohorts[0].food < 75 || w.taxRate >= 8],
  ["credit-squeeze", (w) => w.cohorts[0].debt > 60],
  ["ritual-dispute", (w) => working(w, ["temple"]) > 0],
  ["sanctuary", (w) => w.day >= 180],
  ["store-damage", (w) => w.grain > 500 && working(w, ["granary", "warehouse"]) > 0],
  ["merchant-offer", (w) => person(w, "trader").favour > 25, (w) => {
    const good = OFFER_GOODS[roll(w, "story-offer", w.day, OFFER_GOODS.length)], unit = w.logistics.market.prices[good];
    w.settlement.story.offer = { good, quantity: 60, price: Math.max(1, Math.floor(60 * unit * (person(w, "trader").favour >= 60 ? 75 : 90) / 100)) };
  }],
  ["quaestor", (w) => OSTIA2.includes(w.options.scenario) && w.day % YEAR5 >= 150 && w.day % YEAR5 <= 210],
  ["rival-bid", (w) => w.day >= YEAR5 && person(w, "rival").favour <= 30],
  ["benefaction", (w) => w.day >= YEAR5 && w.factions[1].support >= 55],
  ["patron-favour", (w) => w.day >= YEAR5 && w.day % YEAR5 >= 60 && w.day % YEAR5 <= 150]
]);
var GOALS = Object.freeze({
  grow: { text: (t) => `Reach ${t.toLocaleString("en-US")} residents`, value: (w) => w.population, target: (w) => w.population + Math.max(20, Math.floor(w.population / 20)) },
  chest: { text: (t) => `Hold ${t.toLocaleString("en-US")} coins in the treasury`, value: (w) => w.treasury, target: (w) => w.treasury + 500 },
  comfort: { text: (t) => `Raise a house to comfort step ${t.toLocaleString("en-US")}`, value: (w) => w.settlement.best, target: (w) => Math.min(4, w.settlement.best + 1) },
  concord: { text: (t) => `Every faction\u2019s support at ${t.toLocaleString("en-US")}`, value: (w) => Math.min(...w.factions.map((f) => f.support)), target: () => 55 },
  reserve: { text: (t) => `Store ${t.toLocaleString("en-US")} grain`, value: (w) => w.grain, target: (w) => Math.max(w.grain, 1e3) + 500 },
  patron: { text: (t) => `Your patron\u2019s favour at ${t.toLocaleString("en-US")}`, value: (w) => person(w, "patron").favour, target: () => 65 },
  trade: { text: (t) => `Export ${t.toLocaleString("en-US")} units of goods in all`, value: exported, target: (w) => exported(w) + 200 },
  health: { text: (t) => `Town health at ${t.toLocaleString("en-US")}`, value: (w) => w.health, target: () => 70 }
});
var RANKS = Object.freeze([[0, "Newly in office"], [8, "Respected magistrate"], [18, "First citizen"], [32, "Patron of the town"], [50, "Known in Rome"]]);
var careerScore = (w) => w.settlement.story.career.points + dignitas(w);
var rankOf = (score) => RANKS.reduce((r, [min], i) => score >= min ? i : r, 0);
function newGoals(w) {
  const open3 = Object.keys(GOALS).filter((id2) => GOALS[id2].value(w) < GOALS[id2].target(w)), list2 = [];
  for (let i = 0; i < 3 && open3.length; i++) {
    const id2 = open3.splice(roll(w, "story-goal", w.day * 4 + i, open3.length), 1)[0];
    list2.push({ id: id2, base: GOALS[id2].value(w), target: GOALS[id2].target(w), done: false });
  }
  return list2;
}
function initializeStory(w) {
  const arcs = [];
  for (const a of arcsFor(w)) {
    const stage = a.stages.findIndex((s) => dueDay(w, s) >= 0);
    if (stage >= 0) arcs.push({ id: a.id, stage, pending: false, picks: [] });
  }
  w.settlement.story = {
    people: ROLE_IDS.map((role3, i) => {
      const pool = ROLES2[role3].agendas, agenda = pool[roll(w, "story-agenda", i, pool.length)];
      return { role: role3, favour: ROLES2[role3].start, agenda, since: 0, mark: markOf(w, agenda) };
    }),
    arcs,
    goals: [],
    career: { rank: 0, points: 0 },
    offer: null
  };
  w.settlement.story.goals = newGoals(w);
  if (arcs.some((a) => a.id === "liris" && a.stage === 0)) {
    const r = lirisRoute(w);
    r.capacity = Math.floor(r.capacity / 2);
    r.travelDays += 2;
  }
}
function payable2(w, cost = {}) {
  if (cost.coins > 0 && (!w.authority.spend || w.treasury < cost.coins)) return `This needs ${cost.coins} coins and spending authority.`;
  if (cost.grain && w.grain < cost.grain) return `This needs ${cost.grain} grain in the public reserve.`;
  if (cost.timber && w.timber < cost.timber) return `This needs ${cost.timber} timber.`;
  return cost.stone && w.stone < cost.stone ? `This needs ${cost.stone} stone.` : null;
}
function storyDecisionIssue(w, d, choice2) {
  const x = PETITIONS[d.kind].choices.find((o) => o.id === choice2), issue = payable2(w, x.cost);
  if (issue) return { ok: false, code: "RESOURCES", message: issue };
  if (d.kind === "merchant-offer" && choice2 === "buy" && !cargoPlan(w, w.settlement.story.offer)) return { ok: false, code: "ROUTE", message: "No open road can bring the cargo, or the treasury cannot pay for it and the freight." };
  return null;
}
function apply(w, kind2, choice2, ctx) {
  const x = PETITIONS[kind2].choices.find((o) => o.id === choice2), cost = x.cost ?? {};
  if (cost.coins) w.treasury -= cost.coins;
  if (cost.grain) {
    const key = cost.ledger ?? "aid";
    w.grain -= cost.grain;
    w.stats.grainLedger[key] += cost.grain;
    if (key === "aid") w.stats.grainExported += cost.grain;
  }
  if (cost.timber) {
    w.timber -= cost.timber;
    consumeCommodity(w, "timber", cost.timber);
  }
  if (cost.stone) {
    w.stone -= cost.stone;
    consumeCommodity(w, "stone", cost.stone);
  }
  if (x.support) bump(w, x.support);
  for (const [role3, d] of Object.entries(x.favour ?? {})) favour(w, role3, d);
  if (x.points) w.settlement.story.career.points += x.points;
  x.effect?.(w, ctx);
  const arc = w.settlement.story.arcs.find((a) => a.pending && arcDef(a.id).stages[a.stage].kind === kind2);
  if (arc) {
    arc.picks.push(choice2);
    arc.pending = false;
    arc.stage++;
  }
  if (kind2 === "merchant-offer") w.settlement.story.offer = null;
}
var resolveStoryDecision = (w, d, choice2, ctx) => apply(w, d.kind, choice2, ctx);
function addPetition2(w, kind2, ctx) {
  const p = PETITIONS[kind2];
  ctx.addDecision(kind2, p.title(w), p.text(w), p.choices.map(({ id: id2, label, description }) => ({ id: id2, label, description })), 60);
  return w.decisions.some((d) => d.kind === kind2);
}
function monthlyStory(w, ctx) {
  const st = w.settlement.story;
  for (const a of st.arcs) if (a.pending) {
    const kind2 = arcDef(a.id).stages[a.stage].kind;
    if (!w.decisions.some((d) => d.kind === kind2)) apply(w, kind2, PETITIONS[kind2].choices[1].id, ctx);
  }
  if (st.offer && !w.decisions.some((d) => d.kind === "merchant-offer")) st.offer = null;
  for (const a of st.arcs) {
    const stages = arcDef(a.id).stages;
    while (!a.pending && a.stage < stages.length && w.day >= dueDay(w, stages[a.stage])) {
      const s = stages[a.stage];
      if (s.outcome) {
        OUTCOMES[s.outcome](w, ctx);
        a.stage++;
      } else if (addPetition2(w, s.kind, ctx)) a.pending = true;
      else break;
    }
  }
  for (const p of st.people) {
    const name = nameOf(w, p.role), pool = ROLES2[p.role].agendas;
    if (agendaMet(w, p)) {
      p.favour = clamp(p.favour + 10, 0, 100);
      ctx.report?.("politics", `${name} is pleased`, `${name} ${AGENDAS[p.agenda]}, and has it.`, "info");
      setAgenda(w, p, pool[(pool.indexOf(p.agenda) + 1 + roll(w, "story-agenda", w.day * 4 + ROLE_IDS.indexOf(p.role), pool.length - 1)) % pool.length]);
    } else if (w.day - p.since >= YEAR5) {
      p.favour = clamp(p.favour - 5, 0, 100);
      ctx.report?.("politics", `${name} grows impatient`, `${name} ${AGENDAS[p.agenda]}, and has waited a year.`, "info");
      setAgenda(w, p, p.agenda);
    }
    if (w.day % 90 === 0 && p.favour !== 50) p.favour += p.favour < 50 ? 1 : -1;
  }
  const priest = person(w, "priest").favour, priests = w.factions[2];
  if (priest >= 70 && priests.support < 80) priests.support++;
  else if (priest <= 30 && priests.support > 35) priests.support--;
  if (person(w, "rival").favour <= 30 && roll(w, "story-rival", w.day, 6) === 0) {
    bump(w, [-2, 0, 0]);
    ctx.report?.("politics", `${nameOf(w, "rival")} stirs the forum`, "Your rival blames the council for every hardship. Common households listen.", "info");
  }
  if (w.day % YEAR5 === 180) {
    const p = person(w, "patron"), name = nameOf(w, "patron");
    if (p.favour >= 70) {
      w.treasury += 250;
      st.career.points++;
      ctx.report?.("politics", `A letter from ${name}`, "Your patron sends 250 coins for public works and speaks well of you in Rome.", "significant");
    } else if (p.favour <= 30) {
      bump(w, [0, -3, 0]);
      st.career.points--;
      ctx.report?.("politics", `${name} is cold`, "Your patron no longer answers your letters. The landed council notices.", "significant");
    }
  }
  if (w.day % (5 * YEAR5) === 4 * YEAR5 + 240) addPetition2(w, "census", ctx);
  const open3 = EVENTS.filter(([kind2, when]) => when(w) && !w.decisions.some((d) => d.kind === kind2));
  if (open3.length && roll(w, "story-event", w.day, w.settlement.world ? difficultyOf(w).troubles : 5) === 0) {
    const [kind2, , onOffer] = open3[roll(w, "story-event-kind", w.day, open3.length)];
    if (kind2 === "merchant-offer") {
      onOffer(w);
      if (!addPetition2(w, kind2, ctx)) st.offer = null;
    } else if (addPetition2(w, kind2, ctx)) onOffer?.(w);
  }
  for (const g of st.goals) if (!g.done && GOALS[g.id].value(w) >= g.target) {
    g.done = true;
    ctx.report?.("administration", "Goal met", `${GOALS[g.id].text(g.target)}.`, "info");
  }
  if (w.day % YEAR5 === 0 && w.day > 0) {
    const met = st.goals.filter((g) => g.done).length;
    st.career.points += 2 * met;
    ctx.report?.("administration", "The year in review", `${met} of ${st.goals.length} goals met: ${2 * met} career points. New goals are set for the year ahead.`, "significant");
    st.goals = newGoals(w);
  }
  const rank = rankOf(careerScore(w));
  if (rank !== st.career.rank) {
    ctx.report?.("administration", rank > st.career.rank ? `Career: ${RANKS[rank][1]}` : `Career: back to ${RANKS[rank][1].toLowerCase()}`, rank > st.career.rank ? "Your standing in the town and in Rome has grown." : "Your standing has slipped.", "significant");
    st.career.rank = rank;
  }
}
function validateStory(w, requireState4, int6) {
  const st = w.settlement.story, keys = (o) => Object.keys(o ?? {}).sort().join();
  requireState4(keys(st) === "arcs,career,goals,offer,people", "story record");
  requireState4(Array.isArray(st.people) && st.people.length === ROLE_IDS.length && st.people.every((p, i) => keys(p) === "agenda,favour,mark,role,since" && p.role === ROLE_IDS[i] && ROLES2[p.role].agendas.includes(p.agenda) && int6(p.favour, 0, 100) && int6(p.since, 0, w.day) && int6(p.mark)), "story people");
  const allowed = arcsFor(w).map((a) => a.id);
  requireState4(Array.isArray(st.arcs) && new Set(st.arcs.map((a) => a.id)).size === st.arcs.length, "story arcs");
  for (const a of st.arcs) {
    const def2 = arcDef(a.id);
    requireState4(keys(a) === "id,pending,picks,stage" && allowed.includes(a.id) && int6(a.stage, 0, def2.stages.length) && typeof a.pending === "boolean" && (!a.pending || a.stage < def2.stages.length && !!def2.stages[a.stage].kind), "story arc");
    requireState4(Array.isArray(a.picks) && a.picks.length <= a.stage && a.picks.every((p) => typeof p === "string"), "story arc choices");
  }
  requireState4(Array.isArray(st.goals) && st.goals.length <= 3 && new Set(st.goals.map((g) => g.id)).size === st.goals.length && st.goals.every((g) => keys(g) === "base,done,id,target" && Object.hasOwn(GOALS, g.id) && Number.isSafeInteger(g.base) && Number.isSafeInteger(g.target) && typeof g.done === "boolean"), "story goals");
  requireState4(keys(st.career) === "points,rank" && int6(st.career.rank, 0, RANKS.length - 1) && Number.isSafeInteger(st.career.points), "story career");
  requireState4(st.offer === null || keys(st.offer) === "good,price,quantity" && OFFER_GOODS.includes(st.offer.good) && int6(st.offer.quantity, 1, 200) && int6(st.offer.price, 1), "story offer");
  requireState4(!w.decisions.some((d) => d.kind === "merchant-offer") || st.offer !== null, "merchant offer without terms");
}

// src/inscriptions.js
var INSCRIPTION_LIMIT = 60;
var CIVIC = /* @__PURE__ */ new Set(["well", "granary", "market", "temple", "forum", "harbor", "tower", "cistern", "baths", "theatre", "monument", "shrine", "comitium", "basilica", "macellum", "bridge", "curia", "wall", "emporium", "warehouse"]);
function inscribe(w, type, role3, tile) {
  const r = w.settlement?.realm;
  if (!r || !CIVIC.has(role3)) return;
  const names2 = magistrates(w).map((id2) => w.society.actors.find((a) => a.id === id2)?.name).filter(Boolean);
  r.inscriptions.push({ day: w.day, type, tile, names: names2 });
  if (r.inscriptions.length > INSCRIPTION_LIMIT) r.inscriptions.shift();
}
function validateInscriptions(w, requireState4, int6, buildings) {
  const list2 = w.settlement.realm.inscriptions, keys = (o) => Object.keys(o).sort().join();
  requireState4(Array.isArray(list2) && list2.length <= INSCRIPTION_LIMIT && list2.every((x, i) => keys(x) === "day,names,tile,type" && int6(x.day, 0, w.day) && (!i || x.day >= list2[i - 1].day) && Object.hasOwn(buildings, x.type) && int6(x.tile, 0, w.map.tiles.length - 1) && Array.isArray(x.names) && x.names.length <= 2 && x.names.every((n) => typeof n === "string" && n.length <= 60)), "inscriptions");
}

// src/realm.js
var YEAR6 = 360;
var yearOf = (w) => w.startYearBCE - Math.floor(w.day / YEAR6);
var VESSELS = Object.freeze({
  fishing: { name: "Fishing boat", coins: 60, timber: 20, days: 15, yard: "landing", cap: 8, hold: 0 },
  barge: { name: "River barge", coins: 90, timber: 30, days: 20, yard: "landing", cap: 4, hold: 150 },
  merchant: { name: "Merchant ship", coins: 240, timber: 80, days: 40, yard: "shipyard", cap: 4, hold: 200 },
  warship: { name: "Trireme", coins: 420, timber: 140, days: 60, yard: "shipyard", cap: 2, hold: 0 }
});
var CARRIERS = Object.freeze({ sea: "merchant", river: "barge", road: "caravan" });
var CARAVAN_HOLD = 120;
var CARGO = Object.freeze(["wine", "oil", "cloth", "tiles", "amphorae", "salt", "fish", "garum", "arms", "leather", "timber", "stone", "iron", "tools", "bronze", "finecloth", "amber", "copper", "tin", "dye"]);
var IMPORTS = Object.freeze(["wine", "oil", "salt", "cloth", "copper", "tin", "dye", "amber"]);
var HIRED_HOLD = Object.freeze({ road: 120, river: 150, sea: 150 });
var MAX_VOYAGES = 6;
var OSTIA3 = Object.freeze({ at: [12.29, 41.75], via: ["tyrrhenian"] });
var emporium = (name, at2, via, offers, seeks, closed, note) => ({
  name,
  at: at2,
  via,
  offers,
  seeks,
  closed,
  note,
  days: Object.freeze({ default: sailingDays(OSTIA3, { at: at2, via }), ...Object.fromEntries(Object.entries(TOWNS).filter(([, t]) => t.harbour).map(([id2, t]) => [id2, sailingDays(t.harbour, { at: at2, via })])) })
});
var EMPORIA = Object.freeze([
  emporium("Massalia", [5.37, 43.3], ["lion"], ["tin", "wine"], ["oil", "arms", "finecloth"], [[49, 49]], "Rome\u2019s old Greek ally near the mouth of the Rh\xF4ne. Tin from the Atlantic comes down the river to its quays. Caesar\u2019s legates besieged it in 49 BCE."),
  emporium("Carthage", [10.32, 36.85], ["africa"], ["dye", "cloth"], ["wine", "timber", "iron"], [[264, 241], [218, 201], [149, 45]], "By the treaties a Roman may do and sell at Carthage whatever a citizen may (Polybius 3.24). Punic purple and textiles; no trade in wartime. Destroyed in 146 BCE, the site lay empty until Caesar\u2019s colony of 44."),
  emporium("Rhodes", [28.22, 36.44], ["carpathian"], ["copper", "wine"], ["oil", "garum", "bronze"], [[42, 42]], "The great carrying port of the Aegean: Cypriot copper and Rhodian wine in stamped amphorae. Cassius took and plundered the city in 42 BCE."),
  emporium("Head of the Adriatic", [12.9, 45.45], ["histria"], ["amber"], ["wine", "bronze", "finecloth"], [], "Venetic markets where Baltic amber reaches the sea after its long road south."),
  emporium("Syracuse", [15.29, 37.06], ["pachynus"], ["wine", "cloth"], ["timber", "iron", "bronze"], [[264, 263], [214, 212]], "Hiero\u2019s kingdom was Rome\u2019s friend from 263 BCE to his death; the city went over to Carthage in 214 and fell to Marcellus in 212. Afterwards it is the seat of the governor of Sicily."),
  emporium("Tarentum", [17.23, 40.47], ["tarentine"], ["cloth", "dye"], ["iron", "timber", "arms"], [[282, 272], [212, 209]], "Fine wool and purple from the shellfish of its inner sea. Hannibal held the town from 212 BCE until Fabius retook it in 209."),
  emporium("Gades", [-6.29, 36.53], ["gades"], ["tin", "salt"], ["wine", "oil", "finecloth"], [[264, 241], [218, 206]], "The Phoenician city beyond the Pillars: salt fish, and tin from the Atlantic coasts. A Carthaginian base until it came over to Rome in 206 BCE."),
  emporium("Athens", [23.64, 37.94], ["saronic"], ["oil"], ["wine", "garum", "timber"], [[87, 86]], "Attic oil and the trade of the Piraeus. Sulla besieged the city and burned the port in 87\u201386 BCE."),
  emporium("Delos", [25.27, 37.4], ["cyclades"], ["dye", "copper", "cloth"], ["oil", "wine", "arms"], [[88, 87], [69, 30]], "Apollo\u2019s island, where the traders of the Aegean and of Italy meet; a free port under Athens from 166 BCE. Mithridates\u2019 forces sacked it in 88 and pirates again in 69, and it did not recover."),
  emporium("Ephesus", [27.34, 37.94], ["icaria"], ["cloth", "dye"], ["wine", "oil", "bronze"], [[88, 85]], "The chief port of Asia, at the end of the road from the interior. In 88 BCE Mithridates had the Italians of the province killed; no Roman traded here until Sulla\u2019s peace."),
  emporium("Alexandria", [29.9, 31.2], ["pharos"], ["cloth", "dye"], ["wine", "oil", "timber", "tin"], [[48, 47]], "The Ptolemies\u2019 capital, in friendship with Rome since 273 BCE: linen and the goods of the Red Sea. Caesar fought through its streets in 48\u201347."),
  emporium("Tyre", [35.2, 33.27], ["phoenicia"], ["dye", "cloth"], ["wine", "tin", "iron"], [[192, 188]], "Purple of the true Tyrian dye and Sidonian glass. A Seleucid city: closed to Romans during the war with Antiochus.")
]);
var SPECIALTIES = Object.freeze(["wine", "oil", "salt", "cloth"]);
var GODS = Object.freeze({
  jupiter: { name: "Jupiter Optimus Maximus", gift: "A Capitolium on the Roman pattern. Visitors from the city notice it, and your friends there speak of the town more often." },
  juno: { name: "Juno", gift: "The matrons keep her festival and look to mothers and the newborn among the poor." },
  minerva: { name: "Minerva", gift: "The craftsmen meet at her temple and pay their dues to the town there." },
  mars: { name: "Mars", gift: "The dilectus musters at his altar. Men called out in an emergency go with less grumbling." },
  ceres: { name: "Ceres", gift: "The plebs keep her cult and her games, and the common households count the temple as theirs." },
  neptune: { name: "Neptune", gift: "Fishermen and boat-owners keep his feast and mend their boats together before the season." },
  mercury: { name: "Mercury", gift: "Traders swear their bargains at his altar and tithe on a good venture." },
  hercules: { name: "Hercules", gift: "Merchants passing on the roads leave him a tenth, as they do at the Great Altar in Rome." },
  diana: { name: "Diana", gift: "Neighbouring towns send delegations to a shared grove, as the Latins did at Aricia." },
  aesculapius: { name: "Aesculapius", gift: "The sick sleep in his precinct and attendants nurse them. His cult came to Rome in 291 BCE.", fromYearBCE: 291 }
});
var GREEK_GODS = Object.freeze({
  jupiter: { name: "Zeus", gift: "The city\u2019s greatest temple. The governor\u2019s people and visiting Romans notice it, and your friends at Rome speak of the town more often." },
  juno: { name: "Hera", gift: "The married women keep her festival and look to mothers and the newborn among the poor." },
  minerva: { name: "Athena", gift: "The craftsmen meet at her temple and pay their dues to the city there." },
  mars: { name: "Ares", gift: "Men called out in an emergency muster at his altar and go with less grumbling." },
  ceres: { name: "Demeter and Kore", gift: "The two goddesses of the island. The common households count the temple as theirs." },
  neptune: { name: "Poseidon", gift: "Fishermen and boat-owners keep his feast and mend their boats together before the season." },
  mercury: { name: "Hermes", gift: "Traders swear their bargains at his altar and tithe on a good venture." },
  hercules: { name: "Heracles", gift: "The city\u2019s own god since he passed this way with the cattle of Geryon: yearly sacrifice and games, and Iolaus honoured beside him. Travellers on the roads stop at his precinct." },
  diana: { name: "Artemis", gift: "Neighbouring towns send delegations to a shared sanctuary and its festival." },
  aesculapius: { name: "Asklepios", gift: "The sick sleep in his precinct and attendants nurse them." }
});
var godOf = (w, id2) => (greekCity(w) ? GREEK_GODS : GODS)[id2];
var TENANT_FAMILIES = Object.freeze({
  default: ["Aelia\u2019s family", "The household of Dama", "Lucius\u2019 household"],
  agyrium: ["Thaleia\u2019s household", "The family of Damon", "Myrto\u2019s family"],
  aquileia: ["Vesna\u2019s family", "The household of Attius", "Tertia\u2019s household"],
  paestum: ["The family of Nika", "The household of Statius", "Mara\u2019s family"],
  tarraco: ["The household of Bilos", "Tertia\u2019s family", "The family of Edekon"],
  carteia: ["The household of Hanno", "Tertia\u2019s family", "The family of Attenes"],
  narbo: ["The family of Bitu", "The household of Marcus", "Litavia\u2019s family"],
  corinth: ["The household of Philinos", "Eutychia\u2019s family", "The family of Babbius"],
  placentia: ["The family of Banna", "The household of Gaius", "Secunda\u2019s family"]
});
var GOD_IDS = Object.freeze(Object.keys(GODS));
var ROMANS = Object.freeze(["Marcus Claudius", "Lucius Aemilius", "Publius Sempronius", "Gnaeus Fulvius", "Titus Quinctius", "Gaius Valerius", "Aulus Postumius", "Quintus Caecilius"]);
var REQUESTS = Object.freeze({
  relief: { cost: 25, label: "Send troops", text: "A praetor\u2019s cohort guards the town for 60 days: defence +40." },
  grain: { cost: 15, label: "Send grain", text: "600 grain from the public stores at Rome." },
  colonists: { cost: 30, label: "Enrol colonists", text: "Forty new settling families." },
  funds: { cost: 20, label: "Grant funds", text: "500 coins for public works." },
  sanction: { cost: 30, label: "Sanction war and treaties", text: "For two years you may make war, peace and alliances with the peoples on your borders." }
});
var PEOPLE_ACTS = Object.freeze(["gifts", "parley", "raid", "demand", "trade", "enlist", "alliance", "war", "peace", "dues-light", "dues-custom", "dues-heavy", "hear", "works", "settle", "hospitium"]);
var HAMLET_ACTS = Object.freeze(PEOPLE_ACTS.slice(9));
var DUES = Object.freeze([{ grain: 5, temper: 2 }, { grain: 10, temper: 0 }, { grain: 20, temper: -3 }]);
var HOSPITIUM = 150;
var SETTLERS = 10;
var SETTLE_COST = 40;
var QUARTERED_DEFENCE = 40;
var STANCES = Object.freeze(["hostile", "truce", "friendly", "tributary", "ally"]);
var MAX_GARRISON = 200;
var TUMULTUS_DAYS = 30;
var SCRIPTED_WINDOW = 120;
var DAMAGE = 40;
function initializeRealm(w) {
  const town = townOf(w.options.scenario), patron = PATRONS2[w.options.scenario] ?? "Publius Aelius", friends = [{ name: patron, favour: 40 }];
  for (let i = 0, k = roll(w, "realm-friend", 0, ROMANS.length); friends.length < 3; i++) {
    const name = ROMANS[(k + i * 3) % ROMANS.length];
    if (!friends.some((f) => f.name === name)) friends.push({ name, favour: friends.length === 1 ? 20 : 10 });
  }
  w.settlement.realm = {
    fleet: { fishing: landing(w) ? 2 : 0, barge: 0, merchant: 0, warship: 0 },
    yard: [],
    voyages: [],
    nextVoyage: 0,
    routes: [],
    glut: Array(w.neighbors.length + EMPORIA.length).fill(0),
    garrison: 0,
    auxilia: 0,
    auxiliaUntil: 0,
    tumultusUntil: 0,
    tumultusLast: -YEAR6,
    reliefUntil: 0,
    sanctionUntil: 0,
    lent: { men: 0, until: 0 },
    quartered: 0,
    enrolled: 0,
    municipium: false,
    sacra: "customary",
    peoples: (town?.peoples ?? []).map((p, i) => {
      const [stance, strength] = eraOf(w.options)?.peoples?.[i] ?? [p.stance, p.strength];
      return { id: i, stance, strength, truceUntil: stance === "truce" ? YEAR6 : 0, raided: -YEAR6, trade: false, dues: 1, temper: 50, heard: -YEAR6, worked: -YEAR6, client: false };
    }),
    rome: { influence: 20, friends, envoy: -YEAR6 },
    houses: createTownHouses(w),
    inscriptions: [],
    dedications: [],
    vow: null,
    event: null,
    tally: { catch: 0, voyages: 0, caravans: 0, visitors: 0, dues: 0, raids: 0 },
    book: []
  };
  initializeTenants(w);
  w.settlement.realm.house = createHouse(w);
  for (const o of w.society.offices) o.nextElection = o.termStart + termOf(w, o, o.termStart);
}
var peopleDef = (w, i) => townOf(w.options.scenario)?.peoples?.[i] ?? null;
var ridingDays = (w, neighbor) => Math.ceil(w.neighbors[neighbor].distance / 15) + 1;
function errandDays(w, c3) {
  switch (c3.type) {
    case "realm.rome":
      return 2 * (townOf(w.options.scenario)?.romeDays ?? 3);
    case "realm.people": {
      const from = peopleDef(w, c3.people).from;
      return from === "sea" ? 12 : ridingDays(w, from) + 2;
    }
    case "festival":
      return 8;
    default:
      return ridingDays(w, c3.neighbor);
  }
}
var idle = (w, kind2) => w.settlement.realm.fleet[kind2] - w.settlement.realm.voyages.filter((v) => v.carrier === kind2).length;
var muleBusy = (w) => w.settlement.realm.voyages.filter((v) => v.carrier === "caravan").reduce((n, v) => n + Math.ceil(Math.max(v.quantity, v.backQuantity) / 20), 0);
var deity = (w, id2) => w.settlement.realm.dedications.some((d) => d.god === id2);
var favoured = (w, id2) => w.settlement.realm.dedications.some((d) => d.god === id2 && functioning(w.map.tiles[d.tile]));
var treatyAuthority = (w) => !!townOf(w.options.scenario)?.treaty || w.settlement.realm.sanctionUntil > w.day;
var realmLabor = (w) => {
  const r = w.settlement?.realm;
  return r ? r.garrison + (r.lent.until > w.day ? r.lent.men : 0) + (r.tumultusUntil > w.day ? Math.floor(w.baseLabor / 2) : 0) + (w.settlement.world?.threats[0]?.sally ?? 0) : 0;
};
function defenceParts(w, t) {
  const r = w.settlement?.realm;
  if (!r) return [];
  return [
    ["garrison", Math.floor(r.garrison / 2)],
    ["auxilia", r.auxiliaUntil > w.day ? r.auxilia : 0],
    ["arms", Math.min(20, Math.floor(publicStock(w, "arms") / 10))],
    ["wall", 8 * Math.min(5, working(w, ["wall"]))],
    ["relief", r.reliefUntil > w.day ? 40 : 0],
    ["tumultus", r.tumultusUntil > w.day ? 60 : 0],
    ["warship", t?.from === "sea" ? 15 * r.fleet.warship : 0],
    ["allies", 10 * r.peoples.filter((p) => p.stance === "ally").length],
    ["army", r.quartered > w.day ? QUARTERED_DEFENCE : 0],
    ["enrolled", Math.min(10, Math.floor(r.enrolled / 20))],
    ["villages", 5 * r.peoples.filter((p) => p.temper >= 70 && p.stance !== "hostile" && peopleDef(w, p.id).subject).length]
  ];
}
var realmDefence = (w, t) => defenceParts(w, t).reduce((n, [, v]) => n + v, 0);
var markets = (w) => working(w, ["market", "macellum"]) + 2 * working(w, ["emporium"]);
var landing = (w) => working(w, ["landing", "harbor", "fishery"]) > 0;
function marketOf(w, m) {
  const n = w.neighbors.length;
  return m < n ? { name: w.neighbors[m].name, offers: [SPECIALTIES[m % 4]], seeks: [], distant: false } : { ...EMPORIA[m - n], distant: true };
}
function passage2(w, m, mode) {
  if (m < w.neighbors.length) return routeTo(w, m, mode)?.travelDays ?? null;
  const e = EMPORIA[m - w.neighbors.length], year2 = yearOf(w);
  return mode === "sea" && w.routes.some((r) => r.type === "sea" && r.open && r.closedUntil <= w.day) && !e.closed.some(([from, to]) => year2 <= from && year2 >= to) ? e.days[w.options.scenario] ?? e.days.default : null;
}
function cargoValue(w, m, good, quantity) {
  const r = w.settlement.realm, n = w.neighbors[m], e = marketOf(w, m);
  const markup = (n ? 120 + Math.min(60, Math.floor(n.distance / 4)) + (r.routes.includes(m) ? 15 : 0) : 150 + (e.seeks.includes(good) ? 40 : 0)) + (favoured(w, "mercury") ? 10 : 0) - r.glut[m];
  return Math.floor(quantity * w.logistics.market.prices[good] * Math.max(40, markup) / 100);
}
var importCost = (w, good, quantity) => Math.floor(quantity * w.logistics.market.prices[good] * 7 / 10);
var carrierFee = (w, m, load) => 12 + Math.ceil(load * (m < w.neighbors.length ? 2 : 3) / 10);
var routeTo = (w, neighbor, type) => w.routes.find((r) => r.from === neighbor && r.type === type && r.open && r.closedUntil <= w.day) ?? null;
var int4 = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
var fail6 = (code, message) => ({ ok: false, code, message });
function realmSyntax(c3, w) {
  const keys = Object.keys(c3).sort().join(), n = w.neighbors.length, peoples = w.settlement?.realm?.peoples.length ?? 0;
  switch (c3.type) {
    case "realm.vessel":
      return keys === "kind,type" && Object.hasOwn(VESSELS, c3.kind);
    case "realm.voyage":
      return keys === "back,backQuantity,good,hired,market,mode,quantity,type" && Object.hasOwn(CARRIERS, c3.mode) && int4(c3.market, 0, n + EMPORIA.length - 1) && typeof c3.hired === "boolean" && (c3.good === "" ? c3.quantity === 0 : CARGO.includes(c3.good) && int4(c3.quantity, 10, 200)) && (c3.back === "" ? c3.backQuantity === 0 : IMPORTS.includes(c3.back) && int4(c3.backQuantity, 10, 200)) && c3.quantity + c3.backQuantity > 0;
    case "realm.route":
      return keys === "neighbor,type" && int4(c3.neighbor, 0, n - 1);
    case "realm.garrison":
      return keys === "size,type" && int4(c3.size, 0, MAX_GARRISON);
    case "realm.tumultus":
      return keys === "type";
    case "realm.people":
      return keys === "act,people,type" && int4(c3.people, 0, peoples - 1) && PEOPLE_ACTS.includes(c3.act);
    case "realm.dedicate":
      return keys === "god,tile,type" && GOD_IDS.includes(c3.god) && int4(c3.tile, 0, w.map.tiles.length - 1);
    case "realm.vow":
      return keys === "act,type" && ["make", "fulfil"].includes(c3.act);
    case "realm.rome":
      return keys === "act,friend,type" && ["gift", "envoy", ...Object.keys(REQUESTS)].includes(c3.act) && int4(c3.friend, 0, 2);
    case "realm.house":
      return keys === "act,house,member,type" && HOUSE_ACTS.includes(c3.act) && Number.isSafeInteger(c3.member) && c3.member >= -1 && c3.member < 1e5 && typeof c3.house === "string" && c3.house.length <= 40;
    case "realm.sacra":
      return keys === "plan,type" && SACRA.includes(c3.plan);
    case "realm.enrol":
      return keys === "count,type" && int4(c3.count, 5, 200) && c3.count % 5 === 0;
    default:
      return false;
  }
}
function realmIssue(w, c3) {
  const r = w.settlement.realm, a = w.authority;
  switch (c3.type) {
    case "realm.vessel": {
      const v = VESSELS[c3.kind];
      if (!a.construct || !a.spend) return fail6("AUTHORITY", "Your office cannot commission boats.");
      if (c3.kind === "warship" && !a.levy) return fail6("AUTHORITY", "Only an office that can levy men may fit out a warship.");
      if (!working(w, v.yard === "shipyard" ? ["shipyard"] : ["landing", "harbor", "shipyard", "fishery"])) return fail6("YARD", v.yard === "shipyard" ? "Sea-going ships need a working shipyard." : "Boats are built at a landing, quay or shipyard.");
      if (c3.kind === "barge" && !w.routes.some((x) => x.type === "river")) return fail6("WATER", "Barges need a river route.");
      if ((c3.kind === "merchant" || c3.kind === "warship") && !w.routes.some((x) => x.type === "sea")) return fail6("WATER", "This town has no sea route.");
      if (r.fleet[c3.kind] + r.yard.filter((y) => y.kind === c3.kind).length >= v.cap) return fail6("LIMIT", `The town can keep at most ${v.cap} of these.`);
      if (r.yard.length >= 2) return fail6("YARD", "Two hulls are already on the slipways.");
      return w.treasury < v.coins || w.timber < v.timber ? fail6("RESOURCES", `${v.name}: ${v.coins} coins and ${v.timber} timber.`) : null;
    }
    case "realm.voyage": {
      const carrier = CARRIERS[c3.mode], market = marketOf(w, c3.market), load = Math.max(c3.quantity, c3.backQuantity), water = c3.mode !== "road";
      if (!a.trade) return fail6("AUTHORITY", "Your office cannot send out trade.");
      if (passage2(w, c3.market, c3.mode) === null) return fail6("ROUTE", market.distant ? `No ship can reach ${market.name} now: it needs an open sea route and peace with that port.` : `No open ${c3.mode} route to ${market.name}.`);
      if (c3.hired) {
        if (water ? !landing(w) : !markets(w)) return fail6(water ? "LANDING" : "MARKET", water ? "Shipmasters for hire put in only at a working landing or harbour." : "Muleteers for hire gather at a working market.");
        if (load > HIRED_HOLD[c3.mode]) return fail6("LIMIT", `A hired carrier takes at most ${HIRED_HOLD[c3.mode]}.`);
      } else if (carrier === "caravan") {
        if (!markets(w)) return fail6("MARKET", "A caravan is made up at a working market.");
        if (load > CARAVAN_HOLD) return fail6("LIMIT", `A caravan carries at most ${CARAVAN_HOLD}.`);
        if ((w.settlement.world?.mules ?? 0) - muleBusy(w) < Math.ceil(load / 20)) return fail6("MULES", `${Math.ceil(load / 20)} free public mules are needed (one for every 20 units).`);
      } else {
        if (idle(w, carrier) < 1) return fail6("VESSEL", `No ${VESSELS[carrier].name.toLowerCase()} is free in port.`);
        if (load > VESSELS[carrier].hold) return fail6("LIMIT", `A ${VESSELS[carrier].name.toLowerCase()} carries at most ${VESSELS[carrier].hold}.`);
      }
      if (r.voyages.length >= MAX_VOYAGES) return fail6("LIMIT", `${MAX_VOYAGES} ventures are already under way.`);
      if (c3.back && !market.offers.includes(c3.back)) return fail6("OFFER", `${market.name} does not sell ${c3.back}.`);
      if (c3.quantity && publicStock(w, c3.good) < c3.quantity) return fail6("STOCK", `The public stores hold only ${publicStock(w, c3.good)} ${c3.good}.`);
      const coins = (c3.hired ? carrierFee(w, c3.market, c3.quantity + c3.backQuantity) : 0) + (c3.back ? importCost(w, c3.back, c3.backQuantity) : 0);
      return coins && (!a.spend || w.treasury < coins) ? fail6("FUNDS", `This venture needs ${coins} coins on departure and spending authority.`) : null;
    }
    case "realm.route": {
      const rel = w.settlement.world?.relations[c3.neighbor];
      if (!a.trade || !a.spend) return fail6("AUTHORITY", "Your office cannot conclude trade agreements.");
      if (r.routes.includes(c3.neighbor)) return fail6("OPEN", "A trade route to this town is already open.");
      if (!w.routes.some((x) => x.from === c3.neighbor && x.open)) return fail6("ROUTE", "No road, river or sea route reaches this town.");
      if (rel && rel.trust < 45) return fail6("TRUST", `${w.neighbors[c3.neighbor].name} does not trust you enough (45 needed, ${rel.trust} now).`);
      return w.treasury < 150 ? fail6("FUNDS", "Guest-gifts for the agreement cost 150 coins.") : null;
    }
    case "realm.garrison":
      if (!a.levy) return fail6("AUTHORITY", "Your office cannot raise a garrison.");
      return c3.size > r.garrison && c3.size - r.garrison > w.labor ? fail6("LABOR", `Only ${w.labor} free hands can be called up.`) : null;
    case "realm.tumultus":
      if (!a.levy) return fail6("AUTHORITY", "Your office cannot call a dilectus.");
      if (!w.settlement.world?.threats.length && !w.living?.war) return fail6("PEACE", "A tumultus is declared only when an enemy is near or at war.");
      return w.day < r.tumultusLast + YEAR6 ? fail6("RECENT", "The men were called out within the year; another call would empty the fields.") : null;
    case "realm.people":
      return peopleIssue(w, c3);
    case "realm.dedicate": {
      const t = w.map.tiles[c3.tile], g = GODS[c3.god];
      if (!a.ritual) return fail6("AUTHORITY", "Your office cannot dedicate temples.");
      if (getBuildings(w)[t.building?.type]?.role !== "temple" || !functioning(t)) return fail6("TEMPLE", "Choose a standing temple.");
      if (r.dedications.some((d) => d.tile === c3.tile)) return fail6("DEDICATED", "This temple is already dedicated.");
      if (deity(w, c3.god)) return fail6("DEDICATED", `${g.name} already has a temple here.`);
      return g.fromYearBCE && yearOf(w) > g.fromYearBCE ? fail6("ERA", `The cult of ${g.name} reaches Rome only in ${g.fromYearBCE} BCE.`) : null;
    }
    case "realm.vow":
      if (!a.ritual) return fail6("AUTHORITY", "Your office cannot vow for the town.");
      if (c3.act === "make") return r.vow ? fail6("VOW", "A vow is already owed.") : !w.settlement.world?.threats.length && !w.settlement.world?.epidemic && !w.living?.war ? fail6("PEACE", "Vows are made in danger: war, raiders or pestilence.") : null;
      return !r.vow ? fail6("VOW", "No vow is owed.") : !a.spend || w.treasury < 300 ? fail6("FUNDS", "Games and a dedication cost 300 coins.") : null;
    case "realm.rome": {
      const q = REQUESTS[c3.act];
      if (c3.act === "gift") return !a.spend || w.treasury < 100 ? fail6("FUNDS", "A worthy gift costs 100 coins.") : null;
      if (c3.act === "envoy") return w.day < r.rome.envoy + 180 ? fail6("RECENT", "An embassy went within the half-year.") : w.treasury < 60 ? fail6("FUNDS", "An embassy costs 60 coins.") : null;
      if (r.rome.friends[c3.friend].favour < 30) return fail6("FAVOUR", `${r.rome.friends[c3.friend].name} will not speak for you (favour 30 needed).`);
      if (c3.act === "sanction" && townOf(w.options.scenario)?.treaty) return fail6("AUTHORITY", "Your commission already empowers you to treat.");
      if (c3.act === "sanction" && !r.peoples.length) return fail6("PEOPLES", "No independent peoples border this town.");
      return r.rome.influence < q.cost ? fail6("INFLUENCE", `This needs ${q.cost} influence (you have ${r.rome.influence}).`) : null;
    }
    case "realm.house":
      return houseIssue(w, c3);
    case "realm.sacra":
      return sacraIssue(w, c3);
    case "realm.enrol":
      return enrolIssue(w, c3);
    default:
      return fail6("MALFORMED", "Unknown realm command.");
  }
}
function peopleIssue(w, c3) {
  const r = w.settlement.realm, p = r.peoples[c3.people], d = peopleDef(w, c3.people), a = w.authority, recent = w.day - p.raided < YEAR6;
  if (HAMLET_ACTS.includes(c3.act)) {
    if (!d.subject) return fail6("SUBJECT", `The ${d.name} are a people of their own, outside your territory.`);
    if (p.stance === "hostile") return fail6("STANCE", `The ${d.name} have taken to the hills against you.`);
  }
  switch (c3.act) {
    case "dues-light":
    case "dues-custom":
    case "dues-heavy":
      return !a.tax ? fail6("AUTHORITY", "Only the sitting magistrate sets what the villages owe.") : p.dues === HAMLET_ACTS.indexOf(c3.act) ? fail6("SET", "That is what they pay now.") : null;
    case "hear":
      return !a.tax ? fail6("AUTHORITY", "Only the sitting magistrate gives judgment.") : w.day - p.heard < YEAR6 / 2 ? fail6("RECENT", "You sat in judgment there within the half-year.") : null;
    case "works":
      return !a.construct ? fail6("AUTHORITY", "Only the sitting magistrate calls out labour for the town\u2019s works.") : w.day - p.worked < YEAR6 ? fail6("RECENT", "They have given their days of labour this year.") : p.temper < 30 ? fail6("TEMPER", `The ${d.name} will not come: they are too sore against the town.`) : null;
    case "settle":
      return !incolae(w) ? fail6("REGISTER", "The town keeps no register of resident foreigners.") : !a.spend || w.treasury < SETTLE_COST ? fail6("FUNDS", `House-plots and seed for ${SETTLERS} households cost ${SETTLE_COST} coins.`) : w.housing - w.population < SETTLERS + 2 ? fail6("HOUSING", `There are not houses for ${SETTLERS} more households.`) : p.strength < 10 ? fail6("STRENGTH", "Their villages are too thin to spare anyone.") : null;
    case "hospitium":
      return p.client ? fail6("CLIENT", "They are already your family\u2019s guest-friends.") : purse(w).wealth < HOSPITIUM ? fail6("FUNDS", `Gifts and a bronze token of guest-friendship cost ${HOSPITIUM} coins from the family purse.`) : null;
    case "gifts":
      return p.stance !== "hostile" ? fail6("STANCE", `The ${d.name} are not at war with you.`) : !a.spend || w.treasury < 100 + p.strength * 3 ? fail6("FUNDS", `Gifts to buy a truce cost ${100 + p.strength * 3} coins.`) : null;
    case "parley":
      return p.stance !== "hostile" ? fail6("STANCE", `The ${d.name} are not at war with you.`) : null;
    case "raid":
      if (!a.levy) return fail6("AUTHORITY", "Your office cannot lead men out.");
      if (p.stance !== "hostile") return fail6("STANCE", `The ${d.name} are not at war with you.`);
      if (!recent && !treatyAuthority(w)) return fail6("LAW", "Without the senate\u2019s sanction a raid may only answer a raid made within the year.");
      return r.garrison < 40 && r.tumultusUntil <= w.day ? fail6("MEN", "A raid needs a garrison of 40 or a tumultus.") : null;
    case "demand":
      return !["hostile", "truce"].includes(p.stance) ? fail6("STANCE", "Only a beaten enemy pays tribute.") : p.strength >= 25 ? fail6("STRENGTH", `The ${d.name} are too strong to submit (strength ${p.strength}; under 25 needed).`) : !treatyAuthority(w) ? fail6("LAW", "Imposing tribute needs the senate\u2019s sanction or a prefect\u2019s commission.") : null;
    case "trade":
      return p.trade ? fail6("OPEN", "Trade is already open.") : !["friendly", "tributary", "ally"].includes(p.stance) ? fail6("STANCE", `The ${d.name} will not trade while at odds with you.`) : !a.trade ? fail6("AUTHORITY", "Your office cannot open trade.") : null;
    case "enlist":
      return !["friendly", "ally"].includes(p.stance) ? fail6("STANCE", `The ${d.name} will not serve you.`) : r.auxiliaUntil > w.day ? fail6("SERVING", "Auxiliaries are already serving.") : !a.levy || !a.spend || w.treasury < 150 ? fail6("FUNDS", "Pay for 30 auxiliaries for half a year: 150 coins.") : null;
    case "alliance":
      return p.stance !== "friendly" ? fail6("STANCE", "Only a friendly people can become allies.") : !treatyAuthority(w) ? fail6("LAW", "An alliance needs the senate\u2019s sanction or a prefect\u2019s commission.") : null;
    case "war":
      return p.stance === "hostile" ? fail6("STANCE", "You are already at war.") : !treatyAuthority(w) ? fail6("LAW", "Only the senate, or a prefect with its commission, declares war.") : null;
    case "peace":
      return p.stance !== "hostile" && p.stance !== "truce" ? fail6("STANCE", "You are not at war.") : !treatyAuthority(w) ? fail6("LAW", "Peace needs the senate\u2019s sanction or a prefect\u2019s commission; buy a truce instead.") : null;
    default:
      return fail6("MALFORMED", "Unknown act.");
  }
}
function executeRealm(w, c3, ctx) {
  const r = w.settlement.realm, report3 = (...a) => ctx.report?.(...a);
  switch (c3.type) {
    case "realm.vessel": {
      const v = VESSELS[c3.kind];
      w.treasury -= v.coins;
      w.timber -= v.timber;
      consumeCommodity(w, "timber", v.timber);
      r.yard.push({ kind: c3.kind, ready: w.day + v.days });
      report3("economy", `${v.name} laid down`, `The hull will be ready in ${v.days} days.`);
      return;
    }
    case "realm.voyage": {
      const market = marketOf(w, c3.market), days = 2 * passage2(w, c3.market, c3.mode) + 2, value = c3.quantity ? cargoValue(w, c3.market, c3.good, c3.quantity) : 0;
      const fee = c3.hired ? carrierFee(w, c3.market, c3.quantity + c3.backQuantity) : 0, cost = c3.back ? importCost(w, c3.back, c3.backQuantity) : 0;
      if (c3.quantity) {
        changePublic(w, c3.good, -c3.quantity);
        consumeCommodity(w, c3.good, c3.quantity);
        r.glut[c3.market] = Math.min(60, r.glut[c3.market] + Math.ceil(c3.quantity / 10));
      }
      w.treasury -= fee + cost;
      r.voyages.push({ id: r.nextVoyage++, carrier: c3.hired ? "hired" : CARRIERS[c3.mode], mode: c3.mode, market: c3.market, good: c3.good, quantity: c3.quantity, value, back: c3.back, backQuantity: c3.backQuantity, returns: w.day + days });
      const out = c3.quantity ? `${c3.quantity} ${c3.good} for ${market.name}, expected to fetch ${value} coins` : `In ballast for ${market.name}`, home = c3.back ? `; ${c3.backQuantity} ${c3.back} to come home (${cost} coins)` : "";
      report3("economy", c3.mode === "road" ? "A caravan sets out" : "A cargo sails", `${out}${home}${fee ? `; carrier\u2019s fee ${fee}` : ""}. Back in ${days} days.`);
      return;
    }
    case "realm.route": {
      w.treasury -= 150;
      r.routes.push(c3.neighbor);
      r.routes.sort((a, b) => a - b);
      const rel = w.settlement.world?.relations[c3.neighbor];
      if (rel) rel.trust = clamp(rel.trust + 5, 0, 100);
      report3("economy", `Trade route to ${w.neighbors[c3.neighbor].name}`, `Merchants will come and go each month, paying dues at the market and bringing ${SPECIALTIES[c3.neighbor % 4]}.`, "significant");
      return;
    }
    case "realm.garrison": {
      const before = r.garrison;
      r.garrison = c3.size;
      ctx.refresh?.();
      report3("administration", c3.size > before ? "The garrison is reinforced" : "Men stood down", `${c3.size} men now stand guard. They eat ${Math.ceil(c3.size / 2)} grain a month and do no farm work.`);
      return;
    }
    case "realm.tumultus": {
      r.tumultusUntil = w.day + TUMULTUS_DAYS;
      r.tumultusLast = w.day;
      if (!favoured(w, "mars")) bump(w, [-4, -2, 0]);
      ctx.refresh?.();
      report3("administration", "Tumultus declared", `Every man able to bear arms is called out for ${TUMULTUS_DAYS} days, without exemptions: defence +60, and half the town\u2019s labour stands idle.`, "urgent");
      return;
    }
    case "realm.people": {
      executePeople(w, c3, ctx);
      return;
    }
    case "realm.dedicate": {
      r.dedications.push({ tile: c3.tile, god: c3.god });
      r.dedications.sort((a, b) => a.tile - b.tile);
      bump(w, [0, 0, 4]);
      report3("religion", `Temple dedicated to ${godOf(w, c3.god).name}`, godOf(w, c3.god).gift, "significant");
      return;
    }
    case "realm.vow": {
      if (c3.act === "make") {
        r.vow = { due: w.day + YEAR6 };
        bump(w, [2, 0, 3]);
        report3("religion", "A vow for the town", "Before the assembled people the magistrate vows games and a gift to the gods if the town comes through. The town takes heart. Pay 300 coins within the year.", "significant");
      } else {
        w.treasury -= 300;
        r.vow = null;
        bump(w, [3, 0, 6]);
        report3("religion", "The vow is paid", "Games are held and a gift set up in the temple. The priests are content.");
      }
      return;
    }
    case "realm.rome": {
      executeRome(w, c3, ctx);
      return;
    }
    case "realm.house": {
      executeHouse(w, c3, ctx);
      return;
    }
    case "realm.sacra": {
      executeSacra(w, c3, ctx);
      return;
    }
    case "realm.enrol": {
      executeEnrol(w, c3, ctx);
      return;
    }
  }
}
function executePeople(w, c3, ctx) {
  const r = w.settlement.realm, p = r.peoples[c3.people], d = peopleDef(w, c3.people), report3 = (...a) => ctx.report?.(...a);
  switch (c3.act) {
    case "gifts":
      w.treasury -= 100 + p.strength * 3;
      p.stance = "truce";
      p.truceUntil = w.day + 2 * YEAR6;
      report3("region", `Truce with the ${d.name}`, "Gifts and hostages buy two years of peace.", "significant");
      break;
    case "parley": {
      const defence = 10 + realmDefence(w);
      if (defence >= p.strength) {
        p.stance = "truce";
        p.truceUntil = w.day + YEAR6;
        report3("region", `The ${d.name} agree a truce`, "Seeing the town armed, their elders accept a year\u2019s truce.", "significant");
      } else {
        p.strength = Math.min(90, p.strength + 5);
        report3("region", `The ${d.name} send the envoys back`, `They judge the town weak (defence ${defence} against their ${p.strength}).`, "significant");
      }
      break;
    }
    case "raid": {
      const force = Math.floor(r.garrison / 2) + (r.tumultusUntil > w.day ? 40 : 0) + Math.min(20, Math.floor(publicStock(w, "arms") / 10)) + roll(w, "realm-raid", w.day * 8 + c3.people, 31);
      r.tally.raids++;
      if (force > p.strength) {
        const plunder = p.strength * 4;
        w.treasury += plunder;
        p.strength = Math.max(5, p.strength - 15);
        bump(w, [3, 2, 0]);
        report3("region", `Raid on the ${d.name}`, `The column burns their villages and drives off cattle: ${plunder} coins of plunder. Their strength falls to ${p.strength}.`, "significant");
      } else {
        r.garrison -= Math.floor(r.garrison / 4);
        p.strength = Math.min(90, p.strength + 5);
        bump(w, [-3, -1, 0]);
        ctx.refresh?.();
        report3("region", `The raid on the ${d.name} fails`, "Ambushed in the hills, the column comes home with dead and wounded.", "urgent");
      }
      break;
    }
    case "demand":
      p.stance = "tributary";
      report3("region", `The ${d.name} submit`, `They will pay ${60 + p.strength * 3} coins a year.`, "significant");
      break;
    case "trade":
      p.trade = true;
      report3("economy", `Trade with the ${d.name}`, "Their hides and wool reach the market: 8 leather and 6 coins of dues a month.");
      break;
    case "enlist":
      w.treasury -= 150;
      r.auxilia = 30;
      r.auxiliaUntil = w.day + YEAR6 / 2;
      report3("administration", `Auxiliaries from the ${d.name}`, "Thirty warriors serve the town for half a year: defence +30.");
      break;
    case "alliance":
      p.stance = "ally";
      report3("region", `Alliance with the ${d.name}`, "They will fight beside the town: defence +10, and no raids.", "significant");
      break;
    case "war":
      p.stance = "hostile";
      p.trade = false;
      report3("region", `War with the ${d.name}`, "The town declares war.", "urgent");
      break;
    case "peace":
      p.stance = "friendly";
      p.truceUntil = 0;
      report3("region", `Peace with the ${d.name}`, "A treaty ends the war.", "significant");
      break;
    case "dues-light":
    case "dues-custom":
    case "dues-heavy": {
      p.dues = HAMLET_ACTS.indexOf(c3.act);
      report3("region", `Dues of the ${d.name}`, `For the ager publicus they hold they will bring ${Math.floor(p.strength * DUES[p.dues].grain / 10)} grain a month${p.dues === 2 ? ". They say it is more than the land bears" : p.dues ? ", as is customary" : ", a token of whose land it is"}.`);
      break;
    }
    case "hear":
      p.heard = w.day;
      p.temper = Math.min(100, p.temper + 10);
      bump(w, [1, 0, 0]);
      report3("region", `Judgment among the ${d.name}`, "You sit for two days under their oak: boundary stones, a debt, a stolen ox. Those the town had in chains for small wrongs are let go.");
      break;
    case "works":
      p.worked = w.day;
      p.temper -= 8;
      w.timber += 30;
      w.stone += 20;
      produceCommodity(w, "timber", 30);
      produceCommodity(w, "stone", 20);
      report3("administration", `The ${d.name} give their days of labour`, "Five days a man and three a yoke of oxen, as those who hold land in the territory owe: they cut and cart 30 timber and 20 stone for the town\u2019s works.");
      break;
    case "settle": {
      w.treasury -= SETTLE_COST;
      p.strength -= 2;
      p.temper = Math.min(100, p.temper + 5);
      for (const x of [incolae(w), w.society.aggregate.find((g) => g.id === 0), w.cohorts[0]]) {
        x.count += SETTLERS;
        x.wealth += SETTLERS * 30;
      }
      if (w.living) {
        w.living.ages[1] += SETTLERS - 2;
        w.living.ages[0] += 2;
        w.living.tally.arrivals += SETTLERS;
      }
      ctx.refresh?.();
      report3("population", `${SETTLERS} households of the ${d.name} move into the town`, "They are entered as resident foreigners: free, taxed and liable for the town\u2019s works, but without the vote until they are enrolled.");
      break;
    }
    case "hospitium":
      pay(w, HOSPITIUM);
      p.client = true;
      p.temper = Math.min(100, p.temper + 15);
      report3("region", `Guest-friendship with the ${d.name}`, "Your house and their elders exchange tokens. They will bring your family a gift each year, and look to it against any magistrate who presses them too hard.", "significant");
      break;
  }
}
function executeRome(w, c3, ctx) {
  const r = w.settlement.realm, f = r.rome.friends[c3.friend], report3 = (...a) => ctx.report?.(...a);
  if (c3.act === "gift") {
    w.treasury -= 100;
    f.favour = Math.min(100, f.favour + 8);
    r.rome.influence = Math.min(100, r.rome.influence + 2);
    report3("politics", `A gift for ${f.name}`, `Favour ${f.favour}.`);
    return;
  }
  if (c3.act === "envoy") {
    w.treasury -= 60;
    r.rome.envoy = w.day;
    r.rome.influence = Math.min(100, r.rome.influence + 5);
    for (const x of r.rome.friends) x.favour = Math.min(100, x.favour + 2);
    report3("politics", "Envoys to the senate", "Your envoys are heard and your friends greet them.");
    return;
  }
  const q = REQUESTS[c3.act];
  r.rome.influence -= q.cost;
  f.favour = Math.max(0, f.favour - 5);
  if (c3.act === "relief") r.reliefUntil = w.day + 60;
  else if (c3.act === "grain") {
    w.grain += 600;
    w.stats.grainLedger.imports += 600;
  } else if (c3.act === "colonists") {
    const co = w.cohorts;
    co[1].count += 25;
    co[1].wealth += 25 * 80;
    co[0].count += 15;
    co[0].wealth += 15 * 30;
    ctx.refresh?.();
  } else if (c3.act === "funds") w.treasury += 500;
  else r.sanctionUntil = w.day + 2 * YEAR6;
  report3("politics", `${f.name} wins your request`, q.text, "significant");
}
var ch = (id2, label, description, o = {}) => ({ id: id2, label, description, ...o });
var quarters = (days, grain, spent) => [
  ch("houses", "Billet them on the householders", `Soldiers under every roof for ${days} days. It costs the treasury nothing; the people and the owners resent it, and something will be broken. Defence +${QUARTERED_DEFENCE} while they stay; influence +3.`, { quarter: days, damage: 1, influence: 3, support: [-6, -3, 0] }),
  ch("camp", `A camp outside the walls, fed from the granary \xB7 ${grain} grain`, `Forty men build it and serve it for a month. The soldiers spend their pay at your market: ${spent} coins. Defence +${QUARTERED_DEFENCE} while they stay; influence +5.`, { quarter: days, grain, men: 40, coins: -spent, influence: 5, support: [1, 0, 0] })
];
var REALM_PETITIONS = Object.freeze({
  "neighbour-famine": { neighbour: true, title: "Famine at {n}", text: "{n} has eaten its seed corn and asks for grain.", choices: [
    ch("send", "Send 300 grain", "A gift remembered for a generation: trust +15, influence +2.", { grain: 300, trust: 15, influence: 2 }),
    ch("sell", "Sell 300 grain", "At a fair price: coins now, trust +3.", { grain: 300, coins: -240, trust: 3 }),
    ch("refuse", "Refuse", "Keep the stores: trust \u22128.", { trust: -8 })
  ] },
  "neighbour-festival": { neighbour: true, title: "A festival at {n}", text: "{n} invites your magistrates to its festival.", choices: [
    ch("attend", "Attend with gifts \xB7 60 coins", "Trust +8; common households +2.", { coins: 60, trust: 8, support: [2, 0, 1] }),
    ch("decline", "Decline", "Trust \u22122.", { trust: -2 })
  ] },
  "portent": { title: "A prodigy", text: "Lightning has struck the temple on the citadel, and a lamb has been born with two heads. The priests ask whether the town will report it to Rome, where the senate decides which prodigies are public and how to expiate them.", choices: [
    ch("report", "Report it to the senate", "The senate accepts it as a public prodigy and the pontifices prescribe the expiation: influence +2, priests +2.", { influence: 2, support: [0, 0, 2] }),
    ch("expiate", "Expiate it here \xB7 40 coins", "The town\u2019s own priests sacrifice: priests +4, commons +1.", { coins: 40, support: [1, 0, 4] }),
    ch("ignore", "Let it pass", "The priests murmur that the gods have been slighted: priests \u22124.", { support: [0, 0, -4] })
  ] },
  "boundary-stones": { neighbour: true, title: "Boundary stones moved", text: "Farmers from {n} have moved the boundary stones of the colony\u2019s fields.", choices: [
    ch("arbitrate", "Ask Rome to arbitrate \xB7 5 influence", "The senate sends commissioners to walk the line and fix it, as the Minucii did between Genua and its neighbours in 117: trust +5, landed council +2.", { influence: -5, trust: 5, support: [0, 2, 0] }),
    ch("concede", "Concede the strip", "Landed council \u22124; trust +10.", { trust: 10, support: [0, -4, 0] }),
    ch("insist", "Reset the stones", "Landed council +3; trust \u221210, resentment +10.", { trust: -10, resentment: 10, support: [0, 3, 0] })
  ] },
  "neighbour-help": { neighbour: true, title: "{n} asks for help", text: "Raiders threaten {n}; its magistrates ask for men.", choices: [
    ch("send", "Send 40 men for a month", "Trust +15, influence +3; the men leave the fields.", { men: 40, trust: 15, influence: 3, support: [-2, 0, 0] }),
    ch("grain", "Send 150 grain instead", "Trust +6.", { grain: 150, trust: 6 }),
    ch("refuse", "Refuse", "Trust \u221210.", { trust: -10 })
  ] },
  "foreign-ship": { needs: "landing", good: true, title: "A foreign ship in port", text: "A merchant from overseas offers 60 {g} at a good price.", choices: [
    ch("buy", "Buy the cargo", "Pay four-fifths of the market price.", { buy: 60 }),
    ch("dues", "Charge harbour dues \xB7 +40 coins", "The merchant pays and sells to private buyers.", { coins: -40 }),
    ch("away", "Send it away", "Nothing changes.")
  ] },
  "caravan-arrives": { needs: "road", neighbour: true, good: true, title: "A caravan from {n}", text: "Traders from {n} arrive at the market with 50 {g}.", choices: [
    ch("buy", "Buy for the public stores", "Pay four-fifths of the market price.", { buy: 50 }),
    ch("toll", "Levy a toll \xB7 +30 coins", "Trust \u22123.", { coins: -30, trust: -3 }),
    ch("welcome", "Welcome them", "Trust +5.", { trust: 5 })
  ] },
  "people-envoys": { needs: "hostile", title: "Envoys of the {p}", text: "Envoys of the {p} come to the forum: pay, and their young men stay at home.", choices: [
    ch("pay", "Pay them off", "A year\u2019s truce for coins (100 plus 2 for each point of their strength).", { truce: true }),
    ch("refuse", "Refuse", "Their strength +5; expect raids.", { strength: 5 })
  ] },
  // Town life. Nothing here needs a neighbour; each answer trades one constituency's goodwill, coin or grain for another's.
  "grain-dealers": { title: "Dealers hold back grain", text: "With prices rising, dealers are keeping grain off the market. The aediles ask what to do (Livy 38.35 records fines on grain dealers in 189 BCE).", choices: [
    ch("fine", "Fine the hoarders \xB7 +80 coins", "The fines come to the treasury; the commons approve and the landed council does not.", { coins: -80, support: [3, -4, 0] }),
    ch("release", "Open the public granary \xB7 200 grain", "Public grain at the old price shames the dealers.", { grain: 200, support: [5, 0, 0] }),
    ch("leave", "Leave the market alone", "The owners are content; the poor go short.", { support: [-4, 2, 0] })
  ] },
  "players": { title: "Players at the gate", text: "A troupe of Oscan players offers to stage Atellan farces at the next nundinae: masks, a glutton, a hunchback and an old fool.", choices: [
    ch("hire", "Hire them for the town \xB7 40 coins", "A day of laughter for everyone.", { coins: 40, support: [3, 0, 0] }),
    ch("hat", "Let them pass the hat", "The crowd pays; the priests frown at the jokes.", { support: [1, 0, -1] }),
    ch("away", "Send them on", "The young grumble.", { support: [-1, 0, 1] })
  ] },
  "omen": { title: "A prodigy is reported", text: "A statue is said to have sweated, and a mule to have foaled. The priests want it expiated before worse follows (Livy lists such reports year by year).", choices: [
    ch("expiate", "Sacrifice full-grown victims \xB7 60 coins", "The town is calmed.", { coins: 60, support: [1, 0, 4] }),
    ch("rome", "Refer it to the pontifices at Rome \xB7 2 influence", "The proper course; the answer is slow.", { influence: -2, support: [0, 0, 2] }),
    ch("ignore", "Dismiss the story", "The priests and the fearful are offended.", { support: [-1, 0, -4] })
  ] },
  "washout": { neighbour: true, title: "The road to {n} is cut", text: "Winter rain has washed out a stretch of the road to {n}. Carts are turning back.", choices: [
    ch("men", "Send 30 men for a month", "The town mends its own road: trust +5, landed council +2.", { men: 30, trust: 5, support: [0, 2, 0] }),
    ch("contract", "Let a contract \xB7 80 coins", "A contractor does the work: trust +5.", { coins: 80, trust: 5 }),
    ch("wait", "Wait for them to mend it", "Trust \u22124; carters and owners complain.", { trust: -4, support: [-1, -2, 0] })
  ] },
  "collegium": { title: "The fullers ask for a collegium", text: "The fullers and dyers ask leave to form an association with a common chest, a feast day and a burial fund.", choices: [
    ch("patron", "Allow it and be its patron \xB7 50 coins", "Your name goes on their notice board.", { coins: 50, support: [4, 0, 1] }),
    ch("allow", "Allow it", "The trades are pleased; the council mutters about clubs.", { support: [2, -1, 0] }),
    ch("forbid", "Forbid it", "The council approves; the trades do not.", { support: [-3, 2, 0] })
  ] },
  "marriage": { neighbour: true, title: "A match with {n}", text: "A leading family of {n} proposes a marriage with one of the colony\u2019s houses and looks to the town for a gift worthy of it.", choices: [
    ch("gift", "A public gift \xB7 100 coins", "Trust +12; the landed council is flattered.", { coins: 100, trust: 12, support: [0, 3, 0] }),
    ch("bless", "Good wishes only", "Trust +3.", { trust: 3 }),
    ch("decline", "Discourage it", "Trust \u22125.", { trust: -5, support: [0, -1, 0] })
  ] },
  "schoolmaster": { title: "A Greek schoolmaster", text: "A freedman from Tarentum offers to teach letters and reckoning in the forum portico for a fee (Plutarch says the first fee-paying school at Rome opened about 230 BCE).", choices: [
    ch("hire", "Pay him from public funds \xB7 60 coins", "Sons of traders and owners learn their letters.", { coins: 60, support: [1, 2, 0] }),
    ch("allow", "Let him teach for fees", "Those who can pay, do.", { support: [0, 1, 0] }),
    ch("away", "Send him away", "Old-fashioned fathers approve.", { support: [0, 0, 1] })
  ] },
  "censors": { title: "The censors ask for the lists", text: "Rome\u2019s censors require the colony\u2019s sworn lists of citizens and property, brought to the city by its own magistrates (Livy 29.15, 29.37).", choices: [
    ch("prompt", "Send them promptly \xB7 40 coins", "Clerks and a journey: influence +3.", { coins: 40, influence: 3 }),
    ch("late", "Send them when the harvest is in", "No cost; influence \u22123.", { influence: -3 })
  ] },
  "wolves": { title: "Wolves among the flocks", text: "Wolves have come down from the hills and are taking sheep at night (Varro, On Agriculture 2.9, on dogs kept against them).", choices: [
    ch("hunt", "Send 20 men to hunt for a month", "Herdsmen and owners are grateful.", { men: 20, support: [1, 2, 0] }),
    ch("bounty", "Offer a bounty \xB7 30 coins", "The shepherds do the work.", { coins: 30, support: [0, 1, 0] }),
    ch("ignore", "Leave it to the shepherds", "The owners count their losses.", { support: [0, -2, 0] })
  ] },
  "games-abroad": { neighbour: true, title: "Games at {n}", text: "{n} holds games for its founder\u2019s day and invites the colony\u2019s young men to run and wrestle.", choices: [
    ch("send", "Send a team with prizes \xB7 40 coins", "Trust +6; the commons cheer.", { coins: 40, trust: 6, support: [2, 0, 0] }),
    ch("go", "Let those go who wish", "Trust +2.", { trust: 2 }),
    ch("forbid", "Keep them at their work", "Trust \u22123.", { trust: -3, support: [-2, 0, 0] })
  ] },
  "grain-fleet": { needs: "landing", title: "Storm-bound ships", text: "Ships carrying grain for Rome have run into the roads to ride out a storm. Their masters ask for food and water for the crews.", choices: [
    ch("supply", "Feed the crews \xB7 100 grain", "The praetor will hear of it: influence +4.", { grain: 100, influence: 4 }),
    ch("dues", "Charge anchorage \xB7 +50 coins", "Coin now; influence \u22122.", { coins: -50, influence: -2 }),
    ch("nothing", "Let them shift for themselves", "Nothing changes.")
  ] },
  "wreck": { needs: "landing", title: "A wreck on the shore", text: "A merchantman has broken up on the rocks. Her cargo is washing ashore and the crew have reached land.", choices: [
    ch("restore", "Guard the cargo for its owners", "An honest name travels: influence +2, priests +1.", { influence: 2, support: [0, 0, 1] }),
    ch("salvage", "Claim salvage for the town \xB7 +70 coins", "The custom of the coast; the priests call it robbery.", { coins: -70, support: [1, 0, -2] }),
    ch("shelter", "Shelter the crew \xB7 30 grain", "Commons +1, priests +1.", { grain: 30, support: [1, 0, 1] })
  ] },
  "rival-feast": { title: "A rival feasts the commons", text: "A household that wants your office has set tables in the forum: bread, pork and wine for all comers, and its name on every lip.", choices: [
    ch("match", "Give a better dinner \xB7 90 coins", "The commons remember the last meal best.", { coins: 90, support: [4, 0, 0] }),
    ch("denounce", "Speak against bought votes", "Council and priests nod; the diners do not.", { support: [-2, 2, 1] }),
    ch("ignore", "Let it pass", "The rival gains ground with the commons.", { support: [-3, 0, 0] })
  ] },
  "rival-suit": { title: "A suit against your steward", text: "A rival accuses your steward of moving a boundary stone. The case will be heard in the forum, before everyone.", choices: [
    ch("settle", "Pay the claim quietly \xB7 70 coins", "It goes no further.", { coins: 70 }),
    ch("plead", "Plead it yourself", "A good speech wins the crowd and makes an enemy on the council.", { support: [3, -3, 0] }),
    ch("patron", "Ask a patron at Rome to write \xB7 3 influence", "The suit is dropped.", { influence: -3, support: [0, 1, 0] })
  ] },
  // Decrees of Rome on their dates. Each town hears them once, in the month they fall.
  bacchanalia: { yearBCE: 186, at: 150, title: "The senate\u2019s decree on the Bacchanalia", text: "The consuls\u2019 letter is read in the forum. The Bacchic lodges are to be broken up throughout Italy; no more than five may meet for the rites without leave of the senate, and there is to be no common chest or priest (Livy 39.14\u201318; the bronze from Tiriolo).", choices: [
    ch("enforce", "Enforce it to the letter", "Shrines are pulled down and names taken. Rome is satisfied: influence +4.", { influence: 4, support: [-3, 1, 2] }),
    ch("lenient", "Post the decree and look away", "The worshippers are grateful; someone will write to Rome. Influence \u22125.", { influence: -5, support: [3, 0, -2] }),
    ch("petition", "Petition for an old shrine to stand \xB7 60 coins", "The decree allows it, with the senate\u2019s leave.", { coins: 60, support: [1, 0, 1] })
  ] },
  // Fire, flood and shaking earth. `hazard` names a danger the town's country is known for (see `hazards` in the town registry);
  // `places` limits a dated disaster to the towns it reached. Left unanswered, a disaster takes its `unanswered` course.
  "earthquake": { hazard: "quake", unanswered: "leave", title: "The earth shakes", text: "In the night the ground moved. Roof tiles came down in the streets and walls have cracked from top to bottom. At Rome an earthquake is answered with a holy day proclaimed to no named god, since no one knows which god shakes the earth (Gellius 2.28).", choices: [
    ch("rebuild", "Shore up and rebuild \xB7 200 coins", "Public gangs prop the worst walls before they fall. Two buildings are damaged.", { coins: 200, damage: 2, support: [1, 0, 1] }),
    ch("feriae", "Proclaim a holy day \xB7 60 coins", "The town prays and no work is done. Four buildings are damaged, and owners mend their own.", { coins: 60, damage: 4, support: [0, 0, 4] }),
    ch("leave", "Let each mend his own", "Four buildings are damaged. The poor sleep in the open.", { damage: 4, support: [-3, -1, -2] })
  ] },
  "flood": { hazard: "flood", unanswered: "wait", title: "The river is over its banks", text: "Days of rain in the hills have brought the river down brown and fast. It is into the low fields and rising toward the stores.", choices: [
    ch("banks", "Raise the banks \xB7 120 coins", "Hired gangs work through the night with hurdles and earth. A twentieth of the public grain is spoiled.", { coins: 120, spoil: 5, damage: 1 }),
    ch("wait", "Wait for it to fall", "A sixth of the public grain is spoiled and the estates lose stores.", { spoil: 16, blight: 8, damage: 2, support: [-1, -2, 0] })
  ] },
  "tempest": { hazard: "tempest", needs: "landing", unanswered: "leave", title: "A gale on the coast", text: "A storm out of the south-west has driven boats ashore and broken the moorings. The boatmen ask the town to help haul and mend before the next blow.", choices: [
    ch("haul", "Haul and mend \xB7 90 coins", "Every boat is saved; the waterfront is knocked about.", { coins: 90, damage: 1, support: [2, 0, 0] }),
    ch("leave", "It is the owners\u2019 loss", "A boat lying idle is lost.", { wreck: true, damage: 1, support: [-3, 0, 0] })
  ] },
  "locusts": { hazard: "locusts", unanswered: "nothing", title: "Locusts on the wind", text: "A cloud of locusts has come in from the sea and settled on the crops. When they covered Apulia in 173 BCE a praetor was sent to raise men and gather them up (Livy 42.10).", choices: [
    ch("gather", "Call out the people to gather them", "Sixty men beat the fields for a month. The estates lose a little.", { men: 60, blight: 4 }),
    ch("pray", "Vow a sacrifice \xB7 60 coins", "The swarm moves on when it has eaten. The estates lose a seventh of their stores.", { coins: 60, blight: 14, support: [0, 0, 3] }),
    ch("nothing", "Leave it to the farmers", "The estates lose a fifth of their stores.", { blight: 20, support: [-2, -3, 0] })
  ] },
  "quakes-217": { yearBCE: 217, at: 100, places: ["cosa-218", "placentia-218", "alba-fucens-303", "paestum-273", "brundisium-244", "tarraco-218"], unanswered: "leave", title: "A year of earthquakes", text: "The earth has shaken all over Italy this year: fifty-seven shocks were reported at Rome (Pliny, Natural History 2.200). One struck while the armies fought at Lake Trasimene and neither side felt it (Livy 22.5).", choices: [
    ch("rebuild", "Shore up and rebuild \xB7 200 coins", "Two buildings are damaged.", { coins: 200, damage: 2, support: [1, 0, 1] }),
    ch("leave", "Let each mend his own", "Five buildings are damaged, and people say the gods have turned against Rome.", { damage: 5, support: [-2, -1, -4] })
  ] },
  "quakes-193": { yearBCE: 193, at: 60, places: ["cosa-218", "fregellae-209", "alba-fucens-303", "paestum-273", "placentia-218", "brundisium-244", "puteoli-194"], unanswered: "leave", title: "Earthquakes without end", text: "Shocks are reported so often that at Rome the senate cannot sit for the holy days they require. The consuls have forbidden anyone to report a new earthquake on a day already given to expiating another (Livy 34.55).", choices: [
    ch("feriae", "Keep the holy days \xB7 80 coins", "Work stops and the town prays. Three buildings are damaged.", { coins: 80, damage: 3, support: [-1, -1, 5] }),
    ch("leave", "Carry on working", "Three buildings are damaged. The priests protest.", { damage: 3, support: [0, 1, -5] })
  ] },
  "locusts-173": { yearBCE: 173, at: 150, places: ["brundisium-244"], unanswered: "nothing", title: "Locusts over Apulia", text: "Clouds of locusts have come in from the sea and cover the fields of Apulia. The senate sends Gnaeus Sicinius, praetor elect, with authority to raise a great number of men to gather them (Livy 42.10).", choices: [
    ch("gather", "Send men to the praetor", "Sixty men work under him for a month. The estates lose a little.", { men: 60, blight: 4, influence: 3 }),
    ch("nothing", "Keep our men at home", "The estates lose a fifth of their stores.", { blight: 20, support: [-2, -3, 0] })
  ] },
  "spear-169": { yearBCE: 169, at: 60, places: ["fregellae-209"], unanswered: "leave", title: "The spear that burned", text: "Lucius Atreus reports that a spear he had bought for his son, a soldier, burned in his house for more than two hours in broad daylight, and no part of it was consumed. At Rome the report is set aside: Fregellae is Latin, and a portent on foreign soil is no business of the Roman people (Livy 43.13).", choices: [
    ch("expiate", "Expiate it ourselves \xB7 60 coins", "The town\u2019s own priests sacrifice. Priests and people are reassured.", { coins: 60, support: [2, 0, 4] }),
    ch("leave", "Let it lie, as Rome does", "The priests murmur that the gods have been slighted.", { support: [-1, 0, -3] })
  ] },
  "mutina-91": { yearBCE: 91, at: 200, places: ["placentia-218"], unanswered: "leave", title: "The mountains at Mutina", text: "Travellers on the Aemilian road saw two hills near Mutina rush together with a crash, fire and smoke rising between them; the farms below were crushed and animals killed (Pliny, Natural History 2.199). The shock was felt along the whole road.", choices: [
    ch("rebuild", "Shore up and rebuild \xB7 160 coins", "One building is damaged.", { coins: 160, damage: 1, support: [1, 0, 1] }),
    ch("leave", "Let each mend his own", "Three buildings are damaged.", { damage: 3, support: [-2, 0, -3] })
  ] },
  // Armies. A colony paid Rome no tax, but it fed and lodged the armies of the Roman people when they passed or wintered.
  "army-winter": {
    needs: "war",
    unanswered: "houses",
    title: "An army will winter here",
    text: "A legate rides in ahead of the column: the army is to winter in your territory, and he has come to mark out quarters. After the Trebia one consul\u2019s army wintered at Placentia and Scipio took his across the Po to Cremona, so that one colony should not bear the winter quarters of two armies (Livy 21.56).",
    choices: [...quarters(90, 400, 150), ch("plead", "Ask your patron to have them sent elsewhere \xB7 12 influence", "The army winters on a neighbour.", { influence: -12 })]
  },
  "army-march": { needs: "war", unanswered: "refuse", title: "A column on the road", text: "A quaestor marching with reinforcements asks for grain and carts. He will pay the price the senate sets, which is not the market\u2019s.", choices: [
    ch("sell", "Sell him 200 grain", "At the senate\u2019s price: 120 coins. Influence +2.", { grain: 200, coins: -120, influence: 2 }),
    ch("give", "Give 200 grain freely", "A gift the commander will report at Rome: influence +6.", { grain: 200, influence: 6 }),
    ch("refuse", "The granary cannot spare it", "He marches on with a poor report of you: influence \u22125.", { influence: -5, support: [1, 0, 0] })
  ] },
  "placentia-218": { yearBCE: 218, at: 300, places: ["placentia-218"], unanswered: "houses", title: "The beaten army falls back on the colony", text: "Beaten on the Trebia in the snow, the legions fall back on Placentia. Scipio, still suffering from his wound, takes his own army on across the Po to Cremona so that one colony need not bear the winter quarters of two; the other winters on you (Livy 21.56).", choices: quarters(90, 400, 150) },
  "tarraco-218": { yearBCE: 218, at: 270, places: ["tarraco-218"], unanswered: "houses", title: "Scipio winters at Tarraco", text: "Gnaeus Scipio has beaten Hanno at Cissa and taken the country north of the Ebro. He brings the army back to winter at Tarraco and divides the booty equally among the men (Polybius 3.76; Livy 21.61).", choices: quarters(90, 400, 150) },
  "brundisium-200": { yearBCE: 200, at: 190, places: ["brundisium-244"], unanswered: "houses", title: "The legions for Macedon", text: "The consul Sulpicius Galba brings two legions to Brundisium to cross against King Philip. The people were slow to vote the war, and they sail late in the year (Livy 31.14, 31.22).", choices: quarters(30, 250, 200) },
  "aquileia-178": { yearBCE: 178, at: 60, places: ["aquileia-181"], unanswered: "houses", title: "The consul marches on the Histri", text: "The consul Manlius Vulso has set out from Aquileia against the Histri without waiting for the senate. His supply ships use your landing and his sick are carried back to the town (Livy 41.1).", choices: quarters(60, 300, 150) },
  "magistrate-lodging": { yearBCE: 173, at: 150, places: ["cosa-218", "fregellae-209", "alba-fucens-303", "paestum-273", "placentia-218", "brundisium-244", "aquileia-181"], unanswered: "custom", title: "A magistrate writes ahead", text: "The consul Postumius, angry with Praeneste, ordered its magistrate to come out and meet him, to lodge him at public cost and to have pack-animals ready. No one before him had put the allies to any expense (Livy 42.1). Now a praetor on the road writes to you in the same terms.", choices: [
    ch("comply", "Lodge him at public cost \xB7 80 coins", "The precedent stands, and others will use it: influence +2.", { coins: 80, influence: 2, support: [-1, -1, 0] }),
    ch("custom", "Send a mule, and your guest-friend\u2019s door", "As the custom was: one mule from each town, and a private host. He takes it ill: influence \u22124.", { influence: -4, support: [2, 1, 0] })
  ] },
  "latins-187": { yearBCE: 187, at: 120, places: ["cosa-218", "fregellae-209", "alba-fucens-303", "paestum-273", "placentia-218", "brundisium-244"], unanswered: "leave", title: "Latins sent home from Rome", text: "The Latin towns complain that their people have moved to Rome and been entered in its census. The praetor finds twelve thousand and sends them home (Livy 39.3.4\u20136). Some of them are yours.", choices: [
    ch("welcome", "Take them back and give them land \xB7 120 coins", "Families return to the colony; the commons are glad of it.", { coins: 120, support: [3, 0, 1] }),
    ch("leave", "Let them find their own way", "They come back poorer and resentful.", { support: [-2, 1, 0] })
  ] },
  "gracchan-133": { yearBCE: 133, at: 150, places: ["cosa-218", "fregellae-209", "alba-fucens-303", "paestum-273", "placentia-218", "brundisium-244", "aquileia-181"], unanswered: "resist", title: "The land commissioners", text: "By the law of the tribune Tiberius Gracchus no one may hold more than 500 iugera of ager publicus, with 250 more for each of two sons. Three commissioners are marking out the rest for poor citizens with boundary stones (Appian, Civil Wars 1.9\u201311; Plutarch, Tiberius Gracchus 8\u201313). They have come to survey the territory.", choices: [
    ch("comply", "Open the registers to them", "Public land above the limit goes to the landless: no house keeps more than 1,000 iugera. The commons cheer; the landed do not.", { landCap: 1e3, influence: 3, support: [5, -5, 0] }),
    ch("resist", "Protest that the land is the colony\u2019s", "The surveyors leave the town\u2019s land alone for now, and the commission marks you as obstructive.", { influence: -4, support: [-3, 4, 0] })
  ] },
  "allies-129": { yearBCE: 129, at: 90, places: ["cosa-218", "fregellae-209", "alba-fucens-303", "paestum-273", "placentia-218", "brundisium-244", "aquileia-181"], unanswered: "leave", title: "The allies\u2019 champion", text: "The allies and Latins complain that the land commission takes land they have held for generations. Scipio Aemilianus takes up their cause, and the commissioners\u2019 power to judge disputes passes to the consuls (Appian, Civil Wars 1.19).", choices: [
    ch("envoys", "Send envoys to Scipio \xB7 40 coins", "Your complaint is heard: influence +2, and the landed are pleased.", { coins: 40, influence: 2, support: [0, 3, 0] }),
    ch("leave", "Wait and see", "Nothing changes.")
  ] },
  "lex-fannia": { yearBCE: 161, at: 120, title: "A law against costly dinners", text: "The consul Fannius has carried a law limiting what may be spent on a dinner: a hundred asses on festival days, far less on others, and no fowl but a single hen that has not been fattened (Gellius 2.24; Pliny, Natural History 10.139).", choices: [
    ch("adopt", "Adopt the limit for the town", "Old-fashioned men approve; the best tables grumble.", { influence: 2, support: [1, -3, 1] }),
    ch("ignore", "It is a law for Rome", "Nothing changes here.")
  ] },
  "citizenship-90": { yearBCE: 90, at: 270, places: ["cosa-218", "alba-fucens-303", "paestum-273", "placentia-218", "brundisium-244", "aquileia-181"], title: "The Julian law", text: "With half of Italy in arms against Rome, the consul Lucius Caesar has carried a law: the Latins, and the allies who have kept faith, shall have the Roman citizenship if their community votes to accept it (Cicero, Pro Balbo 21; Appian, Civil Wars 1.49).", choices: [
    ch("accept", "Put it to the vote and accept", "The colony becomes a municipium and every Latin of the town a Roman citizen. The commons gain a vote at Rome; the old families lose a little of their own town.", { enfranchise: true, influence: 6, support: [5, -2, 0] }),
    ch("delay", "Keep the old charter for now", "At Heraclea and Naples many preferred the freedom of their treaty. Rome notes the hesitation: influence \u22124.", { influence: -4, support: [-2, 2, 0] })
  ] },
  "sullan-veterans": { yearBCE: 81, at: 120, title: "Sulla\u2019s commissioners arrive", text: "Commissioners of the dictator are measuring land for his discharged soldiers and ask which estates the town will give up (Appian, Civil Wars 1.96, 1.100).", choices: [
    ch("comply", "Give up public land", "The veterans are settled without bloodshed: influence +5.", { influence: 5, support: [-2, -1, 0] }),
    ch("bribe", "Pay to be passed over \xB7 200 coins", "The surveyors find better land elsewhere.", { coins: 200, support: [1, 2, 0] }),
    ch("resist", "Protest to the senate", "Dangerous under a dictator: influence \u22128.", { influence: -8, support: [2, 1, 0] })
  ] },
  "triumviral-land": { yearBCE: 41, at: 120, title: "Land for the triumvirs\u2019 soldiers", text: "Eighteen towns are to lose their land to the veterans of Philippi. Envoys from all Italy crowd Rome to plead; yours must decide what to say (Appian, Civil Wars 4.3; 5.12\u201313).", choices: [
    ch("plead", "Send envoys with gifts \xB7 150 coins", "A patron speaks for the town.", { coins: 150, influence: 2, support: [1, 1, 0] }),
    ch("billet", "Offer to quarter soldiers instead \xB7 200 grain", "The land stays; the soldiers eat.", { grain: 200, support: [-2, 1, 0] }),
    ch("submit", "Submit to the surveyors", "The owners are bitter.", { influence: 3, support: [-1, -4, 0] })
  ] },
  // A first dilemma for each town, a month after the campaign opens, from what the sources say of its founding.
  "open-alba": { town: "alba-fucens-303", day: 30, people: 0, title: "The Aequi watch the walls go up", text: "Six thousand colonists are building in Aequian country, and the Aequi \u201Cbore it ill that a colony like a fortress had been planted in their land\u201D (Livy 10.1). Their scouts are on the ridge.", choices: [
    ch("guard", "Keep 40 men under arms for a month", "The work slows; the Aequi think again.", { men: 40, strength: -6, support: [0, 2, 0] }),
    ch("gifts", "Send gifts to their chiefs \xB7 80 coins", "Bought quiet.", { coins: 80, strength: -3 }),
    ch("work", "Every hand to the walls", "The Aequi gather.", { strength: 6, support: [1, 0, 0] })
  ] },
  "open-paestum": { town: "paestum-273", day: 30, title: "The old citizens and the new", text: "Poseidonia was Greek, then Lucanian; now Latin colonists hold its council. The old families ask to keep their priesthoods and their place at the festivals (Aristoxenus, in Athenaeus 14.632, on Poseidonians who remember their Greek rites).", choices: [
    ch("share", "Keep the old cults beside the new", "The temples are full; some colonists mutter.", { support: [2, -1, 3] }),
    ch("feast", "A common festival for all \xB7 50 coins", "One table, two languages.", { coins: 50, support: [2, 1, 1] }),
    ch("latin", "Latin rites and Latin magistrates only", "The council approves; the old town is sullen.", { support: [-3, 2, -1] })
  ] },
  "open-cosa": { town: "cosa-218", day: 30, title: "Hannibal is over the Alps", text: "News comes up the coast road that Hannibal has crossed into Italy. The colony stands on its rock above the lagoon with half a harvest in store.", choices: [
    ch("watch", "Post 30 men on the walls for a month", "The town sleeps better.", { men: 30, support: [1, 2, 1] }),
    ch("vow", "Vow a sacrifice for Rome\u2019s safety \xB7 50 coins", "The priests are satisfied.", { coins: 50, support: [0, 0, 4] }),
    ch("work", "Bring the harvest in first", "Practical; the fearful are not calmed.", { support: [1, 0, -2] })
  ] },
  "open-fregellae": { town: "fregellae-209", day: 30, title: "Twelve colonies refuse", text: "Twelve Latin colonies have told the consuls they have no more men or money to give. The other eighteen look to Fregellae, and to M. Sextilius, to answer for them (Livy 27.9\u201310).", choices: [
    ch("pledge", "Promise men beyond the quota \xB7 40 men for a month", "The senate thanks the colony by name: influence +8.", { men: 40, influence: 8, support: [-2, 1, 1] }),
    ch("quota", "Promise the quota and no more", "Loyal, and prudent: influence +3.", { influence: 3 }),
    ch("silent", "Let others speak", "The commons are relieved; Rome remembers. Influence \u22125.", { influence: -5, support: [2, 0, 0] })
  ] },
  "open-placentia": { town: "placentia-218", day: 30, people: 0, title: "The Boii attack the surveyors", text: "The Boii have risen at the news of Hannibal, driven the land commissioners into Mutina and seized them when they came out to a parley (Polybius 3.40; Livy 21.25).", choices: [
    ch("rampart", "Man the rampart with 40 men for a month", "The colony holds its ground.", { men: 40, strength: -5, support: [0, 2, 0] }),
    ch("ransom", "Offer ransom for the envoys \xB7 100 coins", "The Boii take the silver and wait.", { coins: 100, strength: -2 }),
    ch("praetor", "Send to the praetor for a legion \xB7 3 influence", "Help is promised.", { influence: -3, strength: -4 })
  ] },
  "open-brundisium": { town: "brundisium-244", day: 30, people: 0, title: "Messapian pilots", text: "The colony was planted for its harbour, the best on the Adriatic, but only the Messapians know its shoals and the crossing to Epirus.", choices: [
    ch("hire", "Hire their pilots \xB7 60 coins", "Ships come in safely, and the Messapians have a stake in the port.", { coins: 60, strength: -4, support: [0, 1, 0] }),
    ch("learn", "Sound the channels yourselves \xB7 20 men for a month", "Slow, but the knowledge is the colony\u2019s.", { men: 20, support: [1, 0, 0] }),
    ch("risk", "Trust to the gods", "The priests approve.", { support: [0, -1, 1] })
  ] },
  "open-aquileia": { town: "aquileia-181", day: 30, title: "The size of the lots", text: "The commissioners assign fifty iugera to a foot soldier, a hundred to a centurion and a hundred and forty to a cavalryman (Livy 40.34). The foot soldiers ask why a horse is worth three men.", choices: [
    ch("scale", "Hold to the senate\u2019s scale", "The cavalry class is content.", { influence: 2, support: [-3, 3, 0] }),
    ch("common", "Add common pasture for the small lots", "A little for everyone; less for the council.", { support: [3, -2, 0] }),
    ch("feast", "Soften it with a founders\u2019 feast \xB7 60 coins", "Wine does what argument cannot.", { coins: 60, support: [2, 0, 1] })
  ] },
  "open-tarraco": { town: "tarraco-218", day: 30, title: "Winter quarters for the legions", text: "Cn. Scipio has beaten Hanno at Cissa and means to winter his army at Tarraco, dividing the plunder equally among the men (Polybius 3.76; Livy 21.60\u201361).", choices: [
    ch("billet", "Billet them in the town \xB7 200 grain", "The general is obliged: influence +5. The households are crowded.", { grain: 200, influence: 5, support: [-2, 0, 0] }),
    ch("camp", "Build them a camp outside \xB7 100 coins", "Order is kept: influence +3.", { coins: 100, influence: 3 }),
    ch("plead", "Plead a poor harvest", "Influence \u22124.", { influence: -4, support: [1, 0, 0] })
  ] },
  "open-puteoli": { town: "puteoli-194", day: 30, title: "The harbour dues", text: "The censors of 199 BCE let the customs dues of Capua and Puteoli to contractors (Livy 32.7). The new colony must decide how to raise its own share from the ships that call.", choices: [
    ch("farm", "Farm them to a contractor \xB7 +120 coins", "Coin at once; shippers complain of his men.", { coins: -120, support: [-2, 1, 0] }),
    ch("collect", "Collect them through the magistrates", "Fair dealing; slower money.", { support: [1, 0, 0] }),
    ch("waive", "Waive them for a year", "Word goes round every quay in Campania.", { support: [2, -1, 0], influence: 1 })
  ] },
  "open-carteia": { town: "carteia-171", day: 30, title: "The old Carteians", text: "The senate ruled that those Carteians who wished to stay might be enrolled among the colonists and given land (Livy 43.3). They ask for lots equal to the newcomers\u2019.", choices: [
    ch("equal", "Equal lots for old and new", "One people from the first day.", { support: [3, -2, 1] }),
    ch("lesser", "Smaller lots for the old townsmen", "The colonists approve; the old town resents it.", { support: [-3, 2, 0] }),
    ch("praetor", "Refer it to the praetor \xB7 2 influence", "His ruling ends the quarrel.", { influence: -2, support: [1, 0, 0] })
  ] },
  "open-narbo": { town: "narbo-118", day: 30, people: 0, title: "The Volcae at the market", text: "The colony stands in the country of the Volcae, on the road Domitius has just marked out. Their chiefs come to see what kind of neighbour Rome will be.", choices: [
    ch("market", "Open the market to them without dues", "Wine for tin and cattle; the Volcae take a liking to the town.", { strength: -6, support: [1, -1, 0] }),
    ch("gifts", "Gifts for the chiefs \xB7 80 coins", "Courtesy is understood in every language.", { coins: 80, strength: -4 }),
    ch("walls", "Show them the walls and the garrison", "They are not impressed.", { strength: 5, support: [0, 1, 0] })
  ] },
  "open-corinth": { town: "corinth-44", day: 30, title: "The founder is dead", text: "Caesar planned the colony and was killed before its walls were up. The settlers, freedmen for the most part, ask who at Rome will answer for them now.", choices: [
    ch("antony", "Send envoys to Antony \xB7 80 coins", "He confirms Caesar\u2019s acts: influence +6.", { coins: 80, influence: 6 }),
    ch("games", "Hold funeral games for Caesar \xB7 60 coins", "The settlers were his men.", { coins: 60, support: [4, 0, 2] }),
    ch("wait", "Wait and build", "The settlers are uneasy.", { support: [-2, 1, 0] })
  ] }
});
var REALM_PETITION_CHOICES = Object.freeze(Object.fromEntries(Object.entries(REALM_PETITIONS).map(([k, p]) => [k, p.choices.map((x) => x.id)])));
var fill = (s, w, e) => s.replaceAll("{n}", e.neighbor === null ? "" : w.neighbors[e.neighbor].name).replace("{g}", e.good ?? "").replace("{p}", e.people === null ? "" : peopleDef(w, e.people).name);
var tributeOf2 = (w, e) => 100 + w.settlement.realm.peoples[e.people].strength * 2;
function realmDecisionIssue(w, d, choice2) {
  const e = w.settlement.realm.event, x = REALM_PETITIONS[d.kind].choices.find((o) => o.id === choice2);
  if (!e || e.kind !== d.kind) return fail6("DECISION", "This petition has lapsed.");
  const coins = Math.max(0, x.coins ?? 0) + (x.truce ? tributeOf2(w, e) : 0) + (x.buy ? Math.floor(x.buy * w.logistics.market.prices[e.good] * 4 / 5) : 0);
  if (coins && (!w.authority.spend || w.treasury < coins)) return fail6("FUNDS", `This needs ${coins} coins and spending authority.`);
  if (x.grain && w.grain < x.grain) return fail6("GRAIN", `This needs ${x.grain} grain.`);
  if (x.men && w.labor < x.men) return fail6("LABOR", `${x.men} free hands are needed.`);
  if (x.influence < 0 && w.settlement.realm.rome.influence < -x.influence) return fail6("INFLUENCE", `This needs ${-x.influence} influence.`);
  return null;
}
function resolveRealmDecision(w, d, choice2, ctx) {
  const r = w.settlement.realm, e = r.event, x = REALM_PETITIONS[d.kind].choices.find((o) => o.id === choice2), rel = e.neighbor === null ? null : w.settlement.world?.relations[e.neighbor];
  if (x.coins) w.treasury -= x.coins;
  if (x.grain) {
    w.grain -= x.grain;
    w.stats.grainLedger.aid += x.grain;
    w.stats.grainExported += x.grain;
  }
  if (x.buy) {
    const cost = Math.floor(x.buy * w.logistics.market.prices[e.good] * 4 / 5);
    w.treasury -= cost;
    changePublic(w, e.good, x.buy);
    produceCommodity(w, e.good, x.buy);
  }
  if (x.truce) {
    const p = r.peoples[e.people];
    w.treasury -= tributeOf2(w, e);
    p.stance = "truce";
    p.truceUntil = w.day + YEAR6;
  }
  if (x.strength) {
    const p = r.peoples[e.people];
    p.strength = clamp(p.strength + x.strength, 5, 90);
  }
  if (x.men) {
    r.lent = { men: x.men, until: w.day + 30 };
    ctx.refresh?.();
  }
  if (x.influence) r.rome.influence = clamp(r.rome.influence + x.influence, 0, 100);
  if (rel && x.trust) rel.trust = clamp(rel.trust + x.trust, 0, 100);
  if (rel && x.resentment) rel.resentment = clamp(rel.resentment + x.resentment, 0, 100);
  if (x.damage) {
    const built2 = w.map.tiles.filter((t) => t.building?.progress === 100 && t.building.type !== "annex");
    for (let i = 0; i < x.damage && built2.length; i++) {
      const b = built2[roll(w, "realm-damage", w.day * 8 + i, built2.length)].building;
      b.condition = Math.max(0, b.condition - DAMAGE);
    }
    ctx.refresh?.();
  }
  if (x.spoil) {
    const lost = Math.floor(w.grain * x.spoil / 100);
    w.grain -= lost;
    w.stats.losses += lost;
    w.stats.grainLedger.losses += lost;
  }
  if (x.blight) for (const estate of w.estates) estate.grain -= Math.floor(estate.grain * x.blight / 100);
  if (x.wreck) {
    const kind2 = ["fishing", "barge", "merchant"].find((k) => idle(w, k) > 0);
    if (kind2) r.fleet[kind2]--;
  }
  if (x.quarter) r.quartered = w.day + x.quarter;
  if (x.enfranchise) enfranchise(w);
  if (x.landCap) for (const h of housesOf(w)) h.land = Math.min(h.land, x.landCap);
  if (x.support) bump(w, x.support);
  r.event = null;
}
function offer2(w, kind2, e, ctx) {
  const r = w.settlement.realm, p = REALM_PETITIONS[kind2], ev = { kind: kind2, neighbor: e.neighbor ?? null, people: e.people ?? null, good: e.good ?? null };
  ctx.addDecision(kind2, fill(p.title, w, ev), fill(p.text, w, ev), p.choices.map(({ id: id2, label, description }) => ({ id: id2, label, description })), 30);
  if (w.decisions.some((d) => d.kind === kind2)) r.event = ev;
}
function dailyRealm(w, ctx) {
  const r = w.settlement.realm, report3 = (...a) => ctx.report?.(...a);
  if (r.lent.until && w.day >= r.lent.until) {
    r.lent = { men: 0, until: 0 };
    ctx.refresh?.();
  }
  if (r.quartered && w.day >= r.quartered) {
    r.quartered = 0;
    report3("administration", "The army marches", "The legions break camp. The town counts what they ate and what they bought.");
  }
  houseDay(w, ctx);
  sacraDay(w, ctx);
  if (r.tumultusUntil && w.day >= r.tumultusUntil) {
    r.tumultusUntil = 0;
    ctx.refresh?.();
    report3("administration", "The dilectus is dismissed", "The men go back to their fields.");
  }
  if (r.vow && w.day >= r.vow.due) {
    r.vow = null;
    bump(w, [-2, 0, -12]);
    for (const g of w.society.groups) g.health = clamp(g.health - 2, 0, 100);
    report3("religion", "A vow broken", "The year has passed and the games were never held. The priests fear the gods\u2019 anger.", "urgent");
  }
  if (r.yard.some((y) => y.ready <= w.day)) {
    for (const y of r.yard.filter((y2) => y2.ready <= w.day)) {
      r.fleet[y.kind]++;
      report3("economy", `${VESSELS[y.kind].name} launched`, `The town now has ${r.fleet[y.kind]}.`);
    }
    r.yard = r.yard.filter((y) => y.ready > w.day);
  }
  if (!r.voyages.some((v) => w.day >= v.returns)) return;
  const pirates = w.settlement.world?.threats.some((t) => t.kind === "pirates");
  for (const v of r.voyages.filter((v2) => w.day >= v2.returns)) {
    const name = marketOf(w, v.market).name, own = v.carrier === "merchant";
    if (v.mode === "sea" && pirates && !r.fleet.warship && roll(w, "realm-voyage-loss", v.id, 3) === 0) {
      if (own && r.fleet.merchant) r.fleet.merchant--;
      report3("economy", "A ship lost to pirates", `The venture to ${name} never comes home${own ? ", and the town\u2019s ship with it" : ""}.`, "urgent");
      continue;
    }
    w.treasury += v.value;
    r.tally[v.mode === "road" ? "caravans" : "voyages"]++;
    if (v.back) {
      changePublic(w, v.back, v.backQuantity);
      produceCommodity(w, v.back, v.backQuantity);
    }
    const rel = w.settlement.world?.relations[v.market];
    if (rel) rel.dependence = clamp(rel.dependence + 2, 0, 100);
    report3("economy", v.mode === "road" ? "The caravan returns" : "A ship comes home", `${v.quantity ? `${v.quantity} ${v.good} sold at ${name} for ${v.value} coins` : `Back from ${name}`}${v.back ? `; ${v.backQuantity} ${v.back} unloaded` : ""}.`);
  }
  r.voyages = r.voyages.filter((v) => w.day < v.returns);
}
function monthlyRealm(w, ctx) {
  const r = w.settlement.realm, doy = w.day % YEAR6, month2 = Math.floor(doy / 30), report3 = (...a) => ctx.report?.(...a), pirates = w.settlement.world?.threats.some((t) => t.kind === "pirates");
  if (r.event && !w.decisions.some((d) => d.kind === r.event.kind)) {
    const lapsed = REALM_PETITIONS[r.event.kind].unanswered;
    if (lapsed) resolveRealmDecision(w, r.event, lapsed, ctx);
    r.event = null;
  }
  r.glut = r.glut.map((g) => Math.max(0, g - 4));
  if (r.fleet.fishing && landing(w)) {
    let fish = r.fleet.fishing * ((month2 >= 9 ? 6 : 14) + (favoured(w, "neptune") ? 4 : 0));
    if (pirates) fish = Math.floor(fish / 2);
    changePublic(w, "fish", fish);
    produceCommodity(w, "fish", fish);
    r.tally.catch += fish;
  }
  const want = Math.ceil(w.population / 25), price = w.logistics.market.prices.fish, wealth = w.cohorts.reduce((n, c3) => n + Math.floor(c3.wealth / 2), 0), fishSold = Math.min(want, publicStock(w, "fish"), Math.floor(wealth / price));
  if (fishSold > 0) {
    let cost = fishSold * price;
    for (const i of [3, 2, 1, 0]) {
      const c3 = w.cohorts[i], q = Math.min(cost, Math.floor(c3.wealth / 2));
      c3.wealth -= q;
      cost -= q;
      if (!cost) break;
    }
    changePublic(w, "fish", -fishSold);
    consumeCommodity(w, "fish", fishSold);
    w.treasury += fishSold * price;
    w.settlement.revenue += fishSold * price;
    if (fishSold === want) for (const g of w.society.groups) g.health = clamp(g.health + 1, 0, 100);
  }
  const rotten = publicStock(w, "fish") - 150;
  if (rotten > 0) {
    changePublic(w, "fish", -rotten);
    consumeCommodity(w, "fish", rotten);
  }
  let dues = 0;
  for (const n of r.routes) {
    if (!w.routes.some((x) => x.from === n && x.open && x.closedUntil <= w.day)) continue;
    dues += Math.min(30, 5 + 4 * markets(w)) + (favoured(w, "mercury") ? 2 : 0) + (favoured(w, "hercules") ? 3 : 0);
    r.tally.visitors++;
    const good = SPECIALTIES[n % 4], cost = 20 * w.logistics.market.prices[good];
    if (publicStock(w, good) < 80 && w.treasury >= cost + 600) {
      w.treasury -= cost;
      changePublic(w, good, 20);
      produceCommodity(w, good, 20);
    }
  }
  for (const p of r.peoples) if (p.trade) {
    dues += 6;
    changePublic(w, "leather", 8);
    produceCommodity(w, "leather", 8);
  }
  w.treasury += dues;
  r.tally.dues += dues;
  if (favoured(w, "jupiter")) r.rome.influence = Math.min(100, r.rome.influence + 1);
  if (favoured(w, "juno") && w.health < 90) for (const g of w.society.groups) g.health = clamp(g.health + 1, 0, 100);
  if (favoured(w, "minerva")) w.treasury += 6 * working(w, ["producer"]);
  if (favoured(w, "ceres") && w.factions[0].support < 70) w.factions[0].support++;
  if (favoured(w, "diana")) {
    for (const rel of w.settlement.world?.relations ?? []) if (rel.trust < 80) rel.trust++;
  }
  if (favoured(w, "aesculapius") && w.settlement.world?.epidemic) w.settlement.world.epidemic.severity = Math.max(1, w.settlement.world.epidemic.severity - 1);
  if (r.garrison) {
    const ration = Math.ceil(r.garrison / 2);
    if (w.grain >= ration) {
      w.grain -= ration;
      w.stats.grainLedger.rations += ration;
    } else {
      r.garrison = Math.floor(r.garrison / 2);
      ctx.refresh?.();
      report3("administration", "Unfed soldiers desert", `Without rations half the garrison goes home: ${r.garrison} remain.`, "urgent");
    }
  }
  r.rome.influence = Math.min(100, r.rome.influence + (r.rome.friends.some((f) => f.favour >= 50) ? 1 : 0) + working(w, ["curia"]));
  for (const p of r.peoples) {
    const d = peopleDef(w, p.id);
    if (p.stance === "truce" && w.day >= p.truceUntil) {
      if (d.subject) {
        p.stance = "tributary";
        p.temper = 40;
        p.dues = Math.min(p.dues, 1);
        report3("region", `The ${d.name} come down from the hills`, "The truce has held. They take up their land again and its dues, and watch how the town uses them.", "significant");
      } else {
        p.stance = "hostile";
        report3("region", `The truce with the ${d.name} ends`, "Their young men may raid again.", "significant");
      }
    }
    if (p.stance === "tributary" && !d.subject && doy === 0 && w.day) w.treasury += 60 + p.strength * 3;
    if (p.strength < d.strength) p.strength++;
    if (!d.subject || p.stance === "hostile") continue;
    const due = Math.floor(p.strength * DUES[p.dues].grain / 10);
    w.grain += due;
    w.stats.grainLedger.imports += due;
    p.temper = clamp(p.temper + DUES[p.dues].temper + (p.dues === 1 && p.temper < 50 ? 1 : 0), p.client ? 30 : 0, 100);
    if (p.client && doy === 0 && w.day) pay(w, -p.strength);
    if (p.temper < 20) {
      p.stance = "hostile";
      p.trade = false;
      p.raided = w.day;
      report3("region", `The ${d.name} rise`, "Pressed past bearing, their young men drive the herds into the hills and stop the road. Gifts or a parley may bring them back; so may the sword.", "urgent");
    }
  }
  if (doy === 0 && w.day) houseYear(w, ctx);
  const s = w.settlement.world, hostile = r.peoples.filter((p) => p.stance === "hostile");
  if (s && !s.threats.length && hostile.length && w.day >= 60 && roll(w, "realm-people-raid", w.day, 8) === 0) {
    const p = hostile[roll(w, "realm-raider", w.day, hostile.length)], d = peopleDef(w, p.id), sea = d.from === "sea";
    p.raided = w.day;
    ctx.raid?.(sea ? "pirates" : "raiders", sea ? "sea" : d.from, Math.min(80, p.strength + roll(w, "realm-raid-strength", w.day, 16)));
  }
  if (!r.event) {
    const due = Object.keys(REALM_PETITIONS).find((k) => {
      const p = REALM_PETITIONS[k], day = p.town ? p.day : (w.startYearBCE - p.yearBCE) * YEAR6 + p.at;
      return (p.town ? p.town === w.options.scenario && !w.options.era : !!p.yearBCE && (!p.places || p.places.includes(w.options.scenario))) && w.day >= day && w.day < day + SCRIPTED_WINDOW && !Object.hasOwn(w.petitionHistory, k);
    });
    if (due) offer2(w, due, { people: REALM_PETITIONS[due].people ?? null }, ctx);
  }
  if (!r.event && w.day >= 90 && w.decisions.length < 3 && roll(w, "realm-event", w.day, 4) === 0) {
    const hazards = townOf(w.options.scenario)?.hazards ?? [];
    const open3 = (p2) => !p2.town && !p2.yearBCE && (!p2.hazard || hazards.includes(p2.hazard)) && (!p2.needs || (p2.needs === "road" ? markets(w) && w.routes.some((x) => x.type === "road") : p2.needs === "landing" ? landing(w) && w.routes.some((x) => x.type === "sea" || x.type === "river") : p2.needs === "war" ? !!w.living?.war && !r.quartered : hostile.length > 0));
    const kinds = Object.keys(REALM_PETITIONS).filter((k) => open3(REALM_PETITIONS[k]));
    const kind2 = kinds[roll(w, "realm-event-kind", w.day, kinds.length)], p = REALM_PETITIONS[kind2], neighbor = roll(w, "realm-event-neighbor", w.day, w.neighbors.length);
    const good = ["wine", "oil", "salt", "cloth", "garum", "leather"][roll(w, "realm-event-good", w.day, 6)];
    if (kind2 !== "neighbour-famine" || w.neighbors[neighbor].grain < w.neighbors[neighbor].population * 2) offer2(w, kind2, { neighbor: p.neighbour ? neighbor : null, people: p.needs === "hostile" ? hostile[0].id : null, good: p.good ? good : null }, ctx);
  }
}
function initializeTenants(w) {
  if (!w.society) return;
  for (const [i, name] of (TENANT_FAMILIES[w.geography?.placeId] ?? TENANT_FAMILIES.default).entries()) {
    const lease = w.society.tenures.find((t) => t.estate === 3 + i), parent = w.society.groups.find((g) => g.id === "g1");
    if (!lease || !parent || parent.count < 8) continue;
    const family2 = splitTenantFamily(w, "g1", name, 4 + i);
    w.society.groups.find((g) => g.id === family2).tenure = "tenant";
    Object.assign(lease, { tenant: family2, rent: 3 + i, expires: 5 * YEAR6, nextRent: 30 });
    recordTenant(w, lease, "lease", lease.rent, 0);
  }
}
function recordTenant(w, t, kind2, amount, share) {
  const r = w.settlement?.realm, g = t?.tenant ? w.society.groups.find((g2) => g2.id === t.tenant) : null;
  if (!r || !g) return;
  r.book.push({ day: w.day, estate: t.estate, tenant: g.id, name: g.name, kind: kind2, amount, share, debt: g.debt });
  if (r.book.length > 240) r.book.shift();
}
function tenantHarvest(w, e, quantity, net) {
  if (!w.settlement?.realm) return;
  const t = w.society.tenures.find((t2) => t2.estate === e.id), g = w.society.groups.find((g2) => g2.id === t?.tenant);
  if (!g) return;
  const share = Math.floor(net / 4);
  e.grain -= share;
  g.inventory += share;
  w.cohorts[g.cohort].inventory += share;
  w.society.aggregate[g.cohort].inventory += share;
  recordTenant(w, t, "harvest", quantity, share);
}
function validateRealm(w, requireState4, int6) {
  const r = w.settlement.realm, keys = (o) => Object.keys(o ?? {}).sort().join();
  requireState4(keys(r) === "auxilia,auxiliaUntil,book,dedications,enrolled,event,fleet,garrison,glut,house,houses,inscriptions,lent,municipium,nextVoyage,peoples,quartered,reliefUntil,rome,routes,sacra,sanctionUntil,tally,tumultusLast,tumultusUntil,vow,voyages,yard", "realm record");
  requireState4(keys(r.fleet) === "barge,fishing,merchant,warship" && Object.entries(r.fleet).every(([k, n]) => int6(n, 0, VESSELS[k].cap)), "realm fleet");
  requireState4(r.yard.length <= 2 && r.yard.every((y) => keys(y) === "kind,ready" && Object.hasOwn(VESSELS, y.kind) && int6(y.ready, w.day + 1, w.day + 60)), "realm yard");
  requireState4(r.voyages.length <= MAX_VOYAGES && int6(r.nextVoyage) && r.voyages.every((v) => keys(v) === "back,backQuantity,carrier,good,id,market,mode,quantity,returns,value" && int6(v.id, 0, r.nextVoyage - 1) && ["caravan", "barge", "merchant", "hired"].includes(v.carrier) && Object.hasOwn(CARRIERS, v.mode) && (v.good === "" ? v.quantity === 0 : CARGO.includes(v.good) && int6(v.quantity, 10, 200)) && (v.back === "" ? v.backQuantity === 0 : IMPORTS.includes(v.back) && int6(v.backQuantity, 10, 200)) && int6(v.market, 0, r.glut.length - 1) && int6(v.value) && int6(v.returns, w.day + 1)), "realm voyages");
  requireState4(Array.isArray(r.glut) && r.glut.length === w.neighbors.length + EMPORIA.length && r.glut.every((g) => int6(g, 0, 60)), "realm glut");
  requireState4(Array.isArray(r.routes) && r.routes.every((n, i) => int6(n, 0, w.neighbors.length - 1) && (!i || n > r.routes[i - 1])), "realm routes");
  requireState4(int6(r.garrison, 0, MAX_GARRISON) && int6(r.auxilia, 0, 30) && ["auxiliaUntil", "tumultusUntil", "reliefUntil", "sanctionUntil"].every((k) => int6(r[k])) && Number.isSafeInteger(r.tumultusLast), "realm forces");
  requireState4(keys(r.lent) === "men,until" && int6(r.lent.men, 0, 100) && int6(r.lent.until), "realm loan");
  requireState4(r.peoples.length === (townOf(w.options.scenario)?.peoples?.length ?? 0) && r.peoples.every((p, i) => keys(p) === "client,dues,heard,id,raided,stance,strength,temper,trade,truceUntil,worked" && p.id === i && STANCES.includes(p.stance) && int6(p.strength, 0, 90) && int6(p.truceUntil) && Number.isSafeInteger(p.raided) && typeof p.trade === "boolean" && int6(p.dues, 0, 2) && int6(p.temper, 0, 100) && Number.isSafeInteger(p.heard) && Number.isSafeInteger(p.worked) && typeof p.client === "boolean"), "realm peoples");
  requireState4(keys(r.rome) === "envoy,friends,influence" && int6(r.rome.influence, 0, 100) && Number.isSafeInteger(r.rome.envoy) && r.rome.friends.length === 3 && r.rome.friends.every((f) => keys(f) === "favour,name" && typeof f.name === "string" && int6(f.favour, 0, 100)), "realm Rome");
  requireState4(r.dedications.every((d, i) => keys(d) === "god,tile" && GOD_IDS.includes(d.god) && int6(d.tile, 0, w.map.tiles.length - 1) && (!i || d.tile > r.dedications[i - 1].tile)) && new Set(r.dedications.map((d) => d.god)).size === r.dedications.length, "realm dedications");
  requireState4(r.vow === null || keys(r.vow) === "due" && int6(r.vow.due), "realm vow");
  requireState4(r.event === null || keys(r.event) === "good,kind,neighbor,people" && Object.hasOwn(REALM_PETITIONS, r.event.kind), "realm event");
  requireState4(Array.isArray(r.book) && r.book.length <= 240 && r.book.every((b) => keys(b) === "amount,day,debt,estate,kind,name,share,tenant" && int6(b.day, 0, w.day) && int6(b.estate, 0, w.estates.length - 1) && typeof b.tenant === "string" && typeof b.name === "string" && ["lease", "harvest", "rent", "mediation", "eviction"].includes(b.kind) && int6(b.amount) && int6(b.share) && int6(b.debt)), "realm ledger");
  requireState4(keys(r.tally) === "caravans,catch,dues,raids,visitors,voyages" && Object.values(r.tally).every((v) => int6(v)), "realm tally");
  validateHouse(w, requireState4, int6);
  validateTownHouses(w, requireState4, int6);
  validateInscriptions(w, requireState4, int6, getBuildings(w));
}

// src/chronology.js
var HISTORICAL_TIMELINE = Object.freeze([
  { id: "world.hannibal-italy", yearBCE: 218, withinYear: 210, title: "Hannibal reaches northern Italy", claim: "claim.hannibal-218", text: "The wider war alters military demand and the security of roads. Its consequences here depend on supplies, routes and policy.", duration: 360, modifiers: { roadSecurityDelta: -1800, seaSecurityDelta: -800, militaryDemandBp: 14e3, externalSupplyBp: 8500 } },
  { id: "world.trasimene", yearBCE: 217, withinYear: 90, title: "News from Lake Trasimene", claim: "claim.trasimene-217", text: "A Roman defeat intensifies uncertainty in central Italy. Officials seek supplies and travelers report disrupted traffic.", duration: 270, modifiers: { roadSecurityDelta: -3e3, seaSecurityDelta: 0, militaryDemandBp: 16e3, externalSupplyBp: 8e3 } },
  { id: "world.cannae", yearBCE: 216, withinYear: 150, title: "The war after Cannae", claim: "claim.cannae-216", text: "War and changing allegiances put pressure on transport and obligations. No local famine or population loss is imposed by this event.", duration: 540, modifiers: { roadSecurityDelta: -2500, seaSecurityDelta: -1400, militaryDemandBp: 18e3, externalSupplyBp: 7e3 } }
]);
function scheduleTimeline(seed, startYearBCE, mode) {
  if (!Number.isSafeInteger(seed) || seed < 0 || !Number.isSafeInteger(startYearBCE) || startYearBCE < 1 || startYearBCE > 1e3 || !["chronology", "grounded", "counterfactual"].includes(mode)) throw new Error("Invalid historical schedule request");
  if (mode === "counterfactual") return Array.from({ length: 12 }, (_, i) => {
    const day = 360 + i * 720 + keyedRandom(seed, "counterfactual-boundary", i) % 360;
    return { id: "counterfactual.pressure-" + i, day, yearBCE: startYearBCE - Math.floor(day / 360), title: "Uncertain pressure from beyond the region", claim: null, text: "A hypothetical regional disturbance changes trade risk and military demand. This event is invented.", duration: 180 + keyedRandom(seed, "counterfactual-duration", i) % 181, modifiers: { roadSecurityDelta: -1e3 - keyedRandom(seed, "counterfactual-risk", i) % 2e3, seaSecurityDelta: -800, militaryDemandBp: 13e3, externalSupplyBp: 8500 }, dateBasis: "Counterfactual procedural event" };
  });
  return HISTORICAL_TIMELINE.filter((e) => e.yearBCE <= startYearBCE).map((e) => ({ ...structuredClone(e), day: Math.max(0, (startYearBCE - e.yearBCE) * 360 + e.withinYear + (mode === "grounded" ? keyedRandom(seed, "historical-timing", e.id) % 361 - 180 : 0)), dateBasis: mode === "chronology" ? "Historical year; within-year placement uses the simplified game calendar" : "Historically grounded timing with seeded variation" })).sort((a, b) => a.day - b.day || (a.id < b.id ? -1 : 1));
}

// src/logistics.js
var ROOT = ["grain", "timber", "stone", "iron", "ore", "tools"];
var integer4 = (n, min = 0, max2 = 1e12) => Number.isSafeInteger(n) && n >= min && n <= max2;
var role = (w, t) => getBuildings(w)[t?.building?.type]?.role;
var complete = (w, r) => w.map.tiles.some((t) => functioning(t) && role(w, t) === r);
var goods = (w) => Object.fromEntries(Object.keys(getContent(w).commodities).map((k) => [k, 0]));
var title = (w, estate) => w.society.tenures.find((t) => t.estate === estate).owner;
var publicStock = (w, k) => ROOT.includes(k) ? w[k] : w.inventory[k];
function changePublic(w, k, q) {
  if (ROOT.includes(k)) w[k] += q;
  else w.inventory[k] += q;
}
function count(w, k, q) {
  if (k === "grain") return;
  const l = w.logistics.ledger[k];
  l[q >= 0 ? "produced" : "consumed"] += Math.abs(q);
}
function consumeCommodity(w, k, q) {
  if (k !== "grain") w.logistics.ledger[k].consumed += q;
  if (k === "meat") w.logistics.productLedger.meatConsumed = w.logistics.ledger.meat.consumed;
}
function produceCommodity(w, k, q) {
  count(w, k, q);
  if (k === "meat" || k === "wool") w.logistics.productLedger[k + "Produced"] = w.logistics.ledger[k].produced;
}
function adj(w, t) {
  const { width: W, height: H, tiles: T } = w.map, out = [];
  if (t.y > 0) out.push(T[t.id - W]);
  if (t.x > 0) out.push(T[t.id - 1]);
  if (t.x < W - 1) out.push(T[t.id + 1]);
  if (t.y < H - 1) out.push(T[t.id + W]);
  return out;
}
function access(w) {
  const starts = builtTiles(w).filter((t) => functioning(t) && role(w, t) === "forum").flatMap((t) => [t.id, ...adj(w, t).map((n) => n.id)]);
  return connectedRoads(w.map, starts);
}
function totalCommodity(w, k) {
  const l = w.logistics;
  return publicStock(w, k) + l.stores.reduce((n, s) => n + (s.goods[k] ?? 0), 0) + l.privateInventory.reduce((n, s) => n + s[k], 0) + l.productStores.reduce((n, s) => n + (s.goods[k] ?? 0), 0) + l.market.goods[k] + l.shipments.filter((s) => s.status !== "arrived" && s.commodity === k).reduce((n, s) => n + s.quantity, 0);
}
function commodityBalance(w) {
  return Object.fromEntries(Object.entries(w.logistics.ledger).map(([k, l]) => {
    const actual = totalCommodity(w, k), expected = l.initial + l.produced - l.consumed + l.boundaryIn - l.boundaryOut;
    return [k, { actual, expected, error: actual - expected }];
  }));
}
function createLogistics(w) {
  const empty = goods(w), deposits = [];
  for (const [commodity, terrain, total] of [["stone", "hill", w.deposits.stone], ["ore", "hill", w.deposits.iron], ["timber", "forest", w.deposits.timber]]) {
    const tiles = w.map.tiles.filter((t) => t.terrain === terrain);
    if (!tiles.length && total) throw new Error("Spatial deposits require suitable terrain");
    const weights = tiles.map((t) => commodity === "ore" ? LODE_WEIGHTS[roll(w, "lode", t.id, 4)] : 1), sum2 = weights.reduce((n, x) => n + x, 0), base2 = weights.map((x) => Math.floor(total * x / sum2)), left = total - base2.reduce((n, x) => n + x, 0);
    tiles.forEach((t, i) => {
      const quantity = base2[i] + (i < left ? 1 : 0);
      deposits.push({ tile: t.id, commodity, remaining: quantity, capacity: quantity });
    });
  }
  const l = {
    version: 2,
    deposits,
    stores: [...new Set(deposits.map((d) => d.tile))].sort((a, b) => a - b).map((tile) => ({ node: "tile" + tile, tile, goods: { timber: 0, stone: 0, ore: 0 } })),
    workers: {},
    crops: w.estates.map((e) => ({ estate: e.id, crop: "grain", planted: w.day, lastHarvest: w.day })),
    privateInventory: w.cohorts.map(() => ({ ...empty })),
    market: { node: "external", cash: 1e5, goods: Object.fromEntries(Object.keys(empty).map((k) => [k, ["grain", "wool", "meat"].includes(k) ? 0 : 500])), prices: Object.fromEntries(Object.keys(empty).map((k) => [k, k === "tools" ? 8 : k === "iron" ? 5 : 2])), spent: 0, received: 0 },
    shipments: [],
    nextShipment: 0,
    legacy: {},
    freight: 0,
    ledger: {},
    strategic: { applied: [], roadSecurityDelta: 0, seaSecurityDelta: 0, militaryDemandBp: 1e4, externalSupplyBp: 1e4, until: 0 },
    grazing: [3, 17].map((estate, herd) => ({ herd, estate, tile: w.map.tiles.find((t) => t.estateId === estate).id, grass: w.herds[herd].pasture, disease: 0 })),
    productStores: w.estates.map((e) => ({ estate: e.id, goods: { wool: 0, meat: 0 } })),
    products: w.cohorts.map(() => ({ wool: 0, meat: 0 })),
    productLedger: { woolProduced: 0, meatProduced: 0, meatConsumed: 0 },
    wildlife: deposits.filter((d) => d.commodity === "timber" && adj(w, w.map.tiles[d.tile]).some((t) => t.terrain === "field")).slice(0, 32).map((d) => ({ tile: d.tile, population: 8, capacity: 12, initial: 8, born: 0, hunted: 0, displaced: 0, cropLoss: 0, herdLoss: 0 })),
    landValues: [],
    privateReviews: 0,
    monthAudits: []
  };
  const previous = w.logistics;
  w.logistics = l;
  for (const k of Object.keys(empty).filter((k2) => k2 !== "grain")) l.ledger[k] = { initial: totalCommodity(w, k), produced: 0, consumed: 0, boundaryIn: 0, boundaryOut: 0 };
  try {
    if (w.content.scenarioContracts?.[w.options.scenario]) validateRequiredMarkets(w, logisticsGraph(w));
  } finally {
    if (previous) w.logistics = previous;
    else delete w.logistics;
  }
  return l;
}
function activeLegacy(w) {
  return w.queue.filter((e) => e.type === "arrival").map((e) => w.logistics.legacy[String(e.data.id)]).filter(Boolean);
}
function usedEdges(w) {
  const used = {};
  for (const p of [...w.logistics.shipments, ...activeLegacy(w)]) if (p.edge && p.due > w.day) used[p.edge] = (used[p.edge] ?? 0) + (p.quantity ?? w.shipments[Number(p.shipment)]?.quantity ?? 0);
  return used;
}
var pass = null;
function graphPass(w, run) {
  if (pass?.w === w) return run();
  const outer = pass;
  pass = { w, graph: null };
  try {
    return run();
  } finally {
    pass = outer;
  }
}
function logisticsGraph(w) {
  return pass?.w === w ? pass.graph ??= indexGraph(buildGraph(w)) : buildGraph(w);
}
function buildGraph(w) {
  const ostia = w.geography?.atlasId === "ostia-castrum";
  const forum = w.geography ? builtTiles(w).find((t) => functioning(t) && role(w, t) === "forum") : null, cx = forum?.x ?? 12, cy = forum?.y ?? 13;
  const l = w.logistics, reached = access(w), nodes = [{ id: "city" }, { id: "external" }, ...w.neighbors.map((n) => ({ id: "n" + n.id })), ...w.neighbors.map((n) => ({ id: "port" + n.id })), ...l.stores.map((s) => ({ id: s.node })), ...w.estates.map((e) => ({ id: "estate" + e.id }))], edges = [];
  const risk = l.strategic, works = worksCount(w, (k) => getBuildings(w)[k]?.role), landing2 = hasWaterAccess(works), guard = securityBonusBp(works);
  for (const r of w.routes) {
    const water = r.type === "river" ? w.weather === "dry" ? 45 : w.weather === "storm" ? stormFactor(works) : 100 : 100;
    const cap = Math.max(1, Math.floor(r.capacity * water * r.condition * (r.type === "road" ? 1e4 : harborCapacityBp(works)) / 1e8)), open3 = r.open && r.closedUntil <= w.day && r.condition >= 20 && (r.type === "road" || landing2);
    const security = clamp(1e4 + (r.type === "road" ? risk.roadSecurityDelta : r.type === "sea" ? risk.seaSecurityDelta : 0) + (r.type === "river" ? 0 : guard), 0, 1e4);
    const days = r.travelDays, first = Math.max(1, Math.floor(days / 2)), second = Math.max(1, days - first), cost = r.type === "road" ? 18 : r.type === "river" ? 8 : 6;
    const a = "n" + r.from, b = ostia && r.id >= 4 && r.id <= 6 ? "n3" : "port" + r.from;
    for (const [id2, from, to, d, c3] of [[`r${r.id}:a`, a, b, first, Math.floor(cost / 2) + Math.ceil((1e4 - security) / 1e3)], [`r${r.id}:b`, b, "city", second, Math.ceil(cost / 2)], [`r${r.id}:up-a`, "city", b, second + (r.type === "river" ? 2 : 0), Math.ceil(cost / 2) + (r.type === "river" ? 4 : 0)], [`r${r.id}:up-b`, b, a, first + (r.type === "river" ? 1 : 0), Math.floor(cost / 2) + (r.type === "river" ? 3 : 0)]]) edges.push({ id: id2, from, to, type: r.type, days: d, cost: c3, capacity: r.type === "river" && id2.includes(":up") ? Math.max(1, Math.floor(cap * 65 / 100)) : cap, open: open3, security, ...r.type === "river" ? { waterMin: 50, waterMax: 130 } : {} });
  }
  const sea = landing2, supply = l.strategic.externalSupplyBp;
  edges.push({ id: "external:in", from: "external", to: ostia ? "city" : "n3", type: "sea", days: 5, cost: 6, capacity: Math.max(1, Math.floor(800 * supply / 1e4)), open: sea && w.weather !== "storm", security: clamp(9500 + risk.seaSecurityDelta, 0, 1e4), seasonStart: 30, seasonEnd: 330 }, { id: "external:out", from: ostia ? "city" : "n3", to: "external", type: "sea", days: 4, cost: 5, capacity: 800, open: sea && w.weather !== "storm", security: clamp(9500 + risk.seaSecurityDelta, 0, 1e4), seasonStart: 30, seasonEnd: 330 });
  for (const s of l.stores) {
    const t = w.map.tiles[s.tile], open3 = hasRoadAccess(w.map, t.id, reached);
    edges.push({ id: s.node + ":haul", from: s.node, to: "city", type: "road", days: Math.max(1, Math.ceil((Math.abs(t.x - cx) + Math.abs(t.y - cy)) / 5)), cost: 2, capacity: 150, open: open3, security: 1e4 });
  }
  const estateTile = /* @__PURE__ */ new Map();
  for (const t of w.map.tiles) if (t.estateId !== void 0 && !estateTile.has(t.estateId)) estateTile.set(t.estateId, t);
  for (const e of w.estates) {
    const t = estateTile.get(e.id);
    edges.push({ id: "estate" + e.id + ":haul", from: "estate" + e.id, to: "city", type: "road", days: Math.max(1, Math.ceil((Math.abs(t.x - cx) + Math.abs(t.y - cy)) / 5)), cost: 2, capacity: 150, open: hasRoadAccess(w.map, t.id, reached), security: 1e4 });
  }
  return { nodes, edges };
}
var routeOptions = (w, q) => ({ day: w.day, quantity: q, waterLevel: w.weather === "dry" ? 45 : w.weather === "storm" ? 140 : 100 });
function regionalPlan(w, neighbor, q) {
  return planRoute(logisticsGraph(w), "n" + neighbor, "city", routeOptions(w, q), usedEdges(w));
}
function regionalAidPlan(w, neighbor) {
  return route(w, "city", "n" + neighbor, 200);
}
function launchRegionalAid(w, neighbor, plan) {
  w.grain -= 200;
  w.stats.grainLedger.aid += 200;
  w.treasury -= plan.cost;
  w.logistics.freight += plan.cost;
  const cargo = ship(w, { from: "city", to: "n" + neighbor, commodity: "grain", quantity: 200, plan });
  cargo.purpose = "aid";
}
function route(w, from, to, q) {
  return planRoute(logisticsGraph(w), from, to, routeOptions(w, q), usedEdges(w));
}
function launch(w, p, from, to, q, plan) {
  Object.assign(p, { node: from, to, edge: null, due: 0, path: plan.edges, reroutes: 0, freightRemaining: plan.cost });
  graphPass(w, () => startLeg(w, p, q, plan));
}
function startLeg(w, p, q, plan = null) {
  plan ??= route(w, p.node, p.to, q);
  if (!plan) {
    p.edge = null;
    p.due = 0;
    p.status = "held";
    return false;
  }
  const edge = logisticsGraph(w).edges.find((e) => e.id === plan.edges[0]);
  if (!edge) return false;
  const cost = Math.ceil(q * edge.cost / 100), extra = Math.max(0, cost - p.freightRemaining), legacy = p.shipment !== void 0 ? w.shipments[Number(p.shipment)] : null, privatePayer = legacy?.to === "market";
  const payer = privatePayer ? w.society.groups.find((g) => g.id === title(w, legacy.estate ?? 0)) : null, cash = payer ? payer.wealth : w.treasury;
  if (cash < extra) {
    p.edge = null;
    p.due = 0;
    p.status = "held";
    return false;
  }
  if (extra) {
    if (payer) changeGroupWealth(w, payer.id, -extra);
    else w.treasury -= extra;
    w.logistics.freight += extra;
    p.freightRemaining += extra;
  }
  p.freightRemaining -= cost;
  if (p.path?.[0] && p.path[0] !== edge.id) p.reroutes++;
  p.path = plan.edges;
  p.edge = edge.id;
  p.due = w.day + edge.days;
  p.status = "transit";
  return true;
}
var step = (w, p, q) => graphPass(w, () => advanceLeg(w, p, q));
function advanceLeg(w, p, q) {
  if (p.edge && w.day >= p.due) {
    const edge = logisticsGraph(w).edges.find((e) => e.id === p.edge);
    p.node = edge.to;
    p.path = p.path.slice(1);
    p.edge = null;
    p.due = 0;
  }
  if (p.node === p.to) {
    p.status = "arrived";
    return true;
  }
  if (!p.edge) startLeg(w, p, q);
  return false;
}
function launchLegacy(w, s, plan) {
  const p = { shipment: String(s.id) };
  w.logistics.legacy[String(s.id)] = p;
  launch(w, p, "n" + s.from, "city", s.quantity, plan);
}
function stepLegacy(w, s) {
  const p = w.logistics.legacy[String(s.id)];
  if (!p) throw new Error("Missing native grain routing");
  return step(w, p, s.quantity);
}
function legacyNextDay(w, s) {
  const p = w.logistics.legacy[String(s.id)];
  return Math.max(w.day + 1, p?.due ?? 0);
}
var FIELDS2 = { remit: "quantity", extract: "tile workers", haul: "tile commodity quantity", crop: "estate crop", trade: "commodity quantity direction", purchaseProduct: "estate commodity quantity" };
function logisticsSyntax(c3, w) {
  if (!c3 || typeof c3 !== "object" || Array.isArray(c3) || ![Object.prototype, null].includes(Object.getPrototypeOf(c3)) || Reflect.ownKeys(c3).some((k) => typeof k !== "string")) return false;
  const ds = Object.getOwnPropertyDescriptors(c3);
  if (Object.values(ds).some((d) => d.get || d.set || !d.enumerable) || typeof ds.type?.value !== "string") return false;
  const suffix = c3.type.slice(10);
  if (!Object.hasOwn(FIELDS2, suffix)) return false;
  const fields2 = FIELDS2[suffix].split(" ");
  if (!fields2 || Object.keys(c3).length !== fields2.length + 1 || !fields2.every((k) => Object.hasOwn(c3, k))) return false;
  return fields2.every((k) => ["tile", "estate"].includes(k) ? integer4(c3[k], 0, k === "tile" ? (w?.map?.tiles.length ?? 784) - 1 : 19) : ["workers", "quantity"].includes(k) ? integer4(c3[k], 1, k === "workers" ? 24 : 1e6) : typeof c3[k] === "string" && c3[k].length <= 80 && c3[k].length > 0);
}
var failure2 = (code, message) => ({ ok: false, code, message });
function validateLogisticsCommand(w, c3) {
  if (!logisticsSyntax(c3, w)) return failure2("MALFORMED", "Unexpected logistics command fields or values.");
  const l = w.logistics;
  if (!l) return failure2("UNAVAILABLE", "No logistics state");
  if (c3.type === "logistics.crop") {
    const actor2 = w.society.actors.find((a) => a.id === w.society.player), family2 = w.society.groups.find((g) => g.id === actor2.group);
    if (!Object.hasOwn(w.content.crops, c3.crop) || w.society.tenures.find((t) => t.estate === c3.estate)?.owner !== family2.id) return failure2("OWNERSHIP", "Crop assignments require the player family estate and a defined crop.");
    if (l.crops[c3.estate].crop === c3.crop) return failure2("CROP", "That crop is already assigned.");
    if (newContracts(w) && !canPlant(w, l.crops[c3.estate], c3.crop)) return failure2("SEASON", w.settlement && PERENNIAL[c3.crop] ? "Vines and olives are set out between the grain harvest and autumn sowing (days 121\u2013210)." : "Crop changes require an establishment window and an uncommitted field.");
    return w.estates[c3.estate].grain < 20 || family2.wealth < 5 ? failure2("SEED", "Planting needs 20 privately held grain and 5 family coins.") : { ok: true };
  }
  if (!w.authority.spend || !w.authority.trade) return failure2("AUTHORITY", "Public logistics requires trade and spending powers.");
  if (c3.type === "logistics.remit") {
    if (w.options.scenario !== SICILY_ID || c3.quantity > provincialDuty(w).remaining) return failure2("MANDATE", "Only the outstanding Agyrium annual grain mandate may be dispatched.");
    if (w.grain < c3.quantity) return failure2("STOCK", "The civic reserve lacks this grain; private holdings are not confiscated.");
    const p2 = route(w, "city", "n3", c3.quantity);
    return !p2 ? failure2("ROUTE", "The Syracuse depot needs an open road with spare capacity.") : w.treasury < p2.cost ? failure2("FUNDS", "The treasury must cover the freight.") : { ok: true };
  }
  if (c3.type === "logistics.purchaseProduct") {
    const s = l.productStores[c3.estate];
    if (!["wool", "meat"].includes(c3.commodity) || !s || s.goods[c3.commodity] < c3.quantity) return failure2("STOCK", "Purchase actual estate-owned animal goods.");
    const p2 = route(w, "estate" + c3.estate, "city", c3.quantity);
    if (!p2) return failure2("ROUTE", "The estate needs connected roads and free capacity.");
    return w.treasury < c3.quantity * l.market.prices[c3.commodity] + p2.cost ? failure2("FUNDS", "Treasury must cover the owner price and freight.") : { ok: true };
  }
  if (c3.type === "logistics.extract") {
    const t = w.map.tiles[c3.tile], r = role(w, t);
    if (!w.authority.construct || t.owner !== "public" || !functioning(t) || !["quarry", "mine", "forester"].includes(r)) return failure2("OWNERSHIP", "Assign crews only to functioning public extraction works on owned land.");
    if (c3.workers > w.labor) return failure2("LABOR", "Available labor cannot cover this crew.");
    return { ok: true };
  }
  if (c3.type === "logistics.haul") {
    const s = l.stores.find((s2) => s2.tile === c3.tile);
    if (!s || w.map.tiles[c3.tile].owner !== "public" || !Object.hasOwn(s.goods, c3.commodity) || (s.goods[c3.commodity] ?? 0) < c3.quantity) return failure2("STOCK", "Haul actual publicly owned material at this deposit.");
    const p2 = route(w, s.node, "city", c3.quantity);
    return !p2 ? failure2("ROUTE", "No connected road with free capacity.") : w.treasury < p2.cost ? failure2("FUNDS", "Freight requires existing treasury coins.") : { ok: true };
  }
  if (!Object.hasOwn(w.content.commodities, c3.commodity) || c3.commodity === "grain" || !["buy", "sell"].includes(c3.direction)) return failure2("TRADE", "Trade a defined non-grain commodity and explicit buy/sell direction.");
  const buy = c3.direction === "buy", from = buy ? "external" : "city", to = buy ? "city" : "external", p = route(w, from, to, c3.quantity), price = l.market.prices[c3.commodity] * c3.quantity;
  if (!p) return failure2("ROUTE", "No currently navigable external route with capacity.");
  if ((buy ? l.market.goods[c3.commodity] : publicStock(w, c3.commodity)) < c3.quantity) return failure2("STOCK", "Seller lacks this finite commodity stock.");
  if ((buy ? w.treasury : l.market.cash) < price + (buy ? p.cost : 0) || !buy && w.treasury < p.cost) return failure2("FUNDS", "Buyer and freight payer must hold real coins.");
  return { ok: true };
}
function ship(w, { from, to, commodity, quantity, owner = "public", plan }) {
  const l = w.logistics, p = { id: l.nextShipment++, commodity, quantity, owner, depart: w.day, status: "transit", node: from, to, edge: null, due: 0, path: [], reroutes: 0 };
  launch(w, p, from, to, quantity, plan);
  l.shipments.push(p);
  return p;
}
function executeLogisticsCommand(w, c3) {
  const valid = validateLogisticsCommand(w, c3);
  if (!valid.ok) return valid;
  const l = w.logistics;
  if (c3.type === "logistics.remit") {
    const plan2 = route(w, "city", "n3", c3.quantity);
    w.grain -= c3.quantity;
    w.stats.grainLedger.aid += c3.quantity;
    w.treasury -= plan2.cost;
    l.freight += plan2.cost;
    ship(w, { from: "city", to: "n3", commodity: "grain", quantity: c3.quantity, plan: plan2 });
    return { ok: true };
  }
  if (c3.type === "logistics.purchaseProduct") {
    const plan2 = route(w, "estate" + c3.estate, "city", c3.quantity), price2 = c3.quantity * l.market.prices[c3.commodity], owner = w.society.tenures.find((t) => t.estate === c3.estate).owner;
    l.productStores[c3.estate].goods[c3.commodity] -= c3.quantity;
    w.treasury -= price2 + plan2.cost;
    changeGroupWealth(w, owner, price2);
    l.freight += plan2.cost;
    ship(w, { from: "estate" + c3.estate, to: "city", commodity: c3.commodity, quantity: c3.quantity, plan: plan2 });
    syncProducts(w);
    return { ok: true };
  }
  if (c3.type === "logistics.extract") {
    l.workers[c3.tile] = c3.workers;
    return { ok: true };
  }
  if (c3.type === "logistics.crop") {
    const e = w.estates[c3.estate], actor2 = w.society.actors.find((a) => a.id === w.society.player), payer = w.society.groups.find((g) => g.id === actor2.group), artisan = w.society.groups.find((g) => g.cohort === 2);
    const seed = newContracts(w) && c3.crop === "grain" ? 0 : 20;
    e.grain -= seed;
    w.stats.consumed += seed;
    for (const [g, q] of [[payer, -5], [artisan, 5]]) {
      g.wealth += q;
      w.cohorts[g.cohort].wealth += q;
      w.society.aggregate[g.cohort].wealth += q;
    }
    Object.assign(l.crops[c3.estate], { crop: c3.crop, planted: w.day, lastHarvest: w.day });
    if (newContracts(w)) l.crops[c3.estate].work = c3.crop === "grain" ? createStapleWork(w, l.crops[c3.estate]) : null;
    cropChanged(w, c3.estate, c3.crop);
    return { ok: true };
  }
  if (c3.type === "logistics.haul") {
    const s = l.stores.find((s2) => s2.tile === c3.tile), plan2 = route(w, s.node, "city", c3.quantity);
    s.goods[c3.commodity] -= c3.quantity;
    w.treasury -= plan2.cost;
    l.freight += plan2.cost;
    ship(w, { from: s.node, to: "city", commodity: c3.commodity, quantity: c3.quantity, plan: plan2 });
    return { ok: true };
  }
  const buy = c3.direction === "buy", from = buy ? "external" : "city", to = buy ? "city" : "external", plan = route(w, from, to, c3.quantity), price = l.market.prices[c3.commodity] * c3.quantity;
  if (buy) {
    l.market.goods[c3.commodity] -= c3.quantity;
    w.treasury -= price + plan.cost;
    l.market.cash += price;
    l.market.received += price;
  } else {
    changePublic(w, c3.commodity, -c3.quantity);
    l.market.cash -= price;
    w.treasury += price - plan.cost;
    l.market.spent += price;
  }
  l.freight += plan.cost;
  ship(w, { from, to, commodity: c3.commodity, quantity: c3.quantity, plan });
  return { ok: true };
}
var GRAIN_YIELD = 140;
function harvestCrops(w) {
  let total = 0, tax = 0, harvested = false;
  const labor = clamp(Math.floor(w.labor * 100 / Math.max(1, w.baseLabor)), 20, 100), traction = w.herds[0].count >= 20 && w.logistics.grazing[0].disease === 0 ? 105 : 90, tools = w.tools >= 20 ? 105 : 95;
  for (const a of w.logistics.crops) {
    const crop2 = w.content.crops[a.crop];
    if ((w.day - 1) % 360 + 1 !== harvestDayOf(w, crop2) || a.lastHarvest === w.day || w.day - a.planted < 30 || !bearing(w, a.estate)) continue;
    const e = w.estates[a.estate], variation = 90 + keyedRandom(w.seed, "yield", e.id + ":" + w.day) % 21;
    const worked = newContracts(w) && a.crop === "grain", effectiveLabor = worked ? 100 : labor;
    const base2 = Math.floor(e.area * crop2.yield * e.soil * w.harvestForecast * effectiveLabor * traction * tools * variation * (crop2.commodity === "grain" && newContracts(w) ? GRAIN_YIELD : 100) / 1e14), q = worked ? Math.floor(base2 * stapleYieldFactor(w, a) / 1e4) : base2;
    a.lastHarvest = w.day;
    harvested = true;
    if (crop2.commodity === "grain") {
      const share = Math.floor(q * w.taxRate / 100);
      e.grain += q - share;
      tenantHarvest(w, e, q, q - share);
      total += q;
      tax += share;
    } else {
      w.logistics.privateInventory[e.owner][crop2.commodity] += q;
      produceCommodity(w, crop2.commodity, q);
      w.stats.commodityProduced[crop2.commodity] = (w.stats.commodityProduced[crop2.commodity] ?? 0) + q;
    }
    e.soil = clamp(e.soil + (w.conserve ? 1 : -1), 55, 100);
  }
  if (total || tax) {
    w.grain += tax;
    w.stats.grainLedger.harvest += tax;
    w.stats.produced += total;
    w.stats.harvest = total;
    w.stats.lastHarvest = total;
  }
  if (harvested) {
    const worn = Math.min(w.tools, 8);
    w.tools -= worn;
    consumeCommodity(w, "tools", worn);
  }
  return { total, tax, labor };
}
var timelines = /* @__PURE__ */ new WeakMap();
function timelineFor(w) {
  const key = w.seed + "|" + w.startYearBCE + "|" + w.historyMode;
  let t = timelines.get(w);
  if (!t || t.key !== key) {
    t = { key, events: w.startYearBCE >= 1 ? scheduleTimeline(w.seed, w.startYearBCE, w.historyMode) : [] };
    timelines.set(w, t);
  }
  return t.events;
}
function strategic(w, ctx) {
  const s = w.logistics.strategic;
  if (s.until && w.day > s.until) {
    Object.assign(s, { roadSecurityDelta: 0, seaSecurityDelta: 0, militaryDemandBp: 1e4, externalSupplyBp: 1e4, until: 0 });
  }
  for (const event of timelineFor(w)) if (event.day === w.day && !s.applied.includes(event.id)) {
    s.applied.push(event.id);
    Object.assign(s, event.modifiers, { until: w.day + event.duration });
    ctx.report?.("region", event.title, event.text, "significant");
  }
}
function advanceLogistics(w, ctx = {}) {
  const l = w.logistics;
  strategic(w, ctx);
  graphPass(w, () => {
    for (const p of activeLegacy(w)) {
      const s = w.shipments[Number(p.shipment)];
      if (s?.status === "transit") step(w, p, s.quantity);
    }
    for (const p of l.shipments) if (p.status !== "arrived" && step(w, p, p.quantity)) {
      if (p.commodity === "grain") {
        const neighbor = w.neighbors.find((n) => "n" + n.id === p.to);
        neighbor.grain += p.quantity;
        if (p.purpose === "aid") {
          neighbor.trust = clamp(neighbor.trust + 15, 0, 100);
          w.society.relations.find((r) => r.neighbor === neighbor.id).trust = neighbor.trust;
          neighbor.memories.push({ day: w.day, action: "aid" });
          if (neighbor.memories.length > 20) neighbor.memories.shift();
        }
      } else if (p.to === "city") changePublic(w, p.commodity, p.quantity);
      else l.market.goods[p.commodity] += p.quantity;
      p.status = "arrived";
      p.edge = null;
      p.due = 0;
      p.path = [];
      if (p.owner !== "trade") ctx.report?.("region", "Material delivered", p.quantity + " " + p.commodity + " reached " + p.to + ".");
    }
  });
}
var LODE_WEIGHTS = Object.freeze([1, 2, 3, 6]);
function monthlyLogistics(w, ctx = {}) {
  const l = w.logistics;
  let labor = w.labor;
  for (const t of builtTiles(w)) {
    const b = t.building, d = getBuildings(w)[b.type], p = d?.production;
    if (!functioning(t)) continue;
    if (p && labor >= p.labor && t.owner === "public" && !Object.entries(p.inputs).some(([k2, q2]) => publicStock(w, k2) < q2) && !(w.settlement && storesFull(w, p.outputs))) {
      labor -= p.labor;
      for (const [k2, q2] of Object.entries(p.inputs)) {
        changePublic(w, k2, -q2);
        consumeCommodity(w, k2, q2);
      }
      for (const [k2, q2] of Object.entries(p.outputs)) {
        changePublic(w, k2, q2);
        produceCommodity(w, k2, q2);
        w.stats.commodityProduced[k2] = (w.stats.commodityProduced[k2] ?? 0) + q2;
      }
    }
    const r = d?.role, k = r === "quarry" ? "stone" : r === "mine" ? "ore" : r === "forester" ? "timber" : null;
    if (!k || t.owner !== "public") continue;
    const workers = Math.min(l.workers[t.id] ?? 8, labor), deposit = l.deposits.find((a) => a.commodity === k && a.remaining > 0 && (a.tile === t.id || k === "timber" && adj(w, t).some((n) => n.id === a.tile)) && w.map.tiles[a.tile].owner === "public");
    if (!deposit || workers < 1 || w.tools < 1) continue;
    const q = Math.min(deposit.remaining, workers * (k === "ore" ? 2 : k === "timber" && w.conserve ? 1 : 3), k === "ore" ? w.timber * 2 : 1e6);
    if (!q) continue;
    labor -= workers;
    w.tools--;
    consumeCommodity(w, "tools", 1);
    if (k === "ore") {
      const fuel = Math.ceil(q / 2);
      w.timber -= fuel;
      consumeCommodity(w, "timber", fuel);
    }
    deposit.remaining -= q;
    l.stores.find((s) => s.tile === deposit.tile).goods[k] += q;
    produceCommodity(w, k, q);
    if (k !== "ore") w.stats.resourceProduced[k] += q;
    else w.stats.commodityProduced.ore = (w.stats.commodityProduced.ore ?? 0) + q;
  }
  for (const t of builtTiles(w).filter((t2) => functioning(t2) && role(w, t2) === "smithy" && t2.owner === "public")) {
    const q = Math.min(w.ore, w.timber, Math.min(8, labor));
    if (q) {
      labor -= q;
      w.ore -= q;
      w.timber -= q;
      w.iron += q;
      consumeCommodity(w, "ore", q);
      consumeCommodity(w, "timber", q);
      produceCommodity(w, "iron", q);
      w.stats.resourceProduced.iron += q;
    }
    const tools = Math.min(w.iron, 4, Math.floor(labor / 2));
    labor -= tools * 2;
    w.iron -= tools;
    w.tools += tools;
    consumeCommodity(w, "iron", tools);
    produceCommodity(w, "tools", tools);
    w.stats.resourceProduced.tools += tools;
  }
  let growth = w.conserve ? 12 : l.grazing.some((g) => g.grass < 40 && adj(w, w.map.tiles[g.tile]).some((t) => t.terrain === "forest")) ? 1 : 3;
  for (const d of l.deposits.filter((d2) => d2.commodity === "timber")) {
    const q = Math.min(growth, d.capacity - d.remaining);
    d.remaining += q;
    growth -= q;
    if (!growth) break;
  }
  w.deposits.stone = l.deposits.filter((d) => d.commodity === "stone").reduce((n, d) => n + d.remaining, 0);
  w.deposits.iron = l.deposits.filter((d) => d.commodity === "ore").reduce((n, d) => n + d.remaining, 0);
  w.deposits.timber = l.deposits.filter((d) => d.commodity === "timber").reduce((n, d) => n + d.remaining, 0);
  graphPass(w, () => {
    for (const s of l.stores) for (const [k, stock3] of Object.entries(s.goods)) if (stock3 > 0 && w.map.tiles[s.tile].owner === "public") {
      const q = Math.min(stock3, 150), plan = route(w, s.node, "city", q);
      if (plan && w.treasury >= plan.cost) {
        s.goods[k] -= q;
        w.treasury -= plan.cost;
        l.freight += plan.cost;
        ship(w, { from: s.node, to: "city", commodity: k, quantity: q, plan });
      }
    }
  });
  consumeMeat(w);
  labor = wildlife(w, labor);
  animals(w);
  urban(w, labor, ctx);
  syncProducts(w);
  l.monthAudits.push({ day: w.day, balance: commodityBalance(w) });
  if (l.monthAudits.length > 120) l.monthAudits.shift();
}
function animals(w) {
  const l = w.logistics, pastures = w.map.tiles.filter((n) => functioning(n) && role(w, n) === "pasture").length * 40;
  for (const g of l.grazing) {
    const h = w.herds[g.herd], t = w.map.tiles[g.tile], capacity = 40 + adj(w, t).filter((n) => n.terrain === "grass" || n.terrain === "field").length * 20 + pastures;
    const pressure = h.count * (h.species === "cattle" ? 2 : 1), regionalPressure = w.herds[0].count * 2 + w.herds[1].count, regionalCapacity = 100 + w.map.tiles.filter((n) => functioning(n) && role(w, n) === "pasture").length * 40;
    g.grass = clamp(g.grass + (pressure > capacity || regionalPressure > regionalCapacity ? -4 : 2) + (w.conserve ? 1 : 0), 0, 100);
    g.disease = Math.max(0, g.disease - 10);
    if (w.day > 360 && keyedRandom(w.seed, "herd-disease", w.day, h.id) % 100 < (g.grass < 30 ? 25 : 2)) g.disease = 50;
    if (w.day % 180 === 0 && g.grass > 50 && !g.disease) h.count += Math.max(1, Math.floor(h.count / 20));
    if ((g.grass < 20 || g.disease > 0) && h.count > 5) {
      h.count--;
      animalOutput(w, g.estate, "meat", 6);
    }
    h.pasture = g.grass;
  }
  w.pasture = Math.floor(l.grazing.reduce((n, g) => n + g.grass, 0) / l.grazing.length);
  if (w.day % 90 === 0) animalOutput(w, l.grazing[1].estate, "wool", Math.floor(w.herds[1].count / 2));
}
function animalOutput(w, estate, k, q) {
  w.logistics.productStores[estate].goods[k] += q;
  produceCommodity(w, k, q);
  w.stats[k] += q;
  w.stats.commodityProduced[k] = (w.stats.commodityProduced[k] ?? 0) + q;
}
function syncProducts(w) {
  const l = w.logistics;
  l.products = w.cohorts.map(() => ({ wool: 0, meat: 0 }));
  for (const s of l.productStores) for (const k of ["wool", "meat"]) l.products[w.estates[s.estate].owner][k] += s.goods[k];
  Object.assign(l.productLedger, { woolProduced: l.ledger.wool.produced, meatProduced: l.ledger.meat.produced, meatConsumed: l.ledger.meat.consumed });
}
function consumeMeat(w) {
  reconcileSociety(w);
  const l = w.logistics;
  function meal(g, q2) {
    if (!q2) return;
    consumeCommodity(w, "meat", q2);
    const food = Math.min(10, Math.floor(q2 * 100 / Math.max(1, g.count))), health = Math.min(3, q2);
    g.food = clamp(g.food + food, 0, 100);
    g.health = clamp(g.health + health, 0, 100);
  }
  for (const s of l.productStores) {
    const g = w.society.groups.find((g2) => g2.id === title(w, s.estate)), q2 = g.count ? Math.min(6, s.goods.meat) : 0;
    s.goods.meat -= q2;
    meal(g, q2);
  }
  const q = Math.min(publicStock(w, "meat"), Math.ceil(w.population / 10));
  changePublic(w, "meat", -q);
  const shares = allocate(q, w.society.groups.map((g) => g.count));
  w.society.groups.forEach((g, i) => meal(g, shares[i]));
  for (const c3 of w.cohorts) for (const k of ["food", "health"]) {
    c3[k] = c3.count ? Math.floor(w.society.groups.filter((g) => g.cohort === c3.id).reduce((n, g) => n + g[k] * g.count, 0) / c3.count) : 0;
    w.society.aggregate[c3.id][k] = c3[k];
  }
  w.health = Math.floor(w.cohorts.reduce((n, c3) => n + c3.health * c3.count, 0) / Math.max(1, w.population));
}
function wildlife(w, labor) {
  const l = w.logistics, fields2 = w.map.tiles.filter((t) => t.estateId !== void 0);
  for (const z of l.wildlife) {
    const t = w.map.tiles[z.tile], d = l.deposits.find((d2) => d2.tile === z.tile && d2.commodity === "timber"), habitat = t.terrain === "forest" && !t.building && !t.road;
    z.capacity = habitat ? Math.floor(12 * d.remaining / Math.max(1, d.capacity)) : 0;
    if (z.population > z.capacity) {
      const lost = z.population - z.capacity;
      z.population -= lost;
      z.displaced += lost;
    }
    if (z.population < z.capacity && w.day % 90 === 0) {
      z.population++;
      z.born++;
    }
    const nearby = fields2.filter((n) => Math.abs(t.x - n.x) + Math.abs(t.y - n.y) <= 2);
    if (z.population && nearby.length && keyedRandom(w.seed, "wildlife-crops", w.day, z.tile) % 3 === 0) {
      const e = w.estates[nearby[keyedRandom(w.seed, "wildlife-target", w.day, z.tile) % nearby.length].estateId], q = Math.min(e.grain, z.population);
      e.grain -= q;
      z.cropLoss += q;
      w.stats.losses += q;
    }
    for (const g of l.grazing) if (z.population && Math.abs(t.x - w.map.tiles[g.tile].x) + Math.abs(t.y - w.map.tiles[g.tile].y) <= 2 && w.herds[g.herd].count > 5 && keyedRandom(w.seed, "wildlife-predation", w.day, z.tile, g.herd) % 12 === 0) {
      w.herds[g.herd].count--;
      z.herdLoss++;
    }
    if (!w.conserve && w.day % 90 === 0 && z.population > 2 && t.owner === "public" && w.authority.spend && w.tools > 0 && w.timber > 0 && labor >= 3) {
      labor -= 3;
      z.population--;
      z.hunted++;
      w.timber--;
      consumeCommodity(w, "timber", 1);
      changePublic(w, "meat", 6);
      produceCommodity(w, "meat", 6);
      w.stats.meat += 6;
      w.stats.commodityProduced.meat = (w.stats.commodityProduced.meat ?? 0) + 6;
    }
  }
  return labor;
}
function urban(w, labor, ctx) {
  const l = w.logistics, reached = access(w), market = complete(w, "market");
  l.privateReviews++;
  l.landValues = w.map.tiles.filter((t2) => t2.owner === "private" && t2.terrain === "grass").map((t2) => ({ tile: t2.id, value: 120 + (hasRoadAccess(w.map, t2.id, reached) ? 100 : 0) + (market ? 30 : 0) }));
  const definitions = Object.entries(getBuildings(w)).filter(([, d2]) => d2.role === "producer" && integer4(d2.days, 1, 1e3) && Object.keys(d2.production.inputs).length > 0 && Object.keys(d2.production.outputs).some((k) => l.privateInventory[3][k] < 100));
  for (const t2 of w.map.tiles.filter((t3) => t3.owner === "private" && functioning(t3) && role(w, t3) === "producer" && hasRoadAccess(w.map, t3.id, reached))) {
    const p = getBuildings(w)[t2.building.type].production, owner = 3;
    if (labor < p.labor) continue;
    const purchases = Object.entries(p.inputs).map(([k, q]) => ({ k, q: Math.max(0, q - l.privateInventory[owner][k]) })), cost = purchases.reduce((n, a) => n + a.q * (l.market.prices[a.k] ?? 2), 0);
    if (cost && w.authority.trade && w.authority.spend && w.cohorts[owner].wealth >= cost && purchases.every((a) => publicStock(w, a.k) >= a.q)) {
      for (const a of purchases) {
        changePublic(w, a.k, -a.q);
        l.privateInventory[owner][a.k] += a.q;
      }
      w.cohorts[owner].wealth -= cost;
      w.treasury += cost;
    }
    if (Object.entries(p.inputs).some(([k, q]) => l.privateInventory[owner][k] < q)) continue;
    labor -= p.labor;
    for (const [k, q] of Object.entries(p.inputs)) {
      l.privateInventory[owner][k] -= q;
      consumeCommodity(w, k, q);
    }
    for (const [k, q] of Object.entries(p.outputs)) {
      l.privateInventory[owner][k] += q;
      produceCommodity(w, k, q);
      w.stats.commodityProduced[k] = (w.stats.commodityProduced[k] ?? 0) + q;
    }
    for (const k of Object.keys(p.outputs)) if (w.authority.trade && w.authority.spend && publicStock(w, k) < 20) {
      const price = l.market.prices[k] ?? 2, q = Math.min(10, l.privateInventory[owner][k], 20 - publicStock(w, k), Math.floor(w.treasury / price));
      if (q) {
        l.privateInventory[owner][k] -= q;
        changePublic(w, k, q);
        w.treasury -= q * price;
        w.cohorts[owner].wealth += q * price;
      }
    }
  }
  if (!definitions.length || w.population * 100 >= w.housing * 85 || w.map.tiles.some((t2) => t2.building?.private && role(w, t2) === "producer")) return;
  const [id2, d] = definitions.find(([, d2]) => Object.entries(d2.production.inputs).every(([k, q]) => publicStock(w, k) >= q)) ?? [];
  if (!d || w.cohorts[3].wealth < d.cost + 100 || w.timber < d.timber || w.stone < d.stone || Object.entries(d.materials ?? {}).some(([k, q]) => publicStock(w, k) < q + (k === "timber" ? d.timber : k === "stone" ? d.stone : 0)) || labor < d.production.labor || !w.authority.trade || !w.authority.spend) return;
  const t = w.map.tiles.find((t2) => t2.owner === "private" && t2.terrain === "grass" && !t2.building && !t2.road && hasRoadAccess(w.map, t2.id, reached) && (!d.terrain || d.terrain === t2.terrain) && (!d.adjacentTerrain || adj(w, t2).some((n) => n.terrain === d.adjacentTerrain)));
  if (!t) return;
  w.cohorts[3].wealth -= d.cost;
  w.treasury += d.cost;
  w.timber -= d.timber;
  w.stone -= d.stone;
  consumeCommodity(w, "timber", d.timber);
  consumeCommodity(w, "stone", d.stone);
  for (const [k, q] of Object.entries(d.materials ?? {})) {
    changePublic(w, k, -q);
    consumeCommodity(w, k, q);
  }
  t.building = { type: id2, progress: 0, level: 1, condition: 100, work: 0, required: d.days * 6, started: w.day, private: true };
  touchBuilt(w);
  ctx.schedule?.(w.day + 1, 2, "construction", { tile: t.id });
  ctx.refresh?.();
  ctx.report?.("economy", "Private workshop commissioned", "Connected streets and finite family capital fund a privately owned workshop.");
}
function rec(v, keys) {
  if (!v || typeof v !== "object" || Array.isArray(v) || Object.keys(v).sort().join(" ") !== keys.split(" ").sort().join(" ")) throw new Error("Invalid logistics record");
}
function inventory(w, v) {
  rec(v, Object.keys(w.content.commodities).join(" "));
  for (const q of Object.values(v)) if (!integer4(q)) throw new Error("Invalid logistics inventory");
}
function validateLogistics(w) {
  const maxTile = w.map.tiles.length - 1;
  const l = w.logistics;
  rec(l, "version deposits stores workers crops privateInventory market shipments nextShipment legacy freight ledger strategic grazing products productStores productLedger wildlife landValues privateReviews monthAudits");
  if (l.version !== 2 || !integer4(l.nextShipment) || !integer4(l.freight) || !integer4(l.privateReviews)) throw new Error("Invalid logistics metadata");
  const set = /* @__PURE__ */ new Set();
  for (const d of l.deposits) {
    rec(d, "tile commodity remaining capacity");
    const key = d.tile + ":" + d.commodity;
    if (set.has(key) || !integer4(d.tile, 0, maxTile) || !["stone", "ore", "timber"].includes(d.commodity) || !integer4(d.remaining, 0, d.capacity) || !integer4(d.capacity)) throw new Error("Invalid spatial deposit");
    set.add(key);
  }
  if (l.deposits.length > (w.map.width === 28 ? 784 : 2 * w.map.tiles.length) || l.stores.length > (w.map.width === 28 ? 400 : w.map.tiles.length) || l.crops.length !== 20 || l.privateInventory.length !== 4 || l.products.length !== 4 || l.grazing.length !== 2) throw new Error("Invalid logistics bounds");
  const stores = /* @__PURE__ */ new Set();
  for (const s of l.stores) {
    rec(s, "node tile goods");
    if (s.node !== "tile" + s.tile || !integer4(s.tile, 0, maxTile) || stores.has(s.tile) || !l.deposits.some((d) => d.tile === s.tile)) throw new Error("Invalid deposit store");
    stores.add(s.tile);
    rec(s.goods, "ore stone timber");
    if (Object.values(s.goods).some((q) => !integer4(q))) throw new Error("Invalid logistics inventory");
  }
  if (l.deposits.some((d) => !stores.has(d.tile))) throw new Error("Missing spatial deposit store");
  for (const [key, n] of Object.entries(l.workers)) if (!/^\d+$/.test(key) || !integer4(+key, 0, maxTile) || !integer4(n, 1, 24)) throw new Error("Invalid extraction workers");
  for (const [i, a] of l.crops.entries()) {
    rec(a, "estate crop planted lastHarvest" + (newContracts(w) ? " work" : ""));
    if (newContracts(w)) validateStapleWork(w, a);
    if (a.estate !== i || !Object.hasOwn(w.content.crops, a.crop) || !integer4(a.planted, 0, w.day) || !integer4(a.lastHarvest, 0, w.day)) throw new Error("Invalid assigned crop");
  }
  for (const v of l.privateInventory) {
    inventory(w, v);
    if (v.grain !== 0) throw new Error("Duplicate private grain");
  }
  rec(l.market, "node cash goods prices spent received");
  inventory(w, l.market.goods);
  if (l.market.goods.grain !== 0) throw new Error("Untracked external grain boundary");
  rec(l.market.prices, Object.keys(w.content.commodities).join(" "));
  if (l.market.node !== "external" || !integer4(l.market.cash) || !integer4(l.market.spent) || !integer4(l.market.received) || Object.values(l.market.prices).some((p) => !integer4(p, 1, 1e4))) throw new Error("Invalid finite external market");
  for (const [key, commodity] of [["stone", "stone"], ["iron", "ore"], ["timber", "timber"]]) if (w.deposits[key] !== l.deposits.filter((d) => d.commodity === commodity).reduce((n, d) => n + d.remaining, 0)) throw new Error("Spatial deposits do not reconcile");
  const graph = logisticsGraph(w), nodes = new Set(graph.nodes.map((n) => n.id)), edges = new Set(graph.edges.map((e) => e.id));
  function path(p, q) {
    if (!integer4(p.freightRemaining) || !nodes.has(p.node) || !nodes.has(p.to) || !Array.isArray(p.path) || p.path.length > 512 || p.path.some((id2) => !edges.has(id2)) || !integer4(p.due, 0, w.day + 360) || !integer4(p.reroutes) || !["transit", "held", "arrived"].includes(p.status) || p.edge !== null && !edges.has(p.edge) || p.edge !== null && p.due <= w.day || !integer4(q, 1, 1e6)) throw new Error("Invalid routed cargo");
    if (p.edge !== null && (graph.edges.find((e) => e.id === p.edge).from !== p.node || p.path[0] !== p.edge) || p.status === "held" && (p.edge !== null || p.due !== 0) || p.status === "arrived" && (p.node !== p.to || p.edge !== null || p.path.length)) throw new Error("Invalid routed cargo position");
    let node = p.node;
    for (const id2 of p.path) {
      const edge = graph.edges.find((e) => e.id === id2);
      if (edge.from !== node) throw new Error("Disconnected cargo path");
      node = edge.to;
    }
    if (p.path.length && node !== p.to) throw new Error("Wrong cargo destination");
  }
  const ids = /* @__PURE__ */ new Set();
  if (l.shipments.length > 1e5) throw new Error("Too many logistics shipments");
  for (const s of l.shipments) {
    const aid = Object.hasOwn(s, "purpose");
    rec(s, "id commodity quantity owner depart status node to edge due path reroutes freightRemaining" + (aid ? " purpose" : ""));
    const grainAllowed = aid ? w.options.contractRevision === "contracts-v1" && s.purpose === "aid" && s.commodity === "grain" && s.quantity === 200 && w.neighbors.some((n) => "n" + n.id === s.to) : w.options.scenario === SICILY_ID && s.to === "n3";
    if (!integer4(s.id, 0, l.nextShipment - 1) || ids.has(s.id) || !Object.hasOwn(w.content.commodities, s.commodity) || (s.commodity === "grain" || aid) && !grainAllowed || s.owner !== "public" && !(w.settlement && s.owner === "trade") || !integer4(s.depart, 0, w.day)) throw new Error("Invalid material shipment");
    ids.add(s.id);
    path(s, s.quantity);
    if (aid && (s.status === "transit" && s.edge === null || s.status === "held" && s.node === s.to || s.depart === w.day && s.node !== "city")) throw new Error("Invalid aid cargo position");
    if (s.status === "arrived" && (s.node !== s.to || s.edge !== null || s.path.length)) throw new Error("Invalid material arrival");
  }
  if (w.options.contractRevision === "contracts-v1" && l.shipments.filter((s) => s.commodity === "grain").reduce((n, s) => n + s.quantity, 0) > w.stats.grainLedger.aid) throw new Error("Regional aid cargo exceeds the recorded grain debit");
  for (const [id2, p] of Object.entries(l.legacy)) {
    rec(p, "shipment node to edge due path reroutes status freightRemaining");
    const s = w.shipments[Number(id2)];
    if (!/^(0|[1-9]\d*)$/.test(id2) || !s || p.shipment !== id2 || p.to !== "city" || s.status === "arrived" && p.status !== "arrived" || s.status === "transit" && p.status === "arrived") throw new Error("Invalid legacy route reference");
    path(p, s.quantity);
    if (s.depart === w.day && (p.node !== "n" + s.from || !p.edge?.startsWith("r" + s.route + ":"))) throw new Error("Invalid shipment departure");
  }
  for (const s of w.shipments) if (!Object.hasOwn(l.legacy, String(s.id))) throw new Error("Missing native grain route metadata");
  for (const k of Object.keys(w.content.commodities).filter((k2) => k2 !== "grain")) {
    const v = l.ledger[k];
    rec(v, "initial produced consumed boundaryIn boundaryOut");
    if (Object.values(v).some((n) => !integer4(n))) throw new Error("Invalid commodity ledger");
  }
  rec(l.ledger, Object.keys(w.content.commodities).filter((k) => k !== "grain").join(" "));
  for (const b of Object.values(commodityBalance(w))) if (b.error !== 0) throw new Error("Commodity ledger does not reconcile");
  rec(l.strategic, "applied roadSecurityDelta seaSecurityDelta militaryDemandBp externalSupplyBp until");
  const timeline = timelineFor(w);
  if (!Array.isArray(l.strategic.applied) || new Set(l.strategic.applied).size !== l.strategic.applied.length || l.strategic.applied.some((id2) => !timeline.some((e) => e.id === id2 && e.day <= w.day)) || !integer4(l.strategic.roadSecurityDelta, -1e4, 0) || !integer4(l.strategic.seaSecurityDelta, -1e4, 0) || !integer4(l.strategic.militaryDemandBp, 1e4, 2e4) || !integer4(l.strategic.externalSupplyBp, 0, 1e4) || !integer4(l.strategic.until, 0, w.day + 540)) throw new Error("Invalid strategic conditions");
  for (const key of ["roadSecurityDelta", "seaSecurityDelta", "militaryDemandBp", "externalSupplyBp", "until"]) {
    const last = timeline.filter((e) => l.strategic.applied.includes(e.id)).at(-1), active = last && w.day <= last.day + last.duration, expected = key === "until" ? active ? last.day + last.duration : 0 : active ? last.modifiers[key] : key.endsWith("Delta") ? 0 : 1e4;
    if (l.strategic[key] !== expected) throw new Error("Strategic conditions do not match chronology");
  }
  for (const [i, g] of l.grazing.entries()) {
    rec(g, "herd estate tile grass disease");
    if (g.herd !== i || !integer4(g.estate, 0, 19) || !integer4(g.tile, 0, maxTile) || w.map.tiles[g.tile].estateId !== g.estate || !integer4(g.grass, 0, 100) || !integer4(g.disease, 0, 100) || g.grass !== w.herds[i].pasture) throw new Error("Invalid grazing ecology");
  }
  if (!Array.isArray(l.productStores) || l.productStores.length !== 20) throw new Error("Invalid animal store bounds");
  const expectedProducts = w.cohorts.map(() => ({ wool: 0, meat: 0 }));
  for (const [i, s] of l.productStores.entries()) {
    rec(s, "estate goods");
    rec(s.goods, "wool meat");
    if (s.estate !== i || Object.values(s.goods).some((q) => !integer4(q))) throw new Error("Invalid estate animal stock");
    for (const k of ["wool", "meat"]) expectedProducts[w.estates[i].owner][k] += s.goods[k];
  }
  for (const [i, p] of l.products.entries()) {
    rec(p, "wool meat");
    if (!integer4(p.wool) || !integer4(p.meat) || p.wool !== expectedProducts[i].wool || p.meat !== expectedProducts[i].meat) throw new Error("Invalid animal product compatibility view");
  }
  rec(l.productLedger, "woolProduced meatProduced meatConsumed");
  if (l.productLedger.woolProduced !== l.ledger.wool.produced || l.productLedger.meatProduced !== l.ledger.meat.produced || l.productLedger.meatConsumed !== l.ledger.meat.consumed) throw new Error("Animal product ledger does not reconcile");
  if (!Array.isArray(l.wildlife) || l.wildlife.length > 32) throw new Error("Invalid wildlife bounds");
  const habitats = /* @__PURE__ */ new Set();
  for (const z of l.wildlife) {
    rec(z, "tile population capacity initial born hunted displaced cropLoss herdLoss");
    if (!integer4(z.tile, 0, maxTile) || habitats.has(z.tile) || !l.deposits.some((d) => d.tile === z.tile && d.commodity === "timber") || !integer4(z.population, 0, 12) || !integer4(z.capacity, 0, 12) || !integer4(z.initial, 0, 12) || ["born", "hunted", "displaced", "cropLoss", "herdLoss"].some((k) => !integer4(z[k])) || z.population !== z.initial + z.born - z.hunted - z.displaced) throw new Error("Invalid spatial wildlife");
    habitats.add(z.tile);
  }
  for (const v of l.landValues) {
    rec(v, "tile value");
    if (!integer4(v.tile, 0, maxTile) || !integer4(v.value, 1, 1e4)) throw new Error("Invalid urban land value");
  }
  if (l.landValues.length > w.map.tiles.length || l.monthAudits.length > 120) throw new Error("Invalid economic history bounds");
  let day = -1;
  for (const a of l.monthAudits) {
    rec(a, "day balance");
    if (!integer4(a.day, day + 1, w.day) || a.day % 30) throw new Error("Invalid monthly audit date");
    day = a.day;
    rec(a.balance, Object.keys(l.ledger).join(" "));
    for (const b of Object.values(a.balance)) {
      rec(b, "actual expected error");
      if (!integer4(b.actual) || !integer4(b.expected) || b.error !== 0) throw new Error("Invalid monthly conservation audit");
    }
  }
  return true;
}

// src/network.js
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";

// src/founding.js
var FOUNDING_SCENARIO = "generated-colony";
var CHARTERS = Object.freeze({
  citizen: Object.freeze({ name: "Roman citizen colony", counts: [130, 300, 30, 20], smallLot: 5, largeLot: 9, landedEvery: 5, status: "Roman citizen colonists", support: { people: 8, landowners: -4, priests: 0 } }),
  latin: Object.freeze({ name: "Latin colony", counts: [200, 180, 50, 50], smallLot: 12, largeLot: 20, landedEvery: 4, status: "Latin colonists", support: { people: -4, landowners: 10, priests: 0 } })
});
var RITES = Object.freeze({
  terrain: Object.freeze({ name: "Follow the land", soil: 4, priests: 0 }),
  cardinal: Object.freeze({ name: "Orient to the heavens", soil: 0, priests: 8 })
});
var AUSPICES = Object.freeze({ proceed: "Found today", wait: "Wait for clear signs" });
var KEYS = ["charter", "rite", "auspices"];
function validateFounding(options) {
  if (!Object.hasOwn(options, "founding")) return;
  const f = options.founding;
  if (!f || typeof f !== "object" || Array.isArray(f) || Object.keys(f).length !== 3 || !KEYS.every((k) => Object.hasOwn(f, k)) || !Object.hasOwn(CHARTERS, f.charter) || !Object.hasOwn(RITES, f.rite) || !Object.hasOwn(AUSPICES, f.auspices)) throw new Error("Unknown founding");
  if ((options.scenario ?? "colony") !== FOUNDING_SCENARIO) throw new Error("Only a new foundation can be founded");
}
var auspicesFavourable = (w) => roll(w, "auspices", 0, 100) >= 35;
function applyFounding(w, founding) {
  const charter = CHARTERS[founding.charter], rite = RITES[founding.rite], support = { ...charter.support };
  charter.counts.forEach((n, i) => {
    w.cohorts[i].count = n;
  });
  w.cohorts[1].status = charter.status;
  w.cohorts[0].name = "Landless households";
  w.population = charter.counts.reduce((s, n) => s + n, 0);
  for (const e of w.estates) {
    const landed = e.id % charter.landedEvery === charter.landedEvery - 1;
    e.owner = landed ? 3 : 1;
    e.area = landed ? charter.largeLot : charter.smallLot + e.id % 3;
    e.soil = Math.min(100, e.soil + rite.soil);
  }
  support.priests += rite.priests;
  if (founding.auspices === "wait") {
    w.grain -= 300;
    support.priests += 6;
    support.people -= 4;
  } else support.priests += auspicesFavourable(w) ? 2 : -8;
  for (const f of w.factions) f.support = clamp(f.support + support[f.id], 0, 100);
}

// src/map-plans.js
var map_plans_default = { "ostia-harbour": { "rows": ["gggghhhhhhggggggtttttggggghgghgggggggggggggggggggggggggtggggggghhhhhhggggggttttt", "gggghhhhhhgggggggttggggggggggggggggggggggggggggggggggggttgggggghhhhhhhgggggttttt", "ggggghhhhhggggggggggggggggggggggggggggggggghhgghgggggtttttgggggghhhhhhggggggtttt", "ggggghhghhggggggggggggggggggggggggggggggggghhhhhgggggtttttgggggghhhhhhggggggtttt", "gggggghgggggggggggggggggggggggggtggtggggghhhhhhhhggggttttttggggghhhhhhgggggggttg", "ggggggggggggggggggggggghhgggggggtttttgggghhhhhhhhggggttttttgggggghhhhhgggggggggg", "gggggggggggggggggggghhhhhhggggggtttttgggghhhhhhhhggggttttttgggggghhgghgggggggggg", "ggggggggggggtggggggghhhhhhggggggttttttgggghhhhhhhgggggtggtgggggggggggggggggggggg", "hggggggg................................................................gggggggg", "hhhhhggg................................................................gggggggg", "hhhhhggg................................................................ttgggggg", "hhhhhggg................................................................ttgggghh", "hhhhhhgg................................................................tttggggh", "hhhhhhgg................................................................tttggggh", "hhhhgggg................................................................tttggggg", "hhhhgggg................................................................tttggggg", "gghhgggg................................................................tgtggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "ghgggggg................................................................gggggghg", "ghhggggg................................................................gggggghh", "hhhggggg................................................................gwwggggh", "hhhhgggg................................................................wwgwwwgh", "hhhhhhhg................................................................wttgggwg", "hhhhhhhg................................................................gtttgggw", "hhhhhhhh................................................................ttttgggg", "gghhhhhh................................................................tttttttg", "ggghhhhh................................................................ggtttttt", "ggghhhhh................................................................ggtttttt", "wggghhhh.....................................r..........................gggttttt", "gwggghhh.........................rrrrrrr.....r..........................ggggtttt", "tgwwghgg.......................rrr...........r..........................ggggtttt", "tgggwgww.................................r...r..........................gggggtgg", "gggggwwg.....................................r..........................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "hggwhggg................................................................gggggggg", "hhhwwggg................................................................tggggggg", "hhhhwhgg................................................................ttgtgggg", "hhhhhhgg................................................................tttttggg", "hhhhhhgg................................................................tttttggg", "ghhhhhgg....................................rrr.........................tttttggg", "ghhhhhgg................................................................tttttggg", "gghggggg................................................................gttggggg", "gggggggg................................................................ggtggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "hgggggtg................................................................ggggghgg", "hgggggtt................................................................ggggghhh", "hhggggtt................................................................ggggghhh", "hhhggggt................................................................ggggghhh", "hhhggggg................................................................ttgggghh", "hhhhhggg................................................................ttgggghh", "hhhhhhgg................................................................tttggggh", "hhhhhhhg................................................................ttttgggg", "hhhhhhhg................................................................tttttggg", "gghhhhhh................................................................tttttttg", "ggghhhhh................................................................ggtttttg", "wwwhhhhw................................................................ggtttttt", "wwwwhgww................................................................gggttttt", "wwwwwwww................................................................ggggtttt", "wwwwwwww................................................................gggggggt", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwwwwwwwwwwwtttgggghhhhhhhgggggttttttggggggghhgggggggggggggggggggggggggggggg", "wwwwwwwwwwwwwwwtttttgggghhhhhhggggggttggtgggggggggggggggggggggggggggggggggttgggg", "wwwwwwwwwwwwwwttttttgggghhhhhhgggggggtggggggggggggggggggggggggghgghgggggtgtttggg", "wwwwwwwwwwwwwtttttggggggghhhhhgggggggggggggggggggggggggggggggghhhhhhggggttttttgg", "wwwwwwwwwwwwwttgttggggggghgggggggggggggggggggggggggttggtgggghhhhhhhhggggttttttgg", "wwwwwwwwwwwwwwggggggggggggggggggggggggggggghgggggggtttttgggghhhhhhhhggggttttttgg", "wwwwwwwwwwwwwwwwggggggggggggggggggggggghhhhhhggggggttttttgggghhhhhhhhggggtttttgg", "wwwwwwwwwwwwwwwwwwwwgggggggggggttgggggghhhhhhggggggttttttgggghhhhhhhhggggttgttgg"], "works": [[2525, "harbor"], [3566, "emporium"], [2599, "saltworks"], [2672, "shipyard"], [3477, "dyeworks"], [2671, "fishery"], [2833, "housing"], [2842, "housing"]] }, "ostia-levy": { "rows": ["gghhhhhhhgggggggttggggggggggggggggggggggggghggggggggtggtggggghhhhhhhggggttttttgg", "gghghhhhhgggggggggggggggggggggggggggggggggghhgggggggtttttgggghhhhhhhhggggtttttgg", "ggggghhggggggggggggggggggggggggggggggggghhhhhgggggggtttttgggghhhhhhhhggggtttttgg", "ggggghhgggggggggggggggggggggggggtggggggghhhhhhggggggttttttgggghhhhhhhgggggtgttgg", "gggggggggggggggggggghgghgggggggtttgggggghhhhhhhgggggttttttgggghhhhhhhggggggggggg", "gggggggggggggggggggghhhhhggggtttttttgggghhhhhhhggggggtttttggggggghhggggggggggggg", "ggggggggggggtgggggghhhhhhggggttttttttgggghhhhhhggggggttggtgggggggggggggggggggggg", "hgggggggtttttggggghhhhhhhggggttttttgggggghhhhhhgggggggtggggggggggggggggggggggggg", "hhgggggg................................................................ggggghhh", "hhgggggg................................................................tgggghhh", "hhhggggg................................................................tgggghhh", "hhhggggg................................................................ttgggghh", "hhhggggg................................................................ttgggghh", "hhhggggg................................................................ttgggghh", "hhhggggg................................................................gtgggggh", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggttg................................................................gggggggg", "gggggttg................................................................ggggghgg", "ggggggtt................................................................ggggghhg", "ggggggtt................................................................ggggghhh", "hhggggtt................................................................ggggghhh", "hhhggggt................................................................gggggghh", "hhhhgggg................................................................wwwggghh", "hhhhgggg................................................................wttgwggh", "hhhhhggg................................................................tttgggwh", "hhhhhhhg................................................................ttttgggw", "hhhhhhhh................................................................tttttggg", "ghhhhhhh................................................................tttttggg", "ggghhhhh................................................................tttttttg", "gggghhhh................................................................gttttttt", "wggghhgh.....................................r..........................gggtttgt", "gwggghgg.....................................r..........................ggggttgg", "gwwwwgww.....................................r..........................gggggtgg", "ggwwwwwg.....................................r..........................gggggggg", "ggwwgggg......................rrrrrrrr..................................gggggggg", "ggwwgggg................................................................gggggggg", "wghwgggg.....................................r..........................gggggggg", "wwhwhggg.....................................r..........................gggggggg", "wwhwhggg................................................................tggggggg", "wwhhhggg................................................................ttgggggg", "hhhhhhgg.........................rr.....................................ttgggggg", "hhhhhhgg............................r...................................tttggggg", "hhhghggg............................r....r..............................tttggggg", "ghhggggg................................................................ttgggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggtgg................................................................gggggggg", "gggggttt................................................................gggghhgg", "gggggttt................................................................gggghhhh", "gggggttt................................................................gghhhhhh", "hgggggtt................................................................ggghhhhh", "hhggggtt................................................................gggghhhh", "hhhggggt................................................................ggggghhh", "hhhggggt................................................................ttgggghh", "hhhhgggg................................................................ttgggghh", "hhhhgggg................................................................tttggggh", "hhhhhggg................................................................ttttgggg", "hhhhhghg................................................................ttttgggg", "gghhhghg................................................................tttttggg", "ggghhgww................................................................tgtttggg", "wwwghwww................................................................gggttggg", "wwwwwwww................................................................ggggtggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwwwwwwwwwwwwgggghhhhhhhhggggtgtttggggggghgggggggggggggggggggggggggtggtggggg", "wwwwwwwwwwwwwwwttgggggghhhhhhgggggggtggggggggggggggggggggggggghhgggggggtttttgggg", "wwwwwwwwwwwwwttttggggggghhgghgggggggggggggggggggggggggggggghhhhhhggggggttttttggg", "wwwwwwwwwwwwwttttgggggggghgggggggggggggggggggggggggtggggggghhhhhhggggggttttttggg", "wwwwwwwwwwwwwtggggggggggggggggggggggggghggggggggggtttgggggghhhhhhhgggggttttttggg", "wwwwwwwwwwwwwwwwggggggggggggggggggggggghhhhhggggttttttgggggghhhhhhggggggtttttggg", "wwwwwwwwwwwwwwwwwwwwgggggggggggtggggghhhhhhhggggttttttgggggghhhhhhggggggtttggggg", "wwwwwwwwwwwwwwwwwwwwwgggggggttttggggghhhhhhhhggggtttttgggggghhhhhhgggggggggggggg"], "works": [[3640, "barracks"], [3716, "tower"], [3472, "smithy"], [2989, "granary"], [2917, "bakery"], [2679, "housing"], [2605, "housing"], [3010, "housing"], [3325, "housing"]] }, "ostia-castrum": { "rows": ["ghhhhhggggggggggggggggggggggggggggggggghhghhgggggtgtttgggggghhhhhhggggggtttttggg", "ghhghhggggggggggggggggggggggggggggggggghhhhhhggggtttttttgggghhhhhhhgggggttttttgg", "gghgghgggggggggggggggggggggggggtggggggghhhhhhggggttttttttgggghhhhhhggggggttgtggg", "ggggggggggggggggggghhgggggggtttttgggggghhhhhhggggttttttttgggghhhhhhggggggggggggg", "ggggggggggggggggghghhhggggggttttttgggghhhhhhhhggggtttttgtggggghhhhgggggggggggggg", "ggggggggtgggggggghhhhhhhggggttttttgggghhhhhhhhggggtggttggggggghggggggggggggggggg", "ggggggggttgtggggghhhhhhhgggggtttttgggggghhhhhhgggggggggggggggggggggggggggggggggh", "hgggggtttttttgggghhhhhhhgggggtttttggggggghhggggggggggggggggggggggggggggggggghhhh", "hgggggtt................................................................gggghhhh", "hhggggtt................................................................gggghhhh", "hhggggtt................................................................ggggghhh", "hhgggggt................................................................ggggghhh", "hhgggggg................................................................ggggghhh", "gggggggg................................................................gggggghh", "gggggggg................................................................gggggggh", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggtgg................................................................gggggggg", "ggtgtttg................................................................gghgghgg", "ggtttttt................................................................gghhhhhg", "gggttttt................................................................gghhhhhg", "ggggtttt................................................................gghhhhhh", "ggggggtt................................................................ggghhhhh", "hhggggtt...............................................................rrrrhhhhh", "hhhggggt........................................................rrrrrrrrwwrghhhh", "hhhhgggg................................................rrrrrrrrr.......wgrwgghh", "hhhhgggg........................................rrrrrrrrr...............ttrgwggh", "hhhhhggg...................................rrrrrr.......................ttrggwwh", "hhhhhggg................................................................ttrtgggw", "hhhhhhgg................................................................ttrtgggg", "ghhhhhgg................................................................ttrttggg", "ghgghhgg..............................................................rrrrrttggg", "gggggggg.........................rrrrrrr................................gtggtggg", "wgggggww................................................................gggggggg", "wwgwwwww................................................................gggggggg", "wwwwgggg................................................................gggggggg", "wwwwgggg...........................rrr..................................gggggggg", "wgwwgggg........................................r.......................gggggggh", "wwwhgggg........................................r.......................gggggggh", "hwhhgggg........................................r.......................tgggghhh", "wwhhgggg........................................r.......................tgggghhh", "wwhhgggg........................................r.......................tgggghhh", "hhhggggg........................................r.......................ttgggghh", "hhhggggg...........................r....................................ttgggghh", "ghgggggg................................rr..............................ttgggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "ggggttgg................................................................gggghggg", "ggggtttg................................................................ghgghhgg", "ggtttttt................................................................ghhhhhgg", "ggtttttt................................................................ghhhhhhg", "gggttttt................................................................ghhhhhhh", "gggggttt................................................................gghhhhhh", "ggggggtt................................................................gghhhhhh", "hhggggtt................................................................ggghhhhh", "hhgggggt................................................................gggghhhh", "hhhggggg................................................................gggggghh", "hhhggggg................................................................tggggggh", "hhhhgggg................................................................tgtggggh", "hghhgggg................................................................tgtggggg", "hgghgggw................................................................tgttgggg", "gggggwww................................................................tggtgggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggh", "wwwwwwww................................................................gggggggh", "wwwwwwww................................................................gggggggh", "wwwwwwwwwwwwwwwwwwgghhhhhhgggggggtggggggggggggggggggggggggghgghgggggggtttgtggggh", "wwwwwwwwwwwwwwwtgwggghhhhhggggggggggggggggggggggggggggggggghhhhhggggttttttttgggg", "wwwwwwwwwwwwwwwgggggghgghggggggggggggggggggggggggggtggggggghhhhhggggttttttttgggg", "wwwwwwwwwwwwwtwwggwgggggggggggggggggggghggggggggtgttggggghhhhhhhhggggtttttttgggg", "wwwwwwwwwwwwwwwwwwwggggggggggggggggghghhhggggggttttttgggghhhhhhhhggggtttttgggggg", "wwwwwwwwwwwwwwwwwwwwgggggggtgggggggghhhhhhgggggttttttgggghhhhhhhhggggttgttgggggg", "wwwwwwwwwwwwwwwwwwwwgggggggttggggggghhhhhhggggggtttttggggghhhhhhhggggggggggggggg", "wwwwwwwwwwwwwwwwwwwwwggggtttttttgggghhhhhhggggggtttttggggghghhhggggggggggggggggg"], "works": [[2672, "saltworks"], [2994, "granary"], [2596, "emporium"], [2282, "shipyard"], [3004, "pottery"], [3167, "housing"], [3568, "housing"], [4124, "housing"], [3639, "housing"], [3635, "housing"]] }, "cosa-arx": { "rows": ["ghhghggggggggggggggggggggggggggggggghhhhhhggggggtttttggggghhhhhhhgggggtttttggggg", "ghhgggggggggggggggggggggggggtggggggghhhhhhhhggggttttttggggghhhhhhhggggggttgggggg", "ggggggggggggggggggghgggggggtttgtgggghhhhhhhhggggttttttgggggghhhhhhgggggggggggggg", "gggggggggggggggghhhhhggggggttttttgggghhhhhhhhggggtttttggggggghhghhgggggggggggggg", "ggggggggtggggggghhhhhggggggttttttgggghhhhhhhhggggtttttgggggggghggggggggggggggggg", "gggggtgttggggggghhhhhhggggtttttttgggghhhhhhgggggggtggggggggggggggggggggggggghggh", "gggggtttttgggggghhhhhhggggtgtttttggggghhhhhggggggggggggggggggggggggggggggggghhhh", "gggggtttttgggggghhhhhhgggggggttggggggghgggggggggggggggggggggggggggggtgggggghhhhh", "hggggttt................................................................gghhhhhh", "hggggttt................................................................gghhhhhh", "hgggggtt................................................................gghhhhhh", "ggggggtg................................................................ggghhhhh", "gggggggg................................................................ggghghhh", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gttggggg................................................................ghgggggg", "gtttttgg................................................................ghhggggg", "gttttttg................................................................hhhggggg", "ggtttttg................................................................hhhhhhgg", "ggtttttt................................................................hhhhhhhg", "gggttttt................................................................ghhhhhhg", "gggttttt................................................................gghhhhhh", "ggggtttt................................................................gghhhhhh", "hgggggtt................................................................ggghhhhh", "hggggggt................................................................gggghhhh", "hhhggggg................................................................ggggghhh", "hhhhgggg................................................................tggggggh", "hhhhgggg................................................................tggggggg", "hhghhggg......................................r.........................ttgggggg", "hhgggggg................................................................ttgggggg", "gggggggg.........................................r......................ttgggggg", "gggggggg.........................................r......................gggggggg", "gggggggg.........................................r......................gggggggg", "gggggggg................................................................gggggggg", "gggggggt................................................................gggggggh", "gggggggt................................................................gggggggh", "hggggggt................................................................gggghhhh", "hggggggt................................................................gggghhhh", "hhgggggt................................................................gggghhhh", "hhgggggg................................................................gggghhhh", "hhgggggg................................................................tgggghhh", "hhgggggg.......................................rrrr.....................tgggghhh", "ghgggggg................................................................gggggghg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gtggrggg................................................................gggggggg", "rttttrgg................................................................hhgghgrr", "rtttttgg................................................................rhhhhggg", "gtwtttrg................................................................hhhhhhgw", "gtwwwttr................................................................wrhhhhrw", "ggwwwwtt................................................................whhhhhrw", "ggwwwwtt................................................................wwrhhhhw", "gggwwwwt................................................................wwwrhrrw", "gggwwwwt................................................................wwwhwwhw", "gggwwwww................................................................wwwwwwww", "gggwwwww................................................................wwwwwwww", "gggwwwww................................................................wwwwwwww", "gwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww"], "works": [[3491, "fishery"], [3570, "garum"], [2366, "cistern"], [2849, "tower"], [2922, "housing"], [3239, "housing"], [3314, "housing"], [3068, "housing"], [2594, "housing"], [2273, "housing"]] }, "fregellae-plateau": { "rows": ["ghgggggggggggggggggggggggggtggggggghhhhhhggggttttwtwwgggghhhhhhhgggggttgttgggggg", "gggggggggggggggghgggggggttgttgggggghhhhhhhgggggttwwwwwggghhhhhhggggggggggggggggg", "ggggggggggggggghhhghggggttttttgggggghhhhhhggggggtwwwwwggwghwwwhggggggggggggggggg", "ggggggggggggghghhhhhgggggtttttgggggghhhhhhgggggggttgwwggwggwgwgggggggggggggggggg", "ggggttgttgggghhhhhhhhggggttttttggggghhhhhhgggggggttggwggwwgwgggggggggggggggghggg", "ggggtttttgggghhhhhhhhggggttttttgggggghhhhhgggggggggggggggwwgggggggggggggghghhhgh", "ggggtttttgggghhhhhhhhgggggtttttggggggghggggggggggggggggggwwgggggtgggggggghhhhhhh", "ggggttttttgggghhhhhhhgggggtggtgggggggggggggggggggggggggghwggggggttgttgggghhhhhhh", "ggggtttt................................................................ghhhhhhh", "gggggttt................................................................ghhhhhhh", "ggggggtg................................................................gghhhhhg", "gggggggg................................................................gghhghhg", "gggggggg................................................................ggghgggg", "gggggggg................................................................gggggggg", "grgrrggg................................................................gggggggg", "gggggggg................................................................gggggggg", "ttgggggg................................................................gggggggg", "tttggggr................................................................hhgggggg", "ttttgggg................................................................hhhggggt", "ttttttgg................................................................hhhggggg", "ttttttgg................................................................hhhhgggg", "gttttttg................................................................hhhhhhgg", "ggtttttt................................................................hhhhhhhg", "gggttttt................................................................hhhhhhhg", "gggttttt.....................r..........................................hhhhhhhh", "ggggtgtt.....................r..........................................gghhhhhh", "gggggggt.....................r..........................................ggghhhhh", "hggggggg................................................................gggghhhh", "hggggggg................................................................ggggghgh", "hggggggg................................................................rrrrgggg", "hggggggg................................................................tgggrggg", "gggggggg....................................r...........................tggggggr", "gggggggg....................................r...........................ggggggrg", "gggggggg....................................r...........................gggggggg", "gggggggg................................................................gggggggg", "ggggggtt................................................................gggggghg", "ggggtgtt................................................................ggghhghh", "ggggtttt................................................................ggghhhhh", "ggggtttt................................................................ggghhhhh", "hggggttt................................r...............................fgghhhhh", "hggggttt................................................................fgghhhhh", "hggggttg................................................................fggghhhh", "hggggggg................................................................ffgghhhh", "gggggggg................................................................ffggghhg", "gggggggg................................................................ffgggggg", "gggffggg................................................................ffggffgf", "fffffggg................................................................gfggffff", "ttffffff................................................................hggggfff", "tttttfff................................................................hhgggfff", "tttttfff.....................................rr.........................hhgggfff", "ttttttff.....................................r..........................hhhgggff", "twwtttff....................................rr..........................hhhhhgff", "fwwwttff....................................r...........................hhhhhhff", "ftwwwttf................................................................hhhhhhgf", "fgwwwttf................................................................hhhhhhgf", "ggwtwgtf................................................................hhhhhhhg", "ggwgwwwg................................................................gghhhhhg", "ggwggwww................................................................ggghhghg", "wwwggwww................................................................ggghhggg", "wwwgggww................................................................fffggggg", "wggggggg................................................................fffggggg", "gggggggg................................................................ffffggfg", "gggggggg................................................................ffffggff", "gggggggg................................................................ffgfgggf", "gggggggg................................................................ffgggggf", "ggggggtg................................................................ffgggggg", "ggggggtt................................................................ffggghhg", "ggggggtt................................................................ffghghhh", "ggggggtt................................................................ffghhhhh", "ggggggtt................................................................ffghhhhh", "hggggggt................................................................fffhhhhh", "hggggggt................................................................fffghhhh", "hhggggggtttttggggggghhggggggggggggggggggggggwwgtffffggghhhhhhggfffttttttfffghhhh", "hhggggggttgggggggggggggggggggggggggggggggggwwgttffffggghhhhhhggfffftttttffffghhh", "hhggggggggggggggggggggggggggggggggghhghggggwtttttffffgghhhhhhgggfffttttttfffghhh", "hggggggggggggggggggggggggggggggghghhhhhhgggwttttttfffgghhhhhhhggffffttffffffgggg", "gggggggggggggggggggggggttgttgggghhhhhhhhgggwttttttfffggghhhhhhggffffftfffffffggg", "gggggggggggghghhgggggggtttttgggghhhhhhhhgggwttttttfffggghhhhhggfffffffffffggfggf", "ggggggggggghhhhhhggggggttttttgggghhhhhhhhggggtttttffffggghggggfffffffffggfgggfgf", "gggttgggggghhhhhhgggggtttttttgggghhhhhhgggggwttfffffffgggggfffffffffgffgggghgfgf"], "works": [[2519, "pottery"], [2841, "foundry"], [3240, "cistern"], [3886, "claypit"], [2991, "housing"], [2749, "housing"], [2347, "housing"], [1869, "housing"], [2195, "housing"], [2119, "housing"], [2444, "housing"]] }, "agyrium-height": { "rows": ["ggggggggggggggghgggggggtttttggggghhhhhhhhgggttttttgggggghhhhhhgggggggtgggggggggg", "gggggggggggghhhhhggggggttttttgggghhhhhhhhggggtttttggggggghhghhgggggggggggggggggg", "gggggggggggghhhhhhggggggtttttgggghhhhhhhhggggttgttgggggggghggggggggggggggggggggg", "gggttggggggghhhhhhggggggttttttgggghhhhhhhgggggtggtggggggggggggggggggggggggghgggg", "gtgtttgtgggghhhhhhhgggggttttttgggghghhhggggggggggggggggggggggggggggggggghhghhggg", "gtttttttgggghhhhhhhggggggtttttggggggghhgggggggggggggggggggggggggtggggggghhhhhhgg", "gtttttttggggghhhhhhggggggttggggggggggggggggggggggggghggggggggtgtttgggggghhhhhhgg", "ggtttttgggggghhhhhhggggggggggggggggggggggggggggggggghhghgggggtttttgggggghhhhhhgg", "ggtttttg................................................................hhhhhhhg", "ggtggttg................................................................ghhhhhhg", "gggggggg................................................................ghhhghgg", "gggggggg................................................................gghggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggghh................................................................gggggggg", "tggggghh................................................................gggggttg", "ttgggghh................................................................gggggttt", "tttggggh................................................................hgggggtt", "tttggggh................................................................hhggggtt", "ttttgggg................................................................hhhggggt", "ttttgggg................................................................hhhggggt", "ttttgggg................................................................hhhhgggg", "tttttggg................................................................hhhhgggg", "ggtttggg................................................................hhhhhggg", "gggttggg................................................................hhhhhghg", "ggggtggg................................r...............................hhhhhhhg", "gggggggg............................r...r...............................ggghhhgh", "gggggggg................................................................grrghhgh", "gggggggg................................................................gggrhgrg", "gggggggg................................................................gggggrgg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggttgtt..................r.............................................ggghgggg", "gggrtttt..................r.............................................gghhhghg", "gggttrtt..................r.............................................hghhhhhh", "grrtttrt................................................................hhhhhhhh", "grggtttr................................................................ghhhhhhh", "grggtttr................................................................ghhhhhhh", "gggggttg............................r...................................ghhhhhhh", "gggggtgg................................................................ghhhhhhg", "rggggggg................................................................gghgghhg", "ggffgggg................................................................gggggggg", "ffffgggg................................................................gggggggf", "fffffggg................................................................gfggffff", "tffffggg................................................................ggfgffff", "ttfffggg................................................................hgffffff", "ttffffgg................................................................hggffftt", "tttfffgg................................................................hhggfftt", "tttffffg................................................................hhgggftt", "tttffffg................................................................hhhggfft", "ttttfffg................................................................hhhgggff", "ftttffff................................................................hhhgggff", "fftfffff................................................................hhhhgggf", "fffgffff................................................................hhhhgggf", "fffgffff................................................................hghhgggf", "gffggfff................................................................ggghgfgf", "wgfgwfgf................................................................gggggfff", "wwwwwggg................................................................ggfggfff", "wfwwgwgw................................................................ggfggfgf", "gffgfgww................................................................gggfgfww", "ffffffgg................................................................wgggggww", "fftfffff................................................................wwgwggwf", "ffttftff................................................................gwhwwgwf", "fftttttf................................................................gwhhwhwf", "fftttttt................................................................ggwhwwwg", "fffttttt................................................................ggwhwwwg", "fffttttt................................................................gghhwwww", "gffftttt................................................................gghwwwww", "gffftttt................................................................ggghwhhw", "hgffftft................................................................fgghhhhh", "hgfffffftfffffgfggggggfffffffffggggggggffffttfttfffghhhhhhhhgfffttttttfffggghhhh", "hgffffffffffffgfgggfffffffffffgggghhgggfffftttttffffhhhhhhhhgfffttttttfffggghhhh", "ggfffffffffffgggfgffffffffffffghhhhhhgggfffttttttfffghhhhhhhhfffftttttffffggghgg", "gfffffffffggggggfffffffttffffgghhhhhhgggfffttttttfffghhhhhhhhgffftfftfffffgggggf", "ffffffffggghhghhgffftttttffffgghhhhhhhggfffttttttfffghhhhhhgggffffffffffffggfggf", "ffffffffggghhhhhgfffttttttfffggghhhhhhggfffftttttffffgggghggggfffffffffgggggffff", "tfftffffghhhhhhhgfffttttttfffggghhhhhhgggfffftfffffffggggggfffffffffggghggggffff", "tttttfffghhhhhhhhgffftttttffffggghhhhhgggffffffffffgfgggfffffffffffgggghhggggfff"], "works": [[3078, "granary"], [3235, "winepress"], [3070, "weaver"], [2666, "farm"], [2434, "housing"], [2115, "housing"], [1960, "housing"]] }, "alba-heights": { "rows": ["tgggggghhhhhhggggttttttttgggghhhhhhggggggttgggggggggggggggggggggggggggghgggggggt", "tgggggghhhhhhhgggggttttttgggghhhhhhggggggggggggggggggggggggggggggggghhhhgggggtgt", "ttgggggghhhhhhggggggtttttggggghgghggggggggggggggggggggggggggggggggghhhhhhggggttt", "ttgggggghhhhhhgggggggttggggggggggggggggggggggggggggggggggggttgggggghhhhhhgggggtt", "tttgggggghhhhhggggggggggggggggggggggggggggggggghhgggggggttttttggggghhhhhhhggggtt", "tttgggggghhgghggggggggggggggggggggggggggggggghhhhhghggggttttttggggghhhhhhhggggtg", "ttgggggggghgggggggggggggggggggggggggttggggggghhhhhhhgggggtttttgggggghhhhhhgggggg", "gggggggggggggggggggggggghhghhgggggggtttttgggghhhhhhhhggggtttttggggggghhhhhgggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggghhgg................................................................gggggggg", "ghhhhhhg................................................................gggggggg", "ghhhhhhg................................................................gttgtggg", "ghhhhhhh................................................................gtttttgg", "gghhhhhh................................................................gtttttgg", "gghhhhhh................................................................gttttttg", "gghhhhhh................................................................gttttttg", "ggghhhhh................................................................ggtttttg", "gggghghh................................................................gggttttt", "gggggggh................................................................gggttgtt", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "rggggggg................................................................gggggggg", "grgggggr..................r.............................................gggggggg", "ggggghhr..................r.............................................gggggggg", "ggrggghh................................................................gggggggg", "gggrrgrh................................................................ggggggtg", "gggggghh................................................................ggggggrr", "gggggghh................................................................ggggggtt", "gggggggh..................rrr...........................................gggggrtt", "tgtggggh................................................................ggggggtt", "ttttgggg................................................................hggggggt", "ttttgggg................................................................hhgggggt", "tttttggg................................................................hhhgrggg", "tttttggg................................................................rhhhrggg", "tttttggg................................................................hrrhrggg", "gtgggggg................................................................hhhggggg", "gggggggg................................................................hhgggggg", "gggggggg................................................................ghgggggg", "gggggggh................................................................gggggggg", "gggghhgh................................................................gggggggg", "gggghhhh..........................rr....................................gggwwggw", "ggghhhhh................................................................ggwwwwww", "gghhhhhh................................................................gwwwwwww", "gghhhhhh................................................................gwwwwwww", "gggghhhh................................................................wwwwwwww", "ggggghhh................................................................wwwwwwww", "gggggghg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "ghgghggg................................................................wwwwwwww", "ghhhhhgg................................................................wwwwwwww", "ghhhhhhg................................................................wwwwwwww", "gghhhhhh................................................................wwwwwwww", "gghhhhhh................................................................wwwwwwww", "ggghhhhh................................................................wwwwwwww", "gggghhhh................................................................wwwwwwww", "gggggghh................................................................wwwwwwww", "ttgggghh................................................................wwwwwwtt", "tttggggh................................................................wwwwwwwt", "ttttgggg................................................................wwwwwwwt", "ttttgggg................................................................wwwwwwwt", "ttttgggg................................................................wwwwwwwg", "tttttggg................................................................wwwwwwww", "ttgttggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwgg", "gggggggg................................................................hwwwwggg", "ggggggggggggggggggttggggggghhhhhhgggggttttttgggghhhhhwwwwwwwwwwwwggggggggwggwggg", "ggggggghgghgggggtgtttgggggghhhhhhggggggttttttgggghhhhwwwwwwwwwwwgggggggggggggggg", "gggggghhhhhgggggtttttgggggghhhhhhggggggttttttgggghgghhwwwwwwwwwwwgwggggggggggggg", "gggghhhhhhhhggggttttttggggghhhhhhhggggggttggggggggggggwwwwwwwwwwwwwwggggggggggtt", "gggghhhhhhhhggggttttttgggggghhhhhggggggggtggggggggggwwwwwwwwwwwwwwwwwgggggggtttt", "gggghhhhhhhhggggttttttgggggghhhghggggggggggggggggggwwwwwwwwwwwwwwwwwwgggggggtttt", "tgggghhhhhhhgggggttgttggggggghgggggggggggggggggggggwwwwwwwwwwwwwwwwwwwhgggggtttt", "tgggghhhhhhggggggggggggggggggggggggggggggggghgghgggwwwwwwwwwwwwwwwwwwwhhwgggtttt"], "works": [[2438, "pasture"], [2682, "weaver"], [3080, "forester"], [3476, "wall"], [2992, "housing"], [2828, "housing"], [2505, "housing"], [1946, "housing"], [2194, "housing"], [2037, "housing"]] }, "paestum-plain": { "rows": ["wwwwwwwwwwwwwwwggtttttgggggghhhhhhgggrggggggggggggggggggggggggggggghhgggggggtttt", "wwwwwwwwwwwwwwwggtttttggggggghhgghgggggggggggggggggggggggggggggghhhhhhhhggggtttt", "wwwwwwwwwwwwwwwwggtgttggggggggggggggggggggggggggggggggggtggtggggghhhhhhhggggtttt", "wwwwwwwwwwwwwwwwggggggggggggggggggggrrgggggghgghhgggggggtttttgggghhhhhhhhggggttt", "wwwwwwwwwwwwwwwggggggggggggggggggggrgggggggghhhhhggggggttttttgggghhhhhhhhggggttt", "wwwwwwwwwwwwwwwggggggggggggggggggggrtggggggghhhhhhgggggttttttgggghhhhhhhhgggggtg", "wwwwwwwwwwwwwwwggggggggghggggggggtttttgggggghhhhhhggggggttttttgggghhhhhggggggggg", "wwwwwwwwwwwwwwwgggggghghhhhhgggggtttrtgggggghhhhhhggggggttttttgggghhghhggggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................ttgggggg", "wwwwwwww................................................................tttgtggg", "wwwwwwww................................................................tttttggg", "wwwwwwww................................................................ttttttgg", "wwwwwwww................................................................ttttttgg", "wwwwwwww................................................................ttttgggg", "wwwwwwww................................................................ggttgggg", "wwwwwwww................................................................gggtgggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................ggtggggg", "wwwwwwww................................................................ggttggtg", "wwwwwwww................................................................gggttttt", "wwwwwwww................................................................gggttttt", "wwwwwwww.....................................r..........................gggttttt", "wwwwwwww...........................r.........r..........................ggggtttt", "wwwwwwww................................................................ggggtttt", "wwwwwwww................................................................hggggttt", "wwwwwwww................................................................hggggggt", "wwwwwwww................................................................hhgggggg", "wwwwwwww................................................................hhgggggg", "wwwwwwww................................................................hhgggggg", "wwwwwwww...................r............................................gggggggg", "wwwwwwww................................................................gggrggrg", "wwwwwwww................................................................ggrggrgg", "wwwwwwww................................................................gggtgggg", "wwwwwwww................................................................ttgtwggg", "wwwwwwww................................................................tttwtwgg", "wwwwwwww....................................r...........................ttwtttgg", "wwwwwwww....................................r...........................gwttttwg", "wwwwwwww................................................................gwttttgw", "wwwwwwww................................................................wwttgtgw", "wwwwwwww................................................................wwtggggw", "wwwwwwww................................................................wggggggw", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwww................................................................gtgggggg", "wwwwwwww................................................................gttggggg", "wwwwwwww................................................................gtttgggg", "wwwwwwww................................................................gtttttgg", "wwwwwwww................................................................gttttttg", "wwwwwwww................................................................ggtttttt", "wwwwwwww................................................................ggtttttt", "wwwwwwww................................................................gggttttt", "wwwwwwww................................................................ggggtttt", "wwwwwwww................................................................ggggggtt", "wwwwwwww................................................................hggggggt", "wwwwwwww................................................................hggggggg", "wwwwwwww................................................................hggggggg", "wwwwwwww................................................................hggggggg", "wwwwwwww................................................................hggggggg", "wwwwwwww................................................................gggggggg", "wwwwwwwwwwwwwwwwttttgggghhhhhhhhggggttttttgggggghhhhhggggggggggggggggggggggggggg", "wwwwwwwwwwwwwwwtttttgggghhhhhhhhggggttttttgggggghhhhhggggggggggggggggggggggggggg", "wwwwwwwwwwwwwwgttttttgggghhhhhhhhggggtgtttggggggghgggggggggggggggggggggggggttgtg", "wwwwwwwwwwwwwwgttttttgggghhhhhhhhggggggggggggggggggggggggggggggggghhgggggggttttt", "wwwwwwwwwwwwwwggtttttggggghghhggggggggggggggggggggggggggggggggghhhhhhggggggttttt", "wwwwwwwwwwwwwwggtttgtgggggggghgggggggggggggggggggggggggtggggggghhhhhhggggttttttt", "wwwwwwwwwwwwwwgggtggggggggggggggggggggggggghhgggggggtttttgggggghhhhhhggggttttttt", "wwwwwwwwwwwwwwgggggggggggggggggggggggggghhhhhhghggggttttttggggghhhhhhhggggtgtttg"], "works": [[3481, "temple"], [3637, "oilpress"], [3632, "pottery"], [3227, "pasture"], [2913, "housing"], [2594, "housing"], [2359, "housing"], [2445, "housing"], [3003, "housing"], [3325, "housing"], [3723, "housing"]] }, "placentia-padus": { "rows": ["gggghhhhhhggggggtttttggggggghhggggggggggggggggggggggggggggggggghhhhhhggggggttttt", "gggghhhhhhgggggggttgtggggggggggggggggggggggggggggggggggttggggggghhhhhhgggggttttt", "tgggghhhhhgggggggggggggggggggggggggggggggggghgghgggggtgtttgggggghhhhhhggggggtttt", "tgggghhhhhggggggggggggggggggggggggggggggggghhhhhgggggtttttgggggghhhhhhggggggtttt", "gggggghgggggggggggggggggggggggggtggtggggghhhhhhhhggggttttttggggghhhhhhgggggggttg", "ggggggggggggggggggggggghhgggggggtttttgggghhhhhhhhggggttttttgggggghhhhhgggggggggg", "gggggggggggggggggggghhhhhhggggggtttttgggghhhhhhhhgggggtttttgggggghhhghgggggggggg", "ggggggggggggtggggggghhhhhhggggggttttttgggghhhhhhhhggggttgttggggggghggggggggggggg", "hggggggg................................................................gggggggg", "hhhhhggg................................................................gggggggg", "hhhhhggg................................................................ttgggggg", "hhhhhhgg................................................................ttgggggh", "hhhhhhgg................................................................tttggggh", "hhhhhhgg................................................................twwwgggh", "hhhhhhgg................................................................twtwwwgg", "hhhhgggw................................................................wwtgwwgg", "gghhgwww................................................................wwtgwwwg", "gwwgwwww................................................................wgggwwww", "wwwwwggg................................................................gggggwgw", "wggggggg................................................................gggggwgg", "gggggggg................................................................gggggwgg", "gggggggg................................................................ggggggwg", "ghgggggg................................................................gggggggg", "ghhggggg................................................................gggggggh", "hhhggggg................................................................gggggggh", "hhhhgggg................................................................gggggggh", "hhhhhhhg................................................................gttggggg", "hhhhhhhg...........................rrr..................................gtttgggg", "gghhhhhh................................................................tttttggg", "gghhhhhh................................................................tgtttttg", "ggghhhhh................................................................ggtttttt", "ggghhhhh................................................................gggtrttt", "gggghhhh................................................................gggttrrt", "tgggghhh.......................r........................................ggggttrt", "tgggghgh................................................................ggggtttt", "tggggggg................................................................ggggrtgt", "gggggggg................................................................hgggrggg", "gggggggg................................................................ggrgrggg", "gggggggg................................................................ggggrggg", "gggggggg................................................................gggggggg", "ggghhggg................................................................gggggggg", "hhhhhggg................................................................gggggggg", "hhhhhhgg................................................................ttgtgggg", "hhhhhhgg................................................................tttttggg", "hhhhhhhg................................................................tttttggg", "ghhhhhhg................................................................tttttggg", "ghhhhhgg................................................................tttttggg", "gghhgggg................................................................gttggggg", "gggggggg................................................................ggtggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "hggggggg................................................................ggggghgg", "hgggggtg................................................................ggggghhh", "hhgggggt................................................................ggggghhh", "hhhggggg................................................................gggggghh", "hhhggggg................................................................ttgggghh", "hhhhhhgg................................................................tttggggh", "hhhhhhgg................................................................tttggggh", "hhhhhhhg................................................................ttttgggg", "hhhhhhhh................................................................ttttttgg", "gghhhhhh................................................................tttttttg", "ggghhhhh................................................................ggtttttg", "ggghhhhh................................................................ggtttttt", "gggghghh................................................................gggttttt", "gggggggh................................................................ggggtttt", "gggggggg................................................................gggggggt", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "ggghgghg................................................................gggggggg", "ggghhhhhggggtttttttggwwwwhhhhhgggggtrrtttggggggghhgggggggggggggggggggggggggggggg", "gghhhhhhggggtttttttwwwwwwwhhhhggggggttgttgggggggghgggggggggggggggggggggggggtgggg", "gghhhhhhhgggttttwwwtwwwwwwwhhhgggggggtggggggggggggggggggggggggghgghgggggtgtttggg", "ghhhhhhhhggggttwttwtgwwwwhwhhhggggggrgggggggggggggggggggggggggghhhhhggggttttttgg", "ghhhhhhhhggggtttwwwwgwwwwwgggggggggggggrgggggggggggggggtgggghhhhhhhhggggttttttgg", "ghhhhhhhhggggggggwggwwgwggggggggggggggrgggghgggggggtttttgggghhhhhhhhggggttttttgg", "gghghhhggggggggggggggwgwgggggggggggggggghhrrhggggggttttttgggghhhhhhhhggggtttttgg", "ggggghgggggggggggggggggwgggggggttgggggghhhhhrggggggttttttgggghhhhhhhhggggttgttgg"], "works": [[3233, "foundry"], [2990, "forester"], [2670, "pasture"], [2194, "tower"], [2679, "housing"], [2842, "housing"], [3086, "housing"]] }, "brundisium-harbour": { "rows": ["ggggggggggghhhhhgggggtttttgtgggghhhhhhggggggtttttggggghghhhgggwwwwwwwwwwwwwwwwww", "gggtggggggghhhhhhggggtttttttgggghhhhhhhggggggttgtgggggggghggggwwwwwwwwwwwwwwwwww", "tggttgggggghhhhhhggggttttttttgggghhhhhhggggggttgggggggggggggggwwwwwwwwwwwwwwwwww", "tttttggggghhhhhhhggggttttttttgggghhhhhggggggggggggggggggggggwwwwwwwwwwwwwwwwwwww", "ttttttgggghhhhhhhhggggtgtttggggggghgghggggggggggggggggggggggwwwwwwwwwwwwwwwwwwww", "ttttttgggghhhhhhhhgggggggttgggggggggggggggggggggggggggggggggwwwwwwwwwwwwwwwwwwww", "gtttttgggggghhhhhhggggggggggggggggggggggggggggggghghhgggggggwwwwwwwwwwwwwwwwwwww", "gtttttggggggghhgggggggggggggggggggggggggtggggggghhhhhhggggggtwwwwwwwwwwwwwwwwwww", "ggtggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "ggggghgg................................................................wwwwwwww", "ggggghhh................................................................wwwwwwww", "ggggghhh................................................................wwwwwwww", "ggggghhh................................................................wwwwwwww", "ggggghhh................................................................wwwwwwww", "ttgggghh................................................................wwwwwwww", "ttgggghh................................................................wwwwwwww", "tttggggh................................................................wwwwwwww", "tttggggg................................................................wwwwwwww", "ttttgggg................................................................wwwwwwww", "tgttgggg................................................................wwwwwwww", "tggtgggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg.......................rr.......................................wwwwwwww", "gggggggg........................r...r...................................wwwwwwww", "gggggggg........................r...r...................................wwwwwwww", "ggttgggg................................................................wwwwwwww", "ggrtgggg................................................................wwwwwwww", "rrtttggg................................................................wwwwwwww", "tttttttt................................................................wwwwwwww", "gtttttrt................................................................wwwwwwww", "gttttttr................................................................wwwwwwww", "gttttttt................................................................wwwwwwww", "ggggttgg................................................................wwwwwwww", "gggggtgg.....................................r..........................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggh................................................................wwwwwwww", "ggggghhh........................r...........r...........................wwwwwwww", "tgggghhh........................r...........r...........................wwwwwwww", "ttgggghh................................................................wwwwwwww", "ttgggghh................................................................wwwwwwww", "ttgggghh................................................................wwwwwwww", "ttgggggh................................................................wwwwwwww", "tttggggg................................................................wwwwwwww", "ggtggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggggg................................................................wwwwwwww", "gggggghg................................................................wwwwwwww", "gggggghh................................................................wwwwwwww", "gtgggggh................................................................wwwwwwww", "gttggggg................................................................wwwwwwww", "gttggggg................................................................wwwwwwww", "ttttgggg................................................................wwwwwwww", "tttttttg................................................................wwwwwwww", "gttttttg................................................................wwwwwwww", "ggtttttt................................................................wwwwwwww", "gggttttt................................................................wwwwwwww", "gggttttt................................................................wwwwwwww", "ggggtttt................................................................wwwwwwww", "ggggttgg................................................................wwwwwwww", "ggggggggggggggggggggggggggggggghhghgggggtgtttttgggghhhhhhhhgggwwwwwwwwwwwwwwwwww", "ggggggggggggggggggggggggggggggghhhhhggggttttttttgggghhhhhhggggwwwwwwwwwwwwwwwwww", "ggggggggggggggggggggggttgggggghhhhhhggggttttttttgggghhhhhhggggwwwwwwwwwwwwwwwwww", "ggggggggggghgggggggttttttgggghhhhhhhhggggtttttttgggghhhhhhggggwwwwwwwwwwwwwwwwww", "gggggggghhhhhggggggttttttgggghhhhhhhhggggtttttggggggghhghgggggwwwwwwwwwwwwwwwwww", "tggggggghhhhhhggggggtttttgggghhhhhhhhgggggggttggggggggggggggggwwwwwwwwwwwwwwwwww", "ttgggggghhhhhhggggggtttttggggghhhhhhhgggggggggggggggggggggggggwwwwwwwwwwwwwwwwww", "ttttgggghhhhhhggggggtttttgggggggghgggggggggggggggggggggggggwwwwwwwwwwwwwwwwwwwww"], "works": [[3792, "shipyard"], [2350, "harbor"], [2511, "granary"], [2356, "dyeworks"], [2679, "emporium"], [2923, "housing"], [3246, "housing"], [3804, "housing"], [3557, "housing"]] }, "aquileia-lagoon": { "rows": ["ghhhhhhggggggggggggggggggggggggggrgggggghgghgggggggtttgtgggghhhhhhhgggggttttttgg", "ghhghhggggggggggggggggggggggggggrrggggghhhhhhgggwtttttttgggghhhhhhhhggggttttttgg", "gghgghgggggggggggggggggggggggggtgggggrghrhhhhgggwttttttttgggghhhhhhggggggttgttgg", "gggggggggggggggggggghgggggggtrrttggggrghrrhhhhggggtttttttgggghhhhhhgggggggtggggg", "ggggggggggggggggggghhhggggggttttttggggghrrhhhhggggtttttttggggghhhhhggggggggggggg", "ggggggggtgggggggghhhhhhhggggtrrtttggggghhhhhhhgggwggtttggggggghggggggggggggggggg", "ggggggggttgtggggghhhhhhhhggggttrttgggggghhhhhhgggwgggggggggggggggggggggggggggggg", "hggggggttttttgggghhhhhhhhggggtttttggggggghhhghggggwgggggggggggggggggggggggggghhh", "hhggggtt................................................................gggghhhh", "hhggggtt................................................................gggghhhh", "hhggggtt................................................................ggggghhh", "hhgggggt................................................................ggggghhh", "hhgggggg................................................................ggggghhh", "ghgggggg................................................................gggggghh", "gggggggg................................................................gggggggh", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggtgg................................................................gggggggg", "ggtggttg................................................................ggggghgg", "gggttttt................................................................gghhhhhg", "gggttttt................................................................gghhhhhg", "gggggttt................................................................gghhhhhh", "ggggggtt................................................................ggghhhhh", "hhggggtt................................................................ggghhhhh", "hhhggggt................................................................gggghhhh", "hhhhgggg................................................................gggggghh", "hhhhgggg................................................................ttrggggh", "hhhhhggg.....................r..........................................rttggggh", "hhhhhggg................................................................ttttgrrg", "hhhhhhgg................................................................tttttggr", "ghhhhhgg................................................................tttttggg", "gggghhgg................................................................tttttggg", "gggghhrg................................................................gtgttggg", "grrgrrgg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "hggggggg................................................................gggggggh", "hhhhgggg................................................................gggggggh", "hhhhgggg................................................................tggggggh", "hhhhgggg..................................r.............................tgggghhh", "hhhhhggg..................................r.............................ttgggghh", "hhhhhggg..................................r.............................ttgggghh", "hhhggggg..................................r.............................ttgggghh", "ghhggggg................................................................ttgggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "ggggttgg................................................................gggghggg", "ggggtttg................................................................ghgghhgg", "ggtgwwtt................................................................ghhhhhgg", "ggwwwwtt................................................................ghhhhhhg", "ggwwwwwt................................................................ghhhhhhh", "ggwwwwww................................................................gghhhhhh", "gggwwwww................................................................gghhhhhh", "hhgwwwww................................................................wwghhhhh", "hhhwwwgw................................................................wwwgghhh", "hhhwwwgg................................................................gggwwghh", "hhhhwwgg................................................................ttggwwwh", "hwhwwggg................................................................ttwggggw", "wwwwwggg................................................................ttwwgggg", "wggwgggg................................................................twwwwggg", "ggggggww................................................................wwwwwwww", "ggwggwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww"], "works": [[2520, "amberworks"], [2684, "foundry"], [3169, "landing"], [3561, "granary"], [3157, "housing"], [3152, "housing"], [2828, "housing"], [2268, "housing"], [2355, "housing"]] }, "tarraco-base": { "rows": ["gghhhhhhhggggwwgttggggggggggggggggggggggggggggggggggtggtggggghhhhhhhhggggtttttgg", "gggghhhhhhggggwwgtggggggggggggggggggggggggghhgggggggtttttgggghhhhhhhhggggttttttg", "ggggghhghgggggwwwggggggggggggggggggggggghhhhhgggggggtttttgggghhhhhhhhggggttttttg", "ggggghhggggggggwgwgwwgggggggggggtggggggghhhhhhggggggttttttgggghhhhhhhhggggtgttgg", "gggggggggggggggwggwwwwghgggggggtttgtgggghhhhhhhhggggttttttgggghhhhhhhhgggggggggg", "ggggggggggggggggggwwhwhhhggggtttttttggggghhhhhhggggggtttttggggggghhggggggggggggg", "ggggggggggggtgggggwwwwhhhggggttttttttgggghhhhhhggggggttggtgggggggghggggggggggggg", "hgggggggtttttgggggwwwhhhhhggggtttttttgggghhhhhhgggggggtggggggggggggggggggggggggg", "hhgggggg................................................................gggggggh", "hhgggggg................................................................tgggghhh", "hhhggggg................................................................tgggghhh", "hhhggggg................................................................ttgggghh", "hhhggggg................................................................ttgggghh", "hhhggggg................................................................ttgggghh", "hhhggggg................................................................ttgggggh", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "ggggggtg................................................................ggggghgg", "ggggggtt................................................................ggggghhg", "ggggggtt................................................................ggggghhh", "hhggggtt................................................................ggggghhh", "hhhggggt................................................................gggggghh", "hhhhgggg................................................................gggggghh", "hhhhgggg................................................................tttggggh", "hhhhhhgg..................................r.............................tttggggg", "hhhhhhhg................................................................ttttgggg", "hhhhhhhh................................................................trtttrrg", "ghhhhhhh................................................................ttttttgg", "ggghhhhh................................................................rttttttt", "fggghhhh................................................................gttttttt", "fggghhhh................................................................gggttttt", "gfgfghgg................................................................ggggttgg", "ffgfgggg................................................................gggggtgg", "fggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggggggf................................................................gggggggg", "hgghgggf................................................................gggggggg", "hhhhhggf................................................................gggggggg", "hhhhhggf..........................r.....................................tggggggg", "hhhhhggf..........................r.....................................ttgggggg", "hhhhhhgf..........................r.....................................tttggggg", "hhhhhhgf................................................................tttggggg", "hhhhhhgf................................................................tttggggg", "ghhggggf................................................................tttggggg", "gggggggg................................................................gggggggg", "gggfffff................................................................gggggggg", "gfffwwff................................................................gggggggg", "gwwwwwww................................................................gggggggg", "gwwwwwww................................................................gggghhgg", "gwwwwwww................................................................gggghhhh", "hwwwwwww................................................................gggghhhh", "hhwwwwww................................................................gggghhhh", "hhwwwwww................................................................ggggghhh", "whwwwwww................................................................ggggghhh", "wwwwwwww................................................................twwggghh", "wwwwwwww................................................................wwwwgggh", "wwwwwwww................................................................wwwwwwgh", "wwwwwwww................................................................wwwwwwwg", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww"], "works": [[2517, "tower"], [2201, "barracks"], [2206, "smithy"], [2531, "granary"], [2925, "housing"], [3245, "housing"], [3481, "housing"], [3475, "housing"]] }, "puteoli-bay": { "rows": ["gggggggghhhhhhggggggtttttggggghhhhhhhggrggtgttgggggggghggggggggggggggggggggggggg", "tggtgggghhhhhhhhggggttttttggggghhhhhhhgrgggggtggggggggggggggggggggggggghgggggggg", "ttttgggghhhhhhhhggggttttttgggggghhhhhhgggggggggggggggggggggggggggggghgghhggggggg", "tttttgggghhhhhhhhggggtttttggggggghhggggggggggggggggggggggggggggggggghhhhhhgggggg", "tttttgggghhhhhhhhggggttggtggggggggggggrgggggggggggggggggggggttgggggghhhhhhhhgggg", "tttttggggghhhhhggggggggggggggggggggggggggggggggghhghhggggggtttttgggghhhhhhhhgggg", "tttttggggghhghhggggggggggggggggggggggrgggggggggghhhhhggggttttttttgggghhhhhhggggg", "gttggggggggggggggggggggggggggggggggggrgttggggghhhhhhhggggttttttttgggghhhhhhggggg", "gggggggg................................................................hhhggggg", "gggggggg................................................................gggggggg", "gggggggg................................................................gggggggg", "gggghhgg................................................................gggggggg", "gggghhhh................................................................ggggtggg", "gghhhhhh................................................................ggtgttgg", "gghhhhhh................................................................ggtttttg", "ggghhhhh................................................................ggtttttg", "ggghhhhh................................................................ggtttttt", "ggggghhh................................................................ggtttttt", "gggggghh................................................................gggttttt", "gggggggh................................................................ggggggtt", "gggggggh................................................................ggggggtt", "fgfggggg................................................................gggggggt", "gfffgggg................................................................hggggggg", "gfffgggg................................................................hggggggg", "fgfffggf................................................................hggggggg", "fffggggg................................................................hggggggg", "ffgggggg................................................................gggggggg", "fffgfggg................................................................gggggggg", "ffffffgh................................................................gggggggg", "ffffffgh................................................................gggggggg", "ffffffgh................................................................gggggggr", "fgtffffh................................................................ggggggrt", "trtrfffg................................................................ggggggrt", "ttttrfff................................................................hghggrrg", "tttttrgf................................................................hhhhgrgg", "tttttgrr................................................................hhhhgggg", "ttttttgg................................................................rhhhhggg", "ttttttgg................................................................hrhhhggg", "gtttttgg................................................................hhrhhggg", "gtgggggg................................................................hhhhrggg", "gggggggg................................................................hhhghggg", "gggggggg................................................................ghgggggg", "gggggggg................................................................gggggggg", "gggggggh................................................................gggggggg", "gggghhhh................................................................ggggtggt", "gggghhhh......................rrr...r.......r...........................ggggwwww", "ggggghhh............................r.......rrrr........................ggwwwwww", "tgggghhh............................r...................................ggwwwwww", "wgggghhh................................................................ggwwwwww", "wwgggghh................................................................gwwwwwww", "wwgggghh................................................................wwwwwwww", "wwwggggg................................................................wwwwwwww", "wwwggggg................................................................wwwwwwww", "wwwwggww................................................................wwwwwwww", "wwwwgwww................................................................wwwwwwww", "wwwwgwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwww................................................................wwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww"], "works": [[2674, "beadworks"], [2519, "pottery"], [2603, "emporium"], [3728, "shipyard"], [3322, "housing"], [3559, "housing"], [3795, "housing"], [3629, "housing"], [3151, "housing"]] } };

// src/enlarge-map.js
var land = { g: "grass", f: "field", h: "hill", t: "forest", w: "water", r: "grass" };
var work3 = (type) => ({ type, progress: 100, level: 1, condition: 100 });
function enlargeMap(w, atlas, size) {
  const old = w.map.tiles, pad = (size - 64) / 2, off = pad - 8, cells = size / 4, tiles = [], clamp2 = (v) => Math.max(0, Math.min(63, v));
  const plan = map_plans_default[atlas === "ostia-castrum" ? { harbor: "ostia-harbour", "wartime-218": "ostia-levy" }[w.options.scenario] ?? atlas : atlas];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const id2 = y * size + x, ix = x - pad, iy = y - pad, source = old[clamp2(iy) * 64 + clamp2(ix)];
    let t;
    if (ix >= 0 && ix < 64 && iy >= 0 && iy < 64) t = { ...source, id: id2, x, y };
    else {
      const cell = Math.floor(y / 4) * cells + Math.floor(x / 4), near3 = old[clamp2(iy + roll(w, "belt-y", cell, 7) - 3) * 64 + clamp2(ix + roll(w, "belt-x", cell, 7) - 3)];
      const patch = roll(w, "belt-patch", cell, 10), speck = roll(w, "belt-speck", id2, 100), road = source.road && near3.terrain !== "water" && (ix >= 0 && ix < 64 || iy >= 0 && iy < 64);
      const terrain = road ? "grass" : near3.terrain === "water" ? "water" : speck < 5 ? "grass" : near3.terrain === "grass" && patch < 3 ? "field" : near3.terrain === "grass" && patch === 3 ? "forest" : near3.terrain === "field" && patch > 6 ? "grass" : near3.terrain;
      t = { id: id2, x, y, terrain, owner: "public", road, building: null, fertility: 75 + roll(w, "soil", id2, 25) };
    }
    const ch2 = plan?.rows[y - off]?.[x - off];
    if (ch2 && ch2 !== ".") {
      t.terrain = land[ch2];
      t.road = ch2 === "r";
      t.owner = "public";
    }
    tiles.push(t);
  }
  const place = (t, type) => {
    if (!t || t.building || t.road || !["grass", "field"].includes(t.terrain) || !Object.hasOwn(w.content.buildings, type)) return;
    t.building = work3(type);
    t.owner = type === "housing" || type === "farm" ? "private" : type === "temple" ? "sacred" : "public";
    t.terrain = "grass";
  };
  for (const [id2, type] of plan?.works ?? []) {
    if (!Object.hasOwn(w.content.buildings, type)) continue;
    const t = tiles[(Math.floor(id2 / 80) + off) * size + id2 % 80 + off];
    t.building = work3(type);
    t.owner = type === "housing" ? "private" : type === "temple" ? "sacred" : "public";
    t.terrain = "grass";
    t.road = false;
  }
  const planned = (v) => plan && v >= off && v < off + 80;
  for (let by = 0; by < size / 8; by++) for (let bx = 0; bx < size / 8; bx++) {
    const block = by * (size / 8) + bx, x = bx * 8 + 2 + roll(w, "belt-wx", block, 4), y = by * 8 + 2 + roll(w, "belt-wy", block, 4), kind2 = roll(w, "belt-work", block, 8);
    if (planned(x) && planned(y) || x >= pad && x < pad + 64 && y >= pad && y < pad + 64 || kind2 > 4) continue;
    const at2 = (dx, dy) => tiles[(y + dy) * size + x + dx];
    if (kind2 < 2) {
      place(at2(0, 0), "housing");
      place(at2(1, 0), "housing");
      place(at2(0, 1), "farm");
    } else place(at2(0, 0), kind2 === 2 ? "farm" : kind2 === 3 ? "pasture" : "compitum");
  }
  w.map = { width: size, height: size, tiles };
}

// src/fire.js
var HAZARD_REVISION = "spatial-v1";
var hasSpatialFire = (w) => w.options?.hazardRevision === HAZARD_REVISION;
var BUCKET_CHAIN = Object.freeze({ coins: 20, labor: 20 });
var FLAMMABLE = /* @__PURE__ */ new Set(["housing", "market", "granary", "smithy", "producer", "forester", "shipyard", "barracks", "landing", "clinic", "fishery", "tavern", "bakery", "warehouse", "theatre"]);
var WEATHER = { dry: 14, fair: 7, normal: 7, rain: 1, storm: 3 };
function near2(map, t) {
  const out = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = t.x + dx, y = t.y + dy;
    if (x >= 0 && y >= 0 && x < map.width && y < map.height) out.push(map.tiles[y * map.width + x]);
  }
  return out;
}
function guardSites(w, roleOf) {
  const wells = [], watches = [];
  for (const o of w.map.tiles) if (functioning(o)) {
    const r = roleOf(o.building.type);
    if (r === "well") wells.push(o);
    else if (r === "firewatch") watches.push(o);
  }
  return { wells, watches };
}
function distanceTo(t, sites, cap) {
  let best = cap;
  for (const o of sites) best = Math.min(best, Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)));
  return best;
}
var flammable = (t, roleOf) => !!t?.building && t.building.progress === 100 && FLAMMABLE.has(roleOf(t.building.type));
function fireRisk(w, t, roleOf, sites = guardSites(w, roleOf)) {
  if (!flammable(t, roleOf)) return 0;
  const crowd = near2(w.map, t).filter((o) => o.building).length * 3;
  const well = distanceTo(t, sites.wells, 9) <= 4 ? -6 : 6;
  const watch = distanceTo(t, sites.watches, 9) <= 6 ? -8 : 0;
  const crowded = w.population > w.housing ? 4 : 0;
  return clamp((WEATHER[w.weather] ?? 7) + crowd + well + watch + crowded, 0, 40);
}
function createFires(w) {
  if (hasSpatialFire(w)) w.fires = [];
}
function ignite(w, tile, ctx) {
  if (!w.fires || w.fires.some((f) => f.tile === tile)) return false;
  w.fires.push({ tile, intensity: 1, since: w.day });
  w.fires.sort((a, b) => a.tile - b.tile);
  ctx?.report?.("environment", "Fire!", "Flames have caught in a crowded quarter. Send a bucket chain before they spread.", "urgent");
  return true;
}
function dailyFire(w, roleOf, ctx) {
  if (!w.fires) return;
  if (w.weather === "dry" && w.fires.length === 0 && roll(w, "fire-ignite", w.day, 1e3) < (w.population > w.housing ? 8 : 3)) {
    const homes = w.map.tiles.filter((t) => flammable(t, roleOf) && roleOf(t.building.type) === "housing");
    if (homes.length) ignite(w, homes[roll(w, "fire-site", w.day, homes.length)].id, ctx);
  }
  if (!w.fires.length) return;
  const sites = guardSites(w, roleOf), watches = sites.watches;
  const next = [], spread = [];
  for (const f of w.fires) {
    const t = w.map.tiles[f.tile], b = t.building;
    if (!b) continue;
    b.condition = Math.max(0, (b.condition ?? 100) - 6 * f.intensity);
    if (roleOf(b.type) === "granary" && w.grain > 0) {
      const lost = Math.min(w.grain, Math.ceil(w.grain * f.intensity / 40));
      w.grain -= lost;
      w.stats.losses += lost;
      w.stats.grainLedger.losses += lost;
    }
    let intensity = f.intensity;
    if (w.weather === "rain" || w.weather === "storm") intensity -= 2;
    else if (roll(w, "fire-grow", w.day * 4096 + f.tile, 100) < fireRisk(w, t, roleOf, sites) * 2) intensity++;
    if (watches.some((o) => Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)) <= 6)) intensity--;
    intensity = clamp(intensity, 0, 5);
    for (const [k, o] of near2(w.map, t).entries())
      if (!w.fires.some((x) => x.tile === o.id) && roll(w, "fire-spread", (w.day * 4096 + f.tile) * 4 + k, 100) < fireRisk(w, o, roleOf, sites) * intensity / 2) spread.push(o.id);
    if (intensity > 0 && b.condition > 0 && w.day - f.since < 8) next.push({ ...f, intensity });
    else ctx?.report?.("environment", b.condition > 0 ? "Fire out" : "A building burned down", b.condition > 0 ? "The flames are out; repairs can begin." : "Only charred beams remain. It must be rebuilt.", b.condition > 0 ? "info" : "significant");
  }
  for (const id2 of [...new Set(spread)].sort((a, b) => a - b)) if (!next.some((f) => f.tile === id2)) next.push({ tile: id2, intensity: 1, since: w.day });
  if (spread.length) ctx?.report?.("environment", "The fire spreads", `Flames leap to ${new Set(spread).size} more building${new Set(spread).size > 1 ? "s" : ""}.`, "urgent");
  w.fires = next.sort((a, b) => a.tile - b.tile);
}
function fightIssue(w, c3) {
  if (!w.fires) return "There is no fire service in this campaign.";
  if (!w.fires.some((f) => f.tile === c3.tile)) return "That parcel is not burning.";
  if (w.treasury < BUCKET_CHAIN.coins) return `A bucket chain costs ${BUCKET_CHAIN.coins} coins.`;
  if (w.labor < BUCKET_CHAIN.labor) return `A bucket chain needs ${BUCKET_CHAIN.labor} free hands.`;
  return null;
}
function fightFire(w, tile, roleOf, ctx) {
  const f = w.fires.find((x) => x.tile === tile), t = w.map.tiles[tile];
  w.treasury -= BUCKET_CHAIN.coins;
  f.intensity -= distanceTo(t, guardSites(w, roleOf).wells, 9) <= 4 ? 4 : 3;
  if (f.intensity <= 0) {
    w.fires = w.fires.filter((x) => x !== f);
    ctx?.report?.("environment", "Fire out", "The bucket chain beat the flames back.", "info");
  }
}
function validateFires(w, requireState4, int6) {
  if (!hasSpatialFire(w)) {
    requireState4(!Object.hasOwn(w, "fires"), "fires without the spatial hazard revision");
    return;
  }
  requireState4(Array.isArray(w.fires) && w.fires.length <= w.map.tiles.length, "fires");
  let last = -1;
  for (const f of w.fires) {
    requireState4(f && Object.keys(f).sort().join() === "intensity,since,tile" && int6(f.tile, 0, w.map.tiles.length - 1) && f.tile > last && int6(f.intensity, 1, 5) && int6(f.since, 0, w.day) && !!w.map.tiles[f.tile].building, "fire record");
    last = f.tile;
  }
}

// src/society-food.js
var WAGES = Object.freeze([420, 200, 500, 400]);
var HIRED = 70;
var RESERVE = Object.freeze([12, 20, 60, 400]);
function householdFoodMarket(w, { markets: markets2, well, buyFood: buyFood2, report: report3, context }) {
  reconcileSociety(w);
  const groups = w.society.groups, settlements = [], creditor = groups.find((g) => g.cohort === 3);
  for (const c3 of w.cohorts) {
    const gs = groups.filter((g) => g.cohort === c3.id), wage = Math.floor(c3.count * WAGES[c3.id] * (c3.id === 0 && markets2 ? 110 : 100) / 1e4);
    const earned2 = Math.floor(wage * Math.max(50, 100 - Math.floor(w.activeLevy * 100 / Math.max(1, w.baseLabor))) / 100), wages = allocate(earned2, gs.map((g) => g.count));
    if (c3.id === 0 && creditor) {
      const hired = Math.min(creditor.wealth, Math.floor(earned2 * HIRED / 100));
      creditor.wealth -= hired;
    }
    const dues = allocate(Math.floor(c3.count * w.taxRate / 20), gs.map((g) => g.count));
    gs.forEach((g, i) => {
      let earned3 = wages[i];
      if (legalPopulations(w) && g.legalCondition === "enslaved") {
        const transferred = earned3 - Math.floor(earned3 / 5);
        groups.find((x) => x.id === g.controller).wealth += transferred;
        earned3 -= transferred;
      }
      g.wealth += earned3;
      const tax = Math.min(g.wealth, dues[i]);
      g.wealth -= tax;
      w.treasury += tax;
      w.stats.taxCollected += tax;
    });
  }
  publishSociety(w);
  advanceSociety(w, context);
  if (w.ration && w.grain > 0) {
    const q = Math.min(w.grain, w.population * 2), poor = groups.filter((g) => g.count > 0 && g.wealth < g.count * 20), eligible = poor.length ? poor : groups;
    const shares = allocate(q, eligible.map((g) => g.count));
    eligible.forEach((g, i) => g.inventory += shares[i]);
    w.grain -= q;
    w.stats.grainLedger.rations += q;
    report3("economy", "Grain reaches households", q + " units transferred from the public reserve.");
  }
  const bids = [...groups].sort((a, b) => {
    const aa = BigInt(a.wealth) * BigInt(Math.max(1, b.count)), bb = BigInt(b.wealth) * BigInt(Math.max(1, a.count));
    return aa === bb ? a.id.localeCompare(b.id) : aa > bb ? -1 : 1;
  });
  for (const g of bids) {
    const need = g.count * 3;
    let fed = Math.min(need, g.inventory);
    g.inventory -= fed;
    const missing = need - fed, stock3 = () => w.estates.reduce((n, e) => n + Math.max(0, e.grain - e.seed), 0);
    if (legalPopulations(w) && g.legalCondition === "enslaved") {
      const controller = groups.find((x) => x.id === g.controller), q = Math.min(controller.wealth, Math.max(0, Math.ceil(Math.min(missing, stock3()) * w.price / 100) - g.wealth));
      controller.wealth -= q;
      g.wealth += q;
    }
    let purchase = Math.min(missing, Math.floor(g.wealth * 100 / w.price), stock3()), borrowed = 0;
    if (purchase < missing && stock3() > purchase && g !== creditor && (!legalPopulations(w) || g.legalCondition !== "enslaved")) {
      borrowed = Math.min(Math.ceil((missing - purchase) * w.price / 100), Math.max(0, g.count * 8 - g.debt), creditor.wealth);
      creditor.wealth -= borrowed;
      g.wealth += borrowed;
      g.debt += borrowed;
      purchase = Math.min(missing, Math.floor(g.wealth * 100 / w.price), stock3());
    }
    fed += buyFood2(g, purchase, settlements);
    w.stats.consumed += fed;
    const access2 = need ? Math.floor(fed * 100 / need) : 100;
    g.food = Math.floor((g.food + access2 * 2) / 3);
    g.hungryMonths = access2 < 85 ? g.hungryMonths + 1 : 0;
    g.lastMarket = { day: w.day, need, purchased: purchase, consumed: fed, borrowed, access: access2 };
    const claims = w.society.loans.filter((l) => l.borrower === g.id && l.status !== "paid").reduce((n, l) => n + l.principal, 0);
    const unsecured = Math.max(0, g.debt - claims);
    if (unsecured && g.wealth > g.count * 5 && g !== creditor && (!legalPopulations(w) || g.legalCondition !== "enslaved")) {
      const pay3 = Math.min(unsecured, Math.floor(g.wealth / 10));
      g.wealth -= pay3;
      g.debt -= pay3;
      creditor.wealth += pay3;
    }
    if (unsecured) g.debt += Math.min(Math.floor(unsecured / 100), Math.max(0, g.count * 32 - g.debt));
    g.health = clamp(g.health + (g.food >= 85 ? 1 : g.food >= 70 ? -1 : -3) + (well ? 1 : -2), 10, 100);
    if (g.food < 35 && g.count > 5 && (!legalPopulations(w) || g.legalCondition !== "enslaved")) {
      const leaving = Math.max(1, Math.floor(g.count / 100));
      g.count -= leaving;
      report3("population", "Households leave", "Persistent hunger drives " + leaving + " residents away from " + g.name + ".", "urgent");
    }
  }
  for (const s of settlements) groups.find((g) => g.id === s.owner).wealth += s.cost;
  const artisans = groups.find((g) => g.cohort === 2);
  for (const g of groups) {
    if (legalPopulations(w) && g.legalCondition === "enslaved") continue;
    const spare = g.wealth - g.count * RESERVE[g.cohort];
    if (spare < 5) continue;
    const spent = Math.floor(spare / 5), to = g.cohort === 2 ? creditor : artisans, local = to && to !== g ? Math.floor(spent / 2) : 0;
    g.wealth -= spent;
    if (local) to.wealth += local;
    w.stats.householdImports += spent - local;
  }
  publishSociety(w);
  w.health = Math.floor(w.cohorts.reduce((n, c3) => n + c3.health * c3.count, 0) / Math.max(1, w.population));
}

// src/regional-aid.js
var fail7 = (code, message) => ({ ok: false, code, message });
function regionalAidIssue(w, neighbor) {
  if (w.options?.contractRevision !== "contracts-v1" || !w.logistics) return fail7("UNAVAILABLE", "Routed regional aid requires contracts-v1 logistics.");
  if (!Number.isSafeInteger(neighbor) || neighbor < 0 || neighbor > 3 || !w.neighbors.some((n) => n.id === neighbor)) return fail7("NEIGHBOR", "Choose an existing neighboring community.");
  if (!w.authority.spend || !w.authority.trade) return fail7("AUTHORITY", "Public aid requires trade and spending powers.");
  if (w.grain < 200) return fail7("GRAIN", "Aid requires 200 grain from the public reserve.");
  const plan = regionalAidPlan(w, neighbor);
  if (!plan) return fail7("ROUTE", "Aid needs an open route with spare capacity to the recipient.");
  return w.treasury < plan.cost ? fail7("FUNDS", "The treasury must cover the aid freight.") : null;
}
function dispatchRegionalAid(w, neighbor) {
  const issue = regionalAidIssue(w, neighbor);
  if (issue) return issue;
  launchRegionalAid(w, neighbor, regionalAidPlan(w, neighbor));
  return { ok: true };
}

// src/frontier-economy.js
var ECONOMY_REVISION = "frontier-economy-v1";
var ECONOMY_FUND = 600;
var GOODS = Object.freeze(["emmer", "cleanedEmmer", "barley", "beans", "grapes", "olives", "hay", "milk", "cheese", "fish", "salt", "saltedFish", "meat", "wool", "flour", "bread", "oil", "wine", "manure"]);
var zeros2 = () => Object.fromEntries(GOODS.map((k) => [k, 0]));
var economyNavigationProfile = (w) => townOf(w.options.scenario)?.navigation ?? (w.geography?.atlasId === "ostia-castrum" ? "fluvial" : "inland");
var allowedMode = (w, mode) => economyNavigationProfile(w) === (mode === "coast" ? "coastal" : "fluvial");
var CROPS2 = Object.freeze({ emmer: { seed: 2, harvestDay: 120, sowing: [[211, 270]], yield: 18 }, barley: { seed: 2, harvestDay: 100, sowing: [[211, 270]], yield: 16 }, beans: { seed: 2, harvestDay: 110, sowing: [[241, 270], [331, 359]], yield: 12 }, grapes: { seed: 0, harvestDay: 215, sowing: [[0, 60]], yield: 14 }, olives: { seed: 0, harvestDay: 275, sowing: [[0, 60]], yield: 12 } });
var plotDue = (sown, crop2) => {
  const target = Math.floor(sown / 360) * 360 + CROPS2[crop2].harvestDay;
  return target > sown ? target : target + 360;
};
var RECIPES = Object.freeze({ thresh: { input: { emmer: 4 }, output: { cleanedEmmer: 3, hay: 1 }, days: 2 }, mill: { input: { cleanedEmmer: 3 }, output: { flour: 3 }, days: 1 }, millBarley: { input: { barley: 4 }, output: { flour: 3 }, days: 1 }, bake: { input: { flour: 3 }, output: { bread: 4 }, days: 1 }, cheese: { input: { milk: 4, salt: 1 }, output: { cheese: 3 }, days: 2 }, saltFish: { input: { fish: 3, salt: 1 }, output: { saltedFish: 3 }, days: 2 }, press: { input: { olives: 4 }, output: { oil: 2 }, days: 3 }, ferment: { input: { grapes: 4 }, output: { wine: 3 }, days: 10 } });
var FOODS = /* @__PURE__ */ new Set(["beans", "barley", "bread", "cheese", "fish", "saltedFish", "meat", "oil", "wine", "milk"]);
var PRICES2 = Object.freeze(Object.fromEntries(GOODS.map((k) => [k, ["oil", "wine", "wool", "cheese"].includes(k) ? 4 : 2])));
var ECONOMY_SOURCES = Object.freeze([
  { id: "cato-1", title: "Cato, On Agriculture 1.3; 30\u201337; 54\u201360; 64\u201369; 83", url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Cato/De_Agricultura/A*.html", kind: "Primary agronomic prescription, second-century BCE Italy", claim: "Access by navigable river or sea; sowing, fodder, manure and olive/wine estate work. Chapters 54\u201383 are on subsequent linked pages. Elite estate advice for large farms." },
  { id: "varro-calendar", title: "Varro, On Agriculture I.32\u201334", url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Varro/de_Re_Rustica/1*.html", kind: "Primary agronomic dialogue, first-century BCE Italy", claim: "Seasonal sowing, cereal harvest and vintage underpin the same idealised March-year windows used by the existing Mediterranean calendar; these integer dates remain authored approximations." },
  { id: "varro-2", title: "Varro, On Agriculture II.2\u20135, 11; III.17", url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Varro/de_Re_Rustica/2*.html", kind: "Primary agronomic dialogue, first-century BCE Italy", claim: "Sheep, goats, pigs, cattle and milk/cheese processing; fishpond discussion is elite husbandry." },
  { id: "river-archaeology", title: "French Ministry of Culture: Arles-Rh\xF4ne 3 river barge", url: "https://archeologie.culture.gouv.fr/archeo-sous-marine/en/raised-water-port-vendres-1-and-arles-rhone-3", kind: "Accessible archaeological account, Imperial Gaul", claim: "An excavated inland cargo barge, 31 m long and 3 m beam, carried limestone blocks. Supports physical river freight; pilot capacities are the game\u2019s." },
  { id: "cosa-fishery", title: "McCann et al.: The Harbor and Fishery Remains at Cosa (1979), open abstract", url: "https://www.tandfonline.com/doi/abs/10.1179/009346979791489014", kind: "Archaeological excavation report; late Republican Portus Cosanus", claim: "Harbor/fishery remains and Sestius amphorae support wine and fish-product exchange. This evidence is later than the 218 BCE campaign start and does not attest its mature harbor installations or a two-day fishing cycle." }
]);
function validateEconomyOptions(o) {
  if (Object.hasOwn(o, "economyRevision") && o.economyRevision !== ECONOMY_REVISION) throw new Error("Unsupported economy revision");
}
function initializeEconomy(w) {
  validateEconomyOptions(w.options);
  if (!w.options.economyRevision) return;
  if (w.economy || w.day !== 0 || w.treasury < ECONOMY_FUND) throw new Error("Economy requires a funded new campaign");
  w.treasury -= ECONOMY_FUND;
  const home = { ...zeros2(), emmer: 12, barley: 24, beans: 12, hay: 80, salt: 12, manure: 8 };
  const river = { ...zeros2(), barley: 80, beans: 40, hay: 100, salt: 8 }, coast = { ...zeros2(), salt: 100, oil: 30, wine: 30 };
  w.economy = {
    revision: ECONOMY_REVISION,
    day: w.day,
    stores: { home, river, coast },
    cash: { home: ECONOMY_FUND, river: 900, coast: 1200, carriers: 0 },
    initialCash: 2700,
    initial: zeros2(),
    produced: zeros2(),
    used: zeros2(),
    eaten: zeros2(),
    meals: 0,
    plots: [{ id: 0, crop: "emmer", stage: "fallow", sown: 0, due: 0, tended: false, lastYear: -1 }, { id: 1, crop: "barley", stage: "fallow", sown: 0, due: 0, tended: false, lastYear: -1 }, { id: 2, crop: "beans", stage: "fallow", sown: 0, due: 0, tended: false, lastYear: -1 }, { id: 3, crop: "grapes", stage: "fallow", sown: 0, due: 0, tended: false, lastYear: -1 }, { id: 4, crop: "olives", stage: "fallow", sown: 0, due: 0, tended: false, lastYear: -1 }],
    animals: { sheep: 8, goats: 4, pigs: 3, cattle: 2 },
    initialAnimals: { sheep: 8, goats: 4, pigs: 3, cattle: 2 },
    slaughtered: { sheep: 0, goats: 0, pigs: 0, cattle: 0 },
    lastShear: -1,
    husbandryDue: 0,
    fishRemaining: 180,
    fishCaught: 0,
    boats: [{ id: "riverboat", mode: "river", capacity: 40, mission: null }, { id: "coaster", mode: "coast", capacity: 80, mission: null }],
    jobs: [],
    voyages: [],
    nextId: 0,
    ration: null
  };
  for (const k of GOODS) w.economy.initial[k] = home[k] + river[k] + coast[k];
}
var fail8 = (message) => ({ ok: false, code: "ECONOMY", message });
var integer5 = (v, min = 0, max2 = 1e9) => Number.isSafeInteger(v) && v >= min && v <= max2;
var has = (o, k) => Object.hasOwn(o, k);
var shape2 = (o, keys) => o && Object.getPrototypeOf(o) === Object.prototype && Object.keys(o).length === keys.length && keys.every((k) => has(o, k));
var sufficient = (stock3, input, n = 1) => Object.entries(input).every(([k, q]) => stock3[k] >= q * n);
var exchange = (e, input, output, n = 1) => {
  for (const [k, q] of Object.entries(input)) {
    e.stores.home[k] -= q * n;
    e.used[k] += q * n;
  }
  return Object.fromEntries(Object.entries(output).map(([k, q]) => [k, q * n]));
};
var put = (e, goods2) => {
  for (const [k, q] of Object.entries(goods2)) {
    e.stores.home[k] += q;
    e.produced[k] += q;
  }
};
var year = (w) => Math.floor(w.day / 360);
var season = (w) => w.day % 360;
function navigableEconomyLeg(w, mode) {
  const landing2 = w.map?.tiles?.some((t) => t.building?.progress === 100 && t.building.condition > 0 && (["landing", "harbor"].includes(w.content?.buildings?.[t.building.type]?.role) || t.building.type === "landing"));
  const route2 = w.routes?.find((r) => r.id === 7), routeType = mode === "coast" ? "sea" : "river";
  return !!landing2 && !!route2 && route2.type === routeType && route2.open && route2.condition > 0 && route2.closedUntil <= w.day && w.weather !== "storm" && (mode !== "coast" || season(w) >= 30 && season(w) <= 300) && (mode !== "river" || w.weather !== "dry");
}
var commands = { sow: ["plot"], tend: ["plot"], harvest: ["plot"], process: ["recipe", "batches"], husbandry: [], shear: [], slaughter: ["species", "quantity"], fish: ["boat", "quantity"], sail: ["boat", "direction", "commodity", "quantity"], eat: ["commodity", "quantity"], ration: ["commodity", "quantity"] };
function economySyntax(c3) {
  const a = typeof c3?.type === "string" && c3.type.startsWith("economy.") ? c3.type.slice(8) : "";
  if (!has(commands, a) || !shape2(c3, ["type", ...commands[a]])) return false;
  if (has(c3, "plot") && !integer5(c3.plot, 0, 4) || has(c3, "batches") && !integer5(c3.batches, 1, 20) || has(c3, "quantity") && !integer5(c3.quantity, a === "ration" ? 0 : 1, 1e5)) return false;
  for (const k of ["recipe", "species", "boat", "direction", "commodity"]) if (has(c3, k) && (typeof c3[k] !== "string" || !/^[a-z][A-Za-z-]{0,31}$/.test(c3[k]))) return false;
  return true;
}
function validateEconomyCommand(w, c3) {
  const e = w.economy, action = typeof c3?.type === "string" ? c3.type.slice(8) : "";
  if (w.options?.economyRevision !== ECONOMY_REVISION || !e) return fail8("This campaign was started without the food and navigation economy.");
  if (!has(commands, action) || c3.type !== "economy." + action || !shape2(c3, ["type", ...commands[action]])) return fail8("Invalid economy command fields.");
  if (!w.authority?.spend) return fail8("Public provisioning requires spending authority.");
  const h = e.stores.home, p = e.plots[c3.plot];
  if (["sow", "tend", "harvest"].includes(action)) {
    if (!integer5(c3.plot, 0, 4) || !p) return fail8("Choose a plot.");
    if (action === "sow") {
      if (p.stage !== "fallow" || p.lastYear === year(w)) return fail8("This plot has already been planted this year.");
      if (!CROPS2[p.crop].sowing.some(([lo, hi]) => season(w) >= lo && season(w) <= hi)) return fail8("Use this crop\u2019s seasonal window: cereals 211\u2013270, beans 241\u2013270 or 331\u2013359, perennial tending 0\u201360 (March-year calendar).");
      if (h[p.crop] < CROPS2[p.crop].seed) return fail8("Reserve physical seed first.");
    }
    if (action === "tend" && (p.stage !== "growing" || p.tended || h.manure < 1 || w.day >= p.due)) return fail8("Tend a growing plot once using manure, before maturity.");
    if (action === "harvest" && (p.stage !== "growing" || w.day < p.due)) return fail8("This crop has not matured.");
  }
  if (action === "process" && (!has(RECIPES, c3.recipe) || !integer5(c3.batches, 1, 20) || e.jobs.length >= 32 || !sufficient(h, RECIPES[c3.recipe]?.input ?? {}, c3.batches))) return fail8("Processing requires finite inputs and an available work slot.");
  if (action === "husbandry" && (e.husbandryDue || e.jobs.length >= 32 || !sufficient(h, { hay: Math.ceil((e.animals.sheep + e.animals.goats + e.animals.cattle) / 2), barley: e.animals.pigs }) || !Object.values(e.animals).some((n) => n))) return fail8("Feed the surviving herd with hay and barley; wait for the current cycle.");
  if (action === "shear" && (e.lastShear === year(w) || !e.animals.sheep || season(w) < 120 || season(w) > 210)) return fail8("Shear surviving sheep once a year in late spring/summer (days 120\u2013210).");
  if (action === "slaughter" && (e.husbandryDue || !has(e.animals, c3.species) || !integer5(c3.quantity, 1, 10) || c3.quantity > e.animals[c3.species])) return fail8("Choose animals from the surviving herd.");
  if (action === "fish" || action === "sail") {
    const boat = e.boats.find((b) => b.id === c3.boat);
    if (!boat || !allowedMode(w, boat.mode) || boat.mission !== null || !integer5(c3.quantity, 1, boat.capacity) || !navigableEconomyLeg(w, boat.mode) || e.voyages.length >= 32) return fail8("Choose an idle vessel, navigable season and cargo within its capacity.");
    if (action === "fish" && (c3.quantity > e.fishRemaining || e.cash.home < 4)) return fail8("The finite fishing ground or operating purse cannot supply this expedition.");
    if (action === "sail") {
      if (!w.authority.trade || !["buy", "sell"].includes(c3.direction) || !has(PRICES2, c3.commodity)) return fail8("Trade authority, direction and a known good are required.");
      const remote = boat.mode, source = c3.direction === "buy" ? remote : "home", buyer = c3.direction === "buy" ? "home" : remote, price = PRICES2[c3.commodity] * c3.quantity, freight = boat.mode === "coast" ? 8 : 5;
      if (e.stores[source][c3.commodity] < c3.quantity || e.cash[buyer] < price + (buyer === "home" ? freight : 0) || e.cash.home < freight) return fail8("Finite seller stock, buyer cash or freight is insufficient.");
    }
  }
  if (["eat", "ration"].includes(action) && (!FOODS.has(c3.commodity) || !integer5(c3.quantity, action === "ration" ? 0 : 1, 100) || h[c3.commodity] < c3.quantity)) return fail8("Select a food actually held at the home store (zero suspends a ration).");
  return { ok: true };
}
var deliveryLeg = (v) => v.kind === "fish" ? 1 : v.boat === "coaster" ? 3 : 2;
var voyageNode = (v) => {
  if (v.kind === "fish") return "fishing-ground";
  const end = v.boat === "coaster" ? "coast" : "river", n = deliveryLeg(v);
  if (v.leg === 0) return v.direction === "buy" ? end : "home";
  if (v.leg === n) return v.direction === "sell" ? end : "home";
  if (v.leg > n) return "return-passage";
  return v.leg === 1 ? v.boat === "coaster" ? "roadstead" : "towpath-junction" : "coastal-call";
};
function executeEconomyCommand(w, c3) {
  const valid = validateEconomyCommand(w, c3);
  if (!valid.ok) return valid;
  const e = w.economy, a = c3.type.slice(8), p = e.plots[c3.plot], h = e.stores.home;
  if (a === "sow") {
    const def2 = CROPS2[p.crop];
    exchange(e, { [p.crop]: def2.seed }, {});
    Object.assign(p, { stage: "growing", sown: w.day, due: plotDue(w.day, p.crop), tended: false, lastYear: year(w) });
  }
  if (a === "tend") {
    exchange(e, { manure: 1 }, {});
    p.tended = true;
  }
  if (a === "harvest") {
    put(e, { [p.crop]: CROPS2[p.crop].yield + (p.tended ? 4 : 0), ...["emmer", "barley"].includes(p.crop) ? { hay: 6 } : {} });
    p.stage = "fallow";
  }
  if (a === "process") {
    const r = RECIPES[c3.recipe], goods2 = exchange(e, r.input, r.output, c3.batches);
    e.jobs.push({ id: e.nextId++, kind: c3.recipe, due: w.day + r.days, goods: goods2 });
  }
  if (a === "husbandry") {
    const n = e.animals;
    exchange(e, { hay: Math.ceil((n.sheep + n.goats + n.cattle) / 2), barley: n.pigs }, {});
    e.husbandryDue = w.day + 10;
    e.jobs.push({ id: e.nextId++, kind: "husbandry", due: e.husbandryDue, goods: { milk: n.goats * 2 + n.cattle, manure: Math.ceil((n.sheep + n.goats + n.pigs + n.cattle) / 2) } });
  }
  if (a === "shear") {
    put(e, { wool: e.animals.sheep });
    e.lastShear = year(w);
  }
  if (a === "slaughter") {
    e.animals[c3.species] -= c3.quantity;
    e.slaughtered[c3.species] += c3.quantity;
    put(e, { meat: c3.quantity * { sheep: 4, goats: 3, pigs: 8, cattle: 16 }[c3.species] });
  }
  if (a === "fish" || a === "sail") {
    const b = e.boats.find((x) => x.id === c3.boat), id2 = e.nextId++, remote = b.mode, freight = a === "fish" ? 4 : remote === "coast" ? 8 : 5;
    e.cash.home -= freight;
    e.cash.carriers += freight;
    b.mission = id2;
    const v = { id: id2, boat: b.id, kind: a, commodity: a === "fish" ? "fish" : c3.commodity, quantity: c3.quantity, direction: a === "fish" ? "catch" : c3.direction, leg: 0, node: "home", due: w.day + (a === "fish" ? 2 : remote === "river" ? c3.direction === "buy" ? 2 : 4 : 3), status: "moving", payment: 0, delivered: false };
    v.node = voyageNode(v);
    if (a === "fish") {
      e.fishRemaining -= c3.quantity;
      e.fishCaught += c3.quantity;
      e.produced.fish += c3.quantity;
    } else {
      const source = c3.direction === "buy" ? remote : "home", buyer = c3.direction === "buy" ? "home" : remote;
      e.stores[source][c3.commodity] -= c3.quantity;
      v.payment = PRICES2[c3.commodity] * c3.quantity;
      e.cash[buyer] -= v.payment;
    }
    e.voyages.push(v);
  }
  if (a === "eat") consume(e, c3.commodity, c3.quantity);
  if (a === "ration") e.ration = c3.quantity ? { commodity: c3.commodity, quantity: c3.quantity } : null;
  return { ok: true };
}
function consume(e, k, q) {
  e.stores.home[k] -= q;
  e.eaten[k] += q;
  e.meals += q;
}
function advanceEconomy(w) {
  const e = w.economy;
  if (!e) return;
  if (w.day !== e.day + 1) throw new Error("Economy must advance exactly one authoritative day");
  e.day = w.day;
  for (const j of e.jobs.filter((j2) => j2.due <= w.day)) {
    put(e, j.goods);
    if (j.kind === "husbandry") e.husbandryDue = 0;
  }
  e.jobs = e.jobs.filter((j) => j.due > w.day);
  const finished = /* @__PURE__ */ new Set();
  for (const v of e.voyages) {
    if (v.due > w.day) continue;
    const b = e.boats.find((b2) => b2.id === v.boat);
    if (!navigableEconomyLeg(w, b.mode)) {
      v.status = "held";
      continue;
    }
    const stages = deliveryLeg(v);
    v.leg++;
    v.status = "moving";
    v.node = voyageNode(v);
    if (v.leg === stages) {
      const dest = v.direction === "sell" ? b.mode : "home";
      e.stores[dest][v.commodity] += v.quantity;
      if (v.payment) e.cash[v.direction === "buy" ? b.mode : "home"] += v.payment;
      v.delivered = true;
      v.payment = 0;
    }
    if (v.leg < (v.kind === "fish" ? 1 : stages * 2)) {
      v.due = w.day + (b.mode === "coast" ? 3 : v.direction === "buy" === v.leg < stages ? 2 : 4);
      continue;
    }
    b.mission = null;
    finished.add(v.id);
  }
  e.voyages = e.voyages.filter((v) => !finished.has(v.id));
  if (e.ration) {
    const { commodity: k, quantity: q } = e.ration;
    consume(e, k, Math.min(q, e.stores.home[k]));
  }
}
function require3(ok, why) {
  if (!ok) throw new Error("Invalid frontier economy: " + why);
}
var record3 = (o, keys) => require3(shape2(o, keys.split(" ")), "closed record " + keys);
var counts = (o) => {
  record3(o, GOODS.join(" "));
  for (const q of Object.values(o)) require3(integer5(q), "stock quantity");
};
function validateEconomy(w) {
  validateEconomyOptions(w.options);
  if (!w.options.economyRevision) {
    require3(!has(w, "economy"), "unselected state");
    return true;
  }
  const e = w.economy;
  record3(e, "revision day stores cash initialCash initial produced used eaten meals plots animals initialAnimals slaughtered lastShear husbandryDue fishRemaining fishCaught boats jobs voyages nextId ration");
  require3(e.revision === ECONOMY_REVISION && e.day === w.day, "revision/day");
  record3(e.stores, "home river coast");
  Object.values(e.stores).forEach(counts);
  ["initial", "produced", "used", "eaten"].forEach((k) => counts(e[k]));
  record3(e.cash, "home river coast carriers");
  Object.values(e.cash).forEach((q) => require3(integer5(q), "cash"));
  require3(e.initialCash === 2700 && integer5(e.nextId) && integer5(e.meals) && integer5(e.husbandryDue) && integer5(e.lastShear, -1, Math.floor(w.day / 360)), "counters");
  require3(Array.isArray(e.jobs) && e.jobs.length <= 32 && Array.isArray(e.voyages) && e.voyages.length <= 32, "bounded work");
  const ids = /* @__PURE__ */ new Set();
  for (const j of e.jobs) {
    record3(j, "id kind due goods");
    require3(integer5(j.id, 0, e.nextId - 1) && !ids.has(j.id), "job id");
    ids.add(j.id);
    require3(has(RECIPES, j.kind) || j.kind === "husbandry", "job kind");
    require3(integer5(j.due, w.day + 1, w.day + 10), "job due");
    require3(j.goods && Object.keys(j.goods).length > 0 && Object.keys(j.goods).every((k) => GOODS.includes(k)), "job goods");
    Object.values(j.goods).forEach((q) => require3(integer5(q), "job quantity"));
    if (j.kind !== "husbandry") {
      const output = RECIPES[j.kind].output, first = Object.keys(output)[0], batches = j.goods[first] / output[first];
      require3(integer5(batches, 1, 20) && shape2(j.goods, Object.keys(output)) && Object.entries(output).every(([k, q]) => j.goods[k] === q * batches), "recipe output");
    } else require3(shape2(j.goods, ["milk", "manure"]) && j.goods.milk === e.animals.goats * 2 + e.animals.cattle && j.goods.manure === Math.ceil(Object.values(e.animals).reduce((a, b) => a + b, 0) / 2), "herd output");
  }
  require3(e.jobs.filter((j) => j.kind === "husbandry").length === (e.husbandryDue ? 1 : 0) && (!e.husbandryDue || e.jobs.some((j) => j.kind === "husbandry" && j.due === e.husbandryDue)), "husbandry timer");
  require3(Array.isArray(e.boats) && e.boats.length === 2, "fleet");
  for (const [i, b] of e.boats.entries()) {
    record3(b, "id mode capacity mission");
    require3(b.id === ["riverboat", "coaster"][i] && b.mode === ["river", "coast"][i] && b.capacity === [40, 80][i], "boat identity");
    require3(b.mission === null || e.voyages.some((v) => v.id === b.mission && v.boat === b.id), "boat reservation");
  }
  for (const v of e.voyages) {
    record3(v, "id boat kind commodity quantity direction leg node due status payment delivered");
    const b = e.boats.find((b2) => b2.id === v.boat);
    require3(b && allowedMode(w, b.mode) && b.mission === v.id && integer5(v.id, 0, e.nextId - 1) && !ids.has(v.id), "voyage id/boat");
    ids.add(v.id);
    require3(["fish", "sail"].includes(v.kind) && GOODS.includes(v.commodity) && integer5(v.quantity, 1, b.capacity) && integer5(v.leg, 0, v.kind === "fish" ? 0 : deliveryLeg(v) * 2 - 1), "cargo/leg");
    require3(["moving", "held"].includes(v.status) && integer5(v.due, 0, w.day + 4), "voyage due");
    require3(v.node === voyageNode(v), "voyage node");
    require3(typeof v.delivered === "boolean" && v.delivered === v.leg >= deliveryLeg(v), "arrival state");
    require3(v.kind === "fish" ? v.direction === "catch" && v.commodity === "fish" && v.payment === 0 : ["buy", "sell"].includes(v.direction) && v.payment === (v.delivered ? 0 : PRICES2[v.commodity] * v.quantity), "sale escrow");
  }
  require3(e.cash.home + e.cash.river + e.cash.coast + e.cash.carriers + e.voyages.reduce((n, v) => n + v.payment, 0) === e.initialCash, "cash conservation");
  require3(integer5(e.fishRemaining, 0, 180) && integer5(e.fishCaught, 0, 180) && e.fishRemaining + e.fishCaught === 180 && e.produced.fish === e.fishCaught, "finite fishing ground");
  for (const k of GOODS) {
    const transit = e.voyages.filter((v) => !v.delivered && v.commodity === k).reduce((n, v) => n + v.quantity, 0);
    require3(e.initial[k] + e.produced[k] === Object.values(e.stores).reduce((n, s) => n + s[k], 0) + e.used[k] + e.eaten[k] + transit, "physical stock balance " + k);
  }
  require3(e.meals === Object.values(e.eaten).reduce((a, b) => a + b, 0), "meal consumption");
  require3(Array.isArray(e.plots) && e.plots.length === 5, "plots");
  for (const [i, p] of e.plots.entries()) {
    record3(p, "id crop stage sown due tended lastYear");
    require3(p.id === i && p.crop === Object.keys(CROPS2)[i] && ["fallow", "growing"].includes(p.stage) && typeof p.tended === "boolean", "plot identity");
    require3(integer5(p.sown, 0, w.day) && integer5(p.due) && integer5(p.lastYear, -1, Math.floor(w.day / 360)), "plot date");
    require3(p.lastYear === -1 ? p.sown === 0 && p.due === 0 && p.stage === "fallow" : p.due === plotDue(p.sown, p.crop) && CROPS2[p.crop].sowing.some(([lo, hi]) => p.sown % 360 >= lo && p.sown % 360 <= hi) && p.lastYear === Math.floor(p.sown / 360), "crop timing");
  }
  for (const k of ["animals", "initialAnimals", "slaughtered"]) {
    record3(e[k], "sheep goats pigs cattle");
    Object.values(e[k]).forEach((q) => require3(integer5(q, 0, 20), "animals"));
  }
  for (const [k, q] of Object.entries({ sheep: 8, goats: 4, pigs: 3, cattle: 2 })) require3(e.initialAnimals[k] === q && e.animals[k] + e.slaughtered[k] === q, "animal conservation");
  if (e.ration !== null) {
    record3(e.ration, "commodity quantity");
    require3(FOODS.has(e.ration.commodity) && integer5(e.ration.quantity, 1, 100), "ration");
  }
  return true;
}

// src/sim.js
function validateChronicleOptions(o) {
  if (Object.hasOwn(o, "chronicleRevision") && (o.chronicleRevision !== CHRONICLE_REVISION || o.rules !== "living" || o.contractRevision !== "contracts-v1")) throw new Error("The local chronicle requires Living rules and Contracts v1");
}
var ROOT_COMMODITIES = ["grain", "timber", "stone", "iron", "ore", "tools"];
var stock = (w, key) => ROOT_COMMODITIES.includes(key) ? w[key] : w.inventory[key];
var addStock = (w, key, q) => {
  if (ROOT_COMMODITIES.includes(key)) w[key] += q;
  else w.inventory[key] += q;
};
var role2 = (w, key) => roleTable(w).get(key);
var int5 = (n, min = 0, max2 = 1e9) => Number.isSafeInteger(n) && n >= min && n <= max2;
var fail9 = (code, message) => ({ ok: false, code, message });
var ERRANDS = Object.freeze(["realm.people", "realm.rome", "society.negotiate", "diplomacy", "festival"]);
var MAX_ERRANDS = 6;
var ERRAND_TITLES = { "realm.people": ["Envoys set out", "Mounted envoys ride for the border with the town\u2019s words."], "realm.rome": ["A legate leaves for Rome", "He carries the council\u2019s letter to the town\u2019s friends in the city."], "society.negotiate": ["A delegation sets out", "Two councillors ride to the neighbouring town with the draft of an agreement."], diplomacy: ["A delegation sets out", "Councillors ride to the neighbouring town."], festival: ["A festival is proclaimed", "Heralds cry the day in the forum; victims are bought and the tables hired."] };
function schedule(w, day, phase, type, data = {}, priority = 0) {
  pushEvent(w.queue, { day, phase, priority, seq: w.nextSeq++, type, data });
}
function report2(w, category, title2, text4, severity = "info", provenance) {
  w.events.unshift({ id: w.nextEvent++, day: w.day, category, severity, title: title2, text: text4, ...provenance === void 0 ? {} : { provenance: structuredClone(provenance) } });
  if (w.events.length > 150) w.events.length = 150;
}
function adjacent(w, t) {
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => w.map.tiles[(t.y + dy) * w.map.width + t.x + dx]).filter((n) => n && Math.abs(n.x - t.x) + Math.abs(n.y - t.y) === 1);
}
var complete2 = (w, type) => {
  const roles = roleTable(w);
  let n = 0;
  for (const { building: b } of builtTiles(w)) if (b.progress === 100 && (b.condition ?? 100) >= 25 && roles.get(b.type) === type) n++;
  return n;
};
var constructionReservations = /* @__PURE__ */ new WeakMap();
function refresh(w) {
  w.population = w.cohorts.reduce((n, c3) => n + c3.count, 0);
  w.housing = w.settlement ? housingCapacity(w) : complete2(w, "housing") * 28;
  syncLiving(w);
  w.baseLabor = w.living ? livingLabor(w) : Math.floor(w.population * 55 / 100);
  let sites = 0;
  for (const t of builtTiles(w)) if (t.building.progress < 100) sites++;
  const builders = sites * 6;
  w.labor = Math.max(0, w.baseLabor - builders - w.activeLevy - civicDutyLabor(w) - comitiaLabor(w) - realmLabor(w) - (w.festivalUntil > w.day ? 12 : 0) + (w.society?.dailyLaborDelta ?? 0));
  if (newContracts(w)) w.labor = Math.min(constructionAllocation(w).remaining, constructionReservations.get(w) ?? Infinity);
}
var ESTATE_NAMES = Object.freeze(["Aelianus", "Fabianus", "Junianus", "Valerianus", "Terentianus", "Caecilianus", "Cornelianus", "Sempronianus", "Claudianus", "Licinianus", "Mucianus", "Popillianus", "Atilianus", "Manlianus", "Sulpicianus", "Hostilianus", "Furianus", "Marcianus", "Postumianus", "Servilianus"]);
function makeMap(w) {
  const tiles = [];
  for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) {
    const riverX = 22 + Math.floor(y % 14 / 5) - (y > 17 ? 1 : 0);
    let terrain = x >= riverX && x <= riverX + 1 ? "water" : x < 3 || y < 3 || x === 27 || y === 27 ? "forest" : "grass";
    if (x >= 4 && x <= 7 && y >= 4 && y <= 8) terrain = "hill";
    if (x >= 3 && x <= 8 && y >= 15 && y <= 25) terrain = "field";
    const owner = terrain === "field" || x >= 8 && x <= 18 && y >= 7 && y <= 19 && (x + y) % 3 === 0 ? "private" : "public";
    const road = terrain !== "water" && (y === 13 && x >= 5 && x <= 21 || x === 13 && y >= 6 && y <= 23 || y === 17 && x >= 8 && x <= 19);
    tiles.push({ id: y * 28 + x, x, y, terrain, owner, road, building: null, fertility: 75 + roll(w, "soil", y * 28 + x, 25) });
  }
  w.map = { width: 28, height: 28, tiles };
  const put2 = (x, y, type, owner = "public") => {
    const t = tiles[y * 28 + x];
    t.owner = owner;
    t.terrain = type === "farm" ? "field" : "grass";
    t.building = { type, progress: 100, level: 1, condition: 100 };
  };
  put2(12, 13, "forum");
  put2(14, 10, "temple", "sacred");
  put2(10, 14, "granary");
  put2(12, 16, "market");
  put2(14, 14, "well");
  for (const [x, y] of [[9, 10], [10, 9], [12, 9], [15, 9], [16, 10], [10, 12], [15, 12], [17, 12], [9, 15], [11, 15], [15, 15], [17, 15], [9, 18], [11, 18], [14, 18], [16, 18], [12, 20], [14, 20]]) put2(x, y, "housing", "private");
  for (let i = 0; i < 6; i++) put2(4 + i % 2 * 3, 16 + Math.floor(i / 2) * 4, "farm", "private");
  for (let i = 0; i < 20; i++) {
    const t = tiles.filter((t2) => t2.terrain === "field")[i];
    t.estateId = i;
  }
  for (const [x, y] of [[11, 11], [12, 11], [11, 12], [12, 12], [14, 11], [16, 13], [18, 13], [19, 13]]) {
    const t = tiles[y * 28 + x];
    if (!t.building) {
      t.owner = "public";
      t.terrain = "grass";
    }
  }
}
function createWorld(seed = 240, options = {}) {
  if (!int5(seed, 0, 4294967295) || !options || typeof options !== "object" || Array.isArray(options)) throw new Error("Invalid scenario seed/options");
  if (Object.keys(options).some((k) => !["historyMode", "climate", "scenario", "content", "rules", "evidenceProfile", "contractRevision", "populationRevision", "governanceRevision", "economyRevision", "chronicleRevision", "hazardRevision", "settlementRevision", "difficulty", "information", "founding", "era"].includes(k))) throw new Error("Unknown scenario option");
  validateContractRevision(options);
  validateSettlementOptions(options);
  validateFounding(options);
  validatePopulationOptions(options);
  validateGovernanceOptions(options);
  validateNativeEconomyOptions(options);
  const content = settlementLevel({ options }) ? settlementContent(options.content ?? DEFAULT_CONTENT, settlementLevel({ options })) : options.content ?? DEFAULT_CONTENT;
  validateContent(content);
  const scenario = options.scenario ?? "colony", definition = content.scenarios[scenario];
  if (!definition) throw new Error("Unknown scenario");
  const historyMode = options.historyMode ?? "grounded", climate = options.climate ?? definition.climate;
  if (Object.hasOwn(options, "era") && !(int5(options.era, 1) && eraOf(options))) throw new Error("Unknown era");
  if (!["grounded", "chronology", "counterfactual"].includes(historyMode) || !["normal", "dry", "wet"].includes(climate)) throw new Error("Unknown scenario mode");
  if (options.rules !== void 0 && options.rules !== LIVING_RULES) throw new Error("Unknown rules profile");
  const w = {
    version: VERSION,
    contentHash: content.hash,
    content: deepFreeze2(structuredClone(content)),
    inventory: Object.fromEntries(Object.entries(content.commodities).filter(([k]) => !ROOT_COMMODITIES.includes(k)).map(([k, d]) => [k, d.initial])),
    seed,
    startYearBCE: eraOf(options)?.start ?? definition.startYearBCE,
    options: { historyMode, climate, scenario, ...options.era ? { era: options.era } : {} },
    day: 0,
    treasury: 3200,
    grain: 4800,
    timber: 240,
    stone: 200,
    iron: 28,
    ore: 0,
    tools: 40,
    price: 100,
    population: 480,
    housing: 504,
    labor: 264,
    baseLabor: 264,
    weather: "fair",
    harvestForecast: 100,
    taxRate: 5,
    ration: false,
    conserve: false,
    historyMode,
    health: 90,
    activeLevy: 0,
    levyDue: 0,
    festivalUntil: 0,
    lastFestival: -360,
    climateMemory: 0,
    disruptionUntil: 0,
    authority: { construct: true, spend: true, tax: true, trade: true, ritual: true, levy: true },
    cohorts: [
      { id: 0, name: "Smallholders", status: "citizen laborers", count: 250, wealth: 600, debt: 0, food: 100, health: 90, inventory: 0 },
      { id: 1, name: "Tenant farmers", status: "Latin tenants", count: 150, wealth: 1500, debt: 100, food: 100, health: 90, inventory: 0 },
      { id: 2, name: "Freed artisans", status: "freed persons", count: 50, wealth: 1600, debt: 0, food: 100, health: 92, inventory: 0 },
      { id: 3, name: "Landed families", status: "propertied citizens", count: 30, wealth: 18e3, debt: 0, food: 100, health: 95, inventory: 0 }
    ],
    estates: [],
    neighbors: [],
    routes: [],
    shipments: [],
    factions: [{ id: "people", name: "Common households", support: 65 }, { id: "landowners", name: "Landed council", support: 65 }, { id: "priests", name: "Civic priesthood", support: 70 }],
    herds: [{ id: 0, species: "cattle", count: 24, pasture: 100, owner: "private" }, { id: 1, species: "sheep", count: 60, pasture: 100, owner: "private" }],
    pasture: 100,
    petitionHistory: {},
    privateReviews: 0,
    deposits: { stone: 2800, iron: 1200, timber: 2200 },
    events: [],
    decisions: [],
    journal: [],
    queue: [],
    nextSeq: 0,
    nextEvent: 0,
    nextShipment: 0,
    nextDecision: 0,
    stats: { harvest: 0, lastHarvest: 0, consumed: 0, produced: 0, imported: 0, losses: 0, regionalProduced: 0, regionalConsumed: 0, grainExported: 0, initialGrain: 62800, privateBuildings: 0, publicBuildings: 0, levied: 0, constructionLabor: 0, grainLedger: { initial: 4800, harvest: 0, imports: 0, releases: 0, rations: 0, festivals: 0, aid: 0, losses: 0 }, resourceProduced: { stone: 0, timber: 0, iron: 0, tools: 0 }, harvestHistory: [], priceHistory: [], populationHistory: [], taxCollected: 0, tradePaid: 0, householdImports: 0, maintenancePaid: 0, privateMaterialSales: 0, hazards: 0, wool: 0, meat: 0 }
  };
  for (let i = 0; i < 20; i++) w.estates.push({ id: i, name: "Fundus " + ESTATE_NAMES[i], area: 8 + i % 5, labor: 8 + i % 3, grain: 700, owner: i % 4, soil: 80 + roll(w, "estate", i, 21), seed: 20 });
  ["Ficulea", "Nomentum", "Tibur", "Ostia"].forEach((name, i) => {
    w.neighbors.push({ id: i, name, population: 800 + i * 230, grain: 8e3 + i * 2e3, trust: 55, price: 95 + i * 9, distance: 12 + i * 9, wealth: 5e3, memories: [] });
    w.routes.push({ id: i, from: i, to: "city", type: "road", open: true, travelDays: 6 + i * 3, capacity: 500 + i * 100, condition: 100, closedUntil: 0 });
    w.routes.push({ id: i + 4, from: i, to: "city", type: "river", open: true, travelDays: 4 + i * 2, capacity: 1800 - i * 150, condition: 100, closedUntil: 0 });
  });
  w.routes.sort((a, b) => a.id - b.id);
  const { inventory: inventory2, parcels: parcels2, routes, levy: levy2, mapSize, atlasId, ...initial } = definition.initial;
  Object.assign(w, initial);
  Object.assign(w.inventory, inventory2 ?? {});
  if (Object.hasOwn(options, "founding")) {
    w.options.founding = { ...options.founding };
    applyFounding(w, options.founding);
  }
  w.stats.grainLedger.initial = w.grain;
  w.stats.initialGrain = 58e3 + w.grain;
  w.stats.commodityProduced = {};
  w.authority = Object.fromEntries(Object.keys(w.authority).map((k) => [k, content.offices[definition.office].capabilities.includes(k)]));
  if (atlasId === "ostia-castrum") {
    w.geography = { atlasId, placeId: "ostia" };
    ["Laurentum", "Lavinium", "Fregenae", "Roma"].forEach((name, i) => w.neighbors[i].name = name);
    for (const r of w.routes) r.type = r.id === 7 ? "river" : "road";
    makeOstiaMap(w);
  } else if (atlasId) {
    w.geography = { atlasId, placeId: placeOfAtlas(atlasId) };
    makeFrontierMap(w, atlasId);
  } else makeMap(w);
  if (mapSize > 64) enlargeMap(w, atlasId, mapSize);
  for (const p of parcels2 ?? []) {
    const t = w.map.tiles[p.tile];
    Object.assign(t, { terrain: p.terrain, owner: p.owner, road: p.road, building: p.building ? { type: p.building, progress: 100, level: 1, condition: 100 } : null });
  }
  for (const r of routes ?? []) Object.assign(w.routes[r.id], r);
  nameFrontierNeighbors(w);
  if (levy2) {
    w.activeLevy = levy2.workers;
    schedule(w, levy2.days, 0, "returnLevy");
  }
  w.society = createSociety(w, definition);
  initializeProvince(w);
  w.logistics = createLogistics(w);
  if (Object.hasOwn(options, "contractRevision")) w.options.contractRevision = options.contractRevision;
  if (Object.hasOwn(options, "populationRevision")) w.options.populationRevision = options.populationRevision;
  if (Object.hasOwn(options, "governanceRevision")) w.options.governanceRevision = options.governanceRevision;
  initializeLegalPopulation(w);
  initializeGovernance(w);
  if (Object.hasOwn(options, "evidenceProfile")) w.options.evidenceProfile = options.evidenceProfile;
  if (options.rules === LIVING_RULES) w.options.rules = LIVING_RULES;
  if (Object.hasOwn(options, "chronicleRevision")) w.options.chronicleRevision = options.chronicleRevision;
  validateChronicleOptions(w.options);
  evidenceProfileOf(w);
  initializeStapleWork(w, w.logistics.crops);
  if (options.rules === LIVING_RULES) {
    refresh(w);
    w.living = createLiving(w);
  }
  if (Object.hasOwn(options, "hazardRevision")) {
    if (options.hazardRevision !== HAZARD_REVISION) throw new Error("Unknown hazard revision");
    w.options.hazardRevision = options.hazardRevision;
  }
  createFires(w);
  refresh(w);
  schedule(w, 1, 1, "weather");
  schedule(w, 30, 4, "month");
  schedule(w, w.options.rules === LIVING_RULES ? 120 : 240, 2, "harvest");
  schedule(w, firstGovernanceDemandDay(w), 0, "boundary");
  schedule(w, 90, 5, "hazard");
  if (scenario === SICILY_ID) report2(w, "administration", "Agyrium\u2019s grain delegation", "Preserve private holdings, fund civic obligations and carry grain to the Syracuse depot.");
  else report2(w, "administration", "A colony in your care", "Build on public land, watch the harvest, and keep grain within reach of every household.");
  if (options.populationRevision) report2(w, "population", "Legal population register opened", "Free foreigners, enslaved people and freed men and women now appear in Households & food access. Status, citizenship and wealth are tracked separately; status limits contracts and office.");
  if (Object.hasOwn(options, "economyRevision")) w.options.economyRevision = options.economyRevision;
  initializeEconomy(w);
  if (Object.hasOwn(options, "settlementRevision")) w.options.settlementRevision = options.settlementRevision;
  for (const k of ["difficulty", "information"]) if (Object.hasOwn(options, k)) w.options[k] = options[k];
  initializeSettlement(w);
  return w;
}
function validateNativeEconomyOptions(options) {
  validateEconomyOptions(options);
  if (Object.hasOwn(options, "economyRevision") && options.contractRevision !== "contracts-v1") throw new Error("The frontier economy requires Contracts v1");
}
var stateHash = (w) => canonicalHash(w);
var societyContext = (w) => ({ report: (...args) => report2(w, ...args), schedule: (...args) => schedule(w, ...args), refresh: () => refresh(w), releaseGrain: (q) => release(w, q, "rations"), visitorTrade: (neighbor, quantity, buyer) => visitorTrade(w, neighbor, quantity, buyer) });
function dailySociety(w) {
  const s = w.society, r = s.religion, day = w.day;
  const changed = w.cohorts.some((c3, i) => ["count", "wealth", "debt", "inventory", "food", "health"].some((k) => c3[k] !== s.aggregate[i][k]));
  const due = changed || day % 120 === 0 || s.offices.some((o) => o.nextElection <= day) || s.tenures.some((t) => t.tenant && t.nextRent <= day) || s.loans.some((l) => l.status === "active" && l.nextDue <= day) || s.enquiries.some((e) => e.due <= day) || r.visitors.some((v) => v.depart <= day) || r.workUntil === day || r.calendar.some((e) => e.enabled && e.day === (day - 1) % 360 + 1 && e.lastYear !== Math.floor((day - 1) / 360)) || s.relations.some((rel) => rel.trust !== w.neighbors[rel.neighbor].trust);
  if (due) {
    advanceSociety(w, societyContext(w));
    syncProducts(w);
  } else s.lastDay = day;
}
var SOCIETY_FIELDS = { platform: "candidate policy", patronage: "candidate faction amount", split: "group count name", merge: "from into", landSale: "estate buyer offer", purchaseLand: "tile offer", lease: "estate tenant rent days", credit: "lender borrower amount interest estate", repay: "loan amount", resolveDispute: "dispute choice", charity: "source group quantity", ritual: "network source", calendar: "network enabled source", enquire: "neighbor source subject", negotiate: "neighbor policy amount" };
function societySyntax(c3) {
  if (!c3 || typeof c3 !== "object" || Array.isArray(c3) || ![Object.prototype, null].includes(Object.getPrototypeOf(c3)) || Reflect.ownKeys(c3).some((k) => typeof k !== "string")) return false;
  const ds = Object.getOwnPropertyDescriptors(c3);
  if (Object.values(ds).some((d) => !d.enumerable || d.get || d.set)) return false;
  const suffix = c3.type?.slice(8);
  if (!Object.hasOwn(SOCIETY_FIELDS, suffix)) return false;
  const fields2 = SOCIETY_FIELDS[suffix];
  const keys = fields2.split(" ");
  if (Object.keys(c3).length !== keys.length + 1 || !keys.every((k) => Object.hasOwn(c3, k))) return false;
  const numeric = /* @__PURE__ */ new Set(["amount", "count", "estate", "offer", "tile", "rent", "days", "interest", "quantity", "neighbor"]);
  return keys.every((k) => numeric.has(k) ? int5(c3[k], k === "interest" || k === "neighbor" || k === "estate" || k === "tile" ? 0 : 1) : k === "enabled" ? typeof c3[k] === "boolean" : typeof c3[k] === "string" && c3[k].length > 0 && c3[k].length <= 80);
}
function shape3(cmd) {
  if (!cmd || typeof cmd !== "object" || Array.isArray(cmd) || !Object.hasOwn(COMMAND_FIELDS, cmd.type)) return false;
  const fields2 = COMMAND_FIELDS[cmd.type];
  return Object.keys(cmd).length === fields2.length + 1 && fields2.every((k) => Object.hasOwn(cmd, k)) && Object.keys(cmd).every((k) => k === "type" || fields2.includes(k));
}
function safeCommandType(c3) {
  if (!c3 || typeof c3 !== "object" || Array.isArray(c3) || ![Object.prototype, null].includes(Object.getPrototypeOf(c3)) || Object.getOwnPropertySymbols(c3).length) return null;
  const ds = Object.getOwnPropertyDescriptors(c3);
  if (Object.values(ds).some((d) => d.get || d.set || !d.enumerable)) return null;
  return typeof ds.type?.value === "string" ? ds.type.value : null;
}
function syntax(c3, w) {
  const type = safeCommandType(c3);
  if (type === null) return false;
  if (type.startsWith("economy.")) return Boolean(w.options.economyRevision) && economySyntax(c3);
  if (type === "fire.fight") return hasSpatialFire(w) && Object.keys(c3).length === 2 && int5(c3.tile, 0, w.map.tiles.length - 1);
  if (type === "construction.cancel") return Object.keys(c3).length === 2 && int5(c3.tile, 0, w.map.tiles.length - 1);
  if (type === "construction.set") return newContracts(w) && Object.keys(c3).length === 4 && ["tile", "priority", "crew"].every((k) => Object.hasOwn(c3, k)) && int5(c3.tile, 0, w.map.tiles.length - 1) && int5(c3.priority, 0, 10) && int5(c3.crew, 0, 24);
  if (type.startsWith("governance.")) return republicanGovernance(w) && governanceSyntax(c3);
  if (type.startsWith("logistics.")) return logisticsSyntax(c3, w);
  if (type.startsWith("settlement.") || type.startsWith("realm.")) return settlementSyntax(c3, w);
  if (type.startsWith("society.")) return societySyntax(c3);
  if (type === "errand") return settlementLevel(w) >= 6 && Object.keys(c3).length === 2 && ERRANDS.includes(safeCommandType(c3.command)) && syntax(c3.command, w);
  if (!shape3(c3)) return false;
  switch (c3.type) {
    case "build":
      return typeof c3.building === "string" && Object.hasOwn(getBuildings(w), c3.building) && getBuildings(w)[c3.building].placeable && int5(c3.tile, 0, (w?.map?.tiles.length ?? 784) - 1);
    case "purchase":
      return int5(c3.tile, 0, (w?.map?.tiles.length ?? 784) - 1);
    case "tax":
      return int5(c3.rate, 0, 20);
    case "ration":
    case "conserve":
      return typeof c3.enabled === "boolean";
    case "import":
      return int5(c3.neighbor, 0, 3) && int5(c3.quantity, 1, 1e4);
    case "release":
      return int5(c3.quantity, 1);
    case "levy":
      return typeof c3.accept === "boolean";
    case "diplomacy":
      return int5(c3.neighbor, 0, 3) && ["gift", "road", "aid"].includes(c3.action);
    case "decide":
      return (typeof c3.id === "string" || int5(c3.id)) && typeof c3.choice === "string";
    case "festival":
      return true;
    default:
      return false;
  }
}
var benefaction = (w) => Boolean(w.settlement && w.society && !(w.authority.construct && w.authority.spend));
var family = (w) => w.society.groups.find((g) => g.id === w.society.actors.find((a) => a.id === w.society.player).group);
var benefactionCost = (d) => d.cost + MATERIAL_PRICE * (d.timber + d.stone);
var MATERIAL_PRICE = 2;
var BENEFACTION_CREDIT = 3;
function crossing(w, t) {
  const { tiles, width, height } = w.map, at2 = (x, y) => x >= 0 && y >= 0 && x < width && y < height ? tiles[y * width + x] : null;
  return [[1, 0], [0, 1]].some(([dx, dy]) => {
    let run = 1, ends = 0;
    for (const s of [1, -1]) for (let k = 1; ; k++) {
      const o = at2(t.x + dx * s * k, t.y + dy * s * k);
      if (o?.terrain === "water") {
        if (++run > 3) return false;
      } else {
        if (o) ends++;
        break;
      }
    }
    return ends === 2;
  });
}
function buildIssue(w, c3) {
  const d = getBuildings(w)[c3.building], t = w.map.tiles[c3.tile];
  const own = benefaction(w);
  if (!own && (!w.authority.construct || !w.authority.spend)) return fail9("AUTHORITY", "Your office cannot commission public works.");
  if (!d?.placeable || !int5(d.days, 1, 1e3) || !Object.hasOwn(getBuildings(w), c3.building) || !int5(c3.tile, 0, (w?.map?.tiles.length ?? 784) - 1) || !t) return fail9("BUILDING", "Choose a valid public work and parcel.");
  if (t.owner !== "public") return fail9("OWNERSHIP", t.owner === "sacred" ? "Sacred ground cannot be appropriated." : "Purchase private land before building.");
  if (d.role === "bridge") {
    if (t.terrain !== "water" || t.building || t.road || !crossing(w, t)) return fail9("TERRAIN", "A bridge spans open water no more than three parcels across, from bank to bank.");
  } else if (t.terrain === "water" || t.building || d.role === "road" && t.road) return fail9("OCCUPIED", "This parcel is water, occupied, or already has a road.");
  if (["quarry", "mine"].includes(d.role) && t.terrain !== "hill") return fail9("TERRAIN", "Extraction works require a hill parcel.");
  if (d.role === "forester" && t.terrain !== "forest" && !adjacent(w, t).some((n) => n.terrain === "forest")) return fail9("TERRAIN", "Woodcutters need woodland.");
  if (d.role === "landing" && !adjacent(w, t).some((n) => n.terrain === "water")) return fail9("TERRAIN", "A landing needs an adjacent river parcel.");
  if (d.terrain && t.terrain !== d.terrain || d.adjacentTerrain && !adjacent(w, t).some((n) => n.terrain === d.adjacentTerrain)) return fail9("TERRAIN", "This work requires its declared terrain.");
  {
    const era2 = settlementBuildIssue(w, d, t);
    if (era2) return fail9(era2.code, era2.message);
  }
  for (const [key, q] of Object.entries(d.materials ?? {})) if (stock(w, key) < q + (key === "timber" ? d.timber : key === "stone" ? d.stone : 0)) return fail9("RESOURCES", "Additional commodity stores cannot cover this work.");
  if (own && family(w).wealth < benefactionCost(d)) return fail9("FUNDS", `Out of office you build at your own cost: ${benefactionCost(d)} coins from the family purse, materials bought from the town.`);
  if (!own && w.treasury < d.cost || w.timber < d.timber || w.stone < d.stone) return fail9("RESOURCES", own ? "The town\u2019s yards do not hold the timber and stone to sell you." : "The treasury or material stores cannot cover this work.");
  if (w.labor < 12) return fail9("LABOR", "Not enough available labor for another work crew.");
  return null;
}
function validate(w, c3) {
  const type = safeCommandType(c3);
  if (type === null) return fail9("MALFORMED", "Commands must be plain data records.");
  if (type.startsWith("economy.")) {
    if (!economySyntax(c3)) return fail9("MALFORMED", "Invalid frontier economy command.");
    const r = validateEconomyCommand(w, c3);
    return r.ok ? null : r;
  }
  if (type === "fire.fight") {
    if (!syntax(c3, w)) return fail9("MALFORMED", "Choose a burning parcel.");
    const issue = fightIssue(w, c3);
    return issue ? fail9("FIRE", issue) : null;
  }
  if (type.startsWith("governance.")) {
    const r = validateGovernanceCommand(w, c3);
    return r.ok ? null : r;
  }
  if (type.startsWith("logistics.")) {
    const r = validateLogisticsCommand(w, c3);
    return r.ok ? null : r;
  }
  if (type.startsWith("settlement.") || type.startsWith("realm.")) return settlementIssue(w, c3);
  if (type.startsWith("society.")) {
    const r = validateSocietyCommand(w, c3);
    return r.ok ? null : r;
  }
  if (type === "errand") {
    if (!syntax(c3, w)) return fail9("MALFORMED", "Only envoys, heralds and messengers carry an errand.");
    const sent = w.queue.filter((e) => e.type === "errand");
    if (sent.length >= MAX_ERRANDS) return fail9("ERRANDS", `${MAX_ERRANDS} messengers are already on the road.`);
    if (sent.some((e) => canonicalHash(e.data.command) === canonicalHash(c3.command))) return fail9("ERRANDS", "A messenger is already on the road with that errand.");
    return validate(w, c3.command);
  }
  if (!syntax(c3, w)) return fail9("MALFORMED", "The command contains an invalid value, is incomplete, or has unexpected fields.");
  switch (c3.type) {
    case "construction.cancel": {
      if (!w.authority.construct) return fail9("AUTHORITY", "Your current office cannot direct public works.");
      const t = w.map.tiles[c3.tile], b = t?.building;
      return !b || b.private || b.type === "annex" || t.owner !== "public" || b.progress === 100 ? fail9("PROJECT", "Choose an unfinished municipal project.") : null;
    }
    case "construction.set": {
      if (!w.authority.construct || !w.authority.spend) return fail9("AUTHORITY", "Your current office cannot direct public works.");
      const t = w.map.tiles[c3.tile], b = t?.building;
      return !b || b.private || t.owner !== "public" || b.progress === 100 ? fail9("PROJECT", "Choose an unfinished municipal project.") : null;
    }
    case "build":
      return buildIssue(w, c3);
    case "purchase": {
      const t = w.map.tiles[c3.tile];
      if (!w.authority.spend || !int5(c3.tile, 0, (w?.map?.tiles.length ?? 784) - 1) || !t || t.owner !== "private" || t.building || t.terrain === "field") return fail9("OWNERSHIP", "Only vacant private urban parcels offered for sale can be purchased.");
      return w.treasury < 120 ? fail9("FUNDS", "A private parcel costs 120 coins.") : null;
    }
    case "tax": {
      if (!w.authority.tax) return fail9("AUTHORITY", "Only the sitting magistrate sets the tax.");
      if (!int5(c3.rate, 0, 20)) return fail9("TAX", "Tax rate must be a whole number between 0 and 20.");
      const veto = colleagueVeto(w, c3.rate);
      return veto ? fail9("VETO", `${veto.name}, your colleague in office, forbids so steep a rise. Raise the assessment two points at a time, or bind his house to yours by marriage.`) : null;
    }
    case "ration":
    case "conserve":
      return !w.authority.spend ? fail9("AUTHORITY", "Your office cannot set public resource policy.") : typeof c3.enabled !== "boolean" ? fail9("MALFORMED", "This policy requires true or false.") : null;
    case "release":
      return !w.authority.spend || !int5(c3.quantity, 1) || c3.quantity > w.grain ? fail9("GRAIN", "Release a positive quantity actually held in the public granary.") : null;
    case "import": {
      if (!w.authority.trade || !w.authority.spend || !int5(c3.neighbor, 0, 3) || !int5(c3.quantity, 1, 1e4)) return fail9("TRADE", "Choose a community and positive whole grain quantity.");
      const n = w.neighbors[c3.neighbor], route2 = chooseRoute(w, c3.neighbor, c3.quantity);
      if (!route2) return fail9("CAPACITY", "No open route has enough free transport capacity. Build a landing for larger cargoes.");
      if (n.grain < c3.quantity) return fail9("STOCK", "The neighboring community does not have that grain.");
      if (w.treasury < tradeCost(n, route2, c3.quantity)) return fail9("FUNDS", "The treasury cannot cover grain and freight.");
      return null;
    }
    case "decide": {
      if (typeof c3.id !== "string" && !int5(c3.id) || typeof c3.choice !== "string") return fail9("DECISION", "Choose an existing petition and response.");
      const d = w.decisions.find((d2) => d2.id === c3.id && d2.expires > w.day);
      if (!d || !d.choices.some((x) => x.id === c3.choice)) return fail9("DECISION", "That petition or response is no longer available.");
      return decisionIssue(w, d, c3.choice);
    }
    case "levy":
      return typeof c3.accept !== "boolean" || !w.authority.levy || w.levyDue <= w.day ? fail9("LEVY", "There is no pending recruitment demand.") : levyIssue(w, c3.accept);
    case "diplomacy": {
      if (!w.authority.spend || !w.authority.trade || !int5(c3.neighbor, 0, 3) || !["gift", "road", "aid"].includes(c3.action)) return fail9("DIPLOMACY", "Choose a neighboring community and a valid diplomatic action.");
      if (c3.action === "gift" && w.treasury < 100) return fail9("FUNDS", "A delegation gift costs 100 coins.");
      if (c3.action === "road" && (w.treasury < 120 || w.timber < 8 || w.stone < 12)) return fail9("RESOURCES", "Joint road works need 120 coins, 8 timber and 12 stone.");
      if (c3.action === "aid" && newContracts(w)) return regionalAidIssue(w, c3.neighbor);
      if (c3.action === "aid" && w.grain < 200) return fail9("GRAIN", "Aid requires 200 grain from the public reserve.");
      return null;
    }
    case "festival":
      return !w.authority.ritual || !w.authority.spend || !complete2(w, "temple") || w.treasury < 100 || w.grain < 120 || w.day - w.lastFestival < 90 ? fail9("FESTIVAL", "A festival needs a functioning sanctuary, 100 coins, 120 grain and 90 days between celebrations.") : null;
    default:
      return fail9("UNAVAILABLE", "This action is not currently available.");
  }
}
function command(w, c3) {
  if (inspectionPending(w)) return fail9("inspection", "Finish the inspected day before issuing commands");
  const issue = validate(w, c3);
  if (issue) return issue;
  c3 = JSON.parse(JSON.stringify(c3));
  const r = apply2(w, c3);
  if (r.ok) w.journal.push({ day: w.day, command: c3 });
  return r;
}
function apply2(w, c3) {
  if (c3.type.startsWith("economy.")) return executeEconomyCommand(w, c3);
  if (c3.type === "fire.fight") {
    fightFire(w, c3.tile, (k) => role2(w, k), fireCtx(w));
    refresh(w);
    return { ok: true };
  }
  if (c3.type.startsWith("governance.")) return executeGovernanceCommand(w, c3, societyContext(w));
  if (c3.type.startsWith("logistics.")) return executeLogisticsCommand(w, c3);
  if (c3.type.startsWith("settlement.") || c3.type.startsWith("realm.")) {
    executeSettlementCommand(w, c3, { report: (...a) => report2(w, ...a), refresh: () => refresh(w) });
    refresh(w);
    return { ok: true };
  }
  if (c3.type.startsWith("society.")) {
    const r = executeSocietyCommand(w, c3, societyContext(w));
    if (r.ok) syncProducts(w);
    return r;
  }
  switch (c3.type) {
    case "errand": {
      const days = errandDays(w, c3.command);
      schedule(w, w.day + days, 2, "errand", { command: c3.command, sent: w.day });
      report2(w, "region", ERRAND_TITLES[c3.command.type][0], `${ERRAND_TITLES[c3.command.type][1]} The business will be done in ${days} days.`);
      break;
    }
    case "construction.cancel": {
      const t = w.map.tiles[c3.tile], d = getBuildings(w)[t.building.type], share = (100 - t.building.progress) / 100, back = (q) => Math.floor((q ?? 0) * share);
      w.treasury += back(d.cost);
      w.timber += back(d.timber);
      w.stone += back(d.stone);
      consumeCommodity(w, "timber", -back(d.timber));
      consumeCommodity(w, "stone", -back(d.stone));
      for (const [key, q] of Object.entries(d.materials ?? {})) {
        addStock(w, key, back(q));
        consumeCommodity(w, key, -back(q));
      }
      for (const o of builtTiles(w)) if (o.building.type === "annex" && o.building.of === t.id) o.building = null;
      t.building = null;
      touchBuilt(w);
      w.queue = w.queue.filter((e) => !(e.type === "construction" && e.data.tile === t.id)).sort(compareEvents);
      report2(w, "construction", d.name + " cancelled", `The unspent share returns: ${back(d.cost)} coins, ${back(d.timber)} timber and ${back(d.stone)} stone.`);
      refresh(w);
      break;
    }
    case "construction.set": {
      const b = w.map.tiles[c3.tile].building;
      b.priority = c3.priority;
      b.crew = c3.crew;
      b.funding = "municipal";
      refresh(w);
      break;
    }
    case "build": {
      const d = getBuildings(w)[c3.building], t = w.map.tiles[c3.tile];
      const own = benefaction(w);
      if (own) {
        const a = w.society.actors.find((a2) => a2.id === w.society.player);
        changeGroupWealth(w, a.group, -benefactionCost(d));
        w.treasury += benefactionCost(d) - d.cost;
        a.legitimacy = Math.min(100, a.legitimacy + BENEFACTION_CREDIT);
      } else w.treasury -= d.cost;
      w.timber -= d.timber;
      w.stone -= d.stone;
      consumeCommodity(w, "timber", d.timber);
      consumeCommodity(w, "stone", d.stone);
      for (const [key, q] of Object.entries(d.materials ?? {})) {
        addStock(w, key, -q);
        consumeCommodity(w, key, q);
      }
      t.building = { type: c3.building, progress: 0, level: 1, condition: 100, work: 0, required: d.days * 6, started: w.day, private: false };
      touchBuilt(w);
      if (newContracts(w)) Object.assign(t.building, { priority: 0, crew: 6, funding: own ? "benefaction" : "municipal" });
      placeAnnexes(w, d, t);
      schedule(w, w.day + 1, 2, "construction", { tile: t.id });
      report2(w, "construction", d.name + " commissioned", own ? `Your family pays for it: ${benefactionCost(d)} coins, pecunia sua. The town will remember the name on the inscription.` : "Materials are committed; a six-person crew begins work.");
      refresh(w);
      break;
    }
    case "purchase":
      w.treasury -= 120;
      w.cohorts[3].wealth += 120;
      w.map.tiles[c3.tile].owner = "public";
      report2(w, "administration", "Land purchased", "A negotiated sale transfers this vacant parcel to the community.");
      break;
    case "tax":
      w.taxRate = c3.rate;
      break;
    case "ration":
      w.ration = c3.enabled;
      report2(w, "economy", c3.enabled ? "Public ration opened" : "Public ration suspended", "Rations transfer real reserve grain to households at the monthly distribution.");
      break;
    case "conserve":
      w.conserve = c3.enabled;
      break;
    case "release":
      release(w, c3.quantity, "releases");
      break;
    case "festival":
      festival(w);
      break;
    case "import":
      depart(w, c3.neighbor, c3.quantity, "city");
      break;
    case "diplomacy":
      diplomacy(w, c3.neighbor, c3.action);
      break;
    case "levy":
      levy(w, c3.accept);
      break;
    case "decide": {
      const d = w.decisions.find((d2) => d2.id === c3.id);
      resolveDecision(w, d, c3.choice);
      w.decisions = w.decisions.filter((x) => x.id !== d.id);
      refresh(w);
      break;
    }
  }
  return { ok: true };
}
function errand(w, e) {
  const c3 = e.data.command, issue = validate(w, c3);
  if (issue) report2(w, "region", "An errand comes to nothing", issue.message, "significant");
  else apply2(w, c3);
}
function release(w, q, key) {
  w.grain -= q;
  w.stats.grainLedger[key] += q;
  const recipients = key === "rations" ? w.cohorts.filter((c3) => c3.wealth < c3.count * 20) : w.cohorts;
  const eligible = recipients.length ? recipients : w.cohorts, total = eligible.reduce((n, c3) => n + c3.count, 0);
  let left = q;
  for (let i = 0; i < eligible.length; i++) {
    const c3 = eligible[i], share = i === eligible.length - 1 ? left : Math.floor(q * c3.count / Math.max(1, total));
    c3.inventory += share;
    left -= share;
  }
  report2(w, "economy", "Grain reaches households", q + " units transferred from the public reserve.");
}
function festival(w) {
  w.treasury -= 100;
  w.lastFestival = w.day;
  w.festivalUntil = w.day + 3;
  release(w, 120, "festivals");
  w.factions[0].support = clamp(w.factions[0].support + 6, 0, 100);
  w.factions[2].support = clamp(w.factions[2].support + 10, 0, 100);
  for (const n of w.neighbors) n.trust = clamp(n.trust + 2, 0, 100);
  schedule(w, w.day + 3, 7, "festivalEnd");
  refresh(w);
  report2(w, "religion", "The civic feast", "Work pauses for three days. Shared food and visiting delegations strengthen civic ties; no divine favor is measured.", "significant");
}
function construction(w, e, allocation) {
  const t = w.map.tiles[e.data.tile], b = t?.building;
  if (!b || b.progress === 100) return;
  const work4 = newContracts(w) ? allocation[e.data.tile] ?? 0 : w.festivalUntil > w.day ? 0 : Math.max(1, Math.floor(6 * Math.max(0, w.baseLabor - w.activeLevy + (w.society?.dailyLaborDelta ?? 0)) / Math.max(1, w.baseLabor)));
  b.work += work4;
  w.stats.constructionLabor += work4;
  b.progress = Math.min(100, Math.floor(b.work * 100 / b.required));
  if (b.progress < 100) schedule(w, w.day + 1, 2, "construction", e.data);
  else {
    if (["road", "bridge"].includes(role2(w, b.type))) {
      t.road = true;
      t.building = null;
      touchBuilt(w);
    }
    if (!b.private) inscribe(w, b.type, role2(w, b.type), t.id);
    if (b.private) w.stats.privateBuildings++;
    else w.stats.publicBuildings++;
    report2(w, "construction", getBuildings(w)[b.type].name + " completed", "This improvement now serves the community.");
    refresh(w);
    if (role2(w, b.type) === "road") privateInvestment(w);
  }
}
function chooseRoute(w, neighbor, q) {
  if (q < 1) return null;
  const plan = regionalPlan(w, neighbor, q);
  if (!plan) return null;
  const id2 = Number(plan.edges[0].match(/^r(\d+):/)[1]);
  return { ...w.routes[id2], travelDays: plan.days, freight: plan.cost, plan };
}
var tradeCost = (n, r, q) => Math.ceil(q * n.price / 100) + (r.freight ?? Math.ceil(q * (r.type === "road" ? 18 : 8) / 100));
function visitorTrade(w, neighbor, q, buyer) {
  const estate = w.estates.find((e) => w.society.tenures.find((t) => t.estate === e.id).owner === buyer.id);
  const r = chooseRoute(w, neighbor, q);
  if (!estate || !r) return null;
  const cost = tradeCost(w.neighbors[neighbor], r, q);
  if (buyer.wealth < cost) return null;
  depart(w, neighbor, q, "market", estate);
  return { quantity: q, cost };
}
function depart(w, neighbor, q, to, recipientEstate = null) {
  const n = w.neighbors[neighbor], r = chooseRoute(w, neighbor, q), cost = tradeCost(n, r, q);
  const estate = to === "market" ? recipientEstate ?? w.estates.find((e) => e.owner === 3 && w.society.groups.find((g) => g.id === w.society.tenures.find((t) => t.estate === e.id).owner).wealth > cost + 1e3) : null;
  if (to === "market" && !estate) return false;
  if (to === "city") w.treasury -= cost;
  else changeGroupWealth(w, w.society.tenures.find((t) => t.estate === estate.id).owner, -cost);
  n.wealth += cost;
  n.grain -= q;
  w.stats.tradePaid += cost;
  const s = { id: w.nextShipment++, from: neighbor, to, quantity: q, arrival: w.day + r.travelDays, depart: w.day, route: r.id, status: "transit", commodity: "grain" };
  if (estate) s.estate = estate.id;
  w.shipments.push(s);
  launchLegacy(w, s, r.plan);
  schedule(w, s.arrival, 3, "arrival", { id: s.id });
  report2(w, "region", "Grain contracted", q + " grain leaves " + n.name + " by " + r.type + "; arrival in " + r.travelDays + " days.");
}
function arrival(w, e) {
  const s = w.shipments.find((s2) => s2.id === e.data.id);
  if (!s || s.status !== "transit") return;
  if (!stepLegacy(w, s)) {
    s.arrival = legacyNextDay(w, s);
    schedule(w, s.arrival, 3, "arrival", { id: s.id });
    return;
  }
  if (!w.logistics.legacy[String(s.id)] && w.weather === "storm" && w.routes[s.route].type === "river" && !s.delayed) {
    s.delayed = true;
    s.arrival = w.day + 5;
    schedule(w, s.arrival, 3, "arrival", { id: s.id });
    report2(w, "region", "River convoy delayed", "Storm conditions force a convoy to shelter for five days.");
    return;
  }
  s.status = "arrived";
  w.stats.imported += s.quantity;
  if (s.to === "city") {
    w.grain += s.quantity;
    w.stats.grainLedger.imports += s.quantity;
  } else w.estates[s.estate ?? 0].grain += s.quantity;
  report2(w, "region", "Convoy safely arrived", s.quantity + " grain delivered to " + (s.to === "city" ? "the public granary." : "private market stores."));
}
function weather(w) {
  const year2 = Math.floor(w.day / 360), anomaly = roll(w, "climate", year2, 61) - 30;
  w.climateMemory = clamp(Math.trunc((w.climateMemory * 2 + anomaly) / 3), -25, 25);
  const bias = w.options.climate === "dry" ? -38 : w.options.climate === "wet" ? 12 : 0;
  w.harvestForecast = clamp(100 + w.climateMemory + bias, 40, 125);
  w.weather = w.harvestForecast < 82 ? "dry" : w.harvestForecast > 112 ? "rain" : "fair";
  if (roll(w, "storm", year2, 11) === 0 && w.weather !== "dry") w.weather = "storm";
  report2(w, "agriculture", w.weather === "dry" ? "A dry growing season" : "The growing season", "Farmers estimate a " + w.harvestForecast + "% harvest. This is a regional outlook and may change.", w.weather === "dry" ? "significant" : "info");
  schedule(w, (year2 + 1) * 360 + 1, 1, "weather");
}
function harvest(w, regionalEconomy = true) {
  const { total, tax, labor } = harvestCrops(w);
  w.stats.harvestHistory.push({ day: w.day, quantity: total, forecast: w.harvestForecast, labor });
  if (w.stats.harvestHistory.length > 120) w.stats.harvestHistory.shift();
  for (const n of regionalEconomy ? w.neighbors : []) {
    const q = Math.floor(n.population * 9 * w.harvestForecast / 100);
    n.grain += q;
    w.stats.regionalProduced += q;
    n.price = clamp(180 - Math.floor(n.grain / 150), 75, 240);
  }
  report2(w, "agriculture", "Harvest gathered", total + " grain from twenty estates; " + tax + " paid into the civic reserve. Labor available: " + labor + "%.", total < 15e3 ? "significant" : "info");
  schedule(w, w.day + 360, 2, "harvest");
}
var privateStock = (w) => w.estates.reduce((a, e) => a + e.grain, 0);
function buyFood(w, c3, q, settlements) {
  if (!q) return 0;
  const keep = newContracts(w), quantities2 = allocate(q, w.estates.map((e) => keep ? Math.max(0, e.grain - e.seed) : e.grain)), sales = [];
  for (const [i, e] of w.estates.entries()) {
    const n = quantities2[i];
    e.grain -= n;
    if (n) sales.push({ owner: w.society.tenures.find((t) => t.estate === e.id).owner, n });
  }
  const bought = q, cost = Math.ceil(bought * w.price / 100);
  c3.wealth -= cost;
  if (cost) {
    const shares = allocate(cost, sales.map((s) => s.n));
    for (const [i, s] of sales.entries()) settlements.push({ owner: s.owner, cost: shares[i] });
  }
  return bought;
}
function households(w) {
  const markets2 = complete2(w, "market"), settlements = [];
  reconcileSociety(w);
  const artisan = w.society.groups.find((g) => g.cohort === 2);
  for (const e of w.estates) {
    const owner = w.society.groups.find((g) => g.id === w.society.tenures.find((t) => t.estate === e.id).owner), paid = owner === artisan ? 0 : Math.min(owner.wealth, e.labor * 2);
    if (paid) {
      changeGroupWealth(w, owner.id, -paid);
      changeGroupWealth(w, artisan.id, paid);
      w.society.ledger.fees += paid;
    }
  }
  if (newContracts(w)) {
    householdFoodMarket(w, { markets: markets2, well: complete2(w, "well"), buyFood: (g, q, s) => buyFood(w, g, q, s), report: (...a) => report2(w, ...a), context: societyContext(w) });
    return;
  }
  if (w.ration && w.grain > 0) release(w, Math.min(w.grain, w.population * 2), "rations");
  for (const c3 of [...w.cohorts].reverse()) {
    const need = c3.count * 3, wage = c3.id === 0 ? Math.floor(c3.count * (markets2 ? 204 : 180) / 100) : c3.id === 1 ? c3.count : c3.id === 2 ? c3.count * 5 : c3.count * 15;
    c3.wealth += Math.floor(wage * Math.max(50, 100 - Math.floor(w.activeLevy * 100 / Math.max(1, w.baseLabor))) / 100);
    const due = Math.floor(c3.count * w.taxRate / 20), tax = Math.min(c3.wealth, due);
    c3.wealth -= tax;
    w.treasury += tax;
    w.stats.taxCollected += tax;
    let fed = Math.min(need, c3.inventory);
    c3.inventory -= fed;
    const missing = need - fed, afford = Math.floor(c3.wealth * 100 / w.price);
    let purchase = Math.min(missing, afford, privateStock(w));
    if (purchase < missing && privateStock(w) > purchase) {
      const borrowed = Math.min(Math.ceil((missing - purchase) * w.price / 100), Math.max(0, c3.count * 8 - c3.debt));
      c3.debt += borrowed;
      c3.wealth += borrowed;
      purchase = Math.min(missing, Math.floor(c3.wealth * 100 / w.price), privateStock(w));
    }
    fed += buyFood(w, c3, purchase, settlements);
    w.stats.consumed += fed;
    const access2 = need ? Math.floor(fed * 100 / need) : 100;
    c3.food = Math.floor((c3.food + access2 * 2) / 3);
    if (c3.debt && c3.wealth > c3.count * 5) {
      const pay3 = Math.min(c3.debt, Math.floor(c3.wealth / 10));
      c3.wealth -= pay3;
      c3.debt -= pay3;
      w.cohorts[3].wealth += pay3;
    }
    if (c3.debt) c3.debt += Math.min(Math.floor(c3.debt / 100), Math.max(0, c3.count * 32 - c3.debt));
    c3.health = clamp(c3.health + (c3.food >= 85 ? 1 : -3) + (complete2(w, "well") ? 1 : -2), 10, 100);
    if (c3.food < 35 && c3.count > 5) {
      const leaving = Math.max(1, Math.floor(c3.count / 100));
      c3.count -= leaving;
      report2(w, "population", "Households leave", "Persistent hunger drives " + leaving + " residents away.", "urgent");
    }
  }
  const payments = /* @__PURE__ */ new Map();
  for (const s of settlements) payments.set(s.owner, (payments.get(s.owner) ?? 0) + s.cost);
  for (const [owner, cost] of payments) changeGroupWealth(w, owner, cost);
  w.health = Math.floor(w.cohorts.reduce((a, c3) => a + c3.health * c3.count, 0) / Math.max(1, w.population));
}
function privateInvestment(w) {
  w.privateReviews++;
  if (w.population * 100 < w.housing * 85 || w.labor < 24 || w.cohorts[3].wealth < 400) return;
  if (builtTiles(w).some((t2) => t2.building.private && t2.building.progress < 100)) return;
  const starts = builtTiles(w).filter((t2) => role2(w, t2.building.type) === "forum" && t2.building.progress === 100 && t2.building.condition >= 25).flatMap((t2) => [t2.id, ...adjacent(w, t2).map((n) => n.id)]);
  const reached = connectedRoads(w.map, starts);
  const t = w.map.tiles.find((t2) => t2.owner === "private" && t2.terrain === "grass" && !t2.building && !t2.road && hasRoadAccess(w.map, t2.id, reached));
  const d = getBuildings(w).housing;
  if (!t || !int5(d.days, 1, 1e3) || !w.authority.spend || !w.authority.trade || w.cohorts[3].wealth < d.cost || w.timber < d.timber || w.stone < d.stone || Object.entries(d.materials ?? {}).some(([k, q]) => stock(w, k) < q + (k === "timber" ? d.timber : k === "stone" ? d.stone : 0)) || d.terrain && d.terrain !== t.terrain || d.adjacentTerrain && !adjacent(w, t).some((n) => n.terrain === d.adjacentTerrain)) return;
  w.timber -= d.timber;
  w.stone -= d.stone;
  consumeCommodity(w, "timber", d.timber);
  consumeCommodity(w, "stone", d.stone);
  w.cohorts[3].wealth -= d.cost;
  w.treasury += d.cost;
  w.stats.privateMaterialSales += d.cost;
  for (const [k, q] of Object.entries(d.materials ?? {})) {
    addStock(w, k, -q);
    consumeCommodity(w, k, q);
  }
  t.building = { type: "housing", progress: 0, level: 1, condition: 100, work: 0, required: d.days * 6, started: w.day, private: true };
  touchBuilt(w);
  schedule(w, w.day + 1, 2, "construction", { tile: t.id });
  refresh(w);
  report2(w, "population", "A private courtyard takes shape", "Crowding and road access draw private investment. Municipal timber and stone must be bought.");
}
function resources(w) {
  monthlyLogistics(w, societyContext(w));
}
function maintenance(w) {
  const structures = builtTiles(w).filter((t) => t.owner !== "private" && t.building.progress === 100);
  const upkeep = 8 + structures.length * 3 + Math.floor(w.map.tiles.filter((t) => t.road).length / 8);
  const paid = w.treasury >= upkeep;
  if (paid) {
    w.treasury -= upkeep;
    w.stats.maintenancePaid += upkeep;
  }
  for (const t of builtTiles(w)) if (t.building.progress === 100) {
    const b = t.building;
    b.condition = clamp(b.condition + (t.owner === "private" ? 1 : paid ? 2 : -2), 0, 100);
  }
  for (const r of w.routes) r.condition = clamp(r.condition + (paid ? 1 : -1), 10, 100);
  if (!paid && w.day % 90 === 0) report2(w, "construction", "Maintenance deferred", "Without coin for repairs public structures and trade roads are deteriorating.", "significant");
}
function addDecision(w, kind2, title2, text4, choices, days = 90) {
  if (w.decisions.some((d2) => d2.kind === kind2) || kind2 !== "levy" && w.decisions.length >= 4 || (w.petitionHistory[kind2] ?? -1e3) > w.day - 180) return;
  const d = { id: "petition-" + w.nextDecision++, kind: kind2, title: title2, text: text4, choices, expires: w.day + days };
  w.decisions.push(d);
  w.petitionHistory[kind2] = w.day;
  schedule(w, d.expires, 6, "decisionExpire", { id: d.id });
  report2(w, "politics", title2, text4, "significant");
}
var choice = (id2, label, description) => ({ id: id2, label, description });
function expireDecision(w, id2) {
  const d = w.decisions.find((d2) => d2.id === id2);
  if (!d || d.expires > w.day) return;
  if (d.kind === "levy" && w.levyDue > 0) levy(w, false);
  else {
    w.factions[0].support = clamp(w.factions[0].support - 2, 0, 100);
    report2(w, "politics", "A petition goes unanswered", d.title + " has expired; the petitioners remember.");
    if (w.settlement?.world) expireWorldDecision(w, d, { report: (...a) => report2(w, ...a) });
  }
  w.decisions = w.decisions.filter((x) => x.id !== d.id);
}
function petitions(w) {
  for (const d of [...w.decisions]) if (d.expires <= w.day) expireDecision(w, d.id);
  if (w.cohorts[0].debt > 150) addDecision(w, "debt", "A plea from indebted households", "Laboring families report rising debts. Their grain needs and ability to pay are not the same.", [
    choice("relief", "Fund debt relief \xB7 180 coins", "Pay creditors, reduce poor households\u2019 debt by up to 180 and restore common support; landed patrons resent intervention."),
    choice("defer", "Leave contracts untouched", "No public cost; common households lose support and debts continue.")
  ]);
  if (w.harvestForecast < 85) addDecision(w, "harvest", "Farmers ask for a reserve policy", "The dry outlook threatens both local farms and neighboring reserves.", [
    choice("ration", "Open the civic ration", "Monthly grain distributions use the actual public reserve."),
    choice("watch", "Watch the stores", "Keep the reserve intact; households must continue to purchase their own grain.")
  ]);
  if (w.day - w.lastFestival >= 180 && complete2(w, "temple")) addDecision(w, "festival", "A feast for the community", "The priesthood asks for a civic gathering with shared food and visiting neighbors.", [
    choice("fund", "Fund the feast \xB7 100 coins, 120 grain", "Three days away from work, food distributed and improved regional ties."),
    choice("postpone", "Postpone this season", "Preserve resources; the priesthood loses some confidence.")
  ]);
  if (w.pasture < 60 || w.deposits.timber < 1e3) addDecision(w, "woodland", "Commons under pressure", "Woodcutters and herders are drawing down the same landscape.", [
    choice("protect", "Protect woodland and grazing", "Slower timber extraction, faster woodland and pasture recovery."),
    choice("work", "Keep existing access", "Protect current output, but do not arrest ecological depletion.")
  ]);
  if (w.population > w.housing * 95 / 100) addDecision(w, "crowding", "Room for new households", "Households are crowded. Private builders need serviced land, materials and capital.", [
    choice("credit", "Offer a building credit \xB7 120 coins", "A public grant to prospective private builders; road access remains necessary."),
    choice("wait", "Let owners invest", "No public expenditure; building remains autonomous.")
  ]);
}
function decisionIssue(w, d, c3) {
  if (d.kind === "harvest" && c3 === "ration") return validate(w, { type: "ration", enabled: true });
  if (d.kind === "woodland" && c3 === "protect") return validate(w, { type: "conserve", enabled: true });
  if (d.kind === "levy") return !w.authority.levy ? fail9("AUTHORITY", "Your office cannot decide recruitment.") : levyIssue(w, c3 === "accept");
  if (Object.hasOwn(STORY_PETITIONS, d.kind)) return storyDecisionIssue(w, d, c3);
  if (Object.hasOwn(WORLD_PETITION_CHOICES, d.kind)) return worldDecisionIssue(w, d, c3);
  if (Object.hasOwn(REALM_PETITION_CHOICES, d.kind)) return realmDecisionIssue(w, d, c3);
  if (["relief", "fund", "credit"].includes(c3) && !w.authority.spend) return fail9("AUTHORITY", "Your office cannot commit public funds.");
  if (d.kind === "debt" && c3 === "relief" && w.treasury < 180) return fail9("FUNDS", "Debt relief requires 180 coins.");
  if (d.kind === "crowding" && c3 === "credit" && w.treasury < 120) return fail9("FUNDS", "A building credit requires 120 coins.");
  if (d.kind === "festival" && c3 === "fund") return validate(w, { type: "festival" });
  if (Object.hasOwn(LIVING_PETITIONS, d.kind)) return livingDecisionIssue(w, d, c3);
  return null;
}
function resolveDecision(w, d, c3) {
  switch (d.kind) {
    case "levy":
      levy(w, c3 === "accept");
      break;
    case "debt":
      if (c3 === "relief") {
        const p = Math.min(180, w.cohorts[0].debt);
        w.treasury -= 180;
        w.cohorts[0].debt -= p;
        w.cohorts[3].wealth += p;
        w.cohorts[0].wealth += 180 - p;
        w.factions[0].support = clamp(w.factions[0].support + 8, 0, 100);
        w.factions[1].support = clamp(w.factions[1].support - 4, 0, 100);
      } else w.factions[0].support = clamp(w.factions[0].support - 5, 0, 100);
      break;
    case "festival":
      if (c3 === "fund") festival(w);
      else w.factions[2].support = clamp(w.factions[2].support - 5, 0, 100);
      break;
    case "harvest":
      if (c3 === "ration") w.ration = true;
      break;
    case "woodland":
      if (c3 === "protect") w.conserve = true;
      break;
    case "requisition":
    case "tributum":
    case "colonists":
    case "frumentum":
      resolveLivingDecision(w, d, c3, { refresh: () => refresh(w) });
      break;
    case "crowding":
      if (c3 === "credit") {
        w.treasury -= 120;
        w.cohorts[3].wealth += 120;
        privateInvestment(w);
      }
      break;
    default:
      (Object.hasOwn(REALM_PETITION_CHOICES, d.kind) ? resolveRealmDecision : Object.hasOwn(WORLD_PETITION_CHOICES, d.kind) ? resolveWorldDecision : resolveStoryDecision)(w, d, c3, { report: (...a) => report2(w, ...a), refresh: () => refresh(w) });
  }
  report2(w, "politics", "The council answers", d.title + ": " + d.choices.find((x) => x.id === c3).label + ".");
}
function diplomacy(w, id2, action) {
  const n = w.neighbors[id2];
  if (action === "aid" && newContracts(w)) {
    dispatchRegionalAid(w, id2);
    report2(w, "region", "Aid dispatched to " + n.name, "Two hundred grain leaves the civic reserve as paid regional cargo. The recipient receives grain and diplomatic credit only on actual arrival.");
    return;
  }
  if (action === "gift") {
    w.treasury -= 100;
    n.wealth += 100;
    n.trust = clamp(n.trust + 10, 0, 100);
  }
  if (action === "aid") {
    w.grain -= 200;
    w.stats.grainLedger.aid += 200;
    n.grain += 200;
    n.trust = clamp(n.trust + 15, 0, 100);
  }
  if (action === "road") {
    w.treasury -= 120;
    w.timber -= 8;
    w.stone -= 12;
    consumeCommodity(w, "timber", 8);
    consumeCommodity(w, "stone", 12);
    const r = w.routes[id2];
    r.capacity += 250;
    r.travelDays = Math.max(2, r.travelDays - 1);
    r.condition = 100;
    n.trust = clamp(n.trust + 5, 0, 100);
  }
  n.memories.push({ day: w.day, action });
  if (n.memories.length > 20) n.memories.shift();
  report2(w, "region", "An agreement with " + n.name, action === "road" ? "Joint repair increases road capacity and shortens freight journeys." : action === "aid" ? "Two hundred grain leaves the civic reserve to assist a real neighboring community." : "A delegation brings a gift and improves trust.");
}
function levyIssue(w, accept) {
  const governanceIssue = governanceLevyIssue(w, accept);
  if (governanceIssue) return governanceIssue;
  if (accept && w.grain < 200) return fail9("GRAIN", "Recruitment requires 200 grain to supply departing men.");
  if (!accept && w.treasury < 200) return fail9("FUNDS", "Refusing recruitment requires a 200-coin negotiated contribution.");
  return null;
}
function levy(w, accept) {
  if (accept && republicanGovernance(w)) departDilectus(w, societyContext(w));
  else if (accept) {
    const works = worksCount(w, (k) => role2(w, k));
    let men2 = Math.floor(w.baseLabor / 5 * (w.logistics?.strategic.militaryDemandBp ?? 1e4) / 1e4);
    if (works.barracks) men2 = Math.floor(men2 * levyShareBp(works) / 1e4);
    w.activeLevy = Math.min(w.baseLabor, Math.max(12, men2));
    w.stats.levied += w.activeLevy;
    w.grain -= 200;
    w.stats.grainLedger.aid += 200;
    w.stats.grainExported += 200;
    schedule(w, w.day + 180, 0, "returnLevy");
    report2(w, "politics", "Men called away", w.activeLevy + " workers leave for 180 days with 200 grain. Harvest and construction must share the remaining labor.", "urgent");
  } else {
    const contribution = Math.min(w.treasury, 200);
    w.treasury -= contribution;
    w.factions[1].support = clamp(w.factions[1].support - 12, 0, 100);
    w.routes[0].closedUntil = Math.max(w.routes[0].closedUntil, w.day + 120);
    for (const n of w.neighbors) n.trust = clamp(n.trust - 5, 0, 100);
    report2(w, "politics", "A costly exemption", "The town pays a contribution and loses standing; road access remains restricted.", "significant");
  }
  w.levyDue = 0;
  w.decisions = w.decisions.filter((d) => d.kind !== "levy");
  refresh(w);
}
function boundary(w) {
  const id2 = roll(w, "boundary-route", w.day, 4), r = w.routes[id2];
  r.closedUntil = w.day + 90;
  w.disruptionUntil = w.day + 90;
  if (newContracts(w) && !getContent(w).offices[getContent(w).scenarios[w.options.scenario].office].capabilities.includes("levy")) {
    report2(w, "region", "Regional transport disruption", "The " + w.neighbors[id2].name + " road is restricted for ninety days. The local grain delegation cannot recruit troops or negotiate a colonial exemption. This recurring transport pressure is a gameplay assumption.", "significant");
  } else {
    w.levyDue = w.day + 45;
    const recorded = datedLatinObligation(w) && w.day === 90;
    const title2 = recorded ? "Fregellae\u2019s recorded pledge, 209 BCE" : "A recruitment demand from Rome";
    const text4 = recorded ? "Livy 27.9\u201310 places Fregellae among the eighteen Latin colonies continuing support; Marcus Sextilius speaks for them. This campaign lets the community administer that obligation. The request\u2019s 90th game day, 200-grain contribution and 180-day service are authored; choosing exemption creates a local departure from the recorded pledge." : "Regional military preparations restrict the " + w.neighbors[id2].name + " road. The town must supply men and grain or negotiate an expensive exemption.";
    addDecision(w, "levy", title2, text4, [
      choice("accept", "Supply the dilectus \xB7 200 grain", republicanGovernance(w) ? "Dispatch a registered eligible contingent; its local labor returns after 180 game days." : "Lose one fifth of the available labor force for 180 days."),
      choice("refuse", "Negotiate exemption \xB7 200 coins", "Avoid labor loss; council confidence and regional trust suffer.")
    ], 45);
  }
  schedule(w, w.day + (w.historyMode === "chronology" ? 720 : 660 + roll(w, "boundary-interval", w.day, 121)), 0, "boundary");
}
function hazard(w) {
  const water = complete2(w, "well"), care = complete2(w, "clinic"), watch = complete2(w, "firewatch");
  const risk = (w.weather === "dry" ? 35 : 18) + (water ? 0 : 30) + (w.population > w.housing ? 15 : 0);
  if (roll(w, "hazard", w.day, 100) < risk) {
    w.stats.hazards++;
    if (w.weather === "rain" || w.weather === "storm") {
      const lost = Math.min(w.grain, Math.floor(w.grain / 30));
      w.grain -= lost;
      w.stats.losses += lost;
      w.stats.grainLedger.losses += lost;
      for (const r of w.routes) if (r.type === "river") r.closedUntil = w.day + 15;
      report2(w, "environment", "Flooded stores and swollen water", lost + " public grain spoiled. River departures pause for fifteen days.", "significant");
    } else if (roll(w, "hazard-kind", w.day, 2) === 0) {
      const homes = w.map.tiles.filter((t) => t.building?.type === "housing");
      if (hasSpatialFire(w)) {
        if (homes.length) ignite(w, homes[roll(w, "fire-home", w.day, homes.length)].id, fireCtx(w));
        schedule(w, w.day + 90, 5, "hazard");
        return;
      }
      if (homes.length) {
        const t = homes[roll(w, "fire-home", w.day, homes.length)];
        t.building.condition = Math.max(0, t.building.condition - (watch ? 8 : water ? 20 : 40));
      }
      const lost = Math.min(w.grain, watch ? 5 : 25);
      w.grain -= lost;
      w.stats.losses += lost;
      w.stats.grainLedger.losses += lost;
      report2(w, "environment", "Fire in a courtyard", water ? "A nearby well limits the damage, but repairs will be needed." : "Dry timber and distant water allow flames to damage a home.", "significant");
    } else {
      for (const c3 of w.cohorts) c3.health = Math.max(10, c3.health - (care ? 3 : water ? 7 : 14));
      report2(w, "population", "Fever among households", care ? "Charitable care limits illness." : "Food stress, crowding and water access shape recovery; a care house could limit harm.", "significant");
    }
  }
  schedule(w, w.day + 90, 5, "hazard");
}
function month(w, regionalEconomy = true) {
  const stock3 = privateStock(w), demand = w.population * 36;
  const target = clamp(70 + Math.floor(demand * 65 / Math.max(2e3, stock3 + 3500)), 85, 400);
  const old = w.price;
  w.price = Math.floor((w.price + target) / 2);
  if (w.price > 180 && old <= 180) report2(w, "economy", "Grain is becoming dear", "Stocks and purchasing power are driving prices upward.", "significant");
  households(w);
  for (const n of regionalEconomy ? w.neighbors : []) {
    const meals = Math.min(n.grain, Math.floor(n.population / 3));
    n.grain -= meals;
    w.stats.regionalConsumed += meals;
    n.price = clamp(180 - Math.floor(n.grain / 150), 75, 240);
  }
  if (privateStock(w) < w.population * 12) for (const n of w.neighbors) {
    const q = Math.min(350, n.grain), r = chooseRoute(w, n.id, q);
    if (q > 0 && r && w.cohorts[3].wealth > tradeCost(n, r, q) + 1e3) {
      depart(w, n.id, q, "market");
      break;
    }
  }
  const loss = Math.floor(w.grain / (complete2(w, "granary") ? 1e3 : 100));
  w.grain -= loss;
  w.stats.losses += loss;
  w.stats.grainLedger.losses += loss;
  w.stats.priceHistory.push({ day: w.day, price: w.price });
  w.stats.populationHistory.push({ day: w.day, count: w.population });
  if (w.stats.priceHistory.length > 240) w.stats.priceHistory.shift();
  if (w.stats.populationHistory.length > 240) w.stats.populationHistory.shift();
  resources(w);
  maintenance(w);
  {
    const works = worksCount(w, (k) => role2(w, k));
    if (works.shipyard || works.fishery) {
      const timber = w.timber;
      monthlyWorks(w, works);
      consumeCommodity(w, "timber", timber - w.timber);
    }
  }
  if (w.settlement) monthlySettlement(w, { report: (...a) => report2(w, ...a), refresh: () => refresh(w), addDecision: (...a) => addDecision(w, ...a) });
  refresh(w);
  privateInvestment(w);
  petitions(w);
  if (w.living) monthlyLiving(w, { report: (...a) => report2(w, ...a), refresh: () => refresh(w), addDecision: (...a) => addDecision(w, ...a), choice });
  else if (w.day % 90 === 0 && w.cohorts[0].food >= 85 && w.population + 3 < w.housing && w.health >= 70) {
    w.cohorts[0].count += 2;
    w.cohorts[2].count++;
    report2(w, "population", "New households arrive", "Three residents join a community with room, food and work.");
  }
  refresh(w);
  schedule(w, w.day + 30, 4, "month");
}
var inspectionDays = /* @__PURE__ */ new WeakMap();
function inspectionPending(w) {
  return inspectionDays.has(w);
}
function dispatchEvent(w, e, allocation, options) {
  if (e.type === "construction") construction(w, e, allocation);
  else if (e.type === "festivalEnd") refresh(w);
  else if (e.type === "weather") weather(w);
  else if (e.type === "harvest") harvest(w, options.regionalEconomy !== false);
  else if (e.type === "month") month(w, options.regionalEconomy !== false);
  else if (e.type === "arrival") arrival(w, e);
  else if (e.type === "errand") errand(w, e);
  else if (e.type === "hazard") hazard(w);
  else if (e.type === "decisionExpire") expireDecision(w, e.data.id);
  else if (e.type === "boundary") boundary(w);
  else if (e.type === "returnLevy") {
    if (republicanGovernance(w)) returnDilectus(w, societyContext(w));
    else {
      w.activeLevy = 0;
      refresh(w);
      report2(w, "politics", "The men return", "Returning workers restore the town\u2019s labor supply.");
    }
  }
}
function openDay(w, options) {
  const day = ++w.day;
  if (newContracts(w)) refresh(w);
  const reserved = newContracts(w) ? constructionAllocation(w) : null;
  if (reserved) constructionReservations.set(w, reserved.remaining);
  advanceAgriculturalWork(w);
  const c3 = { day, options, allocation: reserved?.allocations, cropsRun: !w.logistics.crops.some((a) => harvestDayOf(w, w.content.crops[a.crop]) === (day - 1) % 360 + 1) };
  inspectionDays.set(w, c3);
  return c3;
}
function runCrops(w, c3) {
  if (!c3.cropsRun) {
    harvestCrops(w);
    c3.cropsRun = true;
  }
}
var fireCtx = (w) => ({ report: (...a) => report2(w, ...a) });
function nundinae(w) {
  const markets2 = Math.min(2, complete2(w, "market"));
  if (!markets2) return;
  reconcileSociety(w);
  const g = w.society.groups.find((x) => x.cohort === 2);
  if (!g) return;
  const fee = Math.min(g.wealth, markets2 * Math.floor(g.count / 10));
  if (!fee) return;
  changeGroupWealth(w, g.id, -fee);
  w.treasury += fee;
  w.settlement.fees += fee;
}
function closeDay(w, c3) {
  runCrops(w, c3);
  w.day = c3.day;
  advanceLogistics(w, societyContext(w));
  dailySociety(w);
  advanceGovernance(w, societyContext(w));
  advanceEconomy(w);
  if (w.settlement?.realm) dailyRealm(w, { report: (...a) => report2(w, ...a), refresh: () => refresh(w) });
  if (w.settlement?.world?.threats.length) {
    dailyWorld(w, { report: (...a) => report2(w, ...a) });
    refresh(w);
  }
  if (w.settlement && w.day % NUNDINAE === 0) nundinae(w);
  if (w.fires) {
    dailyFire(w, (k) => role2(w, k), fireCtx(w));
    refresh(w);
  }
  constructionReservations.delete(w);
  inspectionDays.delete(w);
}
function runEvent(w, c3) {
  const e = popEvent(w.queue);
  w.day = e.day;
  if (e.phase > 2) runCrops(w, c3);
  dispatchEvent(w, e, c3.allocation, c3.options);
  return structuredClone(e);
}
function advance(w, days = 1, options = {}) {
  if (!int5(days, 0, 36e4) || !int5(w.day + days, 0, 1e9)) throw new Error("Advance requires a nonnegative whole number of days, at most 360000");
  if (!options || typeof options !== "object" || Object.keys(options).some((k) => k !== "regionalEconomy") || options.regionalEconomy !== void 0 && typeof options.regionalEconomy !== "boolean") throw new Error("Invalid advance options");
  const target = w.day + days;
  trackBuilt(w, true);
  try {
    if (inspectionDays.has(w)) {
      const c3 = inspectionDays.get(w);
      while (w.queue.length && w.queue[0].day <= c3.day) runEvent(w, c3);
      closeDay(w, c3);
    }
    while (w.day < target) {
      const c3 = openDay(w, options);
      while (w.queue.length && w.queue[0].day <= c3.day) runEvent(w, c3);
      closeDay(w, c3);
    }
    w.day = target;
    refresh(w);
    return w;
  } finally {
    trackBuilt(w, false);
  }
}
function requireState2(condition, message) {
  if (!condition) throw new Error("Invalid save: " + message);
}
function safeTree(value, depth = 0, budget = { nodes: 1e6 }) {
  requireState2(--budget.nodes >= 0, "state node budget exceeded");
  requireState2(depth < 30, "state nesting exceeds limit");
  if (typeof value === "number") requireState2(Number.isSafeInteger(value) && Math.abs(value) <= 1e12, "noninteger, unsafe or out-of-bounds number");
  else if (typeof value === "string") requireState2(value.length <= 5e5, "oversized string");
  else if (Array.isArray(value)) {
    requireState2(value.length <= 1e5, "oversized collection");
    for (const v of value) safeTree(v, depth + 1, budget);
  } else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) {
    requireState2(!["__proto__", "constructor", "prototype"].includes(k), "unsafe object key");
    safeTree(v, depth + 1, budget);
  }
  else requireState2(value === null || typeof value === "boolean", "unsupported value");
}
function record4(value, required, optional = "") {
  requireState2(value !== null && typeof value === "object" && !Array.isArray(value), "expected record");
  const keys = required ? required.split(" ") : [], allowed = /* @__PURE__ */ new Set([...keys, ...optional ? optional.split(" ") : []]);
  requireState2(keys.every((k) => Object.hasOwn(value, k)) && Object.keys(value).every((k) => allowed.has(k)), "record fields");
}
var PETITION_CHOICES = { levy: ["accept", "refuse"], debt: ["relief", "defer"], harvest: ["ration", "watch"], festival: ["fund", "postpone"], woodland: ["protect", "work"], crowding: ["credit", "wait"], ...LIVING_PETITIONS, ...STORY_PETITIONS, ...WORLD_PETITION_CHOICES, ...REALM_PETITION_CHOICES };
function validateSchema(w) {
  record4(w, "version contentHash seed startYearBCE options day treasury grain timber stone iron ore tools price population housing labor baseLabor weather harvestForecast taxRate ration conserve historyMode health activeLevy levyDue festivalUntil lastFestival climateMemory disruptionUntil authority cohorts estates neighbors routes shipments factions herds pasture petitionHistory privateReviews deposits events decisions journal queue nextSeq nextEvent nextShipment nextDecision stats map content inventory society logistics", "origin geography living governance economy fires settlement");
  record4(w.options, "historyMode climate scenario", "rules evidenceProfile contractRevision populationRevision governanceRevision economyRevision chronicleRevision hazardRevision settlementRevision difficulty information founding era");
  validateFounding(w.options);
  validateContractRevision(w.options);
  validatePopulationOptions(w.options);
  validateGovernanceOptions(w.options);
  validateNativeEconomyOptions(w.options);
  validateChronicleOptions(w.options);
  evidenceProfileOf(w);
  record4(w.authority, "construct spend tax trade ritual levy");
  record4(w.map, "width height tiles");
  requireState2(Array.isArray(w.map.tiles), "tiles");
  for (const t of w.map.tiles) {
    record4(t, "id x y terrain owner road building fertility", settlementLevel(w) >= 2 ? "estateId ground elevation" : "estateId");
    if (Object.hasOwn(t, "estateId")) requireState2(int5(t.estateId, 0, 19), "parcel estate");
    if (t.building !== null) {
      const b = t.building;
      record4(b, "type progress level condition", (newContracts(w) ? "work required started private priority crew funding" : "work required started private") + (settlementLevel(w) >= 2 ? " of" : ""));
      requireState2(Object.hasOwn(getBuildings(w), b.type), "building definition");
      const project = ["work", "required", "started", "private"].some((k) => Object.hasOwn(b, k));
      if (project) {
        requireState2(["work", "required", "started", "private"].every((k) => Object.hasOwn(b, k)), "project fields");
        requireState2(int5(b.required, 1, 1e4) && b.required === getBuildings(w)[b.type].days * 6 && int5(b.work, 0, b.required + 6) && int5(b.started, 0, w.day) && typeof b.private === "boolean", "project accounting");
        requireState2(b.progress === Math.min(100, Math.floor(b.work * 100 / b.required)), "project progress");
        requireState2(b.private && t.owner === "private" && ["housing", "producer"].includes(role2(w, b.type)) || !b.private && t.owner === "public" && getBuildings(w)[b.type].placeable, "project ownership");
      }
      if (["priority", "crew", "funding"].some((k) => Object.hasOwn(b, k))) requireState2(newContracts(w) && project && !b.private && int5(b.priority, 0, 10) && int5(b.crew, 0, 24) && ["municipal", "benefaction"].includes(b.funding), "project controls/funding");
      requireState2(t.owner !== "private" || ["housing", "farm", "producer"].includes(role2(w, b.type)), "public work on private property");
      requireState2(t.owner !== "sacred" || role2(w, b.type) === "temple", "sacred use");
    }
  }
  requireState2(w.map.tiles.filter((t) => t.estateId !== void 0).length === 20 && new Set(w.map.tiles.filter((t) => t.estateId !== void 0).map((t) => t.estateId)).size === 20, "complete unique estate parcel references");
  for (const k of ["cohorts", "estates", "neighbors", "routes", "herds", "factions", "events", "decisions", "shipments", "queue", "journal"]) requireState2(Array.isArray(w[k]), "collection " + k);
  for (const c3 of w.cohorts) {
    record4(c3, "id name status count wealth debt food health inventory");
    requireState2(int5(c3.count, 0, 1e6), "cohort size");
  }
  for (const e of w.estates) {
    record4(e, "id name area labor grain owner soil seed");
    requireState2(typeof e.name === "string", "estate name");
  }
  for (const n of w.neighbors) {
    record4(n, "id name population grain trust price distance wealth memories");
    requireState2(typeof n.name === "string" && int5(n.population, 0, 1e6) && Array.isArray(n.memories) && n.memories.length <= 20, "neighbor metadata");
    let previous = 0;
    for (const m of n.memories) {
      record4(m, "day action");
      requireState2(int5(m.day, previous, w.day) && ["gift", "road", "aid"].includes(m.action), "diplomatic memory");
      previous = m.day;
    }
  }
  for (const r of w.routes) record4(r, "id from to type open travelDays capacity condition closedUntil");
  for (const [i, f] of w.factions.entries()) {
    record4(f, "id name support");
    requireState2(f.id === ["people", "landowners", "priests"][i] && typeof f.name === "string", "faction identity");
  }
  for (const [i, h] of w.herds.entries()) {
    record4(h, "id species count pasture owner");
    requireState2(h.species === ["cattle", "sheep"][i] && h.owner === "private", "herd identity/owner");
  }
  record4(w.deposits, "stone iron timber");
  record4(w.stats, "harvest lastHarvest consumed produced imported losses regionalProduced regionalConsumed grainExported initialGrain privateBuildings publicBuildings levied constructionLabor grainLedger resourceProduced harvestHistory priceHistory populationHistory taxCollected tradePaid householdImports maintenancePaid privateMaterialSales hazards wool meat commodityProduced");
  record4(w.stats.grainLedger, "initial harvest imports releases rations festivals aid losses");
  record4(w.stats.resourceProduced, "stone timber iron tools");
  for (const [key, fields2, period, limit] of [["harvestHistory", "day quantity forecast labor", 360, 120], ["priceHistory", "day price", 30, 240], ["populationHistory", "day count", 30, 240]]) {
    const rows = w.stats[key];
    requireState2(Array.isArray(rows) && rows.length <= limit, "history collection");
    let previous = -1;
    for (const row of rows) {
      record4(row, fields2);
      requireState2(int5(row.day, previous + 1, w.day) && row.day % period === (key === "harvestHistory" ? w.options.rules === LIVING_RULES ? 120 : 240 : 0), "history date");
      previous = row.day;
      for (const field of fields2.split(" ").filter((k) => k !== "day")) requireState2(int5(row[field], field === "price" ? 1 : 0, field === "forecast" ? 200 : field === "labor" ? 100 : 1e12), "history value");
    }
  }
  requireState2(w.petitionHistory !== null && typeof w.petitionHistory === "object" && !Array.isArray(w.petitionHistory), "petition history");
  for (const [kind2, day] of Object.entries(w.petitionHistory)) requireState2(Object.hasOwn(PETITION_CHOICES, kind2) && int5(day, 0, w.day), "petition history entry");
  const reportIds = /* @__PURE__ */ new Set();
  for (const e of w.events) {
    record4(e, "id day category severity title text", "provenance");
    if (Object.hasOwn(e, "provenance")) {
      validateChronicleProvenance(w, e.provenance, [...CHRONICLE, ...LOCAL_CHRONICLE], requireState2);
      requireState2(e.day === e.provenance.reportedDay, "chronicle report day");
    }
    if (evidenceProfileOf(w) === EVIDENCE_PROFILE && e.category === "politics" && CHRONICLE.some((c3) => c3.title === e.title && c3.text === e.text)) requireState2(Object.hasOwn(e, "provenance"), "missing chronicle provenance");
    requireState2(!reportIds.has(e.id) && ["administration", "construction", "economy", "region", "agriculture", "population", "politics", "religion", "environment"].includes(e.category) && ["info", "significant", "urgent"].includes(e.severity), "report metadata");
    reportIds.add(e.id);
  }
  const kinds = /* @__PURE__ */ new Set();
  for (const d of w.decisions) {
    record4(d, "id kind title text choices expires");
    requireState2(Object.hasOwn(PETITION_CHOICES, d.kind) && !kinds.has(d.kind) && Array.isArray(d.choices) && d.choices.length === PETITION_CHOICES[d.kind].length && int5(d.expires, w.day + 1, w.day + 90), "petition lifetime/kind");
    kinds.add(d.kind);
    requireState2(typeof d.id === "string" && /^petition-\d+$/.test(d.id) && int5(Number(d.id.slice(9)), 0, w.nextDecision - 1), "petition identity");
    requireState2(Object.hasOwn(w.petitionHistory, d.kind), "petition history reference");
    for (const [i, c3] of d.choices.entries()) {
      record4(c3, "id label description");
      requireState2(c3.id === PETITION_CHOICES[d.kind][i], "petition response");
    }
    requireState2(w.queue.filter((e) => e.type === "decisionExpire" && e.data?.id === d.id && e.day === d.expires).length === 1, "petition expiration event");
  }
  requireState2(w.levyDue === 0 && !kinds.has("levy") || w.decisions.some((d) => d.kind === "levy" && d.expires === w.levyDue), "recruitment demand");
  for (const s of w.shipments) {
    record4(s, "id from to quantity arrival depart route status commodity", "delayed estate");
    if (s.to === "market") requireState2(int5(s.estate, 0, 19), "private cargo estate destination");
    else requireState2(!Object.hasOwn(s, "estate"), "public cargo destination");
    if (Object.hasOwn(s, "delayed")) requireState2(s.delayed === true && w.routes[s.route]?.type === "river", "shipment delay");
    requireState2(s.status === "transit" || s.arrival <= w.day, "completed shipment from future");
  }
  for (const e of w.queue) {
    record4(e, "day phase priority seq type data");
    record4(e.data, ["construction"].includes(e.type) ? "tile" : ["arrival", "decisionExpire"].includes(e.type) ? "id" : e.type === "errand" ? "command sent" : "");
    if (e.type === "errand") requireState2(syntax({ type: "errand", command: e.data.command }, w) && int5(e.data.sent, 0, w.day) && e.day > w.day && e.day === e.data.sent + errandDays(w, e.data.command), "errand on the road");
    if (e.type === "construction") requireState2(e.day === w.day + 1, "construction schedule");
    if (e.type === "decisionExpire") requireState2(typeof e.data.id === "string" && /^petition-\d+$/.test(e.data.id) && int5(Number(e.data.id.slice(9)), 0, w.nextDecision - 1) && e.day <= w.day + 90, "expiration identity");
  }
  for (const entry of w.journal) record4(entry, "day command");
  const next = { weather: Math.floor((w.day - 1) / 360) * 360 + 361, harvest: w.options.rules === LIVING_RULES ? Math.floor((w.day + 240) / 360) * 360 + 120 : Math.floor((w.day + 120) / 360) * 360 + 240, month: Math.floor(w.day / 30) * 30 + 30, hazard: Math.floor(w.day / 90) * 90 + 90 };
  for (const [type, day] of Object.entries(next)) requireState2(w.queue.filter((e) => e.type === type && e.day === day).length === 1, "next " + type + " event");
  requireState2(w.queue.filter((e) => e.type === "boundary" && e.day <= w.day + 780).length === 1, "next boundary event");
  requireState2(w.activeLevy <= w.baseLabor && w.queue.every((e) => e.type !== "returnLevy" || e.day <= w.day + 180), "levy bounds");
  requireState2(w.queue.filter((e) => e.type === "festivalEnd").length === (w.festivalUntil > w.day ? 1 : 0) && w.queue.every((e) => e.type !== "festivalEnd" || e.day === w.festivalUntil), "festival end");
  for (const s of w.shipments) requireState2(w.queue.filter((e) => e.type === "arrival" && e.data.id === s.id).length === (s.status === "transit" ? 1 : 0), "shipment event cardinality");
}
var EVENT_PHASES = { weather: 1, month: 4, harvest: 2, boundary: 0, hazard: 5, construction: 2, arrival: 3, festivalEnd: 7, returnLevy: 0, decisionExpire: 6, errand: 2 };
function validateWorld(w) {
  safeTree(w);
  requireState2(w && typeof w === "object" && !Array.isArray(w), "missing world");
  validateSchema(w);
  validateEconomy(w);
  validateFires(w, requireState2, int5);
  validateSettlement(w, requireState2, int5);
  if (Object.hasOwn(w.options, "hazardRevision")) requireState2(w.options.hazardRevision === HAZARD_REVISION, "hazard revision");
  validateContent(w.content);
  requireState2(w.version === VERSION && w.contentHash === w.content.hash, "unsupported simulation/content version");
  record4(w.inventory, Object.keys(w.content.commodities).filter((k) => !ROOT_COMMODITIES.includes(k)).join(" "));
  for (const q of Object.values(w.inventory)) requireState2(int5(q), "commodity inventory");
  requireState2(Object.hasOwn(w.content.scenarios, w.options.scenario) && (!Object.hasOwn(w.options, "era") || int5(w.options.era, 1) && !!eraOf(w.options)) && w.startYearBCE === (eraOf(w.options)?.start ?? w.content.scenarios[w.options.scenario].startYearBCE), "scenario reference/date");
  requireState2(w.stats.commodityProduced && typeof w.stats.commodityProduced === "object" && !Array.isArray(w.stats.commodityProduced), "commodity production ledger record");
  for (const [key, q] of Object.entries(w.stats.commodityProduced)) requireState2(Object.hasOwn(w.content.commodities, key) && int5(q, 0, Number.MAX_SAFE_INTEGER), "commodity production ledger");
  requireState2(int5(w.seed, 0, 4294967295) && int5(w.day, 0, 1e9), "invalid seed/day");
  requireState2(["grounded", "chronology", "counterfactual"].includes(w.historyMode) && w.options?.historyMode === w.historyMode && ["normal", "dry", "wet"].includes(w.options.climate), "scenario options");
  for (const k of ["treasury", "grain", "timber", "stone", "iron", "ore", "tools", "population", "housing", "labor", "baseLabor", "activeLevy", "nextSeq", "nextEvent", "nextShipment", "nextDecision", "levyDue", "festivalUntil", "disruptionUntil", "privateReviews"]) requireState2(int5(w[k], 0, Number.MAX_SAFE_INTEGER), k + " must be nonnegative");
  requireState2(int5(w.taxRate, 0, 20) && int5(w.price, 1, 1e4) && int5(w.harvestForecast, 0, 200) && int5(w.health, 0, 100) && int5(w.pasture, 0, 100), "invalid rate/health/price");
  requireState2(typeof w.ration === "boolean" && typeof w.conserve === "boolean" && ["fair", "dry", "rain", "storm"].includes(w.weather), "policies/weather");
  requireState2(int5(w.lastFestival, -360, w.day) && int5(w.climateMemory, -25, 25), "calendar/climate");
  for (const k of ["construct", "spend", "tax", "trade", "ritual", "levy"]) requireState2(typeof w.authority?.[k] === "boolean", "authority");
  const mapSize = w.content.scenarios[w.options.scenario].initial.mapSize ?? 28;
  requireState2(w.map?.width === mapSize && w.map.height === mapSize && w.map.tiles?.length === mapSize * mapSize, "map dimensions");
  if (mapSize >= 64) {
    const atlas = w.content.scenarios[w.options.scenario].initial.atlasId;
    record4(w.geography, "atlasId placeId");
    requireState2(w.geography.atlasId === atlas && ATLAS_IDS.includes(atlas) && w.geography.placeId === placeOfAtlas(atlas), "world geography");
  } else requireState2(!Object.hasOwn(w, "geography"), "legacy geography");
  for (const [i, t] of w.map.tiles.entries()) {
    requireState2(t.id === i && t.x === i % mapSize && t.y === Math.floor(i / mapSize), "parcel identity");
    requireState2(["public", "private", "sacred"].includes(t.owner) && ["grass", "forest", "water", "hill", "field"].includes(t.terrain) && typeof t.road === "boolean" && int5(t.fertility, 0, 100), "parcel fields");
    requireState2(t.terrain !== "water" || !t.building || role2(w, t.building.type) === "bridge", "work built in water");
    if (t.building) {
      const b = t.building;
      requireState2(Object.hasOwn(getBuildings(w), b.type) && int5(b.progress, 0, 100) && int5(b.level, 1, 100) && int5(b.condition, 0, 100), "building data");
      if (b.progress < 100) requireState2(int5(b.work) && int5(b.required, 1) && b.work < b.required && int5(b.started, 0, w.day) && typeof b.private === "boolean", "construction accounting");
    }
  }
  requireState2(w.cohorts?.length === 4 && w.estates?.length === 20 && w.neighbors?.length === 4 && w.routes?.length === 8 && w.herds?.length === 2 && w.factions?.length === 3, "entity collections");
  for (const [i, c3] of w.cohorts.entries()) {
    requireState2(c3.id === i && typeof c3.name === "string" && typeof c3.status === "string", "cohort identity");
    for (const k of ["count", "wealth", "debt", "inventory"]) requireState2(int5(c3[k], 0, Number.MAX_SAFE_INTEGER), "cohort " + k);
    requireState2(int5(c3.food, 0, 100) && int5(c3.health, 0, 100), "cohort access");
  }
  requireState2(w.population === w.cohorts.reduce((a, c3) => a + c3.count, 0) && w.baseLabor === (w.living ? livingLabor(w) : Math.floor(w.population * 55 / 100)) && w.housing === (w.settlement ? housingCapacity(w) : complete2(w, "housing") * 28), "demographic totals");
  const expectedLabor = newContracts(w) ? constructionAllocation(w).remaining : Math.max(0, w.baseLabor - w.map.tiles.filter((t) => t.building && t.building.progress < 100).length * 6 - w.activeLevy - (w.festivalUntil > w.day ? 12 : 0) + (w.society?.dailyLaborDelta ?? 0));
  requireState2(w.labor === expectedLabor, "labor accounting");
  for (const [i, e] of w.estates.entries()) requireState2(e.id === i && int5(e.area, 1, 1e3) && int5(e.labor, 0, 1e3) && int5(e.grain, 0, Number.MAX_SAFE_INTEGER) && int5(e.owner, 0, 3) && int5(e.soil, 0, 100) && int5(e.seed), "estate");
  for (const [i, n] of w.neighbors.entries()) requireState2(n.id === i && int5(n.population) && int5(n.grain, 0, Number.MAX_SAFE_INTEGER) && int5(n.trust, 0, 100) && int5(n.price, 1, 1e4) && int5(n.distance, 1) && int5(n.wealth, 0, Number.MAX_SAFE_INTEGER) && Array.isArray(n.memories), "neighbor");
  for (const [i, r] of w.routes.entries()) requireState2(r.id === i && int5(r.from, 0, 3) && r.to === "city" && ["road", "river", "sea"].includes(r.type) && typeof r.open === "boolean" && int5(r.travelDays, 1, 360) && int5(r.capacity, 1) && int5(r.condition, 0, 100) && int5(r.closedUntil), "route");
  if (w.geography?.atlasId === "ostia-castrum") for (const r of w.routes) requireState2(r.from === r.id % 4 && (r.from === 3 ? r.type !== "sea" : r.type === "road"), "atlas inland access");
  for (const f of w.factions) requireState2(typeof f.id === "string" && int5(f.support, 0, 100), "faction");
  for (const [i, h] of w.herds.entries()) requireState2(h.id === i && ["cattle", "sheep"].includes(h.species) && int5(h.count) && int5(h.pasture, 0, 100), "herd");
  for (const k of ["stone", "iron", "timber"]) requireState2(int5(w.deposits?.[k]), "deposit");
  requireState2(w.stats && typeof w.stats === "object" && !Array.isArray(w.stats), "statistics");
  for (const k of ["harvest", "lastHarvest", "consumed", "produced", "imported", "losses", "regionalProduced", "regionalConsumed", "grainExported", "initialGrain", "privateBuildings", "publicBuildings", "levied", "constructionLabor", "taxCollected", "tradePaid", "householdImports", "maintenancePaid", "privateMaterialSales", "hazards", "wool", "meat"]) requireState2(int5(w.stats[k], 0, Number.MAX_SAFE_INTEGER), "missing or negative statistic " + k);
  for (const k of ["stone", "timber", "iron", "tools"]) requireState2(int5(w.stats.resourceProduced?.[k], 0, Number.MAX_SAFE_INTEGER), "resource production counter");
  for (const k of ["harvestHistory", "priceHistory", "populationHistory"]) requireState2(Array.isArray(w.stats[k]) && w.stats[k].length <= 240, "statistic history");
  requireState2(w.petitionHistory && typeof w.petitionHistory === "object" && !Array.isArray(w.petitionHistory), "petition history");
  for (const [k, v] of Object.entries(w.stats)) if (typeof v === "number") requireState2(int5(v, 0, Number.MAX_SAFE_INTEGER), "negative statistic " + k);
  const l = w.stats.grainLedger;
  requireState2(l && ["initial", "harvest", "imports", "releases", "rations", "festivals", "aid", "losses"].every((k) => int5(l[k], 0, Number.MAX_SAFE_INTEGER)), "grain ledger fields");
  requireState2(w.grain === l.initial + l.harvest + l.imports - l.releases - l.rations - l.festivals - l.aid - l.losses, "grain ledger does not reconcile");
  requireState2(Array.isArray(w.queue) && w.queue.length < 1e4, "event queue");
  const seqs = /* @__PURE__ */ new Set();
  for (const [i, e] of w.queue.entries()) {
    requireState2(Object.hasOwn(EVENT_PHASES, e.type) && e.phase === EVENT_PHASES[e.type] && int5(e.day, w.day + 1, 1e9) && int5(e.priority, -100, 100) && int5(e.seq, 0, w.nextSeq - 1) && !seqs.has(e.seq) && e.data && typeof e.data === "object" && !Array.isArray(e.data), "pending event");
    seqs.add(e.seq);
    if (i) requireState2(compareEvents(w.queue[i - 1 >> 1], e) <= 0, "event heap order");
    if (e.type === "construction") requireState2(int5(e.data.tile, 0, w.map.tiles.length - 1) && w.map.tiles[e.data.tile].building?.progress < 100, "construction target");
    if (e.type === "arrival") requireState2(int5(e.data.id, 0, w.nextShipment - 1) && e.day <= w.day + 360, "shipment reference");
    if (e.type === "decisionExpire") requireState2(typeof e.data.id === "string", "decision expiration");
  }
  for (const type of ["weather", "month", "harvest", "boundary", "hazard"]) requireState2(w.queue.filter((e) => e.type === type).length === 1, "missing or duplicated recurring event " + type);
  requireState2(w.queue.find((e) => e.type === "weather").day % 360 === 1 && w.queue.find((e) => e.type === "harvest").day % 360 === (w.options.rules === LIVING_RULES ? 120 : 240) && w.queue.find((e) => e.type === "month").day % 30 === 0 && w.queue.find((e) => e.type === "hazard").day % 90 === 0, "calendar schedule");
  for (const t of w.map.tiles) if (t.building?.progress < 100) requireState2(w.queue.filter((e) => e.type === "construction" && e.data.tile === t.id).length === 1, "construction event missing/duplicated");
  requireState2(Array.isArray(w.shipments), "shipments");
  const ids = /* @__PURE__ */ new Set();
  const shipmentEdges = logisticsGraph(w).edges;
  for (const [index, s] of w.shipments.entries()) {
    requireState2(s.id === index && int5(s.id, 0, w.nextShipment - 1) && !ids.has(s.id) && int5(s.from, 0, 3) && ["city", "market"].includes(s.to) && int5(s.quantity, 1) && int5(s.route, 0, 7) && shipmentEdges.some((e) => e.id.startsWith("r" + s.route + ":") && e.from === "n" + s.from) && int5(s.depart, 0, w.day) && int5(s.arrival, s.depart + 1) && ["transit", "arrived", "lost"].includes(s.status) && s.commodity === "grain", "shipment");
    ids.add(s.id);
    if (s.status === "transit") requireState2(s.arrival > w.day && w.queue.filter((e) => e.type === "arrival" && e.data.id === s.id && e.day === s.arrival).length === 1, "arrival event missing/duplicated");
  }
  requireState2(w.queue.every((e) => e.type !== "arrival" || w.shipments.some((s) => s.id === e.data.id && s.status === "transit")), "orphan arrival");
  requireState2(w.activeLevy === 0 && w.queue.every((e) => e.type !== "returnLevy") || w.activeLevy > 0 && w.queue.filter((e) => e.type === "returnLevy").length === 1, "levy return");
  requireState2(Array.isArray(w.events) && w.events.length <= 150, "reports");
  for (const e of w.events) requireState2(int5(e.id, 0, w.nextEvent - 1) && int5(e.day, 0, w.day) && typeof e.title === "string" && typeof e.text === "string", "report");
  requireState2(Array.isArray(w.decisions) && w.decisions.length <= 5, "petitions");
  const decisions = /* @__PURE__ */ new Set();
  for (const d of w.decisions) {
    requireState2(typeof d.id === "string" && !decisions.has(d.id) && Object.hasOwn(PETITION_CHOICES, d.kind) && Array.isArray(d.choices) && d.choices.length === PETITION_CHOICES[d.kind].length && int5(d.expires, 1) && typeof d.title === "string" && typeof d.text === "string", "petition");
    decisions.add(d.id);
    requireState2(d.choices.every((c3) => typeof c3.id === "string" && typeof c3.label === "string" && typeof c3.description === "string"), "petition choices");
  }
  validateSociety(w);
  validateLogistics(w);
  validateGovernance(w, requireState2);
  requireState2(w.options.rules === void 0 || w.options.rules === LIVING_RULES, "rules profile");
  validateLiving(w, requireState2);
  requireState2(w.society.lastDay === w.day, "society daily clock");
  for (const cap of Object.keys(w.authority)) requireState2(w.authority[cap] === w.society.offices.some((o) => sitsIn(w, o, w.society.player) && o.capabilities.includes(cap)), "office authority accounting");
  const religion = w.society.religion;
  requireState2(w.society.dailyLaborDelta === (religion.workUntil > w.day ? -(religion.activeWork ?? 0) : 0) + religion.visitors.filter((v) => v.depart > w.day).reduce((n, v) => n + v.labor, 0), "society labor accounting");
  validateJournal(w.journal, w.day, w);
  if (w.origin) {
    record4(w.origin, "state");
    const s = w.origin.state;
    requireState2(!s.origin && s.journal?.length === 0 && s.day <= w.day && s.seed === w.seed && s.contentHash === w.contentHash && canonicalHash(s.options) === canonicalHash(w.options) && canonicalHash(s.migration ?? null) === canonicalHash(w.migration ?? null), "authored origin");
    validateWorld(s);
  }
  return true;
}
function validateJournal(journal, day, w) {
  requireState2(Array.isArray(journal) && journal.length <= 1e5, "command journal");
  let previous = 0;
  for (const e of journal) {
    record4(e, "day command");
    requireState2(int5(e.day, previous, day) && syntax(e.command, w), "journal command/timestamp");
    previous = e.day;
  }
}
function parsePortable(text4) {
  if (typeof text4 !== "string" || text4.length > 16e6) throw new Error("Save/replay exceeds the portable format size limit");
  const data = JSON.parse(text4);
  safeTree(data);
  return data;
}
function saveWorld(w) {
  if (inspectionPending(w)) throw new Error("Finish the inspected day before saving a snapshot");
  validateWorld(w);
  return JSON.stringify({ format: "ager-romanus-save", version: VERSION, checksum: stateHash(w), state: w });
}
function loadWorld(text4) {
  const e = parsePortable(text4);
  record4(e, "format version checksum state");
  requireState2(e.format === "ager-romanus-save", "unsupported save format");
  requireState2(e.version === VERSION, "unsupported save version");
  validateWorld(e.state);
  requireState2(e.checksum === stateHash(e.state), "integrity checksum mismatch");
  deepFreeze2(e.state.content);
  return e.state;
}

// src/network.js
var NETWORK_COMPATIBILITY = Object.freeze({ protocol: 1, version: VERSION, contentHash: CONTENT_HASH });
var copy = (x) => JSON.parse(JSON.stringify(x));
var integer6 = (v, min = 0, max2 = 1e9) => Number.isSafeInteger(v) && v >= min && v <= max2;
var failure3 = (code, message) => ({ ok: false, code, message });
var digest = (x) => createHash("sha256").update(x).digest("hex");
var verifiedSnapshots = /* @__PURE__ */ new Set();
function rememberSnapshot(checksum) {
  verifiedSnapshots.delete(checksum);
  verifiedSnapshots.add(checksum);
  if (verifiedSnapshots.size > 32) verifiedSnapshots.delete(verifiedSnapshots.values().next().value);
}
var nameOK = (x) => typeof x === "string" && /^[\p{L}\p{N} ._-]{1,40}$/u.test(x) && !!x.trim();
function safe(x, depth = 0, budget = { n: 2e6 }) {
  if (--budget.n < 0 || depth > 28) return false;
  if (x === null || typeof x === "boolean") return true;
  if (typeof x === "number") return Number.isSafeInteger(x);
  if (typeof x === "string") return x.length <= 16e6;
  if (Array.isArray(x)) return x.length <= 1e5 && x.every((v) => safe(v, depth + 1, budget));
  return !!x && typeof x === "object" && [Object.prototype, null].includes(Object.getPrototypeOf(x)) && Object.entries(x).every(([k, v]) => !["__proto__", "constructor", "prototype"].includes(k) && safe(v, depth + 1, budget));
}
var shape4 = (x, fields2) => safe(x) && x && !Array.isArray(x) && typeof x === "object" && Object.keys(x).length === fields2.length && fields2.every((k) => Object.hasOwn(x, k));
var requireState3 = (ok, msg) => {
  if (!ok) throw new Error("Invalid regional save: " + msg);
};
var roots = ["grain", "timber", "stone", "iron", "ore", "tools"];
var stock2 = (w, k) => roots.includes(k) ? w[k] : w.inventory[k];
function move(w, k, q) {
  if (roots.includes(k)) w[k] += q;
  else w.inventory[k] += q;
  if (k === "grain") {
    if (q < 0) {
      w.stats.grainLedger.aid -= q;
      w.stats.grainExported -= q;
    } else {
      w.stats.grainLedger.imports += q;
      w.stats.imported += q;
    }
  } else if (w.logistics?.ledger[k]) w.logistics.ledger[k][q >= 0 ? "boundaryIn" : "boundaryOut"] += Math.abs(q);
}
var mapHashes = /* @__PURE__ */ new WeakMap();
function mapHash(map) {
  if (!mapHashes.has(map)) mapHashes.set(map, digest(JSON.stringify(map)).slice(0, 16));
  return mapHashes.get(map);
}
function canonical(s) {
  const { journal, checkpoints, origin, ...rest } = s;
  return { ...rest, origin: { ...origin, content: origin.content.hash }, administrations: s.administrations.map((a) => {
    const { tokenHash, city, ...fields2 } = a;
    const { journal: commands2, content, map, ...world } = city;
    return { ...fields2, occupied: !!tokenHash, city: { ...world, mapHash: mapHash(map) } };
  }) };
}
var canonicalHash2 = (s) => digest(JSON.stringify(canonical(s))).slice(0, 16);
var conditionsFor = (w) => ({ weather: w.weather, harvestForecast: w.harvestForecast, disruptionUntil: w.disruptionUntil, strategic: copy(w.logistics.strategic) });
function checkpoint(s) {
  const { journal, checkpoints, origin, ...state } = s;
  const redacted = { ...state, origin: { ...origin, content: origin.content.hash }, administrations: s.administrations.map((a) => {
    const { tokenHash, city, ...fields2 } = a;
    const { content, journal: journal2, ...world } = city;
    return { ...fields2, occupied: !!tokenHash, city: { ...world, commandCount: journal2.length } };
  }) };
  return deflateRawSync(JSON.stringify(redacted), { level: 6 }).toString("base64");
}
function validateRegion(s) {
  requireState3(shape4(s, ["protocol", "version", "contentHash", "format", "regionVersion", "day", "paused", "speed", "host", "administrations", "routes", "contracts", "nextContract", "sharedNeighbors", "initialSharedGrain", "freightSpent", "conditions", "origin", "journal", "checkpoints"]), "unexpected state fields");
  requireState3(s.protocol === 1 && s.version === VERSION && s.format === "ager-romanus-region" && s.regionVersion === 2, "unsupported version");
  requireState3(integer6(s.day) && typeof s.paused === "boolean" && [1, 2, 4, 8].includes(s.speed) && s.host === 0, "clock");
  requireState3(Array.isArray(s.administrations) && integer6(s.administrations.length, 2, 8), "administrations");
  const hashes = /* @__PURE__ */ new Set(), first = s.administrations[0].city;
  for (const [id2, a] of s.administrations.entries()) {
    requireState3(shape4(a, ["id", "name", "tokenHash", "city", "connected", "routine"]) && a.id === id2 && nameOK(a.name), "administration identity");
    requireState3(a.tokenHash === null || typeof a.tokenHash === "string" && /^[a-f0-9]{64}$/.test(a.tokenHash) && !hashes.has(a.tokenHash), "credential");
    if (a.tokenHash) hashes.add(a.tokenHash);
    requireState3(typeof a.connected === "boolean" && (!a.connected || !!a.tokenHash) && shape4(a.routine, ["ration", "conserve"]) && Object.values(a.routine).every((v) => typeof v === "boolean"), "standing routine");
    requireState3(!Object.hasOwn(a.city.options, "evidenceProfile") && !Object.hasOwn(a.city.options, "contractRevision"), "network evidence profiles/contract revisions are unsupported");
    validateWorld(a.city);
    requireState3(a.city.journal.length <= 1e4 && a.city.day === s.day && a.city.seed === first.seed && stateHash(a.city.options) === stateHash(first.options) && getContent(a.city).hash === s.contentHash, "city scenario/clock/content");
    requireState3(stateHash(a.city.neighbors) === stateHash(s.sharedNeighbors), "duplicated NPC aliases differ");
  }
  requireState3(integer6(s.initialSharedGrain, 0, Number.MAX_SAFE_INTEGER) && shape4(s.conditions, ["weather", "harvestForecast", "disruptionUntil", "strategic"]) && ["fair", "dry", "rain", "storm"].includes(s.conditions.weather) && integer6(s.conditions.harvestForecast, 0, 200) && integer6(s.conditions.disruptionUntil), "conditions");
  requireState3(shape4(s.origin, ["seed", "slots", "options", "content"]) && s.origin.slots === s.administrations.length && s.origin.seed === first.seed && s.origin.content.hash === s.contentHash, "provenance");
  requireState3(!Object.hasOwn(s.origin.options, "evidenceProfile") && !Object.hasOwn(s.origin.options, "contractRevision"), "network evidence profiles/contract revisions are unsupported");
  const initial = createWorld(s.origin.seed, { ...s.origin.options, content: s.origin.content });
  requireState3(s.initialSharedGrain === initial.neighbors.reduce((n, x) => n + x.grain, 0), "initial shared stock");
  const pairs = [];
  for (let a = 0; a < s.administrations.length; a++) for (let b = a + 1; b < s.administrations.length; b++) pairs.push([a, b]);
  requireState3(Array.isArray(s.routes) && s.routes.length === pairs.length, "topology");
  for (const [id2, r] of s.routes.entries()) requireState3(shape4(r, ["id", "owner", "endpoints", "capacity", "travelDays", "type", "closedUntil", "seasonStart", "seasonEnd"]) && r.id === id2 && r.owner === "region" && stateHash(r.endpoints) === stateHash(pairs[id2]) && r.capacity === 1e3 && r.travelDays === 6 && r.type === "road" && integer6(r.closedUntil) && integer6(r.seasonStart, 0, 359) && integer6(r.seasonEnd, 0, 359), "route");
  requireState3(Array.isArray(s.contracts) && s.contracts.length <= 4096 && s.nextContract === s.contracts.length, "contracts");
  const used = Array(s.routes.length).fill(0);
  for (const [id2, c3] of s.contracts.entries()) {
    requireState3(shape4(c3, ["id", "seller", "buyer", "commodity", "quantity", "unitPrice", "transitDays", "route", "window", "transport", "cost", "created", "expires", "status", "grainEscrow", "goodsEscrow", "coinEscrow", "depart", "arrival", "path", "node", "leg", "legArrival", "remaining", "reroutes", "freightRate", "freightCost"]), "contract fields");
    requireState3(c3.id === `contract-${id2}` && integer6(c3.seller, 0, s.administrations.length - 1) && integer6(c3.buyer, 0, s.administrations.length - 1) && c3.seller !== c3.buyer && s.administrations[c3.seller].tokenHash && s.administrations[c3.buyer].tokenHash, "principals");
    requireState3(Object.hasOwn(getContent(first).commodities, c3.commodity) && integer6(c3.quantity, 1, 1e3) && integer6(c3.unitPrice, 1, 1e4) && c3.cost === Math.ceil(c3.quantity * c3.unitPrice / 100) && integer6(c3.transitDays, 6, 360) && integer6(c3.route, 0, s.routes.length - 1) && s.routes[c3.route].endpoints.includes(c3.seller) && s.routes[c3.route].endpoints.includes(c3.buyer) && integer6(c3.window, 1, 360) && ["seller", "buyer"].includes(c3.transport), "contract terms");
    requireState3([0, 10].includes(c3.freightRate) && integer6(c3.freightCost, 0, 1e6), "freight quote");
    requireState3(integer6(c3.created, 0, s.day) && c3.expires === c3.created + c3.window && ["proposed", "transit", "delivered", "cancelled", "expired"].includes(c3.status), "chronology");
    const active = ["proposed", "transit"].includes(c3.status);
    requireState3(c3.goodsEscrow === (active ? c3.quantity : 0) && c3.grainEscrow === (c3.commodity === "grain" ? c3.goodsEscrow : 0) && c3.coinEscrow === (c3.status === "transit" ? c3.cost : 0), "escrow");
    requireState3(Array.isArray(c3.path) && c3.path.length <= 8 && c3.path.every((r) => integer6(r, 0, s.routes.length - 1)) && integer6(c3.node, 0, s.administrations.length - 1) && integer6(c3.leg, 0, c3.path.length) && integer6(c3.remaining, 0, 360) && integer6(c3.reroutes), "shipment path");
    if (["transit", "delivered"].includes(c3.status)) requireState3(integer6(c3.depart, c3.created, s.day) && c3.depart < c3.expires && integer6(c3.arrival, c3.depart + c3.transitDays) && (c3.legArrival === null || integer6(c3.legArrival, c3.depart)) && (c3.status === "transit" ? c3.arrival > s.day : c3.arrival <= s.day), "shipment timing");
    else requireState3(c3.depart === null && c3.arrival === null && c3.legArrival === null, "undispatched timing");
    requireState3(c3.status !== "proposed" || c3.expires > s.day, "overdue proposal");
    requireState3(c3.status !== "expired" || c3.expires <= s.day, "early expiry");
    if (c3.status === "transit") for (const r of c3.path.slice(c3.leg)) used[r] += c3.quantity;
  }
  requireState3(used.every((q, id2) => q <= s.routes[id2].capacity), "capacity");
  requireState3(integer6(s.freightSpent) && s.freightSpent === s.contracts.reduce((n, c3) => n + c3.freightCost, 0), "freight ledger");
  requireState3(Array.isArray(s.journal) && s.journal.length <= 5e4 && Array.isArray(s.checkpoints) && s.checkpoints.length <= 8, "journal");
  let previous = 0;
  for (const [seq, e] of s.journal.entries()) {
    requireState3(shape4(e, ["seq", "day", "type", "slot", "data", "hash"]) && e.seq === seq && integer6(e.day, previous, s.day) && ["join", "command", "propose", "accept", "cancel", "advance", "clock", "routine", "disconnect", "reconnect", "routePolicy"].includes(e.type) && integer6(e.slot, 0, s.administrations.length - 1) && typeof e.hash === "string" && /^[a-f0-9]{16}$/.test(e.hash), "journal entry");
    previous = e.day;
  }
  for (const p of s.checkpoints) requireState3(shape4(p, ["day", "seq", "hash", "snapshot"]) && typeof p.snapshot === "string" && p.snapshot.length <= 2e6 && /^[A-Za-z0-9+/]*={0,2}$/.test(p.snapshot) && integer6(p.day, 0, s.day) && integer6(p.seq, 0, s.journal.length - 1) && s.journal[p.seq].hash === p.hash && s.journal[p.seq].day === p.day, "checkpoint");
  if (s.journal.length) requireState3(s.journal.at(-1).hash === canonicalHash2(s), "authority journal final hash");
}
var CampaignServer = class _CampaignServer {
  #state;
  #heartbeats = /* @__PURE__ */ new Map();
  #authorityHash = null;
  constructor({ seed = 240, slots = 2, options = {} } = {}) {
    if (Object.hasOwn(options, "contractRevision")) throw new Error("Network contract revisions are unsupported; omit contractRevision for released rules");
    if (Object.hasOwn(options, "evidenceProfile")) throw new Error("Network evidence profiles are unsupported; omit evidenceProfile for released rules");
    if (!integer6(slots, 2, 8)) throw new Error("Campaign requires 2..8 administration slots");
    const administrations = Array.from({ length: slots }, (_, id2) => ({ id: id2, name: `Administration ${id2 + 1}`, tokenHash: null, city: createWorld(seed, options), connected: false, routine: { ration: false, conserve: false } }));
    const sharedNeighbors = administrations[0].city.neighbors;
    for (const a of administrations) a.city.neighbors = sharedNeighbors;
    const routes = [];
    for (let a = 0; a < slots; a++) for (let b = a + 1; b < slots; b++) routes.push({ id: routes.length, owner: "region", endpoints: [a, b], capacity: 1e3, travelDays: 6, type: "road", closedUntil: 0, seasonStart: 0, seasonEnd: 359 });
    const city = administrations[0].city;
    this.#state = { ...NETWORK_COMPATIBILITY, contentHash: getContent(city).hash, format: "ager-romanus-region", regionVersion: 2, day: 0, paused: true, speed: 1, host: 0, administrations, routes, contracts: [], nextContract: 0, sharedNeighbors, initialSharedGrain: sharedNeighbors.reduce((n, x) => n + x.grain, 0), freightSpent: 0, conditions: conditionsFor(city), origin: { seed, slots, options: copy(city.options), content: getContent(city) }, journal: [], checkpoints: [] };
    const encoded = copy(this.#state);
    for (const a of encoded.administrations) delete a.city.content;
    if (Buffer.byteLength(JSON.stringify(encoded)) > 8e6) throw new Error("Initial region exceeds the 8 MB content/state budget; use fewer slots or a smaller local profile");
  }
  compatibility() {
    const s = this.#state, rules = s.administrations[0].city.options.rules;
    return { protocol: s.protocol, version: s.version, contentHash: s.contentHash, ...rules ? { rules } : {} };
  }
  authorization(token) {
    const id2 = this.#identity(token);
    return id2 < 0 ? failure3("UNAUTHORIZED", "A valid session token is required") : { ok: true, own: { slot: id2, host: id2 === this.#state.host } };
  }
  #compatible(x) {
    if (x && (Object.hasOwn(x, "evidenceProfile") || Object.hasOwn(x, "contractRevision"))) return false;
    const expected = this.compatibility();
    return Object.entries(expected).every(([k, v]) => x?.[k] === v) && x?.rules === expected.rules;
  }
  #identity(token) {
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return -1;
    const hash = Buffer.from(digest(token), "hex");
    return this.#state.administrations.findIndex((a) => a.tokenHash && timingSafeEqual(Buffer.from(a.tokenHash, "hex"), hash));
  }
  #room() {
    return this.#state.journal.length < 5e4;
  }
  // Every successful mutation ends here synchronously. Cache only this exact
  // authoritative state; replay still verifies every recorded event hash.
  #record(type, slot, data, hash = canonicalHash2(this.#state)) {
    const s = this.#state;
    this.#authorityHash = hash;
    s.journal.push({ seq: s.journal.length, day: s.day, type, slot, data: copy(data), hash });
    if (type === "advance" && s.day % 30 === 0) {
      s.checkpoints.push({ day: s.day, seq: s.journal.length - 1, hash, snapshot: checkpoint(s) });
      if (s.checkpoints.length > 8) s.checkpoints.shift();
    }
  }
  join(request) {
    if (request && Object.hasOwn(request, "contractRevision")) return failure3("INCOMPATIBLE", "Network contract revisions are unsupported");
    if (request && Object.hasOwn(request, "evidenceProfile")) return failure3("INCOMPATIBLE", "Network evidence profiles are unsupported");
    if (!shape4(request, ["protocol", "version", "contentHash", "name"]) && !shape4(request, ["protocol", "version", "contentHash", "rules", "name"])) return failure3("MALFORMED", "Expected compatibility fields and a name");
    if (!this.#compatible(request)) return failure3("INCOMPATIBLE", "Protocol or active content does not match");
    if (!nameOK(request.name)) return failure3("NAME", "Use 1..40 letters, numbers, spaces, dots, hyphens or underscores");
    const slot = this.#state.administrations.find((a) => !a.tokenHash);
    if (!slot) return failure3("FULL", "All slots are occupied");
    if (!this.#room()) return failure3("LIMIT", "Regional journal is full");
    const token = randomBytes(32).toString("hex");
    slot.tokenHash = digest(token);
    slot.name = request.name;
    slot.connected = true;
    this.#heartbeats.set(slot.id, Date.now());
    this.#record("join", slot.id, { name: request.name });
    return { ok: true, token, slot: slot.id, host: slot.id === 0, ...this.compatibility() };
  }
  view(token) {
    const id2 = this.#identity(token);
    if (id2 < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    const s = this.#state, city = copy(s.administrations[id2].city);
    if (city.society) {
      const observations = readObservations(city);
      for (const n of city.neighbors) {
        for (const key of ["grain", "price", "population"]) {
          const o = observations.filter((o2) => o2.neighbor === n.id && o2.subject === key).sort((a, b) => b.receivedDay - a.receivedDay || b.id - a.id)[0];
          n[key] = o?.estimate ?? (key === "price" ? 100 : 0);
        }
        n.price = Math.max(1, n.price);
        n.trust = city.society.relations.find((r) => r.neighbor === n.id)?.trust ?? 0;
        n.wealth = 0;
        n.memories = [];
      }
    }
    return copy({ ok: true, ...this.compatibility(), own: { slot: id2, host: id2 === s.host, city, routine: s.administrations[id2].routine }, region: { day: s.day, paused: s.paused, speed: s.speed, host: s.host, conditions: s.conditions, administrations: s.administrations.map((a) => ({ id: a.id, name: a.name, occupied: !!a.tokenHash, connected: a.connected })), routes: s.routes, contracts: s.contracts } });
  }
  command(token, cmd) {
    const id2 = this.#identity(token);
    if (id2 < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    if (!safe(cmd)) return failure3("MALFORMED", "Unsafe command");
    const w = this.#state.administrations[id2].city;
    if (w.journal.length >= 1e4 || !this.#room()) return failure3("LIMIT", "Command history is full");
    const unchanged = cmd?.type === "tax" && cmd.rate === w.taxRate || cmd?.type === "conserve" && cmd.enabled === w.conserve, previousHash = unchanged ? this.#state.journal.at(-1)?.hash : void 0;
    const result = command(w, cmd);
    if (result.ok) {
      if (!["tax", "ration", "conserve"].includes(cmd.type)) mapHashes.delete(w.map);
      this.#record("command", id2, cmd, previousHash);
    }
    return result;
  }
  #graph() {
    const s = this.#state;
    return { nodes: s.administrations.map((a) => ({ id: `city-${a.id}` })), edges: s.routes.flatMap((r) => r.endpoints.map((from, i) => ({ id: `r${r.id}-${i}`, from: `city-${from}`, to: `city-${r.endpoints[1 - i]}`, type: r.type, days: r.travelDays, cost: 10, capacity: r.capacity, open: r.closedUntil <= s.day, security: Math.max(0, 1e4 + s.conditions.strategic.roadSecurityDelta), seasonStart: r.seasonStart, seasonEnd: r.seasonEnd }))) };
  }
  #used(exclude = null) {
    const used = {};
    for (const c3 of this.#state.contracts) if (c3 !== exclude && c3.status === "transit") for (const r of c3.path.slice(c3.leg)) {
      used[`r${r}-0`] = (used[`r${r}-0`] || 0) + c3.quantity;
      used[`r${r}-1`] = (used[`r${r}-1`] || 0) + c3.quantity;
    }
    return used;
  }
  #plan(from, to, q, exclude = null) {
    return planRoute(this.#graph(), `city-${from}`, `city-${to}`, { day: this.#state.day, quantity: q }, this.#used(exclude));
  }
  propose(token, request) {
    const seller = this.#identity(token), s = this.#state;
    if (seller < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    const old = ["buyer", "quantity", "unitPrice", "transitDays", "route"], full = [...old, "commodity", "window", "transport"];
    if (!shape4(request, old) && !shape4(request, full)) return failure3("MALFORMED", "Expected exact contract terms");
    const r = { commodity: "grain", window: 30, transport: "seller", ...request };
    if (!integer6(r.buyer, 0, s.administrations.length - 1) || r.buyer === seller || !s.administrations[r.buyer].tokenHash || !integer6(r.quantity, 1, 1e4) || !integer6(r.unitPrice, 1, 1e4) || !integer6(r.transitDays, 1, 360) || !integer6(r.route, 0, s.routes.length - 1) || !integer6(r.window, 1, 360) || !["seller", "buyer"].includes(r.transport) || !Object.hasOwn(getContent(s.administrations[seller].city).commodities, r.commodity)) return failure3("MALFORMED", "Invalid contract terms");
    const route2 = s.routes[r.route], w = s.administrations[seller].city;
    if (!route2.endpoints.includes(seller) || !route2.endpoints.includes(r.buyer) || r.transitDays < route2.travelDays || r.quantity > route2.capacity) return failure3("ROUTE", "Route cannot carry this contract");
    if (!w.authority.spend || !w.authority.trade) return failure3("AUTHORITY", "Office cannot commit goods");
    if (s.contracts.length >= 4096 || !this.#room()) return failure3("LIMIT", "Regional history is full");
    if (stock2(w, r.commodity) < r.quantity) return failure3("STOCK", "Seller lacks unreserved goods");
    const c3 = { id: `contract-${s.nextContract++}`, seller, ...copy(r), cost: Math.ceil(r.quantity * r.unitPrice / 100), created: s.day, expires: s.day + r.window, status: "proposed", grainEscrow: r.commodity === "grain" ? r.quantity : 0, goodsEscrow: r.quantity, coinEscrow: 0, depart: null, arrival: null, path: [], node: seller, leg: 0, legArrival: null, remaining: 0, reroutes: 0, freightRate: shape4(request, full) ? 10 : 0, freightCost: 0 };
    move(w, r.commodity, -r.quantity);
    s.contracts.push(c3);
    this.#record("propose", seller, request);
    return { ok: true, contract: copy(c3) };
  }
  accept(token, request) {
    const buyer = this.#identity(token), s = this.#state;
    if (buyer < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    if (!shape4(request, ["id"]) || typeof request.id !== "string") return failure3("MALFORMED", "Expected contract id");
    const c3 = s.contracts.find((c4) => c4.id === request.id);
    if (!c3 || c3.buyer !== buyer) return failure3("AUTHORITY", "Only named buyer may accept");
    if (c3.status !== "proposed" || c3.expires <= s.day) return failure3("STATUS", "Contract is not open");
    const w = s.administrations[buyer].city;
    if (!w.authority.spend || !w.authority.trade) return failure3("AUTHORITY", "Office cannot commit funds");
    if (w.treasury < c3.cost) return failure3("FUNDS", "Buyer lacks agreed price");
    if (!this.#room()) return failure3("LIMIT", "Regional journal is full");
    const edge = this.#graph().edges.find((e) => e.from === `city-${c3.seller}` && e.id.startsWith(`r${c3.route}-`));
    if (edge.open && edgeAvailable(edge, { day: s.day, quantity: c3.quantity }, {}) && !edgeAvailable(edge, { day: s.day, quantity: c3.quantity }, this.#used())) return failure3("CAPACITY", "Shared route is committed");
    const path = this.#plan(c3.seller, c3.buyer, c3.quantity);
    if (!path) return failure3("ROUTE", "No currently navigable path");
    if (path.days > c3.transitDays) return failure3("ROUTE", "Available path misses agreed transit time");
    const freight = Math.ceil(path.cost * c3.freightRate / 10), payer = s.administrations[c3.transport === "seller" ? c3.seller : c3.buyer].city;
    if (payer.treasury < freight + (c3.transport === "buyer" ? c3.cost : 0)) return failure3("FUNDS", "The responsible principal lacks the quoted freight");
    w.treasury -= c3.cost;
    payer.treasury -= freight;
    c3.freightCost = freight;
    s.freightSpent += freight;
    c3.coinEscrow = c3.cost;
    c3.status = "transit";
    c3.depart = s.day;
    c3.arrival = s.day + c3.transitDays;
    c3.path = path.edges.map((e) => Number(/^r(\d+)-/.exec(e)[1]));
    c3.remaining = c3.transitDays - path.days;
    c3.legArrival = s.day + s.routes[c3.path[0]].travelDays;
    this.#record("accept", buyer, request);
    return { ok: true, contract: copy(c3) };
  }
  #refund(c3, status) {
    move(this.#state.administrations[c3.seller].city, c3.commodity, c3.goodsEscrow);
    c3.goodsEscrow = 0;
    c3.grainEscrow = 0;
    c3.status = status;
  }
  cancel(token, request) {
    const id2 = this.#identity(token);
    if (id2 < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    if (!shape4(request, ["id"]) || typeof request.id !== "string") return failure3("MALFORMED", "Expected contract id");
    const c3 = this.#state.contracts.find((c4) => c4.id === request.id);
    if (!c3 || ![c3.seller, c3.buyer].includes(id2)) return failure3("AUTHORITY", "Only principals may cancel");
    if (c3.status !== "proposed") return failure3("STATUS", "Only proposals may be cancelled");
    if (!this.#room()) return failure3("LIMIT", "Regional journal is full");
    this.#refund(c3, "cancelled");
    this.#record("cancel", id2, request);
    return { ok: true, contract: copy(c3) };
  }
  routine(token, request) {
    const id2 = this.#identity(token);
    if (id2 < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    if (!shape4(request, ["ration", "conserve"]) || Object.values(request).some((v) => typeof v !== "boolean")) return failure3("MALFORMED", "Routine requires ration and conserve booleans");
    if (!this.#room()) return failure3("LIMIT", "Regional journal is full");
    this.#state.administrations[id2].routine = copy(request);
    this.#record("routine", id2, request);
    return { ok: true };
  }
  disconnect(token, request = {}) {
    const id2 = this.#identity(token);
    if (id2 < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    if (!shape4(request, [])) return failure3("MALFORMED", "Expected empty presence payload");
    if (this.#state.administrations[id2].connected) {
      if (!this.#room()) return failure3("LIMIT", "Regional journal is full");
      this.#state.administrations[id2].connected = false;
      this.#record("disconnect", id2, {});
    }
    this.#heartbeats.delete(id2);
    return { ok: true };
  }
  heartbeat(token, request = {}) {
    const id2 = this.#identity(token);
    if (id2 < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    if (!shape4(request, [])) return failure3("MALFORMED", "Expected empty presence payload");
    if (!this.#state.administrations[id2].connected) return failure3("DISCONNECTED", "Reconnect before sending heartbeat");
    this.#heartbeats.set(id2, Date.now());
    return { ok: true, day: this.#state.day };
  }
  routePolicy(token, request) {
    const id2 = this.#identity(token), s = this.#state;
    if (id2 < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    if (id2 !== s.host) return failure3("HOST_ONLY", "Only host controls regional route restrictions");
    if (!shape4(request, ["route", "closedUntil", "seasonStart", "seasonEnd"]) || !integer6(request.route, 0, s.routes.length - 1) || !integer6(request.closedUntil, s.day, s.day + 360) || !integer6(request.seasonStart, 0, 359) || !integer6(request.seasonEnd, 0, 359)) return failure3("MALFORMED", "Invalid route policy");
    if (!this.#room()) return failure3("LIMIT", "Regional journal is full");
    Object.assign(s.routes[request.route], { closedUntil: request.closedUntil, seasonStart: request.seasonStart, seasonEnd: request.seasonEnd });
    this.#record("routePolicy", id2, request);
    return { ok: true };
  }
  audit() {
    const s = this.#state;
    let actual = BigInt(s.contracts.reduce((n, c3) => n + c3.grainEscrow, 0)), expected = BigInt(s.contracts.filter((c3) => c3.commodity === "grain").reduce((n, c3) => n + c3.quantity, 0));
    for (const { city: w } of s.administrations) {
      for (const q of [w.grain, ...w.estates.map((e) => e.grain), ...w.cohorts.map((e) => e.inventory), ...w.shipments.filter((e) => e.status === "transit").map((e) => e.quantity)]) actual += BigInt(q);
      for (const k of ["initialGrain", "produced", "regionalProduced"]) expected += BigInt(w.stats[k]);
      for (const k of ["consumed", "regionalConsumed", "losses", "grainExported"]) expected -= BigInt(w.stats[k]);
    }
    for (const n of s.sharedNeighbors) actual += BigInt(n.grain);
    expected -= BigInt(s.initialSharedGrain) * BigInt(s.administrations.length - 1);
    const bounded = actual <= BigInt(Number.MAX_SAFE_INTEGER) && expected <= BigInt(Number.MAX_SAFE_INTEGER) && actual >= 0 && expected >= 0;
    const commodities = {}, balances = s.administrations.map((a) => commodityBalance(a.city));
    for (const k of Object.keys(getContent(s.administrations[0].city).commodities).filter((k2) => k2 !== "grain")) {
      let a = 0, e = 0;
      for (const balance of balances) {
        const b = balance[k];
        a += b.actual;
        e += b.expected;
      }
      const contracts = s.contracts.filter((c3) => c3.commodity === k), escrow = contracts.reduce((n, c3) => n + c3.goodsEscrow, 0), out = contracts.reduce((n, c3) => n + c3.quantity, 0), incoming = contracts.filter((c3) => ["delivered", "cancelled", "expired"].includes(c3.status)).reduce((n, c3) => n + c3.quantity, 0);
      a += escrow;
      e += out - incoming;
      commodities[k] = { actual: a, expected: e, escrow, balanced: Number.isSafeInteger(a) && Number.isSafeInteger(e) && a === e };
    }
    return { balanced: bounded && actual === expected && Object.values(commodities).every((b) => b.balanced), grain: Number(actual), expected: Number(expected), grainEscrow: s.contracts.reduce((n, c3) => n + c3.grainEscrow, 0), coinEscrow: s.contracts.reduce((n, c3) => n + c3.coinEscrow, 0), freightSpent: s.freightSpent, commodities };
  }
  advance(token, request) {
    const id2 = this.#identity(token);
    if (id2 < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    if (id2 !== 0) return failure3("HOST_ONLY", "Only host controls clock");
    if (!shape4(request, ["days"]) || !integer6(request.days, 1, 360)) return failure3("MALFORMED", "Advance requires 1..360 whole days");
    return this.#run(request.days);
  }
  #shipment(c3) {
    const s = this.#state;
    if (c3.legArrival !== null && c3.leg < c3.path.length && s.day >= c3.legArrival) {
      const r = s.routes[c3.path[c3.leg]];
      c3.node = r.endpoints.find((n) => n !== c3.node);
      c3.path = c3.path.slice(c3.leg + 1);
      c3.leg = 0;
      c3.legArrival = null;
    }
    if (c3.node !== c3.buyer && c3.legArrival === null) {
      const path = this.#plan(c3.node, c3.buyer, c3.quantity, c3);
      if (path) {
        const ids = path.edges.map((e) => Number(/^r(\d+)-/.exec(e)[1]));
        if (stateHash(ids) !== stateHash(c3.path.slice(c3.leg))) c3.reroutes++;
        c3.path = [...c3.path.slice(0, c3.leg), ...ids];
        c3.legArrival = s.day + s.routes[c3.path[c3.leg]].travelDays;
        c3.arrival = Math.max(c3.arrival, s.day + path.days + c3.remaining);
      } else {
        c3.arrival = Math.max(c3.arrival, s.day + 2);
        return;
      }
    }
    if (c3.node === c3.buyer && s.day >= c3.arrival) {
      move(s.administrations[c3.buyer].city, c3.commodity, c3.goodsEscrow);
      s.administrations[c3.seller].city.treasury += c3.coinEscrow;
      c3.goodsEscrow = 0;
      c3.grainEscrow = 0;
      c3.coinEscrow = 0;
      c3.status = "delivered";
      c3.arrival = s.day;
    }
  }
  #run(days) {
    const s = this.#state;
    if (s.administrations.filter((a) => a.tokenHash).length < 2) return failure3("WAITING", "At least two administrations must join");
    if (s.day + days > 36e3 || s.journal.length + days > 5e4) return failure3("LIMIT", "Campaign history/day limit");
    for (let i = 0; i < days; i++) {
      for (const a of s.administrations) {
        if (a.tokenHash && !a.connected) {
          for (const type of ["ration", "conserve"]) if (a.city[type] !== a.routine[type] && a.city.journal.length < 1e4) command(a.city, { type, enabled: a.routine[type] });
        }
        advance(a.city, 1, { regionalEconomy: a.id === 0 });
        mapHashes.delete(a.city.map);
      }
      s.day++;
      const first = s.administrations[0].city;
      s.conditions = conditionsFor(first);
      for (const a of s.administrations) {
        a.city.weather = s.conditions.weather;
        a.city.harvestForecast = s.conditions.harvestForecast;
        a.city.disruptionUntil = Math.max(a.city.disruptionUntil, s.conditions.disruptionUntil);
      }
      for (const c3 of s.contracts) {
        if (c3.status === "proposed" && c3.expires <= s.day) this.#refund(c3, "expired");
        if (c3.status === "transit") this.#shipment(c3);
      }
      this.#record("advance", 0, { days: 1 });
    }
    return { ok: true, day: s.day };
  }
  reconnect(token, request) {
    if (request && Object.hasOwn(request, "evidenceProfile")) return failure3("INCOMPATIBLE", "Network evidence profiles are unsupported");
    if (!shape4(request, ["protocol", "version", "contentHash"]) && !shape4(request, ["protocol", "version", "contentHash", "rules"]) || !this.#compatible(request)) return failure3("INCOMPATIBLE", "Protocol, rules or active content does not match");
    const id2 = this.#identity(token);
    if (id2 < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    if (!this.#state.administrations[id2].connected) {
      if (!this.#room()) return failure3("LIMIT", "Regional journal is full");
      this.#state.administrations[id2].connected = true;
      this.#record("reconnect", id2, {});
    }
    this.#heartbeats.set(id2, Date.now());
    return this.view(token);
  }
  clock(token, request) {
    const id2 = this.#identity(token);
    if (id2 < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    if (id2 !== 0) return failure3("HOST_ONLY", "Only host controls clock");
    if (!shape4(request, ["paused", "speed"]) || typeof request.paused !== "boolean" || ![1, 2, 4, 8].includes(request.speed)) return failure3("MALFORMED", "Invalid clock policy");
    if (!this.#room()) return failure3("LIMIT", "Regional journal is full");
    this.#state.paused = request.paused;
    this.#state.speed = request.speed;
    this.#record("clock", id2, request);
    return { ok: true, day: this.#state.day, ...request };
  }
  expirePresence() {
    for (const [id2, last] of this.#heartbeats) if (Date.now() - last > 3e4 && this.#state.administrations[id2].connected && this.#room()) {
      this.#state.administrations[id2].connected = false;
      this.#record("disconnect", id2, {});
      this.#heartbeats.delete(id2);
    }
  }
  tick() {
    this.expirePresence();
    return this.#state.paused ? { ok: true, day: this.#state.day } : this.#run(this.#state.speed);
  }
  save(token) {
    const id2 = this.#identity(token);
    if (id2 < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    if (id2 !== 0) return failure3("HOST_ONLY", "Only host may export private state");
    validateRegion(this.#state);
    requireState3(this.audit().balanced, "regional grain conservation");
    const state = copy(this.#state);
    for (const a of state.administrations) delete a.city.content;
    const checksum = digest(JSON.stringify(state)), save = JSON.stringify({ format: "ager-romanus-region-save", checksum, state });
    requireState3(Buffer.byteLength(save) <= 16e6, "snapshot history exceeds 16 MB; export history before continuing");
    rememberSnapshot(checksum);
    return { ok: true, save };
  }
  static fromSave(text4) {
    requireState3(typeof text4 === "string" && Buffer.byteLength(text4) <= 16e6, "save exceeds 16 MB");
    const e = JSON.parse(text4);
    requireState3(shape4(e, ["format", "checksum", "state"]) && e.format === "ager-romanus-region-save" && e.checksum === digest(JSON.stringify(e.state)), "envelope/checksum");
    requireState3(Array.isArray(e.state?.administrations) && e.state?.origin?.content, "shared content encoding");
    for (const a of e.state.administrations) {
      requireState3(a.city && !Object.hasOwn(a.city, "content"), "duplicate content record");
      a.city.content = e.state.origin.content;
    }
    validateRegion(e.state);
    const c3 = new _CampaignServer({ seed: e.state.origin.seed, slots: e.state.origin.slots, options: { ...e.state.origin.options, content: e.state.origin.content } });
    c3.#state = e.state;
    c3.#authorityHash = null;
    requireState3(c3.audit().balanced, "regional grain conservation");
    if (!verifiedSnapshots.has(e.checksum)) {
      const verified = _CampaignServer.playReplay(JSON.stringify({ format: "ager-romanus-region-replay", regionVersion: 2, origin: e.state.origin, journal: e.state.journal, checkpoints: e.state.checkpoints, hash: c3.hash() }));
      requireState3(verified.hash() === c3.hash() && verified.#state.administrations.every((a, id2) => stateHash(a.city.journal) === stateHash(c3.#state.administrations[id2].city.journal)), "replay state/municipal journal");
    }
    rememberSnapshot(e.checksum);
    const shared = c3.#state.sharedNeighbors;
    for (const a of c3.#state.administrations) {
      a.city = loadWorld(saveWorld(a.city));
      a.city.neighbors = shared;
      if (a.connected) c3.#heartbeats.set(a.id, Date.now());
    }
    return c3;
  }
  load(token, request) {
    const id2 = this.#identity(token);
    if (id2 < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    if (id2 !== 0) return failure3("HOST_ONLY", "Only host may restore");
    if (!shape4(request, ["save"]) || typeof request.save !== "string") return failure3("MALFORMED", "Expected regional save string");
    try {
      const c3 = _CampaignServer.fromSave(request.save);
      if (c3.#state.administrations[0].tokenHash !== digest(token)) return failure3("SESSION_MISMATCH", "Restore other campaign with operator CLI");
      this.#state = c3.#state;
      this.#authorityHash = c3.#authorityHash;
      this.#heartbeats = c3.#heartbeats;
      return { ok: true, day: this.#state.day };
    } catch (e) {
      return failure3("INVALID_SAVE", e.message);
    }
  }
  exportReplay(token) {
    const id2 = this.#identity(token);
    if (id2 < 0) return failure3("UNAUTHORIZED", "A valid session token is required");
    if (id2 !== 0) return failure3("HOST_ONLY", "Only host may export regional private history");
    const s = this.#state;
    return { ok: true, replay: JSON.stringify({ format: "ager-romanus-region-replay", regionVersion: 2, origin: s.origin, journal: s.journal, checkpoints: s.checkpoints, hash: this.hash() }) };
  }
  static playReplay(text4) {
    requireState3(typeof text4 === "string" && Buffer.byteLength(text4) <= 16e6, "replay size");
    const e = JSON.parse(text4);
    requireState3(shape4(e, ["format", "regionVersion", "origin", "journal", "checkpoints", "hash"]) && e.format === "ager-romanus-region-replay" && e.regionVersion === 2 && Array.isArray(e.journal) && e.journal.length <= 5e4, "replay envelope");
    requireState3(shape4(e.origin, ["seed", "slots", "options", "content"]), "replay origin");
    const c3 = new _CampaignServer({ seed: e.origin.seed, slots: e.origin.slots, options: { ...e.origin.options, content: e.origin.content } }), tokens = [];
    let days = 0;
    for (const [seq, event] of e.journal.entries()) {
      requireState3(shape4(event, ["seq", "day", "type", "slot", "data", "hash"]) && event.seq === seq && integer6(event.slot, 0, e.origin.slots - 1), "replay event");
      let result;
      if (event.type === "join") {
        result = c3.join({ ...c3.compatibility(), ...event.data });
        if (result.ok) tokens[result.slot] = result.token;
        requireState3(result.slot === event.slot, "join order");
      } else if (event.type === "advance") {
        days += event.data.days;
        requireState3(days <= 36e3, "replay work budget");
        result = c3.advance(tokens[event.slot], event.data);
      } else if (event.type === "reconnect") result = c3.reconnect(tokens[event.slot], c3.compatibility());
      else if (["command", "propose", "accept", "cancel", "clock", "routine", "disconnect", "routePolicy"].includes(event.type)) result = c3[event.type](tokens[event.slot], event.data);
      else requireState3(false, "unknown replay event");
      requireState3(result.ok && c3.#state.day === event.day && c3.hash() === event.hash, "replay event/hash mismatch");
    }
    requireState3(c3.hash() === e.hash && stateHash(c3.#state.checkpoints) === stateHash(e.checkpoints), "replay final/checkpoints");
    return c3;
  }
  hash() {
    return this.#authorityHash ??= canonicalHash2(this.#state);
  }
};

// src/server.js
var fail10 = (code, message) => ({ ok: false, code, message });
var statusFor = (result) => result.ok ? 200 : { UNAUTHORIZED: 401, HOST_ONLY: 403, AUTHORITY: 403, FULL: 409, INCOMPATIBLE: 409, SESSION_MISMATCH: 409, STATUS: 409, CAPACITY: 409, STOCK: 409, FUNDS: 409, WAITING: 409 }[result.code] ?? 400;
function send(res, status, data, close = false) {
  if (res.writableEnded || res.destroyed) return;
  if (close) res.setHeader("Connection", "close");
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" });
  res.end(JSON.stringify(data));
}
function readBody(req, limit) {
  return new Promise((resolveBody, reject) => {
    const rejectWith = (status, code, message) => reject(Object.assign(new Error(message), { status, code }));
    if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers["content-type"] ?? "")) return rejectWith(415, "CONTENT_TYPE", "Use application/json");
    if (req.headers["content-encoding"] && req.headers["content-encoding"] !== "identity") return rejectWith(415, "CONTENT_ENCODING", "Compressed bodies are not accepted");
    if (req.headers["content-length"] && (!/^\d+$/.test(req.headers["content-length"]) || Number(req.headers["content-length"]) > limit)) return rejectWith(413, "TOO_LARGE", "Request body exceeds its byte limit");
    let size = 0, chunks = [], stopped = false;
    req.on("data", (chunk) => {
      if (stopped) return;
      size += chunk.length;
      if (size > limit) {
        stopped = true;
        chunks = [];
        rejectWith(413, "TOO_LARGE", "Request body exceeds its byte limit");
      } else chunks.push(chunk);
    });
    req.on("end", () => {
      if (stopped) return;
      try {
        resolveBody(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        rejectWith(400, "MALFORMED", "Body is not valid JSON");
      }
    });
    req.on("error", () => rejectWith(400, "READ_ERROR", "Request body could not be read"));
    req.on("aborted", () => rejectWith(400, "READ_ERROR", "Request was aborted"));
  });
}
function validOrigin(origin) {
  const url = new URL(origin);
  if (!["http:", "https:"].includes(url.protocol) || url.origin !== origin || url.username || url.password) throw new Error("An allowed origin must be one exact http(s) origin, not a wildcard or path");
  return origin;
}
function createCampaignHttpServer({ campaign = new CampaignServer(), allowedOrigins = [], realtime = false, tickMilliseconds = 1e3 } = {}) {
  if (!(campaign instanceof CampaignServer)) throw new Error("Expected a CampaignServer");
  if (!Array.isArray(allowedOrigins)) throw new Error("Allowed origins must be an array");
  const origins = new Set(allowedOrigins.map(validOrigin));
  if (!Number.isSafeInteger(tickMilliseconds) || tickMilliseconds < 25 || tickMilliseconds > 6e4) throw new Error("Tick interval must be 25..60000 ms");
  const server = createServer({ requestTimeout: 1e4, headersTimeout: 5e3, keepAliveTimeout: 1e3, maxHeaderSize: 8192 }, async (req, res) => {
    try {
      if (!req.url || req.url.length > 1024) return send(res, 414, fail10("URL", "Request target is too long"), true);
      const origin = req.headers.origin;
      if (origin && !origins.has(origin)) return send(res, 403, fail10("ORIGIN", "Browser origin is not allowed"), true);
      if (origin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
      }
      if (req.method === "OPTIONS") {
        res.writeHead(204, { "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "600" });
        res.end();
        return;
      }
      const url = new URL(req.url, "http://127.0.0.1");
      if (url.search) return send(res, 400, fail10("URL", "Query parameters, including query-string credentials, are not accepted"), true);
      const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization ?? "")?.[1];
      if (req.method === "GET" && url.pathname === "/hello") return send(res, 200, { ok: true, ...campaign.compatibility(), minAdministrations: 2, maxAdministrations: 8, scope: "trusted-lan-regional" });
      if (req.method === "GET" && url.pathname === "/state") {
        const result2 = campaign.view(token);
        return send(res, statusFor(result2), result2);
      }
      if (req.method === "GET" && url.pathname === "/save") {
        const result2 = campaign.save(token);
        return send(res, statusFor(result2), result2);
      }
      if (req.method === "GET" && url.pathname === "/replay") {
        const result2 = campaign.exportReplay(token);
        return send(res, statusFor(result2), result2);
      }
      const methods = /* @__PURE__ */ new Map([["/join", "join"], ["/reconnect", "reconnect"], ["/heartbeat", "heartbeat"], ["/disconnect", "disconnect"], ["/routine", "routine"], ["/route-policy", "routePolicy"], ["/command", "command"], ["/trade/propose", "propose"], ["/trade/accept", "accept"], ["/trade/cancel", "cancel"], ["/advance", "advance"], ["/clock", "clock"], ["/load", "load"]]);
      if (req.method !== "POST" || !methods.has(url.pathname)) return send(res, 404, fail10("NOT_FOUND", "Unknown API route"), true);
      if (url.pathname !== "/join") {
        const auth = campaign.authorization(token);
        if (!auth.ok) return send(res, 401, auth, true);
        if (["/advance", "/clock", "/load"].includes(url.pathname) && !auth.own.host) return send(res, 403, fail10("HOST_ONLY", "Only the host may perform this operation"), true);
      }
      const body = await readBody(req, url.pathname === "/load" ? 2e7 : 16384);
      const method = methods.get(url.pathname);
      const result = method === "join" ? campaign.join(body) : campaign[method](token, body);
      send(res, statusFor(result), result);
    } catch (error) {
      send(res, error.status ?? 500, fail10(error.code ?? "INTERNAL", error.status ? error.message : "Server rejected this request"), true);
      req.resume();
    }
  });
  server.maxHeadersCount = 32;
  const presenceTimer = setInterval(() => campaign.expirePresence(), 1e4);
  presenceTimer.unref();
  server.on("close", () => clearInterval(presenceTimer));
  if (realtime) {
    const timer = setInterval(() => campaign.tick(), tickMilliseconds);
    timer.unref();
    server.on("close", () => clearInterval(timer));
  }
  return server;
}
function parseServerArgs(args) {
  const config = { host: "127.0.0.1", port: 4174, slots: 2, seed: 240, load: null, origins: [], realtime: false, help: false };
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (flag === "--evidence-profile") throw new Error("Network evidence profiles are unsupported; omit --evidence-profile");
    if (flag === "--help") {
      config.help = true;
      continue;
    }
    if (flag === "--realtime") {
      config.realtime = true;
      continue;
    }
    if (flag === "--immersive") {
      config.immersive = true;
      continue;
    }
    if (flag === "--expanded") {
      config.expanded = true;
      continue;
    }
    if (!["--host", "--port", "--slots", "--seed", "--load", "--origin", "--mod", "--profile", "--scenario", "--rules"].includes(flag)) throw new Error(`Unknown option ${flag}`);
    const value = args[++i];
    if (!value || value.startsWith("--")) throw new Error(`Missing value for ${flag}`);
    if (value.length > 4096) throw new Error("Option value is too long");
    if (flag === "--mod") (config.mods ??= []).push(value);
    else if (flag === "--origin") config.origins.push(validOrigin(value));
    else if (["--port", "--slots", "--seed"].includes(flag)) {
      if (!/^\d+$/.test(value)) throw new Error(`Expected a whole number for ${flag}`);
      config[flag.slice(2)] = Number(value);
    } else config[flag.slice(2)] = value;
  }
  for (const [key, min, max2] of [["port", 0, 65535], ["slots", 2, 8], ["seed", 0, 4294967295]]) if (!Number.isSafeInteger(config[key]) || config[key] < min || config[key] > max2) throw new Error(`${key} must be ${min}..${max2}`);
  if (config.rules !== void 0 && !["classic", "living"].includes(config.rules)) throw new Error("rules must be classic or living");
  return config;
}
async function localBytes(path, limit) {
  if (typeof path !== "string" || !path || path.length > 4096 || /^[a-z]+:\/\//i.test(path)) throw new Error("Expected an explicit local file");
  const file = await open2(resolve(path), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > limit) throw new Error("Local input is not a bounded regular file");
    const bytes = Buffer.alloc(limit + 1);
    let size = 0;
    while (size <= limit) {
      const { bytesRead } = await file.read(bytes, size, bytes.length - size, null);
      if (!bytesRead) break;
      size += bytesRead;
    }
    if (size > limit) throw new Error("Local input exceeded its byte limit");
    return bytes.subarray(0, size);
  } finally {
    await file.close();
  }
}
async function loadServerCampaign(config) {
  if (Object.hasOwn(config, "contractRevision")) throw new Error("Network contract revisions are unsupported");
  if (config.evidenceProfile !== void 0) throw new Error("Network evidence profiles are unsupported");
  if (config.load) {
    if (config.profile || config.mods?.length || config.scenario || config.immersive || config.expanded || config.rules !== void 0) throw new Error("--load uses embedded definitions; do not combine it with content overrides");
    return CampaignServer.fromSave((await localBytes(config.load, 16e6)).toString("utf8"));
  }
  let mods = [...config.mods ?? []], options = {};
  if (config.profile) {
    const profile = JSON.parse((await localBytes(config.profile, 65536)).toString("utf8"));
    if (profile?.options && Object.hasOwn(profile.options, "contractRevision")) throw new Error("Network contract revisions are unsupported");
    if (profile?.options && Object.hasOwn(profile.options, "evidenceProfile")) throw new Error("Network evidence profiles are unsupported");
    if (!profile || Array.isArray(profile) || Object.keys(profile).sort().join(" ") !== "mods options" || !Array.isArray(profile.mods) || profile.mods.length > 32 || !profile.options || Array.isArray(profile.options) || Object.keys(profile.options).some((k) => !["scenario", "historyMode", "climate", "rules"].includes(k))) throw new Error("Profile must contain only mods and core scenario options");
    if (profile.mods.some((p) => typeof p !== "string" || !p || p.length > 4096 || /^[a-z]+:/i.test(p))) throw new Error("Profile mods must be local paths");
    mods = [...profile.mods.map((p) => resolve(dirname(resolve(config.profile)), p)), ...mods];
    options = profile.options;
  }
  if (mods.length > 32) throw new Error("At most 32 local packs");
  const packs = [];
  for (const path of mods) packs.push(readContentPack(new Uint8Array(await localBytes(path, 8 * 1024 * 1024))));
  if (config.scenario) options = { ...options, scenario: config.scenario };
  const rules = config.rules ?? options.rules;
  if (rules !== void 0 && !["classic", "living"].includes(rules)) throw new Error("rules must be classic or living");
  options = { ...options };
  delete options.rules;
  if (rules === "living") options.rules = rules;
  const content = resolveContent(packs);
  return new CampaignServer({ slots: config.slots, seed: config.seed, options: { ...options, content: config.expanded ? expandedContent(frontierContent(bundledContent(content))) : config.immersive ? bundledContent(content) : content } });
}
async function main() {
  const config = parseServerArgs(process.argv.slice(2));
  if (config.help) {
    console.log("Usage: node src/server.js [--host 127.0.0.1] [--port 4174] [--slots 2..8] [--seed 240] [--load region.json] [--mod pack.rmod] [--profile profile.json] [--scenario colony] [--rules classic|living] [--immersive|--expanded] [--origin http://127.0.0.1:4173] [--realtime]\nUse --immersive for the 1.8 catalogue (Ostia, Sicily), --expanded for the current catalogue (large frontier maps and waterfront works), and --rules living for Living mechanics (default: classic). Mixed rules and explicit evidenceProfile/contractRevision campaigns are unsupported in network mode. Keep the listener on a trusted LAN.");
    return;
  }
  const campaign = await loadServerCampaign(config);
  const server = createCampaignHttpServer({ campaign, allowedOrigins: config.origins, realtime: config.realtime });
  server.on("error", (error) => {
    console.error(`Server error: ${error.code ?? "STARTUP"}`);
    process.exitCode = 1;
  });
  server.listen(config.port, config.host, () => console.log(`Ager Romanus trusted-LAN prototype listening on ${config.host}:${server.address().port}; clock ${config.realtime ? "timer enabled (initially paused for new campaigns)" : "manual"}.`));
  for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => server.close());
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main().catch((error) => {
  console.error(`Server startup failed: ${error.message}`);
  process.exitCode = 1;
});
export {
  createCampaignHttpServer,
  loadServerCampaign,
  parseServerArgs
};
