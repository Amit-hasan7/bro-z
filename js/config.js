/*
  Shared configuration + small helpers used by both index.html and login.html.

  The Supabase "anon" key is designed to be public: it is safe to ship in the
  browser as long as Row Level Security is enabled on every table and bucket.
  NEVER put the "service_role" key in any file here.
*/
(function () {
  'use strict';

  const SUPABASE_URL = 'https://pjvmcspwnpmdtjmpypyf.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBqdm1jc3B3bnBtZHRqbXB5cHlmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1MjMwMzIsImV4cCI6MjExMjA5OTAzMn0.zGeav-07WJp4CmYP5gRTFnk5cTQCFVDqzf75dGYg4J4';

  // Supabase Auth needs an email, but users only type a username.
  // We build a synthetic address that is never emailed to anyone.
  const EMAIL_DOMAIN = 'halvenmotos.local';
  const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
  const RESERVED = new Set([
    'admin', 'administrator', 'root', 'support', 'system',
    'moderator', 'owner', 'help', 'halvenmotos', 'official'
  ]);

  function normalizeUsername(value) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/^@+/, '');
  }

  function usernameToEmail(username) {
    return normalizeUsername(username) + '@' + EMAIL_DOMAIN;
  }

  function validUsername(username) {
    return USERNAME_RE.test(username) && !RESERVED.has(username);
  }

  // Auth pages সুরক্ষিত রাখতে শুধু এই দুটি গন্তব্য অনুমোদিত
  function safeNext(raw) {
    const value = String(raw || '').trim().toLowerCase();
    if (value === 'profile.html' || value === 'profile') return 'profile.html';
    return 'index.html';
  }

  function usernameOf(user) {
    const meta = (user && user.user_metadata) || {};
    const raw = meta.username || meta.display_name || ((user && user.email) || '').split('@')[0] || '';
    return normalizeUsername(raw);
  }

  // Turn Supabase's raw auth errors into messages normal users understand.
  function friendlyAuthError(error) {
    const raw = (error && error.message) ? error.message : String(error || '');
    const msg = raw.toLowerCase();

    if (msg.includes('invalid login credentials')) return 'Wrong username or password.';
    if (msg.includes('already registered') || msg.includes('user already exists')) return 'That username is already taken.';
    if (msg.includes('email not confirmed')) return 'Email confirmation is still ON in Supabase. Turn it OFF in Authentication → Sign In / Providers → Email.';
    if (msg.includes('password') && (msg.includes('too short') || msg.includes('least') || msg.includes('6 characters'))) return 'Password is too short. Use at least 8 characters.';
    if (msg.includes('rate limit') || msg.includes('too many')) return 'Too many attempts. Please wait a minute and try again.';
    if (msg.includes('invalid email') || msg.includes('email address') || msg.includes('email is invalid')) return 'That username cannot be used. Use 3–20 letters, numbers or underscores.';
    if (msg.includes('signups not allowed') || msg.includes('signup is disabled')) return 'Sign-ups are disabled in Supabase. Enable them in Authentication → Settings.';
    if (msg.includes('failed to fetch') || msg.includes('network')) return 'Could not reach the server. Check your internet connection and try again.';

    return raw || 'Something went wrong. Please try again.';
  }

  window.HM = {
    SUPABASE_URL: SUPABASE_URL,
    SUPABASE_ANON_KEY: SUPABASE_ANON_KEY,
    EMAIL_DOMAIN: EMAIL_DOMAIN,
    normalizeUsername: normalizeUsername,
    usernameToEmail: usernameToEmail,
    validUsername: validUsername,
    usernameOf: usernameOf,
    safeNext: safeNext,
    friendlyAuthError: friendlyAuthError
  };
})();
