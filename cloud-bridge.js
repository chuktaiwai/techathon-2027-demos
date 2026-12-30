/**
 * cloud-bridge.js
 * Shared live cloud bridge for HK Techathon+ 2027 web apps.
 * Connects Hub, PlanProof, RosterProof, and GreenLedger to our Live Cloud Math Engine:
 *   https://vps.chuktaiwai.com/techathon-api/
 */
(function () {
  const API_BASE = "https://vps.chuktaiwai.com/techathon-api";
  const TOKEN_KEY = "techathon_api_token_v2";
  const PRODUCT = document.currentScript?.dataset?.product || "hub";

  const PRODUCT_META = {
    planproof: {
      name: "PlanProof HK (Solo AP HK$299/mo | SME Studio HK$899/mo)",
      price: "HK$299/mo (Solo AP / Designer) | HK$899/mo (SME Studio, up to 5 seats)",
      accept: ".dxf,.pdf,.png,.jpg,.jpeg,.webp",
      fileLabel: "Upload Floor Plan (.dxf / .pdf / .png / .jpg)",
      defaultPreset: "V10",
      defaultLabel: "Subdivided Flat Bay-Window & UBW Trap (7.87 m2 < 8.00 m2 Limit)",
    },
    rosterproof: {
      name: "RosterProof HK SME (HK$399/mo)",
      price: "HK$399.00/mo",
      accept: ".csv",
      fileLabel: "Upload Staff .csv to Live Cloud Planner",
      defaultPreset: "HK_FB_07",
      defaultLabel: "Kwun Tong 14-Staff Dim Sum Shop (68-Hour Part-Time Trap)",
    },
    greenledger: {
      name: "GreenLedger HK Pro (HK$24,000/yr)",
      price: "HK$2,000.00/mo",
      accept: ".csv",
      fileLabel: "Upload Load .csv to Live Cloud Saver",
      defaultPreset: "office_clp_bulk",
      defaultLabel: "Office Building - CLP Bulk Plan",
    },
    hub: {
      name: "HK Techathon+ 2027 Cloud Suite",
      price: "HK$299 - HK$2,000/mo",
    },
  };

  const CB_I18N = {
    en: {
      checking: "Checking Live Cloud Server...",
      connected: (eng) => `Connected to Live Cloud Solver (${eng})`,
      offline: "Offline Local Mode Active",
      impactLoading: "Live Impact Counter: loading...",
      impactOffline: "Live Impact Counter: offline (local exact-math engine ready)",
      impactText: (im) =>
        `Live Impact Counter: ${im.total_runs} runs | ${im.total_hours_saved} hrs saved | ${im.total_compliance_flags_caught} flags caught | ${im.total_co2_kg_saved} kg CO2 saved`,
      guest: "Guest Demo Mode (1-Click Ready)",
      signIn: "Sign In / Register",
      account: "Account / Logout",
      upgrade: "Upgrade (Test Mode)",
      planLabel: "Plan",
      quotaLabel: "Quota",
      tierPro: "Test Pro Mode",
      tierFree: "Free Trial",
      unlimited: "Unlimited",
      planproofUploadBtn: "Upload Floor Plan (.dxf / .pdf / .png / .jpg)",
      planproofEngineSub: "Upload CAD (.dxf), Hong Kong floor plan PDFs (.pdf), or hand-drawn/photographed sketches (.png/.jpg), or run a preset below.",
      planproofReadyPrompt: (label) =>
        `Click <strong>Run Live Cloud Check</strong> or upload CAD (.dxf), a Hong Kong floor plan PDF (.pdf), or a hand-drawn/photographed sketch (.png/.jpg) to check <strong>${label}</strong>.`,
    },
    "zh-hk": {
      checking: "正在連線至雲端伺服器...",
      connected: () => "已連線至即時雲端運算引擎",
      offline: "已切換至本地離線模式",
      impactLoading: "即時使用統計：載入中...",
      impactOffline: "即時使用統計：離線（本地精算引擎就緒）",
      impactText: (im) =>
        `即時使用統計：${im.total_runs} 次運算 | 節省 ${im.total_hours_saved} 小時 | 攔截 ${im.total_compliance_flags_caught} 項違規 | 減排 ${im.total_co2_kg_saved} 公斤二氧化碳`,
      guest: "訪客示範模式（一鍵即用）",
      signIn: "登入 / 註冊",
      account: "帳戶 / 登出",
      upgrade: "升級（測試模式）",
      planLabel: "方案",
      quotaLabel: "配額",
      tierPro: "測試專業版",
      tierFree: "免費試用",
      unlimited: "無限次",
      planproofUploadBtn: "上載平面圖 (.dxf / .pdf / .png / .jpg)",
      planproofEngineSub: "可上載 CAD (.dxf)、香港平面圖 PDF (.pdf)，或手繪／拍攝草圖 (.png/.jpg)，亦可直接測試下方範例。",
      planproofReadyPrompt: (label) =>
        `點擊 <strong>Run Live Cloud Check</strong>，或上載 CAD (.dxf)、香港平面圖 PDF (.pdf) 或手繪／拍攝草圖 (.png/.jpg) 以檢查 <strong>${label}</strong>。`,
    },
    "zh-cn": {
      checking: "正在连接至云服务器...",
      connected: () => "已连接至实时云端运算引擎",
      offline: "已切换至本地离线模式",
      impactLoading: "实时使用统计：加载中...",
      impactOffline: "实时使用统计：离线（本地精算引擎就绪）",
      impactText: (im) =>
        `实时使用统计：${im.total_runs} 次运算 | 节省 ${im.total_hours_saved} 小时 | 拦截 ${im.total_compliance_flags_caught} 项违规 | 减排 ${im.total_co2_kg_saved} 公斤二氧化碳`,
      guest: "访客演示模式（一键即用）",
      signIn: "登录 / 注册",
      account: "账户 / 登出",
      upgrade: "升级（测试模式）",
      planLabel: "方案",
      quotaLabel: "配额",
      tierPro: "测试专业版",
      tierFree: "免费试用",
      unlimited: "无限次",
      planproofUploadBtn: "上传平面图 (.dxf / .pdf / .png / .jpg)",
      planproofEngineSub: "可上传 CAD (.dxf)、香港平面图 PDF (.pdf)，或手绘／拍摄草图 (.png/.jpg)，也可直接测试下方样例。",
      planproofReadyPrompt: (label) =>
        `点击 <strong>Run Live Cloud Check</strong>，或上传 CAD (.dxf)、香港平面图 PDF (.pdf) 或手绘／拍摄草图 (.png/.jpg) 以检查 <strong>${label}</strong>。`,
    },
  };

  let state = {
    online: false,
    engineName: "Live Cloud Math Engine",
    user: null,
    impact: null,
    lastReport: null,
    lang: "en",
    preset: PRODUCT_META[PRODUCT]?.defaultPreset || null,
    scenarioLabel: PRODUCT_META[PRODUCT]?.defaultLabel || "",
  };

  function t() {
    return CB_I18N[state.lang] || CB_I18N.en;
  }

  function fmtHkd(val) {
    const num = Number(val || 0);
    const clean = Number.isFinite(num) ? Math.max(0, num) : 0;
    return "HK$" + clean.toLocaleString("en-HK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatPlanTier(tier) {
    const tr = t();
    if (tier === "pro_test") return tr.tierPro;
    if (tier === "free_trial") return tr.tierFree;
    return tier || tr.tierFree;
  }

  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
  }
  function setToken(tok) {
    try {
      if (tok) localStorage.setItem(TOKEN_KEY, tok);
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
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang TC", "Microsoft JhengHei", "PingFang SC", "Microsoft YaHei", sans-serif;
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
        max-width: 1320px; margin: 16px auto 16px; padding: 14px 18px;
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
      .cb-step1 {
        margin-top: 12px; padding: 12px 14px; background: #f8fafc;
        border: 1.5px solid #0284c7; border-radius: 9px; font-size: 12px; color: #0f172a;
      }
      .cb-step2 {
        margin-top: 12px; padding: 12px 14px; background: #ffffff;
        border: 1.5px solid #0f172a; border-radius: 9px; font-size: 12px; color: #0f172a;
      }
      .cb-step-head {
        display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
        gap: 8px; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0;
      }
      .cb-step-title { font-size: 13.5px; font-weight: 800; color: #0f172a; }
      .cb-step1 .cb-step-title { color: #0369a1; }
      .cb-status-pill {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 3px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 800;
      }
      .cb-pill-ok { background: #d1fae5; color: #065f46; border: 1px solid #34d399; }
      .cb-pill-warn { background: #fef3c7; color: #92400e; border: 1px solid #f59e0b; }
      .cb-pill-fail { background: #fee2e2; color: #991b1b; border: 1px solid #f87171; }
      .cb-pill-na { background: #e2e8f0; color: #334155; border: 1px solid #94a3b8; }
      .cb-sub-label {
        margin-top: 10px; margin-bottom: 5px; font-size: 11px; font-weight: 800;
        text-transform: uppercase; letter-spacing: 0.02em; color: #475569;
      }
      .cb-chip-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
      .cb-chip {
        background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px;
        padding: 4px 8px; font-size: 11.5px; font-weight: 600; color: #0f172a;
      }
      .cb-chip-ok { background: #ecfdf5; border-color: #6ee7b7; color: #065f46; }
      .cb-chip-warn { background: #fffbeb; border-color: #fcd34d; color: #92400e; }
      .cb-chip-fail { background: #fef2f2; border-color: #fca5a5; color: #991b1b; }
      .cb-step1-warn {
        margin-top: 10px; padding: 8px 10px; background: #fef3c7;
        border: 1px solid #f59e0b; border-radius: 7px; color: #92400e; font-size: 12px;
      }
      .cb-step1-warn ul { margin: 4px 0 0 18px; padding: 0; }
      .cb-step1-warn li { margin-bottom: 3px; }
      .cb-step2-note {
        margin-bottom: 10px; padding: 8px 10px; border-radius: 7px; font-size: 12px; font-weight: 700;
      }
      .cb-step2-note-warn { background: #fef3c7; border: 1px solid #f59e0b; color: #92400e; }
      .cb-step2-note-na { background: #f1f5f9; border: 1px solid #94a3b8; color: #334155; }
      .cb-rule-mini-list {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 7px; margin-top: 10px;
      }
      .cb-rule-mini {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        padding: 7px 10px; border-radius: 7px; border: 1px solid #cbd5e1; background: #f8fafc; font-size: 11.5px;
      }
      .cb-rule-mini.pass { border-left: 4px solid #047857; }
      .cb-rule-mini.fail { border-left: 4px solid #b91c1c; background: #fff5f5; }
      .cb-rule-mini.na { border-left: 4px solid #94a3b8; }
    `;
    document.head.appendChild(style);
  }

  function escHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getStep1StatusInfo(data, ing, cc) {
    const raw = String(
      data?.step1_verification_status ||
      ing?.step1_verification_status ||
      cc?.step1_verification_status ||
      ""
    ).toUpperCase();
    const isFloorPlan = data?.is_floor_plan ?? ing?.is_floor_plan;
    const reviewRequired = Boolean(
      data?.review_required ?? ing?.review_required ?? ing?.needs_human_review ?? cc?.review_required ?? false
    );
    if (raw === "NON_FLOORPLAN_REJECTED" || isFloorPlan === false) {
      return { code: "NON_FLOORPLAN_REJECTED", label: "Not a Floor Plan", cls: "cb-pill-na", reviewRequired: false, isFloorPlan: false };
    }
    if (raw === "NEEDS_HUMAN_REVIEW" || reviewRequired) {
      return { code: "NEEDS_HUMAN_REVIEW", label: "Needs Human Check", cls: "cb-pill-warn", reviewRequired: true, isFloorPlan: true };
    }
    return { code: "VERIFIED_CONSENSUS", label: "Verified Agreement", cls: "cb-pill-ok", reviewRequired: false, isFloorPlan: true };
  }

  function formatRoleLabel(role) {
    const r = String(role || "").toLowerCase();
    if (r === "primary_family_1") return "AI Reader 1";
    if (r === "primary_family_2") return "AI Reader 2";
    if (r === "tie_breaker") return "Tie-Breaker AI";
    return "AI Reader";
  }

  function formatFieldLabel(key) {
    const map = {
      is_floor_plan: "Is Floor Plan",
      detected_units: "Scale / Units",
      rooms_count: "Room Count",
      doors_count: "Door Count",
      corridors_count: "Corridor Count",
      total_area_m2: "Total Area",
    };
    return map[key] || String(key).replace(/_/g, " ");
  }

  function formatConsensusVal(val) {
    const v = String(val || "").toUpperCase();
    if (v === "AGREED") return { text: "Agreed", cls: "cb-chip-ok" };
    if (v === "DISAGREED") return { text: "Disagreed", cls: "cb-chip-fail" };
    if (v === "SINGLE_MODEL_ONLY") return { text: "One Model Only", cls: "cb-chip-warn" };
    return { text: val || "Unknown", cls: "" };
  }

  function renderPlanProofStep1(data) {
    const ing = data?.step1_extraction || data?.step1_ingestion || {};
    const cc = data?.cross_check || ing?.cross_check || null;
    const statusInfo = getStep1StatusInfo(data, ing, cc);

    const fmtRaw = ing.input_format || ing.format || ing.source_type || (cc ? "Image / PDF" : "DXF");
    const fmtUpper = String(fmtRaw).toUpperCase();
    const isPdf = fmtUpper.includes("PDF") || ing.selected_pdf_page != null || data?.selected_pdf_page != null;
    const pageNum = ing.selected_pdf_page ?? data?.selected_pdf_page ?? ing.pdf_page ?? ing.selected_page;
    const totalPages = ing.total_pdf_pages ?? data?.total_pdf_pages ?? ing.total_pages ?? ing.page_count;
    const pageText = pageNum != null ? (totalPages ? `Page ${pageNum} of ${totalPages}` : `Page ${pageNum}`) : "N/A";
    const units = ing.detected_units || data?.detected_units || ing.scale_or_units || "Not stated";

    const agreePct = cc?.agreement_pct ?? ing?.cross_check_agreement_pct ?? ing?.agreement_pct;
    const lblGeom = ing?.label_vs_geometry_check || null;
    let agreeText = "Exact CAD Math";
    if (typeof agreePct === "number" && Number.isFinite(agreePct)) {
      agreeText = `${agreePct}%`;
    } else if (lblGeom && typeof lblGeom.relative_diff_pct === "number") {
      agreeText = lblGeom.mismatch_flagged
        ? `Mismatch (${lblGeom.relative_diff_pct}% diff)`
        : `Matched (${lblGeom.relative_diff_pct}% diff)`;
    }

    const rooms = Array.isArray(ing.rooms)
      ? ing.rooms
      : (Array.isArray(data?.rooms) ? data.rooms : []);
    const totalArea = ing.total_area_m2 ?? data?.total_area_m2 ?? data?.measurements?.total_area_m2;
    const totalAreaText = (typeof totalArea === "number" && Number.isFinite(totalArea) && totalArea > 0)
      ? `${totalArea.toFixed(2)} m2`
      : "N/A";

    // Checked By (AI models or CAD engine)
    const modelsUsed = Array.isArray(cc?.models_used)
      ? cc.models_used
      : (Array.isArray(ing?.models_used) ? ing.models_used : []);
    let checkerHtml = "";
    if (modelsUsed.length) {
      const chips = modelsUsed.map((m) => {
        const ok = String(m.status || "").toLowerCase() === "ok";
        const cls = ok ? "cb-chip cb-chip-ok" : "cb-chip cb-chip-fail";
        const roleLbl = formatRoleLabel(m.role);
        const modelName = m.model || m.family || "Vision AI";
        const detail = ok
          ? (m.is_floor_plan === false ? "Not floor plan" : `${m.rooms_count ?? 0} rooms`)
          : "Unavailable";
        return `<span class="${cls}"><strong>${escHtml(roleLbl)}:</strong> ${escHtml(modelName)} (${escHtml(detail)})</span>`;
      });
      if (cc?.pdf_text_layer_checked) {
        chips.push(`<span class="cb-chip cb-chip-ok"><strong>PDF Text Check:</strong> Checked printed text</span>`);
      }
      checkerHtml = `<div class="cb-sub-label">Checked By</div><div class="cb-chip-row">${chips.join("")}</div>`;
    } else {
      const cadChips = [`<span class="cb-chip cb-chip-ok"><strong>CAD Geometry Engine:</strong> Exact wall and shape reader</span>`];
      if (lblGeom) {
        const lCls = lblGeom.mismatch_flagged ? "cb-chip cb-chip-warn" : "cb-chip cb-chip-ok";
        const lStatus = lblGeom.mismatch_flagged ? "Mismatch flagged" : "Matches CAD walls";
        cadChips.push(
          `<span class="${lCls}"><strong>Printed Labels vs CAD Walls:</strong> Labels ${escHtml(lblGeom.printed_labels_sum_m2)} m2 vs CAD ${escHtml(lblGeom.cad_geometry_area_m2)} m2 (${escHtml(lblGeom.relative_diff_pct)}% diff, ${lStatus})</span>`
        );
      }
      checkerHtml = `<div class="cb-sub-label">Checked By</div><div class="cb-chip-row">${cadChips.join("")}</div>`;
    }

    // Per-field cross-check consensus
    const fieldConsensus = cc?.field_consensus || ing?.field_consensus || null;
    let consensusHtml = "";
    if (fieldConsensus && typeof fieldConsensus === "object" && Object.keys(fieldConsensus).length) {
      const fcChips = Object.entries(fieldConsensus).map(([k, v]) => {
        const f = formatConsensusVal(v);
        return `<span class="cb-chip ${f.cls}">${escHtml(formatFieldLabel(k))}: <strong>${escHtml(f.text)}</strong></span>`;
      });
      consensusHtml = `<div class="cb-sub-label">Field-by-Field Cross-Check</div><div class="cb-chip-row">${fcChips.join("")}</div>`;
    }

    // Extracted rooms
    const roomHtml = rooms.length
      ? `<div class="cb-sub-label">Rooms Read from Drawing</div><div class="cb-chip-row">${rooms.map((r, idx) => {
          const rName = r.name || r.label || r.room_name || r.id || `Room ${idx + 1}`;
          const rArea = r.area_m2 ?? r.net_area_m2 ?? r.area;
          const areaStr = (typeof rArea === "number" && Number.isFinite(rArea))
            ? `${rArea.toFixed(2)} m2`
            : (rArea != null ? `${rArea} m2` : "N/A");
          return `<span class="cb-chip">${escHtml(rName)}: <strong>${escHtml(areaStr)}</strong></span>`;
        }).join("")}</div>`
      : "";

    // Deduplicated plain-English warnings
    const warnSet = [];
    const addWarn = (msg) => {
      const s = String(msg || "").trim();
      if (s && !warnSet.includes(s)) warnSet.push(s);
    };
    (Array.isArray(cc?.disagreement_reasons) ? cc.disagreement_reasons : []).forEach(addWarn);
    (Array.isArray(ing?.disagreement_reasons) ? ing.disagreement_reasons : []).forEach(addWarn);
    (Array.isArray(ing?.warnings) ? ing.warnings : []).forEach(addWarn);
    if (lblGeom && lblGeom.mismatch_flagged && !warnSet.some((w) => w.toLowerCase().includes("printed"))) {
      addWarn(`Printed room area labels (${lblGeom.printed_labels_sum_m2} m2) differ from CAD wall area (${lblGeom.cad_geometry_area_m2} m2) by ${lblGeom.relative_diff_pct}%. Please check the drawing scale and labels.`);
    }
    const warnHtml = warnSet.length
      ? `<div class="cb-step1-warn"><strong>Warnings to Check:</strong><ul>${warnSet.map((w) => `<li>${escHtml(w)}</li>`).join("")}</ul></div>`
      : "";

    const summaryText = ing.plain_english_summary || data?.plain_english_summary || "";
    const summaryHtml = summaryText
      ? `<div style="margin-top:8px;color:#334155;font-size:12px;">${escHtml(summaryText)}</div>`
      : "";

    return `
      <div class="cb-step1">
        <div class="cb-step-head">
          <span class="cb-step-title">Step 1: Drawing Reading &amp; Multi-Model Cross-Check</span>
          <span class="cb-status-pill ${statusInfo.cls}">${escHtml(statusInfo.label)}</span>
        </div>
        <div class="cb-grid" style="margin-top:4px;">
          <div class="cb-kpi"><div class="k">File Type</div><div class="v" style="font-size:13.5px;">${escHtml(fmtUpper)}</div></div>
          ${isPdf ? `<div class="cb-kpi"><div class="k">PDF Page</div><div class="v" style="font-size:13.5px;">${escHtml(pageText)}</div></div>` : ""}
          <div class="cb-kpi"><div class="k">Cross-Check Agreement</div><div class="v" style="font-size:13.5px;">${escHtml(agreeText)}</div></div>
          <div class="cb-kpi"><div class="k">Scale / Units</div><div class="v" style="font-size:13.5px;">${escHtml(units)}</div></div>
          <div class="cb-kpi"><div class="k">Rooms Found</div><div class="v" style="font-size:13.5px;">${rooms.length}</div></div>
          <div class="cb-kpi"><div class="k">Total Area</div><div class="v" style="font-size:13.5px;">${escHtml(totalAreaText)}</div></div>
        </div>
        ${checkerHtml}
        ${consensusHtml}
        ${summaryHtml}
        ${roomHtml}
        ${warnHtml}
      </div>
    `;
  }

  function renderPlanProofStep2(data) {
    const ing = data?.step1_extraction || data?.step1_ingestion || {};
    const cc = data?.cross_check || ing?.cross_check || null;
    const statusInfo = getStep1StatusInfo(data, ing, cc);
    const m = data?.measurements || {};
    const v = data?.violations || {};
    const checks = data?.compliance?.checks || ing?.compliance?.checks || null;
    const issues = Number(data?.compliance_issues_caught || 0);

    let verdict = String(data?.compliance_verdict || data?.compliance?.overall_status || "").toUpperCase();
    if (!verdict) {
      verdict = statusInfo.isFloorPlan ? (issues > 0 ? "FAIL" : "PASS") : "N/A";
    }
    const verdictCls = verdict === "PASS" ? "cb-pill-ok" : (verdict === "FAIL" ? "cb-pill-fail" : "cb-pill-na");
    const verdictColor = verdict === "PASS" ? "#047857" : (verdict === "FAIL" ? "#b91c1c" : "#475569");

    let noteHtml = "";
    if (!statusInfo.isFloorPlan) {
      noteHtml = `<div class="cb-step2-note cb-step2-note-na">This file is not a floor plan, so Hong Kong building rules do not apply (marked N/A).</div>`;
    } else if (statusInfo.reviewRequired) {
      noteHtml = `<div class="cb-step2-note cb-step2-note-warn">Step 1 flagged "Needs Human Check". Please double-check the room measurements and labels above before relying on these rule results.</div>`;
    }

    const fmtMm = (val) => (typeof val === "number" && Number.isFinite(val) ? `${Math.round(val)} mm` : "N/A");
    const fmtM2 = (val) => (typeof val === "number" && Number.isFinite(val) ? `${val.toFixed(2)} m2` : "N/A");

    const ruleStatus = (checkObj, violBool, hasMeasurement) => {
      if (!statusInfo.isFloorPlan) return "na";
      if (checkObj && checkObj.status) {
        const s = String(checkObj.status).toUpperCase();
        if (s === "FAIL") return "fail";
        if (s === "PASS") return "pass";
        return "na";
      }
      if (violBool) return "fail";
      return hasMeasurement ? "pass" : "na";
    };

    const ruleRows = [
      {
        name: "Dead-End Exit Path (FS Code 2011)",
        st: ruleStatus(checks?.fire_safety_deadend, v.FS_B11_2_DEADEND, m.deadend_walkable_mm != null),
        val: fmtMm(m.deadend_walkable_mm),
      },
      {
        name: "Total Exit Travel Path (FS Code 2011)",
        st: ruleStatus(null, v.FS_B11_3_TOTAL, m.total_walkable_mm != null),
        val: fmtMm(m.total_walkable_mm),
      },
      {
        name: "Open-Door Hallway Width (FS Code 2011)",
        st: ruleStatus(checks?.fire_safety_corridor_width, v.FS_B2_CORRIDOR_SWING, m.min_corridor_clear_after_swing_mm != null),
        val: fmtMm(m.min_corridor_clear_after_swing_mm),
      },
      {
        name: "Wheelchair Space & Door Width (BFA 2008)",
        st: ruleStatus(checks?.bfa_door_width, v.BFA_DIV9_TURNING, m.max_inscribed_turning_square_mm != null || m.min_door_clear_width_mm != null),
        val: m.min_door_clear_width_mm != null ? fmtMm(m.min_door_clear_width_mm) : fmtMm(m.max_inscribed_turning_square_mm),
      },
      {
        name: "Subdivided Flat Min Area >= 8.00 m2 (Cap. 658)",
        st: ruleStatus(checks?.cap658_min_area, v.BHU_CAP658_AREA, m.min_sdu_net_area_m2 != null),
        val: fmtM2(m.min_sdu_net_area_m2),
      },
    ];

    const rulesHtml = `<div class="cb-rule-mini-list">${ruleRows.map((r) => {
      const badgeCls = r.st === "pass" ? "cb-pill-ok" : (r.st === "fail" ? "cb-pill-fail" : "cb-pill-na");
      const badgeTxt = r.st === "pass" ? "PASS" : (r.st === "fail" ? "FAIL" : "N/A");
      return `
        <div class="cb-rule-mini ${r.st}">
          <div><strong>${escHtml(r.name)}</strong><div style="color:#475569;font-size:11px;">Measured: ${escHtml(r.val)}</div></div>
          <span class="cb-status-pill ${badgeCls}">${badgeTxt}</span>
        </div>
      `;
    }).join("")}</div>`;

    return `
      <div class="cb-step2">
        <div class="cb-step-head">
          <span class="cb-step-title">Step 2: Hong Kong Building Rules Check</span>
          <span class="cb-status-pill ${verdictCls}">Verdict: ${escHtml(verdict)}</span>
        </div>
        ${noteHtml}
        <div class="cb-grid" style="margin-top:4px;">
          <div class="cb-kpi"><div class="k">Compliance Verdict</div><div class="v" style="color:${verdictColor};">${escHtml(verdict)}</div></div>
          <div class="cb-kpi"><div class="k">Rules Failed</div><div class="v" style="color:${verdictColor};">${statusInfo.isFloorPlan ? `${issues} / 5` : "N/A"}</div></div>
          <div class="cb-kpi"><div class="k">Dead-End Path</div><div class="v">${escHtml(fmtMm(m.deadend_walkable_mm))}</div></div>
          <div class="cb-kpi"><div class="k">Open-Door Hallway</div><div class="v">${escHtml(fmtMm(m.min_corridor_clear_after_swing_mm))}</div></div>
          <div class="cb-kpi"><div class="k">Flat Net Area</div><div class="v">${escHtml(fmtM2(m.min_sdu_net_area_m2))}</div></div>
        </div>
        ${rulesHtml}
      </div>
    `;
  }

  function renderReadyPrompt() {
    const box = document.getElementById("cb-result-box");
    if (!box) return;
    const tr = t();
    const label = escHtml(state.scenarioLabel || PRODUCT_META[PRODUCT]?.defaultLabel || "Current Scenario");
    if (PRODUCT === "planproof" && typeof tr.planproofReadyPrompt === "function") {
      box.innerHTML = tr.planproofReadyPrompt(label);
      return;
    }
    box.innerHTML = `Click <strong>Run Live Cloud Check</strong> or upload a file to run the cloud solver on the currently selected scenario (<strong>${label}</strong>).`;
  }

  function renderStatusBadge() {
    const badge = document.getElementById("cb-status-badge");
    if (!badge) return;
    const tr = t();
    if (state.online) {
      badge.className = "cb-badge cb-online";
      badge.innerHTML = `<span class="cb-dot"></span>${tr.connected(state.engineName)}`;
    } else {
      badge.className = "cb-badge cb-offline";
      badge.innerHTML = `<span class="cb-dot"></span>${tr.offline}`;
    }
  }

  function renderImpact() {
    const el = document.getElementById("cb-impact-counter");
    if (!el) return;
    const tr = t();
    if (!state.online) {
      el.textContent = tr.impactOffline;
      return;
    }
    if (!state.impact) {
      el.textContent = tr.impactLoading;
      return;
    }
    el.textContent = tr.impactText(state.impact);
  }

  function renderUserStatus() {
    const el = document.getElementById("cb-user-status");
    const authBtn = document.getElementById("cb-btn-auth");
    const upBtn = document.getElementById("cb-btn-upgrade");
    if (!el || !authBtn) return;
    const tr = t();
    if (upBtn) upBtn.textContent = tr.upgrade;
    if (!state.user) {
      el.textContent = tr.guest;
      authBtn.textContent = tr.signIn;
      return;
    }
    const u = state.user;
    const fmtQ = (v) => (v === "unlimited" ? tr.unlimited : v);
    const q = PRODUCT !== "hub"
      ? fmtQ(u.quota[PRODUCT])
      : `PP:${fmtQ(u.quota.planproof)} RP:${fmtQ(u.quota.rosterproof)} GL:${fmtQ(u.quota.greenledger)}`;
    el.innerHTML = `<strong>${u.email}</strong> &bull; ${tr.planLabel}: <strong>${formatPlanTier(u.plan_tier)}</strong> &bull; ${tr.quotaLabel}: <strong>${q}</strong>`;
    authBtn.textContent = tr.account;
  }

  function buildUI() {
    injectStyles();
    const topBar = document.querySelector(".top-bar, .top-banner");
    const tr = t();

    // 1. Live Cloud Status + Impact + Auth Bar
    const bar = document.createElement("div");
    bar.className = "cb-bar";
    bar.id = "cloud-bridge-bar";
    bar.innerHTML = `
      <div class="cb-group">
        <span id="cb-status-badge" class="cb-badge cb-offline"><span class="cb-dot"></span>${tr.checking}</span>
        <span class="cb-impact-pill" id="cb-impact-counter">${tr.impactLoading}</span>
      </div>
      <div class="cb-group">
        <span id="cb-user-status" style="font-weight:700;color:#475569;">${tr.guest}</span>
        <button class="cb-btn" id="cb-btn-auth">${tr.signIn}</button>
        <button class="cb-btn cb-btn-pro" id="cb-btn-upgrade">${tr.upgrade}</button>
      </div>
    `;
    if (topBar && topBar.parentNode) {
      topBar.parentNode.insertBefore(bar, topBar.nextSibling);
    } else {
      document.body.prepend(bar);
    }

    // 2. Product-specific Live Cloud Solver & Report Panel (on product pages)
    if (PRODUCT !== "hub") {
      const meta = PRODUCT_META[PRODUCT];
      const wrap = document.querySelector(".wrap, .container") || document.body;
      const panel = document.createElement("div");
      panel.className = "cb-panel";
      panel.id = "cloud-solver-panel";
      panel.innerHTML = `
        <div class="cb-panel-head">
          <div>
            <div class="cb-panel-title">Live Cloud Math Engine (${meta.name})</div>
            <div style="font-size:12px;color:#475569;" id="cb-engine-sub">${PRODUCT === "planproof" ? tr.planproofEngineSub : "Runs our live Cloud Demo Server on the selected scenario below (or your uploaded file) and builds downloadable PDF reports."}</div>
          </div>
          <div class="cb-group">
            ${PRODUCT === "planproof" ? `<a class="cb-btn" id="cb-sample-dxf-link" href="${API_BASE}/planproof/sample.dxf?preset=${encodeURIComponent(state.preset || "V10")}" download>Download Sample .dxf</a>` : ""}
            <input type="file" id="cb-file-input" accept="${meta.accept}" style="display:none">
            <button class="cb-btn" id="cb-btn-upload">${PRODUCT === "planproof" ? tr.planproofUploadBtn : meta.fileLabel}</button>
            <button class="cb-btn cb-btn-accent" id="cb-btn-run">Run Live Cloud Check</button>
          </div>
        </div>
        <div class="cb-result" id="cb-result-box"></div>
      `;
      const headerRow = wrap.querySelector(".header-row, header");
      if (headerRow && headerRow.parentNode) {
        headerRow.parentNode.insertBefore(panel, headerRow.nextSibling);
      } else {
        wrap.prepend(panel);
      }

      renderReadyPrompt();

      document.getElementById("cb-btn-upload").onclick = () => document.getElementById("cb-file-input").click();
      document.getElementById("cb-file-input").onchange = (e) => {
        const f = e.target.files[0];
        if (f) runCloudSolver(f);
      };
      document.getElementById("cb-btn-run").onclick = () => runCloudSolver(null);
    }

    // 3. Auth & Test Mode Modal
    const modalBg = document.createElement("div");
    modalBg.className = "cb-modal-bg";
    modalBg.id = "cb-modal-bg";
    modalBg.innerHTML = `<div class="cb-modal" id="cb-modal-body"></div>`;
    modalBg.onclick = (e) => { if (e.target === modalBg) closeModal(); };
    document.body.appendChild(modalBg);

    document.getElementById("cb-btn-auth").onclick = openAuthModal;
    document.getElementById("cb-btn-upgrade").onclick = openUpgradeModal;
  }

  function closeModal() {
    document.getElementById("cb-modal-bg").classList.remove("open");
  }

  function openAuthModal() {
    const box = document.getElementById("cb-modal-body");
    if (state.user) {
      const u = state.user;
      box.innerHTML = `
        <h3>Cloud Account &amp; Trial Quota</h3>
        <p style="font-size:13px;margin-bottom:10px;">Signed in as <strong>${u.email}</strong></p>
        <div class="cb-grid" style="margin-bottom:14px;">
          <div class="cb-kpi"><div class="k">Plan Tier</div><div class="v">${formatPlanTier(u.plan_tier)}</div></div>
          <div class="cb-kpi"><div class="k">PlanProof Quota</div><div class="v">${u.quota.planproof}</div></div>
          <div class="cb-kpi"><div class="k">RosterProof Quota</div><div class="v">${u.quota.rosterproof}</div></div>
          <div class="cb-kpi"><div class="k">GreenLedger Quota</div><div class="v">${u.quota.greenledger}</div></div>
        </div>
        ${u.stripe_subscription_id ? `<p style="font-size:12px;color:#047857;margin-bottom:10px;">Test Subscription ID: <code>${u.stripe_subscription_id}</code></p>` : ""}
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
        <p style="font-size:12.5px;color:#475569;margin-bottom:10px;">New accounts receive 3 free cloud trial runs per product on our Cloud Demo Server.</p>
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
        msg.textContent = "Connecting to Cloud Demo Server...";
        try {
          const data = await apiFetch(path, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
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
      <span class="cb-test-tag">TEST MODE / NO REAL CHARGE</span>
      <h3>Unlock Unlimited Cloud Pro Plan</h3>
      <p style="font-size:12.5px;color:#475569;margin-bottom:10px;">Simulates a test checkout on our Cloud Demo Server and upgrades your account to <strong>Test Pro Mode</strong> with unlimited runs.</p>
      <label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Select Product Subscription:</label>
      <select class="cb-input" id="cb-up-prod">
        <option value="planproof" ${defaultProd === "planproof" ? "selected" : ""}>PlanProof HK Solo AP / Designer: HK$299.00/mo</option>
        <option value="planproof_studio">PlanProof HK SME Studio (up to 5 seats): HK$899.00/mo</option>
        <option value="rosterproof" ${defaultProd === "rosterproof" ? "selected" : ""}>RosterProof HK SME (HK$399/mo): HK$399.00/mo</option>
        <option value="greenledger" ${defaultProd === "greenledger" ? "selected" : ""}>GreenLedger HK Pro (HK$24,000/yr): HK$2,000.00/mo</option>
      </select>
      <div id="cb-up-msg" style="font-size:12px;color:#0f172a;margin-bottom:10px;background:#f8fafc;padding:8px;border-radius:6px;">Ready to simulate Test Mode checkout.</div>
      <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">
        <button class="cb-btn" id="cb-up-close">Close</button>
        <button class="cb-btn cb-btn-pro" id="cb-up-go">Simulate Test Checkout</button>
      </div>
    `;
    document.getElementById("cb-up-close").onclick = closeModal;
    document.getElementById("cb-up-go").onclick = async () => {
      const prod = document.getElementById("cb-up-prod").value;
      const msg = document.getElementById("cb-up-msg");
      msg.textContent = "Creating Test Mode checkout session...";
      try {
        const cs = await apiFetch("/billing/create-checkout-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ product: prod }),
        });
        msg.innerHTML = `Session <code>${cs.session_id}</code> created (${cs.notice}). Completing test upgrade...`;
        const wh = await apiFetch("/billing/webhook", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "checkout.session.completed", session_id: cs.session_id }),
        });
        if (wh.user) state.user = wh.user;
        renderUserStatus();
        msg.innerHTML = `<strong style="color:#047857;">UPGRADED TO TEST PRO MODE (NO REAL CHARGE)!</strong><br>Subscription ID: <code>${wh.stripe_subscription_id}</code><br><a href="${cs.checkout_url}" target="_blank" style="color:#0369a1;">View Test Checkout Receipt</a>`;
      } catch (err) {
        msg.innerHTML = `<span style="color:#b91c1c;">${err.message}</span>`;
      }
    };
    document.getElementById("cb-modal-bg").classList.add("open");
  }

  async function runCloudSolver(fileObj) {
    const box = document.getElementById("cb-result-box");
    const activePreset = window.__CURRENT_PRESET__ || state.preset || PRODUCT_META[PRODUCT]?.defaultPreset;
    const activeLabel = fileObj ? `Your Uploaded File (${fileObj.name})` : (window.__CURRENT_SCENARIO_LABEL__ || state.scenarioLabel || activePreset);
    box.innerHTML = `Running live cloud check on <strong>${activeLabel}</strong> via Cloud Demo Server...`;
    try {
      let data;
      if (PRODUCT === "planproof") {
        const activeOcc = document.getElementById("occ-select")?.value || "";
        if (fileObj) {
          const fd = new FormData();
          fd.append("file", fileObj);
          if (activeOcc) fd.append("occ_mode", activeOcc);
          data = await apiFetch("/planproof/analyze", { method: "POST", body: fd });
        } else {
          const sendPreset = ["C01", "V02", "V05", "V10", "compliant", "fail_corridor_sdu"].includes(activePreset) ? activePreset : "V10";
          const reqBody = { preset: sendPreset };
          if (activeOcc) reqBody.occ_mode = activeOcc;
          data = await apiFetch("/planproof/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(reqBody),
          });
        }
        const scenText = fileObj ? `Uploaded File: ${escHtml(data.file_name || data.filename || fileObj.name)}` : `Sample Plan: ${escHtml(data.scenario_label || activeLabel)}`;
        const step1Html = renderPlanProofStep1(data);
        const step2Html = renderPlanProofStep2(data);
        box.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div><strong>${scenText}</strong> &bull; Check Time: <strong>${escHtml(data.latency_ms ?? "N/A")} ms</strong> &bull; Report ID: <code>${escHtml(data.report_id)}</code></div>
            <div class="cb-group">
              <a class="cb-btn cb-btn-accent" href="${escHtml(data.pdf_url)}" target="_blank" download>Download PDF Report</a>
            </div>
          </div>
          ${step1Html}
          ${step2Html}
        `;
      } else if (PRODUCT === "rosterproof") {
        if (fileObj) {
          const fd = new FormData();
          fd.append("file", fileObj);
          data = await apiFetch("/rosterproof/optimize", { method: "POST", body: fd });
        } else {
          const sendPreset = ["HK_FB_07", "HK_FB_01", "HK_HSP_06", "HK_INF_04", "hk_fb_mongkok", "hk_retail_tst"].includes(activePreset) ? activePreset : "HK_FB_07";
          data = await apiFetch("/rosterproof/optimize", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ preset: sendPreset }),
          });
        }
        const a = data.audit || {};
        const isInfeas = data.status === "INFEASIBLE" || !a.feasible;
        const statusColor = isInfeas ? "#b91c1c" : "#047857";
        const scenText = fileObj ? `Your Uploaded File: ${fileObj.name}` : `Scenario: ${data.scenario || activeLabel}`;
        box.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div><strong>Engine:</strong> ${data.solver_engine} &bull; <strong>${scenText}</strong> &bull; Status: <strong style="color:${statusColor};">${data.status}</strong> &bull; Time: <strong>${data.latency_ms} ms</strong></div>
            <div class="cb-group">
              ${!isInfeas ? `<a class="cb-btn" href="${data.csv_url}" target="_blank" download>Download Roster .csv</a>` : ""}
              <a class="cb-btn cb-btn-accent" href="${data.pdf_url}" target="_blank" download>Download PDF Certificate</a>
            </div>
          </div>
          ${isInfeas && data.infeasible_reason ? `<div style="margin-top:8px;padding:8px 10px;background:#fef2f2;border:1px solid #f87171;border-radius:7px;color:#991b1b;font-weight:700;">${data.infeasible_reason}</div>` : ""}
          <div class="cb-grid">
            <div class="cb-kpi"><div class="k">Legal Breaches</div><div class="v" style="color:${statusColor};">${isInfeas ? "Impossible Leave Conflict" : (a.total_violations ?? 0)}</div></div>
            <div class="cb-kpi"><div class="k">28-Day Total Wages</div><div class="v">${isInfeas ? "N/A" : fmtHkd(a.total_wage_cost_hkd)}</div></div>
            <div class="cb-kpi"><div class="k">Math Gap</div><div class="v">${isInfeas ? "N/A" : data.optimality_gap_pct + "%"}</div></div>
            <div class="cb-kpi"><div class="k">Legal Risk Avoided</div><div class="v">${fmtHkd(data.statutory_risk_avoided_hkd)}</div></div>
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
          const sendArch = ["office_clp_bulk", "office_clp_bulk_hlfr", "retail_mall_clp_lpt", "retail_mall_clp_lpt_shortfall", "commercial_hke_md", "office_hke_md", "mall_clp_lpt", "bulk_hlfr", "lpt_shortfall", "hke_nov"].includes(activePreset)
            ? activePreset
            : "office_clp_bulk";
          data = await apiFetch("/greenledger/optimize", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ archetype: sendArch }),
          });
        }
        const scenText = fileObj ? `Your Uploaded File: ${fileObj.name}` : `Scenario: ${data.scenario_label || activeLabel}`;
        box.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div><strong>Engine:</strong> ${data.solver_engine} &bull; <strong>${scenText}</strong> &bull; Solve: <strong>${data.solve_time_ms} ms</strong></div>
            <div class="cb-group">
              <a class="cb-btn cb-btn-accent" href="${data.pdf_url}" target="_blank" download>Download Carbon &amp; Savings PDF</a>
            </div>
          </div>
          <div class="cb-grid">
            <div class="cb-kpi"><div class="k">Monthly Saving</div><div class="v" style="color:#047857;">${fmtHkd(data.monthly_saving_hkd)} (${data.saving_pct}%)</div></div>
            <div class="cb-kpi"><div class="k">Peak Power Cut</div><div class="v">-${data.peak_kva_cut} kVA</div></div>
            <div class="cb-kpi"><div class="k">Power &amp; CO2 Saved</div><div class="v">${data.kwh_saved} kWh / ${data.co2_kg_saved} kg CO2</div></div>
            <div class="cb-kpi"><div class="k">Room Comfort</div><div class="v">${data.comfort_violation_c_hours} hrs outside 22-25 C</div></div>
            <div class="cb-kpi"><div class="k">Report ID</div><div class="v"><code>${data.report_id}</code></div></div>
          </div>
        `;
      }
      state.lastReport = data;
      await refreshCloudState();
    } catch (err) {
      box.innerHTML = `<strong style="color:#b45309;">Cloud Solver Notice:</strong> ${err.message} (Local exact-math engine remains active below.)`;
    }
  }

  async function refreshCloudState() {
    try {
      const h = await apiFetch("/health");
      state.online = !!h.ok;
      state.engineName = h.solver_engine || "Live Cloud Math Engine";
      renderStatusBadge();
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
    } catch {
      state.online = false;
      renderStatusBadge();
      renderImpact();
      renderUserStatus();
    }
  }

  window.__CLOUD_BRIDGE_SET_LANG__ = function (lang) {
    state.lang = CB_I18N[lang] ? lang : "en";
    renderStatusBadge();
    renderImpact();
    renderUserStatus();
    if (PRODUCT === "planproof") {
      const tr = t();
      const upBtn = document.getElementById("cb-btn-upload");
      const subEl = document.getElementById("cb-engine-sub");
      if (upBtn) upBtn.textContent = tr.planproofUploadBtn;
      if (subEl) subEl.textContent = tr.planproofEngineSub;
      if (!state.lastReport) renderReadyPrompt();
    }
  };

  window.__CLOUD_BRIDGE_RUN_FILE__ = function (fileObj) {
    if (fileObj) runCloudSolver(fileObj);
  };

  window.__CLOUD_BRIDGE_SYNC_SCENARIO__ = function (presetKey, label) {
    if (presetKey) state.preset = presetKey;
    if (label) state.scenarioLabel = label;
    const sampleLink = document.getElementById("cb-sample-dxf-link");
    if (sampleLink && PRODUCT === "planproof" && ["C01", "V02", "V05", "V10"].includes(state.preset)) {
      sampleLink.href = `${API_BASE}/planproof/sample.dxf?preset=${encodeURIComponent(state.preset)}`;
    }
    if (!state.lastReport) {
      renderReadyPrompt();
    } else {
      const box = document.getElementById("cb-result-box");
      if (box) {
        box.innerHTML = `Scenario changed to <strong>${state.scenarioLabel}</strong>. Click <strong>Run Live Cloud Check</strong> to run the cloud solver on this scenario.`;
        state.lastReport = null;
      }
    }
  };

  async function init() {
    if (window.__CURRENT_PRESET__) state.preset = window.__CURRENT_PRESET__;
    if (window.__CURRENT_SCENARIO_LABEL__) state.scenarioLabel = window.__CURRENT_SCENARIO_LABEL__;
    const docLang = document.documentElement.lang;
    if (docLang && CB_I18N[docLang]) state.lang = docLang;
    buildUI();
    await refreshCloudState();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
