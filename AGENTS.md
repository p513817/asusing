# ASUSING 開發入口

先讀 [貢獻與 Agent 協作指南](CONTRIBUTING.md)。確認目標、驗收條件與交付範圍，沿用已授權的操作。說明重要假設，只有在缺少會影響成果的決策時才追問。

- 提交採用英文 Conventional Commits，格式為 `type(scope): imperative summary`。每筆提交聚焦一個目的，非瑣碎變更補充原因和影響，詳見 [Commit 規範](CONTRIBUTING.md#commit-規範)。
- 完成後依 [交付檢查](CONTRIBUTING.md#交付檢查) 回報修改、驗證和未完成事項。區分模擬、瀏覽器與真機測試，並分別說明本機、GitHub 和部署狀態。

維護中的應用位於 `react/`。開始前讀取 [系統架構](ARCHITECTURE.md)，依任務參照 [操作說明](react/README.md) 與 [功能規格](react/SPEC.md)。

- 現行版本是瀏覽器端 Mock。展示站使用 Firebase Hosting，雲端登入與資料服務仍在規劃中。修改時先核對 `react/src/seed.js` 和 `react/src/providers/contract.ts`。
- 功能修改以 `react/src/`、`react/data/` 和 `react/scripts/` 為準。保留 `src/shell.html`、手寫 JavaScript 及後台流程。不要直接修改產物 `dist/`。
- 公開版只使用虛構資料。避免提交真實社員資料、正式帳密或私鑰。
- 文件和介面使用繁體中文，程式碼註解用英文。
- 程式變更後在 `react/` 執行 `npm test` 和 `npm run build`。修改畫面或動效時，依 README 檢查手機、桌面及減少動態效果情境。回報實際執行結果與未驗證項目。
- 服務介面、儲存方式或部署流程有變動時，同步更新 [ARCHITECTURE.md](ARCHITECTURE.md) 的實作狀態。

## 版本與發行

- 涉及發版時先讀 [版本與發行指南](RELEASING.md)，查核遠端分支、最新標籤和目前網站版本。日常變更沿用原版本。
- 準備下一版時在 `react/` 執行 `npm run release:prepare -- patch`，依影響改用 `minor` 或 `major`。填妥 `releases/vX.Y.Z.md`，一併提交套件、鎖檔和說明。執行 `npm run release:check`、`npm run release:plan` 與 `npm run verify`。
- 原儲存庫 master 的未發行新版本會自動打標籤、公開部署展示站並建立 GitHub Release。沿用本次明確授權，避免手動打標籤或移動既有標籤。交付時核對遠端提交、標籤指向、Actions 結果、Release 及網站版本與 SHA。
