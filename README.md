# ASUSING 華碩歌唱社

Give Passion a Voice.

[貢獻與 Agent 協作指南](CONTRIBUTING.md) · [Agent 開發入口](AGENTS.md) · [系統架構](ARCHITECTURE.md) · [版本管理](RELEASING.md) · [發行說明](react/releases/)

本專案只維護 [React 版](react/)。學員可以查看課程與活動、請假、填寫歌單和投票。管理員可以排課、管理分組及處理請假。使用 React 19、TypeScript、GSAP 和 esbuild。

## 本機執行

請使用 Node.js 22 以上版本，在儲存庫根目錄執行以下指令。

```sh
cd react
npm ci
npm run dev
```

瀏覽 [http://127.0.0.1:5173](http://127.0.0.1:5173)。示範學員帳號及密碼皆為 `Demo01`。

## 測試

在 `react` 目錄執行以下指令。

```sh
npm test
```

## 版本與部署

登入頁可查看本版摘要。登入後從右上角頭像選「版本資訊」，管理員也可從「系統設定 → 關於 ASUSING」開啟。首次發行見 [v0.0.1](react/releases/v0.0.1.md)。新版本推送至 `master` 且通過完整驗證時，由 Actions 建立標籤、發布[展示站](https://asusing-demo.web.app/?demo=play)並建立 [GitHub Release](https://github.com/p513817/asusing/releases)。

`npm run build` 只輸出正式「服務準備中」頁至 `react/dist/`，不提供登入。需要展示功能時另執行 `npm run build:demo`，使用 `react/dist-demo/`。請勿直接開啟原始模板 `src/shell.html`。

所有帳號與資料僅供展示。使用者操作記錄存在瀏覽器，前端角色切換不提供正式權限保護。請勿輸入真實個資或密碼。

詳見 [安裝、測試與操作說明](react/README.md) 和 [功能規格](react/SPEC.md)。

展示站可分享 `/?demo=play` 讓訪客免登入操作，重新整理即清空。一般登入則會保留瀏覽器資料。管理功能可使用公開示範角色 `DemoStaff`，兩欄都填角色名稱即可。
