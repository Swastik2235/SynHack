import sequelize from '../config/database.js';
import '../models/index.js'; // Import to ensure associations are set up
import User from '../models/User.js';
import Complaint from '../models/Complaint.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import NotificationPreference from '../models/NotificationPreference.js';
import bcrypt from 'bcryptjs';

async function initializeDemoDatabase() {
  try {
    console.log('🔄 Initializing SQLite database for demo...');

    // Sync all models (creates tables)
    await sequelize.sync({ force: true });
    console.log('✅ Database tables created');

    // Create demo users
    const hashedPassword = await bcrypt.hash('password123', 10);

    const resident = await User.create({
      studentId: 'BT21CSE001',
      name: 'Raj Kumar',
      email: 'resident@vnit.ac.in',
      phone: '+919876543210',
      hostelBlock: 'A',
      roomNumber: '301',
      role: 'resident',
      passwordHash: hashedPassword,
      isActive: true,
    });

    const admin = await User.create({
      studentId: 'ADMIN001',
      name: 'Admin User',
      email: 'admin@vnit.ac.in',
      phone: '+919876543211',
      hostelBlock: 'Admin',
      roomNumber: 'N/A',
      role: 'admin',
      passwordHash: hashedPassword,
      isActive: true,
    });

    const worker = await User.create({
      studentId: 'WORKER001',
      name: 'Ramesh Sharma',
      email: 'worker@vnit.ac.in',
      phone: '+919876543212',
      hostelBlock: 'A',
      roomNumber: 'N/A',
      role: 'worker',
      passwordHash: hashedPassword,
      isActive: true,
    });

    console.log('✅ Demo users created:');
    console.log('   - Resident: resident@vnit.ac.in / password123');
    console.log('   - Admin: admin@vnit.ac.in / password123');
    console.log('   - Worker: worker@vnit.ac.in / password123');

    // Create a sample complaint
    const complaint = await Complaint.create({
      userId: resident.id,
      title: 'Broken AC in Room 301',
      description: 'The air conditioner in my room is not working properly. It makes loud noises and doesn\'t cool the room.',
      category: 'maintenance',
      priority: 'medium',
      status: 'pending',
      location: {
        block: 'A',
        floor: 3,
        room: '301',
        area: 'Bedroom',
      },
      attachments: [],
      isEmergency: false,
    });

    console.log('✅ Sample complaint created');

    // Create notification preferences for all notification types
    const notificationTypes = ['complaint_update', 'task_assigned', 'emergency_alert', 'system_announcement', 'proof_submitted', 'work_approved', 'work_rejected'] as const;
    
    for (const notificationType of notificationTypes) {
      await NotificationPreference.create({
        userId: resident.id,
        notificationType,
        channels: {
          push: true,
          email: true,
          sms: false,
        },
        isEnabled: true,
        emergencyOverride: true,
      });

      await NotificationPreference.create({
        userId: admin.id,
        notificationType,
        channels: {
          push: true,
          email: true,
          sms: true,
        },
        isEnabled: true,
        emergencyOverride: true,
      });

      await NotificationPreference.create({
        userId: worker.id,
        notificationType,
        channels: {
          push: true,
          email: true,
          sms: true,
        },
        isEnabled: true,
        emergencyOverride: true,
      });
    }

    console.log('✅ Notification preferences created');

    console.log('\n🎉 Demo database initialized successfully!');
    console.log('\n📝 You can now login with:');
    console.log('   URL: http://localhost:3000');
    console.log('   Resident: resident@vnit.ac.in / password123');
    console.log('   Admin: admin@vnit.ac.in / password123');
    console.log('   Worker: worker@vnit.ac.in / password123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error initializing database:', error);
    process.exit(1);
  }
}

initializeDemoDatabase();
