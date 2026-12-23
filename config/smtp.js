import nodemailer from "nodemailer";

const transport=nodemailer.createTransport({
    host:process.env.SMTP_HOST,
    port:process.env.SMTP_PORT,
    secure:true,
    auth:{
        user:process.env.SMTP_USER,
        pass:process.env.SMTP_PASS,
    }
})

const sendSMTPEmail=async(to, subject, text)=>{
    try {
        
        const mailOptions={
            from :process.env.SMTP_USER,
            to,
            subject,
            text
        }

     const response=  await Transporter.sendEmail(mailOptions)
     console.log("Email send successfully!", response.messageId)


    } catch (error) {
        console.log("Error in sending email:", error)
    }
}

export default sendSMTPEmail;

