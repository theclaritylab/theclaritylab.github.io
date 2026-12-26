/**
 * Clarity Lab — Frontend System Script
 * Handles:
 * 1. Accessible mobile navigation toggle (including auto-close on anchor click & Escape)
 * 2. UTM parameter capture (utm_source, utm_medium, utm_campaign)
 * 3. Waitlist form validation, live Google Apps Script submission, and redirect to /thank-you/
 * 4. Dormant checkout button & payment-success tracking hooks for future product launches
 * 5. Meta Pixel event wrapper (safe no-op until a live META_PIXEL_ID is configured)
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
   * 2. UTM Parameter Capture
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

  function populateFormUTMs(form, utms) {
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (key) {
      var input = form.querySelector('input[name="' + key + '"]');
      if (input) {
        input.value = utms[key] || '';
      }
    });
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

  function initWaitlistForms(utms) {
    var forms = document.querySelectorAll('[data-waitlist-form]');
    var sourcePage = document.body.getAttribute('data-page') || window.location.pathname;

    forms.forEach(function (form) {
      populateFormUTMs(form, utms);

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
            'You are on the waitlist. Redirecting you to the confirmation page…',
            false
          );

          var thankYouPath = form.getAttribute('data-redirect') || '/thank-you/';
          window.setTimeout(function () {
            window.location.href = thankYouPath;
          }, 500);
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
            'Waitlist signup is temporarily unavailable while we finish connecting our sheet. Please email theclaritylab01@gmail.com or try again shortly.'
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
   * 6. Thank-You Page Personalization & Payment-Success Event
   * ----------------------------------------------------------- */
  function initConfirmationPages() {
    var summaryEl = document.querySelector('[data-signup-summary]');
    if (summaryEl) {
      try {
        var data = JSON.parse(sessionStorage.getItem('clarity_last_signup') || 'null');
        if (data && data.email) {
          var greeting = data.name ? 'Thank you, ' + data.name + '.' : 'Thank you for joining.';
          var laneLabel = data.lane === 'All' ? 'All Lanes' : data.lane;
          summaryEl.textContent =
            greeting + ' We recorded ' + data.email + ' for the ' + laneLabel + ' waitlist.';
        }
      } catch (e) {
        // Keep default fallback copy
      }
    }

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
    initMobileNav();
    initWaitlistForms(utms);
    initCheckoutButtons();
    initConfirmationPages();
    ClarityTracking.track('PageView', {
      page_path: window.location.pathname
    });
  });
})();
