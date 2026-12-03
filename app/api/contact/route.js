import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { portfolio } from "@/app/data/portfolio";
import { extractClientIp } from "@/app/lib/analyticsAuth";

const CONTACT_WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_IP = 5;
const rateBuckets = new Map();

function checkContactRateLimit(ip, now = Date.now()) {
  const entry = rateBuckets.get(ip);
  if (!entry || now - entry.start >= CONTACT_WINDOW_MS) {
    rateBuckets.set(ip, { start: now, count: 1 });
    return true;
  }
  if (entry.count >= MAX_REQUESTS_PER_IP) return false;
  entry.count += 1;
  return true;
}

function buildMailtoUrl({ name, email, message }) {
  const subject = encodeURIComponent(`Portfolio note from ${name}`);
  const body = encodeURIComponent(`From: ${name} (${email})\n\n${message}`);
  return `mailto:${portfolio.email}?subject=${subject}&body=${body}`;
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Honeypot silently accepts automated bot spam without delivering.
  if (typeof body?.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true, delivered: true });
  }

  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";

  if (!name || name.length > 80) {
    return NextResponse.json(
      { error: "Please enter your name (max 80 characters)." },
      { status: 400 },
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }
  if (message.length < 5 || message.length > 1500) {
    return NextResponse.json(
      { error: "Message should be between 5 and 1,500 characters." },
      { status: 400 },
    );
  }

  const headerList = await headers();
  const clientIp = extractClientIp(headerList);
  if (!checkContactRateLimit(clientIp)) {
    return NextResponse.json(
      { error: "Too many messages recently. Please try again later." },
      { status: 429 },
    );
  }

  const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const toEmail = process.env.CONTACT_TO_EMAIL?.trim() || portfolio.email;

  if (resendKey) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal: AbortSignal.timeout(8_000),
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Portfolio Contact <onboarding@resend.dev>",
          to: [toEmail],
          reply_to: email,
          subject: `Portfolio note from ${name}`,
          text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
        }),
      });
      if (response.ok) {
        return NextResponse.json({ ok: true, delivered: true });
      }
    } catch {
      // Fall through to webhook or mailto fallback.
    }
  }

  if (webhookUrl) {
    try {
      const text = `New portfolio note from **${name}** (${email}):\n${message}`;
      const response = await fetch(webhookUrl, {
        method: "POST",
        signal: AbortSignal.timeout(8_000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text, text }),
      });
      if (response.ok) {
        return NextResponse.json({ ok: true, delivered: true });
      }
    } catch {
      // Fall through to mailto fallback.
    }
  }

  return NextResponse.json({
    ok: true,
    delivered: false,
    mailtoUrl: buildMailtoUrl({ name, email, message }),
  });
}
