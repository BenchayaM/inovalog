module.exports = {
  apps: [{
    name: 'inova-log',
    script: 'npm',
    args: 'start',
    cwd: '/home/inovalog/public_html',
    env: {
      NODE_ENV: 'production',
      PORT: 3000,
      DB_HOST: 'localhost',
      DB_USER: 'inovalog_user',
      DB_PASSWORD: 'sua_senha_mysql',
      DB_NAME: 'inovalog_db',
      DB_PORT: 3306,
      NEXTAUTH_URL: 'https://inova-log.com',
      NEXTAUTH_SECRET: 'seu_secret_muito_seguro_aqui'
    },
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
}
