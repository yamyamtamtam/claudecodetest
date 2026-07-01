// 如月駅シミュレーター - ゲームエンジン
(function () {
  const state = {
    battery: 100,
    flags: {},
    postCount: 0
  };

  const textEl = document.getElementById("story-text");
  const choicesEl = document.getElementById("choices");
  const batteryBar = document.getElementById("battery-bar");
  const batteryValue = document.getElementById("battery-value");
  const postCountEl = document.getElementById("post-count");

  function resetState() {
    state.battery = 100;
    state.flags = {};
    state.postCount = 0;
  }

  function applyEffect(effect, batteryDelta) {
    if (typeof batteryDelta === "number") {
      state.battery = Math.max(0, Math.min(100, state.battery + batteryDelta));
    }
    if (effect) {
      if (effect.flags) Object.assign(state.flags, effect.flags);
      if (effect.incPost) state.postCount += 1;
    }
  }

  function resolveNode(id) {
    let node = STORY[id];
    let guard = 0;
    while (typeof node === "function") {
      id = node(state);
      node = STORY[id];
      guard += 1;
      if (guard > 20) throw new Error("story graph resolution did not terminate: " + id);
    }
    return node;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function updateHUD() {
    batteryBar.style.width = state.battery + "%";
    batteryBar.classList.toggle("low", state.battery <= 20);
    batteryValue.textContent = state.battery + "%";
    postCountEl.textContent = state.postCount + " 件";
  }

  function renderEnding(node) {
    const titleClass = node.ending === "bad" ? "ending-title bad" : "ending-title";
    textEl.innerHTML =
      `<span class="${titleClass}">${escapeHtml(node.endingTitle)}</span>` +
      escapeHtml(node.text).replace(/\n/g, "<br>");

    choicesEl.innerHTML = "";
    const restartBtn = document.createElement("button");
    restartBtn.className = "choice restart";
    restartBtn.textContent = "もう一度最初から";
    restartBtn.onclick = () => {
      resetState();
      goTo("start");
    };
    choicesEl.appendChild(restartBtn);
  }

  function renderStory(node) {
    textEl.innerHTML = escapeHtml(node.text).replace(/\n/g, "<br>");
    choicesEl.innerHTML = "";
    node.choices.forEach((choice) => {
      const btn = document.createElement("button");
      btn.className = "choice";
      btn.textContent = choice.label;
      btn.onclick = () => {
        applyEffect(choice.effect, choice.battery);
        goTo(choice.next);
      };
      choicesEl.appendChild(btn);
    });
  }

  function goTo(id) {
    const node = resolveNode(id);
    if (node.battery || node.effect) {
      applyEffect(node.effect, node.battery);
    }
    updateHUD();
    if (node.ending) {
      renderEnding(node);
    } else {
      renderStory(node);
    }
  }

  goTo("start");
})();
