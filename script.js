document.addEventListener('DOMContentLoaded', async () => {
    initializeJidoLoader();
    highlightCurrentPage();
    initializeMobileMenu();
    initializeAccountLink();
    if (document.querySelector('.event-grid')) await loadCmsEventsPage();
    initializeModals();
    initializeEventForm();
    
    // Check if we are on the home page with the dynamic slider
    if (document.getElementById('dynamic-slider')) {
        await fetchEventsForSlider(); // Fetch events first
    } else {
        initializeSlider(); // Run normally on other pages
    }
});


/* Branded entry screen: uses the same jidologo.png shown in the site header. */
function initializeJidoLoader() {
    if (document.getElementById('jido-entry-loader')) return;
    const loader = document.createElement('div');
    loader.id = 'jido-entry-loader';
    loader.setAttribute('role', 'status');
    loader.setAttribute('aria-label', 'Loading JIDO');
    loader.innerHTML = '<div class="jido-loader-inner"><img class="jido-loader-mark" src="jidologo.png" alt="JIDO"><div class="jido-loader-rule"></div></div>';
    document.body.appendChild(loader);

    const dismiss = () => {
        if (!loader.isConnected) return;
        loader.classList.add('is-leaving');
        window.setTimeout(() => loader.remove(), 600);
    };
    if (document.readyState === 'complete') {
        window.setTimeout(dismiss, 550);
    } else {
        window.addEventListener('load', () => window.setTimeout(dismiss, 350), { once: true });
        // Never trap visitors behind the intro if a remote asset is slow.
        window.setTimeout(dismiss, 2600);
    }
}

function initializeAccountLink() {
    const nav = document.querySelector('.nav-links');
    if (!nav || nav.querySelector('[data-jido-account]')) return;
    const item = document.createElement('li');
    item.innerHTML = '<a href="auth.html" data-jido-account>Student Access ↗</a>';
    nav.appendChild(item);
}

const JIDO_SUPABASE_URL = 'https://uinvowtypvcscnbmpfct.supabase.co';
const JIDO_PUBLIC_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpbnZvd3R5cHZjc2NuYm1wZmN0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyMTMxMDgsImV4cCI6MjA5Mjc4OTEwOH0.eYwnLWfnas3fu5wVP98ARjNoAfGfK2HnFjZmN-oud8E';
async function fetchPublishedCmsEvents() {
    const response = await fetch(JIDO_SUPABASE_URL + '/rest/v1/jido_events?select=id,title,summary,description,event_date,venue,poster_path,gallery_paths,published,registration_open,form_fields&published=eq.true&order=event_date.desc&limit=12', {
        headers: { apikey: JIDO_PUBLIC_KEY, Authorization: 'Bearer ' + JIDO_PUBLIC_KEY }
    });
    if (!response.ok) throw new Error('Could not load published JIDO events.');
    return response.json();
}

function openCmsRegistration(event) {
 let modal=document.getElementById('cmsRegistrationModal');
 if(!modal){
  modal=document.createElement('div'); modal.id='cmsRegistrationModal'; modal.className='cms-registration-modal';
  modal.innerHTML='<div class="cms-registration-panel"><button type="button" class="cms-reg-close">×</button><span class="cms-reg-kicker">JIDO / EVENT ACCESS</span><h2>Reserve your place.</h2><form id="cmsRegistrationForm"><div id="cmsRegistrationFields"></div><label>Official Amrita email<input name="email" type="email" required placeholder="bl.xx.u4xxx2xxxx@bl.students.amrita.edu"></label><button class="cms-reg-submit">Submit registration ↗</button><p id="cmsRegistrationMessage"></p></form></div>';
  document.body.appendChild(modal);
  modal.querySelector('.cms-reg-close').onclick=()=>modal.classList.remove('open');
  modal.onclick=e=>{if(e.target===modal)modal.classList.remove('open');};
 }
 const fields=Array.isArray(event.form_fields)?event.form_fields:[{id:'full_name',label:'Full name',required:true},{id:'phone',label:'Phone number',required:false},{id:'roll_number',label:'Roll number',required:false}];
 const wrap=modal.querySelector('#cmsRegistrationFields');wrap.innerHTML='';
 fields.forEach((field,i)=>{const label=document.createElement('label');label.textContent=field.label||('Field '+(i+1));const input=document.createElement('input');input.name=field.id||('field_'+i);input.required=field.required!==false;input.maxLength=240;label.appendChild(input);wrap.appendChild(label);});
 const msg=modal.querySelector('#cmsRegistrationMessage');msg.textContent='';modal.classList.add('open');
 modal.querySelector('#cmsRegistrationForm').onsubmit=async e=>{
  e.preventDefault();const button=e.currentTarget.querySelector('button[type=submit]');const data=Object.fromEntries(new FormData(e.currentTarget).entries());
  const email=String(data.email||'').trim().toLowerCase();
  if(!new RegExp('^bl\\\\.[a-z0-9]{2}\\\\.u4[a-z0-9]{3}2[a-z0-9]{4}@bl\\\\.students\\\\.amrita\\\\.edu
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
            details.append(h, teaser);
            if (event.registration_open) {
                const register = document.createElement('button');
                register.type = 'button'; register.className = 'cms-register-btn';
                register.textContent = 'Register for event ↗';
                register.addEventListener('click', clickEvent => { clickEvent.stopPropagation(); openCmsRegistration(event); });
                details.appendChild(register);
            }
            card.append(title, desc, img, details); grid.prepend(card);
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
    const controlsContainer = sliderContainer.querySelector('.slider-controls');
    
    try {
        // 1. Fetch the events.html page
        const response = await fetch('events.html');
        if (!response.ok) throw new Error('Network response was not ok');
        const htmlText = await response.text();

        // 2. Parse the HTML to extract event cards
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlText, 'text/html');
        const eventCards = doc.querySelectorAll('.event-card');

        // 3. Clear existing slides (keep controls)
        sliderContainer.innerHTML = '';
        
        // Let's show the first 5 events in the slider
        const recentEvents = Array.from(eventCards).slice(0, 5);

        // 4. Build new slides based on the fetched events
        recentEvents.forEach((card, index) => {
            const title = card.querySelector('.hidden-title').innerText;
            const imgSrc = card.querySelector('.card-img-top').getAttribute('src');
            
            let rawDesc = card.querySelector('.hidden-desc p:nth-of-type(2)')?.innerText || "Join us for this exciting JIDO event.";
            let shortDesc = rawDesc.length > 100 ? rawDesc.substring(0, 100) + '...' : rawDesc;

            const slide = document.createElement('div');
            slide.className = `slide ${index === 0 ? 'active' : ''}`;
            slide.innerHTML = `
                <img src="${imgSrc}" alt="${title}" class="slide-image">
                <div class="slide-overlay"></div>
                <div class="slide-content">
                    <h3>${title}</h3>
                    <p>${shortDesc}</p>
                </div>
            `;
            sliderContainer.appendChild(slide);
        });

        // 5. Re-add controls and start the slider mechanics
        sliderContainer.appendChild(controlsContainer);
        initializeSlider();

    } catch (error) {
        console.error('Error fetching events:', error);
        sliderContainer.innerHTML = '<div style="color:white; text-align:center; padding: 100px 20px;"><h3>Unable to load events.</h3><p>Make sure you are running a local server (like VS Code Live Server).</p></div>';
    }
}

// --- Mobile Menu Logic ---
function initializeMobileMenu() {
    const toggle = document.getElementById('mobile-menu');
    const nav = document.querySelector('.nav-links');

    if (toggle && nav) {
        const setMenuOpen = (open) => {
            toggle.classList.toggle('active', open);
            nav.classList.toggle('active', open);
            toggle.setAttribute('aria-expanded', String(open));
            document.body.style.overflow = open ? 'hidden' : '';
        };

        toggle.setAttribute('aria-expanded', 'false');
        toggle.addEventListener('click', (e) => {
            e.stopPropagation();
            setMenuOpen(!nav.classList.contains('active'));
        });

        nav.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => setMenuOpen(false));
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && nav.classList.contains('active')) setMenuOpen(false);
        });

        document.addEventListener('click', (e) => {
            if (nav.classList.contains('active') && !nav.contains(e.target) && !toggle.contains(e.target)) {
                setMenuOpen(false);
            }
        });
    }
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
    
    function startAutoSlide() { sliderInterval = setInterval(nextSlide, 5000); }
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
    
    let lightbox = document.getElementById('lightbox');
    if (!lightbox) {
        lightbox = document.createElement('div');
        lightbox.id = 'lightbox';
        lightbox.className = 'lightbox';
        lightbox.innerHTML = '<span class="lightbox-close">&times;</span><img id="lightbox-img" src="" alt="Full view">';
        document.body.appendChild(lightbox);
    }
    const lightboxImg = document.getElementById('lightbox-img');

    document.querySelectorAll('.event-card').forEach(card => {
        card.addEventListener('click', () => {
            title.innerText = card.querySelector('.hidden-title').innerText;
            const imagesAttr = card.getAttribute('data-images');
            
            let galleryHTML = '';
            if (imagesAttr && imagesAttr.trim() !== "") {
                galleryHTML = '<div class="modal-gallery">';
                imagesAttr.split(',').forEach(src => {
                    if (src.trim()) {
                        galleryHTML += `<img src="${src.trim()}" alt="Event" loading="lazy">`;
                    }
                });
                galleryHTML += '</div>';
            }

            desc.innerHTML = galleryHTML + card.querySelector('.hidden-desc').innerHTML;
            
            overlay.classList.add('open');
            document.body.style.overflow = 'hidden'; 
        });
    });

    document.addEventListener('click', (e) => {
        if (e.target.matches('.modal-gallery img')) {
            lightboxImg.src = e.target.src;
            lightbox.classList.add('open');
        }
    });

    const modalClose = document.querySelector('.modal-close');
    if (modalClose) {
        modalClose.addEventListener('click', (e) => {
            e.stopPropagation(); 
            overlay.classList.remove('open');
            document.body.style.overflow = '';
        });
    }

    if (overlay) {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.classList.remove('open');
                document.body.style.overflow = '';
            }
        });
    }

    lightbox.querySelector('.lightbox-close').addEventListener('click', () => {
        lightbox.classList.remove('open');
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
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpbnZvd3R5cHZjc2NuYm1wZmN0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyMTMxMDgsImV4cCI6MjA5Mjc4OTEwOH0.eYwnLWfnas3fu5wVP98ARjNoAfGfK2HnFjZmN-oud8E';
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
).test(email)){msg.textContent='Use your official Amrita student email.';return;}
  const name=String(data.full_name||data.name||'').trim();if(name.length<2){msg.textContent='Please include a Full name field and enter your name.';return;}
  delete data.email;button.disabled=true;button.textContent='Submitting…';
  try{const response=await fetch(JIDO_SUPABASE_URL+'/rest/v1/jido_event_registrations',{method:'POST',headers:{apikey:JIDO_PUBLIC_KEY,Authorization:'Bearer '+JIDO_PUBLIC_KEY,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({event_id:event.id,full_name:name,email:email,phone:String(data.phone||''),answers:data})});if(!response.ok){const err=await response.json().catch(()=>({}));throw new Error(err.message||'Registration could not be submitted.');}msg.textContent='Registration received. Thank you — JIDO will be in touch.';e.currentTarget.reset();}
  catch(err){msg.textContent=err.message||'Could not submit registration.';}finally{button.disabled=false;button.textContent='Submit registration ↗';}
 };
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
    const controlsContainer = sliderContainer.querySelector('.slider-controls');
    
    try {
        // 1. Fetch the events.html page
        const response = await fetch('events.html');
        if (!response.ok) throw new Error('Network response was not ok');
        const htmlText = await response.text();

        // 2. Parse the HTML to extract event cards
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlText, 'text/html');
        const eventCards = doc.querySelectorAll('.event-card');

        // 3. Clear existing slides (keep controls)
        sliderContainer.innerHTML = '';
        
        // Let's show the first 5 events in the slider
        const recentEvents = Array.from(eventCards).slice(0, 5);

        // 4. Build new slides based on the fetched events
        recentEvents.forEach((card, index) => {
            const title = card.querySelector('.hidden-title').innerText;
            const imgSrc = card.querySelector('.card-img-top').getAttribute('src');
            
            let rawDesc = card.querySelector('.hidden-desc p:nth-of-type(2)')?.innerText || "Join us for this exciting JIDO event.";
            let shortDesc = rawDesc.length > 100 ? rawDesc.substring(0, 100) + '...' : rawDesc;

            const slide = document.createElement('div');
            slide.className = `slide ${index === 0 ? 'active' : ''}`;
            slide.innerHTML = `
                <img src="${imgSrc}" alt="${title}" class="slide-image">
                <div class="slide-overlay"></div>
                <div class="slide-content">
                    <h3>${title}</h3>
                    <p>${shortDesc}</p>
                </div>
            `;
            sliderContainer.appendChild(slide);
        });

        // 5. Re-add controls and start the slider mechanics
        sliderContainer.appendChild(controlsContainer);
        initializeSlider();

    } catch (error) {
        console.error('Error fetching events:', error);
        sliderContainer.innerHTML = '<div style="color:white; text-align:center; padding: 100px 20px;"><h3>Unable to load events.</h3><p>Make sure you are running a local server (like VS Code Live Server).</p></div>';
    }
}

// --- Mobile Menu Logic ---
function initializeMobileMenu() {
    const toggle = document.getElementById('mobile-menu');
    const nav = document.querySelector('.nav-links');

    if (toggle && nav) {
        const setMenuOpen = (open) => {
            toggle.classList.toggle('active', open);
            nav.classList.toggle('active', open);
            toggle.setAttribute('aria-expanded', String(open));
            document.body.style.overflow = open ? 'hidden' : '';
        };

        toggle.setAttribute('aria-expanded', 'false');
        toggle.addEventListener('click', (e) => {
            e.stopPropagation();
            setMenuOpen(!nav.classList.contains('active'));
        });

        nav.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => setMenuOpen(false));
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && nav.classList.contains('active')) setMenuOpen(false);
        });

        document.addEventListener('click', (e) => {
            if (nav.classList.contains('active') && !nav.contains(e.target) && !toggle.contains(e.target)) {
                setMenuOpen(false);
            }
        });
    }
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
    
    function startAutoSlide() { sliderInterval = setInterval(nextSlide, 5000); }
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
    
    let lightbox = document.getElementById('lightbox');
    if (!lightbox) {
        lightbox = document.createElement('div');
        lightbox.id = 'lightbox';
        lightbox.className = 'lightbox';
        lightbox.innerHTML = '<span class="lightbox-close">&times;</span><img id="lightbox-img" src="" alt="Full view">';
        document.body.appendChild(lightbox);
    }
    const lightboxImg = document.getElementById('lightbox-img');

    document.querySelectorAll('.event-card').forEach(card => {
        card.addEventListener('click', () => {
            title.innerText = card.querySelector('.hidden-title').innerText;
            const imagesAttr = card.getAttribute('data-images');
            
            let galleryHTML = '';
            if (imagesAttr && imagesAttr.trim() !== "") {
                galleryHTML = '<div class="modal-gallery">';
                imagesAttr.split(',').forEach(src => {
                    if (src.trim()) {
                        galleryHTML += `<img src="${src.trim()}" alt="Event" loading="lazy">`;
                    }
                });
                galleryHTML += '</div>';
            }

            desc.innerHTML = galleryHTML + card.querySelector('.hidden-desc').innerHTML;
            
            overlay.classList.add('open');
            document.body.style.overflow = 'hidden'; 
        });
    });

    document.addEventListener('click', (e) => {
        if (e.target.matches('.modal-gallery img')) {
            lightboxImg.src = e.target.src;
            lightbox.classList.add('open');
        }
    });

    const modalClose = document.querySelector('.modal-close');
    if (modalClose) {
        modalClose.addEventListener('click', (e) => {
            e.stopPropagation(); 
            overlay.classList.remove('open');
            document.body.style.overflow = '';
        });
    }

    if (overlay) {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.classList.remove('open');
                document.body.style.overflow = '';
            }
        });
    }

    lightbox.querySelector('.lightbox-close').addEventListener('click', () => {
        lightbox.classList.remove('open');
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
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpbnZvd3R5cHZjc2NuYm1wZmN0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyMTMxMDgsImV4cCI6MjA5Mjc4OTEwOH0.eYwnLWfnas3fu5wVP98ARjNoAfGfK2HnFjZmN-oud8E';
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
