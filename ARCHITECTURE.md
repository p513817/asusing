# ASUSING 歌唱社系統架構

更新日期 2026-12-28 · 年度排課版本 · 專案根目錄下的 `react/` 是唯一維護版本。除特別註明外，下列程式路徑皆相對於 `react/`。

## 1. 快速判斷目前狀態

課程與活動沿用既有陣列儲存格式。`providers/contract.ts` 以具名元組標示欄位位置，舊版課綱欄位保留以相容既有資料，題目及活動排程由 `courseService`、`activityService` 讀取，排程保留原活動索引。

一般展示版載入時保留 localStorage 原始字串，寫入或重設前比對快照。跨分頁變更會通知使用者，空白登入頁會重新載入。登入、登出不寫回整份資料。`mockProvider` 的 `recordLogin` 和 `loginStats` 使用獨立的 `:logins` 鍵，儲存各學員最近成功登入的時間戳與台北日期的登入次數。每次登入清理七天範圍外的每日統計，重設示範時一併清除。登入統計寫入失敗不影響登入。舊分頁需重新整理後再編輯。比對與寫入並非原子操作，無法保證同時寫入的交易隔離。體驗模式只使用分頁記憶體。

`scripts/version.mjs` 在建置時彙整不高於套件版本的發行檔，僅打包網站用的摘要與分眾清單。首版日期及功能補錄在 `releases/v0.0.1.web.md`。登入頁顯示摘要，登入後由 `presenter.js` 依身分提供資料給 `VersionPage.tsx`。頁面使用 `#versions` 與瀏覽器歷史紀錄，原本的工作區保留在背景並停用互動，返回時還原。

已讀狀態由 `mockProvider` 透過 `seenVersion` 和 `markVersionSeen` 讀寫。一般展示版在 localStorage 的 `:version:帳號` 獨立鍵保存上次看過的版本標籤，不改動社團資料快照。寫入失敗時改用分頁記憶體。登入頁和管理員的學員預覽不寫入已讀紀錄。體驗模式沿用分頁記憶體。

請假沿用 `db.leave[帳號:課程索引]`，前三欄為申請人、課程索引和原因。選定學員或輸入姓名唯一符合可選學員時，第四欄為 `{substitute: 帳號}`；其他手填姓名使用 `{name: 姓名}`。當人選不在這堂課的適用群組且有填聯絡方式時，同一物件加上 `contact`。沒有代上人選時只存前三欄。忽略舊第四欄的純文字。管理員確認使用 `db.review`，撤回紀錄保留於 `db.leaveLog`。舊版附有邀請資料的申請載入時移至 `db.legacyLeaves`，不計入請假或影響課表。

未送出的請假原因、代上人選和聯絡方式由 `course.js` 的 `leaveDrafts` 依帳號與課程索引暫存於分頁記憶體。更換或清除人選時一併清除聯絡方式。原因與人選都清空或送出成功時移除該筆。登出、重新登入、結束學員預覽或重新整理時清除全部。免登入體驗切換身分時保留各自的草稿。

課程詳情、行事曆和課程管理共用 `leave.js` 的 `classRoster`，依目前啟用班級名單及該堂有效申請顯示請假狀態。管理員的課程名單附代上姓名，另標記不在現有名單的請假者。學員及學員預覽只收到同班請假狀態。管理員確認不影響請假計算。代上人選只供紀錄，沒有邀請、點名或跨班授權。Mock 的可見性僅限介面，正式服務需分開提供同班請假狀態及私人申請內容。

管理端每次渲染使用 `pendingLeaves()` 計算待確認筆數，供總覽、導覽與進入管理員身分時的一次性提示共用。確認或撤回後依有效紀錄更新。提醒只讀取目前 Mock 資料，不會發送系統推播或跨裝置通知。

| 項目 | 已實作 | 規劃中 |
| --- | --- | --- |
| 介面 | React 19、TypeScript、既有 JavaScript、GSAP 3 | 逐步移除畫面直接修改資料的操作 |
| 登入 | Mock 帳密、學員與管理員角色 | Firebase Authentication、Google 登入、社員白名單 |
| 資料 | 記憶體狀態、localStorage、sessionStorage | Cloud Firestore、Security Rules、多人同步 |
| 教材 | 課程可附多組資源名稱與網址 | YouTube 影片、Google Drive 教材連結 |
| 發布 | 展示站可手動發布或由 GitHub Actions 驗證後發布至 Firebase Hosting 專案 `asusing-9af9d` 的 `asusing-demo` 站點 | 正式站部署 |

目前沒有 Firebase SDK、正式後端或已啟用的 Firebase 模式。選擇 Firebase 的主要考量是社團可能長期低流量，希望降低閒置維運負擔。免費額度與計費條件需在實際上線前重新核對。

展示版 `scripts/demo.mjs` 以 esbuild 並行處理 React、手寫腳本與樣式。`club.js` 保留全域函式名稱，供 HTML 事件與測試呼叫。體驗中心開啟時才掛載選單，關閉後釋放。排程提示只在相關欄位異動或明確要求重新整理時重算，送出前再次檢查。

`.github/workflows/verify.yml` 在推送與合併請求時執行 `npm test` 和兩種建置。手動觸發及發版時會額外執行行事曆互動、Chromium 和 WebKit 測試。完成 [OIDC 授權](react/README.md#github-actions-展示站授權) 後，原儲存庫的 master 推送在版本高於最新標籤或首次發行時，依序建立附註標籤、部署同一次建置的 `dist-demo/`、比對線上檔案並發布 GitHub Release。重跑同一提交會沿用標籤。日常同版本提交不部署。`scripts/version.mjs` 從 `package.json` 讀取版本，將版本與 GitHub SHA 寫入 HTML 並加入展示版腳本網址。展示版從與標籤同名的 Markdown 檔讀取本版重點。一般版和 `vX.Y.Z-beta.N` 共用同一個公開展示站，依版本順序發布。Beta 的 GitHub Release 會標為預發行版。詳見 [版本與發行指南](RELEASING.md)。正式站尚未啟用，未來須另設專案、身分與部署工作，僅發布 `dist/`。

正式建置由 `scripts/build.mjs` 呼叫 `scripts/production.mjs`，只將 `src/ready.html` 與 `src/shell.html` 的品牌插畫組合為靜態頁。正式頁不啟動 JavaScript、Mock、登入或瀏覽器儲存。下列應用程式流程只適用於開發與展示版。

## 2. 現行資料流

```mermaid
flowchart TD
  Seed["seed.js 載入示範資料與既有紀錄"] --> State["記憶體中的 db"]
  State --> Presenter["presenter.js 建立畫面模型"]
  Presenter --> UI["React 學員介面與既有後台"]
  UI --> Actions["登入、課程、活動與表單操作"]
  Actions --> Services["services/index.ts"]
  Actions --> State
  Services --> Mock["mockProvider.ts"]
  Mock --> Local["localStorage 保存示範狀態"]
  Mock --> Tab["sessionStorage 保存編輯草稿"]
```

| 要處理的任務 | 優先閱讀 |
| --- | --- |
| 啟動、資料遷移、登入狀態 | `src/seed.js`、`src/boot.js`、`src/session.js` |
| 管理總覽 | `src/admin/overview.js` 整合課表、班級、師資、排程衝突與參與紀錄，`src/TermDashboard.tsx` 呈現圖表和清單入口。`src/seed.js` 為舊快照補上 `termRange`（含首尾日期），與 `term` 一起透過既有狀態儲存。切換日期只影響統計，不重建資料。 |
| 管理清單 | `src/AdminDataTable.tsx`、`src/styles/admin-grid.css`、`src/admin/overview.js`。TanStack Table v9 負責篩選、排序、欄位、分頁與勾選。七個管理頁共用表格及手機精簡清單，海報卡片保留於學員端。學員管理保留最近登入欄位。關聯選擇彈窗保留輕量表格。 |
| 畫面與導覽 | `src/index.tsx`、`src/Member.tsx`、`src/Views.tsx`、`src/model.ts`、`src/presenter.js` |
| 權限與儲存 | `src/providers/contract.ts`、`src/providers/mockProvider.ts`、`src/services/index.ts` |
| 登入、課程與活動邏輯 | `src/services/authService.ts`、`courseService.ts`、`activityService.ts` |
| 課程、請假、分組 | `src/ClassRoster.tsx`、`src/LeavePicker.tsx`、`src/course.js`、`src/leave.js`、`src/calendar.js`、`src/groups.js`、`src/admin/overview.js` |
| 課程 Excel | `src/CourseFiles.tsx`、`src/courseWorkbook.ts`、`src/admin/courseFiles.js`、[匯入與匯出規格](react/COURSE_IMPORT_SPEC.md) |
| 報名、問卷、投票 | `src/events.js`、`src/questionnaire.js`、`src/polls.js`、`src/admin/` |
| 共用視窗 | `src/Dialog.tsx` 提供 React 置中視窗，`src/styles/dialog.css` 統一快捷選單的樣式和動效。浮動按鈕使用原生 Popover，單列操作由 `src/ResponsivePopover.tsx` 使用 Radix Popover 定位。React 與 `src/motion.js` 的原生視窗共用 `src/dialogMotion.ts` 的 GSAP 動畫和減少動態效果設定。 |
| 動效與樣式 | `src/motion.js`、`src/month-motion.js`、`src/login-notes.js`、`src/styles/` |
| 建置與示範資料 | `scripts/demo.mjs`、`scripts/services.mjs`、`data/demo.json`、`data/settings.json` |

### 模組邊界

- `src/index.tsx` 掛載 React，透過 `window.studio.paint` 接收畫面模型。後台的頁面標題和新增選單由 `src/presenter.js` 透過 `Screen.header` 傳給 `src/AdminPage.tsx`，編輯時採用目前編輯器的標題。後台內容仍會插入 HTML 字串。保留插畫模板、事件函式與腳本順序，動態文字須適當轉義。
- `ClubServices.create(provider)` 組合登入、課程、活動、狀態與草稿服務。登入與儲存委派給 provider。課程篩選和活動排序仍在本機執行。
- `ClubProvider` 目前是同步介面，包含 `signIn`、`reservedUser`、`load`、`save`、`reset` 和 `drafts`。多個管理表單仍先修改 `db`，再保存整份狀態。
- 展示版使用 `asusing_public_demo_v1`。本機原始示範資料和鍵值可能不同，以所在版本的 `seed.js` 為準。重新載入要再次登入，資料不會跨裝置同步。草稿只保留在目前分頁的工作階段。
- 展示帳號與前端角色檢查無法保護真實資料。切勿將正式憑證或社員名單打包進前端。

Mock 報名與活動共用活動陣列索引。活動只追加或標記刪除，不重排。內建歌單已移除，舊瀏覽器資料中殘留的 `songs` 欄位不再使用；需要收集歌曲時，改用連結到活動的獨立表單。一般示範資料的 `eventSeed` 升為 2，舊資料只在尾端補入缺少的兩場活動。舊預覽網址參數 `?demo=multi-day` 仍使用獨立的 `asusing_public_demo_v1_multi_day` 資料鍵。

Mock 公告的第六欄儲存選填連結，格式為 `course:索引`、`event:索引`、`poll:索引`、`class` 或空字串。索引指向原始陣列，顯示和開啟時都檢查可見性。舊版僅為日期、分類、標題和內容均符合的示範公告補入連結。

共用排課介面位於 `src/SchedulePanel.tsx`。後台經 `src/schedule.js` 掛載，切入子編輯頁時保留父表單的 React root。老師名單為 `db.teachers`，必要欄位為 id、name、specialty、active，選填 biography、experience 及預留的 avatarPath。老師名單與編輯沿用 `src/admin/overview.js` 的管理表格及 `src/groups.js` 的共用編輯頁。師資介紹共用 `src/Teachers.tsx`，只有管理員名單會傳入近期排程。老師不需要帳號，停用仍可解析既有指派。舊課程首次載入時按原姓名建立名單，已存在的空陣列表示未指定老師。

課程沿用 `details[i]` 的 practice 和 place，包含 from、to、teacherIds、tentative 和 sections（依序排列的標題、內容字串對）。空字串地點表示待定，只有舊資料缺少地點欄位時才沿用群組預設。舊課程缺時間時採台北 19:00–21:00。活動保留原有索引，在 `events[i][12]` 存 teacherIds。草稿 v3 另存 teacherIds、practice、tentative 與 sections，還原舊草稿時移除週數並轉換老師欄位，無法對應的姓名會提醒重新指定。

`src/services/scheduleConflictService.ts` 比對當日有效課程和活動，略過自身、獨立表單、取消及已刪除項目。時間區間含開始、不含結束。班級含全社、地點、任一老師重疊或同名同時段都會警告。恢復多堂課時也比對批次內部。現行人工確認只作用於當次操作，沒有對外通知或跨裝置鎖定。

展示版課程管理使用 `read-excel-file` 和 `write-excel-file` 的瀏覽器版本處理 Excel。讀取「課程」與選填的「課程資源」。工作表改名時依欄名辨識，若有多張資源表或缺少必要的資源欄位，暫停匯入並提示修正。其他未辨識的工作表會列在預覽中。課程編號只在檔案內配對，一堂可對應多列，驗證後隨課程一次寫入既有的 `details[i].links`。舊版課綱欄仍可讀取，保留在課程元組原位置。解析時保留群組欄是否存在，只有缺少整欄才預設全社。預覽時依姓名對應老師，未知姓名由管理員指定既有老師、新增或略過。每次調整群組或老師都從原始列重新比對重複課程與排程衝突。送出前再次核對管理員身分與預覽時的資料快照。新課程只追加，和新老師組合為一份狀態，透過既有 `services.state.save` 一次儲存，成功才更新記憶體。檔案不會上傳，原儲存鍵、資料格式與正式頁不變。匯出包含有效排課欄位與對應資源，每次重新產生檔案內編號，可依單堂課程、勾選項目或跨頁篩選結果下載。

## 3. Firebase 目標架構（尚未實作）

### 體驗站與正式站的整合邊界

目前 `npm run build:demo` 產出的展示站支援兩條路徑。帳密登入沿用上節的瀏覽器儲存。免登入體驗 `?demo=play` 在載入時選用 `createPlayProvider()`，用分頁記憶體中的 Map 供 Mock 存取資料與草稿。只有這個展示站會執行 `boot.js` 的免登入初始化。一般管理員的「學員視角」仍是返回時復原的預覽。體驗站切換角色則共用這次的資料，方便驗證雙向流程。

| 維護位置 | 責任與驗收 |
| --- | --- |
| `react/scripts/annual.mjs` | 年度情境的展示課程與可公開師資摘要由建置腳本產生。只保留虛構學員，勿將內部 PDF、真實帳號或私人照片打包。 |
| `react/src/seed.js` | 管理情境、虛構姓名、範例紀錄和 `clubNow()`。新增情境時核對 `data/demo.json` 的日期與群組。業務期限使用情境時鐘，動畫與效能計時使用實際時間。 |
| `react/src/presenter.js`、`react/src/model.ts` | 組裝可選身分及回呼。切換時讀取目前啟用名單。保留未分班體驗者 `#guest`，只套用全社可見範圍。 |
| `react/src/PlayControls.tsx` | React 負責原生對話框、選項、確認與焦點。情境切換重新載入，身分切換留在同一份記憶體。 |
| `react/tests/browser-smoke.mjs`、`react/tests/production.mjs` | 回歸測試涵蓋請假往返、情境、儲存隔離及正式建置隔離。 |

後續接入 Firebase 時，保留獨立展示站與建置目標。可將 `dist-demo/` 發布至獨立靜態站點，履歷連結指向該站的 `/?demo=play`。體驗站只載入展示資料與 Mock，避免初始化正式 Auth、Firestore、分析追蹤或寄信服務。若需測試多人同步，另用 Emulator Suite 或獨立測試專案。

正式站以獨立入口初始化 Firebase，由後端驗證角色與資料範圍。正式程式包應排除展示帳密、情境、角色切換與免登入啟動碼。新增正式登入後，擴充正式版測試，直接帶入 `?demo=play` 驗證訪客仍需登入。在展示站攔截網路請求，驗證寫入流程沒有連到正式服務。

### 正式站服務規劃

```mermaid
flowchart TD
  UI["React 與 GSAP"] --> Services["非同步服務層"]
  Services --> Local["Mock 開發與測試"]
  Services --> Firebase["Firebase Provider"]
  Firebase --> Auth["Google 登入"]
  Firebase --> Rules["Firestore Security Rules"]
  Auth --> Rules
  Rules --> DB["Cloud Firestore"]
```

正式版建議以 Firebase UID 識別社員，先驗證 Google 身分，再核對已授權的社員資格、停用狀態、角色與群組。尚未加入社團的人只能看到申請或聯絡提示。首位管理員由可信任的管理流程建立，使用者不得自行授予角色。

### 建議資料模型

以下為設計草案，現行資料仍在瀏覽器。將陣列索引轉成穩定文件 ID，保留課程、投票、報名與回覆間的關聯。

| 建議集合或文件路徑 | 資料與寫入原則 |
| --- | --- |
| `teachers/{teacherId}` | 管理員維護姓名、專長與啟用狀態。課程與活動共用 teacherIds，學員僅取得可見項目的講師顯示資料 |
| `members/{uid}`、`groups/{groupId}` | 社員狀態、角色及分組由管理端維護，學員僅讀授權資訊 |
| `courses/{courseId}`、`announcements/{id}` | 課程、教材與公告依群組授權，管理員維護 |
| `courses/{courseId}/leaves/{uid}` | 本人申請與撤回，僅管理員能確認，限制原因及聯絡方式的讀取 |
| `events/{eventId}`、`registrations/{uid}` 子集合 | 活動與報名分開保存，報名文件歸本人所有 |
| `polls/{pollId}/votes/{uid}` | 每人一份，檢查截止時間與選項數，限制讀取他人選票 |
| `forms/{formId}/responses/{uid}` | 依問卷設定限制提交及修改，管理員查詢結果 |

- Firestore 規則預設拒絕，依身分、群組、欄位及操作逐項開放。查詢也需符合規則。截止時間由可信任時間判斷，介面以台北時間顯示。
- 排程寫入建議由後端重新檢查當日課程與活動。以台北日期建立排程版本，改期時同時檢查新舊兩日。若確認後版本改變，回傳最新衝突再確認。強制發布記錄操作人、時間與涉及項目。
- 同時報名、重複送出與額度限制應以交易、原子寫入或可信任後端處理。統計資料與個別回覆分離。使用 UID 的回覆仍可追溯，隱藏姓名不等於匿名。
- 教材先用外部連結，另行設定 Drive 和影片的分享權限。暫不依賴 Firebase Storage。若需直接上傳，先評估計費與檔案存取規則。

### 排程、教材與圖片移植注意事項

- 用穩定文件 ID 取代陣列索引。教師文件不綁定 Auth。課程與活動只引用 teacherIds，空陣列代表不指定。停用保留歷史關聯。學員端依可見課表取得老師公開簡介，管理端才可查詢完整排程。
- 台北日期與時段須保留時區語義。暫定日期也參與衝突檢查。取消與刪除是獨立狀態。只知道月份的活動保留在公告，不能補成當月第一天。空白作業、地點及未指定老師不得在匯入時套用示範內容。
- 教材宜轉為有序的 `{title,body}` 物件陣列，不直接寫入 Mock 的巢狀陣列。保留段落順序，純文字呈現。草稿只存目前瀏覽器或體驗分頁，切換後端時不自動上傳。
- 目前以姓名首字作為頭像。未接 Storage、沒有選檔或預覽功能。規劃將 avatarPath 存成物件路徑，由服務層解析成可顯示的圖片。日後另行驗證讀寫規則、內容類型、檔案大小、替換失敗時的回復和費用。不要把 Base64 圖片寫入課程、草稿或學員資料。
- 驗收時保留 `tests/production.mjs` 的隔離測試，另用獨立測試專案驗證跨帳號可見性、同日並行排課和強制發布。不要把同步 Mock 的布林回傳值直接替換成 Promise。

## 4. 建議遷移順序

1. 新增非同步服務契約，讓 Mock 和 Firebase 共用操作語意。拆分請假、投票、表單等直接寫入 `db` 的流程，處理載入、重試與失敗還原。
2. 加入 `src/providers/firebaseProvider.ts` 和 Firebase 初始化模組。保留 Mock 模式，明確指定執行環境，正式版設定錯誤時停止登入，避免自動退回示範權限。
3. 建立登入、白名單與資料規則，使用 Emulator 驗證未登入、非社員、停用、跨組、本人和管理員。先通過拒絕存取案例，再導入任何真實資料。
4. 依序移轉課程與公告、活動與請假、投票與問卷。逐筆操作資料，避免將整份 `db` 上傳覆蓋其他人的變更。切換帳號時解除監聽並清除上一位使用者的畫面狀態。
5. 在獨立測試環境驗證多人並行、重新登入、手機與桌面流程。確認後再設定 Firebase Hosting 和 GitHub Actions。正式部署憑證只放在受管環境。

## 5. 建置與驗收

從儲存庫根目錄開始，使用 Node.js 22 以上版本。

```sh
cd react
npm ci
npm test
npm run build
npm run preview
```

- `npm test` 包含 TypeScript 檢查、服務測試、模擬畫面、請假投票與流程回歸。瀏覽器測試另依 [React README](react/README.md) 執行。
- 驗收重點為登入與登出、切換角色、分組可見性、換月、請假與撤回、報名填歌、投票、草稿還原及儲存失敗。保留富士山列車視覺，支援減少動態效果。
- 正式部署只發布 `react/dist/` 的 `index.html`。展示站另以 `npm run build:demo` 輸出 `react/dist-demo/`，包含 HTML 和兩個 JavaScript 檔。開發伺服器與測試在記憶體組裝展示版，不寫入正式目錄。
- 其他規格見 [功能規格](react/SPEC.md)。若文件與程式不一致，先核對所用分支、建置腳本與測試，再更新文件。

新投票使用獨立表單的單選及複選題。題目的 `max` 是選填的複選上限，`db.details[i].shareResults` 預設關閉。學員的統計視窗由 `questionnaire.js` 檢查填寫資格及開放條件後，僅傳入選擇題與彙總數據給 `FormResults.tsx`。Mock 仍將完整回覆存在瀏覽器，正式服務須於伺服器驗證權限及彙總。舊投票保留 `db.polls`、`db.votes` 與原始索引，僅在管理表格以負數區分。公告可連結 `form` 和既有的 `poll`。

管理端由 `src/admin/deletion.js` 合併內建關聯及雙向連結，依課程、活動、表單（含舊投票）順序計算可加選項目與影響。`DeletionDialog.tsx` 沿用原生對話框及 GSAP 動效，使用 Animate UI 的步驟切換與按壓回饋。確認時重新比對本機快照，在同一次 `runAdminEdit` 中更新刪除標記、表單回覆與失效連結。已刪除活動保留原群組限制，避免將保留的表單或舊投票意外開放給其他學員。

展示版將跨類型關聯存於 db.relations。每筆保存兩端的類型與既有陣列索引，雙向讀取。舊資料缺少欄位時視為空集合。活動原有的投票與表單連結依原欄位即時計算。舊版課程內建的問卷在載入時由 splitLessonSurveys 一次性轉成獨立表單：題目與回覆搬到新列，保存 db.surveySplit 標記避免重複轉換，並以 db.relations 連結回原課程。讀取時依目前角色及目標狀態篩選。
