const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const multiparty = require('multiparty');
const fs = require('fs');
const path = require('path');

exports.getAllWithdrawals = async (req, res) => {
    const { page, limit } = req.query;

    try {
        let offset = 0;

        if (page > 1) {
            offset = (page - 1) * parseInt(limit);
        }

        const withdrawalHistory = await prisma.userwithdrawalrequest.findMany({
            take: parseInt(limit),
            skip: offset,
            orderBy: {
                createdAt: 'desc',
            },
            include: {
                user_details: true,
                user_bank_details: true
            }
        });

        const allWithdrawalHistory = []
        if (withdrawalHistory.length > 0) {
            withdrawalHistory.map((history) => {
                let user_details = {
                    name: history.user_details.name,
                    email: history.user_details.email,
                    phone: history.user_details.phone,
                    phone_code: history.user_details.phone_code,
                }
                let user_bank_details = {
                    bank_name: history.user_bank_details.bank_name,
                    account_no: history.user_bank_details.account_no,
                    ifsc_code: history.user_bank_details.ifsc_code,
                }

                allWithdrawalHistory.push({
                    id: history.id?.toString(),
                    uuid: history.uuid,
                    amount: history.amount,
                    user_details: user_details,
                    user_bank_details: user_bank_details,
                    status: history.status,
                    createdAt: history.createdAt,
                })
            })
        }
        const totalWithdrawalHistory = await prisma.userwithdrawalrequest.count();

        const totalpages = Math.ceil(totalWithdrawalHistory / parseInt(limit));

        prisma.$disconnect();
        return res.status(200).json({
            status: 'success',
            message: "Withdrawal history fetched successfully",
            allWithdrawalHistory: allWithdrawalHistory,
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

exports.getSingleWithdrawal = async (req, res) => {
    const { withdrawal_uid } = req.query;

    console.log("withdrawal_uid:", withdrawal_uid)

    try {
        const withdrawal = await prisma.userwithdrawalrequest.findUnique({
            where: {
                uuid: withdrawal_uid,
            },
            select: {
                id: true,
            }
        });

        if (!withdrawal) {
            prisma.$disconnect();
            return res.status(200).json({
                status: 'error',
                message: 'Withdrawal history not found',
            });
        }

        const withdrawal_id = withdrawal?.id;

        const withdrawalHistory = await prisma.userwithdrawalrequest.findUnique({
            where: {
                id: parseInt(withdrawal_id),
            },
            include: {
                user_details: true,
                user_bank_details: true
            }
        });

        if (!withdrawalHistory) {
            prisma.$disconnect();
            return res.status(200).json({
                status: 'error',
                message: 'Withdrawal history not found',
            });
        }

        let user_details = {
            name: withdrawalHistory?.user_details?.name,
            email: withdrawalHistory?.user_details?.email,
            phone: withdrawalHistory?.user_details?.phone,
            phone_code: withdrawalHistory?.user_details?.phone_code,
        }
        let user_bank_details = {
            account_holder_name: withdrawalHistory?.user_bank_details?.account_holder_name,
            bank_name: withdrawalHistory?.user_bank_details?.bank_name,
            account_no: withdrawalHistory?.user_bank_details?.account_no,
            ifsc_code: withdrawalHistory?.user_bank_details?.ifsc_code,
            branch_name: withdrawalHistory?.user_bank_details?.branch_name,
        }

        prisma.$disconnect();
        return res.status(200).json({
            status: 'success',
            message: "Withdrawal history fetched successfully",
            withdrawalHistory: {
                id: withdrawalHistory?.id?.toString(),
                uuid: withdrawalHistory?.uuid,
                amount: withdrawalHistory?.amount,
                user_details: user_details,
                user_bank_details: user_bank_details,
                status: withdrawalHistory?.status,
                transaction_id: withdrawalHistory?.transaction_id,
                payment_method: withdrawalHistory?.payment_method,
                receipt_url: withdrawalHistory?.receipt_url,
                cancel_reason: withdrawalHistory?.cancel_reason,
                createdAt: withdrawalHistory?.createdAt,
            }
        });
    } catch (error) {
        prisma.$disconnect();
        console.log(error);
        return res.status(500).json({
            status: 'error',
            message: 'Internal server error',
        });
    }
}

exports.updateWithdrawalStatus = async (req, res) => {
    const form = new multiparty.Form();
    form.parse(req, async (err, fields, files) => {
        if (err) {
            return res.status(500).json({ status: 'error', message: err.message });
        }

        const withdrawalUId = fields.withdrawalUId[0];
        const transactionId = fields.transactionId[0];
        const paymentMethod = fields.paymentMethod[0];

        const withdrawal = await prisma.userwithdrawalrequest.findUnique({
            where: {
                uuid: withdrawalUId,
            },
            select: {
                id: true,
            }
        });

        if (!withdrawal) {
            prisma.$disconnect();
            return res.status(200).json({
                status: 'error',
                message: 'Withdrawal request not found'
            });
        }

        const withdrawalId = withdrawal?.id;

        try {
            const withdrawalRequest = await prisma.userwithdrawalrequest.findUnique({
                where: {
                    id: parseInt(withdrawalId),
                },
                select: {
                    amount: true,
                    user_id: true,
                }
            });

            if (!withdrawalRequest) {
                prisma.$disconnect();
                return res.status(200).json({
                    status: 'error',
                    message: 'Withdrawal request not found'
                });
            }

            const uploadedFiles = files.receipt;
            if (!uploadedFiles) {
                return res.status(400).json({ status: 'error', message: 'No file uploaded' });
            }

            const maindir = path.join(__dirname, '..', 'uploads');
            if (!fs.existsSync(maindir)) {
                fs.mkdirSync(maindir, { recursive: true });
            }

            const tempPath = uploadedFiles[0].path;
            const originalFilename = uploadedFiles[0].originalFilename;
            const ext = path.extname(originalFilename);
            const timestamp = Date.now();
            const newFilename = `${path.basename(originalFilename, ext)}_${timestamp}${ext}`;
            const targetPath = path.join(maindir, newFilename);

            fs.copyFileSync(tempPath, targetPath);
            fs.unlinkSync(tempPath);

            await prisma.userwithdrawalrequest.update({
                where: {
                    id: parseInt(withdrawalId),
                },
                data: {
                    transaction_id: transactionId,
                    payment_method: paymentMethod,
                    receipt_path: `/uploads/${newFilename}`,
                    receipt_url: `${process.env.API_URL}/uploads/${newFilename}`,
                    status: "Completed",
                    updatedAt: new Date(),
                },
            });


            prisma.$disconnect();
            return res.status(200).json({
                status: 'success',
                message: 'Status updated successfully',
            });
        } catch (error) {
            console.error(error);
            prisma.$disconnect();
            return res.status(500).json({
                status: 'error',
                message: 'Internal server error',
            });
        }
    });
};

exports.cancelWithdrawalRequest = async (req, res) => {
    const { withdrawalUId, cancelReason } = req.body;

    try {
        const withdrawal = await prisma.userwithdrawalrequest.findUnique({
            where: {
                uuid: withdrawalUId,
            },
            select: {
                id: true,
                user_id: true,
                amount: true,
            }
        });

        if (!withdrawal) {
            prisma.$disconnect();
            return res.status(200).json({
                status: 'error',
                message: 'Withdrawal history not found',
            });
        }

        const withdrawalId = withdrawal?.id;

        // get wallet_id from user_wallets table
        const userWallet_id = await prisma.userwallet.findFirst({
            where: {
                user_id: withdrawal?.user_id,
            },
            select: {
                id: true,
                amount: true,
            }
        });

        if (!userWallet_id) {
            prisma.$disconnect();
            return res.status(200).json({
                status: 'error',
                message: 'User wallet not found'
            });
        }


        // add coins back to user wallet
        const addAmount = withdrawal?.amount + userWallet_id?.amount;
        await prisma.userwallet.update({
            where: {
                id: userWallet_id?.id,
            },
            data: {
                amount: addAmount,
            },
        });

        await prisma.userwithdrawalrequest.update({
            where: {
                id: parseInt(withdrawalId),
            },
            data: {
                cancel_reason: cancelReason,
                status: "Cancelled",
                updatedAt: new Date(),
            },
        });

        prisma.$disconnect();
        return res.status(200).json({
            status: 'success',
            message: 'Withdrawal request cancelled successfully',
        });
    }
    catch (error) {
        console.error(error);
        prisma.$disconnect();
        return res.status(500).json({
            status: 'error',
            message: 'Internal server error',
        });
    }
}