import { jsPDF } from 'jspdf';

export interface CertificateData {
  studentName: string;
  courseTitle: string;
  issueDate?: string;
  certificateId?: string;
}

const TEMPLATE_SRC = '/images/certificate-template.jpg';
let cachedTemplateImg: HTMLImageElement | null = null;

function loadTemplateImage(): Promise<HTMLImageElement> {
  if (cachedTemplateImg && cachedTemplateImg.complete && cachedTemplateImg.naturalWidth > 0) {
    return Promise.resolve(cachedTemplateImg);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedTemplateImg = img;
      resolve(img);
    };
    img.onerror = () => reject(new Error('Failed to load certificate template image.'));
    img.src = TEMPLATE_SRC;
  });
}

/**
 * Generate a unique credential verification ID for the certificate
 */
export function generateCertificateId(courseTitle: string): string {
  const prefix = 'CKX';
  const year = new Date().getFullYear();
  const slugPart =
    courseTitle
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 3)
      .toUpperCase() || 'MST';
  const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefix}-${year}-${slugPart}-${randomSuffix}`;
}

/**
 * Draws the official Strem Certificate template onto an HTML5 canvas
 * and overlays the student's full name, instructor signature, issue date, and verification ID.
 */
export async function drawCertificateToCanvas(
  canvas: HTMLCanvasElement,
  data: CertificateData
): Promise<void> {
  const { studentName, courseTitle, issueDate, certificateId } = data;

  const width = 2000;
  const height = 1414;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  try {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await document.fonts.ready;
    }
  } catch {}

  try {
    const templateImg = await loadTemplateImage();
    ctx.drawImage(templateImg, 0, 0, width, height);
  } catch {
    // Clean white fallback background if template image fails to load
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#1A1A1A';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, width - 96, height - 96);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // 1. Student Full Name (centered directly above the main horizontal line at ~57.6% height)
  const displayName = (studentName || 'Your Full Name').trim() || 'Your Full Name';
  let nameFontSize = 76;
  if (displayName.length > 22) nameFontSize = 64;
  if (displayName.length > 32) nameFontSize = 52;

  ctx.fillStyle = '#1E1A1B';
  ctx.font = `600 ${nameFontSize}px "Cormorant Garamond", "Georgia", serif`;
  ctx.fillText(displayName, width / 2, height * 0.556, width * 0.62);

  // 2. Instructor Signature (centered above the bottom-left INSTRUCTOR line)
  const instructorCenterX = width * 0.256;
  const bottomFieldY = height * 0.836;
  ctx.fillStyle = '#1E1A1B';
  ctx.font = '400 54px "Allura", "Brush Script MT", cursive';
  ctx.fillText('Anisha Arthur', instructorCenterX, bottomFieldY, width * 0.24);

  // 3. Date of Issuance (centered above the bottom-right DATE line)
  const dateCenterX = width * 0.744;
  const formattedDate =
    issueDate ||
    new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  ctx.fillStyle = '#1E1A1B';
  ctx.font = '600 28px "DM Sans", "Segoe UI", sans-serif';
  ctx.fillText(formattedDate, dateCenterX, bottomFieldY - 4, width * 0.24);

  // 4. Course Title & Verification ID (subtly placed along the bottom inner margin)
  const certId = certificateId || generateCertificateId(courseTitle);
  const footerMeta = [
    courseTitle ? courseTitle.trim() : '',
    `ID: ${certId}`
  ]
    .filter(Boolean)
    .join('  •  ');

  ctx.fillStyle = '#4A4A4A';
  ctx.font = '500 18px "DM Sans", "Segoe UI", sans-serif';
  ctx.fillText(footerMeta, width / 2, height * 0.935, width * 0.82);
}

/**
 * Download the generated certificate as a crisp A4 Landscape PDF document
 */
export async function downloadCertificatePDF(data: CertificateData): Promise<void> {
  const canvas = document.createElement('canvas');
  await drawCertificateToCanvas(canvas, data);

  const imgData = canvas.toDataURL('image/png', 1.0);

  // Create A4 Landscape PDF (297mm x 210mm)
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true
  });

  pdf.addImage(imgData, 'PNG', 0, 0, 297, 210, undefined, 'FAST');

  const cleanStudent = (data.studentName || 'Student').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanCourse = (data.courseTitle || 'Masterclass').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Strem_Certificate_${cleanStudent}_${cleanCourse}.pdf`;

  pdf.save(filename);
}
