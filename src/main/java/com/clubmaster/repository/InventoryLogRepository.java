package com.clubmaster.repository;

import com.clubmaster.entity.InventoryLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

public interface InventoryLogRepository extends JpaRepository<InventoryLog, Integer> {
    List<InventoryLog> findByProductIdOrderByCreatedAtDesc(Integer productId);
    List<InventoryLog> findAllByOrderByCreatedAtDesc();
    
    @Query("SELECT i FROM InventoryLog i WHERE i.createdAt BETWEEN :start AND :end ORDER BY i.createdAt DESC")
    List<InventoryLog> findByDateRange(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
