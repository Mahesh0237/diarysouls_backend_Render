function Diarysubscriptiontemplate({ type, name, message, link, amount, expiry_date }) {
    const app_url = process.env.MAIN_URL;
    const logo = `${process.env.API_URL}/uploads/logos/diarysouls_logo.png`;

    return `
        <div style="font-family: 'Arial', sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
            <!-- Header -->
            <div style="background-color: #044093; text-align: center; padding: 20px; color: #FFFFFF;">
                <img src="${logo}" alt="Diary Souls Logo" style="width: 100px; height: auto; margin-bottom: 10px;" />
                <h1 style="margin: 0; font-size: 20px; font-weight: bold;">${type}</h1>
            </div>
            
            <!-- Content -->
            <div style="padding: 25px; background-color: #ffffff;">
                <p style="font-size: 16px; color: #444;">Hello ${name},</p>
                <p style="font-size: 16px; color: #444;">${message}</p>

                <div style="background-color: #f9f9f9; padding: 15px; border-radius: 6px; margin: 20px 0;">
                    <p style="margin: 0; font-size: 15px; color: #333;"><strong>Amount Paid:</strong> ₹${amount}</p>
                    <p style="margin: 0; font-size: 15px; color: #333;"><strong>Expiry Date:</strong> ${expiry_date}</p>
                </div>

                <div style="text-align: center; margin: 30px 0;">
                    <a href="${link}" style="display: inline-block; background-color: #044093; color: #fff; text-decoration: none; padding: 12px 25px; border-radius: 4px; font-weight: 600;">Access Diary</a>
                </div>

                <p style="font-size: 15px; color: #444;">Thank you for subscribing to Diary Souls. We hope you enjoy this journey of soulful stories.</p>

                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />

                <p style="color: #999; font-size: 13px; text-align: center;">
                    If you have any questions, feel free to contact us at <a href="mailto:support@diarysouls.com" style="color: #044093; text-decoration: none;">support@diarysouls.com</a>.
                </p>
            </div>

            <!-- Footer -->
            <div style="background-color: #f5f5f5; color: #666; text-align: center; padding: 15px; font-size: 12px;">
                &copy; ${new Date().getFullYear()} Diary Souls. All rights reserved.
            </div>
        </div>
    `;
}

module.exports = Diarysubscriptiontemplate;
