# 李捷物理題庫

純靜態網站，不需要安裝或編譯，整個資料夾放上 GitHub Pages 即可使用。

- `index.html`、`app.js`：畫面與作答流程
- `engine.js`：亂數出題、選項洗牌
- `figures.js`：題目插圖（SVG）
- `bank/`：題庫，一章一至兩個檔案（`ch03-newton-2.js` 為多選、填充、受力圖、排序、選圖、找錯誤、實驗與題組）
- `test.js`：驗算，執行 `node test.js`（每種題型產生 2000 次）；`node export.js`：匯出審題稿（.md）

重力加速度一律取 10 m/s²。

審題模式：在網址最後加上 `#review`，首頁最下方會出現入口。
