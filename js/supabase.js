  // ===== Shared Supabase client =====
  // index.html, profile.html and login.html সবাই একই ক্লায়েন্ট ব্যবহার করে,
  // তাই সেশন এক জায়গায় থাকে এবং auth event একবারই শোনা যায়।
  (() => {
    'use strict';

    const HM = window.HM || {};
    const url = HM.SUPABASE_URL || '';
    const key = HM.SUPABASE_ANON_KEY || '';

    if (!window.supabase || !/^https?:\/\//.test(url) || key.length < 30) {
      window.HMSB = null;
      return;
    }

    window.HMSB = window.supabase.createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false
      }
    });
  })();
