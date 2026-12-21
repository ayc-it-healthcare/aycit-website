/* ============================================================
   AYC IT HEALTHCARE — router and product demos

   The site is one document. Each <section class="sheet"> is a
   page; the hash selects which one is on, and the label block
   in the footer updates to match.

   The Meridian and Equinox demos are real: the field switcher
   redraws the storefront from MERIDIAN_FIELDS, and marking a dose
   taken or missed on #equinox moves the adherence figure and the
   care team view. The demos keep their state in the page and talk
   to no server. The enquiry form is the one exception: it posts
   to contact.php.

   The automation, dashboard and intelligence demos on #demos
   live in analytics.js, which loads after this file.

   Old links keep working: #pharmacy, #gap and #coverage were
   pharmacy pages and now open the Pharmacies card on
   #industries (see ALIASES).

   To change the contact details, edit CONTACT below. That is
   the only place they are defined.

   ?capture=1  forces every reveal animation to its finished
               state and skips the observer. Used when
               exporting the pages to Figma so nothing lands
               at opacity 0.
   ============================================================ */
(function(){
  'use strict';

  var CONTACT = {
    email:     'contact@aycit.org',
    hours:     'Mon–Fri, 9:00–6:00 · Sat, 10:00–2:00',
    /* TODO: confirm with founders — where software clients can be served from */
    serving:   'Research, software and analytics: remote, wherever you are'
  };

  var SECTIONS = {
    home:       {title:'OVERVIEW',   no:'AYC-001', doc:'Healthcare research & technical development'},
    services:   {title:'SERVICES',   no:'AYC-002', doc:'Services'},
    industries: {title:'INDUSTRIES', no:'AYC-003', doc:'Industries'},
    demos:      {title:'LIVE DEMOS', no:'AYC-004', doc:'Live demos'},
    meridian:   {title:'MERIDIAN',   no:'AYC-005', doc:'Meridian'},
    equinox:    {title:'EQUINOX',    no:'AYC-006', doc:'Equinox'},
    partner:    {title:'CONTACT',    no:'AYC-007', doc:'Contact'}
  };

  /* hash -> [sheet, id of the block to land on] */
  var ALIASES = {
    pharmacy: ['industries', 'ind-pharmacy'],
    gap:      ['industries', 'ind-pharmacy'],
    coverage: ['industries', 'ind-pharmacy']
  };

  var $  = function(s, r){ return (r || document).querySelector(s); };
  var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* LEGACY HASH REDIRECTS */

var LEGACY_ROUTES = {
  home: '/',
  services: '/services/',
  industries: '/industries/',
  demos: '/demos/',
  meridian: '/meridian/',
  equinox: '/equinox/',
  partner: '/contact/',
  pharmacy: '/industries/#ind-pharmacy',
  gap: '/industries/#ind-pharmacy',
  coverage: '/industries/#ind-pharmacy'
};

function redirectLegacyHash() {
  /* Only redirect legacy URLs from the homepage. */
  if (window.location.pathname !== '/') {
    return false;
  }

  var hash = window.location.hash.slice(1);

  if (!Object.prototype.hasOwnProperty.call(LEGACY_ROUTES, hash)) {
    return false;
  }

  var destination = new URL(
    LEGACY_ROUTES[hash],
    window.location.origin
  );

  /* Preserve existing query parameters. */
  destination.search = window.location.search;

  window.location.replace(destination.href);

  return true;
}

if (redirectLegacyHash()) {
  return;
}

window.addEventListener('hashchange', redirectLegacyHash);

  /* Detect standalone pages */
var sheets = $$('.sheet');
var standalonePage = sheets.length === 1;

var currentPage = standalonePage
  ? sheets[0].dataset.sheet
  : null;

  var navEl   = $('#nav'),
      burger  = $('#burger'),
      lbTitle = $('#lbTitle'),
      lbNo    = $('#lbNo');

  /* Chrome restores the previous scroll offset on reload, which lands
     mid-page and fights the router's scrollTo(0,0). We place the page
     ourselves. */
  if('scrollRestoration' in history) history.scrollRestoration = 'manual';

  var CAPTURE = /(?:^|[?&])capture=1(?:&|$)/.test(location.search);
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STATIC  = CAPTURE || REDUCED;

  /* ---------- contact details, written once ---------- */
  (function(){
    var set = function(id, text){
      var el = document.getElementById(id);
      if(el) el.textContent = text;
    };
    set('c-email',   CONTACT.email);
    set('c-hours',   CONTACT.hours);
    set('c-serving', CONTACT.serving);

    var emailEl = $('#c-email');
    if(emailEl) emailEl.setAttribute('href', 'mailto:' + CONTACT.email);
  })();

  /* ---------- stamps ---------- */
  var now = new Date();
  $('#yr').textContent = now.getFullYear();
  $('#lbDate').textContent = now.toLocaleDateString('en-US', {year:'numeric', month:'2-digit', day:'2-digit'});
  var mDate = $('#mDate');
  if(mDate) mDate.textContent = now.toLocaleDateString('en-US', {weekday:'long', year:'numeric', month:'long', day:'numeric'});
  var refNo = $('#refNo');
  if(refNo){
    refNo.textContent = 'Ref ' + String(now.getFullYear()).slice(2) + '-' +
                      String(Math.floor(Math.random() * 899) + 100);
}

  /* Meridian refill dates count forward from today, so the demo never
     shows a due date that has already passed. data-due is the days of
     supply left. */
  $$('[data-due]').forEach(function(el){
    var d = new Date(now);
    d.setDate(d.getDate() + Number(el.getAttribute('data-due')));
    el.textContent = d.toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'});
  });

  /* ============================================================
     SHEET ROUTER
     ============================================================ */
  var io = null;
  var landAt = null;   /* block to scroll to once the sheet is on */

function show(name){

  if(standalonePage){
    name = currentPage;
  }

  if(ALIASES[name]){
    landAt = ALIASES[name][1];
    name = ALIASES[name][0];
  }

  if(!SECTIONS[name]) name = 'home';

  var sheet = document.getElementById('sheet-' + name);

  if(!sheet) return;

  $$('.sheet').forEach(function(s){
    s.classList.toggle('on', s.dataset.sheet === name);
  });

  $$('.nav a').forEach(function(a){
    var on = a.dataset.nav === name;
    a.classList.toggle('on', on);

    if(on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  if(lbTitle) lbTitle.textContent = SECTIONS[name].title;
  if(lbNo) lbNo.textContent = SECTIONS[name].no;

  if(!standalonePage){
    document.title = 'AYC IT Healthcare — ' + SECTIONS[name].doc;
    window.scrollTo(0, 0);
  }

  if(navEl) navEl.classList.remove('open');
  if(burger) burger.setAttribute('aria-expanded', 'false');

  bind(sheet);
  focusSheet(sheet);

  if(landAt){
    var target = document.getElementById(landAt);
    landAt = null;

    if(target) land(target);
  }
}

  /* Reveal the block first so its entrance offset doesn't shift it
     after we arrive, and land again once the web fonts have loaded,
     since the swap changes the height of everything above. */
  function reveal(target){
    target.style.transition = 'none';
    target.classList.add('in');
    void target.offsetHeight;   /* commit the end state before restoring transitions */
    target.style.transition = '';
  }

  function land(target){
    reveal(target);
    var go = function(){ target.scrollIntoView({block:'start'}); };
    go();
    if(document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(go);
  }

  /* Links that carry data-at land on one block of their sheet, e.g. a
     service card's "Try the dashboard demo" opens #demos at Demo B. If
     the sheet is already on, the hash won't change, so scroll directly. */
  document.addEventListener('click', function(e){
    if(standalonePage) return;

    var a = e.target.closest && e.target.closest('a[data-at]');
    if(!a) return;
    var hash = a.getAttribute('href');
    if(hash === location.hash){
      var target = document.getElementById(a.getAttribute('data-at'));
      if(target){
        e.preventDefault();
        reveal(target);
        target.scrollIntoView({behavior: STATIC ? 'auto' : 'smooth', block:'start'});
      }
    } else {
      landAt = a.getAttribute('data-at');
    }
  });

  /* A link to the sheet that is already on leaves the hash as it is, so
     no hashchange fires: the mobile menu would stay open over the page
     and nothing would move. Show the sheet again instead. The skip link
     focuses the current sheet's heading; routed, "#main" would open the
     overview. */
  document.addEventListener('click', function(e){
    if(standalonePage) return;

    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if(!a || a.hasAttribute('data-at') || a.hasAttribute('data-jump')) return;
    if(a.classList.contains('skip')){
      e.preventDefault();
      var h = $('.sheet.on h1');
      if(h){ h.setAttribute('tabindex', '-1'); h.focus(); }
      return;
    }
    var name = a.getAttribute('href').slice(1);
    if(name === (location.hash.replace('#', '') || 'home')){
      e.preventDefault();
      show(name);
    }
  });

  /* Moving between sheets is a navigation, so send focus to the
     new sheet's heading rather than leaving it on the nav link. */
  function focusSheet(sheet){
    if(!sheet || !focusSheet.armed) return;
    var h = sheet.querySelector('h1');
    if(!h) return;
    h.setAttribute('tabindex', '-1');
    h.focus({preventScroll:true});
  }
  focusSheet.armed = false;

  function bind(sheet){
    if(io) io.disconnect();
    if(!sheet) return;

    var revs = $$('.rv', sheet);
    if(STATIC){
      revs.forEach(function(r){ r.classList.add('in'); });
      return;
    }
    revs.forEach(function(r){ r.classList.remove('in'); });

    io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting) e.target.classList.add('in');
      });
    }, {rootMargin:'-8% 0px -20% 0px', threshold:0.01});

    revs.forEach(function(r){ io.observe(r); });
  }

  burger.addEventListener('click', function(){
    var open = navEl.classList.toggle('open');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape' && navEl.classList.contains('open')){
      navEl.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
      burger.focus();
    }
  });

  /* ============================================================
     MERIDIAN DEMO A — one app, every field
     Mirrors meridian-app/src/data/facilities.ts: the same fields,
     storefront names, modules and labels. Change both together.
     Each card is [title, detail, pill or null].
     ============================================================ */
  var MODULES = {
    appointments: {label:'Appointments', text:'Request or change a time, with reminders before each one.'},
    medications:  {label:'Medications',  text:"Today's doses, missed-dose reports and a barriers check-in the care team sees."},
    refills:      {label:'Refills',      text:'Refill reminders before running out, one-tap requests, renewals sent to the prescriber.'},
    delivery:     {label:'Delivery',     text:"Pickup or delivery from the pharmacy, with the order's status."},
    results:      {label:'Results',      text:'Lab, imaging and exam results with a plain-language summary.'},
    careplan:     {label:'Care plan',    text:'Daily tasks from the care team, checked off at home, plus a quick how-are-you check-in.'},
    forms:        {label:'Forms',        text:'Intake, consent and prep forms finished before the visit, not on a clipboard.'}
  };

  var MERIDIAN_FIELDS = [
    {key:'clinic', short:'Primary care', name:'Demo Family Clinic', type:'Clinic', accent:'#5B4B8A', soft:'#ECE9F4',
     blurb:'Appointments, medications and refills from your clinic.',
     modules:[['appointments'], ['medications'], ['refills']],
     cards:[['Next appointment', 'Annual physical · Tue, 9:30 AM', 'Confirmed'],
            ['2 of 6 doses taken today', 'Mark each dose as you take it.', null],
            ['Refill reminder: Atorvastatin', '6 days of supply left.', 'Due soon']]},
    {key:'hospital', short:'Hospital', name:'Demo General Hospital', type:'Hospital', accent:'#2B5C8A', soft:'#E5EDF5',
     blurb:'Your discharge plan, results and follow-ups after a hospital stay.',
     modules:[['appointments', 'Follow-ups'], ['results'], ['careplan', 'Discharge plan']],
     cards:[['Next follow-up', 'Cardiology follow-up · Thu, 10:00 AM', 'Confirmed'],
            ['2 new results', 'Echocardiogram · Basic metabolic panel', 'New'],
            ['Discharge plan: 2 of 4 done today', 'Walk 10 minutes · Weigh yourself each morning', null]]},
    {key:'urgent-care', short:'Urgent care', name:'Demo Urgent Care', type:'Urgent care', accent:'#A5502A', soft:'#F7EAE3',
     blurb:'Save your spot and keep up with care after your visit.',
     modules:[['appointments', 'Visits'], ['medications', 'After your visit']],
     cards:[['Need to be seen today?', 'Save your spot before you leave home.', '~25 min wait'],
            ['After your visit', 'Amoxicillin 500 mg · 2 of 3 doses today', null]]},
    {key:'specialist', short:'Specialist', name:'Demo Heart & Vascular', type:'Specialty clinic', accent:'#8E3A4E', soft:'#F6E8EC',
     blurb:'Appointments, test results and pre-visit forms from your specialist.',
     modules:[['appointments'], ['results'], ['forms']],
     cards:[['Next appointment', 'New patient consult · Mon, 2:15 PM', 'Confirmed'],
            ['1 new result', 'Lipid panel: ready to view', 'New'],
            ['2 forms before your visit', 'Health history · Medication list', 'To do']]},
    {key:'behavioral-health', short:'Behavioral health', name:'Demo Behavioral Health', type:'Behavioral health', accent:'#6E4A7E', soft:'#F1EAF4',
     blurb:'Sessions, practice between sessions and check-in forms with your therapist.',
     modules:[['appointments', 'Sessions'], ['careplan', 'Between sessions'], ['forms']],
     cards:[['Next session', 'Individual therapy · Wed, 5:00 PM', 'Confirmed'],
            ['Between sessions: 1 of 3 done today', 'Breathing exercise · Sleep log · Thought record', null],
            ['1 check-in form', 'Weekly check-in before your session', 'To do']]},
    {key:'physical-therapy', short:'Physical therapy', name:'Demo Physical Therapy', type:'Physical therapy', accent:'#4F7A33', soft:'#EDF3E6',
     blurb:'Your sessions and home exercise program from your physical therapist.',
     modules:[['appointments', 'Sessions'], ['careplan', 'Exercises'], ['forms']],
     cards:[['Next session', 'Knee rehab · Fri, 8:00 AM', 'Confirmed'],
            ['Exercises: 2 of 4 done today', 'Quad sets · Heel slides · Straight-leg raises', null],
            ['1 form before your visit', 'Progress questionnaire', 'To do']]},
    {key:'dental', short:'Dental', name:'Demo Dental', type:'Dental practice', accent:'#1F6F8B', soft:'#E3F0F4',
     blurb:'Appointments and aftercare from your dental office.',
     modules:[['appointments'], ['medications', 'Aftercare']],
     cards:[['Next appointment', 'Check-up and cleaning · Tue, 3:00 PM', 'Confirmed'],
            ['Aftercare: 1 of 2 today', 'Chlorhexidine rinse · Ibuprofen as needed', null]]},
    {key:'vision', short:'Eye care', name:'Demo Eye Care', type:'Eye care', accent:'#3C4E9A', soft:'#E8EBF6',
     blurb:'Eye exams, your latest prescription and forms before your visit.',
     modules:[['appointments'], ['results', 'Exam results'], ['forms']],
     cards:[['Next appointment', 'Annual eye exam · Sat, 11:00 AM', 'Confirmed'],
            ['Exam results ready', 'Glasses and contact lens prescription', 'New'],
            ['1 form before your visit', 'Vision history', 'To do']]},
    {key:'pharmacy', short:'Pharmacy', name:'Demo Pharmacy', type:'Pharmacy', accent:'#2D5D55', soft:'#E7F0ED',
     blurb:'Doses, refills and deliveries from your pharmacy.',
     modules:[['medications'], ['refills'], ['delivery']],
     cards:[['2 of 6 doses taken today', 'Mark each dose as you take it.', null],
            ['Refill reminder: Atorvastatin', '6 days of supply left.', 'Due soon'],
            ['Delivery: out for delivery', '2 prescriptions · arriving today', 'Live']]},
    {key:'lab-imaging', short:'Lab & imaging', name:'Demo Lab & Imaging', type:'Lab & imaging', accent:'#8A6A1F', soft:'#F5EFDF',
     blurb:'Book a draw or a scan, follow the prep, and get your results.',
     modules:[['appointments'], ['results'], ['forms', 'Prep & forms']],
     cards:[['Next appointment', 'Fasting blood draw · Tue, 7:30 AM', 'Confirmed'],
            ['Prep: fast for 8 hours', 'Water is fine. Bring your ID and the order.', 'To do'],
            ['3 results ready', 'Complete blood count · A1c · Lipid panel', 'New']]},
    {key:'home-health', short:'Home health', name:'Demo Home Health', type:'Home health', accent:'#2F7D5B', soft:'#E4F2EB',
     blurb:'Nurse and therapist visits at home, your medications and your care plan.',
     modules:[['appointments', 'Visits'], ['medications'], ['careplan', 'Care plan']],
     cards:[['Next visit', 'Nurse visit at home · Mon, 1–3 PM', 'Confirmed'],
            ['3 of 5 doses taken today', 'Mark each dose as you take it.', null],
            ['Care plan: 1 of 3 done today', 'Check blood pressure · Walk with your aide', null]]}
  ];

  var mfBar = $('#mfBar'), mfGrid = $('#mfGrid');

  /* Builds an element with text content only: nothing here is markup. */
  function el(tag, cls, text){
    var e = document.createElement(tag);
    if(cls) e.className = cls;
    if(text !== undefined && text !== null) e.textContent = text;
    return e;
  }

  function showField(key){
    var f = MERIDIAN_FIELDS.filter(function(x){ return x.key === key; })[0] || MERIDIAN_FIELDS[0];
    if(!mfGrid) return;
    mfGrid.style.setProperty('--acc', f.accent);
    mfGrid.style.setProperty('--acc-soft', f.soft);
    $('#mfName').textContent  = f.name;
    $('#mfType').textContent  = f.type + ' · Sample City, CA';
    $('#mfBlurb').textContent = f.blurb;

    var cards = $('#mfCards');
    cards.textContent = '';
    f.cards.forEach(function(c){
      var card = el('div', 'mf-card'), main = el('div');
      main.appendChild(el('div', 'nm', c[0]));
      main.appendChild(el('div', 'sub', c[1]));
      card.appendChild(main);
      if(c[2]) card.appendChild(el('span', 'pill', c[2]));
      cards.appendChild(card);
    });

    var labels = f.modules.map(function(m){ return m[1] || MODULES[m[0]].label; });
    var tabs = $('#mfTabs');
    tabs.textContent = '';
    ['Home'].concat(labels, ['Account']).forEach(function(t, i){
      tabs.appendChild(el('span', i === 0 ? 'on' : '', t));
    });

    var mods = $('#mfModules');
    mods.textContent = '';
    f.modules.forEach(function(m, i){
      var row = el('div', 'mf-mod');
      row.appendChild(el('b', '', labels[i]));
      row.appendChild(el('span', '', MODULES[m[0]].text));
      mods.appendChild(row);
    });

    $$('button', mfBar).forEach(function(b){
      var on = b.getAttribute('data-field') === f.key;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  if(mfBar){
    MERIDIAN_FIELDS.forEach(function(f){
      var b = el('button', '', f.short);
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('data-field', f.key);
      b.addEventListener('click', function(){ showField(f.key); });
      mfBar.appendChild(b);
    });
    showField('clinic');
  }

  /* ============================================================
     EQUINOX — medication adherence tracker
     The Medications tab of the Meridian app, on the web
     (meridian-app/src/app/(tabs)/medications.tsx): mark a dose
     taken, report a missed dose with a reason, and a barriers
     check-in. MISS_REASONS, BARRIERS and Alex's doses are copied
     from meridian-app/src/data/seed.ts (the pharmacy demo
     account): change both together. The care team steps follow
     the staff view in the Kings Pharmacy prototype.

     Adherence is derived from the doses, never stored separately:
     doses taken / doses scheduled today, as in the app's
     adherence(). A missed dose counts against it.
     ============================================================ */
  var MISS_REASONS = [
    {id:'forgot', label:'I forgot',               act:'Suggest dose reminders'},
    {id:'ranout', label:'I ran out',              act:'Offer an early refill'},
    {id:'sidefx', label:'Side effects',           act:'Call about side effects'},
    {id:'cost',   label:'Cost',                   act:'Review cost options'},
    {id:'away',   label:"Didn't have it with me", act:'Suggest a spare supply or a reminder'},
    {id:'form',   label:'Hard to take',           act:'Discuss another form'},
    {id:'noneed', label:"Felt I didn't need it",  act:'Explain why the medicine matters'},
    {id:'other',  label:'Something else',         act:'Read the note and follow up'}
  ];

  var BARRIERS = [
    {id:'forget', label:'I forget doses',                      act:'Set up dose reminders'},
    {id:'cost',   label:'Cost is a problem',                   act:'Review cost options'},
    {id:'sidefx', label:'Side effects bother me',              act:'Call about side effects'},
    {id:'form',   label:'Hard to take',                        act:'Discuss another form'},
    {id:'how',    label:"I'm not sure how or when to take it", act:'Schedule a medication review'},
    {id:'access', label:'Getting there is hard',               act:'Offer delivery'},
    {id:'ranout', label:'I run out before my refill',          act:'Check refill timing'},
    {id:'many',   label:'Too many medications to track',       act:'Review the schedule with the prescriber'}
  ];

  /* Alex's doses today. status: due | taken | missed. */
  var EQ_DOSES = [
    {id:'d1', med:'Levothyroxine 50 mcg', cond:'Hypothyroidism',  time:'7:00 AM', color:'var(--m1)', status:'taken', at:'7:05 AM'},
    {id:'d2', med:'Omeprazole 20 mg',     cond:'Acid Reflux',     time:'7:30 AM', color:'var(--m2)', status:'due'},
    {id:'d3', med:'Lisinopril 10 mg',     cond:'Blood Pressure',  time:'8:00 AM', color:'var(--m3)', status:'taken', at:'8:02 AM'},
    {id:'d4', med:'Metformin 500 mg',     cond:'Type 2 Diabetes', time:'8:00 AM', color:'var(--m4)', status:'due'},
    {id:'d5', med:'Metformin 500 mg',     cond:'Type 2 Diabetes', time:'6:00 PM', color:'var(--m4)', status:'due'},
    {id:'d6', med:'Atorvastatin 20 mg',   cond:'Cholesterol',     time:'9:00 PM', color:'var(--m5)', status:'due'}
  ];

  /* Already waiting in the care team view, so it is never empty. */
  var EQ_SAMPLE_ROWS = [
    {id:'s1', who:'Sample patient B', when:'Today, 8:40 AM', issue:'Missed 3 doses this week',
     det:'Reason given: I ran out', act:'Offer an early refill'},
    {id:'s2', who:'Sample patient C', when:'Yesterday', issue:'Barrier: Cost is a problem',
     det:'Two prescriptions, one of them new', act:'Review cost options'}
  ];

  var eq = {
    missing:    null,  /* id of the dose being reported */
    barrierLog: [],    /* [{ids:[], note:'', at:''}] */
    refillAt:   null,  /* when the low refill was requested */
    contacted:  {}     /* care team row id -> true */
  };

  var mSched   = $('#mSched'),
      mMiss    = $('#mMiss'),
      mReasons = $('#mReasons'),
      mNote    = $('#mNote'),
      mShare   = $('#mShare'),
      mErr     = $('#mReasonErr'),
      mLow     = $('#mLow'),
      eqStatus = $('#eqStatus'),
      tList    = $('#tList');

  function byId(list, id){ return list.filter(function(x){ return x.id === id; })[0]; }

  function timeNow(){
    return new Date().toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'});
  }

  function adherence(){
    var taken  = EQ_DOSES.filter(function(d){ return d.status === 'taken'; }).length,
        missed = EQ_DOSES.filter(function(d){ return d.status === 'missed'; }).length;
    return {taken:taken, missed:missed, total:EQ_DOSES.length,
            percent:Math.round(taken / EQ_DOSES.length * 100)};
  }

  function adherenceLine(){
    var a = adherence();
    return a.taken + ' of ' + a.total + ' doses taken today.';
  }

  /* Screen-reader announcement. Cleared first so a repeat is read again. */
  function say(text){
    if(!eqStatus) return;
    eqStatus.textContent = '';
    setTimeout(function(){ eqStatus.textContent = text; }, 40);
  }

  function icon(id){
    var NS = 'http://www.w3.org/2000/svg',
        svg = document.createElementNS(NS, 'svg'),
        use = document.createElementNS(NS, 'use');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#' + id);
    svg.appendChild(use);
    return svg;
  }

  function actButton(cls, text, label, act, id){
    var b = el('button', cls, text);
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.setAttribute('data-act', act);
    b.setAttribute('data-id', id);
    return b;
  }

  function doseRow(d){
    var row = el('div', 'dose' + (d.status === 'due' ? '' : ' ' + d.status));
    row.setAttribute('data-dose', d.id);

    var dot = el('span', 'dose-dot');
    dot.style.background = d.color;
    row.appendChild(dot);

    var main = el('span', 'dose-main');
    main.appendChild(el('span', 'dose-name', d.med));
    main.appendChild(el('span', 'dose-cond', d.cond));
    if(d.status === 'taken')  main.appendChild(el('span', 'pill', 'Taken ' + d.at));
    if(d.status === 'missed') main.appendChild(el('span', 'pill bad', 'Missed · ' + byId(MISS_REASONS, d.reason).label));
    row.appendChild(main);
    row.appendChild(el('span', 'dose-time', d.time));

    var acts = el('span', 'dose-acts'), name = d.med + ' at ' + d.time;
    if(d.status === 'due'){
      var miss = actButton('eq-btn miss', null, 'Report ' + name + ' as missed', 'miss', d.id),
          take = actButton('eq-btn take', null, 'Mark ' + name + ' as taken', 'take', d.id);
      miss.appendChild(icon('i-x'));
      take.appendChild(icon('i-check'));
      acts.appendChild(miss);
      acts.appendChild(take);
    } else if(d.status === 'taken'){
      acts.appendChild(actButton('btn btn-ghost btn-sm', 'Undo', 'Undo ' + name, 'undo', d.id));
    } else {
      acts.appendChild(actButton('btn btn-ghost btn-sm', 'Edit', 'Edit the missed dose report for ' + name, 'miss', d.id));
    }
    row.appendChild(acts);
    return row;
  }

  /* The missed-dose panel sits under the row it reports on, or is
     parked just after the schedule while closed. */
  function placeMiss(){
    $$('.dose.reporting', mSched).forEach(function(r){ r.classList.remove('reporting'); });
    var row = eq.missing && mSched.querySelector('[data-dose="' + eq.missing + '"]');
    if(row){
      row.classList.add('reporting');
      mSched.insertBefore(mMiss, row.nextSibling);
    } else {
      mSched.parentNode.insertBefore(mMiss, mSched.nextSibling);
    }
  }

  function renderDoses(focusId, focusAct){
    if(!mSched) return;
    if(mMiss.parentNode === mSched) mSched.parentNode.insertBefore(mMiss, mSched.nextSibling);
    mSched.textContent = '';
    EQ_DOSES.forEach(function(d){ mSched.appendChild(doseRow(d)); });
    if(eq.missing) placeMiss();

    var a = adherence();
    $('#mPct').textContent     = a.percent + '%';
    $('#mTaken').textContent   = a.taken + ' of ' + a.total + ' taken';
    $('#mMissed').textContent  = a.missed;
    $('#mMissedS').textContent = a.missed === 0 ? 'none reported' : (a.missed === 1 ? 'dose reported' : 'doses reported');

    if(focusId){
      var f = mSched.querySelector('[data-id="' + focusId + '"][data-act="' + focusAct + '"]') ||
              mSched.querySelector('[data-id="' + focusId + '"]');
      if(f) f.focus();
    }
    renderTeam();
  }

  function openMiss(d){
    eq.missing = d.id;
    $('#mMissMed').textContent = d.med + ' · ' + d.time;
    $$('input', mReasons).forEach(function(i){ i.checked = i.value === d.reason; });
    mNote.value = d.note || '';
    mShare.setAttribute('aria-checked', d.shared === false ? 'false' : 'true');
    mErr.classList.remove('on');
    placeMiss();
    mMiss.hidden = false;
    $('#mMissTitle').focus();
  }

  /* Returns the id of the dose that was being reported. */
  function closeMiss(){
    var id = eq.missing;
    eq.missing = null;
    mMiss.hidden = true;
    placeMiss();
    return id;
  }

  function cancelMiss(){
    var id = closeMiss();
    var f = id && mSched.querySelector('[data-id="' + id + '"]');
    if(f) f.focus();
  }

  if(mSched && mMiss){
    MISS_REASONS.forEach(function(r){
      var lab = el('label'), inp = el('input');
      inp.type = 'radio';
      inp.name = 'mReason';
      inp.value = r.id;
      lab.appendChild(inp);
      lab.appendChild(document.createTextNode(r.label));
      mReasons.appendChild(lab);
    });
    mReasons.addEventListener('change', function(){ mErr.classList.remove('on'); });

    mSched.addEventListener('click', function(e){
      var b = e.target.closest('button[data-act]');
      if(!b) return;
      var d = byId(EQ_DOSES, b.getAttribute('data-id'));
      if(!d) return;
      var act = b.getAttribute('data-act');
      if(act === 'take'){
        if(eq.missing === d.id) closeMiss();
        d.status = 'taken';
        d.at = timeNow();
        renderDoses(d.id, 'undo');
        say(d.med + ' marked taken. ' + adherenceLine());
      } else if(act === 'undo'){
        d.status = 'due';
        delete d.at;
        renderDoses(d.id, 'take');
        say(d.med + ' is due again. ' + adherenceLine());
      } else if(act === 'miss'){
        openMiss(d);
      }
    });

    mShare.addEventListener('click', function(){
      mShare.setAttribute('aria-checked', mShare.getAttribute('aria-checked') === 'true' ? 'false' : 'true');
    });

    $('#mSave').addEventListener('click', function(){
      var d = byId(EQ_DOSES, eq.missing),
          picked = $('input:checked', mReasons);
      if(!d) return;
      if(!picked){
        mErr.classList.add('on');
        $('input', mReasons).focus();
        return;
      }
      d.status     = 'missed';
      d.reason     = picked.value;
      d.note       = mNote.value.trim();
      d.shared     = mShare.getAttribute('aria-checked') === 'true';
      d.reportedAt = timeNow();
      closeMiss();
      renderDoses(d.id, 'miss');
      say('Missed dose saved' + (d.shared ? ' and shared with your care team. ' : '. ') + adherenceLine());
    });

    $('#mCancel').addEventListener('click', cancelMiss);
    mMiss.addEventListener('keydown', function(e){
      if(e.key === 'Escape'){ e.stopPropagation(); cancelMiss(); }
    });
  }

  /* ---- B: barriers check-in ---- */
  var ckBarriers = $('#ckBarriers'),
      ckSend     = $('#ckSend'),
      ckNote     = $('#ckNote');

  if(ckBarriers){
    BARRIERS.forEach(function(b){
      var lab = el('label'), inp = el('input');
      inp.type = 'checkbox';
      inp.name = 'ckBarrier';
      inp.value = b.id;
      lab.appendChild(inp);
      lab.appendChild(document.createTextNode(b.label));
      ckBarriers.appendChild(lab);
    });

    ckBarriers.addEventListener('change', function(){
      ckSend.disabled = !$('input:checked', ckBarriers);
    });

    ckSend.addEventListener('click', function(){
      var ids = $$('input:checked', ckBarriers).map(function(i){ return i.value; });
      if(!ids.length) return;
      eq.barrierLog.push({ids:ids, note:ckNote.value.trim(), at:timeNow()});
      $$('input', ckBarriers).forEach(function(i){ i.checked = false; });
      ckNote.value = '';
      ckSend.disabled = true;
      $('#ckForm').hidden = true;
      $('#ckDone').hidden = false;
      $('#ckDoneMsg').focus();
      renderTeam();
    });

    $('#ckAgain').addEventListener('click', function(){
      $('#ckDone').hidden = true;
      $('#ckForm').hidden = false;
      $('input', ckBarriers).focus();
    });
  }

  /* Requesting the low refill clears the low-stock tile and tells the care team. */
  var mRefill = $('#mRefill');
  if(mRefill){
    mRefill.addEventListener('click', function(){
      mRefill.textContent = 'Requested ✓';
      mRefill.disabled = true;
      if(mLow) mLow.textContent = '0';
      eq.refillAt = timeNow();
      renderTeam();
      say('Refill requested for Atorvastatin.');
    });
  }

  /* ---- C: the care team's view ---- */
  function teamRows(){
    var live = [], who = 'Alex (demo patient)';
    EQ_DOSES.forEach(function(d){
      if(d.status !== 'missed' || !d.shared) return;
      var r = byId(MISS_REASONS, d.reason);
      live.push({id:'m-' + d.id, who:who, when:'Today, ' + d.reportedAt,
                 issue:'Missed dose: ' + d.med + ', ' + d.time,
                 det:'Reason given: ' + r.label + (d.note ? ' · Note: “' + d.note + '”' : ''),
                 act:r.act, live:true});
    });
    eq.barrierLog.forEach(function(rep, i){
      rep.ids.forEach(function(id){
        var b = byId(BARRIERS, id);
        live.push({id:'b-' + i + '-' + id, who:who, when:'Today, ' + rep.at,
                   issue:'Barrier: ' + b.label,
                   det:rep.note ? 'Note: “' + rep.note + '”' : 'Reported in the check-in',
                   act:b.act, live:true});
      });
    });
    if(eq.refillAt){
      live.push({id:'r-ator', who:who, when:'Today, ' + eq.refillAt,
                 issue:'Refill request: Atorvastatin 20 mg', det:'6 pills left, no refills on file',
                 act:'Ask the prescriber for a renewal', live:true});
    }
    return live.concat(EQ_SAMPLE_ROWS);
  }

  function renderTeam(focusId){
    if(!tList) return;
    var rows = teamRows(), a = adherence();
    $('#tOpen').textContent = rows.filter(function(r){ return !eq.contacted[r.id]; }).length;
    $('#tAlex').textContent = a.percent + '%';
    $('#tNew').textContent  = rows.filter(function(r){ return r.live; }).length;

    tList.textContent = '';
    rows.forEach(function(r){
      var done = !!eq.contacted[r.id],
          row  = el('div', 'eq-row' + (r.live ? ' live' : '') + (done ? ' done' : ''));

      var who = el('div', 'eq-who');
      who.appendChild(el('b', '', r.who));
      who.appendChild(el('small', '', r.when));
      if(r.live) who.appendChild(el('span', 'pill', 'New'));

      var what = el('div', 'eq-what'), issue = el('span', '', r.issue);
      issue.id = 'eqi-' + r.id;
      what.appendChild(issue);
      what.appendChild(el('small', '', r.det));

      var step = el('div', 'eq-step');
      step.appendChild(el('span', 'label', 'Suggested step'));
      step.appendChild(el('span', '', r.act));

      var btn = el('button', 'btn btn-sm' + (done ? ' btn-ghost' : ''), done ? 'Contacted ✓' : 'Mark contacted');
      btn.type = 'button';
      btn.setAttribute('data-row', r.id);
      btn.setAttribute('aria-describedby', issue.id);

      row.appendChild(who);
      row.appendChild(what);
      row.appendChild(step);
      row.appendChild(btn);
      tList.appendChild(row);
    });

    if(focusId){
      var f = tList.querySelector('[data-row="' + focusId + '"]');
      if(f) f.focus();
    }
  }

  if(tList){
    tList.addEventListener('click', function(e){
      var b = e.target.closest('button[data-row]');
      if(!b) return;
      var id = b.getAttribute('data-row');
      eq.contacted[id] = !eq.contacted[id];
      renderTeam(id);
    });
  }

  /* ============================================================
     PARTNER FORM
     ============================================================ */
  /* "provider" covers every organization: hospitals, clinics, dental,
     therapy, pharmacies, labs and research teams. contact.php keeps
     patients labelled "Patient", which the Discord bot relies on to
     hide their details. */
  var form = $('#partnerForm'),
      sent = $('#sent'),
      audience = 'provider';

  function applyAudience(){
    $$('[data-only]').forEach(function(el){
      el.hidden = el.getAttribute('data-only') !== audience;
      /* disabled controls stay out of the submitted form */
      $$('input, select, textarea', el).forEach(function(c){ c.disabled = el.hidden; });
    });
    $$('button[data-aud]').forEach(function(b){
      var on = b.getAttribute('data-aud') === audience;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  $$('button[data-aud]').forEach(function(b){
    b.addEventListener('click', function(){
      audience = b.getAttribute('data-aud');
      applyAudience();
      sent.className = 'sent';
    });
  });
  applyAudience();

  function markError(el, bad){
    el.setAttribute('aria-invalid', bad ? 'true' : 'false');
    var msg = $('[data-err-for="' + el.id + '"]');
    if(msg) msg.classList.toggle('on', bad);
  }

  /* ------------------------------------------------------------
     Sending the enquiry.

     The form posts to contact.php, which mails it to CONTACT.email.
     If that endpoint is missing, or the network is down, we hand the
     message to the visitor's mail client instead. The one thing this
     must never do is claim the enquiry was received when it was not.
     ------------------------------------------------------------ */

  function mailtoFallback(fd){
    var lines = [];
    fd.forEach(function(v, k){
      if(k !== 'website' && String(v).trim() !== '') lines.push(k.replace('[]', '') + ': ' + v);
    });
    return 'mailto:' + CONTACT.email +
           '?subject=' + encodeURIComponent('AYC IT enquiry - ' + (fd.get('name') || '')) +
           '&body='    + encodeURIComponent(lines.join('\n'));
  }

  function submitEnquiry(){
    var btn = form.querySelector('button[type="submit"]');
    var label = btn ? btn.textContent : '';
    var fd = new FormData(form);
    fd.append('audience', audience);
    fd.append('ref', ($('#refNo') ? $('#refNo').textContent : '').replace(/^Ref\s*/, ''));

    if(btn){ btn.disabled = true; btn.textContent = 'Sending...'; }
    sent.className = 'sent on';
    sent.textContent = 'Sending...';

    function restore(){
      if(btn){ btn.disabled = false; btn.textContent = label; }
    }

    function succeed(){
      restore();
      sent.className = 'sent ok on';
      sent.textContent = audience === 'provider'
        ? 'Received. We will reply within one business day to set up a walkthrough.'
        : 'Received. We will check whether your provider already works with AYC IT and let you know.';
      form.reset();
      applyAudience();
    }

    function degrade(){
      restore();
      sent.className = 'sent on';
      sent.textContent = 'Opening your email client so the message is not lost.';
      window.location.href = mailtoFallback(fd);
    }

    if(!window.fetch || !window.FormData){ degrade(); return; }

    fetch('/contact.php', {method:'POST', body:fd})
      .then(function(r){
        return r.json().then(
          function(d){ return {status:r.status, data:d}; },
          function(){  return {status:r.status, data:null}; }
        );
      })
      .then(function(res){
        var d = res.data;
        if(d && d.ok){ succeed(); return; }
        /* A 4xx is the handler telling us the visitor got something wrong,
           which is worth showing. Anything else means the endpoint itself
           is broken, so fall back rather than blame the visitor. */
        if(d && d.error && res.status >= 400 && res.status < 500){
          restore();
          sent.className = 'sent bad on';
          sent.textContent = d.error;
          return;
        }
        degrade();
      })
      .catch(degrade);
  }

  if(form){
    form.addEventListener('submit', function(e){
      e.preventDefault();

      var required = ['f-name', 'f-email', 'f-city'];
      if(audience === 'provider') required.unshift('f-org');

      var ok = true, first = null;

      /* clear anything hidden by the audience switch */
      ['f-org'].forEach(function(id){
        if(required.indexOf(id) === -1) markError(document.getElementById(id), false);
      });

      required.forEach(function(id){
        var el  = document.getElementById(id);
        var val = el.value.trim();
        var bad = el.type === 'email'
          ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)
          : !val;
        markError(el, bad);
        if(bad){ ok = false; if(!first) first = el; }
      });

      if(ok){
        submitEnquiry();
      } else {
        sent.className = 'sent bad on';
        sent.textContent = 'Please complete the highlighted fields.';
        if(first) first.focus();
      }
    });
  }

  /* ============================================================
   BOOT
   ============================================================ */

/* BOOT */

renderDoses();   /* Equinox initialization */

show(currentPage);

/* Handle direct links to section anchors */
var target = document.getElementById(location.hash.slice(1));

if(target){
  land(target);
}

focusSheet.armed = true;   /* Don't steal focus on first paint */

})();