# 大福的內容編輯指南

不用寫程式，用網頁表單就能修改課程內容。

## 第一次設定（只做一次）

1. **Robin**：到 GitHub 的 Japanlearn → Settings → Collaborators，邀請大福的 GitHub 帳號（大福要先註冊 GitHub）。
2. **大福**：接受邀請。
3. **大福**：建立一把 GitHub 權杖（token），讓編輯器可以代你存檔：
   - GitHub 右上角頭像 → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token。
   - Repository access 選 **Only select repositories → jonwenjen/Japanlearn**。
   - Permissions → Repository permissions → **Contents：Read and write**。
   - 產生後複製下來，自己保存好，不要傳給別人。

## 每次修改

1. 打開網站的 `/admin`（例如 `https://jonwenjen.github.io/Japanlearn/admin/`）。
2. 按「**Sign In Using Access Token**」，貼上權杖登入。（不要按「Sign In with GitHub」，那個需要另外架設登入伺服器，在這裡不能用。）
3. 點「每日課程」，選要改的那一天。
4. 在表單裡修改句子、中文、單字或筆記，按「Save」（存檔）。
5. 約 1–3 分鐘後，網站就會更新。

## 欄位說明

| 欄位 | 說明 |
|---|---|
| 日文句子 | 畫面上顯示和朗讀的日文 |
| 平假名讀音 | 只寫平假名，不要標點和空白。例：`きってをいちまいください` |
| 中文意思 | 盲測時顯示的中文 |
| 口語版 | 選填。朋友之間的說法，例：`待ってる` |
| 使用場合 | 綠：對陌生人、店員都可以；黃：看場合；紅：只對朋友 |
| 筆記 | 選填。發音或用法提醒 |
| 其他可接受的讀音 | 選填。語音辨識時也算對的讀法，例：七時 可加 `まいにちななじにおきます` |

## 改錯了怎麼辦

GitHub 會保留每一次修改。到 Japanlearn 的 Commits 頁面可以看到誰改了什麼，Robin 可以把任何一次修改還原。

## 也可以直接改檔案

會用 GitHub 的話，也可以直接在 GitHub 網頁上打開 `content/days/day-01.yml` 這類檔案，按鉛筆圖示修改。
