import fs from "node:fs";
import { NextResponse } from "next/server";
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium-min";

export const maxDuration = 60;

const CHROMIUM_PACK_URL =
  process.arch === "arm64"
    ? "https://github.com/Sparticuz/chromium/releases/download/v158.0.0/chromium-v158.0.0-pack.arm64.tar"
    : "https://github.com/Sparticuz/chromium/releases/download/v158.0.0/chromium-v158.0.0-pack.x64.tar";

// Simple in-memory per-IP throttle (max 15 PDFs per minute per IP)
const pdfRateMap = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const windowMs = 60_000;
  const recent = (pdfRateMap.get(ip) || []).filter((t) => now - t < windowMs);
  if (recent.length >= 15) return true;
  recent.push(now);
  pdfRateMap.set(ip, recent);
  return false;
}

function sanitizeQuotationHtml(rawHtml) {
  return rawHtml
    .replace(/<(script|iframe|object|embed|form|meta|link|base)[\s\S]*?>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|iframe|object|embed|form|meta|link|base)[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*["']\s*(javascript:|data:|file:)[^"']*["']/gi, "");
}

function findLocalBrowserPath() {
  if (process.env.CHROME_EXECUTABLE_PATH) {
    return process.env.CHROME_EXECUTABLE_PATH;
  }

  const candidates =
    process.platform === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
          `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
          "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
          "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
        ]
      : process.platform === "darwin"
      ? [
          "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
          "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        ]
      : [
          "/usr/bin/google-chrome",
          "/usr/bin/chromium-browser",
          "/usr/bin/chromium",
        ];

  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

export async function POST(request) {
  let browser;
  try {
    const forwardedFor = request.headers.get("x-forwarded-for") || "";
    const clientIp = forwardedFor.split(",")[0].trim() || "unknown";
    if (isRateLimited(clientIp)) {
      return NextResponse.json(
        { error: "অনেক বেশি PDF অনুরোধ করা হয়েছে। ১ মিনিট পর আবার চেষ্টা করুন।" },
        { status: 429 }
      );
    }

    const body = await request.json();
    const rawHtml = typeof body?.html === "string" ? body.html : "";
    const rawFilename =
      typeof body?.filename === "string" ? body.filename : "JBC-Quotation.pdf";

    if (
      !rawHtml ||
      rawHtml.length > 150000 ||
      !rawHtml.includes('id="printable-quotation"')
    ) {
      return NextResponse.json(
        { error: "Invalid quotation content." },
        { status: 400 }
      );
    }

    const cleanHtml = sanitizeQuotationHtml(rawHtml);

    const safeFilename =
      rawFilename
        .replace(/[^\w\u0980-\u09FF.-]+/g, "-")
        .replace(/^-+|-+$/g, "") || "JBC-Quotation.pdf";

    const isServerless = Boolean(
      process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
    );

    if (isServerless) {
      browser = await puppeteer.launch({
        args: chromium.args,
        executablePath: await chromium.executablePath(CHROMIUM_PACK_URL),
        headless: true,
      });
    } else {
      const localExe = findLocalBrowserPath();
      if (!localExe) {
        return NextResponse.json(
          { error: "Local Chrome or Edge browser not found." },
          { status: 500 }
        );
      }
      browser = await puppeteer.launch({
        executablePath: localExe,
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
      });
    }

    const page = await browser.newPage();

    // Block all outbound network requests except Google Fonts (prevents SSRF)
    await page.setRequestInterception(true);
    page.on("request", (req) => {
      const url = req.url();
      if (
        url.startsWith("data:") ||
        url.startsWith("about:") ||
        url.startsWith("https://fonts.googleapis.com/") ||
        url.startsWith("https://fonts.gstatic.com/")
      ) {
        req.continue();
      } else {
        req.abort();
      }
    });

    const documentHtml = `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&display=swap');
    @page {
      size: A4 portrait;
      margin: 10mm;
    }
    * {
      box-sizing: border-box;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: 'Noto Sans Bengali', Arial, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    #printable-quotation {
      border: none !important;
      border-radius: 0 !important;
      padding: 0 !important;
      font-family: 'Noto Sans Bengali', Arial, sans-serif !important;
    }
  </style>
</head>
<body>
  ${cleanHtml}
</body>
</html>`;

    await page.setContent(documentHtml, { waitUntil: "networkidle0" });
    await page.evaluateHandle("document.fonts.ready");

    const pdfUint8 = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "10mm",
        right: "10mm",
        bottom: "10mm",
        left: "10mm",
      },
    });

    const encodedFilename = encodeURIComponent(safeFilename);

    return new Response(Buffer.from(pdfUint8), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="JBC-Quotation.pdf"; filename*=UTF-8''${encodedFilename}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Quotation PDF generation failed:", error);
    return NextResponse.json(
      { error: "PDF তৈরি করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}