import Database from 'better-sqlite3';

const db = new Database('./database.sqlite', { readonly: true });

console.log('=== Checking Users in Database ===\n');

const users = db.prepare('SELECT student_id, name, email, role FROM users').all();

if (users.length === 0) {
  console.log('❌ No users found in database!');
} else {
  console.log(`✅ Found ${users.length} users:\n`);
  users.forEach(user => {
    console.log(`Student ID: ${user.student_id}`);
    console.log(`Name: ${user.name}`);
    console.log(`Email: ${user.email}`);
    console.log(`Role: ${user.role}`);
    console.log('---');
  });
}

db.close();
