// Builds the search-friendly guide pages (/ja/, /en/, /es/, /pt/, /zh/), sitemap.xml and robots.txt next to index.html.
// usage: node site/pages.mjs   (run from the repo root; plain Node, no dependencies)
import fs from 'node:fs';

const BASE = 'https://voxob.vercel.app/';
const TODAY = new Date().toISOString().slice(0, 10);
const html = fs.readFileSync('index.html', 'utf8');
// generator names straight from the app, so the list never drifts
const GN = Function(`return ${/const GN = (\{[\s\S]*?\n {4}\});/.exec(html)[1]}`)();
// plus the extra generators added in site/plus.js
const plus = fs.readFileSync('site/plus.js', 'utf8');
['en', 'ja'].forEach((lang, i) => Object.assign(GN[lang], Function(`return ${[...plus.matchAll(/ gn: (\{[^}]*\})/g)][i][1]}`)()));
// and the other languages from site/i18n.js
const I18N = Function(`${fs.readFileSync('site/i18n.js', 'utf8')}; return I18N`)();
Object.entries(I18N).forEach(([lang, d]) => { GN[lang] = { ...d.GN, ...d.PLUS.gn } });
const LANGS = ['en', 'es', 'pt', 'zh', 'ja']; // English first, Japanese last
// html lang, hreflang, og:locale, name in the language switcher
const LOC = { ja: ['ja', 'ja', 'ja_JP', '日本語'], en: ['en', 'en', 'en_US', 'English'], es: ['es', 'es', 'es_ES', 'Español'], pt: ['pt-BR', 'pt', 'pt_BR', 'Português'], zh: ['zh-CN', 'zh-Hans', 'zh_CN', '中文'] };
const NG = Object.keys(GN.en).length;
const half = (s) => s.normalize('NFKC'); // the app uses half-width katakana to fit buttons

const C = {
  ja: {
    title: 'VoxoB の使い方｜無料ボクセルアート作成ツール（ブラウザ・スマホ対応）',
    desc: `インストール不要・登録不要の無料ボクセルエディタ VoxoB の使い方。${NG}種類のワンクリック自動生成、「次の一手」、コマ送りアニメ、画像・動画・3Dモデルからのボクセル変換、OBJ・STL・GLB・MP4 書き出しまで、スマホでも使えます。`,
    h1: 'VoxoB の使い方 — 無料でボクセルアートを作る',
    lead: 'VoxoB（ボクソブ）は、ブラウザだけで動くボクセル（立方体のドット）エディタです。3Dドット絵やボクセルアートを、PC・タブレット・スマホで作れます。インストールもログインも不要で、作ったデータは外部に送られず、使っているブラウザの中に保存されます。',
    open: 'VoxoB を開く（無料）',
    toc: '目次',
    home: 'ホーム',
    upd: '最終更新',
    alt: 'VoxoB の画面：ブラウザで動くボクセルエディタで作った作品',
    stepsH: ['steps', 'ボクセルアートの作り方（3ステップ）'],
    steps: [
      ['形を作る', '右パネルの「作る」タブで、家・城・木・地形などをワンクリックで自動生成するか、左のペンや矩形ツールで一から置きます。'],
      ['仕上げる', '「✨ 次の一手」で地面・屋根・窓・陰影などを足し、「スタイル変換」や「配色」で全体の色を整えます。'],
      ['書き出す', '右上の「エクスポート」から OBJ・STL・GLB・PNG・動画で保存します。3Dプリントやゲーム素材、SNS 投稿にそのまま使えます。'],
    ],
    s: [
      ['start', 'はじめかた', ['初めて開くと、ひとつの世界がまるごと現れます。「中に入る」「別の世界にする」「画像から作る」「まっさらから描く」から選べます。', 'PC は左のツール（ペン・直線・矩形・円・塗りつぶしなど）を選び、3D 画面か 2D 断面をクリックして置きます。右ドラッグで回転、Shift＋ドラッグで移動、ホイールでズーム。', 'スマホは下のバーや上の「ツール」「設定」でパネルを開き、1本指タップで置く、2本指で回転、ピンチでズームです。']],
      ['generators', `ワンクリック自動生成（${NG}種）`, null],
      ['map', '実在の地図をボクセルにする', ['「作る」タブのいちばん上の「地図をひらく」で、地球のどこでもボクセルにできます。地図を動かして枠を合わせ、「ボクセルにする」を押すだけ。国・都市・区の名前でも探せます。富士山・東京駅・グランドキャニオンなど18か所は、押すとすぐに現れます。', '日本の446の市区では、本物の建物の高さ・道路・公園・川まで再現します（国土交通省 PLATEAU の3D都市モデル）。1 km 四方くらいまで寄ると「建物あり」と出ます。', '見た目は自然・夜景・色分け・白い模型の4種類。細かさ・かたち・高さの強調も変えられ、国や県はその形で切り抜けます。できた街は、光・写真・中に入る・ドカン・書き出しにそのまま使えます。', '地図のデータは、地図の画面を開いている間と、枠の場所を作るときだけ、配布元（AWS と PLATEAU）から読み込みます。あなたの作品が送られることはありません。']],
      ['worlds', '光・写真・中を歩く・爆破', ['「作る」タブの「ジオラマ」は、神社の島・丘の城・ネオン街・火山島・雪の山小屋・空の島の6種類。押すたびに違う景色になります。', '光（T）：太陽の時刻を動かすと、影・空の色・星まで変わります。「この色を光らせる」で、窓やランタンが本当に周りを照らします。', '写真（P）：光の反射を1本ずつ計算して現像します。ぼけ・床の映り込み・色調を選び、最大 3840×2160 の PNG で保存できます。AI は使わず、計算はお使いの端末の中だけで行います。', '中に入る（W）：作品の中を歩けます。跳ぶ・飛ぶ・置く・壊す・爆弾、夜は明かりも点きます。スマホは左親指で歩き、右親指で見回します。', 'ドカン（X）：タップした場所を爆破します。長押しで大爆発。支えを失った部分は崩れ落ちます。「巻き戻す」か Ctrl+Z で、いつでも元どおりです。']],
      ['convert', '画像・文字・動画から街や生き物をつくる（変換）', ['右パネル「作る」タブの「変換」で、画像・動画を選ぶか文字を入力し、スタイルを選んで「✨ 変換」を押します。処理はすべてブラウザの中で行われ、素材が外に送られることはありません。', '街：絵を地図として読み、濃い色や鮮やかな色は高いビル、緑は公園、青は水辺になります。真上から見ると屋根が元の絵になります。生き物：輪郭を切り抜き、幅の広いところほど厚く膨らませて丸い立体にします。塔：輪郭をろくろのように回して塔や器にします。地形：明るさを高さにします。ほかにレリーフと平面、動画専用の「時間の彫刻」（動くものをフレームごとに奥へ積む）があります。', '「変換の過程をアニメーションとして残す」をオンにすると、組み上がっていく様子がフレームになります。「📱 ショート動画 (9:16)」を押すと、元の素材 → 変換の過程 → 完成品の一周を縦長動画で書き出せます。', '📐 リアル：絵そのものから奥行きを推定します（AIモデルは使わず、外にも送りません）。無地の背景の人物やアニメのキャラクターは回り込める立体に、風景は空・かすみ・画面内の高さから奥行きのあるジオラマになります。🧊 3Dモデル：OBJ（MTL・テクスチャ付き）・STL・glTF / GLB を、面も中身も埋めたボクセルにします。', '3D画面の左上の ◐ で「なめらか表示」に切り替えると、ボクセルを滑らかな面で表示し、OBJ・STL・GLB の書き出しも滑らかな形になります。⟳ はゆっくり回して眺めるターンテーブルです。右上の「🗑 全消去」はすべてのフレームを消し、Ctrl+Z（戻す）で元に戻せます。', '素材は自分で撮った・描いた・書いたものか、使う権利のあるものを使ってください。他人の顔や作品は避けましょう。']],
      ['next', '次の一手とスタイル変換', ['上の「✨ 次の一手」（キーボードは N）を押すと、今の作品に合う次の工程をひとつ足します。地面を敷く・屋根を載せる・窓を付ける・木を植える・陰影をつける・角を締める、の中から形に合うものだけを選びます。どれも Ctrl+Z で取り消せます。', '右パネルの「スタイル変換」は、作品全体の色を和風・レトロ・パステル・夜・秋・モノクロに一度で変えます。「配色」では和色やレトロ16色などのパレットを選べます。']],
      ['animation', 'アニメーション', ['フレームを追加してコマ送りで作れます。右パネルの「アニメ生成」は、今の形から回転・揺れ・成長・分解など26種類の動きを自動で作ります。', '再生速度は FPS で調整し、WebM / MP4 の動画として書き出せます。']],
      ['import', '画像・動画・3Dモデルから作る', ['PNG / JPG / GIF / BMP の画像、MP4 / WebM / MOV の動画、OBJ / STL / GLB / VOX（MagicaVoxel）の3Dモデルを読み込むと、ボクセルに変換します。ファイルをページに落とすだけでも開けます。画像は色から奥行きを付けることもできます。ドット絵を立体にしたいときにも便利です。']],
      ['export', '書き出しと保存', ['OBJ（＋MTL）、STL（3Dプリンタ向け）、GLB（ゲームエンジン・Web 3D向け）、VOX（MagicaVoxel）、PNG、WebM / MP4 動画、JSON に書き出せます。', '作品はブラウザに自動保存され、名前を付けて複数保存もできます。共有ボタンは作品を URL に詰めて渡せます（サーバーには保存しません）。']],
    ],
    usesH: ['uses', 'こんな用途に'],
    uses: [
      '3Dプリント用のモデル作り（STL 書き出し）',
      'Blender・Unity・Godot などに読み込むゲーム素材やアイコン（OBJ / GLB）',
      'ブロックで組んだ建物や街並み、和風の神社・五重塔',
      'SNS に載せる回転アニメや短い動画（MP4 / WebM）',
      '学校や家庭での 3D・空間図形の学習（インストールできない端末でも使えます）',
    ],
    keysH: ['keys', 'キーボードショートカット'],
    keys: [
      ['B', 'ペン'], ['L', '直線'], ['R / Shift+R', '矩形 / 塗りつぶし矩形'], ['C / Shift+C', '円 / 塗りつぶし円'], ['Q', '楕円'],
      ['G / F', '塗りつぶし / 断面の塗りつぶし'], ['I', 'スポイト'], ['S', '範囲選択'], ['E', '描く ⇄ 消す'], ['N', '✨ 次の一手'], ['T', '光'], ['P', '写真'], ['W', '中に入る'], ['X', 'ドカン（爆破）'], ['V', '眺める（パネルを隠す）'],
      ['[ / ]', 'ブラシを小さく / 大きく'], ['↑ / ↓', '断面を上下に移動'], ['← / →', '前 / 次のフレーム'], ['Space', 'アニメ再生 / 停止'],
      ['Ctrl+Z / Ctrl+Y', '元に戻す / やり直し'], ['Ctrl+V', '貼り付け'], ['Ctrl+S', '保存'], ['Esc', '操作を取り消す'],
    ],
    keyCols: ['キー', '操作'],
    faqH: ['faq', 'よくある質問'],
    faq: [
      ['無料ですか？', 'はい、無料です。登録も不要です。'],
      ['インストールは必要ですか？', 'いいえ。ブラウザ（Chrome・Safari・Edge・Firefox など）でページを開くだけで使えます。WebGL が動く環境が必要です。'],
      ['データはどこに保存されますか？', 'お使いのブラウザの中（localStorage と IndexedDB）だけです。ブラウザのデータを消すと消えるので、大事な作品は JSON で書き出してください。'],
      ['どんな情報が外に送られますか？', '作品・画像・動画は送られません。訪問数だけを Vercel Web Analytics で数えています（Cookie なし。見たページ・リンク元・国・端末の種類）。共有リンクに入っている作品データは、数える前に取り除きます。地図を開いている間と、実在の場所を作るときは、AWS と PLATEAU から地図データを読み込み、相手に IP アドレスが伝わります。'],
      ['スマホでも使えますか？', 'はい。1本指タップで置く、2本指で回転・ピンチでズームです。iPhone・Android・iPad で動きます。'],
      ['Blender や Unity で使えますか？', 'はい。OBJ（＋MTL）か GLB で書き出せば、Blender・Unity・Godot などの 3D ソフトやゲームエンジンに読み込めます。'],
      ['3Dプリントできますか？', 'はい。STL で書き出して、スライサー（Cura・PrusaSlicer など）に読み込んでください。'],
      ['画像をボクセルに変換できますか？', 'はい。PNG / JPG / GIF / BMP を読み込むとボクセルに変換し、色から奥行きを付けることもできます。動画や OBJ / STL モデルも変換できます。'],
      ['MagicaVoxel などとの違いは？', 'VoxoB はインストールせずブラウザだけで動き、スマホでも使えます。ワンクリック自動生成や「次の一手」で、一から置かなくても形が作れるのが特徴です。.vox の読み込みと書き出しに対応しているので、行き来もできます。'],
      ['実在の地図で作ったものは公開や販売に使えますか？', 'はい。使っているのは、パブリックドメインのデータ（USGS・NASA・NOAA・Natural Earth）と、CC BY 4.0 で公開されているデータ（国土交通省 PLATEAU など）だけです。CC BY 4.0 の場所では出典の表示が条件なので、画像と動画には出典が自動で入り、3Dファイルの中にも書き込まれます。消さずに残すか、近くに出典を書いてください。'],
    ],
    by: '作者：Ike mfr（個人開発）',
    tm: '記載の製品名は各社・各作者の商標または名称です。VoxoB はそれらの提供元と提携しておらず、承認も受けていません。', lic: 'ライセンス',
  },
  en: {
    title: 'How to use VoxoB — free online voxel editor & voxel art maker',
    desc: `How to use VoxoB, a free voxel editor that runs in the browser on PC and phone, no install or sign-up: ${NG} one-click generators, a Next move button, frame animation, image/video/3D-model to voxel conversion, and OBJ, STL, GLB and MP4 export.`,
    h1: 'How to use VoxoB — make voxel art for free',
    lead: 'VoxoB is a voxel editor that runs entirely in your browser. Make 3D pixel art and voxel models on a computer, tablet or phone. No install, no sign-up. Your work is never uploaded; it is saved in the browser you are using.',
    open: 'Open VoxoB (free)',
    toc: 'Contents',
    home: 'Home',
    upd: 'Last updated',
    alt: 'VoxoB screenshot: a voxel model made in the browser-based voxel editor',
    stepsH: ['steps', 'Make voxel art in 3 steps'],
    steps: [
      ['Make a shape', 'In the Make tab on the right, generate a house, castle, tree, terrain and more with one click, or place voxels yourself with the pen and rectangle tools on the left.'],
      ['Finish it', 'Press ✨ Next move to add ground, a roof, windows, shading and more, then recolor everything with Style or Palette.'],
      ['Export', 'Use Export at the top right to save OBJ, STL, GLB, PNG or video, ready for 3D printing, game assets or social posts.'],
    ],
    s: [
      ['start', 'Getting started', ['Your first visit opens on a whole world. Step inside it, switch to another world, make something from a picture, or start from an empty canvas.', 'On a computer, pick a tool on the left (pen, line, rectangle, circle, fill…) and click the 3D view or the 2D slice. Right-drag to orbit, Shift-drag to pan, scroll to zoom.', 'On a phone, open the panels from the bottom bar or Tools and Settings. Tap to place, two fingers to turn, pinch to zoom.']],
      ['generators', `One-click generators (${NG})`, null],
      ['map', 'Turn real places into voxels', ['Open the map at the top of the Make tab and any spot on Earth can become voxels. Move the map until the frame holds what you want and press Make it in voxels, or search for a country, a city or a ward. Eighteen places, such as Mount Fuji, Tokyo Station and the Grand Canyon, appear at one press.', 'In 446 Japanese cities and wards you get the real buildings at their real heights, with roads, parks and rivers (3D city models by Project PLATEAU, MLIT Japan). Go in to about 1 km across and the panel says that buildings are there.', 'Four looks: natural, night, heights and white model. Change the number of blocks, the shape and how much the heights are stressed, or cut a country or a prefecture out along its border. Then use light, photo, walk in, blast and export as with any other model.', 'Map data is loaded from its publishers (AWS and PLATEAU) only while the map is open or a place is being made. Your models are never sent.']],
      ['worlds', 'Light, photos, walking inside and blasting', ['The Make tab has six dioramas: Shrine island, Castle hill, Neon city, Volcano, Snowy cabin and Sky island. Each press gives you a different one.', 'Light (T): move the sun through the day and the shadows, the sky and the stars follow. Make a color shine and windows or lanterns really light up what is around them.', 'Photo (P): develops a picture by following rays of light as they bounce. Choose blur, floor reflection and a look, and save a PNG of up to 3840×2160. No AI is involved, and all the work happens on your device.', 'Walk in (W): stroll through your own model. Jump, fly, place, break, drop bombs; a torch comes on at night. On a phone the left thumb walks and the right thumb looks around.', 'Blast (X): tap to blow a piece away, hold for a bigger one. Whatever loses its support comes down. Rewind, or Ctrl+Z, puts everything back.']],
      ['convert', 'Turn pictures, text and video into cities and creatures (Convert)', ['In the Make tab on the right, open Convert, pick an image or a video or type some text, choose a style and press ✨ Convert. It all happens in your browser; nothing is uploaded.', 'City reads the picture as a map: dark or vivid parts grow into tall buildings, green into parks, blue into water, and from straight above the roofs show the picture. Creature cuts out the outline and puffs it up, thicker where the shape is wider. Tower turns the outline around like a potter’s wheel. Terrain makes brightness into height. There are also Relief, Flat and, for video, Time sculpture, which stacks whatever moves frame by frame into a solid trail.', 'With “Keep the conversion process as animation” on, the build-up becomes frames. 📱 Shorts (9:16) records a vertical video: the source, the conversion, then a turn around the result.', '📐 Realistic works out depth from the picture itself (no AI model, nothing uploaded): a person or anime character on a plain background becomes a figure you can walk around, and a landscape a deep diorama read from the sky, haze and height in the picture. 🧊 3D model turns OBJ (with MTL and textures), STL or glTF / GLB into voxels, surfaces and inside filled.', '◐ at the top left of the 3D view switches to the smooth view: the voxels are shown as a smooth surface, and OBJ, STL and GLB exports follow. ⟳ turns the view slowly like a turntable. 🗑 Clear all at the top right clears every frame; Ctrl+Z (Undo) brings it back.', 'Use pictures, videos and text you made yourself or have the rights to, and avoid other people’s faces and works.']],
      ['next', 'Next move and styles', ['Press ✨ Next move at the top (or N) and VoxoB adds the next sensible step to what you have: ground, a roof, windows, trees, shading or darker edges, only the ones that fit the shape. Each can be undone with Ctrl+Z.', 'Style in the right panel recolors the whole model at once: Japanese, retro, pastel, night, autumn or mono. Palette offers sets such as traditional Japanese colors and a retro 16-color set.']],
      ['animation', 'Animation', ['Add frames and build a flip-book animation. Animation generators in the right panel turn the current shape into 26 kinds of motion: spin, swing, grow, dissolve and more.', 'Set the speed with FPS and export WebM or MP4 video.']],
      ['import', 'From images, video and 3D models', ['Load PNG / JPG / GIF / BMP images, MP4 / WebM / MOV video, or OBJ / STL / GLB / VOX (MagicaVoxel) models and VoxoB turns them into voxels. You can also drop a file anywhere on the page. Images can get depth from their colors, handy for turning pixel art into 3D.']],
      ['export', 'Export and save', ['Export OBJ (+MTL), STL for 3D printing, GLB for game engines and web 3D, VOX for MagicaVoxel, PNG, WebM / MP4 video, or JSON.', 'Work is saved in the browser automatically, and you can keep several named projects. Share packs your work into a URL (nothing is stored on a server).']],
    ],
    usesH: ['uses', 'What people make with it'],
    uses: [
      'Models for 3D printing (STL export)',
      'Game assets and icons for Blender, Unity, Godot and more (OBJ / GLB)',
      'Block-built houses, towns and Japanese shrines and pagodas',
      'Turntable animations and short clips for social media (MP4 / WebM)',
      'Learning 3D and spatial shapes at school or home, even on devices where you cannot install apps',
    ],
    keysH: ['keys', 'Keyboard shortcuts'],
    keys: [
      ['B', 'Pen'], ['L', 'Line'], ['R / Shift+R', 'Rectangle / filled rectangle'], ['C / Shift+C', 'Circle / filled circle'], ['Q', 'Ellipse'],
      ['G / F', 'Fill / fill slice'], ['I', 'Eyedropper'], ['S', 'Select'], ['E', 'Draw ⇄ delete'], ['N', '✨ Next move'], ['T', 'Light'], ['P', 'Photo'], ['W', 'Walk in'], ['X', 'Blast'], ['V', 'View only (hide the panels)'],
      ['[ / ]', 'Smaller / bigger brush'], ['↑ / ↓', 'Move the slice up / down'], ['← / →', 'Previous / next frame'], ['Space', 'Play / stop animation'],
      ['Ctrl+Z / Ctrl+Y', 'Undo / redo'], ['Ctrl+V', 'Paste'], ['Ctrl+S', 'Save'], ['Esc', 'Cancel the current action'],
    ],
    keyCols: ['Key', 'Action'],
    faqH: ['faq', 'FAQ'],
    faq: [
      ['Is it free?', 'Yes. No sign-up either.'],
      ['Do I need to install anything?', 'No. Open the page in a browser such as Chrome, Safari, Edge or Firefox. A device with WebGL is required.'],
      ['Where is my data stored?', 'Only in your browser (localStorage and IndexedDB). Clearing browser data removes it, so export important work as JSON.'],
      ['What is sent out of my browser?', 'Not your models, pictures or videos. Visits are counted with Vercel Web Analytics (no cookies: page viewed, referring link, country, kind of device), and the model inside a share link is cut off before counting. While the map is open, or a real place is being made, map data is loaded from AWS and PLATEAU, who then see your IP address.'],
      ['Does it work on phones?', 'Yes. Tap to place, two fingers to turn, pinch to zoom. It works on iPhone, Android and iPad.'],
      ['Can I use my models in Blender or Unity?', 'Yes. Export OBJ (+MTL) or GLB and import it into Blender, Unity, Godot and other 3D tools and game engines.'],
      ['Can I 3D print my model?', 'Yes. Export STL and open it in your slicer (Cura, PrusaSlicer and so on).'],
      ['Can it convert an image to voxels?', 'Yes. Load a PNG / JPG / GIF / BMP and it becomes voxels, optionally with depth from its colors. Video and OBJ / STL models can be converted too.'],
      ['How is it different from MagicaVoxel?', 'VoxoB runs in the browser with nothing to install, and works on phones. One-click generators and Next move give you a shape without placing every voxel by hand. It opens and saves .vox files, so you can use both.'],
      ['May I publish or sell what I make from the real map?', 'Yes. It uses only public domain data (USGS, NASA, NOAA, Natural Earth) and data published under CC BY 4.0 (Project PLATEAU and others). CC BY 4.0 asks you to name the source, so pictures and videos of those places carry the credit automatically and 3D files have it inside. Leave it there, or name the source close by.'],
    ],
    by: 'Made by Ike mfr (independent project)',
    tm: 'Product names belong to their owners. VoxoB is not affiliated with or endorsed by them.', lic: 'Licenses',
  },
  es: {
    title: 'Cómo usar VoxoB — editor de vóxeles online gratis para crear voxel art',
    desc: `Cómo usar VoxoB, un editor de vóxeles gratis que funciona en el navegador del PC y del móvil, sin instalar ni registrarse: ${NG} generadores de un clic, botón Siguiente paso, animación por fotogramas, conversión de imágenes, vídeo y modelos 3D a vóxeles, y exportación OBJ, STL, GLB y MP4.`,
    h1: 'Cómo usar VoxoB — crea voxel art gratis',
    lead: 'VoxoB es un editor de vóxeles (píxeles en 3D) que funciona por completo en tu navegador. Crea pixel art en 3D y modelos de vóxeles en el ordenador, la tableta o el móvil. Sin instalar nada y sin registro. Tu trabajo nunca se sube: se guarda en el navegador que estás usando.',
    open: 'Abrir VoxoB (gratis)',
    toc: 'Contenido',
    home: 'Inicio',
    upd: 'Última actualización',
    alt: 'Captura de VoxoB: un modelo de vóxeles creado en el editor del navegador',
    stepsH: ['steps', 'Crea voxel art en 3 pasos'],
    steps: [
      ['Crea una forma', 'En la pestaña Crear del panel derecho, genera una casa, un castillo, un árbol, un terreno y más con un clic, o coloca vóxeles tú mismo con el lápiz y el rectángulo del panel izquierdo.'],
      ['Termínala', 'Pulsa ✨ Siguiente paso para añadir suelo, tejado, ventanas, sombreado y más; después cambia todos los colores con Estilo o Paleta.'],
      ['Exporta', 'Con Exportar, arriba a la derecha, guarda OBJ, STL, GLB, PNG o vídeo, listos para impresión 3D, recursos de juegos o redes sociales.'],
    ],
    s: [
      ['start', 'Primeros pasos', ['La primera visita se abre en un mundo entero. Entra a pasear, cambia de mundo, crea algo a partir de una imagen o empieza con un lienzo vacío.', 'En el ordenador, elige una herramienta a la izquierda (lápiz, línea, rectángulo, círculo, relleno…) y haz clic en la vista 3D o en el corte 2D. Arrastra con el botón derecho para girar, Shift + arrastrar para mover y la rueda para hacer zoom.', 'En el móvil, abre los paneles desde la barra inferior o con Herramientas y Ajustes. Toca para colocar, usa dos dedos para girar y pellizca para hacer zoom.']],
      ['generators', `Generadores de un clic (${NG})`, null],
      ['map', 'Convierte lugares reales en vóxeles', ['Abre el mapa arriba en la pestaña Crear y cualquier punto de la Tierra puede convertirse en vóxeles. Mueve el mapa hasta encuadrar lo que quieras y pulsa Hacerlo en vóxeles, o busca un país, una ciudad o un distrito. Dieciocho lugares, como el monte Fuji, la estación de Tokio o el Gran Cañón, aparecen con una pulsación.', 'En 446 municipios de Japón salen los edificios reales con su altura real, además de calles, parques y ríos (modelos 3D de Project PLATEAU, MLIT de Japón). Acércate hasta 1 km de ancho y el panel avisa de que hay edificios.', 'Cuatro aspectos: natural, noche, alturas y maqueta. Cambia el número de bloques, la forma y cuánto se acentúan las alturas, o recorta un país o una región por su frontera. Después, usa luz, foto, entrar, explotar y exportar como con cualquier modelo.', 'Los datos del mapa se cargan de sus editores (AWS y PLATEAU) solo mientras el mapa está abierto o se crea un lugar. Tus modelos nunca se envían.']],
      ['worlds', 'Luz, fotos, pasear por dentro y explosiones', ['En la pestaña Crear hay seis mundos: isla del santuario, castillo en la colina, ciudad de neón, volcán, cabaña nevada e isla flotante. Cada pulsación da uno distinto.', 'Luz (T): mueve el sol a lo largo del día y cambian las sombras, el cielo y las estrellas. Haz brillar un color y las ventanas o faroles iluminan de verdad lo que tienen alrededor.', 'Foto (P): revela la imagen siguiendo los rayos de luz en cada rebote. Elige desenfoque, reflejo del suelo y estilo, y guarda un PNG de hasta 3840×2160. Sin IA: todo se calcula en tu dispositivo.', 'Entrar (W): pasea por tu propio modelo. Salta, vuela, coloca, rompe y lanza bombas; de noche se enciende una linterna. En el móvil, el pulgar izquierdo camina y el derecho mira.', 'Explotar (X): toca para volar un trozo y mantén pulsado para una explosión mayor. Lo que pierde su apoyo se derrumba. Rebobinar, o Ctrl+Z, lo deja todo como estaba.']],
      ['convert', 'Convierte imágenes, texto y vídeo en ciudades y criaturas (Convertir)', ['En la pestaña Crear del panel derecho, abre Convertir, elige una imagen o un vídeo o escribe un texto, elige un estilo y pulsa ✨ Convertir. Todo ocurre en tu navegador; no se sube nada.', 'Ciudad lee la imagen como un plano: lo oscuro o vivo crece en edificios altos, lo verde en parques y lo azul en agua; desde arriba, los tejados forman la imagen. Criatura recorta la silueta y la infla, más gruesa donde la forma es más ancha. Torre gira la silueta como en un torno de alfarero. Terreno convierte el brillo en altura. También hay Relieve, Plano y, para vídeo, Escultura del tiempo, que apila lo que se mueve fotograma a fotograma en una estela sólida.', 'Con «Guardar el proceso de conversión como animación» activado, la construcción se guarda en fotogramas. 📱 Shorts (9:16) graba un vídeo vertical: la fuente, la conversión y una vuelta alrededor del resultado.', '📐 Realista calcula la profundidad a partir de la propia imagen (sin modelo de IA, sin subir nada): una persona o un personaje de anime sobre fondo liso se vuelve una figura que se puede rodear, y un paisaje un diorama profundo. 🧊 Modelo 3D convierte OBJ (con MTL y texturas), STL o glTF / GLB en vóxeles, con la superficie y el interior rellenos.', '◐ arriba a la izquierda de la vista 3D activa la vista suave: los vóxeles se muestran como una superficie suave y las exportaciones OBJ, STL y GLB la siguen. ⟳ gira la vista despacio. 🗑 Borrar todo, arriba a la derecha, borra todos los fotogramas; Ctrl+Z (Deshacer) lo recupera.', 'Usa imágenes, vídeos y textos tuyos o sobre los que tengas derechos, y evita caras y obras de otras personas.']],
      ['next', 'Siguiente paso y estilos', ['Pulsa ✨ Siguiente paso arriba (o N) y VoxoB añade el siguiente paso lógico a lo que tienes: suelo, tejado, ventanas, árboles, sombreado o bordes más oscuros, solo los que encajan con la forma. Cada uno se puede deshacer con Ctrl+Z.', 'Estilo, en el panel derecho, cambia los colores de todo el modelo a la vez: japonés, retro, pastel, noche, otoño o mono. Paleta ofrece juegos como los colores tradicionales japoneses o una paleta retro de 16 colores.']],
      ['animation', 'Animación', ['Añade fotogramas y crea una animación fotograma a fotograma. Generar animación, en el panel derecho, convierte la forma actual en 26 tipos de movimiento: giro, péndulo, crecer, disolver y más.', 'Ajusta la velocidad con FPS y exporta vídeo WebM o MP4.']],
      ['import', 'Desde imágenes, vídeo y modelos 3D', ['Carga imágenes PNG / JPG / GIF / BMP, vídeo MP4 / WebM / MOV o modelos OBJ / STL / GLB / VOX (MagicaVoxel) y VoxoB los convierte en vóxeles. También puedes soltar un archivo en cualquier parte de la página. Las imágenes pueden tomar profundidad de sus colores: ideal para pasar pixel art a 3D.']],
      ['export', 'Exportar y guardar', ['Exporta OBJ (+MTL), STL para impresión 3D, GLB para motores de juego y web 3D, VOX para MagicaVoxel, PNG, vídeo WebM / MP4 o JSON.', 'El trabajo se guarda en el navegador automáticamente y puedes tener varios proyectos con nombre. Compartir mete tu trabajo en una URL (no se guarda nada en un servidor).']],
    ],
    usesH: ['uses', 'Para qué se usa'],
    uses: [
      'Modelos para impresión 3D (exportación STL)',
      'Recursos de juego e iconos para Blender, Unity, Godot y más (OBJ / GLB)',
      'Casas, ciudades, santuarios y pagodas japonesas hechos con bloques',
      'Animaciones giratorias y vídeos cortos para redes sociales (MP4 / WebM)',
      'Aprender 3D y geometría espacial en clase o en casa, incluso en equipos donde no se pueden instalar apps',
    ],
    keysH: ['keys', 'Atajos de teclado'],
    keys: [
      ['B', 'Lápiz'], ['L', 'Línea'], ['R / Shift+R', 'Rectángulo / rectángulo lleno'], ['C / Shift+C', 'Círculo / círculo lleno'], ['Q', 'Elipse'],
      ['G / F', 'Rellenar / rellenar corte'], ['I', 'Cuentagotas'], ['S', 'Seleccionar'], ['E', 'Dibujar ⇄ borrar'], ['N', '✨ Siguiente paso'], ['T', 'Luz'], ['P', 'Foto'], ['W', 'Entrar'], ['X', 'Explotar'], ['V', 'Solo ver (ocultar los paneles)'],
      ['[ / ]', 'Pincel más pequeño / más grande'], ['↑ / ↓', 'Subir / bajar el corte'], ['← / →', 'Fotograma anterior / siguiente'], ['Space', 'Reproducir / parar la animación'],
      ['Ctrl+Z / Ctrl+Y', 'Deshacer / rehacer'], ['Ctrl+V', 'Pegar'], ['Ctrl+S', 'Guardar'], ['Esc', 'Cancelar la acción actual'],
    ],
    keyCols: ['Tecla', 'Acción'],
    faqH: ['faq', 'Preguntas frecuentes'],
    faq: [
      ['¿Es gratis?', 'Sí. Y no hace falta registrarse.'],
      ['¿Hay que instalar algo?', 'No. Abre la página en un navegador como Chrome, Safari, Edge o Firefox. Se necesita un dispositivo compatible con WebGL.'],
      ['¿Dónde se guardan mis datos?', 'Solo en tu navegador (localStorage e IndexedDB). Si borras los datos del navegador, se pierden, así que exporta en JSON los trabajos importantes.'],
      ['¿Qué sale de mi navegador?', 'Ni tus modelos, ni tus imágenes, ni tus vídeos. Las visitas se cuentan con Vercel Web Analytics (sin cookies: página vista, enlace de origen, país y tipo de dispositivo), y el modelo que va dentro de un enlace para compartir se quita antes de contar. Con el mapa abierto, o al crear un lugar real, los datos del mapa se cargan de AWS y PLATEAU, que reciben tu dirección IP.'],
      ['¿Funciona en el móvil?', 'Sí. Toca para colocar, dos dedos para girar y pellizca para hacer zoom. Funciona en iPhone, Android e iPad.'],
      ['¿Puedo usar mis modelos en Blender o Unity?', 'Sí. Exporta OBJ (+MTL) o GLB e impórtalo en Blender, Unity, Godot y otras herramientas 3D y motores de juego.'],
      ['¿Puedo imprimir mi modelo en 3D?', 'Sí. Exporta STL y ábrelo en tu laminador (Cura, PrusaSlicer, etc.).'],
      ['¿Puede convertir una imagen en vóxeles?', 'Sí. Carga un PNG / JPG / GIF / BMP y se convierte en vóxeles, con profundidad según sus colores si quieres. También convierte vídeo y modelos OBJ / STL.'],
      ['¿En qué se diferencia de MagicaVoxel?', 'VoxoB funciona en el navegador sin instalar nada y también en el móvil. Los generadores de un clic y Siguiente paso te dan una forma sin colocar cada vóxel a mano. Abre y guarda archivos .vox, así que puedes usar los dos.'],
      ['¿Puedo publicar o vender lo que hago con el mapa real?', 'Sí. Solo se usan datos de dominio público (USGS, NASA, NOAA, Natural Earth) y datos publicados con licencia CC BY 4.0 (Project PLATEAU y otros). CC BY 4.0 pide citar la fuente: las imágenes y los vídeos de esos lugares la llevan automáticamente y los archivos 3D la incluyen dentro. Déjala ahí o cita la fuente al lado.'],
    ],
    by: 'Hecho por Ike mfr (proyecto independiente)',
    tm: 'Los nombres de productos pertenecen a sus dueños. VoxoB no está afiliado a ellos ni cuenta con su respaldo.', lic: 'Licencias',
  },
  pt: {
    title: 'Como usar o VoxoB — editor de voxels online grátis para criar voxel art',
    desc: `Como usar o VoxoB, um editor de voxels grátis que roda no navegador do PC e do celular, sem instalar nem criar conta: ${NG} geradores de um clique, botão Próximo passo, animação quadro a quadro, conversão de imagens, vídeo e modelos 3D em voxels, e exportação OBJ, STL, GLB e MP4.`,
    h1: 'Como usar o VoxoB — crie voxel art de graça',
    lead: 'O VoxoB é um editor de voxels (pixels em 3D) que roda inteiramente no seu navegador. Crie pixel art 3D e modelos de voxels no computador, no tablet ou no celular. Sem instalação e sem cadastro. Seu trabalho nunca é enviado: ele fica salvo no navegador que você está usando.',
    open: 'Abrir o VoxoB (grátis)',
    toc: 'Conteúdo',
    home: 'Início',
    upd: 'Última atualização',
    alt: 'Tela do VoxoB: um modelo de voxels criado no editor do navegador',
    stepsH: ['steps', 'Crie voxel art em 3 passos'],
    steps: [
      ['Crie uma forma', 'Na aba Criar do painel direito, gere uma casa, um castelo, uma árvore, um terreno e mais com um clique, ou coloque voxels você mesmo com o lápis e o retângulo do painel esquerdo.'],
      ['Finalize', 'Toque em ✨ Próximo passo para adicionar chão, telhado, janelas, sombreamento e mais; depois mude todas as cores com Estilo ou Paleta.'],
      ['Exporte', 'Em Exportar, no canto superior direito, salve OBJ, STL, GLB, PNG ou vídeo, prontos para impressão 3D, assets de jogos ou redes sociais.'],
    ],
    s: [
      ['start', 'Primeiros passos', ['A primeira visita abre em um mundo inteiro. Entre para passear, troque de mundo, crie algo a partir de uma imagem ou comece com a tela vazia.', 'No computador, escolha uma ferramenta à esquerda (lápis, linha, retângulo, círculo, preencher…) e clique na vista 3D ou no corte 2D. Arraste com o botão direito para girar, Shift + arrastar para mover e use a roda para dar zoom.', 'No celular, abra os painéis pela barra inferior ou por Ferramentas e Ajustes. Toque para colocar, use dois dedos para girar e faça pinça para dar zoom.']],
      ['generators', `Geradores de um clique (${NG})`, null],
      ['map', 'Transforme lugares reais em voxels', ['Abra o mapa no topo da aba Criar e qualquer ponto da Terra pode virar voxels. Mova o mapa até enquadrar o que quiser e toque em Fazer em voxels, ou procure um país, uma cidade ou um distrito. Dezoito lugares, como o monte Fuji, a estação de Tóquio e o Grand Canyon, aparecem com um toque.', 'Em 446 municípios do Japão surgem os prédios reais na altura real, com ruas, parques e rios (modelos 3D do Project PLATEAU, MLIT do Japão). Aproxime até cerca de 1 km de largura e o painel avisa que há prédios.', 'Quatro visuais: natural, noite, alturas e maquete. Mude o número de blocos, o formato e o quanto as alturas são realçadas, ou recorte um país ou uma região pela fronteira. Depois, use luz, foto, entrar, explodir e exportar como em qualquer modelo.', 'Os dados do mapa são carregados dos seus editores (AWS e PLATEAU) só enquanto o mapa está aberto ou um lugar está sendo feito. Seus modelos nunca são enviados.']],
      ['worlds', 'Luz, fotos, passear por dentro e explosões', ['Na aba Criar há seis mundos: ilha do santuário, castelo na colina, cidade neon, vulcão, cabana na neve e ilha flutuante. Cada toque traz um diferente.', 'Luz (T): mova o sol ao longo do dia e as sombras, o céu e as estrelas acompanham. Faça uma cor brilhar e janelas ou lanternas iluminam de verdade o que está em volta.', 'Foto (P): revela a imagem seguindo os raios de luz a cada reflexo. Escolha desfoque, reflexo do chão e estilo, e salve um PNG de até 3840×2160. Sem IA: tudo é calculado no seu aparelho.', 'Entrar (W): passeie pelo seu próprio modelo. Pule, voe, coloque, quebre e jogue bombas; à noite uma lanterna acende. No celular, o polegar esquerdo anda e o direito olha.', 'Explodir (X): toque para arrancar um pedaço e segure para uma explosão maior. O que perde o apoio desaba. Rebobinar, ou Ctrl+Z, deixa tudo como estava.']],
      ['convert', 'Transforme imagens, texto e vídeo em cidades e criaturas (Converter)', ['Na aba Criar do painel direito, abra Converter, escolha uma imagem ou um vídeo ou digite um texto, escolha um estilo e toque em ✨ Converter. Tudo acontece no seu navegador; nada é enviado.', 'Cidade lê a imagem como um mapa: partes escuras ou vivas crescem em prédios altos, o verde vira parque e o azul, água; vistos de cima, os telhados formam a imagem. Criatura recorta o contorno e o infla, mais grosso onde a forma é mais larga. Torre gira o contorno como num torno de oleiro. Terreno transforma brilho em altura. Há também Relevo, Plano e, para vídeo, Escultura do tempo, que empilha o que se move quadro a quadro em um rastro sólido.', 'Com “Guardar o processo de conversão como animação” ligado, a construção vira quadros. 📱 Shorts (9:16) grava um vídeo vertical: a fonte, a conversão e uma volta em torno do resultado.', '📐 Realista calcula a profundidade a partir da própria imagem (sem modelo de IA, sem enviar nada): uma pessoa ou personagem de anime sobre fundo liso vira uma figura que dá para rodear, e uma paisagem vira um diorama profundo. 🧊 Modelo 3D transforma OBJ (com MTL e texturas), STL ou glTF / GLB em voxels, com superfície e interior preenchidos.', '◐ no canto superior esquerdo da vista 3D liga o visual suave: os voxels aparecem como uma superfície suave e as exportações OBJ, STL e GLB acompanham. ⟳ gira a vista devagar. 🗑 Apagar tudo, no canto superior direito, apaga todos os quadros; Ctrl+Z (Desfazer) traz de volta.', 'Use imagens, vídeos e textos feitos por você ou sobre os quais você tenha direitos, e evite rostos e obras de outras pessoas.']],
      ['next', 'Próximo passo e estilos', ['Toque em ✨ Próximo passo no topo (ou N) e o VoxoB adiciona o próximo passo lógico ao que você tem: chão, telhado, janelas, árvores, sombreamento ou bordas mais escuras, apenas os que combinam com a forma. Cada um pode ser desfeito com Ctrl+Z.', 'Estilo, no painel direito, muda as cores do modelo inteiro de uma vez: japonês, retrô, pastel, noite, outono ou mono. Paleta traz conjuntos como as cores tradicionais japonesas e uma paleta retrô de 16 cores.']],
      ['animation', 'Animação', ['Adicione quadros e monte uma animação quadro a quadro. Gerar animação, no painel direito, transforma a forma atual em 26 tipos de movimento: giro, pêndulo, crescer, dissolver e mais.', 'Ajuste a velocidade com o FPS e exporte vídeo WebM ou MP4.']],
      ['import', 'A partir de imagens, vídeo e modelos 3D', ['Carregue imagens PNG / JPG / GIF / BMP, vídeo MP4 / WebM / MOV ou modelos OBJ / STL / GLB / VOX (MagicaVoxel) e o VoxoB os transforma em voxels. Você também pode soltar um arquivo em qualquer lugar da página. As imagens podem ganhar profundidade a partir das cores: ótimo para levar pixel art ao 3D.']],
      ['export', 'Exportar e salvar', ['Exporte OBJ (+MTL), STL para impressão 3D, GLB para engines de jogos e web 3D, VOX para MagicaVoxel, PNG, vídeo WebM / MP4 ou JSON.', 'O trabalho é salvo no navegador automaticamente, e você pode manter vários projetos com nome. Compartilhar coloca seu trabalho em uma URL (nada é guardado em servidor).']],
    ],
    usesH: ['uses', 'Para que serve'],
    uses: [
      'Modelos para impressão 3D (exportação STL)',
      'Assets de jogos e ícones para Blender, Unity, Godot e mais (OBJ / GLB)',
      'Casas, cidades, santuários e pagodes japoneses feitos de blocos',
      'Animações giratórias e vídeos curtos para redes sociais (MP4 / WebM)',
      'Aprender 3D e geometria espacial na escola ou em casa, até em aparelhos onde não dá para instalar apps',
    ],
    keysH: ['keys', 'Atalhos de teclado'],
    keys: [
      ['B', 'Lápis'], ['L', 'Linha'], ['R / Shift+R', 'Retângulo / retângulo cheio'], ['C / Shift+C', 'Círculo / círculo cheio'], ['Q', 'Elipse'],
      ['G / F', 'Preencher / preencher corte'], ['I', 'Conta-gotas'], ['S', 'Selecionar'], ['E', 'Desenhar ⇄ apagar'], ['N', '✨ Próximo passo'], ['T', 'Luz'], ['P', 'Foto'], ['W', 'Entrar'], ['X', 'Explodir'], ['V', 'Só ver (esconder os painéis)'],
      ['[ / ]', 'Pincel menor / maior'], ['↑ / ↓', 'Subir / descer o corte'], ['← / →', 'Quadro anterior / próximo'], ['Space', 'Reproduzir / parar a animação'],
      ['Ctrl+Z / Ctrl+Y', 'Desfazer / refazer'], ['Ctrl+V', 'Colar'], ['Ctrl+S', 'Salvar'], ['Esc', 'Cancelar a ação atual'],
    ],
    keyCols: ['Tecla', 'Ação'],
    faqH: ['faq', 'Perguntas frequentes'],
    faq: [
      ['É grátis?', 'Sim. E não precisa criar conta.'],
      ['Preciso instalar alguma coisa?', 'Não. Abra a página em um navegador como Chrome, Safari, Edge ou Firefox. É preciso um aparelho com suporte a WebGL.'],
      ['Onde meus dados ficam salvos?', 'Só no seu navegador (localStorage e IndexedDB). Limpar os dados do navegador apaga tudo, então exporte em JSON os trabalhos importantes.'],
      ['O que sai do meu navegador?', 'Seus modelos, imagens e vídeos não saem. As visitas são contadas com o Vercel Web Analytics (sem cookies: página vista, link de origem, país e tipo de aparelho), e o modelo que vai dentro de um link de compartilhamento é retirado antes da contagem. Com o mapa aberto, ou ao criar um lugar real, os dados do mapa são carregados da AWS e do PLATEAU, que recebem o seu endereço IP.'],
      ['Funciona no celular?', 'Sim. Toque para colocar, dois dedos para girar e pinça para dar zoom. Funciona no iPhone, Android e iPad.'],
      ['Posso usar meus modelos no Blender ou no Unity?', 'Sim. Exporte OBJ (+MTL) ou GLB e importe no Blender, Unity, Godot e outras ferramentas 3D e engines de jogos.'],
      ['Posso imprimir meu modelo em 3D?', 'Sim. Exporte STL e abra no seu fatiador (Cura, PrusaSlicer etc.).'],
      ['Dá para converter uma imagem em voxels?', 'Sim. Carregue um PNG / JPG / GIF / BMP e ele vira voxels, com profundidade pelas cores se quiser. Vídeos e modelos OBJ / STL também podem ser convertidos.'],
      ['Qual a diferença para o MagicaVoxel?', 'O VoxoB roda no navegador sem instalar nada e funciona no celular. Os geradores de um clique e o Próximo passo criam uma forma sem você colocar cada voxel à mão. Ele abre e salva arquivos .vox, então dá para usar os dois.'],
      ['Posso publicar ou vender o que faço com o mapa real?', 'Sim. São usados só dados de domínio público (USGS, NASA, NOAA, Natural Earth) e dados publicados sob CC BY 4.0 (Project PLATEAU e outros). A CC BY 4.0 pede que a fonte seja citada: imagens e vídeos desses lugares já levam o crédito e os arquivos 3D o trazem dentro. Deixe-o ali ou cite a fonte por perto.'],
    ],
    by: 'Feito por Ike mfr (projeto independente)',
    tm: 'Os nomes de produtos pertencem aos seus donos. O VoxoB não é afiliado a eles nem endossado por eles.', lic: 'Licenças',
  },
  zh: {
    title: 'VoxoB 使用指南｜免费在线体素编辑器・体素画制作工具（浏览器・手机均可）',
    desc: `免安装、免注册的免费体素编辑器 VoxoB 使用指南。${NG} 种一键自动生成、“下一步”按钮、逐帧动画、图片／视频／3D 模型转体素，以及 OBJ・STL・GLB・MP4 导出，手机也能用。`,
    h1: 'VoxoB 使用指南 — 免费制作体素画',
    lead: 'VoxoB 是一款完全在浏览器中运行的体素（立方体像素）编辑器。在电脑、平板或手机上就能制作 3D 像素画和体素模型。无需安装，无需登录。作品不会上传到外部，只保存在你正在使用的浏览器中。',
    open: '打开 VoxoB（免费）',
    toc: '目录',
    home: '首页',
    upd: '最后更新',
    alt: 'VoxoB 截图：用浏览器体素编辑器制作的作品',
    stepsH: ['steps', '三步制作体素画'],
    steps: [
      ['做出形状', '在右侧面板的“制作”标签中，一键自动生成房子、城堡、树木、地形等，或用左侧的画笔、矩形工具从零开始放置体素。'],
      ['完善细节', '点“✨ 下一步”添加地面、屋顶、窗户、阴影等，再用“风格转换”或“配色”统一整体颜色。'],
      ['导出', '从右上角的“导出”保存为 OBJ・STL・GLB・PNG 或视频，可直接用于 3D 打印、游戏素材或发到社交媒体。'],
    ],
    s: [
      ['start', '快速上手', ['第一次打开时，会出现一个完整的世界。可以选择“走进去”“换个世界”“从图片制作”或“从空白画布开始”。', '在电脑上，从左侧选择工具（画笔、直线、矩形、圆、填充等），点击 3D 视图或 2D 截面即可放置。右键拖动旋转，Shift＋拖动平移，滚轮缩放。', '在手机上，用底部栏或上方的“工具”“设置”打开面板。单指点按放置，双指旋转，捏合缩放。']],
      ['generators', `一键自动生成（${NG} 种）`, null],
      ['map', '把真实的地方变成体素', ['点击“制作”标签最上方的“打开地图”，地球上任何地方都能变成体素。移动地图，让方框对准想要的地方，再按“变成体素”即可，也可以搜索国家、城市或区。富士山、东京站、大峡谷等18个地方一点就出现。', '在日本的446个市区，建筑按真实高度出现，还有道路、公园和河流（日本国土交通省 PLATEAU 的3D城市模型）。放大到约1公里见方时，面板会提示有建筑。', '有自然、夜景、分层、白模四种外观。可以调整精细度、形状和高度，也可以沿国家或地区的边界裁切。做好的城市可以直接用于光线、照片、走进去、爆破和导出。', '只有在打开地图或生成地点时，才会从发布方（AWS 和 PLATEAU）加载地图数据。你的作品不会被发送。']],
      ['worlds', '光线、照片、走进作品与爆破', ['“制作”标签中有六个场景：神社之岛、山丘城堡、霓虹城市、火山岛、雪山小屋、天空之岛。每次点击都会不同。', '光线（T）：移动太阳的时间，影子、天空和星星都会随之变化。选择“让这个颜色发光”，窗户和灯笼会真正照亮周围。', '照片（P）：逐条计算光线的反射来显影。可选择虚化、地面倒影和风格，最大可保存 3840×2160 的 PNG。不使用 AI，所有计算都在你的设备上完成。', '走进去（W）：在自己的作品里散步。可以跳跃、飞行、放置、破坏、扔炸弹，夜晚还有手电。手机上左拇指行走，右拇指环视。', '爆破（X）：点按即可炸开，长按则是大爆炸。失去支撑的部分会倒塌。用“倒带”或 Ctrl+Z 随时恢复原样。']],
      ['convert', '把图片、文字和视频变成城市和生物（转换）', ['在右侧面板的“制作”标签中打开“转换”，选择图片或视频，或输入文字，选好风格后点“✨ 转换”。全部在浏览器中完成，不会上传任何内容。', '城市：把图片当作地图，深色或鲜艳的部分长成高楼，绿色变成公园，蓝色变成水面；从正上方看，屋顶会拼出原图。生物：抠出轮廓并鼓起来，越宽的地方越厚。塔：像陶艺转盘一样把轮廓转成塔或花瓶。地形：把亮度变成高度。另外还有浮雕、平面，以及视频专用的“时间雕塑”——把运动的物体逐帧堆叠成立体轨迹。', '打开“把转换过程保存为动画”后，搭建过程会保存为帧。“📱 短视频 (9:16)”可以录制竖屏视频：原素材 → 转换过程 → 绕成品转一圈。', '📐 写实：直接从图片本身推算深度（不使用 AI 模型，也不上传）。纯色背景上的人物或动漫角色会变成可以绕着看的立体造型，风景会变成有纵深的立体模型。🧊 3D 模型：把 OBJ（可带 MTL 和贴图）、STL、glTF / GLB 转成表面和内部都填满的体素。', '点 3D 视图左上角的 ◐ 切换到平滑显示：体素会显示为平滑曲面，导出的 OBJ、STL、GLB 也会是平滑的形状。⟳ 是慢慢旋转的转台。右上角的“🗑 全部清除”会清除所有帧，按 Ctrl+Z（撤销）即可恢复。', '请使用自己拍摄、绘制、书写的素材，或你有权使用的素材，避免使用他人的面孔和作品。']],
      ['next', '下一步与风格转换', ['点击上方的“✨ 下一步”（键盘为 N），会为当前作品添加一个合适的步骤：铺地面、加屋顶、开窗户、种树、加阴影、加深边角，只挑选适合当前形状的。每一步都可以用 Ctrl+Z 撤销。', '右侧面板的“风格转换”可一次性把整个作品的颜色换成和风、复古、马卡龙、夜晚、秋天或黑白。“配色”中可以选择日本传统色、复古 16 色等调色板。']],
      ['animation', '动画', ['添加帧即可制作逐帧动画。右侧面板的“生成动画”能把当前形状自动做成旋转、摆动、生长、溶解等 26 种动作。', '用 FPS 调整播放速度，并导出为 WebM / MP4 视频。']],
      ['import', '从图片、视频和 3D 模型制作', ['读取 PNG / JPG / GIF / BMP 图片、MP4 / WebM / MOV 视频或 OBJ / STL / GLB / VOX（MagicaVoxel）3D 模型，即可转换为体素。也可以把文件直接拖到页面上。图片还能根据颜色生成深度，很适合把像素画变成立体。']],
      ['export', '导出与保存', ['可导出 OBJ（＋MTL）、STL（适合 3D 打印）、GLB（适合游戏引擎和 Web 3D）、VOX（MagicaVoxel）、PNG、WebM / MP4 视频以及 JSON。', '作品会自动保存在浏览器中，也可以命名保存多个项目。“分享”会把作品打包进 URL 发送（不会保存到服务器）。']],
    ],
    usesH: ['uses', '适用场景'],
    uses: [
      '制作 3D 打印模型（导出 STL）',
      '为 Blender、Unity、Godot 等制作游戏素材和图标（OBJ / GLB）',
      '用方块搭建房屋、街景，以及和风神社、五重塔',
      '发到社交媒体的旋转动画和短视频（MP4 / WebM）',
      '在学校或家里学习 3D 与空间图形（无法安装软件的设备也能用）',
    ],
    keysH: ['keys', '键盘快捷键'],
    keys: [
      ['B', '画笔'], ['L', '直线'], ['R / Shift+R', '矩形 / 实心矩形'], ['C / Shift+C', '圆 / 实心圆'], ['Q', '椭圆'],
      ['G / F', '填充 / 截面填充'], ['I', '吸管'], ['S', '选择范围'], ['E', '绘制 ⇄ 删除'], ['N', '✨ 下一步'], ['T', '光线'], ['P', '照片'], ['W', '走进去'], ['X', '爆破'], ['V', '欣赏（隐藏面板）'],
      ['[ / ]', '画笔变小 / 变大'], ['↑ / ↓', '截面上移 / 下移'], ['← / →', '上一帧 / 下一帧'], ['Space', '播放 / 停止动画'],
      ['Ctrl+Z / Ctrl+Y', '撤销 / 重做'], ['Ctrl+V', '粘贴'], ['Ctrl+S', '保存'], ['Esc', '取消当前操作'],
    ],
    keyCols: ['按键', '操作'],
    faqH: ['faq', '常见问题'],
    faq: [
      ['免费吗？', '是的，完全免费，也不需要注册。'],
      ['需要安装吗？', '不需要。用 Chrome、Safari、Edge、Firefox 等浏览器打开页面即可使用。需要支持 WebGL 的设备。'],
      ['数据保存在哪里？', '只保存在你的浏览器中（localStorage 和 IndexedDB）。清除浏览器数据后会丢失，重要的作品请导出为 JSON。'],
      ['哪些信息会离开我的浏览器？', '模型、图片和视频都不会上传。访问量用 Vercel Web Analytics 统计（不使用 Cookie：浏览的页面、来源链接、国家/地区、设备类型），分享链接里包含的作品数据会在统计前去掉。打开地图或生成真实地点时，会从 AWS 和 PLATEAU 加载地图数据，对方会收到你的 IP 地址。'],
      ['手机可以用吗？', '可以。单指点按放置，双指旋转，捏合缩放。支持 iPhone、Android 和 iPad。'],
      ['可以在 Blender 或 Unity 中使用吗？', '可以。导出 OBJ（＋MTL）或 GLB 后，就能导入 Blender、Unity、Godot 等 3D 软件和游戏引擎。'],
      ['可以 3D 打印吗？', '可以。导出 STL，再用切片软件（Cura、PrusaSlicer 等）打开即可。'],
      ['可以把图片转换成体素吗？', '可以。读取 PNG / JPG / GIF / BMP 即可转换为体素，还能根据颜色生成深度。视频和 OBJ / STL 模型也能转换。'],
      ['和 MagicaVoxel 有什么不同？', 'VoxoB 无需安装，在浏览器中就能运行，手机上也能用。一键自动生成和“下一步”让你不必逐个放置体素也能做出形状。支持打开和保存 .vox 文件，两者可以配合使用。'],
      ['用真实地图做的作品可以发布或出售吗？', '可以。只使用公有领域的数据（USGS、NASA、NOAA、Natural Earth）和以 CC BY 4.0 发布的数据（日本国土交通省 PLATEAU 等）。CC BY 4.0 要求注明出处，因此这些地方的图片和视频会自动带上出处，3D 文件内部也会写入。请保留它，或在旁边注明出处。'],
    ],
    by: '作者：Ike mfr（个人开发）',
    tm: '文中的产品名称归各自所有者所有。VoxoB 与它们没有关联，也未获其认可。', lic: '许可证',
  },
};

// short looping clips recorded by site/demos.mjs: [scene, section it belongs to, width, height, seconds]
// pictures without words, made by site/tour.mjs, shared by every language
const WD = {
  ja: ['夕暮れから夜へ → 中を歩く → 爆破 → 巻き戻し。どれも編集画面の下のボタンひとつです。', '6つのジオラマを写真モードで撮影したもの。'],
  en: ['Evening falls → walk in → blast → rewind. Each is one button under the 3D view.', 'The six dioramas, taken in photo mode.'],
  es: ['Cae la tarde → entrar → explotar → rebobinar. Cada cosa es un botón bajo la vista 3D.', 'Los seis mundos, en modo foto.'],
  pt: ['A tarde cai → entrar → explodir → rebobinar. Cada um é um botão abaixo da vista 3D.', 'Os seis mundos, no modo foto.'],
  zh: ['从黄昏到夜晚 → 走进去 → 爆破 → 倒带。都只需按 3D 视图下方的一个按钮。', '用照片模式拍摄的六个场景。'],
};
const PL = {
  ja: '実在の地図から作った6か所（写真モード）：東京駅・富士山・大阪城・新宿の夜・グランドキャニオン・イタリア。', en: 'Six real places made from the map, in photo mode: Tokyo Station, Mount Fuji, Osaka Castle, Shinjuku at night, the Grand Canyon and Italy.',
  es: 'Seis lugares reales hechos con el mapa, en modo foto: estación de Tokio, monte Fuji, castillo de Osaka, Shinjuku de noche, Gran Cañón e Italia.', pt: 'Seis lugares reais feitos com o mapa, no modo foto: estação de Tóquio, monte Fuji, castelo de Osaka, Shinjuku à noite, Grand Canyon e Itália.', zh: '用地图制作的六个真实地点（照片模式）：东京站、富士山、大阪城、新宿夜景、大峡谷、意大利。',
}, BY = '出典：国土交通省 PLATEAUウェブサイト（https://www.mlit.go.jp/plateau/）の3D都市モデルを加工して作成 / Project PLATEAU, MLIT Japan, CC BY 4.0 · USGS · NASA · NOAA · Natural Earth';
const DEMOS = [['map', 'map'], ['draw', 'start'], ['generate', 'generators'], ['convert', 'convert'], ['next', 'next'], ['style', 'next'], ['animate', 'animation'], ['export', 'export']];
// width, height and seconds as they are in the recorded file (the boxes "tkhd" and "mvhd" of an mp4)
const clip = (lang, n) => { const b = fs.readFileSync(`media/${lang}/${n}.mp4`), t = b.indexOf('tkhd'), m = b.indexOf('mvhd'); if (t < 0 || m < 0 || b[t + 4] || b[m + 4]) throw Error(`cannot read ${lang}/${n}.mp4`); return [b.readUInt32BE(t + 80) >>> 16, b.readUInt32BE(t + 84) >>> 16, Math.round(b.readUInt32BE(m + 20) / b.readUInt32BE(m + 16))] };
const CAP = {
  ja: { map: '「地図をひらく」で場所を選び、枠を合わせて「ボクセルにする」。東京駅まわりの本物の建物がそのまま現れます。', convert: '「変換」で文字「VoxoB」を入力し、街を選んで変換。組み上がる過程がそのままアニメーションになります。', draw: '塗り矩形で1段ずつ重ね、ペンで仕上げる。2D 断面で描いた分が右の 3D にすぐ出ます。', generate: '「作る」タブのボタンを押すだけで、城・五重塔・街・家ができあがります。', next: '「✨ 次の一手」を押すたびに、地面・木・陰影など今の形に合う工程がひとつ足されます。', style: '「スタイル変換」で和風・夜・パステル・秋へ。形はそのまま、色だけが一度に変わります。', animate: '「アニメ生成」で弾む動きを付けて再生。', export: '「エクスポート」から OBJ・STL・GLB・PNG・動画・JSON を選んで保存。' },
  en: { map: 'Open the map, pick a place, fit the frame and press Make it in voxels: the real buildings around Tokyo Station appear.', convert: 'In Convert, type “VoxoB”, pick City and convert: the build-up is kept as an animation.', draw: 'Stack filled rectangles one layer at a time, then finish with the pen. What you draw on the 2D slice appears in 3D right away.', generate: 'One click in the Make tab builds a castle, a pagoda, a city or a house.', next: 'Each press of ✨ Next move adds one step that fits the shape: ground, trees, shading and more.', style: 'Style switches to Japanese, night, pastel or autumn. The shape stays; only the colors change.', animate: 'An animation generator adds a bounce, then Play.', export: 'Export to OBJ, STL, GLB, PNG, video or JSON.' },
  es: { map: 'Abre el mapa, elige un lugar, ajusta el marco y pulsa Hacerlo en vóxeles: aparecen los edificios reales de la estación de Tokio.', convert: 'En Convertir, escribe «VoxoB», elige Ciudad y convierte: la construcción queda como animación.', draw: 'Apila rectángulos llenos capa a capa y termina con el lápiz. Lo que dibujas en el corte 2D aparece al instante en 3D.', generate: 'Un clic en la pestaña Crear construye un castillo, una pagoda, una ciudad o una casa.', next: 'Cada pulsación de ✨ Siguiente paso añade un paso que encaja con la forma: suelo, árboles, sombreado y más.', style: 'Estilo cambia a japonés, noche, pastel u otoño. La forma se queda; solo cambian los colores.', animate: 'Un generador de animación añade un rebote y luego se reproduce.', export: 'Exporta a OBJ, STL, GLB, PNG, vídeo o JSON.' },
  pt: { map: 'Abra o mapa, escolha um lugar, ajuste a moldura e toque em Fazer em voxels: surgem os prédios reais da estação de Tóquio.', convert: 'Em Converter, digite “VoxoB”, escolha Cidade e converta: a construção fica como animação.', draw: 'Empilhe retângulos cheios camada por camada e finalize com o lápis. O que você desenha no corte 2D aparece na hora em 3D.', generate: 'Um clique na aba Criar monta um castelo, um pagode, uma cidade ou uma casa.', next: 'Cada toque em ✨ Próximo passo adiciona um passo que combina com a forma: chão, árvores, sombreamento e mais.', style: 'Estilo troca para japonês, noite, pastel ou outono. A forma fica; só as cores mudam.', animate: 'Um gerador de animação adiciona um quique e depois reproduz.', export: 'Exporte para OBJ, STL, GLB, PNG, vídeo ou JSON.' },
  zh: { map: '打开地图，选择地点，对准方框，按“变成体素”：东京站周围的真实建筑就会出现。', convert: '在“转换”中输入“VoxoB”，选择城市并转换：搭建过程会保存为动画。', draw: '用实心矩形一层层叠起来，再用画笔收尾。在 2D 截面上画的内容会立即出现在 3D 中。', generate: '在“制作”标签中点一下，就能生成城堡、五重塔、城市或房子。', next: '每按一次“✨ 下一步”，就会添加一个适合当前形状的步骤：地面、树木、阴影等。', style: '“风格转换”可切换为和风、夜晚、马卡龙或秋天。形状不变，只有颜色一次性改变。', animate: '用“生成动画”加上弹跳动作并播放。', export: '从“导出”中选择 OBJ、STL、GLB、PNG、视频或 JSON 保存。' },
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ICON = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%23151820'/><path d='M50 20L80 38V72L50 90L20 72V38Z' fill='%2300d4f0'/><path d='M50 20V55L80 38' fill='%239050f0'/><path d='M20 38L50 55V90' fill='%23f03070'/></svg>`;
const h2 = ([id, t]) => `<h2 id="${id}">${esc(t)}</h2>`;
const fig = (lang, [n], [w, h] = clip(lang, n)) => `<figure class="demo"><video poster="/media/${lang}/${n}.jpg" width="${w}" height="${h}" muted loop playsinline preload="none" aria-label="${esc(CAP[lang][n])}"><source src="/media/${lang}/${n}.webm" type="video/webm"><source src="/media/${lang}/${n}.mp4" type="video/mp4"></video><figcaption>${esc(CAP[lang][n])}</figcaption></figure>`;
const pl = (lang) => `<figure class="demo"><img src="/media/places.jpg" width="1520" height="804" loading="lazy" alt="${esc(PL[lang])}"><figcaption>${esc(PL[lang])}<br><small lang="ja">${esc(BY)}</small></figcaption></figure>`;
const wd = (lang) => `<figure class="demo"><video poster="/media/tour.jpg" width="760" height="470" muted loop playsinline preload="none" aria-label="${esc(WD[lang][0])}"><source src="/media/tour.webm" type="video/webm"><source src="/media/tour.mp4" type="video/mp4"></video><figcaption>${esc(WD[lang][0])}</figcaption></figure><figure class="demo"><img src="/media/worlds.jpg" width="1520" height="804" loading="lazy" alt="${esc(WD[lang][1])}"><figcaption>${esc(WD[lang][1])}</figcaption></figure>`;
for (const lang of LANGS) {
  const c = C[lang], url = `${BASE}${lang}/`;
  const gens = Object.values(GN[lang]).map((n) => `<li>${esc(half(n))}</li>`).join('');
  const toc = [c.stepsH, ...c.s.map(([id, h]) => [id, h]), c.usesH, c.keysH, c.faqH];
  const body = [
    `${h2(c.stepsH)}<ol class="steps">${c.steps.map(([t, d]) => `<li><b>${esc(t)}</b>${lang === 'ja' || lang === 'zh' ? '：' : ': '}${esc(d)}</li>`).join('')}</ol>`,
    ...c.s.map(([id, h, ps]) => `${h2([id, h])}${ps ? ps.map((p) => `<p>${esc(p)}</p>`).join('') : `<ul class="gens">${gens}</ul>`}${DEMOS.filter((d) => d[1] === id).map((d) => fig(lang, d)).join('')}${id === 'worlds' ? wd(lang) : id === 'map' ? pl(lang) : ''}`),
    `${h2(c.usesH)}<ul>${c.uses.map((u) => `<li>${esc(u)}</li>`).join('')}</ul>`,
    `${h2(c.keysH)}<table class="keys"><thead><tr><th>${esc(c.keyCols[0])}</th><th>${esc(c.keyCols[1])}</th></tr></thead><tbody>${c.keys.map(([k, a]) => `<tr><td><kbd>${esc(k)}</kbd></td><td>${esc(a)}</td></tr>`).join('')}</tbody></table>`,
    `${h2(c.faqH)}<dl>${c.faq.map(([q, a]) => `<dt>${esc(q)}</dt><dd>${esc(a)}</dd>`).join('')}</dl>`,
  ].join('\n');
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': `${url}#page`, url, name: c.title, description: c.desc, inLanguage: LOC[lang][0], dateModified: TODAY, primaryImageOfPage: `${BASE}media/share.jpg`,
        isPartOf: { '@type': 'WebSite', '@id': `${BASE}#site`, name: 'VoxoB', url: BASE },
        about: { '@type': 'WebApplication', '@id': `${BASE}#app`, name: 'VoxoB', url: BASE, applicationCategory: 'DesignApplication', operatingSystem: 'Any (web browser)', offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' } },
        author: { '@type': 'Person', name: 'Ike mfr' } },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'VoxoB', item: BASE }, { '@type': 'ListItem', position: 2, name: c.h1.split(' — ')[0], item: url }] },
      { '@type': 'HowTo', name: c.stepsH[1], inLanguage: LOC[lang][0], tool: { '@type': 'HowToTool', name: 'VoxoB' }, step: c.steps.map(([name, text], i) => ({ '@type': 'HowToStep', position: i + 1, name, text, url: `${url}#steps` })) },
      ...DEMOS.map(([n]) => [n, ...clip(lang, n)]).map(([n, w, h, sec]) => ({ '@type': 'VideoObject', name: `VoxoB — ${CAP[lang][n].split(/[。.]/)[0]}`, description: CAP[lang][n], inLanguage: LOC[lang][0], thumbnailUrl: `${BASE}media/${lang}/${n}.jpg`, contentUrl: `${BASE}media/${lang}/${n}.mp4`, uploadDate: TODAY, duration: `PT${sec}S`, width: w, height: h })),
      { '@type': 'FAQPage', mainEntity: c.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };
  const page = `<!DOCTYPE html>
<html lang="${LOC[lang][0]}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.title)}</title>
<meta name="description" content="${esc(c.desc)}">
<meta name="author" content="Ike mfr">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#16181d" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${ICON}">
<link rel="canonical" href="${url}">
${LANGS.map((l) => `<link rel="alternate" hreflang="${LOC[l][1]}" href="${BASE}${l}/">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${BASE}en/">
<meta property="og:type" content="article">
<meta property="og:site_name" content="VoxoB">
<meta property="og:locale" content="${LOC[lang][2]}">
${LANGS.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${LOC[l][2]}">`).join('\n')}
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(c.title)}">
<meta property="og:description" content="${esc(c.desc)}">
<meta property="og:image" content="${BASE}media/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(c.alt)}">
<meta property="article:modified_time" content="${TODAY}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(c.title)}">
<meta name="twitter:description" content="${esc(c.desc)}">
<meta name="twitter:image" content="${BASE}media/share.jpg">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<style>
/* every text pair ≥ 7:1 (WCAG AAA), borders and focus ring ≥ 3:1; links are underlined so colour is never the only cue */
:root{color-scheme:light dark;--bg:#ffffff;--fg:#1b1e24;--sub:#4b5260;--ac:#00566a;--ac-h:#003d4b;--on-ac:#ffffff;--card:#f3f5f8;--bd:#7a8394;--rule:#c9ced8;--focus:#b34700}
@media (prefers-color-scheme:dark){:root{--bg:#16181d;--fg:#ecedf0;--sub:#b9bfca;--ac:#86dbe8;--ac-h:#b5ebf3;--on-ac:#0b1b20;--card:#1f2229;--bd:#6f7787;--rule:#3a3f4a;--focus:#ffb37a}}
body{margin:0;background:var(--bg);color:var(--fg);font:17px/1.8 system-ui,-apple-system,"Segoe UI","Hiragino Sans","Noto Sans JP","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif}
main{max-width:760px;margin:0 auto;padding:24px 16px 64px}
h1{font-size:28px;line-height:1.35;margin:8px 0 12px}h2{font-size:21px;line-height:1.4;margin:40px 0 10px;padding-top:12px;border-top:1px solid var(--rule);scroll-margin-top:12px}
p{margin:0 0 12px}.lead{color:var(--sub)}
a{color:var(--ac);text-decoration:underline;text-underline-offset:.18em;text-decoration-thickness:1px}a:hover{color:var(--ac-h);text-decoration-thickness:2px}
:focus-visible{outline:3px solid var(--focus);outline-offset:3px;border-radius:4px}
.cta{display:inline-block;margin:12px 0 4px;padding:12px 22px;border-radius:8px;background:var(--ac);color:var(--on-ac);font-weight:700;text-decoration:none}.cta:hover{background:var(--ac-h);color:var(--on-ac)}
img{display:block;width:100%;height:auto;border-radius:10px;border:1px solid var(--bd);margin:16px 0}
.toc{background:var(--card);border:1px solid var(--bd);border-radius:10px;padding:12px 18px;margin:20px 0}.toc b{font-size:15px;color:var(--fg)}.toc ol{margin:6px 0 0;padding-left:22px}.toc li{margin:2px 0}
.gens{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;margin:10px 0}.gens li{background:var(--card);color:var(--fg);border:1px solid var(--bd);border-radius:999px;padding:2px 12px;font-size:15px}
.steps li{margin:6px 0}
.demo{margin:16px 0 22px}.demo video{display:block;width:100%;height:auto;border-radius:10px;border:1px solid var(--bd);background:#0e1018;cursor:pointer}.demo figcaption{font-size:15px;color:var(--sub);margin-top:8px}
.keys{border-collapse:collapse;width:100%;font-size:16px}.keys th,.keys td{border-bottom:1px solid var(--rule);padding:8px;text-align:left}.keys th{color:var(--fg);font-weight:700;border-bottom-color:var(--bd)}
kbd{font:14px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--fg);background:var(--card);border:1px solid var(--bd);border-bottom-width:2px;border-radius:5px;padding:1px 7px;white-space:nowrap}
dl dt{font-weight:700;margin-top:16px}dl dd{margin:4px 0 0}
nav,footer{font-size:15px;color:var(--sub)}.langs{display:flex;flex-wrap:wrap;gap:4px 14px;margin:6px 0 0}.langs [aria-current]{color:var(--fg);font-weight:700}footer{margin-top:48px;padding-top:16px;border-top:1px solid var(--rule)}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
</style>
</head>
<body>
<main>
<nav aria-label="breadcrumb"><a href="/">VoxoB</a> › ${esc(c.h1.split(' — ')[0])}</nav>
<nav class="langs" aria-label="Language">${LANGS.map((l) => l === lang ? `<span aria-current="page" lang="${LOC[l][0]}">${LOC[l][3]}</span>` : `<a href="/${l}/" hreflang="${LOC[l][1]}" lang="${LOC[l][0]}">${LOC[l][3]}</a>`).join('')}</nav>
<h1>${esc(c.h1)}</h1>
<p class="lead">${esc(c.lead)}</p>
<a class="cta" href="/">${esc(c.open)}</a>
<img src="/media/share.jpg" alt="${esc(c.alt)}" width="1200" height="630" fetchpriority="high">
<nav class="toc" aria-label="${esc(c.toc)}"><b>${esc(c.toc)}</b><ol>${toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol></nav>
${body}
<p><a class="cta" href="/">${esc(c.open)}</a></p>
<script>
// clips play only while on screen (and not at all with reduced motion: tap to play instead)
(() => { const vs = document.querySelectorAll('.demo video'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  vs.forEach((v) => v.addEventListener('click', () => v.paused ? v.play() : v.pause()));
  if (still || !('IntersectionObserver' in window)) { vs.forEach((v) => { v.controls = true; v.preload = 'metadata' }); return }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause() }), { threshold: .35 });
  vs.forEach((v) => io.observe(v)) })();
</script>
<footer>${esc(c.by)} · <a href="https://github.com/ikemfr/voxob_webapp">GitHub</a> · <a href="/licenses.txt">${esc(c.lic)}</a> · ${esc(c.upd)}: <time datetime="${TODAY}">${TODAY}</time><br>${esc(c.tm)}</footer>
</main>
</body>
</html>
`;
  fs.mkdirSync(lang, { recursive: true });
  fs.writeFileSync(`${lang}/index.html`, page);
}
const alt = [...LANGS.map((l) => [LOC[l][1], `${l}/`]), ['x-default', 'en/']].map(([h, p]) => `<xhtml:link rel="alternate" hreflang="${h}" href="${BASE}${p}"/>`).join('');
fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${['', ...LANGS.map((l) => `${l}/`)].map((p) => `  <url><loc>${BASE}${p}</loc><lastmod>${TODAY}</lastmod>${p ? alt : ''}</url>`).join('\n')}
</urlset>
`);
fs.writeFileSync('robots.txt', 'User-agent: *\nDisallow: /\n');   // the owner wants no crawlers
console.log(`pages ${LANGS.join(' ')}, sitemap, robots`);
