  // =====profile page: নাম, বায়ো, সোশ্যাল লিংক ও একটি বাইক সম্পাদনা=====
  (() => {
    'use strict';

    const HM = window.HM || {};
    const sb = window.HMSB || null;
    const SLIDES_BUCKET = 'bike-slides';

    const $ = id => document.getElementById(id);

    const profileMain = $('profileMain');
    const profileInitial = $('profileInitial');
    const profileName = $('profileName');
    const profileUsername = $('profileUsername');
    const profileWelcome = $('profileWelcome');
    const profileDisplayName = $('profileDisplayName');
    const profileBio = $('profileBio');
    const socialInputs = $('socialInputs');
    const profileAddLink = $('profileAddLink');
    const profileMsg = $('profileMsg');
    const profileSave = $('profileSave');
    const profileSignOut = $('profileSignOut');

    const profileBikeEmpty = $('profileBikeEmpty');
    const profileBikeFilled = $('profileBikeFilled');
    const profileAddBike = $('profileAddBike');
    const profileRemoveBike = $('profileRemoveBike');
    const profileBikeImg = $('profileBikeImg');
    const profileBikeModel = $('profileBikeModel');
    const profileBikeDetail = $('profileBikeDetail');
    const profileBikeSocials = $('profileBikeSocials');

    const profileBikeModelInput = $('profileBikeModelInput');
    const profileBikeYearInput = $('profileBikeYearInput');
    const profileBikeEngineInput = $('profileBikeEngineInput');
    const profileBikeNoteInput = $('profileBikeNoteInput');

    const profileDrop = $('profileDrop');
    const profileFile = $('profileFile');
    const profileProgress = $('profileProgress');
    const profileBar = $('profileBar');
    const profileStage = $('profileStage');
    const profileCancel = $('profileCancel');
    const profilePreviewWrap = $('profilePreviewWrap');
    const profilePreview = $('profilePreview');
    const profileRetry = $('profileRetry');
    const profileUploadBike = $('profileUploadBike');

    let me = null;
    let myProfile = null;
    let mySlide = null;
    let pendingFile = null;
    let pendingInfo = null;
    let uploadToken = null;

    function setMsg(text, kind) {
      profileMsg.textContent = text || '';
      profileMsg.className = 'profileMsg' + (kind ? ' ' + kind : '');
    }

    function usernameFrom(sessionUser) {
      if (!sessionUser) return '';
      const m = sessionUser.user_metadata || {};
      const raw = m.username || m.display_name || (sessionUser.email || '').split('@')[0] || '';
      return HM.normalizeUsername ? HM.normalizeUsername(raw) : String(raw).toLowerCase();
    }

    function socialLinkRows(links) {
      const out = [];
      const arr = Array.isArray(links) ? links : [];
      arr.forEach(url => out.push({ url, id: '' }));
      out.push({ url: '', id: '' }); // always one empty row for adding
      return out;
    }

    function renderSocialInputs() {
      const links = (myProfile && myProfile.social_links) || [];
      const rows = socialLinkRows(links);
      const max = 6;
      socialInputs.innerHTML = '';
      rows.forEach(row => {
        const wrapper = document.createElement('div');
        wrapper.className = 'socialInputRow';
        const input = document.createElement('input');
        input.type = 'text';
        input.inputmode = 'url';
        input.autocomplete = 'url';
        input.placeholder = 'instagram.com/yourname';
        input.value = row.url;
        input.dataset.id = row.id;
        input.maxLength = 200;
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'socialLinkRemove';
        remove.title = 'Remove link';
        remove.textContent = '×';
        remove.hidden = row.url === '' || rows.length > max;
        remove.addEventListener('click', () => {
          wrapper.remove();
          refreshAddButton();
        });
        input.addEventListener('input', () => {
          input.value = input.value.trim();
          remove.hidden = input.value === '' || rows.length > max;
        });
        wrapper.appendChild(input);
        wrapper.appendChild(remove);
        socialInputs.appendChild(wrapper);
      });
      refreshAddButton();
    }

    function refreshAddButton() {
      const inputs = socialInputs.querySelectorAll('input');
      const filled = Array.from(inputs).some(i => i.value.trim());
      const count = inputs.length;
      profileAddLink.hidden = count >= 6 || !filled;
    }

    function readSocialLinks() {
      const inputs = socialInputs.querySelectorAll('input');
      const links = [];
      inputs.forEach(input => {
        const url = String(input.value || '').trim();
        if (!url) return;
        links.push(url);
      });
      const validated = window.HMSocial ? window.HMSocial.normalizeLinks(links) : links;
      if (validated.length !== links.filter(Boolean).length) {
        setMsg('Enter full social links, like instagram.com/yourname.', 'err');
        return null;
      }
      return validated.length ? validated : [];
    }

    function setBusy(busy) {
      profileSave.disabled = busy;
      profileUploadBike.disabled = busy || !pendingFile;
      profileAddBike.disabled = busy;
      profileRemoveBike.disabled = busy;
      profileFile.disabled = busy;
      profileAddLink.disabled = busy;
    }

    function showProgress(label, pct, indeterminate) {
      profileProgress.hidden = false;
      profileStage.textContent = label;
      if (indeterminate || typeof pct !== 'number') {
        profileBar.classList.add('isIndeterminate');
        profileBar.style.width = '';
      } else {
        profileBar.classList.remove('isIndeterminate');
        profileBar.style.width = Math.max(0, Math.min(100, pct)) + '%';
      }
    }

    function hideProgress() {
      profileProgress.hidden = true;
      profileBar.classList.remove('isIndeterminate');
      profileBar.style.width = '0%';
    }

    async function loadData() {
      if (!sb || !me) return;
      setMsg('Loading your profile…');

      const { data: prof, error: profError } = await sb
        .from('profiles')
        .select('*')
        .eq('user_id', me.id)
        .maybeSingle();

      if (profError && profError.code !== 'PGRST116') {
        setMsg('Could not load profile: ' + (profError && profError.message), 'err');
        return;
      }

      if (!prof) {
        const { data: inserted, error: insError } = await sb
          .from('profiles')
          .insert({ user_id: me.id, display_name: '', bio: '', social_links: [] })
          .select()
          .single();
        if (insError) {
          setMsg('Could not create profile: ' + (insError && insError.message), 'err');
          return;
        }
        myProfile = inserted;
      } else {
        myProfile = prof;
      }

      const { data: slide, error: slideError } = await sb
        .from('slides')
        .select('*')
        .eq('user_id', me.id)
        .maybeSingle();

      if (slideError && slideError.code !== 'PGRST116') {
        setMsg('Could not load bike: ' + (slideError && slideError.message), 'err');
        return;
      }
      mySlide = slide || null;

      renderUI();
    }

    function initialsOf(name) {
      const n = String(name || '').trim();
      return n ? n[0].toUpperCase() : '?';
    }

    function renderUI() {
      if (!me || !myProfile) return;

      const username = usernameFrom(me) || 'rider';
      const displayName = cleanText(myProfile.display_name, 30) || username || 'Rider';

      profileInitial.textContent = initialsOf(displayName);
      profileName.textContent = displayName;
      profileUsername.textContent = '@' + username;
      profileDisplayName.value = displayName;
      profileBio.value = myProfile.bio || '';

      renderSocialInputs();

      if (mySlide) {
        profileBikeEmpty.hidden = true;
        profileBikeFilled.hidden = false;
        profileBikeModel.textContent = mySlide.bike || 'Bike';
        const parts = [];
        if (mySlide.bike_year) parts.push(String(mySlide.bike_year));
        if (mySlide.bike_engine) parts.push(mySlide.bike_engine);
        const res = (mySlide.width && mySlide.height) ? mySlide.width + ' × ' + mySlide.height + ' px' : '';
        parts.push(res ? res : 'PNG');
        profileBikeDetail.textContent = parts.join(' · ') || '—';

        const links = (myProfile && Array.isArray(myProfile.social_links)) ? myProfile.social_links : [];
        const metas = window.HMSocial ? window.HMSocial.linksInfo(links) : [];
        if (metas.length) {
          profileBikeSocials.innerHTML = metas.map(m => '<span style="display:inline-flex;align-items:center;gap:4px;font-size:12px;color:#6a6f78">' + m.name + ' <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="' + m.path + '"/></svg></span>').join(' ');
        } else {
          profileBikeSocials.textContent = '';
        }

        const url = slideUrl(mySlide);
        profileBikeImg.src = url;
        profileBikeImg.hidden = false;

        profileBikeModelInput.value = mySlide.bike || '';
        profileBikeYearInput.value = mySlide.bike_year ? String(mySlide.bike_year) : '';
        profileBikeEngineInput.value = mySlide.bike_engine || '';
        profileBikeNoteInput.value = mySlide.bike_note || '';
      } else {
        profileBikeEmpty.hidden = false;
        profileBikeFilled.hidden = true;
        profileBikeImg.hidden = true;
      }

      setMsg('');
      setBusy(false);
    }

    function slideUrl(rec) {
      return sb.storage.from(SLIDES_BUCKET).getPublicUrl(rec.image_path).data.publicUrl + '?v=' + encodeURIComponent(rec.updated_at || rec.created_at || '');
    }

    async function saveProfile() {
      if (!sb || !me) return;
      const name = cleanText(profileDisplayName.value, 30) || usernameFrom(me) || 'Rider';
      const bio = cleanText(profileBio.value, 160) || '';
      const social = readSocialLinks();
      if (social === null) return;

      profileSave.disabled = true;
      setMsg('Saving…');

      const { res: profRes } = await upsertProfile({ display_name: name, bio, social_links: social });
      profileSave.disabled = false;

      if (profRes.error) {
        setMsg('Could not save: ' + profRes.error.message, 'err');
        return;
      }

      myProfile = profRes.data || myProfile;
      myProfile.display_name = name;
      myProfile.bio = bio;
      myProfile.social_links = social;
      renderUI();
      setMsg('Profile saved.', 'ok');
      setTimeout(() => setMsg(''), 2000);
    }

    async function upsertProfile(patch) {
      let res = await sb.from('profiles').upsert({ user_id: me.id, ...patch }).select().single();
      return { res };
    }

    async function onPickFile() {
      if (pendingInfo && pendingInfo.previewUrl) URL.revokeObjectURL(pendingInfo.previewUrl);
      if (uploadToken) uploadToken.cancelled = true;
      pendingFile = null; pendingInfo = null;
      profileUploadBike.disabled = true;
      profilePreview.hidden = true; profilePreviewWrap.hidden = true;
      const f = profileFile.files && profileFile.files[0];
      if (!f) { setMsg(''); hideProgress(); setBusy(false); return; }
      if (!window.HMBG || typeof window.HMBG.prepareBikePhoto !== 'function') {
        setMsg('The background remover is not available. Reload the page and try again.', 'err');
        profileFile.value = '';
        return;
      }

      const token = { cancelled: false };
      uploadToken = token;
      setMsg('');
      setBusy(true);
      showProgress('Preparing your photo…', null, true);

      const stages = { prepare: 'Preparing your photo…', local: 'Removing background…', ai: 'Removing background…', fit: 'Finishing…' };

      try {
        const result = await window.HMBG.prepareBikePhoto(f, {
          token,
          onStage: stage => { if (token.cancelled) return; showProgress(stages[stage] || 'Working…', null, true); },
          onProgress: pct => {
            if (token.cancelled) return;
            if (pct >= 100) showProgress('Removing background…', null, true);
            else showProgress('Downloading the one-time model (~80 MB)… ' + Math.round(pct) + '%', pct, false);
          }
        });

        if (token.cancelled) { URL.revokeObjectURL(result.previewUrl); return; }
        pendingFile = result.blob;
        pendingInfo = result;
        profileFile.value = '';
        profilePreview.src = result.previewUrl;
        profilePreview.hidden = false;
        profilePreviewWrap.hidden = false;
        hideProgress();
        setBusy(false);
        profileUploadBike.disabled = false;
        const how = result.engine === 'transparent' ? 'Already transparent' : 'Background removed';
        setMsg(how + ' · ' + result.width + ' × ' + result.height + ' px. Looks good.', 'ok');
      } catch (err) {
        if (err && err.code === 'cancelled') { hideProgress(); setBusy(false); setMsg('Cancelled.'); return; }
        console.error('Photo preparation failed', err);
        hideProgress();
        setBusy(false);
        profileFile.value = '';
        setMsg((err && err.message) || 'That photo could not be prepared. Try another one.', 'err');
      }
    }

    async function uploadBike() {
      if (!sb || !me || !pendingFile || !pendingInfo) return;
      profileUploadBike.disabled = true;
      setMsg('Uploading…');

      const path = me.id + '/bike.png';
      const up = await sb.storage.from(SLIDES_BUCKET).upload(path, pendingFile, { upsert: true, contentType: 'image/png', cacheControl: '3600' });
      if (up.error) { setMsg('Upload failed: ' + up.error.message, 'err'); profileUploadBike.disabled = false; return; }

      const row = {
        user_id: me.id,
        name: cleanText(myProfile && myProfile.display_name ? myProfile.display_name : '', 30) || usernameFrom(me) || 'Rider',
        bike: cleanText(profileBikeModelInput.value, 30) || null,
        bike_year: cleanText(profileBikeYearInput.value, 4) || null,
        bike_engine: cleanText(profileBikeEngineInput.value, 30) || null,
        bike_note: cleanText(profileBikeNoteInput.value, 200) || null,
        image_path: path,
        width: pendingInfo.width,
        height: pendingInfo.height,
        updated_at: new Date().toISOString()
      };

      let res;
      if (mySlide) {
        const r = await sb.from('slides').update(row).eq('user_id', me.id).select().single();
        res = r;
      } else {
        const r = await sb.from('slides').insert(row).select().single();
        res = r;
      }

      if (res.error) { setMsg('Could not save bike: ' + res.error.message, 'err'); profileUploadBike.disabled = false; return; }
      mySlide = res.data;
      pendingFile = null; profileFile.value = '';
      profilePreview.hidden = true; profilePreviewWrap.hidden = true;
      setMsg('');
      renderUI();
      setMsg('Bike photo saved.', 'ok');
      setTimeout(() => setMsg(''), 2000);
    }

    async function removeBike() {
      if (!sb || !me || !mySlide) return;
      setMsg('Removing…');
      setBusy(true);
      try {
        await sb.storage.from(SLIDES_BUCKET).remove([mySlide.image_path]);
      } catch (err) { /* storage may already be gone */ }
      const r = await sb.from('slides').delete().eq('user_id', me.id);
      setBusy(false);
      if (r.error) { setMsg('Could not remove: ' + r.error.message, 'err'); return; }
      mySlide = null;
      renderUI();
      setMsg('Bike removed.', 'ok');
      setTimeout(() => setMsg(''), 2000);
    }

    function cleanText(t, n) { return String(t || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }

    async function init() {
      const gateReady = window.HMGateReady;
      const session = window.HMGateSession || null;

      if (gateReady && typeof gateReady.then === 'function') {
        await gateReady;
      }

      const sbNow = window.HMSB || null;
      if (!sbNow) {
        setMsg('Supabase is not configured. Add your project URL and anon key in js/config.js.', 'err');
        return;
      }

      const { data, error } = await sbNow.auth.getSession();
      if (error || !data || !data.session) {
        const next = HM.safeNext ? HM.safeNext('profile.html') : 'profile.html';
        location.replace('login.html?next=' + encodeURIComponent(next));
        return;
      }

      me = data.session.user;
      if (profileMain) profileMain.hidden = false;

      // নতুন সাইন-আপের পর একবার স্বাগত বার্তা
      if (profileWelcome && new URLSearchParams(location.search).get('welcome') === '1') {
        profileWelcome.hidden = false;
        try { history.replaceState(null, '', location.pathname); } catch (err) { /* ignore */ }
      }

      loadData();

      profileAddLink.addEventListener('click', () => {
        const inputs = socialInputs.querySelectorAll('input');
        if (inputs.length >= 6) return;
        const wrapper = document.createElement('div');
        wrapper.className = 'socialInputRow';
        const input = document.createElement('input');
        input.type = 'text';
        input.inputmode = 'url';
        input.autocomplete = 'url';
        input.placeholder = 'instagram.com/yourname';
        input.maxLength = 200;
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'socialLinkRemove';
        remove.title = 'Remove link';
        remove.textContent = '×';
        remove.addEventListener('click', () => { wrapper.remove(); refreshAddButton(); });
        input.addEventListener('input', () => {
          input.value = input.value.trim();
          remove.hidden = input.value === '' || inputs.length > 6;
        });
        wrapper.appendChild(input);
        wrapper.appendChild(remove);
        socialInputs.appendChild(wrapper);
        refreshAddButton();
      });

      profileSave.addEventListener('click', saveProfile);
      profileSignOut.addEventListener('click', async () => {
        if (sb) await sb.auth.signOut();
      });
      profileAddBike.addEventListener('click', () => profileFile.click());
      profileFile.addEventListener('change', onPickFile);
      profileCancel.addEventListener('click', () => {
        if (uploadToken) uploadToken.cancelled = true;
        uploadToken = null;
        profileFile.value = '';
        hideProgress();
        setBusy(false);
        setMsg('Cancelled.');
      });
      profileRetry.addEventListener('click', () => profileFile.click());
      profileUploadBike.addEventListener('click', uploadBike);
      profileRemoveBike.addEventListener('click', removeBike);
    }

    init().catch(err => { console.error('Profile init failed', err); setMsg('Could not load profile. Refresh and try again.', 'err'); });
  })();
