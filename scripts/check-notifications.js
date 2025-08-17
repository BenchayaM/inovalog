const mysql = require('mysql2/promise');

async function checkNotifications() {
  console.log('🔍 Verificando notificações no banco de dados...\n');

  try {
    // Configuração da conexão
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'inovalog_db'
    });

    // Verificar todas as notificações
    console.log('1. Todas as notificações:');
    const [notifications] = await connection.execute(
      'SELECT * FROM notifications ORDER BY created_at DESC LIMIT 10'
    );
    console.log('📋 Notificações encontradas:', notifications.length);
    notifications.forEach((n, i) => {
      console.log(`   ${i + 1}. ID: ${n.id}, User: ${n.user_id}, Type: ${n.type}, Message: ${n.message.substring(0, 50)}...`);
    });

    // Verificar notificações do admin (user_id = 1)
    console.log('\n2. Notificações do admin (user_id = 1):');
    const [adminNotifications] = await connection.execute(
      'SELECT * FROM notifications WHERE user_id = 1 ORDER BY created_at DESC'
    );
    console.log('👨‍💼 Notificações do admin:', adminNotifications.length);
    adminNotifications.forEach((n, i) => {
      console.log(`   ${i + 1}. ID: ${n.id}, Type: ${n.type}, Message: ${n.message.substring(0, 50)}...`);
    });

    // Verificar notificações do cliente (user_id = 17)
    console.log('\n3. Notificações do cliente (user_id = 17):');
    const [clientNotifications] = await connection.execute(
      'SELECT * FROM notifications WHERE user_id = 17 ORDER BY created_at DESC'
    );
    console.log('👤 Notificações do cliente:', clientNotifications.length);
    clientNotifications.forEach((n, i) => {
      console.log(`   ${i + 1}. ID: ${n.id}, Type: ${n.type}, Message: ${n.message.substring(0, 50)}...`);
    });

    // Verificar notificações não lidas
    console.log('\n4. Notificações não lidas:');
    const [unreadNotifications] = await connection.execute(
      'SELECT * FROM notifications WHERE `read` = 0 ORDER BY created_at DESC'
    );
    console.log('🔴 Notificações não lidas:', unreadNotifications.length);
    unreadNotifications.forEach((n, i) => {
      console.log(`   ${i + 1}. ID: ${n.id}, User: ${n.user_id}, Type: ${n.type}, Message: ${n.message.substring(0, 50)}...`);
    });

    await connection.end();
    console.log('\n✅ Verificação concluída!');

  } catch (error) {
    console.error('❌ Erro ao verificar notificações:', error);
  }
}

checkNotifications(); 