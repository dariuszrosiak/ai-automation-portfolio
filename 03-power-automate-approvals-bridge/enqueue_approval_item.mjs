#!/usr/bin/env node
/**
 * Writes a validated, UTF-8 (no BOM) JSON item into the OneDrive Power Automate queue
 * to create a SharePoint list item and trigger an MS Teams Approval workflow.
 */

import fs from "node:fs";
import path from "node:path";

const ALLOWED_FORMATS = new Set(["Carousel", "Reel", "Post", "Stories"]);

/**
 * Converts intended Polish wall-clock datetime ("YYYY-MM-DD HH:MM") into the
 * UTC ISO string compensated for a UTC-08:00 SharePoint site timezone (+8h).
 */
export function toSharePointCompensatedUtc(localDateStr, localTimeStr, siteUtcOffsetHours = -8) {
  const [y, m, d] = localDateStr.split("-").map(Number);
  const [hh, mm] = localTimeStr.split(":").map(Number);
  const utcMs = Date.UTC(y, m - 1, d, hh - siteUtcOffsetHours, mm, 0);
  return new Date(utcMs).toISOString().replace(".000Z", "Z");
}

export function buildPayload(input) {
  if (!input.title || !input.copy || !input.ownerEmail || !input.approverEmail) {
    throw new Error("Missing required fields: title, copy, ownerEmail, approverEmail");
  }
  if (!ALLOWED_FORMATS.has(input.format)) {
    throw new Error(`Invalid format "${input.format}". Allowed: ${[...ALLOWED_FORMATS].join(", ")}`);
  }
  if (!/^https:\/\//i.test(input.mediaLink || "")) {
    throw new Error("mediaLink must be a valid https:// URI for the SharePoint Assets column");
  }

  return {
    title: input.title,
    publicationDate: toSharePointCompensatedUtc(input.date, input.time),
    copy: input.copy,
    ownerEmail: input.ownerEmail,
    format: input.format,
    status: input.status || "Planned",
    approverEmail: input.approverEmail,
    mediaLink: input.mediaLink,
  };
}

// Example CLI usage (dry-run if QUEUE_DIR is not set)
if (process.argv[1] && process.argv[1].endsWith("enqueue_approval_item.mjs")) {
  const payload = buildPayload({
    title: "Product Launch Carousel - Spring Collection",
    date: "2026-12-28",
    time: "18:00",
    copy: "Short hook line.\n\nMain product story without links.\n\n#examplebrand",
    ownerEmail: "owner@example.com",
    approverEmail: "approver@example.com",
    format: "Carousel",
    mediaLink: "https://tenant-my.sharepoint.com/personal/user_example_com/Documents/Teams_Assets/2026-12-28_Launch/",
  });

  const queueDir = process.env.POWER_AUTOMATE_QUEUE_DIR;
  if (queueDir) {
    const outPath = path.join(queueDir, `${Date.now()}_item.json`);
    fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), { encoding: "utf8" });
    console.log("Queued:", outPath);
  } else {
    console.log("Dry-run payload (set POWER_AUTOMATE_QUEUE_DIR to write file):");
    console.log(JSON.stringify(payload, null, 2));
  }
}
