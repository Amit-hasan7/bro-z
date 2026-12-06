  // ===== Auth gate =====
  // লগইন ছাড়া index.html বা profile.html দেখা যাবে না।
  // এটি UX gate; আসল সুরক্ষা Supabase RLS-এ থাকে।
  (() => {
    'use strict';

    const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const guarded = page === '' || page === 'index.html' || page === 'profile.html';
    if (!guarded) return;

    const gate = document.getElementById('authGate');
    const text = document.getElementById('authGateText');
    const retry = document.getElementById('authGateRetry');
    let revealed = false;

    function loginHref() {
      const next = page === 'profile.html' ? 'profile.html' : 'index.html';
      return 'login.html?next=' + encodeURIComponent(next);
    }

    function reveal(session) {
      if (revealed) return;
      revealed = true;
      window.HMGateSession = session;
      document.documentElement.classList.remove('auth-pending');
      document.documentElement.classList.add('auth-ready');
      if (gate) gate.hidden = true;
    }

    function showError(message) {
      if (text) text.textContent = message;
      if (retry) retry.hidden = false;
    }

    async function check() {
      const sb = window.HMSB;
      if (!sb) {
        showError('Supabase is not configured. Add your project URL and anon key in js/config.js.');
        return null;
      }
      if (text) text.textContent = 'Checking your session…';
      if (retry) retry.hidden = true;

      try {
        const { data, error } = await sb.auth.getSession();
        if (error) throw error;
        if (!data || !data.session) {
          location.replace(loginHref());
          return null;
        }
        reveal(data.session);
        return data.session;
      } catch (err) {
        console.error('Session check failed', err);
        showError('Could not check your session. Check your connection and try again.');
        return null;
      }
    }

    if (retry) {
      retry.addEventListener('click', () => {
        retry.hidden = true;
        check();
      });
    }

    window.HMGateReady = check();

    // সাইন আউট হলে বা অন্য ট্যাবে সেশন শেষ হলে সাথে সাথে লগইন পেজে
    const sb = window.HMSB;
    if (sb) {
      sb.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT' || !session) {
          location.replace('login.html');
          return;
        }
        window.HMGateSession = session;
      });
    }

    // ব্রাউজারের Back/Forward cache থেকে ফিরে এলে সেশন আবার যাচাই
    window.addEventListener('pageshow', event => {
      if (!event.persisted) return;
      check();
    });
  })();
