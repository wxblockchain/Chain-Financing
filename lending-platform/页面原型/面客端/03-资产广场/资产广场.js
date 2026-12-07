/* ==========================================================================
   资产广场.js — 面客端 · 资产广场（已上架代币只读域）
   页面：P-F-AM-01 资产广场列表页 · P-F-AM-02 代币详情页
   本模块只提供自己的页面、文案、演示数据与状态；token、组件、整页骨架与运行时
   全部取 ../../_shared/，不重建导航、不覆盖公共组件。
   详情按平台代币标识定位（/assets/{标识}），代币编号只用于展示、复制与搜索。
   ========================================================================== */
(function (CF) {
  "use strict";

  var L = CF.L, esc = CF.esc, S = CF.S, AM = CF.AM;
  var LIST = "P-F-AM-01", DETAIL = "P-F-AM-02";

  /* ------------------------------------------------------------ 页面登记
     列表页已在 registry.portal.js 登记；详情页按登记表注释由本模块追加。
     详情页不进顶栏导航：它由列表行与外部分享链接带出。 */
  CF.PAGES[DETAIL] = { end: "asset", layout: "portal", crumbKey: "crumbToken", parent: LIST, auth: false };
  CF.ENTRY[DETAIL] = "/assets/" + AM.TOKENS[0].pid;

  /* 可分享视图：条件 + 已加载条数 + 行锚点/偏移 + 内外滚动位置。
     不依赖会话缓存；滚动与追加 replace 当前历史项，条件变化新增历史项。 */
  function hashPath() { return location.hash.replace(/^#/, ""); }
  function isList() { return /^\/assets(\?|$)/.test(hashPath()); }
  var load = null, timer = 0, restoreFrame = 0, restoring = false;
  var intentFrame = 0, touchY = null, restoreListFocus = false, returnFocus = null;
  var demoLimit = AM.TOKENS.length, hits = [], marketView = "table";
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  function number(value, fallback, max, precise) {
    var n = Number(value);
    return Number.isFinite(n) && n >= 0 ? Math.min(max, precise ? n : Math.floor(n)) : fallback;
  }
  function readView() {
    var h = isList() ? hashPath() : CF.ENTRY[LIST] || "/assets";
    var q = new URLSearchParams(h.split("?")[1] || "");
    var v = { ts: "", kind: "", issuer: "", q: "", sort: "at", dir: "desc",
      loaded: 20, scroll: 0, outer: 0, anchor: "", offset: 0 };
    ["ts", "kind", "issuer", "q", "sort", "dir", "anchor"].forEach(function (key) {
      if (q.has(key)) v[key] = q.get(key);
    });
    if (["at", "val", "due"].indexOf(v.sort) < 0) v.sort = "at";
    if (v.dir !== "asc") v.dir = "desc";
    v.loaded = Math.min(AM.TOKENS.length, Math.max(20, Math.ceil(number(q.get("loaded") || 20, 20, AM.TOKENS.length) / 20) * 20));
    ["scroll", "outer"].forEach(function (key) { v[key] = number(q.get(key), 0, 1000000); });
    var offset = Number(q.get("offset"));
    v.offset = Number.isFinite(offset) ? Math.max(-1000000, Math.min(1000000, offset)) : 0;
    return v;
  }
  function viewHash(v) {
    var q = new URLSearchParams();
    ["ts", "kind", "issuer", "q"].forEach(function (key) { if (v[key]) q.set(key, v[key]); });
    if (v.sort !== "at" || v.dir !== "desc") { q.set("sort", v.sort); q.set("dir", v.dir); }
    if (v.loaded > 20) q.set("loaded", v.loaded);
    ["scroll", "outer", "offset"].forEach(function (key) { if (v[key]) q.set(key, key === "offset" ? Math.round(v[key] * 1000) / 1000 : Math.round(v[key])); });
    if (v.anchor) q.set("anchor", v.anchor);
    return "/assets" + (q.size ? "?" + q.toString() : "");
  }
  function replaceView(v) {
    var h = viewHash(v);
    history.replaceState(history.state, "", "#" + h);
    CF.ENTRY[LIST] = h;
  }
  function rememberPosition() {
    if (!isList() || restoring || !load || load.phase === "initial" || S.st !== "default") return;
    var box = document.getElementById("am-listbox");
    if (!box) return;
    var v = readView();
    v.loaded = load.shown; v.scroll = box.scrollTop; v.outer = window.scrollY;
    v.anchor = ""; v.offset = 0;
    var top = box.getBoundingClientRect().top;
    var row = Array.from(box.querySelectorAll("tbody tr")).find(function (r) { return r.getBoundingClientRect().bottom > top; });
    if (row) { v.anchor = row.getAttribute("data-v"); v.offset = top - row.getBoundingClientRect().top; }
    replaceView(v);
  }
  function cancelLoad() {
    clearTimeout(timer); timer = 0; load = null;
    cancelAnimationFrame(intentFrame); intentFrame = 0; touchY = null; restoreListFocus = false; returnFocus = null;
  }
  function syncEntry() {
    var h = hashPath();
    if (/^\/assets\/[^/?#]+(?:\?|$)/.test(h)) {
      CF.ENTRY[DETAIL] = h;
      var back = new URLSearchParams(h.split("?")[1] || "").get("return");
      if (back && /^\/assets(\?|$)/.test(back)) CF.ENTRY[LIST] = back;
    } else if (isList()) CF.ENTRY[LIST] = h;
  }
  function writeView(v) {
    rememberPosition(); cancelLoad();
    v.loaded = 20; v.scroll = v.outer = v.offset = 0; v.anchor = "";
    var h = viewHash(v), now = Date.now();
    hits.push(now); hits = hits.filter(function (t) { return now - t < 6000; });
    S.st = "default"; S.toTop = false;
    CF.ENTRY[LIST] = h;
    if (hashPath() !== h) location.hash = "#" + h;
    else CF.render();
  }
  function throttled() { return hits.length > 10; }
  function ensureLoad(v, total) {
    if (!load) {
      load = { shown: Math.min(v.loaded, total), total: total, phase: "initial" };
      var owner = load;
      timer = setTimeout(function () {
        timer = 0;
        if (load !== owner || !isList()) return;
        owner.phase = "idle"; CF.render();
      }, 450);
    }
    load.total = total;
    return load;
  }
  function appendBatch() {
    if (!isList() || !load || ["idle", "error"].indexOf(load.phase) < 0 || load.shown >= load.total || S.st !== "default") return;
    rememberPosition();
    var owner = load;
    owner.phase = "append";
    renderBatch();
    timer = setTimeout(function () {
      timer = 0;
      if (load !== owner || !isList()) return;
      rememberPosition();
      owner.phase = "idle";
      owner.shown = Math.min(owner.total, owner.shown + CF.PAGE_SIZE);
      var v = readView(); v.loaded = owner.shown; replaceView(v);
      renderBatch();
    }, 600);
  }
  function renderBatch() {
    var box = document.getElementById("am-listbox");
    var foot = box && box.querySelector(".loadmore"), footHeight = foot ? foot.getBoundingClientRect().height : 0;
    restoreListFocus = !!box && (document.activeElement === box || !!box.querySelector(".loadmore :focus"));
    CF.render();
    // 加载提示不能缩短旧尾部，否则底部 scrollTop 会先被浏览器夹小。
    var nextFoot = document.querySelector("#am-listbox .loadmore");
    if (load && load.phase === "append" && nextFoot) nextFoot.style.minHeight = footHeight + "px";
  }
  function tail(total) {
    if (load.phase === "append") return '<div class="loadmore" role="status" aria-live="polite">' + L("Loading more…", "正在加载更多…") + '</div>';
    if (load.phase === "error") return '<div class="loadmore" role="alert">' + L("Could not load more. Your items are still here.", "加载失败，已显示内容保留。") +
      '<button class="btn" data-act="am-more" type="button">' + L("Retry", "重试") + '</button></div>';
    S.shown = load.shown;
    // 正常批次只由内嵌下滑触发；失败保留明确重试，不自动循环失败请求。
    /* 一条记录是一笔发行，计数单位用「笔」，数量使用实际符号。 */
    if (load.shown >= total) return '<div class="loadmore done">' + L("End of list · " + total + (total === 1 ? " record" : " records"), "已到末尾 · 共 " + total + " 笔") + "</div>";
    return '<div class="loadmore" role="status">' + L("Scroll down to load more", "下滑自动加载更多") +
      '<span class="tiny">' + L("Showing " + load.shown + " of " + total + " records", "已显示 " + load.shown + " / " + total + " 笔") + '</span></div>';
  }
  function afterList(v) {
    CF.market.syncListHead();
    restoring = true; S.toTop = false;
    cancelAnimationFrame(restoreFrame);
    restoreFrame = requestAnimationFrame(function () {
      if (!isList()) { restoring = false; return; }
      var box = document.getElementById("am-listbox");
      if (box) {
        if (restoreListFocus) box.focus({ preventScroll: true });
        restoreListFocus = false;
        box.scrollTop = v.scroll;
        var row = Array.from(box.querySelectorAll("tbody tr")).find(function (r) { return r.getAttribute("data-v") === v.anchor; });
        if (row && v.scroll) {
          var rowTop = row.getBoundingClientRect().top - box.getBoundingClientRect().top;
          // 新链接保留完整行位于框顶下方时的负偏移；旧零偏移链接保留像素位置。
          if (v.offset || rowTop <= 0) box.scrollTop += rowTop + v.offset;
        }
      }
      window.scrollTo(0, v.outer);
      renderDemoExtras();
      restoreFrame = requestAnimationFrame(function () {
        restoring = false; restoreFrame = 0;
        if (box) {
          rememberPosition();
          // 先恢复范围与位置，再恢复键盘落点；不让 focus 把列表另滚到一处。
          if (returnFocus) {
            var origin = Array.from(box.querySelectorAll('tr[data-act="am-open"]')).find(function (r) { return r.dataset.v === returnFocus; });
            (origin || box).focus({ preventScroll: true });
            returnFocus = null;
          }
        }
      });
    });
  }
  /* 画面统一登记在共享目录；不提供故障注入或核验规则模拟。 */
  function renderDemoExtras() {}
  function screenMode() { return new URLSearchParams(hashPath().split("?")[1] || "").get("screen") || ""; }
  function autoAppend(box) {
    if (!isList() || restoring || !box || box !== document.getElementById("am-listbox")) return;
    if (box.scrollHeight - box.clientHeight - box.scrollTop < 80 && load && load.phase === "idle") appendBatch();
  }
  // 恢复本身不追加；用户在已恢复的底部继续下滑，即使位置没变也能加载。
  function scrollIntent(e) {
    var box = e.target.closest && e.target.closest("#am-listbox");
    if (!box || intentFrame) return;
    intentFrame = requestAnimationFrame(function () { intentFrame = 0; autoAppend(box); });
  }
  document.addEventListener("wheel", function (e) { if (e.deltaY > 0) scrollIntent(e); }, { passive: true });
  document.addEventListener("keydown", function (e) {
    if (e.target.id === "am-listbox" && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey &&
        ["ArrowDown", "PageDown", "End", " "].indexOf(e.key) >= 0) scrollIntent(e);
  });
  document.addEventListener("touchstart", function (e) {
    touchY = e.touches.length === 1 && e.target.closest("#am-listbox") ? e.touches[0].clientY : null;
  }, { passive: true });
  document.addEventListener("touchmove", function (e) {
    if (e.touches.length !== 1) { touchY = null; return; }
    var y = e.touches[0].clientY;
    if (touchY !== null && y < touchY) scrollIntent(e);
    touchY = y;
  }, { passive: true });
  document.addEventListener("scroll", function (e) {
    if (!isList() || restoring) return;
    var box = document.getElementById("am-listbox");
    var down = box && e.target === box && box.scrollTop > readView().scroll;
    rememberPosition();
    if (down) autoAppend(box);
  }, true);
  window.addEventListener("pagehide", rememberPosition);

  function hasFilter(v) { return !!(v.ts || v.kind || v.issuer || v.q); }
  function tokenIdFromPath(path) {
    var m = path.match(/^\/assets\/([^/?#]+)(?:\?|$)/);
    if (!m) return null;
    try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
  }
  function curTokenId() { return tokenIdFromPath(hashPath()); }

  /* ------------------------------------------------------------ 文案 */
  var dict = {
    en: {
      navAssets: "Assets Plaza", navPlaza: "Lending Plaza",
      navConsole: "My console", crumbToken: "Token details"
    },
    zh: {
      navAssets: "资产广场", navPlaza: "借贷广场",
      navConsole: "我的控制台", crumbToken: "代币详情"
    }
  };

  function nm(pair) { return L(pair[0], pair[1]); }
  function issuerName(t) { return nm(AM.ISSUERS[t.issuer]); }
  function tokenById(pid) { return AM.TOKENS.filter(function (x) { return x.pid === pid; })[0] || null; }
  /* 链展示全称：中英文界面一律写 Ethereum，图标沿用共享网络图标。 */
  function network(code) {
    var name = AM.CHAIN_NAME[code];
    var html = CF.market.network(code);
    return name ? html.replace(/<span>[^<]*<\/span><\/span>$/, "<span>" + esc(nm(name)) + "</span></span>") : html;
  }
  function shortAddr(a) { return a.slice(0, 6) + "…" + a.slice(-4); }
  function sellerName(t) { return nm(AM.SELLERS[t.seller]); }
  function buyerName(t) { return nm(AM.BUYERS[t.buyer]); }
  /* 代币名称未下发时展示合约名称，不自造符号。 */
  function tokenName(t) { return t.name || nm(AM.CONTRACT.name); }
  /* 代币标准与底层资产类型合并后的单一取值；本期配置表只有一行。 */
  function tokenKind() { return nm(AM.TOKEN_TYPE); }
  /* 代币标识图取上游配置的图片；演示数据用四种几何图形代替真实图片。
     未配置标识图时不造字母块或通用图标，只靠代币名称辨识；列表保留同宽空位让名称对齐。 */
  var LOGO = [
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="6.5"/></svg>',
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 4.5 19.5 18h-15L12 4.5Z"/></svg>',
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" transform="rotate(45 12 12)"/></svg>',
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 6h5.2v5.2H6zM12.8 6H18v5.2h-5.2zM6 12.8h5.2V18H6zM12.8 12.8H18V18h-5.2z"/></svg>'
  ];
  function tokenLogo(t, cls) {
    if (!t.logo) return cls ? "" : '<span class="am-logo-slot" aria-hidden="true"></span>';
    return '<span class="tok-mark am-logo' + (cls ? " " + cls : "") + '" data-hue="' + t.logo.hue + '" role="img" aria-label="' +
      esc(tokenName(t)) + '">' + LOGO[t.logo.shape] + "</span>";
  }
  /* 时间统一为 yyyy-MM-dd HH:mm（用户时区，游客取浏览器时区）。
     列表只给日期与时刻、时区标在表头；详情每处时间后标时区。 */
  function stamp(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return esc(iso);
    try {
      var p = {};
      new Intl.DateTimeFormat("en-CA", { timeZone: S.tz, year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
      return p.year + "-" + p.month + "-" + p.day + " " + (p.hour === "24" ? "00" : p.hour) + ":" + p.minute;
    } catch (e) { return CF.fmtTime(iso); }
  }
  function tzName() { return S.tz || "UTC"; }
  function stampTz(iso) { return '<span class="num">' + stamp(iso) + '</span> <span class="muted">(' + esc(tzName()) + ")</span>"; }
  function dash() { return '<span class="faint">—</span>'; }

  function tsTag(t) {
    if (!t.ts) return CF.tag("warn", L("Not obtained", "未取得"));
    return t.ts === "valid" ? CF.tag("ok", L("Valid", "有效")) : CF.tag("", L("Void", "失效"));
  }
  function tsWhy(t) {
    if (!t.dueAt) return L("Maturity basis not obtained", "到期依据未取得");
    return L("Receivable due: ", "应收到期：") + t.dueAt.replace("T", " ").replace("Z", "") + " (" + t.dueZone + ")";
  }
  function burnTag(t) {
    if (t.burned == null) return CF.tag("warn", t.burns.length ? L("Burn history incomplete", "销毁记录不完整") : L("Burn facts not obtained", "销毁事实未取得"));
    return CF.tag(t.current === "0" ? "" : Number(t.burned) > 0 ? "warn" : "", t.current === "0" ? L("Fully burned", "全部销毁") : Number(t.burned) > 0 ? L("Partially burned", "部分销毁") : L("No successful burn", "无成功销毁"));
  }
  function unavailable() { return '<span class="muted">' + L("Not obtained", "未取得") + '</span>'; }
  function shortHash(h) { return h ? h.slice(0, 10) + "…" + h.slice(-8) : ""; }

  function copyBtn(value, label) {
    return CF.copyBtn("copy", value, L("Copy ", "复制") + label, ' data-k="' + esc(label) + '"');
  }

  async function copyValue(value) {
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(value);
      CF.toast(L("Copied.", "已复制。"));
    } catch (e) {
      CF.toast(L("Couldn’t copy. Select the text and copy it manually.", "复制失败，请手动选择后复制。"));
    }
  }

  /* 数量按来源字符串展示；只添加千分位，不改精度、不补零。 */
  function quantity(value) {
    if (value == null) return L("Not obtained", "未取得");
    var parts = String(value).split(".");
    return parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (parts.length > 1 ? "." + parts[1] : "");
  }
  function money(value, ccy) { return value == null ? unavailable() : CF.market.amount(value, ccy, { icon: true }); }
  function qty(value, t) {
    if (value == null) return unavailable();
    return '<span class="mk-money am-qty"><span class="mk-money-number">' + esc(quantity(value)) +
      '</span><span class="mk-money-unit">' + esc(t && t.symbol || L("Unit not obtained", "单位未取得")) + "</span></span>";
  }
  function currentValue(t) { return t.val == null ? '<span class="muted">' + L("Not yet valued", "尚无法计价") + '</span>' : money(t.val, 'USD'); }
  function resetHoldings() {}
  function holdingTable(t) {
    var mode = screenMode(), title = L("Holders", "持有方"), body;
    if (mode === "holders-loading") body = '<div role="status" aria-live="polite">' + CF.skelTable(2) + '</div>';
    else if (mode === "holders-error") body = '<div role="alert">' + CF.empty(L("Could not load holders", "持有方信息加载失败"), "",
      '<button class="btn" data-act="am-section-retry">' + L("Retry", "重试") + '</button>') + '</div>';
    else if (mode === "holders-unavailable" || t.holders == null) body = CF.empty(L("Holder information is temporarily unavailable", "持有方信息暂不可用"), "", "");
    else if (!t.holders.length) body = CF.empty(L("No current holdings", "无当前持有"), L("All tokens have been burned. Issuance and value history remain available.", "代币已全部销毁，发行与价值历史仍可查看。"), "");
    else {
      var heads = [L("Holder", "持有方"), L("Holding amount", "持有数量"), L("Corresponding value", "对应价值"), L("Pledge status", "质押状态"), L("Financing project", "所属融资项目")];
      body = '<div class="tablewrap"><table class="tbl resp am-holdings"><thead><tr>' + heads.map(function (h) { return '<th scope="col">' + h + '</th>'; }).join("") + '</tr></thead><tbody>' +
        t.holders.map(function (r) {
          var statuses = r.parts.map(function (part) { return '<div class="am-allocation">' + qty(part.qty, t) + CF.tag(part.pledged ? "accent" : "", part.pledged ? L("Pledged", "已质押") : L("Not pledged", "未质押")) + (part.released ? '<span class="muted">' + L("Released · awaiting withdrawal", "已释放 · 待提取") + '</span>' : '') + '</div>'; }).join("");
          var projects = r.parts.map(function (part) {
            var project = !part.pledged ? dash() : !part.project.published ? '<span class="muted">' + L("Not public yet", "所属融资项目尚未公开") + '</span>' :
              '<a class="btn-link" href="#/project/' + esc(part.project.id) + '" data-act="am-project" data-v="' + esc(part.project.id) + '">' + esc(nm(part.project.name)) + '</a>';
            return '<div class="am-allocation">' + (r.parts.length > 1 ? qty(part.qty,t) : '') + project + '</div>';
          }).join("");
          var values = [CF.addrCopy(r.address, L("Copy holder address", "复制持有方地址")), qty(r.qty,t), money(r.value,"USD"), statuses, projects];
          return '<tr>' + values.map(function (v,i) { return '<td data-label="' + esc(heads[i]) + '"><div class="cell-wrap">' + v + '</div></td>'; }).join("") + '</tr>';
        }).join("") + '</tbody></table></div>';
    }
    var ready = ["holders-loading", "holders-error", "holders-unavailable"].indexOf(mode) < 0 && t.holders && t.holders.length;
    return '<section class="vw-tile vw-span-12 am-sec" id="am-holdings" tabindex="-1">' +
      CF.Vena.head(title, L("Who currently holds this token and where each share is pledged", "当前持有方，以及每一份的质押去向")) +
      (ready ? holdingSummary(t) : "") + body + '</section>';
  }

  /* 区块浏览器外链：唯一的新窗口。 */
  function explorer(hash, chain) {
    return CF.linkOut((AM.EXPLORERS[chain || AM.CHAIN] || AM.EXPLORER_TX) + hash, L("Open block explorer", "在区块浏览器打开"));
  }
  function hashRow(hash, chain) {
    if (!hash) return dash();
    return '<div class="am-hash"><span class="hash">' + esc(shortHash(hash)) + "</span>" +
      copyBtn(hash, L("Transaction hash", "交易哈希")) + explorer(hash, chain) + "</div>";
  }

  /* ------------------------------------------------------------ 筛选与排序 */
  /* 搜索只命中代币编号、发行方名称与铸造交易哈希；未公开的信息不作为命中依据。 */
  /* 每个筛选项都可多选，URL 里按逗号串存；空串代表不限。 */
  function list(value) { return value ? String(value).split(",").filter(Boolean) : []; }
  function anyOf(value, candidate) { var l = list(value); return !l.length || l.indexOf(candidate) >= 0; }
  function match(t, v) {
    if (!anyOf(v.ts, t.ts)) return false;
    if (!anyOf(v.kind, "ar")) return false;
    if (!anyOf(v.issuer, String(t.issuer))) return false;
    if (v.q) {
      var k = v.q.trim().toLowerCase();
      var hay = [t.no, AM.ISSUERS[t.issuer][0], AM.ISSUERS[t.issuer][1], t.mintTx].join(" ").toLowerCase();
      if (hay.indexOf(k) < 0) return false;
    }
    return true;
  }
  function sortRows(list, v) {
    var dir = v.dir === "asc" ? 1 : -1;
    return list.sort(function (a, b) {
      var x = v.sort === "val" ? a.val : (v.sort === "due" ? a.dueAt : a.at);
      var y = v.sort === "val" ? b.val : (v.sort === "due" ? b.dueAt : b.at);
      if (x == null && y != null) return 1;
      if (y == null && x != null) return -1;
      if (v.sort === "val" && x != null && y != null) { x = Number(x); y = Number(y); }
      if (x === y) return a.no === b.no ? (a.pid > b.pid ? 1 : -1) : a.no > b.no ? 1 : -1;
      return x > y ? dir : -dir;
    });
  }

  function sortTh(key, label, cls, extra) {
    var v = readView(), cur = v.sort === key;
    var aria = cur ? (v.dir === "asc" ? "ascending" : "descending") : "none";
    return '<th class="sortable ' + (cls || "") + '" aria-sort="' + aria + '" scope="col">' +
      '<button type="button" data-act="am-sort" data-v="' + key + '">' + '<span class="am-th-l">' + esc(label) + (extra || "") + "</span>" +
      '<span class="ar" aria-hidden="true">' + (cur && v.dir === "asc" ? "↑" : "↓") + "</span></button></th>";
  }

  /* 排序：账期到期日不在列表信息项里，没有可点的表头，所以排序单独给一个控件，
     三种依据和方向都从这里选；两个可见列的表头按钮与它同步。 */
  var SORT_ICON = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">' +
    '<path d="M4.6 2.8v10.4M2.4 10.8l2.2 2.4 2.2-2.4M11.4 13.2V2.8M9.2 5.2l2.2-2.4 2.2 2.4"/></svg>';
  function sortField(v) {
    var opts = [
      ["at:desc", L("Newest minted", "最新铸造")],
      ["at:asc", L("Oldest minted", "最早铸造")],
      ["val:desc", L("Value: high to low", "价值从高到低")],
      ["val:asc", L("Value: low to high", "价值从低到高")],
      ["due:asc", L("Due date: soonest", "到期日由近及远")],
      ["due:desc", L("Due date: latest", "到期日由远及近")]
    ];
    /* 排序图标已表明这是排序，选项不再加「排序：」前缀，给筛选行省出宽度。 */
    var cur = v.sort + ":" + v.dir, label = L("Sort", "排序");
    return '<span class="fb">' + SORT_ICON +
      '<select class="inp" id="am-sort" data-sort="1" aria-label="' + esc(label) + '" title="' + esc(label) + '"' +
      (cur === "at:desc" ? "" : ' data-on="1"') + ">" +
      opts.map(function (o) {
        return '<option value="' + o[0] + '"' + (o[0] === cur ? " selected" : "") + ">" +
          esc(o[1]) + "</option>";
      }).join("") + "</select></span>";
  }

  function selField(id, key, label, opts, cur) {
    var o = '<option value="">' + esc(L("All", "全部")) + "</option>";
    opts.forEach(function (p) {
      o += '<option value="' + esc(p[0]) + '"' + (cur === p[0] ? " selected" : "") + ">" + esc(p[1]) + "</option>";
    });
    return '<div class="field"><label for="' + id + '">' + esc(label) + "</label>" +
      '<select class="inp" id="' + id + '" data-f="' + key + '">' + o + "</select></div>";
  }

  /* ------------------------------------------------------------ 列表页 */
  function pageList() {
    var v = readView();

    var base = S.st === "empty" ? [] : AM.TOKENS.slice(0, demoLimit);
    var rows = S.st === "noresult" ? [] : sortRows(base.filter(function (t) { return match(t, v); }), v);

    var total = rows.length;
    /* 汇总按当前筛选与搜索的匹配全集求和，只统计有效代币，各笔各计一次；失效代币照常列出。 */
    var valid = rows.filter(function (t) { return t.ts === "valid" && t.current !== "0"; });
    var uncertain = rows.some(function (t) { return t.current !== "0" && (t.ts == null || t.ts === "valid" && t.current == null); });
    var incomplete = uncertain || valid.some(function (t) { return t.val == null; });
    var value = valid.filter(function (t) { return t.val != null; }).reduce(function (n,t) { return n + Number(t.val); }, 0);
    var quantitySummary = uncertain ? L("Not fully obtained", "未完整取得") : valid.length === 1 ? qty(valid[0].current,valid[0]) : valid.length ? L("Not aggregated", "未合计") : '<span class="num">0</span>';

    var counts = { valid: 0, "void": 0, none: 0 }, issuerSet = {};
    rows.forEach(function (t) { counts[t.ts === "valid" ? "valid" : t.ts === "void" ? "void" : "none"]++; issuerSet[t.issuer] = 1; });
    var issuerCount = Object.keys(issuerSet).length;

    ensureLoad(v, total);
    afterList(v);

    var head = '<div class="page-head"><div>' +
      '<h1 class="page-title">' + L("Assets Plaza", "资产广场") + "</h1></div></div>";

    /* 头部汇总：只统计有效代币；空态显示 0，不隐藏整块。
       汇总与列表同批到达，因此加载中时汇总也处在加载中，不先出数再出表。 */
    var wait = S.st === "loading" || (S.st === "default" && load.phase === "initial");
    function statV(html) {
      if (wait) return '<div class="v"><span class="skel am-skel-v"></span></div>';
      // 首批没读到就没有可信的合计：给横线，不拿上一次的数字冒充当前结果。
      if (S.st === "error") return '<div class="v">' + dash() + "</div>";
      return '<div class="v">' + html + "</div>";
    }
    var summary = '<div class="mk-overview am-overview"><div class="stat-strip am-summary">' +
      '<div class="s"><div class="k">' + L("Current token value", "当前代币价值") + '</div>' +
      statV(incomplete && !valid.some(function(t){return t.val != null;}) ? unavailable() : CF.market.amount(value,"USD",{icon:true})) +
      '<div class="n">' + L("At each token’s current unit value", "按各笔当前单位价值计算") + (incomplete ? " · " + L("Known portion only; total incomplete", "仅已取得部分，合计未完整取得") : "") + '</div></div>' +
      '<div class="s"><div class="k">' + L("Current unburned amount", "当前未销毁数量") + '</div>' + statV(quantitySummary) + '<div class="n">' + (valid.length > 1 ? L("Measurement bases not comparable", "计量依据不可比，按发行记录列示") : "") + '</div></div>' +
      '<div class="s"><div class="k">' + L("Matching records", "符合条件记录") + '</div>' + statV('<span class="num">' + total + '</span>') +
      '<div class="n">' + L(counts.valid + " valid · " + counts["void"] + " void", "有效 " + counts.valid + " · 失效 " + counts["void"]) +
      (counts.none ? L(" · " + counts.none + " not obtained", " · 未取得 " + counts.none) : "") + '</div></div>' +
      '<div class="s"><div class="k">' + L("Issuers", "发行方") + '</div>' + statV('<span class="num">' + issuerCount + '</span>') +
      '<div class="n">' + network(AM.CHAIN) + " · " + esc(tokenKind()) + '</div></div></div>' +
      '<p class="am-summary-scope">' + L("Valid, unburned supply only", "仅统计有效未销毁存量") + '</p></div>';

    var issuers = AM.ISSUERS.map(function (h, i) { return [String(i), nm(h)]; });
    var filters = '<div class="filterbar am-filters"><div class="am-filter-options">' +
      CF.filterMenu("am-ts", L("Token status", "代币状态"),
        [["valid", L("Valid", "有效")], ["void", L("Void", "失效")]], list(v.ts)) +
      CF.filterMenu("am-kind", L("Token type", "代币类型"), [["ar", tokenKind()]], list(v.kind)) +
      CF.filterMenu("am-issuer", L("Issuer", "发行方"), issuers, list(v.issuer)) +
      sortField(v) + '</div>' +
      CF.filterSearch("am-q", L("Token number, issuer or hash", "代币编号、发行方或哈希"), v.q,
                      L("Token number, issuer name or minting transaction hash", "代币编号、发行方名称或铸造交易哈希")) +
      '<div class="fb-acts">' +
      '<button class="btn" type="button" data-act="clearfilter">' + L("Reset", "重置") + "</button>" +
      '<button class="btn primary" type="button" data-act="am-search">' + L("Search", "查询") + "</button>" +
      '</div></div>';

    var body;
    var alt = CF.surface({
      skelRows: 6,
      emptyTitle: L("No tokens yet", "暂无代币"),
      emptyDesc: L("Tokens appear here once they are listed.", "代币上架后会显示在这里。")
    });
    if (wait) {
      body = CF.skelTable(6);
    } else if (alt) {
      body = alt;
    } else if (!total) {
      body = hasFilter(v)
        ? CF.empty(L("No results match these filters", "没有符合筛选条件的结果"),
            L("Widen the range or clear one of the filters.", "放宽范围，或清掉其中一个筛选条件。"),
            '<button class="btn" type="button" data-act="clearfilter">' + L("Clear filters", "清空筛选") + "</button>")
        : CF.empty(L("No tokens yet", "暂无代币"),
            L("Tokens appear here once they are listed.", "代币上架后会显示在这里。"), "");
    } else {
      body = '<div class="tablewrap listbox listbox-contained am-tbl-zone" id="am-listbox" role="region" tabindex="0" aria-label="' +
        L("Token list", "代币列表") + '"><table class="tbl resp am-tbl"><thead><tr>' +
        '<th scope="col" class="am-c-token">' + L("Token", "代币") + "</th>" +
        '<th scope="col">' + L("Token number", "代币编号") + "</th>" +
        '<th scope="col">' + L("Issuer", "发行方") + "</th>" +
        '<th scope="col" class="am-col-x">' + L("Token type", "代币类型") + "</th>" +
        '<th scope="col" class="am-r" title="' + esc(L("Current unburned amount", "当前未销毁数量")) + '">' + L("Unburned amount", "未销毁数量") + "</th>" +
        sortTh("val", L("Token value", "代币价值"), "am-r") +
        '<th scope="col" title="' + esc(L("Validity / burn facts", "有效性／销毁事实")) + '">' + L("Validity / burn", "有效性／销毁") + "</th>" +
        sortTh("at", L("Minted at", "铸造时间"), "am-c-at", '<span class="am-tz">' + esc(tzName()) + "</span>") +
        '<th scope="col" class="am-col-x" title="' + esc(L("Token contract", "代币发行合约")) + '">' + L("Contract", "发行合约") + "</th>" +
        '<th scope="col" class="am-col-x" title="' + esc(L("Asset slot", "资产槽位")) + '">' + L("Slot", "槽位") + "</th>" +
        '<th scope="col" class="am-col-x" title="' + esc(L("On-chain token ID", "链上代币 ID")) + '">' + L("Token ID", "链上 ID") + "</th>" +
        '<th scope="col" class="mk-network-col">' + L("Network", "网络") + "</th>" +
        "</tr></thead><tbody>" +
        rows.slice(0, load.shown).map(listRow).join("") +
        "</tbody></table>" + tail(total) + "</div>";
    }

    var limit = throttled()
      ? CF.note("warn", L("You’re searching quickly. Wait a moment before changing filters again — the tokens shown stay available.",
                          "操作较频繁，请稍后再筛选或搜索；已显示的内容不受影响。")) + '<div class="am-gap"></div>'
      : "";

    return '<div class="am-market-page">' + head + summary + limit +
      CF.market.listFrame({view:marketView,filters:filters,title:L('Token registry','代币清单'),viewAction:'am-view',
        tools:fullBar(wait || S.st === "error" ? null : total),content:body}) + '</div>';
  }

  /* 列表可放大到整窗，便于连续核对长列表；再次点击或 Esc 还原。 */
  function fullBar(total) {
    return '<div class="am-toolbar-end">' + (total === null ? '' : '<span class="am-total" role="status">' +
      esc(L(total + (total === 1 ? " record" : " records"), "共 " + total + " 笔")) + '</span>') +
      '<button class="btn icon" type="button" id="am-full" data-act="list-full" data-v="am-full" aria-pressed="' + !!S.listFull +
      '" title="' + esc(S.listFull ? L("Back to the compact list", "收起，回到精简列表") : L("Expand to show all fields", "放大，查看全部信息")) +
      '" aria-label="' + esc(S.listFull ? L("Back to the compact list", "收起，回到精简列表") : L("Expand to show all fields", "放大，查看全部信息")) + '">' +
      (S.listFull ? CF.ICON.close : CF.ICON.expand) + "</button></div>";
  }

  /* 单元格顺序对齐 WS-736：代币（标识 + 名称 + 来源发行平台）在首列，网络在末列；
     每格带语义类名，卡片视图按类名排布，不依赖列序。 */
  function listRow(t) {
    var mark = tokenLogo(t);
    function td(cls, label, html) { return '<td class="' + cls + '" data-label="' + esc(label) + '">' + html + "</td>"; }
    return '<tr tabindex="0" aria-label="' + esc(L("Open token details: ", "打开代币详情：") + t.no + " · " + issuerName(t)) + '" data-act="am-open" data-v="' + esc(t.pid) + '">' +
      td("mk-item-cell am-c-token", L("Token", "代币"), '<div class="tok">' + mark +
        '<span class="am-tok-text"><span class="tok-name">' + esc(tokenName(t)) + '</span><small class="am-tok-sub">' + pick(AM.PLATFORMS, t.platform) + "</small></span></div>") +
      td("am-c-no", L("Token number", "代币编号"), '<div class="cell-wrap">' +
        '<button class="btn-link mono am-id" type="button" data-act="am-copy" data-v="' + esc(t.no) + '" aria-label="' +
        esc(L("Copy token ID: ", "复制代币编号：") + t.no) + '" title="' + L("Copy token ID", "复制代币编号") + '">' + esc(t.no) + "</button></div>") +
      td("am-c-issuer", L("Issuer", "发行方"), esc(issuerName(t))) +
      td("am-col-x am-c-type", L("Token type", "代币类型"), esc(tokenKind())) +
      /* 单元格展示完整当前量与实际符号。 */
      td("am-r am-c-qty", L("Current unburned amount", "当前未销毁数量"), '<div class="cell-wrap am-number">' + qty(t.current,t) + "</div>") +
      td("am-r am-c-val", L("Token value", "代币价值"), '<div class="cell-wrap am-number">' + currentValue(t) + "</div>") +
      td("am-c-st", L("Validity / burn facts", "有效性／销毁事实"), '<div class="am-statuses">' + tsTag(t) + burnTag(t) + "</div>") +
      td("am-at am-c-at", L("Minted at", "铸造时间"), '<span class="am-stamp">' + stamp(t.at).split(" ").map(function (x) { return '<span class="am-nw">' + x + "</span>"; }).join(" ") + "</span>") +
      td("am-col-x am-c-contract", L("Token contract", "代币发行合约"), '<div class="cell-wrap">' +
        '<button class="btn-link mono am-id" type="button" data-act="am-copy" data-v="' + esc(AM.CONTRACT.addr) + '" aria-label="' +
        esc(L("Copy token contract address: ", "复制代币发行合约地址：") + AM.CONTRACT.addr) + '" title="' + esc(AM.CONTRACT.addr) + '">' + esc(shortAddr(AM.CONTRACT.addr)) + "</button></div>") +
      td("am-col-x am-c-slot", L("Asset slot", "资产槽位"), '<span class="mono am-slot">' + esc(t.slot) + "</span>") +
      td("am-col-x am-c-ids", L("On-chain token ID", "链上代币 ID"), '<div class="am-token-ids">' + t.tokenIds.map(function(id){return '<span class="mono">' + esc(id) + '</span>';}).join("") + "</div>") +
      td("mk-network-cell am-c-net", L("Network", "网络"), network(AM.CHAIN)) +
      "</tr>";
  }

  /* Chapters locate existing sections without changing the shareable detail route. */
  var detailSections = [
    ['am-token', 'Token information', '代币信息'],
    ['am-value-history', 'Token value history', '代币价值变动记录'],
    ['am-origin', 'Basic information', '基础资料信息'],
    ['am-attest', 'On-chain attestation', '链上存证'],
    ['am-holdings', 'Holders', '持有方']
  ];
  function detailNavigation() {
    return '<nav class="am-section-nav" aria-label="' + L('Token detail sections', '代币详情分区') + '">' +
      detailSections.map(function (item, i) {
        return '<button type="button" data-am-anchor="' + item[0] + '" aria-controls="' + item[0] + '"' +
          (!i ? ' aria-current="location"' : '') + '>' + L(item[1], item[2]) + '</button>';
      }).join('') + '</nav>';
  }
  function syncDetailNavigation() {
    var nav = document.querySelector('.am-section-nav');
    if (!nav) return;
    var active = detailSections[0][0], edge = nav.getBoundingClientRect().bottom + 24;
    detailSections.forEach(function (item) {
      var section = document.getElementById(item[0]);
      if (section && section.getBoundingClientRect().top <= edge) active = item[0];
    });
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) active = 'am-holdings';
    nav.querySelectorAll('button').forEach(function (button) {
      if (button.dataset.amAnchor === active) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    });
    if (nav.dataset.active !== active) {
      nav.dataset.active = active;
      var button = nav.querySelector('[aria-current]'), rect = button.getBoundingClientRect(), bounds = nav.getBoundingClientRect();
      if (rect.left < bounds.left) nav.scrollLeft -= bounds.left - rect.left;
      else if (rect.right > bounds.right) nav.scrollLeft += rect.right - bounds.right;
    }
  }
  var detailHeaderObserver;
  function observeDetailHeader() {
    if (!document.querySelector('.am-section-nav')) return;
    var header = document.querySelector('.portal-head');
    function measure() {
      var detail = document.querySelector('.am-detail'), nav = document.querySelector('.am-section-nav');
      if (!detail || !nav) return;
      detail.style.setProperty('--am-header-h', header.getBoundingClientRect().height + 'px');
      detail.style.setProperty('--am-nav-h', nav.getBoundingClientRect().height + 'px');
      syncDetailNavigation();
    }
    if (!detailHeaderObserver) {
      detailHeaderObserver = new ResizeObserver(measure);
      detailHeaderObserver.observe(header);
    }
    measure();
  }
  window.addEventListener('scroll', syncDetailNavigation, {passive:true});
  window.addEventListener('resize', function () { observeDetailHeader(); });
  /* 看板图表页签：只切换显示，不改路由。 */
  document.addEventListener('click', function (event) {
    var tab = event.target.closest && event.target.closest('[data-am-tab]');
    if (!tab) return;
    var tile = tab.closest('.vw-tile');
    tile.querySelectorAll('[data-am-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b === tab)); });
    tile.querySelectorAll('[data-am-pane]').forEach(function (p) { p.hidden = p.dataset.amPane !== tab.dataset.amTab; });
  });
  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-am-anchor]');
    if (!button) return;
    event.preventDefault();
    var target = document.getElementById(button.dataset.amAnchor);
    if (!target) return;
    target.scrollIntoView({block:'start', behavior:'instant'});
    target.focus({preventScroll:true});
    syncDetailNavigation();
  });

  /* ------------------------------------------------------------ 详情页 */
  function pick(table, i) { return i == null || !table[i] ? unavailable() : esc(nm(table[i])); }
  /* 代币单位价值按上游完整值展示，不补零、不截断：1 实际符号 = X USD。 */
  function unitValue(value, t) {
    /* 套用金额组件的数字 + 小字号币种结构；不经金额格式化，保留上游完整值。 */
    return value == null ? unavailable() : !t.symbol ? unavailable() : '<span class="mk-money am-unit" data-currency="USD"><span class="mk-money-number">1 ' + esc(t.symbol) + ' = ' + esc(value) +
      '</span><span class="mk-money-unit">' + curIc("USD") + '</span></span>';
  }
  /* 代币价值变动记录：从铸造开始，按生效时间倒序；铸造那一条没有调整前的值。 */
  function valueHistory(t) {
    var title = '<h3 id="am-value-history" tabindex="-1">' + L("Token value history", "代币价值变动记录") + '</h3>';
    if (screenMode() === "history-loading") return title + '<div role="status" aria-live="polite">' + CF.skelTable(2) + '</div>';
    if (screenMode() === "history-error") return title + '<div role="alert">' + CF.empty(L("Could not load the token value history", "代币价值变动记录加载失败"), "",
      '<button class="btn" data-act="am-section-retry">' + L("Retry", "重试") + '</button>') + '</div>';
    if (!t.hist.length) return title + CF.empty(L("No value history in the retrieved range", "已取得范围内无价值变动记录"), "", "");
    var coverage = t.historyPartial ? CF.note("warn", L("Only part of the history is available. Historical token amounts and values were not obtained.", "仅取得部分历史；历史数量及对应价值未取得。")) : "";
    var heads = [L("Effective at", "生效时间"), L("Unit value before", "调整前代币单位价值"), L("Unit value after", "调整后代币单位价值"),
      L("Token value before", "调整前代币价值"), L("Token value after", "调整后代币价值"), L("Transaction hash", "链上交易哈希")];
    return title + coverage + '<div class="tablewrap"><table class="tbl resp am-history"><thead><tr>' + heads.map(function (h) { return '<th scope="col">' + h + '</th>'; }).join("") +
      '</tr></thead><tbody>' + t.hist.slice().reverse().map(function (r) {
        var values = [stampTz(r.at), r.before == null ? dash() : unitValue(r.before,t), unitValue(r.after,t),
          r.before == null ? dash() : money(r.beforeValue, "USD"), money(r.afterValue, "USD"), hashRow(r.tx)];
        return '<tr>' + values.map(function (v, i) { return '<td data-label="' + esc(heads[i]) + '"><div class="cell-wrap">' + v + '</div></td>'; }).join("") + '</tr>';
      }).join("") + '</tbody></table></div>';
  }
  function burnHistory(t) {
    var title = '<h3>' + L("Successful burns", "成功销毁记录") + '</h3>';
    if (t.burned == null && !t.burns.length) return '<div class="am-field-group">' + title + unavailable() + '</div>';
    if (!t.burns.length) return '<div class="am-field-group">' + title + '<p class="muted">' + L("No successful burns", "无成功销毁记录") + '</p></div>';
    var heads = [L("Burned amount", "成功销毁数量"), L("Successful at", "成功时间"), L("Transaction hash", "链上交易哈希")];
    return '<div class="am-field-group">' + title + (t.burned == null ? CF.note('warn',L('Only part of the successful burn history is available. Current unburned supply is not confirmed.','仅取得部分成功销毁记录，当前未销毁量暂未能确认。')) : '') + '<div class="tablewrap"><table class="tbl resp"><thead><tr>' + heads.map(function(h){return '<th scope="col">'+h+'</th>';}).join('') + '</tr></thead><tbody>' + t.burns.map(function(r){return '<tr>' + [qty(r.qty,t),stampTz(r.at),hashRow(r.tx)].map(function(v,i){return '<td data-label="'+esc(heads[i])+'">'+v+'</td>';}).join('') + '</tr>';}).join('') + '</tbody></table></div></div>';
  }
  function section(title, inner, id, desc, span) {
    return '<section class="vw-tile vw-span-' + (span || 12) + ' am-sec"' + (id ? ' id="' + id + '" tabindex="-1"' : '') + '>' +
      CF.Vena.head(esc(title), desc || "") + '<div class="card-b">' + inner + "</div></section>";
  }
  /* 第三个元素为 true 的字段占整行：合约地址与两个哈希在半行里读不完。 */
  function dl(pairs) {
    return "<dl class=\"dl\">" + pairs.map(function (p) {
      return '<div class="am-fact' + (p[2] ? ' wide' : '') + '"><dt>' + esc(p[0]) + '</dt><dd>' + p[1] + '</dd></div>';
    }).join("") + "</dl>";
  }

  /* ------------------------------------------------------------ 详情看板（WS-738 · Vena WAVE）
     看板只把下方原有分区里的事实换一种读法：数值来自代币信息、价值变动记录、持有方与链上存证，
     不新增评级、刷新周期、托管或密码学证明类说法。 */
  /* 看板标签里的币种代码只是文字：包一层金额类名，避免公共币种装饰在标签里插国旗图标。 */
  function cur(code) { return '<span class="mk-money am-ccy">' + esc(code) + "</span>"; }
  /* 标签、单位与图例里的币种带币种图标；整句说明文字里仍用 cur()，不在句子中间插图标。 */
  function curIc(code) { return CF.market.currency(code).replace('class="mk-currency"', 'class="mk-currency am-cur"'); }
  function usd2(v) { return Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function num(v) { var n = Number(v); return v == null || v === "" || !Number.isFinite(n) ? null : n; }
  function ms(iso) { var d = new Date(iso); return isNaN(d) ? null : d.getTime(); }
  /* 原始资产的 USD 口径：原币为 USD 取原值，否则只用已有 USD 参考值，不自行折算。 */
  function originUsd(t) { return t.origCcy === "USD" ? num(t.orig) : num(t.referenceUsd); }
  function latestRecord(t) {
    var a = t.attest || {}, all = [t.at, a.at].concat(t.hist.map(function (r) { return r.at; }), t.burns.map(function (r) { return r.at; }));
    var best = null;
    all.forEach(function (x) { var m = x ? ms(x) : null; if (m != null && (best == null || m > best.m)) best = { m: m, iso: x }; });
    return best && best.iso;
  }
  function attestComplete(a) { return !!(a.hash && a.tx && a.block && a.at); }

  function heroTiles(t) {
    var V = CF.Vena, a = t.attest || {}, latest = latestRecord(t), done = attestComplete(a);
    var hero = '<section class="vw-tile am-ov"><div class="am-ov-top vw-title">' + tokenLogo(t, "am-mark vw-mark") + '<div class="am-ov-id">' +
        '<h1 class="page-title">' + esc(tokenName(t)) + "</h1>" +
        '<div class="am-ov-meta vw-sub"><span class="am-ov-no"><span class="am-ov-k">' + L("Token number", "代币编号") + '</span> <span class="am-ov-v"><span class="mono">' + esc(t.no) + "</span>" +
        copyBtn(t.no, L("Token number", "代币编号")) + '</span></span><span class="am-ov-why">' + esc(tsWhy(t)) + "</span></div></div></div>" +
      '<div class="vw-tags">' + tsTag(t) + burnTag(t) + V.chip(esc(tokenKind()), "blue") + V.chip(network(AM.CHAIN), "lilac am-net-chip") +
        V.chip(pick(AM.PLATFORMS, t.platform)) + "</div>" +
      (t.current === "0" ? CF.note("", L("Historical record · fully burned. Current supply and value are zero.", "历史记录 · 已全部销毁，当前数量与价值为零。")) : "") +
      (latest ? '<p class="am-asof">' + L("Latest on-chain record: ", "最近链上记录时间：") + stampTz(latest) + "</p>" : "") + "</section>";
    function line(k, v) { return '<div class="am-vline"><span>' + k + '</span><span class="am-vv">' + v + "</span></div>"; }
    var verify = V.verifyCard({
      title: done ? "Vena WAVE Verified" : L("On-chain record", "链上记录"),
      lines: [
        line(L("Token contract", "代币发行合约"), V.hashPill(AM.CONTRACT.addr, "address", { label: L("token contract address", "代币发行合约地址") })),
        line(L("Attestation tx", "存证交易"), V.hashPill(a.tx, "tx", { label: L("attestation transaction hash", "存证交易哈希") })),
        line(L("Block height", "区块高度"), a.block ? '<span class="num">#' + esc(Number(a.block).toLocaleString("en-US")) + "</span>" : dash()),
        line(L("Attested at", "存证时间"), a.at ? stampTz(a.at) : dash()),
        line(L("Chain", "链"), network(a.chain || AM.CHAIN) + ' · ' + L("Chain ID ", "链 ID ") + esc(String(AM.CHAIN_ID)))
      ],
      status: done ? L("ATTESTED ON CHAIN", "已链上存证") : L("ATTESTATION INCOMPLETE · SEE BELOW", "存证信息不完整 · 见下方"),
      right: V.outLink(V.explorerUrl(a.tx ? "tx" : "address", a.tx || AM.CONTRACT.addr), L("View on Etherscan", "在 Etherscan 查看"))
    });
    return '<div class="vw-hero am-hero' + (done ? "" : " am-incomplete") + '">' + hero + verify + "</div>";
  }

  function kpiTiles(t) {
    var V = CF.Vena, val = num(t.val), orig = originUsd(t);
    var ratio = val != null && orig ? val / orig * 100 : null;
    var sym = t.symbol ? '<small>' + esc(t.symbol) + "</small>" : "";
    var kpi = V.tile(3, '<div class="vw-kpi-stack">' +
      '<div class="vw-kpi"><div class="vw-big">' + (val == null ? '<span class="am-na">' + L("Not yet valued", "尚无法计价") + "</span>" : "<sup>$</sup>" + usd2(val)) + "</div><label><span>" + L("Token value (", "代币价值（") + curIc("USD") + L(")", "）") + "</span></label></div>" +
      V.kpi(L("Current unburned amount", "当前未销毁数量"), t.current == null ? '<span class="am-na">' + L("Not obtained", "未取得") + "</span>" : '<span class="am-kq' + (quantity(t.current).length > 16 ? " am-kq-long" : "") + '"><span class="am-kq-n">' + esc(quantity(t.current)) + "</span>" + sym + "</span>") +
      V.kpi(L("Token value to original asset", "代币价值 / 原始资产价值"), ratio == null ? '<span class="am-na">' + L("Not comparable", "不可比") + "</span>" : ratio.toFixed(2) + "<small>%</small>") +
      "</div>", "am-kpi");
    var basis = t.origCcy === "USD" ? L("Original asset value", "原始资产价值") : curIc("USD") + L(" reference value", " 参考值");
    var cmp;
    if (val == null || orig == null) {
      cmp = '<p class="vw-desc">' + (val == null ? L("The token value has not been obtained, so it is not compared.", "代币价值未取得，暂不比较。") :
        L("The original asset is denominated in " + cur(t.origCcy) + " and no " + cur("USD") + " reference value was provided, so it is not converted or compared.",
          "原始资产以 " + cur(t.origCcy) + " 计价且未提供 " + cur("USD") + " 参考值，不自行折算，暂不比较。")) + "</p>";
    } else {
      var diff = val - orig;
      cmp = '<div class="vw-delta' + (diff < 0 ? " am-down" : "") + '"><span>' + (diff >= 0 ? "+" : "−") + "$" + usd2(Math.abs(diff)) + "</span><span>" + (ratio - 100 >= 0 ? "+" : "") + (ratio - 100).toFixed(2) + "%</span></div>" +
        V.compare({ label: basis + (t.origCcy === "USD" ? "" : " · " + L("original ", "原币 ") + curIc(t.origCcy)), value: orig, display: "$" + usd2(orig), color: "linear-gradient(#3fb8ff,#1f8fd6)" },
          { label: L("Token value", "代币价值"), value: val, display: "$" + usd2(val), color: "linear-gradient(#c7a8ff,#7b6cff)" });
    }
    var compare = V.tile(5, '<p class="vw-desc am-formula">' + L("Token value = current unburned amount × current unit value. The original asset value is fixed at minting.",
      "代币价值 = 当前未销毁数量 × 当前代币单位价值；原始资产价值在铸造时确定，不随调整变化。") + "</p>" + cmp, "am-compare");
    var minted = num(t.qty), unb = num(t.current), burned = num(t.burned);
    var bar = unb != null && burned != null && minted ? V.alloc([{ label: L("Current unburned", "当前未销毁"), value: unb, color: "#3fb8ff" }, { label: L("Successfully burned", "成功销毁"), value: burned, color: "#ffb5d8" }].filter(function (p) { return p.value > 0; })) +
      '<div class="vw-legend"><span><i style="background:#3fb8ff"></i>' + L("Current unburned ", "当前未销毁 ") + (unb / minted * 100).toFixed(2) + '%</span><span><i style="background:#ffb5d8"></i>' +
      L("Successfully burned ", "成功销毁 ") + (burned / minted * 100).toFixed(2) + "%</span></div>" : "";
    var supply = V.tile(4, V.head(L("Supply & burns", "供应与销毁"), L("Minted, current and burned amounts on chain", "链上铸造、当前未销毁与成功销毁数量")) + bar +
      V.rows([[L("Successfully minted", "成功铸造数量"), qty(t.qty, t)], [L("Current unburned", "当前未销毁数量"), qty(t.current, t)], [L("Successfully burned", "成功销毁数量"), qty(t.burned, t)],
        [L("Successful burns", "成功销毁笔数"), t.burned == null && !t.burns.length ? unavailable() : '<span class="num">' + t.burns.length + "</span>"]]), "am-supply");
    return '<div class="vw-bento">' + kpi + compare + supply + "</div>";
  }

  /* 价值曲线：从首条可用记录到最近一条链上记录按等距时点取样，每个时点取当时已生效的最近一条值，
     画出阶梯形走势；末点为当前值（当前值含成功销毁的影响）。 */
  function chartPoints(t, key, current) {
    var recs = t.hist.filter(function (r) { return num(r[key]) != null && ms(r.at) != null; })
      .map(function (r) { return { m: ms(r.at), v: num(r[key]) }; }).sort(function (x, y) { return x.m - y.m; });
    var pts = [];
    if (recs.length) {
      var start = recs[0].m, endIso = latestRecord(t), end = Math.max(recs[recs.length - 1].m, endIso ? ms(endIso) : start);
      var n = end > start ? 23 : 0; /* 23 段 + 当前点 = 25 点，轴标签间隔恰好落在末点，不与倒数第二个标签重叠 */
      for (var i = 0; i <= n; i++) {
        var at = n ? start + (end - start) * i / n : start, v = recs[0].v;
        recs.forEach(function (r) { if (r.m <= at + 1) v = r.v; });
        pts.push({ label: stamp(new Date(at).toISOString()).slice(0, 10), value: v });
      }
    }
    var c = num(current);
    if (c != null && pts.length) pts.push({ label: L("Current", "当前"), value: c });
    return pts;
  }
  function chartPane(pts, series, opts) {
    if (pts.length < 2) return '<p class="vw-desc am-chart-empty">' + L("Not enough valuation points to draw a curve. See the token value history below.", "可用的计价点不足，无法绘制曲线；请查看下方代币价值变动记录。") + "</p>";
    var lo = Math.min.apply(null, pts.map(function (p) { return p.value; }));
    return CF.Vena.lineChart([{ label: series.label, color: series.color, values: pts.map(function (p) { return p.value; }) }], pts.map(function (p) { return p.label; }),
      { zero: lo <= 0 ? true : false, label: series.aria, tipFmt: opts.tip, axisFmt: opts.axis, height: 230 });
  }
  function chartTiles(t) {
    var V = CF.Vena, mode = screenMode();
    var valuePts = chartPoints(t, "afterValue", t.val), unitPts = chartPoints(t, "after", t.unit);
    var body;
    if (mode === "history-loading") body = '<div role="status" aria-live="polite">' + CF.skelTable(2) + "</div>";
    else if (mode === "history-error") body = '<p class="vw-desc" role="alert">' + L("Could not load the token value history.", "代币价值变动记录加载失败。") + "</p>";
    else body = '<div class="vw-tabs" role="tablist" aria-label="' + esc(L("Chart", "图表")) + '">' +
      '<button type="button" role="tab" data-am-tab="value" aria-selected="true">' + L("Token value", "代币价值") + "</button>" +
      '<button type="button" role="tab" data-am-tab="unit" aria-selected="false">' + L("Unit value", "代币单位价值") + "</button></div>" +
      '<div data-am-pane="value">' + chartPane(valuePts, { label: L("Token value (", "代币价值（") + curIc("USD") + L(")", "）"), aria: L("Token value over time", "代币价值走势"), color: "#3fb8ff" },
        { tip: function (v) { return "$" + usd2(v); } }) + "</div>" +
      '<div data-am-pane="unit" hidden>' + chartPane(unitPts, { label: L("Unit value (", "代币单位价值（") + curIc("USD") + L(")", "）"), aria: L("Unit value over time", "代币单位价值走势"), color: "#9fd8ff" },
        { tip: function (v) { return v + " " + cur("USD"); }, axis: function (v) { return (Math.round(v * 1000) / 1000) + ""; } }) + "</div>" +
      '<p class="vw-desc">' + L("Sampled from minting to the latest on-chain record; each step is an effective time in the token value history. The last point is the current value, which also reflects successful burns.",
        "从铸造取样至最近一条链上记录，每个台阶对应代币价值变动记录中的一次生效；末点为当前值，已计入成功销毁。") + "</p>";
    var chart = V.tile(8, V.head(L("Token value over time", "代币价值走势"), L("From the on-chain token value history", "来自链上代币价值变动记录")) + body, "am-chart");
    var adj = Math.max(0, t.hist.length - 1);
    var recent = t.hist.slice().reverse().slice(0, 4).map(function (r) {
      return "<li><span>" + stampTz(r.at) + '</span><b class="num">' + (r.before == null ? "—" : esc(r.before)) + " → " + esc(r.after) + "</b></li>";
    }).join("");
    var unit = V.tile(4, V.head(L("Unit value", "代币单位价值"), L("Latest value effective on chain", "链上最近一次生效的值")) +
      '<div class="vw-big am-unit-big">' + (t.unit == null ? '<span class="am-na">' + L("Not obtained", "未取得") + "</span>" : esc(t.unit) + "<small>" + curIc("USD") + "</small>") + "</div>" +
      '<p class="vw-desc">' + (t.historyPartial ? L("Only part of the history is available", "仅取得部分历史") : t.hist.length ? L(adj + (adj === 1 ? " adjustment" : " adjustments") + " since minting", "铸造后调整 " + adj + " 次") : L("No value history in the retrieved range", "已取得范围内无价值变动记录")) + "</p>" +
      (recent ? '<ul class="am-adj">' + recent + "</ul>" : "") +
      '<button type="button" class="btn-link am-more-link" data-am-anchor="am-value-history" aria-controls="am-value-history">' + L("Full token value history", "查看完整代币价值变动记录") + " →</button>", "am-unit-tile");
    return '<div class="vw-bento">' + chart + unit + "</div>";
  }

  /* 持有方汇总：按每一份持有（地址 × 质押去向）画分布条。 */
  function holdingParts(t) {
    var out = [], projects = [];
    t.holders.forEach(function (r) {
      r.parts.forEach(function (p) {
        var group = p.pledged ? "pledged" : p.released ? "released" : "free";
        var name = p.pledged ? (p.project && p.project.published ? nm(p.project.name) : L("Project not public yet", "项目尚未公开")) : V_short(r.address);
        if (p.pledged && projects.indexOf(name) < 0) projects.push(name);
        out.push({ group: group, label: name, address: r.address, value: num(p.qty) || 0, raw: p.qty });
      });
    });
    var pal = CF.Vena.PALETTE;
    out.forEach(function (p) { p.color = p.group === "pledged" ? pal[[0, 2, 6][projects.indexOf(p.label) % 3]] : p.group === "released" ? "#ffd09a" : "#55627a"; });
    return out;
  }
  function V_short(a) { return CF.Vena.short(a); }
  function holdingSummary(t) {
    var parts = holdingParts(t), total = parts.reduce(function (n, p) { return n + p.value; }, 0) || 1;
    var sum = function (g) { return parts.filter(function (p) { return p.group === g; }).reduce(function (n, p) { return n + p.value; }, 0); };
    /* 组内只有一份时直接用来源字符串，保留完整精度；多份合计只作近似展示。 */
    var amount = function (g) { var l = parts.filter(function (p) { return p.group === g; }); return l.length === 1 ? quantity(l[0].raw) : "≈ " + quantity(String(sum(g))); };
    var groups = [["pledged", L("Pledged", "已质押"), "#3fb8ff"], ["released", L("Released · awaiting withdrawal", "已释放 · 待提取"), "#ffd09a"], ["free", L("Not pledged", "未质押"), "#55627a"]]
      .filter(function (g) { return sum(g[0]) > 0; });
    return '<div class="am-hold-sum"><div class="vw-kpi-row">' + groups.map(function (g) {
        return CF.Vena.kpi(g[1], (sum(g[0]) / total * 100).toFixed(2) + "<small>%</small>", esc(amount(g[0])) + " " + esc(t.symbol || ""), g[2]);
      }).join("") + "</div>" +
      CF.Vena.alloc(parts.map(function (p) { return { label: p.label + " · " + quantity(p.raw), value: p.value, color: p.color }; })) + "</div>";
  }

  /* 价值流向：代币 → 质押去向分组 → 项目或地址；按持有数量，单位价值未取得时也成立。 */
  function flowMap(t) {
    if (!t.holders || !t.holders.length || /^holders-/.test(screenMode())) return "";
    var parts = holdingParts(t), W = 1000, H = Math.max(200, Math.min(320, 70 + parts.length * 44));
    var order = [["pledged", L("Pledged", "已质押")], ["released", L("Released", "已释放")], ["free", L("Not pledged", "未质押")]];
    var groups = order.map(function (g, gi) {
      var leaves = parts.filter(function (p) { return p.group === g[0]; });
      return { label: g[1], color: ["#3fb8ff", "#ffd09a", "#8b9ab3"][gi], leaves: leaves, value: leaves.reduce(function (n, p) { return n + p.value; }, 0) };
    }).filter(function (g) { return g.value > 0; });
    var total = groups.reduce(function (n, g) { return n + g.value; }, 0);
    if (!total) return "";
    function f(v) { return v >= 1e6 ? (v / 1e6).toFixed(2) + "M" : v >= 1e3 ? (v / 1e3).toFixed(1) + "K" : String(Math.round(v * 100) / 100); }
    var span = H - 20, gap = 12, colX = [250, 540, 780], bw = 10, leafN = parts.length;
    var sMid = (span - gap * (groups.length - 1)) / total, sLeaf = (span - 6 * (leafN - 1)) / total;
    var svg = '<svg class="vw-chart am-flow" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(L("Holding flow by token amount", "按持有数量的流向")) + '">' +
      '<rect x="' + colX[0] + '" y="10" width="' + bw + '" height="' + span + '" rx="3" fill="#3fb8ff"/>' +
      '<text x="' + (colX[0] - 14) + '" y="' + (H / 2) + '" text-anchor="end" class="am-flow-label">' + esc(tokenName(t)) + "</text>" +
      '<text x="' + (colX[0] - 14) + '" y="' + (H / 2 + 17) + '" text-anchor="end" class="axis">' + f(total) + " " + esc(t.symbol || "") + "</text>";
    var ty = 10, my = 10, ly = 10, mx = (colX[0] + colX[1]) / 2, mx2 = (colX[1] + colX[2]) / 2;
    groups.forEach(function (g) {
      var h = g.value * sMid, hT = g.value * span / total;
      svg += '<path d="M' + (colX[0] + bw) + " " + ty + "C" + mx + " " + ty + " " + mx + " " + my + " " + colX[1] + " " + my + "L" + colX[1] + " " + (my + h) + "C" + mx + " " + (my + h) + " " + mx + " " + (ty + hT) + " " + (colX[0] + bw) + " " + (ty + hT) + 'Z" fill="' + g.color + '" opacity=".3"/>' +
        '<rect x="' + colX[1] + '" y="' + my + '" width="' + bw + '" height="' + Math.max(2, h) + '" rx="3" fill="' + g.color + '"/>' +
        '<text x="' + (colX[1] + 18) + '" y="' + (my + Math.min(h / 2, 14) + 4) + '" class="am-flow-label">' + esc(g.label) + ' <tspan class="axis">' + f(g.value) + "</tspan></text>";
      var gy = my;
      g.leaves.forEach(function (l) {
        var lh = l.value * sLeaf, gh = l.value * sMid;
        svg += '<path d="M' + (colX[1] + bw) + " " + gy + "C" + mx2 + " " + gy + " " + mx2 + " " + ly + " " + colX[2] + " " + ly + "L" + colX[2] + " " + (ly + lh) + "C" + mx2 + " " + (ly + lh) + " " + mx2 + " " + (gy + gh) + " " + (colX[1] + bw) + " " + (gy + gh) + 'Z" fill="' + l.color + '" opacity=".24"/>' +
          '<rect x="' + colX[2] + '" y="' + ly + '" width="' + bw + '" height="' + Math.max(2, lh) + '" rx="2" fill="' + l.color + '"><title>' + esc(l.label + " · " + quantity(l.raw)) + "</title></rect>" +
          (lh > 9 ? '<text x="' + (colX[2] + 16) + '" y="' + (ly + lh / 2 + 4) + '" class="am-flow-leaf">' + esc(l.label) + ' <tspan class="axis">' + f(l.value) + "</tspan></text>" : "");
        gy += gh; ly += lh + 6;
      });
      ty += hT; my += h + gap;
    });
    return CF.Vena.tile(12, CF.Vena.head(L("Holding flow map", "持有流向图"), L("How the current token amount flows from the token to each pledge destination and holder", "当前代币数量从代币流向各质押去向与持有方")) +
      '<div class="am-flow-wrap">' + svg + "</svg></div>", "am-flow-tile");
  }

  /* 链上记录：铸造、存证、每次价值调整与每次成功销毁，按时间倒序；每条带交易哈希与浏览器链接。 */
  function chainRecords(t) {
    var V = CF.Vena, a = t.attest || {}, sym = esc(t.symbol || "");
    var items = [{ m: ms(t.at), title: L("Minted ", "铸造 ") + esc(quantity(t.qty)) + " " + sym, sub: V.hashPill(t.mintTx, "tx", { label: L("minting transaction hash", "铸造交易哈希") }), time: stampTz(t.at), tone: "" }];
    items.push({ m: a.at ? ms(a.at) : null, title: L("On-chain attestation", "链上存证") + (a.block ? ' · <span class="num">' + L("block #", "区块 #") + esc(String(a.block)) + "</span>" : ""),
      sub: a.tx ? V.hashPill(a.tx, "tx", { label: L("attestation transaction hash", "存证交易哈希") }) : '<span class="muted">' + L("Attestation transaction not obtained", "存证交易未取得") + "</span>",
      time: a.at ? stampTz(a.at) : dash(), tone: "mint" });
    t.hist.forEach(function (r) {
      if (r.before == null) return;
      items.push({ m: ms(r.at), title: L("Unit value adjusted ", "单位价值调整 ") + '<span class="num">' + esc(r.before) + " → " + esc(r.after) + "</span> " + curIc("USD"),
        sub: V.hashPill(r.tx, "tx", { label: L("transaction hash", "交易哈希") }), time: stampTz(r.at), tone: "lilac" });
    });
    t.burns.forEach(function (r) {
      items.push({ m: ms(r.at), title: L("Burned ", "成功销毁 ") + esc(quantity(r.qty)) + " " + sym, sub: V.hashPill(r.tx, "tx", { label: L("transaction hash", "交易哈希") }), time: stampTz(r.at), tone: "pink" });
    });
    items.sort(function (x, y) { return (y.m || 0) - (x.m || 0); });
    return V.tile(7, V.head(L("On-chain records", "链上记录"), L("Every transaction behind this token, newest first. Copy a hash or open it on Etherscan.", "与本代币相关的链上交易，按时间倒序；可复制哈希或在 Etherscan 查看。"),
      '<span class="vw-chip blue">' + items.length + L(" records", " 条") + "</span>") + V.timeline(items), "am-records");
  }

  function faqTile(t) {
    return CF.Vena.tile(12, CF.Vena.head("FAQ", "") + CF.Vena.faq([
      [L("How is the token value calculated?", "代币价值如何计算？"),
       L("Token value = current unburned amount × current unit value (" + cur("USD") + "). The unit value is the latest value effective on chain; every adjustment is listed in the token value history with its transaction hash.",
         "代币价值 = 当前未销毁数量 × 当前代币单位价值（" + cur("USD") + "）。单位价值以链上最近一次生效的值为准，每次调整都列在代币价值变动记录中，并附链上交易哈希。")],
      [L("Why can the token value differ from the original asset value?", "代币价值为什么会与原始资产价值不同？"),
       L("The original asset value is fixed at minting. The token value follows unit-value adjustments and successful burns. When the original asset is not in " + cur("USD") + ", it is compared only if a " + cur("USD") + " reference value was provided; it is never converted here.",
         "原始资产价值在铸造时确定；代币价值随单位价值调整与成功销毁变化。原始资产非 " + cur("USD") + " 计价时，只有提供了 " + cur("USD") + " 参考值才做比较，本页不自行折算。")],
      [L("What does a burn mean?", "销毁意味着什么？"),
       L("A successful burn permanently removes tokens from supply. Current unburned amount = successfully minted − successfully burned. Only successful burns are listed; a fully burned token stays visible as a historical record.",
         "成功销毁会将代币永久移出流通。当前未销毁数量 = 成功铸造数量 − 成功销毁数量。这里只列成功的销毁；全部销毁的代币仍作为历史记录保留可查。")],
      [L("What does “pledged” mean for a holder?", "持有方“已质押”是什么意思？"),
       L("The holder address is the pledge contract of a financing project, so that share backs the project. After a project closes or settles, the share is released and waits for withdrawal. A project that is not public yet is shown without its name.",
         "持有地址是某个融资项目的质押合约，这一份代币为该项目提供担保。项目关闭或结清后，这一份会被释放并等待提取；尚未公开的项目不显示名称。")],
      [L("How can I verify these facts myself?", "我如何自行核对这些信息？"),
       L("Every contract address and transaction hash on this page can be copied or opened on Etherscan: the token contract, minting, attestation, value adjustments and burns. This page shows facts as retrieved; it is not an assessment of credit risk.",
         "本页所有合约地址与交易哈希都可复制或在 Etherscan 打开：发行合约、铸造、存证、价值调整与销毁。本页只展示取得的事实，不构成信用风险评价。")],
      [L("Which time zone are the times in?", "页面时间是哪个时区？"),
       L("Times are shown in your time zone (" + tzName() + "), with the zone noted after each time. Receivable dates keep the zone of their source.",
         "时间按你的时区（" + tzName() + "）展示，并在每处时间后标注时区；应收日期保留来源时区。")]
    ]), "am-faq");
  }

  function pageDetail() {
    setTimeout(function () { renderDemoExtras(); observeDetailHeader(); }, 0);
    var t = tokenById(curTokenId());

    /* 标识不存在、格式非法与尚未准入（待审核、已退回）返回同一结果，不透露三者差别。 */
    if (!t) {
      return '<div class="vw-tile am-detail am-state">' + CF.empty(
        L("Content not found", "内容不存在"),
        L("Check that the link is complete, or go back to the Assets Plaza.", "请检查链接是否完整，或返回资产广场查找。"),
        '<a class="btn" href="#' + esc(CF.ENTRY[LIST] || "/assets") + '">' + L("Back to the Assets Plaza", "返回资产广场") + "</a>"
      ) + "</div>";
    }

    if (screenMode() === "detail-error") return '<div class="vw-tile am-detail am-state">' + CF.empty(L("Could not load token details", "代币详情读取失败"), L("Please retry. Your list position is preserved.", "请重试，原列表位置已保留。"), '<button class="btn" data-act="am-section-retry">' + L("Retry", "重试") + '</button>') + '</div>';

    /* 成对排布：发行方与注册地、数量与单位价值及代币价值、链与链 ID、合约与资产槽位各自相邻。 */
    var audit = AM.AUDIT;
    var info = section(L("Token information", "代币信息"),
      (screenMode() === 'current-retry' ? CF.note('warn', L('Could not refresh current values. The latest successful unit value is retained.', '当前值读取失败，保留最近成功单位价值。') + ' <button class="btn" data-act="am-section-retry">' + L('Retry','重试') + '</button>') : '') + '<div class="am-field-group"><h3>' + L("Issuance & valuation", "发行与计价") + '</h3>' + dl([
      [L("Issuer", "发行方"), esc(issuerName(t))],
      [L("Issuer country or region", "发行方注册国家或地区"), pick(AM.COUNTRIES, t.issuerCountry)],
      [L("Issuance platform", "来源发行平台"), pick(AM.PLATFORMS, t.platform)],
      [L("Token type", "代币类型"), esc(tokenKind())],
      [L("Successfully minted amount", "成功铸造数量"), qty(t.qty,t)],
      [L("Current unburned amount", "当前未销毁数量"), qty(t.current,t)],
      [L("Successfully burned amount", "成功销毁数量"), qty(t.burned,t)],
      [L("Unit token value", "代币单位价值"), unitValue(t.unit,t)],
      [L("Token value", "代币价值"), currentValue(t)],
      [L("Token symbol", "代币符号"), t.symbol ? '<span class="mono">' + esc(t.symbol) + "</span>" : dash()],
    ]) + '</div><div class="am-field-group"><h3>' + L("On-chain identifiers", "链上标识") + '</h3>' + dl([
      /* 铸造链：代币铸造所在的链，只读。 */
      [L("Minting chain", "铸造链"), network(AM.CHAIN)],
      [L("Chain ID", "链 ID"), '<span class="num">' + esc(String(AM.CHAIN_ID)) + "</span>"],
      [L("Token contract", "代币发行合约"), '<div class="am-long"><span>' + esc(nm(AM.CONTRACT.name)) + "</span>" +
        /* 发行合约地址是链上查验的必要事实，完整展示、不缩略。 */
        '<span class="am-addr"><span class="mono">' + esc(AM.CONTRACT.addr) + "</span>" +
        copyBtn(AM.CONTRACT.addr, L("Token contract address", "代币发行合约地址")) + CF.linkOut(CF.Vena.explorerUrl("address", AM.CONTRACT.addr), L("Open block explorer", "在区块浏览器打开")) + "</span></div>"],
      [L("Asset slot", "资产槽位"), '<span class="am-addr"><span class="mono">' + esc(t.slot) + "</span>" +
        copyBtn(t.slot, L("Asset slot", "资产槽位")) + "</span>"],
      [L("On-chain token IDs", "链上代币 ID"), '<div class="am-token-ids">' + t.tokenIds.map(function(id) { return '<span class="am-addr"><span class="mono">' + esc(id) + '</span>' + copyBtn(id,L("On-chain token ID", "链上代币 ID")) + '</span>'; }).join("") + '</div>'],
      [L("Decimals", "精度"), '<span class="num">' + esc(String(t.decimals)) + "</span>"],
      [L("Contract audit", "合约审计"), !audit ? dash() : !audit.done ? esc(L("Not audited", "未审计")) :
        '<div class="am-long"><span>' + esc(L("Audited", "已审计")) + " · " + esc(nm(audit.firm)) + "</span>" +
        '<span class="muted">' + esc(L("Report date ", "报告日期 ")) + '<span class="num">' + esc(audit.date) + "</span></span></div>"],
      [L("Minted at", "铸造时间"), stampTz(t.at)],
      [L("Minting transaction hash", "铸造交易哈希"), hashRow(t.mintTx)]
    ]) + '</div>' + burnHistory(t) + '<div class="am-field-group am-history-group">' + valueHistory(t) + '</div>', 'am-token',
      L("Issuance, valuation, on-chain identifiers, burns and value history", "发行与计价、链上标识、成功销毁与价值变动记录"));

    var origin = section(L("Basic information", "基础资料信息"), dl([
      [L("Seller", "卖方企业名"), esc(sellerName(t))],
      [L("Buyer", "买方企业名"), esc(buyerName(t))],
      [L("Original asset amount", "原始资产原币金额"), money(t.orig, t.origCcy)],
      [L("USD reference value", "已有 USD 参考值"), t.referenceUsd == null ? esc(L("Not provided", "未提供")) : money(t.referenceUsd,"USD")],
      [L("Buyer country or region", "买方注册国家或地区"), pick(AM.COUNTRIES, t.buyerCountry)],
      [L("Receivable formation date", "应收形成日期"), esc(t.from) + " (" + esc(t.dueZone) + ")"],
      [L("Receivable maturity", "应收到期时点"), esc(t.dueAt.replace("T", " ").replace("Z", "")) + " (" + esc(t.dueZone) + ")"],
      [L("Recourse", "追索安排"), pick(AM.RECOURSE, t.recourse)],
      [L("Trade type", "贸易类型"), pick(AM.TRADES,t.trade)],
      [L("Settlement method", "结算方式"), pick(AM.SETTLES,t.settle)],
      [L("Buyer confirmation", "确权情况"), !t.confirm ? unavailable() : !t.confirm.ok ? esc(L("Not confirmed", "未确权")) :
        '<div class="am-long"><span>' + esc(L("Confirmed", "已确权")) + "</span><span>" + stampTz(t.confirm.at) + "</span></div>"],
      [L("Assignment registration", "债权转让登记"), !t.registry ? unavailable() : !t.registry.done ? esc(L("Not registered", "未登记")) :
        esc(L("Registered", "已登记")) + " · " + esc(nm(AM.REGISTRIES[t.registry.agency]))]
    ]), 'am-origin', L("The underlying receivable as disclosed by the issuer", "发行方披露的底层应收账款"));

    var a = t.attest || {};
    /* 存证所在链给链名，不给链 ID；存证交易按这条链打开区块浏览器。 */
    var attest = section(L("On-chain attestation", "链上存证"), dl([
      [L("Attestation chain", "存证链"), a.chain ? network(a.chain) : dash()],
      [L("Block height", "区块高度"), a.block ? '<span class="num">' + a.block + "</span>" + CF.linkOut(CF.Vena.explorerUrl("block", a.block), L("Open block explorer", "在区块浏览器打开")) : dash()],
      [L("Attested at", "存证时间"), a.at ? stampTz(a.at) : dash()],
      [L("Attestation hash", "存证哈希"), a.hash
        ? '<div class="am-hash"><span class="hash">' + esc(shortHash(a.hash)) + "</span>" +
          copyBtn(a.hash, L("Attestation hash", "存证哈希")) + "</div>"
        : dash()],
      [L("Attestation transaction hash", "链上存证交易哈希"), hashRow(a.tx, a.chain)]
    ]), 'am-attest', L("Asset facts anchored on chain by the asset trust platform", "资产可信平台在链上留存的存证"), 5);

    return '<div class="am-detail">' + heroTiles(t) + kpiTiles(t) + chartTiles(t) + detailNavigation() +
      '<div class="vw-bento am-sections">' + info + origin + attest + chainRecords(t) + holdingTable(t) + flowMap(t) + faqTile(t) + "</div></div>";
  }

  /* ------------------------------------------------------------ 页脚 */
  function footerContent() {
    var V = CF.Vena;
    return '<div class="ft-in vw-foot">' +
      '<p class="ft-mark">' + (V ? V.wordmark() + ' · ' + V.slogan() : 'Vena WAVE') + '</p>' +
      '<p class="ft-tag">' + L("Cross-border receivables financing on tokenised assets.",
        "基于代币化资产的跨境应收账款融资。") + "</p>" +
      '<nav class="ft-links vw-foot-links" aria-label="' + L("Footer", "页脚") + '">' +
      ["terms:" + L("Terms", "服务协议"), "privacy:" + L("Privacy", "隐私声明"),
       "risk:" + L("Risk disclosure", "风险揭示"), "contact:" + L("Contact", "联系我们")]
        .map(function (s) {
          var i = s.indexOf(":");
          return '<a href="#' + esc(CF.ENTRY[LIST]) + '" data-act="deeplink" data-v="' + s.slice(0, i) + '">' +
            esc(s.slice(i + 1)) + "</a>";
        }).join("") + "</nav>" +
      '<div class="ft-meta"><span>' +
      L("Demonstration data — not real companies, amounts, receivables or transactions",
        "演示数据 —— 非真实企业、金额、应收账款或链上交易") + "</span>" +
      "<span>" + L("Time zone: ", "时区：") + esc(S.tz || "UTC") + "</span></div></div>";
  }

  function renderFoot() {
    var el = document.getElementById("foot");
    if (el) el.innerHTML = footerContent();
  }

  /* ------------------------------------------------------------ 模块接入 */
  var refocus = null;

  CF.renderFooter = renderFoot;
  // The homepage uses the same footer content, including translated links and time zone.
  CF.marketplaceFooterContent = footerContent;

  CF.review.register(LIST, {group:['Assets','资产广场'], states:['default','loading','empty','noresult','error'],
    scenarios:()=>[{id:'AM-L-BURNED',label:['Burned history remains searchable','全部销毁历史可搜索'],available:true,route:'/assets?q='+AM.TOKENS[1].no},{id:'AM-L-MISSING',label:['Unknown current facts','当前缺值保留历史'],available:true,route:'/assets?q='+AM.TOKENS[8].no},{id:'AM-L-VALUE',label:['Current value sorting','当前价值排序'],available:true,route:'/assets?sort=val&dir=asc'}],
    route:'/assets', set(value){cancelLoad();S.st=value;}, reset(){cancelLoad();S.st='default';}});
  CF.review.register(DETAIL, {group:['Assets','资产广场'], states:['default'],
    scenarios:()=>AM.SCREENS.map(function(scene) {return {id:scene.id,label:scene.label,available:true,
      route:'/assets/'+scene.pid+(scene.screen?'?screen='+scene.screen:''),description:['Static screen · '+scene.id,'静态画面 · '+scene.id]};})
      .concat([{id:'AM-D-UNLISTED',label:['Not admitted','未准入或不存在'],available:true,route:'/assets/'+AM.UNLISTED[0].pid}]),
    route:()=>'/assets/'+AM.TOKENS[4].pid});

  CF.define({
    id: "portal-asset-marketplace",
    pages: [LIST, DETAIL],
    dict: dict,
    content: function (page) {
      renderFoot();
      if (S.end !== "asset") {
        return CF.note("", L("This module ships the customer-facing pages only.",
                             "本模块只交付面客端页面。"));
      }
      if (page === LIST || page === DETAIL) {
        if (refocus) {
          var want = refocus;
          refocus = null;
          setTimeout(function () {
            var el = document.getElementById(want);
            if (!el) return;
            el.focus({ preventScroll: true });
            if (el.tagName === "INPUT") {
              try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) {}
            }
          }, 0);
        }
        return page === LIST ? pageList() : pageDetail();
      }
      return CF.note("", L("This page belongs to another module.", "该页面属于其他模块。") +
        ' <a href="#' + esc(CF.ENTRY[LIST]) + '">' + L("Back to the Assets Plaza", "返回资产广场") + "</a>");
    },
    onAct: function (act, v) {
      if (act === "copy") {
        copyValue(v);
        return true;
      }
      if (act === "deeplink") {
        if (/^S-FP-/.test(String(v))) {
          CF.toast(L("Opens this financing request in the Lending Plaza, which is outside this prototype.",
                     "该链接指向借贷广场的融资需求详情，不在本原型范围内。"));
        } else {
          CF.toast(L("This entry belongs to another module and is outside this prototype.",
                     "该入口属于其他模块，不在本原型范围内。"));
        }
        return true;
      }
      return false;
    }
  });

  /* 在公共事件分发之前处理本列表动作；不影响组合装载的消息中心。 */
  window.addEventListener("hashchange", function (e) {
    var fromToken = tokenIdFromPath(new URL(e.oldURL).hash.replace(/^#/, ""));
    cancelLoad(); resetHoldings(); syncEntry();
    if (isList()) returnFocus = fromToken;
  });
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]");
    if (!el || !curTokenId()) return;
    var act = el.dataset.act, value = el.dataset.v;
    if (["am-section-retry", "am-project"].indexOf(act) < 0) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (act === "am-project") {
      if (CF.AM.moduleReview) { CF.toast(L("Open this project in the full platform prototype.", "请在完整平台原型中打开该项目。")); return; }
      CF.AM.returnDetail = location.hash; location.hash = "#/project/" + value;
      return;
    }
    var q = new URLSearchParams(hashPath().split("?")[1] || ""); q.delete("screen");
    location.hash = '#/assets/' + curTokenId() + (q.size ? '?' + q.toString() : '');

  }, true);
  document.addEventListener("click", function (e) {
    if (!isList()) return;
    var el = e.target.closest("[data-act]");
    if (!el || el.disabled) return;
    var act = el.getAttribute("data-act"), value = el.getAttribute("data-v");
    rememberPosition();
    if (act === "st") { cancelLoad(); return; }
    if (act.indexOf("am-") !== 0 && act !== "clearfilter" && act !== "retry") return;
    e.preventDefault(); e.stopImmediatePropagation();
    var v = readView();
    if (act === "am-view") { marketView = value === 'table' ? 'table' : 'cards'; CF.render(); requestAnimationFrame(function(){document.querySelector('.mk-views [data-v="'+marketView+'"]')?.focus({preventScroll:true});}); }
    else if (act === "am-copy") copyValue(value);
    else if (act === "am-open") {
      cancelLoad();
      CF.ENTRY[DETAIL] = "/assets/" + value + "?return=" + encodeURIComponent(CF.ENTRY[LIST]);
      location.hash = "#" + CF.ENTRY[DETAIL];
    } else if (act === "am-more") appendBatch();
    else if (act === "am-size") { demoLimit = Number(value); writeView(v); }
    else if (act === "am-sort") {
      if (v.sort === value) v.dir = v.dir === "asc" ? "desc" : "asc";
      else { v.sort = value; v.dir = "desc"; }
      writeView(v);
    } else if (act === "am-search") {
      v.q = document.getElementById("am-q").value.trim(); refocus = "am-q"; writeView(v);
    } else if (act === "clearfilter") {
      v.ts = v.kind = v.issuer = v.q = ""; S.menu = null; writeView(v);
    } else if (act === "retry") { cancelLoad(); S.st = "default"; CF.render(); }
  }, true);
  document.addEventListener("change", function (e) {
    var el = e.target;
    if (!isList() || !el.closest("#content")) return;
    var v = readView();
    var group = el.getAttribute("data-filter");
    if (group) {
      var key = {"am-ts": "ts", "am-kind": "kind", "am-issuer": "issuer"}[group];
      if (!key) return;
      v[key] = Array.from(document.querySelectorAll('[data-filter="' + group + '"]'))
        .filter(function (b) { return b.checked; }).map(function (b) { return b.value; }).join(",");
    } else if (el.getAttribute("data-sort")) {
      var pair = String(el.value).split(":");
      v.sort = ["at", "val", "due"].indexOf(pair[0]) >= 0 ? pair[0] : "at";
      v.dir = pair[1] === "asc" ? "asc" : "desc";
    } else if (el.getAttribute("data-f")) v[el.getAttribute("data-f")] = el.value;
    else return;
    refocus = el.id; writeView(v);
  });
  document.addEventListener("keydown", function (e) {
    if (isList() && e.target.matches('tr[data-act="am-open"]') && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault(); e.stopPropagation(); e.target.click(); return;
    }
    if (e.key !== "Enter" || !e.target || e.target.id !== "am-q") return;
    e.preventDefault();
    var v = readView(); v.q = e.target.value.trim(); refocus = "am-q"; writeView(v);
  });

  /* 评审件双击与旧根地址直接进入资产广场，保留有效详情深链。 */
  if (!hashPath() || hashPath() === "/") location.hash = "#/assets";
  syncEntry();
  if (!CF.deferBoot) CF.boot();
})(window.CF);
