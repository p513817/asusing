# ASUSING 貢獻與 Agent 協作指南

第一次交辦工作，從 [任務範本](#任務範本) 開始。準備提交時，對照 [Commit 規範](#commit-規範) 和 [交付檢查](#交付檢查)。

## 專案入口

| 想知道什麼 | 先讀哪份文件 |
| --- | --- |
| 如何選版本、發布或回復展示站 | [版本與發行指南](RELEASING.md) |
| Agent 進入專案後該做什麼 | [AGENTS.md](AGENTS.md) |
| 目前已實作什麼、哪些還在規劃 | [ARCHITECTURE.md](ARCHITECTURE.md) |
| 安裝、建置、瀏覽器測試 | [react/README.md](react/README.md) |
| 學員與後台的操作規格 | [react/SPEC.md](react/SPEC.md) |

應用程式位於 `react/`。目前使用 Mock，展示站已使用 Firebase Hosting，資料服務仍在規劃。公開版使用虛構帳號，學員可用 `Demo01`，管理員可用 `DemoStaff`。重現問題時請說明使用的是本機版、GitHub 哪個分支或哪個部署網址，各環境的示範帳號與儲存資料可能不同。

## 任務範本

小修改只要說清楚「誰遇到什麼問題、怎樣算完成」。跨頁面、跨資料層或涉及部署時，可複製下列範本。未知欄位可以略過，讓 Agent 先查專案。

```text
目標：哪個角色要完成什麼操作？目前卡在哪裡？
基準：分支、commit 或網址，以及裝置、瀏覽器和示範角色。
重現：起始畫面 → 操作順序 → 實際結果。可附去識別化截圖。
預期：完成後畫面、資料、焦點或錯誤訊息應如何變化？
範圍：可改哪些功能？哪些外觀、資料格式或既有行為要保留？
驗收：列出正常、邊界與失敗案例，各自的可觀察結果。
交付：只分析／修改工作區／建立 commit／推送指定分支／開 PR。
部署：若需要，指定平台、環境、可見範圍與是否允許正式發布。
回報：列出實際修改、已執行檢查、未驗證項目與下一步。
```

### 範例一：手機操作問題

> 請修正學員快速換月後開錯課程的問題。以 GitHub 示範版為準，用 Demo01 在 390px 寬度開啟 2026 年 12 月，連按兩次下個月，再按一次上個月。應顯示 2027 年 1 月，點日期只顯示當月且該帳號有權查看的內容。保留左右滑動、鍵盤換月和減少動態效果。請加回歸測試並修改工作區，先不推送。

這個範例把「換月卡卡的」拆成可重現的步驟與結果。若問題只出現在 iPhone 的檔案預覽器，請註明是預覽器或 Safari 網址，並附上版本和截圖。

### 範例二：重構但不改行為

> 把請假申請和撤回的資料操作抽到服務層，沿用 Mock。保留現有資料鍵值、截止時間與確認流程。驗證同一人重複送出、儲存失敗和管理員確認後撤回。失敗時原紀錄要保留。不要接 Firebase 或改版面。完成後推送到 refactor/leave-service 並開 PR，目標為 master，不合併、不部署。

### 範例三：只做評估

> 請先讀 ARCHITECTURE.md，列出導入 Google 登入需要改動的模組、資料遷移風險和三個驗收案例。標明哪些是現況，哪些是建議。只回覆分析，不改檔、不建立雲端資源。

### 追問與修正方向

- **補充條件**：「延續原任務，另外保留管理員原有的排序。」沒有撤回的驗收項目繼續有效。
- **縮小範圍**：「這次只處理手機，桌面保持原樣。」說清楚要保留的成果，可避免整批回退。
- **要求證據**：「請分別列出實際跑過的指令、模擬測試和真機結果。」若只能檢查原始碼，請列出未驗證的行為。
- **交接**：「請留下起始版本、已改檔案、尚未提交的內容、失敗原因與下一個可執行步驟。」新對話可直接引用這段紀錄。

## 分支與交付範圍

先確認工作區、分支與未提交變更。保留其他人的修改，只暫存這次任務涉及的內容。下列命令從儲存庫根目錄執行。

```sh
git status --short --branch
git log -5 --oneline
git diff
git diff --cached
```

有指定分支或 PR 時沿用該目標。新分支建議採用 `類型/英文短描述`，例如 `fix/calendar-month-selection`。送出前核對來源分支和目標分支；本機與遠端分歧時，先比對差異，避免覆蓋未同步的工作。

| 交辦語句 | 交付邊界 |
| --- | --- |
| 只分析 | 回報發現、依據與建議，不修改檔案 |
| 修改工作區 | 完成修改與檢查，留下可審查的差異 |
| 建立 commit | 在指定分支提交，回報 SHA |
| 推送／同步 GitHub | 確認儲存庫與分支，推送後核對遠端 SHA |
| 開 PR | 列出目的、影響、驗證與待確認事項，提供連結 |
| 部署 | 確認環境與可見性，回報實際發布狀態和網址 |

沿用使用者在同一任務已給的授權。推送程式碼、合併 PR、變更公開權限和發布網站是不同操作。若部署工作流會因推送自動觸發，執行前要先辨識影響。

## Commit 規範

本專案採用 [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) 的結構，另約定英文標題、必要的 scope 和可獨立回復的提交單位。

```text
<type>(<scope>): <imperative summary>

<why the change is needed and what behavior changes>

<optional footer>
```

- 標題用英文祈使動詞開頭，小寫起首，建議整行不超過 72 個字元，末尾不加句點。例：`fix(calendar): keep the selected day in the active month`。
- scope 選最能定位改動的模組，例如 `auth`、`calendar`、`courses`、`leave`、`events`、`polls`、`admin`、`providers`、`motion`、`contributing`。
- 一筆 commit 聚焦一個可獨立審查和回復的目的。修正與相應回歸測試一起提交。無關的格式化、升級依賴、功能變更分開處理。
- 非瑣碎修改在標題下空一行，以英文交代原本的問題、改動理由、影響與必要的取捨。測試結果可在 PR 或交付回報列出。不要虛構測試或 Issue 編號。
- 不相容變更在 scope 後加 `!`，並以 `BREAKING CHANGE:` 說明受影響的介面和遷移方法。只有確認該變更會結案時才用 `Closes #123`。
- 避免 `update files`、`misc fixes`、`final version` 等無法判讀行為的標題。既有公開歷史保留，規範適用於後續提交。

| 類型 | 適用情境 | 標題範例 |
| --- | --- | --- |
| `feat` | 新增使用者功能 | `feat(courses): preview dates before scheduling weekly lessons` |
| `fix` | 修復既有行為 | `fix(events): restore the guest list when saving fails` |
| `refactor` | 維持外部行為並調整結構 | `refactor(auth): isolate demo sign-in from the login form` |
| `perf` | 有量測依據的效能改善 | `perf(calendar): index lessons by date before rendering` |
| `test` | 單獨補強測試 | `test(leave): cover withdrawal after the deadline` |
| `docs` | 文件與協作指南 | `docs(contributing): define the agent handoff workflow` |
| `build`、`ci`、`chore` | 建置、持續整合、其他維護 | `build(web): bundle services with the browser entry point` |

### 完整提交範例

```text
fix(events): restore registrations when storage rejects a write

A failed write left the attendee list out of sync with the saved state.
Restore the previous list and show an error so members can retry safely.

Cover both new registrations and withdrawals in the service tests.
```

## 交付檢查

| 修改範圍 | 檢查方式 |
| --- | --- |
| 純文件 | 確認相對連結、大小寫、指令、Markdown 結構及文件間的一致性 |
| 應用程式或依賴 | 在 `react/` 使用 Node.js 22 以上版本，乾淨環境先執行 `npm ci`，再執行 `npm test`、`npm run build` |
| UI 或 GSAP | 依 [瀏覽器驗證](react/README.md#瀏覽器驗證) 檢查手機與桌面、兩種角色、鍵盤及減少動態效果。另手動檢查本次修改的流程 |
| 登入、權限或資料 | 檢查無權限、跨帳號、失敗還原及既有紀錄相容性。使用虛構資料 |
| 提交前 | 檢視 `git diff --cached --stat`、`git diff --cached` 和 `git diff --cached --check`，排除憑證、個資、環境檔、備份與建置產物 |

### Agent 回報範本

```text
完成：使用者現在能做什麼？哪些行為保留？
變更：主要檔案、必要的設計決定與影響範圍。
驗證：執行環境、實際指令、結果和未測項目。
交付：工作區／分支／commit SHA／PR／部署網址，只列已完成的階段。
限制：剩餘風險、阻塞原因與可繼續的下一步。
```

GitHub Actions 會驗證推送與 PR。新複製的專案請依 [本機檢查](react/README.md#git-hooks) 啟用 Git hooks。若要求與現有文件衝突，先指出具體差異，再按本次已確認的目標處理。
