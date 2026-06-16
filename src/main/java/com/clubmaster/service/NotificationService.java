package com.clubmaster.service;

import com.clubmaster.entity.Notification;
import com.clubmaster.repository.NotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    public List<Notification> getNotificationsForUser(Integer userId) {
        return notificationRepository.findByIsGlobalTrueOrUserIdOrderByCreatedAtDesc(userId);
    }

    public long getUnreadCount(Integer userId) {
        return notificationRepository.countByIsReadFalseAndUserId(userId);
    }

    public long getGlobalUnreadCount() {
        return notificationRepository.countByIsReadFalseAndIsGlobalTrue();
    }

    public void markAsRead(Integer notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new RuntimeException("Notification not found"));
        notification.setIsRead(true);
        notificationRepository.save(notification);
    }

    public void markAllAsRead(Integer userId) {
        List<Notification> notifications = notificationRepository
                .findByIsReadFalseAndUserIdOrderByCreatedAtDesc(userId);
        notifications.forEach(n -> n.setIsRead(true));
        notificationRepository.saveAll(notifications);
    }

    public Notification createNotification(String title, String message, String type,
                                            String referenceType, String referenceId, boolean isGlobal) {
        Notification notification = Notification.builder()
                .title(title)
                .message(message)
                .type(type)
                .referenceType(referenceType)
                .referenceId(referenceId)
                .isGlobal(isGlobal)
                .build();
        return notificationRepository.save(notification);
    }
}
