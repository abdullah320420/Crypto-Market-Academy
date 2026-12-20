
require("dotenv").config();

const sendEmail = require("./emailService");

async function testEmail() {
  try {
    await sendEmail({
      to: process.env.EMAIL_USER,
      subject: "Crypto Market Academy SMTP Test",
      text: "Gmail SMTP is working successfully!",
    });

    console.log("Test email sent successfully!");
  } catch (error) {
    console.error("Email test failed:", error.message);
  }
}

testEmail();
