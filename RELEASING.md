# ASUSING 版本與發行指南

維護範圍為 `react/`。目前發布目標是 [Firebase 展示站](https://asusing-demo.web.app/?demo=play)。正式頁仍只顯示服務準備中。第一個受控版本為 [v0.0.1](react/releases/v0.0.1.md)，原本套件預設值 1.0.0 沒有對應的 Git 標籤。

## 查詢目前版本

- 點右上角頭像，在「個人資訊」或「管理員」選單選擇「版本資訊」。圓點表示這個帳號還沒看過目前版本。管理員也可從「系統設定 → 關於 ASUSING」開啟歷史頁。登入頁下方只提供本版摘要。
- 驗收時間軸時，可在 Demo 的「示範情境」選「多版本展示」。這個情境使用三筆示意資料，不會寫入版本已讀紀錄。請切回「完整體驗」核對實際發行版本。
- [GitHub Releases](https://github.com/p513817/asusing/releases) 提供完整發行說明。[部署紀錄](https://github.com/p513817/asusing/actions/workflows/verify.yml) 可依 SHA 找到同一次建置與驗證結果。
- 需要查核部署時，在網頁原始碼搜尋 `app-version` 與 `app-revision`。第二項為完整提交 SHA。回報問題時請一併提供網址、版本、建置編號、角色和裝置。

## 日常開發

從最新的 `master` 建立短期分支，按 [提交規範](CONTRIBUTING.md#commit-規範) 提交。建議經 PR 審查並要求 `verify` 通過。一般功能和修正可先合併，等需要發布時才調版本。已發布版本的說明保留歷史，日常修改不要覆寫它。

| 變更 | 指令參數 | 從 0.0.1 開始的範例 |
| --- | --- | --- |
| 修正、相容的小幅調整 | `patch` | 0.0.2 |
| 相容的新功能 | `minor` | 0.1.0 |
| 確認穩定版契約或不相容的大改版 | `major` | 1.0.0 |

僅接受三段非負整數，無前導零。版本只在 `react/package.json` 決定。鎖檔、發行檔名、標題和 Git Tag 必須對應。Git 標籤固定加小寫 `v`。提交次數不會自動推高版本。

## 準備下一版

以下指令從儲存庫根目錄開始。第一次發行的 0.0.1 已準備好，不必再次調版。

```sh
git fetch origin --tags
git switch -c release/v0.0.2 origin/master
cd react
npm ci
npm run release:prepare -- patch
```

1. 工具更新套件及鎖檔，建立 `releases/v0.0.2.md`，不會提交、打標籤或連線部署。請勿連續執行兩次。
2. 移除所有 TODO，確認「發布日期」是預計上線的台北日期，預設為產生範本當天。保留第一行版本標題與「本版重點」，依下方的[網站版本內容](#網站版本內容)填寫。
3. 執行下列檢查。確認計畫為 `create`，檢閱差異、排除個資、金鑰與本機產物。授權後再提交、推送分支並開 PR。

```sh
npm run release:check
npm run release:plan
npm run verify
git add package.json package-lock.json releases/v0.0.2.md
git diff --cached --check
git diff --cached
git commit -m "chore(release): prepare v0.0.2"
git push -u origin release/v0.0.2
```

Windows PowerShell 可使用 `npm.cmd`。PR 請列出版本、驗證結果和上線影響。合併含新版本的 PR 至 `master` 會公開發布。發版期間請等部署完成再合併下一項工作。

## 網站版本內容

每次只要維護一份 `react/releases/vX.Y.Z.md`。下列為格式示例，日期和功能請換成本次實際內容。

```markdown
# ASUSING v0.0.2

發布日期：2027-01-05

## 本版重點

- [體驗改善] **版本資訊** 點右上角頭像即可查看歷次更新。

## 管理員更新

- [新增功能] **版本紀錄** 從系統設定即可查看後台功能的更新歷程。
```

- 「本版重點」建議 1 至 3 項，登入頁只顯示這段。學員頁預設沿用這段，有更多內容時可用「學員功能」二級標題提供完整清單。
- 管理員頁優先使用「管理員功能」，其次為「管理員更新」。兩者都沒有時沿用學員頁。各段獨立呈現，需要共用的項目請一併列出。其他二級標題的技術說明只用於 GitHub Release。
- 每項一行，分類可填 `[新增功能]`、`[體驗改善]`、`[問題修正]`，省略時預設為新增功能。用粗體標記短標題，內文用一句話交代操作或改變。
- 建置時按發布日期由新到舊排序，同日按版本號由大到小。若目前版本缺檔、日期無效或排序落後，`npm run release:check` 會失敗。尚未升版的較高版本檔不會出現在頁面。
- 僅首版使用 [v0.0.1.web.md](react/releases/v0.0.1.web.md) 補登日期和分眾功能清單，保留原始 GitHub 發行檔。後續版本無須新增第二份檔案。

## GitHub Actions 決策

[專案驗證](.github/workflows/verify.yml) 以 Node.js 22 執行。分支與 PR 做型別、服務、功能、版本及兩種建置檢查。手動 Run workflow 可額外執行行事曆、Chromium 和 WebKit 驗證，不會部署。只允許 `p513817/asusing` 的 `master` 推送進入發行流程。

| 本機或 Actions 顯示的計畫 | 行為 |
| --- | --- |
| `create` | 沒有已發行標籤或版本高於最新標籤。通過完整瀏覽器測試後建立附註標籤。 |
| `skip` | 這個版本已指向其他提交。日常提交只驗證，展示站維持原版。 |
| `retry` | 重跑同一提交且標籤已存在。核對 SHA、沿用原標籤並重新驗證部署。 |
| 驗證失敗 | 降版、版本不一致、範本未填完或改動當前已發行說明等問題都會中止。 |

發版工作依序執行。先上傳 `demo-v版本-SHA` 建置產物，保留 14 天。接著核對最新分支、建立或核對標籤，再用同一份產物部署至 `asusing-demo`。Firebase 發布訊息包含版本與完整 SHA。部署後逐檔比對線上的 HTML、ui.js、club.js，成功才會建立 GitHub Release。每次發行應核對 Actions 摘要、GitHub Release 與站上版本三者一致。

標籤和 Release 工作使用 GitHub 內建權杖的 `contents: write`，部署工作只有儲存庫讀取與 OIDC 權限。[現有 Firebase 授權條件](react/README.md#github-actions-展示站授權) 限定 master push 和工作流路徑。標籤在同一流程中銜接部署，無須另發 tag push 事件。請勿手動推同名標籤、強推或搬移已發布標籤。可由管理員設定 GitHub Rulesets 防止 `v*` 標籤被修改或刪除，並保留 Actions 建立標籤的權限。

## 失敗與回復

- **測試失敗**　修正問題後推送新提交。標籤尚未建立時可沿用候選版號。
- **標籤建立失敗**　確認工作流寫入權限及標籤規則，核對 `git ls-remote --tags origin`。標籤指向不同 SHA 時請改用新版本。
- **已有標籤但部署或 Release 失敗**　先確認網站實際版本。仍為 master 最新提交時，可在原本的 push 執行紀錄按 Re-run failed jobs。產物過期時使用 Re-run all jobs。若 master 已前進或修正需要改檔，準備下一個 patch 版本。不要刪標籤重打。
- **緊急回復**　經授權後，從 Firebase Hosting 的發布紀錄選擇前一個已驗證的站點版本回復。核對畫面和 SHA 並記錄原因。接著在新分支回復有問題的程式變更，保留歷史說明，發布更高的 patch 版。Hosting 回復無法還原瀏覽器裡的本機資料。
- **本機補驗**　使用對應 SHA 的乾淨工作樹，先在 PowerShell 設定 `$env:GITHUB_SHA = git rev-parse HEAD`，於 `react/` 使用與 CI 一致的 Node.js 22、`npm ci`、`npm run build:demo`、`npm run release:live`。最後用 `Remove-Item Env:GITHUB_SHA` 清除本次設定。這些指令只讀取線上版本，不會部署。
