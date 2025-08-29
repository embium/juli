import type { NextConfig } from 'next';
import path from 'path';
import dotenvSafe from 'dotenv-safe';

const { required: localEnv } = dotenvSafe.config({
  allowEmptyValues: false,
  path: path.resolve(__dirname, `../../.env`),
});

const nextConfig: NextConfig = {
  env: localEnv,
};

export default nextConfig;
