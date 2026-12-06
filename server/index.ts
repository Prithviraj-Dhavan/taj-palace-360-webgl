import dotenv from 'dotenv';
import path from 'node:path';
import { createApp } from './app';

dotenv.config({ path: path.resolve(import.meta.dirname, '..', '.env') });

const port = Number(process.env.PORT || 3001);
const app = createApp();

app.listen(port, () => {
  console.log(`Taj Palace Concierge API listening on http://localhost:${port}`);
});
