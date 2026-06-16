package com.clubmaster.service;

import com.clubmaster.entity.DailySalesReport;
import com.clubmaster.entity.Receipt;
import com.itextpdf.text.*;
import com.itextpdf.text.pdf.PdfPCell;
import com.itextpdf.text.pdf.PdfPTable;
import com.itextpdf.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;

@Service
public class PdfService {

    public byte[] generateReceiptPdf(Receipt receipt) {
        Document document = new Document();
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        try {
            PdfWriter.getInstance(document, out);
            document.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, BaseColor.BLACK);
            Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, BaseColor.BLACK);
            Font normalFont = FontFactory.getFont(FontFactory.HELVETICA, 10, BaseColor.BLACK);

            Paragraph title = new Paragraph("CLUBMASTER PRO", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            document.add(title);

            Paragraph subtitle = new Paragraph("Smart Club & Bar Management", headerFont);
            subtitle.setAlignment(Element.ALIGN_CENTER);
            document.add(subtitle);

            document.add(new Paragraph("\n"));
            document.add(new Paragraph("RECEIPT", titleFont));
            document.add(new Paragraph("\n"));

            document.add(new Paragraph("Receipt No: " + receipt.getReceiptNumber(), normalFont));
            document.add(new Paragraph("Order No: " + receipt.getOrder().getOrderNumber(), normalFont));
            document.add(new Paragraph("Customer: " + receipt.getCustomer().getFullName(), normalFont));
            document.add(new Paragraph("Date: " + receipt.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")), normalFont));
            document.add(new Paragraph("\n"));

            document.add(new Paragraph("ORDERED ITEMS", headerFont));
            document.add(new Paragraph("\n"));

            String[] lines = receipt.getItems().split("\n");
            for (String line : lines) {
                document.add(new Paragraph(line, normalFont));
            }

            document.add(new Paragraph("\n"));
            document.add(new Paragraph("Total Amount: KES " + String.format("%.2f", receipt.getTotalAmount()), headerFont));
            document.add(new Paragraph("Payment Method: " + receipt.getPaymentMethod(), normalFont));
            document.add(new Paragraph("Payment Status: " + receipt.getPaymentStatus(), normalFont));

            document.add(new Paragraph("\n"));
            Paragraph footer = new Paragraph("Thank you for your patronage!", normalFont);
            footer.setAlignment(Element.ALIGN_CENTER);
            document.add(footer);

            document.close();
        } catch (DocumentException e) {
            throw new RuntimeException("Error generating receipt PDF", e);
        }

        return out.toByteArray();
    }

    public byte[] generateDailyReportPdf(DailySalesReport report) {
        Document document = new Document();
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        try {
            PdfWriter.getInstance(document, out);
            document.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, BaseColor.BLACK);
            Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, BaseColor.BLACK);
            Font normalFont = FontFactory.getFont(FontFactory.HELVETICA, 10, BaseColor.BLACK);

            Paragraph title = new Paragraph("CLUBMASTER PRO", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            document.add(title);

            Paragraph reportTitle = new Paragraph("DAILY SALES REPORT", headerFont);
            reportTitle.setAlignment(Element.ALIGN_CENTER);
            document.add(reportTitle);

            Paragraph datePara = new Paragraph("Report Date: " + report.getReportDate().toString(), normalFont);
            datePara.setAlignment(Element.ALIGN_CENTER);
            document.add(datePara);

            document.add(new Paragraph("\n"));

            PdfPTable table = new PdfPTable(2);
            table.setWidthPercentage(100);

            addTableRow(table, "Total Sales", String.valueOf(report.getTotalSales()));
            addTableRow(table, "Total Revenue", "KES " + String.format("%.2f", report.getTotalRevenue()));
            addTableRow(table, "Total Orders", String.valueOf(report.getTotalOrders()));
            addTableRow(table, "Completed Orders", String.valueOf(report.getCompletedOrders()));
            addTableRow(table, "Cancelled Orders", String.valueOf(report.getCancelledOrders()));
            addTableRow(table, "Products Sold", String.valueOf(report.getProductsSold()));

            document.add(table);

            document.add(new Paragraph("\n"));
            document.add(new Paragraph("TOP SELLING PRODUCTS", headerFont));
            document.add(new Paragraph(report.getTopProducts() != null ? report.getTopProducts() : "N/A", normalFont));

            document.add(new Paragraph("\n"));
            document.add(new Paragraph("INVENTORY CHANGES", headerFont));
            document.add(new Paragraph(report.getInventoryChanges() != null ? report.getInventoryChanges() : "N/A", normalFont));

            document.close();
        } catch (DocumentException e) {
            throw new RuntimeException("Error generating report PDF", e);
        }

        return out.toByteArray();
    }

    private void addTableRow(PdfPTable table, String key, String value) {
        Font normalFont = FontFactory.getFont(FontFactory.HELVETICA, 10, BaseColor.BLACK);
        PdfPCell cell1 = new PdfPCell(new Phrase(key, normalFont));
        PdfPCell cell2 = new PdfPCell(new Phrase(value, normalFont));
        cell1.setPadding(5);
        cell2.setPadding(5);
        table.addCell(cell1);
        table.addCell(cell2);
    }
}
