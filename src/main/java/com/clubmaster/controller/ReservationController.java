package com.clubmaster.controller;

import com.clubmaster.dto.ApiResponse;
import com.clubmaster.dto.ReservationRequest;
import com.clubmaster.entity.Reservation;
import com.clubmaster.entity.User;
import com.clubmaster.security.CustomUserDetailsService;
import com.clubmaster.service.ReservationService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ReservationController {

    @Autowired
    private ReservationService reservationService;

    @Autowired
    private CustomUserDetailsService userDetailsService;

    @PostMapping("/customer/reservations")
    public ResponseEntity<?> createReservation(@Valid @RequestBody ReservationRequest request,
                                                Authentication auth) {
        try {
            User customer = userDetailsService.getCurrentUser(auth.getName());
            Reservation reservation = reservationService.createReservation(request, customer);
            return ResponseEntity.ok(ApiResponse.success("Reservation created successfully", reservation));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/customer/reservations")
    public ResponseEntity<List<Reservation>> getMyReservations(Authentication auth) {
        User customer = userDetailsService.getCurrentUser(auth.getName());
        return ResponseEntity.ok(reservationService.getCustomerReservations(customer.getId()));
    }

    @GetMapping("/admin/reservations")
    public ResponseEntity<List<Reservation>> getAllReservations() {
        return ResponseEntity.ok(reservationService.getAllReservations());
    }

    @PutMapping("/admin/reservations/{reservationNumber}/status")
    public ResponseEntity<?> updateReservationStatus(@PathVariable String reservationNumber,
                                                      @RequestParam String status) {
        try {
            Reservation reservation = reservationService.updateReservationStatus(reservationNumber, status);
            return ResponseEntity.ok(ApiResponse.success("Reservation updated", reservation));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PutMapping("/admin/reservations/{reservationNumber}/table")
    public ResponseEntity<?> assignTable(@PathVariable String reservationNumber,
                                          @RequestParam String tableNumber) {
        try {
            Reservation reservation = reservationService.assignTable(reservationNumber, tableNumber);
            return ResponseEntity.ok(ApiResponse.success("Table assigned", reservation));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }
}
