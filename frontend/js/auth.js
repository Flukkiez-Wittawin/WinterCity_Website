/* ===========================================================
   Winter City Auth  –  Steam + Discord (JWT)   |   v2.0
   =========================================================== */

(() => {
  /* ---------- helper ---------- */
  const $ = (sel) => document.querySelector(sel);

  /* disable/enable links that require authentication */
  function updateProtectedLinks(loggedIn) {
    document.querySelectorAll('.need-login').forEach(a => {
      if (!a.dataset.origHref) a.dataset.origHref = a.getAttribute('href');
      a.onclick = null;
      if (loggedIn) {
        a.style.opacity = '';
        a.setAttribute('href', a.dataset.origHref);
      } else {
        a.style.opacity = '';
        a.setAttribute('href', 'login.html');
      }
    });
  }

  /* ---------- containers (create if missing) ---------- */
  let info = $('#info');
  let login = $('#login');
  const host = $('.user-panel') || document.body;

  if (!login) {
    login = document.createElement('div');
    login.id = 'login';
    login.innerHTML = `
      <a href="#" data-toggle="modal" data-target="#modalLogin">เข้าสู่ระบบ</a>
    `;
    host.appendChild(login);
  }
  if (!info) {
    info = document.createElement('div');
    info.id = 'info';
    info.style.display = 'none';
    host.appendChild(info);
  }

  /* render ribbon from cached profile, if available */
  function renderRibbon(me) {
    login.style.display = 'none';
    info.style.display = 'block';
    const name = me.username.length > 8
      ? `${me.username.slice(0, 8)}…`
      : me.username;

    const avatar = me.avatar_url || 'https://upload.wikimedia.org/wikipedia/commons/8/83/Steam_icon_logo.svg';

    info.innerHTML = `
      <div class="profile" id="profileBtn" style="display:flex; align-items:center; gap:8px; background:rgba(0,153,255,0.12); padding:6px 14px; border-radius:25px; border:1px solid rgba(0,153,255,0.3); cursor:pointer;">
        <img class="profile-avatar" src="${avatar}" style="width:28px; height:28px; border-radius:50%; object-fit:cover;" onerror="this.src='https://upload.wikimedia.org/wikipedia/commons/8/83/Steam_icon_logo.svg'">
        <span class="profile-name" style="color:#fff; font-weight:700; font-size:14px;">${name}</span>
        <span class="profile-points" style="color:#0099ff; font-weight:800; font-size:14px;"><i class="fa fa-diamond"></i> ${me.points}</span>
        <i class="fa fa-caret-down text-muted" aria-hidden="true"></i>
      </div>
      <ul class="profile-dropdown" id="profileDropdown" style="display:none; position:absolute; right:0; top:calc(100% + 8px); background:rgba(15,23,42,0.95); border:1px solid rgba(0,153,255,0.3); border-radius:12px; padding:10px 14px; list-style:none; min-width:140px; z-index:9999; box-shadow:0 10px 25px rgba(0,0,0,0.5);">
        <li style="margin-bottom:8px;"><a href="history.html" style="color:#f1f5f9; text-decoration:none; font-size:13px; font-weight:600;"><i class="fa fa-history mr-1" style="color:#0099ff"></i> ประวัติรายการ</a></li>
        <li><button id="logoutBtn" class="btn btn-outline-danger btn-block btn-xs" style="padding:4px 10px; font-size:12px; border-radius:15px; font-weight:600;">ออกจากระบบ</button></li>
      </ul>
    `;

    const dropdown = $('#profileDropdown');
    $('#profileBtn').onclick = (e) => {
      e.stopPropagation();
      dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
    };

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#info')) {
        dropdown.style.display = 'none';
      }
    });

    $('#logoutBtn').onclick = () => {
      localStorage.removeItem('jwt');
      localStorage.removeItem('me');
      location.reload();
    };

    // Update right dashboard login widget dynamically if it exists on index.html
    const dbWidgetTitle = $('#dbWidgetTitle');
    const dbWidgetDesc = $('#dbWidgetDesc');
    const dbWidgetAction = $('#dbWidgetAction');

    if (dbWidgetTitle && dbWidgetDesc && dbWidgetAction) {
      dbWidgetTitle.textContent = `ยินดีต้อนรับคุณ ${me.username}`;
      dbWidgetDesc.innerHTML = `ขณะนี้คุณมีพอยท์สะสมทั้งหมด <strong style="color: #0099ff; text-shadow: 0 0 8px rgba(0, 153, 255, 0.4);"><i class="fa fa-diamond"></i> ${me.points} Points</strong>`;
      dbWidgetAction.innerHTML = `
        <a href="shop.html" class="site-btn w-100 mb-2" style="font-size: 14px;"><i class="fa fa-shopping-cart"></i> ไปยังร้านค้าออนไลน์</a>
        <a href="top-up.html" class="site-btn-outline w-100" style="font-size: 14px;"><i class="fa fa-credit-card"></i> เติมพอยท์สะสม</a>
      `;
    }

    updateProtectedLinks(true);
  }

  /* ---------- public helper: auth.refresh() ---------- */
  window.auth = { refresh };

  /* run now + every 30 s */
  handleOAuthRedirect();
  const cached = localStorage.getItem('me');
  if (cached) {
    try { renderRibbon(JSON.parse(cached)); } catch { }
  }
  refresh();
  setInterval(refresh, 30_000);

  /* ╔═══════════════════════════════════════════════╗
     ║ 1.  OAuth redirect handlers                    ║
     ╚═══════════════════════════════════════════════╝ */
  function handleOAuthRedirect() {
    const qs = new URLSearchParams(location.search);

    /* Steam gives ?token=… */
    if (qs.has('token')) {
      localStorage.setItem('jwt', qs.get('token'));
      history.replaceState({}, '', location.pathname);
      refresh();
    }

    /* Discord gives ?code=… */
    if (qs.has('code')) {
      fetch('/auth/discord', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: qs.get('code') })
      })
        .then(r => r.json())
        .then(d => {
          if (d.token) {
            localStorage.setItem('jwt', d.token);
            refresh();
          }
        })
        .finally(() => history.replaceState({}, '', location.pathname));
    }

    /* ?needlogin=1 → show login modal */
    if (qs.has('needlogin')) {
      $('#modalLogin')?.modal('show');
      history.replaceState({}, '', location.pathname);
    }
  }

  /* ╔═══════════════════════════════════════════════╗
     ║ 2.  Refresh ribbon (called every 30 s)         ║
     ╚═══════════════════════════════════════════════╝ */
  async function refresh() {
    const jwt = localStorage.getItem('jwt');

    /* check client-side token expiration */
    if (isTokenExpired(jwt)) {
      localStorage.removeItem('jwt');
      localStorage.removeItem('me');
      login.style.display = '';
      info.style.display = 'none';
      updateProtectedLinks(false);
      resetDashboardWidget();
      return;
    }

    /* logged-out → show Login / Register links */
    if (!jwt) {
      login.style.display = '';
      info.style.display = 'none';
      updateProtectedLinks(false);
      resetDashboardWidget();
      return;
    }

    /* fetch profile (+ lazy wallet sync) */
    let me;
    try {
      const r = await fetch('/p/getMe', {
        headers: { Authorization: `Bearer ${jwt}` }
      });
      me = await r.json();
      if (!r.ok || me.error) throw new Error(me.error);
      localStorage.setItem('me', JSON.stringify(me));
    } catch (e) {
      console.warn('Auth error:', e.message);
      localStorage.removeItem('jwt');
      localStorage.removeItem('me');
      login.style.display = '';
      info.style.display = 'none';
      updateProtectedLinks(false);
      resetDashboardWidget();
      return;
    }

    /* render ribbon */
    renderRibbon(me);
  }

  function isTokenExpired(token) {
    if (!token) return true;
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(c => {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      const payload = JSON.parse(jsonPayload);
      if (payload.exp && Date.now() >= payload.exp * 1000) {
        return true;
      }
      return false;
    } catch (e) {
      return true;
    }
  }

  function resetDashboardWidget() {
    const dbWidgetTitle = $('#dbWidgetTitle');
    const dbWidgetDesc = $('#dbWidgetDesc');
    const dbWidgetAction = $('#dbWidgetAction');

    if (dbWidgetTitle && dbWidgetDesc && dbWidgetAction) {
      dbWidgetTitle.textContent = 'เข้าสู่ระบบผู้เล่น';
      dbWidgetDesc.textContent = 'เชื่อมต่อบัญชี Steam ของคุณเพื่อสั่งซื้อสินค้าและทำรายการในเว็บไซต์';
      dbWidgetAction.innerHTML = `
        <a href="/auth/steam" class="steam-login-btn mb-2">
          <img src="https://upload.wikimedia.org/wikipedia/commons/8/83/Steam_icon_logo.svg" alt="Steam Icon">
          เข้าสู่ระบบด้วย Steam
        </a>
      `;
    }
  }
})();
