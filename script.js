/**
 * Clarity Lab — Frontend System Script
 * Handles:
 * 1. Accessible mobile navigation toggle
 * 2. UTM parameter capture (utm_source, utm_medium, utm_campaign)
 * 3. Waitlist form validation, submission placeholder, and redirect to /thank-you/
 * 4. Bachs checkout button placeholder behavior
 * 5. Meta Pixel placeholder event helper (PageView, Lead, InitiateCheckout, Purchase)
 *
 * SECURITY NOTE:
 * Never place Meta CAPI tokens, Bachs secret keys, webhook secrets, or email provider
 * API keys in this file. All private keys belong strictly on the server (see /server/ and .env.example).
 */

(function () {
  'use strict';

  var CONFIG = {
    EMAIL_PROVIDER_ENDPOINT: 'https://YOUR_EMAIL_PROVIDER_ENDPOINT.example/subscribe',
    BACHS_CHECKOUT_URL: 'https://YOUR_BACHS_CHECKOUT_LINK.example',
    META_PIXEL_ID: 'YOUR_META_PIXEL_ID'
  };

  /* -----------------------------------------------------------
   * 1. Meta Pixel Placeholder Wrapper
   * ----------------------------------------------------------- */
  var ClarityTracking = {
    isPlaceholder: function () {
      return !CONFIG.META_PIXEL_ID || CONFIG.META_PIXEL_ID === 'YOUR_META_PIXEL_ID';
    },
    track: function (eventName, params) {
      var payload = params || {};
      if (!this.isPlaceholder() && typeof window.fbq === 'function') {
        window.fbq('track', eventName, payload);
      } else {
        // Safe placeholder mode — no external call until a real Pixel ID is configured
        if (window.console && typeof window.console.info === 'function') {
          window.console.info('[ClarityLab Meta Pixel Placeholder]', eventName, payload);
        }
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

    toggle.addEventListener('click', function () {
      var isOpen = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
      toggle.textContent = isOpen ? '✕' : '☰';
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.textContent = '☰';
        toggle.focus();
      }
    });
  }

  /* -----------------------------------------------------------
   * 4. Waitlist Form Validation & Submission Placeholder
   * ----------------------------------------------------------- */
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  }

  function initWaitlistForms(utms) {
    var forms = document.querySelectorAll('[data-waitlist-form]');
    forms.forEach(function (form) {
      populateFormUTMs(form, utms);

      var emailInput = form.querySelector('input[name="email"]');
      var nameInput = form.querySelector('input[name="name"]');
      var statusEl = form.querySelector('[data-form-status]');
      var submitBtn = form.querySelector('button[type="submit"]');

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

        var email = emailInput ? emailInput.value.trim() : '';
        var name = nameInput ? nameInput.value.trim() : '';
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
          showStatus(statusEl, 'Please choose Relationship, Health, or Both.', true);
          return;
        }

        var payload = {
          name: name,
          email: email,
          lane: lane,
          utm_source: utms.utm_source || '',
          utm_medium: utms.utm_medium || '',
          utm_campaign: utms.utm_campaign || '',
          submitted_at: new Date().toISOString(),
          provider_endpoint_placeholder: CONFIG.EMAIL_PROVIDER_ENDPOINT
        };

        try {
          sessionStorage.setItem('clarity_last_signup', JSON.stringify(payload));
        } catch (e) {
          // Ignore storage errors
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Saving your spot…';
        }

        ClarityTracking.track('Lead', {
          content_name: 'Clarity Lab Waitlist',
          lane: lane,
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
        }, 700);
      });
    });
  }

  function showStatus(el, message, isError) {
    if (!el) return;
    el.textContent = message;
    el.className = 'form-status ' + (isError ? 'is-error' : 'is-success');
  }

  /* -----------------------------------------------------------
   * 5. Checkout Button Placeholder
   * ----------------------------------------------------------- */
  function initCheckoutButtons() {
    var buttons = document.querySelectorAll('[data-checkout-btn]');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function (event) {
        event.preventDefault();
        ClarityTracking.track('InitiateCheckout', {
          content_name: btn.getAttribute('data-product-name') || 'PLACEHOLDER_PRODUCT_NAME',
          currency: 'NGN',
          value: 0
        });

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
          summaryEl.textContent =
            greeting + ' We recorded ' + data.email + ' for the ' + data.lane + ' waitlist.';
        }
      } catch (e) {
        // Keep default fallback copy
      }
    }

    if (document.body.getAttribute('data-page') === 'payment-success') {
      ClarityTracking.track('Purchase', {
        content_name: 'PLACEHOLDER_PRODUCT_NAME',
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
