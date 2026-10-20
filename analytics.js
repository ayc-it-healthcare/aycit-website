/* ============================================================
   AYC IT HEALTHCARE — automation, dashboard and intelligence demos

   Three working demos on the #demos sheet. One practice switcher
   (Clinic / Hospital / Dental / Therapy / Pharmacy) re-seeds all
   three from SPECS below.

   Every number is synthetic. The daily series come from a seeded
   generator, so a given practice always shows the same figures,
   and nothing here talks to a server. The derived figures are
   real arithmetic on that data: hours saved is the sum of the
   switched-on steps, the KPI tiles are totals of the charted
   days, and expected empty slots is the sum of the risk scores.

   Charts are plain inline SVG drawn at the container's real
   pixel width (re-drawn by a ResizeObserver), so text never
   scales with the window. Colours come from the --viz-* tokens
   in style.css. Every chart has a table twin under "View ... as
   a table", which holds every value a tooltip can show.

   ?capture=1 and prefers-reduced-motion skip the run animation,
   the same way site.js treats the Meridian tracker.
   ============================================================ */
(function(){
  'use strict';

  var $  = function(s, r){ return (r || document).querySelector(s); };
  var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  if(!$('#sheet-demos')) return;

  var CAPTURE = /(?:^|[?&])capture=1(?:&|$)/.test(location.search);
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STATIC  = CAPTURE || REDUCED;
  var SVGNS   = 'http://www.w3.org/2000/svg';

  /* ============================================================
     SAMPLE PRACTICES
     wf  — the automation template: steps in time order, with the
           staff minutes each one takes when done by hand
     db  — dashboard: daily volume shape, one rate metric that
           improves after an automation went live, two fixed KPIs
           (keyed by range: 28 days = 4 weeks / 91 days = 13 weeks)
     ai  — scored schedule for tomorrow, and this week's flags
     ============================================================ */
  var SPECS = {

    clinic: {
      note: 'Sample family medicine group · 6 providers · about 180 appointments a week',
      wf: {
        title: 'From booking to follow-up',
        trigger: 'Patient books a follow-up visit online',
        start: 'Mon 9:00 AM',
        volume: 180, per: 'appointment',
        steps: [
          {name:'Send intake and consent forms', min:4,   at:'Mon 9:00 AM',  log:'Intake and consent forms sent by text; completed in 6 minutes'},
          {name:'Check insurance eligibility',   min:3,   at:'Mon 9:01 AM',  log:'Eligibility confirmed: active coverage, $30 copay'},
          {name:'Reminder 48 hours before',      min:1,   at:'Wed 9:00 AM',  log:'Reminder sent; patient tapped Confirm'},
          {name:'Call list if unconfirmed',      min:1.5, at:'Wed 6:00 PM',  log:'Already confirmed, so not added to the call list'},
          {name:'Reminder 2 hours before',       min:0.5, at:'Fri 7:00 AM',  log:'Same-day reminder sent with parking directions'},
          {name:'Visit survey and follow-up',    min:2,   at:'Fri 11:30 AM', log:'Survey sent; next follow-up booked for six weeks out'}
        ]
      },
      db: {
        vol:  {noun:'Visits', base:62, week:[0, 1.05, 1, 1, 1.08, 0.95, 0.25], noise:0.1, growth:0.1},
        rate: {name:'No-show rate', from:11.6, to:6.9, target:7, lowerBetter:true, eventAt:0.55, event:'Reminders on'},
        kpis: [
          {label:'Average wait in lobby', v:{28:'14 min', 91:'16 min'}, d:{28:'3 min', 91:'4 min'}, up:false, good:true},
          {label:'Days in A/R',           v:{28:'34',     91:'36'},     d:{28:'4 days', 91:'6 days'}, up:false, good:true}
        ],
        brk: {title:'By department', col:'Department', rows:[
          ['Family medicine', 0.38, 6.1], ['Pediatrics', 0.22, 8.4], ['Internal medicine', 0.18, 5.2],
          ["Women's health", 0.12, 7.3], ['Walk-in', 0.10, 11.8]]}
      },
      ai: {
        who: 'Patient', what: 'appointment requests', listTitle: "Tomorrow's schedule, scored",
        exp: 'Expected empty slots', unit: 'appointments', act1: 'Send extra reminder', act2: 'Offer slot to waitlist',
        standby: 'Backup patient on standby', tile: ['Backups on standby', 'from the waitlist'], reqFactor: 1.12, surge: {day:8, pct:0.2},
        list: [
          ['8:00 AM',  'Annual physical',   12, ['Confirmed reminder']],
          ['8:30 AM',  'Follow-up visit',   58, ['2 prior no-shows', 'Booked 34 days out']],
          ['9:15 AM',  'New patient',       46, ['First visit', 'Reminder not opened']],
          ['10:00 AM', 'Lab review',         9, ['Confirmed reminder']],
          ['11:30 AM', 'Sick visit',        22, ['Booked this week']],
          ['1:00 PM',  'Follow-up visit',   41, ['Missed last visit', 'Afternoon slot']],
          ['2:45 PM',  'Well-child check',  17, ['Confirmed reminder']],
          ['4:15 PM',  'Medication review', 63, ['3 prior no-shows', 'No mobile number on file']]
        ],
        alerts: [
          ['Denials up 18% from one payer', '9 of 11 denials this week cite a missing prior authorization, almost all from one plan.'],
          ['Thursday afternoons slipping', 'No-shows on Thursday afternoons have doubled since the schedule change three weeks ago.'],
          ['Results waiting to be released', '14 lab results are older than five days and have not been released to the patient.']
        ]
      }
    },

    hospital: {
      note: 'Sample community hospital · 220 beds · about 120 discharges a week',
      wf: {
        title: 'From discharge to the first follow-up',
        trigger: 'Patient is discharged from a medical ward',
        start: 'Tue 2:00 PM',
        volume: 120, per: 'discharge',
        steps: [
          {name:"Instructions in the patient's language", min:4, at:'Tue 2:10 PM', log:'Discharge instructions sent in Spanish, with the medication list'},
          {name:'Medication list to their pharmacy',      min:5, at:'Tue 2:12 PM', log:"Medication list sent to the patient's pharmacy"},
          {name:'Follow-up booked within 7 days',         min:8, at:'Tue 2:15 PM', log:'Cardiology follow-up booked for Monday, 10:30 AM'},
          {name:'48-hour check-in text',                  min:4, at:'Thu 2:15 PM', log:'Check-in answered: no new symptoms, medication picked up'},
          {name:'Warning answers go to a nurse',          min:3, at:'Thu 2:16 PM', log:'No warning answers, so no nurse call was needed'},
          {name:'Reminder before the follow-up',          min:1, at:'Sun 6:00 PM', log:'Reminder sent; patient confirmed Monday'}
        ]
      },
      db: {
        vol:  {noun:'ED arrivals', base:140, week:[0.95, 1.12, 1.04, 1, 1, 1.02, 0.92], noise:0.08, growth:0.06},
        rate: {name:'30-day readmission rate', from:13.6, to:11.1, target:11.5, lowerBetter:true, eventAt:0.5, event:'Follow-up automated'},
        kpis: [
          {label:'ED door to provider', v:{28:'27 min', 91:'29 min'}, d:{28:'5 min', 91:'3 min'},   up:false, good:true},
          {label:'Bed occupancy',       v:{28:'86%',    91:'84%'},    d:{28:'2 pts', 91:'1 pt'},   up:true,  good:false}
        ],
        brk: {title:'By service line', col:'Service', rows:[
          ['Emergency', 0.41, 9.8], ['Medicine', 0.24, 14.2], ['Cardiology', 0.13, 12.6],
          ['Orthopedics', 0.12, 6.4], ['Surgery', 0.10, 8.1]]}
      },
      ai: {
        who: 'Patient', what: 'ED arrivals', listTitle: "Tomorrow's post-discharge visits, scored",
        exp: 'Expected missed follow-ups', unit: 'follow-ups', act1: 'Send extra reminder', act2: 'Arrange transport',
        standby: 'Transport arranged', tile: ['Rides arranged', 'for patients without one'], reqFactor: 1, surge: {day:6, pct:0.14},
        list: [
          ['8:30 AM',  'Heart failure follow-up', 54, ['Lives alone', 'No ride on file']],
          ['9:00 AM',  'Wound check',             14, ['Confirmed reminder']],
          ['9:45 AM',  'COPD follow-up',          47, ['Missed last visit', 'Discharged at night']],
          ['10:30 AM', 'Cardiology clinic',       19, ['Confirmed reminder']],
          ['11:15 AM', 'Medication review',       33, ['6 medications changed']],
          ['1:30 PM',  'Pneumonia follow-up',     11, ['Confirmed reminder']],
          ['2:15 PM',  'Diabetes follow-up',      42, ['2 prior no-shows', 'Booked 9 days out']],
          ['3:30 PM',  'Orthopedic check',        16, ['Family member confirmed']]
        ],
        alerts: [
          ['ED arrivals above forecast', 'Arrivals have run 12% above forecast since Sunday, in line with the respiratory season.'],
          ['Readmissions cluster', 'Most 7-day readmissions this month are heart-failure patients discharged without a booked follow-up.'],
          ['Discharges running late', 'The median discharge time has slipped to 2:40 PM, holding beds while ED patients wait.']
        ]
      }
    },

    dental: {
      note: 'Sample dental practice · 7 chairs · about 140 visits a week',
      wf: {
        title: 'From cleaning to the next recall',
        trigger: 'Hygiene visit is completed',
        start: 'Day 0 · 10:30 AM',
        volume: 140, per: 'visit',
        steps: [
          {name:'Book the next recall before they leave', min:3, at:'Day 0 · 10:40 AM',  log:'Six-month recall booked before the patient left'},
          {name:'Send the treatment-plan estimate',       min:5, at:'Day 0 · 10:45 AM',  log:'Estimate for one crown sent: $412 after insurance'},
          {name:'File the insurance pre-authorization',   min:6, at:'Day 0 · 10:50 AM',  log:"Pre-authorization filed with the patient's dental plan"},
          {name:'Ask for a review',                       min:1, at:'Day 0 · 2:00 PM',   log:'Review request sent; patient left five stars'},
          {name:'Nudge if treatment is unscheduled',      min:3, at:'Day 14 · 9:00 AM',  log:'Crown not yet scheduled, so a booking link was sent; booked the same day'},
          {name:'Recall reminders, 1 week and 1 day',     min:1, at:'Day 175 · 9:00 AM', log:'Recall reminders sent; patient confirmed'}
        ]
      },
      db: {
        vol:  {noun:'Patient visits', base:36, week:[0, 1, 1.05, 1.05, 1, 0.8, 0.35], noise:0.12, growth:0.18},
        rate: {name:'Hygiene recall rate', from:51, to:63, target:65, lowerBetter:false, eventAt:0.45, event:'Recall automated'},
        kpis: [
          {label:'Chair utilization',    v:{28:'81%', 91:'78%'}, d:{28:'6 pts', 91:'4 pts'}, up:true, good:true},
          {label:'Treatment acceptance', v:{28:'58%', 91:'56%'}, d:{28:'4 pts', 91:'3 pts'}, up:true, good:true}
        ],
        brk: {title:'By procedure type', col:'Procedure', rows:[
          ['Hygiene', 0.46, 64.0], ['Restorative', 0.24, 61.5], ['Endodontics', 0.09, 58.2],
          ['Orthodontics', 0.13, 70.3], ['Oral surgery', 0.08, 55.9]]}
      },
      ai: {
        who: 'Patient', what: 'visit requests', listTitle: "Tomorrow's chairs, scored",
        exp: 'Expected empty chairs', unit: 'appointments', act1: 'Send extra reminder', act2: 'Offer slot to waitlist',
        standby: 'Backup patient on standby', tile: ['Backups on standby', 'from the waitlist'], reqFactor: 1.1, surge: {day:9, pct:0.22},
        list: [
          ['8:00 AM',  'Hygiene cleaning', 15, ['Confirmed reminder']],
          ['8:30 AM',  'Crown prep',       38, ['Large balance due']],
          ['9:30 AM',  'Hygiene cleaning', 52, ['Recall overdue 9 months', 'Reminder not opened']],
          ['10:30 AM', 'New patient exam',  44, ['First visit', 'Booked 41 days out']],
          ['11:30 AM', 'Filling',          13, ['Confirmed reminder']],
          ['1:30 PM',  'Hygiene cleaning', 24, ['Afternoon slot']],
          ['2:30 PM',  'Root canal',       10, ['In pain, booked urgently']],
          ['3:30 PM',  'Hygiene cleaning', 61, ['2 prior no-shows', 'No mobile number on file']]
        ],
        alerts: [
          ['Unscheduled treatment piling up', '$42,000 of accepted treatment has gone more than 30 days without being scheduled.'],
          ['Recall overdue', '212 active patients are more than three months past their hygiene recall.'],
          ['Crown fees fell for one plan', "One plan's reimbursement for crowns dropped 9% this quarter."]
        ]
      }
    },

    therapy: {
      note: 'Sample therapy group · 9 clinicians · about 95 sessions a week',
      wf: {
        title: 'From first booking to the superbill',
        trigger: 'Client books a first session',
        start: 'Mon 4:00 PM',
        volume: 95, per: 'session',
        steps: [
          {name:'Send intake packet and consent',     min:8,   at:'Mon 4:05 PM',  log:'Intake packet and consent sent; signed the same evening'},
          {name:'Create the telehealth link',         min:2,   at:'Mon 4:05 PM',  log:'Private video link created and added to the invite'},
          {name:'Reminder 24 hours before',           min:1,   at:'Wed 10:00 AM', log:'Reminder sent; client confirmed'},
          {name:'Check-in questionnaire',             min:3,   at:'Thu 8:00 AM',  log:'Check-in completed; answers ready for the clinician'},
          {name:'Reminder 1 hour before',             min:0.5, at:'Thu 9:00 AM',  log:'Reminder sent with the video link'},
          {name:'Superbill after the session',        min:4,   at:'Thu 11:05 AM', log:'Superbill generated and sent to the client'}
        ]
      },
      db: {
        vol:  {noun:'Sessions', base:30, week:[0, 1, 1.08, 1.08, 1.02, 0.85, 0.3], noise:0.1, growth:0.12},
        rate: {name:'Late-cancel rate', from:9.6, to:6, target:6, lowerBetter:true, eventAt:0.5, event:'Reminders on'},
        kpis: [
          {label:'Active caseload',          v:{28:'138',    91:'131'},    d:{28:'9',      91:'14'},     up:true,  good:true},
          {label:'Days to first appointment', v:{28:'9 days', 91:'11 days'}, d:{28:'3 days', 91:'4 days'}, up:false, good:true}
        ],
        brk: {title:'By session type', col:'Session type', rows:[
          ['Individual', 0.58, 5.4], ['Telehealth', 0.21, 8.9], ['Couples', 0.09, 6.2],
          ['Family', 0.07, 7.1], ['Group', 0.05, 4.0]]}
      },
      ai: {
        who: 'Client', what: 'session requests', listTitle: "Tomorrow's sessions, scored",
        exp: 'Expected empty sessions', unit: 'sessions', act1: 'Send extra reminder', act2: 'Offer slot to waitlist',
        standby: 'Waitlist client on standby', tile: ['Backups on standby', 'from the waitlist'], reqFactor: 1.15, surge: {day:7, pct:0.18},
        list: [
          ['8:00 AM',  'Individual',  11, ['Confirmed reminder']],
          ['9:00 AM',  'Telehealth',  49, ['Late-cancelled twice', 'Check-in not started']],
          ['10:00 AM', 'Couples',     18, ['Confirmed reminder']],
          ['11:00 AM', 'Individual',  44, ['Missed last session']],
          ['1:00 PM',  'Intake',      36, ['First session', 'Booked 3 weeks out']],
          ['2:00 PM',  'Individual',  12, ['Confirmed reminder']],
          ['4:00 PM',  'Family',      27, ['Rescheduled once']],
          ['5:00 PM',  'Telehealth',  57, ['2 prior no-shows', 'Reminder not opened']]
        ],
        alerts: [
          ['Clients drifting away', '7 clients have missed two sessions in a row this month — a flag for outreach, not a diagnosis.'],
          ['Telehealth cancels late', 'Telehealth sessions are cancelled late twice as often as in-office ones.'],
          ['Superbills waiting', '23 superbills from the last two weeks have not been sent.']
        ]
      }
    },

    pharmacy: {
      note: 'Sample independent pharmacy · about 600 prescriptions a week',
      wf: {
        title: 'From fill to the next refill',
        trigger: 'Prescription is filled',
        start: 'Day 0 · 11:15 AM',
        volume: 600, per: 'prescription',
        steps: [
          {name:'Ready-for-pickup text',              min:0.5, at:'Day 0 · 11:20 AM',  log:'Ready text sent with pickup hours and a delivery option'},
          {name:'Offer technician delivery',          min:1,   at:'Day 0 · 11:20 AM',  log:'Patient chose delivery, 5–8 PM today'},
          {name:'Prior-authorization status updates', min:1.5, at:'Day 0 · 11:25 AM',  log:'No prior authorization needed, so no update was sent'},
          {name:'Adherence check-in after 7 days',    min:0.5, at:'Day 7 · 10:00 AM',  log:'Check-in answered: taking it daily, no side effects'},
          {name:'Refill reminder before running out', min:0.5, at:'Day 25 · 10:00 AM', log:'Refill reminder sent; refill requested in the app'},
          {name:'Refill queued for the pharmacist',   min:0.5, at:'Day 25 · 10:01 AM', log:'Refill request placed in the pharmacy queue'}
        ]
      },
      db: {
        vol:  {noun:'Prescriptions filled', base:120, week:[0.3, 1.08, 1, 1, 1.04, 1.1, 0.65], noise:0.08, growth:0.1},
        rate: {name:'Refills on time', from:68, to:79, target:80, lowerBetter:false, eventAt:0.5, event:'Refill reminders on'},
        kpis: [
          {label:'Deliveries',        v:{28:'312',    91:'884'},    d:{28:'18%',   91:'26%'},   up:true,  good:true},
          {label:'Wait at the counter', v:{28:'11 min', 91:'12 min'}, d:{28:'2 min', 91:'3 min'}, up:false, good:true}
        ],
        brk: {title:'By channel', col:'Channel', rows:[
          ['Counter pickup', 0.58, 76.2], ['Technician delivery', 0.17, 88.4], ['Drive-thru', 0.14, 79.0],
          ['Long-term care', 0.07, 91.5], ['Mail', 0.04, 71.8]]}
      },
      ai: {
        who: 'Patient', what: 'prescriptions', listTitle: "Tomorrow's refill pickups, scored",
        exp: 'Expected missed refills', unit: 'refills', act1: 'Send extra reminder', act2: 'Offer delivery',
        standby: 'Delivery offered and accepted', tile: ['Deliveries arranged', 'by a licensed technician'], reqFactor: 1, surge: {day:5, pct:0.16},
        list: [
          ['9:00 AM',  'Blood pressure',  12, ['Auto-refill on']],
          ['9:30 AM',  'Type 2 diabetes', 48, ['Picked up late twice', 'Lives 11 miles away']],
          ['10:15 AM', 'Cholesterol',     21, ['Reminder opened']],
          ['11:00 AM', 'Thyroid',          9, ['Auto-refill on']],
          ['12:30 PM', 'Inhaler',         43, ['Prior authorization pending']],
          ['2:00 PM',  'Antidepressant',  36, ['New this month']],
          ['3:30 PM',  'Blood thinner',   15, ['Delivery customer']],
          ['5:00 PM',  'Heart failure',   59, ['3 late refills', 'No mobile number on file']]
        ],
        alerts: [
          ['Maintenance refills overdue', '64 patients are more than seven days late on a maintenance refill.'],
          ['One plan is slow on PAs', 'Prior authorizations from one plan are averaging 3.1 days to approve.'],
          ['Delivery demand rising', 'Delivery requests from Zone 2 are up 30% in a month.']
        ]
      }
    }
  };

  var spec  = 'clinic',
      range = 28;   /* whole weeks, so every period has the same weekdays */

  /* ============================================================
     DATA
     ============================================================ */
  var HIST = 182;   /* days generated, so a 13-week view has a prior period */
  var cache = {};

  /* Seeded generator (FNV-1a hash into mulberry32): same practice,
     same numbers, every load. */
  function rng(seed){
    var h = 2166136261;
    for(var i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
    return function(){
      h = (h + 0x6D2B79F5) | 0;
      var t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var today = new Date(); today.setHours(0, 0, 0, 0);

  function addDays(d, n){ var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function md(d){ return d.toLocaleDateString('en-US', {month:'short', day:'numeric'}); }
  function wmd(d){ return d.toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'}); }
  function sum(a){ return a.reduce(function(s, v){ return s + v; }, 0); }
  function avg(a){ return a.length ? sum(a) / a.length : 0; }

  function history(key){
    if(cache[key]) return cache[key];
    var s = SPECS[key].db, rand = rng(key), days = [], i;

    for(i = 0; i < HIST; i++){
      var date = addDays(today, i - HIST);   /* ends yesterday */
      var t = i / (HIST - 1);
      var v = s.vol.base * s.vol.week[date.getDay()] *
              (1 - s.vol.growth / 2 + s.vol.growth * t) *
              (1 + s.vol.noise * (rand() * 2 - 1));
      days.push({date:date, vol:Math.max(0, Math.round(v))});
    }

    /* The rate holds near `from` until the automation goes live,
       then eases toward `to`. A 7-day rolling mean keeps it reading
       as a rate rather than daily noise. */
    var ev = HIST - 91 + Math.round(91 * s.rate.eventAt);
    var raw = days.map(function(d, i){
      var base = i < ev ? s.rate.from
               : s.rate.to + (s.rate.from - s.rate.to) * Math.exp(-(i - ev) / 8);
      return base * (1 + 0.07 * (rand() * 2 - 1));
    });
    days.forEach(function(d, i){ d.rate = avg(raw.slice(Math.max(0, i - 6), i + 1)); });

    return (cache[key] = {days:days, eventDate:days[ev].date});
  }

  /* The current range as chart points: daily for 4 weeks, weekly
     for 13 weeks. Both charts and the table read from this. */
  function view(key, r){
    var h = history(key), all = h.days;
    var cur = all.slice(HIST - r), prev = all.slice(HIST - 2 * r, HIST - r);
    var pts = [], i, ev = -1;

    if(r === 28){
      cur.forEach(function(d, i){
        pts.push({label:md(d.date), long:wmd(d.date), vol:d.vol, rate:d.rate});
        if(+d.date === +h.eventDate) ev = i;
      });
    } else {
      for(i = 0; i < r; i += 7){
        var wk = cur.slice(i, i + 7);
        pts.push({label:md(wk[0].date), long:'Week of ' + md(wk[0].date),
                  vol:sum(wk.map(function(d){ return d.vol; })),
                  rate:avg(wk.map(function(d){ return d.rate; }))});
        if(h.eventDate >= wk[0].date && h.eventDate <= wk[wk.length - 1].date) ev = pts.length - 1;
      }
    }

    return {
      pts: pts, ev: ev,
      vol:  sum(cur.map(function(d){ return d.vol; })),
      vol0: sum(prev.map(function(d){ return d.vol; })),
      rate:  avg(cur.map(function(d){ return d.rate; })),
      rate0: avg(prev.map(function(d){ return d.rate; }))
    };
  }

  /* 28 days of actual demand, then a 14-day forecast with an 80%
     range that widens with the horizon. One day next week carries
     a surge, so the forecast has something worth acting on. */
  function forecast(key){
    var s = SPECS[key], all = history(key).days, f = s.ai.reqFactor;
    var past = all.slice(HIST - 28), base = all.slice(HIST - 56), rand = rng(key + ':fc');
    var dow = [0, 1, 2, 3, 4, 5, 6].map(function(w){
      return avg(base.filter(function(d){ return d.date.getDay() === w; })
                     .map(function(d){ return d.vol * f; }));
    });
    var top = Math.max.apply(null, dow), cap = Math.round(top * 1.08);
    /* the surge lands on the first open day at or after surge.day */
    var surge = s.ai.surge.day;
    while(surge < 13 && dow[addDays(today, surge).getDay()] < top * 0.5) surge++;
    var pts = past.map(function(d){
      return {date:d.date, actual:Math.round(d.vol * f), fc:null, lo:null, hi:null};
    });

    /* the forecast line starts on the last actual so the two join */
    var last = pts[pts.length - 1];
    last.fc = last.lo = last.hi = last.actual;

    for(var h = 1; h <= 14; h++){
      var date = addDays(today, h - 1);
      var mean = dow[date.getDay()] * (1 + 0.04 * (rand() * 2 - 1));
      if(h - 1 === surge) mean = Math.max(mean, top) * (1 + s.ai.surge.pct);
      var sd = mean * (0.05 + 0.012 * h);
      pts.push({date:date, actual:null, fc:Math.round(mean),
                lo:Math.max(0, Math.round(mean - 1.28 * sd)), hi:Math.round(mean + 1.28 * sd)});
    }
    return {pts:pts, cap:cap, today:28};
  }

  /* ---------- number formats ---------- */
  function num(n){
    return n >= 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K'
                      : Math.round(n).toLocaleString('en-US');
  }
  function pct(v){ return v.toFixed(1) + '%'; }
  function mins(m){ return m < 1 ? Math.round(m * 60) + ' sec' : m + ' min'; }
  /* "Visits" -> "visits", but "ED arrivals" keeps its capitals */
  function lower(s){ return s.replace(/^[A-Z](?=[a-z])/, function(c){ return c.toLowerCase(); }); }

  /* ============================================================
     CHARTS
     Inline SVG at the container's pixel size. Marks follow the
     house rules: bars capped at 24px with 4px rounded data-ends
     square at the baseline, 2px lines, end dots with a surface
     ring, hairline solid grid, text in ink tokens only.
     ============================================================ */
  var M = {t:16, r:18, b:30, l:46};   /* b holds the x-axis labels */

  function el(tag, attrs, parent){
    var n = document.createElementNS(SVGNS, tag);
    for(var k in attrs) n.setAttribute(k, attrs[k]);
    if(parent) parent.appendChild(n);
    return n;
  }
  function txt(parent, x, y, s, cls, anchor){
    var t = el('text', {x:x, y:y, 'class':cls, 'text-anchor':anchor || 'middle'}, parent);
    t.textContent = s;
    return t;
  }

  function niceScale(lo, hi, n){
    var raw = (hi - lo) / n || 1;
    var mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), f = raw / mag;
    var step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
    lo = Math.floor(lo / step) * step;
    hi = Math.ceil(hi / step) * step;
    var ticks = [];
    for(var v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(6));
    return {lo:lo, hi:hi, ticks:ticks};
  }

  function frame(host, aria){
    var w = host.clientWidth, h = host.clientHeight;
    if(w < 120 || h < 80) return null;   /* sheet hidden: wait for the observer */
    host.textContent = '';
    var a = {w:w, h:h, x:M.l, y:M.t, pw:w - M.l - M.r, ph:h - M.t - M.b};
    a.svg = el('svg', {width:w, height:h, role:'img', tabindex:'0', 'aria-label':aria}, host);
    a.tip = document.createElement('div');
    a.tip.className = 'viz-tip';
    host.appendChild(a.tip);
    return a;
  }

  function grid(a, sc, fmt){
    var y = function(v){ return a.y + a.ph - (v - sc.lo) / (sc.hi - sc.lo) * a.ph; };
    sc.ticks.forEach(function(v, i){
      var py = Math.round(y(v)) + 0.5;
      el('line', {x1:a.x, x2:a.x + a.pw, y1:py, y2:py, 'class':i === 0 ? 'viz-base' : 'viz-grid'}, a.svg);
      txt(a.svg, a.x - 8, py + 3.5, fmt(v), 'viz-tick', 'end');
    });
    return y;
  }

  function xTicks(a, xs, labels){
    var room = Math.max(1, Math.floor(a.pw / 62));
    var every = Math.ceil(labels.length / room);
    labels.forEach(function(l, i){
      if(i % every) return;
      txt(a.svg, xs[i], a.y + a.ph + 19, l, 'viz-tick');
    });
  }

  /* One tooltip per chart. Value first, label second; rows are keyed
     with a short line in the series colour. textContent throughout. */
  function showTip(a, x, y, title, rows){
    var tip = a.tip;
    tip.textContent = '';
    var h = document.createElement('div');
    h.className = 'tt';
    h.textContent = title;
    tip.appendChild(h);
    rows.forEach(function(r){
      var row = document.createElement('div'); row.className = 'row';
      if(r.key){ var k = document.createElement('i'); k.className = 'ln ' + r.key; row.appendChild(k); }
      var v = document.createElement('b'); v.textContent = r.v; row.appendChild(v);
      var l = document.createElement('span'); l.textContent = r.k; row.appendChild(l);
      tip.appendChild(row);
    });
    tip.style.left = Math.max(70, Math.min(a.w - 70, x)) + 'px';
    tip.style.top  = y + 'px';
    tip.classList.add('on');
  }
  function hideTip(a){ a.tip.classList.remove('on'); }

  /* Pointer and keyboard both drive the same index. */
  function interact(a, n, pick, clear){
    var cur = -1;
    function go(i){ cur = Math.max(0, Math.min(n - 1, i)); pick(cur); }
    var hit = el('rect', {x:a.x, y:a.y, width:a.pw, height:a.ph, 'class':'viz-hit'}, a.svg);
    hit.addEventListener('pointermove', function(e){
      var r = a.svg.getBoundingClientRect();
      go(a.index(e.clientX - r.left));
    });
    hit.addEventListener('pointerleave', function(){ cur = -1; clear(); });
    a.svg.addEventListener('focus', function(){ go(cur < 0 ? n - 1 : cur); });
    a.svg.addEventListener('blur', function(){ cur = -1; clear(); });
    a.svg.addEventListener('keydown', function(e){
      var k = e.key;
      if(k === 'ArrowLeft')  { e.preventDefault(); go(cur - 1); }
      if(k === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      if(k === 'Home')       { e.preventDefault(); go(0); }
      if(k === 'End')        { e.preventDefault(); go(n - 1); }
    });
  }

  /* ---------- columns ---------- */
  function drawBars(host, pts, o){
    var a = frame(host, o.aria);
    if(!a) return;
    var n = pts.length, vals = pts.map(function(p){ return p.vol; });
    var sc = niceScale(0, Math.max.apply(null, vals) * 1.12, 4);
    var y = grid(a, sc, num);
    var slot = a.pw / n, bw = Math.min(24, Math.max(2, slot * 0.62));
    var xs = pts.map(function(p, i){ return a.x + slot * i + slot / 2; });
    var bars = [];

    pts.forEach(function(p, i){
      var top = y(p.vol), base = y(0), hgt = base - top;
      if(hgt <= 0){ bars.push(null); return; }
      var r = Math.min(4, bw / 2, hgt), x0 = xs[i] - bw / 2, x1 = xs[i] + bw / 2;
      bars.push(el('path', {'class':'viz-bar', d:
        'M' + x0 + ',' + base + 'V' + (top + r) + 'Q' + x0 + ',' + top + ' ' + (x0 + r) + ',' + top +
        'H' + (x1 - r) + 'Q' + x1 + ',' + top + ' ' + x1 + ',' + (top + r) + 'V' + base + 'Z'}, a.svg));
    });

    /* label the latest open day and the peak, never every bar */
    var peak = vals.indexOf(Math.max.apply(null, vals)), latest = n - 1;
    while(latest > 0 && !vals[latest]) latest--;
    [latest, peak].forEach(function(i, k){
      if(k === 1 && Math.abs(i - latest) < 3) return;
      txt(a.svg, xs[i], y(vals[i]) - 7, num(vals[i]), 'viz-lab');
    });

    xTicks(a, xs, pts.map(function(p){ return p.label; }));

    a.index = function(px){ return Math.floor((px - a.x) / slot); };
    interact(a, n, function(i){
      bars.forEach(function(b, j){ if(b) b.classList.toggle('hot', j === i); });
      showTip(a, xs[i], y(vals[i]) - 4, pts[i].long, [{v:num(vals[i]), k:o.unit}]);
    }, function(){
      bars.forEach(function(b){ if(b) b.classList.remove('hot'); });
      hideTip(a);
    });
  }

  /* ---------- lines (rate trend and forecast) ----------
     o.series: [{vals, cls, key, name, fmt}]  nulls break the line
     o.band:   {lo, hi}                       shaded range
     o.ref:    {v, label}                     hairline target/capacity
     o.marks:  [{i, label}]                   vertical annotations
     o.zero:   start the y-axis at 0 */
  function drawLines(host, o){
    var a = frame(host, o.aria);
    if(!a) return;
    var n = o.labels.length, all = [];
    o.series.forEach(function(s){ s.vals.forEach(function(v){ if(v != null) all.push(v); }); });
    if(o.band) o.band.hi.forEach(function(v){ if(v != null) all.push(v); });
    if(o.ref) all.push(o.ref.v);
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), pad = (hi - lo) * 0.12 || 1;
    var sc = niceScale(o.zero ? 0 : Math.max(0, lo - pad), hi + pad, 4);
    var y = grid(a, sc, o.yfmt);
    var xs = o.labels.map(function(l, i){ return a.x + (n === 1 ? a.pw / 2 : i / (n - 1) * a.pw); });

    function path(vals){
      var d = '', on = false;
      vals.forEach(function(v, i){
        if(v == null){ on = false; return; }
        d += (on ? 'L' : 'M') + xs[i].toFixed(1) + ',' + y(v).toFixed(1);
        on = true;
      });
      return d;
    }

    if(o.band){
      var idx = [];
      o.band.hi.forEach(function(v, i){ if(v != null) idx.push(i); });
      var d = idx.map(function(i, k){ return (k ? 'L' : 'M') + xs[i].toFixed(1) + ',' + y(o.band.hi[i]).toFixed(1); }).join('') +
              idx.slice().reverse().map(function(i){ return 'L' + xs[i].toFixed(1) + ',' + y(o.band.lo[i]).toFixed(1); }).join('') + 'Z';
      el('path', {d:d, 'class':'viz-band'}, a.svg);
    }

    if(o.area){
      var v0 = o.series[0].vals;
      el('path', {'class':'viz-area', d:path(v0) + 'L' + xs[n - 1] + ',' + (a.y + a.ph) + 'L' + xs[0] + ',' + (a.y + a.ph) + 'Z'}, a.svg);
    }

    if(o.ref){
      var ry = Math.round(y(o.ref.v)) + 0.5;
      el('line', {x1:a.x, x2:a.x + a.pw, y1:ry, y2:ry, 'class':'viz-ref'}, a.svg);
      txt(a.svg, a.x + 4, ry - 6, o.ref.label, 'viz-note', 'start');
    }

    (o.marks || []).forEach(function(m){
      if(m.i < 0) return;
      var mx = Math.round(xs[m.i]) + 0.5;
      el('line', {x1:mx, x2:mx, y1:a.y, y2:a.y + a.ph, 'class':'viz-ref'}, a.svg);
      txt(a.svg, mx + (m.i > n * 0.7 ? -5 : 5), a.y + 9, m.label, 'viz-note', m.i > n * 0.7 ? 'end' : 'start');
    });

    o.series.forEach(function(s){ el('path', {d:path(s.vals), 'class':'viz-line ' + (s.cls || '')}, a.svg); });

    /* end dot and value on the series the chart is about */
    var main = o.series[0].vals, last = -1;
    main.forEach(function(v, i){ if(v != null) last = i; });
    if(last >= 0 && o.endLabel){
      el('circle', {cx:xs[last], cy:y(main[last]), r:4, 'class':'viz-dot'}, a.svg);
      txt(a.svg, xs[last] - 8, y(main[last]) - 10, o.series[0].fmt(main[last]), 'viz-lab', 'end');
    }

    xTicks(a, xs, o.labels);

    var cross = el('line', {y1:a.y, y2:a.y + a.ph, 'class':'viz-cross', visibility:'hidden'}, a.svg);
    var dots = o.series.map(function(){ return el('circle', {r:4, 'class':'viz-dot', visibility:'hidden'}, a.svg); });

    a.index = function(px){ return Math.round((px - a.x) / a.pw * (n - 1)); };
    interact(a, n, function(i){
      var x = xs[i], rows = [], topY = a.y + a.ph;
      cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.setAttribute('visibility', 'visible');
      o.series.forEach(function(s, k){
        var v = s.vals[i];
        /* the forecast's first point is the last actual: list it once */
        if(v == null || (k > 0 && o.series[0].vals[i] != null)){ dots[k].setAttribute('visibility', 'hidden'); return; }
        dots[k].setAttribute('cx', x); dots[k].setAttribute('cy', y(v)); dots[k].setAttribute('visibility', 'visible');
        rows.push({key:s.key, v:s.fmt(v), k:s.name});
        topY = Math.min(topY, y(v));
      });
      if(o.band && o.band.lo[i] != null && o.series[0].vals[i] == null){
        rows.push({key:'band', v:o.series[1].fmt(o.band.lo[i]) + '–' + o.series[1].fmt(o.band.hi[i]), k:'80% range'});
        topY = Math.min(topY, y(o.band.hi[i]));
      }
      showTip(a, x, topY - 6, o.long[i], rows);
    }, function(){
      cross.setAttribute('visibility', 'hidden');
      dots.forEach(function(d){ d.setAttribute('visibility', 'hidden'); });
      hideTip(a);
    });
  }

  /* Charts redraw at their real size: on resize, and when the
     #demos sheet goes from display:none to visible. */
  var draws = [];
  function register(host, fn){
    draws.push({host:host, fn:fn});
    if(window.ResizeObserver){
      var w0 = -1;
      new ResizeObserver(function(){
        if(host.clientWidth === w0) return;
        w0 = host.clientWidth;
        fn();
      }).observe(host);
    }
  }
  if(!window.ResizeObserver){
    window.addEventListener('resize', function(){ draws.forEach(function(d){ d.fn(); }); });
    window.addEventListener('hashchange', function(){ draws.forEach(function(d){ d.fn(); }); });
  }

  function table(host, head, rows){
    host.textContent = '';
    var t = document.createElement('table');
    t.className = 'brk-table';
    var tr = document.createElement('tr');
    head.forEach(function(h, i){
      var th = document.createElement('th');
      th.textContent = h;
      if(i) th.className = 'num';
      tr.appendChild(th);
    });
    var thead = document.createElement('thead'); thead.appendChild(tr); t.appendChild(thead);
    var tb = document.createElement('tbody');
    rows.forEach(function(r){
      var row = document.createElement('tr');
      r.forEach(function(c, i){
        var td = document.createElement('td');
        td.textContent = c;
        if(i) td.className = 'num';
        row.appendChild(td);
      });
      tb.appendChild(row);
    });
    t.appendChild(tb);
    host.appendChild(t);
  }

  /* ============================================================
     DEMO A — workflow automation
     Hours saved = minutes of every switched-on step × weekly
     volume. Switching a step off moves the figure; running a
     sample patient walks the steps and logs what each one did.
     ============================================================ */
  var wfSteps = $('#wfSteps'), wfLog = $('#wfLog'), wfRun = $('#wfRun');
  var wfTimers = [];

  function wfReset(){
    wfTimers.forEach(clearTimeout);
    wfTimers = [];
    wfLog.textContent = '';
    wfRun.disabled = false;
    $$('.wf-step', wfSteps).forEach(function(r){ r.classList.remove('run', 'done'); });
  }

  function wfRender(){
    var wf = SPECS[spec].wf;
    wfReset();
    $('#wfTrigger').textContent = 'Template · ' + $('#specBar button.on').textContent;
    $('#wfTitle').textContent = wf.title;
    wfSteps.textContent = '';

    var trig = document.createElement('li');
    trig.className = 'wf-step wf-trig';
    trig.innerHTML = '<span class="wf-no"><svg aria-hidden="true"><use href="#i-flow"/></svg></span>' +
                     '<span class="wf-main"><span class="wf-name">Trigger</span><span class="wf-sub"></span></span>';
    $('.wf-sub', trig).textContent = wf.trigger;
    wfSteps.appendChild(trig);

    wf.steps.forEach(function(s, i){
      var li = document.createElement('li');
      li.className = 'wf-step';
      li.setAttribute('data-i', i);
      li.innerHTML = '<span class="wf-no"></span><span class="wf-main"><span class="wf-name"></span>' +
                     '<span class="wf-sub"></span></span><button type="button" class="switch" role="switch" aria-checked="true"></button>';
      $('.wf-no', li).textContent = i + 1;
      $('.wf-name', li).textContent = s.name;
      $('.wf-sub', li).textContent = s.at + ' · saves ' + mins(s.min) + ' per ' + wf.per;
      var sw = $('.switch', li);
      sw.setAttribute('aria-label', s.name);
      sw.addEventListener('click', function(){
        var on = sw.getAttribute('aria-checked') !== 'true';
        sw.setAttribute('aria-checked', on ? 'true' : 'false');
        li.classList.toggle('off', !on);
        wfReset();
        wfTotals();
      });
      wfSteps.appendChild(li);
    });
    wfTotals();
  }

  function wfOn(){
    return $$('.wf-step[data-i]', wfSteps).map(function(li){
      return !li.classList.contains('off');
    });
  }

  function wfTotals(){
    var wf = SPECS[spec].wf, on = wfOn();
    var m = sum(wf.steps.map(function(s, i){ return on[i] ? s.min : 0; }));
    var hrs = m * wf.volume / 60;
    $('#wfHours').textContent = hrs.toFixed(hrs < 10 ? 1 : 0);
    $('#wfHoursS').textContent = hrs ? '≈ ' + (hrs / 40).toFixed(1) + ' full-time staff' : 'everything is manual';
    $('#wfCount').textContent = on.filter(Boolean).length + ' of ' + on.length;
    $('#wfCountS').textContent = 'per ' + wf.per;
    $('#wfAssume').textContent = 'Estimate: ' + wf.volume + ' ' + wf.per + 's a week × the staff minutes each ' +
      'switched-on step would take by hand (' + (+m.toFixed(1)) + ' min per ' + wf.per + '). Sample figures, not a guarantee.';
  }

  function wfLogLine(at, text, skip){
    var li = document.createElement('li');
    if(skip) li.className = 'skip';
    var t = document.createElement('span'); t.className = 't'; t.textContent = at;
    var s = document.createElement('span'); s.textContent = text;
    li.appendChild(t); li.appendChild(s);
    wfLog.appendChild(li);
  }

  function wfStart(){
    var wf = SPECS[spec].wf, on = wfOn(), rows = $$('.wf-step[data-i]', wfSteps);
    var id = SPECS[spec].ai.who + ' #' + (4000 + Math.floor(rng(spec + ':wf')() * 5000));
    wfReset();
    wfRun.disabled = true;
    wfLogLine(wf.start, wf.trigger + ' (' + id + ')');

    var saved = 0;
    function step(i){
      if(i > 0) rows[i - 1].classList.remove('run');
      if(i === rows.length){
        wfLogLine('Done', on.filter(Boolean).length + ' of ' + on.length + ' steps ran with no staff time. ' +
          'Saved about ' + (+saved.toFixed(1)) + ' minutes on this ' + wf.per + '.');
        wfRun.disabled = false;
        return;
      }
      var s = wf.steps[i];
      if(on[i]){
        rows[i].classList.add('run', 'done');
        saved += s.min;
        wfLogLine(s.at, s.log);
      } else {
        wfLogLine(s.at, s.name + ' — switched off, left for staff to do by hand', true);
      }
      if(STATIC) step(i + 1);
      else wfTimers.push(setTimeout(function(){ step(i + 1); }, 750));
    }
    step(0);
  }

  wfRun.addEventListener('click', wfStart);

  /* ============================================================
     DEMO B — analytics dashboard
     The first two tiles are computed from the charted days, so
     the tiles, charts and table always agree.
     ============================================================ */
  function dbRender(){
    var s = SPECS[spec].db, v = view(spec, range);
    var per = range === 28 ? 'prior 4 weeks' : 'prior 13 weeks';
    $('#dbOrg').textContent = SPECS[spec].note.split(' · ').slice(0, 2).join(' · ');

    /* ---- KPI tiles ---- */
    var volChg = (v.vol - v.vol0) / v.vol0 * 100;
    var rateChg = v.rate - v.rate0;
    var tiles = [
      {label:s.vol.noun, value:num(v.vol), d:Math.abs(volChg).toFixed(1) + '%', up:volChg >= 0, good:volChg >= 0},
      {label:s.rate.name, value:pct(v.rate), d:Math.abs(rateChg).toFixed(1) + ' pts', up:rateChg >= 0,
       good:s.rate.lowerBetter ? rateChg < 0 : rateChg > 0}
    ].concat(s.kpis.map(function(k){
      return {label:k.label, value:k.v[range], d:k.d[range], up:k.up, good:k.good};
    }));

    var host = $('#dbKpis');
    host.textContent = '';
    tiles.forEach(function(t){
      var d = document.createElement('div'); d.className = 'tile';
      d.innerHTML = '<div class="tile-l"></div><div class="tile-n"></div><div class="kpi-d"><b></b> <span></span></div>';
      $('.tile-l', d).textContent = t.label;
      $('.tile-n', d).textContent = t.value;
      $('.kpi-d', d).classList.add(t.good ? 'good' : 'bad');
      $('.kpi-d b', d).textContent = (t.up ? '▲ ' : '▼ ') + t.d;
      $('.kpi-d span', d).textContent = 'vs ' + per + (t.good ? '' : ' · needs a look');
      host.appendChild(d);
    });

    /* ---- charts ---- */
    var unit = range === 28 ? 'per day' : 'per week';
    $('#dbVolT').textContent = s.vol.noun + ' ' + unit;
    $('#dbVolS').textContent = (range === 28 ? 'Last 4 weeks' : 'Last 13 weeks') + ' · total ' + num(v.vol);
    $('#dbRateT').textContent = s.rate.name;
    $('#dbRateS').textContent = (range === 28 ? '7-day rolling average' : 'Weekly average') +
      ' · target ' + s.rate.target + '% · ' + (s.rate.lowerBetter ? 'lower is better' : 'higher is better');

    var peak = v.pts.reduce(function(b, p){ return p.vol > b.vol ? p : b; }, v.pts[0]);
    drawBars($('#dbVol'), v.pts, {
      unit: lower(s.vol.noun),
      aria: s.vol.noun + ' ' + unit + ', ' + (range === 28 ? 'last 4 weeks' : 'last 13 weeks') +
            '. Total ' + num(v.vol) + '; peak ' + num(peak.vol) + ' on ' + peak.long + '. Full figures in the table below.'
    });

    var first = v.pts[0].rate, end = v.pts[v.pts.length - 1].rate;
    drawLines($('#dbRate'), {
      labels: v.pts.map(function(p){ return p.label; }),
      long:   v.pts.map(function(p){ return p.long; }),
      series: [{vals:v.pts.map(function(p){ return p.rate; }), key:'k1', name:lower(s.rate.name), fmt:pct}],
      endLabel: true,   /* no area wash: this axis does not start at zero */
      ref:  {v:s.rate.target, label:'Target ' + s.rate.target + '%'},
      marks: [{i:v.ev, label:s.rate.event}],
      yfmt: function(t){ return t + '%'; },
      aria: s.rate.name + ', from ' + pct(first) + ' to ' + pct(end) + ' over the range. Full figures in the table below.'
    });

    /* ---- breakdown: volume split by segment, with that segment's rate ---- */
    var b = s.brk;
    $('#dbBrkT').textContent = b.title;
    var tb = $('#dbBrk');
    tb.textContent = '';
    var head = document.createElement('thead');
    head.innerHTML = '<tr><th></th><th class="num"></th><th>Share</th><th class="num"></th></tr>';
    var ths = $$('th', head);
    ths[0].textContent = b.col; ths[1].textContent = s.vol.noun; ths[3].textContent = s.rate.name;
    tb.appendChild(head);
    var body = document.createElement('tbody');
    var drift = range === 28 ? 1 : (s.rate.lowerBetter ? 1.06 : 0.97);
    b.rows.forEach(function(r){
      var tr = document.createElement('tr');
      tr.innerHTML = '<td></td><td class="num"></td><td><span class="share"><span class="share-bar"><span></span></span><span class="share-n"></span></span></td><td class="num"></td>';
      var td = $$('td', tr);
      td[0].textContent = r[0];
      td[1].textContent = num(v.vol * r[1]);
      $('.share-bar span', tr).style.width = (r[1] * 100 / 0.6) + '%';   /* 60% share fills the track */
      $('.share-n', tr).textContent = Math.round(r[1] * 100) + '%';
      td[3].textContent = pct(r[2] * drift);
      body.appendChild(tr);
    });
    tb.appendChild(body);

    /* ---- table twin of both charts ---- */
    table($('#dbTable'), [range === 28 ? 'Day' : 'Week', s.vol.noun, s.rate.name],
      v.pts.map(function(p){ return [p.long, num(p.vol), pct(p.rate)]; }));
  }

  /* ============================================================
     DEMO C — analytics intelligence
     Expected empty slots = the sum of each appointment's risk,
     except slots with a backup on standby. An extra reminder
     cuts that appointment's risk; a backup removes it.
     ============================================================ */
  var aiRows = [], aiStart = 0;

  function level(r){ return r >= 40 ? 'high' : r >= 20 ? 'mid' : 'low'; }
  var LEVEL = {high:'High', mid:'Medium', low:'Low'};

  function aiRender(){
    var ai = SPECS[spec].ai, rand = rng(spec + ':ai');
    $('#aiDate').textContent = 'Tomorrow · ' + addDays(today, 1).toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'});
    $('.sub-h', $('#demo-ai')).textContent = ai.listTitle;
    $('#aiExp').parentNode.querySelector('.tile-l').textContent = ai.exp;
    $('#aiHigh').parentNode.querySelector('.tile-l').textContent = 'High-risk ' + ai.unit;
    $('#aiWait').parentNode.querySelector('.tile-l').textContent = ai.tile[0];
    $('#aiWait').parentNode.querySelector('.tile-s').textContent = ai.tile[1];

    aiRows = ai.list.map(function(r){
      return {time:r[0], type:r[1], risk:r[2], why:r[3].slice(), id:ai.who + ' #' + (4000 + Math.floor(rand() * 5000)),
              reminded:false, standby:false};
    });
    aiStart = aiExpected();

    var list = $('#aiList');
    list.textContent = '';
    aiRows.forEach(function(row, i){
      var d = document.createElement('div');
      d.className = 'risk';
      d.innerHTML =
        '<div class="risk-time"></div>' +
        '<div class="risk-main"><div class="risk-who"></div>' +
          '<div class="risk-meter"><span class="meter"><span></span></span><span class="risk-pct"></span><span class="risk-lvl"></span></div>' +
          '<div class="risk-why"></div></div>' +
        '<div class="risk-act"><button type="button" class="btn btn-sm btn-ghost" data-act="remind"></button>' +
          '<button type="button" class="btn btn-sm" data-act="standby"></button></div>';
      $('.risk-time', d).textContent = row.time;
      $('.risk-who', d).textContent = row.id + ' · ' + row.type;
      $('[data-act="remind"]', d).textContent = ai.act1;
      $('[data-act="standby"]', d).textContent = ai.act2;
      $('[data-act="remind"]', d).addEventListener('click', function(){
        row.reminded = true;
        row.risk = Math.round(row.risk * 0.55);
        row.why.push('Extra reminder sent');
        aiRow(d, row); aiTotals();
      });
      $('[data-act="standby"]', d).addEventListener('click', function(){
        row.standby = true;
        row.why.push(ai.standby);
        aiRow(d, row); aiTotals();
      });
      row.el = d;
      aiRow(d, row);
      list.appendChild(d);
    });

    var alerts = $('#aiAlerts');
    alerts.textContent = '';
    ai.alerts.forEach(function(a){
      var n = document.createElement('div');
      n.className = 'note alert';
      n.innerHTML = '<h4><svg aria-hidden="true"><use href="#i-warn"/></svg><span></span></h4><p></p>';
      $('h4 span', n).textContent = a[0];
      $('p', n).textContent = a[1];
      alerts.appendChild(n);
    });

    aiTotals();
    fcRender();
  }

  function aiRow(d, row){
    var lv = row.standby ? 'low' : level(row.risk);
    d.className = 'risk ' + lv + (row.standby || row.reminded ? ' handled' : '');
    $('.meter span', d).style.width = (row.standby ? 0 : row.risk) + '%';
    $('.risk-pct', d).textContent = row.standby ? 'Covered' : row.risk + '%';
    $('.risk-lvl', d).textContent = row.standby ? 'Covered' : LEVEL[lv] + ' risk';
    var why = $('.risk-why', d);
    why.textContent = '';
    row.why.forEach(function(w){ var s = document.createElement('span'); s.textContent = w; why.appendChild(s); });
    var b1 = $('[data-act="remind"]', d), b2 = $('[data-act="standby"]', d);
    b1.disabled = row.reminded || row.standby;
    b2.disabled = row.standby;
    /* reminders matter at any level; a backup is only worth it on high risk */
    b2.hidden = level(row.risk) !== 'high' && !row.standby;
  }

  function aiExpected(){
    return sum(aiRows.map(function(r){ return r.standby ? 0 : r.risk / 100; }));
  }

  function aiTotals(){
    var e = aiExpected();
    $('#aiExp').textContent = e.toFixed(1);
    $('#aiExpS').textContent = 'tomorrow, of ' + aiRows.length + ' shown' + (e < aiStart - 0.05 ? ' · was ' + aiStart.toFixed(1) : '');
    $('#aiHigh').textContent = aiRows.filter(function(r){ return !r.standby && r.risk >= 40; }).length;
    $('#aiWait').textContent = aiRows.filter(function(r){ return r.standby; }).length;
    var acted = aiRows.filter(function(r){ return r.reminded || r.standby; }).length;
    $('#aiHint').textContent = acted
      ? acted + ' action' + (acted === 1 ? '' : 's') + ' taken · ' + aiStart.toFixed(1) + ' → ' + e.toFixed(1)
      : 'Act on a flagged appointment';
  }

  function fcRender(){
    var ai = SPECS[spec].ai, f = forecast(spec), p = f.pts;
    var future = p.slice(f.today);
    var peak = future.reduce(function(b, d){ return d.fc > b.fc ? d : b; }, future[0]);
    var over = peak.fc - f.cap;

    $('#fcT').textContent = ai.what.charAt(0).toUpperCase() + ai.what.slice(1) + ' — last 4 weeks and next 14 days';
    $('#fcS').textContent = over > 0
      ? 'Busiest day ahead: ' + wmd(peak.date) + ', about ' + num(peak.fc) + ' — ' + num(over) + ' over a capacity of ' + num(f.cap) + ' a day. Worth adding staff now.'
      : 'No day ahead is forecast over the capacity of ' + num(f.cap) + ' a day.';

    drawLines($('#aiFc'), {
      labels: p.map(function(d){ return md(d.date); }),
      long:   p.map(function(d, i){ return wmd(d.date) + (i >= f.today ? ' · forecast' : ''); }),
      series: [
        {vals:p.map(function(d){ return d.actual; }), key:'k1', name:'actual', fmt:num},
        {vals:p.map(function(d){ return d.fc; }), cls:'fc', key:'k1 dash', name:'forecast', fmt:num}
      ],
      band: {lo:p.map(function(d){ return d.lo; }), hi:p.map(function(d){ return d.hi; })},
      ref:  {v:f.cap, label:'Capacity ' + num(f.cap) + ' a day'},
      marks: [{i:f.today, label:'Today'}],
      zero: true,
      yfmt: num,
      aria: ai.what + ': 28 days of actuals and a 14-day forecast with an 80% range. ' + $('#fcS').textContent +
            ' Full figures in the table below.'
    });

    table($('#aiTable'), ['Day', 'Actual', 'Forecast', '80% range'], p.map(function(d, i){
      return [wmd(d.date),
              d.actual != null ? num(d.actual) : '—',
              i >= f.today ? num(d.fc) : '—',
              i >= f.today ? num(d.lo) + '–' + num(d.hi) : '—'];
    }));
  }

  /* ============================================================
     SWITCHERS
     ============================================================ */
  function setSpec(key){
    if(!SPECS[key]) return;
    spec = key;
    $$('#specBar button').forEach(function(b){
      var on = b.getAttribute('data-spec') === key;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    $('#specNote').textContent = SPECS[key].note;
    wfRender();
    dbRender();
    aiRender();
    if(CAPTURE) wfStart();
  }

  $$('#specBar button').forEach(function(b){
    b.addEventListener('click', function(){ setSpec(b.getAttribute('data-spec')); });
  });

  $$('[data-range]').forEach(function(b){
    b.addEventListener('click', function(){
      range = +b.getAttribute('data-range');
      $$('[data-range]').forEach(function(x){
        var on = x === b;
        x.classList.toggle('on', on);
        x.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      dbRender();
    });
  });

  /* "Try the hospital demo" and friends on the industries page */
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('[data-preset]');
    if(a) setSpec(a.getAttribute('data-preset'));
  });

  register($('#dbVol'),  dbRender);
  register($('#dbRate'), dbRender);
  register($('#aiFc'),   fcRender);

  setSpec(spec);

})();
