module.exports = {
  apps: [
    {
      name: 'neth-radar',
      script: './src/index.js',
      watch: false,
      autorestart: true,
      max_memory_restart: '200M',
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};