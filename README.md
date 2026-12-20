# Japanlearn｜30 天，每天 15 分鐘，開口說日文

手機優先的日文口說練習網站：每天 3 句實戰句、單字、跟讀錄音、盲測與間隔複習。

- **網站**：https://jonwenjen.github.io/Japanlearn/
- **目標**：30 天旅遊求生口說（A1 前段）
- **內容**：[`content/days/`](content/days/)，每天一個 YAML 檔
- **規格書**：[`docs/spec.md`](docs/spec.md)（v1＋v2 合併版）
- **修改內容（不用寫程式）**：[`docs/daifuku-guide.md`](docs/daifuku-guide.md)，網站 `/admin`
- **日文修正紀錄**：[`docs/content-fixes.md`](docs/content-fixes.md)

## 每天怎麼用

1. 打開網站，按「開始 Day N」。
2. 單字 → 跟讀（慢速聽、原速聽、錄音、聽自己的錄音）→ 盲測（看中文說日文）。
3. 按「完成今天」，句子會依記憶程度在之後幾天回來複習。

建議用 Chrome 或 Safari，第一次錄音時允許麥克風。

## 檔案結構

```text
index.html              網站入口
assets/app.js           網站程式（不需要編譯）
assets/style.css        樣式
content/site.yml        網站名稱、目標、每週名稱、慢速倍率
content/days/day-XX.yml 每天的單字與句子
admin/                  內容編輯器（Sveltia CMS）
scripts/validate_content.py  內容格式檢查
docs/                   規格書、編輯指南、修正紀錄、舊版 README
```

## 本機預覽

```bash
python3 -m http.server 8000
# 打開 http://localhost:8000
```
