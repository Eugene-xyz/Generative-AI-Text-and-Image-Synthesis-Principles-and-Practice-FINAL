// 這裡只放可公開的後端網址，絕不可放 API key。
// Render 部署完成後填入 HTTPS 網址；本機與 Render 自己的網頁仍使用同源 API。
(() => {
  const pagesBackend = '';
  window.VOLLEYBOARD_API_BASE = location.hostname === 'eugene-xyz.github.io' ? pagesBackend : '';
})();

