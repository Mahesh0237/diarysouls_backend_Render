const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const logger = require("../helper/logger");

exports.getAllUserscount = async (req, res) => {
    try {
        const activeUsers = await prisma.users.count({
            where: {
                user_type: "user",
                users_status: "Active"
            },
        });

        const inActiveUsers = await prisma.users.count({
            where: {
                user_type: "user",
                users_status: "Inactive"
            },
        });

        const ActiveEmployees = await prisma.users.count({
            where: {
                user_type: "employee",
                users_status: "Active"
            },
        });

        const InActiveEmployees = await prisma.users.count({
            where: {
                user_type: "employee",
                users_status: "Inactive"
            },
        });

        const activedDariesCount = await prisma.diaries.count({
            where: {
                status: "Active"
            }
        })

        const suspendedDiriesCount = await prisma.diaries.count({
            where: {
                status: "Suspended"
            }
        })

        await prisma.$disconnect();
        return res.status(200).json({
            status: "success",
            message: "All users count fetched successfully",
            users_count: {
                activeUsers,
                inActiveUsers,
                ActiveEmployees,
                InActiveEmployees,
                activedDariesCount,
                suspendedDiriesCount
            }
        })
    }
    catch (error) {
        // console.log(error);
        logger.error(`Error while fetching users count. Error: ${error.message}. File: adminDashboardController-getAllUserscount`);
        await prisma.$disconnect();
        return res.status(500).json({
            status: "error",
            message: "Internal server error",
        })
    }
}

exports.getLatestDiaryComments = async (req, res) => {
    try {
        const diarycomments = await prisma.diarycomments.findMany({
            include: {
                user: {
                    select: {
                        name: true,
                        profile_image: true,
                        gender: true,
                    },
                },
                diary: {
                    select: {
                        name: true,
                        uuid: true,
                    }
                }
            },
            take: 5,
            orderBy: {
                created_at: 'desc'
            }
        })

        const alldiarycomments = []
        if (diarycomments.length > 0) {
            diarycomments.map(comment => {
                alldiarycomments.push({
                    id: comment.id.toString(),
                    diary_id: comment.diary_id.toString(),
                    user_id: comment.user_id.toString(),
                    diary_name: comment.diary.name,
                    diary_uuid: comment.diary.uuid,
                    comment: comment.comment,
                    created_at: comment.created_at,
                    updated_at: comment.updated_at,
                    user_name: comment.user?.name,
                    user_image: comment.user?.profile_image,
                    user_gender: comment.user?.gender,
                })
            });
        }

        prisma.$disconnect();
        return res.status(200).json({
            status: 'success',
            message: "All Diary Comments Fetched Successfully",
            latest_diary_comments: alldiarycomments,
        });
    } catch (error) {
        // console.log(error);
        logger.error(`Error while fetching latest diary comments. Error: ${error.message}. File: adminDashboardController-getLatestDiaryComments`);
        await prisma.$disconnect();
        return res.status(500).json({
            status: 'error',
            message: 'Internal server error',
        });
    }
}

exports.getLatestEnquires = async (req, res) => {
    try {
        const latestEnquires = await prisma.enquiries.findMany({
            orderBy: {
                id: 'desc',
            },
            take: 5,
        });

        let AllEnquires = [];

        latestEnquires.forEach((enquire) => {
            AllEnquires.push({
                id: enquire?.id?.toString(),
                uid: enquire?.uuid,
                name: enquire?.name,
                email: enquire?.email,
                phone_number: enquire?.mobile,
                message: enquire?.message,
                created_at: enquire?.created_at,
            })
        })

        await prisma.$disconnect();
        return res.status(200).json({
            status: "success",
            message: "Latest Enquires fetched successfully",
            latest_enquires: AllEnquires
        })
    }
    catch (error) {
        // console.log(error);
        logger.error(`Error while fetching latest enquires. Error: ${error.message}. File: adminDashboardController-getLatestEnquires`);
        await prisma.$disconnect();
        return res.status(500).json({
            status: "error",
            message: "Internal server error",
        })
    }
}

exports.getLatestDiarys = async (req, res) => {

    try {
        const diaries = await prisma.diaries.findMany({
            include: {
                userdetails: {
                    select: {
                        name: true,
                        profile_image: true,
                    },
                },
                diarycontent: {
                    select: {
                        content: true,
                        page_no: true,
                    },
                    orderBy: {
                        id: 'asc'
                    }
                }
            },
            take: 5,
            orderBy: {
                created_at: 'desc'
            }
        })

        const alldiaries = []
        if (diaries.length > 0) {
            diaries.map(diary => {
                alldiaries.push({
                    id: diary.id.toString(),
                    uuid: diary.uuid,
                    name: diary.name,
                    featured_image_url: diary.featured_image_url,
                    created_at: diary.created_at,
                    author_name: diary.userdetails?.name || "Unknown",
                    author_image: diary.userdetails?.profile_image || null,
                    diarycontent: diary.diarycontent.map((content) => ({
                        content: content.content,
                        page_no: content.page_no,
                    })),
                })
            });
        }

        prisma.$disconnect();
        return res.status(200).json({
            status: 'success',
            message: "All Diaries Fetched Successfully",
            latest_diaries: alldiaries,
        });
    } catch (error) {
        // console.log(error);
        logger.error(`Error while fetching latest diaries. Error: ${error.message}. File: adminDashboardController-getLatestDiarys`);
        await prisma.$disconnect();
        return res.status(500).json({
            status: 'error',
            message: 'Internal server error',
        });
    }
}