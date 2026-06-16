package com.clubmaster.repository;

import com.clubmaster.entity.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ReservationRepository extends JpaRepository<Reservation, Integer> {
    Optional<Reservation> findByReservationNumber(String reservationNumber);
    List<Reservation> findByCustomerIdOrderByCreatedAtDesc(Integer customerId);
    List<Reservation> findAllByOrderByCreatedAtDesc();
    List<Reservation> findByReservationDate(LocalDate date);
    
    @Query("SELECT COUNT(r) FROM Reservation r WHERE r.status = :status")
    long countByStatus(@Param("status") String status);
    
    @Query("SELECT r FROM Reservation r WHERE r.reservationDate >= CURRENT_DATE ORDER BY r.reservationDate ASC")
    List<Reservation> findUpcomingReservations();
}
