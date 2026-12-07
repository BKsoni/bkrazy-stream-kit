/* ==========================================================================
   BKRazy Stream Kit — music discovery (Jamendo, Creative Commons)
   Shared by control.html (browse + pick) and the music engine (auto "surprise" at the Starting scene).
   Needs a free Jamendo client ID, stored in this browser only (localStorage 'bk-jamendo-id').
   ========================================================================== */
(function () {
  'use strict';
  const SORTS = [['popularity_week', '🔥 Trending this week'], ['popularity_month', 'Trending this month'], ['releasedate_desc', '🆕 New releases'], ['listens_week', 'Most played']];
  const CATS = [['', 'Any'], ['electronic', 'Electronic'], ['edm', 'EDM'], ['house', 'House'], ['dubstep', 'Dubstep'], ['drumnbass', 'Drum & Bass'], ['trap', 'Trap'], ['hiphop', 'Hip-hop'], ['lofi', 'Lo-fi'], ['chillout', 'Chill'], ['ambient', 'Ambient'], ['rock', 'Rock'], ['pop', 'Pop'], ['indian', 'Indian'], ['cinematic', 'Epic / Cinematic'], ['gaming', 'Gaming']];
  const KEY = 'bk-jamendo-id';
  const key = () => { try { return localStorage.getItem(KEY) || ''; } catch (_) { return ''; } };
  const setKey = v => { try { localStorage.setItem(KEY, String(v || '').trim()); } catch (_) {} };
  const licName = u => { const m = /licenses\/([a-z-]+)\/([\d.]+)/i.exec(u || ''); return m ? 'CC ' + m[1].toUpperCase() + ' ' + m[2] : ''; };
  const isNC = u => /licenses\/[a-z-]*nc/i.test(u || '');

  /* opts: { sort, cat, search, offset, safe=true, limit=30 } → [{title, artist, src, img, dur, lic, nc, credit}] */
  async function fetchTracks(opts = {}) {
    const id = opts.key || key();
    if (!id) throw new Error('add your Jamendo client ID first');
    const q = new URLSearchParams({ client_id: id, format: 'json', limit: 60, offset: opts.offset || 0, order: opts.sort || 'popularity_week', audioformat: 'mp32', imagesize: 100, include: 'musicinfo' });
    if (opts.cat) q.set('fuzzytags', opts.cat);
    if (opts.search) q.set('search', opts.search);
    const r = await (await fetch('https://api.jamendo.com/v3.0/tracks/?' + q)).json();
    if (r.headers && r.headers.status !== 'success') throw new Error(r.headers.error_message || 'API error');
    let list = (r.results || []).filter(t => t.audio).map(t => ({
      title: t.name, artist: t.artist_name, src: t.audio, img: t.image, dur: t.duration, lic: licName(t.license_ccurl), nc: isNC(t.license_ccurl),
      credit: `Jamendo · ${licName(t.license_ccurl) || 'see page'}${t.shareurl ? ' · ' + t.shareurl : ''}`,
    }));
    if (opts.safe !== false) list = list.filter(t => !t.nc);
    return list.slice(0, opts.limit || 30);
  }

  /* a random category (from `pool`, default all) + a trending sort + a random page, so every call is different */
  function surprisePick(pool) {
    const cats = (pool && pool.length ? pool : CATS.slice(1).map(c => c[0]));
    const cat = cats[Math.floor(Math.random() * cats.length)];
    const sort = SORTS[Math.floor(Math.random() * 2)][0];
    return { cat, sort, offset: Math.floor(Math.random() * 40) };
  }
  const label = (cat, sort) => ((CATS.find(c => c[0] === cat) || [0, 'Any'])[1]) + ' · ' + ((SORTS.find(x => x[0] === sort) || [0, ''])[1].replace(/^\S+\s/, ''));

  window.BKDiscover = { SORTS, CATS, key, setKey, fetchTracks, surprisePick, label };
})();
