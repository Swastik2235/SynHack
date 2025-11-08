import crypto from 'crypto';

/**
 * Generate secure encryption keys for the application
 */
const generateKeys = () => {
  console.log('='.repeat(60));
  console.log('VNIT Hostel Grievance System - Security Key Generator');
  console.log('='.repeat(60));
  console.log();
  
  // Generate encryption key (32 bytes = 64 hex characters)
  const encryptionKey = crypto.randomBytes(32).toString('hex');
  console.log('ENCRYPTION_KEY (Add to .env file):');
  console.log(encryptionKey);
  console.log();
  
  // Generate JWT secret
  const jwtSecret = crypto.randomBytes(64).toString('hex');
  console.log('JWT_SECRET (Add to .env file):');
  console.log(jwtSecret);
  console.log();
  
  // Generate JWT refresh secret
  const jwtRefreshSecret = crypto.randomBytes(64).toString('hex');
  console.log('JWT_REFRESH_SECRET (Add to .env file):');
  console.log(jwtRefreshSecret);
  console.log();
  
  console.log('='.repeat(60));
  console.log('IMPORTANT: Keep these keys secure and never commit them to git!');
  console.log('='.repeat(60));
  console.log();
  
  // Generate sample .env content
  console.log('Sample .env configuration:');
  console.log('---');
  console.log(`ENCRYPTION_KEY=${encryptionKey}`);
  console.log(`JWT_SECRET=${jwtSecret}`);
  console.log(`JWT_REFRESH_SECRET=${jwtRefreshSecret}`);
  console.log('---');
};

generateKeys();
