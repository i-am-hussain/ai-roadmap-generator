import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { SavedItem } from "./types";
import type { Roadmap } from "./schemas";

/**
 * Direct PDF rendering (no headless browser) so the export works on a plain Node runtime.
 * Content is laid out in a single flowing column with automatic page breaks.
 */

const PAGE_WIDTH = 595.28; // A4
const PAGE_HEIGHT = 841.89;
const MARGIN = 52;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

const INK = rgb(0.09, 0.1, 0.12);
const MUTED = rgb(0.38, 0.4, 0.44);
const ACCENT = rgb(0.31, 0.42, 0.05);
const DARK = rgb(0.15, 0.17, 0.21);
const RULE = rgb(0.85, 0.86, 0.87);
const ACCENT_BG = rgb(0.31, 0.42, 0.05, 0.05);
const SOFT = rgb(0.96, 0.97, 0.95);
const BG = rgb(0.98, 0.98, 0.97);
const ACCENT_LIGHT = rgb(0.31, 0.42, 0.05, 0.1);

/** pdf-lib's standard fonts only encode WinAnsi; drop anything outside it. */
function clean(value: string): string {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00a0/g, " ")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g, "");
}

class Writer {
  doc!: PDFDocument;
  page!: PDFPage;
  regular!: PDFFont;
  bold!: PDFFont;
  italic!: PDFFont;
  y = PAGE_HEIGHT - MARGIN;
  pageNumber = 0;

  static async create(): Promise<Writer> {
    const writer = new Writer();
    writer.doc = await PDFDocument.create();
    writer.regular = await writer.doc.embedFont(StandardFonts.Helvetica);
    writer.bold = await writer.doc.embedFont(StandardFonts.HelveticaBold);
    writer.italic = await writer.doc.embedFont(StandardFonts.HelveticaOblique);
    writer.addPage();
    return writer;
  }

  addPage() {
    this.page = this.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    this.pageNumber += 1;
    this.y = PAGE_HEIGHT - MARGIN;
  }

  ensure(space: number) {
    if (this.y - space < MARGIN + 24) this.addPage();
  }

  space(value: number) {
    this.y -= value;
  }

  wrap(text: string, font: PDFFont, size: number, width = CONTENT_WIDTH): string[] {
    const words = clean(text).split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let line = "";

    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= width) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);

      // A single word longer than the column (e.g. a URL) is broken by character.
      if (font.widthOfTextAtSize(word, size) > width) {
        let chunk = "";
        for (const char of word) {
          if (font.widthOfTextAtSize(chunk + char, size) > width) {
            lines.push(chunk);
            chunk = char;
          } else {
            chunk += char;
          }
        }
        line = chunk;
      } else {
        line = word;
      }
    }
    if (line) lines.push(line);
    return lines.length ? lines : [""];
  }

  paragraph(
    text: string,
    options: {
      font?: PDFFont;
      size?: number;
      color?: ReturnType<typeof rgb>;
      lineHeight?: number;
      indent?: number;
      gap?: number;
    } = {},
  ) {
    const font = options.font ?? this.regular;
    const size = options.size ?? 10;
    const color = options.color ?? INK;
    const lineHeight = options.lineHeight ?? size * 1.45;
    const indent = options.indent ?? 0;
    const width = CONTENT_WIDTH - indent;

    for (const line of this.wrap(text, font, size, width)) {
      this.ensure(lineHeight);
      this.page.drawText(line, { x: MARGIN + indent, y: this.y, size, font, color });
      this.y -= lineHeight;
    }
    if (options.gap) this.y -= options.gap;
  }

  bullet(text: string, options: { size?: number; color?: ReturnType<typeof rgb> } = {}) {
    const size = options.size ?? 10;
    this.ensure(size * 1.45);
    this.page.drawText("-", { x: MARGIN + 2, y: this.y, size, font: this.bold, color: ACCENT });
    this.paragraph(text, { size, indent: 14, color: options.color ?? INK });
  }

  sectionTitle(title: string) {
    this.ensure(40);
    this.space(12);
    this.page.drawText(clean(title.toUpperCase()), {
      x: MARGIN,
      y: this.y,
      size: 9.5,
      font: this.bold,
      color: ACCENT,
    });
    // Add accent underline
    this.page.drawRectangle({
      start: { x: MARGIN, y: this.y - 1 },
      end: { x: MARGIN + 60, y: this.y },
      thickness: 3,
      color: ACCENT,
    });
    this.y -= 8;
    this.page.drawLine({
      start: { x: MARGIN, y: this.y },
      end: { x: PAGE_WIDTH - MARGIN, y: this.y },
      thickness: 0.5,
      color: RULE,
    });
    // Bottom page accent bar
    this.page.drawLine({
      start: { x: MARGIN, y: MARGIN - 4 },
      end: { x: PAGE_WIDTH - MARGIN, y: MARGIN - 4 },
      thickness: 1,
      color: ACCENT,
    });
    // Add decorative top accent line
    this.page.drawLine({
      start: { x: MARGIN, y: PAGE_HEIGHT - MARGIN },
      end: { x: PAGE_WIDTH - MARGIN, y: PAGE_HEIGHT - MARGIN },
      thickness: 1.5,
      color: ACCENT,
    });
    this.y -= 14;
  }

  subheading(title: string, meta?: string) {
    this.ensure(34);
    this.space(8);
    this.paragraph(title, { font: this.bold, size: 12.5, color: INK });
    if (meta) {
      this.paragraph(meta, { size: 8.5, color: MUTED, lineHeight: 12 });
    }
    this.space(3);
  }

  card(title: string, body: string, meta?: string) {
    const lines = this.wrap(body, this.regular, 9.5, CONTENT_WIDTH - 24);
    const titleLines = this.wrap(title, this.bold, 10.5, CONTENT_WIDTH - 24);
    const height = 14 + titleLines.length * 14 + lines.length * 13 + (meta ? 12 : 0);
    this.ensure(height + 10);

    const top = this.y + 4;
    this.page.drawRectangle({
      x: MARGIN,
      y: top - height,
      width: CONTENT_WIDTH,
      height,
      color: BG,
    });
    this.page.drawRectangle({ x: MARGIN, y: top - height, width: 2.5, height, color: ACCENT });
    this.page.drawRectangle({ x: MARGIN + 2, y: top - height + 2, width: CONTENT_WIDTH - 4, height: height - 4, color: ACCENT_LIGHT, borderRadius: 4 });

    this.y = top - 14;
    for (const line of titleLines) {
      this.page.drawText(line, { x: MARGIN + 12, y: this.y, size: 10.5, font: this.bold, color: INK });
      this.y -= 14;
    }
    for (const line of lines) {
      this.page.drawText(line, { x: MARGIN + 12, y: this.y, size: 9.5, font: this.regular, color: INK });
      this.y -= 13;
    }
    if (meta) {
      this.page.drawText(clean(meta), { x: MARGIN + 12, y: this.y, size: 8.5, font: this.italic, color: MUTED });
      this.y -= 4;
    }
    this.y = top - height - 10;
  }

  task(done: boolean, title: string, detail: string, hours: number) {
    this.ensure(30);
    const size = 9.5;
    const boxY = this.y - 1;
    this.page.drawRectangle({
      x: MARGIN,
      y: boxY,
      width: 8,
      height: 8,
      borderColor: ACCENT,
      borderWidth: 1,
      color: done ? ACCENT : BG,
    });
    if (done) {
      this.page.drawText("✓", { x: MARGIN + 1.6, y: boxY + 2, size: 7, font: this.bold, color: BG });
    } else {
      this.page.drawText("○", { x: MARGIN + 1.6, y: boxY + 2, size: 7, font: this.bold, color: MUTED });
    }

    const titleWidth = CONTENT_WIDTH - 20;
    for (const line of this.wrap(title, this.bold, size, titleWidth)) {
      this.page.drawText(line, { x: MARGIN + 15, y: this.y, size, font: this.bold, color: INK });
      this.y -= 13;
    }
    for (const line of this.wrap(detail, this.regular, 9, titleWidth)) {
      this.page.drawText(line, { x: MARGIN + 15, y: this.y, size: 9, font: this.regular, color: MUTED });
      this.y -= 12;
    }
    this.page.drawText(`${hours}h`, { x: PAGE_WIDTH - MARGIN - 22, y: this.y + 10, size: 8.5, font: this.regular, color: MUTED });
    this.space(4);
  }

  footer(label: string) {
    const pages = this.doc.getPages();
    pages.forEach((page, index) => {
      page.drawLine({
        start: { x: MARGIN, y: MARGIN + 12 },
        end: { x: PAGE_WIDTH - MARGIN, y: MARGIN + 12 },
        thickness: 0.5,
        color: RULE,
      });
      page.drawText(clean(label), { x: MARGIN, y: MARGIN - 2, size: 7.5, font: this.regular, color: MUTED });
      const pageLabel = `Page ${index + 1} of ${pages.length}`;
      const width = this.regular.widthOfTextAtSize(pageLabel, 7.5);
      page.drawText(pageLabel, { x: PAGE_WIDTH - MARGIN - width, y: MARGIN - 2, size: 7.5, font: this.regular, color: MUTED });
    });
  }

  async save(): Promise<Uint8Array> {
    return this.doc.save();
  }
}

function roadmapSections(w: Writer, roadmap: Roadmap, progress: Record<string, boolean>) {
  w.sectionTitle("Outcomes");
  // Left accent bar
  this.page.drawRectangle({ x: MARGIN - 3, y: this.y, width: 3, height: 24, color: ACCENT });
  // Add decorative left bar
  this.page.drawRectangle({ x: MARGIN - 4, y: this.y, width: 4, height: 30, color: ACCENT });
  roadmap.outcomes.forEach((outcome) => w.bullet(outcome));

  w.sectionTitle("The plan");
  // Phase indicator line
  this.page.drawLine({ x: MARGIN, y: this.y + 10, x1: MARGIN + 80, y1: this.y + 10, thickness: 1, color: ACCENT });
  // Phase header box
  this.page.drawRectangle({
    x: MARGIN - 4,
    y: this.y + 6,
    width: 4,
    height: phase.duration.length * 3 + 12,
    color: ACCENT,
  });
  roadmap.phases.forEach((phase, phaseIndex) => {
    const objectives = phase.objectives ?? [];
    const skills = phase.skills ?? [];
    const tasks = phase.tasks ?? [];
    const resources = phase.resources ?? [];

    w.subheading(
      `Phase ${phaseIndex + 1}: ${phase.title}`,
      `${phase.duration} | ${phase.focus}`,
    );

    if (objectives.length) {
      w.paragraph("Objectives", { font: w.bold, size: 9, color: MUTED });
      objectives.forEach((objective) => w.bullet(objective, { size: 9.5 }));
      w.space(4);
    }

    if (skills.length) w.paragraph(`Skills: ${skills.join(", ")}`, { size: 9, color: MUTED, gap: 6 });

    tasks.forEach((task, taskIndex) => {
      w.task(Boolean(progress[`${phase.id}:${taskIndex}`]), task.title, task.detail, task.hours);
    });

    resources.forEach((resource) => {
      w.card(
        `${resource.title} (${resource.type}, ${resource.provider})`,
        resource.why,
        resource.url || undefined,
      );
    });

    if (phase.project) {
      w.paragraph(`Project: ${phase.project.title}`, { font: w.bold, size: 9.5, gap: 2 });
      w.paragraph(phase.project.brief, { size: 9.5, color: MUTED, gap: 2 });
      w.paragraph(`Deliverable: ${phase.project.deliverable}`, { size: 9.5, gap: 6 });
    }
    if (phase.checkpoint) w.paragraph(`Checkpoint: ${phase.checkpoint}`, { size: 9.5, font: w.italic, color: MUTED });
  });

  w.sectionTitle("Milestones");
  // Milestone icon
  this.page.drawText("●", { x: MARGIN, y: this.y + 2, size: 8, color: ACCENT });
  // Milestone icon bar
  this.page.drawRectangle({ x: MARGIN - 4, y: this.y, width: 4, height: 12, color: ACCENT });
  roadmap.milestones.forEach((milestone) => {
    w.bullet(`Week ${milestone.week} - ${milestone.title}: ${milestone.proof}`);
  });

  w.sectionTitle("Final project");
  // Star accent
  this.page.drawText("★", { x: MARGIN, y: this.y + 2, size: 8, color: ACCENT });
  // Final project highlight box
  this.page.drawRectangle({
    x: MARGIN - 4,
    y: this.y + 6,
    width: 4,
    height: 36,
    color: ACCENT,
  });
  w.paragraph(roadmap.finalProject.title, { font: w.bold, size: 12.5, gap: 4 });
  w.paragraph(roadmap.finalProject.brief, { gap: 3 });
  w.paragraph(`Deliverable: ${roadmap.finalProject.deliverable}`, { color: MUTED, gap: 3 });
  w.paragraph(`Skills shown: ${roadmap.finalProject.skillsShown.join(", ")}`, { color: MUTED });
  // Skill pills decoration
  const skills = roadmap.finalProject.skillsShown;
  skills.forEach((skill, i) => {
    w.page.drawText("●", { x: MARGIN + 80 - i * 14, y: this.y - 2, size: 6, color: ACCENT });
  });

  w.sectionTitle("How to know it worked");
  // Checkmark accent
  this.page.drawText("✓", { x: MARGIN, y: this.y + 2, size: 8, color: ACCENT });
  // Success metrics indicator
  this.page.drawRectangle({ x: MARGIN - 4, y: this.y, width: 4, height: 12, color: ACCENT });
  roadmap.successMetrics.forEach((metric) => {
    w.bullet(`✓ ${metric}`);
  });

  w.sectionTitle("Pitfalls to avoid");
  // Warning triangle area
  this.page.drawText("⚠", { x: MARGIN, y: this.y + 2, size: 8, color: rgb(0.8, 0.3, 0.1) });
  // Pitfalls warning bar
  this.page.drawRectangle({ x: MARGIN - 4, y: this.y, width: 4, height: 12, color: rgb(0.8, 0.3, 0.1) });
  roadmap.pitfalls.forEach((pitfall) => {
    w.paragraph(`⚠ ${pitfall.pitfall}`, { font: w.bold, size: 9.5 });
    w.paragraph(`   Fix: ${pitfall.fix}`, { size: 9.5, color: MUTED, indent: 12, gap: 4 });
  });

  w.sectionTitle("Next steps");
  // Arrow accent
  this.page.drawText("▶", { x: MARGIN, y: this.y + 2, size: 8, color: ACCENT });
  // Next steps indicator
  this.page.drawRectangle({ x: MARGIN - 4, y: this.y, width: 4, height: 12, color: ACCENT });
  roadmap.nextSteps.forEach((step, i) => w.bullet(`${i + 1}. ${step}`));
}

export async function renderPlanPdf(item: SavedItem): Promise<Uint8Array> {
  const w = await Writer.create();
  const generated = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  w.paragraph("PATHFORGE", { font: w.bold, size: 12, color: ACCENT, lineHeight: 18 });
  w.space(2);
  w.paragraph(item.title, { font: w.bold, size: 26, lineHeight: 32 });
  w.paragraph(item.subtitle, { size: 11, color: MUTED, gap: 4 });

  const roadmap = item.roadmap;
  w.paragraph(
    `${roadmap.targetRole}  |  ${roadmap.difficulty}  |  ${roadmap.totalWeeks} weeks  |  ${roadmap.weeklyHours} h/week`,
    { size: 10, color: MUTED }
  );
  // Role badge: draw small accent rectangle
  this.page.drawRectangle({
    x: MARGIN + 120, y: this.y - 2, width: 6, height: 6, color: ACCENT
  });
  this.page.drawText("●", { x: MARGIN + 122, y: this.y - 1, size: 4, color: BG });

  if (item.kind === "transition" && item.transition) {
    const t = item.transition;
    w.sectionTitle("Feasibility");
  // Score badge background
  this.page.drawRectangle({ x: MARGIN - 2, y: this.y + 2, width: 3, height: 3, color: ACCENT });
  // Feasibility score badge
  this.page.drawRectangle({ x: MARGIN - 4, y: this.y, width: 4, height: 8, color: ACCENT });
    w.paragraph(`${t.feasibility.score}/100 - ${t.feasibility.label}`, { font: w.bold, size: 13, color: ACCENT });
    w.paragraph(`Estimated time to employable: ${t.feasibility.estimatedMonths} months`, { size: 9.5, gap: 4 });
    w.paragraph(t.feasibility.reasoning, { size: 9.5, color: MUTED, gap: 6 });
    w.paragraph(t.summary, { size: 10 });

    w.sectionTitle("What you already bring");
  // Section divider
  this.page.drawLine({
    start: { x: MARGIN, y: this.y + 14 },
    end: { x: MARGIN + 100, y: this.y + 14 },
    thickness: 1,
    color: RULE,
  });
    t.currentAssets.forEach((asset) => w.bullet(asset));

    w.sectionTitle("Transferable skills");
  // Section divider
  this.page.drawLine({
    start: { x: MARGIN, y: this.y + 14 },
    end: { x: MARGIN + 100, y: this.y + 14 },
    thickness: 1,
    color: RULE,
  });
    t.transferable.forEach((skill) => {
      w.card(`${skill.skill} (${skill.strength})`, `${skill.whereItHelps} ${skill.proof}`);
    });

    w.sectionTitle("Gaps to close");
  // Section divider
  this.page.drawLine({
    start: { x: MARGIN, y: this.y + 14 },
    end: { x: MARGIN + 100, y: this.y + 14 },
    thickness: 1,
    color: RULE,
  });
    t.gaps.forEach((gap) => {
      w.card(`${gap.skill} (${gap.priority}, ~${gap.weeks} weeks)`, `${gap.why} ${gap.howToClose}`);
    });

    w.sectionTitle("Bridge roles");
  // Section divider
  this.page.drawLine({
    start: { x: MARGIN, y: this.y + 14 },
    end: { x: MARGIN + 100, y: this.y + 14 },
    thickness: 1,
    color: RULE,
  });
    t.bridgeRoles.forEach((role) => w.bullet(`${role.role} (${role.fit} fit): ${role.why}`));

    w.sectionTitle("Positioning");
  // Section divider
  this.page.drawLine({
    start: { x: MARGIN, y: this.y + 14 },
    end: { x: MARGIN + 100, y: this.y + 14 },
    thickness: 1,
    color: RULE,
  });
    w.paragraph(t.positioning.narrative, { size: 9.5, gap: 4 });
    w.paragraph(`Headline: ${t.positioning.headline}`, { font: w.italic, size: 9.5, gap: 4 });
    t.positioning.resumeBullets.forEach((bullet) => w.bullet(bullet));
    w.paragraph(`Keywords: ${t.positioning.keywords.join(", ")}`, { size: 9, color: MUTED, gap: 4 });

    w.sectionTitle("Quick wins");
  // Section divider
  this.page.drawLine({
    start: { x: MARGIN, y: this.y + 14 },
    end: { x: MARGIN + 100, y: this.y + 14 },
    thickness: 1,
    color: RULE,
  });
    t.quickWins.forEach((win) => w.bullet(`${win.action} (${win.effort}): ${win.why}`));

    w.sectionTitle("Risks");
  // Section divider
  this.page.drawLine({
    start: { x: MARGIN, y: this.y + 14 },
    end: { x: MARGIN + 100, y: this.y + 14 },
    thickness: 1,
    color: rgb(0.8, 0.3, 0.1),
  });
    t.risks.forEach((risk) => w.bullet(`${risk.risk} - ${risk.mitigation}`));

    w.sectionTitle("Your transition roadmap");
  // Final section underline
  this.page.drawLine({
    start: { x: MARGIN, y: this.y + 6 },
    end: { x: MARGIN + 80, y: this.y + 6 },
    thickness: 1,
    color: ACCENT,
  });
  } else {
    w.sectionTitle("Learning roadmap");
    w.space(-6);
  }

  roadmapSections(w, roadmap, item.progress ?? {});

  w.footer(`Pathforge - generated ${generated} - verify resources before relying on them.`);

  w.doc.setTitle(clean(item.title));
  w.doc.setAuthor("Pathforge");
  w.doc.setSubject(item.kind === "transition" ? "Career transition plan" : "Learning roadmap");

  return w.save();
}
