package com.clubmaster.repository;

import com.clubmaster.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Integer> {
    Optional<User> findByEmail(String email);
    Optional<User> findByPhone(String phone);
    List<User> findByRoleName(String roleName);
    
    @Query("SELECT u FROM User u ORDER BY u.totalSpent DESC")
    List<User> findTopSpenders();
    
    @Query("SELECT u FROM User u ORDER BY u.loyaltyPoints DESC")
    List<User> findTopLoyaltyUsers();
    
    long countByIsActiveTrue();
    
    @Query("SELECT COUNT(u) FROM User u WHERE u.role.name = :roleName")
    long countByRoleName(@Param("roleName") String roleName);
}
