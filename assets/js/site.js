/* Wake — accessible lightbox, theme preview tabs, copy buttons, Puck hold-Space demo */
(function () {
  function isZhPage() {
    return (document.documentElement.getAttribute("lang") || "").toLowerCase().startsWith("zh");
  }

  function initLangPrefLinks() {
    document.querySelectorAll(".lang-toggle a[data-pref-lang]").forEach((a) => {
      a.addEventListener("click", () => {
        try {
          localStorage.setItem("wake_lang", a.getAttribute("data-pref-lang"));
        } catch (_) {
          /* ignore */
        }
      });
    });
  }

  function initLightbox() {
    const triggers = document.querySelectorAll("[data-lightbox]");
    if (!triggers.length) return;

    const dialog = document.createElement("dialog");
    dialog.className = "lightbox";
    dialog.innerHTML =
      '<div class="lightbox-shell">' +
      '<img class="lightbox-img" alt="">' +
      '<div class="lightbox-bar">' +
      '<span class="lightbox-caption"></span>' +
      '<button type="button" class="lightbox-close"></button>' +
      "</div>" +
      "</div>";
    document.body.appendChild(dialog);

    const img = dialog.querySelector(".lightbox-img");
    const cap = dialog.querySelector(".lightbox-caption");
    const closeBtn = dialog.querySelector(".lightbox-close");

    triggers.forEach((btn) => {
      btn.addEventListener("click", () => {
        const innerImg = btn.querySelector("img");
        img.src = btn.getAttribute("data-lightbox") || (innerImg ? innerImg.src : "");
        img.alt = innerImg ? innerImg.alt : "";
        cap.textContent = btn.getAttribute("data-cap") || (innerImg ? innerImg.alt : "");
        closeBtn.textContent = isZhPage() ? "关闭" : "Close";
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        }
      });
    });

    closeBtn.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
  }

  function initThemeTabs() {
    document.querySelectorAll("[data-theme-switch]").forEach((group) => {
      const targetId = group.getAttribute("data-theme-switch");
      const container = targetId ? document.getElementById(targetId) : null;
      if (!container) return;

      const btns = group.querySelectorAll("[data-theme-val]");
      const panels = container.querySelectorAll("[data-theme-panel]");

      btns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = btn.getAttribute("data-theme-val");
          btns.forEach((b) =>
            b.setAttribute("aria-selected", b === btn ? "true" : "false")
          );
          panels.forEach((p) => {
            p.hidden = p.getAttribute("data-theme-panel") !== val;
          });
        });
      });
    });
  }

  function initCopyButtons() {
    document.querySelectorAll("[data-copy-target]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const target = document.getElementById(btn.getAttribute("data-copy-target"));
        if (!target) return;
        const zh = isZhPage();
        try {
          await navigator.clipboard.writeText(target.textContent.trim());
          btn.textContent = zh ? "已复制" : "Copied";
          setTimeout(() => {
            btn.textContent = zh ? "复制" : "Copy";
          }, 1600);
        } catch (_) {
          btn.textContent = zh ? "请手动复制" : "Select text";
        }
      });
    });
  }

  function initPuckSimulator() {
    const sim = document.getElementById("puck-sim");
    if (!sim) return;

    const spaceBtn = document.getElementById("puck-space-btn");
    const fill = document.getElementById("puck-space-fill");
    const statusText = document.getElementById("puck-status-text");
    const log = document.getElementById("puck-sim-log");
    const targetBtns = Array.from(sim.querySelectorAll(".puck-target-btn"));

    const HOLD_MS = 200;
    let timer = null;
    let armed = false;
    let spaceDown = false;

    function zh() {
      return isZhPage();
    }

    function setIdleStatus() {
      sim.classList.remove("is-armed");
      statusText.textContent = zh() ? "正常打字模式" : "Typing mode";
    }

    function setArmedStatus() {
      sim.classList.add("is-armed");
      statusText.textContent = zh()
        ? "已触发 · 按下 B / G / T / N"
        : "Armed · tap B / G / T / N";
    }

    function armStart() {
      if (spaceDown) return;
      spaceDown = true;
      spaceBtn.classList.add("is-down");
      fill.style.transition = `transform ${HOLD_MS}ms linear`;
      fill.style.transform = "scaleX(1)";
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!spaceDown) return;
        armed = true;
        setArmedStatus();
      }, HOLD_MS);
    }

    function armRelease() {
      if (!spaceDown) return;
      const wasArmed = armed;
      spaceDown = false;
      armed = false;
      clearTimeout(timer);
      spaceBtn.classList.remove("is-down");
      fill.style.transition = "transform 120ms ease-out";
      fill.style.transform = "scaleX(0)";
      setIdleStatus();
      if (!wasArmed) {
        log.textContent = zh()
          ? "短按释放 → 正常输入空格"
          : 'Short tap → inserted normal space " "';
      }
    }

    function triggerKey(k) {
      const upper = k.toUpperCase();
      const match = targetBtns.find((b) => b.getAttribute("data-puck-key") === upper);
      if (!match) return;
      const appName = match.getAttribute("data-puck-app");
      if (!armed) {
        log.textContent = zh()
          ? `先按住空格 200ms，再按 ${upper} 切换 ${appName}。`
          : `Hold Space for 200ms first, then press ${upper}.`;
        return;
      }
      targetBtns.forEach((b) => b.classList.toggle("is-active", b === match));
      log.textContent = zh()
        ? `Space + ${upper} → 已切换到 ${appName}`
        : `Space + ${upper} → switched to ${appName}`;
    }

    spaceBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      armStart();
    });
    window.addEventListener("pointerup", armRelease);
    window.addEventListener("pointercancel", armRelease);

    targetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.getAttribute("data-puck-key");
        if (armed) {
          triggerKey(k);
        } else {
          const appName = btn.getAttribute("data-puck-app");
          targetBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
          log.textContent = zh()
            ? `Space + ${k} 绑定 ${appName}（按住下方空格 200ms 可实时触发）`
            : `Space + ${k} → binds to ${appName} (hold Space 200ms to try live)`;
        }
      });
    });

    window.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.repeat) return;
        e.preventDefault();
        armStart();
      } else if (armed && e.key && /^[bgtnBGTN]$/.test(e.key)) {
        e.preventDefault();
        triggerKey(e.key);
      }
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "Space") {
        armRelease();
      }
    });

    setIdleStatus();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initLangPrefLinks();
    initLightbox();
    initThemeTabs();
    initCopyButtons();
    initPuckSimulator();
  });
})();
