package com.clubmaster.service;

import com.clubmaster.entity.Receipt;
import com.clubmaster.repository.ReceiptRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ReceiptService {

    @Autowired
    private ReceiptRepository receiptRepository;

    public List<Receipt> getAllReceipts() {
        return receiptRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<Receipt> getCustomerReceipts(Integer customerId) {
        return receiptRepository.findByCustomerIdOrderByCreatedAtDesc(customerId);
    }

    public Receipt getReceiptByNumber(String receiptNumber) {
        return receiptRepository.findByReceiptNumber(receiptNumber)
                .orElseThrow(() -> new RuntimeException("Receipt not found"));
    }

    public Receipt getReceiptByOrderId(Integer orderId) {
        return receiptRepository.findByOrderId(orderId).stream()
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Receipt not found for this order"));
    }
}
