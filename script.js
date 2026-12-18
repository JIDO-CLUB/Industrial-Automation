document.addEventListener('DOMContentLoaded', () => {
    highlightCurrentPage();
    initializeMobileMenu();
    initializeAccountLink();
    initializeModals();
    initializeEventForm();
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
    if (!nav || nav.querySelector('[data-jido-account]')) return;
    const item = document.createElement('li');
    item.innerHTML = '<a href="auth.html" data-jido-account>Student Access ↗</a>';
    nav.appendChild(item);
}

const JIDO_SUPABASE_URL = 'https://uinvowtypvcscnbmpfct.supabase.co';
const JIDO_PUBLIC_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpbnZvd3R5cHZjc2NuYm1wZmN0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyMTMxMDgsImV4cCI6MjA5Mjc4OTEwOH0.eYwnLWfnas3fu5wVP98ARjNoAfGfK2HnFjZmN-oud8E';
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
    const response = await fetch(JIDO_SUPABASE_URL + '/rest/v1/jido_events?select=id,title,summary,description,event_date,venue,poster_path,gallery_paths,published,registration_open,form_fields&published=eq.true&order=event_date.desc&limit=12', {
        headers: { apikey: JIDO_PUBLIC_KEY, Authorization: 'Bearer ' + JIDO_PUBLIC_KEY }
    });
    if (!response.ok) throw new Error('Could not load published JIDO events.');
    return response.json();
}

function openCmsRegistration(event) {
 let modal=document.getElementById('cmsRegistrationModal');
 if(!modal){
  modal=document.createElement('div');modal.id='cmsRegistrationModal';modal.className='cms-registration-modal';
  modal.innerHTML='<div class="cms-registration-panel"><button type="button" class="cms-reg-close">×</button><span class="cms-reg-kicker">JIDO / EVENT ACCESS</span><h2>Reserve your place.</h2><form id="cmsRegistrationForm"><div id="cmsRegistrationFields"></div><label>Official Amrita email<input name="email" type="email" required placeholder="bl.xx.u4xxx2xxxx@bl.students.amrita.edu"></label><button class="cms-reg-submit" type="submit">Submit registration ↗</button><p id="cmsRegistrationMessage"></p></form></div>';
  document.body.appendChild(modal);
  modal.querySelector('.cms-reg-close').onclick=()=>modal.classList.remove('open');
  modal.onclick=e=>{if(e.target===modal)modal.classList.remove('open');};
 }
 const fields=Array.isArray(event.form_fields)?event.form_fields:[{id:'full_name',label:'Full name',required:true},{id:'phone',label:'Phone number',required:false}];
 const wrap=modal.querySelector('#cmsRegistrationFields');wrap.innerHTML='';
 fields.forEach((field,i)=>{const label=document.createElement('label');label.textContent=field.label||('Field '+(i+1));const input=document.createElement('input');input.name=field.id||('field_'+i);input.required=field.required!==false;input.maxLength=240;label.appendChild(input);wrap.appendChild(label);});
 const msg=modal.querySelector('#cmsRegistrationMessage');msg.textContent='';modal.classList.add('open');
 modal.querySelector('#cmsRegistrationForm').onsubmit=async e=>{
  e.preventDefault();const button=e.currentTarget.querySelector('button[type="submit"]');const data=Object.fromEntries(new FormData(e.currentTarget).entries());
  const email=String(data.email||'').trim().toLowerCase();
  const valid=/^bl\.[a-z0-9]{2}\.u4[a-z0-9]{3}2[a-z0-9]{4}@bl\.students\.amrita\.edu$/i.test(email);
  if(!valid){msg.textContent='Use your official Amrita student email.';return;}
  const name=String(data.full_name||data.name||'').trim();if(name.length<2){msg.textContent='Please include a Full name field and enter your name.';return;}
  delete data.email;button.disabled=true;button.textContent='Submitting…';
  try{const response=await fetch(JIDO_SUPABASE_URL+'/rest/v1/jido_event_registrations',{method:'POST',headers:{apikey:JIDO_PUBLIC_KEY,Authorization:'Bearer '+JIDO_PUBLIC_KEY,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({event_id:event.id,full_name:name,email:email,phone:String(data.phone||''),answers:data})});if(!response.ok){const err=await response.json().catch(()=>({}));if(err.code==='23505'||response.status===409)throw new Error('This student email is already registered for this event. Contact JIDO if you need to change the entry.');if(err.code==='23514')throw new Error('Use your official Amrita student email in the required student ID format.');throw new Error(err.message||'Registration could not be submitted.');}msg.textContent='Registration received. Thank you — JIDO will be in touch.';e.currentTarget.reset();}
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
