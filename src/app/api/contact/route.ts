import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

interface ContactPayload {
  name: string;
  email: string;
  phone?: string;
  city?: string;
  projectType: string;
  budget?: string;
  message: string;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<ContactPayload>;

    const name = body.name?.trim() ?? "";
    const email = body.email?.trim() ?? "";
    const phone = body.phone?.trim() ?? "";
    const city = body.city?.trim() ?? "";
    const projectType = body.projectType?.trim() || "Web App";
    const budget = body.budget?.trim() || "Not specified";
    const message = body.message?.trim() ?? "";

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Name, email, and project details are required." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = Number(process.env.SMTP_PORT || "587");
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const receiverEmail = process.env.CONTACT_RECEIVER_EMAIL || smtpUser;

    // If SMTP is not configured yet, log cleanly in dev and inform client
    if (!smtpHost || !smtpUser || !smtpPass || !receiverEmail) {
      console.info("[Antech Digital Enquiry - SMTP not configured yet]", {
        name,
        email,
        phone,
        city,
        projectType,
        budget,
        message,
      });

      return NextResponse.json(
        {
          ok: true,
          mode: "dev-preview",
          message:
            "Enquiry received! Configure SMTP_* variables in .env.local to deliver directly to your inbox.",
        },
        { status: 200 }
      );
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safePhone = escapeHtml(phone || "Not provided");
    const safeCity = escapeHtml(city || "Not provided");
    const safeType = escapeHtml(projectType);
    const safeBudget = escapeHtml(budget);
    const safeMessage = escapeHtml(message).replace(/\n/g, "<br />");

    await transporter.sendMail({
      from: `"Antech Digital Website" <${smtpUser}>`,
      to: receiverEmail,
      replyTo: email,
      subject: `New ${projectType} Enquiry from ${name} (${city || "Remote"})`,
      text: [
        `New Enquiry — antechdigital.com`,
        `Name: ${name}`,
        `Email: ${email}`,
        `Phone/WhatsApp: ${phone || "Not provided"}`,
        `City: ${city || "Not provided"}`,
        `Project Type: ${projectType}`,
        `Budget: ${budget}`,
        ``,
        `Message:`,
        message,
      ].join("\n"),
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #f8fafc; padding: 24px; border-radius: 12px;">
          <h2 style="margin: 0 0 16px; color: #38bdf8;">New Project Enquiry — Antech Digital</h2>
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr><td style="padding: 8px 0; color: #94a3b8;">Name</td><td style="padding: 8px 0; font-weight: bold;">${safeName}</td></tr>
            <tr><td style="padding: 8px 0; color: #94a3b8;">Email</td><td style="padding: 8px 0;">${safeEmail}</td></tr>
            <tr><td style="padding: 8px 0; color: #94a3b8;">Phone / WhatsApp</td><td style="padding: 8px 0;">${safePhone}</td></tr>
            <tr><td style="padding: 8px 0; color: #94a3b8;">City / Region</td><td style="padding: 8px 0;">${safeCity}</td></tr>
            <tr><td style="padding: 8px 0; color: #94a3b8;">Project Type</td><td style="padding: 8px 0; color: #fb923c; font-weight: bold;">${safeType}</td></tr>
            <tr><td style="padding: 8px 0; color: #94a3b8;">Budget</td><td style="padding: 8px 0;">${safeBudget}</td></tr>
          </table>
          <div style="margin-top: 16px; padding: 14px; background: #1e293b; border-radius: 8px; line-height: 1.5;">
            <div style="font-size: 12px; color: #94a3b8; margin-bottom: 6px;">Project Brief</div>
            <div>${safeMessage}</div>
          </div>
        </div>
      `,
    });

    return NextResponse.json(
      {
        ok: true,
        mode: "smtp",
        message: "Enquiry sent straight to our inbox! We'll reply within 24 hours.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[Contact API Error]", error);
    return NextResponse.json(
      { error: "Unable to send enquiry right now. Please try again shortly." },
      { status: 500 }
    );
  }
}
