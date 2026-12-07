  // ===== ছবি থেকে ব্যাকগ্রাউন্ড সরানো, ট্রিম ও সাইটের মাপে ফিট =====
  // সব কাজ ব্রাউজারের ভেতরেই হয়। ছবি কোথাও পাঠানো হয় না, শুধু মডেলটা একবার ডাউনলোড হয়।
  (() => {
    'use strict';

    const MAX_INPUT_BYTES = 25 * 1024 * 1024;
    const MAX_OUTPUT_BYTES = 8 * 1024 * 1024;
    const MAX_EDGE = 2048;
    const TARGET_W = 1780;
    const TARGET_H = 960;
    const MIN_CUTOUT_W = 650;
    const MIN_FIT_W = 600;
    const MAX_UPSCALE = 1.25;
    const REMOVER_URL = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm';

    let removerPromise = null;

    function fail(message, code) {
      const err = new Error(message);
      err.code = code || 'error';
      return err;
    }

    function isHeic(file) {
      const name = String(file.name || '').toLowerCase();
      return /\.(heic|heif)$/.test(name) || file.type === 'image/heic' || file.type === 'image/heif';
    }

    function isSupported(file) {
      return /^image\/(png|jpe?g|webp)$/i.test(file.type || '') || /\.(png|jpe?g|webp)$/i.test(file.name || '');
    }

    function waitForPaint() {
      return new Promise(resolve => setTimeout(resolve, 30));
    }

    // ফাইল থেকে ক্যানভাস: ফোনের EXIF ঘোরানো ঠিক করে, বড় ছবি ছোট করে
    async function fileToCanvas(file) {
      let source = null;
      let cleanup = null;

      if (typeof window.createImageBitmap === 'function') {
        try {
          source = await createImageBitmap(file, { imageOrientation: 'from-image' });
        } catch (err) {
          source = null;
        }
      }

      if (!source) {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        try {
          await img.decode();
        } catch (err) {
          URL.revokeObjectURL(url);
          throw fail('That image could not be opened. Try a JPG or PNG photo.', 'decode');
        }
        source = img;
        cleanup = () => URL.revokeObjectURL(url);
      }

      const w = source.width || source.naturalWidth || 0;
      const h = source.height || source.naturalHeight || 0;
      if (!w || !h) {
        if (cleanup) cleanup();
        throw fail('That image could not be read. Try another photo.', 'decode');
      }

      const scale = Math.min(1, MAX_EDGE / Math.max(w, h));
      const cw = Math.max(1, Math.round(w * scale));
      const ch = Math.max(1, Math.round(h * scale));
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, 0, 0, cw, ch);

      if (source.close) source.close();
      if (cleanup) cleanup();
      return canvas;
    }

    function alphaStats(canvas) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const total = canvas.width * canvas.height;
      let clear = 0;
      let solid = 0;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] < 245) clear++;
        else if (data[i] > 250) solid++;
      }
      return { clearRatio: clear / total, solidRatio: solid / total, data };
    }

    // চারপাশ প্রায় পুরোটাই সাদা হলে দ্রুত লোকাল রিমুভার ব্যবহার করা যায়
    function borderIsPlainWhite(canvas) {
      const w = canvas.width;
      const h = canvas.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const data = ctx.getImageData(0, 0, w, h).data;
      const step = Math.max(1, Math.floor(Math.min(w, h) / 220));
      let count = 0;
      let white = 0;

      const scan = (x, y) => {
        const i = (y * w + x) * 4;
        count++;
        if (data[i] >= 240 && data[i + 1] >= 240 && data[i + 2] >= 240 && data[i + 3] > 200) white++;
      };

      for (let x = 0; x < w; x += step) { scan(x, 0); scan(x, h - 1); }
      for (let y = 0; y < h; y += step) { scan(0, y); scan(w - 1, y); }
      return count > 0 && white / count >= 0.98;
    }

    // সাদা/একরঙা ব্যাকগ্রাউন্ড: কিনারা থেকে ভেতরে ছড়িয়ে যাওয়া সাদা অংশ স্বচ্ছ করা
    function removePlainBackground(canvas) {
      const w = canvas.width;
      const h = canvas.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const img = ctx.getImageData(0, 0, w, h);
      const data = img.data;
      const clearMask = new Uint8Array(w * h);
      const queue = new Uint32Array(w * h);
      let head = 0;
      let tail = 0;

      const isBg = p => data[p * 4] >= 232 && data[p * 4 + 1] >= 232 && data[p * 4 + 2] >= 232;
      const push = p => {
        if (clearMask[p]) return;
        clearMask[p] = 2;
        queue[tail++] = p;
      };

      for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
      for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }

      while (head < tail) {
        const p = queue[head++];
        if (clearMask[p] === 1 || !isBg(p)) continue;
        clearMask[p] = 1;
        data[p * 4 + 3] = 0;
        const x = p % w;
        const y = (p - x) / w;
        if (x > 0) push(p - 1);
        if (x < w - 1) push(p + 1);
        if (y > 0) push(p - w);
        if (y < h - 1) push(p + w);
      }

      // কিনারায় একটু নরম করা, যাতে সাদা দাঁতের মতো কাঁটা না দেখায়
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const p = y * w + x;
          if (clearMask[p] === 1 || data[p * 4 + 3] === 0) continue;
          if (data[p * 4] < 225 || data[p * 4 + 1] < 225 || data[p * 4 + 2] < 225) continue;
          if (clearMask[p - 1] === 1 || clearMask[p + 1] === 1 || clearMask[p - w] === 1 || clearMask[p + w] === 1) {
            data[p * 4 + 3] = Math.min(data[p * 4 + 3], 150);
          }
        }
      }

      ctx.putImageData(img, 0, 0);
    }

    function canvasToBlob(canvas, type, quality) {
      return new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
          if (blob) resolve(blob);
          else reject(fail('The photo could not be prepared. Try another one.', 'encode'));
        }, type, quality);
      });
    }

    async function blobToCanvas(blob) {
      const url = URL.createObjectURL(blob);
      try {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0);
        return canvas;
      } finally {
        URL.revokeObjectURL(url);
      }
    }

    async function loadRemover() {
      if (!removerPromise) {
        removerPromise = import(REMOVER_URL)
          .then(mod => {
            const fn = mod.default || mod.removeBackground;
            if (typeof fn !== 'function') throw new Error('Background remover export missing');
            return fn;
          })
          .catch(err => {
            removerPromise = null;
            console.error('Background remover failed to load', err);
            throw fail('The background remover could not load. Check your internet connection and try again.', 'load');
          });
      }
      return removerPromise;
    }

    async function removeWithAI(canvas, token, onStage, onProgress, model) {
      onStage('ai');
      const removeBackground = await loadRemover();
      if (token.cancelled) throw fail('Cancelled', 'cancelled');

      const blob = await canvasToBlob(canvas, 'image/png');
      if (token.cancelled) throw fail('Cancelled', 'cancelled');

      const progress = new Map();
      const onAssetProgress = (key, current, total) => {
        if (!total) return;
        progress.set(key, { current, total });
        let done = 0;
        let all = 0;
        for (const v of progress.values()) { done += v.current; all += v.total; }
        if (all > 0 && typeof onProgress === 'function') {
          onProgress(Math.max(0, Math.min(99, (done / all) * 100)));
        }
      };

      const base = {
        model: model || 'isnet_fp16',
        output: { format: 'image/png', quality: 0.95 },
        progress: onAssetProgress
      };

      // CPU keeps this reliable on every browser; no COOP/COEP is needed for single-thread WASM.
      const result = await removeBackground(blob, Object.assign({}, base, { device: 'cpu', proxyToWorker: false }));
      if (typeof onProgress === 'function') onProgress(100);
      if (token.cancelled) throw fail('Cancelled', 'cancelled');

      const out = await blobToCanvas(result);
      const stats = alphaStats(out);
      if (stats.clearRatio < 0.005) {
        throw fail('The background could not be removed from this photo. Try a photo where the bike stands out clearly from the background.', 'noalpha');
      }
      if (stats.clearRatio > 0.985) {
        throw fail('Almost nothing was left after removing the background. Try another photo.', 'empty');
      }
      return out;
    }

    // ===== কাটা (cropped) কিনারা চেনা ও নরম করে মিলিয়ে দেওয়া =====
    // মূল ছবিতে বাইকের কোনো অংশ (যেমন চাকা) ফ্রেমের বাইরে কাটা থাকলে সেই কিনারায় সোজা কাটা দাগ থেকে যায়।
    // নতুন অংশ আঁকা সম্ভব নয়, তাই ওই কিনারায় ছবিটা ধীরে ধীরে স্বচ্ছ করে দেওয়া হয়; সাইটের মাটির ছায়া তখন স্বাভাবিক দেখায়।
    // এই দুটি ফাংশন শুধু পিক্সেল ডেটা নিয়ে কাজ করে (RGBA, Uint8ClampedArray)।
    function cutoutBounds(data, w, h) {
      let minX = w;
      let minY = h;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] > 12) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      return maxX < 0 ? null : { minX, minY, maxX, maxY };
    }

    // কোন কিনারায় বাইক ছবির প্রান্ত ছুঁয়ে কাটা পড়েছে: { top, bottom, left, right }
    function detectCroppedEdges(data, w, h, bounds) {
      const b = bounds || cutoutBounds(data, w, h);
      const none = { top: false, bottom: false, left: false, right: false };
      if (!b) return none;

      const band = Math.max(2, Math.round(Math.min(w, h) * 0.004));
      const bw = b.maxX - b.minX + 1;
      const bh = b.maxY - b.minY + 1;

      // সারি/কলাম ধরে দেখা: প্রান্তের কাছাকাছি কতটা অংশ প্রায় অস্বচ্ছ, আর সবচেয়ে লম্বা টানা অংশ কত
      function scan(length, from, hit) {
        let total = 0;
        let run = 0;
        let longest = 0;
        for (let i = from; i < from + length; i++) {
          if (hit(i)) { total++; run++; if (run > longest) longest = run; } else run = 0;
        }
        return { total, longest };
      }
      const opaqueAt = (x, y) => data[(y * w + x) * 4 + 3] > 140;
      const enough = (r, size) => r.total >= Math.max(16, size * 0.04) && r.longest >= Math.max(10, size * 0.02);

      const edges = { top: false, bottom: false, left: false, right: false };

      if (b.maxY >= h - band) {
        edges.bottom = enough(scan(bw, b.minX, x => {
          for (let y = h - band; y < h; y++) if (opaqueAt(x, y)) return true;
          return false;
        }), bw);
      }
      if (b.minY <= band - 1) {
        edges.top = enough(scan(bw, b.minX, x => {
          for (let y = 0; y < band; y++) if (opaqueAt(x, y)) return true;
          return false;
        }), bw);
      }
      if (b.minX <= band - 1) {
        edges.left = enough(scan(bh, b.minY, y => {
          for (let x = 0; x < band; x++) if (opaqueAt(x, y)) return true;
          return false;
        }), bh);
      }
      if (b.maxX >= w - band) {
        edges.right = enough(scan(bh, b.minY, y => {
          for (let x = w - band; x < w; x++) if (opaqueAt(x, y)) return true;
          return false;
        }), bh);
      }
      return edges;
    }

    function smoothstep(t) {
      const c = t < 0 ? 0 : (t > 1 ? 1 : t);
      return c * c * (3 - 2 * c);
    }

    // চিহ্নিত কিনারাগুলোর কাছে alpha ধীরে ধীরে ০ এ নামানো (শুধু alpha বদলায়, রং নয়)
    function applyEdgeFade(data, w, h, edges) {
      if (!edges || !(edges.top || edges.bottom || edges.left || edges.right)) return false;
      const bandV = Math.max(18, Math.min(140, Math.round(h * 0.08)));
      const bandH = Math.max(18, Math.min(120, Math.round(w * 0.05)));

      for (let y = 0; y < h; y++) {
        let fy = 1;
        if (edges.bottom && h - 1 - y < bandV) fy = Math.min(fy, smoothstep((h - 1 - y + 0.5) / bandV));
        if (edges.top && y < bandV) fy = Math.min(fy, smoothstep((y + 0.5) / bandV));
        for (let x = 0; x < w; x++) {
          let f = fy;
          if (edges.right && w - 1 - x < bandH) f = Math.min(f, smoothstep((w - 1 - x + 0.5) / bandH));
          if (edges.left && x < bandH) f = Math.min(f, smoothstep((x + 0.5) / bandH));
          if (f < 1) {
            const i = (y * w + x) * 4 + 3;
            data[i] = Math.round(data[i] * f);
          }
        }
      }
      return true;
    }

    // স্বচ্ছ অংশের চারপাশ কেটে, সাইটের ১৭৮০ × ৯৬০ বাক্সে বসানো (মাটির ছায়া সাইটের ক্যারোসেলই আঁকে)
    // soften = true হলে কাটা কিনারা নরম করা হয়
    function fitCutout(source, soften) {
      const w = source.width;
      const h = source.height;
      const ctx = source.getContext('2d', { willReadFrequently: true });
      const data = ctx.getImageData(0, 0, w, h).data;
      const bounds = cutoutBounds(data, w, h);
      if (!bounds) return null;
      const { minX, minY, maxX, maxY } = bounds;

      const cropW = maxX - minX + 1;
      const cropH = maxY - minY + 1;
      if (cropW < MIN_CUTOUT_W) {
        throw fail('The bike in this photo is only ' + cropW + ' px wide. Use a closer photo or a higher-resolution one.', 'small');
      }

      const edges = detectCroppedEdges(data, w, h, bounds);

      const padX = Math.max(2, Math.round(cropW * 0.01));
      const padY = Math.max(2, Math.round(cropH * 0.01));
      const sx = Math.max(0, minX - padX);
      const sy = Math.max(0, minY - padY);
      const ex = Math.min(w, maxX + 1 + padX);
      const ey = Math.min(h, maxY + 1 + padY);
      const sw = ex - sx;
      const sh = ey - sy;

      const scale = Math.min(MAX_UPSCALE, TARGET_W / sw, TARGET_H / sh);
      const dw = Math.max(1, Math.round(sw * scale));
      const dh = Math.max(1, Math.round(sh * scale));
      if (dw < MIN_FIT_W) {
        throw fail('This photo is too tall or narrow for the slide. Use a photo where the whole bike fits comfortably in the frame.', 'aspect');
      }

      const out = document.createElement('canvas');
      out.width = dw;
      out.height = dh;
      const octx = out.getContext('2d', { willReadFrequently: true });
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = 'high';
      octx.drawImage(source, sx, sy, sw, sh, 0, 0, dw, dh);

      let softened = false;
      if (soften) {
        const img = octx.getImageData(0, 0, dw, dh);
        softened = applyEdgeFade(img.data, dw, dh, edges);
        if (softened) octx.putImageData(img, 0, 0);
      }
      return { canvas: out, width: dw, height: dh, edges, softened };
    }

    async function exportUnderLimit(fitted) {
      let canvas = fitted.canvas;
      let width = fitted.width;
      let height = fitted.height;
      let blob = await canvasToBlob(canvas, 'image/png');

      for (let i = 0; i < 3 && blob.size > MAX_OUTPUT_BYTES; i++) {
        const next = document.createElement('canvas');
        next.width = Math.max(1, Math.round(width * 0.8));
        next.height = Math.max(1, Math.round(height * 0.8));
        const ctx = next.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(canvas, 0, 0, next.width, next.height);
        canvas = next;
        width = next.width;
        height = next.height;
        blob = await canvasToBlob(canvas, 'image/png');
      }

      if (blob.size > MAX_OUTPUT_BYTES) {
        throw fail('The finished image is still too large. Try a simpler photo.', 'large');
      }
      return { blob, width, height, canvas };
    }

    async function prepareBikePhoto(file, options) {
      const opts = options || {};
      const token = opts.token || { cancelled: false };
      const onStage = typeof opts.onStage === 'function' ? opts.onStage : () => {};
      const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : () => {};

      if (!file) throw fail('Choose a photo first.', 'nofile');
      if (isHeic(file)) {
        throw fail('iPhone HEIC photos are not supported here. Use JPG or PNG (iPhone: Settings → Camera → Formats → Most Compatible), or export the photo as JPG.', 'heic');
      }
      if (!isSupported(file)) throw fail('Choose a JPG, PNG or WebP photo.', 'type');
      if (file.size > MAX_INPUT_BYTES) throw fail('That file is too large. The maximum is 25 MB.', 'large');

      onStage('prepare');
      const canvas = await fileToCanvas(file);
      if (token.cancelled) throw fail('Cancelled', 'cancelled');

      let cutout = canvas;
      let engine = 'original';

      if (alphaStats(canvas).clearRatio > 0.05) {
        engine = 'transparent';
      } else if (borderIsPlainWhite(canvas)) {
        onStage('local');
        await waitForPaint();
        removePlainBackground(canvas);
        engine = 'local';
      } else {
        const model = opts.model === 'isnet' || opts.model === 'isnet_quint8' ? opts.model : 'isnet_fp16';
        cutout = await removeWithAI(canvas, token, onStage, onProgress, model);
        engine = 'ai';
      }

      if (token.cancelled) throw fail('Cancelled', 'cancelled');
      onStage('fit');
      await waitForPaint();

      // soften: কাটা কিনারা নরম করা (ডিফল্ট চালু)। refit(soften) একই কাটআউট থেকে আবার তৈরি করে
      async function build(soften) {
        const fitted = fitCutout(cutout, soften);
        if (!fitted) throw fail('Nothing was left after removing the background. Try another photo.', 'empty');

        const exported = await exportUnderLimit(fitted);
        const previewUrl = URL.createObjectURL(exported.blob);

        const img = new Image();
        img.decoding = 'async';
        img.src = previewUrl;
        try {
          await img.decode();
        } catch (err) {
          // প্রিভিউ তবুও কাজ করবে; আপলোডের সময় আবার চেষ্টা হবে
        }

        return {
          blob: exported.blob,
          width: exported.width,
          height: exported.height,
          previewUrl,
          img,
          engine,
          edges: fitted.edges,
          softened: fitted.softened,
          refit: build
        };
      }

      return build(opts.softenEdges !== false);
    }

    window.HMBG = {
      prepareBikePhoto,
      isSupported,
      // পরীক্ষা ও পুনর্ব্যবহারের জন্য: শুধু পিক্সেল ডেটা নিয়ে কাজ করে
      detectCroppedEdges,
      applyEdgeFade
    };
  })();
