package com.clubmaster.controller;

import com.clubmaster.entity.Receipt;
import com.clubmaster.entity.User;
import com.clubmaster.security.CustomUserDetailsService;
import com.clubmaster.service.PdfService;
import com.clubmaster.service.ReceiptService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ReceiptController {

    @Autowired
    private ReceiptService receiptService;

    @Autowired
    private PdfService pdfService;

    @Autowired
    private CustomUserDetailsService userDetailsService;

    @GetMapping("/customer/receipts")
    public ResponseEntity<List<Receipt>> getMyReceipts(Authentication auth) {
        User customer = userDetailsService.getCurrentUser(auth.getName());
        return ResponseEntity.ok(receiptService.getCustomerReceipts(customer.getId()));
    }

    @GetMapping("/customer/receipts/{receiptNumber}")
    public ResponseEntity<Receipt> getReceipt(@PathVariable String receiptNumber) {
        return ResponseEntity.ok(receiptService.getReceiptByNumber(receiptNumber));
    }

    @GetMapping("/customer/receipts/{receiptNumber}/pdf")
    public ResponseEntity<?> downloadReceiptPdf(@PathVariable String receiptNumber) {
        try {
            Receipt receipt = receiptService.getReceiptByNumber(receiptNumber);
            byte[] pdfBytes = pdfService.generateReceiptPdf(receipt);

            receipt.setIsDownloaded(true);
            receiptService.getReceiptByNumber(receiptNumber);

            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=receipt-" + receiptNumber + ".pdf")
                    .contentType(MediaType.APPLICATION_PDF)
                    .body(new ByteArrayResource(pdfBytes));
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/admin/receipts")
    public ResponseEntity<List<Receipt>> getAllReceipts() {
        return ResponseEntity.ok(receiptService.getAllReceipts());
    }

    @GetMapping("/admin/receipts/{receiptNumber}/pdf")
    public ResponseEntity<?> adminDownloadReceipt(@PathVariable String receiptNumber) {
        return downloadReceiptPdf(receiptNumber);
    }
}
