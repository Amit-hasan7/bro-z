(() => {
  'use strict';

  const HM = window.HM || {};
  const $ = id => document.getElementById(id);

  const authForm = $('authForm');
  const authTabs = $('authTabs');
  const authNote = $('authNote');
  const authDone = $('authDone');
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
  const signedName = $('signedName');
  const signedOutBtn = $('signedOut');

  const sb = (window.supabase && HM.SUPABASE_URL && HM.SUPABASE_ANON_KEY)
    ? window.supabase.createClient(HM.SUPABASE_URL, HM.SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false
        }
      })
    : null;

  let mode = 'signin';
  let busy = false;

  function setMsg(text, kind) {
    msgEl.textContent = text || '';
    msgEl.className = 'authMsg' + (kind ? ' ' + kind : '');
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

  function usernameOf(user) {
    const meta = (user && user.user_metadata) || {};
    return HM.normalizeUsername(meta.username || meta.display_name || ((user && user.email) || '').split('@')[0]);
  }

  function showSignedIn(user) {
    const name = usernameOf(user);
    signedName.textContent = name ? '@' + name : 'your account';
    authForm.hidden = true;
    authTabs.hidden = true;
    authNote.hidden = true;
    authDone.hidden = false;
    authTitle.textContent = 'You’re signed in';
    authSub.textContent = 'Your session is saved on this device.';
    setMsg('');
  }

  function showSignedOut() {
    authDone.hidden = true;
    authForm.hidden = false;
    authTabs.hidden = false;
    authNote.hidden = false;
    setMode('signin');
    usernameInput.focus();
  }

  tabSignIn.addEventListener('click', () => setMode('signin'));
  tabSignUp.addEventListener('click', () => setMode('signup'));

  eyeBtn.addEventListener('click', () => {
    const show = passwordInput.type === 'password';
    passwordInput.type = show ? 'text' : 'password';
    confirmInput.type = show ? 'text' : 'password';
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
      } else {
        const { error } = await sb.auth.signInWithPassword({
          email: HM.usernameToEmail(username),
          password: password
        });

        if (error) {
          setMsg(HM.friendlyAuthError(error), 'err');
          return;
        }
      }

      setMsg('Success! Taking you to your account…', 'ok');
      const next = HM.safeNext(new URLSearchParams(location.search).get('next'));
      location.replace(next + '?welcome=1');
    } catch (err) {
      setMsg(HM.friendlyAuthError(err), 'err');
    } finally {
      setBusy(false);
    }
  });

  signedOutBtn.addEventListener('click', async () => {
    if (!sb) return;
    signedOutBtn.disabled = true;
    try {
      await sb.auth.signOut();
    } finally {
      signedOutBtn.disabled = false;
      showSignedOut();
      setMsg('Signed out.', 'ok');
    }
  });

  async function init() {
    if (!sb) {
      setMsg('Supabase is not configured. Add your project URL and anon key in js/config.js.', 'err');
      submitBtn.disabled = true;
      return;
    }

    try {
      const { data, error } = await sb.auth.getSession();
      if (error) setMsg(HM.friendlyAuthError(error), 'err');
      if (data && data.session) {
        const next = HM.safeNext(new URLSearchParams(location.search).get('next'));
        setMsg('You’re already signed in. Going to your account…', 'ok');
        location.replace(next + '?welcome=1');
        return;
      }
    } catch (err) {
      setMsg(HM.friendlyAuthError(err), 'err');
    }

    sb.auth.onAuthStateChange((event, session) => {
      if (session) showSignedIn(session.user);
      else if (event === 'SIGNED_OUT') showSignedOut();
    });
  }

  init();
})();
