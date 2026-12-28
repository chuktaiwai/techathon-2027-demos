/**
 * cloud-bridge.js
 * Shared live production cloud bridge for HK Techathon+ 2027 web apps.
 * Connects Hub, PlanProof, RosterProof, and GreenLedger to HostBRR VPS FastAPI:
 *   https://vps.chuktaiwai.com/techathon-api/
 * Features:
 *   - Live VPS Health & Solver Engine Badge ("Connected to Live Cloud Solver")
 *   - Real SQLite Live Impact Counter (/impact/summary)
 *   - User Auth (Register / Login / Logout) + Live Trial Quota Countdown
 *   - Stripe Test-Mode Subscription Checkout Modal (TEST MODE / NO REAL CHARGE)
 *   - Per-product real cloud run (DXF/CSV upload or preset) + real ReportLab PDF / CSV downloads
 *   - Graceful automatic offline fallback if API is unreachable
 */
(function () {
  const API_BASE = "https://vps.chuktaiwai.com/techathon-api";
  const TOKEN_KEY = "techathon_api_token_v2";
  const PRODUCT = document.currentScript?.dataset?.product || "hub";

  const PRODUCT_META = {
    planproof: { name: "PlanProof HK SME Pro", price: "HK$1,800/mo", accept: ".dxf", fileLabel: "Upload .dxf to Live VPS ezdxf Solver" },
    rosterproof: { name: "RosterProof HK Pro", price: "HK$1,200/mo", accept: ".csv", fileLabel: "Upload Staff .csv to Live VPS HiGHS MILP" },
    greenledger: { name: "GreenLedger HK v2 Pro (HK$24,000/yr)", price: "HK$2,000/mo", accept: ".csv", fileLabel: "Upload Load .csv to Live VPS HiGHS MILP" },
    hub: { name: "HK Techathon+ 2027 Cloud Suite", price: "HK$1,200 - HK$2,000/mo" }
  };

  let state = {
    online: false,
    user: null,
    impact: null,
    lastReport: null,
    activeSessionId: null,
  };

  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
  }
  function setToken(t) {
    try {
      if (t) localStorage.setItem(TOKEN_KEY, t);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {}
  }

  async function apiFetch(path, opts = {}) {
    const headers = Object.assign({ "X-Demo-Mode": "true" }, opts.headers || {});
    const tok = getToken();
    if (tok) headers["Authorization"] = "Bearer " + tok;
    const res = await fetch(API_BASE + path, Object.assign({}, opts, { headers }));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = (data && data.detail && (data.detail.message || data.detail)) || ("HTTP " + res.status);
      const err = new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
      err.status = res.status;
      err.payload = data;
      throw err;
    }
    return data;
  }

  function injectStyles() {
    if (document.getElementById("cloud-bridge-css")) return;
    const style = document.createElement("style");
    style.id = "cloud-bridge-css";
    style.textContent = `
      .cb-bar {
        background: #f8fafc;
        border-bottom: 2px solid #0f172a;
        padding: 10px 20px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        font-size: 12.5px;
        color: #0f172a;
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
      }
      .cb-group { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      .cb-badge {
        display: inline-flex; align-items: center; gap: 6px;
        padding: 3px 10px; border-radius: 999px; font-weight: 800; font-size: 11.5px;
      }
      .cb-online { background: #d1fae5; color: #065f46; border: 1px solid #34d399; }
      .cb-offline { background: #fef3c7; color: #92400e; border: 1px solid #f59e0b; }
      .cb-dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; display: inline-block; }
      .cb-impact-pill {
        background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px;
        padding: 4px 10px; font-size: 12px; font-weight: 700; color: #0f172a;
      }
      .cb-btn {
        padding: 5px 11px; border-radius: 7px; border: 1.5px solid #0f172a;
        background: #ffffff; color: #0f172a; font-size: 12px; font-weight: 700; cursor: pointer;
        text-decoration: none; display: inline-block;
      }
      .cb-btn:hover { background: #0f172a; color: #ffffff; }
      .cb-btn-accent { background: #0369a1; color: #ffffff; border-color: #0369a1; }
      .cb-btn-accent:hover { background: #075985; border-color: #075985; }
      .cb-btn-pro { background: #047857; color: #ffffff; border-color: #047857; }
      .cb-panel {
        max-width: 1320px; margin: 16px auto 0; padding: 14px 18px;
        background: #f0f9ff; border: 1.5px solid #0369a1; border-radius: 12px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      .cb-panel-head {
        display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;
        margin-bottom: 10px;
      }
      .cb-panel-title { font-size: 14px; font-weight: 800; color: #0f172a; }
      .cb-result {
        background: #ffffff; border: 1px solid #cbd5e1; border-radius: 9px;
        padding: 12px 14px; font-size: 12.5px; color: #0f172a; margin-top: 10px;
      }
      .cb-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; margin-top: 8px; }
      .cb-kpi { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 10px; }
      .cb-kpi .k { font-size: 10.5px; text-transform: uppercase; font-weight: 700; color: #475569; }
      .cb-kpi .v { font-size: 15px; font-weight: 800; color: #0f172a; margin-top: 2px; }
      .cb-modal-bg {
        position: fixed; inset: 0; background: rgba(15,23,42,0.55); z-index: 9999;
        display: none; align-items: center; justify-content: center; padding: 16px;
      }
      .cb-modal-bg.open { display: flex; }
      .cb-modal {
        background: #ffffff; border: 2px solid #0f172a; border-radius: 14px;
        max-width: 460px; width: 100%; padding: 20px; color: #0f172a;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      .cb-modal h3 { font-size: 17px; font-weight: 800; margin-bottom: 8px; }
      .cb-input {
        width: 100%; padding: 8px 10px; border: 1.5px solid #cbd5e1; border-radius: 7px;
        font-size: 13px; margin-bottom: 10px;
      }
      .cb-test-tag {
        display: inline-block; background: #fef3c7; color: #92400e; border: 1px solid #f59e0b;
        padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 800; margin-bottom: 10px;
      }
    `;
    document.head.appendChild(style);
  }

  function buildUI() {
    injectStyles();
    const topBar = document.querySelector(".top-bar, .top-banner");

    // 1. Live Cloud Status + Impact + Auth Bar
    const bar = document.createElement("div");
    bar.className = "cb-bar";
    bar.id = "cloud-bridge-bar";
    bar.innerHTML = `
      <div class="cb-group">
        <span id="cb-status-badge" class="cb-badge cb-offline"><span class="cb-dot"></span>Checking Live Cloud Solver...</span>
        <span class="cb-impact-pill" id="cb-impact-counter">Live SQLite Impact: loading...</span>
      </div>
      <div class="cb-group">
        <span id="cb-user-status" style="font-weight:700;color:#475569;">Guest Demo Mode</span>
        <button class="cb-btn" id="cb-btn-auth">Sign In / Trial</button>
        <button class="cb-btn cb-btn-pro" id="cb-btn-upgrade">Upgrade (Stripe Test Mode)</button>
      </div>
    `;
    if (topBar && topBar.parentNode) {
      topBar.parentNode.insertBefore(bar, topBar.nextSibling);
    } else {
      document.body.prepend(bar);
    }

    // 2. Product-specific Live VPS Solver & Report Panel (on product pages)
    if (PRODUCT !== "hub") {
      const meta = PRODUCT_META[PRODUCT];
      const wrap = document.querySelector(".wrap, .container") || document.body;
      const panel = document.createElement("div");
      panel.className = "cb-panel";
      panel.id = "cloud-solver-panel";
      panel.innerHTML = `
        <div class="cb-panel-head">
          <div>
            <div class="cb-panel-title">Live Production Cloud Solver (HostBRR VPS FastAPI &mdash; ${meta.name})</div>
            <div style="font-size:12px;color:#475569;" id="cb-engine-sub">Runs real server-side Python ezdxf / SciPy HiGHS MILP, persists SQLite impact telemetry, and generates downloadable ReportLab PDF reports.</div>
          </div>
          <div class="cb-group">
            ${PRODUCT === "planproof" ? `<a class="cb-btn" href="${API_BASE}/planproof/sample.dxf" download>Download Sample .dxf</a>` : ""}
            <input type="file" id="cb-file-input" accept="${meta.accept}" style="display:none">
            <button class="cb-btn" id="cb-btn-upload">${meta.fileLabel}</button>
            <button class="cb-btn cb-btn-accent" id="cb-btn-run">Run Live VPS Solver Now</button>
          </div>
        </div>
        <div class="cb-result" id="cb-result-box">
          Click <strong>Run Live VPS Solver Now</strong> or upload a real file to execute on <code>https://vps.chuktaiwai.com/techathon-api/</code>.
        </div>
      `;
      const headerRow = wrap.querySelector(".header-row, header");
      if (headerRow && headerRow.parentNode) {
        headerRow.parentNode.insertBefore(panel, headerRow.nextSibling);
      } else {
        wrap.prepend(panel);
      }

      document.getElementById("cb-btn-upload").onclick = () => document.getElementById("cb-file-input").click();
      document.getElementById("cb-file-input").onchange = (e) => {
        const f = e.target.files[0];
        if (f) runCloudSolver(f);
      };
      document.getElementById("cb-btn-run").onclick = () => runCloudSolver(null);
    }

    // 3. Auth & Stripe Test Mode Modal
    const modalBg = document.createElement("div");
    modalBg.className = "cb-modal-bg";
    modalBg.id = "cb-modal-bg";
    modalBg.innerHTML = `
      <div class="cb-modal" id="cb-modal-body"></div>
    `;
    modalBg.onclick = (e) => { if (e.target === modalBg) closeModal(); };
    document.body.appendChild(modalBg);

    document.getElementById("cb-btn-auth").onclick = openAuthModal;
    document.getElementById("cb-btn-upgrade").onclick = openUpgradeModal;
  }

  function closeModal() {
    document.getElementById("cb-modal-bg").classList.remove("open");
  }

  function renderUserStatus() {
    const el = document.getElementById("cb-user-status");
    const authBtn = document.getElementById("cb-btn-auth");
    if (!state.user) {
      el.textContent = "Guest Demo Mode (1-Click Ready)";
      authBtn.textContent = "Sign In / Register";
      return;
    }
    const u = state.user;
    const q = PRODUCT !== "hub" ? u.quota[PRODUCT] : `PP:${u.quota.planproof} RP:${u.quota.rosterproof} GL:${u.quota.greenledger}`;
    el.innerHTML = `<strong>${u.email}</strong> &bull; Plan: <strong>${u.plan_tier}</strong> &bull; Quota: <strong>${q}</strong>`;
    authBtn.textContent = "Account / Logout";
  }

  function renderImpact() {
    const el = document.getElementById("cb-impact-counter");
    if (!state.impact) return;
    const im = state.impact;
    el.textContent = `Live Impact DB: ${im.total_runs} runs | ${im.total_hours_saved} hrs saved | ${im.total_compliance_flags_caught} flags caught | ${im.total_co2_kg_saved} kg CO2e saved`;
  }

  function openAuthModal() {
    const box = document.getElementById("cb-modal-body");
    if (state.user) {
      const u = state.user;
      box.innerHTML = `
        <h3>Cloud Account &amp; Trial Quota</h3>
        <p style="font-size:13px;margin-bottom:10px;">Signed in as <strong>${u.email}</strong></p>
        <div class="cb-grid" style="margin-bottom:14px;">
          <div class="cb-kpi"><div class="k">Plan Tier</div><div class="v">${u.plan_tier}</div></div>
          <div class="cb-kpi"><div class="k">PlanProof Quota</div><div class="v">${u.quota.planproof}</div></div>
          <div class="cb-kpi"><div class="k">RosterProof Quota</div><div class="v">${u.quota.rosterproof}</div></div>
          <div class="cb-kpi"><div class="k">GreenLedger Quota</div><div class="v">${u.quota.greenledger}</div></div>
        </div>
        ${u.stripe_subscription_id ? `<p style="font-size:12px;color:#047857;margin-bottom:10px;">Stripe Test Subscription: <code>${u.stripe_subscription_id}</code></p>` : ""}
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button class="cb-btn" id="cb-m-logout">Sign Out</button>
          <button class="cb-btn cb-btn-accent" id="cb-m-close">Close</button>
        </div>
      `;
      document.getElementById("cb-m-logout").onclick = () => {
        setToken("");
        state.user = null;
        renderUserStatus();
        closeModal();
      };
      document.getElementById("cb-m-close").onclick = closeModal;
    } else {
      box.innerHTML = `
        <h3>Sign In or Create Free Trial Account</h3>
        <p style="font-size:12.5px;color:#475569;margin-bottom:10px;">New accounts receive 3 free cloud trial runs per product backed by SQLite on HostBRR VPS.</p>
        <input class="cb-input" id="cb-email" type="email" placeholder="judge@hktechathon.hk" value="judge@techathon.hk">
        <input class="cb-input" id="cb-pass" type="password" placeholder="Password (min 4 chars)" value="Techathon2027!">
        <div id="cb-auth-msg" style="font-size:12px;color:#b91c1c;margin-bottom:10px;"></div>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button class="cb-btn" id="cb-do-reg">Register (3 Free Runs)</button>
          <button class="cb-btn cb-btn-accent" id="cb-do-login">Log In</button>
        </div>
      `;
      const doAuth = async (path) => {
        const email = document.getElementById("cb-email").value.trim();
        const password = document.getElementById("cb-pass").value;
        const msg = document.getElementById("cb-auth-msg");
        msg.textContent = "Connecting to VPS...";
        try {
          const data = await apiFetch(path, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
          });
          setToken(data.token);
          state.user = data.user;
          renderUserStatus();
          closeModal();
        } catch (err) {
          msg.textContent = err.message;
        }
      };
      document.getElementById("cb-do-reg").onclick = () => doAuth("/auth/register");
      document.getElementById("cb-do-login").onclick = () => doAuth("/auth/login");
    }
    document.getElementById("cb-modal-bg").classList.add("open");
  }

  function openUpgradeModal() {
    const box = document.getElementById("cb-modal-body");
    const defaultProd = PRODUCT === "hub" ? "planproof" : PRODUCT;
    box.innerHTML = `
      <span class="cb-test-tag">STRIPE TEST MODE / NO REAL CHARGE</span>
      <h3>Unlock Unlimited Cloud Pro Plan</h3>
      <p style="font-size:12.5px;color:#475569;margin-bottom:10px;">Simulates Stripe Checkout + Webhook on HostBRR VPS and upgrades your SQLite account to <code>pro_test</code> with unlimited solver runs.</p>
      <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Select Product Subscription:</label>
      <select class="cb-input" id="cb-up-prod">
        <option value="planproof" ${defaultProd === "planproof" ? "selected" : ""}>PlanProof HK SME Pro — HK$1,800/mo</option>
        <option value="rosterproof" ${defaultProd === "rosterproof" ? "selected" : ""}>RosterProof HK Pro — HK$1,200/mo</option>
        <option value="greenledger" ${defaultProd === "greenledger" ? "selected" : ""}>GreenLedger HK v2 Pro (HK$24,000/yr) — HK$2,000/mo</option>
      </select>
      <div id="cb-up-msg" style="font-size:12px;color:#0f172a;margin-bottom:10px;background:#f8fafc;padding:8px;border-radius:6px;">Ready to create Stripe Test Checkout Session.</div>
      <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">
        <button class="cb-btn" id="cb-up-close">Close</button>
        <button class="cb-btn cb-btn-pro" id="cb-up-go">Simulate Stripe Test Checkout</button>
      </div>
    `;
    document.getElementById("cb-up-close").onclick = closeModal;
    document.getElementById("cb-up-go").onclick = async () => {
      const prod = document.getElementById("cb-up-prod").value;
      const msg = document.getElementById("cb-up-msg");
      msg.textContent = "Creating Stripe Test-Mode session...";
      try {
        const cs = await apiFetch("/billing/create-checkout-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ product: prod })
        });
        msg.innerHTML = `Session <code>${cs.session_id}</code> created (${cs.notice}). Completing test webhook...`;
        const wh = await apiFetch("/billing/webhook", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "checkout.session.completed", session_id: cs.session_id })
        });
        if (wh.user) state.user = wh.user;
        renderUserStatus();
        msg.innerHTML = `<strong style="color:#047857;">UPGRADED TO PRO_TEST (TEST MODE / NO REAL CHARGE)!</strong><br>Subscription ID: <code>${wh.stripe_subscription_id}</code><br><a href="${cs.checkout_url}" target="_blank" style="color:#0369a1;">View Test Checkout Receipt</a>`;
      } catch (err) {
        msg.innerHTML = `<span style="color:#b91c1c;">${err.message}</span>`;
      }
    };
    document.getElementById("cb-modal-bg").classList.add("open");
  }

  async function runCloudSolver(fileObj) {
    const box = document.getElementById("cb-result-box");
    box.innerHTML = "Executing live Python solver on HostBRR VPS (<code>vps.chuktaiwai.com/techathon-api</code>)...";
    try {
      let data;
      if (PRODUCT === "planproof") {
        if (fileObj) {
          const fd = new FormData();
          fd.append("file", fileObj);
          data = await apiFetch("/planproof/analyze", { method: "POST", body: fd });
        } else {
          data = await apiFetch("/planproof/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ preset: "fail_corridor_sdu" })
          });
        }
        const m = data.measurements || {};
        box.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div><strong>Solver Engine:</strong> <code>${data.solver_engine}</code> &bull; File: <strong>${data.filename}</strong> &bull; Latency: <strong>${data.latency_ms} ms</strong></div>
            <div class="cb-group">
              <a class="cb-btn cb-btn-accent" href="${data.pdf_url}" target="_blank" download>Download PDF Compliance Report</a>
            </div>
          </div>
          <div class="cb-grid">
            <div class="cb-kpi"><div class="k">Statutory Flags Caught</div><div class="v" style="color:#b91c1c;">${data.compliance_issues_caught} / 5</div></div>
            <div class="cb-kpi"><div class="k">Dead-End Walkable</div><div class="v">${m.deadend_walkable_mm ?? "N/A"} mm</div></div>
            <div class="cb-kpi"><div class="k">Corridor After Swing</div><div class="v">${m.min_corridor_clear_after_swing_mm ?? "N/A"} mm</div></div>
            <div class="cb-kpi"><div class="k">SDU Net Area (Cap. 658)</div><div class="v">${m.min_sdu_net_area_m2 ?? "N/A"} m2</div></div>
            <div class="cb-kpi"><div class="k">Report ID</div><div class="v"><code>${data.report_id}</code></div></div>
          </div>
        `;
      } else if (PRODUCT === "rosterproof") {
        if (fileObj) {
          const fd = new FormData();
          fd.append("file", fileObj);
          data = await apiFetch("/rosterproof/optimize", { method: "POST", body: fd });
        } else {
          data = await apiFetch("/rosterproof/optimize", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ preset: "hk_fb_mongkok" })
          });
        }
        const a = data.audit || {};
        box.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div><strong>Solver Engine:</strong> <code>${data.solver_engine}</code> &bull; Status: <strong style="color:#047857;">${data.status}</strong> &bull; Latency: <strong>${data.latency_ms} ms</strong></div>
            <div class="cb-group">
              <a class="cb-btn" href="${data.csv_url}" target="_blank" download>Download Roster .csv</a>
              <a class="cb-btn cb-btn-accent" href="${data.pdf_url}" target="_blank" download>Download PDF Certificate</a>
            </div>
          </div>
          <div class="cb-grid">
            <div class="cb-kpi"><div class="k">Cap. 57 / 468 Violations</div><div class="v" style="color:#047857;">${a.total_violations ?? 0}</div></div>
            <div class="cb-kpi"><div class="k">28-Day Optimal Wage</div><div class="v">HK$${Number(a.total_wage_cost_hkd || 0).toLocaleString()}</div></div>
            <div class="cb-kpi"><div class="k">Optimality Gap</div><div class="v">${data.optimality_gap_pct}%</div></div>
            <div class="cb-kpi"><div class="k">Statutory Risk Avoided</div><div class="v">HK$${Number(data.statutory_risk_avoided_hkd || 0).toLocaleString()}</div></div>
            <div class="cb-kpi"><div class="k">Report ID</div><div class="v"><code>${data.report_id}</code></div></div>
          </div>
        `;
      } else if (PRODUCT === "greenledger") {
        if (fileObj) {
          const fd = new FormData();
          fd.append("file", fileObj);
          fd.append("tariff", "CLP_Bulk");
          fd.append("pf", "0.86");
          data = await apiFetch("/greenledger/optimize", { method: "POST", body: fd });
        } else {
          data = await apiFetch("/greenledger/optimize", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ archetype: "office_clp_bulk" })
          });
        }
        box.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div><strong>Solver Engine:</strong> <code>${data.solver_engine}</code> &bull; Tariff: <strong>${data.tariff}</strong> &bull; Solve: <strong>${data.solve_time_ms} ms</strong></div>
            <div class="cb-group">
              <a class="cb-btn cb-btn-accent" href="${data.pdf_url}" target="_blank" download>Download Cap. 610 PDF Report</a>
            </div>
          </div>
          <div class="cb-grid">
            <div class="cb-kpi"><div class="k">Monthly Saving</div><div class="v" style="color:#047857;">HK$${Number(data.monthly_saving_hkd || 0).toLocaleString()} (${data.saving_pct}%)</div></div>
            <div class="cb-kpi"><div class="k">Peak kVA Shaved</div><div class="v">-${data.peak_kva_cut} kVA</div></div>
            <div class="cb-kpi"><div class="k">Energy / CO2e Saved</div><div class="v">${data.kwh_saved} kWh / ${data.co2_kg_saved} kg</div></div>
            <div class="cb-kpi"><div class="k">Comfort Violation</div><div class="v">${data.comfort_violation_c_hours} C-h</div></div>
            <div class="cb-kpi"><div class="k">Report ID</div><div class="v"><code>${data.report_id}</code></div></div>
          </div>
        `;
      }
      state.lastReport = data;
      await refreshCloudState();
    } catch (err) {
      box.innerHTML = `<strong style="color:#b45309;">Cloud Solver Notice:</strong> ${err.message} (Local in-browser deterministic fallback remains active below.)`;
    }
  }

  async function refreshCloudState() {
    const badge = document.getElementById("cb-status-badge");
    try {
      const h = await apiFetch("/health");
      state.online = !!h.ok;
      badge.className = "cb-badge cb-online";
      badge.innerHTML = `<span class="cb-dot"></span>Connected to Live Cloud Solver (${h.solver_engine || "VPS FastAPI"})`;
      const imp = await apiFetch("/impact/summary");
      state.impact = imp;
      renderImpact();
      if (getToken()) {
        try {
          const me = await apiFetch("/auth/me");
          state.user = me.user;
        } catch {
          setToken("");
          state.user = null;
        }
      }
      renderUserStatus();
    } catch (err) {
      state.online = false;
      badge.className = "cb-badge cb-offline";
      badge.innerHTML = `<span class="cb-dot"></span>Offline Local Fallback Active`;
      document.getElementById("cb-impact-counter").textContent = "Live Impact DB: offline (local deterministic engine ready)";
    }
  }

  async function init() {
    buildUI();
    await refreshCloudState();
    if (state.online && PRODUCT !== "hub") {
      // Auto-run once on page load so judges immediately see real VPS solver output + PDF button
      await runCloudSolver(null);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
