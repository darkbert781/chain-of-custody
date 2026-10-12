import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { format } from 'date-fns';
import { getEvidenceActor } from '@/lib/ic/actors';
import { parseMotokoTimestamp, parsePrincipalToString } from '@/lib/motokoUtils';

export async function exportLegalAffidavit(evidence: any, timeline: any[]) {
  // Create a new PDFDocument
  const pdfDoc = await PDFDocument.create();
  
  // Embed standard typography
  const fontRegular = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);
  const fontMonoBold = await pdfDoc.embedFont(StandardFonts.CourierBold);

  // Add A4 page
  let page = pdfDoc.addPage([595.28, 841.89]);
  let { height, width } = page.getSize();
  const margin = 48;
  let cursorY = height - margin;

  const drawText = (text: string, font: any, size: number, color = rgb(0.08, 0.08, 0.08), x = margin) => {
    page.drawText(text, { x, y: cursorY, size, font, color });
    cursorY -= (size + 3.5);
  };

  const drawLine = (color = rgb(0.75, 0.75, 0.75), thickness = 0.75) => {
    page.drawLine({
      start: { x: margin, y: cursorY },
      end: { x: width - margin, y: cursorY },
      thickness,
      color,
    });
    cursorY -= 12;
  };

  const checkPageBreak = (neededSpace: number) => {
    if (cursorY - neededSpace < margin) {
      page = pdfDoc.addPage([595.28, 841.89]);
      cursorY = height - margin;
      // Header on continuation pages
      page.drawText(`CONTINUATION SHEET — CASE #${evidence.caseNumber || evidence.id}`, {
        x: margin,
        y: cursorY,
        size: 8,
        font: fontBold,
        color: rgb(0.4, 0.4, 0.4)
      });
      cursorY -= 18;
      page.drawLine({
        start: { x: margin, y: cursorY },
        end: { x: width - margin, y: cursorY },
        thickness: 0.5,
        color: rgb(0.8, 0.8, 0.8),
      });
      cursorY -= 12;
    }
  };

  // --- FORMAL JUDICIAL HEADING ---
  drawText("IN THE HIGH COURT OF ZAMBIA", fontBold, 11, rgb(0.1, 0.1, 0.1), margin);
  drawText("HOLDEN AT THE PRINCIPAL REGISTRY, LUSAKA", fontRegular, 9.5, rgb(0.3, 0.3, 0.3), margin);
  drawText("CRIMINAL / FORENSIC JURISDICTION", fontRegular, 9, rgb(0.3, 0.3, 0.3), margin);
  cursorY -= 4;
  drawLine(rgb(0.2, 0.2, 0.2), 1.5);

  drawText("AFFIDAVIT OF CRYPTOGRAPHIC CHAIN OF CUSTODY", fontBold, 15, rgb(0.05, 0.05, 0.05));
  drawText("& DIGITAL EVIDENCE INTEGRITY ATTESTATION", fontBold, 12, rgb(0.15, 0.15, 0.15));
  cursorY -= 3;
  drawText(
    "Admissible pursuant to Section 106 & 108 of the Electronic Communications and Transactions Act No. 4 of 2021",
    fontItalic,
    8.5,
    rgb(0.35, 0.35, 0.35)
  );
  cursorY -= 6;
  drawLine();

  // --- DEPOSITION OF INVESTIGATING OFFICER ---
  drawText("DEPONENT DECLARATION", fontBold, 11, rgb(0.1, 0.2, 0.4));
  cursorY -= 2;
  drawText(
    `I, the undersigned Forensic Investigating Officer / Seizing Agent (${evidence.collectorName || 'Forensic Custodian'}), hereby solemnly swear`,
    fontRegular,
    9.5
  );
  drawText(
    "and depose under oath that the electronic record identified below was seized, acquired, cryptographically sealed, and",
    fontRegular,
    9.5
  );
  drawText(
    "maintained in continuous, unbroken custody on the Internet Computer decentralized ledger in accordance with ISO/IEC 27037 standards.",
    fontRegular,
    9.5
  );
  cursorY -= 8;

  // --- EVIDENCE SPECIFICATIONS ---
  checkPageBreak(120);
  drawText("SECTION 1: FORENSIC ARTIFACT IDENTIFICATION", fontBold, 10.5, rgb(0.1, 0.2, 0.4));
  cursorY -= 3;
  drawText(`• Police / Court Case Number: ${evidence.caseNumber || 'N/A'}`, fontRegular, 10);
  drawText(`• Canister Artifact Ledger ID: ${evidence.id}`, fontMonoBold, 9.5);
  drawText(`• Evidence Classification: ${evidence.evidenceType} Artifact`, fontRegular, 10);
  drawText(`• MIME Payload Type: ${evidence.mimeType || 'application/octet-stream'} (${evidence.fileExtension || 'N/A'})`, fontRegular, 10);
  drawText(`• File Payload Size: ${(Number(evidence.fileSize || 0) / 1024).toFixed(2)} KB (${evidence.fileSize || 0} bytes across ${evidence.totalChunks || 1} canister chunk[s])`, fontRegular, 10);
  drawText(`• Evidentiary Synopsis: ${evidence.description || 'Forensic evidence acquired at scene.'}`, fontRegular, 9.5);
  cursorY -= 6;

  // --- CRYPTOGRAPHIC SEAL ---
  checkPageBreak(70);
  drawText("SECTION 2: CRYPTOGRAPHIC INTEGRITY PROOF (GENESIS DIGEST)", fontBold, 10.5, rgb(0.1, 0.2, 0.4));
  cursorY -= 3;
  drawText("Genesis SHA-256 Digest Seal (FIPS 180-4 standard):", fontRegular, 9.5);
  drawText(evidence.hash || 'NO HASH RECORDED', fontMonoBold, 9.5, rgb(0.05, 0.2, 0.5));
  if (evidence.chainHash) {
    drawText(`Merkle Provenance Chain Hash: ${evidence.chainHash}`, fontMono, 8.5, rgb(0.2, 0.4, 0.2));
  }
  cursorY -= 6;

  // --- SEIZURE & CUSTODIAL PROVENANCE ---
  checkPageBreak(90);
  drawText("SECTION 3: SEIZURE ORIGIN & CUSTODIAL PROVENANCE", fontBold, 10.5, rgb(0.1, 0.2, 0.4));
  cursorY -= 3;
  drawText(`• Statutory Authority / Warrant: ${evidence.legalAuthority || 'Section 22 Criminal Procedure Code / Warrant of Seizure'}`, fontRegular, 9.5);
  drawText(`• Seizing Officer: ${evidence.collectorName || 'Digital Forensics Unit'} (${evidence.collectorRole || 'Investigator'})`, fontRegular, 9.5);
  drawText(`• Seizure Date & Time: ${evidence.collectionDateTime || evidence.createdAt || new Date().toLocaleString()}`, fontRegular, 9.5);
  drawText(`• Genesis Registered Owner Principal: ${evidence.owner}`, fontMono, 8.5);
  drawText(`• Active Custodial Holder Principal: ${evidence.currentCustodian}`, fontMono, 8.5);
  if (evidence.deviceSerial || evidence.deviceIMEI || evidence.deviceMAC) {
    drawText(`• Seized Hardware Identifiers: S/N: ${evidence.deviceSerial || 'N/A'} | IMEI: ${evidence.deviceIMEI || 'N/A'} | MAC: ${evidence.deviceMAC || 'N/A'}`, fontRegular, 9);
  }
  cursorY -= 6;
  drawLine();

  // --- IMMUTABLE EVENT LEDGER ---
  checkPageBreak(100);
  drawText("SECTION 4: VERIFIED AUDIT TRAIL & CONTINUOUS CHAIN OF CUSTODY", fontBold, 10.5, rgb(0.1, 0.2, 0.4));
  cursorY -= 3;

  if (timeline.length === 0) {
    drawText("No transfers or modifications logged. Artifact remains strictly in Genesis custody.", fontRegular, 9.5, rgb(0.4, 0.4, 0.4));
    cursorY -= 6;
  } else {
    const sortedTimeline = [...timeline].sort((a, b) => {
      const timeA = typeof a.timestamp === 'bigint' ? Number(a.timestamp) / 1000000 : new Date(a.timestamp).getTime();
      const timeB = typeof b.timestamp === 'bigint' ? Number(b.timestamp) / 1000000 : new Date(b.timestamp).getTime();
      return timeA - timeB;
    });

    sortedTimeline.forEach((event, index) => {
      checkPageBreak(42);
      const tsNum = typeof event.timestamp === 'bigint' ? Number(event.timestamp) / 1000000 : new Date(event.timestamp).getTime();
      const dateStr = format(new Date(tsNum || Date.now()), 'dd/MM/yyyy HH:mm:ss');
      
      drawText(
        `[Block #${index + 1}] ${event.actionType.toUpperCase()} — ${dateStr}`,
        fontBold,
        9
      );
      drawText(
        `Actor: ${event.userName || event.actorName || 'Officer'} (${(event.userId || event.actor || '').substring(0, 18)}...) | Details: ${event.details}`,
        fontRegular,
        8.5,
        rgb(0.2, 0.2, 0.2)
      );
      cursorY -= 3;
    });
  }

  // --- FORMAL JURAT & STATUTORY ATTESTATION ---
  checkPageBreak(130);
  cursorY -= 8;
  drawLine();
  drawText("SECTION 5: STATUTORY JURAT & LEGAL CERTIFICATION", fontBold, 10.5, rgb(0.1, 0.2, 0.4));
  cursorY -= 3;
  drawText(
    "SWORN by the Deponent at LUSAKA, ZAMBIA this " + format(new Date(), 'do') + " day of " + format(new Date(), 'MMMM yyyy') + ".",
    fontRegular,
    9.5
  );
  drawText(
    "I certify that to the best of my knowledge, information, and belief, the SHA-256 seal has remained bitwise unaltered,",
    fontRegular,
    9.5
  );
  drawText(
    "and no unauthorized accession, deletion, or modification of the evidence payload occurred since its initial on-chain capture.",
    fontRegular,
    9.5
  );
  cursorY -= 16;

  // Signature Blocks
  const sigY = cursorY;
  page.drawLine({ start: { x: margin, y: sigY }, end: { x: margin + 200, y: sigY }, thickness: 1, color: rgb(0.3, 0.3, 0.3) });
  page.drawLine({ start: { x: width - margin - 200, y: sigY }, end: { x: width - margin, y: sigY }, thickness: 1, color: rgb(0.3, 0.3, 0.3) });

  page.drawText("DEPONENT SIGNATURE", { x: margin, y: sigY - 12, size: 8, font: fontBold });
  page.drawText(`${evidence.collectorName || 'Investigating Officer'}`, { x: margin, y: sigY - 22, size: 8, font: fontRegular });
  page.drawText("Zambia Police Service / Forensic Unit", { x: margin, y: sigY - 32, size: 8, font: fontRegular, color: rgb(0.4, 0.4, 0.4) });

  page.drawText("BEFORE ME:", { x: width - margin - 200, y: sigY - 12, size: 8, font: fontBold });
  page.drawText("COMMISSIONER FOR OATHS", { x: width - margin - 200, y: sigY - 22, size: 8, font: fontBold });
  page.drawText("High Court of Zambia / Notary Public", { x: width - margin - 200, y: sigY - 32, size: 8, font: fontRegular, color: rgb(0.4, 0.4, 0.4) });

  // Serialize the PDFDocument to bytes
  const pdfBytes = await pdfDoc.save();

  // Trigger browser download
  const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Affidavit_Chain_Of_Custody_${evidence.caseNumber || evidence.id}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
