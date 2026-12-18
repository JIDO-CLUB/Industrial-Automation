(() => {
  'use strict';

  function mountJidoContactPanel() {
    if (!document.body || document.getElementById('jido-dev-contact')) return;

    const styles = document.createElement('style');
    styles.id = 'jido-dev-contact-styles';
    styles.textContent = `
      #jido-dev-contact {
        position: fixed;
        z-index: 1350;
        left: max(14px, env(safe-area-inset-left));
        bottom: max(14px, env(safe-area-inset-bottom));
        width: min(318px, calc(100vw - 28px));
        color: #f1eadc;
        font-family: inherit;
        font-size: 13px;
        line-height: 1.45;
        isolation: isolate;
      }
      #jido-dev-contact .jido-contact-card {
        position: relative;
        padding: 13px 14px 12px;
        overflow: hidden;
        border: 1px solid rgba(216,183,122,.38);
        border-radius: 13px;
        background: linear-gradient(142deg, rgba(24,27,30,.97), rgba(9,12,15,.98));
        box-shadow: 0 14px 38px rgba(0,0,0,.38), inset 0 1px rgba(255,255,255,.045), 0 0 20px rgba(192,151,82,.08);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        transition: transform .22s ease, border-color .22s ease, box-shadow .22s ease;
      }
      #jido-dev-contact .jido-contact-card:hover {
        transform: translateY(-2px);
        border-color: rgba(231,198,137,.62);
        box-shadow: 0 17px 42px rgba(0,0,0,.43), 0 0 24px rgba(192,151,82,.13);
      }
      #jido-dev-contact .jido-contact-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      #jido-dev-contact .jido-contact-copy { min-width: 0; padding-right: 2px; }
      #jido-dev-contact .jido-contact-kicker {
        display: block;
        margin: 0 0 3px;
        color: #d8b77a;
        font-size: 9px;
        font-weight: 800;
        letter-spacing: .19em;
      }
      #jido-dev-contact .jido-contact-copy p {
        margin: 0;
        color: #f3ebdc;
        font-size: 13px;
        font-weight: 700;
      }
      #jido-dev-contact .jido-contact-copy small {
        display: block;
        margin-top: 2px;
        color: #a9a49a;
        font-size: 10.5px;
      }
      #jido-dev-contact .jido-contact-actions {
        display: flex;
        align-items: center;
        flex: 0 0 auto;
        gap: 7px;
      }
      #jido-dev-contact .jido-contact-open {
        min-height: 32px;
        padding: 0 12px;
        border: 1px solid rgba(235,204,150,.52);
        border-radius: 8px;
        background: linear-gradient(110deg, #98713f, #e0c28b);
        color: #17130d;
        font: inherit;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
        transition: filter .18s ease, transform .18s ease;
      }
      #jido-dev-contact .jido-contact-open:hover { filter: brightness(1.08); transform: translateY(-1px); }
      #jido-dev-contact .jido-contact-close {
        display: grid;
        place-items: center;
        width: 25px;
        height: 25px;
        padding: 0;
        border: 1px solid rgba(255,255,255,.13);
        border-radius: 50%;
        background: rgba(255,255,255,.045);
        color: #c9c2b6;
        font: inherit;
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
      }
      #jido-dev-contact .jido-contact-close:hover { color: #fff; border-color: rgba(216,183,122,.55); }
      #jido-dev-contact .jido-contact-details {
        display: grid;
        gap: 7px;
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1px solid rgba(216,183,122,.18);
        animation: jidoContactReveal .2s ease both;
      }
      #jido-dev-contact .jido-contact-details[hidden] { display: none !important; }
      #jido-dev-contact .jido-contact-link {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 7px 9px;
        border: 1px solid rgba(255,255,255,.075);
        border-radius: 8px;
        background: rgba(255,255,255,.035);
        color: #e8dfd0;
        text-decoration: none;
        transition: border-color .18s ease, background .18s ease;
      }
      #jido-dev-contact .jido-contact-link:hover {
        border-color: rgba(216,183,122,.42);
        background: rgba(216,183,122,.08);
      }
      #jido-dev-contact .jido-contact-kind {
        color: #c8a875;
        font-size: 9px;
        font-weight: 800;
        letter-spacing: .12em;
      }
      #jido-dev-contact .jido-contact-value {
        min-width: 0;
        overflow-wrap: anywhere;
        color: #eee6d8;
        font-size: 11px;
        text-align: right;
      }
      #jido-dev-contact button:focus-visible,
      #jido-dev-contact a:focus-visible {
        outline: 2px solid #e2c58f;
        outline-offset: 3px;
      }
      @keyframes jidoContactReveal {
        from { opacity: 0; transform: translateY(5px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @media (max-width: 480px) {
        #jido-dev-contact { left: 12px; bottom: max(12px, env(safe-area-inset-bottom)); width: min(305px, calc(100vw - 24px)); }
        #jido-dev-contact .jido-contact-card { padding: 11px 12px; }
      }
      @media (prefers-reduced-motion: reduce) {
        #jido-dev-contact .jido-contact-card,
        #jido-dev-contact .jido-contact-open,
        #jido-dev-contact .jido-contact-link { transition: none; }
        #jido-dev-contact .jido-contact-details { animation: none; }
      }
    `;
    document.head.appendChild(styles);

    const widget = document.createElement('aside');
    widget.id = 'jido-dev-contact';
    widget.setAttribute('aria-label', 'JIDO developer contact');
    widget.innerHTML = `
      <div class="jido-contact-card">
        <div class="jido-contact-top">
          <div class="jido-contact-copy">
            <span class="jido-contact-kicker">JIDO SUPPORT</span>
            <p>Facing any issue?</p>
            <small>Contact the developer for help or feedback.</small>
          </div>
          <div class="jido-contact-actions">
            <button class="jido-contact-open" type="button" aria-expanded="false" aria-controls="jido-contact-details">Contact</button>
            <button class="jido-contact-close" type="button" aria-label="Close contact panel" title="Close">×</button>
          </div>
        </div>
        <div class="jido-contact-details" id="jido-contact-details" hidden>
          <a class="jido-contact-link" href="mailto:bl.sc.u4aie25038@bl.students.amrita.edu">
            <span class="jido-contact-kind">EMAIL</span>
            <span class="jido-contact-value">bl.sc.u4aie25038@bl.students.amrita.edu</span>
          </a>
          <a class="jido-contact-link" href="tel:+919945359710">
            <span class="jido-contact-kind">PHONE</span>
            <span class="jido-contact-value">9945359710</span>
          </a>
          <a class="jido-contact-link" href="https://www.linkedin.com/in/sairam-d-8ba3113aa/" target="_blank" rel="noopener noreferrer">
            <span class="jido-contact-kind">LINKEDIN</span>
            <span class="jido-contact-value">View developer profile ↗</span>
          </a>
        </div>
      </div>
    `;
    document.body.appendChild(widget);

    const openButton = widget.querySelector('.jido-contact-open');
    const details = widget.querySelector('.jido-contact-details');
    openButton.addEventListener('click', () => {
      const willOpen = details.hidden;
      details.hidden = !willOpen;
      openButton.setAttribute('aria-expanded', String(willOpen));
      openButton.textContent = willOpen ? 'Hide details' : 'Contact';
    });
    widget.querySelector('.jido-contact-close').addEventListener('click', () => {
      widget.remove();
      styles.remove();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountJidoContactPanel, { once: true });
  } else {
    mountJidoContactPanel();
  }
})();
