import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';

const REPORT_DIR = path.join(process.cwd(), 'reports');
const FILE_PATH = path.join(REPORT_DIR, 'sales_orders.xlsx');

async function ensureWorkbook() {
  if (!fs.existsSync(REPORT_DIR)) fs.mkdirSync(REPORT_DIR, { recursive: true });

  const workbook = new ExcelJS.Workbook();
  if (fs.existsSync(FILE_PATH)) {
    await workbook.xlsx.readFile(FILE_PATH);
  } else {
    const sheet = workbook.addWorksheet('SalesOrders');
    sheet.columns = [
      { header: 'Created At', key: 'createdAt', width: 25 },
      { header: 'Order Number', key: 'orderNumber', width: 20 },
      { header: 'Customer', key: 'customer', width: 20 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Notes', key: 'notes', width: 40 }
    ];
    await workbook.xlsx.writeFile(FILE_PATH);
  }
  return workbook;
}

export async function appendOrder(order) {
  const workbook = await ensureWorkbook();
  const sheet = workbook.getWorksheet('SalesOrders') || workbook.addWorksheet('SalesOrders');
  sheet.addRow({
    createdAt: new Date().toISOString(),
    orderNumber: order.orderNumber || '',
    customer: order.customer || '',
    status: order.status || '',
    notes: order.notes || ''
  });
  await workbook.xlsx.writeFile(FILE_PATH);
  console.log(`✅ Saved order ${order.orderNumber || '(unknown)'} to ${FILE_PATH}`);
}

export default { appendOrder };