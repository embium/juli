import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

import * as dotenv from 'dotenv';
import path from 'path';

// Define the custom path to your .env file
const customEnvPath = path.resolve(__dirname, '../../.env');

dotenv.config({ path: customEnvPath });

export const env = createEnv({
  server: {
    DATABASE_URL: z.string().min(1),
    OPENROUTER_API_KEY: z.string().min(1),
  },
  client: {
    NEXT_PUBLIC_API_BASE: z.string().min(1),
  },
  runtimeEnv: {
    DATABASE_URL: process.env.DATABASE_URL,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    NEXT_PUBLIC_API_BASE: process.env.NEXT_PUBLIC_API_BASE,
  },
});
