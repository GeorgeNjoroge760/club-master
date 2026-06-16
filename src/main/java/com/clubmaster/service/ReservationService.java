package com.clubmaster.service;

import com.clubmaster.dto.ReservationRequest;
import com.clubmaster.entity.Notification;
import com.clubmaster.entity.Reservation;
import com.clubmaster.entity.User;
import com.clubmaster.repository.NotificationRepository;
import com.clubmaster.repository.ReservationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class ReservationService {

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Transactional
    public Reservation createReservation(ReservationRequest request, User customer) {
        String reservationNumber = "RES-" + LocalDate.now().getYear() + "-" +
                String.format("%04d", reservationRepository.findAll().size() + 1);

        Reservation reservation = Reservation.builder()
                .reservationNumber(reservationNumber)
                .customer(customer)
                .guestCount(request.getGuestCount())
                .reservationDate(request.getReservationDate())
                .reservationTime(request.getReservationTime())
                .section(request.getSection())
                .status("PENDING")
                .notes(request.getNotes())
                .build();

        reservation = reservationRepository.save(reservation);

        Notification notification = Notification.builder()
                .title("New Reservation")
                .message("Customer: " + customer.getFullName() + "\nDate: " +
                        request.getReservationDate() + "\nTime: " + request.getReservationTime())
                .type("RESERVATION")
                .referenceType("RESERVATION")
                .referenceId(reservationNumber)
                .isGlobal(true)
                .build();
        notificationRepository.save(notification);

        return reservation;
    }

    public List<Reservation> getAllReservations() {
        return reservationRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<Reservation> getCustomerReservations(Integer customerId) {
        return reservationRepository.findByCustomerIdOrderByCreatedAtDesc(customerId);
    }

    public List<Reservation> getUpcomingReservations() {
        return reservationRepository.findUpcomingReservations();
    }

    @Transactional
    public Reservation updateReservationStatus(String reservationNumber, String status) {
        Reservation reservation = reservationRepository.findByReservationNumber(reservationNumber)
                .orElseThrow(() -> new RuntimeException("Reservation not found"));
        reservation.setStatus(status);
        return reservationRepository.save(reservation);
    }

    @Transactional
    public Reservation assignTable(String reservationNumber, String tableNumber) {
        Reservation reservation = reservationRepository.findByReservationNumber(reservationNumber)
                .orElseThrow(() -> new RuntimeException("Reservation not found"));
        reservation.setTableNumber(tableNumber);
        return reservationRepository.save(reservation);
    }
}
