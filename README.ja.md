# NoLang Skill (Claude Code / Codex plugin · MCP connector)
[English](README.md) | 日本語

**[NoLang](https://no-lang.com/?utm_source=github&utm_medium=referral&utm_campaign=nolang-plugin)** は動画生成 AI のサービスです。作りたい動画を言葉で伝えると、台本・ナレーション・絵・BGM のそろった動画ができます。このプラグインを入れると、Claude Code や Codex に動画を頼んで、見るためのリンクを受け取れます。

https://github.com/user-attachments/assets/c621ffc8-3f68-4c17-b86f-e359ab22f3ef

<sub>この動画も NoLang Skill で制作しました（19 秒）。 [BGM](https://otologic.jp/free/bgm/short-loop01.html)・効果音提供 [Otologic](https://otologic.jp/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）</sub>

**NoLang Skill** は NoLang を AI エージェントから使う 2 つの方法 (このプラグインと MCP コネクタ) の総称です。このリポジトリはプラグインを配っています (Apache-2.0)。

使い方は AI ツールで決まります。1 つの AI ツールにはプラグインか MCP コネクタのどちらか 1 つを入れます (どちらも使える Antigravity では、1 つを選びます)。

| AI ツール | 使い方 |
|---|---|
| Claude Code | プラグイン |
| Codex (CLI・Codex のアプリ・ChatGPT のデスクトップアプリの中の Codex。IDE 拡張ではプラグインを使えません) | プラグイン |
| Claude のデスクトップアプリ (Code タブ・Cowork) | プラグイン (Claude Code の CLI も入れるのがおすすめ) |
| Antigravity (アプリ・IDE・CLI) | プラグイン (または MCP コネクタ。「インストール」を参照) |
| Muse | MCP コネクタ (Muse にチャットで追加を頼みます。「インストール」を参照) |
| Grok Bot | MCP コネクタ `https://api.no-lang.com/agent/mcp` (自分で足すコネクタとして足します。「インストール」を参照) |
| claude.ai・ChatGPT のアプリ・Gemini・Cursor などその他 | MCP コネクタ `https://api.no-lang.com/agent/mcp` |

## はじめ方

1. 下の「インストール」の手順でプラグインを入れ、エージェントを再起動します。
2. 「動画生成 AI の NoLang でできることを 60 秒で紹介する動画を作って」のように頼みます。
3. 初回はブラウザで NoLang へのログインを求められます。依頼してから 1〜2 分で、視聴用のリンクが出ます。

NoLang には無料の Free プランがあり、動画を 3 回まで作って試せます（[プランと料金](https://no-lang.com/pricing?utm_source=github&utm_medium=referral&utm_campaign=nolang-plugin)）。

## インストール (初回のみ)

プラグインには **Node.js 20 以上** が要ります (Claude Code には入っていないので、[nodejs.org](https://nodejs.org/) から別に入れます)。MCP コネクタは何も入れず、アプリに追加するだけで使えます。

npm の `@no-lang/cli` と PyPI の `nolang` は名前を確保してこのリポジトリを案内するだけの包みで、NoLang の CLI は入っていません。入れる時はこのリポジトリから入れます。

一番簡単なのは、エージェントに「NoLang のプラグインを入れて (mvrks-inc/nolang-plugin)」と頼むことです。エージェントは末尾の「エージェントが入れる時の手順」に従います。自分で入れる時は次のとおりです。

**Claude Code** (端末で 1 行)

```
claude plugin install nolang --marketplace mvrks-inc/nolang-plugin
```

Claude Code の中なら `/plugin marketplace add mvrks-inc/nolang-plugin` と `/plugin install nolang@nolang` でも入ります。

**自動更新を on にする** (おすすめ): Claude Code は第三者の配布元のプラグインを、頼まれない限り更新しません。Claude Code で `/plugin` → Marketplaces → `nolang` → Enable auto-update を選びます。on にすると新しいバージョンが自動で届き、次の session から使われます。

**Claude のデスクトップアプリ (Code タブ)**: Code タブの Claude に上のように頼み、新しい session を開きます。Claude Code の CLI も入れて 1 回ログインしておくのがおすすめです。CLI があると、動画の再生が早く始まります。端末で次のコマンドを実行して CLI を入れ、`claude` を 1 回起動して claude.ai のアカウントでログインします。

```
curl -fsSL https://claude.ai/install.sh | bash        # macOS / Linux / WSL
irm https://claude.ai/install.ps1 | iex               # Windows PowerShell
```

CLI を入れた後なら、上の Claude Code の 1 行でもデスクトップアプリに入ります (デスクトップアプリも同じ設定を読みます)。

**Cowork**: Cowork の中のエージェントはプラグインを入れられません。Customize → Plugins → Add marketplace に `mvrks-inc/nolang-plugin` を入力し、`nolang` を install します (有料 plan)。Cowork は既定で他のドメインへの通信を止めるので、Settings → Capabilities の許可するドメインに `api.no-lang.com` と `no-lang.com` を足します (Team / Enterprise では管理者が設定します)。

**Codex**

```
codex plugin marketplace add mvrks-inc/nolang-plugin
codex plugin add nolang@nolang
```

Codex の中の `/plugins` → Add Marketplace でも入ります。入れたら起動し直します (Claude Code は `/reload-plugins` でもかまいません)。

**Antigravity** (プラグイン)

```
agy plugin install https://github.com/mvrks-inc/nolang-plugin
```

ターミナルで実行し、新しい会話を始めます。プラグインは `~/.gemini/config/plugins/` に入り、Antigravity はどのワークスペースでもここからプラグインを読みます。更新は同じコマンドをもう一度実行します (入っているプラグインを置き換えます)。Antigravity では、リンクは通知には出ず、動画が完成してもエージェントに知らせが届きません。完成したかは「動画できた？」とエージェントに聞きます。

プラグインの代わりに MCP コネクタを足すこともできます。`~/.gemini/config/mcp_config.json` の `mcpServers` に `"nolang": { "serverUrl": "https://api.no-lang.com/agent/mcp" }` を足し (または `agy mcp add nolang https://api.no-lang.com/agent/mcp` を実行し)、NoLang にログインします。CLI では、`/mcp` で `nolang` → **Authenticate** を選び、ブラウザに出る NoLang の画面で「許可」を押して、次の画面に出るコードを CLI に貼ります。

**Muse** (MCP コネクタ): 入れる物はありません。

1. Muse に「NoLang Skill をコネクタに追加して」と送ります。
2. NoLang のログイン画面で「許可」を押します。
3. 「〇〇の動画を NoLang で作って」と頼みます。

動画の再生がなかなか始まらない時は、Muse があなたの承認を待っていることがあります。チャットの入力欄の上に「レビューが必要」と出ていたら、押して承認します。

**Grok Bot** (MCP コネクタ): デスクトップアプリで、サイドバーの **Connect apps** を開き、下の **Add a custom connector** を選びます。**Name** に `NoLang`、**Type** は **Remote HTTPS**、**Server URL** に `https://api.no-lang.com/agent/mcp` を入れ (HTTP headers と Client ID は空のまま)、**Add plugin** を押します。**Manage plugins and skills** の一覧に NoLang が出るので、その **Connect** を押し、ブラウザで NoLang にログインして「許可」を押します。**Connected** になったら、あとは「〇〇の動画を NoLang で作って」のように頼みます。

### 前提と制限

- プラグインは自分の Claude Code か Codex に台本を書かせます。Claude Code は claude.ai の契約でログインしている必要があります。API キーだけ、Bedrock、Vertex の構成の時と、`claude` / `codex` のコマンドが使えない時は、プラグインが代わりに、その session の AI に原稿を書かせます。
- 会社の HTTP proxy には対応していません。
- プラグインは起動のたびに `api.no-lang.com` からプログラムの本体を取得し、署名を確かめてから動かします。署名の無いものと、署名の合わないものは動かしません。
- 動画を作る間の決まった操作 (状態の確認、原稿の書き込みなど) と、アカウントの確認、NoLang の素材とテンプレートの検索は、プラグインが確認なしで進めます。素材 (声・BGM・字体など) とテンプレートの検索は、1 回 5 クレジットを使います。id が分かっている素材の詳細の確認 (`nolang assets inspect`) は無料です。手元のファイルを送る操作などは、これまでどおり Claude Code の許可の確認が出ます。
- 質問・不具合は https://github.com/mvrks-inc/nolang-plugin/issues に issue を作ってください。エージェントに「nolang doctor を実行して」と頼んだ結果か、視聴 URL を添えてください。

## ログインする (1 回だけ)

Claude Code に「NoLang にログインして」と頼みます (頼まなくても、初めて動画を頼んだ時に聞かれます)。許可の URL が出るので (同じ機械ならブラウザも開きます)、NoLang にログインして「許可」を押し、Claude Code に「許可した」と返します。SSH やリモートの環境では、表示された URL とコードをブラウザで入力して許可します。ログインは 30 日使わなければ切れます。

claude.ai などの MCP コネクタを使うアプリでは、コネクタに `https://api.no-lang.com/agent/mcp` を足して接続する時にログインします。

## 頼む

```
動画生成 AI の NoLang でできることを 60 秒で紹介する動画を作って
この写真 (~/Desktop/product.png) を背景にして、新商品の紹介動画を縦長で作って
落ち着いた女性の声とピアノの BGM で、在宅勤務のコツを解説する動画を作って
```

- 1〜2 分で視聴 URL が出ます。Claude Code ではエージェントの返事より先に、通知にもリンクが出ます。生成中から再生でき、続きは見ている間に伸びます。Claude Code では、動画が完成した時にもエージェントが知らせます。
- 縦長にしたい時や長さを決めたい時は、そう言えばそのとおりになります。言わなければ 16:9 になり、長さは内容に合わせて決まります。動画は頼んだ言葉の言語で作られます (英語で頼めば英語の動画になります。別の言語にしたい時は「英語で」のように書きます)。
- 手元の写真・動画は自分の素材として送られて動画に入ります。声・BGM・効果音・書体は説明文から選ばれます (自分で決めたい時は「〇〇な声の候補を探して」と頼みます)。
- MCP コネクタでは、shell のある client は、手元の動画・音声を `nolang_assets_upload_start` → 返った URL へ PUT (`curl -T`。URL が複数なら `chunk_size` ずつに切って順に) → `nolang_assets_upload_finish` → `nolang_assets_upload_status` で素材にできます (1 ファイル 1 クレジット。画像は web か `nolang` コマンドで)。shell の無い client (claude.ai など) は NoLang の web で上げて `nolang_assets_search` で探します。
- NoLang のテンプレートの形で作りたい時は、「商品紹介のテンプレートを探して、それで作って」のように頼みます。自分の動画の URL を添えて「この動画みたいに作って」と頼んでも同じです。
- 完成した mp4 が欲しい時は「完成したら mp4 のリンクをちょうだい」と頼みます。「この動画のここを直して」と頼むと、元の動画を残したまま、直した動画が作られます。

### アバターやキャラクターに演じてもらう

「このアバターで新商品を紹介して。最初に手を振って、値段を発表するところで驚いて」のように頼めます。エージェントは台本を書く前に、そのアバターが使える表情や動作を確認します。登録したキャラクターなら、衣装ごとの表情や動作、声色も確認します。

使える演技だけを知りたい時は「このアバターはどんな動きができる？」と聞いてください。アバターの詳細は `nolang assets inspect avatar <id>`、登録キャラクターの詳細は `nolang character inspect <id>` で確認できます。MCP コネクタではそれぞれ `nolang_assets_inspect` と `nolang_character_inspect` を使います。

### 自分の動画を作り直す・同じ感じでもう 1 本作る

手元の動画を NoLang で編集できる動画に作り直したり、自分の動画と同じ作り手の別の動画を作ったりできます。

```
この動画 (~/Movies/ep01.mp4) を NoLang で作り直して
これ (https://no-lang.com/video/…) と同じ感じで、「請求書処理」の動画も作って
この動画をベースに、同じ作り手で別の型の動画を 1 本作って
```

- 作り直し (`recreate-your-video`) は、元の動画の画面の組み立て・動き・音・時間の進行を測って原稿を書き、描いた動画を元と見比べて直すまで進みます。図解・スライド・テロップ主体の動画が得意です。実写が主体の動画は、元の映像を切り出してそのまま置け、AI クリップ (standard 以上のプラン) でも動く映像を作れます。声は NoLang の声になり、実在の人物は、写真を素材として渡さない限り、特定できない描き方になります。NoLang の声は早口より遅くなりやすく、速い掛け合いは尺が延びます。
- リミックス (`remix-your-video`) は、作り手 (作風・常設の枠・声と人物・話し方) を保ったまま、「同じ型」(元の作り方で別の題材) か「別の型」(語り手・流れ・画面の並べ方まで替える) の新しい動画を 1 本作ります。同じ型にするのは頼まれた時だけで、ほかは別の型です。NoLang に無い動画は、先に作り直します。
- 元の動画の映像を、作り直しに置けます。
- 描画のたびにクレジットを使います (作り直しのたびに 1 本と数えます)。AI クリップ・文字起こし・描画の前の静止画の確かめは、別にクレジットを使います。
- 道具は `node` だけで動きます。動画を測る道具 (`nolang observe`) は NoLang の server で動き、1 回 1 クレジットを使います (動画を通して処理する analyze・clean は動画 1 分あたり 5、声を作る voicetest は作った声の分、画像のモデルで 1 コマを層に分ける layers は 10)。

### 困った時

| 症状 | どうする |
|---|---|
| ログインの URL を開くのが遅れた | 待ち受けは案内に書かれた時間まで続く。過ぎたらもう一度「NoLang にログインして」と頼む |
| 「claude が無い」「codex が無い」と言われる | 何もしなくてよい。プラグインが代わりに、この session の AI に原稿を書かせて作る。デスクトップアプリでは Claude Code の CLI を入れる (上の「インストール」) と次から早く始まる |
| つながらない・様子がおかしい | 「nolang doctor を実行して」と頼み、結果を添えて issue を作る (https://github.com/mvrks-inc/nolang-plugin/issues) |
| 生成が失敗する・声が出ない | 原因はサーバー側にあることが多い。視聴 URL を添えて issue を作る |
| 同時に作れる動画の数の上限と言われる | 前の動画の完成を待つ (同時に生成できる本数はプランで決まる) |

## 更新する

プログラムの本体は NoLang の server が配り、プラグインが起動のたびに最新のものを取得します。普段は何もしなくてかまいません。

プラグイン自体は、自動更新を on にしていれば (「インストール」参照)、Claude Code が自動で更新し、次の session から新しいバージョンが使われます。on にしていなければ、新しいバージョンがある時に、動画のリンクなどの案内に更新のコマンドが 1 日 1 回添えられます。手で更新するには、次のコマンドを実行します。

```
claude plugin marketplace update nolang
claude plugin update nolang@nolang
```

続けて Claude Code を起動し直すか、`/reload-plugins` を実行します。ログインは残ります。Codex では `codex plugin marketplace upgrade nolang` → `codex plugin remove nolang@nolang` → `codex plugin add nolang@nolang` の順に実行し、起動し直します。Antigravity では `agy plugin install https://github.com/mvrks-inc/nolang-plugin` をもう一度実行し、新しい会話を始めます。

## エージェントが入れる時の手順

「NoLang のプラグインを入れて」と頼まれた AI エージェント向けの手順です。コマンドは 1 つずつ素のコマンドで実行し、最後に利用者がすることを伝えます。

1. `claude` コマンドがある Claude Code (端末、または CLI を入れたデスクトップアプリ): `claude plugin install nolang --marketplace mvrks-inc/nolang-plugin` を実行します。入れると利用者の設定 `~/.claude/settings.json` (Windows は `%USERPROFILE%\.claude\settings.json`) に `extraKnownMarketplaces.nolang` が書かれるので、他の中身は残したまま、その中の `source` の隣に `"autoUpdate": true` を足します (自動更新が on になります)。続けて、利用者に `/reload-plugins` か新しい session を頼みます。
2. `claude` コマンドが無いデスクトップアプリの Code タブ: 利用者の設定 `~/.claude/settings.json` (Windows は `%USERPROFILE%\.claude\settings.json`) に、自動更新を on にする次の 2 つの key を足します。file の他の中身は残し、file が無ければ作ります。次の session の開始時に Claude Code がプラグインを取得するので、利用者に新しい session を開いてもらいます。続けて、Claude Code の CLI も入れるかを利用者に尋ねます (入れるのがおすすめです。理由は上の「インストール」にあります)。入れると答えたら `curl -fsSL https://claude.ai/install.sh | bash` (Windows PowerShell では `irm https://claude.ai/install.ps1 | iex`) を実行し、新しい session を開く前に、ターミナルで `claude` を 1 回起動して claude.ai のアカウントでログインしてもらいます。

   ```json
   {
     "extraKnownMarketplaces": { "nolang": { "source": { "source": "github", "repo": "mvrks-inc/nolang-plugin" }, "autoUpdate": true } },
     "enabledPlugins": { "nolang@nolang": true }
   }
   ```
3. Codex: `codex plugin marketplace add mvrks-inc/nolang-plugin` → `codex plugin add nolang@nolang` の順に実行し、利用者に新しい session を頼みます。
4. Antigravity: `agy plugin install https://github.com/mvrks-inc/nolang-plugin` を実行し、利用者に新しい会話を頼みます。
5. Grok Bot: 上の「インストール」の Grok Bot の手順 (自分で足すコネクタを足し、**Connect** を押す) を利用者に伝えます。
6. Cowork・claude.ai・その他のアプリ: エージェントは自分では入れられません。Cowork なら上の「インストール」の手順を、プラグインの無いアプリなら MCP コネクタの URL `https://api.no-lang.com/agent/mcp` を利用者に伝えます。
7. `node` が無い (`node --version` が失敗するか 20 未満): 最初の動画の前に、https://nodejs.org/ (かパッケージマネージャー) で Node.js 20 以上を入れてもらいます。
