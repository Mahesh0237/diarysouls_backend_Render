const nodemailer = require("nodemailer");

function sendMailer({ toEmail, subject, text }) {
    // Create a transporter object
    const transporter = nodemailer.createTransport({
        host: 'smtp-relay.brevo.com',
        port: 587,
        secure: false, // use TLS instead of SSL for port 587
        auth: {
            user: process.env.SMTP_USER, // Set environment variables for sensitive info
            pass: process.env.SMTP_PASS,
        }

    });

    // Configure the mailOptions object
    const mailOptions = {
        from: '"Diary Souls" <noreply@diarysouls.com>',
        to: toEmail,
        subject: subject,
        html: text
    };

    // Send the email
    transporter.sendMail(mailOptions, function (error, info) {
        if (error) {
            console.error('Error:', error);
        } else {
            console.log('Email sent:', info.response); // Log success
        }
    });
}

module.exports = sendMailer;