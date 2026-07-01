// 如月駅シミュレーター - ストーリーデータ
// 各ノード: text, choices[]（label, next, battery/effect）, もしくは next が関数の場合は state を見て分岐先を決める

const STORY = {

  start: {
    text: "深夜0時をまわったころ、あなたは私鉄のローカル線に揺られていた。\n車内はがらんとして、乗客は数えるほどしかいない。\nポケットの中のスマートフォンのバッテリーは満タン、100%。\n\n特に変わったことはない、はずだった。",
    choices: [
      { label: "電車に揺られ続ける", next: "train_ride" }
    ]
  },

  train_ride: {
    text: "ふと窓の外を見ると、見覚えのない駅名が続けざまに流れていく。\nいつもなら7つ目で着くはずの駅に、もう15分以上乗っている。\n車内アナウンスは、聞いたことのない駅名を告げ続けている。",
    choices: [
      { label: "様子がおかしいと気づき、警戒する", next: "kisaragi_arrival", effect: { flags: { alert: true } } },
      { label: "気のせいだと思い、スマホをいじり続ける", next: "kisaragi_arrival", battery: -15 }
    ]
  },

  kisaragi_arrival: {
    text: "電車は急に減速し、聞いたこともない駅に停車した。\n扉が開いたきり、なぜか閉まらない。\n他の乗客の姿はいつの間にか消えている。\n\nおそるおそる降りると、ホームの案内板には掠れた文字でこう書かれていた。\n「如月」",
    battery: -15,
    choices: [
      { label: "SNSに状況を投稿しておく", next: "explore_choice", battery: -20, effect: { flags: { posted: true }, incPost: true } },
      { label: "投稿はせず、まず周囲を確認する", next: "explore_choice" }
    ]
  },

  explore_choice: {
    text: "駅には人の気配がない。街灯もなく、時刻はわからないが、空はまだ夜のままだ。\nホームの先には錆びた線路が闇の中へ続いている。",
    choices: [
      { label: "このままホームで電車を待つ", next: "wait_platform" },
      { label: "駅舎の中を調べる", next: "station_building" },
      { label: "線路伝いに歩き出す", next: "tracks_walk" }
    ]
  },

  wait_platform: {
    text: "ベンチに座り、電車が戻ってくるのを待つことにした。\nしかし時計の針は進んでいるはずなのに、あたりの暗さは変わらない。\nスマホのバッテリーだけが、静かに減っていく。",
    battery: -35,
    choices: [
      { label: "もう少し待ってみる", next: "wait_platform_2", battery: -35 },
      { label: "待つのをやめて歩き出す", next: "tracks_walk", battery: -15 }
    ]
  },

  wait_platform_2: {
    ending: "bad",
    endingId: "wait_forever",
    endingTitle: "BAD END: 待ちぼうけ",
    text: "電車の音は、結局一度も聞こえなかった。\nスマホの画面が暗くなり、二度と点かなくなる。\n\nあなたはまだ、あのベンチに座っている。\n如月駅は、今日も静かに誰かを待っている。"
  },

  station_building: {
    text: "駅舎の中は埃をかぶり、時が止まったようだった。\n改札の脇に、小さなお守りと、誰かが残したメモが落ちている。\n\nメモにはこう書かれていた。\n『線路を戻れ。踏切の灯りを目印にしろ。祭りの音がしても近づくな。』",
    effect: { flags: { hasAmulet: true, hasHint: true } },
    choices: [
      { label: "お守りとメモを持って、線路へ向かう", next: "tracks_walk" }
    ]
  },

  tracks_walk: {
    text: "線路の上を、来た方向へ向かって歩き始める。\n枕木を数えながら進むうち、遠くから太鼓の音が聞こえてきた。\nどこかでお祭りでもやっているような、規則正しい音だ。",
    choices: [
      { label: "音のする方へ近づいてみる", next: "festival_encounter" },
      { label: "音を無視して、まっすぐ線路を進む", next: "tracks_walk_2" }
    ]
  },

  festival_encounter: {
    text: "音をたどると、線路脇の空き地に提灯の明かりが見えた。\n顔の見えない人影が何人も並び、太鼓を打ち鳴らしている。\n一人がゆっくりとこちらを振り向き、手招きをする。",
    choices: [
      { label: "誘われるままに祭りへ加わる", next: "festival_bad_end" },
      { label: "背を向けて、線路へ走って戻る", next: "tracks_walk_2", battery: -20 }
    ]
  },

  festival_bad_end: {
    ending: "bad",
    endingId: "festival",
    endingTitle: "BAD END: 終わらない祭り",
    text: "太鼓の輪の中に足を踏み入れた瞬間、提灯の明かりが一斉に消えた。\n\nあなたの投稿は、その一件で更新が途絶えている。\n祭りは今も、如月のどこかで続いているという。"
  },

  tracks_walk_2: {
    text: "線路はやがてトンネルの入り口にさしかかる。\n中は真っ暗で、何も見えない。\n\nその時、白い装束の老人がふらりと現れ、あなたの前に立ちふさがった。\n『そっちに行ってはいけない。来た道を戻りなさい』",
    choices: [
      { label: "老人の忠告に従い、引き返す", next: "retreat_path", effect: { flags: { obeyedOldMan: true } } },
      { label: "忠告を無視して、トンネルへ踏み込む", next: "tunnel_bad_end" }
    ]
  },

  tunnel_bad_end: {
    ending: "bad",
    endingId: "tunnel",
    endingTitle: "BAD END: 白い影",
    text: "トンネルの闇の中で、何か白いものがすっとあなたの視界を覆った。\n\nそれを最後に、あなたからの投稿は途絶えている。\n如月駅のトンネルには、今も出口がないままだ。"
  },

  retreat_path: {
    text: "老人の忠告に従い、もと来た道を引き返す。\nしばらく歩くと、小さな踏切に差しかかった。\n遮断機の向こうに、一台のタクシーが停まっている。\n\n運転手がこちらに顔を向け、静かに声をかけてきた。\n『こんな時間にどうしました？　乗っていきますか？』",
    choices: [
      { label: "タクシーに乗る", next: "taxi_bad_end" },
      { label: "丁重に断り、歩き続ける", next: "final_stretch" }
    ]
  },

  taxi_bad_end: {
    ending: "bad",
    endingId: "taxi",
    endingTitle: "BAD END: 名前のない運転手",
    text: "タクシーは走り出したが、窓の外の景色はいつまでも同じ踏切を繰り返すだけだった。\n\n運転手の顔は、いつの間にか思い出せなくなっている。\nあなたを乗せた車が、元の世界に戻ってきた記録はない。"
  },

  final_stretch: (state) => {
    // 分岐先を state に応じて決定するノード
    if (state.flags.hasAmulet && state.flags.hasHint && state.flags.obeyedOldMan && state.battery > 0) {
      return "true_good_end";
    }
    if (state.battery <= 0) {
      return "lost_bad_end";
    }
    return "normal_good_end";
  },

  normal_good_end: {
    ending: "good",
    endingId: "normal_good",
    endingTitle: "GOOD END: 生還",
    text: "踏切を過ぎてしばらく歩くと、線路の先にぼんやりと見慣れた駅の明かりが見えてきた。\n\nホームに立つ人々のざわめきが、ひどく懐かしく感じられる。\nあなたは何とか如月駅から生還した。ただし、そこで何があったのか、記憶はどこか曖昧なままだ。"
  },

  true_good_end: {
    ending: "true",
    endingId: "true_good",
    endingTitle: "TRUE END: 帰路",
    text: "お守りを握りしめ、メモの通りに踏切の灯りだけを頼りに歩き続ける。\n老人の忠告を守り、タクシーの誘いも断った道のりが、静かにあなたを導いていく。\n\nやがて線路の先に、朝焼けに染まる見慣れた駅のホームが見えた。\nスマホのバッテリーはわずかに残っている。あなたはSNSの下書きを消し、静かに電車を降りた。\n\nあなたは如月駅から、記憶も自分自身も失わずに帰ってきた。"
  },

  lost_bad_end: {
    ending: "bad",
    endingId: "lost",
    endingTitle: "BAD END: 途絶えた記録",
    text: "スマホの画面が完全に暗くなった。明かりを失った線路の先は、ただ闇が続くだけだ。\n\nあなたの最後の投稿から、もう誰も新しい情報を得ることはなかった。\n如月駅の噂は、また一つ増えることになる。"
  }
};
