/* ============================================================
   MERIDIAN DEMO: one app, every field

   A small working version of the patient app. Pick a field and
   the phone becomes that organization's app: its colour, icon,
   tabs and sample data. Tabs open, tasks tick off, doses can be
   marked taken. State lives in the page; nothing is sent.

   Mirrors meridian-app/src/data/facilities.ts (names, accents,
   modules, labels) and seed.ts (sample data). Change them
   together. `home` is the order of cards on the Home tab: each
   field leads with what matters most there.
   ============================================================ */
(function(){
  'use strict';
  var grid = document.getElementById('mfGrid');
  if(!grid) return;

  var MODULES = {
    appointments: {label:'Appointments', icon:'i-cal',   text:'Request or change a time, with reminders before each one.'},
    medications:  {label:'Medications',  icon:'i-pill',  text:"Today's doses, missed-dose reports and a barriers check-in the care team sees."},
    refills:      {label:'Refills',      icon:'i-sync',  text:'Refill reminders before running out, one-tap requests, renewals sent to the prescriber.'},
    delivery:     {label:'Delivery',     icon:'i-box',   text:"Pickup or delivery from the pharmacy, with the order's status."},
    results:      {label:'Results',      icon:'i-flask', text:'Lab, imaging and exam results with a plain-language summary.'},
    careplan:     {label:'Care plan',    icon:'i-tasks', text:'Daily tasks from the care team, checked off at home, plus a quick how-are-you check-in.'},
    forms:        {label:'Forms',        icon:'i-doc',   text:'Intake, consent and prep forms finished before the visit, not on a clipboard.'}
  };

  /* name, strength, what for, days of supply, refills left */
  var MEDS = {
    levo:['Levothyroxine', '50 mcg', 'Hypothyroidism', 27, 3],
    omep:['Omeprazole', '20 mg', 'Acid reflux', 14, 2],
    lisi:['Lisinopril', '10 mg', 'Blood pressure', 18, 1],
    metf:['Metformin', '500 mg', 'Type 2 diabetes', 21, 4],
    ator:['Atorvastatin', '20 mg', 'Cholesterol', 6, 0],
    amox:['Amoxicillin', '500 mg', '7-day course, day 2', 6, 0],
    rinse:['Mouth rinse', '15 mL', 'After your procedure', 10, 0],
    ibu:['Ibuprofen', '400 mg', 'For soreness, as directed', 5, 0]
  };

  /* doses: [med, time, taken]   tasks: [title, detail, done]   results: [name, days ago, summary, follow-up?, new?]
     forms: [title, detail, minutes or 0 for a prep step, done]   appt: [reason, nth weekday from today, time] */
  var FIELDS = [
    {key:'clinic', short:'Primary care', name:'Demo Family Clinic', type:'Clinic', icon:'i-steth', accent:'#5B4B8A', soft:'#ECE9F4', hours:'Mon to Fri, 8 am to 5 pm',
     modules:[['appointments'], ['medications'], ['refills']], home:['appointments', 'medications', 'refills'],
     noun:'appointment', reasons:['Annual physical', 'Follow-up', 'New concern', 'Vaccination'], appt:['Follow-up', 6, '10:30 AM'],
     doses:[['lisi', '8:00 AM', 1], ['metf', '8:00 AM'], ['metf', '6:00 PM'], ['ator', '9:00 PM']], meds:['ator', 'lisi', 'metf']},
    {key:'hospital', short:'Hospital', name:'Demo General Hospital', type:'Hospital', icon:'i-hospital', accent:'#2B5C8A', soft:'#E5EDF5', hours:'Follow-up clinic, Mon to Fri, 8 am to 6 pm',
     modules:[['appointments', 'Follow-ups'], ['results'], ['careplan', 'Discharge plan']], home:['careplan', 'appointments', 'results'],
     noun:'follow-up', reasons:['After discharge', 'Specialist referral', 'Imaging', 'Pre-op visit'], appt:['Cardiology follow-up', 4, '10:00 AM'],
     tasks:[['Walk 10 minutes', 'Three times today, at an easy pace', 1], ['Weigh yourself each morning', 'Call if you gain more than 3 pounds in two days', 1], ['Low-salt meals', 'Under 2,000 mg of sodium a day'], ['Watch for swelling', 'Call the follow-up clinic if it gets worse']],
     results:[['Echocardiogram', 2, 'Your heart is pumping normally. Your cardiologist will go over the details at your follow-up.', 0, 1], ['Basic metabolic panel', 2, 'Potassium is slightly low. Your care team has been told and may adjust one of your medicines.', 1, 1], ['Chest X-ray', 5, 'Clear. No signs of fluid or infection.']]},
    {key:'urgent-care', short:'Urgent care', name:'Demo Urgent Care', type:'Urgent care', icon:'i-clock', accent:'#A5502A', soft:'#F7EAE3', hours:'Every day, 8 am to 8 pm',
     modules:[['appointments', 'Visits'], ['medications', 'After your visit']], home:['appointments', 'medications'],
     noun:'visit', walkIn:1, reasons:['Cough, cold or flu', 'Sprain or minor injury', 'Cut or burn', 'Infection'],
     doses:[['amox', '8:00 AM', 1], ['amox', '2:00 PM'], ['amox', '8:00 PM']]},
    {key:'specialist', short:'Specialist', name:'Demo Heart & Vascular', type:'Specialty clinic', icon:'i-heart', accent:'#8E3A4E', soft:'#F6E8EC', hours:'Mon to Fri, 8 am to 4:30 pm',
     modules:[['appointments'], ['results'], ['forms']], home:['results', 'appointments', 'forms'],
     noun:'appointment', reasons:['New patient consult', 'Follow-up', 'Test review', 'Procedure planning'], appt:['New patient consult', 3, '2:15 PM'],
     results:[['Lipid panel', 1, 'LDL cholesterol is 142 mg/dL, above the goal of 100. Your cardiologist will talk through next steps at your visit.', 1, 1], ['ECG', 6, 'Normal heart rhythm.']],
     gauge:{label:'LDL cholesterol', value:142, unit:'mg/dL', goal:100, max:200},
     forms:[['Health history', 'Conditions, surgeries and family history', 10], ['Medication list', 'Everything you take, including supplements', 5], ['Insurance and consent', 'Card details and treatment consent', 4, 1]]},
    {key:'behavioral-health', short:'Behavioral health', name:'Demo Behavioral Health', type:'Behavioral health', icon:'i-chat', accent:'#6E4A7E', soft:'#F1EAF4', hours:'Mon to Thu, 9 am to 8 pm; Fri, 9 am to 5 pm',
     modules:[['appointments', 'Sessions'], ['careplan', 'Between sessions'], ['forms']], home:['appointments', 'careplan', 'forms'],
     noun:'session', reasons:['Individual therapy', 'Couples or family', 'Medication management', 'First visit'], appt:['Individual therapy', 2, '5:00 PM'],
     tasks:[['Breathing exercise', '5 minutes, twice a day', 1], ['Sleep log', 'Bedtime, wake time and how rested you feel'], ['Thought record', 'One situation, the thought, and another way to see it']],
     forms:[['Weekly check-in', 'A few questions before your session', 3], ['Release of information', 'Who we may share updates with', 2, 1]]},
    {key:'physical-therapy', short:'Physical therapy', name:'Demo Physical Therapy', type:'Physical therapy', icon:'i-dumbbell', accent:'#4F7A33', soft:'#EDF3E6', hours:'Mon to Fri, 7 am to 7 pm',
     modules:[['appointments', 'Sessions'], ['careplan', 'Exercises'], ['forms']], home:['careplan', 'appointments', 'forms'],
     noun:'session', reasons:['Knee or hip', 'Back or neck', 'Shoulder', 'After surgery'], appt:['Knee rehab', 3, '8:00 AM'],
     tasks:[['Quad sets', 'Two sets of 10, hold each for 5 seconds', 1], ['Heel slides', 'Two sets of 10', 1], ['Straight-leg raises', 'Two sets of 10'], ['Ice after exercise', '15 minutes']],
     forms:[['Progress questionnaire', 'How your knee has felt this week', 4]]},
    {key:'dental', short:'Dental', name:'Demo Dental', type:'Dental practice', icon:'i-tooth', accent:'#1F6F8B', soft:'#E3F0F4', hours:'Mon to Fri, 9 am to 5 pm; Sat, 9 am to noon',
     modules:[['appointments'], ['medications', 'Aftercare']], home:['appointments', 'medications'],
     noun:'appointment', reasons:['Check-up and cleaning', 'Tooth pain', 'Whitening', 'Orthodontics'], appt:['Check-up and cleaning', 10, '2:00 PM'],
     doses:[['rinse', '8:00 AM', 1], ['ibu', '12:00 PM'], ['rinse', '8:00 PM']]},
    {key:'vision', short:'Eye care', name:'Demo Eye Care', type:'Eye care', icon:'i-eye', accent:'#3C4E9A', soft:'#E8EBF6', hours:'Tue to Sat, 9 am to 5 pm',
     modules:[['appointments'], ['results', 'Exam results'], ['forms']], home:['results', 'appointments', 'forms'],
     noun:'appointment', reasons:['Annual eye exam', 'Contact lens fitting', 'Eye irritation', 'Glasses pickup'], appt:['Annual eye exam', 5, '11:00 AM'],
     results:[['Glasses and contact lens prescription', 3, 'Slightly stronger than last year. Valid for two years.', 0, 1]],
     lenses:[['Right eye', '-2.25'], ['Left eye', '-2.00']],
     forms:[['Vision history', 'Glasses, contacts and eye conditions', 5], ['Insurance', 'Vision plan details', 3, 1]]},
    {key:'pharmacy', short:'Pharmacy', name:'Demo Pharmacy', type:'Pharmacy', icon:'i-pill', accent:'#2D5D55', soft:'#E7F0ED', hours:'Mon to Fri, 9 am to 6 pm',
     modules:[['medications'], ['refills'], ['delivery']], home:['delivery', 'medications', 'refills'],
     doses:[['levo', '7:00 AM', 1], ['omep', '7:30 AM'], ['lisi', '8:00 AM', 1], ['metf', '8:00 AM'], ['metf', '6:00 PM'], ['ator', '9:00 PM']], meds:['ator', 'omep', 'lisi', 'metf', 'levo']},
    {key:'lab-imaging', short:'Lab & imaging', name:'Demo Lab & Imaging', type:'Lab & imaging', icon:'i-flask', accent:'#8A6A1F', soft:'#F5EFDF', hours:'Mon to Fri, 6:30 am to 5 pm; Sat, 7 am to noon',
     modules:[['appointments'], ['results'], ['forms', 'Prep & forms']], home:['appointments', 'forms', 'results'],
     noun:'appointment', reasons:['Blood draw', 'X-ray', 'Ultrasound', 'MRI or CT'], appt:['Fasting blood draw', 1, '7:30 AM'],
     results:[['Complete blood count', 9, 'All counts are in the normal range.', 0, 1], ['Hemoglobin A1c', 9, 'A1c is 6.1%, in the prediabetes range. Your doctor has the result and will follow up.', 1, 1], ['Lipid panel', 9, 'Cholesterol and triglycerides are in the normal range.', 0, 1]],
     forms:[['Fast for 8 hours', 'Water is fine. Take your usual medicines unless told otherwise.', 0], ['Bring your ID and the order', 'Paper or on your phone', 0], ['Registration and consent', 'Contact details and consent to testing', 5]]},
    {key:'home-health', short:'Home health', name:'Demo Home Health', type:'Home health', icon:'i-house', accent:'#2F7D5B', soft:'#E4F2EB', hours:'Visits every day, 8 am to 6 pm',
     modules:[['appointments', 'Visits'], ['medications'], ['careplan', 'Care plan']], home:['appointments', 'careplan', 'medications'],
     noun:'visit', reasons:['Nurse visit', 'Physical therapy at home', 'Wound care', 'Medication check'], appt:['Nurse visit at home', 1, '1 to 3 PM'],
     doses:[['levo', '7:00 AM', 1], ['lisi', '8:00 AM', 1], ['metf', '8:00 AM', 1], ['metf', '6:00 PM'], ['ator', '9:00 PM']],
     tasks:[['Check your blood pressure', 'Morning, sitting down; write it in your log', 1], ['Walk with your aide', '10 minutes'], ['Check your feet', 'Look for cuts, redness or swelling']]}
  ];

  var $ = function(id){ return document.getElementById(id); };
  var bar = $('mfBar'), head = $('mfHead'), body = $('mfBody'), tabs = $('mfTabs'), mods = $('mfModules'), status = $('mfStatus');
  var f = null, tab = 'home';

  /* Text only: nothing here is parsed as markup. */
  function el(tag, cls, kids){
    var e = document.createElement(tag);
    if(cls) e.className = cls;
    [].concat(kids === undefined || kids === null ? [] : kids).forEach(function(k){
      if(k) e.appendChild(typeof k === 'object' ? k : document.createTextNode(k));
    });
    return e;
  }
  function icon(id){
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use');
    s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#' + id); s.appendChild(u); return s;
  }
  function btn(cls, label, act, aria){
    var b = el('button', cls, label);
    b.type = 'button';
    if(aria) b.setAttribute('aria-label', aria);
    b.addEventListener('click', act);
    return b;
  }
  function pct(n, of){ return of ? Math.round(n / of * 100) : 0; }
  function count(list, i){ return list.filter(function(x){ return x[i]; }).length; }
  function say(t){ status.textContent = ''; setTimeout(function(){ status.textContent = t; }, 40); }
  function moduleLabel(id){ return f.modules.filter(function(m){ return m[0] === id; })[0][1] || MODULES[id].label; }

  function weekday(n){
    var d = new Date();
    while(n){ d.setDate(d.getDate() + 1); if(d.getDay() % 6) n--; }
    return d;
  }
  function fmt(d, o){ return d.toLocaleDateString('en-US', o); }

  /* ---------- pieces ---------- */
  function card(title, kids, more){
    var h = el('div', 'mc-head', el('h4', '', title));
    if(more) h.appendChild(btn('mc-more', 'Open', function(){ go(more, true); }, 'Open ' + moduleLabel(more)));
    return el('div', 'mc', [h].concat(kids));
  }
  function meter(n, of, label){
    var m = el('div', 'mc-meter'), i;
    m.setAttribute('role', 'img'); m.setAttribute('aria-label', label);
    for(i = 0; i < of; i++) m.appendChild(el('span', i < n ? 'on' : ''));
    return m;
  }
  /* A row you can tick: the whole row is the target. */
  function tick(row, i, title, sub, onSay){
    var b = btn('mc-tick' + (row[i] ? ' on' : ''), [el('span', 'mc-box', row[i] ? icon('i-check') : null),
      el('span', 'mc-txt', [el('b', '', title), sub ? el('small', '', sub) : null])], function(){
        row[i] = row[i] ? 0 : 1;
        say(title + (row[i] ? onSay : ' not done yet'));
        redraw(b);
      });
    b.setAttribute('aria-pressed', row[i] ? 'true' : 'false');
    return b;
  }

  /* ---------- modules: full = the module's own tab, otherwise its Home card ---------- */
  var VIEW = {
    appointments: function(full){
      var out = [];
      if(f.walkIn){
        out.push(el('div', 'mc mc-lead', [el('h4', '', f.saved ? 'Your spot is saved' : 'Need to be seen today?'),
          el('div', 'mc-big', ['~25 min', el('small', '', 'wait right now')]),
          f.saved ? el('p', 'mc-sub', 'Come in when you are ready.')
                  : btn('mc-btn', 'Save my spot', function(){ f.saved = 1; say('Your spot is saved'); redraw(); })]));
      } else {
        var d = weekday(f.appt[1]);
        out.push(card('Next ' + f.noun, [el('div', 'mc-appt', [
          el('div', 'mc-date', [el('span', '', fmt(d, {month:'short'})), el('b', '', String(d.getDate())), el('span', '', fmt(d, {weekday:'short'}))]),
          el('div', 'mc-txt', [el('b', '', f.appt[0]), el('small', '', f.appt[2]), el('span', 'mc-pill ok', 'Confirmed')])])],
          full ? null : 'appointments'));
      }
      if(full){
        out.push(card(f.walkIn ? 'What brings you in?' : 'Request another ' + f.noun, el('div', 'mc-chips', f.reasons.map(function(r){
          var b = btn('mc-chip' + (f.asked === r ? ' on' : ''), r, function(){ f.asked = f.asked === r ? null : r; if(f.asked) say(r + ' requested'); redraw(b); });
          b.setAttribute('aria-pressed', f.asked === r ? 'true' : 'false');
          return b;
        }))));
        if(f.asked) out.push(el('p', 'mc-done', [icon('i-check'), (f.walkIn ? 'Noted: ' : 'Requested: ') + f.asked + '.']));
      }
      return out;
    },
    medications: function(full){
      var n = count(f.doses, 2), all = f.doses.length, rows = f.doses, left = f.doses.filter(function(d){ return !d[2]; });
      if(!full) rows = left.slice(0, 1);
      return [card(full ? 'Today' : (moduleLabel('medications') === 'Medications' ? "Today's doses" : moduleLabel('medications')), [
        el('div', 'mc-sum', [el('b', '', n + ' of ' + all), ' taken today']), meter(n, all, n + ' of ' + all + ' doses taken')]
        .concat(rows.map(function(d){ var m = MEDS[d[0]]; return tick(d, 2, m[0] + ' ' + m[1], d[1] + ', ' + m[2].charAt(0).toLowerCase() + m[2].slice(1), ' marked taken'); }))
        .concat(!full && !left.length ? el('p', 'mc-done', [icon('i-check'), 'All done for today.']) : []), full ? null : 'medications')];
    },
    refills: function(full){
      var list = full ? f.meds : f.meds.slice(0, 1);
      f.asks = f.asks || {};
      return [card(full ? 'Your supply' : 'Refill due soon', list.map(function(id){
        var m = MEDS[id], low = m[3] <= 7, b = el('div', 'mc-supply' + (low ? ' low' : ''), [
          el('div', 'mc-txt', [el('b', '', m[0] + ' ' + m[1]), el('small', '', m[3] + ' days left' + (m[4] ? '' : ', no refills remaining'))]),
          f.asks[id] ? el('span', 'mc-pill ok', 'Requested')
                     : low ? btn('mc-btn sm', m[4] ? 'Refill' : 'Renew', function(){ f.asks[id] = 1; say('Requested: ' + m[0]); redraw(); }, (m[4] ? 'Refill ' : 'Renew ') + m[0]) : null,
          el('div', 'mc-bar', el('span', ''))]);
        b.querySelector('.mc-bar span').style.width = pct(m[3], 30) + '%';
        return b;
      }), full ? null : 'refills')];
    },
    delivery: function(full){
      var steps = ['Packed', 'Picked up', 'On the way', 'Delivered'], at = 2;
      var ol = el('ol', 'mc-track', steps.map(function(s, i){
        var li = el('li', i < at ? 'done' : i === at ? 'now' : '', s);
        if(i === at) li.setAttribute('aria-current', 'step');
        return li;
      }));
      return [el('div', 'mc mc-lead', [el('h4', '', 'On the way'), el('p', 'mc-sub', '2 prescriptions, arriving today'), ol])]
        .concat(full ? card('In this delivery', ['levo', 'omep'].map(function(id){ return el('div', 'mc-line', [el('b', '', MEDS[id][0]), el('small', '', MEDS[id][1])]); })) : []);
    },
    results: function(full){
      var out = [], fresh = count(f.results, 4);
      if(f.gauge){
        var g = f.gauge, bar = el('div', 'mc-gauge', [el('span', 'v'), el('i', '')]);
        bar.children[0].style.width = pct(g.value, g.max) + '%'; bar.children[1].style.left = pct(g.goal, g.max) + '%';
        out.push(card(g.label, [el('div', 'mc-big', [String(g.value), el('small', '', g.unit)]), bar, el('p', 'mc-sub', 'Goal: under ' + g.goal + '. Your cardiologist will go over it at your visit.')], full ? null : 'results'));
      }
      if(f.lenses) out.push(card('Your prescription', [el('div', 'mc-lenses', f.lenses.map(function(l){ return el('div', '', [el('span', 'mc-lens', l[1].replace('-', '\u2212')), el('small', '', l[0])]); })), full ? null : el('p', 'mc-sub', f.results[0][2])], full ? null : 'results'));
      if(full || !(f.gauge || f.lenses)){
        out.push(card(full ? 'Released to you' : fresh + ' new results', f.results.map(function(r){
          if(!full) return el('div', 'mc-line', [el('b', '', r[0]), el('span', 'mc-pill ' + (r[3] ? 'warn' : 'ok'), r[3] ? 'Follow-up' : 'Normal')]);
          return el('div', 'mc-result', [el('div', 'mc-line', [el('b', '', r[0]), el('span', 'mc-pill ' + (r[3] ? 'warn' : 'ok'), r[3] ? 'Follow-up' : f.lenses ? 'Ready' : 'Normal')]), el('small', '', r[1] + (r[1] === 1 ? ' day ago' : ' days ago')), el('p', '', r[2])]);
        }).slice(0, full ? 9 : 3), full ? null : 'results'));
      }
      return out;
    },
    careplan: function(full){
      var n = count(f.tasks, 2), all = f.tasks.length, rows = f.tasks;
      if(!full && f.home[0] !== 'careplan') rows = f.tasks.filter(function(t){ return !t[2]; }).slice(0, 2);
      return [card(full ? 'Today' : moduleLabel('careplan'), [el('div', 'mc-sum', [el('b', '', n + ' of ' + all), ' done today']), meter(n, all, n + ' of ' + all + ' done')]
        .concat(rows.map(function(t){ return tick(t, 2, t[0], full ? t[1] : null, ' done'); })), full ? null : 'careplan')];
    },
    forms: function(full){
      var prep = f.forms.filter(function(x){ return !x[2]; }), forms = f.forms.filter(function(x){ return x[2]; }), out = [];
      if(prep.length) out.push(card('Before your visit', prep.map(function(x){ return tick(x, 3, x[0], full ? x[1] : null, ' done'); }), full ? null : 'forms'));
      if(full || !prep.length) out.push(card(full ? 'Forms' : 'Forms to finish', (full ? forms : forms.filter(function(x){ return !x[3]; })).map(function(x){
        return tick(x, 3, x[0], x[2] + ' min' + (full ? '. ' + x[1] : ''), ' done'); }), full ? null : 'forms'));
      if(!full && !prep.length && forms.every(function(x){ return x[3]; })) out[0].appendChild(el('p', 'mc-done', [icon('i-check'), 'All forms are done.']));
      return out;
    }
  };

  /* ---------- drawing ---------- */
  function redraw(from){
    /* keep keyboard focus on the control that was just used */
    var i = from ? [].indexOf.call(body.querySelectorAll('button'), from) : -1, had = body.contains(document.activeElement), top = body.scrollTop;
    draw();
    body.scrollTop = top;
    if(had){ var bs = body.querySelectorAll('button'); if(bs.length) bs[Math.max(0, Math.min(i, bs.length - 1))].focus({preventScroll:true}); }
  }

  function draw(){
    head.textContent = ''; body.textContent = '';
    head.className = 'mf-head' + (tab === 'home' ? '' : ' small');
    var org = el('div', 'mf-org', [el('span', 'mf-chip', icon(f.icon)), el('span', '', [el('b', '', f.name), el('small', '', f.type)])]);
    head.appendChild(org);
    head.appendChild(el('h3', 'mf-title', tab === 'home' ? 'Good morning, Alex' : tab === 'account' ? 'Account' : moduleLabel(tab)));

    if(tab === 'home') f.home.forEach(function(m){ VIEW[m](false).forEach(function(c){ body.appendChild(c); }); });
    else if(tab === 'account'){
      body.appendChild(card('Alex', [el('div', 'mc-line', [el('b', '', 'Demo account'), el('span', 'mc-pill', 'Sample data')])]));
      body.appendChild(card(f.name, [el('p', 'mc-sub', 'Sample City, CA'), el('p', 'mc-sub', f.hours)]));
    }
    else VIEW[tab](true).forEach(function(c){ body.appendChild(c); });

    /* a screen with no buttons still has to scroll from the keyboard */
    if(body.querySelector('button')) body.removeAttribute('tabindex'); else body.tabIndex = 0;

    [].forEach.call(document.querySelectorAll('[data-mtab]'), function(b){
      if(b.getAttribute('data-mtab') === tab) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }

  function go(id, focus){
    tab = id; draw(); body.scrollTop = 0;
    if(focus){ var t = tabs.querySelector('[data-mtab="' + id + '"]'); if(t) t.focus({preventScroll:true}); }
    say(id === 'home' ? 'Home' : id === 'account' ? 'Account' : moduleLabel(id));
  }

  function pick(key){
    f = FIELDS.filter(function(x){ return x.key === key; })[0]; tab = 'home';
    grid.style.setProperty('--acc', f.accent); grid.style.setProperty('--acc-soft', f.soft);
    tabs.textContent = ''; mods.textContent = '';
    [['home', 'Home', 'i-house']].concat(f.modules.map(function(m){ return [m[0], m[1] || MODULES[m[0]].label, MODULES[m[0]].icon]; }), [['account', 'Account', 'i-user']]).forEach(function(t){
      var b = btn('', [icon(t[2]), el('span', '', t[1])], function(){ go(t[0]); });
      b.setAttribute('data-mtab', t[0]); tabs.appendChild(b);
    });
    f.modules.forEach(function(m){
      var b = btn('mf-mod', [el('span', 'mf-mi', icon(MODULES[m[0]].icon)), el('span', '', [el('b', '', m[1] || MODULES[m[0]].label), el('span', '', MODULES[m[0]].text)])], function(){ go(m[0]); });
      b.setAttribute('data-mtab', m[0]); mods.appendChild(b);
    });
    [].forEach.call(bar.children, function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-field') === key ? 'true' : 'false'); });
    draw(); body.scrollTop = 0;
  }

  FIELDS.forEach(function(x){
    var b = btn('', [icon(x.icon), el('span', '', x.short)], function(){ pick(x.key); say(x.name); });
    b.setAttribute('data-field', x.key);
    bar.appendChild(b);
  });
  /* /meridian/#dental opens on that field */
  var asked = location.hash.slice(1);
  pick(FIELDS.some(function(x){ return x.key === asked; }) ? asked : 'clinic');
})();
