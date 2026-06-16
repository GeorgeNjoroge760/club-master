package com.clubmaster.repository;

import com.clubmaster.entity.LoyaltyPoints;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface LoyaltyPointsRepository extends JpaRepository<LoyaltyPoints, Integer> {
    List<LoyaltyPoints> findByUserIdOrderByCreatedAtDesc(Integer userId);
    
    @Query("SELECT COALESCE(SUM(l.points), 0) FROM LoyaltyPoints l WHERE l.user.id = :userId AND l.type = 'EARNED'")
    Integer getTotalEarnedPoints(@Param("userId") Integer userId);
    
    @Query("SELECT COALESCE(SUM(l.points), 0) FROM LoyaltyPoints l WHERE l.user.id = :userId AND l.type = 'REDEEMED'")
    Integer getTotalRedeemedPoints(@Param("userId") Integer userId);
}
