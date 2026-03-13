const fs = require("fs");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const csv = require('csv-parser');
const multiparty = require('multiparty');

exports.chats = async (req, res) => {
    try {
        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.chats.create({
                        data: {
                            // id: parseInt(item.id),
                            uid: item.uid || null,
                            sender_id: item.sender_id || null,
                            receiver_id: item.receiver_id || null,
                            message: item.message || null,
                            is_read: item.is_read?.toLowerCase() === "t",
                            createdAt: item.createdAt ? new Date(item.createdAt) : new Date(),
                            updatedAt: item.updatedAt ? new Date(item.updatedAt) : null
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

// exports.users = async (req, res) => {
//     try {
//         // Read and parse the CSV file
//         const data = fs.readFileSync('dbbackup/users.csv', 'utf8');
//         const lines = data.split('\n').filter(line => line.trim() !== '');

//         if (lines.length < 2) {
//             return res.status(400).json({ message: 'CSV file is empty or has no data rows' });
//         }

//         const headers = lines[0].split(',').map(h => h.trim());
//         const records = [];

//         for (let i = 1; i < lines.length; i++) {
//             const currentLine = lines[i].split(',');
//             if (currentLine.length !== headers.length) continue;

//             const record = {};
//             headers.forEach((header, index) => {
//                 record[header] = currentLine[index] ? currentLine[index].trim() : null;
//             });
//             records.push(record);
//         }

//         // Process records in batches
//         const BATCH_SIZE = 5; // Smaller batch size for better error handling
//         let successfulInserts = 0;
//         const errors = [];

//         for (let i = 0; i < records.length; i += BATCH_SIZE) {
//             const batch = records.slice(i, i + BATCH_SIZE);

//             try {
//                 await prisma.$transaction(async (tx) => {
//                     for (const item of batch) {
//                         try {
//                             await tx.users.create({
//                                 data: {
//                                     user_type: item.user_type,
//                                     uuid: item.uuid,
//                                     name: item.name,
//                                     email: item.email,
//                                     profile_image: item.profile_image || null,
//                                     profile_image_path: item.profile_image_path || null,
//                                     password: item.password,
//                                     phone_code: item.phone_code,
//                                     phone: item.phone,
//                                     gender: item.gender || "Male",
//                                     users_status: item.users_status,
//                                     reporting_head_id: item.reporting_head_id ? parseInt(item.reporting_head_id) : null,
//                                     role_id: parseInt(item.role_id) || null,
//                                     otp: item.otp || null,
//                                     is_verified: item.is_verified === "t",
//                                     otp_expiry: item.otp_expiry ? new Date(item.otp_expiry) : null,
//                                     createdAt: item.createdAt ? new Date(item.createdAt) : new Date(),
//                                     updatedAt: item.updatedAt ? new Date(item.updatedAt) : null,
//                                     joinedAt: item.joinedAt ? new Date(item.joinedAt) : null
//                                 }
//                             });
//                             successfulInserts++;
//                         } catch (insertError) {
//                             errors.push({
//                                 record: item,
//                                 error: insertError.message
//                             });
//                             console.error(`Error inserting record ${item.id}:`, insertError);
//                         }
//                     }
//                 });
//             } catch (batchError) {
//                 console.error(`Batch error at records ${i}-${i + BATCH_SIZE}:`, batchError);
//                 errors.push(...batch.map(item => ({
//                     record: item,
//                     error: batchError.message
//                 })));
//             }
//         }

//         await prisma.$disconnect();

//         return res.json({
//             message: 'Data import completed',
//             totalRecords: records.length,
//             successfulInserts,
//             failedInserts: errors.length,
//             errors: errors.length > 0 ? errors : undefined
//         });

//     } catch (error) {
//         console.error('Global error:', error);
//         await prisma.$disconnect();
//         return res.status(500).json({
//             message: 'An error occurred while processing the CSV',
//             error: error.message
//         });
//     } finally {
//         await prisma.$disconnect();
//     }
// };

exports.users = async (req, res) => {
    try {
        // Parse the uploaded file
        const form = new multiparty.Form();
        const { files } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files });
            });
        });

        // Validate the file
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({
                message: 'No file uploaded. Please upload a CSV file with the field name "csvFile".'
            });
        }

        // Read and parse the CSV file
        const csvFile = files.csvFile[0];
        const data = fs.readFileSync(csvFile.path, 'utf8');
        const lines = data.split('\n').filter(line => line.trim() !== '');

        if (lines.length < 2) {
            return res.status(400).json({ message: 'CSV file is empty or has no data rows' });
        }

        const headers = lines[0].split(',').map(h => h.trim());
        const records = [];

        for (let i = 1; i < lines.length; i++) {
            const currentLine = lines[i].split(',');
            if (currentLine.length !== headers.length) continue;

            const record = {};
            headers.forEach((header, index) => {
                record[header] = currentLine[index] ? currentLine[index].trim() : null;
            });
            records.push(record);
        }

        // Process records in batches
        const BATCH_SIZE = 5;
        let successfulInserts = 0;
        const errors = [];

        for (let i = 0; i < records.length; i += BATCH_SIZE) {
            const batch = records.slice(i, i + BATCH_SIZE);

            try {
                await prisma.$transaction(async (tx) => {
                    for (const item of batch) {
                        try {
                            await tx.users.create({
                                data: {
                                    user_type: item.user_type,
                                    uuid: item.uuid,
                                    name: item.name,
                                    email: item.email,
                                    profile_image: item.profile_image || null,
                                    profile_image_path: item.profile_image_path || null,
                                    password: item.password,
                                    phone_code: item.phone_code,
                                    phone: item.phone,
                                    gender: item.gender || "Male",
                                    users_status: item.users_status,
                                    reporting_head_id: item.reporting_head_id ? parseInt(item.reporting_head_id) : null,
                                    role_id: parseInt(item.role_id) || null,
                                    otp: item.otp || null,
                                    is_verified: item.is_verified === "t",
                                    otp_expiry: item.otp_expiry ? new Date(item.otp_expiry) : null,
                                    createdAt: item.createdAt ? new Date(item.createdAt) : new Date(),
                                    updatedAt: item.updatedAt ? new Date(item.updatedAt) : null,
                                    joinedAt: item.joinedAt ? new Date(item.joinedAt) : null
                                }
                            });
                            successfulInserts++;
                        } catch (insertError) {
                            errors.push({
                                record: item,
                                error: insertError.message
                            });
                            console.error(`Error inserting record:`, insertError);
                        }
                    }
                });
            } catch (batchError) {
                console.error(`Batch error:`, batchError);
                errors.push(...batch.map(item => ({
                    record: item,
                    error: batchError.message
                })));
            }
        }

        return res.json({
            message: 'Data import completed',
            totalRecords: records.length,
            successfulInserts,
            failedInserts: errors.length,
            errors: errors.length > 0 ? errors : undefined,
            data: records
        });

    } catch (error) {
        console.error('Global error:', error);
        return res.status(500).json({
            message: 'An error occurred while processing the CSV',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.commentlikes = async (req, res) => {
    try {
        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.commentLike.create({
                        data: {
                            // id: parseInt(item.id),
                            uid: item?.uid,
                            comment_id: item.comment_id,
                            user_id: item?.user_id,
                            created_at: item.created_at
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.companyinfo = async (req, res) => {
    try {
        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.companyinfo.create({
                        data: {
                            // id: parseInt(item.id),
                            companyname: item?.companyname,
                            address_one: item?.address_one,
                            address_two: item?.address_two,
                            city: item?.city,
                            state: item?.state,
                            country: item?.country,
                            zipcode: item?.zipcode,
                            phone_code: item?.phone_code,
                            phone: item?.phone,
                            email: item?.email,
                            white_logo_url: item?.white_logo_url,
                            white_logo_path: item?.white_logo_path,
                            dark_logo_url: item?.dark_logo_url,
                            dark_logo_path: item?.dark_logo_path,
                            favicon_url: item?.favicon_url,
                            favicon_path: item?.favicon_path,
                            facebook_url: item?.facebook_url,
                            twitter_url: item?.twitter_url,
                            instagram_url: item?.instagram_url,
                            linkedin_url: item?.linkedin_url,
                            youtube_url: item?.youtube_url,
                            createdAt: item.createdAt,
                            updatedAt: item.updatedAt ? new Date(item.updatedAt) : null
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.diaries = async (req, res) => {
    try {
        // const results = [];
        // const filePath = 'dbbackup/diaries.csv';

        // // Check if file exists first
        // if (!fs.existsSync(filePath)) {
        //     return res.status(404).json({ message: 'File not found' });
        // }

        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Helper functions
        const parseDate = (dateString, fallback = null) => {
            if (!dateString || dateString.trim() === '') return fallback;
            const date = new Date(dateString);
            return isNaN(date.getTime()) ? fallback : date;
        };

        const parseBoolean = (value) => {
            if (typeof value === 'boolean') return value;
            if (typeof value === 'string') {
                return value.toLowerCase() === 'true' || value === 't' || value === '1';
            }
            return false;
        };

        const parseFloatSafe = (value) => {
            if (value === null || value === undefined || value === '') return null;
            const num = parseFloat(value);
            return isNaN(num) ? null : num;
        };

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.diaries.create({
                        data: {
                            // id: parseInt(item.id),
                            uuid: item.uuid,
                            user_id: item.user_id,
                            name: item.name,
                            featured_image_url: item.featured_image_url,
                            featured_image_path: item.featured_image_path,
                            category_id: item.category_id,
                            is_private: parseBoolean(item.is_private),
                            diary_type: item.diary_type,
                            is_featured_diary: parseBoolean(item.is_featured_diary),
                            status: item.status,
                            subscription_amount: parseFloatSafe(item.subscription_amount),
                            created_at: parseDate(item.created_at, new Date()),
                            updated_at: parseDate(item.updated_at)
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.diarycategories = async (req, res) => {
    try {
        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Read and parse the CSV file
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.diarycategories.create({
                        data: {
                            name: item?.name,
                            created_at: item.created_at,
                            updated_at: item.updated_at ? new Date(item.updated_at) : null
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.diarycomments = async (req, res) => {
    try {

        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];


        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Helper function to safely parse dates
        const parseDate = (dateString, fallback = null) => {
            if (!dateString || dateString.trim() === '') return fallback;
            const date = new Date(dateString);
            return isNaN(date.getTime()) ? fallback : date;
        };

        // Helper function to safely parse integers
        const parseIntSafe = (value, fallback = 0) => {
            const num = parseInt(value);
            return isNaN(num) ? fallback : num;
        };

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.diarycomments.create({
                        data: {
                            // id: parseIntSafe(item.id),
                            diary_id: item.diary_id,
                            single_page_id: item.single_page_id,
                            user_id: item.user_id,
                            comment: item.comment,
                            parent_comment_id: item.parent_comment_id ? parseIntSafe(item.parent_comment_id) : null,
                            likes: parseIntSafe(item.likes),
                            created_at: parseDate(item.created_at, new Date()),
                            updated_at: parseDate(item.updated_at)
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.diaryinvitations = async (req, res) => {
    try {
        // const results = [];
        // const filePath = 'dbbackup/diary_invitations.csv';

        // // Check if file exists first
        // if (!fs.existsSync(filePath)) {
        //     return res.status(404).json({ message: 'File not found' });
        // }

        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.diaryinvitations.create({
                        data: {
                            // id: parseInt(item.id),
                            uuid: item?.uuid,
                            diary_id: item?.diary_id,
                            sender_id: item?.sender_id,
                            receiver_id: item?.receiver_id,
                            type: item?.type,
                            status: item?.status,
                            created_at: item.created_at,
                            updated_at: item.updated_at ? new Date(item.updated_at) : null
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.diarylikes = async (req, res) => {
    try {
        // const results = [];
        // const filePath = 'dbbackup/diary_likes.csv';

        // // Check if file exists first
        // if (!fs.existsSync(filePath)) {
        //     return res.status(404).json({ message: 'File not found' });
        // }

        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.diarylikes.create({
                        data: {
                            // id: parseInt(item.id),
                            uid: item?.uid,
                            diary_id: item?.diary_id,
                            user_id: item?.user_id,
                            isliked: item?.isliked === "t",
                            created_at: item.created_at,
                            updated_at: item.updated_at ? new Date(item.updated_at) : null
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.diarypageviews = async (req, res) => {
    try {
        // const results = [];
        // const filePath = 'dbbackup/diary_page_views.csv';

        // // Check if file exists first
        // if (!fs.existsSync(filePath)) {
        //     return res.status(404).json({ message: 'File not found' });
        // }

        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.diarypageviews.create({
                        data: {
                            // id: parseInt(item.id),
                            diary_id: item?.diary_id,
                            single_page_id: item?.single_page_id,
                            user_id: parseInt(item?.user_id) || null,
                            user_type: item?.user_type,
                            last_view_date: item?.last_view_date,
                            session_token: item?.session_token,
                            created_at: item.created_at,
                            updated_at: item.updated_at ? new Date(item.updated_at) : null
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.diarypages = async (req, res) => {
    try {
        // const results = [];
        // const filePath = 'dbbackup/diary_pages.csv';

        // // Check if file exists first
        // if (!fs.existsSync(filePath)) {
        //     return res.status(404).json({ message: 'File not found' });
        // }

        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        const parseDate = (dateString, fallback = null) => {
            if (!dateString || dateString.trim() === '') return fallback;
            const date = new Date(dateString);
            return isNaN(date.getTime()) ? fallback : date;
        };

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.diarypages.create({
                        data: {
                            // id: parseInt(item.id),
                            diary_id: item.diary_id,
                            page_no: parseInt(item.page_no) || 0,
                            content: item.content,
                            featured_image: item.featured_image,
                            is_publish_date: parseDate(item.is_publish_date), // Handle as date
                            view_count: parseInt(item.view_count) || 0,
                            share_count: parseInt(item.share_count) || 0,
                            added_by: item?.added_by || null,
                            status: item.status,
                            created_at: parseDate(item.created_at, new Date()),
                            updated_at: parseDate(item.updated_at)
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.enquires = async (req, res) => {
    try {
        // const results = [];
        // const filePath = 'dbbackup/enquires.csv';

        // // Check if file exists first
        // if (!fs.existsSync(filePath)) {
        //     return res.status(404).json({ message: 'File not found' });
        // }

        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.enquiries.create({
                        data: {
                            // id: parseInt(item.id),
                            uuid: item?.uuid,
                            user_id: item?.user_id || null,
                            name: item?.name,
                            email: item?.email,
                            mobile: item?.mobile,
                            message: item?.message,
                            is_guest: item?.is_guest === "t",
                            created_at: item.created_at,
                            updated_at: item.updated_at ? new Date(item.updated_at) : null
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.followeddiaries = async (req, res) => {
    try {
        // const results = [];
        // const filePath = 'dbbackup/followed_diaries.csv';

        // // Check if file exists first
        // if (!fs.existsSync(filePath)) {
        //     return res.status(404).json({ message: 'File not found' });
        // }

        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.followeddiaries.create({
                        data: {
                            // id: parseInt(item.id),
                            uid: item?.uid,
                            diary_id: item?.diary_id,
                            user_id: item?.user_id,
                            status: item?.status,
                            created_at: item.created_at,
                            updated_at: item.updated_at ? new Date(item.updated_at) : null
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.rolepermissions = async (req, res) => {
    try {
        // const results = [];
        // const filePath = 'dbbackup/role_permissions.csv';

        // // Check if file exists first
        // if (!fs.existsSync(filePath)) {
        //     return res.status(404).json({ message: 'File not found' });
        // }

        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.rolepermissions.create({
                        data: {
                            // id: parseInt(item.id),
                            role_id: item?.role_id,
                            permissions: item?.permissions,
                            createdAt: item.createdAt,
                            updatedAt: item?.updatedAt ? new Date(item?.updatedAt) : null
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.roles = async (req, res) => {
    try {
        // const results = [];
        // const filePath = 'dbbackup/roles.csv';

        // // Check if file exists first
        // if (!fs.existsSync(filePath)) {
        //     return res.status(404).json({ message: 'File not found' });
        // }

        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.roles.create({
                        data: {
                            // id: parseInt(item.id),
                            name: item?.name,
                            default_role: item?.default_role === "t",
                            status: item?.status,
                            soft_delete: item?.soft_delete === "t",
                            createdAt: item.createdAt,
                            updatedAt: item.updatedAt ? new Date(item.updatedAt) : null
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.singlediarypagelikes = async (req, res) => {
    try {
        // const results = [];
        // const filePath = 'dbbackup/single_diary_page_likes.csv';

        // // Check if file exists first
        // if (!fs.existsSync(filePath)) {
        //     return res.status(404).json({ message: 'File not found' });
        // }

        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.singlediarypagelikes.create({
                        data: {
                            // id: parseInt(item.id),
                            uid: item.uid,
                            diary_id: item?.diary_id,
                            single_page_id: item?.single_page_id,
                            isliked: item?.isliked === "t",
                            user_id: item?.user_id,
                            created_at: item.created_at,
                            updated_at: item.updated_at ? new Date(item.updated_at) : null
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.subscriptiondiaries = async (req, res) => {
    try {
        // const results = [];
        // const filePath = 'dbbackup/subscription_diaries.csv';

        // // Check if file exists first
        // if (!fs.existsSync(filePath)) {
        //     return res.status(404).json({ message: 'File not found' });
        // }

        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.subscriptiondiaries.create({
                        data: {
                            // id: parseInt(item.id),
                            uuid: item?.uid,
                            user_id: item?.user_id,
                            diary_id: item?.diary_id,
                            status: item?.status,
                            expiry_date: item?.expiry_date || null,
                            total_amount: item?.total_amount || 0,
                            diary_author_share_amount: item?.diary_author_share_amount || 0,
                            admin_share_amount: item?.admin_share_amount || 0,
                            created_at: item.created_at,
                            updated_at: item.updated_at ? new Date(item.updated_at) : null
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.team = async (req, res) => {
    try {
        // const results = [];
        // const filePath = 'dbbackup/team.csv';

        // // Check if file exists first
        // if (!fs.existsSync(filePath)) {
        //     return res.status(404).json({ message: 'File not found' });
        // }

        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.team.create({
                        data: {
                            // id: parseInt(item.id),
                            uuid: item?.uuid,
                            profile_image_url: item?.profile_image_url,
                            profile_image_path: item?.profile_image_path,
                            name: item?.name,
                            designation: item?.designation,
                            experience: item?.experience,
                            created_at: item.created_at,
                            updated_at: item.updated_at ? new Date(item.updated_at) : null
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};

exports.usernotifications = async (req, res) => {
    try {
        // const results = [];
        // const filePath = 'dbbackup/user_notifications.csv';

        // // Check if file exists first
        // if (!fs.existsSync(filePath)) {
        //     return res.status(404).json({ message: 'File not found' });
        // }

        // Parse the form with multiparty
        const form = new multiparty.Form();

        const { files, fields } = await new Promise((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                else resolve({ files, fields });
            });
        });

        // Check if file was uploaded
        if (!files.csvFile || files.csvFile.length === 0) {
            return res.status(400).json({ message: 'No CSV file uploaded' });
        }

        const csvFile = files.csvFile[0]; // Get the first uploaded file
        const results = [];

        // Create read stream and parse with csv-parser
        await new Promise((resolve, reject) => {
            fs.createReadStream(csvFile.path)
                .pipe(csv())
                .on('data', (data) => results.push(data))
                .on('end', resolve)
                .on('error', reject);
        });

        // Helper functions
        const parseBoolean = (value) => {
            if (value === undefined || value === null) return false;
            const strVal = String(value).toLowerCase().trim();
            return strVal === 'true' || strVal === 't' || strVal === '1' || strVal === 'yes';
        };

        const parseDate = (dateString, fallback = null) => {
            if (!dateString || dateString.trim() === '') return fallback;
            try {
                const date = new Date(dateString);
                return isNaN(date.getTime()) ? fallback : date;
            } catch {
                return fallback;
            }
        };

        // Process in batches to avoid memory issues
        const BATCH_SIZE = 100;
        for (let i = 0; i < results.length; i += BATCH_SIZE) {
            const batch = results.slice(i, i + BATCH_SIZE);

            await prisma.$transaction(async (tx) => {
                for (const item of batch) {
                    await tx.usernotification.create({
                        data: {
                            // id: parseInt(item.id) || undefined, // Let DB auto-generate if invalid
                            user_id: item.user_id,
                            message: item.message,
                            type: item.type,
                            is_read: parseBoolean(item.is_read),
                            added_by: item.added_by || null,
                            link: item.link || null,
                            createdAt: parseDate(item.createdAt, new Date()),
                            updatedAt: parseDate(item.updatedAt)
                        }
                    });
                }
            });
        }

        return res.json({
            message: 'Data inserted successfully',
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error('Error processing CSV:', error);
        return res.status(500).json({
            message: 'An error occurred while uploading the CSV.',
            error: error.message
        });
    } finally {
        await prisma.$disconnect();
    }
};