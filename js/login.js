(() => {
  'use strict';

  const HM = window.HM || {};
  const $ = id => document.getElementById(id);

  const authForm = $('authForm');
  const authTabs = $('authTabs');
  const authTitle = $('authTitle');
  const authSub = $('authSub');
  const tabSignIn = $('tabSignIn');
  const tabSignUp = $('tabSignUp');
  const usernameInput = $('authUsername');
  const passwordInput = $('authPassword');
  const confirmInput = $('authConfirm');
  const confirmWrap = $('authConfirmWrap');
  const submitBtn = $('authSubmit');
  const eyeBtn = $('authEye');
  const msgEl = $('authMsg');

  const sb = window.HMSB || null;

  let mode = 'signin';
  let busy = false;

  function setMsg(text, kind) {
    msgEl.textContent = text || '';
    msgEl.className = 'authMsg' + (kind ? ' ' + kind : '');
  }

  function nextTarget() {
    const raw = new URLSearchParams(location.search).get('next');
    return HM.safeNext ? HM.safeNext(raw) : 'index.html';
  }

  function setMode(next) {
    mode = next === 'signup' ? 'signup' : 'signin';
    const isSignup = mode === 'signup';

    tabSignIn.classList.toggle('is-active', !isSignup);
    tabSignUp.classList.toggle('is-active', isSignup);
    tabSignIn.setAttribute('aria-selected', String(!isSignup));
    tabSignUp.setAttribute('aria-selected', String(isSignup));

    confirmWrap.hidden = !isSignup;
    confirmInput.value = '';
    passwordInput.autocomplete = isSignup ? 'new-password' : 'current-password';

    authTitle.textContent = isSignup ? 'Create your account' : 'Welcome back';
    authSub.textContent = isSignup
      ? 'Pick a username and password to add your bike.'
      : 'Sign in to add your bike to the slides.';
    submitBtn.textContent = isSignup ? 'Create account' : 'Sign in';
    setMsg('');
  }

  function setBusy(value) {
    busy = value;
    submitBtn.disabled = value;
    submitBtn.textContent = value
      ? (mode === 'signup' ? 'Creating account…' : 'Signing in…')
      : (mode === 'signup' ? 'Create account' : 'Sign in');
  }

  tabSignIn.addEventListener('click', () => setMode('signin'));
  tabSignUp.addEventListener('click', () => setMode('signup'));

  eyeBtn.addEventListener('click', () => {
    const show = passwordInput.type === 'password';
    passwordInput.type = show ? 'text' : 'password';
    if (!confirmWrap.hidden) confirmInput.type = show ? 'text' : 'password';
    eyeBtn.textContent = show ? 'Hide' : 'Show';
    eyeBtn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });

  usernameInput.addEventListener('blur', () => {
    usernameInput.value = HM.normalizeUsername(usernameInput.value);
  });

  authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!sb) {
      setMsg('Supabase is not configured. Add your project URL and anon key in js/config.js.', 'err');
      return;
    }

    const username = HM.normalizeUsername(usernameInput.value);
    const password = passwordInput.value;
    usernameInput.value = username;

    if (!HM.validUsername(username)) {
      setMsg('Username must be 3–20 characters using letters, numbers or underscore.', 'err');
      usernameInput.focus();
      return;
    }
    if (password.length < 8) {
      setMsg('Password must be at least 8 characters.', 'err');
      passwordInput.focus();
      return;
    }
    if (password.length > 72) {
      setMsg('Password is too long. Maximum 72 characters.', 'err');
      passwordInput.focus();
      return;
    }
    if (mode === 'signup' && password !== confirmInput.value) {
      setMsg('Passwords do not match.', 'err');
      confirmInput.focus();
      return;
    }

    setBusy(true);
    setMsg(mode === 'signup' ? 'Creating your account…' : 'Signing in…');

    try {
      if (mode === 'signup') {
        const { data, error } = await sb.auth.signUp({
          email: HM.usernameToEmail(username),
          password: password,
          options: { data: { username: username, display_name: username } }
        });

        if (error) {
          setMsg(HM.friendlyAuthError(error), 'err');
          return;
        }
        if (data && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setMsg('That username is already taken.', 'err');
          return;
        }
        if (!data || !data.session) {
          setMsg('Account created, but email confirmation is still ON in Supabase. Turn it OFF in Authentication → Sign In / Providers → Email.', 'err');
          return;
        }

        // নতুন রাইডার আগে স্লাইডে অন্য রাইডারদের বাইক দেখবে; চাইলে পরে প্রোফাইল থেকে নিজের বাইক যোগ করবে
        setMsg('Success! Taking you to the slides…', 'ok');
        location.replace('index.html');
        return;
      }

      const { error } = await sb.auth.signInWithPassword({
        email: HM.usernameToEmail(username),
        password: password
      });

      if (error) {
        setMsg(HM.friendlyAuthError(error), 'err');
        return;
      }

      setMsg('Success! Taking you in…', 'ok');
      location.replace(nextTarget());
    } catch (err) {
      setMsg(HM.friendlyAuthError(err), 'err');
    } finally {
      setBusy(false);
    }
  });

  async function init() {
    // ?mode=signup লিংক থেকে এলে সরাসরি "Sign up" ট্যাব খোলা থাকে
    const initialMode = new URLSearchParams(location.search).get('mode');
    setMode(initialMode === 'signup' ? 'signup' : 'signin');

    if (!sb) {
      setMsg('Supabase is not configured. Add your project URL and anon key in js/config.js.', 'err');
      submitBtn.disabled = true;
      return;
    }

    try {
      const { data, error } = await sb.auth.getSession();
      if (error) setMsg(HM.friendlyAuthError(error), 'err');
      if (data && data.session) {
        setMsg('You’re already signed in. Taking you in…', 'ok');
        location.replace(nextTarget());
        return;
      }
    } catch (err) {
      setMsg(HM.friendlyAuthError(err), 'err');
    }

    // অন্য ট্যাবে লগইন হলে এই পেজও ভিতরে চলে যাবে
    sb.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) location.replace(nextTarget());
    });
  }

  // ব্রাউজারের Back/Forward cache থেকে ফিরে এলে সেশন আবার যাচাই
  window.addEventListener('pageshow', event => {
    if (!event.persisted || !sb) return;
    sb.auth.getSession().then(({ data }) => {
      if (data && data.session) location.replace(nextTarget());
    });
  });

  init();
})();
