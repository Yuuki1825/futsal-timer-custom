# Futsal Timer

フットサルの選手交代と出場時間を管理するシンプルな PWA。

## 機能

- 選手の登録・編集・削除（名前 + 背番号）
- **試合開始前に「何分ハーフか」を自由に設定可能**（既定 20 分・1〜60 分、10/12/15/20 分のクイック選択あり）
- 試合構造: 前後半 同じ長さ（カウントダウン）
- 複数同時交代に対応した 3 ステップ交代記録（OUT → IN → 残り時間入力）
- 各選手の累積出場時間と現スティント時間の表示
- 出場区間のガント図による可視化
- 直前イベントのワンタッチ Undo
- localStorage への自動保存
- PWA 対応（ホーム画面に追加してネイティブアプリのように利用可能）

タイマーは設定したハーフ時間からのカウントダウンを想定し、**残り時間はユーザーが手動入力する設計**。
これによりイベント列だけでゲーム状態を完全に表現でき、誤操作からの復元も簡単になっている。

> 本家（20 分ハーフ固定）との違いは **試合開始前にハーフ時間を選べる** 点のみで、その他の機能・仕様は同じです。

## 技術スタック

- Vite + React + TypeScript
- Tailwind CSS
- vite-plugin-pwa
- Vitest

## 開発

```bash
npm install
npm run dev      # http://localhost:5173/
npm test         # ユニットテスト
npm run build    # 本番ビルド（service worker / manifest 生成）
```

## ディレクトリ構成

```
src/
  lib/         純粋関数（イベント列 → stints / 累積時間）と format / storage
  state/       reducer + Context（localStorage 自動同期）
  components/  Roster / LineupPicker / MatchScreen / SubModal / GanttChart 等
  types.ts     データモデル
```

## ライセンス

Private repository。
