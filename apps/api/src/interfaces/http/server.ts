import { env } from '../../config/env';
import { createApp } from './app';

const app = createApp();

app.listen(env.PORT, '0.0.0.0', () => {
  console.log(`🕊️  Blume v2.0 API + Web corriendo en http://0.0.0.0:${env.PORT} (${env.NODE_ENV})`);
});
