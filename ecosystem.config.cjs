// pm2 config for self-hosting (e.g. EC2): `pm2 start ecosystem.config.cjs`
// Next.js loads .env from this directory itself, so no env vars are set here.
module.exports = {
  apps: [
    {
      name: "finqon",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
