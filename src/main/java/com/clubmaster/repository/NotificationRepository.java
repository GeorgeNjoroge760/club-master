package com.clubmaster.repository;

import com.clubmaster.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Integer> {
    List<Notification> findByUserIdOrderByCreatedAtDesc(Integer userId);
    List<Notification> findByIsGlobalTrueOrderByCreatedAtDesc();
    List<Notification> findByIsReadFalseAndUserIdOrderByCreatedAtDesc(Integer userId);
    List<Notification> findByIsGlobalTrueOrUserIdOrderByCreatedAtDesc(Integer userId);
    long countByIsReadFalseAndUserId(Integer userId);
    long countByIsReadFalseAndIsGlobalTrue();
}
