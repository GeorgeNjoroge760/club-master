package com.clubmaster.controller;

import com.clubmaster.entity.Notification;
import com.clubmaster.entity.User;
import com.clubmaster.security.CustomUserDetailsService;
import com.clubmaster.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class NotificationController {

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private CustomUserDetailsService userDetailsService;

    @GetMapping("/notifications")
    public ResponseEntity<List<Notification>> getNotifications(Authentication auth) {
        User user = userDetailsService.getCurrentUser(auth.getName());
        return ResponseEntity.ok(notificationService.getNotificationsForUser(user.getId()));
    }

    @GetMapping("/notifications/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(Authentication auth) {
        User user = userDetailsService.getCurrentUser(auth.getName());
        long count = notificationService.getUnreadCount(user.getId());
        long globalCount = notificationService.getGlobalUnreadCount();
        return ResponseEntity.ok(Map.of("count", count + globalCount));
    }

    @PutMapping("/notifications/{id}/read")
    public ResponseEntity<?> markAsRead(@PathVariable Integer id) {
        notificationService.markAsRead(id);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/notifications/read-all")
    public ResponseEntity<?> markAllAsRead(Authentication auth) {
        User user = userDetailsService.getCurrentUser(auth.getName());
        notificationService.markAllAsRead(user.getId());
        return ResponseEntity.ok().build();
    }
}
