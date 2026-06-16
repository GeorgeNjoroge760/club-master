package com.clubmaster.repository;

import com.clubmaster.entity.Receipt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ReceiptRepository extends JpaRepository<Receipt, Integer> {
    Optional<Receipt> findByReceiptNumber(String receiptNumber);
    List<Receipt> findByCustomerIdOrderByCreatedAtDesc(Integer customerId);
    List<Receipt> findByOrderId(Integer orderId);
    List<Receipt> findAllByOrderByCreatedAtDesc();
}
