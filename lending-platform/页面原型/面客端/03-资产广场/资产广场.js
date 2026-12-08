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
  var demoLimit = AM.TOKENS.length, hits = [], marketView = "cards";
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  function number(value, fallback, max, precise) {
    var n = Number(value);
    return Number.isFinite(n) && n >= 0 ? Math.min(max, precise ? n : Math.floor(n)) : fallback;
  }
  function readView() {
    var h = isList() ? hashPath() : CF.ENTRY[LIST] || "/assets";
    var q = new URLSearchParams(h.split("?")[1] || "");
    var v = { ts: "", kind: "", issuer: "", q: "", sort: "at", dir: "desc",
      loaded: 20, scroll: 0, outer: 0, anchor: "", offset: 0, screen: "" };
    ["ts", "kind", "issuer", "q", "sort", "dir", "anchor", "screen"].forEach(function (key) {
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
    if (v.screen) q.set("screen", v.screen);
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
    v.loaded = 20; v.scroll = v.outer = v.offset = 0; v.anchor = ""; v.screen = "";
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
      navAssets: "Asset marketplace", navPlaza: "Lending marketplace",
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
    return '<section class="card am-sec" id="am-holdings" tabindex="-1"><div class="card-head"><h2>' + title + '</h2></div>' + body + '</section>';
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
    /* 头部汇总：累计上架笔数与累计上架价值，均为历史发生额。范围是当前筛选与搜索匹配的全部已准入代币，
       含失效、部分销毁和全部销毁的代币；按各笔成功铸造数量 × 铸造时初始单位价值求和，不随调价或销毁变化。
       累计上架笔数即列表的匹配笔数。初始单位价值未取得的笔仍计笔数，不当零计入价值。 */
    var priced = rows.filter(function (t) { return t.initUnit != null && t.qty != null; });
    var unpriced = total - priced.length;
    var value = priced.reduce(function (n, t) { return n + Number(t.qty) * Number(t.initUnit); }, 0);

    ensureLoad(v, total);
    afterList(v);

    var head = '<div class="page-head"><div>' +
      '<h1 class="page-title">' + L("Asset marketplace", "资产广场") + "</h1></div></div>";

    /* 头部汇总与列表同批到达：加载中给骨架，首批或汇总读取失败不给 0、也不沿用上一次的数值。 */
    var wait = S.st === "loading" || (S.st === "default" && load.phase === "initial");
    var summaryFailed = S.st === "error" || S.st === "default" && v.screen === "summary-error";
    function statV(html) {
      if (wait) return '<div class="v"><span class="skel am-skel-v"></span></div>';
      if (summaryFailed) return '<div class="v am-summary-failed">' + L("Unavailable", "读取失败") + "</div>";
      return '<div class="v">' + html + "</div>";
    }
    var valueHtml = !priced.length && unpriced ? unavailable() : CF.market.amount(value, "USD", { icon: true });
    var valueNote = '<div class="n">' + L("At each token’s initial unit value when minted", "按各笔铸造时初始单位价值计算") + "</div>" +
      (!wait && !summaryFailed && unpriced ? '<div class="n am-summary-gap">' + CF.tag("warn", L("Not fully obtained", "未完整取得")) +
        "<span>" + L(unpriced + (unpriced === 1 ? " record" : " records") + " not included in the value", unpriced + " 笔未纳入价值合计") + "</span></div>" : "");
    var summary = '<div class="mk-overview am-overview"><div class="stat-strip am-summary">' +
      '<div class="s"><div class="k">' + L("Cumulative listed value", "累计上架价值") + "</div>" + statV(valueHtml) + valueNote + "</div>" +
      '<div class="s"><div class="k">' + L("Cumulative listings", "累计上架笔数") + "</div>" +
      statV('<span class="num">' + total + '</span><span class="am-summary-unit">' + L(total === 1 ? "record" : "records", "笔") + "</span>") + "</div></div>" +
      (S.st === "default" && v.screen === "summary-error" ? '<div class="am-summary-retry" role="alert"><span>' +
        L("Couldn’t load the totals. The list below is unaffected.", "汇总读取失败，下方列表不受影响。") + "</span>" +
        '<button class="btn" type="button" data-act="am-summary-retry">' + L("Retry", "重试") + "</button></div>" : "") + "</div>";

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
        '<th scope="col" class="mk-network-col">' + L("Network", "网络") + "</th>" +
        '<th scope="col">' + L("Token", "代币") + "</th>" +
        '<th scope="col">' + L("Token number", "代币编号") + "</th>" +
        '<th scope="col">' + L("Issuer", "发行方") + "</th>" +
        '<th scope="col" class="am-col-x">' + L("Token type", "代币类型") + "</th>" +
        '<th scope="col" class="am-r">' + L("Current unburned amount", "当前未销毁数量") + "</th>" +
        sortTh("val", L("Token value", "代币价值"), "am-r") +
        '<th scope="col">' + L("Validity / burn facts", "有效性／销毁事实") + "</th>" +
        sortTh("at", L("Minted at", "铸造时间"), "am-col-x", '<span class="am-tz">' + esc(tzName()) + "</span>") +
        '<th scope="col" class="am-col-x">' + L("Token contract", "代币发行合约") + "</th>" +
        '<th scope="col" class="am-col-x">' + L("Asset slot", "资产槽位") + "</th>" +
        '<th scope="col" class="am-col-x">' + L("On-chain token ID", "链上代币 ID") + "</th>" +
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
        tools:fullBar(wait || S.st === "error" || !S.listFull ? null : total),content:body}) + '</div>';
  }

  /* 列表可放大到整窗，便于连续核对长列表；再次点击或 Esc 还原。
     匹配笔数在默认态由头部「累计上架笔数」承载；放大态头部汇总收起，由工具栏给出同一数值。 */
  function fullBar(total) {
    return '<div class="am-toolbar-end">' + (total === null ? '' : '<span class="am-total" role="status">' +
      esc(L(total + (total === 1 ? " record" : " records"), "共 " + total + " 笔")) + '</span>') +
      '<button class="btn icon" type="button" id="am-full" data-act="list-full" data-v="am-full" aria-pressed="' + !!S.listFull +
      '" title="' + esc(S.listFull ? L("Back to the compact list", "收起，回到精简列表") : L("Expand to show all fields", "放大，查看全部信息")) +
      '" aria-label="' + esc(S.listFull ? L("Back to the compact list", "收起，回到精简列表") : L("Expand to show all fields", "放大，查看全部信息")) + '">' +
      (S.listFull ? CF.ICON.close : CF.ICON.expand) + "</button></div>";
  }

  function listRow(t) {
    var mark = tokenLogo(t);
    return '<tr tabindex="0" aria-label="' + esc(L("Open token details: ", "打开代币详情：") + t.no + " · " + issuerName(t)) + '" data-act="am-open" data-v="' + esc(t.pid) + '">' +
      '<td class="mk-network-cell" data-label="' + esc(L("Network", "网络")) + '">' + network(AM.CHAIN) + '</td>' +
      '<td class="mk-item-cell" data-label="' + esc(L("Token", "代币")) + '"><div class="tok">' + mark +
        '<span class="tok-name">' + esc(tokenName(t)) + "</span></div></td>" +
      '<td data-label="' + esc(L("Token number", "代币编号")) + '"><div class="cell-wrap">' +
        '<button class="btn-link mono am-id" type="button" data-act="am-copy" data-v="' + esc(t.no) + '" aria-label="' +
        esc(L("Copy token ID: ", "复制代币编号：") + t.no) + '" title="' + L("Copy token ID", "复制代币编号") + '">' + esc(t.no) + "</button></div></td>" +
      '<td data-label="' + esc(L("Issuer", "发行方")) + '">' + esc(issuerName(t)) + "</td>" +
      '<td class="am-col-x" data-label="' + esc(L("Token type", "代币类型")) + '">' + esc(tokenKind()) + "</td>" +
      /* 单元格展示完整当前量与实际符号。 */
      '<td data-label="' + esc(L("Current unburned amount", "当前未销毁数量")) + '" class="am-r"><div class="cell-wrap am-number">' + qty(t.current,t) + '</div></td>' +
      '<td data-label="' + esc(L("Token value", "代币价值")) + '" class="am-r"><div class="cell-wrap am-number">' + currentValue(t) + '</div></td>' +
      '<td data-label="' + esc(L("Validity / burn facts", "有效性／销毁事实")) + '">' + '<div class="am-statuses">' + tsTag(t) + burnTag(t) + '</div></td>' +
      '<td data-label="' + esc(L("Minted at", "铸造时间")) + '" class="am-at am-col-x"><span class="am-stamp">' + stamp(t.at) + '</span></td>' +
      '<td data-label="' + esc(L("Token contract", "代币发行合约")) + '" class="am-col-x"><div class="cell-wrap">' +
        '<button class="btn-link mono am-id" type="button" data-act="am-copy" data-v="' + esc(AM.CONTRACT.addr) + '" aria-label="' +
        esc(L("Copy token contract address: ", "复制代币发行合约地址：") + AM.CONTRACT.addr) + '" title="' + esc(AM.CONTRACT.addr) + '">' + esc(shortAddr(AM.CONTRACT.addr)) + "</button></div></td>" +
      '<td data-label="' + esc(L("Asset slot", "资产槽位")) + '" class="am-col-x"><span class="mono am-slot">' + esc(t.slot) + "</span></td>" +
      '<td class="am-col-x" data-label="' + L("On-chain token ID", "链上代币 ID") + '"><div class="am-token-ids">' + t.tokenIds.map(function(id){return '<span class="mono">' + esc(id) + '</span>';}).join("") + '</div></td>' +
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
      '</span><span class="mk-money-unit">USD</span></span>';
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
  function section(title, inner, id) {
    return '<section class="card am-sec"' + (id ? ' id="' + id + '" tabindex="-1"' : '') + '><div class="card-head"><h2>' + esc(title) + "</h2></div>" +
      '<div class="card-b">' + inner + "</div></section>";
  }
  /* 第三个元素为 true 的字段占整行：合约地址与两个哈希在半行里读不完。 */
  function dl(pairs) {
    return "<dl class=\"dl\">" + pairs.map(function (p) {
      return '<div class="am-fact' + (p[2] ? ' wide' : '') + '"><dt>' + esc(p[0]) + '</dt><dd>' + p[1] + '</dd></div>';
    }).join("") + "</dl>";
  }

  function pageDetail() {
    setTimeout(function () { renderDemoExtras(); observeDetailHeader(); }, 0);
    var t = tokenById(curTokenId());

    /* 标识不存在、格式非法与尚未准入（待审核、已退回）返回同一结果，不透露三者差别。 */
    if (!t) {
      return '<div class="card am-detail">' + CF.empty(
        L("Content not found", "内容不存在"),
        L("Check that the link is complete, or go back to the asset marketplace.", "请检查链接是否完整，或返回资产广场查找。"),
        ""
      ) + "</div>";
    }

    if (screenMode() === "detail-error") return '<div class="am-detail">' + CF.empty(L("Could not load token details", "代币详情读取失败"), L("Please retry. Your list position is preserved.", "请重试，原列表位置已保留。"), '<button class="btn" data-act="am-section-retry">' + L("Retry", "重试") + '</button>') + '</div>';
    var mark = tokenLogo(t, "am-mark");

    /* 顶部只做身份识别：标识图、名称与代币状态同一行，编号与状态依据合为一行；
       发行方、账期、链等事实只在下方分区出现一次，不在顶部重复摘要。 */
    var overview = '<section class="am-ov"><div class="am-ov-top">' + mark + '<div class="am-ov-id">' +
        '<div class="am-ov-title"><h1 class="page-title">' + esc(tokenName(t)) + "</h1>" + tsTag(t) + burnTag(t) + "</div>" +
        '<div class="am-ov-meta"><span class="am-ov-no"><span class="mono">' + esc(t.no) + "</span>" +
        copyBtn(t.no, L("Token number", "代币编号")) + '</span><span class="am-ov-why">' + esc(tsWhy(t)) + "</span></div>" +
      "</div></div>" + (t.current === "0" ? CF.note("", L("Historical record · fully burned. Current supply and value are zero.", "历史记录 · 已全部销毁，当前数量与价值为零。")) : "") + "</section>";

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
        copyBtn(AM.CONTRACT.addr, L("Token contract address", "代币发行合约地址")) + "</span></div>"],
      [L("Asset slot", "资产槽位"), '<span class="am-addr"><span class="mono">' + esc(t.slot) + "</span>" +
        copyBtn(t.slot, L("Asset slot", "资产槽位")) + "</span>"],
      [L("On-chain token IDs", "链上代币 ID"), '<div class="am-token-ids">' + t.tokenIds.map(function(id) { return '<span class="am-addr"><span class="mono">' + esc(id) + '</span>' + copyBtn(id,L("On-chain token ID", "链上代币 ID")) + '</span>'; }).join("") + '</div>'],
      [L("Decimals", "精度"), '<span class="num">' + esc(String(t.decimals)) + "</span>"],
      [L("Contract audit", "合约审计"), !audit ? dash() : !audit.done ? esc(L("Not audited", "未审计")) :
        '<div class="am-long"><span>' + esc(L("Audited", "已审计")) + " · " + esc(nm(audit.firm)) + "</span>" +
        '<span class="muted">' + esc(L("Report date ", "报告日期 ")) + '<span class="num">' + esc(audit.date) + "</span></span></div>"],
      [L("Minted at", "铸造时间"), stampTz(t.at)],
      [L("Minting transaction hash", "铸造交易哈希"), hashRow(t.mintTx)]
    ]) + '</div>' + burnHistory(t) + '<div class="am-field-group am-history-group">' + valueHistory(t) + '</div>', 'am-token');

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
    ]), 'am-origin');

    var a = t.attest || {};
    /* 存证所在链给链名，不给链 ID；存证交易按这条链打开区块浏览器。 */
    var attest = section(L("On-chain attestation", "链上存证"), dl([
      [L("Attestation chain", "存证链"), a.chain ? network(a.chain) : dash()],
      [L("Block height", "区块高度"), a.block ? '<span class="num">' + a.block + "</span>" : dash()],
      [L("Attested at", "存证时间"), a.at ? stampTz(a.at) : dash()],
      [L("Attestation hash", "存证哈希"), a.hash
        ? '<div class="am-hash"><span class="hash">' + esc(shortHash(a.hash)) + "</span>" +
          copyBtn(a.hash, L("Attestation hash", "存证哈希")) + "</div>"
        : dash()],
      [L("Attestation transaction hash", "链上存证交易哈希"), hashRow(a.tx, a.chain)]
    ]), 'am-attest');

    return '<div class="am-detail">' + overview + detailNavigation() + info + origin + attest + holdingTable(t) + "</div>";
  }

  /* ------------------------------------------------------------ 页脚 */
  function footerContent() {
    return '<div class="ft-in">' +
      '<p class="ft-mark">Harbour Credit</p>' +
      '<p class="ft-tag">' + L("Cross-border receivables financing on tokenised assets.",
        "基于代币化资产的跨境应收账款融资。") + "</p>" +
      '<nav class="ft-links" aria-label="' + L("Footer", "页脚") + '">' +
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
    scenarios:()=>[{id:'AM-L-BURNED',label:['Burned history remains searchable','全部销毁历史可搜索'],available:true,route:'/assets?q='+AM.TOKENS[1].no},{id:'AM-L-MISSING',label:['Unknown current facts','当前缺值保留历史'],available:true,route:'/assets?q='+AM.TOKENS[8].no},{id:'AM-L-VALUE',label:['Current value sorting','当前价值排序'],available:true,route:'/assets?sort=val&dir=asc'},{id:'AM-L-INITIAL-MISSING',label:['Totals · initial unit value missing','汇总 · 初始单位价值未取得'],available:true,route:'/assets?issuer=5'},{id:'AM-L-TOTALS-ERROR',label:['Totals could not load','汇总读取失败'],available:true,route:'/assets?screen=summary-error'}],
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
        ' <a href="#' + esc(CF.ENTRY[LIST]) + '">' + L("Back to the asset marketplace", "返回资产广场") + "</a>");
    },
    onAct: function (act, v) {
      if (act === "copy") {
        copyValue(v);
        return true;
      }
      if (act === "deeplink") {
        if (/^S-FP-/.test(String(v))) {
          CF.toast(L("Opens this financing request in the lending marketplace, which is outside this prototype.",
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
    else if (act === "am-summary-retry") { v.screen = ""; replaceView(v); CF.render(); }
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
