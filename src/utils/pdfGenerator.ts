import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export async function generateAndSharePDF(work: any, customer: any, items: any[], documentData: any): Promise<string> {
  const { documentType, documentNumber, generatedAt } = documentData;
  const isInvoice = documentType === 'invoice';

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #333; margin: 0; padding: 20px; }
        .header { display: flex; justify-content: space-between; border-bottom: 2px solid #00288E; padding-bottom: 20px; margin-bottom: 20px; }
        .company-details h1 { color: #00288E; margin: 0 0 10px 0; font-size: 24px; }
        .company-details p { margin: 2px 0; font-size: 14px; }
        .document-info { text-align: right; }
        .document-info h2 { color: #444653; margin: 0 0 10px 0; font-size: 28px; text-transform: uppercase; }
        .document-info p { margin: 2px 0; font-size: 14px; font-weight: bold; }
        .customer-section { margin-bottom: 30px; }
        .customer-section h3 { margin: 0 0 10px 0; font-size: 16px; color: #444653; border-bottom: 1px solid #E2E8F0; padding-bottom: 5px; }
        .customer-section p { margin: 2px 0; font-size: 14px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
        th { background-color: #f8fafc; color: #444653; font-weight: 600; text-align: left; padding: 12px; border: 1px solid #E2E8F0; font-size: 14px; }
        td { padding: 12px; border: 1px solid #E2E8F0; font-size: 14px; }
        .text-right { text-align: right; }
        .summary-box { width: 40%; float: right; margin-bottom: 30px; }
        .summary-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #E2E8F0; font-size: 14px; }
        .summary-row.total { font-weight: bold; font-size: 18px; color: #00288E; border-bottom: none; padding-top: 15px; }
        .footer { clear: both; text-align: center; margin-top: 50px; font-size: 14px; color: #444653; font-style: italic; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="company-details">
          <h1>Raj Aluminiums & Door House</h1>
          <p>187, GNT Market, Indore(MP)</p>
          <p>Email: rajalluminiums@gmail.com</p>
          <p>Phone: +91 8602379396</p>
        </div>
        <div class="document-info">
          <h2>${isInvoice ? 'INVOICE' : 'QUOTATION'}</h2>
          <p>No: ${documentNumber}</p>
          <p>Date: ${new Date(generatedAt).toLocaleDateString()}</p>
        </div>
      </div>

      <div class="customer-section">
        <h3>Customer Details</h3>
        <p><strong>Name:</strong> ${customer?.name || 'N/A'}</p>
        <p><strong>Mobile:</strong> ${customer?.mobile || 'N/A'}</p>
        <p><strong>Address:</strong> ${work?.address || 'N/A'}</p>
      </div>

      <table>
        <thead>
          <tr>
            <th width="5%">Sl No</th>
            <th width="45%">Description</th>
            <th width="15%">Dimensions</th>
            <th width="10%">Qty</th>
            <th width="10%" class="text-right">Rate (₹)</th>
            <th width="15%" class="text-right">Total (₹)</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((item, index) => {
            const configText = item.configuration ? Object.entries(item.configuration).map(([k, v]) => `${k}: ${v}`).join(', ') : '';
            return (item.sizeEntries || []).map((size: any, sizeIndex: number) => {
              const dimensions = `${size.widthFeet}'${size.widthInches}" x ${size.heightFeet}'${size.heightInches}"`;
              return `
              <tr>
                <td>${index + 1}${item.sizeEntries.length > 1 ? `.${sizeIndex + 1}` : ''}</td>
                <td>
                  <strong>${item.serviceCategory || 'Item'}</strong><br/>
                  <span style="font-size: 12px; color: #666;">${configText}</span>
                </td>
                <td>${dimensions}</td>
                <td>${size.quantity}</td>
                <td class="text-right">${size.effectivePrice?.toFixed(2) || '0.00'}</td>
                <td class="text-right">${size.lineTotal?.toFixed(2) || '0.00'}</td>
              </tr>
              `;
            }).join('');
          }).join('')}
        </tbody>
      </table>

      <div class="summary-box">
        <div class="summary-row">
          <span>Subtotal:</span>
          <span>₹${work?.calculatedTotal?.toFixed(2) || '0.00'}</span>
        </div>
        <div class="summary-row">
          <span>Discount:</span>
          <span>₹${(work?.calculatedTotal - (work?.discountedTotal || work?.calculatedTotal))?.toFixed(2) || '0.00'}</span>
        </div>
        <div class="summary-row total">
          <span>Final Amount:</span>
          <span>₹${work?.finalAmount?.toFixed(2) || '0.00'}</span>
        </div>
        <div class="summary-row">
          <span>Advance Paid:</span>
          <span>₹${work?.totalAdvance?.toFixed(2) || '0.00'}</span>
        </div>
        <div class="summary-row">
          <span>Balance Due:</span>
          <span>₹${work?.remainingBalance?.toFixed(2) || '0.00'}</span>
        </div>
      </div>

      <div class="footer">
        Thank you for your business.
      </div>
    </body>
    </html>
  `;

  try {
    const { uri } = await Print.printToFileAsync({ html });
    return uri;
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
}
