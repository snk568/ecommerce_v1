import ExcelJS from 'exceljs';
import { NextResponse } from 'next/server';

import { handler } from '@/lib/api';
import { requireAdmin } from '@/lib/auth/guard';
import { computeCosting } from '@/lib/costing';
import { getCostingSheet } from '@/lib/costing-queries';
import { fromPaise } from '@/lib/money';
import { getSettings } from '@/lib/queries';

export const runtime = 'nodejs';

const RUPEES = '₹#,##0.00';
const PERCENT = '0.0"%"';

const HEADERS = [
  { label: '#', key: 'index', width: 5 },
  { label: 'Product', key: 'name', width: 34 },
  { label: 'Category', key: 'category', width: 18 },
  { label: 'Pack', key: 'content', width: 16 },
  { label: 'Units', key: 'units', width: 9 },
  { label: 'Purchase', key: 'purchase', width: 13 },
  { label: 'Transport', key: 'transport', width: 13 },
  { label: 'Direct cost', key: 'direct', width: 13 },
  { label: 'Overhead share', key: 'overhead', width: 15 },
  { label: 'Landing / unit', key: 'landing', width: 14 },
  { label: 'Profit %', key: 'profit', width: 10 },
  { label: 'Suggested price', key: 'suggested', width: 15 },
  { label: 'Margin %', key: 'margin', width: 11 },
  { label: 'Current price', key: 'current', width: 14 },
  { label: 'Difference', key: 'variance', width: 13 },
  { label: 'Status', key: 'status', width: 16 },
] as const;

/**
 * The price guide as a real spreadsheet.
 *
 * Reads what is saved rather than what is on screen, so the page saves before
 * it sends the shop owner here — an export that quietly disagreed with the
 * numbers they were just looking at would be worse than no export.
 */
export const GET = handler(async () => {
  await requireAdmin();

  const [sheet, settings] = await Promise.all([getCostingSheet(), getSettings()]);

  const { rows, summary } = computeCosting(
    sheet.products.map((product) => ({
      id: product.id,
      purchaseCost: product.purchaseCost,
      transportCost: product.transportCost,
      units: product.units,
      profitPercent: product.profitPercent,
      sellingPrice: product.sellingPrice,
    })),
    {
      overheads: {
        shopLicence: sheet.shopLicence,
        employeeSalary: sheet.employeeSalary,
        rent: sheet.rent,
        miscellaneous: sheet.miscellaneous,
      },
      wastagePercent: sheet.wastagePercent,
      defaultProfitPercent: sheet.defaultProfitPercent,
      rounding: sheet.rounding,
    }
  );

  const byId = new Map(rows.map((row) => [row.id, row]));

  const workbook = new ExcelJS.Workbook();
  workbook.creator = settings.shopName.en;
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Price guide', {
    views: [{ state: 'frozen', ySplit: 6 }],
  });

  worksheet.columns = HEADERS.map((header) => ({ key: header.key, width: header.width }));

  const lastColumn = HEADERS.length;

  function titleRow(text: string, size: number, bold: boolean) {
    const row = worksheet.addRow([text]);
    worksheet.mergeCells(row.number, 1, row.number, lastColumn);
    row.getCell(1).font = { size, bold };
    return row;
  }

  titleRow(`${settings.shopName.en} — selling price guide`, 15, true);
  titleRow(
    sheet.periodLabel
      ? `${sheet.periodLabel} · generated ${new Date().toLocaleDateString('en-IN')}`
      : `Generated ${new Date().toLocaleDateString('en-IN')}`,
    10,
    false
  );

  // The assumptions behind every number below, so a printed copy still explains
  // itself a month later.
  titleRow(
    `Overheads ${formatRupees(summary.totalOverheads)} on stock of ${formatRupees(
      summary.totalDirectCost
    )} — ${summary.overheadRatePercent.toFixed(1)}% added to every product by stock value` +
      (sheet.wastagePercent > 0 ? ` · wastage ${sheet.wastagePercent}%` : ''),
    10,
    false
  );
  titleRow(
    `${summary.costedCount} costed · ${summary.incompleteCount} incomplete · ${summary.belowCostCount} selling below cost`,
    10,
    false
  );

  worksheet.addRow([]);

  const header = worksheet.addRow(HEADERS.map((entry) => entry.label));
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  header.height = 28;

  for (let column = 1; column <= lastColumn; column += 1) {
    header.getCell(column).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF166534' },
    };
  }

  sheet.products.forEach((product, index) => {
    const row = byId.get(product.id);
    if (!row) return;

    const added = worksheet.addRow([
      index + 1,
      product.name.en,
      product.categoryName.en,
      product.content?.en ?? '',
      product.units,
      fromPaise(product.purchaseCost),
      fromPaise(product.transportCost),
      fromPaise(row.directCost),
      fromPaise(row.overheadShare),
      row.costed ? fromPaise(row.landingPerUnit) : '',
      row.costed ? row.profitPercent : '',
      row.costed ? fromPaise(row.suggestedPrice) : '',
      row.costed ? Number(row.marginPercent.toFixed(1)) : '',
      fromPaise(product.sellingPrice),
      row.costed ? fromPaise(row.variance) : '',
      statusFor(row.costed, row.belowCost, product.isActive),
    ]);

    for (const column of [6, 7, 8, 9, 10, 12, 14, 15]) {
      added.getCell(column).numFmt = RUPEES;
    }
    for (const column of [11, 13]) {
      added.getCell(column).numFmt = PERCENT;
    }

    if (row.belowCost) {
      for (let column = 1; column <= lastColumn; column += 1) {
        added.getCell(column).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFEE2E2' },
        };
      }
      added.getCell(lastColumn).font = { bold: true, color: { argb: 'FFB91C1C' } };
    } else if (!row.costed) {
      added.getCell(lastColumn).font = { color: { argb: 'FF92400E' } };
    }
  });

  worksheet.autoFilter = {
    from: { row: header.number, column: 1 },
    to: { row: header.number, column: lastColumn },
  };

  const buffer = await workbook.xlsx.writeBuffer();
  const stamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(buffer as ArrayBuffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="price-guide-${stamp}.xlsx"`,
      // A price list is the shop's own working document, never a cached page.
      'Cache-Control': 'no-store',
    },
  });
});

function formatRupees(paise: number): string {
  return `₹${fromPaise(paise).toLocaleString('en-IN')}`;
}

function statusFor(costed: boolean, belowCost: boolean, isActive: boolean): string {
  if (!costed) return 'Not costed';
  if (belowCost) return 'Below cost';
  return isActive ? 'OK' : 'Hidden';
}
