import {Resend} from "resend";
export async function sendEmail(to:string,subject:string,html:string){if(!process.env.RESEND_API_KEY||!process.env.EMAIL_FROM)throw new Error("Email provider is not configured");const resend=new Resend(process.env.RESEND_API_KEY);return resend.emails.send({from:process.env.EMAIL_FROM,to,subject,html})}
