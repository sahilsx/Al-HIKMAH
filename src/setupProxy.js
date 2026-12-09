const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
  const target = process.env.ACADEMY_API_URL || 'http://127.0.0.1:4173';
  app.use(
    '/api',
    createProxyMiddleware({
      target,
      changeOrigin: true,
      onProxyReq(proxyReq) {
        if (proxyReq.getHeader('origin')) {
          proxyReq.setHeader('origin', target);
        }
      },
    })
  );
};
