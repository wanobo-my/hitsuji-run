# 羊が一匹

眠れない人の夢の中を、虹色の羊が転がっていく3Dアクションゲーム。

- 押す：転がって加速 ／ 押したまま左右：曲がる ／ 離す：ふくらんで跳ぶ
- 失敗した羊はコースに残り、次の羊のジャンプ台になる
- 牧場を抜けると、毎晩ちがう2つの世界を通る（お菓子の国／朝と夜の境目／干支の行列／遊園地）
- 羊1匹につき10分。朝7:00までの30匹で枕まで届けば寝かしつけ成功

## 遊び方（手元で動かす）

```
python3 -m http.server 8000
```

ブラウザで http://localhost:8000 を開く。ビルドは不要。

## 中身

- `index.html` ゲーム本体（描画は Three.js r160）
- `img/art.js` 空の絵をデータ化したもの。元の絵は `img/sky.jpg`
- `img/models.js` 羊・男の子・月・太陽・馬・猿・ピエロの3Dモデル。元のGLBは Releases の `models` と `models2`
- `tools/convert.mjs` GLBを軽くして `img/models.js` を作る道具。羊の寝顔や太陽のまばたきも、ここでテクスチャに描いている

```
npm i @gltf-transform/core meshoptimizer sharp
node tools/convert.mjs GLBのフォルダ img/models.js
```

- 手触りの数値は `index.html` の `P`、仕掛けの並びは `makeCourse`
