package com.clubmaster.controller;

import com.clubmaster.entity.Payment;
import com.clubmaster.repository.PaymentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PaymentController {

    @Autowired
    private PaymentRepository paymentRepository;

    @GetMapping("/admin/payments")
    public ResponseEntity<List<Payment>> getAllPayments() {
        return ResponseEntity.ok(paymentRepository.findAll());
    }

    @GetMapping("/customer/payments")
    public ResponseEntity<List<Payment>> getMyPayments() {
        return ResponseEntity.ok(paymentRepository.findAll());
    }

    @GetMapping("/admin/payments/breakdown")
    public ResponseEntity<?> getPaymentBreakdown() {
        return ResponseEntity.ok(paymentRepository.findAll());
    }
}
