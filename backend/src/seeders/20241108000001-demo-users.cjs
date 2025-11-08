'use strict';

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

module.exports = {
  async up(queryInterface, Sequelize) {
    const saltRounds = 10;
    const defaultPassword = await bcrypt.hash('password123', saltRounds);
    
    const users = [
      {
        id: uuidv4(),
        student_id: 'ADMIN001',
        name: 'System Administrator',
        email: 'admin@vnit.ac.in',
        phone: '+919876543210',
        hostel_block: 'Admin',
        room_number: 'N/A',
        role: 'admin',
        password_hash: defaultPassword,
        is_active: true,
        failed_login_attempts: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: uuidv4(),
        student_id: 'WORKER001',
        name: 'Maintenance Worker 1',
        email: 'worker1@vnit.ac.in',
        phone: '+919876543211',
        hostel_block: 'All',
        room_number: 'N/A',
        role: 'worker',
        password_hash: defaultPassword,
        is_active: true,
        failed_login_attempts: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: uuidv4(),
        student_id: 'WORKER002',
        name: 'Electrical Worker',
        email: 'worker2@vnit.ac.in',
        phone: '+919876543212',
        hostel_block: 'All',
        room_number: 'N/A',
        role: 'worker',
        password_hash: defaultPassword,
        is_active: true,
        failed_login_attempts: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: uuidv4(),
        student_id: '2021BCS001',
        name: 'John Doe',
        email: 'john.doe@students.vnit.ac.in',
        phone: '+919876543213',
        hostel_block: 'A',
        room_number: '101',
        role: 'resident',
        password_hash: defaultPassword,
        is_active: true,
        failed_login_attempts: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: uuidv4(),
        student_id: '2021BCS002',
        name: 'Jane Smith',
        email: 'jane.smith@students.vnit.ac.in',
        phone: '+919876543214',
        hostel_block: 'B',
        room_number: '205',
        role: 'resident',
        password_hash: defaultPassword,
        is_active: true,
        failed_login_attempts: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: uuidv4(),
        student_id: '2021BCS003',
        name: 'Mike Johnson',
        email: 'mike.johnson@students.vnit.ac.in',
        phone: '+919876543215',
        hostel_block: 'C',
        room_number: '310',
        role: 'resident',
        password_hash: defaultPassword,
        is_active: true,
        failed_login_attempts: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ];

    await queryInterface.bulkInsert('users', users, {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('users', null, {});
  },
};