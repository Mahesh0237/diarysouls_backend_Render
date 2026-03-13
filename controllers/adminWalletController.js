const bcrypt = require("bcrypt");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const logger = require("../helper/logger");

exports.GetAdminWalletTransactions = async (req, res) => {
    const { page, limit = 10, searchQuery } = req.query;

    try {
        let offset = 0;
        if (page > 1) {
            offset = (page - 1) * limit;
        }

        const searchCondition = searchQuery ? {
            OR: [
                {
                    diarydetails: {
                        name: {
                            contains: searchQuery,
                            mode: 'insensitive'
                        }
                    }
                },
                {
                    subscriberdetails: {
                        name: {
                            contains: searchQuery,
                            mode: 'insensitive'
                        }
                    }
                },
                {
                    authordetails: {
                        name: {
                            contains: searchQuery,
                            mode: 'insensitive'
                        }
                    }
                }
            ]
        } : {};


        const adminWalletTransactions = await prisma.adminwallettransactionhistory.findMany({
            where: searchCondition,
            take: parseInt(limit),
            skip: offset,
            select: {
                uuid: true,
                total_amount: true,
                diary_author_share_amount: true,
                admin_share_amount: true,
                createdAt: true,
                diarydetails: {
                    select: {
                        name: true
                    }
                },
                subscriberdetails: {
                    select: {
                        name: true
                    }
                },
                authordetails: {
                    select: {
                        name: true
                    }
                }
            }
        });

        const admin_wallet_amount = await prisma.adminwallet.findFirst({
            select: {
                amount: true
            }
        });

        const adminWalletData = adminWalletTransactions.map(tx => ({
            wallet_uuid: tx.uuid,
            total_amount: tx.total_amount,
            diary_author_share_amount: tx.diary_author_share_amount,
            admin_share_amount: tx.admin_share_amount,
            diary_name: tx.diarydetails?.name || null,
            author_name: tx.authordetails?.name,
            subscriber_name: tx.subscriberdetails?.name,
            wallet_amount: admin_wallet_amount?.amount,
            created_at: tx.createdAt
        }));

        const totalAdminWalletTransactiosCount = await prisma.adminwallettransactionhistory.count({
            where: searchCondition
        });

        await prisma.$disconnect();
        return res.status(200).json({
            status: "success",
            walletData: adminWalletData,
            adminWalletAmount: admin_wallet_amount?.amount,
            totalAdminWalletTransactiosCount,
            totalPages: Math.ceil(totalAdminWalletTransactiosCount / limit)
        });
    } catch (err) {
        const errorDetails = JSON.stringify({
            message: err.message,
            stack: err.stack,
            name: err.name
        }, null, 2);
        logger.error(`Error while fetching admin wallet transactions. Error Details: ${errorDetails}. File: adminWalletController-GetAdminWalletTransactions`);
        await prisma.$disconnect();
        return res.status(500).json({
            status: "error",
            message: "Internal server error",
            error: process.env.NODE_ENV === 'development' ? errorDetails : undefined
        });
    }
};

exports.getAllPaymentHistory = async (req, res) => {
    const { page, limit } = req.query;

    try {
        let offset = 0;

        if (page > 1) {
            offset = (page - 1) * parseInt(limit);
        }

        const paymentHistory = await prisma.subscriptiondiariespaymenthistory.findMany({
            take: parseInt(limit),
            skip: offset,
            orderBy: {
                createdAt: 'desc',
            },
            include: {
                user_details: true,
                diary: {
                    select: {
                        name: true,
                    }
                },
            }
        });

        const allPaymentHistory = []
        if (paymentHistory.length > 0) {
            paymentHistory.map((history) => {
                let user_details = {
                    name: history.user_details.name,
                    email: history.user_details.email,
                    phone: history.user_details.phone,
                    phone_code: history.user_details.phone_code,
                }

                allPaymentHistory.push({
                    id: history.id?.toString(),
                    amount: history.amount,
                    diary_name: history.diary?.name,
                    currency_symbol: history.currency_symbol,
                    razorpay_order_id: history.razorpay_order_id,
                    razorpay_payment_id: history.razorpay_payment_id,
                    payment_method: history.payment_method,
                    user_details: user_details,
                    status: history.status,
                    createdAt: history.createdAt,
                })
            })
        }
        const totalPaymentHistory = await prisma.subscriptiondiariespaymenthistory.count();

        const totalpages = Math.ceil(totalPaymentHistory / parseInt(limit));

        prisma.$disconnect();
        return res.status(200).json({
            status: 'success',
            message: "Payment history fetched successfully",
            allPaymentHistory: allPaymentHistory,
            total_pages: totalpages
        });
    } catch (error) {
        console.log(error);
        prisma.$disconnect();
        return res.status(500).json({
            status: 'error',
            message: 'Internal server error',
        });
    }
}