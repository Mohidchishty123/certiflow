import { CanvasField, DatasetState, TemplateAsset } from '../types/certiflow';

/**
 * Generates a high-resolution (2000x1414 landscape A4) archival-grade sample certificate template
 * entirely client-side so users can immediately test the full workflow with zero external assets.
 */
export function createSampleTemplate(): TemplateAsset {
  const width = 2000;
  const height = 1414;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Warm archival parchment with Embers Foundry copper-iron border
  ctx.fillStyle = '#FAF6F1';
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient vignette
  const radial = ctx.createRadialGradient(
    width / 2,
    height / 2,
    300,
    width / 2,
    height / 2,
    1250
  );
  radial.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
  radial.addColorStop(1, 'rgba(218, 203, 190, 0.38)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  // Outer forged iron frame (#121110)
  ctx.strokeStyle = '#121110';
  ctx.lineWidth = 10;
  ctx.strokeRect(64, 64, width - 128, height - 128);

  // Inner molten copper double rule (#C5794B & #5D3827)
  ctx.strokeStyle = '#C5794B';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(86, 86, width - 172, height - 172);
  ctx.strokeStyle = '#5D3827';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(98, 98, width - 196, height - 196);

  // Corner architectural accents
  const drawCorner = (cx: number, cy: number, sx: number, sy: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.strokeStyle = '#121110';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 48);
    ctx.lineTo(0, 0);
    ctx.lineTo(48, 0);
    ctx.stroke();

    ctx.fillStyle = '#C5794B';
    ctx.beginPath();
    ctx.arc(14, 14, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawCorner(114, 114, 1, 1);
  drawCorner(width - 114, 114, -1, 1);
  drawCorner(114, height - 114, 1, -1);
  drawCorner(width - 114, height - 114, -1, -1);

  // Top CertiFlow emblem
  ctx.save();
  ctx.translate(width / 2, 215);
  ctx.fillStyle = '#121110';
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#C5794B';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#EDE3DA';
  ctx.font = '600 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A', 0, 2);
  ctx.restore();

  // Institution Name
  ctx.fillStyle = '#5D3827';
  ctx.font = '600 22px "Onest", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ALDERBROOK INSTITUTE OF TECHNOLOGY & DESIGN', width / 2, 294);

  // Main Certificate Title
  ctx.fillStyle = '#121110';
  ctx.font = '600 74px Georgia, serif';
  ctx.fillText('Certificate of Achievement', width / 2, 386);

  // Copper divider line
  ctx.strokeStyle = '#C5794B';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 190, 444);
  ctx.lineTo(width / 2 + 190, 444);
  ctx.stroke();

  // Intro line
  ctx.fillStyle = '#5D3827';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('This credential is proudly conferred upon', width / 2, 514);

  // Subtle rule under where recipient name sits
  ctx.strokeStyle = '#D4C3B4';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(360, 704);
  ctx.lineTo(width - 360, 704);
  ctx.stroke();

  // Program intro
  ctx.fillStyle = '#5D3827';
  ctx.font = '400 28px Georgia, serif';
  ctx.fillText('in recognition of distinguished completion of', width / 2, 774);

  // Bottom signature & date rules
  const sigY = 1175;
  ctx.strokeStyle = '#A89688';
  ctx.lineWidth = 1.5;

  // Left line (Date)
  ctx.beginPath();
  ctx.moveTo(270, sigY);
  ctx.lineTo(660, sigY);
  ctx.stroke();
  ctx.fillStyle = '#5D3827';
  ctx.font = '600 19px "Onest", sans-serif';
  ctx.fillText('DATE OF CONFERMENT', 465, sigY + 34);

  // Center Foundry Seal
  ctx.save();
  ctx.translate(width / 2, sigY - 12);
  ctx.fillStyle = '#121110';
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#C5794B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 64, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#EDE3DA';
  ctx.font = '600 13px "Onest", sans-serif';
  ctx.fillText('OFFICIAL SEAL', 0, -6);
  ctx.fillStyle = '#C5794B';
  ctx.font = '600 12px "Onest", sans-serif';
  ctx.fillText('EST. 1996', 0, 14);
  ctx.restore();

  // Right line (Director Signature)
  ctx.beginPath();
  ctx.moveTo(width - 660, sigY);
  ctx.lineTo(width - 270, sigY);
  ctx.stroke();
  ctx.fillStyle = '#5D3827';
  ctx.font = '600 19px "Onest", sans-serif';
  ctx.fillText('ACADEMIC DIRECTOR', width - 465, sigY + 34);

  return {
    name: 'Alderbrook_Honor_Certificate_A4.png',
    mimeType: 'image/png',
    sourceType: 'image',
    previewDataUrl: canvas.toDataURL('image/png'),
    naturalWidth: width,
    naturalHeight: height,
  };
}

/**
 * Generates a realistic transparent PNG signature overlay for testing static image overlays.
 */
export function createSampleSignatureDataUrl(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 140;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#1B2A4A';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Stylized calligraphic ink signature stroke
  ctx.beginPath();
  ctx.moveTo(52, 92);
  ctx.bezierCurveTo(75, 22, 128, 18, 118, 72);
  ctx.bezierCurveTo(110, 110, 152, 42, 178, 68);
  ctx.bezierCurveTo(192, 82, 212, 54, 232, 68);
  ctx.bezierCurveTo(256, 84, 275, 26, 290, 56);
  ctx.bezierCurveTo(304, 86, 338, 48, 368, 66);
  ctx.bezierCurveTo(388, 78, 412, 64, 434, 58);
  ctx.stroke();

  // Flourish underline
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(96, 108);
  ctx.quadraticCurveTo(240, 94, 392, 104);
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

export function createSampleDataset(): DatasetState {
  const headers = ['Roll_No', 'Full_Name', 'Program', 'Honors', 'Date'];
  const raw: Array<Record<string, string>> = [
    {
      Roll_No: 'AIT-2026-001',
      Full_Name: 'Amina Rahman',
      Program: 'Applied Data Science & Statistical Modeling',
      Honors: 'With Distinction',
      Date: 'November 25, 2026',
    },
    {
      Roll_No: 'AIT-2026-002',
      Full_Name: 'Dr. Maximilian Bartholomew Wellington-Smythe III',
      Program: 'Executive Fellowship in Computational Architecture & Urban Systems',
      Honors: 'Summa Cum Laude',
      Date: 'November 25, 2026',
    },
    {
      Roll_No: 'AIT-2026-003',
      Full_Name: 'Priya Subramanian',
      Program: 'Human-Centered Interaction Design',
      Honors: 'Dean’s Honor Roll',
      Date: 'November 25, 2026',
    },
    {
      Roll_No: 'AIT-2026-004',
      Full_Name: 'Mateo Alejandro Delgado-Vargas',
      Program: 'Sustainable Energy Systems Engineering',
      Honors: 'With Merit',
      Date: 'November 25, 2026',
    },
    {
      Roll_No: 'AIT-2026-005',
      Full_Name: 'Hannah Lindqvist',
      Program: 'Applied Data Science & Statistical Modeling',
      Honors: 'With Distinction',
      Date: 'November 25, 2026',
    },
    {
      Roll_No: 'AIT-2026-006',
      Full_Name: 'Kenji Takahashi',
      Program: 'Embedded Systems & Robotics',
      Honors: 'First Class Honors',
      Date: 'November 25, 2026',
    },
    {
      Roll_No: 'AIT-2026-007',
      Full_Name: 'Chioma Okafor-Eze',
      Program: 'Public Policy & Civic Analytics',
      Honors: 'Dean’s Honor Roll',
      Date: 'November 25, 2026',
    },
    {
      Roll_No: 'AIT-2026-008',
      Full_Name: 'Liam O’Connor',
      Program: 'Human-Centered Interaction Design',
      Honors: 'With Merit',
      Date: 'November 25, 2026',
    },
    {
      Roll_No: 'AIT-2026-009',
      Full_Name: 'Fatima Al-Mansoor',
      Program: 'Biomedical Informatics & Clinical Systems',
      Honors: 'Summa Cum Laude',
      Date: 'November 25, 2026',
    },
    {
      Roll_No: 'AIT-2026-010',
      Full_Name: 'Daniela Morales-Castellanos',
      Program: 'Sustainable Energy Systems Engineering',
      Honors: 'With Distinction',
      Date: 'November 25, 2026',
    },
    {
      Roll_No: 'AIT-2026-011',
      Full_Name: 'Samuel Mensah',
      Program: 'Embedded Systems & Robotics',
      Honors: 'With Merit',
      Date: 'November 25, 2026',
    },
    {
      Roll_No: 'AIT-2026-012',
      Full_Name: 'Elena Petrova',
      Program: 'Public Policy & Civic Analytics',
      Honors: 'First Class Honors',
      Date: 'November 25, 2026',
    },
  ];

  return {
    fileName: 'Graduating_Cohort_2026.xlsx',
    headers,
    rows: raw.map((values, idx) => ({
      id: `sample_row_${idx + 1}`,
      excluded: false,
      values,
    })),
    filterEmptyRows: true,
  };
}

export function createSampleFields(): CanvasField[] {
  const sigUrl = createSampleSignatureDataUrl();
  return [
    {
      id: 'field_full_name',
      kind: 'dynamic',
      label: 'Full_Name',
      columnKey: 'Full_Name',
      xPct: 0.16,
      yPct: 0.425,
      widthPct: 0.68,
      fontFamily: 'Playfair Display',
      fontSize: 78,
      color: '#121110',
      bold: true,
      italic: false,
      letterSpacing: 0.5,
      align: 'center',
      casing: 'original',
      autoFit: true,
      minFontSize: 28,
      opacity: 1,
    },
    {
      id: 'field_program',
      kind: 'dynamic',
      label: 'Program',
      columnKey: 'Program',
      xPct: 0.18,
      yPct: 0.59,
      widthPct: 0.64,
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 38,
      color: '#5D3827',
      bold: true,
      italic: false,
      letterSpacing: 0.2,
      align: 'center',
      casing: 'original',
      autoFit: true,
      minFontSize: 20,
      opacity: 1,
    },
    {
      id: 'field_honors',
      kind: 'dynamic',
      label: 'Honors',
      columnKey: 'Honors',
      xPct: 0.3,
      yPct: 0.66,
      widthPct: 0.4,
      fontFamily: 'Cormorant Garamond',
      fontSize: 34,
      color: '#C5794B',
      bold: false,
      italic: true,
      letterSpacing: 1,
      align: 'center',
      casing: 'original',
      autoFit: true,
      minFontSize: 18,
      opacity: 1,
    },
    {
      id: 'field_date',
      kind: 'dynamic',
      label: 'Date',
      columnKey: 'Date',
      xPct: 0.135,
      yPct: 0.785,
      widthPct: 0.195,
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 28,
      color: '#262522',
      bold: false,
      italic: false,
      letterSpacing: 0,
      align: 'center',
      casing: 'original',
      autoFit: true,
      minFontSize: 16,
      opacity: 1,
    },
    {
      id: 'field_roll_no',
      kind: 'dynamic',
      label: 'Roll_No',
      columnKey: 'Roll_No',
      xPct: 0.72,
      yPct: 0.088,
      widthPct: 0.2,
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 20,
      color: '#78716C',
      bold: false,
      italic: false,
      letterSpacing: 1.5,
      align: 'right',
      casing: 'uppercase',
      autoFit: true,
      minFontSize: 14,
      opacity: 0.85,
    },
    {
      id: 'field_signature',
      kind: 'image',
      label: 'Director Signature',
      imageDataUrl: sigUrl,
      imageAspectRatio: 480 / 140,
      xPct: 0.68,
      yPct: 0.758,
      widthPct: 0.18,
      heightPct: 0.074,
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 24,
      color: '#161614',
      bold: false,
      italic: false,
      letterSpacing: 0,
      align: 'center',
      casing: 'original',
      autoFit: false,
      minFontSize: 12,
      opacity: 0.92,
    },
  ];
}
