package com.clubmaster.service;

import com.clubmaster.entity.DailySalesReport;
import com.clubmaster.repository.DailySalesReportRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.io.File;
import java.io.FileOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Component
public class SalesReportScheduler {

    @Autowired
    private ReportService reportService;

    @Autowired
    private PdfService pdfService;

    @Autowired
    private DailySalesReportRepository reportRepository;

    @Scheduled(cron = "0 59 23 * * *")
    public void generateDailyReport() {
        try {
            DailySalesReport report = reportService.generateDailyReport();

            String reportDir = "reports/daily/";
            Files.createDirectories(Paths.get(reportDir));

            String fileName = "daily-sales-report-" + report.getReportDate() + ".pdf";
            String filePath = reportDir + fileName;

            byte[] pdfBytes = pdfService.generateDailyReportPdf(report);
            try (FileOutputStream fos = new FileOutputStream(filePath)) {
                fos.write(pdfBytes);
            }

            report.setPdfUrl("/reports/daily/" + fileName);
            reportRepository.save(report);

            Files.createDirectories(Paths.get("reports/archive/"));
            String archivePath = "reports/archive/" + fileName;
            Files.copy(Paths.get(filePath), Paths.get(archivePath),
                    java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
