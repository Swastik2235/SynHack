'use strict';

const { v4: uuidv4 } = require('uuid');

module.exports = {
  async up(queryInterface, Sequelize) {
    // First, get some user IDs from the users table
    const users = await queryInterface.sequelize.query(
      'SELECT id, role FROM users WHERE role = \'resident\' LIMIT 3',
      { type: Sequelize.QueryTypes.SELECT }
    );

    const workers = await queryInterface.sequelize.query(
      'SELECT id FROM users WHERE role = \'worker\' LIMIT 2',
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (users.length === 0) {
      console.log('No resident users found, skipping complaint seeding');
      return;
    }

    const complaints = [
      {
        id: uuidv4(),
        user_id: users[0].id,
        title: 'Broken Light in Room 101',
        description: 'The ceiling light in my room is not working. It was flickering yesterday and now it\'s completely dead. Need urgent repair as I have exams coming up.',
        category: 'electrical',
        priority: 'high',
        status: 'pending',
        location: JSON.stringify({
          block: 'A',
          floor: 1,
          room: '101',
        }),
        attachments: '[]',
        assigned_to: null,
        proof_of_work: null,
        is_emergency: false,
        voice_transcript: null,
        emergency_keywords: null,
        estimated_resolution_time: 4,
        actual_resolution_time: null,
        resolved_at: null,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: uuidv4(),
        user_id: users[1] ? users[1].id : users[0].id,
        title: 'Water Leakage in Bathroom',
        description: 'There is continuous water leakage from the bathroom tap. The water is not stopping even when the tap is closed tightly. This is wasting a lot of water.',
        category: 'plumbing',
        priority: 'medium',
        status: workers.length > 0 ? 'assigned' : 'pending',
        location: JSON.stringify({
          block: 'B',
          floor: 2,
          room: '205',
          area: 'bathroom',
        }),
        attachments: '[]',
        assigned_to: workers.length > 0 ? workers[0].id : null,
        proof_of_work: null,
        is_emergency: false,
        voice_transcript: null,
        emergency_keywords: null,
        estimated_resolution_time: 2,
        actual_resolution_time: null,
        resolved_at: null,
        created_at: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        updated_at: new Date(),
      },
      {
        id: uuidv4(),
        user_id: users[2] ? users[2].id : users[0].id,
        title: 'Emergency: Short Circuit in Room',
        description: 'There was a spark from the electrical socket and now there\'s a burning smell. I have switched off the main power to the room. This needs immediate attention.',
        category: 'emergency',
        priority: 'critical',
        status: workers.length > 1 ? 'in_progress' : 'assigned',
        location: JSON.stringify({
          block: 'C',
          floor: 3,
          room: '310',
        }),
        attachments: '[]',
        assigned_to: workers.length > 1 ? workers[1].id : (workers.length > 0 ? workers[0].id : null),
        proof_of_work: null,
        is_emergency: true,
        voice_transcript: null,
        emergency_keywords: JSON.stringify(['short circuit', 'spark', 'burning smell']),
        estimated_resolution_time: 1,
        actual_resolution_time: null,
        resolved_at: null,
        created_at: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        updated_at: new Date(),
      },
      {
        id: uuidv4(),
        user_id: users[0].id,
        title: 'Room Cleaning Required',
        description: 'My room needs thorough cleaning. The floor hasn\'t been mopped in a week and there\'s dust accumulation on furniture.',
        category: 'cleaning',
        priority: 'low',
        status: 'completed',
        location: JSON.stringify({
          block: 'A',
          floor: 1,
          room: '101',
        }),
        attachments: '[]',
        assigned_to: workers.length > 0 ? workers[0].id : null,
        proof_of_work: workers.length > 0 ? JSON.stringify({
          images: ['cleaning_before.jpg', 'cleaning_after.jpg'],
          description: 'Room cleaned thoroughly including floor mopping and dusting',
          submittedAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
        }) : null,
        is_emergency: false,
        voice_transcript: null,
        emergency_keywords: null,
        estimated_resolution_time: 1,
        actual_resolution_time: 1,
        resolved_at: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
        created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        updated_at: new Date(Date.now() - 6 * 60 * 60 * 1000),
      },
    ];

    await queryInterface.bulkInsert('complaints', complaints, {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('complaints', null, {});
  },
};