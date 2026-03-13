const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const logger = require("../helper/logger");

// To Generate New Unique UUID for Enquiry(user)
const generateCustomUUID = () => {
  const randomPart = Math.floor(100000 + Math.random() * 900000); // 6-digit number
  return `DSE${randomPart}`;
};

exports.submitEnquiry = async (req, res) => {
  try {
    const { name, email, mobile, message, user_id, uuid } = req.body;

    const isGuest = !user_id;

    // generated UUID storing in customUUID
    const customUUID = generateCustomUUID();

    const enquiry = await prisma.enquiries.create({
      data: {
        name,
        email,
        mobile,
        message,
        // user_id: user_id ? BigInt(user_id) : null,
        user_id: user_id ? Number(user_id) : null,
        // uuid: uuid || null,
        uuid: customUUID,
        is_guest: isGuest,
      },
    });

    prisma.$disconnect()
    return res.status(200).json({
      status: "success",
      message: "Enquiry submitted successfully",
    });
  } catch (err) {
    logger.error(`Error while submitting enquiry. Error: ${err.message}. File: enquiriesController-submitEnquiry`);
    prisma.$disconnect()
    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

exports.deleteEnquiry = async (req, res) => {
    const { enquiry_uid } = req.body;
    try {

      const enquiryExists = await prisma.enquiries.findFirst({
        where: {
          uuid: enquiry_uid
        }
      });
      if (!enquiryExists) {
        await prisma.$disconnect();
        return res.status(200).json({
          status: 'error',
          message: 'Enquiry not found'
        });
      }

        await prisma.enquiries.delete({
            where: {
               id: enquiryExists.id
            }
        });
        await prisma.$disconnect();
        return res.status(200).json({
            status: 'success',
            message: 'Enquiry deleted successfully'
        });
    }
    catch (error) {
        // console.error(error);
        logger.error(`Error while deleting enquiry data. Error: ${error.message}. File: enquiriesController-DeleteEnquiry`);
        await prisma.$disconnect();
        return res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
}

// Helper function to recursively convert BigInt to string
function convertBigIntToString(obj) {
  if (Array.isArray(obj)) {
    return obj.map(convertBigIntToString);
  } else if (obj !== null && typeof obj === 'object') {
    return Object.fromEntries(
      Object.entries(obj).map(([key, value]) => [
        key,
        typeof value === 'bigint' ? value.toString() : convertBigIntToString(value),
      ])
    );
  }
  return obj;
}

exports.getAllEnquiries = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const skip = (page - 1) * limit;

    const [enquiries, totalCount] = await Promise.all([
      prisma.enquiries.findMany({
        skip,
        take: limit,
        orderBy: {
          created_at: 'desc',
        },
      }),
      prisma.enquiries.count(),
    ]);

    const totalPages = Math.ceil(totalCount / limit);

    // Convert all BigInt fields to string before sending
    const sanitizedData = convertBigIntToString(enquiries);

    prisma.$disconnect()
    return res.status(200).json({
      status: "success",
      data: sanitizedData,
      totalPages
    });
  } catch (error) {
    logger.error(`Error while fetching all enquires. Error: ${error.message}. File: enquiriesController-getAllEnquiries`);
    return res.status(500).json({
      status: "error",
      message: 'Internal Server Error'
    });
  }
};

exports.getSingleEnquiry = async (req, res) => {
  const { enquiry_uid } = req.query;
  try {

    if (!enquiry_uid) {
      prisma.$disconnect()
      return res.status(200).json({
        status: 'error',
        message: 'Enquiry UID is required'
      });
    }

    const singleContact = await prisma.enquiries.findFirst({
      where: {
        uuid: enquiry_uid
      },
    });

    if (!singleContact) {
      return res.status(200).json({
        status: 'error',
        message: 'Enquiry not found'
      });
    }

    const formattedData = {
      name: singleContact.name,
      email: singleContact.email,
      mobile: singleContact.mobile,
      message: singleContact.message,
      is_guest: singleContact.is_guest,
      id: singleContact.id?.toString(),
      user_id: singleContact.user_id ? singleContact.user_id.toString() : null,
    };

    prisma.$disconnect()
    return res.status(200).json({
      status: 'success',
      singleContact: formattedData
    });
  }
  catch (error) {
    logger.error(`Error while fetching single enquiry. Error: ${error.message}. File: enquiriesController-getSingleEnquiry`);
    return res.status(500).json({
      status: "error",
      message: "Internal server error"
    })
  }
};
