import fs from "node:fs";
import { NextResponse } from "next/server";
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium-min";

export const maxDuration = 60;

const CHROMIUM_PACK_URL =
  process.arch === "arm64"
    ? "https://github.com/Sparticuz/chromium/releases/download/v158.0.0/chromium-v158.0.0-pack.arm64.tar"
    : "https://github.com/Sparticuz/chromium/releases/download/v158.0.0/chromium-v158.0.0-pack.x64.tar";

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
    const body = await request.json();
    const html = typeof body?.html === "string" ? body.html : "";
    const rawFilename =
      typeof body?.filename === "string" ? body.filename : "JBC-Quotation.pdf";

    if (!html || html.length > 250000) {
      return NextResponse.json(
        { error: "Invalid quotation content." },
        { status: 400 }
      );
    }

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
  ${html}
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