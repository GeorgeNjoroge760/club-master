package com.clubmaster.controller;

import com.clubmaster.entity.DailySalesReport;
import com.clubmaster.service.PdfService;
import com.clubmaster.service.ReportService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/reports")
public class ReportController {

    @Autowired
    private ReportService reportService;

    @Autowired
    private PdfService pdfService;

    @GetMapping
    public ResponseEntity<List<DailySalesReport>> getAllReports() {
        return ResponseEntity.ok(reportService.getAllReports());
    }

    @GetMapping("/date/{date}")
    public ResponseEntity<?> getReportByDate(@PathVariable String date) {
        try {
            LocalDate reportDate = LocalDate.parse(date);
            DailySalesReport report = reportService.getReportByDate(reportDate);
            if (report != null) {
                return ResponseEntity.ok(report);
            }
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/generate")
    public ResponseEntity<?> generateReport() {
        try {
            DailySalesReport report = reportService.generateDailyReport();
            return ResponseEntity.ok(report);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/{reportNumber}/pdf")
    public ResponseEntity<?> downloadReportPdf(@PathVariable String reportNumber) {
        try {
            DailySalesReport report = reportService.getReportByNumber(reportNumber);
            byte[] pdfBytes = pdfService.generateDailyReportPdf(report);

            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=daily-report-" + report.getReportDate() + ".pdf")
                    .contentType(MediaType.APPLICATION_PDF)
                    .body(new ByteArrayResource(pdfBytes));
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/regenerate")
    public ResponseEntity<?> regenerateReport(@RequestParam String date) {
        try {
            LocalDate reportDate = LocalDate.parse(date);
            DailySalesReport existing = reportService.getReportByDate(reportDate);
            if (existing != null) {
                return ResponseEntity.ok(existing);
            }
            return ResponseEntity.ok(reportService.generateDailyReport());
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
}
