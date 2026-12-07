/*
  Bike catalog: popular bikes (with a Bangladesh / South Asia focus) and their key specs.

  - HMBikes.search(query, limit) -> ranked suggestions for the profile search box
  - HMBikes.find(name)           -> catalog entry for a saved bike name (used by the carousel)

  No database change is needed: the profile page saves the catalog's exact bike name,
  and the carousel looks the specs up again by that name.

  Figures are approximate, taken from manufacturer-style published numbers.
  To add a bike, add one B(...) line below. Keep `name` and `engine` at 30 characters
  or fewer (the database fields for bike model and engine are limited to 30).

  B(make, model, firstYear, lastYear|null, cc, engine, power, torque, topSpeed, mileage, weight, tank, gearbox, aliases)
*/
(function () {
  'use strict';

  const LIST = [];

  function B(make, model, y1, y2, cc, engine, power, torque, top, mileage, weight, tank, gearbox, aliases) {
    LIST.push({
      name: make + ' ' + model,
      make: make,
      model: model,
      years: [y1, y2],
      cc: cc,
      engine: engine,
      power: power,
      torque: torque,
      top: top,
      mileage: mileage,
      weight: weight,
      tank: tank,
      gearbox: gearbox,
      aliases: aliases || []
    });
  }

  // ---------- Yamaha ----------
  B('Yamaha', 'R15 V3', 2018, 2020, '155 cc', 'Liquid-cooled 155 cc', '19.3 PS', '14.7 Nm', '136 km/h', '~40 km/l', '142 kg', '11 L', '6-speed', ['r15', 'r15v3']);
  B('Yamaha', 'R15 V4', 2021, null, '155 cc', 'Liquid-cooled 155 cc', '18.4 PS', '14.2 Nm', '140 km/h', '~40 km/l', '141 kg', '11 L', '6-speed', ['r15', 'r15v4']);
  B('Yamaha', 'R15M', 2021, null, '155 cc', 'Liquid-cooled 155 cc', '18.4 PS', '14.2 Nm', '140 km/h', '~40 km/l', '142 kg', '11 L', '6-speed', ['r15', 'r15 m']);
  B('Yamaha', 'FZ-S V3', 2018, 2021, '149 cc', 'Air-cooled 149 cc', '12.4 PS', '13.3 Nm', '115 km/h', '~45 km/l', '135 kg', '13 L', '5-speed', ['fz', 'fzs', 'fz s', 'fz v3']);
  B('Yamaha', 'FZS FI V4', 2021, null, '149 cc', 'Air-cooled 149 cc', '12.4 PS', '13.3 Nm', '115 km/h', '~45 km/l', '138 kg', '13 L', '5-speed', ['fz', 'fzs', 'fz s', 'fz v4']);
  B('Yamaha', 'FZ25', 2017, null, '249 cc', 'Air-cooled 249 cc', '20.5 PS', '20.1 Nm', '135 km/h', '~35 km/l', '148 kg', '14 L', '5-speed', ['fz 25', 'fz250']);
  B('Yamaha', 'MT-15', 2019, null, '155 cc', 'Liquid-cooled 155 cc', '18.4 PS', '14.1 Nm', '135 km/h', '~40 km/l', '141 kg', '10 L', '6-speed', ['mt15', 'mt 15']);
  B('Yamaha', 'YZF-R3', 2015, null, '321 cc', 'Parallel twin 321 cc', '42 PS', '29.5 Nm', '180 km/h', '~25 km/l', '169 kg', '14 L', '6-speed', ['r3', 'yzf r3']);
  B('Yamaha', 'MT-07', 2014, null, '689 cc', 'Parallel twin 689 cc', '73.4 PS', '68 Nm', '200 km/h', '~20 km/l', '184 kg', '14 L', '6-speed', ['mt07', 'mt 07']);
  B('Yamaha', 'MT-09', 2014, null, '890 cc', 'Inline-3 890 cc', '119 PS', '93 Nm', '220 km/h', '~18 km/l', '189 kg', '14 L', '6-speed', ['mt09', 'mt 09']);
  B('Yamaha', 'YZF-R6', 2008, 2020, '599 cc', 'Liquid-cooled inline-4 599 cc', '118 PS', '61.7 Nm', '260 km/h', '~15 km/l', '190 kg', '17 L', '6-speed', ['r6', 'yzf r6']);
  B('Yamaha', 'YZF-R1', 2015, null, '998 cc', 'Inline-4 998 cc', '200 PS', '113 Nm', '299 km/h', '~14 km/l', '201 kg', '17 L', '6-speed', ['r1', 'yzf r1']);

  // ---------- Honda ----------
  B('Honda', 'CB Hornet 160R', 2016, null, '163 cc', 'Air-cooled 163 cc', '15.7 PS', '14.8 Nm', '120 km/h', '~45 km/l', '142 kg', '12 L', '5-speed', ['hornet', 'hornet 160', 'cb hornet']);
  B('Honda', 'CBR150R', 2014, null, '149 cc', 'Liquid-cooled 149 cc', '17 PS', '13.1 Nm', '140 km/h', '~35 km/l', '137 kg', '12 L', '6-speed', ['cbr', 'cbr 150']);
  B('Honda', 'X-Blade', 2018, null, '163 cc', 'Air-cooled 163 cc', '13.9 PS', '13.9 Nm', '115 km/h', '~47 km/l', '140 kg', '12 L', '5-speed', ['xblade', 'x blade']);
  B('Honda', 'CB Unicorn 160', 2016, null, '163 cc', 'Air-cooled 163 cc', '13 PS', '14 Nm', '110 km/h', '~55 km/l', '138 kg', '13 L', '5-speed', ['unicorn', 'unicorn 160']);
  B('Honda', 'SP 125', 2018, null, '124 cc', 'Air-cooled 124 cc', '10.7 PS', '10.9 Nm', '100 km/h', '~60 km/l', '116 kg', '11 L', '5-speed', ['sp125', 'sp 125']);
  B('Honda', 'Shine 125', 2009, null, '124 cc', 'Air-cooled 124 cc', '10.7 PS', '11 Nm', '100 km/h', '~60 km/l', '114 kg', '10.5 L', '5-speed', ['shine']);
  B('Honda', 'CBR650R', 2019, null, '649 cc', 'Inline-4 649 cc', '95 PS', '64 Nm', '220 km/h', '~20 km/l', '207 kg', '15.4 L', '6-speed', ['cbr 650', 'cbr650']);
  B('Honda', 'CBR1000RR-R', 2020, null, '1,000 cc', 'Inline-4 1,000 cc', '217 PS', '113 Nm', '299 km/h', '~12 km/l', '201 kg', '16 L', '6-speed', ['fireblade', 'cbr1000', 'cbr 1000', 'cbr1000rr']);

  // ---------- Suzuki ----------
  B('Suzuki', 'Gixxer 155', 2014, null, '155 cc', 'Air-cooled 155 cc', '13.4 PS', '13.8 Nm', '120 km/h', '~45 km/l', '135 kg', '12 L', '5-speed', ['gixxer', 'gixer']);
  B('Suzuki', 'Gixxer SF 155', 2015, null, '155 cc', 'Air-cooled 155 cc', '13.4 PS', '13.8 Nm', '120 km/h', '~45 km/l', '140 kg', '12 L', '5-speed', ['gixxer', 'gixer', 'gixxer sf', 'sf']);
  B('Suzuki', 'Gixxer SF 250', 2019, null, '249 cc', 'Oil-cooled 249 cc', '26.5 PS', '22.2 Nm', '140 km/h', '~35 km/l', '161 kg', '12 L', '6-speed', ['gixxer', 'gixer', 'gixxer 250', 'sf 250']);
  B('Suzuki', 'GSX-R150', 2017, null, '147 cc', 'Liquid-cooled 147 cc', '19.2 PS', '14 Nm', '140 km/h', '~35 km/l', '131 kg', '11 L', '6-speed', ['gsxr', 'gsx r', 'gsxr150']);
  B('Suzuki', 'GSX-S150', 2017, null, '147 cc', 'Liquid-cooled 147 cc', '19.2 PS', '14 Nm', '135 km/h', '~35 km/l', '131 kg', '11 L', '6-speed', ['gsxs', 'gsx s', 'gsxs150']);
  B('Suzuki', 'Intruder 150', 2017, null, '155 cc', 'Air-cooled 155 cc', '14.8 PS', '14 Nm', '120 km/h', '~45 km/l', '150 kg', '11 L', '5-speed', ['intruder']);
  B('Suzuki', 'Hayabusa', 1999, null, '1,340 cc', 'Inline-4 1,340 cc', '190 PS', '150 Nm', '299 km/h', '~12 km/l', '264 kg', '20 L', '6-speed', ['busa', 'gsx1300r', 'gsx 1300']);

  // ---------- Bajaj ----------
  B('Bajaj', 'Pulsar 150', 2001, null, '150 cc', 'Air-cooled 150 cc', '14 PS', '13.25 Nm', '115 km/h', '~50 km/l', '144 kg', '15 L', '5-speed', ['pulsar', 'pulsar150']);
  B('Bajaj', 'Pulsar 220F', 2007, null, '220 cc', 'Air/oil-cooled 220 cc', '20.4 PS', '18.55 Nm', '135 km/h', '~40 km/l', '150 kg', '15 L', '5-speed', ['pulsar', '220f', 'pulsar 220']);
  B('Bajaj', 'Pulsar N160', 2022, null, '165 cc', 'Oil-cooled 165 cc', '16 PS', '14.65 Nm', '120 km/h', '~45 km/l', '154 kg', '14 L', '5-speed', ['pulsar', 'n160']);
  B('Bajaj', 'Pulsar NS160', 2012, null, '160 cc', 'Oil-cooled 160 cc', '17.2 PS', '14.6 Nm', '125 km/h', '~40 km/l', '143 kg', '12 L', '5-speed', ['pulsar', 'ns160', 'ns 160']);
  B('Bajaj', 'Pulsar NS200', 2012, null, '200 cc', 'Liquid-cooled 200 cc', '24.5 PS', '18.7 Nm', '140 km/h', '~35 km/l', '154 kg', '12 L', '6-speed', ['pulsar', 'ns200', 'ns 200']);
  B('Bajaj', 'Pulsar RS200', 2015, null, '200 cc', 'Liquid-cooled 200 cc', '24.5 PS', '18.7 Nm', '140 km/h', '~35 km/l', '166 kg', '13 L', '6-speed', ['pulsar', 'rs200', 'rs 200']);
  B('Bajaj', 'Pulsar N250', 2021, null, '249 cc', 'Oil-cooled 249 cc', '24.5 PS', '21.5 Nm', '140 km/h', '~35 km/l', '162 kg', '14 L', '5-speed', ['pulsar', 'n250']);
  B('Bajaj', 'Dominar 400', 2016, null, '373 cc', 'Liquid-cooled 373 cc', '40 PS', '35 Nm', '148 km/h', '~28 km/l', '193 kg', '13 L', '6-speed', ['dominar']);
  B('Bajaj', 'Discover 125', 2012, null, '125 cc', 'Air-cooled 125 cc', '11 PS', '11 Nm', '100 km/h', '~60 km/l', '118 kg', '8 L', '5-speed', ['discover']);

  // ---------- TVS ----------
  B('TVS', 'Apache RTR 160 4V', 2018, null, '160 cc', 'Oil-cooled 160 cc', '17.5 PS', '14.7 Nm', '114 km/h', '~45 km/l', '145 kg', '12 L', '5-speed', ['apache', 'rtr', 'rtr 160', 'apache 160']);
  B('TVS', 'Apache RTR 180', 2012, null, '177 cc', 'Air-cooled 177 cc', '16.5 PS', '15.5 Nm', '115 km/h', '~45 km/l', '138 kg', '12 L', '5-speed', ['apache', 'rtr', 'rtr 180', 'apache 180']);
  B('TVS', 'Apache RTR 200 4V', 2016, null, '198 cc', 'Oil-cooled 198 cc', '20.5 PS', '17.25 Nm', '129 km/h', '~35 km/l', '152 kg', '12 L', '5-speed', ['apache', 'rtr', 'rtr 200', 'apache 200']);
  B('TVS', 'Apache RR 310', 2017, null, '312 cc', 'Liquid-cooled 312 cc', '34 PS', '27.3 Nm', '160 km/h', '~30 km/l', '174 kg', '11 L', '6-speed', ['apache', 'rr310', 'rr 310']);
  B('TVS', 'Raider 125', 2021, null, '125 cc', 'Air/oil-cooled 125 cc', '11.4 PS', '11.2 Nm', '99 km/h', '~60 km/l', '123 kg', '10 L', '5-speed', ['raider']);

  // ---------- Hero ----------
  B('Hero', 'Xtreme 160R', 2020, null, '163 cc', 'Air-cooled 163 cc', '15.2 PS', '14 Nm', '117 km/h', '~45 km/l', '138 kg', '12 L', '5-speed', ['xtreme', 'xtreme 160']);
  B('Hero', 'Splendor Plus', 2000, null, '97 cc', 'Air-cooled 97 cc', '8 PS', '8 Nm', '87 km/h', '~70 km/l', '112 kg', '9.8 L', '4-speed', ['splendor']);

  // ---------- KTM ----------
  B('KTM', 'Duke 125', 2018, null, '125 cc', 'Liquid-cooled 125 cc', '14.5 PS', '12 Nm', '110 km/h', '~35 km/l', '159 kg', '13.4 L', '6-speed', ['duke']);
  B('KTM', 'Duke 200', 2012, null, '200 cc', 'Liquid-cooled 200 cc', '25 PS', '19.5 Nm', '135 km/h', '~30 km/l', '159 kg', '13.4 L', '6-speed', ['duke']);
  B('KTM', 'Duke 250', 2017, null, '249 cc', 'Liquid-cooled 249 cc', '31 PS', '25 Nm', '150 km/h', '~30 km/l', '168 kg', '14 L', '6-speed', ['duke']);
  B('KTM', 'Duke 390', 2013, null, '373 cc', 'Liquid-cooled 373 cc', '43 PS', '37 Nm', '167 km/h', '~28 km/l', '172 kg', '13.4 L', '6-speed', ['duke']);
  B('KTM', 'RC 200', 2014, null, '200 cc', 'Liquid-cooled 200 cc', '25 PS', '19.2 Nm', '140 km/h', '~30 km/l', '160 kg', '10 L', '6-speed', ['rc', 'rc200']);
  B('KTM', 'RC 390', 2014, null, '373 cc', 'Liquid-cooled 373 cc', '43 PS', '37 Nm', '170 km/h', '~28 km/l', '172 kg', '13.7 L', '6-speed', ['rc', 'rc390']);

  // ---------- Royal Enfield ----------
  B('Royal Enfield', 'Classic 350', 2021, null, '349 cc', 'Air-oil cooled 349 cc', '20.2 PS', '27 Nm', '120 km/h', '~35 km/l', '195 kg', '13 L', '5-speed', ['classic', 're classic', 'enfield']);
  B('Royal Enfield', 'Hunter 350', 2022, null, '349 cc', 'Air-oil cooled 349 cc', '20.2 PS', '27 Nm', '114 km/h', '~36 km/l', '177 kg', '13 L', '5-speed', ['hunter', 're hunter', 'enfield']);
  B('Royal Enfield', 'Bullet 350', 2023, null, '349 cc', 'Air-oil cooled 349 cc', '20.2 PS', '27 Nm', '110 km/h', '~35 km/l', '195 kg', '13 L', '5-speed', ['bullet', 're bullet', 'enfield']);
  B('Royal Enfield', 'Meteor 350', 2020, null, '349 cc', 'Air-oil cooled 349 cc', '20.2 PS', '27 Nm', '117 km/h', '~35 km/l', '191 kg', '15 L', '5-speed', ['meteor', 're meteor', 'enfield']);
  B('Royal Enfield', 'Himalayan 411', 2016, 2023, '411 cc', 'Air-cooled 411 cc', '24.3 PS', '32 Nm', '130 km/h', '~30 km/l', '199 kg', '15 L', '5-speed', ['himalayan', 'enfield']);
  B('Royal Enfield', 'Himalayan 450', 2023, null, '452 cc', 'Liquid-cooled 452 cc', '40 PS', '40 Nm', '145 km/h', '~30 km/l', '196 kg', '17 L', '6-speed', ['himalayan', 'enfield']);
  B('Royal Enfield', 'Interceptor 650', 2018, null, '648 cc', 'Air-oil cooled twin 648 cc', '47 PS', '52 Nm', '160 km/h', '~25 km/l', '202 kg', '13.7 L', '6-speed', ['interceptor', 'enfield', '650']);
  B('Royal Enfield', 'Continental GT', 2018, null, '648 cc', 'Air-oil cooled twin 648 cc', '47 PS', '52 Nm', '170 km/h', '~25 km/l', '198 kg', '12.5 L', '6-speed', ['continental', 'gt 650', 'continental gt 650', 'enfield', '650']);

  // ---------- Kawasaki ----------
  B('Kawasaki', 'Ninja 300', 2013, 2017, '296 cc', 'Parallel twin 296 cc', '39 PS', '27 Nm', '182 km/h', '~25 km/l', '172 kg', '17 L', '6-speed', ['ninja', 'ninja300']);
  B('Kawasaki', 'Ninja 400', 2018, null, '399 cc', 'Parallel twin 399 cc', '49 PS', '38 Nm', '190 km/h', '~25 km/l', '167 kg', '14 L', '6-speed', ['ninja', 'ninja400']);
  B('Kawasaki', 'Ninja 650', 2017, null, '649 cc', 'Parallel twin 649 cc', '68 PS', '64 Nm', '210 km/h', '~22 km/l', '193 kg', '15 L', '6-speed', ['ninja', 'ninja650']);
  B('Kawasaki', 'Ninja ZX-10R', 2016, null, '998 cc', 'Inline-4 998 cc', '203 PS', '114.9 Nm', '299 km/h', '~14 km/l', '207 kg', '17 L', '6-speed', ['ninja', 'zx10r', 'zx 10r', 'zx10']);
  B('Kawasaki', 'Z650', 2017, null, '649 cc', 'Parallel twin 649 cc', '68 PS', '64 Nm', '200 km/h', '~22 km/l', '187 kg', '15 L', '6-speed', ['z 650', 'z650']);
  B('Kawasaki', 'Z900', 2017, null, '948 cc', 'Inline-4 948 cc', '125 PS', '98.6 Nm', '230 km/h', '~18 km/l', '212 kg', '17 L', '6-speed', ['z 900', 'z900']);

  // ---------- Premium / others ----------
  B('Ducati', 'Panigale V4', 2018, null, '1,103 cc', 'V4 1,103 cc', '215.5 PS', '124 Nm', '299 km/h', '~12 km/l', '198 kg', '16 L', '6-speed', ['panigale', 'v4']);
  B('Ducati', 'Monster', 2021, null, '937 cc', 'V-twin 937 cc', '111 PS', '93 Nm', '220 km/h', '~17 km/l', '188 kg', '14 L', '6-speed', ['monster 937']);
  B('BMW', 'S 1000 RR', 2009, null, '999 cc', 'Inline-4 999 cc', '207 PS', '113 Nm', '299 km/h', '~15 km/l', '197 kg', '16.5 L', '6-speed', ['s1000rr', 's1000 rr', 'bmw s1000']);
  B('BMW', 'G 310 R', 2016, null, '313 cc', 'Liquid-cooled 313 cc', '34 PS', '28 Nm', '143 km/h', '~30 km/l', '158 kg', '11 L', '6-speed', ['g310r', 'g310 r', 'bmw g310']);
  B('Triumph', 'Speed 400', 2023, null, '398 cc', 'Liquid-cooled 398 cc', '40 PS', '37.5 Nm', '150 km/h', '~30 km/l', '170 kg', '13 L', '6-speed', ['speed400', 'speed 400']);

  // ---------- helpers ----------
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const compact = s => norm(s).replace(/ /g, '');

  LIST.forEach(b => {
    b.key = compact(b.name);
    const words = norm([b.make, b.model, b.cc, b.aliases.join(' ')].join(' ')).split(' ');
    b.words = Array.from(new Set(words.filter(Boolean)));
    b.hay = compact([b.name, b.aliases.join(' '), b.cc].join(' '));
  });

  const BY_KEY = new Map();
  LIST.forEach(b => BY_KEY.set(b.key, b));

  // Model name without the make (e.g. "R15 V4") is accepted too, but only when it is unambiguous.
  const BY_MODEL = new Map();
  LIST.forEach(b => {
    const k = compact(b.model);
    BY_MODEL.set(k, BY_MODEL.has(k) ? null : b);
  });

  function find(name) {
    const k = compact(name);
    if (!k) return null;
    return BY_KEY.get(k) || BY_MODEL.get(k) || null;
  }

  function search(query, limit) {
    const max = typeof limit === 'number' ? limit : 8;
    const tokens = norm(query).split(' ').filter(Boolean);
    if (!tokens.length) return [];
    const whole = tokens.join('');

    const scored = [];
    LIST.forEach(b => {
      let score = 0;
      for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (b.words.some(w => w === t)) score += 4;
        else if (b.words.some(w => w.startsWith(t))) score += 3;
        else if (t.length >= 4 && b.hay.includes(t)) score += 1; // short tokens must match a word start (avoids "r15" matching "gsxr150")
        else { score = -1; break; }
      }
      if (score < 0) return;
      if (b.key.startsWith(whole)) score += 3;
      else if (b.key.includes(whole)) score += 1;
      scored.push({ b: b, score: score });
    });

    scored.sort((x, y) => (y.score - x.score) || x.b.name.localeCompare(y.b.name));
    return scored.slice(0, max).map(s => s.b);
  }

  // "2021–present" / "2018–2020" for the suggestion list
  function yearRange(b) {
    const y1 = b.years[0];
    const y2 = b.years[1];
    if (!y2) return y1 + '–present';
    return y1 === y2 ? String(y1) : y1 + '–' + y2;
  }

  // Default year when a bike is picked: newest model year (never in the future)
  function defaultYear(b) {
    const now = new Date().getFullYear();
    const last = b.years[1] || now;
    return String(Math.min(last, now));
  }

  window.HMBikes = {
    list: LIST,
    search: search,
    find: find,
    yearRange: yearRange,
    defaultYear: defaultYear
  };
})();
