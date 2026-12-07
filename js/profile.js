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
    const profileBikeEditor = $('profileBikeEditor');
    const profileDropText = $('profileDropText');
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

    const profileSoften = $('profileSoften');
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
    let editorOpen = false; // "Add your bike photo" চাপলে এডিটর (সার্চসহ) আগেই খোলে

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

      const showEditor = !!(mySlide || pendingFile || editorOpen);
      profileBikeEditor.hidden = !showEditor;
      profileDropText.textContent = mySlide ? 'Replace photo' : 'Choose photo';
      profileBikeEmpty.hidden = showEditor;

      if (window.HMBikeSuggest) window.HMBikeSuggest.refresh();

      setMsg('');
      setBusy(false);
    }

    function slideUrl(rec) {
      return sb.storage.from(SLIDES_BUCKET).getPublicUrl(rec.image_path).data.publicUrl + '?v=' + encodeURIComponent(rec.updated_at || rec.created_at || '');
    }

    function friendlyDbError(err) {
      const m = String((err && err.message) || err || '').toLowerCase();
      if (m.includes('row-level security') || m.includes('permission denied')) {
        return 'Database permission blocked this. Run supabase-setup.sql in the Supabase SQL Editor (see README).';
      }
      if (m.includes('relation') && m.includes('does not exist')) {
        return 'Database tables are missing. Run supabase-setup.sql in the Supabase SQL Editor (see README).';
      }
      if (m.includes('column') && m.includes('does not exist')) {
        return 'A database column is missing. Run supabase-setup.sql in the Supabase SQL Editor (see README).';
      }
      return (err && err.message) || 'Something went wrong.';
    }

    // profiles row: আগে update, না পেলে insert (primary key যাই হোক কাজ করবে)
    async function writeProfile(patch) {
      const upd = await sb.from('profiles').update(patch).eq('user_id', me.id).select();
      if (upd.error) return { error: upd.error };
      if (upd.data && upd.data.length) return { data: upd.data[0] };
      const ins = await sb.from('profiles').insert({ user_id: me.id, ...patch }).select().single();
      if (ins.error) return { error: ins.error };
      return { data: ins.data };
    }

    function readBikeFields() {
      const yearRaw = cleanText(profileBikeYearInput.value, 4);
      return {
        bike: cleanText(profileBikeModelInput.value, 30) || null,
        bike_year: /^\d{4}$/.test(yearRaw) ? yearRaw : (yearRaw ? 'bad' : null),
        bike_engine: cleanText(profileBikeEngineInput.value, 30) || null,
        bike_note: cleanText(profileBikeNoteInput.value, 200) || null
      };
    }

    async function saveProfile() {
      if (!sb || !me) return;
      const name = cleanText(profileDisplayName.value, 30) || usernameFrom(me) || 'Rider';
      const bio = cleanText(profileBio.value, 160) || '';
      const social = readSocialLinks();
      if (social === null) return;

      const bikeFields = mySlide ? readBikeFields() : null;
      if (bikeFields && bikeFields.bike_year === 'bad') {
        setMsg('Year must be 4 digits, like 2023.', 'err');
        return;
      }

      setBusy(true);
      setMsg('Saving…');

      const prof = await writeProfile({ display_name: name, bio, social_links: social });
      if (prof.error) {
        setBusy(false);
        setMsg('Could not save: ' + friendlyDbError(prof.error), 'err');
        return;
      }
      myProfile = prof.data;

      // বাইক থাকলে নাম + বাইকের তথ্যও স্লাইডে সেভ হবে
      if (mySlide) {
        const patch = Object.assign({ name, updated_at: new Date().toISOString() }, bikeFields);
        const sl = await sb.from('slides').update(patch).eq('user_id', me.id).select();
        if (sl.error || !sl.data || !sl.data.length) {
          setBusy(false);
          renderUI();
          setMsg('Profile saved, but the bike details could not be saved: ' + friendlyDbError(sl.error || { message: 'No permission to update slides.' }), 'err');
          return;
        }
        mySlide = sl.data[0];
      }

      renderUI();
      setMsg('Saved! Your slide will show the new details.', 'ok');
      setTimeout(() => setMsg(''), 2500);
    }

    // কোন কিনারা কাটা ছিল তা মেসেজে জানানো
    function softenNote(result) {
      if (!result || !result.edges) return '';
      const names = ['top', 'bottom', 'left', 'right'].filter(k => result.edges[k]);
      if (!names.length) return '';
      return result.softened
        ? ' Cut-off ' + names.join(' and ') + ' edge softened.'
        : ' The ' + names.join(' and ') + ' edge of the photo cuts off part of the bike.';
    }

    // চেকবক্স বদলালে একই কাটআউট থেকে আবার তৈরি (ছবি আবার বাছতে হয় না)
    let refitSeq = 0;
    async function onSoftenToggle() {
      if (!pendingInfo || typeof pendingInfo.refit !== 'function') return;
      const seq = ++refitSeq;
      const current = pendingInfo;
      setBusy(true);
      showProgress('Updating…', null, true);
      try {
        const next = await current.refit(profileSoften.checked);
        if (seq !== refitSeq || pendingInfo !== current) { URL.revokeObjectURL(next.previewUrl); return; }
        if (current.previewUrl) URL.revokeObjectURL(current.previewUrl);
        pendingFile = next.blob;
        pendingInfo = next;
        profilePreview.src = next.previewUrl;
        hideProgress();
        setBusy(false);
        profileUploadBike.disabled = false;
        setMsg('Preview updated.' + softenNote(next), 'ok');
      } catch (err) {
        console.error('Refit failed', err);
        hideProgress();
        setBusy(false);
        profileUploadBike.disabled = !pendingFile;
        setMsg('Could not update the preview. Choose the photo again.', 'err');
      }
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
      profileBikeEditor.hidden = false;
      profileBikeEmpty.hidden = true;
      setMsg('');
      setBusy(true);
      showProgress('Preparing your photo…', null, true);

      const stages = { prepare: 'Preparing your photo…', local: 'Removing background…', ai: 'Removing background…', fit: 'Finishing…' };

      try {
        const result = await window.HMBG.prepareBikePhoto(f, {
          token,
          softenEdges: !profileSoften || profileSoften.checked,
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
        setMsg(how + ' · ' + result.width + ' × ' + result.height + ' px.' + softenNote(result) + ' Looks good.', 'ok');
      } catch (err) {
        if (err && err.code === 'cancelled') { hideProgress(); setBusy(false); setMsg('Cancelled.'); renderUI(); return; }
        console.error('Photo preparation failed', err);
        hideProgress();
        setBusy(false);
        profileFile.value = '';
        renderUI();
        setMsg((err && err.message) || 'That photo could not be prepared. Try another one.', 'err');
      }
    }

    async function removeStorageFiles(keepPath) {
      // এই ইউজারের ফোল্ডারের পুরোনো সব ছবি মুছে ফেলা (নতুনটা বাদে)
      try {
        const list = await sb.storage.from(SLIDES_BUCKET).list(me.id, { limit: 100 });
        if (list.error || !list.data) return;
        const old = list.data.map(f => me.id + '/' + f.name).filter(path => path !== keepPath);
        if (old.length) await sb.storage.from(SLIDES_BUCKET).remove(old);
      } catch (err) { /* storage cleanup is best-effort */ }
    }

    async function uploadBike() {
      if (!sb || !me || !pendingFile || !pendingInfo) return;
      const fields = readBikeFields();
      if (fields.bike_year === 'bad') { setMsg('Year must be 4 digits, like 2023.', 'err'); return; }

      setBusy(true);
      profileUploadBike.disabled = true;
      setMsg('Uploading…');

      // প্রতিবার নতুন ফাইলের নাম: CDN/ব্রাউজার পুরোনো ছবি cache করে রাখলেও নতুনটা সাথে সাথে দেখা যাবে
      const path = me.id + '/bike-' + Date.now() + '.png';
      const up = await sb.storage.from(SLIDES_BUCKET).upload(path, pendingFile, { upsert: false, contentType: 'image/png', cacheControl: '31536000' });
      if (up.error) {
        setBusy(false); profileUploadBike.disabled = false;
        setMsg('Upload failed: ' + friendlyDbError(up.error), 'err');
        return;
      }

      const name = cleanText(myProfile && myProfile.display_name ? myProfile.display_name : '', 30) || usernameFrom(me) || 'Rider';
      const row = Object.assign({
        name,
        image_path: path,
        width: pendingInfo.width,
        height: pendingInfo.height,
        updated_at: new Date().toISOString()
      }, fields);

      // আগে update; কোনো row না থাকলে insert
      let res = await sb.from('slides').update(row).eq('user_id', me.id).select();
      if (!res.error && (!res.data || !res.data.length)) {
        res = await sb.from('slides').insert(Object.assign({ user_id: me.id }, row)).select();
      }
      if (res.error || !res.data || !res.data.length) {
        await sb.storage.from(SLIDES_BUCKET).remove([path]).catch(() => {});
        setBusy(false); profileUploadBike.disabled = false;
        setMsg('Could not save bike: ' + friendlyDbError(res.error || { message: 'No row was saved.' }), 'err');
        return;
      }

      mySlide = res.data[0];
      removeStorageFiles(path);
      if (pendingInfo && pendingInfo.previewUrl) URL.revokeObjectURL(pendingInfo.previewUrl);
      pendingFile = null; pendingInfo = null; profileFile.value = '';
      profilePreview.hidden = true; profilePreviewWrap.hidden = true;
      renderUI();
      setMsg('Bike saved! Open the carousel to see it.', 'ok');
      setTimeout(() => setMsg(''), 3000);
    }

    async function removeBike() {
      if (!sb || !me || !mySlide) return;
      if (!window.confirm('Delete your bike slide? This cannot be undone.')) return;
      setMsg('Removing…');
      setBusy(true);

      const r = await sb.from('slides').delete().eq('user_id', me.id).select();
      if (r.error) { setBusy(false); setMsg('Could not remove: ' + friendlyDbError(r.error), 'err'); return; }
      if (!r.data || !r.data.length) {
        setBusy(false);
        setMsg('Delete was blocked by the database (no permission). Run supabase-setup.sql in Supabase SQL Editor (see README).', 'err');
        return;
      }

      removeStorageFiles(null);
      mySlide = null;
      editorOpen = false;
      pendingFile = null; pendingInfo = null;
      profilePreview.hidden = true; profilePreviewWrap.hidden = true;
      renderUI();
      setMsg('Bike slide deleted.', 'ok');
      setTimeout(() => setMsg(''), 2500);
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
      profileAddBike.addEventListener('click', () => {
        // এডিটর খুলে দেওয়া হয়: ছবি বাছার আগেই বাইক সার্চ করা যায়
        editorOpen = true;
        renderUI();
        const search = document.getElementById('bikeSearchInput');
        if (search) search.focus();
      });
      profileFile.addEventListener('change', onPickFile);
      if (profileSoften) profileSoften.addEventListener('change', onSoftenToggle);
      profileCancel.addEventListener('click', () => {
        if (uploadToken) uploadToken.cancelled = true;
        uploadToken = null;
        profileFile.value = '';
        hideProgress();
        setBusy(false);
        renderUI();
        setMsg('Cancelled.');
      });
      profileRetry.addEventListener('click', () => profileFile.click());
      profileUploadBike.addEventListener('click', uploadBike);
      profileRemoveBike.addEventListener('click', removeBike);
    }

    init().catch(err => { console.error('Profile init failed', err); setMsg('Could not load profile. Refresh and try again.', 'err'); });
  })();
