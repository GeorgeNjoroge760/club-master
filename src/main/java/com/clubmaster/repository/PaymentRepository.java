package com.clubmaster.repository;

import com.clubmaster.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Integer> {
    Optional<Payment> findByPaymentNumber(String paymentNumber);
    List<Payment> findByCustomerIdOrderByCreatedAtDesc(Integer customerId);
    List<Payment> findByOrderId(Integer orderId);
    
    @Query("SELECT p.paymentMethod, COUNT(p), COALESCE(SUM(p.amount), 0) FROM Payment p " +
           "WHERE p.paymentStatus = 'Completed' AND p.createdAt BETWEEN :start AND :end " +
           "GROUP BY p.paymentMethod")
    List<Object[]> getPaymentBreakdown(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
