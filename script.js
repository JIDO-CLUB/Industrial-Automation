document.addEventListener('DOMContentLoaded', () => {
    highlightCurrentPage();
    initializeMobileMenu();
    initializeAccountLink();
    initializeModals();
    initializeEventForm();
    if (document.getElementById('applyEventChoices')) initializeApplyEventButtons();
    optimizeNonCriticalImages();

    // These network requests run after all click handlers are installed.
    // A slow CMS response must never disable navigation or event galleries.
    loadPublicSiteContent();
    if (document.querySelector('.event-grid')) loadCmsEventsPage();

    if (document.getElementById('dynamic-slider')) {
        fetchEventsForSlider();
    } else {
        initializeSlider();
    }
});

function initializeAccountLink() {
    const nav = document.querySelector('.nav-links');
    if (!nav) return;

    let item = nav.querySelector('[data-jido-account]');
    if (!item) {
        item = document.createElement('li');
        item.innerHTML = '<a href="auth.html" data-jido-account>Student Access ↗</a>';
        nav.appendChild(item);
    }

    const accountLink = item.matches('a') ? item : item.querySelector('a');
    if (accountLink) accountLink.setAttribute('aria-label', 'Student account access');

    const syncNavigation = user => {
        const signedIn = Boolean(user && user.id && user.email);
        if (accountLink) {
            accountLink.href = signedIn ? 'profile.html' : 'auth.html';
            accountLink.textContent = signedIn ? 'My Profile' : 'Student Access ↗';
            accountLink.title = signedIn ? 'Open your JIDO profile' : 'Sign in to your JIDO account';
            accountLink.setAttribute('aria-label', signedIn ? 'Open my JIDO profile' : 'Student account access');
        }

        const isVerifiedAdmin = signedIn
            && String(user.email).trim().toLowerCase() === JIDO_ADMIN_EMAIL
            && Boolean(user.email_confirmed_at || user.confirmed_at);
        let adminItem = nav.querySelector('[data-jido-admin-item]');
        if (isVerifiedAdmin && !adminItem) {
            adminItem = document.createElement('li');
            adminItem.dataset.jidoAdminItem = '';
            adminItem.innerHTML = '<a href="admin.html" data-jido-admin>Command Centre ↗</a>';
            nav.insertBefore(adminItem, item);
        } else if (!isVerifiedAdmin && adminItem) {
            adminItem.remove();
        }
    };

    syncNavigation(null);
    getJidoSiteAuthClient().then(async sb => {
        const { data, error } = await sb.auth.getSession();
        if (error) throw error;
        syncNavigation(data?.session?.user || null);
        sb.auth.onAuthStateChange((_event, session) => {
            syncNavigation(session?.user || null);
        });
    }).catch(error => {
        console.warn('JIDO account navigation could not check the current session:', error);
    });
}

const JIDO_SUPABASE_URL = 'https://uinvowtypvcscnbmpfct.supabase.co';
const JIDO_PUBLIC_KEY = 'sb_publishable_QfHlOLYsUcr2KaztSrux4A_nkbW6atK';
async function loadPublicSiteContent(){
 const targets=document.querySelectorAll('[data-jido-content]');
 const link=document.querySelector('[data-jido-whatsapp-link]');
 if(!targets.length&&!link)return;
 try{
  const response=await fetch(JIDO_SUPABASE_URL+'/rest/v1/jido_site_content?select=content_key,content_value',{headers:{apikey:JIDO_PUBLIC_KEY,Authorization:'Bearer '+JIDO_PUBLIC_KEY}});
  if(!response.ok)return;
  const rows=await response.json(),values=Object.fromEntries(rows.map(row=>[row.content_key,row.content_value]));
  targets.forEach(node=>{const value=values[node.dataset.jidoContent];if(typeof value==='string')node.textContent=value;});
  if(link&&values.home_whatsapp_url){const target=new URL(values.home_whatsapp_url,location.href);if(target.protocol==='https:')link.href=target.href;}
 }catch(error){console.warn('JIDO site content unavailable:',error);}
}
async function fetchPublishedCmsEvents() {
    const response = await fetch(JIDO_SUPABASE_URL + '/rest/v1/jido_events?select=id,title,category,summary,description,event_date,venue,poster_path,gallery_paths,published,registration_open,scheduled_open_at,form_fields&published=eq.true&order=event_date.desc&limit=100', {
        headers: { apikey: JIDO_PUBLIC_KEY, Authorization: 'Bearer ' + JIDO_PUBLIC_KEY }
    });
    if (!response.ok) throw new Error('Could not load published JIDO events.');
    return response.json();
}

const JIDO_ADMIN_EMAIL = 'bl.sc.u4aie25038@bl.students.amrita.edu';
let jidoSiteAuthClient = null;
let jidoSiteAuthClientPromise = null;

function loadJidoAuthScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = resolve;
        script.onerror = () => {
            script.remove();
            reject(new Error('Could not load the JIDO account service.'));
        };
        document.head.appendChild(script);
    });
}

async function getJidoSiteAuthClient() {
    if (jidoSiteAuthClient) return jidoSiteAuthClient;
    if (!jidoSiteAuthClientPromise) {
        jidoSiteAuthClientPromise = (async () => {
            if (!window.supabase?.createClient) {
                try {
                    await loadJidoAuthScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.1');
                } catch (firstError) {
                    await loadJidoAuthScript('https://unpkg.com/@supabase/supabase-js@2.49.1');
                }
            }
            if (!window.supabase?.createClient) {
                throw new Error('The secure account service could not load. Refresh the page and try again.');
            }
            jidoSiteAuthClient = window.supabase.createClient(JIDO_SUPABASE_URL, JIDO_PUBLIC_KEY, {
                auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' }
            });
            return jidoSiteAuthClient;
        })();
    }
    return jidoSiteAuthClientPromise;
}

async function getJidoApplyAuthClient() {
    return getJidoSiteAuthClient();
}

async function openCmsRegistration(event) {
    if (!event || event.published !== true || event.registration_open !== true || (event.scheduled_open_at && new Date(event.scheduled_open_at).getTime() > Date.now())) return;

    let modal = document.getElementById('cmsRegistrationModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'cmsRegistrationModal';
        modal.className = 'cms-registration-modal';
        modal.innerHTML = '<div class="cms-registration-panel" role="dialog" aria-modal="true" aria-labelledby="cmsRegistrationTitle"><button type="button" class="cms-reg-close" aria-label="Close registration">×</button><span class="cms-reg-kicker">JIDO / EVENT ACCESS</span><h2 id="cmsRegistrationTitle">Apply for this event</h2><p id="cmsRegistrationIntro" class="cms-reg-intro"></p><div id="cmsRegistrationAuthNotice" class="cms-reg-auth-notice" hidden></div><form id="cmsRegistrationForm" hidden><div id="cmsRegistrationFields"></div><label class="cms-reg-email-label">Signed-in student account<input name="email" type="email" autocomplete="email" readonly required></label><button class="cms-reg-submit" type="submit">Submit application ↗</button><p id="cmsRegistrationMessage" role="status" aria-live="polite"></p></form></div>';
        document.body.appendChild(modal);
        modal.querySelector('.cms-reg-close').onclick = () => closeCmsRegistrationModal(modal);
        modal.onclick = e => { if (e.target === modal) closeCmsRegistrationModal(modal); };
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('open')) closeCmsRegistrationModal(modal); });
    }

    const title = modal.querySelector('#cmsRegistrationTitle');
    const intro = modal.querySelector('#cmsRegistrationIntro');
    const authNotice = modal.querySelector('#cmsRegistrationAuthNotice');
    const form = modal.querySelector('#cmsRegistrationForm');
    const wrap = modal.querySelector('#cmsRegistrationFields');
    const message = modal.querySelector('#cmsRegistrationMessage');
    modal.dataset.eventId = event.id;
    modal.dataset.applicationSubmitted = 'false';
    title.textContent = 'Apply for ' + (event.title || 'this event');
    intro.textContent = [event.summary, event.venue, event.event_date ? new Date(event.event_date).toLocaleString() : null].filter(Boolean).join(' · ');
    authNotice.hidden = true;
    authNotice.replaceChildren();
    form.hidden = true;
    form.reset();
    wrap.replaceChildren();
    message.textContent = '';
    message.className = '';
    modal.classList.add('open');

    const showAuthNotice = (copy, linkText) => {
        form.hidden = true;
        authNotice.replaceChildren();
        const paragraph = document.createElement('p');
        paragraph.textContent = copy;
        authNotice.appendChild(paragraph);
        if (linkText) {
            const link = document.createElement('a');
            link.href = 'auth.html?next=apply.html';
            link.textContent = linkText;
            link.className = 'cms-reg-login-link';
            authNotice.appendChild(link);
        }
        authNotice.hidden = false;
    };

    let signedInUser = null;
    try {
        const sb = await getJidoApplyAuthClient();
        const { data: sessionData, error: sessionError } = await sb.auth.getSession();
        if (sessionError) throw sessionError;
        const initialSession = sessionData?.session || null;
        if (!initialSession) {
            showAuthNotice('You need an existing JIDO account and an active sign-in session before applying. Sign in with your verified Amrita student email, then return here.', 'Sign in to JIDO ↗');
            return;
        }

        const { data: userData, error: userError } = await sb.auth.getUser();
        if (userError) throw userError;
        signedInUser = userData?.user || null;
        const accountEmail = String(signedInUser?.email || '').trim().toLowerCase();
        const studentEmailPattern = /^bl\.[a-z0-9]{2}\.u4[a-z0-9]{3}2[a-z0-9]{4}@bl\.students\.amrita\.edu$/i;
        if (!signedInUser || !accountEmail || !(signedInUser.email_confirmed_at || signedInUser.confirmed_at) || !studentEmailPattern.test(accountEmail)) {
            showAuthNotice('Applications require an existing JIDO account with a verified Amrita student email. Sign in with the correct account to continue.', 'Open Student Access ↗');
            return;
        }

        const { data: existingApplication, error: existingApplicationError } = await sb
            .from('jido_event_registrations')
            .select('id')
            .eq('event_id', event.id)
            .eq('email', accountEmail)
            .maybeSingle();
        if (existingApplicationError) throw existingApplicationError;
        if (existingApplication) {
            markEventApplied(event.id);
            showAuthNotice('You have already applied for this event. Your application is recorded successfully.', null);
            return;
        }

        const fields = Array.isArray(event.form_fields) ? event.form_fields : [];
        const safeFields = fields.filter(field => field && typeof field === 'object').map((field, index) => {
            const candidate = String(field.id || 'field_' + (index + 1));
            return { ...field, id: /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(candidate) && candidate !== 'email' ? candidate : 'field_' + (index + 1) };
        });
        if (!safeFields.some(field => field.id === 'full_name' || field.id === 'name')) {
            safeFields.unshift({ id: 'full_name', label: 'Full name', type: 'text', required: true });
        }

        safeFields.forEach((field, index) => {
            const label = document.createElement('label');
            label.textContent = field.label || ('Field ' + (index + 1));
            const allowedTypes = ['text', 'tel', 'number', 'url', 'date'];
            const fieldType = allowedTypes.includes(String(field.type || '').toLowerCase()) ? String(field.type).toLowerCase() : 'text';
            const input = document.createElement('input');
            input.type = field.id === 'phone' ? 'tel' : fieldType;
            input.name = field.id;
            input.required = field.required !== false;
            input.maxLength = 240;
            input.autocomplete = field.id === 'full_name' || field.id === 'name' ? 'name' : field.id === 'phone' ? 'tel' : 'off';
            if (field.id === 'phone') input.placeholder = '10-digit mobile number';
            if (field.id === 'full_name' || field.id === 'name') input.value = signedInUser.user_metadata?.full_name || signedInUser.user_metadata?.name || '';
            label.appendChild(input);
            wrap.appendChild(label);
        });

        const accountInput = form.querySelector('[name="email"]');
        accountInput.value = accountEmail;
        accountInput.readOnly = true;
        form.hidden = false;
        authNotice.hidden = true;

        form.onsubmit = async e => {
            e.preventDefault();
            const button = form.querySelector('button[type="submit"]');
            const data = Object.fromEntries(new FormData(form).entries());
            const fullName = String(data.full_name || data.name || '').trim();
            if (fullName.length < 2) {
                message.textContent = 'Please enter your full name.';
                message.className = 'is-error';
                return;
            }

            button.disabled = true;
            button.textContent = 'Submitting…';
            message.textContent = '';
            try {
                const { data: currentSessionData, error: currentSessionError } = await sb.auth.getSession();
                if (currentSessionError) throw currentSessionError;
                const currentSession = currentSessionData?.session;
                if (!currentSession) throw new Error('Your JIDO sign-in has expired. Sign in again before applying.');
                const { data: currentUserData, error: currentUserError } = await sb.auth.getUser();
                if (currentUserError) throw currentUserError;
                const currentUser = currentUserData?.user;
                if (!currentUser || currentUser.id !== signedInUser.id || currentUser.email?.toLowerCase() !== accountEmail) {
                    throw new Error('Your signed-in account changed. Refresh and sign in with the account you want to use for this application.');
                }

                const answers = { ...data };
                delete answers.email;
                const response = await fetch(JIDO_SUPABASE_URL + '/rest/v1/jido_event_registrations', {
                    method: 'POST',
                    headers: {
                        apikey: JIDO_PUBLIC_KEY,
                        Authorization: 'Bearer ' + currentSession.access_token,
                        'Content-Type': 'application/json',
                        Prefer: 'return=minimal'
                    },
                    body: JSON.stringify({
                        event_id: event.id,
                        full_name: fullName,
                        email: accountEmail,
                        phone: String(data.phone || ''),
                        answers
                    })
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    if (errorData.code === '23505' || response.status === 409) throw new Error('This student account has already applied for this event.');
                    if (response.status === 401 || response.status === 403) throw new Error('Your account could not be verified for this application. Sign in again and retry.');
                    if (errorData.code === '23514') throw new Error('Use your verified Amrita student account to apply.');
                    throw new Error(errorData.message || 'Application could not be submitted. Please try again.');
                }

                modal.dataset.applicationSubmitted = 'true';
                markEventApplied(event.id);
                button.disabled = true;
                button.textContent = 'Application submitted ✓';
                message.textContent = 'Application submitted successfully. Your signed-in JIDO account is linked to this registration.';
                message.className = 'is-success';
                form.reset();
                accountInput.value = accountEmail;
            } catch (submitError) {
                if (/already applied/i.test(submitError.message || '')) markEventApplied(event.id);
                message.textContent = submitError.message || 'Could not submit your application.';
                message.className = 'is-error';
            } finally {
                if (!button.textContent.includes('Already Applied')) {
                    button.disabled = false;
                    button.textContent = 'Submit application ↗';
                }
            }
        };
    } catch (error) {
        console.error('JIDO event application account check:', error);
        showAuthNotice(error.message || 'Could not verify your JIDO account. Refresh the page and sign in again.', 'Open Student Access ↗');
    }
}

async function getAppliedEventIds() {
    const sb = await getJidoApplyAuthClient();
    const { data: sessionData, error: sessionError } = await sb.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData?.session) return new Set();

    const { data: userData, error: userError } = await sb.auth.getUser();
    if (userError) throw userError;
    const user = userData?.user;
    const email = String(user?.email || '').trim().toLowerCase();
    if (!user || !(user.email_confirmed_at || user.confirmed_at) || !email) return new Set();

    const { data, error } = await sb
        .from('jido_event_registrations')
        .select('event_id')
        .eq('email', email);
    if (error) throw error;
    return new Set((data || []).map(row => row.event_id));
}

function initializeApplyEventButtons() {
 const container=document.getElementById('applyEventChoices');
 const description=document.getElementById('applyEventsDescription');
 if(!container)return;

 const showState=(message,type='empty')=>{
  container.replaceChildren();
  container.classList.remove('has-events');
  const note=document.createElement('p');
  note.className='apply-list-state'+(type==='error'?' is-error':'');
  note.textContent=message;
  container.appendChild(note);
 };

 const dateLabel=value=>{
  if(!value)return '';
  const date=new Date(value);
  return Number.isNaN(date.getTime())?'':new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(date);
 };

 const addMetaItem=(parent,label,value)=>{
  if(!value)return;
  const item=document.createElement('div');
  item.className='apply-event-meta-item';
  const key=document.createElement('span');
  key.className='apply-event-meta-label';
  key.textContent=label;
  const content=document.createElement('span');
  content.className='apply-event-meta-value';
  content.textContent=value;
  item.append(key,content);
  parent.appendChild(item);
 };

 container.setAttribute('aria-busy','true');
 fetchPublishedCmsEvents().then(async events=>{
  const appliedEventIds = await getAppliedEventIds();
  if(!Array.isArray(events)||events.length===0){
   showState('New JIDO opportunities will be announced here.');
   if(description)description.textContent='Check back for upcoming events and application openings.';
   return;
  }

  container.replaceChildren();
  container.classList.add('has-events');
  let openCount=0;

  events.forEach(event=>{
   const scheduledAt=event.scheduled_open_at?new Date(event.scheduled_open_at).getTime():0;
   const isEnabled=event.registration_open===true;
   const isScheduled=isEnabled&&scheduledAt>Date.now();
   const isOpen=isEnabled&&!isScheduled;
   const isApplied=appliedEventIds.has(event.id);
   if(isOpen)openCount++;

   const card=document.createElement('article');
   card.className='apply-event-card';

   const media=document.createElement('div');
   media.className='apply-event-media';
   if(event.poster_path){
    const poster=document.createElement('img');
    poster.src=cmsAsset(event.poster_path);
    poster.alt=(event.title||'JIDO event')+' poster';
    poster.loading='lazy';
    poster.decoding='async';
    media.appendChild(poster);
   }else{
    const posterMark=document.createElement('span');
    posterMark.textContent='JIDO / INDUSTRIAL AUTOMATION';
    media.appendChild(posterMark);
   }

   const head=document.createElement('div');
   head.className='apply-event-card-head';
   const badge=document.createElement('span');
   badge.className='apply-event-status '+(isOpen?'is-open':'is-closed');
   badge.textContent=isOpen?'APPLICATIONS OPEN':isScheduled?'APPLICATIONS OPENING SOON':'REGISTRATION CLOSED';
   if(isScheduled){const countdown=document.createElement('span');countdown.className='apply-countdown';countdown.dataset.opensAt=String(scheduledAt);badge.append(' · ',countdown);}
   const category=document.createElement('span');
   category.className='apply-event-category';
   category.textContent=event.category||'JIDO EVENT';
   head.append(badge,category);

   const title=document.createElement('h4');
   title.textContent=event.title||'JIDO Event';

   const summary=document.createElement('p');
   summary.className='apply-event-summary';
   summary.textContent=event.summary||event.description||'Explore this JIDO event and apply using your verified student account.';

   const meta=document.createElement('div');
   meta.className='apply-event-meta';
   addMetaItem(meta,'DATE',dateLabel(event.event_date));
   addMetaItem(meta,'VENUE',event.venue);
   if(!meta.childElementCount){
    const pending=document.createElement('span');
    pending.className='apply-event-meta-pending';
    pending.textContent='Event details will be shared soon';
    meta.appendChild(pending);
   }

   const button=document.createElement('button');
   button.type='button';
   button.className='apply-event-button'+(isOpen&&!isApplied?'':' is-closed-button');
   button.dataset.eventId=event.id;
   button.disabled=!isOpen||isApplied;
   if(isApplied)button.classList.add('is-applied');
   if(isScheduled)button.classList.add('is-countdown-button');
   const buttonLabel=document.createElement('span');
   buttonLabel.textContent=isApplied?'Already Applied':isOpen?'Apply now':isScheduled?'Opens soon':'Applications closed';
   const buttonArrow=document.createElement('span');
   buttonArrow.className='apply-event-button-arrow';
   buttonArrow.setAttribute('aria-hidden','true');
   buttonArrow.textContent='↗';
   button.append(buttonLabel,buttonArrow);
   if((isOpen||isScheduled)&&!isApplied)button.addEventListener('click',()=>openCmsRegistration(event));

   card.append(media,head,title,summary,meta,button);
   container.appendChild(card);
  });

  if(description){
   description.textContent=openCount
    ?(openCount===1?'One event is accepting applications. Sign in with your JIDO account to apply.':openCount+' events are accepting applications. Sign in with your JIDO account to apply.')
    :'Published events and their application opening times are shown below.';
  if(window.jidoApplyCountdownTimer)clearInterval(window.jidoApplyCountdownTimer);
  window.jidoApplyCountdownTimer=setInterval(updateJidoApplyCountdowns,1000);
  updateJidoApplyCountdowns();
  }
 }).catch(error=>{
  console.error('JIDO Apply events could not be loaded:',error);
  showState('JIDO opportunities are temporarily unavailable. Please refresh and try again.','error');
  if(description)description.textContent='Event availability could not be checked right now.';
 }).finally(()=>container.setAttribute('aria-busy','false'));
}
function closeCmsRegistrationModal(modal) {
    if (!modal) return;
    if (modal.dataset.applicationSubmitted === 'true' && modal.dataset.eventId) {
        markEventApplied(modal.dataset.eventId);
    }
    modal.classList.remove('open');
}

function markEventApplied(eventId) {
    const button = document.querySelector('.apply-event-button[data-event-id="' + eventId + '"]');
    if (!button) return;
    button.disabled = true;
    button.classList.add('is-applied', 'is-closed-button');
    const label = button.querySelector('span');
    if (label) label.textContent = 'Already Applied';
}

function updateJidoApplyCountdowns(){
 document.querySelectorAll('.apply-countdown[data-opens-at]').forEach(counter=>{
  const target=Number(counter.dataset.opensAt),remaining=target-Date.now();
  const card=counter.closest('.apply-event-card'),badge=counter.closest('.apply-event-status'),button=card?.querySelector('.apply-event-button');
  if(!card||!badge||!button)return;
  if(remaining<=0){badge.classList.remove('is-closed');badge.classList.add('is-open');badge.childNodes[0].textContent='APPLICATIONS OPEN';counter.remove();button.disabled=false;button.classList.remove('is-countdown-button','is-closed-button');const label=button.querySelector('span');if(label)label.textContent='Apply now';return;}
  const total=Math.floor(remaining/1000),days=Math.floor(total/86400),hours=Math.floor(total%86400/3600),minutes=Math.floor(total%3600/60),seconds=total%60;
  counter.textContent=(days?days+'d ':'')+String(hours).padStart(2,'0')+':'+String(minutes).padStart(2,'0')+':'+String(seconds).padStart(2,'0');
 });
}

function cmsAsset(path) {
    return JIDO_SUPABASE_URL + '/storage/v1/object/public/jido-event-assets/' + String(path || '').split('/').map(encodeURIComponent).join('/');
}
async function loadCmsEventsPage() {
    const grid = document.querySelector('.event-grid');
    if (!grid) return;
    try {
        const items = await fetchPublishedCmsEvents();
        items.forEach(event => {
            const card = document.createElement('div');
            card.className = 'event-card cms-event-card';
            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');
            card.setAttribute('aria-haspopup', 'dialog');
            const images = [event.poster_path, ...(event.gallery_paths || [])].filter(Boolean);
            card.dataset.images = images.map(cmsAsset).join(',');
            const title = document.createElement('span');
            title.className = 'hidden-title'; title.style.display = 'none'; title.textContent = event.title;
            const desc = document.createElement('div');
            desc.className = 'hidden-desc'; desc.style.display = 'none';
            const p = document.createElement('p'); p.textContent = event.description || event.summary || 'More details coming soon.';
            desc.appendChild(p);
            const img = document.createElement('img');
            img.className = 'card-img-top'; img.loading = 'lazy'; img.alt = event.title;
            img.src = event.poster_path ? cmsAsset(event.poster_path) : 'jidologo.png';
            const details = document.createElement('div'); details.className = 'event-card-details';
            const h = document.createElement('h3'); h.textContent = event.title;
            const teaser = document.createElement('p'); teaser.textContent = event.event_date ? new Date(event.event_date).toLocaleDateString() + (event.venue ? ' · ' + event.venue : '') : (event.summary || 'Click for details.');
            details.append(h, teaser); card.append(title, desc, img, details); grid.prepend(card);
        });
    } catch (error) { console.error('CMS events:', error); }
}

function highlightCurrentPage() {
    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll('.nav-links a');
    navLinks.forEach(link => {
        link.classList.remove('active');
        if (currentPath.endsWith(link.getAttribute('href')) || (currentPath.endsWith('/') && link.getAttribute('href') === 'index.html')) {
            link.classList.add('active');
        }
    });
}

// --- Dynamic Fetch Logic for Home Page Slider ---
async function fetchEventsForSlider() {
    const sliderContainer = document.getElementById('dynamic-slider');
    if (!sliderContainer) return;

    const controlsContainer = sliderContainer.querySelector('.slider-controls');

    try {
        let cmsEvents = [];
        try {
            cmsEvents = await fetchPublishedCmsEvents();
        } catch (cmsError) {
            console.warn('JIDO CMS slider events unavailable; keeping the original event posters.', cmsError);
        }

        let staticEvents = [];
        try {
            const response = await fetch('events.html', { cache: 'no-cache' });
            if (!response.ok) throw new Error('Could not load the JIDO events page.');
            const htmlText = await response.text();
            const eventsDocument = new DOMParser().parseFromString(htmlText, 'text/html');
            staticEvents = Array.from(eventsDocument.querySelectorAll('.event-grid .event-card'))
                .filter((card) => card.querySelector('.hidden-title')?.textContent.trim()
                    && card.querySelector('.card-img-top')?.getAttribute('src'))
                .map((card) => ({
                    title: card.querySelector('.hidden-title').textContent.trim(),
                    imageSrc: card.querySelector('.card-img-top').getAttribute('src'),
                    description: card.querySelector('.hidden-desc p:nth-of-type(2)')
                        ?.textContent.trim() || 'Join us for this JIDO event.'
                }));
        } catch (staticError) {
            console.warn('Original JIDO event posters could not be loaded.', staticError);
        }

        const cmsSlides = (cmsEvents || []).filter((event) => event && event.title).map((event) => ({
            title: event.title,
            imageSrc: event.poster_path ? cmsAsset(event.poster_path) : 'jidologo.png',
            description: event.description || event.summary || 'Discover this JIDO event.'
        }));
        const featuredEvents = [...cmsSlides, ...staticEvents].slice(0, 5);
        if (!featuredEvents.length) throw new Error('No published JIDO events or original posters were available.');

        const slides = document.createDocumentFragment();
        featuredEvents.forEach((event, index) => {
            const description = String(event.description || 'Join us for this JIDO event.');
            const shortDescription = description.length > 100
                ? description.slice(0, 100) + '…'
                : description;

            const slide = document.createElement('div');
            slide.className = 'slide' + (index === 0 ? ' active' : '');

            const image = document.createElement('img');
            image.src = event.imageSrc;
            image.alt = event.title;
            image.className = 'slide-image';
            image.loading = index === 0 ? 'eager' : 'lazy';
            image.decoding = 'async';
            if (index === 0) image.fetchPriority = 'high';

            const overlay = document.createElement('div');
            overlay.className = 'slide-overlay';

            const content = document.createElement('div');
            content.className = 'slide-content';

            const heading = document.createElement('h3');
            heading.textContent = event.title;

            const summary = document.createElement('p');
            summary.textContent = shortDescription;

            content.append(heading, summary);
            slide.append(image, overlay, content);
            slides.appendChild(slide);
        });

        sliderContainer.replaceChildren(slides);
        if (controlsContainer) sliderContainer.appendChild(controlsContainer);
        initializeSlider();
    } catch (error) {
        console.error('Error loading JIDO homepage slideshow:', error);
    }
}

function optimizeNonCriticalImages() {
    document.querySelectorAll('img').forEach((image) => {
        if (image.closest('#jido-entry-loader')) return;
        if (image.closest('.slider-container') && image.classList.contains('slide-image')) return;
        if (!image.hasAttribute('loading')) image.loading = 'lazy';
        image.decoding = 'async';
    });
}

function initializeMobileMenu() {
    const toggle = document.getElementById('mobile-menu');
    const nav = document.querySelector('.nav-links');
    const header = toggle?.closest('header');
    if (!toggle || !nav || !header) return;

    let backdrop = document.querySelector('.mobile-nav-backdrop');
    if (!backdrop) {
        backdrop = document.createElement('button');
        backdrop.type = 'button';
        backdrop.className = 'mobile-nav-backdrop';
        backdrop.setAttribute('aria-label', 'Close navigation');
        backdrop.hidden = true;
        header.insertAdjacentElement('afterend', backdrop);
    }

    if (!nav.id) nav.id = 'jido-primary-navigation';
    toggle.setAttribute('aria-controls', nav.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation');

    const isMobile = () => window.matchMedia('(max-width: 768px)').matches;
    const setMenuOpen = (open, restoreFocus = false) => {
        const shouldOpen = Boolean(open && isMobile());
        toggle.classList.toggle('active', shouldOpen);
        nav.classList.toggle('active', shouldOpen);
        backdrop.hidden = !shouldOpen;
        document.documentElement.classList.toggle('mobile-menu-open', shouldOpen);
        document.body.classList.toggle('mobile-menu-open', shouldOpen);
        toggle.setAttribute('aria-expanded', String(shouldOpen));
        toggle.setAttribute('aria-label', shouldOpen ? 'Close navigation' : 'Open navigation');

        if (shouldOpen) {
            const firstLink = nav.querySelector('a[href]');
            if (firstLink) firstLink.focus({ preventScroll: true });
        } else if (restoreFocus) {
            toggle.focus({ preventScroll: true });
        }
    };

    toggle.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    backdrop.addEventListener('click', () => setMenuOpen(false, true));
    nav.addEventListener('click', (event) => {
        if (event.target.closest('a[href]')) setMenuOpen(false);
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
            setMenuOpen(false, true);
        }
    });
    window.addEventListener('resize', () => {
        if (!isMobile() && toggle.getAttribute('aria-expanded') === 'true') setMenuOpen(false);
    });

    setMenuOpen(false);
}

// --- Slider Logic ---
function initializeSlider() {
    const slides = document.querySelectorAll('.slide');
    const dotsContainer = document.querySelector('.slider-controls');
    const sliderContainer = document.querySelector('.slider-container');
    
    if (slides.length === 0) return;
    
    dotsContainer.innerHTML = '';
    
    let currentSlideIndex = 0;
    let sliderInterval;
    
    slides.forEach((_, index) => {
        const dot = document.createElement('div');
        dot.classList.add('slider-dot');
        if (index === 0) dot.classList.add('active');
        dot.addEventListener('click', () => goToSlide(index));
        dotsContainer.appendChild(dot);
    });
    
    const dots = document.querySelectorAll('.slider-dot');
    
    function showSlide(index) {
        slides[currentSlideIndex].classList.remove('active');
        dots[currentSlideIndex].classList.remove('active');
        currentSlideIndex = index;
        slides[currentSlideIndex].classList.add('active');
        dots[currentSlideIndex].classList.add('active');
    }
    
    function nextSlide() { showSlide((currentSlideIndex + 1) % slides.length); }
    function prevSlide() { showSlide((currentSlideIndex - 1 + slides.length) % slides.length); }
    
    function goToSlide(index) {
        showSlide(index);
        resetAutoSlide();
    }
    
    function startAutoSlide() {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        clearInterval(sliderInterval);
        sliderInterval = setInterval(() => {
            if (!document.hidden) nextSlide();
        }, 6500);
    }
    function resetAutoSlide() { clearInterval(sliderInterval); startAutoSlide(); }
    
    startAutoSlide();

    let touchStartX = 0;
    let touchEndX = 0;

    if (sliderContainer) {
        sliderContainer.addEventListener('touchstart', e => {
            touchStartX = e.changedTouches[0].screenX;
            clearInterval(sliderInterval); 
        }, { passive: true });

        sliderContainer.addEventListener('touchend', e => {
            touchEndX = e.changedTouches[0].screenX;
            handleSwipe();
            startAutoSlide(); 
        }, { passive: true });
    }

    function handleSwipe() {
        const swipeThreshold = 50; 
        if (touchStartX - touchEndX > swipeThreshold) nextSlide(); 
        if (touchEndX - touchStartX > swipeThreshold) prevSlide(); 
    }
}

// --- Modal & Gallery Logic ---
function initializeModals() {
    const overlay = document.getElementById('eventOverlay');
    const title = document.getElementById('modalTitle');
    const desc = document.getElementById('modalDesc');
    if (!overlay || !title || !desc) return;

    let lightbox = document.getElementById('lightbox');
    if (!lightbox) {
        lightbox = document.createElement('div');
        lightbox.id = 'lightbox';
        lightbox.className = 'lightbox';
        lightbox.setAttribute('role', 'dialog');
        lightbox.setAttribute('aria-label', 'Event image viewer');
        lightbox.innerHTML = '<button type="button" class="lightbox-close" aria-label="Close image">&times;</button><img id="lightbox-img" src="" alt="Full view">';
        document.body.appendChild(lightbox);
    }
    const lightboxImg = lightbox.querySelector('#lightbox-img');

    const openCard = (card) => {
        const hiddenTitle = card.querySelector('.hidden-title');
        const hiddenDesc = card.querySelector('.hidden-desc');
        if (!hiddenTitle || !hiddenDesc) return;
        title.textContent = hiddenTitle.textContent.trim();
        desc.replaceChildren();

        const imagesAttr = card.getAttribute('data-images') || '';
        const imagePaths = imagesAttr.split(',').map(src => src.trim()).filter(Boolean);
        if (imagePaths.length) {
            const gallery = document.createElement('div');
            gallery.className = 'modal-gallery';
            imagePaths.forEach((src, index) => {
                const image = document.createElement('img');
                image.src = src;
                image.alt = title.textContent + ' — image ' + (index + 1);
                image.loading = 'lazy';
                image.tabIndex = 0;
                gallery.appendChild(image);
            });
            desc.appendChild(gallery);
        }
        const description = hiddenDesc.cloneNode(true);
        description.style.display = 'block';
        desc.appendChild(description);
        overlay.classList.add('open');
        overlay.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        const close = overlay.querySelector('.modal-close');
        if (close) close.focus();
    };

    const closeModal = () => {
        overlay.classList.remove('open');
        overlay.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    };
    const closeLightbox = () => {
        lightbox.classList.remove('open');
        lightboxImg.removeAttribute('src');
    };

    // Delegation also covers event cards loaded later from the CMS.
    document.addEventListener('click', (event) => {
        const galleryImage = event.target.closest('.modal-gallery img');
        if (galleryImage) {
            lightboxImg.src = galleryImage.src;
            lightbox.classList.add('open');
            return;
        }
        if (event.target.closest('.lightbox-close')) {
            closeLightbox();
            return;
        }
        if (event.target === lightbox) {
            closeLightbox();
            return;
        }
        const closeButton = event.target.closest('.modal-close');
        if (closeButton) {
            closeModal();
            return;
        }
        if (event.target === overlay) {
            closeModal();
            return;
        }
        const card = event.target.closest('.event-card');
        if (card && !event.target.closest('a,button')) openCard(card);
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            if (lightbox.classList.contains('open')) closeLightbox();
            else if (overlay.classList.contains('open')) closeModal();
            return;
        }
        const card = event.target.closest?.('.event-card');
        if (card && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            openCard(card);
        }
        const image = event.target.closest?.('.modal-gallery img');
        if (image && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            lightboxImg.src = image.src;
            lightbox.classList.add('open');
        }
    });

    document.querySelectorAll('.event-card').forEach(card => {
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-haspopup', 'dialog');
    });
}

// --- Form Logic (Supabase Direct Integration) ---
// --- Form Logic (Supabase Direct Integration) ---
function initializeEventForm() {
    const formBox = document.getElementById('eventFormBox');
    const applyBtn = document.getElementById('applyEventBtn');
    const form = document.getElementById('modernEventForm');
    const responseBox = document.getElementById('responseMessage');
    const SUPABASE_URL = 'https://uinvowtypvcscnbmpfct.supabase.co';
    const SUPABASE_ANON_KEY = 'sb_publishable_QfHlOLYsUcr2KaztSrux4A_nkbW6atK';
    const MAILER_URL = SUPABASE_URL + '/functions/v1/jido-mailer';

    async function mailer(action, values = {}) {
        const response = await fetch(MAILER_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': SUPABASE_ANON_KEY
            },
            body: JSON.stringify({ action, ...values })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Could not contact the registration service.');
        return result;
    }

    if (applyBtn && formBox) {
        formBox.style.display = 'none';
        applyBtn.addEventListener('click', async () => {
            try {
                const result = await mailer('get-registration-count');
                if (result.count >= 55) {
                    formBox.style.display = 'block';
                    formBox.classList.add('active');
                    applyBtn.style.display = 'none';
                    if (form) form.style.display = 'none';
                    if (responseBox) {
                        responseBox.style.display = 'block';
                        responseBox.className = 'error';
                        responseBox.innerHTML = '<strong>Registration Closed:</strong> The maximum limit of 55 teams has been reached.';
                    }
                    formBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    return;
                }
            } catch (error) {
                console.error('Could not verify team count:', error);
            }
            formBox.style.display = 'block';
            formBox.classList.add('active');
            if (responseBox) responseBox.style.display = 'none';
            if (form) form.reset();
            applyBtn.style.display = 'none';
            formBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }

    if (form) {
        const submitBtn = form.querySelector('button[type="submit"]');
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            submitBtn.disabled = true;
            submitBtn.innerText = 'Processing...';
            const dataPayload = Object.fromEntries(new FormData(form).entries());
            if (dataPayload.participants) dataPayload.participants = parseInt(dataPayload.participants, 10);
            try {
                const result = await mailer('submit-registration', { registration: dataPayload });
                if (responseBox) {
                    responseBox.style.display = 'block';
                    responseBox.className = result.email_sent ? 'success' : 'error';
                    responseBox.innerText = result.email_sent
                        ? 'Registration successful! A confirmation email has been sent to your college email.'
                        : (result.message || 'Registration was saved, but the confirmation email could not be sent. Please contact JIDO.');
                }
                form.reset();
                const dynamicContainer = document.getElementById('dynamic-members-container');
                if (dynamicContainer) dynamicContainer.innerHTML = '';
            } catch (error) {
                console.error('Submission error:', error);
                if (responseBox) {
                    responseBox.style.display = 'block';
                    responseBox.className = 'error';
                    const message = String(error.message || error);
                    const lower = message.toLowerCase();
                    if (lower.includes('already registered')) {
                        responseBox.innerHTML = '<strong>Registration Failed:</strong> A user is already registered using this email or phone number.';
                    } else if (lower.includes('maximum limit') || lower.includes('registration closed')) {
                        responseBox.innerHTML = '<strong>Registration Closed:</strong> The maximum limit of 55 teams has been reached.';
                    } else {
                        responseBox.innerText = 'Error: ' + message;
                    }
                }
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerText = 'Confirm Registration';
            }
        });
    }
}
