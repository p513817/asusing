# ASUSING 華碩歌唱社

React 19、TypeScript、React Select、Sonner、Animate UI、Motion、GSAP 與 esbuild 的靜態前端。保留富士山、海岸列車、登入音符和示範資料。學員可查看待辦、公告、行事曆、課程與活動。管理員可維護班級與學員、建立課程、處理請假、發布問卷及檢視投票。

## 資料與驗證

- `src/seed.js` 在啟動時組合服務，沿用既有資料鍵值及舊版資料轉換。
- `src/providers/contract.ts` 定義同步介面，`mockProvider.ts` 負責示範帳號、瀏覽器資料與分頁草稿。示範帳號不能保護真實資料。
- `src/services/` 管理登入、課程可見性、最近課程、活動列表及報名變更。畫面與管理表單仍操作記憶體中的資料，再透過服務保存。
- `scripts/services.mjs` 將服務打包進 `club.js`，不需要額外伺服器。執行 `npm test` 可檢查型別、服務、頁面和操作流程。
- 將來改用後端時，需加上非同步載入與錯誤處理，並由伺服器驗證登入與每次操作的權限。

## Windows 第一次安裝

1. 從 [Node.js 官網](https://nodejs.org/) 安裝 Node.js 24 LTS 的 Windows 安裝程式，保留 npm 及加入 PATH 的預設選項。專案要求 Node.js 22 以上。也可在 PowerShell 執行 `winget install --id OpenJS.NodeJS.LTS -e`。
2. 關閉再開 PowerShell。以下命令使用 npm.cmd，避免 PowerShell 阻擋 npm.ps1。無需全域安裝 TypeScript、GSAP 或 npx。
3. 進入含有本版 package.json 的資料夾。以下指令從儲存庫根目錄開始。

```powershell
Set-Location .\react
node --version
npm.cmd --version
npm.cmd ci
npm.cmd run dev
```

開啟 [http://127.0.0.1:5173](http://127.0.0.1:5173)。保留終端機，修改 src、data 或 scripts 後伺服器會重新建置，等網址再次出現後手動重新整理頁面。Ctrl+C 停止。

首次安裝需要網路。npm install 會建立 package-lock.json，請一併納入版控。之後在有鎖檔的乾淨環境使用 `npm.cmd ci`。macOS 和 Linux 將 npm.cmd 改為 npm。若系統不支援 Node 的 --watch-path，可直接使用下方建置與預覽命令。

## 測試、正式建置與本機預覽

| 用途 | 建置或啟動 | 預覽 | 輸出 |
| --- | --- | --- | --- |
| 本機開發，含示範資料 | `npm.cmd run dev` | http://127.0.0.1:5173 | 記憶體 |
| 正式站，僅品牌與服務準備中 | `npm.cmd run build` | `npm.cmd run preview`，http://127.0.0.1:4173 | `dist/` |
| 展示站，含完整 Mock | `npm.cmd run build:demo` | `npm.cmd run preview:demo`，http://127.0.0.1:4174 | `dist-demo/` |

正式站未開放登入，不含示範帳密、資料或應用程式腳本。發布時只同步 `dist/`，若舊站曾提供展示版，須確認舊的 `club.js`、`ui.js` 已從主機與快取移除。展示站另用獨立網址。

- `npm.cmd test` 執行型別、正式建置隔離、服務與模擬流程測試，不覆寫任一建置目錄。
- 預覽從對應目錄載入，重新建置後要重啟預覽。開發及預覽都只監聽本機。
- 如果 5173 已占用，在啟動前執行 `$env:PORT = '5180'`，改開 [http://127.0.0.1:5180](http://127.0.0.1:5180)。若找不到 node，重開終端機並用 `Get-Command node,npm.cmd` 檢查 PATH。找不到 esbuild 時確認位於 react 目錄並執行 `npm.cmd install --include=dev`。

## 發布 Firebase 展示站

在 `react/` 執行。先安裝 Firebase CLI（`npm.cmd install -g firebase-tools`）並以 `firebase.cmd login` 登入。用 `firebase.cmd hosting:sites:list --project demo` 確認專案 `asusing-9af9d` 包含展示站 `asusing-demo`。

優先使用 [GitHub 發行流程](../RELEASING.md)。以下指令僅供已授權的緊急手動部署，不會同步建立標籤與 Release。確認工作區只含可公開的虛構資料後，執行 `npm.cmd run deploy:demo` 會重新建置並公開發布 `dist-demo/`，包含尚未提交的程式變更。發布後可從 https://asusing-demo.web.app/?demo=play 免登入體驗。資料仍保存在各自的瀏覽器中。

### GitHub Actions 展示站授權

在 `p513817/asusing` 的 `master` 推送未發行的新版本時，`verify` 執行完整驗證，`tag` 建立版本標籤，`deploy-demo` 部署並比對展示站檔案，最後 `release` 發布 GitHub Release。一般同版提交、其他分支與 PR 只驗證。

由展示專案管理員在 PowerShell 使用 Google Cloud CLI 登入，首次建立以下專用資源。每步確認成功再繼續。GitHub 透過 OIDC 取得短效憑證，無需儲存服務帳戶金鑰。

```powershell
gcloud.cmd auth login
$project = 'asusing-9af9d'
$account = "hosting-demo@$project.iam.gserviceaccount.com"
$pool = 'projects/271272094641/locations/global/workloadIdentityPools/github-repo'
gcloud.cmd services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com firebasehosting.googleapis.com --project=$project
gcloud.cmd iam service-accounts create hosting-demo --project=$project
gcloud.cmd projects add-iam-policy-binding $project --member="serviceAccount:$account" --role=roles/firebasehosting.admin
gcloud.cmd projects add-iam-policy-binding $project --member="serviceAccount:$account" --role=roles/serviceusage.apiKeysViewer
gcloud.cmd iam workload-identity-pools create github-repo --location=global --project=$project
$condition = "assertion.repository_id=='1499430852' && assertion.repository_owner_id=='28630334' && assertion.ref=='refs/heads/master' && assertion.event_name=='push' && assertion.workflow_ref=='p513817/asusing/.github/workflows/verify.yml@refs/heads/master'"
gcloud.cmd iam workload-identity-pools providers create-oidc asusing --project=$project --location=global --workload-identity-pool=github-repo --issuer-uri=https://token.actions.githubusercontent.com --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" --attribute-condition="$condition"
gcloud.cmd iam service-accounts add-iam-policy-binding $account --project=$project --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/$pool/attribute.repository_id/1499430852"
```

授權生效後，在 GitHub Actions 檢查 `deploy-demo` 結果，必要時重新執行最新 master 推送的完整流程。正式站尚未啟用。

## 開發及展示版登入、資料及手動驗收

| 身分 | 帳號 | 密碼 |
| --- | --- | --- |
| 學員 | Demo01 | Demo01 |
| 其他班級 | Demo19 | Demo19 |
| 管理員 | DemoStaff | DemoStaff |

### 免登入體驗

從登入頁點「免登入體驗 Demo」，或直接分享展示站網址加上以下查詢參數。開發時可使用下列本機連結。

| 分類 | 情境 | 操作範例 |
| --- | --- | --- |
| 快速體驗 | [完整體驗（預設）](http://127.0.0.1:5173/?demo=play) | 資料最完整。七個管理清單皆有資料。管理員可查 5 月 29 日的三場活動、確認請假與查看表單回覆。切換到 Luna 可報名、投票、填表。 |
| 快速體驗 | [多版本展示](http://127.0.0.1:5173/?demo=play&scene=versions) | 自動開啟三筆示意版本，可跳至指定版本、全部展開或收合。返回後可從頭像重新開啟。切回完整體驗可查看實際版本。 |
| 快速體驗 | [年度課程](http://127.0.0.1:5173/?demo=play&scene=term) | 以中文 A 或英文 A 學員依月份查課。歷史課程最末一堂是 2026/12/23 體驗課，可展開五段教材及師資介紹。 |
| 快速體驗 | [全站空白](http://127.0.0.1:5173/?demo=play&scene=empty) | 以新學員查看空首頁，再切回管理員新增群組、學員與課程。 |
| 課程與分班 | [分班前](http://127.0.0.1:5173/?demo=play&scene=start) | 選「尚未分班」檢查聲音鑑定和全社課程。已分班角色仍可用來比較課表。 |
| 課程與分班 | [多班並行](http://127.0.0.1:5173/?demo=play&scene=parallel) | 在五月行事曆篩選老師或群組，檢查 26 日和 27 日不同班級的安排，並處理既有請假。 |
| 課程與分班 | [年度回顧](http://127.0.0.1:5173/?demo=play&scene=yearEnd) | 以學員按月份查看歷史課程，成果發表日期待定。 |
| 活動與投票 | [報名開放](http://127.0.0.1:5173/?demo=play&scene=open) | 點頁首 Demo → 選中文 A 班長 Luna  → 最近課程 → 申請請假。切回管理員確認收到，再切回 Luna 看狀態。 |
| 活動與投票 | [社團活動](http://127.0.0.1:5173/?demo=play&scene=summer) | 以學員報名示範交流日並參加主題票選，再以管理員查看名單。 |
| 活動與投票 | [投票結束](http://127.0.0.1:5173/?demo=play&scene=closed) | 以中文 A 學員 Noah 查看請假與冬日小唱會報名，從公告查看安可曲票選結果。 |
| 狀態變化 | [課務異動](http://127.0.0.1:5173/?demo=play&scene=changes) | 比較三種請假狀態、尚未開放的聲部調查，並恢復 6 月 23 日中文 A 課程。 |
| 狀態變化 | [截止當天](http://127.0.0.1:5173/?demo=play&scene=deadline) | 5 月 28 日 Luna 可投票，報名午間合唱排練後，首頁會提醒她填寫聲部調查。Noah 已完成三項。 |
| 狀態變化 | [活動當天](http://127.0.0.1:5173/?demo=play&scene=live) | 5 月 29 日中午查看已結束的暖聲、進行中的合唱及仍可報名的獨唱。投票與表單均已截止。切換情境會重建資料。 |

從「示範情境」下拉選單切換情境時，可一併選擇該情境的管理員或學員，確認後直接進入所選視角。單獨切換角色會保留這次的操作，換學員時可以留在同一頁比較。一般情境的未分班學員仍看得到全社內容。切換情境、重設、結束、重新整理或關閉分頁後，本次進度與草稿都會清空。不同分頁各自獨立。測試一律使用虛構學員與帳號，勿輸入真實名單或聯絡資料。

年度情境共用 `scripts/annual.mjs`。師資使用本次指定可公開的姓名與教學摘要，未附簡報原檔、合照、群組 QR Code 或歌詞。時段、每班對應的星期與交流日為示範安排。2027 年有 36 堂分班課、3 堂大班課及 1 次聲音鑑定，加上 2026 年體驗課共 41 筆。各班當年可見 13 堂。英、日文班的作業保持空白。使用帳密登入或選擇舊的報名、投票情境，仍會載入原冬季班範例。

### 排課與師資驗收

要用試算表排課，從「課程管理 → ＋ → 匯入 Excel」進入獨立的匯入頁並下載範本。在「課程」保留第一列欄名，每堂一列，必填上課日期和課程名稱。若有影片或講義，在「課程資源」每列填課程編號、資源名稱和完整網址，同一堂課沿用相同編號。工作表改名後仍可依欄名辨識，預覽會列出未採用的工作表。沒有資源可刪除這張工作表。匯出時也會附上各堂課的資源。省略「群組」整欄時預設全社，有該欄但留空或無法辨識時須在預覽選擇群組。老師姓名找不到時可改選、新增或略過。確認排程衝突後再匯入。要匯出單堂，點課程右側「› → 匯出」。要匯出多堂，勾選後按底部「匯出所選」。「全選本頁」只勾選目前頁面的課程。要下載所有分頁的篩選結果，取消勾選後點「＋ → 匯出篩選結果」。詳見[單堂、多堂範例與欄位規則](COURSE_IMPORT_SPEC.md)。

在 [免登入體驗](http://127.0.0.1:5173/?demo=play) 使用管理員身分。重新整理可清除這次操作。

1. 到「管理員側欄 → 老師管理」新增兩位虛構老師。進入「課程管理」，建立週三中文 A 課程，指定第一位老師、201 教室與 18:30–20:15。
2. 同一天為英文班新增另一堂課，選不同課名、第二位老師和 202 教室。兩班可同時上課。把第二堂改成兩位老師一起授課，應看見共用老師的提醒。
3. 選「發布課程」，確認未勾選時無法強制發布。返回調整後把開始時間改成 20:15，結束改成 21:30，警告應消失。
4. 建立同時段全社活動，老師留空，仍應提示班級重疊。改選無重疊時段，儲存後以學員檢查行事曆時間、地點與講師。學員只屬於一個群組，另可看到全社項目。
5. 取消一堂課後另排同時段同班課程，再恢復原課，確認仍須勾選。停用老師後，檢查舊課程保留姓名，複製時不再預選已停用的老師。

### 帳密登入測試

跨班代上與本班名單可在[報名開放](http://127.0.0.1:5173/?demo=play&scene=open)體驗。切換為 Luna，打開最近的全社課程，申請請假並搜尋「Ela」選取中文 B 的 Ella。送出後切換到同班 Noah，點選該堂的「本班名單」，應在獨立視窗看到 Luna 已請假，沒有帳號、原因和代上姓名。按 Esc 回到原課程，再開啟「查看師資介紹」。以管理員打開請假詳情查看人選，確認收到後切回 Luna 撤回，確認本班名單恢復，撤回紀錄仍保留代上學員。

再次申請請假，在「代上學員」輸入虛構姓名「客席同學」，選「使用輸入的姓名」，下方應展開「聯絡方式」，留空也能送出。填入 `guest@example.test` 後返回課程，再開啟請假表單確認草稿保留。改選 Ella 時，全社課程應收起並清空聯絡方式。若是中文 A 限定課程，選取中文 B 的 Ella 時仍可填寫聯絡方式。送出後在本人請假紀錄與管理員請假詳情核對內容。

切回管理員，檢查總覽的紅色待確認筆數與側欄「請假管理」徽章一致。手機收起選單時，導覽按鈕會顯示紅點。點提示的「查看」可直接篩選待確認申請。開啟「課程管理」並點該堂的請假人數，在「課程名單」確認請假者下方有代上姓名，沒有聯絡方式。確認收到後徽章應扣除該筆，名單仍保留代上姓名，直到學員撤回。

- 一般登入每次重新整理都回登入頁。預設示範課程集中在 2026 年 12 月與 2027 年 1 月。若日期已過，請切到指定月份、歷史課程及歷史活動。截止時間依台北時間計算。
- data/demo.json 管理班級、課程、公告、活動、投票。data/settings.json 管理示範管理員、日期範圍及課程預設值。修改後重新建置。瀏覽器內已有的資料會優先使用。
- [一般示範版](http://127.0.0.1:5173/) 已含同日多場活動。以 Demo01 登入，開啟 2026 年 12 月 25 日，左右滑動、按箭頭或使用鍵盤方向鍵切換三場活動。啟動開發伺服器並安裝 Playwright 與 Chromium 後，可執行 `node tests/calendar-preview.mjs` 驗證切換。若改用其他連接埠，請在測試終端機將 `PORT` 設為與伺服器相同的數值。
- 同一來源沿用 localStorage 的 asusing_public_demo_v1。localhost、127.0.0.1、不同連接埠和 Sites 網址各自獨立。測試全站無資料時，請使用上方的全站空白情境。要清除本機修改，可由管理員的設定重設示範資料，確認後無法復原。
- 在 390 px 與 1440 px 寬度驗證登入錯誤、密碼顯示、首頁待辦、點選課程、請假、活動報名及取消。在學員首頁測試直接報名、復原、稍後填寫與多份相關表單的完成流程。確認報名前可從活動詳情填寫綁定問卷，報名後才在待辦顯示未填問卷。切換管理員，檢查「活動與表單」的人數與名單，並從總覽查看開放報名的活動、表單、公告及請假。測試行事曆左右滑動、PageUp／PageDown、日期詳情和 Esc 關閉。切換管理員檢查側欄、學員管理與表單回覆，再登出。開啟系統減少動態效果，確認換頁及換月仍可操作。

## 移植到 ChatGPT Sites

這份原始碼沒有綁定舊 project_id。請以 react 目錄作為網站來源根目錄，保留 package.json、鎖檔、tsconfig.json、scripts、data、src 與 tests。排除 node_modules、舊站識別檔及本機設定。

1. 在來源目錄安裝依賴並執行 `npm test` 和 `npm run build`。如果匯入流程只接收靜態檔，先在本機建置。
2. 以靜態網站方式設定輸出目錄為 `dist`，網站根目錄應直接看到 index.html。若要更新既有站，先核對目標專案及可見範圍，保留該站的設定。
3. 正式預覽應只顯示「服務準備中」。若另設展示站，改用 `npm run build:demo` 與 `dist-demo`，並在展示預覽確認 ./ui.js 與 ./club.js 載入成功、沒有主控台錯誤，並完成上述兩種角色的驗收。網站使用頁內切換，無需路由重寫、API、常駐 Node.js 或外部 CDN。字型優先使用本機 975HazyGo，沒有時依序使用系統中文字型。
4. 管理頁、活動卡片及對話框仍有傳統 HTML 事件屬性。若目標環境的 CSP 阻擋行內事件，需先改成事件綁定再發布。請勿放寬整站安全設定來繞過限制。

**展示站僅供示範。** 帳密與資料都會打包到瀏覽器，角色判斷僅用於介面展示。請勿放入真實密碼、社員個資或機密。正式多人使用前，需要伺服器端身分驗證、授權及共用儲存。

## 維護位置

- src/index.tsx 管理 React 掛載與舊管理畫面的切換。src/model.ts 定義畫面資料，src/presenter.js 從現有紀錄建立畫面模型。
- src/Member.tsx 負責登入、首頁及課程。src/Views.tsx 負責導覽、月份格線及活動分頁。src/shell.html 保存原版 SVG 插畫與頁面骨架。
- src/PaginationDots.ts 和 src/styles/pagination-dots.css 提供課程、活動與行事曆彈窗共用的分頁點。src/styles/scrollbars.css 統一原生捲軸外觀，手機捲動提示由 src/boot.js 管理。src/styles/system.css 集中共用色彩、圓角、觸控尺寸、焦點、動態時間與減少動態效果。src/motion.js、month-motion.js、login-notes.js 管理轉場、換月及音符。
- src/admin、src/session.js、src/events.js、src/questionnaire.js 等保留舊版業務流程。scripts/demo.mjs 依相依順序合併這些傳統腳本，讓原有事件仍可運作。請修改原始檔，避免直接修改 dist。
- SPEC.md 保存原有功能規格。建置和執行方式以本 README 為準。

## 管理清單

建立投票時，從「表單管理」按「新增表單」，選「新增第一道單選題」或用「新增問題」加入單選或複選題。複選上限留空即可不限項數。需要公布票數時勾選「允許學員查看投票統計」。符合資格的學員送出後或截止後可以查看票數與比例。舊投票也在同一份清單，可直接查看結果或複製成表單。

刪除課程時可勾選關聯的活動與表單。勾選活動後會列出它的表單，預設都保留。按「查看影響」檢查共用項目、學員可見範圍及將清除的回覆，再按「確認刪除」。單獨刪除表單時只會解除上層關聯，課程和活動會保留。

七個管理頁共用 TanStack Table v9。桌面搜尋框旁的「＋」條件各自開啟選單，同一條件勾選多項會顯示任一符合的資料，不同條件則須同時符合。學員的「分組」單選會連動群組管理，課程的月份與日期區間擇一使用。按「清除篩選」可一起清除關鍵字與條件。

桌面點表頭循環升冪、降冪和原始順序。手機清單點列尾「›」會在該列旁展開小選單，例如活動的「編輯」和「名單」。請假可直接確認收到。手機點搜尋框右側的設定按鈕，可篩選、排序及選擇欄位，數字代表已套用的篩選條件數。活動管理點選資料列可預覽學員畫面，點「名單」可查看及匯出報名資料。表格右側的「欄位」可以隱藏次要欄位或恢復預設。「＋」和「⋯」有多個操作時在按鈕上方展開，按 Esc 或點外部即可收合。表格設定使用 `ResponsivePopover`，寬度 1120 px 以內為置中對話框，更寬時在各設定按鈕旁開啟。兩種版面共用 TanStack 篩選狀態。每頁筆數在清單下方調整，預設 10 筆，另有 20、50、100 筆。

在「管理總覽」或「系統設定」按「學期設定」，可編輯目前學期名稱及起訖日期。從總覽的「本期課表」檢查計入進度的課程，點排課提醒可查看符合條件的未結束課程。手機版可切換「學期進度」、「班級師資」與「提醒與參與」。班級及老師每頁四筆，超過四筆可翻頁。班級圖表另提供搜尋，查找老師請前往老師管理。

學員管理可依最近登入排序，沒有紀錄者顯示「尚無紀錄」。統計限同一瀏覽器及網站來源。完整體驗使用虛構紀錄，切換視角不計次。

「學員管理」尚無群組時，先按「建立第一個群組」，儲存後會接續批次新增。已有群組時，點「＋」選「批次新增學員」，每行輸入一個帳號，或從試算表直接貼上帳號、顯示名稱兩欄。檢查預計新增人數後送出。

表頭「全選本頁」只勾選目前頁面的可選資料。學員管理勾選後，底部「全選」會跨頁加入目前群組與篩選結果中的所有學員。「匯出 CSV」只匯出已勾選的學員，包含未顯示者。換頁或搜尋時保留勾選，底部顯示未顯示的人數，可按「排除未顯示」。其他清單換頁、搜尋或重新排序會清除勾選。請假管理只可勾選待確認項目。

## 鍵盤操作

- 第一個 Tab 可聚焦「跳至主要內容」，按 Enter 略過導覽。
- 行事曆的日期區只占一個 Tab 停駐點。左右鍵移動一天，上下鍵移動一週，Home、End 移到當週的週日、週六。Page Up、Page Down 切換月份，若次月沒有同一天則停在月底。按 Enter 開啟當日內容，按 Esc 關閉。
- 管理員選擇學員群組後，在「更多操作」按下方向鍵可從第一項開始，按上方向鍵可從最後一項開始。Esc 返回按鈕，Tab 離開選單。

## Git hooks

建議使用 Node.js 22。在專案根目錄執行一次 `git config --local core.hooksPath .githooks`。若已有自訂 hooks，請先整合。接著到 `react` 執行 `npm ci`。

- 提交前會檢查暫存差異的空白字元，並使用本機已安裝的套件對暫存快照執行 `npm test`。變更鎖定檔後請重新執行 `npm ci`。
- 推送前會在暫存目錄對每個要推送的版本執行 `npm ci` 和 `npm run verify`，涵蓋測試、兩種建置、行事曆手勢、Chromium 和 WebKit。刪除遠端分支時略過。失敗會中止操作，修正後請重新提交再推送。
- 若本機 Node.js 主版本不同，hook 會透過 npx 使用 Node.js 22 執行測試。首次下載瀏覽器和安裝套件需要網路，完整檢查可能需要幾分鐘。Linux 可先執行 `npx playwright install --with-deps chromium webkit`。
- 在 `react` 執行 `npm run verify` 可手動檢查工作目錄。遠端 Ubuntu 環境、產物上傳與 Firebase 部署仍以 GitHub Actions 結果為準。

## 瀏覽器驗證

Playwright 版本由鎖檔固定。推送和提出合併請求時，GitHub Actions 會以 Node.js 22 執行 `npm test`（含 TypeScript 檢查與功能測試），並建置正式版和展示版。新版本推送到原儲存庫的 `master` 還會執行完整瀏覽器測試，再自動部署展示站。

要在 Ubuntu 執行完整測試，請到 GitHub 的 **Actions → 專案驗證 → Run workflow**，選擇分支後執行。手動流程會在上述檢查和建置後安裝瀏覽器，執行行事曆互動、Chromium 和 WebKit 測試，即使選擇 `master` 也不會部署。

在 `react` 目錄執行以下命令。測試使用獨立的 Chromium 瀏覽器環境與示範資料，不會寫入日常瀏覽器的帳號或紀錄。

```sh
npm ci
npm run build
node tests/smoke.mjs
npx playwright install chromium
node tests/browser-smoke.mjs
```

最後一步會以 `/club/` 路徑提供完整的建置檔，在手機寬度分別測試一般動效與減少動態效果，並測試桌面寬度。兩種角色共八組情境。手機學員流程包含合成指標事件、取消拖曳、換月及底部彈窗。測試結束後伺服器會自動關閉。

另可安裝 WebKit，使用 PowerShell 執行以下命令。WebKit 模擬檢查無法取代 iPhone 真機的安全區、手勢與捲動驗收。

```powershell
npx playwright install webkit
$env:BROWSER = 'webkit'
node tests/browser-smoke.mjs
Remove-Item Env:BROWSER
```

