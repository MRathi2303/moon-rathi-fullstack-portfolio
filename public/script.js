'use strict';

const BOOT_LINES = [
  '[    0.000000] Booting Linux kernel 6.8.0-blaze',
  '[    0.001234] Command line: BOOT_IMAGE=/vmlinuz-6.8.0-blaze',
  '[    0.124511] ACPI: Core revision 20230628',
  '[    0.508200] systemd[1]: Starting blaze.portfolio os...',
  '[  OK  ] Started udev Kernel Device Manager',
  '[  OK  ] Started Journal Service',
  '[  OK  ] Reached target Local File Systems',
  '[  OK  ] Started NetworkManager',
  '[  OK  ] Started User Manager for UID 1000',
  '[  OK  ] Reached target Graphical Interface',
];

const HIRE_LINES = [
  { t: 'dim', s: '#!/usr/bin/env bash' },
  { t: 'dim', s: '# hire.sh — contact script' },
  { t: '', s: '' },
  { t: 'g',   s: '$ ./hire.sh' },
  { t: '',    s: 'Checking availability.......... [OK]' },
  { t: '',    s: 'Loading resume................. [DONE]' },
  { t: '',    s: 'Verifying skills match......... [OK]' },
  { t: '',    s: '' },
  { t: 'g',   s: 'Status   : ✅ Open to opportunities' },
  { t: 'g',   s: 'Response : typically within 24 hours' },
  { t: '',    s: '' },
  { t: '',    s: 'Ready to connect? Hit the button below ↓' },
];

/* DOM refs */
const boot       = document.getElementById('boot');
const bootGrub   = document.getElementById('boot-grub');
const bootSplash = document.getElementById('boot-splash');
const grubCount  = document.getElementById('grub-count');
const bootLog    = document.getElementById('boot-log');
const grubRecovery = document.getElementById('grub-recovery');

const panel      = document.getElementById('panel');
const clock      = document.getElementById('clock');
const dock       = document.getElementById('dock');
const term       = document.getElementById('top');
const termBar    = document.getElementById('term-bar');
const panelApp   = document.getElementById('panel-app');

const miniterm        = document.getElementById('miniterm');
const minitermOut     = document.getElementById('miniterm-out');
const minitermActions = document.getElementById('miniterm-actions');
const minitermClose   = document.getElementById('miniterm-close');
const minitermDone    = document.getElementById('miniterm-done');

const certModal       = document.getElementById('cert-modal');
const certModalClose  = document.getElementById('cert-modal-close');
const certModalDone   = document.getElementById('cert-modal-done');
const certIconDisplay = document.getElementById('cert-icon-display');
const certNameDisplay = document.getElementById('cert-name-display');
const certIssuerDisplay = document.getElementById('cert-issuer-display');
const certCardTitle   = document.getElementById('cert-card-title');
const certIdDisplay   = document.getElementById('cert-id-display');
const certOrgDisplay  = document.getElementById('cert-org-display');
const certVerifyLink  = document.getElementById('cert-verify-link');

const interactiveTermModal = document.getElementById('interactive-term-modal');
const intertermInput       = document.getElementById('interterm-input');
const intertermHistory     = document.getElementById('interterm-history');
const intertermClose       = document.getElementById('interterm-close');
const intertermBody        = document.getElementById('interterm-body');
const dockTerminal         = document.getElementById('dock-terminal');

const sudoBar       = document.getElementById('sudo-bar');
const sudoSave      = document.getElementById('sudo-save');
const sudoReset     = document.getElementById('sudo-reset');
const sudoExit      = document.getElementById('sudo-exit');
const sudoModal     = document.getElementById('sudo-modal');
const sudoForm      = document.getElementById('sudo-form');
const sudoPassInput = document.getElementById('sudo-pass-input');
const sudoError     = document.getElementById('sudo-error');
const sudoModalClose= document.getElementById('sudo-modal-close');
const traySudo      = document.getElementById('tray-sudo');
const dockFiles     = document.getElementById('dock-files');

const toast      = document.getElementById('toast');

let bootDone     = false;
let toastTimer   = null;
let hireRunning  = false;
let isSudoMode   = false;
let recoveryBoot = false;
let fullstackProfile = null;

/* ════════════════════════════════════════════════════
   EDITABLE ELEMENT IDS FOR SUDO MODE
════════════════════════════════════════════════════ */
const EDITABLE_IDS = [
  'edit-hero-name',
  'edit-hero-title',
  'edit-hero-bio',
  'edit-about-text',
  'edit-about-role',
  'edit-about-focus',
  'edit-about-uni',
  'edit-about-loc',
  'edit-about-status',
  'edit-edu-degree',
  'edit-edu-date',
  'edit-edu-inst',
  'edit-edu-spec',
  'edit-edu-gpa',
  'edit-p1-name',
  'edit-p1-desc',
  'edit-p2-name',
  'edit-p2-desc',
  'edit-p3-name',
  'edit-p3-desc',
  'edit-skills-more',
  'edit-status-text',
  'edit-response-text',
  'edit-timezone-text',
  'edit-preferred-text',
  'edit-email-link',
  'edit-linkedin-link',
  'edit-github-link',
  'edit-resume-filename'
];

const LOCAL_STORAGE_KEY = 'moon_portfolio_sudo_data_v1';

/* ════════════════════════════════════════════════════
   BOOT SEQUENCE (blaze.portfolio os)
════════════════════════════════════════════════════ */
function startBoot (forceRecovery = false) {
  if (bootDone) return;
  bootDone = true;
  clearInterval(grubInterval);
  if (forceRecovery) recoveryBoot = true;
  runSplash();
}

let grubSecs = 3;
const grubInterval = setInterval(() => {
  grubSecs--;
  if (grubCount) grubCount.textContent = grubSecs;
  if (grubSecs <= 0) {
    clearInterval(grubInterval);
    runSplash();
  }
}, 1000);

function runSplash () {
  bootDone = true;
  if (bootGrub) bootGrub.hidden = true;
  if (bootSplash) bootSplash.hidden = false;

  if (recoveryBoot) {
    const splashSuffix = document.getElementById('splash-suffix');
    if (splashSuffix) splashSuffix.textContent = ' os (sudo recovery)';
  }

  let i = 0;
  const logInterval = setInterval(() => {
    if (i >= BOOT_LINES.length) {
      clearInterval(logInterval);
      setTimeout(revealDesktop, 480);
      return;
    }
    const line = document.createElement('div');
    const txt = BOOT_LINES[i];
    line.textContent = txt;
    if (txt.includes('[  OK  ]')) line.classList.add('ok');
    if (bootLog) {
      bootLog.appendChild(line);
      bootLog.scrollTop = bootLog.scrollHeight;
    }
    i++;
  }, 96);
}

function revealDesktop () {
  if (boot) {
    boot.classList.add('fade-out');
    setTimeout(() => { boot.hidden = true; }, 600);
  }

  if (panel) panel.classList.add('visible');
  if (dock) dock.classList.add('visible');
  if (term) term.classList.add('visible');

  startClock();
  initDock();
  initScrollSpy();
  initReveal();
  initSectionCardTypewriters();
  initInteractiveTerminal();
  initCertModalViewer();

  loadSavedSudoContent({ notify: false });
  loadAuthState({ notify: false });
}

document.addEventListener('keydown', (e) => {
  if (!bootDone) {
    startBoot();
  }
});
if (boot) boot.addEventListener('click', () => startBoot());
if (grubRecovery) grubRecovery.addEventListener('click', (e) => {
  e.stopPropagation();
  startBoot();
});

/* ════════════════════════════════════════════════════
   CERTIFICATE VIEWER MODAL
════════════════════════════════════════════════════ */
function initCertModalViewer () {
  const certItems = document.querySelectorAll('.js-cert-item');

  certItems.forEach(item => {
    item.addEventListener('click', () => {
      const name   = item.dataset.certName || 'Certificate';
      const issuer = item.dataset.certIssuer || 'Issuer';
      const date   = item.dataset.certDate || '';
      const id     = item.dataset.certId || 'VERIFIED-CREDENTIAL';
      const icon   = item.dataset.certIcon || '📜';
      const link   = item.dataset.certLink || '#';

      if (certIconDisplay) certIconDisplay.textContent = icon;
      if (certNameDisplay) certNameDisplay.textContent = name;
      if (certIssuerDisplay) certIssuerDisplay.textContent = `${issuer} · Issued ${date}`;
      if (certCardTitle) certCardTitle.textContent = name;
      if (certIdDisplay) certIdDisplay.textContent = id;
      if (certOrgDisplay) certOrgDisplay.textContent = issuer;
      if (certVerifyLink) certVerifyLink.href = link;

      if (certModal) certModal.hidden = false;
    });
  });

  if (certModalClose) certModalClose.addEventListener('click', closeCertModal);
  if (certModalDone) certModalDone.addEventListener('click', closeCertModal);
  if (certModal) {
    certModal.addEventListener('click', e => {
      if (e.target === certModal) closeCertModal();
    });
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && certModal && !certModal.hidden) closeCertModal();
  });
}

function closeCertModal () {
  if (certModal) certModal.hidden = true;
}

/* ════════════════════════════════════════════════════
   INTERACTIVE BASH CLI COMMAND PARSER
════════════════════════════════════════════════════ */
function openInteractiveTerminal () {
  if (interactiveTermModal) {
    interactiveTermModal.hidden = false;
    setTimeout(() => { if (intertermInput) intertermInput.focus(); }, 120);
  }
}

function closeInteractiveTerminal () {
  if (interactiveTermModal) interactiveTermModal.hidden = true;
}

function initInteractiveTerminal () {
  if (panelApp) panelApp.addEventListener('click', openInteractiveTerminal);
  if (dockTerminal) dockTerminal.addEventListener('click', openInteractiveTerminal);
  if (termBar) termBar.addEventListener('click', openInteractiveTerminal);
  if (intertermClose) intertermClose.addEventListener('click', closeInteractiveTerminal);

  if (interactiveTermModal) {
    interactiveTermModal.addEventListener('click', e => {
      if (e.target === interactiveTermModal) closeInteractiveTerminal();
    });
  }

  document.addEventListener('keydown', e => {
    if (e.key === '`' || e.key === '~') {
      e.preventDefault();
      if (interactiveTermModal && !interactiveTermModal.hidden) {
        closeInteractiveTerminal();
      } else {
        openInteractiveTerminal();
      }
    }
  });

  if (intertermInput) {
    intertermInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const cmd = intertermInput.value.trim();
        intertermInput.value = '';
        if (cmd) {
          executeCLICommand(cmd);
        }
      }
    });
  }
}

function executeCLICommand (cmdRaw) {
  const cmd = cmdRaw.trim();
  const lower = cmd.toLowerCase();

  const entry = document.createElement('div');
  entry.className = 'interterm-history-entry';

  const cmdLine = document.createElement('div');
  cmdLine.className = 'interterm-cmd-line';
  cmdLine.innerHTML = `<span class="prompt"><span class="u">moon</span><span class="at">@</span><span class="h">blaze.portfolio</span><span class="c">:</span><span class="p">~</span><span class="d">$</span></span> <span>${escapeHtml(cmd)}</span>`;
  entry.appendChild(cmdLine);

  const outLine = document.createElement('div');
  outLine.className = 'interterm-out-line';

  if (lower === 'help') {
    outLine.innerHTML = `Available CLI Commands:
  <span class="ok">cd &lt;section&gt;</span>  : Navigate to page section (e.g. cd projects, cd skills, cd top)
  <span class="ok">cat &lt;file&gt;</span>     : Scroll to section (e.g. cat about, cat education)
  <span class="ok">sudo / su</span>       : Open Sudo Admin password prompt / enable admin mode
  <span class="ok">ls</span>              : List all page directories/sections
  <span class="ok">whoami</span>          : Display user identity
  <span class="ok">neofetch</span>        : Display tech stack info
  <span class="ok">clear</span>           : Clear terminal screen output
  <span class="ok">exit</span>            : Close interactive terminal console`;
  }
  else if (lower === 'ls') {
    outLine.innerHTML = `<span class="ok">about/</span>  <span class="ok">education/</span>  <span class="ok">projects/</span>  <span class="ok">skills/</span>  <span class="ok">certs/</span>  <span class="ok">contact/</span>  <span class="ok">resume.pdf</span>`;
  }
  else if (lower.startsWith('cd ') || lower.startsWith('goto ')) {
    const target = lower.split(' ')[1] || '';
    if (['about','education','projects','skills','certs','contact','resume','top'].includes(target)) {
      outLine.innerHTML = `Navigating to section <span class="ok">#${target}</span>...`;
      scrollToSection(target);
      setTimeout(closeInteractiveTerminal, 600);
    } else {
      outLine.innerHTML = `<span style="color:#ef4444">cd: no such file or directory: ${escapeHtml(target)}</span>. Type 'ls' to see sections.`;
    }
  }
  else if (lower.startsWith('cat ')) {
    const target = lower.split(' ')[1] || '';
    const clean = target.replace('.md','').replace('.txt','');
    if (['about','education','projects','skills','certs','contact','resume'].includes(clean)) {
      outLine.innerHTML = `Displaying <span class="ok">#${clean}</span>...`;
      scrollToSection(clean);
      setTimeout(closeInteractiveTerminal, 600);
    } else {
      outLine.innerHTML = `<span style="color:#ef4444">cat: ${escapeHtml(target)}: No such file or directory</span>`;
    }
  }
  else if (lower === 'sudo' || lower === 'sudo su' || lower === 'sudo edit' || lower === 'su') {
    outLine.innerHTML = `Launching <span class="ok">Sudo Admin Authentication</span>...`;
    closeInteractiveTerminal();
    openSudoModal();
  }
  else if (lower === 'whoami') {
    outLine.innerHTML = `Moon Rathi — Cloud Computing Student & DevOps Enthusiast @ IILM University`;
  }
  else if (lower === 'neofetch') {
    outLine.innerHTML = `OS      : blaze.portfolio os (Linux 6.8.0-blaze)
Host    : Moon Rathi Cloud Workstation
Stack   : AWS, Terraform, Docker, Python, GitHub Actions, Linux
Status  : 🟢 Active — Open to DevOps & Cloud Opportunities`;
  }
  else if (lower === 'clear') {
    if (intertermHistory) intertermHistory.innerHTML = '';
    return;
  }
  else if (lower === 'exit' || lower === 'quit') {
    closeInteractiveTerminal();
    return;
  }
  else {
    outLine.innerHTML = `<span style="color:#ef4444">bash: command not found: ${escapeHtml(cmd)}</span>. Type '<span class="ok">help</span>' for commands or '<span class="ok">cd projects</span>' to navigate.`;
  }

  entry.appendChild(outLine);
  if (intertermHistory) intertermHistory.appendChild(entry);
  if (intertermBody) intertermBody.scrollTop = intertermBody.scrollHeight;
}

function scrollToSection (sectionId) {
  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth' });
  }
}

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/* ════════════════════════════════════════════════════
   SUDO ADMIN MODE LOGIC
════════════════════════════════════════════════════ */
function openSudoModal () {
  if (isSudoMode) {
    openAdminConsole();
    return;
  }
  if (sudoModal) {
    if (sudoError) sudoError.hidden = true;
    if (sudoPassInput) sudoPassInput.value = '';
    sudoModal.hidden = false;
    setTimeout(() => { if (sudoPassInput) sudoPassInput.focus(); }, 120);
  }
}

function closeSudoModal () {
  if (sudoModal) sudoModal.hidden = true;
}

function clearSessionCookie () {
  document.cookie = 'portfolio_session=; Max-Age=0; Path=/; SameSite=Lax';
}

async function authenticateSudo () {
  const pass = sudoPassInput ? sudoPassInput.value : '';
  try {
    if (sudoError) sudoError.hidden = true;
    await apiFetch2('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password: pass })
    });
    closeSudoModal();
    enableSudoAdminMode({ silent: true });
    await loadSavedSudoContent();
    showToast('⚡ Authenticated. Admin controls unlocked.');
    openAdminConsole();
  } catch (err) {
    if (sudoError) sudoError.hidden = false;
    showToast(`⚠️ ${err.message}`);
  }
}

function enableSudoAdminMode ({ silent = false } = {}) {
  isSudoMode = true;
  document.body.classList.add('sudo-active');
  if (sudoBar) sudoBar.hidden = false;
  addAdminButton();

  EDITABLE_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.contentEditable = 'true';
    }
  });

  if (!silent) showToast('⚡ Admin controls unlocked.');
}

function disableInlineEditMode () {
  EDITABLE_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.contentEditable = 'false';
    }
  });
}

function disableSudoAdminMode () {
  isSudoMode = false;
  document.body.classList.remove('sudo-active');
  if (sudoBar) sudoBar.hidden = true;
  if (adminConsole) adminConsole.hidden = true;
  clearSessionCookie();

  void apiFetch2('/api/auth/logout', { method: 'POST' }).catch(err => {
    console.error(err);
  });

  EDITABLE_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.contentEditable = 'false';
    }
  });
  showToast("Exit Sudo Admin Mode.");
}

function collectEditableContent () {
  const data = {};
  EDITABLE_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      data[id] = el.innerHTML;
    }
  });
  return data;
}

async function saveSudoContent () {
  try {
    await apiFetch2('/api/content', {
      method: 'PUT',
      body: JSON.stringify({ content: collectEditableContent() })
    });
    showToast('💾 Content saved to PostgreSQL.');
    await loadSavedSudoContent();
    disableInlineEditMode();
    showToast('✅ Saved and exited edit mode.');
  } catch (err) {
    showToast(`⚠️ Could not save: ${err.message}`);
  }
}

async function loadSavedSudoContent ({ notify = false } = {}) {
  try {
    const data = await apiFetch2('/api/site');
    applySiteData(data);
  } catch (err) {
    console.error('Error loading portfolio data', err);
    if (notify) showToast('⚠️ Database unavailable. Showing built-in defaults.');
  }
}

async function resetSudoContent () {
  if (!confirm('Reset editable website text to the seeded defaults?')) return;
  try {
    await apiFetch2('/api/content', { method: 'DELETE' });
    await loadSavedSudoContent({ notify: true });
    showToast('🔄 Content reset to defaults.');
  } catch (err) {
    showToast(`⚠️ Could not reset: ${err.message}`);
  }
}

async function loadAuthState ({ notify = false } = {}) {
  try {
    const me = await apiFetch2('/api/auth/me');
    if (me.authenticated) enableSudoAdminMode({ silent: true });
  } catch (err) {
    console.error('Error checking admin session', err);
    if (notify) showToast('⚠️ Unable to verify admin session right now.');
  }
}

if (sudoForm) {
  sudoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    authenticateSudo();
  });
}
if (sudoModalClose) sudoModalClose.addEventListener('click', closeSudoModal);
if (sudoSave) sudoSave.addEventListener('click', () => saveSudoContent());
if (sudoReset) sudoReset.addEventListener('click', () => resetSudoContent());
if (sudoExit) sudoExit.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  disableSudoAdminMode();
});

if (traySudo) traySudo.addEventListener('click', openSudoModal);
if (dockFiles) dockFiles.addEventListener('click', openSudoModal);

/* ════════════════════════════════════════════════════
   CLOCK & DOCK & TOAST
════════════════════════════════════════════════════ */
function startClock () {
  function tick () {
    const now = new Date();
    const h   = String(now.getHours()).padStart(2, '0');
    const m   = String(now.getMinutes()).padStart(2, '0');
    if (clock) clock.textContent = `${h}:${m}`;
  }
  tick();
  setInterval(tick, 30000);
}

function initDock () {
  const icons = dock ? dock.querySelectorAll('.dock__ico') : [];

  icons.forEach(btn => {
    btn.addEventListener('click', () => {
      const app   = btn.dataset.app;
      const msg   = btn.dataset.toast;
      const link  = btn.dataset.link;

      if (app === 'Terminal') {
        openInteractiveTerminal();
        return;
      }
      if (link) {
        window.open(link, '_blank', 'noopener');
      }
      if (msg) showToast(msg);
    });
  });
}

function showToast (msg) {
  if (!toast) return;
  if (toastTimer) { clearTimeout(toastTimer); }
  toast.textContent = msg;
  toast.hidden = false;
  toast.getBoundingClientRect();
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => { toast.hidden = true; }, 300);
  }, 3200);
}

/* ════════════════════════════════════════════════════
   SCROLLSPY
════════════════════════════════════════════════════ */
function initScrollSpy () {
  const tabLinks = document.querySelectorAll('.tab-link');
  const sections = ['about','education','projects','skills','certs','contact','resume'];
  const anchors = sections.map(id => document.getElementById(id)).filter(Boolean);

  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        tabLinks.forEach(a => {
          a.classList.toggle('active', a.dataset.section === id);
        });
      }
    });
  }, {
    rootMargin: '-25% 0px -60% 0px',
    threshold: 0
  });

  anchors.forEach(a => obs.observe(a));
}

/* ════════════════════════════════════════════════════
   REVEAL BLOCKS
════════════════════════════════════════════════════ */
function initReveal () {
  const blocks = document.querySelectorAll('.term .reveal-block, .end-cursor-wrap.reveal-block');
  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });

  blocks.forEach((el, i) => {
    el.style.transitionDelay = i < 4 ? `${i * 84}ms` : '0ms';
    obs.observe(el);
  });
}

/* ════════════════════════════════════════════════════
   SECTION TERMINAL CARDS — TYPEWRITER & ANIMATION
════════════════════════════════════════════════════ */
function initSectionCardTypewriters () {
  const cards = document.querySelectorAll('.js-card');

  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const card = entry.target;
        obs.unobserve(card);

        card.classList.add('visible');

        const cmdText   = card.dataset.cmd || '';
        const typewriter= card.querySelector('.js-typewriter');
        const output     = card.querySelector('.sec-card__output');
        const caret      = card.querySelector('.js-caret');

        let charIdx = 0;
        const typeSpeed = Math.max(36, Math.floor(720 / (cmdText.length || 1)));

        function typeChar () {
          if (charIdx < cmdText.length) {
            if (typewriter) typewriter.textContent += cmdText.charAt(charIdx);
            charIdx++;
            setTimeout(typeChar, typeSpeed);
          } else {
            setTimeout(() => {
              if (caret) caret.style.display = 'none';
              if (output) output.hidden = false;

              if (card.querySelector('#resume-progress')) {
                runResumeWget();
              }
            }, 220);
          }
        }

        setTimeout(typeChar, 300);
      }
    });
  }, {
    threshold: 0.15
  });

  cards.forEach(c => obs.observe(c));
}

function runResumeWget () {
  const progressBar  = document.getElementById('resume-progress');
  const progressText = document.getElementById('progress-text');
  const wgetDone     = document.getElementById('wget-done');
  const dlBtn        = document.getElementById('resume-dl-btn');

  if (!progressBar || !progressText) return;

  let pct = 0;
  const interval = setInterval(() => {
    pct += Math.floor(Math.random() * 15) + 10;
    if (pct >= 100) {
      pct = 100;
      clearInterval(interval);
      progressBar.style.width = '100%';
      progressText.textContent = '100%';

      setTimeout(() => {
        if (wgetDone) wgetDone.hidden = false;
        if (dlBtn) dlBtn.style.display = 'inline-flex';
      }, 360);
    } else {
      progressBar.style.width = pct + '%';
      progressText.textContent = pct + '%';
    }
  }, 120);
}

/* ════════════════════════════════════════════════════
   PRODUCTION CMS LAYER
   Keeps the public experience intact while moving all
   editable data, uploads and admin operations to the API.
════════════════════════════════════════════════════ */
let siteData = { content:{}, profile:{}, projects:[], certificates:[] };
let adminConsole = null;

function apiFetch2(path, options={}) {
  const headers = { ...(options.body instanceof FormData ? {} : {'content-type':'application/json'}), ...(options.headers||{}) };
  return fetch(path,{credentials:'same-origin',...options,headers}).then(async r=>{const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||`Request failed (${r.status})`);return data;});
}

function applySiteData(data){
  siteData=data||siteData;
  Object.entries(siteData.content||{}).forEach(([id,html])=>{const el=document.getElementById(id);if(el&&typeof html==='string')el.innerHTML=html;});
  fullstackProfile=siteData.profile||null;
  renderProjects(siteData.projects||[]);
  renderCertificates(siteData.certificates||[]);
  syncEditableLinks();
}

function renderProjects(projects){
  const container=document.querySelector('.projects.projects--list');
  if(!container)return;
  const existing=[...container.querySelectorAll('.proj')];
  projects.forEach((p,index)=>{
    let a=existing[index];
    if(!a){
      a=document.createElement('a');a.className='proj';
      a.innerHTML='<div class="proj__head"><span class="proj__name"></span><span class="proj__open">open ↗</span></div><p class="proj__desc"></p><div class="proj__logos"></div>';
      container.appendChild(a);
    }
    a.hidden=false;a.href=p.url||'#';a.target='_blank';a.rel='noopener';
    const name=a.querySelector('.proj__name'),desc=a.querySelector('.proj__desc'),logos=a.querySelector('.proj__logos');
    if(name){name.textContent=p.name;name.id=`edit-project-${p.id}-name`;}
    if(desc){desc.textContent=p.description;desc.id=`edit-project-${p.id}-desc`;}
    if(logos && !logos.children.length && Array.isArray(p.technologies)){
      p.technologies.slice(0,7).forEach(t=>{const s=document.createElement('span');s.className='cert__badge cert__badge--ok';s.textContent=t;logos.appendChild(s);});
    }
  });
  existing.slice(projects.length).forEach(a=>a.hidden=true);
}

function renderCertificates(certs){
  const container=document.querySelector('.certs.certs--list');
  if(!container)return;
  container.innerHTML='';
  certs.forEach(c=>{
    const item=document.createElement('div');item.className='cert js-cert-item';
    item.dataset.certName=c.name;item.dataset.certIssuer=c.issuer;item.dataset.certDate=c.issued_on?new Date(c.issued_on).toLocaleDateString(undefined,{month:'long',year:'numeric'}):'';item.dataset.certId=c.credential_id||'VERIFIED-CREDENTIAL';item.dataset.certIcon=c.icon||'📜';item.dataset.certLink=c.credential_url||c.file_url||'#';
    item.innerHTML=`<div class="cert__icon">${escapeHtml(c.icon||'📜')}</div><div class="cert__info"><span class="cert__name">${escapeHtml(c.name)}</span><span class="cert__issuer">${escapeHtml(c.issuer)} · ${escapeHtml(item.dataset.certDate)}</span></div><span class="cert__view-hint">view certificate ↗</span><span class="cert__badge cert__badge--ok">verified ✓</span>`;
    container.appendChild(item);
  });
  initCertModalViewer();
}

function syncEditableLinks(){
  const email=document.getElementById('edit-email-link'),linkedin=document.getElementById('edit-linkedin-link'),github=document.getElementById('edit-github-link');
  if(email)email.href=`mailto:${email.textContent.trim()}`;
  if(linkedin)linkedin.href=linkedin.textContent.trim().startsWith('http')?linkedin.textContent.trim():`https://${linkedin.textContent.trim()}`;
  if(github)github.href=github.textContent.trim().startsWith('http')?github.textContent.trim():`https://${github.textContent.trim()}`;
  const resume=fullstackProfile?.resume_url||'#';const filename=fullstackProfile?.resume_filename||'Moon_Rathi_Resume.pdf';
  [document.querySelector('.term__tabs-cv'),document.getElementById('resume-dl-btn')].filter(Boolean).forEach(a=>{a.href=resume;a.setAttribute('download',filename);});
  const fn=document.getElementById('edit-resume-filename');if(fn)fn.textContent=filename;
}

function addAdminButton(){
  if(!sudoBar||document.getElementById('open-admin-console'))return;
  const b=document.createElement('button');b.id='open-admin-console';b.className='sudo-btn';b.textContent='⚙ Admin Console';b.addEventListener('click',openAdminConsole);sudoBar.querySelector('.sudo-bar__actions')?.prepend(b);
}

function makeAdminConsole(){
  if(adminConsole)return adminConsole;
  adminConsole=document.createElement('div');adminConsole.className='admin-console-overlay';adminConsole.hidden=true;
  adminConsole.innerHTML=`<div class="admin-console"><div class="admin-console__bar"><div class="admin-console__traffic"><span class="x"></span><span></span><span></span></div><div class="admin-console__title">root@blaze.portfolio: ~/admin</div><button class="admin-console__close" data-close>exit</button></div><div class="admin-console__body"><nav class="admin-console__nav"><button data-tab="overview" class="active">overview</button><button data-tab="content">site content</button><button data-tab="projects">projects</button><button data-tab="certificates">certificates</button><button data-tab="resume">resume</button><button data-tab="messages">messages</button><button data-tab="audit">audit log</button></nav><main class="admin-console__main" id="admin-main"></main></div></div>`;
  document.body.appendChild(adminConsole);
  adminConsole.querySelector('[data-close]').onclick=()=>adminConsole.hidden=true;
  adminConsole.addEventListener('click',e=>{const tab=e.target.closest('[data-tab]');if(tab){adminConsole.querySelectorAll('[data-tab]').forEach(x=>x.classList.remove('active'));tab.classList.add('active');renderAdminTab(tab.dataset.tab);}});
  return adminConsole;
}

async function openAdminConsole(){
  if(!isSudoMode){openSudoModal();return;}
  const c=makeAdminConsole();c.hidden=false;renderAdminTab('overview');
}
function adminMain(){return adminConsole?.querySelector('#admin-main');}
function esc(v){return escapeHtml(String(v??''));}
function formShell(title,desc,inner){return `<h2>${esc(title)}</h2><p class="muted">${esc(desc)}</p>${inner}`;}

async function renderAdminTab(tab){
  const main=adminMain();if(!main)return;main.innerHTML='<div class="admin-console__empty">Loading…</div>';
  try{
    if(tab==='overview'){main.innerHTML=formShell('Admin Console','Real database-backed controls. Public UI remains unchanged.',`<div class="admin-console__grid"><div class="admin-console__card"><strong>Projects</strong><p>${siteData.projects.length} published records</p></div><div class="admin-console__card"><strong>Certificates</strong><p>${siteData.certificates.length} published records</p></div><div class="admin-console__card"><strong>Resume</strong><p>${esc(siteData.profile?.resume_filename||'No resume uploaded')}</p></div></div>`);return;}
    if(tab==='content'){renderContentAdmin(main);return;}
    if(tab==='projects'){const r=await apiFetch2('/api/admin/projects');renderProjectAdmin(main,r.projects);return;}
    if(tab==='certificates'){const r=await apiFetch2('/api/admin/certificates');renderCertificateAdmin(main,r.certificates);return;}
    if(tab==='resume'){renderResumeAdmin(main);return;}
    if(tab==='messages'){const r=await apiFetch2('/api/admin/messages');renderMessagesAdmin(main,r.messages);return;}
    if(tab==='audit'){const r=await apiFetch2('/api/admin/audit?limit=100');renderAuditAdmin(main,r.logs);return;}
  }catch(e){main.innerHTML=`<div class="admin-console__empty">⚠️ ${esc(e.message)}</div>`;}
}

function renderContentAdmin(main){
  const ids=EDITABLE_IDS.map(id=>({id,el:document.getElementById(id)})).filter(x=>x.el);
  main.innerHTML=formShell('Site content','Edit the same text fields exposed by Sudo direct editing.',`<form class="admin-console__form" id="admin-content-form">${ids.map(x=>`<label>${esc(x.id)}<textarea name="${esc(x.id)}">${esc(x.el.innerHTML)}</textarea></label>`).join('')}<div class="admin-console__status" id="admin-content-status"></div><button class="admin-console__btn ok">Save all content</button></form>`);
  main.querySelector('form').onsubmit=async e=>{e.preventDefault();const content={};new FormData(e.target).forEach((v,k)=>content[k]=v);try{await apiFetch2('/api/content',{method:'PUT',body:JSON.stringify({content})});await loadSavedSudoContent();main.querySelector('#admin-content-status').textContent='✓ Saved to PostgreSQL';}catch(err){main.querySelector('#admin-content-status').textContent='⚠ '+err.message;}};
}

function projectForm(p={}){return `<form class="admin-console__form admin-project-form"><input type="hidden" name="id" value="${esc(p.id||'')}"><div class="admin-console__form-row"><label>Name<input name="name" required value="${esc(p.name||'')}"></label><label>Order<input type="number" name="sort_order" value="${esc(p.sort_order||0)}"></label></div><label>Description<textarea name="description" required>${esc(p.description||'')}</textarea></label><div class="admin-console__form-row"><label>GitHub / project URL<input name="url" value="${esc(p.url||'')}"></label><label>Live URL<input name="live_url" value="${esc(p.live_url||'')}"></label></div><label>Technologies (comma separated)<input name="technologies" value="${esc((p.technologies||[]).join(', '))}"></label><label><input type="checkbox" name="featured" ${p.featured?'checked':''}> Featured</label><label><input type="checkbox" name="is_active" ${p.is_active!==false?'checked':''}> Published</label><div class="admin-console__card-actions"><button class="admin-console__btn ok">Save</button><button type="button" class="admin-console__btn" data-cancel>Cancel</button></div></form>`;}
async function renderProjectAdmin(main,projects){
  main.innerHTML=formShell('Projects','Create, edit, publish and reorder projects without touching code.',`<div class="admin-console__toolbar"><span class="muted">${projects.length} records</span><button class="admin-console__btn ok" data-new>+ New project</button></div><div class="admin-console__grid">${projects.map(p=>`<div class="admin-console__card"><strong>${esc(p.name)}</strong><p>${esc(p.description)}</p><p>${esc((p.technologies||[]).join(' · '))}</p><div class="admin-console__card-actions"><button class="admin-console__btn" data-edit="${p.id}">Edit</button><button class="admin-console__btn" data-delete="${p.id}">Archive</button></div></div>`).join('')||'<div class="admin-console__empty">No projects yet.</div>'}</div>`);
  main.querySelector('[data-new]')?.addEventListener('click',()=>{main.innerHTML=formShell('New project','Create a real database record.',projectForm());bindProjectForm(main);});
  main.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const p=projects.find(x=>String(x.id)===b.dataset.edit);main.innerHTML=formShell('Edit project','Changes are saved directly to PostgreSQL.',projectForm(p));bindProjectForm(main);});
  main.querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('Archive this project?'))return;await apiFetch2(`/api/admin/projects/${b.dataset.delete}`,{method:'DELETE'});await loadSavedSudoContent();renderAdminTab('projects');});
}
function bindProjectForm(main){main.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),id=f.get('id');const body={name:f.get('name'),description:f.get('description'),url:f.get('url'),live_url:f.get('live_url'),technologies:f.get('technologies').split(',').map(x=>x.trim()).filter(Boolean),sort_order:Number(f.get('sort_order')||0),featured:f.has('featured'),is_active:f.has('is_active')};await apiFetch2(id?`/api/admin/projects/${id}`:'/api/admin/projects',{method:id?'PUT':'POST',body:JSON.stringify(body)});await loadSavedSudoContent();renderAdminTab('projects');};main.querySelector('[data-cancel]').onclick=()=>renderAdminTab('projects');}

function certificateForm(c={}){return `<form class="admin-console__form admin-cert-form"><input type="hidden" name="id" value="${esc(c.id||'')}"><div class="admin-console__form-row"><label>Name<input name="name" required value="${esc(c.name||'')}"></label><label>Issuer<input name="issuer" required value="${esc(c.issuer||'')}"></label></div><div class="admin-console__form-row"><label>Issue date<input type="date" name="issued_on" value="${esc(c.issued_on||'')}"></label><label>Icon<input name="icon" value="${esc(c.icon||'📜')}"></label></div><div class="admin-console__form-row"><label>Credential ID<input name="credential_id" value="${esc(c.credential_id||'')}"></label><label>Order<input type="number" name="sort_order" value="${esc(c.sort_order||0)}"></label></div><label>Verification URL<input name="credential_url" value="${esc(c.credential_url||'')}"></label><label><input type="checkbox" name="is_active" ${c.is_active!==false?'checked':''}> Published</label><div class="admin-console__card-actions"><button class="admin-console__btn ok">Save</button><button type="button" class="admin-console__btn" data-cancel>Cancel</button></div></form>`;}
async function renderCertificateAdmin(main,certs){
  main.innerHTML=formShell('Certificates','Manage credentials and optionally upload the real certificate PDF/image.',`<div class="admin-console__toolbar"><span class="muted">${certs.length} records</span><button class="admin-console__btn ok" data-new>+ New certificate</button></div><div class="admin-console__grid">${certs.map(c=>`<div class="admin-console__card"><strong>${esc(c.icon||'📜')} ${esc(c.name)}</strong><p>${esc(c.issuer)} · ${esc(c.issued_on||'')}</p><p>${esc(c.credential_id||'No credential ID')}</p><div class="admin-console__card-actions"><button class="admin-console__btn" data-edit="${c.id}">Edit</button><button class="admin-console__btn" data-upload="${c.id}">Upload file</button><button class="admin-console__btn" data-delete="${c.id}">Archive</button></div></div>`).join('')||'<div class="admin-console__empty">No certificates yet.</div>'}</div>`);
  main.querySelector('[data-new]')?.addEventListener('click',()=>{main.innerHTML=formShell('New certificate','Create a real database record.',certificateForm());bindCertificateForm(main);});
  main.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const c=certs.find(x=>String(x.id)===b.dataset.edit);main.innerHTML=formShell('Edit certificate','Changes are saved directly to PostgreSQL.',certificateForm(c));bindCertificateForm(main);});
  main.querySelectorAll('[data-upload]').forEach(b=>b.onclick=()=>uploadFileFor('certificate',b.dataset.upload));
  main.querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('Archive this certificate?'))return;await apiFetch2(`/api/admin/certificates/${b.dataset.delete}`,{method:'DELETE'});await loadSavedSudoContent();renderAdminTab('certificates');});
}
function bindCertificateForm(main){main.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),id=f.get('id');const body={name:f.get('name'),issuer:f.get('issuer'),issued_on:f.get('issued_on')||null,credential_id:f.get('credential_id'),credential_url:f.get('credential_url'),icon:f.get('icon'),sort_order:Number(f.get('sort_order')||0),is_active:f.has('is_active')};await apiFetch2(id?`/api/admin/certificates/${id}`:'/api/admin/certificates',{method:id?'PUT':'POST',body:JSON.stringify(body)});await loadSavedSudoContent();renderAdminTab('certificates');};main.querySelector('[data-cancel]').onclick=()=>renderAdminTab('certificates');}

function renderResumeAdmin(main){main.innerHTML=formShell('Resume','Upload a new PDF directly from the website. The public download automatically points to the latest upload.',`<div class="admin-console__card"><strong>Current resume</strong><p>${esc(siteData.profile?.resume_filename||'No resume uploaded')}</p><p>${siteData.profile?.resume_url?`<a href="${esc(siteData.profile.resume_url)}" target="_blank" rel="noopener">Open current file ↗</a>`:'No file uploaded yet'}</p></div><form class="admin-console__form" id="resume-form" style="margin-top:14px"><label>Select PDF<input type="file" name="file" accept="application/pdf" required></label><div class="admin-console__status" id="resume-status"></div><button class="admin-console__btn ok">Upload & replace resume</button></form>`);main.querySelector('form').onsubmit=async e=>{e.preventDefault();const file=e.target.file.files[0];if(!file)return;const s=main.querySelector('#resume-status');s.textContent='Uploading…';try{const r=await uploadRaw('/api/admin/resume',file);s.textContent=`✓ ${r.file.filename} uploaded`;await loadSavedSudoContent();renderAdminTab('resume');}catch(err){s.textContent='⚠ '+err.message;}};}
async function uploadFileFor(type,id){const input=document.createElement('input');input.type='file';input.accept='application/pdf,image/png,image/jpeg,image/webp';input.onchange=async()=>{const file=input.files[0];if(!file)return;try{await uploadRaw(`/api/admin/certificates/${id}/file`,file);await loadSavedSudoContent();renderAdminTab('certificates');showToast('✓ Certificate file uploaded.');}catch(e){showToast('⚠ '+e.message);}};input.click();}
async function uploadRaw(url,file){if(file.size>maxUploadSize())throw new Error(`File is too large. Maximum is ${Math.round(maxUploadSize()/1024/1024)} MB.`);const r=await fetch(url,{method:'PUT',credentials:'same-origin',headers:{'content-type':file.type,'x-file-name':encodeURIComponent(file.name)},body:file});const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||`Upload failed (${r.status})`);return data;}
function maxUploadSize(){return 12*1024*1024;}

function renderMessagesAdmin(main,messages){main.innerHTML=formShell('Messages','Contact submissions stored in PostgreSQL.',`${messages.map(m=>`<div class="admin-console__message ${m.status==='new'?'new':''}"><strong>${esc(m.name||'Anonymous')}</strong> <small>${esc(m.email||'no email')} · ${esc(new Date(m.created_at).toLocaleString())}</small><p>${esc(m.message)}</p><div class="admin-console__card-actions"><button class="admin-console__btn" data-status="read" data-id="${m.id}">Mark read</button><button class="admin-console__btn" data-status="archived" data-id="${m.id}">Archive</button></div></div>`).join('')||'<div class="admin-console__empty">No messages.</div>'}`);main.querySelectorAll('[data-status]').forEach(b=>b.onclick=async()=>{await apiFetch2(`/api/admin/messages/${b.dataset.id}`,{method:'PATCH',body:JSON.stringify({status:b.dataset.status})});renderAdminTab('messages');});}
function renderAuditAdmin(main,logs){main.innerHTML=formShell('Audit log','Administrative actions recorded server-side.',`${logs.map(l=>`<div class="admin-console__message"><strong>${esc(l.action)}</strong> <small>${esc(new Date(l.created_at).toLocaleString())}</small><p>${esc(l.entity_type||'')} · ${esc(JSON.stringify(l.metadata||{}))}</p></div>`).join('')||'<div class="admin-console__empty">No audit events yet.</div>'}`);}

/* Remove the old insecure hints from the visible auth prompt. */
const authInput=document.getElementById('sudo-pass-input');if(authInput)authInput.placeholder='Enter administrator password';
const authHint=document.querySelector('.sudo-modal__hint');if(authHint)authHint.innerHTML='Credentials are validated securely by the production backend.';
const authError=document.getElementById('sudo-error');if(authError)authError.textContent='🔒 Access denied.';
