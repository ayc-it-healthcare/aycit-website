/* ============================================================
   AYC IT HEALTHCARE — router and product demos

   The site is one document. Each <section class="sheet"> is a
   page; the hash selects which one is on, and the label block
   in the footer updates to match.

   The three Meridian demos are real: state lives in the DOM
   and the numbers recompute from it, so marking a dose taken
   actually moves the adherence figure and requesting a refill
   actually clears the low-stock alert. The demos keep their
   state in the page and talk to no server. The enquiry form is
   the one exception: it posts to contact.php.

   The automation, dashboard and intelligence demos on #demos
   live in analytics.js, which loads after this file.

   Old links keep working: #gap and #coverage were pages of the
   pharmacy-only site and now open the matching block on the
   pharmacy page (see ALIASES).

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
    serving:   'Software and analytics: remote, wherever you are · Pharmacy delivery: Los Angeles County, Orange County, Coachella Valley'
  };

  var SECTIONS = {
    home:       {title:'OVERVIEW',   no:'AYC-001', doc:'Software and data for healthcare'},
    services:   {title:'SERVICES',   no:'AYC-002', doc:'Services'},
    industries: {title:'INDUSTRIES', no:'AYC-003', doc:'Industries'},
    demos:      {title:'LIVE DEMOS', no:'AYC-004', doc:'Live demos'},
    pharmacy:   {title:'PHARMACY',   no:'Rx-005',  doc:'Pharmacy'},
    meridian:   {title:'MERIDIAN',   no:'Rx-006',  doc:'Meridian'},
    partner:    {title:'CONTACT',    no:'AYC-007', doc:'Contact'}
  };

  /* hash -> [sheet, id of the block to land on] */
  var ALIASES = {
    gap:      ['pharmacy', 'pharm-gap'],
    coverage: ['pharmacy', 'pharm-coverage']
  };

  var $  = function(s, r){ return (r || document).querySelector(s); };
  var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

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
  $('#mDate').textContent  = now.toLocaleDateString('en-US', {weekday:'long', year:'numeric', month:'long', day:'numeric'});
  $('#refNo').textContent  = 'Ref ' + String(now.getFullYear()).slice(2) + '-' +
                             String(Math.floor(Math.random() * 899) + 100);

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
    if(ALIASES[name]){ landAt = ALIASES[name][1]; name = ALIASES[name][0]; }
    if(!SECTIONS[name]) name = 'home';

    $$('.sheet').forEach(function(s){
      s.classList.toggle('on', s.dataset.sheet === name);
    });
    $$('.nav a').forEach(function(a){
      var on = a.dataset.nav === name;
      a.classList.toggle('on', on);
      if(on) a.setAttribute('aria-current', 'page');
      else   a.removeAttribute('aria-current');
    });

    lbTitle.textContent = SECTIONS[name].title;
    lbNo.textContent    = SECTIONS[name].no;
    document.title      = 'AYC IT Healthcare — ' + SECTIONS[name].doc;

    navEl.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    window.scrollTo(0, 0);

    var sheet = document.getElementById('sheet-' + name);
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
     DEMO A — patient dashboard
     Adherence is derived from the rows, never stored separately.
     ============================================================ */
  var mPct   = $('#mPct'),
      mTaken = $('#mTaken'),
      mLow   = $('#mLow');

  function refreshAdherence(){
    var doses = $$('[data-dose]');
    if(!doses.length) return;
    var taken = doses.filter(function(d){ return d.classList.contains('taken'); }).length;
    mPct.textContent   = Math.round(taken / doses.length * 100) + '%';
    mTaken.textContent = taken + ' of ' + doses.length + ' taken';
  }

  $$('[data-dose] .dose-check').forEach(function(btn){
    btn.addEventListener('click', function(){
      var row = btn.closest('[data-dose]');
      var on  = row.classList.toggle('taken');
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      refreshAdherence();
    });
  });

  /* the dashboard's Refill button jumps to the refill demo below */
  var jump = $('[data-jump="refills"]');
  if(jump){
    jump.addEventListener('click', function(e){
      e.preventDefault();
      var target = $('#demo-refills');
      if(target) target.scrollIntoView({behavior: STATIC ? 'auto' : 'smooth', block:'start'});
    });
  }

  /* ============================================================
     DEMO B — refill centre
     Requesting a refill clears that medication's low-stock
     alert, which is the figure Demo A is showing.
     ============================================================ */
  var refillHint = $('#refillHint');

  function refreshRefills(){
    var cards = $$('[data-refill]');
    if(!cards.length) return;

    var low = 0, sent = 0;
    cards.forEach(function(c){
      if(c.classList.contains('done')) sent++;
      else if(c.classList.contains('low')) low++;
    });

    if(mLow) mLow.textContent = low;

    var parts = [];
    if(sent) parts.push(sent + ' request' + (sent === 1 ? '' : 's') + ' sent');
    parts.push(low ? low + ' medication' + (low === 1 ? '' : 's') + ' low' : 'no low stock');
    refillHint.textContent = parts.join(' · ');
  }

  $$('[data-refill-btn]').forEach(function(btn){
    btn.addEventListener('click', function(){
      var card = btn.closest('[data-refill]');
      card.classList.remove('low');
      card.classList.add('done');

      var tag = $('.tag-low', card);
      if(tag){ tag.textContent = 'Requested'; tag.style.background = 'var(--mint-line)'; tag.style.color = '#1B5540'; }

      btn.textContent = 'Requested ✓';
      btn.disabled = true;
      btn.classList.remove('btn-amber');
      refreshRefills();
    });
  });

  /* stock bars are driven by the data-pct on each card */
  $$('[data-refill]').forEach(function(card){
    var fill = $('.bar span', card);
    var pct  = card.getAttribute('data-pct');
    if(fill && pct) fill.style.width = pct + '%';
  });

  /* ============================================================
     DEMO C — delivery scheduling and order tracking
     ============================================================ */
  var pickCount = $('#pickCount'),
      slotEcho  = $('#slotEcho'),
      schedBtn  = $('#schedBtn'),
      tracker   = $('#tracker'),
      trackBar  = $('#trackBar'),
      trackEta  = $('#trackEta'),
      ordNo     = $('#ordNo');

  var STEPS = ['Packed', 'Picked up', 'En Route', 'Delivered'];
  var timers = [];

  function refreshPicks(){
    var n = $$('.pick.on').length;
    pickCount.textContent = n + ' medication' + (n === 1 ? '' : 's');
    schedBtn.disabled = n === 0;
  }

  function togglePick(el){
    var on = el.classList.toggle('on');
    el.setAttribute('aria-checked', on ? 'true' : 'false');
    refreshPicks();
  }

  $$('[data-pick]').forEach(function(el){
    el.addEventListener('click', function(){ togglePick(el); });
    el.addEventListener('keydown', function(e){
      if(e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); togglePick(el); }
    });
  });

  $$('#slots .slot').forEach(function(btn){
    btn.addEventListener('click', function(){
      $$('#slots .slot').forEach(function(b){ b.classList.remove('on'); });
      btn.classList.add('on');
      slotEcho.textContent = btn.getAttribute('data-slot');
    });
  });

  function setStep(i){
    var labels = $$('#trackSteps span');
    labels.forEach(function(s, idx){ s.classList.toggle('on', idx === i); });
    trackBar.style.width = ((i + 1) / STEPS.length * 100) + '%';

    if(i === STEPS.length - 1){
      trackEta.innerHTML = 'Delivered by a licensed technician · <b>signature captured</b>';
    }
  }

  function startTracking(){
    timers.forEach(clearTimeout);
    timers = [];

    ordNo.textContent = 'ORD-' + (Math.floor(Math.random() * 8999) + 1000);
    var slot = $('#slots .slot.on');
    var when = slot ? slot.getAttribute('data-slot') : 'ASAP';
    trackEta.innerHTML = 'Estimated arrival: <b>' +
      (when === 'Morning' ? 'Tomorrow, 9 AM – 12 PM'
       : when === 'Evening' ? 'Today, 5 – 8 PM'
       : 'Today, within 90 minutes') + '</b>';

    tracker.classList.add('on');
    setStep(0);

    if(STATIC){ setStep(STEPS.length - 1); return; }

    for(var i = 1; i < STEPS.length; i++){
      (function(step){
        timers.push(setTimeout(function(){ setStep(step); }, step * 1700));
      })(i);
    }
  }

  if(schedBtn) schedBtn.addEventListener('click', startTracking);

  /* ============================================================
     COVERAGE CHECKER
     Zone data is read out of the rendered page so the cards
     stay the single source of truth.
     ============================================================ */
  var ZONES = $$('.zone').map(function(z){
    return {
      name:   $('.zone-n', z).textContent.trim(),
      eta:    $('.zone-eta', z).textContent.trim(),
      cities: $$('li', z).map(function(li){ return li.textContent.trim().toLowerCase(); })
    };
  });

  var zipForm = $('#zipForm'),
      zipOut  = $('#zipOut');

  /* The visitor's own text goes in as text, never as markup. */
  function say(cls, before, bold, after){
    zipOut.className = 'check-out on ' + cls;
    zipOut.textContent = before;
    if(!bold) return;
    var b = document.createElement('b');
    b.textContent = bold;
    zipOut.appendChild(b);
    zipOut.appendChild(document.createTextNode(after));
  }

  if(zipForm){
    zipForm.addEventListener('submit', function(e){
      e.preventDefault();
      var typed = $('#z-city').value.trim();
      /* "Long Beach, CA", "long beach california" and stray dots all
         count as "long beach" */
      var q = typed.toLowerCase().replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim()
                   .replace(/(\s(ca|calif|california|usa|us))+$/, '');

      if(!q){
        say('no', 'Enter a city name and we will check it against the four zones.');
        return;
      }
      if(/^\d{5}(-\d{4})?$/.test(q)){
        say('no', 'Enter the city name rather than a ZIP code — for example Long Beach, Anaheim, Irvine or Indio.');
        return;
      }

      var hit = null;
      ZONES.forEach(function(z){
        if(!hit && z.cities.indexOf(q) !== -1) hit = z;
      });

      if(hit){
        /* lower-case only the first letter — "Same-day by 7 PM" must keep its PM */
        var eta = hit.eta.charAt(0).toLowerCase() + hit.eta.slice(1);
        say('yes', 'Yes — we deliver there. ', hit.name, ', ' + eta + '. A licensed technician brings it to the door.');
      } else {
        say('no', 'Not yet. ', typed, ' is outside the four current zones — tell us and we will add it to the ' +
          'waiting list. Zones open where pharmacies ask for them.');
      }
    });
  }

  /* ============================================================
     PARTNER FORM
     ============================================================ */
  /* "provider" covers every organization: hospitals, clinics, dental,
     therapy and pharmacies. contact.php keeps patients labelled
     "Patient", which the Discord bot relies on to hide their details. */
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
        : 'Received. We will check whether your provider or pharmacy already works with AYC IT and let you know.';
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

    fetch('contact.php', {method:'POST', body:fd})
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
  refreshAdherence();
  refreshRefills();
  refreshPicks();
  if(CAPTURE) startTracking();   /* so the tracker exports rather than sitting hidden */

  window.addEventListener('hashchange', function(){
    show(location.hash.replace('#', ''));
  });

  show(location.hash.replace('#', '') || 'home');
  focusSheet.armed = true;   /* don't steal focus on first paint */

})();
