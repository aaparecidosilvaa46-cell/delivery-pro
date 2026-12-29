import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import type { OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { formatBRL } from '../utils/money';

export interface OrderReportRow {
  number: string;
  createdAt: Date;
  restaurant: string;
  customer: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  totalCents: number;
}

export async function getOrdersReport(filters: { from?: Date; to?: Date; restaurantId?: string }): Promise<OrderReportRow[]> {
  const orders = await prisma.order.findMany({
    where: {
      ...(filters.restaurantId ? { restaurantId: filters.restaurantId } : {}),
      ...(filters.from || filters.to
        ? { createdAt: { gte: filters.from, lte: filters.to } }
        : {}),
    },
    include: { restaurant: { select: { name: true } }, customer: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
    take: 5000,
  });
  return orders.map((o) => ({
    number: o.number,
    createdAt: o.createdAt,
    restaurant: o.restaurant.name,
    customer: o.customer.name,
    status: o.status,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    totalCents: o.totalCents,
  }));
}

export function ordersToCsv(rows: OrderReportRow[]): string {
  const header = 'numero;data;restaurante;cliente;status;pagamento;status_pagamento;total_cents;total_brl';
  const lines = rows.map((r) =>
    [
      r.number,
      r.createdAt.toISOString(),
      `"${r.restaurant.replace(/"/g, '""')}"`,
      `"${r.customer.replace(/"/g, '""')}"`,
      r.status,
      r.paymentMethod,
      r.paymentStatus,
      r.totalCents,
      formatBRL(r.totalCents),
    ].join(';'),
  );
  return [header, ...lines].join('\n');
}

export async function ordersToXlsx(rows: OrderReportRow[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Pedidos');
  ws.columns = [
    { header: 'Número', key: 'number', width: 14 },
    { header: 'Data', key: 'createdAt', width: 22 },
    { header: 'Restaurante', key: 'restaurant', width: 28 },
    { header: 'Cliente', key: 'customer', width: 24 },
    { header: 'Status', key: 'status', width: 22 },
    { header: 'Pagamento', key: 'paymentMethod', width: 12 },
    { header: 'Status pagto.', key: 'paymentStatus', width: 14 },
    { header: 'Total (R$)', key: 'total', width: 14 },
  ];
  rows.forEach((r) =>
    ws.addRow({
      number: r.number,
      createdAt: r.createdAt,
      restaurant: r.restaurant,
      customer: r.customer,
      status: r.status,
      paymentMethod: r.paymentMethod,
      paymentStatus: r.paymentStatus,
      total: r.totalCents / 100,
    }),
  );
  ws.getRow(1).font = { bold: true };
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export function ordersToPdf(rows: OrderReportRow[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.fontSize(18).text('Delivery Pro — Relatório de Pedidos', { align: 'left' });
    doc.fontSize(10).text(`Gerado em ${new Date().toLocaleString('pt-BR')} • ${rows.length} pedido(s)`);
    doc.moveDown();
    const total = rows.reduce((s, r) => s + r.totalCents, 0);
    doc.fontSize(12).text(`Faturamento total: ${formatBRL(total)}`);
    doc.moveDown();
    rows.slice(0, 500).forEach((r) => {
      doc.fontSize(9).text(
        `${r.number} — ${r.createdAt.toLocaleDateString('pt-BR')} — ${r.restaurant} — ${r.customer} — ${r.status} — ${formatBRL(r.totalCents)}`,
      );
    });
    doc.end();
  });
}
