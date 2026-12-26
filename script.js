/**
 * Clarity Lab — Frontend System Script
 * Handles:
 * 1. Accessible mobile navigation toggle (including auto-close on anchor click & Escape)
 * 2. UTM parameter & ?lane= bio-link pre-selection capture
 * 3. Waitlist form validation, live Google Apps Script submission, and redirect to /thank-you/
 * 4. Post-signup Starter Field Notes personalization & accessible tab switcher on /thank-you/
 * 5. Dormant checkout button & payment-success tracking hooks for future product launches
 * 6. Meta Pixel event wrapper (safe no-op until a live META_PIXEL_ID is configured)
 *
 * SECURITY NOTE:
 * Never place Meta CAPI tokens, Bachs secret keys, webhook secrets, or email provider
 * API keys in this file. All private keys belong strictly on the server (see /server/ and .env.example).
 */

(function () {
  'use strict';

  var CONFIG = {
    WAITLIST_ENDPOINT: 'https://script.google.com/macros/s/AKfycbwtN16ZvrL7gW6j--tBNjZLfpAkYaupFkPcqU5Ck6iuRI0A15pdMLRI5v8W2KRW5gV5aQ/exec',
    BACHS_CHECKOUT_URL: 'https://YOUR_BACHS_CHECKOUT_LINK.example',
    META_PIXEL_ID: 'YOUR_META_PIXEL_ID'
  };

  function isLiveEndpoint(url) {
    return Boolean(
      url &&
      /^https:\/\//i.test(url) &&
      url.indexOf('YOUR_') === -1 &&
      url.indexOf('.example') === -1
    );
  }

  function normalizeLane(raw) {
    var v = String(raw || '').trim().toLowerCase();
    if (v === 'relationship' || v === 'relationships') return 'Relationship';
    if (v === 'health' || v === 'wellness') return 'Health';
    if (v === 'finance' || v === 'finances' || v === 'money') return 'Finance';
    if (v === 'all' || v === 'all lanes' || v === 'both') return 'All';
    return '';
  }

  /* -----------------------------------------------------------
   * 1. Meta Pixel Wrapper
   * ----------------------------------------------------------- */
  var ClarityTracking = {
    isPlaceholder: function () {
      return !CONFIG.META_PIXEL_ID || CONFIG.META_PIXEL_ID === 'YOUR_META_PIXEL_ID';
    },
    track: function (eventName, params) {
      var payload = params || {};
      if (!this.isPlaceholder() && typeof window.fbq === 'function') {
        window.fbq('track', eventName, payload);
      }
    }
  };
  window.ClarityTracking = ClarityTracking;

  /* -----------------------------------------------------------
   * 2. UTM Parameter & Bio-Link ?lane= Capture
   * ----------------------------------------------------------- */
  function captureUTMs() {
    var keys = ['utm_source', 'utm_medium', 'utm_campaign'];
    var params = new URLSearchParams(window.location.search);
    var stored = {};

    try {
      stored = JSON.parse(sessionStorage.getItem('clarity_utms') || '{}');
    } catch (e) {
      stored = {};
    }

    keys.forEach(function (key) {
      var val = params.get(key);
      if (val && val.trim()) {
        stored[key] = val.trim();
      }
    });

    try {
      sessionStorage.setItem('clarity_utms', JSON.stringify(stored));
    } catch (e) {
      // Ignore storage errors in private browsing
    }

    return stored;
  }

  function capturePreferredLane() {
    var params = new URLSearchParams(window.location.search);
    var fromUrl = normalizeLane(params.get('lane'));
    if (fromUrl) {
      try {
        sessionStorage.setItem('clarity_preferred_lane', fromUrl);
      } catch (e) {
        // Ignore storage errors
      }
      return { lane: fromUrl, isExplicitUrl: true };
    }

    var fromStorage = '';
    try {
      fromStorage = normalizeLane(sessionStorage.getItem('clarity_preferred_lane') || '');
    } catch (e) {
      fromStorage = '';
    }

    return { lane: fromStorage, isExplicitUrl: false };
  }

  function populateFormUTMs(form, utms) {
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (key) {
      var input = form.querySelector('input[name="' + key + '"]');
      if (input) {
        input.value = utms[key] || '';
      }
    });
  }

  function applyPreferredLane(form, lanePref) {
    if (!lanePref || !lanePref.lane) return;
    var pageId = document.body.getAttribute('data-page') || '';
    var isMultiLanePage = pageId === 'home' || pageId === 'product';

    if (lanePref.isExplicitUrl || isMultiLanePage) {
      var targetRadio = form.querySelector('input[name="lane"][value="' + lanePref.lane + '"]');
      if (targetRadio) {
        targetRadio.checked = true;
      }
    }
  }

  /* -----------------------------------------------------------
   * 3. Mobile Navigation Toggle
   * ----------------------------------------------------------- */
  function initMobileNav() {
    var toggle = document.querySelector('[data-nav-toggle]');
    var nav = document.querySelector('[data-site-nav]');
    if (!toggle || !nav) return;

    function closeNav() {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.textContent = '☰';
    }

    toggle.addEventListener('click', function () {
      var isOpen = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
      toggle.textContent = isOpen ? '✕' : '☰';
    });

    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        if (nav.classList.contains('is-open')) {
          closeNav();
        }
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        closeNav();
        toggle.focus();
      }
    });
  }

  /* -----------------------------------------------------------
   * 4. Waitlist Form Validation & Google Apps Script Submission
   * ----------------------------------------------------------- */
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
  }

  function initWaitlistForms(utms, lanePref) {
    var forms = document.querySelectorAll('[data-waitlist-form]');
    var sourcePage = document.body.getAttribute('data-page') || window.location.pathname;

    forms.forEach(function (form) {
      populateFormUTMs(form, utms);
      applyPreferredLane(form, lanePref);

      var emailInput = form.querySelector('input[name="email"]');
      var nameInput = form.querySelector('input[name="name"]');
      var honeypotInput = form.querySelector('input[name="website"]');
      var statusEl = form.querySelector('[data-form-status]');
      var submitBtn = form.querySelector('button[type="submit"]');
      var defaultBtnLabel = submitBtn ? submitBtn.textContent : 'Join the Waitlist';

      if (emailInput) {
        emailInput.addEventListener('input', function () {
          emailInput.removeAttribute('aria-invalid');
          if (statusEl && statusEl.classList.contains('is-error')) {
            statusEl.className = 'form-status';
            statusEl.textContent = '';
          }
        });
      }

      form.addEventListener('submit', function (event) {
        event.preventDefault();
        if (form.getAttribute('data-submitting') === 'true') {
          return;
        }

        var email = emailInput ? emailInput.value.trim() : '';
        var name = nameInput ? nameInput.value.trim() : '';
        var website = honeypotInput ? honeypotInput.value.trim() : '';
        var laneRadio = form.querySelector('input[name="lane"]:checked');
        var lane = laneRadio ? laneRadio.value : '';

        if (!email) {
          showStatus(statusEl, 'Please enter your email address so we know where to reach you.', true);
          if (emailInput) {
            emailInput.setAttribute('aria-invalid', 'true');
            emailInput.focus();
          }
          return;
        }

        if (!isValidEmail(email)) {
          showStatus(statusEl, 'That email address does not look complete. Please check it and try again.', true);
          if (emailInput) {
            emailInput.setAttribute('aria-invalid', 'true');
            emailInput.focus();
          }
          return;
        }

        if (!lane) {
          showStatus(statusEl, 'Please choose Relationship, Health, Finance, or All Lanes.', true);
          return;
        }

        var payload = {
          name: name,
          email: email,
          lane: lane,
          selected_lane: lane,
          source_page: sourcePage,
          utm_source: utms.utm_source || '',
          utm_medium: utms.utm_medium || '',
          utm_campaign: utms.utm_campaign || '',
          submitted_at: new Date().toISOString()
        };

        form.setAttribute('data-submitting', 'true');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Saving your spot…';
        }

        function completeSignup(savedLane) {
          payload.lane = savedLane || lane;
          try {
            sessionStorage.setItem('clarity_last_signup', JSON.stringify(payload));
            sessionStorage.setItem('clarity_preferred_lane', lane);
          } catch (e) {
            // Ignore storage errors
          }

          ClarityTracking.track('Lead', {
            content_name: 'Clarity Lab Waitlist',
            lane: payload.lane,
            utm_source: payload.utm_source,
            utm_medium: payload.utm_medium,
            utm_campaign: payload.utm_campaign
          });

          showStatus(
            statusEl,
            'You are on the waitlist. Opening your starter field note…',
            false
          );

          var thankYouPath = form.getAttribute('data-redirect') || '/thank-you/';
          window.setTimeout(function () {
            window.location.href = thankYouPath;
          }, 450);
        }

        function resetSubmitState(errorMessage) {
          form.removeAttribute('data-submitting');
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = defaultBtnLabel;
          }
          showStatus(statusEl, errorMessage, true);
        }

        if (!isLiveEndpoint(CONFIG.WAITLIST_ENDPOINT)) {
          resetSubmitState(
            'Waitlist signup is temporarily unavailable. Please email theclaritylab01@gmail.com or try again shortly.'
          );
          return;
        }

        var formBody = new URLSearchParams();
        formBody.set('email', email);
        formBody.set('name', name);
        formBody.set('lane', lane);
        formBody.set('website', website);
        formBody.set('source_page', sourcePage);
        formBody.set('utm_source', payload.utm_source);
        formBody.set('utm_medium', payload.utm_medium);
        formBody.set('utm_campaign', payload.utm_campaign);

        window.fetch(CONFIG.WAITLIST_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
          },
          body: formBody.toString()
        })
          .then(function (response) {
            if (!response.ok) {
              throw new Error('Waitlist request failed (' + response.status + ')');
            }
            return response.json();
          })
          .then(function (result) {
            if (result && result.ok === false) {
              resetSubmitState(result.error || 'Could not save your signup. Please check your email and try again.');
              return;
            }
            completeSignup(result && result.lane ? result.lane : lane);
          })
          .catch(function () {
            resetSubmitState(
              'We could not reach the waitlist server. Please check your internet connection and try again.'
            );
          });
      });
    });
  }

  function showStatus(el, message, isError) {
    if (!el) return;
    el.textContent = message;
    el.className = 'form-status ' + (isError ? 'is-error' : 'is-success');
  }

  /* -----------------------------------------------------------
   * 5. Dormant Checkout Button Hook (for future paid releases)
   * ----------------------------------------------------------- */
  function initCheckoutButtons() {
    var buttons = document.querySelectorAll('[data-checkout-btn]');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function (event) {
        event.preventDefault();
        ClarityTracking.track('InitiateCheckout', {
          content_name: btn.getAttribute('data-product-name') || 'Clarity Lab Guide',
          currency: 'NGN',
          value: 0
        });

        if (isLiveEndpoint(CONFIG.BACHS_CHECKOUT_URL)) {
          window.location.href = CONFIG.BACHS_CHECKOUT_URL;
          return;
        }

        var notice = document.querySelector('[data-checkout-notice]');
        if (notice) {
          notice.hidden = false;
          notice.focus();
        }
      });
    });
  }

  /* -----------------------------------------------------------
   * 6. Thank-You Page Personalization, Starter Field Notes & Payment Event
   * ----------------------------------------------------------- */
  function initStarterNotes(signupData, lanePref) {
    var container = document.querySelector('[data-starter-notes]');
    if (!container) return;

    var tabs = Array.prototype.slice.call(container.querySelectorAll('[data-note-tab]'));
    var notes = Array.prototype.slice.call(container.querySelectorAll('[data-note-lane]'));
    var contextEl = container.querySelector('[data-notes-context]');

    var initialLane = 'All';
    if (lanePref && lanePref.isExplicitUrl && lanePref.lane) {
      initialLane = lanePref.lane;
    } else if (signupData) {
      initialLane =
        normalizeLane(signupData.selected_lane) ||
        normalizeLane(signupData.lane) ||
        'All';
    } else if (lanePref && lanePref.lane) {
      initialLane = lanePref.lane;
    }

    function activateTab(targetLane) {
      var lane = targetLane || 'All';

      tabs.forEach(function (tab) {
        var isMatch = tab.getAttribute('data-note-tab') === lane;
        tab.setAttribute('aria-selected', String(isMatch));
        tab.classList.toggle('is-active', isMatch);
      });

      notes.forEach(function (note) {
        var noteLane = note.getAttribute('data-note-lane');
        note.hidden = lane !== 'All' && noteLane !== lane;
      });

      if (contextEl) {
        if (lane === 'All') {
          contextEl.textContent = 'Reading all three starter field notes. Use the tabs to focus on one lab.';
        } else {
          contextEl.textContent =
            'Opened your ' + lane + ' starter field note first. Switch tabs anytime to read the other two labs.';
        }
      }
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activateTab(tab.getAttribute('data-note-tab'));
      });

      tab.addEventListener('keydown', function (event) {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        var dir = event.key === 'ArrowRight' ? 1 : -1;
        var nextIndex = (index + dir + tabs.length) % tabs.length;
        tabs[nextIndex].focus();
        activateTab(tabs[nextIndex].getAttribute('data-note-tab'));
      });
    });

    activateTab(initialLane);
  }

  function initConfirmationPages(lanePref) {
    var signupData = null;
    try {
      signupData = JSON.parse(sessionStorage.getItem('clarity_last_signup') || 'null');
    } catch (e) {
      signupData = null;
    }

    var summaryEl = document.querySelector('[data-signup-summary]');
    if (summaryEl && signupData && signupData.email) {
      var greeting = signupData.name ? 'Thank you, ' + signupData.name + '.' : 'Thank you for joining.';
      var laneLabel = signupData.lane === 'All' ? 'All Lanes' : signupData.lane;
      summaryEl.textContent =
        greeting + ' We recorded ' + signupData.email + ' for the ' + laneLabel + ' reader list. While we finish our first guides, here is a starter field note you can use today.';
    }

    initStarterNotes(signupData, lanePref);

    if (document.body.getAttribute('data-page') === 'payment-success') {
      ClarityTracking.track('Purchase', {
        content_name: 'Clarity Lab Digital Guide',
        currency: 'NGN',
        value: 0
      });
    }
  }

  /* -----------------------------------------------------------
   * Init
   * ----------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', function () {
    var utms = captureUTMs();
    var lanePref = capturePreferredLane();
    initMobileNav();
    initWaitlistForms(utms, lanePref);
    initCheckoutButtons();
    initConfirmationPages(lanePref);
    ClarityTracking.track('PageView', {
      page_path: window.location.pathname
    });
  });
})();
