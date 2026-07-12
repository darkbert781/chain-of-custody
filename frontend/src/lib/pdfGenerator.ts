import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { format } from 'date-fns';
import { getEvidenceActor } from '@/lib/ic/actors';
import { parseMotokoTimestamp, parsePrincipalToString } from '@/lib/motokoUtils';

export async function exportLegalAffidavit(evidence: any, timeline: any[]) {
  // Create a new PDFDocument
  const pdfDoc = await PDFDocument.create();
  
  // Embed fonts
  const fontRegular = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  // Add a blank page
  let page = pdfDoc.addPage([595.28, 841.89]); // A4 size
  let { height, width } = page.getSize();
  const margin = 50;
  let cursorY = height - margin;

  const drawText = (text: string, font: any, size: number, color = rgb(0, 0, 0), x = margin) => {
    page.drawText(text, { x, y: cursorY, size, font, color });
    cursorY -= (size + 4);
  };

  const drawLine = () => {
    page.drawLine({
      start: { x: margin, y: cursorY },
      end: { x: width - margin, y: cursorY },
      thickness: 1,
      color: rgb(0.7, 0.7, 0.7),
    });
    cursorY -= 15;
  };

  const checkPageBreak = (neededSpace: number) => {
    if (cursorY - neededSpace < margin) {
      page = pdfDoc.addPage([595.28, 841.89]);
      cursorY = height - margin;
    }
  };

  // --- HEADER ---
  drawText("CHAIN OF CUSTODY LEGAL AFFIDAVIT", fontBold, 18);
  cursorY -= 10;
  drawText(`Document Generated: ${format(new Date(), 'PPpp')}`, fontRegular, 10, rgb(0.4, 0.4, 0.4));
  cursorY -= 10;
  drawLine();

  // --- EVIDENCE DETAILS ---
  drawText("EVIDENCE IDENTIFICATION", fontBold, 14);
  cursorY -= 5;
  drawText(`Case Number: ${evidence.caseNumber || 'N/A'}`, fontRegular, 12);
  drawText(`Evidence ID: ${evidence.id}`, fontRegular, 12);
  drawText(`Evidence Type: ${evidence.evidenceType} Protocol`, fontRegular, 12);
  drawText(`Description: ${evidence.description || 'N/A'}`, fontRegular, 12);
  
  cursorY -= 10;
  drawText("CRYPTOGRAPHIC HASH (SHA-256):", fontBold, 12);
  drawText(evidence.hash || 'NO HASH AVAILABLE', fontMono, 10, rgb(0.1, 0.1, 0.5));
  
  cursorY -= 15;

  // --- ORIGIN & CUSTODY ---
  drawText("COLLECTION & CUSTODY RECORD", fontBold, 14);
  cursorY -= 5;
  drawText(`Legal Authority: ${evidence.legalAuthority || 'N/A'}`, fontRegular, 12);
  drawText(`Collector Name: ${evidence.collectorName || 'N/A'}`, fontRegular, 12);
  drawText(`Original Owner ID: ${evidence.owner}`, fontMono, 10);
  drawText(`Current Custodian ID: ${evidence.currentCustodian}`, fontMono, 10);
  
  if (evidence.deviceMAC || evidence.deviceIP) {
    cursorY -= 10;
    drawText("TARGET INDICATORS:", fontBold, 12);
    if (evidence.deviceMAC) drawText(`MAC Address: ${evidence.deviceMAC}`, fontMono, 10);
    if (evidence.deviceIP) drawText(`IP Address: ${evidence.deviceIP}`, fontMono, 10);
  }

  cursorY -= 10;
  drawLine();

  // --- ACCESS & CUSTODY REQUESTS ---
  drawText("ACCESS & CUSTODY REQUESTS", fontBold, 14);
  cursorY -= 10;

  try {
    const actor = await getEvidenceActor();
    // Since getCustodyRequests currently fetches custody requests, we will list them here.
    // In a fully expanded implementation, a specific getEvidenceRequests(id) could be added to Motoko.
    const rawRequests = await actor.getCustodyRequests(evidence.id) as any[];
    
    if (rawRequests.length === 0) {
      drawText("No access/custody requests found.", fontRegular, 12, rgb(0.5, 0.5, 0.5));
      cursorY -= 10;
    } else {
      rawRequests.forEach((req: any) => {
        checkPageBreak(60);
        const reqType = req.requestType ? Object.keys(req.requestType)[0] : 'Unknown';
        const status = req.status ? Object.keys(req.status)[0] : 'Unknown';
        const dateObj = parseMotokoTimestamp(req.requestedAt);
        const dateStr = dateObj ? format(dateObj, 'PPpp') : 'Unknown Date';
        const requester = parsePrincipalToString(req.requester);
        
        drawText(`[${reqType.toUpperCase()}] Status: ${status} - ${dateStr}`, fontBold, 11);
        drawText(`Requester: ${req.requesterName} | ${requester.substring(0,20)}...`, fontMono, 9, rgb(0.3, 0.3, 0.3));
        drawText(`Justification: ${req.justification}`, fontRegular, 11);
        cursorY -= 10;
      });
    }
  } catch (err) {
    drawText("Error loading request history.", fontRegular, 12, rgb(0.8, 0.2, 0.2));
    cursorY -= 10;
  }

  drawLine();

  // --- TIMELINE OF EVENTS ---
  drawText("IMMUTABLE EVENT LOG", fontBold, 14);
  cursorY -= 10;

  if (timeline.length === 0) {
    drawText("No timeline events found for this evidence.", fontRegular, 12, rgb(0.5, 0.5, 0.5));
  } else {
    // Sort timeline chronologically (oldest first) for standard affidavit structure
    const sortedTimeline = [...timeline].sort((a, b) => {
        const timeA = typeof a.timestamp === 'bigint' ? Number(a.timestamp) / 1000000 : new Date(a.timestamp).getTime();
        const timeB = typeof b.timestamp === 'bigint' ? Number(b.timestamp) / 1000000 : new Date(b.timestamp).getTime();
        return timeA - timeB;
    });

    sortedTimeline.forEach((event, index) => {
      checkPageBreak(50);
      
      const tsNum = typeof event.timestamp === 'bigint' ? Number(event.timestamp) / 1000000 : new Date(event.timestamp).getTime();
      const dateStr = format(new Date(tsNum), 'PPpp');
      
      drawText(`[${index + 1}] ${event.actionType.toUpperCase()} - ${dateStr}`, fontBold, 11);
      drawText(`Actor: ${event.actorName || 'Unknown'} (${event.actor})`, fontMono, 9, rgb(0.3, 0.3, 0.3));
      drawText(`Details: ${event.details}`, fontRegular, 11);
      
      if (event.hashSnapshot) {
        drawText(`Hash Snapshot: ${event.hashSnapshot.substring(0,32)}...`, fontMono, 9, rgb(0.1, 0.5, 0.1));
      }
      cursorY -= 10;
    });
  }

  // --- FOOTER / ATTESTATION ---
  checkPageBreak(100);
  cursorY -= 20;
  drawLine();
  drawText("ATTESTATION", fontBold, 12);
  cursorY -= 5;
  drawText("This document is a cryptographically verifiable representation of the events", fontRegular, 10);
  drawText("logged immutably on the Internet Computer decentralized network.", fontRegular, 10);
  
  // Serialize the PDFDocument to bytes (a Uint8Array)
  const pdfBytes = await pdfDoc.save();

  // Trigger browser download
  const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Legal_Affidavit_${evidence.caseNumber || evidence.id}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
