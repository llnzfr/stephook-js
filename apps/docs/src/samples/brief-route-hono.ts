import { brief } from '@stephook/sdk/server';
import { Hono } from 'hono';

const app = new Hono();

app.get('/steps/:slug', (c) => brief(c.req.raw, { siteKey: 'sk_live_abc123', prefix: '/steps' }));

export default app;
