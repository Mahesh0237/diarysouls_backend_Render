const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');

const prisma = new PrismaClient();
const CSV_DIR = path.join(__dirname, '../dbbackup/updated_new_data');

// Helper to parse CSV files into arrays of objects
const parseCsv = (fileName) => {
  return new Promise((resolve, reject) => {
    const results = [];
    const filePath = path.join(CSV_DIR, fileName);
    if (!fs.existsSync(filePath)) {
      console.warn(`File not found: ${filePath}`);
      return resolve([]);
    }

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', (error) => reject(error));
  });
};

// --- Type casting helpers ---
const parseBigInt = (val) => val ? BigInt(val) : null;
const parseFloatSafe = (val) => val ? parseFloat(val) : null;
const parseBoolean = (val) => val === 't' || val === 'true' || val === '1';
const parseDate = (val) => val ? new Date(val) : null;
const parseString = (val) => (val && val.trim() !== '') ? val : null;
const parseIntSafe = (val) => val ? parseInt(val, 10) : null;

async function main() {
  console.log('Starting DB Seeding from CSV...');

  // 0. Countries
  console.log('Seeding countries...');
  const countriesPath = path.join(__dirname, '../dbbackup/countries.csv');
  const countriesData = await new Promise((resolve, reject) => {
    const results = [];
    if (!fs.existsSync(countriesPath)) {
      console.warn(`File not found: ${countriesPath}`);
      return resolve([]);
    }
    fs.createReadStream(countriesPath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', (error) => reject(error));
  });

  for (const row of countriesData) {
    await prisma.country.upsert({
      where: { id: parseBigInt(row.id) },
      update: {},
      create: {
        id: parseBigInt(row.id),
        name: parseString(row.name),
        iso3: parseString(row.iso3),
        iso2: parseString(row.iso2),
        phone_code: parseString(row.phone_code),
        currency: parseString(row.currency),
        currency_symbol: parseString(row.currency_symbol),
        latitude: parseFloatSafe(row.latitude),
        longitude: parseFloatSafe(row.longitude),
        flag: parseString(row.flag),
        timezone_name: parseString(row.timezone_name),
        timezone_utc: parseString(row.timezone_utc),
        created_at: parseDate(row.created_at) || new Date(),
        updated_at: parseDate(row.updated_at),
      }
    });
  }

  // 1. Roles
  console.log('Seeding roles...');
  const rolesData = await parseCsv('roles.csv');
  for (const row of rolesData) {
    await prisma.roles.upsert({
      where: { id: parseBigInt(row.id) },
      update: {},
      create: {
        id: parseBigInt(row.id),
        name: parseString(row.name),
        default_role: parseBoolean(row.default_role),
        status: row.status || 'Active',
        soft_delete: parseBoolean(row.soft_delete),
        createdAt: parseDate(row.createdat),
        updatedAt: parseDate(row.updatedat),
      }
    });
  }

  // Skipped role_permissions per user request

  // 2. Users (Using the newly updated users.csv!)
  console.log('Seeding users...');
  const usersData = await parseCsv('users.csv');
  for (const row of usersData) {
    await prisma.users.upsert({
      where: { id: parseBigInt(row.id) },
      update: {},
      create: {
        id: parseBigInt(row.id),
        user_type: row.user_type || 'user',
        uuid: parseString(row.uuid),
        name: parseString(row.name),
        email: parseString(row.email),
        profile_image: parseString(row.profile_image),
        profile_image_path: parseString(row.profile_image_path),
        password: parseString(row.password),
        phone_code: parseString(row.phone_code),
        phone: parseString(row.phone),
        gender: parseString(row.gender) === 'Male' ? 'Male' : (parseString(row.gender) === 'Female' ? 'Female' : null),
        users_status: row.users_status || 'Active',
        reporting_head_id: parseBigInt(row.reporting_head_id),
        role_id: parseBigInt(row.role_id),
        otp: parseString(row.otp),
        is_verified: parseBoolean(row.is_verified),
        otp_expiry: parseDate(row.otp_expiry),
        createdAt: parseDate(row.createdat) || new Date(),
        updatedAt: parseDate(row.updatedat),
        joinedAt: parseDate(row.joinedat),
      }
    });
  }

  // 3. Diary Categories
  console.log('Seeding diary_categories...');
  const categoriesData = await parseCsv('diary_categories.csv');
  for (const row of categoriesData) {
    await prisma.diarycategories.upsert({
      where: { id: parseBigInt(row.id) },
      update: {},
      create: {
        id: parseBigInt(row.id),
        name: parseString(row.name),
        created_at: parseDate(row.created_at) || new Date(),
        updated_at: parseDate(row.updated_at),
      }
    });
  }

  // 4. Diaries
  console.log('Seeding diaries...');
  const diariesData = await parseCsv('diaries.csv');
  for (const row of diariesData) {
    await prisma.diaries.upsert({
      where: { id: parseBigInt(row.id) },
      update: {},
      create: {
        id: parseBigInt(row.id),
        uuid: parseString(row.uuid),
        user_id: parseBigInt(row.user_id),
        name: parseString(row.name),
        featured_image_url: parseString(row.featured_image_url),
        featured_image_path: parseString(row.featured_image_path),
        category_id: parseBigInt(row.category_id),
        is_private: parseBoolean(row.is_private),
        diary_type: row.diary_type || 'Individual',
        is_featured_diary: parseBoolean(row.is_featured_diary),
        status: row.status || 'Active',
        subscription_amount: parseFloatSafe(row.subscription_amount),
        created_at: parseDate(row.created_at) || new Date(),
        updated_at: parseDate(row.updated_at),
      }
    });
  }

  // 5. Diary Pages
  console.log('Seeding diary_pages...');
  const pagesData = await parseCsv('diary_pages.csv');
  for (const row of pagesData) {
    await prisma.diarypages.upsert({
      where: { id: parseBigInt(row.id) },
      update: {},
      create: {
        id: parseBigInt(row.id),
        diary_id: parseBigInt(row.diary_id),
        page_no: parseIntSafe(row.page_no),
        content: parseString(row.content),
        featured_image: parseString(row.featured_image),
        is_publish_date: parseDate(row.is_publish_date),
        view_count: parseBigInt(row.view_count) || 0n,
        share_count: parseBigInt(row.share_count) || 0n,
        added_by: parseBigInt(row.added_by),
        status: row.status || 'Pending',
        created_at: parseDate(row.created_at) || new Date(),
        updated_at: parseDate(row.updated_at),
      }
    });
  }

  // 6. Diary Likes
  console.log('Seeding diary_likes...');
  const diaryLikesData = await parseCsv('diary_likes.csv');
  for (const row of diaryLikesData) {
    await prisma.diarylikes.upsert({
      where: { id: parseBigInt(row.id) },
      update: {},
      create: {
        id: parseBigInt(row.id),
        uid: parseString(row.uid),
        diary_id: parseBigInt(row.diary_id),
        user_id: parseBigInt(row.user_id),
        isliked: parseBoolean(row.isliked),
        created_at: parseDate(row.created_at) || new Date(),
        updated_at: parseDate(row.updated_at),
      }
    });
  }


  // 7. Followed Diaries
  console.log('Seeding followed_diaries...');
  const followedData = await parseCsv('followed_diaries.csv');
  for (const row of followedData) {
    await prisma.followeddiaries.upsert({
      where: { id: parseBigInt(row.id) },
      update: {},
      create: {
        id: parseBigInt(row.id),
        uid: parseString(row.uid),
        diary_id: parseBigInt(row.diary_id),
        user_id: parseBigInt(row.user_id),
        status: row.status === 'followed' ? 'followed' : 'unfollowed',
        created_at: parseDate(row.created_at) || new Date(),
        updated_at: parseDate(row.updated_at),
      }
    });
  }

  // 8. Diary Invitations
  console.log('Seeding diary_invitations...');
  const invitationsData = await parseCsv('diary_invitations.csv');
  for (const row of invitationsData) {
    await prisma.diaryinvitations.upsert({
      where: { id: parseBigInt(row.id) },
      update: {},
      create: {
        id: parseBigInt(row.id),
        uuid: parseString(row.uuid),
        diary_id: parseBigInt(row.diary_id),
        sender_id: parseBigInt(row.sender_id),
        receiver_id: parseBigInt(row.receiver_id),
        type: row.type || 'Private',
        status: row.status || 'Pending',
        created_at: parseDate(row.created_at) || new Date(),
        updated_at: parseDate(row.updated_at),
      }
    });
  }

  // 9. Chats
  console.log('Seeding chats...');
  const chatsData = await parseCsv('chats.csv');
  for (const row of chatsData) {
    await prisma.chats.upsert({
      where: { id: parseBigInt(row.id) },
      update: {},
      create: {
        id: parseBigInt(row.id),
        uid: parseString(row.uid),
        sender_id: parseBigInt(row.sender_id),
        receiver_id: parseBigInt(row.receiver_id),
        message: parseString(row.message),
        is_read: parseBoolean(row.is_read),
        file_url: parseString(row.file_url),
        file_path: parseString(row.file_path),
        file_type: parseString(row.file_type),
        createdAt: parseDate(row.createdat) || new Date(),
        updatedAt: parseDate(row.updatedat),
      }
    });
  }

  // 10. User Notifications
  console.log('Seeding users_notification...');
  const notificationsData = await parseCsv('user_notifications.csv');
  for (const row of notificationsData) {
    await prisma.usernotification.upsert({
      where: { id: parseBigInt(row.id) },
      update: {},
      create: {
        id: parseBigInt(row.id),
        user_id: parseBigInt(row.user_id),
        message: parseString(row.message),
        type: parseString(row.type),
        is_read: parseBoolean(row.is_read),
        added_by: parseBigInt(row.added_by),
        link: parseString(row.link),
        createdAt: parseDate(row.createdat) || new Date(),
        updatedAt: parseDate(row.updatedat),
      }
    });
  }


  // 11. Company Info
  console.log('Seeding company_info...');
  const companyInfoData = await parseCsv('company_info.csv');
  for (const row of companyInfoData) {
    await prisma.companyinfo.upsert({
      where: { id: parseBigInt(row.id) },
      update: {},
      create: {
        id: parseBigInt(row.id),
        companyname: parseString(row.companyname),
        address_one: parseString(row.address_one),
        address_two: parseString(row.address_two),
        city: parseString(row.city),
        state: parseString(row.state),
        country: parseString(row.country),
        zipcode: parseString(row.zipcode),
        phone_code: parseString(row.phone_code),
        phone: parseString(row.phone),
        email: parseString(row.email),
        white_logo_url: parseString(row.white_logo_url),
        white_logo_path: parseString(row.white_logo_path),
        dark_logo_url: parseString(row.dark_logo_url),
        dark_logo_path: parseString(row.dark_logo_path),
        favicon_url: parseString(row.favicon_url),
        favicon_path: parseString(row.favicon_path),
        facebook_url: parseString(row.facebook_url),
        twitter_url: parseString(row.twitter_url),
        instagram_url: parseString(row.instagram_url),
        linkedin_url: parseString(row.linkedin_url),
        youtube_url: parseString(row.youtube_url),
        createdAt: parseDate(row.createdat) || new Date(),
        updatedAt: parseDate(row.updatedat),
      }
    });
  }


  // 12. Enquiries
  console.log('Seeding enquiries...');
  const enquiriesData = await parseCsv('enquires.csv');
  for (const row of enquiriesData) {
    await prisma.enquiries.upsert({
      where: { id: parseBigInt(row.id) },
      update: {},
      create: {
        id: parseBigInt(row.id),
        uuid: parseString(row.uuid),
        user_id: parseBigInt(row.user_id),
        name: parseString(row.name),
        email: parseString(row.email),
        mobile: parseString(row.mobile),
        message: parseString(row.message),
        is_guest: parseBoolean(row.is_guest),
        created_at: parseDate(row.created_at) || new Date(),
        updated_at: parseDate(row.updated_at),
      }
    });
  }


  // 13. Team
  console.log('Seeding team...');
  const teamData = await parseCsv('team.csv');
  for (const row of teamData) {
    await prisma.team.upsert({
      where: { id: parseBigInt(row.id) },
      update: {},
      create: {
        id: parseBigInt(row.id),
        uuid: parseString(row.uuid),
        profile_image_url: parseString(row.profile_image_url),
        profile_image_path: parseString(row.profile_image_path),
        name: parseString(row.name),
        designation: parseString(row.designation),
        experience: parseString(row.experience),
        created_at: parseDate(row.created_at) || new Date(),
        updated_at: parseDate(row.updated_at),
      }
    });
  }


  console.log('Fixing PostgreSQL Primary Key Sequences...');
  const tables = [
    'countries', 'roles', 'users', 'diary_categories', 'diaries', 'diary_pages',
    'diary_likes', 'followed_diaries', 'diary_invitations', 'chats',
    'users_notification', 'company_info', 'enquiries', 'team'
  ];

  for (const table of tables) {
    try {
      await prisma.$executeRawUnsafe(`SELECT setval('"${table}_id_seq"', COALESCE((SELECT MAX(id)+1 FROM "${table}"), 1), false);`);
    } catch (err) {
      console.warn(`Could not update sequence for table ${table}, it may not exist or use standard sequence naming.`);
    }
  }

  console.log('✅ DB Seeding completely finished.');
}

main()
  .catch((e) => {
    console.error('Error seeding data:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
