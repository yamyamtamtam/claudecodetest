// 如月駅シミュレーター - ゲームエンジン
(function () {
  const STORAGE_KEY = "kisaragi-records";
  const TYPE_SPEED_MS = 28;

  const state = {
    battery: 100,
    flags: {},
    postCount: 0
  };

  // ノードID → 背景シーン（CSS の body[data-scene] に対応）
  const SCENE_MAP = {
    start: "train",
    train_ride: "train",
    kisaragi_arrival: "station",
    explore_choice: "station",
    wait_platform: "station",
    wait_platform_2: "station",
    station_building: "building",
    tracks_walk: "tracks",
    tracks_walk_2: "tracks",
    festival_encounter: "festival",
    festival_bad_end: "festival",
    tunnel_bad_end: "tunnel",
    retreat_path: "crossing",
    taxi_bad_end: "crossing",
    normal_good_end: "dawn-good",
    true_good_end: "dawn-true",
    lost_bad_end: "dark"
  };

  // STORY からエンディング一覧を定義順に抽出（記録画面の並び順として使う）
  const ENDINGS = Object.keys(STORY)
    .map((key) => STORY[key])
    .filter((node) => node && typeof node === "object" && node.ending && node.endingId)
    .map((node) => ({ id: node.endingId, title: node.endingTitle, kind: node.ending }));

  const titleScreen = document.getElementById("title-screen");
  const playScreen = document.getElementById("play-screen");
  const startBtn = document.getElementById("start-btn");
  const collectionCountEl = document.getElementById("collection-count");
  const collectionListEl = document.getElementById("collection-list");
  const clearRecordsBtn = document.getElementById("clear-records-btn");

  const textEl = document.getElementById("story-text");
  const choicesEl = document.getElementById("choices");
  const batteryBar = document.getElementById("battery-bar");
  const batteryValue = document.getElementById("battery-value");
  const postCountEl = document.getElementById("post-count");

  let typingTimer = null;
  let isTyping = false;
  let pendingFinish = null;

  // ---------- 記録（localStorage） ----------

  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveRecord(endingId) {
    const records = loadRecords();
    if (!records.includes(endingId)) {
      records.push(endingId);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      } catch (e) {
        /* localStorage が使えない環境では記録を諦める */
      }
    }
  }

  function renderCollection() {
    const records = loadRecords();
    collectionCountEl.textContent = `${records.length}/${ENDINGS.length}`;
    collectionListEl.innerHTML = "";
    ENDINGS.forEach((ending) => {
      const li = document.createElement("li");
      const unlocked = records.includes(ending.id);
      li.className = unlocked ? `unlocked ending-${ending.kind}` : "locked";
      const mark = document.createElement("span");
      mark.className = "mark";
      mark.textContent = unlocked ? (ending.kind === "bad" ? "✕" : "✓") : "？";
      const label = document.createElement("span");
      label.textContent = unlocked ? ending.title : "？？？？？？？？？？";
      li.appendChild(mark);
      li.appendChild(label);
      collectionListEl.appendChild(li);
    });
    clearRecordsBtn.hidden = records.length === 0;
  }

  clearRecordsBtn.addEventListener("click", () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      /* noop */
    }
    renderCollection();
  });

  // ---------- ゲーム状態 ----------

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
    return { id: id, node: node };
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // 背景シーンとエンディングトーンを body の data 属性へ反映する
  function setScene(nodeId, node) {
    document.body.dataset.scene = SCENE_MAP[nodeId] || "station";
    if (node.ending) {
      document.body.dataset.ending = node.ending;
    } else {
      delete document.body.dataset.ending;
    }
  }

  function updateHUD() {
    batteryBar.style.width = state.battery + "%";
    batteryBar.classList.toggle("mid", state.battery <= 50 && state.battery > 25);
    batteryBar.classList.toggle("low", state.battery <= 25);
    batteryValue.textContent = state.battery + "%";
    postCountEl.textContent = "投稿 " + state.postCount;

    // バッテリー残量が減るほど画面のノイズ・グリッチが強まる
    let noise = 0;
    if (state.battery <= 10) noise = 3;
    else if (state.battery <= 30) noise = 2;
    else if (state.battery <= 60) noise = 1;
    document.body.dataset.noise = String(noise);
  }

  // ---------- タイプライター演出 ----------

  function stopTyping() {
    if (typingTimer) {
      clearInterval(typingTimer);
      typingTimer = null;
    }
    isTyping = false;
  }

  // prefixHtml: エンディングタイトルなど、タイプせず先頭に固定表示するHTML
  function typeText(rawText, prefixHtml, onDone) {
    stopTyping();
    const html = escapeHtml(rawText).replace(/\n/g, "<br>");
    textEl.innerHTML = (prefixHtml || "");
    isTyping = true;
    pendingFinish = () => {
      stopTyping();
      textEl.innerHTML = (prefixHtml || "") + html;
      if (onDone) onDone();
    };

    // <br> をひとまとまりのトークンとして扱い、1文字ずつ表示していく
    const tokens = html.match(/<br>|[\s\S]/g) || [];
    let i = 0;
    typingTimer = setInterval(() => {
      if (i >= tokens.length) {
        pendingFinish();
        return;
      }
      textEl.innerHTML = (prefixHtml || "") + tokens.slice(0, i + 1).join("");
      i += 1;
    }, TYPE_SPEED_MS);
  }

  function skipTypingIfActive() {
    if (isTyping && pendingFinish) {
      pendingFinish();
      return true;
    }
    return false;
  }

  // ---------- 描画 ----------

  function renderChoiceButtons(buttons) {
    choicesEl.innerHTML = "";
    buttons.forEach((def, idx) => {
      const btn = document.createElement("button");
      btn.className = "choice" + (def.extraClass ? " " + def.extraClass : "");
      const keyNum = document.createElement("span");
      keyNum.className = "key-num";
      keyNum.textContent = String(idx + 1);
      btn.appendChild(keyNum);
      btn.appendChild(document.createTextNode(def.label));
      btn.onclick = def.onClick;
      choicesEl.appendChild(btn);
    });
  }

  function renderEnding(node) {
    saveRecord(node.endingId);
    const title = escapeHtml(node.endingTitle);
    const prefix = `<span class="ending-title ${node.ending}" data-text="${title}">${title}</span>`;
    choicesEl.innerHTML = "";
    typeText(node.text, prefix, () => {
      renderChoiceButtons([
        {
          label: "もう一度選び直す",
          extraClass: "restart",
          onClick: () => {
            resetState();
            goTo("start");
          }
        },
        {
          label: "タイトルへ戻る",
          extraClass: "to-title",
          onClick: () => {
            showTitle();
          }
        }
      ]);
    });
  }

  function renderStory(node) {
    choicesEl.innerHTML = "";
    typeText(node.text, "", () => {
      renderChoiceButtons(
        node.choices.map((choice) => ({
          label: choice.label,
          onClick: () => {
            applyEffect(choice.effect, choice.battery);
            goTo(choice.next);
          }
        }))
      );
    });
  }

  function goTo(id) {
    const resolved = resolveNode(id);
    const node = resolved.node;
    if (node.battery || node.effect) {
      applyEffect(node.effect, node.battery);
    }
    setScene(resolved.id, node);
    updateHUD();
    if (node.ending) {
      renderEnding(node);
    } else {
      renderStory(node);
    }
  }

  // ---------- 画面切り替え ----------

  function showTitle() {
    stopTyping();
    playScreen.hidden = true;
    titleScreen.hidden = false;
    document.body.dataset.scene = "title";
    document.body.dataset.noise = "0";
    delete document.body.dataset.ending;
    renderCollection();
  }

  function showPlay() {
    titleScreen.hidden = true;
    playScreen.hidden = false;
    resetState();
    goTo("start");
  }

  startBtn.addEventListener("click", showPlay);

  // ---------- キーボード操作 ----------

  document.addEventListener("keydown", (e) => {
    if (!titleScreen.hidden) {
      if (e.key === "Enter") {
        e.preventDefault();
        showPlay();
      }
      return;
    }

    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (skipTypingIfActive()) return;
      const buttons = choicesEl.querySelectorAll("button.choice");
      if (buttons.length === 1) buttons[0].click();
      return;
    }

    const num = parseInt(e.key, 10);
    if (!Number.isNaN(num) && num >= 1 && num <= 9) {
      if (isTyping) return;
      const buttons = choicesEl.querySelectorAll("button.choice");
      if (buttons[num - 1]) buttons[num - 1].click();
    }
  });

  textEl.addEventListener("click", () => {
    skipTypingIfActive();
  });

  // ---------- 初期化 ----------

  showTitle();
})();
